---
title: Memento
slug: memento
kind: pattern
order: 22
stage: Chặng 5 — Bộ GoF còn lại
category: Behavioral
difficulty: 3
frequency: Trung bình
hook: Chụp trạng thái để khôi phục
tagline: Chụp lại trạng thái nội bộ của object để khôi phục sau này, mà không phá vỡ tính đóng gói.
unity: Save/Load, checkpoint, undo trong level editor, tua thời gian (rewind), replay, rollback netcode
---

# Memento Pattern

<div class="key-box">

**Object tự chụp ảnh chính mình rồi đưa bạn tấm ảnh dán kín.** Bạn cất giữ, đưa lại khi cần, nhưng không cần (và không được) xem bên trong.

**Trong game:** checkpoint. Chết thì quay về đúng lúc chạm checkpoint: vị trí, máu, đạn, cửa đã mở. Hệ thống checkpoint chỉ **cất ảnh**, không cần biết chi tiết từng object.

</div>

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

Làm **checkpoint** cho game platformer. Cách đầu tiên ai cũng nghĩ tới: `CheckpointManager` tự đọc và ghi dữ liệu của mọi object.

```csharp
public class CheckpointManager : MonoBehaviour
{
    private Vector3 _pos; private float _hp; private int _ammo; private bool _hasKey;
    private List<bool> _doorsOpen = new();

    public void Save(Player p, Door[] doors)
    {
        _pos = p.transform.position;
        _hp = p.hp;                     // ❌ hp phải public
        _ammo = p.weapon.ammo;          // ❌ phải biết Player có weapon, weapon có ammo
        _hasKey = p.inventory.HasKey;   // ❌ ...
        _doorsOpen = doors.Select(d => d.isOpen).ToList();
    }

    public void Load(Player p, Door[] doors)
    {
        p.transform.position = _pos;
        p.hp = _hp;                     // ❌ set thẳng, bỏ qua mọi logic (UI máu không cập nhật, chết rồi vẫn chết...)
        p.weapon.ammo = _ammo;
        // quên khôi phục buff đang có, cooldown skill, trạng thái animation...
    }
}
```

Rồi cần thêm **undo** cho level editor, **tua thời gian 5 giây**, **save game**. Mỗi hệ thống lại tự đọc field của object khác.

**Gãy ở đâu?**

| Vấn đề | Hậu quả |
|---|---|
| **Phá đóng gói** | Mọi field phải `public`, ai cũng sửa được |
| **Manager biết quá nhiều** | Thêm field vào `Player` phải nhớ sửa `CheckpointManager`, `UndoSystem`, `SaveSystem`… |
| **Khôi phục sai** | Set thẳng field bỏ qua bất biến và sự kiện: UI không cập nhật, trạng thái nửa vời |
| **Quên trường** | Bug "load lại vẫn còn buff" |

### 2. Solution & Intent: ý tưởng giải quyết

Để **chính object sở hữu trạng thái** (**Originator**) lo việc chụp và khôi phục:

1. `CreateMemento()`: tự đóng gói trạng thái vào một **Memento**.
2. `Restore(memento)`: tự khôi phục **qua logic của chính nó** (cập nhật UI, kiểm tra hợp lệ).
3. **Caretaker** (checkpoint, undo, rewind) chỉ **giữ** memento, **không đọc**.

```mermaid
sequenceDiagram
    participant CT as Caretaker (CheckpointSystem)
    participant O as Originator (Player)
    participant M as Memento
    CT->>O: CreateMemento()
    O->>M: new (pos, hp, ammo, buffs...)
    O-->>CT: memento (hộp kín)
    Note over CT: cất vào stack hoặc list<br/>không đọc bên trong
    CT->>O: Restore(memento)
    O->>M: đọc trạng thái
    O->>O: áp dụng + cập nhật UI + kiểm tra hợp lệ
```

**Memento có hai "mặt":**

- **Mặt hẹp** cho Caretaker: hộp kín, cùng lắm kèm thời điểm, tên.
- **Mặt rộng** cho Originator: toàn bộ dữ liệu để khôi phục.

### 3. Applicability: khi nào nên và không nên dùng

<div class="cols">
<div>

