// Build script: content/*.md  ->  docs/*.html (static site, deploy bằng GitHub Pages)
// Chạy: npm install && npm run build
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Marked } from 'marked';
import hljs from 'highlight.js/lib/core';
import csharp from 'highlight.js/lib/languages/csharp';
import plaintext from 'highlight.js/lib/languages/plaintext';
import json from 'highlight.js/lib/languages/json';

hljs.registerLanguage('csharp', csharp);
hljs.registerLanguage('cs', csharp);
hljs.registerLanguage('plaintext', plaintext);
hljs.registerLanguage('text', plaintext);
hljs.registerLanguage('json', json);

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT = path.join(ROOT, 'content');
const OUT = path.join(ROOT, 'docs');
const ASSETS = path.join(ROOT, 'site', 'assets');

const SITE_TITLE = 'Design Patterns cho Unity Dev';

// ---------- helpers ----------
const escapeHtml = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const decodeEntities = (s) =>
  String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const stripTags = (s) => decodeEntities(String(s).replace(/<[^>]*>/g, ''));

function slugify(text) {
  return stripTags(text)
    .replace(/&amp;/g, '&')
    .replace(/&[a-z#0-9]+;/gi, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function parseFrontMatter(src) {
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return { meta: {}, body: src };
  const meta = {};
  for (const line of m[1].split(/\r?\n/)) {
    const idx = line.indexOf(':');
    if (idx < 0) continue;
    const key = line.slice(0, idx).trim();
    let val = line.slice(idx + 1).trim();
    if (/^".*"$/.test(val)) val = val.slice(1, -1);
    meta[key] = /^\d+$/.test(val) ? Number(val) : val;
  }
  return { meta, body: src.slice(m[0].length) };
}

// ---------- markdown renderer ----------
function createMarked(toc) {
  const usedIds = new Map();
  const md = new Marked({ gfm: true });
  const CALLOUTS = {
    NOTE: { icon: 'ℹ️', label: 'Ghi chú' },
    TIP: { icon: '💡', label: 'Mẹo từ senior' },
    IMPORTANT: { icon: '📌', label: 'Quan trọng' },
    WARNING: { icon: '⚠️', label: 'Cẩn thận' },
    CAUTION: { icon: '🛑', label: 'Sai lầm hay gặp' },
  };
  md.use({
    renderer: {
      code({ text, lang }) {
        const language = (lang || '').trim().split(/\s+/)[0].toLowerCase();
        if (language === 'mermaid') {
          return `<div class="diagram"><pre class="mermaid" data-src="${escapeHtml(text)}">${escapeHtml(text)}</pre></div>\n`;
        }
        const known = language && hljs.getLanguage(language);
        const html = known ? hljs.highlight(text, { language }).value : escapeHtml(text);
        const label = language === 'cs' || language === 'csharp' ? 'C#' : language || 'text';
        return `<div class="code-block"><div class="code-head"><span>${escapeHtml(label)}</span><button class="copy-btn" type="button" aria-label="Copy code">Copy</button></div><pre><code class="hljs language-${escapeHtml(language || 'text')}">${html}</code></pre></div>\n`;
      },
      heading({ tokens, depth }) {
        const inner = this.parser.parseInline(tokens);
        let id = slugify(inner) || 'section';
        const n = usedIds.get(id) || 0;
        usedIds.set(id, n + 1);
        if (n) id = `${id}-${n}`;
        if (depth === 2 || depth === 3) toc.push({ depth, id, text: stripTags(inner) });
        if (depth === 1) return `<h1 id="${id}">${inner}</h1>\n`;
        return `<h${depth} id="${id}"><a class="anchor" href="#${id}" aria-hidden="true">#</a>${inner}</h${depth}>\n`;
      },
      blockquote({ tokens }) {
        let body = this.parser.parse(tokens);
        const m = body.match(/^\s*<p>\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/);
        if (m) {
          const c = CALLOUTS[m[1]];
          body = body.replace(m[0], '<p>').replace(/^<p>\s*<\/p>\s*/, '');
          return `<div class="callout callout-${m[1].toLowerCase()}"><div class="callout-title">${c.icon} ${c.label}</div>${body}</div>\n`;
        }
        return `<blockquote>${body}</blockquote>\n`;
      },
      table({ header, rows }) {
        // dùng renderer mặc định nhưng bọc để cuộn ngang trên mobile
        let out = '<div class="table-wrap"><table><thead><tr>';
        for (const cell of header) {
          const align = cell.align ? ` style="text-align:${cell.align}"` : '';
          out += `<th${align}>${this.parser.parseInline(cell.tokens)}</th>`;
        }
        out += '</tr></thead><tbody>';
        for (const row of rows) {
          out += '<tr>';
          for (const cell of row) {
            const align = cell.align ? ` style="text-align:${cell.align}"` : '';
            out += `<td${align}>${this.parser.parseInline(cell.tokens)}</td>`;
          }
          out += '</tr>';
        }
        return out + '</tbody></table></div>\n';
      },
    },
  });
  return md;
}

// ---------- load content ----------
const files = fs
  .readdirSync(CONTENT)
  .filter((f) => f.endsWith('.md'))
  .sort();

const pages = files.map((file) => {
  const src = fs.readFileSync(path.join(CONTENT, file), 'utf8');
  const { meta, body } = parseFrontMatter(src);
  const toc = [];
  const html = createMarked(toc).parse(body);
  const slug = meta.slug || file.replace(/^\d+-/, '').replace(/\.md$/, '');
  const text = stripTags(html).replace(/\s+/g, ' ');
  return { file, meta, slug, html, toc, text };
});

const patternPages = pages.filter((p) => p.meta.kind === 'pattern').sort((a, b) => a.meta.order - b.meta.order);
const guidePages = pages.filter((p) => p.meta.kind !== 'pattern').sort((a, b) => (a.meta.order ?? 0) - (b.meta.order ?? 0));

// thứ tự đọc: giới thiệu -> các pattern -> trang tổng hợp
const intro = guidePages.filter((p) => (p.meta.order ?? 0) < 100);
const outro = guidePages.filter((p) => (p.meta.order ?? 0) >= 100);
const readingOrder = [...intro, ...patternPages, ...outro];

// nhóm pattern theo "chặng" học
const STAGES = [];
for (const p of patternPages) {
  const stage = p.meta.stage || 'Khác';
  let g = STAGES.find((s) => s.name === stage);
  if (!g) STAGES.push((g = { name: stage, items: [] }));
  g.items.push(p);
}

const CATEGORY_CLASS = { Behavioral: 'cat-behavioral', Creational: 'cat-creational', Structural: 'cat-structural', 'Game Programming': 'cat-game' };
const CATEGORY_VI = { Behavioral: 'Hành vi', Creational: 'Khởi tạo', Structural: 'Cấu trúc', 'Game Programming': 'Game' };

function badge(cat) {
  return `<span class="badge ${CATEGORY_CLASS[cat] || ''}" title="${escapeHtml(cat)}">${escapeHtml(CATEGORY_VI[cat] || cat)}</span>`;
}

// ---------- layout ----------
function sidebar(current) {
  let out = '<nav class="sidebar-nav" aria-label="Danh sách bài học">';
  out += '<div class="nav-group"><div class="nav-group-title">Bắt đầu</div><ul>';
  out += `<li><a href="index.html" class="${current === 'index' ? 'active' : ''}">🏠 Trang chủ</a></li>`;
  for (const p of intro) out += `<li><a href="${p.slug}.html" class="${current === p.slug ? 'active' : ''}">${escapeHtml(p.meta.navTitle || p.meta.title)}</a></li>`;
  out += '</ul></div>';
  for (const st of STAGES) {
    out += `<div class="nav-group"><div class="nav-group-title">${escapeHtml(st.name)}</div><ul>`;
    for (const p of st.items) {
      out += `<li><a href="${p.slug}.html" class="${current === p.slug ? 'active' : ''}"><span class="num">${String(p.meta.order).padStart(2, '0')}</span>${escapeHtml(p.meta.title)}</a></li>`;
    }
    out += '</ul></div>';
  }
  if (outro.length) {
    out += '<div class="nav-group"><div class="nav-group-title">Tổng hợp</div><ul>';
    for (const p of outro) out += `<li><a href="${p.slug}.html" class="${current === p.slug ? 'active' : ''}">${escapeHtml(p.meta.navTitle || p.meta.title)}</a></li>`;
    out += '</ul></div>';
  }
  return out + '</nav>';
}

function layout({ title, description, current, main, toc = [], hasMermaid = false }) {
  const tocHtml = toc.length
    ? `<aside class="toc" aria-label="Mục lục"><div class="toc-title">Trong bài này</div><ul>${toc
        .map((t) => `<li class="toc-d${t.depth}"><a href="#${t.id}">${escapeHtml(t.text)}</a></li>`)
        .join('')}</ul></aside>`
    : '';
  return `<!DOCTYPE html>
<html lang="vi" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description || '')}">
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🧩</text></svg>">
<script>try{var t=localStorage.getItem('dp-theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.dataset.theme=t;}catch(e){}</script>
<link rel="stylesheet" href="assets/style.css">
</head>
<body class="${toc.length ? 'has-toc' : ''}">
<a class="skip" href="#main">Bỏ qua tới nội dung</a>
<header class="topbar">
  <button class="menu-btn" type="button" aria-label="Mở menu" aria-expanded="false">☰</button>
  <a class="brand" href="index.html"><span class="logo">🧩</span><span>${SITE_TITLE}</span></a>
  <div class="search">
    <input id="search-input" type="search" placeholder="Tìm pattern, khái niệm…  ( / )" autocomplete="off" aria-label="Tìm kiếm">
    <div id="search-results" class="search-results" hidden></div>
  </div>
  <button class="theme-btn" type="button" aria-label="Đổi giao diện sáng/tối">🌓</button>
</header>
<div class="layout">
  <aside class="sidebar">${sidebar(current)}</aside>
  <main id="main" class="content">${main}</main>
  ${tocHtml}
</div>
<div class="scrim" hidden></div>
${hasMermaid ? '<script src="assets/vendor/mermaid.min.js"></script>' : ''}
<script src="assets/app.js"></script>
</body>
</html>`;
}

function pagerHtml(p) {
  const i = readingOrder.indexOf(p);
  const prev = readingOrder[i - 1];
  const next = readingOrder[i + 1];
  const link = (q, dir) =>
    q
      ? `<a class="pager-${dir}" href="${q.slug}.html"><span class="pager-label">${dir === 'prev' ? '← Bài trước' : 'Bài tiếp →'}</span><span class="pager-title">${escapeHtml(q.meta.title)}</span></a>`
      : '<span></span>';
  return `<nav class="pager">${link(prev, 'prev')}${link(next, 'next')}</nav>`;
}

function pageHeader(p) {
  if (p.meta.kind !== 'pattern') return '';
  const m = p.meta;
  return `<div class="page-meta">
    <span class="lesson-no">Bài ${String(m.order).padStart(2, '0')} / ${patternPages.length}</span>
    ${badge(m.category)}
    ${m.difficulty ? `<span class="difficulty" title="Độ khó">${'●'.repeat(Number(m.difficulty))}${'○'.repeat(5 - Number(m.difficulty))}</span>` : ''}
    ${m.frequency ? `<span class="freq">Tần suất dùng trong Unity: <b>${escapeHtml(m.frequency)}</b></span>` : ''}
  </div>`;
}

// ---------- write ----------
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'assets', 'vendor'), { recursive: true });
for (const f of fs.readdirSync(ASSETS)) fs.copyFileSync(path.join(ASSETS, f), path.join(OUT, 'assets', f));
fs.copyFileSync(path.join(ROOT, 'node_modules', 'mermaid', 'dist', 'mermaid.min.js'), path.join(OUT, 'assets', 'vendor', 'mermaid.min.js'));
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');

