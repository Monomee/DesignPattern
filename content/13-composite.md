---
title: Composite
slug: composite
kind: pattern
order: 13
stage: Chặng 4 — Tổ chức hệ thống lớn
category: Structural
difficulty: 3
frequency: Trung bình
hook: Dùng nhóm và đơn lẻ như nhau
tagline: Tổ chức object thành cấu trúc cây và cho phép client đối xử với object đơn lẻ và nhóm object theo cùng một cách.
unity: Túi đồ lồng túi, nhóm unit RTS, hiệu ứng kỹ năng ghép, Behaviour Tree, chính Transform hierarchy
---

# Composite Pattern

<div class="key-box">

**Một cái và một nhóm trông giống hệt nhau.** Hỏi một món đồ, hay một cái túi chứa 10 món và 2 túi con, "nặng bao nhiêu?" đều gọi cùng một cách.

**Ví dụ đời thường:** tướng ra lệnh "tiến lên" cho sư đoàn, sư đoàn chuyển cho trung đoàn, cứ thế tới từng người lính. Tướng không cần biết mình đang ra lệnh cho 1 hay 10.000 người.

</div>

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

Túi đồ chứa **vật phẩm** và **túi con**, túi con lại chứa túi con nữa. Cần giới hạn **tổng trọng lượng**:

```csharp
public class Item { public string name; public float weight; public int value; }

public class Bag
{
    public float selfWeight;
    public List<Item> items = new();
    public List<Bag> bags = new();      // túi con
}

public class Inventory
{
    public float TotalWeight(Bag bag)
    {
        float w = bag.selfWeight;
        foreach (var item in bag.items) w += item.weight;
        foreach (var sub in bag.bags) w += TotalWeight(sub);   // đệ quy thủ công
        return w;
    }

    public int TotalValue(Bag bag)
    {
        int v = 0;
        foreach (var item in bag.items) v += item.value;
        foreach (var sub in bag.bags) v += TotalValue(sub);    // lại đệ quy y hệt
        return v;
    }

    public Item FindByName(Bag bag, string name) { /* lại vòng lặp đôi + đệ quy y hệt */ return null; }
}
```

Rồi thêm: **Túi không đáy** (đồ bên trong chỉ tính 50%), **Hộp đạn** (tính theo số lượng), UI **hiển thị cây**, và **vũ khí có phụ kiện** (vũ khí cũng là vật chứa).

**Gãy ở đâu?**

| Vấn đề | Hậu quả |
|---|---|
| **Client phải phân biệt lá và nhánh** | Hàm nào cũng hai vòng lặp: `items` và `bags` |
| **Đệ quy bị copy** | `TotalWeight`, `TotalValue`, `Find`, `Count`… mỗi cái một bản |
| **Thêm loại vật chứa phải sửa mọi hàm** | `if (bag is BottomlessBag)` ở khắp nơi |
| **Không có kiểu chung** | Không có list nào chứa được cả item lẫn bag |

> [!NOTE]
> Mùi code: dữ liệu **dạng cây** (thứ chứa thứ), và code **phân biệt "đơn lẻ" với "nhóm"** ở mọi nơi.

### 2. Solution & Intent: ý tưởng giải quyết

1. **Một interface chung** `IInventoryNode` cho **cả** vật phẩm lẫn vật chứa.
2. **Leaf** (`Item`) trả về trọng lượng của chính nó.
3. **Composite** (`Bag`) chứa danh sách `IInventoryNode`, **hỏi từng con** rồi cộng lại.
4. Client chỉ gọi `root.Weight`.

```mermaid
flowchart TB
    R["🎒 Ba lô (Composite)<br/>Weight = 1 + Σ con"] --> I1["🗡️ Kiếm (Leaf) 3kg"]
    R --> B1["💊 Túi thuốc (Composite)"]
    R --> B2["♾️ Túi không đáy (Composite)<br/>Weight = 0.5 + 50% Σ con"]
    B1 --> I2["🧪 Bình máu 0.3kg"]
    B1 --> I3["🧪 Bình mana 0.3kg"]
    B2 --> I4["🪨 Đá 10kg"]
    B2 --> B3["📦 Hộp đạn (Composite)"]
    B3 --> I5["• Đạn x60"]
```

