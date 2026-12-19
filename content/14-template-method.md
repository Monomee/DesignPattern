---
title: Template Method
slug: template-method
kind: pattern
order: 14
stage: Chặng 4 — Tổ chức hệ thống lớn
category: Behavioral
difficulty: 2
frequency: Cao
tagline: Định nghĩa bộ khung của một thuật toán trong class cha, để class con định nghĩa lại một số bước mà không đổi cấu trúc tổng thể.
unity: Quy trình cast kỹ năng (kiểm tra → gồng → thực thi → hồi chiêu), khung mini-game, pipeline load level
---

# Template Method Pattern

> **Intent:** Định nghĩa **bộ khung (skeleton) của một thuật toán** trong một method, và **hoãn một số bước sang class con**. Template Method cho phép class con **định nghĩa lại một số bước** mà **không thay đổi cấu trúc** của thuật toán.

<div class="key-box">

**Một câu để nhớ:** *"Quy trình cố định, chi tiết tùy biến." Class cha nắm **thứ tự** các bước và không cho ai đổi. Class con chỉ được **điền vào chỗ trống**.*

**Ẩn dụ đời thường:** Công thức nấu phở: *ninh nước dùng → trụng bánh → xếp thịt → chan nước → thêm rau*. Phở bò và phở gà theo **cùng quy trình**, chỉ khác bước "ninh nước dùng" và "xếp thịt". Không ai chan nước trước khi trụng bánh.

</div>

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

Game RPG có nhiều kỹ năng: *Fireball*, *Heal*, *Dash Strike*. Mỗi kỹ năng có code riêng:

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

**Code thông thường gãy ở đâu?**

| Vấn đề | Hậu quả thực tế |
|---|---|
| **Quy trình bị copy ở mọi kỹ năng** | 30 kỹ năng = 30 bản copy của "kiểm tra mana → cooldown → choáng → trừ mana → gồng → thực thi → set cooldown → log" |
| **Bản copy lệch nhau** | Heal quên kiểm tra choáng. DashStrike trừ mana sai thứ tự. Đây là các bug khó phát hiện |
| **Thay đổi quy trình phải sửa 30 file** | Game design thêm bước "bị câm (silence) thì không cast được" → sửa 30 chỗ, chắc chắn sót |
| **Phần khác biệt bị chìm** trong phần lặp lại | Đọc `Fireball` mất 20 dòng mới thấy 1 dòng "khác biệt" |

> [!NOTE]
> Mùi code cần nhận ra: **nhiều class có method gần giống nhau**, cùng một **chuỗi bước theo thứ tự**, chỉ khác nhau ở **một vài bước**. Copy-paste giữa các class đó là chuyện thường ngày.

### 2. Solution & Intent: ý tưởng giải quyết

1. Tạo **class cha `Ability`** với method `Cast()` chứa **toàn bộ quy trình**. Đây là **template method**, không cho class con override.
2. Các bước **giống nhau** được viết **một lần** trong class cha.
3. Các bước **khác nhau** là method **`abstract`** (bắt buộc override) hoặc **`virtual`** có mặc định (*hook*, tùy chọn override).
4. Mỗi kỹ năng là **class con** chỉ override **phần khác biệt**.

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

**Bản chất:** Template Method **đảo ngược quyền điều khiển**: class cha gọi class con, không phải ngược lại (*Hollywood Principle: "Don't call us, we'll call you"*). Class cha **sở hữu thuật toán**, class con chỉ **cung cấp mảnh ghép**.

### 3. Applicability: khi nào nên và không nên dùng

**✅ Nên dùng khi:**

- Nhiều class có **cùng một quy trình** với **thứ tự cố định**, chỉ khác **vài bước**.
- Muốn **đảm bảo** quy trình luôn được tuân theo (kiểm tra, log, dọn dẹp) và **không ai vô tình bỏ sót** bước.
- Muốn cho phép mở rộng **ở những điểm được kiểm soát** (hook), chứ không cho đổi tùy tiện.
- Viết **framework** hoặc base class cho team (base `Ability`, base `MiniGame`, base `Screen`).

