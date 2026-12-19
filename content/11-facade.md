---
title: Facade
slug: facade
kind: pattern
order: 11
stage: Chặng 3 — Tạo và bọc object
category: Structural
difficulty: 1
frequency: Cao
hook: Một cửa vào cho hệ thống phức tạp
tagline: Cung cấp một interface đơn giản cho một hệ thống con phức tạp gồm nhiều class.
unity: AudioManager che AudioSource pool + Mixer + Snapshot; SaveSystem che serialize + mã hóa + file + cloud
---

# Facade Pattern

<div class="key-box">

**Một nút bấm thay cho mười bước.** Client nói "lưu game", facade lo serialize, nén, mã hóa, ghi file tạm, đổi tên, đồng bộ cloud.

**Ví dụ đời thường:** gọi lễ tân khách sạn để đặt bàn, gọi taxi, giặt áo. Bạn không phải tự gọi từng nơi, còn các bộ phận phía sau vẫn làm việc của họ.

</div>

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

Muốn phát một âm thanh "đúng chuẩn", script gameplay phải làm 7 bước:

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

**Gãy ở đâu?**

| Vấn đề | Hậu quả |
|---|---|
| **Client phải biết 5–6 class audio** | Script gameplay nào cũng phụ thuộc pool, limiter, ducker, mixer |
| **7 bước bị copy hàng trăm chỗ** | Chỗ quên mixer group (thanh âm lượng vô tác dụng), chỗ quên trả pool (rò AudioSource) |
| **Đổi cách làm audio** | Sửa hàng trăm file. Chuyển sang FMOD, Wwise thì sao? |
| **Junior khó dùng đúng** | "Phát một âm thanh" mà phải đọc tài liệu 3 trang |

> [!NOTE]
> Mùi code: **nhiều nơi lặp cùng một chuỗi lời gọi** tới nhiều class của một hệ thống con, chỉ để làm một việc đơn giản.

### 2. Solution & Intent: ý tưởng giải quyết

Đặt **một class đứng trước** hệ thống con, có method **theo ngôn ngữ người dùng**: `PlaySfx`, `PlayMusic`, `SetVolume`. Facade **biết** cách phối hợp, client **chỉ biết** facade.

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

**Bản chất:** **không thêm tính năng**, **không giấu hẳn** hệ thống con. Đó là **lối đi tắt** cho 90% trường hợp, 10% đặc biệt vẫn dùng trực tiếp được.

### 3. Applicability: khi nào nên và không nên dùng

<div class="cols">
<div>

**✅ Nên dùng**

- Hệ thống con **phức tạp**, nhưng đa số chỉ cần **vài thao tác**
- **Giảm coupling** với chi tiết nội bộ: audio, save, network, scene
- **Phân tầng** kiến trúc qua một "cửa" rõ ràng
- Bọc **SDK phức tạp**: FMOD, Photon, Firebase

</div>
<div>

**❌ Không nên**

- Hệ thống con **đã đơn giản**
- Facade bắt đầu **ôm nghiệp vụ** ("player chết thì phát nhạc buồn"): đang thành **God Object**
- Client cần **toàn quyền** chỉnh chi tiết

</div>
</div>

> [!TIP]
> Chỉ có 2 class thì thường không cần. Đáng làm khi client phải biết hơn khoảng 3 bước hoặc class, và **quy trình bị lặp**. Dấu hiệu rõ nhất: bạn phải viết tài liệu "cách phát âm thanh đúng".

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
| **Facade** | Biết class nào lo việc gì và phối hợp chúng | `AudioService` |
| **Subsystem** | Làm việc thật, **không biết facade tồn tại** | Pool, `MusicDucker`, `AudioMixer` |
| **Additional Facade** | Tách ra khi facade quá to | `MusicFacade` |
| **Client** | Việc phổ biến qua facade, việc đặc biệt dùng trực tiếp | Script gameplay |

> [!IMPORTANT]
> Mũi tên chỉ đi từ facade vào trong. `AudioSourcePool` gọi ngược `AudioService.Instance` là tạo phụ thuộc vòng.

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
> AudioMixer dùng dB (−80 tới 0), nên thanh trượt 0–1 phải đổi bằng `20 * log10(x)`. Facade giấu kiến thức "nội bộ" này: không ai trong team gameplay phải nhớ.

### 6. Refactoring: từ chuỗi lời gọi lặp lại sang Facade

**Bước 0: tìm chuỗi lặp lại.** `AudioSourcePool.Instance.Get()` có ở 120 chỗ, cùng 6–7 bước, một số chỗ thiếu bước.

**Bước 1: xác định việc phổ biến.** 90% là "phát SFX tại vị trí", 8% là "đổi nhạc nền", 2% đặc biệt. Facade phục vụ 98% đầu.

