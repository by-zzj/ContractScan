import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { contracts, contractClauses } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { hashText } from "@/lib/utils";
import { createAdminClient } from "@/lib/supabase/admin";
import * as fs from "fs";
import * as path from "path";
import { randomUUID } from "crypto";

interface MockClause {
  text: string;
  riskLevel: "high" | "medium" | "low" | "info";
  riskScore: number;
  category: string;
  explanation: string;
  suggestion: string;
  pageNumber: number;
  positions: Array<{ x: number; y: number; width: number; height: number }>;
}

const PROCUREMENT_CLAUSES: MockClause[] = [
  {
    text: "Article 2 - Contract Price",
    riskLevel: "low",
    riskScore: 15,
    category: "payment_terms",
    explanation: "Price clause is well-structured with clear total amount and tax-inclusive declaration. Cost breakdown is comprehensive.",
    suggestion: "Consider adding a price adjustment mechanism for raw material cost fluctuations exceeding 10%.",
    pageNumber: 1,
    positions: [
      { x: 50, y: 732, width: 180, height: 14 },
      { x: 50, y: 704, width: 360, height: 14 },
      { x: 50, y: 690, width: 360, height: 14 },
    ],
  },
  {
    text: "Article 3 - Payment Terms",
    riskLevel: "medium",
    riskScore: 45,
    category: "payment_terms",
    explanation: "Payment ratio is reasonable but 30% advance is relatively high. Payments are not tied to key milestones, creating financial risk.",
    suggestion: "Reduce advance to 20% and tie subsequent payments to delivery, acceptance, and warranty milestones.",
    pageNumber: 1,
    positions: [
      { x: 50, y: 634, width: 180, height: 14 },
      { x: 50, y: 606, width: 360, height: 14 },
      { x: 50, y: 592, width: 360, height: 14 },
      { x: 50, y: 578, width: 314, height: 14 },
    ],
  },
  {
    text: "Article 5 - Intellectual Property",
    riskLevel: "high",
    riskScore: 72,
    category: "intellectual_property",
    explanation: "Only covers third-party infringement indemnity. Does not specify ownership of IP created during contract performance — a critical gap.",
    suggestion: "Add explicit clause: All IP created during performance vests in Party A. Require Party B to provide a complete IP schedule and proof of authorization.",
    pageNumber: 1,
    positions: [
      { x: 50, y: 478, width: 222, height: 14 },
      { x: 50, y: 450, width: 360, height: 14 },
      { x: 50, y: 436, width: 360, height: 14 },
    ],
  },
  {
    text: "Article 6 - Confidentiality",
    riskLevel: "low",
    riskScore: 18,
    category: "confidentiality",
    explanation: "Confidentiality clause is standard and adequate. Five-year survival period is reasonable for commercial contracts.",
    suggestion: "Add data security obligations requiring Party B to implement reasonable technical measures to protect Party A data.",
    pageNumber: 1,
    positions: [
      { x: 50, y: 394, width: 180, height: 14 },
      { x: 50, y: 366, width: 360, height: 14 },
      { x: 50, y: 352, width: 360, height: 14 },
    ],
  },
  {
    text: "Article 7 - Default and Liability",
    riskLevel: "high",
    riskScore: 78,
    category: "limitation_of_liability",
    explanation: "Liquidated damages at 0.5% per day is abnormally high and may be deemed unconscionable. Loss compensation includes consequential damages, creating unlimited liability exposure.",
    suggestion: "Reduce liquidated damages to 0.05% per day. Cap total damages at 20% of contract value. Exclude indirect and consequential damages.",
    pageNumber: 2,
    positions: [
      { x: 50, y: 338, width: 232, height: 14 },
      { x: 50, y: 310, width: 360, height: 14 },
      { x: 50, y: 296, width: 360, height: 14 },
      { x: 50, y: 282, width: 360, height: 14 },
    ],
  },
  {
    text: "Article 9 - Dispute Resolution",
    riskLevel: "medium",
    riskScore: 35,
    category: "dispute_resolution",
    explanation: "Arbitration at Beijing Arbitration Commission is appropriate. However, arbitrator count, language, and cost allocation are unspecified.",
    suggestion: "Specify: three arbitrators, Chinese language, cost allocation principle (loser pays).",
    pageNumber: 2,
    positions: [
      { x: 50, y: 198, width: 212, height: 14 },
      { x: 50, y: 170, width: 360, height: 14 },
      { x: 50, y: 156, width: 360, height: 14 },
    ],
  },
];

