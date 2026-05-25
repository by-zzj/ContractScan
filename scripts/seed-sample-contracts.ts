/**
 * Upload generated PDFs to Supabase storage and create contract records with mock analysis.
 * Run: npx tsx scripts/seed-sample-contracts.ts
 */
import { createClient } from "@supabase/supabase-js";
import * as fs from "fs";
import * as path from "path";
import * as crypto from "crypto";

// Load env vars
const envPath = path.join(__dirname, "..", ".env.local");
const envContent = fs.readFileSync(envPath, "utf-8");
const env: Record<string, string> = {};
for (const line of envContent.split("\n")) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) continue;
  const eqIdx = trimmed.indexOf("=");
  if (eqIdx === -1) continue;
  const key = trimmed.slice(0, eqIdx).trim();
  let value = trimmed.slice(eqIdx + 1).trim();
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
    value = value.slice(1, -1);
  }
  env[key] = value;
}

const supabaseUrl = env["NEXT_PUBLIC_SUPABASE_URL"];
const serviceKey = env["SUPABASE_SERVICE_ROLE_KEY"];

if (!supabaseUrl || !serviceKey) {
  console.error("Missing Supabase config in .env.local");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceKey);

function hashText(text: string): string {
  return crypto.createHash("sha256").update(text).digest("hex").slice(0, 32);
}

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

// Mock analysis data for procurement contract (sample-procurement.pdf)
const procurementClauses: MockClause[] = [
  {
    text: "Article 2 - Contract Price",
    riskLevel: "low",
    riskScore: 15,
    category: "payment_terms",
    explanation: "Price clause is well-structured with clear total amount and tax-inclusive declaration. Cost breakdown is comprehensive.",
    suggestion: "Consider adding a price adjustment mechanism for raw material cost fluctuations exceeding 10%.",
    pageNumber: 1,
    positions: [
      { x: 50, y: 688, width: 180, height: 14 },
      { x: 50, y: 660, width: 360, height: 14 },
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
      { x: 50, y: 604, width: 180, height: 14 },
      { x: 50, y: 576, width: 360, height: 14 },
      { x: 50, y: 562, width: 360, height: 14 },
      { x: 50, y: 548, width: 360, height: 14 },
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
      { x: 50, y: 448, width: 210, height: 14 },
      { x: 50, y: 420, width: 360, height: 14 },
      { x: 50, y: 406, width: 360, height: 14 },
    ],
  },
  {
    text: "Article 6 - Confidentiality",
    riskLevel: "low",
    riskScore: 18,
    category: "confidentiality",
    explanation: "Confidentiality clause is standard and adequate. Five-year survival period is reasonable for commercial contracts.",
    suggestion: "Consider adding data security obligations requiring Party B to implement reasonable technical measures to protect Party A data.",
    pageNumber: 1,
    positions: [
      { x: 50, y: 364, width: 180, height: 14 },
      { x: 50, y: 336, width: 360, height: 14 },
      { x: 50, y: 322, width: 360, height: 14 },
    ],
  },
  {
    text: "Article 7 - Default and Liability",
    riskLevel: "high",
    riskScore: 78,
    category: "limitation_of_liability",
    explanation: "Liquidated damages at 0.5% per day is abnormally high and may be deemed unconscionable. The 30-day termination right is strict. Loss compensation includes consequential damages, creating unlimited liability exposure.",
    suggestion: "Reduce liquidated damages to 0.05% per day. Extend grace period to 60 days. Cap total liquidated damages at 20% of contract value. Exclude indirect and consequential damages.",
    pageNumber: 2,
    positions: [
      { x: 50, y: 308, width: 220, height: 14 },
      { x: 50, y: 280, width: 360, height: 14 },
      { x: 50, y: 266, width: 360, height: 14 },
      { x: 50, y: 252, width: 360, height: 14 },
    ],
  },
  {
    text: "Article 9 - Dispute Resolution",
    riskLevel: "medium",
    riskScore: 35,
    category: "dispute_resolution",
    explanation: "Arbitration at Beijing Arbitration Commission is appropriate. However, arbitrator count, language, and cost allocation are not specified.",
    suggestion: "Specify: three arbitrators, Chinese language, cost allocation principle (loser pays).",
    pageNumber: 2,
    positions: [
      { x: 50, y: 168, width: 200, height: 14 },
      { x: 50, y: 140, width: 360, height: 14 },
      { x: 50, y: 126, width: 360, height: 14 },
    ],
  },
];

