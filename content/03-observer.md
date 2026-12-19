---
title: Observer
slug: observer
kind: pattern
order: 3
stage: Chặng 1 — Gameplay hằng ngày
category: Behavioral
difficulty: 2
frequency: Rất cao
hook: Phát sự kiện, ai cần thì nghe
tagline: Định nghĩa quan hệ một-nhiều: khi một object thay đổi, mọi object phụ thuộc được thông báo tự động.
unity: C# event, UnityEvent, HP bar, achievement, analytics, âm thanh khi nhặt đồ
---

# Observer Pattern

<div class="key-box">

**"Đừng gọi tôi, để tôi gọi bạn."** Một object (*subject*) phát tin "có chuyện xảy ra", ai quan tâm (*observers*) thì tự đăng ký nghe.

**Ví dụ đời thường:** kênh YouTube báo video mới cho mọi người đã subscribe mà không cần biết họ là ai.

</div>

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

Player trúng đòn thì phải cập nhật thanh máu, rung camera, phát âm thanh, hiện viền đỏ, gửi analytics, mở Game Over và achievement. Viết thẳng:

```csharp
public class PlayerHealth : MonoBehaviour
{
    public int hp = 100;
    public HealthBarUI healthBar;
    public CameraShake cameraShake;
    public AudioManager audioManager;
    public LowHpVignette vignette;
    public GameOverScreen gameOverScreen;
    public AchievementSystem achievements;

    public void TakeDamage(int dmg)
    {
        hp -= dmg;
        healthBar.SetValue(hp / 100f);
        cameraShake.Shake(0.2f);
        audioManager.Play("hurt");
        if (hp < 20) vignette.Show();
        Analytics.Log("player_damaged", dmg);
        if (hp <= 0)
        {
            gameOverScreen.Show();
            achievements.Unlock("first_death");
        }
    }
}
```

**Gãy ở đâu?**

| Vấn đề | Hậu quả |
|---|---|
| **Phụ thuộc 6+ hệ thống** | Test hay dùng lại cho Enemy phải kéo theo UI, camera, audio |
| **Thêm phản ứng là sửa `PlayerHealth`** | Thêm rung tay cầm cũng phải mở file này |
| **Phụ thuộc ngược hướng** | Gameplay (tầng dưới) lại biết UI (tầng trên) |
| **NullReferenceException** | Scene test thiếu `AchievementSystem` là crash khi trúng đòn |
| **Khác scene** | HUD ở scene additive, không kéo thả tham chiếu được |

> [!NOTE]
> Mùi code: một class **gọi trực tiếp nhiều hệ thống không liên quan** chỉ để báo cho chúng biết. Nó đang làm tổng đài viên.

### 2. Solution & Intent: ý tưởng giải quyết

`PlayerHealth` **không gọi ai cả**, chỉ **công bố** "máu đã đổi", "đã chết". Hệ thống nào quan tâm thì tự đăng ký.

```mermaid
flowchart LR
    PH((PlayerHealth<br/>Subject)) -- "OnDamaged(dmg, hp)" --> B[HealthBarUI]
    PH -- " " --> C[CameraShake]
    PH -- " " --> A[HurtSfx]
    PH -- " " --> V[LowHpVignette]
    PH -- "OnDied" --> G[GameOverScreen]
    PH -- " " --> AC[Achievements]
    style PH fill:#fde7c8,stroke:#c2620e,color:#1f2937
```

- **Subject** chỉ giữ danh sách người nghe, không biết họ là UI hay audio.
- **Observer** biết subject để đăng ký, rồi tự xử lý khi được báo.
- Thêm hệ thống mới là **thêm một observer**, subject không đổi.

**Bản chất:** tách **"chuyện gì đã xảy ra"** khỏi **"ai phản ứng thế nào"**. UI phụ thuộc gameplay, không ngược lại.

### 3. Applicability: khi nào nên và không nên dùng

<div class="cols">
<div>

**✅ Nên dùng**

- Một thay đổi làm **nhiều object** phản ứng, danh sách có thể đổi
- Gameplay không được biết UI, VFX, audio (nền tảng của MVC/MVP/MVVM)
- Hệ thống phụ cần nghe ngóng: analytics, achievement, tutorial, quest

