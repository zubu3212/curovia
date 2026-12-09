package com.curovia.controller;

import com.curovia.dto.ApiResponse;
import com.curovia.dto.InstructionConfirmRequest;
import com.curovia.entity.InstructionConfirmation;
import com.curovia.entity.User;
import com.curovia.service.AuthService;
import com.curovia.service.InstructionService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/instructions")
@CrossOrigin(origins = "*", maxAge = 3600)
public class InstructionController {

    private final InstructionService instructionService;
    private final AuthService authService;

    public InstructionController(InstructionService instructionService, AuthService authService) {
        this.instructionService = instructionService;
        this.authService = authService;
    }

    @PostMapping("/confirm")
    public ResponseEntity<ApiResponse<List<InstructionConfirmation>>> confirmInstructions(
            @RequestBody InstructionConfirmRequest request) {
        try {
            User patient = authService.getCurrentAuthenticatedUser();
            List<InstructionConfirmation> result = instructionService.processConfirmations(request, patient);
            return ResponseEntity.ok(ApiResponse.ok("Instructions confirmed successfully!", result));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Failed to confirm instructions: " + e.getMessage()));
        }
    }

    @PostMapping("/manual")
    public ResponseEntity<ApiResponse<com.curovia.entity.ExtractedInstruction>> addManualInstruction(
            @RequestBody java.util.Map<String, Object> req) {
        try {
            User patient = authService.getCurrentAuthenticatedUser();
            Long docId = Long.valueOf(String.valueOf(req.get("documentId")));
            String itemType = req.getOrDefault("itemType", "DIAGNOSTIC_TEST").toString();
            String itemName = req.getOrDefault("itemName", "").toString();
            String instructionText = req.getOrDefault("instructionText", "").toString();
            String timingText = req.getOrDefault("timingText", "").toString();

            com.curovia.entity.ExtractedInstruction inst = instructionService.addManualInstruction(
                    docId, itemType, itemName, instructionText, timingText, patient);
            return ResponseEntity.ok(ApiResponse.ok("Instruction added successfully", inst));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Failed to add instruction: " + e.getMessage()));
        }
    }
}
