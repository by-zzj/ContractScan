import {
  pgTable,
  uuid,
  text,
  integer,
  bigint,
  boolean,
  jsonb,
  timestamp,
  numeric,
  uniqueIndex,
  index,
  pgEnum,
  check,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------

export const contractStatusEnum = pgEnum("contract_status", [
  "uploading",
  "pending",
  "analyzing",
  "completed",
  "failed",
]);

export const riskLevelEnum = pgEnum("risk_level", [
  "high",
  "medium",
  "low",
  "info",
]);

export const subscriptionTierEnum = pgEnum("subscription_tier", [
  "free",
  "pro",
  "enterprise",
]);

export const subscriptionStatusEnum = pgEnum("subscription_status", [
  "active",
  "past_due",
  "canceled",
  "trialing",
]);

export const workspaceRoleEnum = pgEnum("workspace_role", [
  "owner",
  "admin",
  "member",
  "viewer",
]);

export const invitationStatusEnum = pgEnum("invitation_status", [
  "pending",
  "accepted",
  "declined",
  "expired",
]);

// ---------------------------------------------------------------------------
// 1. workspaces
// ---------------------------------------------------------------------------

export const workspaces = pgTable(
  "workspaces",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("idx_workspaces_slug").on(table.slug),
  ]
);

// ---------------------------------------------------------------------------
// 2. profiles
// ---------------------------------------------------------------------------

