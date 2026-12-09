package com.curovia.controller;

import com.curovia.dto.ApiResponse;
import com.curovia.dto.ConstraintRequestDTO;
import com.curovia.dto.PlanGenerateRequest;
import com.curovia.entity.*;
import com.curovia.repository.*;
import com.curovia.service.AuthService;
import com.curovia.service.AiIntegrationService;
import com.curovia.service.CarePlanningService;
import com.curovia.service.CareTaskService;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;
import org.springframework.web.client.RestClientException;
import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/plans")
@CrossOrigin(origins = "*", maxAge = 3600)
public class CarePlanController {

    private final CarePlanningService carePlanningService;
    private final CarePlanRepository carePlanRepository;
    private final CareTaskRepository careTaskRepository;
    private final PlanVersionRepository planVersionRepository;
    private final PlanConstraintRepository planConstraintRepository;
    private final PrescriptionDocumentRepository prescriptionRepository;
    private final AuthService authService;
    private final CareTaskService careTaskService;
    private final AiIntegrationService aiIntegrationService;

    public CarePlanController(CarePlanningService carePlanningService,
                              CarePlanRepository carePlanRepository,
                              CareTaskRepository careTaskRepository,
                              PlanVersionRepository planVersionRepository,
                              PlanConstraintRepository planConstraintRepository,
                              PrescriptionDocumentRepository prescriptionRepository,
                              AuthService authService, CareTaskService careTaskService,
                              AiIntegrationService aiIntegrationService) {
        this.carePlanningService = carePlanningService;
        this.carePlanRepository = carePlanRepository;
        this.careTaskRepository = careTaskRepository;
        this.planVersionRepository = planVersionRepository;
        this.planConstraintRepository = planConstraintRepository;
        this.prescriptionRepository = prescriptionRepository;
        this.authService = authService;
        this.careTaskService = careTaskService;
        this.aiIntegrationService = aiIntegrationService;
    }

