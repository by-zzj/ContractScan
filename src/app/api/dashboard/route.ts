import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { contracts, workspaceMembers } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import { withErrorHandler } from "@/lib/api/route-handler";
import { unauthorized } from "@/lib/errors";
import { eq, and, sql, desc } from "drizzle-orm";

export const GET = withErrorHandler(async (_request: NextRequest) => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw unauthorized();

  const [member] = await db
    .select({ workspaceId: workspaceMembers.workspaceId })
    .from(workspaceMembers)
    .where(eq(workspaceMembers.userId, user.id))
    .limit(1);

  if (!member) {
    return NextResponse.json({
      data: {
        totalContracts: 0,
        highRiskClauses: 0,
        pendingContracts: 0,
        memberCount: 1,
        recentContracts: [],
      },
    });
  }

  const wid = member.workspaceId;

  const [
    [totalRow],
    [memberRow],
    [highRiskRow],
    [pendingRow],
    recentRows,
  ] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)` })
      .from(contracts)
      .where(
        and(
          eq(contracts.workspaceId, wid),
          sql`${contracts.deletedAt} IS NULL`,
        ),
      ),
    db
      .select({ count: sql<number>`count(*)` })
      .from(workspaceMembers)
      .where(eq(workspaceMembers.workspaceId, wid)),
    db
      .select({ total: sql<number>`COALESCE(SUM(${contracts.highRiskCount}), 0)` })
      .from(contracts)
      .where(
        and(
          eq(contracts.workspaceId, wid),
          eq(contracts.status, "completed"),
          sql`${contracts.deletedAt} IS NULL`,
        ),
      ),
    db
      .select({ count: sql<number>`count(*)` })
      .from(contracts)
      .where(
        and(
          eq(contracts.workspaceId, wid),
          sql`${contracts.status} IN ('uploading', 'pending', 'analyzing')`,
          sql`${contracts.deletedAt} IS NULL`,
        ),
      ),
    db
      .select({
        id: contracts.id,
        fileName: contracts.fileName,
        status: contracts.status,
        overallRiskScore: contracts.overallRiskScore,
        highRiskCount: contracts.highRiskCount,
        fileSize: contracts.fileSize,
        createdAt: contracts.createdAt,
      })
      .from(contracts)
      .where(
        and(
          eq(contracts.workspaceId, wid),
          sql`${contracts.deletedAt} IS NULL`,
        ),
      )
      .orderBy(desc(contracts.createdAt))
      .limit(5),
  ]);

  return NextResponse.json({
    data: {
      totalContracts: Number(totalRow?.count ?? 0),
      highRiskClauses: Number(highRiskRow?.total ?? 0),
      pendingContracts: Number(pendingRow?.count ?? 0),
      memberCount: Number(memberRow?.count ?? 1),
      recentContracts: recentRows,
    },
  });
});
