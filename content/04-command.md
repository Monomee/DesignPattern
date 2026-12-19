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
tagline: Biến một yêu cầu thành object để có thể truyền đi, xếp hàng, ghi lại, hoàn tác (undo) và làm lại (redo).
unity: Rebind phím, Undo trong level editor/puzzle, replay, AI dùng chung lệnh với player, turn-based
---

# Command Pattern

> **Intent:** **Đóng gói một yêu cầu thành một object.** Nhờ đó có thể tham số hóa client bằng các yêu cầu khác nhau, **xếp hàng** hoặc **ghi lại** yêu cầu, và hỗ trợ các thao tác **hoàn tác (undo)**.

<div class="key-box">

**Một câu để nhớ:** *"Biến động từ thành danh từ." Thay vì gọi `player.Jump()` ngay lập tức, tạo ra một object `JumpCommand` có thể cầm, cất, gửi đi, chạy sau, hoặc chạy ngược lại.*

**Ẩn dụ đời thường:** Phục vụ ghi order vào phiếu rồi gắn lên bếp. Phục vụ không cần biết nấu ăn, đầu bếp không cần biết ai gọi món. Phiếu order (command) có thể xếp hàng, hủy, và còn lưu lại để tính tiền.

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

Các yêu cầu tiếp theo:

1. **"Cho người chơi đổi phím"** (rebind). Phím Space không còn gắn cứng với `Jump()`.
2. **Game puzzle cần Undo/Redo** (kiểu Sokoban: đẩy thùng sai thì quay lại).
3. **Replay**: xem lại trận đấu, hoặc gửi danh sách thao tác cho server để chống cheat.
4. **AI dùng chung bộ hành động với player**, kiểu "AI bấm nút" giống người chơi.
5. **Turn-based**: người chơi chọn hành động cho cả đội, xong mới thực thi **lần lượt**.

**Code thông thường gãy ở đâu?**

| Vấn đề | Hậu quả thực tế |
|---|---|
| **Phím gắn cứng với method** | Rebind phải viết `if (key == jumpKey)` cho từng hành động, hoặc một `switch` khổng lồ |
| **Hành động xảy ra ngay và biến mất** | Không có gì để lưu lại, nên không undo được, không replay được, không gửi qua mạng được |
| **Người gọi phải biết người nhận** | `InputHandler` phải biết `PlayerController` và mọi method của nó. AI cũng phải biết y như vậy, gây trùng lặp |
| **Không trì hoãn được** | Turn-based cần "chọn bây giờ, chạy sau". Một lời gọi method thì không thể "chạy sau" |

> [!NOTE]
> Mùi code cần nhận ra: bạn cần làm gì đó với **chính hành động** (lưu, đếm, đảo ngược, gửi đi, chạy sau), nhưng hành động hiện chỉ là một **lời gọi method**, chạy xong là mất.

### 2. Solution & Intent: ý tưởng giải quyết

Gói mỗi hành động vào **một object** có method `Execute()` (và `Undo()` nếu cần):

- **Invoker** (người kích hoạt: input, nút UI, AI, replay) chỉ giữ và gọi `ICommand.Execute()`. Nó **không biết** command làm gì.
- **Command** biết **receiver** (đối tượng thực hiện, như `PlayerController`) và **tham số** cần thiết.
- **Receiver** vẫn làm việc thật như cũ (`player.Jump()`).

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

**Bản chất:** khi hành động đã thành **dữ liệu** (object), bạn có thể làm với nó mọi thứ làm được với dữ liệu: lưu vào list, đảo ngược, serialize, gửi qua mạng, sắp xếp, trì hoãn.

### 3. Applicability: khi nào nên và không nên dùng

**✅ Nên dùng khi:**

- Cần **Undo/Redo**: level editor, puzzle, tool trong Editor, game chiến thuật cho phép "đi lại".
- Cần **ghi lại / phát lại** thao tác: replay, kill-cam, ghost run trong game đua xe, lockstep networking.
- Cần **xếp hàng / trì hoãn**: turn-based, combo input buffer, hàng lệnh RTS (Shift + click).
- Muốn **tách người kích hoạt khỏi người thực hiện**: input có thể rebind, AI và player dùng chung command.
- Muốn **tham số hóa** UI: một `Button` generic nhận command bất kỳ.

