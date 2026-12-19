---
title: Prototype
slug: prototype
kind: pattern
order: 16
stage: Chặng 4 — Tổ chức hệ thống lớn
category: Creational
difficulty: 2
frequency: Rất cao (qua Instantiate)
tagline: Tạo object mới bằng cách sao chép (clone) một object mẫu có sẵn, thay vì khởi tạo từ đầu.
unity: Instantiate(prefab), prefab variant, clone ScriptableObject lúc runtime, nhân bản enemy đã cấu hình, copy-paste trong level editor
---

# Prototype Pattern

> **Intent:** Chỉ định loại object cần tạo bằng một **instance mẫu (prototype)**, và tạo object mới bằng cách **sao chép (clone)** mẫu đó.

<div class="key-box">

**Một câu để nhớ:** *"Đừng xây lại từ đầu, hãy photocopy bản mẫu." Mẫu đã được cấu hình kỹ, và mỗi bản copy chỉ cần chỉnh vài chi tiết.*

**Ẩn dụ đời thường:** Tế bào phân chia. Tế bào không lắp ráp tế bào mới từ các phân tử. Nó **tự nhân bản** thành bản sao giống hệt, rồi mỗi bản sao phát triển theo cách riêng.

</div>

> [!IMPORTANT]
> **Bạn đã dùng Prototype hàng nghìn lần mà không biết.** `Object.Instantiate(prefab)` trong Unity **chính là Prototype pattern**: prefab là prototype, `Instantiate` là `Clone()`. Bài này giúp bạn hiểu điều đó một cách có ý thức, và biết khi nào cần tự làm Prototype cho các object **không phải** GameObject (class C# thuần, dữ liệu runtime).

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

**Tình huống 1: enemy đã được "nâng cấp" lúc runtime.** Game roguelike có chế độ *"Nemesis"*: enemy giết được người chơi thì **được thăng cấp** (thêm máu, thêm kỹ năng, đổi màu, đổi tên "Gorbak Kẻ Đồ Tể"). Màn sau, cần spawn **5 bản sao** của chính con nemesis đó:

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

**Tình huống 2: cấu hình item phức tạp.** Item "Kiếm lửa +3" gồm: base stats, danh sách affix (mỗi affix có loại, giá trị, điều kiện), socket chứa gem (mỗi gem có hiệu ứng riêng)… Người chơi bấm "Sao chép build" để thử nghiệm biến thể mà không ảnh hưởng bản gốc.

**Code thông thường gãy ở đâu?**

| Vấn đề | Hậu quả thực tế |
|---|---|
| **Code bên ngoài phải biết mọi field** để copy | Vi phạm encapsulation: field private không copy được, hoặc phải lộ ra public |
| **Quên copy field mới** | Thêm field `critChance`, quên cập nhật đoạn copy → bản sao có crit = 0 |
| **Shallow copy vô tình** | Copy tham chiếu list/object con → hai bản "dùng chung ruột", sửa một bên thì bên kia đổi theo |
| **Phải biết class cụ thể** | Muốn copy một `IItem` mà không biết nó là `Sword`, `Bow` hay `Staff`? `new ???()` |
| **Khởi tạo tốn kém** | Object cần load dữ liệu, tính toán nặng lúc tạo. Copy từ bản đã khởi tạo nhanh hơn nhiều |

> [!NOTE]
> Mùi code cần nhận ra: **đoạn code copy từng field** từ object này sang object khác, nằm **bên ngoài** class đó; hoặc cần tạo object **giống một object có sẵn** nhưng **không biết class cụ thể** của nó.

### 2. Solution & Intent: ý tưởng giải quyết

1. Giao trách nhiệm sao chép cho **chính object đó**: thêm method `Clone()`.
2. Object **tự biết** mọi field của nó (kể cả private) và **tự quyết định** field nào copy nông, field nào copy sâu.
3. Client chỉ cần gọi `prototype.Clone()`, **không cần biết class cụ thể**.
4. (Tùy chọn) Một **Prototype Registry** giữ các mẫu có tên: `registry.Get("goblin_elite").Clone()`.

```mermaid
flowchart LR
    P["🧬 Prototype<br/>Gorbak (đã thăng cấp)"] -- "Clone()" --> C1["Bản sao 1"]
    P -- "Clone()" --> C2["Bản sao 2"]
    P -- "Clone()" --> C3["Bản sao 3"]
    C2 -. "chỉnh: tên, vị trí" .-> C2b["Gorbak #2 ở cổng Bắc"]
    R[(Prototype Registry<br/>'goblin' · 'orc_elite' · 'nemesis_01')] -. "Get(id).Clone()" .-> C1
```

**Bản chất:** Prototype thay việc **"tạo từ class"** (cần biết class, cần truyền đủ tham số) bằng **"tạo từ instance"** (chỉ cần có một object mẫu). Đây là cách tạo object **dựa trên dữ liệu** thay vì **dựa trên kiểu**.

### 3. Applicability: khi nào nên và không nên dùng

**✅ Nên dùng khi:**

- Cần tạo object **giống một object có sẵn** (đã được cấu hình, đã thay đổi lúc runtime).
- Code **không nên phụ thuộc** vào class cụ thể của object cần copy (chỉ biết `IItem`, `IEnemy`).
- **Khởi tạo tốn kém** (load, tính toán), còn copy thì rẻ.
- Có **nhiều biến thể chỉ khác nhau một chút** so với vài mẫu cơ bản. Dùng vài prototype thay vì hàng chục class con.
- Cần **snapshot** để thử nghiệm và hoàn tác (copy build để thử, copy state để mô phỏng AI "nếu tôi đi nước này thì sao").

**❌ Không nên dùng khi:**

- Object đơn giản, tạo từ constructor đã dễ.
- Object có **tham chiếu vòng phức tạp** hoặc giữ **tài nguyên không thể copy** (file handle, socket, native resource). Deep copy rất khó làm đúng.
- Với **GameObject có sẵn prefab**, cứ dùng `Instantiate(prefab)`, đừng tự viết lại.

> [!TIP]
> **"Chỉ có 1–2 loại object thì có cần Prototype không?"** Câu hỏi này hơi đặc biệt với Prototype: nếu đó là GameObject, **bạn đã đang dùng** Prototype qua prefab. Còn với class C# thuần, chỉ cần `Clone()` khi có nhu cầu copy *object đã thay đổi lúc runtime*. Nếu chỉ tạo mới từ cấu hình tĩnh thì constructor hoặc ScriptableObject là đủ.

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
| **Prototype** (interface) | Khai báo `Clone()` | `IPrototype<T>` |
| **Concrete Prototype** | Cài đặt `Clone()`, **tự quyết định copy nông hay sâu** cho từng field | `EnemyData`, `Item` |
| **Registry** (tùy chọn) | Lưu các prototype theo key, trả về bản clone | `EnemyCatalog` |
| **Client** | Tạo object mới bằng `Clone()` mà không biết class cụ thể | Spawner, level editor |

#### Shallow copy vs Deep copy: khái niệm quan trọng nhất của bài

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
| Field kiểu giá trị (`int`, `float`, `struct`, `enum`) | Copy giá trị ✅ | Copy giá trị ✅ |
| `string` | Copy tham chiếu, nhưng **an toàn** vì string bất biến ✅ | Như shallow ✅ |
| Field tham chiếu (`List`, `class`, mảng) | **Copy tham chiếu**: hai object dùng chung ⚠️ | **Tạo bản sao mới** của object con ✅ |
| Tham chiếu tới asset Unity (`Sprite`, `AudioClip`, `Material` dùng chung) | Thường **đây là điều bạn muốn** (dùng chung asset) ✅ | Thường **không nên** copy asset ❌ |

> [!WARNING]
> **Không có câu trả lời "luôn deep copy".** Bạn phải quyết định **từng field**: danh sách skill của riêng enemy thì deep copy, còn `Sprite icon` là asset dùng chung thì shallow copy. Đây chính là lý do `Clone()` phải nằm **trong** class: chỉ class đó mới biết ý nghĩa của từng field.

### 5. Implementation: triển khai trong Unity

#### A. Prototype cho class C# thuần (dữ liệu runtime)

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
> `MemberwiseClone()` là method `protected` có sẵn của `System.Object`. Nó tạo shallow copy rất nhanh, copy **mọi field** kể cả private, và **không gọi constructor**. Đó là lý do nó hợp làm bước 1 của `Clone()`, rồi bạn sửa lại các field cần deep copy.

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
| Toàn bộ hierarchy con | ✅ |
| Mọi component và **field được Unity serialize** (public hoặc `[SerializeField]`) | ✅ (giá trị *hiện tại*, kể cả đã đổi lúc runtime) |
| Field `private` **không** có `[SerializeField]`, `static`, property tự động | ❌ về giá trị mặc định |
| Tham chiếu tới object **bên trong** hierarchy được clone | ✅ được **chuyển sang** object tương ứng trong bản clone |
| Tham chiếu tới object **bên ngoài** (asset, object khác trong scene) | Giữ nguyên tham chiếu (shallow) |
| Coroutine đang chạy, `Invoke` đã lên lịch | ❌ |

#### C. Clone ScriptableObject lúc runtime (tránh sửa asset gốc)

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
> **Lỗi kinh điển của Unity:** sửa trực tiếp `statsAsset.maxHp = 999` lúc Play trong Editor. Thay đổi đó **được ghi vào asset** và **còn nguyên sau khi thoát Play Mode** (ở bản build thì không lưu, gây hành vi khác nhau giữa Editor và build). Luôn **clone SO** nếu cần sửa lúc runtime.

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

**Bước 0: nhận diện.** Tìm đoạn code ở `NemesisSpawner` copy 25 field từ `nemesis` sang `copy`. Có ít nhất một bug: `copy.skills = nemesis.skills` (dùng chung list).

**Bước 1: chuyển đoạn copy vào trong class**, thành method `Clone()`.

> **Vì sao `Clone()` phải nằm trong class mà không phải bên ngoài?** (1) Chỉ class mới truy cập được **field private**. (2) Chỉ class mới biết **ý nghĩa** của từng field: cái nào là "của riêng" (deep copy), cái nào là "dùng chung" (shallow). (3) Thêm field mới thì người thêm thấy ngay `Clone()` ngay bên cạnh, khó quên hơn.

**Bước 2: dùng `MemberwiseClone()` làm nền,** rồi xử lý riêng các field tham chiếu cần tách.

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

**Bước 3: đưa `Clone()` lên interface** nếu cần copy mà không biết kiểu cụ thể (`IItem.Clone()`).

**Bước 4: viết test cho tính độc lập:** sửa bản sao (thêm skill, đổi HP) rồi assert bản gốc **không đổi**. Đây là test quan trọng nhất của mọi `Clone()`.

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

#### Ví dụ cơ bản: spawner dùng prototype thay vì enum

```csharp
public class Spawner : MonoBehaviour
{
    [SerializeField] private GameObject prototype;    // kéo BẤT KỲ prefab nào vào: Spawner không cần biết loại
    [SerializeField] private float interval = 2f;
    IEnumerator Start() { while (true) { Instantiate(prototype, transform.position, transform.rotation); yield return new WaitForSeconds(interval); } }
}
```

Đây là ví dụ kinh điển trong *Game Programming Patterns*: một class `Spawner` dùng được cho mọi loại monster, thay vì `GhostSpawner`, `DemonSpawner`…

#### Ví dụ thực tế 1: "Sao chép build" trong màn hình chế đồ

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

#### Ví dụ thực tế 2: AI mô phỏng nước đi (game chiến thuật, cờ)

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

Tiện để copy nhanh dữ liệu `[Serializable]` phức tạp. **Lưu ý:** chậm hơn `Clone()` viết tay, có tạo rác (GC), `JsonUtility` không hỗ trợ `Dictionary` hay đa hình (trừ khi dùng `[SerializeReference]`), và **copy sâu cả tham chiếu asset** theo cách không mong muốn (asset Unity được serialize thành instance ID, chỉ dùng được trong Editor). Phù hợp cho dữ liệu thuần, không hợp với object có tham chiếu asset.

#### Prototype có sẵn trong Unity

- **Prefab** và **Prefab Variant**: variant là "prototype của prototype", kế thừa prefab gốc và override một số giá trị.
- **Ctrl+D (Duplicate)** trong Editor: clone object kèm mọi cấu hình.
- `Object.Instantiate`, `ScriptableObject` clone, `Mesh` (`Instantiate(mesh)` hoặc `meshFilter.mesh` tự clone mesh chia sẻ), `renderer.material` (tự clone material khi bạn truy cập lần đầu).

> [!WARNING]
> `renderer.material` **tự động clone** material (Prototype ngầm) để bạn sửa riêng cho object này. Truy cập nó trên 500 object sẽ tạo 500 material instance, làm hỏng batching và rò bộ nhớ nếu không `Destroy`. Muốn đổi màu riêng từng object mà không tạo material mới thì dùng `MaterialPropertyBlock`. Muốn sửa cho tất cả thì dùng `sharedMaterial`.

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **Copy object mà không phụ thuộc class cụ thể** | **Deep copy khó làm đúng** với cấu trúc phức tạp, tham chiếu vòng |
| **Object tự đóng gói** việc copy (kể cả field private) | **Phải duy trì `Clone()`** khi thêm field (vẫn có thể quên deep copy field mới) |
| **Giảm số class con**: biến thể là dữ liệu (prototype đã chỉnh) thay vì class | Ranh giới shallow/deep **không hiển nhiên**, dễ gây bug "dùng chung ruột" |
| **Nhanh** hơn khởi tạo tốn kém | `MemberwiseClone` **không gọi constructor**: logic khởi tạo bị bỏ qua |
| Tạo object từ cấu hình runtime (nemesis, build của người chơi) | Object giữ tài nguyên (file, native handle, event subscription) **không nên clone** |

### 9. Common Mistakes: lỗi thường gặp

**❌ 1. Shallow copy vô tình** (lỗi số 1). `copy.skills = original.skills`. Bản sao thêm skill thì bản gốc cũng có. ✅ Deep copy mọi collection và object "của riêng". Viết test độc lập (mục 6, bước 4).

**❌ 2. Deep copy cả asset dùng chung.** Clone luôn `Sprite`, `Material`, `AudioClip` → hàng trăm bản sao tốn bộ nhớ, mất batching. ✅ Asset Unity giữ **tham chiếu** (shallow).

**❌ 3. Sửa ScriptableObject asset lúc runtime thay vì clone.** Giá trị bị ghi vào asset trong Editor. ✅ `Instantiate(so)` cho bản runtime.

**❌ 4. Clone copy cả event subscription.** Object có `public event Action Died;`: `MemberwiseClone` copy luôn delegate, nên bản sao chết thì **các listener của bản gốc** bị gọi. ✅ Trong `Clone()`, reset event về `null` (với field-like event, gán `Died = null` trong class).

**❌ 5. Clone ID duy nhất.** Bản sao giữ nguyên `uniqueId` của bản gốc → save/load lẫn lộn, dictionary bị ghi đè. ✅ Sinh ID mới trong `Clone()`.

**❌ 6. Dùng `ICloneable` của .NET.** `ICloneable.Clone()` trả về `object` (phải cast) và **không nói rõ** là shallow hay deep. Microsoft khuyên không dùng nó cho API public. ✅ Tự định nghĩa `IPrototype<T>` với tên và tài liệu rõ ràng (`Clone()` = deep theo ngữ nghĩa của class).

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Prototype thể hiện nó thế nào |
|---|---|
| **Encapsulation** | Object tự biết cách copy mình, không lộ field ra ngoài |
| **Dependency Inversion (D)** | Client tạo object qua `IPrototype.Clone()`, không phụ thuộc class cụ thể |
| **Open/Closed (O)** | Thêm "loại" mới = đăng ký prototype mới (dữ liệu), không thêm class |
| **Composition / data over classes** | Biến thể được biểu diễn bằng dữ liệu (instance đã cấu hình) thay vì cây class con |
| **Single Responsibility (S)** | Việc nhân bản là trách nhiệm của chính object |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

**a) Prototype Registry / Manager.** Như mục 5D. Thường được nạp từ dữ liệu (JSON, SO) lúc khởi động.

