---
title: Facade
slug: facade
kind: pattern
order: 11
stage: Chặng 3 — Tạo và bọc object
category: Structural
difficulty: 1
frequency: Cao
tagline: Cung cấp một interface đơn giản cho một hệ thống con phức tạp gồm nhiều class.
unity: AudioManager che AudioSource pool + Mixer + Snapshot; SaveSystem che serialize + mã hóa + file + cloud
---

# Facade Pattern

> **Intent:** Cung cấp **một interface thống nhất, đơn giản** cho **một tập các interface** trong một hệ thống con. Facade định nghĩa một interface **cấp cao hơn** giúp hệ thống con **dễ sử dụng** hơn.

<div class="key-box">

**Một câu để nhớ:** *"Một nút bấm thay cho mười bước." Client nói "lưu game", facade lo chuyện serialize, nén, mã hóa, ghi file tạm, đổi tên, đồng bộ cloud.*

**Ẩn dụ đời thường:** Gọi lễ tân khách sạn: "Tôi muốn đặt bàn ăn tối, gọi taxi lúc 7 giờ, và giặt áo." Bạn không cần tự gọi nhà hàng, hãng taxi, phòng giặt. Lễ tân là facade, còn các bộ phận phía sau vẫn tồn tại và vẫn làm việc của họ.

</div>

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

Muốn phát một âm thanh "đúng chuẩn" trong game, một lập trình viên gameplay phải:

```csharp
public class Explosion : MonoBehaviour
{
    [SerializeField] private AudioClip[] clips;
    [SerializeField] private AudioMixerGroup sfxGroup;

    void Start()
    {
        // 1. Lấy một AudioSource rảnh từ pool (nếu không thì Instantiate)
        var src = AudioSourcePool.Instance.Get();
        // 2. Cấu hình 3D
        src.transform.position = transform.position;
        src.spatialBlend = 1f; src.rolloffMode = AudioRolloffMode.Linear; src.maxDistance = 40f;
        // 3. Chọn clip ngẫu nhiên, đổi pitch để không nghe lặp
        src.clip = clips[Random.Range(0, clips.Length)];
        src.pitch = Random.Range(0.9f, 1.1f);
        // 4. Đúng mixer group để thanh âm lượng SFX có tác dụng
        src.outputAudioMixerGroup = sfxGroup;
        // 5. Giới hạn: không quá 4 tiếng nổ cùng lúc
        if (AudioVoiceLimiter.Instance.Count("explosion") >= 4) { AudioSourcePool.Instance.Release(src); return; }
        AudioVoiceLimiter.Instance.Register("explosion", src);
        // 6. Ducking: hạ nhạc nền một chút khi có tiếng nổ lớn
        MusicDucker.Instance.Duck(0.3f, 0.5f);
        // 7. Phát, và nhớ trả về pool khi xong
        src.Play();
        AudioSourcePool.Instance.ReleaseAfter(src, src.clip.length / src.pitch);
    }
}
```

**Code thông thường gãy ở đâu?**

| Vấn đề | Hậu quả thực tế |
|---|---|
| **Client phải biết 5–6 class của hệ thống audio** | Mọi script gameplay đều phụ thuộc pool, limiter, ducker, mixer… |
| **Quy trình 7 bước bị copy ở hàng trăm chỗ** | Mỗi chỗ copy thiếu một bước: chỗ quên mixer group (thanh âm lượng không có tác dụng), chỗ quên trả về pool (rò AudioSource) |
| **Đổi cách làm audio là sửa hàng trăm file** | Chuyển sang FMOD hoặc Wwise thì sao? |
| **Junior khó dùng đúng** | "Phát một âm thanh" mà phải đọc tài liệu 3 trang |

> [!NOTE]
> Mùi code cần nhận ra: **nhiều nơi lặp lại cùng một chuỗi lời gọi tới nhiều class của một hệ thống con**, và người viết gameplay phải hiểu chi tiết nội bộ của hệ thống đó chỉ để làm một việc đơn giản.

### 2. Solution & Intent: ý tưởng giải quyết

