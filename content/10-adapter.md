---
title: Adapter
slug: adapter
kind: pattern
order: 10
stage: Chặng 3 — Tạo và bọc object
category: Structural
difficulty: 2
frequency: Cao
tagline: Chuyển interface của một class thành interface mà client mong đợi, để các class không tương thích làm việc được với nhau.
unity: Bọc SDK quảng cáo, analytics, IAP; hỗ trợ cả Input cũ và Input System; dùng thư viện bên thứ ba
---

# Adapter Pattern

> **Intent:** **Chuyển đổi interface** của một class thành một interface khác mà client mong đợi. Adapter giúp các class **làm việc được với nhau** dù interface của chúng **không tương thích**.

<div class="key-box">

**Một câu để nhớ:** *"Cục chuyển đổi đầu cắm." Laptop Mỹ cắm vào ổ điện châu Âu: không ai sửa laptop hay sửa ổ điện, người ta dùng một **adapter** ở giữa.*

**Trong game:** code của bạn nói "tiếng `IAdsService`", còn SDK quảng cáo nói "tiếng `AdMob`" hoặc "tiếng `IronSource`". Adapter là người phiên dịch.

</div>

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

Game mobile của bạn dùng SDK quảng cáo **Vendor A**. Gọi SDK trực tiếp ở mọi nơi:

```csharp
// RewardButton.cs
public void OnClick()
{
    if (VendorA.Rewarded.IsReady("main_reward"))
        VendorA.Rewarded.Show("main_reward", (VendorA.RewardResult r) =>
        {
            if (r.status == VendorA.Status.Completed) GiveCoins(100);
        });
}

// ContinueAfterDeath.cs, DoubleLoot.cs, SpinWheel.cs… : copy y hệt, rải ở 15 chỗ
```

Sáu tháng sau: team BD ký hợp đồng chuyển sang **Vendor B** vì eCPM cao hơn. API của B khác hoàn toàn:

```csharp
VendorB.Ads.LoadRewardedAd(adUnitId);
VendorB.Ads.OnRewardedAdCompleted += (string unitId, float amount) => { ... };
VendorB.Ads.ShowRewardedAd(adUnitId);
```

**Code thông thường gãy ở đâu?**

| Vấn đề | Hậu quả thực tế |
|---|---|
| **Code game phụ thuộc trực tiếp vào API của bên thứ ba** | Đổi vendor = sửa 15 file gameplay/UI. Mỗi file là một nguy cơ bug |
| **Interface hai bên không khớp** | A dùng callback truyền vào `Show`, B dùng event toàn cục. A có `IsReady`, B phải tự theo dõi trạng thái load |
| **Không test được trong Editor** | SDK chỉ chạy trên thiết bị thật. Bấm nút trong Editor thì crash hoặc không làm gì |
| **Không A/B test được** | Muốn 50% người chơi dùng A, 50% dùng B thì phải có `if (vendor == A)` khắp nơi |
| **Nâng cấp SDK** | Vendor đổi API ở phiên bản mới (chuyện xảy ra rất thường xuyên) → lại sửa 15 file |

> [!NOTE]
> Mùi code cần nhận ra: **code của bạn gọi thẳng vào API của bên thứ ba (hoặc code legacy) ở nhiều nơi**, trong khi bạn **không kiểm soát** API đó và nó có thể thay đổi.

### 2. Solution & Intent: ý tưởng giải quyết

1. **Định nghĩa interface theo ngôn ngữ của game** (*Target*): game cần gì thì interface có cái đó, đơn giản và ổn định.
   ```csharp
   public interface IRewardedAds { bool IsReady { get; } void Show(Action<bool> onFinished); }
   ```
2. Viết **Adapter** cho từng vendor: implement `IRewardedAds`, bên trong **dịch** sang lời gọi SDK (*Adaptee*).
3. Code game **chỉ biết `IRewardedAds`**. Đổi vendor = đổi adapter **ở một chỗ**.

```mermaid
flowchart LR
    G1[RewardButton] --> T{{IRewardedAds<br/>Target}}
    G2[ContinueAfterDeath] --> T
    G3[SpinWheel] --> T
    T -.-> AA[VendorAAdapter] --> SA[(Vendor A SDK<br/>Adaptee)]
    T -.-> AB[VendorBAdapter] --> SB[(Vendor B SDK<br/>Adaptee)]
    T -.-> AE[EditorFakeAdapter] --> F[(Giả lập trong Editor)]
```

