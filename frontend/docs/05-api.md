# API 接口设计

> 基于 api-design skill 最佳实践 + code-architect Agent 路由设计

## 设计规范

### URL 结构
- 资源名复数、kebab-case、无动词
- 子资源嵌套表达归属关系
- 动作使用 POST + 动词路径

### 响应格式

**成功 (单资源):**
```json
{
  "data": {
    "id": "abc-123",
    "fileName": "服务合同.pdf",
    "status": "completed",
    "createdAt": "2026-05-23T10:30:00Z"
  }
}
```

**成功 (集合):**
```json
{
  "data": [ ... ],
  "meta": {
    "total": 142,
    "page": 1,
    "pageSize": 20,
    "totalPages": 8
  }
}
```

**错误:**
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "请求验证失败",
    "details": [
      { "field": "fileType", "message": "仅支持 PDF 和 DOCX 格式", "code": "INVALID_FORMAT" }
    ]
  }
}
```

## 完整 API 端点

### Auth

| 方法 | 路径 | 说明 | Auth |
|------|------|------|------|
| POST | `/api/auth/register` | 注册新账户 | 无 |
| POST | `/api/auth/login` | 邮箱密码登录 | 无 |
| POST | `/api/auth/logout` | 登出, 吊销 refresh token | 需 |
| POST | `/api/auth/refresh` | 刷新 access token | 需 (refresh cookie) |
| GET | `/api/auth/session` | 获取当前会话信息 | 需 |

#### POST /api/auth/register

```typescript
// Request
{
  "email": "user@example.com",
  "password": "SecurePass123!",
  "fullName": "张三",
  "language": "zh-CN"
}

// Response 201
{
  "data": {
    "id": "uuid",
    "email": "user@example.com",
    "fullName": "张三",
    "language": "zh-CN",
    "createdAt": "2026-05-23T10:30:00Z"
  }
}

// Error 409
{ "error": { "code": "EMAIL_EXISTS", "message": "该邮箱已注册" } }
```

---

### Contracts

| 方法 | 路径 | 说明 | Auth |
|------|------|------|------|
| GET | `/api/contracts` | 合同列表 (分页、筛选、排序) | 需 |
| POST | `/api/contracts` | 创建合同 + 触发分析 | 需 |
| GET | `/api/contracts/[id]` | 合同详情 | 需 |
| DELETE | `/api/contracts/[id]` | 软删除合同 | 需 (所有者/管理员) |
| GET | `/api/contracts/[id]/download` | 下载原始文件 (Signed URL) | 需 |

#### GET /api/contracts

```typescript
// Query Params
{
  page?: number          // default 1
  pageSize?: number      // default 20, max 100
  status?: 'pending' | 'analyzing' | 'completed' | 'failed'
  riskLevel?: 'high' | 'medium' | 'low' | 'info'
  sortBy?: 'createdAt' | 'fileName' | 'riskScore'
  sortOrder?: 'asc' | 'desc'
  search?: string        // 文件名搜索
}

// Response 200
{
  "data": [
    {
      "id": "uuid",
      "fileName": "2026年度服务合同.pdf",
      "fileType": "pdf",
      "fileSize": 2048576,
      "status": "completed",
      "overallRiskScore": 35.5,
      "highRiskCount": 2,
      "mediumRiskCount": 5,
      "lowRiskCount": 10,
      "createdAt": "2026-05-23T10:30:00Z"
    }
  ],
  "meta": { "total": 42, "page": 1, "pageSize": 20, "totalPages": 3 }
}
```

#### POST /api/contracts

```typescript
// Request (FormData - 上传完成后调用)
{
  "fileName": "服务合同.pdf",
  "filePath": "workspace_abc/def123.pdf",  // Storage 返回的路径
  "fileSize": 2048576,
  "fileType": "pdf",
  "fileHash": "sha256..."
}

// Response 201
{
  "data": {
    "id": "uuid",
    "status": "pending",
    "createdAt": "2026-05-23T10:30:00Z"
  }
}
// → 服务端后台开始分析流程

// Error 413
{ "error": { "code": "FILE_TOO_LARGE", "message": "文件大小超过 20MB 限制" } }

// Error 429 (Free Tier)
{ "error": { "code": "QUOTA_EXCEEDED", "message": "本月免费分析次数已用完 (3/3)" } }
```

#### GET /api/contracts/[id]

```typescript
// Response 200
{
  "data": {
    "contract": {
      "id": "uuid",
      "fileName": "服务合同.pdf",
      "fileType": "pdf",
      "fileSize": 2048576,
      "pageCount": 12,
      "status": "completed",
      "overallRiskScore": 35.5,
      "highRiskCount": 2,
      "mediumRiskCount": 5,
      "lowRiskCount": 10,
      "uploadedBy": { "id": "uuid", "fullName": "张三" },
      "createdAt": "2026-05-23T10:30:00Z"
    },
    "analysis": { /* 引用 analysis 资源 */ }
  }
}

