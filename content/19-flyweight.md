---
title: Flyweight
slug: flyweight
kind: pattern
order: 19
stage: Chặng 5 — Bộ GoF còn lại
category: Structural
difficulty: 3
frequency: Trung bình (trong game cao hơn bạn nghĩ)
hook: Chia sẻ dữ liệu chung, tiết kiệm bộ nhớ
tagline: Chia sẻ phần trạng thái chung giữa rất nhiều object để tiết kiệm bộ nhớ.
unity: ScriptableObject làm dữ liệu dùng chung, sharedMaterial/sharedMesh, GPU instancing, tile map, đạn và hạt
---

# Flyweight Pattern

<div class="key-box">

**Một vạn zombie không cần một vạn bản sao bảng chỉ số.** Mỗi con chỉ giữ vị trí và máu, rồi cùng trỏ tới **một** bản mô tả "Zombie".

**Ví dụ đời thường:** văn bản có 1 triệu chữ "a" nhưng máy chỉ lưu **một** hình dạng chữ "a". Mỗi lần xuất hiện chỉ lưu **vị trí, cỡ, màu**.

</div>

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

**20.000 cây** trên bản đồ, **5.000 viên đạn** trong trận boss:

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

Tệ hơn, mỗi viên **tự tạo** `AnimationCurve`, `Dictionary` mới. Còn cây thì gọi `renderer.material.color = …`, Unity **clone một material cho từng cây**: 20.000 material, draw call tăng vọt.

**Gãy ở đâu?**

| Vấn đề | Hậu quả |
|---|---|
| **Dữ liệu giống nhau bị nhân bản** | RAM tăng theo số object |
| **Cấp phát lúc spawn** | GC spike, khựng hình |
| **Batching, cache CPU kém** | Material riêng phá batching, dữ liệu phân tán gây cache miss |
| **Khó chỉnh số liệu** | Đổi damage Đạn lửa phải sửa ở mọi instance |

> [!NOTE]
> Mùi code: **rất nhiều** object (hàng trăm trở lên) mà **phần lớn field giống nhau** giữa các object cùng loại.

### 2. Solution & Intent: ý tưởng giải quyết

Chia trạng thái thành hai phần:

| | **Intrinsic** (dùng chung) | **Extrinsic** (riêng) |
|---|---|---|
| **Là gì** | **Giống nhau** ở mọi object cùng loại | **Riêng** từng object |
| **Đạn** | Tên, icon, damage gốc, tốc độ, âm thanh, curve | Vị trí, vận tốc, thời gian sống |
| **Cây** | Mesh, material, LOD, loại gỗ | Vị trí, góc xoay, scale, máu |
| **Lưu ở** | **Flyweight**: một object mỗi loại | **Context**, hoặc client truyền vào |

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

**Quy tắc sống còn:** Flyweight phải **bất biến**. Một object sửa thì **mọi object khác** đều bị ảnh hưởng.

> [!IMPORTANT]
> **Bạn đã dùng Flyweight mỗi ngày**: ScriptableObject dữ liệu, `sharedMaterial`, `sharedMesh`, prefab asset, `Sprite` trong atlas. Bài này giúp bạn dùng có chủ đích và tránh bẫy phá vỡ việc chia sẻ.

### 3. Applicability: khi nào nên và không nên dùng

<div class="cols">
<div>

**✅ Nên dùng**

- **Số lượng lớn**: hàng trăm, hàng nghìn trở lên
- Tách được phần lớn trạng thái riêng ra ngoài
- Profiler xác nhận **bộ nhớ** hoặc **GC** là vấn đề
- Muốn **một nơi chỉnh số liệu** cho mọi instance

</div>
<div>

**❌ Không nên**

- Chỉ **vài chục** object
- Dữ liệu "chung" thật ra **hay bị sửa riêng**
- Truyền trạng thái riêng qua lại làm code **rối** mà không đo được lợi ích

</div>
</div>

