---
title: Builder
slug: builder
kind: pattern
order: 15
stage: Chặng 4 — Tổ chức hệ thống lớn
category: Creational
difficulty: 2
frequency: Trung bình
tagline: Tách việc xây dựng một object phức tạp ra khỏi biểu diễn của nó, để cùng một quy trình xây có thể tạo ra các biểu diễn khác nhau.
unity: Dựng enemy/vũ khí nhiều tùy chọn, sinh dungeon theo bước, dựng Mesh, Behaviour Tree, dữ liệu test
---

# Builder Pattern

> **Intent:** **Tách việc xây dựng** một object phức tạp **khỏi biểu diễn** của nó, để **cùng một quy trình xây dựng** có thể tạo ra **các biểu diễn khác nhau**.

<div class="key-box">

**Một câu để nhớ:** *"Lắp ráp từng bước, nhận thành phẩm ở cuối." Thay vì một constructor 12 tham số, bạn gọi `.WithHp(200).WithArmor(10).Flying().Build()`, đọc lên như một câu văn.*

**Ẩn dụ đời thường:** Đặt bánh mì ở quầy: "Một ổ, **thêm** pate, **thêm** chả, **không** hành, **thêm** ớt, **nướng** giòn." Người bán (builder) lắp từng bước theo yêu cầu của bạn, xong mới đưa ổ bánh. Một "combo đặc biệt" (director) là một chuỗi bước định sẵn.

</div>

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

Game có hệ thống sinh enemy với rất nhiều tùy chọn:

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

**Code thông thường gãy ở đâu?**

| Vấn đề | Hậu quả thực tế |
|---|---|
| **"Telescoping constructor"**: quá nhiều tham số | Đọc `new EnemyConfig("Bat", 30, 0, 6f, true, false, 1.2f, 5, ...)`: `true` thứ nhất là gì? `0` là armor hay crit? |
| **Dễ truyền nhầm thứ tự** | Đổi chỗ `hp` và `damage` (cùng kiểu `int`), compiler không báo lỗi |
| **Phần lớn tham số là mặc định** | 80% enemy không bay, không phải elite, không có element. Vẫn phải truyền đủ |
| **Ràng buộc giữa các tham số không được kiểm tra** | `ranged = true` nhưng `attackRange = 1.2f`? `isBoss = true` nhưng `hp = 30`? |
| **Object có thể ở trạng thái "nửa vời"** | Nếu dùng setter (`e.Hp = ...; e.Armor = ...;`), object tồn tại trước khi được cấu hình xong, ai đó có thể dùng nó giữa chừng |
| **Quy trình tạo nhiều bước** | Tạo boss cần: tạo base → gắn AI → gắn health bar → thêm phase → đăng ký với BossUI. Bước nào quên là bug |

> [!NOTE]
> Mùi code cần nhận ra: **constructor với nhiều tham số** (từ khoảng 5 trở lên, nhất là nhiều tham số cùng kiểu hoặc kiểu `bool`), **nhiều overload constructor**, hoặc **chuỗi setter dài** để cấu hình một object trước khi dùng.

### 2. Solution & Intent: ý tưởng giải quyết

1. Tách việc **cấu hình** sang một object riêng: **Builder**.
2. Builder có các method **đặt tên rõ ràng** cho từng bước: `WithHp()`, `Flying()`, `Elite()`. Mỗi method **trả về chính builder** để gọi nối tiếp (*fluent interface*).
3. Builder giữ **giá trị mặc định hợp lý**, nên chỉ cần gọi những bước khác mặc định.
4. Method **`Build()`** ở cuối **kiểm tra ràng buộc** và trả về object **hoàn chỉnh, hợp lệ** (lý tưởng là bất biến).
5. (Tùy chọn) Một **Director** đóng gói các **công thức** xây dựng hay dùng: `MakeBat()`, `MakeEliteOrc()`.

