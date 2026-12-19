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
hook: Đổi thuật toán ngay lúc chạy
tagline: Đóng gói từng thuật toán vào class riêng để có thể hoán đổi chúng lúc chạy mà không sửa code nơi dùng.
unity: Kiểu tấn công của Enemy, AI targeting, công thức tính damage
---

# Strategy Pattern

<div class="key-box">

**Cùng một việc, nhiều cách làm.** Tách mỗi cách thành một class để cắm vào, rút ra được, mà nơi sử dụng (*context*) không phải đổi.

**Ví dụ đời thường:** ra sân bay bằng taxi, xe buýt hay xe máy. Cách đi thay đổi, việc "ra sân bay" thì không.

</div>

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

Enemy có 3 kiểu tấn công: cận chiến, bắn đạn, tự nổ. Code mà gần như ai cũng viết đầu tiên:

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

Chạy được. Sprint sau, designer muốn:

- Thêm **Sniper** (ngắm 2 giây) và **Summoner** (gọi đệ)
- Boss phase 2 **đổi** từ Melee sang Ranged
- Inspector chỉ hiện field của đúng kiểu đang dùng

**Gãy ở đâu?**

| Vấn đề | Hậu quả |
|---|---|
| `switch` phình theo số kiểu | `Enemy.cs` 800 dòng, cả team cùng sửa, conflict khi merge |
| Field mọi kiểu nằm chung | Enemy Melee vẫn mang `bulletPrefab`, dễ gán nhầm |
| Không test riêng được | Test Sniper phải dựng nguyên một Enemy |
| Logic bị lặp | Turret cũng bắn đạn, lại copy nhánh `Ranged` |
| Vi phạm **Open/Closed** | Thêm hành vi là **sửa** code đang chạy ổn |

> [!NOTE]
> Mùi code: một `switch`/`if-else` theo "loại" để chọn cách làm **cùng một việc**, lặp lại ở nhiều chỗ.

### 2. Solution & Intent: ý tưởng giải quyết

Tách **phần hay đổi** (cách tấn công) khỏi **phần ổn định** (Enemy):

1. Một **interface chung**: `IAttackStrategy`.
2. Mỗi cách tấn công là **một class**.
3. `Enemy` giữ **một tham chiếu** và ủy thác, không cần biết đó là Melee hay Ranged.
4. Muốn đổi cách đánh thì **thay object**, kể cả lúc đang chạy.

```mermaid
flowchart LR
    E[Enemy<br/>Context] -- "attack.Attack()" --> I{{IAttackStrategy}}
    I -.-> M[MeleeAttack]
    I -.-> R[RangedAttack]
    I -.-> K[KamikazeAttack]
    I -.-> S[SniperAttack<br/><i>thêm mới, không sửa Enemy</i>]
```

**Bản chất:** biến một *thuật toán* thành một *object*, nên có thể truyền đi, thay thế, cấu hình trong Inspector hay dùng chung.

### 3. Applicability: khi nào nên và không nên dùng

<div class="cols">
<div>

**✅ Nên dùng**

- Nhiều cách làm cùng một việc, cần chọn hoặc đổi lúc runtime
- `switch` theo loại lặp lại nhiều nơi, hay bị thêm nhánh
- Thuật toán có nhiều tham số, dữ liệu riêng cần cô lập
- Designer tự cấu hình và kết hợp trong Inspector

</div>
<div>

**❌ Không nên**

- Chỉ 1–2 cách, ngắn, gần như không đổi: một `if` dễ đọc hơn
- Không đổi lúc runtime và không ai cần mở rộng
- Strategy phải biết quá nhiều nội bộ của context

</div>
</div>

> [!TIP]
> **Rule of Three:** lần đầu viết thẳng, lần hai chấp nhận lặp, **lần ba mới refactor**. Ngoại lệ: GDD đã ghi rõ sẽ có nhiều kiểu (ví dụ 12 loại enemy).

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

| Vai trò | Trách nhiệm | Trong ví dụ |
|---|---|---|
| **Context** | Giữ strategy và gọi nó, không biết kiểu cụ thể | `Enemy` |
| **Strategy** | Interface chung | `IAttackStrategy` |
| **Concrete Strategy** | Một thuật toán cụ thể | `MeleeAttack`, `RangedAttack`, `KamikazeAttack` |
| **Client** | Chọn strategy và gắn vào context | Spawner, boss controller, designer |

> [!IMPORTANT]
> **Context chỉ phụ thuộc interface**: `Enemy` → `IAttackStrategy`, không tới `MeleeAttack`. Đó là **Dependency Inversion**. Strategy cần dữ liệu thì nhận qua tham số.

### 5. Implementation: triển khai trong Unity

Unity có 3 cách phổ biến:

| | A. Class thuần | B. ScriptableObject | C. SerializeReference |
|---|---|---|---|
| Chỉnh trong Inspector | ❌ | ✅ (asset) | ⚠️ cần drawer |
| State riêng mỗi context | ✅ | ❌ (dùng chung) | ✅ |
| Dùng lại giữa các prefab | Thủ công | ✅ | ❌ copy theo prefab |
| Dễ unit test | ✅ | ✅ (`CreateInstance`) | ✅ |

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

Designer không chỉnh được vì class thuần không hiện trong Inspector. Phải có nơi `new` strategy và truyền vào.

#### Cách B: ScriptableObject strategy (hay dùng nhất)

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
> **ScriptableObject là asset dùng chung.** 50 enemy trỏ tới `MeleeAttackSO` là dùng **một instance**. Đừng lưu state từng enemy (`_nextAttackTime`, đạn còn lại, target) trong SO, hãy để ở Enemy. Nếu strategy buộc phải có state, xem mục 11b.

#### Cách C: `[SerializeReference]`

```csharp
[System.Serializable]
public class MeleeAttackData : IAttackStrategy { public float range = 1.5f; public int damage = 10; /* ... */ }

public class Enemy : MonoBehaviour
{
    // Unity serialize theo kiểu runtime thực tế → mỗi Enemy có instance riêng, giữ state riêng được
    [SerializeReference] private IAttackStrategy attack = new MeleeAttackData();
}
```

Có từ Unity 2019.3. Inspector mặc định **không có dropdown chọn class**: cần custom drawer hoặc plugin (Odin, các package open-source).

### 6. Refactoring: từ code chưa có pattern sang có pattern

Refactor **từng bước nhỏ, mỗi bước game vẫn chạy**.

**Bước 0: nhận diện.** `switch (attackType)`, mỗi nhánh dùng một nhóm field riêng.

**Bước 1: tìm chữ ký chung.** Nhánh nào cũng cần vị trí, mục tiêu, và trả lời "đánh được chưa?", "đánh thế nào?":

```csharp
public interface IAttackStrategy
{
    float Cooldown { get; }
    bool CanAttack(Transform self, Transform target);
    void Attack(Transform self, Transform target);
}
```

**Bước 2: chuyển từng nhánh thành class**, mang theo field của nó. Mỗi lần một nhánh, chạy thử rồi commit:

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

<details>
<summary>Vì sao cần interface và class riêng?</summary>

- **Interface:** để `Enemy` gọi mọi kiểu qua cùng một lời gọi. Không có nó thì lại `if (x is Melee) ... else if ...`.
- **Class riêng:** dữ liệu và logic của Melee luôn đổi cùng nhau nên ở cùng chỗ (**cohesion** cao); Enemy không đổi theo Melee (**coupling** thấp).

</details>

**Bước 3: thay `switch` bằng một lời gọi.** Tạm map `enum` sang strategy để prefab cũ vẫn chạy:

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

**Bước 4: dọn dẹp.** Khi mọi prefab đã chuyển, xóa `enum`, field cũ và đoạn map tạm. `Enemy.cs` từ ~120 dòng còn ~25.

**Bước 5: thử mở rộng bằng Sniper.**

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

Thêm được lợi: Turret dùng lại `RangedAttackSO`, và đổi hành vi lúc chạy chỉ bằng `enemy.SetAttack(rangedSO)`.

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

#### Ví dụ thực tế 1: tháp chọn mục tiêu

Bắn con **gần nhất**, **máu thấp nhất** hay **đi xa nhất**? Người chơi đổi ngay trong game.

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

#### Strategy có sẵn mà bạn đã dùng

- `List<T>.Sort(IComparer<T>)`: `IComparer` là strategy so sánh
- LINQ `OrderBy(e => e.Hp)`: lambda là strategy dạng hàm
- `Physics.Raycast(..., QueryTriggerInteraction)`: chọn cách xử lý trigger
- `NavMeshAgent.obstacleAvoidanceType`: chọn bằng enum, strategy "đóng" không mở rộng được

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| Thêm thuật toán không sửa context (OCP) | Nhiều file: 5 kiểu là 5 file + 1 interface |
| Đổi hành vi lúc runtime bằng một phép gán | Client phải biết có những strategy nào |
| Dữ liệu và logic tách riêng, Inspector gọn | Đọc code phải nhảy qua interface |
| Test riêng từng strategy | Cần nhiều dữ liệu từ context thì interface phình, coupling ngược |
| Composition thay cho `MeleeFlyingEnemy`… | Thừa với 1–2 thuật toán đơn giản |

**Đánh đổi:** mất sự *đơn giản tại chỗ*, được sự *linh hoạt khi mở rộng*. Đáng làm khi số biến thể **lớn hoặc đang tăng**.

### 9. Common Mistakes: lỗi thường gặp

<details>
<summary>1. Lưu state theo từng đối tượng trong ScriptableObject strategy</summary>

