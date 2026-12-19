---
title: Observer
slug: observer
kind: pattern
order: 3
stage: Chặng 1 — Gameplay hằng ngày
category: Behavioral
difficulty: 2
frequency: Rất cao
tagline: Định nghĩa quan hệ một-nhiều: khi một object thay đổi, mọi object phụ thuộc được thông báo tự động.
unity: C# event, UnityEvent, HP bar, achievement, analytics, âm thanh khi nhặt đồ
---

# Observer Pattern

> **Intent:** Định nghĩa một **quan hệ phụ thuộc một-nhiều** giữa các object, sao cho khi một object (*subject*) thay đổi trạng thái thì **tất cả các object phụ thuộc (*observers*) được thông báo và cập nhật tự động**.

<div class="key-box">

**Một câu để nhớ:** *"Đừng gọi tôi, để tôi gọi bạn." Subject chỉ việc phát tin "có chuyện xảy ra", còn ai quan tâm thì tự đăng ký nghe.*

**Ẩn dụ đời thường:** Bạn subscribe một kênh YouTube. Kênh không cần biết bạn là ai, chỉ cần khi có video mới thì gửi thông báo cho mọi người đã subscribe. Bạn muốn ngừng thì unsubscribe.

</div>

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

Player bị trúng đòn. Khi đó cần: cập nhật **thanh máu**, chạy **hiệu ứng rung màn hình**, phát **âm thanh**, nếu máu < 20% thì hiện **viền đỏ**, gửi **analytics**, và nếu chết thì mở **màn hình Game Over** và mở khóa **achievement** "Chết lần đầu".

Cách viết "thẳng":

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

**Code thông thường gãy ở đâu?**

| Vấn đề | Hậu quả thực tế |
|---|---|
| **`PlayerHealth` phụ thuộc vào 6+ hệ thống** | Muốn test `PlayerHealth` phải dựng cả UI, camera, audio… Muốn dùng lại cho Enemy thì kéo theo cả mớ |
| **Mỗi tính năng mới phải sửa `PlayerHealth`** | Thêm "rung tay cầm khi trúng đòn" → mở `PlayerHealth.cs` sửa tiếp. Vi phạm Open/Closed |
| **Phụ thuộc theo hướng ngược** | Gameplay (tầng dưới) đi biết UI (tầng trên). Đổi UI là ảnh hưởng tới gameplay |
| **NullReferenceException** | Scene test không có `AchievementSystem` → game crash khi player trúng đòn |
| **Thứ tự scene / prefab rắc rối** | HUD nằm ở scene khác (additive) → không kéo thả được tham chiếu trong Inspector |

> [!NOTE]
> Mùi code cần nhận ra: một class **gọi trực tiếp tới nhiều hệ thống không liên quan** chỉ để "báo cho chúng biết" là có chuyện xảy ra. Class đó đang làm việc của một tổng đài viên.

### 2. Solution & Intent: ý tưởng giải quyết

Đảo ngược phụ thuộc: `PlayerHealth` **không gọi ai cả**. Nó chỉ **công bố** "máu đã thay đổi" và "đã chết". Các hệ thống quan tâm **tự đăng ký** (subscribe) để được báo.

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

- **Subject** (`PlayerHealth`) chỉ biết: "tôi có một danh sách người nghe, và họ có một method nhận thông báo". Không biết họ là UI hay audio.
- **Observer** (`HealthBarUI`…) biết subject để đăng ký, rồi tự xử lý khi được báo.
- Thêm hệ thống mới thì chỉ cần **thêm một observer**. `PlayerHealth` không đổi.

**Bản chất:** Observer tách **"chuyện gì đã xảy ra"** (trách nhiệm của subject) khỏi **"ai phản ứng và phản ứng thế nào"** (trách nhiệm của observer). Mũi tên phụ thuộc được đảo ngược: UI phụ thuộc gameplay, gameplay không phụ thuộc UI.

### 3. Applicability: khi nào nên và không nên dùng

**✅ Nên dùng khi:**

- Một thay đổi ở object A cần làm **nhiều object khác** phản ứng, và **danh sách đó có thể thay đổi** (thêm/bớt tính năng, bật/tắt lúc runtime).
- Muốn **tầng dưới (gameplay, model) không biết tầng trên (UI, VFX, audio)**. Đây chính là nền tảng của MVC/MVP/MVVM.
- Các hệ thống **phụ** (analytics, achievement, tutorial, quest) cần "nghe ngóng" gameplay mà không làm bẩn code gameplay.

