package com.curovia.repository;

import com.curovia.entity.FamilyPermission;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface FamilyPermissionRepository extends JpaRepository<FamilyPermission, Long> {
    List<FamilyPermission> findByPatientIdAndIsActiveTrue(Long patientId);
    List<FamilyPermission> findByFamilyUserIdAndIsActiveTrue(Long familyUserId);
    Optional<FamilyPermission> findByPatientIdAndFamilyUserId(Long patientId, Long familyUserId);
}