**Bản chất:** Adapter **không thêm tính năng**. Nó chỉ **dịch** từ một interface sang một interface khác. Nhờ vậy hai bên (code game và SDK) **không cần biết nhau** và **không cần sửa**.

### 3. Applicability: khi nào nên và không nên dùng

**✅ Nên dùng khi:**

- Muốn dùng một class có sẵn (**SDK, thư viện, code legacy, asset từ Asset Store**) nhưng interface của nó **không khớp** với thứ code của bạn cần.
- Muốn **cô lập** code game khỏi bên thứ ba **có thể thay đổi** (ads, analytics, IAP, backend, nền tảng).
- Muốn **nhiều implementation có interface khác nhau** cùng được dùng qua **một interface chung** (nhiều vendor, nhiều nền tảng).
- Cần **implementation giả** (fake/mock) để test trong Editor.

**❌ Không nên dùng khi:**

- Bạn **sở hữu** cả hai bên và có thể **sửa trực tiếp** cho khớp. Sửa luôn là đơn giản nhất.
- API bên thứ ba **đã đơn giản, ổn định** và chỉ dùng ở **một chỗ**. Một adapter cho một lời gọi duy nhất có thể là thừa.
- Interface hai bên **khác nhau quá xa về ngữ nghĩa** (không chỉ khác tên hàm mà khác cả mô hình hoạt động). Adapter sẽ phải chứa rất nhiều logic. Lúc đó bạn đang viết một hệ thống con mới, có thể là một **Facade**.

> [!TIP]
> **"Game chỉ dùng một ads SDK, gọi ở 2 chỗ, thì có cần Adapter không?"** Kinh nghiệm thực tế của mình: **với SDK bên thứ ba như ads, analytics, IAP, thì hầu như luôn đáng làm**, kể cả khi chỉ có một vendor. Lý do không phải số chỗ gọi mà là: (1) vendor *sẽ* thay đổi, (2) **bạn cần chạy được trong Editor** mà không có SDK, (3) interface của bạn đơn giản hơn nhiều so với SDK. Còn với thư viện nội bộ ổn định thì không cần.

---

## Giai đoạn 2 — How

### 4. Structure: cấu trúc tổng quát

Có hai dạng: **Object Adapter** (dùng composition, phổ biến) và **Class Adapter** (dùng kế thừa).

```mermaid
classDiagram
    class Client
    class ITarget {
        <<interface>>
        +Request()
    }
    class Adapter {
        -Adaptee adaptee
        +Request()
    }
    class Adaptee {
        +SpecificRequest()
    }
    Client --> ITarget
    ITarget <|.. Adapter
    Adapter o--> Adaptee : wraps
    note for Adapter "Request() {\n  // dịch tham số\n  adaptee.SpecificRequest()\n  // dịch kết quả\n}"
```

| Vai trò | Trách nhiệm | Trong ví dụ |
|---|---|---|
| **Target** | Interface mà client mong đợi (ngôn ngữ của game) | `IRewardedAds` |
| **Client** | Code chỉ làm việc với Target | `RewardButton` |
| **Adaptee** | Class có sẵn với interface không khớp (thường không sửa được) | SDK `VendorA.Rewarded` |
| **Adapter** | Implement Target, giữ Adaptee, **dịch** lời gọi qua lại | `VendorAAdsAdapter` |

**Class Adapter** (kế thừa Adaptee và implement Target) ít dùng trong C#: C# không đa kế thừa class, và adaptee thường là static hoặc sealed. Mình tập trung vào **Object Adapter**.

### 5. Implementation: triển khai trong Unity

```csharp
// ===== Target: interface theo ngôn ngữ của game, nhỏ và ổn định =====
public interface IRewardedAds
{
    bool IsReady { get; }
    void Load();
    void Show(string placement, System.Action<bool> onFinished);   // true = xem hết, được thưởng
}
```

