---
title: Decorator
slug: decorator
kind: pattern
order: 9
stage: Chặng 3 — Tạo và bọc object
category: Structural
difficulty: 3
frequency: Trung bình
tagline: Gắn thêm hành vi cho object một cách động bằng cách bọc nó trong các lớp vỏ có cùng interface.
unity: Nâng cấp vũ khí kiểu roguelite, buff/debuff chồng nhau, pipeline tính damage, bọc service thêm log/cache
---

# Decorator Pattern

> **Intent:** **Gắn thêm trách nhiệm (hành vi) cho một object một cách động.** Decorator là giải pháp linh hoạt thay cho kế thừa để mở rộng chức năng.

<div class="key-box">

**Một câu để nhớ:** *"Bọc thêm lớp áo, không phẫu thuật cơ thể." Mỗi decorator là một lớp vỏ **có cùng hình dạng** với vật bên trong, làm thêm chút việc rồi chuyển tiếp vào trong.*

**Ẩn dụ đời thường:** Ly trà sữa. Trà sữa cơ bản, thêm trân châu, thêm pudding, thêm kem cheese. Mỗi topping "bọc" ly trước đó: giá cộng thêm, mô tả dài thêm. Bạn có thể kết hợp topping theo bất kỳ thứ tự và số lượng nào mà quán không cần có món "TràSữaTrânChâuPuddingKemCheese" trong menu.

</div>

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

Game roguelite: sau mỗi màn, người chơi chọn **nâng cấp** cho vũ khí: *Bắn đôi*, *Đạn lửa* (gây cháy), *Xuyên thấu*, *Tốc độ bắn +20%*, *Đạn nảy*… Các nâng cấp **chồng được lên nhau**, và có thể lấy **cùng một nâng cấp nhiều lần**.

**Cách 1: kế thừa** (bùng nổ class)

```csharp
class Pistol : Weapon { }
class FirePistol : Pistol { }
class DoubleShotPistol : Pistol { }
class FireDoubleShotPistol : Pistol { }          // lửa + đôi
class PiercingFireDoubleShotPistol : Pistol { }  // lửa + đôi + xuyên
// 5 nâng cấp → 2^5 = 32 class cho mỗi vũ khí. 4 vũ khí → 128 class. Chưa tính lấy trùng.
```

**Cách 2: một class với đủ thứ cờ** (God class)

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

**Code thông thường gãy ở đâu?**

| Vấn đề | Hậu quả thực tế |
|---|---|
| **Kế thừa: bùng nổ tổ hợp** | 2ⁿ class. Không thể làm |
| **Kế thừa: cố định lúc compile** | Không thể "thêm đạn lửa" cho vũ khí *đang tồn tại* lúc runtime |
| **God class: mỗi nâng cấp sửa class lõi** | Vi phạm Open/Closed. Designer muốn 40 nâng cấp thì class `Weapon` 2000 dòng |
| **Thứ tự và tương tác khó kiểm soát** | "Bắn đôi" áp dụng trước hay sau "Xuyên thấu"? Mã hóa bằng thứ tự các dòng `if` |
| **Khó bỏ một nâng cấp** | Hiệu ứng tạm thời (buff 10 giây) phải nhớ tắt đúng cờ, đúng số stack |

> [!NOTE]
> Mùi code cần nhận ra: **các tính năng bổ sung có thể kết hợp tự do**, làm cây kế thừa bùng nổ hoặc làm một class lõi đầy cờ `bool`/`if`. Mỗi tính năng là **"làm thêm"** quanh một hành vi gốc, chứ không thay thế nó.

### 2. Solution & Intent: ý tưởng giải quyết

1. Có một **interface chung** `IWeapon` với `Fire(...)`.
2. **Vũ khí gốc** (`Pistol`) implement `IWeapon`.
3. Mỗi **nâng cấp** là một **decorator**: cũng implement `IWeapon`, **giữ bên trong một `IWeapon` khác** (*wrappee*), và trong `Fire()` thì **làm thêm việc của nó + gọi `inner.Fire()`**.
4. Vì decorator **có cùng interface** với thứ nó bọc, nên **có thể bọc decorator trong decorator**, bao nhiêu lớp cũng được.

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

Mỗi lớp nhận lời gọi, làm phần của mình (trước và/hoặc sau), rồi chuyển vào lớp trong. Client chỉ thấy **một `IWeapon`**, không biết bên trong có bao nhiêu lớp.

**Bản chất:** Decorator dùng **composition đệ quy** để mở rộng hành vi **lúc runtime**. Kết hợp n tính năng chỉ cần **n class**, không phải 2ⁿ.

