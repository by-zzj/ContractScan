import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { contracts, contractClauses, profiles } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { withErrorHandler } from "@/lib/api/route-handler";
import { unauthorized } from "@/lib/errors";
import { eq } from "drizzle-orm";
import crypto from "crypto";

const SAMPLE_CLAUSES = [
  {
    clauseText: "The Licensee shall indemnify and hold harmless the Licensor against all claims, damages, losses, and expenses arising out of the Licensee's use of the Licensed Software, including any third-party claims of intellectual property infringement.",
    riskLevel: "high" as const,
    riskScore: "85.00",
    category: "indemnification",
    explanation: "此条款为单向赔偿条款，仅要求被许可方赔偿许可方。未包含许可方对被许可方的相应赔偿义务，风险分配不均衡。赔偿范围涵盖'所有索赔'，无金额上限，可能导致被许可方承担无限责任。",
    suggestion: "将赔偿条款修改为双向互赔，仅赔偿因自身过错（如违反条款、疏忽、故意不当行为）造成的损失，并添加赔偿金额上限（如合同总价值的2倍）。",
    suggestedLanguage: "Each party shall indemnify and hold harmless the other against third-party claims arising from the indemnifying party's breach of this Agreement, gross negligence, or willful misconduct, subject to a liability cap of two times the total fees paid under this Agreement.",
  },
  {
    clauseText: "IN NO EVENT SHALL LICENSOR BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, OR CONSEQUENTIAL DAMAGES, INCLUDING LOST PROFITS, LOST DATA, OR BUSINESS INTERRUPTION, WHETHER IN CONTRACT, TORT, OR OTHERWISE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGES. LICENSOR'S TOTAL LIABILITY SHALL NOT EXCEED THE FEES PAID BY LICENSEE IN THE TWELVE MONTHS PRECEDING THE CLAIM.",
    riskLevel: "medium" as const,
    riskScore: "50.00",
    category: "limitation_of_liability",
    explanation: "此责任限制条款基本合理。排除了间接损失（行业惯例），并将直接责任上限定为过去12个月已支付费用。但'IN NO EVENT'的绝对化语言可能需要根据适用法律调整，某些司法管辖区可能不允许排除某些法定责任。",
    suggestion: "保留责任上限结构，但添加标准例外条款：不得限制因重大过失、故意不当行为、违反保密义务或侵犯知识产权而产生的责任。",
    suggestedLanguage: null,
  },
  {
    clauseText: "Either party may terminate this Agreement upon thirty (30) days written notice to the other party. In the event of a material breach, the non-breaching party may terminate immediately upon written notice if the breach is not cured within fifteen (15) days of such notice.",
    riskLevel: "low" as const,
    riskScore: "15.00",
    category: "termination",
    explanation: "此终止条款为标准商业条款，为双方提供了合理的终止权利。30天无理由终止符合行业惯例，15天治愈期合理平衡了双方利益。",
    suggestion: "此为低风险条款。可考虑增加终止后的过渡服务条款，确保业务连续性。",
    suggestedLanguage: null,
  },
  {
    clauseText: "Licensee acknowledges that payment terms are net-30 days from invoice date. Late payments shall bear interest at the rate of 1.5% per month (18% per annum) or the maximum rate permitted by applicable law, whichever is lower. Licensor reserves the right to suspend service after 15 days written notice of non-payment.",
    riskLevel: "medium" as const,
    riskScore: "45.00",
    category: "payment_terms",
    explanation: "付款条款包含逾期利息（1.5%/月即18%/年），此利率在部分司法管辖区可能被视为过高。服务暂停权利合理但需确保通知期充足。",
    suggestion: "核实逾期利率是否符合管辖法律的高利贷限制。考虑降低至1%/月（12%/年）以符合更多司法管辖区的要求。明确付款争议解决流程。",
    suggestedLanguage: null,
  },
  {
    clauseText: "All intellectual property rights, including but not limited to patents, copyrights, trademarks, trade secrets, and any improvements or modifications made to the Licensed Software, shall remain the sole and exclusive property of Licensor. Licensee assigns to Licensor all right, title, and interest in any feedback, suggestions, or ideas provided regarding the Software.",
    riskLevel: "high" as const,
    riskScore: "82.00",
    category: "intellectual_property",
    explanation: "此条款将软件的所有改进和修改归许可方所有（即使由被许可方开发），且被许可方需将任何反馈、建议或想法的所有权转让给许可方。这对被许可方极不公平，丧失了其投入改进的所有知识产权。",
    suggestion: "明确区分：许可方拥有软件的原始知识产权和被许可方的反馈建议，但被许可方应保留其自己开发的改进、定制和修改的知识产权。若共享改进，应获得相应的许可费折扣或信用。",
    suggestedLanguage: "Licensor retains all rights to the original Software. Licensee owns any customizations, modifications, or improvements developed independently by Licensee. Licensee grants Licensor a non-exclusive, royalty-free license to use any feedback or suggestions provided by Licensee.",
  },
  {
    clauseText: "This Agreement shall be governed by and construed in accordance with the laws of the State of California, without regard to its conflict of laws principles. Any dispute arising out of or relating to this Agreement shall be exclusively resolved in the state or federal courts located in Santa Clara County, California.",
    riskLevel: "low" as const,
    riskScore: "25.00",
    category: "governing_law",
    explanation: "此管辖法律和争议解决条款为商业合同中的标准条款。选择加州法律和圣克拉拉县法院对非美国公司可能存在不便，但法律本身相对成熟。",
    suggestion: "如被许可方非美国实体，可协商改为国际仲裁（如HKIAC或SIAC），以降低域外诉讼成本和管辖权异议风险。",
    suggestedLanguage: null,
  },
];

