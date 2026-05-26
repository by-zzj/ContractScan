# ContractScan AI — 智能合同风险分析平台

AI-powered contract risk analysis SaaS. Upload PDF/DOCX contracts, AI analyzes clauses one by one, assigns risk levels across 13 categories, and provides modification suggestions.

## 功能特性

- **多格式支持** — PDF、DOCX 合同文件上传（最大 20MB）
- **AI 风险分析** — 逐条扫描，按 13 个类别归类风险，SHA-256 缓存命中率 60%+
- **四级风险评分** — 高风险 / 中风险 / 低风险 / 提示，总评分 0-100
- **修改建议** — AI 给出修改方向与建议替代条款文本
- **团队协作** — 工作空间、成员角色（Owner/Admin/Member/Viewer）、邮件邀请
- **订阅计费** — Free/Pro/Enterprise 三级，Stripe 支付
- **审计日志** — 完整操作记录，可追溯
- **可打印报告** — 风险分析报告导出
- **双语支持** — 中文 / 英文界面

## 技术架构

```
frontend/   → Next.js 16 (App Router, TypeScript 5, Tailwind CSS 4, shadcn/ui)
backend/    → Spring Boot 3.3 + Maven 多模块 + MySQL 8.0 + MyBatis-Plus 3.5.7 + MinIO
```

| 层 | 技术 |
|---|---|
| 前端框架 | Next.js 16 (App Router, Turbopack) |
| 前端语言 | TypeScript 5 |
| 样式 | Tailwind CSS 4 + shadcn/ui (Radix UI) |
| 状态管理 | Zustand 5 + TanStack React Query 5 |
| 表单 | React Hook Form 7 + Zod 3 |
| 后端框架 | Spring Boot 3.3 |
| 后端语言 | Java 17 |
| 构建工具 | Maven 多模块 |
| 数据库 | MySQL 8.0 |
| ORM | MyBatis-Plus 3.5.7 |
| 认证 | JWT (BCrypt-12, Bearer Token) |
| 存储 | MinIO (S3 兼容) |
| AI | DeepSeek Chat (主) + Anthropic Claude (降级) |
| 支付 | Stripe Checkout + Webhooks |
| 邮件 | Resend |
| 数据库迁移 | Flyway |
| 图表 | Recharts |
| 测试 | Vitest + Playwright (前端) / JUnit 5 + Mockito (后端) |

## 后端架构

Maven 多模块，自底向上分层：

| 模块 | 职责 |
|---|---|
| `contract-scan-common` | 枚举、DTO（`ApiResponse`）、异常（`AppException`）、工具类 |
| `contract-scan-domain` | 实体类 + MyBatis-Plus Mapper 接口（纯注解驱动，无 XML） |
| `contract-scan-service` | 业务逻辑：auth、workspace、contract、analysis/ai、subscription、audit、dashboard、file、email、usage、ratelimit |
| `contract-scan-web` | Controller、Spring Security 配置、JWT Filter、AOP 工作空间鉴权、全局异常处理、Flyway 迁移 |

### 关键约定

- **实体**: `@TableName`、`@TableId(type = IdType.ASSIGN_UUID)`、`@TableLogic`（软删除）、`@TableField`
- **依赖注入**: 构造器注入（无 `@Autowired` 字段注入）
- **API 响应信封**: `ApiResponse<T>` record — `ApiResponse.ok(data)` / `ApiResponse.collection(list, total, page, size)` / `ApiResponse.error(status, code, message)`
- **错误处理**: `AppException` 由 `GlobalExceptionHandler` 统一捕获，绝不向客户端暴露堆栈
- **JWT 认证**: `JwtAuthFilter` → `JwtTokenProvider` → SecurityContext，公开端点白名单在 `SecurityConfig`
- **工作空间鉴权**: `@RequireWorkspaceRole` 注解 + `WorkspaceAuthAspect` AOP

## 项目结构