### 3. Applicability: khi nào nên và không nên dùng

**✅ Nên dùng khi:**

- Cần **thêm hoặc bớt hành vi lúc runtime** cho từng object riêng lẻ (buff tạm thời, nâng cấp nhặt được).
- Các tính năng **kết hợp tự do** và kế thừa sẽ gây bùng nổ class.
- Muốn **bọc một service có sẵn** để thêm việc *xung quanh* (logging, caching, retry, đo thời gian, kiểm tra quyền) mà **không sửa service gốc**, hoặc không sửa được (code thư viện).
- Muốn mỗi tính năng **nằm trong một class riêng** (SRP), thêm tính năng mới không sửa code cũ.

**❌ Không nên dùng khi:**

- Tính năng **không kết hợp** với nhau, hoặc chỉ có 1–2 tính năng cố định. Một `if` hoặc một field là đủ.
- Hành vi mới cần **thay ruột** object (đổi cả thuật toán), chứ không phải *bọc* nó. Đó là **Strategy**.
- Bạn cần **truy cập hoặc gỡ một lớp ở giữa** thường xuyên. Decorator chồng nhiều lớp rất khó "lấy ra cái thứ 3".
- **Chỉ thay đổi số liệu** (damage +10%, tốc độ +20%). Một **danh sách modifier** đơn giản (mục 11b) thường dễ hơn decorator đầy đủ.

> [!TIP]
> **"Chỉ có 1–2 nâng cấp thì có cần Decorator không?"** Không. `bool hasFire` là đủ. Decorator thể hiện giá trị khi **số tổ hợp lớn** (≥ 3–4 tính năng kết hợp tự do) hoặc khi phải **bọc thứ bạn không được sửa** (SDK, service có sẵn).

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
| **Component** (interface) | Interface chung cho cả object gốc và decorator | `IWeapon` |
| **Concrete Component** | Object gốc, hành vi cơ bản | `Pistol` |
| **Base Decorator** | Implement interface, **giữ một `IComponent` bên trong**, mặc định chuyển tiếp mọi lời gọi | `WeaponDecorator` |
| **Concrete Decorator** | Override để **thêm hành vi** trước/sau khi gọi wrappee | `FireDecorator`, `DoubleShotDecorator` |

**Hai mũi tên đặc trưng** giữa Decorator và Component: decorator **là** một `IComponent` (implement), **và** decorator **có** một `IComponent` (aggregation). Chính hai quan hệ này cho phép bọc đệ quy.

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
> **Thứ tự bọc có ý nghĩa.** Với `Fire(DoubleShot(Pistol))`, FireDecorator chạy trước và gắn lửa vào `shot`, rồi DoubleShot clone `shot` thành 2 viên, nên **cả 2 viên đều có lửa**. Nếu đảo thành `DoubleShot(Fire(Pistol))`, kết quả cũng là 2 viên có lửa (vì Fire nằm trong, được gọi cho mỗi viên). Nhưng với decorator có hiệu ứng phụ (VD: "mỗi lần bắn trừ 1 năng lượng"), đặt ngoài hay trong DoubleShot sẽ trừ 1 hay 2 năng lượng. **Hãy quyết định thứ tự có chủ đích**, và nếu cần thì sắp xếp decorator theo "priority" khi bọc.

### 6. Refactoring: từ cờ `bool` sang Decorator

**Bước 0: nhận diện.** `Weapon.Fire()` có chuỗi `if (hasX)`. Mỗi `if` **thêm việc** quanh hành vi gốc "spawn đạn", không thay thế nó. Các tính năng chồng nhau được. Đây là ứng viên Decorator.

**Bước 1: trích interface từ những gì client dùng**: `Fire(ShotData)`, `Cooldown`, `Describe()`. Tạo `IWeapon`. Cho class gốc implement, giữ **chỉ** phần lõi (spawn đạn), bỏ hết các `if`.

> **Vì sao cần interface?** Đây là mấu chốt của Decorator: **decorator và object gốc phải có cùng kiểu**. Nhờ đó (1) client không phân biệt được đang cầm vũ khí gốc hay vũ khí đã bọc 5 lớp, và (2) decorator bọc được decorator khác. Không có interface chung thì không bọc đệ quy được.

**Bước 2: tạo `WeaponDecorator` cơ sở** chuyển tiếp mọi lời gọi. Bước này chưa đổi hành vi gì, chỉ là "đường ống".

**Bước 3: chuyển từng `if` thành một decorator**:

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

