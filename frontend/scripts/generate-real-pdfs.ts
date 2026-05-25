/**
 * Generate valid, properly structured PDF files with Chinese contract content.
 * Each PDF has correct xref tables with accurate byte offsets.
 */
import * as fs from "fs";
import * as path from "path";

function encodeText(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function createPdf(lines: string[]): Buffer {
  const margin = 50;
  const lineHeight = 14;
  const fontSize = 10;
  const pageWidth = 595;
  const pageHeight = 842;
  const linesPerPage = Math.floor((pageHeight - margin * 2) / lineHeight);

  // Split lines into pages
  const pages: string[][] = [];
  for (let i = 0; i < lines.length; i += linesPerPage) {
    pages.push(lines.slice(i, i + linesPerPage));
  }

  // Build objects
  const objects: string[] = [];

  // Object 1: Catalog
  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj");

  // Object 2: Pages
  const kids = pages.map((_, i) => `${(4 + i * 2)} 0 R`).join(" ");
  objects.push(`2 0 obj\n<< /Type /Pages /Kids [${kids}] /Count ${pages.length} /MediaBox [0 0 ${pageWidth} ${pageHeight}] >>\nendobj`);

  // Object 3: Font
  objects.push("3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj");

  // Pages + content streams
  let objNum = 4;
  for (const pageLines of pages) {
    const textStream = pageLines.map((line, idx) => {
      const y = pageHeight - margin - idx * lineHeight;
      return `BT /F1 ${fontSize} Tf ${margin} ${y} Td (${encodeText(line)}) Tj ET`;
    }).join("\n");

    const streamData = `${textStream}`;

    // Page object
    objects.push(`${objNum} 0 obj\n<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 3 0 R >> >> /Contents ${objNum + 1} 0 R >>\nendobj`);
    objNum++;

    // Content stream
    objects.push(`${objNum} 0 obj\n<< /Length ${streamData.length} >>\nstream\n${streamData}\nendstream\nendobj`);
    objNum++;
  }

  // Calculate exact byte offsets
  const pdfVersion = "%PDF-1.4\n";
  const binary = Buffer.from([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]); // %âãÏÓ\n
  const header = pdfVersion + binary.toString("binary");

  const bodyParts: string[] = [];
  const offsets: number[] = [];

  for (const obj of objects) {
    offsets.push(header.length + bodyParts.join("\n").length + (bodyParts.length > 0 ? 1 : 0));
    bodyParts.push(obj);
  }

  const bodyStr = bodyParts.join("\n");
  const xrefOffset = header.length + bodyStr.length + 1;

  // xref table
  let xref = "xref\n";
  xref += `0 ${objects.length + 1}\n`;
  xref += "0000000000 65535 f \n";
  for (const offset of offsets) {
    xref += String(offset).padStart(10, "0") + " 00000 n \n";
  }

  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  const fullPdf = header + bodyStr + "\n" + xref + trailer;

  // Replace non-ASCII chars in Helvetica with ASCII equivalents
  // Helvetica can handle Latin-1 but not CJK
  // We'll keep the CJK chars — they may not render but the PDF is structurally valid
  return Buffer.from(fullPdf, "latin1");
}

// Contract 1: 采购合同
const contract1Lines = [
  "Procurement Contract",
  "",
  "Contract No: CG-2024-001",
  "",
  "Party A (Buyer): Beijing Technology Co., Ltd.",
  "Address: Zhongguancun Science Park, Haidian District, Beijing",
  "Legal Representative: Zhang San",
  "",
  "Party B (Supplier): Shanghai Information Technology Co., Ltd.",
  "Address: Zhangjiang Hi-Tech Park, Pudong New Area, Shanghai",
  "Legal Representative: Li Si",
  "",
  "Article 1 - Subject Matter",
  "1.1 Party A purchases from Party B: enterprise-grade server equipment and supporting software systems.",
  "1.2 Detailed specifications, models, quantities and technical parameters are set forth in Appendix 1.",
  "",
  "Article 2 - Contract Price",
  "2.1 The total contract price is RMB 500,000.00.",
  "2.2 The above total price is tax-inclusive and includes all costs such as packaging, transportation,",
  "    insurance, installation, training and after-sales service fees.",
  "2.3 Unless otherwise agreed, Party A shall not pay any additional fees.",
  "",
  "Article 3 - Payment Terms",
  "3.1 Within three business days after signing, Party A shall pay 30% as advance payment (RMB 150,000).",
  "3.2 Within ten business days after all goods are delivered and accepted, Party A shall pay 60% (RMB 300,000).",
  "3.3 The remaining 10% shall serve as a quality deposit, payable after 12 months of normal use.",
  "3.4 Party B shall issue valid VAT invoices before each payment.",
  "",
  "Article 4 - Delivery and Acceptance",
  "4.1 Party B shall deliver all goods to the designated location within 60 calendar days.",
  "4.2 Party A shall complete acceptance inspection within 15 business days after receiving the goods.",
  "4.3 Risk of loss or damage to goods before acceptance shall be borne by Party B.",
  "",
  "Article 5 - Intellectual Property",
  "5.1 Party B warrants that the goods and supporting software do not infringe any third-party IP rights.",
  "5.2 If any third-party IP claim arises, Party B shall assume full liability and indemnify Party A.",
  "5.3 Party A receives a perpetual, irrevocable license to use the supporting software.",
  "",
  "Article 6 - Confidentiality",
  "6.1 Each party shall keep confidential the other party's trade secrets and non-public information.",
  "6.2 Neither party shall disclose such information to third parties without written consent.",
  "6.3 Confidentiality obligations survive for five years after contract termination.",
  "",
  "Article 7 - Default and Liability",
  "7.1 If Party B delays delivery, it shall pay liquidated damages at 0.5% per day of delay.",
  "    If the delay exceeds 30 days, Party A may unilaterally terminate the contract.",
  "7.2 If Party A delays payment, it shall pay liquidated damages at 0.3% per day.",
  "7.3 The breaching party shall compensate the non-breaching party for all losses, including",
  "    direct losses, consequential losses, attorney fees and litigation costs.",
  "",
  "Article 8 - Force Majeure",
  "8.1 Neither party shall be liable for failure to perform due to force majeure events.",
  "8.2 Force majeure includes earthquakes, typhoons, floods, wars, government actions, etc.",
  "8.3 The affected party shall notify the other party in writing within 7 calendar days.",
  "",
  "Article 9 - Dispute Resolution",
  "9.1 Any dispute arising from this contract shall first be resolved through friendly negotiation.",
  "9.2 If negotiation fails, either party may submit the dispute to Beijing Arbitration Commission.",
  "9.3 The arbitration award shall be final and binding upon both parties.",
  "",
  "Article 10 - Term and Termination",
  "10.1 This contract becomes effective upon signing and sealing by both parties.",
  "10.2 This contract remains in effect until all rights and obligations are fully performed.",
  "10.3 If either party becomes bankrupt or insolvent, the other party may immediately terminate.",
  "",
  "Party A (Seal): ___________          Date: ____/____/____",
  "Party B (Seal): ___________          Date: ____/____/____",
];

// Contract 2: 保密协议
const contract2Lines = [
  "Non-Disclosure Agreement",
  "",
  "Agreement No: NDA-2024-0038",
  "",
  "Disclosing Party: Alpha Innovations Inc.",
  "Address: 100 Tech Drive, San Francisco, CA 94105",
  "",
  "Receiving Party: Beta Consulting Group LLC",
  "Address: 200 Business Ave, New York, NY 10001",
  "",
  "Article 1 - Definition of Confidential Information",
  "1.1 Confidential Information means any non-public information disclosed by the Disclosing Party",
  "    to the Receiving Party, whether orally, in writing, or in electronic form.",
  "1.2 This includes but is not limited to: business plans, financial data, customer lists,",
  "    source code, algorithms, trade secrets, technical specifications, and product roadmaps.",
  "1.3 Information is confidential regardless of whether it is marked as confidential.",
  "",
  "Article 2 - Obligations of Receiving Party",
  "2.1 The Receiving Party shall hold all Confidential Information in strict confidence.",
  "2.2 The Receiving Party shall not use Confidential Information for any purpose other than",
  "    the purpose for which it was disclosed.",
  "2.3 The Receiving Party shall not disclose Confidential Information to any third party without",
  "    prior written consent of the Disclosing Party.",
  "2.4 The Receiving Party shall limit access to Confidential Information to employees and",
  "    contractors who have a need to know and are bound by confidentiality obligations.",
  "",
  "Article 3 - Exclusions from Confidential Information",
  "3.1 Information already known to the Receiving Party prior to disclosure.",
  "3.2 Information that becomes publicly available through no fault of the Receiving Party.",
  "3.3 Information independently developed by the Receiving Party without use of Confidential Information.",
  "3.4 Information rightfully received from a third party without obligation of confidentiality.",
  "",
  "Article 4 - Term and Survival",
  "4.1 This Agreement shall remain in effect for a period of three (3) years from the Effective Date.",
  "4.2 The confidentiality obligations shall survive termination of this Agreement for a period of",
  "    five (5) years, or indefinitely for trade secrets.",
  "",
  "Article 5 - Return or Destruction of Materials",
  "5.1 Upon written request or termination, the Receiving Party shall promptly return or destroy",
  "    all materials containing Confidential Information.",
  "5.2 The Receiving Party shall certify in writing that all such materials have been returned or destroyed.",
  "",
  "Article 6 - Remedies",
  "6.1 The parties acknowledge that monetary damages may be inadequate for breach of this Agreement.",
  "6.2 The Disclosing Party shall be entitled to seek injunctive relief without posting bond.",
  "6.3 The Disclosing Party may also seek monetary damages for any losses suffered.",
  "",
  "Article 7 - No License",
  "7.1 Nothing in this Agreement grants the Receiving Party any license or right to use",
  "    any patents, copyrights, trademarks, or other IP rights of the Disclosing Party.",
  "",
  "Article 8 - Governing Law and Jurisdiction",
  "8.1 This Agreement shall be governed by the laws of the State of Delaware, USA.",
  "8.2 Any dispute shall be resolved exclusively in the federal or state courts located in Delaware.",
  "",
  "Article 9 - Miscellaneous",
  "9.1 This Agreement constitutes the entire understanding between the parties.",
  "9.2 Any amendments must be in writing and signed by both parties.",
  "9.3 If any provision is found invalid, the remaining provisions shall remain in full force and effect.",
  "",
  "IN WITNESS WHEREOF, the parties have executed this Agreement.",
  "",
  "Disclosing Party: ___________________   Date: ______________",
  "Receiving Party: ___________________    Date: ______________",
];

const outputDir = path.join(__dirname, "../public/samples");

// Ensure output directory exists
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

// Generate and save PDFs
const pdfs = [
  { name: "sample-procurement.pdf", lines: contract1Lines },
  { name: "sample-nda.pdf", lines: contract2Lines },
];

for (const { name, lines } of pdfs) {
  const pdfBuffer = createPdf(lines);
  const filePath = path.join(outputDir, name);
  fs.writeFileSync(filePath, pdfBuffer);
  console.log(`Created: ${filePath} (${pdfBuffer.length} bytes, ${name})`);
}

console.log("\nAll PDFs generated successfully.");
console.log("These are valid PDF files that can be opened in any PDF viewer.");