Tạo **một class đứng trước** hệ thống con, có các method **theo ngôn ngữ của người dùng**: `PlaySfx(id, position)`, `PlayMusic(id)`, `SetVolume(channel, value)`. Facade **biết** cách phối hợp pool, limiter, ducker, mixer. Client **chỉ biết** facade.

```mermaid
flowchart LR
    C1[Explosion] --> F
    C2[Coin] --> F
    C3[UIButton] --> F
    F["🎛️ AudioService (Facade)<br/>PlaySfx · PlayMusic · SetVolume"]
    subgraph SUB["Hệ thống con audio (vẫn tồn tại, vẫn dùng trực tiếp được)"]
        P[AudioSourcePool]
        L[VoiceLimiter]
        D[MusicDucker]
        M[AudioMixer + Groups]
        DB[(SoundBank: id → clips, settings)]
    end
    F --> P & L & D & M & DB
```

**Bản chất:** Facade **không thêm tính năng mới** và **không giấu hẳn** hệ thống con. Nó tạo một **lối đi tắt** cho 90% trường hợp sử dụng phổ biến. 10% trường hợp đặc biệt vẫn có thể dùng trực tiếp hệ thống con.

### 3. Applicability: khi nào nên và không nên dùng

**✅ Nên dùng khi:**

- Một hệ thống con **phức tạp** (nhiều class, nhiều bước, nhiều quy tắc) nhưng phần lớn người dùng chỉ cần **vài thao tác phổ biến**.
- Muốn **giảm coupling** giữa code gameplay và chi tiết nội bộ của một hệ thống (audio, save, network, ads, scene loading).
- Muốn **phân tầng** kiến trúc: mỗi tầng chỉ nói chuyện với tầng dưới qua một "cửa" rõ ràng.
- Bọc **API bên thứ ba phức tạp** (FMOD, Photon, Firebase) để team chỉ dùng vài method đã được thống nhất.

**❌ Không nên dùng khi:**

- Hệ thống con **đã đơn giản**. Facade chỉ là một lớp chuyển tiếp vô nghĩa.
- Facade bắt đầu **nhận thêm logic nghiệp vụ** không thuộc về hệ thống con (AudioManager tự quyết định "khi player chết thì phát nhạc buồn"). Lúc đó nó đang thành **God Object**.
- Client thực sự cần **toàn quyền kiểm soát** chi tiết. Facade không thể (và không nên) bọc mọi tùy chọn.

> [!TIP]
> **"Hệ thống chỉ có 2 class thì có cần Facade không?"** Thường là không. Facade có giá trị khi **số bước và số class client phải biết** lớn hơn khoảng 3, và **quy trình bị lặp lại** ở nhiều nơi. Dấu hiệu rõ nhất là khi bạn thấy mình phải viết tài liệu "cách phát âm thanh đúng" cho team.

---

## Giai đoạn 2 — How

### 4. Structure: cấu trúc tổng quát

```mermaid
classDiagram
    class Client
    class Facade {
        -SubsystemA a
        -SubsystemB b
        -SubsystemC c
        +SimpleOperation()
    }
    class SubsystemA { +OperationA1() +OperationA2() }
    class SubsystemB { +OperationB1() }
    class SubsystemC { +OperationC1() }
    class AdditionalFacade { +OtherOperation() }
    Client --> Facade
    Facade --> SubsystemA
    Facade --> SubsystemB
    Facade --> SubsystemC
    Facade --> AdditionalFacade
    Client ..> SubsystemC : vẫn dùng trực tiếp được khi cần
```

| Vai trò | Trách nhiệm | Trong ví dụ |
|---|---|---|
| **Facade** | Biết class nào của hệ thống con chịu trách nhiệm cho việc gì, và phối hợp chúng | `AudioService` |
| **Subsystem classes** | Làm việc thật. **Không biết facade tồn tại** | `AudioSourcePool`, `VoiceLimiter`, `MusicDucker`, `AudioMixer` |
| **Additional Facade** | Tách facade khi nó quá to (VD: `MusicFacade` riêng) | |
| **Client** | Dùng facade cho việc phổ biến, vẫn có thể dùng hệ thống con trực tiếp cho việc đặc biệt | Gameplay scripts |

