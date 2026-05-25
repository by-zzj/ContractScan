import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { db } from "@/lib/db";
import { contracts } from "@/lib/db/schema";
import { runAnalysisPipeline } from "@/lib/analysis/pipeline";

function generateTestPdf(): Buffer {
  const lines = [
    "采购合同",
    "",
    "合同编号：CG-2024-001",
    "",
    "甲方（采购方）：北京科技有限公司",
    "地址：北京市海淀区中关村科技园",
    "",
    "乙方（供应方）：上海信息技术有限公司",
    "地址：上海市浦东新区张江高科技园区",
    "",
    "第一条 合同标的",
    "1.1 甲方向乙方采购企业级服务器设备及配套软件系统。",
    "1.2 具体规格、型号、数量及技术参数详见附件一。",
    "",
    "第二条 合同价格",
    "2.1 本合同总价款为人民币伍拾万元整（500,000.00元）。",
    "2.2 上述总价款为含税价格，包含全部费用。",
    "",
    "第三条 付款方式",
    "3.1 合同签订后三个工作日内，甲方向乙方支付30%预付款。",
    "3.2 货物验收合格后十个工作日内支付60%。",
    "3.3 剩余10%作为质量保证金，12个月后支付。",
    "",
    "第四条 交付与验收",
    "4.1 乙方应于合同签订之日起60个自然日内交付全部货物。",
    "4.2 甲方应在收到货物后15个工作日内完成验收。",
    "",
    "第五条 知识产权",
    "5.1 乙方保证货物及配套软件不侵犯第三方知识产权。",
    "5.2 如因侵权导致索赔，乙方承担全部责任并赔偿甲方损失。",
    "5.3 甲方获得永久、不可撤销的软件使用许可。",
    "",
    "第六条 保密条款",
    "6.1 双方对获悉的对方商业秘密负有保密义务。",
    "6.2 未经对方书面同意，不得向第三方泄露。",
    "6.3 保密义务在合同终止后五年内持续有效。",
    "",
    "第七条 违约责任",
    "7.1 乙方逾期交货，每逾期一日支付千分之五违约金。逾期超30日，甲方有权解除合同。",
    "7.2 甲方逾期付款，每逾期一日支付千分之三违约金。",
    "7.3 违约方应赔偿守约方全部损失，包括律师费及诉讼费。",
    "",
    "第八条 免责条款",
    "8.1 因不可抗力导致未能履行义务的，不承担违约责任。",
    "8.2 不可抗力包括地震、台风、洪水、战争、政府行为等。",
    "",
    "第九条 争议解决",
    "9.1 争议首先通过友好协商解决。",
    "9.2 协商不成的，提交北京仲裁委员会仲裁。",
    "9.3 仲裁裁决是终局的，对双方均有约束力。",
    "",
    "第十条 合同终止",
    "10.1 本合同自双方签字盖章之日起生效。",
    "10.2 任何一方发生破产、清算的，另一方有权立即终止合同。",
    "",
    "甲方（盖章）：___________",
    "乙方（盖章）：___________",
  ];

  const margin = 50;
  const lineHeight = 14;
  const fontSize = 10;
  const pageWidth = 595;
  const pageHeight = 842;
  const maxLines = Math.floor((pageHeight - margin * 2) / lineHeight);

  const pages: string[] = [];
  const pageRefs: number[][] = [];
  let objNum = 1;

  for (let i = 0; i < lines.length; i += maxLines) {
    const pageLines = lines.slice(i, i + maxLines);
    const refs: number[] = [];

    // Page object
    const pageObjNum = objNum++;
    // Content object
    const contentObjNum = objNum++;

    const textOps = pageLines.map((line, idx) => {
      const y = pageHeight - margin - idx * lineHeight;
      const escaped = line.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
      return `BT /F1 ${fontSize} Tf ${margin} ${y} Td (${escaped}) Tj ET`;
    }).join("\n");

    const contentStream = `${textOps}`;

    pages.push(
      `${pageObjNum} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 ${objNum + 1} 0 R >> >> /Contents ${contentObjNum} 0 R >>\nendobj\n` +
      `${contentObjNum} 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}\nendstream\nendobj`
    );
    pageRefs.push([pageObjNum, contentObjNum]);
  }

  // Font object
  const fontObjNum = objNum++;
  const fontObj = `${fontObjNum} 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj`;

  // Pages (parent)
  const pagesObj = `2 0 obj\n<< /Type /Pages /Kids [${pageRefs.map((r) => `${r[0]} 0 R`).join(" ")}] /Count ${pageRefs.length} >>\nendobj`;

  // Catalog
  const catalog = `1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj`;

  const allObjects = [catalog, pagesObj, ...pages, fontObj];

  // Build xref table
  let offset = 0;
  const xrefEntries: number[] = [];
  for (const obj of allObjects) {
    xrefEntries.push(offset);
    offset += obj.length + 1; // +1 for newline
  }

  const xrefTable = `xref\n0 ${xrefEntries.length + 1}\n0000000000 65535 f \n${xrefEntries.map((o) => String(o).padStart(10, "0") + " 00000 n ").join("\n")}`;
  const trailer = `trailer\n<< /Size ${xrefEntries.length + 1} /Root 1 0 R >>\nstartxref\n${offset}\n%%EOF`;

  const pdf = "%PDF-1.4\n%\xe2\xe3\xcf\xd3\n" + allObjects.join("\n") + "\n" + xrefTable + "\n" + trailer;
  return Buffer.from(pdf, "utf-8");
}

