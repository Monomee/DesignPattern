---
title: Mediator
slug: mediator
kind: pattern
order: 12
stage: Chặng 4 — Tổ chức hệ thống lớn
stageNote: Khi project lớn lên: UI phức tạp, cây cấu trúc lồng nhau, pipeline khởi tạo, và việc nhân bản object.
category: Behavioral
difficulty: 3
frequency: Trung bình
tagline: Gom các tương tác phức tạp giữa nhiều object về một object điều phối, để các object không tham chiếu trực tiếp tới nhau.
unity: Màn hình UI có nhiều widget phụ thuộc nhau, phòng chờ multiplayer, điều phối hệ thống combat/turn
---

# Mediator Pattern

> **Intent:** Định nghĩa một object **đóng gói cách một tập object tương tác với nhau**. Mediator thúc đẩy **loose coupling** bằng cách **ngăn các object tham chiếu trực tiếp tới nhau**, và cho phép thay đổi cách chúng tương tác một cách độc lập.

<div class="key-box">

**Một câu để nhớ:** *"Đừng nói chuyện với nhau, hãy nói với điều phối viên." Thay vì N component nối dây chằng chịt N×(N−1), mỗi component chỉ nối với một trung tâm.*

**Ẩn dụ đời thường:** Đài kiểm soát không lưu. Máy bay không gọi nhau để hỏi "tôi hạ cánh được chưa?". Tất cả báo cho đài, và đài điều phối ai hạ cánh, ai chờ, ai cất cánh.

</div>

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

Màn hình **Tạo nhân vật**:

- **Dropdown Class** (Warrior/Mage/Rogue): đổi class thì **lọc lại danh sách vũ khí**, **đổi preview 3D**, **reset điểm chỉ số**.
- **Danh sách vũ khí**: chọn vũ khí thì **cập nhật preview** và **bảng chỉ số**.
- **Các slider chỉ số** (STR/INT/AGI): còn điểm thì mới cộng được, đổi thì **cập nhật bảng chỉ số** và **nhãn "Điểm còn lại"**.
- **Ô nhập tên**: tên hợp lệ **và** đã tiêu hết điểm thì mới **bật nút Confirm**.
- **Nút Random**: random tất cả các thứ trên.

Code "tự nhiên":

```csharp
public class ClassDropdown : MonoBehaviour
{
    public WeaponList weaponList; public CharacterPreview preview;
    public StatSliders stats; public ConfirmButton confirm; public StatPanel statPanel;

    public void OnChanged(CharClass c)
    {
        weaponList.FilterFor(c);
        preview.SetClass(c);
        stats.ResetPoints(c);
        statPanel.Refresh();
        confirm.Revalidate();
    }
}

public class WeaponList : MonoBehaviour
{
    public CharacterPreview preview; public StatPanel statPanel; public ClassDropdown classDropdown;
    public void OnSelected(Weapon w) { preview.SetWeapon(w); statPanel.Refresh(); /* ... */ }
}

public class StatSliders : MonoBehaviour
{
    public StatPanel statPanel; public PointsLabel pointsLabel; public ConfirmButton confirm;
    // ...
}

public class RandomButton : MonoBehaviour
{
    public ClassDropdown d; public WeaponList w; public StatSliders s; public NameInput n;   // biết tất cả
}
```

```mermaid
flowchart LR
    CD[ClassDropdown] <--> WL[WeaponList]
    CD --> PV[Preview]
    CD --> SS[StatSliders]
    CD --> CF[Confirm]
    WL --> PV
    WL --> SP[StatPanel]
    SS --> SP
    SS --> PL[PointsLabel]
    SS --> CF
    NI[NameInput] --> CF
    RB[RandomButton] --> CD & WL & SS & NI
    CD --> SP
```

**Code thông thường gãy ở đâu?**

