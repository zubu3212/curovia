package com.curovia.dto;

import com.curovia.entity.FamilyPermission;

public class FamilyShareRequest {
    private String familyUserEmailOrUsername;
    private String relationship; // e.g., "Daughter", "Son", "Spouse"
    private FamilyPermission.PermissionLevel permissionLevel = FamilyPermission.PermissionLevel.READ_ONLY;

    public FamilyShareRequest() {}

    public String getFamilyUserEmailOrUsername() { return familyUserEmailOrUsername; }
    public void setFamilyUserEmailOrUsername(String familyUserEmailOrUsername) { this.familyUserEmailOrUsername = familyUserEmailOrUsername; }

    public String getRelationship() { return relationship; }
    public void setRelationship(String relationship) { this.relationship = relationship; }

    public FamilyPermission.PermissionLevel getPermissionLevel() { return permissionLevel; }
    public void setPermissionLevel(FamilyPermission.PermissionLevel permissionLevel) { this.permissionLevel = permissionLevel; }
}
