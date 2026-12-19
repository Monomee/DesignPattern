---
title: Factory Method
slug: factory-method
kind: pattern
order: 7
stage: Chặng 3 — Tạo và bọc object
stageNote: Tạo enemy/item không phụ thuộc class cụ thể, bọc thêm hành vi, bọc SDK bên thứ ba, và đơn giản hóa hệ thống con.
category: Creational
difficulty: 2
frequency: Cao
tagline: Định nghĩa một method để tạo object, nhưng để class con quyết định tạo class cụ thể nào.
unity: Spawner tạo enemy theo loại, tạo projectile theo vũ khí, tạo UI popup, đọc config → object
---

# Factory Method Pattern

> **Intent:** Định nghĩa một **interface (method) để tạo object**, nhưng để **class con quyết định** class cụ thể nào sẽ được khởi tạo. Factory Method cho phép một class **hoãn việc khởi tạo** sang class con.

<div class="key-box">

**Một câu để nhớ:** *"Đừng `new` trực tiếp ở nơi dùng. Gọi một method 'tạo cho tôi một cái', và để người khác quyết định cái đó là gì."*

**Ẩn dụ đời thường:** Bạn gọi "một ly cà phê" ở quầy. Chi nhánh Hà Nội pha cà phê phin, chi nhánh Sài Gòn pha cà phê sữa đá. Quy trình phục vụ giống hệt nhau (nhận order, pha, đưa khách, tính tiền), chỉ có **bước pha** là mỗi chi nhánh tự quyết.

</div>

> [!NOTE]
> Người ta hay dùng chữ "factory" một cách rất rộng. Bài này phân biệt rõ 3 thứ: **Simple Factory** (một hàm hoặc class có `switch` tạo object, *không phải* GoF pattern nhưng rất phổ biến), **Factory Method** (GoF: class con override method tạo object), và **Abstract Factory** (GoF: tạo cả *họ* object liên quan, bài 08).

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

`WaveSpawner` sinh enemy theo từng đợt:

```csharp
public class WaveSpawner : MonoBehaviour
{
    public GameObject goblinPrefab, orcPrefab, dragonPrefab;

    void SpawnWave(int wave)
    {
        for (int i = 0; i < wave * 3; i++)
        {
            GameObject enemy;
            if (wave < 5)        enemy = Instantiate(goblinPrefab, RandomPoint(), Quaternion.identity);
            else if (wave < 10)  enemy = Instantiate(orcPrefab, RandomPoint(), Quaternion.identity);
            else                 enemy = Instantiate(dragonPrefab, RandomPoint(), Quaternion.identity);

            var e = enemy.GetComponent<Enemy>();
            e.hp = e.baseHp * (1 + wave * 0.1f);   // scale theo wave
            e.Init(player);
            if (e is Dragon d) d.SetFlyHeight(5f);   // xử lý riêng từng loại
        }
    }
}
```

Rồi yêu cầu tăng dần:

- Game có **chế độ Halloween**: cùng logic wave nhưng enemy là bí ngô, ma, dơi.
- Có **chế độ Endless** dùng công thức chọn enemy hoàn toàn khác.
- Logic **"tạo xong phải setup gì"** (Init, scale HP, gắn health bar) được copy sang `BossRoom`, `TrapSpawner`, `SummonerEnemy`.

**Code thông thường gãy ở đâu?**

| Vấn đề | Hậu quả thực tế |
|---|---|
| **Nơi dùng biết mọi class cụ thể** | `WaveSpawner` phụ thuộc Goblin, Orc, Dragon. Thêm Halloween thì phải biết thêm Pumpkin, Ghost, Bat… |
| **Logic tạo trộn với logic nghiệp vụ** | "Spawn theo wave" (nghiệp vụ) và "cái gì được tạo, setup ra sao" (khởi tạo) nằm chung một hàm |
| **Muốn đổi loại sản phẩm phải sửa class gốc** | Chế độ Halloween phải sửa `WaveSpawner` hoặc copy cả class thành `HalloweenWaveSpawner` |
| **Setup sau khi tạo bị lặp** | Mọi nơi tạo enemy đều copy đoạn `Init`, scale HP… |

