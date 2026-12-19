---
title: State
slug: state
kind: pattern
order: 2
stage: Chặng 1 — Gameplay hằng ngày
category: Behavioral
difficulty: 2
frequency: Rất cao
tagline: Cho phép object thay đổi hành vi khi trạng thái nội tại thay đổi, như thể nó đổi sang một class khác.
unity: AI Enemy (Idle/Patrol/Chase/Attack), Player controller, luồng game (Menu/Playing/Paused)
---

# State Pattern

> **Intent:** Cho phép một object **thay đổi hành vi khi trạng thái nội tại của nó thay đổi**. Nhìn từ bên ngoài, object như thể đã đổi sang một class khác.

<div class="key-box">

**Một câu để nhớ:** *"Mỗi trạng thái là một class. Object ủy thác hành vi cho trạng thái hiện tại, và các trạng thái tự quyết định khi nào chuyển sang trạng thái khác."*

**Ẩn dụ đời thường:** Bấm nút nguồn điện thoại. Đang khóa thì nút mở màn hình, đang mở thì nút khóa màn hình, đang tắt thì nút khởi động máy. Cùng một hành động, hành vi phụ thuộc vào **trạng thái hiện tại**.

</div>

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

Viết điều khiển nhân vật cho game platformer. Ban đầu chỉ có đứng và nhảy:

```csharp
public class PlayerController : MonoBehaviour
{
    private bool _isGrounded;
    private Rigidbody2D _rb;

    void Update()
    {
        if (Input.GetButtonDown("Jump") && _isGrounded)
            _rb.velocity = new Vector2(_rb.velocity.x, 10f);
    }
}
```

Rồi yêu cầu tăng dần: **ngồi** (không được nhảy khi đang ngồi), **double jump**, **lướt** (dash, không điều khiển được trong 0.2 giây), **bám tường**, **bị choáng**. Code biến thành:

```csharp
public class PlayerController : MonoBehaviour
{
    bool _isGrounded, _isCrouching, _isDashing, _isWallSliding, _isStunned, _hasDoubleJumped;
    float _dashTimer, _stunTimer;

    void Update()
    {
        if (_isStunned)
        {
            _stunTimer -= Time.deltaTime;
            if (_stunTimer <= 0) _isStunned = false;
            return;
        }
        if (_isDashing)
        {
            _dashTimer -= Time.deltaTime;
            if (_dashTimer <= 0) _isDashing = false;
            return;
        }
        if (Input.GetButtonDown("Jump"))
        {
            if (_isGrounded && !_isCrouching) { Jump(); _hasDoubleJumped = false; }
            else if (_isWallSliding) { WallJump(); }
            else if (!_isGrounded && !_hasDoubleJumped && !_isCrouching) { Jump(); _hasDoubleJumped = true; }
        }
        if (Input.GetButtonDown("Crouch") && _isGrounded && !_isDashing) _isCrouching = true;
        if (Input.GetButtonUp("Crouch")) _isCrouching = false;
        if (Input.GetButtonDown("Dash") && !_isCrouching && !_isWallSliding) { _isDashing = true; _dashTimer = 0.2f; }
        // ... và còn tiếp
    }
}
```

**Code thông thường gãy ở đâu?**

| Vấn đề | Hậu quả thực tế |
|---|---|
| **Tổ hợp bùng nổ của các cờ `bool`** | 6 bool tạo ra 2⁶ = 64 tổ hợp, nhưng chỉ khoảng 7 tổ hợp là hợp lệ. Còn lại là "trạng thái không thể có" mà code vẫn cho phép xảy ra: vừa `_isDashing` vừa `_isCrouching`? |
| **Bug vì quên reset cờ** | Bị choáng giữa lúc dash thì `_isDashing` không bao giờ về `false`, nhân vật trôi mãi |
| **Logic của một trạng thái nằm rải rác** | Muốn biết "khi đang Dash thì làm gì" phải đọc toàn bộ `Update()` |
| **Mỗi tính năng mới đụng vào mọi điều kiện** | Thêm "Bơi" thì phải thêm `&& !_isSwimming` vào chục chỗ |
| **Không có chỗ cho Enter/Exit** | Bắt đầu Dash phải bật trail và tắt gravity, kết thúc Dash phải làm ngược lại. Đặt code đó ở đâu? |

> [!NOTE]
> Mùi code cần nhận ra: **nhiều cờ `bool` (hoặc một `enum` state) được kiểm tra ở đầu hầu hết các method**, và các điều kiện kiểu `if (a && !b && !c)` ngày càng dài.

### 2. Solution & Intent: ý tưởng giải quyết