**Bước 2: tạo facade với đúng các method đó**, bên trong là chuỗi chuẩn đủ bước.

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

<details>
<summary>Có cần interface không? Vì sao tách vào facade?</summary>

- **Interface không bắt buộc.** Intent là **đơn giản hóa**, không phải đa hình. Muốn **thay được** (test, hoặc sang FMOD) thì thêm `IAudioService`.
- **Vì sao tách:** "cách phát âm thanh đúng chuẩn" là **một tri thức**, nên nằm **ở một chỗ**. Thêm bước "tắt tiếng khi pause" thì sửa một file, không phải 120.

</details>

**Bước 4: giữ lối đi cho trường hợp đặc biệt.** Tiếng động cơ xe (loop, đổi pitch) vẫn dùng `AudioSource` trực tiếp, hoặc thêm `AcquireLoop(def)` trả về handle. **Đừng cố bọc mọi thứ.**

**Bước 5: chuyển sang FMOD.** Viết lại bên trong `AudioService` (hoặc `FmodAudioService : IAudioService`). 120 file gameplay không đổi.

### 7. Examples: ví dụ minh họa

#### Ví dụ cơ bản: Save System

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

#### Ví dụ thực tế 1: chuyển scene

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

#### Ví dụ thực tế 2: che network SDK

`MatchService` có `CreateRoom()`, `JoinRandom()`, `Leave()`, `OnPlayerJoined`, che hàng chục class của Netcode for GameObjects, Photon hay Mirror. Team gameplay chỉ học `MatchService`.

#### Có sẵn trong Unity

- `SceneManager.LoadScene`: che việc load, unload, kích hoạt scene
- `Physics.Raycast`: API gọn phía trên engine PhysX
- `JsonUtility.ToJson`: che bộ serializer của Unity

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **Dễ dùng**: một method thay một chuỗi bước | Dễ thành **God Object** nếu nhồi mọi thứ |
| Client không phụ thuộc chi tiết nội bộ | **Ẩn bớt khả năng**, việc đặc biệt phải "đi cửa sau" |
| **Một nơi** chứa "cách làm đúng" | Thêm một tầng khi debug |
| Dễ thay hệ thống con (Unity Audio sang FMOD) | Dùng như Singleton thì mang theo mọi nhược điểm của nó |
| Phân tầng rõ ràng | |

### 9. Common Mistakes: lỗi thường gặp

<details>
<summary>1. Facade thành God Object</summary>

`AudioManager` dần có `OnPlayerDied()`, `OnLevelComplete()`, `UpdateUI()`, `SaveSettings()`… ✅ Facade chỉ lo **hệ thống con của nó**. Logic "khi nào phát gì" thuộc về gameplay (hoặc observer).

</details>

<details>
<summary>2. Facade chuyển tiếp 1:1 mọi method của hệ thống con</summary>

`AudioFacade.SetPitch()`, `SetSpatialBlend()`, `SetRolloff()`… chỉ là lớp vỏ mỏng, không đơn giản hóa gì. ✅ Facade gom **nhiều bước** thành **một thao tác có ý nghĩa**.

</details>

<details>
<summary>3. Cấm tuyệt đối việc dùng hệ thống con trực tiếp</summary>

Lúc đó facade phải bọc mọi tùy chọn, ngày càng phình to. ✅ Facade là **lối tắt**, không phải **tường rào**. Trường hợp đặc biệt được phép đi thẳng.

</details>

<details>
<summary>4. Hệ thống con gọi ngược lên facade</summary>

`AudioSourcePool` gọi `AudioService.Instance.OnSourceReleased()` gây phụ thuộc vòng. ✅ Dùng callback hoặc event từ hệ thống con lên.

</details>

<details>
<summary>5. Một facade cho cả game</summary>

`GameFacade` bọc audio, save, network, UI… ✅ Mỗi hệ thống con một facade. Nhiều facade có thể dùng lẫn nhau.

</details>

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Thể hiện ở Facade |
|---|---|
| **Law of Demeter** | Client chỉ nói chuyện với facade, không đi sâu `pool.Get().transform.position…` |
| **Loose coupling** | Client không phụ thuộc class nội bộ |
| **Single Responsibility** | Facade lo phối hợp, mỗi class con một việc |
| **Layering** | Cửa ngõ giữa các tầng |
| **Encapsulation** | Giấu quy trình phức tạp sau một thao tác |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

<details>
<summary>a) Facade có interface</summary>

(`IAudioService`). Thay được để test và đổi backend (Unity Audio / FMOD / Wwise).

</details>

<details>
<summary>b) Nhiều facade cho các nhóm người dùng</summary>

`AudioService` (cho gameplay), `AudioDebugFacade` (cho tool QA: liệt kê voice đang phát, mute theo group).

</details>

<details>
<summary>c) Facade phân tầng</summary>

