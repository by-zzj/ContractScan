# 数据库 Schema 设计

> 基于 security-reviewer Agent 安全设计 + database-migrations skill 最佳实践

## 设计原则

1. **RLS 强制隔离** — 每张业务表设 `tenant_id`, PostgreSQL Row-Level Security
2. **软删除** — 合同数据 30 天软删除, 支持恢复
3. **审计追踪** — 关键操作写入 `audit_logs`
4. **迁移安全** — 不阻塞写入的在线迁移, expand-contract 模式

## ENUM 类型

```sql
CREATE TYPE contract_status AS ENUM ('uploading', 'pending', 'analyzing', 'completed', 'failed');
CREATE TYPE risk_level AS ENUM ('high', 'medium', 'low', 'info');
CREATE TYPE subscription_tier AS ENUM ('free', 'pro', 'enterprise');
CREATE TYPE subscription_status AS ENUM ('active', 'past_due', 'canceled', 'trialing');
CREATE TYPE workspace_role AS ENUM ('owner', 'admin', 'member', 'viewer');
```

## 完整表结构

### 1. workspaces (租户/工作空间)

```sql
CREATE TABLE workspaces (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  slug          TEXT NOT NULL UNIQUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- RLS
ALTER TABLE workspaces ENABLE ROW LEVEL SECURITY;
CREATE POLICY workspace_isolation ON workspaces
  FOR ALL USING (id = current_setting('app.current_workspace_id')::UUID);

-- Indexes
CREATE INDEX idx_workspaces_slug ON workspaces(slug);
-- Why: 工作空间通过 slug 查询 (URL friendly)
```

### 2. profiles (用户资料, 扩展 Supabase auth.users)

```sql
CREATE TABLE profiles (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name     TEXT NOT NULL,
  avatar_url    TEXT,
  language      TEXT NOT NULL DEFAULT 'zh-CN' CHECK (language IN ('zh-CN', 'en')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY profile_self_access ON profiles
  FOR ALL USING (id = auth.uid());

-- Indexes
CREATE INDEX idx_profiles_id ON profiles(id);
```

### 3. workspace_members (工作空间成员)

```sql
CREATE TABLE workspace_members (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id    UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  role            workspace_role NOT NULL DEFAULT 'member',
  joined_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  invited_by      UUID REFERENCES profiles(id),
  UNIQUE(workspace_id, user_id)
);

ALTER TABLE workspace_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY member_workspace_isolation ON workspace_members
  FOR ALL USING (workspace_id = current_setting('app.current_workspace_id')::UUID);

-- Indexes
CREATE INDEX idx_members_workspace ON workspace_members(workspace_id);
CREATE INDEX idx_members_user ON workspace_members(user_id);
-- Why: 高频查询 — "此工作空间的所有成员", "此用户的所有工作空间"
```

### 4. contracts (合同)

```sql
CREATE TABLE contracts (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id      UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  uploaded_by       UUID NOT NULL REFERENCES profiles(id),
  file_name         TEXT NOT NULL,
  file_path         TEXT NOT NULL,       -- Supabase Storage 路径
  file_size         BIGINT NOT NULL CHECK (file_size > 0 AND file_size <= 20971520),  -- 20MB
  file_type         TEXT NOT NULL CHECK (file_type IN ('pdf', 'docx')),
  file_hash         TEXT,                -- SHA-256, 用于去重
  page_count        INTEGER,
  status            contract_status NOT NULL DEFAULT 'pending',
  overall_risk_score NUMERIC(5,2),       -- 0.00-100.00
  high_risk_count   INTEGER DEFAULT 0,
  medium_risk_count INTEGER DEFAULT 0,
  low_risk_count    INTEGER DEFAULT 0,
  deleted_at        TIMESTAMPTZ,         -- 软删除时间戳
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE contracts ENABLE ROW LEVEL SECURITY;
CREATE POLICY contract_isolation ON contracts
  FOR ALL USING (workspace_id = current_setting('app.current_workspace_id')::UUID);

-- Indexes
CREATE INDEX idx_contracts_workspace_status ON contracts(workspace_id, status, created_at DESC);
-- Why: 主要查询模式 — 按状态筛选工作空间合同列表
CREATE INDEX idx_contracts_workspace_risk ON contracts(workspace_id, overall_risk_score);
-- Why: 按风险评分排序
CREATE INDEX idx_contracts_file_hash ON contracts(file_hash) WHERE file_hash IS NOT NULL;
-- Why: 上传去重 — 检查相同文件
CREATE INDEX idx_contracts_deleted ON contracts(deleted_at) WHERE deleted_at IS NOT NULL;
-- Why: 定时清理已删除合同
```