**b) Prototype kế thừa dữ liệu (delegation).** Thay vì copy, object mới **trỏ tới prototype** và chỉ lưu **các giá trị override**. Đọc field nào không có thì hỏi prototype. Đây là mô hình của JavaScript, và của **Prefab Variant** trong Unity (variant chỉ lưu phần override). Nó cũng là pattern *Type Object* trong *Game Programming Patterns* (một "loại" monster là dữ liệu, có thể kế thừa từ loại khác).

```json
{ "goblin":        { "hp": 30, "damage": 4, "sprite": "goblin.png" },
  "goblin_archer": { "prototype": "goblin", "damage": 6, "ranged": true } }
```

**c) Copy constructor.** `public EnemyData(EnemyData other) { ... }`. Phổ biến trong C++/Java. Nhược điểm: phải biết class cụ thể khi gọi (`new EnemyData(x)`), nên không đa hình được như `Clone()`.

**d) Deep copy bằng serialization** (JSON, binary, MessagePack). Nhanh để viết, chậm khi chạy. Hợp cho tool, snapshot, undo.

**e) Copy-on-write.** Bản sao dùng chung dữ liệu với bản gốc cho tới khi một bên **ghi** thì mới thật sự copy. Tiết kiệm bộ nhớ khi có nhiều bản sao ít khi bị sửa.

