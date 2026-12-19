---
title: Interpreter
slug: interpreter
kind: pattern
order: 24
stage: Chặng 5 — Bộ GoF còn lại
category: Behavioral
difficulty: 4
frequency: Thấp
hook: Biến ngôn ngữ nhỏ thành cây class
tagline: Biểu diễn ngữ pháp của một ngôn ngữ nhỏ bằng cây class, mỗi class biết tự diễn giải chính nó.
unity: Điều kiện quest/hội thoại do designer viết, công thức chỉ số, lệnh console debug, mô tả kỹ năng, luật AI dạng dữ liệu
---

# Interpreter Pattern

<div class="key-box">

**Designer cứ phải nhờ bạn viết thêm `if` cho mỗi điều kiện quest?** Hãy cho họ một **ngôn ngữ nhỏ**. Mỗi phần của câu (số, biến, phép AND, so sánh) là một object biết tự tính giá trị.

**Ví dụ đời thường:** bản nhạc. Nốt, dấu lặng, nhịp là **ngữ pháp**, một bản nhạc là **câu**, nhạc công là **interpreter** đọc ký hiệu và chơi ra âm thanh.

</div>

> [!NOTE]
> Interpreter của GoF **không** dạy viết parser (từ text sang cây), mà tập trung vào **biểu diễn và diễn giải cây**. Bài này kèm một parser nhỏ cho trọn ví dụ.

---

## Giai đoạn 1 — Why & What

### 1. Problem: vấn đề đặt ra

RPG có hàng trăm quest, mỗi cái có **điều kiện** để mở:

- "Cấp ≥ 10 **và** đã xong quest *Rồng Lửa*"
- "Có ≥ 3 *Thảo dược* **hoặc** danh vọng với làng ≥ 50"
- "**Không** phải ban đêm **và** (ở Vùng Đầm Lầy **hoặc** đang cưỡi ngựa)"

Viết mỗi điều kiện thành code:

```csharp
public class QuestConditions
{
    public static bool CanStartDragonQuest2(Player p) =>
        p.Level >= 10 && p.Quests.IsCompleted("dragon_fire");

    public static bool CanTalkToHerbalist(Player p) =>
        p.Inventory.Count("herb") >= 3 || p.Reputation("village") >= 50;

    // ... 300 hàm như vậy. Designer muốn đổi 10 thành 12 thì phải tạo ticket, chờ build mới.
}
```

Thử "dữ liệu hóa" bằng field cố định:

```csharp
[System.Serializable]
public class QuestCondition
{
    public int minLevel;
    public string requiredQuest;
    public string requiredItem; public int requiredItemCount;
    // ❌ không biểu diễn được OR, NOT, lồng nhau. Mỗi loại điều kiện mới lại thêm field.
}
```

**Gãy ở đâu?**

| Vấn đề | Hậu quả |
|---|---|
| **Điều kiện cứng trong code** | Thay đổi nhỏ cũng cần lập trình viên + build lại |
| **Field cố định không đủ biểu đạt** | Không có AND/OR/NOT lồng nhau |
| **Không mod, không hot-reload** | Không cập nhật qua server được |
| **Trùng lặp** | "Cấp ≥ X" viết lại ở 300 hàm |

> [!NOTE]
> Mùi code: nhiều bài toán đều là **tổ hợp** của vài phần tử cơ bản (so sánh, AND, OR, NOT, biến, số), và **người không lập trình** cần tạo ra các tổ hợp đó.

### 2. Solution & Intent: ý tưởng giải quyết

**1. Viết ngữ pháp** của ngôn ngữ nhỏ:

```
expr    := or
or      := and ( "or" and )*
and     := not ( "and" not )*
not     := "not" not | compare
compare := value ( (">=" | "<=" | "==" | "!=" | ">" | "<") value )?
value   := NUMBER | IDENT | IDENT "(" STRING ")" | "(" expr ")"
```

**2. Mỗi quy tắc là một class** trong cây cú pháp (AST):

- **Terminal** (lá): `Number(10)`, `Variable("level")`, `Function("questDone", "dragon_fire")`
- **Non-terminal** (nút trong): `And(left, right)`, `Or`, `Not(inner)`, `Compare(op, left, right)`

**3. Mỗi class có `Interpret(context)`**: lá trả giá trị, nút trong gọi con rồi kết hợp.

