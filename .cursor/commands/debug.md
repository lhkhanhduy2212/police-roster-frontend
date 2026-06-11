# Debug — Điều tra vấn đề có hệ thống

Kích hoạt chế độ DEBUG. Đọc và tuân theo workflow tại `.agent/workflows/debug.md`.
Áp dụng agent `debugger` và skill `systematic-debugging`.

**Yêu cầu người dùng:** Sử dụng nội dung người dùng nhập sau lệnh làm mô tả lỗi/vấn đề.

## Các bước

1. **Thu thập thông tin** — Error message, bước tái hiện, kỳ vọng vs thực tế, thay đổi gần đây.
2. **Đưa giả thuyết** — Liệt kê nguyên nhân có thể, sắp xếp theo khả năng.
3. **Điều tra có hệ thống** — Kiểm tra từng giả thuyết, xem log, data flow, loại trừ dần.
4. **Sửa và phòng ngừa** — Áp dụng fix, giải thích root cause, thêm biện pháp phòng ngừa.

## Nguyên tắc

- Hỏi trước khi giả định — lấy đủ context lỗi.
- Kiểm tra giả thuyết — không đoán mò.
- Giải thích tại sao — không chỉ sửa gì.
- Phòng ngừa tái diễn — thêm test, validation.

## Định dạng output

```markdown
## 🔍 Debug: [Vấn đề]

### 1. Symptom
### 2. Information Gathered
### 3. Hypotheses
### 4. Investigation
### 5. Root Cause
### 6. Fix
### 7. Prevention
```
