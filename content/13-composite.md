---
title: Composite
slug: composite
kind: pattern
order: 13
stage: Chặng 4 — Tổ chức hệ thống lớn
category: Structural
difficulty: 3
frequency: Trung bình
tagline: Tổ chức object thành cấu trúc cây và cho phép client đối xử với object đơn lẻ và nhóm object theo cùng một cách.
unity: Túi đồ lồng túi, nhóm unit RTS, hiệu ứng kỹ năng ghép, Behaviour Tree, chính Transform hierarchy
---

# Composite Pattern

> **Intent:** Tổ chức các object thành **cấu trúc cây** để biểu diễn quan hệ **bộ phận – toàn thể** (part–whole). Composite cho phép client **đối xử với object đơn lẻ và tổ hợp object theo cùng một cách**.

<div class="key-box">

**Một câu để nhớ:** *"Một cái và một nhóm trông giống hệt nhau." Hỏi một món đồ "nặng bao nhiêu?" hay hỏi một cái túi chứa 10 món đồ và 2 túi con "nặng bao nhiêu?", câu hỏi và cách gọi đều giống nhau.*

**Ẩn dụ đời thường:** Quân đội. Tướng ra lệnh "tiến lên" cho một sư đoàn. Sư đoàn chuyển lệnh cho các trung đoàn, trung đoàn chuyển cho các đại đội… cho tới từng người lính. Tướng không cần biết đang ra lệnh cho 1 người hay 10.000 người.

</div>

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

Game sinh tồn có **túi đồ**. Túi chứa **vật phẩm** và **túi con** (túi thuốc, hộp đạn), túi con lại chứa túi con nữa. Người chơi bị giới hạn **tổng trọng lượng**. Code ban đầu:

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

Rồi thêm yêu cầu:

- Có **"Túi không đáy"**: trọng lượng đồ bên trong chỉ tính 50%.
- Có **"Hộp đạn"**: chứa được nhiều viên đạn, tính theo số lượng.
- UI cần **hiển thị cây** có thể mở rộng hoặc thu gọn.
- Có **"Vũ khí có phụ kiện"** (súng gắn ống ngắm, băng đạn), và vũ khí **cũng là một vật chứa**.

**Code thông thường gãy ở đâu?**

| Vấn đề | Hậu quả thực tế |
|---|---|
| **Client phải phân biệt "lá" và "nhánh"** | Mọi hàm đều có hai vòng lặp: một cho `items`, một cho `bags` |
| **Đệ quy bị copy ở mọi thao tác** | `TotalWeight`, `TotalValue`, `Find`, `Count`, `Sort`… mỗi cái một bản |
| **Thêm loại vật chứa mới phải sửa mọi hàm** | Túi không đáy, hộp đạn, vũ khí có phụ kiện → thêm `if (bag is BottomlessBag)` vào từng hàm |
| **Không có kiểu chung** | Không thể có `List<???>` chứa cả item lẫn bag. Kéo thả trong UI phải xử lý hai trường hợp |

> [!NOTE]
> Mùi code cần nhận ra: dữ liệu có **dạng cây** (thứ chứa thứ), và code **phân biệt "đơn lẻ" với "nhóm"** ở mọi nơi bằng `if` hoặc hai vòng lặp riêng.

### 2. Solution & Intent: ý tưởng giải quyết

1. Định nghĩa **một interface chung** `IInventoryNode` cho **cả** vật phẩm lẫn vật chứa: `Weight`, `Value`, `Find(name)`.
2. **Leaf** (`Item`) implement trực tiếp: trả về trọng lượng của chính nó.
3. **Composite** (`Bag`) **chứa danh sách `IInventoryNode`** (có thể là item hoặc bag) và implement bằng cách **ủy thác cho các con** rồi tổng hợp kết quả.
4. Client chỉ cần gọi `root.Weight`. Đệ quy diễn ra **tự nhiên** qua đa hình.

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

**Bản chất:** Composite xóa bỏ sự khác biệt giữa "một" và "nhiều" ở **góc nhìn của client**. Mỗi node **tự biết** cách tính của nó, kể cả composite. Thêm loại node mới chỉ là thêm một class.

