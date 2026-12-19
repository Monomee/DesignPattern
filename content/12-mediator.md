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
hook: Các object trao đổi qua một điều phối viên
tagline: Gom các tương tác phức tạp giữa nhiều object về một object điều phối, để các object không tham chiếu trực tiếp tới nhau.
unity: Màn hình UI có nhiều widget phụ thuộc nhau, phòng chờ multiplayer, điều phối hệ thống combat/turn
---

# Mediator Pattern

<div class="key-box">

**Đừng nói chuyện với nhau, hãy nói với điều phối viên.** Thay vì N component nối chéo N×(N−1) đường, mỗi component chỉ nối với một trung tâm.

**Ví dụ đời thường:** máy bay không gọi nhau hỏi "tôi hạ cánh được chưa?". Tất cả báo cho đài không lưu, đài điều phối.

</div>

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

Màn hình **Tạo nhân vật**, đụng vào đâu cũng kéo theo chỗ khác:

| Widget | Khi thay đổi thì |
|---|---|
| **Dropdown Class** | Lọc vũ khí, đổi preview 3D, reset điểm chỉ số |
| **Danh sách vũ khí** | Cập nhật preview và bảng chỉ số |
| **Slider chỉ số** | Cập nhật bảng chỉ số và nhãn "Điểm còn lại" |
| **Ô nhập tên** | Tên hợp lệ **và** tiêu hết điểm thì **bật nút Confirm** |
| **Nút Random** | Random tất cả |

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

**Gãy ở đâu?**

| Vấn đề | Hậu quả |
|---|---|
| **Mạng nhện phụ thuộc** | Thêm widget "chọn giới tính" phải sửa nhiều widget cũ |
| **Widget không tái sử dụng được** | `WeaponList` dính `ClassDropdown`, không mang sang Shop được |
| **Luật bị rải rác** | "Khi nào nút Confirm bật?" Câu trả lời nằm ở 3 file |
| **Vòng lặp cập nhật** | Dropdown → WeaponList → gọi ngược Dropdown → … |
| **Inspector chằng chịt** | Mỗi widget 4–5 field, đổi prefab là mất liên kết |

> [!NOTE]
> Mùi code: **một nhóm object tham chiếu chéo nhau**, và luật "A đổi thì B, C phải thế nào" **rải trong từng object**.

### 2. Solution & Intent: ý tưởng giải quyết

1. Tạo **Mediator** (`CharacterCreationScreen`) biết **tất cả** widget.
2. Widget **không biết widget nào khác**, chỉ **báo**: "tôi vừa đổi".
3. **Mediator chứa toàn bộ luật** và ra lệnh cho các widget.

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

Giờ chỉ còn N đường nối. `WeaponList` chỉ biết hiển thị và báo "đã chọn", nên dùng lại được ở nơi khác.

**Bản chất:** **dời luật tương tác** từ "giữa các object" vào "một object trung tâm". Phức tạp không biến mất, nhưng **nằm một chỗ**.

### 3. Applicability: khi nào nên và không nên dùng

<div class="cols">
<div>

**✅ Nên dùng**

- Một nhóm object **giao tiếp chéo, phức tạp**
- Muốn **tái sử dụng** widget, mỗi màn hình có mediator riêng
- **Luật tương tác** hay đổi: form UI, phòng chờ multiplayer, lượt đánh turn-based

</div>
<div>

**❌ Không nên**

- Chỉ **2–3 object** đơn giản: nối thẳng hoặc dùng event
- Một bên phát, nhiều bên nghe, không có luật phối hợp: đó là **Observer**
- Mediator **làm thay** component: đang thành **God Object**

</div>
</div>

> [!TIP]
> 2 nút và 1 label thì không cần. Thật ra **script quản lý màn hình đã là mediator đơn giản nhất**. Pattern có ý nghĩa khi bạn chủ động **cấm widget biết nhau** và gom luật về đó.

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
| **Mediator** | Khai báo cách component báo sự kiện | `ICreationMediator` (tùy chọn) |
| **Concrete Mediator** | Biết mọi component, **chứa luật phối hợp** | `CharacterCreationScreen` |
| **Component** | Làm việc riêng, **chỉ báo cho mediator** | `ClassDropdown`, `WeaponList` |

**Hai cách báo cho mediator:**

1. **Gọi trực tiếp** `mediator.Notify(this, "changed")` (kiểu GoF), component biết mediator qua interface.
2. **Phát event**, mediator đăng ký nghe. Component **không biết cả mediator**, dễ tái sử dụng nhất và phổ biến hơn trong Unity.

### 5. Implementation: triển khai trong Unity

#### Component: chỉ phát event và nhận lệnh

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

#### Mediator: chứa toàn bộ luật của màn hình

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
> **"Khi nào nút Confirm được bật?"** Giờ chỉ có **một chỗ** trả lời: `RefreshDerived()`. Luật tương tác **đọc được như tài liệu**.

> [!WARNING]
> **Tránh vòng lặp vô hạn:** mediator set giá trị bằng code thì widget **không nên** phát lại `Changed`. Hãy dùng `SetValueWithoutNotify`, có sẵn cho `Dropdown`, `Slider`, `Toggle`, `InputField`, `TMP_Dropdown`.

