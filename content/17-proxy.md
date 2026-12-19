---
title: Proxy
slug: proxy
kind: pattern
order: 17
stage: Chặng 5 — Bộ GoF còn lại
stageNote: Ít gặp hơn hoặc hơi chuyên biệt, nhưng gặp đúng bài toán thì rất đáng giá. Phần lớn bạn đã dùng gián tiếp qua Unity và .NET.
category: Structural
difficulty: 2
frequency: Trung bình
hook: Vật thay thế kiểm soát truy cập
tagline: Cung cấp một vật thay thế (placeholder) cho object khác để kiểm soát việc truy cập tới nó.
unity: Lazy load asset bằng Addressables, cache kết quả gọi server, kiểm tra quyền, giới hạn tần suất gọi API
---

# Proxy Pattern

<div class="key-box">

**Người gác cổng có cùng gương mặt.** Proxy trông giống hệt object thật (cùng interface), nhưng đứng chắn phía trước để quyết định **khi nào, ai, có được** chạm tới nó.

**Ví dụ đời thường:** thẻ ngân hàng là proxy của tài khoản. Thẻ kiểm tra PIN, hạn mức, ghi log trước khi tiền thật được chuyển.

</div>

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

**Bộ sưu tập 300 nhân vật**, mỗi model 3D 20–50MB, màn hình hiện danh sách tất cả:

```csharp
public class CharacterGallery : MonoBehaviour
{
    [SerializeField] private CharacterModel[] allModels;   // 300 prefab tham chiếu trực tiếp

    void Start()
    {
        foreach (var m in allModels)
            CreateCard(m);       // ❌ tham chiếu trực tiếp → TẤT CẢ model bị load vào RAM khi mở scene
    }
}
```

Mở mất 15 giây, RAM lên 6GB, trong khi chỉ **nhìn thấy** khoảng 8 thẻ và **xoay xem** 1 nhân vật.

Chuyện khác: `LeaderboardService.GetTop100()` gọi server mỗi lần mở màn hình. Mở 10 lần một phút là 10 request.

**Gãy ở đâu?**

| Vấn đề | Hậu quả |
|---|---|
| **Khởi tạo đắt quá sớm** | Load mọi model dù chỉ dùng vài cái |
| **Gọi lặp tài nguyên đắt** | Hỏi server dữ liệu chưa đổi |
| **Không có chỗ đặt kiểm soát** | Thêm cache, quyền, giới hạn là sửa object thật hoặc mọi nơi gọi |
| **Client phải lo chi tiết** | Nơi nào cũng tự hỏi "đã load chưa?" |

> [!NOTE]
> Mùi code: object **tốn kém** hoặc **nhạy cảm** bị truy cập trực tiếp, và bạn muốn **chen một lớp kiểm soát** mà không sửa object lẫn client.

### 2. Solution & Intent: ý tưởng giải quyết

1. **Proxy có cùng interface** với object thật (*Real Subject*).
2. Proxy **giữ hoặc tự tạo object thật**, **kiểm soát** rồi mới chuyển tiếp.
3. Client chỉ biết interface, **không biết** mình đang cầm proxy.

```mermaid
sequenceDiagram
    participant C as Client
    participant P as Proxy
    participant R as Real Subject (tốn kém)
    C->>P: GetTop100()
    alt có cache và còn hạn
        P-->>C: trả cache (không gọi server)
    else chưa có / hết hạn
        P->>R: GetTop100()
        R-->>P: dữ liệu
        P->>P: lưu cache
        P-->>C: dữ liệu
    end
```

**Bản chất:** không thêm tính năng nghiệp vụ, mà thêm **chính sách truy cập**: *khi nào* tạo, *được phép* không, *cần gọi thật* không.

#### Các loại Proxy phổ biến

| Loại | Kiểm soát điều gì | Ví dụ |
|---|---|---|
| **Virtual** | **Trì hoãn** khởi tạo tới khi cần | Model, audio load khi cần (Addressables) |
| **Caching** | **Lưu kết quả**, khỏi gọi lại | Leaderboard, config, pathfinding |
| **Protection** | **Kiểm tra quyền** | Lệnh cheat chỉ cho tài khoản dev |
| **Remote** | Đại diện object **ở máy khác** | Gọi RPC thực chất là gửi gói tin |
| **Smart Reference / Logging** | Đếm tham chiếu, log, đo thời gian | Hết người dùng asset thì tự `Release` |
| **Rate-limiting** | Giới hạn tần suất | Chặn spam analytics, nút mua |