const NDA_CLAUSES: MockClause[] = [
  {
    text: "Article 1 - Definition of Confidential Information",
    riskLevel: "low",
    riskScore: 12,
    category: "confidentiality",
    explanation: "Definition is comprehensive, covering oral, written, and electronic forms. Correctly notes that marking is not required.",
    suggestion: "Consider explicitly excluding information independently developed by the Receiving Party.",
    pageNumber: 1,
    positions: [
      { x: 50, y: 694, width: 334, height: 14 },
      { x: 50, y: 666, width: 360, height: 14 },
      { x: 50, y: 652, width: 360, height: 14 },
    ],
  },
  {
    text: "Article 2 - Obligations of Receiving Party",
    riskLevel: "medium",
    riskScore: 38,
    category: "confidentiality",
    explanation: "Standard confidentiality obligations are well-defined. No requirement to maintain access logs.",
    suggestion: "Add requirement for the Receiving Party to maintain an access log of all individuals who have accessed the Confidential Information.",
    pageNumber: 1,
    positions: [
      { x: 50, y: 578, width: 304, height: 14 },
      { x: 50, y: 550, width: 360, height: 14 },
      { x: 50, y: 536, width: 360, height: 14 },
    ],
  },
  {
    text: "Article 4 - Term and Survival",
    riskLevel: "medium",
    riskScore: 32,
    category: "termination",
    explanation: "Three-year term and five-year post-termination survival is standard. Trade secret protection is indefinite, which is appropriate.",
    suggestion: "Consider adding a provision for annual review and renewal of the Agreement.",
    pageNumber: 1,
    positions: [
      { x: 50, y: 382, width: 226, height: 14 },
      { x: 50, y: 354, width: 360, height: 14 },
      { x: 50, y: 340, width: 360, height: 14 },
    ],
  },
  {
    text: "Article 6 - Remedies",
    riskLevel: "high",
    riskScore: 65,
    category: "dispute_resolution",
    explanation: "The clause states no bond is required for injunctive relief, which is unusual. Courts typically require a bond. Monetary damages are unlimited with no liability cap.",
    suggestion: "Remove the 'without posting bond' language. Add a reasonable liability cap, such as 2x the value of the underlying transaction.",
    pageNumber: 1,
    positions: [
      { x: 50, y: 270, width: 152, height: 14 },
      { x: 50, y: 242, width: 360, height: 14 },
      { x: 50, y: 228, width: 360, height: 14 },
    ],
  },
  {
    text: "Article 8 - Governing Law and Jurisdiction",
    riskLevel: "high",
    riskScore: 60,
    category: "governing_law",
    explanation: "Delaware governing law and exclusive Delaware jurisdiction may be inconvenient for the Receiving Party based in New York, increasing litigation costs significantly.",
    suggestion: "Negotiate for New York governing law and jurisdiction, or at minimum, a neutral forum convenient for both parties.",
    pageNumber: 2,
    positions: [
      { x: 50, y: 170, width: 304, height: 14 },
      { x: 50, y: 142, width: 360, height: 14 },
      { x: 50, y: 128, width: 360, height: 14 },
    ],
  },
];

