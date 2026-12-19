---
title: Adapter
slug: adapter
kind: pattern
order: 10
stage: Chặng 3 — Tạo và bọc object
category: Structural
difficulty: 2
frequency: Cao
hook: Đổi interface cho khớp nhau
tagline: Chuyển interface của một class thành interface mà client mong đợi, để các class không tương thích làm việc được với nhau.
unity: Bọc SDK quảng cáo, analytics, IAP; hỗ trợ cả Input cũ và Input System; dùng thư viện bên thứ ba
---

# Adapter Pattern

<div class="key-box">

**Cục chuyển đổi đầu cắm.** Laptop Mỹ cắm ổ điện châu Âu: không ai sửa laptop hay sửa ổ điện, chỉ cần một **adapter** ở giữa.

**Trong game:** code của bạn nói "tiếng `IRewardedAds`", SDK nói "tiếng AdMob". Adapter là phiên dịch.

</div>

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

Game mobile dùng SDK quảng cáo **Vendor A**, gọi thẳng ở mọi nơi:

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

Sáu tháng sau chuyển sang **Vendor B**, API khác hoàn toàn:

```csharp
VendorB.Ads.LoadRewardedAd(adUnitId);
VendorB.Ads.OnRewardedAdCompleted += (string unitId, float amount) => { ... };
VendorB.Ads.ShowRewardedAd(adUnitId);
```

**Gãy ở đâu?**

| Vấn đề | Hậu quả |
|---|---|
| **Dính chặt API bên thứ ba** | Đổi vendor là sửa 15 file gameplay/UI |
| **Hai interface không khớp** | A truyền callback vào `Show`, B dùng event toàn cục và không có `IsReady` |
| **Không test được trong Editor** | SDK chỉ chạy trên thiết bị thật |
| **Không A/B test được** | `if (vendor == A)` khắp nơi |
| **Nâng cấp SDK** | Vendor đổi API, lại sửa 15 file |

> [!NOTE]
> Mùi code: **gọi thẳng API bên thứ ba (hoặc legacy) ở nhiều nơi**, trong khi bạn **không kiểm soát** API đó.

### 2. Solution & Intent: ý tưởng giải quyết

1. **Định nghĩa interface theo nhu cầu của game** (*Target*), đơn giản và ổn định.
2. Viết **Adapter** cho từng vendor, bên trong **dịch** sang lời gọi SDK (*Adaptee*).
3. Code game **chỉ biết `IRewardedAds`**. Đổi vendor là đổi adapter **ở một chỗ**.

```mermaid
flowchart LR
    G1[RewardButton] --> T{{IRewardedAds<br/>Target}}
    G2[ContinueAfterDeath] --> T
    G3[SpinWheel] --> T
    T -.-> AA[VendorAAdapter] --> SA[(Vendor A SDK<br/>Adaptee)]
    T -.-> AB[VendorBAdapter] --> SB[(Vendor B SDK<br/>Adaptee)]
    T -.-> AE[EditorFakeAdapter] --> F[(Giả lập trong Editor)]
```

**Bản chất:** **không thêm tính năng**, chỉ **dịch**. Game và SDK **không cần biết nhau**, cũng **không cần sửa**.

### 3. Applicability: khi nào nên và không nên dùng

<div class="cols">
<div>

**✅ Nên dùng**

- SDK, thư viện, code legacy có interface **không khớp**
- **Cô lập** bên thứ ba hay thay đổi: ads, analytics, IAP, backend
- Nhiều vendor, nhiều nền tảng sau **một interface chung**
- Cần **bản giả** để chạy trong Editor

</div>
<div>

**❌ Không nên**

- Bạn **sở hữu** cả hai bên: sửa thẳng cho khớp
- API đã đơn giản, ổn định, chỉ dùng **một chỗ**
- Hai bên **khác xa về ngữ nghĩa**: adapter sẽ phình thành một hệ thống con, có thể là **Facade**

</div>
</div>

> [!TIP]
> Chỉ một ads SDK, gọi 2 chỗ? Với **ads, analytics, IAP thì hầu như luôn đáng làm**: vendor *sẽ* thay đổi, và **bạn cần chạy được trong Editor**. Thư viện nội bộ ổn định thì không cần.

---

## Giai đoạn 2 — How

