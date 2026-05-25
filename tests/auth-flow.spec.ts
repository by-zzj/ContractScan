import { test, expect } from "@playwright/test";

test.describe("Authenticated Contract Annotation Flow", () => {
  test("login, navigate to contract detail, verify annotation components", async ({ page }) => {
    // Step 1: Navigate to login page
    await page.goto("http://localhost:3000/login");
    await page.waitForLoadState("domcontentloaded");

    // Step 2: Fill in login form
    await page.fill('input[type="email"]', "admin@contractscan.ai");
    await page.fill('input[type="password"]', "Test123456!");
    await page.click('button[type="submit"]');

    // Step 3: Wait for redirect to dashboard
    await page.waitForURL("**/dashboard", { timeout: 15000 });
    console.log("Logged in, redirected to:", page.url());
    expect(page.url()).toContain("/dashboard");

    // Step 4: Seed sample contracts via API
    const seedResult = await page.evaluate(async () => {
      const r = await fetch("/api/dev/seed-samples");
      return await r.json();
    });
    console.log("Seed result:", JSON.stringify(seedResult, null, 2));
    expect(seedResult?.contracts?.length).toBeGreaterThan(0);

    // Step 5: Navigate to the first seeded contract detail page
    const contractUrl = seedResult.contracts[0].url;
    await page.goto(`http://localhost:3000${contractUrl}`, { timeout: 30000 });
    // Wait for key content to appear instead of networkidle
    await page.waitForSelector("text=条款分析结果", { timeout: 15000 });
    await page.waitForTimeout(1500);

    // Take a full-page screenshot
    await page.screenshot({ path: "test-results/contract-detail-annotated.png", fullPage: true });
    console.log("Page title:", await page.title());

    // --- Verify all annotation components ---

    // 1. Risk score section
    const riskScore = page.locator("text=综合风险评分");
    const scoreVisible = await riskScore.isVisible();
    console.log("Risk score section visible:", scoreVisible);
    expect(scoreVisible).toBe(true);

    // 2. Risk distribution counts
    const highRiskLabel = page.locator("text=高风险").first();
    console.log("High risk visible:", await highRiskLabel.isVisible());

    // 3. RiskOverviewPanel
    const overview = page.locator("text=合同风险概览");
    console.log("Risk overview panel visible:", await overview.isVisible());

    // 4. BatchConsistencyPanel
    const consistency = page.locator("text=批量一致性检查");
    console.log("Consistency panel visible:", await consistency.isVisible());

    // 5. Clause cards with data-clause-id wrappers
    const clauseCount = await page.locator("[data-clause-id]").count();
    console.log("Clause cards rendered:", clauseCount);
    expect(clauseCount).toBeGreaterThan(0);

    // 6. Risk-level badges
    const riskBadges = page.locator("[data-clause-id] >> text=/高风险|中风险|低风险/");
    const badgeCount = await riskBadges.count();
    console.log("Risk badges on clause cards:", badgeCount);
    expect(badgeCount).toBeGreaterThan(0);

    // 7. Click the expand chevron button on the first clause card
    const expandBtn = page.locator("[data-clause-id] button.shrink-0").first();
    // Debug: check if button was found
    const btnCount = await page.locator("[data-clause-id] button.shrink-0").count();
    console.log("Found expand buttons:", btnCount);
    if (btnCount > 0) {
      await expandBtn.click();
      await page.waitForTimeout(800);
    }

    // Check expanded content using page.evaluate to scroll and check
    const hasExpandedContent = await page.evaluate(() => {
      const cards = document.querySelectorAll("[data-clause-id]");
      if (cards.length === 0) return false;
      const first = cards[0] as HTMLElement;
      return first.textContent?.includes("风险分析") || first.textContent?.includes("修改建议") || false;
    });
    console.log("Expanded annotation detail visible:", hasExpandedContent);

    // Take another screenshot after expanding
    await page.screenshot({ path: "test-results/contract-detail-expanded.png", fullPage: true });

    // 8. Wait for PDF signed URL to load, then check for PDF annotation tab
    // PDF URL fetch is async — the tab only shows after the URL resolves
    await page.waitForTimeout(2000);
    const pdfTab = page.locator('button:has-text("PDF 标注视图")');
    const pdfTabVisible = await pdfTab.isVisible({ timeout: 5000 }).catch(() => false);
    console.log("PDF annotation tab visible:", pdfTabVisible);

    if (pdfTabVisible) {
      await pdfTab.click();
      await page.waitForTimeout(2000);

      // Take PDF view screenshot
      await page.screenshot({ path: "test-results/contract-pdf-annotated.png", fullPage: true });
      console.log("PDF annotation tab screenshot taken");
    }

    // 9. Switch back to list view
    const listTab = page.locator('button:has-text("列表视图")');
    if (await listTab.isVisible().catch(() => false)) {
      await listTab.click();
      await page.waitForTimeout(500);
      console.log("Switched back to list view");
    }

    console.log("=== E2E annotation flow completed successfully ===");
  });
});
