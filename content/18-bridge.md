---
title: Bridge
slug: bridge
kind: pattern
order: 18
stage: Chặng 5 — Bộ GoF còn lại
category: Structural
difficulty: 4
frequency: Thấp–Trung bình
tagline: Tách một khái niệm lớn thành hai hệ phân cấp độc lập (abstraction và implementation) để mỗi bên phát triển riêng.
unity: Vũ khí × hiệu ứng bắn, UI × nền tảng input, điều khiển nhân vật × nguồn input (người/AI/replay)
---

# Bridge Pattern

> **Intent:** **Tách abstraction khỏi implementation** để cả hai có thể **thay đổi độc lập**. Thay vì một cây kế thừa phình theo cấp số nhân, ta có **hai cây nhỏ** nối với nhau bằng **composition** (cây cầu).

<div class="key-box">

**Một câu để nhớ:** *"Khi bạn thấy tên class kiểu `MobileXboxFireTurret`, tức là đang có 2–3 chiều thay đổi bị nhét vào một cây kế thừa. Hãy chặt nó thành nhiều cây và nối chúng bằng một field."*

**Ẩn dụ đời thường:** Điều khiển từ xa (abstraction) và TV (implementation). Có điều khiển cơ bản, điều khiển cao cấp (thêm nút mute, thêm giọng nói). Có TV Sony, TV LG, máy chiếu. Bạn không cần sản xuất "điều khiển cao cấp dành riêng cho LG". Điều khiển nào cũng nói chuyện với TV qua một **giao thức chung** (cây cầu).

</div>

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

Game tower defense có **tháp phòng thủ**. Ban đầu có 2 loại tháp theo **cách nhắm**: `SingleTargetTower` và `AreaTower`. Rồi designer thêm **kiểu sát thương**: Lửa, Băng, Điện.

Cách tự nhiên nhất là kế thừa:

```mermaid
classDiagram
    Tower <|-- SingleTargetTower
    Tower <|-- AreaTower
    SingleTargetTower <|-- FireSingleTower
    SingleTargetTower <|-- IceSingleTower
    SingleTargetTower <|-- ElectricSingleTower
    AreaTower <|-- FireAreaTower
    AreaTower <|-- IceAreaTower
    AreaTower <|-- ElectricAreaTower
```

6 class. Thêm một cách nhắm (`ChainTower`, bắn lan) cần thêm 3 class. Thêm một nguyên tố (`Poison`) cần thêm 3 class nữa. **N cách nhắm × M nguyên tố = N×M class.** Và code "gây sát thương lửa" bị **copy** trong `FireSingleTower`, `FireAreaTower`, `FireChainTower`.

```csharp
public class FireAreaTower : AreaTower
{
    protected override void HitTarget(Enemy e)
    {
        e.TakeDamage(damage);
        e.ApplyBurn(3f, 5);                 // copy y hệt trong FireSingleTower, FireChainTower...
        VfxPool.Spawn("fire_hit", e.transform.position);
    }
}
```

**Code thông thường gãy ở đâu?**

| Vấn đề | Hậu quả thực tế |
|---|---|
| **Bùng nổ số class** (N×M) | 4 cách nhắm × 5 nguyên tố = 20 class, phần lớn chỉ khác nhau vài dòng |
| **Trùng lặp code** | Sửa hiệu ứng Burn phải sửa ở N chỗ, dễ sót |
| **Hai chiều thay đổi bị khóa vào nhau** | Người làm "cách nhắm" và người làm "nguyên tố" đụng cùng file |
| **Không đổi được lúc runtime** | Muốn "nâng cấp tháp từ Lửa sang Điện" thì phải hủy object, tạo class khác |

> [!NOTE]
> Mùi code cần nhận ra: tên class là **tích Đề-các của nhiều tính từ** (`FireAreaTower`, `IceSingleTower`…), và cây kế thừa có **hai lý do thay đổi độc lập** ở hai tầng.

### 2. Solution & Intent: ý tưởng giải quyết

Tách thành **hai hệ phân cấp**:

- **Abstraction** (phần "cao", điều khiển): *tháp nhắm thế nào*: `SingleTargetTower`, `AreaTower`, `ChainTower`.
- **Implementation** (phần "thấp", làm việc cụ thể): *trúng đích thì gây hiệu ứng gì*: `FireElement`, `IceElement`, `ElectricElement`.

Abstraction **giữ một tham chiếu** tới implementation (đó là "cây cầu") và **ủy quyền** phần việc cụ thể cho nó.

```mermaid
classDiagram
    class Tower {
        <<abstract>>
        #IElement element
        +SetElement(IElement)
        #Fire()*
    }
    class IElement {
        <<interface>>
        +OnHit(Enemy, float dmg)
    }
    Tower o--> IElement : bridge
    Tower <|-- SingleTargetTower
    Tower <|-- AreaTower
    Tower <|-- ChainTower
    IElement <|.. FireElement
    IElement <|.. IceElement
    IElement <|.. ElectricElement
```

**N + M class thay vì N × M.** Thêm `ChainTower` thì chỉ thêm 1 class, và nó tự dùng được với mọi nguyên tố. Thêm `PoisonElement` cũng chỉ 1 class, dùng được với mọi tháp.

> [!IMPORTANT]
> **"Implementation" trong Bridge không có nghĩa là "class implement interface".** Nó là thuật ngữ của GoF cho **tầng thấp hơn mà abstraction dựa vào**: nền tảng, driver, renderer, phần việc cụ thể. Đừng để từ ngữ đánh lừa.

### 3. Applicability: khi nào nên và không nên dùng

**✅ Nên dùng khi:**

- Có **hai (hoặc nhiều) chiều thay đổi độc lập** và đang hoặc sắp bị bùng nổ class.
- Muốn **đổi implementation lúc runtime** (đổi nguyên tố của tháp, đổi renderer, đổi nguồn input).
- Muốn **chia việc**: team A làm abstraction, team B làm implementation, chỉ thống nhất interface ở giữa.
- Làm **đa nền tảng**: logic game (abstraction) độc lập với API của nền tảng (implementation).

**❌ Không nên dùng khi:**

- Chỉ có **một chiều** thay đổi: dùng Strategy hoặc kế thừa đơn giản là đủ.
- Hai chiều **không thật sự độc lập** (VD: chỉ có tháp Lửa mới bắn lan). Khi đó có ràng buộc giữa hai cây, Bridge sẽ cho phép những tổ hợp không hợp lệ.
- Số tổ hợp nhỏ và cố định (2×2 mà không bao giờ tăng).

> [!TIP]
> **"Chỉ có 2 loại tháp × 2 nguyên tố thì có cần Bridge không?"** 4 class là chấp nhận được. Nhưng hãy hỏi: *designer có định thêm không?* Trong game, câu trả lời gần như luôn là "có". Dấu hiệu nên tách là **lần đầu bạn phải copy code** giữa hai class anh em (FireSingle và FireArea có cùng đoạn Burn).

---

## Giai đoạn 2 — How

### 4. Structure: cấu trúc tổng quát

```mermaid
classDiagram
    class Abstraction {
        #IImplementation impl
        +Operation()
    }
    class RefinedAbstraction {
        +Operation()
        +ExtraOperation()
    }
    class IImplementation {
        <<interface>>
        +OperationImpl()
    }
    class ConcreteImplA
    class ConcreteImplB
    class Client
    Client --> Abstraction
    Abstraction <|-- RefinedAbstraction
    Abstraction o--> IImplementation : bridge
    IImplementation <|.. ConcreteImplA
    IImplementation <|.. ConcreteImplB
    note for Abstraction "Operation() {\n  ... impl.OperationImpl(); ...\n}"
```

| Vai trò | Trách nhiệm | Trong ví dụ |
|---|---|---|
| **Abstraction** | Logic điều khiển cấp cao, giữ tham chiếu tới implementation | `Tower` |
| **Refined Abstraction** | Biến thể của abstraction | `SingleTargetTower`, `AreaTower`, `ChainTower` |
| **Implementation** (interface) | Các thao tác **nguyên thủy** mà abstraction cần | `IElement.OnHit` |
| **Concrete Implementation** | Cài đặt cụ thể | `FireElement`, `IceElement` |
| **Client** | Ghép abstraction với implementation | `TowerBuilder`, Inspector |