### 4. Structure: cấu trúc tổng quát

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
| **Target** | Interface mà client mong đợi | `IRewardedAds` |
| **Client** | Chỉ làm việc với Target | `RewardButton` |
| **Adaptee** | Class có sẵn, interface không khớp, thường không sửa được | SDK `VendorA.Rewarded` |
| **Adapter** | Implement Target, **dịch** lời gọi sang Adaptee | `VendorAAdsAdapter` |

Đây là **Object Adapter** (composition). **Class Adapter** (kế thừa Adaptee) ít dùng trong C#: không đa kế thừa class, và adaptee thường static hoặc sealed.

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
> Nhiều SDK gọi cả `OnCompleted` lẫn `OnClosed`. `_pending` về `null` ngay lần đầu nên callback của game **chỉ chạy một lần**. Adapter "hấp thụ" những chi tiết như vậy giúp code game.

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
> **Thiết kế Target theo nhu cầu của game, không theo SDK.** `Show(string unitId, Action<VendorA.RewardResult> cb)` là vẫn dính Vendor A. Target nên **nhỏ** và **dùng kiểu dữ liệu của bạn**.

### 6. Refactoring: từ gọi SDK trực tiếp sang Adapter

**Bước 0: liệt kê chỗ gọi SDK.** Tìm `VendorA.`, ra 15 file. Game **thực sự cần** gì? Biết đã sẵn sàng, hiện quảng cáo, biết có được thưởng không. Chỉ vậy.

**Bước 1: thiết kế Target** từ nhu cầu đó, không phải từ API của SDK.

**Bước 2: viết adapter đầu tiên** bọc SDK hiện tại. Mọi "tiếng VendorA" nằm trong file này.

**Bước 3: thay từng chỗ gọi**, mỗi lần một file, chạy thử, commit.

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

<details>
<summary>Vì sao cần interface và class riêng?</summary>

- **Interface:** code game phụ thuộc **thứ bạn kiểm soát** thay vì SDK. Đây là Dependency Inversion đúng nghĩa.
- **Class riêng:** "cách nói chuyện với Vendor A" là **một trách nhiệm**. SDK đổi thì chỉ sửa một file.

</details>

**Bước 4: thêm `EditorFakeAds`.** Designer bấm nút "x2 coin" trong Editor là chạy.

**Bước 5: chuyển sang Vendor B.** Viết `VendorBAdsAdapter`, đổi một dòng trong `AdsBootstrap`. **15 file gameplay không đổi.**

### 7. Examples: ví dụ minh họa

#### Ví dụ cơ bản: Input Manager cũ và Input System mới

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

`PlayerController` chỉ đọc `IPlayerInput`: chuyển dần sang Input mới, cho AI điều khiển, hoặc phát lại replay đều được.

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

#### Ví dụ thực tế 2: thư viện pathfinding

Thư viện A* trả về `List<Node>` trên grid `Int2`, game cần `FindPath(Vector3 from, Vector3 to) → Vector3[]`. `AStarLibraryAdapter` lo chuyển `Vector3 ↔ Int2` và `Node → Vector3`. Sau này đổi sang NavMesh thì viết `NavMeshPathfinderAdapter` (dùng `NavMesh.CalculatePath`).

#### Có sẵn trong .NET / Unity

- `StreamReader` bọc `Stream` (byte) thành interface đọc text
- `ReadOnlyCollection<T>` bọc `IList<T>` thành interface chỉ đọc; `Enumerable.AsEnumerable()` cùng kiểu
- `Texture2D.GetPixels` trả `Color[]`: không hẳn là Adapter, nhưng cùng tinh thần

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **Cô lập bên thứ ba**: đổi vendor ở một chỗ | Thêm một tầng và một số class |
| Logic "dịch" tách khỏi nghiệp vụ (SRP) | Target dễ thành **mẫu số chung nhỏ nhất**, mất tính năng riêng của vendor |
| Vendor mới là adapter mới (OCP) | Ngữ nghĩa khác xa thì adapter **nhiều logic phức tạp** |
| **Test được**, chạy được trong Editor | Dễ bị lạm dụng cho code nội bộ |
| **Chuyển dần** được (Input cũ sang mới) | |

### 9. Common Mistakes: lỗi thường gặp

<details>
<summary>1. Target copy y nguyên API của vendor đầu tiên</summary>

