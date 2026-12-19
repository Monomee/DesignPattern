---
title: Decorator
slug: decorator
kind: pattern
order: 9
stage: Chặng 3 — Tạo và bọc object
category: Structural
difficulty: 3
frequency: Trung bình
hook: Bọc thêm hành vi như lớp vỏ
tagline: Gắn thêm hành vi cho object một cách động bằng cách bọc nó trong các lớp vỏ có cùng interface.
unity: Nâng cấp vũ khí kiểu roguelite, buff/debuff chồng nhau, pipeline tính damage, bọc service thêm log/cache
---

# Decorator Pattern

<div class="key-box">

**Bọc thêm lớp áo, không phẫu thuật cơ thể.** Mỗi decorator là lớp vỏ **cùng hình dạng** với vật bên trong: làm thêm chút việc rồi chuyển tiếp vào trong.

**Ví dụ đời thường:** trà sữa thêm trân châu, thêm pudding, thêm kem cheese. Mỗi topping "bọc" ly trước đó, cộng thêm giá. Quán không cần món "TràSữaTrânChâuPuddingKemCheese" trong menu.

</div>

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

Game roguelite, sau mỗi màn chọn **nâng cấp** vũ khí: *Bắn đôi*, *Đạn lửa*, *Xuyên thấu*, *Tốc độ bắn +20%*… **Chồng lên nhau** được, lấy **trùng** cũng được.

**Cách 1: kế thừa** (bùng nổ class)

```csharp
class Pistol : Weapon { }
class FirePistol : Pistol { }
class DoubleShotPistol : Pistol { }
class FireDoubleShotPistol : Pistol { }          // lửa + đôi
class PiercingFireDoubleShotPistol : Pistol { }  // lửa + đôi + xuyên
// 5 nâng cấp → 2^5 = 32 class cho mỗi vũ khí. 4 vũ khí → 128 class. Chưa tính lấy trùng.
```

**Cách 2: một class đủ thứ cờ** (God class)

```csharp
public class Weapon : MonoBehaviour
{
    public bool hasFire, hasPiercing, hasBounce;
    public int doubleShotStacks;
    public float fireRateBonus;

    public void Fire()
    {
        int shots = 1 + doubleShotStacks;
        for (int i = 0; i < shots; i++)
        {
            var b = SpawnBullet(i);
            if (hasFire)     b.AddBurn(3f);
            if (hasPiercing) b.pierceCount = 3;
            if (hasBounce)   b.bounceCount = 2;
            // mỗi nâng cấp mới là một if mới, ở đây và ở 5 chỗ khác (UI mô tả, tính DPS, save/load…)
        }
    }
}
```

**Gãy ở đâu?**

| Vấn đề | Hậu quả |
|---|---|
| **Kế thừa: bùng nổ tổ hợp** | 2ⁿ class |
| **Kế thừa: cố định lúc compile** | Không thêm được "đạn lửa" cho khẩu súng *đang có* |
| **God class: nâng cấp nào cũng sửa lõi** | 40 nâng cấp là `Weapon` 2000 dòng |
| **Thứ tự khó kiểm soát** | Phụ thuộc thứ tự các dòng `if` |
| **Khó bỏ một nâng cấp** | Buff 10 giây phải nhớ tắt đúng cờ, đúng số stack |

> [!NOTE]
> Mùi code: **các tính năng bổ sung kết hợp tự do**, mỗi cái **"làm thêm"** quanh một hành vi gốc chứ không thay thế nó.

### 2. Solution & Intent: ý tưởng giải quyết

1. **Interface chung** `IWeapon` có `Fire(...)`.
2. **Vũ khí gốc** `Pistol` implement `IWeapon`.
3. Mỗi **nâng cấp** là một decorator: cũng là `IWeapon`, **giữ một `IWeapon` bên trong**, làm việc của mình rồi gọi `inner.Fire()`.
4. Cùng interface nên **bọc chồng bao nhiêu lớp cũng được**. Client chỉ thấy một `IWeapon`.

```mermaid
flowchart LR
    C[Player gọi<br/>weapon.Fire] --> D3
    subgraph D3["🔥 FireDecorator"]
        subgraph D2["✌️ DoubleShotDecorator"]
            subgraph D1["🎯 PiercingDecorator"]
                P["🔫 Pistol (gốc)"]
            end
        end
    end
```

