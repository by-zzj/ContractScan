-- =============================================================================
-- ContractScan AI — V3: Approval Workflow
-- =============================================================================

CREATE TABLE approval_processes (
    id            CHAR(36)     NOT NULL PRIMARY KEY,
    contract_id   CHAR(36)     NOT NULL,
    workspace_id  CHAR(36)     NOT NULL,
    created_by    CHAR(36)     NOT NULL,
    title         VARCHAR(255) NOT NULL,
    status        VARCHAR(32)  NOT NULL DEFAULT 'pending',
    created_at    DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at    DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    CONSTRAINT chk_ap_status CHECK (status IN ('pending','in_progress','approved','rejected','cancelled')),
    KEY idx_ap_contract (contract_id),
    KEY idx_ap_workspace (workspace_id),
    CONSTRAINT fk_ap_contract FOREIGN KEY (contract_id) REFERENCES contracts(id) ON DELETE CASCADE,
    CONSTRAINT fk_ap_workspace FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE,
    CONSTRAINT fk_ap_creator FOREIGN KEY (created_by) REFERENCES profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE approval_steps (
    id              CHAR(36)     NOT NULL PRIMARY KEY,
    process_id      CHAR(36)     NOT NULL,
    step_order      INT          NOT NULL,
    approver_id     CHAR(36)     NOT NULL,
    status          VARCHAR(32)  NOT NULL DEFAULT 'pending',
    comment         TEXT         DEFAULT NULL,
    decided_at      DATETIME(3)  DEFAULT NULL,
    created_at      DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    CONSTRAINT chk_as_status CHECK (status IN ('pending','approved','rejected','skipped')),
    UNIQUE KEY uq_as_process_order (process_id, step_order),
    KEY idx_as_approver (approver_id),
    CONSTRAINT fk_as_process FOREIGN KEY (process_id) REFERENCES approval_processes(id) ON DELETE CASCADE,
    CONSTRAINT fk_as_approver FOREIGN KEY (approver_id) REFERENCES profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
