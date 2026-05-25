# 实现蓝图 — 文件结构、组件树、数据流、路由设计

> 由 code-architect Agent 设计

## 项目文件结构

```
AIProject/
├── package.json
├── tsconfig.json
├── next.config.mjs
├── tailwind.config.ts
├── postcss.config.mjs
├── drizzle.config.ts
├── components.json              # shadcn/ui 配置
├── vitest.config.ts
├── playwright.config.ts
├── .env.local.example
├── .env.local                   # gitignored
├── .gitignore
│
├── drizzle/
│   └── migrations/              # 自动生成的 SQL 迁移
│
├── docs/                        # 设计文档
│   ├── README.md
│   ├── 01-architecture.md
│   ├── 02-tech-stack.md
│   ├── 03-implementation-blueprint.md
│   ├── 04-database.md
│   ├── 05-api.md
│   ├── 06-business.md
│   ├── 07-ui-ux.md
│   ├── 08-deployment.md
│   ├── 09-security.md
│   └── 10-roadmap.md
│
└── src/
    ├── middleware.ts             # Next.js 中间件 (Auth Guard)
    │
    ├── app/
    │   ├── layout.tsx           # 根布局 (Providers, fonts)
    │   ├── page.tsx             # Landing Page
    │   ├── globals.css          # Tailwind + CSS 变量
    │   │
    │   ├── (auth)/              # Route Group: 认证页面
    │   │   ├── layout.tsx       # 居中卡片布局
    │   │   ├── login/page.tsx
    │   │   ├── signup/page.tsx
    │   │   ├── forgot-password/page.tsx
    │   │   └── reset-password/page.tsx
    │   │
    │   ├── (dashboard)/         # Route Group: 需认证页面
    │   │   ├── layout.tsx       # Sidebar + Header 布局
    │   │   ├── contracts/
    │   │   │   ├── page.tsx     # 合同列表
    │   │   │   └── [contractId]/
    │   │   │       └── page.tsx # 合同详情 + 风险标注视图
    │   │   ├── upload/
    │   │   │   └── page.tsx     # 上传页面
    │   │   ├── settings/
    │   │   │   ├── page.tsx     # 组织设置
    │   │   │   └── billing/
    │   │   │       └── page.tsx # 账单管理
    │   │   └── admin/
    │   │       ├── layout.tsx   # Admin 角色守卫
    │   │       └── users/
    │   │           └── page.tsx # 成员管理
    │   │
    │   └── api/
    │       ├── auth/callback/route.ts
    │       ├── contracts/
    │       │   ├── route.ts                    # GET (列表), POST (创建)
    │       │   └── [contractId]/
    │       │       ├── route.ts                # GET, DELETE
    │       │       └── analysis/
    │       │           ├── route.ts            # GET 分析结果
    │       │           └── clauses/[clauseId]/
    │       │               └── route.ts        # PATCH 标注
    │       ├── upload/route.ts
    │       ├── webhooks/stripe/route.ts
    │       └── billing/portal/route.ts
    │
    ├── components/
    │   ├── ui/                  # shadcn/ui 基础组件 (自动生成)
    │   │   ├── button.tsx, input.tsx, card.tsx, dialog.tsx
    │   │   ├── dropdown-menu.tsx, table.tsx, tabs.tsx
    │   │   ├── badge.tsx, progress.tsx, skeleton.tsx
    │   │   ├── toast.tsx, tooltip.tsx, separator.tsx
    │   │   ├── scroll-area.tsx, sheet.tsx, avatar.tsx
    │   │   ├── alert-dialog.tsx, command.tsx
    │   │   └── ...
    │   │
    │   ├── layout/
    │   │   ├── sidebar.tsx
    │   │   ├── header.tsx
    │   │   ├── dashboard-shell.tsx
    │   │   └── mobile-nav.tsx
    │   │
    │   ├── contracts/
    │   │   ├── contract-list.tsx
    │   │   ├── contract-card.tsx
    │   │   ├── contract-upload-form.tsx
    │   │   ├── contract-viewer.tsx        # PDF 渲染 + 标注层
    │   │   ├── contract-annotations.tsx   # 风险标注覆盖层
    │   │   ├── clause-detail-panel.tsx    # 条款详情侧边面板
    │   │   ├── risk-summary-card.tsx
    │   │   ├── risk-badge.tsx
    │   │   ├── analysis-progress.tsx
    │   │   └── contract-delete-dialog.tsx
    │   │
    │   ├── auth/
    │   │   ├── login-form.tsx
    │   │   ├── signup-form.tsx
    │   │   ├── forgot-password-form.tsx
    │   │   ├── reset-password-form.tsx
    │   │   └── auth-guard.tsx
    │   │
    │   ├── billing/
    │   │   ├── subscription-card.tsx
    │   │   ├── pricing-table.tsx
    │   │   └── upgrade-cta.tsx
    │   │
    │   └── shared/
    │       ├── empty-state.tsx
    │       ├── error-state.tsx
    │       ├── loading-skeleton.tsx
    │       ├── file-drop-zone.tsx
    │       ├── language-switcher.tsx
    │       └── theme-toggle.tsx
    │
    ├── lib/
    │   ├── supabase/
    │   │   ├── client.ts        # 浏览器客户端
    │   │   ├── server.ts        # 服务端客户端 (cookies)
    │   │   ├── middleware.ts    # Auth 中间件辅助
    │   │   └── admin.ts         # Service Role 客户端
    │   │
    │   ├── db/
    │   │   ├── index.ts         # Drizzle 实例
    │   │   ├── schema.ts        # 所有表定义
    │   │   ├── relations.ts     # Drizzle 关系定义
    │   │   └── migrate.ts       # 迁移执行脚本
    │   │
    │   ├── ai/
    │   │   ├── types.ts         # AI 服务接口
    │   │   ├── deepseek.ts      # DeepSeek API 客户端
    │   │   ├── claude.ts        # Claude API 客户端
    │   │   ├── fallback.ts      # 断路器 + 降级逻辑
    │   │   ├── prompts.ts       # 分析提示词模板 (中/英)
    │   │   └── parser.ts        # AI 响应 JSON 解析
    │   │
    │   ├── document/
    │   │   ├── parser.ts        # PDF/DOCX 文本提取
    │   │   ├── chunker.ts       # 文档分块算法
    │   │   └── validator.ts     # 文件类型/大小验证
    │   │
    │   ├── stripe/
    │   │   ├── client.ts        # Stripe SDK
    │   │   └── plans.ts         # 套餐定义
    │   │
    │   ├── i18n/
    │   │   ├── config.ts
    │   │   ├── zh.json
    │   │   └── en.json
    │   │
    │   ├── constants.ts
    │   ├── utils.ts
    │   └── errors.ts
    │
    ├── hooks/
    │   ├── use-auth.ts
    │   ├── use-contracts.ts
    │   ├── use-contract-analysis.ts
    │   ├── use-upload.ts
    │   ├── use-organization.ts
    │   ├── use-subscription.ts
    │   ├── use-i18n.ts
    │   └── use-polling.ts
    │
    ├── services/
    │   ├── contract-service.ts
    │   ├── analysis-service.ts
    │   └── subscription-service.ts
    │
    ├── types/
    │   ├── domain.ts
    │   ├── api.ts
    │   └── ai.ts
    │
    └── __tests__/
        ├── unit/
        │   ├── lib/ai/{fallback,parser}.test.ts
        │   ├── lib/document/{parser,chunker,validator}.test.ts
        │   └── services/{contract,analysis}-service.test.ts
        ├── integration/
        │   ├── api/{contracts,upload}.test.ts
        │   └── db/schema.test.ts
        └── e2e/
            ├── auth.spec.ts
            ├── upload-contract.spec.ts
            └── view-analysis.spec.ts
```

