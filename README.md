# ContractScan AI — 智能合同风险分析平台

基于 AI 的合同风险自动审查 SaaS 平台。上传 PDF/DOCX 合同文件，AI 逐条分析法律风险，标注风险等级，提供修改建议。

## 功能特性

- **多格式支持** — PDF、DOCX 合同文件上传（最大 20MB）
- **AI 风险分析** — 逐条扫描，按 13 个类别归类风险
- **四级风险评分** — 高风险/中风险/低风险/提示，总评分 0-100
- **修改建议** — AI 给出修改方向与建议替代条款文本
- **分析缓存** — 相同条款 SHA-256 缓存，命中率 60%+，节省 API 成本
- **团队协作** — 工作空间、成员角色（Owner/Admin/Member/Viewer）、邮件邀请
- **订阅计费** — Free/Pro/Enterprise 三级，Stripe 支付
- **审计日志** — 完整操作记录，可追溯
- **可打印报告** — 风险分析报告导出
- **双语支持** — 中文/英文界面

## 技术栈

| 层 | 技术 |
|---|---|
| 框架 | Next.js 16 (App Router, Turbopack) |
| 语言 | TypeScript 5 |
| 样式 | Tailwind CSS 4 + shadcn/ui (Radix UI) |
| 状态管理 | Zustand 5 + TanStack React Query 5 |
| 表单 | React Hook Form 7 + Zod 3 |
| 数据库 | PostgreSQL (Supabase) |
| ORM | Drizzle ORM |
| 认证 | Supabase Auth (email/password) |
| 存储 | Supabase Storage |
| AI | DeepSeek Chat (主) + Anthropic Claude (降级) |
| 支付 | Stripe Checkout + Webhooks |
| 邮件 | Resend |
| 图表 | Recharts |
| 国际化 | next-intl |
| 测试 | Vitest + Playwright |

## 环境要求

- Node.js >= 20
- npm >= 10
- Supabase 项目（PostgreSQL + Auth + Storage）
- DeepSeek API Key（主要 AI 模型）
- Anthropic API Key（备用 AI 模型，可选）
- Stripe 账号（支付功能，可选）
- Resend 账号（邮件功能，可选）

## 快速开始

### 1. 克隆与安装

```bash
git clone https://github.com/by-zzj/ContractScan.git
cd ContractScan
npm install
```

### 2. 配置 Supabase

