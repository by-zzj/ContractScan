-- =============================================================================
-- ContractScan AI — MySQL 8.0 Initial Schema
-- 从 PostgreSQL (Supabase) 迁移至 MySQL
-- =============================================================================

-- 1. workspaces
CREATE TABLE workspaces (
    id            CHAR(36)     NOT NULL PRIMARY KEY,
    name          VARCHAR(255) NOT NULL,
    slug          VARCHAR(255) NOT NULL,
    created_at    DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at    DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    UNIQUE KEY uk_slug (slug),
    KEY idx_workspaces_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. profiles (replaces Supabase auth.users)
CREATE TABLE profiles (
    id                      CHAR(36)     NOT NULL PRIMARY KEY,
    email                   VARCHAR(255) NOT NULL,
    password_hash           VARCHAR(255) NOT NULL,
    full_name               VARCHAR(255) NOT NULL,
    avatar_url              VARCHAR(500)  DEFAULT NULL,
    language                VARCHAR(10)  NOT NULL DEFAULT 'zh-CN',
    email_verified_at       DATETIME(3)  DEFAULT NULL,
    refresh_token           VARCHAR(500) DEFAULT NULL,
    refresh_token_expires_at DATETIME(3) DEFAULT NULL,
    onboarding_completed_at  DATETIME(3) DEFAULT NULL,
    created_at              DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at              DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    UNIQUE KEY uk_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. workspace_members
CREATE TABLE workspace_members (
    id            CHAR(36)     NOT NULL PRIMARY KEY,
    workspace_id  CHAR(36)     NOT NULL,
    user_id       CHAR(36)     NOT NULL,
    role          VARCHAR(32)  NOT NULL DEFAULT 'member',
    joined_at     DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    invited_by    CHAR(36)     DEFAULT NULL,
    CONSTRAINT chk_wm_role CHECK (role IN ('owner', 'admin', 'member', 'viewer')),
    UNIQUE KEY uq_workspace_members_workspace_user (workspace_id, user_id),
    KEY idx_members_workspace (workspace_id),
    KEY idx_members_user (user_id),
    CONSTRAINT fk_wm_workspace FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE,
    CONSTRAINT fk_wm_user FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE,
    CONSTRAINT fk_wm_inviter FOREIGN KEY (invited_by) REFERENCES profiles(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. workspace_invitations
CREATE TABLE workspace_invitations (
    id             CHAR(36)     NOT NULL PRIMARY KEY,
    workspace_id   CHAR(36)     NOT NULL,
    invited_by     CHAR(36)     NOT NULL,
    invitee_email  VARCHAR(255) NOT NULL,
    token          VARCHAR(255) NOT NULL,
    role           VARCHAR(32)  NOT NULL DEFAULT 'member',
    status         VARCHAR(32)  NOT NULL DEFAULT 'pending',
    expires_at     DATETIME(3)  NOT NULL,
    created_at     DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    CONSTRAINT chk_wi_status CHECK (status IN ('pending', 'accepted', 'declined', 'expired')),
    CONSTRAINT chk_wi_role CHECK (role IN ('owner', 'admin', 'member', 'viewer')),
    UNIQUE KEY uk_invitations_token (token),
    KEY idx_invitations_workspace (workspace_id),
    KEY idx_invitations_email (invitee_email),
    CONSTRAINT fk_wi_workspace FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE,
    CONSTRAINT fk_wi_inviter FOREIGN KEY (invited_by) REFERENCES profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. contracts
CREATE TABLE contracts (
    id                CHAR(36)     NOT NULL PRIMARY KEY,
    workspace_id      CHAR(36)     NOT NULL,
    uploaded_by       CHAR(36)     NOT NULL,
    file_name         VARCHAR(255) NOT NULL,
    file_path         VARCHAR(500) DEFAULT NULL,
    file_size         BIGINT       NOT NULL,
    file_type         VARCHAR(128)  NOT NULL,
    file_hash         VARCHAR(64)  DEFAULT NULL,
    page_count        INT          DEFAULT NULL,
    status            VARCHAR(32)  NOT NULL DEFAULT 'pending',
    overall_risk_score DECIMAL(5,2) DEFAULT NULL,
    high_risk_count   INT          NOT NULL DEFAULT 0,
    medium_risk_count INT          NOT NULL DEFAULT 0,
    low_risk_count    INT          NOT NULL DEFAULT 0,
    deleted_at        DATETIME(3)  DEFAULT NULL,
    created_at        DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at        DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    CONSTRAINT chk_contract_status CHECK (status IN ('uploading', 'pending', 'analyzing', 'completed', 'failed')),
    CONSTRAINT chk_file_type CHECK (file_type IN ('pdf', 'docx', 'application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')),
    CONSTRAINT chk_file_size_range CHECK (file_size > 0 AND file_size <= 20971520),
    KEY idx_contracts_workspace_status (workspace_id, status, created_at),
    KEY idx_contracts_workspace_risk (workspace_id, overall_risk_score),
    KEY idx_contracts_file_hash (file_hash),
    KEY idx_contracts_deleted (deleted_at),
    CONSTRAINT fk_contracts_workspace FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE,
    CONSTRAINT fk_contracts_uploader FOREIGN KEY (uploaded_by) REFERENCES profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. contract_clauses
CREATE TABLE contract_clauses (
    id                 CHAR(36)     NOT NULL PRIMARY KEY,
    contract_id        CHAR(36)     NOT NULL,
    clause_text        TEXT         NOT NULL,
    clause_hash        VARCHAR(64)  NOT NULL,
    risk_level         VARCHAR(32)  NOT NULL,
    risk_score         DECIMAL(5,2) NOT NULL,
    category           VARCHAR(64)  NOT NULL,
    explanation        TEXT         NOT NULL,
    suggestion         TEXT         NOT NULL,
    suggested_language TEXT         DEFAULT NULL,
    page_number        INT          DEFAULT NULL,
    position_data      JSON         DEFAULT NULL,
    user_note          TEXT         DEFAULT NULL,
    is_risk_accepted   TINYINT(1)   NOT NULL DEFAULT 0,
    created_at         DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    CONSTRAINT chk_cl_risk_level CHECK (risk_level IN ('high', 'medium', 'low', 'info')),
    CONSTRAINT chk_cl_category CHECK (category IN (
        'indemnification','limitation_of_liability','termination','confidentiality',
        'payment_terms','intellectual_property','non_compete','governing_law',
        'force_majeure','data_privacy','warranty','dispute_resolution','other')),
    CONSTRAINT chk_risk_score_range CHECK (risk_score >= 0 AND risk_score <= 100),
    UNIQUE KEY uq_clauses_contract_hash (contract_id, clause_hash),
    KEY idx_clauses_contract (contract_id, risk_level),
    KEY idx_clauses_hash (clause_hash),
    KEY idx_clauses_category (category),
    CONSTRAINT fk_clauses_contract FOREIGN KEY (contract_id) REFERENCES contracts(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. clause_comments
CREATE TABLE clause_comments (
    id                CHAR(36)     NOT NULL PRIMARY KEY,
    clause_id         CHAR(36)     NOT NULL,
    contract_id       CHAR(36)     NOT NULL,
    workspace_id      CHAR(36)     NOT NULL,
    author_id         CHAR(36)     NOT NULL,
    parent_comment_id CHAR(36)     DEFAULT NULL,
    body              TEXT         NOT NULL,
    edited_at         DATETIME(3)  DEFAULT NULL,
    created_at        DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    KEY idx_comments_clause (clause_id, created_at),
    KEY idx_comments_contract (contract_id),
    KEY idx_comments_author (author_id),
    KEY idx_comments_parent (parent_comment_id),
    CONSTRAINT fk_cc_clause FOREIGN KEY (clause_id) REFERENCES contract_clauses(id) ON DELETE CASCADE,
    CONSTRAINT fk_cc_contract FOREIGN KEY (contract_id) REFERENCES contracts(id) ON DELETE CASCADE,
    CONSTRAINT fk_cc_workspace FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE,
    CONSTRAINT fk_cc_author FOREIGN KEY (author_id) REFERENCES profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. subscriptions
CREATE TABLE subscriptions (
    id                      CHAR(36)     NOT NULL PRIMARY KEY,
    workspace_id            CHAR(36)     NOT NULL,
    stripe_customer_id      VARCHAR(255) DEFAULT NULL,
    stripe_subscription_id  VARCHAR(255) DEFAULT NULL,
    tier                    VARCHAR(32)  NOT NULL DEFAULT 'free',
    status                  VARCHAR(32)  NOT NULL DEFAULT 'active',
    current_period_start    DATETIME(3)  DEFAULT NULL,
    current_period_end      DATETIME(3)  DEFAULT NULL,
    canceled_at             DATETIME(3)  DEFAULT NULL,
    created_at              DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at              DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    CONSTRAINT chk_sub_tier CHECK (tier IN ('free', 'pro', 'enterprise')),
    CONSTRAINT chk_sub_status CHECK (status IN ('active', 'past_due', 'canceled', 'trialing')),
    UNIQUE KEY uk_sub_workspace (workspace_id),
    UNIQUE KEY uk_sub_stripe_customer (stripe_customer_id),
    UNIQUE KEY uk_sub_stripe_sub (stripe_subscription_id),
    KEY idx_subscriptions_stripe_customer (stripe_customer_id),
    KEY idx_subscriptions_stripe_sub (stripe_subscription_id),
    CONSTRAINT fk_sub_workspace FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. usage_records
CREATE TABLE usage_records (
    id             CHAR(36)     NOT NULL PRIMARY KEY,
    workspace_id   CHAR(36)     NOT NULL,
    contract_id    CHAR(36)     DEFAULT NULL,
    action         VARCHAR(64)  NOT NULL,
    tokens_used    INT          NOT NULL DEFAULT 0,
    ai_model       VARCHAR(64)  NOT NULL,
    ai_cost_cents  INT          NOT NULL DEFAULT 0,
    created_at     DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    KEY idx_usage_workspace_time (workspace_id, created_at),
    CONSTRAINT fk_ur_workspace FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE,
    CONSTRAINT fk_ur_contract FOREIGN KEY (contract_id) REFERENCES contracts(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. audit_logs
CREATE TABLE audit_logs (
    id             CHAR(36)     NOT NULL PRIMARY KEY,
    workspace_id   CHAR(36)     DEFAULT NULL,
    actor_id       CHAR(36)     DEFAULT NULL,
    action         VARCHAR(128) NOT NULL,
    resource_type  VARCHAR(64)  NOT NULL,
    resource_id    CHAR(36)     NOT NULL,
    metadata       JSON         DEFAULT NULL,
    created_at     DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    KEY idx_audit_workspace_time (workspace_id, created_at),
    KEY idx_audit_resource (resource_type, resource_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. ai_analysis_cache
CREATE TABLE ai_analysis_cache (
    id                 CHAR(36)     NOT NULL PRIMARY KEY,
    clause_hash        VARCHAR(64)  NOT NULL,
    risk_level         VARCHAR(32)  NOT NULL,
    risk_score         DECIMAL(5,2) NOT NULL,
    category           VARCHAR(64)  NOT NULL,
    explanation        TEXT         NOT NULL,
    suggestion         TEXT         NOT NULL,
    suggested_language TEXT         DEFAULT NULL,
    ai_model           VARCHAR(64)  NOT NULL,
    hit_count          INT          NOT NULL DEFAULT 1,
    created_at         DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at         DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    CONSTRAINT chk_cache_risk_level CHECK (risk_level IN ('high', 'medium', 'low', 'info')),
    UNIQUE KEY uk_cache_hash (clause_hash),
    KEY idx_cache_hash (clause_hash),
    KEY idx_cache_hit_count (hit_count)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. stripe_events
CREATE TABLE stripe_events (
    id               CHAR(36)     NOT NULL PRIMARY KEY,
    stripe_event_id  VARCHAR(255) NOT NULL,
    event_type       VARCHAR(128) NOT NULL,
    raw_body         TEXT         DEFAULT NULL,
    processed_at     DATETIME(3)  DEFAULT NULL,
    created_at       DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    UNIQUE KEY uk_stripe_events_event_id (stripe_event_id),
    KEY idx_stripe_events_event_id (stripe_event_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. subscription_events
CREATE TABLE subscription_events (
    id                      CHAR(36)     NOT NULL PRIMARY KEY,
    workspace_id            CHAR(36)     NOT NULL,
    event_type              VARCHAR(128) NOT NULL,
    from_tier               VARCHAR(32)  DEFAULT NULL,
    to_tier                 VARCHAR(32)  DEFAULT NULL,
    stripe_subscription_id  VARCHAR(255) DEFAULT NULL,
    created_at              DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    CONSTRAINT chk_se_from_tier CHECK (from_tier IS NULL OR from_tier IN ('free', 'pro', 'enterprise')),
    CONSTRAINT chk_se_to_tier CHECK (to_tier IS NULL OR to_tier IN ('free', 'pro', 'enterprise')),
    KEY idx_sub_events_workspace (workspace_id, created_at),
    CONSTRAINT fk_se_workspace FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. rate_limits
CREATE TABLE rate_limits (
    id           BIGINT AUTO_INCREMENT PRIMARY KEY,
    rl_key       VARCHAR(255) NOT NULL,
    window_start DATETIME(3)  NOT NULL,
    count        INT          NOT NULL DEFAULT 1,
    created_at   DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    UNIQUE KEY uq_rate_limits_key_window (rl_key, window_start)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
