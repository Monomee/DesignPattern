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
hook: Class con quyết định tạo gì
tagline: Định nghĩa một method để tạo object, nhưng để class con quyết định tạo class cụ thể nào.
unity: Spawner tạo enemy theo loại, tạo projectile theo vũ khí, tạo UI popup, đọc config → object
---

# Factory Method Pattern

<div class="key-box">

**Đừng `new` ngay tại nơi dùng.** Gọi một method "tạo cho tôi một cái", và để **class con** quyết định cái đó là gì.

**Ví dụ đời thường:** mọi chi nhánh cà phê đều nhận order, pha, đưa khách, tính tiền. Chỉ **bước pha** là mỗi nơi tự quyết: Hà Nội pha phin, Sài Gòn pha sữa đá.

</div>

| Hay bị gọi chung là "factory" | Là gì |
|---|---|
| **Simple Factory** | Một hàm hoặc class có `switch` tạo object. Không phải GoF, nhưng rất phổ biến |
| **Factory Method** (bài này) | Class con override method tạo object |
| **Abstract Factory** ([bài 08](abstract-factory.html)) | Tạo cả *họ* object liên quan |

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

Rồi thêm yêu cầu:

- **Halloween**: cùng logic wave nhưng enemy là bí ngô, ma, dơi
- **Endless**: công thức chọn enemy khác hẳn
- `BossRoom`, `TrapSpawner`, `SummonerEnemy` copy lại đoạn setup sau khi tạo

**Gãy ở đâu?**

| Vấn đề | Hậu quả |
|---|---|
| **Nơi dùng biết mọi class cụ thể** | Thêm Halloween là phải biết Pumpkin, Ghost, Bat |
| **Tạo object trộn với nghiệp vụ** | "Spawn theo wave" và "tạo gì, setup sao" chung một hàm |
| **Đổi loại phải sửa class gốc** | Hoặc copy cả class thành `HalloweenWaveSpawner` |
| **Setup bị lặp** | Nơi nào tạo enemy cũng copy `Init`, scale HP |

> [!NOTE]
> Mùi code: `new`/`Instantiate` kèm `if/switch` chọn loại nằm giữa nghiệp vụ, và **cùng một khung** cần tạo **loại object khác nhau**.

### 2. Solution & Intent: ý tưởng giải quyết

1. Tách việc tạo thành **một method riêng**: `CreateEnemy(int wave)`.
2. Class cha để nó **abstract/virtual**, vẫn giữ **khung nghiệp vụ**: bao nhiêu con, khi nào, ở đâu.
3. **Class con override** để quyết định tạo con gì.
4. Mọi sản phẩm chung **interface `IEnemy`**.

```mermaid
flowchart TB
    subgraph Creator["WaveSpawner (khung nghiệp vụ chung)"]
        S["SpawnWave(wave)<br/>for i… enemy = <b>CreateEnemy(wave)</b><br/>enemy.Init(); place…"]
    end
    Creator --> C1["ClassicWaveSpawner<br/>CreateEnemy → Goblin/Orc/Dragon"]
    Creator --> C2["HalloweenWaveSpawner<br/>CreateEnemy → Pumpkin/Ghost/Bat"]
    Creator --> C3["EndlessWaveSpawner<br/>CreateEnemy → random có trọng số"]
```

**Bản chất:** là **Template Method áp dụng cho việc khởi tạo**. Class cha nói "ở đây tôi cần một object", class con nói "đây là object đó".

### 3. Applicability: khi nào nên và không nên dùng

<div class="cols">
<div>

**✅ Nên dùng**

- **Khung chung**, nhưng loại object khác nhau theo chế độ chơi, nền tảng, theme
- Viết **framework** cho người khác mở rộng
- Gom chọn loại và setup về một chỗ
- Nơi dùng không được phụ thuộc class cụ thể

</div>
<div>

**❌ Không nên**

- Chỉ một loại sản phẩm: `Instantiate(prefab)` là đủ
- Chỉ cần **chọn prefab theo id**: Simple Factory là đủ
- Class con *chỉ để* override việc tạo: truyền `Func<T>` hoặc prefab gọn hơn (mục 11)

