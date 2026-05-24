import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { contracts } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import { withErrorHandler } from "@/lib/api/route-handler";
import { unauthorized } from "@/lib/errors";
import { requireContractAccess } from "@/lib/api/workspace-guard";
import { eq } from "drizzle-orm";

export const GET = withErrorHandler(async (
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw unauthorized();

  const { id } = await params;
  const contract = await requireContractAccess(user.id, id);

  return NextResponse.json({ data: contract });
});

export const DELETE = withErrorHandler(async (
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw unauthorized();

  const { id } = await params;
  const contract = await requireContractAccess(user.id, id);

  if (contract.deletedAt) {
    return NextResponse.json({ data: { id } });
  }

  await db
    .update(contracts)
    .set({ deletedAt: new Date() })
    .where(eq(contracts.id, id));

  return NextResponse.json({ data: { id } });
});
