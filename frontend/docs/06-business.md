# 业务逻辑与工作流设计

> 综合 api-design skill 最佳实践 + Agent 协同输出

## 核心业务流程

### 1. 合同分析 Pipeline

```
┌─────────┐    ┌──────────┐    ┌────────┐    ┌─────────────┐    ┌───────────────┐
│  Upload │───→│ Validate │───→│  Store │───→│ Parse Text  │───→│ Chunk into    │
│  File   │    │ File     │    │ File   │    │ from PDF/   │    │ Clauses       │
│         │    │          │    │        │    │ DOCX        │    │               │
└─────────┘    └──────────┘    └────────┘    └─────────────┘    └──────┬────────┘
                                                                       │
                                                                       ▼
┌─────────┐    ┌──────────┐    ┌─────────────┐    ┌──────────────┐
│ Return  │←───│  Store   │←───│  Aggregate  │←───│  AI Analysis │
│ Results │    │  Results │    │  Results    │    │  (per clause)│
│         │    │          │    │             │    │              │
└─────────┘    └──────────┘    └─────────────┘    └──────────────┘
```

### 2. 文件上传与验证

**Step 1: 客户端预验证**
- 文件类型白名单: PDF, DOCX
- 文件大小上限: 20MB (所有 tier)
- 文件名长度: ≤ 255 字符

**Step 2: 服务端四层验证**

```
Layer 1: MIME Type 检查
  → application/pdf, application/vnd.openxmlformats-officedocument.wordprocessingml.document

Layer 2: 扩展名检查 (防 MIME 伪造)
  → .pdf / .docx

Layer 3: Magic Bytes 验证 (安全边界)
  → PDF: 25 50 44 46 (%PDF)
  → DOCX: 50 4B 03 04 (PK ZIP)

Layer 4: 数据库 CHECK 约束
  → file_type IN ('pdf', 'docx')
  → file_size > 0 AND <= 20971520
```

**Step 3: 配额检查**

```typescript
async function checkQuota(userId: string, tier: string): Promise<void> {
  if (tier !== 'free') return

  const countThisMonth = await db
    .select({ count: count() })
    .from(usageRecords)
    .where(and(
      eq(usageRecords.workspaceId, workspaceId),
      eq(usageRecords.action, 'analyze_contract'),
      gte(usageRecords.createdAt, startOfMonth)
    ))

  if (countThisMonth >= 3) {
    throw new AppError(429, 'QUOTA_EXCEEDED', '本月免费分析次数已用完 (3/3)')
  }
}
```

**Step 4: 存储路径生成 (防路径遍历)**

```typescript
function generateStoragePath(workspaceId: string, ext: string): string {
  return `${workspaceId}/${crypto.randomUUID()}.${ext}`
}
// 例: "ws_abc123/a1b2c3d4.pdf"
// 用户输入不参与路径构造, 彻底杜绝路径遍历
```

### 3. 文档解析

#### PDF 解析决策树

```
Parse PDF with pdf-parse
    ↓
Extracted text length check
    ↓
┌───────────────────────────────────────┐
│ avg chars/page >= 50?                 │
├───────────────────────────────────────┤
│ YES → Use extracted text (fast path)  │
│ NO  → Fallback to OCR                 │
└───────────────────────────────────────┘
```

**扫描件检测:**

```typescript
function isScannedPdf(text: string, pageCount: number): boolean {
  if (pageCount <= 1) return false
  const avgCharsPerPage = text.length / pageCount
  return avgCharsPerPage < 50
}
```

#### DOCX 解析

- **主方案**: mammoth.js — 提取文本并保留结构
- **降级方案**: officeparser — mammoth 失败时兜底
- **页数估算**: ~250 词/页 (法律文档)

#### OCR 降级 (扫描件)

- **MVP**: Tesseract.js + chi_sim+eng 语言包
- **生产**: 升级为 Azure Document Intelligence 或 Google Document AI (中文识别更优)

### 4. 条款分块算法

**Hybrid Regex + AI Chunking:**

```
Phase 1: Regex-based structural splitting
  ↓
Phase 2: AI-based semantic splitting (if regex produced < 2 chunks)
  ↓
Phase 3: Post-processing
  - Merge chunks < 50 chars with adjacent chunks
  - Split chunks > 3000 chars recursively
  - De-duplicate overlapping content
  ↓
Phase 4: Validation
  - Total chunk text coverage >= 90% of original text
  - Each chunk has a title
  - No empty chunks
```

