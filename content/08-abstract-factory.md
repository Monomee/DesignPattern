---
title: Abstract Factory
slug: abstract-factory
kind: pattern
order: 8
stage: Chặng 3 — Tạo và bọc object
category: Creational
difficulty: 3
frequency: Trung bình
hook: Tạo cả bộ object cùng họ
tagline: Cung cấp interface để tạo các họ object liên quan nhau mà không cần chỉ rõ class cụ thể, đảm bảo chúng luôn đi đúng bộ.
unity: Theme/biome (enemy + chướng ngại + tile cùng phong cách), dịch vụ theo nền tảng (Steam/Mobile/Console)
---

# Abstract Factory Pattern

<div class="key-box">

**Một nhà máy, một bộ sưu tập.** Chọn nhà máy Halloween thì enemy, chướng ngại, nền đất đều theo phong cách Halloween, không bao giờ lẫn cây thông Noel.

**Ví dụ đời thường:** mua nội thất theo **bộ**. Chọn Scandinavian thì ghế, bàn, tủ đều Scandinavian.

</div>

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

Endless runner có các **biome** Rừng, Sa mạc, Băng. Mỗi đoạn đường gồm tile nền, chướng ngại, enemy, vật phẩm, tất cả phải **cùng biome**.

```csharp
public class ChunkGenerator : MonoBehaviour
{
    public Biome currentBiome;
    public GameObject forestTile, desertTile, iceTile;
    public GameObject forestLog, desertCactus, iceSpike;
    public GameObject forestWolf, desertScorpion, icePenguin;
    public GameObject forestBerry, desertWater, iceFish;

    void GenerateChunk(Vector3 pos)
    {
        switch (currentBiome)
        {
            case Biome.Forest: Instantiate(forestTile, pos, Quaternion.identity); break;
            case Biome.Desert: Instantiate(desertTile, pos, Quaternion.identity); break;
            case Biome.Ice:    Instantiate(iceTile, pos, Quaternion.identity); break;
        }
        for (int i = 0; i < 3; i++)
        {
            switch (currentBiome)
            {
                case Biome.Forest: Instantiate(forestLog, RandomLane(pos), Quaternion.identity); break;
                case Biome.Desert: Instantiate(desertCactus, RandomLane(pos), Quaternion.identity); break;
                case Biome.Ice:    Instantiate(iceSpike, RandomLane(pos), Quaternion.identity); break;
            }
        }
        // ...thêm 2 cái switch y hệt cho enemy và vật phẩm
    }
}
```

Rồi thêm **Núi lửa**, **Đầm lầy**, biome **Tết**…

**Gãy ở đâu?**

| Vấn đề | Hậu quả |
|---|---|
| **N `switch` cùng theo biome** | Thêm biome là sửa 4 chỗ. Quên một chỗ: **Núi lửa có chim cánh cụt** |
| **Không gì đảm bảo đúng bộ** | Tile Rừng đi với chướng ngại Sa mạc chỉ vì một dòng sai |
| **Client biết mọi prefab** | 5 biome × 4 loại = 20 field trong Inspector |
| **Khó test** | Test sinh map cần đủ asset của mọi biome |

> [!NOTE]
> Mùi code: **nhiều `switch` theo cùng một biến "họ"**, mỗi cái tạo một loại object, và các object đó **phải khớp nhau**.

### 2. Solution & Intent: ý tưởng giải quyết

Nhìn bài toán như **bảng 2 chiều**: hàng là *họ*, cột là *loại sản phẩm*.

| | Tile | Obstacle | Enemy | Pickup |
|---|---|---|---|---|
| **Forest** | ForestTile | Log | Wolf | Berry |
| **Desert** | DesertTile | Cactus | Scorpion | Water |
| **Ice** | IceTile | Spike | Penguin | Fish |

1. Mỗi **cột** là một **interface sản phẩm** (hoặc base class).
2. **Abstract Factory** có **một method tạo cho mỗi cột**.
3. Mỗi **hàng** là một **Concrete Factory**.
4. Client giữ **một** factory. Đổi biome là **đổi factory**, mọi thứ tự động đúng bộ.