**Bản chất:** **composition đệ quy**, mở rộng hành vi **lúc runtime**. n tính năng chỉ cần **n class**, không phải 2ⁿ.

### 3. Applicability: khi nào nên và không nên dùng

<div class="cols">
<div>

**✅ Nên dùng**

- **Thêm bớt hành vi lúc runtime** cho từng object: buff, nâng cấp nhặt được
- Tính năng **kết hợp tự do**
- **Bọc một service** để thêm log, cache, retry mà không sửa nó (hoặc không sửa được)
- Mỗi tính năng nằm riêng một class

</div>
<div>

**❌ Không nên**

- Chỉ 1–2 tính năng cố định: một `if` là đủ
- Cần **thay ruột** object: đó là **Strategy**
- Hay phải **gỡ một lớp ở giữa**
- **Chỉ đổi số liệu** (damage +10%): danh sách modifier dễ hơn (mục 11b)

</div>
</div>

> [!TIP]
> 1–2 nâng cấp thì `bool hasFire` là đủ. Decorator đáng giá khi có ≥ 3–4 tính năng kết hợp tự do, hoặc khi bọc **thứ bạn không được sửa**.

---

## Giai đoạn 2 — How

### 4. Structure: cấu trúc tổng quát

```mermaid
classDiagram
    class IComponent {
        <<interface>>
        +Operation()
    }
    class ConcreteComponent {
        +Operation()
    }
    class BaseDecorator {
        <<abstract>>
        #IComponent wrappee
        +BaseDecorator(IComponent c)
        +Operation()
    }
    class ConcreteDecoratorA {
        +Operation()
        -ExtraBehavior()
    }
    class ConcreteDecoratorB {
        +Operation()
    }
    IComponent <|.. ConcreteComponent
    IComponent <|.. BaseDecorator
    BaseDecorator o--> IComponent : wraps
    BaseDecorator <|-- ConcreteDecoratorA
    BaseDecorator <|-- ConcreteDecoratorB
```

| Vai trò | Trách nhiệm | Trong ví dụ |
|---|---|---|
| **Component** | Interface chung cho gốc và decorator | `IWeapon` |
| **Concrete Component** | Object gốc | `Pistol` |
| **Base Decorator** | **Giữ một Component bên trong**, mặc định chuyển tiếp mọi lời gọi | `WeaponDecorator` |
| **Concrete Decorator** | **Thêm hành vi** trước hoặc sau khi gọi lớp trong | `FireRoundsDecorator`, `DoubleShotDecorator` |

**Dấu hiệu nhận biết:** decorator vừa **là** một Component (implement), vừa **có** một Component (giữ bên trong). Nhờ vậy mới bọc đệ quy được.

### 5. Implementation: triển khai trong Unity

```csharp
// ===== Dữ liệu được truyền qua chuỗi decorator =====
public class ShotData
{
    public Vector3 Origin;
    public Vector3 Direction;
    public float Damage;
    public int Pierce;
    public float BurnDuration;
    public ShotData Clone() => (ShotData)MemberwiseClone();
}

// ===== Component =====
public interface IWeapon
{
    void Fire(ShotData shot);
    float Cooldown { get; }
    string Describe();                 // dùng cho UI: "Pistol + Lửa + Bắn đôi"
}

// ===== Concrete Component =====
public class Pistol : IWeapon
{
    private readonly BulletSpawner _spawner;
    public Pistol(BulletSpawner spawner) => _spawner = spawner;

    public float Cooldown => 0.4f;
    public void Fire(ShotData shot) => _spawner.Spawn(shot);   // thực sự tạo viên đạn
    public string Describe() => "Pistol";
}
```