| Vấn đề | Hậu quả thực tế |
|---|---|
| **Mạng nhện phụ thuộc** | 8 widget, mỗi cái biết 3–5 cái khác. Thêm một widget mới (chọn giới tính) phải sửa nhiều widget cũ |
| **Widget không tái sử dụng được** | `WeaponList` biết `ClassDropdown` và `StatPanel`, không mang sang màn hình Shop được |
| **Logic "luật của màn hình" bị rải rác** | "Khi nào nút Confirm bật?" Câu trả lời nằm ở 3 file khác nhau |
| **Vòng lặp cập nhật** | Dropdown đổi → WeaponList đổi → gọi ngược Dropdown → … |
| **Inspector kéo thả chằng chịt** | Mỗi widget có 4–5 field tham chiếu. Đổi prefab là mất liên kết |

> [!NOTE]
> Mùi code cần nhận ra: **một nhóm object tham chiếu chéo lẫn nhau**, và **logic tương tác giữa chúng** (luật "khi A đổi thì B, C phải thế nào") **bị rải ra trong từng object**.

### 2. Solution & Intent: ý tưởng giải quyết

1. Tạo một **Mediator** (`CharacterCreationScreen`) biết **tất cả** widget.
2. Mỗi widget **chỉ biết mediator** (hoặc chỉ phát event), và **không biết widget nào khác**.
3. Khi có chuyện xảy ra, widget **báo cho mediator**: "tôi vừa đổi giá trị".
4. **Mediator chứa toàn bộ luật tương tác**: "class đổi thì lọc vũ khí, đổi preview, reset điểm, kiểm tra nút Confirm".

```mermaid
flowchart LR
    CD[ClassDropdown] <--> M
    WL[WeaponList] <--> M
    SS[StatSliders] <--> M
    NI[NameInput] <--> M
    RB[RandomButton] <--> M
    M(("🎯 CharacterCreation<br/>Mediator"))
    M --> PV[Preview]
    M --> SP[StatPanel]
    M --> PL[PointsLabel]
    M --> CF[Confirm]
    style M fill:#f1ebfd,stroke:#7a4fd6,color:#1f2937
```

Từ N×(N−1) đường nối thành N đường nối. Widget trở nên **ngu ngơ và tái sử dụng được**: `WeaponList` chỉ biết hiển thị danh sách và báo "đã chọn". Ai muốn làm gì với lựa chọn đó là việc của mediator.

**Bản chất:** Mediator **di chuyển logic tương tác** từ "giữa các object" vào "một object trung tâm". Phức tạp không biến mất, nhưng **nằm một chỗ**.

### 3. Applicability: khi nào nên và không nên dùng

**✅ Nên dùng khi:**

- Một nhóm object **giao tiếp phức tạp, chéo nhau**, và các phụ thuộc trở nên khó hiểu.
- Muốn **tái sử dụng** các component (widget UI) ở nhiều ngữ cảnh khác nhau. Mỗi ngữ cảnh có mediator riêng với luật riêng.
- **Luật tương tác** hay thay đổi và nên nằm ở **một chỗ** để dễ đọc và dễ sửa (form UI, phòng chờ multiplayer, điều phối lượt trong turn-based).

**❌ Không nên dùng khi:**

- Chỉ có **2–3 object** với tương tác đơn giản. Nối trực tiếp hoặc dùng event là đủ.
- Tương tác là **một-nhiều đơn giản** (một bên phát, nhiều bên nghe, không có luật phối hợp). Đó là **Observer**.
- Mediator bắt đầu **làm thay** việc của các component (tự tính toán chỉ số, tự render preview). Nó đang thành **God Object**.

> [!TIP]
> **"Màn hình chỉ có 2 nút và 1 label thì có cần Mediator không?"** Không. Một `MonoBehaviour` của màn hình đăng ký `onClick` của 2 nút và cập nhật label là đủ. Thật ra, **script quản lý màn hình đó đã là một mediator ở dạng đơn giản nhất**. Pattern chỉ trở nên quan trọng khi bạn chủ động **cấm các widget biết nhau** và gom luật về đó.

