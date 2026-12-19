---
title: Visitor
slug: visitor
kind: pattern
order: 23
stage: Chặng 5 — Bộ GoF còn lại
category: Behavioral
difficulty: 5
frequency: Thấp
hook: Thêm thao tác, không sửa class phần tử
tagline: Tách thao tác ra khỏi cấu trúc object, để thêm thao tác mới mà không sửa các class phần tử.
unity: Xuất dữ liệu level, validate scene, tính chỉ số trên cây trang bị, xử lý AST của ngôn ngữ script hoặc hội thoại
---

# Visitor Pattern

<div class="key-box">

**Loại phần tử ít đổi, còn việc cần làm với chúng cứ tăng mãi.** Hãy gom mỗi **việc** vào một class (visitor), thay vì nhét thêm method vào mọi loại phần tử.

**Ví dụ đời thường:** nhân viên thuế đi qua nhà ở, cửa hàng, nhà máy, mỗi loại tính một kiểu. Năm sau có thêm **thanh tra phòng cháy** đi qua đúng những hộ đó. Các hộ **không phải đổi gì**, chỉ "mở cửa đón khách" (`Accept`).

</div>

> [!WARNING]
> Đây là một trong những pattern **khó nhất** và **dễ lạm dụng nhất**. Với C# hiện đại, **`switch` theo kiểu** thường đơn giản hơn. Bài này dạy cả hai và chỉ rõ khi nào chọn cái nào.

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

Level gồm `SpawnPoint`, `Trigger`, `Door`, `Pickup`, `Npc`. Dần dần có nhiều việc cần làm trên **toàn bộ level**:

1. **Xuất JSON** gửi lên server
2. **Validate** trước khi build: cửa phải có chìa, trigger phải có target
3. **Thống kê** cho designer: bao nhiêu vàng, bao nhiêu quái
4. **Vẽ minimap**
5. **Tính độ khó**

Cách tự nhiên là thêm method vào mọi class:

```csharp
public abstract class LevelObject : MonoBehaviour
{
    public abstract string ToJson();
    public abstract void Validate(List<string> errors);
    public abstract void CollectStats(LevelStats stats);
    public abstract void DrawOnMinimap(MinimapCanvas canvas);
    public abstract float DifficultyContribution();
    // ... mỗi tính năng mới lại thêm một abstract method
}

public class Door : LevelObject
{
    public string requiredKeyId;
    public override string ToJson() { /* ... */ return ""; }
    public override void Validate(List<string> e) { /* ... */ }
    public override void CollectStats(LevelStats s) { }
    public override void DrawOnMinimap(MinimapCanvas c) { /* ... */ }
    public override float DifficultyContribution() => 0;
}
// × 5 class
```

**Gãy ở đâu?**

| Vấn đề | Hậu quả |
|---|---|
| **Mỗi thao tác mới sửa mọi class** | Thêm "xuất định dạng mod" phải mở cả 5 file |
| **Class phình to, lẫn trách nhiệm** | `Door` chứa JSON, minimap, validate, thống kê |
| **Phụ thuộc sai chiều** | `Door` runtime phụ thuộc `MinimapCanvas`, thư viện JSON, code Editor |
| **Logic một thao tác bị rải rác** | Muốn đọc "luật validate" phải mở 5 file |

Cách thứ hai, gom vào một chỗ bằng `if/is`:

```csharp
foreach (var o in level.Objects)
{
    if (o is Door d) { ... }
    else if (o is Trigger t) { ... }
    else if (o is Pickup p) { ... }
    // thêm loại mới (Teleporter) → compiler KHÔNG nhắc bạn sửa chỗ này, và 4 chỗ tương tự khác
}
```

### 2. Solution & Intent: ý tưởng giải quyết

1. Mỗi **thao tác** là một class **Visitor**, có **một method cho mỗi loại phần tử**.
2. Mỗi **phần tử** có đúng **một** method `Accept(visitor)`, gọi lại đúng method dành cho kiểu của mình: `visitor.VisitDoor(this)`.
3. Thao tác mới là visitor mới. **Không sửa phần tử nào.**

