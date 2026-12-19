---
title: Memento
slug: memento
kind: pattern
order: 22
stage: Chặng 5 — Bộ GoF còn lại
category: Behavioral
difficulty: 3
frequency: Trung bình
tagline: Chụp lại trạng thái nội bộ của object để khôi phục sau này, mà không phá vỡ tính đóng gói.
unity: Save/Load, checkpoint, undo trong level editor, tua thời gian (rewind), replay, rollback netcode
---

# Memento Pattern

> **Intent:** **Chụp lại (capture) và lưu ra ngoài** trạng thái nội bộ của một object để có thể **khôi phục** object về trạng thái đó sau này, **mà không vi phạm tính đóng gói** (không phải mở các field private ra cho cả thế giới).

<div class="key-box">

**Một câu để nhớ:** *"Object tự chụp ảnh chính mình và đưa bạn tấm ảnh dán kín. Bạn cất giữ, đưa lại khi cần, nhưng không được (và không cần) xem bên trong."*

**Ẩn dụ trong game:** Checkpoint. Người chơi chết thì quay về đúng trạng thái lúc chạm checkpoint: vị trí, máu, đạn, cửa nào đã mở. Hệ thống checkpoint **không cần biết** chi tiết bên trong từng object. Nó chỉ cất các "tấm ảnh".

</div>

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

Bạn cần làm **checkpoint** cho game platformer. Cách đầu tiên ai cũng nghĩ tới: `CheckpointManager` tự đọc và ghi dữ liệu của mọi object.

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

Rồi bạn cần thêm **undo** cho level editor, **tua thời gian 5 giây** như kỹ năng của nhân vật, và **save game** ra file. Mỗi hệ thống lại tự đi đọc field của object khác.

**Code thông thường gãy ở đâu?**

| Vấn đề | Hậu quả thực tế |
|---|---|
| **Phá đóng gói** | Mọi field phải `public` để manager đọc và ghi; ai cũng sửa được |
| **Manager biết quá nhiều** | Thêm field vào `Player` thì phải nhớ sửa `CheckpointManager`, `UndoSystem`, `SaveSystem`… |
| **Khôi phục sai** | Set thẳng field bỏ qua bất biến (invariant) và sự kiện. UI không cập nhật, trạng thái nửa vời |
| **Quên trường** | Không ai nhớ hết object có những gì, dẫn tới bug "load lại vẫn còn buff" |

### 2. Solution & Intent: ý tưởng giải quyết

Giao trách nhiệm chụp và khôi phục trạng thái cho **chính object sở hữu trạng thái đó** (**Originator**):

1. Originator có `CreateMemento()`: tự đóng gói trạng thái của mình vào một object **Memento**.
2. Originator có `Restore(memento)`: tự đọc memento và khôi phục, **qua logic của chính nó** (cập nhật UI, kiểm tra bất biến).
3. Một bên thứ ba (**Caretaker**: hệ thống checkpoint, undo, rewind) chỉ **giữ** memento, **không đọc nội dung**.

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

**Điểm then chốt:** Memento có **hai "mặt"**:

- **Mặt hẹp** cho Caretaker: chỉ là một object mờ (opaque), có thể kèm metadata như thời điểm, tên.
- **Mặt rộng** cho Originator: toàn bộ dữ liệu để khôi phục.

### 3. Applicability: khi nào nên và không nên dùng

**✅ Nên dùng khi:**

- Cần **snapshot** trạng thái để quay lại: **undo/redo, checkpoint, rewind, replay, rollback netcode**.
- Đọc và ghi trực tiếp các field sẽ **phá đóng gói** của object.
- Trạng thái có **bất biến** cần object tự đảm bảo khi khôi phục.
- Nhiều hệ thống (save, undo, checkpoint) cần cùng một khả năng "chụp và khôi phục".

**❌ Không nên dùng khi:**

- Trạng thái **rất lớn** và chụp thường xuyên, gây tốn bộ nhớ (cân nhắc Command undo: lưu **thao tác** thay vì **trạng thái**).
- Object chỉ có vài field public đơn giản, không có bất biến: một struct dữ liệu là đủ.
- Bạn chỉ cần save game **một lần** mà dữ liệu đã tách sẵn khỏi logic (đã có `PlayerData` serializable).

> [!TIP]
> **"Chỉ cần lưu vị trí người chơi khi chạm checkpoint thì có cần Memento không?"** Không. `Vector3 lastCheckpoint` là đủ. Memento có giá trị khi trạng thái **nhiều thành phần**, **có logic khi khôi phục**, và **nhiều hệ thống** cùng cần chụp.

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