### 5. contract_clauses (条款风险)

```sql
CREATE TABLE contract_clauses (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id     UUID NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
  clause_text     TEXT NOT NULL,
  clause_hash     TEXT NOT NULL,         -- SHA-256 of clause_text, 用于缓存去重
  risk_level      risk_level NOT NULL,
  risk_score      NUMERIC(5,2) NOT NULL CHECK (risk_score >= 0 AND risk_score <= 100),
  category        TEXT NOT NULL CHECK (category IN (
                    'indemnification', 'limitation_of_liability', 'termination',
                    'confidentiality', 'payment_terms', 'intellectual_property',
                    'non_compete', 'governing_law', 'force_majeure',
                    'data_privacy', 'warranty', 'dispute_resolution', 'other'
                  )),
  explanation     TEXT NOT NULL,         -- AI 风险解释
  suggestion      TEXT NOT NULL,         -- AI 修改建议
  page_number     INTEGER,              -- PDF 页码定位
  position_data   JSONB,                -- 标注定位 { x, y, width, height, textRange }
  user_note       TEXT,                  -- 用户批注
  is_risk_accepted BOOLEAN NOT NULL DEFAULT false,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE contract_clauses ENABLE ROW LEVEL SECURITY;
CREATE POLICY clause_contract_workspace ON contract_clauses
  FOR ALL USING (
    contract_id IN (
      SELECT id FROM contracts
      WHERE workspace_id = current_setting('app.current_workspace_id')::UUID
    )
  );

-- Indexes
CREATE INDEX idx_clauses_contract ON contract_clauses(contract_id, risk_level);
-- Why: 按合同查询条款, 按风险等级筛选
CREATE INDEX idx_clauses_hash ON contract_clauses(clause_hash);
-- Why: AI 分析结果去重缓存 (SHA-256)
CREATE INDEX idx_clauses_category ON contract_clauses(category);
-- Why: 按条款类型聚合统计
```

### 6. subscriptions (订阅)

```sql
CREATE TABLE subscriptions (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id        UUID NOT NULL UNIQUE REFERENCES workspaces(id) ON DELETE CASCADE,
  stripe_customer_id  TEXT UNIQUE,
  stripe_subscription_id TEXT UNIQUE,
  tier                subscription_tier NOT NULL DEFAULT 'free',
  status              subscription_status NOT NULL DEFAULT 'active',
  current_period_start TIMESTAMPTZ,
  current_period_end   TIMESTAMPTZ,
  canceled_at         TIMESTAMPTZ,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY subscription_workspace ON subscriptions
  FOR ALL USING (workspace_id = current_setting('app.current_workspace_id')::UUID);

-- Indexes
CREATE INDEX idx_subscriptions_stripe_customer ON subscriptions(stripe_customer_id);
CREATE INDEX idx_subscriptions_stripe_sub ON subscriptions(stripe_subscription_id);
-- Why: Stripe Webhook 通过 customer/subscription ID 查找
```

### 7. usage_records (用量追踪)

```sql
CREATE TABLE usage_records (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id    UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  contract_id     UUID REFERENCES contracts(id) ON DELETE SET NULL,
  action          TEXT NOT NULL,         -- 'analyze_contract', 'generate_report', 'export'
  tokens_used     INTEGER NOT NULL DEFAULT 0,
  ai_model        TEXT NOT NULL,         -- 'deepseek-v4-flash', 'claude-opus-4-7'
  ai_cost_cents   INTEGER NOT NULL DEFAULT 0,  -- 成本, 单位: 分 (避免浮点精度)
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE usage_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY usage_workspace ON usage_records
  FOR ALL USING (workspace_id = current_setting('app.current_workspace_id')::UUID);

-- Indexes
CREATE INDEX idx_usage_workspace_month ON usage_records(
  workspace_id, date_trunc('month', created_at)
);
-- Why: 月度配额检查 — "本月已用多少次"
CREATE INDEX idx_usage_workspace_time ON usage_records(workspace_id, created_at DESC);
-- Why: 使用历史查询
```

