---
title: Command
slug: command
kind: pattern
order: 4
stage: Chặng 2 — Xương sống của game
stageNote: Input và undo, hiệu năng, và "manager toàn cục". Ba thứ gần như game nào cũng có.
category: Behavioral
difficulty: 2
frequency: Cao
hook: Biến hành động thành object để undo
tagline: Biến một yêu cầu thành object để có thể truyền đi, xếp hàng, ghi lại, hoàn tác (undo) và làm lại (redo).
unity: Rebind phím, Undo trong level editor/puzzle, replay, AI dùng chung lệnh với player, turn-based
---

# Command Pattern

<div class="key-box">

**Biến động từ thành danh từ.** Thay vì gọi ngay `player.Jump()`, tạo object `JumpCommand` để cất, xếp hàng, gửi đi, chạy sau hoặc chạy ngược lại.

**Ví dụ đời thường:** phiếu order ở quán ăn. Phục vụ không cần biết nấu, đầu bếp không cần biết ai gọi; phiếu xếp hàng được, hủy được, lưu lại được.

</div>

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

Code input "đời đầu" của gần như mọi game:

```csharp
public class InputHandler : MonoBehaviour
{
    [SerializeField] private PlayerController player;

    void Update()
    {
        if (Input.GetKeyDown(KeyCode.Space)) player.Jump();
        if (Input.GetKeyDown(KeyCode.J))     player.Attack();
        if (Input.GetKeyDown(KeyCode.K))     player.Dodge();
        if (Input.GetKeyDown(KeyCode.L))     player.UsePotion();
    }
}
```

Rồi yêu cầu tới:

- **Đổi phím** (rebind)
- **Undo/Redo** cho game puzzle kiểu Sokoban
- **Replay**, hoặc gửi thao tác cho server chống cheat
- **AI dùng chung** hành động với player
- **Turn-based**: chọn cho cả đội rồi mới chạy lần lượt

**Gãy ở đâu?**

| Vấn đề | Hậu quả |
|---|---|
| **Phím gắn cứng với method** | Rebind cần `if` cho từng hành động hoặc `switch` khổng lồ |
| **Hành động chạy xong là mất** | Không có gì để undo, replay, gửi qua mạng |
| **Người gọi phải biết người nhận** | Input và AI đều phải biết mọi method của `PlayerController` |
| **Không trì hoãn được** | Lời gọi method không thể "chọn bây giờ, chạy sau" |

> [!NOTE]
> Mùi code: bạn cần làm gì đó với **chính hành động** (lưu, đảo ngược, chạy sau), nhưng nó chỉ là một lời gọi method.

### 2. Solution & Intent: ý tưởng giải quyết

Gói mỗi hành động vào **một object** có `Execute()` (và `Undo()` nếu cần):

- **Invoker** (input, nút UI, AI, replay) chỉ gọi `Execute()`, không biết command làm gì.
- **Command** giữ **receiver** và **tham số**.
- **Receiver** vẫn làm việc thật (`player.Jump()`).

```mermaid
flowchart LR
    I1[Bàn phím] --> INV
    I2[Nút UI] --> INV
    I3[AI] --> INV
    I4[Replay file] --> INV
    INV[Invoker<br/>chỉ gọi Execute] --> C{{ICommand}}
    C --> J[JumpCommand] --> R[(PlayerController<br/>Receiver)]
    C --> M[MoveCommand + dir] --> R
    INV -. lưu .-> H[(History stack<br/>Undo / Redo / Replay)]
```

**Bản chất:** hành động đã thành **dữ liệu** thì lưu vào list, đảo ngược, serialize, gửi mạng hay trì hoãn đều được.

### 3. Applicability: khi nào nên và không nên dùng

<div class="cols">
<div>

**✅ Nên dùng**

- **Undo/Redo**: level editor, puzzle, game chiến thuật
- **Ghi và phát lại**: replay, kill-cam, ghost run, lockstep
- **Xếp hàng**: turn-based, input buffer, lệnh RTS
- **Tách người kích hoạt khỏi người thực hiện**: AI và player chung lệnh
- Một `Button` generic nhận command bất kỳ

</div>
<div>

**❌ Không nên**

- Chỉ cần gọi method: `button.onClick.AddListener(player.Jump)` là đủ
- Chỉ cần **rebind phím**: Input System đã lo
- Command chỉ là lớp bọc mỏng, "class cho có"

