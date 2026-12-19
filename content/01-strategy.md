---
title: Strategy
slug: strategy
kind: pattern
order: 1
stage: Chặng 1 — Gameplay hằng ngày
stageNote: Bộ ba bạn sẽ gặp ngay tuần đầu làm gameplay, và cũng là bộ ba hay bị nhầm với nhau nhất.
category: Behavioral
difficulty: 1
frequency: Rất cao
tagline: Đóng gói từng thuật toán vào class riêng để có thể hoán đổi chúng lúc chạy mà không sửa code nơi dùng.
unity: Kiểu tấn công của Enemy, AI targeting, công thức tính damage
---

# Strategy Pattern

> **Intent:** Định nghĩa một *họ thuật toán*, đóng gói từng thuật toán vào một class riêng và làm cho chúng **có thể hoán đổi cho nhau**. Strategy cho phép thuật toán thay đổi độc lập với nơi sử dụng nó (*context*).

<div class="key-box">

**Một câu để nhớ:** *"Cùng một việc, nhiều cách làm. Tách từng cách làm ra để cắm vào hoặc rút ra được."*

**Ẩn dụ đời thường:** Bạn cần ra sân bay. "Đi ra sân bay" là việc cần làm (context). Đi taxi, xe buýt hay xe máy là các *strategy*. Bạn chọn theo tiền và thời gian, nhưng việc "ra sân bay" không đổi.

</div>

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

Bạn làm game top-down shooter. Designer yêu cầu Enemy có **3 kiểu tấn công**: cận chiến (Melee), bắn đạn (Ranged), tự nổ (Kamikaze). Code đầu tiên mà gần như ai cũng viết:

```csharp
public enum AttackType { Melee, Ranged, Kamikaze }

public class Enemy : MonoBehaviour
{
    public AttackType attackType;
    public Transform target;

    [Header("Melee")]    public float meleeRange = 1.5f;  public int meleeDamage = 10;
    [Header("Ranged")]   public GameObject bulletPrefab;  public float bulletSpeed = 12f;
    [Header("Kamikaze")] public float explodeRadius = 3f; public int explodeDamage = 50;

    void Update()
    {
        switch (attackType)
        {
            case AttackType.Melee:
                if (Vector3.Distance(transform.position, target.position) < meleeRange)
                    target.GetComponent<Health>().TakeDamage(meleeDamage);
                break;

            case AttackType.Ranged:
                var bullet = Instantiate(bulletPrefab, transform.position, Quaternion.identity);
                bullet.GetComponent<Rigidbody>().velocity =
                    (target.position - transform.position).normalized * bulletSpeed;
                break;

            case AttackType.Kamikaze:
                foreach (var hit in Physics.OverlapSphere(transform.position, explodeRadius))
                    hit.GetComponent<Health>()?.TakeDamage(explodeDamage);
                Destroy(gameObject);
                break;
        }
    }
}
```

Chạy được! Rồi sprint sau designer nói tiếp:

- "Thêm kiểu **Sniper**: ngắm 2 giây rồi bắn một phát đau."
- "Thêm kiểu **Summoner**: gọi đệ ra đánh."
- "Boss phase 2 **đổi** từ Melee sang Ranged."
- "Cho mình chỉnh thông số từng kiểu trong Inspector, nhưng đừng hiện field không liên quan."

**Code thông thường gãy ở đâu?**

| Vấn đề | Hậu quả thực tế |
|---|---|
| `switch` phình to theo số kiểu tấn công | `Enemy.cs` lên 800 dòng, mỗi lần thêm kiểu là sửa file mà cả team cùng đụng → conflict khi merge |
| Field của mọi kiểu nằm chung một class | Enemy Melee vẫn mang `bulletPrefab`, `explodeRadius`… Inspector rối, dễ gán nhầm |
| Không test riêng được từng kiểu | Muốn test Sniper phải dựng nguyên một Enemy |
| Logic bị lặp | Turret cũng cần "bắn đạn" → copy-paste nhánh `Ranged` sang `Turret.cs` |
| Vi phạm **Open/Closed** | Thêm hành vi mới = **sửa** code cũ đang chạy ổn → dễ gây bug ở kiểu cũ |

> [!NOTE]
> Mùi code (code smell) cần nhận ra: **một `switch`/`if-else` theo "loại" để chọn cách làm cùng một việc**, và nó còn có xu hướng lặp lại ở nhiều chỗ.

### 2. Solution & Intent: ý tưởng giải quyết

Tách **phần hay thay đổi** (cách tấn công) ra khỏi **phần ổn định** (Enemy di chuyển, có máu, có target):

1. Định nghĩa một **interface chung** cho "việc tấn công": `IAttackStrategy.Attack(...)`.
2. Mỗi cách tấn công là **một class riêng** implement interface đó.
3. `Enemy` (context) **giữ một tham chiếu** tới `IAttackStrategy` và **ủy thác** (delegate) việc tấn công cho nó. Enemy không biết, và không cần biết, đó là Melee hay Ranged.
4. Muốn đổi cách tấn công thì **thay object strategy**, kể cả lúc game đang chạy.