```mermaid
sequenceDiagram
    participant C as Client
    participant D as Door (element)
    participant V as ValidateVisitor
    C->>D: Accept(validator)
    Note over D: Door biết mình là Door
    D->>V: VisitDoor(this)
    Note over V: Visitor biết thao tác "validate"
    V->>V: kiểm tra requiredKeyId...
```

#### Double dispatch: trái tim của Visitor

Code nào chạy phụ thuộc **hai** kiểu cùng lúc: phần tử (Door hay Trigger) và visitor (Validate hay Export). C# chỉ có **single dispatch** (method ảo chọn theo kiểu của **một** object), nên Visitor **gọi ảo hai lần**:

1. `element.Accept(visitor)` chọn theo kiểu thật của **element**, vào `Door.Accept`.
2. `visitor.VisitDoor(this)` chọn theo kiểu thật của **visitor**, vào `ValidateVisitor.VisitDoor`.

#### Đánh đổi cốt lõi (Expression Problem)

| | Thêm **thao tác** mới | Thêm **loại phần tử** mới |
|---|---|---|
| **OOP thông thường** | Khó: sửa mọi class | Dễ: thêm một class |
| **Visitor** | **Dễ**: thêm một visitor | **Khó**: thêm method vào **mọi** visitor |

### 3. Applicability: khi nào nên và không nên dùng

<div class="cols">
<div>

**✅ Nên dùng**

- **Nhiều loại phần tử**, tập loại **ổn định**
- **Nhiều thao tác không liên quan**, và còn **tăng dần**
- Muốn phần tử **sạch**, không lẫn tooling, export, UI
- Thao tác cần **tích lũy** khi duyệt (tổng, danh sách lỗi)
- Kinh điển: **cây cú pháp (AST)**

</div>
<div>

**❌ Không nên**

- Loại phần tử **hay thay đổi**: mỗi lần thêm phải sửa mọi visitor
- Chỉ có **1–2 thao tác**: để method trong class là đủ
- **`switch` theo kiểu** đủ dùng: số loại nhỏ, nằm gọn trong một module

</div>
</div>

> [!TIP]
> Chỉ có export và validate thì hai lệnh `switch` rõ ràng hơn nhiều. Visitor có lợi khi **nhiều thao tác** và bạn muốn **compiler ép** xử lý đủ mọi loại (quên `Teleporter` là lỗi compile).

---

## Giai đoạn 2 — How

### 4. Structure: cấu trúc tổng quát

```mermaid
classDiagram
    class IVisitor {
        <<interface>>
        +VisitDoor(Door)
        +VisitTrigger(Trigger)
        +VisitPickup(Pickup)
    }
    class ValidateVisitor {
        +List~string~ Errors
        +VisitDoor(Door)
        +VisitTrigger(Trigger)
        +VisitPickup(Pickup)
    }
    class StatsVisitor {
        +int Gold
        +VisitDoor(Door)
        +VisitTrigger(Trigger)
        +VisitPickup(Pickup)
    }
    class IElement {
        <<interface>>
        +Accept(IVisitor)
    }
    class Door {
        +Accept(IVisitor v)
    }
    class Trigger {
        +Accept(IVisitor v)
    }
    class Pickup {
        +Accept(IVisitor v)
    }
    class ObjectStructure {
        +List~IElement~ elements
        +Accept(IVisitor)
    }
    IVisitor <|.. ValidateVisitor
    IVisitor <|.. StatsVisitor
    IElement <|.. Door
    IElement <|.. Trigger
    IElement <|.. Pickup
    ObjectStructure o--> IElement
    note for Door "Accept(v) { v.VisitDoor(this); }"
```