</div>
</div>

> [!TIP]
> Game 2–3 hành động, không cần undo thì **không cần Command**. Nó chỉ đáng giá khi bạn làm gì đó với chính hành động.

---

## Giai đoạn 2 — How

### 4. Structure: cấu trúc tổng quát

```mermaid
classDiagram
    class ICommand {
        <<interface>>
        +Execute()
        +Undo()
    }
    class ConcreteCommand {
        -Receiver receiver
        -params
        +Execute()
        +Undo()
    }
    class Receiver {
        +Action(params)
    }
    class Invoker {
        -ICommand command
        -Stack~ICommand~ history
        +SetCommand(ICommand c)
        +Run()
    }
    class Client
    ICommand <|.. ConcreteCommand
    ConcreteCommand --> Receiver : calls
    Invoker o--> ICommand
    Client ..> ConcreteCommand : creates
    Client ..> Receiver
```

| Vai trò | Trách nhiệm | Trong ví dụ |
|---|---|---|
| **Command** | Interface `Execute()`, `Undo()` | `ICommand` |
| **Concrete Command** | Giữ receiver và tham số, biết làm và đảo ngược | `MoveCommand(unit, direction)` |
| **Receiver** | Biết cách làm việc thật | `GridUnit`, `PlayerController` |
| **Invoker** | Kích hoạt, có thể lưu lịch sử | `CommandHistory`, `ReplayPlayer` |
| **Client** | Tạo command, gắn receiver | `PuzzleInput`, AI brain |

### 5. Implementation: triển khai trong Unity

#### Puzzle lưới kiểu Sokoban, có Undo/Redo

```csharp
// ===== Command =====
public interface ICommand
{
    bool Execute();   // trả về false nếu không thực hiện được (VD: đâm tường), khi đó KHÔNG lưu lịch sử
    void Undo();
}

// ===== Receiver =====
public class GridUnit : MonoBehaviour
{
    public Vector2Int Cell { get; private set; }
    public void Place(Vector2Int cell) { Cell = cell; transform.position = new Vector3(cell.x, cell.y, 0); }
}

// ===== Concrete Command =====
public class MoveCommand : ICommand
{
    private readonly GridUnit _unit;
    private readonly Vector2Int _dir;
    private readonly GridMap _map;
    private Vector2Int _from;              // trạng thái cần để Undo, lưu lúc Execute

    public MoveCommand(GridUnit unit, Vector2Int dir, GridMap map) { _unit = unit; _dir = dir; _map = map; }

    public bool Execute()
    {
        var to = _unit.Cell + _dir;
        if (!_map.IsWalkable(to)) return false;
        _from = _unit.Cell;
        _unit.Place(to);
        return true;
    }

    public void Undo() => _unit.Place(_from);
}

// Đẩy thùng = di chuyển player + di chuyển thùng → MỘT command (để Undo một lần là quay lại cả hai)
public class PushCommand : ICommand
{
    private readonly GridUnit _player, _box;
    private readonly Vector2Int _dir;
    private readonly GridMap _map;
    private Vector2Int _playerFrom, _boxFrom;

    public PushCommand(GridUnit player, GridUnit box, Vector2Int dir, GridMap map)
    { _player = player; _box = box; _dir = dir; _map = map; }

    public bool Execute()
    {
        var boxTo = _box.Cell + _dir;
        if (!_map.IsWalkable(boxTo) || _map.HasBox(boxTo)) return false;
        _playerFrom = _player.Cell; _boxFrom = _box.Cell;
        _box.Place(boxTo);
        _player.Place(_boxFrom);
        return true;
    }

    public void Undo() { _box.Place(_boxFrom); _player.Place(_playerFrom); }
}
```

```csharp
// ===== Invoker có lịch sử =====
public class CommandHistory
{
    private readonly Stack<ICommand> _undo = new();
    private readonly Stack<ICommand> _redo = new();
    public event System.Action Changed;   // để UI bật/tắt nút Undo/Redo

    public bool CanUndo => _undo.Count > 0;
    public bool CanRedo => _redo.Count > 0;

    public void Run(ICommand cmd)
    {
        if (!cmd.Execute()) return;   // thất bại → không ghi lịch sử
        _undo.Push(cmd);
        _redo.Clear();                // làm hành động MỚI thì nhánh redo cũ không còn hợp lệ
        Changed?.Invoke();
    }

    public void Undo()
    {
        if (!CanUndo) return;
        var cmd = _undo.Pop();
        cmd.Undo();
        _redo.Push(cmd);
        Changed?.Invoke();
    }

    public void Redo()
    {
        if (!CanRedo) return;
        var cmd = _redo.Pop();
        if (cmd.Execute()) _undo.Push(cmd);
        Changed?.Invoke();
    }
}
```

