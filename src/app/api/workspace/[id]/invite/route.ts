import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { workspaceMembers, workspaceInvitations } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import { withErrorHandler } from "@/lib/api/route-handler";
import { unauthorized, forbidden, validationError } from "@/lib/errors";
import { sendEmail } from "@/lib/email";
import { writeAuditLog } from "@/lib/audit";
import { eq, and } from "drizzle-orm";
import { z } from "zod";
import crypto from "crypto";

const inviteSchema = z.object({
  email: z.string().email("请输入有效的邮箱地址"),
  role: z.enum(["admin", "member", "viewer"]).default("member"),
});

export const POST = withErrorHandler(async (request, ctx) => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw unauthorized();

  const { id: workspaceId } = await ctx.params;

  // Verify user is owner or admin
  const [member] = await db
    .select({ role: workspaceMembers.role })
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, workspaceId),
        eq(workspaceMembers.userId, user.id),
      ),
    )
    .limit(1);

  if (!member || (member.role !== "owner" && member.role !== "admin")) {
    throw forbidden();
  }

  const body = await request.json();
  const parsed = inviteSchema.safeParse(body);
  if (!parsed.success) {
    throw validationError(
      Object.entries(parsed.error.flatten().fieldErrors).map(([field, messages]) => ({
        field,
        message: messages?.join("; ") || "无效值",
        code: "invalid_field",
      })),
    );
  }

  const { email, role } = parsed.data;

  // Check for pending invitation to same email
  const [pendingInvite] = await db
    .select({ id: workspaceInvitations.id })
    .from(workspaceInvitations)
    .where(
      and(
        eq(workspaceInvitations.workspaceId, workspaceId),
        eq(workspaceInvitations.inviteeEmail, email),
        eq(workspaceInvitations.status, "pending"),
      ),
    )
    .limit(1);

  if (pendingInvite) {
    return NextResponse.json(
      { error: { message: "已向该邮箱发送过邀请，请等待对方接受" } },
      { status: 409 },
    );
  }

  // Create invitation
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

  await db.insert(workspaceInvitations).values({
    workspaceId,
    invitedBy: user.id,
    inviteeEmail: email,
    token,
    role,
    expiresAt,
  });

  writeAuditLog({
    workspaceId,
    actorId: user.id,
    action: "member.invite",
    resourceType: "member",
    resourceId: token,
    metadata: { inviteeEmail: email, role },
  });

  // Send invitation email
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const inviteUrl = `${appUrl}/invite/${token}`;

  await sendEmail({
    to: email,
    subject: `[ContractScan] 你被邀请加入工作区`,
    html: `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f8fafc; padding: 24px;">
  <div style="max-width: 480px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.08);">
    <div style="background: #2563eb; padding: 24px; text-align: center;">
      <h1 style="color: #ffffff; font-size: 18px; margin: 0;">ContractScan AI</h1>
    </div>
    <div style="padding: 24px;">
      <h2 style="font-size: 16px; color: #111827; margin: 0 0 8px;">工作区邀请</h2>
      <p style="font-size: 14px; color: #6b7280; margin: 0 0 16px;">
        你被邀请加入 ContractScan 工作区，以 ${role === "admin" ? "管理员" : role === "viewer" ? "查看者" : "成员"} 身份协作管理合同。
      </p>
      <a href="${inviteUrl}" style="display: block; background: #2563eb; color: #ffffff; text-decoration: none; text-align: center; padding: 12px 16px; border-radius: 8px; font-size: 14px; font-weight: 500;">
        接受邀请
      </a>
      <p style="font-size: 12px; color: #9ca3af; margin: 16px 0 0;">
        此邀请将在 7 天后过期。如你不想加入，请忽略此邮件。
      </p>
    </div>
  </div>
</body>
</html>`.trim(),
  });

  return NextResponse.json({
    data: { message: "邀请已发送" },
  });
});