```mermaid
flowchart LR
    G[ChunkGenerator] -- "chỉ biết" --> F{{IBiomeFactory}}
    F -.-> FF[ForestFactory]
    F -.-> DF[DesertFactory]
    F -.-> IF[IceFactory]
    FF --> a1[Tile rừng] & a2[Khúc gỗ] & a3[Sói] & a4[Quả mọng]
    DF --> b1[Tile cát] & b2[Xương rồng] & b3[Bọ cạp] & b4[Nước]
```

**Bản chất:** quyết định **"thuộc họ nào"** chỉ nằm ở **một chỗ**: lúc chọn factory.

### 3. Applicability: khi nào nên và không nên dùng

<div class="cols">
<div>

**✅ Nên dùng**

- Nhiều loại sản phẩm phải **đi theo bộ**: theme, biome, nền tảng
- Muốn **đổi cả bộ một lúc**
- Client không được phụ thuộc class cụ thể
- Dịch vụ theo nền tảng: achievement Steam đi với cloud save Steam

</div>
<div>

**❌ Không nên**

- Chỉ **một loại sản phẩm** thay đổi: Factory Method hoặc Strategy là đủ
- Các họ **không ràng buộc nhau**: dùng catalog độc lập
- **Loại sản phẩm hay thêm**: mỗi cột mới phải sửa interface và mọi factory

</div>
</div>

> [!TIP]
> Biome chỉ khác nhau vài prefab? Một **ScriptableObject `BiomeData`** là đủ, và đó **chính là Abstract Factory dạng dữ liệu** (mục 11b). Chỉ cần class riêng khi **logic tạo** khác nhau.

---

## Giai đoạn 2 — How

### 4. Structure: cấu trúc tổng quát

```mermaid
classDiagram
    class IAbstractFactory {
        <<interface>>
        +CreateProductA() IProductA
        +CreateProductB() IProductB
    }
    class ConcreteFactory1 {
        +CreateProductA() IProductA
        +CreateProductB() IProductB
    }
    class ConcreteFactory2 {
        +CreateProductA() IProductA
        +CreateProductB() IProductB
    }
    class IProductA { <<interface>> }
    class IProductB { <<interface>> }
    class ProductA1
    class ProductA2
    class ProductB1
    class ProductB2
    class Client {
        -IAbstractFactory factory
    }
    IAbstractFactory <|.. ConcreteFactory1
    IAbstractFactory <|.. ConcreteFactory2
    IProductA <|.. ProductA1
    IProductA <|.. ProductA2
    IProductB <|.. ProductB1
    IProductB <|.. ProductB2
    ConcreteFactory1 ..> ProductA1
    ConcreteFactory1 ..> ProductB1
    ConcreteFactory2 ..> ProductA2
    ConcreteFactory2 ..> ProductB2
    Client --> IAbstractFactory
```

| Vai trò | Trách nhiệm | Trong ví dụ |
|---|---|---|
| **Abstract Factory** | Một method tạo cho **mỗi loại** | `BiomeFactory` |
| **Concrete Factory** | Tạo sản phẩm **của một họ** | `ForestFactory`, `DesertFactory` |
| **Abstract Product** | Kiểu chung của từng loại | `Obstacle`, `Critter`, `Pickup` |
| **Concrete Product** | Sản phẩm thuộc một họ | Khúc gỗ, xương rồng, sói |
| **Client** | Chỉ dùng kiểu trừu tượng, nhận factory từ ngoài | `ChunkGenerator` |

### 5. Implementation: triển khai trong Unity

#### ScriptableObject làm Concrete Factory (khuyên dùng)