```mermaid
flowchart LR
    E[Enemy<br/>Context] -- "attack.Attack()" --> I{{IAttackStrategy}}
    I -.-> M[MeleeAttack]
    I -.-> R[RangedAttack]
    I -.-> K[KamikazeAttack]
    I -.-> S[SniperAttack<br/><i>thêm mới, không sửa Enemy</i>]
```

**Bản chất:** Strategy biến một *thuật toán* thành một *object*. Đã là object thì có thể truyền đi, lưu lại, thay thế, cấu hình trong Inspector, hay dùng chung cho nhiều context.

### 3. Applicability: khi nào nên và không nên dùng

**✅ Nên dùng khi:**

- Có **nhiều cách làm cùng một việc** và cần **chọn hoặc đổi lúc runtime** (kiểu tấn công, thuật toán tìm đường, công thức tính damage theo độ khó).
- Có một `switch`/`if` theo "loại" **lặp lại ở nhiều nơi**, hoặc **thường xuyên được thêm nhánh mới**.
- Muốn **cô lập chi tiết thuật toán** (nhiều tham số, nhiều dữ liệu riêng) khỏi class sử dụng.
- Muốn designer **tự cấu hình và kết hợp** hành vi trong Inspector mà không cần lập trình viên.

**❌ Không nên dùng khi:**

- Chỉ có **1–2 cách làm, rất ngắn, gần như không bao giờ đổi**. Một `if` đơn giản dễ đọc hơn nhiều.
- Thuật toán **không bao giờ đổi lúc runtime** và **không ai cần mở rộng**.
- Các "strategy" cần biết **quá nhiều chi tiết nội bộ** của context, đến mức phải lộ hết state ra ngoài. Lúc đó tách ra chỉ làm code khó theo dõi hơn.

> [!TIP]
> **"Chỉ có 1–2 kiểu tấn công thì có cần Strategy không?"** Câu trả lời của mình: **thường là không**. Quy tắc mình hay dùng là *Rule of Three*: lần đầu cứ viết thẳng, lần thứ hai chấp nhận lặp lại, **tới lần thứ ba mới refactor**. Ngoại lệ là khi bạn *biết chắc* từ game design document rằng sẽ có nhiều kiểu (VD: GDD liệt kê 12 loại enemy). Khi đó làm Strategy ngay từ đầu rẻ hơn refactor sau.

---

## Giai đoạn 2 — How

### 4. Structure: cấu trúc tổng quát

```mermaid
classDiagram
    class Context {
        -IStrategy strategy
        +SetStrategy(IStrategy s)
        +DoWork()
    }
    class IStrategy {
        <<interface>>
        +Execute(data)
    }
    class ConcreteStrategyA {
        +Execute(data)
    }
    class ConcreteStrategyB {
        +Execute(data)
    }
    class Client
    Context o--> IStrategy : delegates to
    IStrategy <|.. ConcreteStrategyA
    IStrategy <|.. ConcreteStrategyB
    Client ..> Context : configures
    Client ..> ConcreteStrategyA : creates
```

| Vai trò | Trách nhiệm | Trong ví dụ Enemy |
|---|---|---|
| **Context** | Giữ tham chiếu tới strategy, gọi strategy khi cần. Không biết strategy cụ thể là gì | `Enemy` |
| **Strategy** (interface) | Khai báo method chung mà mọi thuật toán phải có | `IAttackStrategy` |
| **Concrete Strategy** | Cài đặt một thuật toán cụ thể | `MeleeAttack`, `RangedAttack`, `KamikazeAttack` |
| **Client** | Chọn strategy cụ thể và gắn vào context | Spawner, Boss phase controller, hoặc designer qua Inspector |

**Luồng chạy:** Client tạo một strategy → gắn vào Context → Context gọi `strategy.Execute()` → strategy chạy thuật toán của nó. Nếu cần dữ liệu từ context, strategy nhận qua tham số.

> [!IMPORTANT]
> Điểm mấu chốt: **Context chỉ phụ thuộc vào interface**. Mũi tên phụ thuộc đi từ `Enemy` → `IAttackStrategy`, *không* đi tới `MeleeAttack`. Đây chính là **Dependency Inversion**.

### 5. Implementation: triển khai trong Unity

Trong Unity có 3 cách triển khai phổ biến. Mình đi từ cách "chuẩn sách" tới cách hay dùng nhất trong production.

#### Cách A: Interface + class C# thuần (chuẩn GoF)