**❌ Không nên dùng khi:**

- Hành động **chỉ đơn giản là gọi method**, không cần undo, replay, xếp hàng hay rebind. `button.onClick.AddListener(player.Jump)` là đủ.
- Bạn chỉ cần **rebind phím**: **Unity Input System** đã giải quyết việc đó qua `InputAction` (bản thân nó đã là một tầng gián tiếp giữa phím và hành động). Đừng tự viết lại.
- Mỗi command chỉ là một lớp bọc mỏng không thêm giá trị gì, kiểu "class cho có".

> [!TIP]
> **"Game chỉ có 2–3 hành động, không cần undo, thì có cần Command không?"** **Không.** Dùng Input System với các action `Jump`, `Attack` là đủ. Command đáng giá khi bạn cần **làm gì đó với chính hành động**: undo, replay, queue, gửi mạng. Nếu không có nhu cầu đó, Command chỉ làm thêm file.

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
| **Command** (interface) | Khai báo `Execute()` (và `Undo()`) | `ICommand` |
| **Concrete Command** | Giữ receiver và tham số. `Execute` gọi receiver làm việc. `Undo` đảo ngược | `MoveCommand(unit, direction)` |
| **Receiver** | Đối tượng biết cách làm việc thật | `Unit`, `PlayerController`, `Tilemap` |
| **Invoker** | Kích hoạt command, có thể lưu lịch sử | `InputHandler`, `CommandHistory`, `ReplayPlayer` |
| **Client** | Tạo command và gắn receiver | Code setup, AI brain |

### 5. Implementation: triển khai trong Unity

#### Ví dụ chính: game puzzle lưới (kiểu Sokoban) với Undo/Redo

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
> **Undo cần dữ liệu "trước khi làm".** `MoveCommand` lưu `_from` **ngay lúc `Execute`**, không phải lúc khởi tạo. Đây là mấu chốt để Redo cũng chạy đúng: lúc Redo, `Execute` chạy lại và ghi lại `_from` mới.

#### Hai cách làm Undo

| Cách | Ý tưởng | Khi nào dùng |
|---|---|---|
| **Inverse operation** (phép ngược) | `Undo` làm phép ngược: di chuyển lùi, cộng lại máu | Hành động có phép ngược rõ ràng, dữ liệu nhỏ |
| **Snapshot** (lưu trạng thái cũ) | Lưu trạng thái trước khi `Execute`, rồi `Undo` thì gán lại | Hành động khó đảo ngược (random, vật lý, xóa object). Đây là chỗ kết hợp với **Memento** (bài 22) |

### 6. Refactoring: từ gọi trực tiếp sang Command

**Bước 0: nhận diện nhu cầu.** Designer yêu cầu Undo cho puzzle. Hiện tại input gọi thẳng `player.Move(dir)`. Không có gì để undo vì hành động đã "bốc hơi".

**Bước 1: định nghĩa interface `ICommand { bool Execute(); void Undo(); }`.**

> **Vì sao cần interface?** Để `CommandHistory` lưu **mọi loại hành động** (move, push, xoay, đặt bom…) trong **cùng một** `Stack<ICommand>` và undo chúng mà không cần biết loại cụ thể. Nếu không có interface, history phải `if (action is Move) ... else if (action is Push)`.

**Bước 2: chuyển lời gọi trực tiếp thành class command.** Mang theo mọi thứ lời gọi cần: receiver, tham số, và dữ liệu cần cho undo.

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

> **Vì sao tách sang class riêng thay vì lưu lambda `Action`?** Lambda chỉ có "làm", không có "hoàn tác". Command class gói **cả hai chiều** (`Execute` + `Undo`) **cùng với dữ liệu** cần cho cả hai. Ngoài ra class còn đặt tên được, serialize được (cho replay hoặc mạng), và debug được (`history` hiện rõ "Move(Up), Push(Left)…").

