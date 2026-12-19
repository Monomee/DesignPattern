const nemesis = () => ({ name: 'Nemesis', maxHp: 100, damage: 10, skills: ['slash'] });
const LEARN = ['enrage', 'leap', 'roar', 'stomp'];
demo({
  hint: 'Thăng cấp bản sao: ở cột trái, con gốc cũng học luôn kỹ năng.',
  init() {
    const a = nemesis(), b = nemesis();
    return { n: 0, shallow: [a, { ...a, name: 'Nemesis #2' }], deep: [b, { ...b, name: 'Nemesis #2', skills: [...b.skills] }] };
  },
  controls: (s) => ['Promote()', ['1', 'Thăng cấp bản sao', undefined, s.n >= LEARN.length], ['0', 'Thăng cấp con gốc', undefined, s.n >= LEARN.length]],
  on(s, ev) {
    if (s.n >= LEARN.length) return;
    const skill = LEARN[s.n++];
    for (const pair of [s.shallow, s.deep]) { const e = pair[Number(ev)]; e.maxHp = Math.round(e.maxHp * 1.5); e.damage += 5; e.skills.push(skill); }
    s.say(`${ev === '1' ? 'Bản sao' : 'Con gốc'} học ${skill}, máu × 1.5, damage + 5`);
  },
  view(s, ui) {
    const pair = (p) => p.map((e) => ui.row(ui.box(e.name, `${e.maxHp} máu, ${e.damage} damage`), e.skills.map((k) => ui.box(k, '', 'warm')))).join('');
    return ui.cols('Copy tham chiếu list', pair(s.shallow) + ui.note(s.n ? 'Hai con dùng chung một list skills.' : 'Lúc mới copy, trông giống hệt bên kia.', s.n ? 'bad' : ''),
      'Clone() có deep copy', pair(s.deep) + ui.note('Mỗi con một list riêng.', s.n ? 'good' : ''));
  },
});
