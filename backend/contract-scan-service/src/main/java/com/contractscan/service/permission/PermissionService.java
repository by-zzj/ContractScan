package com.contractscan.service.permission;

import com.contractscan.common.dto.PermissionResponse;

import java.util.List;

public interface PermissionService {

    /**
     * Grant a specific permission to a user on a resource.
     * Always allows workspace OWNER/ADMIN to grant.
     */
    PermissionResponse grantPermission(String workspaceId, String granterId, String userId,
                                       String resourceType, String resourceId, String permission);

    /**
     * Revoke a specific permission by its ID.
     */
    void revokePermission(String workspaceId, String permissionId);

    /**
     * Check if a user has a specific permission on a resource.
     * OWNER/ADMIN always have access (bypass).
     */
    boolean checkPermission(String workspaceId, String userId,
                            String resourceType, String resourceId, String permission);

    /**
     * Require permission — throws FORBIDDEN if denied.
     * OWNER/ADMIN always pass.
     */
    void requirePermission(String workspaceId, String userId,
                           String resourceType, String resourceId, String permission);

    /**
     * List all permissions for a specific resource.
     */
    List<PermissionResponse> getResourcePermissions(String workspaceId,
                                                     String resourceType, String resourceId);

    /**
     * List all permissions held by a user in a workspace.
     */
    List<PermissionResponse> getUserPermissions(String workspaceId, String userId);
}
