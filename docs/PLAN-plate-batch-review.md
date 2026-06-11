# PLAN: Batch Review — Xử lý nhận diện biển số tuần tự

> **Status:** PLANNING
> **Created:** 2026-06-11
> **Route:** `/dashboard/plate-recognition/review` (sub-route mới)

---

## 1. Mô tả

Xây dựng giao diện duyệt ảnh biển số **tuần tự theo batch** (kiểu media review / labeling tool), thay thế dialog pop-up hiện tại.

Người dùng thấy **1 record tại một thời điểm**, có thể xem ảnh gốc + ảnh crop, sửa biển số, rồi **Lưu & tiếp tục** sang record tiếp theo, hoặc **Bỏ qua** / **Ảnh trước** để điều hướng.

---

## 2. Wireframe đích

```
┌────────────────────────────────────────────────────────────┐
│  Nhận diện biển số  /  Xử lý batch                        │
│                                                            │
│  Batch: Folder 04-03-2026         Tiến độ: 12 / 120       │
│  Worker: Đang xử lý                                       │
├─────────────────────┬──────────────────────────────────────┤
│    [Ảnh gốc]        │    [Vùng biển số]                    │
│                     │                                      │
│   (full image)      │   (cropped plate)                    │
│                     │                                      │
├─────────────────────┴──────────────────────────────────────┤
│  Tên file: IMG_7538.JPG                                    │
│  AI đọc được: 59X215757   Độ tin cậy: 90.6%               │
│  Trạng thái: Detected (PENDING)                            │
├────────────────────────────────────────────────────────────┤
│  Quyết định      [Xác nhận      ▼]                        │
│  Biển số         [59X215757        ]                       │
│  Ghi chú         [                 ]                       │
├────────────────────────────────────────────────────────────┤
│  [← Ảnh trước]   [Bỏ qua]        [Lưu & tiếp tục →]     │
└────────────────────────────────────────────────────────────┘
```

---

## 3. Luồng hoạt động

```
Mở trang review
    ↓
Tải batch PENDING (page=1, limit=pageSize)  ← GET /api/plate-recognition?status=PENDING
    ↓
Hiển thị record thứ [currentIndex]
    ↓
Người dùng chọn:
  [Lưu & tiếp tục]  → PATCH /api/plate-recognition/{id}/review  → currentIndex++
  [Bỏ qua]          → currentIndex++  (không gọi API)
  [Ảnh trước]       → currentIndex--
    ↓
Khi currentIndex == items.length - 2  → prefetch page tiếp theo
Khi currentIndex vượt hết batch       → hiển thị "Hoàn tất batch"
```

---

## 4. API mapping

| Hành động | Method | Path | Payload |
|-----------|--------|------|---------|
| Tải batch PENDING | GET | `/api/plate-recognition?status=PENDING` | filter: from, to, page, limit |
| Xem chi tiết 1 record | GET | `/api/plate-recognition/{id}` | — |
| Xác nhận / Từ chối | PATCH | `/api/plate-recognition/{id}/review` | `{ status, plateTextReviewed?, reviewNote? }` |
| Tải ảnh (auth) | GET | `{imagePath}` hoặc `{cropImagePath}` | Bearer token via httpClient |

**Không có endpoint mới** — toàn bộ dùng API hiện có.

> ⚠️ BE không hỗ trợ `skip` endpoint — "Bỏ qua" là local navigation, không gọi API.

---

## 5. Cấu trúc file

```
src/
├── app/(dashboard)/dashboard/plate-recognition/
│   ├── page.tsx              # Trang danh sách (đã có)
│   └── review/page.tsx       # Trang batch review (MỚI)
│
├── components/features/plate-recognition/
│   ├── plate-recognition-page.tsx          # Đã có — thêm nút "Bắt đầu duyệt"
│   ├── plate-batch-review-page.tsx         # MỚI — container chính
│   ├── plate-batch-header.tsx              # MỚI — batch name, progress bar
│   ├── plate-batch-image-panel.tsx         # MỚI — ảnh gốc + crop (tái dùng PlateRecognitionImage)
│   ├── plate-batch-record-info.tsx         # MỚI — tên file, AI reading, confidence, status
│   ├── plate-batch-review-form.tsx         # MỚI — quyết định, biển số, ghi chú
│   └── plate-batch-nav.tsx                 # MỚI — [← Ảnh trước] [Bỏ qua] [Lưu & tiếp tục →]
│
└── hooks/
    └── usePlateRecognition.ts              # Đã có — thêm useBatchReview
```

---

## 6. Task breakdown

### Phase 1: Hook & state (2 tasks)