**中文合同拆分正则 (优先级排序):**

| 优先级 | 正则模式 | 匹配示例 |
|--------|---------|---------|
| 1 | `/第[一二三四五六七八九十百千\d]+条/` | 第十二条 |
| 2 | `/第[一二三四五六七八九十百千\d]+章/` | 第三章 |
| 3 | `/第[一二三四五六七八九十百千\d]+节/` | 第一节 |
| 4 | `/^[一二三四五六七八九十]+[、．.]/m` | 一、 |
| 5 | `/^[\(（]\d+[\)）]/m` | (1) |
| 6 | `/甲方.*?：\|乙方.*?：/` | 甲方： |

**英文合同拆分正则 (优先级排序):**

| 优先级 | 正则模式 | 匹配示例 |
|--------|---------|---------|
| 1 | `/^ARTICLE\s+[IVX]+/mi` | ARTICLE I |
| 2 | `/^Section\s+\d+/mi` | Section 1 |
| 3 | `/^\d+\.\s+/m` | 1. |
| 4 | `/^\d+\.\d+\s+/m` | 1.1 |
| 5 | `/^[\(（][a-z\d][\)）]/mi` | (a) |

### 5. AI 分析

#### 断路器模式

```
请求 → DeepSeek V4-Flash (主)
  ├── 成功 → 返回结果
  ├── 超时 (30s) → 重试 1 次
  │   └── 仍失败 → 标记 unhealthy
  ├── 5xx 错误 → 标记 unhealthy
  ├── 429 (限流) → 切换 API Key 重试
  │   └── 所有 Key 耗尽 → 标记 unhealthy
  └── unhealthy → Fallback Claude Haiku
      ├── 成功 → 返回 + 记录 fallback 事件
      └── 失败 → 返回错误 "分析服务暂时不可用"

恢复: 每 30s 对 DeepSeek 做健康检查, 恢复后切回
```

#### 并发控制

```typescript
const concurrencyLimit = 3 // 同时分析 3 个条款

for (let i = 0; i < clauses.length; i += concurrencyLimit) {
  const batch = clauses.slice(i, i + concurrencyLimit)
  const batchResults = await Promise.all(
    batch.map(clause => analyzeClause(clause, contractName, language, model))
  )
  results.push(...batchResults)

  // 更新进度 (供前端轮询)
  await db.update(analysis).set({
    analyzedClauses: results.length
  }).where(eq(analysis.id, analysisId))
}
```

#### AI 调用重试与降级

```typescript
async function callAIWithFallback(
  systemPrompt: string,
  userPrompt: string,
  model: string
): Promise<string> {
  let lastError: Error | null = null

  for (let attempt = 0; attempt <= 2; attempt++) {
    try {
      return await callModel(model, systemPrompt, userPrompt)
    } catch (err) {
      lastError = err as Error

      // 主模型最后一次重试失败 → 切换降级模型
      if (attempt === 2 && model === 'deepseek-v4-flash') {
        console.warn('DeepSeek failed, falling back to Claude Haiku')
        return await callAIWithFallback(systemPrompt, userPrompt, 'claude-haiku-4-5')
      }

      // 指数退避 + 抖动
      const delay = Math.min(1000 * Math.pow(2, attempt) + Math.random() * 1000, 8000)
      await new Promise(resolve => setTimeout(resolve, delay))
    }
  }

  throw new AppError(502, 'AI_SERVICE_ERROR', lastError?.message ?? 'AI 服务不可用')
}
```

### 6. 风险评分聚合

```typescript
function calculateOverallScore(clauseResults: ClauseAnalysisResult[]): number {
  const distribution = {
    high: clauseResults.filter(c => c.riskLevel === 'high').length,
    medium: clauseResults.filter(c => c.riskLevel === 'medium').length,
    low: clauseResults.filter(c => c.riskLevel === 'low').length,
  }

  // 加权扣分: high=25pts, medium=10pts, low=5pts
  const rawPenalty = distribution.high * 25 + distribution.medium * 10 + distribution.low * 5
  const totalClauses = clauseResults.length || 1
  return Math.max(0, Math.round(100 - rawPenalty / totalClauses))
}
```

### 7. AI 分析结果缓存