## 组件树

```
<RootLayout>
├── <Providers>                    // QueryClient, Theme, Auth, Toaster
│
├── PUBLIC ROUTES
│   └── <LandingPage />
│
├── AUTH ROUTES ((auth) layout)
│   └── <AuthLayout>              // 居中卡片，无侧边栏
│       ├── <LoginForm />         // Email + 密码 + OAuth 按钮
│       ├── <SignupForm />        // 姓名, Email, 密码, 组织名
│       ├── <ForgotPasswordForm />
│       └── <ResetPasswordForm />
│
└── DASHBOARD ROUTES ((dashboard) layout)
    └── <DashboardShell>          // 全高 flex 布局
        ├── <Sidebar>             // 固定左侧，可折叠
        │   ├── <SidebarLogo />
        │   ├── <SidebarNav />    // 合同, 上传, 设置
        │   ├── <SidebarOrgSwitcher />
        │   └── <SidebarFooter /> // 头像 + 登出
        │
        ├── <Header>              // 粘性顶栏
        │   ├── <Breadcrumb />
        │   ├── <SearchCommand /> // Cmd+K 搜索
        │   └── <UserMenu />      // 头像下拉菜单
        │
        └── <main>
            ├── /contracts
            │   └── <ContractListPage>
            │       ├── <PageHeader />    // 标题 + "上传"按钮
            │       ├── <FilterBar />     // 状态, 风险等级, 日期
            │       └── <ContractList>    // shadcn/ui <Table>
            │           └── <ContractRow> // 名称, 日期, 风险徽章, 状态
            │
            ├── /contracts/[contractId]
            │   └── <ContractDetailPage>
            │       ├── <RiskSummaryCard>  // 总分 + 分布
            │       ├── <ContractViewer>   // PDF + 标注
            │       │   ├── <PDFPage />    // react-pdf
            │       │   └── <ContractAnnotations>
            │       │       └── <AnnotationMarker />
            │       └── <ClauseDetailPanel> // 滑出面板
            │           ├── <ClauseText />
            │           ├── <RiskBadge />
            │           ├── <ClauseExplanation />
            │           └── <ClauseSuggestion />
            │
            ├── /upload
            │   └── <UploadPage>
            │       ├── <FileDropZone />
            │       ├── <UploadProgress />
            │       └── <AnalysisProgress />
            │
            └── /settings
                └── <SettingsPage>
                    ├── <OrgProfileForm />
                    ├── <MemberList />
                    ├── <SubscriptionCard />
                    └── <PricingTable />
```