Nguyên tắc thiết kế interface Implementation: nó nên chứa **thao tác nguyên thủy**, còn abstraction **ghép** chúng thành hành vi cấp cao. Như vậy abstraction có thể làm những việc phức tạp mà implementation không cần biết.

### 5. Implementation: triển khai trong Unity

#### Implementation side: nguyên tố

```csharp
public interface IElement
{
    Color TrailColor { get; }
    void OnHit(Enemy target, float baseDamage);
}

[System.Serializable]
public class FireElement : IElement
{
    [SerializeField] private float burnDuration = 3f;
    [SerializeField] private float burnDps = 5f;
    public Color TrailColor => new Color(1f, .45f, .1f);
    public void OnHit(Enemy t, float dmg)
    {
        t.TakeDamage(dmg);
        t.Status.Apply(new Burn(burnDuration, burnDps));
        VfxPool.Spawn("fire_hit", t.transform.position);
    }
}

[System.Serializable]
public class IceElement : IElement
{
    [SerializeField, Range(0, 1)] private float slow = .4f;
    public Color TrailColor => Color.cyan;
    public void OnHit(Enemy t, float dmg)
    {
        t.TakeDamage(dmg * .8f);
        t.Status.Apply(new Slow(2f, slow));
        VfxPool.Spawn("ice_hit", t.transform.position);
    }
}

[System.Serializable]
public class ElectricElement : IElement
{
    public Color TrailColor => Color.yellow;
    public void OnHit(Enemy t, float dmg)
    {
        t.TakeDamage(dmg * (t.Status.Has<Wet>() ? 2f : 1f));    // kết hợp trạng thái
        VfxPool.Spawn("zap_hit", t.transform.position);
    }
}
```

#### Abstraction side: tháp

```csharp
public abstract class Tower : MonoBehaviour
{
    [SerializeField] protected float range = 6f, damage = 10f, fireRate = 1f;
    [SerializeReference, SubclassSelector] protected IElement element = new FireElement();   // ← cây cầu
    private float _cooldown;

    public void SetElement(IElement e) => element = e;          // đổi lúc runtime (nâng cấp)

    void Update()
    {
        if ((_cooldown -= Time.deltaTime) > 0) return;
        if (Fire()) _cooldown = 1f / fireRate;
    }

    /// Mỗi loại tháp tự quyết NHẮM như thế nào; trúng thì giao cho element.
    protected abstract bool Fire();

    protected void Hit(Enemy e, float dmgMultiplier = 1f) => element.OnHit(e, damage * dmgMultiplier);
}

public class SingleTargetTower : Tower
{
    protected override bool Fire()
    {
        var target = EnemyQuery.Nearest(transform.position, range);
        if (target == null) return false;
        Hit(target);
        return true;
    }
}

public class AreaTower : Tower
{
    [SerializeField] private float radius = 2.5f;
    private readonly List<Enemy> _buffer = new();
    protected override bool Fire()
    {
        var center = EnemyQuery.Nearest(transform.position, range);
        if (center == null) return false;
        EnemyQuery.InRadius(center.transform.position, radius, _buffer);
        foreach (var e in _buffer) Hit(e, .6f);              // AOE giảm sát thương mỗi mục tiêu
        return true;
    }
}

public class ChainTower : Tower
{
    [SerializeField] private int jumps = 4;
    protected override bool Fire()
    {
        var current = EnemyQuery.Nearest(transform.position, range);
        if (current == null) return false;
        var hit = new HashSet<Enemy>();
        for (int i = 0; i < jumps && current != null; i++)
        {
            Hit(current, Mathf.Pow(.75f, i));               // mỗi bước nhảy giảm 25%
            hit.Add(current);
            current = EnemyQuery.Nearest(current.transform.position, 3f, exclude: hit);
        }
        return true;
    }
}
```

