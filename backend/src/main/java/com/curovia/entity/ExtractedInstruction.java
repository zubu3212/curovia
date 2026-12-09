package com.curovia.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "extracted_instructions")
public class ExtractedInstruction {

    public enum ItemType {
        DIAGNOSTIC_TEST,
        FOLLOW_UP,
        DIETARY_FASTING,
        MEDICATION,
        MEDICATION_NOTICE
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "document_id", nullable = false)
    private PrescriptionDocument document;

    @Column(name = "raw_text", columnDefinition = "TEXT")
    private String rawText;

    @Enumerated(EnumType.STRING)
    @Column(name = "item_type", nullable = false, length = 30)
    private ItemType itemType;

    @Column(name = "item_name", nullable = false, length = 200)
    private String itemName;

    @Column(name = "instruction_text", columnDefinition = "TEXT")
    private String instructionText;

    @Column(name = "timing_text", length = 100)
    private String timingText;

    @Column(name = "confidence_score", precision = 4, scale = 2, nullable = false)
    private BigDecimal confidenceScore = BigDecimal.ZERO;

    @Column(name = "is_uncertain", nullable = false)
    private Boolean isUncertain = false;

    @Column(name = "conflict_note", columnDefinition = "TEXT")
    private String conflictNote;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    public ExtractedInstruction() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    @JsonIgnore
    public PrescriptionDocument getDocument() { return document; }
    public void setDocument(PrescriptionDocument document) { this.document = document; }

    public String getRawText() { return rawText; }
    public void setRawText(String rawText) { this.rawText = rawText; }

    public ItemType getItemType() { return itemType; }
    public void setItemType(ItemType itemType) { this.itemType = itemType; }

    public String getItemName() { return itemName; }
    public void setItemName(String itemName) { this.itemName = itemName; }

    public String getInstructionText() { return instructionText; }
    public void setInstructionText(String instructionText) { this.instructionText = instructionText; }

    public String getTimingText() { return timingText; }
    public void setTimingText(String timingText) { this.timingText = timingText; }

    public BigDecimal getConfidenceScore() { return confidenceScore; }
    public void setConfidenceScore(BigDecimal confidenceScore) { this.confidenceScore = confidenceScore; }

    public Boolean getIsUncertain() { return isUncertain; }
    public void setIsUncertain(Boolean isUncertain) { this.isUncertain = isUncertain; }

    public String getConflictNote() { return conflictNote; }
    public void setConflictNote(String conflictNote) { this.conflictNote = conflictNote; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