**✅ Nên dùng**

- Cần **quay lại** trạng thái cũ: **undo/redo, checkpoint, rewind, replay, rollback netcode**
- Đọc ghi thẳng field sẽ **phá đóng gói**
- Trạng thái có **bất biến** phải đảm bảo khi khôi phục
- Nhiều hệ thống cùng cần "chụp và khôi phục"

</div>
<div>

**❌ Không nên**

- Trạng thái **rất lớn**, chụp liên tục: cân nhắc Command (lưu **thao tác** thay vì **trạng thái**)
- Vài field đơn giản, không có bất biến: một struct là đủ
- Chỉ save **một lần** và dữ liệu đã tách sẵn (`PlayerData` serializable)

</div>
</div>

> [!TIP]
> Chỉ lưu vị trí khi chạm checkpoint thì `Vector3 lastCheckpoint` là đủ. Memento đáng giá khi trạng thái **nhiều thành phần**, **có logic khi khôi phục**, và **nhiều hệ thống** cần chụp.

---

## Giai đoạn 2 — How

### 4. Structure: cấu trúc tổng quát

```mermaid
classDiagram
    class Originator {
        -state
        +CreateMemento() Memento
        +Restore(Memento)
    }
    class Memento {
        -state
        +Timestamp
    }
    class Caretaker {
        -Stack~Memento~ history
        +Backup()
        +Undo()
    }
    Originator ..> Memento : tạo / đọc
    Caretaker o--> Memento : chỉ giữ, không đọc
    Caretaker --> Originator
```

| Vai trò | Trách nhiệm | Trong ví dụ |
|---|---|---|
| **Originator** | Sở hữu trạng thái, tạo và khôi phục từ memento | `Player`, `Door` |
| **Memento** | Bản chụp **bất biến**, chỉ Originator hiểu nội dung | `Player.Snapshot`, `TransformState` |
| **Caretaker** | Quyết định **khi nào** chụp, khôi phục. Giữ lịch sử | `CheckpointSystem`, `History<TMemento>` |

**Làm sao để "chỉ Originator đọc được" trong C#?** Từ chặt tới lỏng:

1. **Nested class `private`** trong Originator, trả ra ngoài qua interface hẹp `IMemento`. Chuẩn GoF.
2. **Field `internal`**, Originator và Memento cùng assembly (asmdef).
3. **`record`/struct bất biến, public**: Caretaker xem được nhưng không sửa được. Phổ biến nhất trong game vì cần **serialize**.

### 5. Implementation: triển khai trong Unity

#### A. Memento chặt chẽ (nested class) cho checkpoint

```csharp
public interface IMemento { float Time { get; } }    // mặt hẹp: Caretaker chỉ thấy cái này

public class Player : MonoBehaviour
{
    [SerializeField] private Health health;
    [SerializeField] private Weapon weapon;
    [SerializeField] private BuffController buffs;

    // Mặt rộng: chỉ Player truy cập được vì là nested private class
    private sealed class Snapshot : IMemento
    {
        public float Time { get; }
        public readonly Vector3 Position;
        public readonly Quaternion Rotation;
        public readonly float Hp;
        public readonly int Ammo;
        public readonly BuffController.State Buffs;      // mỗi component tự chụp phần của nó
        public Snapshot(float t, Vector3 p, Quaternion r, float hp, int ammo, BuffController.State b)
        { Time = t; Position = p; Rotation = r; Hp = hp; Ammo = ammo; Buffs = b; }
    }

    public IMemento CreateMemento() => new Snapshot(
        UnityEngine.Time.time, transform.position, transform.rotation,
        health.Current, weapon.Ammo, buffs.Capture());

    public void Restore(IMemento m)
    {
        if (m is not Snapshot s) throw new System.ArgumentException("Memento không thuộc Player");
        // Khôi phục QUA logic của chính mình, không phải set thẳng field
        var cc = GetComponent<CharacterController>();
        cc.enabled = false;                     // CharacterController ghi đè position nếu đang bật
        transform.SetPositionAndRotation(s.Position, s.Rotation);
        cc.enabled = true;
        health.SetCurrent(s.Hp);                // phát event → UI cập nhật; hồi sinh nếu đang chết
        weapon.SetAmmo(s.Ammo);
        buffs.Restore(s.Buffs);
    }
}
```

