package com.curovia.service;

import com.curovia.dto.TaskStatusUpdateRequest;
import com.curovia.entity.*;
import com.curovia.repository.*;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class CareTaskService {

    private final CareTaskRepository careTaskRepository;
    private final CarePlanRepository carePlanRepository;
    private final TaskEventRepository eventRepository;
    private final PlanVersionRepository versionRepository;
    private final ServicePriceRepository priceRepository;
    private final ProviderRepository providerRepository;
    private final FamilyPermissionRepository permissionRepository;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public CareTaskService(CareTaskRepository careTaskRepository,
                           CarePlanRepository carePlanRepository,
                           TaskEventRepository eventRepository,
                           PlanVersionRepository versionRepository,
                           ServicePriceRepository priceRepository,
                           ProviderRepository providerRepository,
                           FamilyPermissionRepository permissionRepository) {
        this.careTaskRepository = careTaskRepository;
        this.carePlanRepository = carePlanRepository;
        this.eventRepository = eventRepository;
        this.versionRepository = versionRepository;
        this.priceRepository = priceRepository;
        this.providerRepository = providerRepository;
        this.permissionRepository = permissionRepository;
    }

    public List<CareTask> getTasksForPlan(Long planId, User user) {
        CarePlan plan = carePlanRepository.findById(planId)
                .orElseThrow(() -> new IllegalArgumentException("Plan not found: " + planId));
        checkAccess(plan, user, false);
        return careTaskRepository.findByPlanIdAndServiceIsNotNullOrderBySequenceOrderAsc(planId);
    }

    @Transactional
    public CareTask updateTaskStatus(Long taskId, TaskStatusUpdateRequest request, User actor) {
        CareTask task = careTaskRepository.findForStatusUpdate(taskId)
                .orElseThrow(() -> new IllegalArgumentException("Task not found: " + taskId));

        CarePlan plan = task.getPlan();
        checkAccess(plan, actor, true); // true = requires update permission

        CareTask.TaskStatus previousStatus = task.getStatus();
        CareTask.TaskStatus newStatus = request.getStatus();
        if (newStatus == null) throw new IllegalArgumentException("Status is required");
        if (previousStatus == CareTask.TaskStatus.COMPLETED) {
            if (newStatus == previousStatus) return task;
            throw new IllegalArgumentException("Completed tests are locked");
        }

        task.setStatus(newStatus);
        if (newStatus == CareTask.TaskStatus.COMPLETED) {
            task.setCompletedAt(LocalDateTime.now());
        } else {
            task.setCompletedAt(null);
        }
        if (request.getNotes() != null) {
            task.setNotes(request.getNotes());
        }

        CareTask savedTask = careTaskRepository.save(task);

        // Record Task Event
        TaskEvent event = new TaskEvent();
        event.setTask(savedTask);
        event.setActor(actor);
        event.setEventType(newStatus == CareTask.TaskStatus.BLOCKED ? TaskEvent.EventType.BLOCKED_REASON : TaskEvent.EventType.STATUS_CHANGE);
        event.setPreviousStatus(previousStatus.name());
        event.setNewStatus(newStatus.name());
        event.setNotes(request.getNotes() != null ? request.getNotes() : "Status updated by " + actor.getFullName());
        eventRepository.save(event);

        // DYNAMIC RE-PLANNING: Triggered when task is BLOCKED
        if (newStatus == CareTask.TaskStatus.BLOCKED && Boolean.TRUE.equals(request.getTriggerReplanIfBlocked())) {
            triggerDynamicReplan(plan, savedTask, request.getNotes());
        }

        return savedTask;
    }

    /**
     * Requirement 9:
     * When a task becomes Blocked:
     * - Keep completed tasks unchanged.
     * - Find alternative providers where available.
     * - Recalculate the remaining plan.
     * - Display the differences between the previous and updated plans.
     */
    @Transactional
    public void triggerDynamicReplan(CarePlan plan, CareTask blockedTask, String blockedReason) {
        List<CareTask> allTasks = careTaskRepository.findByPlanIdAndServiceIsNotNullOrderBySequenceOrderAsc(plan.getId());

        BigDecimal previousPlanCost = plan.getTotalEstimatedCost();
        Long originalProviderId = blockedTask.getProvider() != null ? blockedTask.getProvider().getId() : null;

        // If the task has an associated service, find alternative provider
        if (blockedTask.getService() != null) {
            List<ServicePrice> alternativePrices = priceRepository.findPricesForServiceRanked(blockedTask.getService().getId());

            Provider alternativeProvider = null;
            BigDecimal newPrice = blockedTask.getEstimatedCost();

            for (ServicePrice sp : alternativePrices) {
                if (originalProviderId == null || !sp.getProvider().getId().equals(originalProviderId)) {
                    alternativeProvider = sp.getProvider();
                    newPrice = sp.getDiscountPrice() != null ? sp.getDiscountPrice() : sp.getPrice();
                    break;
                }
            }

            if (alternativeProvider != null) {
                // Keep COMPLETED tasks unchanged! Update only the BLOCKED task to alternate provider
                blockedTask.setProvider(alternativeProvider);
                blockedTask.setEstimatedCost(newPrice);
                blockedTask.setStatus(CareTask.TaskStatus.NEEDS_CONFIRMATION); // Needs patient confirmation with new provider
                blockedTask.setNotes(String.format("Original center reported unavailable (%s). Automatically re-routed to %s at ৳%s.",
                        blockedReason != null ? blockedReason : "Service blocked",
                        alternativeProvider.getName(),
                        newPrice));
                careTaskRepository.save(blockedTask);

                // Recalculate total plan cost
                BigDecimal recalculatedTotal = BigDecimal.ZERO;
                for (CareTask t : allTasks) {
                    recalculatedTotal = recalculatedTotal.add(t.getEstimatedCost());
                }
                plan.setTotalEstimatedCost(recalculatedTotal);
                plan.setStatus(CarePlan.PlanStatus.RE_PLANNED);
                carePlanRepository.save(plan);

                // Version tracking & diff generation
                List<PlanVersion> versions = versionRepository.findByPlanIdOrderByVersionNumberDesc(plan.getId());
                int nextVersion = versions.isEmpty() ? 2 : versions.get(0).getVersionNumber() + 1;

                PlanVersion planVersion = new PlanVersion();
                planVersion.setPlan(plan);
                planVersion.setVersionNumber(nextVersion);
                planVersion.setTriggerEvent("TASK_BLOCKED_DYNAMIC_REPLAN");
                planVersion.setPreviousCost(previousPlanCost);
                planVersion.setNewCost(recalculatedTotal);
                planVersion.setChangesSummary(String.format("Dynamic Re-planning: Task '%s' was blocked. Reassigned to %s. Completed tasks preserved.",
                        blockedTask.getTaskName(), alternativeProvider.getName()));

                Map<String, Object> diffMap = new HashMap<>();
                diffMap.put("blockedTask", blockedTask.getTaskName());
                diffMap.put("previousProvider", originalProviderId);
                diffMap.put("newProvider", alternativeProvider.getName());
                diffMap.put("previousCost", previousPlanCost);
                diffMap.put("newCost", recalculatedTotal);
                diffMap.put("costDifference", recalculatedTotal.subtract(previousPlanCost));
                diffMap.put("status", "REASSIGNED_TO_ALTERNATIVE_PROVIDER");

                try {
                    planVersion.setDiffJson(objectMapper.writeValueAsString(diffMap));
                } catch (Exception e) {
                    planVersion.setDiffJson("{}");
                }

                versionRepository.save(planVersion);
            }
        }
    }

    public boolean canReadPlan(CarePlan plan, User user) {
        try {
            checkAccess(plan, user, false);
            return true;
        } catch (SecurityException denied) {
            return false;
        }
    }

    @Transactional(readOnly = true)
    public boolean canReadTask(Long taskId, User user) {
        return careTaskRepository.findById(taskId)
                .map(task -> canReadPlan(task.getPlan(), user))
                .orElse(false);
    }

    private void checkAccess(CarePlan plan, User user, boolean requireUpdatePermission) {
        if (user.getRole() == User.Role.ADMIN) {
            return;
        }

        // Patient owns the plan
        if (plan.getPatient().getId().equals(user.getId())) {
            return;
        }

        // Check family permission
        Optional<FamilyPermission> permOpt = permissionRepository.findByPatientIdAndFamilyUserId(plan.getPatient().getId(), user.getId());
        if (permOpt.isPresent() && Boolean.TRUE.equals(permOpt.get().getIsActive())) {
            FamilyPermission perm = permOpt.get();
            if (requireUpdatePermission) {
                if (perm.getPermissionLevel() == FamilyPermission.PermissionLevel.CAN_UPDATE_TASKS ||
                    perm.getPermissionLevel() == FamilyPermission.PermissionLevel.FULL_ACCESS) {
                    return;
                }
                throw new SecurityException("Family member has READ_ONLY access and cannot update tasks.");
            }
            return;
        }

        throw new SecurityException("Unauthorized access to this care plan.");
    }
}