### 3. Applicability: khi nào nên và không nên dùng

**✅ Nên dùng khi:**

- Dữ liệu hoặc object có **cấu trúc cây** (bộ phận – toàn thể): túi đồ, menu lồng nhau, scene graph, cây kỹ năng, nhóm unit, Behaviour Tree, file/folder.
- Muốn client **đối xử đồng nhất** với một phần tử và một nhóm phần tử.
- Có **nhiều thao tác đệ quy** trên cây (tính tổng, tìm kiếm, vẽ, áp dụng hiệu ứng).

**❌ Không nên dùng khi:**

- Cấu trúc **phẳng** (danh sách) hoặc chỉ sâu **một cấp cố định**. Một `List<T>` là đủ.
- Lá và nhánh có **hành vi rất khác nhau**, buộc interface chung phải có nhiều method "không áp dụng được" cho một bên (vi phạm Interface Segregation và Liskov).
- Cần **ràng buộc chặt** loại con (túi thuốc chỉ chứa thuốc). Composite tổng quát khó đảm bảo điều đó bằng kiểu, phải kiểm tra lúc runtime.

> [!TIP]
> **"Túi đồ chỉ có một cấp (không có túi con) thì có cần Composite không?"** Không. `List<Item>` và `items.Sum(i => i.weight)` là xong. Composite chỉ có giá trị khi có **lồng nhau với độ sâu tùy ý**, hoặc khi bạn muốn **"một nhóm" dùng được ở mọi nơi "một cái" được dùng** (VD: một nhóm hiệu ứng truyền vào chỗ nhận một hiệu ứng).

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
| **Component** (interface) | Khai báo thao tác chung cho cả lá và nhánh | `IInventoryNode` |
| **Leaf** | Phần tử không có con, làm việc thật | `Item` |
| **Composite** | Chứa con (kiểu `IComponent`). Thực hiện thao tác bằng cách **ủy thác cho các con** và tổng hợp | `Bag`, `BottomlessBag`, `AmmoBox` |
| **Client** | Làm việc với mọi node qua `IComponent` | `Inventory`, UI |

**Mũi tên đặc trưng:** `Composite o--> IComponent`. Composite chứa **interface**, không chứa `Leaf`, nên composite chứa được composite. Đó là nguồn gốc của cấu trúc cây đệ quy.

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
> Để ý `CanPickUp(IInventoryNode thing)`: nhặt **một thanh kiếm** hay nhặt **cả một cái túi đầy đồ** đều dùng chung một hàm. Đó là sức mạnh của Composite: **mọi API nhận "một cái" tự động nhận được "một nhóm"**.

#### Hai cách thiết kế interface: "Transparency" vs "Safety"

| | **Transparent** (GoF) | **Safe** |
|---|---|---|
| `Add/Remove/GetChildren` khai báo ở | **Component** (cả Leaf cũng có) | **Chỉ Composite** |
| Ưu điểm | Client hoàn toàn đồng nhất, không cần cast | Không thể gọi `Add` lên Leaf |
| Nhược điểm | Leaf phải implement `Add` vô nghĩa (ném exception hoặc bỏ qua) → vi phạm Liskov | Client muốn thêm con phải kiểm tra `node is Bag` |
| Ví dụ ở trên | | ✅ chọn cách này |

Mình thường chọn **Safe**: thao tác *đọc/tính toán* (Weight, Find, Draw) nằm ở interface chung, còn thao tác *quản lý con* chỉ nằm ở composite.

### 6. Refactoring: từ phân biệt lá/nhánh sang Composite

**Bước 0: nhận diện.** Mọi hàm trong `Inventory` có cùng dạng: `foreach items… foreach bags… đệ quy`. Hai kiểu `Item` và `Bag` không có kiểu chung.

**Bước 1: tìm thao tác chung.** Cả item lẫn bag đều cần trả lời: nặng bao nhiêu? giá trị bao nhiêu? có phải thứ tôi tìm không? Từ đó ra `IInventoryNode`.

