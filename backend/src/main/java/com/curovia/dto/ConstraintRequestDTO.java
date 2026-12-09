package com.curovia.dto;

import com.curovia.entity.PlanConstraint;
import java.math.BigDecimal;

public class ConstraintRequestDTO {
    private BigDecimal maxBudget = new BigDecimal("5000.00");
    private String preferredArea = "Dhanmondi";
    private PlanConstraint.TransportMode transportMode = PlanConstraint.TransportMode.CAR_RIDESHARE;
    private Integer maxTravelTimeMins = 60;
    private String availableTimeWindow = "Morning (08:00 - 12:00)";
    private String additionalPreferences;
    private String naturalLanguageInput;

    public ConstraintRequestDTO() {}

    public BigDecimal getMaxBudget() { return maxBudget; }
    public void setMaxBudget(BigDecimal maxBudget) { this.maxBudget = maxBudget; }

    public String getPreferredArea() { return preferredArea; }
    public void setPreferredArea(String preferredArea) { this.preferredArea = preferredArea; }

    public PlanConstraint.TransportMode getTransportMode() { return transportMode; }
    public void setTransportMode(PlanConstraint.TransportMode transportMode) { this.transportMode = transportMode; }

    public Integer getMaxTravelTimeMins() { return maxTravelTimeMins; }
    public void setMaxTravelTimeMins(Integer maxTravelTimeMins) { this.maxTravelTimeMins = maxTravelTimeMins; }

    public String getAvailableTimeWindow() { return availableTimeWindow; }
    public void setAvailableTimeWindow(String availableTimeWindow) { this.availableTimeWindow = availableTimeWindow; }

    public String getAdditionalPreferences() { return additionalPreferences; }
    public void setAdditionalPreferences(String additionalPreferences) { this.additionalPreferences = additionalPreferences; }

    public String getNaturalLanguageInput() { return naturalLanguageInput; }
    public void setNaturalLanguageInput(String naturalLanguageInput) { this.naturalLanguageInput = naturalLanguageInput; }
}
