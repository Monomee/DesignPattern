---
title: Chain of Responsibility
slug: chain-of-responsibility
kind: pattern
order: 20
stage: Chặng 5 — Bộ GoF còn lại
category: Behavioral
difficulty: 3
frequency: Trung bình
tagline: Chuyển yêu cầu dọc theo một chuỗi handler; mỗi handler quyết định xử lý hay chuyển tiếp.
unity: Pipeline tính sát thương, xử lý input theo lớp UI, kiểm tra điều kiện mua hàng, hệ thống buff/giáp chặn sát thương
---

# Chain of Responsibility Pattern

> **Intent:** Tránh gắn chặt người gửi yêu cầu với người nhận, bằng cách cho **nhiều object cơ hội xử lý**. Các object được **xâu thành chuỗi**, yêu cầu được **chuyển dọc chuỗi** cho đến khi có object xử lý nó (hoặc hết chuỗi).

<div class="key-box">

**Một câu để nhớ:** *"Gọi tổng đài: nhân viên cấp 1 giải quyết được thì xong, không được thì chuyển cấp 2, rồi chuyển chuyên gia. Bạn chỉ gọi **một** số điện thoại."*

**Ẩn dụ trong game:** Một viên đạn trúng nhân vật: **khiên năng lượng** hấp thụ trước, hết khiên thì **giáp** giảm phần còn lại, rồi **buff bất tử** có thể chặn hoàn toàn, cuối cùng mới tới **máu**. Mỗi lớp quyết định ăn bớt bao nhiêu và có chuyển tiếp không.

</div>

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

Hàm nhận sát thương của nhân vật sau vài tháng phát triển:

```csharp
public void TakeDamage(DamageInfo info)
{
    if (isInvincible) return;                                   // buff bất tử
    if (info.type == DamageType.Fire && hasFireImmunity) return;
    if (dodgeChance > 0 && Random.value < dodgeChance) { ShowMiss(); return; }

    float dmg = info.amount;
    if (info.isCritical) dmg *= critMultiplier;                 // ai thêm cái này vào đây??
    if (shield > 0)
    {
        float absorbed = Mathf.Min(shield, dmg);
        shield -= absorbed; dmg -= absorbed;
        if (dmg <= 0) { PlayShieldHit(); return; }
    }
    if (info.type == DamageType.Physical) dmg *= 1f - armor / (armor + 100f);
    if (info.type == DamageType.Magic)    dmg *= 1f - magicResist / (magicResist + 100f);
    if (hasThorns) info.source?.TakeDamage(new DamageInfo(dmg * .2f, DamageType.True, this));
    if (lifeLinkPartner != null) { lifeLinkPartner.hp -= dmg / 2; dmg /= 2; }
    hp -= dmg;
    // ... 80 dòng nữa: hồi sinh, chống chết một lần, thống kê, achievement ...
}
```

**Code thông thường gãy ở đâu?**

| Vấn đề | Hậu quả thực tế |
|---|---|
| **Một hàm biết mọi quy tắc** | Mỗi cơ chế mới (item, skill, buff) đều phải sửa hàm này. Merge conflict liên tục |
| **Thứ tự bị chôn trong code** | "Giáp tính trước hay khiên tính trước?" Designer phải hỏi lập trình viên và đọc code |
| **Không bật/tắt theo runtime** | Buff thêm "phản sát thương" trong 5 giây phải thêm cờ `hasThorns` và `if` |
| **Không dùng lại** | Quái và người chơi có pipeline khác nhau một chút, phải copy cả hàm |
| **Khó test** | Muốn test riêng công thức giáp phải dựng cả nhân vật |

> [!NOTE]
> Mùi code cần nhận ra: một chuỗi `if` **tuần tự**, mỗi bước **có thể dừng sớm** (`return`) hoặc **sửa yêu cầu rồi để bước sau xử lý tiếp**, và danh sách các bước **thay đổi** theo item, buff, loại nhân vật.

### 2. Solution & Intent: ý tưởng giải quyết

1. Mỗi quy tắc thành **một handler** riêng, cùng một interface.
2. Mỗi handler **giữ tham chiếu tới handler kế tiếp** (hoặc được pipeline gọi theo thứ tự).
3. Handler nhận yêu cầu thì **xử lý và dừng**, **xử lý một phần rồi chuyển tiếp**, hoặc **chỉ chuyển tiếp**.
4. Client chỉ gửi vào **đầu chuỗi**, không biết ai sẽ xử lý.

