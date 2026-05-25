import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { subscriptions } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import { withErrorHandler } from "@/lib/api/route-handler";
import { unauthorized, validationError } from "@/lib/errors";
import { stripe, PRICING_PLANS } from "@/lib/stripe";
import { requireWorkspaceMembership } from "@/lib/api/workspace-guard";
import { eq } from "drizzle-orm";

export const POST = withErrorHandler(async (request: NextRequest) => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw unauthorized();

  const body = await request.json();
  const { planId, workspaceId } = body;

  if (!planId || !workspaceId) {
    throw validationError([
      { field: "planId", message: "请选择套餐", code: "required" },
      { field: "workspaceId", message: "工作区ID不能为空", code: "required" },
    ]);
  }

  const plan = PRICING_PLANS.find((p) => p.id === planId);
  if (!plan || plan.id === "free") {
    throw validationError([{ message: "无效的套餐", code: "invalid_plan" }]);
  }

  await requireWorkspaceMembership(user.id, workspaceId);

  const [sub] = await db
    .select({ stripeCustomerId: subscriptions.stripeCustomerId })
    .from(subscriptions)
    .where(eq(subscriptions.workspaceId, workspaceId))
    .limit(1);

  let customerId = sub?.stripeCustomerId;

  if (!customerId) {
    const customer = await stripe.customers.create({
      email: user.email,
      metadata: { workspaceId, userId: user.id },
    });
    customerId = customer.id;

    await db
      .insert(subscriptions)
      .values({ workspaceId, tier: "free", status: "active", stripeCustomerId: customerId })
      .onConflictDoUpdate({
        target: subscriptions.workspaceId,
        set: { stripeCustomerId: customerId },
      });
  }

  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: "subscription",
    payment_method_types: ["card"],
    line_items: [{ price: plan.priceId, quantity: 1 }],
    success_url: `${request.nextUrl.origin}/settings/billing?success=true`,
    cancel_url: `${request.nextUrl.origin}/pricing?canceled=true`,
    metadata: { workspaceId, planId: plan.id },
    subscription_data: {
      metadata: { workspaceId, planId: plan.id },
    },
  });

  if (!session.url) {
    throw new Error("Failed to create checkout session");
  }

  return NextResponse.json({ data: { url: session.url } });
});
