---
title: Visitor
slug: visitor
kind: pattern
order: 23
stage: Chặng 5 — Bộ GoF còn lại
category: Behavioral
difficulty: 5
frequency: Thấp
tagline: Tách thao tác ra khỏi cấu trúc object, để thêm thao tác mới mà không sửa các class phần tử.
unity: Xuất dữ liệu level, validate scene, tính chỉ số trên cây trang bị, xử lý AST của ngôn ngữ script hoặc hội thoại
---

# Visitor Pattern

> **Intent:** Biểu diễn một **thao tác** cần thực hiện trên các phần tử của một cấu trúc object. Visitor cho phép **định nghĩa thao tác mới mà không thay đổi class của các phần tử** mà nó thao tác.

<div class="key-box">

**Một câu để nhớ:** *"Các loại phần tử thì ít khi thay đổi, còn các việc cần làm với chúng thì cứ tăng mãi. Hãy gom mỗi việc vào một class (visitor), thay vì nhét thêm một method vào mọi loại phần tử."*

**Ẩn dụ đời thường:** Nhân viên thu thuế đi qua từng hộ trong khu phố: nhà ở, cửa hàng, nhà máy. Với mỗi loại, cách tính thuế khác nhau. Năm sau có thêm **thanh tra phòng cháy** đi qua đúng những hộ đó với quy tắc riêng. Các hộ **không phải thay đổi** gì; họ chỉ "mở cửa đón khách" (`Accept`).

</div>

> [!WARNING]
> Visitor là một trong những pattern **khó nhất** và **dễ lạm dụng nhất**. Nó có giá trị trong những tình huống rất cụ thể (cây cú pháp, cấu trúc dữ liệu ổn định với nhiều thao tác). Với C# hiện đại, **pattern matching (`switch` theo kiểu)** thường là lựa chọn đơn giản hơn. Bài này dạy cả hai và chỉ rõ khi nào chọn cái nào.

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

Level của bạn gồm các loại object: `SpawnPoint`, `Trigger`, `Door`, `Pickup`, `Npc`. Mỗi loại là một class. Dần dần, các yêu cầu thao tác trên **toàn bộ level** xuất hiện:

1. **Xuất level ra JSON** để gửi lên server.
2. **Validate** trước khi build: cửa phải có chìa khóa tồn tại, trigger phải có target, NPC phải có hội thoại.
3. **Thống kê** cho designer: bao nhiêu vàng có thể nhặt, bao nhiêu kẻ địch.
4. **Vẽ minimap**: mỗi loại một icon.
5. **Tính độ khó** của level.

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

**Code thông thường gãy ở đâu?**

| Vấn đề | Hậu quả thực tế |
|---|---|
| **Mỗi thao tác mới sửa mọi class** | Thêm "xuất ra định dạng mod" phải mở 5 file, thêm method vào cả 5 |
| **Class phần tử phình to, lẫn lộn trách nhiệm** | `Door` chứa code JSON, code minimap, code validate, code thống kê. Đó là gameplay lẫn tooling lẫn UI |
| **Phụ thuộc sai chiều** | Class runtime `Door` phụ thuộc `MinimapCanvas`, thư viện JSON, code chỉ dành cho Editor (`#if UNITY_EDITOR` khắp nơi) |
| **Logic một thao tác bị rải rác** | Muốn đọc toàn bộ "luật validate" phải mở 5 file |

Cách thứ hai, dùng `if/is` ở một chỗ:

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

1. Mỗi **thao tác** thành một class **Visitor**, có **một method cho mỗi loại phần tử**: `VisitDoor(Door)`, `VisitTrigger(Trigger)`…
2. Mỗi **phần tử** có đúng **một** method `Accept(visitor)`, trong đó gọi lại **đúng method** của visitor dành cho kiểu của mình: `visitor.VisitDoor(this)`.
3. Muốn thêm thao tác mới thì viết visitor mới. **Không sửa class phần tử nào.**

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