```csharp
// ===== Adapter cho Vendor A (callback truyền vào Show) =====
public class VendorAAdsAdapter : IRewardedAds
{
    private const string UnitId = "main_reward";

    public bool IsReady => VendorA.Rewarded.IsReady(UnitId);
    public void Load() => VendorA.Rewarded.Load(UnitId);

    public void Show(string placement, System.Action<bool> onFinished)
    {
        if (!IsReady) { onFinished?.Invoke(false); return; }
        VendorA.Rewarded.Show(UnitId, result =>
        {
            bool rewarded = result.status == VendorA.Status.Completed;   // dịch kết quả
            onFinished?.Invoke(rewarded);
            Load();                                                       // nạp sẵn quảng cáo tiếp theo
        });
    }
}
```

```csharp
// ===== Adapter cho Vendor B (event toàn cục, không có IsReady) =====
public class VendorBAdsAdapter : IRewardedAds, System.IDisposable
{
    private const string UnitId = "rw_android_01";
    private bool _loaded;
    private System.Action<bool> _pending;   // callback đang chờ (vì B dùng event chung)

    public VendorBAdsAdapter()
    {
        VendorB.Ads.OnRewardedAdLoaded    += OnLoaded;
        VendorB.Ads.OnRewardedAdCompleted += OnCompleted;
        VendorB.Ads.OnRewardedAdClosed    += OnClosed;
    }

    public bool IsReady => _loaded;          // B không có IsReady → adapter tự theo dõi trạng thái
    public void Load() => VendorB.Ads.LoadRewardedAd(UnitId);

    public void Show(string placement, System.Action<bool> onFinished)
    {
        if (!_loaded) { onFinished?.Invoke(false); return; }
        _pending = onFinished;
        _loaded = false;
        VendorB.Ads.ShowRewardedAd(UnitId);
    }

    private void OnLoaded(string unit) { if (unit == UnitId) _loaded = true; }
    private void OnCompleted(string unit, float amount) { if (unit == UnitId) Finish(true); }
    private void OnClosed(string unit) { if (unit == UnitId) Finish(false); }   // đóng sớm → không thưởng

    private void Finish(bool rewarded)
    {
        var cb = _pending; _pending = null;    // chỉ gọi một lần
        cb?.Invoke(rewarded);
        Load();
    }

    public void Dispose()
    {
        VendorB.Ads.OnRewardedAdLoaded    -= OnLoaded;
        VendorB.Ads.OnRewardedAdCompleted -= OnCompleted;
        VendorB.Ads.OnRewardedAdClosed    -= OnClosed;
    }
}
```

> [!NOTE]
> `OnCompleted` và `OnClosed` của nhiều SDK đều được gọi (completed trước, closed sau). Biến `_pending` được set về `null` ngay khi gọi lần đầu, nên callback của game **chỉ chạy đúng một lần**. Đây là loại chi tiết mà adapter phải "hấp thụ" để code game khỏi phải lo.

```csharp
// ===== Adapter giả cho Editor =====
public class EditorFakeAds : IRewardedAds
{
    public bool IsReady => true;
    public void Load() { }
    public void Show(string placement, System.Action<bool> onFinished)
    {
        UnityEngine.Debug.Log($"[FakeAds] Show '{placement}' → giả vờ xem xong");
        onFinished?.Invoke(true);
    }
}

// ===== Chọn adapter ở MỘT chỗ =====
public static class AdsBootstrap
{
    public static IRewardedAds Create()
    {
#if UNITY_EDITOR
        return new EditorFakeAds();
#elif USE_VENDOR_B
        return new VendorBAdsAdapter();
#else
        return new VendorAAdsAdapter();
#endif
    }
}
```

```csharp
// ===== Client: không còn biết vendor nào tồn tại =====
public class RewardButton : MonoBehaviour
{
    private IRewardedAds _ads;
    public void Construct(IRewardedAds ads) => _ads = ads;   // được truyền vào (DI / bootstrap)

    public void OnClick()
    {
        _ads.Show("double_coins", rewarded =>
        {
            if (rewarded) Wallet.Add(100);
        });
    }
}
```

> [!IMPORTANT]
> **Thiết kế Target theo nhu cầu của game, không theo SDK.** Lỗi phổ biến là copy y nguyên API của vendor đầu tiên làm interface, kiểu `IRewardedAds.Show(string unitId, Action<VendorA.RewardResult> cb)`. Khi đó interface vẫn "dính" Vendor A, và adapter cho B sẽ rất khổ. Target nên **nhỏ, đơn giản, dùng kiểu dữ liệu của bạn** (`bool`, `enum` của bạn).

