# L1 Generation Guide

L1 files are injected into EVERY prompt — keep them short and high-signal, at most 150 lines in total.

## File 01-project-summary.md

Extract from requirements/WBS:

```markdown
# Project: {project-name} — Business Context

## Domain
{1–2 sentences: what the system is, what problem it solves and for whom}

## Stack
{Backend: framework, DB, cache} / {Frontend: framework, libs}

## Monorepo Structure (if applicable)
```
{dir}/              @{pkg}/backend   — {framework} API (port XXXX)
{dir}/apps/         @{pkg}/frontend  — {framework} app (port XXXX)
{dir}/commons/      @{pkg}/commons   — Shared UI + hooks + utils
packages/contracts/ @{pkg}/contracts — Shared BE↔FE types
```

## Actors
| Actor | Role | Permissions |
|---|---|---|
| {actor} | {portal/app} | {capabilities} |

## Feature Map
{Draw the feature dependency graph from the WBS, using →}
{Separate WRITE features from READ-ONLY features}

## Key Cross-Feature Dependencies
- {entity/table} — used by features X, Y, Z
- {shared service} — when it triggers, what it affects
```

**Writing rules:**
- Feature map: use `→` and `├→` for branching
- Dependencies: list only CROSS-feature dependencies, not ones inside a feature
- Stack: names only, no long explanations
- Monorepo structure: include only if the project really is a monorepo with ≥2 packages
- Goal: after reading it, the AI knows at once what the project does and how it is organized

---

## File 02-critical-rules.md

Extract from requirements + infer from the tech stack:

```markdown
# Critical Rules — MUST NOT BE VIOLATED

## Dependency Isolation (if monorepo)
If the project has multiple packages, this table is mandatory — violations cause circular imports or build failures:

| Package | May import | Must NOT import |
|---|---|---|
| `@{pkg}/contracts` | (standalone) | Any other package |
| `@{pkg}/backend` | `@{pkg}/contracts` | FE packages, `@{pkg}/commons` |
| FE apps | `@{pkg}/contracts`, `@{pkg}/commons` | Backend, other FE apps |
| `@{pkg}/commons` | (standalone) | Any other package |

## Backend (if there is a BE)

### {Rule name}
{Code example ✅ RIGHT vs ❌ WRONG}
{Short reason — why this rule exists}

## Frontend (if there is a FE)

### {Rule name}
{Code example ✅ RIGHT vs ❌ WRONG}
{Short reason}

## Database (if any)
{Rules on naming, migrations, entity pattern}
```

**Common rules to check per tech stack:**

| Tech | Frequently violated rules |
|---|---|
| NestJS | Double controller prefix, response self-wrap, module list truncation |
| Next.js | Custom Axios instance, hardcoded API URL, deep import path |
| TypeORM | Entity naming, new migration vs editing an old one, BaseEntity extension |
| React Query | QueryKey structure, default staleTime, invalidation pattern |
| Tailwind v4 | Inline style, custom colors outside the system |
| Monorepo (packages/) | Import from the wrong package, circular dependency, deep path instead of barrel |

**Format of each rule:**
- Rule name = short name of the problem
- Always a code example with ✅/❌
- At most 5 lines of description
- Include a rule ONLY IF violating it causes a bug or a hard-to-debug conflict

**Dependency Isolation — when to add:**
- Mandatory if the project is a monorepo with ≥2 packages in `packages/`
- Extract from the `packages/*/package.json` dependencies to determine allowed imports
- Infer: a package with no dependencies → standalone (may not import anyone)
- No `packages/` → skip this section
