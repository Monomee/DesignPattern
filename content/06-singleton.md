---
title: Singleton
slug: singleton
kind: pattern
order: 6
stage: Chặng 2 — Xương sống của game
category: Creational
difficulty: 2
frequency: Rất cao (và hay bị lạm dụng nhất)
tagline: Đảm bảo một class chỉ có đúng một instance và cung cấp một điểm truy cập toàn cục tới nó.
unity: AudioManager, GameManager, SaveSystem. Cùng các lựa chọn thay thế: Service Locator, DI, ScriptableObject
---

# Singleton Pattern

> **Intent:** Đảm bảo một class **chỉ có duy nhất một instance**, và cung cấp **một điểm truy cập toàn cục** tới instance đó.

<div class="key-box">

**Một câu để nhớ:** *"Chỉ có một, và ai cũng gọi được." Nhưng đó là **hai** lời hứa khác nhau, và phần lớn rắc rối của Singleton đến từ lời hứa thứ hai.*

**Ẩn dụ đời thường:** Một quốc gia chỉ có một chính phủ chính thức, và ai cũng biết "chính phủ" là ai mà không cần ai giới thiệu. Nhưng nếu *mọi* công dân đều gọi điện trực tiếp cho thủ tướng mỗi khi có chuyện, hệ thống sẽ rối loạn.

</div>

> [!IMPORTANT]
> Bài này hơi khác các bài khác: mình sẽ dạy bạn **cách viết Singleton đúng trong Unity**, nhưng cũng dành nhiều thời gian nói về **cái giá của nó** và **các lựa chọn thay thế**. Singleton là pattern intern học nhanh nhất, dùng nhiều nhất, và gây nợ kỹ thuật nhiều nhất. Nó **không xấu**, nhưng thường được dùng **sai chỗ**.

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

Game cần một `AudioManager` để phát nhạc nền và hiệu ứng âm thanh. Rất nhiều nơi cần gọi nó: nút UI, đạn nổ, nhân vật nhảy, nhặt coin…

**Cách 1: kéo thả tham chiếu vào mọi nơi**

```csharp
public class Coin : MonoBehaviour
{
    [SerializeField] private AudioManager audioManager;   // kéo thả vào… 500 cái coin trong 30 level?
    void OnTriggerEnter2D(Collider2D c) => audioManager.Play("coin");
}
```

Coin được spawn lúc runtime thì không kéo thả được. Mỗi prefab cần một tham chiếu tới object trong scene, mà prefab **không thể tham chiếu tới object trong scene**.

**Cách 2: tìm kiếm mỗi lần cần**

```csharp
void OnTriggerEnter2D(Collider2D c) => FindObjectOfType<AudioManager>().Play("coin");
```

`FindObjectOfType` duyệt **toàn bộ** object trong scene, rất chậm nếu gọi thường xuyên. (Unity 2023+ có `FindAnyObjectByType`, nhanh hơn, nhưng vẫn không nên gọi mỗi frame.)

**Cách 3: mỗi nơi tự `new` / tự `AddComponent`**

```csharp
var audio = gameObject.AddComponent<AudioManager>();   // ❌ 500 AudioManager, 500 bản nhạc nền chồng lên nhau
```

**Vấn đề thật sự:**

| Yêu cầu | Vì sao các cách trên thất bại |
|---|---|
| **Chỉ có một** AudioManager (một nhạc nền, một mixer, một nơi giữ setting âm lượng) | Cách 3 tạo ra nhiều instance |
| **Ai cũng truy cập được**, kể cả object spawn lúc runtime | Cách 1 không làm được với prefab |
| **Truy cập nhanh** | Cách 2 chậm |
| **Sống qua việc đổi scene** (nhạc nền không bị ngắt) | Object trong scene bị hủy khi load scene mới |

### 2. Solution & Intent: ý tưởng giải quyết

1. Class tự giữ **một tham chiếu static** tới instance duy nhất của nó.
2. Cung cấp **một property static** (`Instance`) để mọi nơi truy cập.
3. **Ngăn tạo instance thứ hai**: trong C# thuần thì dùng constructor `private`; trong Unity thì tự hủy bản trùng.