Câu `level >= 10 and questDone("dragon_fire")` thành **cây object**:

```mermaid
flowchart TD
    AND((and)) --> GE((">="))
    AND --> QD["questDone('dragon_fire')"]
    GE --> LV[level]
    GE --> N10[10]
    style AND fill:#fde68a,stroke:#b45309,color:#1f2937
    style GE fill:#fde68a,stroke:#b45309,color:#1f2937
    style QD fill:#bbf7d0,stroke:#15803d,color:#1f2937
    style LV fill:#bbf7d0,stroke:#15803d,color:#1f2937
    style N10 fill:#bbf7d0,stroke:#15803d,color:#1f2937
```

*Vàng: non-terminal. Xanh: terminal.* `Interpret` chạy **đệ quy** từ gốc xuống lá rồi gộp kết quả ngược lên.

### 3. Applicability: khi nào nên và không nên dùng

<div class="cols">
<div>

**✅ Nên dùng**

- **Ngôn ngữ nhỏ, ngữ pháp đơn giản**, lặp đi lặp lại (điều kiện, công thức, lệnh)
- **Người không lập trình** (designer, writer, modder) viết các câu
- **Đổi logic không cần build lại** (server, mod)
- **Hiệu năng không quá quan trọng**, đánh giá ít lần

</div>
<div>

**❌ Không nên**

- Ngữ pháp **phức tạp** (vòng lặp, hàm, kiểu dữ liệu): dùng **MoonSharp** (Lua), **Ink**, **Yarn Spinner**, **NCalc**
- Chạy **mỗi frame cho hàng nghìn object**
- Chỉ có **vài điều kiện** cố định
- Đã có công cụ **trực quan** (node graph, SO lồng nhau)

</div>
</div>

> [!TIP]
> 5 quest đơn giản thì **không** cần. Interpreter đáng giá khi có **hàng trăm** câu, do **người khác** viết, và **hay đổi**. Đây là pattern rất dễ bị làm quá sớm.

---

## Giai đoạn 2 — How

### 4. Structure: cấu trúc tổng quát

```mermaid
classDiagram
    class IExpression {
        <<interface>>
        +Interpret(Context) Value
    }
    class TerminalExpression {
        +Interpret(Context) Value
    }
    class NonTerminalExpression {
        -IExpression[] children
        +Interpret(Context) Value
    }
    class Context {
        +Lookup(name) Value
    }
    class Client
    IExpression <|.. TerminalExpression
    IExpression <|.. NonTerminalExpression
    NonTerminalExpression o--> IExpression : con
    Client --> IExpression : dựng hoặc parse cây
    Client --> Context
    IExpression ..> Context : đọc dữ liệu
```

| Vai trò | Trách nhiệm | Trong ví dụ |
|---|---|---|
| **AbstractExpression** | Interface chung | `IExpr` (method `Eval`) |
| **TerminalExpression** | Lá: hằng số, biến, hàm truy vấn | `NumberExpr`, `VarExpr`, `FuncExpr` |
| **NonTerminalExpression** | Nút trong: kết hợp con | `AndExpr`, `OrExpr`, `NotExpr`, `CompareExpr` |
| **Context** | Biến, trạng thái game | `GameContext` |
| **Client** | Dựng cây (bằng tay hoặc parser) rồi gọi | `QuestDef` |

Đây chính là **Composite**: terminal là Leaf, non-terminal là Composite. Interpreter = Composite **áp dụng cho ngữ pháp**.

### 5. Implementation: triển khai trong Unity

#### A. Cây biểu thức

