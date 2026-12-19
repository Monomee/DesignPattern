// Cây và số liệu đúng như InventoryController ở mục 5
const item = (name, w) => ({ name, weight: w });
const bag = (id, name, self, capacity, children, factor = 1) => ({ id, name, capacity, children, get weight() { return self + factor * this.children.reduce((sum, c) => sum + c.weight, 0); } });
const MAX_WEIGHT = 40;
const BAGS = { pack: 'Ba lô', potions: 'Túi thuốc', magic: 'Túi không đáy' };
const findBag = (n, id) => (n.id === id ? n : (n.children || []).map((c) => findBag(c, id)).find(Boolean));
demo({
  hint: 'Thả Đá vào Ba lô, rồi thả vào Túi không đáy, và so tổng cân nặng.',
  init: () => ({ target: 'pack', root: bag('pack', 'Ba lô', 1, 20, [item('Kiếm', 3), bag('potions', 'Túi thuốc', 0.2, 10, [item('Bình máu × 5', 1.5)]), bag('magic', 'Túi không đáy', 0.5, 50, [item('Đá', 10)], 0.5)]) }),
  controls: (s) => ['Chọn túi', ...Object.keys(BAGS).map((k) => [k, BAGS[k], s.target === k]), 'Bỏ vào', ['sword', 'Kiếm 3kg'], ['rock', 'Đá 10kg'], ['take', 'Lấy món cuối ra']],
  on(s, ev) {
    if (BAGS[ev]) { s.target = ev; return; }
    const to = findBag(s.root, s.target);
    if (ev === 'take') {
      const i = to.children.findLastIndex((c) => !c.children);
      if (i < 0) return s.say(`${to.name} không còn món nào`);
      return s.say(`${to.name}.Remove(${to.children.splice(i, 1)[0].name})`);
    }
    const thing = ev === 'sword' ? item('Kiếm', 3) : item('Đá', 10);
    if (s.root.weight + thing.weight > MAX_WEIGHT) return s.say(`CanPickUp = false: ${s.root.weight.toFixed(1)} + ${thing.weight} vượt ${MAX_WEIGHT}kg`);
    if (to.children.length >= to.capacity) return s.say(`${to.name} đầy`);
    to.children.push(thing);
    s.say(`${to.name}.Add(${thing.name})`);
  },
  view(s, ui) {
    const tree = (n) => `<li class="${n.id === s.target ? 'on' : ''}"><span>${ui.esc(n.name)}</span><b>${n.weight.toFixed(1)}kg</b></li>${n.children ? `<li class="sub"><ul>${n.children.map(tree).join('')}</ul></li>` : ''}`;
    return `<ul class="d-tree">${tree(s.root)}</ul>` + ui.bar(`_backpack.Weight = ${s.root.weight.toFixed(1)} / ${MAX_WEIGHT}kg`, s.root.weight, MAX_WEIGHT) + ui.note('Mỗi túi chỉ cộng các con của nó. Túi không đáy tính nửa trọng lượng bên trong.');
  },
});
