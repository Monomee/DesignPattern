const num = (x) => String(+x.toFixed(1));
// Công thức và Priority đúng như mục 5. Trả về mô tả; đặt c.cancelled để dừng chuỗi.
const MODS = {
  Invulnerable: [0, (c) => { c.cancelled = true; return 'chặn hẳn'; }],
  Dodge: [10, (c) => { if (c.type === 'True' || Math.random() >= 0.5) return 'không né được'; c.cancelled = true; return 'né!'; }],
  Shield: [20, (c, s) => { const a = Math.min(s.shield, c.amount); s.shield -= a; c.amount -= a; if (c.amount <= 0) c.cancelled = true; return `hấp thụ ${num(a)}`; }],
  Armor: [30, (c) => { const def = c.type === 'Physical' ? 50 : 0; c.amount *= 100 / (100 + def); return `giáp ${def}`; }],
  Thorns: [90, (c) => (c.type === 'True' ? 'không phản True' : `phản ${num(c.amount * 0.2)}`)],
};
demo({
  hint: 'Đánh vài lần cho vỡ khiên. Rồi bật Invulnerable.',
  init: () => ({ hp: 100, shield: 50, on: { Shield: true, Armor: true }, trace: {}, final: null }),
  controls: (s) => ['Trong chuỗi', ...Object.keys(MODS).map((k) => [k, k, !!s.on[k]]), 'TakeDamage', ['Physical', '40 Physical', undefined, s.hp <= 0], ['True', '40 True', undefined, s.hp <= 0]],
  on(s, ev) {
    s.trace = {}; s.final = null;
    if (MODS[ev]) {
      s.on[ev] = !s.on[ev];
      if (ev === 'Shield' && s.on.Shield) s.shield = 50;
      return s.say(`${s.on[ev] ? 'AddModifier' : 'RemoveModifier'}(${ev}Modifier)`);
    }
    const c = { amount: 40, type: ev, cancelled: false };
    for (const k of Object.keys(MODS)) if (s.on[k] && !c.cancelled) { const text = MODS[k][1](c, s); s.trace[k] = `${text}, còn ${num(c.cancelled ? 0 : c.amount)}`; }
    s.final = c.cancelled ? 0 : c.amount;
    s.hp = Math.max(0, s.hp - s.final);
    s.say(`40 ${ev} đi vào, ${num(s.final)} tới máu`);
  },
  view(s, ui) {
    const active = Object.keys(MODS).filter((k) => s.on[k]);
    const idle = (k) => (s.final !== null ? 'không tới lượt' : k === 'Shield' ? `khiên ${num(s.shield)}` : 'chờ');
    return ui.flow(ui.box('Đòn đánh', '40'), active.map((k) => ui.box(`${k} (${MODS[k][0]})`, s.trace[k] || idle(k), s.trace[k] ? 'on' : s.final === null ? '' : 'off')), ui.box('Máu', s.final === null ? num(s.hp) : `−${num(s.final)}`, s.final ? 'bad' : '')) +
      ui.bar(`Máu: ${num(s.hp)}`, s.hp, 100) + ui.note('Số trong ngoặc là Priority, nhỏ chạy trước. Dodge có 50% cơ hội né.');
  },
});