### 8. audit_logs (审计日志)

```sql
CREATE TABLE audit_logs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id    UUID NOT NULL,
  actor_id        UUID,                  -- 操作者 (可为 NULL, 如系统操作)
  action          TEXT NOT NULL,         -- 'contract.uploaded', 'contract.analyzed', 'member.invited'
  resource_type   TEXT NOT NULL,         -- 'contract', 'workspace', 'member'
  resource_id     UUID NOT NULL,
  metadata        JSONB,                 -- 额外信息 (IP, User-Agent, request_id)
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 审计日志不应被用户修改, 仅允许 SELECT 和 INSERT
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY audit_log_read ON audit_logs
  FOR SELECT USING (workspace_id = current_setting('app.current_workspace_id')::UUID);
-- 不设 INSERT policy — 由 Service Role 绕过 RLS 写入

-- Indexes
CREATE INDEX idx_audit_workspace_time ON audit_logs(workspace_id, created_at DESC);
CREATE INDEX idx_audit_resource ON audit_logs(resource_type, resource_id);
-- Why: 按资源查询审计历史 + 按时间排序
```

### 9. ai_analysis_cache (AI 分析缓存, 跨租户共享)

```sql
CREATE TABLE ai_analysis_cache (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clause_hash     TEXT NOT NULL UNIQUE,  -- SHA-256 of clause_text + language
  risk_level      risk_level NOT NULL,
  risk_score      NUMERIC(5,2) NOT NULL,
  category        TEXT NOT NULL,
  explanation     TEXT NOT NULL,
  suggestion      TEXT NOT NULL,
  ai_model        TEXT NOT NULL,         -- 使用的模型
  hit_count       INTEGER NOT NULL DEFAULT 1,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 缓存表不设 RLS — 跨租户共享 (仅匿名数据, 无租户关联)
CREATE INDEX idx_cache_hash ON ai_analysis_cache(clause_hash);
CREATE INDEX idx_cache_hit_count ON ai_analysis_cache(hit_count DESC);
-- Why: 缓存命中查询 + 淘汰低命中缓存
```

### 10. stripe_events (Stripe Webhook 调试)

```sql
CREATE TABLE stripe_events (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  stripe_event_id TEXT NOT NULL UNIQUE,     -- Stripe event ID, 用于幂等去重
  event_type      TEXT NOT NULL,            -- 'checkout.session.completed', etc.
  raw_body        TEXT,                     -- 原始请求体 (截断至 5000 字符)
  processed_at    TIMESTAMPTZ,              -- NULL = 未处理, 非 NULL = 已处理
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- stripe_events 表不设 RLS — 仅 Service Role 可访问
CREATE INDEX idx_stripe_events_event_id ON stripe_events(stripe_event_id);
-- Why: Stripe Webhook 幂等去重 — 通过 event ID 检查是否已处理
```

### 11. subscription_events (订阅变更审计)

```sql
CREATE TABLE subscription_events (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id            UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  event_type              TEXT NOT NULL,    -- 'subscription_created', 'tier_upgraded', 'subscription_canceled'
  from_tier               subscription_tier,
  to_tier                 subscription_tier,
  stripe_subscription_id  TEXT,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE subscription_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY sub_events_workspace ON subscription_events
  FOR SELECT USING (workspace_id = current_setting('app.current_workspace_id')::UUID);
-- 仅允许 SELECT, 由 Service Role 写入

CREATE INDEX idx_sub_events_workspace ON subscription_events(workspace_id, created_at DESC);
-- Why: 订阅变更历史查询
```

## RLS 配置总结

