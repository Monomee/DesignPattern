---
title: Iterator
slug: iterator
kind: pattern
order: 21
stage: Chặng 5 — Bộ GoF còn lại
category: Behavioral
difficulty: 2
frequency: Rất cao (nhưng hầu như luôn dùng sẵn qua foreach / IEnumerable)
tagline: Duyệt qua các phần tử của một tập hợp mà không lộ cấu trúc bên trong của nó.
unity: foreach, IEnumerable/yield return, Coroutine (IEnumerator), duyệt grid, quadtree, inventory
---

# Iterator Pattern

> **Intent:** Cung cấp cách **truy cập tuần tự** các phần tử của một tập hợp (aggregate) **mà không làm lộ cấu trúc bên dưới** của nó (mảng, cây, đồ thị, grid…).

<div class="key-box">

**Một câu để nhớ:** *"Người duyệt chỉ hỏi 'có phần tử tiếp theo không? cho tôi phần tử đó'. Tập hợp bên trong là mảng, cây hay dữ liệu tải dần từ server thì người duyệt không cần biết."*

**Ẩn dụ đời thường:** Nút "bài tiếp theo" trong ứng dụng nghe nhạc. Danh sách phát có thể là thư mục trên máy, playlist trực tuyến hay chế độ trộn ngẫu nhiên. Bạn chỉ bấm "Next".

</div>

> [!NOTE]
> Trong C#, Iterator đã **được tích hợp vào ngôn ngữ**: `IEnumerable<T>`, `IEnumerator<T>`, `foreach` và `yield return`. Bài này giúp bạn hiểu **cơ chế bên dưới**, biết **tự viết** iterator cho cấu trúc dữ liệu của game, và hiểu vì sao **Coroutine của Unity chính là một iterator**.

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

Inventory của bạn được lưu thành **các túi** (bag), mỗi túi là một **grid 2D**, một số ô có thể trống:

```csharp
public class Inventory
{
    public List<Bag> bags = new();         // public để code khác duyệt...
}
public class Bag
{
    public ItemStack[,] slots;             // public luôn...
}
```

Mọi nơi cần duyệt vật phẩm đều viết lại vòng lặp lồng nhau:

```csharp
// UI đếm số bình máu
int count = 0;
foreach (var bag in inventory.bags)
    for (int x = 0; x < bag.slots.GetLength(0); x++)
        for (int y = 0; y < bag.slots.GetLength(1); y++)
            if (bag.slots[x, y] != null && bag.slots[x, y].Item.Id == "potion_hp")
                count += bag.slots[x, y].Count;

// Hệ thống crafting kiểm tra nguyên liệu: copy y chang 3 vòng lặp
// Hệ thống save: copy y chang
// Bán đồ rác hàng loạt: copy y chang, rồi thêm bug sửa collection khi đang duyệt
```

Rồi designer muốn thêm **túi đặc biệt** dạng danh sách (không phải grid), và **kho chung của guild** tải từ server. Mọi vòng lặp trong game phải sửa.

**Code thông thường gãy ở đâu?**

| Vấn đề | Hậu quả thực tế |
|---|---|
| **Lộ cấu trúc bên trong** | `public slots[,]`, client phụ thuộc vào việc dữ liệu là mảng 2D |
| **Vòng lặp bị copy khắp nơi** | Thêm điều kiện "bỏ qua ô bị khóa" phải sửa N chỗ |
| **Đổi cấu trúc dữ liệu thì vỡ mọi client** | Từ grid sang list hoặc từ local sang server đều phải viết lại |
| **Không có nhiều cách duyệt** | Muốn duyệt "theo độ hiếm", "chỉ trang bị", "từ dưới lên" thì mỗi nơi tự lọc |

### 2. Solution & Intent: ý tưởng giải quyết

