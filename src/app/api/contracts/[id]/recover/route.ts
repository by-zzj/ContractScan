import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { contracts } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import { withErrorHandler } from "@/lib/api/route-handler";
import { unauthorized, notFound } from "@/lib/errors";
import { eq, and, lt, sql } from "drizzle-orm";

const STUCK_THRESHOLD_MINUTES = 15;

export const POST = withErrorHandler(async (_request, ctx) => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw unauthorized();

  const { id: contractId } = await ctx.params;

  const [contract] = await db
    .select({ id: contracts.id, status: contracts.status, updatedAt: contracts.updatedAt })
    .from(contracts)
    .where(
      and(
        eq(contracts.id, contractId),
        eq(contracts.status, "analyzing"),
        lt(
          contracts.updatedAt,
          sql`now() - interval '${sql.raw(String(STUCK_THRESHOLD_MINUTES))} minutes'`,
        ),
      ),
    )
    .limit(1);

  if (!contract) throw notFound("未找到卡住的分析任务，或任务仍在正常处理中");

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
