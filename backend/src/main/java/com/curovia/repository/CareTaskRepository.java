package com.curovia.repository;

import com.curovia.entity.CareTask;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

@Repository
public interface CareTaskRepository extends JpaRepository<CareTask, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select task from CareTask task where task.id = :id")
    Optional<CareTask> findForStatusUpdate(@Param("id") Long id);
    List<CareTask> findByPlanIdAndServiceIsNotNullOrderBySequenceOrderAsc(Long planId);
    List<CareTask> findByPlanIdAndStatus(Long planId, CareTask.TaskStatus status);
}
