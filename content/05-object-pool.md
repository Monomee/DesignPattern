---
title: Object Pool
slug: object-pool
kind: pattern
order: 5
stage: Chặng 2 — Xương sống của game
category: Game Programming
difficulty: 2
frequency: Rất cao
tagline: Tái sử dụng một tập object đã tạo sẵn thay vì liên tục tạo mới và hủy, để tránh giật do GC và chi phí Instantiate.
unity: Đạn, hiệu ứng nổ, số damage bay lên, enemy trong wave, item rơi, ô list UI
---

# Object Pool Pattern

> **Intent:** **Tái sử dụng** các object từ một tập (pool) đã được khởi tạo sẵn, thay vì tạo mới và hủy chúng liên tục. Object được "mượn" khi cần và "trả lại" khi dùng xong.

<div class="key-box">

**Một câu để nhớ:** *"Đừng vứt đi, hãy cất vào kho." Đạn bay khỏi màn hình thì không `Destroy`, chỉ tắt đi và cất lại. Lần sau cần đạn thì lấy từ kho ra.*

**Ẩn dụ đời thường:** Quán bowling cho thuê giày. Không ai sản xuất giày mới cho mỗi khách rồi đốt sau khi chơi. Giày được cho mượn, trả lại, lau sạch, rồi cho khách khác mượn.

</div>

> [!NOTE]
> Object Pool **không nằm trong 23 pattern GoF**. Đây là một pattern tối ưu hiệu năng rất phổ biến trong lập trình game (được trình bày trong *Game Programming Patterns* của Robert Nystrom), và Unity đã có sẵn API `UnityEngine.Pool` từ phiên bản 2021.

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

Game bullet-hell. Mỗi giây player bắn 20 viên, enemy bắn thêm 100 viên. Code "thẳng":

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

Trên PC mạnh thì chạy ổn. Trên điện thoại tầm trung, Profiler cho thấy:

| Vấn đề | Giải thích | Hậu quả |
|---|---|---|
| **`Instantiate` tốn kém** | Clone toàn bộ hierarchy, khởi tạo mọi component, gọi `Awake`/`OnEnable`, đăng ký với hệ thống vật lý và render | Spike CPU mỗi khi có nhiều spawn cùng lúc (boss bắn một loạt 50 viên) |
| **`Destroy` cũng tốn kém** | Hủy component, gỡ khỏi physics scene, giải phóng native memory | Spike tiếp theo, rơi vào cuối frame |
| **Rác cho Garbage Collector** | Mỗi object C# phía managed (MonoBehaviour wrapper, list, string…) thành rác khi bị hủy | **GC chạy là game khựng** vài ms đến vài chục ms. Đây là kiểu "giật lag" người chơi cảm nhận rõ nhất |
| **Phân mảnh bộ nhớ** | Cấp phát và giải phóng liên tục các khối nhỏ | Heap phình to theo thời gian |

> [!NOTE]
> Mùi hiệu năng cần nhận ra: trong Profiler có cột **GC Alloc** khác 0 mỗi frame, có spike **GC.Collect**, và hàm `Instantiate`/`Destroy` xuất hiện nhiều trong frame có spike. Đối tượng thường là thứ **sinh ra và chết đi với tần suất cao, vòng đời ngắn**.

### 2. Solution & Intent: ý tưởng giải quyết

1. Lúc load level, **tạo sẵn** N viên đạn và **tắt** chúng (`SetActive(false)`).
2. Khi cần bắn, **lấy** một viên đang rảnh, đặt vị trí, bật lên, và reset trạng thái.
3. Khi đạn trúng hoặc hết giờ, **không Destroy**. Tắt nó đi và **trả về pool**.
4. Pool hết đạn rảnh thì **tạo thêm** (pool tự lớn) hoặc **từ chối / tái chế viên cũ nhất** (pool cố định).

```mermaid
flowchart LR
    subgraph Pool["🗄️ Pool (inactive)"]
        B1((💤)) --- B2((💤)) --- B3((💤))
    end
    Pool -- "Get(): bật + reset" --> A["🔫 Đang bay (active)"]
    A -- "Release(): tắt" --> Pool
    E[Pool rỗng?] -. "tạo thêm (có giới hạn)" .-> Pool
```

