-- =============================================================================
-- ContractScan AI — V5: Clause Library & Template Management
-- =============================================================================

CREATE TABLE clause_library (
    id              CHAR(36)     NOT NULL PRIMARY KEY,
    workspace_id    CHAR(36)     NOT NULL,
    created_by      CHAR(36)     NOT NULL,
    title           VARCHAR(255) NOT NULL,
    content         TEXT         NOT NULL,
    category        VARCHAR(64)  NOT NULL,
    tags            JSON         DEFAULT NULL,
    risk_level      VARCHAR(32)  DEFAULT NULL,
    usage_count     INT          NOT NULL DEFAULT 0,
    is_public       TINYINT(1)   NOT NULL DEFAULT 0,
    created_at      DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at      DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    CONSTRAINT chk_lib_risk_level CHECK (risk_level IS NULL OR risk_level IN ('high', 'medium', 'low', 'info')),
    KEY idx_cl_workspace (workspace_id),
    KEY idx_cl_category (category),
    KEY idx_cl_public (is_public),
    FULLTEXT KEY ft_clause_content (title, content),
    CONSTRAINT fk_cl_workspace FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE,
    CONSTRAINT fk_cl_creator FOREIGN KEY (created_by) REFERENCES profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE contract_templates (
    id              CHAR(36)     NOT NULL PRIMARY KEY,
    workspace_id    CHAR(36)     NOT NULL,
    created_by      CHAR(36)     NOT NULL,
    name            VARCHAR(255) NOT NULL,
    description     TEXT         DEFAULT NULL,
    clause_ids      JSON         NOT NULL,
    is_default      TINYINT(1)   NOT NULL DEFAULT 0,
    created_at      DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at      DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    KEY idx_ct_workspace (workspace_id),
    CONSTRAINT fk_ct_workspace FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE,
    CONSTRAINT fk_ct_creator FOREIGN KEY (created_by) REFERENCES profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
