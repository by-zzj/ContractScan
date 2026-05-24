import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { contracts } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import { withErrorHandler } from "@/lib/api/route-handler";
import { unauthorized, validationError } from "@/lib/errors";
import { requireWorkspaceMembership } from "@/lib/api/workspace-guard";
import { writeAuditLog } from "@/lib/audit";
import { uploadRequestSchema, contractListQuerySchema } from "@/types/api";
import { eq, and, sql, desc, asc, ilike } from "drizzle-orm";
import type { ErrorDetail } from "@/lib/errors";

export const GET = withErrorHandler(async (request: NextRequest, _ctx) => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw unauthorized();

  const raw = Object.fromEntries(new URL(request.url).searchParams);
  const parsed = contractListQuerySchema.safeParse(raw);
  if (!parsed.success) {
    const details: ErrorDetail[] = parsed.error.issues.map((i) => ({
      field: i.path.join("."),
      message: i.message,
      code: i.code,
    }));
    throw validationError(details);
  }

  const { page, pageSize, status, sortBy, sortOrder, search } = parsed.data;
  const workspaceId = raw.workspaceId;
  if (!workspaceId) {
    return NextResponse.json({
      data: [],
      meta: { total: 0, page, pageSize, totalPages: 0 },
    });
  }

  await requireWorkspaceMembership(user.id, workspaceId);

  const conditions = [
    eq(contracts.workspaceId, workspaceId),
    sql`${contracts.deletedAt} IS NULL`,
  ];

  if (status === "uploading" || status === "pending" || status === "analyzing" ||
      status === "completed" || status === "failed") {
    conditions.push(eq(contracts.status, status));
  }

  if (search) {
    conditions.push(ilike(contracts.fileName, `%${search}%`));
  }

  const orderFn = sortOrder === "asc" ? asc : desc;
  const orderColumn =
    sortBy === "fileName" ? contracts.fileName
    : sortBy === "riskScore" ? sql`COALESCE(${contracts.overallRiskScore}, 0)::numeric`
    : contracts.createdAt;

  const offset = (page - 1) * pageSize;

  const [totalResult] = await db
    .select({ count: sql<number>`count(*)` })
    .from(contracts)
    .where(and(...conditions));

  const total = Number(totalResult?.count ?? 0);

  const rows = await db
    .select()
    .from(contracts)
    .where(and(...conditions))
    .orderBy(orderFn(orderColumn))
    .limit(pageSize)
    .offset(offset);

  return NextResponse.json({
    data: rows,
    meta: { total, page, pageSize, totalPages: Math.ceil(total / pageSize) },
  });
});

export const POST = withErrorHandler(async (request: NextRequest, _ctx) => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw unauthorized();

  const body = await request.json();
  const parsed = uploadRequestSchema.safeParse(body);
  if (!parsed.success) {
    const details: ErrorDetail[] = parsed.error.issues.map((i) => ({
      field: i.path.join("."),
      message: i.message,
      code: i.code,
    }));
    throw validationError(details);
  }

  const { fileName, fileSize, fileType, filePath, workspaceId } = parsed.data;

  await requireWorkspaceMembership(user.id, workspaceId);

  const [contract] = await db
    .insert(contracts)
    .values({
      workspaceId,
      uploadedBy: user.id,
      fileName,
      filePath,
      fileSize,
      fileType: fileType.includes("pdf") ? "pdf" : "docx",
      status: "uploading",
    })
    .returning();

  writeAuditLog({
    workspaceId,
    actorId: user.id,
    action: "contract.upload",
    resourceType: "contract",
    resourceId: contract.id,
    metadata: { contractName: fileName },
  });

  return NextResponse.json({ data: contract }, { status: 201 });
});