Method nào được gọi phụ thuộc vào **hai** kiểu cùng lúc: **kiểu của phần tử** (Door hay Trigger) và **kiểu của visitor** (Validate hay Export). C# (như phần lớn ngôn ngữ OOP) chỉ có **single dispatch**: method ảo được chọn theo kiểu runtime của **một** object (`this`). Visitor tạo ra double dispatch bằng **hai lần gọi ảo**:

1. `element.Accept(visitor)` chọn theo kiểu thật của **element**, nên vào `Door.Accept`.
2. Bên trong, `visitor.VisitDoor(this)` chọn theo kiểu thật của **visitor**, nên vào `ValidateVisitor.VisitDoor`.

#### Sự đánh đổi cốt lõi (Expression Problem)

| | Thêm **thao tác** mới | Thêm **loại phần tử** mới |
|---|---|---|
| **OOP thông thường** (method trong mỗi class) | Khó: sửa mọi class | Dễ: thêm một class |
| **Visitor** | **Dễ**: thêm một visitor | **Khó**: thêm method vào **mọi** visitor |

Visitor **đảo ngược** đánh đổi. Chỉ dùng khi tập **loại phần tử ổn định** còn tập **thao tác thay đổi nhiều**.

### 3. Applicability: khi nào nên và không nên dùng

**✅ Nên dùng khi:**

- Cấu trúc object có **nhiều loại phần tử khác nhau** và tập loại này **ổn định** (ít khi thêm loại mới).
- Có **nhiều thao tác không liên quan** cần làm trên cấu trúc đó, và thao tác **tăng dần**.
- Muốn giữ class phần tử **sạch**, không bị lẫn code tooling, xuất dữ liệu, UI.
- Thao tác cần **tích lũy trạng thái** khi duyệt (tổng, danh sách lỗi, string builder).
- Kinh điển: **cây cú pháp (AST)** của ngôn ngữ, gồm trình biên dịch, interpreter, formatter, linter.

**❌ Không nên dùng khi:**

- Loại phần tử **thường xuyên thay đổi**. Mỗi lần thêm phải sửa mọi visitor.
- Chỉ có **1–2 thao tác**: để method trong class là đủ.
- Có thể dùng **pattern matching `switch`** với số loại nhỏ, đặc biệt khi hệ phân cấp là `sealed` hoặc nằm gọn trong một module.

> [!TIP]
> **"Chỉ có 2 thao tác (export và validate) thì có cần Visitor không?"** Thường là **không**. Một `switch (obj) { case Door d: ...; case Trigger t: ...; }` trong `LevelExporter` và `LevelValidator` rõ ràng hơn nhiều. Visitor có lợi thế khi bạn có **nhiều thao tác** và muốn **compiler ép** mọi thao tác xử lý đủ mọi loại phần tử (quên `VisitTeleporter` thì lỗi compile).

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
| **Visitor** (interface) | Một method `Visit` cho **mỗi** loại phần tử cụ thể | `ILevelVisitor` |
| **Concrete Visitor** | Một thao tác; có thể giữ trạng thái tích lũy | `ValidateVisitor`, `StatsVisitor`, `JsonExportVisitor` |
| **Element** (interface) | `Accept(visitor)` | `ILevelElement` |
| **Concrete Element** | Cài `Accept` bằng cách gọi đúng `Visit` của mình | `Door`, `Trigger`, `Pickup` |
| **Object Structure** | Tập hợp hoặc cây phần tử, cho phép duyệt | `LevelData` |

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

Class phần tử giờ **không biết gì** về validate, export, thống kê. Mỗi class chỉ có đúng **một dòng** `Accept`.

#### B. Các visitor: mỗi thao tác gom vào một chỗ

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
> Lưu ý tách code Editor: `LevelTools` nằm trong `#if UNITY_EDITOR` (hoặc thư mục `Editor/`). Các class phần tử runtime **không chứa** code tooling nào. Đây là một lợi ích lớn của Visitor trong Unity.

#### D. Cách hiện đại: pattern matching (`switch` theo kiểu)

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

Không cần `Accept`, không cần interface visitor. **Nhược điểm:** thêm loại `Teleporter` thì compiler **không** báo lỗi ở các `switch` (chỉ có `default` ném exception lúc chạy). C# có cảnh báo exhaustiveness cho **switch expression**, nhưng với hệ phân cấp class mở thì compiler không biết hết các lớp con.