```csharp
// ===== Base Decorator: chuyển tiếp mọi thứ =====
public abstract class WeaponDecorator : IWeapon
{
    protected readonly IWeapon inner;
    protected WeaponDecorator(IWeapon inner) => this.inner = inner;

    public virtual void Fire(ShotData shot) => inner.Fire(shot);
    public virtual float Cooldown => inner.Cooldown;
    public virtual string Describe() => inner.Describe();
}

// ===== Concrete Decorators =====
public class FireRoundsDecorator : WeaponDecorator
{
    public FireRoundsDecorator(IWeapon inner) : base(inner) { }

    public override void Fire(ShotData shot)
    {
        shot.BurnDuration += 3f;           // làm thêm TRƯỚC khi chuyển tiếp
        inner.Fire(shot);
    }
    public override string Describe() => inner.Describe() + " + Lửa";
}

public class PiercingDecorator : WeaponDecorator
{
    public PiercingDecorator(IWeapon inner) : base(inner) { }
    public override void Fire(ShotData shot) { shot.Pierce += 2; inner.Fire(shot); }
    public override string Describe() => inner.Describe() + " + Xuyên";
}

public class DoubleShotDecorator : WeaponDecorator
{
    private const float SpreadDeg = 8f;
    public DoubleShotDecorator(IWeapon inner) : base(inner) { }

    public override void Fire(ShotData shot)
    {
        // Gọi lớp trong HAI lần với hai hướng lệch nhau
        var left = shot.Clone();
        left.Direction = Quaternion.Euler(0, -SpreadDeg, 0) * shot.Direction;
        var right = shot.Clone();
        right.Direction = Quaternion.Euler(0, SpreadDeg, 0) * shot.Direction;
        inner.Fire(left);
        inner.Fire(right);
    }
    public override string Describe() => inner.Describe() + " + Bắn đôi";
}

public class RapidFireDecorator : WeaponDecorator
{
    public RapidFireDecorator(IWeapon inner) : base(inner) { }
    public override float Cooldown => inner.Cooldown * 0.8f;   // decorator cũng có thể sửa property
    public override string Describe() => inner.Describe() + " + Nhanh";
}
```

```csharp
// ===== Client =====
public class PlayerShooter : MonoBehaviour
{
    [SerializeField] private BulletSpawner spawner;
    [SerializeField] private Transform muzzle;
    private IWeapon _weapon;
    private float _next;

    void Awake() => _weapon = new Pistol(spawner);

    public void AddUpgrade(System.Func<IWeapon, IWeapon> wrap)
    {
        _weapon = wrap(_weapon);                    // bọc thêm một lớp
        Debug.Log(_weapon.Describe());              // "Pistol + Lửa + Bắn đôi + Bắn đôi"
    }

    void Update()
    {
        if (!Input.GetButton("Fire1") || Time.time < _next) return;
        _next = Time.time + _weapon.Cooldown;
        _weapon.Fire(new ShotData { Origin = muzzle.position, Direction = muzzle.forward, Damage = 10 });
    }
}

// Khi người chơi chọn nâng cấp:
// shooter.AddUpgrade(w => new FireRoundsDecorator(w));
// shooter.AddUpgrade(w => new DoubleShotDecorator(w));
// shooter.AddUpgrade(w => new DoubleShotDecorator(w));   // lấy trùng: bọc thêm lần nữa → 4 tia
```

> [!IMPORTANT]
> **Thứ tự bọc có ý nghĩa.**
>
> - Lửa và Bắn đôi: đặt lớp nào ngoài cũng ra 2 viên có lửa.
> - Decorator có hiệu ứng phụ, như "mỗi lần bắn trừ 1 năng lượng": đặt **ngoài** Bắn đôi thì trừ 1, đặt **trong** thì trừ 2.
>
> Hãy quyết định thứ tự có chủ đích, nếu cần thì sắp theo "priority" khi bọc.

### 6. Refactoring: từ cờ `bool` sang Decorator

**Bước 0: nhận diện.** `Weapon.Fire()` có chuỗi `if (hasX)`, mỗi `if` **thêm việc** quanh "spawn đạn".

**Bước 1: trích `IWeapon`** từ những gì client dùng: `Fire(ShotData)`, `Cooldown`, `Describe()`. Class gốc chỉ giữ phần lõi.

**Bước 2: tạo `WeaponDecorator`** chuyển tiếp mọi lời gọi, chưa đổi hành vi gì.

**Bước 3: mỗi `if` thành một decorator:**

<div class="ba">
<div class="before">
<div class="ba-title">Before: cờ trong class lõi</div>