```csharp
// ===== Client / Input: chỉ việc TẠO command và giao cho history =====
public class PuzzleInput : MonoBehaviour
{
    [SerializeField] private GridUnit player;
    [SerializeField] private GridMap map;
    private readonly CommandHistory _history = new();

    void Update()
    {
        if (Input.GetKeyDown(KeyCode.Z)) { _history.Undo(); return; }
        if (Input.GetKeyDown(KeyCode.Y)) { _history.Redo(); return; }

        Vector2Int dir = ReadDirection();
        if (dir == Vector2Int.zero) return;

        var next = player.Cell + dir;
        ICommand cmd = map.TryGetBox(next, out var box)
            ? new PushCommand(player, box, dir, map)
            : new MoveCommand(player, dir, map);
        _history.Run(cmd);
    }

    private static Vector2Int ReadDirection()
    {
        if (Input.GetKeyDown(KeyCode.UpArrow))    return Vector2Int.up;
        if (Input.GetKeyDown(KeyCode.DownArrow))  return Vector2Int.down;
        if (Input.GetKeyDown(KeyCode.LeftArrow))  return Vector2Int.left;
        if (Input.GetKeyDown(KeyCode.RightArrow)) return Vector2Int.right;
        return Vector2Int.zero;
    }
}
```

> [!IMPORTANT]
> **Lưu dữ liệu undo ngay lúc `Execute`**, không phải trong constructor. Nhờ vậy Redo chạy lại `Execute` cũng ghi đúng `_from` mới.

#### Hai cách làm Undo

| Cách | Ý tưởng | Dùng khi |
|---|---|---|
| **Phép ngược** | Di chuyển lùi, cộng lại máu | Phép ngược rõ ràng, dữ liệu nhỏ |
| **Snapshot** | Lưu trạng thái cũ rồi gán lại | Khó đảo ngược: random, vật lý, xóa object. Kết hợp với [Memento](memento.html) |

### 6. Refactoring: từ gọi trực tiếp sang Command

**Bước 0: nhận diện.** Cần Undo, nhưng input gọi thẳng `player.Move(dir)` nên không có gì để undo.

**Bước 1: định nghĩa** `ICommand { bool Execute(); void Undo(); }`.

**Bước 2: chuyển lời gọi thành class**, mang theo receiver, tham số và dữ liệu cho undo.

<div class="ba">
<div class="before">
<div class="ba-title">Before: hành động "bốc hơi"</div>

```csharp
void Update()
{
    var dir = ReadDirection();
    if (dir != Vector2Int.zero)
        player.Move(dir);   // làm xong là mất
}
// Undo? Không có gì để undo.
```

</div>
<div class="after">
<div class="ba-title">After: hành động là object</div>

```csharp
void Update()
{
    var dir = ReadDirection();
    if (dir != Vector2Int.zero)
        _history.Run(new MoveCommand(player, dir, map));
    if (Input.GetKeyDown(KeyCode.Z))
        _history.Undo();
}
```

</div>
</div>

<details>
<summary>Vì sao cần interface và class riêng?</summary>

- **Interface:** `CommandHistory` lưu mọi loại hành động trong một `Stack<ICommand>`, không cần `if (action is Move)`.
- **Class thay vì lambda:** lambda chỉ có "làm". Class gói **cả hai chiều cùng dữ liệu**, đặt tên, serialize và debug được ("Move(Up), Push(Left)").

</details>

**Bước 3: thêm `CommandHistory`** với 2 stack Undo/Redo.

**Bước 4: thêm hành động mới** như `RotateMirrorCommand`: chỉ một class. **History, input và nút Undo không đổi.**

**Bước 5: tặng kèm Replay.** Reset level rồi chạy lại list command theo thứ tự.

### 7. Examples: ví dụ minh họa

#### Ví dụ cơ bản: nút UI generic

