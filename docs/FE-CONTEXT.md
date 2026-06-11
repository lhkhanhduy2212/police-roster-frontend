# FE-CONTEXT — Police Patrol Rostering Frontend

> Tài liệu ngữ cảnh cho AI agent làm việc trên codebase Frontend.
> Đọc file này trước khi sửa code, thêm tính năng, hoặc tích hợp API.

---

## 1. Tổng quan dự án

| Mục | Giá trị |
|-----|---------|
| **Tên** | Police Patrol Rostering (Hệ thống phân công tuần tra Công an) |
| **Framework** | Next.js 15 (App Router) + React 19 RC + TypeScript |
| **Styling** | Tailwind CSS + shadcn/ui (New York) + Ant Design 6 |
| **State** | Zustand (auth) + TanStack React Query (server state) |
| **HTTP** | Axios + `@hey-api/openapi-ts` generated client |
| **Backend** | Spring Boot tại `http://localhost:8080` |
| **Dev port** | `3001` (`npm run dev`) |
| **Ngôn ngữ UI** | Tiếng Việt (domain Công an) |

---

## 2. Cấu trúc thư mục `src/`

```
src/
├── app/                          # Next.js App Router
│   ├── layout.tsx                # Root: providers, metadata, Toaster
│   ├── page.tsx                  # Redirect → /login
│   ├── (public)/login/           # Trang đăng nhập
│   ├── logout/                   # Client logout
│   └── (dashboard)/dashboard/    # Workspace có bảo vệ
│       ├── layout.tsx            # ProtectedRoute + PageShell
│       ├── page.tsx              # Dashboard tổng quan
│       ├── roster/               # Phân công lực lượng (core)
│       ├── personnel/            # Quản lý CBCS + Tổ
│       ├── vehicles/             # Phương tiện tuần tra
│       ├── tools/                # Kho CCHT
│       ├── checkpoint-ward/      # Chốt + Phường
│       ├── plate-recognition/    # Nhận diện biển số (OCR)
│       │   └── review/           # Batch review tuần tự (PENDING)
│       ├── teams/                # (không có trong menu)
│       ├── posts/                # (không có trong menu)
│       └── settings/
│           ├── shifts/           # Thư viện ca mẫu
│           └── checkpoints/      # Cấu hình chốt & trang bị
│
├── components/
│   ├── common/                   # Layout, sidebar, ProtectedRoute
│   ├── features/                 # auth, dashboard, management, roster, plate-recognition
│   └── ui/                       # shadcn/ui primitives
│
├── constants/                    # menu-items, query-keys, locales
├── hooks/                        # React Query hooks theo domain
├── lib/
│   ├── api-client.config.ts      # Runtime config cho api-gen
│   └── api-gen/                  # ⚠️ GENERATED — không sửa tay
├── providers/                    # Query, Auth, Antd, Toast
├── services/                     # Service layer → gọi api-gen SDK
├── store/authStore.ts            # Zustand auth (store duy nhất)
├── types/                        # Domain types
└── utils/                        # cn, date, logger, toast, ...
```

---

## 3. Luồng dữ liệu

```
Page/Component
    ↓
Hook (useOfficers, useRoster, ...)
    ↓
Service (officerService, rosterService, ...)
    ↓  map/unwrap/normalize
api-gen SDK (officersControllerFindAll, ...)
    ↓
httpClient (Axios + Bearer token interceptor)
    ↓
Backend /api/*
```

### Quy tắc tầng

| Tầng | Trách nhiệm | Không làm |
|------|-------------|-----------|
| **Page** | Layout, compose components, route params | Gọi API trực tiếp |
| **Hook** | React Query cache, loading/error state | Business mapping phức tạp |
| **Service** | Gọi SDK, unwrap response, map sang `types/` | UI logic |
| **api-gen** | HTTP contract từ OpenAPI | Sửa tay (regen bằng `npm run gen-api`) |

---

## 4. Authentication

**Kiến trúc:** Client-side only — **không có** `middleware.ts`.