```csharp
// ===== Abstract Products (dùng base MonoBehaviour cho dễ serialize) =====
public abstract class Obstacle : MonoBehaviour { public abstract void OnPlayerHit(Runner r); }
public abstract class Pickup   : MonoBehaviour { public abstract void Collect(Runner r); }
public abstract class Critter  : MonoBehaviour { public abstract void Activate(Transform player); }

// ===== Abstract Factory =====
public abstract class BiomeFactory : ScriptableObject
{
    public abstract GameObject CreateGroundTile(Vector3 pos, Transform parent);
    public abstract Obstacle   CreateObstacle(Vector3 pos, Transform parent);
    public abstract Critter    CreateCritter(Vector3 pos, Transform parent);
    public abstract Pickup     CreatePickup(Vector3 pos, Transform parent);
    public abstract Color      FogColor { get; }   // factory cũng có thể cung cấp "sản phẩm" không phải object
}
```

```csharp
// ===== Concrete Factory: Forest (chỉ khác prefab → logic đơn giản) =====
[CreateAssetMenu(menuName = "Biomes/Forest Factory")]
public class ForestFactory : BiomeFactory
{
    [SerializeField] private GameObject tile;
    [SerializeField] private Obstacle[] logs;
    [SerializeField] private Critter wolf;
    [SerializeField] private Pickup berry;
    [SerializeField] private Color fog = new(0.6f, 0.8f, 0.6f);

    public override Color FogColor => fog;
    public override GameObject CreateGroundTile(Vector3 p, Transform parent) => Instantiate(tile, p, Quaternion.identity, parent);
    public override Obstacle CreateObstacle(Vector3 p, Transform parent) => Instantiate(logs[Random.Range(0, logs.Length)], p, Quaternion.identity, parent);
    public override Critter  CreateCritter(Vector3 p, Transform parent)  => Instantiate(wolf, p, Quaternion.identity, parent);
    public override Pickup   CreatePickup(Vector3 p, Transform parent)   => Instantiate(berry, p, Quaternion.identity, parent);
}

// ===== Concrete Factory: Desert (logic tạo khác: xương rồng mọc theo cụm, bọ cạp chui từ cát lên) =====
[CreateAssetMenu(menuName = "Biomes/Desert Factory")]
public class DesertFactory : BiomeFactory
{
    [SerializeField] private GameObject tile;
    [SerializeField] private Obstacle cactus;
    [SerializeField] private Critter scorpion;
    [SerializeField] private Pickup water;
    [SerializeField] private Color fog = new(0.95f, 0.85f, 0.6f);

    public override Color FogColor => fog;
    public override GameObject CreateGroundTile(Vector3 p, Transform parent) => Instantiate(tile, p, Quaternion.identity, parent);

    public override Obstacle CreateObstacle(Vector3 p, Transform parent)
    {
        var main = Instantiate(cactus, p, Quaternion.identity, parent);
        if (Random.value < 0.4f)                                   // logic riêng của biome sa mạc
            Instantiate(cactus, p + Vector3.forward * 1.2f, Quaternion.identity, parent);
        return main;
    }

    public override Critter CreateCritter(Vector3 p, Transform parent)
        => Instantiate(scorpion, p + Vector3.down * 1f, Quaternion.identity, parent);   // bắt đầu dưới cát

    public override Pickup CreatePickup(Vector3 p, Transform parent) => Instantiate(water, p, Quaternion.identity, parent);
}
```

```csharp
// ===== Client: không biết Forest hay Desert =====
public class ChunkGenerator : MonoBehaviour
{
    [SerializeField] private BiomeFactory biome;     // kéo asset Forest/Desert/Ice vào
    [SerializeField] private float chunkLength = 30f;
    private readonly float[] _lanes = { -2f, 0f, 2f };

    public void SetBiome(BiomeFactory next)
    {
        biome = next;
        RenderSettings.fogColor = biome.FogColor;
    }

    public void GenerateChunk(Vector3 origin, Transform parent)
    {
        biome.CreateGroundTile(origin, parent);
        for (int i = 0; i < 3; i++)
            biome.CreateObstacle(RandomLanePos(origin), parent);
        if (Random.value < 0.5f) biome.CreateCritter(RandomLanePos(origin), parent);
        for (int i = 0; i < 5; i++)
            biome.CreatePickup(RandomLanePos(origin), parent);
    }

    private Vector3 RandomLanePos(Vector3 o)
        => o + new Vector3(_lanes[Random.Range(0, _lanes.Length)], 0f, Random.Range(0f, chunkLength));
}
```