</div>
<div>

**❌ Không nên**

- Một bên nhận, cố định, luôn cần: `Gun` gọi thẳng `ammo.Consume()`
- Cần **giá trị trả về** hoặc **thứ tự chặt chẽ**
- Luồng quan trọng cần đọc từ trên xuống, tránh "event spaghetti"

</div>
</div>

> [!TIP]
> **Chỉ một bên nhận thì có cần không?** Bên nhận **là phụ** (UI, âm thanh): vẫn nên dùng event, vì lợi ích là gameplay không phụ thuộc UI. Bên nhận **là phần không thể thiếu** (trừ đạn khi bắn): gọi trực tiếp.

---

## Giai đoạn 2 — How

### 4. Structure: cấu trúc tổng quát

```mermaid
classDiagram
    class Subject {
        -List~IObserver~ observers
        +Attach(IObserver o)
        +Detach(IObserver o)
        #Notify()
    }
    class IObserver {
        <<interface>>
        +OnNotify(data)
    }
    class ConcreteSubject {
        -state
        +ChangeState()
    }
    class ConcreteObserverA {
        +OnNotify(data)
    }
    class ConcreteObserverB {
        +OnNotify(data)
    }
    Subject <|-- ConcreteSubject
    Subject o--> "0..*" IObserver
    IObserver <|.. ConcreteObserverA
    IObserver <|.. ConcreteObserverB
    ConcreteObserverA ..> ConcreteSubject : subscribes
```

| Vai trò | Trách nhiệm | Trong ví dụ |
|---|---|---|
| **Subject** (Publisher) | Giữ danh sách, cho đăng ký/hủy, gửi thông báo | `PlayerHealth` |
| **Observer** (Subscriber) | Khai báo method nhận tin | `IHealthObserver` hoặc chữ ký delegate |
| **Concrete Observer** | Phản ứng | `HealthBarUI`, `CameraShake` |

| Kiểu gửi | Cách làm | Đánh đổi |
|---|---|---|
| **Push** | Gửi kèm dữ liệu: `OnDamaged(damage, currentHp)` | Tiện, nhưng nhận cả thứ không cần |
| **Pull** | Chỉ báo "có đổi", observer tự hỏi `subject.CurrentHp` | Linh hoạt, nhưng phải biết subject |

> [!NOTE]
> C# đã có sẵn **`delegate` và `event`**, chính là Observer tích hợp trong ngôn ngữ. Bạn hầu như không cần tự viết `Attach/Detach`.

### 5. Implementation: triển khai trong Unity

Có 4 cách, mỗi cách hợp một tình huống:

| Cách | Dùng khi |
|---|---|
| **A. C# `event`** | Mặc định, code ↔ code |
| **B. `UnityEvent`** | Designer kéo thả phản ứng trong Inspector |
| **C. Interface** | Nhiều thông báo liên quan, hoặc cần kiểm soát thứ tự |
| **D. SO event channel** | Hai bên ở khác scene, không tham chiếu được nhau |

#### Cách A: C# `event` (mặc định nên dùng)

```csharp
public class Health : MonoBehaviour
{
    [SerializeField] private int maxHp = 100;
    public int Current { get; private set; }
    public int Max => maxHp;

    // event: bên ngoài chỉ được += / -=, KHÔNG được Invoke hay gán đè (=)
    public event Action<int, int> Damaged;   // (damage, currentHp)
    public event Action Died;

    void Awake() => Current = maxHp;

    public void TakeDamage(int dmg)
    {
        if (Current <= 0) return;
        Current = Mathf.Max(0, Current - dmg);
        Damaged?.Invoke(dmg, Current);          // ?. phòng khi chưa có ai nghe
        if (Current == 0) Died?.Invoke();
    }
}
```

```csharp
public class HealthBarUI : MonoBehaviour
{
    [SerializeField] private Health target;
    [SerializeField] private UnityEngine.UI.Image fill;

    // Cặp OnEnable/OnDisable là quy tắc vàng: đăng ký ở đâu thì hủy ở đó
    void OnEnable()  { target.Damaged += HandleDamaged; Refresh(); }
    void OnDisable() { target.Damaged -= HandleDamaged; }

    private void HandleDamaged(int dmg, int hp) => Refresh();
    private void Refresh() => fill.fillAmount = (float)target.Current / target.Max;
}

public class CameraShakeOnHit : MonoBehaviour
{
    [SerializeField] private Health target;
    [SerializeField] private CameraShake shake;
    void OnEnable()  => target.Damaged += OnDamaged;
    void OnDisable() => target.Damaged -= OnDamaged;
    private void OnDamaged(int dmg, int hp) => shake.Shake(Mathf.Clamp01(dmg / 30f));
}
```

