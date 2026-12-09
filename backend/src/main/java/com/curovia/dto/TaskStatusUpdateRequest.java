package com.curovia.dto;

import com.curovia.entity.CareTask;

public class TaskStatusUpdateRequest {
    private CareTask.TaskStatus status;
    private String notes;
    private Boolean triggerReplanIfBlocked = true;

    public TaskStatusUpdateRequest() {}

    public CareTask.TaskStatus getStatus() { return status; }
    public void setStatus(CareTask.TaskStatus status) { this.status = status; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }

    public Boolean getTriggerReplanIfBlocked() { return triggerReplanIfBlocked; }
    public void setTriggerReplanIfBlocked(Boolean triggerReplanIfBlocked) { this.triggerReplanIfBlocked = triggerReplanIfBlocked; }
}