```csharp
public class SniperAttackSO : AttackStrategySO
{
    private float _aimTimer;   // ❌ 30 sniper dùng chung MỘT _aimTimer!
}
```

✅ Đưa state về context, hoặc dùng SO như factory để tạo strategy instance riêng (mục 11).

</details>

<details>
<summary>2. Strategy "biết quá nhiều" về context</summary>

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

</details>

<details>
<summary>3. Vẫn giữ <code>switch</code> để tạo strategy, rải ở nhiều nơi</summary>

Bạn xóa `switch` trong `Update` nhưng lại có `switch (type) { case Melee: new MeleeAttack()... }` ở Spawner, ở SaveLoad, ở Editor tool. Nếu buộc phải map từ dữ liệu sang strategy, hãy dồn vào **một chỗ duy nhất** (một Factory, xem bài 07). Tốt hơn nữa là để Inspector/SO lo việc này.

</details>

<details>
<summary>4. Interface quá rộng, "strategy tạp hóa"</summary>

```csharp
public interface IEnemyBehaviour { void Attack(); void Move(); void Flee(); void PlayVoice(); void Drop(); }
```

Đây là nhiều strategy bị ghép làm một. ✅ Tách theo **từng trục biến đổi độc lập**: `IAttackStrategy`, `IMovementStrategy`… Một enemy có thể kết hợp Melee + Flying tùy ý (đúng tinh thần **Interface Segregation**).

</details>

<details>
<summary>5. Over-engineering: Strategy cho thứ không bao giờ đổi</summary>

```csharp
public interface IJumpStrategy { void Jump(Rigidbody rb); }
public class DefaultJump : IJumpStrategy { ... }   // và chỉ có đúng một class này... trong 2 năm
```

YAGNI. Khi có kiểu nhảy thứ hai (hoặc thứ ba), lúc đó tách ra cũng chỉ mất 15 phút.

</details>

<details>
<summary>6. Nhầm Strategy với State</summary>

Nếu "strategy" tự quyết định chuyển sang "strategy" khác (Melee tự đổi Enemy sang Ranged khi target ở xa), bạn đang làm **State pattern** (xem mục 12 và bài 02).

</details>

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Thể hiện ở Strategy |
|---|---|
| **Encapsulate what varies** | Cách tấn công hay đổi nên được đóng gói |
| **Open/Closed** | Thêm `SniperAttack` mà không sửa `Enemy` |
| **Single Responsibility** | Enemy lo vòng đời, cooldown; strategy lo một cách đánh |
| **Dependency Inversion** | Enemy phụ thuộc `IAttackStrategy` |
| **Liskov Substitution** | Strategy ném exception hoặc bỏ qua `Attack()` là vi phạm |
| **Composition over inheritance** | Enemy *có* một strategy, thay cho cây kế thừa |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

<details>
<summary>a) Strategy dạng delegate (<code>Func&lt;&gt;</code>/<code>Action&lt;&gt;</code>)</summary>

Khi strategy chỉ có **một method và không có state**, dùng hàm là đủ, không cần class:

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

</details>

<details>
<summary>b) ScriptableObject làm "factory" của strategy có state</summary>

SO giữ *cấu hình* (dùng chung), còn mỗi context nhận một *runtime instance* riêng để giữ state:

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

</details>

<details>
<summary>c) Strategy có giá trị mặc định (Null Object)</summary>

Thay vì `if (_attack != null)` khắp nơi, gán `NoAttack` (một strategy không làm gì). Code context sạch hơn và tránh `NullReferenceException`.

</details>

<details>
<summary>d) Strategy "đóng" bằng enum + bảng tra</summary>

Khi số thuật toán cố định và nhỏ, dùng `Dictionary<AttackType, Action>` là một bước trung gian giữa `switch` và Strategy đầy đủ.

</details>

<details>
<summary>e) Kết hợp nhiều strategy (multi-axis)</summary>

Một Enemy có `IMovementStrategy` + `IAttackStrategy` + `ITargetingStrategy`. 4 × 4 × 3 = 48 kiểu enemy từ 11 class, thay vì 48 class con.

</details>

### 12. Related Patterns: phân biệt theo Intent

#### Strategy vs State: cặp dễ nhầm nhất

UML gần như giống hệt. Khác ở **Intent** và **ai quyết định đổi**.

| | Strategy | State |
|---|---|---|
| **Câu hỏi** | Làm việc X **bằng cách nào**? | Object **đang ở trạng thái nào**? |
| **Ai đổi** | Client bên ngoài | Thường chính các state tự chuyển |
| **Biết nhau?** | Không | Thường có |
| **Tần suất đổi** | Ít | Thường xuyên, là logic game |
| **Ví dụ** | Cách chọn mục tiêu của Tower | Idle → Patrol → Chase → Attack |