> [!NOTE]
> Mùi code cần nhận ra: **`new` hoặc `Instantiate` kèm `if/switch` chọn loại** nằm ngay trong logic nghiệp vụ, và **cùng một khung nghiệp vụ** cần tạo ra **những loại object khác nhau** tùy ngữ cảnh.

### 2. Solution & Intent: ý tưởng giải quyết

1. Tách **"tạo enemy"** ra thành **một method riêng**: `CreateEnemy(int wave)`.
2. Khai báo nó là **abstract / virtual** trong class cha `WaveSpawner`. Class cha vẫn giữ toàn bộ **khung nghiệp vụ** (bao nhiêu con, khi nào, ở đâu, setup chung).
3. **Class con** (`ClassicWaveSpawner`, `HalloweenWaveSpawner`) **override** `CreateEnemy` để quyết định tạo con gì.
4. Mọi sản phẩm (Goblin, Pumpkin…) cùng implement một **interface chung** (`IEnemy`), để class cha làm việc với chúng mà không cần biết loại cụ thể.

```mermaid
flowchart TB
    subgraph Creator["WaveSpawner (khung nghiệp vụ chung)"]
        S["SpawnWave(wave)<br/>for i… enemy = <b>CreateEnemy(wave)</b><br/>enemy.Init(); place…"]
    end
    Creator --> C1["ClassicWaveSpawner<br/>CreateEnemy → Goblin/Orc/Dragon"]
    Creator --> C2["HalloweenWaveSpawner<br/>CreateEnemy → Pumpkin/Ghost/Bat"]
    Creator --> C3["EndlessWaveSpawner<br/>CreateEnemy → random có trọng số"]
```

**Bản chất:** Factory Method là **Template Method áp dụng cho việc khởi tạo**. Class cha nói "ở bước này tôi cần một object", class con nói "đây là object đó". Nơi dùng chỉ phụ thuộc vào **interface của sản phẩm**, không phụ thuộc class cụ thể.

### 3. Applicability: khi nào nên và không nên dùng

**✅ Nên dùng khi:**

- Có một **khung quy trình chung** nhưng **loại object được tạo khác nhau** tùy biến thể (chế độ chơi, nền tảng, theme).
- Bạn viết **framework hoặc thư viện** và muốn **người dùng mở rộng** bằng cách tạo class con với sản phẩm riêng.
- Muốn **gom logic khởi tạo** (chọn loại + setup sau tạo) về một chỗ để không lặp lại.
- Muốn nơi dùng **không phụ thuộc vào class cụ thể** (Dependency Inversion).

**❌ Không nên dùng khi:**

- Chỉ có **một loại sản phẩm** và không có kế hoạch thêm. `Instantiate(prefab)` là đủ.
- Bạn chỉ cần "**chọn prefab theo id**" một cách đơn giản: một **Simple Factory** (một hàm có dictionary hoặc `switch`) hoặc kéo prefab vào Inspector là đủ, không cần cả cây class con.
- Tạo class con *chỉ để* override một method tạo object, trong khi ngoài ra class con chẳng khác gì. Lúc đó truyền **delegate `Func<T>`** hoặc **prefab** vào là gọn hơn (xem mục 11).

> [!TIP]
> **"Chỉ có Goblin và Orc thì có cần Factory Method không?"** **Không.** Hai prefab kéo vào Inspector, chọn bằng một `if`, là xong. Factory Method có giá trị khi **khung nghiệp vụ được tái sử dụng** cho nhiều "họ sản phẩm" (Classic/Halloween/Endless), hoặc khi bạn làm **thư viện cho người khác mở rộng**. Trong Unity, phần lớn trường hợp "tạo theo loại" được giải quyết gọn hơn bằng **prefab + ScriptableObject** (xem mục 11c).

