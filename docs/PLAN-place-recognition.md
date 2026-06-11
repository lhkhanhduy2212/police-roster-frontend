# PLAN: Place Recognition — Nhận diện vị trí CBCS

> **Status:** PLANNING
> **Created:** 2026-06-10
> **Module:** Mới hoàn toàn — chưa có trong FE hiện tại
> **Route dự kiến:** `/dashboard/place-recognition`

---

## 1. Mô tả

Module "Place Recognition" cho phép xác minh sự có mặt của CBCS (Cán bộ Chiến sĩ) tại các vị trí tuần tra/chốt. Hệ thống nhận diện dựa trên **vị trí (GPS/check-in)**, **không yêu cầu ảnh phương tiện**.

Khi có case ngoại lệ (thiếu dữ liệu, vị trí không khớp, check-in bất thường...), case được đẩy vào **Review Queue** để xử lý thủ công.

---

## 2. Phạm vi

### Trong scope

- Trang danh sách nhận diện vị trí (bản đồ + bảng)
- Tab/panel **Review Queue** cho case ngoại lệ
- Thao tác: xác minh thủ công, bỏ qua kèm lý do, gán lại vị trí
- Lịch sử thao tác (audit log)
- Filter theo ngày, chốt, tổ, trạng thái

### Ngoài scope (phase sau)

- Tích hợp camera/hình ảnh thực tế
- Scoring confidence tự động
- Push notification realtime

---

## 3. Kiến trúc UI

### 3.1 Route & Layout

```
src/app/(dashboard)/dashboard/place-recognition/
├── page.tsx                    # Trang chính — tabs: Tổng quan | Review Queue
└── layout.tsx                  # (optional) nếu cần sub-navigation
```

Đặt trong group `(dashboard)` → tự động có `ProtectedRoute` + `PageShell`.

### 3.2 Sidebar menu

Thêm vào nhóm **ĐIỀU HÀNH** trong `constants/menu-items.ts`:

```
{
  key: "/dashboard/place-recognition",
  label: "Nhận diện vị trí",
}
```

### 3.3 Cấu trúc component

```
src/components/features/place-recognition/
├── PlaceRecognitionPage.tsx       # Container chính — quản lý tabs
├── RecognitionOverview.tsx        # Tab 1: Bảng tổng quan nhận diện
├── ReviewQueue.tsx                # Tab 2: Danh sách case cần xử lý
├── ReviewActionDialog.tsx         # Dialog: xác minh / bỏ qua + lý do
├── RecognitionFilters.tsx         # Filter bar: ngày, chốt, tổ, trạng thái
├── RecognitionStatusBadge.tsx     # Badge trạng thái (verified, pending, skipped)
└── ReviewHistoryDrawer.tsx        # Drawer: lịch sử thao tác của 1 case
```

### 3.4 Wireframe luồng

