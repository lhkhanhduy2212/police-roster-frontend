# PLAN: src Refactor — Police Roster FE

> **Project Type:** WEB  
> **Primary Agent:** `frontend-specialist`  
> **Date:** 2026-05-14  
> **Status:** PLANNING

---

## Overview

The frontend `src/` codebase has accumulated technical debt from rapid feature development. This plan covers a systematic, incremental refactor across **5 areas** to improve type safety, eliminate dead code, normalize service patterns, split oversized components, and harden the React Query layer — without breaking any running features.

---

## Success Criteria

| Criteria | Measurable Target |
|---|---|
| No ESLint errors | `npx eslint .` exits 0 |
| No TypeScript `any` | 0 `@typescript-eslint/no-explicit-any` in services/hooks |
| Build passes clean | `npm run build` exits 0 |
| Unused imports removed | No `no-unused-vars` warnings in production code |
| Large components split | No file in `features/` > 300 LOC |
| Services typed | All service functions have explicit return types |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript (strict mode target) |
| State/Fetching | TanStack React Query v5 |
| UI | Ant Design 6 + shadcn/ui (Radix) |
| HTTP | Axios via `httpClient.ts` |
| Types | `src/types/` (manual, no codegen) |

---

## Identified Issues (Survey)

### 🔴 P0 — Blocking / Type Errors

| File | Issue |
|---|---|
| `services/*.ts` (12 files) | All use `any` — no typed error handling, no explicit return types |
| `hooks/useAvailableVehicles.ts` | 7 unused imports — hook is effectively dead code |
| `utils/table-renderers.tsx` | `any` in render params (L100-101) |
| `httpClient.ts` | 4× `any` in interceptors — error typing lost |
| `constants/master-data.ts` | `SupportToolStatus` imported but never used |

### 🟡 P1 — Quality / Maintainability

| File | Issue |
|---|---|
| `roster-grid.tsx` (35 KB) | Monolith — handles grid, modals, business logic, local state |
| `support-tool-form-dialog.tsx` (17 KB) | Too large — should be split by form sections |
| `support-tool-import-dialog.tsx` (17 KB) | Mixed API logic + UI |
| `services/masterPostService.ts` (12 KB) | 8× `any`, mixed data transformation in service layer |
| `services/wardService.ts` (10 KB) | 2× `any`, large response mapping inline |
| `rosterService.ts` (12 KB) | `unwrapResponse` generic helper duplicated across files |

### 🟢 P2 — Low Risk / Cleanup

| File | Issue |
|---|---|
| `hooks/useAvailableVehicles.ts` | Dead file — 7 unused imports, unused logic |
| `lib/api/USAGE_EXAMPLE.ts` | Example file shipped in `src/lib/api/` — not runtime code |
| `components/examples/` | Example files included in production bundle |
| `types/assignment.ts` | Mixes legacy + new types — `PatrolAssignment` (legacy) lives alongside `RosterAssignment` (new) |

---

## File Structure After Refactor

```
src/
├── services/
│   ├── httpClient.ts          ← typed interceptors (no any)
│   ├── authService.ts         ← explicit return types
│   ├── rosterService.ts       ← typed, unwrapResponse centralized
│   ├── ...                    ← all services typed
│   └── _types/                ← service-local payload/response types
├── hooks/
│   ├── useAvailableVehicles.ts  ← remove or fully implement
│   └── features/roster/         ← roster-specific hooks extracted
├── components/features/roster/
│   ├── roster-grid.tsx          ← orchestrator only (<150 LOC)
│   ├── roster-grid-row.tsx      ← extracted row component
│   ├── roster-grid-toolbar.tsx  ← extracted toolbar
│   └── ...
├── types/
│   ├── assignment.ts         ← legacy types deprecated with JSDoc
│   └── index.ts
└── utils/
    └── table-renderers.tsx   ← typed render helpers
```

---

## Task Breakdown

### PHASE 1 — Foundation (P0 Fixes, no feature changes)

#### TASK-01: Type `httpClient.ts` interceptors
- **Agent:** `frontend-specialist` | **Skill:** `clean-code` | **Priority:** P0
- **Dependencies:** none | **Estimated:** 15 min

**INPUT:** `src/services/httpClient.ts` — 4× `any` in error interceptors (L50, L109, L145, L191)  
**OUTPUT:** All `any` replaced with typed `AxiosError` / `unknown`  
**VERIFY:** `npx tsc --noEmit` passes on this file

---