---

## Giai đoạn 2 — How

### 4. Structure: cấu trúc tổng quát

```mermaid
classDiagram
    class Creator {
        <<abstract>>
        +SomeOperation()
        #CreateProduct()* IProduct
    }
    class ConcreteCreatorA {
        #CreateProduct() IProduct
    }
    class ConcreteCreatorB {
        #CreateProduct() IProduct
    }
    class IProduct {
        <<interface>>
        +DoStuff()
    }
    class ConcreteProductA
    class ConcreteProductB
    Creator <|-- ConcreteCreatorA
    Creator <|-- ConcreteCreatorB
    IProduct <|.. ConcreteProductA
    IProduct <|.. ConcreteProductB
    Creator ..> IProduct : uses
    ConcreteCreatorA ..> ConcreteProductA : creates
    ConcreteCreatorB ..> ConcreteProductB : creates
```

| Vai trò | Trách nhiệm | Trong ví dụ |
|---|---|---|
| **Product** (interface) | Interface chung cho mọi object được tạo | `IEnemy` |
| **Concrete Product** | Các class cụ thể | `Goblin`, `Pumpkin`… |
| **Creator** | Khai báo factory method (abstract/virtual). **Chứa logic nghiệp vụ dùng product** | `WaveSpawner` |
| **Concrete Creator** | Override factory method để trả về product cụ thể | `ClassicWaveSpawner`, `HalloweenWaveSpawner` |

> [!IMPORTANT]
> Điểm dễ bị bỏ qua: **Creator không phải chỉ để tạo object.** Nó có **nghiệp vụ chính** (spawn theo wave), và việc tạo object chỉ là *một bước* trong đó. Nếu class chỉ có mỗi hàm tạo thì đó là Simple Factory hoặc Abstract Factory, không phải Factory Method.

### 5. Implementation: triển khai trong Unity

```csharp
// ===== Product =====
public interface IEnemy
{
    void Init(Transform target, float hpMultiplier);
    Transform Transform { get; }
}

public class Goblin : MonoBehaviour, IEnemy
{
    [SerializeField] private float baseHp = 30;
    private float _hp; private Transform _target;
    public Transform Transform => transform;
    public void Init(Transform target, float mult) { _target = target; _hp = baseHp * mult; }
}
// Orc, Dragon, Pumpkin, Ghost, Bat… implement IEnemy tương tự
```

```csharp
// ===== Creator: khung nghiệp vụ "spawn theo wave" =====
public abstract class WaveSpawner : MonoBehaviour
{
    [SerializeField] protected Transform player;
    [SerializeField] private Transform[] spawnPoints;
    [SerializeField] private float timeBetweenWaves = 10f;

    private int _wave;

    IEnumerator Start()
    {
        while (true)
        {
            _wave++;
            yield return SpawnWave(_wave);
            yield return new WaitForSeconds(timeBetweenWaves);
        }
    }

    private IEnumerator SpawnWave(int wave)
    {
        int count = EnemyCountFor(wave);
        for (int i = 0; i < count; i++)
        {
            IEnemy enemy = CreateEnemy(wave);          // ⭐ factory method: class con quyết định
            var point = spawnPoints[Random.Range(0, spawnPoints.Length)];
            enemy.Transform.SetPositionAndRotation(point.position, point.rotation);
            enemy.Init(player, 1f + wave * 0.1f);      // setup chung, viết MỘT lần
            OnEnemySpawned(enemy);
            yield return new WaitForSeconds(0.3f);
        }
    }

    protected abstract IEnemy CreateEnemy(int wave);                 // bắt buộc override
    protected virtual int EnemyCountFor(int wave) => 3 + wave * 2;   // hook tùy chọn
    protected virtual void OnEnemySpawned(IEnemy e) { }              // hook tùy chọn
}
```

