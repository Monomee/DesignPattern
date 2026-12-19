---
title: Template Method
slug: template-method
kind: pattern
order: 14
stage: Chặng 4 — Tổ chức hệ thống lớn
category: Behavioral
difficulty: 2
frequency: Cao
hook: Khung cố định, class con điền các bước
tagline: Định nghĩa bộ khung của một thuật toán trong class cha, để class con định nghĩa lại một số bước mà không đổi cấu trúc tổng thể.
unity: Quy trình cast kỹ năng (kiểm tra → gồng → thực thi → hồi chiêu), khung mini-game, pipeline load level
---

# Template Method Pattern

<div class="key-box">

**Quy trình cố định, chi tiết tùy biến.** Class cha nắm **thứ tự** các bước và không cho ai đổi. Class con chỉ **điền vào chỗ trống**.

**Ví dụ đời thường:** nấu phở luôn là *ninh nước dùng → trụng bánh → xếp thịt → chan nước → thêm rau*. Phở bò và phở gà chỉ khác bước ninh và xếp thịt.

</div>

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

Game RPG có *Fireball*, *Heal*, *Dash Strike*, mỗi kỹ năng một bản code riêng:

```csharp
public class Fireball : MonoBehaviour
{
    public IEnumerator Cast(Unit caster, Unit target)
    {
        if (caster.Mana < 30) { UI.ShowMessage("Không đủ mana"); yield break; }
        if (Time.time < _readyAt) { UI.ShowMessage("Đang hồi chiêu"); yield break; }
        if (caster.IsStunned) yield break;
        caster.Mana -= 30;
        caster.Anim.SetTrigger("Cast");
        yield return new WaitForSeconds(0.5f);               // gồng
        SpawnFireball(caster, target);                       // ← phần thật sự khác biệt
        _readyAt = Time.time + 4f;
        Analytics.Log("skill_used", "fireball");
    }
}

public class Heal : MonoBehaviour
{
    public IEnumerator Cast(Unit caster, Unit target)
    {
        if (caster.Mana < 20) { UI.ShowMessage("Không đủ mana"); yield break; }
        if (Time.time < _readyAt) { UI.ShowMessage("Đang hồi chiêu"); yield break; }
        // ❌ quên kiểm tra IsStunned → bị choáng vẫn heal được
        caster.Mana -= 20;
        caster.Anim.SetTrigger("Cast");
        yield return new WaitForSeconds(0.3f);
        target.Heal(50);                                     // ← phần khác biệt
        _readyAt = Time.time + 6f;
        // ❌ quên analytics
    }
}
// DashStrike: lại copy, lần này trừ mana TRƯỚC khi kiểm tra cooldown → mất mana mà không ra chiêu
```

**Gãy ở đâu?**

| Vấn đề | Hậu quả |
|---|---|
| **Quy trình bị copy** | 30 kỹ năng là 30 bản "mana → cooldown → choáng → trừ mana → gồng → thực thi → log" |
| **Bản copy lệch nhau** | Heal quên kiểm tra choáng, DashStrike trừ mana sai thứ tự |
| **Đổi quy trình** | Thêm "bị câm thì không cast được" là sửa 30 chỗ, chắc chắn sót |
| **Phần khác biệt bị chìm** | Đọc 20 dòng mới thấy 1 dòng riêng của Fireball |

> [!NOTE]
> Mùi code: **nhiều class có method gần giống nhau**, cùng **chuỗi bước theo thứ tự**, chỉ khác **một vài bước**.

### 2. Solution & Intent: ý tưởng giải quyết

1. Class cha `Ability` có `Cast()` chứa **toàn bộ quy trình**: đây là **template method**, không cho override.
2. Bước **giống nhau** viết **một lần** ở class cha.
3. Bước **khác nhau** là **`abstract`** (bắt buộc) hoặc **`virtual`** (*hook*, tùy chọn).
4. Class con chỉ override **phần khác biệt**.

```mermaid
flowchart TB
    subgraph T["Ability.Cast() — template method (cố định, không override được)"]
        direction TB
        S1["1. CanCast?  (mana, cooldown, choáng, câm)"] --> S2["2. Trừ tài nguyên"]
        S2 --> S3["3. 🔧 OnWindup()  — hook"]
        S3 --> S4["4. 🔶 Execute()  — abstract"]
        S4 --> S5["5. Đặt cooldown"]
        S5 --> S6["6. 🔧 OnFinished() — hook"]
        S6 --> S7["7. Analytics"]
    end
    F[Fireball] -. override .-> S4
    H[Heal] -. override .-> S4
    D[DashStrike] -. override .-> S3 & S4
```

