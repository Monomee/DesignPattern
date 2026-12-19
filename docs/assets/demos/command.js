const W = 7, H = 4, WALLS = ['3,0', '5,3', '1,0'];
const DIRS = { up: [0, -1, '↑', 'Lên'], left: [-1, 0, '←', 'Trái'], down: [0, 1, '↓', 'Xuống'], right: [1, 0, '→', 'Phải'] };
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
const walkable = ([x, y]) => x >= 0 && y >= 0 && x < W && y < H && !WALLS.includes(`${x},${y}`);
const add = (c, d) => [c[0] + d[0], c[1] + d[1]];
// Mỗi command tự nhớ trạng thái cũ lúc Execute, giống MoveCommand và PushCommand ở mục 5
function makeCommand(s, d) {
  const push = same(add(s.player, d), s.box);
  let from, boxFrom;
  return {
    name: `${push ? 'PushCommand' : 'MoveCommand'} ${d[2]}`,
    execute() {
      const to = add(s.player, d), boxTo = add(s.box, d);
      if (!walkable(push ? boxTo : to)) return false;
      from = s.player; boxFrom = s.box; s.player = to;
      if (push) s.box = boxTo;
      return true;
    },
    undo() { s.player = from; s.box = boxFrom; },
  };
}
demo({
  hint: 'Đẩy thùng sang phải, rồi Undo: cả hai cùng lùi lại.',
  init: () => ({ player: [1, 2], box: [3, 2], undo: [], redo: [] }),
  controls: (s) => [...Object.keys(DIRS).map((k) => [k, `${DIRS[k][2]} ${DIRS[k][3]}`]),
    '', ['undo', 'Undo', undefined, !s.undo.length], ['redo', 'Redo', undefined, !s.redo.length]],
  on(s, ev) {
    if (ev === 'undo') { const c = s.undo.pop(); if (!c) return; c.undo(); s.redo.push(c); return s.say(`Undo ${c.name}`); }
    if (ev === 'redo') { const c = s.redo.pop(); if (!c) return; if (c.execute()) s.undo.push(c); return s.say(`Redo ${c.name}`); }
    const c = makeCommand(s, DIRS[ev]);
    if (!c.execute()) return s.say(`${c.name}: bị chặn, không ghi lịch sử`);
    s.undo.push(c); s.redo = [];
    s.say(`Execute ${c.name}`);
  },
  view(s, ui) {
    const cells = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = [x, y];
      cells.push(same(c, s.player) ? '<i class="on">Player</i>' : same(c, s.box) ? '<i class="warm">Thùng</i>' : walkable(c) ? '<i></i>' : '<i class="wall"></i>');
    }
    const stack = (a) => (a.length ? ui.row(a.slice(-4).reverse().map((c) => ui.box(c.name))) : ui.note('Trống'));
    return `<div class="d-grid" style="--c:${W}">${cells.join('')}</div>` + ui.cols(`Stack undo: ${s.undo.length}`, stack(s.undo), `Stack redo: ${s.redo.length}`, stack(s.redo));
  },
});