> [!TIP]
> Vài chục object thì không cần vì hiệu năng. Nhưng tách cấu hình ra ScriptableObject vẫn đáng làm vì **thiết kế**: designer chỉnh một chỗ, không sợ prefab lệch số.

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
| **Flyweight** | Giữ phần dùng chung (bất biến), nhận phần riêng làm tham số | `BulletType` (SO), `Mesh`, `Material` |
| **Flyweight Factory** | **Mỗi loại chỉ một instance**: trả cái có sẵn hoặc tạo rồi cache | Asset (vốn là duy nhất), `Dictionary` cache |
| **Context** | Phần riêng + tham chiếu tới flyweight | `Bullet` (struct nhỏ) |
| **Client** | Giữ phần riêng, gọi flyweight | `BulletSystem` |

### 5. Implementation: triển khai trong Unity

#### A. Flyweight bằng ScriptableObject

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

Mỗi `Bullet` còn khoảng **40 byte**. 5.000 viên khoảng 200KB, cộng **vài** asset `BulletType`.

#### B. Client: quản lý và vẽ hàng loạt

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
> `GetRange` viết cho gọn, có cấp phát list mới. Bản production dùng mảng `Matrix4x4[1023]` tái sử dụng hoặc `Graphics.RenderMeshInstanced`, material phải bật **Enable GPU Instancing**. Ý chính: **mesh và material dùng chung** cho phép GPU vẽ cả nghìn object trong một lần gọi.

#### C. Flyweight Factory khi dữ liệu tạo lúc chạy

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

#### D. Bẫy kinh điển: `.material` vs `.sharedMaterial`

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

`MaterialPropertyBlock` chính là **phần riêng của material**: material giữ nguyên, màu đi kèm từng renderer.

> [!WARNING]
> Trong URP/HDRP, `MaterialPropertyBlock` làm object **không được SRP Batcher gom**. Cân nhắc vài material variant, hoặc per-instance data của GPU instancing. Luôn **đo bằng Frame Debugger**.

### 6. Refactoring: từ dữ liệu nhân bản sang Flyweight

**Bước 0: đo.** Memory Profiler thấy hàng nghìn `AnimationCurve`, `string` giống nhau. Frame Debugger thấy hàng nghìn draw call.

**Bước 1: phân loại từng field:**

| Field | Giống nhau? | Sửa lúc chạy? | Kết luận |
|---|---|---|---|
| position, velocity, age | Không | Có | **Extrinsic** |
| damage, speed, icon, sounds, curve | Có | Không | **Intrinsic** |
| damage sau buff | Không | Có | **Extrinsic** (tính từ gốc + buff) |

**Bước 2: tạo flyweight** `BulletType`, **chỉ đọc**.

**Bước 3: thay các field đó** bằng **một tham chiếu** tới flyweight.

**Bước 4: đổi thao tác** để nhận phần riêng làm tham số (`DamageAt(traveled)`).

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

<details>
<summary>Vì sao không dùng static? Vì sao phải bất biến?</summary>

- **`static`** chỉ có **một** bộ dữ liệu cho cả class. Flyweight có **mỗi loại một bộ** (Lửa, Băng, Độc), chọn trong Inspector, thêm loại không cần code.
- **Bất biến** vì nếu một viên sửa `type.BaseDamage *= 2`, **mọi viên cùng loại** (và cả asset trong Editor) đều bị buff.

</details>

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

`Tilemap` của Unity cũng vậy: mỗi ô trỏ tới **một** `TileBase` dùng chung.

#### Ví dụ thực tế 1: quái dùng chung chỉ số gốc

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

`Terrain` lưu mỗi cây là một `TreeInstance` (struct: vị trí, scale, màu, chỉ số prototype), cộng một mảng nhỏ `TreePrototype` dùng chung. Cỏ (`DetailPrototype`) cũng vậy, nên mới vẽ được hàng trăm nghìn cây.

#### Có sẵn trong Unity / .NET

- **Prefab asset, ScriptableObject, `sharedMesh`, `sharedMaterial`, `Sprite` atlas**
- **String interning**: chuỗi literal giống nhau dùng chung một instance
- **ECS/DOTS**: `SharedComponentData` gom entity theo dữ liệu chung

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **Tiết kiệm bộ nhớ** khi số lượng lớn | Phải tách dữ liệu, truyền phần riêng |
| **Giảm GC** | Tốn CPU hơn nếu phần riêng phải tính lại |
| **Batching, instancing** tốt hơn | **Phải bất biến**, dễ bị sửa nhầm |
| **Một nơi chỉnh số liệu** | Một thay đổi ảnh hưởng hàng nghìn object |
| Context nhỏ, liền mạch, **hợp cache CPU** | Cache trong factory có thể rò rỉ nếu không dọn |