### 6. Refactoring: từ mạng nhện sang Mediator

**Bước 0: vẽ sơ đồ phụ thuộc** giữa các widget, đếm số đường nối.

**Bước 1: tạo mediator** (script của màn hình), tham chiếu tới **tất cả** widget.

**Bước 2: đổi "gọi widget khác" thành "phát event":**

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

<details>
<summary>Vì sao phát event và tách luật ra?</summary>

- **Phát event** để widget **không biết cả mediator**: `WeaponList` dùng nguyên vẹn trong Shop. Nếu theo kiểu GoF, hãy phụ thuộc **interface** `IMediator`.
- **Tách luật** vì "luật của màn hình" đổi theo game design, còn "cách hiển thị dropdown" ổn định hơn. Hai trách nhiệm, hai chỗ.

</details>

**Bước 3: xóa mọi tham chiếu chéo.** Widget chỉ còn biết **UI con của chính nó**.

**Bước 4: thử thêm "Chọn giới tính".** Tạo widget, phát event, thêm luật vào mediator. **Không sửa widget cũ nào.**

### 7. Examples: ví dụ minh họa

#### Ví dụ cơ bản: chat room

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

#### Ví dụ thực tế 1: điều phối lượt turn-based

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

`ActionMenu`, `TargetSelector`, `TurnOrderUI` không biết nhau. Thêm "Combo" thì chỉ sửa `BattleMediator`.

#### Ví dụ thực tế 2: phòng chờ multiplayer

Danh sách người chơi, "Sẵn sàng", chọn đội, chọn map, nút Start (chỉ host, khi mọi người sẵn sàng và hai đội cân bằng). Luật nằm trong `LobbyMediator`, panel chỉ hiển thị và phát event.

#### Có sẵn trong Unity

- **`EventSystem`**: điều phối focus và click, các `Selectable` không cần biết nhau
- **`Animator`**: điều phối state và layer, các clip không biết nhau

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| Component **không biết nhau** | Mediator dễ thành **God Object** |
| Component **tái sử dụng được** | Độ phức tạp dồn vào một chỗ |
| **Luật nằm một chỗ**, đọc như tài liệu | Bản thân mediator **khó tái sử dụng** |
| Tách "làm việc" khỏi "phối hợp" (SRP) | Đọc luồng phải đi qua một tầng nữa |
| Thêm component không sửa component cũ | Luật đổi thì vẫn sửa mediator (có chủ đích) |

### 9. Common Mistakes: lỗi thường gặp

<details>
<summary>1. Mediator làm luôn việc của component</summary>

Mediator tự tính chỉ số, tự set sprite cho preview, tự format text… ✅ Mediator **ra lệnh** (`preview.SetClass(c)`), component **thực hiện**.

</details>

<details>
<summary>2. Component vẫn giữ tham chiếu tới nhau "cho tiện"</summary>

Một widget còn sót `public StatPanel statPanel` là mạng nhện bắt đầu mọc lại. ✅ Kỷ luật: component **chỉ** phát event và nhận lệnh từ mediator.

</details>

<details>
<summary>3. Vòng lặp event</summary>

Mediator set giá trị cho widget → widget phát `Changed` → mediator phản ứng → set lại… ✅ `SetValueWithoutNotify`, hoặc cờ `_isUpdating`.

</details>

<details>
<summary>4. Một mediator cho cả game</summary>

`GameMediator` điều phối UI, combat, audio, quest… Đây là God Object. ✅ Mỗi **ngữ cảnh** (màn hình, trận đấu, phòng chờ) một mediator.

</details>

<details>
<summary>5. Nhầm Mediator với Event Bus</summary>

Event bus chỉ **chuyển tin**, không có luật. Mediator **chứa luật** "khi A thì B và C". Nếu "mediator" của bạn chỉ `Publish/Subscribe` mà không có logic phối hợp thì đó là event bus (Observer).

</details>

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Thể hiện ở Mediator |
|---|---|
| **Loose coupling** | Từ N×(N−1) phụ thuộc còn N |
| **Single Responsibility** | Component lo việc riêng, mediator lo phối hợp |
| **Open/Closed** | Đổi luật ở một nơi, component không đổi |
| **Law of Demeter** | Component không "với tay" qua component khác |
| **Encapsulate what varies** | Luật hay đổi được gom vào mediator |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

<details>
<summary>a) Mediator qua event (C#-style)</summary>

Component phát event, mediator nghe, và component không biết mediator. Đây là cách phổ biến nhất trong Unity (như ví dụ ở mục 5).

</details>

<details>
<summary>b) Mediator với <code>Notify(sender, eventName)</code> (GoF-style)</summary>

Component gọi `mediator.Notify(this, "changed")`. Ít type-safe hơn, nhưng một method xử lý được mọi sự kiện.

</details>

<details>
<summary>c) Message-based mediator</summary>

Component gửi message có kiểu (`struct ClassChanged { CharClass value; }`), mediator dispatch theo kiểu. Gần với event bus, nhưng **cục bộ** trong một ngữ cảnh.