export const POST = withErrorHandler(async (_request: NextRequest) => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw unauthorized();

  // Get user's workspace
  const { data: memberships } = await supabase
    .from("workspace_members")
    .select("workspace_id")
    .eq("user_id", user.id)
    .limit(1);

  const workspaceId = memberships?.[0]?.workspace_id;
  if (!workspaceId) {
    return NextResponse.json(
      { error: { message: "未找到工作区" } },
      { status: 400 },
    );
  }

  // Check if user already has a sample contract
  const [existing] = await db
    .select({ id: contracts.id })
    .from(contracts)
    .where(eq(contracts.workspaceId, workspaceId))
    .limit(1);

  if (existing) {
    return NextResponse.json(
      { error: { message: "工作区中已有合同，无需创建示例数据" } },
      { status: 409 },
    );
  }

  // Create a sample contract record (no actual file in storage)
  const hash = crypto.createHash("sha256").update("sample-contract-v1").digest("hex");
  const [contract] = await db
    .insert(contracts)
    .values({
      workspaceId,
      uploadedBy: user.id,
      fileName: "示例合同 — 软件许可协议.pdf",
      filePath: "samples/software-license-agreement.pdf",
      fileSize: 1024,
      fileType: "pdf",
      fileHash: hash,
      pageCount: 3,
      status: "completed",
      overallRiskScore: "50.33",
      highRiskCount: 2,
      mediumRiskCount: 2,
      lowRiskCount: 2,
    })
    .returning();

  // Insert sample clause analysis results
  for (let i = 0; i < SAMPLE_CLAUSES.length; i++) {
    const c = SAMPLE_CLAUSES[i];
    const clauseHash = crypto.createHash("sha256").update(c.clauseText).digest("hex");
    await db.insert(contractClauses).values({
      contractId: contract.id,
      clauseText: c.clauseText,
      clauseHash,
      riskLevel: c.riskLevel,
      riskScore: c.riskScore,
      category: c.category,
      explanation: c.explanation,
      suggestion: c.suggestion,
      suggestedLanguage: c.suggestedLanguage,
      pageNumber: i < 2 ? 1 : i < 4 ? 2 : 3,
    });
  }

  // Mark onboarding as completed
  const supabaseAdmin = createAdminClient();
  await supabaseAdmin.auth.admin.updateUserById(user.id, {
    user_metadata: { onboarding_completed: true },
  });

  return NextResponse.json({
    data: {
      message: "示例合同已创建",
      contractId: contract.id,
    },
  }, { status: 201 });
});
