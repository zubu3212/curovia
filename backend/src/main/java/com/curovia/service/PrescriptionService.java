package com.curovia.service;

import com.curovia.entity.*;
import com.curovia.repository.*;
import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class PrescriptionService {

    private final PrescriptionDocumentRepository prescriptionRepository;
    private final ExtractedInstructionRepository instructionRepository;
    private final InstructionConfirmationRepository confirmationRepository;
    private final ConsentRecordRepository consentRepository;
    private final AiIntegrationService aiService;

    public PrescriptionService(PrescriptionDocumentRepository prescriptionRepository,
                               ExtractedInstructionRepository instructionRepository,
                               InstructionConfirmationRepository confirmationRepository,
                               ConsentRecordRepository consentRepository,
                               AiIntegrationService aiService) {
        this.prescriptionRepository = prescriptionRepository;
        this.instructionRepository = instructionRepository;
        this.confirmationRepository = confirmationRepository;
        this.consentRepository = consentRepository;
        this.aiService = aiService;
    }

    @Transactional
    public PrescriptionDocument uploadAndProcess(MultipartFile file, User patient, String notes) throws IOException {
        String originalFilename = file.getOriginalFilename() != null ? file.getOriginalFilename() : "prescription.png";
        byte[] fileBytes = file.getBytes();
        String rawOcrText;
        boolean scannerUnavailable = false;
        try {
            rawOcrText = aiService.extractTextFromDocument(fileBytes, originalFilename);
        } catch (ResponseStatusException exception) {
            if (exception.getStatusCode().value() != HttpStatus.SERVICE_UNAVAILABLE.value()) throw exception;
            rawOcrText = "";
            scannerUnavailable = true;
        }
        JsonNode structuredJson = rawOcrText.isBlank()
                ? com.fasterxml.jackson.databind.node.JsonNodeFactory.instance.objectNode()
                : aiService.structurePrescription(rawOcrText);

        // Record patient consent if first document
        if (consentRepository.findByPatientId(patient.getId()).isEmpty()) {
            ConsentRecord consent = new ConsentRecord();
            consent.setPatient(patient);
            consent.setConsentType("OCR_DOCUMENT_PROCESSING");
            consent.setPurpose("Consent to extract and structure prescribed tests using AI OCR and NLP engine.");
            consent.setIsGranted(true);
            consentRepository.save(consent);
        }

        PrescriptionDocument doc = new PrescriptionDocument();
        doc.setPatient(patient);
        doc.setFileName(originalFilename);
        doc.setFileType(file.getContentType() != null ? file.getContentType() : "image/png");
        doc.setFileSize(file.getSize());
        doc.setOcrRawText(rawOcrText);
        doc.setUploadStatus(scannerUnavailable ? PrescriptionDocument.UploadStatus.FAILED : PrescriptionDocument.UploadStatus.EXTRACTED);
        doc.setNotes(notes);

        if (structuredJson.has("doctor_name")) {
            doc.setDoctorName(structuredJson.path("doctor_name").asText());
        }
        if (structuredJson.has("clinic_name")) {
            doc.setClinicName(structuredJson.path("clinic_name").asText());
        }
        doc.setPrescriptionDate(LocalDate.now());

        PrescriptionDocument savedDoc = prescriptionRepository.save(doc);
        saveExtractedInstructions(savedDoc, patient, structuredJson.path("extracted_items"));
        return savedDoc;
    }

    private void saveExtractedInstructions(PrescriptionDocument savedDoc, User patient, JsonNode items) {
        if (items.isArray()) {
            for (JsonNode item : items) {
                ExtractedInstruction instruction = new ExtractedInstruction();
                instruction.setDocument(savedDoc);
                instruction.setRawText(item.path("raw_text").asText());

                String typeStr = item.path("item_type").asText("DIAGNOSTIC_TEST");
                try {
                    instruction.setItemType(ExtractedInstruction.ItemType.valueOf(typeStr));
                } catch (Exception e) {
                    instruction.setItemType(ExtractedInstruction.ItemType.DIAGNOSTIC_TEST);
                }

                instruction.setItemName(item.path("item_name").asText());
                instruction.setInstructionText(item.path("instruction_text").asText());
                instruction.setTimingText(item.path("timing_text").asText());
                instruction.setConfidenceScore(new BigDecimal(String.valueOf(item.path("confidence_score").asDouble(0.90))));
                instruction.setIsUncertain(item.path("is_uncertain").asBoolean(false));
                if (item.has("conflict_note") && !item.path("conflict_note").isNull()) {
                    instruction.setConflictNote(item.path("conflict_note").asText());
                }

                ExtractedInstruction savedInstruction = instructionRepository.save(instruction);

                // Create initial confirmation entry
                InstructionConfirmation confirmation = new InstructionConfirmation();
                confirmation.setInstruction(savedInstruction);
                confirmation.setPatient(patient);
                confirmation.setConfirmationStatus(InstructionConfirmation.ConfirmationStatus.PENDING);
                confirmation.setUserEditedName(savedInstruction.getItemName());
                confirmation.setUserEditedInstruction(savedInstruction.getInstructionText());
                confirmationRepository.save(confirmation);
            }
        }

    }

    public List<PrescriptionDocument> getPrescriptionsForPatient(Long patientId) {
        return prescriptionRepository.findByPatientIdOrderByCreatedAtDesc(patientId);
    }

    public Optional<PrescriptionDocument> getPrescriptionById(Long id, User patient) {
        return prescriptionRepository.findById(id)
                .filter(doc -> doc.getPatient().getId().equals(patient.getId()));
    }

    @Transactional
    public JsonNode rescanInstructions(PrescriptionDocument document) throws IOException {
        if (document.getFilePath() == null || document.getFilePath().isBlank()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No saved image to rescan");
        }
        Path path = Paths.get(document.getFilePath());
        String text = aiService.extractTextFromDocument(Files.readAllBytes(path), path.getFileName().toString());
        JsonNode items = aiService.structurePrescription(text).path("extracted_items");
        if (document.getUploadStatus() == PrescriptionDocument.UploadStatus.FAILED) {
            var saved = prescriptionRepository.findByIdAndPatientId(document.getId(), document.getPatient().getId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
            if (saved.getUploadStatus() == PrescriptionDocument.UploadStatus.FAILED
                    && instructionRepository.findByDocumentId(saved.getId()).isEmpty()) {
                saveExtractedInstructions(saved, saved.getPatient(), items);
                saved.setOcrRawText(text);
                saved.setUploadStatus(PrescriptionDocument.UploadStatus.EXTRACTED);
                prescriptionRepository.save(saved);
            }
        }
        return items;
    }

    @Transactional
    public void deletePrescription(Long id, User patient) {
        PrescriptionDocument doc = prescriptionRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Prescription not found"));

        if (!doc.getPatient().getId().equals(patient.getId()) && patient.getRole() != User.Role.ADMIN) {
            throw new SecurityException("Unauthorized to delete this prescription");
        }

        // Delete file on disk if exists
        try {
            if (doc.getFilePath() != null && !doc.getFilePath().isBlank()) {
                Files.deleteIfExists(Paths.get(doc.getFilePath()));
            }
        } catch (Exception ignored) {}

        prescriptionRepository.delete(doc);
    }
}
