import { db } from "@/lib/db";
import { subscriptions, usageRecords } from "@/lib/db/schema";
import { quotaExceeded, paymentRequired } from "@/lib/errors";
import { FREE_TIER_MONTHLY_LIMIT } from "@/lib/constants";
import { eq, and, sql, gte } from "drizzle-orm";

export async function checkQuota(workspaceId: string): Promise<void> {
  const [sub] = await db
    .select({ tier: subscriptions.tier })
    .from(subscriptions)
    .where(eq(subscriptions.workspaceId, workspaceId))
    .limit(1);

  const tier = sub?.tier || "free";

  // Enterprise: unlimited
  if (tier === "enterprise") return;

  // Pro tier: no hard limit for now
  if (tier === "pro") return;

  // Free tier: monthly limit
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const countEntries = await db
    .select({ count: sql<number>`count(*)` })
    .from(usageRecords)
    .where(
      and(
        eq(usageRecords.workspaceId, workspaceId),
        eq(usageRecords.action, "analyze"),
        gte(usageRecords.createdAt, monthStart),
      ),
    );

  const currentUsage = Number(countEntries[0]?.count ?? 0);

  if (currentUsage >= FREE_TIER_MONTHLY_LIMIT) {
    throw quotaExceeded();
  }
}

export async function recordUsage(
  workspaceId: string,
  contractId: string,
  tokensUsed: number,
  aiModel: string,
  aiCostCents: number,
): Promise<void> {
  await db.insert(usageRecords).values({
    workspaceId,
    contractId,
    action: "analyze",
    tokensUsed,
    aiModel,
    aiCostCents,
  });
}
