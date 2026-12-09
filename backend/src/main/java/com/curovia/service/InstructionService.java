package com.curovia.service;

import com.curovia.dto.InstructionConfirmRequest;
import com.curovia.entity.*;
import com.curovia.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.regex.Pattern;

@Service
public class InstructionService {
    private static final Pattern FREQUENCY = Pattern.compile(
            "(?<![\\p{Nd}+])([0-9০-৯]\\s*\\+\\s*[0-9০-৯](?:\\s*\\+\\s*[0-9০-৯])?)(?![\\p{Nd}]|\\s*\\+)");

    private final ExtractedInstructionRepository instructionRepository;
    private final InstructionConfirmationRepository confirmationRepository;
    private final PrescriptionDocumentRepository prescriptionRepository;
    private final PatientMedicationRepository medicationRepository;

    public InstructionService(ExtractedInstructionRepository instructionRepository,
                              InstructionConfirmationRepository confirmationRepository,
                              PrescriptionDocumentRepository prescriptionRepository,
                              PatientMedicationRepository medicationRepository) {
        this.instructionRepository = instructionRepository;
        this.confirmationRepository = confirmationRepository;
        this.prescriptionRepository = prescriptionRepository;
        this.medicationRepository = medicationRepository;
    }

    public List<Map<String, Object>> getInstructionsWithConfirmations(Long documentId) {
        List<ExtractedInstruction> instructions = instructionRepository.findByDocumentId(documentId);
        List<Map<String, Object>> result = new ArrayList<>();

        for (ExtractedInstruction inst : instructions) {
            Map<String, Object> map = new HashMap<>();
            map.put("instructionId", inst.getId());
            map.put("documentId", documentId);
            map.put("rawText", inst.getRawText());
            map.put("itemType", inst.getItemType());
            map.put("itemName", inst.getItemName());
            map.put("instructionText", inst.getInstructionText());
            map.put("timingText", inst.getTimingText());
            map.put("confidenceScore", inst.getConfidenceScore());
            map.put("isUncertain", inst.getIsUncertain());
            map.put("conflictNote", inst.getConflictNote());

            Optional<InstructionConfirmation> confOpt = confirmationRepository.findByInstructionId(inst.getId());
            if (confOpt.isPresent()) {
                InstructionConfirmation conf = confOpt.get();
                map.put("confirmationStatus", conf.getConfirmationStatus());
                map.put("userEditedName", conf.getUserEditedName());
                map.put("userEditedInstruction", conf.getUserEditedInstruction());
                map.put("userNotes", conf.getUserNotes());
                map.put("confirmedAt", conf.getConfirmedAt());
            } else {
                map.put("confirmationStatus", InstructionConfirmation.ConfirmationStatus.PENDING);
            }

            result.add(map);
        }

        return result;
    }

    @Transactional
    public List<InstructionConfirmation> processConfirmations(InstructionConfirmRequest request, User patient) {
        PrescriptionDocument document = requireOwnedDocument(request.getDocumentId(), patient);
        List<PatientMedication> medications = new ArrayList<>(
                medicationRepository.findByPrescriptionIdOrderBySequenceOrderAsc(document.getId()));
        List<InstructionConfirmation> updatedList = new ArrayList<>();

        for (InstructionConfirmRequest.ItemConfirmationDTO dto : request.getConfirmations()) {
            ExtractedInstruction instruction = instructionRepository.findById(dto.getInstructionId())
                    .orElseThrow(() -> new IllegalArgumentException("Instruction not found: " + dto.getInstructionId()));

            if (!instruction.getDocument().getId().equals(document.getId())) {
                throw new IllegalArgumentException("Instruction not found in this prescription");
            }

            InstructionConfirmation confirmation = confirmationRepository.findByInstructionId(instruction.getId())
                    .orElseGet(() -> {
                        InstructionConfirmation c = new InstructionConfirmation();
                        c.setInstruction(instruction);
                        c.setPatient(patient);
                        return c;
                    });

            String priorName = confirmation.getUserEditedName();
            confirmation.setConfirmationStatus(dto.getStatus() != null ? dto.getStatus() : InstructionConfirmation.ConfirmationStatus.PENDING);
            confirmation.setUserEditedName(dto.getUserEditedName() != null ? dto.getUserEditedName() : instruction.getItemName());
            confirmation.setUserEditedInstruction(dto.getUserEditedInstruction() != null ? dto.getUserEditedInstruction() : instruction.getInstructionText());
            confirmation.setUserNotes(dto.getUserNotes());
            confirmation.setConfirmedAt(LocalDateTime.now());

            InstructionConfirmation saved = confirmationRepository.save(confirmation);
            updatedList.add(saved);
            syncConfirmedMedicine(instruction, saved, priorName, patient, document, medications);
        }

        boolean pending = confirmationRepository.findByDocumentId(document.getId()).stream()
                .anyMatch(item -> item.getConfirmationStatus() == InstructionConfirmation.ConfirmationStatus.PENDING);
        if (!pending) {
            document.setUploadStatus(PrescriptionDocument.UploadStatus.CONFIRMED);
        }

        return updatedList;
    }