| | Visitor kinh điển | Pattern matching |
|---|---|---|
| **Thêm loại phần tử** | Compiler **bắt lỗi** ở mọi visitor | Chỉ phát hiện lúc chạy (`default`) |
| **Lượng code nghi thức** | Nhiều (`Accept` mỗi class, interface) | Ít |
| **Phần tử phải "hợp tác"** | Có (phải có `Accept`) | Không, dùng được với class bạn không sở hữu |
| **Khi nào chọn** | Nhiều thao tác, cần an toàn compile-time, AST | Ít thao tác, ít loại, code nội bộ |

### 6. Refactoring: từ method rải rác sang Visitor

**Bước 1: xác nhận điều kiện.** Tập loại phần tử có ổn định không? Có ≥ 3 thao tác không liên quan đến nghiệp vụ chính không? Nếu không thì dừng lại, dùng pattern matching.

**Bước 2: tạo interface Visitor** với một `Visit` cho mỗi loại phần tử.

**Bước 3: thêm `Accept`** vào mỗi phần tử (một dòng).

**Bước 4: chuyển từng thao tác** (`Validate`, `CollectStats`…) từ các class phần tử **vào một visitor**: gom code của `Door.Validate`, `Trigger.Validate`… vào `ValidateVisitor`.

**Bước 5: xóa method cũ** khỏi các phần tử. Dọn `#if UNITY_EDITOR` và using thừa.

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

> **Vì sao cần interface `ILevelVisitor` và `Accept`?** Để có **double dispatch**: chọn đúng code theo *cả* loại phần tử *lẫn* loại thao tác, mà không cần `if/is`. Và để compiler **ép** mọi visitor xử lý đủ mọi loại phần tử.

> **Vì sao tách thao tác ra khỏi phần tử?** (1) Toàn bộ "luật validate" nằm ở **một file**. (2) Class runtime không phụ thuộc code Editor hay thư viện JSON. (3) Thêm thao tác không đụng vào class đã ổn định và đã test.

### 7. Examples: ví dụ minh họa

#### Ví dụ cơ bản: tính tổng chỉ số trên cây trang bị (Composite + Visitor)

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

Ngôn ngữ hội thoại (Yarn, Ink hoặc ngôn ngữ tự làm) được phân tích thành AST: `LineNode`, `ChoiceNode`, `IfNode`, `SetVarNode`, `JumpNode`. Các thao tác: **chạy** (interpreter), **kiểm tra** (biến chưa khai báo, node không tới được), **xuất file dịch** (lấy mọi câu thoại cho bản địa hóa), **đếm số chữ** để ước tính chi phí lồng tiếng. Loại node **ổn định**, thao tác **tăng mãi**. Đây là tình huống lý tưởng cho Visitor. Xem bài [Interpreter](interpreter.html).

#### Ví dụ thực tế 2: SceneValidator cho CI

Visitor duyệt mọi component "quan trọng" trong mọi scene để kiểm tra: collider thiếu layer, AudioSource không có mixer, Light baked mà object không static. Chạy trong pipeline build, fail build nếu có lỗi.

#### Visitor có sẵn trong .NET

- **Roslyn** (`CSharpSyntaxVisitor`, `CSharpSyntaxWalker`): công cụ phân tích code C# được xây dựng quanh Visitor.
- **`System.Linq.Expressions.ExpressionVisitor`**: duyệt và biến đổi cây biểu thức (LINQ to SQL).

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **Thêm thao tác mới dễ** (Open/Closed cho thao tác) | **Thêm loại phần tử khó**: phải sửa mọi visitor |
| Mỗi thao tác **gom vào một chỗ** (Single Responsibility) | **Khó hiểu** với người mới (double dispatch) |
| Class phần tử **sạch**, không lẫn tooling/UI | Visitor thường cần **truy cập dữ liệu nội bộ** của phần tử, nên phần tử phải public nhiều hơn (phá đóng gói) |
| Visitor **tích lũy trạng thái** khi duyệt rất tự nhiên | Nhiều code nghi thức (`Accept`, interface) |
| Compiler đảm bảo mọi thao tác xử lý **đủ mọi loại** | Không hợp với hệ phân cấp **mở** (plugin, mod thêm loại mới) |

