# UI/UX Pro Max — Thiết kế thông minh

Kích hoạt workflow UI/UX. Đọc và tuân theo `.agent/workflows/ui-ux-pro-max.md`.
Áp dụng agent `frontend-specialist` và skill `frontend-design`.

**Yêu cầu người dùng:** Sử dụng nội dung người dùng nhập sau lệnh làm mô tả UI/UX cần thiết kế/xây dựng.

## Bước 1: Phân tích yêu cầu

- Product type (SaaS, e-commerce, dashboard, landing...)
- Style keywords (minimal, playful, dark mode...)
- Industry (healthcare, fintech, gaming...)
- Stack (mặc định: `html-tailwind` nếu không chỉ định)

## Bước 2: Tạo Design System (BẮT BUỘC)

```bash
python .agent/.shared/ui-ux-pro-max/scripts/search.py "<product_type> <industry> <keywords>" --design-system -p "Project Name"
```

Lưu design system (tuỳ chọn):
```bash
python .agent/.shared/ui-ux-pro-max/scripts/search.py "<query>" --design-system --persist -p "Project Name"
```

## Bước 3: Bổ sung chi tiết (nếu cần)

```bash
python .agent/.shared/ui-ux-pro-max/scripts/search.py "<keyword>" --domain <style|ux|typography|color|landing|chart>
python .agent/.shared/ui-ux-pro-max/scripts/search.py "<keyword>" --stack <react|nextjs|vue|shadcn|...>
```

## Quy tắc UI chuyên nghiệp

- Dùng SVG icons (Heroicons/Lucide), không dùng emoji làm icon.
- `cursor-pointer` cho mọi element clickable.
- Đủ contrast light/dark mode.
- Không layout shift khi hover.
- Responsive: 375px, 768px, 1024px, 1440px.

## Pre-Delivery Checklist

Trước khi giao code UI, kiểm tra: icons, hover states, contrast, accessibility (alt text, labels, focus states, `prefers-reduced-motion`).
