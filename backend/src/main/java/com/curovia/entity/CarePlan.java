package com.curovia.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "care_plans")
public class CarePlan {

    public enum PlanStatus {
        DRAFT,
        ACTIVE,
        COMPLETED,
        CANCELLED,
        RE_PLANNED
    }

    public enum PlanCategory {
        BUDGET_OPTIMIZED,
        TRAVEL_OPTIMIZED,
        BALANCED
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "patient_id", nullable = false)
    @com.fasterxml.jackson.annotation.JsonIgnoreProperties({"hibernateLazyInitializer", "handler", "passwordHash", "authorities"})
    private User patient;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "prescription_id")
    @com.fasterxml.jackson.annotation.JsonIgnoreProperties({"hibernateLazyInitializer", "handler", "rawOcrText"})
    private PrescriptionDocument prescription;

    @Column(nullable = false, length = 150)
    private String title;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private PlanStatus status = PlanStatus.ACTIVE;

    @Column(name = "total_estimated_cost", precision = 10, scale = 2, nullable = false)
    private BigDecimal totalEstimatedCost = BigDecimal.ZERO;

    @Column(name = "estimated_travel_time_mins")
    private Integer estimatedTravelTimeMins = 0;

    @Column(name = "ranking_score", precision = 5, scale = 2)
    private BigDecimal rankingScore = BigDecimal.ZERO;

    @Enumerated(EnumType.STRING)
    @Column(name = "plan_category", length = 30)
    private PlanCategory planCategory = PlanCategory.BALANCED;

    @Column(name = "recommendation_reason", columnDefinition = "TEXT")
    private String recommendationReason;

    @Column(name = "data_sources_summary", columnDefinition = "TEXT")
    private String dataSourcesSummary;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at")
    private LocalDateTime updatedAt = LocalDateTime.now();

    public CarePlan() {}

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public User getPatient() { return patient; }
    public void setPatient(User patient) { this.patient = patient; }

    public PrescriptionDocument getPrescription() { return prescription; }
    public void setPrescription(PrescriptionDocument prescription) { this.prescription = prescription; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public PlanStatus getStatus() { return status; }
    public void setStatus(PlanStatus status) { this.status = status; }

    public BigDecimal getTotalEstimatedCost() { return totalEstimatedCost; }
    public void setTotalEstimatedCost(BigDecimal totalEstimatedCost) { this.totalEstimatedCost = totalEstimatedCost; }

    public Integer getEstimatedTravelTimeMins() { return estimatedTravelTimeMins; }
    public void setEstimatedTravelTimeMins(Integer estimatedTravelTimeMins) { this.estimatedTravelTimeMins = estimatedTravelTimeMins; }

    public BigDecimal getRankingScore() { return rankingScore; }
    public void setRankingScore(BigDecimal rankingScore) { this.rankingScore = rankingScore; }

    public PlanCategory getPlanCategory() { return planCategory; }
    public void setPlanCategory(PlanCategory planCategory) { this.planCategory = planCategory; }

    public String getRecommendationReason() { return recommendationReason; }
    public void setRecommendationReason(String recommendationReason) { this.recommendationReason = recommendationReason; }

    public String getDataSourcesSummary() { return dataSourcesSummary; }
    public void setDataSourcesSummary(String dataSourcesSummary) { this.dataSourcesSummary = dataSourcesSummary; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
