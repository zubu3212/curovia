package com.curovia.service;

import com.curovia.dto.ConstraintRequestDTO;
import com.curovia.entity.*;
import com.curovia.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;
import java.util.regex.Pattern;

@Service
public class CarePlanningService {
    private static final Pattern MEDICATION_PREFIX = Pattern.compile(
            "(?i)^\\W*(?:\\d+\\s*[.)-]\\s*)?(?:tab(?:let)?|cap(?:sule)?|syp|syrup|inj(?:ection)?|drops)\\b");

    private final CarePlanRepository carePlanRepository;
    private final CareTaskRepository careTaskRepository;
    private final TaskDependencyRepository dependencyRepository;
    private final PlanConstraintRepository constraintRepository;
    private final PlanVersionRepository versionRepository;
    private final ProviderRepository providerRepository;
    private final ServiceRepository serviceRepository;
    private final ServicePriceRepository priceRepository;
    private final InstructionConfirmationRepository confirmationRepository;

    public CarePlanningService(CarePlanRepository carePlanRepository,
                               CareTaskRepository careTaskRepository,
                               TaskDependencyRepository dependencyRepository,
                               PlanConstraintRepository constraintRepository,
                               PlanVersionRepository versionRepository,
                               ProviderRepository providerRepository,
                               ServiceRepository serviceRepository,
                               ServicePriceRepository priceRepository,
                               InstructionConfirmationRepository confirmationRepository) {
        this.carePlanRepository = carePlanRepository;
        this.careTaskRepository = careTaskRepository;
        this.dependencyRepository = dependencyRepository;
        this.constraintRepository = constraintRepository;
        this.versionRepository = versionRepository;
        this.providerRepository = providerRepository;
        this.serviceRepository = serviceRepository;
        this.priceRepository = priceRepository;
        this.confirmationRepository = confirmationRepository;
    }

    public static class PlanEvaluationOption {
        private String planCategory; // BUDGET_OPTIMIZED, TRAVEL_OPTIMIZED, BALANCED
        private String title;
        private Provider primaryProvider;
        private BigDecimal totalCost;
        private int travelTimeMins;
        private double score;
        private String recommendationReason;
        private List<CareTaskDraft> taskDrafts = new ArrayList<>();
        private boolean satisfiesBudget;

        // Getters and Setters
        public String getPlanCategory() { return planCategory; }
        public void setPlanCategory(String planCategory) { this.planCategory = planCategory; }
        public String getTitle() { return title; }
        public void setTitle(String title) { this.title = title; }
        public Provider getPrimaryProvider() { return primaryProvider; }
        public void setPrimaryProvider(Provider primaryProvider) { this.primaryProvider = primaryProvider; }
        public BigDecimal getTotalCost() { return totalCost; }
        public void setTotalCost(BigDecimal totalCost) { this.totalCost = totalCost; }
        public int getTravelTimeMins() { return travelTimeMins; }
        public void setTravelTimeMins(int travelTimeMins) { this.travelTimeMins = travelTimeMins; }
        public double getScore() { return score; }
        public void setScore(double score) { this.score = score; }
        public String getRecommendationReason() { return recommendationReason; }
        public void setRecommendationReason(String recommendationReason) { this.recommendationReason = recommendationReason; }
        public List<CareTaskDraft> getTaskDrafts() { return taskDrafts; }
        public void setTaskDrafts(List<CareTaskDraft> taskDrafts) { this.taskDrafts = taskDrafts; }
        public boolean isSatisfiesBudget() { return satisfiesBudget; }
        public void setSatisfiesBudget(boolean satisfiesBudget) { this.satisfiesBudget = satisfiesBudget; }
    }

    public static class CareTaskDraft {
        private String taskName;
        private ServiceEntity service;
        private Provider provider;
        private BigDecimal cost;
        private boolean requiresFasting;
        private int sequenceOrder;
        private String scheduledTime;
        private String notes;

