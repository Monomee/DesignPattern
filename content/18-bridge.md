---
title: Bridge
slug: bridge
kind: pattern
order: 18
stage: Chặng 5 — Bộ GoF còn lại
category: Structural
difficulty: 4
frequency: Thấp–Trung bình
hook: Tách hai chiều thay đổi độc lập
tagline: Tách một khái niệm lớn thành hai hệ phân cấp độc lập (abstraction và implementation) để mỗi bên phát triển riêng.
unity: Vũ khí × hiệu ứng bắn, UI × nền tảng input, điều khiển nhân vật × nguồn input (người/AI/replay)
---

# Bridge Pattern

<div class="key-box">

**Thấy tên class kiểu `MobileXboxFireTurret`?** Đó là 2–3 chiều thay đổi bị nhét vào một cây kế thừa. Hãy chặt thành nhiều cây và nối chúng bằng **một field**.

**Ví dụ đời thường:** điều khiển từ xa và TV. Không ai sản xuất "điều khiển cao cấp dành riêng cho LG". Điều khiển nào cũng nói chuyện với TV nào qua một **giao thức chung**.

</div>

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

Tower defense có tháp theo **cách nhắm**: `SingleTargetTower`, `AreaTower`. Rồi thêm **kiểu sát thương**: Lửa, Băng, Điện. Dùng kế thừa:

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

**N cách nhắm × M nguyên tố = N×M class.** Thêm `ChainTower` là 3 class nữa, thêm `Poison` lại 3 class nữa, và code "sát thương lửa" bị **copy** ở mọi nhánh:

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

**Gãy ở đâu?**

| Vấn đề | Hậu quả |
|---|---|
| **Bùng nổ số class** | 4 cách nhắm × 5 nguyên tố = 20 class, chỉ khác nhau vài dòng |
| **Trùng lặp code** | Sửa Burn ở N chỗ, dễ sót |
| **Hai chiều khóa vào nhau** | Người làm "cách nhắm" và "nguyên tố" đụng cùng file |
| **Không đổi được lúc runtime** | Nâng tháp Lửa lên Điện phải hủy object, tạo class khác |

> [!NOTE]
> Mùi code: tên class **ghép từ nhiều tính từ** (`FireAreaTower`, `IceSingleTower`), cây kế thừa có **hai lý do thay đổi độc lập**.

### 2. Solution & Intent: ý tưởng giải quyết

Tách thành **hai cây**:

- **Abstraction** (điều khiển): tháp *nhắm* thế nào
- **Implementation** (việc cụ thể): *trúng đích* thì gây hiệu ứng gì

Tháp **giữ một field** trỏ tới hiệu ứng (đó là "cây cầu") và **ủy quyền** cho nó.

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

**N + M class thay vì N × M.** `ChainTower` hay `PoisonElement` đều chỉ thêm 1 class, và dùng được với mọi bên kia.

> [!IMPORTANT]
> **"Implementation" ở đây không phải là "class implement interface".** GoF dùng từ này cho **tầng thấp hơn mà abstraction dựa vào**: nền tảng, driver, renderer, phần việc cụ thể.

### 3. Applicability: khi nào nên và không nên dùng

<div class="cols">
<div>

**✅ Nên dùng**

- **Hai chiều thay đổi độc lập**, sắp bùng nổ class
- **Đổi implementation lúc runtime**: nguyên tố, renderer, nguồn input
- **Chia việc** hai team, chỉ thống nhất interface ở giữa
- **Đa nền tảng**: logic game tách khỏi API nền tảng

</div>
<div>

**❌ Không nên**

- Chỉ **một chiều** thay đổi: Strategy hoặc kế thừa đơn giản
- Hai chiều **ràng buộc nhau** (chỉ tháp Lửa mới bắn lan): Bridge sẽ cho ghép cả tổ hợp sai
- Tổ hợp nhỏ, cố định (2×2, không tăng)

</div>
</div>