**Bản chất:** với client, **không còn khác biệt giữa "một" và "nhiều"**. Mỗi node **tự biết** cách tính của nó.

### 3. Applicability: khi nào nên và không nên dùng

<div class="cols">
<div>

**✅ Nên dùng**

- **Cấu trúc cây**: túi đồ, menu lồng nhau, scene graph, cây kỹ năng, Behaviour Tree
- Đối xử **như nhau** với một phần tử và một nhóm
- **Nhiều thao tác đệ quy** trên cây

</div>
<div>

**❌ Không nên**

- Dữ liệu **phẳng** hoặc chỉ một cấp: `List<T>` là đủ
- Lá và nhánh **hành vi quá khác nhau**, interface chung đầy method vô nghĩa
- Cần **ràng buộc chặt** loại con (túi thuốc chỉ chứa thuốc): phải kiểm tra lúc runtime

</div>
</div>

> [!TIP]
> Túi không có túi con thì **không cần**: `items.Sum(i => i.weight)` là xong. Composite đáng giá khi **lồng nhau tùy ý**, hoặc khi muốn **"một nhóm" dùng được ở mọi chỗ nhận "một cái"**.

---

## Giai đoạn 2 — How

### 4. Structure: cấu trúc tổng quát

```mermaid
classDiagram
    class IComponent {
        <<interface>>
        +Operation()
    }
    class Leaf {
        +Operation()
    }
    class Composite {
        -List~IComponent~ children
        +Add(IComponent c)
        +Remove(IComponent c)
        +GetChildren()
        +Operation()
    }
    class Client
    IComponent <|.. Leaf
    IComponent <|.. Composite
    Composite o--> "0..*" IComponent : children
    Client --> IComponent
```

| Vai trò | Trách nhiệm | Trong ví dụ |
|---|---|---|
| **Component** | Thao tác chung cho lá và nhánh | `IInventoryNode` |
| **Leaf** | Không có con, làm việc thật | `Item`, `StackItem` |
| **Composite** | Chứa con, **ủy thác cho các con** rồi tổng hợp | `Bag`, `BottomlessBag` |
| **Client** | Làm việc với mọi node qua interface | `InventoryController`, UI |

**Dấu hiệu nhận biết:** Composite chứa **interface**, không chứa `Leaf`. Nhờ vậy composite chứa được composite.

### 5. Implementation: triển khai trong Unity

```csharp
// ===== Component =====
public interface IInventoryNode
{
    string Name { get; }
    float Weight { get; }
    int Value { get; }
    IInventoryNode Find(string name);
    void Accept(System.Action<IInventoryNode, int> visit, int depth = 0);   // duyệt cây (dùng cho UI)
}

// ===== Leaf =====
public class Item : IInventoryNode
{
    public string Name { get; }
    public float Weight { get; }
    public int Value { get; }
    public Item(string name, float weight, int value) { Name = name; Weight = weight; Value = value; }

    public IInventoryNode Find(string name) => Name == name ? this : null;
    public void Accept(System.Action<IInventoryNode, int> visit, int depth = 0) => visit(this, depth);
}

// ===== Leaf có số lượng =====
public class StackItem : IInventoryNode
{
    public string Name { get; }
    public int Count { get; set; }
    private readonly float _unitWeight; private readonly int _unitValue;
    public StackItem(string name, int count, float unitWeight, int unitValue) { Name = name; Count = count; _unitWeight = unitWeight; _unitValue = unitValue; }

    public float Weight => Count * _unitWeight;
    public int Value => Count * _unitValue;
    public IInventoryNode Find(string name) => Name == name ? this : null;
    public void Accept(System.Action<IInventoryNode, int> visit, int depth = 0) => visit(this, depth);
}
```

