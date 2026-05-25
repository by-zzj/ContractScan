import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { workspaceInvitations, workspaceMembers } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import { withErrorHandler } from "@/lib/api/route-handler";
import { unauthorized } from "@/lib/errors";
import { eq, and } from "drizzle-orm";

export const POST = withErrorHandler(async (_request, ctx) => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw unauthorized();

  const { token } = await ctx.params;

  const [invitation] = await db
    .select()
    .from(workspaceInvitations)
    .where(
      and(
        eq(workspaceInvitations.token, token),
        eq(workspaceInvitations.status, "pending"),
      ),
    )
    .limit(1);

  if (!invitation) {
    return NextResponse.json(
      { error: { message: "邀请不存在或已过期" } },
      { status: 404 },
    );
  }

  // Verify the authenticated user's email matches the invitation
  if (user.email !== invitation.inviteeEmail) {
    return NextResponse.json(
      { error: { message: "此邀请链接与您的账户邮箱不匹配" } },
      { status: 403 },
    );
  }

  if (new Date() > invitation.expiresAt) {
    await db
      .update(workspaceInvitations)
      .set({ status: "expired" })
      .where(eq(workspaceInvitations.id, invitation.id));

    return NextResponse.json(
      { error: { message: "邀请已过期" } },
      { status: 410 },
    );
  }

  // Add to workspace
  await db.insert(workspaceMembers).values({
    workspaceId: invitation.workspaceId,
    userId: user.id,
    role: invitation.role,
    invitedBy: invitation.invitedBy,
  }).onConflictDoNothing();

  // Mark invitation as accepted
  await db
    .update(workspaceInvitations)
    .set({ status: "accepted" })
    .where(eq(workspaceInvitations.id, invitation.id));

  return NextResponse.json({
    data: { workspaceId: invitation.workspaceId },
  });
});
