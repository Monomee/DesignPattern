---
title: State
slug: state
kind: pattern
order: 2
stage: Chặng 1 — Gameplay hằng ngày
category: Behavioral
difficulty: 2
frequency: Rất cao
hook: Mỗi trạng thái là một class
tagline: Cho phép object thay đổi hành vi khi trạng thái nội tại thay đổi, như thể nó đổi sang một class khác.
unity: AI Enemy (Idle/Patrol/Chase/Attack), Player controller, luồng game (Menu/Playing/Paused)
---

# State Pattern

<div class="key-box">

**Mỗi trạng thái là một class.** Object ủy thác hành vi cho trạng thái hiện tại; trạng thái tự quyết định khi nào chuyển.

**Ví dụ đời thường:** cùng một nút nguồn điện thoại, đang khóa thì mở màn hình, đang mở thì khóa, đang tắt thì khởi động.

</div>

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

Nhân vật platformer, ban đầu chỉ có đứng và nhảy:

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

Thêm **ngồi** (cấm nhảy), **double jump**, **dash** (0.2 giây không điều khiển được), **bám tường**, **choáng**:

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

**Gãy ở đâu?**

| Vấn đề | Hậu quả |
|---|---|
| **Bùng nổ tổ hợp** | 6 `bool` = 64 tổ hợp, chỉ khoảng 7 hợp lệ |
| **Quên reset cờ** | Choáng giữa lúc dash: `_isDashing` vẫn `true`, hết choáng lại dash tiếp |
| **Logic rải rác** | Muốn biết Dash làm gì phải đọc cả `Update()` |
| **Tính năng mới đụng mọi điều kiện** | Thêm Bơi là thêm `&& !_isSwimming` vào chục chỗ |
| **Không có chỗ cho Enter/Exit** | Bật trail, tắt gravity khi dash rồi trả lại: đặt ở đâu? |

> [!NOTE]
> Mùi code: nhiều cờ `bool` (hoặc một `enum`) bị kiểm tra ở đầu hầu hết method.

### 2. Solution & Intent: ý tưởng giải quyết

1. Liệt kê các trạng thái **loại trừ nhau**. Mỗi lúc chỉ ở đúng một.
2. Mỗi trạng thái là **một class**, chung interface `Enter()`, `Tick()`, `Exit()`.
3. Context giữ **một tham chiếu** tới state hiện tại và ủy thác cho nó.
4. **State** tự quyết định khi nào chuyển.

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Grounded
    Grounded --> Airborne : Jump / rơi khỏi mép
    Grounded --> Crouching : giữ Crouch
    Crouching --> Grounded : thả Crouch
    Grounded --> Dashing : Dash
    Airborne --> Dashing : Dash (1 lần/không trung)
    Dashing --> Airborne : hết giờ, trên không
    Dashing --> Grounded : hết giờ, chạm đất
    Airborne --> Grounded : chạm đất
    Airborne --> WallSliding : chạm tường
    WallSliding --> Airborne : Wall jump
    WallSliding --> Grounded : chạm đất
    Stunned --> Grounded : hết choáng
    Stunned --> Airborne : hết choáng, trên không
    note right of Stunned : Bị đánh ở state nào cũng vào đây
