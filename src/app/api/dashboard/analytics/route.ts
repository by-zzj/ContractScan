import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { contracts, workspaceMembers, contractClauses } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import { withErrorHandler } from "@/lib/api/route-handler";
import { unauthorized } from "@/lib/errors";
import { eq, and, sql, desc, gte, count } from "drizzle-orm";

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
        monthlyTrend: [],
        riskDistribution: [],
        categoryBreakdown: [],
        riskScoreHistory: [],
      },
    });
  }

  const wid = member.workspaceId;
  const now = new Date();
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

  const [
    monthlyRows,
    riskDistRows,
    categoryRows,
    scoreRows,
  ] = await Promise.all([
    // Monthly contract counts
    db
      .select({
        month: sql<string>`TO_CHAR(${contracts.createdAt}, 'YYYY-MM')`,
        total: count(),
      })
      .from(contracts)
      .where(
        and(
          eq(contracts.workspaceId, wid),
          sql`${contracts.deletedAt} IS NULL`,
          gte(contracts.createdAt, sixMonthsAgo),
        ),
      )
      .groupBy(sql`TO_CHAR(${contracts.createdAt}, 'YYYY-MM')`)
      .orderBy(sql`TO_CHAR(${contracts.createdAt}, 'YYYY-MM')`),

    // Risk distribution across all completed contracts
    db
      .select({
        riskLevel: contractClauses.riskLevel,
        total: count(),
      })
      .from(contractClauses)
      .innerJoin(contracts, eq(contracts.id, contractClauses.contractId))
      .where(
        and(
          eq(contracts.workspaceId, wid),
          eq(contracts.status, "completed"),
          sql`${contracts.deletedAt} IS NULL`,
        ),
      )
      .groupBy(contractClauses.riskLevel),

    // Category breakdown
    db
      .select({
        category: contractClauses.category,
        total: count(),
      })
      .from(contractClauses)
      .innerJoin(contracts, eq(contracts.id, contractClauses.contractId))
      .where(
        and(
          eq(contracts.workspaceId, wid),
          eq(contracts.status, "completed"),
          sql`${contracts.deletedAt} IS NULL`,
        ),
      )
      .groupBy(contractClauses.category)
      .orderBy(desc(count())),

    // Risk score history (recent 12 completed)
    db
      .select({
        fileName: contracts.fileName,
        overallRiskScore: contracts.overallRiskScore,
        createdAt: contracts.createdAt,
      })
      .from(contracts)
      .where(
        and(
          eq(contracts.workspaceId, wid),
          eq(contracts.status, "completed"),
          sql`${contracts.overallRiskScore} IS NOT NULL`,
          sql`${contracts.deletedAt} IS NULL`,
        ),
      )
      .orderBy(desc(contracts.createdAt))
      .limit(12),
  ]);

  // Fill in missing months
  const monthlyMap = new Map<string, number>();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    monthlyMap.set(key, 0);
  }
  for (const row of monthlyRows) {
    monthlyMap.set(row.month, Number(row.total));
  }

  return NextResponse.json({
    data: {
      monthlyTrend: Array.from(monthlyMap.entries()).map(([month, total]) => ({
        month,
        total,
      })),
      riskDistribution: riskDistRows.map((r) => ({
        riskLevel: r.riskLevel,
        total: Number(r.total),
      })),
      categoryBreakdown: categoryRows.slice(0, 8).map((r) => ({
        category: r.category,
        total: Number(r.total),
      })),
      riskScoreHistory: scoreRows.reverse().map((r) => ({
        fileName: r.fileName,
        overallRiskScore: r.overallRiskScore,
        createdAt: r.createdAt,
      })),
    },
  });
});
