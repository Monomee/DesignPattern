const LEVEL = [
  { type: 'SpawnPoint', name: 'Spawn_A', enemyCount: 5, enemyPower: 1 }, { type: 'Door', name: 'Cua_Do', key: 'red_key' },
  { type: 'Pickup', name: 'Ruong', gold: 50, itemId: 'blue_key' }, { type: 'Trigger', name: 'Bay_1', target: null },
  { type: 'SpawnPoint', name: 'Spawn_B', enemyCount: 0, enemyPower: 2 }, { type: 'Pickup', name: 'Tui_Vang', gold: 30, itemId: '' },
];
const KEYS = LEVEL.map((e) => e.itemId).filter(Boolean);
// Mỗi visitor gom một thao tác, có đủ một method cho mỗi loại phần tử
const VISITORS = {
  StatsVisitor: {
    start: () => ({ Enemies: 0, Gold: 0, Doors: 0, Difficulty: 0 }),
    SpawnPoint: (r, e) => { r.Enemies += e.enemyCount; r.Difficulty += e.enemyCount * e.enemyPower; },
    Door: (r) => { r.Doors++; }, Trigger: () => {}, Pickup: (r, e) => { r.Gold += e.gold; },
    show: (r, ui) => ui.row(Object.entries(r).map(([k, v]) => ui.stat(k, v))),
  },
  ValidateVisitor: {
    start: () => [],
    SpawnPoint: (r, e) => { if (e.enemyCount <= 0) r.push(`${e.name}: spawn không có quái`); },
    Door: (r, e) => { if (!KEYS.includes(e.key)) r.push(`${e.name}: cần chìa '${e.key}' nhưng level không có`); },
    Trigger: (r, e) => { if (!e.target) r.push(`${e.name}: trigger không có target`); },
    Pickup: (r, e) => { if (!e.itemId && e.gold <= 0) r.push(`${e.name}: pickup rỗng`); },
    show: (r, ui) => (r.length ? r.map((t) => ui.note(t, 'bad')).join('') : ui.note('Errors: chưa có lỗi nào')),
  },
};
demo({
  hint: 'Đi hết level bằng StatsVisitor, rồi đổi sang ValidateVisitor. Các phần tử không đổi.',
  init: () => ({ visitor: 'StatsVisitor', at: -1, result: VISITORS.StatsVisitor.start() }),
  controls: (s) => ['level.Accept', ...Object.keys(VISITORS).map((k) => [k, k, s.visitor === k]), '', ['next', 'Phần tử tiếp theo', undefined, s.at >= LEVEL.length - 1], ['all', 'Đi hết level', undefined, s.at >= LEVEL.length - 1]],
  on(s, ev) {
    if (VISITORS[ev]) { s.visitor = ev; s.at = -1; s.result = VISITORS[ev].start(); return s.say(`v = new ${ev}()`); }
    while (s.at < LEVEL.length - 1) {
      const e = LEVEL[++s.at];
      VISITORS[s.visitor][e.type](s.result, e);
      s.say(`${e.name}: ${e.type}.Accept(v) gọi v.Visit(this)`);
      if (ev === 'next') return;
    }
  },
  view: (s, ui) => ui.row(LEVEL.map((e, i) => ui.box(e.type, e.name, i === s.at ? 'on' : i < s.at ? '' : 'off'))) +
    ui.cols('Method vừa chạy', s.at < 0 ? ui.note('Chưa ghé phần tử nào.') : ui.code(`${s.visitor}.Visit(${LEVEL[s.at].type})`), `${s.visitor} gom được`, VISITORS[s.visitor].show(s.result, ui)),
});
