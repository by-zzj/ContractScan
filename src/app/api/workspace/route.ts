import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { workspaces, workspaceMembers, subscriptions } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import { withErrorHandler } from "@/lib/api/route-handler";
import { unauthorized } from "@/lib/errors";
import { eq, and, sql, inArray } from "drizzle-orm";

export const GET = withErrorHandler(async (_request: NextRequest) => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw unauthorized();

  const memberRecords = await db
    .select({ workspaceId: workspaceMembers.workspaceId })
    .from(workspaceMembers)
    .where(eq(workspaceMembers.userId, user.id))
    .limit(1);

  if (memberRecords.length === 0) {
    const [workspace] = await db
      .insert(workspaces)
      .values({
        name: "我的工作区",
        slug: `ws-${user.id.slice(0, 8)}`,
      })
      .returning();

    if (!workspace) {
      return NextResponse.json({ data: null, error: "创建工作区失败" }, { status: 500 });
    }

    await db.insert(workspaceMembers).values({
      workspaceId: workspace.id,
      userId: user.id,
      role: "owner",
    });

    await db.insert(subscriptions).values({
      workspaceId: workspace.id,
      tier: "free",
      status: "active",
    });

    return NextResponse.json({ data: workspace });
  }

  const [workspace] = await db
    .select()
    .from(workspaces)
    .where(eq(workspaces.id, memberRecords[0].workspaceId))
    .limit(1);

  return NextResponse.json({ data: workspace ?? null });
});