#### B. Caretaker: hệ thống checkpoint

```csharp
public class CheckpointSystem : MonoBehaviour
{
    [SerializeField] private Player player;
    private IMemento _playerSave;
    private readonly Dictionary<Door, IMemento> _doors = new();   // mỗi Originator một memento

    public void OnCheckpointReached()
    {
        _playerSave = player.CreateMemento();
        foreach (var d in FindObjectsByType<Door>(FindObjectsSortMode.None)) _doors[d] = d.CreateMemento();
        Debug.Log($"Checkpoint lúc {_playerSave.Time:0.0}s");      // chỉ đọc được metadata
    }

    public void OnPlayerDied()
    {
        if (_playerSave == null) return;
        player.Restore(_playerSave);
        foreach (var (door, m) in _doors) if (door != null) door.Restore(m);
    }
}
```

Thêm field `stamina` vào `Player`? **Chỉ sửa `Player`** (Snapshot + Create + Restore). `CheckpointSystem` không đổi.

#### C. Tua thời gian với ring buffer

```csharp
public struct TransformState       // memento nhẹ dạng struct, lưu hàng trăm cái mỗi giây
{
    public Vector3 Pos; public Quaternion Rot; public Vector3 Vel;
}

public class Rewindable : MonoBehaviour
{
    [SerializeField] private float seconds = 5f;
    private TransformState[] _buffer;
    private int _head, _count;
    private Rigidbody _rb;
    public bool IsRewinding { get; set; }

    void Awake()
    {
        _rb = GetComponent<Rigidbody>();
        _buffer = new TransformState[Mathf.CeilToInt(seconds / Time.fixedDeltaTime)];
    }

    TransformState Capture() => new() { Pos = _rb.position, Rot = _rb.rotation, Vel = _rb.velocity };
    void Restore(in TransformState s) { _rb.position = s.Pos; _rb.rotation = s.Rot; _rb.velocity = s.Vel; }

    void FixedUpdate()
    {
        if (IsRewinding)
        {
            if (_count == 0) { IsRewinding = false; return; }
            _head = (_head - 1 + _buffer.Length) % _buffer.Length; _count--;
            Restore(_buffer[_head]);
        }
        else
        {
            _buffer[_head] = Capture();
            _head = (_head + 1) % _buffer.Length;
            _count = Mathf.Min(_count + 1, _buffer.Length);     // đầy thì ghi đè cái cũ nhất
        }
    }
}
```

Bộ nhớ cố định: 5 giây × 50 lần/giây × khoảng 40 byte, **chưa tới 10KB** mỗi object, không cấp phát lúc chạy.

> [!NOTE]
> Từ Unity 6, `Rigidbody.velocity` đổi tên thành `linearVelocity` (tên cũ bị đánh dấu obsolete).

#### D. Memento để save ra file

```csharp
[System.Serializable]
public class PlayerSaveData           // memento dạng dữ liệu: public field để JsonUtility serialize
{
    public int version = 2;
    public float[] position;
    public float hp;
    public int ammo;
    public List<string> buffIds;
}

public interface ISaveable
{
    string SaveId { get; }
    object CaptureState();                 // trả về memento serializable
    void RestoreState(object state);
}
```

Mỗi component implement `ISaveable` và tự chụp phần của mình. `SaveSystem` (caretaker) chỉ gom `Dictionary<SaveId, state>` rồi ghi đĩa. Đây là kiến trúc save rất phổ biến trong Unity.

> [!WARNING]
> Memento **ghi ra file** là **hợp đồng lâu dài**: bản game sau phải đọc được save cũ. Luôn có `version` và code **migrate**. Đừng serialize tham chiếu tới `GameObject` hay `ScriptableObject`: hãy lưu **id** rồi tra lại khi load.

### 6. Refactoring: từ manager đọc field sang Memento

**Bước 1: liệt kê trạng thái** mà manager đang đọc từ mỗi object.

**Bước 2: trong mỗi object, tạo memento** (nested class, record hoặc struct) chứa đúng phần đó.

