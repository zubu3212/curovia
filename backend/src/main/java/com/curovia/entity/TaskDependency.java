package com.curovia.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "task_dependencies", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"task_id", "prerequisite_task_id"})
})
public class TaskDependency {

    public enum DependencyType {
        MUST_FOLLOW,
        FASTING_REQUIRED,
        AFTER_TEST_COMPLETION,
        SAME_DAY_POSSIBLE
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "task_id", nullable = false)
    private CareTask task;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "prerequisite_task_id", nullable = false)
    private CareTask prerequisiteTask;

    @Enumerated(EnumType.STRING)
    @Column(name = "dependency_type", nullable = false, length = 30)
    private DependencyType dependencyType = DependencyType.MUST_FOLLOW;

    public TaskDependency() {}

    public TaskDependency(CareTask task, CareTask prerequisiteTask, DependencyType dependencyType) {
        this.task = task;
        this.prerequisiteTask = prerequisiteTask;
        this.dependencyType = dependencyType;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public CareTask getTask() { return task; }
    public void setTask(CareTask task) { this.task = task; }

    public CareTask getPrerequisiteTask() { return prerequisiteTask; }
    public void setPrerequisiteTask(CareTask prerequisiteTask) { this.prerequisiteTask = prerequisiteTask; }

    public DependencyType getDependencyType() { return dependencyType; }
    public void setDependencyType(DependencyType dependencyType) { this.dependencyType = dependencyType; }
}
