---
title: Bảng so sánh tổng hợp
navTitle: 📊 Bảng so sánh tổng hợp
slug: so-sanh
kind: guide
order: 100
tagline: Phân biệt các pattern dễ nhầm theo Intent, kèm cây quyết định "gặp vấn đề này thì nghĩ tới pattern nào".
---

# Bảng so sánh tổng hợp

<div class="key-box">

**Pattern được phân biệt bằng Intent, không phải bằng sơ đồ UML.** Strategy, State, Bridge, Command đều là "class giữ một interface và gọi nó". Khác nhau ở **câu hỏi mà mỗi pattern trả lời**.

</div>

## 1. Bạn đang gặp vấn đề gì?

<div class="finder">

| Nhóm | Triệu chứng trong code | Nghĩ tới |
|---|---|---|
| Tạo object | Cần một service duy nhất, truy cập từ khắp nơi | [Singleton](singleton.html) (cân nhắc Service Locator/DI) |
| Tạo object | `new ConcreteX()` rải rác, muốn lớp con chọn loại | [Factory Method](factory-method.html) |
| Tạo object | Phải đảm bảo các object cùng "bộ" (cùng nền tảng, cùng theme) | [Abstract Factory](abstract-factory.html) |
| Tạo object | Constructor 10 tham số, nhiều cấu hình tùy chọn | [Builder](builder.html) |
| Tạo object | Cần tạo nhiều biến thể từ một mẫu đã cấu hình | [Prototype](prototype.html) |
| Hiệu năng | `Instantiate`/`Destroy` liên tục gây GC spike | [Object Pool](object-pool.html) |
| Hiệu năng | Asset nặng load quá sớm; gọi server lặp lại; cần kiểm quyền | [Proxy](proxy.html) |
| Hiệu năng | Hàng nghìn object nhân bản cùng dữ liệu | [Flyweight](flyweight.html) |
| Ghép code | Muốn thêm tính năng tổ hợp (lửa + bắn đôi + xuyên giáp) mà không bùng nổ lớp con | [Decorator](decorator.html) |
| Ghép code | SDK/thư viện bên thứ ba có interface không khớp | [Adapter](adapter.html) |
| Ghép code | Client phải gọi 5 hệ thống theo đúng thứ tự cho một việc | [Facade](facade.html) |
| Ghép code | Cấu trúc cây, muốn xử lý lá và nhóm như nhau | [Composite](composite.html) |
| Ghép code | Tên class là tích của hai tính từ (`FireAreaTower`), N×M class | [Bridge](bridge.html) |
| Giao tiếp | Class A gọi thẳng UI, audio, achievement khi có sự kiện | [Observer](observer.html) |
| Giao tiếp | Cần **undo**, **replay**, **hàng đợi lệnh**, rebind phím | [Command](command.html) (+ Memento) |
| Giao tiếp | Nhiều panel/object gọi chéo nhau như mạng nhện | [Mediator](mediator.html) |
| Giao tiếp | Chuỗi `if (...) return;` dài, bước thay đổi theo buff/item | [Chain of Responsibility](chain-of-responsibility.html) |
| Hành vi | `switch`/`if` theo **loại thuật toán**, ngày càng dài | [Strategy](strategy.html) |
| Hành vi | `switch` theo **trạng thái** trong `Update()`, cờ `isJumping`, `isAttacking` chồng chéo | [State](state.html) |
| Hành vi | Nhiều class có cùng khung, chỉ khác vài bước | [Template Method](template-method.html) |
| Hành vi | Designer liên tục nhờ sửa điều kiện/công thức trong code | [Interpreter](interpreter.html) (hoặc dữ liệu hóa đơn giản hơn) |
| Dữ liệu | Client duyệt thẳng `bags[i].slots[x,y]` | [Iterator](iterator.html) |
| Dữ liệu | Hệ thống save/checkpoint đọc field private của object khác | [Memento](memento.html) |
| Dữ liệu | Thêm thao tác (export, validate) phải sửa mọi class phần tử | [Visitor](visitor.html) |

</div>

## 2. Toàn cảnh: mỗi pattern trả lời câu hỏi gì?

### Creational: tạo object