## 数据流

### 合同上传与分析全流程

```
1. 用户拖拽文件到 <FileDropZone>
2. 客户端验证 (use-upload hook):
   - 文件类型: PDF/DOCX only
   - 文件大小: < 订阅限制 (Free 10MB, Pro 50MB)
3. 客户端调用 POST /api/upload
   → 服务端生成 Supabase Storage 上传 URL
   → 返回 file_url 和 contract_id (status='uploading')
4. 客户端跳转到 /contracts/[contractId]
5. 服务端后台分析 (上传完成后触发):
   a. document/parser.ts 提取 PDF/DOCX 文本
   b. document/chunker.ts 分块 (每块 ~4000 tokens)
   c. 对每个块, ai/fallback.ts 调用 DeepSeek (主) 或 Claude (备)
      → 提示词: ai/prompts.ts 模板 + 块文本
      → AI 返回 JSON: { clauses: [{ text, risk, explanation, suggestion }] }
   d. ai/parser.ts 验证和规范化 AI 响应
   e. Clause 记录保存到数据库
   f. Contract 状态更新为 'completed'
   g. 计算整体风险评分
6. 客户端轮询 GET /api/contracts/[contractId]/analysis (3s 间隔)
   直到 status === 'completed'
7. 分析完成后, <ContractViewer> 渲染:
   - PDF 页面 (react-pdf)
   - 风险标注覆盖层 (彩色高亮)
   - 点击高亮 → <ClauseDetailPanel> 展示详情
```

### 状态管理策略

| 关注点 | 工具 | 理由 |
|--------|------|------|
| 合同列表, 分析结果 | TanStack Query | 缓存, 重新获取, 乐观更新 |
| Auth 会话, 用户, 组织 | Supabase Client + React Context | 内置会话管理 |
| 上传进度 | useState (本地) | 短暂状态, 无需共享 |
| UI 状态 (侧边栏, 主题) | Zustand | 轻量, 无模板代码 |
| URL 状态 (筛选, 分页) | searchParams (App Router) | 可分享, 可书签 |
| 当前语言 | next-intl (cookie-based) | 与 Next.js 服务端兼容 |

## 路由设计

### 公开路由 (无需登录)

| 路由 | 用途 |
|------|------|
| `/` | Landing Page |
| `/login` | 邮箱/密码或 OAuth 登录 |
| `/signup` | 创建账户和组织 |
| `/forgot-password` | 密码重置请求 |
| `/reset-password` | 设置新密码 (带 token) |

### 受保护路由 (需登录)

| 路由 | 用途 |
|------|------|
| `/contracts` | 合同列表 (筛选, 排序, 搜索) |
| `/contracts/[contractId]` | 合同详情 + 标注视图 |
| `/upload` | 上传新合同 |
| `/settings` | 组织资料, 成员, 订阅 |
| `/settings/billing` | 支付管理 (Stripe) |
| `/admin/users` | 管理员: 成员管理 |

### API 路由

