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
tagline: Cung cấp một vật thay thế (placeholder) cho object khác để kiểm soát việc truy cập tới nó.
unity: Lazy load asset bằng Addressables, cache kết quả gọi server, kiểm tra quyền, giới hạn tần suất gọi API
---

# Proxy Pattern

> **Intent:** Cung cấp một **vật thay thế (surrogate/placeholder)** cho một object khác để **kiểm soát việc truy cập** tới object đó.

<div class="key-box">

**Một câu để nhớ:** *"Người gác cổng có cùng gương mặt." Proxy trông giống hệt object thật (cùng interface), nhưng đứng chắn phía trước để quyết định **khi nào, ai, có được** chạm tới object thật hay không.*

**Ẩn dụ đời thường:** Thẻ ngân hàng là proxy của tài khoản. Bạn dùng thẻ để thanh toán *như thể* dùng tiền mặt, nhưng thẻ kiểm tra PIN, kiểm tra hạn mức, ghi log giao dịch trước khi tiền thật được chuyển.

</div>

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

Game có **bộ sưu tập 300 nhân vật**, mỗi nhân vật có model 3D chất lượng cao (20–50MB mỗi cái). Màn hình bộ sưu tập hiện **danh sách tất cả** nhân vật.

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

Hậu quả: mở màn hình mất 15 giây, RAM vọt lên 6GB, crash trên máy yếu. Trong khi người chơi chỉ **nhìn thấy** khoảng 8 thẻ cùng lúc, và chỉ **xoay xem** 1 nhân vật.

Một vấn đề khác: `LeaderboardService.GetTop100()` gọi server mỗi lần màn hình leaderboard mở. Người chơi mở và đóng 10 lần trong một phút, thành 10 request, server bị rate-limit, và chi phí backend tăng.

**Code thông thường gãy ở đâu?**

| Vấn đề | Hậu quả thực tế |
|---|---|
| **Khởi tạo tốn kém xảy ra quá sớm** | Load mọi model dù chỉ dùng vài cái → thời gian load lâu, RAM cao |
| **Gọi tài nguyên đắt đỏ lặp lại** | Gọi server cho dữ liệu chưa đổi |
| **Không có chỗ để đặt kiểm soát** | Muốn thêm cache, kiểm tra quyền, giới hạn tần suất → phải sửa object thật hoặc sửa mọi nơi gọi |
| **Client phải lo chi tiết** | Mọi nơi dùng model phải tự kiểm tra "đã load chưa? chưa thì load, chờ, rồi mới dùng" |

> [!NOTE]
> Mùi code cần nhận ra: một object **tốn kém** (bộ nhớ, thời gian, mạng) hoặc **nhạy cảm** (cần quyền) bị truy cập trực tiếp. Bạn muốn **chen một lớp kiểm soát** vào giữa mà **không** sửa object đó và **không** sửa client.

### 2. Solution & Intent: ý tưởng giải quyết

1. Tạo class **Proxy có cùng interface** với object thật (*Real Subject*).
2. Proxy **giữ (hoặc biết cách tạo) object thật**, và **chuyển tiếp** lời gọi tới nó **sau khi kiểm soát**: lazy load, check cache, check quyền, đếm số lần gọi…
3. Client làm việc với **interface**, nên **không biết** mình đang cầm proxy hay object thật.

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

**Bản chất:** Proxy **không thêm tính năng mới cho nghiệp vụ**. Nó thêm **chính sách truy cập**: *khi nào* tạo, *có được phép* không, *có cần gọi thật* không.

#### Các loại Proxy phổ biến

| Loại | Kiểm soát điều gì | Ví dụ trong game |
|---|---|---|
| **Virtual Proxy** | **Trì hoãn** khởi tạo tốn kém tới khi thật sự cần (lazy) | Model, texture, audio load khi cần (Addressables) |
| **Caching Proxy** | **Lưu kết quả**, tránh gọi lại | Leaderboard, config từ server, kết quả pathfinding |
| **Protection Proxy** | **Kiểm tra quyền** trước khi cho dùng | Lệnh admin/cheat chỉ cho tài khoản dev; API chỉ cho người đã đăng nhập |
| **Remote Proxy** | Đại diện cho object **ở máy khác** | Stub RPC trong networking: gọi `player.TakeDamage()` thực chất gửi gói tin |
| **Smart Reference / Logging Proxy** | Đếm tham chiếu, log, đo thời gian, giải phóng khi không dùng | Đếm số người dùng một asset, tự `Release` khi về 0 |
| **Rate-limiting Proxy** | Giới hạn tần suất gọi | Chặn spam gửi analytics, chặn spam nút mua |