// Mock analysis data for NDA (sample-nda.pdf)
const ndaClauses: MockClause[] = [
  {
    text: "Article 1 - Definition of Confidential Information",
    riskLevel: "low",
    riskScore: 12,
    category: "confidentiality",
    explanation: "Definition is comprehensive, covering oral, written, and electronic forms. The clause correctly notes that marking is not required for information to be confidential.",
    suggestion: "Consider explicitly excluding information developed independently by the Receiving Party without reference to Confidential Information.",
    pageNumber: 1,
    positions: [
      { x: 50, y: 650, width: 320, height: 14 },
      { x: 50, y: 622, width: 360, height: 14 },
      { x: 50, y: 608, width: 360, height: 14 },
    ],
  },
  {
    text: "Article 2 - Obligations of Receiving Party",
    riskLevel: "medium",
    riskScore: 38,
    category: "confidentiality",
    explanation: "Standard confidentiality obligations are well-defined. However, there is no requirement for the Receiving Party to maintain records of access to Confidential Information.",
    suggestion: "Add requirement for the Receiving Party to maintain an access log of all individuals who have accessed the Confidential Information.",
    pageNumber: 1,
    positions: [
      { x: 50, y: 548, width: 290, height: 14 },
      { x: 50, y: 520, width: 360, height: 14 },
      { x: 50, y: 506, width: 360, height: 14 },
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
      { x: 50, y: 352, width: 210, height: 14 },
      { x: 50, y: 324, width: 360, height: 14 },
      { x: 50, y: 310, width: 360, height: 14 },
    ],
  },
  {
    text: "Article 6 - Remedies",
    riskLevel: "high",
    riskScore: 65,
    category: "dispute_resolution",
    explanation: "The injunctive relief clause states no bond is required, which is unusual. Courts typically require a bond. Monetary damages are unlimited with no cap on liability.",
    suggestion: "Remove the 'without posting bond' language (courts will determine bond requirements). Add a reasonable liability cap, such as 2x the value of the underlying transaction.",
    pageNumber: 1,
    positions: [
      { x: 50, y: 240, width: 140, height: 14 },
      { x: 50, y: 212, width: 360, height: 14 },
      { x: 50, y: 198, width: 360, height: 14 },
    ],
  },
  {
    text: "Article 8 - Governing Law and Jurisdiction",
    riskLevel: "high",
    riskScore: 60,
    category: "governing_law",
    explanation: "Delaware governing law and exclusive jurisdiction in Delaware courts may be inconvenient for the Receiving Party based in New York, increasing litigation costs.",
    suggestion: "Negotiate for New York governing law and jurisdiction, or at minimum, a neutral forum that is reasonably convenient for both parties.",
    pageNumber: 2,
    positions: [
      { x: 50, y: 140, width: 290, height: 14 },
      { x: 50, y: 112, width: 360, height: 14 },
      { x: 50, y: 98, width: 360, height: 14 },
    ],
  },
];

