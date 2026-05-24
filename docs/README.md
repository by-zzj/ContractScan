# AI Contract Risk Scanner — 设计文档总览

> 更新于 2026-05-23 · 10 份设计文档 · 生产级方案

## 项目定位

面向中小企业和个人用户的 B2B SaaS 产品，利用 AI 自动审查合同中的法律风险条款，提供可视化风险标注和修改建议。

## 文档索引

| # | 文档 | 内容 | 负责 Agent |
|---|------|------|-----------|
| 1 | [01-architecture.md](./01-architecture.md) | 系统架构设计 (MVP + 目标架构, ADR, 成本估算) | architect + code-architect |
| 2 | [02-tech-stack.md](./02-tech-stack.md) | 技术栈选型与理由 (前端/后端/AI/基础设施) | architect |
| 3 | [03-implementation-blueprint.md](./03-implementation-blueprint.md) | 实现蓝图 (文件结构, 组件树, 数据流, 路由) | code-architect |
| 4 | [04-database.md](./04-database.md) | 数据库 Schema 设计 (9 张表, RLS, 索引, 迁移) | security-reviewer + database-migrations skill |
| 5 | [05-api.md](./05-api.md) | API 接口设计 (28 端点, 请求/响应格式, 错误码) | api-design skill + Agent |
| 6 | [06-business.md](./06-business.md) | 业务逻辑与工作流 (Pipeline, 配额, Stripe, 错误处理) | api-design skill + Agent |
| 7 | [design-system-spec.md](./design-system-spec.md) | UI/UX 设计规范 (12 页面线框图, 设计系统, 交互规格) | UI/UX Agent |
| 8 | [08-security.md](./08-security.md) | 安全架构设计 (认证, RLS, 文件安全, CSP, AI 成本) | security-reviewer |
| 9 | [09-roadmap.md](./09-roadmap.md) | 12 周开发路线图 (Phase 0-4, 460h, 风险缓解) | planner Agent |
| 10 | [devops-and-deployment.md](./devops-and-deployment.md) | 部署与 DevOps (CI/CD, 监控, 灾备, 上线清单) | DevOps Agent |

## 核心设计原则

1. **安全优先** — 合同数据高度敏感，RLS 五层隔离、httpOnly Cookie JWT、文件四层验证
2. **成本可控** — DeepSeek V4-Flash 主力 (95% 请求)、Claude Haiku 降级、SHA-256 缓存 60%+ 命中率
3. **单人可维护** — Next.js Monolith → 渐进式微服务，技术栈简洁、自动化 CI/CD
4. **渐进式交付** — 2 周 Foundation → 3 周 Core MVP → 2 周 Polish → 3 周 Beta → 2 周 Production

## 关键架构决策 (ADR)

| ADR | 决策 | 理由 |
|-----|------|------|
| ADR-001 | 共享数据库 + RLS 多租户 | 单数据库运维成本低，数据库层面强制隔离 |
| ADR-002 | DeepSeek 主 + Claude 备 | DeepSeek 成本低 10-15 倍，中文能力强；Claude 兜底 |
| ADR-003 | 客户端直传对象存储 | Signed URL 5 分钟过期，不经过服务端节省带宽 |
| ADR-004 | Next.js Monolith 起步 | 单人维护友好，规模化后演进到 FastAPI 微服务 |
| ADR-005 | httpOnly Cookie JWT | 防 XSS 窃取 + SameSite=Lax 防 CSRF |

## 协同设计流程

本方案通过 6 个专业 Agent 并行设计、交叉验证得出：

```
┌──────────────────────────────────────────────────────────────────┐
│                   Phase 1: 并行 Agent 设计                         │
├──────────────┬──────────────┬──────────────┬──────────────────────┤
│  architect   │ code-architect│ security     │  api-design Agent    │
│  系统架构     │  实现蓝图     │  reviewer    │  API + 业务逻辑       │
│              │              │  安全+数据库   │                      │
├──────────────┼──────────────┼──────────────┼──────────────────────┤
│  UI/UX Agent │ DevOps Agent │ planner Agent│                      │
│  页面+设计系统│  部署+CI/CD   │  12周路线图   │                      │
└──────────────┴──────────────┴──────────────┴──────────────────────┘
                               ↓
┌──────────────────────────────────────────────────────────────────┐
│                   Phase 2: 综合编写                                 │
│   整合 Agent 产出 → 解决冲突 → 调用 api-design + database-         │
│   migrations skills → 编写 10 份最终设计文档                        │
└──────────────────────────────────────────────────────────────────┘
                               ↓
┌──────────────────────────────────────────────────────────────────┐
│                   Phase 3: 交叉验证 (待执行)                        │
│   code-reviewer → security-reviewer → performance-optimizer       │
│   审查所有方案 → 迭代优化                                            │
└──────────────────────────────────────────────────────────────────┘
```

## 技术栈速览

| 层次 | 技术 |
|------|------|
| 前端 | Next.js 14 App Router + TypeScript 5.4 + TailwindCSS 3.4 + shadcn/ui |
| BFF | Next.js Route Handlers + Zod 验证 |
| 数据库 | Supabase PostgreSQL + Drizzle ORM + RLS |
| 认证 | Supabase Auth (JWT httpOnly Cookie) |
| 存储 | Supabase Storage (Signed URL) |
| AI | DeepSeek V4-Flash (主) + Claude Haiku 4.5 (降级) |
| 支付 | Stripe Checkout + Customer Portal + Webhooks |
| 部署 | Vercel + GitHub Actions CI/CD |
| 监控 | Sentry + Better Stack + PostHog |
| 邮件 | Resend |
| 缓存 | Upstash Redis (速率限制) |

## 成本估算 (1000 活跃用户/月)

| 资源 | 月费 (USD) |
|------|-----------|
| Vercel Pro | $20 |
| Supabase Pro | $25 |
| Upstash Redis | $25 |
| DeepSeek API (主力) | $50-150 |
| Claude API (降级) | $20-80 |
| Stripe | ~3% 交易额 |
| 监控 (Sentry + PostHog) | $0 (free tier) |
| **总计** | **$140-300/月** |

人均成本: $0.14-0.30/月. 对于 $19-99/月 的 SaaS 定价, 毛利极高.
