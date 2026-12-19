---
title: Builder
slug: builder
kind: pattern
order: 15
stage: Chặng 4 — Tổ chức hệ thống lớn
category: Creational
difficulty: 2
frequency: Trung bình
hook: Dựng object phức tạp từng bước
tagline: Tách việc xây dựng một object phức tạp ra khỏi biểu diễn của nó, để cùng một quy trình xây có thể tạo ra các biểu diễn khác nhau.
unity: Dựng enemy/vũ khí nhiều tùy chọn, sinh dungeon theo bước, dựng Mesh, Behaviour Tree, dữ liệu test
---

# Builder Pattern

<div class="key-box">

**Lắp ráp từng bước, nhận thành phẩm ở cuối.** Thay vì constructor 12 tham số, gọi `.WithHp(200).WithArmor(10).Flying().Build()`, đọc như một câu văn.

**Ví dụ đời thường:** gọi bánh mì: **thêm** pate, **thêm** chả, **không** hành, **nướng** giòn. Người bán (builder) lắp từng bước, xong mới đưa bánh. "Combo đặc biệt" (director) là chuỗi bước định sẵn.

</div>

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

Sinh enemy với rất nhiều tùy chọn:

```csharp
public class EnemyConfig
{
    public EnemyConfig(string name, int hp, int armor, float speed, bool flying, bool ranged,
                       float attackRange, int damage, Element element, float critChance,
                       string[] lootTable, bool isElite, bool isBoss, AIProfile ai, Color tint)
    { /* ... */ }
}

// Ở đâu đó:
var e = new EnemyConfig("Bat", 30, 0, 6f, true, false, 1.2f, 5, Element.None, 0f,
                        new[] { "bat_wing" }, false, false, AIProfile.Erratic, Color.white);
```

**Gãy ở đâu?**

| Vấn đề | Hậu quả |
|---|---|
| **Quá nhiều tham số** | `("Bat", 30, 0, 6f, true, false, …)`: `true` thứ nhất là gì? |
| **Dễ truyền nhầm** | Đổi chỗ `hp` và `damage`, compiler không báo |
| **Phần lớn là mặc định** | 80% enemy không bay, không elite, vẫn phải truyền đủ |
| **Không ai kiểm tra ràng buộc** | `ranged = true` mà `attackRange = 1.2f`? Boss mà `hp = 30`? |
| **Trạng thái "nửa vời"** | Dùng setter thì object bị dùng trước khi cấu hình xong |
| **Tạo qua nhiều bước** | Boss: base → AI → health bar → phase → BossUI. Quên bước nào là bug |

> [!NOTE]
> Mùi code: **constructor từ khoảng 5 tham số** (nhất là cùng kiểu hoặc `bool`), **nhiều overload**, hoặc **chuỗi setter dài** trước khi dùng.

### 2. Solution & Intent: ý tưởng giải quyết

1. Chuyển việc **cấu hình** sang một object riêng: **Builder**.
2. Mỗi bước một method **có tên rõ ràng**, **trả về chính builder** để gọi nối tiếp.
3. Builder giữ **giá trị mặc định**, chỉ gọi những gì khác mặc định.
4. **`Build()`** kiểm tra ràng buộc rồi trả object **hoàn chỉnh**.
5. (Tùy chọn) **Director** đóng gói các công thức hay dùng.

```mermaid
flowchart LR
    C[Client] --> B["EnemyBuilder"]
    B -->|".Named('Bat')"| B
    B -->|".WithHp(30)"| B
    B -->|".Flying()"| B
    B -->|".Build() → kiểm tra ràng buộc"| P(["EnemyConfig<br/>hoàn chỉnh, bất biến"])
    D["Director<br/>EnemyRecipes.Bat(builder)"] -.->|gọi chuỗi bước định sẵn| B
```

**Bản chất:** biến **một lời gọi khổng lồ** thành **chuỗi bước nhỏ có tên**, chỉ trao sản phẩm khi nó **đầy đủ và hợp lệ**.

### 3. Applicability: khi nào nên và không nên dùng

<div class="cols">
<div>

**✅ Nên dùng**

- **Nhiều tham số tùy chọn**
- Tạo qua **nhiều bước theo thứ tự** (sinh dungeon)
- **Cùng quy trình, nhiều biểu diễn**: scene thật, minimap, JSON
- Cần sản phẩm **bất biến, luôn hợp lệ**
- **Dữ liệu test** dễ đọc

