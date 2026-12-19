// Kiểm tra sau khi build: npm run check
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const docs = path.join(root, 'docs');
const content = path.join(root, 'content');
const ids = new Map();
const html = new Map();
for (const f of fs.readdirSync(docs).filter((f) => f.endsWith('.html'))) {
  const s = fs.readFileSync(path.join(docs, f), 'utf8');
  html.set(f, s);
  ids.set(f, new Set([...s.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])));
}

// Mỗi bài đủ 13 mục, 5 tab, 5 thẻ ôn tập, 5 bài tập
for (const f of fs.readdirSync(content)) {
  const src = fs.readFileSync(path.join(content, f), 'utf8');
  if (!/^kind: pattern/m.test(src)) continue;
  const s = html.get(`${src.match(/^slug: (\S+)/m)[1]}.html`);
  const nums = [...s.matchAll(/<h3 id="(\d+)-/g)].map((m) => Number(m[1]));
  assert.deepEqual(nums, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13], `${f}: thiếu hoặc sai thứ tự mục`);
  assert.equal(s.split('role="tabpanel"').length - 1, 5, `${f}: số tab`);
  assert.equal(s.split('class="flash"').length - 1, 5, `${f}: số thẻ ôn tập`);
  assert.equal([...s.matchAll(/<strong>Bài \d/g)].length, 5, `${f}: số bài tập`);
}

// Link nội bộ không gãy
for (const [f, s] of html) {
  for (const [, page, hash] of s.matchAll(/href="([\w-]+\.html)?(?:#([^"]*))?"/g)) {
    const target = page || f;
    assert.ok(html.has(target), `${f}: link gãy ${target}`);
    if (hash) assert.ok(ids.get(target).has(hash), `${f}: link gãy ${target}#${hash}`);
  }
}

// Demo State
await import('./assets/demos/state.js');
const run = (...evs) => {
  const s = globalThis.createStateSim();
  for (const e of evs) typeof e === 'number' ? s.tick(e) : s.input(e);
  return s;
};
assert.equal(run('jump', 'dash', 5).state, 'Airborne');
assert.equal(run('jump', 'dash', 5, 'dash').state, 'Airborne', 'chỉ dash một lần trên không');
assert.equal(run('jump', 'dash', 5, 'land', 'dash').state, 'Dashing', 'chạm đất thì dash lại được');
assert.equal(run('crouch', 'jump').state, 'Crouching', 'ngồi thì không nhảy được');
assert.equal(run('dash', 'hit').state, 'Stunned');
assert.deepEqual(run('dash', 'hit').conflict(), ['_isDashing', '_isStunned']);
assert.equal(run('dash', 'hit', 5).flags._isDashing, true, 'cờ bool: hết choáng vẫn còn dash');
assert.equal(run('dash', 'hit', 5).state, 'Grounded');