```csharp
// ===== Concrete Creators =====
public class ClassicWaveSpawner : WaveSpawner
{
    [SerializeField] private Goblin goblin;
    [SerializeField] private Orc orc;
    [SerializeField] private Dragon dragon;

    protected override IEnemy CreateEnemy(int wave)
    {
        if (wave < 5)  return Instantiate(goblin);
        if (wave < 10) return Random.value < 0.7f ? Instantiate(orc) : Instantiate(goblin);
        return Instantiate(dragon);
    }
}

public class HalloweenWaveSpawner : WaveSpawner
{
    [SerializeField] private MonoBehaviour[] spookyPrefabs;   // các prefab implement IEnemy

    protected override IEnemy CreateEnemy(int wave)
    {
        var prefab = spookyPrefabs[Random.Range(0, spookyPrefabs.Length)];
        return (IEnemy)Instantiate(prefab);
    }

    protected override int EnemyCountFor(int wave) => 5 + wave * 3;   // Halloween đông hơn
}
```

`WaveSpawner` (khung) **không biết** Goblin hay Pumpkin tồn tại. Thêm chế độ Christmas thì tạo `ChristmasWaveSpawner`, **không sửa** khung.

> [!NOTE]
> **Lưu ý khi làm với interface trong Unity:** `Instantiate` cần một `UnityEngine.Object`, nên ta Instantiate prefab (component cụ thể) rồi trả về `IEnemy`. Inspector của Unity **không serialize field kiểu interface** (`IEnemy prefab`). Hai cách hay dùng: serialize kiểu `MonoBehaviour`/`GameObject` rồi cast, hoặc dùng base class `abstract class EnemyBase : MonoBehaviour`.

### 6. Refactoring: từ `if + Instantiate` sang Factory Method

**Bước 0: nhận diện.** Trong `SpawnWave` có 2 loại logic trộn lẫn: (a) *khung*: đếm số lượng, chọn vị trí, chờ, scale HP; (b) *chọn và tạo loại*: `if wave < 5 → goblin`. Yêu cầu Halloween chỉ đổi (b), còn (a) giữ nguyên.

**Bước 1: Extract Method.** Tách phần (b) ra thành `GameObject CreateEnemy(int wave)` ngay trong `WaveSpawner`. Chưa đổi gì khác. Chạy thử.

**Bước 2: tạo interface sản phẩm.** Những gì khung cần từ enemy: `Init(target, hpMult)`, `Transform`. Từ đó có `IEnemy`. Cho các enemy implement nó. Đổi kiểu trả về của `CreateEnemy` thành `IEnemy`.

> **Vì sao cần interface sản phẩm?** Để khung gọi `enemy.Init(...)` trên **bất kỳ** loại nào mà không cần `if (e is Dragon d)`. Đoạn `d.SetFlyHeight(5f)` của Dragon (logic riêng) chuyển vào `Dragon.Init`, đúng nơi của nó.

**Bước 3: biến `CreateEnemy` thành `abstract`, và `WaveSpawner` thành `abstract class`.** Chuyển code chọn Goblin/Orc/Dragon xuống `ClassicWaveSpawner`.

<div class="ba">
<div class="before">
<div class="ba-title">Before: khung và loại trộn lẫn</div>

```csharp
void SpawnWave(int wave)
{
  for (...) {
    GameObject enemy;
    if (wave < 5) enemy = Instantiate(goblin...);
    else if (wave < 10) enemy = Instantiate(orc...);
    else enemy = Instantiate(dragon...);
    var e = enemy.GetComponent<Enemy>();
    e.hp = e.baseHp * (1 + wave * 0.1f);
    if (e is Dragon d) d.SetFlyHeight(5f);
  }
}
```

</div>
<div class="after">
<div class="ba-title">After: khung gọi factory method</div>

```csharp
// WaveSpawner (abstract)
IEnumerator SpawnWave(int wave)
{
  for (...) {
    IEnemy e = CreateEnemy(wave);
    Place(e);
    e.Init(player, 1 + wave * 0.1f);
  }
}
protected abstract IEnemy CreateEnemy(int wave);

// ClassicWaveSpawner chỉ lo "loại nào"
```