> **Vì sao cần interface chung?** Để `Bag` chứa **một danh sách duy nhất** `List<IInventoryNode>` (thay vì hai list `items` và `bags`), và để client gọi `node.Weight` mà không cần biết loại. Thiếu interface chung thì `if (x is Bag)` sẽ tồn tại mãi.

**Bước 2: gộp hai danh sách con thành một** `List<IInventoryNode>`.

**Bước 3: chuyển logic tính toán vào từng class.** `TotalWeight(bag)` trong `Inventory` trở thành property `Weight` của **mỗi** node.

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

> **Vì sao tách logic vào từng class?** Vì "cách tính trọng lượng của túi không đáy" là **kiến thức của túi không đáy**, nên nó phải nằm trong class đó. Thêm `AmmoBox` với cách tính riêng thì chỉ cần tạo một class, `Inventory` không đổi.

**Bước 4: xóa các hàm đệ quy thủ công** trong `Inventory`.

**Bước 5: kiểm tra.** Thêm "Súng có phụ kiện" (vũ khí là một composite chứa ống ngắm, băng đạn): tạo `Weapon : Bag` (hoặc class composite riêng). UI, hàm tính trọng lượng, giới hạn mang vác đều hoạt động ngay mà không cần sửa.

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

Kết hợp với `[SerializeReference] List<IEffect>`, designer có thể **lắp ráp kỹ năng trong Inspector**.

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
> `Selector` ở trên được đơn giản hóa (không nhớ con nào đang `Running`). Behaviour Tree trong production có thêm decorator node (Inverter, Repeater), blackboard và cơ chế abort. Nhưng xương sống của nó chính là Composite.

#### Composite có sẵn trong Unity

- **`Transform` hierarchy**: di chuyển cha thì mọi con đi theo. `GetComponentsInChildren<T>()` duyệt cây.
- **UI `RectTransform`** + Layout Group: nhóm layout chứa phần tử hoặc nhóm layout khác.
- **`CanvasGroup`**: đặt `alpha` hoặc `interactable` cho cả một nhánh cây UI.

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **Client đơn giản**: không phân biệt một và nhiều | **Interface chung có thể quá tổng quát**: khó ràng buộc loại con (túi thuốc chỉ chứa thuốc) |
| **Open/Closed**: thêm loại node mới không sửa client | Cách "transparent" buộc Leaf có `Add/Remove` vô nghĩa (vi phạm Liskov) |
| **Đệ quy tự nhiên** qua đa hình, không phải copy | **Hiệu năng**: thao tác như `Weight` tính lại cả cây mỗi lần gọi (cần cache nếu cây lớn) |
| Dễ xây cấu trúc phức tạp từ phần nhỏ (kỹ năng ghép, đội hình lồng nhau) | **Khó debug** cây sâu. Nguy cơ **vòng lặp** (A chứa B chứa A) |
| | Thứ tự duyệt con có thể ảnh hưởng kết quả |

### 9. Common Mistakes: lỗi thường gặp

**❌ 1. Client vẫn kiểm tra kiểu.** `if (node is Bag bag) { foreach (var c in bag.Children) ... }` trong client khi chỉ cần tính tổng. ✅ Thêm thao tác vào interface, để node tự làm.

**❌ 2. Không chặn vòng lặp.** Kéo túi A vào túi B đang nằm trong túi A, và `Weight` đệ quy vô hạn dẫn tới `StackOverflowException`, crash cả Editor. ✅ Kiểm tra "là tổ tiên của mình không?" trong `Add`.

**❌ 3. Tính lại cả cây mỗi frame.** UI gọi `backpack.Weight` trong `Update` của 50 slot, mỗi lần duyệt cả cây. ✅ Cache giá trị, và **đánh dấu dirty** khi cây thay đổi (con báo cha, cha báo lên tới gốc).

**❌ 4. Leaf có `Add` ném exception** (kiểu transparent), rồi client gọi nhầm và crash lúc runtime. ✅ Dùng kiểu Safe, hoặc cho Leaf trả về `false`.

**❌ 5. Con không biết cha khi cần.** UI cần "di chuyển item lên túi cha", hoặc cần báo dirty lên trên. ✅ Thêm tham chiếu `Parent` (và cập nhật nó cẩn thận khi Add/Remove).