**Bước 3: thêm `CommandHistory` (invoker)** với 2 stack Undo/Redo.

**Bước 4: thêm hành động mới** (`RotateMirrorCommand` cho puzzle gương): tạo class mới, implement `Execute/Undo`. **History, input và UI nút Undo không đổi.**

**Bước 5: tặng kèm Replay.** Vì mọi thao tác đã là command, replay chỉ là: reset level, rồi chạy lại list command theo thứ tự. Bạn có replay gần như miễn phí.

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

#### Ví dụ thực tế 1: Turn-based, chọn trước, thực thi sau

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

Biến thể này truyền receiver lúc `Execute(unit)` (theo cách trình bày trong *Game Programming Patterns*), nên một command dùng được cho nhiều unit.

#### Ví dụ thực tế 3: Replay / Ghost

```csharp
[System.Serializable]
public struct RecordedInput { public int frame; public Vector2 move; public bool jump; }
// Ghi mỗi frame một RecordedInput → lưu JSON → phát lại bằng cách "bơm" input này vào cùng controller.
```

> [!WARNING]
> Replay bằng cách phát lại input chỉ chính xác nếu game **deterministic**: cùng input cho ra cùng kết quả. Vật lý Unity (PhysX) với `Time.deltaTime` thay đổi **không đảm bảo deterministic**. Game cần replay chính xác thường chạy logic ở fixed timestep, dùng random có seed, và tránh phụ thuộc vào thứ tự `Update` giữa các object. Phương án khác là ghi lại **trạng thái** (vị trí mỗi frame) thay vì input.

#### Command có sẵn trong Unity

- **`Undo.RecordObject(obj, "Name")`** trong Editor scripting: hệ thống Undo của chính Unity Editor, dựa trên snapshot.
- **Input System `InputAction`**: tầng gián tiếp giữa phím và hành động. Nó không phải Command theo GoF (không có undo, không phải object để lưu), nhưng giải quyết đúng vấn đề rebind.

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **Undo/Redo** có cấu trúc rõ ràng | **Rất nhiều class nhỏ:** mỗi hành động một class |
| **Replay, queue, macro, gửi qua mạng** trở thành khả thi | Undo **khó** với hành động có hiệu ứng phụ (spawn, random, vật lý, gửi server) |
| **Tách invoker khỏi receiver**: input, AI và UI dùng chung | **Tốn bộ nhớ** nếu lịch sử dài và mỗi command giữ snapshot lớn |
| **Single Responsibility:** mỗi command lo một hành động | **GC alloc** nếu `new` command mỗi frame (nên pool hoặc dùng struct nếu cần) |
| **Open/Closed:** thêm hành động mới không sửa invoker | Overkill khi chỉ cần gọi method |

### 9. Common Mistakes: lỗi thường gặp

**❌ 1. Command "câm": chỉ bọc lại một lời gọi, không thêm giá trị gì**

```csharp
public class JumpCommand : ICommand { public void Execute() => player.Jump(); }
// ...và không có Undo, không lưu, không queue, không replay.
```

Bạn vừa thêm một class mà không được lợi ích gì so với `player.Jump()`. ✅ Chỉ dùng Command khi bạn **thật sự làm gì đó với object command**.

**❌ 2. Undo sai vì lưu trạng thái ở constructor**

```csharp
public MoveCommand(GridUnit u, Vector2Int dir) { _unit = u; _from = u.Cell; }   // ❌
```

Nếu command được tạo trước rồi mới chạy (queue), hoặc bị redo, thì `_from` đã sai. ✅ Lưu trạng thái trong `Execute()`.

**❌ 3. Undo một hành động "kép" phải bấm 2 lần**

Đẩy thùng được làm thành 2 command riêng (move thùng, move player), nên người chơi phải Ctrl+Z hai lần, và nếu undo một nửa thì trạng thái bị hỏng. ✅ Một **hành động của người dùng** = một command. Cần ghép thì dùng **Macro/Composite Command** (mục 11).

**❌ 4. Không xóa stack Redo khi có hành động mới.** Làm A, B, undo B, làm C, rồi redo B: B được thực hiện trên một trạng thái nó không được thiết kế cho. ✅ `_redo.Clear()` trong `Run()`.