### 3. Applicability: khi nào nên và không nên dùng

**✅ Nên dùng khi:**

- Object **tốn kém để tạo** và **không phải lúc nào cũng cần** (lazy initialization).
- Cần **kiểm soát truy cập** (quyền, tần suất, đăng nhập) mà không làm bẩn object thật.
- Cần **cache** kết quả của thao tác đắt đỏ (mạng, đĩa, tính toán).
- Object thật **ở xa** (server, process khác) nhưng muốn dùng như object cục bộ.
- Muốn thêm **log, đo đạc** cho một service mà không sửa nó.

**❌ Không nên dùng khi:**

- Object **rẻ** để tạo và dùng. Proxy chỉ thêm gián tiếp vô ích.
- Logic kiểm soát **thuộc về nghiệp vụ** của object (VD: "không đủ tiền thì không mua được" là luật của Shop, nên nằm trong Shop, không phải proxy).
- Bạn cần **thêm hành vi nghiệp vụ**, chồng nhiều lớp. Đó là **Decorator**.

> [!TIP]
> **"Chỉ có 1–2 chỗ cần lazy load thì có cần Proxy không?"** Không nhất thiết. Một `Lazy<T>` hoặc `if (_model == null) _model = Load();` ngay tại chỗ là đủ. Proxy có giá trị khi **chính sách truy cập** cần được áp dụng **nhất quán ở nhiều nơi** và client **không nên biết** về nó.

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
| **Subject** (interface) | Interface chung cho proxy và object thật | `ILeaderboard`, `ICharacterModel` |
| **Real Subject** | Object thật làm việc nghiệp vụ (tốn kém hoặc nhạy cảm) | `HttpLeaderboard`, model đã load |
| **Proxy** | Cùng interface, giữ (hoặc tạo) real subject, **kiểm soát** rồi chuyển tiếp | `CachedLeaderboard`, `LazyCharacterModel` |
| **Client** | Chỉ biết interface | UI leaderboard, gallery |

Điểm khác với Decorator về cấu trúc: proxy thường **tự quản lý vòng đời** của real subject (tạo khi cần, giải phóng khi xong), còn decorator **nhận** object đã có từ client.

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
> Ví dụ dùng `Task` để ngắn gọn. Trong Unity, nhớ rằng `await` trên main thread sẽ tiếp tục trên main thread (nhờ `UnitySynchronizationContext`), nên đọc `Time.realtimeSinceStartup` sau `await` là an toàn. Nhiều team dùng **UniTask** hoặc `Awaitable` (Unity 2023.1+) để có hiệu năng tốt hơn.

#### B. Virtual Proxy cho asset nặng với Addressables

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

Kết quả: mở gallery **tức thì**, RAM chỉ chứa thumbnail + 1 model đang xem.

> [!WARNING]
> **Tham chiếu trực tiếp tới prefab trong Inspector khiến asset được load cùng scene** (hoặc cùng object chứa tham chiếu). `AssetReference` của Addressables (hoặc `Resources.Load` theo đường dẫn) chính là cách Unity cho bạn một "proxy" thay cho tham chiếu cứng. Khi tối ưu bộ nhớ, đây là thay đổi đem lại hiệu quả lớn nhất.

#### C. Protection Proxy cho lệnh debug/cheat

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
> **Protection proxy phía client không phải bảo mật thật sự.** Người chơi có thể sửa file nhị phân hoặc bộ nhớ để bỏ qua kiểm tra. Kiểm tra quyền cho thứ quan trọng (tiền, vật phẩm trả phí) **phải nằm ở server**. Proxy phía client chỉ ngăn **lỗi vô tình** và giữ code sạch.

