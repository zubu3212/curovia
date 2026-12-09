package com.curovia.controller;

import com.curovia.dto.ApiResponse;
import com.curovia.dto.FamilyShareRequest;
import com.curovia.entity.CarePlan;
import com.curovia.entity.FamilyPermission;
import com.curovia.entity.User;
import com.curovia.service.AuthService;
import com.curovia.service.FamilyService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/family")
@CrossOrigin(origins = "*", maxAge = 3600)
public class FamilyController {

    private final FamilyService familyService;
    private final AuthService authService;

    public FamilyController(FamilyService familyService, AuthService authService) {
        this.familyService = familyService;
        this.authService = authService;
    }

    @GetMapping("/permissions")
    public ResponseEntity<ApiResponse<List<FamilyPermission>>> getMyPermissions() {
        User user = authService.getCurrentAuthenticatedUser();
        List<FamilyPermission> permissions = familyService.getPermissionsForPatient(user.getId());
        return ResponseEntity.ok(ApiResponse.ok("Family permissions retrieved", permissions));
    }

    @GetMapping("/accessible-plans")
    public ResponseEntity<ApiResponse<List<CarePlan>>> getAccessiblePlans() {
        User user = authService.getCurrentAuthenticatedUser();
        List<CarePlan> plans = familyService.getAccessiblePlansForFamilyMember(user.getId());
        return ResponseEntity.ok(ApiResponse.ok("Accessible family plans retrieved", plans));
    }

    @PostMapping("/share")
    public ResponseEntity<ApiResponse<FamilyPermission>> sharePlan(@RequestBody FamilyShareRequest request) {
        try {
            User patient = authService.getCurrentAuthenticatedUser();
            FamilyPermission perm = familyService.grantPermission(patient, request);
            return ResponseEntity.ok(ApiResponse.ok("Family access granted successfully!", perm));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @DeleteMapping("/permissions/{permissionId}")
    public ResponseEntity<ApiResponse<Void>> revokePermission(@PathVariable Long permissionId) {
        try {
            User patient = authService.getCurrentAuthenticatedUser();
            familyService.revokePermission(patient, permissionId);
            return ResponseEntity.ok(ApiResponse.ok("Permission revoked successfully", null));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }
}