| Vai trò | Trách nhiệm | Trong ví dụ |
|---|---|---|
| **Visitor** | Một method cho **mỗi** loại phần tử | `ILevelVisitor` |
| **Concrete Visitor** | Một thao tác, có thể tích lũy trạng thái | `ValidateVisitor`, `StatsVisitor` |
| **Element** | `Accept(visitor)` | `ILevelElement` |
| **Concrete Element** | Gọi đúng `Visit` của mình | `SpawnPoint`, `Door`, `Trigger`, `Pickup` |
| **Object Structure** | Tập hợp hoặc cây phần tử, cho duyệt | `LevelData` |

### 5. Implementation: triển khai trong Unity

#### A. Visitor kinh điển

```csharp
public interface ILevelVisitor
{
    void Visit(SpawnPoint s);
    void Visit(Door d);
    void Visit(Trigger t);
    void Visit(Pickup p);
}
// Dùng overload cùng tên Visit: compiler chọn overload theo KIỂU TĨNH của `this` trong Accept,
// và trong Door.Accept thì `this` có kiểu tĩnh là Door.

public interface ILevelElement { void Accept(ILevelVisitor v); }

public class SpawnPoint : MonoBehaviour, ILevelElement
{
    public int enemyCount; public float enemyPower = 1;
    public void Accept(ILevelVisitor v) => v.Visit(this);
}
public class Door : MonoBehaviour, ILevelElement
{
    public string requiredKeyId;
    public void Accept(ILevelVisitor v) => v.Visit(this);
}
public class Trigger : MonoBehaviour, ILevelElement
{
    public GameObject target;
    public void Accept(ILevelVisitor v) => v.Visit(this);
}
public class Pickup : MonoBehaviour, ILevelElement
{
    public string itemId; public int gold;
    public void Accept(ILevelVisitor v) => v.Visit(this);
}
```

Phần tử giờ **không biết gì** về validate, export, thống kê. Mỗi class chỉ có **một dòng** `Accept`.

#### B. Mỗi thao tác gom vào một chỗ

```csharp
public class ValidateVisitor : ILevelVisitor
{
    public readonly List<string> Errors = new();
    private readonly HashSet<string> _keysInLevel;
    public ValidateVisitor(HashSet<string> keysInLevel) => _keysInLevel = keysInLevel;

    public void Visit(SpawnPoint s) { if (s.enemyCount <= 0) Errors.Add($"{s.name}: spawn không có quái"); }
    public void Visit(Door d)
    {
        if (!string.IsNullOrEmpty(d.requiredKeyId) && !_keysInLevel.Contains(d.requiredKeyId))
            Errors.Add($"{d.name}: cần chìa '{d.requiredKeyId}' nhưng level không có");
    }
    public void Visit(Trigger t) { if (t.target == null) Errors.Add($"{t.name}: trigger không có target"); }
    public void Visit(Pickup p) { if (string.IsNullOrEmpty(p.itemId) && p.gold <= 0) Errors.Add($"{p.name}: pickup rỗng"); }
}

public class StatsVisitor : ILevelVisitor
{
    public int Enemies, Gold, Doors;
    public float Difficulty;
    public void Visit(SpawnPoint s) { Enemies += s.enemyCount; Difficulty += s.enemyCount * s.enemyPower; }
    public void Visit(Door d) => Doors++;
    public void Visit(Trigger t) { }
    public void Visit(Pickup p) => Gold += p.gold;
}
```

#### C. Object structure + client