```csharp
public interface IGameContext
{
    float GetVar(string name);                       // level, gold, hour...
    float Call(string func, string arg);             // questDone("x"), itemCount("herb")...
}

public interface IExpr { float Eval(IGameContext ctx); }    // dùng float cho mọi thứ: bool = 0/1

public sealed class NumberExpr : IExpr
{
    private readonly float _v; public NumberExpr(float v) => _v = v;
    public float Eval(IGameContext _) => _v;
    public override string ToString() => _v.ToString(System.Globalization.CultureInfo.InvariantCulture);
}

public sealed class VarExpr : IExpr
{
    private readonly string _name; public VarExpr(string n) => _name = n;
    public float Eval(IGameContext c) => c.GetVar(_name);
    public override string ToString() => _name;
}

public sealed class FuncExpr : IExpr
{
    private readonly string _func, _arg;
    public FuncExpr(string f, string a) { _func = f; _arg = a; }
    public float Eval(IGameContext c) => c.Call(_func, _arg);
    public override string ToString() => $"{_func}(\"{_arg}\")";
}

public sealed class AndExpr : IExpr
{
    private readonly IExpr _l, _r; public AndExpr(IExpr l, IExpr r) { _l = l; _r = r; }
    public float Eval(IGameContext c) => _l.Eval(c) != 0 && _r.Eval(c) != 0 ? 1 : 0;   // short-circuit
    public override string ToString() => $"({_l} and {_r})";
}

public sealed class OrExpr : IExpr
{
    private readonly IExpr _l, _r; public OrExpr(IExpr l, IExpr r) { _l = l; _r = r; }
    public float Eval(IGameContext c) => _l.Eval(c) != 0 || _r.Eval(c) != 0 ? 1 : 0;
    public override string ToString() => $"({_l} or {_r})";
}

public sealed class NotExpr : IExpr
{
    private readonly IExpr _e; public NotExpr(IExpr e) => _e = e;
    public float Eval(IGameContext c) => _e.Eval(c) == 0 ? 1 : 0;
    public override string ToString() => $"not {_e}";
}

public sealed class CompareExpr : IExpr
{
    private readonly string _op; private readonly IExpr _l, _r;
    public CompareExpr(string op, IExpr l, IExpr r) { _op = op; _l = l; _r = r; }
    public float Eval(IGameContext c)
    {
        float a = _l.Eval(c), b = _r.Eval(c);
        bool res = _op switch
        {
            ">=" => a >= b, "<=" => a <= b, ">" => a > b, "<" => a < b,
            "==" => Mathf.Approximately(a, b), "!=" => !Mathf.Approximately(a, b),
            _ => throw new System.InvalidOperationException(_op)
        };
        return res ? 1 : 0;
    }
    public override string ToString() => $"{_l} {_op} {_r}";
}
```

Dựng cây **bằng tay** để thấy bản chất:

```csharp
// level >= 10 and questDone("dragon_fire")
IExpr cond = new AndExpr(
    new CompareExpr(">=", new VarExpr("level"), new NumberExpr(10)),
    new FuncExpr("questDone", "dragon_fire"));

bool ok = cond.Eval(gameContext) != 0;
```

#### B. Context: cầu nối tới trạng thái game

```csharp
public class GameContext : IGameContext
{
    private readonly Player _p; private readonly WorldClock _clock;
    public GameContext(Player p, WorldClock clock) { _p = p; _clock = clock; }

    public float GetVar(string name) => name switch
    {
        "level" => _p.Level,
        "gold"  => _p.Gold,
        "hour"  => _clock.Hour,
        "night" => _clock.IsNight ? 1 : 0,
        _ => throw new System.ArgumentException($"Biến không tồn tại: {name}")
    };

    public float Call(string func, string arg) => func switch
    {
        "questDone"  => _p.Quests.IsCompleted(arg) ? 1 : 0,
        "itemCount"  => _p.Inventory.Count(arg),
        "reputation" => _p.Reputation(arg),
        "inRegion"   => _p.CurrentRegion == arg ? 1 : 0,
        _ => throw new System.ArgumentException($"Hàm không tồn tại: {func}")
    };
}
```

**Context là "API" mà ngôn ngữ được phép chạm vào game.** Designer chỉ dùng được những gì bạn cho phép, an toàn hơn nhiều so với chạy script tùy ý.

#### C. Parser nhỏ: từ text sang cây

