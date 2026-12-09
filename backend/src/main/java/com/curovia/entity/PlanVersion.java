package com.curovia.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "plan_versions")
public class PlanVersion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "plan_id", nullable = false)
    private CarePlan plan;

    @Column(name = "version_number", nullable = false)
    private Integer versionNumber = 1;

    @Column(name = "trigger_event", nullable = false, length = 100)
    private String triggerEvent;

    @Column(name = "changes_summary", columnDefinition = "TEXT")
    private String changesSummary;

    @Column(name = "previous_cost", precision = 10, scale = 2)
    private BigDecimal previousCost;

    @Column(name = "new_cost", precision = 10, scale = 2)
    private BigDecimal newCost;

    @Column(name = "diff_json", columnDefinition = "TEXT")
    private String diffJson;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    public PlanVersion() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public CarePlan getPlan() { return plan; }
    public void setPlan(CarePlan plan) { this.plan = plan; }

    public Integer getVersionNumber() { return versionNumber; }
    public void setVersionNumber(Integer versionNumber) { this.versionNumber = versionNumber; }

    public String getTriggerEvent() { return triggerEvent; }
    public void setTriggerEvent(String triggerEvent) { this.triggerEvent = triggerEvent; }

    public String getChangesSummary() { return changesSummary; }
    public void setChangesSummary(String changesSummary) { this.changesSummary = changesSummary; }

    public BigDecimal getPreviousCost() { return previousCost; }
    public void setPreviousCost(BigDecimal previousCost) { this.previousCost = previousCost; }

    public BigDecimal getNewCost() { return newCost; }
    public void setNewCost(BigDecimal newCost) { this.newCost = newCost; }

    public String getDiffJson() { return diffJson; }
    public void setDiffJson(String diffJson) { this.diffJson = diffJson; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