```mermaid
flowchart LR
    REQ([Damage 100]) --> I{Bất tử?}
    I -- có --> STOP1([Dừng: 0])
    I -- không --> D{Né?}
    D -- trúng né --> STOP2([Dừng: MISS])
    D -- không --> S[Khiên<br/>hấp thụ 30] -->|70| A[Giáp<br/>giảm 40%] -->|42| T[Gai<br/>phản 20%] -->|42| H[(Máu -42)]
```

Có hai "phong cách" chuỗi, cần phân biệt rõ:

| Kiểu | Ý nghĩa | Ví dụ |
|---|---|---|
| **Kinh điển (GoF): một handler xử lý** | Chuyển cho đến khi **một** handler nhận xử lý, rồi **dừng** | Input: popup trên cùng nhận click thì các lớp dưới không nhận nữa |
| **Pipeline: mọi handler đều góp phần** | Mỗi handler **biến đổi** yêu cầu rồi chuyển tiếp; có thể dừng sớm | Pipeline sát thương, middleware ASP.NET Core |

Cả hai đều được gọi là Chain of Responsibility. Kiểu pipeline gặp nhiều hơn trong game.

### 3. Applicability: khi nào nên và không nên dùng

**✅ Nên dùng khi:**

- Có **nhiều object có thể xử lý** một yêu cầu, và **không biết trước** ai sẽ xử lý.
- Cần xử lý theo **thứ tự xác định**, và thứ tự có thể **thay đổi lúc runtime** (thêm buff, item).
- Tập handler **thay đổi động** (trang bị, tháo item; buff hết hạn).
- Muốn **tách người gửi khỏi người nhận** (UI gửi "Back" mà không biết màn hình nào xử lý).

**❌ Không nên dùng khi:**

- Chỉ có **2–3 bước cố định** không bao giờ đổi. Một hàm tuần tự rõ ràng hơn.
- **Mọi yêu cầu phải được xử lý chắc chắn** mà chuỗi không đảm bảo được (cần handler mặc định cuối chuỗi).
- Handler cần **trao đổi với nhau** phức tạp, không chỉ tuần tự (khi đó cân nhắc Mediator).

> [!TIP]
> **"Chỉ có 2 điều kiện (giáp và khiên) thì có cần Chain không?"** Không. Hai dòng `if` là đủ. Chain trả giá khi **danh sách bước biến động**: khi item, buff, skill có thể **gắn thêm** quy tắc vào pipeline lúc chạy. Dấu hiệu: bạn bắt đầu thêm cờ `hasX` vào nhân vật để bật/tắt một đoạn `if`.

---

## Giai đoạn 2 — How

### 4. Structure: cấu trúc tổng quát

```mermaid
classDiagram
    class IHandler {
        <<interface>>
        +SetNext(IHandler) IHandler
        +Handle(Request)
    }
    class BaseHandler {
        <<abstract>>
        -IHandler next
        +SetNext(IHandler) IHandler
        +Handle(Request)
    }
    class ConcreteHandlerA {
        +Handle(Request)
    }
    class ConcreteHandlerB {
        +Handle(Request)
    }
    class Client
    Client --> IHandler : gửi vào đầu chuỗi
    IHandler <|.. BaseHandler
    BaseHandler <|-- ConcreteHandlerA
    BaseHandler <|-- ConcreteHandlerB
    BaseHandler o--> IHandler : next
    note for ConcreteHandlerA "Handle(req) {\n  if (CanHandle(req)) { ...; return; }\n  base.Handle(req); // chuyển tiếp\n}"
```

| Vai trò | Trách nhiệm | Trong ví dụ |
|---|---|---|
| **Handler** (interface) | Khai báo cách xử lý (và cách nối) | `IDamageModifier` |
| **Base Handler** (tùy chọn) | Lưu `next`, cài sẵn hành vi "chuyển tiếp" | `DamageModifierBase` |
| **Concrete Handler** | Một quy tắc: xử lý, sửa, hoặc chuyển tiếp | `ShieldModifier`, `ArmorModifier` |
| **Client** | Lắp chuỗi và gửi yêu cầu vào đầu chuỗi | `Health.TakeDamage` |

Có hai cách cài đặt "chuỗi":

