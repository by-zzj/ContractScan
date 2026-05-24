-- =============================================================================
-- Row-Level Security Policies
-- Applies RLS to all multi-tenant tables for defense-in-depth.
-- Workspace-scoped tables enforce tenant isolation at the database level.
-- =============================================================================

-- Enable RLS on all multi-tenant tables
ALTER TABLE workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE contract_clauses ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_events ENABLE ROW LEVEL SECURITY;

-- Helper function: get user's workspaces
CREATE OR REPLACE FUNCTION user_workspace_ids()
RETURNS SETOF uuid AS $$
  SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid()
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- ---------------------------------------------------------------------------
-- workspaces — users can only see workspaces they belong to
-- ---------------------------------------------------------------------------
CREATE POLICY "workspaces_select" ON workspaces
  FOR SELECT USING (id IN (SELECT user_workspace_ids()));

CREATE POLICY "workspaces_insert" ON workspaces
  FOR INSERT WITH CHECK (true);

-- ---------------------------------------------------------------------------
-- workspace_members — users can see members of their workspaces
-- ---------------------------------------------------------------------------
CREATE POLICY "members_select" ON workspace_members
  FOR SELECT USING (workspace_id IN (SELECT user_workspace_ids()));

CREATE POLICY "members_insert" ON workspace_members
  FOR INSERT WITH CHECK (workspace_id IN (SELECT user_workspace_ids()));

CREATE POLICY "members_update" ON workspace_members
  FOR UPDATE USING (workspace_id IN (SELECT user_workspace_ids()));

CREATE POLICY "members_delete" ON workspace_members
  FOR DELETE USING (workspace_id IN (SELECT user_workspace_ids()));

-- ---------------------------------------------------------------------------
-- workspace_invitations — members can see and manage invitations
-- ---------------------------------------------------------------------------
CREATE POLICY "invitations_select" ON workspace_invitations
  FOR SELECT USING (workspace_id IN (SELECT user_workspace_ids()));

CREATE POLICY "invitations_insert" ON workspace_invitations
  FOR INSERT WITH CHECK (workspace_id IN (SELECT user_workspace_ids()));

-- ---------------------------------------------------------------------------
-- contracts — workspace-scoped
-- ---------------------------------------------------------------------------
CREATE POLICY "contracts_select" ON contracts
  FOR SELECT USING (workspace_id IN (SELECT user_workspace_ids()));

CREATE POLICY "contracts_insert" ON contracts
  FOR INSERT WITH CHECK (workspace_id IN (SELECT user_workspace_ids()));

CREATE POLICY "contracts_update" ON contracts
  FOR UPDATE USING (workspace_id IN (SELECT user_workspace_ids()));

CREATE POLICY "contracts_delete" ON contracts
  FOR DELETE USING (workspace_id IN (SELECT user_workspace_ids()));

-- ---------------------------------------------------------------------------
-- contract_clauses — scoped via parent contract
-- ---------------------------------------------------------------------------
CREATE POLICY "clauses_select" ON contract_clauses
  FOR SELECT USING (
    contract_id IN (SELECT id FROM contracts WHERE workspace_id IN (SELECT user_workspace_ids()))
  );

CREATE POLICY "clauses_insert" ON contract_clauses
  FOR INSERT WITH CHECK (
    contract_id IN (SELECT id FROM contracts WHERE workspace_id IN (SELECT user_workspace_ids()))
  );

CREATE POLICY "clauses_update" ON contract_clauses
  FOR UPDATE USING (
    contract_id IN (SELECT id FROM contracts WHERE workspace_id IN (SELECT user_workspace_ids()))
  );

-- ---------------------------------------------------------------------------
-- subscriptions — workspace-scoped
-- ---------------------------------------------------------------------------
CREATE POLICY "subscriptions_select" ON subscriptions
  FOR SELECT USING (workspace_id IN (SELECT user_workspace_ids()));

-- ---------------------------------------------------------------------------
-- usage_records — workspace-scoped
-- ---------------------------------------------------------------------------
CREATE POLICY "usage_select" ON usage_records
  FOR SELECT USING (workspace_id IN (SELECT user_workspace_ids()));

-- ---------------------------------------------------------------------------
-- audit_logs — workspace-scoped read-only
-- ---------------------------------------------------------------------------
CREATE POLICY "audit_select" ON audit_logs
  FOR SELECT USING (workspace_id IN (SELECT user_workspace_ids()));

-- ---------------------------------------------------------------------------
-- subscription_events — workspace-scoped
-- ---------------------------------------------------------------------------
CREATE POLICY "sub_events_select" ON subscription_events
  FOR SELECT USING (workspace_id IN (SELECT user_workspace_ids()));