</div>
</div>

> [!TIP]
> Chỉ có Goblin và Orc thì **không cần**: hai prefab và một `if` là xong. Trong Unity, "tạo theo loại" thường gọn hơn với **prefab + ScriptableObject** (mục 11c).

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
| **Product** | Interface chung của object được tạo | `IEnemy` |
| **Concrete Product** | Class cụ thể | `Goblin`, `Pumpkin` |
| **Creator** | **Nghiệp vụ dùng product**, khai báo factory method | `WaveSpawner` |
| **Concrete Creator** | Override để trả về product cụ thể | `HalloweenWaveSpawner` |

> [!IMPORTANT]
> **Creator không chỉ để tạo object.** Nó có nghiệp vụ chính, việc tạo chỉ là *một bước*. Class chỉ có mỗi hàm tạo là Simple Factory hoặc Abstract Factory.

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

Khung **không biết** Goblin hay Pumpkin. Thêm Christmas thì tạo `ChristmasWaveSpawner`.

> [!NOTE]
> Inspector **không serialize field kiểu interface**. Hãy serialize `MonoBehaviour`/`GameObject` rồi cast, hoặc dùng base class `abstract class EnemyBase : MonoBehaviour`.

### 6. Refactoring: từ `if + Instantiate` sang Factory Method

**Bước 0: nhận diện** hai loại logic trộn nhau: (a) *khung*: số lượng, vị trí, scale HP; (b) *chọn và tạo loại*. Halloween chỉ đổi (b).

**Bước 1: Extract Method.** Tách (b) thành `CreateEnemy(int wave)` ngay trong `WaveSpawner`, chạy thử.

**Bước 2: tạo `IEnemy`** với những gì khung cần: `Init(target, hpMult)`, `Transform`. Logic riêng như `SetFlyHeight(5f)` chuyển vào `Dragon.Init`.

**Bước 3: để `CreateEnemy` thành `abstract`**, chuyển phần chọn loại xuống `ClassicWaveSpawner`.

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

<details>
<summary>Vì sao cần interface và class con?</summary>

- **Interface sản phẩm:** gọi `enemy.Init(...)` cho mọi loại, không cần `if (e is Dragon d)`.
- **Class con:** "chọn loại" **thay đổi theo chế độ chơi**, "spawn theo wave" thì **ổn định**. Mỗi bên giữ một phần (*Encapsulate what varies*).

</details>

**Bước 4: thử mở rộng.** Thêm Christmas: **một file mới**, khung và Classic không đổi.

### 7. Examples: ví dụ minh họa

#### Ví dụ cơ bản: vũ khí tự tạo đạn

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

#### Ví dụ thực tế 1: popup theo nền tảng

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

#### Ví dụ thực tế 2: Simple Factory với dictionary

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

**Không phải** Factory Method theo GoF, nhưng gom được việc tạo về một chỗ và để dữ liệu quyết định loại. Đây là dạng factory hay dùng **nhất** trong Unity.

#### Có sẵn trong .NET / Unity

- `IEnumerable<T>.GetEnumerator()`: mỗi collection tự quyết enumerator của mình (ví dụ kinh điển)
- `ScriptableObject.CreateInstance<T>()`, `Object.Instantiate()`: API tạo object

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| Nơi dùng không phụ thuộc class cụ thể (DIP) | Thêm class con chỉ để đổi sản phẩm, cây kế thừa phình |
| Thêm họ sản phẩm bằng class con mới (OCP) | Dùng **kế thừa**, không đổi được lúc runtime |
| Gom khởi tạo về một chỗ | Unity không serialize interface, phải cast hoặc base class |
| Tách "tạo cái gì" khỏi "dùng làm gì" (SRP) | Thừa khi chỉ có 1–2 loại |
| Điểm mở rộng cho framework | Phải đọc cả class cha lẫn class con |

### 9. Common Mistakes: lỗi thường gặp

<details>
<summary>1. Gọi mọi thứ có chữ <code>Create</code> là Factory Method</summary>