- **Linked list** (GoF): mỗi handler giữ `next` và tự gọi `next.Handle()`. Handler tự quyết định có chuyển tiếp không.
- **Danh sách do pipeline điều khiển**: pipeline duyệt `List<Handler>` theo thứ tự; handler trả về "dừng" hoặc "tiếp tục". Dễ sắp xếp, thêm, bớt lúc runtime, nên **thường được ưa chuộng trong game**.

### 5. Implementation: triển khai trong Unity

#### Yêu cầu: gói thông tin chuyển dọc chuỗi

```csharp
public enum DamageType { Physical, Magic, Fire, True }

public class DamageContext            // class (tham chiếu) để handler sửa được
{
    public float Amount;
    public DamageType Type;
    public bool IsCritical;
    public GameObject Source;
    public Health Target;
    public bool Cancelled;            // một handler có thể chặn hoàn toàn
    public readonly List<string> Log = new();   // debug: ai đã làm gì
}
```

#### Handler: interface + priority để sắp thứ tự

```csharp
public interface IDamageModifier
{
    int Priority { get; }             // nhỏ chạy trước
    void Modify(DamageContext ctx);
}

public class InvulnerableModifier : IDamageModifier
{
    public int Priority => 0;
    public void Modify(DamageContext c) { c.Cancelled = true; c.Log.Add("Bất tử: chặn"); }
}

public class DodgeModifier : IDamageModifier
{
    private readonly float _chance;
    public DodgeModifier(float chance) => _chance = chance;
    public int Priority => 10;
    public void Modify(DamageContext c)
    {
        if (c.Type == DamageType.True || Random.value >= _chance) return;
        c.Cancelled = true; c.Log.Add("Né");
    }
}

public class ShieldModifier : IDamageModifier
{
    public float Shield;
    public ShieldModifier(float s) => Shield = s;
    public int Priority => 20;
    public void Modify(DamageContext c)
    {
        float absorbed = Mathf.Min(Shield, c.Amount);
        Shield -= absorbed; c.Amount -= absorbed;
        c.Log.Add($"Khiên hấp thụ {absorbed:0}");
        if (c.Amount <= 0) c.Cancelled = true;          // ăn hết thì dừng chuỗi
    }
}

public class ArmorModifier : IDamageModifier
{
    private readonly Stats _stats;
    public ArmorModifier(Stats s) => _stats = s;
    public int Priority => 30;
    public void Modify(DamageContext c)
    {
        float def = c.Type switch { DamageType.Physical => _stats.Armor, DamageType.Magic => _stats.MagicResist, _ => 0 };
        float before = c.Amount;
        c.Amount *= 100f / (100f + def);
        c.Log.Add($"Giáp {def}: {before:0} → {c.Amount:0}");
    }
}

public class ThornsModifier : IDamageModifier
{
    public int Priority => 90;        // chạy cuối, sau khi đã biết sát thương thực
    public void Modify(DamageContext c)
    {
        if (c.Source != null && c.Source.TryGetComponent(out Health h) && c.Type != DamageType.True)
            h.TakeDamage(new DamageContext { Amount = c.Amount * .2f, Type = DamageType.True, Target = h });
        // True damage không bị phản lại → tránh hai người có Gai phản nhau vô hạn
    }
}
```

#### Pipeline: lắp chuỗi động

```csharp
public class Health : MonoBehaviour
{
    [SerializeField] private float maxHp = 100;
    public float Hp { get; private set; }
    public event System.Action<DamageContext> Damaged;

    private readonly List<IDamageModifier> _chain = new();

    void Awake() => Hp = maxHp;

    public void AddModifier(IDamageModifier m)
    {
        _chain.Add(m);
        _chain.Sort((a, b) => a.Priority.CompareTo(b.Priority));
    }
    public void RemoveModifier(IDamageModifier m) => _chain.Remove(m);

    public void TakeDamage(DamageContext ctx)
    {
        ctx.Target = this;
        for (int i = 0; i < _chain.Count && !ctx.Cancelled; i++)
            _chain[i].Modify(ctx);                     // mỗi handler xử lý rồi "chuyển tiếp" bằng vòng lặp

        if (ctx.Cancelled) return;
        Hp = Mathf.Max(0, Hp - ctx.Amount);
        Damaged?.Invoke(ctx);
    }
}
```

Item và buff tự cắm vào chuỗi:

