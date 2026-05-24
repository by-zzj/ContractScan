# 技术栈选型

## 选型原则

- **单人可维护**: 技术栈复杂度与团队规模匹配
- **成本优先**: 优先选择 generous free tier 的服务
- **生态成熟**: 社区活跃、文档完善、AI 辅助开发友好
- **安全合规**: 合同数据敏感，安全不能妥协

## 完整技术栈

### 前端

| 技术 | 版本 | 选型理由 |
|------|------|----------|
| **Next.js** | 14.2+ (App Router) | React 全栈框架，Server Components 减少客户端 JS；App Router 支持嵌套布局、流式渲染 |
| **TypeScript** | 5.4+ | 类型安全，减少运行时错误；合同分析数据结构复杂，类型系统必不可少 |
| **TailwindCSS** | 3.4+ | 原子化 CSS，设计系统一致性；shadcn/ui 的基石 |
| **shadcn/ui** | latest | 无包依赖的组件库，完全可控；专业感组件丰富（Table, Dialog, Tabs, Card） |
| **Lucide Icons** | latest | 开源图标库，风格统一；法律/文档类图标丰富 |
| **TanStack Query** | v5 | 服务端状态管理，缓存策略成熟；减少不必要的 API 请求 |
| **React Hook Form** | v7 | 表单性能最优；与 Zod 深度集成 |
| **Zod** | v3 | TypeScript-first 验证库；前后端共享 schema |
| **next-intl** | v3 | i18n 方案，支持 Server Components；中文/英文从 Day 1 |
| **Recharts** | v2 | 轻量图表库；风险分布图、使用统计图 |

### 后端

| 技术 | 选型理由 |
|------|----------|
| **Next.js Route Handlers** | 无需独立后端服务，减少运维负担；API 路线与前端代码同仓库 |
| **Supabase** | 托管 Postgres + Auth + Storage + Realtime；免费额度慷慨（2项目、500MB DB） |
| **Supabase Auth** | 开箱即用的邮箱/OAuth 认证；RLS 策略直接绑定认证用户 |
| **Supabase Storage** | 合同文件存储；S3 兼容 API；RLS 控制文件访问 |
| **Drizzle ORM** | TypeScript-first ORM；轻量无代码生成；SQL-like API 性能优异；与 Supabase 配合成熟 |
| **Stripe** | 支付标准方案；webhook 驱动的订阅状态管理 |

### AI 服务

| 服务 | 角色 | 单次分析估计成本 |
|------|------|------------------|
| **DeepSeek V4-Flash** | 主力分析模型 | ¥0.01-0.05（10页合同） |
| **Claude Opus 4.7** | 高难度/长合同兜底 | $0.02-0.10（fallback 用） |
| **pdf-parse** | PDF 文本提取 | 免费（本地库） |
| **mammoth** | DOCX 文本提取 | 免费（本地库） |

### 基础设施

| 服务 | 免费额度 | Pro 月费 | 用途 |
|------|----------|----------|------|
| **Vercel** | 100GB 带宽/月 | $20 | 前端 + API 托管 |
| **Supabase** | 2项目/500MB | $25 | 数据库 + Auth + Storage |
| **GitHub Actions** | 2000分钟/月 | 免费 | CI/CD |
| **Sentry** | 5000 errors/月 | 免费 | 错误追踪 |
| **PostHog** | 100万事件/月 | 免费 | 产品分析 |
| **Resend** | 100封/天 | $20 | 事务邮件 |

**总计月成本**: 免费阶段 ¥0，Pro 阶段 ¥400-600/月

## 为什么不是其他选择

| 未选择 | 原因 |
|--------|------|
| tRPC | Next.js App Router + Server Components 已解决端到端类型；tRPC 增加复杂度 |
| Drizzle ORM | Prisma 迁移管理更成熟；AI 辅助开发对 Prisma Schema 支持更好 |
| AWS/GCP | 运维负担重；Vercel + Supabase 满足 0-10万用户阶段 |
| LangChain | 合同分析不需要复杂 Agent 编排；直接调用 API 更可控 |
| PostgreSQL 自建 | Supabase 托管省去 DBA 工作；单人项目不值得自建 |
| Redis | 初期缓存可用 Supabase 查询缓存；1000 DAU 再考虑 |
| Docker/K8s | Vercel 无服务器架构；不需要容器编排 |
