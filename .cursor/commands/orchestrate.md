# Orchestrate — Điều phối đa agent

Kích hoạt ORCHESTRATION MODE. Đọc và tuân theo workflow tại `.agent/workflows/orchestrate.md`.
Đọc agent `.agent/agents/orchestrator.md` trước khi thực hiện.

**Yêu cầu người dùng:** Sử dụng nội dung người dùng nhập sau lệnh làm task cần điều phối.

## Yêu cầu bắt buộc

> **Tối thiểu 3 agent khác nhau.** Ít hơn 3 = không phải orchestration.

## 2 Phase

### Phase 1: Planning (tuần tự)
1. `project-planner` → tạo `docs/PLAN.md`
2. (tuỳ chọn) `explorer-agent` → khám phá codebase

**STOP** sau khi tạo plan → hỏi user duyệt (Y/N) trước Phase 2.

### Phase 2: Implementation (song song, sau khi duyệt)
- Foundation: `database-architect`, `security-auditor`
- Core: `backend-specialist`, `frontend-specialist`
- Polish: `test-engineer`, `devops-engineer`

## Ma trận agent

| Task | Agents bắt buộc |
|------|-----------------|
| Web App | frontend-specialist, backend-specialist, test-engineer |
| API | backend-specialist, security-auditor, test-engineer |
| UI/Design | frontend-specialist, seo-specialist, performance-optimizer |
| Full Stack | project-planner, frontend-specialist, backend-specialist, devops-engineer |
| Debug | debugger, explorer-agent, test-engineer |

## Verification (bắt buộc)

```bash
python .agent/skills/vulnerability-scanner/scripts/security_scan.py .
python .agent/skills/lint-and-validate/scripts/lint_runner.py .
```

## Output

Tạo **Orchestration Report** liệt kê ≥3 agent, scripts đã chạy, findings, deliverables.
