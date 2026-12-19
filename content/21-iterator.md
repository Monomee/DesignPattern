---
title: Iterator
slug: iterator
kind: pattern
order: 21
stage: Chặng 5 — Bộ GoF còn lại
category: Behavioral
difficulty: 2
frequency: Rất cao (nhưng hầu như luôn dùng sẵn qua foreach / IEnumerable)
hook: Duyệt tập hợp mà không lộ cấu trúc
tagline: Duyệt qua các phần tử của một tập hợp mà không lộ cấu trúc bên trong của nó.
unity: foreach, IEnumerable/yield return, Coroutine (IEnumerator), duyệt grid, quadtree, inventory
---

# Iterator Pattern

<div class="key-box">

**Người duyệt chỉ hỏi "còn phần tử tiếp theo không? cho tôi phần tử đó".** Bên trong là mảng, cây hay dữ liệu tải từ server thì không cần biết.

**Ví dụ đời thường:** nút "bài tiếp theo" trong app nghe nhạc. Thư mục trên máy, playlist online hay trộn ngẫu nhiên, bạn vẫn chỉ bấm "Next".

</div>

> [!NOTE]
> C# đã **tích hợp sẵn** Iterator: `IEnumerable<T>`, `IEnumerator<T>`, `foreach`, `yield return`. Bài này cho bạn thấy cơ chế bên dưới, cách tự viết cho dữ liệu của game, và vì sao **Coroutine của Unity chính là một iterator**.

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

Inventory gồm **các túi**, mỗi túi là **grid 2D**, có ô trống:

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

Nơi nào cần duyệt cũng viết lại vòng lặp lồng nhau:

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

Rồi designer thêm **túi dạng danh sách** và **kho guild** tải từ server. Mọi vòng lặp trong game phải sửa.

**Gãy ở đâu?**

| Vấn đề | Hậu quả |
|---|---|
| **Lộ cấu trúc bên trong** | `public slots[,]`: client phụ thuộc vào mảng 2D |
| **Vòng lặp bị copy khắp nơi** | Thêm "bỏ qua ô bị khóa" phải sửa N chỗ |
| **Đổi cấu trúc là vỡ mọi client** | Grid sang list, local sang server đều viết lại |
| **Không có nhiều cách duyệt** | "Theo độ hiếm", "chỉ trang bị": mỗi nơi tự lọc |

### 2. Solution & Intent: ý tưởng giải quyết

1. Tách **việc duyệt** khỏi tập hợp, đưa vào object **Iterator**.
2. Iterator chỉ có: **đi tới phần tử tiếp theo** và **lấy phần tử hiện tại**.
3. Tập hợp chỉ cần **tạo iterator** (`GetEnumerator()`), cấu trúc bên trong được **ẩn đi**.
4. Client dùng `foreach`.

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

Trong C#, iterator là `IEnumerator<T>` với `MoveNext()` + `Current`. Viết **`yield return`** thì compiler **tự sinh** class iterator (một state machine):

```csharp
public IEnumerable<ItemStack> AllItems()
{
    foreach (var bag in bags)
        foreach (var stack in bag.Stacks())   // mỗi loại túi tự biết cách duyệt mình
            yield return stack;               // "tạm dừng" ở đây, trả một phần tử, lần sau chạy tiếp
}
```

### 3. Applicability: khi nào nên và không nên dùng

<div class="cols">
<div>

**✅ Nên dùng**

- **Cấu trúc phức tạp** (cây, grid, đồ thị) muốn **ẩn** khỏi client
- **Nhiều cách duyệt** trên cùng dữ liệu (BFS/DFS, xoắn ốc, lọc)
- **Giảm trùng lặp** code duyệt
- **Duyệt lười (lazy)**: dừng sớm, tập **vô hạn**, **tải dần**

</div>
<div>

**❌ Không nên**

- `List<T>` hay mảng đơn giản: `foreach` có sẵn là đủ
- Code **nóng** (hàng nghìn lần mỗi frame): `IEnumerable` qua interface có thể cấp phát và gọi ảo, `for` trên mảng nhanh hơn

</div>
</div>