```
SHA-256(条款文本 + 语言) → 查询 ai_analysis_cache 表
  ├── 命中 (7 天内) → 直接返回缓存结果, hit_count + 1
  └── 未命中 → 调用 AI → 写入缓存

标准条款 (NDA, 赔偿, 保密, 不可抗力) 预计命中率: 60%+
→ 大幅降低 AI 调用成本和用户等待时间
```

### 8. 异步分析轮询

```
Client                    Server
  │                          │
  │ POST /analyze            │
  │─────────────────────────→│
  │                          │──→ 创建 analysis 记录 (status=processing)
  │ 202 { analysis_id }      │──→ 启动后台分析 Pipeline
  │←─────────────────────────│
  │                          │
  │ GET /analysis (poll 3s)  │
  │─────────────────────────→│
  │ 200 { status: "processing", progress: { 5/18 } }
  │←─────────────────────────│
  │                          │
  │ GET /analysis (poll 3s)  │
  │─────────────────────────→│
  │ 200 { status: "completed", clauses: [...] }
  │←─────────────────────────│
  │                          │
  │ 停止轮询, 渲染结果        │
```

---

## 订阅与配额管理

### Tier 能力矩阵

| 能力 | Free | Pro | Enterprise |
|------|------|-----|------------|
| 月度分析次数 | 3 | 无限 | 无限 |
| 文件大小上限 | 20MB | 20MB | 20MB |
| AI 模型 | DeepSeek V4-Flash | DeepSeek + Claude 降级 | DeepSeek + Claude 降级 |
| 分析历史 | 最近 30 天 | 永久 | 永久 |
| 合同存储 | 100MB | 10GB | 100GB/工作空间 |
| 工作空间 | 无 | 无 | 最多 10 个 |
| 成员协作 | 无 | 无 | 最多 50 人/空间 |
| PDF 报告导出 | 无 | ✓ | ✓ |
| 优先分析队列 | 无 | ✓ | ✓ |
| 审计日志 | 无 | 无 | ✓ |
| API 访问 | 无 | 无 | ✓ |

### 升级处理

```typescript
async function handleTierUpgrade(workspaceId: string, newTier: 'pro' | 'enterprise'): Promise<void> {
  const sub = await db.select().from(subscriptions).where(eq(subscriptions.workspaceId, workspaceId)).single()

  // 1. 立即更新 subscription
  await db.update(subscriptions).set({
    tier: newTier,
    updatedAt: new Date(),
  }).where(eq(subscriptions.workspaceId, workspaceId))

  // 2. Free → Pro: 移除月度限制
  if (sub.tier === 'free' && newTier === 'pro') {
    // 已有分析记录保持可访问
    // 立即可以开始新分析
  }

  // 3. 记录升级事件
  await db.insert(subscriptionEvents).values({
    workspaceId,
    eventType: 'tier_upgraded',
    fromTier: sub.tier,
    toTier: newTier,
  })
}
```

### 降级处理 (订阅取消/过期)

```typescript
async function handleTierDowngrade(workspaceId: string): Promise<void> {
  // 1. 降级到 Free
  await db.update(subscriptions).set({
    tier: 'free',
    status: 'canceled',
    stripeSubscriptionId: null,
    currentPeriodEnd: new Date(),
  }).where(eq(subscriptions.workspaceId, workspaceId))

  // 2. 已有数据保留 — 用户不会丢失任何历史分析
  // 3. 超出 Free 存储限制的文件不会被删除, 但不可再上传
  // 4. 工作空间变为只读 (Enterprise → Free)
}
```

### 月度配额重置

```typescript
async function resetMonthlyUsage(): Promise<void> {
  // Cron 任务: 每月 1 日 00:00 UTC 执行
  const now = new Date()

  await db.update(profiles).set({
    analysesThisMonth: 0,
    analysesResetAt: new Date(Date.UTC(
      now.getUTCFullYear(), now.getUTCMonth() + 1, 1
    )),
  }).where(and(
    eq(profiles.tier, 'free'),
    lte(profiles.analysesResetAt, now)
  ))
}
```

---

## Stripe 集成

### Webhook 事件处理

| Stripe 事件 | 处理逻辑 |
|------------|---------|
| `checkout.session.completed` | 提取 userId → 更新 tier='pro' → 设置 subscription 信息 → 记录事件 |
| `customer.subscription.updated` | 同步 period start/end → 检查 cancel_at_period_end → 更新状态 |
| `customer.subscription.deleted` | 降级到 Free → 清理 subscription 信息 → 记录取消事件 |
| `invoice.paid` | 记录付款 → 更新账单历史 |
| `invoice.payment_failed` | 通知用户 → 进入 grace period |

