package com.curovia.controller;

import com.curovia.dto.ApiResponse;
import com.curovia.dto.TaskStatusUpdateRequest;
import com.curovia.entity.CareTask;
import com.curovia.entity.TaskEvent;
import com.curovia.entity.User;
import com.curovia.repository.TaskEventRepository;
import com.curovia.service.AuthService;
import com.curovia.service.CareTaskService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/tasks")
@CrossOrigin(origins = "*", maxAge = 3600)
public class CareTaskController {

    private final CareTaskService careTaskService;
    private final TaskEventRepository taskEventRepository;
    private final AuthService authService;

    public CareTaskController(CareTaskService careTaskService,
                              TaskEventRepository taskEventRepository,
                              AuthService authService) {
        this.careTaskService = careTaskService;
        this.taskEventRepository = taskEventRepository;
        this.authService = authService;
    }

    @GetMapping("/plan/{planId}")
    public ResponseEntity<ApiResponse<List<CareTask>>> getTasksForPlan(@PathVariable Long planId) {
        try {
            User user = authService.getCurrentAuthenticatedUser();
            List<CareTask> tasks = careTaskService.getTasksForPlan(planId, user);
            return ResponseEntity.ok(ApiResponse.ok("Tasks retrieved", tasks));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @PatchMapping("/{taskId}/status")
    public ResponseEntity<ApiResponse<CareTask>> updateTaskStatus(
            @PathVariable Long taskId,
            @RequestBody TaskStatusUpdateRequest request) {
        try {
            User actor = authService.getCurrentAuthenticatedUser();
            CareTask task = careTaskService.updateTaskStatus(taskId, request, actor);
            return ResponseEntity.ok(ApiResponse.ok("Task status updated successfully", task));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @GetMapping("/{taskId}/events")
    public ResponseEntity<ApiResponse<List<TaskEvent>>> getTaskEvents(@PathVariable Long taskId) {
        if (!careTaskService.canReadTask(taskId, authService.getCurrentAuthenticatedUser())) {
            return ResponseEntity.notFound().build();
        }
        List<TaskEvent> events = taskEventRepository.findByTaskIdOrderByCreatedAtDesc(taskId);
        return ResponseEntity.ok(ApiResponse.ok("Task events retrieved", events));
    }
}
