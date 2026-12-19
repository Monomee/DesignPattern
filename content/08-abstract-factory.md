---
title: Abstract Factory
slug: abstract-factory
kind: pattern
order: 8
stage: Chặng 3 — Tạo và bọc object
category: Creational
difficulty: 3
frequency: Trung bình
tagline: Cung cấp interface để tạo các họ object liên quan nhau mà không cần chỉ rõ class cụ thể, đảm bảo chúng luôn đi đúng bộ.
unity: Theme/biome (enemy + chướng ngại + tile cùng phong cách), dịch vụ theo nền tảng (Steam/Mobile/Console)
---

# Abstract Factory Pattern

> **Intent:** Cung cấp một **interface để tạo ra các họ (family) object liên quan hoặc phụ thuộc nhau**, mà **không cần chỉ rõ class cụ thể** của chúng.

<div class="key-box">

**Một câu để nhớ:** *"Một nhà máy, một bộ sưu tập." Chọn nhà máy Halloween thì mọi thứ tạo ra (enemy, chướng ngại, nền đất, nhạc) đều theo phong cách Halloween. Không bao giờ lẫn một cây thông Noel vào map Halloween.*

**Ẩn dụ đời thường:** Mua nội thất theo **bộ**. Chọn phong cách Scandinavian thì ghế, bàn, tủ đều Scandinavian. Cửa hàng (factory) đảm bảo bạn không mang về một cái ghế Baroque đặt cạnh cái bàn tối giản.

</div>

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

Game endless runner có nhiều **biome**: Rừng, Sa mạc, Băng tuyết. Mỗi đoạn đường được sinh ngẫu nhiên gồm: **tile nền**, **chướng ngại vật**, **enemy**, **vật phẩm**. Tất cả phải **cùng biome**.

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

Rồi designer muốn thêm biome **Núi lửa**, rồi **Đầm lầy**, rồi biome **sự kiện Tết**…

**Code thông thường gãy ở đâu?**

| Vấn đề | Hậu quả thực tế |
|---|---|
| **N `switch` cùng theo biome** | 4 loại object × mỗi lần thêm biome = sửa 4 chỗ. Quên một chỗ là **Núi lửa có chim cánh cụt** |
| **Không gì đảm bảo đúng bộ** | Hoàn toàn có thể tạo tile Rừng + chướng ngại Sa mạc do một dòng code sai |
| **`ChunkGenerator` biết 12 prefab (và tăng theo cấp số nhân)** | 5 biome × 4 loại = 20 field trong Inspector |
| **Không tách được khi test** | Muốn test sinh map thì phải có đủ asset của mọi biome |

> [!NOTE]
> Mùi code cần nhận ra: **nhiều `switch` cùng theo một biến "họ/phong cách/nền tảng"**, mỗi `switch` tạo một *loại* object khác nhau, và các object đó **phải khớp nhau**.

### 2. Solution & Intent: ý tưởng giải quyết

Nhìn bài toán như một **bảng 2 chiều**: hàng là *họ* (biome), cột là *loại sản phẩm*.

| | Tile | Obstacle | Enemy | Pickup |
|---|---|---|---|---|
| **Forest** | ForestTile | Log | Wolf | Berry |
| **Desert** | DesertTile | Cactus | Scorpion | Water |
| **Ice** | IceTile | Spike | Penguin | Fish |

1. Mỗi **cột** có một **interface sản phẩm**: `ITile`, `IObstacle`, `IEnemy`, `IPickup` (hoặc dùng chung base class).
2. Một **Abstract Factory** khai báo **một method tạo cho mỗi cột**: `CreateTile()`, `CreateObstacle()`, `CreateEnemy()`, `CreatePickup()`.
3. Mỗi **hàng** là một **Concrete Factory**: `ForestFactory`, `DesertFactory`, `IceFactory`.
4. `ChunkGenerator` chỉ giữ **một** `IBiomeFactory`. Đổi biome = **đổi factory**. Mọi thứ tạo ra **tự động đúng bộ**.