```csharp
public static class ConditionParser
{
    public static IExpr Parse(string src)
    {
        var p = new P(Tokenize(src));
        var e = p.Or();
        if (!p.End) throw new System.FormatException($"Thừa ký tự sau '{p.Peek}'");
        return e;
    }

    private static List<string> Tokenize(string s)
    {
        var tokens = new List<string>(); int i = 0;
        while (i < s.Length)
        {
            char ch = s[i];
            if (char.IsWhiteSpace(ch)) { i++; continue; }
            if (char.IsLetter(ch) || ch == '_')
            { int st = i; while (i < s.Length && (char.IsLetterOrDigit(s[i]) || s[i] == '_')) i++; tokens.Add(s[st..i]); continue; }
            if (char.IsDigit(ch))
            { int st = i; while (i < s.Length && (char.IsDigit(s[i]) || s[i] == '.')) i++; tokens.Add(s[st..i]); continue; }
            if (ch == '"')
            { int st = ++i; while (i < s.Length && s[i] != '"') i++; tokens.Add("\"" + s[st..i]); i++; continue; }
            if (i + 1 < s.Length && (s.Substring(i, 2) is ">=" or "<=" or "==" or "!="))
            { tokens.Add(s.Substring(i, 2)); i += 2; continue; }
            tokens.Add(ch.ToString()); i++;
        }
        return tokens;
    }

    // Mỗi method ứng với một quy tắc ngữ pháp, nên cấu trúc code giống hệt ngữ pháp.
    private class P
    {
        private readonly List<string> _t; private int _i;
        public P(List<string> t) => _t = t;
        public bool End => _i >= _t.Count;
        public string Peek => End ? "<hết>" : _t[_i];
        private bool Accept(string tok) { if (!End && _t[_i] == tok) { _i++; return true; } return false; }
        private void Expect(string tok) { if (!Accept(tok)) throw new System.FormatException($"Cần '{tok}' nhưng gặp '{Peek}'"); }

        public IExpr Or()  { var e = And(); while (Accept("or"))  e = new OrExpr(e, And());  return e; }
        public IExpr And() { var e = Not(); while (Accept("and")) e = new AndExpr(e, Not()); return e; }
        public IExpr Not() => Accept("not") ? new NotExpr(Not()) : Compare();
        public IExpr Compare()
        {
            var l = Value();
            foreach (var op in new[] { ">=", "<=", "==", "!=", ">", "<" })
                if (Accept(op)) return new CompareExpr(op, l, Value());
            return l;
        }
        public IExpr Value()
        {
            if (Accept("(")) { var e = Or(); Expect(")"); return e; }
            if (End) throw new System.FormatException("Thiếu giá trị ở cuối biểu thức");
            var tok = _t[_i++];
            if (char.IsDigit(tok[0]))
                return new NumberExpr(float.Parse(tok, System.Globalization.CultureInfo.InvariantCulture));
            if (Accept("("))
            {
                var arg = _t[_i++]; Expect(")");
                return new FuncExpr(tok, arg.TrimStart('"'));
            }
            return new VarExpr(tok);
        }
    }
}
```

> [!WARNING]
> Nhớ `CultureInfo.InvariantCulture` khi parse số. Trên máy locale tiếng Việt hoặc tiếng Đức, `float.Parse("1.5")` có thể hiểu dấu chấm là phân cách hàng nghìn: bug "chỉ xảy ra trên máy người chơi châu Âu".

#### D. ScriptableObject cho designer

```csharp
[CreateAssetMenu(menuName = "Quest/Quest")]
public class QuestDef : ScriptableObject
{
    public string id;
    [TextArea] public string startCondition = "level >= 10 and questDone(\"dragon_fire\")";

    private IExpr _compiled;                                     // parse một lần, dùng nhiều lần
    public bool CanStart(IGameContext ctx) => (_compiled ??= ConditionParser.Parse(startCondition)).Eval(ctx) != 0;

#if UNITY_EDITOR
    void OnValidate()                                            // báo lỗi cú pháp ngay khi designer gõ
    {
        _compiled = null;
        try { ConditionParser.Parse(startCondition); }
        catch (System.Exception e) { Debug.LogError($"[{name}] Điều kiện lỗi: {e.Message}", this); }
    }
#endif
}
```

Designer gõ `itemCount("herb") >= 3 or reputation("village") >= 50` vào Inspector. Sai cú pháp thì Console báo ngay.

### 6. Refactoring: từ 300 hàm điều kiện sang Interpreter

**Bước 1: tìm "ngữ pháp" ẩn.** 300 hàm chỉ dùng so sánh số, AND/OR/NOT và khoảng 6 truy vấn (`Level`, `IsCompleted`, `Count`, `Reputation`, `Region`, `IsNight`).

**Bước 2: viết cây biểu thức** và `Context` chứa đúng 6 truy vấn đó.

**Bước 3: viết parser** (hoặc dùng SO lồng nhau nếu không muốn text).

**Bước 4: chuyển dần** từng hàm `CanX` thành chuỗi trong `QuestDef`. Test: với 20 trạng thái player ngẫu nhiên, kết quả cũ và mới phải giống nhau.

