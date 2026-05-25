import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { subscriptions } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import { withErrorHandler } from "@/lib/api/route-handler";
import { unauthorized, notFound, forbidden } from "@/lib/errors";
import { requireWorkspaceMembership } from "@/lib/api/workspace-guard";
import { stripe } from "@/lib/stripe";
import { eq } from "drizzle-orm";

export const POST = withErrorHandler(async (request: NextRequest) => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw unauthorized();

  const body = await request.json();
  const { workspaceId } = body;

  if (!workspaceId) throw forbidden();
  await requireWorkspaceMembership(user.id, workspaceId);

  const [sub] = await db
    .select({ stripeCustomerId: subscriptions.stripeCustomerId })
    .from(subscriptions)
    .where(eq(subscriptions.workspaceId, workspaceId))
    .limit(1);

  if (!sub?.stripeCustomerId) {
    throw notFound("订阅记录");
  }

  const session = await stripe.billingPortal.sessions.create({
    customer: sub.stripeCustomerId,
    return_url: `${request.nextUrl.origin}/settings/billing`,
  });

  return NextResponse.json({ data: { url: session.url } });
});