---

## Giai đoạn 2 — How

### 4. Structure: cấu trúc tổng quát

```mermaid
classDiagram
    class IMediator {
        <<interface>>
        +Notify(sender, event)
    }
    class ConcreteMediator {
        -ComponentA a
        -ComponentB b
        -ComponentC c
        +Notify(sender, event)
        -ReactOnA()
        -ReactOnB()
    }
    class BaseComponent {
        #IMediator mediator
    }
    class ComponentA { +DoA() }
    class ComponentB { +DoB() }
    class ComponentC { +DoC() }
    IMediator <|.. ConcreteMediator
    BaseComponent <|-- ComponentA
    BaseComponent <|-- ComponentB
    BaseComponent <|-- ComponentC
    BaseComponent --> IMediator : báo
    ConcreteMediator --> ComponentA : ra lệnh
    ConcreteMediator --> ComponentB
    ConcreteMediator --> ComponentC
```

| Vai trò | Trách nhiệm | Trong ví dụ |
|---|---|---|
| **Mediator** (interface) | Khai báo cách component báo sự kiện | `ICreationMediator` (tùy chọn) |
| **Concrete Mediator** | Biết mọi component. **Chứa luật phối hợp** | `CharacterCreationScreen` |
| **Component (Colleague)** | Làm việc riêng của mình. **Chỉ báo cho mediator**, không biết component khác | `ClassDropdown`, `WeaponList`… |

**Hai cách component "báo" cho mediator:**
1. **Gọi trực tiếp** `mediator.Notify(this, "changed")`, theo kiểu GoF. Component biết mediator (qua interface).
2. **Phát event** (`event Action<T> Changed`), và mediator đăng ký nghe. Component **không biết cả mediator**, nên tái sử dụng tốt nhất. Trong Unity và C#, đây là cách phổ biến hơn.

### 5. Implementation: triển khai trong Unity

#### Components: "ngu ngơ", chỉ phát event và nhận lệnh

```csharp
public class OptionDropdown<T> : MonoBehaviour
{
    [SerializeField] private TMPro.TMP_Dropdown dropdown;
    private IReadOnlyList<T> _options;
    public event System.Action<T> Changed;

    public void SetOptions(IReadOnlyList<T> options, System.Func<T, string> label)
    {
        _options = options;
        dropdown.ClearOptions();
        dropdown.AddOptions(options.Select(label).ToList());   // cần using System.Linq
        dropdown.SetValueWithoutNotify(0);                     // không phát event khi set bằng code → tránh vòng lặp
    }

    void Awake() => dropdown.onValueChanged.AddListener(i => Changed?.Invoke(_options[i]));
    public T Selected => _options[dropdown.value];
    public void Select(int index) { dropdown.SetValueWithoutNotify(index); }
}
public class ClassDropdown : OptionDropdown<CharClass> { }    // Unity cần class không generic để gắn component

public class StatSliders : MonoBehaviour
{
    public event System.Action<StatBlock> Changed;
    public void SetBudget(int totalPoints, StatBlock baseStats) { /* reset slider, giới hạn max */ }
    public StatBlock Current { get; private set; }
    public int Remaining { get; private set; }
    // khi người chơi kéo slider: cập nhật Current/Remaining rồi Changed?.Invoke(Current)
}

public class ConfirmButton : MonoBehaviour
{
    [SerializeField] private UnityEngine.UI.Button button;
    public event System.Action Clicked;
    void Awake() => button.onClick.AddListener(() => Clicked?.Invoke());
    public void SetInteractable(bool on) => button.interactable = on;
}
// WeaponList, NameInput, CharacterPreview, StatPanel, PointsLabel: tương tự, không ai biết ai.
```

#### Mediator: chứa toàn bộ "luật của màn hình"

