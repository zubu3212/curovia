package com.curovia.service;

import com.curovia.dto.FamilyShareRequest;
import com.curovia.entity.CarePlan;
import com.curovia.entity.FamilyPermission;
import com.curovia.entity.User;
import com.curovia.repository.CarePlanRepository;
import com.curovia.repository.FamilyPermissionRepository;
import com.curovia.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;

@Service
public class FamilyService {

    private final FamilyPermissionRepository permissionRepository;
    private final UserRepository userRepository;
    private final CarePlanRepository carePlanRepository;

    public FamilyService(FamilyPermissionRepository permissionRepository,
                         UserRepository userRepository,
                         CarePlanRepository carePlanRepository) {
        this.permissionRepository = permissionRepository;
        this.userRepository = userRepository;
        this.carePlanRepository = carePlanRepository;
    }

    public List<FamilyPermission> getPermissionsForPatient(Long patientId) {
        return permissionRepository.findByPatientIdAndIsActiveTrue(patientId);
    }

    public List<CarePlan> getAccessiblePlansForFamilyMember(Long familyUserId) {
        List<FamilyPermission> perms = permissionRepository.findByFamilyUserIdAndIsActiveTrue(familyUserId);
        List<CarePlan> accessiblePlans = new ArrayList<>();

        for (FamilyPermission perm : perms) {
            List<CarePlan> plans = carePlanRepository.findByPatientIdOrderByCreatedAtDesc(perm.getPatient().getId());
            accessiblePlans.addAll(plans);
        }

        return accessiblePlans;
    }

    @Transactional
    public FamilyPermission grantPermission(User patient, FamilyShareRequest request) {
        User familyUser = userRepository.findByEmail(request.getFamilyUserEmailOrUsername())
                .or(() -> userRepository.findByUsername(request.getFamilyUserEmailOrUsername()))
                .orElseThrow(() -> new IllegalArgumentException("Family user account not found with given email or username"));

        if (familyUser.getId().equals(patient.getId())) {
            throw new IllegalArgumentException("Cannot grant family permission to yourself");
        }

        FamilyPermission perm = permissionRepository.findByPatientIdAndFamilyUserId(patient.getId(), familyUser.getId())
                .orElseGet(() -> {
                    FamilyPermission p = new FamilyPermission();
                    p.setPatient(patient);
                    p.setFamilyUser(familyUser);
                    return p;
                });

        perm.setRelationship(request.getRelationship() != null ? request.getRelationship() : "Family Member");
        perm.setPermissionLevel(request.getPermissionLevel() != null ? request.getPermissionLevel() : FamilyPermission.PermissionLevel.CAN_UPDATE_TASKS);
        perm.setIsActive(true);
        perm.setGrantedAt(LocalDateTime.now());
        perm.setExpiresAt(LocalDateTime.now().plusMonths(6));

        return permissionRepository.save(perm);
    }

    @Transactional
    public void revokePermission(User patient, Long permissionId) {
        FamilyPermission perm = permissionRepository.findById(permissionId)
                .orElseThrow(() -> new IllegalArgumentException("Permission record not found"));

        if (!perm.getPatient().getId().equals(patient.getId())) {
            throw new SecurityException("Unauthorized to revoke this permission");
        }

        perm.setIsActive(false);
        permissionRepository.save(perm);
    }
}