| Vai trò | Trách nhiệm | Trong game |
|---|---|---|
| **Originator** | Sở hữu trạng thái; tạo memento và khôi phục từ memento | `Player`, `Door`, `Enemy`, `Level` |
| **Memento** | Lưu bản chụp trạng thái, **bất biến**; nội dung chỉ Originator hiểu | `PlayerSnapshot` |
| **Caretaker** | Quyết định **khi nào** chụp và khôi phục; giữ lịch sử | `CheckpointSystem`, `UndoStack`, `RewindRecorder` |

**Làm sao để "chỉ Originator đọc được" trong C#?** Có vài cách, từ chặt đến lỏng:

1. **Memento là nested class private** của Originator, trả ra ngoài dưới dạng interface rỗng `IMemento`. Đây là cách chặt nhất, chuẩn GoF.
2. **Field `internal`** + để Originator và Memento trong cùng assembly (asmdef).
3. **`record`/struct bất biến public**, chấp nhận Caretaker thấy được nhưng không sửa được. Cách này thực dụng, phổ biến nhất trong game vì cần **serialize** ra file.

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

Thêm field mới vào `Player` (VD: `stamina`)? **Chỉ sửa `Player`** (Snapshot + Create + Restore). `CheckpointSystem` không đổi.

#### C. Rewind (tua thời gian) với ring buffer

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

Bộ nhớ cố định: 5 giây × 50 lần/giây × khoảng 40 byte, chưa tới 10KB mỗi object, **không cấp phát** lúc chạy.

> [!NOTE]
> Từ Unity 6, `Rigidbody.velocity` được đổi tên thành `linearVelocity` (tên cũ bị đánh dấu obsolete). Nếu dùng Unity 6, hãy đổi cho phù hợp.

#### D. Memento để save ra file (serializable)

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

Mỗi component implement `ISaveable` và tự chụp phần của mình. `SaveSystem` (caretaker) chỉ gom `Dictionary<SaveId, state>` rồi ghi xuống đĩa. Đây là kiến trúc save phổ biến nhất trong Unity.

> [!WARNING]
> Khi memento được **ghi ra file**, nó trở thành **hợp đồng lâu dài**: bản cập nhật game sau phải đọc được file save cũ. Luôn có trường `version` và code **migrate** dữ liệu cũ. Đừng serialize thẳng class runtime có tham chiếu tới `GameObject` hay `ScriptableObject`. Hãy lưu **id**, rồi tra lại khi load.

### 6. Refactoring: từ manager đọc field sang Memento

**Bước 1: liệt kê trạng thái** mà manager đang đọc từ mỗi object.

**Bước 2: trong mỗi object, tạo memento** (nested class, record hoặc struct) chứa đúng phần đó.

**Bước 3: thêm `CreateMemento()` và `Restore()`** vào object. Logic khôi phục dùng các method có sẵn (`SetCurrent`, `SetAmmo`) thay vì set field.

**Bước 4: manager chuyển sang giữ memento**, xóa mọi chỗ đọc và ghi field trực tiếp.

**Bước 5: đổi các field `public` về `private`.** Compiler chỉ ra nơi còn phá đóng gói.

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

> **Vì sao cần interface `IMemento` (mặt hẹp)?** Để Caretaker **giữ** được memento mà không **phụ thuộc** vào nội dung, và không thể sửa. Đó là cách giữ đóng gói.

> **Vì sao để Originator tự khôi phục thay vì manager set field?** Vì chỉ Originator biết **bất biến** của nó: máu không vượt max, hồi sinh khi máu > 0, phát event cho UI, tắt CharacterController trước khi dịch chuyển. Manager set field sẽ bỏ qua tất cả.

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

(Ở đây `_undo` luôn chứa **trạng thái hiện tại** ở đỉnh, nên Undo trả về trạng thái **trước** đó.)

#### Ví dụ thực tế 1: undo trong level editor runtime

Mỗi thao tác kéo thả xong, editor chụp `LevelMemento` (danh sách `(prefabId, pos, rot, scale)`). Ctrl+Z thì xóa scene và dựng lại từ memento. Đơn giản và **đúng tuyệt đối**, dù tốn bộ nhớ hơn Command undo. Hay dùng cho level nhỏ, hoặc kết hợp với Command (xem mục 12).

#### Ví dụ thực tế 2: rollback netcode (game đối kháng)

Mỗi frame, game lưu memento của **toàn bộ trạng thái mô phỏng** (vị trí, máu, frame animation của hai nhân vật). Khi input của đối thủ tới **trễ**, game **khôi phục** memento ở frame trong quá khứ, áp input đúng, rồi **mô phỏng lại** tới hiện tại trong một frame. Yêu cầu: memento **nhỏ** và chụp/khôi phục **cực nhanh**, nên trạng thái thường được thiết kế thành struct thuần dữ liệu.