1. Liệt kê các **trạng thái loại trừ nhau**: Grounded, Airborne, Crouching, Dashing, WallSliding, Stunned. Tại một thời điểm nhân vật **chỉ ở đúng một** trạng thái.
2. Mỗi trạng thái là **một class** có cùng interface: `Enter()`, `Update()`, `Exit()`, cộng với các phản ứng với sự kiện (input, va chạm).
3. Context (`PlayerController`) giữ **một tham chiếu tới trạng thái hiện tại** và ủy thác mọi thứ cho nó.
4. **Chính trạng thái** quyết định khi nào chuyển: `GroundedState` thấy nút Jump thì yêu cầu chuyển sang `AirborneState`.

```mermaid
stateDiagram-v2
    [*] --> Grounded
    Grounded --> Airborne : Jump / rơi khỏi mép
    Grounded --> Crouching : giữ Crouch
    Crouching --> Grounded : thả Crouch
    Grounded --> Dashing : Dash
    Airborne --> Dashing : Dash (1 lần/không trung)
    Dashing --> Airborne : hết 0.2s
    Airborne --> Grounded : chạm đất
    Airborne --> WallSliding : chạm tường
    WallSliding --> Airborne : Wall jump
    Grounded --> Stunned : bị đánh
    Airborne --> Stunned : bị đánh
    Stunned --> Grounded : hết choáng
```

**Bản chất:** State biến **"cái `if` nằm ở đầu mỗi method"** thành **"object nào đang được gọi"**. Trạng thái không còn là dữ liệu để kiểm tra mà trở thành **đa hình**. Sơ đồ trên chính là thiết kế. Code chỉ dịch nó ra.

### 3. Applicability: khi nào nên và không nên dùng

**✅ Nên dùng khi:**

- Object có **hành vi khác hẳn nhau** tùy trạng thái, và **số trạng thái khá nhiều** (≥ 3–4) hoặc đang tăng.
- Code có **nhiều điều kiện theo trạng thái lặp lại** trong nhiều method (`Update`, `OnJump`, `OnHit`…).
- Có **logic vào/ra trạng thái** (bật/tắt hiệu ứng, animation, collider…).
- Bạn **vẽ được sơ đồ chuyển trạng thái** rõ ràng: AI enemy, nhân vật, cửa, luồng game, kết nối mạng (Disconnected → Connecting → Connected).

**❌ Không nên dùng khi:**

- Chỉ có **2 trạng thái đơn giản** (bật/tắt, mở/đóng) với vài dòng code. Một `bool` là đủ.
- Trạng thái **chỉ ảnh hưởng tới dữ liệu**, không ảnh hưởng tới hành vi (VD: `isPoisoned` chỉ làm trừ máu theo thời gian). Đó là *status effect*, không phải *state machine*.
- Các trạng thái **không loại trừ nhau** (vừa chạy vừa bắn vừa bị độc). Lúc đó cần nhiều state machine song song, hoặc cách tiếp cận khác (xem mục 11).

> [!TIP]
> **"Chỉ có 2 trạng thái thì có cần State pattern không?"** Không. Cửa chỉ có `Open/Closed` thì `bool isOpen` là đủ. Nhưng nếu sau này cửa có `Locked`, `Opening` (đang chạy animation, không nhận input), `Broken`, thì đó là lúc nên chuyển. Một bước trung gian rất tốt là **`enum` + `switch` gọn gàng** (mục 11a). Nó đủ dùng cho rất nhiều trường hợp trước khi cần class cho từng state.

---

## Giai đoạn 2 — How

### 4. Structure: cấu trúc tổng quát

```mermaid
classDiagram
    class Context {
        -IState current
        +ChangeState(IState next)
        +Update()
        +HandleInput(input)
    }
    class IState {
        <<interface>>
        +Enter()
        +Tick()
        +Exit()
    }
    class ConcreteStateA {
        +Enter()
        +Tick()
        +Exit()
    }
    class ConcreteStateB {
        +Enter()
        +Tick()
        +Exit()
    }
    Context o--> IState : current
    IState <|.. ConcreteStateA
    IState <|.. ConcreteStateB
    ConcreteStateA ..> Context : ChangeState(B)
    ConcreteStateB ..> Context : ChangeState(A)
```

| Vai trò | Trách nhiệm | Trong ví dụ |
|---|---|---|
| **Context** | Giữ state hiện tại, ủy thác hành vi, cung cấp `ChangeState()` | `PlayerController` / `StateMachine` |
| **State** (interface) | Khai báo các hành vi phụ thuộc trạng thái và các hook vòng đời | `IState` với `Enter/Tick/Exit` |
| **Concrete State** | Cài đặt hành vi của một trạng thái, **quyết định chuyển sang state khác** | `GroundedState`, `DashingState`… |

**Khác biệt then chốt so với Strategy:** mũi tên `ConcreteState ..> Context : ChangeState()`. **Các state biết về nhau và tự chuyển đổi.**

### 5. Implementation: triển khai trong Unity