Interface lộ kiểu dữ liệu của SDK (`VendorA.RewardResult`). ✅ Target dùng kiểu của game. Thiết kế từ nhu cầu, không từ SDK.

</details>

<details>
<summary>2. "Leaky adapter": vẫn phải biết vendor khi dùng</summary>

```csharp
_ads.Show("double_coins", r => { ... });
if (_ads is VendorAAdsAdapter a) a.SetUserConsent(...);   // ❌
```

✅ Nếu game cần consent thì thêm vào Target (`SetConsent(bool)`), mọi adapter phải implement.

</details>

<details>
<summary>3. Adapter chứa logic nghiệp vụ</summary>

Adapter tự cộng coin khi xem quảng cáo xong. ✅ Adapter chỉ **dịch**. "Thưởng gì" là việc của game.

</details>

<details>
<summary>4. Adapter không xử lý khác biệt về threading và callback</summary>

Nhiều SDK gọi callback trên **thread khác** (không phải main thread). Gọi Unity API trong đó sẽ crash hoặc lỗi ngẫu nhiên. ✅ Adapter có trách nhiệm **đưa callback về main thread** (dispatcher / `SynchronizationContext` / queue xử lý trong `Update`).

</details>

<details>
<summary>5. Quên hủy đăng ký event của SDK</summary>

Như `VendorBAdsAdapter` đăng ký event toàn cục. ✅ `IDisposable` và gọi `Dispose` khi đổi adapter.

</details>

<details>
<summary>6. Adapter cho code mình sở hữu</summary>

Viết adapter để nối hai module nội bộ có tên hàm khác nhau. ✅ Sửa một trong hai cho khớp. Adapter dành cho thứ bạn **không thể hoặc không nên** sửa.

</details>

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Thể hiện ở Adapter |
|---|---|
| **Dependency Inversion** | Game phụ thuộc Target, SDK "cắm" vào qua adapter |
| **Single Responsibility** | Dịch giữa hai interface là một trách nhiệm riêng |
| **Open/Closed** | Vendor mới là adapter mới |
| **Interface Segregation** | Target chỉ chứa thứ game cần |
| **Anti-Corruption Layer** (DDD) | Mô hình bên ngoài không tràn vào code của bạn |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

<details>
<summary>a) Object Adapter vs Class Adapter</summary>

Object adapter (composition) linh hoạt hơn, bọc được cả class sealed và static API. Class adapter (kế thừa adaptee + implement target) override được hành vi của adaptee, nhưng ít dùng trong C#.

</details>

<details>
<summary>b) Two-way adapter</summary>

Implement **cả hai** interface để hai hệ thống dùng chung một object. Hiếm, nhưng hữu ích khi migrate.

</details>

<details>
<summary>c) Pluggable adapter / adapter bằng delegate</summary>

Thay vì class, truyền các hàm dịch vào:

```csharp
public class FuncInput : IPlayerInput
{
    private readonly System.Func<Vector2> _move; private readonly System.Func<bool> _jump;
    public FuncInput(System.Func<Vector2> move, System.Func<bool> jump) { _move = move; _jump = jump; }
    public Vector2 Move => _move(); public bool JumpPressed => _jump();
}
```

</details>

<details>
<summary>d) Adapter + bộ chuyển dữ liệu (DTO mapping)</summary>

Chuyển JSON từ server (`PlayerDto`) sang model game (`PlayerProfile`). Đây là adapter ở tầng dữ liệu, rất phổ biến khi làm việc với backend.

</details>

<details>
<summary>e) Extension methods như một adapter nhẹ</summary>

`public static Vector2 ToVector2(this Int2 p)`. Không đổi interface của object, nhưng giúp chuyển đổi kiểu thuận tiện.

</details>

### 12. Related Patterns: phân biệt theo Intent

#### Adapter vs Facade: cặp dễ nhầm nhất

| | Adapter | Facade |
|---|---|---|
| **Động cơ** | "Hai thứ **không khớp**" | "Hệ thống **quá phức tạp**" |
| **Interface đích** | **Có trước**, do client đặt ra | **Mới**, tự định nghĩa cho gọn |
| **Bọc** | Thường **một** object | **Nhiều** class của hệ thống con |
| **Hoán đổi được?** | Thường nhiều vendor cùng Target | Thường chỉ một |
| **Ví dụ** | `VendorBAdsAdapter : IRewardedAds` | `AudioManager.PlaySfx("hit")` |

