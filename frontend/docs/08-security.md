# 安全架构设计

> 由 security-reviewer Agent 设计, 涵盖认证、授权、文件安全、API 安全、数据加密、租户隔离、成本控制

## 安全保证汇总

| 保证 | 机制 |
|------|------|
| 用户 A 不能读取用户 B 的合同 | contracts 表 RLS, PostgREST 强制执行 |
| 用户 A 不能分析用户 B 的合同 | contract_analyses + clause_risks 表 RLS |
| Free 用户不超 3次/月 | profiles.monthly_usage_count + budget gate |
| 无硬编码密钥 | 所有密钥在环境变量, pre-commit hook 检查 |
| 无 SQL 注入 | PostgREST 参数化查询 + Supabase SDK Builder |
| 无 XSS | Zod 验证 + Next.js 自动转义 + CSP 头 |
| 无路径遍历 | 服务端生成存储路径, 无用户输入参与 |
| 无未授权文件类型 | 4 层验证 (客户端/Magic Bytes/Storage 配置/DB CHECK) |
| 无过期 Token | 1h JWT + refresh rotation + session timebox |
| AI 成本可控 | 每层预算上限 + 单次分析成本限制 + 实时门控 |

---

## 1. 认证架构

### JWT via Supabase Auth (httpOnly Cookie)

```
┌──────────────────────────────────────────────────────────┐
│                  认证流程                                  │
│                                                           │
│  Browser          Next.js BFF          Supabase Auth      │
│    │                   │                     │             │
│    │ POST /login       │                     │             │
│    │──────────────────►│                     │             │
│    │                   │ signInWithPassword  │             │
│    │                   │────────────────────►│             │
│    │                   │   { access_token,   │             │
│    │                   │     refresh_token } │             │
│    │                   │◄────────────────────│             │
│    │ Set-Cookie:       │                     │             │
│    │ access_token      │                     │             │
│    │ (httpOnly,Secure, │                     │             │
│    │  SameSite=Lax)    │                     │             │
│    │◄──────────────────│                     │             │
│    │                   │                     │             │
│  Token 安全属性:       │                     │             │
│  • httpOnly — JS 不可读 (防 XSS 窃取)        │             │
│  • Secure — 仅 HTTPS 传输                    │             │
│  • SameSite=Lax — 防 CSRF                    │             │
│  • 15 分钟 Access Token 过期                 │             │
│  • Refresh Token 轮换 (一次一换)             │             │
└──────────────────────────────────────────────────────────┘
```

### Supabase Auth 配置

```toml
[auth]
site_url = "https://app.contractscan.com"
jwt_expiry = 900                     # 15 分钟 (access token 短效)

[auth.email]
enable_signup = true
double_confirm_changes = true
enable_confirmations = true

[auth.session]
refresh_token_rotation_enabled = true
timebox = "7d"                       # 最长 7 天强制重新登录
inactivity_timeout = "15m"           # 15 分钟无操作过期
```

### OAuth 提供商

| 提供商 | 用途 |
|--------|------|
| Google | B2B 最常用 (Workspace 集成) |
| Microsoft (Azure AD) | 企业客户 |
| GitHub | 开发者友好 |
| 微信 (通过 Auth0 桥接) | 国内市场 |

### 中间件保护

```typescript
// middleware.ts
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // 受保护路由
  if (pathname.startsWith('/contracts') ||
      pathname.startsWith('/upload') ||
      pathname.startsWith('/settings')) {

    const supabase = createServerClient(/* ... */)
    const { data: { session } } = await supabase.auth.getSession()

    if (!session) {
      return NextResponse.redirect(new URL('/login', request.url))
    }
  }

  // Admin 路由额外检查
  if (pathname.startsWith('/admin')) {
    const { data: member } = await supabase
      .from('workspace_members')
      .select('role')
      .eq('user_id', session.user.id)
      .single()

    if (member?.role !== 'admin' && member?.role !== 'owner') {
      return NextResponse.redirect(new URL('/dashboard', request.url))
    }
  }
}
```

---

## 2. 文件上传安全

### 四层验证

