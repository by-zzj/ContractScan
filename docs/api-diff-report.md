# 前后端接口差异报告

> 对比时间: 2026-05-25

## 差异总览

| 严重程度 | 数量 | 说明 |
|----------|------|------|
| 🔴 CRITICAL | 4 | 路径不存在或请求体字段完全错误 |
| 🟡 HIGH | 4 | HTTP方法不匹配、参数名不一致、响应结构不匹配 |
| 🟢 MEDIUM | 3 | 缺少可选字段、类型定义冗余 |

---

## 详细差异

| # | 模块 | 接口 | 问题类型 | 后端定义 | 前端实现 | 严重程度 | 修复建议 |
|---|------|------|----------|----------|----------|----------|----------|
| 1 | 分析 | 触发分析 | **URL路径错误** | `POST /api/workspaces/{wid}/contracts/{cid}/analysis` | `POST /api/contracts/{cid}/analyze` | 🔴 CRITICAL | 修改 `use-upload.ts:147` 路径 |
| 2 | 账单 | 创建结账 | **URL路径+请求体错误** | `POST /api/billing/create-checkout-session` body: `{ priceId }` | `POST /api/billing/checkout` body: `{ planId, workspaceId }` | 🔴 CRITICAL | 修改路径为 `/api/billing/create-checkout-session`，body字段 `planId`→`priceId`，移除 `workspaceId` |
| 3 | 账单 | 客户门户 | **URL路径+请求体错误** | `POST /api/billing/customer-portal` (无body) | `POST /api/billing/portal` body: `{ workspaceId }` | 🔴 CRITICAL | 修改路径为 `/api/billing/customer-portal`，移除请求体 |
| 4 | 引导 | 种子数据 | **后端端点不存在** | 无 | `POST /api/onboarding/seed` | 🔴 CRITICAL | 移除前端调用或在后端创建对应端点 |
| 5 | 分析 | 更新条款 | **HTTP方法不匹配** | `PUT .../clauses/{clauseId}` | `PATCH .../clauses/{clauseId}` | 🟡 HIGH | 前端 `clause-card.tsx` 将 `PATCH` 改为 `PUT` |
| 6 | 合同 | 合同列表 | **查询参数名不一致** | Query: `page`(默认1), `pageSize`(默认20) | Query: `page`(默认0), `size`(默认20) | 🟡 HIGH | 修改 `use-contracts.ts` 参数名 `size`→`pageSize`，`page`起始值改为1 |
| 7 | 合同 | 合同列表 | **响应无分页元数据** | `ApiResponse<List<ContractDto>>`(无meta) | 期望 `{ data, meta: { total, page... } }` | 🟡 HIGH | 后端需改为 `ApiResponse.collection()` 返回分页数据 |
| 8 | 合同 | 合同列表 | **分页起始值** | `page` 从 1 开始 | `page` 从 0 开始 | 🟡 HIGH | 前端 `page` 默认值改为 1 (或后端改为0-based) |
| 9 | 认证 | 注册 | **缺少字段** | `{ email, password, fullName, language }` | `{ email, password, fullName }` | 🟢 MEDIUM | 前端添加 `language` 字段(可选, 默认zh) |
| 10 | 认证 | 更新资料 | **缺少字段** | `{ fullName, avatarUrl, language }` | `{ fullName, language }` | 🟢 MEDIUM | 可选字段, 无影响 |
| 11 | 类型 | ApiResponse | **类型定义重复/不一致** | `types/api.ts:100` 定义 `ApiResponse<T>` = `{ data: T }` 缺少 `success` | `client.ts:33` 定义正确的 `ApiResponse<T>` = `{ success, data, meta?, error? }` | 🟢 MEDIUM | 统一使用 client.ts 中的类型定义 |

---

## 修复优先级

### 立即修复 (CRITICAL)
1. `frontend/src/hooks/use-upload.ts:147` — 分析触发路径
2. `frontend/src/app/(dashboard)/settings/billing/page.tsx:45,66` — 账单路径和请求体
3. `frontend/src/components/onboarding/onboarding-checklist.tsx:65` — 移除不存在的端点

### 尽快修复 (HIGH)
4. `frontend/src/components/contracts/clause-card.tsx:39,56` — PATCH → PUT
5. `frontend/src/hooks/use-contracts.ts:27-28` — 参数名和分页起始值
6. `backend/.../ContractController.java:72` — listContracts 返回分页数据

### 建议修复 (MEDIUM)
7. `frontend/src/lib/api/auth.ts:78` — 添加 language
8. `frontend/src/types/api.ts` — 移除重复的 ApiResponse 定义