> **Vì sao tách mỗi tính năng ra class riêng?** Mỗi nâng cấp có **lý do thay đổi riêng** (designer chỉnh lửa thì không ảnh hưởng xuyên thấu). Mỗi class nhỏ, test riêng được (bọc một `FakeWeapon` rồi kiểm tra `shot` được sửa đúng). Thêm nâng cấp thứ 41 chỉ là thêm một file, `Pistol` không bao giờ phải sửa.

**Bước 4: dọn dẹp.** Xóa các cờ `hasX`, `doubleShotStacks` khỏi class lõi. Phần UI mô tả nâng cấp giờ chỉ cần `_weapon.Describe()`.

**Bước 5: kiểm tra.** Thêm *Đạn nảy*: tạo `BounceDecorator`. Không sửa `Pistol`, không sửa decorator nào khác.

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

#### Ví dụ thực tế 1: pipeline nhận sát thương (giáp, khiên, bất tử)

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

Lưu ý `ShieldDecorator` có thể **không gọi** lớp trong. Decorator được quyền chặn lời gọi, nhưng nếu việc chặn trở thành *mục đích chính* thì đó là **Proxy** (xem mục 12).

#### Ví dụ thực tế 2: bọc service để thêm log, cache, retry mà không sửa service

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

#### Decorator có sẵn trong .NET

`Stream` là ví dụ kinh điển: `new GZipStream(new BufferedStream(new FileStream(path, FileMode.Open)), CompressionMode.Decompress)`. Mỗi lớp thêm một khả năng (đệm, giải nén) và có cùng kiểu `Stream`.

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **Thêm hoặc bớt hành vi lúc runtime** cho từng object | **Khó gỡ một lớp ở giữa** (VD: buff hết hạn nằm ở lớp thứ 3) |
| **Kết hợp tự do**: n tính năng = n class (thay vì 2ⁿ) | **Thứ tự bọc ảnh hưởng kết quả**: dễ gây bug khó thấy |
| **Single Responsibility**: mỗi tính năng một class | **Nhiều object nhỏ**: debug phải đi qua nhiều lớp (stack trace dài) |
| **Open/Closed**: không sửa class gốc, kể cả class của thư viện | **Danh tính object bị che** (`weapon is Pistol` trả về `false` khi đã bọc) |
| Có thể bọc thứ **không sửa được** (SDK, sealed class) | Interface lớn thì base decorator phải chuyển tiếp rất nhiều method |
| | Cấu hình chuỗi decorator có thể rối (cần Factory/Builder) |

### 9. Common Mistakes: lỗi thường gặp

**❌ 1. Decorator quên chuyển tiếp lời gọi**

```csharp
public override void Fire(ShotData s) { s.Pierce += 2; }   // ❌ quên inner.Fire(s) → vũ khí "câm"
```

✅ Mặc định luôn gọi `inner`. Nếu cố ý không gọi thì ghi chú rõ lý do.

**❌ 2. Kiểm tra kiểu cụ thể sau khi đã bọc.** `if (weapon is Pistol)` luôn sai sau khi bọc. ✅ Thêm thông tin cần thiết vào interface (`WeaponType Type { get; }`, chuyển tiếp qua decorator).

**❌ 3. Buff tạm thời bằng decorator nhưng không gỡ được.** Buff "Tốc độ bắn 10 giây" bọc ngoài, rồi người chơi nhặt thêm nâng cấp vĩnh viễn (bọc tiếp ra ngoài). Hết 10 giây, buff nằm *ở giữa* chuỗi và không gỡ ra được. ✅ Với hiệu ứng có thời hạn, dùng **danh sách modifier** (mục 11b), hoặc **dựng lại chuỗi** từ danh sách nâng cấp mỗi khi danh sách thay đổi.

**❌ 4. Decorator sửa dữ liệu dùng chung.** `DoubleShotDecorator` gửi **cùng một** `ShotData` vào lớp trong hai lần và sửa `Direction` giữa hai lần gọi. Nếu lớp trong lưu tham chiếu, cả 2 viên đạn bay cùng hướng. ✅ `Clone()` dữ liệu khi phân nhánh, hoặc dùng struct.

**❌ 5. Dùng Decorator để thay hẳn hành vi.** Decorator mà không bao giờ gọi `inner` và làm một việc hoàn toàn khác thì thực chất là **Strategy** hoặc **Proxy** đội lốt Decorator. ✅ Chọn đúng pattern theo Intent.

