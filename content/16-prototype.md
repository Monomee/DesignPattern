---
title: Prototype
slug: prototype
kind: pattern
order: 16
stage: Chặng 4 — Tổ chức hệ thống lớn
category: Creational
difficulty: 2
frequency: Rất cao (qua Instantiate)
hook: Tạo mới bằng cách sao chép mẫu
tagline: Tạo object mới bằng cách sao chép (clone) một object mẫu có sẵn, thay vì khởi tạo từ đầu.
unity: Instantiate(prefab), prefab variant, clone ScriptableObject lúc runtime, nhân bản enemy đã cấu hình, copy-paste trong level editor
---

# Prototype Pattern

<div class="key-box">

**Đừng xây lại từ đầu, hãy photocopy bản mẫu.** Mẫu đã cấu hình kỹ, mỗi bản copy chỉ chỉnh vài chi tiết.

**Ví dụ đời thường:** tế bào không lắp tế bào mới từ phân tử. Nó **tự nhân bản**, rồi mỗi bản phát triển riêng.

</div>

> [!IMPORTANT]
> **Bạn đã dùng Prototype hàng nghìn lần.** `Instantiate(prefab)` **chính là Prototype**: prefab là mẫu, `Instantiate` là `Clone()`. Bài này giúp bạn dùng nó có ý thức, và tự làm cho class C# thuần.

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

**Tình huống 1: enemy thay đổi lúc runtime.** Chế độ *Nemesis*: enemy giết được người chơi thì **thăng cấp** (thêm máu, kỹ năng, đổi tên). Màn sau cần **5 bản sao** của chính nó:

```csharp
// ❌ Không thể dùng prefab: con nemesis là kết quả của runtime, không có prefab nào như vậy
var copy = new Enemy();
copy.name = nemesis.name;
copy.maxHp = nemesis.maxHp;
copy.hp = nemesis.maxHp;
copy.damage = nemesis.damage;
copy.skills = nemesis.skills;              // ⚠️ copy tham chiếu list → hai con dùng CHUNG một list!
copy.tint = nemesis.tint;
copy.title = nemesis.title;
// ...và 20 field nữa. Có field private không truy cập được. Thêm field mới thì quên copy.
```

**Tình huống 2: "Sao chép build".** Kiếm lửa +3 có affix, socket, gem. Người chơi muốn thử biến thể mà không hỏng bản gốc.

**Gãy ở đâu?**

| Vấn đề | Hậu quả |
|---|---|
| **Bên ngoài phải biết mọi field** | Field private không copy được, hoặc phải lộ ra public |
| **Quên field mới** | Thêm `critChance`, bản sao có crit = 0 |
| **Shallow copy vô tình** | Hai bản **chung ruột**, sửa bên này đổi bên kia |
| **Phải biết class cụ thể** | Copy một `IItem` mà không biết là `Sword` hay `Bow`? `new ???()` |
| **Khởi tạo tốn kém** | Copy từ bản đã khởi tạo nhanh hơn nhiều |

> [!NOTE]
> Mùi code: **copy từng field từ bên ngoài class**, hoặc cần tạo object **giống một object có sẵn** mà **không biết class** của nó.

### 2. Solution & Intent: ý tưởng giải quyết

1. Object **tự sao chép**: thêm method `Clone()`.
2. Nó **tự biết** mọi field (kể cả private) và **tự quyết** field nào copy nông, field nào copy sâu.
3. Client gọi `prototype.Clone()`, **không cần biết class cụ thể**.
4. (Tùy chọn) **Registry** giữ các mẫu có tên.

```mermaid
flowchart LR
    P["🧬 Prototype<br/>Gorbak (đã thăng cấp)"] -- "Clone()" --> C1["Bản sao 1"]
    P -- "Clone()" --> C2["Bản sao 2"]
    P -- "Clone()" --> C3["Bản sao 3"]
    C2 -. "chỉnh: tên, vị trí" .-> C2b["Gorbak #2 ở cổng Bắc"]
    R[(Prototype Registry<br/>'goblin' · 'orc_elite' · 'nemesis_01')] -. "Get(id).Clone()" .-> C1
```

