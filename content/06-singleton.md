---
title: Singleton
slug: singleton
kind: pattern
order: 6
stage: Chặng 2 — Xương sống của game
category: Creational
difficulty: 2
frequency: Rất cao (và hay bị lạm dụng nhất)
hook: Một instance, truy cập toàn cục
tagline: Đảm bảo một class chỉ có đúng một instance và cung cấp một điểm truy cập toàn cục tới nó.
unity: AudioManager, GameManager, SaveSystem. Cùng các lựa chọn thay thế: Service Locator, DI, ScriptableObject
---

# Singleton Pattern

<div class="key-box">

**"Chỉ có một, và ai cũng gọi được."** Đó là **hai** lời hứa khác nhau, và phần lớn rắc rối đến từ lời hứa thứ hai.

**Ví dụ đời thường:** một nước có một chính phủ, ai cũng biết là ai. Nhưng nếu mọi người dân đều gọi thẳng cho thủ tướng thì hệ thống rối loạn.

</div>

> [!IMPORTANT]
> Đây là pattern học nhanh nhất, dùng nhiều nhất và gây nợ kỹ thuật nhiều nhất. Nó **không xấu**, nhưng hay bị dùng **sai chỗ**. Bài này dạy cả cách viết đúng lẫn các lựa chọn thay thế.

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

Nút UI, đạn nổ, nhân vật nhảy, nhặt coin: rất nhiều nơi cần `AudioManager`.

**Cách 1: kéo thả tham chiếu**

```csharp
public class Coin : MonoBehaviour
{
    [SerializeField] private AudioManager audioManager;   // kéo thả vào… 500 cái coin trong 30 level?
    void OnTriggerEnter2D(Collider2D c) => audioManager.Play("coin");
}
```

Prefab **không tham chiếu được object trong scene**, nên coin spawn lúc runtime chịu thua.

**Cách 2: tìm mỗi lần cần**

```csharp
void OnTriggerEnter2D(Collider2D c) => FindObjectOfType<AudioManager>().Play("coin");
```

Duyệt **toàn bộ** object trong scene, rất chậm. (Unity bản mới có `FindAnyObjectByType` nhanh hơn, nhưng vẫn đừng gọi mỗi frame.)

**Cách 3: mỗi nơi tự tạo**

```csharp
var audio = gameObject.AddComponent<AudioManager>();   // ❌ 500 AudioManager, 500 bản nhạc nền chồng lên nhau
```

| Yêu cầu | Cách nào thất bại |
|---|---|
| **Chỉ có một** AudioManager | Cách 3 tạo ra nhiều |
| **Ai cũng truy cập được**, kể cả object spawn lúc runtime | Cách 1 |
| **Truy cập nhanh** | Cách 2 |
| **Sống qua đổi scene** | Object trong scene bị hủy khi load scene mới |

### 2. Solution & Intent: ý tưởng giải quyết

1. Class giữ **một tham chiếu static** tới instance của nó.
2. **Property static `Instance`** để mọi nơi truy cập.
3. **Ngăn bản thứ hai**: C# thuần dùng constructor `private`, Unity thì tự hủy bản trùng.

```mermaid
flowchart LR
    A[Coin] --> I((AudioManager.Instance))
    B[Button] --> I
    C[Player] --> I
    D[Enemy] --> I
    I --- S[(static _instance<br/>duy nhất)]
    X[Bản thứ 2 trong scene khác] -. "Awake: phát hiện trùng → Destroy" .-> S
```

**Bản chất:** giải quyết **hai** việc cùng lúc:

1. **Kiểm soát số lượng.** Mục đích gốc của GoF.
2. **Truy cập toàn cục.** Thứ mọi người *thích*, và cũng là thứ gây hại.

> [!WARNING]
> Vì vậy Singleton bị xem là **vi phạm Single Responsibility**: vừa lo nghiệp vụ vừa lo vòng đời của mình. Đa số chỉ cần lời hứa số 2, nhưng nhận luôn mọi nhược điểm của **biến toàn cục**.

