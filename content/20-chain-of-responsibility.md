---
title: Chain of Responsibility
slug: chain-of-responsibility
kind: pattern
order: 20
stage: Chặng 5 — Bộ GoF còn lại
category: Behavioral
difficulty: 3
frequency: Trung bình
hook: Chuyển yêu cầu qua chuỗi xử lý
tagline: Chuyển yêu cầu dọc theo một chuỗi handler; mỗi handler quyết định xử lý hay chuyển tiếp.
unity: Pipeline tính sát thương, xử lý input theo lớp UI, kiểm tra điều kiện mua hàng, hệ thống buff/giáp chặn sát thương
---

# Chain of Responsibility Pattern

<div class="key-box">

**Gọi tổng đài:** nhân viên cấp 1 giải quyết được thì xong, không thì chuyển cấp 2, rồi chuyên gia. Bạn chỉ gọi **một** số.

**Trong game:** đạn trúng nhân vật thì **khiên** hấp thụ trước, **giáp** giảm phần còn lại, **bất tử** có thể chặn hẳn, cuối cùng mới tới **máu**. Mỗi lớp quyết định ăn bớt bao nhiêu và có chuyển tiếp không.

</div>

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

Hàm nhận sát thương sau vài tháng phát triển:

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

**Gãy ở đâu?**

| Vấn đề | Hậu quả |
|---|---|
| **Một hàm biết mọi quy tắc** | Item, skill, buff mới nào cũng sửa hàm này, merge conflict liên tục |
| **Thứ tự chôn trong code** | "Giáp hay khiên tính trước?" Designer phải hỏi lập trình viên |
| **Khó bật/tắt lúc chạy** | Buff "phản sát thương 5 giây" phải thêm cờ `hasThorns` |
| **Không dùng lại** | Quái khác người chơi một chút là copy cả hàm |
| **Khó test** | Test công thức giáp phải dựng cả nhân vật |

> [!NOTE]
> Mùi code: chuỗi `if` **tuần tự**, mỗi bước **có thể `return` sớm** hoặc **sửa yêu cầu cho bước sau**, và danh sách bước **thay đổi** theo item, buff.

### 2. Solution & Intent: ý tưởng giải quyết

1. Mỗi quy tắc thành **một handler**, cùng interface.
2. Các handler **nối thành chuỗi**, hoặc được pipeline gọi theo thứ tự.
3. Mỗi handler **dừng lại**, **xử lý một phần rồi chuyển tiếp**, hoặc **chỉ chuyển tiếp**.
4. Client gửi vào **đầu chuỗi**, không biết ai sẽ xử lý.

```mermaid
flowchart LR
    REQ([Damage 100]) --> I{Bất tử?}
    I -- có --> STOP1([Dừng: 0])
    I -- không --> D{Né?}
    D -- trúng né --> STOP2([Dừng: MISS])
    D -- không --> S[Khiên<br/>hấp thụ 30] -->|70| A[Giáp<br/>giảm 40%] -->|42| T[Gai<br/>phản 20%] -->|42| H[(Máu -42)]
```

**Hai phong cách chuỗi:**

| Kiểu | Ý nghĩa | Ví dụ |
|---|---|---|
| **Kinh điển (GoF)** | Chuyển tới khi **một** handler nhận, rồi **dừng** | Popup trên cùng nhận click, lớp dưới không nhận nữa |
| **Pipeline** | **Mọi** handler góp phần, có thể dừng sớm | Sát thương, middleware ASP.NET Core |

Trong game, kiểu pipeline gặp nhiều hơn.

### 3. Applicability: khi nào nên và không nên dùng

<div class="cols">
<div>

**✅ Nên dùng**

- **Nhiều object có thể xử lý**, không biết trước là ai
- **Thứ tự quan trọng**, có thể đổi lúc runtime
- Handler **thêm bớt động**: trang bị item, buff hết hạn
- **Tách người gửi khỏi người nhận** (phím "Back")

</div>
<div>

**❌ Không nên**