```csharp
public class ShieldPotion : MonoBehaviour
{
    public void Use(Health target) => StartCoroutine(Run(target));
    private IEnumerator Run(Health target)
    {
        var shield = new ShieldModifier(50);
        target.AddModifier(shield);                // cắm vào chuỗi
        yield return new WaitForSeconds(10);
        target.RemoveModifier(shield);             // rút ra
    }
}
```

> [!WARNING]
> **Sửa danh sách trong lúc đang duyệt** (VD: `ShieldModifier` tự `RemoveModifier(this)` khi hết khiên) sẽ làm vòng lặp bỏ qua phần tử hoặc lỗi chỉ số. Hãy đánh dấu để xóa sau khi duyệt xong, hoặc duyệt trên một bản sao. Đây là lỗi kinh điển của mọi hệ thống "danh sách listener/handler động".

#### Biến thể GoF: linked list cho xử lý input UI

```csharp
public abstract class InputLayer
{
    private InputLayer _next;
    public InputLayer SetNext(InputLayer n) { _next = n; return n; }   // trả về n để nối kiểu fluent
    public void Handle(InputCommand cmd)
    {
        if (!TryHandle(cmd)) _next?.Handle(cmd);   // không xử lý được thì chuyển tiếp
    }
    protected abstract bool TryHandle(InputCommand cmd);
}

public class ModalPopupLayer : InputLayer { protected override bool TryHandle(InputCommand c) => PopupStack.Count > 0 && PopupStack.Top.Handle(c); }
public class PauseMenuLayer  : InputLayer { protected override bool TryHandle(InputCommand c) => PauseMenu.IsOpen && PauseMenu.Handle(c); }
public class GameplayLayer   : InputLayer { protected override bool TryHandle(InputCommand c) { Player.Handle(c); return true; } }

// Lắp: popup → pause → gameplay
var root = new ModalPopupLayer();
root.SetNext(new PauseMenuLayer()).SetNext(new GameplayLayer());
// Nhấn ESC: có popup thì đóng popup; không thì mở hoặc đóng pause; nếu không thì gameplay xử lý.
```

### 6. Refactoring: từ hàm `if` khổng lồ sang Chain

**Bước 1: liệt kê các bước** trong hàm hiện tại, ghi rõ **thứ tự** và **có dừng sớm không**.

**Bước 2: tạo đối tượng yêu cầu** (`DamageContext`) chứa mọi dữ liệu các bước cần đọc/sửa, kèm cờ `Cancelled`.

**Bước 3: trích từng bước thành một handler**, mỗi handler một class, cùng interface. Gán `Priority` theo thứ tự cũ (cách nhau 10 để chèn sau này).

**Bước 4: thay hàm cũ bằng vòng lặp pipeline.** Chạy lại test để chắc kết quả **giống hệt** trước khi refactor.

**Bước 5: chuyển cờ `hasX` thành việc thêm hoặc bớt handler.** Item/buff tự `AddModifier`, không còn cờ trên nhân vật.

<div class="ba">
<div class="before">
<div class="ba-title">Before: một hàm 150 dòng, mọi cơ chế là một if</div>

```csharp
public void TakeDamage(DamageInfo info) {
  if (isInvincible) return;
  if (hasFireImmunity && ...) return;
  if (Random.value < dodge) return;
  if (shield > 0) { ... }
  dmg *= armorFactor;
  if (hasThorns) { ... }
  if (lifeLinkPartner != null) { ... }
  hp -= dmg;
}
// thêm cơ chế = sửa hàm này + thêm cờ
```

</div>
<div class="after">
<div class="ba-title">After: chuỗi handler, cơ chế tự cắm vào</div>

```csharp
public void TakeDamage(DamageContext c) {
  foreach (var m in _chain) {
    m.Modify(c);
    if (c.Cancelled) return;
  }
  Hp -= c.Amount;
}
// cơ chế mới = 1 class IDamageModifier
// item: target.AddModifier(new X())
```

</div>
</div>

> **Vì sao cần interface `IDamageModifier`?** Để `Health` **không biết** có những cơ chế nào. Item từ DLC, skill từ hệ thống khác đều cắm vào được mà không sửa `Health`.