`Health` **không biết gì** về UI, camera, audio. Thêm rung tay cầm thì tạo `GamepadRumbleOnHit`.

> [!WARNING]
> **Đừng bỏ từ khóa `event`.** Không có nó, class khác viết được `health.Damaged = MyHandler;` (**xóa sạch observer khác**) hoặc tự `Invoke` giả mạo. Có `event` thì bên ngoài chỉ `+=` và `-=`.

#### Cách B: `UnityEvent` (cho designer)

```csharp
using UnityEngine.Events;

public class PressurePlate : MonoBehaviour
{
    public UnityEvent onPressed;          // hiện trong Inspector
    public UnityEvent<float> onWeightChanged;

    void OnTriggerEnter(Collider other)
    {
        if (other.CompareTag("Player")) onPressed.Invoke();
    }
}
```

Designer kéo `Door.Open()`, `AudioSource.Play()` vào `onPressed`, không cần code.

| | C# `event` | `UnityEvent` |
|---|---|---|
| Hiệu năng | Nhanh | Chậm hơn, có alloc ở lần invoke đầu |
| Cấu hình trong Inspector | ❌ | ✅ |
| "Find usages" trong IDE | ✅ | ❌ liên kết nằm trong scene/prefab |
| Đổi tên method | ✅ compile error | ❌ mất liên kết âm thầm |

#### Cách C: Interface observer (kiểu GoF)

```csharp
public interface IHealthObserver { void OnHealthChanged(int hp, int max); }

public class Health : MonoBehaviour
{
    private readonly List<IHealthObserver> _observers = new();
    public void Register(IHealthObserver o)   { if (!_observers.Contains(o)) _observers.Add(o); }
    public void Unregister(IHealthObserver o) => _observers.Remove(o);
    private void Notify()
    {
        // duyệt ngược: an toàn nếu observer tự Unregister trong lúc được báo
        for (int i = _observers.Count - 1; i >= 0; i--) _observers[i].OnHealthChanged(Current, Max);
    }
    // ...
}
```

#### Cách D: Event Channel bằng ScriptableObject

HUD ở `UI.unity`, Player ở `Level01.unity`: dùng một **asset trung gian** làm kênh phát sóng.

```csharp
[CreateAssetMenu(menuName = "Events/Int Event Channel")]
public class IntEventChannelSO : ScriptableObject
{
    public event Action<int> Raised;
    public void Raise(int value) => Raised?.Invoke(value);
}

// Player (scene Level01): kéo asset "PlayerHpChanged" vào
public class Health : MonoBehaviour
{
    [SerializeField] private IntEventChannelSO hpChangedChannel;
    public void TakeDamage(int dmg) { /* ... */ hpChangedChannel.Raise(Current); }
}

// HUD (scene UI): kéo CÙNG asset đó vào
public class HpLabel : MonoBehaviour
{
    [SerializeField] private IntEventChannelSO hpChangedChannel;
    [SerializeField] private TMPro.TMP_Text label;
    void OnEnable()  => hpChangedChannel.Raised += Show;
    void OnDisable() => hpChangedChannel.Raised -= Show;
    private void Show(int hp) => label.text = hp.ToString();
}
```

Unity dùng cách này trong dự án mẫu *Open Project (Chop Chop)*. Hai bên chỉ cùng biết asset kênh.

> [!CAUTION]
> Asset SO không bị reset giữa các lần Play trong Editor. Quên `-=` thì delegate vẫn giữ object đã bị destroy. **Luôn hủy đăng ký trong `OnDisable`.**

### 6. Refactoring: từ gọi trực tiếp sang Observer

**Bước 0: nhận diện.** Trong `TakeDamage()`, trừ máu là việc chính. Rung camera, âm thanh, UI, analytics chỉ là *phản ứng*.

