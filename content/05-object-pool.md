---
title: Object Pool
slug: object-pool
kind: pattern
order: 5
stage: Chặng 2 — Xương sống của game
category: Game Programming
difficulty: 2
frequency: Rất cao
hook: Dùng lại object thay vì tạo rồi hủy
tagline: Tái sử dụng một tập object đã tạo sẵn thay vì liên tục tạo mới và hủy, để tránh giật do GC và chi phí Instantiate.
unity: Đạn, hiệu ứng nổ, số damage bay lên, enemy trong wave, item rơi, ô list UI
---

# Object Pool Pattern

<div class="key-box">

**Đừng vứt đi, hãy cất vào kho.** Đạn bay khỏi màn hình thì không `Destroy`, chỉ tắt đi và cất lại. Lần sau cần thì lấy ra dùng tiếp.

**Ví dụ đời thường:** quán bowling cho mượn giày, nhận lại, lau sạch, rồi cho khách khác mượn.

</div>

> [!NOTE]
> Không nằm trong 23 pattern GoF. Đây là pattern tối ưu hiệu năng phổ biến trong game (*Game Programming Patterns*, Robert Nystrom). Unity có sẵn `UnityEngine.Pool` từ bản 2021.

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

Game bullet-hell: player bắn 20 viên/giây, enemy thêm 100 viên. Viết thẳng:

```csharp
public class Gun : MonoBehaviour
{
    [SerializeField] private Bullet bulletPrefab;
    void Fire() => Instantiate(bulletPrefab, muzzle.position, muzzle.rotation);
}

public class Bullet : MonoBehaviour
{
    void Start() => Destroy(gameObject, 3f);            // tự hủy sau 3 giây
    void OnTriggerEnter2D(Collider2D other) { /* gây damage */ Destroy(gameObject); }
}
```

PC mạnh thì ổn. Trên điện thoại tầm trung, Profiler cho thấy:

| Vấn đề | Vì sao | Hậu quả |
|---|---|---|
| **`Instantiate` đắt** | Clone hierarchy, gọi `Awake`/`OnEnable`, đăng ký vật lý và render | Spike CPU khi boss bắn một loạt 50 viên |
| **`Destroy` cũng đắt** | Hủy component, gỡ khỏi physics, giải phóng native memory | Thêm spike cuối frame |
| **Rác cho GC** | Phần managed của object thành rác | **GC chạy là game khựng** vài đến vài chục ms |
| **Phân mảnh bộ nhớ** | Cấp phát, giải phóng liên tục | Heap phình dần |

> [!NOTE]
> Dấu hiệu trong Profiler: **GC Alloc** khác 0 mỗi frame, spike **GC.Collect**, nhiều `Instantiate`/`Destroy`. Thủ phạm thường là thứ **sinh ra nhiều, sống ngắn**.

### 2. Solution & Intent: ý tưởng giải quyết

1. Lúc load level, **tạo sẵn** N viên đạn và tắt chúng.
2. Khi bắn, **lấy** một viên rảnh, đặt vị trí, bật lên, reset.
3. Trúng hoặc hết giờ thì tắt và **trả về pool**.
4. Pool rỗng thì **tạo thêm**, hoặc **từ chối / tái chế viên cũ nhất** nếu pool cố định.

```mermaid
flowchart LR
    subgraph Pool["🗄️ Pool (inactive)"]
        B1((💤)) --- B2((💤)) --- B3((💤))
    end
    Pool -- "Get(): bật + reset" --> A["🔫 Đang bay (active)"]
    A -- "Release(): tắt" --> Pool
    E[Pool rỗng?] -. "tạo thêm (có giới hạn)" .-> Pool
```

**Bản chất:** đổi **bộ nhớ** lấy **thời gian CPU ổn định**. Chi phí `Instantiate` dồn về lúc loading, khi người chơi không để ý.

### 3. Applicability: khi nào nên và không nên dùng

<div class="cols">
<div>

**✅ Nên dùng**