Một class `EnemyFactory` với `switch` là **Simple Factory**. Không sai, nhưng hãy gọi đúng tên để team hiểu cùng một thứ.

</details>

<details>
<summary>2. Factory Method trả về class cụ thể thay vì interface</summary>

```csharp
protected abstract Goblin CreateEnemy();   // ❌ class con chỉ trả được Goblin hoặc con của Goblin
```

✅ Trả về interface hoặc base class: `IEnemy`, `EnemyBase`.

</details>

<details>
<summary>3. "Parallel hierarchy explosion": mỗi product một creator</summary>

`GoblinSpawner`, `OrcSpawner`, `DragonSpawner`… mỗi cái chỉ override `CreateEnemy` để trả đúng một loại. Bạn vừa tạo ra một cây class song song chỉ để giữ một prefab. ✅ **Truyền prefab hoặc SO** vào một spawner duy nhất (composition).

</details>

<details>
<summary>4. Creator vẫn kiểm tra kiểu sản phẩm sau khi tạo</summary>

```csharp
var e = CreateEnemy(wave);
if (e is Dragon d) d.SetFlyHeight(5);   // ❌ khung lại biết Dragon
```

✅ Logic riêng của loại nào thì đặt trong chính loại đó (`Dragon.Init`), hoặc trong `CreateEnemy` của creator tương ứng.

</details>

<details>
<summary>5. Gọi factory method trong constructor hoặc <code>Awake</code> của class cha</summary>

trong khi class con chưa sẵn sàng (VD: field `[SerializeField]` của class con chưa được gán, hoặc trong C# thuần, gọi virtual trong constructor khi field của class con chưa khởi tạo). ✅ Gọi factory method từ các method nghiệp vụ, sau khi khởi tạo xong.

</details>

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Thể hiện ở Factory Method |
|---|---|
| **Dependency Inversion** | Creator phụ thuộc `IEnemy`, không phụ thuộc `Goblin` |
| **Open/Closed** | Họ mới là class con mới |
| **Single Responsibility** | Tách khởi tạo khỏi nghiệp vụ |
| **Encapsulate what varies** | Loại sản phẩm ở class con, khung ở class cha |
| **Hollywood Principle** | Class cha gọi class con, giống Template Method |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

<details>
<summary>a) Factory Method có tham số</summary>

`CreateEnemy(EnemyType type)`: một factory method tạo nhiều loại dựa vào tham số. Nhiều khi đây là sự kết hợp của Factory Method và Simple Factory.

</details>

<details>
<summary>b) Factory Method có cài đặt mặc định (<code>virtual</code> thay vì <code>abstract</code>)</summary>

Class cha trả về sản phẩm mặc định. Class con chỉ override khi cần khác.

</details>

<details>
<summary>c) Composition thay cho kế thừa (cách "Unity-friendly")</summary>

Thay vì class con override, **truyền vào** một thứ biết tạo:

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

</details>

<details>
<summary>d) Factory delegate <code>Func&lt;T&gt;</code></summary>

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

</details>

<details>
<summary>e) Static factory method / named constructor</summary>

`Color.FromHex("#ff0")`, `Quaternion.Euler(...)`, `Vector3.Lerp`… Các method static có tên thay cho constructor. Tên nói rõ ý nghĩa và có thể trả về instance cache. Đây là một khái niệm khác với GoF Factory Method.

</details>

### 12. Related Patterns: phân biệt theo Intent

#### Factory Method vs Abstract Factory

| | Factory Method | Abstract Factory |
|---|---|---|
| **Intent** | **Class con** quyết định tạo **một** sản phẩm | Tạo **một họ** sản phẩm **đúng bộ** |
| **Cơ chế** | **Kế thừa** | **Composition**: client giữ object factory |
| **Nghiệp vụ khác?** | **Có**, tạo chỉ là một bước | **Không**, chỉ chuyên tạo |
| **Ví dụ** | `WaveSpawner.CreateEnemy()` | `IThemeFactory` tạo Button + Panel + Font |

Các method trong Abstract Factory **thường được cài đặt bằng** Factory Method.

#### Các pattern khác