> [!NOTE]
> `[SerializeReference]` cho phép Inspector lưu field kiểu interface với giá trị là class `[Serializable]` bất kỳ. Unity **không có sẵn** dropdown chọn class con. `SubclassSelector` ở trên là attribute từ thư viện mã nguồn mở phổ biến (hoặc bạn tự viết PropertyDrawer). Không có nó thì vẫn chạy, chỉ là gán bằng code. Ngoài ra có thể làm implementation là **ScriptableObject** (`ElementSO`) để designer kéo thả.

Ghép tổ hợp:

```csharp
// Nâng cấp tháp đang có từ Lửa sang Điện: không hủy object, không đổi class.
selectedTower.SetElement(new ElectricElement());
```

### 6. Refactoring: từ N×M class sang Bridge

**Bước 1: nhận diện hai chiều.** Liệt kê tên class: `{Fire, Ice, Electric} × {Single, Area}`. Chiều 1 là *cách nhắm* (thuật toán chọn mục tiêu). Chiều 2 là *hiệu ứng khi trúng*.

**Bước 2: chọn chiều nào là abstraction.** Chiều **điều khiển luồng** (quyết định khi nào gọi cái gì) là abstraction. Ở đây tháp quyết định khi nào bắn, bắn ai, rồi *mới* gọi hiệu ứng. Vậy tháp là abstraction, nguyên tố là implementation.

**Bước 3: trích interface cho implementation** từ đoạn code bị trùng (`HitTarget` trong các class Fire*). Ra `IElement.OnHit`.

**Bước 4: chuyển code trùng vào các Concrete Implementation** (`FireElement`…), mỗi nguyên tố đúng **một** chỗ.

**Bước 5: tháp giữ field `IElement`** và gọi `element.OnHit(...)`. Xóa các class tổ hợp.

<div class="ba">
<div class="before">
<div class="ba-title">Before: 6 class, code Burn ở 2–3 chỗ</div>

```csharp
class FireSingleTower : SingleTargetTower
{ void HitTarget(Enemy e) { e.TakeDamage(d);
    e.ApplyBurn(3,5); } }
class FireAreaTower : AreaTower
{ void HitTarget(Enemy e) { e.TakeDamage(d);
    e.ApplyBurn(3,5); } }   // copy
class IceSingleTower ... class IceAreaTower ...
class ElectricSingleTower ... ElectricAreaTower ...
// Thêm Chain → +3 class. Thêm Poison → +3 class.
```

</div>
<div class="after">
<div class="ba-title">After: 3 + 3 class, mọi tổ hợp đều có</div>

```csharp
abstract class Tower { IElement element; ... }
class SingleTargetTower : Tower { ... }
class AreaTower : Tower { ... }
class ChainTower : Tower { ... }

class FireElement : IElement { ... }   // Burn: 1 chỗ
class IceElement : IElement { ... }
class ElectricElement : IElement { ... }
// Thêm Poison → +1 class, chạy với mọi tháp.
```

</div>
</div>

> **Vì sao cần interface `IElement`?** Để tháp **không phụ thuộc** vào nguyên tố cụ thể nào. Đó là điều kiện để hai cây phát triển độc lập: thêm nguyên tố không phải mở file tháp và ngược lại.

> **Vì sao tách thành hai cây thay vì một cây sâu hơn?** Kế thừa chỉ cho phép **một** trục phân loại. Khi có hai trục độc lập, kế thừa buộc bạn chọn một trục làm cha rồi **lặp lại** trục kia ở mọi nhánh. Composition cho phép **mỗi trục có cây riêng**, và tổ hợp được tạo **lúc chạy** thay vì lúc viết code.

### 7. Examples: ví dụ minh họa

#### Ví dụ cơ bản: Shape × Renderer (ví dụ kinh điển)

