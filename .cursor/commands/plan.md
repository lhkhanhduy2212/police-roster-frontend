# Plan — Lập kế hoạch dự án

Kích hoạt PLANNING MODE. Đọc và tuân theo workflow tại `.agent/workflows/plan.md`.
Dùng agent `project-planner` — **KHÔNG viết code**.

**Yêu cầu người dùng:** Sử dụng nội dung người dùng nhập sau lệnh làm mô tả dự án/tính năng cần lập kế hoạch.

## Quy tắc nghiêm ngặt

1. **KHÔNG VIẾT CODE** — Chỉ tạo file plan.
2. **Socratic Gate** — Hỏi làm rõ trước khi lập kế hoạch.
3. **Đặt tên động** — `docs/PLAN-{task-slug}.md` (2-3 từ khóa, lowercase, hyphen, max 30 ký tự).

## Deliverables

| Output | Vị trí |
|--------|--------|
| Project Plan | `docs/PLAN-{task-slug}.md` |
| Task Breakdown | Trong plan file |
| Agent Assignments | Trong plan file |
| Verification Checklist | Phase cuối trong plan |

## Sau khi hoàn tất

Báo user:
```
[OK] Plan created: docs/PLAN-{slug}.md

Next steps:
- Review the plan
- Run /create để bắt đầu implementation
- Hoặc sửa plan thủ công
```

## Ví dụ

```
/plan e-commerce site with cart
/plan mobile app for fitness tracking
/plan add dark mode feature
```