async function seedOneContract(
  supabase: ReturnType<typeof createAdminClient>,
  workspaceId: string,
  userId: string,
  pdfPath: string,
  fileName: string,
  clauses: MockClause[],
) {
  const pdfBuffer = fs.readFileSync(pdfPath);
  const contractId = randomUUID();
  const storagePath = `contracts/${contractId}/${fileName}`;

  // Upload
  const { error: uploadError } = await supabase.storage
    .from("contracts")
    .upload(storagePath, pdfBuffer, { contentType: "application/pdf", upsert: true });
  if (uploadError) throw new Error(`Upload failed: ${uploadError.message}`);

  // Create contract
  await db.insert(contracts).values({
    id: contractId,
    workspaceId,
    uploadedBy: userId,
    fileName,
    filePath: storagePath,
    fileSize: pdfBuffer.length,
    fileType: "pdf",
    status: "completed",
    pageCount: 2,
    highRiskCount: 0,
    mediumRiskCount: 0,
    lowRiskCount: 0,
  });

  // Insert clauses
  let highCount = 0, mediumCount = 0, lowCount = 0, totalScore = 0;
  for (const clause of clauses) {
    const clauseHash = await hashText(clause.text);
    await db.insert(contractClauses).values({
      contractId,
      clauseText: clause.text,
      clauseHash,
      riskLevel: clause.riskLevel,
      riskScore: String(clause.riskScore),
      category: clause.category,
      explanation: clause.explanation,
      suggestion: clause.suggestion,
      pageNumber: clause.pageNumber,
      positionData: clause.positions as unknown as Record<string, unknown>,
      isRiskAccepted: false,
    });

    if (clause.riskLevel === "high") highCount++;
    else if (clause.riskLevel === "medium") mediumCount++;
    else lowCount++;
    totalScore += clause.riskScore;
  }

  const overallScore = Math.round((totalScore / clauses.length) * 100) / 100;

  await db.update(contracts).set({
    overallRiskScore: String(overallScore),
    highRiskCount: highCount,
    mediumRiskCount: mediumCount,
    lowRiskCount: lowCount,
  }).where(eq(contracts.id, contractId));

  return { contractId, fileName, overallScore, highCount, mediumCount, lowCount };
}

export async function GET() {
  try {
    const supabase = createAdminClient();

    const { data: { users }, error: userError } = await supabase.auth.admin.listUsers();
    if (userError) return NextResponse.json({ error: "Failed to list users" }, { status: 500 });

    const user = users.find((u) => u.email?.includes("admin") || u.email?.includes("contractscan"));
    if (!user) return NextResponse.json({ error: "No admin user. Run onboarding seed first." }, { status: 400 });

    const { data: memberships } = await supabase
      .from("workspace_members")
      .select("workspace_id")
      .eq("user_id", user.id)
      .limit(1);
    if (!memberships?.length) return NextResponse.json({ error: "No workspace" }, { status: 400 });

    const workspaceId = memberships[0].workspace_id;

    // Ensure bucket exists
    const { data: buckets } = await supabase.storage.listBuckets();
    if (!buckets?.find((b) => b.name === "contracts")) {
      await supabase.storage.createBucket("contracts", { public: false });
    }

    const sampleDir = path.join(process.cwd(), "public", "samples");
    const results: Array<{ fileName: string; url: string; score: number; high: number; medium: number; low: number }> = [];

    // Seed procurement contract
    const r1 = await seedOneContract(
      supabase, workspaceId, user.id,
      path.join(sampleDir, "sample-procurement.pdf"),
      "procurement-contract-sample.pdf", PROCUREMENT_CLAUSES,
    );
    results.push({ fileName: r1.fileName, url: `/contracts/${r1.contractId}`, score: r1.overallScore, high: r1.highCount, medium: r1.mediumCount, low: r1.lowCount });

    // Seed NDA
    const r2 = await seedOneContract(
      supabase, workspaceId, user.id,
      path.join(sampleDir, "sample-nda.pdf"),
      "nda-sample.pdf", NDA_CLAUSES,
    );
    results.push({ fileName: r2.fileName, url: `/contracts/${r2.contractId}`, score: r2.overallScore, high: r2.highCount, medium: r2.mediumCount, low: r2.lowCount });

    return NextResponse.json({ success: true, contracts: results });
  } catch (err) {
    return NextResponse.json({
      error: err instanceof Error ? err.message : "Unknown error",
    }, { status: 500 });
  }
}
