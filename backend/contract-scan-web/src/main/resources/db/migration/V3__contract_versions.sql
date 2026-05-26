-- =============================================================================
-- ContractScan AI — V3: Contract Version Management
-- =============================================================================

ALTER TABLE contracts ADD COLUMN version INT NOT NULL DEFAULT 1;

ALTER TABLE contracts ADD COLUMN parent_contract_id CHAR(36) DEFAULT NULL;

ALTER TABLE contracts ADD COLUMN version_note VARCHAR(500) DEFAULT NULL;

ALTER TABLE contracts ADD COLUMN change_summary JSON DEFAULT NULL;

CREATE INDEX idx_contracts_parent ON contracts(parent_contract_id);

ALTER TABLE contracts ADD CONSTRAINT fk_contracts_parent
    FOREIGN KEY (parent_contract_id) REFERENCES contracts(id) ON DELETE SET NULL;