```csharp
public interface IRenderer { void DrawCircle(Vector2 c, float r); void DrawRect(Rect r); }
public class GizmoRenderer : IRenderer { /* Gizmos.DrawWireSphere ... */ public void DrawCircle(Vector2 c, float r) { } public void DrawRect(Rect r) { } }
public class LineRenderer2D : IRenderer { /* LineRenderer ... */ public void DrawCircle(Vector2 c, float r) { } public void DrawRect(Rect r) { } }

public abstract class Shape { protected IRenderer r; protected Shape(IRenderer r) => this.r = r; public abstract void Draw(); }
public class Circle : Shape { Vector2 c; float rad; public Circle(IRenderer r, Vector2 c, float rad) : base(r) { this.c = c; this.rad = rad; } public override void Draw() => r.DrawCircle(c, rad); }
// Thêm Shape mới hoặc Renderer mới đều chỉ cần 1 class.
```

#### Ví dụ thực tế 1: Character controller × nguồn điều khiển

Abstraction: `CharacterMotor` (Humanoid, Vehicle, Flyer), những thứ biết *di chuyển* thế nào.
Implementation: `IControlSource` (PlayerInput, AIBrain, ReplayPlayback, NetworkInput), những thứ quyết định *muốn đi đâu*.

```csharp
public interface IControlSource { Vector2 Move { get; } bool JumpPressed { get; } }
public abstract class CharacterMotor : MonoBehaviour
{
    [SerializeReference] protected IControlSource control;
    public void Possess(IControlSource src) => control = src;    // người chơi nhập vai vào quái, replay, AI takeover khi mất kết nối
}
```

Một Vehicle có thể do người lái, do AI lái hoặc phát lại từ replay, mà không cần class `AIVehicle`, `ReplayVehicle`.

#### Ví dụ thực tế 2: UI thông báo × kênh hiển thị

`Notification` (Reward, Warning, FriendRequest) × `INotifyChannel` (Toast trong game, Push notification của OS, Popup modal). Thêm kênh "hiển thị trên Steam overlay" không động tới các loại thông báo.

#### Bridge có sẵn trong Unity

- **Scriptable Render Pipeline**: code game (abstraction) gọi `Graphics`/`CommandBuffer`, còn **graphics API** (DirectX, Vulkan, Metal, OpenGL) là implementation do engine chọn theo nền tảng.
- **Input System**: `InputAction` (abstraction "Jump") tách khỏi **binding/device** (bàn phím, gamepad, touch).

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **N + M thay vì N × M** class | **Khó nhận ra** cần dùng lúc đầu; thường áp dụng khi refactor |
| Hai chiều **phát triển độc lập** (Open/Closed ở cả hai phía) | Thêm tầng gián tiếp; đọc code phải nhảy qua lại |
| **Đổi implementation lúc runtime** | Thiết kế interface Implementation **đúng** là khó: quá hẹp thì abstraction mới không làm được, quá rộng thì implementation khổ |
| Ẩn chi tiết nền tảng khỏi client | Cho phép cả **tổ hợp không hợp lệ** nếu hai chiều có ràng buộc |
| Chia việc theo team dễ | Over-engineering nếu chỉ có một chiều |

### 9. Common Mistakes: lỗi thường gặp

**❌ 1. Dùng Bridge khi chỉ có một chiều thay đổi.** Một `Tower` với `IElement` mà **chỉ có một loại tháp** thì đó là **Strategy**, gọi là Bridge chỉ gây rối. ✅ Bridge cần **cả hai phía đều có hệ phân cấp**.

**❌ 2. Implementation interface "biết" về abstraction.** `IElement.OnHit(AreaTower tower, ...)` khiến hai cây lại dính nhau. ✅ Implementation chỉ nhận dữ liệu nguyên thủy nó cần.

**❌ 3. Chọn sai chiều làm abstraction.** Nếu để nguyên tố điều khiển việc chọn mục tiêu, mọi nguyên tố phải copy logic nhắm. ✅ Chiều **điều phối luồng** là abstraction.

**❌ 4. Bỏ qua ràng buộc giữa hai chiều.** "Tháp Băng không được bắn lan" mà Bridge vẫn cho ghép. ✅ Kiểm tra ở nơi ghép (factory hoặc validator), hoặc cân nhắc hai chiều có thật sự độc lập không.