</div>
<div>

**❌ Không nên**

- Object **đơn giản**: constructor là đủ
- Dữ liệu **designer nhập trong Inspector**: dùng ScriptableObject
- Không ràng buộc, không bất biến, không nhiều bước

</div>
</div>

> [!TIP]
> Chỉ 3–4 tham số thì C# có sẵn:
>
> - **Named arguments:** `new EnemyConfig(name: "Bat", hp: 30, flying: true)`
> - **Optional parameters:** `EnemyConfig(string name, int hp = 100, bool flying = false)`
> - **Object initializer:** `new EnemyConfig { Name = "Bat", Hp = 30, Flying = true }`

---

## Giai đoạn 2 — How

### 4. Structure: cấu trúc tổng quát

```mermaid
classDiagram
    class Director {
        -IBuilder builder
        +Construct()
    }
    class IBuilder {
        <<interface>>
        +Reset()
        +BuildPartA()
        +BuildPartB()
        +BuildPartC()
    }
    class ConcreteBuilder1 {
        -Product1 result
        +BuildPartA()
        +BuildPartB()
        +BuildPartC()
        +GetResult() Product1
    }
    class ConcreteBuilder2 {
        -Product2 result
        +BuildPartA()
        +BuildPartB()
        +BuildPartC()
        +GetResult() Product2
    }
    class Product1
    class Product2
    Director o--> IBuilder
    IBuilder <|.. ConcreteBuilder1
    IBuilder <|.. ConcreteBuilder2
    ConcreteBuilder1 ..> Product1
    ConcreteBuilder2 ..> Product2
```

| Vai trò | Trách nhiệm | Trong ví dụ |
|---|---|---|
| **Builder** | Khai báo các bước | `IDungeonBuilder` |
| **Concrete Builder** | Cài đặt các bước, giữ và trả sản phẩm | `SceneDungeonBuilder`, `MinimapDungeonBuilder` |
| **Product** | Kết quả, mỗi builder có thể ra **loại khác nhau** | Dungeon trong scene, `Texture2D` minimap |
| **Director** (tùy chọn) | Biết **thứ tự** gọi các bước | `DungeonGenerator` |

**Hai "trường phái" Builder:**

| | Giải quyết | Cấu tạo |
|---|---|---|
| **Fluent Builder** (Joshua Bloch) | Constructor quá nhiều tham số, cần bất biến | Một builder, thường không có director |
| **GoF Builder** | Cùng quy trình, nhiều biểu diễn | Director và nhiều concrete builder |

### 5. Implementation: triển khai trong Unity

#### Phần A: Fluent Builder cho cấu hình enemy

```csharp
// ===== Product: bất biến (chỉ có getter) =====
public sealed class EnemySpec
{
    public string Name { get; }
    public int Hp { get; }
    public int Armor { get; }
    public float Speed { get; }
    public bool Flying { get; }
    public AttackSpec Attack { get; }
    public Element Element { get; }
    public IReadOnlyList<string> Loot { get; }
    public Rank Rank { get; }

    // internal: chỉ builder (cùng assembly) tạo được → không ai tạo EnemySpec "nửa vời"
    internal EnemySpec(EnemyBuilder b)
    {
        Name = b.name; Hp = b.hp; Armor = b.armor; Speed = b.speed; Flying = b.flying;
        Attack = b.attack; Element = b.element; Loot = b.loot.ToArray(); Rank = b.rank;   // copy để bất biến
    }
}

public readonly struct AttackSpec
{
    public readonly bool Ranged; public readonly float Range; public readonly int Damage;
    public AttackSpec(bool ranged, float range, int damage) { Ranged = ranged; Range = range; Damage = damage; }
}
public enum Rank { Normal, Elite, Boss }
```