```csharp
public class LevelData : MonoBehaviour
{
    public void Accept(ILevelVisitor v)
    {
        foreach (var e in GetComponentsInChildren<ILevelElement>(includeInactive: true))
            e.Accept(v);
    }
}

#if UNITY_EDITOR
public static class LevelTools
{
    [UnityEditor.MenuItem("Tools/Level/Validate")]
    static void Validate()
    {
        var level = Object.FindFirstObjectByType<LevelData>();
        var keys = new HashSet<string>(level.GetComponentsInChildren<Pickup>(true).Select(p => p.itemId));
        var v = new ValidateVisitor(keys);
        level.Accept(v);
        if (v.Errors.Count == 0) Debug.Log("✅ Level hợp lệ");
        else foreach (var e in v.Errors) Debug.LogError(e);
    }

    [UnityEditor.MenuItem("Tools/Level/Stats")]
    static void Stats()
    {
        var s = new StatsVisitor();
        Object.FindFirstObjectByType<LevelData>().Accept(s);
        Debug.Log($"Quái: {s.Enemies}, Vàng: {s.Gold}, Cửa: {s.Doors}, Độ khó: {s.Difficulty:0.0}");
    }
}
#endif
```

> [!NOTE]
> `LevelTools` nằm trong `#if UNITY_EDITOR` (hoặc thư mục `Editor/`). Các class runtime **không chứa** code tooling nào: lợi ích lớn của Visitor trong Unity.

#### D. Cách hiện đại: `switch` theo kiểu

```csharp
public static class LevelStatsCalculator
{
    public static (int enemies, int gold) Compute(IEnumerable<ILevelElement> elements)
    {
        int enemies = 0, gold = 0;
        foreach (var e in elements)
        {
            switch (e)
            {
                case SpawnPoint s: enemies += s.enemyCount; break;
                case Pickup p:     gold += p.gold; break;
                case Door or Trigger: break;
                default: throw new System.NotSupportedException(e.GetType().Name);   // phát hiện loại mới lúc chạy
            }
        }
        return (enemies, gold);
    }
}
```

Không cần `Accept`, không cần interface. Đổi lại, thêm `Teleporter` thì compiler **không** báo lỗi, chỉ có `default` ném exception lúc chạy. (Switch expression có cảnh báo thiếu trường hợp, nhưng với hệ class mở, compiler không biết hết lớp con.)

| | Visitor kinh điển | `switch` theo kiểu |
|---|---|---|
| **Thêm loại phần tử** | Compiler **bắt lỗi** ở mọi visitor | Chỉ phát hiện lúc chạy |
| **Code nghi thức** | Nhiều (`Accept`, interface) | Ít |
| **Phần tử phải "hợp tác"** | Có | Không, dùng được với class không phải của bạn |
| **Chọn khi** | Nhiều thao tác, cần an toàn compile-time, AST | Ít thao tác, ít loại, code nội bộ |

### 6. Refactoring: từ method rải rác sang Visitor

**Bước 1: xác nhận điều kiện.** Loại phần tử ổn định? Từ 3 thao tác trở lên, ngoài nghiệp vụ chính? Nếu không, dừng lại và dùng `switch` theo kiểu.

**Bước 2: tạo interface Visitor**, một `Visit` cho mỗi loại.

**Bước 3: thêm `Accept`** vào mỗi phần tử (một dòng).

**Bước 4: gom từng thao tác** vào một visitor: `Door.Validate`, `Trigger.Validate`… về `ValidateVisitor`.

**Bước 5: xóa method cũ**, dọn `#if UNITY_EDITOR` và `using` thừa.

<div class="ba">
<div class="before">
<div class="ba-title">Before: mỗi class mang theo mọi thao tác</div>

```csharp
class Door : LevelObject {
  string requiredKeyId;
  override string ToJson() {...}
  override void Validate(List<string> e) {...}
  override void CollectStats(LevelStats s) {...}
  override void DrawOnMinimap(Canvas c) {...}
}
// × 5 class. Thêm "ExportForMod":
// sửa 5 file + base class
```

</div>
<div class="after">
<div class="ba-title">After: phần tử gọn, thao tác gom theo visitor</div>

```csharp
class Door : MonoBehaviour, ILevelElement {
  string requiredKeyId;
  void Accept(ILevelVisitor v) => v.Visit(this);
}
class ValidateVisitor : ILevelVisitor {...}
class StatsVisitor : ILevelVisitor {...}
class JsonExportVisitor : ILevelVisitor {...}
// Thêm "ExportForMod": 1 class mới
```