#### Phiên bản chuẩn: State machine dùng lại được + state là class C# thuần

```csharp
// ===== Hạ tầng dùng chung =====
public interface IState
{
    void Enter();
    void Tick();          // gọi mỗi Update
    void FixedTick();     // gọi mỗi FixedUpdate (physics)
    void Exit();
}

public class StateMachine
{
    public IState Current { get; private set; }
    public event System.Action<IState, IState> OnStateChanged;   // tiện cho debug/UI/animation

    public void ChangeState(IState next)
    {
        if (next == null || next == Current) return;
        var prev = Current;
        Current?.Exit();          // 1. dọn dẹp state cũ
        Current = next;
        Current.Enter();          // 2. khởi tạo state mới
        OnStateChanged?.Invoke(prev, next);
    }

    public void Tick() => Current?.Tick();
    public void FixedTick() => Current?.FixedTick();
}
```

```csharp
// ===== Context =====
public class PlayerController : MonoBehaviour
{
    [Header("Tuning")]
    public float moveSpeed = 7f, jumpForce = 12f, dashSpeed = 20f, dashTime = 0.2f;

    public Rigidbody2D Rb { get; private set; }
    public Animator Anim { get; private set; }
    public bool IsGrounded => Physics2D.Raycast(transform.position, Vector2.down, 1.05f, groundMask);
    [SerializeField] private LayerMask groundMask;

    private StateMachine _fsm;
    // Tạo sẵn các state một lần → tránh GC alloc mỗi lần chuyển
    public GroundedState Grounded { get; private set; }
    public AirborneState Airborne { get; private set; }
    public DashingState  Dashing  { get; private set; }

    void Awake()
    {
        Rb = GetComponent<Rigidbody2D>();
        Anim = GetComponent<Animator>();
        _fsm = new StateMachine();
        Grounded = new GroundedState(this, _fsm);
        Airborne = new AirborneState(this, _fsm);
        Dashing  = new DashingState(this, _fsm);
        _fsm.OnStateChanged += (from, to) => Debug.Log($"[Player] {from?.GetType().Name} → {to.GetType().Name}");
    }

    void Start() => _fsm.ChangeState(Grounded);
    void Update() => _fsm.Tick();
    void FixedUpdate() => _fsm.FixedTick();

    public float InputX => Input.GetAxisRaw("Horizontal");
}
```

```csharp
// ===== Base state: chứa tham chiếu chung, method mặc định rỗng =====
public abstract class PlayerState : IState
{
    protected readonly PlayerController player;
    protected readonly StateMachine fsm;
    protected PlayerState(PlayerController p, StateMachine m) { player = p; fsm = m; }

    public virtual void Enter() { }
    public virtual void Tick() { }
    public virtual void FixedTick() { }
    public virtual void Exit() { }
}

public class GroundedState : PlayerState
{
    public GroundedState(PlayerController p, StateMachine m) : base(p, m) { }

    public override void Enter() => player.Anim.Play("Run");

    public override void Tick()
    {
        // Mỗi state chỉ lo các chuyển đổi "đi ra" từ chính nó
        if (Input.GetButtonDown("Jump")) { fsm.ChangeState(player.Airborne); player.Rb.velocity = new Vector2(player.Rb.velocity.x, player.jumpForce); return; }
        if (Input.GetButtonDown("Dash")) { fsm.ChangeState(player.Dashing); return; }
        if (!player.IsGrounded) { fsm.ChangeState(player.Airborne); }
    }

    public override void FixedTick()
        => player.Rb.velocity = new Vector2(player.InputX * player.moveSpeed, player.Rb.velocity.y);
}

public class AirborneState : PlayerState
{
    private bool _canDash;
    public AirborneState(PlayerController p, StateMachine m) : base(p, m) { }

    public override void Enter() { player.Anim.Play("Jump"); _canDash = true; }

    public override void Tick()
    {
        if (Input.GetButtonDown("Dash") && _canDash) { _canDash = false; fsm.ChangeState(player.Dashing); return; }
        if (player.IsGrounded && player.Rb.velocity.y <= 0f) fsm.ChangeState(player.Grounded);
    }

    public override void FixedTick()   // điều khiển trên không yếu hơn
        => player.Rb.velocity = new Vector2(player.InputX * player.moveSpeed * 0.8f, player.Rb.velocity.y);
}

public class DashingState : PlayerState
{
    private float _timer;
    private float _savedGravity;
    public DashingState(PlayerController p, StateMachine m) : base(p, m) { }

    public override void Enter()
    {
        _timer = player.dashTime;
        _savedGravity = player.Rb.gravityScale;
        player.Rb.gravityScale = 0f;                       // Enter: thiết lập
        float dir = Mathf.Sign(player.transform.localScale.x);
        player.Rb.velocity = new Vector2(dir * player.dashSpeed, 0f);
        player.Anim.Play("Dash");
    }

    public override void Tick()
    {
        _timer -= Time.deltaTime;
        if (_timer <= 0f) fsm.ChangeState(player.IsGrounded ? player.Grounded : player.Airborne);
    }

    public override void Exit() => player.Rb.gravityScale = _savedGravity;   // Exit: luôn khôi phục
}
```