```
┌──────────────────────────────────────────────────────────┐
│  Nhận diện vị trí                     [Ngày] [Chốt] [Tổ]│
├──────────────────────────────────────────────────────────┤
│  [ Tổng quan ]  [ Review Queue (12) ]                    │
├──────────────────────────────────────────────────────────┤
│                                                          │
│  Tab "Tổng quan":                                        │
│  ┌────────┬──────────┬────────┬──────────┬────────────┐  │
│  │ CBCS   │ Chốt     │ Thời gian│ Trạng thái│ Thao tác│  │
│  ├────────┼──────────┼────────┼──────────┼────────────┤  │
│  │ Nguyễn A│ Chốt 1  │ 07:15  │ ✅ Đã xác │           │  │
│  │ Trần B │ Chốt 3  │ 07:20  │ ⚠️ Chờ   │ [Xem]     │  │
│  │ Lê C   │ —        │ —      │ ❌ Vắng  │ [Xem]     │  │
│  └────────┴──────────┴────────┴──────────┴────────────┘  │
│                                                          │
│  Tab "Review Queue":                                     │
│  ┌────────┬──────────┬──────────────┬────────────────┐   │
│  │ CBCS   │ Chốt     │ Lý do vào queue │ Thao tác    │   │
│  ├────────┼──────────┼──────────────┼────────────────┤   │
│  │ Trần B │ Chốt 3  │ Vị trí lệch  │ [Xác minh]    │   │
│  │        │          │              │ [Bỏ qua]      │   │
│  │ Phạm D │ Chốt 5  │ Chưa check-in│ [Xác minh]    │   │
│  │        │          │              │ [Bỏ qua]      │   │
│  └────────┴──────────┴──────────────┴────────────────┘   │
│                                                          │
└──────────────────────────────────────────────────────────┘

Dialog "Xác minh / Bỏ qua":
┌─────────────────────────────┐
│  Xử lý: Trần B — Chốt 3   │
│                             │
│  ○ Xác minh có mặt         │
│  ○ Bỏ qua — chọn lý do:    │
│    [ Nghỉ phép          ▼]  │
│    [ Ghi chú: __________ ]  │
│                             │
│         [Hủy]  [Xác nhận]  │
└─────────────────────────────┘
```

---

## 4. Data flow

### 4.1 Layers

```
PlaceRecognitionPage
    ↓
usePlaceRecognition (hook)        ← React Query
    ↓
placeRecognitionService           ← unwrap, map types
    ↓
api-gen SDK (placeRecognition*)   ← generated từ OpenAPI
    ↓
httpClient → Backend /api/place-recognition/*
```

### 4.2 Types dự kiến

```typescript
// types/place-recognition.ts

type RecognitionStatus = "verified" | "pending" | "absent" | "skipped";

interface PlaceRecognitionRecord {
  id: string;
  officerId: string;
  officerName: string;
  postId: string;
  postName: string;
  checkInTime: string | null;
  status: RecognitionStatus;
  reviewReason: string | null;    // lý do vào review queue
  reviewedBy: string | null;      // người xử lý
  reviewedAt: string | null;
  reviewNote: string | null;      // ghi chú khi skip
  skipReason: string | null;      // lý do bỏ qua
}

interface ReviewAction {
  recordId: string;
  action: "verify" | "skip";
  skipReason?: string;
  note?: string;
}

interface RecognitionFilter {
  date: string;
  postId?: string;
  teamId?: string;
  status?: RecognitionStatus;
}
```

### 4.3 API endpoints cần (backend dependency)

| Method | Path | Mô tả |
|--------|------|-------|
| GET | `/api/place-recognition` | Danh sách nhận diện theo ngày, filter |
| GET | `/api/place-recognition/review-queue` | Chỉ case cần review |
| POST | `/api/place-recognition/{id}/verify` | Xác minh thủ công |
| POST | `/api/place-recognition/{id}/skip` | Bỏ qua kèm lý do |
| GET | `/api/place-recognition/{id}/history` | Lịch sử thao tác |

> **⚠️ Backend dependency:** Các endpoint này chưa tồn tại. Cần phối hợp BE tạo trước hoặc song song.

### 4.4 Query keys

Thêm vào `constants/query-keys.ts`:

```typescript
placeRecognition: {
  list: ["place-recognition"] as const,
  reviewQueue: ["place-recognition", "review-queue"] as const,
  history: (id: string) => ["place-recognition", "history", id] as const,
}
```

---

## 5. Task breakdown

### Phase 1: Skeleton & data (3 tasks)

| # | Task | Files | Phụ thuộc |
|---|------|-------|-----------|
| T1 | Tạo types `place-recognition.ts` | `types/place-recognition.ts`, `types/index.ts` | — |
| T2 | Tạo service `placeRecognitionService.ts` | `services/placeRecognitionService.ts` | T1, Backend API |
| T3 | Tạo hook `usePlaceRecognition.ts` | `hooks/usePlaceRecognition.ts`, `constants/query-keys.ts` | T2 |

### Phase 2: UI components (4 tasks)

