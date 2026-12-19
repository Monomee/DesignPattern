---
title: Cách học Design Pattern
navTitle: 📖 Cách học & kiến thức nền
slug: cach-hoc
kind: guide
order: 0
tagline: Framework 4 giai đoạn, Before & After, và nền tảng OOP/SOLID cần có trước khi học pattern.
---

# Cách học Design Pattern (đọc trước khi vào bài 01)

Chào bạn. Mình đã làm Unity khoảng 10 năm, đi từ game mobile hyper-casual tới game có live-ops và hàng trăm nghìn dòng code. Điều mình thấy nhiều nhất ở intern không phải là *không biết pattern*. Lỗi hay gặp hơn là **biết tên pattern nhưng không biết vì sao nó có hình dạng như vậy**. Kết quả là pattern bị nhét vào chỗ không cần, hoặc thiếu ở đúng chỗ đang cần.

Bộ tài liệu này giải quyết đúng vấn đề đó. Mỗi bài bắt đầu từ **một đoạn code "ngây thơ"** mà ai cũng từng viết, cho nó gãy khi yêu cầu thay đổi, rồi refactor từng bước cho tới khi cấu trúc của pattern tự hiện ra.

> [!IMPORTANT]
> Học Design Pattern **không** phải để đưa nhiều pattern nhất có thể vào code. Mục tiêu là có **nhiều phương án thiết kế hơn**, và biết chọn phương án vừa đủ cho từng vấn đề. Nhiều khi phương án tốt nhất là một câu `if`.

## Pattern là gì, và không phải là gì?

- **Là:** một *giải pháp đã được đặt tên* cho một *vấn đề thiết kế lặp đi lặp lại*. Cái tên giúp team giao tiếp nhanh: nói "chỗ này dùng Observer" là cả team hiểu ngay ai nghe, ai phát.
- **Không phải:** một đoạn code để copy-paste. Pattern là một *ý tưởng*. Cùng là Strategy nhưng có thể viết bằng interface, bằng `ScriptableObject`, hoặc chỉ bằng `Func<>`.
- **Không phải:** thước đo trình độ. Code có 10 pattern không giỏi hơn code có 0 pattern. Code tốt là code **dễ đọc, dễ sửa, dễ mở rộng ở đúng chỗ cần mở rộng**.

Bộ tài liệu bám theo 23 pattern kinh điển của nhóm **GoF** (Gang of Four, sách *Design Patterns*, 1994), cộng thêm **Object Pool**, một pattern gần như bắt buộc trong game. Ba nhóm chính:

| Nhóm | Câu hỏi nhóm này trả lời | Ví dụ |
|---|---|---|
| **Creational** (Khởi tạo) | Tạo object *như thế nào* để code không phụ thuộc vào class cụ thể? | Factory Method, Abstract Factory, Builder, Prototype, Singleton |
| **Structural** (Cấu trúc) | *Ghép* các class/object với nhau thế nào để được cấu trúc lớn hơn mà vẫn linh hoạt? | Adapter, Decorator, Facade, Composite, Proxy, Bridge, Flyweight |
| **Behavioral** (Hành vi) | Các object *giao tiếp và chia trách nhiệm* với nhau thế nào? | Strategy, State, Observer, Command, Mediator, Template Method… |

## Framework 4 giai đoạn của mỗi bài

| Giai đoạn | Mục | Câu hỏi bạn phải trả lời được |
|---|---|---|
| **1. Why & What** | 1. Problem · 2. Solution & Intent · 3. Applicability | Vấn đề là gì? Code thông thường gãy ở đâu? Pattern sinh ra để làm gì? Khi nào **không** nên dùng? |
| **2. How** | 4. Structure · 5. Implementation · 6. Refactoring · 7. Examples | Các vai trò là gì? Viết trong Unity thế nào? Chuyển từ code cũ sang code mới ra sao? |
| **3. Trade-offs** | 8. Pros & Cons · 9. Common Mistakes · 10. Design Principles | Được gì, mất gì? Intern hay sai chỗ nào? Pattern đang áp dụng nguyên lý nào? |
| **4. Advanced** *(học sau)* | 11. Variations · 12. Related Patterns · 13. Pattern Combination | Có những cách viết nào khác? Phân biệt với pattern "trông giống" ra sao? Kết hợp thế nào? |