for (const p of pages) {
  const main = `<article class="prose">${pageHeader(p)}${p.html}</article>${pagerHtml(p)}
  <footer class="page-foot">Nguồn markdown: <code>content/${escapeHtml(p.file)}</code></footer>`;
  const html = layout({
    title: `${p.meta.title} — ${SITE_TITLE}`,
    description: p.meta.tagline,
    current: p.slug,
    main,
    toc: p.toc,
    hasMermaid: p.html.includes('class="mermaid"'),
  });
  fs.writeFileSync(path.join(OUT, `${p.slug}.html`), html);
}

// ---------- index ----------
function indexMain() {
  let cards = '';
  STAGES.forEach((st, si) => {
    cards += `<section class="stage"><h2 id="${slugify(st.name)}"><span class="stage-no">Chặng ${si + 1}</span> ${escapeHtml(st.name.replace(/^Chặng \d+\s*[—:-]\s*/, ''))}</h2>`;
    if (st.items[0]?.meta.stageNote) cards += `<p class="stage-note">${escapeHtml(st.items[0].meta.stageNote)}</p>`;
    cards += '<div class="cards">';
    for (const p of st.items) {
      cards += `<a class="card" href="${p.slug}.html">
        <div class="card-top"><span class="num">${String(p.meta.order).padStart(2, '0')}</span>${badge(p.meta.category)}</div>
        <div class="card-title">${escapeHtml(p.meta.title)}</div>
        <div class="card-intent">${escapeHtml(p.meta.tagline || '')}</div>
        ${p.meta.unity ? `<div class="card-unity">🎮 ${escapeHtml(p.meta.unity)}</div>` : ''}
      </a>`;
    }
    cards += '</div></section>';
  });
  const firstIntro = intro[0];
  return `<section class="hero">
    <div class="hero-kicker">Từ senior Unity dev cho intern</div>
    <h1>Học Design Pattern bằng <span class="hl">Before &amp; After</span></h1>
    <p class="hero-sub">${patternPages.length} pattern, mỗi bài đi qua đủ 4 giai đoạn: hiểu <b>vì sao</b> pattern tồn tại, <b>triển khai</b> trong Unity bằng C#, <b>đánh giá đánh đổi</b>, rồi <b>mở rộng</b> và so sánh với các pattern dễ nhầm.</p>
    <div class="hero-cta">
      ${firstIntro ? `<a class="btn primary" href="${firstIntro.slug}.html">Đọc cách học trước →</a>` : ''}
      <a class="btn" href="${patternPages[0].slug}.html">Vào thẳng bài 01: ${escapeHtml(patternPages[0].meta.title)}</a>
    </div>
  </section>
  <section class="framework">
    <h2 id="khung-moi-bai">Khung của mỗi bài</h2>
    <div class="phases">
      <div class="phase"><div class="phase-no">1</div><div class="phase-name">Why &amp; What</div><ol start="1"><li>Problem</li><li>Solution &amp; Intent</li><li>Applicability</li></ol></div>
      <div class="phase"><div class="phase-no">2</div><div class="phase-name">How</div><ol start="4"><li>Structure (UML)</li><li>Implementation</li><li>Refactoring (Before → After)</li><li>Examples</li></ol></div>
      <div class="phase"><div class="phase-no">3</div><div class="phase-name">Trade-offs</div><ol start="8"><li>Pros &amp; Cons</li><li>Common Mistakes</li><li>Design Principles</li></ol></div>
      <div class="phase optional"><div class="phase-no">4</div><div class="phase-name">Advanced</div><ol start="11"><li>Variations</li><li>Related Patterns</li><li>Pattern Combination</li></ol></div>
    </div>
    <p class="framework-note">Mỗi bài kết thúc bằng <b>bài tập thực hành</b> và <b>5 câu hỏi cốt lõi</b>: Why · What · How · When · Trade-off.</p>
  </section>
  ${cards}`;
}

fs.writeFileSync(
  path.join(OUT, 'index.html'),
  layout({ title: SITE_TITLE, description: 'Học Design Pattern cho Unity developer qua Before & After', current: 'index', main: indexMain() })
);

// ---------- search index ----------
const searchIndex = pages.map((p) => ({
  t: p.meta.title,
  s: p.slug,
  d: p.meta.tagline || '',
  c: p.meta.category ? CATEGORY_VI[p.meta.category] || p.meta.category : '',
  h: p.toc.map((t) => [t.id, t.text]),
  x: p.text.slice(0, 20000),
}));
fs.writeFileSync(path.join(OUT, 'assets', 'search-index.json'), JSON.stringify(searchIndex));

console.log(`Built ${pages.length} pages (+ index) into docs/`);
