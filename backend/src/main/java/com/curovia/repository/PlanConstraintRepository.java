package com.curovia.repository;

import com.curovia.entity.PlanConstraint;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface PlanConstraintRepository extends JpaRepository<PlanConstraint, Long> {
    Optional<PlanConstraint> findByPlanId(Long planId);
}