**Bản chất:** đánh đổi **bộ nhớ** (giữ sẵn object không dùng tới) lấy **thời gian CPU ổn định** (không cấp phát, không hủy, không có GC spike). Chi phí `Instantiate` được dồn về **lúc loading**, khi người chơi không để ý.

### 3. Applicability: khi nào nên và không nên dùng

**✅ Nên dùng khi:**

- Object được **tạo và hủy với tần suất cao**: đạn, VFX, damage number, mảnh vỡ, coin rơi, âm thanh one-shot.
- **Profiler** cho thấy `Instantiate`/`Destroy`/GC là nguyên nhân gây spike.
- Object **tốn kém để khởi tạo** (nhiều component, nhiều child, mesh phức tạp).
- Số lượng tối đa tại một thời điểm **có thể ước lượng được** (tối đa ~200 viên đạn trên màn hình).
- Nền tảng nhạy cảm với GC: mobile, VR (khựng 1 frame trong VR gây chóng mặt).

**❌ Không nên dùng khi:**

- Object **hiếm khi** được tạo: boss xuất hiện 1 lần, popup mở 1 lần, cái rương ở cuối màn.
- Object **rẻ** và số lượng ít. Chưa đo bằng Profiler thì đừng tối ưu.
- Object có **trạng thái phức tạp khó reset** (nhiều coroutine, nhiều tham chiếu, đã bị sửa material, scale, parent…). Rủi ro bug "dữ liệu cũ sót lại" lớn hơn lợi ích.
- Bộ nhớ là tài nguyên khan hiếm hơn CPU (giữ 500 object nặng không dùng tới cũng tốn).

> [!TIP]
> **"Game chỉ bắn 1–2 viên/giây thì có cần pool không?"** Thường là **không cần**. Một `Instantiate` mỗi 0.5 giây không gây vấn đề gì đáng kể. Nguyên tắc của mình: **đo trước, tối ưu sau**. Tuy nhiên, với những thứ *chắc chắn* sinh ra nhiều (đạn trong shooter, damage number trong RPG), làm pool ngay từ đầu cũng hợp lý. Với `UnityEngine.Pool`, chi phí làm pool giờ chỉ vài dòng.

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
| **Pool** | Giữ danh sách object rảnh. `Get()` lấy ra (hoặc tạo mới), `Release()` nhận lại | `ObjectPool<Bullet>` |
| **Pooled Object (Reusable)** | Object được tái sử dụng. Phải **reset được** về trạng thái sạch | `Bullet` |
| **Client** | Mượn object và **chịu trách nhiệm trả lại** | `Gun` (mượn), `Bullet` tự trả khi trúng |

**Các quyết định thiết kế quan trọng:**
- **Kích thước ban đầu** (pre-warm): tạo sẵn bao nhiêu lúc loading?
- **Khi hết:** tạo thêm (growable), trả về `null`, hay tái chế object cũ nhất?
- **Giới hạn trên** (`maxSize`): trả về khi pool đã đầy thì Destroy luôn, để không giữ quá nhiều.
- **Ai trả về:** object tự trả, hay client trả?

### 5. Implementation: triển khai trong Unity

#### Cách A: dùng `UnityEngine.Pool.ObjectPool<T>` (Unity 2021.1+, khuyên dùng)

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
> **`collectionCheck: true`** giúp bắt lỗi "Release hai lần" ngay khi dev, nhưng mỗi lần `Release` phải kiểm tra xem object đã có trong pool chưa (chi phí O(n) theo số object đang rảnh). Có thể tắt trong bản build release, nhưng **đừng tắt khi đang phát triển**.

**Các pool khác có sẵn trong `UnityEngine.Pool`:**