```mermaid
flowchart LR
    A[Coin] --> I((AudioManager.Instance))
    B[Button] --> I
    C[Player] --> I
    D[Enemy] --> I
    I --- S[(static _instance<br/>duy nhất)]
    X[Bản thứ 2 trong scene khác] -. "Awake: phát hiện trùng → Destroy" .-> S
```

**Bản chất:** Singleton giải quyết **hai** việc cùng lúc:

1. **Kiểm soát số lượng instance** (chỉ một). Đây là mục đích gốc của GoF.
2. **Truy cập toàn cục**. Đây là thứ khiến mọi người *thích* nó, và cũng là thứ gây hại.

> [!WARNING]
> Đây chính là lý do Singleton bị phê bình là **vi phạm Single Responsibility**: một class vừa lo nghiệp vụ của nó (phát âm thanh) vừa lo quản lý vòng đời và số lượng của chính nó. Phần lớn người dùng Singleton thực ra chỉ cần lời hứa số 2 (truy cập dễ), nhưng lại nhận thêm mọi nhược điểm của **biến toàn cục**.

### 3. Applicability: khi nào nên và không nên dùng

**✅ Có thể dùng khi:**

- Thực sự **chỉ được phép có một** instance, và có hai cái sẽ gây **sai**: một kết nối tới phần cứng, một audio mixer, một bộ ghi log ra file, một `SaveSystem` ghi vào cùng file.
- Đó là **dịch vụ hạ tầng** dùng ở rất nhiều nơi, **không mang logic gameplay**, và **không phụ thuộc vào nhiều thứ khác**: audio, logging, analytics, scene loader.
- Dự án **nhỏ** (game jam, prototype, game hyper-casual vài màn chơi), nơi tốc độ làm quan trọng hơn kiến trúc lâu dài.

**❌ Không nên dùng khi:**

- Bạn chỉ dùng Singleton vì **lười truyền tham chiếu**. Đây là lý do phổ biến nhất, và là lý do tệ nhất.
- Đối tượng **có thể có nhiều hơn một** trong tương lai: `Player.Instance` → rồi game thêm co-op 2 người. `Camera.Instance` → rồi thêm split-screen.
- Đối tượng chứa **trạng thái gameplay** mà nhiều hệ thống đọc **và ghi**: `GameManager.Instance.score`, `.hp`, `.level`, `.isPaused`… dần dần thành một "God Object" toàn cục.
- Bạn cần **unit test** class dùng nó (Singleton rất khó thay bằng mock).

> [!TIP]
> **"Game nhỏ, chỉ có 1–2 manager thì dùng Singleton được không?"** **Được**, và mình cũng làm vậy trong game jam. Vấn đề không phải *có* Singleton, mà là *bao nhiêu* class phụ thuộc vào nó và nó *giữ gì*. Một `AudioManager.Instance.Play("sfx")` ở 50 chỗ thì ổn. Còn một `GameManager.Instance` chứa 40 field được 200 class đọc và ghi thì sẽ là cơn ác mộng khi dự án lớn lên.

---

## Giai đoạn 2 — How

### 4. Structure: cấu trúc tổng quát

```mermaid
classDiagram
    class Singleton {
        -static Singleton instance
        -Singleton()
        +static Instance Singleton
        +BusinessLogic()
    }
    class Client
    Client --> Singleton : Singleton.Instance.BusinessLogic()
    Singleton --> Singleton : giữ instance của chính nó
```

