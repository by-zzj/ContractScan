# 后端接口清单

> 自动提取自 `backend/contract-scan-web/src/main/java/.../controller/`  
> 提取时间: 2026-05-25

## 通用说明
- 响应统一封装: `ApiResponse<T>` = `{ success: boolean, data: T, meta?: PaginationMeta, error?: ErrorBody }`
- 认证: JWT Bearer token, 通过 `Authorization: Bearer <token>` 传递
- 所有 `/api/workspaces/**` 下的受保护接口使用 `@RequireWorkspaceRole` AOP 切面校验

---

## 1. Auth 模块 — `/api/auth`

| # | 方法 | 路径 | 功能 | 请求体/参数 | 成功响应 | 认证 |
|---|------|------|------|------------|----------|------|
| 1 | POST | `/api/auth/register` | 用户注册 | `{ email, password, fullName, language }` | 201 `ApiResponse<LoginResponse>` | 无 |
| 2 | POST | `/api/auth/login` | 用户登录 | `{ email, password }` | 200 `ApiResponse<LoginResponse>` | 无 |
| 3 | POST | `/api/auth/refresh` | 刷新令牌 | `{ refreshToken }` | 200 `ApiResponse<LoginResponse>` | 无 |
| 4 | POST | `/api/auth/logout` | 退出登录 | 无 | 200 `ApiResponse<Void>` | JWT |
| 5 | GET | `/api/auth/me` | 获取当前用户 | 无 | 200 `ApiResponse<UserDto>` | JWT |
| 6 | PUT | `/api/auth/profile` | 更新个人资料 | `{ fullName, avatarUrl, language }` | 200 `ApiResponse<UserDto>` | JWT |
| 7 | PUT | `/api/auth/password` | 修改密码 | `{ oldPassword, newPassword }` | 200 `ApiResponse<Void>` | JWT |

**LoginResponse**: `{ accessToken, refreshToken, user: { id, email, fullName } }`  
**UserDto**: `{ id, email, fullName, avatarUrl, language }`

---

## 2. 工作区模块 — `/api/workspaces`

| # | 方法 | 路径 | 功能 | 请求体/参数 | 成功响应 | 认证 |
|---|------|------|------|------------|----------|------|
| 8 | GET | `/api/workspaces` | 列出用户的工作区 | 无 | 200 `ApiResponse<List<WorkspaceDto>>` | JWT |
| 9 | POST | `/api/workspaces` | 创建工作区 | `{ name, slug }` (CreateWorkspaceRequest) | 201 `ApiResponse<WorkspaceDto>` | JWT |
| 10 | GET | `/api/workspaces/{workspaceId}` | 获取工作区详情 | 路径: workspaceId | 200 `ApiResponse<WorkspaceDto>` | JWT + VIEWER |
| 11 | DELETE | `/api/workspaces/{workspaceId}` | 删除工作区 | 路径: workspaceId | 200 `ApiResponse<Void>` | JWT + OWNER |
| 12 | GET | `/api/workspaces/{workspaceId}/members` | 列出成员 | 路径: workspaceId | 200 `ApiResponse<List<MemberDto>>` | JWT + VIEWER |
| 13 | PUT | `/api/workspaces/{workspaceId}/members/{targetUserId}` | 更新成员角色 | 路径: workspaceId, targetUserId; 体: `{ role }` | 200 `ApiResponse<Void>` | JWT + OWNER |
| 14 | DELETE | `/api/workspaces/{workspaceId}/members/{targetUserId}` | 移除成员 | 路径: workspaceId, targetUserId | 200 `ApiResponse<Void>` | JWT + ADMIN |
| 15 | POST | `/api/workspaces/{workspaceId}/invitations` | 邀请成员 | 路径: workspaceId; 体: `{ email, role }` | 201 `ApiResponse<Void>` | JWT + ADMIN |
| 16 | GET | `/api/workspaces/{workspaceId}/subscription` | 获取订阅信息 | 路径: workspaceId | 200 `ApiResponse<SubscriptionInfo>` | JWT + VIEWER |

---

## 3. 邀请模块 — `/api/invitations`

| # | 方法 | 路径 | 功能 | 请求体/参数 | 成功响应 | 认证 |
|---|------|------|------|------------|----------|------|
| 17 | POST | `/api/invitations/{token}/accept` | 接受邀请 | 路径: token | 200 `ApiResponse<Void>` | JWT |

---

## 4. 合同模块 — `/api/workspaces/{workspaceId}/contracts`

