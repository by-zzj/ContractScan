# 前端 API 调用清单

> 自动提取自 `frontend/src/**/*.{ts,tsx}`  
> 提取时间: 2026-05-25

## 通用说明
- 使用 `authFetch` (来自 `@/lib/api/client.ts`) 或 `api` (ApiClient 单例) 发起请求
- 自动附加 JWT Bearer token，401时自动刷新
- baseUrl 来自 `NEXT_PUBLIC_API_URL` (默认空字符串，即相对路径)
- 响应类型使用 `ApiResponse<T>` (client.ts 定义: `{ success, data, meta?, error? }`)

---

## 1. 认证模块

| # | 方法 | 路径 | 调用位置 | 请求体 | 响应处理 | 问题 |
|---|------|------|----------|--------|----------|------|
| F1 | POST | `/api/auth/login` | `lib/api/auth.ts:login()` → `client.ts:api.post()` | `{ email, password }` | res.data.accessToken/refreshToken | ✅ |
| F2 | POST | `/api/auth/register` | `lib/api/auth.ts:register()` → `client.ts:api.post()` | `{ email, password, fullName }` | res.data.accessToken/refreshToken | ⚠️ 缺少 language 字段 |
| F3 | POST | `/api/auth/refresh` | `lib/api/client.ts:_doRefresh()` | `{ refreshToken }` | res.data.accessToken/refreshToken | ✅ |
| F4 | POST | `/api/auth/refresh` | `lib/api/fetch.ts:doRefresh()` | `{ refreshToken }` | json.data.accessToken/refreshToken | ✅ (相对路径版本) |
| F5 | POST | `/api/auth/logout` | `lib/api/auth.ts:logout()` → `client.ts:api.post()` | 无 | - | ✅ |
| F6 | GET | `/api/auth/me` | `lib/api/auth.ts:getCurrentUser()` → `client.ts:api.get()` | 无 | res.data (UserInfo) | ✅ |
| F7 | PUT | `/api/auth/profile` | `settings/page.tsx` → `authFetch()` | `{ fullName, language }` | 检查 res.ok | ⚠️ 缺少 avatarUrl 字段 |
| F8 | POST | `/api/auth/refresh` | `lib/api/client.ts:tryRefresh()` | `{ refreshToken }` | - | ✅ (authFetch 独立刷新) |

---

## 2. 工作区模块

| # | 方法 | 路径 | 调用位置 | 请求体 | 响应处理 | 问题 |
|---|------|------|----------|--------|----------|------|
| F9 | GET | `/api/workspaces` | dashboard, contracts, upload, contract/[id], report, billing, workspace pages | 无 | json.data — 取第一个工作区 | ✅ |
| F10 | GET | `/api/workspaces/{id}/members` | `workspace/page.tsx` | 无 | json.data | ✅ |
| F11 | GET | `/api/workspaces/{id}/subscription` | `billing/page.tsx` | 无 | json.data | ✅ |
| F12 | POST | `/api/workspaces/{id}/invitations` | `invite-dialog.tsx` | `{ email, role }` | 检查 res.ok | ✅ |

---

## 3. 合同模块

| # | 方法 | 路径 | 调用位置 | 请求体 | 响应处理 | 问题 |
|---|------|------|----------|--------|----------|------|
| F13 | GET | `/api/workspaces/{wid}/contracts?page=X&size=X&status=X&sortBy=X&sortOrder=X&search=X` | `hooks/use-contracts.ts` → `authFetch()` | Query params | 期望 `{ data: Contract[], meta: { total, page, pageSize, totalPages } }` | 🔴 page 从0开始(后端从1); size vs pageSize; 后端无分页meta |
| F14 | GET | `/api/workspaces/{wid}/contracts/{id}` | `contracts/[id]/page.tsx`, `contracts/[id]/report/page.tsx` | 无 | json.data (Contract) | ✅ |
| F15 | POST | `/api/workspaces/{wid}/contracts` | `hooks/use-upload.ts` → `api.post()` | `{ fileName, fileSize, fileType }` | res.data.contractId, res.data.uploadUrl | ✅ |

---

## 4. 分析模块

