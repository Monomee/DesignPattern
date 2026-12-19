---
title: Flyweight
slug: flyweight
kind: pattern
order: 19
stage: Chặng 5 — Bộ GoF còn lại
category: Structural
difficulty: 3
frequency: Trung bình (trong game cao hơn bạn nghĩ)
tagline: Chia sẻ phần trạng thái chung giữa rất nhiều object để tiết kiệm bộ nhớ.
unity: ScriptableObject làm dữ liệu dùng chung, sharedMaterial/sharedMesh, GPU instancing, tile map, đạn và hạt
---

# Flyweight Pattern

> **Intent:** Dùng **chia sẻ** để hỗ trợ **số lượng rất lớn** object nhỏ một cách hiệu quả, bằng cách tách trạng thái thành phần **dùng chung** (intrinsic) và phần **riêng của từng object** (extrinsic).

<div class="key-box">

**Một câu để nhớ:** *"Một vạn con zombie không cần một vạn bản sao của bảng chỉ số, mesh và âm thanh. Chúng chỉ cần một vạn vị trí và lượng máu, và cùng trỏ tới **một** bản mô tả 'Zombie'."*

**Ẩn dụ đời thường:** Font chữ. Văn bản có 1 triệu chữ "a" nhưng máy tính chỉ lưu **một** hình dạng chữ "a" (glyph, dùng chung). Mỗi lần xuất hiện chỉ lưu **vị trí, cỡ, màu** (riêng).

</div>

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

Game sinh tồn có **20.000 cái cây** trên bản đồ và **5.000 viên đạn** trong một trận đấu trùm. Bạn viết:

```csharp
public class Bullet                // mỗi viên đạn
{
    public Vector3 position, velocity;     // riêng
    public float lifetime;                 // riêng

    public string displayName = "Đạn lửa";     // giống nhau ở mọi viên đạn lửa
    public Texture2D icon;                     // giống nhau
    public float damage = 25, speed = 40;      // giống nhau
    public AnimationCurve damageFalloff;       // giống nhau (mỗi curve vài trăm byte)
    public AudioClip[] hitSounds;              // giống nhau (mảng)
    public string description = "...";        // giống nhau (chuỗi dài)
    public Dictionary<string, float> modifiers = new();   // giống nhau
}
```

Và tệ hơn: mỗi viên đạn **tự tạo** `AnimationCurve` mới, `Dictionary` mới, đọc config từ JSON và tạo chuỗi mới. 5.000 viên đạn thì 5.000 bản sao của cùng dữ liệu. RAM phình to, GC chạy liên tục, game khựng.

Với cây: mỗi cái cây `Instantiate` từ prefab nhưng script lại gọi `renderer.material.color = …`. Unity **tạo một material mới cho từng cây** (vì `.material` tự clone). 20.000 material, **batching bị phá**, draw call tăng vọt.

**Code thông thường gãy ở đâu?**

| Vấn đề | Hậu quả thực tế |
|---|---|
| **Dữ liệu giống nhau bị nhân bản** theo số lượng object | Bộ nhớ tăng tuyến tính với dữ liệu không cần thiết |
| **Cấp phát lúc spawn** | GC spike, khựng hình khi spawn hàng loạt |
| **Batching và cache CPU kém** | Material riêng mỗi object làm hỏng batching; dữ liệu phân tán làm cache miss |
| **Sửa số liệu khó** | Muốn chỉnh damage của Đạn lửa phải sửa dữ liệu ở mọi instance hoặc mọi nơi khởi tạo |

> [!NOTE]
> Mùi code cần nhận ra: **rất nhiều** object (hàng trăm trở lên) mà **phần lớn field có giá trị giống nhau** giữa các object cùng "loại".

### 2. Solution & Intent: ý tưởng giải quyết

Chia trạng thái của object thành hai phần:

| | **Intrinsic** (nội tại, dùng chung) | **Extrinsic** (ngoại lai, riêng) |
|---|---|---|
| **Là gì** | Dữ liệu **giống nhau** giữa mọi object cùng loại, **không đổi** theo ngữ cảnh | Dữ liệu **riêng** của từng object, phụ thuộc ngữ cảnh |
| **Ví dụ đạn** | tên, icon, damage gốc, tốc độ, âm thanh, curve | vị trí, vận tốc, thời gian sống còn lại |
| **Ví dụ cây** | mesh, material, LOD, loại gỗ rơi ra | vị trí, góc xoay, scale, máu (khi chặt) |
| **Lưu ở đâu** | **Flyweight**: một object duy nhất cho mỗi loại | Ở **context** (object nhỏ) hoặc do client truyền vào |