> [!TIP]
> Với một `List`, bạn **đã** dùng Iterator rồi. Câu hỏi đúng là *"có nên tự viết `IEnumerable` cho class của mình không?"* Có, nếu class cần **ẩn cấu trúc** hoặc có **cách duyệt đặc biệt**. Nếu không, trả về `IReadOnlyList<T>` là đủ.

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
| **Iterator** | `IEnumerator<T>` | |
| **Concrete Iterator** | Class tự viết, hoặc **compiler sinh từ `yield`** | `InventoryEnumerator` trong sơ đồ (do `yield` sinh), `EnemyRegistry.Enumerator` |
| **Aggregate** | `IEnumerable<T>` | `IBag.Stacks()` |
| **Concrete Aggregate** | Class của bạn | `Inventory`, `GridBag`, `ListBag` |
| **Client** | Code dùng `foreach`, LINQ | UI, crafting, save |

Iterator **giữ vị trí đang duyệt**, nên **nhiều iterator duyệt cùng một tập hợp** mà không ảnh hưởng nhau.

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

Client gọn hẳn:

```csharp
int potions = 0;
foreach (var s in inventory) if (s.Item.Id == "potion_hp") potions += s.Count;

// hoặc LINQ (chỉ dùng ngoài vòng lặp nóng, vì LINQ cấp phát):
int potions2 = inventory.Where(s => s.Item.Id == "potion_hp").Sum(s => s.Count);
```

#### B. Tự viết struct enumerator (tránh cấp phát)

`yield return` sinh ra một **class**, nên mỗi lần `foreach` cấp phát một object nhỏ. Trong code nóng, viết **struct enumerator** như `List<T>`:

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

#### C. Duyệt đặc biệt: các ô theo vòng xoắn ốc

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

**Thuật toán duyệt** (xoắn ốc) tách khỏi **điều kiện dừng** (ô trống), và không tính thừa.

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

`StartCoroutine` nhận một `IEnumerator`. Unity gọi `MoveNext()`, xem `Current` (`WaitForSeconds`, `null`, `WaitUntil`…) để biết khi nào gọi tiếp. Vì vậy:

- Biến local trong coroutine **được giữ lại** giữa các frame (là field của state machine).
- `StopCoroutine` chỉ là Unity **ngừng gọi `MoveNext()`**. Code sau `yield` không chạy nữa, kể cả `finally` cũng không được đảm bảo.

### 6. Refactoring: từ vòng lặp lộ cấu trúc sang Iterator

**Bước 1: tìm mọi chỗ duyệt** `inventory.bags[...].slots[...]` (Find Usages).

**Bước 2: thêm `GetEnumerator()`** vào aggregate bằng `yield return`, viết logic duyệt **một lần**.

**Bước 3: thay vòng lặp ở client** bằng `foreach (var s in inventory)`.

**Bước 4: đổi field thành `private`.** Compiler chỉ ra chỗ còn sót.

**Bước 5: thêm cách duyệt có tên** (`OfCategory`, `Equipment()`), xóa bộ lọc bị copy.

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

<details>
<summary>Vì sao cần interface và tách logic duyệt?</summary>

- **Interface (`IEnumerable`, `IBag.Stacks()`):** mỗi loại túi tự định nghĩa cách duyệt, `Inventory` và client chỉ biết "đây là thứ duyệt được". Đó là đa hình cho việc duyệt.
- **Tách khỏi client:** đổi cấu trúc chỉ sửa một chỗ, và **đóng gói được field** để không ai làm hỏng dữ liệu.

</details>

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

Dùng stack thay cho đệ quy `yield`, vì `yield` lồng nhau khiến mỗi phần tử phải đi qua O(depth) iterator.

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

Client không biết gì về node, bounds hay độ sâu: `foreach (var e in tree.Query(view))`.

#### Ví dụ thực tế 2: chia việc nặng qua nhiều frame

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

#### Có sẵn trong Unity / .NET

- `foreach` trên mọi collection, LINQ (chuỗi iterator lười)
- `foreach (Transform child in transform)`: chỉ con trực tiếp
- Coroutine (`IEnumerator`)
- Ngược lại, `Physics.RaycastNonAlloc` + `for` cố ý **không dùng** iterator để tránh cấp phát

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **Ẩn cấu trúc bên trong** | **Thừa** cho collection đơn giản |
| Việc duyệt tách khỏi dữ liệu và client | `yield`/interface có thể **cấp phát GC**, chậm hơn `for` trên mảng |
| **Nhiều cách duyệt**, **nhiều iterator cùng lúc** | **Lazy** gây bất ngờ: code chạy lúc duyệt, không phải lúc gọi method |
| **Lazy**: dừng sớm, tập vô hạn, tải dần | Sửa collection khi đang duyệt gây lỗi |
| Client ngắn, dễ đọc | Duyệt lại một `IEnumerable` lười là tính lại từ đầu |