| # | 方法 | 路径 | 功能 | 请求体/参数 | 成功响应 | 认证 |
|---|------|------|------|------------|----------|------|
| 18 | POST | `/api/workspaces/{workspaceId}/contracts` | 创建上传记录 | 路径: workspaceId; 体: `{ fileName, fileType, fileSize }` | 201 `ApiResponse<ContractUploadResult>` | JWT + MEMBER |
| 19 | GET | `/api/workspaces/{workspaceId}/contracts` | 合同列表 | Query: status?, search?, sortBy=createdAt, sortOrder=desc, page=1, pageSize=20 | 200 `ApiResponse<List<ContractDto>>` (**无分页元数据**) | JWT + VIEWER |
| 20 | GET | `/api/workspaces/{workspaceId}/contracts/{contractId}` | 合同详情 | 路径: workspaceId, contractId | 200 `ApiResponse<ContractDto>` | JWT + VIEWER |
| 21 | DELETE | `/api/workspaces/{workspaceId}/contracts/{contractId}` | 删除合同 | 路径: workspaceId, contractId | 200 `ApiResponse<Void>` | JWT + ADMIN |
| 22 | GET | `/api/workspaces/{workspaceId}/contracts/{contractId}/download` | 下载合同 | 路径: workspaceId, contractId | 200 `ApiResponse<{ downloadUrl }>` | JWT + VIEWER |

---

## 5. 分析模块 — `/api/workspaces/{workspaceId}/contracts/{contractId}`

| # | 方法 | 路径 | 功能 | 请求体/参数 | 成功响应 | 认证 |
|---|------|------|------|------------|----------|------|
| 23 | POST | `.../analysis` | 触发分析 | 路径: workspaceId, contractId | 202 `ApiResponse<String>` | JWT + MEMBER |
| 24 | GET | `.../analysis` | 获取条款列表 | 路径: workspaceId, contractId | 200 `ApiResponse<List<ContractClause>>` | JWT + VIEWER |
| 25 | PUT | `.../clauses/{clauseId}` | 更新条款 | 路径: workspaceId, contractId, clauseId; 体: `{ userNote?, isRiskAccepted?, riskLevel? }` | 200 `ApiResponse<ContractClause>` | JWT + MEMBER |
| 26 | GET | `.../analysis/status` | 分析状态 | 路径: workspaceId, contractId | 200 `ApiResponse<Map>` | JWT + VIEWER |
| 27 | POST | `.../analysis/recover` | 重试失败分析 | 路径: workspaceId, contractId | 202 `ApiResponse<String>` | JWT + MEMBER |

---

## 6. 评论模块 — `/api/workspaces/{workspaceId}/contracts/{contractId}/clauses/{clauseId}/comments`

| # | 方法 | 路径 | 功能 | 请求体/参数 | 成功响应 | 认证 |
|---|------|------|------|------------|----------|------|
| 28 | GET | `.../comments` | 列出评论 | 路径: workspaceId, contractId, clauseId | 200 `ApiResponse<List<CommentResponse>>` | JWT + VIEWER |
| 29 | POST | `.../comments` | 创建评论 | 路径: workspaceId, contractId, clauseId; 体: `{ content }` | 201 `ApiResponse<CommentResponse>` | JWT + MEMBER |
| 30 | DELETE | `.../comments/{commentId}` | 删除评论 | 路径: workspaceId, contractId, clauseId, commentId | 200 `ApiResponse<Void>` | JWT + MEMBER |

---

## 7. Dashboard 模块 — `/api/workspaces/{workspaceId}/dashboard`

| # | 方法 | 路径 | 功能 | 请求体/参数 | 成功响应 | 认证 |
|---|------|------|------|------------|----------|------|
| 31 | GET | `.../stats` | 仪表盘统计 | 路径: workspaceId | 200 `ApiResponse<DashboardStats>` | JWT + VIEWER |
| 32 | GET | `.../risk-distribution` | 风险分布 | 路径: workspaceId | 200 `ApiResponse<RiskDistribution>` | JWT + VIEWER |
| 33 | GET | `.../audit-logs` | 审计日志 | Query: action?, page=0, size=20 | 200 `ApiResponse.collection(List, total, page, size)` | JWT + VIEWER |
| 34 | GET | `.../stats/usage` | 用量统计 | 路径: workspaceId | 200 `ApiResponse<UsageStats>` | JWT + VIEWER |

---

## 8. 账单模块 — `/api/billing`

| # | 方法 | 路径 | 功能 | 请求体/参数 | 成功响应 | 认证 |
|---|------|------|------|------------|----------|------|
| 35 | POST | `/api/billing/create-checkout-session` | 创建结账会话 | `{ priceId }` | 200 `ApiResponse<{ url }>` | JWT |
| 36 | POST | `/api/billing/customer-portal` | 客户门户 | 无 | 200 `ApiResponse<{ url }>` | JWT |

---

## 9. Webhook 模块 — `/api/webhooks/stripe`

| # | 方法 | 路径 | 功能 | 请求体/参数 | 成功响应 | 认证 |
|---|------|------|------|------------|----------|------|
| 37 | POST | `/api/webhooks/stripe` | Stripe Webhook | Header: Stripe-Signature; 体: raw JSON | 200 `ApiResponse<Void>` | Stripe签名 |

---

## 10. 健康检查

| # | 方法 | 路径 | 功能 | 请求体/参数 | 成功响应 | 认证 |
|---|------|------|------|------------|----------|------|
| 38 | GET | `/api/health` | 健康检查 | 无 | 200 `ApiResponse<{ status, service }>` | 无 |

---

## 后端不存在但前端调用的端点

| 路径 | 前端调用位置 | 状态 |
|------|-------------|------|
| `POST /api/onboarding/seed` | `onboarding-checklist.tsx` | **后端不存在** |