```csharp
public void Fire()
{
    int shots = 1 + doubleShotStacks;
    for (int i = 0; i < shots; i++) {
        var b = SpawnBullet(i);
        if (hasFire) b.AddBurn(3f);
        if (hasPiercing) b.pierceCount = 3;
        if (hasBounce) b.bounceCount = 2;
    }
}
```

</div>
<div class="after">
<div class="ba-title">After: mỗi tính năng một lớp vỏ</div>

```csharp
// Pistol.Fire: chỉ spawn đạn
// FireRoundsDecorator:  shot.Burn += 3; inner.Fire
// PiercingDecorator:    shot.Pierce += 2; inner.Fire
// DoubleShotDecorator:  inner.Fire x2 (lệch góc)

_weapon = new FireRoundsDecorator(
          new DoubleShotDecorator(
          new Pistol(spawner)));
```

</div>
</div>

<details>
<summary>Vì sao cần interface và class riêng?</summary>

- **Interface:** gốc và decorator phải **cùng kiểu** thì client mới không phân biệt được, và decorator mới bọc được decorator khác.
- **Class riêng:** mỗi nâng cấp có **lý do thay đổi riêng**, test riêng được (bọc một `FakeWeapon` rồi kiểm tra `shot`). Nâng cấp thứ 41 là một file mới.

</details>

**Bước 4: dọn dẹp.** Xóa các cờ `hasX`. UI chỉ cần `_weapon.Describe()`.

**Bước 5: thử thêm *Đạn nảy*.** Tạo `BounceDecorator`, không sửa class cũ nào.

### 7. Examples: ví dụ minh họa

#### Ví dụ cơ bản: tính giá trà sữa

```csharp
public interface IDrink { int Price { get; } string Name { get; } }
public class MilkTea : IDrink { public int Price => 30000; public string Name => "Trà sữa"; }
public abstract class Topping : IDrink
{
    protected readonly IDrink drink; protected Topping(IDrink d) => drink = d;
    public abstract int Price { get; } public abstract string Name { get; }
}
public class Pearl : Topping { public Pearl(IDrink d) : base(d) { } public override int Price => drink.Price + 5000; public override string Name => drink.Name + ", trân châu"; }
public class Cheese : Topping { public Cheese(IDrink d) : base(d) { } public override int Price => drink.Price + 10000; public override string Name => drink.Name + ", kem cheese"; }
// new Cheese(new Pearl(new Pearl(new MilkTea()))) → 50.000đ "Trà sữa, trân châu, trân châu, kem cheese"
```

#### Ví dụ thực tế 1: nhận sát thương qua khiên và giáp

```csharp
public interface IDamageReceiver { void Receive(ref DamageInfo dmg); }

public class HealthReceiver : IDamageReceiver
{
    private readonly Health _hp; public HealthReceiver(Health hp) => _hp = hp;
    public void Receive(ref DamageInfo d) => _hp.Apply(d.Amount);
}

public class ArmorDecorator : IDamageReceiver
{
    private readonly IDamageReceiver _inner; private readonly float _reduction;
    public ArmorDecorator(IDamageReceiver inner, float reduction) { _inner = inner; _reduction = reduction; }
    public void Receive(ref DamageInfo d) { d.Amount *= (1f - _reduction); _inner.Receive(ref d); }
}

public class ShieldDecorator : IDamageReceiver
{
    private readonly IDamageReceiver _inner; private float _shield;
    public ShieldDecorator(IDamageReceiver inner, float shield) { _inner = inner; _shield = shield; }
    public void Receive(ref DamageInfo d)
    {
        float absorbed = Mathf.Min(_shield, d.Amount);
        _shield -= absorbed; d.Amount -= absorbed;
        if (d.Amount > 0) _inner.Receive(ref d);       // khiên đỡ hết thì KHÔNG chuyển tiếp
    }
}
// receiver = new ShieldDecorator(new ArmorDecorator(new HealthReceiver(hp), 0.3f), 50);
```

`ShieldDecorator` có thể **không gọi** lớp trong. Được phép, nhưng nếu chặn là *mục đích chính* thì đó là **Proxy** (mục 12).

#### Ví dụ thực tế 2: thêm log cho service mà không sửa nó