**❌ Không nên dùng khi:**

- Chỉ có **đúng một bên nhận, cố định, và luôn cần**. Gọi trực tiếp rõ ràng hơn. `Gun` gọi `ammo.Consume()` là quan hệ trực tiếp, không cần event.
- Cần **giá trị trả về** hoặc **thứ tự thực thi chặt chẽ** (A phải chạy xong rồi B mới chạy). Event không đảm bảo thứ tự một cách rõ ràng, và nhiều observer không thể cùng "trả lời".
- Luồng logic **quan trọng cần đọc được từ trên xuống**. Lạm dụng event khiến không ai biết bấm nút xong chuyện gì xảy ra ("event spaghetti").

> [!TIP]
> **"Chỉ có 1 bên nhận thì có cần Observer không?"** Nếu bên nhận đó **là phụ** (UI, âm thanh, hiệu ứng), mình vẫn dùng event, vì lợi ích chính là *gameplay không phụ thuộc UI*, không phải số lượng người nghe. Còn nếu bên nhận **là một phần không thể thiếu của logic** (trừ đạn khi bắn), hãy gọi trực tiếp.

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
| **Subject / Publisher** | Giữ danh sách observer, cho phép đăng ký/hủy, gửi thông báo khi có thay đổi | `PlayerHealth` |
| **Observer / Subscriber** (interface) | Khai báo method nhận thông báo | `IHealthObserver` (hoặc chữ ký delegate) |
| **Concrete Observer** | Phản ứng với thông báo | `HealthBarUI`, `CameraShake`… |

**Push vs Pull:**
- **Push:** subject gửi kèm dữ liệu: `OnDamaged(int damage, int currentHp)`. Tiện, nhưng observer nhận cả những thứ không cần.
- **Pull:** subject chỉ báo "có thay đổi", observer tự hỏi lại: `subject.CurrentHp`. Linh hoạt hơn, nhưng observer phải biết subject.

> [!NOTE]
> Trong C#, bạn **hầu như không cần tự viết** `List<IObserver>` + `Attach/Detach`. Ngôn ngữ đã có sẵn **`delegate` và `event`**, chính là Observer pattern được tích hợp vào ngôn ngữ. Cấu trúc GoF ở trên giúp bạn hiểu bên trong `event` hoạt động thế nào.

### 5. Implementation: triển khai trong Unity

Trong Unity có 4 cách hay dùng. Mỗi cách hợp với một tình huống.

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

`Health` bây giờ **không biết gì** về UI, camera hay audio. Thêm tính năng rung tay cầm thì tạo `GamepadRumbleOnHit`, không đụng `Health`.

> [!WARNING]
> **Vì sao phải dùng từ khóa `event`?** Nếu chỉ khai báo `public Action<int,int> Damaged;` (không có `event`), class khác có thể viết `health.Damaged = MyHandler;`, **xóa sạch mọi observer khác**, hoặc tự `health.Damaged.Invoke(...)` giả mạo sự kiện. Từ khóa `event` chỉ cho phép bên ngoài `+=` và `-=`.

#### Cách B: `UnityEvent` (cho designer kéo thả)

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

Designer kéo `Door.Open()`, `Light.SetActive(true)`, `AudioSource.Play()` vào `onPressed` mà không cần code. Rất hợp cho level design và puzzle.

| | C# `event` | `UnityEvent` |
|---|---|---|
| Hiệu năng | Nhanh | Chậm hơn và có alloc khi invoke lần đầu (không đáng kể nếu không gọi mỗi frame) |
| Cấu hình trong Inspector | ❌ | ✅ |
| Truy vết trong IDE ("Find usages") | ✅ | ❌ (liên kết nằm trong file scene/prefab, rất khó tìm "ai đang nghe") |
| An toàn khi đổi tên method | ✅ compile error | ❌ hỏng âm thầm (method bị đổi tên → liên kết mất) |
| Khi nào dùng | Code ↔ code | Designer cấu hình phản ứng trong level |

#### Cách C: Interface observer (đúng kiểu GoF)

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