> [!IMPORTANT]
> **Hệ thống con không biết facade.** Mũi tên chỉ đi từ facade vào trong. Nếu `AudioSourcePool` gọi ngược `AudioService.Instance`, bạn đã tạo phụ thuộc vòng.

### 5. Implementation: triển khai trong Unity

```csharp
// ===== Dữ liệu: "sound bank" do sound designer cấu hình =====
[CreateAssetMenu(menuName = "Audio/Sound Definition")]
public class SoundDef : ScriptableObject
{
    public AudioClip[] clips;
    public AudioMixerGroup group;
    [Range(0, 1)] public float volume = 1f;
    public Vector2 pitchRange = new(0.95f, 1.05f);
    public bool spatial = true;
    public float maxDistance = 30f;
    public int maxVoices = 4;            // tối đa bao nhiêu bản phát cùng lúc
    public bool duckMusic;
}
```

```csharp
// ===== Facade =====
public class AudioService : MonoBehaviour
{
    [SerializeField] private AudioMixer mixer;
    [SerializeField] private AudioSource musicA, musicB;      // 2 nguồn để crossfade
    [SerializeField] private AudioSource sourcePrefab;

    // Các thành phần của hệ thống con (có thể là class riêng, ở đây viết gọn)
    private UnityEngine.Pool.ObjectPool<AudioSource> _pool;
    private readonly Dictionary<SoundDef, int> _activeVoices = new();
    private MusicDucker _ducker;

    void Awake()
    {
        _pool = new UnityEngine.Pool.ObjectPool<AudioSource>(
            () => Instantiate(sourcePrefab, transform),
            s => s.gameObject.SetActive(true),
            s => s.gameObject.SetActive(false),
            s => Destroy(s.gameObject), maxSize: 64);
        _ducker = new MusicDucker(mixer, "MusicVolume");
    }

    // ===== API đơn giản cho 90% trường hợp =====
    public void PlaySfx(SoundDef def, Vector3? position = null)
    {
        if (def == null || def.clips.Length == 0) return;
        _activeVoices.TryGetValue(def, out int count);
        if (count >= def.maxVoices) return;                              // voice limiting

        var src = _pool.Get();
        src.transform.position = position ?? Vector3.zero;
        src.clip = def.clips[Random.Range(0, def.clips.Length)];
        src.outputAudioMixerGroup = def.group;
        src.volume = def.volume;
        src.pitch = Random.Range(def.pitchRange.x, def.pitchRange.y);
        src.spatialBlend = def.spatial && position.HasValue ? 1f : 0f;
        src.maxDistance = def.maxDistance;
        src.Play();

        _activeVoices[def] = count + 1;
        if (def.duckMusic) _ducker.Duck(this, 0.3f, 0.5f);
        StartCoroutine(ReleaseWhenDone(src, def));
    }

    public void PlayMusic(AudioClip clip, float fade = 1f) => StartCoroutine(Crossfade(clip, fade));

    public void SetVolume(string exposedParam, float linear01)
        => mixer.SetFloat(exposedParam, Mathf.Log10(Mathf.Max(linear01, 0.0001f)) * 20f);   // linear → dB

    // ===== Chi tiết nội bộ: client không cần biết =====
    private IEnumerator ReleaseWhenDone(AudioSource src, SoundDef def)
    {
        yield return new WaitForSeconds(src.clip.length / Mathf.Abs(src.pitch));
        _activeVoices[def]--;
        _pool.Release(src);
    }

    private IEnumerator Crossfade(AudioClip next, float duration)
    {
        var from = musicA.isPlaying ? musicA : musicB;
        var to = from == musicA ? musicB : musicA;
        to.clip = next; to.volume = 0f; to.Play();
        for (float t = 0; t < duration; t += Time.unscaledDeltaTime)
        {
            float k = t / duration;
            from.volume = 1f - k; to.volume = k;
            yield return null;
        }
        from.Stop(); to.volume = 1f;
    }
}
```

