import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { contractClauses } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import { withErrorHandler } from "@/lib/api/route-handler";
import { unauthorized } from "@/lib/errors";
import { requireContractAccess } from "@/lib/api/workspace-guard";
import { eq, asc } from "drizzle-orm";

export const GET = withErrorHandler(async (
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw unauthorized();

  const { id: contractId } = await params;
  await requireContractAccess(user.id, contractId);

  const clauses = await db
    .select()
    .from(contractClauses)
    .where(eq(contractClauses.contractId, contractId))
    .orderBy(asc(contractClauses.createdAt));

  return NextResponse.json({ data: clauses });
});