1. Tách **trách nhiệm duyệt** ra khỏi tập hợp, đưa vào một object **Iterator**.
2. Iterator có interface tối thiểu: **di chuyển tới phần tử tiếp theo** và **lấy phần tử hiện tại**.
3. Tập hợp chỉ cần **tạo iterator** (`GetEnumerator()`); cấu trúc bên trong được **ẩn đi**.
4. Client duyệt bằng interface chung, cụ thể là `foreach`.

```mermaid
flowchart LR
    C[Client<br/>foreach] -- "MoveNext()<br/>Current" --> IT[Iterator]
    IT -. biết cách đi qua .-> AGG
    subgraph AGG[Aggregate: ẩn bên trong]
        B1["Bag 1: grid 4×4"]
        B2["Bag 2: list"]
        B3["Guild storage: server"]
    end
```

Trong C#, iterator chính là `IEnumerator<T>` với `MoveNext()` + `Current`. Và nhờ **`yield return`**, compiler **tự sinh** class iterator (một state machine) cho bạn:

```csharp
public IEnumerable<ItemStack> AllItems()
{
    foreach (var bag in bags)
        foreach (var stack in bag.Stacks())   // mỗi loại túi tự biết cách duyệt mình
            yield return stack;               // "tạm dừng" ở đây, trả một phần tử, lần sau chạy tiếp
}
```

### 3. Applicability: khi nào nên và không nên dùng

**✅ Nên dùng khi:**

- Tập hợp có **cấu trúc phức tạp** (cây, grid, đồ thị, nhiều tầng) mà bạn muốn **ẩn** khỏi client.
- Cần **nhiều cách duyệt** khác nhau trên cùng dữ liệu (BFS/DFS, xoắn ốc, theo lọc).
- Muốn **giảm trùng lặp** code duyệt.
- Muốn **duyệt lười (lazy)**: chỉ tính phần tử khi cần, có thể dừng sớm, hoặc tập hợp **vô hạn** hay **tải dần**.

**❌ Không nên dùng khi:**

- Chỉ là `List<T>` hay mảng đơn giản: `foreach` có sẵn là đủ, đừng tự viết iterator.
- Đoạn code **nóng** (chạy hàng nghìn lần mỗi frame) cần hiệu năng tối đa. `IEnumerable` qua interface có thể cấp phát và gọi ảo; vòng `for` trên mảng nhanh hơn.

> [!TIP]
> **"Chỉ có một List thì có cần Iterator không?"** Bạn **đã** đang dùng nó: `List<T>` có `GetEnumerator()` dạng struct, và `foreach` gọi nó. Câu hỏi thực sự là: *"có nên tự viết `IEnumerable` cho class của mình không?"* Hãy làm khi class có **cấu trúc bên trong cần ẩn** hoặc có **cách duyệt đặc biệt**. Nếu không, trả về `IReadOnlyList<T>` là đủ.

---

## Giai đoạn 2 — How

### 4. Structure: cấu trúc tổng quát

```mermaid
classDiagram
    class IEnumerable~T~ {
        <<interface>>
        +GetEnumerator() IEnumerator~T~
    }
    class IEnumerator~T~ {
        <<interface>>
        +Current T
        +MoveNext() bool
        +Reset()
        +Dispose()
    }
    class Inventory {
        -List~Bag~ bags
        +GetEnumerator() IEnumerator~ItemStack~
    }
    class InventoryEnumerator {
        -Inventory inv
        -int bagIndex, slotIndex
        +Current ItemStack
        +MoveNext() bool
    }
    class Client
    Client --> IEnumerable~T~
    Client --> IEnumerator~T~
    IEnumerable~T~ <|.. Inventory
    IEnumerator~T~ <|.. InventoryEnumerator
    Inventory ..> InventoryEnumerator : tạo
```

| Vai trò GoF | Trong C# | Trong ví dụ |
|---|---|---|
| **Iterator** (interface) | `IEnumerator<T>` | |
| **Concrete Iterator** | class tự viết, hoặc **compiler sinh từ `yield`** | `InventoryEnumerator` |
| **Aggregate** (interface) | `IEnumerable<T>` | |
| **Concrete Aggregate** | class của bạn | `Inventory`, `Bag`, `QuadTree` |
| **Client** | code dùng `foreach`, LINQ | UI, crafting, save |