**❌ 5. Command giữ tham chiếu tới object đã bị Destroy.** Undo `SpawnEnemyCommand` thì destroy enemy, Redo thì spawn ra enemy *mới*, nhưng các command sau đó trong history vẫn trỏ tới enemy *cũ* đã chết. ✅ Với hành động tạo/xóa object, cân nhắc **ẩn hoặc hiện** thay vì Destroy/Instantiate, hoặc dùng **ID** thay vì tham chiếu trực tiếp.

**❌ 6. Lịch sử vô hạn.** Level editor chạy 2 tiếng, 50.000 command, mỗi command giữ snapshot texture. ✅ Giới hạn độ dài lịch sử (dùng `LinkedList` hoặc ring buffer, bỏ command cũ nhất).

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Command thể hiện nó thế nào |
|---|---|
| **Single Responsibility (S)** | Tách "ai kích hoạt" (invoker), "làm gì" (command) và "ai làm" (receiver) |
| **Open/Closed (O)** | Thêm command mới không sửa invoker hay history |
| **Dependency Inversion (D)** | Invoker phụ thuộc `ICommand`, không phụ thuộc receiver cụ thể |
| **Encapsulation** | Command gói mọi thứ cần cho một yêu cầu: receiver, tham số, dữ liệu undo |
| **Reify** (cụ thể hóa) | Biến một khái niệm trừu tượng (lời gọi method) thành dữ liệu cụ thể |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

**a) Macro / Composite Command.** Một command chứa nhiều command con. `Execute` chạy lần lượt, `Undo` chạy **ngược thứ tự**:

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

**b) Command có receiver truyền lúc Execute** (`Execute(Unit actor)`). Command trở thành *stateless*, nên dùng chung được cho nhiều actor (đây cũng là Flyweight). Hợp với input mapping và AI.

**c) Command dạng dữ liệu thuần (serializable).** Command chỉ chứa dữ liệu (`struct MoveCmd { int unitId; Vector2Int dir; int tick; }`), còn một hệ thống khác thực thi. Đây là nền tảng của **lockstep networking** (RTS): client chỉ gửi command, mọi máy cùng mô phỏng.

**d) Command với `Func`/`Action` cặp.** Nhẹ, dùng nhanh cho tool nhỏ:

```csharp
public class LambdaCommand : ICommand
{
    private readonly System.Func<bool> _do; private readonly System.Action _undo;
    public LambdaCommand(System.Func<bool> doIt, System.Action undo) { _do = doIt; _undo = undo; }
    public bool Execute() => _do(); public void Undo() => _undo();
}
```

**e) Input buffer.** Lưu command vào hàng đợi trong vài frame để "bắt" input sớm (bấm nhảy trước khi chạm đất 0.1 giây vẫn nhảy được). Đây là kỹ thuật làm game "mượt tay" hay gặp trong game hành động.

**f) Command có thể bị từ chối / hủy.** `CanExecute()` để UI disable nút (giống `ICommand.CanExecute` trong WPF/MVVM).

### 12. Related Patterns: phân biệt theo Intent

#### Command vs Strategy

| Tiêu chí | Command | Strategy |
|---|---|---|
| **Intent** | Đóng gói **một yêu cầu** (việc cần làm) | Đóng gói **một thuật toán** (cách làm một việc) |
| **Các implementation** | **Các việc khác nhau**: Move, Attack, Heal | **Các cách khác nhau cho cùng một việc**: Melee/Ranged tấn công |
| **Thường có** | Undo, lịch sử, queue, tham số riêng mỗi lần | Không có lịch sử. Gắn một lần, gọi nhiều lần |
| **Vòng đời** | Mỗi lần thực hiện thường là một object mới | Một object dùng đi dùng lại |
| **Câu hỏi** | "Làm **việc gì**?" | "Làm việc này **bằng cách nào**?" |

#### Command vs Memento

Cả hai đều dùng cho undo. **Command** lưu *hành động* (và biết cách đảo ngược nó). **Memento** lưu *trạng thái* (ảnh chụp). Kết hợp: command dùng memento để undo các hành động khó đảo ngược.