> **RLS 策略说明:** 本项目的 RLS 策略采用两层机制:
> 1. **BFF 中间件层** — 从 JWT 提取 `user_id`, 解析请求上下文中的 `workspace_id`, 通过 `SELECT current_setting('app.current_workspace_id')` 验证成员身份后, 使用 `SET LOCAL app.current_workspace_id = '...'` 设置会话变量
> 2. **PostgreSQL RLS 层** — 使用 `current_setting('app.current_workspace_id')` 强制过滤查询, 作为不可绕过的最后防线
>
> 这种方式比纯 `EXISTS(SELECT FROM workspace_members WHERE user_id = auth.uid())` 子查询更高效 (避免每行都做子查询), 但要求中间件必须正确设置 `app.current_workspace_id`。Service Role 客户端可绕过 RLS。

| 表 | RLS 策略 | 说明 |
|----|---------|------|
| `workspaces` | `USING (id = current_setting(...))` | 成员只能看自己的工作空间 |
| `profiles` | `USING (id = auth.uid())` | 用户只能看自己的资料 |
| `workspace_members` | `USING (workspace_id = ...)` | 按工作空间隔离 |
| `contracts` | `USING (workspace_id = ...)` | 按工作空间隔离 |
| `contract_clauses` | `USING (contract_id IN (SELECT ...))` | 通过合同关联工作空间 |
| `subscriptions` | `USING (workspace_id = ...)` | 按工作空间隔离 |
| `usage_records` | `USING (workspace_id = ...)` | 按工作空间隔离 |
| `audit_logs` | `SELECT only (workspace_id = ...)` | 只读, Service Role 写入 |
| `ai_analysis_cache` | 无 RLS | 跨租户共享, 仅匿名数据 |
| `stripe_events` | 无 RLS (仅 Service Role) | Stripe Webhook 调试 |
| `subscription_events` | `SELECT only (workspace_id = ...)` | 订阅变更审计, Service Role 写入 |

| 表 | RLS 策略 | 说明 |
|----|---------|------|
| `workspaces` | `USING (id = current_setting(...))` | 成员只能看自己的工作空间 |
| `profiles` | `USING (id = auth.uid())` | 用户只能看自己的资料 |
| `workspace_members` | `USING (workspace_id = ...)` | 按工作空间隔离 |
| `contracts` | `USING (workspace_id = ...)` | 按工作空间隔离 |
| `contract_clauses` | `USING (contract_id IN (SELECT ...))` | 通过合同关联工作空间 |
| `subscriptions` | `USING (workspace_id = ...)` | 按工作空间隔离 |
| `usage_records` | `USING (workspace_id = ...)` | 按工作空间隔离 |
| `audit_logs` | `SELECT only (workspace_id = ...)` | 只读, Service Role 写入 |
| `ai_analysis_cache` | 无 RLS | 跨租户共享, 仅匿名数据 |

## 数据库迁移策略

使用 Drizzle ORM 的迁移命令:

```bash
# 开发: 从 schema 生成迁移
npx drizzle-kit generate

# 生产: 应用迁移 (不阻塞)
npx drizzle-kit migrate

# 对于大表, 手动写 CONCURRENTLY 索引 (Drizzle 不支持)
# 例: CREATE INDEX CONCURRENTLY idx_large ON contracts(workspace_id);
```

### 迁移安全规则

1. **新列默认 nullable** — 避免锁表
2. **大表索引用 CONCURRENTLY** — 不阻塞写入
3. **Schema 迁移和数据迁移分开** — 不同文件
4. **不回滚已部署的迁移** — 用新迁移修复问题

## 查询性能预算

| 查询类型 | 目标延迟 | 索引依赖 |
|----------|----------|----------|
| 合同列表 (100条, 筛选+排序) | < 50ms | `idx_contracts_workspace_status` |
| 单合同详情 + 条款 | < 30ms | PK + `idx_clauses_contract` |
| 月度配额检查 | < 10ms | `idx_usage_workspace_month` |
| AI 缓存查询 | < 5ms | `idx_cache_hash` |
| 审计日志查询 | < 100ms | `idx_audit_workspace_time` |