### 3. Applicability: khi nào nên và không nên dùng

<div class="cols">
<div>

**✅ Có thể dùng**

- Có hai cái là **sai**: audio mixer, kết nối phần cứng, ghi log, `SaveSystem`
- **Hạ tầng** dùng khắp nơi, không mang logic gameplay, ít phụ thuộc
- Dự án **nhỏ**: game jam, prototype, hyper-casual

</div>
<div>

**❌ Không nên**

- Chỉ vì **lười truyền tham chiếu** (lý do phổ biến và tệ nhất)
- Sau này **có thể có nhiều**: `Player.Instance` rồi thêm co-op
- Chứa **state gameplay** nhiều nơi đọc **và ghi**
- Cần **unit test** class dùng nó

</div>
</div>

> [!TIP]
> Game nhỏ 1–2 manager thì **dùng được**. Vấn đề là *bao nhiêu* class phụ thuộc và nó *giữ gì*. `AudioManager.Instance.Play()` ở 50 chỗ thì ổn; `GameManager.Instance` 40 field cho 200 class đọc ghi là ác mộng.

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
| **`static instance`** | Giữ instance duy nhất |
| **Constructor `private`** (C# thuần) | Không cho bên ngoài `new` |
| **`static Instance`** | Điểm truy cập toàn cục, có thể tạo khi gọi lần đầu (lazy) |
| **Client** | Gọi `Singleton.Instance.X()` |

### 5. Implementation: triển khai trong Unity

#### Phiên bản 1: class C# thuần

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

#### Phiên bản 2: MonoBehaviour Singleton (phổ biến nhất)

Unity tự tạo MonoBehaviour nên không chặn `new` được. Thay vào đó, **phát hiện trùng trong `Awake` và tự hủy**.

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

#### Phiên bản 3: base class generic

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
> Cẩn thận với template có `Instance` **tự tạo GameObject**. Khi thoát game, script nào gọi `Instance` trong `OnDestroy` sẽ sinh ra object "ma", kèm cảnh báo *"Some objects were not cleaned up when closing the scene"*. Nếu dùng, phải có cờ `_applicationIsQuitting` set trong `OnApplicationQuit`.

#### Khi tắt Domain Reload

Tắt **Reload Domain** trong Enter Play Mode Options thì **field static không được reset** giữa các lần Play: `Instance` trỏ tới object đã bị destroy.

```csharp
public class AudioManager : MonoBehaviour
{
    public static AudioManager Instance { get; private set; }

    [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.SubsystemRegistration)]
    private static void ResetStatics() => Instance = null;   // chạy trước khi load scene đầu tiên mỗi lần Play
    // ...
}
```

#### Ai `Awake` trước?

```csharp
public class Enemy : MonoBehaviour
{
    void Awake() { AudioManager.Instance.PlaySfx(spawnClip); }   // ❌ có thể null nếu AudioManager chưa Awake
}
```

Unity **không đảm bảo thứ tự `Awake`** (trừ khi dùng *Script Execution Order*). ✅ **Tự thiết lập trong `Awake`, gọi object khác từ `Start`**, hoặc dùng scene Bootstrap (mục 7).

### 6. Refactoring: hai chiều Before & After

Bài này có **hai** chiều refactor.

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

Đúng **cho dự án nhỏ**: nhanh, rõ, đủ dùng.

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

| Vấn đề | Ví dụ |
|---|---|
| **Phụ thuộc ẩn** | Nhìn class `Enemy` không thấy nó cần 7 manager |
| **Không test được** | Phải dựng đủ 7 singleton |
| **Không dùng lại được** | Mang sang project khác thì kéo theo cả 7 |
| **Ai cũng sửa được state** | `score` bị cộng ở 12 chỗ, mất 2 ngày tìm bug cộng đôi |
| **Thứ tự khởi tạo** | `QuestManager.Awake` gọi `SaveManager.Instance` khi chưa load, null ngẫu nhiên |

**Từng bước:**

1. **Gọi trực tiếp thành event** ([Observer](observer.html)). `Enemy` chỉ phát `Died`, các hệ thống tự nghe.
2. **Truyền phụ thuộc** thật sự cần (như `IScoreService`) qua Inspector, `Init(...)` hoặc DI.
3. **Thu hẹp state toàn cục.** Tách `GameManager` thành `ScoreService`, `LevelProgress`, `PauseService`.
4. **Giữ Singleton cho hạ tầng thuần** (Audio, Log) nếu muốn.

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

#### Ví dụ thực tế 1: Bootstrap scene, khởi tạo có thứ tự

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
> Muốn Play từ scene bất kỳ mà vẫn có service: dùng `[RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.BeforeSceneLoad)]` để Instantiate prefab "Systems" từ `Resources`.

#### Ví dụ thực tế 2: thay bằng ScriptableObject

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

Vẫn một asset dùng chung, nhưng **phụ thuộc hiện rõ trong Inspector** và **thay được** khi test.

#### Có sẵn trong Unity

- `Camera.main`: tìm camera có tag MainCamera, được cache từ 2020.2
- `EventSystem.current`, `Application`, `Time`, `Physics`, `Input`: API static toàn cục

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **Chỉ một instance** | **State toàn cục**: khó biết ai đã đổi gì |
| **Truy cập dễ**, kể cả prefab spawn lúc runtime | **Phụ thuộc ẩn** trong thân hàm |
| Tạo khi cần (lazy) | **Khó unit test**, không thay được bằng mock |
| **Sống qua scene** với `DontDestroyOnLoad` | **Coupling chặt** với class cụ thể |
| Viết nhanh, hợp prototype | Rắc rối thứ tự khởi tạo và Domain Reload |
| | Vi phạm SRP, dễ phình thành **God Object** |

### 9. Common Mistakes: lỗi thường gặp

<details>
<summary>1. Singleton cho mọi thứ</summary>

(`Player.Instance`, `Inventory.Instance`, `Shop.Instance`, `Boss.Instance`…). ✅ Hỏi: "có hai cái thì có *sai* không?" Nếu không sai mà chỉ là "hiện tại có một", thì đừng dùng Singleton.

</details>

<details>
<summary>2. GameManager thành God Object</summary>

Một class 3000 dòng giữ score, level, pause, settings, inventory, UI reference… ✅ Tách theo trách nhiệm. Mỗi service nhỏ, có interface.

</details>

<details>
<summary>3. Truy cập <code>Instance</code> trong <code>Awake</code> của object khác</summary>

Thứ tự `Awake` không đảm bảo. ✅ `Awake` lo bản thân, `Start` lo người khác, hoặc dùng Bootstrap.

</details>

<details>
<summary>4. Quên kiểm tra bản trùng khi dùng <code>DontDestroyOnLoad</code></summary>

Mỗi lần quay về scene Menu lại có thêm một AudioManager, và nhạc nền phát chồng 2, 3, 4 lớp. ✅ Kiểm tra `Instance != null && Instance != this` thì `Destroy`.

</details>

<details>
<summary>5. <code>DontDestroyOnLoad</code> trên object không phải root</summary>

Unity in ra cảnh báo và không áp dụng. ✅ Gọi trên root GameObject, hoặc `transform.SetParent(null)` trước.

</details>

<details>
<summary>6. Truy cập singleton trong <code>OnDestroy</code>/<code>OnDisable</code> khi đang thoát game</summary>

Singleton có thể đã bị hủy trước, gây null, hoặc tệ hơn là tự tạo "ma" (bản auto-create). ✅ `if (AudioManager.Instance != null)` và không auto-create khi đang thoát.

</details>

<details>
<summary>7. Dùng <code>?.</code> với <code>Instance</code> là MonoBehaviour</summary>

`AudioManager.Instance?.Play()` **không** nhận ra object đã bị Destroy (Unity override `==` nhưng `?.` không đi qua `==`). ✅ Dùng `if (AudioManager.Instance != null)`.

</details>

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Quan hệ với Singleton |
|---|---|
| **Single Responsibility** | ❌ Vừa nghiệp vụ vừa quản lý instance của mình |
| **Dependency Inversion** | ❌ Client phụ thuộc **class cụ thể** |
| **Open/Closed** | ❌ Khó thay `UnityAudioManager` bằng `FmodAudioManager` |
| **Explicit dependencies** | ❌ Không hiện ở constructor hay Inspector |
| **Encapsulation** | ✅ Giấu cách tạo, kiểm soát số lượng |

> [!NOTE]
> Nhiều ❌ không có nghĩa là vô dụng. **Tính toàn cục** đi ngược các nguyên lý giúp code dễ đổi, nên hãy dùng **có ý thức**, đúng loại việc.

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể và lựa chọn thay thế

<details>
<summary>a) Eager vs Lazy</summary>

