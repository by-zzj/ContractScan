import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { withErrorHandler } from "@/lib/api/route-handler";
import { unauthorized, notFound } from "@/lib/errors";
import { requireContractAccess } from "@/lib/api/workspace-guard";

export const GET = withErrorHandler(async (
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw unauthorized();

  const { id } = await params;
  const contract = await requireContractAccess(user.id, id);

  if (!contract.filePath) throw notFound("合同文件");

  // Sample contracts have no real file in storage
  if (contract.filePath.startsWith("samples/")) {
    throw notFound("合同文件（示例合同不含真实文件）");
  }

  const adminClient = createAdminClient();
  const { data } = await adminClient.storage
    .from("contracts")
    .createSignedUrl(contract.filePath, 300);

  if (!data?.signedUrl) throw notFound("合同文件");

  return NextResponse.json({ data: { url: data.signedUrl, fileName: contract.fileName } });
});