**关键安全措施:**
- 验证 Stripe-Signature 头 (防伪造 webhook)
- 记录所有事件到 `stripe_events` 表 (调试用)
- **始终返回 200** — 防止 Stripe 重复投递
- **幂等去重:** 处理前检查 `stripe_events` 表中是否已存在相同 `stripe_event_id` 且 `processed_at IS NOT NULL`。若已处理则跳过，防止同一事件被重复处理

### Stripe Customer Portal

```
POST /api/subscription/portal
  → 创建 Stripe Customer Portal Session
  → 返回 portal URL
  → 用户自助管理: 更新支付方式、升级/降级、查看账单历史、取消订阅
```

---

## 错误处理策略

### 错误码体系

| 类别 | 范围 | 示例 |
|------|------|------|
| Auth 错误 | 1xx | UNAUTHORIZED, TOKEN_EXPIRED, EMAIL_EXISTS |
| 验证错误 | 2xx | VALIDATION_ERROR, FILE_TOO_LARGE, INVALID_FILE_TYPE |
| 资源错误 | 3xx | NOT_FOUND, ANALYSIS_IN_PROGRESS |
| 配额错误 | 4xx | QUOTA_EXCEEDED, RATE_LIMITED, UPGRADE_REQUIRED |
| AI 服务错误 | 5xx | AI_TIMEOUT, AI_SERVICE_ERROR, AI_PARSE_ERROR |
| 系统错误 | 6xx | INTERNAL_ERROR, DATABASE_ERROR, STORAGE_ERROR |

### 客户端自动重试策略

| 错误类型 | 重试 | 策略 |
|---------|------|------|
| NETWORK_ERROR | 是 | 指数退避 (1s, 2s, 4s) + 抖动 |
| RATE_LIMITED | 是 | 等待 Retry-After 秒 |
| AI_TIMEOUT | 是 | 最多 2 次, 指数退避 |
| AI_SERVICE_ERROR | 是 | 最多 2 次, 切换模型 |
| TOKEN_EXPIRED | 是 | 自动 Refresh → 重试原请求 |
| QUOTA_EXCEEDED | 否 | 展示升级 CTA |
| VALIDATION_ERROR | 否 | 展示字段级错误 |
| NOT_FOUND | 否 | 展示 404 页面 |

### 错误日志脱敏

- **合同内容绝不记录到日志** — 日志仅含 contract_id
- **AI 提示词最小化** — 仅提取条款级元数据
- **API Key 自动脱敏** — 正则匹配 `sk-...` 模式, 替换为 `sk-***`

---

## 文件处理

### 支持的文件类型

| 类型 | MIME Type | 扩展名 | Magic Bytes |
|------|-----------|--------|-------------|
| PDF (文本) | application/pdf | .pdf | 25 50 44 46 |
| PDF (扫描件) | application/pdf | .pdf | 25 50 44 46 → OCR 降级 |
| DOCX | application/vnd.openxmlformats... | .docx | 50 4B 03 04 |

### 不支持的情况

| 情况 | 检测方式 | 用户提示 |
|------|---------|---------|
| 加密 PDF | pdf-parse 抛出密码错误 | "不支持加密的 PDF 文件" |
| 损坏文件 | 解析异常 | "文件损坏或无法读取" |
| 纯图片 PDF (无 OCR) | Tesseract 输出无意义文本 | "扫描件文字识别失败, 请上传清晰的文档" |

---

## 业务规则汇总

| 规则 | 说明 |
|------|------|
| 文件去重 | SHA-256 哈希 — 相同文件 24h 内提示 "该文件已上传" |
| 软删除 | 合同删除后 30 天内可恢复, 之后定时清理 |
| 重新分析 | 不消耗免费配额 (同一合同) |
| 分析版本 | 每次分析创建新记录, 保留历史版本 |
| 工作空间删除 | 合同不删除, 转为个人所有 |
| 最后一个管理员 | 不可被降级或移除以防止孤儿工作空间 |
| 并发分析 | Free 最多 2 并发, Pro 10, Enterprise 独立池 |
| 分析超时 | 单条款 30s, 整体 5min (20 页合同) |