### 3. Applicability: khi nào nên và không nên dùng

<div class="cols">
<div>

**✅ Nên dùng**

- Object **đắt để tạo** và **không phải lúc nào cũng cần**
- **Kiểm soát truy cập**: quyền, tần suất, đăng nhập
- **Cache** kết quả đắt: mạng, đĩa, tính toán
- Object **ở xa** nhưng muốn dùng như cục bộ
- Thêm **log, đo đạc** mà không sửa service

</div>
<div>

**❌ Không nên**

- Object **rẻ**
- Logic kiểm soát **là nghiệp vụ** ("không đủ tiền thì không mua được" thuộc về Shop)
- Cần **thêm hành vi nghiệp vụ**, chồng nhiều lớp: đó là **Decorator**

</div>
</div>

> [!TIP]
> Chỉ 1–2 chỗ cần lazy load thì `Lazy<T>` hoặc `if (_model == null) _model = Load();` là đủ. Proxy đáng giá khi chính sách phải **nhất quán ở nhiều nơi** và client **không nên biết**.

---

## Giai đoạn 2 — How

### 4. Structure: cấu trúc tổng quát

```mermaid
classDiagram
    class ISubject {
        <<interface>>
        +Request()
    }
    class RealSubject {
        +Request()
    }
    class Proxy {
        -RealSubject real
        +Request()
        -CheckAccess() bool
        -LogAccess()
    }
    class Client
    Client --> ISubject
    ISubject <|.. RealSubject
    ISubject <|.. Proxy
    Proxy o--> RealSubject : kiểm soát, có thể tự tạo
    note for Proxy "Request() {\n  if (CheckAccess()) {\n    real ??= new RealSubject();\n    real.Request();\n    LogAccess();\n  }\n}"
```

| Vai trò | Trách nhiệm | Trong ví dụ |
|---|---|---|
| **Subject** | Interface chung | `ILeaderboard`, `ICharacterVisual` |
| **Real Subject** | Làm việc thật, tốn kém hoặc nhạy cảm | `HttpLeaderboard`, model 3D |
| **Proxy** | Cùng interface, **kiểm soát** rồi chuyển tiếp | `CachedLeaderboard`, `AddressableCharacterVisual` |
| **Client** | Chỉ biết interface | UI leaderboard, gallery |

**Khác Decorator:** proxy thường **tự quản lý vòng đời** object thật, còn decorator **nhận** object có sẵn từ client.

### 5. Implementation: triển khai trong Unity

#### A. Caching Proxy cho service gọi server

```csharp
public interface ILeaderboard
{
    System.Threading.Tasks.Task<IReadOnlyList<Entry>> GetTopAsync(int count);
    System.Threading.Tasks.Task SubmitAsync(long score);
}

// Real Subject: gọi server thật
public class HttpLeaderboard : ILeaderboard
{
    public async System.Threading.Tasks.Task<IReadOnlyList<Entry>> GetTopAsync(int count)
    { /* UnityWebRequest... */ await System.Threading.Tasks.Task.Delay(800); return new List<Entry>(); }
    public async System.Threading.Tasks.Task SubmitAsync(long score) { /* POST */ await System.Threading.Tasks.Task.Delay(300); }
}

// Proxy: cache + chống gọi trùng đồng thời
public class CachedLeaderboard : ILeaderboard
{
    private readonly ILeaderboard _real;
    private readonly float _ttlSeconds;
    private IReadOnlyList<Entry> _cache;
    private int _cachedCount;
    private float _cachedAt = float.NegativeInfinity;
    private System.Threading.Tasks.Task<IReadOnlyList<Entry>> _inFlight;   // request đang chạy

    public CachedLeaderboard(ILeaderboard real, float ttlSeconds = 60f) { _real = real; _ttlSeconds = ttlSeconds; }

    public System.Threading.Tasks.Task<IReadOnlyList<Entry>> GetTopAsync(int count)
    {
        bool fresh = _cache != null && _cachedCount >= count && Time.realtimeSinceStartup - _cachedAt < _ttlSeconds;
        if (fresh) return System.Threading.Tasks.Task.FromResult(_cache);
        return _inFlight ??= FetchAsync(count);    // 5 màn hình hỏi cùng lúc → chỉ 1 request
    }

    private async System.Threading.Tasks.Task<IReadOnlyList<Entry>> FetchAsync(int count)
    {
        try
        {
            _cache = await _real.GetTopAsync(count);
            _cachedCount = count;
            _cachedAt = Time.realtimeSinceStartup;
            return _cache;
        }
        finally { _inFlight = null; }
    }

    public async System.Threading.Tasks.Task SubmitAsync(long score)
    {
        await _real.SubmitAsync(score);
        _cache = null;                              // dữ liệu đã đổi → xóa cache (invalidation)
    }
}

// Lắp ráp ở một chỗ. Client chỉ thấy ILeaderboard.
// ILeaderboard board = new CachedLeaderboard(new HttpLeaderboard(), ttlSeconds: 60);
```