```csharp
public class CommandButton : MonoBehaviour
{
    private ICommand _command;
    public void Bind(ICommand cmd) => _command = cmd;
    public void OnClick() => _command?.Execute();   // nút không biết nó đang "mua đồ" hay "mở map"
}
```

#### Ví dụ thực tế 1: turn-based, chọn trước chạy sau

```csharp
public class TurnQueue : MonoBehaviour
{
    private readonly Queue<ICommand> _planned = new();
    public void Plan(ICommand cmd) => _planned.Enqueue(cmd);   // người chơi chọn cho từng nhân vật

    public IEnumerator ExecuteTurn()
    {
        while (_planned.Count > 0)
        {
            var cmd = _planned.Dequeue();
            cmd.Execute();
            yield return new WaitForSeconds(0.6f);              // chờ animation từng hành động
        }
    }
}
// Plan(new AttackCommand(knight, goblin)); Plan(new HealCommand(priest, knight)); StartCoroutine(ExecuteTurn());
```

#### Ví dụ thực tế 2: AI và Player dùng chung command

```csharp
public interface IUnitCommand { void Execute(Unit unit); }   // receiver được truyền lúc Execute

public class MoveToCommand : IUnitCommand
{
    private readonly Vector3 _target;
    public MoveToCommand(Vector3 target) => _target = target;
    public void Execute(Unit unit) => unit.Agent.SetDestination(_target);
}

// Player: click chuột → new MoveToCommand(hitPoint).Execute(selectedUnit)
// AI:     brain quyết định → new MoveToCommand(coverPoint).Execute(myUnit)
// Cùng một command, khác nguồn ra quyết định. Unit không biết ai ra lệnh.
```

Receiver được truyền lúc `Execute(unit)` (theo *Game Programming Patterns*), nên một command dùng cho nhiều unit.

#### Ví dụ thực tế 3: Replay / Ghost

```csharp
[System.Serializable]
public struct RecordedInput { public int frame; public Vector2 move; public bool jump; }
// Ghi mỗi frame một RecordedInput → lưu JSON → phát lại bằng cách "bơm" input này vào cùng controller.
```

> [!WARNING]
> Phát lại input chỉ đúng khi game **deterministic**. PhysX với `Time.deltaTime` thay đổi thì **không đảm bảo**. Cần fixed timestep, random có seed, không phụ thuộc thứ tự `Update`. Hoặc ghi **trạng thái** (vị trí mỗi frame) thay vì input.

#### Có sẵn trong Unity

- **`Undo.RecordObject(obj, "Name")`**: Undo của Unity Editor, dựa trên snapshot
- **`InputAction`**: tầng gián tiếp giữa phím và hành động. Không phải Command theo GoF, nhưng giải quyết đúng việc rebind

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **Undo/Redo** có cấu trúc rõ ràng | Mỗi hành động một class nhỏ |
| **Replay, queue, macro, gửi mạng** khả thi | Undo **khó** với spawn, random, vật lý, gửi server |
| Input, AI, UI dùng chung, tách khỏi receiver | Lịch sử dài và snapshot lớn thì tốn bộ nhớ |
| Mỗi command lo một hành động (SRP) | `new` mỗi frame gây GC (nên pool hoặc dùng struct) |
| Thêm hành động không sửa invoker (OCP) | Thừa khi chỉ cần gọi method |

### 9. Common Mistakes: lỗi thường gặp

<details>
<summary>1. Command "câm": chỉ bọc lại một lời gọi, không thêm giá trị gì</summary>

```csharp
public class JumpCommand : ICommand { public void Execute() => player.Jump(); }
// ...và không có Undo, không lưu, không queue, không replay.
```

Bạn vừa thêm một class mà không được lợi ích gì so với `player.Jump()`. ✅ Chỉ dùng Command khi bạn **thật sự làm gì đó với object command**.

</details>

<details>
<summary>2. Undo sai vì lưu trạng thái ở constructor</summary>

```csharp
public MoveCommand(GridUnit u, Vector2Int dir) { _unit = u; _from = u.Cell; }   // ❌
```

Nếu command được tạo trước rồi mới chạy (queue), hoặc bị redo, thì `_from` đã sai. ✅ Lưu trạng thái trong `Execute()`.

</details>

<details>
<summary>3. Undo một hành động "kép" phải bấm 2 lần</summary>