```csharp
public interface ILeaderboardService { System.Threading.Tasks.Task<int> GetRankAsync(string playerId); }

public class LoggingLeaderboard : ILeaderboardService
{
    private readonly ILeaderboardService _inner;
    public LoggingLeaderboard(ILeaderboardService inner) => _inner = inner;
    public async System.Threading.Tasks.Task<int> GetRankAsync(string id)
    {
        var sw = System.Diagnostics.Stopwatch.StartNew();
        var rank = await _inner.GetRankAsync(id);
        Debug.Log($"[Leaderboard] GetRank({id}) = {rank} in {sw.ElapsedMilliseconds}ms");
        return rank;
    }
}
// var svc = new LoggingLeaderboard(new RetryLeaderboard(new HttpLeaderboard(), maxRetries: 3));
```

#### Có sẵn trong .NET

`Stream` là ví dụ kinh điển: `new GZipStream(new BufferedStream(new FileStream(path, FileMode.Open)), CompressionMode.Decompress)`. Mỗi lớp thêm một khả năng, đều là `Stream`.

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **Thêm bớt hành vi lúc runtime** | **Khó gỡ một lớp ở giữa** |
| **n tính năng = n class**, thay vì 2ⁿ | **Thứ tự bọc ảnh hưởng kết quả** |
| Mỗi tính năng một class (SRP) | Nhiều object nhỏ, stack trace dài |
| Không sửa class gốc (OCP) | `weapon is Pistol` trả về `false` khi đã bọc |
| Bọc được cả SDK, sealed class | Interface lớn thì phải chuyển tiếp rất nhiều method |
| | Dựng chuỗi có thể rối, cần Factory/Builder |

### 9. Common Mistakes: lỗi thường gặp

<details>
<summary>1. Decorator quên chuyển tiếp lời gọi</summary>

```csharp
public override void Fire(ShotData s) { s.Pierce += 2; }   // ❌ quên inner.Fire(s) → vũ khí "câm"
```

✅ Mặc định luôn gọi `inner`. Nếu cố ý không gọi thì ghi chú rõ lý do.

</details>

<details>
<summary>2. Kiểm tra kiểu cụ thể sau khi đã bọc</summary>

`if (weapon is Pistol)` luôn sai sau khi bọc. ✅ Thêm thông tin cần thiết vào interface (`WeaponType Type { get; }`, chuyển tiếp qua decorator).

</details>

<details>
<summary>3. Buff tạm thời bằng decorator nhưng không gỡ được</summary>

Buff "Tốc độ bắn 10 giây" bọc ngoài, rồi người chơi nhặt thêm nâng cấp vĩnh viễn (bọc tiếp ra ngoài). Hết 10 giây, buff nằm *ở giữa* chuỗi và không gỡ ra được. ✅ Với hiệu ứng có thời hạn, dùng **danh sách modifier** (mục 11b), hoặc **dựng lại chuỗi** từ danh sách nâng cấp mỗi khi danh sách thay đổi.

</details>

<details>
<summary>4. Decorator sửa dữ liệu dùng chung</summary>

`DoubleShotDecorator` gửi **cùng một** `ShotData` vào lớp trong hai lần và sửa `Direction` giữa hai lần gọi. Nếu lớp trong lưu tham chiếu, cả 2 viên đạn bay cùng hướng. ✅ `Clone()` dữ liệu khi phân nhánh, hoặc dùng struct.

</details>

<details>
<summary>5. Dùng Decorator để thay hẳn hành vi</summary>

Decorator mà không bao giờ gọi `inner` và làm một việc hoàn toàn khác thì thực chất là **Strategy** hoặc **Proxy** đội lốt Decorator. ✅ Chọn đúng pattern theo Intent.

</details>

<details>
<summary>6. Interface quá to</summary>

`IWeapon` có 15 method, nên base decorator phải chuyển tiếp cả 15, dễ quên. ✅ Giữ interface nhỏ (Interface Segregation), và luôn kế thừa từ base decorator thay vì implement trực tiếp.