```mermaid
flowchart LR
    subgraph Contexts["5.000 context (nhỏ, riêng)"]
        B1["Bullet #1<br/>pos, vel, life"]
        B2["Bullet #2<br/>pos, vel, life"]
        B3["Bullet #3<br/>pos, vel, life"]
        B4["..."]
    end
    subgraph Shared["Flyweight (dùng chung)"]
        F["BulletType 'Fire'<br/>damage, speed, icon,<br/>sounds, curve"]
        I["BulletType 'Ice'"]
    end
    B1 --> F
    B2 --> F
    B3 --> I
    B4 --> F
```

**Quy tắc sống còn:** Flyweight phải **bất biến (immutable)**, hoặc ít nhất **không bị sửa lúc chạy** bởi từng object. Vì nó được chia sẻ, một object sửa thì **mọi object khác** đều bị ảnh hưởng.

> [!IMPORTANT]
> **Bạn đã dùng Flyweight mỗi ngày trong Unity**: ScriptableObject chứa dữ liệu dùng chung, `renderer.sharedMaterial`, `meshFilter.sharedMesh`, prefab asset, `Sprite` trong atlas. Bài này giúp bạn dùng nó **có chủ đích** và tránh những cái bẫy phá vỡ việc chia sẻ.

### 3. Applicability: khi nào nên và không nên dùng

**✅ Nên dùng khi:**

- Có **số lượng lớn** object (hàng trăm, hàng nghìn trở lên).
- Phần lớn trạng thái có thể **tách ra làm extrinsic**.
- Nhiều nhóm object có thể **thay bằng ít object dùng chung** sau khi tách trạng thái.
- Profiler cho thấy **bộ nhớ** hoặc **GC** là vấn đề thật.
- Muốn **một nơi chỉnh số liệu** cho mọi instance cùng loại (lợi ích thiết kế, không chỉ hiệu năng).

**❌ Không nên dùng khi:**

- Chỉ có **vài chục** object. Tiết kiệm không đáng kể so với độ phức tạp.
- Dữ liệu "chung" thực ra **thường xuyên bị sửa riêng** cho từng object.
- Việc truyền extrinsic state qua lại làm code **rối hơn** mà không đem lại lợi ích đo được.

> [!TIP]
> **"Chỉ có 1–2 loại object với vài chục cái thì có cần Flyweight không?"** Về hiệu năng thì **không**. Nhưng tách dữ liệu cấu hình ra ScriptableObject vẫn đáng làm vì lý do **thiết kế**: designer chỉnh một chỗ, không sợ prefab nào đó bị lệch số. Lợi ích hiệu năng là phần thưởng thêm khi số lượng tăng.

---

## Giai đoạn 2 — How

### 4. Structure: cấu trúc tổng quát

```mermaid
classDiagram
    class Flyweight {
        -intrinsicState
        +Operation(extrinsicState)
    }
    class FlyweightFactory {
        -Dictionary~Key, Flyweight~ cache
        +Get(key) Flyweight
    }
    class Context {
        -extrinsicState
        -Flyweight flyweight
        +Operation()
    }
    class Client
    Client --> Context
    Context --> Flyweight : dùng chung
    FlyweightFactory o--> Flyweight : tạo và cache
    Client ..> FlyweightFactory
    note for Context "Operation() {\n  flyweight.Operation(extrinsicState);\n}"
```

| Vai trò | Trách nhiệm | Trong Unity |
|---|---|---|
| **Flyweight** | Chứa intrinsic state (bất biến). Thao tác nhận extrinsic state làm tham số | `BulletTypeSO`, `TreeTypeSO`, `Mesh`, `Material` |
| **Flyweight Factory** | Đảm bảo **mỗi loại chỉ có một instance**: trả cái có sẵn hoặc tạo mới rồi cache | Asset database (SO là asset duy nhất), `Dictionary` cache |
| **Context** | Chứa extrinsic state + tham chiếu tới flyweight | `Bullet` (struct nhỏ), `TreeInstance` |
| **Client** | Tính hoặc lưu extrinsic state, gọi flyweight | `BulletSystem`, `ForestRenderer` |