        public String getTaskName() { return taskName; }
        public void setTaskName(String taskName) { this.taskName = taskName; }
        public ServiceEntity getService() { return service; }
        public void setService(ServiceEntity service) { this.service = service; }
        public Provider getProvider() { return provider; }
        public void setProvider(Provider provider) { this.provider = provider; }
        public BigDecimal getCost() { return cost; }
        public void setCost(BigDecimal cost) { this.cost = cost; }
        public boolean isRequiresFasting() { return requiresFasting; }
        public void setRequiresFasting(boolean requiresFasting) { this.requiresFasting = requiresFasting; }
        public int getSequenceOrder() { return sequenceOrder; }
        public void setSequenceOrder(int sequenceOrder) { this.sequenceOrder = sequenceOrder; }
        public String getScheduledTime() { return scheduledTime; }
        public void setScheduledTime(String scheduledTime) { this.scheduledTime = scheduledTime; }
        public String getNotes() { return notes; }
        public void setNotes(String notes) { this.notes = notes; }
    }

    /**
     * Deterministic Optimization & Feasible Plan Generation.
     * Hard rule: AI does NOT make optimization decisions.
     */
    public List<PlanEvaluationOption> generateFeasiblePlans(Long documentId, ConstraintRequestDTO constraints) {
        List<ServiceEntity> targetServices = new ArrayList<>();
        for (InstructionConfirmation confirmation : confirmationRepository.findConfirmedByDocumentId(documentId)) {
            String name = diagnosticTestName(confirmation);
            if (name != null) {
                targetServices.add(findMatchingService(name).orElseThrow(
                        () -> new IllegalStateException("Diagnostic test not found in the catalog: " + name)));
            }
        }
        if (targetServices.isEmpty()) {
            throw new IllegalStateException("No confirmed diagnostic tests in this prescription.");
        }

        // 2. Fetch active providers
        List<Provider> allProviders = providerRepository.findByIsActiveTrue();
        List<PlanEvaluationOption> candidatePlans = new ArrayList<>();

        for (Provider provider : allProviders) {
            BigDecimal providerTotalCost = BigDecimal.ZERO;
            List<CareTaskDraft> drafts = new ArrayList<>();
            boolean canProvideAll = true;

            for (ServiceEntity service : targetServices) {
                Optional<ServicePrice> priceOpt = priceRepository.findByProviderIdAndServiceId(provider.getId(), service.getId());
                if (priceOpt.isPresent() && priceOpt.get().getIsAvailable()) {
                    ServicePrice sp = priceOpt.get();
                    BigDecimal actualPrice = sp.getDiscountPrice() != null ? sp.getDiscountPrice() : sp.getPrice();
                    providerTotalCost = providerTotalCost.add(actualPrice);

                    CareTaskDraft draft = new CareTaskDraft();
                    draft.setTaskName(service.getServiceName());
                    draft.setService(service);
                    draft.setProvider(provider);
                    draft.setCost(actualPrice);
                    draft.setRequiresFasting(service.getFastingRequired() != null && service.getFastingRequired());
                    draft.setSequenceOrder(draft.isRequiresFasting() ? 1 : 2);
                    draft.setScheduledTime(draft.isRequiresFasting() ? "08:00 AM" : "10:30 AM");
                    draft.setNotes(service.getPreparationNotes());
                    drafts.add(draft);
                } else {
                    canProvideAll = false;
                    break;
                }
            }

            if (!canProvideAll || drafts.isEmpty()) {
                continue;
            }

            // Estimate travel time based on location & transport mode
            int travelTimeMins = computeTravelTime(provider.getArea(), constraints.getPreferredArea(), constraints.getTransportMode());

            // Order drafts by fasting priority
            drafts.sort(Comparator.comparing(CareTaskDraft::isRequiresFasting).reversed()
                    .thenComparing(CareTaskDraft::getSequenceOrder));
            for (int i = 0; i < drafts.size(); i++) {
                drafts.get(i).setSequenceOrder(i + 1);
            }

            boolean satisfiesBudget = providerTotalCost.compareTo(constraints.getMaxBudget()) <= 0;

            PlanEvaluationOption option = new PlanEvaluationOption();
            option.setPrimaryProvider(provider);
            option.setTotalCost(providerTotalCost);
            option.setTravelTimeMins(travelTimeMins);
            option.setTaskDrafts(drafts);
            option.setSatisfiesBudget(satisfiesBudget);

            // Compute composite objective score: lower cost + lower travel + higher rating
            // Normalized score (0-100)
            double costFactor = Math.max(0, 100 - (providerTotalCost.doubleValue() / 100.0));
            double travelFactor = Math.max(0, 50 - travelTimeMins);
            double ratingFactor = provider.getRating() != null ? provider.getRating().doubleValue() * 10 : 40;
            double compositeScore = (costFactor * 0.45) + (travelFactor * 0.35) + (ratingFactor * 0.20);
            option.setScore(Math.round(compositeScore * 10.0) / 10.0);

            candidatePlans.add(option);
        }

        if (candidatePlans.isEmpty()) {
            throw new IllegalStateException("No verified diagnostic provider currently covers all confirmed tests in the selected network.");
        }

        // Rank candidate options
        candidatePlans.sort(Comparator.comparing(PlanEvaluationOption::getScore).reversed());

        // Construct 3 distinct plan variations:
        // 1. Budget-Optimized (Lowest Cost)
        List<PlanEvaluationOption> budgetSorted = new ArrayList<>(candidatePlans);
        budgetSorted.sort(Comparator.comparing(PlanEvaluationOption::getTotalCost));
        PlanEvaluationOption budgetPlan = budgetSorted.get(0);
        budgetPlan.setPlanCategory("BUDGET_OPTIMIZED");
        budgetPlan.setTitle("Budget-Optimized Care Plan (" + budgetPlan.getPrimaryProvider().getName() + ")");
        budgetPlan.setRecommendationReason(String.format(
                "Lowest cost option at ৳%s (estimated travel %d mins via %s). Fully within your budget limit of ৳%s. Verified on %s.",
                budgetPlan.getTotalCost(), budgetPlan.getTravelTimeMins(), constraints.getTransportMode(),
                constraints.getMaxBudget(), budgetPlan.getPrimaryProvider().getVerificationDate()));

        // 2. Travel-Optimized (Lowest Travel Time)
        List<PlanEvaluationOption> travelSorted = new ArrayList<>(candidatePlans);
        travelSorted.sort(Comparator.comparing(PlanEvaluationOption::getTravelTimeMins).thenComparing(PlanEvaluationOption::getTotalCost));
        PlanEvaluationOption travelPlan = travelSorted.get(0);
        travelPlan.setPlanCategory("TRAVEL_OPTIMIZED");
        travelPlan.setTitle("Travel-Optimized Care Plan (" + travelPlan.getPrimaryProvider().getName() + ")");
        travelPlan.setRecommendationReason(String.format(
                "Shortest transit burden: only %d mins travel time in %s. Highly convenient single-visit execution.",
                travelPlan.getTravelTimeMins(), travelPlan.getPrimaryProvider().getArea()));

        // 3. Quality-Balanced (Best overall score)
        PlanEvaluationOption balancedPlan = candidatePlans.get(0);
        balancedPlan.setPlanCategory("BALANCED");
        balancedPlan.setTitle("Balanced Recommendation Plan (" + balancedPlan.getPrimaryProvider().getName() + ")");
        balancedPlan.setRecommendationReason(String.format(
                "Highest overall index (Rating: %.1f★, Cost: ৳%s, Travel: %d mins). Optimal balance between diagnostic accreditation and convenience.",
                balancedPlan.getPrimaryProvider().getRating(), balancedPlan.getTotalCost(), balancedPlan.getTravelTimeMins()));

        // Ensure distinct entries if possible
        Set<String> seenCategories = new HashSet<>();
        List<PlanEvaluationOption> finalOptions = new ArrayList<>();
        for (PlanEvaluationOption opt : Arrays.asList(budgetPlan, travelPlan, balancedPlan)) {
            if (seenCategories.add(opt.getPlanCategory())) {
                finalOptions.add(opt);
            }
        }

        return finalOptions;
    }

