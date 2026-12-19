// preWarm 30, maxSize 200, đạn sống 3 giây: đúng số ở mục 5
const PREWARM = 30, MAX = 200;
demo({
  hint: 'Bắn vài loạt, đợi đạn tắt, rồi bắn tiếp và nhìn số lần Instantiate.',
  init: () => ({ flying: 0, idle: PREWARM, made: PREWARM, gone: 0, rawMade: 0, rawGone: 0 }),
  controls: (s) => [['fire', 'Bắn 10 viên', undefined, s.flying >= 250], ['wait', 'Đợi 3 giây', undefined, !s.flying]],
  on(s, ev) {
    if (ev === 'fire') {
      const reuse = Math.min(10, s.idle);
      s.idle -= reuse; s.made += 10 - reuse; s.flying += 10; s.rawMade += 10;
      return s.say(`Pool: dùng lại ${reuse}, tạo mới ${10 - reuse}. Không pool: tạo mới 10`);
    }
    const keep = Math.min(MAX - s.idle, s.flying);
    s.say(`Pool: cất lại ${keep} viên${keep < s.flying ? `, hủy ${s.flying - keep} viên vượt maxSize` : ''}. Không pool: Destroy ${s.flying} viên`);
    s.idle += keep; s.gone += s.flying - keep; s.rawGone += s.flying; s.flying = 0;
  },
  view(s, ui) {
    const dots = (n, cls) => `<i class="${cls}"></i>`.repeat(Math.min(n, 60));
    const side = (idle, made, gone) => `<div class="d-dots">${dots(s.flying, 'on')}${dots(idle, '')}</div>` +
      ui.row(ui.stat('đang bay', s.flying), ui.stat('Instantiate', made), ui.stat('Destroy', gone, gone ? 'bad' : 'good'));
    return ui.cols('Instantiate / Destroy', side(0, s.rawMade, s.rawGone), `ObjectPool: ${s.idle} viên nằm chờ`, side(s.idle, s.made, s.gone)) +
      ui.note(`Pool tạo sẵn ${PREWARM} viên lúc loading.`);
  },
});
