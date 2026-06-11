# Preview — Quản lý dev server

Kích hoạt lệnh preview. Đọc và tuân theo workflow tại `.agent/workflows/preview.md`.

**Yêu cầu người dùng:** Sử dụng nội dung sau lệnh làm sub-command (`start`, `stop`, `restart`, `check`).

## Sub-commands

```
/preview           - Hiển thị trạng thái hiện tại
/preview start     - Khởi động server
/preview stop      - Dừng server
/preview restart   - Khởi động lại
/preview check     - Health check
```

## Scripts

```bash
python .agent/scripts/auto_preview.py start [port]
python .agent/scripts/auto_preview.py stop
python .agent/scripts/auto_preview.py status
```

## Xử lý port conflict

Nếu port bị chiếm: đề xuất port khác, đóng app đang dùng port, hoặc chỉ định port mới.

Báo cáo URL, loại project, và health status sau mỗi thao tác.