**Bản chất:** thay **"tạo từ class"** bằng **"tạo từ instance"**.

### 3. Applicability: khi nào nên và không nên dùng

<div class="cols">
<div>

**✅ Nên dùng**

- Tạo object **giống một object có sẵn**, đã đổi lúc runtime
- Không được phụ thuộc class cụ thể (chỉ biết `IItem`)
- **Khởi tạo tốn kém**, copy thì rẻ
- **Nhiều biến thể khác nhau chút ít**, thay cho hàng chục class con
- Cần **bản nháp**: thử build, AI mô phỏng nước đi

</div>
<div>

**❌ Không nên**

- Object đơn giản, constructor đã dễ
- Có **tham chiếu vòng phức tạp** hoặc giữ **tài nguyên không copy được** (file, socket)
- **GameObject đã có prefab**: cứ dùng `Instantiate`

</div>
</div>

> [!TIP]
> GameObject thì bạn **đã dùng Prototype** qua prefab. Class C# thuần chỉ cần `Clone()` khi phải copy *object đã đổi lúc runtime*. Tạo từ cấu hình tĩnh thì constructor hoặc ScriptableObject là đủ.

---

## Giai đoạn 2 — How

### 4. Structure: cấu trúc tổng quát

```mermaid
classDiagram
    class IPrototype {
        <<interface>>
        +Clone() IPrototype
    }
    class ConcretePrototypeA {
        -field1
        -List children
        +Clone() IPrototype
    }
    class ConcretePrototypeB {
        -field2
        +Clone() IPrototype
    }
    class PrototypeRegistry {
        -Dictionary~string, IPrototype~ items
        +Register(id, IPrototype p)
        +Create(id) IPrototype
    }
    class Client
    IPrototype <|.. ConcretePrototypeA
    IPrototype <|.. ConcretePrototypeB
    PrototypeRegistry o--> IPrototype
    Client --> IPrototype : Clone()
    Client --> PrototypeRegistry
```

| Vai trò | Trách nhiệm | Trong ví dụ |
|---|---|---|
| **Prototype** | Khai báo `Clone()` | `IPrototype<T>` |
| **Concrete Prototype** | Cài đặt `Clone()`, **tự quyết copy nông hay sâu** | `EnemyData`, `Skill` |
| **Registry** (tùy chọn) | Lưu mẫu theo key, trả bản clone | `PrototypeRegistry<T>` |
| **Client** | Tạo object mới bằng `Clone()` | `NemesisSpawner` |

#### Shallow copy vs Deep copy: khái niệm quan trọng nhất

```mermaid
flowchart TB
    subgraph S["Shallow copy (MemberwiseClone)"]
        A1[Gốc] --> L1[(List skills)]
        B1[Bản sao] --> L1
    end
    subgraph D["Deep copy"]
        A2[Gốc] --> L2[(List skills)]
        B2[Bản sao] --> L3[(List skills — bản riêng)]
    end
```

| | Shallow copy | Deep copy |
|---|---|---|
| **`int`, `float`, `struct`, `enum`** | Copy giá trị ✅ | Copy giá trị ✅ |
| **`string`** | Chung tham chiếu, **an toàn** vì bất biến ✅ | Như shallow ✅ |
| **`List`, `class`, mảng** | **Dùng chung** ⚠️ | **Bản riêng** ✅ |
| **Asset Unity** (`Sprite`, `AudioClip`) | Dùng chung, thường **đúng ý bạn** ✅ | Thường **không nên** ❌ |

> [!WARNING]
> **Không có "luôn deep copy".** Phải quyết định **từng field**: skill của riêng enemy thì deep, `Sprite icon` dùng chung thì shallow. Vì vậy `Clone()` phải nằm **trong** class.

### 5. Implementation: triển khai trong Unity

#### A. Class C# thuần (dữ liệu runtime)