Thêm Núi lửa: viết `VolcanoFactory` (hoặc factory dạng dữ liệu, mục 11b), tạo asset, kéo vào. `ChunkGenerator` **không đổi dòng nào**.

#### Ví dụ 2: dịch vụ theo nền tảng (C# thuần)

```csharp
public interface IAchievements { void Unlock(string id); }
public interface ILeaderboard  { void Submit(string board, long score); }
public interface ICloudSave    { System.Threading.Tasks.Task SaveAsync(string key, byte[] data); }

public interface IPlatformServices
{
    IAchievements CreateAchievements();
    ILeaderboard  CreateLeaderboard();
    ICloudSave    CreateCloudSave();
}

// Mỗi concrete factory trả về bộ dịch vụ CỦA MỘT nền tảng (các class Steam*, Mobile*, Local* bọc SDK tương ứng)
public class SteamServices : IPlatformServices
{
    public IAchievements CreateAchievements() => new SteamAchievements();
    public ILeaderboard  CreateLeaderboard()  => new SteamLeaderboard();
    public ICloudSave    CreateCloudSave()    => new SteamCloudSave();
}

public class MobileServices : IPlatformServices    // Game Center (iOS) / Google Play Games (Android)
{
    public IAchievements CreateAchievements() => new MobileAchievements();
    public ILeaderboard  CreateLeaderboard()  => new MobileLeaderboard();
    public ICloudSave    CreateCloudSave()    => new MobileCloudSave();
}

public class OfflineServices : IPlatformServices   // lưu local, dùng khi dev và test
{
    public IAchievements CreateAchievements() => new LocalAchievements();
    public ILeaderboard  CreateLeaderboard()  => new LocalLeaderboard();
    public ICloudSave    CreateCloudSave()    => new LocalFileSave();
}

public static class PlatformBootstrap
{
    public static IPlatformServices Create()
    {
#if UNITY_STANDALONE && STEAM
        return new SteamServices();
#elif UNITY_IOS || UNITY_ANDROID
        return new MobileServices();
#else
        return new OfflineServices();
#endif
    }
}
```

Đây là chỗ **duy nhất** có `#if` theo nền tảng. Nơi khác chỉ biết `IAchievements`, `ILeaderboard`…

### 6. Refactoring: từ N cái `switch` sang Abstract Factory

**Bước 0: nhận diện.** 4 `switch (currentBiome)`, **cùng biến điều khiển**, kết quả **phải khớp nhau**.

**Bước 1: vẽ bảng họ × loại.** Số cột là số method, số hàng là số concrete factory.

**Bước 2: định nghĩa kiểu chung cho từng cột.** Client chỉ dùng những gì có trong đó.

**Bước 3: viết factory cho một biome trước** (Forest), các biome khác tạm giữ `switch`. Chạy thử.

**Bước 4: chuyển dần phần còn lại**, rồi xóa `switch` và 12 field prefab.

<div class="ba">
<div class="before">
<div class="ba-title">❌ Before</div>

- 4 `switch` theo `currentBiome`
- 12 (rồi 20, 30…) field prefab trong một class
- Thêm biome: sửa 4 chỗ, dễ quên
- Có thể vô tình tạo object lệch họ

</div>
<div class="after">
<div class="ba-title">✅ After</div>

- 0 `switch`; một field `BiomeFactory biome`
- Mỗi biome là một asset chứa đúng prefab của nó
- Thêm biome: tạo asset/class mới, không sửa client
- Không thể tạo lệch họ: một factory chỉ biết một họ

</div>
</div>

<details>
<summary>Vì sao cần interface cho cả factory lẫn sản phẩm?</summary>