```csharp
public class CharacterCreationScreen : MonoBehaviour
{
    [Header("Components")]
    [SerializeField] private ClassDropdown classDropdown;
    [SerializeField] private WeaponList weaponList;
    [SerializeField] private StatSliders statSliders;
    [SerializeField] private NameInput nameInput;
    [SerializeField] private CharacterPreview preview;
    [SerializeField] private StatPanel statPanel;
    [SerializeField] private ConfirmButton confirm;
    [SerializeField] private UnityEngine.UI.Button randomButton;

    [Header("Data")]
    [SerializeField] private ClassDatabase db;

    void OnEnable()
    {
        classDropdown.Changed += OnClassChanged;
        weaponList.Selected   += OnWeaponSelected;
        statSliders.Changed   += OnStatsChanged;
        nameInput.Changed     += OnNameChanged;
        confirm.Clicked       += OnConfirm;
        randomButton.onClick.AddListener(OnRandom);

        classDropdown.SetOptions(db.Classes, c => c.displayName);
        OnClassChanged(classDropdown.Selected);   // trạng thái ban đầu
    }

    void OnDisable()
    {
        classDropdown.Changed -= OnClassChanged;
        weaponList.Selected   -= OnWeaponSelected;
        statSliders.Changed   -= OnStatsChanged;
        nameInput.Changed     -= OnNameChanged;
        confirm.Clicked       -= OnConfirm;
        randomButton.onClick.RemoveListener(OnRandom);
    }

    // ===== Luật tương tác: tất cả nằm ở đây, đọc từ trên xuống =====
    private void OnClassChanged(CharClass c)
    {
        weaponList.Show(db.WeaponsFor(c));
        statSliders.SetBudget(db.PointsFor(c), c.baseStats);
        preview.SetClass(c);
        RefreshDerived();
    }

    private void OnWeaponSelected(Weapon w) { preview.SetWeapon(w); RefreshDerived(); }
    private void OnStatsChanged(StatBlock s) => RefreshDerived();
    private void OnNameChanged(string n) => RefreshDerived();

    private void RefreshDerived()
    {
        statPanel.Show(Calc.FinalStats(classDropdown.Selected, weaponList.Current, statSliders.Current));
        bool valid = NameRules.IsValid(nameInput.Value) && statSliders.Remaining == 0 && weaponList.Current != null;
        confirm.SetInteractable(valid);
    }

    private void OnRandom()
    {
        classDropdown.Select(Random.Range(0, db.Classes.Count));
        OnClassChanged(classDropdown.Selected);   // gọi trực tiếp vì Select không phát event
        weaponList.SelectRandom();
        statSliders.DistributeRandom();
        nameInput.SetValue(NameRules.RandomName());
        RefreshDerived();
    }

    private void OnConfirm() { /* tạo nhân vật, chuyển scene */ }
}
```

> [!IMPORTANT]
> Câu hỏi **"khi nào nút Confirm được bật?"** giờ có câu trả lời ở **đúng một chỗ**: `RefreshDerived()`. Đây là lợi ích lớn nhất của Mediator: **luật tương tác đọc được như một tài liệu**.

> [!WARNING]
> **Tránh vòng lặp vô hạn:** khi mediator set giá trị cho widget bằng code (`dropdown.value = x`), widget **không nên** phát lại event `Changed`, nếu không mediator lại phản ứng và lại set… Unity UI có sẵn `SetValueWithoutNotify` cho `Dropdown`, `Slider`, `Toggle`, `InputField`, `TMP_Dropdown`. Hãy dùng chúng.

### 6. Refactoring: từ mạng nhện sang Mediator

**Bước 0: vẽ sơ đồ phụ thuộc.** Liệt kê mọi field tham chiếu giữa các widget (như sơ đồ mạng nhện ở mục 1). Đếm số đường nối.

**Bước 1: tạo mediator** (script của màn hình) và cho nó tham chiếu tới **tất cả** widget.