### 9. Common Mistakes: lỗi thường gặp

<details>
<summary>1. Sửa flyweight lúc chạy</summary>

`archetype.maxHp += 50` để làm quái "elite" làm mọi quái cùng loại thành elite. Trong Editor, giá trị **ghi vào asset và giữ lại sau khi thoát Play Mode**. ✅ Phần thay đổi để ở extrinsic (`_hpMultiplier`), hoặc `Instantiate(archetype)` để có **bản sao riêng** (khi đó không còn là flyweight nữa, phải có chủ đích).

</details>

<details>
<summary>2. Vô tình clone bằng <code>.material</code> / <code>.mesh</code></summary>

✅ Dùng `sharedMaterial`/`sharedMesh` khi chỉ đọc. Dùng `MaterialPropertyBlock` hoặc variant khi cần riêng. Nhớ `Destroy` material đã clone khi object bị hủy.

</details>

<details>
<summary>3. Áp dụng khi số lượng ít</summary>

30 object không cần `DrawMeshInstanced` tự viết. ✅ Đo trước.

</details>

<details>
<summary>4. Để extrinsic lọt vào flyweight</summary>

`TreeType.currentHp` thì chặt một cây, mọi cây cùng loại mất máu. ✅ Hỏi: "giá trị này có giống nhau ở mọi instance mọi lúc không?"

</details>

<details>
<summary>5. Factory cache không bao giờ dọn</summary>

Tạo flyweight theo key động (VD: theo màu RGB bất kỳ) và cache vĩnh viễn → rò rỉ. ✅ Giới hạn tập key, hoặc dùng cache có hạn mức.

</details>

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Thể hiện ở Flyweight |
|---|---|
| **Tách dữ liệu và trạng thái** | Cấu hình bất biến tách khỏi trạng thái chạy |
| **Immutability** | An toàn để chia sẻ vì không đổi |
| **Single Source of Truth** | Mỗi loại đúng một bản dữ liệu |
| **Data-Oriented Design** | Context nhỏ, liền mạch trong mảng |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

<details>
<summary>a) Shared vs Unshared flyweight</summary>

GoF cho phép một số "flyweight" **không** dùng chung (VD: một node đặc biệt có dữ liệu riêng) nhưng cùng interface, để client đối xử đồng nhất.

</details>

<details>
<summary>b) Flyweight + "override"</summary>

`EnemyArchetype` dùng chung, còn instance có thể có `overrides` (một vài field riêng). Đây là cách **Prefab Variant** của Unity hoạt động: kế thừa từ prefab gốc, chỉ lưu những gì khác.

</details>

<details>
<summary>c) Struct-of-Arrays (SoA)</summary>

Đẩy Flyweight đến cực điểm: thay vì mảng `Bullet` struct, dùng các mảng riêng `positions[]`, `velocities[]`, `typeIds[]`. Đây là bước đầu tiên của DOTS/ECS.

</details>

<details>
<summary>d) Type Object (Game Programming Patterns)</summary>

Robert Nystrom mô tả "Type Object": một class đại diện cho **loại** (BulletType) thay vì dùng kế thừa để tạo loại. Rất gần Flyweight nhưng mục tiêu là **linh hoạt dữ liệu** (thêm loại không cần code), còn Flyweight nhấn mạnh **bộ nhớ**. Trong Unity, SO thường phục vụ cả hai.

</details>

### 12. Related Patterns: phân biệt theo Intent

#### Flyweight vs Object Pool: rất hay nhầm

