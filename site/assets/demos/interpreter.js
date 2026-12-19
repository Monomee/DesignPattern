// Bản JS của ConditionParser ở mục 5: mỗi hàm ứng với một quy tắc ngữ pháp
function parseCondition(src) {
  const t = src.match(/"[^"]*"|\w+|>=|<=|==|!=|\S/g) || [];
  let i = 0;
  const peek = () => (i < t.length ? t[i] : '<hết>');
  const accept = (x) => t[i] === x && ++i > 0;
  const expect = (x) => { if (!accept(x)) throw new Error(`Cần '${x}' nhưng gặp '${peek()}'`); };
  const or = () => { let e = and(); while (accept('or')) e = { op: 'or', kids: [e, and()] }; return e; };
  const and = () => { let e = not(); while (accept('and')) e = { op: 'and', kids: [e, not()] }; return e; };
  const not = () => (accept('not') ? { op: 'not', kids: [not()] } : compare());
  const compare = () => { const l = value(); for (const op of ['>=', '<=', '==', '!=', '>', '<']) if (accept(op)) return { op, kids: [l, value()] }; return l; };
  const value = () => {
    if (accept('(')) { const e = or(); expect(')'); return e; }
    if (i >= t.length) throw new Error('Thiếu giá trị ở cuối biểu thức');
    const x = t[i++];
    if (/^\d/.test(x)) return { num: Number(x) };
    if (accept('(')) { const arg = t[i++]; expect(')'); return { name: `${x}(${arg})` }; }
    return { name: x };
  };
  const e = or();
  if (i < t.length) throw new Error(`Thừa ký tự sau '${peek()}'`);
  return e;
}
const CMP = { '>=': (a, b) => a >= b, '<=': (a, b) => a <= b, '>': (a, b) => a > b, '<': (a, b) => a < b, '==': (a, b) => a === b, '!=': (a, b) => a !== b };
// Ghi kết quả vào node để vẽ. Nhánh bị short-circuit thì không có v.
function evaluate(e, ctx) {
  if (e.num !== undefined) return (e.v = e.num);
  if (e.name) return (e.v = ctx[e.name]);
  const [l, r] = e.kids, a = evaluate(l, ctx);
  if (e.op === 'not') return (e.v = a === 0 ? 1 : 0);
  if (e.op === 'and') return (e.v = a !== 0 && evaluate(r, ctx) !== 0 ? 1 : 0);
  if (e.op === 'or') return (e.v = a !== 0 || evaluate(r, ctx) !== 0 ? 1 : 0);
  return (e.v = CMP[e.op](a, evaluate(r, ctx)) ? 1 : 0);
}
const TEXTS = {
  dragon: ['Quest rồng', 'level >= 10 and questDone("dragon_fire")'],
  herb: ['Thầy thuốc', 'itemCount("herb") >= 3 or reputation("village") >= 50'],
  swamp: ['Đầm lầy', 'not night and (inRegion("swamp") or level >= 10)'],
  broken: ['Câu thiếu ngoặc', 'level >= 10 and (questDone("dragon_fire")'],
};
const CTX = { level: ['level', 9, 10], quest: ['questDone("dragon_fire")', 0, 1], herb: ['itemCount("herb")', 2, 3], rep: ['reputation("village")', 10, 50], night: ['night', 0, 1], swamp: ['inRegion("swamp")', 0, 1] };
const valueOf = (s, k) => CTX[k][s.ctx[k] ? 2 : 1];
const run = (s) => { const e = parseCondition(TEXTS[s.text][1]); evaluate(e, Object.fromEntries(Object.keys(CTX).map((k) => [CTX[k][0], valueOf(s, k)]))); return e; };
demo({
  hint: 'Đổi trạng thái game và nhìn kết quả chạy ngược từ lá lên gốc.',
  init: () => ({ text: 'dragon', ctx: {} }),
  run,
  controls: (s) => ['Designer viết', ...Object.keys(TEXTS).map((k) => [k, TEXTS[k][0], s.text === k]), 'Context, bấm để đổi', ...Object.keys(CTX).map((k) => [`c_${k}`, `${CTX[k][0]} = ${valueOf(s, k)}`])],
  on(s, ev) {
    if (TEXTS[ev]) s.text = ev; else { const k = ev.slice(2); s.ctx[k] = !s.ctx[k]; }
    try { s.say(`Eval(ctx) = ${run(s).v}`); } catch (e) { s.say(`FormatException: ${e.message}`); }
  },
  view(s, ui) {
    const head = ui.code(TEXTS[s.text][1]);
    const sub = (e) => (e.v === undefined ? 'khỏi tính' : e.kids ? (e.v ? 'đúng' : 'sai') : e.num !== undefined ? 'hằng số' : `= ${e.v}`);
    const node = (e) => `<div class="d-node">${ui.box(e.op || e.name || e.num, sub(e), e.v === undefined ? 'off' : !e.kids ? '' : e.v ? 'good' : 'bad')}${e.kids ? `<div class="d-kids">${e.kids.map(node).join('')}</div>` : ''}</div>`;
    try { const e = run(s); return `${head}<div class="d-ast">${node(e)}</div>${ui.note(e.v ? 'Quest mở.' : 'Quest còn khóa.', e.v ? 'good' : 'bad')}`; }
    catch (e) { return head + ui.note(`Console báo ngay khi designer gõ: ${e.message}`, 'bad'); }
  },
});
