import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { subscriptions, subscriptionEvents, stripeEvents } from "@/lib/db/schema";
import { stripe } from "@/lib/stripe";
import { eq } from "drizzle-orm";
import { logger } from "@/lib/logger";
import type Stripe from "stripe";

export async function POST(request: NextRequest) {
  const signature = request.headers.get("stripe-signature")!;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!webhookSecret) {
    logger.error("STRIPE_WEBHOOK_SECRET is not set");
    return NextResponse.json(
      { error: "Webhook secret not configured" },
      { status: 500 },
    );
  }

  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  const rawBody = await request.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    logger.error("Stripe webhook signature verification failed", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  // Check for duplicate first (idempotency)
  const [existing] = await db
    .select({ id: stripeEvents.id })
    .from(stripeEvents)
    .where(eq(stripeEvents.stripeEventId, event.id))
    .limit(1);

  if (existing) {
    return NextResponse.json({ received: true });
  }

  // Process before marking as done — if handler fails, Stripe will retry
  await handleEvent(event);

  await db.insert(stripeEvents).values({
    stripeEventId: event.id,
    eventType: event.type,
    rawBody,
    processedAt: new Date(),
  }).onConflictDoNothing();

  return NextResponse.json({ received: true });
}

async function handleEvent(event: Stripe.Event) {
  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const customerId = session.customer as string;
      const workspaceId = session.metadata?.workspaceId;
      const subId = session.subscription as string;
      if (!workspaceId || !subId) return;

      const planId = session.metadata?.planId || "pro";

      await db.insert(subscriptions)
        .values({
          workspaceId,
          stripeCustomerId: customerId,
          stripeSubscriptionId: subId,
          tier: planId === "enterprise" ? "enterprise" : "pro",
          status: "active",
        })
        .onConflictDoUpdate({
          target: subscriptions.workspaceId,
          set: {
            stripeCustomerId: customerId,
            stripeSubscriptionId: subId,
            tier: planId === "enterprise" ? "enterprise" : "pro",
            status: "active",
          },
        });
      break;
    }

    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      const customerId = sub.customer as string;
      const status = sub.status;

      const metadata = sub.metadata as Record<string, string> | null;
      const planId = metadata?.planId || "pro";

      const [existing] = await db
        .select({ workspaceId: subscriptions.workspaceId })
        .from(subscriptions)
        .where(eq(subscriptions.stripeCustomerId, customerId))
        .limit(1);

      if (!existing) break;

      await db.update(subscriptions)
        .set({
          status: status === "active" ? "active" : status === "past_due" ? "past_due" : "canceled",
          tier: planId === "enterprise" ? "enterprise" : "pro",
          currentPeriodStart: sub.current_period_start
            ? new Date(sub.current_period_start * 1000)
            : undefined,
          currentPeriodEnd: sub.current_period_end
            ? new Date(sub.current_period_end * 1000)
            : undefined,
        })
        .where(eq(subscriptions.workspaceId, existing.workspaceId));

      await db.insert(subscriptionEvents).values({
        workspaceId: existing.workspaceId,
        eventType: event.type,
        stripeSubscriptionId: sub.id,
      });
      break;
    }
  }
}
