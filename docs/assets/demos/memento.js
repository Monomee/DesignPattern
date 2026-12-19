const fresh = () => ({ x: 0, hp: 100, ammo: 30, buffs: 0, ui: 100 });
const ACTIONS = {
  run: ['Chạy 10m', (p) => { p.x += 10; }],
  hit: ['Trúng đòn 30', (p) => { p.hp = Math.max(0, p.hp - 30); p.ui = p.hp; }],
  shoot: ['Bắn 5 viên', (p) => { p.ammo = Math.max(0, p.ammo - 5); }],
  buff: ['Nhặt buff', (p) => { p.buffs++; }],
};
demo({
  hint: 'Lưu checkpoint, nhặt buff và trúng đòn, rồi khôi phục. So hai cột.',
  init: () => ({ a: fresh(), b: fresh(), save: null, restored: false }),
  controls: (s) => ['Chơi', ...Object.keys(ACTIONS).map((k) => [k, ACTIONS[k][0]]), 'Checkpoint', ['save', 'Lưu'], ['load', 'Khôi phục', undefined, !s.save]],
  on(s, ev) {
    if (ACTIONS[ev]) { ACTIONS[ev][1](s.a); ACTIONS[ev][1](s.b); s.restored = false; return s.say(ACTIONS[ev][0]); }
    if (ev === 'save') { s.save = { a: { ...s.a }, b: { ...s.b } }; s.restored = false; return s.say('_playerSave = player.CreateMemento()'); }
    if (!s.save) return;
    const { x, hp, ammo } = s.save.a;
    Object.assign(s.a, { x, hp, ammo });       // manager set thẳng field: quên buff, không phát event cho UI
    s.b = { ...s.save.b, ui: s.save.b.hp };    // Player tự khôi phục: đủ field, SetCurrent phát event
    s.restored = true;
    s.say('player.Restore(_playerSave)');
  },
  view(s, ui) {
    const side = (p) => ui.row(ui.stat('vị trí', `${p.x}m`), ui.stat('máu', p.hp), ui.stat('đạn', p.ammo), ui.stat('buff', p.buffs)) + ui.bar(`Thanh máu UI: ${p.ui}`, p.ui, 100);
    const bugs = [s.restored && s.a.buffs !== s.save.a.buffs && 'Quên khôi phục buff.', s.a.ui !== s.a.hp && 'Thanh máu UI không cập nhật.'].filter(Boolean).join(' ');
    return ui.cols('CheckpointManager tự set field', side(s.a) + ui.note(bugs || (s.restored ? 'Lần này chưa lộ lỗi.' : 'Đang chơi.'), bugs ? 'bad' : ''),
      'Player tự chụp và khôi phục', side(s.b) + ui.note(s.restored ? 'Đúng hệt lúc lưu.' : s.save ? 'CheckpointSystem đang giữ một memento kín.' : 'Chưa có memento.', s.restored ? 'good' : ''));
  },
});