*Eager*: `static readonly X Instance = new X();`, tạo ngay khi class được dùng lần đầu. *Lazy*: `Lazy<T>`, tạo khi gọi `Instance` lần đầu. Với MonoBehaviour, "lazy" thường đồng nghĩa với auto-create (xem cảnh báo ở mục 5).

</details>

<details>
<summary>b) Singleton có interface (để test được)</summary>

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

</details>

<details>
<summary>c) Service Locator</summary>

Một "danh bạ" toàn cục: `Services.Get<IAudioService>()`. Vẫn là truy cập toàn cục, nhưng client phụ thuộc vào **interface**, và implementation **đăng ký lúc khởi động** (thay được khi test). Đây là bước tiến so với Singleton, nhưng phụ thuộc vẫn bị ẩn.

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

</details>

<details>
<summary>d) Dependency Injection (DI)</summary>

Phụ thuộc được **truyền vào** class (qua constructor, method `Construct`, hoặc field có `[Inject]`), không có ai tự đi lấy. Trong Unity có các thư viện **VContainer**, **Zenject/Extenject**, **Reflex**. "Single instance" lúc này là **cấu hình của container** (`Lifetime.Singleton`), không phải trách nhiệm của class. Class sạch, test dễ, phụ thuộc hiện rõ.