| Thành phần | Trách nhiệm |
|---|---|
| **Field `static instance`** | Giữ tham chiếu tới instance duy nhất |
| **Constructor `private`** (C# thuần) | Ngăn bên ngoài `new` |
| **Property `static Instance`** | Điểm truy cập toàn cục. Có thể tạo instance khi gọi lần đầu (lazy) |
| **Client** | Gọi `Singleton.Instance.X()` ở bất kỳ đâu |

### 5. Implementation: triển khai trong Unity

#### Phiên bản 1: Singleton cho class C# thuần (không phải MonoBehaviour)

```csharp
public sealed class SaveSystem
{
    // Lazy<T> đảm bảo khởi tạo một lần và thread-safe
    private static readonly System.Lazy<SaveSystem> _lazy = new(() => new SaveSystem());
    public static SaveSystem Instance => _lazy.Value;

    private SaveSystem() { }   // private: bên ngoài không new được

    public void Save(string key, string json) => System.IO.File.WriteAllText(PathFor(key), json);
    public string Load(string key) => System.IO.File.Exists(PathFor(key)) ? System.IO.File.ReadAllText(PathFor(key)) : null;
    private static string PathFor(string key) => System.IO.Path.Combine(UnityEngine.Application.persistentDataPath, key + ".json");
}
```

#### Phiên bản 2: MonoBehaviour Singleton (phổ biến nhất trong Unity)

MonoBehaviour **không thể** dùng `new` hay constructor private (Unity tự tạo nó). Vì vậy cách "ngăn bản thứ hai" là **phát hiện trùng trong `Awake` và tự hủy**.

```csharp
public class AudioManager : MonoBehaviour
{
    public static AudioManager Instance { get; private set; }

    [SerializeField] private AudioSource musicSource;
    [SerializeField] private AudioSource sfxSource;

    void Awake()
    {
        if (Instance != null && Instance != this)
        {
            Destroy(gameObject);           // đã có một bản (VD: quay lại scene Menu) → hủy bản mới
            return;
        }
        Instance = this;
        DontDestroyOnLoad(gameObject);     // sống qua việc đổi scene (chỉ áp dụng cho root GameObject)
    }

    void OnDestroy()
    {
        if (Instance == this) Instance = null;   // dọn tham chiếu static
    }

    public void PlaySfx(AudioClip clip) => sfxSource.PlayOneShot(clip);
    public void PlayMusic(AudioClip clip) { musicSource.clip = clip; musicSource.Play(); }
}
```

#### Phiên bản 3: base class generic dùng lại (cẩn thận khi dùng)

```csharp
public abstract class Singleton<T> : MonoBehaviour where T : MonoBehaviour
{
    public static T Instance { get; private set; }

    protected virtual void Awake()
    {
        if (Instance != null && Instance != this) { Destroy(gameObject); return; }
        Instance = this as T;
    }

    protected virtual void OnDestroy()
    {
        if (Instance == this) Instance = null;
    }
}

public abstract class PersistentSingleton<T> : Singleton<T> where T : MonoBehaviour
{
    protected override void Awake()
    {
        base.Awake();
        if (Instance == this) DontDestroyOnLoad(gameObject);
    }
}

public class SceneLoader : PersistentSingleton<SceneLoader> { /* ... */ }
```

> [!CAUTION]
> Nhiều template trên mạng có `Instance` **tự tạo GameObject** nếu chưa có (`new GameObject().AddComponent<T>()`). Cách này rất nguy hiểm: khi thoát game hoặc đổi scene, một script nào đó gọi `Instance` trong `OnDestroy`, và Unity tạo ra một "ma" GameObject mới, kèm cảnh báo *"Some objects were not cleaned up when closing the scene"*. Nếu dùng auto-create, hãy kèm cờ `_applicationIsQuitting` (set trong `OnApplicationQuit`) để không tạo mới khi đang thoát.

#### Vấn đề với Enter Play Mode Options (tắt Domain Reload)

Khi bật **Enter Play Mode Options** và tắt **Reload Domain** (để vào Play Mode nhanh hơn), **field static không được reset** giữa các lần Play. `Instance` của lần trước vẫn còn, và trỏ tới một object đã bị destroy.

```csharp
public class AudioManager : MonoBehaviour
{
    public static AudioManager Instance { get; private set; }

    [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.SubsystemRegistration)]
    private static void ResetStatics() => Instance = null;   // chạy trước khi load scene đầu tiên mỗi lần Play
    // ...
}
```

#### Thứ tự khởi tạo: ai `Awake` trước?

```csharp
public class Enemy : MonoBehaviour
{
    void Awake() { AudioManager.Instance.PlaySfx(spawnClip); }   // ❌ có thể null nếu AudioManager chưa Awake
}
```

Unity **không đảm bảo thứ tự `Awake`** giữa các object khác nhau (trừ khi dùng *Script Execution Order*). ✅ Quy tắc: **tự thiết lập bản thân trong `Awake`, truy cập object khác từ `Start`**. Hoặc dùng một **scene Bootstrap** khởi tạo mọi service trước khi load scene gameplay.

### 6. Refactoring: hai chiều Before & After

Bài này có **hai** câu chuyện refactoring: (A) từ "tìm kiếm khắp nơi" **sang** Singleton, và (B) từ Singleton bị lạm dụng **sang** thiết kế tốt hơn khi dự án lớn lên.

#### A. Từ `FindObjectOfType` sang Singleton

<div class="ba">
<div class="before">
<div class="ba-title">Before</div>

```csharp
// rải ở 50 chỗ, mỗi lần duyệt cả scene
FindObjectOfType<AudioManager>()
    .PlaySfx(coinClip);
// đổi scene → AudioManager bị hủy
// → nhạc nền ngắt, lần gọi sau null
```

</div>
<div class="after">
<div class="ba-title">After</div>

```csharp
// O(1), sống qua scene
AudioManager.Instance.PlaySfx(coinClip);
```

</div>
</div>

Đây là refactor đúng **cho dự án nhỏ**: nhanh, rõ, đủ dùng.

#### B. Từ "Singleton everywhere" sang phụ thuộc rõ ràng

Sau một năm, dự án có:

```csharp
public class Enemy : MonoBehaviour
{
    void Die()
    {
        GameManager.Instance.score += 100;
        GameManager.Instance.enemiesKilled++;
        UIManager.Instance.UpdateScore(GameManager.Instance.score);
        AudioManager.Instance.PlaySfx("death");
        QuestManager.Instance.OnEnemyKilled(type);
        AchievementManager.Instance.Check();
        SaveManager.Instance.MarkDirty();
        if (GameManager.Instance.enemiesKilled >= LevelManager.Instance.current.goal)
            GameManager.Instance.Win();
    }
}
```

**Các vấn đề lộ ra:**

| Vấn đề | Ví dụ |
|---|---|
| **Phụ thuộc ẩn** | Nhìn chữ ký class `Enemy` không thấy nó phụ thuộc vào 7 manager. Chỉ đọc hết code mới biết |
| **Không test được** | Muốn test `Enemy.Die()` phải dựng đủ 7 singleton |
| **Không dùng lại được** | Copy `Enemy` sang project khác thì kéo theo cả 7 manager |
| **Ai cũng sửa được state** | `score` bị cộng ở 12 chỗ. Bug "điểm bị cộng đôi" mất 2 ngày để tìm |
| **Thứ tự khởi tạo** | `QuestManager.Awake` gọi `SaveManager.Instance` lúc nó chưa load, gây null ngẫu nhiên tùy máy |

**Refactor theo từng bước:**

1. **Đổi gọi trực tiếp thành event** (bài Observer). `Enemy` chỉ phát `Died(this)`. Score, Quest, Achievement, Audio tự nghe. `Enemy` không còn biết đến bất kỳ manager nào.
2. **Truyền phụ thuộc thay vì gọi `Instance`.** Thứ mà `Enemy` thật sự cần (VD: `IScoreService`) được **truyền vào** qua Inspector, qua hàm `Init(...)`, hoặc qua DI container.
3. **Thu hẹp state toàn cục.** `GameManager` 40 field được tách thành `ScoreService`, `LevelProgress`, `PauseService`, mỗi cái chỉ có một việc.
4. **Giữ lại Singleton cho hạ tầng thuần** (Audio, Log) nếu muốn. Đó là chỗ nó ít gây hại nhất.

<div class="ba">
<div class="before">
<div class="ba-title">❌ Before: Enemy biết 7 manager</div>

```csharp
void Die()
{
    GameManager.Instance.score += 100;
    UIManager.Instance.UpdateScore(...);
    AudioManager.Instance.PlaySfx("death");
    QuestManager.Instance.OnEnemyKilled(type);
    // ... 4 dòng nữa
}
```

</div>
<div class="after">
<div class="ba-title">✅ After: Enemy chỉ công bố sự kiện</div>

```csharp
public static event Action<Enemy> AnyDied;
public event Action<Enemy> Died;

void Die()
{
    Died?.Invoke(this);
    AnyDied?.Invoke(this);
}
// ScoreService, Quest, Audio, Achievement
// tự đăng ký AnyDied.
```

</div>
</div>

### 7. Examples: ví dụ minh họa

#### Ví dụ cơ bản: Logger

```csharp
public sealed class GameLog
{
    public static GameLog Instance { get; } = new GameLog();   // khởi tạo sớm, đơn giản, thread-safe
    private GameLog() { }
    private readonly System.Text.StringBuilder _buffer = new();
    public void Info(string msg) { _buffer.AppendLine($"[{UnityEngine.Time.frameCount}] {msg}"); UnityEngine.Debug.Log(msg); }
}
```

#### Ví dụ thực tế 1: Bootstrap scene, khởi tạo service một cách có thứ tự

```csharp
// Scene "Bootstrap" (index 0 trong Build Settings) chỉ chứa object này
public class Bootstrapper : MonoBehaviour
{
    [SerializeField] private AudioManager audioPrefab;
    [SerializeField] private SaveSystemBehaviour savePrefab;

    IEnumerator Start()
    {
        // Thứ tự rõ ràng, không phụ thuộc may rủi của Awake
        var save = Instantiate(savePrefab);   DontDestroyOnLoad(save.gameObject);
        yield return save.LoadAsync();
        var audio = Instantiate(audioPrefab); DontDestroyOnLoad(audio.gameObject);
        audio.ApplyVolume(save.Data.volume);
        UnityEngine.SceneManagement.SceneManager.LoadScene("MainMenu");
    }
}
```

> [!TIP]
> Mẹo dành cho lúc dev: để nhấn Play từ bất kỳ scene nào mà vẫn có service, dùng `[RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.BeforeSceneLoad)]` để tự Instantiate prefab "Systems" từ `Resources` trước khi scene đầu tiên load.

#### Ví dụ thực tế 2: thay thế bằng ScriptableObject (không cần Instance static)

```csharp
[CreateAssetMenu(menuName = "Services/Audio Service")]
public class AudioServiceSO : ScriptableObject
{
    public event System.Action<AudioClip> SfxRequested;
    public void PlaySfx(AudioClip clip) => SfxRequested?.Invoke(clip);
}
// Mọi script cần âm thanh: [SerializeField] AudioServiceSO audio; → audio.PlaySfx(clip);
// Một AudioPlayer (MonoBehaviour) trong scene nghe SfxRequested và thật sự phát.
```

Vẫn là "một instance dùng chung" (một asset), nhưng **phụ thuộc hiện rõ trong Inspector** và **thay được** bằng asset khác khi test.

#### Singleton có sẵn trong Unity

- `Camera.main` (tìm camera có tag MainCamera; từ Unity 2020.2 đã được cache nên nhanh).
- `EventSystem.current`, `Application`, `Time`, `Physics`, `Input`: các API static mang tính toàn cục.

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **Đảm bảo chỉ một instance** | **Trạng thái toàn cục**: ai cũng đọc và ghi được, khó biết ai đã đổi gì |
| **Truy cập dễ** từ mọi nơi, kể cả prefab spawn lúc runtime | **Phụ thuộc ẩn**: nhìn API của class không thấy nó dùng singleton nào |
| Có thể **khởi tạo lười** (lazy): chỉ tạo khi cần | **Khó unit test**: không thay được bằng mock (trừ khi thêm interface + setter) |
| **Sống qua scene** với `DontDestroyOnLoad` | **Coupling chặt** với class cụ thể. Không đổi được implementation |
| Nhanh để viết, hợp với prototype | **Vi phạm SRP** (vừa nghiệp vụ vừa quản lý vòng đời) |
| | **Vấn đề thứ tự khởi tạo** và **Domain Reload** trong Unity |
| | Dễ phình thành **God Object** |

### 9. Common Mistakes: lỗi thường gặp

**❌ 1. Singleton cho mọi thứ** (`Player.Instance`, `Inventory.Instance`, `Shop.Instance`, `Boss.Instance`…). ✅ Hỏi: "có hai cái thì có *sai* không?" Nếu không sai mà chỉ là "hiện tại có một", thì đừng dùng Singleton.

**❌ 2. GameManager thành God Object.** Một class 3000 dòng giữ score, level, pause, settings, inventory, UI reference… ✅ Tách theo trách nhiệm. Mỗi service nhỏ, có interface.

**❌ 3. Truy cập `Instance` trong `Awake` của object khác.** Thứ tự `Awake` không đảm bảo. ✅ `Awake` lo bản thân, `Start` lo người khác, hoặc dùng Bootstrap.

**❌ 4. Quên kiểm tra bản trùng khi dùng `DontDestroyOnLoad`.** Mỗi lần quay về scene Menu lại có thêm một AudioManager, và nhạc nền phát chồng 2, 3, 4 lớp. ✅ Kiểm tra `Instance != null && Instance != this` thì `Destroy`.

**❌ 5. `DontDestroyOnLoad` trên object không phải root.** Unity in ra cảnh báo và không áp dụng. ✅ Gọi trên root GameObject, hoặc `transform.SetParent(null)` trước.

**❌ 6. Truy cập singleton trong `OnDestroy`/`OnDisable` khi đang thoát game.** Singleton có thể đã bị hủy trước, gây null, hoặc tệ hơn là tự tạo "ma" (bản auto-create). ✅ `if (AudioManager.Instance != null)` và không auto-create khi đang thoát.

**❌ 7. Dùng `?.` với `Instance` là MonoBehaviour.** `AudioManager.Instance?.Play()` **không** nhận ra object đã bị Destroy (Unity override `==` nhưng `?.` không đi qua `==`). ✅ Dùng `if (AudioManager.Instance != null)`.

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Quan hệ với Singleton |
|---|---|
| **Single Responsibility (S)** | ❌ Thường bị **vi phạm**: class vừa làm nghiệp vụ vừa quản lý instance của chính nó |
| **Dependency Inversion (D)** | ❌ Client phụ thuộc vào **class cụ thể** `AudioManager`, không phải abstraction |
| **Open/Closed (O)** | ❌ Khó thay implementation (VD: `FmodAudioManager` thay cho `UnityAudioManager`) |
| **Explicit dependencies** | ❌ Phụ thuộc bị ẩn trong thân hàm thay vì hiện rõ trong constructor hoặc Inspector |
| **Encapsulation** | ✅ Giấu cách tạo instance và kiểm soát số lượng |

> [!NOTE]
> Đây là pattern duy nhất trong bộ tài liệu mà bảng "nguyên lý" toàn là ❌. Không phải vì nó vô dụng, mà vì **tính toàn cục** đi ngược với hầu hết nguyên lý giúp code dễ thay đổi. Hãy dùng nó **có ý thức**, cho đúng loại việc.

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể và lựa chọn thay thế

**a) Eager vs Lazy.** *Eager*: `static readonly X Instance = new X();`, tạo ngay khi class được dùng lần đầu. *Lazy*: `Lazy<T>`, tạo khi gọi `Instance` lần đầu. Với MonoBehaviour, "lazy" thường đồng nghĩa với auto-create (xem cảnh báo ở mục 5).