**Bước 5: xóa `QuestConditions.cs`.**

<div class="ba">
<div class="before">
<div class="ba-title">Before: mỗi điều kiện là một hàm C#</div>

```csharp
static bool CanStartDragonQuest2(Player p) =>
  p.Level >= 10 &&
  p.Quests.IsCompleted("dragon_fire");

static bool CanTalkToHerbalist(Player p) =>
  p.Inventory.Count("herb") >= 3 ||
  p.Reputation("village") >= 50;
// × 300. Đổi 10 → 12: ticket + build
```

</div>
<div class="after">
<div class="ba-title">After: điều kiện là dữ liệu, designer tự viết</div>

```text
dragon_quest_2.asset
  startCondition: level >= 10 and questDone("dragon_fire")

herbalist.asset
  startCondition: itemCount("herb") >= 3
                  or reputation("village") >= 50
```

```csharp
quest.CanStart(ctx)   // một dòng cho mọi quest
```

</div>
</div>

<details>
<summary>Vì sao cần interface chung và mỗi quy tắc một class?</summary>

- **Interface `IExpr`:** node `And` không cần biết con là so sánh, hàm hay một `Or` khác. Nhờ đó cây lồng **bao nhiêu tầng cũng được**.
- **Mỗi quy tắc một class:** nhỏ, một ý nghĩa, test riêng được. Thêm `xor` là một class mới + một quy tắc trong parser.

</details>

### 7. Examples: ví dụ minh họa

#### Ví dụ cơ bản: công thức sát thương do designer viết

```text
damage = atk * (1 + str / 100) - def * 0.5
```

Thêm `AddExpr`, `SubExpr`, `MulExpr`, `DivExpr`. Ngữ pháp: `expr := term (("+"|"-") term)*`, `term := factor (("*"|"/") factor)*`. Cân bằng game bằng cách sửa chuỗi trong SO.

#### Ví dụ thực tế 1: console lệnh debug

```text
> give sword 3
> teleport 120 0 45
> set timescale 0.2
> spawn goblin 10 near player
```

Ngữ pháp: `command := VERB arg*`. Interpreter tạo ra command object rồi chạy (kết hợp **Command**).

#### Ví dụ thực tế 2: mô tả kỹ năng có tham số động

```text
"Gây {damage * 1.5} sát thương lửa và làm chậm {slow * 100}% trong {duration} giây."
```

Tìm các đoạn `{...}`, parse thành biểu thức, đánh giá với chỉ số hiện tại. Tooltip luôn đúng số liệu.

#### Có sẵn hoặc liên quan

- **Regex**: interpreter cho ngôn ngữ mẫu chuỗi
- **`System.Linq.Expressions`**: cây biểu thức **compile** được thành delegate. IL2CPP không hỗ trợ sinh code lúc chạy nên phải diễn giải, chậm hơn
- **Shader Graph, điều kiện chuyển của Animator, Visual Scripting**: "ngôn ngữ" dạng đồ thị
- **Ink, Yarn Spinner, MoonSharp (Lua)**: chuyển sang khi ngôn ngữ của bạn lớn dần

---

## Giai đoạn 3 — Trade-offs

### 8. Pros & Cons

| ✅ Ưu điểm | ❌ Nhược điểm |
|---|---|
| **Designer, modder tự viết logic** | **Chậm hơn** code biên dịch |
| Thêm toán tử là thêm một class | Ngữ pháp **lớn** làm số class bùng nổ |
| Mỗi quy tắc một class, **dễ test** | **Thông báo lỗi** phải đầu tư (dòng, cột, gợi ý) |
| Cập nhật được qua **server, mod** | Tự viết **parser**, công cụ, tài liệu |
| **Sandbox**: chỉ chạm được những gì Context cho phép | Dễ **over-engineer** khi chỉ cần vài field |

### 9. Common Mistakes: lỗi thường gặp

<details>
<summary>1. Tự chế ngôn ngữ lập trình đầy đủ</summary>

Bắt đầu bằng điều kiện, rồi thêm biến, vòng lặp, hàm, cuối cùng tạo ra một ngôn ngữ tệ hơn Lua. ✅ Giữ ngôn ngữ **nhỏ và chuyên biệt**. Khi cần nhiều hơn, dùng **MoonSharp/Lua, Ink, Yarn** có sẵn.

</details>

<details>
<summary>2. Parse lại mỗi lần đánh giá</summary>