```mermaid
flowchart LR
    G[ChunkGenerator] -- "chỉ biết" --> F{{IBiomeFactory}}
    F -.-> FF[ForestFactory]
    F -.-> DF[DesertFactory]
    F -.-> IF[IceFactory]
    FF --> a1[Tile rừng] & a2[Khúc gỗ] & a3[Sói] & a4[Quả mọng]
    DF --> b1[Tile cát] & b2[Xương rồng] & b3[Bọ cạp] & b4[Nước]
```

**Bản chất:** gom toàn bộ quyết định **"thuộc họ nào"** về **một chỗ duy nhất**: việc chọn factory. Sau đó, không ai có thể vô tình trộn lẫn các họ.

### 3. Applicability: khi nào nên và không nên dùng

**✅ Nên dùng khi:**

- Có **nhiều loại sản phẩm** phải được **dùng cùng nhau theo bộ** (theme, biome, nền tảng, phong cách đồ họa).
- Muốn **đổi cả bộ một lúc** (đổi biome, đổi nền tảng) chỉ bằng cách đổi một object.
- Muốn code client **không phụ thuộc** vào bất kỳ class sản phẩm cụ thể nào.
- **Dịch vụ theo nền tảng**: Steam (achievement + leaderboard + cloud save của Steam), Mobile (Game Center/Google Play), Console. Trộn Steam achievement với Google cloud save là sai.

**❌ Không nên dùng khi:**

- Chỉ có **một loại sản phẩm** biến đổi theo họ. Factory Method hoặc Strategy là đủ.
- Các họ **không thật sự ràng buộc nhau** (tile và enemy có thể kết hợp tự do). Khi đó tách thành các factory hoặc catalog độc lập linh hoạt hơn.
- **Danh sách loại sản phẩm hay thay đổi.** Thêm một cột (VD: `CreateWeather()`) buộc **sửa interface và mọi concrete factory**. Đây là điểm yếu lớn nhất của pattern này.

> [!TIP]
> **"Chỉ có 2 biome thì có cần Abstract Factory không?"** Nếu mỗi biome chỉ khác nhau vài prefab, trong Unity cách đơn giản nhất là **một ScriptableObject `BiomeData` chứa các prefab của biome đó**, rồi đổi biome bằng cách đổi asset. Về bản chất, đó **chính là Abstract Factory dạng dữ liệu** (xem mục 11b). Bạn chỉ cần class factory riêng khi **logic tạo** khác nhau (Sa mạc có bão cát spawn theo nhóm, Băng có enemy trượt), chứ không chỉ khác prefab.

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
| **Abstract Factory** | Khai báo một method tạo cho **mỗi loại** sản phẩm | `IBiomeFactory` |
| **Concrete Factory** | Tạo các sản phẩm **của một họ** | `ForestFactory`, `DesertFactory` |
| **Abstract Product** | Interface cho từng loại sản phẩm | `IObstacle`, `IEnemy`… |
| **Concrete Product** | Sản phẩm cụ thể thuộc một họ | `Log`, `Cactus`, `Wolf`… |
| **Client** | Chỉ dùng các interface. Nhận factory từ bên ngoài | `ChunkGenerator` |

### 5. Implementation: triển khai trong Unity

#### Phiên bản dùng ScriptableObject làm Concrete Factory (khuyên dùng trong Unity)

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

Thêm biome Núi lửa: viết `VolcanoFactory` (hoặc dùng lại một factory dạng dữ liệu, mục 11b), tạo asset, kéo vào. `ChunkGenerator` **không đổi một dòng nào**, và **không thể** tạo ra Núi lửa lẫn chim cánh cụt.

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

Đây là chỗ **duy nhất** trong code có `#if` theo nền tảng. Mọi chỗ khác chỉ làm việc với `IAchievements`, `ILeaderboard`…

### 6. Refactoring: từ N cái `switch` sang Abstract Factory

**Bước 0: nhận diện.** Đếm các `switch (currentBiome)`: có 4 cái, mỗi cái tạo một loại object. Chúng **cùng một biến điều khiển** và **phải khớp nhau**. Đây là dấu hiệu rõ ràng.

**Bước 1: vẽ bảng họ × loại** (như ở mục 2). Bảng này cho bạn biết: số method của factory = số cột, số concrete factory = số hàng.