```csharp
// ===== Client: cực kỳ đơn giản =====
public class Explosion : MonoBehaviour
{
    [SerializeField] private SoundDef explosionSound;
    [SerializeField] private AudioService audio;   // hoặc lấy qua Service Locator / DI / Singleton

    void Start() => audio.PlaySfx(explosionSound, transform.position);
}
```

> [!NOTE]
> **Chuyển âm lượng tuyến tính sang decibel:** AudioMixer dùng dB (−80 tới 0 dB). Thanh trượt 0–1 cần chuyển bằng `20 * log10(x)`. Đây là loại kiến thức "nội bộ" mà facade giấu giúp người dùng: không ai trong team gameplay phải nhớ công thức này.

### 6. Refactoring: từ chuỗi lời gọi lặp lại sang Facade

**Bước 0: tìm các chuỗi lặp lại.** Tìm `AudioSourcePool.Instance.Get()`. Có 120 chỗ, phần lớn đều theo cùng 6–7 bước, một số chỗ thiếu bước (bug).

**Bước 1: xác định các "use case" phổ biến.** Đọc lướt 120 chỗ: 90% là "phát SFX tại vị trí", 8% là "đổi nhạc nền", 2% là trường hợp đặc biệt (âm thanh loop theo xe, giọng nói có subtitle). Facade sẽ phục vụ 98% đầu.

**Bước 2: tạo facade với đúng các method đó**, bên trong là chuỗi lời gọi chuẩn (đã sửa đủ các bước).

> **Facade có cần interface không?** Không bắt buộc. Intent của Facade là **đơn giản hóa**, không phải đa hình. Nhưng nếu bạn muốn **thay được** (test, hoặc chuyển từ Unity Audio sang FMOD), hãy thêm `IAudioService`. Lúc đó facade còn làm thêm vai trò ranh giới thay thế được.

**Bước 3: thay từng chỗ gọi.**

<div class="ba">
<div class="before">
<div class="ba-title">Before: client biết 5 class, 7 bước</div>

```csharp
var src = AudioSourcePool.Instance.Get();
src.transform.position = transform.position;
src.spatialBlend = 1f; src.maxDistance = 40f;
src.clip = clips[Random.Range(0, clips.Length)];
src.pitch = Random.Range(0.9f, 1.1f);
src.outputAudioMixerGroup = sfxGroup;
if (AudioVoiceLimiter.Instance.Count("explosion") >= 4) ...
MusicDucker.Instance.Duck(0.3f, 0.5f);
src.Play();
AudioSourcePool.Instance.ReleaseAfter(src, ...);
```

</div>
<div class="after">
<div class="ba-title">After: client biết 1 class, 1 bước</div>

```csharp
audio.PlaySfx(explosionSound, transform.position);
// Mọi cấu hình nằm trong asset SoundDef,
// do sound designer chỉnh.
```

</div>
</div>

> **Vì sao tách quy trình vào facade?** Vì "cách phát một âm thanh đúng chuẩn" là **một tri thức**, và tri thức đó nên nằm **ở một chỗ**. Khi audio lead muốn thêm bước "tắt tiếng khi game bị pause", họ chỉ sửa facade, không phải 120 file.

**Bước 4: giữ lối đi cho trường hợp đặc biệt.** Âm thanh động cơ xe (loop, đổi pitch theo tốc độ) vẫn dùng `AudioSource` trực tiếp, hoặc facade có thêm method `AcquireLoop(def)` trả về một handle. **Đừng cố bọc mọi thứ.**

**Bước 5: kiểm tra.** Chuyển hệ thống audio sang FMOD: viết lại phần trong `AudioService` (hoặc tạo `FmodAudioService : IAudioService`). 120 file gameplay không đổi.

### 7. Examples: ví dụ minh họa

#### Ví dụ cơ bản: Save System facade

