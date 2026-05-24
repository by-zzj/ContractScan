import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { withErrorHandler } from "@/lib/api/route-handler";
import { withRateLimit } from "@/lib/api/with-rate-limit";
import { unauthorized, conflict } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { requireContractAccess } from "@/lib/api/workspace-guard";
import { runAnalysisPipeline } from "@/lib/analysis/pipeline";
import { checkQuota } from "@/lib/api/quota-guard";

const handler = withErrorHandler(async (
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw unauthorized();

  const { id } = await params;
  const contract = await requireContractAccess(user.id, id);

  if (contract.status === "analyzing") {
    throw conflict("该合同正在分析中");
  }

  await checkQuota(contract.workspaceId);

  runAnalysisPipeline(id).catch((err) => {
    logger.error(`Analysis failed for contract ${id}`, err);
  });

  return NextResponse.json({
    data: { id: contract.id, status: "analyzing" },
  });
});

export const POST = withRateLimit(handler, 10, 60);
