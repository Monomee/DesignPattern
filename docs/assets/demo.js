// Khung chung cho demo: mỗi demo khai báo { hint, init(), controls(s), on(s, ev), view(s, ui) }.
// controls trả về danh sách: chuỗi = nhãn mở nhóm mới, [ev, chữ, đang chọn?, khóa?] = nút.
// on(s, ev) sửa s và gọi s.say('...') để ghi nhật ký. Không chạm DOM, nên site/check.mjs chạy được.
(function () {
  'use strict';
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const ui = {
    esc,
    box: (title, sub = '', cls = '') => `<div class="d-box ${cls}"><b>${esc(title)}</b>${sub === '' ? '' : `<small>${esc(sub)}</small>`}</div>`,
    row: (...items) => `<div class="d-row">${items.flat().join('')}</div>`,
    flow: (...items) => `<div class="d-row">${items.flat().join('<i class="d-arrow" aria-hidden="true">→</i>')}</div>`,
    cols: (t1, h1, t2, h2) => `<div class="d-cols"><section><h4>${esc(t1)}</h4>${h1}</section><section><h4>${esc(t2)}</h4>${h2}</section></div>`,
    stat: (label, value, cls = '') => `<div class="d-stat ${cls}"><b>${esc(value)}</b><small>${esc(label)}</small></div>`,
    bar: (label, value, max) => `<label class="d-bar"><span>${esc(label)}</span><progress value="${value}" max="${max}"></progress></label>`,
    code: (t) => `<pre class="d-code"><code>${esc(t)}</code></pre>`,
    note: (t, cls = '') => `<p class="d-note ${cls}">${esc(t)}</p>`,
  };

  function demo(d) {
    demo.last = d;
    const host = typeof document !== 'undefined' && document.getElementById('demo');
    if (!host) return;
    let s = demo.start(d);
    const groups = [];
    for (const c of d.controls(s)) {
      if (typeof c === 'string' || !groups.length) groups.push('');
      groups[groups.length - 1] += typeof c === 'string' ? (c && `<span>${esc(c)}</span>`) : `<button type="button" data-ev="${c[0]}"></button>`;
    }
    host.innerHTML = `<div class="demo-bar"><b>Thử ngay</b><span>${esc(d.hint)}</span><button type="button" data-reset>Làm lại</button></div>
      <div class="demo-controls">${groups.map((g) => `<div class="d-group">${g}</div>`).join('')}</div>
      <div class="d-view"></div><ol class="demo-log" aria-live="polite"></ol>`;

    function render() {
      for (const [ev, label, on, off] of d.controls(s).filter(Array.isArray)) {
        const b = host.querySelector(`[data-ev="${ev}"]`);
        b.textContent = label;
        if (on !== undefined) b.setAttribute('aria-pressed', !!on);
        b.setAttribute('aria-disabled', !!off); // không dùng disabled để bàn phím không mất focus
      }
      host.querySelector('.d-view').innerHTML = d.view(s, ui);
      host.querySelector('.demo-log').innerHTML = s.log.slice(0, 4).map((l) => `<li>${esc(l)}</li>`).join('') || '<li>Chưa bấm gì</li>';
    }
    host.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b || b.getAttribute('aria-disabled') === 'true') return;
      if (b.hasAttribute('data-reset')) s = demo.start(d); else d.on(s, b.dataset.ev);
      render();
    });
    render();
  }
  demo.ui = ui;
  demo.start = (d) => { const s = d.init(); s.log = []; s.say = (t) => s.log.unshift(t); return s; };
  globalThis.demo = demo;
})();
