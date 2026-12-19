// struct Bullet ở mục 5: 2 Vector3 (24) + 2 float (8) + 1 tham chiếu (8) = 40 byte. Phần chung giả định 1KB.
const OWN = 40, SHARED = 1024;
const size = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(1)}MB` : `${Math.round(b / 1024)}KB`);
const vn = (n) => n.toLocaleString('vi-VN');
demo({
  hint: 'Tăng số đạn, rồi sửa damage và xem phải sửa bao nhiêu chỗ.',
  init: () => ({ n: 100, damage: 25, writes: null }),
  memory: (n) => [n * (OWN + SHARED), n * OWN + SHARED],
  controls: (s) => ['Số viên Đạn lửa', ...[100, 1000, 5000].map((n) => [`n${n}`, vn(n), s.n === n]), '', ['dmg', 'BaseDamage + 5']],
  on(s, ev) {
    if (ev === 'dmg') { s.damage += 5; s.writes = [s.n, 1]; return s.say(`BaseDamage = ${s.damage}. Mỗi viên một bản: sửa ${vn(s.n)} object. Flyweight: sửa 1 asset`); }
    s.n = Number(ev.slice(1)); s.writes = null;
  },
  view(s, ui) {
    const [raw, fly] = this.memory(s.n), max = this.memory(5000)[0];
    const side = (bytes, i) => ui.bar(`Bộ nhớ: ${size(bytes)}`, bytes, max) + ui.row(ui.stat('bản dữ liệu chung', vn(i ? 1 : s.n), i ? 'good' : 'bad'), ui.stat('chỗ phải sửa', s.writes ? vn(s.writes[i]) : '-'));
    return ui.cols('Mỗi viên giữ một bản', side(raw, 0), 'Cùng trỏ tới một BulletType', side(fly, 1)) + ui.note('Giả định phần dùng chung nặng 1KB. Phần riêng của mỗi viên là 40 byte.');
  },
});
