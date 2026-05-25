/**
 * Creates a test PDF contract with realistic Chinese legal clauses,
 * uploads to Supabase, creates a contract record, and triggers analysis.
 *
 * Usage: npx tsx scripts/seed-test-contract.ts
 */

import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "crypto";

// Load env vars from .env.local
import { config } from "dotenv";
import { resolve } from "path";
config({ path: resolve(__dirname, "../.env.local") });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, serviceRoleKey);

const TEST_USER_EMAIL = "admin@contractscan.ai";

async function main() {
  // 1. Find test user
  const { data: { users }, error: userError } = await supabase.auth.admin.listUsers();
  if (userError) throw userError;

  const user = users.find((u) => u.email === TEST_USER_EMAIL);
  if (!user) {
    console.log("Test user not found. Run onboarding seed first.");
    return;
  }
  console.log(`User: ${user.email} (${user.id})`);

  // 2. Find/create workspace
  const { data: memberships, error: memberError } = await supabase
    .from("workspace_members")
    .select("workspace_id")
    .eq("user_id", user.id)
    .limit(1);

  if (memberError) throw memberError;
  if (!memberships?.length) {
    console.log("No workspace found. Run onboarding seed first.");
    return;
  }

  const workspaceId = memberships[0].workspace_id;
  console.log(`Workspace: ${workspaceId}`);

  // 3. Generate a simple Chinese contract PDF
  const contractText = `
采购合同

合同编号：CG-2024-001

甲方（采购方）：北京科技有限公司
地址：北京市海淀区中关村科技园
法定代表人：张三

乙方（供应方）：上海信息技术有限公司
地址：上海市浦东新区张江高科技园区
法定代表人：李四

第一条 合同标的
1.1 甲方向乙方采购的货物为：企业级服务器设备及配套软件系统。
1.2 具体规格、型号、数量及技术参数详见附件一《货物清单及技术规格》。

第二条 合同价格
2.1 本合同总价款为人民币伍拾万元整（¥500,000.00）。
2.2 上述总价款为含税价格，包含但不限于货物价款、包装费、运输费、保险费、安装调试费、培训费及售后服务费等所有费用。
2.3 除本合同另有约定外，甲方无需就本合同项下货物的购买向乙方支付任何其他费用。

第三条 付款方式
3.1 本合同签订后三个工作日内，甲方向乙方支付合同总价款的30%作为预付款，即人民币壹拾伍万元整（¥150,000.00）。
3.2 货物全部交付并经甲方验收合格后十个工作日内，甲方向乙方支付合同总价款的60%，即人民币叁拾万元整（¥300,000.00）。
3.3 剩余10%作为质量保证金，在货物正常使用满12个月且无质量问题后十个工作日内支付。
3.4 乙方应在每次付款前向甲方开具合法有效的增值税专用发票。

第四条 交付与验收
4.1 乙方应于本合同签订之日起60个自然日内将全部货物交付至甲方指定地点。
4.2 甲方应当在收到货物后15个工作日内完成验收。逾期未完成验收的，视为验收合格。
4.3 货物在验收合格前的毁损、灭失风险由乙方承担。

第五条 知识产权
5.1 乙方保证所提供的货物及配套软件不侵犯任何第三方的知识产权。
5.2 如因货物侵犯第三方知识产权而导致任何索赔、诉讼或仲裁，乙方应承担全部责任并赔偿甲方因此遭受的全部损失。
5.3 配套软件的著作权归乙方所有，但甲方在本合同项下获得永久、不可撤销的软件使用许可。

第六条 保密条款
6.1 任何一方对于因签署或履行本合同而获悉的对方的商业秘密、技术信息及其他未公开信息，均负有保密义务。
6.2 未经对方书面同意，任何一方不得向第三方泄露上述信息。
6.3 本保密义务在本合同终止后五年内持续有效。

第七条 违约责任
7.1 若乙方逾期交货，每逾期一日，应向甲方支付逾期交付货物总价款千分之五的违约金。逾期超过30日的，甲方有权单方解除合同。
7.2 若甲方逾期付款，每逾期一日，应向乙方支付逾期付款金额千分之三的违约金。
7.3 任何一方违反本合同约定的，应赔偿守约方因此遭受的全部损失，包括但不限于直接损失、间接损失、律师费及诉讼费。

第八条 免责条款
8.1 因不可抗力导致任何一方未能履行本合同项下义务的，该方不承担违约责任。
8.2 不可抗力是指不能预见、不能避免且不能克服的客观情况，包括但不限于地震、台风、洪水、战争、政府行为等。
8.3 遭遇不可抗力的一方应在不可抗力事件发生后7个自然日内书面通知对方。

第九条 争议解决
9.1 凡因本合同引起的或与本合同有关的任何争议，双方应首先友好协商解决。
9.2 协商不成的，任何一方均有权将争议提交北京仲裁委员会，按照该会届时有效的仲裁规则进行仲裁。
9.3 仲裁裁决是终局的，对双方均有约束力。

第十条 合同期限与终止
10.1 本合同自双方法定代表人或授权代表签字并加盖公章之日起生效。
10.2 本合同有效期至双方全部权利义务履行完毕之日止。
10.3 任何一方发生破产、清算、解散或被吊销营业执照等情形的，另一方有权立即终止本合同。

甲方（盖章）：___________      日期：____年____月____日

乙方（盖章）：___________      日期：____年____月____日
`;

  // Simple PDF generation (minimal, valid PDF)
  function generatePdf(text: string): Buffer {
    const lines = text.split("\n");
    const pageHeight = 842;
    const pageWidth = 595;
    const margin = 50;
    const lineHeight = 14;
    const fontSize = 10;
    const maxLinesPerPage = Math.floor((pageHeight - margin * 2) / lineHeight);

    const pages: string[] = [];
    for (let i = 0; i < lines.length; i += maxLinesPerPage) {
      const pageLines = lines.slice(i, i + maxLinesPerPage);
      const textStream = pageLines.map((line, idx) => {
        const y = pageHeight - margin - idx * lineHeight;
        const escaped = line
          .replace(/\\/g, "\\\\")
          .replace(/\(/g, "\\(")
          .replace(/\)/g, "\\)");
        return `BT /F1 ${fontSize} Tf ${margin} ${y} Td (${escaped}) Tj ET`;
      }).join("\n");

      const pageContent = `1 0 obj
<< /Type /Page /Parent 3 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Contents ${pages.length + 5} 0 R >>
endobj`;
      const contentObj = `${pages.length + 5} 0 obj
<< /Length ${textStream.length + 100} >>
stream
${textStream}
endstream
endobj`;
      pages.push(pageContent + "\n" + contentObj);
    }

    const catalog = `3 0 obj
<< /Type /Pages /Kids [${pages.map((_, i) => `${i * 2 + 4} 0 R`).join(" ")}] /Count ${pages.length} >>
endobj`;

    const font = `2 0 obj
<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>
endobj`;

    const resources = `/Font << /F1 2 0 R >>`;

    const header = "%PDF-1.4\n%âãÏÓ\n";
    const trailer = `1 0 obj
<< /Type /Catalog /Pages 3 0 R >>
endobj
xref
0 ${pages.length * 2 + 5}
0000000000 65535 f
trailer
<< /Size ${pages.length * 2 + 5} /Root 1 0 R >>
startxref
${header.length}
%%EOF`;

    return Buffer.from(header + pages.join("\n") + "\n" + catalog + "\n" + font + "\n" + trailer, "utf-8");
  }

  const pdfBuffer = generatePdf(contractText);
  console.log(`Generated PDF: ${pdfBuffer.length} bytes`);

  // 4. Upload to Supabase Storage
  const filePath = `contracts/${randomUUID()}/test-contract.pdf`;

  const { error: uploadError } = await supabase.storage
    .from("contracts")
    .upload(filePath, pdfBuffer, { contentType: "application/pdf", upsert: true });

  if (uploadError) {
    console.error("Upload error:", uploadError);
    throw uploadError;
  }
  console.log(`Uploaded to: ${filePath}`);

  // 5. Create contract record via direct DB insert
  const contractId = randomUUID();
  const { error: insertError } = await supabase
    .from("contracts")
    .insert({
      id: contractId,
      workspace_id: workspaceId,
      uploaded_by: user.id,
      file_name: "采购合同-测试样本.pdf",
      file_path: filePath,
      file_size: pdfBuffer.length,
      file_type: "pdf",
      status: "pending",
      high_risk_count: 0,
      medium_risk_count: 0,
      low_risk_count: 0,
    });

  if (insertError) {
    console.error("Insert error:", insertError);
    throw insertError;
  }

  console.log(`Contract created: ${contractId}`);
  console.log(`\nOpen: http://localhost:3000/contracts/${contractId}`);
  console.log("The analysis will run automatically (or via the API).");
}

main().catch(console.error);