```csharp
public interface IPrototype<out T> { T Clone(); }

[System.Serializable]
public class Skill : IPrototype<Skill>
{
    public string id;
    public int level;
    public float cooldown;
    public Skill Clone() => (Skill)MemberwiseClone();   // chỉ có field giá trị/string → shallow là đủ
}

[System.Serializable]
public class EnemyData : IPrototype<EnemyData>
{
    public string displayName;
    public string title;
    public int maxHp, damage;
    public Color tint;
    public Sprite portrait;                       // asset dùng chung → copy tham chiếu (shallow) là ĐÚNG
    public List<Skill> skills = new();            // của riêng mỗi enemy → phải DEEP copy
    private int _killCount;                       // private: chỉ class này copy được

    public EnemyData Clone()
    {
        var copy = (EnemyData)MemberwiseClone();  // 1. shallow copy toàn bộ (kể cả field private)
        copy.skills = new List<Skill>(skills.Count);
        foreach (var s in skills) copy.skills.Add(s.Clone());   // 2. deep copy những gì cần tách riêng
        return copy;
    }

    public void Promote(string newTitle)          // thăng cấp nemesis
    {
        title = newTitle; maxHp = Mathf.RoundToInt(maxHp * 1.5f); damage += 5; _killCount++;
        skills.Add(new Skill { id = "enrage", level = 1, cooldown = 20 });
    }
}
```

```csharp
// Client
public class NemesisSpawner : MonoBehaviour
{
    [SerializeField] private EnemyView enemyPrefab;   // GameObject: dùng Instantiate (Prototype của Unity)

    public void SpawnClones(EnemyData nemesis, Vector3[] points)
    {
        for (int i = 0; i < points.Length; i++)
        {
            var data = nemesis.Clone();                         // Prototype cho dữ liệu
            data.displayName = $"{nemesis.displayName} #{i + 2}";
            var view = Instantiate(enemyPrefab, points[i], Quaternion.identity);   // Prototype cho GameObject
            view.Bind(data);
        }
    }
}
```

> [!NOTE]
> `MemberwiseClone()` có sẵn trong `System.Object`: shallow copy nhanh, copy **mọi field** kể cả private, **không gọi constructor**. Dùng làm bước 1, rồi sửa lại field cần deep copy.

#### B. `Instantiate`: Prototype có sẵn của Unity

```csharp
// Clone một prefab (asset)
var goblin = Instantiate(goblinPrefab, pos, rot);

// Clone một object ĐANG CÓ trong scene, kèm mọi thay đổi runtime của nó!
var twin = Instantiate(existingGoblin.gameObject, pos + Vector3.right * 2, rot);
// twin có cùng HP hiện tại, cùng material đã đổi màu, cùng component đã AddComponent…
// (các field được Unity serialize sẽ được copy; field không serialize sẽ là giá trị mặc định)
```

| `Instantiate` copy gì? | |
|---|---|
| Hierarchy con, mọi component | ✅ |
| **Field được serialize** (public, `[SerializeField]`) | ✅ giá trị *hiện tại* |
| Field private không `[SerializeField]`, property tự động | ❌ về mặc định |
| Tham chiếu tới object **bên trong** hierarchy | ✅ **chuyển sang** object tương ứng trong bản clone |
| Tham chiếu ra **bên ngoài** (asset, object khác) | Giữ nguyên (shallow) |
| Coroutine đang chạy, `Invoke` đã hẹn | ❌ |

#### C. Clone ScriptableObject lúc runtime

```csharp
public class EnemyRuntime : MonoBehaviour
{
    [SerializeField] private EnemyStatsSO statsAsset;   // asset gốc trong project
    private EnemyStatsSO _stats;                         // bản sao riêng

    void Awake()
    {
        _stats = Instantiate(statsAsset);   // clone SO → sửa thoải mái mà không đụng asset gốc
        _stats.maxHp *= DifficultyScale();
    }
    void OnDestroy() => Destroy(_stats);    // SO clone lúc runtime nên được hủy để tránh leak
}
```

> [!CAUTION]
> **Lỗi kinh điển:** sửa thẳng `statsAsset.maxHp = 999` khi Play trong Editor. Thay đổi **còn nguyên trong asset** sau khi thoát Play Mode, còn bản build thì không lưu. Luôn **clone SO** nếu cần sửa lúc runtime.

