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
  if (active) active.scrollIntoView({ block: 'center' });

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
  function renderMermaid(rerender) {
    if (!window.mermaid) return;
    var dark = currentTheme() === 'dark';
    window.mermaid.initialize({
      startOnLoad: false,
      theme: dark ? 'dark' : 'neutral',
      securityLevel: 'strict',
      fontFamily: 'Inter, Segoe UI, system-ui, sans-serif',
      themeVariables: dark ? {} : { primaryColor: '#eef3ff', primaryBorderColor: '#2f6fed', lineColor: '#6b665c' },
      flowchart: { htmlLabels: true, curve: 'basis' },
      class: { htmlLabels: false }
    });
    var nodes = document.querySelectorAll('pre.mermaid');
    nodes.forEach(function (n) {
      if (rerender) {
        n.removeAttribute('data-processed');
        n.textContent = n.getAttribute('data-src');
      }
    });
    window.mermaid.run({ nodes: nodes }).catch(function (err) { console.error(err); });
  }
  renderMermaid(false);

  // ---------- TOC scroll spy ----------
  var tocLinks = Array.prototype.slice.call(document.querySelectorAll('.toc a'));
  if (tocLinks.length && 'IntersectionObserver' in window) {
    var map = {};
    tocLinks.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var visible = {};
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { visible[en.target.id] = en.isIntersecting; });
      var heads = document.querySelectorAll('.prose h2[id], .prose h3[id]');
      var current = null;
      for (var i = 0; i < heads.length; i++) {
        if (heads[i].getBoundingClientRect().top < 140) current = heads[i].id; else break;
      }
      tocLinks.forEach(function (a) { a.classList.remove('active'); });
      if (current && map[current]) map[current].classList.add('active');
    }, { rootMargin: '0px 0px -70% 0px' });
    document.querySelectorAll('.prose h2[id], .prose h3[id]').forEach(function (h) { obs.observe(h); });
  }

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