```csharp
// ===== Composite =====
public class Bag : IInventoryNode
{
    public string Name { get; }
    protected readonly float selfWeight;
    protected readonly int capacity;
    private readonly List<IInventoryNode> _children = new();
    public IReadOnlyList<IInventoryNode> Children => _children;

    public Bag(string name, float selfWeight, int capacity) { Name = name; this.selfWeight = selfWeight; this.capacity = capacity; }

    public bool Add(IInventoryNode node)
    {
        if (node == this || _children.Count >= capacity) return false;
        if (node is Bag b && b.ContainsNode(this)) return false;   // chặn vòng lặp: túi A chứa túi B chứa túi A
        _children.Add(node);
        return true;
    }
    public bool Remove(IInventoryNode node) => _children.Remove(node);

    // Thao tác = ủy thác cho con + tổng hợp. Không cần biết con là Item, Bag hay thứ gì khác.
    public virtual float Weight
    {
        get { float w = selfWeight; foreach (var c in _children) w += c.Weight; return w; }
    }
    public int Value { get { int v = 0; foreach (var c in _children) v += c.Value; return v; } }

    public IInventoryNode Find(string name)
    {
        if (Name == name) return this;
        foreach (var c in _children) { var hit = c.Find(name); if (hit != null) return hit; }
        return null;
    }

    public void Accept(System.Action<IInventoryNode, int> visit, int depth = 0)
    {
        visit(this, depth);
        foreach (var c in _children) c.Accept(visit, depth + 1);
    }

    public bool ContainsNode(IInventoryNode target)   // so sánh theo tham chiếu, ở mọi độ sâu
    {
        foreach (var c in _children)
            if (c == target || (c is Bag b && b.ContainsNode(target))) return true;
        return false;
    }
}

// ===== Composite đặc biệt: chỉ override phần khác biệt =====
public class BottomlessBag : Bag
{
    public BottomlessBag(string name) : base(name, 0.5f, 50) { }
    public override float Weight
    {
        get { float inner = 0; foreach (var c in Children) inner += c.Weight; return selfWeight + inner * 0.5f; }
    }
}
```

```csharp
// ===== Client: không bao giờ hỏi "đây là item hay bag?" =====
public class InventoryController : MonoBehaviour
{
    [SerializeField] private float maxWeight = 40f;
    private Bag _backpack;

    void Start()
    {
        _backpack = new Bag("Ba lô", 1f, 20);
        _backpack.Add(new Item("Kiếm", 3f, 150));
        var potions = new Bag("Túi thuốc", 0.2f, 10);
        potions.Add(new StackItem("Bình máu", 5, 0.3f, 25));
        _backpack.Add(potions);
        var magic = new BottomlessBag("Túi không đáy");
        magic.Add(new Item("Đá", 10f, 1));
        _backpack.Add(magic);

        Debug.Log($"Tổng: {_backpack.Weight}kg, {_backpack.Value} vàng");   // một lời gọi, đệ quy tự nhiên
        _backpack.Accept((node, depth) => Debug.Log($"{new string(' ', depth * 2)}- {node.Name} ({node.Weight:0.0}kg)"));
    }

    public bool CanPickUp(IInventoryNode thing) => _backpack.Weight + thing.Weight <= maxWeight;   // thing có thể là cả một túi!
}
```

> [!IMPORTANT]
> `CanPickUp(IInventoryNode thing)` dùng cho **một thanh kiếm** lẫn **cả túi đầy đồ**. Mọi API nhận "một cái" tự động nhận được "một nhóm".

#### Transparency vs Safety: đặt `Add/Remove` ở đâu?

| | **Transparent** (GoF) | **Safe** |
|---|---|---|
| **Khai báo ở** | **Component**, Leaf cũng có | **Chỉ Composite** |
| **Được** | Client đồng nhất, không cần cast | Không thể gọi `Add` lên Leaf |
| **Mất** | Leaf có `Add` vô nghĩa, vi phạm Liskov | Muốn thêm con phải kiểm tra `node is Bag` |

