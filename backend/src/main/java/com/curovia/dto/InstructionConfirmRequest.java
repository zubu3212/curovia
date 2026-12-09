package com.curovia.dto;

import com.curovia.entity.InstructionConfirmation;
import java.util.List;

public class InstructionConfirmRequest {

    public static class ItemConfirmationDTO {
        private Long instructionId;
        private InstructionConfirmation.ConfirmationStatus status; // CONFIRMED, EDITED, REJECTED
        private String userEditedName;
        private String userEditedInstruction;
        private String userNotes;

        public ItemConfirmationDTO() {}

        public Long getInstructionId() { return instructionId; }
        public void setInstructionId(Long instructionId) { this.instructionId = instructionId; }

        public InstructionConfirmation.ConfirmationStatus getStatus() { return status; }
        public void setStatus(InstructionConfirmation.ConfirmationStatus status) { this.status = status; }

        public String getUserEditedName() { return userEditedName; }
        public void setUserEditedName(String userEditedName) { this.userEditedName = userEditedName; }

        public String getUserEditedInstruction() { return userEditedInstruction; }
        public void setUserEditedInstruction(String userEditedInstruction) { this.userEditedInstruction = userEditedInstruction; }

        public String getUserNotes() { return userNotes; }
        public void setUserNotes(String userNotes) { this.userNotes = userNotes; }
    }

    private Long documentId;
    private List<ItemConfirmationDTO> confirmations;

    public InstructionConfirmRequest() {}

    public Long getDocumentId() { return documentId; }
    public void setDocumentId(Long documentId) { this.documentId = documentId; }

    public List<ItemConfirmationDTO> getConfirmations() { return confirmations; }
    public void setConfirmations(List<ItemConfirmationDTO> confirmations) { this.confirmations = confirmations; }
}