### 6. Refactoring: từ gọi SDK trực tiếp sang Adapter

**Bước 0: liệt kê mọi chỗ gọi SDK.** Tìm `VendorA.`. Có 15 file. Ghi lại: game **thực sự cần** những gì từ SDK? (Biết đã sẵn sàng chưa, hiện quảng cáo, biết có được thưởng hay không. Chỉ vậy.)

**Bước 1: thiết kế Target từ danh sách nhu cầu đó** (không phải từ API của SDK).

> **Vì sao cần interface (Target)?** Để code game phụ thuộc vào **thứ bạn kiểm soát** (interface của bạn) thay vì **thứ bạn không kiểm soát** (SDK). Đây là Dependency Inversion đúng nghĩa: chi tiết (SDK) phụ thuộc vào abstraction (Target), qua adapter.

**Bước 2: viết adapter đầu tiên** bọc SDK hiện tại. Toàn bộ "tiếng VendorA" nằm trong file này.

**Bước 3: thay từng chỗ gọi trực tiếp** bằng `IRewardedAds`. Mỗi lần thay một file, chạy thử, commit.

<div class="ba">
<div class="before">
<div class="ba-title">Before: game nói "tiếng VendorA"</div>

```csharp
if (VendorA.Rewarded.IsReady("main_reward"))
  VendorA.Rewarded.Show("main_reward", r => {
    if (r.status == VendorA.Status.Completed)
      GiveCoins(100);
  });
```

</div>
<div class="after">
<div class="ba-title">After: game nói "tiếng của game"</div>

```csharp
_ads.Show("double_coins", rewarded => {
    if (rewarded) GiveCoins(100);
});
```

</div>
</div>

> **Vì sao tách logic dịch sang class riêng?** Vì "cách nói chuyện với Vendor A" là **một trách nhiệm**, và nó thay đổi khi vendor cập nhật SDK. Gom vào một file thì khi SDK đổi, bạn chỉ sửa một file. Code gameplay không bao giờ phải biết.

**Bước 4: thêm `EditorFakeAds`.** Từ giờ designer bấm nút "x2 coin" trong Editor là chạy được.

**Bước 5: kiểm tra.** Chuyển sang Vendor B: viết `VendorBAdsAdapter`, đổi một dòng trong `AdsBootstrap`. **15 file gameplay không đổi.**

### 7. Examples: ví dụ minh họa

#### Ví dụ cơ bản: hỗ trợ cả Input Manager cũ và Input System mới

```csharp
public interface IPlayerInput { Vector2 Move { get; } bool JumpPressed { get; } }

public class LegacyInputAdapter : IPlayerInput
{
    public Vector2 Move => new(Input.GetAxisRaw("Horizontal"), Input.GetAxisRaw("Vertical"));
    public bool JumpPressed => Input.GetButtonDown("Jump");
}

public class InputSystemAdapter : IPlayerInput
{
    private readonly UnityEngine.InputSystem.InputAction _move, _jump;
    public InputSystemAdapter(UnityEngine.InputSystem.InputActionAsset asset)
    {
        _move = asset.FindAction("Move", throwIfNotFound: true);
        _jump = asset.FindAction("Jump", throwIfNotFound: true);
        _move.Enable(); _jump.Enable();
    }
    public Vector2 Move => _move.ReadValue<Vector2>();
    public bool JumpPressed => _jump.WasPressedThisFrame();
}

public class AIInputAdapter : IPlayerInput   // bonus: AI cũng "giả làm" người chơi
{
    public Vector2 Move { get; set; }
    public bool JumpPressed { get; set; }
}
```

`PlayerController` chỉ đọc `IPlayerInput`, nên có thể migrate dần từ Input cũ sang mới, cho AI điều khiển, hoặc phát lại replay.

#### Ví dụ thực tế 1: analytics nhiều vendor cùng lúc