**❌ 6. Dùng Composite cho dữ liệu phẳng.** Danh sách 30 item không lồng nhau mà vẫn tạo `Bag`, `IInventoryNode`… ✅ `List<Item>` là đủ.

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Composite thể hiện nó thế nào |
|---|---|
| **Open/Closed (O)** | Thêm loại lá hoặc nhánh mới, client không đổi |
| **Liskov Substitution (L)** | Composite thay được Leaf ở mọi chỗ (cần cẩn thận với kiểu transparent) |
| **Single Responsibility (S)** | Mỗi node biết cách tính của chính nó |
| **Polymorphism thay cho điều kiện** | Bỏ `if (x is Bag)` bằng lời gọi đa hình |
| **Recursive composition** | Cấu trúc lớn được ghép từ cấu trúc nhỏ cùng kiểu |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

**a) Transparent vs Safe.** Xem bảng ở mục 5.

**b) Composite có tham chiếu cha.** Hỗ trợ đi ngược lên (đường dẫn "Ba lô > Túi thuốc > Bình máu", báo dirty lên gốc).

**c) Composite có cache + dirty flag.**

```csharp
private float _cachedWeight; private bool _dirty = true;
public float Weight { get { if (_dirty) { _cachedWeight = Recalculate(); _dirty = false; } return _cachedWeight; } }
public void MarkDirty() { _dirty = true; Parent?.MarkDirty(); }   // gọi khi Add/Remove/đổi số lượng
```

**d) Composite dạng ScriptableObject / `[SerializeReference]`.** Designer lắp kỹ năng (`CompositeEffect`) hoặc cây AI trong Inspector, kéo thả node.

**e) Composite với thứ tự hoặc chính sách tổng hợp khác nhau.** `Sequence` (lần lượt, dừng khi lỗi), `Parallel` (tất cả cùng lúc), `Random` (chọn một con ngẫu nhiên). Đây chính là các composite node của Behaviour Tree.

**f) Flyweight leaf.** Hàng nghìn lá giống nhau (đạn trong hộp, tile trong map) dùng chung dữ liệu, kết hợp với Flyweight.

### 12. Related Patterns: phân biệt theo Intent

#### Composite vs Decorator

| Tiêu chí | Composite | Decorator |
|---|---|---|
| **Intent** | Biểu diễn **bộ phận – toàn thể**, đối xử nhóm như một | **Thêm hành vi** cho một object |
| **Số con** | **Nhiều** | **Một** (wrappee) |
| **Thao tác** | **Tổng hợp** kết quả từ các con (tổng, duyệt, phát cho tất cả) | **Làm thêm** rồi chuyển tiếp |
| **Ví dụ** | Túi chứa nhiều đồ, kỹ năng gồm nhiều hiệu ứng | Vũ khí + lửa + bắn đôi |

Hai pattern **có cấu trúc đệ quy giống nhau** và thường dùng cùng nhau: một decorator bọc một composite, hoặc một composite chứa các object đã được decorate.

#### Composite vs Iterator

**Composite** định nghĩa **cấu trúc** cây. **Iterator** định nghĩa **cách duyệt** một cấu trúc. Thường đi cùng nhau: một iterator duyệt cây composite theo chiều sâu hoặc chiều rộng.

#### Composite vs Visitor

Muốn thêm **thao tác mới** trên cây (xuất JSON, tính thuế, vẽ UI) mà **không sửa** các class node, hãy dùng **Visitor** (bài 23) đi qua cây Composite. Composite giúp **dễ thêm loại node**, Visitor giúp **dễ thêm thao tác**.

#### Composite vs Chain of Responsibility

Trong cây Composite, một request có thể **đi ngược từ lá lên gốc** qua tham chiếu cha. Đó chính là Chain of Responsibility (VD: sự kiện click nổi bọt từ nút lên panel lên canvas).

#### Composite vs Flyweight

Lá của Composite có thể là flyweight để tiết kiệm bộ nhớ (nhưng khi đó lá không thể giữ tham chiếu cha riêng).

### 13. Pattern Combination: kết hợp với pattern khác