```
Layer 1: 客户端 (UX, 非安全)
  → 检查扩展名 (.pdf/.docx)
  → 检查 MIME type
  → 检查文件大小 (20MB)

Layer 2: Magic Bytes 验证 (安全边界)
  → 读取文件头字节
  → PDF: %PDF (25 50 44 46)
  → DOCX: PK (50 4B 03 04)

Layer 3: Supabase Storage 配置
  → allowed_mime_types 白名单
  → file_size_limit: 20MB
  → Bucket 非公开 (仅 Signed URL 访问)

Layer 4: 数据库 CHECK 约束
  → mime_type IN ('application/pdf', 'application/...docx')
  → file_size > 0 AND <= 20971520
```

### 存储路径安全

```typescript
// 服务端生成, 禁用用户输入
function generateStoragePath(workspaceId: string, ext: string): string {
  return `${workspaceId}/${crypto.randomUUID()}.${ext}`
}
// 例: "ws_abc123/a1b2c3d4.pdf"
// 防路径遍历: 无 ../../../etc/passwd 可能
```

### Signed URL 模式

- 所有文件访问通过 5 分钟过期的 Signed URL
- 下载 API 先验证 RLS (用户是否有权访问此合同)
- Bucket 完全私有, 不可枚举

---

## 3. API 安全

### 速率限制 (Upstash Redis 滑动窗口)

| 端点 | 限制 | 理由 |
|------|------|------|
| `/api/contracts/upload` | 10/min/用户 | 大文件上传成本高 |
| `/api/contracts/[id]/analyze` | 5/min/用户 | AI 调用花钱 |
| `/api/contracts` (列表) | 30/min/用户 | 正常浏览 |
| `/api/auth/*` | 5/min/IP | 防暴力破解 |
| Webhook | 60/min | Stripe 回调 |

### CSRF 防护

- **SameSite=Lax** Cookie → 阻止跨站 POST/PUT/DELETE
- **Origin 验证中间件** → 拒绝非白名单域名的 API 请求

### 输入验证 (Zod)

```typescript
const contractUploadSchema = z.object({
  workspaceId: z.string().uuid(),
  file: z.instanceof(File).refine(
    f => ['application/pdf', 'application/...docx'].includes(f.type),
    '仅支持 PDF 和 DOCX 格式'
  ).refine(
    f => f.size <= 20 * 1024 * 1024,
    '文件大小不能超过 20MB'
  ),
})
```

---

## 4. 数据安全

### 加密策略

| 状态 | 方案 |
|------|------|
| 传输中 | TLS 1.3 强制, HSTS (max-age=63072000) |
| PostgreSQL 存储 | Supabase AES-256 透明加密 |
| 敏感字段 (条款文本) | pgsodium 应用层加密 (Vault 密钥管理) |
| 备份 | AES-256 加密 (Supabase 默认 + S3 SSE) |

### PII (个人身份信息) 处理

- **合同内容绝不记录到日志** — 日志仅含 contract_id
- **AI 提示词最小化** — 仅提取条款级元数据, 不传输完整合同
- **不使用用户数据训练模型** — DeepSeek/Claude API 均不用于训练
- **日志脱敏** — 自动 redact API Key 模式 (`sk-...`)

### 数据保留与删除

| 数据类型 | 保留期 | 删除触发 |
|----------|--------|----------|
| 活跃合同 | 永久 (账户活跃期间) | 用户删除 |
| 软删除合同 | 30 天 | 每日 Cron 清理 |
| API 用量日志 | 12 个月 | 月度 Cron |
| 审计日志 | 3 年 | 季度 Cron |
| 账户数据 | 删除后 30 天 | 账户删除 webhook |

### 备份策略

- **Supabase PITR**: 7 天内任意时间点恢复 (秒级精度)
- **每日自动备份**: 保留 7 天
- **迁移前手动备份**: pg_dump 至独立 S3
- **季度恢复演练**: 验证备份完整性和 RTO

---

## 5. 租户隔离

### 五层隔离

```
Layer 1: JWT Claims → { tenant_id, role }
Layer 2: BFF 中间件 → 验证 JWT + 注入租户上下文
Layer 3: API Route → Zod 验证 + RLS 前置检查
Layer 4: PostgreSQL RLS → 每条查询自动过滤 (不可绕过)
Layer 5: Object Storage → 按 {tenant_id}/{uuid} 组织, IAM 限制
```

### RLS 策略设计