Iterator **giữ trạng thái duyệt** (đang ở đâu). Nhờ vậy **nhiều iterator có thể duyệt cùng một tập hợp đồng thời**, độc lập nhau.

### 5. Implementation: triển khai trong Unity

#### A. Cách C# hiện đại: `yield return`

```csharp
public interface IBag
{
    IEnumerable<ItemStack> Stacks();          // mỗi loại túi tự biết duyệt chính nó
}

public class GridBag : IBag
{
    private readonly ItemStack[,] _slots;     // private: không ai thấy cấu trúc
    public GridBag(int w, int h) => _slots = new ItemStack[w, h];

    public IEnumerable<ItemStack> Stacks()
    {
        for (int y = 0; y < _slots.GetLength(1); y++)
            for (int x = 0; x < _slots.GetLength(0); x++)
                if (_slots[x, y] != null) yield return _slots[x, y];
    }
}

public class ListBag : IBag
{
    private readonly List<ItemStack> _items = new();
    public IEnumerable<ItemStack> Stacks() => _items;
}

public class Inventory : IEnumerable<ItemStack>
{
    private readonly List<IBag> _bags = new();
    public void AddBag(IBag b) => _bags.Add(b);

    public IEnumerator<ItemStack> GetEnumerator()
    {
        foreach (var bag in _bags)
            foreach (var s in bag.Stacks())
                yield return s;
    }
    System.Collections.IEnumerator System.Collections.IEnumerable.GetEnumerator() => GetEnumerator();

    // Nhiều cách duyệt khác nhau = nhiều method trả IEnumerable
    public IEnumerable<ItemStack> OfCategory(ItemCategory c)
    {
        foreach (var s in this) if (s.Item.Category == c) yield return s;
    }
}
```

Client đơn giản hẳn:

```csharp
int potions = 0;
foreach (var s in inventory) if (s.Item.Id == "potion_hp") potions += s.Count;

// hoặc LINQ (chỉ dùng ngoài vòng lặp nóng, vì LINQ cấp phát):
int potions2 = inventory.Where(s => s.Item.Id == "potion_hp").Sum(s => s.Count);
```

#### B. Iterator tự viết bằng tay để hiểu bên dưới (và tránh cấp phát)

`yield return` sinh ra một **class** nên mỗi lần `foreach` cấp phát một object nhỏ trên heap. Trong đoạn code nóng, có thể viết **struct enumerator** như cách `List<T>` làm:

```csharp
public class EnemyRegistry
{
    private Enemy[] _items = new Enemy[256];
    private int _count;
    public void Add(Enemy e) { if (_count == _items.Length) System.Array.Resize(ref _items, _count * 2); _items[_count++] = e; }

    // foreach chỉ cần một method GetEnumerator() trả về kiểu có MoveNext()/Current (duck typing),
    // không bắt buộc implement IEnumerable. Trả về struct thì không cấp phát.
    public Enumerator GetEnumerator() => new Enumerator(this);

    public struct Enumerator
    {
        private readonly EnemyRegistry _r; private int _i;
        public Enumerator(EnemyRegistry r) { _r = r; _i = -1; }
        public bool MoveNext()
        {
            while (++_i < _r._count)
                if (_r._items[_i] != null && _r._items[_i].IsAlive) return true;   // bỏ qua quái đã chết
            return false;
        }
        public Enemy Current => _r._items[_i];
    }
}

// foreach (var e in registry) ...  → không GC alloc
```

#### C. Duyệt cấu trúc phức tạp: các ô trong bán kính theo vòng xoắn ốc