| # | Task | Files | Phụ thuộc |
|---|------|-------|-----------|
| T4 | Tạo `RecognitionFilters` | `components/features/place-recognition/RecognitionFilters.tsx` | — |
| T5 | Tạo `RecognitionOverview` (tab tổng quan) | `components/features/place-recognition/RecognitionOverview.tsx` | T1 |
| T6 | Tạo `ReviewQueue` (tab review) | `components/features/place-recognition/ReviewQueue.tsx` | T1 |
| T7 | Tạo `ReviewActionDialog` + `ReviewHistoryDrawer` | `components/features/place-recognition/ReviewActionDialog.tsx`, `ReviewHistoryDrawer.tsx` | T1 |

### Phase 3: Page & routing (2 tasks)

| # | Task | Files | Phụ thuộc |
|---|------|-------|-----------|
| T8 | Tạo page + compose components | `app/(dashboard)/dashboard/place-recognition/page.tsx` | T3–T7 |
| T9 | Thêm menu sidebar | `constants/menu-items.ts` | T8 |

### Phase 4: Polish & verify (2 tasks)

| # | Task | Files | Phụ thuộc |
|---|------|-------|-----------|
| T10 | Responsive, loading/empty/error states | Các component phase 2 | T8 |
| T11 | Cập nhật `FE-CONTEXT.md`, `FUNCTIONAL_OVERVIEW.md` | `docs/` | T9 |

---

## 6. UI Library guide

Theo pattern hiện có trong codebase:

| Component | Dùng | Lý do |
|-----------|------|-------|
| Bảng danh sách | **Ant Design Table** | Phù hợp table phức tạp, sort, filter — cùng pattern `OfficerTable`, `VehiclesPage` |
| Tabs | **shadcn Tabs** | Nhẹ, dùng trong `personnel/page.tsx`, `checkpoint-ward/page.tsx` |
| Dialog xác minh | **shadcn Dialog** | Pattern dialog action hiện có |
| Drawer lịch sử | **Ant Design Drawer** | Phù hợp panel slide-in cho danh sách dài |
| Filter bar | **shadcn Select + Input** | Theo pattern `RecognitionFilters` |
| Badge trạng thái | **Ant Design Tag** | Color-coded, đã dùng rộng rãi |
| Toast kết quả | **Sonner** | Đã cấu hình sẵn |

---

## 7. Checklist trước delivery

- [ ] Types đầy đủ, không dùng `any`
- [ ] Service unwrap response đúng pattern `unwrapApiData()`
- [ ] Hook dùng generated `QueryKey` (sau khi gen-api)
- [ ] `queryFn` wrap arrow function
- [ ] UI tiếng Việt, copy từ `vi-police.ts` locale nếu cần
- [ ] Loading, empty, error states cho cả 2 tab
- [ ] Responsive 375px → 1440px
- [ ] Menu sidebar cập nhật
- [ ] `FE-CONTEXT.md` cập nhật route table

---

## 8. Backend dependency

> **⚠️ BLOCKER:** API `/api/place-recognition/*` chưa tồn tại trong `openapi.json`.

**Cách tiến hành:**
1. **Nếu BE làm trước:** Chờ spec → `npm run gen-api` → implement service/hook bình thường.
2. **Nếu FE làm song song:** Tạo mock data tạm trong service (return hardcode), đánh dấu `// TODO: replace with real API`. Khi BE xong → gen-api → thay mock bằng SDK calls.

---

## 9. Rủi ro

| Rủi ro | Mức | Giảm thiểu |
|--------|-----|------------|
| API chưa có | Cao | Mock data tạm, tách service layer rõ ràng |
| Dual UI lib (Ant + shadcn) nhầm lẫn | Thấp | Theo bảng guide section 6 |
| Review queue phức tạp hoá | Trung bình | Giữ Phase 1 đơn giản: verify/skip. Mở rộng sau |
| Thiếu test | Trung bình | Thêm phase test nếu cần sau delivery |
