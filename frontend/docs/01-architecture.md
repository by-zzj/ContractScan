# 系统架构设计

> 由 architect Agent 设计，结合 code-architect Agent 的实现蓝图，适配 solo developer 实际资源

## 架构决策: 渐进式复杂度

本项目采用 **"先单后微"** 的务实策略:

| 阶段 | 架构 | 适用规模 |
|------|------|----------|
| **MVP (Phase 1-2)** | Next.js Monolith (App Router + Supabase) | 0-1000 用户 |
| **Growth (Phase 3+)** | Next.js BFF + Python FastAPI 微服务 (Cloud Run) | 1000-100K 用户 |

## MVP 架构 (推荐立即实施)

```
┌─────────────────────────────────────────────────────────────┐
│                    CDN / EDGE LAYER                         │
│  Vercel Edge Network (自动 HTTPS, 全球 CDN, DDoS 防护)      │
└───────────────────────────┬─────────────────────────────────┘
                            │
┌───────────────────────────▼─────────────────────────────────┐
│                    NEXT.JS MONOLITH (Vercel)                 │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐   │
│  │              App Router (前端 + BFF)                   │   │
│  │                                                       │   │
│  │  / (Landing)    /contracts/*    /api/*                │   │
│  │  SSR/SSG 页面    交互式 SPA      Route Handlers       │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐   │
│  │              中间件层 (middleware.ts)                  │   │
│  │  Auth Guard  │  CSRF  │  Rate Limiting  │  i18n       │   │
│  └──────────────────────────────────────────────────────┘   │
└───────────────────────────┬─────────────────────────────────┘
                            │
┌───────────────────────────▼─────────────────────────────────┐
│                     THIRD-PARTY SERVICES                     │
│                                                              │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌────────────┐  │
│  │ Supabase │  │ DeepSeek │  │ Stripe   │  │ Resend      │  │
│  │          │  │ API      │  │          │  │ (Email)     │  │
│  │ • PG DB  │  │ (Primary)│  │ • 支付   │  │             │  │
│  │ • Auth   │  │          │  │ • 订阅   │  │ • 通知邮件  │  │
│  │ • Storage│  │ Claude   │  │ • Webhook│  │ • 验证码    │  │
│  │ • RLS    │  │ (Fallback)│  │          │  │             │  │
│  └──────────┘  └──────────┘  └──────────┘  └────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

## 核心数据流: 合同上传与分析

```
User → [拖拽上传] → POST /api/upload
  → 验证 (类型/大小/配额)
  → Supabase Storage 直接上传
  → 创建 Contract 记录 (status='processing')
  → 后台分析:
      1. pdf-parse/mammoth 提取文本
      2. 文本分块 (~4000 tokens/chunk)
      3. DeepSeek V4-Flash 逐块分析 (Claude 兜底)
      4. 解析 AI 返回的结构化 JSON
      5. 保存 Clause 记录 + 计算整体风险评分
      6. 更新 Contract status='completed'
  → 前端轮询 GET /api/contracts/[id]/analysis (3s)
  → 完成后渲染 PDF + 风险标注覆盖层
```

## 目标架构 (团队/规模化后)

当用户量超过 1000 或需要独立扩展 AI 分析能力时，从 Next.js Monolith 演进到微服务:

```
┌──────────────────────────────────────────────────────────────┐
│                      Frontend (Vercel)                        │
│  Next.js App Router — 纯前端, 不再处理重型业务逻辑            │
└──────────────────────────┬───────────────────────────────────┘
                           │ REST
┌──────────────────────────▼───────────────────────────────────┐
│                     Service Layer (Cloud Run)                 │
│                                                               │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌─────────────┐  │
│  │ Auth     │  │ Contract │  │ AI       │  │ Report      │  │
│  │ Service  │  │ Service  │  │ Orch.    │  │ Service     │  │
│  │ (FastAPI)│  │ (FastAPI)│  │ (FastAPI)│  │ (FastAPI)   │  │
│  └──────────┘  └──────────┘  └──────────┘  └─────────────┘  │
│                                                               │
│  ┌──────────────────────────────────────────────────────┐    │
│  │              Shared Infrastructure                    │    │
│  │  Tenant Resolver  │  Usage Tracker  │  Billing       │    │
│  └──────────────────────────────────────────────────────┘    │
└──────────────────────────┬───────────────────────────────────┘
                           │