```sql
-- 核心模式: 所有租户隔离表都遵循此模式
CREATE POLICY "租户隔离: 仅工作空间成员"
  ON contracts FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM workspace_members
      WHERE workspace_id = contracts.workspace_id
        AND user_id = auth.uid()
    )
  );
```

### 权限矩阵

| 操作 | Viewer | Member | Admin | Owner |
|------|--------|--------|-------|-------|
| 查看合同 | ✓ | ✓ | ✓ | ✓ |
| 上传/分析合同 | ✗ | ✓ | ✓ | ✓ |
| 删除自己的合同 | ✗ | ✓ | ✓ | ✓ |
| 删除任何合同 | ✗ | ✗ | ✓ | ✓ |
| 邀请/移除成员 | ✗ | ✗ | ✓ | ✓ |
| 更改工作空间设置 | ✗ | ✗ | ✓ | ✓ |
| 删除工作空间 | ✗ | ✗ | ✗ | ✓ |
| 管理订阅 | ✗ | ✗ | ✗ | ✓ |

---

## 6. AI 成本管理与降级

### 断路器模式

```
请求 → DeepSeek V4-Flash (主)
  ├── 成功 → 返回结果
  ├── 超时 (10s) → 重试 1 次
  │   └── 仍失败 → 标记 unhealthy
  ├── 5xx 错误 → 标记 unhealthy
  ├── 429 (限流) → 切换 API Key 重试
  │   └── 所有 Key 耗尽 → 标记 unhealthy
  └── unhealthy → Fallback Claude Haiku
      ├── 成功 → 返回 + 记录 fallback 事件
      └── 失败 → 返回错误 "分析服务暂时不可用"

恢复: 每 30s 对 DeepSeek 做健康检查, 恢复后切回
```

### 每次分析成本 (20 页合同)

| 组件 | Token 估算 | DeepSeek 成本 | Claude 成本 |
|------|-----------|--------------|-------------|
| System Prompt | 1,500 | $0.0002 | $0.0004 |
| 合同文本 | 14,000 | $0.0020 | $0.0035 |
| 分析输出 | 4,000 | $0.0011 | $0.0050 |
| **合计** | **19,500** | **$0.0033** | **$0.0089** |

### 每层预算上限

| 层级 | 月分析次数 | 月成本上限 | 告警阈值 |
|------|-----------|-----------|----------|
| Free | 3 次 | $0.05 | 80% (2 次) |
| Pro | 无限 | $5.00 | 70%→邮件, 90%→暂停 |
| Enterprise | 无限 | $100/工作空间 | 75%→邮件, 90%→暂停 |

### AI 分析结果缓存

SHA-256(条款文本 + 语言) → 完全相同的条款 7 天内返回缓存结果
→ 标准条款 (NDA, 赔偿, 保密) 命中率预计 60%+
→ 大幅降低 AI 调用量和用户等待时间

---

## 7. CSP 与安全头

```typescript
// next.config.js
async headers() {
  return [{
    source: '/(.*)',
    headers: [
      { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      { key: 'Content-Security-Policy', value: `
        default-src 'self';
        script-src 'self' https://js.stripe.com;
        style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
        img-src 'self' data: https:;
        font-src 'self' https://fonts.gstatic.com;
        connect-src 'self' https://*.supabase.co https://api.deepseek.com https://api.anthropic.com;
        frame-src 'self' https://js.stripe.com;
        object-src 'none';
        base-uri 'self';
      `.replace(/\s+/g, ' ').trim() },
    ],
  }]
}
```

## 安全检查清单 (上线前)

- [ ] 所有 API Key 在环境变量, .env.local 在 .gitignore
- [ ] RLS 策略在所有租户隔离表上启用并通过集成测试
- [ ] 文件上传 Magic Bytes 验证生效
- [ ] Signed URL 5 分钟过期 + RLS 前置检查
- [ ] 速率限制在所有 API 端点上启用
- [ ] CSP 头配置且不阻塞合法请求
- [ ] HSTS 头已设置 (preload)
- [ ] AI 成本门控已测试 (超出预算时正确阻止)
- [ ] 日志脱敏已启用
- [ ] 备份已配置且已测试恢复
- [ ] 无合同内容出现在日志中
- [ ] Stripe webhook 签名验证
- [ ] CORS 仅允许生产域名
