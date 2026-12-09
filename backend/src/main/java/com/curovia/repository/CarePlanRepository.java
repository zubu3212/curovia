package com.curovia.repository;

import com.curovia.entity.CarePlan;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface CarePlanRepository extends JpaRepository<CarePlan, Long> {
    List<CarePlan> findByPatientIdOrderByCreatedAtDesc(Long patientId);
    Optional<CarePlan> findFirstByPatientIdAndStatusOrderByCreatedAtDesc(Long patientId, CarePlan.PlanStatus status);
}