### 9. Common Mistakes: lỗi thường gặp

<details>
<summary>1. Sửa collection trong lúc <code>foreach</code></summary>

`foreach (var e in enemies) if (e.Dead) enemies.Remove(e);` gây `InvalidOperationException: Collection was modified`. ✅ Duyệt ngược bằng `for` và `RemoveAt`, hoặc gom danh sách cần xóa rồi xóa sau, hoặc `RemoveAll(predicate)`.

</details>

<details>
<summary>2. Duyệt nhiều lần một IEnumerable lười</summary>

`var visible = enemies.Where(IsVisible);` rồi `visible.Count()` và `foreach (var e in visible)` thì lọc **hai lần**. Nếu nguồn đã thay đổi giữa hai lần, kết quả khác nhau. ✅ `.ToList()` một lần nếu cần dùng nhiều lần (chấp nhận cấp phát), hoặc tính trong một vòng.

</details>

<details>
<summary>3. LINQ / yield trong <code>Update()</code> của hàng trăm object</summary>

Mỗi frame cấp phát rác và GC spike. ✅ Vòng lặp nóng dùng `for` trên mảng/`List`, hoặc struct enumerator.

</details>

<details>
<summary>4. Lộ collection có thể sửa</summary>

Trả về `List<T>` thật thì client `.Clear()` được. ✅ Trả `IReadOnlyList<T>` hoặc `IEnumerable<T>`.

</details>

<details>
<summary>5. Hiểu sai thời điểm chạy của <code>yield</code></summary>

Kiểm tra tham số (`if (x == null) throw`) đặt trong hàm `yield` chỉ chạy khi **bắt đầu duyệt**, không phải lúc gọi hàm. ✅ Tách thành hàm công khai kiểm tra tham số + hàm private chứa `yield`.

</details>

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Thể hiện ở Iterator |
|---|---|
| **Encapsulation** | Ẩn cấu trúc dữ liệu |
| **Single Responsibility** | Tập hợp lưu dữ liệu, iterator lo duyệt |
| **Open/Closed** | Thêm cách duyệt, loại túi mà client không đổi |
| **Law of Demeter** | Client chỉ nói chuyện với `inv`, không với `inv.bags[i].slots[x,y]` |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

<details>
<summary>a) External iterator</summary>

(client điều khiển: `MoveNext()`, `foreach`) và **Internal iterator** (tập hợp điều khiển, client truyền hàm: `list.ForEach(x => ...)`, `inventory.Each(action)`). Internal dễ dùng hơn nhưng khó dừng sớm hoặc duyệt song song hai tập hợp.

</details>

<details>
<summary>b) Lazy (yield) và Eager (trả về List)</summary>

Lazy tiết kiệm khi dừng sớm; eager an toàn khi nguồn có thể đổi.

</details>

<details>
<summary>c) Struct enumerator / duck-typed <code>GetEnumerator</code></summary>

Không cấp phát, như `List<T>.Enumerator`. Lưu ý: nếu ép kiểu về `IEnumerable<T>` thì struct bị **boxing** và cấp phát trở lại.

</details>

<details>
<summary>d) Filtering / transforming iterator</summary>

Iterator bọc iterator khác: `Where`, `Select`, `Take`. Đó là bản chất của LINQ. Mỗi toán tử là một **Decorator cho iterator**.

</details>

<details>
<summary>e) Async iterator</summary>

(`IAsyncEnumerable<T>`, `await foreach`, C# 8). Duyệt dữ liệu tải dần từ server (trang 1, trang 2…). Unity hỗ trợ từ bản có .NET Standard 2.1, hoặc dùng UniTask (`IUniTaskAsyncEnumerable`).

</details>

<details>
<summary>f) Robust iterator</summary>

Iterator chịu được việc collection bị sửa khi đang duyệt (bằng snapshot hoặc version check). `List<T>` chọn "fail-fast" (ném exception) thay vì cố chịu.

