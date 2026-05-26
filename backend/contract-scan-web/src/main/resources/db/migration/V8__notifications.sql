-- =============================================================================
-- ContractScan AI — V8: Notifications (Real-time WebSocket Notifications)
-- =============================================================================

CREATE TABLE notifications (
    id                CHAR(36)     NOT NULL PRIMARY KEY,
    user_id           CHAR(36)     NOT NULL,
    workspace_id      CHAR(36)     NOT NULL,
    type              VARCHAR(64)  NOT NULL,
    title             VARCHAR(255) NOT NULL,
    message           TEXT         DEFAULT NULL,
    related_contract_id CHAR(36)   DEFAULT NULL,
    is_read           TINYINT(1)   NOT NULL DEFAULT 0,
    created_at        DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    KEY idx_notif_user (user_id, is_read),
    KEY idx_notif_workspace (workspace_id),
    CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