> [!IMPORTANT]
> **`Exit()` chính là thứ chữa bug "quên reset cờ".** Dù Dash kết thúc vì hết giờ hay vì bị choáng giữa chừng, `ChangeState` luôn gọi `Exit()`, nên gravity luôn được khôi phục. Với cách dùng cờ `bool`, bạn phải tự nhớ reset ở *mọi* nhánh thoát.

> [!NOTE]
> `Rigidbody2D.velocity` được đổi tên thành `linearVelocity` từ Unity 6. Code dùng tên cũ để chạy được trên 2021/2022 LTS.

#### Ví dụ khác: AI Enemy với state là class (cần truyền dữ liệu giữa state)

```csharp
public class ChaseState : EnemyState
{
    public ChaseState(EnemyAI ai) : base(ai) { }

    public override void Enter() { ai.Agent.isStopped = false; ai.Agent.speed = ai.chaseSpeed; }

    public override void Tick()
    {
        if (ai.Target == null) { ai.Fsm.ChangeState(ai.Patrol); return; }

        float dist = Vector3.Distance(ai.transform.position, ai.Target.position);
        if (dist > ai.loseSightRange) { ai.Fsm.ChangeState(ai.Patrol); return; }
        if (dist <= ai.attackRange)   { ai.Fsm.ChangeState(ai.Attack); return; }

        ai.Agent.SetDestination(ai.Target.position);
    }
}
```

### 6. Refactoring: từ cờ `bool` sang State pattern

**Bước 0: liệt kê và vẽ.** Trước khi viết code, vẽ sơ đồ trạng thái lên giấy hoặc bảng trắng (như sơ đồ ở mục 2). Bạn sẽ thấy ngay: 6 cờ bool thực ra chỉ biểu diễn **6 trạng thái loại trừ nhau**. Phần lớn bug cũ nằm ở các tổ hợp "không thể có".

**Bước 1: thay các cờ bool bằng một `enum`.** Đây là bước an toàn, chưa cần class:

<div class="ba">
<div class="before">
<div class="ba-title">Before: 6 cờ</div>

```csharp
bool _isGrounded, _isCrouching,
     _isDashing, _isWallSliding,
     _isStunned, _hasDoubleJumped;
// 64 tổ hợp, chỉ ~7 hợp lệ
```

</div>
<div class="after">
<div class="ba-title">After: 1 enum</div>

```csharp
enum PState { Grounded, Crouching,
  Airborne, Dashing, WallSliding, Stunned }
PState _state;
// đúng 6 giá trị, không còn
// tổ hợp "không thể có"
```

</div>
</div>

Chỉ riêng bước này đã loại bỏ được cả một nhóm bug. Nhiều khi **dừng ở đây với `switch` là đủ** (xem mục 11a).

**Bước 2: gom logic theo state.** Viết lại `Update()` thành `switch (_state)`, mỗi `case` gọi một method riêng: `UpdateGrounded()`, `UpdateDashing()`… Thêm một method `ChangeState(PState next)` duy nhất để mọi thay đổi trạng thái đi qua đó. Đây là nơi đặt code Enter/Exit.

**Bước 3: nhận ra dấu hiệu cần tách class.** Khi `ChangeState` bắt đầu có `switch (old) { case Dashing: restore gravity; ... }` và `switch (next) {...}`, rồi các method `OnHit`, `OnCollisionEnter` cũng có `switch (_state)`, nghĩa là logic của *một* state đang bị rải ra 4–5 cái `switch` khác nhau. Lúc này tách class mới đem lại lợi ích thật sự.

**Bước 4: mỗi `case` thành một class `IState`.** Chuyển code của `UpdateDashing()` vào `DashingState.Tick()`, phần "bắt đầu dash" vào `Enter()`, phần "khôi phục" vào `Exit()`. Các biến chỉ state đó dùng (`_dashTimer`) chuyển vào class đó luôn.

> **Vì sao cần interface `IState`?** Để `StateMachine` gọi `Tick()`, `Enter()`, `Exit()` trên *bất kỳ* state nào mà không cần `switch`. Không có interface thì sẽ quay về `switch`.

> **Vì sao tách mỗi state ra class riêng?** Vì tất cả những gì liên quan tới "Dash" (dữ liệu, cách cập nhật, cách vào, cách ra, điều kiện thoát) giờ nằm **trong một file**. Muốn sửa Dash thì mở `DashingState.cs`, không phải đọc 300 dòng `Update()`.

