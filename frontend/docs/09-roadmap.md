# 开发路线图

> 12 周可执行路线图, 基于 1 人全职 (solo developer), 460 小时

## 总览

| Phase | 周期 | 工时 | 里程碑 | 可演示内容 |
|-------|------|------|--------|-----------|
| Phase 0: Foundation | Week 1-2 | 80h | 项目骨架 + Auth | 登录/注册可用的空 Dashboard |
| Phase 1: Core MVP | Week 3-5 | 120h | 上传→分析→查看 闭环 | 上传合同 → 查看风险分析结果 |
| Phase 2: MVP Polish | Week 6-7 | 80h | 完整可发布 MVP | 所有核心页面、错误处理、加载状态 |
| Phase 3: Beta | Week 8-10 | 100h | 付费 + 封闭 Beta | Stripe 支付 + 3-5 个 Beta 用户 |
| Phase 4: Production | Week 11-12 | 80h | 正式上线 | 生产部署、监控、文档 |

---

## Phase 0: Foundation (Week 1-2, 80h)

### Week 1: 项目初始化与基础设施 (40h)

| 天 | 任务 | 工时 | 产出 |
|----|------|------|------|
| 1 | create-next-app 脚手架, 安装所有依赖 | 4h | package.json, tsconfig, tailwind, next.config |
| 1 | shadcn/ui 初始化, 导入基础组件 | 4h | components/ui/*, components.json |
| 2 | Supabase 项目创建, 本地 CLI 配置 | 4h | .env.local, supabase/config.toml |
| 2 | Drizzle ORM 配置 + Schema 定义 | 4h | drizzle.config.ts, src/lib/db/schema.ts |
| 3 | 数据库迁移生成 + 应用 | 4h | drizzle/migrations/*.sql |
| 3 | Supabase 客户端封装 (browser/server/admin) | 4h | src/lib/supabase/*.ts |
| 4 | 中间件骨架 (Auth Guard) | 4h | src/middleware.ts |
| 4 | 基础布局组件 (Sidebar, Header, DashboardShell) | 4h | src/components/layout/*.tsx |
| 5 | i18n 框架搭建 (next-intl) | 4h | src/lib/i18n/*, zh.json, en.json |
| 5 | ESLint + Prettier + Vitest 配置 | 4h | 配置文件 + 第一个测试用例 |

### Week 2: 认证系统 (40h)

| 天 | 任务 | 工时 | 产出 |
|----|------|------|------|
| 1 | 注册页面 + 表单 (SignupForm) | 6h | app/(auth)/signup/page.tsx |
| 1 | 注册 API (POST /api/auth/register) | 2h | app/api/auth/register/route.ts |
| 2 | 登录页面 + 表单 (LoginForm) | 6h | app/(auth)/login/page.tsx |
| 2 | 登录 API (POST /api/auth/login) | 2h | app/api/auth/login/route.ts |
| 3 | 登出 + Token 刷新 API | 4h | logout/refresh routes |
| 3 | 忘记密码 + 重置密码流程 | 4h | forgot-password, reset-password pages |
| 4 | OAuth 集成 (Google, GitHub) | 4h | app/api/auth/callback/route.ts |
| 4 | Auth 中间件完善 (路由保护) | 4h | middleware.ts 扩展 |
| 5 | Auth E2E 测试 | 4h | e2e/auth.spec.ts |
| 5 | Landing Page 静态框架 | 4h | app/page.tsx |

**Checkpoint:** 用户可以注册、登录、登出。Dashboard 显示空状态。

---

## Phase 1: Core MVP (Week 3-5, 120h)

### Week 3: 文件上传 + 文档解析 (40h)

| 天 | 任务 | 工时 | 产出 |
|----|------|------|------|
| 1 | FileDropZone 组件 | 6h | src/components/shared/file-drop-zone.tsx |
| 1 | 上传 API (POST /api/upload) | 2h | app/api/upload/route.ts |
| 2 | 文件验证管道 (4 Layer) | 4h | src/lib/document/validator.ts |
| 2 | Magic Bytes 验证实现 | 4h | validator.ts 扩展 |
| 3 | PDF 文本提取 (pdf-parse) | 6h | src/lib/document/parser.ts |
| 3 | DOCX 文本提取 (mammoth) | 2h | parser.ts 扩展 |
| 4 | 扫描件检测 + Tesseract OCR 降级 | 6h | src/lib/document/ocr.ts |
| 4 | 文件去重 (SHA-256) | 2h | parser.ts 哈希逻辑 |
| 5 | 上传页面完整实现 | 4h | app/(dashboard)/upload/page.tsx |
| 5 | 上传进度 + 错误状态 | 4h | use-upload.ts hook |

### Week 4: AI 分析引擎 (40h)

| 天 | 任务 | 工时 | 产出 |
|----|------|------|------|
| 1 | AI 服务类型定义 | 2h | src/lib/ai/types.ts |
| 1 | DeepSeek API 客户端 | 6h | src/lib/ai/deepseek.ts |
| 2 | Claude API 客户端 | 4h | src/lib/ai/claude.ts |
| 2 | 断路器 + 降级逻辑 | 4h | src/lib/ai/fallback.ts |
| 3 | 分析提示词模板 (中/英) | 4h | src/lib/ai/prompts.ts |
| 3 | AI 响应 JSON 解析器 | 4h | src/lib/ai/parser.ts |
| 4 | 条款分块算法 (Regex + AI) | 6h | src/lib/document/chunker.ts |
| 4 | 分块单元测试 | 2h | chunker.test.ts |
| 5 | 分析编排服务 | 6h | src/services/analysis-service.ts |
| 5 | 风险评分聚合逻辑 | 2h | analysis-service.ts 扩展 |

### Week 5: 合同详情 + 分析展示 (40h)

| 天 | 任务 | 工时 | 产出 |
|----|------|------|------|
| 1 | Contracts API (CRUD) | 6h | app/api/contracts/*.ts |
| 1 | Analysis API (GET + polling) | 2h | app/api/contracts/[id]/analysis/ |
| 2 | 合同列表页 (ContractListPage) | 8h | app/(dashboard)/contracts/page.tsx |
| 3 | 合同列表组件 (Table + FilterBar) | 6h | src/components/contracts/*.tsx |
| 3 | 合同列表 API 集成 + TanStack Query | 2h | use-contracts.ts |
| 4 | 合同详情页框架 | 6h | app/(dashboard)/contracts/[id]/page.tsx |
| 4 | ContractViewer (PDF 渲染) | 4h | src/components/contracts/contract-viewer.tsx |
| 5 | 风险标注覆盖层 | 4h | src/components/contracts/contract-annotations.tsx |
| 5 | ClauseDetailPanel (侧边面板) | 4h | src/components/contracts/clause-detail-panel.tsx |

**Checkpoint:** 核心闭环完成 — 上传合同 → 等待分析 → 查看风险标注结果。

---

## Phase 2: MVP Polish (Week 6-7, 80h)

### Week 6: UI 完善 + 状态覆盖 (40h)

| 天 | 任务 | 工时 | 产出 |
|----|------|------|------|
| 1 | 加载骨架屏 (Skeleton) | 4h | src/components/shared/loading-skeleton.tsx |
| 1 | 空状态组件 | 2h | src/components/shared/empty-state.tsx |
| 1 | 错误状态组件 | 2h | src/components/shared/error-state.tsx |
| 2 | 所有页面添加 Loading/Empty/Error 状态 | 8h | 全局状态覆盖 |
| 3 | 分析进度展示 (实时轮询 + 进度条) | 6h | src/components/contracts/analysis-progress.tsx |
| 3 | Toast 通知系统 | 2h | 上传成功/失败/分析完成 通知 |
| 4 | 响应式适配 (Mobile + Tablet) | 8h | 所有页面的响应式样式 |
| 5 | 键盘快捷键 (J/K 导航等) | 4h | 快捷键注册 + 提示 |
| 5 | 无障碍检查 (ARIA, 焦点管理) | 4h | 可访问性修复 |

### Week 7: 多语言 + 设置 (40h)

| 天 | 任务 | 工时 | 产出 |
|----|------|------|------|
| 1 | 中文翻译文件补全 (zh.json) | 6h | 所有页面文案 |
| 1 | 英文翻译文件补全 (en.json) | 6h | 所有页面文案 |
| 2 | 语言切换器 (LanguageSwitcher) | 2h | src/components/shared/language-switcher.tsx |
| 2 | 日期/数字本地化 (Intl) | 2h | 合同日期、风险分数等格式化 |
| 3 | 设置页面 (Profile) | 6h | app/(dashboard)/settings/page.tsx |
| 3 | 组织设置 (Enterprise 预留) | 2h | 设置页面扩展 |
| 4 | Landing Page 完整实现 | 8h | Hero, Features, How it works, Pricing teaser, FAQ |
| 5 | 404 页面 | 2h | app/not-found.tsx |
| 5 | 全局 UI 打磨 (动画, 过渡, 微交互) | 6h | 组件级动画 |

**Checkpoint:** MVP 可公开发布 — 中英文、响应式、完整状态覆盖。

---

## Phase 3: Beta (Week 8-10, 100h)

### Week 8: Stripe 支付集成 (40h)

| 天 | 任务 | 工时 | 产出 |
|----|------|------|------|
| 1 | Stripe SDK 封装 + Plans 定义 | 4h | src/lib/stripe/*.ts |
| 1 | Stripe Webhook 处理 | 6h | app/api/webhooks/stripe/route.ts |
| 2 | Checkout Session 创建 API | 4h | app/api/billing/checkout/route.ts |
| 2 | Customer Portal API | 2h | app/api/billing/portal/route.ts |
| 3 | 定价页面 (PricingTable) | 6h | app/pricing/page.tsx |
| 3 | 订阅状态卡片 (SubscriptionCard) | 4h | src/components/billing/*.tsx |
| 4 | 账单管理页面 | 6h | app/(dashboard)/settings/billing/page.tsx |
| 4 | 升级 CTA 组件 (UpgradeCTA) | 2h | 免费用户触发升级入口 |
| 5 | Stripe 集成测试 (Test Mode) | 4h | 端到端支付流程测试 |
| 5 | Webhook 签名验证 + 幂等处理 | 2h | 防重复事件处理 |

### Week 9: 订阅控制 + 用量追踪 (30h)

| 天 | 任务 | 工时 | 产出 |
|----|------|------|------|
| 1 | 月度配额系统 | 6h | Free 3次/月 限制 |
| 1 | 用量追踪 API | 2h | app/api/usage/route.ts |
| 2 | 中间件 Tier 检查 | 4h | middleware.ts 扩展 |
| 2 | Free Tier 限制提示 | 2h | 上传/分析时的配额提示 |
| 3 | 分析队列优先级 (Tier-based) | 6h | Free/Pro/Enterprise 队列 |
| 3 | AI 成本追踪 (per-analysis) | 2h | usage_records 表写入 |
| 4 | 使用量仪表盘 (Usage Dashboard) | 4h | 用量页面 |
| 4 | 邮件通知 (Resend 集成) | 4h | 注册确认、分析完成、支付成功 |

### Week 10: 风险报告 + 封闭 Beta (30h)

| 天 | 任务 | 工时 | 产出 |
|----|------|------|------|
| 1 | PDF 报告生成 (@react-pdf/renderer) | 8h | src/services/report-service.ts |
| 1 | 报告下载 API | 2h | app/api/contracts/[id]/report/route.ts |
| 2 | 报告预览页面 | 6h | app/(dashboard)/contracts/[id]/report/page.tsx |
| 2 | 报告模板 (封面 + 摘要 + 详情 + 附录) | 4h | react-pdf 组件 |
| 3 | 条款批注/标注功能 | 6h | PATCH clause annotations API + UI |
| 4 | 封闭 Beta 邀请系统 | 4h | 邀请码生成 + 验证 |
| 4 | Beta 用户反馈收集 | 2h | 反馈表单 |
| 5 | Bug 修复 + Beta 迭代 | 8h | 根据反馈快速修复 |

**Checkpoint:** 3-5 个 Beta 用户开始使用。付费流程可走通。

---

## Phase 4: Production (Week 11-12, 80h)

### Week 11: 性能优化 + 安全加固 (40h)

| 天 | 任务 | 工时 | 产出 |
|----|------|------|------|
| 1 | Lighthouse 审计 + 修复 | 6h | LCP < 2.5s, CLS < 0.1 |
| 1 | Bundle 分析 + Code Splitting | 2h | 动态 import 重型库 |
| 2 | 图片优化 (WebP, lazy loading) | 4h | 响应式图片 |
| 2 | 字体加载优化 (font-display: swap) | 2h | 子集化中文字体 |
| 3 | CSP 头配置 | 2h | next.config.js headers() |
| 3 | 安全扫描 (OWASP Top 10) | 4h | security-reviewer Agent |
| 3 | RLS 策略全量测试 | 2h | 集成测试覆盖所有 RLS 表 |
| 4 | 速率限制上线 (Upstash Redis) | 4h | 所有 API 端点限流 |
| 4 | API Key 轮换 + 密钥审计 | 2h | 90 天轮换策略 |
| 5 | E2E 测试套件 | 8h | 关键用户流程全覆盖 |
| 5 | 单元测试覆盖率提升到 80%+ | 2h | 补充测试 |

### Week 12: 部署 + 上线 (40h)

| 天 | 任务 | 工时 | 产出 |
|----|------|------|------|
| 1 | Vercel 生产部署配置 | 4h | vercel.json, 环境变量 |
| 1 | Supabase 生产项目创建 | 2h | 独立 Production 项目 |
| 2 | CI/CD Pipeline (GitHub Actions) | 6h | lint → test → deploy |
| 2 | 预览部署 (Preview Deploy) | 2h | 每个 PR 自动部署 |
| 3 | 监控集成 (Sentry + Better Stack) | 4h | 错误追踪 + Uptime |
| 3 | 日志系统 (Logtail) | 2h | 结构化日志 + 脱敏 |
| 4 | 备份策略配置 | 2h | PITR + 每日备份 |
| 4 | 数据库迁移 (生产) | 2h | drizzle-kit migrate (production) |
| 5 | 上线检查清单 | 4h | 安全检查、性能检查、功能检查 |
| 5 | DNS + 域名配置 | 2h | contractscan.ai |
| 5 | 上线后 48h 监控 | 8h | 实时问题响应 |
| 5 | 文档补全 (README, 运维手册) | 2h | 项目文档 |

**Checkpoint:** 正式上线, 可对外提供服务。

---

## 风险与缓解

| 风险 | 概率 | 影响 | 缓解措施 |
|------|------|------|---------|
| AI API 不稳定 | 中 | 高 | Claude 降级 + 断路器 + 结果缓存 |
| 中文 PDF 解析质量差 | 高 | 中 | OCR 降级 + 用户反馈改进解析器 |
| Supabase 限制 (RLS 性能) | 低 | 中 | 索引优化 + 查询性能预算 |
| 开发进度延迟 | 中 | 中 | 功能裁剪优先级 (见下方) |
| 免费用户成本过高 | 低 | 中 | 缓存命中率 60%+ + 每月硬限制 |
| Stripe 集成复杂度 | 中 | 低 | Test Mode 充分测试 + Webhook 幂等 |

## 功能裁剪优先级 (如果时间不够)

**必须保留 (P0):**
- 上传 PDF/DOCX → AI 分析 → 风险标注展示
- Auth (注册/登录)
- 合同列表 + 详情页

**可延迟到 Beta (P1):**
- DOCX 支持 (先只做 PDF)
- 扫描件 OCR (先提示 "请上传文本型 PDF")
- 多语言 (先只做中文)
- 忘记密码流程

**可延迟到 Post-Launch (P2):**
- Enterprise 工作空间
- PDF 报告导出
- 成员管理
- 审计日志
- API 访问

## 技术债务追踪

| 债务 | 何时还 | 预计工时 |
|------|--------|---------|
| Tesseract.js 替换为云 OCR | Post-Launch Week 2 | 8h |
| BullMQ 替换为内存队列 | Phase 3 (用户 >100) | 16h |
| 读副本分离 (仪表盘查询) | Phase 3 (用户 >1000) | 8h |
| E2E 测试扩展 | 持续 | 每 Sprint 4h |
| 无障碍审计 | Phase 4 Week 11 | 8h |
