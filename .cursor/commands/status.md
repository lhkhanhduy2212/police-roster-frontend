# Status — Trạng thái dự án và agent

Kích hoạt lệnh status. Đọc và tuân theo workflow tại `.agent/workflows/status.md`.

**Yêu cầu người dùng:** (tuỳ chọn) phần bổ sung sau lệnh.

## Hiển thị

1. **Project Info** — Tên, path, tech stack, features hiện có.
2. **Agent Status Board** — Agent đang chạy, task hoàn thành, việc chờ.
3. **File Statistics** — Số file tạo/sửa.
4. **Preview Status** — Server chạy, URL, health check.

## Scripts

```bash
python .agent/scripts/session_manager.py status
python .agent/scripts/auto_preview.py status
```

Chạy các script trên và trình bày kết quả theo format trong `.agent/workflows/status.md`.