- Tạo và hủy liên tục: đạn, VFX, damage number, coin, âm thanh one-shot
- **Profiler** xác nhận `Instantiate`/`Destroy`/GC gây spike
- Object khởi tạo đắt: nhiều component, nhiều child
- Ước lượng được số lượng tối đa
- Nền tảng nhạy với GC: mobile, VR

</div>
<div>

**❌ Không nên**

- Hiếm khi tạo: boss, popup, rương cuối màn
- Object rẻ, số lượng ít, chưa đo bằng Profiler
- Trạng thái khó reset: coroutine, material, parent bị đổi
- Bộ nhớ khan hiếm hơn CPU

</div>
</div>

> [!TIP]
> Bắn 1–2 viên/giây thì **không cần pool**: đo trước, tối ưu sau. Với thứ *chắc chắn* sinh ra nhiều (đạn trong shooter), làm ngay cũng hợp lý vì chỉ tốn vài dòng.

---

## Giai đoạn 2 — How

### 4. Structure: cấu trúc tổng quát

```mermaid
classDiagram
    class ObjectPool~T~ {
        -Stack~T~ inactive
        -Func~T~ create
        -int maxSize
        +Get() T
        +Release(T item)
        +CountActive int
        +CountInactive int
    }
    class PooledObject {
        +OnGetFromPool()
        +OnReleaseToPool()
    }
    class Client {
        +Spawn()
    }
    Client --> ObjectPool~T~ : Get / Release
    ObjectPool~T~ o--> "0..*" PooledObject : quản lý
```

| Vai trò | Trách nhiệm | Trong ví dụ |
|---|---|---|
| **Pool** | Giữ object rảnh. `Get()` lấy ra hoặc tạo mới, `Release()` nhận lại | `ObjectPool<Bullet>` |
| **Pooled Object** | Được tái sử dụng, phải **reset được** | `Bullet` |
| **Client** | Mượn và **chịu trách nhiệm trả lại** | `Gun`; `Bullet` tự trả khi trúng |

**Bốn điều phải quyết định:**

- **Pre-warm** bao nhiêu lúc loading?
- **Khi hết:** tạo thêm, trả `null`, hay tái chế cái cũ nhất?
- **`maxSize`:** vượt thì Destroy luôn, khỏi giữ quá nhiều
- **Ai trả về:** object tự trả hay client trả?

### 5. Implementation: triển khai trong Unity

#### Cách A: `UnityEngine.Pool.ObjectPool<T>` (2021.1+, khuyên dùng)

```csharp
using UnityEngine;
using UnityEngine.Pool;

public class Gun : MonoBehaviour
{
    [SerializeField] private Bullet bulletPrefab;
    [SerializeField] private Transform muzzle;
    [SerializeField] private int preWarm = 30;

    private IObjectPool<Bullet> _pool;

    void Awake()
    {
        _pool = new ObjectPool<Bullet>(
            createFunc:      CreateBullet,
            actionOnGet:     b => b.gameObject.SetActive(true),
            actionOnRelease: b => b.gameObject.SetActive(false),
            actionOnDestroy: b => Destroy(b.gameObject),     // khi vượt maxSize hoặc Clear()
            collectionCheck: true,      // báo lỗi nếu Release 2 lần cùng object (chỉ nên bật khi dev)
            defaultCapacity: preWarm,
            maxSize:         200);

        // Pre-warm: ObjectPool KHÔNG tự tạo sẵn → tự Get rồi Release ngay lúc loading
        var temp = new Bullet[preWarm];
        for (int i = 0; i < preWarm; i++) temp[i] = _pool.Get();
        for (int i = 0; i < preWarm; i++) _pool.Release(temp[i]);
    }

    private Bullet CreateBullet()
    {
        var b = Instantiate(bulletPrefab);
        b.SetPool(_pool);            // để viên đạn tự trả về
        return b;
    }

    public void Fire()
    {
        var b = _pool.Get();
        b.transform.SetPositionAndRotation(muzzle.position, muzzle.rotation);
        b.Launch(muzzle.up * 15f);   // reset trạng thái sau khi lấy ra
    }
}
```