```csharp
public static class GridWalk
{
    /// Duyệt các ô quanh tâm theo vòng xoắn ốc từ trong ra ngoài, rất tiện cho "tìm ô trống gần nhất".
    public static IEnumerable<Vector2Int> Spiral(Vector2Int center, int maxRadius)
    {
        yield return center;
        for (int r = 1; r <= maxRadius; r++)
        {
            var p = center + new Vector2Int(-r, -r);
            foreach (var dir in new[] { Vector2Int.right, Vector2Int.up, Vector2Int.left, Vector2Int.down })
                for (int i = 0; i < 2 * r; i++) { yield return p; p += dir; }
        }
    }
}

// Tìm ô trống gần nhất để thả vật phẩm, dừng ngay khi tìm thấy (lazy: không tính các vòng ngoài)
foreach (var cell in GridWalk.Spiral(playerCell, 10))
    if (grid.IsFree(cell)) { Drop(item, cell); break; }
```

Đây là điểm mạnh của iterator lười: **thuật toán duyệt** (xoắn ốc) tách khỏi **điều kiện dừng** (ô trống), và không tính thừa.

#### D. Coroutine chính là Iterator

```csharp
IEnumerator Countdown()
{
    for (int i = 3; i > 0; i--)
    {
        label.text = i.ToString();
        yield return new WaitForSeconds(1);   // trả một "phần tử" cho Unity
    }
    label.text = "GO!";
}
```

`StartCoroutine` nhận một `IEnumerator`. Mỗi frame, Unity gọi `MoveNext()`, xem `Current` (`WaitForSeconds`, `null`, `WaitUntil`…) để biết khi nào gọi tiếp. Compiler biến hàm của bạn thành một **state machine** nhớ vị trí đang dừng. Hiểu Iterator giúp bạn hiểu vì sao:

- Biến local trong coroutine **được giữ lại** giữa các frame (chúng trở thành field của state machine).
- `StopCoroutine` chỉ đơn giản là Unity **ngừng gọi `MoveNext()`**. Code sau `yield` không bao giờ chạy, kể cả `finally` không được đảm bảo chạy như bạn nghĩ.

### 6. Refactoring: từ vòng lặp lộ cấu trúc sang Iterator

**Bước 1: tìm mọi chỗ duyệt** `inventory.bags[...].slots[...]` (Find Usages trên field public).

**Bước 2: thêm `GetEnumerator()`/`IEnumerable`** vào aggregate, viết bằng `yield return` với logic duyệt **một lần**.

**Bước 3: thay vòng lặp ở client** bằng `foreach (var s in inventory)`.

**Bước 4: đổi field thành `private`.** Compiler sẽ chỉ ra mọi chỗ còn sót.

**Bước 5: thêm các cách duyệt có tên** (`OfCategory`, `Equipment()`), xóa các bộ lọc copy.

<div class="ba">
<div class="before">
<div class="ba-title">Before: client biết túi là mảng 2D</div>

```csharp
foreach (var bag in inv.bags)
  for (int x = 0; x < bag.slots.GetLength(0); x++)
    for (int y = 0; y < bag.slots.GetLength(1); y++) {
      var s = bag.slots[x, y];
      if (s != null && s.Item.Id == id) n += s.Count;
    }
// copy ở 6 nơi; thêm ListBag → sửa cả 6
```

</div>
<div class="after">
<div class="ba-title">After: client chỉ biết "duyệt được"</div>

```csharp
foreach (var s in inv)
  if (s.Item.Id == id) n += s.Count;

// Inventory.GetEnumerator() là chỗ DUY NHẤT
// biết về bags/slots. Thêm ListBag,
// GuildStorage: không client nào đổi.
```

</div>
</div>

> **Vì sao cần interface (`IEnumerable`, `IBag.Stacks()`)?** Để mỗi loại túi tự định nghĩa cách duyệt của mình, còn `Inventory` và client chỉ biết "đây là thứ duyệt được". Đó là đa hình cho việc duyệt.

> **Vì sao tách logic duyệt ra khỏi client?** Một chỗ duy nhất biết cấu trúc, nên đổi cấu trúc (grid sang list, thêm ô khóa) chỉ sửa một chỗ. Và có thể **đóng gói field** (private) để không ai làm hỏng dữ liệu.