### 5. Implementation: triển khai trong Unity

#### A. Flyweight bằng ScriptableObject (cách Unity nhất)

```csharp
// Flyweight: intrinsic state, một asset cho mỗi loại đạn
[CreateAssetMenu(menuName = "Combat/Bullet Type")]
public class BulletType : ScriptableObject
{
    [field: SerializeField] public string DisplayName { get; private set; }
    [field: SerializeField] public float BaseDamage { get; private set; } = 25;
    [field: SerializeField] public float Speed { get; private set; } = 40;
    [field: SerializeField] public float Lifetime { get; private set; } = 3;
    [field: SerializeField] public AnimationCurve DamageFalloff { get; private set; }
    [field: SerializeField] public AudioClip[] HitSounds { get; private set; }
    [field: SerializeField] public Mesh Mesh { get; private set; }
    [field: SerializeField] public Material Material { get; private set; }

    // Thao tác nhận extrinsic state làm tham số
    public float DamageAt(float traveled) => BaseDamage * DamageFalloff.Evaluate(traveled / (Speed * Lifetime));
}

// Context: chỉ chứa phần riêng. Dùng struct để mảng liền mạch, không cấp phát lẻ.
public struct Bullet
{
    public Vector3 Position, Velocity;
    public float Age, Traveled;
    public BulletType Type;        // tham chiếu tới flyweight (8 byte)
}
```

Mỗi `Bullet` giờ chỉ còn khoảng **40 byte** thay vì hàng KB. 5.000 viên đạn chỉ còn khoảng 200KB, cộng **vài** asset `BulletType`.

#### B. Client: hệ thống quản lý và vẽ hàng loạt

```csharp
public class BulletSystem : MonoBehaviour
{
    private Bullet[] _bullets = new Bullet[8192];
    private int _count;
    private readonly Dictionary<BulletType, List<Matrix4x4>> _batches = new();

    public void Fire(BulletType type, Vector3 pos, Vector3 dir)
    {
        if (_count == _bullets.Length) return;
        _bullets[_count++] = new Bullet { Position = pos, Velocity = dir * type.Speed, Type = type };
    }

    void Update()
    {
        float dt = Time.deltaTime;
        for (int i = _count - 1; i >= 0; i--)
        {
            ref var b = ref _bullets[i];
            b.Age += dt;
            if (b.Age >= b.Type.Lifetime) { _bullets[i] = _bullets[--_count]; continue; }   // swap-remove
            var step = b.Velocity * dt;
            b.Position += step;
            b.Traveled += step.magnitude;
        }
        Render();
    }

    void Render()
    {
        foreach (var list in _batches.Values) list.Clear();
        for (int i = 0; i < _count; i++)
        {
            var b = _bullets[i];
            if (!_batches.TryGetValue(b.Type, out var list)) _batches[b.Type] = list = new List<Matrix4x4>(1024);
            list.Add(Matrix4x4.TRS(b.Position, Quaternion.LookRotation(b.Velocity), Vector3.one));
        }
        foreach (var (type, list) in _batches)
            for (int start = 0; start < list.Count; start += 1023)      // giới hạn 1023 instance mỗi lần gọi
            {
                int n = Mathf.Min(1023, list.Count - start);
                Graphics.DrawMeshInstanced(type.Mesh, 0, type.Material, list.GetRange(start, n));
            }
    }
}
```

> [!NOTE]
> Ví dụ dùng `GetRange` cho ngắn gọn (nó cấp phát list mới). Bản production nên dùng mảng `Matrix4x4[1023]` tái sử dụng hoặc `Graphics.RenderMeshInstanced` (Unity 2022+), và material phải bật **Enable GPU Instancing**. Ý chính: **mesh và material dùng chung (flyweight)** cho phép GPU vẽ hàng nghìn object bằng **một** draw call. Đó là Flyweight ở tầng phần cứng.

#### C. Flyweight Factory khi dữ liệu được tạo lúc chạy