**❌ Không nên dùng khi:**

- Các biến thể khác nhau ở **toàn bộ** thuật toán chứ không phải vài bước. Đó là **Strategy**.
- Cần **đổi hành vi lúc runtime** hoặc **kết hợp tự do** nhiều biến thể. Kế thừa cố định lúc compile, nên Strategy hoặc Decorator hợp hơn.
- Cây kế thừa **đã sâu**. Thêm Template Method dễ tạo ra class "ông–cha–con–cháu" khó hiểu.
- Chỉ có **một** class. Không có gì để chia sẻ.

> [!TIP]
> **"Chỉ có 2 kỹ năng thì có cần Template Method không?"** Nếu 2 kỹ năng chia sẻ một quy trình có **quy tắc quan trọng** (kiểm tra, trừ tài nguyên, cooldown), **mình vẫn làm**, vì lợi ích chính là **đảm bảo tính đúng đắn** chứ không phải giảm số dòng. Còn nếu "quy trình" chỉ là 2 dòng, viết thẳng là đủ.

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

| Thành phần | Mô tả | Từ khóa C# |
|---|---|---|
| **Template method** | Chứa khung thuật toán. **Không cho override** | method thường (không `virtual`) |
| **Bước cố định** | Logic chung, class con không đổi | `private` hoặc `protected` (không virtual) |
| **Bước trừu tượng** | **Bắt buộc** class con cài đặt | `protected abstract` |
| **Hook** | Có mặc định (thường là rỗng), class con **có thể** override | `protected virtual` |

> [!IMPORTANT]
> **Trong C#, method mặc định không phải virtual**, nên class con không thể override template method trừ khi bạn khai báo `virtual`. Nếu template method được kế thừa từ một method virtual ở tầng trên, dùng `sealed override` để khóa nó lại. Một cái bẫy hay gặp: class con dùng `new` để **che** (hide) template method. Lời gọi qua tham chiếu kiểu cha vẫn chạy bản của cha, nhưng lời gọi qua kiểu con lại chạy bản của con, gây hành vi không nhất quán.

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

Bây giờ thêm quy tắc "bị câm thì không cast được" chỉ cần **một dòng** trong `PassesCommonChecks`, và **mọi** kỹ năng (kể cả 30 kỹ năng sau này) đều tuân theo.

> [!NOTE]
> `Ability` ở đây là `ScriptableObject`, nên designer tạo asset và chỉnh mana, cooldown trong Inspector. Lưu ý giống bài Strategy: **trạng thái cooldown theo từng nhân vật không được lưu trong SO**. Ví dụ dùng `user.SetCooldown(this, ...)` để lưu ở phía `AbilityUser`.

### 6. Refactoring: từ copy-paste sang Template Method

**Bước 0: đặt các bản copy cạnh nhau** (Fireball, Heal, DashStrike) và **tô màu**: phần nào giống hệt, phần nào khác. Bạn sẽ thấy 80% giống nhau, và vài chỗ "giống nhưng lệch" (bug).

**Bước 1: thống nhất thứ tự đúng.** Thảo luận với game designer: kiểm tra choáng có trước kiểm tra mana không? Trừ mana lúc bắt đầu gồng hay sau khi thực thi? Bị ngắt có hoàn mana không? **Quyết định một lần**, cho mọi kỹ năng.

**Bước 2: tạo class cha `Ability`** với template method `Cast()` chứa quy trình đã thống nhất. Phần khác biệt thành `abstract Execute()`.

> **Vì sao dùng class cha (abstract class) chứ không dùng interface?** Vì Template Method cần **chứa code dùng chung** (quy trình), mà interface không làm được việc này (trừ default interface method, nhưng Unity hỗ trợ và tooling cho tính năng đó còn hạn chế). Pattern này dựa trên **kế thừa** một cách có chủ đích.

