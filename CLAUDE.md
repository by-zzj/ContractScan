# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

ContractScan AI — 智能合同风险分析平台。AI-powered contract risk analysis SaaS supporting PDF/DOCX upload, clause-by-clause risk scoring (13 categories, 4 levels), team workspaces, Stripe subscriptions, and audit logging.

**Current state:** Migrating from Supabase (PostgreSQL + Auth + Storage) monolithic Next.js → Java Spring Boot backend + Next.js frontend (纯前端). The backend is functional; the frontend still uses Supabase and needs adaptation.

```
frontend/   → Next.js 16 (App Router, TypeScript 5, Tailwind CSS 4, shadcn/ui)
backend/    → Spring Boot 3.3 + Maven multi-module + MySQL 8.0 + MyBatis-Plus 3.5.7 + MinIO
```

## Build & Test Commands

### Backend (Spring Boot Maven Multi-Module)

```bash
cd backend
# IMPORTANT: JDK 17 required. Default java on PATH may be JDK 8 — override:
JAVA_HOME="D:\DevelopmentTool\JDK17" ./mvnw test -pl contract-scan-web -am

# Build all modules
JAVA_HOME="D:\DevelopmentTool\JDK17" ./mvnw compile

# Test only one module (e.g. service)
JAVA_HOME="D:\DevelopmentTool\JDK17" ./mvnw test -pl contract-scan-service -am

# Run a single test class
JAVA_HOME="D:\DevelopmentTool\JDK17" ./mvnw test -pl contract-scan-service -Dtest="ClauseChunkerTest" -am

# Run JaCoCo coverage report
JAVA_HOME="D:\DevelopmentTool\JDK17" ./mvnw verify
```

### Frontend (Next.js)

```bash
cd frontend
npm run dev          # start dev server (Turbopack, port 3000)
npm run build        # production build
npm run lint         # ESLint
npm run typecheck    # tsc --noEmit
npm test             # Vitest unit tests
npm run test:e2e     # Playwright E2E tests
npm run format       # Prettier
```

### Database (MySQL)

```bash
# MySQL is local: root/root@localhost:3306, database: contract_scan
mysql -u root -proot contract_scan -e "SHOW TABLES;"
# Flyway migration runs automatically on Spring Boot startup (flyway.enabled: true)
# History table already seeded — do NOT re-run V1__init_schema.sql manually
```

## Backend Architecture

Maven multi-module layered from bottom → top:

| Module | Purpose |
|---|---|
| `contract-scan-common` | Enums, DTOs (`ApiResponse`), exceptions (`AppException`, `BusinessExceptions`), utilities |
| `contract-scan-domain` | Entity classes + MyBatis-Plus Mapper interfaces (no XML — pure annotation-driven) |
| `contract-scan-service` | Business logic: `auth/`, `workspace/`, `contract/`, `analysis/ai/`, `subscription/`, `audit/`, `dashboard/`, `file/`, `email/`, `usage/`, `ratelimit/` |
| `contract-scan-web` | Controllers, Spring Security config, JWT filter, AOP workspace auth aspect, `@ControllerAdvice` exception handler, Flyway migration resources |

### Key Backend Conventions

- **Entities** use `@TableName`, `@TableId(type = IdType.ASSIGN_UUID)`, `@TableLogic` (soft delete), `@TableField`. No JPA — MyBatis-Plus LambdaQueryWrapper for queries.
- **Constructor injection** everywhere (no `@Autowired` on fields). Controllers and services are thin; mappers extend `BaseMapper<T>`.
- **ApiResponse envelope**: `ApiResponse.ok(data)`, `ApiResponse.collection(list, total, page, size)`, `ApiResponse.error(status, code, message)`. Uses Java `record`.
- **Error handling**: `AppException` (code + status) thrown by services, caught by `GlobalExceptionHandler`. NEVER expose stack traces to clients — generic 500 message.
- **JWT auth**: `JwtAuthFilter` (OncePerRequestFilter) extracts Bearer token → validates via `JwtTokenProvider` → sets SecurityContext. Public endpoints whitelisted in `SecurityConfig`. BCrypt(12).
- **Workspace auth**: `@RequireWorkspaceRole` annotation + `WorkspaceAuthAspect` AOP — verifies user membership before controller methods.
- **DB migration**: Flyway `V1__init_schema.sql` creates all 14 tables. MySQL 8.0 with CHECK constraints (enum validation), JSON columns, foreign keys with CASCADE.
- **Config**: `application.yml` uses env-var defaults (`${DB_URL:jdbc:mysql://localhost:3306/contract_scan?...}`). MinIO, Stripe, Resend, AI keys all externalized.

### Controller Test Pattern (WebMvcTest)

```java
@WebMvcTest(HealthController.class)
@AutoConfigureMockMvc(addFilters = false)  // disable Security filter chain
class HealthControllerTest {
    @MockBean JwtTokenProvider jwtTokenProvider;  // needed because JwtAuthFilter @Component scans it
    @MockBean JwtAuthFilter jwtAuthFilter;
    @Autowired MockMvc mockMvc;
}
```

### Service Test Pattern (MockitoExtension)

When mocking MyBatis-Plus `insert()`, use `thenAnswer` to simulate ID auto-generation:
```java
when(mapper.insert(any(Entity.class))).thenAnswer(inv -> {
    Entity e = inv.getArgument(0);
    e.setId(TEST_ID);
    return 1;
});
```

## Frontend Architecture

Next.js 16 App Router with route groups:
- `(auth)/` — login, signup, forgot-password (public)
- `(dashboard)/` — contracts, upload, dashboard, workspace, settings (protected)
- `api/` — Next.js API Route Handlers (being replaced by Spring Boot backend)
- `invite/[token]/` — workspace invitation acceptance (public)
- `pricing/` — public pricing page

### Key Frontend Libraries
- **State**: Zustand 5 (client), TanStack React Query 5 (server state)
- **Auth**: Supabase Auth (to be replaced with JWT-based auth against Spring Boot)
- **DB**: Drizzle ORM + Supabase PostgreSQL (to be replaced by Spring Boot API calls)
- **AI pipeline**: `lib/ai/client.ts` (DeepSeek → Claude fallback) + `lib/ai/circuit-breaker.ts` + `lib/analysis/chunker.ts`
- **File parsing**: `lib/parsers/pdf.ts` (pdfjs-dist) + `lib/parsers/docx.ts` (mammoth)
- **Payments**: Stripe Checkout + Webhooks via `lib/stripe/index.ts`
- **Middleware**: `src/middleware.ts` → Supabase session refresh + route protection (to be rewritten for JWT)

## Database

14 tables in MySQL `contract_scan`: `workspaces`, `profiles`, `workspace_members`, `workspace_invitations`, `contracts`, `contract_clauses`, `clause_comments`, `subscriptions`, `subscription_events`, `usage_records`, `audit_logs`, `ai_analysis_cache`, `stripe_events`, `rate_limits`.

UUID primary keys are `CHAR(36)`. Enums simulated with `VARCHAR` + `CHECK` constraints. Soft delete on `contracts` via `deleted_at`. `flyway_schema_history` seeded with V1 — Flyway `baseline-on-migrate: true` handles this.

## Docker Compose

`backend/docker-compose.yml` defines MySQL 8.0 + MinIO + Spring Boot app. MySQL and MinIO have healthchecks; app depends on both being healthy.

```bash
cd backend && docker-compose up -d
# MinIO console: http://localhost:9001 (minioadmin/minioadmin)
# Creates bucket: contracts (must be created manually or via app startup)
```

## Repo

https://github.com/by-zzj/ContractScan