> [!TIP]
> 2 tháp × 2 nguyên tố là 4 class, chấp nhận được. Nhưng trong game thì gần như luôn thêm. Dấu hiệu nên tách: **lần đầu bạn phải copy code** giữa hai class anh em.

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
| **Abstraction** | Điều khiển cấp cao, giữ tham chiếu implementation | `Tower` |
| **Refined Abstraction** | Biến thể của abstraction | `SingleTargetTower`, `AreaTower`, `ChainTower` |
| **Implementation** | Thao tác **nguyên thủy** mà abstraction cần | `IElement.OnHit` |
| **Concrete Implementation** | Cài đặt cụ thể | `FireElement`, `IceElement` |
| **Client** | Ghép hai bên | Inspector, màn hình nâng cấp |

**Nguyên tắc:** implementation chỉ có **thao tác nguyên thủy**, abstraction **ghép** chúng thành hành vi cấp cao.

### 5. Implementation: triển khai trong Unity

#### Cây 1: nguyên tố (implementation)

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

#### Cây 2: tháp (abstraction)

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
> `[SerializeReference]` lưu được field kiểu interface, nhưng Unity **không có sẵn** dropdown chọn class con. `SubclassSelector` là attribute từ thư viện mã nguồn mở (hoặc tự viết PropertyDrawer). Cũng có thể dùng **ScriptableObject** (`ElementSO`) để kéo thả.

Đổi tổ hợp lúc runtime:

```csharp
// Nâng cấp tháp đang có từ Lửa sang Điện: không hủy object, không đổi class.
selectedTower.SetElement(new ElectricElement());
```

### 6. Refactoring: từ N×M class sang Bridge

**Bước 1: nhận diện hai chiều** từ tên class: `{Fire, Ice, Electric} × {Single, Area}`.

**Bước 2: chọn abstraction.** Là chiều **điều khiển luồng**. Tháp quyết định khi nào bắn, bắn ai, rồi mới gọi hiệu ứng, nên tháp là abstraction.

**Bước 3: trích interface** từ đoạn code bị trùng (`HitTarget`), ra `IElement.OnHit`.

**Bước 4: dồn code trùng** vào `FireElement`…, mỗi nguyên tố đúng **một** chỗ.

**Bước 5: tháp giữ field `IElement`**, xóa các class tổ hợp.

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

<details>
<summary>Vì sao cần interface và hai cây riêng?</summary>

- **Interface `IElement`:** tháp không phụ thuộc nguyên tố cụ thể nào. Thêm nguyên tố không phải mở file tháp, và ngược lại.
- **Hai cây:** kế thừa chỉ có **một** trục phân loại, trục kia phải lặp ở mọi nhánh. Composition cho **mỗi trục một cây**, ghép **lúc chạy**.

</details>

### 7. Examples: ví dụ minh họa

#### Ví dụ cơ bản: Shape × Renderer (kinh điển)

```csharp
public interface IRenderer { void DrawCircle(Vector2 c, float r); void DrawRect(Rect r); }
public class GizmoRenderer : IRenderer { /* Gizmos.DrawWireSphere ... */ public void DrawCircle(Vector2 c, float r) { } public void DrawRect(Rect r) { } }
public class LineRenderer2D : IRenderer { /* LineRenderer ... */ public void DrawCircle(Vector2 c, float r) { } public void DrawRect(Rect r) { } }

public abstract class Shape { protected IRenderer r; protected Shape(IRenderer r) => this.r = r; public abstract void Draw(); }
public class Circle : Shape { Vector2 c; float rad; public Circle(IRenderer r, Vector2 c, float rad) : base(r) { this.c = c; this.rad = rad; } public override void Draw() => r.DrawCircle(c, rad); }
// Thêm Shape mới hoặc Renderer mới đều chỉ cần 1 class.
```

#### Ví dụ thực tế 1: nhân vật × nguồn điều khiển

`CharacterMotor` (Humanoid, Vehicle, Flyer) biết *di chuyển* thế nào. `IControlSource` (PlayerInput, AIBrain, ReplayPlayback, NetworkInput) quyết định *muốn đi đâu*.

```csharp
public interface IControlSource { Vector2 Move { get; } bool JumpPressed { get; } }
public abstract class CharacterMotor : MonoBehaviour
{
    [SerializeReference] protected IControlSource control;
    public void Possess(IControlSource src) => control = src;    // người chơi nhập vai vào quái, replay, AI takeover khi mất kết nối
}
```

Một chiếc xe do người lái, AI lái hay phát lại replay đều được, khỏi cần `AIVehicle`, `ReplayVehicle`.

#### Ví dụ thực tế 2: thông báo × kênh hiển thị

