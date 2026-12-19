const ABILITIES = {
  Fireball: { CanCast: 'mục tiêu trong 15m', Execute: 'phóng quả cầu lửa' },
  Heal: { Execute: 'hồi 50 máu' },
  DashStrike: { OnWindupStart: 'bật bất tử', OnInterrupted: 'tắt bất tử', Execute: 'lướt tới, gây 40 sát thương', OnFinished: 'tắt bất tử' },
};
// [tên bước, loại, mô tả nếu là bước chung]
const STEPS = [['PassesCommonChecks', 'chung', 'choáng, câm, hồi chiêu, mana'], ['CanCast', 'hook'], ['Trừ mana, đặt cooldown', 'chung', 'giống nhau'], ['OnWindupStart', 'hook'], ['Gồng', 'chung', 'giống nhau'], ['OnInterrupted', 'hook'], ['Execute', 'bắt buộc'], ['OnFinished', 'hook'], ['Analytics', 'chung', 'giống nhau']];
const CUT = 5; // OnInterrupted: chỉ chạy khi bị choáng lúc gồng, và kết thúc luôn
demo({
  hint: 'Đi từng bước của Cast(). Đổi chiêu: thứ tự giữ nguyên, chỉ phần tô màu đổi.',
  init: () => ({ ability: 'Fireball', at: -1, stun: false }),
  path: (s) => STEPS.map((_, i) => i).filter((i) => (s.stun ? i <= CUT : i !== CUT)),
  controls(s) {
    return ['Chiêu', ...Object.keys(ABILITIES).map((k) => [k, k, s.ability === k]), '', ['stun', 'Bị choáng khi gồng', s.stun, s.at >= CUT - 1], ['next', s.at < 0 ? 'Cast()' : 'Bước tiếp', undefined, s.at === this.path(s).at(-1)]];
  },
  on(s, ev) {
    if (ABILITIES[ev]) { s.ability = ev; s.at = -1; return; }
    if (ev === 'stun') { if (s.at < CUT - 1) s.stun = !s.stun; return; }
    const path = this.path(s), next = path[path.indexOf(s.at) + 1];
    if (next === undefined) return;
    s.at = next;
    const [name, , text] = STEPS[next];
    s.say(`${name}: ${text || ABILITIES[s.ability][name] || 'mặc định, không làm gì thêm'}`);
  },
  view(s, ui) {
    const path = this.path(s), a = ABILITIES[s.ability];
    return `<ol class="d-steps">${STEPS.map(([name, kind, text], i) => `<li class="${i === s.at ? 'on' : !path.includes(i) ? 'off' : i < s.at ? 'done' : ''}"><b>${name}</b><em>${kind}</em><span class="${a[name] ? 'own' : ''}">${text || a[name] || 'mặc định'}</span></li>`).join('')}</ol>` +
      ui.note(`${s.ability}Ability chỉ viết ${Object.keys(a).length} trong ${STEPS.length} bước.`);
  },
});