> [!NOTE]
> `await` trên main thread của Unity sẽ tiếp tục trên main thread (`UnitySynchronizationContext`), nên đọc `Time.realtimeSinceStartup` sau đó là an toàn. Muốn nhanh hơn, dùng **UniTask** hoặc `Awaitable` (Unity 2023.1+).

#### B. Virtual Proxy cho asset nặng (Addressables)

```csharp
using UnityEngine.AddressableAssets;
using UnityEngine.ResourceManagement.AsyncOperations;

public interface ICharacterVisual
{
    string Name { get; }
    Sprite Thumbnail { get; }                                   // nhẹ, luôn có sẵn
    System.Threading.Tasks.Task<GameObject> SpawnModelAsync(Transform parent);   // nặng
    void ReleaseModel();
}

// Proxy: chỉ giữ "địa chỉ" của model; load khi thực sự cần, giải phóng khi không dùng
public class AddressableCharacterVisual : ICharacterVisual
{
    private readonly AssetReferenceGameObject _modelRef;
    private GameObject _instance;

    public string Name { get; }
    public Sprite Thumbnail { get; }

    public AddressableCharacterVisual(string name, Sprite thumb, AssetReferenceGameObject modelRef)
    { Name = name; Thumbnail = thumb; _modelRef = modelRef; }

    public async System.Threading.Tasks.Task<GameObject> SpawnModelAsync(Transform parent)
    {
        if (_instance != null) return _instance;
        AsyncOperationHandle<GameObject> h = _modelRef.InstantiateAsync(parent);   // load + instantiate
        _instance = await h.Task;
        return _instance;
    }

    public void ReleaseModel()
    {
        if (_instance == null) return;
        _modelRef.ReleaseInstance(_instance);     // trả lại bộ nhớ; asset được unload khi không còn ai dùng
        _instance = null;
    }
}
```

```csharp
// Client: gallery hiện 300 thẻ bằng thumbnail (nhẹ). Chỉ khi bấm vào một thẻ mới load model 3D.
public class CharacterInspector : MonoBehaviour
{
    [SerializeField] private Transform stage;
    private ICharacterVisual _current;

    public async void Show(ICharacterVisual visual)
    {
        _current?.ReleaseModel();                 // giải phóng model cũ
        _current = visual;
        await visual.SpawnModelAsync(stage);
    }
}
```

Gallery mở **tức thì**, RAM chỉ chứa thumbnail và 1 model đang xem.

> [!WARNING]
> **Tham chiếu prefab trực tiếp trong Inspector thì asset load cùng scene.** `AssetReference` là "proxy" thay cho tham chiếu cứng đó, và thường là thay đổi hiệu quả nhất khi tối ưu bộ nhớ.

#### C. Protection Proxy cho lệnh cheat

```csharp
public interface ICheatService { void GiveGold(int amount); void Teleport(Vector3 pos); void GodMode(bool on); }

public class CheatService : ICheatService { /* làm thật */ public void GiveGold(int a) { } public void Teleport(Vector3 p) { } public void GodMode(bool on) { } }

public class ProtectedCheatService : ICheatService
{
    private readonly ICheatService _real; private readonly IAuth _auth;
    public ProtectedCheatService(ICheatService real, IAuth auth) { _real = real; _auth = auth; }

    private bool Allowed(string cmd)
    {
        if (Debug.isDebugBuild || _auth.HasRole("developer")) return true;
        Debug.LogWarning($"Cheat '{cmd}' bị chặn cho tài khoản {_auth.UserId}");
        return false;
    }
    public void GiveGold(int a)        { if (Allowed(nameof(GiveGold))) _real.GiveGold(a); }
    public void Teleport(Vector3 p)    { if (Allowed(nameof(Teleport))) _real.Teleport(p); }
    public void GodMode(bool on)       { if (Allowed(nameof(GodMode)))  _real.GodMode(on); }
}
```