    @PostMapping("/preferences/parse")
    public ResponseEntity<JsonNode> parsePreferences(@RequestBody Map<String, String> request) {
        String text = request.get("preference_text");
        if (text == null || text.isBlank()) {
            return ResponseEntity.badRequest().build();
        }
        try {
            return ResponseEntity.ok(aiIntegrationService.parsePreferences(text));
        } catch (RestClientException unavailable) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).build();
        }
    }

    @GetMapping("/latest-test-prescription")
    public ResponseEntity<ApiResponse<Long>> getLatestTestPrescription() {
        Long patientId = authService.getCurrentAuthenticatedUser().getId();
        return ResponseEntity.ok(ApiResponse.ok("Latest prescription with confirmed tests",
                carePlanningService.latestDiagnosticPrescription(patientId).orElse(null)));
    }

    @PostMapping("/generate")
    public ResponseEntity<ApiResponse<List<CarePlanningService.PlanEvaluationOption>>> generatePlans(
            @RequestBody PlanGenerateRequest request) {
        try {
            requireOwnedPrescription(request.getPrescriptionId(), authService.getCurrentAuthenticatedUser());
            ConstraintRequestDTO constraints = request.getConstraints() != null ? request.getConstraints() : new ConstraintRequestDTO();
            List<CarePlanningService.PlanEvaluationOption> options = carePlanningService.generateFeasiblePlans(request.getPrescriptionId(), constraints);
            return ResponseEntity.ok(ApiResponse.ok("Feasible care plans generated successfully", options));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    public static class ActivatePlanRequest {
        private Long prescriptionId;
        private CarePlanningService.PlanEvaluationOption selectedOption;
        private ConstraintRequestDTO constraints;

        public Long getPrescriptionId() { return prescriptionId; }
        public void setPrescriptionId(Long prescriptionId) { this.prescriptionId = prescriptionId; }
        public CarePlanningService.PlanEvaluationOption getSelectedOption() { return selectedOption; }
        public void setSelectedOption(CarePlanningService.PlanEvaluationOption selectedOption) { this.selectedOption = selectedOption; }
        public ConstraintRequestDTO getConstraints() { return constraints; }
        public void setConstraints(ConstraintRequestDTO constraints) { this.constraints = constraints; }
    }

    @PostMapping("/activate")
    public ResponseEntity<ApiResponse<CarePlan>> activatePlan(@RequestBody ActivatePlanRequest request) {
        try {
            User patient = authService.getCurrentAuthenticatedUser();
            PrescriptionDocument doc = requireOwnedPrescription(request.getPrescriptionId(), patient);

            ConstraintRequestDTO constraints = request.getConstraints() != null ? request.getConstraints() : new ConstraintRequestDTO();
            CarePlanningService.PlanEvaluationOption selected = request.getSelectedOption();
            if (selected == null || selected.getPrimaryProvider() == null) {
                throw new IllegalArgumentException("Select a care plan first");
            }
            CarePlanningService.PlanEvaluationOption verified = carePlanningService
                    .generateFeasiblePlans(doc.getId(), constraints).stream()
                    .filter(option -> option.getPlanCategory().equals(selected.getPlanCategory())
                            && option.getPrimaryProvider().getId().equals(selected.getPrimaryProvider().getId()))
                    .findFirst()
                    .orElseThrow(() -> new IllegalArgumentException("This option is no longer available. Generate plans again."));
            CarePlan plan = carePlanningService.selectAndActivatePlan(patient, doc, verified, constraints);
            return ResponseEntity.ok(ApiResponse.ok("Care plan activated successfully!", plan));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Failed to activate plan: " + e.getMessage()));
        }
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<CarePlan>>> getPatientPlans() {
        User patient = authService.getCurrentAuthenticatedUser();
        List<CarePlan> plans = carePlanRepository.findByPatientIdOrderByCreatedAtDesc(patient.getId());
        return ResponseEntity.ok(ApiResponse.ok("Plans retrieved", plans));
    }

    @GetMapping("/active")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getActivePlan() {
        User patient = authService.getCurrentAuthenticatedUser();
        Optional<CarePlan> planOpt = carePlanRepository.findFirstByPatientIdAndStatusOrderByCreatedAtDesc(patient.getId(), CarePlan.PlanStatus.ACTIVE);

        if (planOpt.isEmpty()) {
            return ResponseEntity.ok(ApiResponse.ok("No active plan", null));
        }

        CarePlan plan = planOpt.get();
        List<CareTask> tasks = careTaskRepository.findByPlanIdAndServiceIsNotNullOrderBySequenceOrderAsc(plan.getId());
        if (tasks.isEmpty()) {
            return ResponseEntity.ok(ApiResponse.ok("No scheduled diagnostic tests", null));
        }
        Optional<PlanConstraint> constraint = planConstraintRepository.findByPlanId(plan.getId());

        Map<String, Object> data = new HashMap<>();
        data.put("plan", plan);
        data.put("tasks", tasks);
        data.put("constraints", constraint.orElse(null));

        return ResponseEntity.ok(ApiResponse.ok("Active plan retrieved", data));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getPlanDetails(@PathVariable Long id) {
        Optional<CarePlan> accessible = findAccessiblePlan(id);
        if (accessible.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        CarePlan plan = accessible.get();

        List<CareTask> tasks = careTaskRepository.findByPlanIdAndServiceIsNotNullOrderBySequenceOrderAsc(plan.getId());
        Optional<PlanConstraint> constraint = planConstraintRepository.findByPlanId(plan.getId());
        List<PlanVersion> versions = planVersionRepository.findByPlanIdOrderByVersionNumberDesc(plan.getId());

        Map<String, Object> data = new HashMap<>();
        data.put("plan", plan);
        data.put("tasks", tasks);
        data.put("constraints", constraint.orElse(null));
        data.put("versions", versions);

        return ResponseEntity.ok(ApiResponse.ok("Plan details retrieved", data));
    }

    @GetMapping("/{id}/versions")
    public ResponseEntity<ApiResponse<List<PlanVersion>>> getPlanVersions(@PathVariable Long id) {
        if (findAccessiblePlan(id).isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        List<PlanVersion> versions = planVersionRepository.findByPlanIdOrderByVersionNumberDesc(id);
        return ResponseEntity.ok(ApiResponse.ok("Plan versions retrieved", versions));
    }

    private Optional<CarePlan> findAccessiblePlan(Long id) {
        User user = authService.getCurrentAuthenticatedUser();
        return carePlanRepository.findById(id).filter(plan -> careTaskService.canReadPlan(plan, user));
    }

    private PrescriptionDocument requireOwnedPrescription(Long id, User user) {
        if (id == null) {
            throw new IllegalArgumentException("Prescription is required");
        }
        return prescriptionRepository.findById(id)
                .filter(doc -> doc.getPatient().getId().equals(user.getId()))
                .orElseThrow(() -> new IllegalArgumentException("Prescription not found"));
    }
}