- Chỉ **2–3 bước cố định**: hàm tuần tự rõ hơn
- Yêu cầu **bắt buộc phải có người xử lý** mà chuỗi không đảm bảo
- Các handler phải **trao đổi với nhau**: cân nhắc Mediator

</div>
</div>

> [!TIP]
> Chỉ có giáp và khiên thì hai dòng `if` là đủ. Chain đáng giá khi item, buff **gắn thêm quy tắc lúc chạy**. Dấu hiệu: bạn bắt đầu thêm cờ `hasX` để bật/tắt một đoạn `if`.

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
| **Handler** | Khai báo cách xử lý | `IDamageModifier` |
| **Base Handler** (tùy chọn) | Giữ `next`, cài sẵn việc chuyển tiếp | `InputLayer` |
| **Concrete Handler** | Một quy tắc | `ShieldModifier`, `ArmorModifier` |
| **Client** | Lắp chuỗi, gửi yêu cầu vào đầu | `Health.TakeDamage` |

**Hai cách cài đặt chuỗi:**

- **Linked list** (GoF): handler giữ `next` và tự quyết có gọi tiếp không.
- **Danh sách do pipeline duyệt**: dễ sắp xếp, thêm bớt lúc runtime, **hay dùng trong game**.

### 5. Implementation: triển khai trong Unity

#### Yêu cầu: gói thông tin đi dọc chuỗi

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

#### Handler: interface + priority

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
> **Đừng sửa danh sách khi đang duyệt.** `ShieldModifier` tự `RemoveModifier(this)` khi hết khiên sẽ làm vòng lặp bỏ qua phần tử. Hãy đánh dấu rồi xóa sau, hoặc duyệt trên bản sao.

#### Biến thể GoF: linked list cho input UI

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

**Bước 1: liệt kê các bước** trong hàm cũ, ghi **thứ tự** và **có dừng sớm không**.

**Bước 2: tạo `DamageContext`** chứa dữ liệu các bước cần đọc/sửa, kèm cờ `Cancelled`.

**Bước 3: mỗi bước một handler.** `Priority` theo thứ tự cũ, cách nhau 10 để chèn sau này.

**Bước 4: thay hàm cũ bằng vòng lặp**, chạy test để chắc kết quả **giống hệt** trước đó.

**Bước 5: đổi cờ `hasX` thành thêm/bớt handler.** Item, buff tự `AddModifier`.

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

<details>
<summary>Vì sao cần interface và class riêng?</summary>

- **Interface `IDamageModifier`:** `Health` **không biết** có những cơ chế nào. Item từ DLC cắm vào mà không sửa `Health`.
- **Mỗi quy tắc một class:** **test riêng** được (`new ArmorModifier(stats).Modify(ctx)`), đọc danh sách theo priority là hiểu thứ tự. Lỗi "khiên tính sau giáp" chỉ cần đổi một con số.

</details>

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

#### Ví dụ thực tế 1: gợi ý theo ngữ cảnh

Bấm nút "?" thì đi qua: `TutorialHint` → `QuestHint` → `NearbyInteractableHint` → `GenericTip`. Ai có gợi ý phù hợp trước thì trả lời, `GenericTip` luôn xử lý (**handler mặc định**).

#### Ví dụ thực tế 2: bấm "Interact" khi đứng gần nhiều thứ

Theo ưu tiên: hội thoại đang mở → đối tượng nhìn thẳng (raycast) → đối tượng gần nhất trong trigger → không có gì.

#### Có sẵn trong Unity / .NET

- **uGUI**: `ExecuteEvents.ExecuteHierarchy` gửi sự kiện **lên dần** object cha tới khi có handler (event bubbling)
- **Middleware ASP.NET Core**: gọi `next()` hoặc dừng
- **`try/catch` lồng nhau**: exception đi lên tới khi gặp `catch` phù hợp

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **Tách người gửi khỏi người nhận** | **Không chắc có ai xử lý** (cần handler mặc định) |
| **Thêm, bớt, sắp xếp lúc runtime** | **Khó debug**: "ai nuốt mất sát thương?" |
| Mỗi quy tắc một class (SRP) | Thứ tự **ngầm định** qua priority |
| Cơ chế mới không sửa code cũ (OCP) | Chuỗi dài giảm nhẹ hiệu năng |
| Test từng quy tắc độc lập | Handler có thể **phụ thuộc ngầm** vào handler trước |

