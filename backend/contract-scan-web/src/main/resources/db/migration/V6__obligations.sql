-- =============================================================================
-- ContractScan AI — V6: Obligations (Obligation Extraction & Due Reminder)
-- =============================================================================

CREATE TABLE obligations (
    id              CHAR(36)     NOT NULL PRIMARY KEY,
    contract_id     CHAR(36)     NOT NULL,
    workspace_id    CHAR(36)     NOT NULL,
    clause_id       CHAR(36)     DEFAULT NULL,
    title           VARCHAR(255) NOT NULL,
    description     TEXT         DEFAULT NULL,
    obligation_type VARCHAR(64)  NOT NULL DEFAULT 'general',
    due_date        DATE         DEFAULT NULL,
    completed_at    DATETIME(3)  DEFAULT NULL,
    status          VARCHAR(32)  NOT NULL DEFAULT 'pending',
    priority        VARCHAR(32)  NOT NULL DEFAULT 'medium',
    assigned_to     CHAR(36)     DEFAULT NULL,
    reminder_days   INT          DEFAULT 7,
    last_reminded_at DATETIME(3) DEFAULT NULL,
    created_at      DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at      DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    CONSTRAINT chk_ob_type CHECK (obligation_type IN ('payment','delivery','renewal','termination','milestone','general')),
    CONSTRAINT chk_ob_status CHECK (status IN ('pending','in_progress','completed','overdue','waived')),
    CONSTRAINT chk_ob_priority CHECK (priority IN ('high','medium','low')),
    KEY idx_ob_contract (contract_id),
    KEY idx_ob_due_date (due_date, status),
    KEY idx_ob_assigned (assigned_to),
    KEY idx_ob_workspace (workspace_id),
    CONSTRAINT fk_ob_contract FOREIGN KEY (contract_id) REFERENCES contracts(id) ON DELETE CASCADE,
    CONSTRAINT fk_ob_workspace FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE,
    CONSTRAINT fk_ob_clause FOREIGN KEY (clause_id) REFERENCES contract_clauses(id) ON DELETE SET NULL,
    CONSTRAINT fk_ob_assignee FOREIGN KEY (assigned_to) REFERENCES profiles(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