```mermaid
flowchart LR
    C[Client] --> B["EnemyBuilder"]
    B -->|".Named('Bat')"| B
    B -->|".WithHp(30)"| B
    B -->|".Flying()"| B
    B -->|".Build() → kiểm tra ràng buộc"| P(["EnemyConfig<br/>hoàn chỉnh, bất biến"])
    D["Director<br/>EnemyRecipes.Bat(builder)"] -.->|gọi chuỗi bước định sẵn| B
```

**Bản chất:** Builder biến **"một lời gọi khổng lồ khó đọc"** thành **"một chuỗi bước nhỏ có tên"**, và chỉ trao ra sản phẩm khi nó **đã đầy đủ và hợp lệ**.

### 3. Applicability: khi nào nên và không nên dùng

**✅ Nên dùng khi:**

- Object có **nhiều tham số tùy chọn** (đa số có giá trị mặc định).
- Việc tạo object gồm **nhiều bước theo thứ tự** (sinh dungeon: layout → phòng → hành lang → cửa → enemy → loot).
- Muốn **cùng một quy trình** tạo ra **nhiều biểu diễn khác nhau** (cùng các bước "thêm tường, thêm cửa" nhưng một builder tạo GameObject thật, một builder tạo minimap texture, một builder xuất JSON).
- Muốn sản phẩm **bất biến (immutable)** và **luôn hợp lệ** khi được tạo ra.
- Tạo **dữ liệu test** dễ đọc: `new PlayerBuilder().WithLevel(10).WithItem("sword").Build()`.

**❌ Không nên dùng khi:**

- Object **đơn giản**, chỉ vài tham số. Constructor hoặc **object initializer** của C# là đủ (xem tip bên dưới).
- Trong Unity, dữ liệu cấu hình **do designer nhập trong Inspector**. **ScriptableObject** đã là "builder trực quan" rồi.
- Bạn không cần kiểm tra ràng buộc, không cần bất biến, không có nhiều bước. Builder chỉ thêm boilerplate.

> [!TIP]
> **"Chỉ có 3–4 tham số thì có cần Builder không?"** Không. C# có sẵn những thứ giải quyết phần lớn vấn đề "đọc khó":
> - **Named arguments:** `new EnemyConfig(name: "Bat", hp: 30, flying: true)`
> - **Optional parameters:** `EnemyConfig(string name, int hp = 100, bool flying = false)`
> - **Object initializer:** `new EnemyConfig { Name = "Bat", Hp = 30, Flying = true }`
>
> Builder chỉ thực sự cần khi có thêm **ràng buộc phức tạp**, **nhiều bước theo thứ tự**, **nhiều biểu diễn**, hoặc cần **bất biến** sau khi tạo.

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
| **Builder** (interface) | Khai báo các bước xây dựng | `IDungeonBuilder` |
| **Concrete Builder** | Cài đặt các bước, giữ sản phẩm đang dựng, trả về sản phẩm | `SceneDungeonBuilder`, `MinimapDungeonBuilder` |
| **Product** | Object kết quả. Các builder khác nhau có thể tạo ra **các loại sản phẩm khác nhau** | `GameObject` dungeon, `Texture2D` minimap |
| **Director** (tùy chọn) | Biết **thứ tự** gọi các bước để tạo một cấu hình cụ thể | `DungeonGenerator` |

> [!NOTE]
> Trong thực tế có **hai "trường phái" Builder**:
> 1. **GoF Builder** (có Director và nhiều Concrete Builder): giải quyết bài toán "cùng quy trình, nhiều biểu diễn".
> 2. **Fluent Builder** (kiểu *Effective Java* của Joshua Bloch): giải quyết bài toán "constructor quá nhiều tham số, cần object bất biến". Thường không có director và chỉ một builder.
>
> Bài này trình bày cả hai, vì cả hai đều rất phổ biến.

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
> **Thứ tự các bước có thể quan trọng.** Trong ví dụ trên, `Elite()` nhân HP **hiện tại** lên 2.5, nên `.WithHp(80).Elite()` cho ra 200 HP, còn `.Elite().WithHp(80)` cho ra 80 HP. Nếu thứ tự không nên ảnh hưởng, hãy để `Elite()` chỉ **đặt cờ** và tính toán trong `Build()`. Đây là quyết định thiết kế bạn cần đưa ra có chủ đích.