| Pattern | Câu hỏi nó trả lời | Ví dụ Unity một dòng |
|---|---|---|
| [Factory Method](factory-method.html) | "Lớp con quyết định tạo **loại** object nào" | `EnemySpawner.CreateEnemy()` do từng spawner override |
| [Abstract Factory](abstract-factory.html) | "Tạo **cả một họ** object đi cùng nhau, đảm bảo nhất quán" | `IPlatformServices` tạo Achievement + Storage + IAP cùng nền tảng |
| [Builder](builder.html) | "Dựng object **phức tạp từng bước**, nhiều cấu hình" | `new CharacterBuilder().WithRace().WithClass().Build()` |
| [Prototype](prototype.html) | "Tạo object bằng cách **sao chép** một mẫu có sẵn" | `Instantiate(prefab)`, clone `EnemyConfig` |
| [Singleton](singleton.html) | "Đảm bảo **chỉ một** instance và có điểm truy cập toàn cục" | `AudioManager.Instance` |
| [Object Pool](object-pool.html) | "**Tái sử dụng** object thay vì tạo/hủy liên tục" | `ObjectPool<Bullet>` |

### Structural: ghép object và class

| Pattern | Câu hỏi nó trả lời | Ví dụ Unity một dòng |
|---|---|---|
| [Adapter](adapter.html) | "Làm cho interface **không tương thích** dùng được" | Bọc SDK quảng cáo bên thứ ba thành `IAdService` |
| [Bridge](bridge.html) | "Tách **hai chiều thay đổi** để tránh N×M class" | Tháp (cách nhắm) × Nguyên tố (hiệu ứng) |
| [Composite](composite.html) | "Đối xử **một** object và **nhóm** object như nhau (cây)" | Cây trang bị, cây UI, behavior tree |
| [Decorator](decorator.html) | "**Thêm hành vi** cho object một cách động, xếp chồng" | `new FireRounds(new DoubleShot(gun))` |
| [Facade](facade.html) | "Cung cấp **cửa ngõ đơn giản** cho hệ thống phức tạp" | `SceneFlow.LoadLevel()` che Addressables, fade, audio |
| [Flyweight](flyweight.html) | "**Chia sẻ** dữ liệu chung giữa rất nhiều object" | `BulletType` SO, `sharedMaterial` |
| [Proxy](proxy.html) | "**Kiểm soát truy cập** tới object (lazy, cache, quyền)" | `AssetReference`, `CachedLeaderboard` |

### Behavioral: giao tiếp và phân chia trách nhiệm

| Pattern | Câu hỏi nó trả lời | Ví dụ Unity một dòng |
|---|---|---|
| [Strategy](strategy.html) | "**Hoán đổi thuật toán** mà không sửa nơi dùng" | `IMovementStrategy` cho AI |
| [State](state.html) | "Object **đổi hành vi theo trạng thái**, trạng thái tự chuyển" | FSM nhân vật: Idle → Run → Jump |
| [Observer](observer.html) | "**Thông báo** cho nhiều bên khi có sự kiện, không phụ thuộc họ" | `event Action<int> OnHealthChanged` |
| [Command](command.html) | "Biến **yêu cầu thành object** để hàng đợi, undo, replay" | `MoveCommand` với `Execute/Undo` |
| [Mediator](mediator.html) | "**Điều phối** nhiều object để chúng không biết nhau" | `UIMediator` giữa các panel |
| [Template Method](template-method.html) | "Cố định **khung thuật toán**, cho lớp con điền các bước" | `Ability.Activate()` gọi `OnCast()` abstract |
| [Chain of Responsibility](chain-of-responsibility.html) | "Chuyển yêu cầu **dọc chuỗi** handler, ai xử lý cũng được" | Pipeline sát thương: khiên → giáp → máu |
| [Iterator](iterator.html) | "**Duyệt** tập hợp mà không lộ cấu trúc" | `foreach`, `yield return`, Coroutine |
| [Memento](memento.html) | "**Chụp và khôi phục** trạng thái mà không phá đóng gói" | Checkpoint, undo, rewind |
| [Visitor](visitor.html) | "**Thêm thao tác** trên nhiều loại phần tử mà không sửa chúng" | `ValidateVisitor` trên object level |
| [Interpreter](interpreter.html) | "Diễn giải **ngôn ngữ nhỏ** bằng cây class" | Điều kiện quest do designer viết |