#### D. Prototype Registry

```csharp
public class PrototypeRegistry<T> where T : class, IPrototype<T>
{
    private readonly Dictionary<string, T> _protos = new();
    public void Register(string id, T proto) => _protos[id] = proto;
    public T Create(string id) => _protos.TryGetValue(id, out var p) ? p.Clone() : null;
}

// Khởi tạo một lần (từ JSON, SO, hoặc code)
var enemies = new PrototypeRegistry<EnemyData>();
enemies.Register("goblin", new EnemyData { displayName = "Goblin", maxHp = 30, damage = 4 });
enemies.Register("goblin_shaman", enemies.Create("goblin").With(e => { e.displayName = "Goblin Shaman"; e.skills.Add(new Skill { id = "heal" }); }));
// Spawn: var e = enemies.Create("goblin_shaman");   ← không cần class GoblinShaman
// (With là một extension method nhỏ: áp action lên object rồi trả lại chính nó)
```

### 6. Refactoring: từ copy từng field sang `Clone()`

**Bước 0: nhận diện.** `NemesisSpawner` copy 25 field từ `nemesis`, có sẵn một bug: `copy.skills = nemesis.skills`.

**Bước 1: chuyển đoạn copy vào trong class**, thành `Clone()`.

**Bước 2: dùng `MemberwiseClone()` làm nền**, rồi tách riêng các field tham chiếu:

<div class="ba">
<div class="before">
<div class="ba-title">Before: bên ngoài copy từng field</div>

```csharp
var copy = new EnemyData();
copy.displayName = nemesis.displayName;
copy.maxHp = nemesis.maxHp;
copy.damage = nemesis.damage;
copy.skills = nemesis.skills;   // ❌ dùng chung
// _killCount private: không copy được
// thêm field critChance: quên copy
```

</div>
<div class="after">
<div class="ba-title">After: object tự nhân bản</div>

```csharp
// Trong EnemyData:
public EnemyData Clone()
{
    var c = (EnemyData)MemberwiseClone();
    c.skills = skills.Select(s => s.Clone()).ToList();
    return c;
}
// Client:
var copy = nemesis.Clone();
```

</div>
</div>

<details>
<summary>Vì sao Clone() phải nằm trong class?</summary>

- Chỉ class mới đọc được **field private**.
- Chỉ class mới biết field nào là "của riêng" (deep), field nào "dùng chung" (shallow).
- Thêm field mới thì thấy ngay `Clone()` bên cạnh, khó quên hơn.

</details>

**Bước 3: đưa `Clone()` lên interface** nếu cần copy mà không biết kiểu cụ thể.

**Bước 4: test tính độc lập.** Sửa bản sao rồi kiểm tra bản gốc **không đổi**. Đây là test quan trọng nhất của mọi `Clone()`.

```csharp
[Test]
public void Clone_IsIndependent()
{
    var a = new EnemyData { maxHp = 10, skills = { new Skill { id = "slash" } } };
    var b = a.Clone();
    b.skills.Add(new Skill { id = "fire" });
    b.skills[0].level = 5;
    Assert.AreEqual(1, a.skills.Count);        // list độc lập
    Assert.AreEqual(0, a.skills[0].level);     // phần tử độc lập
}
```

### 7. Examples: ví dụ minh họa

#### Ví dụ cơ bản: spawner dùng prototype

```csharp
public class Spawner : MonoBehaviour
{
    [SerializeField] private GameObject prototype;    // kéo BẤT KỲ prefab nào vào: Spawner không cần biết loại
    [SerializeField] private float interval = 2f;
    IEnumerator Start() { while (true) { Instantiate(prototype, transform.position, transform.rotation); yield return new WaitForSeconds(interval); } }
}
```

Ví dụ kinh điển trong *Game Programming Patterns*: một `Spawner` cho mọi loại monster, khỏi cần `GhostSpawner`, `DemonSpawner`…