### 6. Refactoring: từ truy cập trực tiếp sang Proxy

**Bước 0: đo và nhận diện.** Memory Profiler cho thấy 300 model được load khi mở gallery. Network log cho thấy leaderboard được gọi 10 lần mỗi phút.

**Bước 1: trích interface** từ những gì client dùng (`ILeaderboard`, `ICharacterVisual`). Cho class thật implement nó. Client chuyển sang dùng interface. **Chưa đổi hành vi.**

> **Vì sao cần interface?** Để proxy **thay thế được** object thật mà client không nhận ra. Đây là điều kiện bắt buộc của Proxy: cùng "gương mặt" với object thật.

**Bước 2: viết proxy implement cùng interface**, bọc object thật, thêm chính sách (cache, lazy, quyền).

**Bước 3: thay đổi ở nơi lắp ráp (composition root)**, không phải ở client:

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

> **Vì sao đặt logic cache hoặc lazy vào class riêng thay vì sửa `HttpLeaderboard`?** (1) `HttpLeaderboard` giữ đúng một trách nhiệm: nói chuyện với server. (2) Có thể **bật/tắt** cache (tắt khi debug) mà không sửa code. (3) Dùng lại `CachedX` pattern cho service khác. (4) Có thể **xếp chồng**: `Logging(Cached(Http))`.

**Bước 4: kiểm tra.** Memory Profiler sau khi đổi: chỉ thumbnail + một model. Network: tối đa 1 request/phút cho leaderboard.

### 7. Examples: ví dụ minh họa

#### Ví dụ cơ bản: lazy proxy cho object khởi tạo nặng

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

#### Ví dụ thực tế 1: Smart reference, đếm số người dùng asset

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

Trong Netcode for GameObjects, gọi một method `[Rpc(SendTo.Server)]` (hoặc `[ServerRpc]` ở phiên bản cũ) trên client **không chạy code đó tại chỗ**. Nó đóng gói tham số và gửi qua mạng để server chạy. Cú pháp gọi trông như gọi hàm thường, chính là tinh thần của Remote Proxy: object ở xa được dùng *như thể* ở cục bộ.

#### Proxy có sẵn trong Unity / .NET

- **`AssetReference`** (Addressables): đại diện cho asset chưa load.
- **`System.Lazy<T>`**: virtual proxy dạng generic.
- **Fake null của `UnityEngine.Object`**: object C# phía managed là "vỏ" đại diện cho object native ở phía C++. Khi object native bị `Destroy`, vỏ vẫn còn nhưng `== null` trả về `true`. Đây là lý do `?.` không hoạt động đúng với object Unity.

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **Kiểm soát truy cập** mà client không biết | **Thêm độ trễ** cho lần truy cập đầu (lazy) hoặc **dữ liệu cũ** (cache) |
| **Lazy load** giảm thời gian load và bộ nhớ | **Cache invalidation** khó ("hai vấn đề khó nhất trong khoa học máy tính") |
| **Open/Closed**: thêm chính sách mà không sửa object thật | Thêm class và tầng gián tiếp |
| Quản lý **vòng đời** của object thật (tạo, giải phóng) | Async lazy load làm API phức tạp hơn (`Task`, callback) |
| Có thể **xếp chồng** với proxy hoặc decorator khác | Client có thể **bất ngờ** vì hiệu năng không đều (lần đầu chậm) |

### 9. Common Mistakes: lỗi thường gặp

**❌ 1. Cache không bao giờ bị xóa.** Người chơi nộp điểm mới nhưng leaderboard vẫn hiện điểm cũ suốt phiên. ✅ Xác định rõ **khi nào cache hết hạn** (TTL) và **sự kiện nào làm cache sai** (submit thì xóa).

**❌ 2. Lazy load đồng bộ trên main thread.** `Addressables.LoadAssetAsync(...).WaitForCompletion()` trong lúc gameplay gây khựng hình. ✅ Load bất đồng bộ, hiện placeholder, hoặc **pre-load** trước khi cần.

**❌ 3. Gọi trùng khi đang load.** 5 nơi cùng yêu cầu model lúc chưa load xong → 5 lần load. ✅ Lưu `Task` đang chạy (`_inFlight`) và trả cùng một task.