1. 在 [supabase.com](https://supabase.com) 创建项目
2. 推送数据库 Schema：

```bash
npm run db:push
```

3. 在 Supabase Dashboard → Authentication → Providers 中启用 Email/Password 登录
4. 创建 Storage Bucket：`contract-files`（私有）

### 3. 配置环境变量

```bash
cp .env.local.example .env.local
```

编辑 `.env.local`，填入必要的配置：

| 变量 | 必须 | 说明 |
|---|---|---|
| `DATABASE_URL` | 是 | Supabase PostgreSQL 连接串 |
| `NEXT_PUBLIC_SUPABASE_URL` | 是 | Supabase 项目 URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 是 | Supabase 匿名密钥 |
| `SUPABASE_SERVICE_ROLE_KEY` | 是 | Supabase Service Role 密钥 |
| `DEEPSEEK_API_KEY` | 是 | DeepSeek API 密钥 |
| `ANTHROPIC_API_KEY` | 否 | Claude API 密钥（降级备用） |
| `STRIPE_SECRET_KEY` | 否 | Stripe 密钥 |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | 否 | Stripe 公钥 |
| `RESEND_API_KEY` | 否 | Resend 邮件密钥 |

### 4. 启动开发服务器

```bash
npm run dev
```

访问 `http://localhost:3000`

## 可用脚本

| 命令 | 功能 |
|---|---|
| `npm run dev` | 启动开发服务器 (Turbopack) |
| `npm run build` | 生产构建 |
| `npm start` | 启动生产服务 |
| `npm run lint` | ESLint 检查 |
| `npm run lint:fix` | ESLint 自动修复 |
| `npm run typecheck` | TypeScript 类型检查 |
| `npm test` | 运行单元测试 (Vitest) |
| `npm run test:e2e` | 运行 E2E 测试 (Playwright) |
| `npm run db:generate` | 生成数据库迁移文件 |
| `npm run db:migrate` | 执行数据库迁移 |
| `npm run db:push` | 直接推送 schema 到数据库 |
| `npm run db:studio` | 启动 Drizzle Studio |
| `npm run format` | Prettier 格式化代码 |

## 项目结构

```
├── drizzle/                  # Drizzle ORM 迁移文件
├── docs/                     # 设计文档（架构、数据库、API 等）
├── public/                   # 静态资源
├── src/
│   ├── app/
│   │   ├── (auth)/           # 认证页面
│   │   ├── (dashboard)/      # 受保护页面
│   │   ├── api/              # API Route Handlers
│   │   ├── invite/[token]/   # 邀请接受页
│   │   └── pricing/          # 定价页
│   ├── components/
│   │   ├── auth/             # 认证组件
│   │   ├── billing/          # 计费组件
│   │   ├── contracts/        # 合同组件（ClauseCard, RiskBadge 等）
│   │   ├── dashboard/        # 图表组件
│   │   ├── layout/           # 布局（DashboardShell, Sidebar, Header）
│   │   ├── onboarding/       # 新手引导
│   │   ├── shared/           # 通用组件（FileDropZone, EmptyState 等）
│   │   ├── ui/               # shadcn/ui 基础组件
│   │   ├── workspace/        # 工作空间组件
│   │   └── providers.tsx     # 全局 Provider
│   ├── hooks/                # 自定义 Hooks（useAuth, useContracts, useUpload）
│   ├── lib/
│   │   ├── ai/               # AI 客户端 + 熔断器
│   │   ├── analysis/         # 分析流水线 + 条款分块
│   │   ├── api/              # API 工具（错误处理、限流、配额守卫）
│   │   ├── db/               # Drizzle Schema + 数据库连接
│   │   ├── email/            # Resend 邮件发送
│   │   ├── env/              # 环境变量校验
│   │   ├── parsers/          # PDF/DOCX 解析器
│   │   ├── stripe/           # Stripe 客户端 + 定价方案
│   │   ├── supabase/         # Supabase 客户端（client/server/admin/middleware）
│   │   ├── validations/      # Zod 校验 Schema
│   │   ├── audit.ts          # 审计日志
│   │   ├── constants.ts      # 全局常量
│   │   ├── errors.ts         # AppError 类 + 工厂函数
│   │   ├── logger.ts         # 日志抽象
│   │   └── utils.ts          # 工具函数
│   ├── types/                # TypeScript 类型定义
│   └── middleware.ts          # 认证中间件
├── .env.local.example        # 环境变量模板
├── drizzle.config.ts         # Drizzle 配置
├── next.config.ts            # Next.js 配置（安全头）
├── vitest.config.ts          # Vitest 配置
└── package.json
```

## 页面路由

| 路径 | 访问 | 说明 |
|---|---|---|
| `/` | 公开 | 首页（Hero、功能、FAQ） |
| `/login` | 公开 | 邮箱密码登录 |
| `/signup` | 公开 | 注册 |
| `/forgot-password` | 公开 | 忘记密码 |
| `/pricing` | 公开 | 定价方案 |
| `/invite/[token]` | 公开 | 接受工作空间邀请 |
| `/dashboard` | 需登录 | 仪表盘（统计卡片 + 图表） |
| `/contracts` | 需登录 | 合同列表（搜索、筛选、分页） |
| `/contracts/[id]` | 需登录 | 合同详情（逐条风险分析） |
| `/contracts/[id]/report` | 需登录 | 可打印分析报告 |
| `/upload` | 需登录 | 合同上传（拖拽、批量） |
| `/workspace` | 需登录 | 工作空间管理 |
| `/settings` | 需登录 | 用户设置 |
| `/settings/billing` | 需登录 | 订阅管理 |

## API 端点

| 方法 | 端点 | 说明 |
|---|---|---|
| GET | `/api/health` | 健康检查 |
| GET/POST | `/api/contracts` | 合同列表 / 创建合同 |
| GET/DELETE | `/api/contracts/[id]` | 合同详情 / 软删除 |
| POST | `/api/contracts/[id]/analyze` | 触发 AI 分析 |
| GET | `/api/contracts/[id]/clauses` | 条款列表 |
| GET/PUT | `/api/contracts/[id]/clauses/[clauseId]` | 条款详情 / 更新批注 |
| GET/POST | `/api/contracts/[id]/clauses/[clauseId]/comments` | 条款评论 |
| GET | `/api/contracts/[id]/file` | 下载合同文件 |
| GET | `/api/dashboard` | 仪表盘统计 |
| GET | `/api/dashboard/analytics` | 分析图表数据 |
| GET/PUT | `/api/profile` | 用户资料 |
| GET/POST | `/api/workspace` | 工作空间 |
| POST | `/api/workspace/[id]/invite` | 邀请成员 |
| GET | `/api/workspace/[id]/members` | 成员列表 |
| GET | `/api/workspace/[id]/stats` | 空间统计 |
| POST | `/api/billing/checkout` | Stripe 结账 |
| POST | `/api/billing/portal` | Stripe 客户门户 |
| POST | `/api/webhooks/stripe` | Stripe Webhook |
| POST | `/api/invitations/[token]/accept` | 接受邀请 |
| POST | `/api/onboarding/seed` | 新手引导示例数据 |

## 数据库

13 张表：`workspaces` `profiles` `workspace_members` `workspace_invitations` `contracts` `contract_clauses` `clause_comments` `subscriptions` `subscription_events` `usage_records` `audit_logs` `ai_analysis_cache` `stripe_events` `rate_limits`

详见 [docs/04-database.md](./docs/04-database.md)

## 架构设计

详见 [docs/01-architecture.md](./docs/01-architecture.md)

## 设计文档索引

| 文档 | 内容 |
|---|---|
| [docs/01-architecture.md](./docs/01-architecture.md) | 系统架构设计 + ADR |
| [docs/02-tech-stack.md](./docs/02-tech-stack.md) | 技术栈选型 |
| [docs/03-implementation-blueprint.md](./docs/03-implementation-blueprint.md) | 实现蓝图 |
| [docs/04-database.md](./docs/04-database.md) | 数据库 Schema（13 张表） |
| [docs/05-api.md](./docs/05-api.md) | API 接口设计 |
| [docs/06-business.md](./docs/06-business.md) | 业务逻辑与工作流 |
| [docs/08-security.md](./docs/08-security.md) | 安全架构 |
| [docs/09-roadmap.md](./docs/09-roadmap.md) | 开发路线图 |
| [docs/devops-and-deployment.md](./docs/devops-and-deployment.md) | 部署与 DevOps |
| [docs/design-system-spec.md](./docs/design-system-spec.md) | UI/UX 设计规范 |
