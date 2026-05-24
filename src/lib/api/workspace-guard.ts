// =============================================================================
// Workspace Authorization Guard — Shared workspace membership checks.
// =============================================================================

import { db } from "@/lib/db";
import { workspaces, workspaceMembers, contracts } from "@/lib/db/schema";
import { notFound, forbidden } from "@/lib/errors";
import { eq, and } from "drizzle-orm";

/** Verify a user belongs to a workspace. Throws if not. */
export async function requireWorkspaceMembership(
  userId: string,
  workspaceId: string,
): Promise<void> {
  const [membership] = await db
    .select({ id: workspaceMembers.id })
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, workspaceId),
        eq(workspaceMembers.userId, userId),
      ),
    )
    .limit(1);

  if (!membership) throw forbidden();
}

/** Load a contract and verify the user can access its workspace. */
export async function requireContractAccess(
  userId: string,
  contractId: string,
) {
  const [contract] = await db
    .select()
    .from(contracts)
    .where(eq(contracts.id, contractId))
    .limit(1);

  if (!contract || contract.deletedAt) throw notFound("合同");

  await requireWorkspaceMembership(userId, contract.workspaceId);

  return contract;
}
