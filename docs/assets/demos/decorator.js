// Mỗi lớp bọc lớp trong, giống code mục 5
const pistol = { fire: (shot, out) => out.push(shot), cooldown: 0.4, describe: 'Pistol' };
const WRAP = {
  FireRounds: (w) => ({ ...w, fire: (s, o) => w.fire({ ...s, burn: s.burn + 3 }, o), describe: `${w.describe} + Lửa` }),
  Piercing: (w) => ({ ...w, fire: (s, o) => w.fire({ ...s, pierce: s.pierce + 2 }, o), describe: `${w.describe} + Xuyên` }),
  DoubleShot: (w) => ({ ...w, fire: (s, o) => { w.fire({ ...s, angle: s.angle - 8 }, o); w.fire({ ...s, angle: s.angle + 8 }, o); }, describe: `${w.describe} + Bắn đôi` }),
  RapidFire: (w) => ({ ...w, cooldown: w.cooldown * 0.8, describe: `${w.describe} + Nhanh` }),
};
const build = (layers) => layers.reduce((w, k) => WRAP[k](w), pistol);
demo({
  hint: 'Bọc DoubleShot hai lần: 1 viên thành 2, rồi thành 4.',
  init: () => ({ layers: [] }),
  controls: (s) => ['Bọc thêm', ...Object.keys(WRAP).map((k) => [k, k, undefined, s.layers.length >= 5]), '', ['pop', 'Gỡ lớp ngoài cùng', undefined, !s.layers.length]],
  on(s, ev) {
    if (ev === 'pop') { if (s.layers.length) s.say(`Gỡ ${s.layers.pop()}Decorator`); return; }
    if (s.layers.length >= 5) return;
    s.layers.push(ev);
    s.say(`_weapon = new ${ev}Decorator(_weapon)`);
  },
  shots(s) { const out = []; build(s.layers).fire({ angle: 0, burn: 0, pierce: 0 }, out); return out; },
  view(s, ui) {
    const w = build(s.layers), shots = this.shots(s);
    const rays = shots.map((b) => { const a = b.angle * Math.PI / 180; return `<line x1="200" y1="116" x2="${(200 + Math.sin(a) * 108).toFixed(1)}" y2="${(116 - Math.cos(a) * 108).toFixed(1)}"/>`; }).join('');
    const nest = s.layers.reduce((inner, k) => `<div class="d-nest">${k}Decorator${inner}</div>`, '<div class="d-nest on">Pistol</div>');
    return ui.cols('Lớp ngoài gọi lớp trong', nest, 'Fire()',
      `<svg class="d-rays" viewBox="60 0 280 120" role="img" aria-label="Hướng các viên đạn">${rays}</svg>` +
      ui.row(ui.stat('viên đạn', shots.length), ui.stat('giây cháy', shots[0].burn), ui.stat('xuyên thêm', shots[0].pierce), ui.stat('giây hồi', w.cooldown.toFixed(2)))) +
      ui.code(`Describe() = "${w.describe}"`);
  },
});