```csharp
// ===== Builder =====
public sealed class EnemyBuilder
{
    // Giá trị mặc định hợp lý: chỉ cần gọi những gì khác mặc định
    internal string name = "Unnamed";
    internal int hp = 50, armor = 0;
    internal float speed = 3.5f;
    internal bool flying;
    internal AttackSpec attack = new(false, 1.5f, 10);
    internal Element element = Element.None;
    internal readonly List<string> loot = new();
    internal Rank rank = Rank.Normal;

    public EnemyBuilder Named(string n)          { name = n; return this; }
    public EnemyBuilder WithHp(int value)        { hp = value; return this; }
    public EnemyBuilder WithArmor(int value)     { armor = value; return this; }
    public EnemyBuilder WithSpeed(float value)   { speed = value; return this; }
    public EnemyBuilder Flying()                 { flying = true; return this; }
    public EnemyBuilder Melee(int dmg, float range = 1.5f) { attack = new(false, range, dmg); return this; }
    public EnemyBuilder Ranged(int dmg, float range)       { attack = new(true, range, dmg); return this; }
    public EnemyBuilder OfElement(Element e)     { element = e; return this; }
    public EnemyBuilder Drops(params string[] ids) { loot.AddRange(ids); return this; }

    public EnemyBuilder Elite()                  // một bước có thể đổi nhiều thứ cùng lúc
    {
        rank = Rank.Elite; hp = Mathf.RoundToInt(hp * 2.5f); armor += 5; loot.Add("elite_chest");
        return this;
    }

    public EnemySpec Build()
    {
        // Kiểm tra ràng buộc TRƯỚC khi trao sản phẩm
        if (string.IsNullOrWhiteSpace(name)) throw new System.InvalidOperationException("Enemy cần có tên");
        if (hp <= 0) throw new System.InvalidOperationException($"{name}: HP phải > 0");
        if (attack.Ranged && attack.Range < 3f) throw new System.InvalidOperationException($"{name}: đánh xa nhưng tầm < 3m");
        if (rank == Rank.Boss && hp < 500) throw new System.InvalidOperationException($"{name}: boss mà HP < 500?");
        return new EnemySpec(this);
    }
}
```

```csharp
// ===== Client: đọc như một câu văn =====
var bat = new EnemyBuilder()
    .Named("Bat").WithHp(30).WithSpeed(6f).Flying()
    .Melee(5, 1.2f).Drops("bat_wing")
    .Build();

var eliteFireArcher = new EnemyBuilder()
    .Named("Fire Archer").WithHp(80)
    .Ranged(15, 12f).OfElement(Element.Fire)
    .Elite()
    .Build();
```

> [!WARNING]
> **Thứ tự có thể quan trọng.** `Elite()` nhân HP **hiện tại** lên 2.5:
>
> - `.WithHp(80).Elite()` ra 200 HP
> - `.Elite().WithHp(80)` ra 80 HP
>
> Không muốn phụ thuộc thứ tự thì để `Elite()` chỉ **đặt cờ**, tính trong `Build()`.

#### Phần B: GoF Builder, một quy trình nhiều biểu diễn