```csharp
public class Bullet : MonoBehaviour
{
    [SerializeField] private float lifeTime = 3f;
    [SerializeField] private int damage = 10;
    private IObjectPool<Bullet> _pool;
    private Rigidbody2D _rb;
    private float _despawnAt;
    private bool _released;

    void Awake() => _rb = GetComponent<Rigidbody2D>();
    public void SetPool(IObjectPool<Bullet> pool) => _pool = pool;

    public void Launch(Vector2 velocity)
    {
        // RESET mọi thứ có thể còn sót lại từ lần dùng trước
        _released = false;
        _rb.velocity = velocity;          // Unity 6: linearVelocity
        _rb.angularVelocity = 0f;
        _despawnAt = Time.time + lifeTime;
    }

    void Update()
    {
        if (Time.time >= _despawnAt) ReturnToPool();
    }

    void OnTriggerEnter2D(Collider2D other)
    {
        if (other.TryGetComponent<IDamageable>(out var d)) d.TakeDamage(damage);
        ReturnToPool();
    }

    private void ReturnToPool()
    {
        if (_released) return;            // chặn trả 2 lần (trúng 2 collider cùng frame)
        _released = true;
        if (_pool != null) _pool.Release(this);
        else Destroy(gameObject);         // fallback nếu đạn được đặt tay vào scene
    }
}
```

> [!WARNING]
> **`collectionCheck: true`** bắt lỗi Release hai lần, nhưng mỗi lần `Release` tốn O(n) theo số object rảnh. Bật khi phát triển, có thể tắt ở bản release.

| Pool có sẵn khác | Dùng cho |
|---|---|
| `LinkedPool<T>` | Như `ObjectPool` nhưng dùng linked list |
| `ListPool<T>`, `HashSetPool<T>`, `DictionaryPool<K,V>` | Mượn collection tạm, tránh `new List` mỗi frame |
| `GenericPool<T>` | Pool static cho class C# thuần có constructor mặc định |

#### Cách B: tự viết để hiểu bên trong

```csharp
public class SimplePool<T> where T : Component
{
    private readonly T _prefab;
    private readonly Transform _parent;
    private readonly Stack<T> _inactive = new();

    public SimplePool(T prefab, int preWarm, Transform parent = null)
    {
        _prefab = prefab; _parent = parent;
        for (int i = 0; i < preWarm; i++) Release(Create());
    }

    private T Create() => Object.Instantiate(_prefab, _parent);

    public T Get()
    {
        var item = _inactive.Count > 0 ? _inactive.Pop() : Create();   // hết thì tạo thêm
        item.gameObject.SetActive(true);
        return item;
    }

    public void Release(T item)
    {
        item.gameObject.SetActive(false);
        _inactive.Push(item);
    }
}
```

Còn thiếu `maxSize`, chống trả 2 lần và callback. Production nên dùng `UnityEngine.Pool`.

#### Interface cho object tự reset

```csharp
public interface IPoolable
{
    void OnSpawned();     // reset trạng thái, bật hiệu ứng
    void OnDespawned();   // dừng coroutine, hủy đăng ký event, tắt trail
}
// Pool gọi OnSpawned trong actionOnGet và OnDespawned trong actionOnRelease.
```

### 6. Refactoring: từ Instantiate/Destroy sang Pool

**Bước 0: đo.** Mở Profiler, xác nhận spike đến từ `Instantiate`, `Destroy`, `GC.Collect`. **Không có số liệu thì không tối ưu.**

**Bước 1: tìm mọi chỗ tạo và hủy**, kể cả dạng ẩn như `Destroy(gameObject, 3f)`.

**Bước 2: thay `Instantiate` bằng `_pool.Get()`:**

<div class="ba">
<div class="before">
<div class="ba-title">Before</div>

