// Mathf.RoundToInt làm tròn .5 về số chẵn
const roundEven = (x) => (x % 1 === 0.5 ? 2 * Math.round(x / 2) : Math.round(x));
const STEPS = {
  named: ['Named("Fire Archer")', (b) => { b.name = 'Fire Archer'; }],
  hp: ['WithHp(80)', (b) => { b.hp = 80; }],
  far: ['Ranged(15, 12f)', (b) => { b.attack = { ranged: true, range: 12, dmg: 15 }; }],
  near: ['Ranged(15, 2f)', (b) => { b.attack = { ranged: true, range: 2, dmg: 15 }; }],
  fire: ['OfElement(Element.Fire)', (b) => { b.element = 'Fire'; }],
  elite: ['Elite()', (b) => { b.rank = 'Elite'; b.hp = roundEven(b.hp * 2.5); b.armor += 5; b.loot++; }],
};
const make = (steps) => {
  const b = { name: 'Unnamed', hp: 50, armor: 0, attack: { ranged: false, range: 1.5, dmg: 10 }, element: 'None', rank: 'Normal', loot: 0 };
  steps.forEach((k) => STEPS[k][1](b));
  return b;
};
demo({
  hint: 'So WithHp(80) rồi Elite() với Elite() rồi WithHp(80). Sau đó thử Ranged(15, 2f).',
  init: () => ({ steps: [], result: '' }),
  make,
  controls: (s) => ['', ...Object.keys(STEPS).map((k) => [k, STEPS[k][0], undefined, s.steps.length >= 7]), '', ['pop', 'Bỏ bước cuối', undefined, !s.steps.length], ['build', 'Build()']],
  on(s, ev) {
    if (ev === 'build') {
      const b = make(s.steps);
      s.result = b.attack.ranged && b.attack.range < 3 ? 'bad' : 'good';
      return s.say(s.result === 'good' ? 'Build() trả về EnemySpec bất biến' : `InvalidOperationException: ${b.name}: đánh xa nhưng tầm < 3m`);
    }
    if (ev === 'pop') { s.steps.pop(); s.result = ''; return; }
    if (s.steps.length >= 7) return;
    s.steps.push(ev); s.result = '';
    s.say(`.${STEPS[ev][0]}`);
  },
  view(s, ui) {
    const b = make(s.steps);
    return ui.cols('Đọc như một câu văn', ui.code(['new EnemyBuilder()', ...s.steps.map((k) => `    .${STEPS[k][0]}`), ...(s.result ? ['    .Build();'] : [])].join('\n')),
      s.result === 'good' ? 'EnemySpec' : 'Bên trong builder',
      ui.row(ui.stat('tên', b.name), ui.stat('HP', b.hp), ui.stat('giáp', b.armor), ui.stat(b.attack.ranged ? 'đánh xa' : 'đánh gần', `${b.attack.range}m`), ui.stat('damage', b.attack.dmg), ui.stat('nguyên tố', b.element), ui.stat('hạng', b.rank), ui.stat('rương elite', b.loot)) +
      ui.note({ good: 'Hợp lệ, giao sản phẩm.', bad: 'Bị chặn: đánh xa nhưng tầm < 3m.' }[s.result] || 'Bước nào chưa gọi thì dùng giá trị mặc định.', s.result));
  },
});
