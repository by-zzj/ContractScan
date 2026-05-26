-- =============================================================================
-- ContractScan AI — V2: Document Annotations
-- =============================================================================

CREATE TABLE document_annotations (
    id              CHAR(36)     NOT NULL PRIMARY KEY,
    contract_id     CHAR(36)     NOT NULL,
    user_id         CHAR(36)     NOT NULL,
    annotation_type VARCHAR(32)  NOT NULL DEFAULT 'highlight',
    color           VARCHAR(32)  NOT NULL DEFAULT '#FFE082',
    annotation_data JSON         NOT NULL,
    content         TEXT         DEFAULT NULL,
    risk_info       JSON         DEFAULT NULL,
    created_at      DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at      DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    CONSTRAINT chk_ann_type CHECK (annotation_type IN ('highlight', 'underline', 'comment', 'strikeout', 'rectangle')),
    KEY idx_annotations_contract (contract_id),
    KEY idx_annotations_user (user_id),
    CONSTRAINT fk_ann_contract FOREIGN KEY (contract_id) REFERENCES contracts(id) ON DELETE CASCADE,
    CONSTRAINT fk_ann_user FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