</div>
</div>

<details>
<summary>Vì sao cần Accept và tách thao tác ra ngoài?</summary>

- **`ILevelVisitor` và `Accept`:** tạo **double dispatch**, chọn đúng code theo *cả* loại phần tử *lẫn* thao tác mà không cần `if/is`. Compiler cũng **ép** mọi visitor xử lý đủ mọi loại.
- **Tách thao tác:** toàn bộ "luật validate" ở **một file**, class runtime không phụ thuộc code Editor hay thư viện JSON, thêm thao tác không đụng class đã ổn định.

</details>

### 7. Examples: ví dụ minh họa

#### Ví dụ cơ bản: tổng chỉ số trên cây trang bị (Composite + Visitor)

```csharp
public interface IGearVisitor { void Visit(Weapon w); void Visit(Armor a); void Visit(Gem g); void Visit(GearSet s); }
public abstract class Gear { public abstract void Accept(IGearVisitor v); }
public class Weapon : Gear { public float atk; public List<Gem> sockets = new(); public override void Accept(IGearVisitor v) { v.Visit(this); foreach (var g in sockets) g.Accept(v); } }
public class Armor  : Gear { public float def; public override void Accept(IGearVisitor v) => v.Visit(this); }
public class Gem    : Gear { public StatType stat; public float value; public override void Accept(IGearVisitor v) => v.Visit(this); }
public class GearSet : Gear { public List<Gear> parts = new(); public float setBonus; public override void Accept(IGearVisitor v) { v.Visit(this); foreach (var p in parts) p.Accept(v); } }

public class TotalStatsVisitor : IGearVisitor
{
    public float Atk, Def, Bonus;
    public void Visit(Weapon w) => Atk += w.atk;
    public void Visit(Armor a)  => Def += a.def;
    public void Visit(Gem g)    { if (g.stat == StatType.Atk) Atk += g.value; else Def += g.value; }
    public void Visit(GearSet s) => Bonus += s.setBonus;
}
// Thêm TooltipVisitor, SellPriceVisitor, DurabilityVisitor mà không đổi class Gear nào
```

#### Ví dụ thực tế 1: cây cú pháp của hệ thống hội thoại

Ngôn ngữ hội thoại (Yarn, Ink, tự làm) được phân tích thành AST: `LineNode`, `ChoiceNode`, `IfNode`, `SetVarNode`, `JumpNode`. Thao tác: **chạy**, **kiểm tra** (biến chưa khai báo, node không tới được), **xuất file dịch**, **đếm chữ** để tính chi phí lồng tiếng. Loại node **ổn định**, thao tác **tăng mãi**: tình huống lý tưởng. Xem [Interpreter](interpreter.html).

#### Ví dụ thực tế 2: SceneValidator cho CI

Duyệt mọi component quan trọng trong mọi scene: collider thiếu layer, AudioSource không có mixer, Light baked mà object không static. Có lỗi thì fail build.

#### Có sẵn trong .NET

- **Roslyn** (`CSharpSyntaxVisitor`, `CSharpSyntaxWalker`): phân tích code C#
- **`System.Linq.Expressions.ExpressionVisitor`**: duyệt, biến đổi cây biểu thức (LINQ to SQL)

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **Thêm thao tác dễ** | **Thêm loại phần tử khó**: sửa mọi visitor |
| Mỗi thao tác **gom một chỗ** | **Khó hiểu** với người mới (double dispatch) |
| Phần tử **sạch**, không lẫn tooling/UI | Phần tử phải **public nhiều hơn** (phá đóng gói) |
| **Tích lũy trạng thái** khi duyệt rất tự nhiên | Nhiều code nghi thức |
| Compiler đảm bảo xử lý **đủ mọi loại** | Không hợp hệ phân cấp **mở** (plugin, mod) |

### 9. Common Mistakes: lỗi thường gặp

<details>
<summary>1. Dùng Visitor cho hệ phân cấp hay thay đổi</summary>