```csharp
// ===== Builder interface: các bước dựng dungeon =====
public interface IDungeonBuilder
{
    void Begin(int width, int height);
    void AddRoom(RectInt area, RoomType type);
    void AddCorridor(Vector2Int from, Vector2Int to);
    void AddDoor(Vector2Int at);
}

// ===== Concrete Builder 1: dựng GameObject thật trong scene =====
public class SceneDungeonBuilder : IDungeonBuilder
{
    private readonly DungeonTileset _tiles; private Transform _root;
    public SceneDungeonBuilder(DungeonTileset tiles) => _tiles = tiles;

    public void Begin(int w, int h) => _root = new GameObject("Dungeon").transform;
    public void AddRoom(RectInt a, RoomType t)
    {
        for (int x = a.xMin; x < a.xMax; x++)
            for (int y = a.yMin; y < a.yMax; y++)
                Object.Instantiate(_tiles.FloorFor(t), new Vector3(x, 0, y), Quaternion.identity, _root);
    }
    public void AddCorridor(Vector2Int f, Vector2Int to) { /* đặt tile hành lang theo đường L */ }
    public void AddDoor(Vector2Int at) => Object.Instantiate(_tiles.door, new Vector3(at.x, 0, at.y), Quaternion.identity, _root);
    public Transform GetResult() => _root;
}

// ===== Concrete Builder 2: vẽ minimap (sản phẩm KHÁC LOẠI hoàn toàn) =====
public class MinimapDungeonBuilder : IDungeonBuilder
{
    private Texture2D _tex;
    public void Begin(int w, int h) { _tex = new Texture2D(w, h) { filterMode = FilterMode.Point }; _tex.SetPixels(new Color[w * h]); }
    public void AddRoom(RectInt a, RoomType t)
    {
        var c = t == RoomType.Boss ? Color.red : t == RoomType.Treasure ? Color.yellow : Color.gray;
        for (int x = a.xMin; x < a.xMax; x++) for (int y = a.yMin; y < a.yMax; y++) _tex.SetPixel(x, y, c);
    }
    public void AddCorridor(Vector2Int f, Vector2Int to) { /* vẽ đường */ }
    public void AddDoor(Vector2Int at) => _tex.SetPixel(at.x, at.y, Color.white);
    public Texture2D GetResult() { _tex.Apply(); return _tex; }
}

// ===== Director: thuật toán sinh dungeon, KHÔNG biết đang dựng scene hay minimap =====
public class DungeonGenerator
{
    private readonly System.Random _rng;
    public DungeonGenerator(int seed) => _rng = new System.Random(seed);   // cùng seed → cùng dungeon

    public void Generate(IDungeonBuilder b, int roomCount)
    {
        b.Begin(64, 64);
        var rooms = new List<RectInt>();
        for (int i = 0; i < roomCount; i++)
        {
            var r = new RectInt(_rng.Next(1, 54), _rng.Next(1, 54), _rng.Next(4, 9), _rng.Next(4, 9));
            var type = i == roomCount - 1 ? RoomType.Boss : (_rng.NextDouble() < 0.15 ? RoomType.Treasure : RoomType.Normal);
            b.AddRoom(r, type);
            if (rooms.Count > 0)
            {
                var prev = Vector2Int.RoundToInt(rooms[^1].center);
                var cur = Vector2Int.RoundToInt(r.center);
                b.AddCorridor(prev, cur);
                b.AddDoor(cur);
            }
            rooms.Add(r);
        }
    }
}

// Dùng: cùng seed, cùng quy trình → hai sản phẩm khớp nhau tuyệt đối
// var sceneB = new SceneDungeonBuilder(tiles);   new DungeonGenerator(42).Generate(sceneB, 8);
// var mapB   = new MinimapDungeonBuilder();      new DungeonGenerator(42).Generate(mapB, 8);
// minimapImage.texture = mapB.GetResult();
```

> [!IMPORTANT]
> Thuật toán sinh dungeon **viết một lần**, cắm builder khác thì ra sản phẩm khác: scene 3D, minimap, file JSON, bản debug vẽ bằng `Gizmos`.

> [!NOTE]
> Ví dụ `Instantiate` từng ô sàn cho dễ hiểu. Dungeon thật nên dùng `Tilemap`, gộp mesh, hoặc GPU instancing.

### 6. Refactoring: từ constructor khổng lồ sang Builder

**Bước 0: nhận diện.** 15 tham số, 40 chỗ gọi, đã có 2 bug do truyền nhầm `hp` và `damage`.

**Bước 1: phân loại tham số:** bắt buộc (`name`), có mặc định (`armor`, `flying`), ràng buộc nhau (`ranged` và `attackRange`).

**Bước 2: tạo Builder** có mặc định, mỗi tham số hoặc nhóm liên quan một method. `Ranged(dmg, range)` đặt 3 thứ cùng lúc.

**Bước 3: chuyển mọi kiểm tra vào `Build()`.**

**Bước 4: thay dần các chỗ gọi:**

<div class="ba">
<div class="before">
<div class="ba-title">Before: đoán xem `true` thứ hai là gì</div>

```csharp
new EnemyConfig("Fire Archer", 200, 5, 3.5f,
    false, true, 12f, 15, Element.Fire, 0f,
    new[] { "arrow", "elite_chest" },
    true, false, AIProfile.Kite, Color.red);
```

</div>
<div class="after">
<div class="ba-title">After: tự giải thích</div>

```csharp
new EnemyBuilder()
    .Named("Fire Archer").WithHp(80)
    .Ranged(15, 12f).OfElement(Element.Fire)
    .Drops("arrow")
    .Elite()
    .Build();
```

</div>
</div>

<details>
<summary>Có cần interface không? Vì sao không dùng setter?</summary>

- **Interface:** Fluent Builder thường **không cần**, vì chỉ có một builder. GoF Builder thì **cần**, để director làm việc với mọi builder.
- **Không dùng setter** vì sản phẩm chỉ tồn tại sau `Build()` nên **không bao giờ nửa vời**, có thể **bất biến** (nhiều spawner dùng chung), và **ràng buộc kiểm tra ở một chỗ**.

</details>