```csharp
void Fire()
{
    Instantiate(bulletPrefab,
        muzzle.position, muzzle.rotation);
}

// Bullet.cs
void Start() => Destroy(gameObject, 3f);
void OnTriggerEnter2D(Collider2D c)
{
    Hit(c);
    Destroy(gameObject);
}
```

</div>
<div class="after">
<div class="ba-title">After</div>

```csharp
void Fire()
{
    var b = _pool.Get();
    b.transform.SetPositionAndRotation(
        muzzle.position, muzzle.rotation);
    b.Launch(muzzle.up * speed);
}

// Bullet.cs
public void Launch(Vector2 v)
{ /* reset */ _despawnAt = Time.time + 3f; }
void Update()
{ if (Time.time >= _despawnAt) ReturnToPool(); }
void OnTriggerEnter2D(Collider2D c)
{ Hit(c); ReturnToPool(); }
```

</div>
</div>

**Bước 3: chuyển code khởi tạo sang hàm reset.** **Dễ sai nhất:** `Start()` chỉ chạy **một lần**, còn object trong pool "sống lại" nhiều lần.

| Đặt ở đâu | Chạy khi nào | Dùng cho |
|---|---|---|
| `Awake()` | Một lần, khi Instantiate | Cache component |
| `OnEnable()` / `OnSpawned()` | **Mỗi lần lấy ra** | Reset máu, timer, velocity, màu, trail |
| `OnDisable()` / `OnDespawned()` | **Mỗi lần trả về** | Dừng coroutine, hủy đăng ký event |
| `OnDestroy()` | Một lần, khi hủy thật | Giải phóng tài nguyên |

**Bước 4: thay `Destroy(gameObject, t)`** bằng timer tự quản lý.

**Bước 5: đo lại.** GC Alloc mỗi frame về gần 0, spike biến mất.

<details>
<summary>Vì sao không bắt đầu từ interface?</summary>

Pool là pattern về **vòng đời object**, không phải đa hình. Thứ cần thống nhất là *hợp đồng reset* (`IPoolable` hoặc callback): pool đưa được object về trạng thái sạch mà không cần biết đó là đạn hay VFX.

</details>

### 7. Examples: ví dụ minh họa

#### Ví dụ cơ bản: VFX nổ tự trả về

```csharp
[RequireComponent(typeof(ParticleSystem))]
public class PooledVfx : MonoBehaviour
{
    private IObjectPool<PooledVfx> _pool;
    private ParticleSystem _ps;
    public void SetPool(IObjectPool<PooledVfx> p) => _pool = p;

    void Awake()
    {
        _ps = GetComponent<ParticleSystem>();
        var main = _ps.main;
        main.stopAction = ParticleSystemStopAction.Callback;   // Unity sẽ gọi OnParticleSystemStopped
    }

    public void Play(Vector3 pos) { transform.position = pos; _ps.Play(); }
    void OnParticleSystemStopped() => _pool.Release(this);
}
```

#### Ví dụ thực tế 1: Pool Manager theo prefab

```csharp
public class PoolManager : MonoBehaviour
{
    private readonly Dictionary<GameObject, IObjectPool<GameObject>> _pools = new();
    private readonly Dictionary<GameObject, IObjectPool<GameObject>> _owner = new();   // instance → pool của nó

    public GameObject Spawn(GameObject prefab, Vector3 pos, Quaternion rot)
    {
        if (!_pools.TryGetValue(prefab, out var pool))
        {
            pool = new ObjectPool<GameObject>(
                () => Instantiate(prefab, transform),
                go => go.SetActive(true),
                go => go.SetActive(false),
                go => Destroy(go),
                maxSize: 300);
            _pools[prefab] = pool;
        }
        var obj = pool.Get();
        obj.transform.SetPositionAndRotation(pos, rot);
        _owner[obj] = pool;
        return obj;
    }

    public void Despawn(GameObject obj)
    {
        if (_owner.Remove(obj, out var pool)) pool.Release(obj);
        else Destroy(obj);    // không phải object của pool
    }
}
```

#### Ví dụ thực tế 2: damage number trong RPG