**Bản chất:** **đảo quyền điều khiển**, class cha gọi class con (*Hollywood Principle: "Don't call us, we'll call you"*).

### 3. Applicability: khi nào nên và không nên dùng

<div class="cols">
<div>

**✅ Nên dùng**

- Nhiều class **cùng quy trình, cùng thứ tự**, chỉ khác **vài bước**
- Cần **đảm bảo không ai bỏ sót** bước kiểm tra, log, dọn dẹp
- Cho mở rộng **ở những điểm được kiểm soát**
- Viết base class cho team: `Ability`, `MiniGame`, `Screen`

</div>
<div>

**❌ Không nên**

- Khác nhau **toàn bộ** thuật toán: đó là **Strategy**
- Cần **đổi lúc runtime** hoặc **kết hợp tự do**: Strategy, Decorator
- Cây kế thừa **đã sâu**
- Chỉ có **một** class

</div>
</div>

> [!TIP]
> Chỉ 2 kỹ năng? Nếu quy trình có **quy tắc quan trọng** thì vẫn đáng làm, vì lợi ích chính là **tính đúng đắn** chứ không phải số dòng. Quy trình chỉ 2 dòng thì viết thẳng.

---

## Giai đoạn 2 — How

### 4. Structure: cấu trúc tổng quát

```mermaid
classDiagram
    class AbstractClass {
        <<abstract>>
        +TemplateMethod()
        #Step1()
        #Step2()*
        #Step3()*
        #Hook()
    }
    class ConcreteClassA {
        #Step2()
        #Step3()
    }
    class ConcreteClassB {
        #Step2()
        #Step3()
        #Hook()
    }
    AbstractClass <|-- ConcreteClassA
    AbstractClass <|-- ConcreteClassB
    note for AbstractClass "TemplateMethod() {\n  Step1();\n  Step2();\n  if (Hook()) Step3();\n}"
```

| Thành phần | Vai trò | Từ khóa C# |
|---|---|---|
| **Template method** | Khung thuật toán, **không cho override** | method thường |
| **Bước cố định** | Logic chung | `private` / `protected` |
| **Bước trừu tượng** | Class con **bắt buộc** cài đặt | `protected abstract` |
| **Hook** | Có mặc định, class con **có thể** override | `protected virtual` |

> [!IMPORTANT]
> Method C# mặc định **không virtual**, nên template method tự nhiên đã khóa.
>
> - Kế thừa từ một method virtual ở tầng trên? Dùng `sealed override` để khóa lại.
> - **Bẫy:** class con dùng `new` để **che** template method. Gọi qua kiểu cha chạy bản của cha, gọi qua kiểu con chạy bản của con.

### 5. Implementation: triển khai trong Unity

```csharp
// ===== Abstract class: sở hữu quy trình =====
public abstract class Ability : ScriptableObject
{
    [SerializeField] private string displayName;
    [SerializeField] private int manaCost = 10;
    [SerializeField] private float cooldown = 3f;
    [SerializeField] private float windupTime = 0.3f;
    [SerializeField] private string animTrigger = "Cast";

    // ⭐ TEMPLATE METHOD: không virtual → class con không đổi được thứ tự
    public IEnumerator Cast(AbilityUser user, Unit target)
    {
        // 1. Kiểm tra (bước cố định + hook mở rộng)
        if (!PassesCommonChecks(user, out string reason) || !CanCast(user, target, out reason))
        {
            user.ShowFeedback(reason);
            yield break;
        }

        // 2. Trừ tài nguyên + đặt cooldown NGAY (để không cast chồng)
        user.Mana -= manaCost;
        user.SetCooldown(this, cooldown);

        // 3. Gồng
        user.Anim.SetTrigger(animTrigger);
        OnWindupStart(user, target);                       // hook
        yield return new WaitForSeconds(windupTime);

        // 4. Bị ngắt trong lúc gồng?
        if (user.IsStunned) { OnInterrupted(user); yield break; }   // hook

        // 5. Thực thi: PHẦN DUY NHẤT BẮT BUỘC KHÁC NHAU
        yield return Execute(user, target);

        // 6. Kết thúc
        OnFinished(user, target);                          // hook
        Analytics.Log("ability_used", name);
    }

    // ----- Bước cố định -----
    private bool PassesCommonChecks(AbilityUser u, out string reason)
    {
        if (u.IsStunned)                  { reason = "Đang bị choáng";   return false; }
        if (u.IsSilenced)                 { reason = "Đang bị câm";      return false; }
        if (u.IsOnCooldown(this))         { reason = "Đang hồi chiêu";   return false; }
        if (u.Mana < manaCost)            { reason = "Không đủ mana";    return false; }
        reason = null; return true;
    }

    // ----- Bước bắt buộc -----
    protected abstract IEnumerator Execute(AbilityUser user, Unit target);

    // ----- Hooks: mặc định không làm gì / luôn cho phép -----
    protected virtual bool CanCast(AbilityUser user, Unit target, out string reason) { reason = null; return true; }
    protected virtual void OnWindupStart(AbilityUser user, Unit target) { }
    protected virtual void OnInterrupted(AbilityUser user) { }
    protected virtual void OnFinished(AbilityUser user, Unit target) { }
}
```