```

**Bản chất:** câu `if` ở đầu mỗi method trở thành "object nào đang được gọi". Trạng thái không còn là dữ liệu để kiểm tra mà là **đa hình**. Sơ đồ chính là thiết kế, code chỉ dịch nó ra.

### 3. Applicability: khi nào nên và không nên dùng

<div class="cols">
<div>

**✅ Nên dùng**

- Từ 3–4 trạng thái, hành vi khác hẳn nhau
- Điều kiện theo trạng thái lặp lại ở nhiều method
- Có logic vào/ra: hiệu ứng, animation, collider
- Vẽ được sơ đồ: AI, nhân vật, luồng game, kết nối mạng

</div>
<div>

**❌ Không nên**

- Chỉ 2 trạng thái đơn giản: một `bool` là đủ
- Chỉ ảnh hưởng dữ liệu (bị độc trừ máu): đó là *status effect*
- Không loại trừ nhau (vừa chạy vừa bắn): dùng nhiều FSM song song, xem mục 11

</div>
</div>

> [!TIP]
> Cửa chỉ có `Open/Closed` thì dùng `bool`. Thêm `Locked`, `Opening`, `Broken` thì mới nên chuyển. Bước trung gian tốt là **`enum` + `switch`** (mục 11a).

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
| **Context** | Giữ state hiện tại, ủy thác, có `ChangeState()` | `PlayerController` + `StateMachine` |
| **State** | Interface: hành vi và vòng đời | `IState` |
| **Concrete State** | Hành vi của một trạng thái, **tự chuyển state** | `GroundedState`, `DashingState` |

**Khác Strategy ở mũi tên `ChangeState()`:** các state biết nhau và tự chuyển.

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
    public bool CanAirDash { get; set; } = true;   // 1 lần mỗi lần rời đất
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

    public override void Enter() { player.Anim.Play("Run"); player.CanAirDash = true; }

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
    public AirborneState(PlayerController p, StateMachine m) : base(p, m) { }

    public override void Enter() => player.Anim.Play("Jump");

    public override void Tick()
    {
        if (Input.GetButtonDown("Dash") && player.CanAirDash) { player.CanAirDash = false; fsm.ChangeState(player.Dashing); return; }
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
> **`Exit()` chữa bug quên reset.** Dash kết thúc vì hết giờ hay vì bị choáng, `ChangeState` luôn gọi `Exit()`, nên gravity luôn được trả lại.

> [!NOTE]
> Ví dụ rút gọn còn 3 state. Từ Unity 6, `Rigidbody2D.velocity` đổi tên thành `linearVelocity`; tên cũ ở đây dành cho 2021/2022 LTS.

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

**Bước 0: vẽ sơ đồ.** 6 cờ thực ra chỉ là 6 trạng thái loại trừ nhau. Phần lớn bug nằm ở các tổ hợp "không thể có".

**Bước 1: đổi các cờ thành một `enum`.** An toàn, chưa cần class:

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

Nhiều khi **dừng ở đây với `switch` là đủ**. `_hasDoubleJumped` không phải trạng thái riêng, nó là dữ liệu của Airborne.

**Bước 2: gom logic theo state.** `Update()` thành một `switch`, mỗi `case` gọi một method. Mọi thay đổi đi qua `ChangeState(next)` duy nhất, nơi đặt code Enter/Exit.

**Bước 3: nhận ra lúc cần tách class.** Khi `ChangeState`, `OnHit`, `OnCollisionEnter` đều có `switch (_state)`, logic của một state đã bị rải ra 4–5 chỗ.

**Bước 4: mỗi `case` thành một class.** `UpdateDashing()` vào `Tick()`, bắt đầu dash vào `Enter()`, khôi phục vào `Exit()`, `_dashTimer` đi theo.

<details>
<summary>Vì sao cần interface và class riêng?</summary>

- **Interface `IState`:** để `StateMachine` gọi bất kỳ state nào mà không cần `switch`.
- **Class riêng:** mọi thứ về Dash nằm trong một file. Muốn sửa thì mở `DashingState.cs`, không phải đọc 300 dòng `Update()`.

</details>

**Bước 5: thử mở rộng bằng trạng thái Bơi.**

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

Enter/Exit của mỗi state bật/tắt UI, `Time.timeScale` và input map. Ví dụ `PausedState.Enter()` đặt `timeScale = 0` và hiện menu, `Exit()` trả lại. Không còn `if (isPaused && !isGameOver && !isLoading)` khắp nơi.

#### Ví dụ thực tế 2: Animator của Unity cũng là một State machine

Node là state, mũi tên là transition. `StateMachineBehaviour` có `OnStateEnter/Update/Exit`, tương ứng `Enter/Tick/Exit`.

> [!WARNING]
> **Animator lo hình ảnh, FSM bằng code lo logic** và ra lệnh cho Animator. Đặt logic gameplay trong `StateMachineBehaviour` thì bị trói vào animation (blend time, transition bị bỏ qua), khó test, khó debug, và asset có thể bị dùng chung giữa nhiều instance.

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| Không còn tổ hợp trạng thái sai | Nhiều class: 8 state là 8 file + hạ tầng |
| Logic mỗi state nằm một chỗ (SRP) | Chuyển tiếp phân tán, khó thấy toàn cảnh (khắc phục: mục 11c) |
| Enter/Exit rõ ràng, không quên reset | State cần dữ liệu của context, dễ phải mở `public` |
| Thêm state ít đụng code cũ (OCP, tương đối) | Các state biết nhau, không độc lập như Strategy |
| Dễ debug: log state hiện tại là đủ | Thừa với 2–3 trạng thái đơn giản |

### 9. Common Mistakes: lỗi thường gặp

<details>
<summary>1. <code>new</code> state mỗi lần chuyển</summary>

```csharp
fsm.ChangeState(new ChaseState(this));   // ❌ mỗi lần chuyển là một lần GC alloc
```

100 enemy chuyển state liên tục thì GC gây giật. ✅ Tạo sẵn trong `Awake` và dùng lại. Ngoại lệ: state cần dữ liệu khởi tạo khác nhau, khi đó chấp nhận `new` hoặc thêm `Setup(...)`.

</details>

<details>
<summary>2. Quên <code>return</code> sau <code>ChangeState</code></summary>

```csharp
public override void Tick()
{
    if (dist < attackRange) fsm.ChangeState(ai.Attack);   // Exit() của state này đã chạy...
    ai.Agent.SetDestination(target.position);              // ❌ ...nhưng dòng này vẫn chạy!
}
```

✅ `return` ngay, hoặc lưu `pendingState` rồi chuyển ở cuối frame.

</details>

<details>
<summary>3. Trộn hai cách quyết định chuyển state</summary>

Hành vi đã tách ra class nhưng context vẫn có `switch` khổng lồ để chuyển. Chuyển tiếp tập trung không sai (mục 11c), nhưng ✅ chọn **một** cách có chủ đích.

</details>

<details>
<summary>4. Dùng State cho thứ không loại trừ nhau</summary>

`RunningAndShootingState`, `RunningAndPoisonedState`… lại là bùng nổ tổ hợp. ✅ Tách thành nhiều FSM song song (di chuyển, vũ khí); độc, cháy dùng list effect riêng.

</details>

<details>
<summary>5. Giữ tham chiếu tới object đã Destroy</summary>

`Target` bị `Destroy`, `Tick()` ném `MissingReferenceException`. ✅ Kiểm tra `if (target == null)` rồi về state an toàn. Đừng dùng `?.` hay `is null`: chúng bỏ qua toán tử `==` mà Unity đã override.

</details>

<details>
<summary>6. Gọi <code>ChangeState</code> trong <code>Enter()</code></summary>

A vào B, B vào lại A: đệ quy đến stack overflow. ✅ Tránh chuyển trong `Enter()`, hoặc dùng cơ chế pending.

</details>

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Thể hiện ở State |
|---|---|
| **Single Responsibility** | Một class lo đúng một trạng thái |
| **Open/Closed** | Thêm state ít phải sửa state cũ, chỉ thêm transition |
| **Replace Conditional with Polymorphism** (Fowler) | `if (state == X)` thành `current.Tick()` |
| **Encapsulate what varies** | Phần thay đổi theo trạng thái nằm trong state |
| **Make illegal states unrepresentable** | Một tham chiếu `current` thay 6 cờ: không thể vừa dash vừa ngồi |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

<details>
<summary>a) Enum + switch: FSM nhẹ</summary>

Với 3–5 state ít logic, đây thường là **lựa chọn tốt nhất**.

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

</details>

<details>
<summary>b) Hierarchical FSM: state có state con</summary>

`Grounded` chứa `Idle`, `Run`, `Crouch`. Logic chung (nhảy, rơi khỏi mép) viết **một lần ở state cha**. Dùng khi FSM phẳng lặp lại quá nhiều transition.

</details>

<details>
<summary>c) Transition table: chuyển tiếp tập trung</summary>

```csharp
fsm.AddTransition(idle,  chase,  () => ai.SeesPlayer);
fsm.AddTransition(chase, attack, () => ai.InAttackRange);
fsm.AddTransition(chase, idle,   () => !ai.SeesPlayer);
fsm.AddAnyTransition(dead,       () => ai.Hp <= 0);     // từ bất kỳ state nào
```

State chỉ lo hành vi và **không cần biết nhau**; cả sơ đồ đọc được trong một file. Rất hợp cho AI.

</details>

<details>
<summary>d) Pushdown automaton: stack các state</summary>

*Push* state mới, *pop* để quay về state trước. Hợp với menu lồng nhau, hoặc enemy hết choáng thì làm tiếp đúng việc đang dở.

</details>

<details>
<summary>e) State là MonoBehaviour hoặc ScriptableObject</summary>

- **MonoBehaviour:** dễ thấy trong Inspector, nhưng nặng hơn và dễ rối thứ tự `OnEnable`.
- **ScriptableObject:** designer kéo thả được, nhưng asset **dùng chung** nên không được giữ dữ liệu riêng từng instance.

</details>

<details>
<summary>f) Nhiều FSM song song</summary>

Mỗi trục độc lập một FSM: `LocomotionFSM` (Ground/Air/Swim) và `CombatFSM` (Unarmed/Aiming/Reloading).

</details>

<details>
<summary>g) Behaviour Tree, GOAP, Utility AI</summary>

Trên khoảng 15 state, FSM dễ thành mì spaghetti. Hướng tiếp theo: Behaviour Tree (Unity Behavior, NodeCanvas, Behavior Designer), Utility AI hoặc GOAP. Chúng không phải GoF pattern.

</details>

### 12. Related Patterns: phân biệt theo Intent

#### State vs Strategy

| | State | Strategy |
|---|---|---|
| **Câu hỏi** | Nó **đang là gì**? | Nó làm việc này **bằng cách nào**? |
| **Intent** | Hành vi theo trạng thái nội tại | Chọn thuật toán cho một việc |
| **Ai đổi** | State/context, tự động theo luật | Client bên ngoài, chủ động |
| **Biết nhau?** | Có, hoặc qua bảng transition | Không |
| **Vòng đời** | Enter/Exit, chuyển liên tục | Thường gán một lần |
| **Interface** | Nhiều method | Thường 1–2 method |

Trong cùng một Enemy: `Patrol → Chase → Attack` là **State**; đánh gần hay bắn xa trong `AttackState` là **Strategy**.

#### Các pattern khác

| Pattern | Khác State ở đâu |
|---|---|
| **Command** | Đóng gói **một hành động**, không phải một chế độ kéo dài. State quyết định command nào hợp lệ (Stunned bỏ qua `JumpCommand`) |
| **Memento** | **Chụp** dữ liệu để khôi phục, không đổi hành vi |
| **Observer** | FSM **phát** `OnStateChanged` để UI, âm thanh, animation tự phản ứng |

### 13. Pattern Combination: kết hợp với pattern khác

| Kết hợp | Để làm gì |
|---|---|
| **+ Strategy** | State quyết định *khi nào*, Strategy quyết định *thế nào* |
| **+ Flyweight** | State không có dữ liệu riêng dùng chung một instance (như `Door.Closed`) |
| **+ Observer** | `OnStateChanged` cho UI, analytics, animation |
| **+ Command** | State hiện tại thực thi hoặc bỏ qua command |
| **+ Singleton/Service** | `GameFlowStateMachine` toàn cục (cẩn thận, xem [bài 06](singleton.html)) |
| **+ Memento** | Lưu state và dữ liệu để save game, replay |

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

**Bài 1: tự triển khai.** AI cho Slime, không nhìn code mẫu:

- `Idle` 2 giây, `Wander` 3 giây, lặp lại
- Thấy player trong 5m: `Chase`
- Tới gần 1m: `Attack`, cooldown 1 giây

<details>
<summary>Xem gợi ý</summary>

- Viết `StateMachine` dùng chung trước, rồi `SlimeAI` (context) giữ các state tạo sẵn.
- Timer (2 giây, 3 giây) là biến *của state*, reset trong `Enter()`.
- Thử viết cả 2 cách: (1) state tự gọi `ChangeState`, (2) transition table ở mục 11c. Cách nào dễ đọc sơ đồ hơn?

</details>

**Bài 2: refactor.** Dùng State pattern, hoặc enum + switch nếu bạn giải thích được vì sao đủ:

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

State: `Inactive`, `Idle`, `Firing`, `Overheated`, `Reloading`. Đang Reloading mà quá nhiệt thì sao, code gốc có xử lý không? Vẽ sơ đồ trước sẽ lộ ra các lỗ hổng như vậy.

</details>

**Bài 3: mở rộng.** Thêm `Stunned` (choáng 1 giây) vào Slime: vào được **từ mọi state**, hết choáng thì **quay lại state trước**. Phải sửa những gì?

<details>
<summary>Xem gợi ý</summary>

"Any transition" và pushdown automaton (mục 11c, 11d).

</details>

**Bài 4: giải cách khác.** Làm Slime bằng Animator Controller + `StateMachineBehaviour`. Debug dễ hay khó hơn? Hai transition cùng thỏa trong một frame thì sao? Unit test thế nào?

**Bài 5: dự án của bạn.** Tìm class có từ 3 cờ trạng thái (`isX`, `canY`, `hasZ`) và vẽ sơ đồ. Bao nhiêu tổ hợp "không thể có" mà code vẫn cho phép?

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Cờ `bool` rải khắp nơi gây tổ hợp sai, quên reset và logic phân tán |
| **What** | Mỗi trạng thái là một object. Context ủy thác, state tự chuyển |
| **How** | `IState` (Enter/Tick/Exit) + `ChangeState()` gọi Exit cũ rồi Enter mới |
| **When** | Từ 3–4 trạng thái **loại trừ nhau**, hành vi khác rõ, có logic vào/ra. Không dùng cho 2 trạng thái đơn giản |
| **Trade-off** | Được: không có trạng thái sai, logic gọn, Enter/Exit an toàn. Mất: nhiều class, transition phân tán, state phụ thuộc nhau và context |
