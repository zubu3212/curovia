package com.curovia.controller;

import com.curovia.dto.ApiResponse;
import com.curovia.entity.PrescriptionDocument;
import com.curovia.entity.User;
import com.curovia.service.AuthService;
import com.curovia.service.InstructionService;
import com.curovia.service.PrescriptionService;
import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/prescriptions")
@CrossOrigin(origins = "*", maxAge = 3600)
public class PrescriptionController {

    private final PrescriptionService prescriptionService;
    private final InstructionService instructionService;
    private final AuthService authService;

    public PrescriptionController(PrescriptionService prescriptionService,
                                  InstructionService instructionService,
                                  AuthService authService) {
        this.prescriptionService = prescriptionService;
        this.instructionService = instructionService;
        this.authService = authService;
    }

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<PrescriptionDocument>> uploadPrescription(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "notes", required = false) String notes) {
        try {
            User patient = authService.getCurrentAuthenticatedUser();
            PrescriptionDocument doc = prescriptionService.uploadAndProcess(file, patient, notes);
            return ResponseEntity.ok(ApiResponse.ok("Prescription uploaded and processed successfully!", doc));
        } catch (org.springframework.web.server.ResponseStatusException e) {
            return ResponseEntity.status(e.getStatusCode()).body(ApiResponse.error(e.getReason()));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Failed to process prescription: " + e.getMessage()));
        }
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<PrescriptionDocument>>> getPatientPrescriptions() {
        User patient = authService.getCurrentAuthenticatedUser();
        List<PrescriptionDocument> list = prescriptionService.getPrescriptionsForPatient(patient.getId());
        return ResponseEntity.ok(ApiResponse.ok("Prescriptions retrieved", list));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<PrescriptionDocument>> getPrescriptionById(@PathVariable Long id) {
        return prescriptionService.getPrescriptionById(id, authService.getCurrentAuthenticatedUser())
                .map(doc -> ResponseEntity.ok(ApiResponse.ok("Prescription found", doc)))
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/{id}/instructions")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getInstructions(@PathVariable Long id) {
        if (prescriptionService.getPrescriptionById(id, authService.getCurrentAuthenticatedUser()).isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        List<Map<String, Object>> instructions = instructionService.getInstructionsWithConfirmations(id);
        return ResponseEntity.ok(ApiResponse.ok("Extracted instructions retrieved", instructions));
    }

    @PostMapping("/{id}/rescan-instructions")
    public ResponseEntity<ApiResponse<JsonNode>> rescanInstructions(@PathVariable Long id) {
        var document = prescriptionService.getPrescriptionById(id, authService.getCurrentAuthenticatedUser());
        if (document.isEmpty()) return ResponseEntity.notFound().build();
        try {
            return ResponseEntity.ok(ApiResponse.ok("Prescription rescanned", prescriptionService.rescanInstructions(document.get())));
        } catch (org.springframework.web.server.ResponseStatusException e) {
            return ResponseEntity.status(e.getStatusCode()).body(ApiResponse.error(e.getReason()));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Could not rescan the saved prescription"));
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deletePrescription(@PathVariable Long id) {
        try {
            User patient = authService.getCurrentAuthenticatedUser();
            prescriptionService.deletePrescription(id, patient);
            return ResponseEntity.ok(ApiResponse.ok("Prescription deleted successfully", null));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }
}