| Class | Dùng cho |
|---|---|
| `ObjectPool<T>` | Pool tổng quát dựa trên Stack |
| `LinkedPool<T>` | Giống trên nhưng dùng linked list (ít cấp phát khi pool co giãn) |
| `ListPool<T>`, `HashSetPool<T>`, `DictionaryPool<K,V>` | Mượn collection tạm thời: `using (ListPool<Collider>.Get(out var list)) { ... }` (tránh `new List` mỗi frame) |
| `GenericPool<T>` | Pool static cho class C# thuần có constructor mặc định |

#### Cách B: tự viết một pool đơn giản (để hiểu bên trong)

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

Chỉ khoảng 25 dòng. Nhưng thiếu: giới hạn `maxSize`, chống trả 2 lần, và callback. Trong production nên dùng `UnityEngine.Pool`.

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

**Bước 0: đo.** Mở Profiler (Deep Profile nếu cần), quay lại cảnh boss bắn. Xác nhận spike đến từ `Instantiate`, `Destroy`, `GC.Collect`. **Không có số liệu thì không tối ưu.**

**Bước 1: tìm mọi chỗ tạo và hủy.** Tìm `Instantiate(bulletPrefab` và `Destroy(gameObject` trong `Bullet`. Lưu ý các dạng ẩn như `Destroy(gameObject, 3f)`.

**Bước 2: thêm pool ở nơi tạo**, thay `Instantiate` bằng `_pool.Get()`:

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

**Bước 3: chuyển code khởi tạo từ `Start`/`Awake` sang hàm reset.** Đây là **bước dễ sai nhất.** `Start()` chỉ chạy **một lần** trong đời object. Với pool, object "sống lại" nhiều lần, nên mọi thứ cần reset mỗi lần dùng phải chuyển vào `OnEnable()` hoặc `Launch()` / `OnSpawned()`.

| Đặt ở đâu | Chạy khi nào | Dùng cho |
|---|---|---|
| `Awake()` | Một lần, khi Instantiate | Cache component (`GetComponent`) |
| `OnEnable()` / `OnSpawned()` | **Mỗi lần lấy ra** khỏi pool | Reset máu, timer, velocity, màu, trail |
| `OnDisable()` / `OnDespawned()` | **Mỗi lần trả về** | Dừng coroutine, hủy đăng ký event |
| `OnDestroy()` | Một lần, khi pool thật sự hủy | Giải phóng tài nguyên |

**Bước 4: thay `Destroy(gameObject, t)` bằng timer tự quản lý** (hoặc coroutine được dừng khi trả về).

**Bước 5: đo lại.** So sánh Profiler trước và sau: GC Alloc mỗi frame về 0 (hoặc gần 0), spike biến mất.

> **Vì sao không tách thành interface ngay từ đầu?** Pool là pattern về **vòng đời object**, không phải về đa hình. Phần "interface" ở đây là *hợp đồng reset* (`IPoolable` hoặc callback `actionOnGet/Release`): pool cần biết cách **đưa object về trạng thái sạch** mà không cần biết đó là đạn hay VFX.

### 7. Examples: ví dụ minh họa

#### Ví dụ cơ bản: VFX nổ tự trả về khi chạy xong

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

#### Ví dụ thực tế 1: Pool Manager theo prefab (nhiều loại object)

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

Một đòn AoE trúng 30 enemy tạo ra 30 text bay lên cùng lúc. Với `Instantiate`, mỗi text là một GameObject có `TextMeshPro`, khởi tạo mesh và material, nên spike rất rõ. Với pool 50 text dùng lại, đặt lại chuỗi và màu bằng `SetText`, frame mượt.

> [!TIP]
> Với TextMeshPro, dùng `tmp.SetText("{0}", damage)` thay vì `tmp.text = damage.ToString()` để tránh tạo string mới (GC alloc) mỗi lần.