> [!TIP]
> Vẽ được **sơ đồ chuyển trạng thái** thì là State. Chỉ là **danh sách lựa chọn ngang hàng** thì là Strategy.

#### Các pattern khác

| Pattern | Khác Strategy ở đâu |
|---|---|
| **Template Method** | Dùng **kế thừa**, chỉ đổi **vài bước** trong khung cố định, không đổi được lúc runtime. Strategy dùng composition, đổi toàn bộ thuật toán |
| **Command** | Trả lời "**việc gì** cần làm": mỗi command một việc khác nhau, xếp hàng và undo được |
| **Decorator** | Thay **vỏ** (bắn như cũ, thêm lửa). Strategy thay **ruột** (đổi cách bắn) |
| **Bridge** | Quyết định kiến trúc *từ đầu*, tách hai *trục phân cấp* (`Weapon` × `Element`). Strategy thay thuật toán cho *một* hành vi |

### 13. Pattern Combination: kết hợp với pattern khác

| Kết hợp | Để làm gì |
|---|---|
| **+ Factory** | Tạo strategy từ config, gom mọi `switch` về một chỗ |
| **+ State** | State quyết định **khi nào** đánh, Strategy quyết định **thế nào**. Combo của hầu hết AI enemy |
| **+ Flyweight** | Strategy không có state (như SO) dùng chung cho 1000 enemy |
| **+ Decorator** | `new BurningAttack(new MeleeAttack())`: Melee kèm gây cháy |
| **+ Composite** | `CompositeAttack` chạy lần lượt nhiều strategy con |
| **+ Null Object** | `NoAttack` làm giá trị mặc định an toàn |

```mermaid
flowchart LR
    SM[State Machine<br/>quyết định KHI NÀO] --> AS[AttackState]
    AS -- dùng --> ST{{IAttackStrategy<br/>quyết định THẾ NÀO}}
    F[AttackFactory<br/>đọc config] -. tạo .-> ST
    ST -.-> D[BurningDecorator] -.-> M[MeleeAttack]
```

---

## Bài tập thực hành

**Bài 1: tự triển khai.** Viết `IMovementStrategy`, không nhìn code mẫu, đổi bằng phím 1/2/3:

- `Walk`: đi thẳng tới target
- `Zigzag`: lượn sóng bằng `Mathf.Sin`
- `Teleport`: mỗi 3 giây dịch chuyển tới gần target

<details>
<summary>Xem gợi ý</summary>

- Interface: `Vector3 GetNextPosition(Vector3 current, Vector3 target, float deltaTime)`. Trả về vị trí, không tự set `transform`, để dễ test.
- `Teleport` cần bộ đếm thời gian. Nếu dùng SO thì đừng để timer trong SO (lỗi số 1).
- Zigzag: hướng tới target, cộng `Vector3.Cross(dir, Vector3.up) * Mathf.Sin(Time.time * freq) * amp`.

</details>

**Bài 2: refactor** đoạn tính giá này bằng Strategy:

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

`IPricingStrategy { int GetPrice(Item item); }` với `RegularPricing`, `BlackFridayPricing`, `VipPricing`, `TetPricing`.

- `eventType` đến từ server: chỗ duy nhất map string sang strategy nên ở đâu? (Một `Dictionary<string, IPricingStrategy>` trong factory.)
- VIP và Tết **cùng lúc** thì sao? Strategy đơn có đủ không, hay cần Decorator/Composite?

</details>

**Bài 3: mở rộng.** Thêm **Summoner**: mỗi 5 giây gọi 2 minion, tối đa 6. Bạn có phải sửa `Enemy.cs` không? Nếu có, thiết kế đang hở ở đâu?

**Bài 4: giải cách khác.** Làm lại bài 1 bằng **kế thừa**, rồi thêm "vừa zigzag vừa bắn đạn hoặc cận chiến". Đếm số class ở mỗi cách.

**Bài 5: dự án của bạn.** Tìm các `switch` theo `enum` và hỏi: có lặp ở nơi khác không, có hay thêm `case` không, mỗi `case` có dữ liệu riêng không? Đúng từ 2/3 là ứng viên Strategy, còn lại thì giữ nguyên.

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | `switch` theo loại làm class phình to, vi phạm Open/Closed mỗi khi thêm cách mới |
| **What** | Mỗi thuật toán là một object, chung interface, hoán đổi được |
| **How** | Context giữ `IStrategy` và ủy thác. Client chọn strategy rồi gắn vào |
| **When** | Nhiều cách làm cùng một việc, cần đổi lúc runtime hoặc hay thêm mới. Không dùng khi chỉ có 1–2 cách ổn định |
| **Trade-off** | Được: linh hoạt, không sửa code cũ, dễ test. Mất: thêm class, thêm tầng gián tiếp, client phải biết các lựa chọn |