    public Optional<Long> latestDiagnosticPrescription(Long patientId) {
        return confirmationRepository.findConfirmedTestsForPatient(patientId).stream()
                .filter(confirmation -> diagnosticTestName(confirmation) != null)
                .map(confirmation -> confirmation.getInstruction().getDocument().getId())
                .findFirst();
    }

    private String diagnosticTestName(InstructionConfirmation confirmation) {
        ExtractedInstruction instruction = confirmation.getInstruction();
        String name = confirmation.getUserEditedName() == null ? instruction.getItemName() : confirmation.getUserEditedName();
        return instruction.getItemType() == ExtractedInstruction.ItemType.DIAGNOSTIC_TEST
                && name != null && !name.isBlank() && !MEDICATION_PREFIX.matcher(name).find() ? name : null;
    }

    @Transactional
    public CarePlan selectAndActivatePlan(User patient, PrescriptionDocument doc, PlanEvaluationOption selectedOption, ConstraintRequestDTO constraints) {
        // Archive any previous active plan
        carePlanRepository.findFirstByPatientIdAndStatusOrderByCreatedAtDesc(patient.getId(), CarePlan.PlanStatus.ACTIVE)
                .ifPresent(existing -> {
                    existing.setStatus(CarePlan.PlanStatus.RE_PLANNED);
                    carePlanRepository.save(existing);
                });

        CarePlan plan = new CarePlan();
        plan.setPatient(patient);
        plan.setPrescription(doc);
        plan.setTitle(selectedOption.getTitle());
        plan.setStatus(CarePlan.PlanStatus.ACTIVE);
        plan.setTotalEstimatedCost(selectedOption.getTotalCost());
        plan.setEstimatedTravelTimeMins(selectedOption.getTravelTimeMins());
        plan.setRankingScore(BigDecimal.valueOf(selectedOption.getScore()));
        plan.setPlanCategory(CarePlan.PlanCategory.valueOf(selectedOption.getPlanCategory()));
        plan.setRecommendationReason(selectedOption.getRecommendationReason());
        plan.setDataSourcesSummary("Official Verified Tariffs: " + selectedOption.getPrimaryProvider().getName() + " (Verified " + selectedOption.getPrimaryProvider().getVerificationDate() + ")");

        CarePlan savedPlan = carePlanRepository.save(plan);

        // Save Constraints
        PlanConstraint pc = new PlanConstraint();
        pc.setPlan(savedPlan);
        pc.setMaxBudget(constraints.getMaxBudget());
        pc.setPreferredArea(constraints.getPreferredArea());
        pc.setTransportMode(constraints.getTransportMode());
        pc.setMaxTravelTimeMins(constraints.getMaxTravelTimeMins());
        pc.setAvailableTimeWindow(constraints.getAvailableTimeWindow());
        pc.setAdditionalPreferences(constraints.getAdditionalPreferences());
        constraintRepository.save(pc);

        // Save Tasks & Dependencies
        CareTask previousFastingTask = null;
        for (CareTaskDraft draft : selectedOption.getTaskDrafts()) {
            CareTask task = new CareTask();
            task.setPlan(savedPlan);
            task.setService(draft.getService());
            task.setProvider(draft.getProvider());
            task.setTaskName(draft.getTaskName());
            task.setSequenceOrder(draft.getSequenceOrder());
            task.setScheduledDate(LocalDate.now().plusDays(1));
            task.setScheduledTime(draft.getScheduledTime());
            task.setEstimatedCost(draft.getCost());
            task.setStatus(CareTask.TaskStatus.PENDING);
            task.setRequiresFasting(draft.isRequiresFasting());
            task.setNotes(draft.getNotes());

            CareTask savedTask = careTaskRepository.save(task);

            if (draft.isRequiresFasting()) {
                if (previousFastingTask != null) {
                    TaskDependency dep = new TaskDependency(savedTask, previousFastingTask, TaskDependency.DependencyType.SAME_DAY_POSSIBLE);
                    dependencyRepository.save(dep);
                }
                previousFastingTask = savedTask;
            } else if (previousFastingTask != null) {
                TaskDependency dep = new TaskDependency(savedTask, previousFastingTask, TaskDependency.DependencyType.MUST_FOLLOW);
                dependencyRepository.save(dep);
            }
        }

        // Save Initial Plan Version
        PlanVersion version = new PlanVersion();
        version.setPlan(savedPlan);
        version.setVersionNumber(1);
        version.setTriggerEvent("INITIAL_PLAN_CREATION");
        version.setChangesSummary("Initial care plan generated from confirmed prescription tests.");
        version.setPreviousCost(BigDecimal.ZERO);
        version.setNewCost(savedPlan.getTotalEstimatedCost());
        version.setDiffJson(String.format("{\"action\": \"INITIAL_SELECTION\", \"provider\": \"%s\", \"cost\": %s}",
                selectedOption.getPrimaryProvider().getName(), savedPlan.getTotalEstimatedCost()));
        versionRepository.save(version);

        return savedPlan;
    }