</div>
</div>

> **Vì sao tách sang class con?** Vì "chọn loại enemy" là **thứ thay đổi theo chế độ chơi**, còn "spawn theo wave" là **thứ ổn định**. Class con nắm phần thay đổi, class cha nắm phần ổn định (*Encapsulate what varies*).

**Bước 4: kiểm tra mở rộng.** Thêm chế độ Christmas: **một file mới**, khung không đổi, chế độ Classic không bị ảnh hưởng.

### 7. Examples: ví dụ minh họa

#### Ví dụ cơ bản: vũ khí tạo đạn của riêng nó

```csharp
public abstract class Weapon : MonoBehaviour
{
    [SerializeField] protected Transform muzzle;
    [SerializeField] private float fireRate = 5f;
    private float _next;

    public void TryFire()                      // nghiệp vụ chung: cooldown, âm thanh, recoil
    {
        if (Time.time < _next) return;
        _next = Time.time + 1f / fireRate;
        var p = CreateProjectile();            // ⭐ factory method
        p.Launch(muzzle.position, muzzle.forward);
        PlayMuzzleFlash();
    }

    protected abstract IProjectile CreateProjectile();
    private void PlayMuzzleFlash() { /* ... */ }
}

public class RocketLauncher : Weapon
{
    [SerializeField] private Rocket rocketPrefab;
    protected override IProjectile CreateProjectile() => Instantiate(rocketPrefab);
}

public class LaserGun : Weapon
{
    [SerializeField] private LaserBeam beamPrefab;
    protected override IProjectile CreateProjectile() => Instantiate(beamPrefab);
}
```

#### Ví dụ thực tế 1: popup UI theo nền tảng

```csharp
public abstract class DialogService
{
    public void ShowConfirm(string message, System.Action onYes)   // nghiệp vụ chung
    {
        var dialog = CreateDialog();                                // ⭐
        dialog.SetText(message);
        dialog.OnConfirm += onYes;
        dialog.Open();
        Analytics.Log("dialog_shown");
    }
    protected abstract IDialog CreateDialog();
}
public class MobileDialogService  : DialogService { protected override IDialog CreateDialog() => /* bottom sheet to, nút lớn */ null; }
public class DesktopDialogService : DialogService { protected override IDialog CreateDialog() => /* popup nhỏ, hỗ trợ phím Enter/Esc */ null; }
```

#### Ví dụ thực tế 2: Simple Factory với dictionary (phiên bản "không GoF" hay dùng nhất)

```csharp
[CreateAssetMenu(menuName = "Factories/Enemy Catalog")]
public class EnemyCatalog : ScriptableObject
{
    [System.Serializable] public struct Entry { public string id; public EnemyBase prefab; }
    [SerializeField] private Entry[] entries;
    private Dictionary<string, EnemyBase> _map;

    public EnemyBase Create(string id, Vector3 pos)
    {
        _map ??= entries.ToDictionary(e => e.id, e => e.prefab);   // cần using System.Linq
        if (!_map.TryGetValue(id, out var prefab)) { Debug.LogError($"Unknown enemy id: {id}"); return null; }
        return Object.Instantiate(prefab, pos, Quaternion.identity);
    }
}
// Đọc level JSON: { "spawns": [ { "id": "goblin", "x": 3 }, ... ] } → catalog.Create("goblin", pos)
```

Đây **không phải** Factory Method theo GoF (không có class con override), nhưng giải quyết đúng vấn đề "gom việc tạo theo loại về một chỗ, dữ liệu quyết định loại". Trong Unity, đây là dạng factory mình dùng **nhiều nhất**.

#### Factory Method có sẵn trong .NET / Unity