#### Command vs Observer

Event (Observer) báo **"đã xảy ra"**, không ai bắt buộc phải phản ứng. Command là **"hãy làm"**, có một receiver chắc chắn thực hiện.

#### Command vs Chain of Responsibility

Command thường là **thứ được truyền đi** trong chuỗi Chain of Responsibility: request chính là một command, và các handler lần lượt quyết định xử lý nó hay không.

### 13. Pattern Combination: kết hợp với pattern khác

- **Command + Memento:** undo bằng snapshot cho hành động phức tạp.
- **Command + Composite:** Macro command (mục 11a).
- **Command + Object Pool:** pool command object khi tạo hàng nghìn command mỗi giây (replay, input buffer).
- **Command + State:** state hiện tại quyết định command có được phép thực thi không.
- **Command + Factory:** factory tạo command từ dữ liệu (đọc replay file, nhận gói tin mạng).
- **Command + Observer:** `CommandHistory.Changed` để UI cập nhật nút Undo/Redo.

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

**Bài 1: tự triển khai.** Viết một "pixel art editor" mini: lưới 16×16 ô, click để tô màu. Hỗ trợ Ctrl+Z / Ctrl+Y. Không nhìn code mẫu.

<details>
<summary>Xem gợi ý</summary>

- `PaintCellCommand(grid, x, y, newColor)` lưu `oldColor` trong `Execute`.
- Tính năng "kéo chuột tô liên tục": mỗi ô một command thì undo phải bấm 50 lần. Hãy gom cả nét vẽ (từ MouseDown tới MouseUp) thành **một** `MacroCommand`.

</details>

**Bài 2: refactor.** Game chiến thuật theo lượt có code: `if (selected == "attack") unit.Attack(target); else if (selected == "defend") unit.Defend(); else if (selected == "item") unit.UseItem(item);`, chạy ngay lập tức. Hãy refactor để người chơi **chọn hành động cho cả 4 nhân vật trước**, rồi mới thực thi theo thứ tự tốc độ (speed).

<details>
<summary>Xem gợi ý</summary>

Mỗi lựa chọn tạo một `IBattleCommand` có `Actor` (để lấy speed). Lưu vào list, sắp xếp theo `Actor.Speed`, rồi chạy bằng coroutine. Câu hỏi thêm: nếu target bị chết trước khi tới lượt thì command xử lý thế nào?

</details>

**Bài 3: kiểm tra khả năng mở rộng.** Thêm vào puzzle ở mục 5 tính năng **"Restart level nhưng có thể Undo cái Restart"**. Gợi ý: `RestartCommand` cần lưu gì? Snapshot (Memento) có giúp gì không?

**Bài 4: giải bằng pattern khác.** Làm Undo cho puzzle bằng **Memento thuần**: mỗi bước lưu toàn bộ vị trí mọi object. So sánh với cách Command: bộ nhớ, độ phức tạp code, và độ an toàn (cách nào ít bug hơn?).

**Bài 5: tìm trong dự án của bạn.** Dự án của bạn có tính năng nào mà designer hoặc QA từng ước có "Undo" hay "xem lại" không? Có chỗ nào đang `if (Input.GetKeyDown(...))` gắn cứng không, và Input System đã đủ giải quyết chưa?

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Vì lời gọi method chạy xong là mất, nên không undo, replay, xếp hàng hay gửi đi được. Input cũng bị gắn chặt với receiver |
| **What** | Đóng gói một yêu cầu thành object có `Execute()` (và `Undo()`) |
| **How** | Command giữ receiver và tham số. Invoker gọi `Execute` và lưu lịch sử vào stack để Undo/Redo |
| **When** | Cần undo/redo, replay, queue, macro, networking, hoặc tách người kích hoạt khỏi người thực hiện. **Không** dùng chỉ để bọc một lời gọi method |
| **Trade-off** | Được: undo, replay, queue, tách rời. Mất: nhiều class nhỏ, undo khó với hiệu ứng phụ, tốn bộ nhớ cho lịch sử |