### 9. Common Mistakes: lỗi thường gặp

<details>
<summary>1. Quên chuyển tiếp</summary>

Trong kiểu linked list, một handler quên gọi `next.Handle()` thì cả phần sau chuỗi im lặng không chạy. ✅ Dùng base class cài sẵn việc chuyển tiếp, hoặc kiểu pipeline do vòng lặp điều khiển.

</details>

<details>
<summary>2. Không có handler cuối</summary>

Yêu cầu đi hết chuỗi mà không ai xử lý → im lặng. ✅ Thêm handler mặc định (log cảnh báo, hành vi fallback).

</details>

<details>
<summary>3. Thứ tự sai và không ai biết</summary>

Priority trùng nhau, thứ tự phụ thuộc thứ tự `AddModifier`. ✅ Dùng priority rõ ràng (hằng số có tên), sắp xếp **ổn định**, và có công cụ debug in ra chuỗi hiện tại.

</details>

<details>
<summary>4. Vòng lặp vô hạn</summary>

Gai phản sát thương, kẻ địch cũng có gai phản lại, cứ thế mãi. ✅ Đánh dấu yêu cầu (`Type.True`, `IsReflected`, độ sâu) để ngắt vòng.

</details>

<details>
<summary>5. Dùng Chain cho logic cố định</summary>

Ba bước luôn chạy theo thứ tự cố định, không bao giờ thay đổi. ✅ Gọi tuần tự ba hàm.

</details>

<details>
<summary>6. Handler sửa danh sách trong lúc duyệt</summary>

✅ Xem cảnh báo ở mục 5.

</details>

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Thể hiện ở Chain |
|---|---|
| **Single Responsibility** | Mỗi handler một quy tắc |
| **Open/Closed** | Thêm handler không sửa pipeline |
| **Loose coupling** | Người gửi không biết người nhận |
| **Dependency Inversion** | Pipeline phụ thuộc interface handler |
| **Composition over Inheritance** | **Ghép** từ handler thay cho class `ShieldedArmoredPlayer` |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

<details>
<summary>a) Kinh điển (dừng khi có người xử lý)</summary>

Và **Pipeline (mọi người góp phần)**. Xem mục 2.

</details>

<details>
<summary>b) Linked list và List + priority</summary>

Xem mục 4.

</details>

<details>
<summary>c) Chain dạng cây (bubbling)</summary>

Sự kiện đi từ lá lên gốc trong cây Composite (uGUI, DOM). Kết hợp tự nhiên với Composite.

</details>

<details>
<summary>d) Middleware với <code>next</code> delegate:</summary>

```csharp
public delegate void DamageStep(DamageContext c, System.Action next);
// Mỗi bước có thể chạy code TRƯỚC và SAU khi phần còn lại của chuỗi chạy:
DamageStep logTime = (c, next) => { var t = Time.realtimeSinceStartup; next(); Debug.Log($"took {Time.realtimeSinceStartup - t}"); };
```

Kiểu này giúp làm **"bọc quanh"** (đo thời gian, try/catch, transaction). Đây là chỗ Chain giao với Decorator.

</details>

<details>
<summary>e) Handler dạng ScriptableObject:</summary>

Pipeline sát thương là một `List<DamageModifierSO>` trong Inspector. Designer kéo thả và sắp xếp.

</details>

### 12. Related Patterns: phân biệt theo Intent

#### Chain of Responsibility vs Decorator

Dạng linked list có cấu trúc **giống nhau**, khác ở **Intent**:

| | Chain of Responsibility | Decorator |
|---|---|---|
| **Intent** | **Tìm** ai xử lý | **Thêm hành vi** |
| **Dừng giữa chừng** | Được, thường là mục đích | Không, dừng là phá hợp đồng |
| **Các node** | Độc lập, không cần biết nhau | Bọc quanh **một object cốt lõi** |
| **Có "lõi"?** | Không bắt buộc | Có |