Ranh giới đôi khi mờ: adapter bọc cả một SDK lớn **cũng** là đơn giản hóa.

#### Các pattern khác

| Pattern | Khác Adapter ở đâu |
|---|---|
| **Decorator** | **Giữ nguyên interface**, thêm hành vi. Adapter **đổi interface**, không thêm hành vi |
| **Proxy** | **Giữ nguyên interface**, kiểm soát truy cập |
| **Bridge** | Thiết kế **từ đầu** để hai chiều phát triển độc lập. Adapter áp dụng **sau**, nối thứ đã có |

### 13. Pattern Combination: kết hợp với pattern khác

| Kết hợp | Để làm gì |
|---|---|
| **+ Abstract Factory** | Factory theo nền tảng tạo đúng bộ adapter (`SteamServices`) |
| **+ Facade** | `MonetizationService` dùng các adapter ads, IAP bên trong |
| **+ Composite** | `CompositeAnalytics` gửi tới nhiều vendor |
| **+ Decorator** | Bọc adapter để thêm log, retry, rate-limit |
| **+ Null Object** | `NoAds` cho người đã mua "Remove Ads" |
| **+ Strategy** | Chọn adapter lúc runtime để A/B test vendor |

```mermaid
flowchart LR
    GAME[Gameplay / UI] --> FAC[MonetizationFacade]
    FAC --> RA{{IRewardedAds}}
    RA -.-> DEC[LoggingDecorator] -.-> AD[VendorBAdsAdapter] --> SDK[(Vendor B SDK)]
    RA -.-> NULL[NoAds - đã mua Remove Ads]
```

---

## Bài tập thực hành

**Bài 1: tự triển khai.** `ISaveStorage { void Write(string key, string json); string Read(string key); }` với 3 adapter: `PlayerPrefsStorage`, `FileStorage` (`Application.persistentDataPath`), `InMemoryStorage` (cho test).

<details>
<summary>Xem gợi ý</summary>

- `PlayerPrefs` có giới hạn kích thước, không hợp dữ liệu lớn. Adapter có nên cảnh báo không, hay đó là việc của tầng trên?
- `FileStorage` nên ghi file tạm rồi đổi tên (atomic write) để crash giữa chừng không hỏng save.

</details>

**Bài 2: refactor.** 8 chỗ gọi thẳng `Steamworks.SteamUserStats.SetAchievement("ACH_WIN")` và `SteamUserStats.StoreStats()`. Giờ cần bản mobile. Dùng Adapter, có cả bản Editor in log.

<details>
<summary>Xem gợi ý</summary>

`IAchievementService { void Unlock(AchievementId id); }`, dùng `enum` của game thay cho string của Steam. Adapter Steam map `AchievementId.Win → "ACH_WIN"`, mobile map sang id của Google Play hoặc Game Center. Gom vào một bảng, có thể là ScriptableObject.

</details>

**Bài 3: mở rộng.** Thêm vendor thứ 3 có API `async Task<AdResult> ShowAsync()`. Chuyển `Task` sang callback thế nào? Callback có về main thread không?

**Bài 4: giải cách khác.** Dùng `#if VENDOR_A ... #else ... #endif` ngay trong `RewardButton`. So sánh khi có 15 nút và cần A/B test lúc runtime.

**Bài 5: dự án của bạn.** Liệt kê mọi SDK và plugin. Mỗi cái bị gọi trực tiếp ở bao nhiêu file? Cái nào rủi ro nhất nếu phải thay?

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Game gọi thẳng API bên thứ ba không khớp và hay đổi: đổi vendor phải sửa khắp nơi, không test được trong Editor |
| **What** | Lớp bọc dịch interface có sẵn (Adaptee) sang interface client cần (Target) |
| **How** | Định nghĩa Target theo nhu cầu của game. Adapter implement Target và dịch lời gọi, kết quả |
| **When** | SDK, thư viện, legacy không khớp hoặc hay đổi; cần bản giả cho Editor. Không dùng cho code mình sửa được |
| **Trade-off** | Được: cô lập bên thứ ba, đổi vendor dễ, test được. Mất: thêm tầng, Target có thể thành mẫu số chung nhỏ nhất |