```csharp
// 1) Strategy interface: chỉ mô tả "làm gì"
public interface IAttackStrategy
{
    float Cooldown { get; }
    bool CanAttack(Transform self, Transform target);
    void Attack(Transform self, Transform target);
}

// 2) Concrete strategies: mỗi class một cách làm, dữ liệu riêng nằm trong class đó
public class MeleeAttack : IAttackStrategy
{
    private readonly float _range;
    private readonly int _damage;
    public float Cooldown => 1f;

    public MeleeAttack(float range, int damage) { _range = range; _damage = damage; }

    public bool CanAttack(Transform self, Transform target)
        => Vector3.Distance(self.position, target.position) <= _range;

    public void Attack(Transform self, Transform target)
        => target.GetComponent<Health>()?.TakeDamage(_damage);
}

public class RangedAttack : IAttackStrategy
{
    private readonly Rigidbody _bulletPrefab;
    private readonly float _speed;
    public float Cooldown => 0.5f;

    public RangedAttack(Rigidbody bulletPrefab, float speed) { _bulletPrefab = bulletPrefab; _speed = speed; }

    public bool CanAttack(Transform self, Transform target) => true;

    public void Attack(Transform self, Transform target)
    {
        var dir = (target.position - self.position).normalized;
        var bullet = Object.Instantiate(_bulletPrefab, self.position, Quaternion.LookRotation(dir));
        bullet.velocity = dir * _speed;   // Unity 6: rb.linearVelocity
    }
}

// 3) Context: không còn switch, không còn field của kiểu khác
public class Enemy : MonoBehaviour
{
    [SerializeField] private Transform target;
    private IAttackStrategy _attack;
    private float _nextAttackTime;

    public void SetAttack(IAttackStrategy attack) => _attack = attack;   // đổi lúc runtime

    void Update()
    {
        if (_attack == null || target == null || Time.time < _nextAttackTime) return;
        if (!_attack.CanAttack(transform, target)) return;

        _attack.Attack(transform, target);
        _nextAttackTime = Time.time + _attack.Cooldown;
    }
}
```

**Nhược điểm của cách A trong Unity:** class C# thuần không hiện trong Inspector, nên designer không chỉnh được. Phải có ai đó `new` strategy và truyền vào (spawner, installer…).

#### Cách B: ScriptableObject strategy (cách mình dùng nhiều nhất)

```csharp
// Strategy là một asset → designer tạo, chỉnh số và kéo thả trong Inspector
public abstract class AttackStrategySO : ScriptableObject
{
    [SerializeField] private float cooldown = 1f;
    public float Cooldown => cooldown;
    public abstract bool CanAttack(Transform self, Transform target);
    public abstract void Attack(Transform self, Transform target);
}

[CreateAssetMenu(menuName = "Enemy/Attack/Melee")]
public class MeleeAttackSO : AttackStrategySO
{
    [SerializeField] private float range = 1.5f;
    [SerializeField] private int damage = 10;

    public override bool CanAttack(Transform self, Transform target)
        => Vector3.Distance(self.position, target.position) <= range;

    public override void Attack(Transform self, Transform target)
        => target.GetComponent<Health>()?.TakeDamage(damage);
}

[CreateAssetMenu(menuName = "Enemy/Attack/Kamikaze")]
public class KamikazeAttackSO : AttackStrategySO
{
    [SerializeField] private float radius = 3f;
    [SerializeField] private int damage = 50;

    public override bool CanAttack(Transform self, Transform target)
        => Vector3.Distance(self.position, target.position) <= radius * 0.5f;

    public override void Attack(Transform self, Transform target)
    {
        foreach (var hit in Physics.OverlapSphere(self.position, radius))
            hit.GetComponent<Health>()?.TakeDamage(damage);
        Object.Destroy(self.gameObject);
    }
}

public class Enemy : MonoBehaviour
{
    [SerializeField] private Transform target;
    [SerializeField] private AttackStrategySO attack;   // kéo asset vào đây
    private float _nextAttackTime;

    public void SetAttack(AttackStrategySO newAttack) => attack = newAttack;

    void Update()
    {
        if (attack == null || target == null || Time.time < _nextAttackTime) return;
        if (!attack.CanAttack(transform, target)) return;
        attack.Attack(transform, target);
        _nextAttackTime = Time.time + attack.Cooldown;
    }
}
```

> [!WARNING]
> **ScriptableObject là asset dùng chung.** Nếu 50 enemy cùng trỏ tới `MeleeAttackSO`, cả 50 dùng **một instance duy nhất**. Vì vậy **không lưu state theo từng enemy trong SO** (như `_nextAttackTime`, số đạn còn lại, target hiện tại). State đó phải nằm trong context (Enemy). Đây là lỗi mình gặp ở intern nhiều nhất khi dùng SO strategy. Nếu strategy bắt buộc phải có state, xem biến thể "SO làm factory" ở mục 11.

#### Cách C: `[SerializeReference]`, strategy C# thuần nhưng vẫn chỉnh được trong Inspector

```csharp
[System.Serializable]
public class MeleeAttackData : IAttackStrategy { public float range = 1.5f; public int damage = 10; /* ... */ }

public class Enemy : MonoBehaviour
{
    // Unity serialize theo kiểu runtime thực tế → mỗi Enemy có instance riêng, giữ state riêng được
    [SerializeReference] private IAttackStrategy attack = new MeleeAttackData();
}
```

`[SerializeReference]` (Unity 2019.3+) serialize được field kiểu interface. Nhược điểm: Inspector mặc định **không có dropdown để chọn class**. Bạn cần viết custom drawer hoặc dùng plugin (Odin, hoặc các package "SerializeReference dropdown" open-source).

