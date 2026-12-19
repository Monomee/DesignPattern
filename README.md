# Design Patterns cho Unity Developer

Tài liệu tiếng Việt về **23 GoF Design Patterns + Object Pool**. Mỗi bài đi từ một đoạn code đơn giản, xem nó gãy ở đâu rồi sửa từng bước. Mọi ví dụ dùng **C# trong Unity**.

Mỗi bài theo cùng một khung **4 giai đoạn / 13 mục**:

| Giai đoạn | Mục |
|---|---|
| **1. Why & What** | 1. Problem · 2. Solution & Intent · 3. Applicability |
| **2. How** | 4. Structure (UML) · 5. Implementation · 6. Refactoring (Before → After) · 7. Examples |
| **3. Trade-offs** | 8. Pros & Cons · 9. Common Mistakes · 10. Design Principles |
| **4. Advanced** | 11. Variations · 12. Related Patterns (phân biệt theo Intent) · 13. Pattern Combination |

Mỗi bài kết thúc bằng **5 bài tập thực hành** và bảng **5 câu hỏi cốt lõi** (Why, What, How, When, Trade-off).

## Lộ trình

| Chặng | Bài |
|---|---|
| 1. Gameplay hằng ngày | 01 Strategy · 02 State · 03 Observer |
| 2. Xương sống của game | 04 Command · 05 Object Pool · 06 Singleton |
| 3. Tạo và bọc object | 07 Factory Method · 08 Abstract Factory · 09 Decorator · 10 Adapter · 11 Facade |
| 4. Tổ chức hệ thống lớn | 12 Mediator · 13 Composite · 14 Template Method · 15 Builder · 16 Prototype |
| 5. Bộ GoF còn lại | 17 Proxy · 18 Bridge · 19 Flyweight · 20 Chain of Responsibility · 21 Iterator · 22 Memento · 23 Visitor · 24 Interpreter |

Ngoài ra có trang [Cách học](content/00-cach-hoc.md) (nền tảng OOP/SOLID) và [Bảng so sánh tổng hợp](content/99-so-sanh.md).

## Cấu trúc repo

```
content/        # Nội dung gốc dạng Markdown (mỗi pattern một file)
site/           # Bộ build tĩnh: build.mjs, check.mjs, CSS, JS
site/assets/demo.js     # Khung chung cho demo (nút, nhật ký, các ô vẽ sẵn)
site/assets/demos/  # Demo tương tác, mỗi file tên theo slug của bài
docs/           # Website đã build (GitHub Pages phục vụ thư mục này)
```

## Build và xem trên máy

Cần Node.js 18 trở lên.

```bash
npm install
```

```bash
npm run build
```

```bash
npm run check
```

```bash
npm run serve
```

Sau đó mở http://localhost:8080.

## Đưa lên GitHub Pages

Website đã build sẵn trong thư mục `docs/`.

1. Vào **Settings → Pages** của repo.
2. Ở **Build and deployment**, chọn **Source: Deploy from a branch**.
3. Chọn branch chứa thư mục `docs/` (ví dụ `main` sau khi merge) và folder **`/docs`**, rồi Save.
4. Sau khoảng 1 phút, site có ở `https://<tên-tài-khoản>.github.io/<tên-repo>/`.

Mỗi khi sửa nội dung trong `content/`, chạy lại `npm run build` rồi commit cả thư mục `docs/`.

## Viết thêm hoặc sửa bài

Mỗi file trong `content/` có front matter:

```yaml
---
title: Strategy
slug: strategy          # tên file html
kind: pattern           # pattern | guide
order: 1                # thứ tự bài
stage: Chặng 1 — ...    # nhóm trên sidebar
category: Behavioral    # Creational | Structural | Behavioral | Game Programming
difficulty: 2           # 1–5
frequency: Rất cao
tagline: Mô tả ngắn
hook: Một câu dưới 10 từ   # hiện trên thẻ ở trang chủ
---
```

Bài có `kind: pattern` phải có đủ 6 mục `##` (4 giai đoạn, bài tập, tóm tắt): bản build chia chúng thành 5 tab và đổi bảng tóm tắt thành thẻ ôn tập. Muốn có demo, thêm `site/assets/demos/<slug>.js` gọi `demo({ hint, init, controls, on, view })`; xem `site/assets/demo.js` và một demo có sẵn làm mẫu. `npm run check` tự bấm ngẫu nhiên mọi demo.

Markdown hỗ trợ thêm:

- Callout kiểu GitHub: `> [!NOTE]`, `> [!TIP]`, `> [!IMPORTANT]`, `> [!WARNING]`, `> [!CAUTION]`
- Sơ đồ Mermaid: khối code ` ```mermaid `
- Hộp Before/After: `<div class="ba"><div class="before">…</div><div class="after">…</div></div>`
- Hai cột nên/không nên: `<div class="cols"><div>…</div><div>…</div></div>`
- Hộp tóm tắt: `<div class="key-box">…</div>`
- Gợi ý ẩn: `<details><summary>Xem gợi ý</summary>…</details>`

## Tham khảo

- *Design Patterns: Elements of Reusable Object-Oriented Software*, Gamma, Helm, Johnson, Vlissides (GoF)
- [refactoring.guru/design-patterns](https://refactoring.guru/design-patterns)
- *Game Programming Patterns*, Robert Nystrom ([gameprogrammingpatterns.com](https://gameprogrammingpatterns.com))