#### Ví dụ thực tế 3: `ListPool` cho truy vấn vật lý mỗi frame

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
> Với truy vấn vật lý, Unity có sẵn các API **NonAlloc** (`Physics.OverlapSphereNonAlloc`, `RaycastNonAlloc`) nhận một mảng bạn cấp phát sẵn. Bản chất đây cũng là ý tưởng của pooling: dùng lại bộ nhớ thay vì cấp phát mới.

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **Loại bỏ GC spike** do tạo và hủy liên tục | **Tốn bộ nhớ** cho object không dùng tới |
| **Thời gian frame ổn định**: chi phí dồn về lúc loading | **Bug "trạng thái cũ sót lại"** khi reset thiếu (đạn sống lại vẫn mang màu đỏ, vẫn đang cháy) |
| Giảm chi phí `Instantiate`/`Destroy` | **Vòng đời phức tạp hơn**: `Start` chỉ chạy một lần, phải tách logic reset riêng |
| Kiểm soát được số lượng tối đa (giới hạn đạn, giới hạn VFX) | **Lỗi trả 2 lần / dùng sau khi trả**: object đang được người khác dùng lại bị client cũ sửa |
| Có sẵn trong Unity (`UnityEngine.Pool`) | Pool không giới hạn có thể **rò bộ nhớ** (lớn mãi không co lại) |

### 9. Common Mistakes: lỗi thường gặp

**❌ 1. Reset trong `Start()` thay vì `OnEnable()`/`OnSpawned()`**

```csharp
void Start() { hp = maxHp; }   // ❌ enemy từ pool lần 2 xuất hiện với hp = 0
```

✅ Mọi thứ phải reset mỗi lần dùng thì đặt trong `OnEnable` hoặc hàm spawn riêng.

**❌ 2. Quên dừng coroutine / Invoke / tween khi trả về**

Đạn có `StartCoroutine(BlinkThenDie())`. Đạn bị trả về giữa chừng, rồi được lấy ra lại, và coroutine cũ... thật ra Unity **tự dừng coroutine khi GameObject bị deactivate**, nhưng `Invoke()` đã lên lịch thì **vẫn có thể chạy** dù object đã tắt, và tween của DOTween **vẫn chạy**. ✅ `CancelInvoke()`, `transform.DOKill()` trong `OnDisable`.

**❌ 3. Giữ tham chiếu sau khi đã trả về (use-after-release)**

```csharp
var fx = pool.Get();
pool.Release(fx);
fx.transform.position = ...;   // ❌ fx có thể đã được người khác lấy ra dùng
```

Lỗi này gây bug "ma": hiệu ứng nhảy lung tung. ✅ Sau khi trả thì gán tham chiếu = `null`. Có thể kèm một `generation id` để phát hiện tham chiếu cũ.

**❌ 4. Trả về 2 lần**

Đạn trúng 2 collider trong cùng frame, nên `Release` 2 lần, và pool có 2 bản ghi của cùng một object. Hai lần `Get` sau đó trả về **cùng một viên đạn**. ✅ Cờ `_released` (như ví dụ ở mục 5), và bật `collectionCheck` khi dev.

**❌ 5. Event đăng ký trong `OnEnable` nhưng không hủy trong `OnDisable`**

Mỗi lần lấy ra lại `+=` thêm một lần, nên sau 10 lần dùng, một sự kiện gọi handler 10 lần. ✅ Luôn đi cặp `OnEnable/OnDisable` (nhớ lại bài Observer).

**❌ 6. Pool mọi thứ, kể cả thứ không cần**

Pool cho boss xuất hiện 1 lần, cho UI settings mở 1 lần. Code phức tạp hơn mà không đổi lấy được gì. ✅ Đo trước, chỉ pool những thứ có tần suất cao.

**❌ 7. Đổi parent / scale / material rồi không trả lại**

Đạn bị gắn làm con của enemy (dính vào người), rồi enemy bị Destroy, và **đạn bị Destroy theo** trong khi pool vẫn giữ tham chiếu tới nó (giờ là null). ✅ Khi trả về, `SetParent(poolRoot)`. Reset scale và material (dùng `MaterialPropertyBlock` thay vì sửa `material` để không tạo material instance mới).

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Object Pool thể hiện nó thế nào |
|---|---|
| **Single Responsibility (S)** | Pool lo vòng đời. Object lo hành vi và cách tự reset |
| **Encapsulation** | Client không biết object được tạo mới hay lấy lại từ kho |
| **Optimize for the common case** | Tối ưu cho trường hợp xảy ra hàng nghìn lần (bắn đạn), chấp nhận chi phí ở trường hợp hiếm (loading) |
| **Measure before optimizing** | "Premature optimization is the root of all evil" (Knuth). Pool là tối ưu, nên phải có số liệu chứng minh |
| **Resource Acquisition (RAII-like)** | `using (ListPool<T>.Get(out var list))` đảm bảo luôn trả về |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