`GameServices` (facade cấp cao) → `AudioService`, `SaveService`, `NetworkService` (facade cấp thấp hơn) → các class chi tiết.

</details>

<details>
<summary>d) Static facade</summary>

`Audio.Play(sound)`: method static chuyển tiếp tới một instance được đăng ký lúc khởi động. Tiện như Singleton nhưng tách được implementation.

</details>

<details>
<summary>e) Facade + ScriptableObject API</summary>

`SoundDef.Play(position)` là một method trên chính asset, gọi vào service. Designer gắn vào `UnityEvent` được luôn.

</details>

### 12. Related Patterns: phân biệt theo Intent

#### Facade vs Mediator: cặp hay bị nhầm

| | Facade | Mediator |
|---|---|---|
| **Intent** | **Đơn giản hóa** việc **dùng** hệ thống con từ ngoài | **Điều phối** các component **nói chuyện với nhau** |
| **Hướng** | **Một chiều**, hệ thống con không biết facade | **Hai chiều**, component biết và báo cho mediator |
| **Thành phần biết nhau?** | Có thể, facade không đổi điều đó | **Không**, mediator thay mọi liên kết trực tiếp |
| **Ví dụ** | `AudioService.PlaySfx()` | `CharacterCreationScreen` điều phối dropdown, preview, nút Confirm |

#### Các pattern khác

| Pattern | Khác Facade ở đâu |
|---|---|
| **Adapter** | Làm một object **khớp** với interface đã có. Facade tạo interface mới cho thứ **quá phức tạp** ([bài 10](adapter.html)) |
| **Singleton** | Là cách *truy cập*, **quyết định độc lập**. Facade truyền qua DI hoặc Inspector thì tốt hơn |
| **Abstract Factory** | Có thể nằm **bên trong** facade để tạo thành phần theo nền tảng |

### 13. Pattern Combination: kết hợp với pattern khác

| Kết hợp | Để làm gì |
|---|---|
| **+ Singleton / Service Locator** | Cách truy cập facade phổ biến nhất trong Unity |
| **+ Adapter** | Gọi các adapter bọc SDK (`ISaveStorage`) |
| **+ Object Pool** | `AudioService` dùng pool AudioSource |
| **+ Abstract Factory** | Tạo bộ thành phần theo nền tảng |
| **+ Observer** | Phát event cấp cao (`PlayerJoined`) thay cho hàng chục callback SDK |
| **+ Strategy** | Chọn cách nén, mã hóa theo cấu hình |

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

**Bài 1: tự triển khai.** `VfxService` có `Play(VfxDef def, Vector3 pos, Quaternion rot)` và `PlayAttached(VfxDef def, Transform parent)`. Bên trong: pool theo prefab, giới hạn số instance, tự trả về khi `ParticleSystem` dừng, tự bớt hiệu ứng khi FPS thấp.

<details>
<summary>Xem gợi ý</summary>

- Dùng lại bài 05 (pool, `ParticleSystemStopAction.Callback`).
- "Bớt hiệu ứng khi FPS thấp" là quy tắc nội bộ client không cần biết. Đó chính là giá trị của facade.

</details>

**Bài 2: refactor.** 40 chỗ gọi `PlayerPrefs.SetInt(...)`, `SetString(...)`, `Save()` với key viết tay (3 chỗ gõ sai). Thiết kế `SettingsService`, thêm "khôi phục mặc định" và event `Changed`.

<details>
<summary>Xem gợi ý</summary>

Property có kiểu: `float MusicVolume { get; set; }`, setter ghi storage và phát event. Key là hằng số private nên không ai gõ sai nữa. Storage nên là `ISaveStorage` (adapter) để test.

</details>

**Bài 3: mở rộng.** Mở menu Pause thì dừng SFX, nhưng nhạc nền và âm thanh UI vẫn chạy. Sửa bao nhiêu file? Nếu không có facade thì sao?

**Bài 4: giải cách khác.** Viết static `AudioUtil.Play(clip, pos, group, ...)` 10 tham số. So với facade dùng `SoundDef`: sound designer có tự chỉnh được không?

**Bài 5: dự án của bạn.** Hệ thống nào junior hay dùng sai (quên bước, sai thứ tự)? Đó là ứng viên tốt cho facade.

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Client phải biết nhiều class và lặp chuỗi bước phức tạp để dùng một hệ thống con |
| **What** | Một interface đơn giản, cấp cao, đứng trước hệ thống con phức tạp |
| **How** | Facade phối hợp các class con trong vài method có ý nghĩa. Hệ thống con không biết facade |
| **When** | Hệ thống phức tạp, dùng nhiều nơi, đa số chỉ cần vài thao tác. Không dùng khi đã đơn giản |
| **Trade-off** | Được: dễ dùng, ít coupling, một nơi chứa "cách làm đúng". Mất: dễ thành God Object, ẩn bớt khả năng |