| Tiêu chí | A. Class thuần | B. ScriptableObject | C. SerializeReference |
|---|---|---|---|
| Designer chỉnh trong Inspector | ❌ | ✅ (asset) | ⚠️ cần drawer |
| Mỗi context có state riêng | ✅ | ❌ (dùng chung) | ✅ |
| Tái sử dụng cấu hình giữa nhiều prefab | Thủ công | ✅ tuyệt vời | ❌ copy theo prefab |
| Dễ unit test | ✅ | ✅ (`ScriptableObject.CreateInstance`) | ✅ |

### 6. Refactoring: từ code chưa có pattern sang có pattern

Thay vì đập đi viết lại, mình refactor **từng bước nhỏ, mỗi bước game vẫn chạy được**. Đây là cách làm an toàn trong dự án thật.

**Bước 0: nhận diện.** `switch (attackType)` trong `Update()`. Mỗi nhánh dùng một nhóm field riêng. Đây là ứng viên Strategy.

**Bước 1: tìm "chữ ký chung".** Các nhánh đều cần: *vị trí bản thân*, *mục tiêu*, và trả lời 2 câu: "đánh được chưa?" và "đánh thế nào?". Từ đó ra interface:

```csharp
public interface IAttackStrategy
{
    float Cooldown { get; }
    bool CanAttack(Transform self, Transform target);
    void Attack(Transform self, Transform target);
}
```

> **Vì sao cần interface?** Để `Enemy` gọi được mọi kiểu tấn công **qua cùng một lời gọi** mà không cần biết kiểu cụ thể. Không có interface thì `Enemy` lại phải `if (x is Melee) ... else if (x is Ranged)` và ta quay về điểm xuất phát.

**Bước 2: chuyển từng nhánh thành class**, mang theo field của nhánh đó. Làm **một nhánh mỗi lần**, chạy thử, rồi commit:

<div class="ba">
<div class="before">
<div class="ba-title">Before (một nhánh trong switch)</div>

```csharp
case AttackType.Melee:
    if (Vector3.Distance(transform.position,
        target.position) < meleeRange)
        target.GetComponent<Health>()
              .TakeDamage(meleeDamage);
    break;
```

</div>
<div class="after">
<div class="ba-title">After (class riêng)</div>

```csharp
public class MeleeAttack : IAttackStrategy
{
    float _range; int _damage;
    public float Cooldown => 1f;
    public bool CanAttack(Transform s, Transform t)
        => Vector3.Distance(s.position, t.position) <= _range;
    public void Attack(Transform s, Transform t)
        => t.GetComponent<Health>()?.TakeDamage(_damage);
}
```

</div>
</div>

> **Vì sao tách sang class riêng?** Vì *dữ liệu và logic của Melee* luôn thay đổi cùng nhau, nên chúng phải ở cùng chỗ (**cohesion** cao). Còn Enemy không cần đổi khi Melee đổi (**coupling** thấp). Mỗi class bây giờ chỉ có một lý do để thay đổi (**SRP**).

**Bước 3: cho Enemy giữ strategy, thay `switch` bằng một lời gọi.** Trong lúc chuyển đổi, có thể tạm map `enum` sang strategy để prefab cũ vẫn chạy:

```csharp
// Tạm thời trong lúc migrate: prefab cũ vẫn dùng enum
void Awake()
{
    _attack ??= attackType switch
    {
        AttackType.Melee    => new MeleeAttack(meleeRange, meleeDamage),
        AttackType.Ranged   => new RangedAttack(bulletPrefab, bulletSpeed),
        AttackType.Kamikaze => new KamikazeAttack(explodeRadius, explodeDamage),
        _ => null
    };
}
```

**Bước 4: dọn dẹp.** Khi mọi prefab đã chuyển sang strategy (VD: kéo SO asset vào), xóa `enum`, xóa các field cũ, xóa đoạn map tạm. `Enemy.cs` từ ~120 dòng còn ~25 dòng.

**Bước 5: kiểm tra khả năng mở rộng.** Thêm `SniperAttack`: **tạo 1 file mới, không sửa dòng nào trong `Enemy.cs`**. Đó là Open/Closed.

<div class="ba">
<div class="before">
<div class="ba-title">❌ Before: thêm Sniper</div>

- Thêm `Sniper` vào enum
- Thêm 3 field `aimTime`, `sniperDamage`, `laserLine` vào Enemy
- Thêm `case` vào `switch`, kèm biến đếm thời gian ngắm
- Sửa `Turret.cs` vì nó cũng copy logic bắn
- Test lại **cả 3 kiểu cũ** vì vừa đụng vào file của chúng

</div>
<div class="after">
<div class="ba-title">✅ After: thêm Sniper</div>

- Tạo `SniperAttackSO.cs`
- Tạo asset, chỉnh số trong Inspector
- Kéo vào prefab Sniper
- Không đụng vào `Enemy.cs` hay các kiểu cũ
- Chỉ cần test Sniper