### 7. Examples: ví dụ minh họa

#### Ví dụ cơ bản: duyệt cây Transform theo chiều sâu

```csharp
public static class TransformExt
{
    public static IEnumerable<Transform> DescendantsDepthFirst(this Transform root)
    {
        var stack = new Stack<Transform>();
        stack.Push(root);
        while (stack.Count > 0)
        {
            var t = stack.Pop();
            yield return t;
            for (int i = t.childCount - 1; i >= 0; i--) stack.Push(t.GetChild(i));
        }
    }
}
// foreach (var t in transform.DescendantsDepthFirst()) if (t.CompareTag("Spawn")) ...
```

(Dùng stack tường minh thay vì đệ quy `yield`, vì đệ quy `yield` lồng nhau tạo O(depth) iterator cho mỗi phần tử.)

#### Ví dụ thực tế 1: duyệt quadtree theo vùng

```csharp
public IEnumerable<T> Query(Rect area)
{
    var stack = new Stack<Node>(); stack.Push(_root);
    while (stack.Count > 0)
    {
        var n = stack.Pop();
        if (!n.Bounds.Overlaps(area)) continue;           // bỏ cả nhánh
        foreach (var item in n.Items) if (area.Contains(item.Pos)) yield return item.Value;
        if (n.Children != null) foreach (var c in n.Children) stack.Push(c);
    }
}
```

Client không biết gì về node, bounds hay độ sâu. Client chỉ `foreach (var e in tree.Query(view))`.

#### Ví dụ thực tế 2: phân bổ công việc nặng qua nhiều frame

```csharp
// Iterator cho phép "cắt" thuật toán dài thành nhiều bước nhỏ
IEnumerable<float> BuildNavGraphSteps()
{
    for (int i = 0; i < cells.Length; i++)
    {
        ProcessCell(i);
        if (i % 200 == 0) yield return (float)i / cells.Length;   // báo tiến độ
    }
}

IEnumerator BuildOverFrames()
{
    foreach (var progress in BuildNavGraphSteps())
    {
        loadingBar.value = progress;
        yield return null;          // nhường frame
    }
}
```

#### Iterator có sẵn trong Unity / .NET

- `foreach` trên mọi collection; `IEnumerable<T>`, LINQ (một chuỗi iterator lười).
- `Transform` implement `IEnumerable`: `foreach (Transform child in transform)` (chỉ con trực tiếp).
- Coroutine (`IEnumerator`), `Physics.RaycastNonAlloc` + `for`, kiểu duyệt "không iterator" để tránh cấp phát.

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **Ẩn cấu trúc bên trong**, client không phụ thuộc | **Overkill** cho collection đơn giản |
| **Single Responsibility**: logic duyệt tách khỏi dữ liệu và client | `yield`/interface có thể **cấp phát GC** và chậm hơn `for` trên mảng |
| **Nhiều cách duyệt** trên cùng dữ liệu, **nhiều iterator song song** | **Lazy** gây bất ngờ: code chạy lúc duyệt, không phải lúc gọi method |
| **Lazy**: dừng sớm, tập vô hạn, tải dần | Sửa collection khi đang duyệt gây lỗi hoặc hành vi khó đoán |
| Client code ngắn, đọc như ngôn ngữ tự nhiên | Duyệt nhiều lần một `IEnumerable` lười thì tính lại nhiều lần |

### 9. Common Mistakes: lỗi thường gặp

**❌ 1. Sửa collection trong lúc `foreach`.** `foreach (var e in enemies) if (e.Dead) enemies.Remove(e);` gây `InvalidOperationException: Collection was modified`. ✅ Duyệt ngược bằng `for` và `RemoveAt`, hoặc gom danh sách cần xóa rồi xóa sau, hoặc `RemoveAll(predicate)`.