```csharp
public interface IAnalytics { void Track(string evt, IReadOnlyDictionary<string, object> props = null); }
public class FirebaseAnalyticsAdapter : IAnalytics { /* dịch sang Parameter[] của Firebase */ public void Track(string e, IReadOnlyDictionary<string, object> p = null) { } }
public class GameAnalyticsAdapter     : IAnalytics { /* dịch sang design event "a:b:c" */      public void Track(string e, IReadOnlyDictionary<string, object> p = null) { } }

public class CompositeAnalytics : IAnalytics                     // gửi tới tất cả (Composite)
{
    private readonly IAnalytics[] _all;
    public CompositeAnalytics(params IAnalytics[] all) => _all = all;
    public void Track(string e, IReadOnlyDictionary<string, object> p = null) { foreach (var a in _all) a.Track(e, p); }
}
```

#### Ví dụ thực tế 2: dùng thư viện pathfinding bên thứ ba

Thư viện A* trên Asset Store trả về `List<Node>` và dùng hệ tọa độ grid `Int2`. Game của bạn cần `IPathfinder.FindPath(Vector3 from, Vector3 to) → Vector3[]`. Một `AStarLibraryAdapter` lo việc chuyển `Vector3 ↔ Int2` và `Node → Vector3`. Sau này đổi sang `NavMesh` thì viết `NavMeshPathfinderAdapter` (dùng `NavMesh.CalculatePath`).

#### Adapter có sẵn trong .NET / Unity

- `StreamReader` bọc `Stream` (byte) thành interface đọc text.
- `Enumerable.AsEnumerable()`, `ReadOnlyCollection<T>` bọc `IList<T>` thành interface chỉ đọc.
- `Texture2D.GetPixels` → mảng `Color[]`: không hẳn là Adapter, nhưng cùng tinh thần chuyển đổi dạng dữ liệu.

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **Cô lập code game khỏi bên thứ ba**: đổi vendor chỉ đổi một chỗ | **Thêm một tầng gián tiếp** và một số class |
| **Single Responsibility**: logic "dịch" tách khỏi logic nghiệp vụ | Interface Target có thể trở thành **mẫu số chung nhỏ nhất**: mất các tính năng đặc biệt của một vendor |
| **Open/Closed**: thêm vendor mới bằng adapter mới | Nếu ngữ nghĩa hai bên khác quá xa, adapter **chứa nhiều logic phức tạp** (như đồng bộ trạng thái ở Vendor B) |
| **Test được** bằng fake adapter, chạy được trong Editor | Có thể bị **lạm dụng** cho code nội bộ đáng lẽ nên sửa trực tiếp |
| Cho phép **migrate dần** (Input cũ → mới) | |

### 9. Common Mistakes: lỗi thường gặp

**❌ 1. Target copy y nguyên API của vendor đầu tiên.** Interface lộ kiểu dữ liệu của SDK (`VendorA.RewardResult`). ✅ Target dùng kiểu của game. Thiết kế từ nhu cầu, không từ SDK.

**❌ 2. "Leaky adapter": vẫn phải biết vendor khi dùng.**

```csharp
_ads.Show("double_coins", r => { ... });
if (_ads is VendorAAdsAdapter a) a.SetUserConsent(...);   // ❌
```

✅ Nếu game cần consent thì thêm vào Target (`SetConsent(bool)`), mọi adapter phải implement.

**❌ 3. Adapter chứa logic nghiệp vụ.** Adapter tự cộng coin khi xem quảng cáo xong. ✅ Adapter chỉ **dịch**. "Thưởng gì" là việc của game.

**❌ 4. Adapter không xử lý khác biệt về threading và callback.** Nhiều SDK gọi callback trên **thread khác** (không phải main thread). Gọi Unity API trong đó sẽ crash hoặc lỗi ngẫu nhiên. ✅ Adapter có trách nhiệm **đưa callback về main thread** (dispatcher / `SynchronizationContext` / queue xử lý trong `Update`).

**❌ 5. Quên hủy đăng ký event của SDK.** Như `VendorBAdsAdapter` đăng ký event toàn cục. ✅ `IDisposable` và gọi `Dispose` khi đổi adapter.