Khi flyweight không phải asset (VD: tạo từ config server hoặc procedural), cần factory để đảm bảo không trùng:

```csharp
public sealed class GlyphStyle    // immutable
{
    public readonly Font Font; public readonly int Size; public readonly Color Color;
    internal GlyphStyle(Font f, int s, Color c) { Font = f; Size = s; Color = c; }
}

public static class GlyphStyleFactory
{
    private static readonly Dictionary<(Font, int, Color), GlyphStyle> _cache = new();
    public static GlyphStyle Get(Font f, int size, Color c)
    {
        var key = (f, size, c);
        if (!_cache.TryGetValue(key, out var s)) _cache[key] = s = new GlyphStyle(f, size, c);
        return s;
    }
}
// 100.000 đoạn chữ trong log chat nhưng chỉ khoảng 20 GlyphStyle khác nhau
```

#### D. Cái bẫy kinh điển: `.material` vs `.sharedMaterial`

```csharp
// ❌ Truy cập .material lần đầu sẽ CLONE material cho riêng renderer này
//    → phá việc chia sẻ, mất batching, rò rỉ bộ nhớ nếu không Destroy material đã clone
renderer.material.color = Color.red;

// ✅ Muốn đổi cho TẤT CẢ object dùng chung material (đổi flyweight, cẩn thận: ảnh hưởng mọi nơi,
//    và trong Editor sẽ sửa luôn asset)
renderer.sharedMaterial.color = Color.red;

// ✅ Muốn đổi RIÊNG một object mà vẫn giữ material dùng chung → đưa vào extrinsic state
var mpb = new MaterialPropertyBlock();
renderer.GetPropertyBlock(mpb);
mpb.SetColor("_BaseColor", Color.red);       // tên property tùy shader (URP Lit: _BaseColor; Built-in Standard: _Color)
renderer.SetPropertyBlock(mpb);
```

`MaterialPropertyBlock` chính là **extrinsic state cho material**: material (flyweight) giữ nguyên, phần riêng (màu) đi kèm từng renderer.

> [!WARNING]
> `MaterialPropertyBlock` **phá SRP Batcher** của URP/HDRP (object có MPB không được SRP Batcher gom). Với URP, cân nhắc: nhiều material variant (vài loại màu), hoặc truyền dữ liệu riêng qua per-instance data của GPU instancing. Tối ưu đồ họa luôn cần **đo bằng Frame Debugger**.

### 6. Refactoring: từ dữ liệu nhân bản sang Flyweight

**Bước 0: đo.** Memory Profiler: hàng nghìn instance `AnimationCurve`, `string` giống nhau. Frame Debugger: hàng nghìn draw call cho cây.

**Bước 1: phân loại từng field** của class bị nhân bản: *field này có giống nhau giữa các object cùng loại không? có bị sửa riêng lúc chạy không?*

| Field | Giống nhau? | Sửa lúc chạy? | Kết luận |
|---|---|---|---|
| position, velocity, age | Không | Có | **Extrinsic** |
| damage, speed, icon, sounds, curve | Có | Không | **Intrinsic** |
| damage sau buff | Không | Có | **Extrinsic** (tính từ intrinsic + buff) |

**Bước 2: tạo flyweight** (`BulletType` SO) chứa intrinsic, **chỉ đọc** (getter only).

**Bước 3: thay field trong context** bằng **một tham chiếu** tới flyweight.

**Bước 4: đổi thao tác** để nhận extrinsic làm tham số (`DamageAt(traveled)`).

**Bước 5: đo lại.**

<div class="ba">
<div class="before">
<div class="ba-title">Before: mỗi viên đạn mang cả "bộ hồ sơ"</div>

```csharp
class Bullet : MonoBehaviour {
  Vector3 vel; float age;
  string name; float damage, speed;
  AnimationCurve falloff;   // new mỗi lần
  AudioClip[] sounds;
  void Awake() {
    falloff = LoadCurveFromJson(); // cấp phát!
    GetComponent<Renderer>().material.color = c; // clone!
  }
}
// 5.000 GameObject, 5.000 curve, 5.000 material
```

</div>
<div class="after">
<div class="ba-title">After: context nhỏ + flyweight dùng chung</div>