**❌ 2. Duyệt nhiều lần một IEnumerable lười.** `var visible = enemies.Where(IsVisible);` rồi `visible.Count()` và `foreach (var e in visible)` thì lọc **hai lần**. Nếu nguồn đã thay đổi giữa hai lần, kết quả khác nhau. ✅ `.ToList()` một lần nếu cần dùng nhiều lần (chấp nhận cấp phát), hoặc tính trong một vòng.

**❌ 3. LINQ / yield trong `Update()` của hàng trăm object.** Mỗi frame cấp phát rác và GC spike. ✅ Vòng lặp nóng dùng `for` trên mảng/`List`, hoặc struct enumerator.

**❌ 4. Lộ collection có thể sửa.** Trả về `List<T>` thật thì client `.Clear()` được. ✅ Trả `IReadOnlyList<T>` hoặc `IEnumerable<T>`.

**❌ 5. Hiểu sai thời điểm chạy của `yield`.** Kiểm tra tham số (`if (x == null) throw`) đặt trong hàm `yield` chỉ chạy khi **bắt đầu duyệt**, không phải lúc gọi hàm. ✅ Tách thành hàm công khai kiểm tra tham số + hàm private chứa `yield`.

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Iterator thể hiện nó thế nào |
|---|---|
| **Encapsulation** | Ẩn cấu trúc dữ liệu bên trong |
| **Single Responsibility (S)** | Tập hợp lưu dữ liệu, iterator lo việc duyệt |
| **Open/Closed (O)** | Thêm cách duyệt mới hoặc loại túi mới mà client không đổi |
| **Law of Demeter** | Client không cần `inv.bags[i].slots[x,y]`, chỉ nói chuyện với `inv` |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

**a) External iterator** (client điều khiển: `MoveNext()`, `foreach`) và **Internal iterator** (tập hợp điều khiển, client truyền hàm: `list.ForEach(x => ...)`, `inventory.Each(action)`). Internal dễ dùng hơn nhưng khó dừng sớm hoặc duyệt song song hai tập hợp.

**b) Lazy (yield) và Eager (trả về List).** Lazy tiết kiệm khi dừng sớm; eager an toàn khi nguồn có thể đổi.

**c) Struct enumerator / duck-typed `GetEnumerator`.** Không cấp phát, như `List<T>.Enumerator`. Lưu ý: nếu ép kiểu về `IEnumerable<T>` thì struct bị **boxing** và cấp phát trở lại.

**d) Filtering / transforming iterator.** Iterator bọc iterator khác: `Where`, `Select`, `Take`. Đó là bản chất của LINQ. Mỗi toán tử là một **Decorator cho iterator**.

**e) Async iterator** (`IAsyncEnumerable<T>`, `await foreach`, C# 8). Duyệt dữ liệu tải dần từ server (trang 1, trang 2…). Unity hỗ trợ từ bản có .NET Standard 2.1, hoặc dùng UniTask (`IUniTaskAsyncEnumerable`).

**f) Robust iterator.** Iterator chịu được việc collection bị sửa khi đang duyệt (bằng snapshot hoặc version check). `List<T>` chọn "fail-fast" (ném exception) thay vì cố chịu.

### 12. Related Patterns: phân biệt theo Intent

#### Iterator vs Visitor (so sánh chi tiết)

| Tiêu chí | Iterator | Visitor |
|---|---|---|
| **Intent** | **Đi qua** các phần tử | **Làm một thao tác** trên các phần tử khác **kiểu** nhau |
| **Câu hỏi trả lời** | "Phần tử tiếp theo là gì?" | "Với phần tử kiểu X thì làm gì?" |
| **Ai biết thao tác** | Client (trong thân `foreach`) | Class visitor |
| **Đi cùng nhau** | Iterator **đi**, visitor **làm** tại mỗi điểm dừng | |

#### Iterator vs Composite

Composite tạo **cây**; Iterator là cách **duyệt cây** đó (DFS, BFS) mà client không cần đệ quy.

#### Iterator vs Memento

Memento có thể lưu **trạng thái của iterator** để quay lại vị trí duyệt (VD: tiếp tục "duyệt từ chỗ cũ" sau khi load game).

