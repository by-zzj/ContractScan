import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { contracts, usageRecords } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import { withErrorHandler } from "@/lib/api/route-handler";
import { unauthorized } from "@/lib/errors";
import { requireWorkspaceMembership } from "@/lib/api/workspace-guard";
import { eq, and, gte, isNull, count, sum } from "drizzle-orm";

export const GET = withErrorHandler(async (
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw unauthorized();

  const { id: workspaceId } = await params;
  await requireWorkspaceMembership(user.id, workspaceId);

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [totalResult] = await db
    .select({ count: count() })
    .from(contracts)
    .where(and(
      eq(contracts.workspaceId, workspaceId),
      isNull(contracts.deletedAt),
    ));

  const [monthlyResult] = await db
    .select({ count: count() })
    .from(contracts)
    .where(and(
      eq(contracts.workspaceId, workspaceId),
      gte(contracts.createdAt, monthStart),
    ));

  const [usageResult] = await db
    .select({
      totalAnalyses: count(),
      totalTokens: sum(usageRecords.tokensUsed),
      totalCostCents: sum(usageRecords.aiCostCents),
    })
    .from(usageRecords)
    .where(
      and(
        eq(usageRecords.workspaceId, workspaceId),
        gte(usageRecords.createdAt, monthStart),
      ),
    );

  return NextResponse.json({
    data: {
      totalContracts: totalResult?.count ?? 0,
      monthlyContracts: monthlyResult?.count ?? 0,
      monthlyAnalyses: usageResult?.totalAnalyses ?? 0,
      monthlyTokens: usageResult?.totalTokens ?? 0,
      monthlyCostCents: usageResult?.totalCostCents ?? 0,
    },
  });
});