**Bước 3: chuyển từng kỹ năng thành class con**, xóa phần trùng lặp, chỉ giữ phần khác biệt:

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

> **Vì sao tách bước khác biệt sang class con?** Vì đó là **phần duy nhất thay đổi** giữa các kỹ năng. Mọi thứ còn lại là **luật của game**, phải giống nhau và nằm một chỗ.

**Bước 4: thêm hook khi phát hiện nhu cầu thật.** DashStrike cần bất tử khi gồng thì thêm `OnWindupStart`. **Đừng tạo 10 hook "phòng khi cần".**

**Bước 5: kiểm tra.** Thêm quy tắc "Silence". Một dòng. Thêm kỹ năng thứ 31. Một class nhỏ chỉ có `Execute`.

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

#### Ví dụ thực tế 1: màn hình UI có hiệu ứng mở/đóng chuẩn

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

#### Ví dụ thực tế 2: vòng đời MonoBehaviour, một "Template Method" ở mức engine

Unity gọi `Awake → OnEnable → Start → (FixedUpdate → Update → LateUpdate)* → OnDisable → OnDestroy` theo một **khung cố định**. Bạn chỉ "điền vào" các method muốn dùng. Đây là cùng tinh thần **Hollywood Principle** (engine gọi bạn).

> [!NOTE]
> Về kỹ thuật, Unity **không** dùng `virtual` cho các message này. Engine tìm method theo tên (bằng reflection, cache lại lúc load) và chỉ gọi nếu bạn có định nghĩa. Vì vậy nó không phải Template Method theo đúng nghĩa GoF (không có kế thừa và override), nhưng là ví dụ dễ thấy nhất về **inversion of control** mà pattern này dựa vào.

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **Loại bỏ trùng lặp** quy trình | **Dựa vào kế thừa**: cố định lúc compile, không đổi runtime, không kết hợp tự do |
| **Đảm bảo quy trình đúng** cho mọi class con (không quên bước) | **Class con bị ràng buộc** bởi khung. Cần đổi thứ tự thì phải sửa class cha (ảnh hưởng tất cả) |
| **Điểm mở rộng có kiểm soát** (hook) | **Nhiều hook** → khó hiểu luồng ("hook nào chạy khi nào?") |
| Phần khác biệt của mỗi class **nổi bật, ngắn gọn** | **Fragile base class**: sửa class cha có thể làm hỏng class con một cách bất ngờ |
| Một chỗ để thêm quy tắc mới cho tất cả | Vi phạm Liskov nếu class con override hook theo cách phá vỡ giả định của cha |

### 9. Common Mistakes: lỗi thường gặp

**❌ 1. Để template method là `virtual`.** Class con override luôn cả `Cast()` và bỏ qua kiểm tra mana. ✅ Template method **không virtual** (hoặc `sealed override`).

**❌ 2. Quá nhiều hook "phòng khi cần".** `OnBeforeCheck`, `OnAfterCheck`, `OnBeforeConsume`, `OnAfterConsume`… 15 hook, không ai biết dùng cái nào. ✅ Chỉ thêm hook khi có **nhu cầu thật**.

**❌ 3. Class con override hook nhưng quên gọi `base`.** Với hook có logic mặc định quan trọng (không rỗng), class con override mà không `base.OnFinished()` sẽ mất logic. ✅ Giữ hook **rỗng** theo mặc định, và đặt logic bắt buộc trong template method chứ không trong hook.

**❌ 4. Cây kế thừa nhiều tầng.** `Ability → ProjectileAbility → FireProjectileAbility → BigFireball`, mỗi tầng override một chút. Đọc `BigFireball` phải mở 4 file. ✅ Giữ tối đa 2 tầng. Phần thay đổi phức tạp hơn thì dùng composition (Strategy).

**❌ 5. Dùng Template Method khi các biến thể khác nhau toàn bộ.** Class con override `Execute()` và mọi hook, gần như không dùng gì từ class cha. ✅ Đó là Strategy.