**b) Singleton có interface (để test được).**

```csharp
public interface IAudioService { void PlaySfx(AudioClip clip); }
public static class Audio
{
    public static IAudioService Service { get; private set; } = new NullAudioService();
    public static void Set(IAudioService s) => Service = s ?? new NullAudioService();
}
// Test: Audio.Set(new FakeAudio());   Game: Audio.Set(audioManagerInstance);
```

Đây đã gần với **Service Locator**.

**c) Service Locator.** Một "danh bạ" toàn cục: `Services.Get<IAudioService>()`. Vẫn là truy cập toàn cục, nhưng client phụ thuộc vào **interface**, và implementation **đăng ký lúc khởi động** (thay được khi test). Đây là bước tiến so với Singleton, nhưng phụ thuộc vẫn bị ẩn.

```csharp
public static class Services
{
    private static readonly Dictionary<System.Type, object> _map = new();
    public static void Register<T>(T service) where T : class => _map[typeof(T)] = service;
    public static T Get<T>() where T : class => _map.TryGetValue(typeof(T), out var s) ? (T)s : null;
    [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.SubsystemRegistration)]
    private static void Reset() => _map.Clear();
}
```

**d) Dependency Injection (DI).** Phụ thuộc được **truyền vào** class (qua constructor, method `Construct`, hoặc field có `[Inject]`), không có ai tự đi lấy. Trong Unity có các thư viện **VContainer**, **Zenject/Extenject**, **Reflex**. "Single instance" lúc này là **cấu hình của container** (`Lifetime.Singleton`), không phải trách nhiệm của class. Class sạch, test dễ, phụ thuộc hiện rõ.