</div>
</div>

**Việc thay đổi cấu trúc đem lại lợi ích gì?** Tóm lại 4 điều: (1) thêm hành vi mới không đụng code cũ; (2) Inspector gọn, mỗi asset chỉ có field của nó; (3) tái sử dụng: Turret dùng lại `RangedAttackSO`; (4) đổi hành vi lúc runtime chỉ bằng một dòng `enemy.SetAttack(rangedSO)`.

### 7. Examples: ví dụ minh họa

#### Ví dụ cơ bản: Boss đổi chiến thuật theo phase

```csharp
public class BossPhaseController : MonoBehaviour
{
    [SerializeField] private Enemy boss;
    [SerializeField] private Health bossHealth;
    [SerializeField] private AttackStrategySO phase1Attack;  // Melee
    [SerializeField] private AttackStrategySO phase2Attack;  // Ranged
    private bool _enraged;

    void Start() => boss.SetAttack(phase1Attack);

    void Update()
    {
        if (!_enraged && bossHealth.Percent < 0.5f)
        {
            _enraged = true;
            boss.SetAttack(phase2Attack);   // đổi thuật toán lúc runtime, Enemy không biết gì
        }
    }
}
```

#### Ví dụ thực tế 1: chọn mục tiêu cho tháp phòng thủ (Tower Defense)

Một bài toán kinh điển: tháp bắn con **gần nhất**, con **máu thấp nhất**, hay con **đi xa nhất trên đường**? Người chơi đổi chế độ này ngay trong game.

```csharp
public interface ITargetingStrategy
{
    Enemy SelectTarget(Vector3 towerPos, IReadOnlyList<Enemy> inRange);
}

public class NearestTargeting : ITargetingStrategy
{
    public Enemy SelectTarget(Vector3 pos, IReadOnlyList<Enemy> list)
    {
        Enemy best = null; float bestDist = float.MaxValue;
        foreach (var e in list)
        {
            float d = (e.transform.position - pos).sqrMagnitude;  // sqrMagnitude: tránh căn bậc hai
            if (d < bestDist) { bestDist = d; best = e; }
        }
        return best;
    }
}

public class LowestHpTargeting : ITargetingStrategy
{
    public Enemy SelectTarget(Vector3 pos, IReadOnlyList<Enemy> list)
    {
        Enemy best = null;
        foreach (var e in list)
            if (best == null || e.Hp < best.Hp) best = e;
        return best;
    }
}

public class Tower : MonoBehaviour
{
    private ITargetingStrategy _targeting = new NearestTargeting();
    public void SetTargeting(ITargetingStrategy t) => _targeting = t;   // gắn vào nút UI "First / Weakest / Nearest"
    // ... Update(): var target = _targeting.SelectTarget(transform.position, _enemiesInRange);
}
```

#### Ví dụ thực tế 2: công thức damage theo độ khó

```csharp
public interface IDamageFormula { int Calculate(int baseDamage, int armor); }

public class EasyFormula   : IDamageFormula { public int Calculate(int d, int a) => Mathf.Max(1, d * 2 - a); }
public class NormalFormula : IDamageFormula { public int Calculate(int d, int a) => Mathf.Max(1, d - a); }
public class HardcoreFormula : IDamageFormula
{
    public int Calculate(int d, int a) => Mathf.Max(0, Mathf.RoundToInt(d * 100f / (100 + a * 2)));
}
// GameSettings giữ IDamageFormula hiện tại; đổi độ khó = đổi object, không cần if(difficulty == ...) rải khắp code.
```

#### Strategy có sẵn trong .NET và Unity mà bạn đã dùng mà không để ý

- `List<T>.Sort(IComparer<T>)`: `IComparer` chính là một strategy so sánh.
- LINQ `OrderBy(e => e.Hp)`: lambda truyền vào là một strategy dạng hàm.
- `Physics.Raycast(..., layerMask, QueryTriggerInteraction)`: tham số chọn cách xử lý trigger.
- `NavMeshAgent.obstacleAvoidanceType`: chọn thuật toán tránh vật cản, nhưng qua enum (Strategy "đóng", không mở rộng được).

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **Open/Closed:** thêm thuật toán mới không sửa context | **Tăng số lượng class/file:** 5 kiểu tấn công = 5 file + 1 interface |
| **Đổi hành vi lúc runtime** chỉ bằng một phép gán | **Client phải biết có những strategy nào** để chọn đúng |
| **Tách biệt dữ liệu và logic** của từng thuật toán → Inspector gọn | **Chi phí gián tiếp:** đọc code phải nhảy qua interface mới thấy logic thật |
| **Dễ test riêng từng strategy** | Nếu strategy cần nhiều dữ liệu từ context → interface phình hoặc phải truyền cả context vào (coupling ngược) |
| **Thay kế thừa bằng composition:** không cần `MeleeEnemy`, `RangedEnemy`, `MeleeFlyingEnemy`… | Với 1–2 thuật toán đơn giản: **over-engineering** |