**❌ 6. Gọi method virtual trong constructor** (C# thuần). Class con chưa khởi tạo field, gây bug khó hiểu. ✅ Gọi template method sau khi object đã được khởi tạo xong.

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Template Method thể hiện nó thế nào |
|---|---|
| **DRY (Don't Repeat Yourself)** | Quy trình viết một lần |
| **Hollywood Principle / Inversion of Control** | Class cha gọi class con, không phải ngược lại |
| **Open/Closed (O)** | Thêm kỹ năng mới không sửa class cha. Hook là điểm mở rộng có kiểm soát |
| **Liskov Substitution (L)** | Class con phải tôn trọng hợp đồng của các bước nó override |
| **Encapsulate what varies** | Bước thay đổi (`Execute`) tách khỏi bước ổn định (kiểm tra, trừ tài nguyên) |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

**a) Template Method với delegate (composition thay cho kế thừa).**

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

**b) Hook dạng điều kiện.** `protected virtual bool ShouldPlayAnimation => true;` để class con bật/tắt một bước của khung.

**c) Template Method + Coroutine/async.** Như các ví dụ trên, `IEnumerator` hoặc `async Task` cho các bước có thời gian. Rất tự nhiên trong game.

**d) Non-Virtual Interface (NVI) idiom.** Public method không virtual gọi các `protected virtual` method. Đây chính là cách viết Template Method chuẩn trong C# và C++.

**e) Pipeline có thể cấu hình.** Thay vì các bước cố định trong code, khung là một `List<IStep>` được dựng từ dữ liệu. Lúc này nó gần với **Chain of Responsibility / pipeline**, hết là Template Method.

### 12. Related Patterns: phân biệt theo Intent

#### Template Method vs Strategy

| Tiêu chí | Template Method | Strategy |
|---|---|---|
| **Intent** | Cố định **khung**, cho đổi **vài bước** | Cho đổi **toàn bộ** thuật toán |
| **Cơ chế** | **Kế thừa** (class con override) | **Composition** (context có một strategy) |
| **Thời điểm chọn** | **Compile time** (chọn class con) | **Runtime** (gán strategy) |
| **Mức độ** | Class | Object |
| **Ai giữ quyền điều khiển** | Class cha (gọi xuống class con) | Context (gọi sang strategy) |
| **Ví dụ** | Mọi kỹ năng cùng quy trình, khác `Execute` | Đổi cả cách AI chọn mục tiêu |

Mẹo: **"Bước nào khác nhau?"** Nếu chỉ vài bước trong một quy trình chung thì dùng Template Method. Nếu toàn bộ thì dùng Strategy. Hai pattern có thể **kết hợp**: Template Method cho khung, Strategy cho một bước (biến thể 11a).

#### Template Method vs Factory Method

**Factory Method là trường hợp đặc biệt** của Template Method: bước được class con override là **bước tạo object** (xem bài 07).

#### Template Method vs Builder

Builder có một **Director** điều khiển thứ tự các bước, tương tự template method. Khác biệt: Builder dùng **composition** (director gọi các method của builder), còn Template Method dùng **kế thừa**.

#### Template Method vs State

State đổi hành vi **toàn bộ object** theo trạng thái. Template Method cố định **một quy trình**. Một state có thể dùng template method cho logic Enter/Exit chung (`PlayerState` base với các hook).

### 13. Pattern Combination: kết hợp với pattern khác

- **Template Method + Factory Method:** một bước trong khung là tạo object.
- **Template Method + Strategy:** khung cố định, một bước là strategy cắm được (biến thể 11a).
- **Template Method + Hook + Observer:** hook phát event (`OnFinished` → `AbilityUsed` event) cho UI và analytics.
- **Template Method + State:** base state cung cấp khung Enter/Exit (bật/tắt animation chung) với hook cho state con.
- **Template Method + Command:** base command có template `Execute()` = kiểm tra → `DoExecute()` → ghi lịch sử.