## 3. Các cặp dễ nhầm

Bấm vào cặp bạn đang phân vân.

<details class="pair">
<summary>Strategy vs State</summary>

<div class="ba">
<div class="before">
<div class="ba-title">Strategy: "cách làm"</div>

- **Client chọn** strategy từ bên ngoài.
- Các strategy **không biết nhau**.
- Thường **ít đổi** trong vòng đời object.
- *"Dùng thuật toán tìm đường nào?"*

</div>
<div class="after">
<div class="ba-title">State: "đang ở trạng thái nào"</div>

- **State tự chuyển** sang state khác.
- Các state **biết** về state kế tiếp.
- Đổi **liên tục** theo sự kiện.
- *"Nhân vật đang nhảy thì bấm A làm gì?"*

</div>
</div>

**Câu hỏi kiểm tra:** *Ai quyết định thay đổi?* Bên ngoài thì là **Strategy**. Chính object hoặc state hiện tại thì là **State**.

</details>

<details class="pair">
<summary>Factory Method vs Abstract Factory</summary>

| | Factory Method | Abstract Factory |
|---|---|---|
| **Tạo** | **Một** sản phẩm | **Một họ** sản phẩm liên quan |
| **Cơ chế** | **Kế thừa**: lớp con override method tạo | **Composition**: client giữ object factory |
| **Mục tiêu** | Cho lớp con quyết định loại object | Đảm bảo các sản phẩm **nhất quán** với nhau |
| **Dấu hiệu** | `protected abstract Enemy Create()` | `IUIFactory { Button(); Panel(); Font(); }` |

**Quan hệ:** mỗi method trong Abstract Factory thường **là** một Factory Method.

</details>

<details class="pair">
<summary>Decorator vs Proxy</summary>

| | Decorator | Proxy |
|---|---|---|
| **Intent** | **Thêm** hành vi | **Kiểm soát** truy cập |
| **Ai tạo object bên trong** | Client tạo rồi đưa vào | Proxy thường tự tạo hoặc quản lý |
| **Số lớp bọc** | Nhiều, xếp chồng | Thường một |
| **Bỏ wrapper đi** | Vẫn đúng, chỉ mất tính năng | Có thể sai (load sớm, không kiểm quyền) |

**Câu hỏi kiểm tra:** *Tôi đang **bổ sung** hay đang **canh cổng**?*

</details>

<details class="pair">
<summary>Adapter vs Facade vs Proxy vs Decorator (bốn loại wrapper)</summary>

| Wrapper | Interface so với object bên trong | Bọc bao nhiêu object | Mục đích |
|---|---|---|---|
| **Adapter** | **Khác**: chuyển sang interface client cần | Thường một | Tương thích |
| **Facade** | **Mới, đơn giản hơn** | **Nhiều** (cả hệ thống con) | Đơn giản hóa |
| **Proxy** | **Giống hệt** | Một | Kiểm soát truy cập |
| **Decorator** | **Giống hệt** (có thể mở rộng) | Một (nhưng xếp chồng) | Thêm hành vi |

```mermaid
flowchart LR
    Q1{Interface có<br/>giống object<br/>bên trong?} -- Khác --> Q2{Bọc một hay<br/>cả hệ thống?}
    Q2 -- Một object --> AD[Adapter]
    Q2 -- Nhiều object --> FA[Facade]
    Q1 -- Giống --> Q3{Mục đích?}
    Q3 -- Thêm hành vi --> DE[Decorator]
    Q3 -- Kiểm soát truy cập --> PR[Proxy]
```

</details>

<details class="pair">
<summary>Observer vs Mediator</summary>

| | Observer | Mediator |
|---|---|---|
| **Hướng giao tiếp** | **Một → nhiều**, một chiều | **Nhiều ↔ nhiều**, qua trung gian |
| **Ai biết logic điều phối** | Không ai: subject chỉ phát, observer tự phản ứng | **Mediator** biết hết và quyết định |
| **Phụ thuộc** | Subject không biết observer cụ thể | Các bên chỉ biết mediator |
| **Khi nào** | "Máu thay đổi, ai quan tâm thì nghe" | "Chọn item trong túi thì panel chi tiết, nút Bán, preview 3D cùng phản ứng theo luật" |