#### Phần B: GoF Builder, cùng quy trình nhưng nhiều biểu diễn (sinh dungeon)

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
> Đây là ý nghĩa thật của "**tách quy trình khỏi biểu diễn**": thuật toán sinh dungeon (director) **viết một lần**, rồi cắm builder khác để được sản phẩm khác: scene 3D, minimap, file JSON để lưu, hay bản debug vẽ bằng `Gizmos`.

> [!NOTE]
> Ví dụ trên tạo một `Instantiate` cho mỗi ô sàn để dễ hiểu. Dungeon thật nên dùng `Tilemap`, gộp mesh, hoặc GPU instancing để không tạo hàng nghìn GameObject.

### 6. Refactoring: từ constructor khổng lồ sang Builder

**Bước 0: nhận diện.** `new EnemyConfig(...)` có 15 tham số. Đếm số chỗ gọi: có 40 chỗ, và mỗi chỗ phải truyền đủ 15 giá trị. Đã có 2 bug do truyền nhầm thứ tự (`hp` ↔ `damage`).

**Bước 1: liệt kê tham số và phân loại:** bắt buộc (`name`), có mặc định (`armor = 0`, `flying = false`…), có ràng buộc với nhau (`ranged` ↔ `attackRange`).

**Bước 2: tạo Builder với giá trị mặc định** và một method có tên cho từng tham số (hoặc nhóm tham số liên quan: `Ranged(dmg, range)` đặt 3 thứ cùng lúc, nên không thể có "ranged nhưng tầm 1.2m").

> **Builder có cần interface không?** Với **Fluent Builder**: thường **không**, vì chỉ có một builder. Với **GoF Builder** (nhiều biểu diễn): **có**, `IDungeonBuilder` là thứ cho phép director làm việc với mọi builder.

**Bước 3: chuyển logic kiểm tra vào `Build()`.** Mọi ràng buộc trước đây rải ở nơi gọi (hoặc không có) giờ nằm một chỗ.

**Bước 4: thay dần các chỗ gọi.**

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

> **Vì sao tách việc xây dựng sang class riêng thay vì dùng setter trên chính `EnemySpec`?** (1) Sản phẩm **không bao giờ ở trạng thái nửa vời**: chỉ tồn tại sau `Build()`. (2) Sản phẩm có thể **bất biến**, nên an toàn khi chia sẻ (nhiều spawner cùng dùng một `EnemySpec`). (3) **Ràng buộc kiểm tra một chỗ**, trước khi ai đó dùng sản phẩm.

**Bước 5: (tùy chọn) thêm Director / recipes** cho các cấu hình lặp lại:

```csharp
public static class EnemyRecipes
{
    public static EnemyBuilder Bat()      => new EnemyBuilder().Named("Bat").WithHp(30).Flying().WithSpeed(6f).Melee(5, 1.2f);
    public static EnemyBuilder Skeleton() => new EnemyBuilder().Named("Skeleton").WithHp(60).WithArmor(2).Melee(12);
}
// Dùng và tùy biến tiếp: EnemyRecipes.Skeleton().OfElement(Element.Ice).Elite().Build();
```

### 7. Examples: ví dụ minh họa

#### Ví dụ cơ bản: `StringBuilder` (Builder trong .NET)

```csharp
var sb = new System.Text.StringBuilder();
sb.Append("HP: ").Append(hp).Append('/').Append(maxHp).AppendLine();
string text = sb.ToString();   // Build()
```