**❌ 4. Quên giải phóng (Addressables).** `LoadAssetAsync` mà không `Release` → asset ở lại bộ nhớ mãi. ✅ Mỗi lần Load/Instantiate phải có Release tương ứng. Proxy là nơi lý tưởng để đảm bảo điều đó.

**❌ 5. Dùng protection proxy phía client như biện pháp bảo mật.** ✅ Kiểm tra thật sự ở server.

**❌ 6. Proxy thay đổi ngữ nghĩa.** Proxy cache trả về **cùng một list** cho mọi người gọi, rồi một client sửa list đó thì mọi client khác thấy dữ liệu bị sửa. ✅ Trả về `IReadOnlyList` hoặc bản copy.

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Proxy thể hiện nó thế nào |
|---|---|
| **Open/Closed (O)** | Thêm chính sách truy cập mà không sửa real subject |
| **Single Responsibility (S)** | Real subject lo nghiệp vụ, proxy lo chính sách truy cập |
| **Liskov Substitution (L)** | Proxy thay thế được real subject, client không phân biệt |
| **Dependency Inversion (D)** | Client phụ thuộc interface, nên cắm proxy được |
| **Lazy evaluation** | Chỉ trả chi phí khi thật sự cần |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

**a) Virtual / Caching / Protection / Remote / Smart reference / Logging / Rate-limit.** Xem bảng ở mục 2.

**b) Proxy bằng `Lazy<T>` hoặc `??=`.** Nhẹ nhất. Không cần class riêng khi chỉ dùng ở một chỗ.

**c) Dynamic proxy (sinh lúc runtime).** Các thư viện như Castle DynamicProxy hoặc `System.Reflection.DispatchProxy` tạo proxy cho **bất kỳ interface nào** để thêm log, transaction, retry. Dùng nhiều trong backend .NET. Trong Unity ít gặp, và gặp hạn chế với IL2CPP vì không sinh code được lúc runtime.

**d) Placeholder / Impostor.** Hiển thị một **vật thay thế rẻ** trong lúc object thật đang load: thẻ xám nhấp nháy (skeleton UI), model low-poly, ảnh mờ. Đây là "virtual proxy cho hình ảnh". **LOD** và **impostor billboard** cho cây ở xa cùng tinh thần đó.

**e) Copy-on-write proxy.** Proxy cho đọc trên dữ liệu chung, và chỉ copy khi có thao tác ghi.

### 12. Related Patterns: phân biệt theo Intent

#### Proxy vs Decorator (so sánh chi tiết)

| Tiêu chí | Proxy | Decorator |
|---|---|---|
| **Intent** | **Kiểm soát truy cập** tới object | **Thêm hành vi** cho object |
| **Ai tạo object thật?** | Thường **proxy tự tạo hoặc tự quản lý** (lazy, remote) | **Client** tạo rồi đưa cho decorator bọc |
| **Client có biết không?** | Thường **không**: proxy được cắm sẵn ở composition root | Client **chủ động** bọc (`new Fire(new Double(gun))`) |
| **Số lớp** | Thường **một** | Thường **nhiều**, xếp chồng |
| **Bỏ wrapper đi thì sao?** | Có thể **sai** (load quá sớm, không check quyền, spam server) | Vẫn **đúng**, chỉ mất tính năng |
| **Ví dụ** | `CachedLeaderboard`, `AssetReference` | `FireRoundsDecorator`, `LoggingLeaderboard` |

> [!NOTE]
> Một số tài liệu xếp "Logging proxy" vào Proxy, số khác xếp `LoggingX` vào Decorator. Ranh giới mờ là bình thường, vì cấu trúc giống hệt nhau. Hãy hỏi **Intent**: "tôi đang *kiểm soát* hay đang *bổ sung*?"

#### Proxy vs Adapter

**Adapter đổi interface** (bọc A để trông giống B). **Proxy giữ nguyên interface** (bọc A để trông giống A, nhưng có kiểm soát).

#### Proxy vs Facade

**Facade** tạo interface **mới, đơn giản hơn** cho **nhiều** object. **Proxy** có **cùng interface** với **một** object.

