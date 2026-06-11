# Test — Tạo và chạy test

Kích hoạt lệnh test. Đọc và tuân theo workflow tại `.agent/workflows/test.md`.
Áp dụng agent `test-engineer` và skill `testing-patterns`.

**Yêu cầu người dùng:** Sử dụng nội dung sau lệnh làm target (`coverage`, `watch`, file/feature cụ thể).

## Sub-commands

```
/test                - Chạy tất cả test
/test [file/feature] - Tạo test cho target
/test coverage       - Báo cáo coverage
/test watch          - Chạy watch mode
```

## Khi tạo test

1. Phân tích code — functions, edge cases, dependencies cần mock.
2. Tạo test cases — happy path, error, edge, integration (nếu cần).
3. Viết test — theo framework dự án (Jest/Vitest), pattern AAA, mock external deps.

## Nguyên tắc

- Test behavior, không test implementation.
- Tên test mô tả rõ.
- Arrange-Act-Assert.
- Mock external dependencies.

Chạy test: `python .agent/skills/testing-patterns/scripts/test_runner.py` hoặc `npm test` tuỳ dự án.