Nối chuỗi bằng `+` trong vòng lặp tạo ra rất nhiều string tạm (GC). `StringBuilder` dựng từng phần vào buffer rồi tạo string **một lần** ở cuối.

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

#### Ví dụ thực tế 2: dữ liệu test dễ đọc (Test Data Builder)

```csharp
[Test]
public void Player_WithFireResist_TakesHalfFireDamage()
{
    var player = new PlayerBuilder().WithHp(100).WithResist(Element.Fire, 0.5f).Build();
    player.TakeDamage(40, Element.Fire);
    Assert.AreEqual(80, player.Hp);
}
```

Test chỉ nêu **những gì quan trọng với test đó**. Mọi thứ còn lại dùng giá trị mặc định của builder. Đây là một trong những ứng dụng Builder mình khuyên dùng nhất.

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

Builder dùng một **stack** nội bộ để biết đang thêm node vào composite nào (`Selector()`/`Sequence()` push, `End()` pop). Đây là sự kết hợp **Builder + Composite**.

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **Code tạo object dễ đọc**, tự giải thích | **Thêm class** (builder) và nhiều method, nhiều boilerplate |
| **Không truyền nhầm tham số** (mỗi bước có tên) | Phải **giữ builder đồng bộ** với product khi thêm field |
| **Giá trị mặc định** rõ ràng, chỉ nêu điểm khác biệt | Lỗi ràng buộc chỉ phát hiện **lúc runtime** (khi `Build()`), không phải compile time |
| **Kiểm tra ràng buộc tập trung** trong `Build()` | Overkill cho object đơn giản (C# đã có named args, object initializer) |
| Sản phẩm có thể **bất biến** và luôn hợp lệ | Fluent API có thể **che giấu thứ tự quan trọng** giữa các bước |
| (GoF) **cùng quy trình, nhiều biểu diễn** | |

### 9. Common Mistakes: lỗi thường gặp

**❌ 1. Builder cho object 3 tham số.** ✅ Dùng constructor, named arguments hoặc object initializer.

**❌ 2. `Build()` không kiểm tra gì.** Builder chỉ là "setter đội lốt", mất một nửa giá trị. ✅ Đặt mọi ràng buộc vào `Build()`.

**❌ 3. Tái sử dụng builder sau `Build()` và vô tình chia sẻ state.**

```csharp
var b = new EnemyBuilder().Drops("coin");
var e1 = b.Build();
b.Drops("gem");
var e2 = b.Build();   // e1.Loot có bị dính "gem" không?
```

Nếu `EnemySpec` giữ **tham chiếu** tới `List` của builder thì e1 bị ảnh hưởng. ✅ **Copy** dữ liệu khi `Build()` (như `loot.ToArray()` ở ví dụ). Hoặc quy ước rõ builder chỉ dùng một lần.

**❌ 4. Product vẫn có public setter.** Builder đảm bảo hợp lệ lúc tạo, rồi ai đó `spec.Hp = -5` sau đó. ✅ Product chỉ có getter (hoặc `init`-only setter nếu phiên bản C# cho phép).

**❌ 5. Nhầm Builder với Factory.** Gọi `EnemyBuilder.Create(type)` (một bước, chọn loại) là Factory. Builder là **nhiều bước cấu hình** cho **một** sản phẩm.

**❌ 6. Bỏ qua ScriptableObject.** Viết builder cho dữ liệu mà designer cần chỉnh. ✅ Dữ liệu tĩnh do designer chỉnh dùng SO + Inspector. Builder dành cho cấu hình **lúc runtime bằng code** (sinh thủ tục, test, modding).

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Builder thể hiện nó thế nào |
|---|---|
| **Single Responsibility (S)** | Tách "cách xây" khỏi "sản phẩm là gì" |
| **Open/Closed (O)** | (GoF) Thêm biểu diễn mới = thêm builder mới, director không đổi |
| **Make illegal states unrepresentable** | Sản phẩm chỉ tồn tại sau khi đã hợp lệ |
| **Immutability** | Sản phẩm bất biến, an toàn khi chia sẻ |
| **Readability / Intention-revealing names** | Mỗi bước có tên nói rõ ý định |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

**a) Fluent Builder** (Bloch style): như phần A ở mục 5. Phổ biến nhất.

**b) GoF Builder + Director**: như phần B ở mục 5. Dùng khi có nhiều biểu diễn.