**❌ 5. Đặt tên gây nhầm.** Gọi `ElementImplementation` khiến người mới tưởng là "class implement interface". ✅ Đặt tên theo miền: `IElement`, `IRenderer`, `IControlSource`.

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Bridge thể hiện nó thế nào |
|---|---|
| **Composition over Inheritance** | Thay một trục kế thừa bằng một field. Đây là bài học trung tâm của Bridge |
| **Single Responsibility (S)** | Tháp lo nhắm, nguyên tố lo hiệu ứng |
| **Open/Closed (O)** | Mở rộng cả hai phía độc lập |
| **Dependency Inversion (D)** | Abstraction phụ thuộc interface Implementation, không phụ thuộc class cụ thể |
| **DRY** | Mỗi hiệu ứng chỉ viết một lần |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

**a) Implementation chọn lúc compile hoặc lúc khởi động** (đa nền tảng): `#if UNITY_ANDROID` chọn `AndroidHaptics : IHaptics`, gắn một lần rồi không đổi.

**b) Implementation đổi lúc runtime:** nâng cấp tháp, possess nhân vật.

**c) Nhiều cầu (hơn hai chiều):** `Tower` giữ cả `IElement` lẫn `ITargetingPriority` (gần nhất, máu thấp nhất, mạnh nhất). Khi đó tháp là abstraction với hai implementation độc lập, gần với **"component-based"** của Unity.

**d) Implementation dạng ScriptableObject:** `ElementSO` làm implementation. Designer tạo asset "Fire Lv3" với số liệu riêng, nhiều tháp dùng chung (cũng là Flyweight).

**e) Pimpl idiom (C++):** abstraction công khai giữ con trỏ tới implementation ẩn để giữ ổn định ABI. Đây là Bridge trong vai trò ẩn chi tiết.

### 12. Related Patterns: phân biệt theo Intent

#### Bridge vs Strategy (so sánh chi tiết)

Cấu trúc **gần như giống hệt**: một class giữ interface và ủy quyền. Khác biệt nằm ở **Intent và quy mô**:

| Tiêu chí | Bridge | Strategy |
|---|---|---|
| **Intent** | Tách **hai hệ phân cấp** để tránh bùng nổ tổ hợp | Đóng gói **thuật toán hoán đổi được** |
| **Phía "context"** | **Cũng là một hệ phân cấp** (Single/Area/Chain) | Thường là **một class** |
| **Thời điểm thiết kế** | Thường **lên kế hoạch từ đầu** (kiến trúc, nền tảng) | Thường thêm vào khi cần biến thể thuật toán |
| **Quy mô** | Cấp kiến trúc: renderer, platform, input | Cấp hành vi: cách tính sát thương, AI chọn mục tiêu |

> Nói đơn giản: **Bridge là "Strategy ở cả hai đầu"**. Nếu bạn có Strategy và class context bắt đầu có nhiều class con, bạn đang có Bridge.

#### Bridge vs Adapter

| | Bridge | Adapter |
|---|---|---|
| **Khi nào** | **Thiết kế trước** để hai phía phát triển độc lập | **Vá sau** để hai thứ có sẵn không tương thích làm việc được với nhau |
| **Interface** | Do bạn thiết kế cho cả hai phía | Interface đích đã có, adaptee đã có |

#### Bridge vs Abstract Factory

Abstract Factory thường dùng để **tạo và ghép** đúng implementation cho abstraction (VD: `PlatformFactory` trả về đúng `IHaptics`, `IStorage` cho nền tảng hiện tại).

#### Bridge vs State

State cũng giữ một interface và đổi lúc runtime, nhưng **chính State tự quyết định chuyển sang state khác**. Implementation của Bridge **không** biết và không thay đổi abstraction.

### 13. Pattern Combination: kết hợp với pattern khác

- **Bridge + Abstract Factory:** factory tạo bộ implementation phù hợp nền tảng.
- **Bridge + Builder:** builder ghép tháp: chọn loại nhắm, nguyên tố, ưu tiên mục tiêu.
- **Bridge + Decorator:** bọc implementation: `CritChance(FireElement)` thêm chí mạng cho bất kỳ nguyên tố nào.
- **Bridge + Flyweight:** implementation dạng SO được nhiều abstraction dùng chung.
- **Bridge + Composite:** `ComboElement : IElement` chứa nhiều element (Lửa + Điện), vẫn là một `IElement`.