Mỗi sprint thêm một loại kẻ địch, mỗi lần sửa 8 visitor. ✅ Visitor chỉ cho tập loại **ổn định**. Nếu không, để method ảo trong class hoặc dùng component.

</details>

<details>
<summary>2. Dùng Visitor khi chỉ có 1–2 thao tác</summary>

✅ Pattern matching hoặc method trong class.

</details>

<details>
<summary>3. Quên duyệt con trong cấu trúc cây</summary>

`GearSet.Accept` chỉ gọi `v.Visit(this)` mà quên duyệt `parts`. ✅ Quy ước rõ **ai chịu trách nhiệm duyệt**: element (trong `Accept`), visitor (trong `Visit`), hay object structure.

</details>

<details>
<summary>4. Visitor sửa cấu trúc khi đang duyệt</summary>

Xóa phần tử trong `Visit` gây lỗi iterator. ✅ Gom thay đổi lại, áp dụng sau khi duyệt.

</details>

<details>
<summary>5. Nhầm overload và double dispatch</summary>

Viết `visitor.Visit(element)` với `element` có kiểu tĩnh `ILevelElement` sẽ không compile (không có overload `Visit(ILevelElement)`), hoặc nếu có overload chung thì luôn vào overload chung. ✅ Luôn gọi qua `element.Accept(visitor)` để kiểu tĩnh của `this` chọn đúng overload.

</details>

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Thể hiện ở Visitor |
|---|---|
| **Open/Closed** | Mở cho thao tác mới, đóng với phần tử (ngược lại với loại phần tử mới) |
| **Single Responsibility** | Mỗi visitor một thao tác, phần tử chỉ lo phần cốt lõi |
| **Separation of Concerns** | Tooling, export, UI tách khỏi gameplay |
| **Expression Problem** | Chọn phía "thao tác dễ mở rộng" |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

<details>
<summary>a) Visitor trả giá trị:</summary>

`interface IVisitor<TResult> { TResult Visit(Door d); ... }` và `TResult Accept<TResult>(IVisitor<TResult> v)`. Rất tiện cho interpreter (`Evaluate` trả về giá trị) hoặc export (trả về `JObject`).

</details>

<details>
<summary>b) Hierarchical/Walker visitor:</summary>

Base visitor cài sẵn việc **duyệt con**. Lớp con chỉ override những `Visit` nó quan tâm (như `CSharpSyntaxWalker`).

</details>

<details>
<summary>c) Acyclic visitor:</summary>

Mỗi loại phần tử có interface visitor riêng (`IDoorVisitor`), phần tử kiểm tra `if (v is IDoorVisitor dv) dv.Visit(this)`. Thêm loại mới không ép mọi visitor sửa, đổi lại mất kiểm tra compile-time.

</details>

<details>
<summary>d) Pattern matching thay Visitor:</summary>

Xem mục 5D. Với C# 9+ và `record`, hệ phân cấp nhỏ thường dùng `switch` expression.

</details>

<details>
<summary>e) Dictionary dispatch:</summary>

`Dictionary<Type, Action<object>>` đăng ký handler theo kiểu. Linh hoạt (plugin thêm được) nhưng mất an toàn kiểu.

</details>

### 12. Related Patterns: phân biệt theo Intent

#### Visitor vs Strategy

| | Visitor | Strategy |
|---|---|---|
| **Intent** | Thêm **thao tác** trên **nhiều loại phần tử** | Hoán đổi **thuật toán** cho **một** context |
| **Số kiểu nhận vào** | Nhiều (`Visit(Door)`, `Visit(Trigger)`) | Một |
| **Dispatch** | Double dispatch | Single dispatch |
| **Ví dụ** | `ValidateVisitor` trên mọi object level | `IDamageFormula` trong `Weapon` |

#### Các pattern khác