**c) Step Builder (type-safe).** Dùng **các interface khác nhau cho từng bước** để compiler **bắt buộc** thứ tự và các bước bắt buộc:

```csharp
public interface INeedName   { INeedHp Named(string n); }
public interface INeedHp     { IOptional WithHp(int hp); }
public interface IOptional   { IOptional Flying(); IOptional Elite(); EnemySpec Build(); }
// new EnemyStepBuilder().Named("Bat").WithHp(30).Flying().Build();   ← quên Named() thì không compile được
```

Chặt chẽ nhất, nhưng nhiều boilerplate. Dùng cho API công khai hoặc thư viện.

**d) Builder dạng `record` + `with` (C# 9+).** Nếu phiên bản C# của Unity hỗ trợ: `var elite = baseSpec with { Hp = 200, Rank = Rank.Elite };`. Đây là "builder" sao chép và sửa có sẵn trong ngôn ngữ. Lưu ý: Unity 2021.2+ dùng C# 9, nhưng `record` cần thêm một type `IsExternalInit` do bạn tự khai báo.

**e) Builder kèm preset (Director nhẹ).** Các static method trả về builder đã cấu hình sẵn (`EnemyRecipes.Bat()`), rồi client tùy biến tiếp.

**f) Builder không trả về `this` mà trả về builder mới (immutable builder).** Mỗi bước tạo một builder mới, nên an toàn khi chia nhánh: `var baseB = ...; var a = baseB.Flying(); var b = baseB.Elite();`.

### 12. Related Patterns: phân biệt theo Intent

#### Builder vs Abstract Factory / Factory Method

| Tiêu chí | Builder | Factory (Method / Abstract) |
|---|---|---|
| **Intent** | Xây **một** object phức tạp **qua nhiều bước** | Quyết định **tạo loại nào**, trong **một bước** |
| **Câu hỏi trả lời** | "Cấu hình **như thế nào**?" | "Tạo **cái gì**?" |
| **Trả về sản phẩm** | Ở **cuối** (`Build()`) | **Ngay** |
| **Client tham gia** | Client gọi từng bước (hoặc director) | Client chỉ gọi một method |
| **Ví dụ** | `new EnemyBuilder().Flying().Elite().Build()` | `factory.CreateEnemy(EnemyType.Bat)` |

Chúng thường **kết hợp**: một factory dùng builder bên trong (`EnemyFactory.Create(type)` → `EnemyRecipes.For(type).Build()`).

#### Builder vs Template Method

Director của Builder giống template method (thứ tự bước cố định). Nhưng **Builder dùng composition** (director gọi các method của một builder được truyền vào), còn **Template Method dùng kế thừa** (class con override bước).

#### Builder vs Composite

Builder thường được dùng để **dựng cây Composite** (Behaviour Tree, UI hierarchy, menu) một cách dễ đọc.

#### Builder vs Prototype

**Prototype**: tạo mới bằng cách **clone một mẫu có sẵn** rồi sửa. **Builder**: tạo mới **từ đầu** qua các bước. Khi cần nhiều biến thể *gần giống* một mẫu, Prototype (hoặc `with` expression) có thể gọn hơn.

### 13. Pattern Combination: kết hợp với pattern khác

