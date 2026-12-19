const HP = 'Bình máu', MP = 'Bình mana';
const GRID = [[HP, null, 'Kiếm', null], [null, MP, null, 'Khiên']];
const LIST = ['Gỗ', HP, 'Vàng'];
// Giống mục 5: GridBag duyệt từng hàng, bỏ ô trống; ListBag duyệt tuần tự
function* allItems() {
  for (let y = 0; y < GRID.length; y++) for (let x = 0; x < GRID[y].length; x++) if (GRID[y][x]) yield [`g${y}${x}`, GRID[y][x]];
  for (let i = 0; i < LIST.length; i++) yield [`l${i}`, LIST[i]];
}
function* potions() { for (const e of allItems()) if (e[1] === HP || e[1] === MP) yield e; }
demo({
  hint: 'Cho hai iterator chạy xen kẽ: mỗi cái tự nhớ vị trí của mình.',
  init: () => ({ a: allItems(), b: potions(), at: {}, done: {} }),
  controls: (s) => ['Duyệt tất cả', ['a', 'A.MoveNext()', undefined, s.done.a], 'OfCategory(Potion)', ['b', 'B.MoveNext()', undefined, s.done.b]],
  on(s, ev) {
    const r = s[ev].next();
    s.at[ev] = r.value; s.done[ev] = r.done;
    s.say(`${ev.toUpperCase()}.MoveNext() = ${!r.done}${r.done ? ', hết' : `, Current = ${r.value[1]}`}`);
  },
  view(s, ui) {
    const cell = (id, name) => { const at = ['a', 'b'].filter((k) => s.at[k] && s.at[k][0] === id); return `<i class="${at.includes('a') ? 'on' : at.length ? 'warm' : ''}">${ui.esc(name || '')}${at.length ? ` <b>${at.join('+').toUpperCase()}</b>` : ''}</i>`; };
    return ui.cols('GridBag', `<div class="d-grid" style="--c:4">${GRID.map((r, y) => r.map((n, x) => cell(`g${y}${x}`, n)).join('')).join('')}</div>`,
      'ListBag', `<div class="d-grid" style="--c:3">${LIST.map((n, i) => cell(`l${i}`, n)).join('')}</div>`) +
      ui.note('Client chỉ gọi MoveNext() và Current, không biết túi nào là grid, túi nào là list.');
  },
});
