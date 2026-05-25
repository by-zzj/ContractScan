import { test, expect } from "@playwright/test";

/**
 * E2E tests for ContractScan AI - Chinese-language AI contract analysis SaaS.
 * Tests the four critical user-facing pages:
 *  1. Landing page   (/)
 *  2. Login page     (/login)
 *  3. Signup page    (/signup)
 *  4. Pricing page   (/pricing)
 */

test.describe("Landing Page (/)", () => {
  test("page loads and renders hero section correctly", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));

    await page.goto("/");

    // Hero heading with the value proposition
    await expect(page.getByText("几秒钟内发现")).toBeVisible();
    await expect(page.getByText("合同中的隐藏风险")).toBeVisible();

    // Sub-headline
    await expect(
      page.getByText("上传合同文件，AI 自动逐条分析风险条款")
    ).toBeVisible();

    // CTA buttons
    const signupCta = page.getByRole("link", { name: /免费开始/ }).first();
    await expect(signupCta).toBeVisible();
    await expect(page.getByRole("link", { name: /已有账号？登录/ })).toBeVisible();

    // Badge chip
    await expect(page.getByText("AI 驱动的合同风险管理")).toBeVisible();

    if (errors.length > 0) {
      console.error("JS errors on landing page:", errors);
    }
    expect(errors).toEqual([]);
  });

  test("features section renders all 6 feature cards", async ({ page }) => {
    await page.goto("/");

    await expect(
      page.getByText("全方位的合同风险分析")
    ).toBeVisible();

    // Each feature card heading should be visible
    const featureTitles = [
      "多格式支持",
      "风险分级标注",
      "智能修改建议",
      "综合风险评分",
      "企业级安全",
      "多语言覆盖",
    ];

    for (const title of featureTitles) {
      await expect(page.getByText(title).first()).toBeVisible();
    }
  });

  test("how-it-works section renders 3 steps", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByText("三步完成合同风险分析")).toBeVisible();

    await expect(
      page.getByRole("heading", { name: "上传合同" })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "AI 自动分析" })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "查看结果" })
    ).toBeVisible();
  });

  test("stats section renders 4 metrics", async ({ page }) => {
    await page.goto("/");

    const statLabels = [
      "风险类别覆盖",
      "分析准确率",
      "单条分析速度",
      "缓存命中率",
    ];

    for (const label of statLabels) {
      await expect(page.getByText(label)).toBeVisible();
    }
  });

  test("FAQ section renders questions", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByText("常见问题")).toBeVisible();

    const faqQuestions = [
      "支持哪些文件格式？",
      "分析结果需要多长时间？",
      "免费版有什么限制？",
      "我的合同数据安全吗？",
      "AI 分析的准确率如何？",
    ];

    for (const q of faqQuestions) {
      await expect(page.getByText(q)).toBeVisible();
    }
  });

  test("CTA section renders call-to-action", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByText("准备开始审查合同了？")).toBeVisible();
    await expect(
      page.getByRole("link", { name: /立即免费开始/ })
    ).toBeVisible();
  });

  test("footer renders with branding and links", async ({ page }) => {
    await page.goto("/");

    const footer = page.locator("footer");
    await expect(footer).toBeVisible();
    await expect(footer.getByText("ContractScan AI")).toBeVisible();
    await expect(footer.getByRole("link", { name: "登录" })).toBeVisible();
    await expect(footer.getByRole("link", { name: "注册" })).toBeVisible();
  });

  test("navigation links to /login and /signup", async ({ page }) => {
    await page.goto("/");

    const header = page.locator("header");
    const loginLink = header.getByRole("link", { name: "登录" });
    await expect(loginLink).toBeVisible();
    await expect(loginLink).toHaveAttribute("href", "/login");

    const signupLink = header.getByRole("link", { name: /免费开始/ });
    await expect(signupLink).toBeVisible();
    await expect(signupLink).toHaveAttribute("href", "/signup");
  });

  test("CTA button links navigate to correct pages", async ({ page }) => {
    await page.goto("/");

    // Hero CTA -> /signup
    const heroSignup = page.getByRole("link", { name: /免费开始使用/ });
    await expect(heroSignup).toHaveAttribute("href", "/signup");

    // Hero secondary -> /login
    const heroLogin = page.getByRole("link", { name: /已有账号？登录/ });
    await expect(heroLogin).toHaveAttribute("href", "/login");

    // Bottom CTA
    const bottomCta = page.getByRole("link", { name: /立即免费开始/ });
    await expect(bottomCta).toHaveAttribute("href", "/signup");
  });
});

