package com.curovia.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "instruction_confirmations")
public class InstructionConfirmation {

    public enum ConfirmationStatus {
        PENDING,
        CONFIRMED,
        EDITED,
        REJECTED
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "instruction_id", nullable = false)
    private ExtractedInstruction instruction;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "patient_id", nullable = false)
    private User patient;

    @Enumerated(EnumType.STRING)
    @Column(name = "confirmation_status", nullable = false, length = 20)
    private ConfirmationStatus confirmationStatus = ConfirmationStatus.PENDING;

    @Column(name = "user_edited_name", length = 200)
    private String userEditedName;

    @Column(name = "user_edited_instruction", columnDefinition = "TEXT")
    private String userEditedInstruction;

    @Column(name = "user_notes", columnDefinition = "TEXT")
    private String userNotes;

    @Column(name = "confirmed_at")
    private LocalDateTime confirmedAt;

    public InstructionConfirmation() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    @JsonIgnore
    public ExtractedInstruction getInstruction() { return instruction; }
    public void setInstruction(ExtractedInstruction instruction) { this.instruction = instruction; }

    @JsonIgnore
    public User getPatient() { return patient; }
    public void setPatient(User patient) { this.patient = patient; }

    public ConfirmationStatus getConfirmationStatus() { return confirmationStatus; }
    public void setConfirmationStatus(ConfirmationStatus confirmationStatus) { this.confirmationStatus = confirmationStatus; }

    public String getUserEditedName() { return userEditedName; }
    public void setUserEditedName(String userEditedName) { this.userEditedName = userEditedName; }

    public String getUserEditedInstruction() { return userEditedInstruction; }
    public void setUserEditedInstruction(String userEditedInstruction) { this.userEditedInstruction = userEditedInstruction; }

    public String getUserNotes() { return userNotes; }
    public void setUserNotes(String userNotes) { this.userNotes = userNotes; }

    public LocalDateTime getConfirmedAt() { return confirmedAt; }
    public void setConfirmedAt(LocalDateTime confirmedAt) { this.confirmedAt = confirmedAt; }
}