**❌ 6. Interface quá to.** `IWeapon` có 15 method, nên base decorator phải chuyển tiếp cả 15, dễ quên. ✅ Giữ interface nhỏ (Interface Segregation), và luôn kế thừa từ base decorator thay vì implement trực tiếp.

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Decorator thể hiện nó thế nào |
|---|---|
| **Open/Closed (O)** | Ví dụ kinh điển: mở rộng hành vi mà không sửa class gốc |
| **Single Responsibility (S)** | Mỗi decorator một tính năng |
| **Composition over inheritance** | Thay cây kế thừa 2ⁿ bằng các lớp vỏ ghép lại |
| **Liskov Substitution (L)** | Decorator phải thay thế được component. Client không được phân biệt |
| **Program to an interface** | Mọi thứ đều làm việc qua `IWeapon` |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

**a) Decorator dạng MonoBehaviour component.** Mỗi nâng cấp là một component gắn lên GameObject vũ khí. Một `WeaponPipeline` lấy `GetComponents<IShotModifier>()` theo thứ tự và áp dụng. Dễ thấy trong Inspector, dễ bật/tắt, nhưng thực chất đây là biến thể (b).

**b) Modifier list / Pipeline (biến thể phổ biến nhất trong game).** Thay vì bọc lồng nhau, giữ một **danh sách phẳng** các modifier và áp dụng lần lượt:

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

**c) Decorator có thể bị gỡ bằng cách dựng lại.** Lưu `List<Func<IWeapon,IWeapon>>` các nâng cấp. Khi danh sách đổi thì dựng lại chuỗi từ vũ khí gốc. Đơn giản và chính xác.

**d) Transparent vs semi-transparent.** Decorator **trong suốt** chỉ dùng interface chung. Decorator **bán trong suốt** thêm method mới (VD: `FireRoundsDecorator.BurnDuration`), nhưng client phải biết kiểu cụ thể mới gọi được, nên mất tính trong suốt.

**e) Decorator dạng delegate / middleware.** `Func<ShotData, ShotData>` ghép lại bằng LINQ `Aggregate`. Đây là mô hình middleware của ASP.NET Core.

### 12. Related Patterns: phân biệt theo Intent

#### Decorator vs Proxy: cặp dễ nhầm nhất

Cả hai **có cấu trúc gần như giống hệt nhau**: một object có cùng interface, bọc object khác và chuyển tiếp lời gọi.

| Tiêu chí | Decorator | Proxy |
|---|---|---|
| **Intent** | **Bổ sung hành vi** cho object | **Kiểm soát truy cập** tới object |
| **Ai tạo và gắn wrapper?** | **Client** tự bọc, thường theo cấu hình hoặc lúc runtime | Thường **được tạo sẵn** và trao cho client thay cho object thật. Client không biết đó là proxy |
| **Số lớp** | Thường **chồng nhiều lớp** | Thường **một** proxy |
| **Vòng đời object thật** | Client tạo object thật rồi mới bọc | Proxy có thể **tự tạo** object thật khi cần (lazy), hoặc object thật nằm ở xa (remote) |
| **Câu hỏi** | "Tôi muốn object này **làm thêm** gì?" | "Tôi muốn **kiểm soát** ai, khi nào, có được dùng object này không?" |
| **Ví dụ Unity** | Đạn lửa, bắn đôi, giáp, khiên | Lazy load asset Addressables, kiểm tra quyền admin, cache kết quả server |

> [!TIP]
> Mẹo phân biệt: **bỏ wrapper đi thì chương trình còn đúng không?** Bỏ decorator thì vẫn đúng, chỉ mất tính năng. Bỏ proxy thì có thể sai (asset chưa load, không check quyền, gọi server quá nhiều).

#### Decorator vs Strategy

**Decorator** đổi **lớp vỏ** (thêm việc quanh hành vi gốc, hành vi gốc vẫn chạy). **Strategy** đổi **ruột** (thay hẳn thuật toán). *"Bắn như cũ nhưng thêm lửa"* là Decorator. *"Đổi từ bắn thẳng sang bắn vòng cung"* là Strategy.

#### Decorator vs Composite

Cả hai đều dùng composition đệ quy. **Decorator** có **một** con và thêm hành vi. **Composite** có **nhiều** con và gom kết quả của chúng ("cả nhóm"). Decorator có thể xem như một Composite suy biến chỉ có một con.

#### Decorator vs Adapter

**Adapter** **đổi interface** (bọc A để trông giống B). **Decorator** **giữ nguyên interface** và thêm hành vi.

#### Decorator vs Chain of Responsibility

Cấu trúc cũng là một chuỗi object chuyển tiếp lời gọi. **Chain of Responsibility**: mỗi handler quyết định **xử lý hay chuyển tiếp**, và thường **chỉ một** handler xử lý. **Decorator**: **mọi** lớp đều làm phần của mình và chuyển tiếp.