> [!CAUTION]
> **Proxy phía client không phải bảo mật.** Người chơi có thể sửa file hoặc bộ nhớ. Quyền với thứ quan trọng (tiền, vật phẩm trả phí) **phải kiểm tra ở server**. Proxy chỉ ngăn **lỗi vô tình**.

### 6. Refactoring: từ truy cập trực tiếp sang Proxy

**Bước 0: đo.** Memory Profiler: 300 model load khi mở gallery. Network log: leaderboard bị gọi 10 lần mỗi phút.

**Bước 1: trích interface** từ những gì client dùng, client chuyển sang interface. **Chưa đổi hành vi.**

**Bước 2: viết proxy cùng interface**, thêm chính sách (cache, lazy, quyền).

**Bước 3: cắm proxy ở nơi lắp ráp**, không phải ở client:

<div class="ba">
<div class="before">
<div class="ba-title">Before: client gọi trực tiếp</div>

```csharp
// LeaderboardScreen.cs
var http = new HttpLeaderboard();
var top = await http.GetTopAsync(100);
// mở 10 lần → 10 request

// Gallery: [SerializeField] CharacterModel[] all;
// → load cả 300 model
```

</div>
<div class="after">
<div class="ba-title">After: proxy được cắm ở một chỗ</div>

```csharp
// Bootstrap.cs (một chỗ duy nhất)
ILeaderboard board =
  new CachedLeaderboard(new HttpLeaderboard(), 60);

// LeaderboardScreen.cs: không đổi gì ngoài kiểu
var top = await board.GetTopAsync(100);

// Gallery: ICharacterVisual[] (AssetReference)
```

</div>
</div>

<details>
<summary>Vì sao cần interface và class riêng?</summary>

- **Interface** để proxy **thay được** object thật mà client không nhận ra.
- **Class riêng:** `HttpLeaderboard` chỉ lo nói chuyện với server, cache **bật/tắt** được khi debug, dùng lại được cho service khác, và **xếp chồng** được: `Logging(Cached(Http))`.

</details>

**Bước 4: đo lại.** Chỉ còn thumbnail và một model. Leaderboard tối đa 1 request/phút.

### 7. Examples: ví dụ minh họa

#### Ví dụ cơ bản: khởi tạo nặng thì để sau

```csharp
public interface IPathGraph { List<Vector3> FindPath(Vector3 a, Vector3 b); }
public class NavGraph : IPathGraph { public NavGraph() { /* build graph 2 giây */ } public List<Vector3> FindPath(Vector3 a, Vector3 b) => new(); }

public class LazyPathGraph : IPathGraph
{
    private NavGraph _real;
    public List<Vector3> FindPath(Vector3 a, Vector3 b) => (_real ??= new NavGraph()).FindPath(a, b);
}
// Hoặc dùng sẵn System.Lazy<T>: private readonly Lazy<NavGraph> _g = new(() => new NavGraph());
```

#### Ví dụ thực tế 1: đếm số người dùng asset

```csharp
public class SharedAudioBank
{
    private readonly AssetReference _ref; private int _users; private AsyncOperationHandle<AudioClip> _h;
    public SharedAudioBank(AssetReference r) => _ref = r;
    public async System.Threading.Tasks.Task<AudioClip> AcquireAsync()
    {
        if (_users++ == 0) _h = _ref.LoadAssetAsync<AudioClip>();
        return await _h.Task;
    }
    public void Release() { if (--_users == 0) Addressables.Release(_h); }   // người cuối cùng rời đi → unload
}
```

#### Ví dụ thực tế 2: Remote proxy trong networking

Trong Netcode for GameObjects, gọi method `[Rpc(SendTo.Server)]` (bản cũ: `[ServerRpc]`) trên client **không chạy tại chỗ** mà gửi tham số cho server chạy. Object ở xa được dùng *như thể* ở cục bộ.

#### Có sẵn trong Unity / .NET

- **`AssetReference`**: đại diện cho asset chưa load
- **`System.Lazy<T>`**: virtual proxy dạng generic
- **Fake null của `UnityEngine.Object`**: object C# là "vỏ" của object native C++. Native bị `Destroy` thì vỏ vẫn còn, nhưng `== null` trả về `true`. Vì vậy `?.` không đáng tin với object Unity

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **Kiểm soát** mà client không biết | **Chậm lần đầu** (lazy), **dữ liệu cũ** (cache) |
| **Lazy load** giảm thời gian load, RAM | **Cache invalidation** khó |
| Thêm chính sách không sửa object thật (OCP) | Thêm class và tầng gián tiếp |
| Quản lý **vòng đời** object thật | Async làm API phức tạp hơn |
| **Xếp chồng** được | Hiệu năng không đều làm client bất ngờ |