```csharp
// ===== Concrete classes: chỉ viết phần khác biệt =====
[CreateAssetMenu(menuName = "Abilities/Fireball")]
public class FireballAbility : Ability
{
    [SerializeField] private Projectile fireballPrefab;
    [SerializeField] private float range = 15f;

    protected override bool CanCast(AbilityUser u, Unit t, out string reason)   // hook: thêm điều kiện riêng
    {
        bool ok = t != null && Vector3.Distance(u.transform.position, t.transform.position) <= range;
        reason = ok ? null : "Mục tiêu quá xa";
        return ok;
    }

    protected override IEnumerator Execute(AbilityUser u, Unit t)
    {
        var p = Instantiate(fireballPrefab, u.CastPoint.position, Quaternion.identity);
        p.Launch(t.transform);
        yield break;
    }
}

[CreateAssetMenu(menuName = "Abilities/Heal")]
public class HealAbility : Ability
{
    [SerializeField] private int amount = 50;
    [SerializeField] private ParticleSystem healVfx;

    protected override IEnumerator Execute(AbilityUser u, Unit t)
    {
        var target = t != null ? t : u.Unit;
        target.Heal(amount);
        if (healVfx) Instantiate(healVfx, target.transform.position, Quaternion.identity);
        yield break;
    }
}

[CreateAssetMenu(menuName = "Abilities/Dash Strike")]
public class DashStrikeAbility : Ability
{
    [SerializeField] private float dashTime = 0.2f;
    [SerializeField] private int damage = 40;

    protected override void OnWindupStart(AbilityUser u, Unit t) => u.SetInvulnerable(true);   // hook
    protected override void OnInterrupted(AbilityUser u) => u.SetInvulnerable(false);          // hook: dọn dẹp khi bị ngắt
    protected override void OnFinished(AbilityUser u, Unit t) => u.SetInvulnerable(false);     // hook

    protected override IEnumerator Execute(AbilityUser u, Unit t)
    {
        Vector3 start = u.transform.position, end = t.transform.position;
        for (float k = 0; k < 1f; k += Time.deltaTime / dashTime)
        {
            u.transform.position = Vector3.Lerp(start, end, k);
            yield return null;
        }
        t.TakeDamage(damage);
    }
}
```

Thêm "bị câm thì không cast được" chỉ là **một dòng** trong `PassesCommonChecks`, **mọi** kỹ năng đều tuân theo.

> [!NOTE]
> `Ability` là `ScriptableObject`, designer chỉnh mana, cooldown trong Inspector. **Cooldown theo từng nhân vật không lưu trong SO**, mà lưu ở `AbilityUser` qua `user.SetCooldown(this, ...)`.

### 6. Refactoring: từ copy-paste sang Template Method

**Bước 0: đặt các bản copy cạnh nhau, tô màu** phần giống và khác. 80% giống, vài chỗ "giống nhưng lệch" là bug.

**Bước 1: thống nhất thứ tự** với game designer, quyết định một lần cho mọi kỹ năng: choáng có kiểm tra trước mana không? Trừ mana lúc nào? Bị ngắt có hoàn mana không?

**Bước 2: tạo class cha `Ability`** với `Cast()` chứa quy trình, phần khác biệt là `abstract Execute()`.

**Bước 3: chuyển từng kỹ năng thành class con:**

<div class="ba">
<div class="before">
<div class="ba-title">Before: 25 dòng, 1 dòng là của riêng Heal</div>