#### Ví dụ thực tế 1: "Sao chép build"

```csharp
public class ItemBuild : IPrototype<ItemBuild>
{
    public ItemBase baseItem;                 // SO asset → dùng chung
    public List<Affix> affixes = new();       // của riêng → deep
    public Gem[] sockets = new Gem[3];        // của riêng → deep (mảng phải copy, gem cũng phải clone)

    public ItemBuild Clone()
    {
        var c = (ItemBuild)MemberwiseClone();
        c.affixes = affixes.ConvertAll(a => a.Clone());
        c.sockets = new Gem[sockets.Length];
        for (int i = 0; i < sockets.Length; i++) c.sockets[i] = sockets[i]?.Clone();
        return c;
    }
}
// Nút "Thử biến thể": var draft = currentBuild.Clone();  → người chơi chỉnh draft, bấm Cancel thì bỏ, Apply thì gán
```

#### Ví dụ thực tế 2: AI mô phỏng nước đi

```csharp
BoardState best = null; int bestScore = int.MinValue;
foreach (var move in board.LegalMoves())
{
    var sim = board.Clone();      // copy trạng thái bàn cờ
    sim.Apply(move);              // thử trên bản sao, không ảnh hưởng ván thật
    int score = Evaluate(sim);
    if (score > bestScore) { bestScore = score; best = sim; }
}
```

#### Ví dụ thực tế 3: deep copy nhanh bằng serialization

```csharp
public static T DeepCopyViaJson<T>(T source) => JsonUtility.FromJson<T>(JsonUtility.ToJson(source));
```

Tiện cho dữ liệu `[Serializable]` thuần. **Không hợp** khi có tham chiếu asset (serialize thành instance ID), `Dictionary`, hoặc đa hình (trừ `[SerializeReference]`). Chậm hơn `Clone()` viết tay và có tạo rác.

#### Có sẵn trong Unity

- **Prefab Variant**: "prototype của prototype", kế thừa rồi override vài giá trị
- **Ctrl+D** trong Editor
- `Instantiate(mesh)`, `meshFilter.mesh`, `renderer.material`: tự clone khi truy cập

> [!WARNING]
> `renderer.material` **tự clone** material. Chạy trên 500 object là 500 material instance, hỏng batching và rò bộ nhớ nếu không `Destroy`. Đổi màu riêng từng object thì dùng `MaterialPropertyBlock`, đổi tất cả thì dùng `sharedMaterial`.

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| Copy mà **không phụ thuộc class cụ thể** | **Deep copy khó làm đúng** khi cấu trúc phức tạp |
| Object **tự lo** việc copy, kể cả field private | Phải **duy trì `Clone()`** khi thêm field |
| **Ít class con**: biến thể là dữ liệu | Ranh giới shallow/deep dễ gây bug "chung ruột" |
| **Nhanh** hơn khởi tạo tốn kém | `MemberwiseClone` **bỏ qua constructor** |
| Tạo từ trạng thái runtime | Không hợp object giữ tài nguyên, event |

### 9. Common Mistakes: lỗi thường gặp

<details>
<summary>1. Shallow copy vô tình</summary>

(lỗi số 1). `copy.skills = original.skills`. Bản sao thêm skill thì bản gốc cũng có. ✅ Deep copy mọi collection và object "của riêng". Viết test độc lập (mục 6, bước 4).

</details>

<details>
<summary>2. Deep copy cả asset dùng chung</summary>

Clone luôn `Sprite`, `Material`, `AudioClip` → hàng trăm bản sao tốn bộ nhớ, mất batching. ✅ Asset Unity giữ **tham chiếu** (shallow).

</details>

<details>
<summary>3. Sửa ScriptableObject asset lúc runtime thay vì clone</summary>

Giá trị bị ghi vào asset trong Editor. ✅ `Instantiate(so)` cho bản runtime.

</details>

<details>
<summary>4. Clone copy cả event subscription</summary>

Object có `public event Action Died;`: `MemberwiseClone` copy luôn delegate, nên bản sao chết thì **các listener của bản gốc** bị gọi. ✅ Trong `Clone()`, reset event về `null` (với field-like event, gán `Died = null` trong class).