```
ContractScan/
├── frontend/                          # Next.js 16 前端（纯前端，调用 Spring Boot API）
│   ├── src/
│   │   ├── app/
│   │   │   ├── (auth)/                # 登录、注册、忘记密码（公开）
│   │   │   ├── (dashboard)/           # 合同、上传、仪表盘、工作空间、设置（需登录）
│   │   │   ├── invite/[token]/        # 工作空间邀请接受（公开）
│   │   │   └── pricing/               # 定价页（公开）
│   │   ├── components/
│   │   │   ├── auth/                  # 认证组件
│   │   │   ├── contracts/             # 合同组件（ClauseCard、RiskBadge、CommentThread 等）
│   │   │   ├── dashboard/             # 图表组件
│   │   │   ├── layout/                # DashboardShell、Sidebar、Header
│   │   │   ├── onboarding/            # 新手引导
│   │   │   ├── ui/                    # shadcn/ui 基础组件
│   │   │   └── workspace/             # 工作空间组件
│   │   ├── hooks/                     # useAuth、useContracts、useUpload
│   │   ├── lib/
│   │   │   ├── ai/                    # AI 客户端 + 熔断器
│   │   │   ├── analysis/              # 分析流水线 + 条款分块
│   │   │   ├── api/                   # API 客户端（JWT 管理、自动刷新、authFetch）
│   │   │   └── parsers/               # PDF/DOCX 解析器
│   │   └── types/                     # TypeScript 类型定义 + Zod Schema
│   └── docs/                          # 设计文档
│
├── backend/
│   ├── contract-scan-common/          # 公共模块
│   ├── contract-scan-domain/          # 实体 + Mapper
│   ├── contract-scan-service/         # 业务逻辑
│   ├── contract-scan-web/             # Controller + Security + Flyway
│   │   └── src/test/                  # 契约测试（25 个，全部通过）
│   ├── docker-compose.yml             # MySQL 8.0 + MinIO
│   └── mvnw                           # Maven Wrapper
│
└── docs/                              # 项目级文档
    ├── backend-api-list.md            # 后端 38 个 API 端点清单
    ├── frontend-api-calls.md          # 前端 31 个 API 调用点
    ├── api-diff-report.md             # 前后端接口差异报告
    └── api-review-final.md            # 接口一致性审查最终报告（100% 一致）
```

## 环境要求

- **前端**: Node.js >= 20, npm >= 10
- **后端**: JDK 17, Maven 3.9+
- **数据库**: MySQL 8.0
- **存储**: MinIO
- **AI**: DeepSeek API Key（主要）, Anthropic API Key（备用，可选）
- **支付**: Stripe 账号（可选）
- **邮件**: Resend 账号（可选）

## 快速开始

### 1. 克隆项目

```bash
git clone https://github.com/by-zzj/ContractScan.git
cd ContractScan
```

### 2. 启动基础设施（MySQL + MinIO）

```bash
cd backend
docker-compose up -d
# MinIO 控制台: http://localhost:9001 (minioadmin/minioadmin)
```

### 3. 配置后端环境变量

编辑 `backend/contract-scan-web/src/main/resources/application.yml` 或设置环境变量：

| 变量 | 必须 | 说明 |
|---|---|---|
| `DB_URL` | 是 | MySQL 连接串（默认 `jdbc:mysql://localhost:3306/contract_scan`） |
| `DB_USERNAME` | 是 | 数据库用户名（默认 `root`） |
| `DB_PASSWORD` | 是 | 数据库密码（默认 `root`） |
| `JWT_SECRET` | 是 | JWT 签名密钥 |
| `MINIO_ENDPOINT` | 是 | MinIO 地址（默认 `http://localhost:9000`） |
| `DEEPSEEK_API_KEY` | 是 | DeepSeek API 密钥 |
| `ANTHROPIC_API_KEY` | 否 | Claude API 密钥（降级备用） |
| `STRIPE_SECRET_KEY` | 否 | Stripe 密钥 |
| `RESEND_API_KEY` | 否 | Resend 邮件密钥 |

### 4. 启动后端

```bash
cd backend
JAVA_HOME="D:\DevelopmentTool\JDK17" ./mvnw spring-boot:run -pl contract-scan-web
```

Flyway 会自动执行数据库迁移，创建 14 张表。后端运行在 `http://localhost:8080`。

### 5. 配置前端环境变量

```bash
cd frontend
cp .env.local.example .env.local
```

编辑 `.env.local`，设置后端 API 地址：

| 变量 | 必须 | 说明 |
|---|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | 是 | 后端 API 地址（默认 `http://localhost:8080`） |

### 6. 启动前端

```bash
cd frontend
npm install
npm run dev
```

访问 `http://localhost:3000`。

## API 端点

前后端接口 100% 一致，38 个后端端点全部有前端对应，25 个契约测试全部通过。

### 认证

| 方法 | 端点 | 认证 |
|------|------|------|
| POST | `/api/auth/register` | 公开 |
| POST | `/api/auth/login` | 公开 |
| POST | `/api/auth/refresh` | 公开 |
| POST | `/api/auth/logout` | JWT |
| GET | `/api/auth/me` | JWT |
| PUT | `/api/auth/profile` | JWT |
| PUT | `/api/auth/password` | JWT |

### 工作空间

| 方法 | 端点 | 认证 |
|------|------|------|
| GET | `/api/workspaces` | JWT |
| POST | `/api/workspaces` | JWT |
| GET | `/api/workspaces/{wid}` | JWT + 工作空间角色 |
| PUT | `/api/workspaces/{wid}` | JWT + Admin |
| DELETE | `/api/workspaces/{wid}` | JWT + Owner |
| GET | `/api/workspaces/{wid}/members` | JWT + 工作空间角色 |
| POST | `/api/workspaces/{wid}/invitations` | JWT + Admin |

### 合同