**Bước 5 (tùy chọn): thêm công thức** cho cấu hình hay lặp:

```csharp
public static class EnemyRecipes
{
    public static EnemyBuilder Bat()      => new EnemyBuilder().Named("Bat").WithHp(30).Flying().WithSpeed(6f).Melee(5, 1.2f);
    public static EnemyBuilder Skeleton() => new EnemyBuilder().Named("Skeleton").WithHp(60).WithArmor(2).Melee(12);
}
// Dùng và tùy biến tiếp: EnemyRecipes.Skeleton().OfElement(Element.Ice).Elite().Build();
```

### 7. Examples: ví dụ minh họa

#### Ví dụ cơ bản: `StringBuilder` của .NET

```csharp
var sb = new System.Text.StringBuilder();
sb.Append("HP: ").Append(hp).Append('/').Append(maxHp).AppendLine();
string text = sb.ToString();   // Build()
```

Nối bằng `+` trong vòng lặp tạo nhiều string tạm (GC). `StringBuilder` dựng vào buffer rồi tạo string **một lần**.

#### Ví dụ thực tế 1: dựng `Mesh` thủ tục

```csharp
public class MeshBuilder
{
    private readonly List<Vector3> _verts = new();
    private readonly List<int> _tris = new();
    private readonly List<Vector2> _uvs = new();

    public MeshBuilder AddQuad(Vector3 a, Vector3 b, Vector3 c, Vector3 d)
    {
        int i = _verts.Count;
        _verts.AddRange(new[] { a, b, c, d });
        _uvs.AddRange(new[] { new Vector2(0, 0), new Vector2(0, 1), new Vector2(1, 1), new Vector2(1, 0) });
        _tris.AddRange(new[] { i, i + 1, i + 2, i, i + 2, i + 3 });
        return this;
    }

    public Mesh Build()
    {
        var m = new Mesh();
        if (_verts.Count > 65535) m.indexFormat = UnityEngine.Rendering.IndexFormat.UInt32;   // mặc định UInt16 giới hạn 65535 đỉnh
        m.SetVertices(_verts); m.SetTriangles(_tris, 0); m.SetUVs(0, _uvs);
        m.RecalculateNormals(); m.RecalculateBounds();
        return m;
    }
}
// Dùng để sinh địa hình voxel, đường đua, tường tự động…
```

#### Ví dụ thực tế 2: dữ liệu test dễ đọc

```csharp
[Test]
public void Player_WithFireResist_TakesHalfFireDamage()
{
    var player = new PlayerBuilder().WithHp(100).WithResist(Element.Fire, 0.5f).Build();
    player.TakeDamage(40, Element.Fire);
    Assert.AreEqual(80, player.Hp);
}
```

Test chỉ nêu **những gì quan trọng**, phần còn lại là mặc định. Đây là một trong những cách dùng Builder đáng học nhất.

#### Ví dụ thực tế 3: Behaviour Tree builder

```csharp
var tree = new BTBuilder()
    .Selector()
        .Sequence()
            .Condition(() => ai.SeesPlayer)
            .Action(ai.ChasePlayer)
        .End()
        .Action(ai.Patrol)
    .End()
    .Build();
```

Bên trong là một **stack**: `Selector()`/`Sequence()` push, `End()` pop. Đây là **Builder + Composite**.

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **Dễ đọc**, tự giải thích | Thêm class, nhiều boilerplate |
| **Không truyền nhầm tham số** | Thêm field phải sửa cả builder |
| Mặc định rõ ràng | Lỗi ràng buộc chỉ lộ **lúc runtime** |
| **Kiểm tra tập trung** trong `Build()` | Thừa với object đơn giản |
| Sản phẩm **bất biến**, luôn hợp lệ | Có thể **che giấu thứ tự quan trọng** |
| (GoF) cùng quy trình, nhiều biểu diễn | |

### 9. Common Mistakes: lỗi thường gặp

<details>
<summary>1. Builder cho object 3 tham số</summary>

✅ Dùng constructor, named arguments hoặc object initializer.

</details>

<details>
<summary>2. <code>Build()</code> không kiểm tra gì</summary>

Builder chỉ là "setter đội lốt", mất một nửa giá trị. ✅ Đặt mọi ràng buộc vào `Build()`.

</details>

<details>
<summary>3. Tái sử dụng builder sau <code>Build()</code> và vô tình chia sẻ state</summary>