**Bước 5: kiểm tra mở rộng.** Thêm "Bơi": tạo `SwimmingState`, thêm một dòng chuyển đổi trong `AirborneState` và `GroundedState` (khi chạm nước). **Không phải thêm `&& !_isSwimming` vào chục chỗ.**

<div class="ba">
<div class="before">
<div class="ba-title">❌ Before: thêm trạng thái Bơi</div>

- Thêm cờ `_isSwimming`
- Thêm `&& !_isSwimming` vào mọi điều kiện Jump, Dash, Crouch
- Nhớ reset `_isSwimming` khi bị choáng, khi chết, khi respawn…
- Logic bơi lẫn vào `Update()` chung

</div>
<div class="after">
<div class="ba-title">✅ After: thêm trạng thái Bơi</div>

- Tạo `SwimmingState.cs` (Enter: giảm gravity, Exit: khôi phục)
- Thêm chuyển đổi "chạm nước → Swimming" ở state liên quan
- Các state khác không bị ảnh hưởng
- Đọc một file là hiểu toàn bộ hành vi bơi

</div>
</div>

### 7. Examples: ví dụ minh họa

#### Ví dụ cơ bản: cửa có khóa

```csharp
public interface IDoorState { void Interact(Door door, bool hasKey); }

public class ClosedState : IDoorState
{
    public void Interact(Door d, bool hasKey) { d.PlayOpenAnim(); d.SetState(Door.Opened); }
}
public class OpenedState : IDoorState
{
    public void Interact(Door d, bool hasKey) { d.PlayCloseAnim(); d.SetState(Door.Closed); }
}
public class LockedState : IDoorState
{
    public void Interact(Door d, bool hasKey)
    {
        if (hasKey) { d.PlayUnlockSfx(); d.SetState(Door.Closed); }
        else d.ShowMessage("Cửa bị khóa. Cần chìa khóa.");
    }
}

public class Door : MonoBehaviour
{
    // State không có dữ liệu riêng → dùng chung static instance (Flyweight)
    public static readonly IDoorState Closed = new ClosedState(), Opened = new OpenedState(), Locked = new LockedState();
    private IDoorState _state = Locked;
    public void SetState(IDoorState s) => _state = s;
    public void Interact(bool hasKey) => _state.Interact(this, hasKey);   // không có if-else nào ở đây
    // PlayOpenAnim, PlayCloseAnim, ... bỏ qua
    public void PlayOpenAnim() { } public void PlayCloseAnim() { } public void PlayUnlockSfx() { } public void ShowMessage(string m) => Debug.Log(m);
}
```

#### Ví dụ thực tế 1: luồng game (Game Flow)

```mermaid
stateDiagram-v2
    [*] --> Boot
    Boot --> MainMenu : load xong
    MainMenu --> Loading : bấm Play
    Loading --> Playing : scene sẵn sàng
    Playing --> Paused : ESC
    Paused --> Playing : ESC
    Playing --> GameOver : hết mạng
    GameOver --> Loading : Retry
    GameOver --> MainMenu : Quit
```

Mỗi state Enter/Exit sẽ bật/tắt UI tương ứng, đặt `Time.timeScale`, mở/đóng input map. Ví dụ `PausedState.Enter()` đặt `Time.timeScale = 0` và hiện menu pause, còn `Exit()` khôi phục lại. Thay vì một `GameManager` có `if (isPaused && !isGameOver && !isLoading)` khắp nơi.

#### Ví dụ thực tế 2: Animator của Unity cũng là một State machine

Animator Controller là một FSM dạng visual: mỗi node là một state, các mũi tên là transition kèm điều kiện. `StateMachineBehaviour` cho bạn các hook `OnStateEnter`, `OnStateUpdate`, `OnStateExit`, tương ứng đúng `Enter/Tick/Exit` của pattern.

> [!WARNING]
> Nhiều team dùng Animator làm **gameplay state machine** (logic AI trong `StateMachineBehaviour`). Cách này chạy được với game nhỏ, nhưng sẽ gặp vấn đề: logic gameplay bị trói vào animation (transition có blend time, có thể bị bỏ qua khi trùng frame), khó test, khó debug, và một `StateMachineBehaviour` asset có thể dùng chung giữa nhiều instance. Kinh nghiệm của mình: **để Animator lo hình ảnh, để FSM bằng code lo logic**, và FSM code ra lệnh cho Animator.

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **Loại bỏ các tổ hợp trạng thái không hợp lệ:** chỉ có một state tại một thời điểm | **Nhiều class:** 8 state = 8 file + hạ tầng |
| **Logic của mỗi state nằm một chỗ** (SRP), dễ đọc và dễ sửa | **Các chuyển đổi bị phân tán:** muốn xem toàn bộ sơ đồ phải mở từng state (cách khắc phục: mục 11c) |
| **Enter/Exit rõ ràng**, không còn bug quên reset | State **cần truy cập dữ liệu của context**, dễ bị "lộ hết" thuộc tính ra public |
| **Thêm state mới ít đụng code cũ** (Open/Closed, ở mức tương đối) | **Các state phụ thuộc lẫn nhau** (biết nhau để chuyển), nên không hoàn toàn độc lập như Strategy |
| Dễ debug: log/hiển thị state hiện tại là biết ngay nhân vật đang làm gì | **Overkill** cho 2–3 trạng thái đơn giản |