> **Vì sao tách mỗi quy tắc thành một class?** Mỗi class **test riêng** được (`new ArmorModifier(stats).Modify(ctx)` rồi kiểm tra `ctx.Amount`). Designer đọc **danh sách handler theo priority** là hiểu thứ tự tính. Bug "khiên tính sau giáp" chỉ cần đổi một con số.

### 7. Examples: ví dụ minh họa

#### Ví dụ cơ bản: kiểm tra điều kiện mua hàng

```csharp
public abstract class PurchaseCheck
{
    private PurchaseCheck _next;
    public PurchaseCheck Then(PurchaseCheck n) { _next = n; return n; }
    public string Validate(Player p, ShopItem item) => Check(p, item) ?? _next?.Validate(p, item);   // null = qua
    protected abstract string Check(Player p, ShopItem i);
}
public class LevelCheck : PurchaseCheck { protected override string Check(Player p, ShopItem i) => p.Level < i.RequiredLevel ? $"Cần cấp {i.RequiredLevel}" : null; }
public class GoldCheck  : PurchaseCheck { protected override string Check(Player p, ShopItem i) => p.Gold < i.Price ? "Không đủ vàng" : null; }
public class BagCheck   : PurchaseCheck { protected override string Check(Player p, ShopItem i) => p.Bag.IsFull ? "Túi đầy" : null; }

var chain = new LevelCheck(); chain.Then(new GoldCheck()).Then(new BagCheck());
string error = chain.Validate(player, sword);   // null = mua được; ngược lại là lý do đầu tiên
```

#### Ví dụ thực tế 1: hệ thống hint (gợi ý) theo ngữ cảnh

Người chơi bấm nút "?" để xin gợi ý. Chuỗi: `TutorialHint` (đang ở tutorial?) → `QuestHint` (có quest đang theo dõi?) → `NearbyInteractableHint` (có NPC hoặc rương gần?) → `GenericTip` (mẹo ngẫu nhiên, luôn xử lý, đóng vai **handler mặc định**). Handler đầu tiên có gợi ý phù hợp sẽ trả lời.

#### Ví dụ thực tế 2: phân giải hành động khi bấm "Interact"

Nhân vật đứng gần cửa, NPC và rương cùng lúc. Chuỗi xử lý theo ưu tiên: hội thoại đang mở → đối tượng được nhìn thẳng (raycast) → đối tượng gần nhất trong vùng trigger → không có gì.

#### Chain of Responsibility có sẵn trong Unity / .NET

- **EventSystem của uGUI**: `ExecuteEvents.ExecuteHierarchy` gửi sự kiện từ object được click **lên dần** các object cha cho tới khi có object có handler phù hợp (event bubbling).
- **Middleware ASP.NET Core**: mỗi middleware gọi `next()` hoặc dừng (short-circuit).
- **`try/catch` lồng nhau**: exception được chuyển lên các stack frame cho tới khi gặp `catch` phù hợp.

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **Tách người gửi khỏi người nhận** | **Không đảm bảo** yêu cầu được xử lý (cần handler mặc định) |
| **Thêm, bớt, sắp xếp handler lúc runtime** | **Khó debug**: "ai đã nuốt mất sát thương?" (cần log trong context) |
| **Single Responsibility**: mỗi quy tắc một class | Thứ tự là **ngầm định** (priority), dễ sai khi nhiều người thêm |
| **Open/Closed**: cơ chế mới không sửa code cũ | Chuỗi dài làm **hiệu năng** giảm nhẹ (gọi ảo, vòng lặp) |
| Test từng quy tắc độc lập | Handler có thể **phụ thuộc ngầm** vào việc handler khác đã chạy trước |

### 9. Common Mistakes: lỗi thường gặp

**❌ 1. Quên chuyển tiếp.** Trong kiểu linked list, một handler quên gọi `next.Handle()` thì cả phần sau chuỗi im lặng không chạy. ✅ Dùng base class cài sẵn việc chuyển tiếp, hoặc kiểu pipeline do vòng lặp điều khiển.

**❌ 2. Không có handler cuối.** Yêu cầu đi hết chuỗi mà không ai xử lý → im lặng. ✅ Thêm handler mặc định (log cảnh báo, hành vi fallback).

**❌ 3. Thứ tự sai và không ai biết.** Priority trùng nhau, thứ tự phụ thuộc thứ tự `AddModifier`. ✅ Dùng priority rõ ràng (hằng số có tên), sắp xếp **ổn định**, và có công cụ debug in ra chuỗi hiện tại.