`Notification` (Reward, Warning, FriendRequest) × `INotifyChannel` (Toast, Push, Popup). Thêm kênh "Steam overlay" không động tới các loại thông báo.

#### Có sẵn trong Unity

- **Scriptable Render Pipeline**: code gọi `CommandBuffer`, engine chọn DirectX, Vulkan, Metal theo nền tảng
- **Input System**: `InputAction` ("Jump") tách khỏi binding (bàn phím, gamepad, touch)

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **N + M thay vì N × M** class | **Khó nhận ra** từ đầu, thường áp dụng khi refactor |
| Hai chiều **mở rộng độc lập** | Thêm tầng gián tiếp |
| **Đổi implementation lúc runtime** | Interface khó thiết kế: hẹp quá hay rộng quá đều khổ |
| Ẩn chi tiết nền tảng | Cho cả **tổ hợp không hợp lệ** |
| Dễ chia việc | Thừa nếu chỉ có một chiều |

### 9. Common Mistakes: lỗi thường gặp

<details>
<summary>1. Dùng Bridge khi chỉ có một chiều thay đổi</summary>

Một `Tower` với `IElement` mà **chỉ có một loại tháp** thì đó là **Strategy**, gọi là Bridge chỉ gây rối. ✅ Bridge cần **cả hai phía đều có hệ phân cấp**.

</details>

<details>
<summary>2. Implementation interface "biết" về abstraction</summary>

`IElement.OnHit(AreaTower tower, ...)` khiến hai cây lại dính nhau. ✅ Implementation chỉ nhận dữ liệu nguyên thủy nó cần.

</details>

<details>
<summary>3. Chọn sai chiều làm abstraction</summary>

Nếu để nguyên tố điều khiển việc chọn mục tiêu, mọi nguyên tố phải copy logic nhắm. ✅ Chiều **điều phối luồng** là abstraction.

</details>

<details>
<summary>4. Bỏ qua ràng buộc giữa hai chiều</summary>

"Tháp Băng không được bắn lan" mà Bridge vẫn cho ghép. ✅ Kiểm tra ở nơi ghép (factory hoặc validator), hoặc cân nhắc hai chiều có thật sự độc lập không.

</details>

<details>
<summary>5. Đặt tên gây nhầm</summary>

Gọi `ElementImplementation` khiến người mới tưởng là "class implement interface". ✅ Đặt tên theo miền: `IElement`, `IRenderer`, `IControlSource`.

</details>

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Thể hiện ở Bridge |
|---|---|
| **Composition over Inheritance** | Thay một trục kế thừa bằng một field. Bài học trung tâm của Bridge |
| **Single Responsibility** | Tháp lo nhắm, nguyên tố lo hiệu ứng |
| **Open/Closed** | Mở rộng hai phía độc lập |
| **Dependency Inversion** | Tháp phụ thuộc `IElement`, không phụ thuộc class cụ thể |
| **DRY** | Mỗi hiệu ứng viết một lần |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

<details>
<summary>a) Implementation chọn lúc compile hoặc lúc khởi động</summary>

(đa nền tảng): `#if UNITY_ANDROID` chọn `AndroidHaptics : IHaptics`, gắn một lần rồi không đổi.

</details>

<details>
<summary>b) Implementation đổi lúc runtime:</summary>

Nâng cấp tháp, possess nhân vật.

</details>

<details>
<summary>c) Nhiều cầu (hơn hai chiều):</summary>

`Tower` giữ cả `IElement` lẫn `ITargetingPriority` (gần nhất, máu thấp nhất, mạnh nhất). Khi đó tháp là abstraction với hai implementation độc lập, gần với **"component-based"** của Unity.

</details>

<details>
<summary>d) Implementation dạng ScriptableObject:</summary>

`ElementSO` làm implementation. Designer tạo asset "Fire Lv3" với số liệu riêng, nhiều tháp dùng chung (cũng là Flyweight).

</details>

<details>
<summary>e) Pimpl idiom (C++):</summary>

Abstraction công khai giữ con trỏ tới implementation ẩn để giữ ổn định ABI. Đây là Bridge trong vai trò ẩn chi tiết.

</details>

### 12. Related Patterns: phân biệt theo Intent

#### Bridge vs Strategy