Giai đoạn 1–3 là phần cốt lõi. Giai đoạn 4 nên đọc khi bạn đã tự viết được pattern mà không cần nhìn code mẫu.

## Vì sao Before & After là cách học tốt nhất?

Nếu chỉ nhìn UML, bạn sẽ thuộc *hình dạng* của pattern. Còn khi tự trải qua quá trình refactor, bạn sẽ hiểu **vì sao từng mảnh trong hình dạng đó tồn tại**:

<div class="ba">
<div class="before">
<div class="ba-title">❌ Học thuộc</div>

- "Strategy có một interface và nhiều class implement."
- Gặp bài toán mới thì không nhận ra đây là chỗ dùng Strategy.
- Dùng Strategy cho cả chỗ chỉ có 2 nhánh `if`.

</div>
<div class="after">
<div class="ba-title">✅ Hiểu từ Before & After</div>

- "Enemy phình to vì chứa mọi kiểu tấn công. Tách ra thì Enemy không cần biết chi tiết, và thêm kiểu mới không phải sửa Enemy."
- Nhận ra mùi code: một `switch` lặp đi lặp lại ở nhiều chỗ.
- Biết dừng: 2 nhánh không đổi thì để nguyên `if`.

</div>
</div>

Trong mỗi bài, phần **6. Refactoring** luôn trả lời các câu:

1. Code ban đầu có vấn đề gì khi mở rộng?
2. Vì sao cần interface / abstract class?
3. Vì sao tách logic sang class riêng?
4. Thay đổi cấu trúc đem lại lợi ích cụ thể gì?
5. **Nếu chỉ có 1–2 trường hợp đơn giản thì có cần pattern không?**

## Kiến thức nền: những gì cần biết trước

### OOP trong C# (ôn nhanh)

| Khái niệm | Hiểu ngắn gọn | Ví dụ Unity |
|---|---|---|
| **Encapsulation** | Giấu dữ liệu, chỉ lộ ra hành vi | `private int hp;` và `public void TakeDamage(int)` |
| **Abstraction** | Làm việc với "cái gì" thay vì "làm thế nào" | `IDamageable` thay vì `Enemy`, `Player`, `Crate` |
| **Inheritance** | Class con kế thừa class cha | `class Boss : Enemy` |
| **Polymorphism** | Cùng lời gọi, mỗi object phản ứng khác nhau | `damageable.TakeDamage(10)` |
| **Composition** | Object *chứa* object khác để có hành vi | `GameObject` chứa nhiều `Component`. Unity được xây trên ý tưởng này |

> [!TIP]
> Unity là một engine **composition-first**: một `GameObject` chỉ là một cái túi chứa `Component`. Phần lớn pattern trong bộ tài liệu này đều đi theo nguyên lý *"Favor composition over inheritance"*, đúng tinh thần của Unity.

### SOLID: 5 nguyên lý xuất hiện ở mọi bài

| Nguyên lý | Phát biểu | Dấu hiệu vi phạm trong Unity |
|---|---|---|
| **S** – Single Responsibility | Mỗi class chỉ có **một lý do để thay đổi** | `PlayerController` 2000 dòng lo cả input, di chuyển, UI, âm thanh, save |
| **O** – Open/Closed | **Mở** để mở rộng, **đóng** với sửa đổi | Thêm 1 loại vũ khí phải sửa `switch` ở 5 file |
| **L** – Liskov Substitution | Class con thay được class cha mà không làm sai chương trình | `FlyingEnemy : Enemy` override `Move()` rồi ném `NotSupportedException` |
| **I** – Interface Segregation | Không bắt class phụ thuộc vào method nó không dùng | `IEntity` có 20 method, `Crate` phải để trống 18 cái |
| **D** – Dependency Inversion | Phụ thuộc vào **abstraction**, không phụ thuộc vào **chi tiết** | `Enemy` gọi trực tiếp `FindObjectOfType<AudioManager>()` |