**f) `record` + `with` (C# 9+).** `var elite = goblin with { Hp = 90 };` là shallow copy có sửa đổi, được ngôn ngữ hỗ trợ sẵn.

### 12. Related Patterns: phân biệt theo Intent

#### Prototype vs Factory Method / Abstract Factory

| Tiêu chí | Prototype | Factory |
|---|---|---|
| **Intent** | Tạo bằng cách **clone một instance** có sẵn | Tạo bằng cách **gọi constructor của class** được chọn |
| **Cần class con cho mỗi biến thể?** | **Không**: biến thể là instance đã cấu hình | Factory Method cần creator con. Abstract Factory cần concrete factory |
| **Copy được trạng thái runtime?** | ✅ (nemesis đã thăng cấp) | ❌ (luôn tạo từ đầu) |
| **Chi phí** | Cài đặt `Clone()` (deep copy khó) | Cây class creator |

Chúng thường **kết hợp**: Abstract Factory có thể được cài đặt bằng một bộ prototype (factory giữ các prefab và clone chúng). Đây chính là cách làm tự nhiên trong Unity.

#### Prototype vs Object Pool

**Prototype tạo object mới** (clone). **Pool tránh tạo mới** (dùng lại). Pool thường dùng Prototype (`Instantiate(prefab)`) khi kho trống.

#### Prototype vs Memento

Cả hai đều "chụp" trạng thái object. **Prototype** tạo ra **một object mới đầy đủ, dùng được ngay** (một enemy thứ hai). **Memento** tạo ra **một snapshot thụ động** chỉ dùng để **khôi phục** object gốc, và chỉ object gốc đọc được nội dung của nó (bảo toàn encapsulation).

#### Prototype vs Flyweight

**Prototype**: mỗi bản sao là một object **độc lập**, có trạng thái riêng. **Flyweight**: nhiều object **dùng chung** một instance (không copy). Prefab là prototype, còn `sharedMaterial` mà mọi instance cùng trỏ tới là flyweight.

#### Prototype vs Builder

**Builder** xây từ đầu qua nhiều bước. **Prototype** bắt đầu từ một bản có sẵn. Có thể kết hợp: builder nhận một prototype làm điểm khởi đầu.

### 13. Pattern Combination: kết hợp với pattern khác

- **Prototype + Abstract Factory:** factory giữ prototype (prefab) cho mỗi sản phẩm và clone chúng.
- **Prototype + Object Pool:** pool clone prototype khi cần thêm object.
- **Prototype + Composite:** clone cả một cây (copy túi đồ kèm mọi thứ bên trong, copy nhóm object trong level editor).
- **Prototype + Command / Memento:** clone trạng thái trước khi thực hiện command để undo.
- **Prototype + Registry + Data-driven:** toàn bộ enemy, item định nghĩa bằng dữ liệu, kế thừa nhau (Type Object).
- **Prototype + Decorator:** clone một object đã được decorate (vũ khí kèm mọi nâng cấp), nhưng phải clone cả chuỗi decorator.

```mermaid
flowchart LR
    JSON[(enemies.json<br/>có kế thừa prototype)] --> REG[PrototypeRegistry]
    REG -->|"Create(id) = Clone()"| F[EnemyFactory]
    F -->|"Get / Instantiate(prefab)"| POOL[(Object Pool)]
    F --> E[Enemy runtime]
```

---

## Bài tập thực hành

**Bài 1: tự triển khai.** Viết `Character` (class C# thuần) với: tên, level, `Stats` (class con có STR/AGI/INT), `List<Item> inventory`, `Item equippedWeapon` (phải là **một trong các item trong inventory**), và `Sprite portrait`. Viết `Clone()` sao cho bản sao độc lập, **và** `equippedWeapon` của bản sao trỏ tới item **trong inventory của bản sao** (không phải của bản gốc). Không nhìn code mẫu.

<details>
<summary>Xem gợi ý</summary>

- Clone inventory trước, ghi lại vị trí (index) của vũ khí đang trang bị trong list gốc, rồi trỏ `equippedWeapon` của bản sao tới phần tử cùng index trong list mới.
- Đây là bài toán "tham chiếu nội bộ" (giống cách `Instantiate` remap tham chiếu bên trong hierarchy). Viết test kiểm tra `ReferenceEquals(copy.equippedWeapon, copy.inventory[i])`.

</details>

**Bài 2: refactor.** Có 6 class `GoblinWarrior`, `GoblinArcher`, `GoblinShaman`, `OrcWarrior`, `OrcArcher`, `OrcShaman`, chỉ khác nhau số liệu và danh sách skill. Refactor thành **dữ liệu + Prototype Registry** (gợi ý: biến thể 11b, kế thừa prototype).

<details>
<summary>Xem gợi ý</summary>

Một class `EnemyData`. Registry có `goblin`, `orc` làm gốc; `goblin_archer` = clone `goblin` + chỉnh; `orc_archer` = clone `orc` + cùng chỉnh như archer. Câu hỏi: "archer" là một trục biến đổi độc lập với "chủng tộc". Có nên tách thành hai lớp dữ liệu (race × role) không? (Liên hệ với Bridge ở bài 18.)

</details>

**Bài 3: kiểm tra khả năng mở rộng.** Thêm vào `EnemyData` (mục 5A): (a) field `Dictionary<string, int> resistances`; (b) `event Action<EnemyData> Died`; (c) `Guid id`. Sửa `Clone()` cho đúng cả 3. Viết test cho từng field.

**Bài 4: giải bằng cách khác.** Làm deep copy cho `ItemBuild` bằng `JsonUtility` (mục 7). Đo thời gian clone 10.000 lần so với `Clone()` viết tay. Liệt kê những field nào bị sai sau khi copy bằng JSON (gợi ý: `Sprite`, `Dictionary`, đa hình).

**Bài 5: tìm trong dự án của bạn.** (a) Tìm `renderer.material` (không phải `sharedMaterial`) trong code. Có cái nào chạy trên nhiều object không? (b) Tìm chỗ sửa ScriptableObject asset lúc runtime. (c) Tìm đoạn copy từng field bằng tay.

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Vì copy object từ bên ngoài phải biết mọi field (kể cả private), dễ quên field mới, dễ shallow copy nhầm, và phải biết class cụ thể |
| **What** | Tạo object mới bằng cách clone một instance mẫu. Object tự biết cách nhân bản chính nó |
| **How** | `Clone()` dùng `MemberwiseClone()` làm nền, rồi deep copy các field "của riêng". Trong Unity: `Instantiate(prefab)`, clone SO bằng `Instantiate(so)` |
| **When** | Cần copy object đã cấu hình hoặc đã thay đổi lúc runtime, không biết class cụ thể, khởi tạo tốn kém, nhiều biến thể dạng dữ liệu. **Không** dùng cho object giữ tài nguyên không copy được |
| **Trade-off** | Được: tạo từ instance, ít class con, đóng gói việc copy. Mất: deep copy khó, phải duy trì `Clone()`, bỏ qua constructor |