- `IEnumerable<T>.GetEnumerator()`: mỗi collection tự quyết tạo loại enumerator nào. Đây là ví dụ kinh điển.
- `ScriptableObject.CreateInstance<T>()`, `Object.Instantiate()`: các API tạo object của Unity.

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **Nơi dùng không phụ thuộc class cụ thể** (Dependency Inversion) | **Thêm class con chỉ để đổi loại sản phẩm**: cây kế thừa dễ phình |
| **Open/Closed:** thêm họ sản phẩm mới bằng class con mới | Dùng **kế thừa**, nên kém linh hoạt hơn composition (không đổi được lúc runtime) |
| **Gom logic khởi tạo** về một chỗ, không lặp setup | Trong Unity, interface không serialize được nên phải cast hoặc dùng base class |
| **Single Responsibility:** tách "tạo cái gì" khỏi "dùng nó làm gì" | Overkill khi chỉ có 1–2 loại; Simple Factory hoặc prefab là đủ |
| Tạo điểm mở rộng cho framework/thư viện | Đọc code phải nhảy qua class cha, class con mới thấy toàn cảnh |

### 9. Common Mistakes: lỗi thường gặp

**❌ 1. Gọi mọi thứ có chữ `Create` là Factory Method.** Một class `EnemyFactory` với `switch` là **Simple Factory**. Không sai, nhưng hãy gọi đúng tên để team hiểu cùng một thứ.

**❌ 2. Factory Method trả về class cụ thể thay vì interface**

```csharp
protected abstract Goblin CreateEnemy();   // ❌ class con chỉ trả được Goblin hoặc con của Goblin
```

✅ Trả về interface hoặc base class: `IEnemy`, `EnemyBase`.

**❌ 3. "Parallel hierarchy explosion": mỗi product một creator**

`GoblinSpawner`, `OrcSpawner`, `DragonSpawner`… mỗi cái chỉ override `CreateEnemy` để trả đúng một loại. Bạn vừa tạo ra một cây class song song chỉ để giữ một prefab. ✅ **Truyền prefab hoặc SO** vào một spawner duy nhất (composition).

**❌ 4. Creator vẫn kiểm tra kiểu sản phẩm sau khi tạo**

```csharp
var e = CreateEnemy(wave);
if (e is Dragon d) d.SetFlyHeight(5);   // ❌ khung lại biết Dragon
```

✅ Logic riêng của loại nào thì đặt trong chính loại đó (`Dragon.Init`), hoặc trong `CreateEnemy` của creator tương ứng.

**❌ 5. Gọi factory method trong constructor hoặc `Awake` của class cha**, trong khi class con chưa sẵn sàng (VD: field `[SerializeField]` của class con chưa được gán, hoặc trong C# thuần, gọi virtual trong constructor khi field của class con chưa khởi tạo). ✅ Gọi factory method từ các method nghiệp vụ, sau khi khởi tạo xong.

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Factory Method thể hiện nó thế nào |
|---|---|
| **Dependency Inversion (D)** | Creator phụ thuộc `IEnemy`, không phụ thuộc `Goblin` |
| **Open/Closed (O)** | Họ sản phẩm mới = class con mới, không sửa khung |
| **Single Responsibility (S)** | Tách việc khởi tạo khỏi nghiệp vụ dùng object |
| **Encapsulate what varies** | Loại sản phẩm (thay đổi) nằm ở class con. Khung (ổn định) nằm ở class cha |
| **Hollywood Principle** | Class cha gọi class con ("don't call us, we'll call you"), giống Template Method |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

**a) Factory Method có tham số.** `CreateEnemy(EnemyType type)`: một factory method tạo nhiều loại dựa vào tham số. Nhiều khi đây là sự kết hợp của Factory Method và Simple Factory.

**b) Factory Method có cài đặt mặc định (`virtual` thay vì `abstract`).** Class cha trả về sản phẩm mặc định. Class con chỉ override khi cần khác.

**c) Composition thay cho kế thừa (cách "Unity-friendly").** Thay vì class con override, **truyền vào** một thứ biết tạo:

```csharp
public class WaveSpawner : MonoBehaviour
{
    [SerializeField] private EnemyProviderSO provider;   // SO quyết định tạo gì
    IEnemy CreateEnemy(int wave) => provider.Create(wave);
}

public abstract class EnemyProviderSO : ScriptableObject { public abstract IEnemy Create(int wave); }
// ClassicProviderSO, HalloweenProviderSO, EndlessProviderSO: designer đổi chế độ bằng cách kéo asset khác vào
```

Về mặt kỹ thuật, đây là **Strategy cho việc khởi tạo** (hoặc gần với Abstract Factory). Nó linh hoạt hơn kế thừa và đổi được lúc runtime. Trong Unity, mình **ưu tiên cách này** hơn Factory Method kế thừa.

**d) Factory delegate `Func<T>`.**

```csharp
public class Spawner<T>
{
    private readonly System.Func<T> _create;
    public Spawner(System.Func<T> create) => _create = create;
    public T Spawn() => _create();
}
// new Spawner<IEnemy>(() => Object.Instantiate(goblinPrefab));
```

Cũng là cách `ObjectPool<T>` của Unity nhận `createFunc`.

**e) Static factory method / named constructor.** `Color.FromHex("#ff0")`, `Quaternion.Euler(...)`, `Vector3.Lerp`… Các method static có tên thay cho constructor. Tên nói rõ ý nghĩa và có thể trả về instance cache. Đây là một khái niệm khác với GoF Factory Method.

### 12. Related Patterns: phân biệt theo Intent

#### Factory Method vs Abstract Factory

| Tiêu chí | Factory Method | Abstract Factory |
|---|---|---|
| **Intent** | Để **class con** quyết định tạo **một** sản phẩm | Tạo **một họ** sản phẩm **liên quan nhau**, đảm bảo chúng **đi đúng bộ** |
| **Cơ chế** | **Kế thừa**: override một method trong creator | **Composition**: client giữ một object factory có nhiều method tạo |
| **Số sản phẩm** | Một (mỗi factory method) | Nhiều: `CreateButton()`, `CreatePanel()`, `CreateIcon()` |
| **Creator có nghiệp vụ khác?** | **Có**: factory method chỉ là một bước trong nghiệp vụ | **Không**: factory chỉ chuyên tạo |
| **Ví dụ** | `WaveSpawner.CreateEnemy()` | `IThemeFactory` tạo cả Button + Panel + Font cho theme Halloween |

Quan hệ: các method trong một Abstract Factory **thường được cài đặt bằng** Factory Method.

#### Factory Method vs Template Method

Factory Method **là một trường hợp đặc biệt** của Template Method: "bước" được class con override là bước **tạo object**. Template Method tổng quát hơn: bước đó có thể là bất kỳ việc gì.

#### Factory Method vs Prototype

Factory Method tạo object bằng **class con override**. Prototype tạo object bằng **clone một mẫu**. Trong Unity, `Instantiate(prefab)` chính là Prototype, và factory method của bạn thường **dùng Prototype bên trong**.

#### Factory Method vs Builder

Factory Method tạo object **trong một bước**, quyết định **loại nào**. Builder tạo object phức tạp **qua nhiều bước**, quyết định **cấu hình thế nào**.

#### Simple Factory vs Factory Method

Simple Factory: **một chỗ** có `switch`/dictionary chọn loại, và thêm loại thì **sửa chỗ đó** (hoặc chỉ thêm dữ liệu nếu dùng dictionary/SO). Factory Method: thêm họ sản phẩm thì **thêm class con**, không sửa gì cũ.

### 13. Pattern Combination: kết hợp với pattern khác

- **Factory Method + Object Pool:** `CreateEnemy` lấy từ pool thay vì `Instantiate`. Khung không hề biết.
- **Factory Method + Prototype:** factory clone prefab (prototype) rồi cấu hình.
- **Factory Method + Strategy:** factory tạo strategy phù hợp (bài 01: gom mọi `switch` tạo strategy về một chỗ).
- **Factory Method + Template Method:** creator thường là template method có nhiều bước, trong đó có bước tạo.
- **Factory Method → Abstract Factory:** khi cần tạo *nhiều* loại sản phẩm phải đi đúng bộ.

