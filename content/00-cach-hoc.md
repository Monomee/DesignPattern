---
title: Cách học Design Pattern
navTitle: 📖 Cách học & kiến thức nền
slug: cach-hoc
kind: guide
order: 0
tagline: Framework 4 giai đoạn, Before & After, và nền tảng OOP/SOLID cần có trước khi học pattern.
---

# Cách học Design Pattern

Nhớ tên pattern thì dễ. Khó hơn là hiểu **vì sao nó có hình dạng như vậy**, để không nhét vào chỗ thừa và nhận ra chỗ đang cần.

Vì thế, mỗi bài ở đây bắt đầu từ một đoạn code đơn giản mà hầu như ai cũng từng viết. Ta xem nó gãy ở đâu khi yêu cầu thay đổi, rồi sửa từng bước cho tới khi pattern tự hiện ra.

> [!IMPORTANT]
> Học pattern để có **thêm lựa chọn thiết kế**, không phải để đưa thật nhiều pattern vào code. Nhiều khi lựa chọn tốt nhất chỉ là một câu `if`.

## Pattern là gì?

<div class="cols">
<div>

**✅ Pattern là**

- **Giải pháp đã được đặt tên** cho một vấn đề thiết kế hay lặp lại
- Từ vựng chung: nói "dùng Observer" là cả team hiểu ai phát, ai nghe

</div>
<div>

**❌ Pattern không phải là**

- Code để copy-paste. Cùng là Strategy nhưng có thể viết bằng interface, `ScriptableObject` hoặc `Func<>`
- Thước đo trình độ. Code tốt là code **dễ đọc, dễ sửa, dễ mở rộng đúng chỗ**

</div>
</div>

Tài liệu gồm 23 pattern của **GoF** (*Design Patterns*, 1994) và **Object Pool**, rất hay gặp trong game:

| Nhóm | Trả lời câu hỏi | Ví dụ |
|---|---|---|
| **Creational** (Khởi tạo) | *Tạo* object thế nào để không phụ thuộc class cụ thể? | Factory Method, Builder, Singleton |
| **Structural** (Cấu trúc) | *Ghép* class và object thế nào cho linh hoạt? | Adapter, Decorator, Facade |
| **Behavioral** (Hành vi) | Các object *giao tiếp, chia việc* thế nào? | Strategy, State, Observer |

## Mỗi bài có gì?

Đầu bài có một **demo bấm thử**. Phần còn lại chia thành 5 tab:

| Tab | Nội dung | Đọc xong, bạn trả lời được |
|---|---|---|
| **Vì sao** | Problem, Solution, Applicability | Code cũ gãy ở đâu? Khi nào **không** nên dùng? |
| **Cách làm** | Structure, Implementation, Refactoring, Examples | Viết trong Unity thế nào? Chuyển từ code cũ sang ra sao? |
| **Đánh đổi** | Pros & Cons, Common Mistakes, Design Principles | Được gì, mất gì? Hay sai ở đâu? |
| **Nâng cao** | Variations, Related Patterns, Pattern Combination | Khác pattern "trông giống" ở đâu? Kết hợp với gì? |
| **Luyện tập** | 5 câu hỏi cốt lõi, 5 bài tập | Mình đã thật sự hiểu chưa? |

Ba tab đầu là phần cốt lõi. Tab **Nâng cao** có thể để sau, khi bạn đã tự viết được pattern mà không cần nhìn code mẫu.

## Vì sao học bằng Before & After?

<div class="ba">
<div class="before">
<div class="ba-title">❌ Học thuộc</div>

- "Strategy có một interface và nhiều class implement."
- Gặp bài toán mới thì không nhận ra chỗ cần dùng.
- Dùng cả khi chỉ có 2 nhánh `if`.

</div>
<div class="after">
<div class="ba-title">✅ Hiểu từ Before & After</div>

- "Enemy phình to vì chứa mọi kiểu tấn công. Tách ra thì thêm kiểu mới không phải sửa Enemy."
- Nhận ra mùi code: một `switch` lặp lại ở nhiều chỗ.
- Biết dừng: 2 nhánh không đổi thì để nguyên `if`.

</div>
</div>

Khi đọc phần **Refactoring**, thử tự hỏi:

1. Code ban đầu khó mở rộng ở đâu?
2. Vì sao cần interface hoặc abstract class?
3. Vì sao tách logic sang class riêng?
4. Cấu trúc mới đem lại lợi ích cụ thể gì?
5. **Nếu chỉ có 1–2 trường hợp đơn giản thì có cần pattern không?**

## Kiến thức nền

### OOP trong C#