Thêm vài nguyên lý khác hay được nhắc:

- **Encapsulate what varies:** tìm phần hay thay đổi và tách nó ra khỏi phần ổn định.
- **Program to an interface, not an implementation.**
- **Favor composition over inheritance.**
- **Loose coupling:** các object biết về nhau càng ít càng tốt.
- **KISS / YAGNI:** giữ đơn giản; đừng làm thứ "có thể sau này cần".

## Lộ trình học

Thứ tự bài được sắp theo **mức độ bạn sẽ gặp pattern đó trong công việc Unity**, chứ không theo nhóm GoF:

| Chặng | Pattern | Vì sao học ở chặng này |
|---|---|---|
| **1. Gameplay hằng ngày** | Strategy, State, Observer | Ngày nào làm gameplay cũng đụng. Đây cũng là bộ ba hay bị nhầm với nhau nhất |
| **2. Xương sống của game** | Command, Object Pool, Singleton | Input/undo/replay, hiệu năng, và "manager toàn cục" (cùng cái giá của nó) |
| **3. Tạo và bọc object** | Factory Method, Abstract Factory, Decorator, Adapter, Facade | Tạo enemy/item, bọc buff, bọc SDK bên thứ ba, đơn giản hóa hệ thống con |
| **4. Tổ chức hệ thống lớn** | Mediator, Composite, Template Method, Builder, Prototype | Khi project lớn lên: UI phức tạp, cây skill, pipeline khởi tạo |
| **5. Bộ GoF còn lại** | Proxy, Bridge, Flyweight, Chain of Responsibility, Iterator, Memento, Visitor, Interpreter | Ít gặp hơn hoặc hơi chuyên biệt, nhưng khi gặp đúng bài toán thì rất đáng giá |

Sau khi học xong, trang **[Bảng so sánh tổng hợp](so-sanh.html)** gom lại các cặp pattern dễ nhầm theo **Intent**.

## Cách đọc code trong tài liệu

- Code dùng **C# cho Unity 2021.3 LTS trở lên** (dùng được `UnityEngine.Pool`, `[SerializeReference]`).
- Code minh họa ưu tiên **dễ đọc**. Một số chỗ cố ý lược bớt null-check hoặc tối ưu để không làm loãng ý chính. Những chỗ đó đều có ghi chú.
- Khung *Before* (đỏ) là code có vấn đề, khung *After* (xanh) là code sau refactor.
- Phần **Bài tập** có gợi ý ẩn trong khối "Xem gợi ý". Hãy tự làm trước khi mở.

> [!NOTE]
> Bộ tài liệu tham khảo cấu trúc giảng dạy của [refactoring.guru](https://refactoring.guru/design-patterns), sách *Design Patterns* (GoF) và *Game Programming Patterns* (Robert Nystrom). Phần ví dụ và kinh nghiệm thực chiến trong Unity được viết riêng cho bộ tài liệu này.

## 5 câu hỏi cốt lõi sau mỗi bài

Học xong một pattern, hãy gập tài liệu lại và tự trả lời:

1. **Why:** Tại sao pattern này tồn tại? Không có nó thì code đau ở đâu?
2. **What:** Bản chất và *Intent* của nó, nói trong 1 câu.
3. **How:** Nó giải quyết vấn đề như thế nào? Các vai trò là gì?
4. **When:** Khi nào nên dùng? Quan trọng hơn: khi nào **không** nên?
5. **Trade-off:** Mình được gì và phải trả giá gì?

Trả lời trôi chảy được cả 5 câu thì bạn đã thực sự hiểu pattern đó. Bắt đầu với [Bài 01: Strategy](strategy.html) nhé.