| Pattern | Khác Factory Method ở đâu |
|---|---|
| **Simple Factory** | Một chỗ có `switch`/dictionary, thêm loại thì **sửa chỗ đó**. Factory Method thì **thêm class con** |
| **Template Method** | Tổng quát hơn: bước được override là việc bất kỳ, không chỉ tạo object |
| **Prototype** | Tạo bằng **clone một mẫu**. Factory method thường dùng `Instantiate(prefab)` bên trong |
| **Builder** | Tạo **qua nhiều bước**, quyết định **cấu hình**. Factory Method tạo một bước, quyết định **loại** |

### 13. Pattern Combination: kết hợp với pattern khác

| Kết hợp | Để làm gì |
|---|---|
| **+ Object Pool** | `CreateEnemy` lấy từ pool, khung không hề biết |
| **+ Prototype** | Clone prefab rồi cấu hình |
| **+ Strategy** | Tạo strategy phù hợp, gom `switch` về một chỗ |
| **+ Template Method** | Creator là template có nhiều bước, trong đó có bước tạo |
| **→ Abstract Factory** | Khi cần *nhiều* loại sản phẩm đi đúng bộ |

```mermaid
flowchart LR
    W["WaveSpawner<br/>(Template: SpawnWave)"] -->|"CreateEnemy()<br/>Factory Method"| HW[HalloweenWaveSpawner]
    HW -->|Get| P[(Pool)]
    P -->|trống| PR["Instantiate(prefab)<br/>Prototype"]
```

---

## Bài tập thực hành

**Bài 1: tự triển khai.** `LootDropper` (abstract) có `DropLoot(Vector3 pos)`: chọn số lượng, tung item theo vòng tròn, thêm lực. Factory method là `CreateLoot()`. Viết `ForestLootDropper` (nấm, gỗ, thảo dược) và `DungeonLootDropper` (vàng, đá quý, chìa khóa).

<details>
<summary>Xem gợi ý</summary>

- Sản phẩm `ILoot { void Pop(Vector3 pos, Vector3 force); }`.
- Viết lại bằng cách 11c (SO provider). Đổi bảng loot lúc runtime (event x2 drop) thì cách nào dễ hơn?

</details>

**Bài 2: refactor.** `UIManager.ShowPopup(string type)` có `switch` tạo `reward`, `error`, `shop`, rồi setup chung (animation, chặn input, nút đóng). Chọn Factory Method, Simple Factory hay SO catalog? Vì sao?

<details>
<summary>Xem gợi ý</summary>

Một khung ShowPopup và nhiều loại popup: **Simple Factory / catalog** cộng base class `PopupBase` (Init, Open, Close) thường là đủ. Factory Method chỉ đáng khi có *nhiều khung*, như `MobileUIManager` và `DesktopUIManager`.

</details>

**Bài 3: mở rộng.** Thêm `EndlessWaveSpawner` chọn theo trọng số (Goblin 60%, Orc 30%, Dragon 10%, đổi dần theo wave). Có phải sửa `WaveSpawner` không?

**Bài 4: giải cách khác.** Làm bài 1 bằng **Simple Factory** (`LootFactory.Create(biome)`), rồi thêm biome thứ 3. So số file phải sửa và rủi ro đụng code cũ.

**Bài 5: dự án của bạn.** Tìm các `Instantiate(` nằm trong `if/switch`. Đoạn setup sau đó có bị lặp không? Gom vào factory có sạch hơn không?

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | `new`/`Instantiate` kèm `if` chọn loại làm nghiệp vụ phụ thuộc mọi class cụ thể, khó dùng lại khung |
| **What** | Method tạo object trong creator, class con override để quyết định loại |
| **How** | Creator chứa nghiệp vụ và gọi `CreateProduct()`. Sản phẩm chung một interface |
| **When** | Một khung dùng cho nhiều họ sản phẩm, hoặc làm framework. Không dùng khi chỉ 1–2 loại |
| **Trade-off** | Được: tách rời, mở rộng dễ, gom khởi tạo. Mất: thêm class con, kém linh hoạt hơn composition |