**Bước 1: đặt tên sự kiện** ở thì quá khứ (`Damaged`, `Died`, `Healed`) và chọn dữ liệu đi kèm (`damage`, `currentHp`).

**Bước 2: thêm event và invoke**, nhưng **giữ nguyên các lời gọi cũ**. Game vẫn chạy như cũ.

**Bước 3: chuyển từng phản ứng.** Tạo `CameraShakeOnHit`, **xóa** lời gọi và field `cameraShake`, chạy thử, commit. Làm tiếp với audio, UI.

<div class="ba">
<div class="before">
<div class="ba-title">Before</div>

```csharp
public void TakeDamage(int dmg)
{
    hp -= dmg;
    healthBar.SetValue(hp / 100f);
    cameraShake.Shake(0.2f);
    audioManager.Play("hurt");
    if (hp < 20) vignette.Show();
    Analytics.Log("player_damaged", dmg);
    if (hp <= 0) {
        gameOverScreen.Show();
        achievements.Unlock("first_death");
    }
}
```

</div>
<div class="after">
<div class="ba-title">After</div>

```csharp
public event Action<int, int> Damaged;
public event Action Died;

public void TakeDamage(int dmg)
{
    if (hp == 0) return;   // chết rồi thì không báo Died lần nữa
    hp = Mathf.Max(0, hp - dmg);
    Damaged?.Invoke(dmg, hp);
    if (hp == 0) Died?.Invoke();
}
// 6 field tham chiếu đã biến mất.
// Mỗi hệ thống tự đăng ký trong OnEnable.
```

</div>
</div>

<details>
<summary>Vì sao làm như vậy?</summary>

- **Chữ ký `Action<int,int>`** là *hợp đồng* duy nhất. Subject chỉ biết "có ai đó nhận `(int, int)`".
- **Mỗi phản ứng một class** vì lý do thay đổi khác nhau: designer chỉnh rung, sound designer đổi âm thanh, PM thêm analytics. Không ai phải sửa chung `PlayerHealth.cs`.

</details>

**Bước 4: kiểm tra.** Mở scene **không có** UI, audio, achievement: vẫn chạy, vì không ai đăng ký thì `?.Invoke` bỏ qua. `PlayerHealth` giờ dùng lại được cho Enemy hay thùng gỗ.

### 7. Examples: ví dụ minh họa

#### Ví dụ cơ bản: đếm coin

```csharp
public class Wallet : MonoBehaviour
{
    public int Coins { get; private set; }
    public event Action<int> CoinsChanged;
    public void Add(int amount) { Coins += amount; CoinsChanged?.Invoke(Coins); }
}
// CoinLabelUI, CoinSfx, "Collect 100 coins" quest: cả 3 đều nghe CoinsChanged.
```

#### Ví dụ thực tế 1: Achievement không làm bẩn gameplay

```csharp
// EnemyEvents: static class có `public static event Action<EnemyType> AnyEnemyKilled;`
public class AchievementTracker : MonoBehaviour
{
    [SerializeField] private Health playerHealth;
    private int _kills;

    void OnEnable()
    {
        playerHealth.Died += OnPlayerDied;
        EnemyEvents.AnyEnemyKilled += OnEnemyKilled;     // static event: xem lưu ý ở mục 9
    }
    void OnDisable()
    {
        playerHealth.Died -= OnPlayerDied;
        EnemyEvents.AnyEnemyKilled -= OnEnemyKilled;
    }

    private void OnPlayerDied() => Unlock("first_death");
    private void OnEnemyKilled(EnemyType type) { if (++_kills == 100) Unlock("centurion"); }
    private void Unlock(string id) { /* ... */ }
}
```

Gameplay **không có dòng nào nhắc tới achievement**. Bản demo không cần thì đừng đặt `AchievementTracker` vào scene.

#### Ví dụ thực tế 2: tách Model và View

```csharp
// Model thuần C#, không biết Unity UI tồn tại → unit test được
public class Inventory
{
    private readonly List<Item> _items = new();
    public IReadOnlyList<Item> Items => _items;
    public event Action<Item> ItemAdded;
    public event Action<Item> ItemRemoved;
    public void Add(Item item)    { _items.Add(item); ItemAdded?.Invoke(item); }
    public void Remove(Item item) { if (_items.Remove(item)) ItemRemoved?.Invoke(item); }
}
// View (MonoBehaviour) nghe ItemAdded/ItemRemoved để tạo/xóa slot UI.
```