</details>

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Thể hiện ở Decorator |
|---|---|
| **Open/Closed** | Ví dụ kinh điển: mở rộng mà không sửa class gốc |
| **Single Responsibility** | Mỗi decorator một tính năng |
| **Composition over inheritance** | Các lớp vỏ ghép lại thay cho cây 2ⁿ class |
| **Liskov Substitution** | Decorator thay thế được component, client không phân biệt |
| **Program to an interface** | Mọi thứ làm việc qua `IWeapon` |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

<details>
<summary>a) Decorator dạng MonoBehaviour component</summary>

Mỗi nâng cấp là một component gắn lên GameObject vũ khí. Một `WeaponPipeline` lấy `GetComponents<IShotModifier>()` theo thứ tự và áp dụng. Dễ thấy trong Inspector, dễ bật/tắt, nhưng thực chất đây là biến thể (b).

</details>

<details>
<summary>b) Modifier list / Pipeline (biến thể phổ biến nhất trong game)</summary>

Thay vì bọc lồng nhau, giữ một **danh sách phẳng** các modifier và áp dụng lần lượt:

```csharp
public interface IShotModifier { int Order { get; } void Modify(List<ShotData> shots); }

public class WeaponPipeline
{
    private readonly List<IShotModifier> _mods = new();
    public void Add(IShotModifier m)    { _mods.Add(m); _mods.Sort((a, b) => a.Order.CompareTo(b.Order)); }
    public void Remove(IShotModifier m) => _mods.Remove(m);       // gỡ buff ở giữa: dễ!

    public List<ShotData> Build(ShotData seed)
    {
        var shots = new List<ShotData> { seed };
        foreach (var m in _mods) m.Modify(shots);                  // DoubleShot: nhân đôi list; Fire: gắn burn cho mỗi viên
        return shots;
    }
}
```

Giữ được tinh thần của Decorator (mỗi tính năng một class, kết hợp tự do), đồng thời giải quyết hai điểm yếu: **gỡ lớp ở giữa** và **thứ tự** (sắp theo `Order`). Hệ thống stat kiểu `Stat` + `StatModifier` (Flat, PercentAdd, PercentMult) trong nhiều game RPG cũng thuộc dạng này.

</details>

<details>
<summary>c) Decorator có thể bị gỡ bằng cách dựng lại</summary>

Lưu `List<Func<IWeapon,IWeapon>>` các nâng cấp. Khi danh sách đổi thì dựng lại chuỗi từ vũ khí gốc. Đơn giản và chính xác.

</details>

<details>
<summary>d) Transparent vs semi-transparent</summary>

Decorator **trong suốt** chỉ dùng interface chung. Decorator **bán trong suốt** thêm method mới (VD: `FireRoundsDecorator.BurnDuration`), nhưng client phải biết kiểu cụ thể mới gọi được, nên mất tính trong suốt.

</details>

<details>
<summary>e) Decorator dạng delegate / middleware</summary>

`Func<ShotData, ShotData>` ghép lại bằng LINQ `Aggregate`. Đây là mô hình middleware của ASP.NET Core.

</details>

### 12. Related Patterns: phân biệt theo Intent

#### Decorator vs Proxy: cặp dễ nhầm nhất

Cấu trúc gần như giống hệt, khác ở **Intent**:

| | Decorator | Proxy |
|---|---|---|
| **Intent** | **Bổ sung hành vi** | **Kiểm soát truy cập** |
| **Ai gắn?** | **Client** tự bọc, thường lúc runtime | Được **trao sẵn** cho client, client không biết |
| **Số lớp** | Thường **nhiều** | Thường **một** |
| **Object thật** | Client tạo rồi mới bọc | Proxy có thể **tự tạo** khi cần, hoặc object ở xa |
| **Ví dụ** | Đạn lửa, giáp, khiên | Lazy load asset, kiểm tra quyền, cache server |

> [!TIP]
> **Bỏ lớp vỏ đi thì chương trình còn đúng không?** Bỏ decorator vẫn đúng, chỉ mất tính năng. Bỏ proxy thì có thể sai: asset chưa load, không check quyền.

#### Các pattern khác