**Bước 2: với mỗi widget, đổi "gọi widget khác" thành "phát event".**

<div class="ba">
<div class="before">
<div class="ba-title">Before: widget biết 5 widget khác</div>

```csharp
public class ClassDropdown : MonoBehaviour
{
  public WeaponList weaponList;
  public CharacterPreview preview;
  public StatSliders stats;
  public StatPanel statPanel;
  public ConfirmButton confirm;

  public void OnChanged(CharClass c) {
    weaponList.FilterFor(c);
    preview.SetClass(c);
    stats.ResetPoints(c);
    statPanel.Refresh();
    confirm.Revalidate();
  }
}
```

</div>
<div class="after">
<div class="ba-title">After: widget chỉ báo "tôi đã đổi"</div>

```csharp
public class ClassDropdown : MonoBehaviour
{
  public event Action<CharClass> Changed;
  // onValueChanged → Changed?.Invoke(c)
}

// Mediator:
void OnClassChanged(CharClass c) {
  weaponList.Show(db.WeaponsFor(c));
  statSliders.SetBudget(...);
  preview.SetClass(c);
  RefreshDerived();
}
```

</div>
</div>

> **Vì sao widget phát event thay vì gọi mediator trực tiếp?** Để widget **không biết cả mediator**. Như vậy `WeaponList` có thể dùng lại nguyên vẹn trong màn hình Shop với `ShopScreen` làm mediator. Nếu cần cách GoF (gọi `mediator.Notify`), hãy để widget phụ thuộc **interface** `IMediator` chứ không phải class cụ thể.

> **Vì sao tách luật vào mediator?** Vì "luật của màn hình Tạo nhân vật" là **một trách nhiệm**, thay đổi khi game design thay đổi. Còn "cách hiển thị một dropdown" là trách nhiệm khác, ổn định hơn. Tách ra thì hai thứ thay đổi độc lập.

**Bước 3: xóa mọi field tham chiếu chéo** giữa các widget. Mỗi widget chỉ còn tham chiếu tới **các thành phần UI con của chính nó**.

**Bước 4: kiểm tra.** Thêm widget **"Chọn giới tính"** (đổi preview, một số class bị giới hạn vũ khí theo giới tính): tạo widget, phát event, thêm luật vào mediator. **Không sửa widget cũ nào.**

### 7. Examples: ví dụ minh họa

#### Ví dụ cơ bản: chat room (ví dụ kinh điển)

```csharp
public class ChatRoom   // Mediator
{
    private readonly List<ChatUser> _users = new();
    public void Join(ChatUser u) { _users.Add(u); u.Room = this; Broadcast($"{u.Name} đã vào phòng", null); }
    public void Broadcast(string msg, ChatUser from)
    {
        foreach (var u in _users) if (u != from) u.Receive(from?.Name ?? "System", msg);
    }
    public void Whisper(string msg, ChatUser from, string toName)
        => _users.Find(u => u.Name == toName)?.Receive($"{from.Name} (thì thầm)", msg);
}

public class ChatUser   // Colleague: chỉ biết room, không biết user khác
{
    public string Name; public ChatRoom Room;
    public void Say(string m) => Room.Broadcast(m, this);
    public void Receive(string from, string m) => UnityEngine.Debug.Log($"[{Name}] {from}: {m}");
}
```

#### Ví dụ thực tế 1: điều phối lượt trong game turn-based