| Bước | File |
|------|------|
| Bootstrap session | `providers/auth-init-provider.tsx` |
| State | `store/authStore.ts` (Zustand) |
| API calls | `services/authService.ts` |
| Token storage | `localStorage["accessToken"]` |
| HTTP inject | `services/httpClient.ts` interceptor |
| Route guard | `components/common/ProtectedRoute.tsx` |
| Login UI | `hooks/useAuth.ts` → `features/auth/login-form.tsx` |

### Auth endpoints

| Method | Path | SDK |
|--------|------|-----|
| POST | `/api/auth/login` | `authControllerLogin` |
| POST | `/api/auth/logout` | `authControllerLogout` |
| GET | `/api/auth/me` | `authControllerGetCurrentUser` |

### Hành vi 401

`httpClient` xóa token, dispatch `prs:unauthorized`, redirect `/login` (trừ request `/api/auth/me`).

### Lưu ý

Nếu `/api/auth/me` trả 404/401 nhưng token còn trong localStorage, `authStore` vẫn coi `isAuthenticated: true` (optimistic).

---

## 5. API integration

### Generated client

| File | Mô tả |
|------|-------|
| `openapi-ts.config.ts` | Cấu hình generator |
| `scripts/gen-api.js` | Fetch spec từ backend hoặc fallback `openapi.json` |
| `openapi.json` | Spec committed (fallback) |
| `src/lib/api-gen/` | Output generated — **không chỉnh sửa** |
| `src/lib/api-client.config.ts` | Gắn `httpClient` vào generated client |

**Regen:** `npm run gen-api` (tự chạy trước `npm run dev`)

### Naming conventions

| Layer | Pattern | Ví dụ |
|-------|---------|-------|
| SDK function | `{controller}{Action}` | `officersControllerFindAll` |
| Generated query key | `{fn}QueryKey` | `officersControllerFindAllQueryKey` |
| Generated mutation | `{fn}Mutation` | `supportToolsControllerCreateMutation` |
| Custom hook | `use{Entity}` | `useOfficers`, `useVehicles` |
| Service | `{entity}Service.method()` | `officerService.getOfficers()` |
| Manual query key | `QUERY_KEYS.{entity}` | `QUERY_KEYS.roster.daily` |

### Response unwrap

Backend thường wrap `{ data, statusCode, message }`. Services dùng `services/_shared/unwrapResponse.ts`.

### React Query defaults

`providers/query-client-provider.tsx`: `staleTime: 30s`, `refetchOnWindowFocus: false`, `retry: 1`.

**Pattern hook chuẩn:**

```typescript
useQuery({
  queryKey: officersControllerFindAllQueryKey({ query: params }),
  queryFn: () => officerService.getOfficers(params), // luôn wrap arrow function
});
```

### Service → SDK mapping

| Service | SDK domain |
|---------|------------|
| `authService` | `authController*` |
| `officerService` | `officersController*` |
| `teamService` | `masterDataController*Team*` |
| `wardService` | `wardsController*`, `masterDataController*Ward*` |
| `masterPostService` | `masterDataController*MasterPost*` |
| `rosterService` | `rosterController*`, `assignmentsController*` |
| `dashboardService` | `dashboardControllerGetSummary` |
| `vehicleService` | `vehiclesController*` |
| `supportToolService` | `supportToolsController*` |
| `shiftTemplateService` | `shiftTemplatesController*` |
| `bchService` | `officersControllerFindBch` |
| `plateRecognitionService` | `plateRecognitionController*` |

### Legacy (không dùng)

`src/lib/api/` — codegen cũ (openapi-typescript-codegen), **không còn import** trong services/hooks hiện tại.

---

## 6. Routes & Pages

