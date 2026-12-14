# L2 Generation Guide

L2 files are injected only when the prompt matches a keyword. Each file ~100–150 lines.
Create only the domains the project actually uses.

---

## Domain: backend

**Create when:** the project has a BE (NestJS / Express / FastAPI / Spring / etc.)

**Default keywords:**
```json
["api", "service", "controller", "module", "dto", "repository", "endpoint",
 "guard", "interceptor", "middleware", "pipeline", "jwt", "backend",
 "migration", "entity", "swagger", "queue", "redis"]
```
Add framework-specific keywords: `"nestjs"`, `"express"`, `"fastapi"`, `"django"`, `"spring"`

**Required content:**
- Module/service pattern of the framework in use
- Repository/ORM pattern
- Auth pattern (guard, middleware, decorator)
- Request/Response convention
- Error handling convention
- Module registration pattern (if there is a global module)

---

## Domain: frontend

**Create when:** the project has a FE (Next.js / React / Vue / Angular / etc.)

**Default keywords:**
```json
["component", "page", "hook", "form", "react", "nextjs", "tsx", "frontend",
 "tanstack", "zustand", "axios", "ui", "layout"]
```
Add `"vue"`, `"angular"`, `"nuxt"`, `"vite"` depending on the stack

**Required content:**
- Component structure pattern
- State management pattern
- API service + data fetching pattern (React Query / SWR / etc.)
- Form handling pattern
- Auth / cookie / token pattern
- Import conventions (barrel import, alias, etc.)
- Common display rules (date format, number format, empty state)

---

## Domain: database

**Create when:** the project has an ORM or query builder (TypeORM, Prisma, SQLAlchemy, etc.)

**Default keywords:**
```json
["entity", "table", "column", "postgres", "schema", "query",
 "index", "relation", "migration", "seed"]
```
Add ORM-specific ones: `"typeorm"`, `"prisma"`, `"sequelize"`, `"drizzle"`

**Required content:**
- Entity/Model pattern (naming, base class, timestamps)
- Repository pattern, if any
- Migration naming convention
- Existing entities table (entity name → table name)
- Complex relationships (cross-entity dependencies)
- Soft delete vs hard delete pattern

---

## Domain: style

**Create when:** the project has a custom design system or a clear style guide

**Default keywords:**
```json
["color", "font", "style", "design", "tailwind", "css", "theme",
 "spacing", "typography", "figma", "border", "shadow", "palette"]
```

**Required content:**
- Color palette (exact hex values, never invented)
- Typography scale (font family, size, weight)
- Spacing scale
- Component variants pattern
- Dark mode strategy (if any)
- Rule: NEVER hardcode colors outside the system

---

## Domain: contracts

**Create when:** the project is a fullstack monorepo with a shared types package (`packages/contracts/` or similar)

**Default keywords:**
```json
["contracts", "packages", "shared types", "interface", "dto",
 "api types", "request", "response", "abi", "barrel"]
```

**Required content:**
- Package name and import path: `import { ... } from '@{project}/contracts'`
- `api/` directory structure: one file per feature (`api/{feature}.ts`)
- Barrel export pattern (`index.ts` re-exports every feature file)
- Common types location: `api/common.ts` (ApiResponse<T>, PageMeta, PageQueryParams, ...)
- Enums location: `api/enums.ts` (shared enums used across features)
- ABI location: `abi/` (if there are blockchain smart contracts)
- Rule: BE and FE do NOT create their own types — every API contract goes through this package
- Rule: this package is standalone — it does NOT import other packages in the monorepo
- When to add a new type: each new feature → add `api/{feature}.ts` + re-export it in `index.ts`

---

## Custom domains

Add more domains when the project has a specific layer:

| Domain | Suggested keywords | When to create |
|---|---|---|
| `blockchain` | `chain`, `contract`, `wallet`, `tx`, `anchor`, `merkle` | Has smart contracts / on-chain logic |
| `queue` | `queue`, `worker`, `job`, `bullmq`, `celery`, `kafka` | Has async job processing |
| `testing` | `test`, `jest`, `spec`, `mock`, `e2e`, `cypress` | Has complex test conventions |
| `devops` | `docker`, `ci`, `deploy`, `env`, `nginx`, `k8s` | Has a specific infra setup |
| `mobile` | `react-native`, `flutter`, `ios`, `android`, `expo` | Has a mobile app |

---

## Manifest entry format

Each domain is added to `.claude/manifest.json` in this format:
```json
"{domain}": {
  "keywords": ["keyword1", "keyword2", ...],
  "file": "wiki/global/ai-context/L2-domain/{domain}.md"
}
```