`ConditionParser.Parse(text).Eval(ctx)` trong `Update()` gây cấp phát và chậm. ✅ Parse **một lần**, cache cây (như `_compiled` ở mục 5D).

</details>

<details>
<summary>3. Lỗi chỉ phát hiện lúc chạy</summary>

Designer gõ sai tên hàm `questDon(...)` và chỉ biết khi người chơi đến đó. ✅ **Validate lúc Editor** (`OnValidate`, menu "Validate all quests", chạy trong CI) kiểm tra cả cú pháp lẫn tên biến/hàm.

</details>

<details>
<summary>4. Parse số phụ thuộc locale</summary>

✅ `CultureInfo.InvariantCulture`.

</details>

<details>
<summary>5. Context cho phép quá nhiều</summary>

Cho script gọi reflection tới bất kỳ method nào, và file mod trở thành lỗ hổng bảo mật. ✅ **Whitelist** biến và hàm trong Context.

</details>

<details>
<summary>6. Dùng Interpreter khi chỉ cần dữ liệu</summary>

5 quest chỉ cần "cấp tối thiểu". ✅ Một field `int minLevel`.

</details>

### 10. Design Principles: nguyên lý thiết kế liên quan

| Nguyên lý | Thể hiện ở Interpreter |
|---|---|
| **Data-driven design** | Logic thành dữ liệu, ai cũng chỉnh được |
| **Open/Closed** | Thêm toán tử, hàm mà không sửa node cũ |
| **Single Responsibility** | Mỗi class một quy tắc ngữ pháp |
| **Composite** | Cây đệ quy, đối xử lá và nút như nhau |
| **Least privilege** | Context chỉ lộ đúng thứ ngôn ngữ cần |

---

## Giai đoạn 4 — Advanced

### 11. Variations: các biến thể

<details>
<summary>a) Tree-walking interpreter</summary>

(bài này): đơn giản, đủ nhanh cho điều kiện và công thức.

</details>

<details>
<summary>b) Compile sang delegate:</summary>

Duyệt cây một lần để tạo `Func<IGameContext, float>` lồng nhau (closure), rồi gọi delegate thay vì duyệt cây. Nhanh hơn, vẫn chạy được trên IL2CPP (không cần sinh IL).

```csharp
// Mỗi node có thêm Compile() trả về delegate:
// AndExpr.Compile() => { var l = _l.Compile(); var r = _r.Compile(); return c => l(c) != 0 && r(c) != 0 ? 1 : 0; }
```

</details>

<details>
<summary>c) Bytecode + stack VM:</summary>

Biên dịch cây thành mảng lệnh (`PUSH 10`, `LOAD level`, `GE`, `AND`) và chạy bằng vòng lặp. Nhanh và không đệ quy. Đây là cách Lua và nhiều ngôn ngữ thực tế làm (xem chương "Bytecode" trong *Game Programming Patterns*).

</details>

<details>
<summary>d) Không dùng text: cây ScriptableObject/SerializeReference</summary>

Designer dựng cây trong Inspector (`AndCondition` chứa list `[SerializeReference] ICondition`). Không cần parser, không lỗi cú pháp, nhưng khó đọc khi cây lớn. Nhiều studio chọn cách này cho điều kiện quest.

</details>

<details>
<summary>e) Visitor thay cho <code>Interpret()</code> trong node:</summary>

Khi có nhiều thao tác trên cây (đánh giá, in đẹp, kiểm tra biến, tối ưu hằng số), tách chúng ra thành Visitor (xem bài [Visitor](visitor.html)).

</details>

### 12. Related Patterns: phân biệt theo Intent

#### Interpreter vs Composite

| | Interpreter | Composite |
|---|---|---|
| **Intent** | **Diễn giải câu** của một ngôn ngữ | Biểu diễn **cây phần–toàn thể** |
| **Cấu trúc** | **Là** một Composite | Tổng quát hơn |
| **Ý nghĩa của cây** | Cây **cú pháp** | Cây **cấu trúc**: thư mục, UI, trang bị |
| **Thao tác chính** | `Interpret(context)` ra giá trị | Bất kỳ (`Draw`, `GetCost`…) |

**Interpreter = Composite + ngữ pháp + context.**

#### Các pattern khác