| # | 方法 | 路径 | 调用位置 | 请求体 | 响应处理 | 问题 |
|---|------|------|----------|--------|----------|------|
| F16 | GET | `/api/workspaces/{wid}/contracts/{id}/analysis` | `contracts/[id]/page.tsx`, `contracts/[id]/report/page.tsx` | 无 | json.data (ContractClause[]) | ✅ |
| F17 | POST | `/api/workspaces/{wid}/contracts/{cid}/analysis` | **NOT CALLED**（正确路径未被使用） | - | - | - |
| F18 | **PUT** | `/api/workspaces/{wid}/contracts/{cid}/clauses/{clid}` | `clause-card.tsx` (via PATCH) | `{ isRiskAccepted }` 或 `{ userNote }` | json.data | 🔴 前端用PATCH, 后端是PUT |
| F19 | POST | `/api/contracts/{contractId}/analyze` | `hooks/use-upload.ts` (Step 3) | 无 | 检查 res.ok | 🔴 路径错误: 缺少workspace前缀 |
| F20 | GET | `/api/workspaces/{wid}/contracts/{id}/analysis/status` | 间接(轮询用getContract) | - | - | 未被直接使用 |

---

## 5. 评论模块

| # | 方法 | 路径 | 调用位置 | 请求体 | 响应处理 | 问题 |
|---|------|------|----------|--------|----------|------|
| F21 | GET | `/api/workspaces/{wid}/contracts/{cid}/clauses/{clid}/comments` | `comment-thread.tsx` | 无 | json.data | ✅ |
| F22 | POST | `/api/workspaces/{wid}/contracts/{cid}/clauses/{clid}/comments` | `comment-thread.tsx` | `{ content }` | 检查 res.ok | ✅ |

---

## 6. Dashboard 模块

| # | 方法 | 路径 | 调用位置 | 请求体 | 响应处理 | 问题 |
|---|------|------|----------|--------|----------|------|
| F23 | GET | `/api/workspaces/{id}/dashboard/stats` | `dashboard/page.tsx` | 无 | json.data (DashboardStats) | ✅ |
| F24 | GET | `/api/workspaces/{id}/dashboard/risk-distribution` | `dashboard/page.tsx` | 无 | json.data (RiskDistribution) | ✅ |
| F25 | GET | `/api/workspaces/{id}/dashboard/audit-logs?size=20` | `activity-feed.tsx` | Query: size=20 | json.data | ⚠️ 参数名 size 与后端一致 ✅ |
| F26 | GET | `/api/workspaces/{id}/dashboard/stats/usage` | `workspace/page.tsx` | 无 | json.data (UsageStats) | ✅ |

---

## 7. 账单模块

| # | 方法 | 路径 | 调用位置 | 请求体 | 响应处理 | 问题 |
|---|------|------|----------|--------|----------|------|
| F27 | POST | `/api/billing/checkout` | `billing/page.tsx` | `{ planId, workspaceId }` | json.data.url | 🔴 路径应为 `/api/billing/create-checkout-session`; 字段 planId→priceId; 多余 workspaceId |
| F28 | POST | `/api/billing/portal` | `billing/page.tsx` | `{ workspaceId }` | json.data.url | 🔴 路径应为 `/api/billing/customer-portal`; 不需要请求体 |

---

## 8. 邀请模块

| # | 方法 | 路径 | 调用位置 | 请求体 | 响应处理 | 问题 |
|---|------|------|----------|--------|----------|------|
| F29 | POST | `/api/invitations/{token}/accept` | `invite/[token]/page.tsx` | 无 | 检查 res.ok | ✅ |

---

## 9. 引导模块

| # | 方法 | 路径 | 调用位置 | 请求体 | 响应处理 | 问题 |
|---|------|------|----------|--------|----------|------|
| F30 | POST | `/api/onboarding/seed` | `onboarding-checklist.tsx` | 无 | json.data.contractId | 🔴 后端无此端点 |

---

## 10. 下载模块

| # | 方法 | 路径 | 调用位置 | 请求体 | 响应处理 | 问题 |
|---|------|------|----------|--------|----------|------|
| F31 | GET | `/api/workspaces/{wid}/contracts/{id}/download` | `contracts/[id]/page.tsx` | 无 | json.data.downloadUrl | ✅ |

---

## 类型定义不一致

| 位置 | 类型 | 问题 |
|------|------|------|
| `lib/api/client.ts:33-38` | `ApiResponse<T>` | `{ success, data, meta?, error? }` ✅ 与后端一致 |
| `types/api.ts:100-102` | `ApiResponse<T>` | `{ data: T }` — **缺少 success/error/meta 字段** ❌ |
| `types/api.ts:104-112` | `ApiCollectionResponse<T>` | 定义了 meta 结构，但只有 DashboardController.audit-logs 返回此格式 |
| `lib/api/auth.ts:15-26` | `AuthTokens` | `{ accessToken, refreshToken }` — 缺少 `user` 字段 (后端 LoginResponse 包含 user) |
| `lib/api/fetch.ts:40-52` | `ApiResult<T>` | `{ success, data } | { success, error }` — 另一种简化版类型定义 |