- **Factory:** để client đổi họ mà không đổi code.
- **Sản phẩm:** để client dùng `Obstacle` mà không biết đó là khúc gỗ hay xương rồng.

Thiếu một trong hai thì `switch` sẽ quay lại ở đâu đó.

</details>

**Bước 5: thử thêm Núi lửa.** Số file cũ phải sửa: 0.

> [!WARNING]
> **Thử chiều ngược lại:** thêm **thời tiết** (`CreateWeatherEffect()`) thì phải sửa `BiomeFactory` và **mọi** concrete factory. Pattern này **dễ thêm họ (hàng)**, nhưng **khó thêm loại (cột)**.

### 7. Examples: ví dụ minh họa

#### Ví dụ cơ bản: UI theme

```csharp
public interface IUIThemeFactory
{
    Button CreateButton(Transform parent, string label);
    GameObject CreatePanel(Transform parent);
    TMPro.TMP_FontAsset Font { get; }
}
// DarkThemeFactory, LightThemeFactory, HalloweenThemeFactory: nút, panel và font luôn cùng một phong cách.
```

#### Ví dụ thực tế 1: độ khó là một họ

`EasyFactory`: enemy chậm, nhiều đồ hồi máu, ít bẫy. `HardFactory`: enemy có giáp, ít vật phẩm, bẫy khó hơn. Một lựa chọn, mọi thứ đổi **nhất quán**.

#### Ví dụ thực tế 2: factory giả cho test

```csharp
public class TestBiomeFactory : BiomeFactory
{
    public int ObstaclesCreated;
    public override Obstacle CreateObstacle(Vector3 p, Transform parent) { ObstaclesCreated++; return null; }
    // ... trả về null hoặc object rỗng, không cần asset thật
    public override GameObject CreateGroundTile(Vector3 p, Transform parent) => null;
    public override Critter CreateCritter(Vector3 p, Transform parent) => null;
    public override Pickup CreatePickup(Vector3 p, Transform parent) => null;
    public override Color FogColor => Color.gray;
}
// Test: generator.GenerateChunk(...) → Assert.AreEqual(3, factory.ObstaclesCreated);
```

Test được logic sinh map **mà không cần asset nào**.

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **Luôn đúng bộ**, không trộn họ được | **Thêm loại sản phẩm rất tốn**: sửa mọi factory |
| **Đổi cả họ bằng một dòng** | Nhiều class: n họ × m loại sản phẩm |
| Client độc lập với class cụ thể | Thừa nếu các họ chỉ khác prefab |
| Thêm họ không sửa client (OCP) | Interface dễ phình nếu nhét mọi thứ |
| Dễ test bằng factory giả | Thêm một tầng gián tiếp |
| Gom mọi `#if PLATFORM` về một chỗ | |

### 9. Common Mistakes: lỗi thường gặp

<details>
<summary>1. Dùng Abstract Factory khi các họ chỉ khác prefab</summary>

Viết 5 class `ForestFactory`, `DesertFactory`… với code **giống hệt nhau**, chỉ khác field. ✅ Một class `DataDrivenBiomeFactory` và 5 **asset** với prefab khác nhau.

</details>

<details>
<summary>2. Factory "biết quá nhiều", kiêm luôn việc đặt và sắp xếp object</summary>

`CreateObstacle` tự quyết định lane, khoảng cách, số lượng… Factory đang làm việc của generator. ✅ Factory **tạo**, client **sắp xếp**. (Logic riêng về *cách một sản phẩm xuất hiện*, như bọ cạp chui từ cát, thì ổn.)

</details>

<details>
<summary>3. Client vẫn kiểm tra kiểu sản phẩm</summary>

`if (obstacle is Cactus)` là bạn đã thua. ✅ Mọi hành vi client cần phải nằm trong interface sản phẩm.

</details>

<details>
<summary>4. Interface factory "tạp hóa"</summary>

`IGameFactory` có 25 method tạo đủ thứ, từ enemy, UI, âm thanh tới VFX. ✅ Một factory cho **một họ có ràng buộc thật sự**. Các thứ không ràng buộc nhau thì tách factory.