```csharp
public class SaveService
{
    private readonly ISerializer _serializer;   // JsonUtility / Newtonsoft / MessagePack
    private readonly ICompressor _compressor;
    private readonly IEncryptor _encryptor;
    private readonly ISaveStorage _storage;     // file / PlayerPrefs / cloud (adapter, bài 10)
    private readonly SaveMigrator _migrator;    // nâng cấp save từ phiên bản cũ

    public SaveService(ISerializer s, ICompressor c, IEncryptor e, ISaveStorage st, SaveMigrator m)
    { _serializer = s; _compressor = c; _encryptor = e; _storage = st; _migrator = m; }

    public void Save(string slot, GameData data)
    {
        data.version = GameData.CurrentVersion;
        var bytes = _encryptor.Encrypt(_compressor.Compress(_serializer.Serialize(data)));
        _storage.WriteAtomic(slot, bytes);
    }

    public GameData Load(string slot)
    {
        var bytes = _storage.Read(slot);
        if (bytes == null) return GameData.NewGame();
        var data = _serializer.Deserialize<GameData>(_compressor.Decompress(_encryptor.Decrypt(bytes)));
        return _migrator.Upgrade(data);
    }
}
// Client: saveService.Save("slot1", data);   Không ai cần biết có mã hóa, nén hay migration.
```

#### Ví dụ thực tế 1: Scene loading facade

```csharp
public class SceneFlow : MonoBehaviour
{
    [SerializeField] private LoadingScreen loadingScreen;
    [SerializeField] private AudioService audio;
    [SerializeField] private AudioClip loadingMusic;

    public IEnumerator GoTo(string sceneName)
    {
        yield return loadingScreen.FadeIn();
        audio.PlayMusic(loadingMusic, 0.5f);
        Time.timeScale = 1f;
        var op = UnityEngine.SceneManagement.SceneManager.LoadSceneAsync(sceneName);
        while (!op.isDone) { loadingScreen.SetProgress(op.progress / 0.9f); yield return null; }
        yield return Resources.UnloadUnusedAssets();
        System.GC.Collect();
        yield return loadingScreen.FadeOut();
    }
}
// Client: StartCoroutine(sceneFlow.GoTo("Level02"));
```

#### Ví dụ thực tế 2: Facade che network SDK

Một game multiplayer có thể dùng Netcode for GameObjects, Photon hay Mirror. Một `MatchService` với `CreateRoom()`, `JoinRandom()`, `Leave()`, `OnPlayerJoined` sẽ che hàng chục class của SDK. Team gameplay chỉ học `MatchService`.

#### Facade có sẵn trong Unity

- `SceneManager.LoadScene` che cả quá trình load, unload và kích hoạt scene.
- `Physics.Raycast` là một API gọn gàng phía trên cả engine vật lý PhysX.
- `JsonUtility.ToJson` che bộ serializer của Unity.

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **Dễ dùng**: một method thay cho một chuỗi bước | Có nguy cơ thành **God Object** nếu nhồi mọi thứ vào |
| **Giảm coupling**: client không phụ thuộc chi tiết nội bộ | **Ẩn bớt khả năng**: trường hợp đặc biệt phải "đi cửa sau" |
| **Một nơi duy nhất** chứa "cách làm đúng" → ít bug do copy thiếu bước | Thêm một tầng: debug phải đi qua facade |
| **Dễ thay hệ thống con** (Unity Audio → FMOD) | Nếu bị dùng như Singleton toàn cục → mang theo mọi nhược điểm của Singleton |
| Phân tầng kiến trúc rõ ràng | |

### 9. Common Mistakes: lỗi thường gặp

**❌ 1. Facade thành God Object.** `AudioManager` dần có `OnPlayerDied()`, `OnLevelComplete()`, `UpdateUI()`, `SaveSettings()`… ✅ Facade chỉ lo **hệ thống con của nó**. Logic "khi nào phát gì" thuộc về gameplay (hoặc observer).

**❌ 2. Facade chuyển tiếp 1:1 mọi method của hệ thống con.** `AudioFacade.SetPitch()`, `SetSpatialBlend()`, `SetRolloff()`… chỉ là lớp vỏ mỏng, không đơn giản hóa gì. ✅ Facade gom **nhiều bước** thành **một thao tác có ý nghĩa**.