### 9. Common Mistakes: lỗi thường gặp

**❌ 1. Tạo state mới bằng `new` mỗi lần chuyển**

```csharp
fsm.ChangeState(new ChaseState(this));   // ❌ mỗi lần chuyển là một lần GC alloc
```

Với AI chuyển state liên tục trên 100 enemy, GC sẽ gây giật. ✅ Tạo sẵn các state trong `Awake` và dùng lại (như ví dụ ở mục 5). Ngoại lệ: state cần dữ liệu khởi tạo khác nhau mỗi lần, khi đó chấp nhận `new` hoặc thêm method `Setup(...)`.

**❌ 2. Đổi state ngay giữa lúc đang `Tick()` rồi chạy tiếp code phía dưới**

```csharp
public override void Tick()
{
    if (dist < attackRange) fsm.ChangeState(ai.Attack);   // Exit() của state này đã chạy...
    ai.Agent.SetDestination(target.position);              // ❌ ...nhưng dòng này vẫn chạy!
}
```

✅ Luôn `return` ngay sau `ChangeState`, hoặc thiết kế FSM theo kiểu *"yêu cầu chuyển"*: lưu `pendingState`, rồi chuyển ở cuối frame.

**❌ 3. Logic chuyển đổi nằm hết trong context**

Context có `switch (currentState) { case Idle: if (...) ChangeState(...) }`. Bạn đã tách hành vi ra class, nhưng *quyết định chuyển* vẫn là một `switch` khổng lồ. Đây không hẳn là sai (xem mục 11c), nhưng hãy chọn một trong hai cách một cách có chủ đích, đừng trộn lẫn.

**❌ 4. Dùng State cho những thứ không loại trừ nhau**

Tạo `RunningAndShootingState`, `RunningAndPoisonedState`, `IdleAndShootingState`… là bùng nổ tổ hợp, chỉ chuyển từ bool sang class. ✅ Tách thành **nhiều FSM song song** (một cho di chuyển, một cho vũ khí), còn status effect (độc, cháy) dùng list effect riêng.

**❌ 5. State giữ tham chiếu tới thứ đã bị Destroy**

`ChaseState` giữ `Target`, target bị `Destroy`, và `Tick()` ném `MissingReferenceException`. ✅ Kiểm tra `if (target == null)` (với `UnityEngine.Object`, toán tử `==` đã được Unity override để nhận biết object đã bị destroy. Đừng dùng `?.` hay `is null` với chúng) và chuyển về state an toàn.

**❌ 6. Quên rằng `Enter()` của state mới có thể lại gọi `ChangeState`**

`Enter()` của A chuyển sang B, `Enter()` của B lại chuyển về A, tạo vòng lặp vô hạn hoặc stack overflow. ✅ Tránh chuyển state trong `Enter()`. Nếu buộc phải làm, thêm cơ chế "pending".

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | State thể hiện nó thế nào |
|---|---|
| **Single Responsibility (S)** | Mỗi class lo hành vi của đúng một trạng thái |
| **Open/Closed (O)** | Thêm state mới mà ít khi phải sửa state cũ (chỉ thêm transition ở vài chỗ) |
| **Polymorphism thay cho điều kiện** (*Replace Conditional with Polymorphism*, một kỹ thuật refactoring của Martin Fowler) | `if (state == X)` được thay bằng lời gọi đa hình `current.Tick()` |
| **Encapsulate what varies** | Hành vi thay đổi theo trạng thái được đóng gói vào state |
| **Make illegal states unrepresentable** | Một tham chiếu `current` thay cho 6 cờ: không thể "vừa dash vừa ngồi" |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

**a) Enum + switch (FSM "nhẹ").** Với 3–5 state, ít logic mỗi state, đây thường là **lựa chọn tốt nhất**: dễ đọc, nhìn một chỗ là thấy hết.

```csharp
enum EnemyState { Idle, Chase, Attack }
EnemyState _state;

void Update()
{
    switch (_state)
    {
        case EnemyState.Idle:   if (SeePlayer()) ChangeState(EnemyState.Chase); break;
        case EnemyState.Chase:  agent.SetDestination(player.position);
                                if (InRange()) ChangeState(EnemyState.Attack); break;
        case EnemyState.Attack: /* ... */ break;
    }
}
void ChangeState(EnemyState s) { OnExit(_state); _state = s; OnEnter(s); }
```