Hữu ích khi observer cần nhận **nhiều loại thông báo liên quan** (một interface với 3–4 method), hoặc khi bạn muốn kiểm soát thứ tự hay ưu tiên.

#### Cách D: Event Channel bằng ScriptableObject (khi subject và observer không thể tham chiếu nhau)

HUD nằm ở scene `UI.unity`, Player nằm ở scene `Level01.unity`. Không thể kéo thả tham chiếu giữa hai scene. Giải pháp: một **asset trung gian** làm "kênh phát sóng".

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

Cách này được Unity giới thiệu trong dự án mẫu *Open Project (Chop Chop)* và các bài nói về kiến trúc với ScriptableObject. Subject và observer **chỉ cùng biết asset kênh**, không biết nhau.

> [!CAUTION]
> Event channel SO tồn tại qua các lần Play trong Editor (asset không bị reset). Nếu một observer quên `-=` thì sau khi thoát Play Mode, delegate vẫn giữ tham chiếu tới object đã bị destroy. Vì vậy **luôn hủy đăng ký trong `OnDisable`**.

### 6. Refactoring: từ gọi trực tiếp sang Observer

**Bước 0: nhận diện.** Trong `TakeDamage()` có 6 lời gọi tới 6 hệ thống. Hỏi: *những lời gọi này có phải một phần của việc "nhận sát thương" không?* Trừ máu thì có. Rung camera, âm thanh, UI, analytics thì **không**: chúng là *phản ứng* với việc nhận sát thương.

**Bước 1: xác định "sự kiện" nào xảy ra**, đặt tên ở thì quá khứ (sự việc đã xảy ra): `Damaged`, `Died`, `Healed`. Quyết định dữ liệu đi kèm (push): `damage`, `currentHp`.

> **Vì sao cần một "interface" (ở đây là chữ ký delegate `Action<int,int>`)?** Đó là *hợp đồng* duy nhất giữa subject và observer. Subject chỉ biết "có ai đó nhận `(int, int)`", không biết họ là class gì. Nhờ vậy subject độc lập với mọi observer.

**Bước 2: thêm event và invoke nó**, nhưng **giữ nguyên các lời gọi cũ**. Game vẫn chạy y như cũ.