**❌ 4. Vòng lặp vô hạn.** Gai phản sát thương, kẻ địch cũng có gai phản lại, cứ thế mãi. ✅ Đánh dấu yêu cầu (`Type.True`, `IsReflected`, độ sâu) để ngắt vòng.

**❌ 5. Dùng Chain cho logic cố định.** Ba bước luôn chạy theo thứ tự cố định, không bao giờ thay đổi. ✅ Gọi tuần tự ba hàm.

**❌ 6. Handler sửa danh sách trong lúc duyệt.** ✅ Xem cảnh báo ở mục 5.

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Chain thể hiện nó thế nào |
|---|---|
| **Single Responsibility (S)** | Mỗi handler một quy tắc |
| **Open/Closed (O)** | Thêm handler mà không sửa pipeline |
| **Loose coupling** | Người gửi không biết người nhận |
| **Dependency Inversion (D)** | Pipeline phụ thuộc interface handler |
| **Composition over Inheritance** | Hành vi nhận sát thương được **ghép** từ các handler, không phải từ cây kế thừa `ShieldedArmoredPlayer` |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

**a) Kinh điển (dừng khi có người xử lý)** và **Pipeline (mọi người góp phần)**. Xem mục 2.

**b) Linked list và List + priority.** Xem mục 4.

**c) Chain dạng cây (bubbling).** Sự kiện đi từ lá lên gốc trong cây Composite (uGUI, DOM). Kết hợp tự nhiên với Composite.

**d) Middleware với `next` delegate:**

```csharp
public delegate void DamageStep(DamageContext c, System.Action next);
// Mỗi bước có thể chạy code TRƯỚC và SAU khi phần còn lại của chuỗi chạy:
DamageStep logTime = (c, next) => { var t = Time.realtimeSinceStartup; next(); Debug.Log($"took {Time.realtimeSinceStartup - t}"); };
```

Kiểu này giúp làm **"bọc quanh"** (đo thời gian, try/catch, transaction). Đây là chỗ Chain giao với Decorator.

**e) Handler dạng ScriptableObject:** pipeline sát thương là một `List<DamageModifierSO>` trong Inspector. Designer kéo thả và sắp xếp.

### 12. Related Patterns: phân biệt theo Intent

#### Chain of Responsibility vs Decorator (so sánh chi tiết)

Cấu trúc linked list của cả hai **giống nhau**: mỗi node giữ tham chiếu tới node kế tiếp có cùng interface.

| Tiêu chí | Chain of Responsibility | Decorator |
|---|---|---|
| **Intent** | **Tìm** (các) handler xử lý yêu cầu; có thể **dừng giữa chừng** | **Thêm hành vi** cho object; **luôn** gọi tới object bên trong |
| **Dừng chuỗi** | Được phép, thường là mục đích chính | Không: decorator dừng thì object gốc không chạy, phá hợp đồng |
| **Các node độc lập?** | Handler thường độc lập, không cần biết nhau | Decorator bọc **một object cốt lõi** có ý nghĩa riêng |
| **Có "lõi" không?** | Không bắt buộc | Có: component gốc ở trong cùng |

#### Chain of Responsibility vs Command

Command **đóng gói yêu cầu** thành object; Chain **định tuyến** yêu cầu đó. Hay đi cùng nhau: `InputCommand` được gửi dọc chuỗi `InputLayer`.

#### Chain of Responsibility vs Observer

| | Chain | Observer |
|---|---|---|
| **Số người nhận** | Đi **tuần tự**, có thể **dừng** khi một người xử lý | **Mọi** subscriber đều nhận, không ai chặn được ai |
| **Thứ tự** | Có ý nghĩa | Thường không đảm bảo, không nên phụ thuộc |
| **Sửa dữ liệu** | Handler sửa yêu cầu cho handler sau | Subscriber chỉ nhận thông báo |

#### Chain of Responsibility vs Mediator

Mediator **biết hết** các bên và **quyết định** gửi cho ai. Chain thì **không ai biết toàn cục**, mỗi node chỉ biết node kế.

#### Chain of Responsibility + Composite

Trong cây Composite, "node kế tiếp" thường là **cha** của node hiện tại (event bubbling trong UI).

### 13. Pattern Combination: kết hợp với pattern khác