#### Chain of Responsibility vs Observer

| | Chain | Observer |
|---|---|---|
| **Người nhận** | **Tuần tự**, có thể **dừng** | **Mọi** subscriber đều nhận |
| **Thứ tự** | Có ý nghĩa | Không nên phụ thuộc |
| **Dữ liệu** | Handler sửa cho handler sau | Chỉ nhận thông báo |

#### Các pattern khác

| Pattern | Quan hệ với Chain |
|---|---|
| **Command** | **Đóng gói** yêu cầu, Chain **định tuyến** nó: `InputCommand` đi dọc các `InputLayer` |
| **Mediator** | **Biết hết** các bên và quyết định. Trong Chain, mỗi node chỉ biết node kế |
| **Composite** | Trong cây, "node kế tiếp" thường là **cha** (event bubbling) |

### 13. Pattern Combination: kết hợp với pattern khác

| Kết hợp | Để làm gì |
|---|---|
| **+ Command** | Command đi qua chuỗi input layer |
| **+ Composite** | Sự kiện nổi bọt từ con lên cha |
| **+ Strategy** | Handler dùng strategy cho công thức giáp |
| **+ Observer** | Cuối chuỗi phát `Damaged(ctx)` cho UI, combat log |
| **+ Factory / ScriptableObject** | Dựng chuỗi từ `List<ModifierSO>` |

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

**Bài 1: tự triển khai.** **Phím ESC**: `DialogueLayer → InventoryLayer → MapLayer → PauseLayer`. Mỗi lớp chỉ xử lý khi đang mở và tự đóng. Không lớp nào mở thì mở Pause.

**Bài 2: refactor.** Đổi `TakeDamage` ở mục 1 thành pipeline. Viết test chứng minh kết quả không đổi với 5 trường hợp: bất tử, né, khiên ăn hết, khiên ăn một phần rồi giáp, sát thương True.

<details>
<summary>Xem gợi ý</summary>

`DodgeModifier` dùng `Random`. Để test được, inject `System.Func<float> random` hoặc seed `Random.InitState(42)`. Đây là lợi ích phụ của việc tách: dễ thay phụ thuộc.

</details>

**Bài 3: mở rộng.** (a) **Life Link**: chia đôi sát thương với đồng đội. (b) **Last Stand**: lần đầu máu về 0 thì giữ 1 máu, mỗi trận một lần. (c) **Combat log** chi tiết. Có phải sửa `Health` không?

<details>
<summary>Xem gợi ý</summary>

Last Stand là modifier priority cao (chạy cuối), đọc `ctx.Target.Hp` và kẹp `ctx.Amount = Hp - 1`. Combat log: đã có `ctx.Log`, cho UI nghe `Damaged`.

</details>

**Bài 4: giải cách khác.** Dùng **Decorator** (`new ArmorHealth(new ShieldHealth(baseHealth))`). Bớt khiên lúc runtime có dễ không? Dừng chuỗi khi "né" có tự nhiên không?

**Bài 5: dự án của bạn.** Tìm hàm có chuỗi `if (...) return;` dài, nhất là hàm nhiều người sửa (xem `git log`), và các cờ `bool hasX` bật một đoạn logic.

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Một hàm chứa mọi quy tắc tuần tự trở nên khổng lồ, khó mở rộng, không bật/tắt lúc chạy |
| **What** | Chuỗi handler cùng interface, mỗi handler xử lý, sửa, chuyển tiếp hoặc dừng |
| **How** | Mỗi quy tắc một class. Nối bằng `next`, hoặc `List` + priority. Context chứa dữ liệu và cờ dừng |
| **When** | Thứ tự quan trọng, handler đổi lúc chạy (buff, item, lớp UI). Không dùng cho 2–3 bước cố định |
| **Trade-off** | Được: tách rời, bật/tắt động, test riêng. Mất: khó debug, thứ tự ngầm định, có thể không ai xử lý |