**e) ScriptableObject làm shared service/data.** Xem ví dụ ở mục 7. Một asset, nhiều nơi tham chiếu qua Inspector.

**f) Static class.** Không có state hoặc state đơn giản? `static class MathUtil` là đủ, không cần Singleton. Khác biệt: static class không implement interface được, không truyền đi như object được, và không có vòng đời Unity.

| Cách | Một instance | Truy cập | Phụ thuộc hiện rõ | Test được | Độ phức tạp |
|---|---|---|---|---|---|
| Singleton | ✅ class tự đảm bảo | Toàn cục | ❌ | ❌ | Thấp |
| Static class | n/a | Toàn cục | ❌ | ❌ | Rất thấp |
| Service Locator | ✅ do đăng ký | Toàn cục qua interface | ❌ | ✅ | Trung bình |
| ScriptableObject | ✅ một asset | Qua Inspector | ✅ | ✅ | Thấp |
| DI container | ✅ do cấu hình | Được truyền vào | ✅ | ✅ | Cao (học thư viện) |

### 12. Related Patterns: phân biệt theo Intent

#### Singleton vs Static class

Static class là **tập hợp hàm toàn cục**. Singleton là **một object** (có thể implement interface, truyền làm tham số, kế thừa, có vòng đời và có Inspector nếu là MonoBehaviour). Không cần state, không cần đa hình thì dùng static. Cần những thứ đó thì dùng Singleton, hoặc tốt hơn là DI.

