# AI 合同风险扫描器 —— DevOps 与部署策略

**最后更新:** 2026-05-23
**产品:** AI 合同风险扫描器 (B2B SaaS, 多租户)
**技术栈:** Next.js 14 App Router | TypeScript | TailwindCSS | shadcn/ui | Supabase | DeepSeek V4-Flash / Claude Opus 4.7 | Stripe | Vercel

---

## 1. 部署架构

### 1.1 环境策略

| 维度 | Development | Staging | Production |
|---|---|---|---|
| **域名** | `localhost:3000` | `staging.contractscan.ai` | `contractscan.ai` / `app.contractscan.ai` |
| **Vercel 项目** | N/A — 仅本地 | `contractscan-staging` | `contractscan` (主项目) |
| **Supabase 数据库** | 本地 Supabase CLI | 共享 Staging 项目 (方案: Team, $599/月, 在 100+ MAU 前与生产环境共用以节省成本) | 独立 Supabase 项目 (方案: Team → 按需升级至 Scale) |
| **Stripe** | 测试模式 (`sk_test_`) | 测试模式 (`sk_test_`) | 生产模式 (`sk_live_`) |
| **AI API** | 开发级 API Key + 消费上限 | 相同 Key, 独立用量追踪 | 生产级 Key + 更高频率限制 |
| **Git 分支** | 功能分支 (`feat/*`, `fix/*`) | `staging` | `main` |
| **部署触发** | `git push` 到功能分支 → Preview | `git push` 到 `staging` | `git push` 到 `main` (或合并 PR) |
| **SSL** | N/A | Vercel 自动配置 | Vercel 自动配置 + 自定义域名 |
| **备份** | 无 | 每日逻辑备份, 7 天 PITR | 每日逻辑 + WAL 备份, 14 天 PITR |

**Staging 使用独立 Supabase 项目的理由：**
- Staging 需要真实数据行为但绝不能污染生产环境。
- Team 方案 Supabase 项目支持多个 Schema。在规模大到需独立基础设施前，使用 Schema-per-environment 隔离。
- 上线时 Staging 和 Production 共享同一组织以简化计费, 但为独立项目。

**Production 分支规则：**
- `main` 是唯一部署到生产环境的分支。
- 对 `main` 的每次变更必须通过 squash-merge PR, 且需通过完整 CI 流水线。
- 禁止直接推送到 `main` (GitHub 分支保护规则)。

---

### 1.2 环境变量与密钥管理

密钥遵循三层体系：

```
vercel env pull → .env.local          (Development — 永不提交)
Vercel Dashboard → Environment UI     (Staging / Production — 静态加密)
GitHub Actions → Repository Secrets   (仅 CI/CD 上下文)
```

#### 变量清单

```bash
# ===== 应用 =====
NEXT_PUBLIC_APP_URL           # https://contractscan.ai (prod), https://staging.contractscan.ai
NEXT_PUBLIC_SUPABASE_URL      # 项目 URL (public, anon-key 可放在 NEXT_PUBLIC_)
NEXT_PUBLIC_SUPABASE_ANON_KEY # 公开 anon key

# ===== SUPABASE =====
SUPABASE_SERVICE_ROLE_KEY     # SECRET — 仅服务端, 绝不暴露给客户端
SUPABASE_DB_PASSWORD          # 数据库密码 (用于直连 / 迁移)

# ===== AI API =====
DEEPSEEK_API_KEY              # 主力 AI 提供商
DEEPSEEK_API_BASE_URL         # https://api.deepseek.com/v1
ANTHROPIC_API_KEY             # 降级 AI 提供商 (Claude Opus 4.7)
AI_MODEL_PRIMARY              # deepseek-v4-flash
AI_MODEL_FALLBACK             # claude-opus-4-20250514
AI_REQUEST_TIMEOUT_MS         # 30000 (30s)
AI_MAX_RETRIES                # 2

# ===== STRIPE =====
STRIPE_SECRET_KEY             # sk_live_... (prod) / sk_test_... (dev/staging)
STRIPE_WEBHOOK_SECRET         # whsec_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY # pk_live_... (public)

# ===== AUTH =====
NEXTAUTH_SECRET               # 通过 `openssl rand -base64 32` 生成
NEXTAUTH_URL                  # https://contractscan.ai

# ===== 监控 (见第 2 节) =====
SENTRY_DSN                    # Sentry 项目 DSN
SENTRY_AUTH_TOKEN             # 用于 sourcemap 上传 (仅 CI)
SENTRY_ORG                    # 组织名
SENTRY_PROJECT                # contractscan-{env}
LOGGING_LEVEL                 # debug | info | warn | error (生产环境用 info)

# ===== 功能开关 (LaunchDarkly 或基于环境变量) =====
FF_ENABLE_CLAUDE_FALLBACK     # true / false
FF_ENABLE_ADVANCED_ANALYTICS  # true / false

# ===== 邮件 =====
RESEND_API_KEY                # 事务邮件
EMAIL_FROM                    # no-reply@contractscan.ai
```

**安全规则：**
- `NEXT_PUBLIC_*` 变量会打包进客户端; 仅携带 Supabase anon key (受 RLS 保护)。
- `SUPABASE_SERVICE_ROLE_KEY` 绕过 RLS — 仅存在于服务端代码 (Route Handlers, Server Actions) 和 CI 中。
- Vercel 加密所有环境变量。Vercel Dashboard 是非 `NEXT_PUBLIC_` 变量的唯一真实来源。
- 开发环境使用 `.env.local`，该文件在 `.gitignore` 中。团队成员通过 `vercel env pull` 拉取。

---

### 1.3 Vercel 配置

