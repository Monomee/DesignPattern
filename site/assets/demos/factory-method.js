const SPAWNERS = {
  ClassicWaveSpawner: { count: (w) => 3 + w * 2, create: (w) => (w < 5 ? 'Goblin' : w < 10 ? (Math.random() < 0.7 ? 'Orc' : 'Goblin') : 'Dragon') },
  HalloweenWaveSpawner: { count: (w) => 5 + w * 3, create: () => ['Pumpkin', 'Ghost', 'Bat'][Math.floor(Math.random() * 3)] },
};
// SpawnWave ở class cha: viết một lần, không biết loại quái
function spawnWave(s) {
  const sp = SPAWNERS[s.spawner];
  s.enemies = {};
  s.total = sp.count(s.wave);
  for (let i = 0; i < s.total; i++) { const e = sp.create(s.wave); s.enemies[e] = (s.enemies[e] || 0) + 1; }
}
demo({
  hint: 'Đổi class con: vòng lặp SpawnWave giữ nguyên, quái thì khác.',
  init() { const s = { spawner: 'ClassicWaveSpawner', wave: 1 }; spawnWave(s); return s; },
  controls: (s) => ['Spawner trong scene', ...Object.keys(SPAWNERS).map((k) => [k, k, s.spawner === k]), 'Wave', ...[1, 5, 10].map((w) => [`w${w}`, String(w), s.wave === w])],
  on(s, ev) {
    if (ev[0] === 'w') s.wave = Number(ev.slice(1)); else s.spawner = ev;
    spawnWave(s);
    s.say(`${s.spawner}, wave ${s.wave}: ${s.total} quái`);
  },
  view: (s, ui) => ui.cols('Class cha WaveSpawner (không đổi)',
    ui.code('for (int i = 0; i < count; i++)\n{\n    IEnemy enemy = CreateEnemy(wave);\n    // đặt vị trí...\n    enemy.Init(player, 1f + wave * 0.1f);\n}') + ui.note(`Máu mỗi con × ${(1 + s.wave * 0.1).toFixed(1)}`),
    `${s.spawner}`,
    ui.row(Object.entries(s.enemies).map(([k, n]) => ui.box(k, `× ${n}`, 'on'))) + ui.note(`EnemyCountFor(${s.wave}) = ${s.total}`)),
});