```csharp
public class BattleMediator : MonoBehaviour
{
    [SerializeField] private TurnOrderUI turnUI;
    [SerializeField] private ActionMenu actionMenu;
    [SerializeField] private TargetSelector targetSelector;
    [SerializeField] private BattleCamera battleCam;
    private Unit _current;

    void OnEnable()
    {
        actionMenu.ActionChosen      += OnActionChosen;
        targetSelector.TargetChosen  += OnTargetChosen;
        targetSelector.Cancelled     += () => actionMenu.Show(_current);
    }

    public void BeginTurn(Unit u)
    {
        _current = u;
        turnUI.Highlight(u);
        battleCam.Focus(u.transform);
        if (u.IsPlayer) actionMenu.Show(u); else StartCoroutine(u.Brain.TakeTurn(this));
    }

    private BattleAction _pendingAction;
    private void OnActionChosen(BattleAction a) { _pendingAction = a; actionMenu.Hide(); targetSelector.Begin(a.ValidTargets(_current)); }
    private void OnTargetChosen(Unit t) { targetSelector.End(); battleCam.Frame(_current.transform, t.transform); StartCoroutine(Resolve(_pendingAction, t)); }
    private IEnumerator Resolve(BattleAction a, Unit t) { yield return a.Execute(_current, t); /* sang lượt tiếp */ }
}
```

`ActionMenu`, `TargetSelector`, `TurnOrderUI` không biết nhau. Muốn thêm "Combo" (chọn 2 hành động liên tiếp) thì chỉ sửa luật trong `BattleMediator`.

#### Ví dụ thực tế 2: phòng chờ multiplayer

Danh sách người chơi, trạng thái "Sẵn sàng", chọn đội, chọn map, nút Start (chỉ host, khi mọi người đã sẵn sàng và hai đội cân bằng). Mọi luật nằm trong `LobbyMediator`, các panel UI chỉ hiển thị và phát event.

#### Mediator có sẵn trong Unity

- **`EventSystem`** của Unity UI điều phối input giữa các UI element (ai được focus, ai nhận click), nên các `Selectable` không cần biết nhau.
- **`Animator`** điều phối các state và layer animation. Các clip không biết nhau.

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **Giảm coupling**: component không biết nhau | **Mediator có thể thành God Object**: biết mọi thứ, làm mọi thứ |
| **Component tái sử dụng được** ở ngữ cảnh khác | **Điểm tập trung độ phức tạp**: mediator to và khó đọc nếu không tổ chức tốt |
| **Luật tương tác nằm một chỗ**, đọc như tài liệu | Mediator **khó tái sử dụng** (gắn chặt với một màn hình hoặc ngữ cảnh) |
| **Single Responsibility**: tách "làm việc" khỏi "phối hợp" | Thêm một tầng gián tiếp. Đọc luồng phải đi qua mediator |
| **Open/Closed với component**: thêm component mới không sửa component cũ | (Mediator thì vẫn phải sửa khi luật đổi, nhưng đó là chủ đích) |

### 9. Common Mistakes: lỗi thường gặp

**❌ 1. Mediator làm luôn việc của component.** Mediator tự tính chỉ số, tự set sprite cho preview, tự format text… ✅ Mediator **ra lệnh** (`preview.SetClass(c)`), component **thực hiện**.

**❌ 2. Component vẫn giữ tham chiếu tới nhau "cho tiện".** Một widget còn sót `public StatPanel statPanel` là mạng nhện bắt đầu mọc lại. ✅ Kỷ luật: component **chỉ** phát event và nhận lệnh từ mediator.

**❌ 3. Vòng lặp event.** Mediator set giá trị cho widget → widget phát `Changed` → mediator phản ứng → set lại… ✅ `SetValueWithoutNotify`, hoặc cờ `_isUpdating`.

**❌ 4. Một mediator cho cả game.** `GameMediator` điều phối UI, combat, audio, quest… Đây là God Object. ✅ Mỗi **ngữ cảnh** (màn hình, trận đấu, phòng chờ) một mediator.

