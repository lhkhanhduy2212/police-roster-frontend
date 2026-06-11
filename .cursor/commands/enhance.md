# Enhance — Cập nhật ứng dụng hiện có

Kích hoạt lệnh enhance. Đọc và tuân theo workflow tại `.agent/workflows/enhance.md`.

**Yêu cầu người dùng:** Sử dụng nội dung người dùng nhập sau lệnh làm tính năng/thay đổi cần thực hiện.

## Các bước

1. **Hiểu trạng thái hiện tại** — Chạy `python .agent/scripts/session_manager.py info`, nắm features và tech stack.
2. **Lập kế hoạch thay đổi** — Xác định thêm/sửa gì, file bị ảnh hưởng, dependencies.
3. **Trình bày plan** (thay đổi lớn) — Số file tạo/sửa, thời gian ước tính, xin duyệt trước khi làm.
4. **Thực hiện** — Gọi agent phù hợp, thay đổi code, test.
5. **Cập nhật preview** — Hot reload hoặc restart server.

## Lưu ý

- Xin duyệt trước thay đổi lớn.
- Cảnh báo nếu yêu cầu mâu thuẫn với stack hiện tại.

## Ví dụ

```
/enhance add dark mode
/enhance build admin panel
/enhance add search feature
```