**❌ 6. Adapter cho code mình sở hữu.** Viết adapter để nối hai module nội bộ có tên hàm khác nhau. ✅ Sửa một trong hai cho khớp. Adapter dành cho thứ bạn **không thể hoặc không nên** sửa.

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Adapter thể hiện nó thế nào |
|---|---|
| **Dependency Inversion (D)** | Game phụ thuộc Target (abstraction của game). SDK được "cắm" vào qua adapter |
| **Single Responsibility (S)** | Việc dịch giữa hai interface là một trách nhiệm riêng |
| **Open/Closed (O)** | Thêm vendor mới = thêm adapter mới |
| **Interface Segregation (I)** | Target chỉ chứa thứ game cần, nhỏ hơn rất nhiều so với SDK |
| **Anti-Corruption Layer** (DDD) | Adapter là lớp chống "nhiễm bẩn": mô hình của bên ngoài không tràn vào code của bạn |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

**a) Object Adapter vs Class Adapter.** Object adapter (composition) linh hoạt hơn, bọc được cả class sealed và static API. Class adapter (kế thừa adaptee + implement target) override được hành vi của adaptee, nhưng ít dùng trong C#.

**b) Two-way adapter.** Implement **cả hai** interface để hai hệ thống dùng chung một object. Hiếm, nhưng hữu ích khi migrate.

**c) Pluggable adapter / adapter bằng delegate.** Thay vì class, truyền các hàm dịch vào:

```csharp
public class FuncInput : IPlayerInput
{
    private readonly System.Func<Vector2> _move; private readonly System.Func<bool> _jump;
    public FuncInput(System.Func<Vector2> move, System.Func<bool> jump) { _move = move; _jump = jump; }
    public Vector2 Move => _move(); public bool JumpPressed => _jump();
}
```

**d) Adapter + bộ chuyển dữ liệu (DTO mapping).** Chuyển JSON từ server (`PlayerDto`) sang model game (`PlayerProfile`). Đây là adapter ở tầng dữ liệu, rất phổ biến khi làm việc với backend.

**e) Extension methods như một adapter nhẹ.** `public static Vector2 ToVector2(this Int2 p)`. Không đổi interface của object, nhưng giúp chuyển đổi kiểu thuận tiện.

### 12. Related Patterns: phân biệt theo Intent

#### Adapter vs Facade: cặp dễ nhầm nhất

| Tiêu chí | Adapter | Facade |
|---|---|---|
| **Intent** | **Chuyển đổi** interface có sẵn sang interface **mà client đã định nghĩa** | **Đơn giản hóa** một hệ thống con phức tạp bằng một interface **mới, gọn hơn** |
| **Bọc bao nhiêu thứ?** | Thường **một** object/class | Thường **nhiều** class của một hệ thống con |
| **Interface kết quả** | Đã có sẵn (Target do client đặt ra), adapter **phải khớp** với nó | Facade **tự định nghĩa** interface mới |
| **Động cơ** | "Hai thứ **không khớp nhau**" | "Hệ thống này **quá phức tạp** để dùng trực tiếp" |
| **Có nhiều implementation hoán đổi?** | Thường có (nhiều vendor cùng Target) | Thường chỉ một |
| **Ví dụ** | `VendorBAdsAdapter : IRewardedAds` | `AudioManager.PlaySfx("hit")` che AudioSource pool + Mixer + Snapshot + 3D settings |

Thực tế, ranh giới đôi khi mờ: một adapter bọc cả một SDK lớn **cũng** làm nhiệm vụ đơn giản hóa. Câu hỏi để phân biệt: **interface đích có trước (do client cần) hay được tạo ra để cho gọn?**

#### Adapter vs Decorator

**Adapter đổi interface, không thêm hành vi.** **Decorator giữ nguyên interface, thêm hành vi.** Adapter giống *phiên dịch viên*, Decorator giống *người hỗ trợ thêm việc*.

#### Adapter vs Proxy

**Proxy giữ nguyên interface** và kiểm soát truy cập. **Adapter đổi interface.** Nếu wrapper có **cùng interface** với object bên trong thì không phải Adapter.

#### Adapter vs Bridge

Cấu trúc tương tự (abstraction giữ tham chiếu tới implementation qua interface). Khác ở **thời điểm và động cơ**: **Adapter** được áp dụng **sau**, để nối những thứ đã có sẵn không khớp nhau. **Bridge** được thiết kế **từ đầu**, để hai chiều phát triển độc lập.

