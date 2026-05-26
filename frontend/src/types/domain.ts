export type SubscriptionTier = "free" | "pro" | "enterprise";

export type SubscriptionStatus = "active" | "past_due" | "canceled" | "trialing";

export type WorkspaceRole = "owner" | "admin" | "member" | "viewer";

export type ContractStatus =
  | "uploading"
  | "pending"
  | "analyzing"
  | "completed"
  | "failed";

export type RiskLevel = "high" | "medium" | "low" | "info";

export type ClauseCategory =
  | "indemnification"
  | "limitation_of_liability"
  | "termination"
  | "confidentiality"
  | "payment_terms"
  | "intellectual_property"
  | "non_compete"
  | "governing_law"
  | "force_majeure"
  | "data_privacy"
  | "warranty"
  | "dispute_resolution"
  | "other";

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Profile {
  id: string;
  fullName: string;
  avatarUrl: string | null;
  language: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface WorkspaceMember {
  id: string;
  workspaceId: string;
  userId: string;
  role: WorkspaceRole;
  joinedAt: Date;
  invitedBy: string | null;
}

export interface Contract {
  id: string;
  workspaceId: string;
  uploadedBy: string;
  fileName: string;
  filePath: string;
  fileSize: number;
  fileType: "pdf" | "docx";
  fileHash: string | null;
  pageCount: number | null;
  status: ContractStatus;
  overallRiskScore: number | null;
  highRiskCount: number;
  mediumRiskCount: number;
  lowRiskCount: number;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ContractClause {
  id: string;
  contractId: string;
  clauseText: string;
  clauseHash: string;
  riskLevel: RiskLevel;
  riskScore: number;
  category: ClauseCategory;
  explanation: string;
  suggestion: string;
  suggestedLanguage: string | null;
  pageNumber: number | null;
  positionData: Record<string, unknown> | null;
  userNote: string | null;
  isRiskAccepted: boolean;
  createdAt: Date;
}

export interface Subscription {
  id: string;
  workspaceId: string;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
  tier: SubscriptionTier;
  status: SubscriptionStatus;
  currentPeriodStart: Date | null;
  currentPeriodEnd: Date | null;
  canceledAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface UsageRecord {
  id: string;
  workspaceId: string;
  contractId: string | null;
  action: string;
  tokensUsed: number;
  aiModel: string;
  aiCostCents: number;
  createdAt: Date;
}

export interface AuditLog {
  id: string;
  workspaceId: string;
  actorId: string | null;
  action: string;
  resourceType: string;
  resourceId: string;
  metadata: Record<string, unknown> | null;
  createdAt: Date;
}

export interface AiAnalysisCache {
  id: string;
  clauseHash: string;
  riskLevel: RiskLevel;
  riskScore: number;
  category: string;
  explanation: string;
  suggestion: string;
  suggestedLanguage: string | null;
  aiModel: string;
  hitCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface StripeEvent {
  id: string;
  stripeEventId: string;
  eventType: string;
  rawBody: string | null;
  processedAt: Date | null;
  createdAt: Date;
}

export interface SubscriptionEvent {
  id: string;
  workspaceId: string;
  eventType: string;
  fromTier: SubscriptionTier | null;
  toTier: SubscriptionTier | null;
  stripeSubscriptionId: string | null;
  createdAt: Date;
}

// ---------------------------------------------------------------------------
// Document Annotations
// ---------------------------------------------------------------------------

export type AnnotationType =
  | "highlight"
  | "underline"
  | "comment"
  | "strikeout"
  | "rectangle";

export interface AnnotationPosition {
  page: number;
  x: number;
  y: number;
  width: number;
  height: number;
  anchor?: {
    paragraphIndex: number;
    charOffset: number;
  };
}

export interface DocumentAnnotation {
  id: string;
  contractId: string;
  userId: string;
  annotationType: AnnotationType;
  color: string;
  position: AnnotationPosition;
  content: string;
  riskInfo?: {
    riskLevel?: RiskLevel;
    category?: ClauseCategory;
    note?: string;
  };
  createdAt: string;
  updatedAt: string;
}