**Bước 3: thêm `CreateMemento()` và `Restore()`.** Khôi phục qua method có sẵn (`SetCurrent`, `SetAmmo`), không set thẳng field.

**Bước 4: manager chỉ giữ memento**, xóa mọi chỗ đọc ghi field trực tiếp.

**Bước 5: đổi field `public` về `private`.** Compiler chỉ ra nơi còn phá đóng gói.

<div class="ba">
<div class="before">
<div class="ba-title">Before: manager móc vào nội tạng của Player</div>

```csharp
// CheckpointManager
_hp = p.hp;               // hp public
_ammo = p.weapon.ammo;    // biết cấu trúc lồng
...
p.hp = _hp;               // bỏ qua event, UI sai
p.weapon.ammo = _ammo;
// quên buffs → bug
// UndoSystem, SaveSystem: copy kiểu này
```

</div>
<div class="after">
<div class="ba-title">After: Player tự chụp, tự khôi phục</div>

```csharp
// CheckpointSystem
_save = player.CreateMemento();
...
player.Restore(_save);

// Player.Restore dùng SetCurrent/SetAmmo
// → event, UI, hồi sinh đều đúng.
// Thêm field: chỉ sửa Player.
```

</div>
</div>

<details>
<summary>Vì sao cần IMemento và để Originator tự khôi phục?</summary>

- **Interface `IMemento` (mặt hẹp):** Caretaker **giữ** được memento mà không **phụ thuộc** nội dung, và không thể sửa.
- **Originator tự khôi phục:** chỉ nó biết **bất biến** của mình: máu không vượt max, hồi sinh khi máu > 0, phát event cho UI, tắt CharacterController trước khi dịch chuyển. Manager set field sẽ bỏ qua hết.

</details>

### 7. Examples: ví dụ minh họa

#### Ví dụ cơ bản: undo/redo bằng hai stack

```csharp
public class History<TMemento>
{
    private readonly Stack<TMemento> _undo = new(), _redo = new();
    public void Push(TMemento m) { _undo.Push(m); _redo.Clear(); }
    public bool CanUndo => _undo.Count > 1;
    public TMemento Undo() { _redo.Push(_undo.Pop()); return _undo.Peek(); }
    public TMemento Redo() { var m = _redo.Pop(); _undo.Push(m); return m; }
}
// Mỗi lần người dùng sửa xong: history.Push(canvas.CreateMemento())
// Ctrl+Z: canvas.Restore(history.Undo())
```

Đỉnh `_undo` luôn là **trạng thái hiện tại**, nên Undo trả về trạng thái **trước** đó.

#### Ví dụ thực tế 1: undo trong level editor

Mỗi thao tác xong, chụp `LevelMemento` (danh sách `(prefabId, pos, rot, scale)`). Ctrl+Z thì xóa scene và dựng lại. Đơn giản, **đúng tuyệt đối**, nhưng tốn bộ nhớ hơn Command. Hợp với level nhỏ, hoặc kết hợp Command (mục 12).

#### Ví dụ thực tế 2: rollback netcode (game đối kháng)

Mỗi frame lưu memento của **toàn bộ mô phỏng**. Input đối thủ tới **trễ** thì **khôi phục** frame quá khứ, áp input đúng, **mô phỏng lại** tới hiện tại trong một frame. Memento phải **nhỏ** và **cực nhanh**, nên thường là struct thuần dữ liệu.

#### Có sẵn trong Unity

- **`Undo.RecordObject`** (Editor): chụp object trước khi sửa, để Ctrl+Z hoạt động
- **`JsonUtility.ToJson` / `FromJsonOverwrite`**: chụp và khôi phục phần serialize được
- **`time` của Animation/Playable**: lưu thời điểm để tua

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **Giữ đóng gói**, không cần field public | **Tốn bộ nhớ** nếu trạng thái lớn hoặc chụp thường xuyên |
| Originator **tự khôi phục đúng** | Caretaker phải **giới hạn lịch sử** |
| Caretaker **đơn giản**, dùng lại cho nhiều loại object | Khó chụp **đồng bộ** các object tham chiếu chéo nhau |
| Nền tảng cho undo, checkpoint, rewind, save | Lưu ra file thành **hợp đồng phiên bản** |
| Thêm field chỉ sửa Originator | C# khó giới hạn "chỉ Originator đọc" một cách hoàn hảo |