| Route | Component chính | Hook/Service |
|-------|-----------------|--------------|
| `/` | Redirect | → `/login` |
| `/login` | `login-form.tsx` | `useAuth` |
| `/logout` | Client logout | `authStore.logout` |
| `/dashboard` | `StatsCards`, `ActivityLog` | `useDashboardSummary` |
| `/dashboard/roster` | `roster-grid`, assignment dialogs | `useRoster`, `useRosterAvailability` |
| `/dashboard/personnel` | `OfficerTable`, `TeamTable` | `useOfficers`, `useTeams` |
| `/dashboard/vehicles` | `VehiclesPage` | `useVehicles` |
| `/dashboard/tools` | Tools CRUD + import | `useSupportTools` (một phần inline query) |
| `/dashboard/checkpoint-ward` | `PostManagementPage`, `WardManagementPage` | `useMasterPosts`, `useWards` |
| `/dashboard/plate-recognition` | `PlateRecognitionPage` | `usePlateRecognitionList`, `useReviewQueue` |
| `/dashboard/plate-recognition/review` | `PlateBatchReviewPage` | `useBatchReview`, `usePlateRecognitionDetail` |
| `/dashboard/settings/shifts` | `ShiftTemplatePage` | `useShiftTemplates` |
| `/dashboard/settings/checkpoints` | `CheckpointToolConfigPage` | `useSystemSettings` |
| `/dashboard/teams` | `TeamManagementPage` | ⚠️ Không có trong menu |
| `/dashboard/posts` | `PostManagementPage` | ⚠️ Không có trong menu |
| `/dashboard/settings/users` | — | ⚠️ **Chưa có page** (menu có link) |

### Sidebar menu

Định nghĩa tại `constants/menu-items.ts` — Ant Design Menu, nhóm: TỔNG QUAN / ĐIỀU HÀNH / HẬU CẦN / CẤU HÌNH.

---

## 7. UI guidelines

### Hybrid: Ant Design + shadcn/ui

| Thư viện | Dùng cho |
|----------|----------|
| **Ant Design 6** | Table, Modal, Form phức tạp, sidebar Menu, Tag, Badge |
| **shadcn/ui (Radix)** | Dialog, Select, Tabs, Input, Card, Sonner toast |
| **Lucide React** | Icons (shadcn pages) |
| **@ant-design/icons** | Icons (Ant pages) |

### Layout

```
RootLayout
  QueryClientProvider → AntdProvider → AuthInitProvider → ToastInitProvider
    {children} + Toaster

DashboardLayout
  ProtectedRoute → PageShell
    AppHeader (fixed) + MinimalistSidebar + Main content + AppFooter
```

### Khi thêm UI mới

- Giữ copy tiếng Việt, tham khảo `constants/locales/vi-police.ts`
- Table/form CRUD lớn → Ant Design (theo pattern hiện có)
- Dialog/filter/tabs đơn giản → shadcn/ui
- Không redesign layout trừ khi được yêu cầu

---

## 8. Environment variables