</details>

<details>
<summary>5. Tạo factory ở khắp nơi</summary>

`new ForestFactory()` rải ở 6 file là quay về vấn đề cũ. ✅ Factory được **chọn ở một chỗ** (bootstrap, level loader, Inspector) và **truyền vào** client.

</details>

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Thể hiện ở Abstract Factory |
|---|---|
| **Dependency Inversion** | Client phụ thuộc `BiomeFactory`, `Obstacle` |
| **Open/Closed** | Mở cho họ mới (⚠️ nhưng *đóng kém* với loại sản phẩm mới) |
| **Single Responsibility** | Việc tạo của một họ nằm trong một class |
| **Interface Segregation** | Đừng nhồi sản phẩm không liên quan vào một factory |
| **Consistency by construction** | "Đúng bộ" do cấu trúc đảm bảo, không phải do lập trình viên cẩn thận |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

<details>
<summary>a) Concrete factory là Singleton / asset duy nhất</summary>

Mỗi họ chỉ cần một factory. Trong Unity, SO asset đã là "một instance" một cách tự nhiên.

</details>

<details>
<summary>b) Data-driven factory (Unity-style)</summary>

Một class factory, nhiều asset:

```csharp
[CreateAssetMenu(menuName = "Biomes/Data Biome")]
public class DataBiomeFactory : BiomeFactory
{
    [SerializeField] private GameObject tile; [SerializeField] private Obstacle[] obstacles;
    [SerializeField] private Critter[] critters; [SerializeField] private Pickup[] pickups; [SerializeField] private Color fog;
    public override Color FogColor => fog;
    public override GameObject CreateGroundTile(Vector3 p, Transform t) => Instantiate(tile, p, Quaternion.identity, t);
    public override Obstacle CreateObstacle(Vector3 p, Transform t) => Instantiate(obstacles[Random.Range(0, obstacles.Length)], p, Quaternion.identity, t);
    public override Critter CreateCritter(Vector3 p, Transform t) => Instantiate(critters[Random.Range(0, critters.Length)], p, Quaternion.identity, t);
    public override Pickup CreatePickup(Vector3 p, Transform t) => Instantiate(pickups[Random.Range(0, pickups.Length)], p, Quaternion.identity, t);
}
```

90% biome dùng cái này. Chỉ biome có logic đặc biệt (Desert) mới cần class riêng **kế thừa cùng base**. Client không phân biệt được.

</details>

<details>
<summary>c) Factory có tham số loại</summary>

(`Create(ProductKind kind)`). Thêm loại sản phẩm không cần sửa interface, nhưng mất type-safety (trả về `object` hoặc base chung, rồi phải cast).

</details>

<details>
<summary>d) Prototype-based Abstract Factory</summary>

Factory giữ một bộ **prototype** (prefab) và clone chúng. Trong Unity, đây chính là biến thể (b), vì `Instantiate` là clone.

</details>

<details>
<summary>e) Factory kết hợp pool</summary>

Mỗi `Create*` lấy từ pool riêng của loại đó, rất phù hợp với endless runner (tile được tái sử dụng liên tục).

</details>

### 12. Related Patterns: phân biệt theo Intent

#### Abstract Factory vs Factory Method

Tạo **một thứ** theo cách khác nhau là Factory Method. Tạo **nhiều thứ phải đi cùng nhau** là Abstract Factory.

| | Abstract Factory | Factory Method |
|---|---|---|
| **Cơ chế** | **Composition**: client *có* factory | **Kế thừa**: class con override |
| **Số method tạo** | Nhiều, mỗi loại một cái | Một |
| **Làm việc khác?** | Không, chỉ tạo | Có, tạo là một bước của nghiệp vụ |
| **Đổi lúc runtime** | ✅ Đổi object factory | ❌ |

#### Các pattern khác

