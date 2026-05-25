import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { contracts, contractClauses } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { hashText } from "@/lib/utils";
import { createAdminClient } from "@/lib/supabase/admin";

// Pre-computed mock data with realistic positions for our test PDF
const MOCK_CLAUSES = [
  {
    text: "第二条 合同价格",
    riskLevel: "low" as const,
    riskScore: 15,
    category: "payment_terms",
    explanation: "合同价格条款结构清晰，明确了总价款、税费承担方式以及费用包含范围，但建议进一步明确价格调整机制。",
    suggestion: "建议增加价格调整条款，约定在原材料价格波动超过一定幅度时的价格调整机制。",
    pageNumber: 1,
    positions: [
      { x: 50, y: 702, width: 110, height: 14 },
      { x: 50, y: 674, width: 390, height: 14 },
      { x: 50, y: 660, width: 360, height: 14 },
    ],
  },
  {
    text: "第三条 付款方式",
    riskLevel: "medium" as const,
    riskScore: 45,
    category: "payment_terms",
    explanation: "付款比例设置基本合理，但30%预付款比例偏高，且未将付款与关键里程碑挂钩，存在一定的资金风险。",
    suggestion: "建议将预付款比例降低至20%，并将后续付款与交付、验收等关键节点绑定，增加对乙方的履约约束。",
    pageNumber: 1,
    positions: [
      { x: 50, y: 618, width: 110, height: 14 },
      { x: 50, y: 590, width: 360, height: 14 },
      { x: 50, y: 576, width: 360, height: 14 },
      { x: 50, y: 562, width: 360, height: 14 },
    ],
  },
  {
    text: "第七条 违约责任",
    riskLevel: "high" as const,
    riskScore: 75,
    category: "indemnification",
    explanation: "违约金比例（千分之五/日）明显偏高，可能被认定为显失公平。逾期30日即可解除合同的约定较为严苛。赔偿范围包含间接损失和律师费，对乙方风险较大。",
    suggestion: "建议将违约金比例调整为万分之五/日；延长解除合同的宽限期至60日；限制赔偿范围不包括间接损失；违约金总额设置上限（如合同总价款的20%）。",
    pageNumber: 2,
    positions: [
      { x: 50, y: 422, width: 110, height: 14 },
      { x: 50, y: 394, width: 390, height: 14 },
      { x: 50, y: 380, width: 390, height: 14 },
      { x: 50, y: 366, width: 390, height: 14 },
    ],
  },
  {
    text: "第九条 争议解决",
    riskLevel: "medium" as const,
    riskScore: 40,
    category: "dispute_resolution",
    explanation: "仲裁条款设定了北京仲裁委员会作为仲裁机构，但未明确仲裁员人数和仲裁语言，可能导致后续程序争议。",
    suggestion: "建议补充约定：仲裁庭由三名仲裁员组成；仲裁语言为中文；仲裁费用由败诉方承担的分配原则。",
    pageNumber: 2,
    positions: [
      { x: 50, y: 240, width: 110, height: 14 },
      { x: 50, y: 212, width: 360, height: 14 },
      { x: 50, y: 198, width: 360, height: 14 },
    ],
  },
  {
    text: "第六条 保密条款",
    riskLevel: "low" as const,
    riskScore: 20,
    category: "confidentiality",
    explanation: "保密条款较为完整，约定了保密义务的适用范围和时间（合同终止后五年）。建议补充数据安全和个人信息保护相关义务。",
    suggestion: "建议增加数据安全条款，要求乙方采取合理的技术和管理措施保护甲方数据，并约定数据泄露的通知和赔偿机制。",
    pageNumber: 2,
    positions: [
      { x: 50, y: 506, width: 110, height: 14 },
      { x: 50, y: 478, width: 360, height: 14 },
      { x: 50, y: 464, width: 360, height: 14 },
    ],
  },
  {
    text: "第五条 知识产权",
    riskLevel: "high" as const,
    riskScore: 70,
    category: "intellectual_property",
    explanation: "知识产权条款仅涉及第三方侵权索赔和软件许可，但未明确约定履行合同过程中产生的知识产权归属，存在重大风险。",
    suggestion: "建议增加条款：明确约定在履行合同过程中产生的技术成果、源代码、文档等知识产权归属甲方所有；乙方需提供完整的知识产权清单和授权证明。",
    pageNumber: 1,
    positions: [
      { x: 50, y: 478, width: 110, height: 14 },
      { x: 50, y: 450, width: 390, height: 14 },
      { x: 50, y: 436, width: 390, height: 14 },
    ],
  },
];

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const contractId = url.searchParams.get("contractId");

    if (!contractId) {
      return NextResponse.json({ error: "Missing contractId param" }, { status: 400 });
    }

    const supabase = createAdminClient();
    const { data: { users } } = await supabase.auth.admin.listUsers();
    const user = users.find((u) => u.email?.includes("admin") || u.email?.includes("contractscan"));

    // Check contract exists
    const [contract] = await db.select().from(contracts).where(eq(contracts.id, contractId)).limit(1);
    if (!contract) {
      return NextResponse.json({ error: "Contract not found" }, { status: 404 });
    }

    // Delete existing clauses
    await db.delete(contractClauses).where(eq(contractClauses.contractId, contractId));

    // Insert mock clauses
    let highCount = 0;
    let mediumCount = 0;
    let lowCount = 0;
    let totalScore = 0;

    for (const clause of MOCK_CLAUSES) {
      const hash = await hashText(clause.text);
      await db.insert(contractClauses).values({
        contractId,
        clauseText: clause.text,
        clauseHash: hash,
        riskLevel: clause.riskLevel,
        riskScore: String(clause.riskScore),
        category: clause.category,
        explanation: clause.explanation,
        suggestion: clause.suggestion,
        suggestedLanguage: null,
        pageNumber: clause.pageNumber,
        positionData: clause.positions as unknown as Record<string, unknown>,
      });

      if (clause.riskLevel === "high") highCount++;
      else if (clause.riskLevel === "medium") mediumCount++;
      else lowCount++;
      totalScore += clause.riskScore;
    }

    const overallScore = Math.round((totalScore / MOCK_CLAUSES.length) * 100) / 100;

    await db.update(contracts).set({
      status: "completed",
      overallRiskScore: String(overallScore),
      highRiskCount: highCount,
      mediumRiskCount: mediumCount,
      lowRiskCount: lowCount,
      pageCount: 2,
    }).where(eq(contracts.id, contractId));

    return NextResponse.json({
      success: true,
      message: "Mock analysis data seeded",
      summary: { high: highCount, medium: mediumCount, low: lowCount, totalScore: overallScore },
      url: `/contracts/${contractId}`,
    });
  } catch (err) {
    return NextResponse.json({
      error: err instanceof Error ? err.message : "Unknown error",
    }, { status: 500 });
  }
}