**Sự đánh đổi cốt lõi:** bạn đổi *tính đơn giản cục bộ* (mọi thứ nằm một chỗ, đọc từ trên xuống) lấy *tính linh hoạt khi mở rộng* (thêm mới không đụng cũ). Đáng làm khi số lượng biến thể **lớn hoặc đang tăng**. Không đáng khi nó **nhỏ và ổn định**.

### 9. Common Mistakes: lỗi thường gặp

**❌ 1. Lưu state theo từng đối tượng trong ScriptableObject strategy**

```csharp
public class SniperAttackSO : AttackStrategySO
{
    private float _aimTimer;   // ❌ 30 sniper dùng chung MỘT _aimTimer!
}
```

✅ Đưa state về context, hoặc dùng SO như factory để tạo strategy instance riêng (mục 11).

**❌ 2. Strategy "biết quá nhiều" về context**

```csharp
public void Attack(Enemy enemy)
{
    enemy.animator.SetTrigger("Attack");
    enemy.agent.isStopped = true;
    enemy.hp -= 1;              // ❌ strategy sửa thẳng nội tạng của Enemy
    enemy.ui.healthBar.Refresh();
}
```

Lúc này strategy và context dính chặt vào nhau, tách ra chẳng được lợi gì. ✅ Truyền vào **đúng thứ cần** (`Transform`, `IDamageable`), hoặc định nghĩa một interface hẹp cho context như `IAttacker { Vector3 Position; void PlayAnim(string); }`.

**❌ 3. Vẫn giữ `switch` để tạo strategy, rải ở nhiều nơi**

Bạn xóa `switch` trong `Update` nhưng lại có `switch (type) { case Melee: new MeleeAttack()... }` ở Spawner, ở SaveLoad, ở Editor tool. Nếu buộc phải map từ dữ liệu sang strategy, hãy dồn vào **một chỗ duy nhất** (một Factory, xem bài 07). Tốt hơn nữa là để Inspector/SO lo việc này.

**❌ 4. Interface quá rộng, "strategy tạp hóa"**

```csharp
public interface IEnemyBehaviour { void Attack(); void Move(); void Flee(); void PlayVoice(); void Drop(); }
```

Đây là nhiều strategy bị ghép làm một. ✅ Tách theo **từng trục biến đổi độc lập**: `IAttackStrategy`, `IMovementStrategy`… Một enemy có thể kết hợp Melee + Flying tùy ý (đúng tinh thần **Interface Segregation**).

**❌ 5. Over-engineering: Strategy cho thứ không bao giờ đổi**

```csharp
public interface IJumpStrategy { void Jump(Rigidbody rb); }
public class DefaultJump : IJumpStrategy { ... }   // và chỉ có đúng một class này... trong 2 năm
```

YAGNI. Khi có kiểu nhảy thứ hai (hoặc thứ ba), lúc đó tách ra cũng chỉ mất 15 phút.

**❌ 6. Nhầm Strategy với State.** Nếu "strategy" tự quyết định chuyển sang "strategy" khác (Melee tự đổi Enemy sang Ranged khi target ở xa), bạn đang làm **State pattern** (xem mục 12 và bài 02).

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Strategy thể hiện nó thế nào |
|---|---|
| **Encapsulate what varies** | Cách tấn công là phần hay đổi → đóng gói vào strategy. Enemy là phần ổn định |
| **Open/Closed (O)** | Thêm `SniperAttack` mà không sửa `Enemy` |
| **Single Responsibility (S)** | Enemy lo vòng đời và cooldown; mỗi strategy lo một cách tấn công |
| **Dependency Inversion (D)** | Enemy phụ thuộc `IAttackStrategy`, không phụ thuộc `MeleeAttack` |
| **Liskov Substitution (L)** | Mọi strategy phải thay thế được cho nhau. Strategy nào ném exception hoặc bỏ qua `Attack()` là vi phạm |
| **Composition over inheritance** | Thay vì cây kế thừa `MeleeEnemy`/`RangedEnemy`, Enemy *có* một strategy |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

**a) Strategy dạng delegate (`Func<>`/`Action<>`).** Khi strategy chỉ có **một method và không có state**, dùng hàm là đủ, không cần class:

```csharp
public class DamageCalculator
{
    private Func<int, int, int> _formula = (dmg, armor) => Mathf.Max(1, dmg - armor);
    public void SetFormula(Func<int, int, int> f) => _formula = f;
    public int Calc(int d, int a) => _formula(d, a);
}
// calc.SetFormula((d, a) => d * 2);
```

Nhẹ và gọn. Nhưng không serialize được, không hiện trong Inspector, và không có tên rõ ràng khi debug.

**b) ScriptableObject làm "factory" của strategy có state.** SO giữ *cấu hình* (dùng chung), còn mỗi context nhận một *runtime instance* riêng để giữ state:

```csharp
public abstract class AttackDefinitionSO : ScriptableObject
{
    public abstract IAttackStrategy CreateRuntime();     // mỗi Enemy gọi 1 lần trong Awake
}

[CreateAssetMenu(menuName = "Enemy/Attack/Sniper")]
public class SniperDefinitionSO : AttackDefinitionSO
{
    public float aimTime = 2f; public int damage = 80;
    public override IAttackStrategy CreateRuntime() => new SniperAttack(aimTime, damage); // có _aimTimer riêng
}
```

**c) Strategy có giá trị mặc định (Null Object).** Thay vì `if (_attack != null)` khắp nơi, gán `NoAttack` (một strategy không làm gì). Code context sạch hơn và tránh `NullReferenceException`.

**d) Strategy "đóng" bằng enum + bảng tra.** Khi số thuật toán cố định và nhỏ, dùng `Dictionary<AttackType, Action>` là một bước trung gian giữa `switch` và Strategy đầy đủ.

**e) Kết hợp nhiều strategy (multi-axis).** Một Enemy có `IMovementStrategy` + `IAttackStrategy` + `ITargetingStrategy`. 4 × 4 × 3 = 48 kiểu enemy từ 11 class, thay vì 48 class con.

### 12. Related Patterns: phân biệt theo Intent

#### Strategy vs State: cặp dễ nhầm nhất

Hai pattern này có **UML gần như giống hệt nhau**: một context giữ tham chiếu tới interface và ủy thác cho nó. Khác biệt nằm ở **Intent** và ở **ai quyết định thay đổi**.

| Tiêu chí | Strategy | State |
|---|---|---|
| **Intent** | Chọn **cách làm** một việc (thuật toán) | Thay đổi **hành vi theo trạng thái nội tại** của object |
| **Ai đổi?** | **Bên ngoài** (client) chọn và gắn vào | **Thường là chính các state** (hoặc context) tự chuyển khi có điều kiện |
| **Các implementation có biết nhau không?** | **Không.** `Melee` không biết `Ranged` tồn tại | **Thường có.** `IdleState` biết khi nào chuyển sang `ChaseState` |
| **Tần suất đổi** | Ít: cấu hình lúc đầu hoặc thỉnh thoảng | Thường xuyên, là một phần của logic game |
| **Câu hỏi để phân biệt** | "Làm việc X **bằng cách nào**?" | "Object **đang ở trạng thái nào**, và ở trạng thái đó nó cư xử ra sao?" |
| **Ví dụ Unity** | Thuật toán chọn mục tiêu của Tower | Enemy: Idle → Patrol → Chase → Attack → Dead |

> [!TIP]
> Mẹo nhận biết nhanh: nếu bạn vẽ được **sơ đồ chuyển trạng thái** (mũi tên từ A sang B kèm điều kiện), đó là State. Nếu chỉ là **danh sách các lựa chọn ngang hàng**, đó là Strategy.

#### Strategy vs Template Method

| Tiêu chí | Strategy | Template Method |
|---|---|---|
| Cơ chế | **Composition:** context *có* một strategy | **Inheritance:** class con *override* các bước |
| Thay đổi phần nào | **Toàn bộ** thuật toán | **Một vài bước** trong một khung cố định |
| Đổi lúc runtime | ✅ Được | ❌ Không (class được chọn lúc compile) |
| Ví dụ | Đổi cả cách tấn công | Khung `Attack()` = `Windup → Hit → Recover`, class con chỉ đổi `Hit` |

#### Strategy vs Command

Cả hai đều "đóng gói hành vi thành object". **Strategy** trả lời *"làm việc này bằng cách nào"* (nhiều cách cho **cùng một việc**). **Command** trả lời *"việc gì cần làm"* (mỗi command là **một việc khác nhau**, có thể xếp hàng, undo, ghi lại). Hãy so sánh: `IAttackStrategy` là các cách để tấn công, còn `JumpCommand`, `FireCommand`, `UndoMoveCommand` là các việc riêng biệt.

#### Strategy vs Decorator

**Strategy** thay **ruột** của object (đổi thuật toán bên trong). **Decorator** thay **vỏ** (bọc thêm hành vi bên ngoài mà không đổi ruột). Muốn "đổi cách bắn" thì dùng Strategy. Muốn "bắn như cũ nhưng thêm hiệu ứng lửa" thì dùng Decorator.

#### Strategy vs Bridge

Cấu trúc giống nhau (composition qua interface), nhưng **Bridge** là quyết định kiến trúc *từ đầu* để tách hai *trục phân cấp* phát triển độc lập (VD: `Weapon` × `Element`). **Strategy** là thay thuật toán cho *một* hành vi.

### 13. Pattern Combination: kết hợp với pattern khác

- **Strategy + Factory Method / Abstract Factory:** factory tạo strategy phù hợp từ dữ liệu (đọc từ JSON config, hoặc theo level). Đây là cách gom mọi `switch` tạo strategy về một chỗ.
- **Strategy + State:** mỗi State có thể dùng một Strategy khác nhau. `AttackState` của Enemy gọi `IAttackStrategy`. State quyết định **khi nào** tấn công, Strategy quyết định **tấn công thế nào**. Đây là combo mình dùng trong hầu hết các AI enemy.
- **Strategy + Flyweight:** strategy không có state (như SO strategy) chính là flyweight. 1000 enemy dùng chung 1 instance.
- **Strategy + Decorator:** bọc một strategy bằng decorator để thêm hiệu ứng: `new BurningAttack(new MeleeAttack())`, kiểu "Melee kèm gây cháy".
- **Strategy + Composite:** một `CompositeAttack` chứa nhiều strategy con và chạy lần lượt (bắn rồi lùi lại).
- **Strategy + Null Object:** `NoAttack` làm giá trị mặc định an toàn.

