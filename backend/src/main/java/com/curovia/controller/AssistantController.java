package com.curovia.controller;

import com.curovia.dto.ApiResponse;
import com.curovia.dto.BanglaAssistantRequest;
import com.curovia.dto.BanglaAssistantResponse;
import com.curovia.entity.CarePlan;
import com.curovia.entity.CareTask;
import com.curovia.entity.User;
import com.curovia.repository.CarePlanRepository;
import com.curovia.repository.CareTaskRepository;
import com.curovia.service.AiIntegrationService;
import com.curovia.service.AuthService;
import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/assistant")
@CrossOrigin(origins = "*", maxAge = 3600)
public class AssistantController {

    private final AiIntegrationService aiService;
    private final CarePlanRepository carePlanRepository;
    private final CareTaskRepository careTaskRepository;
    private final AuthService authService;

    public AssistantController(AiIntegrationService aiService,
                               CarePlanRepository carePlanRepository,
                               CareTaskRepository careTaskRepository,
                               AuthService authService) {
        this.aiService = aiService;
        this.carePlanRepository = carePlanRepository;
        this.careTaskRepository = careTaskRepository;
        this.authService = authService;
    }

    @PostMapping("/chat")
    public ResponseEntity<ApiResponse<BanglaAssistantResponse>> chatWithBanglaAssistant(
            @RequestBody BanglaAssistantRequest request,
            @RequestHeader(value = "Accept-Language", defaultValue = "bn") String language) {
        try {
            Map<String, Object> planContext = new HashMap<>();

            // If user is authenticated, retrieve active plan context
            try {
                User user = authService.getCurrentAuthenticatedUser();
                Optional<CarePlan> planOpt = (request.getPlanId() != null)
                        ? carePlanRepository.findById(request.getPlanId())
                                .filter(plan -> plan.getPatient().getId().equals(user.getId()))
                        : carePlanRepository.findFirstByPatientIdAndStatusOrderByCreatedAtDesc(user.getId(), CarePlan.PlanStatus.ACTIVE);

                if (planOpt.isPresent()) {
                    CarePlan plan = planOpt.get();
                    List<CareTask> tasks = careTaskRepository.findByPlanIdAndServiceIsNotNullOrderBySequenceOrderAsc(plan.getId());

                    List<Map<String, Object>> taskList = new ArrayList<>();
                    for (CareTask t : tasks) {
                        Map<String, Object> tm = new HashMap<>();
                        tm.put("task_name", t.getTaskName());
                        tm.put("status", t.getStatus().name());
                        tm.put("estimated_cost", t.getEstimatedCost());
                        tm.put("requires_fasting", t.getRequiresFasting());
                        tm.put("sequence_order", t.getSequenceOrder());
                        tm.put("scheduled_time", t.getScheduledTime());
                        if (t.getProvider() != null) {
                            tm.put("provider_name", t.getProvider().getName());
                        }
                        taskList.add(tm);
                    }

                    planContext.put("plan_id", plan.getId());
                    planContext.put("title", plan.getTitle());
                    planContext.put("total_estimated_cost", plan.getTotalEstimatedCost());
                    planContext.put("status", plan.getStatus().name());
                    planContext.put("tasks", taskList);
                }
            } catch (Exception ignored) {
                // Anonymous or fallback context
            }

            JsonNode assistantNode = aiService.askBanglaAssistant(request.getQuestion(), planContext, language);

            BanglaAssistantResponse response = new BanglaAssistantResponse();
            response.setAnswer(assistantNode.path("answer").asText());
            response.setDataSource(assistantNode.path("data_source").asText("Confirmed Care Plan"));
            response.setSafetyRefusal(assistantNode.path("safety_refusal").asBoolean(false));

            return ResponseEntity.ok(ApiResponse.ok("Assistant response generated", response));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Assistant query failed: " + e.getMessage()));
        }
    }
}