项目根目录 `vercel.json`：

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "buildCommand": "pnpm build",
  "devCommand": "pnpm dev --port 3000",
  "installCommand": "pnpm install --frozen-lockfile",
  "framework": "nextjs",
  "outputDirectory": ".next",

  "build": {
    "env": {
      "ENABLE_EXPERIMENTAL_COREPACK": "1"
    }
  },

  "git": {
    "deploymentEnabled": {
      "main": true,
      "staging": true
    }
  },

  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "X-Frame-Options", "value": "DENY" },
        { "key": "X-XSS-Protection", "value": "1; mode=block" },
        { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" },
        { "key": "Permissions-Policy", "value": "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
        { "key": "Strict-Transport-Security", "value": "max-age=31536000; includeSubDomains; preload" }
      ]
    },
    {
      "source": "/api/(.*)",
      "headers": [
        { "key": "Cache-Control", "value": "no-store, max-age=0" },
        { "key": "Access-Control-Allow-Origin", "value": "https://contractscan.ai" },
        { "key": "Access-Control-Allow-Methods", "value": "GET, POST, PUT, DELETE, OPTIONS" },
        { "key": "Access-Control-Allow-Headers", "value": "Content-Type, Authorization" },
        { "key": "Access-Control-Max-Age", "value": "86400" }
      ]
    },
    {
      "source": "/assets/(.*)",
      "headers": [{ "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }]
    },
    {
      "source": "/_next/static/(.*)",
      "headers": [{ "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }]
    },
    {
      "source": "/favicon.ico",
      "headers": [{ "key": "Cache-Control", "value": "public, max-age=86400" }]
    }
  ],

  "redirects": [
    { "source": "/docs", "destination": "https://docs.contractscan.ai", "permanent": true },
    { "source": "/discord", "destination": "https://discord.gg/contractscan", "permanent": false }
  ],

  "rewrites": [
    { "source": "/ingest/:path*", "destination": "https://app.posthog.com/:path*" }
  ],

  "functions": {
    "api/**/*.ts": { "memory": 1024, "maxDuration": 60 },
    "api/analyze/**/*.ts": { "memory": 2048, "maxDuration": 120 }
  },

  "crons": [
    { "path": "/api/cron/daily-db-cleanup", "schedule": "0 3 * * *" },
    { "path": "/api/cron/weekly-usage-report", "schedule": "0 9 * * 1" },
    { "path": "/api/cron/stripe-sync", "schedule": "*/30 * * * *" }
  ]
}
```

**关键决策：**
- `api/analyze/**` 分配 2048 MB 内存和 120s 超时，因为合同分析涉及大 token 负载的 AI 推理。Vercel Pro 方案最高支持 3008 MB 和 900s；2048/120 是安全的起点。
- 定时任务使用 Vercel 内置 Cron (无需外部调度器)。`stripe-sync` 每 30 分钟运行一次以弥补 webhook 间隙。
- 所有静态资源 (`_next/static`, `/assets`) 设置 `immutable` cache-control，因为 Next.js 对所有静态输出做指纹化处理。
- 安全头全局应用 (`X-Content-Type-Options`, `X-Frame-Options`, `X-XSS-Protection`, `Referrer-Policy`, `Permissions-Policy`, `HSTS`)。
- `/api/*` 的 CORS 仅限生产源。

---

### 1.4 Supabase 配置

#### 项目设置

```
组织: contractscan-ai
├── 生产项目:  contractscan-prod
│   ├── 区域: us-east-1 (AWS) — 靠近 Vercel 的 iad1
│   ├── 方案: Team ($599/月) — 含 14 天 PITR, 无限速
│   ├── 数据库: 4 vCPU, 16 GB RAM (起步; 通过 Supabase 控制台扩展)
│   └── 连接池: PgBouncer, transaction 模式, 池大小 20
│
└── Staging 项目: contractscan-staging
    ├── 区域: us-east-1
    ├── 方案: Pro ($25/月)
    ├── 数据库: 2 vCPU, 8 GB RAM
    └── 连接池: PgBouncer, transaction 模式, 池大小 10
```

**为什么使用独立项目 (而非一个项目内的多环境)：**
- Supabase 在单个项目内没有一等公民的"环境"概念。
- 独立项目意味着 Staging 的 Schema 变更、迁移和数据永远不会与生产环境冲突。
- 生产环境的 PITR 不影响 Staging 成本。Staging 运行在 Pro 方案 ($25/月), 仅做每日逻辑备份。

**为什么选择 us-east-1：**
- Vercel Serverless Functions 默认使用 `iad1` (us-east-1)。
- 将数据库和计算放在同一 AWS 区域可最小化延迟 (TCP 握手 < 2ms, 首字节 < 5ms)。这对 AI 分析请求至关重要，因为可能涉及多次顺序数据库查询。

#### Auth 提供商配置

```typescript
// 启用的 Supabase Auth 提供商:
// - Email/Password (含邮箱验证)
// - Google OAuth (主力社交登录)
// - GitHub OAuth (面向开发者)
// - SSO (SAML/OIDC) 在 Team 方案上可用 (企业客户)

// Site URL: https://contractscan.ai
// Redirect URLs:
//   https://contractscan.ai/auth/callback
//   https://staging.contractscan.ai/auth/callback
//   http://localhost:3000/auth/callback (仅开发环境)

// 邮件模板使用 contractscan 品牌定制 (HTML 模板).
// SMTP: Resend API (生产级事务邮件).
```

#### Storage Bucket 设计

| Bucket | 用途 | 公开 | RLS 策略 | 文件类型 | 大小限制 |
|---|---|---|---|---|---|
| `contracts` | 用户上传的合同 | **否** (私有) | 仅所有者: `SELECT`, `INSERT`, `DELETE` | PDF, DOCX, TXT, PNG | 25 MB |
| `avatars` | 用户头像 | 是 | `SELECT` 公开; `INSERT/UPDATE/DELETE` 仅所有者 | PNG, JPG, WebP | 5 MB |
| `exports` | 生成的报告 | **否** (私有) | 仅所有者, 7 天后 cron 自动删除 | PDF, CSV | 50 MB |

**`contracts` Bucket 的 RLS 策略示例：**

```sql
-- 仅上传者可读取自己的合同
CREATE POLICY "Users can read own contracts"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'contracts'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- 仅上传者可插入
CREATE POLICY "Users can upload own contracts"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'contracts'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- 仅上传者可删除
CREATE POLICY "Users can delete own contracts"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'contracts'
  AND auth.uid()::text = (storage.foldername(name))[1]
);
```

**文件夹结构的重要性：** 文件存储为 `{user_id}/{contract_id}.pdf`。RLS 策略从文件夹前缀提取 `user_id`。这避免了在存储层 join contracts 表，将授权保持在 Supabase 原生 RLS 层级。

#### 数据库配置与扩展

```
起步:  Team 方案, 4 vCPU, 16 GB RAM → 舒适支撑 ~200 并发用户
扩展:  持续 CPU > 80% 超过 1 小时时添加计算插件 (+2 vCPU, +8 GB)
       磁盘: 起步 50 GB, 启用自动扩展 (Supabase 自动处理)
       PgBouncer: transaction 模式, 20 连接
```

**连接池 (PgBouncer)：**
- `SUPABASE_DB_PASSWORD` 连接字符串使用 **pooler** 端点 (端口 6543) 处理所有 serverless 工作负载。
- 直连 (端口 5432) 保留给迁移 (`pnpm db:migrate`) 和管理任务。
- 池模式: **Transaction** (而非 Session)，因为 Vercel serverless 函数没有持久 TCP 状态。每次调用 打开 → 执行 → 关闭；transaction 池化完美匹配此模式。
- 起始池大小 20 可避免耗尽 Supabase 连接预算 (Team 方案: 50 直连, pooler 将其复用到多个 serverless 调用)。

#### 备份计划与 PITR

| | 生产环境 | Staging |
|---|---|---|
| **逻辑备份 (pg_dump)** | 每日 04:00 UTC, 保留 30 天 | 每日 04:00 UTC, 保留 14 天 |
| **WAL (PITR)** | 连续, 14 天恢复窗口 | 未启用 (节省成本) |
| **恢复测试** | 每月 (第一个周一), 恢复到临时数据库, 验证 Schema + 样本数据 | 每季度 |
| **备份导出** | 每周导出至 S3/GCS 冷存储 (跨云冗余) | 未配置 |

**RPO (恢复点目标):** < 1 小时 (上次日备份 + WAL 间隔的最坏情况)
**RTO (恢复时间目标):** < 4 小时 (恢复备份 + 预热 Supabase 项目 + DNS 切换)

#### Supabase 迁移策略

```bash
# 本地开发
pnpm supabase start                    # 本地 Supabase 栈 (Docker)
pnpm db:diff -- --file my_migration    # 生成迁移
pnpm db:migrate                        # 应用到本地

# CI/CD
# GitHub Actions 执行:
pnpm db:push -- --db-url "$SUPABASE_STAGING_DB_URL"   # Preview 部署 → staging DB
pnpm db:push -- --db-url "$SUPABASE_PROD_DB_URL"      # 生产部署 → prod DB
```

迁移文件检入仓库的 `supabase/migrations/` 目录。它们是不可变的，按序执行。每个迁移必须是可逆的 (每个 up-migration 都需要附带 down-migration SQL 注释)。

---

### 1.5 CI/CD 流水线

```
                        ┌───────────────────────────────────────────────────┐
                        │                  GitHub Actions                    │
                        │                                                    │
  Git Push ──► ┌────────┴─────────┐                                         │
               │  Lint + 格式化    │  (并行)                                 │
               │  类型检查         │                                         │
               │  单元测试         │                                         │
               └────────┬─────────┘                                         │
                        │                                                    │
                        ▼                                                    │
               ┌────────────────┐                                           │
               │  Build (Vercel) │  (Vercel GitHub 集成)                     │
               └────────┬───────┘                                           │
                        │                                                    │
                        ▼                                                    │
               ┌────────────────────┐                                       │
               │  Vercel Preview    │  (每个 PR 自动部署)                    │
               │  Deploy            │                                        │
               └────────┬───────────┘                                       │
                        │                                                    │
                        ▼                                                    │
               ┌────────────────────┐                                       │
               │  E2E 测试           │  (Playwright 针对 Preview URL)        │
               │  (PR → staging 时)  │                                       │
               └────────┬───────────┘                                       │
                        │                                                    │
              ┌─────────┴──────────┐                                        │
              ▼                    ▼                                         │
     合并到 staging          合并到 main                                      │
     ┌──────────────┐       ┌──────────────┐                                │
     │ 部署 Staging  │       │ 部署 Prod     │  (Vercel Git 集成)             │
     └──────┬───────┘       └──────┬───────┘                                │
            │                      │                                         │
            ▼                      ▼                                         │
     冒烟测试                冒烟测试                                         │
     (健康检查,              (健康检查,                                       │
      auth 流程)              auth, Stripe)                                   │
            │                      │                                         │
            ▼                      ▼                                         │
     健康检查 OK              监控 15 分钟                                     │
     (Slack 通知)             (Sentry + Slack)                                │
                                                                             │
└───────────────────────────────────────────────────────────────────────────┘
```

**各阶段运行位置：**

| 步骤 | 运行器 | 并行/串行 | 超时 |
|---|---|---|---|
| Lint (`pnpm lint`) | GitHub Actions | 与 type-check + unit-test 并行 | 2 min |
| 类型检查 (`pnpm typecheck`) | GitHub Actions | 与 lint + unit-test 并行 | 3 min |
| 单元测试 (`pnpm test`) | GitHub Actions | 与 lint + type-check 并行 | 5 min |
| Build | Vercel (Git 集成) | GitHub Actions 通过后 | 5 min |
| Preview 部署 | Vercel | 每个 PR 自动部署 | 3 min |
| E2E 测试 | GitHub Actions (部署后) | 串行 (需要 Preview URL) | 10 min |
| 生产部署 | Vercel (合并到 `main` 时) | 串行 | 3 min |
| 冒烟测试 | GitHub Actions (部署后) | 串行 | 5 min |

**工具选择理由：**
- **GitHub Actions** 用于 lint, typecheck, 测试, E2E, 冒烟测试 — 对失败通知和重试逻辑有完全控制。
- **Vercel Git 集成** 用于构建和部署 — 一等 Next.js 支持, 自动 Preview URL, 即时回滚, CDN 缓存失效。无需在 GitHub Actions 中复制。
- **Vercel Checks** 在每个 PR 上运行并将 Preview URL 作为评论报告。

**失败通知：**
- GitHub Actions 失败 → Slack `#ci-alerts` 频道 (通过 `slackapi/slack-github-action`)。
- Vercel 部署失败 → Vercel 内置 Slack 集成 + 邮件通知负责人。
- E2E 测试失败 → Slack + GitHub PR 评论 (附失败 spec 报告)。

---

### 1.6 GitHub Actions 工作流

```yaml
name: CI/CD Pipeline

on:
  pull_request:
    types: [opened, synchronize, reopened, ready_for_review]
    branches: [main, staging]
  push:
    branches: [main, staging]
  workflow_dispatch:
    inputs:
      deploy_target:
        description: '部署目标'
        required: true
        type: choice
        options: [staging, production]
      skip_tests:
        description: '跳过测试 (仅紧急情况)'
        required: false
        type: boolean
        default: false

concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true

env:
  PNPM_VERSION: 9
  NODE_VERSION: 20
  VERCEL_ORG_ID: ${{ secrets.VERCEL_ORG_ID }}
  VERCEL_PROJECT_ID: ${{ secrets.VERCEL_PROJECT_ID }}

jobs:
  # =========================================================================
  # 质量门禁 (并行运行以提升速度)
  # =========================================================================
  lint:
    name: Lint
    runs-on: ubuntu-latest
    timeout-minutes: 5
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with:
          version: ${{ env.PNPM_VERSION }}
      - uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'pnpm'
      - run: pnpm install --frozen-lockfile
      - name: 运行 ESLint
        run: pnpm lint
      - name: 运行 Prettier 检查
        run: pnpm format:check

  typecheck:
    name: 类型检查
    runs-on: ubuntu-latest
    timeout-minutes: 5
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with:
          version: ${{ env.PNPM_VERSION }}
      - uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'pnpm'
      - run: pnpm install --frozen-lockfile
      - name: 运行 TypeScript 类型检查
        run: pnpm typecheck

  unit_tests:
    name: 单元测试
    runs-on: ubuntu-latest
    timeout-minutes: 10
    strategy:
      matrix:
        shard: [1, 2]
    services:
      postgres:
        image: supabase/postgres:15.6.1.142
        env:
          POSTGRES_PASSWORD: postgres
          POSTGRES_DB: postgres
        ports:
          - 5432:5432
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with:
          version: ${{ env.PNPM_VERSION }}
      - uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'pnpm'
      - run: pnpm install --frozen-lockfile
      - name: Supabase CLI 设置
        uses: supabase/setup-cli@v1
        with:
          version: latest
      - name: 启动 Supabase 本地环境
        run: supabase start
      - name: 运行迁移
        run: supabase db reset
        env:
          SUPABASE_DB_URL: postgresql://postgres:postgres@localhost:5432/postgres
      - name: 运行测试 (分片 ${{ matrix.shard }})
        run: pnpm test -- --shard=${{ matrix.shard }}/${{ strategy.job-total }}
        env:
          SUPABASE_URL: ${{ secrets.CI_SUPABASE_URL }}
          SUPABASE_ANON_KEY: ${{ secrets.CI_SUPABASE_ANON_KEY }}
          DEEPSEEK_API_KEY: ${{ secrets.CI_DEEPSEEK_API_KEY }}
          ANTHROPIC_API_KEY: ${{ secrets.CI_ANTHROPIC_API_KEY }}
      - name: 上传覆盖率到 Codecov
        if: success() || failure()
        uses: codecov/codecov-action@v4
        with:
          token: ${{ secrets.CODECOV_TOKEN }}
          files: ./coverage/lcov.info
          fail_ci_if_error: false

  # =========================================================================
  # E2E 测试 (仅在 staging 上运行, 在 Vercel Preview 部署之后)
  # =========================================================================
  e2e:
    name: E2E 测试
    if: github.event_name == 'pull_request' && github.base_ref == 'staging'
    needs: [lint, typecheck, unit_tests]
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with:
          version: ${{ env.PNPM_VERSION }}
      - uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'pnpm'
      - run: pnpm install --frozen-lockfile
      - name: 安装 Playwright 浏览器
        run: pnpm exec playwright install --with-deps chromium
      - name: 获取 Vercel Preview URL
        id: preview_url
        uses: zentered/vercel-preview-url@v1
        with:
          vercel_token: ${{ secrets.VERCEL_TOKEN }}
      - name: 运行 Playwright E2E 测试
        run: pnpm e2e
        env:
          PLAYWRIGHT_BASE_URL: ${{ steps.preview_url.outputs.preview_url }}
          E2E_TEST_USER_EMAIL: ${{ secrets.E2E_TEST_USER_EMAIL }}
          E2E_TEST_USER_PASSWORD: ${{ secrets.E2E_TEST_USER_PASSWORD }}
      - name: 上传 Playwright 报告
        if: failure()
        uses: actions/upload-artifact@v4
        with:
          name: playwright-report
          path: playwright-report/
          retention-days: 7

  # =========================================================================
  # 部署 Job
  # =========================================================================
  deploy_staging:
    name: 部署到 Staging
    if: github.ref == 'refs/heads/staging' && github.event_name == 'push'
    needs: [lint, typecheck, unit_tests]
    runs-on: ubuntu-latest
    timeout-minutes: 10
    environment:
      name: staging
      url: https://staging.contractscan.ai
    steps:
      - uses: actions/checkout@v4
      - name: 部署到 Vercel (Staging)
        run: |
          npx vercel deploy \
            --token ${{ secrets.VERCEL_TOKEN }} \
            --env NEXT_PUBLIC_APP_URL=https://staging.contractscan.ai \
            --env NEXTAUTH_URL=https://staging.contractscan.ai \
            --prod \
            --confirm
      - name: 冒烟测试
        run: |
          HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" https://staging.contractscan.ai/api/health)
          if [ "$HTTP_CODE" != "200" ]; then
            echo "健康检查失败: $HTTP_CODE"
            exit 1
          fi
          echo "Staging 健康检查通过 ($HTTP_CODE)"
      - name: Slack 通知 (成功)
        if: success()
        uses: slackapi/slack-github-action@v2
        with:
          webhook: ${{ secrets.SLACK_DEPLOY_WEBHOOK }}
          webhook-type: incoming-webhook
          payload: |
            {
              "blocks": [{
                "type": "section",
                "text": {
                  "type": "mrkdwn",
                  "text": ":white_check_mark: *Staging 部署成功*\n提交: `${{ github.sha }}`\n分支: `${{ github.ref_name }}`\nURL: https://staging.contractscan.ai"
                }
              }]
            }
      - name: Slack 通知 (失败)
        if: failure()
        uses: slackapi/slack-github-action@v2
        with:
          webhook: ${{ secrets.SLACK_ALERTS_WEBHOOK }}
          webhook-type: incoming-webhook
          payload: |
            {
              "blocks": [{
                "type": "section",
                "text": {
                  "type": "mrkdwn",
                  "text": ":x: *Staging 部署失败*\n提交: `${{ github.sha }}`\n分支: `${{ github.ref_name }}`\n<https://github.com/${{ github.repository }}/actions/runs/${{ github.run_id }}|查看运行>"
                }
              }]
            }

  deploy_production:
    name: 部署到生产环境
    if: github.ref == 'refs/heads/main' && github.event_name == 'push'
    needs: [lint, typecheck, unit_tests]
    runs-on: ubuntu-latest
    timeout-minutes: 10
    environment:
      name: production
      url: https://contractscan.ai
    steps:
      - uses: actions/checkout@v4
      - name: 部署到 Vercel (生产)
        run: |
          npx vercel deploy \
            --token ${{ secrets.VERCEL_TOKEN }} \
            --prod \
            --confirm
      - name: 冒烟测试
        run: |
          HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" https://contractscan.ai/api/health)
          if [ "$HTTP_CODE" != "200" ]; then
            echo "健康检查失败: $HTTP_CODE"
            exit 1
          fi
      - name: Slack 通知 (成功)
        if: success()
        uses: slackapi/slack-github-action@v2
        with:
          webhook: ${{ secrets.SLACK_DEPLOY_WEBHOOK }}
          webhook-type: incoming-webhook
          payload: |
            {
              "blocks": [{
                "type": "section",
                "text": {
                  "type": "mrkdwn",
                  "text": ":rocket: *生产部署成功*\n提交: `${{ github.sha }}`\nURL: https://contractscan.ai\n:eyes: 监控 Sentry 15 分钟"
                }
              }]
            }
      - name: Slack 通知 (失败 -- 紧急)
        if: failure()
        uses: slackapi/slack-github-action@v2
        with:
          webhook: ${{ secrets.SLACK_CRITICAL_WEBHOOK }}
          webhook-type: incoming-webhook
          payload: |
            {
              "blocks": [{
                "type": "section",
                "text": {
                  "type": "mrkdwn",
                  "text": ":rotating_light: :rotating_light: *生产部署失败*\n提交: `${{ github.sha }}`\n<https://github.com/${{ github.repository }}/actions/runs/${{ github.run_id }}|查看运行>\n@channel"
                }
              }]
            }
```

**工作流设计决策：**
- `concurrency` + `cancel-in-progress: true` 防止快速推送时队列堆积。
- 单元测试 **分片** 到 2 个运行器 (matrix 策略) 以控制在 5 分钟内，即使测试套件增长。分片均匀分割测试文件。
- E2E 测试仅在 PR 目标为 `staging` 时运行 (非 `main`)。假设：每个功能先合并到 `staging`, E2E 验证集成预览, 然后同分支合并到 `main`。这避免了昂贵的 E2E 运行两次。
- 部署使用 `environment:` 加 URL，以便 GitHub Deployments API 追踪每次发布。
- 生产失败在 Slack 中 `@channel`；staging 失败仅作信息通知。
- CI 中的 Supabase 服务容器使用官方 `supabase/postgres` 镜像以保持本地测试对等，而非裸 PostgreSQL 镜像。

---

## 2. 监控与可观测性

### 2.1 监控栈

| 维度 | 工具 | 理由 |
|---|---|---|
| **错误追踪** | **Sentry** | 一等 Next.js 支持。Source-map 感知。按指纹分组未处理错误。追踪客户端 (React Error Boundary) 和服务端 (API Route) 错误。慷慨的免费额度 (5k 错误/月)。 |
| **性能监控** | **Vercel Analytics + Web Vitals** | Vercel 内置。免费。自动按页面路由追踪 FCP, LCP, CLS, INP, TTFB。无需额外 SDK。深度追踪使用 **Sentry Performance** (同一 Sentry SDK)。 |
| **可用性监控** | **Better Stack (原 Better Uptime)** | 独立于 Vercel。从 5 个全球位置每 30s 检查 `/api/health`。Cron 任务心跳监控。免费额度: 3 个监控器, 5 个位置。 |
| **API 用量追踪** | **自定义 Supabase 表 + Vercel Edge Config** | 追踪每个用户、每个端点、每个模型的 token 消耗。存储在 `usage_logs` 表。每日汇总到 `usage_summary`。用于计费、速率限制和成本分析。无外部 SaaS 成本。 |
| **成本追踪** | **Supabase `cost_events` 表 + 周报邮件** | 每次 AI API 调用记录 `{ model, tokens_in, tokens_out, estimated_cost }`。汇总在 Supabase 中。每周 cron 发送成本分解邮件给团队。DeepSeek 和 Anthropic API 控制台用于交叉验证。 |
| **用户分析** | **PostHog (Vercel 自托管)** | 开源。GDPR 友好。追踪功能采用率 (哪些功能被使用, 合同上传→分析→报告的漏斗流失)。Session replay 调试 UX 问题。免费额度: 1M 事件/月。 |
| **数据库监控** | **Supabase Dashboard** (内置) | CPU, 内存, 磁盘 I/O, 连接数, 慢查询, 死锁。Supabase Reports 页面用于查询性能。此规模无需额外工具。 |
| **日志聚合** | **Vercel Logs + Logtail (Better Stack)** | Vercel 内置日志覆盖请求/响应和 `console.*` 输出。Logtail (Better Stack) 接收结构化 JSON 日志用于全文搜索、过滤和告警。免费额度: 1 GB/月, 3 天保留。 |

**为什么不用 Datadog / New Relic：**
- 早期 B2B SaaS 规模下过于昂贵 ($15/主机/月起, 设置复杂)。
- Sentry + Better Stack + PostHog 覆盖所有相同的监控支柱, 成本仅为其 10%。

### 2.2 告警策略

#### P0 —— 紧急 (即时响应, 全时段)

| 触发条件 | 条件 | 通知方式 | 通知对象 |
|---|---|---|---|
| **服务宕机** | Better Stack 检测 `/api/health` 连续 2 次 (60s) 非 200 | **Slack `#critical-alerts`** @channel + **PagerDuty SMS** (或个人开发者的电话) | 值班工程师 (单人则全员) |
| **支付失败激增** | Stripe webhook `invoice.payment_failed` 10 分钟内 > 5 次 | **Slack `#critical-alerts`** + 邮件计费负责人 | 计费/工程负责人 |
| **疑似数据泄露** | RLS 绕过检测 (自定义触发器: `auth.hook` 检测 `storage.objects` 异常访问模式) | **Slack `#critical-alerts`** + 邮件 CTO | CTO, 安全负责人 |
| **Supabase 故障** | Better Stack 检测数据库连接失败 > 2 分钟 | **Slack `#critical-alerts`** @channel | 值班工程师 |
| **数据库磁盘 > 90%** | Supabase 控制台阈值告警 | **Slack `#critical-alerts`** + 邮件 | 值班工程师 |

#### P1 —— 高 (1 小时内, 工作时间)

| 触发条件 | 条件 | 通知方式 | 通知对象 |
|---|---|---|---|
| **AI API 错误 > 5%** | 自定义 Sentry 告警: `DeepSeekError` 或 `AnthropicError` 事件率在 5 分钟窗口内 > 5% | **Slack `#eng-alerts`** + 自动创建 GitHub issue | 后端负责人 |
| **高延迟** | Vercel Analytics: `/api/analyze` 的 p95 响应时间 > 3s 持续 10 分钟 | **Slack `#eng-alerts`** | 后端负责人 |
| **数据库连接池 > 80%** | Supabase 指标: 活跃连接数 > 16 (80% of 20 pool) 持续 5 分钟 | **Slack `#eng-alerts`** | 后端负责人 |
| **Stripe webhook 失败** | Stripe Dashboard: webhook 端点连续 > 3 次非 200 | **邮件** 计费负责人 + **Slack `#eng-alerts`** | 计费负责人 |
| **Vercel 函数超时激增** | Sentry 告警: `FUNCTION_INVOCATION_TIMEOUT` 10 分钟内 > 10 次 | **Slack `#eng-alerts`** | 后端负责人 |

#### P2 —— 中 (24 小时内)

| 触发条件 | 条件 | 通知方式 |
|---|---|---|
| **存储接近上限** | Supabase 存储 > 方案限制的 80% | **Slack `#ops`** + GitHub issue |
| **接近速率限制** | DeepSeek API 返回 429 的次数 1 小时内 > 20 | **Slack `#ops`** |
| **Vercel 带宽 > 80%** | Vercel 控制台告警 | **邮件** 工程团队 |
| **浏览器 JS 错误激增** | Sentry: `unhandledrejection` 或 `Error` 事件率为基线 (7 日均值) 的 2 倍 | **Slack `#frontend`** |
| **登录失败激增** | Supabase Auth: 10 分钟内失败登录尝试 > 50 次 (暴力破解信号) | **Slack `#eng-alerts`** |

#### P3 —— 低 (下一个工作日 / 周度审查)

| 触发条件 | 条件 | 通知方式 |
|---|---|---|
| **异常使用模式** | 周报显示使用量为正常的 2 倍或 0.5 倍 | **每周邮件摘要** |
| **轻微错误** | Sentry 低于阈值的问题, 按指纹分组 | **Sentry 周度摘要邮件** |
| **数据库慢查询** | Supabase Query Performance: > 500ms 的新查询 (不在基线中) | **Supabase 周度报告** |

#### 通知路由汇总

| 渠道 | 用途 |
|---|---|
| **Slack `#critical-alerts`** | P0 (with @channel mention) |
| **Slack `#eng-alerts`** | P1 |
| **Slack `#ops`** | P2 |
| **Slack `#frontend`** | P2 (前端专属) |
| **SMS / 电话** | P0 非工作时间 (通过 PagerDuty 或 Better Stack 值班升级) |
| **邮件** | P2-P3, 周度摘要, Stripe/webhook 通知 |
| **GitHub Issues** | P1-P2 (持续问题自动创建以追踪解决) |

### 2.3 日志策略

#### 日志级别及含义

| 级别 | 何时使用 | 示例 | 生产环境 |
|---|---|---|---|
| **error** | 操作失败, 需人工关注。AI API 耗尽, 数据库连接丢失, Stripe 收费失败。 | `{"level":"error","msg":"DeepSeek API 返回 500","attempt":3,"endpoint":"/v1/chat/completions"}` | **始终记录** |
| **warn** | 降级但尚未致命。重试成功, 降级触发, 接近限制。 | `{"level":"warn","msg":"主力 AI 失败, 降级到 Claude","contractId":"c_xxx"}` | **始终记录** |
| **info** | 关键业务事件。用户注册, 合同分析完成, 报告生成, 付款处理。 | `{"level":"info","msg":"合同分析完成","contractId":"c_xxx","duration_ms":3200,"tokens_used":4500}` | **始终记录** |
| **debug** | 排查详细流程。完整请求参数, 中间 AI 输出, 缓存命中/未命中。 | `{"level":"debug","msg":"条款哈希缓存命中","hash":"sha256:ab12..."}` | **生产环境绝不使用** (在 staging 中使用 `LOGGING_LEVEL=debug`) |

#### 结构化 JSON 日志格式

每行日志必须是单行 JSON 对象, 包含以下标准字段：

```typescript
interface LogEntry {
  // 必填
  level: "debug" | "info" | "warn" | "error";
  msg: string;
  timestamp: string; // ISO 8601

  // 推荐
  userId?: string;
  contractId?: string;
  requestId?: string; // 跨请求生命周期的关联 ID
  duration_ms?: number;

  // AI 专属
  model?: string;
  tokens_in?: number;
  tokens_out?: number;
  estimated_cost_usd?: number;

  // 错误专属
  error?: string; // error.message
  stack?: string; // error.stack
  attempt?: number; // 重试次数

  // 上下文 (任意, 但不含 PII/合同内容)
  [key: string]: unknown;
}
```

#### PII / 数据脱敏 (关键)

**合同内容绝不能记录到日志。** 这是不可协商的底线。合同包含高度敏感的商业信息 (定价、条款、当事方名称、知识产权)。

执行层级：
1. **日志包装器** (`src/lib/logger.ts`): 日志工具在序列化前从日志负载中剥离任何名为 `content`, `text`, `body`, `document`, `file`, 或 `clause_text` 的键。这是安全网 — 开发者一开始就不应将合同内容传入日志。
2. **ESLint 规则**: 自定义规则 (`no-log-contracts`) 标记 `console.log`, `logger.info` 等出现在 `api/analyze/**` 或包含名为 `content`, `document`, `clause` 等的变量的语句。
3. **代码审查门禁**: 每个涉及 AI 或合同代码的 PR 必须在检查清单中审查"是否有合同内容被记录？"
4. **Logtail 入口过滤**: Logtail 中的过滤规则丢弃包含类似合同摘录字段的日志行 (正则匹配法律术语模式作为后备)。

允许记录的合同数据：
- `contractId` (仅 UUID 引用)
- `contract_hash` (SHA-256 去重)
- `file_size_bytes`
- `file_type` (pdf, docx)
- `page_count`
- `analysis_duration_ms`
- `tokens_used`
- `risk_count` (识别的风险数量, 而非风险本身)

#### 日志保留

| 环境 | 工具 | 保留策略 |
|---|---|---|
| 生产环境 | Logtail (Better Stack) | 7 天可搜索, 30 天归档 |
| 生产环境 | Vercel Logs | 1 天实时, 3 天可搜索 |
| Staging | Vercel Logs | 1 天实时 |
| CI | GitHub Actions artifacts | 7 天 |

30 天后日志被清除。长期分析数据 (汇总用量、成本趋势、错误率) 存储在 Supabase 的 `usage_logs` 和 `cost_events` 表中, 这些表从不包含原始合同内容。

### 2.4 仪表盘

#### 实时仪表盘 (Better Stack + Sentry)

通过单一 URL 访问 (Better Stack 状态页 + Sentry 仪表盘书签)：

| 区域 | 指标 | 刷新频率 |
|---|---|---|
| **服务健康** | `/api/health` 响应状态 (所有区域), SSL 到期, 域名到期 | 实时 (30s) |
| **活跃错误** | Sentry issue 流 (最近 1 小时), 按错误类型分组, 按事件数排序 | 实时 |
| **部署** | 最近 10 次 Vercel 部署及状态、耗时和提交信息 | 5 分钟 |
| **AI API 状态** | DeepSeek 可用性, Anthropic 可用性, 错误率, 平均延迟 | 1 分钟 |

#### 日常 / 周度审查仪表盘 (Supabase + 自定义管理页面)

构建为受保护页面 `contractscan.ai/admin/dashboard` (需认证, 仅管理员)：

| 指标 | 查询 | 聚合方式 |
|---|---|---|
| **总合同分析数** | `SELECT COUNT(*) FROM contracts WHERE created_at > now() - interval '24h'` | 过去 24h + 7 天图表 |
| **分析成功率** | `SELECT COUNT(*) FILTER (WHERE status='success') * 100.0 / COUNT(*) FROM analyses WHERE created_at > now() - interval '24h'` | 过去 24h |
| **AI API 成本 (今日)** | `SELECT SUM(estimated_cost_usd) FROM cost_events WHERE created_at > now() - interval '24h'` | 每日, 附 MTD |
| **活跃用户 (DAU)** | `SELECT COUNT(DISTINCT user_id) FROM auth.sessions WHERE ... AND last_refresh > now() - interval '24h'` | 每日 |
| **MRR** | Stripe API: 活跃订阅总和 (排除 canceled, trialing) | 每日 |
| **新注册** | `SELECT COUNT(*) FROM auth.users WHERE created_at > now() - interval '24h'` | 每日 |
| **p95 延迟** | Vercel Analytics: `/api/analyze` 的 p95 `first-byte` | 每小时 |
| **模型使用分布** | `SELECT model, COUNT(*), SUM(tokens_in+token_out) FROM cost_events WHERE created_at > now() - interval '24h' GROUP BY model` | 每日 |
| **缓存命中率** | `cache_hits * 100.0 / (cache_hits + cache_misses)` 来自 `contract_hashes` 表 | 每日 |
| **热门风险类别** | `SELECT risk_category, COUNT(*) FROM risk_findings WHERE created_at > now() - interval '7d' GROUP BY risk_category ORDER BY count DESC LIMIT 10` | 每周 |

---

## 3. 成本管理

### 3.1 基础设施成本估算

#### 上线时 (0-100 活跃用户/月)

| 服务 | 方案 | 月费 | 备注 |
|---|---|---|---|
| **Vercel** | Pro | **$20** | 1 TB 带宽, 1k GB-hours serverless, 6k 构建分钟, 1 并发构建 |
| **Supabase (Prod)** | Team | **$599** | 4 vCPU, 16 GB RAM, 14 天 PITR, 无限速, 50 GB 磁盘 |
| **Supabase (Staging)** | Pro | **$25** | 2 vCPU, 8 GB RAM, 每日备份 |
| **DeepSeek API** | 按量付费 | **$30-150** | ~$0.14/1M 输入 tokens, ~$0.28/1M 输出 tokens。100 用户 × 10 合同/月 × ~5000 tokens/分析 = ~5M tokens/月。80% 缓存命中后降至 ~1M tokens/月。 |
| **Claude API** | 按量付费 (降级) | **$5-20** | 仅降级。约 5% 请求路由到 Claude, 费率 $15/1M 输入, $75/1M 输出。 |
| **Stripe** | 标准 | **~3% 收入** | 支付处理费。按 $49/用户/月, 100 用户, 总收入 = $4,900; Stripe 费 ~$147 |
| **Sentry** | Team | **$0** (免费额度) | 5k 错误/月, 1 GB 附件, 30 天历史。对 < 500 用户足够。 |
| **Better Stack (Uptime + Logtail)** | 免费 | **$0** | 3 个监控器, 5 个位置 (uptime)。1 GB/月日志, 3 天保留 (Logtail)。 |
| **PostHog** | Cloud 免费 | **$0** | 1M 事件/月。100 用户 × ~200 事件/用户 = 20k 事件/月。余量充足。 |
| **Resend (邮件)** | 免费 | **$0** | 100 封/天。此规模下认证 + 事务邮件足够。 |
| **GitHub Actions** | 免费 (公开仓库) / Team | **$0-4** | 3,000 分钟/月 (公开) 或 $4/用户/月 (私有)。 |
| **域名 (contractscan.ai)** | Namecheap/Cloudflare | **$2** | ~$12-15/年 `.ai` TLD |
| **总计** | | **~$650-800/月** | 不含 Supabase Team 方案约 $170。$599 Supabase 方案是此阶段的主要成本。 |

#### 规模化时 (1,000 活跃用户/月)

| 服务 | 方案 | 月费 | 备注 |
|---|---|---|---|
| **Vercel** | Pro→Enterprise 或 Pro+ | **$100-500** | 更高带宽 + 团队席位。Pro+ ($100) 增加 10 TB 带宽, Enterprise (定制) 用于 SSO 和高级安全。 |
| **Supabase** | Team + 计算插件 | **$800-1,200** | Team 基础 ($599) + 计算插件 ($200 for +2 vCPU, +8 GB)。500+ 并发时可能需要 Scale 方案 ($1,199)。 |
| **DeepSeek API** | 按量付费 | **$150-600** | 1,000 用户 × 10 合同 × 5k tokens = 50M tokens。80% 缓存 → 10M tokens = ~$30。但重度用户会推高此数字。保守预算 $200-500。 |
| **Claude API** | 按量付费 (降级) | **$30-100** | 5% 降级率, 按比例放大。 |
| **Stripe** | 标准 | **~3% 收入** | 1,000 用户 × $49 = $49,000; 费用 ~$1,470 |
| **Sentry** | Team ($26/月) | **$26** | 超出免费额度错误预算。 |
| **Better Stack** | 按量付费 | **$50-100** | 更多监控器, 更多日志量。 |
| **PostHog** | Cloud ($0.00031/event) | **$60** | 规模化时 ~200k 事件/月 = ~$62 |
| **Resend** | Growth ($20/月) | **$20** | 更高邮件量。 |
| **GitHub Actions** | Team | **$16** | 4 席位 × $4 |
| **总计** | | **~$1,300-2,600/月** | |

#### 单位经济目标

按 $49/用户/月, 100 用户 = $4,900 MRR, 1,000 用户 = $49,000 MRR。
100 用户时基础设施约占收入的 13-16%；1,000 用户时约 3-5%。
这对 B2B SaaS 是健康的。目标是基础设施成本低于收入的 15%。

### 3.2 成本优化策略

#### 1. AI 响应缓存 (最高影响 — 80% 成本降低)

相同合同条款很常见 (标准 NDA, 模板条款)。我们在分析前对每条条款做哈希：

```typescript
// src/lib/cache/clause-cache.ts
import { createHash } from "crypto";

function clauseHash(clauseText: string): string {
  // 归一化空白、小写、去除标点以实现模糊匹配
  const normalized = clauseText.toLowerCase().replace(/\s+/g, " ").trim();
  return createHash("sha256").update(normalized).digest("hex");
}

async function analyzeClause(clauseText: string): Promise<Analysis> {
  const hash = clauseHash(clauseText);

  // 检查缓存 (Supabase 表: clause_cache)
  const cached = await supabase
    .from("clause_cache")
    .select("analysis_result")
    .eq("clause_hash", hash)
    .single();

  if (cached.data) {
    logger.info({ msg: "缓存命中", hash: hash.slice(0, 8) });
    return cached.data.analysis_result;
  }

  // 未命中 -- 调用 AI, 存储结果
  const result = await callAI(clauseText);
  await supabase.from("clause_cache").insert({
    clause_hash: hash,
    clause_length: clauseText.length,
    analysis_result: result,
    model: modelUsed,
    created_at: new Date().toISOString(),
  });

  return result;
}
```

- 缓存键为归一化条款文本的 SHA-256。
- 存储在专用 `clause_cache` Supabase 表中 (不用 Redis, 避免增加服务依赖)。
- 定期清理: 删除 90 天前且命中次数 < 3 的条目。
- 预期命中率: 标准合同条款 60-80%。

#### 2. 峰值请求队列

对于突发使用 (如批量分析 50 份合同), 使用基于数据库的简单内存队列：

```typescript
// 每个用户最多 3 个并发 AI 分析请求。
// 额外请求排队到 `analysis_queue` 表。
// Vercel Cron 任务 (每 30s) 处理队列:

// POST /api/cron/process-queue
export async function GET() {
  const pending = await supabase
    .from("analysis_queue")
    .select("*")
    .eq("status", "pending")
    .order("created_at", { ascending: true })
    .limit(10);

  // 逐个处理, 遵守每用户并发限制
  // ...
}
```

这防止了：
- 突发成本激增 (队列以受控速率处理)。
- DeepSeek/Anthropic API 频率限制耗尽。
- 一个用户批量分析时其他用户体验下降。

#### 3. Token 用量优化

- **System prompt 缓存**: 缓存 system prompt 哈希, 跳过多轮分析中重复发送相同 system prompt。(DeepSeek 无论如何对输入 tokens 收费。)
- **Temperature = 0**: 对于合同分析 (确定性任务), 设置 temperature 为 0。这消除了因不一致输出导致的重试, 并使缓存真正有效 (相同输入 → 相同输出)。
- **裁剪合同摘录**: 仅向 AI 发送相关条款, 而非完整合同。预处理步骤通过正则按章节标题提取条款, 每条条款发送 ~500-1500 tokens 而非整个合同的 ~10,000+。
- **批量分析**: 将相关条款分组 (如跨多份合同的所有责任限制条款) 到单次 AI 调用中, 减少每次请求的开销。
- **禁用响应流式传输**: 对于分析 (需要完整结构化输出来解析), 禁用流式传输以避免 SSE 处理开销。

#### 4. Supabase 连接池

- PgBouncer 使用 **transaction 模式** (非 session)。Vercel serverless 函数 打开 → 执行 → 关闭。Transaction 池化将许多短生命周期的 serverless 连接复用到少量持久数据库连接上。
- 起始池大小 20。监控 PgBouncer 管理控制台中的 "wait count" 指标。如果 wait count > 0 持续, 增加池大小。
- Prepared statements 在 transaction 模式下禁用 (PgBouncer 限制)。这没问题 — Next.js serverless 冷启动意味着 prepared statements 无论如何不会跨调用存活。

#### 5. Vercel 成本控制

- **Edge Config** 用于功能开关和速率限制计数器 (读取免费, 写入便宜)。避免每次请求的速率限制检查都查数据库。
- **ISR (增量静态再生)** 用于营销页面 (`/`, `/pricing`, `/blog/*`) 以提供完全静态缓存页面。
- **Edge Middleware** 用于 auth 检查和 locale 检测 (在 CDN 边缘运行, 无冷启动)。
- **消费上限** 在 Vercel 计费中设置以防止 DDoS 或无限循环导致的失控成本。
- **函数 maxDuration** 对 `/api/analyze` 上限 120s, 其他路由 60s。超出的函数被终止并记录日志, 防止无限计费。

---

## 4. 安全加固

### 4.1 基础设施安全

#### Vercel

| 控制项 | 配置 |
|---|---|
| **环境变量加密** | 所有环境变量静态加密。Vercel 使用 AES-256-GCM。访问受 Vercel 账户权限控制。 |
| **部署保护** | Vercel Deployment Protection: Preview 部署需要 Vercel Authentication (OTP) 或共享密码。生产部署是公开的。 |
| **分支保护** | GitHub 分支保护规则: `main` 需要 1 个批准审查 + 所有 CI 检查通过。禁止直接推送。 |
| **团队访问** | Vercel 团队: 工程人员为 "Member" (可部署但不可管理计费/团队)。CTO 为 "Owner"。无共享账户。 |
| **API token 范围** | Vercel tokens 按用例创建且范围最小: CI token = 仅部署; 本地开发 token = 读取环境变量 + 部署预览。 |
| **DDoS 防护** | Vercel 全球 CDN (类 Cloudflare) 在边缘吸收 DDoS。应用层添加速率限制 (Next.js middleware)。 |

#### Supabase

| 控制项 | 配置 |
|---|---|
| **网络限制** | Team 方案不可用 (需要 Enterprise)。缓解措施: 所有表启用 RLS, service role key 严格受控。 |
| **SSL 强制** | 默认强制 SSL。直连需要 `sslrootcert`。Pooler 端点 (端口 6543) 使用 SSL。 |
| **RLS (行级安全)** | **每张表** 启用 RLS。默认情况下用户只能读写自己的行 (`auth.uid() = user_id`)。例外: `clause_cache` (公开读), `risk_categories` (仅管理员写)。 |
| **MFA 强制** | Supabase 控制台: 所有访问 Supabase Dashboard 的团队成员必须启用 MFA。 |
| **API key 轮换** | `SUPABASE_SERVICE_ROLE_KEY` 每季度轮换或疑似暴露时立即轮换。`SUPABASE_ANON_KEY` 泄露时轮换。 |
| **审计日志** | `supabase.audit` 扩展启用。将所有 DDL 变更和数据访问模式记录到专用 `audit_logs` 表。 |

#### API Keys (DeepSeek, Anthropic, Stripe)

| 控制项 | 配置 |
|---|---|
| **轮换策略** | 每 90 天轮换 (每季度)。团队成员离职或疑似暴露时立即轮换。 |
| **最小权限** | DeepSeek: API key 限定 `/v1/chat/completions`。Anthropic: API key 限定 `Messages API`。Stripe: 限定所需资源的 `write` 权限 (subscriptions, customers, invoices)。 |
| **消费上限** | DeepSeek: 月消费上限 $500 (在 DeepSeek 控制台配置)。Anthropic: 月消费上限 $200。80% 时告警。 |
| **存储** | Keys 仅存储在 Vercel 环境变量 (加密) 和 GitHub Actions secrets (加密)。绝不在源代码、`.env` 文件或本地机器中 (`.env.local` 在 `.gitignore` 中除外)。 |
| **访问日志** | Supabase `api_key_usage` 表记录每次 AI API 调用, 包含时间戳、模型、token 数量, 但 **不包含** API key 本身。日志为不可变追加写入。 |

### 4.2 数据保护

#### 备份策略

```
┌─────────────────────────────────────────────────────┐
│                 备份计划                              │
│                                                      │
│  生产环境 (Supabase):                                 │
│    每日:    04:00 UTC — 逻辑备份 (pg_dump)           │
│             保留 30 天                                │
│    WAL:     连续 — 14 天 PITR 窗口                    │
│                                                      │
│  跨云 (每周):                                         │
│    导出     pg_dump → 压缩 → S3 (us-east-2)          │
│    保留     90 天                                     │
│                                                      │
│  Staging:                                             │
│    每日:    04:00 UTC — 逻辑备份                      │
│    保留     7 天                                      │
│    PITR:    未配置 (节省成本)                          │
│                                                      │
│  验证:                                                │
│    每月:   恢复到临时 Supabase 项目                   │
│            运行完整性检查:                             │
│              - 表数量匹配                             │
│              - 用户数量匹配                           │
│              - 抽样查询正确性                         │
│              - RLS 策略完整                           │
│    每季度: 完全恢复 + 冒烟测试                        │
└─────────────────────────────────────────────────────┘
```

#### 灾备计划

| 参数 | 目标 | 理由 |
|---|---|---|
| **RPO (恢复点目标)** | < 1 小时 | 最坏情况: 事故前最后 WAL 段 + 24 小时前的日备份。典型情况: 最后 WAL 段 (秒级)。 |
| **RTO (恢复时间目标)** | < 4 小时 | 所需时间: 检测事故 (5 min) → 决定恢复 (15 min) → 配置新 Supabase 项目 (10 min) → 恢复备份 (1-3 小时, 取决于数据库大小) → 验证完整性 (30 min) → DNS 切换 (5 min, TTL 300s) → 监控。 |

**恢复操作手册 (摘要):**
1. 确认事故不是 Vercel/部署问题 — 检查 Better Stack, Vercel 控制台, Sentry。
2. 如果 Supabase 是根因而服务确认宕机:
   a. 在 Slack `#critical-alerts` 和状态页公告事故。
   b. 在同区域 (us-east-1) 创建新 Supabase 项目。
   c. 从最近备份恢复: Supabase Dashboard → Database → Backups → Restore。
   d. 运行 Schema 验证脚本 (`pnpm db:verify`)。
   e. 更新 Vercel 环境变量 (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY`, `SUPABASE_DB_PASSWORD`) 并重新部署。
   f. 冒烟测试验证。
   g. 如果项目 URL 变了, 更新 DNS (理想情况下从一开始就使用 CNAME 以避免此问题)。
   h. 公告解决。

#### 数据加密

| 层级 | 加密方式 | 备注 |
|---|---|---|
| **静态 — Supabase** | AES-256 (Supabase 管理) | Supabase 加密 AWS EBS 卷上的所有静态数据。 |
| **静态 — Vercel** | AES-256-GCM (环境变量), 加密 KV (Edge Config) | Vercel 加密所有环境变量和 Edge Config 值。 |
| **传输中 — 全部** | TLS 1.3 | Vercel → 浏览器, Vercel → Supabase, Vercel → AI API, 全部强制。 |
| **传输中 — Supabase** | TLS 1.3 + SSL 证书 | Supabase 强制所有数据库连接使用 SSL。 |
| **应用层加密** | 上线时不实现 | 存储在 `contracts` bucket (Supabase Storage) 中的合同内容不做额外应用层加密。这是有意为之: 标准合同不属于 PCI/HIPAA 数据; 密钥管理 + 加密开销的合规负担在此阶段不合理。需要零知识加密的企业客户 (平台自身也无法读取合同) 会证明这项投资的价值。 |

#### 数据删除 (GDPR / 删除权)

```sql
-- 存储过程: full_delete_user(p_user_id UUID)
-- 从管理后台或 API 端点调用
CREATE OR REPLACE FUNCTION full_delete_user(p_user_id UUID) RETURNS void AS $$
BEGIN
  -- 1. 从存储中删除上传的合同
  DELETE FROM storage.objects WHERE bucket_id = 'contracts'
    AND (storage.foldername(name))[1] = p_user_id::text;
  DELETE FROM storage.objects WHERE bucket_id = 'exports'
    AND (storage.foldername(name))[1] = p_user_id::text;

  -- 2. 删除分析结果
  DELETE FROM risk_findings WHERE contract_id IN
    (SELECT id FROM contracts WHERE user_id = p_user_id);
  DELETE FROM analyses WHERE contract_id IN
    (SELECT id FROM contracts WHERE user_id = p_user_id);
  DELETE FROM contracts WHERE user_id = p_user_id;

  -- 3. 删除用量和计费数据
  DELETE FROM usage_logs WHERE user_id = p_user_id;
  DELETE FROM usage_summary WHERE user_id = p_user_id;
  DELETE FROM cost_events WHERE user_id = p_user_id;

  -- 4. 删除资料和认证
  DELETE FROM user_profiles WHERE user_id = p_user_id;
  DELETE FROM auth.users WHERE id = p_user_id;

  -- 5. 删除 Stripe customer
  -- (由应用代码调用 Stripe API 处理)
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

- 用户可在应用设置页面请求删除 (自助服务)。
- 管理员可从管理后台执行删除。
- 硬删除 (非软删除/匿名化) 按 GDPR 要求 — 所有个人数据被移除。
- 账单/发票记录保留 30 天宽限期 (财务记录法律要求)。
- 删除审计日志记录删除事件, 包含时间戳和发起操作的管理员/用户 (不含被删除数据)。

### 4.3 合规

#### GDPR (欧洲用户)

| 要求 | 实施方案 |
|---|---|
| **同意** | Cookie 同意横幅 (通过 `react-cookie-consent` 或类似工具)。分析 (PostHog)、营销邮件和功能 Cookie 的细粒度同意。 |
| **数据处理协议 (DPA)** | 在 `/legal/dpa` 提供。Supabase 的 DPA 覆盖存储在我们 Supabase 项目上的数据。Vercel 的 DPA 覆盖托管。两者均符合 GDPR。 |
| **访问权** | 用户可从 Settings → Data Export 导出其所有数据为 JSON/PDF。 |
| **删除权** | `full_delete_user()` 存储过程 (见上文)。通过 Settings → Account 自助删除。 |
| **数据可移植性** | 导出端点: `GET /api/user/export` 返回所有合同、分析和资料数据的 ZIP 包。 |
| **数据泄露通知** | 按 GDPR 第 33 条, 72 小时内通知受影响用户和相关监管机构。 |
| **数据保护官 (DPO)** | 员工 < 250 人时非必需。指定隐私联系人 (CTO) 并在 `/privacy` 公布。 |
| **DPIA (数据保护影响评估)** | 处理特殊类别数据前执行。合同风险数据不属于特殊类别, 但 DPIA 仍是良好实践 — 保留在案。 |
| **跨境传输** | Supabase (AWS us-east-1) 位于美国。DPA 中的标准合同条款 (SCCs) 涵盖 EU-US 数据传输 (依据 EU-US Data Privacy Framework)。 |

#### 中国网络安全法 (CSL)

由于产品服务中国用户并收集合同数据, CSL 可能适用。

| 要求 | 实施方案 |
|---|---|
| **数据本地化** | 如果服务处理中国公民的"重要数据"或"个人信息", 可能需在中国境内存储数据。对于 B2B 合同分析工具, 上线时此可能性低 (合同属于 B2B, 非个人)。监控: 如果 50+ 中国企业客户, 需与有中国执业资格的律师重新评估。 |
| **用户同意** | 注册时明确同意数据处理 (复选框, 非预勾选, 附带隐私政策链接)。 |
| **安全评估** | 处理超过 100 万个人信息时需进行网络安全审查。当前规模不适用, 但需追踪。 |
| **跨境传输** | 如果适用中国数据本地化: 使用中国区域 Supabase 项目 (Supabase 目前不支持 — 替代方案: 在阿里云香港自托管 Supabase)。后备方案: PIPL 下的合同保障和基于同意的传输。 |
| **实名验证** | CSL 要求互联网服务进行实名验证。Supabase Auth 不原生支持中国身份证验证。目前 email + 密码加邮箱验证满足基本要求。对于中国企业客户, 集成微信开放平台或阿里云实名认证。 |

**建议:** 以上 CSL 分析仅供规划参考。在服务中国企业客户前, 需聘请有中国执业资格的律师。

#### 美国 / 通用

| 要求 | 实施方案 |
|---|---|
| **服务条款** | 托管在 `/terms`。涵盖账户责任、可接受使用、IP 所有权 (用户拥有合同; 我们拥有分析方法论)、责任限制、管辖法律。 |
| **隐私政策** | 托管在 `/privacy`。涵盖收集的数据、使用方式、共享对象 (子处理者: Supabase, Vercel, DeepSeek, Anthropic, Stripe, Resend, Sentry, PostHog)、数据保留、用户权利。 |
| **子处理者列表** | 在 `/legal/subprocessors` 公布, 附每个子处理者的 DPA 和安全页面链接。 |
| **SOC 2** | 目标第 2 年 (非上线时)。Supabase 和 Vercel 已符合 SOC 2, 这简化了我们的 SOC 2 审计。 |
| **CCPA (加州)** | 隐私政策包含 CCPA 通知。页脚放置 "Do Not Sell My Personal Information" 链接。我们不出售数据, 但链接是合规必需。 |

---

## 5. 上线检查清单

### 上线前 (2 周前)

#### 安全

- [ ] **SSL/TLS 已验证**: 所有域名 (contractscan.ai, staging.contractscan.ai, www.contractscan.ai → 重定向) 强制 HTTPS。通过 `curl -I https://contractscan.ai` 检查。
- [ ] **CSP 头已部署**: Content-Security-Policy 头使用 nonce-based script-src。通过 Mozilla Observatory 测试 (目标评分: A+)。
- [ ] **安全头已验证**: HSTS (max-age=31536000, preload), X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy 在每个响应中都存在。
- [ ] **速率限制已启用**: API 路由受 `rate-limit.ts` 中间件保护。限制: `/api/analyze` 100 req/min, 其他 `/api/*` 300 req/min, `/api/auth/*` 20 req/min。429 响应包含 `Retry-After` 头。
- [ ] **CORS 已配置**: 仅允许 `contractscan.ai` 和 `staging.contractscan.ai` 来源。
- [ ] **RLS 已验证**: 确认所有 Supabase 表启用 RLS。运行 `supabase db verify-rls` 脚本。
- [ ] **Service role key 审计**: `grep -r "SUPABASE_SERVICE_ROLE_KEY" --include="*.{ts,tsx}" src/` — 确认仅在服务端代码 (API routes, Server Actions) 中使用, 绝不暴露给客户端。
- [ ] **API keys 已轮换**: 生成全新的 DeepSeek, Anthropic, Stripe, Resend 生产 API keys。旧 keys (开发期间使用的) 已撤销。
- [ ] **环境变量已审计**: Vercel 生产项目中无测试/staging keys。`vercel env ls production` 逐一验证。
- [ ] **Stripe webhook 已测试**: 所有 webhook 事件 (`checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_succeeded`, `invoice.payment_failed`) 在 staging 中正确接收和处理。

#### 数据

- [ ] **备份已验证**: 将最近生产备份恢复至全新 Supabase 项目。运行 `db:verify` 脚本。确认所有表、数据、索引和 RLS 策略完整。
- [ ] **PITR 已测试**: 执行 1 小时前的 Point-in-Time 恢复。验证数据一致性。
- [ ] **数据删除已测试**: 对测试用户执行 `full_delete_user()`。验证 `auth.users`, `contracts`, `storage.objects`, `cost_events`, `usage_logs` 中的所有痕迹已移除。
- [ ] **导出已测试**: 在 staging 中对测试用户触发 `/api/user/export`。验证 ZIP 包含所有合同和分析结果。

#### 性能

- [ ] **负载测试**: 使用 `k6` 模拟 100 并发用户上传合同和触发分析。目标: p95 响应时间 < 5s, 0% 错误率。
  ```bash
  # k6 脚本示例 (src/tests/load/contract-analysis.js)
  k6 run --vus 100 --duration 5m src/tests/load/contract-analysis.js
  ```
- [ ] **冷启动已测量**: 部署新版本并立即访问 `/api/health` 和 `/api/analyze` (用小型测试合同)。测量冷启动延迟。预期: 健康检查 < 500ms, 分析 < 3s (首次调用, 冷启动)。
- [ ] **AI API 延迟已分析**: DeepSeek 对典型合同条款 (500-1500 tokens) 的平均响应时间 < 5s。Claude Opus 4.7 降级 < 15s。在操作手册中记录基线。
- [ ] **数据库查询计划已审查**: 对前 10 个最频繁查询执行 `EXPLAIN ANALYZE`。全部应使用索引。表中超过 1,000 行不应有顺序扫描。
- [ ] **资源已优化**: 所有图片使用 `next/image` 含 width/height。字体经子集化和 `font-display: swap`。CSS 已 purged (Tailwind JIT)。首页和 Dashboard 的 Lighthouse 评分 >= 90 (桌面端)。

#### 功能

- [ ] **Auth 流程已测试**: 注册 (邮箱 + OAuth), 邮箱验证, 登录, 密码重置, 会话刷新, 登出, 账户删除。中英文双语测试。
- [ ] **Stripe 结账**: 在 Stripe 测试模式中测试订阅创建、升级、降级、取消、续订。
- [ ] **合同上传**: 测试 PDF, DOCX, TXT, PNG (via OCR)。测试边界值文件: 0 bytes, 25 MB, 25 MB+1 byte (应拒绝)。测试非合同文件 (随机二进制) — 应优雅报告 "无法解析合同"。
- [ ] **AI 分析**: 使用标准合同测试, 产生预期风险类别。测试空文档。测试非法律文本。测试超长合同 (> 100 页)。全部应返回连贯结果或优雅错误。
- [ ] **降级测试**: 在 staging 中, 设置 `DEEPSEEK_API_KEY` 为无效。验证 Claude 降级在 3 秒内触发。验证两者均失败时用户看到清晰错误消息 (非白屏)。
- [ ] **多语言**: 提交英文和中文合同。验证分析结果语言正确。UI 语言跨会话保持。
- [ ] **多租户隔离**: 用户 A 上传合同。用户 B 无法通过直接 URL 操作、使用用户 B token 的 API 调用或 Supabase 查询查看用户 A 的合同。需显式测试。

#### 监控

- [ ] **Sentry 已连接**: 验证客户端和服务端的未处理异常在 5 秒内出现在 Sentry Dashboard。Source maps 正确上传。
- [ ] **Better Stack (uptime) 已配置**: `/api/health` 从 5 个全球位置监控。告警规则已配置。
- [ ] **Better Stack (logtail) 正在接收**: 结构化 JSON 日志流入。搜索和告警规则已配置。
- [ ] **Slack 频道已创建**: `#critical-alerts`, `#eng-alerts`, `#ops`, `#frontend`, `#deploy-notifications`。Webhooks 已配置。
- [ ] **PagerDuty (或替代品) 已测试**: 发送测试告警。确认 2 分钟内收到 SMS/电话。
- [ ] **值班轮换已定义**: 上线后前 2 周谁值班？排班表已公布。升级路径已记录。

#### 文档

- [ ] **操作手册已完成**: 记录以下恢复流程: Supabase 故障, Vercel 故障, AI API 故障, Stripe 故障, 数据损坏, 安全事故。存储在 Notion/内部 Wiki, 非代码仓库。
- [ ] **API 文档**: `/api/health`, `/api/analyze`, `/api/user/export`, `/api/admin/*` 端点已记录。
- [ ] **架构图**: 当前架构图含所有服务、数据流和信任边界。已更新以反映生产选择。
- [ ] **入职指南**: 新工程师设置本地开发环境、运行测试和部署的说明。

#### 法律与商务

- [ ] **服务条款已发布**: 定制 ToS (非模板), 经法律顾问审查, 在 `/terms` 可访问。
- [ ] **隐私政策已发布**: 定制隐私政策涵盖所有子处理者, 在 `/privacy` 可访问。GDPR, CCPA 和 CSL 考虑已涵盖。
- [ ] **DPA 可获取**: 数据处理协议模板在 `/legal/dpa` 供企业客户使用。
- [ ] **子处理者列表已发布**: 在 `/legal/subprocessors` 可访问。
- [ ] **Cookie 同意横幅**: 已部署且功能正常。PostHog 仅在同意后加载。
- [ ] **Stripe 税务已配置**: 适用地区税率已配置 (美国销售税, 欧盟 VAT)。
- [ ] **支持渠道就绪**: 邮件 (`support@contractscan.ai`), 应用内聊天插件 (Crisp 或 Intercom 基础版), Discord 社区 (可选)。

### 上线日

- [ ] **部署生产**: 合并 `staging` → `main`。验证 Vercel 生产部署成功。
- [ ] **冒烟测试通过**: 对生产环境运行冒烟测试脚本:
  ```bash
  # curl 健康检查, auth, 上传小型合同, 分析, 验证结果
  pnpm smoke:prod
  ```
- [ ] **Stripe 生产模式**: 将 Stripe 从测试模式切换到生产模式。更新 Vercel 生产环境中的 `STRIPE_SECRET_KEY` 和 `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`。
- [ ] **Webhook 端点已更新**: Stripe webhook 端点指向 `https://contractscan.ai/api/webhooks/stripe` (生产模式)。
- [ ] **DNS 已验证**: `contractscan.ai` 解析到 Vercel IP。`dig contractscan.ai` + `curl -I https://contractscan.ai`。
- [ ] **监控活跃**: 打开 Better Stack Dashboard 和 Sentry, 确认数据流入。
- [ ] **Slack 公告**: 发布上线通知, 附 Dashboard 链接。

### 上线后 (前 48 小时)

- [ ] **监控 Sentry**: 观察错误激增。立即调查每种新错误类型。
- [ ] **监控成本**: 检查 DeepSeek 和 Anthropic API 控制台的消费情况。验证成本估算与实际一致。
- [ ] **用户反馈渠道**: 监控支持邮件和聊天插件。2 小时内回复所有消息。
- [ ] **性能检查**: Vercel Analytics — 确认 `/api/analyze` 的 p95 < 5s。检查各类 5xx 错误。
- [ ] **数据库指标**: Supabase Dashboard — 确认 CPU < 30%, 连接数 < 50% 池, 磁盘 < 30%。

### 上线后 (前 2 周)

- [ ] **首次备份恢复**: 提前执行每月备份验证。确认恢复正常。
- [ ] **周度成本审查**: 将实际成本与估算比较。如果 AI 成本超出预期, 调整缓存策略。
- [ ] **用户访谈**: 与前 5 名付费客户交流。了解他们的体验、痛点和改进建议。
- [ ] **安全审查**: 对整个代码库运行 `security-reviewer` agent。处理所有 HIGH 或 CRITICAL 发现。
- [ ] **性能审查**: 分析 Vercel Analytics 中的慢路由。优化最慢的一个。
- [ ] **重新负载测试**: 用真实数据和真实使用模式, 在 100 VUs 重新运行负载测试。与上线前基线对比。
- [ ] **记录经验教训**: 什么出了问题？什么令人意外？我们会做哪些不同的事？更新操作手册。

---

## 附录 A: 目录结构 (DevOps 相关)

```
/
├── .github/
│   ├── workflows/
│   │   └── ci-cd.yml              # CI/CD 流水线 (第 1.6 节)
│   └── dependabot.yml             # 自动依赖更新
│
├── supabase/
│   ├── migrations/                # 数据库迁移 (检入)
│   ├── seed.sql                   # 开发种子数据
│   └── config.toml                # Supabase CLI 配置
│
├── src/
│   ├── lib/
│   │   ├── logger.ts              # 结构化 JSON 日志 (含 PII 脱敏)
│   │   ├── rate-limit.ts          # 速率限制中间件
│   │   ├── cache/
│   │   │   └── clause-cache.ts    # 条款哈希 + 缓存逻辑
│   │   └── ai/
│   │       ├── deepseek.ts        # DeepSeek API 客户端
│   │       ├── claude.ts          # Claude API 客户端
│   │       └── fallback.ts        # 降级编排器
│   │
│   ├── app/
│   │   ├── api/
│   │   │   ├── health/route.ts           # GET /api/health
│   │   │   ├── analyze/route.ts          # POST /api/analyze
│   │   │   ├── cron/
│   │   │   │   ├── daily-db-cleanup/     # Vercel Cron 任务
│   │   │   │   ├── weekly-usage-report/
│   │   │   │   └── stripe-sync/
│   │   │   └── webhooks/
│   │   │       └── stripe/route.ts       # Stripe webhook 处理
│   │   ├── admin/
│   │   │   └── dashboard/page.tsx        # 管理后台
│   │   └── legal/
│   │       ├── terms/page.tsx
│   │       ├── privacy/page.tsx
│   │       └── dpa/page.tsx
│   │
│   └── tests/
│       ├── load/
│       │   └── contract-analysis.js      # k6 负载测试脚本
│       └── e2e/
│           └── specs/                    # Playwright E2E 测试
│
├── vercel.json                   # Vercel 配置 (第 1.3 节)
├── sentry.config.ts              # Sentry 配置
├── sentry.client.config.ts       # 客户端 Sentry
├── sentry.server.config.ts       # 服务端 Sentry
├── sentry.edge.config.ts         # Edge 中间件 Sentry
└── next.config.ts                # Next.js 配置 (含 Sentry 插件)
```

---

## 附录 B: 紧急联系 & 链接

| 资源 | URL |
|---|---|
| **Vercel Dashboard** | https://vercel.com/contractscan-ai |
| **Supabase Dashboard** | https://supabase.com/dashboard/project/contractscan-prod |
| **Stripe Dashboard** | https://dashboard.stripe.com |
| **DeepSeek Dashboard** | https://platform.deepseek.com |
| **Anthropic Console** | https://console.anthropic.com |
| **Sentry** | https://sentry.io/organizations/contractscan-ai |
| **Better Stack (Uptime)** | https://betterstack.com/team/contractscan-ai/monitors |
| **Better Stack (Logtail)** | https://logtail.com/team/contractscan-ai |
| **PostHog** | https://app.posthog.com/project/contractscan |
| **Resend** | https://resend.com/overview |
| **GitHub 仓库** | https://github.com/contractscan-ai/contractscan |

---

## 变更日志

| 日期 | 版本 | 作者 | 变更 |
|---|---|---|---|
| 2026-05-23 | 1.0 | DevOps Design | 初始完整 DevOps & 部署策略 |