#### Memento có sẵn trong Unity

- **`Undo.RecordObject`** (Editor): Unity chụp trạng thái serialize của object trước khi bạn sửa, để Ctrl+Z hoạt động.
- **`JsonUtility.ToJson` / `FromJsonOverwrite`**: chụp và khôi phục trạng thái serialize được của một object.
- **Animation/Playable `time`**: lưu thời điểm để tua.

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **Giữ đóng gói**: không cần public field | **Tốn bộ nhớ** nếu trạng thái lớn hoặc chụp thường xuyên |
| Originator **tự khôi phục đúng** (bất biến, event) | Caretaker phải **quản lý vòng đời** memento (giới hạn lịch sử) |
| Caretaker **đơn giản**, dùng lại cho nhiều loại object | Chụp **đồng bộ** các object liên quan khó (tham chiếu chéo giữa object) |
| Nền tảng cho undo, checkpoint, rewind, replay, save | Memento lưu ra file trở thành **hợp đồng phiên bản** |
| Thêm field chỉ sửa Originator | Ngôn ngữ như C# khó giới hạn "chỉ Originator đọc" một cách hoàn hảo |

### 9. Common Mistakes: lỗi thường gặp

**❌ 1. Memento giữ tham chiếu thay vì bản sao.** `Snapshot { List<Buff> buffs = this.buffs; }`: list vẫn là **cùng object**, buff thay đổi thì memento cũng thay đổi theo. ✅ **Deep copy** dữ liệu có thể thay đổi (`new List<Buff>(buffs)`, và copy cả từng buff nếu buff có trạng thái).

**❌ 2. Memento có thể bị sửa.** ✅ Memento nên **bất biến**: field `readonly`, `record`, `IReadOnlyList`.

**❌ 3. Lịch sử undo không giới hạn.** Chụp toàn bộ level mỗi thao tác, 2 tiếng sau hết RAM. ✅ Giới hạn số bước (ring buffer), hoặc nén, hoặc dùng Command.

**❌ 4. Khôi phục bằng set field thô.** Bỏ qua event, UI không cập nhật, physics bị lệch (CharacterController, Rigidbody interpolation). ✅ Khôi phục qua API của object; tắt hoặc bật component vật lý đúng cách.

**❌ 5. Serialize tham chiếu Unity Object.** Memento chứa `GameObject target` rồi ghi ra JSON: khi load, tham chiếu đã mất. ✅ Lưu **id ổn định** (GUID, tên asset) và tra lại.

**❌ 6. Chụp không nhất quán.** Chụp Player ở frame 100, chụp Door ở frame 101. ✅ Caretaker chụp **mọi thứ trong cùng một thời điểm** (cùng frame, sau khi logic đã chạy xong).

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Memento thể hiện nó thế nào |
|---|---|
| **Encapsulation** | Lưu trạng thái mà không lộ trạng thái, đây là lý do pattern tồn tại |
| **Single Responsibility (S)** | Originator lo trạng thái của mình; Caretaker lo lịch sử và thời điểm |
| **Information Expert (GRASP)** | Object có dữ liệu là object nên chụp và khôi phục dữ liệu đó |
| **Immutability** | Memento bất biến nên an toàn để lưu lâu |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

**a) Full snapshot và Incremental (delta).** Full: chụp toàn bộ, đơn giản, tốn bộ nhớ. Delta: chỉ lưu **thay đổi** so với snapshot trước, tiết kiệm nhưng khôi phục phải áp nhiều delta. Replay và video game thường dùng **keyframe + delta**.

**b) Memento dạng struct (giá trị).** Cho rewind và rollback: không cấp phát, copy nhanh, lưu trong mảng.

**c) Memento serializable.** Save game: thêm version, migrate.

**d) Memento có "mặt hẹp" qua interface** và **memento public bất biến.** Xem mục 4.

**e) Originator tổng hợp (Composite memento).** `LevelMemento` gồm memento của mọi `ISaveable` trong scene. Mỗi component tự chụp phần của mình.

### 12. Related Patterns: phân biệt theo Intent

#### Memento vs Command cho Undo (so sánh chi tiết)

| Tiêu chí | Memento (lưu **trạng thái**) | Command (lưu **thao tác**) |
|---|---|---|
| **Lưu gì** | Ảnh chụp trạng thái **trước** (hoặc sau) thao tác | Thao tác + đủ thông tin để **đảo ngược** (`Undo()`) |
| **Bộ nhớ** | Lớn (tỷ lệ với kích thước trạng thái) | Nhỏ (tỷ lệ với thao tác) |
| **Độ đúng** | **Luôn đúng**: khôi phục nguyên trạng | Dễ sai nếu `Undo()` viết thiếu trường hợp |
| **Viết code** | Một lần cho Originator, dùng cho mọi thao tác | Mỗi command phải tự viết `Undo()` |
| **Khi nào chọn** | Trạng thái nhỏ, thao tác phức tạp, khó đảo ngược | Trạng thái lớn, thao tác đơn giản, dễ đảo ngược |

