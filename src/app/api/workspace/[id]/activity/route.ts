import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { auditLogs, profiles } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import { withErrorHandler } from "@/lib/api/route-handler";
import { unauthorized } from "@/lib/errors";
import { requireWorkspaceMembership } from "@/lib/api/workspace-guard";
import { eq, desc, and } from "drizzle-orm";

const PAGE_SIZE = 20;

export const GET = withErrorHandler(async (request: NextRequest, ctx) => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw unauthorized();

  const { id: workspaceId } = await ctx.params;

  await requireWorkspaceMembership(user.id, workspaceId);

  const url = new URL(request.url);
  const page = parseInt(url.searchParams.get("page") || "1", 10);
  const limit = Math.min(parseInt(url.searchParams.get("limit") || String(PAGE_SIZE), 10), 50);

  const logs = await db
    .select({
      id: auditLogs.id,
      action: auditLogs.action,
      resourceType: auditLogs.resourceType,
      resourceId: auditLogs.resourceId,
      metadata: auditLogs.metadata,
      createdAt: auditLogs.createdAt,
      actorName: profiles.fullName,
    })
    .from(auditLogs)
    .leftJoin(profiles, eq(auditLogs.actorId, profiles.id))
    .where(eq(auditLogs.workspaceId, workspaceId))
    .orderBy(desc(auditLogs.createdAt))
    .limit(limit)
    .offset((page - 1) * limit);

  return NextResponse.json({
    data: logs,
    meta: { page, limit },
  });
});