| Pattern | Quan hệ với Visitor |
|---|---|
| **Iterator** | **Đi qua** cấu trúc, Visitor **làm việc** tại mỗi phần tử |
| **Composite** | Tạo **cây**, Visitor thêm thao tác mà không làm phình node. Cặp đôi kinh điển |
| **Command** | Visitor giống một "command" áp lên nhiều loại, mỗi loại có code riêng |
| **Interpreter** | Đặt thao tác "chạy" trong node. Khi AST có **nhiều** thao tác (chạy, in đẹp, kiểm tra kiểu), Visitor thắng |

### 13. Pattern Combination: kết hợp với pattern khác

| Kết hợp | Để làm gì |
|---|---|
| **+ Composite** | Thao tác trên cây (trang bị, scene, AST) |
| **+ Interpreter** | Visitor đánh giá, kiểm tra, in AST |
| **+ Iterator** | Duyệt cấu trúc phức tạp rồi gọi `Accept` |
| **+ Builder** | `JsonExportVisitor` dùng builder dựng output |
| **+ Memento** | Gom trạng thái mọi phần tử thành snapshot level |

```mermaid
flowchart LR
    SRC["Script hội thoại<br/>(text)"] --> P[Parser] --> AST[("AST<br/>(Composite + Interpreter)")]
    AST -- Accept --> V1[EvaluateVisitor<br/>chạy hội thoại]
    AST -- Accept --> V2[ValidateVisitor<br/>biến chưa khai báo]
    AST -- Accept --> V3[LocalizationVisitor<br/>xuất câu thoại]
    AST -- Accept --> V4[WordCountVisitor<br/>ước tính lồng tiếng]
```

---

## Bài tập thực hành

**Bài 1: tự triển khai.** Với cây trang bị ở mục 7, viết `SellPriceVisitor` (tổng giá thành phần × 0.6, set bonus +20%) và `TooltipVisitor` (mô tả thụt lề theo độ sâu).

<details>
<summary>Xem gợi ý</summary>

Thụt lề cần biết **đang ở cấp nào**. Để visitor tự duyệt con (thay vì `Accept` duyệt) thì tăng/giảm `_depth` được quanh vòng lặp. Đây là lúc câu hỏi "ai duyệt" trở nên quan trọng.

</details>

**Bài 2: refactor.** `Quest`, `Achievement`, `DailyTask`, `Event` mỗi class có `ToSaveJson()`, `ToAnalytics()`, `ToUIModel()`, `Validate()`. Đổi sang Visitor, rồi cân nhắc lại: `switch` theo kiểu có đủ không?

**Bài 3: mở rộng.** (a) Thêm `MinimapIconVisitor`: bao nhiêu file đổi? (b) Thêm phần tử `Teleporter`: bao nhiêu file đổi? Giải thích bằng Expression Problem.

**Bài 4: giải cách khác.** Validate level bằng (1) method ảo `Validate()`, (2) `switch` theo kiểu, (3) Visitor. Lập bảng: số file sửa khi thêm thao tác, khi thêm loại, an toàn compile-time, dễ đọc.

**Bài 5: dự án của bạn.** Tìm chuỗi `if (x is A) … else if (x is B) …` lặp ở nhiều nơi, và class gameplay chứa `#if UNITY_EDITOR` chỉ để phục vụ tool.

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Thêm thao tác trên nhiều loại phần tử buộc sửa mọi class, làm class phình to, lẫn trách nhiệm |
| **What** | Mỗi thao tác là một visitor có method cho từng loại, phần tử chỉ có `Accept` |
| **How** | Double dispatch: `element.Accept(v)` → `v.Visit(this)`, overload chọn theo kiểu tĩnh của `this` |
| **When** | Loại phần tử ổn định, thao tác tăng dần (AST, tooling, export). Không dùng khi loại hay đổi hoặc ít thao tác |
| **Trade-off** | Được: thêm thao tác dễ, code gom theo thao tác, compiler kiểm tra đủ loại. Mất: thêm loại khó, phức tạp, phần tử phải lộ dữ liệu |
