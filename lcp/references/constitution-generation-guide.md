# Constitution Generation Guide

`.specify/memory/constitution.md` = single source of truth for spec-kit.
Every `/speckit.*` command reads this file before generating a spec/plan/tasks.

Unlike L1 (general AI context), the constitution contains:
- Full detail on implementation patterns
- The list of existing entities/models
- Shared services and how to use them
- A checklist for creating a new feature
- A detailed feature dependency graph

---

## Structure Template

```markdown
# {Project Name} Constitution

This constitution is the **single source of truth** for all coding rules, architecture, and conventions.
Every spec-kit command (`/speckit.specify`, `/speckit.plan`, `/speckit.tasks`, `/speckit.implement`) **MUST** comply with these principles.

High-level domain context & business flows: `wiki/global/project-overview.md`
Technical architecture details: `wiki/global/architecture.md`

## Core Principles

### I. {Data/API Contract Strategy}
{Describe how types/contracts are defined and shared between BE/FE}

**If monorepo with shared types package:**
- Package: `@{project}/contracts` at `packages/contracts/`
- Import pattern: `import { CreateXRequest, XResponse } from '@{project}/contracts'`
- Structure: `packages/contracts/api/{feature}.ts` per feature, `packages/contracts/index.ts` barrel
- Common types: `packages/contracts/api/common.ts` (ApiResponse<T>, PageMeta, ...)
- Enums: `packages/contracts/api/enums.ts`
- ABI (if blockchain): `packages/contracts/abi/`
- Rule: BE and FE do NOT create their own types — every API contract goes through this package
- Rule: the package is standalone — it does NOT import other packages in the monorepo
- When adding a new feature: create `packages/contracts/api/{feature}.ts` + re-export in `index.ts`

**If separate repos (OpenAPI / tRPC / GraphQL):**
- {describe how the schema is generated and consumed}

### II. Database — Already Created (use existing, update if needed)
{List every entity/model by feature}
- {Feature 001}: {table1}, {table2}
- {Feature 002}: {table3}, {table4}

### III. Shared Infrastructure (USE, DO NOT recreate)
{List the existing shared services, validators, utilities}
- {ServiceName}: location, purpose, usage
- {Middleware}: location, when to use

### IV. Error Codes & Enums — Already Centralized
{Path to the error codes and enums files}
{Convention for adding new ones (append only, never delete)}

### V. Dependency Isolation
| Package | Can import | CANNOT import |
|---|---|---|
| `@{pkg}/contracts` | (standalone) | All other packages |
| `@{pkg}/backend` | `@{pkg}/contracts` | FE packages, `@{pkg}/commons` |
| FE apps | `@{pkg}/contracts`, `@{pkg}/commons` | Backend, other FE apps |
| `@{pkg}/commons` | (standalone) | All other packages |

### VI. Backend Architecture ({Framework})
{3–5 most important architecture points}
- Layer structure
- Module/DI pattern
- Response convention
- Auth pattern
- Env var validation

### VII. Frontend Architecture ({Framework})
{3–5 most important architecture points}
- Component source (shared library vs app-local)
- State management pattern
- API call pattern
- Form pattern
- Styling convention

### VIII. Naming Conventions
{File, class, function, DB table, column, API endpoint conventions}

## What You Need to Create per Feature

### Backend
{Numbered checklist of files/classes to create per feature}

### Frontend
{Numbered checklist of files/components to create}

### Contracts (if monorepo)
1. Create `packages/contracts/api/{feature-slug}.ts` with request/response interfaces
2. Re-export in `packages/contracts/index.ts`
3. Import in BE service and FE API layer from `@{project}/contracts`

### Already exists (use & update, do NOT recreate)
{List what already exists; devs only update it}

### Post-generation (REQUIRED after every /speckit.specify)

After creating `wiki/specs/{id}-{name}/spec.md`, you MUST:

1. **Update L3 index** — append the new spec entry to `wiki/global/ai-context/L3-reference/L3-index.md`:
   ```
   - [spec.md](../../../specs/{id}-{name}/spec.md) — {feature title} ({N} lines)
   ```

2. **Sync project-overview.md** — read the new spec, then check `wiki/global/project-overview.md`:
   - New feature not described → add feature description to the Features section
   - New actor not listed → add actor to the Actors section
   - New business rule → add to Business Rules section
   - If nothing new → skip (do not rewrite existing content)

## Feature Dependency Graph

```
{Feature map as an ASCII tree, like L1 but more detailed}
```

{Cross-feature dependencies prose}

## Governance

This constitution is automatically injected into every spec-kit command.
Any amendment requires updating:
1. `.specify/memory/constitution.md` (this file)
2. `wiki/global/project-overview.md`
3. `wiki/global/architecture.md`
4. `CLAUDE.md`

**Version**: 1.0.0 | **Ratified**: {date}
```

---

## Constitution vs L1

| Aspect | L1 (AI context) | Constitution (spec-kit) |
|---|---|---|
| Injected when | Every prompt | Only /speckit.* commands |
| Token budget | ~300 tokens | Unlimited (~500–800 lines) |
| Content | Summary + critical rules | Full implementation guide |
| Entities | Cross-feature dependencies | Full entity list |
| Examples | Short code snippets | Full usage patterns |
| Audience | AI coding assistant | AI spec/plan/tasks generator |

---

## Extraction from Requirements

When generating the constitution from requirements + WBS:

**Section I — Contract Strategy:**
- Monorepo + `packages/contracts/` already exists → document the existing structure
- Monorepo + no `packages/contracts/` yet → the skill created a scaffold in Step 6.5; reference it
- Separate repos → OpenAPI / GraphQL schema / tRPC
- Unclear → propose a shared types package, write a placeholder

**Section II — Database:**
- Extract from the WBS feature list → which entities each feature has
- Details unknown yet → write placeholder `{feature}: TBD - to be defined during implementation`

**Section III — Shared Infrastructure:**
- Infer from the tech stack:
  - NestJS → shared core module / validation pipe pattern
  - Auth → JWT/session guard pattern
  - File upload → S3/local storage service
  - Email → Mailer service

**Section V — Dependency Isolation:**
- Mandatory for a monorepo with ≥2 packages
- Extract from the `packages/*/package.json` `dependencies` field to determine allowed imports
- No packages/ → skip the section

**Section VI/VII — Architecture:**
- Copy the standard patterns of the tech stack (NestJS = 3-layer, Next.js = App Router conventions)
- Customize to the constraints in the requirements

**Feature Dependency Graph:**
- Extract from the WBS dependency column or infer from the data flow in the requirements
- Same format as L1, plus shared data dependencies

---

## What must not be missing

The constitution MUST include:
1. **Entity list** — spec-kit uses it to avoid creating duplicate entities
2. **Shared services** with code examples — spec-kit copies these patterns into generated specs
3. **What to create checklist** — spec-kit uses it as the task template, contracts step included
4. **Feature dependency graph** — spec-kit uses it to order tasks correctly
5. **Contract strategy** with concrete import paths — spec-kit uses it to generate correct import statements

The constitution may be long — it is a reference document, not injected context.