**❌ 3. Cấm tuyệt đối việc dùng hệ thống con trực tiếp.** Lúc đó facade phải bọc mọi tùy chọn, ngày càng phình to. ✅ Facade là **lối tắt**, không phải **tường rào**. Trường hợp đặc biệt được phép đi thẳng.

**❌ 4. Hệ thống con gọi ngược lên facade.** `AudioSourcePool` gọi `AudioService.Instance.OnSourceReleased()` gây phụ thuộc vòng. ✅ Dùng callback hoặc event từ hệ thống con lên.

**❌ 5. Một facade cho cả game.** `GameFacade` bọc audio, save, network, UI… ✅ Mỗi hệ thống con một facade. Nhiều facade có thể dùng lẫn nhau.

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Facade thể hiện nó thế nào |
|---|---|
| **Principle of Least Knowledge / Law of Demeter** | Client chỉ nói chuyện với "bạn thân" (facade), không đi sâu vào `pool.Get().transform.position…` |
| **Loose coupling** | Client không phụ thuộc vào các class nội bộ |
| **Single Responsibility (S)** | Facade chịu trách nhiệm phối hợp. Mỗi class con làm một việc |
| **Layering** | Facade là "cửa ngõ" giữa các tầng kiến trúc |
| **Encapsulation** | Giấu quy trình phức tạp sau một thao tác đơn giản |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

**a) Facade có interface** (`IAudioService`). Thay được để test và đổi backend (Unity Audio / FMOD / Wwise).

**b) Nhiều facade cho các nhóm người dùng.** `AudioService` (cho gameplay), `AudioDebugFacade` (cho tool QA: liệt kê voice đang phát, mute theo group).

**c) Facade phân tầng.** `GameServices` (facade cấp cao) → `AudioService`, `SaveService`, `NetworkService` (facade cấp thấp hơn) → các class chi tiết.

**d) Static facade.** `Audio.Play(sound)`: method static chuyển tiếp tới một instance được đăng ký lúc khởi động. Tiện như Singleton nhưng tách được implementation.

**e) Facade + ScriptableObject API.** `SoundDef.Play(position)` là một method trên chính asset, gọi vào service. Designer gắn vào `UnityEvent` được luôn.

### 12. Related Patterns: phân biệt theo Intent

#### Facade vs Adapter

(Xem chi tiết ở bài 10.) **Facade tạo interface mới, đơn giản hơn, cho cả một hệ thống con.** **Adapter làm cho một object khớp với interface đã có sẵn.** Facade trả lời câu "**quá phức tạp**", Adapter trả lời câu "**không khớp**".

#### Facade vs Mediator: cặp hay bị nhầm

| Tiêu chí | Facade | Mediator |
|---|---|---|
| **Intent** | **Đơn giản hóa** việc **dùng** một hệ thống con từ bên ngoài | **Điều phối** việc các component **nói chuyện với nhau** |
| **Hướng giao tiếp** | **Một chiều**: client → facade → hệ thống con. Hệ thống con không biết facade | **Hai chiều**: component ↔ mediator. Component **biết** mediator và báo cho nó |
| **Các thành phần có biết nhau không?** | Có thể biết nhau, facade không thay đổi điều đó | **Không**: mediator thay thế mọi liên kết trực tiếp giữa chúng |
| **Ví dụ** | `AudioService.PlaySfx()` | `CharacterCreationScreen` điều phối dropdown class, preview, nút Confirm |

#### Facade vs Singleton

Facade thường được truy cập qua Singleton (`AudioManager.Instance`), nhưng đó là **hai quyết định độc lập**. Bạn hoàn toàn có thể có facade **không** phải singleton (truyền qua DI hoặc Inspector), và nên làm vậy nếu có thể.

#### Facade vs Abstract Factory

Abstract Factory có thể được dùng **bên trong** facade để tạo các thành phần hệ thống con theo nền tảng, trong khi facade che giấu việc đó khỏi client.

### 13. Pattern Combination: kết hợp với pattern khác

