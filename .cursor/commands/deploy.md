# Deploy — Triển khai production

Kích hoạt lệnh deploy. Đọc và tuân theo workflow tại `.agent/workflows/deploy.md`.
Áp dụng agent `devops-engineer` và skill `deployment-procedures`.

**Yêu cầu người dùng:** Sử dụng nội dung sau lệnh làm tùy chọn (ví dụ: `check`, `preview`, `production`, `rollback`).

## Sub-commands

```
/deploy            - Wizard triển khai tương tác
/deploy check      - Chỉ chạy pre-deployment checks
/deploy preview    - Deploy staging/preview
/deploy production - Deploy production
/deploy rollback   - Rollback phiên bản trước
```

## Pre-Deploy Checklist

- [ ] TypeScript: `npx tsc --noEmit`
- [ ] ESLint: `npx eslint .`
- [ ] Tests: `npm test`
- [ ] Không có secret hardcode
- [ ] `npm audit` đã chạy
- [ ] Bundle size chấp nhận được
- [ ] README/CHANGELOG cập nhật

Chạy validation đầy đủ: `python .agent/scripts/checklist.py .`

## Luồng

Pre-flight checks → Build → Deploy → Health check → Báo cáo kết quả.

Nếu fail: báo lỗi cụ thể, hướng dẫn sửa, đề xuất rollback nếu cần.