**Bước 3: chuyển từng phản ứng sang observer.** Tạo `CameraShakeOnHit` để đăng ký `Damaged`, rồi **xóa** dòng `cameraShake.Shake()` và field `cameraShake` khỏi `PlayerHealth`. Chạy thử, commit. Làm tiếp với audio, UI…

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
    hp = Mathf.Max(0, hp - dmg);
    Damaged?.Invoke(dmg, hp);
    if (hp == 0) Died?.Invoke();
}
// 6 field tham chiếu đã biến mất.
// Mỗi hệ thống tự đăng ký trong OnEnable.
```

</div>
</div>

> **Vì sao tách phản ứng sang class riêng?** Vì mỗi phản ứng có **lý do thay đổi riêng**: designer muốn rung camera mạnh hơn, sound designer đổi âm thanh, PM thêm analytics. Trước đây mọi thay đổi đều sửa `PlayerHealth.cs`. Giờ mỗi người sửa file của mình.

**Bước 4: kiểm tra.** Mở một scene test **không có** UI, audio, achievement. `PlayerHealth` vẫn chạy bình thường, không còn `NullReferenceException`, vì không ai đăng ký thì event chỉ là `null` và `?.Invoke` bỏ qua.

**Lợi ích thu được:** (1) `PlayerHealth` dùng lại được cho Enemy, cho cái thùng gỗ; (2) thêm hoặc bớt phản ứng không sửa code gameplay; (3) test gameplay độc lập; (4) UI có thể nằm ở scene khác (với event channel).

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

#### Ví dụ thực tế 1: hệ thống Achievement không làm bẩn gameplay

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

Code gameplay **không có một dòng nào nhắc tới achievement**. Muốn bỏ achievement khỏi bản demo thì chỉ cần không đặt `AchievementTracker` vào scene.

#### Ví dụ thực tế 2: Model–View tách bằng Observer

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

#### Observer có sẵn trong Unity và .NET

- `Button.onClick` (UnityEvent), `Slider.onValueChanged`, `Toggle.onValueChanged`.
- `SceneManager.sceneLoaded`, `Application.logMessageReceived`, `Application.focusChanged`.
- Input System: `InputAction.performed += ctx => ...`.
- .NET: `IObservable<T>` / `IObserver<T>` (nền tảng của Rx; trong Unity có UniRx / R3).

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **Loose coupling:** subject không biết observer cụ thể | **Khó truy vết luồng chạy:** "bấm nút xong chuyện gì xảy ra?" phải đi tìm mọi chỗ `+=` |
| **Open/Closed:** thêm phản ứng mới không sửa subject | **Memory leak / lỗi gọi vào object đã destroy** nếu quên hủy đăng ký |
| Đảo ngược phụ thuộc: tầng gameplay không biết tầng UI | **Thứ tự gọi observer không nên phụ thuộc vào** (về lý thuyết là theo thứ tự đăng ký, nhưng thứ tự `OnEnable` trong Unity khó kiểm soát) |
| Bật/tắt tính năng lúc runtime (subscribe/unsubscribe) | **Hiệu ứng dây chuyền:** observer A phát event, B nghe rồi lại phát event… dẫn tới vòng lặp hoặc logic khó dự đoán |
| Nền tảng cho MVC/MVVM, data binding, reactive programming | Một observer ném exception sẽ **chặn các observer sau** (trong multicast delegate) |

### 9. Common Mistakes: lỗi thường gặp

**❌ 1. Quên hủy đăng ký (lỗi số 1, không có đối thủ)**

```csharp
void Start() { player.Health.Damaged += OnDamaged; }   // ❌ không có -=
```

Khi UI này bị `Destroy` (đổi scene, đóng popup), `Health` vẫn giữ delegate trỏ tới nó. Lần sau player trúng đòn, `OnDamaged` chạy trên object đã chết, dẫn tới `MissingReferenceException` khi truy cập `transform`/`fill`, và object C# không bao giờ được GC thu hồi (**memory leak**).

✅ **Quy tắc:** `+=` trong `OnEnable`, `-=` trong `OnDisable` (hoặc `Awake`/`OnDestroy` nếu cần nghe cả khi bị disable). Luôn viết cặp này **cùng lúc**.

**❌ 2. Static event không bao giờ được dọn**

`public static event Action<EnemyType> AnyEnemyKilled;` rất tiện, nhưng static sống suốt vòng đời app. Kết hợp với **Enter Play Mode Options** (tắt Domain Reload để vào Play nhanh hơn), các handler từ lần Play trước **vẫn còn** trong lần Play sau. ✅ Hủy đăng ký cẩn thận, và reset static bằng `[RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.SubsystemRegistration)]`.

**❌ 3. Dùng lambda rồi không hủy được**

```csharp
void OnEnable()  { health.Damaged += (d, hp) => Refresh(); }
void OnDisable() { health.Damaged -= (d, hp) => Refresh(); }   // ❌ lambda mới, khác instance → không gỡ được gì
```

✅ Dùng method có tên, hoặc lưu lambda vào một field rồi `+=`/`-=` cùng field đó.

**❌ 4. Không dùng từ khóa `event`.** Xem cảnh báo ở mục 5A. Bên ngoài có thể gán đè `=` và xóa hết observer.

**❌ 5. Event spaghetti: mọi thứ đều là event**

`GameManager` phát `OnLevelStart` → `Spawner` nghe rồi phát `OnEnemiesSpawned` → `UI` nghe rồi phát `OnHudReady` → `Tutorial` nghe… Không ai đọc được luồng khởi động game. ✅ **Luồng chính, có thứ tự** thì gọi trực tiếp hoặc dùng một bộ điều phối rõ ràng. Event dành cho **phản ứng phụ** (side effects).

**❌ 6. Observer sửa subject trong lúc đang được thông báo**

Trong handler của `Damaged`, observer gọi `health.TakeDamage()` (phản sát thương), gây đệ quy. Hoặc observer tự `-=` chính nó trong lúc subject đang duyệt `List`, gây `InvalidOperationException` (với cách tự viết bằng List). ✅ Duyệt ngược, duyệt trên bản sao, hoặc hoãn thay đổi.

**❌ 7. Gửi event mỗi frame cho dữ liệu liên tục**

`PositionChanged?.Invoke(transform.position)` trong `Update` của 200 object, mỗi lần đi qua 5 observer. Với dữ liệu thay đổi liên tục, đôi khi **observer tự đọc (polling) trong `Update`** lại đơn giản và rẻ hơn. Event hợp với **những thay đổi rời rạc**.

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Observer thể hiện nó thế nào |
|---|---|
| **Loose coupling** | Subject và observer chỉ biết nhau qua một hợp đồng tối thiểu (chữ ký event) |
| **Dependency Inversion (D)** | Tầng gameplay không phụ thuộc tầng UI. UI phụ thuộc vào abstraction (event) của gameplay |
| **Open/Closed (O)** | Thêm observer mới không sửa subject |
| **Single Responsibility (S)** | Subject lo trạng thái của nó; mỗi observer lo một phản ứng |
| **Hollywood Principle** | "Don't call us, we'll call you": observer không đi hỏi, subject chủ động báo |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

**a) Event Bus / Message Broker (Pub-Sub toàn cục).** Một hub trung tâm, publisher và subscriber **không biết nhau và cũng không biết subject**, chỉ biết *kiểu message*:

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

**b) ScriptableObject Event Channel.** Xem mục 5D. Một dạng event bus nhưng **có tên, có asset, kéo thả được**, nên nhìn thấy trong Inspector ai đang dùng kênh nào.

**c) Observable property / Reactive value.** Gói một giá trị kèm event khi nó đổi:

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

**d) Weak event.** Observer được giữ bằng `WeakReference` nên không chặn GC. Ít dùng trong Unity vì vấn đề thật sự thường là *object Unity đã bị destroy* chứ không phải GC, và `WeakReference` không giải quyết được chuyện đó.

**e) Queued / deferred events.** Gom event vào hàng đợi và xử lý ở cuối frame (hoặc frame sau). Cách này tránh đệ quy, tránh sửa danh sách khi đang duyệt, và kiểm soát được thứ tự. Đây là chủ đề của pattern *Event Queue* trong *Game Programming Patterns*.

### 12. Related Patterns: phân biệt theo Intent

#### Observer vs Mediator: cặp dễ nhầm nhất

| Tiêu chí | Observer | Mediator |
|---|---|---|
| **Intent** | **Thông báo**: một bên phát, nhiều bên nhận, quan hệ một-nhiều | **Điều phối**: gom các tương tác nhiều-nhiều phức tạp về một chỗ |
| **Ai chứa logic phản ứng?** | **Từng observer** tự quyết định phản ứng | **Mediator** chứa logic "khi A thì bảo B và C làm gì" |
| **Hướng giao tiếp** | Một chiều: subject → observers | Hai chiều: các component ↔ mediator |
| **Subject có biết ai nghe không?** | Không | Mediator biết rõ từng component |
| **Ví dụ Unity** | `Health.Damaged` → UI, SFX, camera | `CharacterCreationScreen`: chọn class thì lọc vũ khí, cập nhật preview, bật/tắt nút Confirm |

Thực tế hai pattern thường **đi cùng nhau**: các component báo cho mediator *qua event* (Observer), rồi mediator ra lệnh lại cho các component. Câu hỏi để phân biệt: **logic "ai phản ứng thế nào" nằm ở đâu?** Nằm rải ở các bên nhận thì là Observer. Nằm tập trung ở một chỗ thì là Mediator.

#### Observer vs Event Bus (Pub-Sub)

Observer cổ điển: observer **biết subject** để đăng ký (`health.Damaged += ...`). Pub-Sub: có một **trung gian**, publisher và subscriber không biết nhau. Pub-Sub tách rời hơn, nhưng cũng khó lần theo dấu vết hơn.

#### Observer vs Command

Event *thông báo một việc đã xảy ra* (`Died`). Command *yêu cầu một việc cần làm* (`KillCommand`). Cách đặt tên giúp phân biệt: event dùng thì quá khứ (`Damaged`, `Clicked`), command dùng mệnh lệnh (`Attack`, `Open`).

#### Observer vs Chain of Responsibility

Observer: **mọi** observer đều nhận thông báo. Chain of Responsibility: request đi qua chuỗi handler, **tới khi có một handler xử lý** (và có thể dừng ở đó).

### 13. Pattern Combination: kết hợp với pattern khác

- **Observer + Mediator:** component phát event lên mediator, mediator điều phối (rất phổ biến trong UI).
- **Observer + State:** `StateMachine.OnStateChanged` cho animation/UI.
- **Observer + Command:** event của input (`InputAction.performed`) tạo ra command.
- **Observer + Singleton / Service Locator:** event bus toàn cục thường được truy cập qua singleton hoặc static.
- **Observer + MVC/MVP/MVVM:** Model phát event, View/Presenter nghe. Đây là ứng dụng lớn nhất của Observer trong UI.
- **Observer + Flyweight (SO channel):** một asset kênh dùng chung cho mọi publisher và subscriber.

```mermaid
flowchart LR
    M[Model: Inventory] -- ItemAdded --> P[Presenter]
    P -- cập nhật --> V[View: InventoryUI]
    V -- onClick --> P
    P -- gọi --> M