**Thường dùng cùng nhau:** mediator **subscribe** event của các thành phần (Observer), rồi điều phối.

</details>

<details class="pair">
<summary>Command vs Strategy</summary>

| | Command | Strategy |
|---|---|---|
| **Đóng gói** | **Một yêu cầu** (ai, làm gì, với tham số gì) | **Một thuật toán** (cách làm) |
| **Vòng đời** | Tạo, đưa vào hàng đợi, thực thi, có thể undo | Gắn vào context, gọi nhiều lần |
| **Có trạng thái** | Thường có (tham số, dữ liệu undo) | Thường không |

</details>

<details class="pair">
<summary>Template Method vs Strategy</summary>

| | Template Method | Strategy |
|---|---|---|
| **Cơ chế** | **Kế thừa**: lớp con override bước | **Composition**: truyền object vào |
| **Đổi lúc runtime** | Không | Có |
| **Phạm vi thay đổi** | **Một vài bước** trong khung cố định | **Toàn bộ** thuật toán |

</details>

<details class="pair">
<summary>Composite vs Decorator</summary>

Cả hai đều dùng cấu trúc đệ quy cùng interface. **Composite** có **nhiều con** và mục đích là **gộp** ("tổng của cả nhóm"). **Decorator** có **đúng một** con và mục đích là **bổ sung**.

</details>

<details class="pair">
<summary>Chain of Responsibility vs Decorator</summary>

Cùng là linked list các object cùng interface. **Chain** được phép **dừng** giữa chừng và mục đích là tìm người xử lý. **Decorator** **luôn** chuyển tới object bên trong.

</details>

<details class="pair">
<summary>Chain of Responsibility vs Observer</summary>

**Chain**: tuần tự, có thứ tự, một handler có thể **chặn** các handler sau. **Observer**: mọi subscriber đều nhận, không ai chặn được ai.

</details>

<details class="pair">
<summary>Bridge vs Strategy</summary>

Cấu trúc gần như giống nhau. **Bridge** khi **cả hai phía** đều có hệ phân cấp (N cách nhắm × M nguyên tố). **Strategy** khi chỉ có **một** context và nhiều thuật toán.

</details>

<details class="pair">
<summary>Flyweight vs Object Pool vs Singleton</summary>

| | Flyweight | Object Pool | Singleton |
|---|---|---|---|
| **Số instance** | Một **mỗi loại** | Nhiều, **tái sử dụng** | **Một** cho cả class |
| **Dùng đồng thời bởi** | **Nhiều** client cùng lúc | **Một** client mỗi lúc (mượn/trả) | Mọi client |
| **Trạng thái** | Bất biến | Thay đổi, reset khi trả | Thường thay đổi |
| **Giải quyết** | Dữ liệu trùng lặp | Chi phí tạo/hủy, GC | Truy cập toàn cục, duy nhất |

</details>

<details class="pair">
<summary>Prototype vs Memento</summary>

Cả hai đều copy trạng thái. **Prototype** copy để tạo **object mới hoạt động độc lập**. **Memento** copy để **cất đi** và **khôi phục** object cũ.

</details>

<details class="pair">
<summary>Memento vs Command (cho Undo)</summary>

**Memento** lưu **trạng thái**: luôn đúng, tốn bộ nhớ. **Command** lưu **thao tác**: nhẹ, nhưng `Undo()` phải viết đúng. Thực tế hay **kết hợp**: command chụp memento nhỏ của phần bị ảnh hưởng.

</details>

<details class="pair">
<summary>Builder vs Abstract Factory vs Factory Method</summary>

| | Builder | Abstract Factory | Factory Method |
|---|---|---|---|
| **Trọng tâm** | **Cách dựng** từng bước | **Họ** sản phẩm nhất quán | **Loại** sản phẩm do lớp con chọn |
| **Trả về** | Một object phức tạp, **sau nhiều bước** | Mỗi method trả một sản phẩm **ngay** | Một sản phẩm **ngay** |

</details>

<details class="pair">
<summary>Iterator vs Visitor</summary>

**Iterator** **đi qua** các phần tử ("tiếp theo là gì?"). **Visitor** **làm việc** tại mỗi phần tử theo kiểu của nó ("với loại X thì làm gì?"). Hay dùng cùng nhau.

</details>

