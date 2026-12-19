const FORGET = { limit: 'Giới hạn số tiếng', mixer: 'Mixer group', release: 'Trả về pool' };
const MAX_VOICES = 4;
demo({
  hint: 'Cho client quên một bước, rồi cho nổ thật nhiều.',
  init: () => ({ forget: {}, raw: 0, leaked: 0, voices: 0 }),
  controls: (s) => ['Client tự gọi, nhưng quên', ...Object.keys(FORGET).map((k) => [k, FORGET[k], !!s.forget[k]]), '', ['boom', 'Nổ!'], ['wait', 'Đợi phát xong', undefined, !s.raw && !s.voices]],
  on(s, ev) {
    if (FORGET[ev]) { s.forget[ev] = !s.forget[ev]; return s.say(`${s.forget[ev] ? 'Quên' : 'Đã nhớ'} bước: ${FORGET[ev]}`); }
    if (ev === 'boom') {
      const a = s.forget.limit || s.raw < MAX_VOICES, b = s.voices < MAX_VOICES;
      if (a) s.raw++;
      if (b) s.voices++;
      return s.say(`Client tự gọi: ${a ? 'phát' : 'đủ 4 tiếng, bỏ qua'}. PlaySfx: ${b ? 'phát' : 'đủ 4 tiếng, bỏ qua'}`);
    }
    if (s.forget.release) s.leaked += s.raw;
    s.raw = 0; s.voices = 0;
    s.say(s.forget.release ? 'Client quên trả AudioSource về pool' : 'Mọi AudioSource đã về pool');
  },
  view(s, ui) {
    const bugs = [s.raw > MAX_VOICES && `${s.raw} tiếng nổ chồng lên nhau.`, s.forget.mixer && 'Thanh âm lượng SFX không có tác dụng.', s.leaked && `${s.leaked} AudioSource không bao giờ về pool.`].filter(Boolean);
    return ui.cols('Không có Facade: 7 bước ở mỗi client',
      ui.row(ui.stat('tiếng đang phát', s.raw, s.raw > MAX_VOICES ? 'bad' : ''), ui.stat('AudioSource rò rỉ', s.leaked, s.leaked ? 'bad' : '')) +
      (bugs.length ? bugs.map((b) => ui.note(b, 'bad')).join('') : ui.note('Đúng, chừng nào không ai quên bước nào.')),
      'Có Facade: 1 dòng', ui.code('audio.PlaySfx(explosionSound, transform.position);') +
      ui.row(ui.stat('tiếng đang phát', s.voices), ui.stat('AudioSource rò rỉ', 0)) + ui.note('AudioService lo đủ các bước ở một chỗ.'));
  },
});