```mermaid
flowchart LR
    W["WaveSpawner<br/>(Template: SpawnWave)"] -->|"CreateEnemy()<br/>Factory Method"| HW[HalloweenWaveSpawner]
    HW -->|Get| P[(Pool)]
    P -->|trống| PR["Instantiate(prefab)<br/>Prototype"]
```

---

## Bài tập thực hành

**Bài 1: tự triển khai.** Viết `LootDropper` (abstract) có nghiệp vụ `DropLoot(Vector3 pos)`: quyết định số lượng, tung item ra theo vòng tròn, thêm lực. Factory method là `CreateLoot()`. Viết 2 class con: `ForestLootDropper` (nấm, gỗ, thảo dược) và `DungeonLootDropper` (vàng, đá quý, chìa khóa).

<details>
<summary>Xem gợi ý</summary>

- Sản phẩm `ILoot { void Pop(Vector3 pos, Vector3 force); }`.
- Sau khi xong, thử viết lại bằng cách 11c (SO provider). So sánh: muốn đổi bảng loot lúc runtime (event x2 drop) thì cách nào dễ hơn?

</details>

**Bài 2: refactor.** `UIManager.ShowPopup(string type)` có `switch (type) { case "reward": Instantiate(rewardPopup); ... case "error": ... case "shop": ... }` và sau đó setup chung (animation mở, chặn input phía sau, đăng ký nút đóng). Refactor theo cách bạn thấy hợp lý nhất (Factory Method, Simple Factory, hay SO catalog?) và giải thích lựa chọn.

<details>
<summary>Xem gợi ý</summary>

Nếu chỉ có một "khung" ShowPopup duy nhất và nhiều loại popup, **Simple Factory / catalog** (string hoặc enum → prefab) cộng với base class `PopupBase` (Init, Open, Close) thường là đủ. Factory Method chỉ đáng khi có *nhiều khung* (VD: `MobileUIManager` và `DesktopUIManager` hiển thị khác nhau).

</details>

**Bài 3: kiểm tra khả năng mở rộng.** Thêm `EndlessWaveSpawner` vào ví dụ mục 5, với tỷ lệ enemy theo bảng trọng số (Goblin 60%, Orc 30%, Dragon 10%, tăng dần theo wave). Bạn có phải sửa `WaveSpawner` không?

**Bài 4: giải bằng pattern khác.** Làm lại bài 1 bằng **Simple Factory** (một class `LootFactory.Create(biome)` có `switch`). Thêm biome thứ 3. So sánh số file phải sửa và rủi ro đụng vào code cũ.

**Bài 5: tìm trong dự án của bạn.** Tìm các chỗ `Instantiate(` nằm trong `if/switch`. Chúng có lặp lại đoạn setup sau khi tạo không? Gom lại bằng một factory (dạng nào cũng được) có làm code sạch hơn không?

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Vì `new`/`Instantiate` kèm `if` chọn loại nằm trong nghiệp vụ làm nơi dùng phụ thuộc mọi class cụ thể, và khó tái sử dụng khung cho họ sản phẩm khác |
| **What** | Một method tạo object (abstract/virtual) trong creator. Class con override để quyết định loại cụ thể |
| **How** | Creator chứa nghiệp vụ và gọi `CreateProduct()`. Concrete creator override. Mọi sản phẩm implement interface chung |
| **When** | Khung nghiệp vụ dùng chung cho nhiều họ sản phẩm, hoặc làm framework cho người khác mở rộng. **Không** dùng khi chỉ có 1–2 loại (prefab/Simple Factory là đủ) |
| **Trade-off** | Được: tách rời, Open/Closed, gom logic khởi tạo. Mất: thêm class con và cây kế thừa, kém linh hoạt hơn composition |