```csharp
struct Bullet {
  Vector3 pos, vel; float age, traveled;
  BulletType type;   // trỏ tới asset
}
// BulletType (SO): name, damage, speed,
//   falloff, sounds, mesh, material
// 5.000 struct trong 1 mảng + 3 asset
// vẽ bằng DrawMeshInstanced: vài draw call
```

</div>
</div>

> **Vì sao tách dữ liệu ra class riêng mà không chỉ dùng `static`?** `static` cho **một** bộ dữ liệu cho cả class. Flyweight cho **mỗi loại một bộ** (Lửa, Băng, Độc), chọn được qua Inspector, thêm loại mới không cần code.

> **Vì sao flyweight phải bất biến?** Nếu một viên đạn sửa `type.BaseDamage *= 2` để áp buff, **mọi viên đạn cùng loại** (và cả asset trong Editor) đều bị buff. Phần thay đổi theo từng object phải nằm ở extrinsic.

### 7. Examples: ví dụ minh họa

#### Ví dụ cơ bản: tile map

```csharp
[CreateAssetMenu] public class TileType : ScriptableObject
{ public Sprite sprite; public float moveCost = 1; public bool walkable = true; public AudioClip footstep; }

public class Grid2D
{
    private readonly TileType[,] _tiles;          // 256×256 = 65.536 ô, mỗi ô chỉ là một tham chiếu
    public Grid2D(int w, int h) => _tiles = new TileType[w, h];
    public float CostAt(int x, int y) => _tiles[x, y].moveCost;   // vị trí (x,y) là extrinsic, do client truyền vào
}
```

`Tilemap` của Unity hoạt động y như vậy: mỗi ô tham chiếu tới **một** `TileBase` asset dùng chung.

#### Ví dụ thực tế 1: quái vật dùng chung chỉ số gốc

```csharp
[CreateAssetMenu] public class EnemyArchetype : ScriptableObject
{ public float maxHp = 100, moveSpeed = 3; public LootTable loot; public RuntimeAnimatorController anim; }

public class Enemy : MonoBehaviour
{
    [SerializeField] private EnemyArchetype archetype;   // flyweight
    private float _hp;                                   // extrinsic
    private float _speedMultiplier = 1;                  // extrinsic (debuff riêng)
    void OnEnable() => _hp = archetype.maxHp;
    public float Speed => archetype.moveSpeed * _speedMultiplier;
}
```

#### Ví dụ thực tế 2: cỏ và cây trên Terrain

`Terrain` lưu cây dưới dạng `TreeInstance` (struct: vị trí, scale, màu, chỉ số prototype) và một mảng nhỏ `TreePrototype` (prefab/mesh dùng chung). Cỏ (`DetailPrototype`) cũng vậy. Đó là lý do Terrain vẽ được hàng trăm nghìn cây và cỏ.

#### Flyweight có sẵn trong Unity / .NET

- **Prefab asset, ScriptableObject, `sharedMesh`, `sharedMaterial`, `Sprite` atlas**.
- **String interning** của .NET: chuỗi literal giống nhau dùng chung một instance.
- **ECS/DOTS**: `SharedComponentData` và *chunk* gom entity theo dữ liệu chung. Flyweight ở cấp kiến trúc.

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **Tiết kiệm bộ nhớ** đáng kể khi số lượng lớn | **Phức tạp hơn**: phải truyền extrinsic state, phân tách dữ liệu |
| Giảm cấp phát, **giảm GC** | Có thể **tốn CPU hơn** nếu extrinsic phải tính lại mỗi lần |
| **Batching / instancing** tốt hơn (dùng chung mesh và material) | Flyweight **phải bất biến**: dễ bị ai đó sửa nhầm |
| **Một nơi chỉnh số liệu** cho mọi instance | Khó debug khi một thay đổi ảnh hưởng hàng nghìn object |
| Dữ liệu context nhỏ, liền mạch, **thân thiện cache CPU** | Cache trong factory có thể **giữ object mãi** (rò rỉ) nếu không dọn |

### 9. Common Mistakes: lỗi thường gặp

