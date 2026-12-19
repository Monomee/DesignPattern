(function () {
  'use strict';
  var root = document.documentElement;

  // ---------- theme ----------
  function currentTheme() { return root.dataset.theme === 'dark' ? 'dark' : 'light'; }
  document.querySelector('.theme-btn').addEventListener('click', function () {
    var t = currentTheme() === 'dark' ? 'light' : 'dark';
    root.dataset.theme = t;
    try { localStorage.setItem('dp-theme', t); } catch (e) {}
    renderMermaid(true);
  });

  // ---------- mobile menu ----------
  var menuBtn = document.querySelector('.menu-btn');
  var scrim = document.querySelector('.scrim');
  function setNav(open) {
    document.body.classList.toggle('nav-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    scrim.hidden = !open;
  }
  menuBtn.addEventListener('click', function () { setNav(!document.body.classList.contains('nav-open')); });
  scrim.addEventListener('click', function () { setNav(false); });
  var active = document.querySelector('.sidebar a.active');
  // Chỉ cuộn sidebar: scrollIntoView sẽ kéo cả trang theo
  if (active) {
    var side = active.closest('.sidebar');
    side.scrollTop += active.getBoundingClientRect().top - side.getBoundingClientRect().top - side.clientHeight / 2;
  }

  // ---------- copy buttons ----------
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('.copy-btn');
    if (!btn) return;
    var code = btn.closest('.code-block').querySelector('code').innerText;
    navigator.clipboard.writeText(code).then(function () {
      btn.textContent = 'Copied ✓';
      setTimeout(function () { btn.textContent = 'Copy'; }, 1400);
    });
  });

  // ---------- mermaid ----------
  // Chỉ vẽ sơ đồ đang hiện: mermaid đo sai kích thước khi nằm trong tab hoặc details đang ẩn,
  // và đo sai bề rộng chữ nếu font chưa tải xong.
  var fontsReady = Promise.all([400, 600, 700].map(function (w) { return document.fonts.load(w + ' 16px "Be Vietnam Pro"', 'aế'); })).catch(function () {});
  if (window.mermaid) window.mermaid.initialize({ startOnLoad: false }); // không để mermaid tự chạy trong lúc chờ font
  function renderMermaid(rerender) { if (window.mermaid) fontsReady.then(function () { drawMermaid(rerender); }); }
  function drawMermaid(rerender) {
    var dark = currentTheme() === 'dark';
    var all = Array.prototype.slice.call(document.querySelectorAll('pre.mermaid'));
    if (rerender) all.forEach(function (n) { n.removeAttribute('data-processed'); n.textContent = n.getAttribute('data-src'); });
    var nodes = all.filter(function (n) { return !n.hasAttribute('data-processed') && n.getClientRects().length; });
    if (!nodes.length) return;
    window.mermaid.initialize({
      startOnLoad: false,
      theme: dark ? 'dark' : 'neutral',
      securityLevel: 'strict',
      fontFamily: '"Be Vietnam Pro", "Segoe UI", system-ui, sans-serif',
      themeVariables: dark ? {} : { primaryColor: '#e6eef7', primaryBorderColor: '#2c6cab', lineColor: '#5f6368' },
      flowchart: { htmlLabels: true, curve: 'basis' },
      class: { htmlLabels: false }
    });
    window.mermaid.run({ nodes: nodes }).catch(function (err) { console.error(err); });
  }
  document.addEventListener('toggle', function (e) { if (e.target.open) renderMermaid(); }, true);

  // ---------- code dài: thu gọn ----------
  document.querySelectorAll('.code-block.long').forEach(function (block) {
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'code-more';
    function set(open) {
      block.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', String(open));
      btn.textContent = open ? 'Thu gọn' : 'Xem đủ ' + block.dataset.lines + ' dòng';
    }
    btn.addEventListener('click', function () { set(!block.classList.contains('open')); });
    block.appendChild(btn); set(false);
  });

  // ---------- Before / After ----------
  document.querySelectorAll('.ba').forEach(function (ba) {
    var sides = Array.prototype.slice.call(ba.children);
    var seg = document.createElement('div');
    seg.className = 'ba-switch';
    function show(i) {
      sides.forEach(function (s, j) { s.hidden = i !== j; });
      btns.forEach(function (b, j) { b.setAttribute('aria-pressed', String(i === j)); });
    }
    var btns = sides.map(function (side, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = side.className;
      b.textContent = side.querySelector('.ba-title').textContent.replace(/^[❌✅]\s*/u, '');
      b.addEventListener('click', function () { show(i); });
      seg.appendChild(b);
      return b;
    });
    ba.insertBefore(seg, ba.firstChild);
    show(0);
  });

  // ---------- tab của bài học ----------
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));
  var panels = Array.prototype.slice.call(document.querySelectorAll('.panel'));
  var tocLinks = Array.prototype.slice.call(document.querySelectorAll('.toc a'));
  function openTab(i, fromUser) {
    tabs.forEach(function (t, j) { t.setAttribute('aria-selected', String(i === j)); t.tabIndex = i === j ? 0 : -1; });
    panels.forEach(function (p, j) { p.hidden = i !== j; });
    tocLinks.forEach(function (a) {
      var h = document.getElementById(a.getAttribute('href').slice(1));
      a.parentNode.hidden = !h || !panels[i].contains(h);
    });
    if (fromUser) {
      history.replaceState(null, '', '#' + panels[i].querySelector('h2').id);
      var bar = document.querySelector('.tabs');
      if (panels[i].getBoundingClientRect().top < bar.getBoundingClientRect().bottom) panels[i].scrollIntoView();
    }
    renderMermaid();
    spy();
  }
  // Link tới một mục nằm trong tab hoặc details đang ẩn thì mở ra trước rồi mới cuộn
  function openHash() {
    var el = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    var i = el ? panels.findIndex(function (p) { return p.contains(el); }) : -1;
    if (i < 0) return false;
    openTab(i);
    for (var d = el.closest('details'); d; d = d.parentElement.closest('details')) d.open = true;
    (el.getClientRects().length ? el : panels[i]).scrollIntoView();
    return true;
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { openTab(i, true); });
    t.addEventListener('keydown', function (e) {
      var n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (n === undefined) return;
      e.preventDefault();
      n = (n + tabs.length) % tabs.length;
      openTab(n, true); tabs[n].focus();
    });
  });
  document.querySelectorAll('.next-tab').forEach(function (b) {
    b.addEventListener('click', function () { openTab(Number(b.dataset.tab), true); tabs[b.dataset.tab].focus({ preventScroll: true }); });
  });

  // ---------- mục đang đọc ----------
  function spy() {
    var current = null;
    tocLinks.forEach(function (a) {
      a.classList.remove('active');
      if (a.parentNode.hidden) return;
      var h = document.getElementById(a.getAttribute('href').slice(1));
      if (h && h.getClientRects().length && h.getBoundingClientRect().top < 160) current = a;
    });
    if (current) current.classList.add('active');
  }
  if (tocLinks.length) document.addEventListener('scroll', spy, { passive: true });

  if (tabs.length) {
    if (!openHash()) openTab(0);
    window.addEventListener('hashchange', openHash);
  } else renderMermaid();

  // ---------- tiến độ học (lưu trên máy) ----------
  var done = [];
  try { done = JSON.parse(localStorage.getItem('dp-done')); } catch (e) {}
  if (!Array.isArray(done)) done = [];
  function showProgress() {
    document.querySelectorAll('.sidebar a[data-slug], .card').forEach(function (a) { a.classList.toggle('done', done.indexOf(a.dataset.slug) >= 0); });
    var btn = document.querySelector('.done-btn');
    if (btn) {
      var isDone = done.indexOf(btn.dataset.slug) >= 0;
      btn.setAttribute('aria-pressed', String(isDone));
      btn.textContent = isDone ? 'Đã học ✓' : 'Đánh dấu đã học';
    }
    var cards = Array.prototype.slice.call(document.querySelectorAll('.card'));
    if (!cards.length) return;
    var left = cards.filter(function (c) { return !c.classList.contains('done'); });
    document.getElementById('done-count').textContent = cards.length - left.length;
    document.getElementById('done-bar').value = cards.length - left.length;
    if (left.length && left.length < cards.length) {
      var r = document.getElementById('resume');
      r.href = left[0].getAttribute('href');
      r.textContent = 'Học tiếp: ' + left[0].querySelector('strong').textContent;
    }
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.done-btn');
    if (!b) return;
    var i = done.indexOf(b.dataset.slug);
    if (i >= 0) done.splice(i, 1); else done.push(b.dataset.slug);
    try { localStorage.setItem('dp-done', JSON.stringify(done)); } catch (err) {}
    showProgress();
  });
  showProgress();

  // ---------- lọc pattern ở trang chủ ----------
  // Trang so sánh: lọc bảng triệu chứng theo nhóm hoặc theo chữ
  var finder = document.querySelector('.finder');
  if (finder) (function () { // hàm riêng để không đụng biến của các phần khác
    var rows = [].slice.call(finder.querySelectorAll('tbody tr'));
    var groups = rows.map(function (r) { return r.cells[0].textContent; }).filter(function (g, i, a) { return a.indexOf(g) === i; });
    var picked = '';
    finder.insertAdjacentHTML('afterbegin', '<div class="finder-bar"><input type="search" placeholder="Gõ triệu chứng: undo, switch, GC…" aria-label="Tìm triệu chứng"><div class="filters" role="group" aria-label="Lọc theo nhóm">' +
      [''].concat(groups).map(function (g) { return '<button type="button" data-group="' + g + '" aria-pressed="' + !g + '">' + (g || 'Tất cả') + '</button>'; }).join('') + '</div></div><p class="finder-empty" role="status" hidden>Không thấy triệu chứng nào. Thử từ khác hoặc chọn một nhóm.</p>');
    var box = finder.querySelector('input');
    var plain = function (s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase(); };
    var applyFinder = function () {
      var q = plain(box.value.trim()), shown = 0;
      rows.forEach(function (r) {
        r.hidden = !!(picked && r.cells[0].textContent !== picked) || plain(r.textContent).indexOf(q) < 0;
        if (!r.hidden) shown++;
      });
      finder.querySelector('.finder-empty').hidden = shown > 0;
    };
    box.addEventListener('input', applyFinder);
    finder.addEventListener('click', function (e) {
      var b = e.target.closest('[data-group]');
      if (!b) return;
      picked = b.dataset.group;
      finder.querySelectorAll('[data-group]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      applyFinder();
    });
  })();

  var filters = document.querySelectorAll('[data-filter]');
  filters.forEach(function (f) {
    f.addEventListener('click', function () {
      filters.forEach(function (x) { x.setAttribute('aria-pressed', String(x === f)); });
      document.querySelectorAll('.card').forEach(function (c) { c.hidden = !!f.dataset.filter && c.dataset.cat !== f.dataset.filter; });
      document.querySelectorAll('.stage').forEach(function (s) { s.hidden = !s.querySelector('.card:not([hidden])'); });
    });
  });

  // ---------- search ----------
  var input = document.getElementById('search-input');
  var box = document.getElementById('search-results');
  var index = null, sel = -1;
  function norm(s) {
    return (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'd').toLowerCase();
  }
  function load() {
    if (index) return Promise.resolve(index);
    return fetch('assets/search-index.json').then(function (r) { return r.json(); }).then(function (d) {
      index = d.map(function (p) {
        p.nt = norm(p.t); p.nd = norm(p.d); p.nx = norm(p.x);
        p.nh = p.h.map(function (h) { return [h[0], h[1], norm(h[1])]; });
        return p;
      });
      return index;
    });
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function search(q) {
    var terms = norm(q).split(/\s+/).filter(Boolean);
    if (!terms.length) { box.hidden = true; return; }
    var results = [];
    index.forEach(function (p) {
      var score = 0, ok = true;
      terms.forEach(function (t) {
        var s = 0;
        if (p.nt.indexOf(t) >= 0) s += 10;
        if (p.nd.indexOf(t) >= 0) s += 4;
        if (p.nh.some(function (h) { return h[2].indexOf(t) >= 0; })) s += 3;
        if (p.nx.indexOf(t) >= 0) s += 1;
        if (!s) ok = false;
        score += s;
      });
      if (ok) {
        var head = p.nh.find(function (h) { return terms.every(function (t) { return h[2].indexOf(t) >= 0; }); });
        results.push({ p: p, score: score, head: head });
      }
    });
    results.sort(function (a, b) { return b.score - a.score; });
    results = results.slice(0, 10);
    sel = -1;
    if (!results.length) { box.innerHTML = '<div class="sr-empty">Không tìm thấy kết quả.</div>'; box.hidden = false; return; }
    box.innerHTML = results.map(function (r) {
      var href = r.p.s + '.html' + (r.head ? '#' + r.head[0] : '');
      var sub = r.head ? '§ ' + r.head[1] : r.p.d;
      return '<a href="' + href + '"><div class="sr-title">' + esc(r.p.t) + (r.p.c ? ' <span class="badge">' + esc(r.p.c) + '</span>' : '') + '</div><div class="sr-sub">' + esc(sub) + '</div></a>';
    }).join('');
    box.hidden = false;
  }
  input.addEventListener('input', function () { load().then(function () { search(input.value); }); });
  input.addEventListener('focus', function () { load(); if (input.value) box.hidden = false; });
  input.addEventListener('keydown', function (e) {
    var items = box.querySelectorAll('a');
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!items.length) return;
      sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items.forEach(function (a, i) { a.classList.toggle('sel', i === sel); });
    } else if (e.key === 'Enter') {
      var target = items[sel >= 0 ? sel : 0];
      if (target) location.href = target.getAttribute('href');
    } else if (e.key === 'Escape') {
      box.hidden = true; input.blur();
    }
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('.search')) box.hidden = true; });
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && document.activeElement !== input && !/input|textarea/i.test(document.activeElement.tagName)) {
      e.preventDefault(); input.focus();
    }
  });
})();
