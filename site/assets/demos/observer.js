const SUBS = { HealthBarUI: 'Damaged', CameraShakeOnHit: 'Damaged', AudioManager: 'Damaged', AchievementSystem: 'Died' };
demo({
  hint: 'Hủy đăng ký HealthBarUI rồi gây sát thương: thanh máu đứng yên, Health không hay biết.',
  init: () => ({ hp: 100, shown: 100, subs: { HealthBarUI: true, CameraShakeOnHit: true, AudioManager: false, AchievementSystem: true }, heard: [] }),
  controls: (s) => ['Đăng ký nghe', ...Object.keys(SUBS).map((k) => [k, k, s.subs[k]]), '', ['hit', 'TakeDamage(40)', undefined, s.hp === 0]],
  on(s, ev) {
    s.heard = [];
    if (ev !== 'hit') {
      s.subs[ev] = !s.subs[ev];
      s.say(`${SUBS[ev]} ${s.subs[ev] ? '+=' : '-='} ${ev}`);
      if (ev === 'HealthBarUI' && s.subs[ev]) s.shown = s.hp; // OnEnable gọi Refresh()
      return;
    }
    s.hp = Math.max(0, s.hp - 40);
    const raised = s.hp ? ['Damaged'] : ['Damaged', 'Died'];
    s.heard = Object.keys(SUBS).filter((k) => s.subs[k] && raised.includes(SUBS[k]));
    if (s.heard.includes('HealthBarUI')) s.shown = s.hp;
    s.say(`Phát ${raised.join(', ')}. Số bên phản ứng: ${s.heard.length}`);
  },
  view: (s, ui) => ui.row(ui.box('Health', `${s.hp} máu, không biết ai đang nghe`, 'on')) +
    ui.row(Object.keys(SUBS).map((k) => ui.box(k, !s.subs[k] ? 'không nghe' : s.heard.includes(k) ? 'phản ứng!' : `nghe ${SUBS[k]}`, !s.subs[k] ? 'off' : s.heard.includes(k) ? 'good' : ''))) +
    ui.bar(`Thanh máu trên UI: ${s.shown}`, s.shown, 100) +
    (s.shown !== s.hp ? ui.note(`UI sai: máu thật là ${s.hp}.`, 'bad') : ui.note('UI khớp với máu thật.')),
});