**b) Hierarchical State Machine (HFSM).** State có state con. `Grounded` là state cha chứa `Idle`, `Run`, `Crouch`. Logic chung của Grounded (nhảy được, rơi khỏi mép thì chuyển sang Airborne) viết **một lần ở state cha** thay vì lặp lại trong 3 state con. Đây là bước tiến hóa tự nhiên khi FSM phẳng có quá nhiều transition lặp lại.

**c) Transition table (chuyển đổi tập trung).** Thay vì state tự gọi `ChangeState`, khai báo các transition ở một chỗ:

```csharp
fsm.AddTransition(idle,  chase,  () => ai.SeesPlayer);
fsm.AddTransition(chase, attack, () => ai.InAttackRange);
fsm.AddTransition(chase, idle,   () => !ai.SeesPlayer);
fsm.AddAnyTransition(dead,       () => ai.Hp <= 0);     // từ bất kỳ state nào
```

State chỉ lo hành vi, còn sơ đồ chuyển đổi đọc được ngay trong một file. Các state cũng **không cần biết nhau**, nên dễ tái sử dụng hơn. Đây là kiểu mình hay dùng cho AI.

**d) Pushdown Automaton (stack of states).** Thay vì *thay* state, ta *push* state mới lên stack và *pop* để quay về state trước. Rất hợp với: menu lồng nhau (Pause → Settings → Audio → Back → Back), hoặc enemy bị choáng xong thì quay lại *đúng* việc đang làm.

**e) State là ScriptableObject / MonoBehaviour.** State là `MonoBehaviour` (bật/tắt component) thì dễ thấy trong Inspector, nhưng nặng hơn và dễ rối thứ tự `OnEnable`. State là SO thì designer kéo thả được, nhưng nhớ lưu ý **SO dùng chung**: state không được giữ dữ liệu riêng từng instance.

**f) Concurrent state machines.** Nhiều FSM chạy song song cho các trục độc lập: `LocomotionFSM` (Ground/Air/Swim) và `CombatFSM` (Unarmed/Aiming/Reloading).

**g) Behaviour Tree / GOAP / Utility AI.** Khi AI có quá nhiều state và transition (khoảng trên 15 state), FSM bắt đầu thành "mì spaghetti". Đây là lúc cân nhắc Behaviour Tree (Unity Behavior package, NodeCanvas, Behavior Designer), Utility AI, hoặc GOAP. Chúng không phải GoF pattern, nhưng là hướng đi tiếp theo trong game AI.

### 12. Related Patterns: phân biệt theo Intent

#### State vs Strategy (so sánh chi tiết)

| Tiêu chí | State | Strategy |
|---|---|---|
| **Intent** | Hành vi thay đổi **theo trạng thái nội tại** | Chọn **thuật toán** để làm một việc |
| **Ai quyết định đổi** | Bản thân các state / context (**tự động**, theo luật) | Client bên ngoài (**chủ động** cấu hình) |
| **Các implementation biết nhau?** | Có (để chuyển đổi), hoặc thông qua bảng transition | Không, hoàn toàn độc lập |
| **Vòng đời** | Có Enter/Exit, chuyển đổi liên tục | Thường gán một lần, ít đổi |
| **Interface thường có** | Nhiều method (mỗi sự kiện một method) | Thường 1–2 method |
| **Câu hỏi** | "Nó **đang là gì**?" | "Nó làm việc này **bằng cách nào**?" |

Ví dụ phân biệt trong cùng một Enemy: **State** là `Patrol → Chase → Attack`. Trong `AttackState`, cách tấn công là **Strategy** (Melee/Ranged). Hai pattern cùng tồn tại và bổ sung cho nhau.

#### State vs Command

Command đóng gói **một hành động** (nhảy, bắn) thành object. State đóng gói **một chế độ hành xử** kéo dài theo thời gian. Kết hợp: State quyết định command nào **hợp lệ** (đang Stunned thì bỏ qua `JumpCommand`).

#### State vs Memento

Memento **chụp lại** dữ liệu trạng thái để khôi phục (save/undo). State pattern **thay đổi hành vi** theo trạng thái. Chữ "state" giống nhau nhưng mục đích hoàn toàn khác.

#### State vs Observer

FSM thường **phát sự kiện** `OnStateChanged` (Observer) để UI, âm thanh, animation phản ứng, thay vì để state gọi trực tiếp vào UI.

### 13. Pattern Combination: kết hợp với pattern khác

