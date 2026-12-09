package com.curovia.controller;

import com.curovia.dto.ApiResponse;
import com.curovia.entity.PatientMedication;
import com.curovia.entity.ExtractedInstruction;
import com.curovia.entity.InstructionConfirmation.ConfirmationStatus;
import com.curovia.entity.User;
import com.curovia.repository.PatientMedicationRepository;
import com.curovia.repository.InstructionConfirmationRepository;
import com.curovia.service.AuthService;
import com.curovia.service.InstructionService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api/medications")
@CrossOrigin(origins = "*", maxAge = 3600)
public class MedicationController {

    private final PatientMedicationRepository medicationRepository;
    private final AuthService authService;
    private final InstructionConfirmationRepository confirmationRepository;
    private final InstructionService instructionService;

    public MedicationController(PatientMedicationRepository medicationRepository, AuthService authService,
                                InstructionConfirmationRepository confirmationRepository,
                                InstructionService instructionService) {
        this.medicationRepository = medicationRepository;
        this.authService = authService;
        this.confirmationRepository = confirmationRepository;
        this.instructionService = instructionService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<PatientMedication>>> getDailyMedications() {
        try {
            User user = authService.getCurrentAuthenticatedUser();
            var latestReview = confirmationRepository
                    .findFirstByPatientIdAndInstructionItemTypeInAndConfirmationStatusInOrderByConfirmedAtDescIdDesc(
                            user.getId(),
                            List.of(ExtractedInstruction.ItemType.MEDICATION, ExtractedInstruction.ItemType.MEDICATION_NOTICE),
                            List.of(ConfirmationStatus.CONFIRMED, ConfirmationStatus.EDITED, ConfirmationStatus.REJECTED));
            List<PatientMedication> list = latestReview
                    .map(review -> instructionService.getReviewedMedications(
                            review.getInstruction().getDocument().getId(), user))
                    .orElseGet(() -> medicationRepository
                            .findByPatientIdAndIsActiveTrueOrderBySequenceOrderAsc(user.getId()).stream()
                            .filter(item -> item.getPrescription() == null)
                            .toList());
            return ResponseEntity.ok(ApiResponse.ok("Medications retrieved successfully", list));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Failed to load medications: " + e.getMessage()));
        }
    }

    @PatchMapping("/{id}/toggle")
    public ResponseEntity<ApiResponse<PatientMedication>> toggleTakenStatus(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, Object> body) {
        try {
            User user = authService.getCurrentAuthenticatedUser();
            PatientMedication med = medicationRepository.findById(id)
                    .filter(item -> item.getPatient().getId().equals(user.getId()))
                    .orElseThrow(() -> new IllegalArgumentException("Medication not found"));

            boolean current = Boolean.TRUE.equals(med.getIsTakenToday());
            boolean nextVal = !current;
            if (body != null && body.containsKey("isTakenToday")) {
                nextVal = Boolean.TRUE.equals(body.get("isTakenToday"));
            }

            med.setIsTakenToday(nextVal);
            med.setTakenAt(nextVal ? LocalDateTime.now() : null);
            med.setUpdatedAt(LocalDateTime.now());

            PatientMedication saved = medicationRepository.save(med);
            return ResponseEntity.ok(ApiResponse.ok("Medication status updated", saved));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Failed to update medication: " + e.getMessage()));
        }
    }

    @PostMapping
    public ResponseEntity<ApiResponse<PatientMedication>> addMedication(@RequestBody PatientMedication request) {
        try {
            User user = authService.getCurrentAuthenticatedUser();
            if (request.getTimeSlot() == null || request.getTimeSlot().isBlank()) {
                return ResponseEntity.badRequest().body(ApiResponse.error("Medication time is required"));
            }
            request.setId(null);
            request.setPatient(user);
            request.setPrescription(null);
            request.setCreatedAt(LocalDateTime.now());
            request.setUpdatedAt(LocalDateTime.now());
            request.setIsActive(true);

            // Auto-calculate sequence order if not specified
            if (request.getSequenceOrder() == null || request.getSequenceOrder() <= 0) {
                int autoOrder = calculateSequenceOrder(request.getTimeSlot(), request.getMealRelation());
                request.setSequenceOrder(autoOrder);
            }

            PatientMedication saved = medicationRepository.save(request);
            return ResponseEntity.ok(ApiResponse.ok("Medication added to schedule", saved));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Failed to add medication: " + e.getMessage()));
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<String>> deleteMedication(@PathVariable Long id) {
        try {
            User user = authService.getCurrentAuthenticatedUser();
            PatientMedication med = medicationRepository.findById(id)
                    .filter(item -> item.getPatient().getId().equals(user.getId()))
                    .orElseThrow(() -> new IllegalArgumentException("Medication not found"));
            med.setIsActive(false);
            medicationRepository.save(med);
            return ResponseEntity.ok(ApiResponse.ok("Medication removed from schedule", "Deleted"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Failed to remove medication: " + e.getMessage()));
        }
    }

    /**
     * Automatic chronological serial sequencing logic:
     * Serial 1: Morning Empty Stomach / Before Breakfast (e.g. Gastric / PPI)
     * Serial 2: Morning After Breakfast (e.g. Blood Pressure, Diabetes)
     * Serial 3: Afternoon After Lunch
     * Serial 4: Evening / Night Before Dinner
     * Serial 5: Night After Dinner / Bedtime (e.g. Cholesterol, Allergy)
     */
    private int calculateSequenceOrder(String timeSlot, String mealRelation) {
        String slot = timeSlot != null ? timeSlot.toUpperCase() : "MORNING_AFTER_MEAL";
        String relation = mealRelation != null ? mealRelation.toUpperCase() : "AFTER_MEAL";

        if (slot.contains("MORNING")) {
            if (relation.contains("BEFORE") || relation.contains("EMPTY") || slot.contains("BEFORE")) {
                return 1;
            }
            return 2;
        } else if (slot.contains("AFTERNOON") || slot.contains("NOON")) {
            return 3;
        } else if (slot.contains("NIGHT") || slot.contains("EVENING") || slot.contains("DINNER")) {
            if (relation.contains("BEFORE") || slot.contains("BEFORE")) {
                return 4;
            }
            return 5;
        } else if (slot.contains("BEDTIME")) {
            return 6;
        }
        return 7;
    }
}
