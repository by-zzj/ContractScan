-- =============================================================================
-- ContractScan AI — V12: Audit Log Enhancements
-- =============================================================================

ALTER TABLE audit_logs ADD COLUMN ip_address VARCHAR(64) DEFAULT NULL AFTER metadata;
ALTER TABLE audit_logs ADD COLUMN changes_json JSON DEFAULT NULL AFTER ip_address;