```mermaid
flowchart LR
    SM[State Machine<br/>quyết định KHI NÀO] --> AS[AttackState]
    AS -- dùng --> ST{{IAttackStrategy<br/>quyết định THẾ NÀO}}
    F[AttackFactory<br/>đọc config] -. tạo .-> ST
    ST -.-> D[BurningDecorator] -.-> M[MeleeAttack]
```

---

## Bài tập thực hành

**Bài 1: tự triển khai (không nhìn code mẫu).** Viết hệ thống di chuyển cho Enemy với `IMovementStrategy`: `Walk` (đi thẳng tới target), `Zigzag` (đi lượn sóng bằng `Mathf.Sin`), `Teleport` (cứ 3 giây dịch chuyển tới gần target). Enemy đổi kiểu di chuyển qua phím 1/2/3.

<details>
<summary>Xem gợi ý</summary>

- Interface: `Vector3 GetNextPosition(Vector3 current, Vector3 target, float deltaTime)`. Trả về vị trí, không tự set `transform`, để dễ test.
- `Teleport` cần bộ đếm thời gian. Nếu làm bằng SO thì đừng để timer trong SO (nhớ lỗi số 1).
- Zigzag: lấy hướng tới target, cộng thêm `Vector3.Cross(dir, Vector3.up) * Mathf.Sin(Time.time * freq) * amp`.

</details>

**Bài 2: refactor.** Đoạn code sau tính giá vật phẩm trong shop. Hãy refactor bằng Strategy:

```csharp
public int GetPrice(Item item, string eventType)
{
    if (eventType == "BlackFriday") return item.basePrice / 2;
    else if (eventType == "VIP") return (int)(item.basePrice * 0.8f);
    else if (eventType == "Tet") return item.rarity >= 3 ? item.basePrice - 100 : item.basePrice;
    return item.basePrice;
}
```

<details>
<summary>Xem gợi ý</summary>

`IPricingStrategy { int GetPrice(Item item); }` cùng `RegularPricing`, `BlackFridayPricing`, `VipPricing`, `TetPricing`. Câu hỏi phụ: chuỗi `eventType` đến từ server, vậy *chỗ duy nhất* map string sang strategy nên nằm ở đâu? (Gợi ý: một `Dictionary<string, IPricingStrategy>` trong một factory.) Câu hỏi thảo luận: nếu event VIP và Tết **cùng lúc** thì sao? Strategy đơn có đủ không, hay cần Decorator/Composite?

</details>

**Bài 3: kiểm tra khả năng mở rộng.** Từ hệ thống Enemy trong bài, thêm kiểu tấn công **Summoner**: mỗi 5 giây gọi 2 con minion, tối đa 6 con. Kiểm tra: bạn có phải sửa `Enemy.cs` không? Nếu có, thiết kế của bạn đang hở ở đâu?

**Bài 4: giải bằng pattern khác và so sánh.** Làm lại bài 1 bằng **kế thừa** (`WalkingEnemy`, `ZigzagEnemy`, `TeleportEnemy` kế thừa `Enemy`). Sau đó thêm yêu cầu "enemy có thể *vừa* zigzag *vừa* bắn đạn hoặc cận chiến". Đếm số class cần tạo ở mỗi cách. Bạn rút ra điều gì về *composition vs inheritance*?

**Bài 5: tìm trong dự án của bạn.** Mở project Unity bạn đang làm, tìm (Ctrl+Shift+F) các `switch` theo `enum`. Với mỗi `switch`, tự hỏi: (1) nó có lặp ở nơi khác không, (2) có hay bị thêm `case` không, (3) mỗi `case` có dữ liệu riêng không. Đúng 2/3 là ứng viên Strategy. Đúng 0–1/3 thì giữ nguyên.

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Vì `switch` theo "loại" làm class phình to, khó mở rộng, vi phạm Open/Closed mỗi khi thêm cách làm mới |
| **What** | Đóng gói mỗi thuật toán vào một object có chung interface, để hoán đổi được cho nhau |
| **How** | Context giữ tham chiếu `IStrategy` và ủy thác công việc. Client chọn concrete strategy và gắn vào |
| **When** | Nhiều cách làm cùng một việc, cần đổi lúc runtime hoặc hay thêm mới. **Không** dùng khi chỉ có 1–2 cách đơn giản và ổn định |
| **Trade-off** | Được: linh hoạt, mở rộng không sửa code cũ, dễ test. Mất: thêm class, thêm tầng gián tiếp, client phải biết các lựa chọn |