- **Composite + Iterator:** duyệt cây theo nhiều cách (DFS, BFS, chỉ lá).
- **Composite + Visitor:** thêm thao tác mới cho cây mà không sửa node.
- **Composite + Decorator:** decorate một nhánh của cây.
- **Composite + Command:** `MacroCommand` là một composite của command (bài 04).
- **Composite + Builder:** builder dựng cây phức tạp (bài 15: dựng Behaviour Tree bằng fluent builder).
- **Composite + Chain of Responsibility:** sự kiện nổi bọt từ lá lên gốc.
- **Composite + Prototype:** clone cả một nhánh cây (copy cả túi đồ với mọi thứ bên trong).

```mermaid
flowchart LR
    B[TreeBuilder] -->|dựng| C[Cây Composite]
    V[Visitor: ExportJson / DrawUI] -->|đi qua| C
    I[Iterator: DFS] -->|duyệt| C
```

---

## Bài tập thực hành

**Bài 1: tự triển khai.** Viết hệ thống **menu cài đặt lồng nhau**: `IMenuEntry { string Label; void Render(int indent); }`, leaf là `ToggleEntry`, `SliderEntry`, composite là `SubMenu`. Hỗ trợ "Reset to default" cho cả cây hoặc một nhánh. Không nhìn code mẫu.

<details>
<summary>Xem gợi ý</summary>

- `ResetToDefault()` nằm trong interface chung. Leaf reset giá trị của nó, `SubMenu` gọi cho mọi con.
- Thử thêm `SearchEntry(string keyword)` trả về mọi entry khớp, ở bất kỳ độ sâu nào.

</details>

**Bài 2: refactor.** Code hiện tại có `ApplyBuff(Unit u)` và `ApplyBuffToGroup(List<Unit> units)` và `ApplyBuffToArmy(List<List<Unit>> squads)`, logic giống nhau với số vòng lặp khác nhau. Refactor bằng Composite (`IBuffTarget`).

<details>
<summary>Xem gợi ý</summary>

`Unit : IBuffTarget`, `Group : IBuffTarget` (chứa `List<IBuffTarget>`). Còn đúng một hàm `ApplyBuff(IBuffTarget t)`. Army chỉ là một Group chứa các Group.

</details>

**Bài 3: kiểm tra khả năng mở rộng.** Thêm vào ví dụ túi đồ (mục 5): (a) `CursedBag`, mọi thứ bên trong nặng gấp đôi; (b) `Weapon` có slot phụ kiện (là composite); (c) cache trọng lượng với dirty flag. Đếm số dòng thay đổi trong `InventoryController`.

**Bài 4: giải bằng cách khác.** Làm bài 2 **không có Composite**, chỉ bằng `IEnumerable<Unit>` và LINQ `SelectMany` để làm phẳng. Khi nào cách "làm phẳng" tốt hơn? Khi nào cấu trúc cây cần thiết (gợi ý: đội hình, tham chiếu cha, buff áp dụng khác nhau theo cấp)?

**Bài 5: tìm trong dự án của bạn.** Tìm các hàm có hai phiên bản, kiểu "một cái" và "nhiều cái" (`DoX(item)` và `DoXAll(items)`), hoặc có đệ quy thủ công trên dữ liệu lồng nhau. Đó là ứng viên Composite.

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Vì dữ liệu dạng cây khiến client phải phân biệt lá và nhánh ở mọi thao tác, copy đệ quy khắp nơi, và sửa mọi hàm khi thêm loại node |
| **What** | Cấu trúc cây trong đó lá và nhánh có cùng interface. Client đối xử một và nhiều như nhau |
| **How** | Interface chung. Leaf làm việc thật. Composite chứa `List<IComponent>`, ủy thác cho các con và tổng hợp kết quả |
| **When** | Cấu trúc bộ phận – toàn thể lồng nhau tùy ý, nhiều thao tác đệ quy. **Không** dùng cho dữ liệu phẳng hoặc khi lá và nhánh khác nhau quá nhiều |
| **Trade-off** | Được: client đơn giản, dễ thêm loại node, đệ quy tự nhiên. Mất: interface quá tổng quát, khó ràng buộc loại con, nguy cơ vòng lặp và chi phí tính lại |
