// Số liệu ở mục 5: Melee tầm 1.5m / 10 damage, Kamikaze bán kính 3m / 50 damage, chỉ nổ khi cách <= 1.5m
demo({
  hint: 'Đổi strategy, Enemy vẫn gọi đúng hai dòng code cũ.',
  init: () => ({ kind: 'Melee', dist: 1, hp: 100, alive: true, last: '' }),
  controls: (s) => ['SetAttack', ...['Melee', 'Ranged', 'Kamikaze'].map((k) => [k, k, s.kind === k]),
    'Khoảng cách', ['1', '1m', s.dist === 1], ['6', '6m', s.dist === 6],
    '', ['attack', 'Enemy tấn công', undefined, !s.alive || s.hp === 0]],
  on(s, ev) {
    if (ev === '1' || ev === '6') { s.dist = Number(ev); s.last = ''; return; }
    if (ev !== 'attack') {
      s.say(s.alive ? `_attack = ${ev}Attack` : `Enemy mới với ${ev}Attack`);
      s.kind = ev; s.alive = true; s.last = '';
      return;
    }
    s.last = String(s.kind === 'Ranged' || s.dist <= 1.5);
    if (s.last === 'false') return s.say(`${s.kind}: cách ${s.dist}m, ngoài tầm`);
    if (s.kind === 'Melee') { s.hp = Math.max(0, s.hp - 10); s.say('Melee: trừ 10 máu'); }
    if (s.kind === 'Ranged') s.say('Ranged: tạo một viên đạn bay về phía Player');
    if (s.kind === 'Kamikaze') { s.hp = Math.max(0, s.hp - 50); s.alive = false; s.say('Kamikaze: nổ bán kính 3m, trừ 50 máu, tự hủy'); }
  },
  view: (s, ui) => ui.row(
    ui.box('Enemy', s.alive ? `${s.kind}Attack` : 'đã tự nổ', s.alive ? 'on' : 'off'),
    `<i class="d-gap" style="flex-basis:min(${s.dist === 1 ? '40px, 8vw' : '150px, 19vw'})">${s.dist}m</i>`,
    ui.box('Player', `${s.hp} máu`, s.hp ? '' : 'bad')) +
    ui.code(`if (!_attack.CanAttack(transform, target)) return;${s.last && `   // ${s.last}`}\n_attack.Attack(transform, target);`),
});
