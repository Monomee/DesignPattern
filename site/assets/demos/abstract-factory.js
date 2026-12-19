const BIOMES = { Forest: ['Đất rừng', 'Khúc gỗ', 'Sói', 'Quả mọng'], Desert: ['Cát', 'Xương rồng', 'Bọ cạp', 'Nước'], Ice: ['Băng', 'Cột băng', 'Cánh cụt', 'Cá'] };
const NAMES = Object.keys(BIOMES);
const TONE = { Forest: 'good', Desert: 'warm', Ice: 'on' };
const PARTS = ['Nền', 'Vật cản', 'Sinh vật', 'Vật phẩm'];
demo({
  hint: 'Đổi biome bằng factory, rồi thử tự đổi từng món và quên một món.',
  init: () => ({ factory: 'Forest', manual: ['Forest', 'Forest', 'Forest', 'Forest'] }),
  controls: (s) => ['SetBiome', ...NAMES.map((b) => [b, b, s.factory === b]), 'Tự đổi từng món', ...PARTS.map((p, i) => [`p${i}`, p])],
  on(s, ev) {
    if (BIOMES[ev]) { s.factory = ev; return s.say(`biome = ${ev}Factory: cả 4 món đổi cùng lúc`); }
    const i = Number(ev[1]);
    s.manual[i] = NAMES[(NAMES.indexOf(s.manual[i]) + 1) % NAMES.length];
    s.say(`Switch của ${PARTS[i]}: ${s.manual[i]}`);
  },
  view(s, ui) {
    const set = (biomes) => ui.row(biomes.map((b, i) => ui.box(BIOMES[b][i], b, TONE[b])));
    const mixed = new Set(s.manual).size > 1;
    return ui.cols(`${s.factory}Factory`, set(PARTS.map(() => s.factory)) + ui.note('Luôn cùng một bộ.'),
      'Bốn switch rời nhau', set(s.manual) + ui.note(mixed ? 'Lẫn lộn biome, compiler không báo gì.' : 'Đang khớp, vì cả 4 chỗ giống nhau.', mixed ? 'bad' : ''));
  },
});