**Bước 2: định nghĩa interface sản phẩm cho từng cột** (hoặc base class). Client chỉ được dùng những gì nằm trong interface.

> **Vì sao cần interface cho cả factory lẫn sản phẩm?** Interface **factory** để client đổi họ mà không đổi code. Interface **sản phẩm** để client dùng `Obstacle` mà không biết nó là `Log` hay `Cactus`. Thiếu một trong hai thì `switch` sẽ quay lại ở đâu đó.

**Bước 3: tạo Abstract Factory với một method cho mỗi cột**, rồi viết concrete factory cho **một** biome trước (Forest). Cho `ChunkGenerator` dùng factory khi biome là Forest, các biome khác tạm giữ `switch`. Chạy thử.

**Bước 4: chuyển dần các biome còn lại**, rồi xóa sạch `switch` và 12 field prefab trong `ChunkGenerator`.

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

**Bước 5: kiểm tra.** Thêm biome **Núi lửa**. Đếm: có bao nhiêu file cũ bị sửa? Đáp án là 0.

> [!WARNING]
> **Kiểm tra chiều ngược lại:** designer yêu cầu thêm **thời tiết** cho mỗi biome (`CreateWeatherEffect()`). Bây giờ bạn phải sửa `BiomeFactory` và **mọi** concrete factory. Đây là trade-off cốt lõi: Abstract Factory **dễ thêm họ (hàng)**, nhưng **khó thêm loại sản phẩm (cột)**.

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

#### Ví dụ thực tế 1: độ khó dưới dạng họ đối tượng

`EasyFactory` tạo enemy chậm, nhiều vật phẩm hồi máu, ít bẫy. `HardFactory` tạo enemy có giáp, ít vật phẩm, bẫy tinh vi hơn. Mọi thứ được điều chỉnh **nhất quán** theo một lựa chọn.

#### Ví dụ thực tế 2: Mock factory cho test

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

Đây là lợi ích "ngầm" rất lớn: logic sinh map được **test mà không cần một asset nghệ thuật nào**.

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **Đảm bảo sản phẩm đúng bộ**: không thể trộn họ | **Thêm loại sản phẩm mới (cột) rất tốn**: sửa interface và mọi concrete factory |
| **Đổi cả họ bằng một dòng** (đổi factory) | **Nhiều interface và class** (với n họ và m loại sản phẩm là m interface, n factory, n×m sản phẩm) |
| **Client hoàn toàn độc lập** với class cụ thể | Có thể **over-engineering** nếu các họ chỉ khác nhau prefab (dùng data là đủ) |
| **Open/Closed theo chiều họ**: thêm họ không sửa client | Interface factory có thể phình to nếu cố nhét mọi thứ vào |
| Dễ test bằng factory giả | Thêm một tầng gián tiếp, đọc code khó hơn |
| Gom mọi `#if PLATFORM` về một chỗ | |

### 9. Common Mistakes: lỗi thường gặp

**❌ 1. Dùng Abstract Factory khi các họ chỉ khác prefab.** Viết 5 class `ForestFactory`, `DesertFactory`… với code **giống hệt nhau**, chỉ khác field. ✅ Một class `DataDrivenBiomeFactory` và 5 **asset** với prefab khác nhau.

**❌ 2. Factory "biết quá nhiều", kiêm luôn việc đặt và sắp xếp object.** `CreateObstacle` tự quyết định lane, khoảng cách, số lượng… Factory đang làm việc của generator. ✅ Factory **tạo**, client **sắp xếp**. (Logic riêng về *cách một sản phẩm xuất hiện*, như bọ cạp chui từ cát, thì ổn.)

**❌ 3. Client vẫn kiểm tra kiểu sản phẩm.** `if (obstacle is Cactus)` là bạn đã thua. ✅ Mọi hành vi client cần phải nằm trong interface sản phẩm.

**❌ 4. Interface factory "tạp hóa".** `IGameFactory` có 25 method tạo đủ thứ, từ enemy, UI, âm thanh tới VFX. ✅ Một factory cho **một họ có ràng buộc thật sự**. Các thứ không ràng buộc nhau thì tách factory.