**❌ 1. Sửa flyweight lúc chạy.** `archetype.maxHp += 50` để làm quái "elite" làm mọi quái cùng loại thành elite. Trong Editor, giá trị **ghi vào asset và giữ lại sau khi thoát Play Mode**. ✅ Phần thay đổi để ở extrinsic (`_hpMultiplier`), hoặc `Instantiate(archetype)` để có **bản sao riêng** (khi đó không còn là flyweight nữa, phải có chủ đích).

**❌ 2. Vô tình clone bằng `.material` / `.mesh`.** ✅ Dùng `sharedMaterial`/`sharedMesh` khi chỉ đọc. Dùng `MaterialPropertyBlock` hoặc variant khi cần riêng. Nhớ `Destroy` material đã clone khi object bị hủy.

**❌ 3. Áp dụng khi số lượng ít.** 30 object không cần `DrawMeshInstanced` tự viết. ✅ Đo trước.

**❌ 4. Để extrinsic lọt vào flyweight.** `TreeType.currentHp` thì chặt một cây, mọi cây cùng loại mất máu. ✅ Hỏi: "giá trị này có giống nhau ở mọi instance mọi lúc không?"

**❌ 5. Factory cache không bao giờ dọn.** Tạo flyweight theo key động (VD: theo màu RGB bất kỳ) và cache vĩnh viễn → rò rỉ. ✅ Giới hạn tập key, hoặc dùng cache có hạn mức.

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Flyweight thể hiện nó thế nào |
|---|---|
| **Tách dữ liệu và trạng thái** | Dữ liệu cấu hình (bất biến) tách khỏi trạng thái chạy (thay đổi) |
| **Immutability** | Flyweight an toàn để chia sẻ vì không đổi |
| **Single Source of Truth** | Mỗi loại có đúng một bản dữ liệu |
| **Data-Oriented Design** | Context nhỏ, liền mạch trong mảng, xử lý hàng loạt |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

**a) Shared vs Unshared flyweight.** GoF cho phép một số "flyweight" **không** dùng chung (VD: một node đặc biệt có dữ liệu riêng) nhưng cùng interface, để client đối xử đồng nhất.

**b) Flyweight + "override".** `EnemyArchetype` dùng chung, còn instance có thể có `overrides` (một vài field riêng). Đây là cách **Prefab Variant** của Unity hoạt động: kế thừa từ prefab gốc, chỉ lưu những gì khác.

**c) Struct-of-Arrays (SoA).** Đẩy Flyweight đến cực điểm: thay vì mảng `Bullet` struct, dùng các mảng riêng `positions[]`, `velocities[]`, `typeIds[]`. Đây là bước đầu tiên của DOTS/ECS.

**d) Type Object (Game Programming Patterns).** Robert Nystrom mô tả "Type Object": một class đại diện cho **loại** (BulletType) thay vì dùng kế thừa để tạo loại. Rất gần Flyweight nhưng mục tiêu là **linh hoạt dữ liệu** (thêm loại không cần code), còn Flyweight nhấn mạnh **bộ nhớ**. Trong Unity, SO thường phục vụ cả hai.

### 12. Related Patterns: phân biệt theo Intent

#### Flyweight vs Object Pool (so sánh chi tiết, rất hay nhầm)

| Tiêu chí | Flyweight | Object Pool |
|---|---|---|
| **Intent** | **Chia sẻ** dữ liệu chung giữa nhiều object **cùng lúc** | **Tái sử dụng** object để tránh tạo/hủy |
| **Một instance được dùng bởi** | **Nhiều** client **đồng thời** | **Một** client tại một thời điểm (mượn, trả) |
| **Trạng thái** | Bất biến (intrinsic) | Có thể thay đổi, phải reset khi trả |
| **Giải quyết** | Bộ nhớ do dữ liệu **trùng lặp** | Chi phí **khởi tạo/hủy** và GC |
| **Ví dụ** | `BulletType` SO | Pool các GameObject đạn |

Chúng **bổ sung** cho nhau: pool các viên đạn (context), mỗi viên trỏ tới flyweight `BulletType`.

#### Flyweight vs Singleton

Singleton: **một** instance cho **cả class**. Flyweight: **một** instance cho **mỗi loại/key**, và có nhiều loại.

#### Flyweight vs Prototype

Prototype **copy** object để tạo object mới **độc lập**. Flyweight **không copy**, mà **chia sẻ**. Hay dùng cùng nhau: clone prototype để tạo context, context trỏ tới flyweight.