| Pattern | Khác Decorator ở đâu |
|---|---|
| **Strategy** | Đổi **ruột** (bắn thẳng thành bắn vòng cung). Decorator đổi **vỏ** (bắn như cũ, thêm lửa) |
| **Composite** | Có **nhiều** con và gom kết quả. Decorator có **một** con và thêm hành vi |
| **Adapter** | **Đổi interface**. Decorator **giữ nguyên** |
| **Chain of Responsibility** | Mỗi handler chọn **xử lý hay chuyển tiếp**, thường chỉ một cái xử lý. Decorator thì **mọi** lớp đều làm phần mình |

### 13. Pattern Combination: kết hợp với pattern khác

| Kết hợp | Để làm gì |
|---|---|
| **+ Factory / Builder** | Dựng chuỗi từ danh sách nâng cấp đã chọn |
| **+ Strategy** | Bọc strategy: `new BurningAttack(new MeleeAttack())` ([bài 01](strategy.html)) |
| **+ Composite** | Bọc cả một nhóm vũ khí |
| **+ Proxy** | Proxy cache bọc ngoài chuỗi decorator logging |
| **+ Observer** | Phát event khi khiên vỡ để UI, SFX phản ứng |

```mermaid
flowchart LR
    SAVE[(Save: danh sách upgrade id)] --> B[WeaponBuilder]
    B -->|bọc theo thứ tự priority| W["Fire( Double( Pierce( Pistol ) ) )"]
    W --> SH[PlayerShooter]
```

---

## Bài tập thực hành

**Bài 1: tự triển khai.** Thần chú cho pháp sư: `ISpell.Cast(target)`, gốc là `Fireball`. Decorator: `Empowered` (damage ×1.5), `Chain` (nảy sang 2 mục tiêu gần nhất), `Lingering` (để lại vùng cháy), `Echo` (cast lại sau 1 giây).

<details>
<summary>Xem gợi ý</summary>

- `Chain` gọi `inner.Cast()` cho nhiều target. `Echo` cần trì hoãn: ai chạy coroutine khi decorator không phải MonoBehaviour? (Truyền vào một `ICoroutineRunner`.)
- So sánh `Echo(Chain(...))` và `Chain(Echo(...))`.

</details>

**Bài 2: refactor.** `CalculateDamage()` có: `dmg = base; if (hasSword) dmg += 10; if (isEnraged) dmg *= 1.5f; if (hasRing) dmg += 5; if (isWeakened) dmg *= 0.7f;`. Đổi thành **modifier pipeline** (mục 11b), `Order` để cộng luôn tính trước nhân. Buff "Enraged" chỉ kéo dài 5 giây.

<details>
<summary>Xem gợi ý</summary>

`StatModifier { float Value; ModType Type; int Order; object Source; }` với `ModType: Flat, PercentMult`. Gỡ buff: `RemoveAllFromSource(enrageBuff)`. Mô hình rất phổ biến cho stat RPG.

</details>

**Bài 3: mở rộng.** Nâng cấp **"viên đạn thứ 5 là chí mạng"** cần **đếm**. Nằm ngoài `DoubleShot` thì đếm theo *lần bóp cò*, nằm trong thì đếm theo *viên đạn*. Chọn vị trí nào, và đảm bảo thế nào?

**Bài 4: giải cách khác.** Làm bài 1 bằng **kế thừa** cho 3 decorator, rồi bằng **cờ bool**. Thêm decorator thứ 5 thì sao?

**Bài 5: dự án của bạn.** Tìm chuỗi `if (hasX) ...; if (hasY) ...;` quanh một hành vi lõi. Có service nào muốn thêm log hay cache mà không sửa code gốc không?

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Tính năng kết hợp tự do làm kế thừa bùng nổ 2ⁿ class, hoặc làm class lõi đầy cờ `if` |
| **What** | Bọc object trong các lớp vỏ cùng interface, mỗi lớp thêm hành vi rồi chuyển tiếp |
| **How** | Decorator vừa implement `IComponent`, vừa giữ một `IComponent` bên trong |
| **When** | Thêm bớt hành vi lúc runtime, kết hợp nhiều tính năng, bọc thứ không sửa được. Không dùng khi cần thay ruột (Strategy) |
| **Trade-off** | Được: linh hoạt, không sửa code cũ. Mất: khó gỡ lớp giữa, thứ tự ảnh hưởng, nhiều object nhỏ |