Đẩy thùng được làm thành 2 command riêng (move thùng, move player), nên người chơi phải Ctrl+Z hai lần, và nếu undo một nửa thì trạng thái bị hỏng. ✅ Một **hành động của người dùng** = một command. Cần ghép thì dùng **Macro/Composite Command** (mục 11).

</details>

<details>
<summary>4. Không xóa stack Redo khi có hành động mới</summary>

Làm A, B, undo B, làm C, rồi redo B: B được thực hiện trên một trạng thái nó không được thiết kế cho. ✅ `_redo.Clear()` trong `Run()`.

</details>

<details>
<summary>5. Command giữ tham chiếu tới object đã bị Destroy</summary>

Undo `SpawnEnemyCommand` thì destroy enemy, Redo thì spawn ra enemy *mới*, nhưng các command sau đó trong history vẫn trỏ tới enemy *cũ* đã chết. ✅ Với hành động tạo/xóa object, cân nhắc **ẩn hoặc hiện** thay vì Destroy/Instantiate, hoặc dùng **ID** thay vì tham chiếu trực tiếp.

</details>

<details>
<summary>6. Lịch sử vô hạn</summary>

Level editor chạy 2 tiếng, 50.000 command, mỗi command giữ snapshot texture. ✅ Giới hạn độ dài lịch sử (dùng `LinkedList` hoặc ring buffer, bỏ command cũ nhất).

</details>

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Thể hiện ở Command |
|---|---|
| **Single Responsibility** | Tách "ai kích hoạt", "làm gì", "ai làm" |
| **Open/Closed** | Thêm command không sửa invoker, history |
| **Dependency Inversion** | Invoker chỉ phụ thuộc `ICommand` |
| **Encapsulation** | Command gói receiver, tham số, dữ liệu undo |
| **Reify** (cụ thể hóa) | Lời gọi method trở thành dữ liệu |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

<details>
<summary>a) Macro / Composite Command</summary>

Một command chứa nhiều command con. `Execute` chạy lần lượt, `Undo` chạy **ngược thứ tự**:

```csharp
public class MacroCommand : ICommand
{
    private readonly List<ICommand> _steps;
    public MacroCommand(params ICommand[] steps) => _steps = new List<ICommand>(steps);

    public bool Execute()
    {
        for (int i = 0; i < _steps.Count; i++)
        {
            if (!_steps[i].Execute())
            {
                for (int j = i - 1; j >= 0; j--) _steps[j].Undo();   // rollback phần đã làm
                return false;
            }
        }
        return true;
    }

    public void Undo() { for (int i = _steps.Count - 1; i >= 0; i--) _steps[i].Undo(); }
}
```

</details>

<details>
<summary>b) Command có receiver truyền lúc Execute</summary>

(`Execute(Unit actor)`). Command trở thành *stateless*, nên dùng chung được cho nhiều actor (đây cũng là Flyweight). Hợp với input mapping và AI.

</details>

<details>
<summary>c) Command dạng dữ liệu thuần (serializable)</summary>

Command chỉ chứa dữ liệu (`struct MoveCmd { int unitId; Vector2Int dir; int tick; }`), còn một hệ thống khác thực thi. Đây là nền tảng của **lockstep networking** (RTS): client chỉ gửi command, mọi máy cùng mô phỏng.

</details>

<details>
<summary>d) Command với <code>Func</code>/<code>Action</code> cặp</summary>

Nhẹ, dùng nhanh cho tool nhỏ:

```csharp
public class LambdaCommand : ICommand
{
    private readonly System.Func<bool> _do; private readonly System.Action _undo;
    public LambdaCommand(System.Func<bool> doIt, System.Action undo) { _do = doIt; _undo = undo; }
    public bool Execute() => _do(); public void Undo() => _undo();
}
```

</details>

<details>
<summary>e) Input buffer</summary>

Lưu command vào hàng đợi trong vài frame để "bắt" input sớm (bấm nhảy trước khi chạm đất 0.1 giây vẫn nhảy được). Đây là kỹ thuật làm game "mượt tay" hay gặp trong game hành động.

</details>

<details>
<summary>f) Command có thể bị từ chối / hủy</summary>

`CanExecute()` để UI disable nút (giống `ICommand.CanExecute` trong WPF/MVVM).

</details>

### 12. Related Patterns: phân biệt theo Intent

#### Command vs Strategy