```mermaid
flowchart LR
    A["Ability.Cast (Template)"] --> E["Execute() — class con"]
    A --> T["ITargeting (Strategy) cho bước chọn mục tiêu"]
    A -- "OnFinished → event" --> O[UI / Analytics / Achievement]
```

---

## Bài tập thực hành

**Bài 1: tự triển khai.** Viết `abstract class Interactable : MonoBehaviour` với template `Interact(Player p)`: kiểm tra khoảng cách → kiểm tra điều kiện riêng (hook) → chạy animation tay → `DoInteract()` (abstract) → phát âm thanh → đánh dấu đã dùng (nếu `IsOneShot`). Class con: `Door`, `Chest`, `Lever`, `NPC`. Không nhìn code mẫu.

<details>
<summary>Xem gợi ý</summary>

- `Door` cần chìa khóa thì override hook `CanInteract(p, out reason)`.
- `NPC` không phải one-shot. `Chest` là one-shot. Dùng property `protected virtual bool IsOneShot => false;`.

</details>

**Bài 2: refactor.** Ba class `SaveToFile`, `SaveToCloud`, `SaveToPlayerPrefs` mỗi class đều: serialize → nén → mã hóa → **ghi** → log → phát event `Saved`. Chỉ có bước "ghi" khác nhau. Refactor bằng Template Method, rồi thảo luận: Template Method hay Strategy (`ISaveStorage`) hợp hơn ở đây? Vì sao?

<details>
<summary>Xem gợi ý</summary>

Cả hai đều được. **Strategy** (inject `ISaveStorage` vào một `SaveService`) thường tốt hơn vì: đổi được lúc runtime (offline → online), test dễ, kết hợp được (ghi file **và** cloud). Template Method hợp khi các biến thể còn khác nhau ở **vài bước nữa** (cloud cần thêm bước xác thực, xử lý xung đột).

</details>

**Bài 3: kiểm tra khả năng mở rộng.** Thêm vào hệ thống kỹ năng ở mục 5: (a) kỹ năng **kênh** (channel) giữ nút để duy trì, tốn mana mỗi giây, bị ngắt nếu di chuyển; (b) quy tắc mới cho mọi kỹ năng: "đang cưỡi ngựa thì không cast". (b) dễ hay khó? (a) có vừa với khung hiện tại không, hay cần một nhánh khung khác (`ChannelAbility : Ability`)?

**Bài 4: giải bằng pattern khác.** Làm lại hệ thống kỹ năng bằng **composition**: `Ability` là một class duy nhất chứa `List<IAbilityStep>` (CheckMana, Consume, Windup, ExecuteEffect, Cooldown). So sánh với Template Method: thêm kỹ năng có quy trình *khác thường* (không gồng, gồng 2 lần) thì cách nào dễ hơn?

**Bài 5: tìm trong dự án của bạn.** Tìm các class "anh em" (cùng base hoặc cùng vai trò) có method trùng lặp tới 70–80%. Đặt chúng cạnh nhau và tô màu phần khác biệt.

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Vì nhiều class copy cùng một quy trình, bản copy lệch nhau gây bug, và đổi quy trình phải sửa mọi nơi |
| **What** | Class cha định nghĩa khung thuật toán. Class con override vài bước (abstract) hoặc hook (virtual) |
| **How** | Template method không virtual gọi các bước theo thứ tự cố định: bước chung viết sẵn, bước riêng `abstract`, điểm mở rộng `virtual` rỗng |
| **When** | Nhiều biến thể cùng quy trình, chỉ khác vài bước, cần đảm bảo quy trình luôn đúng. **Không** dùng khi khác toàn bộ thuật toán hoặc cần đổi lúc runtime |
| **Trade-off** | Được: không trùng lặp, quy trình đúng, điểm mở rộng rõ. Mất: kế thừa cứng nhắc, fragile base class, nhiều hook gây rối |