#### Iterator vs Factory Method

`GetEnumerator()` chính là một **Factory Method**: mỗi collection quyết định tạo loại iterator nào.

### 13. Pattern Combination: kết hợp với pattern khác

- **Iterator + Composite:** duyệt cây UI, scene graph, behavior tree.
- **Iterator + Visitor:** iterator đi qua cây AST hoặc cây scene, visitor xử lý từng node.
- **Iterator + Factory Method:** `GetEnumerator()` tạo iterator phù hợp.
- **Iterator + Decorator:** LINQ: `Where(Select(source))`.
- **Iterator + Command/Coroutine:** chia công việc nặng thành các bước `yield` qua nhiều frame.

```mermaid
flowchart LR
    SRC[(Inventory<br/>grid + list + server)] -->|GetEnumerator| IT[Iterator]
    IT --> W["Where(category)<br/>Decorator"] --> S["Select(value)<br/>Decorator"] --> C[foreach ở client]
```

---

## Bài tập thực hành

**Bài 1: tự triển khai.** Viết `IEnumerable<Vector2Int> Line(Vector2Int a, Vector2Int b)` duyệt các ô nằm trên đoạn thẳng giữa hai ô (thuật toán Bresenham), dùng `yield return`. Dùng nó để kiểm tra tầm nhìn: dừng ngay khi gặp tường. Không nhìn code mẫu.

**Bài 2: refactor.** Cho `QuestLog` có `public Dictionary<string, Quest> active; public List<Quest> completed;` và UI duyệt trực tiếp hai collection này ở 4 chỗ. Refactor để ẩn cấu trúc, cung cấp `All()`, `Active()`, `Tracked()`, `ByRegion(region)`.

**Bài 3: kiểm tra khả năng mở rộng.** Thêm vào inventory: (a) **túi bị khóa** (chưa mở khóa thì không duyệt tới); (b) **kho guild** tải theo trang từ server (100 vật phẩm mỗi trang). Với (b), iterator đồng bộ có vấn đề gì? `IAsyncEnumerable` giải quyết thế nào?

<details>
<summary>Xem gợi ý</summary>

(a) chỉ sửa `Inventory.GetEnumerator()`: bỏ qua bag có `IsLocked`. (b) iterator đồng bộ phải **chặn** main thread khi tải trang, gây treo game. `await foreach (var item in guild.ItemsAsync())` cho phép chờ mạng mà không chặn.

</details>

**Bài 4: giải bằng cách khác.** Thay vì iterator, cho `Inventory` method `ForEachItem(Action<ItemStack>)` (internal iterator). So sánh: dừng sớm khi tìm thấy thì sao? Duyệt **hai** inventory song song (so sánh để trade) thì sao? Cấp phát closure thì sao?

**Bài 5: tìm trong dự án của bạn.** Tìm field collection `public` mà nhiều class duyệt trực tiếp. Tìm LINQ trong `Update()`. Bật **Deep Profile** hoặc xem cột GC Alloc trong Profiler để thấy chỗ cấp phát mỗi frame.

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Vì client duyệt trực tiếp cấu trúc bên trong gây lộ dữ liệu, copy vòng lặp, đổi cấu trúc là vỡ mọi nơi |
| **What** | Một object (iterator) biết cách đi qua tập hợp, cung cấp "phần tử tiếp theo" qua interface chung |
| **How** | Trong C#: implement `IEnumerable<T>` bằng `yield return` (compiler sinh state machine), hoặc struct enumerator khi cần tránh GC |
| **When** | Cấu trúc phức tạp cần ẩn, nhiều cách duyệt, duyệt lười hoặc chia frame. **Không** tự viết cho List/mảng đơn giản |
| **Trade-off** | Được: ẩn cấu trúc, tái dùng, lazy. Mất: có thể cấp phát/chậm hơn `for`, lazy gây bất ngờ, không sửa được khi đang duyệt |