### 9. Common Mistakes: lỗi thường gặp

<details>
<summary>1. Memento giữ tham chiếu thay vì bản sao</summary>

`Snapshot { List<Buff> buffs = this.buffs; }`: list vẫn là **cùng object**, buff thay đổi thì memento cũng thay đổi theo. ✅ **Deep copy** dữ liệu có thể thay đổi (`new List<Buff>(buffs)`, và copy cả từng buff nếu buff có trạng thái).

</details>

<details>
<summary>2. Memento có thể bị sửa</summary>

✅ Memento nên **bất biến**: field `readonly`, `record`, `IReadOnlyList`.

</details>

<details>
<summary>3. Lịch sử undo không giới hạn</summary>

Chụp toàn bộ level mỗi thao tác, 2 tiếng sau hết RAM. ✅ Giới hạn số bước (ring buffer), hoặc nén, hoặc dùng Command.

</details>

<details>
<summary>4. Khôi phục bằng set field thô</summary>

Bỏ qua event, UI không cập nhật, physics bị lệch (CharacterController, Rigidbody interpolation). ✅ Khôi phục qua API của object; tắt hoặc bật component vật lý đúng cách.

</details>

<details>
<summary>5. Serialize tham chiếu Unity Object</summary>

Memento chứa `GameObject target` rồi ghi ra JSON: khi load, tham chiếu đã mất. ✅ Lưu **id ổn định** (GUID, tên asset) và tra lại.

</details>

<details>
<summary>6. Chụp không nhất quán</summary>

Chụp Player ở frame 100, chụp Door ở frame 101. ✅ Caretaker chụp **mọi thứ trong cùng một thời điểm** (cùng frame, sau khi logic đã chạy xong).

</details>

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Thể hiện ở Memento |
|---|---|
| **Encapsulation** | Lưu trạng thái mà không lộ trạng thái. Lý do pattern tồn tại |
| **Single Responsibility** | Originator lo trạng thái, Caretaker lo lịch sử |
| **Information Expert (GRASP)** | Object nào có dữ liệu thì tự chụp và khôi phục |
| **Immutability** | Bất biến nên cất lâu vẫn an toàn |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

<details>
<summary>a) Full snapshot và Incremental (delta)</summary>

Full: chụp toàn bộ, đơn giản, tốn bộ nhớ. Delta: chỉ lưu **thay đổi** so với snapshot trước, tiết kiệm nhưng khôi phục phải áp nhiều delta. Replay và video game thường dùng **keyframe + delta**.

</details>

<details>
<summary>b) Memento dạng struct (giá trị)</summary>

Cho rewind và rollback: không cấp phát, copy nhanh, lưu trong mảng.

</details>

<details>
<summary>c) Memento serializable</summary>

Save game: thêm version, migrate.

</details>

<details>
<summary>d) Memento có "mặt hẹp" qua interface</summary>

Và **memento public bất biến.** Xem mục 4.

</details>

<details>
<summary>e) Originator tổng hợp (Composite memento)</summary>

`LevelMemento` gồm memento của mọi `ISaveable` trong scene. Mỗi component tự chụp phần của mình.

</details>

### 12. Related Patterns: phân biệt theo Intent

#### Memento vs Command khi làm Undo

| | Memento (lưu **trạng thái**) | Command (lưu **thao tác**) |
|---|---|---|
| **Lưu gì** | Ảnh chụp trước (hoặc sau) thao tác | Thao tác + đủ thông tin để **đảo ngược** |
| **Bộ nhớ** | Lớn, theo kích thước trạng thái | Nhỏ, theo thao tác |
| **Độ đúng** | **Luôn đúng** | Dễ sai nếu `Undo()` thiếu trường hợp |
| **Viết code** | Một lần cho Originator | Mỗi command tự viết `Undo()` |
| **Chọn khi** | Trạng thái nhỏ, thao tác khó đảo ngược | Trạng thái lớn, thao tác dễ đảo ngược |

