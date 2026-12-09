package com.curovia.dto;

public class BanglaAssistantResponse {
    private String answer;
    private String dataSource;
    private boolean safetyRefusal;

    public BanglaAssistantResponse() {}

    public BanglaAssistantResponse(String answer, String dataSource, boolean safetyRefusal) {
        this.answer = answer;
        this.dataSource = dataSource;
        this.safetyRefusal = safetyRefusal;
    }

    public String getAnswer() { return answer; }
    public void setAnswer(String answer) { this.answer = answer; }

    public String getDataSource() { return dataSource; }
    public void setDataSource(String dataSource) { this.dataSource = dataSource; }

    public boolean isSafetyRefusal() { return safetyRefusal; }
    public void setSafetyRefusal(boolean safetyRefusal) { this.safetyRefusal = safetyRefusal; }
}
