-- =============================================================================
-- ContractScan AI — V7: Contract Tags
-- =============================================================================

ALTER TABLE contracts ADD COLUMN tags JSON DEFAULT NULL AFTER change_summary;

CREATE TABLE contract_tags (
    id            CHAR(36)     NOT NULL PRIMARY KEY,
    workspace_id  CHAR(36)     NOT NULL,
    name          VARCHAR(64)  NOT NULL,
    color         VARCHAR(32)  NOT NULL DEFAULT '#3B82F6',
    usage_count   INT          NOT NULL DEFAULT 0,
    created_at    DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    UNIQUE KEY uq_tags_workspace_name (workspace_id, name),
    KEY idx_tags_workspace (workspace_id),
    CONSTRAINT fk_tags_workspace FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