**a) Fixed-size pool + tái chế object cũ nhất.** Pool cố định 100 viên đạn. Hết thì lấy viên **đã bay lâu nhất** (dùng queue/ring buffer). Hợp với thứ "mất đi cũng không ai để ý" như vết đạn trên tường hay decal.

**b) Growable pool với giới hạn trên.** Mặc định của `ObjectPool<T>`: hết thì tạo thêm, trả về khi pool đã chứa `maxSize` object rảnh thì Destroy.

**c) Pool có pre-warm theo từng frame.** Tạo 500 object trong một frame lúc loading cũng gây khựng. Rải ra nhiều frame bằng coroutine (`yield return null` sau mỗi 20 object).

**d) Pool cho class C# thuần** (`GenericPool<T>`, `ListPool<T>`). Không chỉ GameObject. Command object, event args, list tạm… đều có thể pool để tránh GC.

**e) Pool theo ID / handle.** Thay vì trả tham chiếu trực tiếp, trả về `struct Handle { int index; int generation; }`. Dùng handle cũ sẽ bị phát hiện vì generation không khớp. Đây là kỹ thuật trong ECS và engine C++.

**f) Free list nhúng (embedded free list).** Trong pool mảng cố định, object rảnh dùng chính vùng nhớ của mình để trỏ tới object rảnh tiếp theo, nên lấy và trả đều O(1) mà không cần thêm bộ nhớ. Kỹ thuật này được mô tả trong *Game Programming Patterns*, chủ yếu dùng với struct hoặc mảng.

**g) Addressables + pool.** Với asset load qua Addressables, pool giữ instance để tránh `InstantiateAsync`/`ReleaseInstance` liên tục.

### 12. Related Patterns: phân biệt theo Intent

#### Object Pool vs Flyweight: hay bị nhầm vì cả hai đều để "tiết kiệm"

| Tiêu chí | Object Pool | Flyweight |
|---|---|---|
| **Intent** | Tiết kiệm **thời gian tạo và hủy** bằng cách tái sử dụng object theo thời gian | Tiết kiệm **bộ nhớ** bằng cách chia sẻ dữ liệu chung giữa nhiều object **cùng lúc** |
| **Chia sẻ thế nào** | **Tuần tự**: tại một thời điểm, một object chỉ có **một người dùng** | **Đồng thời**: một flyweight được **nhiều object dùng cùng lúc** |
| **Trạng thái** | Object có trạng thái riêng, **phải reset** khi tái sử dụng | Flyweight chứa trạng thái **bất biến dùng chung** (intrinsic), không reset |
| **Ví dụ** | 200 viên đạn được dùng đi dùng lại | 10.000 cái cây dùng chung một mesh và material |

#### Object Pool vs Prototype

**Prototype** tạo object mới **bằng cách clone** một mẫu (`Instantiate(prefab)` chính là Prototype). **Pool** **tránh tạo mới**. Chúng thường đi cùng nhau: pool dùng Prototype (`Instantiate`) trong `createFunc` để tạo object khi kho trống.

#### Object Pool vs Factory

**Factory** quyết định **tạo cái gì** (loại nào). **Pool** quyết định **tạo mới hay dùng lại**. Một factory có thể dùng pool ở bên trong, và client không cần biết.

#### Object Pool vs Singleton

Pool thường được truy cập toàn cục (`PoolManager.Instance`). Đây là quyết định *truy cập*, không phải bản chất của pool. Xem bài 06 về cái giá của Singleton.