| | Flyweight | Object Pool |
|---|---|---|
| **Intent** | **Chia sẻ** dữ liệu **cùng lúc** | **Tái sử dụng** để khỏi tạo/hủy |
| **Người dùng** | **Nhiều** client **đồng thời** | **Một** client mỗi lúc (mượn, trả) |
| **Trạng thái** | Bất biến | Thay đổi, phải reset |
| **Giải quyết** | Dữ liệu **trùng lặp** | Chi phí **tạo/hủy** và GC |
| **Ví dụ** | `BulletType` SO | Pool các GameObject đạn |

**Bổ sung** cho nhau: pool các viên đạn, mỗi viên trỏ tới một `BulletType`.

#### Các pattern khác

| Pattern | Khác Flyweight ở đâu |
|---|---|
| **Singleton** | **Một** instance cho cả class. Flyweight có **một cho mỗi loại** |
| **Prototype** | **Copy** ra object độc lập. Flyweight **chia sẻ**, không copy |
| **Composite** | Nhiều lá giống nhau thì lá có thể là flyweight, cha truyền vị trí khi duyệt |

### 13. Pattern Combination: kết hợp với pattern khác

| Kết hợp | Để làm gì |
|---|---|
| **+ Object Pool** | Context được pool, flyweight dùng chung |
| **+ Factory** | Không tạo flyweight trùng |
| **+ State** | `IdleState.Instance` dùng chung cho 1.000 NPC (nếu state không có field riêng) |
| **+ Strategy** | Strategy không trạng thái là flyweight tự nhiên |
| **+ Proxy** | Đếm số người dùng asset nặng để unload |

```mermaid
flowchart LR
    SPAWN[BulletSpawner] -->|Get| POOL[("Object Pool<br/>Bullet context")]
    POOL --> B1[Bullet #1] & B2[Bullet #2] & B3[Bullet #N]
    B1 & B2 & B3 --> T[("BulletType SO<br/>(Flyweight)")]
    T --> MESH[sharedMesh] & MAT["sharedMaterial<br/>(GPU instancing)"]
```

---

## Bài tập thực hành

**Bài 1: tự triển khai.** **Card game** có 10.000 lá trên server, khoảng 300 loại thẻ. Thiết kế `CardDefinition` (flyweight) và `CardInstance` (context). Instance cần lưu gì?

<details>
<summary>Xem gợi ý</summary>

`CardDefinition`: tên, art, chi phí, mô tả, hiệu ứng gốc. `CardInstance`: id, owner, vị trí (tay/mộ/sân), buff tạm thời, đã dùng trong lượt chưa. Chi phí hiện tại = `def.cost + instance.costModifier`.

</details>

**Bài 2: refactor.** `Tree : MonoBehaviour` có `woodAmount, hp, regrowTime, chopSound, leafColor`, `Start()` gọi `GetComponent<Renderer>().material.color = leafColor`. Sửa để 20.000 cây không tạo 20.000 material, và `woodAmount`/`regrowTime` chỉnh ở một chỗ.

**Bài 3: mở rộng.** Quái "elite" máu ×2, màu đỏ, mà không phá `EnemyArchetype`. So sánh: (a) asset `GoblinElite` riêng; (b) `isElite` + hệ số ở instance; (c) `EliteModifier` SO áp lên archetype.

**Bài 4: giải cách khác.** Chỉ dùng **Object Pool** cho đạn. Có giải quyết được "5.000 curve trùng lặp" không? Vì sao hai pattern bổ sung chứ không thay thế nhau?

**Bài 5: dự án của bạn.** Mở Frame Debugger ở cảnh đông nhất: object nào không batch vì "different material"? Tìm `.material` trong code. Có ai sửa ScriptableObject lúc chạy không?

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Rất nhiều object cùng loại nhân bản cùng dữ liệu: tốn RAM, tăng GC, phá batching |
| **What** | Tách thành intrinsic (chung, bất biến) và extrinsic (riêng), chia sẻ phần chung |
| **How** | Flyweight giữ phần chung (SO, mesh, material), context nhỏ giữ phần riêng + tham chiếu |
| **When** | Số lượng lớn, dữ liệu phần lớn giống nhau, profiler xác nhận. Không cần khi ít object |
| **Trade-off** | Được: bộ nhớ, GC, batching, một nơi chỉnh. Mất: phức tạp hơn, phải giữ bất biến |