// Error 404
{ "error": { "code": "NOT_FOUND", "message": "合同不存在或已被删除" } }
```

---

### Analysis

| 方法 | 路径 | 说明 | Auth |
|------|------|------|------|
| POST | `/api/contracts/[id]/analyze` | 触发/重新分析 | 需 |
| GET | `/api/contracts/[id]/analysis` | 获取分析结果 | 需 |
| GET | `/api/contracts/[id]/report` | 生成风险报告 | 需 |
| PATCH | `/api/contracts/[id]/analysis/clauses/[clauseId]` | 更新条款批注 | 需 |

#### GET /api/contracts/[id]/analysis

```typescript
// Response 200 (分析完成)
{
  "data": {
    "status": "completed",
    "overallRiskScore": 35.5,
    "summary": "本合同整体风险中等。主要风险集中在第4.2条竞业限制和第7.1条违约责任条款...",
    "modelUsed": "deepseek-v4-flash",
    "analysisDuration": 45000,
    "riskDistribution": {
      "high": 2,
      "medium": 5,
      "low": 10,
      "info": 3
    },
    "clauses": [
      {
        "id": "uuid",
        "clauseNumber": 1,
        "clauseTitle": "4.2 竞业限制",
        "clauseText": "乙方离职后三年内不得从事与本协议相关的任何业务...",
        "riskLevel": "high",
        "riskScore": 85,
        "category": "non_compete",
        "explanation": "竞业限制期限超过《劳动合同法》规定的两年上限",
        "suggestion": "建议修改为两年, 并增加竞业限制补偿金条款",
        "pageNumber": 4,
        "position": { "x": 0.1, "y": 0.35, "width": 0.8, "height": 0.12 }
      }
      // ... more clauses
    ]
  }
}

// Response 200 (分析中)
{
  "data": {
    "status": "analyzing",
    "progress": { "completed": 15, "total": 20 }
  }
}
```

---

### Upload

| 方法 | 路径 | 说明 | Auth |
|------|------|------|------|
| POST | `/api/upload` | 获取预签名上传 URL | 需 |

#### POST /api/upload

```typescript
// Request
{
  "fileName": "服务合同.pdf",
  "fileSize": 2048576,
  "fileType": "application/pdf",
  "workspaceId": "uuid"
}

// Response 200
{
  "data": {
    "uploadUrl": "https://...supabase.co/storage/v1/...",
    "filePath": "workspace_abc/def123.pdf",
    "contractId": "uuid"  // 预创建的合同记录
  }
}
// Client 直接用 uploadUrl 上传文件到 Storage
// 上传完成后用 contractId 触发分析
```

---

### Workspaces (Enterprise)

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET | `/api/workspaces` | 我的工作空间列表 | 需 |
| POST | `/api/workspaces` | 创建工作空间 | Enterprise |
| PATCH | `/api/workspaces/[id]` | 更新设置 | 管理员 |
| DELETE | `/api/workspaces/[id]` | 删除 | Owner |
| GET | `/api/workspaces/[id]/members` | 成员列表 | 需 |
| POST | `/api/workspaces/[id]/members` | 邀请成员 | 管理员 |
| PATCH | `/api/workspaces/[id]/members/[userId]` | 更改角色 | 管理员 |
| DELETE | `/api/workspaces/[id]/members/[userId]` | 移除成员 | 管理员 |

---

### Subscription

| 方法 | 路径 | 说明 | Auth |
|------|------|------|------|
| GET | `/api/subscription` | 当前订阅状态 | 需 |
| POST | `/api/subscription/checkout` | 创建 Stripe Checkout | 需 |
| POST | `/api/subscription/portal` | Stripe Customer Portal | 需 |
| POST | `/api/webhooks/stripe` | Stripe Webhook 处理 | Stripe 签名 |

---

### Usage

| 方法 | 路径 | 说明 | Auth |
|------|------|------|------|
| GET | `/api/usage` | 当前周期用量 | 需 |
| GET | `/api/usage/history` | 历史用量 | 需 |

## 错误码参考

| HTTP 状态 | 错误码 | 说明 | 是否可重试 |
|-----------|--------|------|-----------|
| 400 | `VALIDATION_ERROR` | 请求验证失败 | 否 |
| 401 | `UNAUTHORIZED` | 未登录 | 否 |
| 403 | `FORBIDDEN` | 无权限 | 否 |
| 404 | `NOT_FOUND` | 资源不存在 | 否 |
| 409 | `CONFLICT` | 资源冲突 (如重复邮箱) | 否 |
| 413 | `FILE_TOO_LARGE` | 文件超过大小限制 | 否 |
| 415 | `INVALID_FILE_TYPE` | 不支持的文件格式 | 否 |
| 422 | `UNPROCESSABLE` | 语义错误 (合法 JSON, 无效数据) | 否 |
| 429 | `RATE_LIMITED` | 请求过于频繁 | 是 (等待 Retry-After) |
| 429 | `QUOTA_EXCEEDED` | 免费次数已用完 | 否 (升级套餐) |
| 500 | `INTERNAL_ERROR` | 服务器内部错误 | 是 |
| 502 | `AI_SERVICE_ERROR` | AI 服务暂时不可用 | 是 (已自动降级) |
| 504 | `AI_TIMEOUT` | AI 分析超时 | 是 |

## 公共头

```http
X-Request-Id: uuid-v7          # 请求追踪
X-RateLimit-Limit: 30          # 速率限制
X-RateLimit-Remaining: 25      # 剩余配额
X-RateLimit-Reset: 1700000000  # 重置时间戳
```