| Pattern | Khác Abstract Factory ở đâu |
|---|---|
| **Builder** | Lắp **một sản phẩm phức tạp qua nhiều bước**, trả về ở cuối. Abstract Factory tạo nhiều loại, mỗi cái một bước |
| **Prototype** | Có thể dùng để cài đặt factory: giữ các mẫu rồi clone, khỏi cần class con mỗi họ |
| **Facade** | **Đơn giản hóa** việc dùng hệ thống con. Factory **che việc tạo** object của nó |
| **Bridge** | Tách abstraction khỏi implementation. Abstract Factory có thể **tạo** đúng implementation cho bridge |

### 13. Pattern Combination: kết hợp với pattern khác

| Kết hợp | Để làm gì |
|---|---|
| **+ Factory Method** | Mỗi `Create*` thường là một factory method |
| **+ Singleton** | Mỗi concrete factory chỉ cần một instance |
| **+ Prototype** | Clone prefab, cách tự nhiên trong Unity |
| **+ Object Pool** | Tái sử dụng tile và chướng ngại |
| **+ Strategy** | Qua biome mới thì đổi factory như đổi strategy |
| **+ Bridge / Adapter** | Factory theo nền tảng tạo adapter bọc SDK ([bài 10](adapter.html)) |

```mermaid
flowchart LR
    LL[LevelLoader] -->|chọn họ| F{{BiomeFactory}}
    F --> P1[(Pool Tile)] & P2[(Pool Obstacle)]
    P1 -->|trống| PR1["Instantiate(prefab)"]
    CG[ChunkGenerator] --> F
```

---

## Bài tập thực hành

**Bài 1: tự triển khai.** `ICharacterSkinFactory` với `CreateBody()`, `CreateWeapon()`, `CreateHat()`, `GetVoicePack()`. Hai skin **Ninja** và **Robot**, đổi được lúc runtime.

<details>
<summary>Xem gợi ý</summary>

- Sản phẩm là prefab gắn vào các "socket" (Transform con) của nhân vật.
- Thử cả class riêng cho mỗi skin lẫn `DataSkinFactory` (mục 11b). Có thật sự cần class riêng không?

</details>

**Bài 2: refactor.** `UIBuilder` có 3 `switch (platform)`: nút (PC nhỏ + phím tắt, Mobile to, Console có icon tay cầm), hint ("Press E" / "Tap" / "Press Ⓐ"), cursor (có / không / không). Dùng Abstract Factory.

<details>
<summary>Xem gợi ý</summary>

`IInputPresentationFactory { CreateButton(); CreateHint(string action); CreateCursor(); }`. Chọn factory **một lần** lúc khởi động, hay **mỗi khi đổi thiết bị** (PC cắm tay cầm)? Input System có `InputUser.onChange` và `PlayerInput.onControlsChanged`.

</details>

**Bài 3: mở rộng.** (a) Thêm biome **Đầm lầy**. (b) Thêm loại **Decoration** (cây, đá trang trí). Đếm số file phải sửa ở mỗi câu. Có khớp với mục 8 không?

**Bài 4: giải cách khác.** Dùng **ba Simple Factory độc lập** (`ObstacleFactory.Create(biome)`…). Thứ gì đảm bảo "đúng bộ"? Viết test cố tình tạo lệch họ.

**Bài 5: dự án của bạn.** Các `#if UNITY_ANDROID`, `#if UNITY_IOS`, `#if STEAM` có rải nhiều file không? Gom về một platform factory được không?

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Nhiều `switch` theo cùng một "họ" dễ quên, dễ lệch bộ, client biết quá nhiều class |
| **What** | Một interface tạo cả họ sản phẩm, mỗi concrete factory lo một họ |
| **How** | Mỗi loại một method `Create*`. Client giữ một factory, đổi họ là đổi factory |
| **When** | Sản phẩm phải đi theo bộ (theme, biome, nền tảng). Không dùng khi chỉ một loại thay đổi, hoặc hay thêm loại |
| **Trade-off** | Được: đúng bộ, đổi họ dễ, test dễ. Mất: thêm loại sản phẩm rất tốn, nhiều class |