Đòn AoE trúng 30 enemy là 30 text `TextMeshPro` cùng lúc, khởi tạo mesh và material nên spike rất rõ. Dùng lại từ pool 50 text thì frame mượt.

> [!TIP]
> Dùng `tmp.SetText("{0}", damage)` thay cho `tmp.text = damage.ToString()` để không tạo string mới.

#### Ví dụ thực tế 3: `ListPool` cho truy vấn mỗi frame

```csharp
void Update()
{
    using (ListPool<Collider>.Get(out var hits))   // mượn list, tự trả khi ra khỏi using
    {
        // ... điền hits bằng Physics.OverlapSphereNonAlloc vào mảng rồi copy, hoặc API dùng List
        foreach (var h in hits) { /* ... */ }
    }
}
```

> [!NOTE]
> Các API **NonAlloc** (`Physics.OverlapSphereNonAlloc`, `RaycastNonAlloc`) cùng ý tưởng: dùng lại mảng bạn cấp phát sẵn.

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **Hết GC spike** do tạo và hủy liên tục | **Tốn bộ nhớ** cho object đang rảnh |
| **Frame ổn định**, chi phí dồn về loading | **Trạng thái cũ sót lại** khi reset thiếu |
| Giảm chi phí `Instantiate`/`Destroy` | Vòng đời phức tạp: `Start` chỉ chạy một lần |
| Giới hạn được số đạn, số VFX | Trả 2 lần, hoặc dùng sau khi đã trả |
| Có sẵn trong Unity | Pool không giới hạn có thể lớn mãi |

### 9. Common Mistakes: lỗi thường gặp

<details>
<summary>1. Reset trong <code>Start()</code> thay vì <code>OnEnable()</code>/<code>OnSpawned()</code></summary>

```csharp
void Start() { hp = maxHp; }   // ❌ enemy từ pool lần 2 xuất hiện với hp = 0
```

✅ Mọi thứ phải reset mỗi lần dùng thì đặt trong `OnEnable` hoặc hàm spawn riêng.

</details>

<details>
<summary>2. Quên dừng coroutine / Invoke / tween khi trả về</summary>

Đạn có `StartCoroutine(BlinkThenDie())`. Đạn bị trả về giữa chừng, rồi được lấy ra lại, và coroutine cũ... thật ra Unity **tự dừng coroutine khi GameObject bị deactivate**, nhưng `Invoke()` đã lên lịch thì **vẫn có thể chạy** dù object đã tắt, và tween của DOTween **vẫn chạy**. ✅ `CancelInvoke()`, `transform.DOKill()` trong `OnDisable`.

</details>

<details>
<summary>3. Giữ tham chiếu sau khi đã trả về (use-after-release)</summary>

```csharp
var fx = pool.Get();
pool.Release(fx);
fx.transform.position = ...;   // ❌ fx có thể đã được người khác lấy ra dùng
```

Lỗi này gây bug "ma": hiệu ứng nhảy lung tung. ✅ Sau khi trả thì gán tham chiếu = `null`. Có thể kèm một `generation id` để phát hiện tham chiếu cũ.

</details>

<details>
<summary>4. Trả về 2 lần</summary>

Đạn trúng 2 collider trong cùng frame, nên `Release` 2 lần, và pool có 2 bản ghi của cùng một object. Hai lần `Get` sau đó trả về **cùng một viên đạn**. ✅ Cờ `_released` (như ví dụ ở mục 5), và bật `collectionCheck` khi dev.

</details>

<details>
<summary>5. Event đăng ký trong <code>OnEnable</code> nhưng không hủy trong <code>OnDisable</code></summary>

Mỗi lần lấy ra lại `+=` thêm một lần, nên sau 10 lần dùng, một sự kiện gọi handler 10 lần. ✅ Luôn đi cặp `OnEnable/OnDisable` (nhớ lại bài Observer).

</details>

<details>
<summary>6. Pool mọi thứ, kể cả thứ không cần</summary>