#### Flyweight + Composite

Composite có nhiều lá giống nhau (cây cảnh, ký tự trong văn bản) thì lá có thể là flyweight. Cha truyền extrinsic (vị trí) khi duyệt.

### 13. Pattern Combination: kết hợp với pattern khác

- **Flyweight + Object Pool:** context được pool, flyweight dùng chung.
- **Flyweight + Factory:** factory đảm bảo không tạo flyweight trùng.
- **Flyweight + State:** state object không có field riêng có thể là flyweight dùng chung giữa nhiều máy trạng thái (VD: `IdleState.Instance` cho 1.000 NPC).
- **Flyweight + Strategy:** strategy không trạng thái là flyweight tự nhiên.
- **Flyweight + Proxy:** smart proxy đếm số người dùng flyweight nặng (asset) để unload.

```mermaid
flowchart LR
    SPAWN[BulletSpawner] -->|Get| POOL[("Object Pool<br/>Bullet context")]
    POOL --> B1[Bullet #1] & B2[Bullet #2] & B3[Bullet #N]
    B1 & B2 & B3 --> T[("BulletType SO<br/>(Flyweight)")]
    T --> MESH[sharedMesh] & MAT["sharedMaterial<br/>(GPU instancing)"]
```

---

## Bài tập thực hành

**Bài 1: tự triển khai.** Tạo hệ thống **thẻ bài** (card game) với 10.000 lá trong mọi bộ bài của mọi người chơi trên server, gồm khoảng 300 loại thẻ. Thiết kế `CardDefinition` (flyweight) và `CardInstance` (context). Instance cần lưu những gì? Không nhìn code mẫu.

<details>
<summary>Xem gợi ý</summary>

`CardDefinition`: tên, art, chi phí, mô tả, hiệu ứng gốc. `CardInstance`: id duy nhất, owner, vị trí (bài trên tay/mộ/sân), buff tạm thời, đã dùng trong lượt chưa. Chi phí hiện tại = `def.cost + instance.costModifier`.

</details>

**Bài 2: refactor.** Cho script `Tree : MonoBehaviour` có field `woodAmount, hp, regrowTime, chopSound, leafColor` và `Start()` gọi `GetComponent<Renderer>().material.color = leafColor`. Refactor để 20.000 cây không tạo 20.000 material, và `woodAmount`/`regrowTime` chỉnh được ở một chỗ.

**Bài 3: kiểm tra khả năng mở rộng.** Thêm yêu cầu: quái "elite" có máu ×2 và màu đỏ. Làm sao không phá flyweight `EnemyArchetype`? So sánh 3 cách: (a) tạo asset `GoblinElite` riêng; (b) field `isElite` + hệ số ở instance; (c) `EliteModifier` SO áp lên archetype.

**Bài 4: giải bằng cách khác.** Thay vì Flyweight, chỉ dùng **Object Pool** cho đạn. Bộ nhớ và GC thay đổi thế nào? Pool giải quyết được vấn đề "5.000 curve trùng lặp" không? Vì sao hai pattern này bổ sung chứ không thay thế nhau?

**Bài 5: tìm trong dự án của bạn.** Mở Frame Debugger ở cảnh đông object nhất. Có object nào lẽ ra batch được nhưng không batch vì "different material"? Tìm `.material` (không phải `sharedMaterial`) trong code. Có ai đang sửa ScriptableObject lúc chạy không?

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Vì rất nhiều object cùng loại nhân bản cùng một dữ liệu, gây tốn RAM, tăng GC, phá batching |
| **What** | Tách trạng thái thành intrinsic (dùng chung, bất biến) và extrinsic (riêng), chia sẻ phần intrinsic |
| **How** | Flyweight chứa intrinsic (SO, mesh, material); context nhỏ giữ extrinsic + tham chiếu; factory đảm bảo không trùng |
| **When** | Số lượng lớn, phần lớn dữ liệu giống nhau, profiler xác nhận vấn đề. **Không** cần khi ít object |
| **Trade-off** | Được: bộ nhớ, GC, batching, một nơi chỉnh số liệu. Mất: phức tạp hơn, phải giữ bất biến, sửa một chỗ ảnh hưởng tất cả |