<details class="pair">
<summary>Interpreter vs Composite</summary>

Interpreter **là** Composite áp dụng cho **ngữ pháp**: terminal là lá, non-terminal là nhánh, `Interpret()` là thao tác đệ quy, cộng thêm Context.

</details>

<details class="pair">
<summary>Facade vs Mediator vs Singleton</summary>

Ba thứ này hay bị gộp thành một class "Manager" khổng lồ:

- **Facade**: **đơn giản hóa** cách gọi vào hệ thống con. Hệ thống con **không biết** facade.
- **Mediator**: **điều phối** các thành phần **ngang hàng**. Các thành phần **biết** mediator và gửi sự kiện cho nó.
- **Singleton**: **cách truy cập** (một instance toàn cục). Nó không phải mục đích thiết kế.

Một `GameManager` có thể **vừa** là facade **vừa** là singleton, nhưng nên ý thức rõ mình đang dùng vai trò nào.

</details>


## 4. Những pattern hay đi cùng nhau trong game Unity

```mermaid
flowchart TB
    subgraph Input
        CMD[Command] --> COR[Chain of Responsibility<br/>input layers]
    end
    subgraph Character
        ST[State] --> STR[Strategy]
        ST --> OBS[Observer]
    end
    subgraph Combat
        FAC[Factory] --> POOL[Object Pool]
        POOL --> FLY[Flyweight SO]
        DEC[Decorator] --> COR2[Chain<br/>damage pipeline]
    end
    subgraph UI
        MED[Mediator] --> OBS2[Observer]
        FAC2[Facade] --> PROXY[Proxy / Addressables]
    end
    subgraph Data
        BUI[Builder] --> PROTO[Prototype]
        MEM[Memento] --> CMD2[Command undo]
        INT[Interpreter] --> VIS[Visitor] --> COMP[Composite]
    end
    Input --> Character --> Combat
    Combat --> UI
```

| Bộ đôi / bộ ba | Vì sao hợp nhau |
|---|---|
| **State + Strategy + Observer** | State quyết định hành vi theo trạng thái, Strategy cho chi tiết thuật toán, Observer báo cho UI/audio |
| **Factory + Object Pool + Flyweight** | Factory quyết định tạo gì, Pool tái sử dụng, Flyweight chia sẻ dữ liệu cấu hình |
| **Command + Memento** | Undo/redo: command biết "đã làm gì", memento biết "quay về thế nào" |
| **Composite + Visitor + Iterator** | Cây dữ liệu, thao tác tách rời, cách duyệt tách rời |
| **Interpreter + Composite + Visitor** | Ngôn ngữ nhỏ: cây cú pháp, nhiều thao tác trên cây |
| **Mediator + Observer** | Mediator nghe event của các thành phần rồi điều phối |
| **Facade + Proxy + Singleton** | Cửa ngõ đơn giản, kiểm soát tài nguyên nặng, truy cập toàn cục |
| **Decorator + Chain** | Bổ sung hành vi cho vũ khí; xử lý sát thương theo từng lớp ở phía nhận |

## 5. Lời khuyên cuối từ một senior

1. **Đừng bắt đầu bằng pattern.** Viết code đơn giản nhất chạy được. Pattern là **phản ứng với nỗi đau thật**: lần thứ hai, thứ ba phải sửa cùng một chỗ.
2. **Chỉ có 1–2 trường hợp thì gần như luôn không cần pattern** (YAGNI). Nhưng viết sao cho **dễ refactor** khi trường hợp thứ ba xuất hiện.
3. **Unity đã cài sẵn nhiều pattern:** component (Strategy/Bridge), prefab (Prototype), ScriptableObject (Flyweight/Strategy), `UnityEvent`/C# event (Observer), `ObjectPool<T>` (Object Pool), Coroutine (Iterator), Addressables (Proxy), Animator (State).
4. **Gọi đúng tên giúp giao tiếp.** Nói "cái này là Decorator" thì cả team hiểu cấu trúc, cách mở rộng và giới hạn của nó.
5. **Luôn hỏi 5 câu:** Why, What, How, When, Trade-off. Chưa trả lời được Trade-off là chưa thật sự hiểu pattern đó.

Ôn lại từ [Cách học Design Pattern](cach-hoc.html) hoặc [bài 01: Strategy](strategy.html).