```csharp
var b = new EnemyBuilder().Drops("coin");
var e1 = b.Build();
b.Drops("gem");
var e2 = b.Build();   // e1.Loot có bị dính "gem" không?
```

Nếu `EnemySpec` giữ **tham chiếu** tới `List` của builder thì e1 bị ảnh hưởng. ✅ **Copy** dữ liệu khi `Build()` (như `loot.ToArray()` ở ví dụ). Hoặc quy ước rõ builder chỉ dùng một lần.

</details>

<details>
<summary>4. Product vẫn có public setter</summary>

Builder đảm bảo hợp lệ lúc tạo, rồi ai đó `spec.Hp = -5` sau đó. ✅ Product chỉ có getter (hoặc `init`-only setter nếu phiên bản C# cho phép).

</details>

<details>
<summary>5. Nhầm Builder với Factory</summary>

Gọi `EnemyBuilder.Create(type)` (một bước, chọn loại) là Factory. Builder là **nhiều bước cấu hình** cho **một** sản phẩm.

</details>

<details>
<summary>6. Bỏ qua ScriptableObject</summary>

Viết builder cho dữ liệu mà designer cần chỉnh. ✅ Dữ liệu tĩnh do designer chỉnh dùng SO + Inspector. Builder dành cho cấu hình **lúc runtime bằng code** (sinh thủ tục, test, modding).

</details>

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Thể hiện ở Builder |
|---|---|
| **Single Responsibility** | Tách "cách xây" khỏi "sản phẩm là gì" |
| **Open/Closed** | (GoF) Biểu diễn mới là builder mới, director không đổi |
| **Make illegal states unrepresentable** | Sản phẩm chỉ tồn tại khi đã hợp lệ |
| **Immutability** | An toàn khi chia sẻ |
| **Intention-revealing names** | Mỗi bước có tên nói rõ ý định |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

<details>
<summary>a) Fluent Builder</summary>

(Bloch style): như phần A ở mục 5. Phổ biến nhất.

</details>

<details>
<summary>b) GoF Builder + Director</summary>

: như phần B ở mục 5. Dùng khi có nhiều biểu diễn.

</details>

<details>
<summary>c) Step Builder (type-safe)</summary>

Dùng **các interface khác nhau cho từng bước** để compiler **bắt buộc** thứ tự và các bước bắt buộc:

```csharp
public interface INeedName   { INeedHp Named(string n); }
public interface INeedHp     { IOptional WithHp(int hp); }
public interface IOptional   { IOptional Flying(); IOptional Elite(); EnemySpec Build(); }
// new EnemyStepBuilder().Named("Bat").WithHp(30).Flying().Build();   ← quên Named() thì không compile được
```

Chặt chẽ nhất, nhưng nhiều boilerplate. Dùng cho API công khai hoặc thư viện.

</details>

<details>
<summary>d) Builder dạng <code>record</code> + <code>with</code> (C# 9+)</summary>

Nếu phiên bản C# của Unity hỗ trợ: `var elite = baseSpec with { Hp = 200, Rank = Rank.Elite };`. Đây là "builder" sao chép và sửa có sẵn trong ngôn ngữ. Lưu ý: Unity 2021.2+ dùng C# 9, nhưng `record` cần thêm một type `IsExternalInit` do bạn tự khai báo.

</details>

<details>
<summary>e) Builder kèm preset (Director nhẹ)</summary>

Các static method trả về builder đã cấu hình sẵn (`EnemyRecipes.Bat()`), rồi client tùy biến tiếp.

</details>

<details>
<summary>f) Builder không trả về <code>this</code> mà trả về builder mới (immutable builder)</summary>

Mỗi bước tạo một builder mới, nên an toàn khi chia nhánh: `var baseB = ...; var a = baseB.Flying(); var b = baseB.Elite();`.

</details>

### 12. Related Patterns: phân biệt theo Intent

#### Builder vs Factory

| | Builder | Factory (Method / Abstract) |
|---|---|---|
| **Trả lời** | "Cấu hình **như thế nào**?" | "Tạo **cái gì**?" |
| **Số bước** | **Nhiều bước** | **Một bước** |
| **Trả sản phẩm** | Ở **cuối** (`Build()`) | **Ngay** |
| **Ví dụ** | `new EnemyBuilder().Flying().Elite().Build()` | `factory.CreateEnemy(EnemyType.Bat)` |

