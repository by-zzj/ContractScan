import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { contractClauses } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import { withErrorHandler } from "@/lib/api/route-handler";
import { notFound, unauthorized } from "@/lib/errors";
import { requireContractAccess } from "@/lib/api/workspace-guard";
import { updateClauseSchema } from "@/types/api";
import { eq, and } from "drizzle-orm";

export const PATCH = withErrorHandler(async (
  request: NextRequest,
  { params }: { params: Promise<{ id: string; clauseId: string }> },
) => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw unauthorized();

  const { id: contractId, clauseId } = await params;
  await requireContractAccess(user.id, contractId);

  const body = await request.json();
  const parsed = updateClauseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "validation_error",
          message: "请求验证失败",
          details: parsed.error.issues.map((i) => ({
            field: i.path.join("."),
            message: i.message,
            code: i.code,
          })),
        },
      },
      { status: 400 },
    );
  }

  const [clause] = await db
    .select()
    .from(contractClauses)
    .where(
      and(
        eq(contractClauses.id, clauseId),
        eq(contractClauses.contractId, contractId),
      ),
    )
    .limit(1);

  if (!clause) throw notFound("条款");

  const updates: Record<string, unknown> = {};
  if (parsed.data.userNote !== undefined) updates.userNote = parsed.data.userNote;
  if (parsed.data.isRiskAccepted !== undefined) {
    updates.isRiskAccepted = parsed.data.isRiskAccepted;
  }

  const [updated] = await db
    .update(contractClauses)
    .set(updates)
    .where(eq(contractClauses.id, clauseId))
    .returning();

  return NextResponse.json({ data: updated });
});