// Note: id references auth.users from Supabase's auth schema.
// No FK constraint is created here — Supabase manages auth.users separately.
export const profiles = pgTable("profiles", {
  id: uuid("id").primaryKey(),
  fullName: text("full_name").notNull(),
  avatarUrl: text("avatar_url"),
  language: text("language").notNull().default("zh-CN"),
  onboardingCompletedAt: timestamp("onboarding_completed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

// ---------------------------------------------------------------------------
// 3. workspace_members
// ---------------------------------------------------------------------------

export const workspaceMembers = pgTable(
  "workspace_members",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    role: workspaceRoleEnum("role").notNull().default("member"),
    joinedAt: timestamp("joined_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    invitedBy: uuid("invited_by").references(() => profiles.id),
  },
  (table) => [
    index("idx_members_workspace").on(table.workspaceId),
    index("idx_members_user").on(table.userId),
    uniqueIndex("uq_workspace_members_workspace_user").on(
      table.workspaceId,
      table.userId
    ),
  ]
);

// ---------------------------------------------------------------------------
// 3.5 workspace_invitations
// ---------------------------------------------------------------------------

export const workspaceInvitations = pgTable(
  "workspace_invitations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    invitedBy: uuid("invited_by")
      .notNull()
      .references(() => profiles.id),
    inviteeEmail: text("invitee_email").notNull(),
    token: text("token").notNull().unique(),
    role: workspaceRoleEnum("role").notNull().default("member"),
    status: invitationStatusEnum("status").notNull().default("pending"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("idx_invitations_workspace").on(table.workspaceId),
    index("idx_invitations_token").on(table.token),
    index("idx_invitations_email").on(table.inviteeEmail),
  ],
);

// ---------------------------------------------------------------------------
// 4. contracts
// ---------------------------------------------------------------------------

export const ALLOWED_FILE_TYPES = ["pdf", "docx"] as const;
export const MAX_FILE_SIZE = 20_971_520; // 20 MB

export const contracts = pgTable(
  "contracts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    uploadedBy: uuid("uploaded_by").notNull().references(() => profiles.id),
    fileName: text("file_name").notNull(),
    filePath: text("file_path").notNull(),
    fileSize: bigint("file_size", { mode: "number" }).notNull(),
    fileType: text("file_type").notNull(),
    fileHash: text("file_hash"),
    pageCount: integer("page_count"),
    status: contractStatusEnum("status").notNull().default("pending"),
    overallRiskScore: numeric("overall_risk_score", { precision: 5, scale: 2 }),
    highRiskCount: integer("high_risk_count").notNull().default(0),
    mediumRiskCount: integer("medium_risk_count").notNull().default(0),
    lowRiskCount: integer("low_risk_count").notNull().default(0),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    check(
      "chk_file_size_range",
      sql`${table.fileSize} > 0 AND ${table.fileSize} <= ${MAX_FILE_SIZE}`
    ),
    check(
      "chk_file_type_valid",
      sql`${table.fileType} IN ('pdf', 'docx')`
    ),
    index("idx_contracts_workspace_status").on(
      table.workspaceId,
      table.status,
      table.createdAt.desc()
    ),
    index("idx_contracts_workspace_risk").on(
      table.workspaceId,
      table.overallRiskScore
    ),
    index("idx_contracts_file_hash")
      .on(table.fileHash)
      .where(sql`${table.fileHash} IS NOT NULL`),
    index("idx_contracts_deleted")
      .on(table.deletedAt)
      .where(sql`${table.deletedAt} IS NOT NULL`),
  ]
);

// ---------------------------------------------------------------------------
// 5. contract_clauses
// ---------------------------------------------------------------------------

export const CLAUSE_CATEGORIES = [
  "indemnification",
  "limitation_of_liability",
  "termination",
  "confidentiality",
  "payment_terms",
  "intellectual_property",
  "non_compete",
  "governing_law",
  "force_majeure",
  "data_privacy",
  "warranty",
  "dispute_resolution",
  "other",
] as const;

export const contractClauses = pgTable(
  "contract_clauses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    contractId: uuid("contract_id")
      .notNull()
      .references(() => contracts.id, { onDelete: "cascade" }),
    clauseText: text("clause_text").notNull(),
    clauseHash: text("clause_hash").notNull(),
    riskLevel: riskLevelEnum("risk_level").notNull(),
    riskScore: numeric("risk_score", { precision: 5, scale: 2 }).notNull(),
    category: text("category").notNull(),
    explanation: text("explanation").notNull(),
    suggestion: text("suggestion").notNull(),
    suggestedLanguage: text("suggested_language"),
    pageNumber: integer("page_number"),
    positionData: jsonb("position_data"),
    userNote: text("user_note"),
    isRiskAccepted: boolean("is_risk_accepted").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      "chk_risk_score_range",
      sql`${table.riskScore} >= 0 AND ${table.riskScore} <= 100`
    ),
    check(
      "chk_category_valid",
      sql`${table.category} IN (${sql.raw(
        CLAUSE_CATEGORIES.map((c) => `'${c}'`).join(", ")
      )})`
    ),
    index("idx_clauses_contract").on(table.contractId, table.riskLevel),
    index("idx_clauses_hash").on(table.clauseHash),
    index("idx_clauses_category").on(table.category),
    uniqueIndex("uq_clauses_contract_hash").on(
      table.contractId,
      table.clauseHash,
    ),
  ]
);

// ---------------------------------------------------------------------------
// 6. subscriptions
// ---------------------------------------------------------------------------

export const subscriptions = pgTable(
  "subscriptions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .unique()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    stripeCustomerId: text("stripe_customer_id").unique(),
    stripeSubscriptionId: text("stripe_subscription_id").unique(),
    tier: subscriptionTierEnum("tier").notNull().default("free"),
    status: subscriptionStatusEnum("status").notNull().default("active"),
    currentPeriodStart: timestamp("current_period_start", {
      withTimezone: true,
    }),
    currentPeriodEnd: timestamp("current_period_end", {
      withTimezone: true,
    }),
    canceledAt: timestamp("canceled_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("idx_subscriptions_stripe_customer").on(table.stripeCustomerId),
    index("idx_subscriptions_stripe_sub").on(table.stripeSubscriptionId),
  ]
);

// ---------------------------------------------------------------------------
// 7. usage_records
// ---------------------------------------------------------------------------