Hay **kết hợp**: `EnemyFactory.Create(type)` gọi `EnemyRecipes.For(type).Build()`.

#### Các pattern khác

| Pattern | Khác Builder ở đâu |
|---|---|
| **Template Method** | Cũng cố định thứ tự bước, nhưng bằng **kế thừa**. Builder dùng **composition** |
| **Composite** | Là *cấu trúc* cây. Builder thường dùng để **dựng** cây đó |
| **Prototype** | **Clone mẫu có sẵn** rồi sửa, gọn hơn khi các biến thể gần giống nhau. Builder xây **từ đầu** |

### 13. Pattern Combination: kết hợp với pattern khác

| Kết hợp | Để làm gì |
|---|---|
| **+ Composite** | Dựng Behaviour Tree, dungeon gồm phòng chứa phòng |
| **+ Factory** | Factory chọn công thức theo loại |
| **+ Strategy** | Director là thuật toán sinh map (BSP, Cellular Automata, WFC), builder là biểu diễn |
| **+ Decorator** | Dựng chuỗi nâng cấp vũ khí từ save ([bài 09](decorator.html)) |
| **+ Prototype** | Bắt đầu từ một mẫu rồi sửa thêm |
| **+ Flyweight** | Sản phẩm bất biến có thể cache và chia sẻ |

```mermaid
flowchart LR
    ALG["Director: thuật toán sinh map<br/>(BSP / Cellular / WFC)"] --> IB{{IDungeonBuilder}}
    IB -.-> S[SceneBuilder → GameObjects]
    IB -.-> M[MinimapBuilder → Texture2D]
    IB -.-> J[JsonBuilder → save file]
    IB -.-> G[GizmoBuilder → debug]
```

---

## Bài tập thực hành

**Bài 1: tự triển khai.** `WeaponBuilder`: `.Base(WeaponType.Sword)`, `.WithDamage(int)`, `.WithRarity(Rarity)` (nhân damage, thêm dòng chỉ số phụ), `.AddAffix(Affix)`, `.Build()`. Tối đa 3 affix với Rare, 5 với Legendary, không trùng loại.

<details>
<summary>Xem gợi ý</summary>

- Kiểm tra affix trong `Build()` hay ngay trong `AddAffix()`? Nếu `WithRarity()` được gọi **sau** `AddAffix()` thì sao?
- Viết thêm preset `WeaponRecipes.StarterSword()`.

</details>

**Bài 2: refactor.** `new Projectile(prefab, speed, damage, lifetime, gravity, homing, homingStrength, pierce, bounce, explodeOnHit, explodeRadius, trailColor)` ở 25 chỗ. `homingStrength > 0` chỉ khi `homing`, `explodeRadius > 0` chỉ khi `explodeOnHit`.

<details>
<summary>Xem gợi ý</summary>

Gộp tham số liên quan: `.Homing(strength)`, `.Explodes(radius)`. Trạng thái sai **không thể tạo ra** nên `Build()` khỏi kiểm tra.

</details>

**Bài 3: mở rộng.** Thêm **builder thứ ba** cho dungeon (mục 5B), xuất JSON. Director có phải sửa không? Thêm bước `AddTrap(Vector2Int)` thì bao nhiêu builder phải sửa?

**Bài 4: giải cách khác.** Làm bài 2 bằng **named arguments + optional parameters**. Đọc dễ hơn không? Kiểm tra ràng buộc ở đâu? Có bất biến được không?

**Bài 5: dự án của bạn.** Tìm constructor từ 6 tham số, hoặc đoạn "tạo object rồi set 8 property". Builder, named arguments hay ScriptableObject hợp nhất?

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Constructor nhiều tham số khó đọc, dễ nhầm, không kiểm tra ràng buộc; dùng setter thì object nửa vời |
| **What** | Tách việc xây dựng ra object riêng gồm các bước có tên, trả sản phẩm ở `Build()` |
| **How** | Fluent: method trả `this`, `Build()` kiểm tra rồi tạo product bất biến. GoF: director gọi các bước trên `IBuilder` |
| **When** | Nhiều tùy chọn và ràng buộc, nhiều bước, nhiều biểu diễn, dữ liệu test. Không dùng cho object đơn giản |
| **Trade-off** | Được: dễ đọc, an toàn, hợp lệ. Mất: boilerplate, phải đồng bộ với product, lỗi lộ lúc runtime |