```csharp
public IEnumerator Cast(Unit c, Unit t) {
  if (c.Mana < 20) { ...; yield break; }
  if (Time.time < _readyAt) { ...; yield break; }
  // quên kiểm tra choáng
  c.Mana -= 20;
  c.Anim.SetTrigger("Cast");
  yield return new WaitForSeconds(0.3f);
  t.Heal(50);
  _readyAt = Time.time + 6f;
  // quên analytics
}
```

</div>
<div class="after">
<div class="ba-title">After: chỉ phần khác biệt</div>

```csharp
public class HealAbility : Ability
{
  [SerializeField] int amount = 50;
  protected override IEnumerator Execute(
      AbilityUser u, Unit t)
  {
    t.Heal(amount);
    yield break;
  }
}
// mana, cooldown, choáng, câm, analytics:
// class cha lo, không thể quên.
```

</div>
</div>

<details>
<summary>Vì sao dùng class cha chứ không dùng interface?</summary>

- Template Method cần **chứa code dùng chung**, interface không hợp việc này (default interface method trong Unity còn hạn chế). Pattern dựa trên **kế thừa** một cách có chủ đích.
- Bước riêng nằm ở class con vì đó là **phần duy nhất thay đổi**. Phần còn lại là **luật của game**, phải giống nhau.

</details>

**Bước 4: thêm hook khi có nhu cầu thật.** DashStrike cần bất tử khi gồng thì thêm `OnWindupStart`. **Đừng tạo 10 hook "phòng khi cần".**

**Bước 5: thử mở rộng.** Quy tắc "Silence": một dòng. Kỹ năng thứ 31: một class nhỏ chỉ có `Execute`.

### 7. Examples: ví dụ minh họa

#### Ví dụ cơ bản: khung mini-game

```csharp
public abstract class MiniGame : MonoBehaviour
{
    public IEnumerator Run()                     // template
    {
        Setup();
        yield return ShowInstructions();
        yield return Countdown(3);
        float start = Time.time;
        yield return Play();                     // abstract
        int score = CalculateScore(Time.time - start);
        yield return ShowResult(score);
        Cleanup();
    }
    protected abstract void Setup();
    protected abstract IEnumerator Play();
    protected abstract int CalculateScore(float elapsed);
    protected virtual IEnumerator ShowInstructions() { yield return new WaitForSeconds(2f); }
    protected virtual void Cleanup() { }
    private IEnumerator Countdown(int n) { for (int i = n; i > 0; i--) { /* UI */ yield return new WaitForSeconds(1f); } }
    private IEnumerator ShowResult(int score) { /* UI */ yield return new WaitForSeconds(2f); }
}
// FishingMiniGame, LockpickMiniGame, RhythmMiniGame: chỉ override Setup, Play, CalculateScore.
```

#### Ví dụ thực tế 1: màn hình UI mở/đóng chuẩn

```csharp
public abstract class UIScreen : MonoBehaviour
{
    [SerializeField] private CanvasGroup group;
    public IEnumerator Open()
    {
        gameObject.SetActive(true);
        group.interactable = false;
        OnBeforeOpen();                          // hook: nạp dữ liệu
        yield return Fade(0, 1, 0.2f);
        group.interactable = true;
        OnOpened();                              // hook: focus nút đầu tiên
    }
    public IEnumerator Close()
    {
        group.interactable = false;
        OnBeforeClose();                         // hook
        yield return Fade(1, 0, 0.15f);
        gameObject.SetActive(false);
    }
    protected virtual void OnBeforeOpen() { }
    protected virtual void OnOpened() { }
    protected virtual void OnBeforeClose() { }
    private IEnumerator Fade(float a, float b, float t) { for (float k = 0; k < 1; k += Time.unscaledDeltaTime / t) { group.alpha = Mathf.Lerp(a, b, k); yield return null; } group.alpha = b; }
}
```

#### Ví dụ thực tế 2: vòng đời MonoBehaviour

Unity gọi `Awake → OnEnable → Start → (FixedUpdate → Update → LateUpdate)* → OnDisable → OnDestroy` theo **khung cố định**, bạn chỉ "điền vào".

> [!NOTE]
> Unity **không** dùng `virtual` cho các message này: engine tìm method theo tên và chỉ gọi nếu bạn có định nghĩa. Vì vậy nó không phải Template Method đúng nghĩa GoF, nhưng là ví dụ dễ thấy nhất về **inversion of control**.

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **Hết trùng lặp** quy trình | **Dựa vào kế thừa**: không đổi runtime, không kết hợp tự do |
| **Quy trình luôn đúng**, không quên bước | Cần đổi thứ tự thì sửa class cha, ảnh hưởng tất cả |
| **Điểm mở rộng có kiểm soát** | Nhiều hook thì khó theo dõi luồng |
| Phần khác biệt **nổi bật, ngắn gọn** | **Fragile base class**: sửa cha có thể hỏng con |
| Một chỗ để thêm quy tắc cho tất cả | Vi phạm Liskov nếu hook phá giả định của cha |