### 9. Common Mistakes: lỗi thường gặp

<details>
<summary>1. Cache không bao giờ bị xóa</summary>

Người chơi nộp điểm mới nhưng leaderboard vẫn hiện điểm cũ suốt phiên. ✅ Xác định rõ **khi nào cache hết hạn** (TTL) và **sự kiện nào làm cache sai** (submit thì xóa).

</details>

<details>
<summary>2. Lazy load đồng bộ trên main thread</summary>

`Addressables.LoadAssetAsync(...).WaitForCompletion()` trong lúc gameplay gây khựng hình. ✅ Load bất đồng bộ, hiện placeholder, hoặc **pre-load** trước khi cần.

</details>

<details>
<summary>3. Gọi trùng khi đang load</summary>

5 nơi cùng yêu cầu model lúc chưa load xong → 5 lần load. ✅ Lưu `Task` đang chạy (`_inFlight`) và trả cùng một task.

</details>

<details>
<summary>4. Quên giải phóng (Addressables)</summary>

`LoadAssetAsync` mà không `Release` → asset ở lại bộ nhớ mãi. ✅ Mỗi lần Load/Instantiate phải có Release tương ứng. Proxy là nơi lý tưởng để đảm bảo điều đó.

</details>

<details>
<summary>5. Dùng protection proxy phía client như biện pháp bảo mật</summary>

✅ Kiểm tra thật sự ở server.

</details>

<details>
<summary>6. Proxy thay đổi ngữ nghĩa</summary>

Proxy cache trả về **cùng một list** cho mọi người gọi, rồi một client sửa list đó thì mọi client khác thấy dữ liệu bị sửa. ✅ Trả về `IReadOnlyList` hoặc bản copy.

</details>

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Thể hiện ở Proxy |
|---|---|
| **Open/Closed** | Thêm chính sách mà không sửa real subject |
| **Single Responsibility** | Real subject lo nghiệp vụ, proxy lo truy cập |
| **Liskov Substitution** | Proxy thay được real subject |
| **Dependency Inversion** | Client phụ thuộc interface nên cắm proxy được |
| **Lazy evaluation** | Chỉ trả chi phí khi thật sự cần |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

<details>
<summary>a) Virtual / Caching / Protection / Remote / Smart reference / Logging / Rate-limit</summary>

Xem bảng ở mục 2.

</details>

<details>
<summary>b) Proxy bằng <code>Lazy&lt;T&gt;</code> hoặc <code>??=</code></summary>

Nhẹ nhất. Không cần class riêng khi chỉ dùng ở một chỗ.

</details>

<details>
<summary>c) Dynamic proxy (sinh lúc runtime)</summary>

Các thư viện như Castle DynamicProxy hoặc `System.Reflection.DispatchProxy` tạo proxy cho **bất kỳ interface nào** để thêm log, transaction, retry. Dùng nhiều trong backend .NET. Trong Unity ít gặp, và gặp hạn chế với IL2CPP vì không sinh code được lúc runtime.

</details>

<details>
<summary>d) Placeholder / Impostor</summary>

Hiển thị một **vật thay thế rẻ** trong lúc object thật đang load: thẻ xám nhấp nháy (skeleton UI), model low-poly, ảnh mờ. Đây là "virtual proxy cho hình ảnh". **LOD** và **impostor billboard** cho cây ở xa cùng tinh thần đó.

</details>

<details>
<summary>e) Copy-on-write proxy</summary>

Proxy cho đọc trên dữ liệu chung, và chỉ copy khi có thao tác ghi.

</details>

### 12. Related Patterns: phân biệt theo Intent

#### Proxy vs Decorator

| | Proxy | Decorator |
|---|---|---|
| **Intent** | **Kiểm soát truy cập** | **Thêm hành vi** |
| **Object thật** | Proxy thường **tự tạo, tự quản lý** | **Client** tạo rồi đưa vào |
| **Client biết không?** | Thường **không** | Client **chủ động** bọc |
| **Số lớp** | Thường **một** | Thường **nhiều** |
| **Bỏ lớp vỏ đi** | Có thể **sai** (load sớm, spam server) | Vẫn **đúng**, chỉ mất tính năng |
| **Ví dụ** | `CachedLeaderboard`, `AssetReference` | `FireRoundsDecorator`, `LoggingLeaderboard` |