- **Chain + Command:** command đi qua chuỗi handler (input layers, undo stack).
- **Chain + Composite:** bubbling sự kiện từ con lên cha.
- **Chain + Strategy:** mỗi handler có thể dùng strategy cho công thức (công thức giáp tuyến tính hoặc giảm dần).
- **Chain + Observer:** cuối chuỗi phát event `Damaged(ctx)`, UI hiện số sát thương và log chi tiết.
- **Chain + Factory / ScriptableObject:** dựng chuỗi từ dữ liệu (`List<ModifierSO>`), mỗi SO là factory tạo handler runtime.

```mermaid
flowchart LR
    HIT([Va chạm đạn]) --> CTX[DamageContext]
    CTX --> CH
    subgraph CH["Chuỗi modifier (sắp theo priority)"]
        direction LR
        I[Invulnerable 0] --> D[Dodge 10] --> S[Shield 20] --> A[Armor 30] --> T[Thorns 90]
    end
    CH --> HP[(Hp -= amount)]
    HP --> EV{{"event Damaged<br/>(Observer)"}}
    EV --> UI[Số sát thương nổi]
    EV --> LOG[Combat log]
    ITEM[Item / Buff] -. AddModifier .-> CH
```

---

## Bài tập thực hành

**Bài 1: tự triển khai.** Viết hệ thống **xử lý phím ESC** cho game: chuỗi `DialogueLayer → InventoryLayer → MapLayer → PauseLayer`. Mỗi lớp chỉ xử lý khi đang mở và đóng chính nó. Nếu không lớp nào mở thì mở Pause. Không nhìn code mẫu.

**Bài 2: refactor.** Refactor hàm `TakeDamage` ở mục 1 thành pipeline. Viết test (Unity Test Framework) chứng minh kết quả trước và sau refactor giống nhau với 5 trường hợp: bất tử, né, khiên ăn hết, khiên ăn một phần rồi giáp, sát thương True.

<details>
<summary>Xem gợi ý</summary>

`DodgeModifier` dùng `Random`. Để test được, inject `System.Func<float> random` hoặc seed `Random.InitState(42)`. Đây là lợi ích phụ của việc tách: dễ thay phụ thuộc.

</details>

**Bài 3: kiểm tra khả năng mở rộng.** Thêm cơ chế: (a) **Life Link**: chia đôi sát thương với đồng đội; (b) **Last Stand**: lần đầu tiên máu về 0 thì giữ lại 1 máu (mỗi trận một lần); (c) **Combat log** hiện chi tiết từng bước. Có phải sửa `Health` không? Last Stand nên là modifier hay xử lý sau chuỗi?

<details>
<summary>Xem gợi ý</summary>

Last Stand cần biết **máu hiện tại**, nên nó là modifier priority cao (chạy cuối), đọc `ctx.Target.Hp` và kẹp `ctx.Amount = Hp - 1`. Combat log: đã có `ctx.Log`, cho UI subscribe `Damaged`.

</details>

**Bài 4: giải bằng cách khác.** Giải pipeline sát thương bằng **Decorator** (`new ArmorHealth(new ShieldHealth(baseHealth))`). Thêm hoặc bớt khiên lúc runtime khó hay dễ? Dừng chuỗi khi "né" có tự nhiên không?

**Bài 5: tìm trong dự án của bạn.** Tìm hàm có chuỗi `if (...) return;` dài, đặc biệt những hàm bị nhiều người sửa (xem `git log` file đó). Tìm các cờ `bool hasX` trên nhân vật dùng để bật một đoạn logic.

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Vì một hàm chứa mọi quy tắc xử lý tuần tự trở nên khổng lồ, khó mở rộng, không bật/tắt được lúc chạy |
| **What** | Chuỗi các handler cùng interface; yêu cầu chuyển dọc chuỗi, mỗi handler xử lý, sửa, chuyển tiếp hoặc dừng |
| **How** | Mỗi quy tắc một class; nối bằng `next` (linked list) hoặc `List` + priority do pipeline duyệt; context chứa dữ liệu và cờ dừng |
| **When** | Nhiều handler tiềm năng, thứ tự quan trọng, tập handler thay đổi lúc chạy (buff, item, lớp UI). **Không** dùng cho 2–3 bước cố định |
| **Trade-off** | Được: tách rời, mở rộng, bật/tắt động, test riêng. Mất: khó debug, thứ tự ngầm định, có thể không ai xử lý |