### 13. Pattern Combination: kết hợp với pattern khác

- **Decorator + Factory / Builder:** dựng chuỗi decorator từ dữ liệu (danh sách nâng cấp đã chọn), gom logic bọc về một chỗ.
- **Decorator + Strategy:** bọc một strategy (`new BurningAttack(new MeleeAttack())`, như bài 01).
- **Decorator + Composite:** decorator bọc một composite (bọc cả nhóm vũ khí).
- **Decorator + Proxy:** một proxy cache bọc ngoài một chuỗi decorator logging.
- **Decorator + Observer:** decorator phát event khi hiệu ứng kích hoạt (khiên vỡ → UI, SFX).

```mermaid
flowchart LR
    SAVE[(Save: danh sách upgrade id)] --> B[WeaponBuilder]
    B -->|bọc theo thứ tự priority| W["Fire( Double( Pierce( Pistol ) ) )"]
    W --> SH[PlayerShooter]
```

---

## Bài tập thực hành

**Bài 1: tự triển khai.** Viết hệ thống "câu thần chú" cho pháp sư: `ISpell.Cast(target)`, spell gốc `Fireball`. Decorator: `Empowered` (damage ×1.5), `Chain` (nảy sang 2 mục tiêu gần nhất), `Lingering` (để lại vùng cháy), `Echo` (cast lại sau 1 giây). Không nhìn code mẫu.

<details>
<summary>Xem gợi ý</summary>

- `Chain` gọi `inner.Cast()` cho nhiều target. `Echo` cần coroutine, hoặc cách khác để trì hoãn. Ai chạy coroutine khi decorator không phải MonoBehaviour? (Truyền vào một `ICoroutineRunner`.)
- Thử đổi thứ tự `Echo(Chain(...))` và `Chain(Echo(...))`. Kết quả khác nhau thế nào?

</details>

**Bài 2: refactor.** `Character.CalculateDamage()` có: `dmg = base; if (hasSword) dmg += 10; if (isEnraged) dmg *= 1.5f; if (hasRing) dmg += 5; if (isWeakened) dmg *= 0.7f;`. Refactor thành **modifier pipeline** (mục 11b) với `Order` sao cho các bonus cộng luôn được tính trước các hệ số nhân. Thêm buff "Enraged" có thời hạn 5 giây.

<details>
<summary>Xem gợi ý</summary>

`StatModifier { float Value; ModType Type; int Order; object Source; }` với `ModType: Flat, PercentMult`. Gỡ buff: `RemoveAllFromSource(enrageBuff)`. Đây là mô hình rất phổ biến cho hệ thống stat RPG.

</details>

**Bài 3: kiểm tra khả năng mở rộng.** Thêm vào ví dụ ở mục 5 nâng cấp **"Mỗi viên đạn thứ 5 là chí mạng"**. Decorator này cần **state** (đếm số viên). Nếu nằm ngoài `DoubleShot` thì đếm theo *lần bóp cò*, còn nằm trong thì đếm theo *viên đạn*. Bạn chọn vị trí nào? Làm sao đảm bảo đúng?

**Bài 4: giải bằng pattern khác.** Làm bài 1 bằng **kế thừa** cho 3 decorator (đếm số class cần), rồi bằng **cờ bool**. So sánh khi thêm decorator thứ 5.

**Bài 5: tìm trong dự án của bạn.** Tìm các chỗ có chuỗi `if (hasX) ...; if (hasY) ...;` quanh một hành vi lõi. Có tính năng nào cần bật/tắt lúc runtime không? Có service nào bạn muốn thêm log hoặc cache mà không muốn sửa code gốc không?

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Vì các tính năng kết hợp tự do làm kế thừa bùng nổ 2ⁿ class, hoặc làm class lõi đầy cờ `if` |
| **What** | Bọc object trong các lớp vỏ có cùng interface. Mỗi lớp thêm hành vi rồi chuyển tiếp vào trong |
| **How** | Decorator implement `IComponent` **và** giữ một `IComponent`. Có thể bọc đệ quy |
| **When** | Thêm/bớt hành vi lúc runtime, kết hợp tự do nhiều tính năng, bọc thứ không sửa được. **Không** dùng cho 1–2 tính năng cố định hoặc khi cần thay ruột (Strategy) |
| **Trade-off** | Được: linh hoạt, Open/Closed, SRP. Mất: khó gỡ lớp giữa, thứ tự ảnh hưởng, nhiều object nhỏ, mất danh tính kiểu |
