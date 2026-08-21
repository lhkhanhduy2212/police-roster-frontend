# PLAN: Dashboard Performance Optimization

> **Task slug:** `dashboard-perf`
> **Created:** 2026-06-13
> **Project type:** WEB (Next.js 15, React 19)
> **Status:** PLANNING

---

## Overview

Route `/dashboard` có first load trong dev khoảng 4834ms với 7090 modules. Kế hoạch này tập trung giảm client boundary và chi phí shared shell của dashboard.

---

## Root Causes

| # | Vấn đề | Tác động |
|---|---|---|
| H1 | `dashboard/page.tsx` là `"use client"` không cần thiết | Mất SSR, tăng client JavaScript |
| H2 | `StatsCards` có `"use client"` nhưng chỉ render props | Client boundary thừa |
| H3 | `MinimalistSidebar` dùng Ant Design Menu và load trên mọi route | Tăng chi phí shared shell |
| M1 | `react-query.gen.ts` import toàn bộ `sdk.gen` | Tăng kích thước dependency graph generated |
| M2 | Double auth gate: `AuthInitProvider` + `ProtectedRoute` | Có thể tạo công việc khởi tạo trùng lặp |

---

## Success Criteria

- [ ] `/dashboard` first load trong dev ≤ 2500ms.
- [ ] Dashboard, auth và sidebar không bị regression.
- [ ] `npm run build` hoàn tất không có warning mới.
- [ ] TypeScript check không có lỗi mới.

---

## Task Breakdown

### Phase 1 — Dashboard Page

#### TASK-01: Thu nhỏ client boundary của dashboard

- Chuyển `dashboard/page.tsx` thành Server Component.
- Đặt `useDashboardSummary` và phần UI cần tương tác trong `DashboardContent` client component.
- Giữ `ActivityLog` phía server nếu không cần hook hoặc browser API.

**Verify:** Dashboard vẫn hiển thị stats và activity log; `dashboard/page.tsx` không còn `"use client"`.

#### TASK-02: Bỏ client boundary khỏi `StatsCards`

- Xóa `"use client"` nếu component chỉ render props.
- Không thay đổi interface dữ liệu hoặc cách hiển thị card.

**Verify:** Build pass và các card vẫn hiển thị đúng.

### Phase 2 — Shared Shell

#### TASK-03: Lazy-load sidebar

- Dynamic import `MinimalistSidebar` trong `PageShell`.
- Dùng skeleton có cùng kích thước để tránh layout shift.

**Verify:** Sidebar xuất hiện đúng trên các dashboard route và không làm thay đổi layout khi tải.

### Phase X — Verification

1. Đo lại compile time, GET response time và số module của `/dashboard` trên dev server sạch.
2. Kiểm tra login/logout, ProtectedRoute, sidebar và điều hướng dashboard.
3. Chạy `npm run build`.
4. Chạy `npx tsc --noEmit`.

---

## Dependency Order

```text
TASK-01 → TASK-02 ─┐
TASK-03 ───────────┴→ Verification
```

---

## Risks

| Risk | Mitigation |
|---|---|
| Sidebar lazy-load gây layout shift | Skeleton giữ đúng chiều rộng và chiều cao |
| Tách client boundary làm mất dữ liệu | Giữ hook trong `DashboardContent` và smoke-test dashboard |
| Dynamic import tạo waterfall | Chỉ lazy-load component shared nặng, đo lại sau thay đổi |

---

## Files dự kiến thay đổi

| File | Thay đổi |
|---|---|
| `src/app/(dashboard)/dashboard/page.tsx` | Thu nhỏ client boundary |
| `src/components/features/dashboard/dashboard-content.tsx` | Chứa hook và UI client |
| `src/components/features/dashboard/stats-cards.tsx` | Chuyển về component render thuần |
| `src/components/common/page-shell.tsx` | Lazy-load sidebar |