// Mọi demo: bấm nút ngẫu nhiên, không được ném lỗi hay hiện undefined/NaN
await import('./assets/demo.js');
const demos = {};
for (const f of fs.readdirSync(path.join(root, 'site/assets/demos')).filter((f) => f !== 'state.js')) {
  const slug = f.replace('.js', '');
  assert.ok(html.get(`${slug}.html`)?.includes('id="demo"'), `${f}: không có bài tương ứng`);
  await import(`./assets/demos/${f}`);
  const d = (demos[slug] = demo.last);
  const shape = (s) => d.controls(s).map((c) => (Array.isArray(c) ? c[0] : '')).join();
  for (let round = 0; round < 20; round++) {
    const s = demo.start(d), first = shape(s), trail = [];
    for (let i = 0; i < 60; i++) {
      const out = d.view(s, demo.ui) + s.log.join() + d.controls(s).join();
      assert.ok(!/undefined|NaN|\[object/.test(out), `${slug}: ${trail} -> ${out.match(/.{0,60}(undefined|NaN|\[object).{0,20}/)?.[0]}`);
      assert.equal(shape(s), first, `${slug}: bộ nút phải cố định`);
      const open = d.controls(s).filter((c) => Array.isArray(c) && !c[3]);
      if (!open.length) break;
      const ev = open[Math.floor(Math.random() * open.length)][0];
      trail.push(ev); d.on(s, ev);
    }
  }
}
assert.equal(Object.keys(demos).length, 23, 'mỗi bài một demo');
const play = (slug, ...evs) => { const s = demo.start(demos[slug]); for (const e of evs) demos[slug].on(s, e); return s; };

// Kết quả phải khớp code trong bài
assert.equal(play('strategy', 'attack').hp, 90);
assert.equal(play('strategy', '6', 'attack').hp, 100);
assert.equal(play('strategy', 'Kamikaze', 'attack').alive, false);
assert.deepEqual(play('observer', 'hit', 'hit', 'hit').heard, ['HealthBarUI', 'CameraShakeOnHit', 'AchievementSystem']);
assert.equal(play('observer', 'HealthBarUI', 'hit').shown, 100);
{ const s = play('command', 'right', 'right', 'undo'); assert.deepEqual([s.player, s.box], [[2, 2], [3, 2]]); }
{ const s = play('command', 'right', 'right', 'undo', 'redo'); assert.deepEqual([s.player, s.box, s.redo.length], [[3, 2], [4, 2], 0]); }
{ const s = play('object-pool', 'fire', 'fire', 'fire', 'fire', 'wait', 'fire'); assert.deepEqual([s.made, s.gone, s.rawMade], [40, 0, 50]); }
assert.equal(play('singleton', 'Level01', 'Menu', 'Level01', 'Menu').naive, 3);
assert.deepEqual(play('factory-method', 'w10').enemies, { Dragon: 23 });
assert.equal(play('factory-method', 'HalloweenWaveSpawner', 'w5').total, 20);
assert.deepEqual(demos.decorator.shots(play('decorator', 'DoubleShot', 'FireRounds', 'DoubleShot')).map((b) => [b.angle, b.burn]), [[-16, 3], [0, 3], [0, 3], [16, 3]]);
assert.equal(play('adapter', 'close').coins, 0);
assert.equal(play('adapter', 'EditorFakeAds', 'close').coins, 100);
{ const s = play('facade', 'limit', 'release', ...Array(6).fill('boom')); assert.deepEqual([s.raw, s.voices], [6, 4]); demos.facade.on(s, 'wait'); assert.equal(s.leaked, 6); }
assert.equal(demos.mediator.valid(play('mediator', 'random')), true);
assert.equal(demos.mediator.valid(play('mediator', 'random', 'cls')), false);
assert.equal(play('composite').root.weight.toFixed(1), '11.2');
assert.equal(play('composite', 'magic', 'rock').root.weight.toFixed(1), '16.2');
assert.equal(play('composite', 'rock', 'rock', 'rock').root.weight.toFixed(1), '31.2', 'vượt 40kg thì không nhặt được');
assert.equal(play('template-method', 'stun', ...Array(9).fill('next')).at, 5, 'bị choáng thì dừng ở OnInterrupted');
assert.equal(play('template-method', ...Array(9).fill('next')).at, 8);
const hpOf = (...evs) => demos.builder.make(play('builder', ...evs).steps).hp;
assert.deepEqual([hpOf('hp', 'elite'), hpOf('elite', 'hp'), hpOf('elite', 'elite')], [200, 80, 312]);
assert.equal(play('builder', 'near', 'build').result, 'bad');
{ const s = play('prototype', '1'); assert.deepEqual([s.shallow[0].skills.length, s.deep[0].skills.length, s.shallow[0].maxHp], [2, 1, 100]); }
{ const s = play('proxy', 'five', 'get', 'submit', 'get', 'later', 'get'); assert.deepEqual([s.direct, s.proxied], [9, 4]); }
assert.deepEqual(demos.bridge.hits(play('bridge', 'Area', 'Ice')).map((x) => +x.toFixed(2)), [4.8, 4.8, 4.8]);
assert.deepEqual(demos.flyweight.memory(5000), [5320000, 201024]);
{ const s = play('chain-of-responsibility', 'Physical', 'Physical'); assert.deepEqual([s.shield, s.hp.toFixed(1)], [0, '80.0']); }
assert.equal(play('chain-of-responsibility', 'Invulnerable', 'True').hp, 100);
assert.deepEqual(play('iterator', 'a', 'a', 'b').at, { a: ['g02', 'Kiếm'], b: ['g00', 'Bình máu'] });
{ const s = play('memento', 'save', 'buff', 'hit', 'load'); assert.deepEqual([s.a.buffs, s.a.hp, s.a.ui, s.b.buffs, s.b.ui], [1, 100, 70, 0, 100]); }
assert.deepEqual(play('visitor', 'all').result, { Enemies: 5, Gold: 80, Doors: 1, Difficulty: 5 });
assert.equal(play('visitor', 'ValidateVisitor', 'all').result.length, 3);
assert.equal(demos.interpreter.run(play('interpreter', 'c_level', 'c_quest')).v, 1);
assert.equal(demos.interpreter.run(play('interpreter', 'c_quest')).v, 0);
assert.match(play('interpreter', 'broken').log[0], /Cần '\)' nhưng gặp '<hết>'/);

console.log(`OK: ${html.size} trang`);
