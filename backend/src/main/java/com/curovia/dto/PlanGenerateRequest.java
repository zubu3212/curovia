package com.curovia.dto;

public class PlanGenerateRequest {
    private Long prescriptionId;
    private ConstraintRequestDTO constraints;

    public PlanGenerateRequest() {}

    public Long getPrescriptionId() { return prescriptionId; }
    public void setPrescriptionId(Long prescriptionId) { this.prescriptionId = prescriptionId; }

    public ConstraintRequestDTO getConstraints() { return constraints; }
    public void setConstraints(ConstraintRequestDTO constraints) { this.constraints = constraints; }
}