#### Observer có sẵn

- **UI:** `Button.onClick`, `Slider.onValueChanged`, `Toggle.onValueChanged`
- **Engine:** `SceneManager.sceneLoaded`, `Application.logMessageReceived`, `Application.focusChanged`
- **Input System:** `InputAction.performed += ctx => ...`
- **.NET:** `IObservable<T>` / `IObserver<T>`, nền tảng của Rx (UniRx, R3)

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| Subject không biết observer cụ thể | **Khó truy vết:** phải đi tìm mọi chỗ `+=` |
| Thêm phản ứng không sửa subject (OCP) | **Quên hủy đăng ký** gây leak, gọi vào object đã destroy |
| Gameplay không biết UI | **Thứ tự gọi** không nên dựa vào (khó kiểm soát `OnEnable`) |
| Bật/tắt tính năng lúc runtime | **Dây chuyền:** A phát, B nghe rồi phát tiếp, dễ thành vòng lặp |
| Nền tảng của MVVM, data binding, reactive | Một observer ném exception **chặn các observer sau** |

### 9. Common Mistakes: lỗi thường gặp

<details>
<summary>1. Quên hủy đăng ký (lỗi số 1, không có đối thủ)</summary>

```csharp
void Start() { player.Health.Damaged += OnDamaged; }   // ❌ không có -=
```

Khi UI này bị `Destroy` (đổi scene, đóng popup), `Health` vẫn giữ delegate trỏ tới nó. Lần sau player trúng đòn, `OnDamaged` chạy trên object đã chết, dẫn tới `MissingReferenceException` khi truy cập `transform`/`fill`, và object C# không bao giờ được GC thu hồi (**memory leak**).

✅ **Quy tắc:** `+=` trong `OnEnable`, `-=` trong `OnDisable` (hoặc `Awake`/`OnDestroy` nếu cần nghe cả khi bị disable). Luôn viết cặp này **cùng lúc**.

</details>

<details>
<summary>2. Static event không bao giờ được dọn</summary>

`public static event Action<EnemyType> AnyEnemyKilled;` rất tiện, nhưng static sống suốt vòng đời app. Kết hợp với **Enter Play Mode Options** (tắt Domain Reload để vào Play nhanh hơn), các handler từ lần Play trước **vẫn còn** trong lần Play sau. ✅ Hủy đăng ký cẩn thận, và reset static bằng `[RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.SubsystemRegistration)]`.

</details>

<details>
<summary>3. Dùng lambda rồi không hủy được</summary>

```csharp
void OnEnable()  { health.Damaged += (d, hp) => Refresh(); }
void OnDisable() { health.Damaged -= (d, hp) => Refresh(); }   // ❌ lambda mới, khác instance → không gỡ được gì
```

✅ Dùng method có tên, hoặc lưu lambda vào một field rồi `+=`/`-=` cùng field đó.

</details>

<details>
<summary>4. Không dùng từ khóa <code>event</code></summary>

Xem cảnh báo ở mục 5A. Bên ngoài có thể gán đè `=` và xóa hết observer.

</details>

<details>
<summary>5. Event spaghetti: mọi thứ đều là event</summary>

`GameManager` phát `OnLevelStart` → `Spawner` nghe rồi phát `OnEnemiesSpawned` → `UI` nghe rồi phát `OnHudReady` → `Tutorial` nghe… Không ai đọc được luồng khởi động game. ✅ **Luồng chính, có thứ tự** thì gọi trực tiếp hoặc dùng một bộ điều phối rõ ràng. Event dành cho **phản ứng phụ** (side effects).

</details>

<details>
<summary>6. Observer sửa subject trong lúc đang được thông báo</summary>

Trong handler của `Damaged`, observer gọi `health.TakeDamage()` (phản sát thương), gây đệ quy. Hoặc observer tự `-=` chính nó trong lúc subject đang duyệt `List`, gây `InvalidOperationException` (với cách tự viết bằng List). ✅ Duyệt ngược, duyệt trên bản sao, hoặc hoãn thay đổi.