Pool cho boss xuất hiện 1 lần, cho UI settings mở 1 lần. Code phức tạp hơn mà không đổi lấy được gì. ✅ Đo trước, chỉ pool những thứ có tần suất cao.

</details>

<details>
<summary>7. Đổi parent / scale / material rồi không trả lại</summary>

Đạn bị gắn làm con của enemy (dính vào người), rồi enemy bị Destroy, và **đạn bị Destroy theo** trong khi pool vẫn giữ tham chiếu tới nó (giờ là null). ✅ Khi trả về, `SetParent(poolRoot)`. Reset scale và material (dùng `MaterialPropertyBlock` thay vì sửa `material` để không tạo material instance mới).

</details>

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Thể hiện ở Object Pool |
|---|---|
| **Single Responsibility** | Pool lo vòng đời, object lo hành vi và cách reset |
| **Encapsulation** | Client không biết object mới tạo hay lấy lại |
| **Optimize for the common case** | Nhanh ở việc xảy ra hàng nghìn lần, chịu tốn lúc loading |
| **Measure before optimizing** | "Premature optimization is the root of all evil" (Knuth) |
| **RAII-like** | `using (ListPool<T>.Get(out var list))` luôn trả về |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

<details>
<summary>a) Fixed-size pool + tái chế object cũ nhất</summary>

Pool cố định 100 viên đạn. Hết thì lấy viên **đã bay lâu nhất** (dùng queue/ring buffer). Hợp với thứ "mất đi cũng không ai để ý" như vết đạn trên tường hay decal.

</details>

<details>
<summary>b) Growable pool với giới hạn trên</summary>

Mặc định của `ObjectPool<T>`: hết thì tạo thêm, trả về khi pool đã chứa `maxSize` object rảnh thì Destroy.

</details>

<details>
<summary>c) Pool có pre-warm theo từng frame</summary>

Tạo 500 object trong một frame lúc loading cũng gây khựng. Rải ra nhiều frame bằng coroutine (`yield return null` sau mỗi 20 object).

</details>

<details>
<summary>d) Pool cho class C# thuần</summary>

(`GenericPool<T>`, `ListPool<T>`). Không chỉ GameObject. Command object, event args, list tạm… đều có thể pool để tránh GC.

</details>

<details>
<summary>e) Pool theo ID / handle</summary>

Thay vì trả tham chiếu trực tiếp, trả về `struct Handle { int index; int generation; }`. Dùng handle cũ sẽ bị phát hiện vì generation không khớp. Đây là kỹ thuật trong ECS và engine C++.

</details>

<details>
<summary>f) Free list nhúng (embedded free list)</summary>

Trong pool mảng cố định, object rảnh dùng chính vùng nhớ của mình để trỏ tới object rảnh tiếp theo, nên lấy và trả đều O(1) mà không cần thêm bộ nhớ. Kỹ thuật này được mô tả trong *Game Programming Patterns*, chủ yếu dùng với struct hoặc mảng.

</details>

<details>
<summary>g) Addressables + pool</summary>

Với asset load qua Addressables, pool giữ instance để tránh `InstantiateAsync`/`ReleaseInstance` liên tục.

</details>

### 12. Related Patterns: phân biệt theo Intent

#### Object Pool vs Flyweight: đều để "tiết kiệm"

| | Object Pool | Flyweight |
|---|---|---|
| **Tiết kiệm** | **Thời gian** tạo và hủy | **Bộ nhớ** |
| **Chia sẻ** | **Tuần tự**: mỗi lúc một người dùng | **Đồng thời**: nhiều object dùng cùng lúc |
| **Trạng thái** | Riêng, **phải reset** | **Bất biến**, dùng chung |
| **Ví dụ** | 200 viên đạn dùng đi dùng lại | 10.000 cây chung mesh và material |

#### Các pattern khác