Ví dụ trên chọn **Safe**: *đọc/tính toán* nằm ở interface chung, *quản lý con* chỉ ở composite.

### 6. Refactoring: từ phân biệt lá/nhánh sang Composite

**Bước 0: nhận diện.** Hàm nào cũng `foreach items… foreach bags… đệ quy`.

**Bước 1: tìm thao tác chung.** Nặng bao nhiêu? Giá trị bao nhiêu? Có phải thứ tôi tìm? Đó là `IInventoryNode`.

**Bước 2: gộp `items` và `bags`** thành một `List<IInventoryNode>`.

**Bước 3: chuyển phép tính vào từng class:**

<div class="ba">
<div class="before">
<div class="ba-title">Before: client làm đệ quy thủ công</div>

```csharp
float TotalWeight(Bag bag)
{
    float w = bag.selfWeight;
    foreach (var i in bag.items) w += i.weight;
    foreach (var b in bag.bags) w += TotalWeight(b);
    return w;
}
// + TotalValue, Find, Count... cùng một kiểu
// + if (bag is BottomlessBag) ở mọi hàm
```

</div>
<div class="after">
<div class="ba-title">After: mỗi node tự tính</div>

```csharp
// Item:          Weight => weight;
// Bag:           Weight => self + Σ child.Weight;
// BottomlessBag: Weight => self + 0.5 * Σ child.Weight;

float total = backpack.Weight;   // client: 1 dòng
```

</div>
</div>

<details>
<summary>Vì sao cần interface và tách vào từng class?</summary>

- **Interface chung:** để `Bag` có **một danh sách duy nhất**, client gọi `node.Weight` không cần biết loại. Thiếu nó thì `if (x is Bag)` tồn tại mãi.
- **Tách class:** "cách tính của túi không đáy" là **kiến thức của túi không đáy**. Thêm `AmmoBox` chỉ là thêm một class.

</details>

**Bước 4: xóa các hàm đệ quy thủ công.**

**Bước 5: thử thêm "Súng có phụ kiện".** Tạo `Weapon : Bag`. UI, trọng lượng, giới hạn mang vác chạy ngay, không phải sửa.

### 7. Examples: ví dụ minh họa

#### Ví dụ cơ bản: kỹ năng ghép từ nhiều hiệu ứng

```csharp
public interface IEffect { void Apply(Unit caster, Unit target); }

public class DamageEffect : IEffect { public int amount; public void Apply(Unit c, Unit t) => t.TakeDamage(amount); }
public class StunEffect   : IEffect { public float seconds; public void Apply(Unit c, Unit t) => t.Stun(seconds); }
public class HealSelf     : IEffect { public int amount; public void Apply(Unit c, Unit t) => c.Heal(amount); }

public class CompositeEffect : IEffect
{
    private readonly List<IEffect> _effects = new();
    public CompositeEffect Add(IEffect e) { _effects.Add(e); return this; }
    public void Apply(Unit c, Unit t) { foreach (var e in _effects) e.Apply(c, t); }
}

// "Búa sấm": gây 50 damage + choáng 1s + hồi 10 máu cho bản thân
IEffect thunderHammer = new CompositeEffect()
    .Add(new DamageEffect { amount = 50 })
    .Add(new StunEffect { seconds = 1f })
    .Add(new HealSelf { amount = 10 });
// Ở bất kỳ đâu nhận IEffect (vũ khí, bẫy, item) đều dùng được "Búa sấm"
```

Dùng `[SerializeReference] List<IEffect>` thì designer **lắp kỹ năng ngay trong Inspector** (cần custom editor để chọn loại hiệu ứng).

#### Ví dụ thực tế 1: chọn nhóm unit trong RTS