</details>

<details>
<summary>7. Gửi event mỗi frame cho dữ liệu liên tục</summary>

`PositionChanged?.Invoke(transform.position)` trong `Update` của 200 object, mỗi lần đi qua 5 observer. Với dữ liệu thay đổi liên tục, đôi khi **observer tự đọc (polling) trong `Update`** lại đơn giản và rẻ hơn. Event hợp với **những thay đổi rời rạc**.

</details>

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Thể hiện ở Observer |
|---|---|
| **Loose coupling** | Hai bên chỉ biết nhau qua chữ ký event |
| **Dependency Inversion** | UI phụ thuộc abstraction (event) của gameplay |
| **Open/Closed** | Thêm observer không sửa subject |
| **Single Responsibility** | Subject lo trạng thái, mỗi observer lo một phản ứng |
| **Hollywood Principle** | "Don't call us, we'll call you": subject chủ động báo |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

<details>
<summary>a) Event Bus / Message Broker (Pub-Sub toàn cục)</summary>

Một hub trung tâm, publisher và subscriber **không biết nhau và cũng không biết subject**, chỉ biết *kiểu message*:

```csharp
public static class EventBus<T> where T : struct
{
    private static event Action<T> _handlers;
    public static void Subscribe(Action<T> h)   => _handlers += h;
    public static void Unsubscribe(Action<T> h) => _handlers -= h;
    public static void Publish(T evt)           => _handlers?.Invoke(evt);
}

public struct EnemyKilled { public EnemyType Type; public Vector3 Position; }

// Ở đâu đó:  EventBus<EnemyKilled>.Publish(new EnemyKilled { Type = type, Position = pos });
// Ở chỗ khác: EventBus<EnemyKilled>.Subscribe(OnEnemyKilled);
```

Rất tiện, nhưng **dễ lạm dụng nhất**: mọi thứ đều có thể nghe mọi thứ, phụ thuộc trở nên vô hình. Dùng cho sự kiện *toàn cục thật sự* (analytics, achievement, audio).

</details>

<details>
<summary>b) ScriptableObject Event Channel</summary>

Xem mục 5D. Một dạng event bus nhưng **có tên, có asset, kéo thả được**, nên nhìn thấy trong Inspector ai đang dùng kênh nào.

</details>

<details>
<summary>c) Observable property / Reactive value</summary>

Gói một giá trị kèm event khi nó đổi:

```csharp
public class Observable<T>
{
    private T _value;
    public event Action<T> Changed;
    public T Value
    {
        get => _value;
        set { if (EqualityComparer<T>.Default.Equals(_value, value)) return; _value = value; Changed?.Invoke(value); }
    }
}
// public Observable<int> Hp = new();   →   Hp.Changed += UpdateBar;
```

Đây là nền tảng của data binding (MVVM), và của các thư viện như UniRx / R3 (`ReactiveProperty<T>`).

</details>

<details>
<summary>d) Weak event</summary>

Observer được giữ bằng `WeakReference` nên không chặn GC. Ít dùng trong Unity vì vấn đề thật sự thường là *object Unity đã bị destroy* chứ không phải GC, và `WeakReference` không giải quyết được chuyện đó.

</details>

<details>
<summary>e) Queued / deferred events</summary>

Gom event vào hàng đợi và xử lý ở cuối frame (hoặc frame sau). Cách này tránh đệ quy, tránh sửa danh sách khi đang duyệt, và kiểm soát được thứ tự. Đây là chủ đề của pattern *Event Queue* trong *Game Programming Patterns*.

</details>

### 12. Related Patterns: phân biệt theo Intent

#### Observer vs Mediator: cặp dễ nhầm nhất

**Logic "ai phản ứng thế nào" nằm ở đâu?** Rải ở bên nhận là Observer. Tập trung một chỗ là Mediator.

| | Observer | Mediator |
|---|---|---|
| **Intent** | **Thông báo** một-nhiều | **Điều phối** nhiều-nhiều |
| **Hướng** | Một chiều: subject → observers | Hai chiều: component ↔ mediator |
| **Biết bên nhận?** | Không | Biết rõ từng component |
| **Ví dụ** | `Health.Damaged` → UI, SFX, camera | Màn tạo nhân vật: chọn class thì lọc vũ khí, đổi preview |

