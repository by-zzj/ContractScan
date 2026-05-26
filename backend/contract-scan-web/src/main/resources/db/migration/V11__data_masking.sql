-- =============================================================================
-- ContractScan AI — V11: Data Masking
-- =============================================================================

ALTER TABLE contracts ADD COLUMN is_masked TINYINT(1) NOT NULL DEFAULT 0;