### 9. Common Mistakes: lỗi thường gặp

**❌ 1. Dùng Visitor cho hệ phân cấp hay thay đổi.** Mỗi sprint thêm một loại kẻ địch, mỗi lần sửa 8 visitor. ✅ Visitor chỉ cho tập loại **ổn định**. Nếu không, để method ảo trong class hoặc dùng component.

**❌ 2. Dùng Visitor khi chỉ có 1–2 thao tác.** ✅ Pattern matching hoặc method trong class.

**❌ 3. Quên duyệt con trong cấu trúc cây.** `GearSet.Accept` chỉ gọi `v.Visit(this)` mà quên duyệt `parts`. ✅ Quy ước rõ **ai chịu trách nhiệm duyệt**: element (trong `Accept`), visitor (trong `Visit`), hay object structure.

**❌ 4. Visitor sửa cấu trúc khi đang duyệt.** Xóa phần tử trong `Visit` gây lỗi iterator. ✅ Gom thay đổi lại, áp dụng sau khi duyệt.

**❌ 5. Nhầm overload và double dispatch.** Viết `visitor.Visit(element)` với `element` có kiểu tĩnh `ILevelElement` sẽ không compile (không có overload `Visit(ILevelElement)`), hoặc nếu có overload chung thì luôn vào overload chung. ✅ Luôn gọi qua `element.Accept(visitor)` để kiểu tĩnh của `this` chọn đúng overload.

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Visitor thể hiện nó thế nào |
|---|---|
| **Open/Closed (O)** | Mở cho thao tác mới, đóng với class phần tử (nhưng ngược lại với loại phần tử mới) |
| **Single Responsibility (S)** | Mỗi visitor một thao tác; phần tử chỉ lo dữ liệu và hành vi cốt lõi |
| **Separation of Concerns** | Tooling, export, UI tách khỏi gameplay |
| **Expression Problem** | Visitor là một lời giải chọn phía "thao tác dễ mở rộng" |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

**a) Visitor trả giá trị:** `interface IVisitor<TResult> { TResult Visit(Door d); ... }` và `TResult Accept<TResult>(IVisitor<TResult> v)`. Rất tiện cho interpreter (`Evaluate` trả về giá trị) hoặc export (trả về `JObject`).

**b) Hierarchical/Walker visitor:** base visitor cài sẵn việc **duyệt con**. Lớp con chỉ override những `Visit` nó quan tâm (như `CSharpSyntaxWalker`).

**c) Acyclic visitor:** mỗi loại phần tử có interface visitor riêng (`IDoorVisitor`), phần tử kiểm tra `if (v is IDoorVisitor dv) dv.Visit(this)`. Thêm loại mới không ép mọi visitor sửa, đổi lại mất kiểm tra compile-time.

**d) Pattern matching thay Visitor:** xem mục 5D. Với C# 9+ và `record`, hệ phân cấp nhỏ thường dùng `switch` expression.

**e) Dictionary dispatch:** `Dictionary<Type, Action<object>>` đăng ký handler theo kiểu. Linh hoạt (plugin thêm được) nhưng mất an toàn kiểu.

### 12. Related Patterns: phân biệt theo Intent

#### Visitor vs Strategy (so sánh chi tiết)

| Tiêu chí | Visitor | Strategy |
|---|---|---|
| **Intent** | Thêm **thao tác** trên **nhiều loại phần tử** khác nhau | Hoán đổi **thuật toán** cho **một** context |
| **Số kiểu nhận vào** | Nhiều (`Visit(Door)`, `Visit(Trigger)`) | Một (context hoặc dữ liệu đầu vào) |
| **Dispatch** | Double dispatch | Single dispatch |
| **Ví dụ** | `ValidateVisitor` trên mọi loại object level | `IDamageFormula` trong `Weapon` |

#### Visitor vs Iterator