### 13. Pattern Combination: kết hợp với pattern khác

- **Pool + Factory:** `EnemyFactory.Create(type)` bên trong lấy từ pool tương ứng. Client chỉ biết factory.
- **Pool + Prototype:** pool clone prefab (prototype) khi cần thêm object.
- **Pool + Observer:** object phát event `Despawned`. Lưu ý **hủy đăng ký** khi object về pool.
- **Pool + Command:** pool các command object trong hệ thống replay hoặc input buffer có tần suất cao.
- **Pool + Flyweight:** đạn được pool (trạng thái riêng: vị trí, vận tốc), nhưng dùng chung `BulletData` ScriptableObject (flyweight: sprite, damage, speed).
- **Pool + State:** enemy trong wave được lấy từ pool thì FSM phải được reset về state ban đầu trong `OnSpawned()`.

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

**Bài 1: tự triển khai.** Không dùng `UnityEngine.Pool`. Tự viết `GameObjectPool<T>` có: pre-warm, `maxSize`, chống trả 2 lần, và callback `OnSpawned/OnDespawned` qua interface `IPoolable`. Viết test: lấy 10, trả 10, lấy lại 10. Đếm số lần `Instantiate` được gọi (phải là 10, không phải 20).

<details>
<summary>Xem gợi ý</summary>

- Chống trả 2 lần: `HashSet<T> _inPool`. Nếu `Release` một object đã có trong set thì log lỗi.
- Đếm Instantiate: tăng một biến đếm trong hàm `Create()`.

</details>

**Bài 2: refactor.** Có một `CoinSpawner` mỗi lần enemy chết thì `Instantiate` 5–15 coin, coin bay vào người chơi rồi `Destroy`. Hãy pool hóa. Chú ý: coin có `TrailRenderer`. Lấy ra lại từ pool thì trail vẽ một vệt dài từ vị trí cũ tới vị trí mới. Làm sao sửa?

<details>
<summary>Xem gợi ý</summary>

Gọi `trail.Clear()` sau khi đặt vị trí mới (trong `OnSpawned`). Hoặc `trail.emitting = false` khi trả về và bật lại sau khi đặt vị trí. Đây là ví dụ điển hình của lỗi "trạng thái cũ sót lại".

</details>

**Bài 3: kiểm tra khả năng mở rộng.** Mở rộng `PoolManager` (mục 7) để hỗ trợ **pre-warm theo cấu hình**: một ScriptableObject liệt kê `{prefab, count}` cho mỗi level. Load level thì tạo sẵn đúng số lượng, rải trên nhiều frame.

**Bài 4: giải bằng cách khác và đo.** Tạo scene bắn 300 viên/giây trong 30 giây. Đo bằng Profiler 3 phiên bản: (1) Instantiate/Destroy, (2) pool tự viết, (3) `UnityEngine.Pool`. Ghi lại: GC Alloc/frame, số lần GC.Collect, thời gian frame tối đa. Bạn rút ra điều gì?

**Bài 5: tìm trong dự án của bạn.** Mở Profiler, chơi 2 phút, sắp xếp theo **GC Alloc**. Top 3 nguồn cấp phát là gì? Có cái nào giải quyết được bằng pool không, hay nguyên nhân là chuyện khác (string concat, LINQ, boxing)?

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Vì `Instantiate`/`Destroy` với tần suất cao gây spike CPU và GC, làm game giật, nhất là trên mobile và VR |
| **What** | Tái sử dụng object từ một kho có sẵn thay vì tạo và hủy liên tục |
| **How** | Pool giữ object inactive. `Get()` bật và reset, `Release()` tắt và cất. Trong Unity dùng `UnityEngine.Pool.ObjectPool<T>` |
| **When** | Object sinh ra và chết đi thường xuyên, Profiler xác nhận là vấn đề. **Không** dùng cho object hiếm, rẻ, hoặc khó reset |
| **Trade-off** | Được: frame mượt, không GC spike. Mất: tốn bộ nhớ, vòng đời phức tạp, nguy cơ bug "trạng thái sót lại" và use-after-release |