</details>

### 12. Related Patterns: phân biệt theo Intent

#### Iterator vs Visitor

| | Iterator | Visitor |
|---|---|---|
| **Intent** | **Đi qua** các phần tử | **Làm một thao tác** trên phần tử khác **kiểu** nhau |
| **Câu hỏi** | "Phần tử tiếp theo là gì?" | "Với phần tử kiểu X thì làm gì?" |
| **Ai biết thao tác** | Client (thân `foreach`) | Class visitor |

Hay đi cùng nhau: iterator **đi**, visitor **làm** tại mỗi điểm dừng.

#### Các pattern khác

| Pattern | Quan hệ với Iterator |
|---|---|
| **Composite** | Tạo **cây**. Iterator **duyệt cây đó** (DFS, BFS), client khỏi đệ quy |
| **Memento** | Lưu **vị trí đang duyệt** để tiếp tục sau khi load game |
| **Factory Method** | `GetEnumerator()` chính là một Factory Method |

### 13. Pattern Combination: kết hợp với pattern khác

| Kết hợp | Để làm gì |
|---|---|
| **+ Composite** | Duyệt cây UI, scene graph, behavior tree |
| **+ Visitor** | Iterator đi qua cây, visitor xử lý từng node |
| **+ Factory Method** | `GetEnumerator()` tạo iterator phù hợp |
| **+ Decorator** | LINQ: `Where(Select(source))` |
| **+ Command / Coroutine** | Chia việc nặng thành bước `yield` qua nhiều frame |

```mermaid
flowchart LR
    SRC[(Inventory<br/>grid + list + server)] -->|GetEnumerator| IT[Iterator]
    IT --> W["Where(category)<br/>Decorator"] --> S["Select(value)<br/>Decorator"] --> C[foreach ở client]
```

---

## Bài tập thực hành

**Bài 1: tự triển khai.** `IEnumerable<Vector2Int> Line(Vector2Int a, Vector2Int b)` duyệt các ô trên đoạn thẳng (Bresenham) bằng `yield return`. Dùng nó kiểm tra tầm nhìn: dừng ngay khi gặp tường.

**Bài 2: refactor.** `QuestLog` có `public Dictionary<string, Quest> active; public List<Quest> completed;`, UI duyệt trực tiếp ở 4 chỗ. Ẩn cấu trúc, cung cấp `All()`, `Active()`, `Tracked()`, `ByRegion(region)`.

**Bài 3: mở rộng.** Thêm (a) **túi bị khóa** (không duyệt tới); (b) **kho guild** tải theo trang từ server (100 món mỗi trang). Với (b), iterator đồng bộ có vấn đề gì?

<details>
<summary>Xem gợi ý</summary>

(a) chỉ sửa `Inventory.GetEnumerator()`: bỏ qua bag có `IsLocked`. (b) iterator đồng bộ phải **chặn** main thread khi tải trang, gây treo game. `IAsyncEnumerable` với `await foreach (var item in guild.ItemsAsync())` cho phép chờ mạng mà không chặn.

</details>

**Bài 4: giải cách khác.** Cho `Inventory` method `ForEachItem(Action<ItemStack>)` (internal iterator). So sánh: dừng sớm? Duyệt **hai** inventory song song để trade? Cấp phát closure?

**Bài 5: dự án của bạn.** Tìm field collection `public` mà nhiều class duyệt trực tiếp, và LINQ trong `Update()`. Xem cột GC Alloc trong Profiler.

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Client duyệt trực tiếp cấu trúc bên trong: lộ dữ liệu, copy vòng lặp, đổi cấu trúc là vỡ mọi nơi |
| **What** | Object biết cách đi qua tập hợp, đưa ra "phần tử tiếp theo" qua interface chung |
| **How** | `IEnumerable<T>` + `yield return` (compiler sinh state machine), hoặc struct enumerator để tránh GC |
| **When** | Cấu trúc phức tạp cần ẩn, nhiều cách duyệt, duyệt lười, chia frame. Không tự viết cho List/mảng đơn giản |
| **Trade-off** | Được: ẩn cấu trúc, tái dùng, lazy. Mất: có thể cấp phát, chậm hơn `for`, lazy gây bất ngờ, không sửa được khi đang duyệt |
