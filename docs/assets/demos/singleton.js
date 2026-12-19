demo({
  hint: 'Đi qua lại giữa Menu và Level vài lần. AudioManager được đặt trong scene Menu.',
  init: () => ({ scene: 'Menu', naive: 1, blocked: 0 }),
  controls: (s) => ['LoadScene', ['Level01', 'Level01', s.scene === 'Level01', s.scene === 'Level01'], ['Menu', 'Menu', s.scene === 'Menu', s.scene === 'Menu']],
  on(s, ev) {
    if (ev === s.scene) return;
    s.scene = ev;
    if (ev === 'Level01') return s.say('Vào Level01: AudioManager đi theo nhờ DontDestroyOnLoad');
    s.naive++; s.blocked++;
    s.say('Về Menu: scene tạo thêm một AudioManager. Awake() thấy đã có Instance nên hủy bản mới');
  },
  view: (s, ui) => ui.cols(
    'Chỉ DontDestroyOnLoad',
    ui.row(Array.from({ length: Math.min(s.naive, 8) }, (_, i) => ui.box(`AudioManager ${i + 1}`, '♪ đang phát', i ? 'bad' : ''))) +
      ui.note(s.naive > 1 ? `${s.naive} bản nhạc nền chồng lên nhau.` : 'Một bản nhạc nền.', s.naive > 1 ? 'bad' : ''),
    'Singleton có kiểm tra trùng',
    ui.row(ui.box('AudioManager 1', '♪ Instance', 'good')) + ui.note(`Một bản nhạc nền. Đã hủy ${s.blocked} bản trùng.`)),
});