#### TASK-02: Add explicit return types to all `services/*.ts`
- **Agent:** `frontend-specialist` | **Skill:** `clean-code` | **Priority:** P0
- **Dependencies:** TASK-01 | **Estimated:** 30 min

**INPUT:** Service functions with implicit `any` returns (12 files)  
**OUTPUT:** All async functions have explicit `Promise<SpecificType>` return types  
**VERIFY:** `npx tsc --noEmit` 0 errors in `src/services/`

---

#### TASK-03: Remove `useAvailableVehicles.ts` or complete it
- **Agent:** `frontend-specialist` | **Skill:** `clean-code` | **Priority:** P0
- **Dependencies:** none | **Estimated:** 10 min

**INPUT:** `src/hooks/useAvailableVehicles.ts` — 7 unused imports, logic stub  
**OUTPUT:** Deleted if unused; implemented with proper types if referenced  
**VERIFY:** `grep -r "useAvailableVehicles" src/` → 0 results, or hook compiles clean

---

#### TASK-04: Remove example/dead files from production bundle
- **Agent:** `frontend-specialist` | **Skill:** `clean-code` | **Priority:** P0
- **Dependencies:** none | **Estimated:** 5 min
- **Files:** `lib/api/USAGE_EXAMPLE.ts`, `*.example.tsx` files

**INPUT:** Example files in production source directories  
**OUTPUT:** Files moved to `docs/examples/` or deleted  
**VERIFY:** `npm run build` bundle size decreases; no import errors

---

#### TASK-05: Fix `utils/table-renderers.tsx` render param types
- **Agent:** `frontend-specialist` | **Skill:** `clean-code` | **Priority:** P0
- **Dependencies:** none | **Estimated:** 10 min

**INPUT:** L100-101 with `any` in AntD column render params  
**OUTPUT:** Typed with `(_: unknown, record: T)` pattern  
**VERIFY:** 0 `any` in this file; `npx tsc --noEmit` passes

---

### PHASE 2 — Service Layer Normalization

#### TASK-06: Centralize `unwrapResponse` pattern
- **Agent:** `frontend-specialist` | **Skill:** `clean-code` | **Priority:** P1
- **Dependencies:** TASK-02 | **Estimated:** 20 min

**INPUT:** `unwrapResponse` duplicated or inline across multiple service files  
**OUTPUT:** Single `src/services/_shared/unwrapResponse.ts` utility imported by all services  
**VERIFY:** No inline `unwrapResponse` logic in service files; all import from shared util

---

#### TASK-07: Type `masterPostService.ts` and `wardService.ts`
- **Agent:** `frontend-specialist` | **Skill:** `clean-code` | **Priority:** P1
- **Dependencies:** TASK-06 | **Estimated:** 25 min

**INPUT:** `masterPostService.ts` 8× `any`, `wardService.ts` 2× `any`  
**OUTPUT:** All `any` replaced with typed payload interfaces in `services/_types/`  
**VERIFY:** `npx eslint src/services/masterPostService.ts` → 0 errors

---

#### TASK-08: Type remaining 7 service files
- **Agent:** `frontend-specialist` | **Skill:** `clean-code` | **Priority:** P1
- **Dependencies:** TASK-06 | **Estimated:** 30 min
- **Files:** `supportToolService`, `teamService`, `vehicleService`, `officerService`, `rosterService`, `authService`, `dashboardService`

**INPUT:** Remaining `any` across 7 service files  
**OUTPUT:** All replaced with proper types or `unknown` with type guards  
**VERIFY:** `npx eslint src/services/` → 0 errors

---

### PHASE 3 — Types Layer Cleanup

#### TASK-09: Deprecate legacy types in `types/assignment.ts`
- **Agent:** `frontend-specialist` | **Skill:** `clean-code` | **Priority:** P1
- **Dependencies:** TASK-08 | **Estimated:** 15 min

**INPUT:** `PatrolAssignment` (legacy) co-exists with `RosterAssignment` (current)  
**OUTPUT:** `PatrolAssignment` marked `@deprecated` with JSDoc; file split into legacy + current  
**VERIFY:** Build passes; no consumer imports break

---

#### TASK-10: Remove `SupportToolStatus` dead import
- **Agent:** `frontend-specialist` | **Skill:** `clean-code` | **Priority:** P2
- **Dependencies:** none | **Estimated:** 2 min

**INPUT:** `src/constants/master-data.ts:L10` — unused import  
**OUTPUT:** Import removed  
**VERIFY:** `npx eslint src/constants/master-data.ts` → 0 warnings

---