Hai pattern hay đi cùng: component báo mediator *qua event*, mediator ra lệnh lại.

#### Các pattern khác

| Pattern | Khác Observer ở đâu |
|---|---|
| **Event Bus (Pub-Sub)** | Có **trung gian**, hai bên không biết nhau. Tách rời hơn nhưng khó lần dấu hơn |
| **Command** | *Yêu cầu* việc cần làm (`Attack`). Event báo việc *đã* xảy ra (`Died`) |
| **Chain of Responsibility** | Request **dừng** ở handler xử lý được. Observer thì **mọi** bên đều nhận |

### 13. Pattern Combination: kết hợp với pattern khác

| Kết hợp | Để làm gì |
|---|---|
| **+ Mediator** | Component phát event, mediator điều phối (phổ biến trong UI) |
| **+ State** | `StateMachine.OnStateChanged` cho animation, UI |
| **+ Command** | `InputAction.performed` tạo ra command |
| **+ Singleton / Service Locator** | Truy cập event bus toàn cục |
| **+ MVC/MVP/MVVM** | Model phát, View/Presenter nghe. Ứng dụng lớn nhất trong UI |
| **+ Flyweight** | Một asset kênh SO dùng chung cho mọi bên |

```mermaid
flowchart LR
    M[Model: Inventory] -- ItemAdded --> P[Presenter]
    P -- cập nhật --> V[View: InventoryUI]
    V -- onClick --> P
    P -- gọi --> M
```

---

## Bài tập thực hành

**Bài 1: tự triển khai.** `ScoreSystem` có event `ScoreChanged(int)` và `HighScoreBeaten(int)`. Viết 3 observer: label điểm, hiệu ứng "+10", âm thanh phá kỷ lục. Nhớ cặp `OnEnable/OnDisable`.

<details>
<summary>Xem gợi ý</summary>

- `HighScoreBeaten` chỉ phát **một lần** mỗi lượt chơi.
- Hiệu ứng "+10" cần *lượng thay đổi*, không chỉ điểm mới. Push thêm `delta`, hay để observer tự lưu điểm cũ?

</details>

**Bài 2: refactor.** `Chest.Open()` gọi `inventory.Add()`, `questLog.Check()`, `audio.Play("chest")`, `vfx.Spawn("sparkle")`, `tutorial.Advance()`. Cái nào **giữ trực tiếp**, cái nào thành **event**? Vì sao?

<details>
<summary>Xem gợi ý</summary>

`inventory.Add()` là **phần cốt lõi** của mở rương: giữ trực tiếp hoặc qua interface. Còn lại là **phản ứng phụ**: chuyển thành `event Action<Chest, Loot> Opened`.

</details>

**Bài 3: mở rộng.** Thêm "rung tay cầm khi máu < 20%" và "gửi analytics khi chết" vào `Health` ở mục 5. Phải sửa bao nhiêu dòng trong `Health.cs`? (Đáp án đúng là 0.)

**Bài 4: giải cách khác.** Làm HUD bằng: polling `player.Hp` trong `Update`, C# event, SO event channel với HUD ở **scene additive riêng**. Cách nào đơn giản nhất, chạy được khi tách scene, dễ debug nhất?

**Bài 5: dự án của bạn.** Tìm mọi chỗ `+=` với event và kiểm tra có `-=` tương ứng không. Khả năng cao bạn sẽ thấy ít nhất một chỗ thiếu.

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Gọi trực tiếp mọi hệ thống cần phản ứng thì coupling chặt, khó test, thêm phản ứng là phải sửa |
| **What** | Quan hệ một-nhiều: subject phát tin, observer tự đăng ký nhận |
| **How** | `event Action<...>`, `+=` trong `OnEnable`, `-=` trong `OnDisable`. Unity có thêm `UnityEvent` và SO event channel |
| **When** | Một thay đổi gây nhiều phản ứng phụ, hoặc gameplay không được biết UI. Không dùng khi cần thứ tự hay giá trị trả về |
| **Trade-off** | Được: loose coupling, dễ mở rộng, tách tầng. Mất: khó truy vết, dễ leak nếu quên hủy, thứ tự không rõ |
