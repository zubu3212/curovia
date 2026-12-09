package com.curovia.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "patient_medications")
public class PatientMedication {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "patient_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler", "passwordHash", "authorities"})
    private User patient;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "prescription_id")
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler", "rawOcrText"})
    private PrescriptionDocument prescription;

    @Column(name = "medicine_name", nullable = false, length = 150)
    private String medicineName;

    @Column(name = "generic_name", length = 150)
    private String genericName;

    @Column(length = 50)
    private String dosage;

    @Column(length = 50)
    private String frequency; // e.g. 1+0+1

    @Column(name = "meal_relation", length = 50)
    private String mealRelation; // BEFORE_MEAL, AFTER_MEAL, WITH_MEAL, EMPTY_STOMACH

    @Column(name = "time_slot", nullable = false, length = 50)
    private String timeSlot; // MORNING_BEFORE_MEAL, MORNING_AFTER_MEAL, AFTERNOON, NIGHT_BEFORE_MEAL, NIGHT_AFTER_MEAL, BEDTIME

    @Column(name = "sequence_order", nullable = false)
    private Integer sequenceOrder = 1;

    @Column(length = 255)
    private String instructions;

    @Column(name = "is_taken_today")
    private Boolean isTakenToday = false;

    @Column(name = "taken_at")
    private LocalDateTime takenAt;

    @Column(name = "is_active")
    private Boolean isActive = true;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at")
    private LocalDateTime updatedAt = LocalDateTime.now();

    public PatientMedication() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public User getPatient() { return patient; }
    public void setPatient(User patient) { this.patient = patient; }

    public PrescriptionDocument getPrescription() { return prescription; }
    public void setPrescription(PrescriptionDocument prescription) { this.prescription = prescription; }

    public String getMedicineName() { return medicineName; }
    public void setMedicineName(String medicineName) { this.medicineName = medicineName; }

    public String getGenericName() { return genericName; }
    public void setGenericName(String genericName) { this.genericName = genericName; }

    public String getDosage() { return dosage; }
    public void setDosage(String dosage) { this.dosage = dosage; }

    public String getFrequency() { return frequency; }
    public void setFrequency(String frequency) { this.frequency = frequency; }

    public String getMealRelation() { return mealRelation; }
    public void setMealRelation(String mealRelation) { this.mealRelation = mealRelation; }

    public String getTimeSlot() { return timeSlot; }
    public void setTimeSlot(String timeSlot) { this.timeSlot = timeSlot; }

    public Integer getSequenceOrder() { return sequenceOrder; }
    public void setSequenceOrder(Integer sequenceOrder) { this.sequenceOrder = sequenceOrder; }

    public String getInstructions() { return instructions; }
    public void setInstructions(String instructions) { this.instructions = instructions; }

    public Boolean getIsTakenToday() {
        return Boolean.TRUE.equals(isTakenToday) && takenAt != null
                && takenAt.toLocalDate().equals(LocalDate.now());
    }
    public void setIsTakenToday(Boolean takenToday) { isTakenToday = takenToday; }

    public LocalDateTime getTakenAt() { return takenAt; }
    public void setTakenAt(LocalDateTime takenAt) { this.takenAt = takenAt; }

    public Boolean getIsActive() { return isActive; }
    public void setIsActive(Boolean active) { isActive = active; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