| Pattern | Khác Object Pool ở đâu |
|---|---|
| **Prototype** | Tạo mới **bằng cách clone** (`Instantiate`). Pool **tránh tạo mới**, nhưng hay dùng Prototype trong `createFunc` |
| **Factory** | Quyết định **tạo cái gì**. Pool quyết định **tạo mới hay dùng lại**. Factory có thể dùng pool bên trong |
| **Singleton** | `PoolManager.Instance` chỉ là cách *truy cập*, không phải bản chất của pool (xem [bài 06](singleton.html)) |

### 13. Pattern Combination: kết hợp với pattern khác

| Kết hợp | Để làm gì |
|---|---|
| **+ Factory** | `EnemyFactory.Create(type)` lấy từ pool, client không cần biết |
| **+ Prototype** | Pool clone prefab khi cần thêm |
| **+ Observer** | Object phát `Despawned`. Nhớ **hủy đăng ký** khi về pool |
| **+ Command** | Pool command trong replay, input buffer |
| **+ Flyweight** | Đạn có vị trí, vận tốc riêng nhưng chung `BulletData` SO |
| **+ State** | Enemy lấy từ pool phải reset FSM trong `OnSpawned()` |

```mermaid
flowchart LR
    S[WaveSpawner] -->|Create type| F[EnemyFactory]
    F -->|Get| P[(Pool theo type)]
    P -->|trống: Instantiate| PR[Prefab = Prototype]
    F -->|OnSpawned: reset FSM, HP| E[Enemy]
    E -->|chết: Release| P
    E -. dùng chung .-> D[EnemyDataSO<br/>Flyweight]
```

---

## Bài tập thực hành

**Bài 1: tự triển khai.** Không dùng `UnityEngine.Pool`, viết `GameObjectPool<T>` có pre-warm, `maxSize`, chống trả 2 lần, và `IPoolable`. Test: lấy 10, trả 10, lấy lại 10 thì `Instantiate` phải chạy 10 lần, không phải 20.

<details>
<summary>Xem gợi ý</summary>

- Chống trả 2 lần: `HashSet<T> _inPool`, `Release` object đã có trong set thì log lỗi.
- Đếm Instantiate: tăng biến đếm trong `Create()`.

</details>

**Bài 2: refactor.** `CoinSpawner` `Instantiate` 5–15 coin mỗi lần enemy chết, coin bay vào người chơi rồi `Destroy`. Hãy pool hóa. Coin có `TrailRenderer`: lấy lại từ pool thì trail vẽ một vệt dài từ vị trí cũ. Sửa thế nào?

<details>
<summary>Xem gợi ý</summary>

Gọi `trail.Clear()` sau khi đặt vị trí mới (trong `OnSpawned`), hoặc tắt `trail.emitting` khi trả về rồi bật lại sau. Đây là lỗi "trạng thái cũ sót lại" điển hình.

</details>

**Bài 3: mở rộng.** Cho `PoolManager` (mục 7) **pre-warm theo cấu hình**: một ScriptableObject liệt kê `{prefab, count}` cho mỗi level, tạo rải trên nhiều frame.

**Bài 4: giải cách khác và đo.** Bắn 300 viên/giây trong 30 giây với Instantiate/Destroy, pool tự viết, và `UnityEngine.Pool`. Ghi GC Alloc/frame, số lần GC.Collect, frame dài nhất.

**Bài 5: dự án của bạn.** Chơi 2 phút với Profiler, sắp theo **GC Alloc**. Top 3 là gì? Pool giải quyết được không, hay do string concat, LINQ, boxing?

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | `Instantiate`/`Destroy` liên tục gây spike CPU và GC, giật nhất trên mobile và VR |
| **What** | Tái sử dụng object từ kho có sẵn thay vì tạo và hủy |
| **How** | `Get()` bật và reset, `Release()` tắt và cất. Unity có `UnityEngine.Pool.ObjectPool<T>` |
| **When** | Object sinh ra và chết đi thường xuyên, Profiler xác nhận. Không dùng cho object hiếm, rẻ, khó reset |
| **Trade-off** | Được: frame mượt. Mất: bộ nhớ, vòng đời phức tạp, bug trạng thái sót lại và dùng sau khi trả |