### 13. Pattern Combination: kết hợp với pattern khác

- **Adapter + Abstract Factory:** factory theo nền tảng tạo bộ adapter đúng nền tảng (`SteamServices` tạo `SteamAchievementsAdapter`…).
- **Adapter + Facade:** facade `MonetizationService` bên trong dùng `IRewardedAds`, `IInterstitialAds`, `IIAP` (các adapter).
- **Adapter + Composite:** gửi analytics tới nhiều vendor qua một `CompositeAnalytics`.
- **Adapter + Decorator:** bọc adapter bằng decorator để thêm log, retry, rate-limit.
- **Adapter + Null Object:** `NoAds` adapter cho người chơi đã mua gói "Remove Ads".
- **Adapter + Strategy:** chọn adapter lúc runtime (A/B test vendor) giống như chọn strategy.

```mermaid
flowchart LR
    GAME[Gameplay / UI] --> FAC[MonetizationFacade]
    FAC --> RA{{IRewardedAds}}
    RA -.-> DEC[LoggingDecorator] -.-> AD[VendorBAdsAdapter] --> SDK[(Vendor B SDK)]
    RA -.-> NULL[NoAds - đã mua Remove Ads]
```

---

## Bài tập thực hành

**Bài 1: tự triển khai.** Định nghĩa `ISaveStorage { void Write(string key, string json); string Read(string key); }`. Viết 3 adapter: `PlayerPrefsStorage`, `FileStorage` (`Application.persistentDataPath`), và `InMemoryStorage` (cho test). Không nhìn code mẫu.

<details>
<summary>Xem gợi ý</summary>

- `PlayerPrefs` có giới hạn kích thước và không phù hợp với dữ liệu lớn. Adapter có nên cảnh báo không, hay đó là trách nhiệm của tầng trên?
- `FileStorage` nên ghi ra file tạm rồi đổi tên (atomic write) để không hỏng save nếu crash giữa chừng.

</details>

**Bài 2: refactor.** Dự án đang gọi trực tiếp `Steamworks.SteamUserStats.SetAchievement("ACH_WIN")` và `SteamUserStats.StoreStats()` ở 8 chỗ. Product muốn ra bản mobile. Refactor bằng Adapter (có cả adapter Editor in log).

<details>
<summary>Xem gợi ý</summary>

`IAchievementService { void Unlock(AchievementId id); }`, dùng `enum` của game thay vì string của Steam. Adapter Steam map `AchievementId.Win → "ACH_WIN"`. Mobile map sang id của Google Play hoặc Game Center. Gom việc map vào một bảng, có thể là ScriptableObject.

</details>

**Bài 3: kiểm tra khả năng mở rộng.** Thêm vào ví dụ ads ở mục 5 một vendor thứ 3 có API dạng `async Task<AdResult> ShowAsync()`. Adapter cần chuyển `Task` sang callback thế nào? Callback có về main thread không?

**Bài 4: giải bằng cách khác.** Thay vì adapter, giải bài ads bằng `#if VENDOR_A ... #else ... #endif` ngay trong `RewardButton`. So sánh khi có 15 nút và cần A/B test vendor lúc runtime.

**Bài 5: tìm trong dự án của bạn.** Liệt kê mọi SDK và plugin bên thứ ba dự án đang dùng. Mỗi cái được gọi trực tiếp ở bao nhiêu file? Cái nào rủi ro nhất nếu phải thay?

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Vì code game gọi thẳng API bên thứ ba (hoặc legacy) có interface không khớp và hay thay đổi, nên đổi vendor phải sửa khắp nơi và không test được trong Editor |
| **What** | Một lớp bọc dịch interface có sẵn (Adaptee) sang interface mà client cần (Target) |
| **How** | Định nghĩa Target theo nhu cầu của game. Adapter implement Target, giữ Adaptee, dịch lời gọi và kết quả |
| **When** | Dùng SDK, thư viện, legacy không khớp hoặc có thể thay đổi; cần fake cho Editor. **Không** dùng cho code mình sở hữu và sửa được |
| **Trade-off** | Được: cô lập bên thứ ba, đổi vendor dễ, test được. Mất: thêm tầng gián tiếp, Target có thể thành mẫu số chung nhỏ nhất |