```csharp
public interface ICommandable { void MoveTo(Vector3 p); void Attack(ICommandable target); Vector3 Position { get; } }
public class UnitAgent : MonoBehaviour, ICommandable { /* NavMeshAgent... */ public void MoveTo(Vector3 p) { } public void Attack(ICommandable t) { } public Vector3 Position => transform.position; }

public class Squad : ICommandable
{
    private readonly List<ICommandable> _members = new();
    public void Add(ICommandable m) => _members.Add(m);
    public Vector3 Position { get { var sum = Vector3.zero; foreach (var m in _members) sum += m.Position; return _members.Count > 0 ? sum / _members.Count : sum; } }
    public void MoveTo(Vector3 p)
    {
        // giữ đội hình: mỗi thành viên giữ offset so với tâm
        var center = Position;
        foreach (var m in _members) m.MoveTo(p + (m.Position - center));
    }
    public void Attack(ICommandable target) { foreach (var m in _members) m.Attack(target); }
}
// Kéo chuột chọn 12 lính + 1 đội đã nhóm sẵn (Ctrl+1) → một Squad. Click phải → squad.MoveTo(point).
```

#### Ví dụ thực tế 2: Behaviour Tree là một Composite

```csharp
public enum Status { Success, Failure, Running }
public abstract class BTNode { public abstract Status Tick(); }

public class Sequence : BTNode     // composite: chạy lần lượt, dừng khi có con thất bại
{
    private readonly BTNode[] _children; private int _i;
    public Sequence(params BTNode[] c) => _children = c;
    public override Status Tick()
    {
        for (; _i < _children.Length; _i++)
        {
            var s = _children[_i].Tick();
            if (s != Status.Success) { if (s == Status.Failure) _i = 0; return s; }
        }
        _i = 0; return Status.Success;
    }
}

public class Selector : BTNode     // composite: thử lần lượt, dừng khi có con thành công
{
    private readonly BTNode[] _children;
    public Selector(params BTNode[] c) => _children = c;
    public override Status Tick()
    {
        foreach (var c in _children) { var s = c.Tick(); if (s != Status.Failure) return s; }
        return Status.Failure;
    }
}
// Leaf: IsPlayerVisible, MoveToPlayer, Attack, Patrol…
// var ai = new Selector(new Sequence(new IsPlayerVisible(), new MoveToPlayer(), new Attack()), new Patrol());
```

> [!NOTE]
> `Selector` ở đây được đơn giản hóa, không nhớ con nào đang `Running`. Bản production còn có Inverter, Repeater, blackboard, abort, nhưng xương sống vẫn là Composite.

#### Có sẵn trong Unity

- **`Transform` hierarchy**: di chuyển cha thì con đi theo, `GetComponentsInChildren<T>()` duyệt cây
- **`RectTransform`** + Layout Group: nhóm chứa phần tử hoặc nhóm khác
- **`CanvasGroup`**: đặt `alpha`, `interactable` cho cả một nhánh UI

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **Client đơn giản**: không phân biệt một và nhiều | Khó ràng buộc loại con |
| Thêm loại node không sửa client (OCP) | Kiểu transparent: Leaf có `Add/Remove` vô nghĩa |
| **Đệ quy tự nhiên**, không phải copy | `Weight` tính lại cả cây mỗi lần gọi (cây lớn cần cache) |
| Ghép cấu trúc lớn từ phần nhỏ | Cây sâu khó debug, nguy cơ **vòng lặp** (A chứa B chứa A) |
| | Thứ tự duyệt có thể ảnh hưởng kết quả |

### 9. Common Mistakes: lỗi thường gặp

<details>
<summary>1. Client vẫn kiểm tra kiểu</summary>

`if (node is Bag bag) { foreach (var c in bag.Children) ... }` trong client khi chỉ cần tính tổng. ✅ Thêm thao tác vào interface, để node tự làm.

</details>

<details>
<summary>2. Không chặn vòng lặp</summary>

Kéo túi A vào túi B đang nằm trong túi A, và `Weight` đệ quy vô hạn dẫn tới `StackOverflowException`, crash cả Editor. ✅ Kiểm tra "là tổ tiên của mình không?" trong `Add`.

</details>