> [!NOTE]
> "Logging" có tài liệu xếp vào Proxy, có tài liệu xếp vào Decorator. Cấu trúc giống hệt nhau, nên hãy hỏi **Intent**: đang *kiểm soát* hay *bổ sung*?

#### Các pattern khác

| Pattern | Khác Proxy ở đâu |
|---|---|
| **Adapter** | **Đổi interface**. Proxy **giữ nguyên** |
| **Facade** | Interface **mới, gọn hơn** cho **nhiều** object. Proxy cùng interface với **một** object |
| **Flyweight** | Là dữ liệu dùng chung. Smart reference proxy có thể **đếm người dùng** nó để giải phóng |
| **Singleton / Service Locator** | Là cách client **nhận** service, nhờ đó nhận proxy mà không biết |

### 13. Pattern Combination: kết hợp với pattern khác

| Kết hợp | Để làm gì |
|---|---|
| **+ Decorator** | `Logging(Cached(Http))` |
| **+ Factory** | Factory quyết định trả object thật hay proxy |
| **+ Flyweight** | Đếm tham chiếu tới tài nguyên dùng chung |
| **+ Adapter** | Remote proxy bọc SDK mạng đã adapter hóa |
| **+ Observer** | Phát `Loaded` để UI thay placeholder |
| **+ Object Pool** | "Giải phóng" là trả về pool thay vì hủy |

```mermaid
flowchart LR
    UI[LeaderboardScreen] --> I{{ILeaderboard}}
    I -.-> LOG["LoggingLeaderboard<br/>(Decorator)"]
    LOG --> CACHE["CachedLeaderboard<br/>(Caching Proxy)"]
    CACHE --> RL["RateLimitedLeaderboard<br/>(Protection Proxy)"]
    RL --> HTTP["HttpLeaderboard<br/>(Real Subject)"]
```

---

## Bài tập thực hành

**Bài 1: tự triển khai.** `IConfigService { Task<GameConfig> GetAsync(); }` tải JSON từ server (giả lập 1 giây). Viết `CachedConfigService` (cache theo phiên) và `FallbackConfigService` (server lỗi thì trả config mặc định trong `Resources`).

<details>
<summary>Xem gợi ý</summary>

- `FallbackConfigService` là proxy hay decorator? Lập luận theo Intent.
- `Cached(Fallback(Http))` hay `Fallback(Cached(Http))`? Khác nhau khi server lỗi ở lần đầu.

</details>

**Bài 2: refactor.** 50 level, mỗi level tham chiếu thẳng `LevelData` SO chứa ảnh 4K và prefab. Dùng proxy để chỉ load khi chọn level.

<details>
<summary>Xem gợi ý</summary>

Tách thành `LevelSummary` (tên, thumbnail, số sao, tham chiếu trực tiếp) và `AssetReferenceT<LevelContent>` (nặng, load khi bấm Play). `ILevel` có `Summary` và `LoadContentAsync()`.

</details>

**Bài 3: mở rộng.** Thêm vào `CachedLeaderboard`: (a) cache theo **từng `count`**; (b) **offline** thì trả cache cũ kèm cờ `IsStale`. Client có phải đổi không?

**Bài 4: giải cách khác.** Làm cache **ngay trong `HttpLeaderboard`**. Muốn tắt cache khi debug, hoặc test logic cache mà không gọi mạng, thì cách nào dễ hơn?

**Bài 5: dự án của bạn.** Mở **Memory Profiler** ở menu chính. Asset nặng nào bị load dù chưa cần? Service nào bị gọi lặp với cùng dữ liệu?

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Truy cập trực tiếp object đắt hoặc nhạy cảm gây load sớm, gọi lặp, không có chỗ đặt kiểm soát |
| **What** | Vật thay thế cùng interface, đứng trước object thật để kiểm soát truy cập |
| **How** | Giữ hoặc tạo real subject, áp chính sách (lazy, cache, quyền) rồi chuyển tiếp |
| **When** | Object đắt và không luôn cần, cần cache, kiểm tra quyền, object ở xa. Không dùng cho object rẻ |
| **Trade-off** | Được: kiểm soát mà client không biết. Mất: chậm lần đầu, dữ liệu cũ, cache invalidation khó |
