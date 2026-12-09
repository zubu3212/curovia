package com.curovia.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "plan_constraints")
public class PlanConstraint {

    public enum TransportMode {
        WALKING,
        RICKSHAW,
        BUS,
        CAR_RIDESHARE,
        AMBULANCE
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "plan_id", nullable = false)
    private CarePlan plan;

    @Column(name = "max_budget", precision = 10, scale = 2, nullable = false)
    private BigDecimal maxBudget;

    @Column(name = "preferred_area", length = 50)
    private String preferredArea = "Dhanmondi";

    @Enumerated(EnumType.STRING)
    @Column(name = "transport_mode", length = 30)
    private TransportMode transportMode = TransportMode.CAR_RIDESHARE;

    @Column(name = "max_travel_time_mins")
    private Integer maxTravelTimeMins = 60;

    @Column(name = "available_time_window", length = 50)
    private String availableTimeWindow = "Morning (08:00 - 12:00)";

    @Column(name = "additional_preferences", columnDefinition = "TEXT")
    private String additionalPreferences;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    public PlanConstraint() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public CarePlan getPlan() { return plan; }
    public void setPlan(CarePlan plan) { this.plan = plan; }

    public BigDecimal getMaxBudget() { return maxBudget; }
    public void setMaxBudget(BigDecimal maxBudget) { this.maxBudget = maxBudget; }

    public String getPreferredArea() { return preferredArea; }
    public void setPreferredArea(String preferredArea) { this.preferredArea = preferredArea; }

    public TransportMode getTransportMode() { return transportMode; }
    public void setTransportMode(TransportMode transportMode) { this.transportMode = transportMode; }

    public Integer getMaxTravelTimeMins() { return maxTravelTimeMins; }
    public void setMaxTravelTimeMins(Integer maxTravelTimeMins) { this.maxTravelTimeMins = maxTravelTimeMins; }

    public String getAvailableTimeWindow() { return availableTimeWindow; }
    public void setAvailableTimeWindow(String availableTimeWindow) { this.availableTimeWindow = availableTimeWindow; }

    public String getAdditionalPreferences() { return additionalPreferences; }
    public void setAdditionalPreferences(String additionalPreferences) { this.additionalPreferences = additionalPreferences; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