<details>
<summary>3. Tính lại cả cây mỗi frame</summary>

UI gọi `backpack.Weight` trong `Update` của 50 slot, mỗi lần duyệt cả cây. ✅ Cache giá trị, và **đánh dấu dirty** khi cây thay đổi (con báo cha, cha báo lên tới gốc).

</details>

<details>
<summary>4. Leaf có <code>Add</code> ném exception</summary>

(kiểu transparent), rồi client gọi nhầm và crash lúc runtime. ✅ Dùng kiểu Safe, hoặc cho Leaf trả về `false`.

</details>

<details>
<summary>5. Con không biết cha khi cần</summary>

UI cần "di chuyển item lên túi cha", hoặc cần báo dirty lên trên. ✅ Thêm tham chiếu `Parent` (và cập nhật nó cẩn thận khi Add/Remove).

</details>

<details>
<summary>6. Dùng Composite cho dữ liệu phẳng</summary>

Danh sách 30 item không lồng nhau mà vẫn tạo `Bag`, `IInventoryNode`… ✅ `List<Item>` là đủ.

</details>

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Thể hiện ở Composite |
|---|---|
| **Open/Closed** | Loại lá, nhánh mới không đổi client |
| **Liskov Substitution** | Composite thay được Leaf ở mọi chỗ (cẩn thận với kiểu transparent) |
| **Single Responsibility** | Mỗi node biết cách tính của mình |
| **Đa hình thay cho điều kiện** | Bỏ `if (x is Bag)` |
| **Recursive composition** | Cấu trúc lớn ghép từ cấu trúc nhỏ cùng kiểu |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

<details>
<summary>a) Transparent vs Safe</summary>

Xem bảng ở mục 5.

</details>

<details>
<summary>b) Composite có tham chiếu cha</summary>

Hỗ trợ đi ngược lên (đường dẫn "Ba lô > Túi thuốc > Bình máu", báo dirty lên gốc).

</details>

<details>
<summary>c) Composite có cache + dirty flag</summary>

```csharp
private float _cachedWeight; private bool _dirty = true;
public float Weight { get { if (_dirty) { _cachedWeight = Recalculate(); _dirty = false; } return _cachedWeight; } }
public void MarkDirty() { _dirty = true; Parent?.MarkDirty(); }   // gọi khi Add/Remove/đổi số lượng
```

</details>

<details>
<summary>d) Composite dạng ScriptableObject / <code>[SerializeReference]</code></summary>

Designer lắp kỹ năng (`CompositeEffect`) hoặc cây AI trong Inspector, kéo thả node.

</details>

<details>
<summary>e) Composite với thứ tự hoặc chính sách tổng hợp khác nhau</summary>

`Sequence` (lần lượt, dừng khi lỗi), `Parallel` (tất cả cùng lúc), `Random` (chọn một con ngẫu nhiên). Đây chính là các composite node của Behaviour Tree.

</details>

<details>
<summary>f) Flyweight leaf</summary>

Hàng nghìn lá giống nhau (đạn trong hộp, tile trong map) dùng chung dữ liệu, kết hợp với Flyweight.

</details>

### 12. Related Patterns: phân biệt theo Intent

#### Composite vs Decorator

| | Composite | Decorator |
|---|---|---|
| **Intent** | Đối xử **nhóm như một** | **Thêm hành vi** cho một object |
| **Số con** | **Nhiều** | **Một** |
| **Thao tác** | **Tổng hợp** kết quả các con | **Làm thêm** rồi chuyển tiếp |
| **Ví dụ** | Túi đồ, kỹ năng nhiều hiệu ứng | Vũ khí + lửa + bắn đôi |

Cùng cấu trúc đệ quy và hay dùng cùng nhau.

#### Các pattern khác

