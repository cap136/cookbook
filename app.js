/* Home Hub Cookbooks – reader + scrapbook editor (cap136/cookbook)
   Shared link:   ?b=BOOK_ID&t=SHARE_KEY        → read-only (with its decorations)
   Owner (you):   open from Home Hub (✨ Scrapbook) – the app key is kept on this device only.
                  The home page shows every book; ✏️ Decorate adds stickers, tape, photos, notes, text, page looks + themes. */
(function () {
  'use strict';
  const API = (window.COOKBOOK_CONFIG || {}).api;
  const $ = (s, el) => (el || document).querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pic = u => { u = String(u || '').trim(); const m = /drive\.google\.com/.test(u) && u.match(/[-\w]{25,}/); return m ? 'https://drive.google.com/thumbnail?sz=w1200&id=' + m[0] : u; };
  const list = s => String(s || '').split(/\s*[,\n]\s*/).map(x => x.trim()).filter(Boolean);
  const parse = (s, d) => { try { return s ? JSON.parse(s) : d; } catch (e) { return d; } };

  /* ---------- key (owner) ---------- */
  const q = new URLSearchParams(location.search);
  const hash = new URLSearchParams(location.hash.slice(1));
  let KEY = '';
  try { if (hash.get('k')) { localStorage.setItem('cb.key', hash.get('k')); } KEY = localStorage.getItem('cb.key') || ''; } catch (e) { KEY = hash.get('k') || ''; }
  if (hash.get('k')) history.replaceState(null, '', location.pathname + location.search);

  async function api(action, payload) {
    const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ action, key: KEY }, payload || {})) });
    const j = await r.json();
    if (!j.ok) { if (/key/i.test(j.error || '')) { try { localStorage.removeItem('cb.key'); } catch (e) {} KEY = ''; } throw new Error(j.error || 'Something went wrong'); }
    return j.data;
  }
  const msg = (e, h, p) => { document.body.innerHTML = `<div class="msg"><div class="e">${e}</div><h1>${h}</h1><p>${p || ''}</p></div>`; };

  /* ---------- themes ---------- */
  const FONTS = [['Lora', 'Lora (book)'], ['Playfair Display', 'Playfair (fancy)'], ['Nunito', 'Nunito (clean)'], ['Fredoka', 'Fredoka (round)'], ['Kalam', 'Kalam (handwritten)'],
    ['Caveat', 'Caveat (script)'], ['Patrick Hand', 'Patrick Hand'], ['Amatic SC', 'Amatic (farmhouse)'], ['Special Elite', 'Typewriter'], ['Baloo 2', 'Baloo (fun)'], ['Permanent Marker', 'Marker']];
  const PAPERS = [['cream', 'Cream'], ['white', 'White'], ['kraft', 'Kraft'], ['lined', 'Lined'], ['grid', 'Grid'], ['dots', 'Dots'], ['linen', 'Linen'], ['card', 'Recipe card'], ['floral', 'Floral'], ['gingham', 'Gingham'], ['chalk', 'Chalkboard']];
  const THEMES = {
    classic: { name: 'Classic', paper: 'cream', font: 'Lora', head: 'Playfair Display', accent: '#7a5cc2', bg: '#2b2140', ink: '#2a2233', e: '📖' },
    cozy: { name: 'Cozy lavender', paper: 'dots', font: 'Nunito', head: 'Fredoka', accent: '#8f73d1', bg: '#b7a2e8', ink: '#2a2233', e: '💜' },
    farmhouse: { name: 'Farmhouse', paper: 'kraft', font: 'Kalam', head: 'Amatic SC', accent: '#56704f', bg: '#3d4a3e', ink: '#33291f', e: '🌾' },
    holiday: { name: 'Holiday', paper: 'linen', font: 'Lora', head: 'Playfair Display', accent: '#b3263a', bg: '#1f3d2b', ink: '#2a2233', e: '🎄' },
    vintage: { name: 'Vintage recipe card', paper: 'card', font: 'Special Elite', head: 'Special Elite', accent: '#b03a2e', bg: '#5a4636', ink: '#2b2b2b', e: '🗃️' },
    bright: { name: 'Bright & fun', paper: 'gingham', font: 'Nunito', head: 'Baloo 2', accent: '#e8457f', bg: '#ffcf3f', ink: '#222', e: '🌈' },
    garden: { name: 'Garden party', paper: 'floral', font: 'Lora', head: 'Caveat', accent: '#3f8f6b', bg: '#a7d3b5', ink: '#24352c', e: '🌷' },
    bistro: { name: 'Chalkboard bistro', paper: 'chalk', font: 'Patrick Hand', head: 'Permanent Marker', accent: '#f2c14e', bg: '#1d2421', ink: '#f3f1e8', e: '🍷' }
  };
  const themeOf = t => Object.assign({}, THEMES.classic, THEMES[(t && t.base) || 'classic'] || {}, t || {});
  function applyTheme(th) {
    const r = document.documentElement.style;
    r.setProperty('--bg', th.bg); r.setProperty('--ink', th.ink); r.setProperty('--accent', th.accent);
    r.setProperty('--font', `'${th.font}', Georgia, serif`); r.setProperty('--head', `'${th.head}', Georgia, serif`);
  }

  /* ---------- stickers ---------- */
  const STICKERS = {
    'Food': '🍪 🧁 🎂 🍰 🥧 🍩 🍫 🍓 🍒 🍋 🍎 🍑 🥕 🌽 🍅 🥑 🧄 🧅 🌶️ 🥖 🥐 🧀 🥚 🍳 🥞 🧇 🥓 🍗 🍝 🍜 🍲 🥘 🍕 🌮 🥗 🍯 🧈 🥛 ☕ 🫖 🍵 🍷 🧃'.split(' '),
    'Kitchen': '🥄 🍴 🔪 🍽️ 🥣 🫕 🧂 🧑‍🍳 👩‍🍳 ⏲️ 🔥 ❄️ 🧺 🫙'.split(' '),
    'Cute': '💜 💕 ❤️ 🧡 💛 💚 💙 ⭐ ✨ 🌟 💫 🎀 🌸 🌷 🌻 🌼 🍀 🌿 🦋 🐝 🐞 🐱 🐶 🐰 🐻 🌈 ☀️ 🌙 ☁️'.split(' '),
    'Holiday': '🎄 🎅 ❄️ ☃️ 🎁 🔔 🕯️ 🎃 🍂 🦃 🐣 🥚 🎉 🎊 🎈 🎆 🇺🇸 💝'.split(' '),
    'Notes': '✅ ⭐ 👍 👎 ❗ ❓ 💯 🔁 ⏰ 📝 📌 📍 🏆 🥇 👑 💡'.split(' ')
  };
  const TAPE = [['plain', 'Plain'], ['stripes', 'Stripes'], ['dots', 'Dots'], ['gingham', 'Gingham'], ['hearts', 'Hearts']];
  const COLORS = ['#f7a8c3', '#ffd36e', '#9fd8b5', '#9cc8f2', '#c9b6f2', '#ffb38a', '#f28b82', '#e6e6e6', '#d4b483', '#7bbf9a', '#6b8fd6', '#2a2233'];
  const NOTE_COLORS = ['#fff59a', '#ffd1dc', '#c9f2d8', '#cfe7ff', '#e8dcff', '#ffe0b2', '#ffffff'];

  /* ---------- book model ---------- */
  function match(rule, r) {
    const m = String(rule || '').trim().match(/^(\w+)\s*:?\s*(.*)$/); if (!m) return false;
    const k = m[1].toLowerCase(), v = m[2].trim().toLowerCase();
    switch (k) {
      case 'tag': return list(r.tags).map(x => x.toLowerCase()).includes(v);
      case 'category': return String(r.cat || '').trim().toLowerCase() === v;
      case 'rating': return (+r.rating || 0) >= (+v || 5);
      case 'notcooked': return !(+r.timesCooked);
      case 'cooked': return (+r.timesCooked || 0) >= (+v || 1);
      case 'time': { const t = (+r.prep || 0) + (+r.cook || 0); return t > 0 && t <= (+v || 30); }
      case 'search': return !!v && [r.name, r.tags, r.cat, r.notes].join(' ').toLowerCase().includes(v);
    }
    return false;
  }
  function resolve(D) {
    const book = D.book, secs = list(book.sections), byId = {}; D.recipes.forEach(r => byId[r.id] = r);
    const entries = [], seen = new Set();
    D.items.filter(i => i.bookId === book.id && byId[i.recipeId]).forEach(i => { seen.add(i.recipeId); entries.push({ section: i.section || '', order: +i.order || 999, note: i.note || '', r: byId[i.recipeId] }); });
    if (book.smart) D.recipes.filter(r => !seen.has(r.id) && match(book.smart, r)).forEach(r => {
      const sec = !secs.length ? (r.cat || '') : (secs.find(s => s.toLowerCase() === String(r.cat || '').toLowerCase()) || 'More recipes');
      entries.push({ section: sec, order: 999, note: '', r });
    });
    const rank = s => !s ? -1 : secs.indexOf(s) > -1 ? secs.indexOf(s) : 500;
    entries.sort((a, b) => rank(a.section) - rank(b.section) || String(a.section).localeCompare(b.section) || a.order - b.order || String(a.r.name).localeCompare(b.r.name));
    entries.forEach(e => e.ing = D.ingr.filter(g => g.recipeId === e.r.id).map(g => [g.qty, g.unit, g.name].filter(v => v !== '' && v != null).join(' ') + (g.optional ? ' (optional)' : '') + (g.note ? ' – ' + g.note : '')));
    return entries;
  }

  /* ---------- state ---------- */
  let D = null, BOOK = null, PAGES = [], DECO = {}, THEME = null, editing = false, sel = null, root = null, cur = 0;
  const pageData = pk => (DECO[pk] = DECO[pk] || { items: [], look: {} });

  /* ---------- pages ---------- */
  function buildPages() {
    const b = BOOK, emo = b.emoji || THEME.e || '📖', E = resolve(D), P = [];
    P.push({ pk: 'cover', cls: 'cover', html: `${b.cover ? `<img class="cimg" src="${esc(pic(b.cover))}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : `<div class="ce">${esc(emo)}</div>`}
      <h1>${esc(b.name || 'Cookbook')}</h1><div class="cs">${E.length} recipe${E.length === 1 ? '' : 's'}</div><div class="cb">${esc(emo)} Home Hub cookbook</div>` });
    if (String(b.intro || '').trim()) P.push({ pk: 'welcome', html: `<h2>${esc(emo)} Welcome</h2><div class="intro">${esc(b.intro)}</div>` });
    const tocAt = P.length; P.push({ pk: 'toc', html: '' });
    const start = {}; let last = null;
    E.forEach(e => {
      if (e.section !== last) { if (e.section) P.push({ pk: 'sec:' + e.section, cls: 'section', html: `<div class="se">${esc(emo)}</div><h2>${esc(e.section)}</h2><div class="small">${E.filter(x => x.section === e.section).length} recipes</div>` }); last = e.section; }
      const r = e.r, steps = String(r.steps || '').split(/\n+/).map(s => s.replace(/^\s*(\d+[.)]|[-•*])\s*/, '').trim()).filter(Boolean);
      start[r.id] = P.length;
      P.push({ pk: 'r:' + r.id, html: `${pic(r.photo) ? `<img class="hero" src="${esc(pic(r.photo))}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}
        <h2>${esc(r.name)}</h2><div class="meta">${[r.cat, r.servings ? r.servings + ' servings' : '', r.prep ? 'prep ' + r.prep + ' min' : '', r.cook ? 'cook ' + r.cook + ' min' : '', r.rating ? '★'.repeat(Math.min(5, +r.rating)) : ''].filter(Boolean).map(esc).join(' · ')}</div>
        ${e.note ? `<div class="bnote">${esc(e.note)}</div>` : ''}
        ${e.ing.length ? `<h3>Ingredients</h3><ul class="ing">${e.ing.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
        ${steps.length ? `<h3>Steps</h3><ol class="steps">${steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}
        ${r.notes ? `<h3>Notes</h3><p class="intro" style="font-size:16px">${esc(r.notes)}</p>` : ''}
        ${/^https?:\/\//.test(r.source || '') ? `<p class="small">Original recipe: <a href="${esc(r.source)}" target="_blank" rel="noopener">${esc(String(r.source).replace(/^https?:\/\/(www\.)?/, '').split('/')[0])}</a></p>` : ''}` });
    });
    if (!E.length) P.push({ pk: 'empty', html: `<h2>No recipes yet</h2><p class="small">Add recipes to this book in Home Hub (📚 Books on any recipe), or set it to fill itself.</p>` });
    P.push({ pk: 'end', cls: 'endp', html: `<div class="end">${esc(emo)}<br>The End</div>` });
    let toc = '', ls = null;
    E.forEach(e => { if (e.section !== ls) { if (e.section) toc += `<div class="ts">${esc(e.section)}</div>`; ls = e.section; } toc += `<a data-go="${start[e.r.id]}"><span>${esc(e.r.name)}</span><span>${start[e.r.id] + 1}</span></a>`; });
    P[tocAt].html = `<h2>Contents</h2><div class="toc">${toc || '<p class="small">Nothing here yet.</p>'}</div>`;
    return P;
  }
  function paperClass(pk) { const look = (DECO[pk] && DECO[pk].look) || {}; return 'p-' + (look.paper || THEME.paper || 'cream'); }
  function renderBook(startAt) {
    applyTheme(THEME);
    PAGES = buildPages();
    const owner = !!KEY && D.owner;
    root = document.createElement('div'); root.id = 'bkRoot'; if (editing) root.classList.add('editing');
    root.innerHTML = `<div class="bkBar">${owner ? '<button type="button" data-home="1">‹ Shelf</button>' : ''}<b>${esc(BOOK.emoji || '📖')} ${esc(BOOK.name)}</b><span class="cnt"></span>
      ${owner ? `<button type="button" data-edit="1" class="${editing ? 'on' : ''}">${editing ? '✓ Done' : '✏️ Decorate'}</button><button type="button" data-share="1">🔗</button>` : ''}<button type="button" data-print="1">🖨️</button></div>
      <div class="bkWrap"><div class="bkPages">${PAGES.map((p, i) => `<section class="bkPage" data-i="${i}"><div class="paper ${p.cls || ''} ${paperClass(p.pk)}" data-pk="${esc(p.pk)}" style="${pageTint(p.pk)}">${p.html}<span class="pn">${i + 1}</span><div class="deco"></div></div></section>`).join('')}</div>
      <button type="button" class="bkNav bkPrev" aria-label="Previous page">‹</button><button type="button" class="bkNav bkNext" aria-label="Next page">›</button></div>
      <div class="saved">Saved ✓</div>`;
    document.body.innerHTML = ''; document.body.appendChild(root);
    root.querySelectorAll('.paper').forEach(p => drawDeco(p));
    sizeAll();
    const P = $('.bkPages', root), cnt = $('.cnt', root);
    const upd = () => { cur = Math.round(P.scrollLeft / Math.max(1, P.clientWidth)); cnt.textContent = (cur + 1) + ' / ' + PAGES.length; };
    P.addEventListener('scroll', () => requestAnimationFrame(upd));
    if (startAt) P.scrollLeft = Math.min(PAGES.length - 1, startAt) * P.clientWidth;
    upd();
    root.addEventListener('click', onClick);
    if (editing) showTools();
  }
  function pageTint(pk) { const look = (DECO[pk] && DECO[pk].look) || {}; return look.tint ? `background-color:${esc(look.tint)}` : ''; }
  function sizeAll() { document.querySelectorAll('.paper').forEach(p => p.style.setProperty('--pw', p.clientWidth + 'px')); }
  window.addEventListener('resize', () => requestAnimationFrame(sizeAll));
  if (window.matchMedia) { const mq = matchMedia('print'); const f = () => setTimeout(sizeAll, 0); mq.addEventListener ? mq.addEventListener('change', f) : mq.addListener(f); }
  window.addEventListener('beforeprint', sizeAll); window.addEventListener('afterprint', sizeAll);
  function go(n) { const P = $('.bkPages', root); P.scrollTo({ left: Math.max(0, Math.min(PAGES.length - 1, n)) * P.clientWidth, behavior: editing ? 'auto' : 'smooth' }); deselect(); }

  /* ---------- decorations ---------- */
  function itemHtml(it) {
    const v = esc(it.v), st = `--x:${+it.x || 0};--y:${+it.y || 0};--w:${+it.w || 20};--r:${+it.r || 0};${it.c ? `--c:${esc(it.c)};` : ''}${it.f && it.t === 'x' ? `--f:'${esc(it.f)}';` : ''}`;
    if (it.t === 's') return `<div class="dk s" style="${st}">${v}</div>`;
    if (it.t === 't') return `<div class="dk t tp-${esc(it.p || 'plain')}" style="${st}"></div>`;
    if (it.t === 'p') return `<div class="dk p" style="${st}"><div class="fr f-${esc(it.f || 'polaroid')}" style="position:relative"><img src="${esc(pic(it.v))}" alt="" referrerpolicy="no-referrer">${it.f === 'polaroid' || !it.f ? `<div class="cap">${esc(it.cap || '')}</div>` : ''}</div></div>`;
    if (it.t === 'n') return `<div class="dk n" style="${st}">${v}</div>`;
    if (it.t === 'x') return `<div class="dk x" style="${st}">${v}</div>`;
    return '';
  }
  function drawDeco(paper) {
    const pk = paper.dataset.pk, d = DECO[pk], layer = $('.deco', paper);
    layer.innerHTML = d && d.items ? d.items.map((it, i) => itemHtml(it).replace('<div class="dk', `<div data-n="${i}" class="dk`)).join('') : '';
    if (sel && sel.pk === pk) markSel();
  }
  const curPaper = () => root.querySelectorAll('.paper')[cur];

  /* ---------- editing ---------- */
  let saveT = {};
  function save(pk) {
    clearTimeout(saveT[pk]);
    saveT[pk] = setTimeout(async () => {
      const d = DECO[pk]; const data = d && ((d.items && d.items.length) || (d.look && Object.keys(d.look).length) || pk === 'book') ? JSON.stringify(d) : '';
      try { await api('bookDecoSave', { bookId: BOOK.id, page: pk, data }); const s = $('.saved', root); if (s) { s.textContent = 'Saved ✓'; s.classList.add('show'); setTimeout(() => s.classList.remove('show'), 1200); } }
      catch (e) { const s = $('.saved', root); if (s) { s.textContent = 'Didn’t save: ' + e.message; s.classList.add('show'); } }
    }, 700);
  }
  function addItem(it) {
    const p = curPaper(), pk = p.dataset.pk, pw = p.clientWidth, page = p.parentElement;
    it.x = it.x != null ? it.x : 50 - (it.w || 20) / 2 + (Math.random() * 10 - 5);
    it.y = it.y != null ? it.y : Math.max(4, (page.scrollTop + 120) / pw * 100 + (Math.random() * 10 - 5));
    it.r = it.r != null ? it.r : Math.round(Math.random() * 10 - 5);
    pageData(pk).items.push(it); drawDeco(p); select(pk, pageData(pk).items.length - 1); save(pk); closePanel();
  }
  function select(pk, n) { sel = { pk, n }; markSel(); }
  function deselect() { sel = null; root && root.querySelectorAll('.dk.sel').forEach(e => { e.classList.remove('sel'); e.querySelectorAll('.hd').forEach(h => h.remove()); }); }
  function markSel() {
    root.querySelectorAll('.dk.sel').forEach(e => { e.classList.remove('sel'); e.querySelectorAll('.hd').forEach(h => h.remove()); });
    if (!sel) return;
    const el = root.querySelector(`.paper[data-pk="${CSS.escape(sel.pk)}"] .dk[data-n="${sel.n}"]`); if (!el) return;
    el.classList.add('sel');
    const it = DECO[sel.pk].items[sel.n];
    el.insertAdjacentHTML('beforeend', `<button type="button" class="hd dl" data-h="del" aria-label="Remove">✕</button><button type="button" class="hd rs" data-h="rs" aria-label="Resize">⤡</button><button type="button" class="hd ro" data-h="ro" aria-label="Rotate">↻</button><button type="button" class="hd up" data-h="up" aria-label="Bring to front">⬆</button>${['n', 'x', 'p'].includes(it.t) ? '<button type="button" class="hd ed" data-h="ed" aria-label="Edit">✎</button>' : ''}`);
  }
  /* drag / resize / rotate with pointer events */
  let drag = null;
  document.addEventListener('pointerdown', e => {
    if (!editing || !root) return;
    const h = e.target.closest('.hd'), dk = e.target.closest('.dk');
    if (h) {
      e.preventDefault(); const it = DECO[sel.pk].items[sel.n], el = h.parentElement, paper = el.closest('.paper');
      if (h.dataset.h === 'del') { DECO[sel.pk].items.splice(sel.n, 1); const pk = sel.pk; sel = null; drawDeco(paper); save(pk); return; }
      if (h.dataset.h === 'up') { const arr = DECO[sel.pk].items; arr.push(arr.splice(sel.n, 1)[0]); sel.n = arr.length - 1; drawDeco(paper); save(sel.pk); return; }
      if (h.dataset.h === 'ed') { editItem(sel.pk, sel.n); return; }
      const box = el.getBoundingClientRect();
      drag = { mode: h.dataset.h, it, el, paper, sx: e.clientX, sy: e.clientY, w0: it.w, cx: box.left + box.width / 2, cy: box.top + box.height / 2, pw: paper.clientWidth };
      return;
    }
    if (dk) {
      e.preventDefault(); const paper = dk.closest('.paper'), pk = paper.dataset.pk, n = +dk.dataset.n;
      select(pk, n); const it = DECO[pk].items[n];
      drag = { mode: 'mv', it, el: root.querySelector(`.paper[data-pk="${CSS.escape(pk)}"] .dk[data-n="${n}"]`), paper, sx: e.clientX, sy: e.clientY, x0: it.x, y0: it.y, pw: paper.clientWidth };
      return;
    }
    if (e.target.closest('.paper') && !e.target.closest('a,button')) deselect();
  }, { passive: false });
  document.addEventListener('pointermove', e => {
    if (!drag) return; e.preventDefault();
    const d = drag, it = d.it;
    if (d.mode === 'mv') { it.x = +(d.x0 + (e.clientX - d.sx) / d.pw * 100).toFixed(2); it.y = +(d.y0 + (e.clientY - d.sy) / d.pw * 100).toFixed(2); }
    if (d.mode === 'rs') { it.w = Math.max(4, Math.min(120, +(d.w0 + (e.clientX - d.sx + e.clientY - d.sy) / 2 / d.pw * 100 * 1.4).toFixed(2))); }
    if (d.mode === 'ro') { it.r = Math.round(Math.atan2(e.clientY - d.cy, e.clientX - d.cx) * 180 / Math.PI + 90); }
    d.el.style.setProperty('--x', it.x); d.el.style.setProperty('--y', it.y); d.el.style.setProperty('--w', it.w); d.el.style.setProperty('--r', it.r);
  }, { passive: false });
  document.addEventListener('pointerup', () => { if (drag) { save(drag.paper.dataset.pk); drag = null; } });

  /* ---------- toolbar + panels ---------- */
  function showTools() {
    const t = document.createElement('div'); t.className = 'tools';
    t.innerHTML = [['sticker', '😀', 'Sticker'], ['tape', '🎀', 'Tape'], ['photo', '📷', 'Photo'], ['note', '📝', 'Note'], ['text', '🔤', 'Words'], ['page', '📄', 'Page'], ['theme', '🎨', 'Theme']]
      .map(([k, e, l]) => `<button type="button" data-tool="${k}"><span>${e}</span>${l}</button>`).join('');
    root.appendChild(t);
    t.addEventListener('click', e => { const b = e.target.closest('[data-tool]'); if (b) openTool(b.dataset.tool); });
  }
  function closePanel() { const p = $('.panel'); if (p) p.remove(); }
  function panel(title, html, wire) {
    closePanel();
    const p = document.createElement('div'); p.className = 'panel';
    p.innerHTML = `<h3>${title}<button type="button" class="x" data-x="1" aria-label="Close">✕</button></h3>${html}`;
    document.body.appendChild(p);
    p.addEventListener('click', e => { if (e.target.closest('[data-x]')) closePanel(); });
    if (wire) wire(p);
    return p;
  }
  const swatches = (cols, on, attr) => `<div class="opts">${cols.map(c => `<button type="button" class="sw${c === on ? ' on' : ''}" style="background:${c}" ${attr}="${c}" aria-label="${c}"></button>`).join('')}</div>`;
  function openTool(k) {
    deselect();
    if (k === 'sticker') return panel('😀 Stickers', Object.keys(STICKERS).map(g => `<h4>${g}</h4><div class="grid">${STICKERS[g].map(s => `<button type="button" data-s="${s}">${s}</button>`).join('')}</div>`).join('') +
      `<h4>Any emoji</h4><div class="row2"><input type="text" id="anyE" placeholder="Type or paste an emoji" style="flex:1"><button type="button" class="pri" id="anyB">Add</button></div>`,
      p => { p.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) addItem({ t: 's', v: b.dataset.s, w: 14 }); }); $('#anyB', p).onclick = () => { const v = $('#anyE', p).value.trim(); if (v) addItem({ t: 's', v: v.slice(0, 8), w: 14 }); }; });
    if (k === 'tape') { let pat = 'stripes', col = COLORS[0];
      return panel('🎀 Washi tape', `<h4>Pattern</h4><div class="opts">${TAPE.map(([v, l]) => `<button type="button" class="opt${v === pat ? ' on' : ''}" data-p="${v}">${l}</button>`).join('')}</div><h4>Color</h4>${swatches(COLORS, col, 'data-c')}
        <div class="row2"><button type="button" class="pri" id="addT">Add tape</button></div>`, p => {
        p.addEventListener('click', e => { const a = e.target.closest('[data-p]'), c = e.target.closest('[data-c]');
          if (a) { pat = a.dataset.p; p.querySelectorAll('[data-p]').forEach(x => x.classList.toggle('on', x === a)); }
          if (c) { col = c.dataset.c; p.querySelectorAll('[data-c]').forEach(x => x.classList.toggle('on', x === c)); } });
        $('#addT', p).onclick = () => addItem({ t: 't', p: pat, c: col, w: 34 }); }); }
    if (k === 'photo') { let fr = 'polaroid';
      return panel('📷 Photo', `<h4>Frame</h4><div class="opts">${[['polaroid', 'Polaroid'], ['tape', 'Taped'], ['plain', 'Plain'], ['round', 'Circle']].map(([v, l]) => `<button type="button" class="opt${v === fr ? ' on' : ''}" data-f="${v}">${l}</button>`).join('')}</div>
        <h4>Caption (polaroid)</h4><input type="text" id="cap" placeholder="First time we made it – 2026">
        <h4>Pick a photo</h4><input type="file" id="file" accept="image/*"><h4>…or paste a photo link</h4><input type="url" id="url" placeholder="https://…">
        <div class="row2"><button type="button" class="pri" id="addP">Add photo</button><span id="pst" class="small"></span></div>`, p => {
        p.addEventListener('click', e => { const a = e.target.closest('[data-f]'); if (a) { fr = a.dataset.f; p.querySelectorAll('[data-f]').forEach(x => x.classList.toggle('on', x === a)); } });
        $('#addP', p).onclick = async () => {
          let url = $('#url', p).value.trim(); const f = $('#file', p).files[0];
          try {
            if (f) { $('#pst', p).textContent = 'Uploading…'; url = (await api('photo', { data: await shrink(f), mime: 'image/jpeg', name: 'Cookbook photo' })).url; }
            if (!url) { $('#pst', p).textContent = 'Pick a photo or paste a link'; return; }
            addItem({ t: 'p', v: url, f: fr, cap: $('#cap', p).value.trim(), w: 36 });
          } catch (e) { $('#pst', p).textContent = 'Couldn’t add it: ' + e.message; }
        }; }); }
    if (k === 'note') { let col = NOTE_COLORS[0];
      return panel('📝 Sticky note', `<textarea id="nt" placeholder="Grandma says: add extra butter!"></textarea><h4>Color</h4>${swatches(NOTE_COLORS, col, 'data-c')}<div class="row2"><button type="button" class="pri" id="addN">Add note</button></div>`, p => {
        p.addEventListener('click', e => { const c = e.target.closest('[data-c]'); if (c) { col = c.dataset.c; p.querySelectorAll('[data-c]').forEach(x => x.classList.toggle('on', x === c)); } });
        $('#addN', p).onclick = () => { const v = $('#nt', p).value.trim(); if (v) addItem({ t: 'n', v, c: col, w: 34 }); }; }); }
    if (k === 'text') { let col = '#2a2233', font = 'Caveat';
      return panel('🔤 Words', `<textarea id="tx" placeholder="Our favorite! ♡"></textarea><h4>Lettering</h4><div class="opts">${FONTS.map(([f, l]) => `<button type="button" class="opt${f === font ? ' on' : ''}" data-f="${f}" style="font-family:'${f}'">${l}</button>`).join('')}</div>
        <h4>Color</h4>${swatches(COLORS.concat(['#ffffff']), col, 'data-c')}<div class="row2"><button type="button" class="pri" id="addX">Add words</button></div>`, p => {
        p.addEventListener('click', e => { const c = e.target.closest('[data-c]'), f = e.target.closest('[data-f]');
          if (c) { col = c.dataset.c; p.querySelectorAll('[data-c]').forEach(x => x.classList.toggle('on', x === c)); }
          if (f) { font = f.dataset.f; p.querySelectorAll('[data-f]').forEach(x => x.classList.toggle('on', x === f)); } });
        $('#addX', p).onclick = () => { const v = $('#tx', p).value.trim(); if (v) addItem({ t: 'x', v, c: col, f: font, w: 50 }); }; }); }
    if (k === 'page') { const pk = curPaper().dataset.pk, look = pageData(pk).look;
      return panel('📄 This page', `<h4>Paper</h4><div class="opts">${PAPERS.map(([v, l]) => `<button type="button" class="opt${(look.paper || '') === v ? ' on' : ''}" data-paper="${v}">${l}</button>`).join('')}</div>
        <h4>Tint</h4>${swatches(['#fffdf7', '#fff3f6', '#f3fff6', '#f2f7ff', '#f7f2ff', '#fff8e6', '#f1e6d6'], look.tint, 'data-tint')}
        <div class="row2"><button type="button" class="ghost" id="resetP">Use the book’s look</button><button type="button" class="ghost" id="clearP">Clear stickers on this page</button></div>`, p => {
        p.addEventListener('click', e => {
          const a = e.target.closest('[data-paper]'), t = e.target.closest('[data-tint]');
          if (a) { look.paper = a.dataset.paper; delete look.tint; }
          if (t) look.tint = t.dataset.tint;
          if (a || t) { restyle(pk); save(pk); p.querySelectorAll('[data-paper]').forEach(x => x.classList.toggle('on', x.dataset.paper === look.paper)); p.querySelectorAll('[data-tint]').forEach(x => x.classList.toggle('on', x.dataset.tint === look.tint)); }
        });
        $('#resetP', p).onclick = () => { pageData(pk).look = {}; restyle(pk); save(pk); closePanel(); };
        $('#clearP', p).onclick = () => { if (confirm('Remove everything you added on this page?')) { pageData(pk).items = []; drawDeco(curPaper()); save(pk); closePanel(); } };
      }); }
    if (k === 'theme') { const th = pageData('book');
      const tcard = (k2, t) => `<button type="button" class="theme${(th.base || 'classic') === k2 ? ' on' : ''}" data-th="${k2}"><div class="tp p-${t.paper}" style="font-family:'${t.head}';color:${t.ink}">${t.e} Aa</div><b>${esc(t.name)}</b></button>`;
      return panel('🎨 Book theme', `<div class="opts">${Object.keys(THEMES).map(k2 => tcard(k2, THEMES[k2])).join('')}</div>
        <h4>Paper for every page</h4><div class="opts">${PAPERS.map(([v, l]) => `<button type="button" class="opt${THEME.paper === v ? ' on' : ''}" data-tpaper="${v}">${l}</button>`).join('')}</div>
        <h4>Titles</h4><select id="thH">${FONTS.map(([f, l]) => `<option value="${f}"${THEME.head === f ? ' selected' : ''}>${l}</option>`).join('')}</select>
        <h4>Text</h4><select id="thF">${FONTS.map(([f, l]) => `<option value="${f}"${THEME.font === f ? ' selected' : ''}>${l}</option>`).join('')}</select>
        <h4>Accent color</h4>${swatches(['#7a5cc2', '#8f73d1', '#e8457f', '#b3263a', '#b03a2e', '#e07a2f', '#c99a1e', '#56704f', '#3f8f6b', '#2f6fb3', '#2a2233'], THEME.accent, 'data-acc')}
        <h4>Background behind the book</h4>${swatches(['#2b2140', '#b7a2e8', '#3d4a3e', '#1f3d2b', '#5a4636', '#ffcf3f', '#a7d3b5', '#1d2421', '#f3d6e0', '#cfe3f7', '#ffffff'], THEME.bg, 'data-bg')}`, p => {
        const setT = patch => { Object.assign(th, patch); THEME = themeOf(th); save('book'); const at = cur; editing = true; renderBook(at); openTool('theme'); };
        p.addEventListener('click', e => {
          const a = e.target.closest('[data-th]'), pa = e.target.closest('[data-tpaper]'), ac = e.target.closest('[data-acc]'), bg = e.target.closest('[data-bg]');
          if (a) { Object.keys(th).forEach(k3 => delete th[k3]); setT({ base: a.dataset.th }); }
          if (pa) setT({ paper: pa.dataset.tpaper }); if (ac) setT({ accent: ac.dataset.acc }); if (bg) setT({ bg: bg.dataset.bg });
        });
        $('#thH', p).onchange = e => setT({ head: e.target.value }); $('#thF', p).onchange = e => setT({ font: e.target.value });
      }); }
  }
  function restyle(pk) {
    const paper = root.querySelector(`.paper[data-pk="${CSS.escape(pk)}"]`); if (!paper) return;
    paper.className = paper.className.replace(/\bp-\w+/g, '').trim() + ' ' + paperClass(pk);
    paper.style.backgroundColor = ((DECO[pk] || {}).look || {}).tint || '';
  }
  function editItem(pk, n) {
    const it = DECO[pk].items[n], paper = root.querySelector(`.paper[data-pk="${CSS.escape(pk)}"]`);
    const field = it.t === 'p' ? `<input type="text" id="ev" value="${esc(it.cap || '')}" placeholder="Caption">` : `<textarea id="ev">${esc(it.v)}</textarea>`;
    const cols = it.t === 'n' ? NOTE_COLORS : COLORS.concat(['#ffffff']);
    panel('✎ Edit', field + (it.t !== 'p' ? `<h4>Color</h4>${swatches(cols, it.c, 'data-c')}` : '') + `<div class="row2"><button type="button" class="pri" id="sv">Save</button></div>`, p => {
      p.addEventListener('click', e => { const c = e.target.closest('[data-c]'); if (c) { it.c = c.dataset.c; p.querySelectorAll('[data-c]').forEach(x => x.classList.toggle('on', x === c)); } });
      $('#sv', p).onclick = () => { const v = $('#ev', p).value; if (it.t === 'p') it.cap = v.trim(); else it.v = v; drawDeco(paper); save(pk); closePanel(); };
    });
  }
  async function shrink(file) {
    return new Promise((ok, no) => { const img = new Image(); img.onload = () => { const s = Math.min(1, 1400 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = img.width * s; c.height = img.height * s; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', .85)); }; img.onerror = no; img.src = URL.createObjectURL(file); });
  }

  /* ---------- clicks in the reader ---------- */
  async function onClick(e) {
    const t = e.target;
    if (t.closest('[data-print]')) { deselect(); return window.print(); }
    if (t.closest('.bkPrev')) return go(cur - 1);
    if (t.closest('.bkNext')) return go(cur + 1);
    if (t.closest('[data-home]')) { closePanel(); editing = false; history.pushState(null, '', location.pathname); return shelf(); }
    if (t.closest('[data-edit]')) { const at = cur; editing = !editing; deselect(); closePanel(); return renderBook(at); }
    if (t.closest('[data-share]')) return shareBook();
    const g = t.closest('[data-go]'); if (g && !editing) return go(+g.dataset.go);
  }
  async function shareBook() {
    let r; try { r = await api('bookShare', { id: BOOK.id }); } catch (e) { return alert('Couldn’t make a link: ' + e.message); }
    panel('🔗 Share ' + esc(BOOK.name), `<p class="small">Anyone with this link can read and print this book (with your decorations). They can’t change anything.</p><input type="url" readonly value="${esc(r.url)}" onclick="this.select()">
      <div class="row2"><button type="button" class="pri" id="cp">📋 Copy</button>${navigator.share ? '<button type="button" class="ghost" id="sh">📤 Send</button>' : ''}<button type="button" class="ghost" id="off">🚫 Turn link off</button></div>`, p => {
      $('#cp', p).onclick = async () => { try { await navigator.clipboard.writeText(r.url); $('#cp', p).textContent = 'Copied ✓'; } catch (e) {} };
      if ($('#sh', p)) $('#sh', p).onclick = () => navigator.share({ title: BOOK.name, url: r.url }).catch(() => {});
      $('#off', p).onclick = async () => { try { await api('bookShare', { id: BOOK.id, off: true }); closePanel(); } catch (e) { alert(e.message); } };
    });
  }

  /* ---------- open a book ---------- */
  function openData(data, startAt) {
    D = data; BOOK = data.book; DECO = {};
    Object.keys(data.deco || {}).forEach(k => DECO[k] = parse(data.deco[k], { items: [], look: {} }));
    THEME = themeOf(DECO.book);
    document.title = BOOK.name || 'Cookbook';
    renderBook(startAt);
  }
  async function openOwner(id) {
    msg('📖', 'Opening your cookbook…', '<span class="spin" style="display:block"></span>');
    try { openData(await api('bookData', { id }), +q.get('p') || 0); }
    catch (e) { if (!KEY) return start(); msg('😕', 'Couldn’t open that book', esc(e.message)); }
  }
  async function openShared(b, t) {
    const key = 'cb.' + b; let cached = null;
    try { cached = JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) {}
    if (cached && cached.t === t) openData(cached.d, +q.get('p') || 0); else msg('📖', 'Opening your cookbook…', '');
    try {
      const r = await fetch(API + '?book=' + encodeURIComponent(b) + '&t=' + encodeURIComponent(t) + '&format=json'), d = await r.json();
      if (!d || !d.ok) { try { localStorage.removeItem(key); } catch (e) {} return msg('🔒', 'This cookbook isn’t shared anymore', 'Ask for a new link.'); }
      const fresh = JSON.stringify(d);
      try { localStorage.setItem(key, JSON.stringify({ t, d })); } catch (e) {}
      if (!cached || JSON.stringify(cached.d) !== fresh) openData(d, cur);
    } catch (e) { if (!cached) msg('📶', 'Couldn’t reach Home Hub', 'Check your connection and try again.'); }
  }
  async function shelf() {
    document.documentElement.removeAttribute('style');
    msg('📚', 'Your cookbooks', '<span class="spin" style="display:block"></span>');
    let books;
    try { books = await api('bookList'); } catch (e) { return msg('🔑', 'Open this from Home Hub', 'In Home Hub go to Kitchen → 📚 Cookbooks → ✨ Scrapbook. That signs this device in so you can decorate.'); }
    books = books.filter(b => !b.hidden).sort((a, b) => (+a.order || 99) - (+b.order || 99));
    document.body.innerHTML = `<div class="shelfPage"><h1>📚 Your cookbooks</h1><p class="sub">Tap a book to read it, then ✏️ Decorate to scrapbook it. Only you can decorate on this device.</p>
      <div class="shelf">${books.map(b => { const th = themeOf(parse(b.theme, {}));
        return `<button type="button" class="sbook" data-b="${esc(b.id)}" style="background:${esc(b.color || '#ece4fb')};--head:'${esc(th.head)}'">${b.cover ? `<img src="${esc(pic(b.cover))}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}
        <span class="t">${esc(b.name)}</span>${b.cover ? '<span></span>' : `<span class="e">${esc(b.emoji || th.e)}</span>`}<span class="m">${b.count} recipe${b.count === 1 ? '' : 's'}${b.shared ? ' · 🔗' : ''}</span></button>`; }).join('')}</div>
      <p class="sub" style="margin-top:16px">New books, recipes and sections are made in Home Hub. 🔗 = shared link is on.</p></div>`;
    document.body.onclick = e => { const b = e.target.closest('[data-b]'); if (b) { document.body.onclick = null; history.pushState(null, '', '?b=' + encodeURIComponent(b.dataset.b)); openOwner(b.dataset.b); } };
  }
  window.addEventListener('popstate', () => start());
  function start() {
    const p = new URLSearchParams(location.search), b = p.get('b') || p.get('book'), t = p.get('t');
    if (!API) return msg('⚙️', 'Almost ready', 'This cookbook site isn’t connected to Home Hub yet (config.js).');
    if (KEY && b) return openOwner(b);
    if (b && t) return openShared(b, t);
    if (KEY) return shelf();
    msg('📚', 'Home Hub Cookbooks', 'Open a cookbook link someone shared with you from Home Hub.');
  }
  start();
})();