**❌ 5. Tạo factory ở khắp nơi.** `new ForestFactory()` rải ở 6 file là quay về vấn đề cũ. ✅ Factory được **chọn ở một chỗ** (bootstrap, level loader, Inspector) và **truyền vào** client.

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Abstract Factory thể hiện nó thế nào |
|---|---|
| **Dependency Inversion (D)** | Client phụ thuộc `IBiomeFactory`, `Obstacle`, không phụ thuộc class cụ thể |
| **Open/Closed (O)** | Mở để thêm họ mới. (⚠️ Nhưng *đóng kém* với việc thêm loại sản phẩm) |
| **Single Responsibility (S)** | Việc tạo object của một họ được gom vào một class |
| **Interface Segregation (I)** | Cần cẩn thận: factory interface không nên nhồi những sản phẩm không liên quan |
| **Consistency by construction** | Ràng buộc "đúng bộ" được đảm bảo bằng cấu trúc, không phải bằng kỷ luật của lập trình viên |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

**a) Concrete factory là Singleton / asset duy nhất.** Mỗi họ chỉ cần một factory. Trong Unity, SO asset đã là "một instance" một cách tự nhiên.

**b) Data-driven factory (Unity-style).** Một class factory, nhiều asset:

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

**c) Factory có tham số loại** (`Create(ProductKind kind)`). Thêm loại sản phẩm không cần sửa interface, nhưng mất type-safety (trả về `object` hoặc base chung, rồi phải cast).

**d) Prototype-based Abstract Factory.** Factory giữ một bộ **prototype** (prefab) và clone chúng. Trong Unity, đây chính là biến thể (b), vì `Instantiate` là clone.

**e) Factory kết hợp pool.** Mỗi `Create*` lấy từ pool riêng của loại đó, rất phù hợp với endless runner (tile được tái sử dụng liên tục).

### 12. Related Patterns: phân biệt theo Intent

#### Abstract Factory vs Factory Method

| Tiêu chí | Abstract Factory | Factory Method |
|---|---|---|
| **Intent** | Tạo **họ** sản phẩm **đúng bộ** | Để class con quyết định tạo **một** sản phẩm |
| **Cơ chế** | **Object composition**: client *có* một factory | **Kế thừa**: creator *là* class cha, class con override |
| **Số method tạo** | Nhiều (một cho mỗi loại) | Một |
| **Factory có làm việc khác?** | Không, chỉ tạo | Có, factory method là một bước của nghiệp vụ |
| **Đổi lúc runtime** | ✅ Đổi object factory | ❌ (class được chọn lúc thiết kế) |

Câu hỏi để phân biệt: *"Tôi cần tạo **một thứ** theo cách khác nhau (Factory Method), hay **nhiều thứ phải đi cùng nhau** (Abstract Factory)?"*

#### Abstract Factory vs Builder

Abstract Factory tạo **nhiều sản phẩm khác loại, mỗi cái trong một bước**, và trả về **ngay**. Builder tạo **một sản phẩm phức tạp qua nhiều bước**, và trả về **ở cuối**. Ví dụ: factory cho bạn "một cái ghế + một cái bàn cùng bộ", còn builder lắp ráp "một cái ghế có đệm, có tay vịn, chân gỗ".

#### Abstract Factory vs Prototype

Có thể cài đặt Abstract Factory **bằng** Prototype: factory giữ các mẫu và clone chúng. Prototype tránh được việc phải có class con cho mỗi họ.

#### Abstract Factory vs Facade

Facade **đơn giản hóa** việc dùng một hệ thống con. Abstract Factory **che giấu việc tạo** các object của hệ thống con. Đôi khi dùng cùng nhau: Facade dùng factory bên trong để khởi tạo các thành phần theo nền tảng.

#### Abstract Factory vs Bridge

Bridge tách **abstraction** khỏi **implementation**. Abstract Factory có thể là thứ **tạo và cấu hình** đúng implementation cho bridge (VD: chọn bộ renderer theo nền tảng).

### 13. Pattern Combination: kết hợp với pattern khác