- **Facade + Singleton / Service Locator:** cách truy cập facade phổ biến nhất trong Unity.
- **Facade + Adapter:** facade gọi các adapter bọc SDK bên thứ ba (`SaveService` → `ISaveStorage` adapter).
- **Facade + Object Pool:** `AudioService` dùng pool AudioSource bên trong.
- **Facade + Abstract Factory:** facade dùng factory để tạo bộ thành phần theo nền tảng.
- **Facade + Observer:** facade phát event cấp cao (`MatchService.PlayerJoined`) thay vì để client nghe hàng chục callback của SDK.
- **Facade + Strategy:** facade chọn strategy nén/mã hóa theo cấu hình.

```mermaid
flowchart TB
    G[Gameplay] --> SV[SaveService - Facade]
    SV --> SER[ISerializer - Strategy]
    SV --> ENC[IEncryptor - Strategy]
    SV --> ST{{ISaveStorage}}
    ST -.-> A1[FileStorage - Adapter]
    ST -.-> A2[SteamCloudStorage - Adapter]
```

---

## Bài tập thực hành

**Bài 1: tự triển khai.** Viết `VfxService` (facade) với `Play(VfxDef def, Vector3 pos, Quaternion rot)` và `PlayAttached(VfxDef def, Transform parent)`. Bên trong: pool theo prefab, giới hạn số instance mỗi loại, tự trả về khi `ParticleSystem` dừng, và tự tắt bớt hiệu ứng khi FPS thấp. Không nhìn code mẫu.

<details>
<summary>Xem gợi ý</summary>

- Dùng lại kiến thức bài 05 (pool, `ParticleSystemStopAction.Callback`).
- "Tự tắt bớt khi FPS thấp" là một quy tắc nội bộ mà client không cần biết. Đó chính là giá trị của facade.

</details>

**Bài 2: refactor.** Dự án có 40 chỗ gọi `PlayerPrefs.SetInt(...)`, `PlayerPrefs.SetString(...)`, `PlayerPrefs.Save()` với key là string viết tay (đã có 3 chỗ gõ sai key). Thiết kế một `SettingsService` facade. Thêm hỗ trợ "khôi phục mặc định" và event `Changed`.

<details>
<summary>Xem gợi ý</summary>

Property có kiểu rõ ràng: `float MusicVolume { get; set; }`, setter ghi vào storage và phát event. Key là hằng số private bên trong facade nên không ai gõ sai được nữa. Storage nên là `ISaveStorage` (adapter) để test.

</details>

**Bài 3: kiểm tra khả năng mở rộng.** Thêm vào `AudioService` khả năng "pause toàn bộ SFX khi mở menu Pause, nhưng nhạc nền và âm thanh UI vẫn chạy". Bạn sửa bao nhiêu file? Nếu không có facade thì sao?

**Bài 4: giải bằng cách khác.** Thay vì facade, viết một **static utility** `AudioUtil.Play(clip, pos, group, ...)` có 10 tham số. So sánh với facade dùng `SoundDef`: ai được quyền chỉnh âm thanh? Sound designer có tự làm được không?

**Bài 5: tìm trong dự án của bạn.** Tìm một hệ thống mà junior trong team hay dùng sai (quên bước, sai thứ tự). Đó là ứng viên tốt cho facade.

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Vì client phải biết nhiều class và lặp lại chuỗi bước phức tạp để dùng một hệ thống con, dễ sai và coupling cao |
| **What** | Một interface đơn giản, cấp cao, đứng trước một hệ thống con phức tạp |
| **How** | Facade giữ tham chiếu tới các class con và phối hợp chúng trong vài method có ý nghĩa. Hệ thống con không biết facade |
| **When** | Hệ thống con phức tạp, dùng ở nhiều nơi, phần lớn chỉ cần vài thao tác phổ biến. **Không** dùng khi hệ thống đã đơn giản hoặc khi facade bắt đầu nhận logic nghiệp vụ |
| **Trade-off** | Được: dễ dùng, ít coupling, một nơi chứa "cách làm đúng". Mất: nguy cơ God Object, ẩn bớt khả năng, thêm một tầng |