#### Singleton vs Service Locator vs DI

Cả ba đều trả lời câu "làm sao lấy được service dùng chung?":
- **Singleton:** "Tự mình là service duy nhất, ai cần thì gọi tên tôi."
- **Service Locator:** "Có một danh bạ, ai cần thì tra theo interface."
- **DI:** "Không ai đi tìm. Mỗi class khai báo nó cần gì, và có người đưa tới tận tay."

Từ trái sang phải: **phụ thuộc rõ ràng hơn, dễ test hơn, nhưng cần thêm hạ tầng**.

#### Singleton vs Flyweight

Flyweight cũng chia sẻ instance, nhưng có **nhiều** flyweight (mỗi loại cây một flyweight) và chúng **bất biến**. Singleton chỉ có **một**, và thường **có state thay đổi được**.

#### Singleton vs Facade

Facade thường được *làm thành* singleton (`AudioManager` là Facade che FMOD/AudioSource, đồng thời là Singleton). Hai khái niệm độc lập: Facade nói về **giao diện đơn giản hóa**, Singleton nói về **số lượng và cách truy cập**.

### 13. Pattern Combination: kết hợp với pattern khác

- **Singleton + Facade:** `AudioManager.Instance` che đi độ phức tạp của mixer, pool AudioSource, snapshot.
- **Singleton + Abstract Factory:** factory cụ thể thường chỉ cần một instance.
- **Singleton + Observer:** event bus toàn cục là một singleton/static.
- **Singleton + Object Pool:** `PoolManager.Instance`.
- **Singleton + State:** `GameFlow.Instance` giữ state machine của luồng game.
- **Singleton → Service Locator → DI:** con đường tiến hóa tự nhiên khi dự án lớn lên.