</details>

<details>
<summary>5. Clone ID duy nhất</summary>

Bản sao giữ nguyên `uniqueId` của bản gốc → save/load lẫn lộn, dictionary bị ghi đè. ✅ Sinh ID mới trong `Clone()`.

</details>

<details>
<summary>6. Dùng <code>ICloneable</code> của .NET</summary>

`ICloneable.Clone()` trả về `object` (phải cast) và **không nói rõ** là shallow hay deep. Microsoft khuyên không dùng nó cho API public. ✅ Tự định nghĩa `IPrototype<T>` với tên và tài liệu rõ ràng (`Clone()` = deep theo ngữ nghĩa của class).

</details>

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Thể hiện ở Prototype |
|---|---|
| **Encapsulation** | Object tự copy mình, không lộ field |
| **Dependency Inversion** | Client dùng `Clone()`, không phụ thuộc class cụ thể |
| **Open/Closed** | "Loại" mới là một prototype mới, không thêm class |
| **Data over classes** | Biến thể là dữ liệu thay vì cây class con |
| **Single Responsibility** | Nhân bản là trách nhiệm của chính object |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

<details>
<summary>a) Prototype Registry / Manager</summary>

Như mục 5D. Thường được nạp từ dữ liệu (JSON, SO) lúc khởi động.

</details>

<details>
<summary>b) Prototype kế thừa dữ liệu (delegation)</summary>

Thay vì copy, object mới **trỏ tới prototype** và chỉ lưu **các giá trị override**. Đọc field nào không có thì hỏi prototype. Đây là mô hình của JavaScript, và của **Prefab Variant** trong Unity (variant chỉ lưu phần override). Nó cũng là pattern *Type Object* trong *Game Programming Patterns* (một "loại" monster là dữ liệu, có thể kế thừa từ loại khác).

```json
{ "goblin":        { "hp": 30, "damage": 4, "sprite": "goblin.png" },
  "goblin_archer": { "prototype": "goblin", "damage": 6, "ranged": true } }
```

</details>

<details>
<summary>c) Copy constructor</summary>

`public EnemyData(EnemyData other) { ... }`. Phổ biến trong C++/Java. Nhược điểm: phải biết class cụ thể khi gọi (`new EnemyData(x)`), nên không đa hình được như `Clone()`.

</details>

<details>
<summary>d) Deep copy bằng serialization</summary>

(JSON, binary, MessagePack). Nhanh để viết, chậm khi chạy. Hợp cho tool, snapshot, undo.

</details>

<details>
<summary>e) Copy-on-write</summary>

Bản sao dùng chung dữ liệu với bản gốc cho tới khi một bên **ghi** thì mới thật sự copy. Tiết kiệm bộ nhớ khi có nhiều bản sao ít khi bị sửa.

</details>