**Kết hợp thường gặp:** Command lưu một memento nhỏ của **phần bị ảnh hưởng** trong `Execute()`, rồi `Undo()` chỉ việc `Restore(memento)`. Tức là Command lo "cái gì đã xảy ra", Memento lo "quay về thế nào".

#### Memento vs Prototype

Cả hai đều "copy trạng thái". **Prototype** copy để tạo **object mới hoạt động độc lập**. **Memento** copy để **cất đi** và **khôi phục object cũ**, bản thân memento không phải object hoạt động.

#### Memento vs State

State pattern đổi **hành vi** theo trạng thái; Memento **lưu** giá trị trạng thái. Có thể lưu "state hiện tại của FSM" vào memento.

#### Memento vs Iterator

Memento có thể lưu vị trí của iterator để duyệt tiếp sau.

### 13. Pattern Combination: kết hợp với pattern khác

- **Memento + Command:** undo/redo lai: command chụp memento của phần bị ảnh hưởng.
- **Memento + Composite:** chụp toàn bộ cây (scene, level) bằng cách gom memento của từng node.
- **Memento + Observer:** sau khi `Restore`, Originator phát event để UI và hệ thống khác đồng bộ.
- **Memento + Prototype:** dùng clone để tạo memento nhanh (copy sâu).
- **Memento + Facade:** `SaveSystem` facade che đi việc gom memento, serialize, mã hóa, ghi file, cloud save.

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

**Bài 1: tự triển khai.** Viết `ISaveable` cho 3 component: `Health` (hp, maxHp), `Inventory` (danh sách itemId + số lượng), `QuestLog` (quest đang làm và tiến độ). Viết `SaveSystem` gom tất cả thành một JSON và load lại. Không nhìn code mẫu.

<details>
<summary>Xem gợi ý</summary>

`JsonUtility` không serialize được `Dictionary` và `object`. Dùng list các `SaveEntry { string id; string json; }` với `json` là `JsonUtility.ToJson(state)` của từng component, hoặc dùng Newtonsoft Json (`com.unity.nuget.newtonsoft-json`).

</details>

**Bài 2: refactor.** Cho `UndoManager` của level editor đang lưu `List<(GameObject go, Vector3 oldPos)>` và set thẳng `go.transform.position`. Refactor để mỗi `EditorPlaceable` tự chụp và khôi phục (vị trí, xoay, scale, màu, prefabId) và hỗ trợ undo cả **xóa object**.

<details>
<summary>Xem gợi ý</summary>

Undo xóa object nghĩa là object không còn tồn tại để `Restore`. Memento cần đủ thông tin để **tạo lại** (prefabId + trạng thái), và cần id ổn định thay vì tham chiếu `GameObject`.

</details>

**Bài 3: kiểm tra khả năng mở rộng.** Thêm vào checkpoint: (a) kẻ địch đã chết **vẫn chết** sau khi load checkpoint, nhưng máu của kẻ địch còn sống được khôi phục; (b) bản cập nhật 1.1 thêm `stamina` vào Player, save của bản 1.0 vẫn load được.

**Bài 4: giải bằng cách khác.** Làm undo cho editor bằng **Command** (`MoveCommand`, `RotateCommand`, `DeleteCommand` với `Undo()`). So sánh với Memento: lượng code, bộ nhớ sau 1.000 thao tác, rủi ro bug.

**Bài 5: tìm trong dự án của bạn.** Hệ thống save hiện tại của bạn đọc field của object khác không? Tìm các field `public` chỉ để phục vụ save/load. Có field nào bị "quên" không được lưu không?

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Vì hệ thống bên ngoài tự đọc và ghi field để lưu hoặc khôi phục sẽ phá đóng gói, dễ quên trường, khôi phục sai logic |
| **What** | Object tự chụp trạng thái vào một memento kín; bên khác chỉ cất giữ và trả lại |
| **How** | Originator có `CreateMemento()`/`Restore()`; Memento bất biến (nested private hoặc record); Caretaker giữ lịch sử |
| **When** | Undo/redo, checkpoint, rewind, replay, rollback, save. **Không** cần khi trạng thái chỉ vài giá trị đơn giản |
| **Trade-off** | Được: đóng gói, khôi phục đúng, caretaker tái dùng. Mất: bộ nhớ, deep copy, quản lý phiên bản khi lưu ra file |