```mermaid
flowchart LR
    A["Game jam<br/>Singleton everywhere"] --> B["Game nhỏ ra mắt<br/>Singleton cho hạ tầng<br/>+ event cho gameplay"]
    B --> C["Dự án trung bình<br/>Service Locator<br/>+ interface"]
    C --> D["Dự án lớn / team đông<br/>DI container<br/>(VContainer, Zenject)"]
```

---

## Bài tập thực hành

**Bài 1: tự triển khai.** Viết `MusicPlayer` singleton: sống qua scene, không bị nhân đôi khi quay lại Menu, crossfade khi đổi bài, và **an toàn khi tắt Domain Reload**. Không nhìn code mẫu.

<details>
<summary>Xem gợi ý</summary>

- Checklist: kiểm tra trùng trong `Awake`, `DontDestroyOnLoad` trên root, set `Instance = null` trong `OnDestroy` nếu là chính nó, reset static bằng `[RuntimeInitializeOnLoadMethod(SubsystemRegistration)]`.
- Crossfade: 2 `AudioSource`, coroutine lerp volume.

</details>

**Bài 2: refactor.** Cho đoạn code: `UIManager.Instance.ShowDamage(dmg); GameManager.Instance.totalDamage += dmg; AudioManager.Instance.Play("hit");` nằm trong `Enemy.TakeDamage`. Refactor để `Enemy` **không biết** tới bất kỳ singleton nào. Ai sẽ cộng `totalDamage` bây giờ?