**❌ 5. Nhầm Mediator với Event Bus.** Event bus chỉ **chuyển tin**, không có luật. Mediator **chứa luật** "khi A thì B và C". Nếu "mediator" của bạn chỉ `Publish/Subscribe` mà không có logic phối hợp thì đó là event bus (Observer).

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Mediator thể hiện nó thế nào |
|---|---|
| **Loose coupling** | Từ N×(N−1) phụ thuộc xuống còn N |
| **Single Responsibility (S)** | Component lo việc riêng, mediator lo phối hợp |
| **Open/Closed (O)** | Thêm hoặc đổi luật tương tác ở một nơi. Component không đổi |
| **Law of Demeter** | Component không "với tay" qua component khác |
| **Encapsulate what varies** | Luật tương tác (hay thay đổi theo game design) được gom vào mediator |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

**a) Mediator qua event (C#-style).** Component phát event, mediator nghe, và component không biết mediator. Đây là cách phổ biến nhất trong Unity (như ví dụ ở mục 5).

**b) Mediator với `Notify(sender, eventName)` (GoF-style).** Component gọi `mediator.Notify(this, "changed")`. Ít type-safe hơn, nhưng một method xử lý được mọi sự kiện.

**c) Message-based mediator.** Component gửi message có kiểu (`struct ClassChanged { CharClass value; }`), mediator dispatch theo kiểu. Gần với event bus, nhưng **cục bộ** trong một ngữ cảnh.

**d) Presenter (MVP) là một dạng Mediator.** Presenter đứng giữa View (các widget) và Model (dữ liệu), điều phối hai bên. Đây là ứng dụng Mediator phổ biến nhất trong kiến trúc UI.

**e) Mediator phân cấp.** Màn hình lớn có nhiều panel, mỗi panel có mediator riêng (điều phối widget trong panel), và một mediator cấp màn hình điều phối các panel. Cách này giúp tránh God Object.

**f) Controller / Director trong game.** `BattleDirector`, `LevelDirector`, `CutsceneDirector` thường là mediator điều phối nhiều hệ thống trong một ngữ cảnh.

### 12. Related Patterns: phân biệt theo Intent

#### Mediator vs Observer (so sánh chi tiết)

| Tiêu chí | Mediator | Observer |
|---|---|---|
| **Intent** | **Điều phối** tương tác nhiều-nhiều, gom luật về một chỗ | **Thông báo** một-nhiều. Mỗi observer tự phản ứng |
| **Logic phối hợp nằm ở** | **Mediator** | **Rải ở từng observer** |
| **Biết nhau?** | Mediator biết cụ thể từng component | Subject không biết observer là ai |
| **Mục tiêu** | Giảm phụ thuộc **chéo giữa các ngang hàng** | Đảo phụ thuộc **giữa các tầng** (gameplay ↛ UI) |
| **Khi thêm một bên mới** | Sửa luật trong mediator | Thêm observer, subject không đổi |

Hai pattern thường **đi cùng**: component báo mediator **bằng event** (Observer), mediator **ra lệnh** cho component. Câu hỏi quyết định: *"có một bộ luật phối hợp cần nằm một chỗ không?"* Có thì dùng Mediator, không thì dùng Observer.

#### Mediator vs Facade

(Xem bài 11.) **Facade** đơn giản hóa việc **dùng** một hệ thống con, theo một chiều từ ngoài vào. **Mediator** điều phối việc các thành phần **nói chuyện với nhau**, theo hai chiều.

#### Mediator vs Command

Mediator có thể nhận **command** từ các component (thay vì event) và quyết định thực thi hay chuyển tiếp. Command đóng gói *yêu cầu*, Mediator quyết định *ai xử lý và hệ quả là gì*.

#### Mediator vs Chain of Responsibility

Chain chuyển request **tuần tự** qua các handler cho tới khi có một handler xử lý. Mediator nhận request và **quyết định tập trung** ai làm gì.

### 13. Pattern Combination: kết hợp với pattern khác