| Khái niệm | Hiểu ngắn gọn | Ví dụ Unity |
|---|---|---|
| **Encapsulation** | Giấu dữ liệu, chỉ lộ hành vi | `private int hp;` và `public void TakeDamage(int)` |
| **Abstraction** | Quan tâm "cái gì", không phải "làm thế nào" | `IDamageable` thay vì `Enemy`, `Player`, `Crate` |
| **Inheritance** | Class con kế thừa class cha | `class Boss : Enemy` |
| **Polymorphism** | Cùng lời gọi, mỗi object phản ứng một kiểu | `damageable.TakeDamage(10)` |
| **Composition** | Object *chứa* object khác để có hành vi | `GameObject` chứa nhiều `Component` |

### SOLID

| Nguyên lý | Phát biểu | Dấu hiệu vi phạm trong Unity |
|---|---|---|
| **S** – Single Responsibility | Mỗi class chỉ có **một lý do để thay đổi** | `PlayerController` 2000 dòng lo cả input, UI, âm thanh, save |
| **O** – Open/Closed | **Mở** để mở rộng, **đóng** với sửa đổi | Thêm 1 vũ khí phải sửa `switch` ở 5 file |
| **L** – Liskov Substitution | Class con thay được class cha mà chương trình vẫn đúng | `FlyingEnemy` override `Move()` rồi ném `NotSupportedException` |
| **I** – Interface Segregation | Không bắt class phụ thuộc method nó không dùng | `IEntity` có 20 method, `Crate` để trống 18 cái |
| **D** – Dependency Inversion | Phụ thuộc **abstraction**, không phụ thuộc **chi tiết** | `Enemy` gọi thẳng `FindObjectOfType<AudioManager>()` |

### Vài nguyên lý hay gặp khác

- **Encapsulate what varies:** tách phần hay thay đổi khỏi phần ổn định.
- **Program to an interface, not an implementation:** dựa vào interface, không dựa vào class cụ thể.
- **Favor composition over inheritance:** ưu tiên ghép object hơn kế thừa. Unity cũng đi theo hướng này: `GameObject` là cái túi chứa `Component`.
- **Loose coupling:** các object biết về nhau càng ít càng tốt.
- **KISS / YAGNI:** giữ đơn giản, đừng làm thứ "có thể sau này cần".

## Lộ trình học

Thứ tự bài đi theo **mức độ hay gặp khi làm Unity**, không theo nhóm GoF:

| Chặng | Pattern | Vì sao ở chặng này |
|---|---|---|
| **1. Gameplay hằng ngày** | Strategy, State, Observer | Gặp thường xuyên nhất, cũng hay bị nhầm với nhau |
| **2. Xương sống của game** | Command, Object Pool, Singleton | Input, undo, hiệu năng, manager toàn cục (và cái giá của nó) |
| **3. Tạo và bọc object** | Factory Method, Abstract Factory, Decorator, Adapter, Facade | Tạo enemy, item, bọc buff, bọc SDK, đơn giản hóa hệ thống con |
| **4. Tổ chức hệ thống lớn** | Mediator, Composite, Template Method, Builder, Prototype | UI phức tạp, cây skill, quy trình khởi tạo |
| **5. Bộ GoF còn lại** | Proxy, Bridge, Flyweight, Chain of Responsibility, Iterator, Memento, Visitor, Interpreter | Chuyên biệt hơn, nhưng rất đáng giá khi gặp đúng bài toán |

Đang có sẵn một vấn đề cần giải quyết? Tra theo triệu chứng ở [Bảng so sánh tổng hợp](so-sanh.html).

## Cách đọc code

- Code viết cho **Unity 2021.3 LTS trở lên** (có `UnityEngine.Pool`, `[SerializeReference]`).
- Code ưu tiên **dễ đọc**: vài chỗ lược bớt null-check hoặc tối ưu, và có ghi chú.
- Khung *Before* (đỏ) là code có vấn đề, *After* (xanh) là code sau khi sửa.
- Bài tập có gợi ý ẩn. Thử tự làm trước khi mở.

## 5 câu hỏi cốt lõi sau mỗi bài

Học xong, thử trả lời mà không nhìn lại bài:

1. **Why:** Không có pattern này thì code khổ ở đâu?
2. **What:** *Intent* của nó, nói trong một câu.
3. **How:** Nó giải quyết thế nào? Có những vai trò nào?
4. **When:** Khi nào nên dùng, và khi nào **không**?
5. **Trade-off:** Được gì và phải trả giá gì?

Trả lời trôi chảy cả 5 câu là bạn đã nắm được pattern đó. Bắt đầu với [bài 01: Strategy](strategy.html) nhé.

> [!NOTE]
> Nguồn tham khảo: [refactoring.guru](https://refactoring.guru/design-patterns), *Design Patterns* (GoF) và *Game Programming Patterns* (Robert Nystrom). Ví dụ Unity được viết riêng cho tài liệu này.
