-- =============================================================================
-- ContractScan AI — V10: Granular Workspace Permissions
-- =============================================================================

CREATE TABLE workspace_permissions (
    id CHAR(36) NOT NULL PRIMARY KEY,
    workspace_id CHAR(36) NOT NULL,
    user_id CHAR(36) NOT NULL,
    resource_type VARCHAR(64) NOT NULL,
    resource_id CHAR(36) NOT NULL,
    permission VARCHAR(64) NOT NULL,
    granted_by CHAR(36) NOT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    UNIQUE KEY uk_perm (workspace_id, user_id, resource_type, resource_id, permission),
    KEY idx_perm_user (user_id),
    CONSTRAINT fk_perm_workspace FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE,
    CONSTRAINT fk_perm_user FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE,
    CONSTRAINT fk_perm_grantor FOREIGN KEY (granted_by) REFERENCES profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