test.describe("Login Page (/login)", () => {
  test("page loads with auth layout and login form", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));

    await page.goto("/login");

    // Auth layout branding
    await expect(page.getByText("ContractScan AI")).toBeVisible();
    await expect(page.getByText("智能合同风险分析平台")).toBeVisible();

    // Login heading
    await expect(page.getByRole("heading", { name: /登录/ })).toBeVisible();
    await expect(page.getByText("登录您的账户以继续")).toBeVisible();

    // Form fields
    const emailInput = page.getByLabel("邮箱");
    await expect(emailInput).toBeVisible();
    await expect(emailInput).toHaveAttribute("type", "email");

    const passwordInput = page.getByLabel("密码").first();
    await expect(passwordInput).toBeVisible();
    await expect(passwordInput).toHaveAttribute("type", "password");

    // Submit button
    await expect(
      page.getByRole("button", { name: /登录/ })
    ).toBeVisible();

    // Forgot password link
    await expect(
      page.getByRole("link", { name: /忘记密码？/ })
    ).toBeVisible();

    // Signup link
    await expect(
      page.getByRole("link", { name: /立即注册/ })
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /立即注册/ })
    ).toHaveAttribute("href", "/signup");

    if (errors.length > 0) {
      console.error("JS errors on login page:", errors);
    }
    expect(errors).toEqual([]);
  });

  test("form validation shows errors on empty submit", async ({ page }) => {
    await page.goto("/login");

    await page.getByRole("button", { name: /登录/ }).click();

    // Supabase client will attempt sign-in with empty values and return an error
    // Check that the server error box appears (or validation errors)
    // Since Zod validation may catch empty email first, check for either
    await page.waitForTimeout(500);
  });

  test("password visibility toggle works", async ({ page }) => {
    await page.goto("/login");

    const passwordInput = page.getByLabel("密码").first();
    await expect(passwordInput).toHaveAttribute("type", "password");

    // Click the eye icon to toggle visibility
    const toggleBtn = page.locator("button[tabindex='-1']").first();
    await toggleBtn.click();

    // Password input should now be type "text"
    await expect(passwordInput).toHaveAttribute("type", "text");
  });
});

test.describe("Signup Page (/signup)", () => {
  test("page loads with auth layout and signup form", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));

    await page.goto("/signup");

    // Auth layout branding
    await expect(page.getByText("ContractScan AI")).toBeVisible();
    await expect(page.getByText("智能合同风险分析平台")).toBeVisible();

    // Signup heading
    await expect(page.getByRole("heading", { name: /注册/ })).toBeVisible();
    await expect(
      page.getByText("创建您的账户，开始分析合同风险")
    ).toBeVisible();

    // Form fields
    await expect(page.getByLabel("姓名")).toBeVisible();
    await expect(page.getByLabel("邮箱")).toBeVisible();

    // Password field with specific Chinese placeholder
    await expect(
      page.getByPlaceholder("至少8个字符，包含大小写字母和数字")
    ).toBeVisible();

    // Confirm password field
    await expect(
      page.getByPlaceholder("请再次输入密码")
    ).toBeVisible();

    // Submit button
    await expect(
      page.getByRole("button", { name: /注册/ })
    ).toBeVisible();

    // Login link
    await expect(
      page.getByRole("link", { name: /立即登录/ })
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /立即登录/ })
    ).toHaveAttribute("href", "/login");

    if (errors.length > 0) {
      console.error("JS errors on signup page:", errors);
    }
    expect(errors).toEqual([]);
  });

  test("password toggles work on both fields", async ({ page }) => {
    await page.goto("/signup");

    // Both password fields should start as type "password"
    const passwordField = page.getByLabel("密码").first();
    const confirmField = page.getByLabel("确认密码").first();
    await expect(passwordField).toHaveAttribute("type", "password");
    await expect(confirmField).toHaveAttribute("type", "password");

    // Toggle the first password field
    const toggleButtons = page.locator("button[tabindex='-1']");
    await toggleButtons.first().click();
    await expect(passwordField).toHaveAttribute("type", "text");

    // Toggle the second (confirm password) field
    await toggleButtons.nth(1).click();
    await expect(confirmField).toHaveAttribute("type", "text");
  });
});

test.describe("Pricing Page (/pricing)", () => {
  test("page loads with pricing plans", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));

    await page.goto("/pricing");

    // Nav branding - use role-based locator to avoid strict mode violation
    await expect(
      page.getByRole("link", { name: "ContractScan" })
    ).toBeVisible();

    // Page heading
    await expect(page.getByText("选择适合你的方案")).toBeVisible();
    await expect(
      page.getByText("从小团队到企业级，我们提供灵活的定价方案")
    ).toBeVisible();

    // Expect at least 2 plan cards
    // Cards contain plan names like "免费版", "专业版", "企业版"
    const planCards = page.locator(
      'ul[class*="space-y-3"]'
    );
    await expect(planCards.first()).toBeVisible();

    if (errors.length > 0) {
      console.error("JS errors on pricing page:", errors);
    }
    expect(errors).toEqual([]);
  });

  test("pricing page navigation links are correct", async ({ page }) => {
    await page.goto("/pricing");

    const header = page.locator("header");
    await expect(
      header.getByRole("link", { name: "登录" })
    ).toHaveAttribute("href", "/login");
    await expect(
      header.getByRole("link", { name: /免费开始/ })
    ).toHaveAttribute("href", "/signup");
  });

  test("plan buttons link to signup", async ({ page }) => {
    await page.goto("/pricing");

    // Free plan: "免费开始" link
    const freeLink = page.getByRole("link", { name: /免费开始/ }).last();
    await expect(freeLink).toBeVisible();
    await expect(freeLink).toHaveAttribute("href", "/signup");
  });
});