export const usageRecords = pgTable(
  "usage_records",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    contractId: uuid("contract_id").references(() => contracts.id, {
      onDelete: "set null",
    }),
    action: text("action").notNull(),
    tokensUsed: integer("tokens_used").notNull().default(0),
    aiModel: text("ai_model").notNull(),
    aiCostCents: integer("ai_cost_cents").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("idx_usage_workspace_month").on(
      table.workspaceId,
      sql`date_trunc('month', ${table.createdAt})`
    ),
    index("idx_usage_workspace_time").on(
      table.workspaceId,
      table.createdAt.desc()
    ),
  ]
);

// ---------------------------------------------------------------------------
// 8. audit_logs
// ---------------------------------------------------------------------------

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id").notNull(),
    actorId: uuid("actor_id"),
    action: text("action").notNull(),
    resourceType: text("resource_type").notNull(),
    resourceId: uuid("resource_id").notNull(),
    metadata: jsonb("metadata"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("idx_audit_workspace_time").on(
      table.workspaceId,
      table.createdAt.desc()
    ),
    index("idx_audit_resource").on(table.resourceType, table.resourceId),
  ]
);

// ---------------------------------------------------------------------------
// 9. ai_analysis_cache
// ---------------------------------------------------------------------------

export const aiAnalysisCache = pgTable(
  "ai_analysis_cache",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clauseHash: text("clause_hash").notNull().unique(),
    riskLevel: riskLevelEnum("risk_level").notNull(),
    riskScore: numeric("risk_score", { precision: 5, scale: 2 }).notNull(),
    category: text("category").notNull(),
    explanation: text("explanation").notNull(),
    suggestion: text("suggestion").notNull(),
    suggestedLanguage: text("suggested_language"),
    aiModel: text("ai_model").notNull(),
    hitCount: integer("hit_count").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("idx_cache_hash").on(table.clauseHash),
    index("idx_cache_hit_count").on(table.hitCount.desc()),
  ]
);

// ---------------------------------------------------------------------------
// 10. stripe_events
// ---------------------------------------------------------------------------

export const stripeEvents = pgTable(
  "stripe_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    stripeEventId: text("stripe_event_id").notNull().unique(),
    eventType: text("event_type").notNull(),
    rawBody: text("raw_body"),
    processedAt: timestamp("processed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("idx_stripe_events_event_id").on(table.stripeEventId),
  ]
);

// ---------------------------------------------------------------------------
// 11. subscription_events
// ---------------------------------------------------------------------------

export const subscriptionEvents = pgTable(
  "subscription_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    eventType: text("event_type").notNull(),
    fromTier: subscriptionTierEnum("from_tier"),
    toTier: subscriptionTierEnum("to_tier"),
    stripeSubscriptionId: text("stripe_subscription_id"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("idx_sub_events_workspace").on(
      table.workspaceId,
      table.createdAt.desc()
    ),
  ]
);

// ---------------------------------------------------------------------------
// 12. rate_limits (DB-backed sliding window rate limiter)
// ---------------------------------------------------------------------------

export const rateLimits = pgTable(
  "rate_limits",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    key: text("key").notNull(),
    windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
    count: integer("count").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("uq_rate_limits_key_window").on(table.key, table.windowStart),
  ]
);

// ---------------------------------------------------------------------------
// 13. clause_comments — threaded comments on contract clauses
// ---------------------------------------------------------------------------

export const clauseComments = pgTable(
  "clause_comments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clauseId: uuid("clause_id")
      .notNull()
      .references(() => contractClauses.id, { onDelete: "cascade" }),
    contractId: uuid("contract_id")
      .notNull()
      .references(() => contracts.id, { onDelete: "cascade" }),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    authorId: uuid("author_id")
      .notNull()
      .references(() => profiles.id),
    parentCommentId: uuid("parent_comment_id"),
    body: text("body").notNull(),
    editedAt: timestamp("edited_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("idx_comments_clause").on(table.clauseId, table.createdAt),
    index("idx_comments_contract").on(table.contractId),
    index("idx_comments_author").on(table.authorId),
    index("idx_comments_parent").on(table.parentCommentId),
  ],
);
