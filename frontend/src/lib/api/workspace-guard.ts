// =============================================================================
// Workspace Authorization Guard — Backend-enforced, client-side pass-through.
//
// The Spring Boot backend now handles all workspace and contract authorization.
// The backend returns 403 Forbidden if the user is not authorized, so the
// client-side guard is no longer needed. These functions remain as no-op stubs
// for backward compatibility.
// =============================================================================

/**
 * Verify a user belongs to a workspace. Trusts the backend to enforce auth.
 * The backend returns 403 if the user is not authorized.
 */
export async function requireWorkspaceMembership(
  _userId: string,
  _workspaceId: string,
): Promise<void> {
  // Backend enforces workspace auth at the API level.
}

/**
 * Load a contract and verify the user can access its workspace.
 * Trusts the backend to enforce auth — returns 403 if unauthorized.
 */
export async function requireContractAccess(
  _userId: string,
  _contractId: string,
): Promise<Record<string, unknown>> {
  // Backend enforces contract access at the API level.
  // Return an empty stub object for type compatibility.
  return {} as Record<string, unknown>;
}