</details>

<details>
<summary>e) ScriptableObject làm shared service/data</summary>

Xem ví dụ ở mục 7. Một asset, nhiều nơi tham chiếu qua Inspector.

</details>

<details>
<summary>f) Static class</summary>

Không có state hoặc state đơn giản? `static class MathUtil` là đủ, không cần Singleton. Khác biệt: static class không implement interface được, không truyền đi như object được, và không có vòng đời Unity.

| Cách | Một instance | Truy cập | Phụ thuộc hiện rõ | Test được | Độ phức tạp |
|---|---|---|---|---|---|
| Singleton | ✅ class tự đảm bảo | Toàn cục | ❌ | ❌ | Thấp |
| Static class | n/a | Toàn cục | ❌ | ❌ | Rất thấp |
| Service Locator | ✅ do đăng ký | Toàn cục qua interface | ❌ | ✅ | Trung bình |
| ScriptableObject | ✅ một asset | Qua Inspector | ✅ | ✅ | Thấp |
| DI container | ✅ do cấu hình | Được truyền vào | ✅ | ✅ | Cao (học thư viện) |

</details>

### 12. Related Patterns: phân biệt theo Intent

#### Singleton vs Service Locator vs DI

Cùng trả lời "lấy service dùng chung thế nào?". Đi xuống thì phụ thuộc **rõ hơn, dễ test hơn**, nhưng cần thêm hạ tầng.

| Cách | Ý tưởng |
|---|---|
| **Singleton** | "Tôi là service duy nhất, cứ gọi tên tôi" |
| **Service Locator** | "Có một danh bạ, tra theo interface" |
| **DI** | "Khai báo bạn cần gì, sẽ có người đưa tới" |

#### Các khái niệm khác

