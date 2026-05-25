import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { contracts } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import { withErrorHandler } from "@/lib/api/route-handler";
import { unauthorized, notFound } from "@/lib/errors";
import { requireContractAccess } from "@/lib/api/workspace-guard";
import { eq, and, lt, sql } from "drizzle-orm";

const STUCK_THRESHOLD_MINUTES = 15;

export const POST = withErrorHandler(async (_request, ctx) => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw unauthorized();

  const { id: contractId } = await ctx.params;

  const contract = await requireContractAccess(user.id, contractId);

  if (contract.status !== "analyzing") {
    throw notFound("合同不在分析状态中");
  }

  const stuckAt = new Date(Date.now() - STUCK_THRESHOLD_MINUTES * 60 * 1000);
  if (new Date(contract.updatedAt) > stuckAt) {
    throw notFound("分析任务仍在正常处理中");
  }

  await db
    .update(contracts)
    .set({ status: "pending" })
    .where(eq(contracts.id, contractId));

  return NextResponse.json({
    data: { message: "分析任务已重置为待处理状态", contractId },
  });
});

export const GET = withErrorHandler(async () => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw unauthorized();

  const stuckContracts = await db
    .select({
      id: contracts.id,
      fileName: contracts.fileName,
      updatedAt: contracts.updatedAt,
    })
    .from(contracts)
    .where(
      and(
        eq(contracts.status, "analyzing"),
        lt(
          contracts.updatedAt,
          sql`now() - interval '${sql.raw(String(STUCK_THRESHOLD_MINUTES))} minutes'`,
        ),
      ),
    );

  return NextResponse.json({ data: stuckContracts });
});