┌──────────────────────────▼───────────────────────────────────┐
│                     Data & Storage                            │
│                                                               │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌─────────────┐  │
│  │PostgreSQL│  │  Redis   │  │  GCS/S3  │  │  Qdrant     │  │
│  │(Supabase)│  │(Upstash) │  │  文件存储 │  │  向量检索   │  │
│  └──────────┘  └──────────┘  └──────────┘  └─────────────┘  │
└──────────────────────────────────────────────────────────────┘
```

## 关键架构决策 (ADR)

### ADR-001: 共享数据库 + RLS 实现多租户隔离
- **选择**: 共享 PostgreSQL Schema, 所有表加 `tenant_id`, 用 Supabase RLS 强制隔离
- **理由**: 单数据库运维成本低, RLS 在数据库层面保证隔离 (非应用层, 更安全)
- **拒绝**: 每租户独立 Schema (运维复杂, 不适合 solo dev)

### ADR-002: DeepSeek 主 + Claude 备 的 AI 网关模式
- **选择**: 所有请求先走 DeepSeek V4-Flash, 仅在其失败/低置信度时 fallback Claude
- **理由**: DeepSeek 成本低 10-15 倍, 中文能力强; Claude 兜底保证高难度合同质量
- **成本**: 95% 请求走 DeepSeek → 5% 走 Claude → 整体成本极低

### ADR-003: 客户端直传对象存储
- **选择**: 浏览器通过 Signed URL 直接上传到 Supabase Storage, 不经过服务端
- **理由**: 20MB 文件不经过 Next.js 函数, 节省带宽和函数执行时间
- **安全**: Signed URL 限时 5 分钟, RLS 限制文件访问权限

## 安全架构

### 认证流程
```
JWT (短效 15min) → httpOnly Cookie (防 XSS)
Refresh Token (长 30 天) → httpOnly Cookie → 轮换机制
SameSite=Lax + CSRF Token → 防 CSRF
```

### 五层租户隔离
1. **JWT Claims** → 携带 `tenant_id` 和 `role`
2. **BFF 中间件** → 验证 JWT, 注入租户上下文
3. **Service 层** → 读取租户上下文, 设置 PG 运行时参数
4. **PostgreSQL RLS** → 自动过滤查询 (无法绕过)
5. **Object Storage** → 按 `{tenant_id}/{contract_id}` 组织文件

### 文件安全管道
```
上传 → 验证扩展名 → 验证 MIME → 验证 Magic Bytes → ClamAV 扫描
→ 验证 PDF 结构 → 提取纯文本 → SHA-256 去重 → 存储
```

## 可扩展性

### 分析队列设计
```
用户上传 → BullMQ Queue (Redis) → Worker Pool (自动扩缩)
  ├── Free 用户: 最多 2 并发
  ├── Pro 用户: 最多 10 并发
  └── Enterprise: 独立 Worker Pool

Queue Priority: Enterprise > Pro > Free
Global Max: 500 并发 AI 调用 (API Key Pool 限制)
```

### 缓存策略
| 缓存对象 | TTL | 场景 |
|----------|-----|------|
| AI 分析结果 (相同条款哈希) | 7 天 | 标准条款命中率 ~60% |
| 用户配额 | 31 天 | 减少 DB 查询 |
| 租户成员列表 | 5 分钟 | 高频权限检查 |
| AI Token 价格 | 1 小时 | 计费准确性 |

### 数据库扩展路径
- **0-10K 用户**: 单实例 (Supabase Pro, 4vCPU), PgBouncer 连接池
- **10K-100K**: 读副本分离 (仪表盘查询走副本)
- **100K+**: Citus 分片 (按 tenant_id), 时序分区 (分析结果按月)

## 成本估算 (1000 活跃用户/月)

| 资源 | 月费 (USD) |
|------|-----------|
| Vercel Pro | $20 |
| Supabase Pro | $25 |
| Upstash Redis | $25 |
| DeepSeek API (主力) | $50-150 |
| Claude API (兜底) | $20-80 |
| Stripe | ~3% 交易额 |
| 监控 (Sentry + PostHog) | $0 (free tier) |
| **总计** | **$140-300/月** |

人均成本: $0.14-0.30/月. 对于 $19-99/月 的 SaaS 定价, 毛利极高.