    @Transactional
    public ExtractedInstruction addManualInstruction(Long documentId, String itemTypeStr, String itemName, String instructionText, String timingText, User patient) {
        PrescriptionDocument doc = requireOwnedDocument(documentId, patient);

        ExtractedInstruction instruction = new ExtractedInstruction();
        instruction.setDocument(doc);
        instruction.setItemName(itemName != null ? itemName.trim() : "নতুন আইটেম");
        instruction.setInstructionText(instructionText != null ? instructionText.trim() : "");
        instruction.setTimingText(timingText != null ? timingText.trim() : "সকাল");
        instruction.setRawText("ম্যানুয়ালি যুক্ত: " + instruction.getItemName());
        instruction.setConfidenceScore(new java.math.BigDecimal("1.00"));
        instruction.setIsUncertain(false);

        ExtractedInstruction.ItemType itemType = ExtractedInstruction.ItemType.DIAGNOSTIC_TEST;
        if ("MEDICATION".equalsIgnoreCase(itemTypeStr) || "MEDICATION_NOTICE".equalsIgnoreCase(itemTypeStr)) {
            itemType = ExtractedInstruction.ItemType.MEDICATION;
        } else if ("FOLLOW_UP".equalsIgnoreCase(itemTypeStr)) {
            itemType = ExtractedInstruction.ItemType.FOLLOW_UP;
        }
        instruction.setItemType(itemType);

        ExtractedInstruction saved = instructionRepository.save(instruction);

        InstructionConfirmation confirmation = new InstructionConfirmation();
        confirmation.setInstruction(saved);
        confirmation.setPatient(patient);
        confirmation.setConfirmationStatus(InstructionConfirmation.ConfirmationStatus.CONFIRMED);
        confirmation.setUserEditedName(saved.getItemName());
        confirmation.setUserEditedInstruction(saved.getInstructionText());
        confirmation.setConfirmedAt(LocalDateTime.now());
        InstructionConfirmation savedConfirmation = confirmationRepository.save(confirmation);
        List<PatientMedication> medications = new ArrayList<>(
                medicationRepository.findByPrescriptionIdOrderBySequenceOrderAsc(doc.getId()));
        syncConfirmedMedicine(saved, savedConfirmation, null, patient, doc, medications);

        return saved;
    }

    private PrescriptionDocument requireOwnedDocument(Long id, User patient) {
        if (id == null) {
            throw new IllegalArgumentException("Prescription document is required");
        }
        return prescriptionRepository.findByIdAndPatientId(id, patient.getId())
                .orElseThrow(() -> new IllegalArgumentException("Prescription document not found"));
    }

    private void syncConfirmedMedicine(ExtractedInstruction instruction, InstructionConfirmation confirmation,
                                       String priorName, User patient, PrescriptionDocument document,
                                       List<PatientMedication> medications) {
        if (instruction.getItemType() != ExtractedInstruction.ItemType.MEDICATION
                && instruction.getItemType() != ExtractedInstruction.ItemType.MEDICATION_NOTICE) {
            return;
        }
        String name = Objects.requireNonNullElse(confirmation.getUserEditedName(), instruction.getItemName());
        PatientMedication existing = medications.stream()
                .filter(item -> item.getMedicineName().equalsIgnoreCase(priorName)
                        || item.getMedicineName().equalsIgnoreCase(name))
                .findFirst().orElse(null);
        var status = confirmation.getConfirmationStatus();
        String text = Objects.toString(confirmation.getUserEditedInstruction(), instruction.getInstructionText());
        var frequency = FREQUENCY.matcher(Objects.toString(text, ""));
        if ((status != InstructionConfirmation.ConfirmationStatus.CONFIRMED
                && status != InstructionConfirmation.ConfirmationStatus.EDITED)
                || name == null || name.isBlank() || name.length() > 150) {
            if (status == InstructionConfirmation.ConfirmationStatus.REJECTED
                    && existing != null && Boolean.TRUE.equals(existing.getIsActive())) {
                existing.setIsActive(false);
            }
            return;
        }
        if (existing != null && !Boolean.TRUE.equals(existing.getIsActive())) {
            return;
        }
        PatientMedication medication = existing == null ? new PatientMedication() : existing;
        medication.setPatient(patient);
        medication.setPrescription(document);
        medication.setMedicineName(name);
        medication.setFrequency(frequency.find() ? frequency.group(1).replaceAll("\\s+", "") : null);
        medication.setInstructions(text != null && text.length() <= 255 ? text : null);
        if (existing == null) {
            medication.setTimeSlot("UNSPECIFIED");
            medication.setSequenceOrder(6);
            medications.add(medicationRepository.save(medication));
        }
    }

    @Transactional
    public List<PatientMedication> getReviewedMedications(Long documentId, User patient) {
        PrescriptionDocument document = requireOwnedDocument(documentId, patient);
        List<PatientMedication> medications = new ArrayList<>(
                medicationRepository.findByPrescriptionIdOrderBySequenceOrderAsc(documentId));
        Set<String> confirmedNames = new HashSet<>();
        for (InstructionConfirmation confirmation : confirmationRepository.findConfirmedByDocumentId(documentId)) {
            ExtractedInstruction instruction = confirmation.getInstruction();
            if (instruction.getItemType() != ExtractedInstruction.ItemType.MEDICATION
                    && instruction.getItemType() != ExtractedInstruction.ItemType.MEDICATION_NOTICE) {
                continue;
            }
            String name = Objects.requireNonNullElse(confirmation.getUserEditedName(), instruction.getItemName());
            confirmedNames.add(name.strip().toLowerCase(Locale.ROOT));
            if (medications.stream().noneMatch(item -> item.getMedicineName().equalsIgnoreCase(name))) {
                syncConfirmedMedicine(instruction, confirmation, null, patient, document, medications);
            }
        }
        return medications.stream()
                .filter(item -> Boolean.TRUE.equals(item.getIsActive()))
                .filter(item -> confirmedNames.remove(item.getMedicineName().strip().toLowerCase(Locale.ROOT)))
                .toList();
    }

    public List<InstructionConfirmation> getConfirmedInstructionsForDocument(Long documentId) {
        return confirmationRepository.findConfirmedByDocumentId(documentId);
    }
}