#### Proxy vs Flyweight

Smart reference proxy hay được dùng để **đếm người dùng** một flyweight hoặc asset chung, và giải phóng khi không ai dùng.

#### Proxy vs Singleton / Service Locator

Composition root (nơi lắp proxy vào) thường dùng DI hoặc Service Locator để client nhận proxy mà không biết.

### 13. Pattern Combination: kết hợp với pattern khác

- **Proxy + Decorator:** `Logging(Cached(Http))`: proxy kiểm soát, decorator bổ sung.
- **Proxy + Factory:** factory quyết định trả về object thật hay proxy (VD: theo nền tảng, theo bộ nhớ thiết bị).
- **Proxy + Flyweight:** proxy đếm tham chiếu tới tài nguyên dùng chung.
- **Proxy + Adapter:** remote proxy bọc một SDK mạng đã được adapter hóa.
- **Proxy + Observer:** proxy phát event khi object thật load xong (`Loaded`) để UI thay placeholder.
- **Proxy + Object Pool:** proxy trả object về pool thay vì hủy khi client "giải phóng".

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

**Bài 1: tự triển khai.** Viết `IConfigService { Task<GameConfig> GetAsync(); }` với real subject tải JSON config từ server (giả lập 1 giây). Viết `CachedConfigService` (cache theo phiên), và `FallbackConfigService` (server lỗi thì trả config mặc định trong `Resources`). Không nhìn code mẫu.

<details>
<summary>Xem gợi ý</summary>

- `FallbackConfigService` là proxy hay decorator? Lập luận theo Intent (nó kiểm soát việc *nếu không truy cập được thì sao*).
- Thứ tự lắp: `Cached(Fallback(Http))` hay `Fallback(Cached(Http))`? Hệ quả khác nhau khi server lỗi ở lần đầu.

</details>

**Bài 2: refactor.** Màn hình chọn level có 50 level, mỗi level tham chiếu trực tiếp tới một `LevelData` SO chứa ảnh nền 4K và danh sách prefab. Refactor bằng proxy để chỉ load khi người chơi chọn level.

<details>
<summary>Xem gợi ý</summary>

Tách `LevelData` thành `LevelSummary` (tên, thumbnail nhỏ, số sao, nhẹ, tham chiếu trực tiếp) và `AssetReferenceT<LevelContent>` (nặng, load khi bấm Play). `ILevel` có `Summary` và `LoadContentAsync()`.

</details>

**Bài 3: kiểm tra khả năng mở rộng.** Thêm vào `CachedLeaderboard` ở mục 5A: (a) cache theo **từng `count`** khác nhau; (b) chế độ **offline**: mất mạng thì trả cache cũ (dù hết hạn) kèm cờ `IsStale`. Client có phải đổi gì không?

**Bài 4: giải bằng cách khác.** Làm cache leaderboard **ngay trong `HttpLeaderboard`** (không có proxy). So sánh: muốn tắt cache khi debug, muốn viết test cho logic cache mà không gọi mạng, thì cách nào dễ hơn?

**Bài 5: tìm trong dự án của bạn.** Mở **Memory Profiler** ở màn hình menu chính. Có asset nặng nào được load dù chưa cần (do tham chiếu trực tiếp trong Inspector) không? Có service nào bị gọi lặp lại với cùng dữ liệu không?

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Vì truy cập trực tiếp object tốn kém hoặc nhạy cảm gây load sớm, gọi lặp, không có chỗ đặt kiểm soát |
| **What** | Một vật thay thế có cùng interface, đứng trước object thật để kiểm soát truy cập |
| **How** | Proxy implement cùng interface, giữ hoặc tạo real subject, áp chính sách (lazy, cache, quyền) rồi chuyển tiếp |
| **When** | Object tốn kém và không luôn cần, cần cache, kiểm tra quyền, object ở xa. **Không** dùng cho object rẻ hoặc khi cần thêm nghiệp vụ (Decorator) |
| **Trade-off** | Được: lazy, cache, kiểm soát mà client không biết. Mất: độ trễ lần đầu, dữ liệu cũ, cache invalidation khó, thêm gián tiếp |