```

---

## Bài tập thực hành

**Bài 1: tự triển khai.** Viết `ScoreSystem` có event `ScoreChanged(int newScore)` và `HighScoreBeaten(int score)`. Viết 3 observer: label điểm, hiệu ứng "+10" bay lên, và âm thanh khi phá kỷ lục. Không nhìn code mẫu, nhớ cặp `OnEnable/OnDisable`.

<details>
<summary>Xem gợi ý</summary>

- `HighScoreBeaten` chỉ nên phát **một lần** mỗi lượt chơi, khi điểm vượt kỷ lục cũ lần đầu.
- Hiệu ứng "+10" cần biết *lượng thay đổi*, không chỉ điểm mới. Bạn sẽ đổi chữ ký event thế nào? (Push thêm `delta`, hay để observer tự lưu điểm cũ?)

</details>

**Bài 2: refactor.** `Chest.Open()` đang gọi trực tiếp `inventory.Add()`, `questLog.Check()`, `audio.Play("chest")`, `vfx.Spawn("sparkle")`, `tutorial.Advance()`. Lời gọi nào nên **giữ trực tiếp**, lời gọi nào nên chuyển thành **event**? Giải thích.

<details>
<summary>Xem gợi ý</summary>

`inventory.Add()` là **một phần cốt lõi** của việc mở rương (không có nó thì mở rương vô nghĩa), nên có thể giữ trực tiếp hoặc truyền qua interface. Quest, audio, VFX, tutorial là **phản ứng phụ**, nên chuyển thành `event Action<Chest, Loot> Opened`.

</details>

**Bài 3: kiểm tra khả năng mở rộng.** Thêm tính năng "Rung tay cầm khi máu < 20%" và "Gửi analytics khi chết" vào hệ thống `Health` ở mục 5. Đếm xem bạn phải sửa bao nhiêu dòng trong `Health.cs`. Đáp án đúng là 0.

**Bài 4: giải bằng pattern khác.** Làm lại hệ thống HUD theo 3 cách: (1) HUD **polling** `player.Hp` trong `Update`, (2) C# event, (3) SO event channel, với HUD ở **scene additive riêng**. So sánh: cách nào đơn giản nhất? Cách nào chạy được khi tách scene? Cách nào dễ debug nhất?

**Bài 5: tìm trong dự án của bạn.** Tìm tất cả các chỗ `+=` với event. Với mỗi chỗ, kiểm tra có `-=` tương ứng không. Mình cá là bạn sẽ tìm thấy ít nhất một chỗ thiếu.

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Vì một class gọi trực tiếp tới mọi hệ thống cần phản ứng sẽ bị coupling chặt, khó test, và phải sửa mỗi khi thêm phản ứng |
| **What** | Quan hệ một-nhiều: subject phát thông báo, observer tự đăng ký để nhận |
| **How** | Trong C#: `event Action<...>` + `+=`/`-=` trong `OnEnable`/`OnDisable`. Trong Unity còn có `UnityEvent` và SO event channel |
| **When** | Một thay đổi gây nhiều phản ứng phụ, hoặc muốn gameplay không biết UI. **Không** dùng cho lời gọi cốt lõi cần thứ tự hoặc cần giá trị trả về |
| **Trade-off** | Được: loose coupling, dễ mở rộng, tách tầng. Mất: khó truy vết luồng, dễ leak nếu quên hủy đăng ký, thứ tự không rõ ràng |