| | Command | Strategy |
|---|---|---|
| **Câu hỏi** | Làm **việc gì**? | Làm việc này **bằng cách nào**? |
| **Các implementation** | Các việc khác nhau: Move, Attack, Heal | Các cách cho cùng một việc: Melee/Ranged |
| **Thường có** | Undo, lịch sử, queue, tham số riêng | Gắn một lần, gọi nhiều lần |
| **Vòng đời** | Mỗi lần thường là object mới | Một object dùng đi dùng lại |

#### Các pattern khác

| Pattern | Khác Command ở đâu |
|---|---|
| **Memento** | Lưu *trạng thái* (ảnh chụp). Command lưu *hành động*. Hay kết hợp để undo việc khó đảo ngược |
| **Observer** | Báo **"đã xảy ra"**, không ai buộc phải phản ứng. Command là **"hãy làm"**, chắc chắn có receiver |
| **Chain of Responsibility** | Là chuỗi xử lý; command thường là **thứ được truyền đi** trong chuỗi |

### 13. Pattern Combination: kết hợp với pattern khác

| Kết hợp | Để làm gì |
|---|---|
| **+ Memento** | Undo bằng snapshot cho hành động phức tạp |
| **+ Composite** | Macro command (mục 11a) |
| **+ Object Pool** | Khi tạo hàng nghìn command mỗi giây (replay, input buffer) |
| **+ State** | State hiện tại quyết định command có được chạy không |
| **+ Factory** | Tạo command từ replay file, gói tin mạng |
| **+ Observer** | `CommandHistory.Changed` cập nhật nút Undo/Redo |

```mermaid
flowchart LR
    IN[Input System action] -->|Factory tạo| C[MoveCommand]
    C --> FSM{State cho phép?}
    FSM -->|Có| H[CommandHistory.Run]
    H --> R[Receiver]
    H -- Changed --> UI[Nút Undo/Redo]
    H -. ghi .-> REP[(Replay file)]
```

---

## Bài tập thực hành

**Bài 1: tự triển khai.** "Pixel art editor" mini: lưới 16×16, click để tô màu, hỗ trợ Ctrl+Z / Ctrl+Y.

<details>
<summary>Xem gợi ý</summary>

- `PaintCellCommand(grid, x, y, newColor)` lưu `oldColor` trong `Execute`.
- Kéo chuột tô liên tục: mỗi ô một command thì undo phải bấm 50 lần. Gom cả nét vẽ (MouseDown tới MouseUp) thành **một** `MacroCommand`.

</details>

**Bài 2: refactor.** Code theo lượt đang chạy ngay lập tức: `if (selected == "attack") unit.Attack(target); else if (selected == "defend") unit.Defend(); else if (selected == "item") unit.UseItem(item);`. Sửa để **chọn cho cả 4 nhân vật trước**, rồi chạy theo tốc độ (speed).

<details>
<summary>Xem gợi ý</summary>

Mỗi lựa chọn tạo một `IBattleCommand` có `Actor`. Lưu vào list, sắp theo `Actor.Speed`, chạy bằng coroutine. Nếu target chết trước khi tới lượt thì command xử lý thế nào?

</details>

**Bài 3: mở rộng.** Thêm **"Restart level nhưng Undo được cái Restart"**. `RestartCommand` cần lưu gì? Memento có giúp được không?

**Bài 4: giải cách khác.** Làm Undo bằng **Memento thuần**: mỗi bước lưu vị trí mọi object. So sánh bộ nhớ, độ phức tạp, và cách nào ít bug hơn.

**Bài 5: dự án của bạn.** Có tính năng nào designer hay QA từng ước có "Undo" hoặc "xem lại"? Chỗ nào đang `if (Input.GetKeyDown(...))` gắn cứng, và Input System đã đủ chưa?

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Lời gọi method chạy xong là mất, nên không undo, replay, xếp hàng được. Input bị gắn chặt với receiver |
| **What** | Đóng gói một yêu cầu thành object có `Execute()` (và `Undo()`) |
| **How** | Command giữ receiver và tham số. Invoker gọi `Execute`, lưu vào stack để Undo/Redo |
| **When** | Cần undo, replay, queue, macro, networking, hoặc tách người kích hoạt khỏi người thực hiện. Không dùng chỉ để bọc một lời gọi |
| **Trade-off** | Được: undo, replay, queue, tách rời. Mất: nhiều class nhỏ, undo khó với hiệu ứng phụ, tốn bộ nhớ |
