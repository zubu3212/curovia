package com.curovia.dto;

import java.util.Map;

public class BanglaAssistantRequest {
    private String question;
    private Long planId;

    public BanglaAssistantRequest() {}

    public BanglaAssistantRequest(String question, Long planId) {
        this.question = question;
        this.planId = planId;
    }

    public String getQuestion() { return question; }
    public void setQuestion(String question) { this.question = question; }

    public Long getPlanId() { return planId; }
    public void setPlanId(Long planId) { this.planId = planId; }
}