<details>
<summary>Xem gợi ý</summary>

`Enemy` phát `event Action<Enemy, int> Damaged` (instance) và/hoặc `static event Action<Enemy,int> AnyDamaged`. `DamageStats` (service riêng) nghe và cộng dồn. UI và Audio nghe để hiện số và phát tiếng. Câu hỏi: `DamageStats` có cần là Singleton không, hay chỉ cần một component trong scene gameplay?

</details>

**Bài 3: kiểm tra khả năng mở rộng.** Game của bạn có `Player.Instance`. Product muốn thêm **co-op local 2 người**. Liệt kê mọi chỗ phải sửa. Viết lại thiết kế sao cho lần sau thêm người chơi thứ 3 không phải sửa gì.

**Bài 4: giải bằng cách khác.** Làm `AudioService` theo 3 cách: Singleton, Service Locator với `IAudioService`, và ScriptableObject service. Viết một unit test (Unity Test Framework) cho `Coin` (nhặt coin thì phát âm thanh) ở mỗi cách. Cách nào test dễ nhất?

**Bài 5: tìm trong dự án của bạn.** Tìm tất cả `.Instance` (Ctrl+Shift+F). Với mỗi singleton: (1) có hai cái thì có sai không? (2) nó giữ state gameplay hay chỉ là hạ tầng? (3) có bao nhiêu class phụ thuộc vào nó? Đánh dấu những cái nên chuyển sang event, SO hoặc truyền tham chiếu.

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Vì một số dịch vụ chỉ được phép có một (audio, save, log) và cần truy cập từ khắp nơi, kể cả object spawn lúc runtime |
| **What** | Class tự đảm bảo chỉ có một instance và cung cấp `static Instance` để truy cập toàn cục |
| **How** | C#: constructor private + static field/`Lazy<T>`. Unity: kiểm tra trùng trong `Awake`, `DontDestroyOnLoad`, dọn static |
| **When** | Hạ tầng thật sự duy nhất, ít phụ thuộc, không mang state gameplay; hoặc prototype nhỏ. **Không** dùng vì lười truyền tham chiếu hoặc cho thứ có thể có nhiều |
| **Trade-off** | Được: tiện, nhanh, một instance. Mất: state toàn cục, phụ thuộc ẩn, khó test, coupling chặt, dễ thành God Object |