- **State + Strategy:** State quyết định *khi nào*, Strategy quyết định *làm thế nào*.
- **State + Flyweight:** state không có dữ liệu riêng (như `Door.Closed`) dùng chung một instance static cho mọi cửa.
- **State + Observer:** `StateMachine.OnStateChanged` cho UI, analytics, animation.
- **State + Command:** input được chuyển thành command, state hiện tại quyết định thực thi hay bỏ qua command đó.
- **State + Singleton/Service:** `GameFlowStateMachine` toàn cục quản lý luồng game (cẩn thận với Singleton, xem bài 06).
- **State + Memento:** lưu state hiện tại cùng dữ liệu của nó để save game hoặc replay.

```mermaid
flowchart LR
    IN[Input] -->|tạo| CMD[JumpCommand]
    CMD --> FSM{{Current State}}
    FSM -->|Grounded: thực thi| J[Jump]
    FSM -->|Stunned: bỏ qua| X[ ]
    FSM -- OnStateChanged --> OBS[UI / Animator / SFX]
```

---

## Bài tập thực hành

**Bài 1: tự triển khai.** Làm AI cho một con "Slime" với 4 state: `Idle` (đứng 2 giây) → `Wander` (đi ngẫu nhiên 3 giây) → lặp lại; nếu thấy player trong 5m thì `Chase`; tới gần 1m thì `Attack` (nhảy vào người, cooldown 1 giây). Không nhìn code mẫu.

<details>
<summary>Xem gợi ý</summary>

- Viết `StateMachine` dùng chung trước, rồi `SlimeAI` (context) giữ các state tạo sẵn.
- Timer (2 giây, 3 giây) là biến *của state*, reset trong `Enter()`.
- Thử viết cả 2 cách: (1) state tự gọi `ChangeState`, (2) transition table ở mục 11c. Cách nào dễ đọc sơ đồ hơn?

</details>

**Bài 2: refactor.** Refactor đoạn code sau bằng State pattern (hoặc bằng enum + switch nếu bạn thấy đủ, và giải thích vì sao):

```csharp
public class Turret : MonoBehaviour
{
    bool isActive, isOverheated, isReloading;
    float heat, reloadTimer;
    void Update()
    {
        if (!isActive) return;
        if (isOverheated) { heat -= Time.deltaTime * 20; if (heat <= 0) isOverheated = false; return; }
        if (isReloading) { reloadTimer -= Time.deltaTime; if (reloadTimer <= 0) isReloading = false; return; }
        if (HasTarget()) { Fire(); heat += 10; if (heat >= 100) isOverheated = true; if (Ammo == 0) { isReloading = true; reloadTimer = 2; } }
    }
}
```

<details>
<summary>Xem gợi ý</summary>

State: `Inactive`, `Idle` (không có target), `Firing`, `Overheated`, `Reloading`. Câu hỏi: nếu đang Reloading mà quá nhiệt thì sao? Code gốc có xử lý trường hợp này không? Vẽ sơ đồ trước sẽ giúp bạn phát hiện các "lỗ hổng" như vậy.

</details>

**Bài 3: kiểm tra khả năng mở rộng.** Thêm vào Slime ở bài 1 state `Stunned` (bị đánh thì choáng 1 giây, có thể xảy ra **từ bất kỳ state nào**), và sau khi hết choáng thì **quay lại state trước đó**. Bạn sẽ cần thay đổi gì? Gợi ý: "any transition" và pushdown automaton (mục 11c, 11d).

**Bài 4: giải bằng pattern khác.** Làm Slime bằng **Animator Controller + `StateMachineBehaviour`**. So sánh với bản code: debug dễ hơn hay khó hơn? Có chuyện gì xảy ra nếu 2 transition thỏa mãn cùng frame? Muốn unit test thì thế nào?

**Bài 5: tìm trong dự án của bạn.** Tìm các class có từ 3 cờ `bool` trạng thái trở lên (`isX`, `canY`, `hasZ`). Thử vẽ sơ đồ trạng thái cho chúng. Bao nhiêu tổ hợp cờ là "không thể có" nhưng code vẫn cho phép?

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Vì các cờ `bool` và điều kiện theo trạng thái rải khắp nơi tạo ra tổ hợp không hợp lệ, bug quên reset, và logic phân tán |
| **What** | Mỗi trạng thái là một object. Context ủy thác hành vi cho state hiện tại, và state tự quyết định chuyển đổi |
| **How** | Interface `IState` (Enter/Tick/Exit) + `StateMachine.ChangeState()` gọi Exit của state cũ rồi Enter của state mới |
| **When** | Hành vi khác nhau rõ rệt theo ≥ 3–4 trạng thái loại trừ nhau, có logic vào/ra. **Không** dùng cho 2 trạng thái đơn giản hoặc các trạng thái không loại trừ nhau |
| **Trade-off** | Được: không còn trạng thái không hợp lệ, logic gọn theo state, Enter/Exit an toàn. Mất: nhiều class, transition phân tán, state phụ thuộc nhau và phụ thuộc context |
