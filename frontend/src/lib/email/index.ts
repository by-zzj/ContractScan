import "server-only";

import { logger } from "@/lib/logger";

let _resend: { emails: { send: (params: unknown) => Promise<{ error: Error | null }> } } | null = null;

function getResend() {
  if (_resend) return _resend;

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    logger.warn("RESEND_API_KEY not set — email notifications disabled");
    return null;
  }

  // Dynamic import to avoid bundling when not configured
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Resend } = require("resend") as {
      Resend: new (apiKey: string) => {
        emails: { send: (params: unknown) => Promise<{ error: Error | null }> };
      };
    };
    _resend = new Resend(apiKey);
    return _resend;
  } catch {
    logger.error("Failed to initialize Resend — email notifications disabled");
    return null;
  }
}

interface SendEmailParams {
  to: string;
  subject: string;
  html: string;
}

export async function sendEmail({ to, subject, html }: SendEmailParams): Promise<boolean> {
  const resend = getResend();
  if (!resend) return false;

  try {
    const { error } = await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL || "ContractScan <noreply@contractscan.ai>",
      to: [to],
      subject,
      html,
    });

    if (error) {
      logger.error("Failed to send email", error);
      return false;
    }

    return true;
  } catch (err) {
    logger.error("Email send error", err);
    return false;
  }
}

export function buildAnalysisCompleteEmail(params: {
  contractName: string;
  highRiskCount: number;
  mediumRiskCount: number;
  lowRiskCount: number;
  contractUrl: string;
}): { subject: string; html: string } {
  const { contractName, highRiskCount, mediumRiskCount, lowRiskCount, contractUrl } = params;

  const riskSummary =
    [
      highRiskCount > 0 && `${highRiskCount} 个高风险`,
      mediumRiskCount > 0 && `${mediumRiskCount} 个中风险`,
      lowRiskCount > 0 && `${lowRiskCount} 个低风险`,
    ]
      .filter(Boolean)
      .join("、") || "无风险条款";

  const subject = `[ContractScan] 分析完成：${contractName}`;

  const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f8fafc; padding: 24px;">
  <div style="max-width: 480px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.08);">
    <div style="background: #2563eb; padding: 24px; text-align: center;">
      <h1 style="color: #ffffff; font-size: 18px; margin: 0;">ContractScan AI</h1>
    </div>
    <div style="padding: 24px;">
      <h2 style="font-size: 16px; color: #111827; margin: 0 0 8px;">合同分析完成</h2>
      <p style="font-size: 14px; color: #6b7280; margin: 0 0 16px;">
        <strong>${contractName}</strong> 的分析已完成。
      </p>

      <div style="background: #f9fafb; border-radius: 8px; padding: 16px; margin-bottom: 16px;">
        <p style="font-size: 13px; color: #374151; margin: 0 0 8px; font-weight: 600;">风险摘要</p>
        <p style="font-size: 14px; color: #111827; margin: 0;">${riskSummary}</p>
      </div>

      <a href="${contractUrl}" style="display: block; background: #2563eb; color: #ffffff; text-decoration: none; text-align: center; padding: 12px 16px; border-radius: 8px; font-size: 14px; font-weight: 500;">
        查看分析结果
      </a>

      <p style="font-size: 12px; color: #9ca3af; margin: 16px 0 0; text-align: center;">
        本邮件由 ContractScan AI 自动发送，仅供参考，不构成法律建议。
      </p>
    </div>
  </div>
</body>
</html>`.trim();

  return { subject, html };
}