- **Builder + Composite:** dựng cây (Behaviour Tree, dungeon gồm phòng chứa phòng).
- **Builder + Factory:** factory chọn recipe (builder đã cấu hình sẵn) theo loại.
- **Builder + Director + Strategy:** director là thuật toán sinh map (BSP, Cellular Automata, Wave Function Collapse), builder là biểu diễn. Hai trục thay đổi độc lập.
- **Builder + Decorator:** builder dựng chuỗi decorator (vũ khí + các nâng cấp) từ danh sách đã lưu (bài 09).
- **Builder + Prototype:** builder bắt đầu từ một prototype rồi sửa thêm.
- **Builder + Singleton/Flyweight:** sản phẩm bất biến từ builder có thể được cache và chia sẻ (flyweight).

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

**Bài 1: tự triển khai.** Viết `WeaponBuilder` fluent: `.Base(WeaponType.Sword)`, `.WithDamage(int)`, `.WithRarity(Rarity)` (rarity tự động nhân damage và thêm số dòng chỉ số phụ), `.AddAffix(Affix)`, `.Build()`. Ràng buộc: tối đa 3 affix với Rare, 5 với Legendary; không có hai affix trùng loại. Không nhìn code mẫu.

<details>
<summary>Xem gợi ý</summary>

- Kiểm tra ràng buộc affix trong `Build()`, hay ngay trong `AddAffix()`? Cách nào cho thông báo lỗi tốt hơn? Nếu `WithRarity()` được gọi **sau** `AddAffix()` thì sao?
- Viết thêm `WeaponRecipes.StarterSword()` làm preset.

</details>

**Bài 2: refactor.** Có `new Projectile(prefab, speed, damage, lifetime, gravity, homing, homingStrength, pierce, bounce, explodeOnHit, explodeRadius, trailColor)` được gọi ở 25 chỗ. Refactor bằng Builder. Ràng buộc: `homingStrength > 0` chỉ khi `homing`; `explodeRadius > 0` chỉ khi `explodeOnHit`.

<details>
<summary>Xem gợi ý</summary>

Gộp tham số liên quan thành một bước: `.Homing(strength)` (đặt cả `homing = true` và `strength`), `.Explodes(radius)`. Như vậy trạng thái sai (homing tắt nhưng có strength) **không thể tạo ra**, và `Build()` không cần kiểm tra điều đó nữa.

</details>

**Bài 3: kiểm tra khả năng mở rộng.** Thêm vào ví dụ dungeon (mục 5B) một **builder thứ ba** xuất ra JSON để lưu và chia sẻ dungeon theo seed. Director có phải sửa không? Thêm bước mới `AddTrap(Vector2Int)`: bao nhiêu builder phải sửa?

**Bài 4: giải bằng cách khác.** Giải bài 2 bằng **named arguments + optional parameters** của C#. So sánh: đọc dễ hơn hay khó hơn? Ràng buộc kiểm tra ở đâu? Có tạo được object bất biến không?

**Bài 5: tìm trong dự án của bạn.** Tìm constructor hoặc method có từ 6 tham số trở lên, hoặc các đoạn "tạo object rồi set 8 property liên tiếp". Builder, named arguments, hay ScriptableObject sẽ hợp nhất?

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Vì constructor nhiều tham số khó đọc, dễ truyền nhầm, không kiểm tra ràng buộc, và object dựng bằng setter có thể ở trạng thái nửa vời |
| **What** | Tách việc xây dựng ra một object riêng, gồm các bước có tên, và trả sản phẩm hoàn chỉnh ở `Build()` |
| **How** | Fluent builder: method trả về `this`, giá trị mặc định, `Build()` kiểm tra rồi tạo product bất biến. GoF: director gọi các bước trên `IBuilder`, mỗi builder tạo một biểu diễn khác nhau |
| **When** | Nhiều tham số tùy chọn và ràng buộc, nhiều bước, nhiều biểu diễn, cần bất biến, dữ liệu test. **Không** dùng cho object đơn giản hoặc dữ liệu designer chỉnh (dùng SO) |
| **Trade-off** | Được: dễ đọc, an toàn, hợp lệ, linh hoạt biểu diễn. Mất: boilerplate, phải đồng bộ với product, lỗi phát hiện lúc runtime |