| 方法 | 端点 | 认证 |
|------|------|------|
| POST | `/api/workspaces/{wid}/contracts` | JWT + 工作空间角色 |
| GET | `/api/workspaces/{wid}/contracts` | JWT + 工作空间角色 |
| GET | `/api/workspaces/{wid}/contracts/{cid}` | JWT + 工作空间角色 |
| DELETE | `/api/workspaces/{wid}/contracts/{cid}` | JWT + Admin |
| GET | `/api/workspaces/{wid}/contracts/{cid}/download` | JWT + 工作空间角色 |

### 分析与条款

| 方法 | 端点 | 认证 |
|------|------|------|
| POST | `/api/workspaces/{wid}/contracts/{cid}/analysis` | JWT + 工作空间角色 |
| GET | `/api/workspaces/{wid}/contracts/{cid}/analysis` | JWT + 工作空间角色 |
| PUT | `/api/workspaces/{wid}/contracts/{cid}/clauses/{clauseId}` | JWT + 工作空间角色 |

### 评论

| 方法 | 端点 | 认证 |
|------|------|------|
| GET | `/api/workspaces/{wid}/contracts/{cid}/clauses/{clid}/comments` | JWT + 工作空间角色 |
| POST | `/api/workspaces/{wid}/contracts/{cid}/clauses/{clid}/comments` | JWT + 工作空间角色 |

### 仪表盘

| 方法 | 端点 | 认证 |
|------|------|------|
| GET | `/api/workspaces/{wid}/dashboard/stats` | JWT + 工作空间角色 |
| GET | `/api/workspaces/{wid}/dashboard/risk-distribution` | JWT + 工作空间角色 |
| GET | `/api/workspaces/{wid}/dashboard/audit-logs` | JWT + 工作空间角色 |
| GET | `/api/workspaces/{wid}/dashboard/stats/usage` | JWT + 工作空间角色 |

### 计费 & 其他

| 方法 | 端点 | 认证 |
|------|------|------|
| POST | `/api/billing/create-checkout-session` | JWT |
| POST | `/api/billing/customer-portal` | JWT |
| POST | `/api/invitations/{token}/accept` | 公开 |
| POST | `/api/webhooks/stripe` | Stripe 签名 |
| GET | `/api/health` | 公开 |

## 数据库

14 张表在 MySQL `contract_scan` 中：

`workspaces` `profiles` `workspace_members` `workspace_invitations` `contracts` `contract_clauses` `clause_comments` `subscriptions` `subscription_events` `usage_records` `audit_logs` `ai_analysis_cache` `stripe_events` `rate_limits`

UUID 主键为 `CHAR(36)`。枚举通过 `VARCHAR` + `CHECK` 约束模拟。`contracts` 软删除（`deleted_at`）。Flyway 在应用启动时自动执行迁移。

## 可用脚本

### 前端

| 命令 | 功能 |
|---|---|
| `npm run dev` | 启动开发服务器 (Turbopack, :3000) |
| `npm run build` | 生产构建 |
| `npm run lint` | ESLint 检查 |
| `npm run typecheck` | TypeScript 类型检查 |
| `npm test` | 单元测试 (Vitest) |
| `npm run test:e2e` | E2E 测试 (Playwright) |
| `npm run format` | Prettier 格式化 |

### 后端

| 命令 | 功能 |
|---|---|
| `./mvnw compile` | 编译所有模块 |
| `./mvnw test -pl contract-scan-web -am` | 运行所有测试 |
| `./mvnw test -Dtest="XxxTest" -pl contract-scan-web -am` | 运行单个测试类 |
| `./mvnw verify` | JaCoCo 覆盖率报告 |
| `./mvnw spring-boot:run -pl contract-scan-web` | 启动后端 (:8080) |

## 设计文档

| 文档 | 内容 |
|---|---|
| [docs/api-review-final.md](./docs/api-review-final.md) | 前后端接口一致性审查最终报告 |
| [docs/backend-api-list.md](./docs/backend-api-list.md) | 后端 38 个 API 端点清单 |
| [docs/frontend-api-calls.md](./docs/frontend-api-calls.md) | 前端 31 个 API 调用点 |
| [docs/api-diff-report.md](./docs/api-diff-report.md) | 前后端接口差异报告 |
| [frontend/docs/01-architecture.md](./frontend/docs/01-architecture.md) | 系统架构设计 |
| [frontend/docs/04-database.md](./frontend/docs/04-database.md) | 数据库 Schema |
| [frontend/docs/05-api.md](./frontend/docs/05-api.md) | API 接口设计 |
| [frontend/docs/09-roadmap.md](./frontend/docs/09-roadmap.md) | 开发路线图 |

> 注意：`frontend/docs/` 中的部分文档描述了旧的 Supabase/Next.js 单体架构，API 和数据库部分以当前 Spring Boot 实现为准。

## License

Private — All rights reserved.
