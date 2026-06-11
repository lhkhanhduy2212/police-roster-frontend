# Create — Tạo ứng dụng mới

Kích hoạt lệnh tạo ứng dụng. Đọc và tuân theo workflow tại `.agent/workflows/create.md`.

**Yêu cầu người dùng:** Sử dụng nội dung người dùng nhập sau lệnh làm mô tả ứng dụng cần tạo.

## Các bước

1. **Phân tích yêu cầu** — Hiểu người dùng muốn gì; nếu thiếu thông tin, hỏi rõ.
2. **Lập kế hoạch** — Dùng agent `project-planner` để phân tách task, chọn tech stack, cấu trúc file, tạo plan.
3. **Xây dựng (sau khi được duyệt)** — Điều phối với skill `app-builder`:
   - `database-architect` → Schema
   - `backend-specialist` → API
   - `frontend-specialist` → UI
4. **Preview** — Chạy `auto_preview.py` khi hoàn tất, trình bày URL.

## Trước khi bắt đầu

Nếu yêu cầu chưa rõ, hỏi:
- Loại ứng dụng nào?
- Tính năng cơ bản?
- Ai sẽ sử dụng?

Dùng mặc định hợp lý, bổ sung chi tiết sau.

## Ví dụ

```
/create blog site
/create e-commerce app with product listing and cart
/create todo app
```