| Pattern | Quan hệ với Composite |
|---|---|
| **Iterator** | Định nghĩa **cách duyệt**, Composite định nghĩa **cấu trúc** |
| **Visitor** | Dễ thêm **thao tác** mà không sửa node. Composite dễ thêm **loại node** ([bài 23](visitor.html)) |
| **Chain of Responsibility** | Request **đi ngược từ lá lên gốc** qua tham chiếu cha, như click nổi bọt trong UI |
| **Flyweight** | Lá có thể là flyweight, nhưng khi đó không giữ được tham chiếu cha riêng |

### 13. Pattern Combination: kết hợp với pattern khác

| Kết hợp | Để làm gì |
|---|---|
| **+ Iterator** | Duyệt cây theo DFS, BFS, hoặc chỉ lá |
| **+ Visitor** | Thêm thao tác mà không sửa node |
| **+ Decorator** | Decorate cả một nhánh |
| **+ Command** | `MacroCommand` là composite của command ([bài 04](command.html)) |
| **+ Builder** | Dựng cây phức tạp như Behaviour Tree ([bài 15](builder.html)) |
| **+ Chain of Responsibility** | Sự kiện nổi bọt từ lá lên gốc |
| **+ Prototype** | Clone cả túi đồ với mọi thứ bên trong |

```mermaid
flowchart LR
    B[TreeBuilder] -->|dựng| C[Cây Composite]
    V[Visitor: ExportJson / DrawUI] -->|đi qua| C
    I[Iterator: DFS] -->|duyệt| C
```

---

## Bài tập thực hành

**Bài 1: tự triển khai.** **Menu cài đặt lồng nhau**: `IMenuEntry { string Label; void Render(int indent); }`, leaf là `ToggleEntry`, `SliderEntry`, composite là `SubMenu`. Có "Reset to default" cho cả cây hoặc một nhánh.

<details>
<summary>Xem gợi ý</summary>

- `ResetToDefault()` nằm ở interface chung. Leaf reset chính nó, `SubMenu` gọi cho mọi con.
- Thử thêm `SearchEntry(string keyword)` trả về mọi entry khớp ở bất kỳ độ sâu nào.

</details>

**Bài 2: refactor.** `ApplyBuff(Unit u)`, `ApplyBuffToGroup(List<Unit> units)`, `ApplyBuffToArmy(List<List<Unit>> squads)` logic giống nhau, chỉ khác số vòng lặp. Dùng Composite (`IBuffTarget`).

<details>
<summary>Xem gợi ý</summary>

`Unit : IBuffTarget`, `Group : IBuffTarget` (chứa `List<IBuffTarget>`). Còn đúng một hàm `ApplyBuff(IBuffTarget t)`. Army là Group chứa các Group.

</details>

**Bài 3: mở rộng.** Thêm vào mục 5: (a) `CursedBag`, đồ bên trong nặng gấp đôi; (b) `Weapon` có slot phụ kiện; (c) cache trọng lượng với dirty flag. `InventoryController` đổi mấy dòng?

**Bài 4: giải cách khác.** Làm bài 2 bằng `IEnumerable<Unit>` và `SelectMany` để làm phẳng. Khi nào làm phẳng tốt hơn? Khi nào cần giữ cây (đội hình, tham chiếu cha, buff khác nhau theo cấp)?

**Bài 5: dự án của bạn.** Tìm hàm có hai phiên bản `DoX(item)` và `DoXAll(items)`, hoặc đệ quy thủ công trên dữ liệu lồng nhau.

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Dữ liệu dạng cây khiến client phân biệt lá và nhánh ở mọi nơi, copy đệ quy, sửa mọi hàm khi thêm loại node |
| **What** | Cây mà lá và nhánh cùng interface, client đối xử một và nhiều như nhau |
| **How** | Leaf làm việc thật. Composite chứa `List<IComponent>`, hỏi từng con rồi tổng hợp |
| **When** | Bộ phận – toàn thể lồng nhau tùy ý, nhiều thao tác đệ quy. Không dùng cho dữ liệu phẳng |
| **Trade-off** | Được: client đơn giản, dễ thêm node. Mất: khó ràng buộc loại con, nguy cơ vòng lặp, chi phí tính lại |
