const PARTS = ['ClassDropdown', 'WeaponList', 'StatSliders', 'NameInput', 'CharacterPreview', 'StatPanel', 'ConfirmButton', 'RandomButton'];
const REFRESH = ['StatPanel', 'ConfirmButton'];
const RULES = { // nơi phát sự kiện, các bên mediator gọi, thay đổi trạng thái, nhật ký
  cls: ['ClassDropdown', ['WeaponList', 'StatSliders', 'CharacterPreview', ...REFRESH], (s) => { s.weapon = false; s.points = 10; }, 'OnClassChanged: đổi danh sách vũ khí, chia lại điểm, đổi preview'],
  weapon: ['WeaponList', ['CharacterPreview', ...REFRESH], (s) => { s.weapon = true; }, 'OnWeaponSelected: cập nhật preview và chỉ số'],
  stats: ['StatSliders', REFRESH, (s) => { s.points = 0; }, 'OnStatsChanged: tính lại chỉ số'],
  name: ['NameInput', REFRESH, (s) => { s.name = true; }, 'OnNameChanged: kiểm tra lại nút Confirm'],
  random: ['RandomButton', ['ClassDropdown', 'WeaponList', 'StatSliders', 'NameInput', 'CharacterPreview', ...REFRESH], (s) => { s.weapon = s.name = true; s.points = 0; }, 'OnRandom: điền hết mọi thứ'],
};
demo({
  hint: 'Làm cho ConfirmButton bấm được, rồi đổi class xem chuyện gì xảy ra.',
  init: () => ({ weapon: false, name: false, points: 10, from: '', to: [] }),
  controls: () => [['cls', 'Đổi class'], ['weapon', 'Chọn vũ khí'], ['stats', 'Chia hết điểm'], ['name', 'Nhập tên'], ['random', 'Random']],
  on(s, ev) { const [from, to, apply, text] = RULES[ev]; apply(s); s.from = from; s.to = to; s.say(text); },
  valid: (s) => s.weapon && s.name && s.points === 0,
  view(s, ui) {
    const sub = { WeaponList: s.weapon ? 'đã chọn' : 'chưa chọn', StatSliders: `còn ${s.points} điểm`, NameInput: s.name ? 'hợp lệ' : 'trống', ConfirmButton: this.valid(s) ? 'bấm được' : 'khóa' };
    return ui.row(ui.box('CharacterCreationScreen', s.from ? `nhận tin từ ${s.from}` : 'mediator', 'on')) +
      ui.row(PARTS.map((p) => ui.box(p, sub[p], p === s.from ? 'warm' : s.to.includes(p) ? 'good' : ''))) +
      (s.from ? ui.note('Cam: nơi phát sự kiện. Xanh lá: những bên mediator gọi.') : '') +
      ui.row(ui.stat('đường nối nếu mọi cặp gọi nhau', PARTS.length * (PARTS.length - 1) / 2, 'bad'), ui.stat('đường nối qua mediator', PARTS.length, 'good'));
  },
});