```mermaid
flowchart LR
    subgraph Abstraction["Cây 1: Cách nhắm"]
        S[SingleTargetTower]
        A[AreaTower]
        C[ChainTower]
    end
    subgraph Impl["Cây 2: Hiệu ứng"]
        F[FireElement]
        I[IceElement]
        CB["ComboElement<br/>(Composite)"]
        CR["CritChance<br/>(Decorator)"]
    end
    S & A & C -- "IElement (bridge)" --> Impl
    CB --> F & I
    CR --> F
```

---

## Bài tập thực hành

**Bài 1: tự triển khai.** Thiết kế hệ thống **thông báo**: 3 loại (`RewardNotice`, `WarningNotice`, `SocialNotice`) × 3 kênh (`ToastChannel`, `PopupChannel`, `LogChannel`). Mỗi loại có cách định dạng nội dung riêng (abstraction), mỗi kênh có cách hiển thị riêng (implementation). Không nhìn code mẫu.

<details>
<summary>Xem gợi ý</summary>

`INotifyChannel { void Show(string title, string body, Sprite icon, Priority p); }`: chỉ nhận dữ liệu nguyên thủy. Loại thông báo lo việc *tạo* title, body, icon và chọn priority.

</details>

**Bài 2: refactor.** Cho các class `KeyboardPlayerController`, `GamepadPlayerController`, `KeyboardVehicleController`, `GamepadVehicleController`, `TouchPlayerController`, `TouchVehicleController`. Refactor bằng Bridge.

**Bài 3: kiểm tra khả năng mở rộng.** Ở hệ tháp của mục 5, thêm: (a) `PoisonElement` cộng dồn độc; (b) `BeamTower` bắn tia liên tục (gọi `Hit` mỗi frame với damage × deltaTime). Bạn sửa bao nhiêu file có sẵn? Có vấn đề gì với `FireElement` khi bị gọi mỗi frame (spawn VFX mỗi frame)? Sửa interface thế nào?

<details>
<summary>Xem gợi ý</summary>

Đây là lúc interface Implementation lộ ra là **quá hẹp**. Có thể tách `OnHit` thành `ApplyDamage` + `ApplyEffect` + `PlayHitVfx`, để abstraction (`BeamTower`) quyết định gọi VFX bao lâu một lần. Thiết kế interface Bridge là việc lặp đi lặp lại.

</details>

**Bài 4: giải bằng cách khác.** Giải hệ tháp bằng **Decorator** (`new FireDecorator(new AreaTower())`) hoặc bằng **component** (gắn `FireEffect` MonoBehaviour cạnh `AreaTower`). So sánh với Bridge: cách nào cho phép 2 nguyên tố cùng lúc? Cách nào dễ cho designer? Cách nào kiểm soát thứ tự tốt nhất?

**Bài 5: tìm trong dự án của bạn.** Tìm cây kế thừa có tên class ghép từ hai tính từ trở lên, hoặc chỗ bạn từng copy một đoạn code giữa hai class "anh em". Đó là ứng viên cho Bridge.

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Vì khi có hai chiều thay đổi độc lập, kế thừa gây bùng nổ N×M class và trùng lặp code |
| **What** | Tách thành hai hệ phân cấp (abstraction và implementation) nối bằng composition |
| **How** | Abstraction giữ field kiểu interface Implementation và ủy quyền thao tác nguyên thủy cho nó; mỗi bên có cây con riêng |
| **When** | Có ≥ 2 chiều độc lập đang hoặc sắp bùng nổ; cần đổi implementation lúc runtime; đa nền tảng. **Không** dùng khi chỉ một chiều (dùng Strategy) |
| **Trade-off** | Được: N+M class, mở rộng độc lập, đổi lúc runtime. Mất: khó thiết kế interface đúng, thêm gián tiếp, có thể cho phép tổ hợp không hợp lệ |