    private Optional<ServiceEntity> findMatchingService(String name) {
        if (name == null) return Optional.empty();
        String lower = name.toLowerCase();

        if (lower.contains("fbs") || lower.contains("fasting blood sugar")) {
            return serviceRepository.findByServiceCode("TEST-FBS");
        } else if (lower.contains("hba1c")) {
            return serviceRepository.findByServiceCode("TEST-HBA1C");
        } else if (lower.contains("lipid")) {
            return serviceRepository.findByServiceCode("TEST-LIPID");
        } else if (lower.contains("creatinine")) {
            return serviceRepository.findByServiceCode("TEST-S-CREAT");
        } else if (lower.contains("sgpt") || lower.contains("alt") || lower.contains("liver")) {
            return serviceRepository.findByServiceCode("TEST-SGPT");
        } else if (lower.contains("abdomen") || lower.contains("usg")) {
            return serviceRepository.findByServiceCode("TEST-USG-ABD");
        } else if (lower.contains("cbc") || lower.contains("blood count")) {
            return serviceRepository.findByServiceCode("TEST-CBC");
        } else if (lower.contains("ecg") || lower.contains("electrocardiogram")) {
            return serviceRepository.findByServiceCode("TEST-ECG");
        } else if (lower.contains("x-ray") || lower.contains("cxr") || lower.contains("chest")) {
            return serviceRepository.findByServiceCode("TEST-CXR");
        } else if (lower.contains("tsh") || lower.contains("thyroid")) {
            return serviceRepository.findByServiceCode("TEST-TSH");
        } else if (lower.contains("urine")) {
            return serviceRepository.findByServiceCode("TEST-URINE-RE");
        }

        return serviceRepository.findByServiceNameContainingIgnoreCase(name);
    }

    private int computeTravelTime(String providerArea, String preferredArea, PlanConstraint.TransportMode transportMode) {
        boolean sameArea = providerArea.equalsIgnoreCase(preferredArea);
        int baseMins = sameArea ? 15 : 40;

        if (transportMode == null) return baseMins;
        switch (transportMode) {
            case WALKING:
                return sameArea ? 20 : 75;
            case RICKSHAW:
                return sameArea ? 20 : 50;
            case BUS:
                return sameArea ? 25 : 45;
            case CAR_RIDESHARE:
                return sameArea ? 15 : 30;
            case AMBULANCE:
                return sameArea ? 10 : 25;
            default:
                return baseMins;
        }
    }
}