| Pattern | Quan hệ với Interpreter |
|---|---|
| **Visitor** | Tách thao tác **ra ngoài** node. AST có nhiều thao tác thì chuyển sang Visitor |
| **Strategy** | Chọn thuật toán **có sẵn trong code**. Interpreter **dựng** thuật toán từ dữ liệu |
| **Command** | Interpreter **phân tích** câu lệnh, Command **thực thi** (và undo): `GiveItemCommand` |
| **Flyweight** | Terminal giống nhau (`NumberExpr(0)`, `VarExpr("level")`) dùng chung một instance |

### 13. Pattern Combination: kết hợp với pattern khác

| Kết hợp | Để làm gì |
|---|---|
| **+ Composite** | Bản chất của cây biểu thức |
| **+ Visitor** | Nhiều thao tác trên AST |
| **+ Command** | Console lệnh, script cutscene |
| **+ Flyweight** | Chia sẻ terminal giống nhau |
| **+ Iterator** | Duyệt cây để tối ưu, kiểm tra |
| **+ Observer** | Đánh giá lại khi biến thay đổi (không phải mỗi frame): quest "sáng lên" khi lên cấp 10 |

```mermaid
flowchart LR
    SO["QuestDef.asset<br/>startCondition (text)"] --> PARSE["ConditionParser<br/>(parse một lần)"]
    PARSE --> TREE[("Cây IExpr<br/>Composite")]
    TREE -- "Eval(ctx)" --> RES{true / false}
    CTX["GameContext<br/>(whitelist biến/hàm)"] -.-> TREE
    EV{{"event LevelUp / QuestCompleted<br/>(Observer)"}} -- "đánh giá lại" --> TREE
    TREE -- Accept --> VAL["ValidateVisitor<br/>(Editor / CI)"]
```

---

## Bài tập thực hành

**Bài 1: tự triển khai.** Interpreter cho **công thức số** (`+ - * /`, ngoặc, biến `atk`, `str`, `level`), có parser. `atk * (1 + str / 100)` với `atk=50, str=20` phải ra `60`.

<details>
<summary>Xem gợi ý</summary>

Độ ưu tiên nằm ở **tầng của ngữ pháp**: `expr` (cộng trừ) gọi `term` (nhân chia) gọi `factor` (số, biến, ngoặc). Nhân chia nằm sâu hơn nên được nhóm trước.

</details>

**Bài 2: refactor.** 20 hàm `bool CanOpenDialogueX(Player p)` trong một file. Chuyển sang `DialogueDef.condition` (string) + interpreter. Test so kết quả cũ và mới với 50 trạng thái ngẫu nhiên.

**Bài 3: mở rộng.** Thêm (a) toán tử `xor`; (b) hàm `random(0.3)` (đúng với xác suất 30%); (c) báo lỗi có **vị trí** ("Lỗi ở cột 17: cần ')'"). Mỗi yêu cầu sửa file nào? `random` làm hỏng tính chất gì (kiểm tra 2 lần ra khác nhau)?

**Bài 4: giải cách khác.** Dựng điều kiện bằng `[SerializeReference] ICondition` lồng nhau trong Inspector (`AllOf`, `AnyOf`, `Not`, `LevelAtLeast`, `QuestCompleted`). Designer thích cách nào? Cách nào dễ xem trong Git diff? Cách nào không thể sai cú pháp?

**Bài 5: dự án của bạn.** Tìm nơi designer hay nhờ bạn sửa một con số, một điều kiện. Tìm file có rất nhiều hàm cùng "hình dạng".

---

## Tóm tắt: 5 câu hỏi cốt lõi

| Câu hỏi | Trả lời |
|---|---|
| **Why** | Logic dạng tổ hợp (điều kiện, công thức) bị cứng trong code, người không lập trình không chỉnh được |
| **What** | Biểu diễn ngữ pháp của ngôn ngữ nhỏ bằng cây class, mỗi node tự diễn giải |
| **How** | Terminal + non-terminal cùng interface `Interpret(ctx)`, parser chuyển text thành cây, Context là whitelist truy cập game |
| **When** | Ngôn ngữ nhỏ, nhiều câu, người khác viết, đổi không cần build. Không dùng cho ngữ pháp lớn (Lua/Ink) hoặc vài điều kiện |
| **Trade-off** | Được: data-driven, dễ mở rộng, sandbox. Mất: chậm hơn code, tự làm parser và báo lỗi, dễ over-engineer |
