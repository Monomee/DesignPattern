const TOWERS = { SingleTarget: [1], Area: [0.6, 0.6, 0.6], Chain: [1, 0.75, 0.75 ** 2, 0.75 ** 3] }; // hệ số cho từng mục tiêu
const ELEMENTS = { Fire: [1, 'cháy 3 giây'], Ice: [0.8, 'chậm 40%'], Electric: [1, 'quái ướt: × 2'] };
demo({
  hint: 'Ghép tháp với nguyên tố bất kỳ, rồi thêm loại mới và so số class.',
  init: () => ({ tower: 'SingleTarget', element: 'Fire', n: 3, m: 3 }),
  controls: (s) => ['Tháp', ...Object.keys(TOWERS).map((k) => [k, k, s.tower === k]), 'SetElement', ...Object.keys(ELEMENTS).map((k) => [k, k, s.element === k]),
    'Mở rộng game', ['addT', 'Thêm kiểu tháp', undefined, s.n >= 9], ['addE', 'Thêm nguyên tố', undefined, s.m >= 9]],
  on(s, ev) {
    if (TOWERS[ev]) { s.tower = ev; return s.say(`${ev}Tower tự chọn mục tiêu`); }
    if (ELEMENTS[ev]) { s.element = ev; return s.say(`tower.SetElement(new ${ev}Element())`); }
    if (ev === 'addT' && s.n < 9) { s.n++; s.say(`Kiểu tháp mới: kế thừa cần thêm ${s.m} class, Bridge thêm 1`); }
    if (ev === 'addE' && s.m < 9) { s.m++; s.say(`Nguyên tố mới: kế thừa cần thêm ${s.n} class, Bridge thêm 1`); }
  },
  hits: (s) => TOWERS[s.tower].map((k) => 10 * k * ELEMENTS[s.element][0]),
  view(s, ui) {
    const hits = this.hits(s);
    return ui.flow(ui.box(`${s.tower}Tower`, 'nhắm ai?', 'on'), ui.box(`${s.element}Element`, 'trúng thì sao?', 'warm')) +
      ui.row([0, 1, 2, 3].map((i) => ui.box(`Quái ${i + 1}`, hits[i] ? `−${+hits[i].toFixed(1)}, ${ELEMENTS[s.element][1]}` : 'không trúng', hits[i] ? 'bad' : 'off'))) +
      ui.row(ui.stat(`class nếu kế thừa: ${s.n} × ${s.m}`, s.n * s.m, 'bad'), ui.stat(`class với Bridge: ${s.n} + ${s.m}`, s.n + s.m, 'good')) +
      ui.note('Giả sử 4 quái đứng gần nhau, 3 con nằm trong bán kính nổ.');
  },
});