- **Mediator + Observer:** component phát event, mediator nghe (cách chuẩn trong C#).
- **Mediator + Command:** component gửi command lên mediator, hỗ trợ undo (VD: undo thao tác trong màn hình tạo nhân vật).
- **Mediator + State:** mediator có các state (BattleMediator: ChoosingAction → ChoosingTarget → Resolving), mỗi state có luật riêng.
- **Mediator + Strategy:** luật tính toán (`Calc.FinalStats`) là một strategy mà mediator gọi.
- **Mediator + Facade:** mediator gọi các facade (`AudioService`, `SaveService`) để thực hiện hệ quả.

```mermaid
flowchart LR
    W1[Widgets] -- events --> M((Mediator))
    M --> FSM{{Screen State}}
    M -- lệnh --> W2[Widgets]
    M --> S[SaveService - Facade]
    M --> A[AudioService - Facade]
```

---

## Bài tập thực hành

**Bài 1: tự triển khai.** Màn hình **Shop**: danh sách item, panel chi tiết item, nhãn tiền hiện có, nút Mua (chỉ bật khi đủ tiền và chưa sở hữu), bộ lọc theo loại (Vũ khí/Giáp/Tiêu hao). Viết các widget không biết nhau và một `ShopScreen` làm mediator. Không nhìn code mẫu.

<details>
<summary>Xem gợi ý</summary>

- Thử dùng lại `ItemList` từ bài tập khác (inventory). Nếu không dùng lại được, nó đang biết quá nhiều.
- Mua xong: trừ tiền (model), cập nhật label tiền, đánh dấu "đã sở hữu" trong list, bật hoặc tắt nút Mua. Tất cả nằm trong một method của mediator.

</details>

**Bài 2: refactor.** Có 4 panel Settings (Audio, Graphics, Controls, Account) gọi chéo nhau: "Graphics chọn preset Low thì Audio tắt reverb", "Account đăng xuất thì Controls reset về mặc định", "bấm Apply ở bất kỳ panel nào thì mọi panel lưu". Refactor bằng một `SettingsScreen` mediator.

<details>
<summary>Xem gợi ý</summary>

Mỗi panel phát event `Changed(SettingKey, value)` và có method `Apply()`, `Revert()`. Các luật chéo ("preset Low thì tắt reverb") chuyển vào mediator. Thêm nút "Revert" cho toàn màn hình là một method của mediator, không phải sửa 4 panel.

</details>

**Bài 3: kiểm tra khả năng mở rộng.** Thêm vào màn hình Tạo nhân vật (mục 5) một widget **"Chọn màu tóc"** chỉ hiện khi class là Mage hoặc Rogue, và đổi preview. Đếm số file cũ bị sửa (đáp án mong đợi: chỉ có mediator).

**Bài 4: giải bằng pattern khác.** Làm màn hình Shop bằng **chỉ Observer** (mỗi widget tự nghe event của widget khác, không có mediator). Luật "nút Mua bật khi nào" nằm ở đâu? Khi luật thay đổi, bạn phải sửa bao nhiêu chỗ?

**Bài 5: tìm trong dự án của bạn.** Tìm một màn hình UI có widget tham chiếu chéo nhau (field kiểu widget khác trong Inspector). Vẽ sơ đồ phụ thuộc. Có bao nhiêu đường nối? Mediator giảm được còn bao nhiêu?

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Vì nhiều object tham chiếu chéo tạo mạng nhện phụ thuộc, luật tương tác bị rải rác, component không tái sử dụng được |
| **What** | Một object trung tâm đóng gói cách một nhóm object tương tác. Các object không tham chiếu trực tiếp tới nhau |
| **How** | Component phát event (hoặc gọi `mediator.Notify`). Mediator nghe, áp luật, rồi ra lệnh cho các component khác |
| **When** | Tương tác nhiều-nhiều phức tạp, cần tái sử dụng component, luật hay thay đổi. **Không** dùng cho 2–3 object đơn giản hoặc thông báo một-nhiều (Observer) |
| **Trade-off** | Được: loose coupling, luật nằm một chỗ, component tái sử dụng. Mất: mediator dễ thành God Object, khó tái sử dụng chính mediator |
