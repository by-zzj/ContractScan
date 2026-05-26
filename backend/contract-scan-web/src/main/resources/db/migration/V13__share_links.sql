-- =============================================================================
-- ContractScan AI — V13: External Share Links
-- =============================================================================

CREATE TABLE share_links (
    id           CHAR(36)      NOT NULL PRIMARY KEY,
    workspace_id CHAR(36)      NOT NULL,
    contract_id  CHAR(36)      NOT NULL,
    created_by   CHAR(36)      NOT NULL,
    token        VARCHAR(128)  NOT NULL,
    password     VARCHAR(255)  DEFAULT NULL,
    expires_at   DATETIME(3)   DEFAULT NULL,
    view_count   INT           NOT NULL DEFAULT 0,
    created_at   DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    UNIQUE KEY uk_share_token (token),
    KEY idx_share_contract (contract_id),
    CONSTRAINT fk_share_workspace FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE,
    CONSTRAINT fk_share_contract FOREIGN KEY (contract_id) REFERENCES contracts(id) ON DELETE CASCADE,
    CONSTRAINT fk_share_user FOREIGN KEY (created_by) REFERENCES profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