- **Abstract Factory + Factory Method:** mỗi method `Create*` của concrete factory thường là một factory method.
- **Abstract Factory + Singleton:** mỗi concrete factory chỉ cần một instance.
- **Abstract Factory + Prototype:** factory clone prefab (cách tự nhiên trong Unity).
- **Abstract Factory + Object Pool:** tạo nhanh, tái sử dụng tile và chướng ngại vật.
- **Abstract Factory + Strategy:** đổi factory lúc runtime (khi qua biome mới) giống như đổi một strategy tạo object.
- **Abstract Factory + Bridge / Adapter:** factory theo nền tảng tạo ra các adapter bọc SDK (bài 10).

```mermaid
flowchart LR
    LL[LevelLoader] -->|chọn họ| F{{BiomeFactory}}
    F --> P1[(Pool Tile)] & P2[(Pool Obstacle)]
    P1 -->|trống| PR1["Instantiate(prefab)"]
    CG[ChunkGenerator] --> F
```

---

## Bài tập thực hành

**Bài 1: tự triển khai.** Viết `ICharacterSkinFactory` với `CreateBody()`, `CreateWeapon()`, `CreateHat()`, `GetVoicePack()`. Hai skin: **Ninja** và **Robot**. Nhân vật đổi skin lúc runtime (xóa các phần cũ, tạo các phần mới từ factory mới). Không nhìn code mẫu.

<details>
<summary>Xem gợi ý</summary>

- Sản phẩm là các prefab gắn vào các "socket" (Transform con) của nhân vật.
- Thử vừa làm class riêng cho mỗi skin, vừa làm `DataSkinFactory` (mục 11b). Bạn có thật sự cần class riêng không?

</details>

**Bài 2: refactor.** Có `UIBuilder` với 3 `switch (platform)` để tạo nút (PC: nút nhỏ + phím tắt; Mobile: nút to; Console: nút có icon tay cầm), tạo hint ("Press E" / "Tap" / "Press Ⓐ"), và tạo cursor (có / không / không). Refactor bằng Abstract Factory.

<details>
<summary>Xem gợi ý</summary>

`IInputPresentationFactory { CreateButton(); CreateHint(string action); CreateCursor(); }`. Chọn factory **một lần** lúc khởi động, hoặc **mỗi khi thiết bị input thay đổi** (người chơi PC cắm tay cầm). Input System có `InputUser.onChange` và `PlayerInput.onControlsChanged`.

</details>

**Bài 3: kiểm tra khả năng mở rộng.** (a) Thêm biome **Đầm lầy**: đếm số file sửa và số file mới. (b) Thêm loại sản phẩm **Decoration** (cây, đá trang trí không va chạm): đếm số file sửa. Kết quả có khớp với trade-off ở mục 8 không?

**Bài 4: giải bằng pattern khác.** Giải bài toán biome bằng **ba Simple Factory độc lập** (`ObstacleFactory.Create(biome)`, `EnemyFactory.Create(biome)`…). Thứ gì đảm bảo chúng "đúng bộ"? Viết một test cố tình tạo lệch họ. Thiết kế nào ngăn được lỗi đó?

**Bài 5: tìm trong dự án của bạn.** Tìm các `#if UNITY_ANDROID`, `#if UNITY_IOS`, `#if STEAM` trong dự án. Chúng có rải ở nhiều file không? Có thể gom về một platform factory không?

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Vì nhiều `switch` cùng theo một "họ" để tạo các loại object phải khớp nhau dễ quên, dễ lệch bộ, và client biết quá nhiều class cụ thể |
| **What** | Một interface tạo cả họ sản phẩm. Mỗi concrete factory tạo một họ đúng bộ |
| **How** | Abstract Factory có một method `Create*` cho mỗi loại. Client giữ một factory. Đổi họ thì đổi factory |
| **When** | Nhiều loại sản phẩm phải đi theo bộ (theme, biome, nền tảng). **Không** dùng khi chỉ một loại biến đổi, hoặc danh sách loại hay thay đổi |
| **Trade-off** | Được: đúng bộ, đổi họ dễ, client tách rời, test dễ. Mất: thêm loại sản phẩm rất tốn, nhiều class |