| # | Task | Files |
|---|------|-------|
| T1 | Thêm `useBatchReview` hook — quản lý cursor, prefetch, save | `hooks/usePlateRecognition.ts` |
| T2 | Thêm `QUERY_KEYS.plateRecognition.batch` | `constants/query-keys.ts` |

**State machine trong `useBatchReview`:**
```typescript
{
  items: PlateRecognitionRecord[]  // batch hiện tại
  currentIndex: number
  total: number
  page: number
  isSaving: boolean
  isComplete: boolean
  goNext: () => void
  goPrev: () => void
  skip: () => void
  save: (payload: ReviewPlatePayload) => Promise<void>
}
```

### Phase 2: UI components (5 tasks)

| # | Task | Component |
|---|------|-----------|
| T3 | Progress header | `plate-batch-header.tsx` — batch name, X/total, progress bar |
| T4 | Image panel | `plate-batch-image-panel.tsx` — ảnh gốc + crop side-by-side, tái dùng `PlateRecognitionImage` |
| T5 | Record info strip | `plate-batch-record-info.tsx` — tên file, AI text, confidence %, badge trạng thái |
| T6 | Review form | `plate-batch-review-form.tsx` — Select quyết định, Input biển số, Input ghi chú |
| T7 | Navigation bar | `plate-batch-nav.tsx` — [← Ảnh trước] [Bỏ qua] [Lưu & tiếp tục →] |

### Phase 3: Page & routing (2 tasks)

| # | Task | Files |
|---|------|-------|
| T8 | Container `plate-batch-review-page.tsx` — compose T3–T7 + keyboard nav | `components/features/plate-recognition/` |
| T9 | Route `/dashboard/plate-recognition/review` + nút "Bắt đầu duyệt" trên trang danh sách | `app/(dashboard)/dashboard/plate-recognition/review/page.tsx`, `plate-recognition-page.tsx` |

### Phase 4: Polish (1 task)

| # | Task |
|---|------|
| T10 | Keyboard shortcuts: `←` Ảnh trước, `→` hoặc `Space` Bỏ qua, `Enter` Lưu & tiếp tục. Hiện "Hoàn tất batch" khi xong. |

---

## 7. `useBatchReview` — thiết kế chi tiết

```typescript
// Query: load toàn bộ PENDING theo filter
// Load page-by-page, prefetch khi còn 2 record trong page hiện tại

useBatchReview(filter: ReviewQueueFilter)
  → Tải items via useReviewQueue(filter)
  → currentIndex: state local
  → save(payload):
      PATCH /api/plate-recognition/{items[currentIndex].id}/review
      → onSuccess: goNext()
  → goNext(): currentIndex++, prefetch nếu gần cuối page
  → goPrev(): currentIndex-- (min 0)
  → skip(): goNext() không gọi API
  → isComplete: currentIndex >= total
```

**Prefetch strategy:**
- Khi `currentIndex >= items.length - 3` → load page+1 vào React Query cache
- Dùng `queryClient.prefetchQuery` với `plateRecognitionControllerFindAllQueryKey`

---

## 8. Filter & batch name

Batch review nhận filter từ trang danh sách qua **URL search params**:

```
/dashboard/plate-recognition/review?from=2026-03-04&to=2026-03-04&teamId=...
```

"Batch name" = `from` date (hiển thị dạng `Folder DD-MM-YYYY`).

---

## 9. API sync notes

| Điểm | Hiện trạng | Action |
|------|-----------|--------|
| `PATCH /{id}/review` response | Trả `PlateRecognitionResponseDto` | FE cập nhật local state + invalidate cache |
| `skip` | Không có endpoint | Local only — không gọi API |
| `imagePath` là relative path | `/uploads/...` | Ghép với `NEXT_PUBLIC_API_BASE_URL` qua `resolveMediaUrl` (đã có) |
| Auth cho ảnh | Bearer token | `PlateRecognitionImage` dùng `httpClient` (đã có) |
| Pagination | `page` + `limit` | `useBatchReview` quản lý page tự động |

---

## 10. Không làm (out of scope)

- Xóa record (BE chưa có DELETE endpoint)
- Edit `imagePath` / re-upload từ review screen
- Multi-select batch approve
- Realtime sync giữa nhiều reviewer

---

## 11. Checklist trước delivery

- [ ] `useBatchReview` prefetch hoạt động đúng (không gọi thừa API)
- [ ] Keyboard nav không conflict với Input đang focus
- [ ] Ảnh load qua Bearer token, không 403
- [ ] Progress counter đúng sau khi save
- [ ] Empty state khi không còn PENDING
- [ ] Filter truyền đúng từ URL params vào hook
- [ ] Không sửa `src/lib/api-gen/**`