Iterator **đi qua** cấu trúc; Visitor **làm việc** tại mỗi phần tử. Hay dùng chung: object structure dùng iterator để gọi `Accept` lên từng phần tử.

#### Visitor vs Composite

Composite tạo **cây**; Visitor là cách thêm thao tác trên cây đó mà không làm phình các node. Đây là cặp đôi kinh điển.

#### Visitor vs Command

Visitor có thể xem như một "command" được áp lên nhiều loại phần tử, với code riêng cho từng loại.

#### Visitor vs Interpreter

Interpreter định nghĩa **ngữ pháp** thành cây class; thao tác "chạy" có thể đặt trong node (`Interpret()`) hoặc tách ra thành Visitor (`EvaluateVisitor`). Khi có nhiều thao tác trên AST (chạy, in đẹp, kiểm tra kiểu), Visitor thắng.

### 13. Pattern Combination: kết hợp với pattern khác

- **Visitor + Composite:** thao tác trên cây (trang bị, scene, AST).
- **Visitor + Interpreter:** visitor đánh giá, kiểm tra, in AST.
- **Visitor + Iterator:** duyệt cấu trúc phức tạp và gọi `Accept`.
- **Visitor + Builder:** `JsonExportVisitor` dùng builder để dựng output.
- **Visitor + Memento:** visitor gom trạng thái của mọi phần tử thành snapshot level.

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

**Bài 1: tự triển khai.** Với cây trang bị ở mục 7, viết thêm `SellPriceVisitor` (giá bán = tổng giá thành phần × 0.6, set bonus +20%) và `TooltipVisitor` (dựng chuỗi mô tả có thụt lề theo độ sâu). Không nhìn code mẫu.

<details>
<summary>Xem gợi ý</summary>

Thụt lề theo độ sâu cần visitor biết **đang ở cấp nào**. Hoặc để visitor tự duyệt con (không để `Accept` duyệt) để tăng/giảm `_depth` quanh vòng lặp. Đây là lúc quyết định "ai duyệt" quan trọng.

</details>

**Bài 2: refactor.** Cho 4 class `Quest`, `Achievement`, `DailyTask`, `Event` mỗi class có `ToSaveJson()`, `ToAnalytics()`, `ToUIModel()`, `Validate()`. Refactor sang Visitor. Sau đó cân nhắc lại: pattern matching có đủ không?

**Bài 3: kiểm tra khả năng mở rộng.** (a) Thêm thao tác `MinimapIconVisitor`: bao nhiêu file thay đổi? (b) Thêm loại phần tử `Teleporter`: bao nhiêu file thay đổi? Ghi lại con số và giải thích bằng Expression Problem.

**Bài 4: giải bằng cách khác.** Giải bài validate level bằng (1) method ảo `Validate()` trong mỗi class, (2) `switch` theo kiểu, (3) Visitor. Lập bảng so sánh: số file sửa khi thêm thao tác, khi thêm loại, an toàn compile-time, độ dễ đọc.

**Bài 5: tìm trong dự án của bạn.** Tìm chuỗi `if (x is A) ... else if (x is B) ...` lặp lại ở nhiều nơi trên cùng một hệ phân cấp. Tìm class gameplay chứa code `#if UNITY_EDITOR` chỉ để phục vụ tool. Đó là ứng viên cho Visitor (hoặc pattern matching tập trung).

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Vì thêm thao tác mới trên nhiều loại phần tử buộc sửa mọi class, làm class phình to và lẫn trách nhiệm |
| **What** | Gom mỗi thao tác vào một class visitor có method cho từng loại phần tử; phần tử chỉ có `Accept` |
| **How** | Double dispatch: `element.Accept(v)` → `v.Visit(this)`; overload theo kiểu tĩnh của `this` chọn đúng method |
| **When** | Tập loại phần tử ổn định, nhiều thao tác tăng dần (AST, tooling, export). **Không** dùng khi loại thay đổi thường xuyên hoặc ít thao tác |
| **Trade-off** | Được: thêm thao tác dễ, code gom theo thao tác, compiler kiểm tra đủ loại. Mất: thêm loại khó, phức tạp, phần tử phải lộ dữ liệu |