</details>

<details>
<summary>d) Presenter (MVP) là một dạng Mediator</summary>

Presenter đứng giữa View (các widget) và Model (dữ liệu), điều phối hai bên. Đây là ứng dụng Mediator phổ biến nhất trong kiến trúc UI.

</details>

<details>
<summary>e) Mediator phân cấp</summary>

Màn hình lớn có nhiều panel, mỗi panel có mediator riêng (điều phối widget trong panel), và một mediator cấp màn hình điều phối các panel. Cách này giúp tránh God Object.

</details>

<details>
<summary>f) Controller / Director trong game</summary>

`BattleDirector`, `LevelDirector`, `CutsceneDirector` thường là mediator điều phối nhiều hệ thống trong một ngữ cảnh.

</details>

### 12. Related Patterns: phân biệt theo Intent

#### Mediator vs Observer

**Có bộ luật phối hợp cần nằm một chỗ không?** Có thì Mediator, không thì Observer.

| | Mediator | Observer |
|---|---|---|
| **Intent** | **Điều phối** nhiều-nhiều | **Thông báo** một-nhiều |
| **Luật nằm ở** | **Mediator** | **Từng observer** |
| **Biết nhau?** | Mediator biết từng component | Subject không biết observer |
| **Mục tiêu** | Bỏ phụ thuộc **chéo giữa ngang hàng** | Đảo phụ thuộc **giữa các tầng** |
| **Thêm một bên** | Sửa luật trong mediator | Thêm observer, subject không đổi |

Hai pattern hay **đi cùng**: component báo **bằng event**, mediator **ra lệnh** lại.

#### Các pattern khác

| Pattern | Khác Mediator ở đâu |
|---|---|
| **Facade** | Đơn giản hóa việc **dùng** hệ thống con, **một chiều**. Mediator điều phối **hai chiều** ([bài 11](facade.html)) |
| **Command** | Đóng gói *yêu cầu*. Mediator quyết định *ai xử lý, hệ quả là gì* |
| **Chain of Responsibility** | Chuyển request **tuần tự** qua handler. Mediator **quyết định tập trung** |

### 13. Pattern Combination: kết hợp với pattern khác

| Kết hợp | Để làm gì |
|---|---|
| **+ Observer** | Component phát event, mediator nghe (cách chuẩn trong C#) |
| **+ Command** | Component gửi command lên mediator, hỗ trợ undo |
| **+ State** | ChoosingAction → ChoosingTarget → Resolving, mỗi state luật riêng |
| **+ Strategy** | Luật tính toán (`Calc.FinalStats`) là một strategy |
| **+ Facade** | Gọi `AudioService`, `SaveService` để thực hiện hệ quả |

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

**Bài 1: tự triển khai.** Màn hình **Shop**: danh sách item, chi tiết item, nhãn tiền, nút Mua (chỉ bật khi đủ tiền và chưa sở hữu), bộ lọc theo loại. Các widget không biết nhau, `ShopScreen` làm mediator.

<details>
<summary>Xem gợi ý</summary>

- Thử dùng lại `ItemList` ở màn hình khác (inventory). Không được thì nó đang biết quá nhiều.
- Mua xong: trừ tiền (model), cập nhật label, đánh dấu "đã sở hữu", bật hoặc tắt nút Mua. Tất cả trong một method của mediator.

</details>

**Bài 2: refactor.** 4 panel Settings gọi chéo nhau: preset Low thì Audio tắt reverb, Account đăng xuất thì Controls về mặc định, bấm Apply ở đâu thì mọi panel đều lưu. Dùng `SettingsScreen` mediator.

<details>
<summary>Xem gợi ý</summary>

Mỗi panel phát `Changed(SettingKey, value)`, có `Apply()` và `Revert()`. Luật chéo chuyển vào mediator. "Revert" toàn màn hình là một method của mediator, không phải sửa 4 panel.

</details>

**Bài 3: mở rộng.** Thêm **"Chọn màu tóc"**, chỉ hiện khi class là Mage hoặc Rogue, có đổi preview. Đếm số file cũ bị sửa (mong đợi: chỉ mediator).

**Bài 4: giải cách khác.** Làm Shop **chỉ bằng Observer**. Luật "nút Mua bật khi nào" nằm ở đâu? Luật đổi thì sửa bao nhiêu chỗ?

**Bài 5: dự án của bạn.** Tìm một màn hình có widget tham chiếu chéo. Vẽ sơ đồ, đếm số đường nối. Mediator giảm còn bao nhiêu?

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Tham chiếu chéo tạo mạng nhện, luật bị rải rác, component không tái sử dụng được |
| **What** | Một object trung tâm đóng gói cách cả nhóm tương tác, các object không biết nhau |
| **How** | Component phát event (hoặc `mediator.Notify`). Mediator nghe, áp luật, ra lệnh |
| **When** | Tương tác nhiều-nhiều, cần tái sử dụng component, luật hay đổi. Không dùng cho 2–3 object hoặc thông báo một-nhiều |
| **Trade-off** | Được: ít phụ thuộc, luật một chỗ. Mất: dễ thành God Object, mediator khó tái sử dụng |
