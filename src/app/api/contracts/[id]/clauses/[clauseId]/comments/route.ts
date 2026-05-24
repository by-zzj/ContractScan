import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { clauseComments, contracts, profiles } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import { withErrorHandler } from "@/lib/api/route-handler";
import { unauthorized, validationError } from "@/lib/errors";
import { eq, and, desc } from "drizzle-orm";
import { z } from "zod";

const createSchema = z.object({
  body: z.string().min(1, "评论内容不能为空").max(5000),
  parentCommentId: z.string().uuid().nullable().optional(),
});

// GET — list comments for a clause
export const GET = withErrorHandler(async (_request, ctx) => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw unauthorized();

  const { id: contractId, clauseId } = await ctx.params;

  const comments = await db
    .select({
      id: clauseComments.id,
      body: clauseComments.body,
      parentCommentId: clauseComments.parentCommentId,
      editedAt: clauseComments.editedAt,
      createdAt: clauseComments.createdAt,
      authorId: clauseComments.authorId,
      authorName: profiles.fullName,
      authorAvatar: profiles.avatarUrl,
    })
    .from(clauseComments)
    .leftJoin(profiles, eq(clauseComments.authorId, profiles.id))
    .where(
      and(
        eq(clauseComments.contractId, contractId),
        eq(clauseComments.clauseId, clauseId),
      ),
    )
    .orderBy(desc(clauseComments.createdAt));

  return NextResponse.json({ data: comments });
});

// POST — create a comment
export const POST = withErrorHandler(async (request, ctx) => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw unauthorized();

  const { id: contractId, clauseId } = await ctx.params;

  const body = await request.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    throw validationError(
      Object.entries(parsed.error.flatten().fieldErrors).map(([field, messages]) => ({
        field,
        message: messages?.join("; ") || "无效值",
        code: "invalid_field",
      })),
    );
  }

  const { body: commentBody, parentCommentId } = parsed.data;

  const [contract] = await db
    .select({ workspaceId: contracts.workspaceId })
    .from(contracts)
    .where(eq(contracts.id, contractId))
    .limit(1);

  if (!contract) throw validationError([{ field: "contractId", message: "合同不存在", code: "not_found" }]);

  const [result] = await db
    .insert(clauseComments)
    .values({
      clauseId,
      contractId,
      workspaceId: contract.workspaceId,
      authorId: user.id,
      body: commentBody,
      parentCommentId: parentCommentId ?? null,
    })
    .returning();

  return NextResponse.json({ data: result }, { status: 201 });
});