| Variable | Default | Dùng ở |
|----------|---------|--------|
| `NEXT_PUBLIC_API_BASE_URL` | `http://localhost:8080` | `httpClient`, `api-client.config`, `gen-api.js` |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` | `app/layout.tsx` metadataBase |
| `OPENAPI_INPUT` | `./openapi.json` | Set bởi `gen-api.js` khi chạy |

**Không có** `.env.example` trong repo. Tạo `.env.local` nếu cần override.

---

## 9. Scripts

```bash
npm run dev          # gen-api + next dev -p 3001
npm run build        # production build
npm run start        # chạy build
npm run lint         # ESLint
npm run gen-api      # regenerate src/lib/api-gen/
npm run gen-api:check # check backend rồi gen-api
```

---

## 10. Tech debt & tài liệu lỗi thời

### Đang refactor (`docs/PLAN-src-refactor.md`)

- Services thiếu explicit return types, một số dùng `any`
- `httpClient.ts` typing interceptors
- Legacy `lib/api/` cần xóa
- `types/assignment.ts` có type legacy song song

### Tài liệu outdated — không tin cậy

| File | Vấn đề |
|------|--------|
| `README.md` | Ghi `useRosterStore`, `lib/axiosClient.ts`, `data/mock` — không còn tồn tại |
| `docs/PROJECT_STATUS.md` | Ghi roster/personnel là placeholder — thực tế đã implement |
| `docs/FUNCTIONAL_OVERVIEW.md` | Roster ghi "In Development" — đã có UI đầy đủ |

### Vấn đề khác

- `next.config.ts`: `ignoreBuildErrors: true`, `ignoreDuringBuilds: true`
- Menu `/dashboard/settings/users` → 404
- Dual ward API: `/api/master-data/wards` vs `/api/wards`
- `useRosterAvailability.ts` dùng `useState` thay vì React Query
- `useMasterPosts.ts` có `FALLBACK_MASTER_POSTS` khi API fail
- Chỉ có **1 Zustand store** (`authStore`) — không có `useRosterStore`

---

## 11. Quy tắc cho AI agent

### Nên làm

- Đọc file liên quan trước khi sửa
- Thay đổi nhỏ, đúng scope
- Gọi API qua service layer, không gọi SDK trực tiếp từ component
- Dùng generated `*QueryKey()` khi có; fallback `QUERY_KEYS` cho roster/manual keys
- Wrap `queryFn` bằng arrow function: `queryFn: () => service.method()`
- Regen API client sau khi backend đổi contract: `npm run gen-api`
- Giữ copy UI tiếng Việt

### Không làm

- **Không sửa** `src/lib/api-gen/**` (generated)
- **Không invent** endpoint — kiểm tra `openapi.json` hoặc `sdk.gen.ts`
- **Không bypass** auth interceptor hoặc unwrap response
- **Không thêm** global state mới nếu React Query đủ
- **Không refactor** unrelated files
- **Không đổi** API contract mà không kiểm tra tất cả callers

---

## 12. File dependencies quan trọng

Khi sửa file A, kiểm tra file B:

| Sửa | Ảnh hưởng |
|-----|-----------|
| `openapi.json` / backend contract | Chạy `gen-api`, rồi `services/*`, `hooks/*` |
| `services/httpClient.ts` | Tất cả services + auth flow |
| `store/authStore.ts` | `ProtectedRoute`, `useAuth`, login/logout pages |
| `constants/menu-items.ts` | `minimalist-sidebar.tsx`, routing UX |
| `constants/query-keys.ts` | Hooks dùng manual keys |
| `lib/api-client.config.ts` | Toàn bộ api-gen client |
| `providers/query-client-provider.tsx` | Cache behavior toàn app |
| `services/plateRecognitionService.ts` | `hooks/usePlateRecognition.ts`, plate-recognition UI |
| `openapi.json` (plate-recognition) | Regen api-gen → service normalize layer |

### Plate Recognition API

| Method | Path | Mô tả |
|--------|------|-------|
| GET | `/api/plate-recognition` | Danh sách kết quả (filter, phân trang) |
| GET | `/api/plate-recognition/{id}` | Chi tiết 1 kết quả |
| PATCH | `/api/plate-recognition/{id}/review` | Xác nhận / từ chối |
| POST | `/api/plate-recognition/upload` | Upload 1 ảnh |
| POST | `/api/plate-recognition/upload-batch` | Upload batch (max 50) |
| GET | `/api/plate-recognition/export` | Export OCR dataset (zip) |

Review queue = `GET /api/plate-recognition?status=PENDING` (không có endpoint riêng).

**Batch review** (`/dashboard/plate-recognition/review`):

- Vào từ nút **Bắt đầu duyệt** trên trang danh sách; filter truyền qua query (`from`, `to`, `plateText`, `uploadedByTeamId`).
- Hook `useBatchReview` — load PENDING paginated, duyệt tuần tự, `skip` chỉ local (không gọi API).
- Phím tắt: `←` ảnh trước · `→` / `Space` bỏ qua · `Enter` lưu & tiếp tục (không kích hoạt khi focus input/button/select).
- Khi hết batch → màn **Hoàn tất batch**.

---

## 13. Tham chiếu nhanh

| Cần | Đọc |
|-----|-----|
| Tổng quan chức năng | `docs/FUNCTIONAL_OVERVIEW.md` (một phần outdated) |
| Kế hoạch refactor | `docs/PLAN-src-refactor.md` |
| Agent toolkit | `.agent/ARCHITECTURE.md` |
| Slash commands | `.cursor/commands/` |
| OpenAPI spec | `openapi.json` |
| shadcn config | `components.json` |