### 9. Common Mistakes: lỗi thường gặp

<details>
<summary>1. Để template method là <code>virtual</code></summary>

Class con override luôn cả `Cast()` và bỏ qua kiểm tra mana. ✅ Template method **không virtual** (hoặc `sealed override`).

</details>

<details>
<summary>2. Quá nhiều hook "phòng khi cần"</summary>

`OnBeforeCheck`, `OnAfterCheck`, `OnBeforeConsume`, `OnAfterConsume`… 15 hook, không ai biết dùng cái nào. ✅ Chỉ thêm hook khi có **nhu cầu thật**.

</details>

<details>
<summary>3. Class con override hook nhưng quên gọi <code>base</code></summary>

Với hook có logic mặc định quan trọng (không rỗng), class con override mà không `base.OnFinished()` sẽ mất logic. ✅ Giữ hook **rỗng** theo mặc định, và đặt logic bắt buộc trong template method chứ không trong hook.

</details>

<details>
<summary>4. Cây kế thừa nhiều tầng</summary>

`Ability → ProjectileAbility → FireProjectileAbility → BigFireball`, mỗi tầng override một chút. Đọc `BigFireball` phải mở 4 file. ✅ Giữ tối đa 2 tầng. Phần thay đổi phức tạp hơn thì dùng composition (Strategy).

</details>

<details>
<summary>5. Dùng Template Method khi các biến thể khác nhau toàn bộ</summary>

Class con override `Execute()` và mọi hook, gần như không dùng gì từ class cha. ✅ Đó là Strategy.

</details>

<details>
<summary>6. Gọi method virtual trong constructor</summary>

(C# thuần). Class con chưa khởi tạo field, gây bug khó hiểu. ✅ Gọi template method sau khi object đã được khởi tạo xong.

</details>

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Thể hiện ở Template Method |
|---|---|
| **DRY** | Quy trình viết một lần |
| **Hollywood Principle** | Class cha gọi class con |
| **Open/Closed** | Kỹ năng mới không sửa class cha, hook là điểm mở rộng |
| **Liskov Substitution** | Class con phải tôn trọng hợp đồng của bước nó override |
| **Encapsulate what varies** | `Execute` tách khỏi phần ổn định |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

<details>
<summary>a) Template Method với delegate (composition thay cho kế thừa)</summary>

```csharp
public class AbilityRunner
{
    public IEnumerator Cast(AbilityUser u, Unit t, AbilityConfig cfg, System.Func<AbilityUser, Unit, IEnumerator> execute)
    {
        /* kiểm tra, trừ mana, gồng… */
        yield return execute(u, t);
        /* cooldown, log… */
    }
}
```

Khung giữ nguyên, bước khác biệt được **truyền vào**. Đây là "Template Method + Strategy" và linh hoạt hơn (đổi được lúc runtime).

</details>

<details>
<summary>b) Hook dạng điều kiện</summary>

`protected virtual bool ShouldPlayAnimation => true;` để class con bật/tắt một bước của khung.

</details>

<details>
<summary>c) Template Method + Coroutine/async</summary>

Như các ví dụ trên, `IEnumerator` hoặc `async Task` cho các bước có thời gian. Rất tự nhiên trong game.

</details>

<details>
<summary>d) Non-Virtual Interface (NVI) idiom</summary>

Public method không virtual gọi các `protected virtual` method. Đây chính là cách viết Template Method chuẩn trong C# và C++.

</details>

<details>
<summary>e) Pipeline có thể cấu hình</summary>

Thay vì các bước cố định trong code, khung là một `List<IStep>` được dựng từ dữ liệu. Lúc này nó gần với **Chain of Responsibility / pipeline**, hết là Template Method.

</details>

### 12. Related Patterns: phân biệt theo Intent

#### Template Method vs Strategy

Chỉ **vài bước** khác nhau thì Template Method. **Toàn bộ** khác nhau thì Strategy.