Cấu trúc gần như giống hệt. **Bridge là "Strategy ở cả hai đầu"**: khi class context của Strategy có nhiều class con, bạn đang có Bridge.

| | Bridge | Strategy |
|---|---|---|
| **Intent** | Tách **hai hệ phân cấp**, tránh bùng nổ | Đóng gói **thuật toán hoán đổi được** |
| **Phía context** | **Cũng là một cây** (Single/Area/Chain) | Thường **một class** |
| **Khi nào** | Thường **lên kế hoạch từ đầu** | Thêm vào khi cần biến thể |
| **Quy mô** | Kiến trúc: renderer, platform, input | Hành vi: công thức, AI chọn mục tiêu |

#### Các pattern khác

| Pattern | Khác Bridge ở đâu |
|---|---|
| **Adapter** | **Vá sau** để nối hai thứ có sẵn không khớp. Bridge **thiết kế trước** cho cả hai phía |
| **Abstract Factory** | Dùng để **tạo và ghép** đúng implementation theo nền tảng |
| **State** | Cũng giữ interface và đổi lúc runtime, nhưng **state tự chuyển**. Implementation của Bridge không biết abstraction |

### 13. Pattern Combination: kết hợp với pattern khác

| Kết hợp | Để làm gì |
|---|---|
| **+ Abstract Factory** | Tạo bộ implementation đúng nền tảng |
| **+ Builder** | Ghép tháp: cách nhắm, nguyên tố, ưu tiên mục tiêu |
| **+ Decorator** | `CritChance(FireElement)`: thêm chí mạng cho mọi nguyên tố |
| **+ Flyweight** | Implementation dạng SO được nhiều tháp dùng chung |
| **+ Composite** | `ComboElement : IElement` chứa Lửa + Điện |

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

**Bài 1: tự triển khai.** **Thông báo**: 3 loại (`RewardNotice`, `WarningNotice`, `SocialNotice`) × 3 kênh (`ToastChannel`, `PopupChannel`, `LogChannel`). Loại lo định dạng, kênh lo hiển thị.

<details>
<summary>Xem gợi ý</summary>

`INotifyChannel { void Show(string title, string body, Sprite icon, Priority p); }` chỉ nhận dữ liệu nguyên thủy. Loại thông báo lo *tạo* title, body, icon và chọn priority.

</details>

**Bài 2: refactor.** `KeyboardPlayerController`, `GamepadPlayerController`, `TouchPlayerController`, `KeyboardVehicleController`, `GamepadVehicleController`, `TouchVehicleController`. Dùng Bridge.

**Bài 3: mở rộng.** Thêm (a) `PoisonElement` cộng dồn độc; (b) `BeamTower` bắn tia liên tục, gọi `Hit` mỗi frame với damage × deltaTime. `FireElement` gặp vấn đề gì khi spawn VFX mỗi frame? Sửa interface thế nào?

<details>
<summary>Xem gợi ý</summary>

Interface đang **quá hẹp**. Có thể tách `OnHit` thành `ApplyDamage` + `ApplyEffect` + `PlayHitVfx`, để `BeamTower` quyết định bao lâu gọi VFX một lần. Thiết kế interface Bridge là việc phải lặp lại nhiều lần.

</details>

**Bài 4: giải cách khác.** Dùng **Decorator** (`new FireDecorator(new AreaTower())`) hoặc **component** (gắn `FireEffect` cạnh `AreaTower`). Cách nào cho 2 nguyên tố cùng lúc? Dễ cho designer? Kiểm soát thứ tự tốt?

**Bài 5: dự án của bạn.** Tìm class có tên ghép từ hai tính từ, hoặc chỗ từng copy code giữa hai class "anh em".

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Hai chiều thay đổi độc lập làm kế thừa bùng nổ N×M class và trùng lặp code |
| **What** | Tách thành hai hệ phân cấp nối bằng composition |
| **How** | Abstraction giữ field kiểu Implementation và ủy quyền thao tác nguyên thủy, mỗi bên một cây con |
| **When** | Từ 2 chiều độc lập, cần đổi lúc runtime, đa nền tảng. Không dùng khi chỉ một chiều (Strategy) |
| **Trade-off** | Được: N+M class, mở rộng độc lập. Mất: khó thiết kế interface, có thể ghép tổ hợp không hợp lệ |