**Hay kết hợp:** command lưu memento nhỏ của **phần bị ảnh hưởng** trong `Execute()`, rồi `Undo()` chỉ việc `Restore(memento)`.

#### Các pattern khác

| Pattern | Khác Memento ở đâu |
|---|---|
| **Prototype** | Copy để tạo **object mới hoạt động**. Memento copy để **cất đi** và khôi phục object cũ |
| **State** | Đổi **hành vi**. Memento **lưu giá trị**, kể cả "state hiện tại của FSM" |
| **Iterator** | Memento lưu được vị trí của iterator để duyệt tiếp |

### 13. Pattern Combination: kết hợp với pattern khác

| Kết hợp | Để làm gì |
|---|---|
| **+ Command** | Undo/redo lai: chụp phần bị ảnh hưởng |
| **+ Composite** | Chụp cả cây (scene, level) bằng cách gom từng node |
| **+ Observer** | Sau `Restore`, phát event để UI đồng bộ |
| **+ Prototype** | Clone (copy sâu) để tạo memento nhanh |
| **+ Facade** | `SaveSystem` che việc gom, serialize, mã hóa, ghi file, cloud save |

```mermaid
flowchart LR
    subgraph Originators
        P[Player] 
        D[Doors]
        E[Enemies]
        Q[QuestLog]
    end
    SS["SaveSystem (Caretaker + Facade)"] -- CaptureState --> Originators
    Originators -- "memento (id → state)" --> SS
    SS --> SER[Serialize + version] --> FILE[(save.json / cloud)]
    FILE --> SS -- RestoreState --> Originators
    Originators -. event Restored .-> UI[UI]
```

---

## Bài tập thực hành

**Bài 1: tự triển khai.** `ISaveable` cho `Health` (hp, maxHp), `Inventory` (itemId + số lượng), `QuestLog` (quest, tiến độ). `SaveSystem` gom thành một JSON và load lại.

<details>
<summary>Xem gợi ý</summary>

`JsonUtility` không serialize được `Dictionary` và `object`. Dùng list các `SaveEntry { string id; string json; }` với `json` là `JsonUtility.ToJson(state)`, hoặc Newtonsoft Json (`com.unity.nuget.newtonsoft-json`).

</details>

**Bài 2: refactor.** `UndoManager` của level editor lưu `List<(GameObject go, Vector3 oldPos)>` và set thẳng `go.transform.position`. Để mỗi `EditorPlaceable` tự chụp, khôi phục (vị trí, xoay, scale, màu, prefabId), và undo được cả **xóa object**.

<details>
<summary>Xem gợi ý</summary>

Object đã xóa thì không còn để `Restore`. Memento cần đủ thông tin để **tạo lại** (prefabId + trạng thái), và id ổn định thay cho tham chiếu `GameObject`.

</details>

**Bài 3: mở rộng.** (a) Kẻ địch đã chết **vẫn chết** sau khi load checkpoint, nhưng máu kẻ còn sống được khôi phục. (b) Bản 1.1 thêm `stamina`, save bản 1.0 vẫn load được.

**Bài 4: giải cách khác.** Làm undo bằng **Command** (`MoveCommand`, `RotateCommand`, `DeleteCommand`). So sánh lượng code, bộ nhớ sau 1.000 thao tác, rủi ro bug.

**Bài 5: dự án của bạn.** Hệ thống save có đọc field của object khác không? Field nào `public` chỉ để save/load? Có field nào bị "quên" không?

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Hệ thống bên ngoài tự đọc ghi field sẽ phá đóng gói, dễ quên trường, khôi phục sai logic |
| **What** | Object tự chụp trạng thái vào memento kín, bên khác chỉ cất giữ và trả lại |
| **How** | Originator có `CreateMemento()`/`Restore()`, Memento bất biến, Caretaker giữ lịch sử |
| **When** | Undo/redo, checkpoint, rewind, replay, rollback, save. Không cần khi chỉ có vài giá trị đơn giản |
| **Trade-off** | Được: đóng gói, khôi phục đúng, caretaker tái dùng. Mất: bộ nhớ, deep copy, quản lý phiên bản file save |
