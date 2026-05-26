-- =============================================================================
-- ContractScan AI — V9: OAuth2 / SSO Support
-- =============================================================================

ALTER TABLE profiles ADD COLUMN oauth_provider VARCHAR(32) DEFAULT NULL AFTER avatar_url;
ALTER TABLE profiles ADD COLUMN oauth_provider_id VARCHAR(255) DEFAULT NULL AFTER oauth_provider;
CREATE UNIQUE INDEX idx_oauth ON profiles(oauth_provider, oauth_provider_id);