### PHASE 4 — Component Splitting

#### TASK-11: Split `roster-grid.tsx` (35 KB monolith) (COMPLETED)
- **Agent:** `frontend-specialist` | **Skill:** `react-best-practices` | **Priority:** P1
- **Dependencies:** TASK-08 | **Estimated:** 45 min

**INPUT:** `roster-grid.tsx` — 35KB handling grid + toolbar + modals + mutations + state  
**OUTPUT:**
  - `roster-grid.tsx` → orchestrator only (state, query, layout)
  - `roster-grid-toolbar.tsx` → date picker, shift selector, action buttons
  - `roster-grid-row.tsx` → row render logic

**VERIFY:** All roster grid features functional in browser; no prop-drilling regressions

---

#### TASK-12: Extract hooks from `support-tool-*-dialog.tsx` (COMPLETED)
- **Agent:** `frontend-specialist` | **Skill:** `react-best-practices` | **Priority:** P2
- **Dependencies:** TASK-08 | **Estimated:** 30 min

**INPUT:** Two 17KB dialogs with mixed mutation logic + UI  
**OUTPUT:** Custom hooks `useToolForm` and `useToolImport` extracted; dialogs use hooks  
**VERIFY:** Both dialogs render and submit correctly; logic is tested in isolation

---

### PHASE 5 — Hook Standardization

#### TASK-13: Standardize all hooks to correct TanStack Query patterns (COMPLETED)
- **Agent:** `frontend-specialist` | **Skill:** `react-best-practices` | **Priority:** P1
- **Dependencies:** TASK-02 | **Estimated:** 20 min

**INPUT:** Some hooks use bare `queryFn: service.method` (passes `QueryFunctionContext` as argument)  
**OUTPUT:** All wrapped: `queryFn: () => service.method(params)`  
**VERIFY:** `npx tsc --noEmit` 0 errors in `src/hooks/`

---

#### TASK-14: Fix `useSystemSettings.ts` — `any` at L105 (COMPLETED)
- **Agent:** `frontend-specialist` | **Skill:** `clean-code` | **Priority:** P1
- **Dependencies:** TASK-13 | **Estimated:** 10 min

**INPUT:** `src/hooks/useSystemSettings.ts:L105:60` — `any`  
**OUTPUT:** Typed with proper settings response interface  
**VERIFY:** `npx eslint src/hooks/useSystemSettings.ts` → 0 errors

---

## Dependency Graph

```
TASK-01 (httpClient)
    └── TASK-02 (service return types)
            ├── TASK-06 (centralize unwrapResponse)
            │       ├── TASK-07 (masterPost + ward)
            │       └── TASK-08 (remaining services)
            │               ├── TASK-09 (types cleanup)
            │               ├── TASK-11 (roster-grid split)
            │               └── TASK-12 (tool dialog split)
            └── TASK-13 (hook query patterns)
                    └── TASK-14 (useSystemSettings)

TASK-03, TASK-04, TASK-05, TASK-10 → No dependencies (parallel, start anytime)
```

---

## Parallel Execution Groups

| Group | Tasks | Prerequisite |
|---|---|---|
| A — Immediate | TASK-01, TASK-03, TASK-04, TASK-05, TASK-10 | None |
| B | TASK-02, TASK-13 | TASK-01 |
| C | TASK-06, TASK-14 | TASK-02 / TASK-13 |
| D | TASK-07, TASK-08 | TASK-06 |
| E | TASK-09, TASK-11, TASK-12 | TASK-08 |

---

## Risk Register

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Removing dead imports breaks barrel re-exports | Medium | Low | Check `src/types/index.ts` before deleting |
| Splitting `roster-grid.tsx` breaks state flow | Medium | High | Lift shared state before splitting; test each split |
| Typing service returns causes consumer TS errors | High | Medium | Fix consumers in same commit as service |
| Moving `unwrapResponse` changes behavior | Low | High | Write a unit test before moving |

---

## Phase X: Verification Checklist

- [ ] `npx eslint .` → exit code 0 (0 errors)
- [ ] `npx tsc --noEmit` → 0 errors
- [ ] `npm run build` → exit code 0
- [ ] No file in `src/components/features/` exceeds 300 LOC
- [ ] `grep -rn "any" src/services/` → 0 matches
- [ ] `grep -r "useAvailableVehicles" src/` → 0 results OR hook fully implemented
- [ ] Example files not in `.next/` bundle
- [ ] All roster grid and management features work in browser

---

*Created by project-planner — 2026-05-14*