export async function GET() {
  try {
    const supabase = createAdminClient();

    // Ensure storage bucket exists
    const { data: buckets } = await supabase.storage.listBuckets();
    if (!buckets?.find((b) => b.name === "contracts")) {
      const { error: createBucketError } = await supabase.storage.createBucket("contracts", { public: false });
      if (createBucketError) {
        return NextResponse.json({ error: `Bucket creation failed: ${createBucketError.message}` }, { status: 500 });
      }
    }

    // Find an admin user
    const { data: { users }, error: userError } = await supabase.auth.admin.listUsers();
    if (userError) {
      return NextResponse.json({ error: "Failed to list users" }, { status: 500 });
    }

    const user = users.find((u) => u.email?.includes("admin") || u.email?.includes("contractscan"));
    if (!user) {
      return NextResponse.json({ error: "No admin user found. Run onboarding seed first." }, { status: 400 });
    }

    // Find workspace
    const { data: memberships, error: memberError } = await supabase
      .from("workspace_members")
      .select("workspace_id")
      .eq("user_id", user.id)
      .limit(1);

    if (memberError || !memberships?.length) {
      return NextResponse.json({ error: "No workspace found" }, { status: 400 });
    }

    const workspaceId = memberships[0].workspace_id;
    const pdfBuffer = generateTestPdf();
    const contractId = crypto.randomUUID();
    const filePath = `contracts/${contractId}/test-contract.pdf`;

    // Upload to Supabase Storage
    const { error: uploadError } = await supabase.storage
      .from("contracts")
      .upload(filePath, pdfBuffer, { contentType: "application/pdf", upsert: true });

    if (uploadError) {
      return NextResponse.json({ error: `Upload failed: ${uploadError.message}` }, { status: 500 });
    }

    // Create contract record
    await db.insert(contracts).values({
      id: contractId,
      workspaceId,
      uploadedBy: user.id,
      fileName: "采购合同-测试样本.pdf",
      filePath,
      fileSize: pdfBuffer.length,
      fileType: "pdf",
      status: "pending",
      highRiskCount: 0,
      mediumRiskCount: 0,
      lowRiskCount: 0,
    });

    // Run analysis pipeline asynchronously
    runAnalysisPipeline(contractId).catch((err) => {
      console.error("Analysis pipeline failed:", err);
    });

    return NextResponse.json({
      success: true,
      contractId,
      url: `/contracts/${contractId}`,
      message: "测试合同已创建，正在分析中。请打开链接查看标注视图。",
    });
  } catch (err) {
    return NextResponse.json({
      error: err instanceof Error ? err.message : "Unknown error",
    }, { status: 500 });
  }
}