| | Template Method | Strategy |
|---|---|---|
| **Intent** | Cố định **khung**, đổi **vài bước** | Đổi **toàn bộ** thuật toán |
| **Cơ chế** | **Kế thừa** | **Composition** |
| **Chọn lúc** | **Compile time** | **Runtime** |
| **Ai điều khiển** | Class cha gọi xuống class con | Context gọi sang strategy |
| **Ví dụ** | Mọi kỹ năng cùng quy trình, khác `Execute` | Đổi cả cách AI chọn mục tiêu |

Kết hợp được: khung là Template Method, một bước là Strategy (mục 11a).

#### Các pattern khác

| Pattern | Khác Template Method ở đâu |
|---|---|
| **Factory Method** | **Trường hợp đặc biệt**: bước được override là **tạo object** ([bài 07](factory-method.html)) |
| **Builder** | Director cũng giữ thứ tự bước, nhưng bằng **composition** thay vì kế thừa |
| **State** | Đổi hành vi **cả object** theo trạng thái. State có thể dùng template method cho Enter/Exit chung |

### 13. Pattern Combination: kết hợp với pattern khác

| Kết hợp | Để làm gì |
|---|---|
| **+ Factory Method** | Một bước trong khung là tạo object |
| **+ Strategy** | Một bước là strategy cắm được (mục 11a) |
| **+ Observer** | `OnFinished` phát `AbilityUsed` cho UI, analytics |
| **+ State** | Base state cung cấp khung Enter/Exit |
| **+ Command** | `Execute()` = kiểm tra → `DoExecute()` → ghi lịch sử |

```mermaid
flowchart LR
    A["Ability.Cast (Template)"] --> E["Execute() — class con"]
    A --> T["ITargeting (Strategy) cho bước chọn mục tiêu"]
    A -- "OnFinished → event" --> O[UI / Analytics / Achievement]
```

---

## Bài tập thực hành

**Bài 1: tự triển khai.** `abstract class Interactable : MonoBehaviour` với `Interact(Player p)`: kiểm tra khoảng cách → điều kiện riêng (hook) → animation tay → `DoInteract()` (abstract) → âm thanh → đánh dấu đã dùng (nếu `IsOneShot`). Class con: `Door`, `Chest`, `Lever`, `NPC`.

<details>
<summary>Xem gợi ý</summary>

- `Door` cần chìa khóa: override hook `CanInteract(p, out reason)`.
- `Chest` là one-shot, `NPC` thì không: `protected virtual bool IsOneShot => false;`.

</details>

**Bài 2: refactor.** `SaveToFile`, `SaveToCloud`, `SaveToPlayerPrefs` đều serialize → nén → mã hóa → **ghi** → log → phát `Saved`, chỉ khác bước ghi. Dùng Template Method, rồi so với Strategy (`ISaveStorage`): cách nào hợp hơn?

<details>
<summary>Xem gợi ý</summary>

Cả hai đều được. **Strategy** thường tốt hơn: đổi lúc runtime (offline → online), test dễ, kết hợp được (ghi file **và** cloud). Template Method hợp khi các biến thể còn khác **vài bước nữa** (cloud cần xác thực, xử lý xung đột).

</details>

**Bài 3: mở rộng.** (a) Kỹ năng **kênh**: giữ nút để duy trì, tốn mana mỗi giây, di chuyển thì bị ngắt. (b) Quy tắc chung: đang cưỡi ngựa thì không cast. (a) có vừa khung hiện tại không, hay cần `ChannelAbility : Ability`?

**Bài 4: giải cách khác.** Một class `Ability` duy nhất chứa `List<IAbilityStep>` (CheckMana, Consume, Windup, ExecuteEffect, Cooldown). Kỹ năng có quy trình *khác thường* (không gồng, gồng 2 lần) thì cách nào dễ hơn?

**Bài 5: dự án của bạn.** Tìm các class "anh em" có method trùng 70–80%. Đặt cạnh nhau và tô màu phần khác biệt.

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Nhiều class copy cùng quy trình, bản copy lệch nhau gây bug, đổi quy trình phải sửa mọi nơi |
| **What** | Class cha định nghĩa khung, class con override vài bước hoặc hook |
| **How** | Template method không virtual gọi các bước theo thứ tự: chung viết sẵn, riêng `abstract`, mở rộng `virtual` rỗng |
| **When** | Nhiều biến thể cùng quy trình, chỉ khác vài bước. Không dùng khi khác toàn bộ hoặc cần đổi lúc runtime |
| **Trade-off** | Được: không trùng lặp, quy trình đúng. Mất: kế thừa cứng nhắc, fragile base class |