| 路由 | 方法 | 用途 |
|------|------|------|
| `/api/auth/callback` | GET | Supabase Auth 回调 |
| `/api/contracts` | GET | 合同列表 (分页, 筛选) |
| `/api/contracts` | POST | 创建合同 + 触发分析 |
| `/api/contracts/[id]` | GET | 合同详情 |
| `/api/contracts/[id]` | DELETE | 软删除合同 |
| `/api/contracts/[id]/analysis` | GET | 分析结果 |
| `/api/contracts/[id]/analysis/clauses/[clauseId]` | PATCH | 更新条款标注 |
| `/api/upload` | POST | 文件上传 |
| `/api/webhooks/stripe` | POST | Stripe 事件处理 |
| `/api/billing/portal` | POST | Stripe 客户门户跳转 |

### 中间件保护

`src/middleware.ts` 对所有 `/contracts`, `/upload`, `/settings`, `/admin` 路由检查有效 Supabase 会话。未认证用户重定向到 `/login`。Admin 路由额外检查 `role === 'admin'`。

## 核心类型定义

```typescript
// ─── 用户与组织 ───
type SubscriptionTier = 'free' | 'pro' | 'enterprise'
type SubscriptionStatus = 'active' | 'past_due' | 'canceled' | 'trialing'
type WorkspaceRole = 'owner' | 'admin' | 'member' | 'viewer'

interface Workspace {
  id: string; name: string; slug: string
  subscriptionTier: SubscriptionTier
  subscriptionStatus: SubscriptionStatus
  stripeCustomerId: string | null
  createdAt: Date; updatedAt: Date
}

// ─── 合同 ───
type ContractStatus = 'uploading' | 'pending' | 'analyzing' | 'completed' | 'failed'

interface Contract {
  id: string; workspaceId: string; uploadedById: string
  fileName: string; fileUrl: string; fileSizeBytes: number
  fileType: 'pdf' | 'docx'; status: ContractStatus
  overallRiskScore: number | null
  highRiskCount: number | null
  mediumRiskCount: number | null
  lowRiskCount: number | null
  createdAt: Date; updatedAt: Date
}

// ─── 条款风险 ───
type RiskLevel = 'high' | 'medium' | 'low' | 'info'

type ClauseCategory =
  | 'indemnification' | 'limitation_of_liability' | 'termination'
  | 'confidentiality' | 'payment_terms' | 'intellectual_property'
  | 'non_compete' | 'governing_law' | 'force_majeure'
  | 'data_privacy' | 'warranty' | 'other'

interface Clause {
  id: string; contractId: string
  text: string; riskLevel: RiskLevel; riskScore: number
  category: ClauseCategory
  explanation: string          // AI 解释
  suggestion: string           // AI 修改建议
  position: ClausePosition     // PDF 高亮定位
  userAnnotation: string | null
  isRiskAccepted: boolean
  createdAt: Date
}

interface ClausePosition {
  pageNumber: number
  boundingBox: { x: number; y: number; width: number; height: number }
  textRange: { start: number; end: number }
}
```

## 构建顺序

### Phase 1: Foundation (Day 1-3)
- 项目脚手架 (create-next-app, 依赖安装, 配置)
- Supabase 项目创建, shadcn/ui 初始化
- Drizzle ORM 设置 + Schema 定义
- Auth 流程 (登录/注册表单, 中间件)
- Dashboard 布局 (Sidebar, Header)
- 数据库迁移 + 种子数据

### Phase 2: Core Feature (Day 4-8)
- 文件上传基础设施 + 文档解析 (PDF/DOCX)
- AI 服务层 (DeepSeek, Claude, 断路器, 提示词)
- 分析编排服务 + 合同 CRUD
- 合同列表页 + 合同详情页 (PDF 查看器 + 标注)
- 上传页面 + 轮询
- 单元测试

### Phase 3: Billing (Day 9-10)
- Stripe 集成 (webhook, customer portal)
- 订阅服务 + 套餐限制
- 账单 UI

### Phase 4: i18n & Settings (Day 11)
- 中英文国际化
- 组织设置, 成员管理
- Admin 路由

### Phase 5: Polish (Day 12-14)
- Landing Page
- 错误处理, 加载状态, 空状态
- E2E 测试 (Playwright)
- 无障碍检查, 性能审计

## 依赖关系图 (关键)

```
middleware.ts → lib/supabase/server.ts
services/analysis-service.ts → lib/document/parser.ts, lib/ai/fallback.ts, lib/db/schema.ts
lib/ai/fallback.ts → lib/ai/deepseek.ts, lib/ai/claude.ts, lib/ai/types.ts
components/contracts/contract-viewer.tsx → react-pdf, contract-annotations.tsx
api/webhooks/stripe/route.ts → lib/stripe/client.ts, lib/db/schema.ts
```