async function seedContract(pdfPath: string, fileName: string, clauses: MockClause[]) {
  // Find user and workspace
  const { data: { users }, error: userError } = await supabase.auth.admin.listUsers();
  if (userError) throw userError;

  const user = users.find((u) => u.email?.includes("admin") || u.email?.includes("contractscan"));
  if (!user) throw new Error("No admin user found");

  const { data: memberships } = await supabase
    .from("workspace_members")
    .select("workspace_id")
    .eq("user_id", user.id)
    .limit(1);

  if (!memberships?.length) throw new Error("No workspace found");
  const workspaceId = memberships[0].workspace_id;

  // Read PDF
  const pdfBuffer = fs.readFileSync(pdfPath);
  const contractId = crypto.randomUUID();
  const storagePath = `contracts/${contractId}/${fileName}`;

  // Upload to storage
  const { error: uploadError } = await supabase.storage
    .from("contracts")
    .upload(storagePath, pdfBuffer, { contentType: "application/pdf", upsert: true });

  if (uploadError) throw new Error(`Upload failed: ${uploadError.message}`);

  // Create contract record via REST API (since we don't have drizzle here)
  const { error: insertError } = await supabase.from("contracts").insert({
    id: contractId,
    workspace_id: workspaceId,
    uploaded_by: user.id,
    file_name: fileName,
    file_path: storagePath,
    file_size: pdfBuffer.length,
    file_type: "pdf",
    status: "completed",
    page_count: clauses.length > 4 ? 2 : 1,
    overall_risk_score: "0",
    high_risk_count: 0,
    medium_risk_count: 0,
    low_risk_count: 0,
  });

  if (insertError) throw new Error(`Contract insert failed: ${JSON.stringify(insertError)}`);

  // Insert clauses
  let highCount = 0, mediumCount = 0, lowCount = 0, totalScore = 0;

  for (const clause of clauses) {
    const clauseId = crypto.randomUUID();
    const hash = hashText(clause.text);

    const { error: clauseError } = await supabase.from("contract_clauses").insert({
      id: clauseId,
      contract_id: contractId,
      clause_text: clause.text,
      clause_hash: hash,
      risk_level: clause.riskLevel,
      risk_score: String(clause.riskScore),
      category: clause.category,
      explanation: clause.explanation,
      suggestion: clause.suggestion,
      page_number: clause.pageNumber,
      position_data: clause.positions,
      is_risk_accepted: false,
    });

    if (clauseError) {
      console.error(`Clause insert error for contract ${contractId}:`, clauseError);
      throw new Error(`Clause insert failed: ${JSON.stringify(clauseError)}`);
    }

    if (clause.riskLevel === "high") highCount++;
    else if (clause.riskLevel === "medium") mediumCount++;
    else lowCount++;
    totalScore += clause.riskScore;
  }

  const overallScore = Math.round((totalScore / clauses.length) * 100) / 100;

  // Update contract with final stats
  const { error: updateError } = await supabase.from("contracts").update({
    overall_risk_score: String(overallScore),
    high_risk_count: highCount,
    medium_risk_count: mediumCount,
    low_risk_count: lowCount,
    page_count: 2,
  }).eq("id", contractId);

  if (updateError) throw new Error(`Contract update failed: ${JSON.stringify(updateError)}`);

  return { contractId, fileName, overallScore, highCount, mediumCount, lowCount };
}

async function main() {
  const sampleDir = path.join(__dirname, "..", "public", "samples");

  console.log("Creating sample contracts...\n");

  const result1 = await seedContract(
    path.join(sampleDir, "sample-procurement.pdf"),
    "sample-procurement.pdf",
    procurementClauses,
  );
  console.log(`[1] ${result1.fileName} → /contracts/${result1.contractId}`);
  console.log(`    Score: ${result1.overallScore} | High: ${result1.highCount} | Medium: ${result1.mediumCount} | Low: ${result1.lowCount}\n`);

  const result2 = await seedContract(
    path.join(sampleDir, "sample-nda.pdf"),
    "sample-nda.pdf",
    ndaClauses,
  );
  console.log(`[2] ${result2.fileName} → /contracts/${result2.contractId}`);
  console.log(`    Score: ${result2.overallScore} | High: ${result2.highCount} | Medium: ${result2.mediumCount} | Low: ${result2.lowCount}\n`);

  console.log("Done. Open the URLs above in your browser.");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