| | Khác Singleton ở đâu |
|---|---|
| **Static class** | Chỉ là **tập hợp hàm**. Singleton là **object**: có interface, vòng đời, Inspector. Không cần state và đa hình thì dùng static |
| **Flyweight** | **Nhiều** instance dùng chung và **bất biến**. Singleton chỉ **một**, thường **đổi được** |
| **Facade** | Nói về **giao diện đơn giản**. Singleton nói về **số lượng và cách truy cập**. `AudioManager` thường là cả hai |

### 13. Pattern Combination: kết hợp với pattern khác

| Kết hợp | Để làm gì |
|---|---|
| **+ Facade** | `AudioManager.Instance` che mixer, pool AudioSource, snapshot |
| **+ Abstract Factory** | Factory cụ thể thường chỉ cần một instance |
| **+ Observer** | Event bus toàn cục |
| **+ Object Pool** | `PoolManager.Instance` |
| **+ State** | `GameFlow.Instance` giữ state machine của luồng game |

Con đường tiến hóa khi dự án lớn lên:

```mermaid
flowchart LR
    A["Game jam<br/>Singleton everywhere"] --> B["Game nhỏ ra mắt<br/>Singleton cho hạ tầng<br/>+ event cho gameplay"]
    B --> C["Dự án trung bình<br/>Service Locator<br/>+ interface"]
    C --> D["Dự án lớn / team đông<br/>DI container<br/>(VContainer, Zenject)"]
```

---

## Bài tập thực hành

**Bài 1: tự triển khai.** `MusicPlayer` singleton: sống qua scene, không nhân đôi khi về Menu, crossfade khi đổi bài, **an toàn khi tắt Domain Reload**.

<details>
<summary>Xem gợi ý</summary>

- Kiểm tra trùng trong `Awake`, `DontDestroyOnLoad` trên root, `Instance = null` trong `OnDestroy` nếu là chính nó, reset static bằng `[RuntimeInitializeOnLoadMethod(SubsystemRegistration)]`.
- Crossfade: 2 `AudioSource`, coroutine lerp volume.

</details>

**Bài 2: refactor.** `Enemy.TakeDamage` có `UIManager.Instance.ShowDamage(dmg); GameManager.Instance.totalDamage += dmg; AudioManager.Instance.Play("hit");`. Sửa để `Enemy` **không biết singleton nào**. Ai sẽ cộng `totalDamage`?

<details>
<summary>Xem gợi ý</summary>

`Enemy` phát `event Action<Enemy, int> Damaged` và/hoặc `static event Action<Enemy,int> AnyDamaged`. `DamageStats` nghe và cộng dồn, UI và Audio tự nghe. `DamageStats` có cần là Singleton không, hay chỉ cần một component trong scene?

</details>

**Bài 3: mở rộng.** Game có `Player.Instance`, product muốn **co-op 2 người**. Liệt kê chỗ phải sửa, rồi thiết kế lại để thêm người thứ 3 không phải sửa gì.

**Bài 4: giải cách khác.** Làm `AudioService` bằng Singleton, Service Locator (`IAudioService`), và ScriptableObject. Viết unit test cho `Coin` ở mỗi cách. Cách nào dễ test nhất?

**Bài 5: dự án của bạn.** Tìm mọi `.Instance` và hỏi: có hai cái thì có sai không? Giữ state gameplay hay chỉ là hạ tầng? Bao nhiêu class phụ thuộc? Đánh dấu cái nên chuyển sang event, SO hoặc truyền tham chiếu.

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Một số dịch vụ chỉ được có một (audio, save, log) và cần gọi từ khắp nơi |
| **What** | Class tự đảm bảo chỉ có một instance và cung cấp `static Instance` |
| **How** | C#: constructor private + `Lazy<T>`. Unity: kiểm tra trùng trong `Awake`, `DontDestroyOnLoad`, dọn static |
| **When** | Hạ tầng thật sự duy nhất, ít phụ thuộc, không mang state gameplay; hoặc prototype. Không dùng vì lười truyền tham chiếu |
| **Trade-off** | Được: tiện, nhanh, một instance. Mất: state toàn cục, phụ thuộc ẩn, khó test, dễ thành God Object |