<details>
<summary>f) <code>record</code> + <code>with</code> (C# 9+)</summary>

`var elite = goblin with { Hp = 90 };` là shallow copy có sửa đổi, được ngôn ngữ hỗ trợ sẵn.

</details>

### 12. Related Patterns: phân biệt theo Intent

#### Prototype vs Factory

| | Prototype | Factory |
|---|---|---|
| **Cách tạo** | **Clone một instance** | **Gọi constructor** của class được chọn |
| **Class con mỗi biến thể?** | **Không** | Cần creator con hoặc concrete factory |
| **Copy trạng thái runtime?** | ✅ | ❌ luôn tạo từ đầu |
| **Cái giá** | `Clone()` khó làm đúng | Cây class creator |

Trong Unity hay **kết hợp**: factory giữ các prefab rồi clone chúng.

#### Các pattern khác

| Pattern | Khác Prototype ở đâu |
|---|---|
| **Object Pool** | **Tránh tạo mới**. Khi kho trống thì pool dùng Prototype để tạo thêm |
| **Memento** | Cũng "chụp" trạng thái, nhưng là **snapshot thụ động để khôi phục**. Prototype cho ra **object mới dùng được ngay** |
| **Flyweight** | Nhiều object **dùng chung** một instance. Bản sao của Prototype thì **độc lập** |
| **Builder** | Xây **từ đầu** qua nhiều bước, có thể lấy một prototype làm điểm khởi đầu |

### 13. Pattern Combination: kết hợp với pattern khác

| Kết hợp | Để làm gì |
|---|---|
| **+ Abstract Factory** | Factory giữ prefab cho mỗi sản phẩm |
| **+ Object Pool** | Pool clone thêm khi cần |
| **+ Composite** | Clone cả túi đồ với mọi thứ bên trong |
| **+ Command / Memento** | Clone trạng thái trước khi thực hiện để undo |
| **+ Registry + dữ liệu** | Enemy, item định nghĩa bằng dữ liệu, kế thừa nhau (Type Object) |
| **+ Decorator** | Clone vũ khí kèm mọi nâng cấp (phải clone cả chuỗi) |

```mermaid
flowchart LR
    JSON[(enemies.json<br/>có kế thừa prototype)] --> REG[PrototypeRegistry]
    REG -->|"Create(id) = Clone()"| F[EnemyFactory]
    F -->|"Get / Instantiate(prefab)"| POOL[(Object Pool)]
    F --> E[Enemy runtime]
```

---

## Bài tập thực hành

**Bài 1: tự triển khai.** `Character` có tên, level, `Stats`, `List<Item> inventory`, `Item equippedWeapon` (phải là **một item trong inventory**), `Sprite portrait`. `Clone()` phải độc lập, **và** `equippedWeapon` của bản sao trỏ vào **inventory của bản sao**.

<details>
<summary>Xem gợi ý</summary>

- Clone inventory trước, nhớ index của vũ khí, rồi trỏ tới phần tử cùng index trong list mới.
- Giống cách `Instantiate` chuyển tham chiếu nội bộ. Test: `ReferenceEquals(copy.equippedWeapon, copy.inventory[i])`.

</details>

**Bài 2: refactor.** 6 class `GoblinWarrior`, `GoblinArcher`, `GoblinShaman`, `OrcWarrior`, `OrcArcher`, `OrcShaman` chỉ khác số liệu và skill. Đổi thành **dữ liệu + Registry** (biến thể 11b).

<details>
<summary>Xem gợi ý</summary>

Một class `EnemyData`. `goblin_archer` = clone `goblin` + chỉnh, `orc_archer` = clone `orc` + chỉnh y vậy. "Archer" là trục độc lập với "chủng tộc": có nên tách thành race × role không? (Xem Bridge, [bài 18](bridge.html).)

</details>

**Bài 3: mở rộng.** Thêm vào `EnemyData`: (a) `Dictionary<string, int> resistances`; (b) `event Action<EnemyData> Died`; (c) `Guid id`. Sửa `Clone()` và viết test cho từng field.

**Bài 4: giải cách khác.** Deep copy `ItemBuild` bằng `JsonUtility`, đo 10.000 lần so với `Clone()`. Field nào bị sai (gợi ý: `Sprite`, `Dictionary`, đa hình)?

**Bài 5: dự án của bạn.** Tìm `renderer.material` chạy trên nhiều object, chỗ sửa ScriptableObject asset lúc runtime, và đoạn copy từng field bằng tay.

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Copy từ bên ngoài phải biết mọi field, dễ quên, dễ shallow copy nhầm, phải biết class cụ thể |
| **What** | Tạo object mới bằng cách clone một instance mẫu, object tự nhân bản chính nó |
| **How** | `MemberwiseClone()` làm nền, deep copy field "của riêng". Unity: `Instantiate(prefab)`, `Instantiate(so)` |
| **When** | Copy object đã đổi lúc runtime, không biết class, khởi tạo đắt, nhiều biến thể dạng dữ liệu. Không dùng khi giữ tài nguyên không copy được |
| **Trade-off** | Được: ít class con, đóng gói việc copy. Mất: deep copy khó, phải duy trì `Clone()`, bỏ qua constructor |
