/* Home Hub Cookbooks – reader + scrapbook editor (cap136/cookbook)
   Shared link:   ?b=BOOK_ID&t=SHARE_KEY        → read-only (with its decorations)
   Owner (you):   open from Home Hub (✨ Scrapbook) – the app key is kept on this device only.
   v5.0: the shelf shows each book's real cover – the cover page you designed (photos, stickers, words, effects, moved parts) as a
         small copy, instead of the plain color + emoji. Remembered on this device so it shows right away, then refreshed from Home Hub.
   v4.9: photos you add from your phone or computer save to this site's GitHub repository (photos/ folder), not Google Drive –
         like Visuals Studio. Connect GitHub once on each device (it reuses Teacher Dash's GitHub key when that one can write here).
   v4.8: the whole page scales as one – text, headings, photos, spacing and decorations all size from the page width, and every page has the
         same shape (it no longer stretches to the screen height), so stickers stay where you put them on a phone, a computer or in print.
   v4.7: curved and wavy text – Curve (smile ↔ rainbow arch) and Wave sliders in Effects, for words you add and one-line page text
         (titles, headings, recipe details, recipe count, label). Works with every other effect.
   v4.6: text effects on any text – tap any words on a page (titles, recipe details, ingredients, steps, notes, headings, welcome words,
         contents…) and pick an effect: shadow, lift, 3D pop, glow, neon, highlight, gradient, outline only. An outline (thin / medium / thick,
         any color) can go with any effect. Text color for page text too. "Use on every page" puts the same look on that kind of text in the whole book.
         All of it saves with the book's decorations in Home Hub (no new Apps Script needed).
   v4.5.1: tapping off words you're typing (instead of Enter) now finishes and saves them.
   v4.5: width and height adjust separately on everything – side dots on every item and built-in part, Width / Height sliders (with ‹ ›)
         in every edit box. Stickers, words and cut-outs stretch; notes keep their text size; photos change frame shape instead of squishing.
   v4.4: every slider in an edit box has ‹ › arrow buttons (one exact step per tap, hold to keep going) and shows its number.
   v4.3: pick several – drag a box on empty page (computer) or press-and-hold empty page then drag (phone); Shift/Ctrl/⌘-click adds or removes;
         drag any picked item to move them all; toolbar: Color for all, Line up, Copy, Delete; Ctrl/⌘+A picks everything on the page.
         Tapping empty page now deselects on lift, so scrolling the page no longer closes the edit box.
   v4.2: an open edit box follows what you tap – tap another item and the box switches to it (same Edit / Color / Font view, stays shrunk if shrunk); tap empty page closes it.
   v4.1: full color picker everywhere (your colors saved to the sheet, big palette, any color, color code), ~30 fonts, text style
         (bold, italic, underline, caps, align, spacing, effects), see-through / flip / shadow for everything, photo frame color,
         line-up-on-page buttons, Color + Font in the floating toolbar.
   v4: Canva-style editor – tap anything (even titles and the cover photo) to select it, drag to move, corner dots resize, the bottom handle turns,
       side dots stretch shapes/tape; pink guides snap to the page middle; a small toolbar floats over what you picked (Edit, Type, Crop, Copy,
       Forward, Back, Delete); Shapes; Text presets you type right on the page; Undo/Redo (also Ctrl/⌘+Z, Ctrl/⌘+Shift+Z); icon toolbar (no emojis).
   v3.7: ✂️ cut-out stickers – trace around part of a photo with your finger; it becomes a die-cut sticker with an outline (white or any color). Stored as a traced shape, so it can be re-traced or turned back into the photo.
   v3.6: edit boxes can be dragged anywhere (⠿ bar), shrunk (▁) or docked again (double-tap the bar); the page scrolls above a docked box.
   v3.5: tap off the photo (or close the panel, or leave the page) and the crop saves right away.
   v3.4: ✂️ Crop & zoom – the cover photo, recipe photos and photos you added: drag to move, pinch/slider to zoom, frame shape, fill or whole photo. Saved with the book's decorations in Home Hub; the original picture isn't changed.
   v3.3: tap a book, section or recipe title (or the book emoji) in Decorate → Rename saves to the Home Hub sheet.
   v3.2: built-in page parts (book emoji, title, recipe count, label, cover photo) – tap in Decorate to hide them or make them movable + editable.
   v3.1: every sticker, tape, photo, note and words can be adjusted (✎ or double-tap) and deleted (✕, 🗑️ or Delete key).
   v3: 🖼️ Image library (?lib=1 and ✏️ Decorate → 🖼️ Library) – Home Hub's 'Cookbook Images' tab + 📷 Cookbook Images folder.
                  The home page shows every book; ✏️ Decorate adds stickers, tape, photos, notes, text, page looks + themes. */
(function () {
  'use strict';
  const API = (window.COOKBOOK_CONFIG || {}).api;
  const $ = (s, el) => (el || document).querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /* v3.8: times read as hours once they reach an hour (135 → "2 hr 15 min") */
  const mins = m => { m = Math.round(+m || 0); if (m <= 0) return ''; const h = Math.floor(m / 60), r = m % 60; return h ? h + ' hr' + (r ? ' ' + r + ' min' : '') : r + ' min'; };
  const pic = u => { u = String(u || '').trim(); const m = /drive\.google\.com/.test(u) && u.match(/[-\w]{25,}/); return m ? 'https://drive.google.com/thumbnail?sz=w1200&id=' + m[0] : u; };
  const list = s => String(s || '').split(/\s*[,\n]\s*/).map(x => x.trim()).filter(Boolean);
  const parse = (s, d) => { try { return s ? JSON.parse(s) : d; } catch (e) { return d; } };

  /* ---------- ✂️ photo crop (v3.4): x/y = which part shows (0–100), z = zoom, fit 'cover' fills the frame / 'contain' shows the whole photo, ar = frame shape ---------- */
  const SHAPES = [['auto', 'As taken', 0], ['wide', 'Wide', 16 / 9], ['land', 'Landscape', 4 / 3], ['square', 'Square', 1], ['tall', 'Tall', 3 / 4]];
  const shapeOf = k => SHAPES.find(s => s[0] === k) || SHAPES[0];
  const cnum = (v, d, lo, hi) => (v === '' || v == null || !isFinite(+v)) ? d : Math.max(lo, Math.min(hi, +v));
  const arOf = (c, defShape) => (c && c.ar === 'custom' && +c.arv) ? +c.arv : shapeOf((c || {}).ar || defShape)[2];
  function cropVars(c, defShape) { c = c || {}; const ar = arOf(c, defShape);
    return `--cx:${cnum(c.x, 50, 0, 100)}%;--cy:${cnum(c.y, 50, 0, 100)}%;--z:${cnum(c.z, 1, 1, 5)};--fit:${c.fit === 'contain' ? 'contain' : 'cover'};${ar ? `--ar:${+ar.toFixed(4)};` : ''}`; }
  const cropCls = (c, defShape) => 'cropbox' + (arOf(c, defShape) ? ' fixed' : '') + ((c || {}).fit === 'contain' ? ' fit' : '');
  const cropImg = (src, c, cls, attrs, defShape, keepBroken) => `<div class="${cropCls(c, defShape)} ${cls}" ${attrs || ''} style="${cropVars(c, defShape)}"><img src="${esc(pic(src))}" alt="" referrerpolicy="no-referrer"${keepBroken ? '' : ' onerror="this.parentNode.remove()"'}></div>`;

  /* ---------- icons (v4) ---------- */
  const IC = {
    shapes: '<rect x="3" y="13" width="8" height="8" rx="1"/><circle cx="17" cy="7" r="4"/><path d="M14 21l3.5-6 3.5 6z"/>',
    text: '<path d="M5 7V5h14v2M12 5v14M9 19h6"/>',
    photo: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 8"/>',
    library: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    sticker: '<path d="M14 3H7a4 4 0 0 0-4 4v10a4 4 0 0 0 4 4h6l8-8V7a4 4 0 0 0-4-4z"/><path d="M13 21v-4a4 4 0 0 1 4-4h4"/>',
    tape: '<path d="M3 8l2-2h14l2 2-1.5 2 1.5 2-1.5 2 1.5 2-2 2H5l-2-2 1.5-2L3 12l1.5-2z"/>',
    note: '<path d="M5 3h14v12l-6 6H5z"/><path d="M13 21v-6h6"/>',
    page: '<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6"/>',
    theme: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-1-1.5-1-2.5 1-1.5 2-1.5h2a4 4 0 0 0 4-4c0-4.4-4-8-9-8z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10" cy="7" r="1.2"/><circle cx="15" cy="7.5" r="1.2"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    type: '<path d="M4 7V5h16v2M12 5v14M9 19h6"/>',
    crop: '<path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M2 6h14a2 2 0 0 1 2 2v14"/>',
    dup: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
    fwd: '<rect x="9" y="9" width="12" height="12" rx="2" fill="currentColor" fill-opacity=".25"/><path d="M15 9V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h4"/>',
    back: '<rect x="3" y="3" width="12" height="12" rx="2" fill="currentColor" fill-opacity=".25"/><path d="M9 15v4a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-4"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M9 7V4h6v3M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13"/>',
    hide: '<path d="M3 3l18 18"/><path d="M10.6 6.1A9.6 9.6 0 0 1 12 6c5 0 9 6 9 6a16 16 0 0 1-3 3.5M6.6 6.6C4.2 8.3 3 12 3 12s4 6 9 6a8.6 8.6 0 0 0 4.3-1.2"/>',
    reset: '<path d="M3 12a9 9 0 1 0 2.6-6.4L3 8"/><path d="M3 3v5h5"/>',
    more: '<circle cx="5" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="19" cy="12" r="1.4" fill="currentColor"/>',
    fx: '<path d="M4 20l6-15 6 15"/><path d="M6.5 14h7"/><path d="M19 3v5M16.5 5.5h5"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
    print: '<path d="M6 9V3h12v6"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="7"/>',
    rotate: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>'
  };
  const icon = k => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[k] || ''}</svg>`;

  /* ---------- shapes (v4): it.t 'h', k = kind, c = fill, nf = no fill, sw = outline 0–3 (line thickness for lines), sc = outline color, op = see-through, h = height ÷ width ---------- */
  const starPts = (n, r2) => Array.from({ length: n * 2 }, (_, i) => { const a = Math.PI * i / n - Math.PI / 2, r = i % 2 ? r2 : 50; return (50 + r * Math.cos(a)).toFixed(1) + ',' + (52 + r * Math.sin(a)).toFixed(1); }).join(' ');
  const SHAPE_KINDS = {
    rect: { n: 'Square', h: 1, d: '<rect x="0" y="0" width="100" height="100"/>' },
    round: { n: 'Rounded square', h: 1, d: '<rect x="0" y="0" width="100" height="100" rx="16" ry="16"/>' },
    circle: { n: 'Circle', h: 1, d: '<ellipse cx="50" cy="50" rx="50" ry="50"/>' },
    triangle: { n: 'Triangle', h: .9, d: '<polygon points="50,0 100,100 0,100"/>' },
    diamond: { n: 'Diamond', h: 1, d: '<polygon points="50,0 100,50 50,100 0,50"/>' },
    hexagon: { n: 'Hexagon', h: .87, d: '<polygon points="25,0 75,0 100,50 75,100 25,100 0,50"/>' },
    star: { n: 'Star', h: 1, d: `<polygon points="${starPts(5, 21)}"/>` },
    burst: { n: 'Badge', h: 1, d: `<polygon points="${starPts(14, 41)}"/>` },
    heart: { n: 'Heart', h: .9, d: '<path d="M50 96C22 74 0 56 0 31 0 13 13 1 29 1c9 0 17 5 21 13C54 6 62 1 71 1c16 0 29 12 29 30 0 25-22 43-50 65z"/>' },
    blob: { n: 'Blob', h: .9, d: '<path d="M50 2C73 2 97 15 99 41s-17 55-45 57S3 84 1 56 27 2 50 2z"/>' },
    arch: { n: 'Arch', h: 1.25, d: '<path d="M0 100V50A50 50 0 0 1 100 50V100z"/>' },
    speech: { n: 'Speech bubble', h: .8, d: '<path d="M12 0h76a12 12 0 0 1 12 12v50a12 12 0 0 1-12 12H42L22 100l4-26H12A12 12 0 0 1 0 62V12A12 12 0 0 1 12 0z"/>' },
    banner: { n: 'Banner', h: .3, d: '<polygon points="0,0 100,0 93,50 100,100 0,100 7,50"/>' },
    arrow: { n: 'Arrow', h: .55, d: '<polygon points="0,30 62,30 62,0 100,50 62,100 62,70 0,70"/>' },
    line: { n: 'Line', h: .05, line: 1 },
    dashed: { n: 'Dashed line', h: .05, line: 1, dash: 1 }
  };
  const OUT_W = [0, 1.5, 3, 6], LINE_W = [1.5, 3, 6, 10];
  const SHAPE_COLORS = ['#c9b6f2', '#f7a8c3', '#ffd36e', '#9fd8b5', '#9cc8f2', '#ffb38a', '#f28b82', '#ffffff', '#e6e6e6', '#d4b483', '#7a5cc2', '#2a2233'];
  function shapeSvg(it) {
    const K = SHAPE_KINDS[it.k] || SHAPE_KINDS.rect, c = esc(it.c || '#c9b6f2'), op = 1;
    if (K.line) return `<svg viewBox="0 0 100 100" preserveAspectRatio="none" style="opacity:${op}"><line x1="0" y1="50" x2="100" y2="50" stroke="${c}" stroke-width="${LINE_W[it.sw != null ? +it.sw : 1] || 3}" stroke-linecap="round"${K.dash ? ' stroke-dasharray="6 6"' : ''} vector-effect="non-scaling-stroke"/></svg>`;
    const sw = OUT_W[+it.sw || 0] || 0;
    return `<svg viewBox="0 0 100 100" preserveAspectRatio="none" style="opacity:${op}"><g fill="${it.nf ? 'none' : c}" stroke="${sw ? esc(it.sc || '#2a2233') : 'none'}" stroke-width="${sw}" stroke-linejoin="round">${K.d.replace(/\/>/g, ' vector-effect="non-scaling-stroke"/>')}</g></svg>`;
  }
  function shapePreview(k) {
    const K = SHAPE_KINDS[k]; if (K.line) return `<svg viewBox="0 0 100 100"><line x1="8" y1="50" x2="92" y2="50" stroke="currentColor" stroke-width="8" stroke-linecap="round"${K.dash ? ' stroke-dasharray="14 12"' : ''}/></svg>`;
    const tf = K.h < 1 ? `translate(0 ${(100 - 100 * K.h) / 2}) scale(1 ${K.h})` : K.h > 1 ? `translate(${(100 - 100 / K.h) / 2} 0) scale(${1 / K.h} 1)` : '';
    return `<svg viewBox="0 0 100 100"><g fill="currentColor" transform="${tf}">${K.d}</g></svg>`;
  }
  const shelfCrop = c => c ? `object-position:${cnum(c.x, 50, 0, 100)}% ${cnum(c.y, 50, 0, 100)}%;transform:scale(${cnum(c.z, 1, 1, 5)});transform-origin:${cnum(c.x, 50, 0, 100)}% ${cnum(c.y, 50, 0, 100)}%` : '';

  /* ---------- key (owner) ---------- */
  const q = new URLSearchParams(location.search);
  const hash = new URLSearchParams(location.hash.slice(1));
  let KEY = '';
  try { if (hash.get('k')) { localStorage.setItem('cb.key', hash.get('k')); } KEY = localStorage.getItem('cb.key') || ''; } catch (e) { KEY = hash.get('k') || ''; }
  if (hash.get('k')) history.replaceState(null, '', location.pathname + location.search);

  async function api(action, payload, keepalive) {
    const r = await fetch(API, { method: 'POST', keepalive: !!keepalive, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ action, key: KEY }, payload || {})) });
    const j = await r.json();
    if (!j.ok) { if (/key/i.test(j.error || '')) { try { localStorage.removeItem('cb.key'); } catch (e) {} KEY = ''; } throw new Error(j.error || 'Something went wrong'); }
    return j.data;
  }
  const msg = (e, h, p) => { document.body.innerHTML = `<div class="msg"><div class="e">${e}</div><h1>${h}</h1><p>${p || ''}</p></div>`; };

  /* ---------- themes ---------- */
  const FONTS = [['Lora', 'Lora (book)'], ['Playfair Display', 'Playfair (fancy)'], ['Nunito', 'Nunito (clean)'], ['Fredoka', 'Fredoka (round)'], ['Kalam', 'Kalam (handwritten)'],
    ['Caveat', 'Caveat (script)'], ['Patrick Hand', 'Patrick Hand'], ['Caitlin Handwriting', 'Caitlin Handwriting'], ['Amatic SC', 'Amatic (farmhouse)'], ['Special Elite', 'Typewriter'], ['Baloo 2', 'Baloo (fun)'], ['Permanent Marker', 'Marker'],
    ['Pacifico', 'Pacifico'], ['Dancing Script', 'Dancing Script'], ['Satisfy', 'Satisfy'], ['Great Vibes', 'Great Vibes'], ['Lobster', 'Lobster'], ['Indie Flower', 'Indie Flower'],
    ['Shadows Into Light', 'Shadows Into Light'], ['Gloria Hallelujah', 'Gloria'], ['Montserrat', 'Montserrat'], ['Poppins', 'Poppins'], ['Quicksand', 'Quicksand'], ['Comfortaa', 'Comfortaa'],
    ['Josefin Sans', 'Josefin Sans'], ['Raleway', 'Raleway'], ['Merriweather', 'Merriweather'], ['DM Serif Display', 'DM Serif'], ['Abril Fatface', 'Abril Fatface'], ['Bebas Neue', 'Bebas Neue'],
    ['Oswald', 'Oswald'], ['Courier Prime', 'Courier']];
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
  let D = null, BOOK = null, PAGES = [], DECO = {}, THEME = null, editing = false, sel = null, root = null, cur = 0, CROP = null;
  const pageData = pk => (DECO[pk] = DECO[pk] || { items: [], look: {} });

  /* ---------- pages ---------- */
  const coverHtml = (b, emo, n) => `${b.cover ? cropImg(b.cover, (DECO.book || {}).coverCrop, 'cimg', 'data-part="cover"', 'auto') : `<div class="ce" data-part="emoji">${esc(emo)}</div>`}
      <h1 data-part="title">${esc(b.name || 'Cookbook')}</h1><div class="cs" data-part="count">${n} recipe${n === 1 ? '' : 's'}</div><div class="cb" data-part="label">${esc(emo)} Home Hub cookbook</div>`;
  function buildPages() {
    const b = BOOK, emo = b.emoji || THEME.e || '📖', E = resolve(D), P = [];
    P.push({ pk: 'cover', cls: 'cover', html: coverHtml(b, emo, E.length) });
    if (String(b.intro || '').trim()) P.push({ pk: 'welcome', html: `<h2 data-part="title"><span data-part="emoji">${esc(emo)}</span> Welcome</h2><div class="intro" data-part="intro">${esc(b.intro)}</div>` });
    const tocAt = P.length; P.push({ pk: 'toc', html: '' });
    const start = {}; let last = null;
    E.forEach(e => {
      if (e.section !== last) { if (e.section) P.push({ pk: 'sec:' + e.section, cls: 'section', html: `<div class="se" data-part="emoji">${esc(emo)}</div><h2 data-part="title">${esc(e.section)}</h2><div class="small" data-part="count">${E.filter(x => x.section === e.section).length} recipes</div>` }); last = e.section; }
      const r = e.r, steps = String(r.steps || '').split(/\n+/).map(s => s.replace(/^\s*(\d+[.)]|[-•*])\s*/, '').trim()).filter(Boolean);
      start[r.id] = P.length;
      P.push({ pk: 'r:' + r.id, html: `${pic(r.photo) ? cropImg(r.photo, ((DECO['r:' + r.id] || {}).look || {}).crop, 'hero', 'data-part="photo"', 'auto') : ''}
        <h2 data-part="title">${esc(r.name)}</h2><div class="meta" data-part="meta">${[r.cat, r.servings ? r.servings + ' servings' : '', r.prep ? 'prep ' + mins(r.prep) : '', r.cook ? 'cook ' + mins(r.cook) : '', r.rating ? '★'.repeat(Math.min(5, +r.rating)) : ''].filter(Boolean).map(esc).join(' · ')}</div>
        ${e.note ? `<div class="bnote" data-part="note">${esc(e.note)}</div>` : ''}
        ${e.ing.length ? `<h3 data-part="ingHead">Ingredients</h3><ul class="ing" data-part="ing">${e.ing.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
        ${steps.length ? `<h3 data-part="stepsHead">Steps</h3><ol class="steps" data-part="steps">${steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}
        ${r.notes ? `<h3 data-part="notesHead">Notes</h3><p class="intro" data-part="notes" style="font-size:calc(var(--u) * 16)">${esc(r.notes)}</p>` : ''}
        ${/^https?:\/\//.test(r.source || '') ? `<p class="small" data-part="source">Original recipe: <a href="${esc(r.source)}" target="_blank" rel="noopener">${esc(String(r.source).replace(/^https?:\/\/(www\.)?/, '').split('/')[0])}</a></p>` : ''}` });
    });
    if (!E.length) P.push({ pk: 'empty', html: `<h2>No recipes yet</h2><p class="small">Add recipes to this book in Home Hub (📚 Books on any recipe), or set it to fill itself.</p>` });
    P.push({ pk: 'end', cls: 'endp', html: `<div class="end"><span data-part="emoji">${esc(emo)}</span><br><span data-part="title">The End</span></div>` });
    let toc = '', ls = null;
    E.forEach(e => { if (e.section !== ls) { if (e.section) toc += `<div class="ts">${esc(e.section)}</div>`; ls = e.section; } toc += `<a data-go="${start[e.r.id]}"><span>${esc(e.r.name)}</span><span>${start[e.r.id] + 1}</span></a>`; });
    P[tocAt].html = `<h2 data-part="title">Contents</h2><div class="toc" data-part="toc">${toc || '<p class="small">Nothing here yet.</p>'}</div>`;
    return P;
  }
  /* built-in parts of a page (book emoji, title, recipe count, label, cover photo) can be hidden per page, or on every page via the book theme */
  const PART_NAMES = { emoji: 'book emoji', title: 'title', count: 'recipe count', label: '“Home Hub cookbook” label', cover: 'cover photo', photo: 'recipe photo',
    meta: 'recipe details', note: 'book note', ingHead: 'Ingredients heading', ing: 'ingredients', stepsHead: 'Steps heading', steps: 'steps',
    notesHead: 'Notes heading', notes: 'notes', source: 'recipe link', intro: 'welcome words', toc: 'contents list' };
  function hiddenParts(pk) { const own = ((DECO[pk] || {}).look || {}).hide || [], all = (pk !== 'book' && THEME.hideAll) || []; return [...new Set(own.concat(all))]; }
  /* v3.3: rename here → saved to the Home Hub sheet (Cookbooks / Cookbook Recipes / Recipes tabs). Needs Cookbooks.gs v1.4. */
  function renameKind(pk, part) {
    if (part === 'emoji') return 'emoji';
    if (part !== 'title') return '';
    if (pk === 'cover') return 'book';
    if (pk.startsWith('sec:')) return 'section';
    if (pk.startsWith('r:')) return 'recipe';
    return '';
  }
  function renameHtml(pk, part) {
    const k = renameKind(pk, part); if (!k) return '';
    const cur0 = k === 'emoji' ? (BOOK.emoji || '') : k === 'book' ? BOOK.name : k === 'section' ? pk.slice(4) : ((D.recipes.find(r => r.id === pk.slice(2)) || {}).name || '');
    const what = { emoji: 'book emoji', book: 'book name', section: 'section name', recipe: 'recipe name' }[k];
    return `<h4>Rename – saves to your Home Hub sheet</h4><div class="row2" style="margin-top:0"><input type="text" id="rnV" value="${esc(cur0)}" placeholder="${what}" style="flex:1"><button type="button" class="pri" id="rnS">💾 Save ${what}</button></div><div class="small" id="rnSt"></div><h4>Or</h4>`;
  }
  async function doRename(pk, part, val, st) {
    const k = renameKind(pk, part); val = String(val || '').trim();
    if (!val) { st.textContent = 'Type a name first'; return; }
    st.textContent = 'Saving to Home Hub…';
    try {
      if (k === 'recipe') { const r = D.recipes.find(x => x.id === pk.slice(2)); await api('recipeRename', { id: r.id, name: val }); r.name = val; }
      else if (k === 'section') { const from = pk.slice(4); await api('bookPatch', { id: BOOK.id, patch: { renameSection: { from, to: val } } });
        D.items.forEach(i => { if (i.bookId === BOOK.id && String(i.section).toLowerCase() === from.toLowerCase()) i.section = val; });
        BOOK.sections = list(BOOK.sections).map(x => x.toLowerCase() === from.toLowerCase() ? val : x).join(', ');
        if (DECO['sec:' + from] && !DECO['sec:' + val]) { DECO['sec:' + val] = DECO['sec:' + from]; save('sec:' + val); delete DECO['sec:' + from]; api('bookDecoSave', { bookId: BOOK.id, page: 'sec:' + from, data: '' }).catch(() => {}); } }
      else { const patch = k === 'emoji' ? { emoji: val.slice(0, 8) } : { name: val }; await api('bookPatch', { id: BOOK.id, patch }); Object.assign(BOOK, patch); document.title = BOOK.name; }
      closePanel(); const at = cur; renderBook(at);
    } catch (e) { st.textContent = /unknown|action/i.test(e.message) ? 'Home Hub needs the new Cookbooks.gs (v1.4) installed first.' : 'Didn’t save: ' + e.message; }
  }
  function partPanel(pk, part) {
    const paper = root.querySelector(`.paper[data-pk="${CSS.escape(pk)}"]`), look = pageData(pk).look, th = pageData('book'), isPic = part === 'cover' || part === 'photo';
    const own = (look.fx || {})[part], allFx = (th.fxAll || {})[part];
    panel('✏️ ' + (PART_NAMES[part] || part).replace(/^./, c => c.toUpperCase()), `<p class="small">This comes with the page. Drag it to move it, pull a corner dot to resize, the bottom handle to turn${renameKind(pk, part) ? ', or tap it again to retype it' : ''}.</p>
      <h4>Size</h4><input type="range" id="psR" min="20" max="400" step="1" value="${Math.round((+(partPosOr(pk, part).s) || 1) * 100)}">
      <h4>Width</h4><input type="range" id="pxR" min="10" max="400" step="1" value="${Math.round((+(partPosOr(pk, part).sx) || 1) * 100)}">
      <h4>Height</h4><input type="range" id="pyR" min="10" max="400" step="1" value="${Math.round((+(partPosOr(pk, part).sy) || 1) * 100)}">
      ${renameHtml(pk, part)}${isPic ? '<div class="row2" style="margin-top:0"><button type="button" class="pri" id="crop">✂️ Crop &amp; zoom</button></div>' : ''}
      ${isPic ? '' : fxHtml(fxOf(pk, part) || {}, false, true, canCurvePart(paper && paper.querySelector(`[data-part="${part}"]`), part)) + `<div class="row2"><button type="button" class="ghost" id="fxAll">Use this look on every page</button>${own || allFx ? '<button type="button" class="ghost" id="fx0">No effects</button>' : ''}</div>${allFx ? '<p class="small">This kind of text has a look for every page. Changing it here changes just this page.</p>' : ''}`}
      <div class="row2"><button type="button" class="ghost" id="rs0">Put it back where it was</button><button type="button" class="ghost" id="h1">🙈 Hide on this page</button>${!['title', 'count', 'cover', 'photo'].includes(part) ? `<button type="button" class="ghost" id="hA">🙈 Hide on every page</button>` : ''}</div>`, p => {
      if ($('#crop', p)) $('#crop', p).onclick = () => cropPanel(part === 'cover' ? coverTarget() : heroTarget(pk));
      if (!isPic) {
        const reAll = () => root.querySelectorAll('.paper').forEach(pp => applyParts(pp)), after = () => { if (sel) placeSel(); };
        p.addEventListener('click', e => {
          if (e.target.closest('#fxAll')) { histBreak(); const cur0 = fxOf(pk, part); th.fxAll = th.fxAll || {}; if (cur0 && Object.keys(cur0).length) th.fxAll[part] = JSON.parse(JSON.stringify(cur0)); else delete th.fxAll[part];
            Object.keys(DECO).forEach(k => { const f = ((DECO[k] || {}).look || {}).fx; if (k !== 'book' && f && f[part]) { delete f[part]; save(k); } });
            save('book'); reAll(); after(); toast('Same look on every page'); return partPanel(pk, part); }
          if (e.target.closest('#fx0')) { histBreak(); look.fx = look.fx || {}; if (allFx) look.fx[part] = {}; else delete look.fx[part]; applyParts(paper); after(); save(pk); return partPanel(pk, part); }
          if (!e.target.closest('[data-ef],[data-fol],[data-ftc0],[data-ec],[data-ec2],[data-foc],[data-ftc]')) return;
          look.fx = look.fx || {}; if (!look.fx[part]) look.fx[part] = JSON.parse(JSON.stringify(fxOf(pk, part) || {}));
          const r = fxClick(e, look.fx[part]); if (!r) return;
          if (!Object.keys(look.fx[part]).length && !allFx) delete look.fx[part];
          histBreak(); applyParts(paper); after(); save(pk);
          if (r === 'panel') { const b = $('.panel .pbody'), y = b ? b.scrollTop : 0; partPanel(pk, part); const b2 = $('.panel .pbody'); if (b2) b2.scrollTop = y; }
        });
        p.addEventListener('input', e => {
          if (!e.target.matches('[data-fcv],[data-fwv]')) return;
          look.fx = look.fx || {}; if (!look.fx[part]) look.fx[part] = JSON.parse(JSON.stringify(fxOf(pk, part) || {}));
          fxInput(e, look.fx[part]); if (!Object.keys(look.fx[part]).length && !allFx) delete look.fx[part];
          applyParts(paper); if (sel) placeSel(); save(pk);
        });
      }
      if ($('#rnS', p)) $('#rnS', p).onclick = () => doRename(pk, part, $('#rnV', p).value, $('#rnSt', p));
      if ($('#rnV', p)) { $('#rnV', p).onkeydown = e => { if (e.key === 'Enter') $('#rnS', p).click(); }; }
      [['#psR', 's'], ['#pxR', 'sx'], ['#pyR', 'sy']].forEach(([id, k]) => { const r = $(id, p); if (r) r.oninput = () => { partPos(pk, part)[k] = +r.value / 100; applyParts(paper); if (sel) placeSel(); save(pk); }; });
      $('#rs0', p).onclick = () => { if (look.pos) delete look.pos[part]; applyParts(paper); save(pk); closePanel(); if (sel) markSel(); };
      $('#h1', p).onclick = () => { look.hide = [...new Set((look.hide || []).concat(part))]; paper.dataset.hide = hiddenParts(pk).join(' '); save(pk); closePanel(); };
      if ($('#hA', p)) $('#hA', p).onclick = () => { th.hideAll = [...new Set((th.hideAll || []).concat(part))]; THEME = themeOf(th); save('book'); closePanel(); const at = cur; renderBook(at); };
    }, 'part');
  }
  const rgbHex = c => { const m = c.match(/\d+/g); return m ? '#' + m.slice(0, 3).map(n => (+n).toString(16).padStart(2, '0')).join('') : '#2a2233'; };
  function paperClass(pk) { const look = (DECO[pk] && DECO[pk].look) || {}; return 'p-' + (look.paper || THEME.paper || 'cream'); }
  function renderBook(startAt) {
    applyTheme(THEME);
    PAGES = buildPages();
    const owner = !!KEY && D.owner;
    root = document.createElement('div'); root.id = 'bkRoot'; if (editing) root.classList.add('editing');
    root.innerHTML = `<div class="bkBar">${owner ? '<button type="button" data-home="1">‹ Shelf</button>' : ''}<b>${esc(BOOK.emoji || '📖')} ${esc(BOOK.name)}</b><span class="cnt"></span>
      ${owner ? `${editing ? `<button type="button" class="ib" data-undo="1" title="Undo" aria-label="Undo">${icon('undo')}</button><button type="button" class="ib" data-redo="1" title="Redo" aria-label="Redo">${icon('redo')}</button>` : ''}<button type="button" data-edit="1" class="${editing ? 'on' : ''}">${editing ? 'Done' : icon('edit') + ' Edit'}</button><button type="button" class="ib" data-share="1" title="Share" aria-label="Share">${icon('share')}</button>` : ''}<button type="button" class="ib" data-print="1" title="Print" aria-label="Print">${icon('print')}</button></div>
      <div class="bkWrap"><div class="bkPages">${PAGES.map((p, i) => `<section class="bkPage" data-i="${i}"><div class="paper ${p.cls || ''} ${paperClass(p.pk)}" data-pk="${esc(p.pk)}" data-hide="${esc(hiddenParts(p.pk).join(' '))}" style="${pageTint(p.pk)}">${p.html}<span class="pn">${i + 1}</span><div class="deco"></div><i class="guide v"></i><i class="guide h"></i></div></section>`).join('')}</div>
      <button type="button" class="bkNav bkPrev" aria-label="Previous page">‹</button><button type="button" class="bkNav bkNext" aria-label="Next page">›</button></div>
      <div class="saved">Saved ✓</div>`;
    document.body.innerHTML = ''; document.body.appendChild(root);
    root.querySelectorAll('.paper').forEach(p => drawDeco(p));
    sizeAll(); requestAnimationFrame(rebendAll);
    const P = $('.bkPages', root), cnt = $('.cnt', root);
    const upd = () => { cur = Math.round(P.scrollLeft / Math.max(1, P.clientWidth)); cnt.textContent = (cur + 1) + ' / ' + PAGES.length; };
    P.addEventListener('scroll', () => requestAnimationFrame(upd));
    if (startAt) P.scrollLeft = Math.min(PAGES.length - 1, startAt) * P.clientWidth;
    upd();
    root.addEventListener('click', onClick);
    if (editing) { showTools(); undoBtns(); }
  }
  function pageTint(pk) { const look = (DECO[pk] && DECO[pk].look) || {}; return look.tint ? `background-color:${esc(look.tint)}` : ''; }
  function sizeAll() { document.querySelectorAll('.paper').forEach(p => p.style.setProperty('--pw', p.clientWidth + 'px')); }
  window.addEventListener('resize', () => requestAnimationFrame(sizeAll));
  if (window.matchMedia) { const mq = matchMedia('print'); const f = () => setTimeout(sizeAll, 0); mq.addEventListener ? mq.addEventListener('change', f) : mq.addListener(f); }
  window.addEventListener('beforeprint', sizeAll); window.addEventListener('afterprint', sizeAll);
  function go(n) { const P = $('.bkPages', root); P.scrollTo({ left: Math.max(0, Math.min(PAGES.length - 1, n)) * P.clientWidth, behavior: editing ? 'auto' : 'smooth' }); deselect(); }

  /* ---------- decorations ---------- */
  /* text look (v4.1): it.it italic, it.u underline, it.up caps, it.al align, it.ls letter spacing, it.lh line spacing, it.ef effect + it.ec effect color, it.tc note text color */
  function textLook(it) {
    const L = [];
    if (it.it) L.push('font-style:italic'); if (it.u) L.push('text-decoration:underline'); if (it.up) L.push('text-transform:uppercase');
    if (it.al) L.push('text-align:' + esc(it.al)); if (it.ls != null && +it.ls) L.push(`letter-spacing:${+it.ls / 100}em`); if (it.lh) L.push(`line-height:${+it.lh}`);
    return L.join(';') + (L.length ? ';' : '') + fxCss(it, true);
  }
  /* ---------- text effects (v4.6) – shared by words, notes and every bit of page text ----------
     o.ef effect, o.ec effect color, o.ec2 gradient end color, o.ol outline 0–3, o.oc outline color, o.tc text color.
     Page text keeps its effects in look.fx[part] (one page) or DECO.book.fxAll[part] (every page). */
  const FX = [['', 'None'], ['shadow', 'Shadow'], ['lift', 'Lift'], ['pop', '3D pop'], ['glow', 'Glow'], ['neon', 'Neon'], ['highlight', 'Highlight'], ['gradient', 'Gradient'], ['hollow', 'Outline only']];
  const FX_DEF = { shadow: '#ffffff', glow: '#ffffff', neon: '#ff66c4', pop: '#c9b6f2', highlight: '#fff27a', gradient: '#f7a8c3', hollow: '#2a2233' };
  const FX_COLS = ['#ffffff', '#2a2233', '#fff27a', '#ffd6e0', '#f7a8c3', '#c9b6f2', '#9cc8f2', '#9fd8b5', '#ff914d'];
  const OLW = [0, .03, .055, .09];
  function fxCss(o, inline) {
    if (!o) return '';
    let ef = o.ef || '', ol = +o.ol || 0, oc = o.oc;
    if (ef === 'outline') { ef = ''; ol = ol || 2; oc = oc || o.ec || '#ffffff'; }   /* v4.1 outline */
    const c = esc(o.ec || FX_DEF[ef] || '#ffffff'), c2 = esc(o.ec2 || '#c9b6f2'), L = [];
    if (o.tc) L.push('color:' + esc(o.tc));
    if (ef === 'shadow') L.push(`text-shadow:.06em .06em 0 ${c}`);
    if (ef === 'lift') L.push('text-shadow:0 .08em .18em rgba(0,0,0,.35)');
    if (ef === 'glow') L.push(`text-shadow:0 0 .15em ${c},0 0 .3em ${c}`);
    if (ef === 'neon') L.push(`color:#ffffff;text-shadow:0 0 .04em #fff,0 0 .12em ${c},0 0 .3em ${c},0 0 .55em ${c}`);
    if (ef === 'pop') L.push(`text-shadow:.025em .025em 0 ${c},.05em .05em 0 ${c},.075em .075em 0 ${c},.1em .1em 0 ${c}`);
    if (ef === 'highlight' && inline) L.push(`background:${c};padding:.05em .25em;border-radius:.15em;-webkit-box-decoration-break:clone;box-decoration-break:clone`);
    if (ef === 'gradient') L.push(`background-image:linear-gradient(90deg,${c},${c2});-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent`);
    if (ef === 'hollow') { L.push('-webkit-text-fill-color:transparent'); ol = ol || 2; oc = o.ec || FX_DEF.hollow; }
    if (ol) L.push(`-webkit-text-stroke:${OLW[Math.min(3, ol)]}em ${esc(oc || '#2a2233')};paint-order:stroke fill`);
    return L.join(';') + (L.length ? ';' : '');
  }
  function fxHtml(o, noBg, tcRow, canCurve) {
    const legacy = o.ef === 'outline', ef = legacy ? '' : (o.ef || ''), hollow = ef === 'hollow';
    let ol = legacy ? (+o.ol || 2) : (+o.ol || 0); if (hollow) ol = ol || 2;
    let h = tcRow ? `<h4 id="fxSec">Text color</h4>${swatches(['#2a2233', '#3a3226', '#7a5cc2', '#b3263a', '#2f6fb3', '#3f8f6b', '#ffffff'], o.tc || '', 'data-ftc')}<div class="row2" style="margin-top:6px"><button type="button" class="ghost" data-ftc0="1">Usual color</button></div>` : '';
    h += `<h4${tcRow ? '' : ' id="fxSec"'}>Effect</h4><div class="opts">${FX.filter(([v]) => !(noBg && (v === 'highlight' || v === 'gradient'))).map(([v, l]) => `<button type="button" class="opt${ef === v ? ' on' : ''}" data-ef="${v}">${l}</button>`).join('')}</div>`;
    if (ef && ef !== 'lift') h += `<h4>${ef === 'gradient' ? 'From color' : hollow ? 'Outline color' : 'Effect color'}</h4>${swatches(FX_COLS, o.ec || FX_DEF[ef], 'data-ec')}`;
    if (ef === 'gradient') h += `<h4>To color</h4>${swatches(FX_COLS, o.ec2 || '#c9b6f2', 'data-ec2')}`;
    h += `<h4>${hollow ? 'Outline thickness' : 'Outline (goes with any effect)'}</h4><div class="opts">${[[0, 'None'], [1, 'Thin'], [2, 'Medium'], [3, 'Thick']].filter(([v]) => !(hollow && !v)).map(([v, l]) => `<button type="button" class="opt${ol === v ? ' on' : ''}" data-fol="${v}">${l}</button>`).join('')}</div>`;
    if (ol && !hollow) h += `<h4>Outline color</h4>${swatches(FX_COLS, o.oc || (legacy ? o.ec || '#ffffff' : '#2a2233'), 'data-foc')}`;
    if (canCurve) h += `<h4>Curve</h4><input type="range" id="fxCv" data-fcv="1" min="-100" max="100" step="1" value="${+o.cv || 0}"><div class="small" style="display:flex;justify-content:space-between"><span>Smile</span><span>Straight</span><span>Rainbow</span></div>
      <h4>Wave</h4><input type="range" id="fxWv" data-fwv="1" min="0" max="100" step="1" value="${+o.wv || 0}">
      ${+o.cv || +o.wv ? '<div class="row2"><button type="button" class="ghost" data-fst="1">Make it straight again</button></div>' : ''}`;
    return h;
  }
  /* a tap in the effects part of an edit box → changes o; 'panel' = redraw the box too, 'draw' = just the page */
  function fxClick(e, o) {
    const t = e.target, pick = (a) => { const b = t.closest(`[${a}]`); const v = b && b.getAttribute(a); if (!v) return null; const c = b.closest('.cpk'); if (c) c.querySelectorAll('.sw').forEach(x => x.classList.toggle('on', x.getAttribute(a) === v)); return v; };
    if (o.ef === 'outline') { o.ol = +o.ol || 2; o.oc = o.oc || o.ec || '#ffffff'; delete o.ef; delete o.ec; }
    const ef = t.closest('[data-ef]'); if (ef) { if (ef.dataset.ef) o.ef = ef.dataset.ef; else delete o.ef; delete o.ec; delete o.ec2; return 'panel'; }
    const fo = t.closest('[data-fol]'); if (fo) { const v = +fo.dataset.fol; if (v) o.ol = v; else { delete o.ol; delete o.oc; } return 'panel'; }
    if (t.closest('[data-ftc0]')) { delete o.tc; return 'panel'; }
    if (t.closest('[data-fst]')) { delete o.cv; delete o.wv; return 'panel'; }
    let v;
    if ((v = pick('data-ec2'))) { o.ec2 = v; return 'draw'; }
    if ((v = pick('data-ec'))) { o.ec = v; return 'draw'; }
    if ((v = pick('data-foc'))) { o.oc = v; return 'draw'; }
    if ((v = pick('data-ftc'))) { o.tc = v; return 'draw'; }
    return null;
  }
  /* slider moves in the effects part of an edit box */
  function fxInput(e, o) {
    const t = e.target; if (!t.matches || !t.matches('[data-fcv],[data-fwv]')) return false;
    const k = t.matches('[data-fcv]') ? 'cv' : 'wv', v = +t.value; if (v) o[k] = v; else delete o[k]; return true;
  }
  /* ---------- curved + wavy text (v4.7) ----------
     the text is split into letters (each word kept together so lines still wrap between words), then every letter is moved and turned
     along a circle (Curve) and/or a wave (Wave). Positions are in em, so they grow and shrink with the page. */
  const CURVE_PARTS = ['title', 'count', 'label', 'meta', 'ingHead', 'stepsHead', 'notesHead'];
  const canCurvePart = (el, part) => CURVE_PARTS.includes(part) && !!el && !el.querySelector('[data-part]');
  const graphemes = s => { try { if (window.Intl && Intl.Segmenter) return [...new Intl.Segmenter().segment(s)].map(x => x.segment); } catch (e) {} return [...s]; };
  function unbend(el) {
    if (!el.dataset.bend) return;
    el.querySelectorAll('.bw').forEach(w => w.replaceWith(document.createTextNode(w.textContent)));
    el.normalize(); delete el.dataset.bend; delete el.dataset.bcfg;
    el.style.removeProperty('padding-top'); el.style.removeProperty('padding-bottom'); delete el.dataset.pt0; delete el.dataset.pb0;
    if (el.dataset.bgrad) { el.style.removeProperty('background-image'); delete el.dataset.bgrad; }
  }
  function bendText(el, o) {
    o = o || {}; const cv = +o.cv || 0, wv = +o.wv || 0;
    const key = JSON.stringify([cv, wv, o.ef || '', o.ec || '', o.ec2 || '']);
    if (el.dataset.bend === key && el.querySelector('.bl')) return;
    unbend(el); if (!cv && !wv) return;
    const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = []; while (tw.nextNode()) nodes.push(tw.currentNode);
    nodes.forEach(tn => {
      const f = document.createDocumentFragment();
      tn.data.split(/(\s+)/).forEach(seg => {
        if (!seg) return; if (/^\s+$/.test(seg)) { f.appendChild(document.createTextNode(seg)); return; }
        const w = document.createElement('span'); w.className = 'bw';
        graphemes(seg).forEach(ch => { const l = document.createElement('span'); l.className = 'bl'; l.textContent = ch; w.appendChild(l); });
        f.appendChild(w);
      });
      tn.replaceWith(f);
    });
    if (!el.dataset.pt0) { const cs = getComputedStyle(el); el.dataset.pt0 = cs.paddingTop; el.dataset.pb0 = cs.paddingBottom; }
    el.dataset.bend = key; el.dataset.bcfg = JSON.stringify({ cv, wv, g: o.ef === 'gradient' ? [o.ec || FX_DEF.gradient, o.ec2 || '#c9b6f2'] : 0 });
    layoutBend(el);
  }
  function layoutBend(el) {
    const cfg = parse(el.dataset.bcfg || '', null), L = [...el.querySelectorAll('.bl')]; if (!cfg || !L.length || !el.offsetParent) return;
    L.forEach(l => { l.style.transform = ''; });
    const fs = parseFloat(getComputedStyle(el).fontSize) || 16, er = el.getBoundingClientRect(), sc = er.width / Math.max(1, el.offsetWidth) || 1;
    /* letter spots inside the element, without its own turn/size (offset* ignore transforms) */
    const at = l => { let x = 0, y = 0, n = l; while (n && n !== el) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; } return n === el ? { x, y } : null; };
    const pos = L.map(l => at(l)), base = pos.every(Boolean) ? null : el.getBoundingClientRect();
    const P = L.map((l, i) => { if (pos[i]) return { l, x: pos[i].x, y: pos[i].y, w: l.offsetWidth };
      const r = l.getBoundingClientRect(); return { l, x: (r.left - base.left) / sc, y: Math.round((r.top - base.top) / sc), w: r.width / sc }; });
    const lines = {}; P.forEach(p => { const k = Math.round(p.y / (fs * .5)); (lines[k] = lines[k] || []).push(p); });
    if (cfg.g) el.style.setProperty('background-image', 'none'), el.dataset.bgrad = '1';
    let up = 0, dn = 0;
    Object.values(lines).forEach(row => {
      const x0 = Math.min(...row.map(p => p.x)), x1 = Math.max(...row.map(p => p.x + p.w)), cx = (x0 + x1) / 2, W = Math.max(1, x1 - x0) / fs;
      const th = Math.abs(cfg.cv) / 100 * Math.PI, R = th ? W / th : 0, sg = cfg.cv > 0 ? 1 : -1, ymax = R ? R * (1 - Math.cos(th / 2)) : 0;
      const A0 = cfg.wv / 100 * .32; up = Math.max(up, (cfg.cv > 0 ? ymax : 0) + A0); dn = Math.max(dn, (cfg.cv < 0 ? ymax : 0) + A0);
      row.forEach(p => {
        const x = (p.x + p.w / 2 - cx) / fs; let dx = 0, dy = 0, rot = 0;
        if (R) { const ph = x / R; dx = R * Math.sin(ph) - x; dy = sg * (R * (1 - Math.cos(ph)) - ymax); rot = sg * ph; }
        if (cfg.wv) { const A = cfg.wv / 100 * .32, k = 2 * Math.PI / 3.2; dy += A * Math.sin(k * x); rot += Math.atan(A * k * Math.cos(k * x)) * .7; }
        let s = `transform:translate(${dx.toFixed(3)}em,${dy.toFixed(3)}em) rotate(${rot.toFixed(4)}rad)`;
        if (cfg.g) s += `;background-image:linear-gradient(90deg,${esc(cfg.g[0])},${esc(cfg.g[1])});background-size:${W.toFixed(3)}em 100%;background-position:${(-(p.x - x0) / fs).toFixed(3)}em 0;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent`;
        p.l.setAttribute('style', s);
      });
    });
    /* room above / below so the bent letters stay inside the box you tap and drag */
    el.style.setProperty('padding-top', `calc(${el.dataset.pt0} + ${(up + .15).toFixed(3)}em)`);
    el.style.setProperty('padding-bottom', `calc(${el.dataset.pb0} + ${(dn + .15).toFixed(3)}em)`);
  }
  const rebendAll = () => { if (root) root.querySelectorAll('[data-bcfg]').forEach(layoutBend); };
  if (document.fonts && document.fonts.ready) { document.fonts.ready.then(() => rebendAll()); try { document.fonts.addEventListener('loadingdone', () => requestAnimationFrame(rebendAll)); } catch (e) {} }
  window.addEventListener('resize', () => requestAnimationFrame(rebendAll));
  const FX_PROPS = ['color', 'text-shadow', 'background-image', '-webkit-background-clip', 'background-clip', '-webkit-text-fill-color', '-webkit-text-stroke', 'paint-order'];
  const TEXT_PART = part => part !== 'cover' && part !== 'photo';
  function fxOf(pk, part) {
    const own = (((DECO[pk] || {}).look || {}).fx || {})[part]; if (own) return own;
    return pk !== 'book' ? ((DECO.book || {}).fxAll || {})[part] || null : null;
  }
  /* highlight on page text: each line gets a marker band (lists: every item) */
  function hlWrap(el, on) {
    (el.matches('ul,ol') ? [...el.children] : [el]).forEach(h => {
      const w = h.querySelector(':scope > .fxm');
      if (on && !w) { const s = document.createElement('span'); s.className = 'fxm'; while (h.firstChild) s.appendChild(h.firstChild); h.appendChild(s); }
      if (!on && w) { while (w.firstChild) h.insertBefore(w.firstChild, w); w.remove(); }
    });
  }
  function applyFx(el, o) {
    const css = fxCss(o, false), hl = o && o.ef === 'highlight' ? (o.ec || FX_DEF.highlight) : '', key = css + '|' + hl;
    if ((el.dataset.fx || '|') === key) return;
    FX_PROPS.forEach(p => el.style.removeProperty(p));
    css.split(';').forEach(d => { const i = d.indexOf(':'); if (i > 0) el.style.setProperty(d.slice(0, i).trim(), d.slice(i + 1).trim()); });
    if (hl) el.style.setProperty('--fxhl', hl); else el.style.removeProperty('--fxhl');
    el.classList.toggle('fxhl', !!hl); hlWrap(el, !!hl);
    if (key === '|') delete el.dataset.fx; else el.dataset.fx = key;
  }
  function itemHtml(it) {
    const v = esc(it.v), st = `--x:${+it.x || 0};--y:${+it.y || 0};--w:${+it.w || 20};--r:${+it.r || 0};${it.c ? `--c:${esc(it.c)};` : ''}${it.f && (it.t === 'x' || it.t === 'n') ? `--f:'${esc(it.f)}';` : ''}`
      + `${it.sx && +it.sx !== 1 ? `--sx:${+it.sx};` : ''}${it.sy && +it.sy !== 1 ? `--sy:${+it.sy};` : ''}${it.t === 'n' && it.fw ? `--fw:${+it.fw};` : ''}${it.t === 'n' && it.h ? `--h:${+it.h};box-sizing:border-box;` : ''}${it.op != null && +it.op < 1 ? `opacity:${+it.op};` : ''}${it.fl ? '--fl:-1;' : ''}${it.fc ? `--fc:${esc(it.fc)};` : ''}${it.sh === 1 ? 'filter:drop-shadow(0 3px 5px rgba(0,0,0,.25));' : it.sh === 2 ? 'filter:drop-shadow(0 8px 14px rgba(0,0,0,.45));' : ''}`
      + (it.t === 'x' || it.t === 'n' ? textLook(it) : '');
    const xc = it.sh === 0 ? ' nosh' : '';
    if (it.t === 's') return `<div class="dk s${xc}" style="${st}">${v}</div>`;
    if (it.t === 't') return `<div class="dk t${xc}" style="${st}--h:${it.h != null ? +it.h : .2};"><div class="tb tp-${esc(it.p || 'plain')}"></div></div>`;
    if (it.t === 'p') return `<div class="dk p${xc}" style="${st}"><div class="fr f-${esc(it.f || 'polaroid')}" style="position:relative">${cropImg(it.v, it.crop, '', '', 'square', true)}${it.f === 'polaroid' || !it.f ? `<div class="cap">${esc(it.cap || '')}</div>` : ''}</div></div>`;
    if (it.t === 'c') return `<div class="dk c${xc}" style="${st}">${cutHtml(it)}</div>`;
    if (it.t === 'h') return `<div class="dk h${(SHAPE_KINDS[it.k] || {}).line ? ' line' : ''}${xc}" style="${st}--h:${it.h != null ? +it.h : 1};">${shapeSvg(it)}</div>`;
    if (it.t === 'n') return `<div class="dk n${xc}${it.b ? ' bold' : ''}" style="${st}">${v}</div>`;
    if (it.t === 'x') return `<div class="dk x${it.nw ? ' nw' : ''}${it.b ? ' bold' : ''}${xc}" style="${st}">${v}</div>`;
    return '';
  }
  function drawDeco(paper) {
    const pk = paper.dataset.pk, d = DECO[pk], layer = $('.deco', paper);
    layer.innerHTML = d && d.items ? d.items.map((it, i) => itemHtml(it).replace('<div class="dk', `<div data-n="${i}" class="dk`)).join('') : '';
    if (d && d.items) d.items.forEach((it, i) => { if (it.t === 'x' && (+it.cv || +it.wv)) { const el = layer.querySelector(`.dk[data-n="${i}"]`); if (el) bendText(el, it); } });
    applyParts(paper);
    if (sel && sel.pk === pk) markSel(); else if (MS && MS.pk === pk) markMulti(); else if (!sel && !MS) hideCtx();
  }
  const curPaper = () => root.querySelectorAll('.paper')[cur];

  /* ---------- editing ---------- */
  let saveT = {};
  function save(pk) { remember(pk); clearTimeout(saveT[pk]); saveT[pk] = setTimeout(() => saveNow(pk), 700); }
  async function saveNow(pk, leaving) {
    clearTimeout(saveT[pk]); delete saveT[pk];
    const d = DECO[pk]; const data = d && ((d.items && d.items.length) || (d.look && Object.keys(d.look).length) || pk === 'book') ? JSON.stringify(d) : '';
    try { await api('bookDecoSave', { bookId: BOOK.id, page: pk, data }, leaving); const s = root && $('.saved', root); if (s) { s.textContent = 'Saved ✓'; s.classList.add('show'); setTimeout(() => s.classList.remove('show'), 1200); } }
    catch (e) { const s = root && $('.saved', root); if (s) { s.textContent = 'Didn’t save: ' + e.message; s.classList.add('show'); } }
  }
  /* save anything still waiting – right away (closing the crop editor, leaving the page or app) */
  const flushSaves = leaving => Object.keys(saveT).forEach(pk => saveNow(pk, leaving));
  window.addEventListener('pagehide', () => flushSaves(true));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushSaves(true); });
  function addItem(it) { histBreak();
    const p = curPaper(), pk = p.dataset.pk, pw = p.clientWidth, page = p.parentElement;
    it.x = it.x != null ? it.x : 50 - (it.w || 20) / 2 + (Math.random() * 10 - 5);
    it.y = it.y != null ? it.y : Math.max(4, (page.scrollTop + 120) / pw * 100 + (Math.random() * 10 - 5));
    it.r = it.r != null ? it.r : Math.round(Math.random() * 10 - 5);
    pageData(pk).items.push(it); drawDeco(p); select(pk, pageData(pk).items.length - 1); save(pk); closePanel();
  }
  /* ---------- Canva-style editing (v4) ----------
     sel = { pk, n } for something you added, or { pk, part } for a built-in part (title, book emoji, cover/recipe photo …).
     Built-in parts move with look.pos[part] = { x, y (% of page width), s (size), r (turn) } so they stay linked to Home Hub. */
  const partPosOr = (pk, part) => ((pageData(pk).look.pos || {})[part]) || {};
  const partPos = (pk, part) => { const L = pageData(pk).look; L.pos = L.pos || {}; return (L.pos[part] = L.pos[part] || { x: 0, y: 0, s: 1, r: 0 }); };
  const movedPos = p => p && (+p.x || +p.y || +p.r || (p.s != null && +p.s !== 1) || (p.sx != null && +p.sx !== 1) || (p.sy != null && +p.sy !== 1));
  function applyParts(paper) {
    const pk = paper.dataset.pk, pos = ((DECO[pk] || {}).look || {}).pos || {};
    paper.querySelectorAll('[data-part]').forEach(el => {
      const p = pos[el.dataset.part];
      if (movedPos(p)) { el.dataset.moved = '1'; el.style.setProperty('--tx', +p.x || 0); el.style.setProperty('--ty', +p.y || 0); el.style.setProperty('--ts', p.s != null ? +p.s : 1); el.style.setProperty('--tr', +p.r || 0); el.style.setProperty('--tsx', +p.sx || 1); el.style.setProperty('--tsy', +p.sy || 1); }
      else if (el.dataset.moved) { delete el.dataset.moved; ['--tx', '--ty', '--ts', '--tr', '--tsx', '--tsy'].forEach(v => el.style.removeProperty(v)); }
      if (TEXT_PART(el.dataset.part)) { const fo = fxOf(pk, el.dataset.part); applyFx(el, fo); if (canCurvePart(el, el.dataset.part)) bendText(el, fo); }
    });
  }
  function selTarget() {
    if (!sel || !root) return null; const paper = root.querySelector(`.paper[data-pk="${CSS.escape(sel.pk)}"]`); if (!paper) return null;
    const el = sel.part ? paper.querySelector(`[data-part="${sel.part}"]`) : paper.querySelector(`.dk[data-n="${sel.n}"]`);
    return el && el.offsetParent ? { paper, el } : null;
  }
  const selItem = () => sel && !sel.part && DECO[sel.pk] ? DECO[sel.pk].items[sel.n] : null;
  /* the box being edited, in page pixels before turning */
  function boxOf(t) {
    const el = t.el;
    if (!sel.part) { const it = selItem() || {}, sx = +it.sx || 1, sy = +it.sy || 1, w = el.offsetWidth, h = el.offsetHeight;
      return { l: el.offsetLeft + w * (1 - sx) / 2, tp: el.offsetTop + h * (1 - sy) / 2, w: w * sx, h: h * sy, r: +it.r || 0 }; }
    let l = 0, tp = 0, e = el; while (e && e !== t.paper) { l += e.offsetLeft; tp += e.offsetTop; e = e.offsetParent; }
    const p = (pageData(sel.pk).look.pos || {})[sel.part] || {}, s = p.s != null ? +p.s : 1, kx = s * (+p.sx || 1), ky = s * (+p.sy || 1), pw = t.paper.clientWidth, w = el.offsetWidth, h = el.offsetHeight;
    return { l: l + (+p.x || 0) * pw / 100 + w * (1 - kx) / 2, tp: tp + (+p.y || 0) * pw / 100 + h * (1 - ky) / 2, w: w * kx, h: h * ky, r: +p.r || 0 };
  }
  function select(pk, n) { sel = { pk, n }; markSel(); }
  function deselect() { sel = null; if (MS) clearMulti(); if (!root) return; root.querySelectorAll('.selbox').forEach(b => b.remove()); root.querySelectorAll('.dk.sel').forEach(e => e.classList.remove('sel')); hideCtx(); }
  function markSel() {
    if (!root) return;
    root.querySelectorAll('.selbox').forEach(b => b.remove()); root.querySelectorAll('.dk.sel').forEach(e => e.classList.remove('sel'));
    const t = selTarget(); if (!t) { hideCtx(); return; }
    const it = selItem(), K = it && it.t === 'h' ? SHAPE_KINDS[it.k] || {} : {};
    if (it) t.el.classList.add('sel');
    const b = document.createElement('div'); b.className = 'selbox' + (K.line ? ' isline' : '');
    b.innerHTML = (K.line ? '' : ['nw', 'ne', 'sw', 'se'].map(c => `<i class="hd c ${c}" data-h="sc"></i>`).join(''))
      + '<i class="hd side e" data-h="sx" title="Width"></i>' + (K.line ? '' : '<i class="hd side s" data-h="sy" title="Height"></i>')
      + `<i class="hd ro" data-h="ro" title="Turn">${icon('rotate')}</i>`;
    $('.deco', t.paper).appendChild(b); placeSel(); showCtx();
  }
  function placeSel() {
    const t = selTarget(), b = root && $('.selbox', root); if (!t || !b) return;
    const x = boxOf(t); Object.assign(b.style, { left: x.l + 'px', top: x.tp + 'px', width: x.w + 'px', height: x.h + 'px', transform: `rotate(${x.r}deg)` });
    placeCtx();
  }
  /* floating toolbar over the picked thing */
  function hideCtx() { if (root) root.querySelectorAll('.ctx').forEach(c => c.remove()); }
  function showCtx() {
    hideCtx(); const t = selTarget(); if (!t || !editing) return;
    const B = [];
    if (sel.part) {
      if (renameKind(sel.pk, sel.part)) B.push(['text', sel.part === 'emoji' ? 'Change' : 'Rename', 'type']);
      if (sel.part === 'cover' || sel.part === 'photo') B.push(['crop', 'Crop', 'crop']); else B.push(['fx', 'Effects', 'fx']);
      if (movedPos((pageData(sel.pk).look.pos || {})[sel.part])) B.push(['reset', 'Put back', 'reset']);
      B.push(['hide', 'Hide', 'hide'], ['more', 'More', 'more']);
    } else {
      const it = selItem(); B.push(['edit', 'Edit', 'edit']);
      if (it.t !== 's' && it.t !== 'p') B.push(['color', 'Color', 'swatch:' + (it.c || '#c9b6f2')]);
      if (it.t === 'x' || it.t === 'n') B.push(['font', 'Font', 'type'], ['fx', 'Effects', 'fx'], ['text', 'Type', 'edit']);
      if (it.t === 'p') B.push(['crop', 'Crop', 'crop']);
      B.push(['dup', 'Copy', 'dup'], ['fwd', 'Forward', 'fwd'], ['back', 'Back', 'back'], ['del', 'Delete', 'trash']);
    }
    const c = document.createElement('div'); c.className = 'ctx';
    c.innerHTML = B.map(([a, l, i]) => `<button type="button" data-ca="${a}" title="${l}">${i.startsWith('swatch:') ? `<i class="ctxSw" style="background:${esc(i.slice(7))}"></i>` : icon(i)}<span>${l}</span></button>`).join('');
    root.appendChild(c); c.addEventListener('click', e => { const b = e.target.closest('[data-ca]'); if (b) ctxAction(b.dataset.ca); });
    placeCtx();
  }
  function placeCtx() {
    const c = root && $('.ctx', root), b = root && $('.selbox', root); if (!c || !b) return;
    const r = b.getBoundingClientRect(), w = c.offsetWidth, h = c.offsetHeight;
    let top = r.top - h - 16; if (top < 60) top = r.bottom + 48;
    top = Math.max(60, Math.min(innerHeight - h - 90, top));
    c.style.left = Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2)) + 'px'; c.style.top = top + 'px';
  }
  /* open edit box scrolled to the effects */
  function toFx() { const b = $('.panel .pbody'), s = b && $('#fxSec', b); if (s) b.scrollTop += s.getBoundingClientRect().top - b.getBoundingClientRect().top - 6; }
  function ctxAction(a) {
    const t = selTarget(); if (!t) return; const pk = sel.pk; histBreak();
    if (sel.part) {
      const part = sel.part, look = pageData(pk).look;
      if (a === 'text') return editText();
      if (a === 'crop') return cropPanel(part === 'cover' ? coverTarget() : heroTarget(pk));
      if (a === 'reset') { if (look.pos) delete look.pos[part]; applyParts(t.paper); markSel(); save(pk); return; }
      if (a === 'hide') { look.hide = [...new Set((look.hide || []).concat(part))]; t.paper.dataset.hide = hiddenParts(pk).join(' '); deselect(); save(pk); return; }
      if (a === 'more') return partPanel(pk, part);
      if (a === 'fx') { partPanel(pk, part); return toFx(); }
      return;
    }
    const arr = DECO[pk].items, n = sel.n, it = arr[n];
    if (a === 'edit') return editItem(pk, n);
    if (a === 'fx') { editItem(pk, n); return toFx(); }
    if (a === 'color') return quickColor(pk, n);
    if (a === 'font') return quickFont(pk, n);
    if (a === 'text') return editText();
    if (a === 'crop') return cropPanel(decoTarget(pk, n));
    if (a === 'dup') { const cp = JSON.parse(JSON.stringify(it)); cp.x = (+cp.x || 0) + 3; cp.y = (+cp.y || 0) + 3; arr.push(cp); sel.n = arr.length - 1; }
    if (a === 'fwd') { if (n >= arr.length - 1) return toast('Already in front'); [arr[n], arr[n + 1]] = [arr[n + 1], arr[n]]; sel.n = n + 1; }
    if (a === 'back') { if (n <= 0) return toast('Already at the back'); [arr[n], arr[n - 1]] = [arr[n - 1], arr[n]]; sel.n = n - 1; }
    if (a === 'del') { arr.splice(n, 1); sel = null; closePanel(); }
    drawDeco(t.paper); save(pk);
  }

  /* ---------- pick several (v4.3) ----------
     MS = { pk, list: [{ n } | { part }] } – things picked together on one page */
  let MS = null, gdrag = null, marq = null;
  const sameRef = (a, b) => a.n === b.n && a.part === b.part;
  const inMulti = ns => MS && MS.list.some(r => sameRef(r, ns));
  const paperOf = pk => root.querySelector(`.paper[data-pk="${CSS.escape(pk)}"]`);
  function refEl(paper, r) { return r.part ? paper.querySelector(`[data-part="${r.part}"]`) : paper.querySelector(`.dk[data-n="${r.n}"]`); }
  /* what's under a point, looking through the group box */
  function refAt(x, y) {
    for (const el of document.elementsFromPoint(x, y)) {
      const dk = el.closest && el.closest('.dk'), pt = !dk && el.closest && el.closest('.paper [data-part]'); if (!dk && !pt) continue;
      const pk = (dk || pt).closest('.paper').dataset.pk; return dk ? { pk, n: +dk.dataset.n } : { pk, part: pt.dataset.part };
    }
    return null;
  }
  function clearMulti() { MS = null; if (root) { root.querySelectorAll('.msel').forEach(e => e.classList.remove('msel')); root.querySelectorAll('.selbox.group').forEach(b => b.remove()); } }
  function setMulti(pk, list) {
    sel = null; if (root) { root.querySelectorAll('.selbox').forEach(b => b.remove()); root.querySelectorAll('.dk.sel').forEach(e => e.classList.remove('sel')); }
    if (!list.length) { clearMulti(); hideCtx(); return; }
    if (list.length === 1) { clearMulti(); sel = Object.assign({ pk }, list[0]); markSel(); return; }
    if (EDITING) closePanel();
    MS = { pk, list }; markMulti();
  }
  function toggleMulti(ns) {
    let list = MS && MS.pk === ns.pk ? MS.list.slice() : sel && sel.pk === ns.pk ? [sel.part ? { part: sel.part } : { n: sel.n }] : [];
    const r = ns.part ? { part: ns.part } : { n: ns.n };
    list = list.some(x => sameRef(x, r)) ? list.filter(x => !sameRef(x, r)) : list.concat([r]);
    setMulti(ns.pk, list);
  }
  function groupBox(paper) {
    const pr = paper.getBoundingClientRect(); let L = 1e9, T = 1e9, R = -1e9, B = -1e9;
    MS.list.forEach(r => { const el = refEl(paper, r); if (!el || !el.offsetParent) return; const b = el.getBoundingClientRect(); L = Math.min(L, b.left); T = Math.min(T, b.top); R = Math.max(R, b.right); B = Math.max(B, b.bottom); });
    return L > R ? null : { l: L - pr.left, tp: T - pr.top, w: R - L, h: B - T };
  }
  function markMulti() {
    if (!root || !MS) return; const paper = paperOf(MS.pk); if (!paper) return;
    root.querySelectorAll('.msel').forEach(e => e.classList.remove('msel')); root.querySelectorAll('.selbox').forEach(b => b.remove());
    MS.list = MS.list.filter(r => refEl(paper, r)); if (MS.list.length < 2) return setMulti(MS.pk, MS.list);
    MS.list.forEach(r => refEl(paper, r).classList.add('msel'));
    const g = document.createElement('div'); g.className = 'selbox group'; $('.deco', paper).appendChild(g); placeGroup(); showCtxMulti();
  }
  function placeGroup() { if (!MS) return; const paper = paperOf(MS.pk), g = paper && $('.selbox.group', paper), b = paper && groupBox(paper); if (!g || !b) return;
    Object.assign(g.style, { left: b.l + 'px', top: b.tp + 'px', width: b.w + 'px', height: b.h + 'px', transform: 'none' }); placeCtx(); }
  function showCtxMulti() {
    hideCtx(); if (!MS || !editing) return; const items = MS.list.filter(r => !r.part).map(r => DECO[MS.pk].items[r.n]);
    const B = [['lineup', 'Line up', 'shapes'], ['dup', 'Copy', 'dup'], ['del', 'Delete', 'trash']];
    if (items.some(it => it && it.t !== 's' && it.t !== 'p')) B.unshift(['color', 'Color', 'swatch:linear-gradient(135deg,#ff66c4,#ffde59,#38b6ff)']);
    const c = document.createElement('div'); c.className = 'ctx';
    c.innerHTML = `<span class="ctxN">${MS.list.length} picked</span>` + B.map(([a, l, i]) => `<button type="button" data-ma="${a}" title="${l}">${i.startsWith('swatch:') ? `<i class="ctxSw" style="background:${i.slice(7)}"></i>` : icon(i)}<span>${l}</span></button>`).join('');
    root.appendChild(c); c.addEventListener('click', e => { const b = e.target.closest('[data-ma]'); if (b) multiAction(b.dataset.ma); }); placeCtx();
  }
  function multiAction(a) {
    if (!MS) return; histBreak(); const pk = MS.pk, paper = paperOf(pk), arr = DECO[pk].items, look = pageData(pk).look;
    if (a === 'color') return panel('Color for all', swatches(COLORS.concat(['#ffffff']), '', 'data-c'), p => p.addEventListener('click', e => {
      const c = e.target.closest('[data-c]'); const v = c && c.getAttribute('data-c'); if (!v || !MS) return;
      MS.list.forEach(r => { const it = !r.part && arr[r.n]; if (it && it.t !== 's' && it.t !== 'p') it.c = v; }); drawDeco(paper); save(pk); }), 'multi');
    if (a === 'lineup') return panel('Line up', `<h4>With each other</h4><div class="opts">${[['l', 'Left edges'], ['c', 'Centers'], ['r', 'Right edges'], ['t', 'Tops'], ['m', 'Middles'], ['b', 'Bottoms']].map(([k, l]) => `<button type="button" class="opt" data-mal="${k}">${l}</button>`).join('')}</div>
      <h4>On the page</h4><div class="opts"><button type="button" class="opt" data-mal="pc">Center the group</button><button type="button" class="opt" data-mal="pm">Middle of the page</button></div>`,
      p => p.addEventListener('click', e => { const b = e.target.closest('[data-mal]'); if (b) alignMulti(b.dataset.mal); }), 'multi');
    if (a === 'dup') {
      const copies = MS.list.filter(r => !r.part).map(r => { const cp = JSON.parse(JSON.stringify(arr[r.n])); cp.x = (+cp.x || 0) + 4; cp.y = (+cp.y || 0) + 4; arr.push(cp); return { n: arr.length - 1 }; });
      drawDeco(paper); save(pk); return setMulti(pk, copies);
    }
    if (a === 'del') {
      MS.list.filter(r => r.part).forEach(r => { look.hide = [...new Set((look.hide || []).concat(r.part))]; });
      MS.list.filter(r => !r.part).map(r => r.n).sort((x, y) => y - x).forEach(n => arr.splice(n, 1));
      paper.dataset.hide = hiddenParts(pk).join(' '); clearMulti(); hideCtx(); drawDeco(paper); save(pk);
    }
  }
  /* move each picked thing by dx,dy page-pixels */
  function shiftRef(pk, r, dxp, dyp, pw) {
    const t = r.part ? partPos(pk, r.part) : DECO[pk].items[r.n]; if (!t) return;
    t.x = +((+t.x || 0) + dxp / pw * 100).toFixed(2); t.y = +((+t.y || 0) + dyp / pw * 100).toFixed(2);
  }
  function alignMulti(k) {
    const pk = MS.pk, paper = paperOf(pk), pw = paper.clientWidth, ph = paper.clientHeight, pr = paper.getBoundingClientRect(), g = groupBox(paper);
    MS.list.forEach(r => { const el = refEl(paper, r); if (!el) return; const b = el.getBoundingClientRect(), l = b.left - pr.left, t = b.top - pr.top; let dx = 0, dy = 0;
      if (k === 'l') dx = g.l - l; if (k === 'r') dx = g.l + g.w - (l + b.width); if (k === 'c') dx = g.l + g.w / 2 - (l + b.width / 2);
      if (k === 't') dy = g.tp - t; if (k === 'b') dy = g.tp + g.h - (t + b.height); if (k === 'm') dy = g.tp + g.h / 2 - (t + b.height / 2);
      if (k === 'pc') dx = pw / 2 - (g.l + g.w / 2); if (k === 'pm') dy = ph / 2 - (g.tp + g.h / 2);
      shiftRef(pk, r, dx, dy, pw); });
    drawDeco(paper); save(pk);
  }
  function startGroupDrag(e) {
    const paper = paperOf(MS.pk), g = groupBox(paper);
    gdrag = { paper, pw: paper.clientWidth, sx: e.clientX, sy: e.clientY, g, moved: false,
      st: MS.list.map(r => { const t = r.part ? partPos(MS.pk, r.part) : DECO[MS.pk].items[r.n]; return { r, x: +t.x || 0, y: +t.y || 0 }; }) };
  }
  function startMarquee(e, paper) {
    const touch = e.pointerType === 'touch';
    marq = { paper, sx: e.clientX, sy: e.clientY, id: e.pointerId, on: false, touch, box: null, t: null };
    const go = () => { if (!marq) return; marq.on = true; if (EDITING) closePanel(); deselect(); clearMulti();
      const b = document.createElement('div'); b.className = 'marq'; document.body.appendChild(b); marq.box = b; drawMarq(marq.sx, marq.sy);
      if (touch && navigator.vibrate) try { navigator.vibrate(12); } catch (er) {} };
    if (touch) marq.t = setTimeout(go, 380); else { e.preventDefault(); marq.go = go; }
  }
  function drawMarq(x, y) { const m = marq; if (!m || !m.box) return; Object.assign(m.box.style, { left: Math.min(x, m.sx) + 'px', top: Math.min(y, m.sy) + 'px', width: Math.abs(x - m.sx) + 'px', height: Math.abs(y - m.sy) + 'px' }); m.x = x; m.y = y; }
  document.addEventListener('pointermove', e => {
    if (gdrag) {
      e.preventDefault(); const d = gdrag, dx = e.clientX - d.sx, dy = e.clientY - d.sy;
      if (!d.moved && Math.hypot(dx, dy) < 4) return; if (!d.moved) { d.moved = true; root.classList.add('dragging'); }
      let ax = dx, ay = dy; const cx = d.g.l + d.g.w / 2 + dx, cy = d.g.tp + d.g.h / 2 + dy, ph = d.paper.clientHeight;
      const snx = Math.abs(cx - d.pw / 2) < 7, sny = Math.abs(cy - ph / 2) < 7; if (snx) ax += d.pw / 2 - cx; if (sny) ay += ph / 2 - cy;
      guide(d.paper, 'v', snx); guide(d.paper, 'h', sny);
      d.st.forEach(o => { const t = o.r.part ? partPos(MS.pk, o.r.part) : DECO[MS.pk].items[o.r.n]; t.x = +(o.x + ax / d.pw * 100).toFixed(2); t.y = +(o.y + ay / d.pw * 100).toFixed(2);
        if (!o.r.part) { const el = refEl(d.paper, o.r); if (el) { el.style.setProperty('--x', t.x); el.style.setProperty('--y', t.y); } } });
      applyParts(d.paper); placeGroup(); return;
    }
    if (marq && e.pointerId === marq.id) {
      const dist = Math.hypot(e.clientX - marq.sx, e.clientY - marq.sy);
      if (!marq.on) { if (marq.touch) { if (dist > 8) { clearTimeout(marq.t); marq = null; } return; } if (dist > 5) marq.go(); else return; }
      e.preventDefault(); drawMarq(e.clientX, e.clientY);
    }
  }, { passive: false });
  /* while a press-and-hold box is being drawn on a phone, don't scroll the page */
  document.addEventListener('touchmove', e => { if (marq && marq.on) e.preventDefault(); }, { passive: false });
  const endMulti = e => {
    if (gdrag) { const d = gdrag; gdrag = null; root.classList.remove('dragging'); guide(d.paper, 'v'); guide(d.paper, 'h'); if (d.moved) { histBreak(); save(MS.pk); placeGroup(); return; }
      const u = e && e.type === 'pointerup' && refAt(e.clientX, e.clientY); if (u) { clearMulti(); sel = u; markSel(); } return; }  /* tap one of the group → just that one */
    if (!marq || (e && e.pointerId !== marq.id)) return; const m = marq; marq = null; clearTimeout(m.t);
    if (!m.on) { if (e && e.type === 'pointerup') { if (EDITING) closePanel(); deselect(); clearMulti(); } return; } /* plain tap on empty page */
    if (m.box) m.box.remove(); if (e && e.type === 'pointercancel') return;
    const L = Math.min(m.sx, m.x), R = Math.max(m.sx, m.x), T = Math.min(m.sy, m.y), B = Math.max(m.sy, m.y), pk = m.paper.dataset.pk, list = [];
    const hit = el => { const b = el.getBoundingClientRect(); return b.width && b.right > L && b.left < R && b.bottom > T && b.top < B; };
    m.paper.querySelectorAll('.deco .dk').forEach(el => { if (hit(el)) list.push({ n: +el.dataset.n }); });
    m.paper.querySelectorAll('[data-part]').forEach(el => { if (el.offsetParent && !el.closest('.deco') && hit(el)) list.push({ part: el.dataset.part }); });
    setMulti(pk, list);
  };
  document.addEventListener('pointerup', endMulti); document.addEventListener('pointercancel', endMulti);
  document.addEventListener('keydown', e => {
    if (!editing || /input|textarea|select/i.test((document.activeElement || {}).tagName || '') || (document.activeElement || {}).isContentEditable) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') { e.preventDefault(); const paper = curPaper(); setMulti(paper.dataset.pk, [...paper.querySelectorAll('.deco .dk')].map(el => ({ n: +el.dataset.n }))); return; }
    if (!MS) return;
    if (e.key === 'Escape') { clearMulti(); hideCtx(); return; }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); e.stopImmediatePropagation(); return multiAction('del'); }
    const mv = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!mv) return;
    e.preventDefault(); const paper = paperOf(MS.pk), pw = paper.clientWidth, st = (e.shiftKey ? 3 : .5) * pw / 100;
    MS.list.forEach(r => shiftRef(MS.pk, r, mv[0] * st, mv[1] * st, pw)); drawDeco(paper); save(MS.pk);
  }, true);
  /* ---------- width / height on their own (v4.5) ---------- */
  function redrawOne(paper, n) {
    const it = DECO[paper.dataset.pk].items[n], old = paper.querySelector(`.dk[data-n="${n}"]`); if (!old || !it) return null;
    const tmp = document.createElement('div'); tmp.innerHTML = itemHtml(it).replace('<div class="dk', `<div data-n="${n}" class="dk`);
    const nu = tmp.firstElementChild; ['sel', 'msel', 'typing'].forEach(c => { if (old.classList.contains(c)) nu.classList.add(c); }); old.replaceWith(nu); return nu;
  }
  /* real size on the page in px (after stretching) */
  function itemSize(paper, n) { const it = DECO[paper.dataset.pk].items[n], el = paper.querySelector(`.dk[data-n="${n}"]`); if (!el) return { w: 0, h: 0 };
    return { w: el.offsetWidth * (+it.sx || 1), h: el.offsetHeight * (+it.sy || 1) }; }
  /* set width W and/or height H (px); each kind does what looks right */
  function setItemSize(pk, n, W, H) {
    const paper = paperOf(pk), it = DECO[pk].items[n], pw = paper.clientWidth; let el = paper.querySelector(`.dk[data-n="${n}"]`); if (!el) return null;
    const T = it.t, curH = el.offsetHeight * (+it.sy || 1);
    if (T === 's' || T === 'x' || T === 'c') {
      if (W != null) it.sx = +clamp(W / el.offsetWidth, .1, 10).toFixed(3); if (H != null) it.sy = +clamp(H / el.offsetHeight, .1, 10).toFixed(3);
    } else if (T === 'h' || T === 't') {
      if (W != null) { it.w = +clamp(W / pw * 100, 1, 200).toFixed(2); if (H == null) it.h = +(curH / (it.w * pw / 100)).toFixed(4); }
      if (H != null) it.h = +(Math.max(2, H) / (it.w * pw / 100)).toFixed(4);
    } else if (T === 'n') {
      if (W != null) { if (it.fw == null) it.fw = it.w; it.w = +clamp(W / pw * 100, 4, 200).toFixed(2); }
      it.h = +((H != null ? H : curH) / (it.w * pw / 100)).toFixed(4);
    } else if (T === 'p') {
      if (W != null) { it.w = +clamp(W / pw * 100, 4, 200).toFixed(2); el = redrawOne(paper, n); }
      const target = H != null ? H : curH, cb = el.querySelector('.cropbox');
      if (cb) { const ih = cb.offsetHeight + (target - el.offsetHeight); it.crop = Object.assign({}, it.crop || {}, { ar: 'custom', arv: +(cb.offsetWidth / Math.max(8, ih)).toFixed(4) }); }
    }
    return redrawOne(paper, n);
  }
  /* Width / Height sliders (shown in % of the page width) */
  const sizeHtml = () => `<h4>Width</h4><input type="range" id="wR" min="1" max="150" step="0.5" value="10"><h4>Height</h4><input type="range" id="hR" min="1" max="150" step="0.5" value="10">`;
  function wireSize(p, pk, n) {
    const paper = paperOf(pk), wR = $('#wR', p), hR = $('#hR', p); if (!wR || !hR) return () => {};
    const sync = () => { const pw = paper.clientWidth, z = itemSize(paper, n); [[wR, z.w], [hR, z.h]].forEach(([r, v]) => { if (document.activeElement === r) return; r.value = (v / pw * 100).toFixed(1); r.dispatchEvent(new Event('sync')); }); };
    wR.oninput = () => { setItemSize(pk, n, +wR.value * paper.clientWidth / 100, null); select(pk, n); save(pk); };
    hR.oninput = () => { setItemSize(pk, n, null, +hR.value * paper.clientWidth / 100); select(pk, n); save(pk); };
    sync(); return sync;
  }
  /* the open box switches to the newly tapped thing, keeping the same kind of view when it fits */
  function followPanel(ns) {
    const kind = EDITING;
    if (ns.part) return partPanel(ns.pk, ns.part);
    const it = DECO[ns.pk].items[ns.n]; if (!it) return;
    if (kind === 'font' && (it.t === 'x' || it.t === 'n')) return quickFont(ns.pk, ns.n);
    if (kind === 'color' && it.t !== 's' && it.t !== 'p') return quickColor(ns.pk, ns.n);
    editItem(ns.pk, ns.n);
  }
  function toast(m) { const s = root && $('.saved', root); if (!s) return; s.textContent = m; s.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => s.classList.remove('show'), 1600); }
  /* type right on the page: words, notes, and titles (titles save to the Home Hub sheet) */
  function editText() {
    const t = selTarget(); if (!t) return;
    const it = selItem(), s0 = Object.assign({}, sel);
    if (it ? (it.t !== 'x' && it.t !== 'n') : !renameKind(s0.pk, s0.part)) return;
    closePanel();
    const el = t.el; unbend(el); const before = el.innerText; hideCtx(); el.classList.add('typing'); el.contentEditable = 'true'; el.spellcheck = true; el.focus();
    try { const r = document.createRange(); r.selectNodeContents(el); const ws = getSelection(); ws.removeAllRanges(); ws.addRange(r); } catch (e) {}
    const key = e => { if (e.key === 'Escape' || (e.key === 'Enter' && (!it || it.t === 'x') && !e.shiftKey)) { e.preventDefault(); el.blur(); } };
    const done = () => {
      el.removeEventListener('blur', done); el.removeEventListener('keydown', key);
      el.contentEditable = 'false'; el.classList.remove('typing'); const v = el.innerText.replace(/\n+$/, '');
      if (it) { if (v.trim()) it.v = v; sel = s0; drawDeco(t.paper); save(s0.pk); return; }
      if (!v.trim() || v.trim() === before.trim()) { el.innerText = before; delete el.dataset.fx; sel = s0; applyParts(t.paper); markSel(); return; }
      doRename(s0.pk, s0.part, v.trim(), { set textContent(m) { toast(m); } });
    };
    el.addEventListener('blur', done); el.addEventListener('keydown', key);
  }
  /* drag / resize / stretch / turn */
  let drag = null;
  function startDrag(e, mode, wasSel) {
    const t = selTarget(); if (!t) return;
    const pw = t.paper.clientWidth, b = boxOf(t), pr = t.paper.getBoundingClientRect(), cx = pr.left + b.l + b.w / 2, cy = pr.top + b.tp + b.h / 2;
    const st = JSON.parse(JSON.stringify(sel.part ? partPos(sel.pk, sel.part) : selItem()));
    drag = { mode, t, pw, b, cx, cy, sx: e.clientX, sy: e.clientY, st, wasSel, moved: false, d0: Math.max(8, Math.hypot(e.clientX - cx, e.clientY - cy)) };
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function guide(paper, k, on) { const g = $('.guide.' + k, paper); if (g) g.classList.toggle('on', !!on); }
  document.addEventListener('pointerdown', e => {
    if (!editing || !root || drag || gdrag || marq) return;
    const ae = document.activeElement; if (ae && ae.isContentEditable && !ae.contains(e.target)) ae.blur(); /* tapping off finishes typing (pointerdown below blocks the usual blur) */
    if (e.target.closest('[contenteditable="true"], .ctx, .panel, .tools, .bkBar, .cutter')) return;
    const h = e.target.closest('.selbox .hd');
    if (h && sel) { e.preventDefault(); startDrag(e, h.dataset.h, true); return; }
    const dk = e.target.closest('.dk'), part = !dk && e.target.closest('.paper [data-part]'), gbox = !dk && !part && e.target.closest('.selbox.group');
    if (dk || part) {
      e.preventDefault(); const paper = (dk || part).closest('.paper'), pk = paper.dataset.pk;
      const ns = dk ? { pk, n: +dk.dataset.n } : { pk, part: part.dataset.part };
      if (e.shiftKey || e.metaKey || e.ctrlKey) { toggleMulti(ns); return; }
      if (MS && MS.pk === pk && inMulti(ns)) { startGroupDrag(e); return; }
      if (MS) clearMulti();
      const wasSel = !!sel && sel.pk === ns.pk && sel.n === ns.n && sel.part === ns.part;
      if (!wasSel) { sel = ns; markSel(); if (EDITING) followPanel(ns); }
      startDrag(e, 'mv', wasSel); return;
    }
    if (gbox && MS) { e.preventDefault(); const u = refAt(e.clientX, e.clientY); if (u && (e.shiftKey || e.metaKey || e.ctrlKey)) { toggleMulti(u); return; } startGroupDrag(e); return; }
    const paper = e.target.closest('.paper');
    if (paper && !e.target.closest('a,button')) startMarquee(e, paper);
  }, { passive: false });
  document.addEventListener('pointermove', e => {
    if (!drag) return; e.preventDefault();
    const d = drag, dx = e.clientX - d.sx, dy = e.clientY - d.sy;
    if (!d.moved && Math.hypot(dx, dy) < 4) return;
    if (!d.moved) { d.moved = true; root.classList.add('dragging'); }
    const tg = sel.part ? partPos(sel.pk, sel.part) : selItem(); if (!tg) return;
    const paper = d.t.paper;
    if (d.mode === 'mv') {
      let nx = d.st.x + dx / d.pw * 100, ny = d.st.y + dy / d.pw * 100;
      const bcx = d.b.l + d.b.w / 2 + dx, bcy = d.b.tp + d.b.h / 2 + dy, ph = paper.clientHeight;
      const sx = Math.abs(bcx - d.pw / 2) < 7, sy = Math.abs(bcy - ph / 2) < 7;
      if (sx) nx += (d.pw / 2 - bcx) / d.pw * 100; if (sy) ny += (ph / 2 - bcy) / d.pw * 100;
      guide(paper, 'v', sx); guide(paper, 'h', sy);
      tg.x = +nx.toFixed(2); tg.y = +ny.toFixed(2);
    }
    if (d.mode === 'sc') {
      const k = Math.hypot(e.clientX - d.cx, e.clientY - d.cy) / d.d0;
      if (sel.part) tg.s = +clamp((d.st.s != null ? d.st.s : 1) * k, .2, 6).toFixed(3);
      else { const w = clamp(d.st.w * k, 3, 160), hp = d.t.el.offsetHeight / d.pw * 100 * (d.st.w / (+tg.w || d.st.w)); tg.w = +w.toFixed(2); if (d.st.fw != null) tg.fw = +(d.st.fw * w / d.st.w).toFixed(2);
        tg.x = +(d.st.x + (d.st.w - w) / 2).toFixed(2); tg.y = +(d.st.y + hp * (1 - w / d.st.w) / 2).toFixed(2); }
    }
    if (d.mode === 'ro') {
      let r = Math.atan2(e.clientY - d.cy, e.clientX - d.cx) * 180 / Math.PI - 90; r = ((r % 360) + 540) % 360 - 180;
      [-180, -90, 0, 90, 180].forEach(s => { if (Math.abs(r - s) < 5) r = s; }); tg.r = Math.round(r);
    }
    if (d.mode === 'sx' || d.mode === 'sy') {
      const a = (+d.b.r || 0) * Math.PI / 180, lx = dx * Math.cos(a) + dy * Math.sin(a), ly = -dx * Math.sin(a) + dy * Math.cos(a);
      const W = d.mode === 'sx' ? Math.max(6, d.b.w + lx) : null, H = d.mode === 'sy' ? Math.max(4, d.b.h + ly) : null;
      if (sel.part) { const el = d.t.el, s0 = d.st.s != null ? +d.st.s : 1;
        if (W) tg.sx = +clamp(W / (el.offsetWidth * s0), .1, 10).toFixed(3); if (H) tg.sy = +clamp(H / (el.offsetHeight * s0), .1, 10).toFixed(3); }
      else { const nu = setItemSize(sel.pk, sel.n, W, H); if (nu) d.t.el = nu; placeSel(); return; }
    }
    if (sel.part) applyParts(paper);
    else ['x', 'y', 'w', 'r', 'h'].forEach(k => { if (tg[k] != null) d.t.el.style.setProperty('--' + k, tg[k]); });
    placeSel();
  }, { passive: false });
  const endDrag = () => {
    if (!drag) return; const d = drag; drag = null; root.classList.remove('dragging'); guide(d.t.paper, 'v'); guide(d.t.paper, 'h');
    if (d.moved) { histBreak(); save(sel.pk); placeSel(); showCtx(); return; }
    if (d.mode === 'mv' && d.wasSel) editText();   /* tap again on words or a title → type */
  };
  document.addEventListener('pointerup', endDrag); document.addEventListener('pointercancel', endDrag);
  document.addEventListener('dblclick', e => {
    if (!editing || !sel || e.target.closest('[contenteditable="true"], .panel, .ctx')) return;
    const it = selItem(); if (!e.target.closest('.dk, .paper [data-part]')) return;
    if (it && it.t !== 'x' && it.t !== 'n') return editItem(sel.pk, sel.n);
    editText();
  });
  window.addEventListener('resize', () => requestAnimationFrame(() => { placeSel(); placeGroup(); const pn = $('.panel'); if (pn) placePanel(pn); }));
  document.addEventListener('scroll', () => placeCtx(), true);

  /* ---------- undo / redo ---------- */
  const HIST = [], REDO = []; let SNAP = {}, lastPush = { pk: '', t: 0 }, noHist = false;
  const EMPTY = JSON.stringify({ items: [], look: {} }), snapOf = pk => DECO[pk] ? JSON.stringify(DECO[pk]) : EMPTY;
  function remember(pk) {
    if (noHist) return; const now = snapOf(pk), before = SNAP[pk] != null ? SNAP[pk] : EMPTY; if (now === before) return;
    const t = Date.now(); if (!(lastPush.pk === pk && t - lastPush.t < 700)) { HIST.push({ pk, data: before }); if (HIST.length > 100) HIST.shift(); REDO.length = 0; }
    lastPush = { pk, t }; SNAP[pk] = now; undoBtns();
  }
  /* each tap-action is its own undo step (only slider/drag streams group together) */
  const histBreak = () => { lastPush = { pk: '', t: 0 }; };
  function undo(redo) {
    const A = redo ? REDO : HIST, B = redo ? HIST : REDO, h = A.pop(); if (!h) return toast(redo ? 'Nothing to redo' : 'Nothing to undo');
    B.push({ pk: h.pk, data: snapOf(h.pk) }); DECO[h.pk] = parse(h.data, { items: [], look: {} }); SNAP[h.pk] = h.data; lastPush = { pk: '', t: 0 };
    sel = null; MS = null; closePanel(); noHist = true; save(h.pk); noHist = false;
    const i = PAGES.findIndex(p => p.pk === h.pk), paper = root.querySelector(`.paper[data-pk="${CSS.escape(h.pk)}"]`);
    if (h.pk === 'book' || !paper) { THEME = themeOf(DECO.book); renderBook(i > -1 ? i : cur); }
    else { restyle(h.pk); paper.dataset.hide = hiddenParts(h.pk).join(' '); drawDeco(paper); deselect(); if (i > -1 && i !== cur) go(i); }
    undoBtns();
  }
  function undoBtns() { if (!root) return; const u = $('[data-undo]', root), r = $('[data-redo]', root); if (u) u.disabled = !HIST.length; if (r) r.disabled = !REDO.length; }
  document.addEventListener('keydown', e => {
    if (!editing || !(e.ctrlKey || e.metaKey) || /input|textarea|select/i.test((document.activeElement || {}).tagName || '') || (document.activeElement || {}).isContentEditable) return;
    const k = e.key.toLowerCase();
    if (k === 'z') { e.preventDefault(); undo(e.shiftKey); } else if (k === 'y') { e.preventDefault(); undo(true); } else if (k === 'd' && selItem()) { e.preventDefault(); ctxAction('dup'); }
  });

  /* ---------- toolbar + panels ---------- */
  const TOOLS = [['shapes', 'Shapes'], ['text', 'Text'], ['photo', 'Photo'], ['library', 'Library'], ['sticker', 'Stickers'], ['tape', 'Tape'], ['note', 'Note'], ['page', 'Page'], ['theme', 'Theme']];
  function showTools() {
    const t = document.createElement('div'); t.className = 'tools';
    t.innerHTML = TOOLS.map(([k, l]) => `<button type="button" data-tool="${k}">${icon(k)}<span>${l}</span></button>`).join('');
    root.appendChild(t);
    t.addEventListener('click', e => { const b = e.target.closest('[data-tool]'); if (b) openTool(b.dataset.tool); });
  }
  function closePanel() { EDITING = null; if (CROP) { const e = CROP.T.el(); if (e) e.classList.remove('cropping'); CROP = null; flushSaves(); } const p = $('.panel'); if (p) { if (p._ro) p._ro.disconnect(); p.remove(); } panelRoom(0); }
  /* room under the page for a docked box, so you can scroll everything above it */
  const panelRoom = h => document.documentElement.style.setProperty('--panelH', Math.round(h) + 'px');
  /* where you last dragged the box (remembered on this device); null = docked at the bottom */
  let PPOS = null; try { PPOS = JSON.parse(localStorage.getItem('cb.panelPos') || 'null'); } catch (e) {}
  const keepPos = () => { try { PPOS ? localStorage.setItem('cb.panelPos', JSON.stringify(PPOS)) : localStorage.removeItem('cb.panelPos'); } catch (e) {} };
  function placePanel(p) {
    if (!PPOS) { p.classList.remove('float'); p.style.left = p.style.top = p.style.maxHeight = ''; panelRoom(p.classList.contains('min') ? p.offsetHeight : p.offsetHeight); return; }
    p.classList.add('float'); panelRoom(0);
    const w = p.offsetWidth, h = p.offsetHeight, x = Math.max(4, Math.min(innerWidth - w - 4, PPOS.x)), y = Math.max(4, Math.min(innerHeight - Math.min(h, 60) - 4, PPOS.y));
    p.style.left = x + 'px'; p.style.top = y + 'px'; p.style.maxHeight = p.classList.contains('min') ? '' : Math.max(160, innerHeight - y - 8) + 'px'; /* never runs off the bottom of the screen */
  }
  function panelGrip(p) {
    const bar = $('h3', p); let g = null, lastTap = 0;
    bar.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      e.preventDefault(); const r = p.getBoundingClientRect();
      g = { dx: e.clientX - r.left, dy: e.clientY - r.top, moved: false }; bar.setPointerCapture(e.pointerId);
    });
    bar.addEventListener('pointermove', e => {
      if (!g) return; e.preventDefault();
      if (!g.moved && !PPOS) { const r = p.getBoundingClientRect(); PPOS = { x: r.left, y: r.top }; }
      g.moved = true; PPOS = { x: e.clientX - g.dx, y: e.clientY - g.dy }; placePanel(p);
    });
    const end = () => { if (!g) return; const moved = g.moved; g = null;
      if (moved) return keepPos();
      const now = Date.now(); if (now - lastTap < 350) { PPOS = null; keepPos(); placePanel(p); } lastTap = now; };
    bar.addEventListener('pointerup', end); bar.addEventListener('pointercancel', end);
    bar.addEventListener('dblclick', e => { if (!e.target.closest('button')) { PPOS = null; keepPos(); placePanel(p); } });
  }
  /* ‹ › arrows + number on every slider: one exact step per tap, hold to repeat */
  const RANGE_UNIT = { roR: '°', opR: '%', psR: '%', pxR: '%', pyR: '%' };
  function stepRanges(p) {
    p.querySelectorAll('input[type="range"]').forEach(r => {
      if (r.closest('.rstep')) return;
      const box = document.createElement('div'); box.className = 'rstep'; r.parentNode.insertBefore(box, r);
      box.innerHTML = '<button type="button" class="rarrow" data-dir="-1" aria-label="Less">‹</button>'; box.appendChild(r);
      box.insertAdjacentHTML('beforeend', '<button type="button" class="rarrow" data-dir="1" aria-label="More">›</button><span class="rval"></span>');
      if (r.style.flex) { box.style.flex = r.style.flex; r.style.flex = ''; }
      const out = $('.rval', box), show = () => { const v = +r.value, st = +r.step || 1; out.textContent = (st < 1 ? v.toFixed(st < .1 ? 2 : 1) : Math.round(v)) + (RANGE_UNIT[r.id] || ''); };
      show(); r.addEventListener('input', show); r.addEventListener('sync', show);
      const bump = dir => { const st = +r.step || 1, mn = r.min === '' ? 0 : +r.min, mx = r.max === '' ? 100 : +r.max;
        const v = Math.max(mn, Math.min(mx, +(+r.value + dir * st).toFixed(4))); if (v === +r.value) return; r.value = v;
        r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); };
      box.querySelectorAll('.rarrow').forEach(b => {
        let t1 = null, t2 = null; const stop = () => { clearTimeout(t1); clearInterval(t2); t1 = t2 = null; };
        b.addEventListener('pointerdown', e => { e.preventDefault(); const dir = +b.dataset.dir; bump(dir); t1 = setTimeout(() => { t2 = setInterval(() => bump(dir), 70); }, 380); });
        ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, stop));
        b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); bump(+b.dataset.dir); } });
      });
    });
  }
  /* what the open box is editing: 'item' | 'color' | 'font' | 'part' (null for tool boxes like Shapes) */
  let EDITING = null;
  function panel(title, html, wire, kind) {
    const wasMin = !!($('.panel') && $('.panel').classList.contains('min')) && !!kind && !!EDITING;
    closePanel(); EDITING = kind || null; title = String(title).replace(/^(?:\p{Extended_Pictographic}|\u270E|\uFE0F|\u200D|\s)+/u, '');
    const p = document.createElement('div'); p.className = 'panel';
    p.innerHTML = `<h3 title="Drag to move · double-tap to dock"><span class="pgrip" aria-hidden="true">⠿</span><span class="pt">${title}</span><span class="pbtns"><button type="button" class="x pmin" data-min="1" aria-label="Shrink">▁</button><button type="button" class="x" data-x="1" aria-label="Close">✕</button></span></h3><div class="pbody">${html}</div>`;
    document.body.appendChild(p);
    p.addEventListener('click', e => {
      if (e.target.closest('[data-x]')) return closePanel();
      if (e.target.closest('[data-min]')) { const m = p.classList.toggle('min'); $('[data-min]', p).textContent = m ? '▢' : '▁'; $('[data-min]', p).setAttribute('aria-label', m ? 'Open' : 'Shrink'); placePanel(p); }
    });
    panelGrip(p);
    if (window.ResizeObserver) { p._ro = new ResizeObserver(() => { if (!PPOS) panelRoom(p.offsetHeight); }); p._ro.observe(p); }
    placePanel(p);
    stepRanges(p);
    if (wire) wire(p);
    if (wasMin) { p.classList.add('min'); const mb = $('[data-min]', p); if (mb) { mb.textContent = '▢'; mb.setAttribute('aria-label', 'Open'); } placePanel(p); }
    return p;
  }
  /* ---------- color picker (v4.1): your colors (saved to the sheet), the usual row, a big palette, any color, color code ----------
     A pick "clicks" a hidden button carrying the same data-attribute, so every place that listens for swatch taps gets any color. */
  const PALETTE = ['#000000', '#545454', '#737373', '#a6a6a6', '#d9d9d9', '#ffffff', '#ff3131', '#ff5757', '#ff66c4', '#cb6ce6', '#8c52ff', '#5e17eb',
    '#0097b2', '#0cc0df', '#5ce1e6', '#38b6ff', '#5271ff', '#004aad', '#00bf63', '#7ed957', '#c1ff72', '#ffde59', '#ffbd59', '#ff914d',
    '#ffd6e0', '#ffe5cc', '#fff4bf', '#dff5e3', '#d9ecff', '#e9dcff', '#8b5e3c', '#c69c6d', '#e8d5b7', '#6b8e23', '#2f4f4f', '#7a5cc2'];
  const isHex = v => /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v || '');
  const fullHex = v => v.length === 4 ? '#' + v.slice(1).split('').map(x => x + x).join('') : v.toLowerCase();
  const myColors = () => (((DECO.colors || {}).look || {}).list || []).filter(isHex);
  function keepColor(v) {
    if (!isHex(v)) return; v = fullHex(v); const d = pageData('colors'); d.look.list = [v].concat((d.look.list || []).filter(x => x !== v)).slice(0, 18);
    noHist = true; save('colors'); noHist = false; SNAP.colors = snapOf('colors');
    document.querySelectorAll('.cpk').forEach(c => { const m = $('.cpkMine', c); if (m) m.innerHTML = myColors().map(x => `<button type="button" class="sw" style="background:${x}" ${c.dataset.attr}="${x}" title="${x}"></button>`).join(''); const l = $('.cpkL', c); if (l) l.hidden = !myColors().length; });
  }
  function swatches(cols, on, attr, opt) {
    const o = String(on || '').toLowerCase(), live = !(opt && opt.live === false);
    const btn = c => `<button type="button" class="sw${c.toLowerCase() === o ? ' on' : ''}" style="background:${c}" ${attr}="${c}" aria-label="${c}" title="${c}"></button>`;
    const mine = myColors();
    return `<div class="cpk" data-attr="${attr}" data-live="${live ? 1 : 0}">
      <div class="cpkL small"${mine.length ? '' : ' hidden'}>Your colors</div><div class="opts cpkMine">${mine.map(btn).join('')}</div>
      <div class="opts">${cols.map(btn).join('')}<label class="sw rainbow" title="Any color" aria-label="Any color"><input type="color" value="${isHex(o) ? fullHex(o) : '#7a5cc2'}"></label><button type="button" class="sw more" data-more="1" title="More colors" aria-label="More colors">+</button></div>
      <div class="cpkMore" hidden><div class="pal">${PALETTE.map(btn).join('')}</div><div class="row2" style="margin-top:8px;align-items:center"><input type="text" class="hex" placeholder="#7a5cc2" maxlength="7" value="${isHex(o) ? o : ''}" style="width:120px"><span class="small">Color code</span></div></div>
      <button type="button" class="cust" ${attr}="" hidden></button></div>`;
  }
  function pickColor(cpk, v) { if (!isHex(v)) return; v = fullHex(v); const b = $('.cust', cpk); b.setAttribute(cpk.dataset.attr, v); b.click(); cpk.querySelectorAll('.sw').forEach(x => x.classList.toggle('on', (x.getAttribute(cpk.dataset.attr) || '').toLowerCase() === v)); }
  document.addEventListener('click', e => {
    const m = e.target.closest('.cpk [data-more]'); if (m) { const box = $('.cpkMore', m.closest('.cpk')); box.hidden = !box.hidden; m.classList.toggle('on', !box.hidden); return; }
    const pb = e.target.closest('.cpkMore .sw, .cpkMine .sw'); if (pb) { const c = pb.closest('.cpk'); keepColor(pb.getAttribute(c.dataset.attr)); }
  });
  document.addEventListener('input', e => {
    const c = e.target.closest && e.target.closest('.cpk'); if (!c) return;
    if (e.target.type === 'color' && c.dataset.live === '1') pickColor(c, e.target.value);
    if (e.target.classList.contains('hex')) { let v = e.target.value.trim(); if (v && v[0] !== '#') v = '#' + v; if (isHex(v) && v.length === 7) { pickColor(c, v); keepColor(v); } }
  });
  document.addEventListener('change', e => { const c = e.target.closest && e.target.closest('.cpk'); if (c && e.target.type === 'color') { if (c.dataset.live !== '1') pickColor(c, e.target.value); keepColor(e.target.value); } });
  function openTool(k) {
    deselect();
    if (k === 'library') return openLibrary();
    if (k === 'shapes') { let col = SHAPE_COLORS[0];
      return panel('Shapes', `<div class="shapeGrid">${Object.keys(SHAPE_KINDS).map(k2 => `<button type="button" data-shape="${k2}" title="${SHAPE_KINDS[k2].n}" aria-label="${SHAPE_KINDS[k2].n}" style="color:${col}">${shapePreview(k2)}</button>`).join('')}</div>
        <h4>Color</h4>${swatches(SHAPE_COLORS, col, 'data-c')}<p class="small">Tap a shape to add it. Drag to move, corner dots to resize, side dots to stretch, the bottom handle to turn. Edit changes fill, outline and see-through.</p>`, p => {
        p.addEventListener('click', e => {
          const c = e.target.closest('[data-c]'), b = e.target.closest('[data-shape]');
          if (c) { col = c.dataset.c; p.querySelectorAll('[data-c]').forEach(x => x.classList.toggle('on', x === c)); p.querySelectorAll('[data-shape]').forEach(x => x.style.color = col); }
          if (b) { const K = SHAPE_KINDS[b.dataset.shape]; addItem({ t: 'h', k: b.dataset.shape, c: col === '#ffffff' && K.line ? '#2a2233' : col, h: K.h, w: K.line ? 50 : 30, r: 0, sw: K.line ? 1 : 0 }); }
        }); }); }
    if (k === 'sticker') return panel('😀 Stickers', Object.keys(STICKERS).map(g => `<h4>${g}</h4><div class="grid">${STICKERS[g].map(s => `<button type="button" data-s="${s}">${s}</button>`).join('')}</div>`).join('') +
      `<h4>Any emoji</h4><div class="row2"><input type="text" id="anyE" placeholder="Type or paste an emoji" style="flex:1"><button type="button" class="pri" id="anyB">Add</button></div>
      <h4>From a photo</h4><div class="row2" style="margin-top:0"><button type="button" class="pri" id="cutLib">Cut out a photo (from my library)</button></div><p class="small">Pick a picture, trace around the part you want, and it becomes a die-cut sticker. Already have the photo on this page? Tap it → Edit → Make it a cut-out sticker.</p>`,
      p => { $('#cutLib', p).onclick = () => { CUTPICK = true; openLibrary(); }; p.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) addItem({ t: 's', v: b.dataset.s, w: 14 }); }); $('#anyB', p).onclick = () => { const v = $('#anyE', p).value.trim(); if (v) addItem({ t: 's', v: v.slice(0, 8), w: 14 }); }; });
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
        <div class="row2"><button type="button" class="pri" id="addP">Add photo</button><button type="button" class="ghost" id="fromLib">From my library</button><span id="pst" class="small"></span></div>
        <p class="small">Photos you pick save to your cookbook's GitHub, not Google Drive. <a href="#" id="ghSet">GitHub settings</a></p>`, p => {
        $('#fromLib', p).onclick = openLibrary;
        $('#ghSet', p).onclick = e => { e.preventDefault(); ghConnect(); };
        p.addEventListener('click', e => { const a = e.target.closest('[data-f]'); if (a) { fr = a.dataset.f; p.querySelectorAll('[data-f]').forEach(x => x.classList.toggle('on', x === a)); } });
        $('#addP', p).onclick = async () => {
          let url = $('#url', p).value.trim(); const f = $('#file', p).files[0];
          try {
            if (f) { $('#pst', p).textContent = 'Saving to GitHub…'; url = await ghUpload(await shrink(f), f.name.replace(/\.[a-z0-9]+$/i, '') || 'cookbook photo'); }
            if (!url) { $('#pst', p).textContent = 'Pick a photo or paste a link'; return; }
            addItem({ t: 'p', v: url, f: fr, cap: $('#cap', p).value.trim(), w: 36 });
          } catch (e) { if (e && e.gh) return; $('#pst', p).textContent = 'Couldn’t add it: ' + e.message; }
        }; }); }
    if (k === 'note') { let col = NOTE_COLORS[0];
      return panel('📝 Sticky note', `<textarea id="nt" placeholder="Grandma says: add extra butter!"></textarea><h4>Color</h4>${swatches(NOTE_COLORS, col, 'data-c')}<div class="row2"><button type="button" class="pri" id="addN">Add note</button></div>`, p => {
        p.addEventListener('click', e => { const c = e.target.closest('[data-c]'); if (c) { col = c.dataset.c; p.querySelectorAll('[data-c]').forEach(x => x.classList.toggle('on', x === c)); } });
        $('#addN', p).onclick = () => { const v = $('#nt', p).value.trim(); if (v) addItem({ t: 'n', v, c: col, w: 34 }); }; }); }
    if (k === 'text') {
      const PRE = { h: { v: 'Add a heading', f: THEME.head, w: 58, b: 1 }, s: { v: 'Add a subheading', f: THEME.head, w: 38, b: 0 }, b: { v: 'Add a little bit of text', f: THEME.font, w: 25, b: 0 }, hand: { v: 'Yum!', f: 'Caveat', w: 48, b: 1 } };
      return panel('Text', `<div class="txtAdd"><button type="button" data-tp="h" style="font-family:'${esc(THEME.head)}';font-size:24px;font-weight:700">Add a heading</button><button type="button" data-tp="s" style="font-family:'${esc(THEME.head)}';font-size:18px">Add a subheading</button>
        <button type="button" data-tp="b" style="font-family:'${esc(THEME.font)}';font-size:14px">Add a little bit of text</button><button type="button" data-tp="hand" style="font-family:'Caveat';font-size:22px;font-weight:700">Handwritten</button></div>
        <p class="small">It goes on the page ready to type. Tap it again any time to change the words; Edit changes the lettering and color.</p>`, p => p.addEventListener('click', e => {
        const b = e.target.closest('[data-tp]'); if (!b) return; const P = PRE[b.dataset.tp], paper = curPaper();
        addItem({ t: 'x', nw: 1, v: P.v, f: P.f, b: P.b, c: THEME.ink, w: P.w, r: 0 });
        const n = pageData(paper.dataset.pk).items.length - 1, it = pageData(paper.dataset.pk).items[n], el = paper.querySelector(`.dk[data-n="${n}"]`);
        if (el) { it.x = +(50 - el.offsetWidth / paper.clientWidth * 50).toFixed(2); el.style.setProperty('--x', it.x); placeSel(); }
        editText();
      })); }
    if (k === 'page') { const pk = curPaper().dataset.pk, look = pageData(pk).look;
      return panel('📄 This page', `<h4>Paper</h4><div class="opts">${PAPERS.map(([v, l]) => `<button type="button" class="opt${(look.paper || '') === v ? ' on' : ''}" data-paper="${v}">${l}</button>`).join('')}</div>
        <h4>Tint</h4>${swatches(['#fffdf7', '#fff3f6', '#f3fff6', '#f2f7ff', '#f7f2ff', '#fff8e6', '#f1e6d6'], look.tint, 'data-tint')}
        ${hiddenParts(pk).length ? `<h4>Hidden built-in parts</h4><div class="row2" style="margin-top:0"><button type="button" class="ghost" id="showP">👀 Show ${hiddenParts(pk).map(x => PART_NAMES[x] || x).join(', ')} again</button></div>` : ''}
        <div class="row2"><button type="button" class="ghost" id="resetP">Use the book’s look</button><button type="button" class="ghost" id="clearP">Clear stickers on this page</button></div>`, p => {
        p.addEventListener('click', e => {
          const a = e.target.closest('[data-paper]'), t = e.target.closest('[data-tint]');
          if (a) { look.paper = a.dataset.paper; delete look.tint; }
          if (t) look.tint = t.dataset.tint;
          if (a || t) { restyle(pk); save(pk); p.querySelectorAll('[data-paper]').forEach(x => x.classList.toggle('on', x.dataset.paper === look.paper)); p.querySelectorAll('[data-tint]').forEach(x => x.classList.toggle('on', x.dataset.tint === look.tint)); }
        });
        if ($('#showP', p)) $('#showP', p).onclick = () => { delete look.hide; const th = pageData('book'); if (th.hideAll) { delete th.hideAll; THEME = themeOf(th); save('book'); } save(pk); closePanel(); const at = cur; renderBook(at); };
        $('#resetP', p).onclick = () => { pageData(pk).look = {}; restyle(pk); save(pk); closePanel(); };
        $('#clearP', p).onclick = () => { if (confirm('Remove everything you added on this page?')) { pageData(pk).items = []; drawDeco(curPaper()); save(pk); closePanel(); } };
      }); }
    if (k === 'theme') { const th = pageData('book');
      const tcard = (k2, t) => `<button type="button" class="theme${(th.base || 'classic') === k2 ? ' on' : ''}" data-th="${k2}"><div class="tp p-${t.paper}" style="font-family:'${t.head}';color:${t.ink}">${t.e} Aa</div><b>${esc(t.name)}</b></button>`;
      return panel('🎨 Book theme', `<div class="opts">${Object.keys(THEMES).map(k2 => tcard(k2, THEMES[k2])).join('')}</div>
        <h4>Paper for every page</h4><div class="opts">${PAPERS.map(([v, l]) => `<button type="button" class="opt${THEME.paper === v ? ' on' : ''}" data-tpaper="${v}">${l}</button>`).join('')}</div>
        <h4>Titles</h4><select id="thH">${FONTS.map(([f, l]) => `<option value="${f}"${THEME.head === f ? ' selected' : ''}>${l}</option>`).join('')}</select>
        <h4>Text</h4><select id="thF">${FONTS.map(([f, l]) => `<option value="${f}"${THEME.font === f ? ' selected' : ''}>${l}</option>`).join('')}</select>
        <h4>Accent color</h4>${swatches(['#7a5cc2', '#8f73d1', '#e8457f', '#b3263a', '#b03a2e', '#e07a2f', '#c99a1e', '#56704f', '#3f8f6b', '#2f6fb3', '#2a2233'], THEME.accent, 'data-acc', { live: false })}
        <h4>Background behind the book</h4>${swatches(['#2b2140', '#b7a2e8', '#3d4a3e', '#1f3d2b', '#5a4636', '#ffcf3f', '#a7d3b5', '#1d2421', '#f3d6e0', '#cfe3f7', '#ffffff'], THEME.bg, 'data-bg', { live: false })}`, p => {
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
  /* ✎ adjust anything you added: size, turn, thickness (tape), look, words – plus copy, back/front, delete */
  function editItem(pk, n) {
    const it = DECO[pk].items[n], paper = root.querySelector(`.paper[data-pk="${CSS.escape(pk)}"]`);
    const NAMES = { s: 'Sticker', t: 'Tape', p: 'Photo', n: 'Note', x: 'Words', c: 'Cut-out sticker', h: 'Shape' }, isLine = it.t === 'h' && (SHAPE_KINDS[it.k] || {}).line;
    let body = '';
    if (it.t === 's') body += `<h4>Sticker</h4><div class="row2" style="margin-top:0"><input type="text" id="ev" value="${esc(it.v)}" style="flex:1"><button type="button" class="ghost" id="pickS">Pick another</button></div>`;
    if (it.t === 'n' || it.t === 'x') body += `<h4>${it.t === 'n' ? 'Note' : 'Words'}</h4><textarea id="ev">${esc(it.v)}</textarea><p class="small">Or tap the words on the page to type there.</p>`;
    if (it.t === 'p') body += `<h4>Frame</h4><div class="opts">${[['polaroid', 'Polaroid'], ['tape', 'Taped'], ['plain', 'Plain'], ['round', 'Circle']].map(([v, l]) => `<button type="button" class="opt${(it.f || 'polaroid') === v ? ' on' : ''}" data-fr="${v}">${l}</button>`).join('')}</div>
      <h4>Caption (polaroid)</h4><input type="text" id="ev" value="${esc(it.cap || '')}" placeholder="Caption">
      <h4>Frame color</h4>${swatches(['#ffffff', '#fdf6e3', '#f3e6d0', '#ffd6e0', '#e9dcff', '#d9ecff', '#dff5e3', '#2a2233'], it.fc || '#ffffff', 'data-fc')}
      <div class="row2"><button type="button" class="ghost" id="crop">Crop &amp; zoom</button><button type="button" class="ghost" id="toCut">Make it a cut-out sticker</button></div>`;
    if (it.t === 'c') body += `<h4>Outline</h4><div class="opts">${OUTLINES.map(([v, l]) => `<button type="button" class="opt${(it.o == null ? 2 : +it.o) === v ? ' on' : ''}" data-ol="${v}">${l}</button>`).join('')}</div>
      <div class="row2"><button type="button" class="ghost" id="reCut">Trace again</button>${it.was ? '<button type="button" class="ghost" id="unCut">Back to the photo</button>' : ''}</div>`;
    if (it.t === 'h') body += `<h4>Shape</h4><div class="shapeGrid sm">${Object.keys(SHAPE_KINDS).map(k => `<button type="button" class="${(it.k || 'rect') === k ? 'on' : ''}" data-shape="${k}" title="${SHAPE_KINDS[k].n}" aria-label="${SHAPE_KINDS[k].n}">${shapePreview(k)}</button>`).join('')}</div>
      <h4>${isLine ? 'Thickness' : 'Outline'}</h4><div class="opts">${(isLine ? [[0, 'Fine'], [1, 'Thin'], [2, 'Medium'], [3, 'Thick']] : [[0, 'None'], [1, 'Thin'], [2, 'Medium'], [3, 'Thick']]).map(([v, l]) => `<button type="button" class="opt${(it.sw != null ? +it.sw : (isLine ? 1 : 0)) === v ? ' on' : ''}" data-sw="${v}">${l}</button>`).join('')}</div>
      ${isLine ? '' : `<h4>Outline color</h4>${swatches(COLORS.concat(['#ffffff']), it.sc, 'data-sc')}<div class="row2" style="margin-top:6px"><button type="button" class="ghost" id="noFill">${it.nf ? 'Fill it in' : 'Outline only (no fill)'}</button></div>`}`;
    if (it.t === 't') body += `<h4>Pattern</h4><div class="opts">${TAPE.map(([v, l]) => `<button type="button" class="opt${(it.p || 'plain') === v ? ' on' : ''}" data-p="${v}">${l}</button>`).join('')}</div>`;
    if (it.t === 'x' || it.t === 'n') body += `<h4>Font</h4><div class="fontList">${FONTS.map(([f, l]) => `<button type="button" class="${(it.f || 'Caveat') === f ? 'on' : ''}" data-font="${f}" style="font-family:'${f}'">${l}</button>`).join('')}</div>
      <h4>Style</h4><div class="opts tstyle">${[['b', '<b>B</b>', 'Bold'], ['it', '<i>I</i>', 'Italic'], ['u', '<u>U</u>', 'Underline'], ['up', 'AA', 'All caps']].map(([k, l, t]) => `<button type="button" class="opt${it[k] ? ' on' : ''}" data-tog="${k}" title="${t}" aria-label="${t}">${l}</button>`).join('')}
        ${[['left', 'Left'], ['center', 'Center'], ['right', 'Right']].map(([a, l]) => `<button type="button" class="opt${(it.al || (it.t === 'n' ? 'left' : 'center')) === a ? ' on' : ''}" data-al="${a}">${l}</button>`).join('')}</div>
      <h4>Letter spacing</h4><input type="range" id="lsR" min="-10" max="40" step="1" value="${+it.ls || 0}">
      <h4>Line spacing</h4><input type="range" id="lhR" min="70" max="220" step="5" value="${Math.round((+it.lh || (it.t === 'n' ? 1.15 : 1.1)) * 100)}">
      ${fxHtml(it, it.t === 'n', false, it.t === 'x')}
      ${it.t === 'n' ? `<h4>Text color</h4>${swatches(['#3a3226', '#2a2233', '#7a5cc2', '#b3263a', '#2f6fb3', '#3f8f6b'], it.tc || '#3a3226', 'data-tc')}` : ''}`;
    if (it.t !== 's' && it.t !== 'p') body = `<h4>${it.t === 'c' ? 'Outline color' : it.t === 'h' ? (isLine ? 'Color' : 'Fill color') : it.t === 'n' ? 'Note color' : it.t === 'x' ? 'Text color' : 'Color'}</h4>${swatches(colorSet(it), it.c, 'data-c')}` + body;
    body += `<h4>See-through</h4><input type="range" id="opR" min="10" max="100" step="5" value="${Math.round((it.op != null ? +it.op : 1) * 100)}">
      <div class="opts" style="margin-top:10px">${it.t !== 'x' && it.t !== 'n' ? `<button type="button" class="opt${it.fl ? ' on' : ''}" id="flip">Flip</button>` : ''}
        ${[[undefined, 'Usual shadow'], [0, 'No shadow'], [1, 'Soft shadow'], [2, 'Strong shadow']].map(([v, l]) => `<button type="button" class="opt${it.sh === v ? ' on' : ''}" data-shd="${v == null ? '' : v}">${l}</button>`).join('')}</div>
      <h4>Line up on the page</h4><div class="opts">${[['l', 'Left'], ['c', 'Center'], ['r', 'Right'], ['t', 'Top'], ['m', 'Middle'], ['b', 'Bottom']].map(([k, l]) => `<button type="button" class="opt" data-lineup="${k}">${l}</button>`).join('')}</div>
      <h4>${it.t === 'x' || it.t === 'n' ? 'Text size' : 'Size (both ways)'}</h4><input type="range" id="szR" min="4" max="120" step="1" value="${Math.round(+it.w || 20)}">
      ${(SHAPE_KINDS[it.k] || {}).line && it.t === 'h' ? '<h4>Length</h4><input type="range" id="wR" min="1" max="150" step="0.5" value="10">' : sizeHtml()}
      <h4>Turn</h4><div class="row2" style="margin-top:0"><input type="range" id="roR" min="-180" max="180" step="1" value="${Math.round(+it.r || 0)}" style="flex:1"><button type="button" class="ghost" id="ro0">Straight</button></div>
      <div class="row2"><button type="button" class="pri" id="sv">Done</button><button type="button" class="ghost" id="dup">Copy</button><button type="button" class="ghost" id="back">To back</button><button type="button" class="ghost" id="front">To front</button><button type="button" class="ghost dangerB" id="del">Delete</button></div>`;
    let syncWH = () => {};
    const redraw = () => { drawDeco(paper); select(pk, n); save(pk); syncWH(); };
    panel(NAMES[it.t], body, p => {
      syncWH = wireSize(p, pk, n);
      p.classList.add('adj');
      p.addEventListener('click', e => {
        const on = (sel2, el) => p.querySelectorAll(sel2).forEach(x => x.classList.toggle('on', x === el));
        const ol = e.target.closest('[data-ol]'); if (ol) { it.o = +ol.dataset.ol; on('[data-ol]', ol); redraw(); }
        const shp = e.target.closest('[data-shape]'); if (shp) { const K = SHAPE_KINDS[shp.dataset.shape]; if (!!K.line !== !!isLine) { it.h = K.h; it.sw = K.line ? 1 : 0; } else if (!K.line) it.h = K.h; it.k = shp.dataset.shape; redraw(); return editItem(pk, n); }
        const sw = e.target.closest('[data-sw]'); if (sw) { it.sw = +sw.dataset.sw; if (it.sw && !it.sc && !isLine) it.sc = '#2a2233'; on('[data-sw]', sw); redraw(); }
        const sc = e.target.closest('[data-sc]'); if (sc) { it.sc = sc.dataset.sc; if (!+it.sw) it.sw = 2; on('[data-sc]', sc); redraw(); }
        const c = e.target.closest('[data-c]'), pt = e.target.closest('[data-p]'), fr = e.target.closest('[data-fr]'), fo = e.target.closest('[data-font]');
        if (c) { it.c = c.dataset.c; on('[data-c]', c); redraw(); }
        if (pt) { it.p = pt.dataset.p; on('[data-p]', pt); redraw(); }
        if (fr) { it.f = fr.dataset.fr; on('[data-fr]', fr); redraw(); }
        if (fo) { it.f = fo.dataset.font; on('[data-font]', fo); redraw(); }
        const tg = e.target.closest('[data-tog]'); if (tg) { const k = tg.dataset.tog; it[k] = it[k] ? 0 : 1; if (!it[k]) delete it[k]; tg.classList.toggle('on', !!it[k]); redraw(); }
        const al = e.target.closest('[data-al]'); if (al) { it.al = al.dataset.al; on('[data-al]', al); redraw(); }
        const fxr = fxClick(e, it); if (fxr) { histBreak(); redraw(); if (fxr === 'panel') { const b = $('.panel .pbody'), y = b ? b.scrollTop : 0; editItem(pk, n); const b2 = $('.panel .pbody'); if (b2) b2.scrollTop = y; } return; }
        const tc = e.target.closest('[data-tc]'); if (tc) { it.tc = tc.dataset.tc; redraw(); }
        const fcB = e.target.closest('[data-fc]'); if (fcB) { it.fc = fcB.dataset.fc; redraw(); }
        const shd = e.target.closest('[data-shd]'); if (shd) { if (shd.dataset.shd === '') delete it.sh; else it.sh = +shd.dataset.shd; on('[data-shd]', shd); redraw(); }
        const lu = e.target.closest('[data-lineup]'); if (lu) { lineUp(pk, n, lu.dataset.lineup); }
      });
      p.addEventListener('input', e => { if (fxInput(e, it)) redraw(); });
      const ev = $('#ev', p); if (ev) ev.oninput = () => { if (it.t === 'p') it.cap = ev.value; else if (ev.value.trim()) it.v = it.t === 's' ? ev.value.trim().slice(0, 8) : ev.value; redraw(); };
      if ($('#pickS', p)) $('#pickS', p).onclick = () => panel('😀 Pick a sticker', Object.keys(STICKERS).map(g => `<h4>${g}</h4><div class="grid">${STICKERS[g].map(s => `<button type="button" data-s="${s}">${s}</button>`).join('')}</div>`).join(''),
        q2 => q2.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) { it.v = b.dataset.s; redraw(); editItem(pk, n); } }));
      if ($('#crop', p)) $('#crop', p).onclick = () => cropPanel(decoTarget(pk, n));
      if ($('#opR', p)) $('#opR', p).oninput = e => { it.op = +e.target.value / 100; if (it.op >= 1) delete it.op; redraw(); };
      if ($('#flip', p)) $('#flip', p).onclick = e => { it.fl = it.fl ? 0 : 1; if (!it.fl) delete it.fl; e.target.classList.toggle('on', !!it.fl); redraw(); };
      if ($('#lsR', p)) $('#lsR', p).oninput = e => { it.ls = +e.target.value; redraw(); };
      if ($('#lhR', p)) $('#lhR', p).oninput = e => { it.lh = +e.target.value / 100; redraw(); };
      if ($('#noFill', p)) $('#noFill', p).onclick = () => { it.nf = !it.nf; if (it.nf && !+it.sw) { it.sw = 2; it.sc = it.sc || '#2a2233'; } redraw(); editItem(pk, n); };
      if ($('#toCut', p)) $('#toCut', p).onclick = () => cutter(it.v, (cut, ar) => { it.was = { f: it.f, cap: it.cap, crop: it.crop }; it.t = 'c'; it.cut = cut; it.ar = ar; it.o = 2; it.c = '#ffffff'; delete it.f; delete it.cap; delete it.crop; redraw(); editItem(pk, n); });
      if ($('#reCut', p)) $('#reCut', p).onclick = () => cutter(it.v, (cut, ar) => { it.cut = cut; it.ar = ar; redraw(); editItem(pk, n); }, it.cut);
      if ($('#unCut', p)) $('#unCut', p).onclick = () => { Object.assign(it, it.was || {}); it.t = 'p'; ['cut', 'ar', 'o', 'c', 'was'].forEach(k => delete it[k]); redraw(); editItem(pk, n); };
      $('#szR', p).oninput = e => { const k = +e.target.value / (+it.w || 20); if (it.fw != null) it.fw = +(it.fw * k).toFixed(2); it.w = +e.target.value; redraw(); };
      if ($('#thR', p)) $('#thR', p).oninput = e => { it.h = +e.target.value / 100; redraw(); };
      $('#roR', p).oninput = e => { it.r = +e.target.value; redraw(); };
      $('#ro0', p).onclick = () => { it.r = 0; $('#roR', p).value = 0; redraw(); };
      $('#sv', p).onclick = () => { closePanel(); };
      $('#dup', p).onclick = () => { const arr = DECO[pk].items, cp = JSON.parse(JSON.stringify(it)); cp.x = (+cp.x || 0) + 4; cp.y = (+cp.y || 0) + 4; arr.push(cp); n = arr.length - 1; drawDeco(paper); select(pk, n); save(pk); editItem(pk, n); };
      $('#back', p).onclick = () => { const arr = DECO[pk].items; arr.unshift(arr.splice(n, 1)[0]); n = 0; redraw(); };
      $('#front', p).onclick = () => { const arr = DECO[pk].items; arr.push(arr.splice(n, 1)[0]); n = arr.length - 1; redraw(); };
      $('#del', p).onclick = () => removeItem(pk, n);
    }, 'item');
  }
  const colorSet = it => it.t === 'n' ? NOTE_COLORS : it.t === 'c' ? ['#ffffff'].concat(COLORS) : it.t === 'h' ? SHAPE_COLORS : COLORS.concat(['#ffffff']);
  /* line an item up with the page edges or middle */
  function lineUp(pk, n, k) {
    const it = DECO[pk].items[n], paper = root.querySelector(`.paper[data-pk="${CSS.escape(pk)}"]`), el = paper && paper.querySelector(`.dk[data-n="${n}"]`); if (!el) return;
    const pw = paper.clientWidth, ph = paper.clientHeight, w = el.offsetWidth / pw * 100, h = el.offsetHeight / pw * 100, H = ph / pw * 100, m = 4;
    if (k === 'l') it.x = m; if (k === 'c') it.x = 50 - w / 2; if (k === 'r') it.x = 100 - m - w;
    if (k === 't') it.y = m; if (k === 'm') it.y = H / 2 - h / 2; if (k === 'b') it.y = H - m - h;
    it.x = +(+it.x).toFixed(2); it.y = +(+it.y).toFixed(2); drawDeco(paper); select(pk, n); save(pk);
  }
  /* quick Color / Font boxes from the floating toolbar */
  function quickColor(pk, n) {
    const it = DECO[pk].items[n], paper = root.querySelector(`.paper[data-pk="${CSS.escape(pk)}"]`), isLine = it.t === 'h' && (SHAPE_KINDS[it.k] || {}).line;
    const lbl = it.t === 'c' ? 'Outline color' : it.t === 'h' ? (isLine ? 'Line color' : 'Fill color') : it.t === 'n' ? 'Note color' : it.t === 'x' ? 'Text color' : 'Color';
    panel(lbl, swatches(colorSet(it), it.c, 'data-c') + (it.t === 'h' && !isLine ? `<h4>Outline color</h4>${swatches(COLORS.concat(['#ffffff']), it.sc, 'data-sc')}` : ''), p => {
      p.addEventListener('click', e => { const c = e.target.closest('[data-c]'), sc = e.target.closest('[data-sc]');
        if (c && c.getAttribute('data-c')) { it.c = c.getAttribute('data-c'); drawDeco(paper); select(pk, n); save(pk); }
        if (sc && sc.getAttribute('data-sc')) { it.sc = sc.getAttribute('data-sc'); if (!+it.sw) it.sw = 2; drawDeco(paper); select(pk, n); save(pk); } });
    }, 'color');
  }
  function quickFont(pk, n) {
    const it = DECO[pk].items[n], paper = root.querySelector(`.paper[data-pk="${CSS.escape(pk)}"]`);
    panel('Font', `<div class="fontList tall">${FONTS.map(([f, l]) => `<button type="button" class="${(it.f || 'Caveat') === f ? 'on' : ''}" data-font="${f}" style="font-family:'${f}'">${l}</button>`).join('')}</div>`, p => {
      p.addEventListener('click', e => { const b = e.target.closest('[data-font]'); if (!b) return; it.f = b.dataset.font; p.querySelectorAll('[data-font]').forEach(x => x.classList.toggle('on', x === b)); drawDeco(paper); select(pk, n); save(pk); });
    }, 'font');
  }
  function removeItem(pk, n) { histBreak();
    const paper = root.querySelector(`.paper[data-pk="${CSS.escape(pk)}"]`);
    DECO[pk].items.splice(n, 1); sel = null; closePanel(); drawDeco(paper); save(pk);
  }
  /* computer keyboard: Delete/Backspace removes the picked item, arrows nudge it */
  document.addEventListener('keydown', e => {
    if (!editing || !sel || MS || e.ctrlKey || e.metaKey || /input|textarea|select/i.test((document.activeElement || {}).tagName || '') || (document.activeElement || {}).isContentEditable) return;
    const it = sel.part ? null : DECO[sel.pk] && DECO[sel.pk].items[sel.n];
    if (sel.part) { const mv = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!mv) return; e.preventDefault();
      const pp = partPos(sel.pk, sel.part), st = e.shiftKey ? 3 : .5; pp.x = +((+pp.x || 0) + mv[0] * st).toFixed(2); pp.y = +((+pp.y || 0) + mv[1] * st).toFixed(2);
      const t = selTarget(); if (t) applyParts(t.paper); placeSel(); return save(sel.pk); }
    if (!it) return;
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); return removeItem(sel.pk, sel.n); }
    const mv = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!mv) return;
    e.preventDefault(); const step = e.shiftKey ? 3 : .5; it.x = +((+it.x || 0) + mv[0] * step).toFixed(2); it.y = +((+it.y || 0) + mv[1] * step).toFixed(2);
    const s = sel; drawDeco(root.querySelector(`.paper[data-pk="${CSS.escape(s.pk)}"]`)); select(s.pk, s.n); save(s.pk);
  });

  /* ---------- ✂️ crop & zoom (v3.4) ---------- */
  /* a target = one photo spot: the book cover, a recipe's photo, or a photo you added to a page */
  function coverTarget() { return { defShape: 'auto', cls: 'cimg', el: () => root.querySelector('.paper[data-pk="cover"] .cimg'),
    get: () => pageData('book').coverCrop, set: c => { if (c) pageData('book').coverCrop = c; else delete pageData('book').coverCrop; }, save: () => save('book') }; }
  function heroTarget(pk) { return { defShape: 'auto', cls: 'hero', el: () => root.querySelector(`.paper[data-pk="${CSS.escape(pk)}"] .hero`),
    get: () => pageData(pk).look.crop, set: c => { if (c) pageData(pk).look.crop = c; else delete pageData(pk).look.crop; }, save: () => save(pk) }; }
  function decoTarget(pk, n) { return { defShape: 'square', cls: '', back: () => editItem(pk, n), el: () => root.querySelector(`.paper[data-pk="${CSS.escape(pk)}"] .dk[data-n="${n}"] .cropbox`),
    get: () => DECO[pk].items[n].crop, set: c => { if (c) DECO[pk].items[n].crop = c; else delete DECO[pk].items[n].crop; }, save: () => save(pk) }; }
  function cropPanel(T) {
    const fresh = () => ({ x: 50, y: 50, z: 1, fit: 'cover', ar: T.defShape });
    const c = Object.assign(fresh(), T.get() || {}), el0 = T.el(); if (!el0) return;
    const p = panel('✂️ Crop &amp; zoom', `<p class="small">Drag the photo on the page to move it. Pinch (or the slider) to zoom. Tap anywhere off the photo when you’re done – it saves. Box in the way? Drag its ⠿ bar or tap ▁. Your original picture isn’t changed.</p>
      <h4>Show</h4><div class="opts"><button type="button" class="opt" data-fit="cover">Fill the frame</button><button type="button" class="opt" data-fit="contain">Whole photo</button></div>
      <h4>Frame shape</h4><div class="opts">${SHAPES.map(([k, l]) => `<button type="button" class="opt" data-ar="${k}">${l}</button>`).join('')}</div>
      <h4>Zoom</h4><input type="range" id="cz" min="1" max="4" step="0.01">
      <h4>Left ↔ Right</h4><input type="range" id="cx" min="0" max="100" step="0.5">
      <h4>Up ↕ Down</h4><input type="range" id="cy" min="0" max="100" step="0.5">
      <div class="row2"><button type="button" class="pri" id="ok">Done</button><button type="button" class="ghost" id="rst">↺ Reset</button>${T.back ? '<button type="button" class="ghost" id="bk">‹ Back</button>' : ''}</div>`, p => {
      p.classList.add('adj');
      p.addEventListener('click', e => { const f = e.target.closest('[data-fit]'), a = e.target.closest('[data-ar]');
        if (f) { c.fit = f.dataset.fit; sync(); } if (a) { c.ar = a.dataset.ar; sync(); } });
      $('#cz', p).oninput = e => { c.z = +e.target.value; sync(true); };
      $('#cx', p).oninput = e => { c.x = +e.target.value; sync(true); };
      $('#cy', p).oninput = e => { c.y = +e.target.value; sync(true); };
      $('#ok', p).onclick = () => T.back ? T.back() : closePanel();
      $('#rst', p).onclick = () => { Object.assign(c, fresh()); T.set(null); paint(); T.save(); controls(); };
      if ($('#bk', p)) $('#bk', p).onclick = () => T.back();
    });
    function paint() { const el = T.el(); if (!el) return; el.className = cropCls(c, T.defShape) + (T.cls ? ' ' + T.cls : '') + ' cropping'; el.setAttribute('style', cropVars(c, T.defShape)); const pp = el.closest('.paper'); if (pp) applyParts(pp); placeSel(); }
    function controls(fromSlider) {
      p.querySelectorAll('[data-fit]').forEach(b => b.classList.toggle('on', b.dataset.fit === c.fit));
      p.querySelectorAll('[data-ar]').forEach(b => b.classList.toggle('on', b.dataset.ar === c.ar));
      if (!fromSlider) { $('#cz', p).value = c.z; $('#cx', p).value = c.x; $('#cy', p).value = c.y; }
    }
    function sync(fromSlider) {
      c.x = +cnum(c.x, 50, 0, 100).toFixed(1); c.y = +cnum(c.y, 50, 0, 100).toFixed(1); c.z = +cnum(c.z, 1, 1, 4).toFixed(2);
      T.set(Object.assign({}, c)); paint(); controls(fromSlider); T.save();
    }
    CROP = { T, c, sync };
    paint(); controls();
    el0.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }
  /* drag to move, pinch or scroll-wheel to zoom – only on the photo being cropped */
  const ptrs = new Map(); let cdrag = null;
  const mid = m => { let x = 0, y = 0; m.forEach(v => { x += v.x; y += v.y; }); return { x: x / Math.max(1, m.size), y: y / Math.max(1, m.size) }; };
  const pdist = m => { const v = [...m.values()]; return v.length > 1 ? Math.hypot(v[0].x - v[1].x, v[0].y - v[1].y) : 0; };
  const onCrop = e => { if (!CROP) return null; const el = CROP.T.el(); return el && el.contains(e.target) ? el : null; };
  function cropBase(el) { const r = el.getBoundingClientRect(), c = CROP.c; cdrag = { el, w: r.width, h: r.height, x0: c.x, y0: c.y, z0: c.z, pts: new Map(ptrs), d0: pdist(ptrs) }; }
  document.addEventListener('pointerdown', e => {
    if (CROP && !onCrop(e) && !e.target.closest('.panel')) { closePanel(); return; } /* tapped off the photo → done + saved */
    const el = onCrop(e); if (!el) return;
    e.preventDefault(); e.stopImmediatePropagation();
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); cropBase(el);
  }, { capture: true, passive: false });
  document.addEventListener('pointermove', e => {
    if (!cdrag || !CROP || !ptrs.has(e.pointerId)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const a = mid(cdrag.pts), b = mid(ptrs), c = CROP.c;
    c.x = cdrag.x0 - (b.x - a.x) / cdrag.w * 100; c.y = cdrag.y0 - (b.y - a.y) / cdrag.h * 100;
    if (cdrag.d0 > 0 && ptrs.size > 1) c.z = cdrag.z0 * pdist(ptrs) / cdrag.d0;
    CROP.sync();
  }, { capture: true, passive: false });
  const cropUp = e => { if (!ptrs.has(e.pointerId)) return; ptrs.delete(e.pointerId); e.stopImmediatePropagation(); if (ptrs.size && CROP && cdrag) cropBase(cdrag.el); else cdrag = null; };
  document.addEventListener('pointerup', cropUp, true); document.addEventListener('pointercancel', cropUp, true);
  document.addEventListener('click', e => { if (onCrop(e)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  document.addEventListener('dblclick', e => { if (onCrop(e)) e.stopImmediatePropagation(); }, true);
  document.addEventListener('wheel', e => { if (!onCrop(e)) return; e.preventDefault(); CROP.c.z = CROP.c.z * (e.deltaY < 0 ? 1.08 : 1 / 1.08); CROP.sync(); }, { passive: false });

  /* ---------- ✂️ cut-out stickers (v3.7) ----------
     it.t 'c': v = picture, cut = traced shape "x,y x,y …" (0–1 across the picture), ar = shape box width/height, o = outline thickness 0–3, c = outline color */
  const OUTLINES = [[0, 'None'], [1, 'Thin'], [2, 'Medium'], [3, 'Thick']];
  const cutPts = s => String(s || '').trim().split(/\s+/).map(p => p.split(',').map(Number)).filter(p => p.length === 2 && isFinite(p[0]) && isFinite(p[1]));
  function cutBox(pts) { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x = Math.min(...xs), y = Math.min(...ys); return { x, y, w: Math.max(.01, Math.max(...xs) - x), h: Math.max(.01, Math.max(...ys) - y) }; }
  function outlineFilter(o, col) {
    const w = [0, 1.5, 3, 5][o == null ? 2 : +o] || 0, c = col || '#ffffff', sh = 'drop-shadow(0 2px 3px rgba(0,0,0,.28))';
    if (!w) return sh;
    return [0, 45, 90, 135, 180, 225, 270, 315].map(a => `drop-shadow(${(Math.cos(a * Math.PI / 180) * w).toFixed(2)}px ${(Math.sin(a * Math.PI / 180) * w).toFixed(2)}px 0 ${c})`).join(' ') + ' ' + sh;
  }
  function cutHtml(it) {
    const pts = cutPts(it.cut); if (pts.length < 3) return `<div class="cut"><img src="${esc(pic(it.v))}" alt="" referrerpolicy="no-referrer"></div>`;
    const b = cutBox(pts), poly = pts.map(([x, y]) => `${(x * 100).toFixed(2)}% ${(y * 100).toFixed(2)}%`).join(',');
    return `<div class="cut" style="aspect-ratio:${+(+it.ar || 1).toFixed(4)};filter:${esc(outlineFilter(it.o, it.c))}"><img src="${esc(pic(it.v))}" alt="" referrerpolicy="no-referrer" style="width:${(100 / b.w).toFixed(3)}%;left:${(-b.x / b.w * 100).toFixed(3)}%;top:${(-b.y / b.h * 100).toFixed(3)}%;clip-path:polygon(${poly});-webkit-clip-path:polygon(${poly})"></div>`;
  }
  /* full-screen tracer: draw around the part you want; done(cut, ar) */
  function cutter(src, done, old) {
    closePanel();
    const ov = document.createElement('div'); ov.className = 'cutter';
    ov.innerHTML = `<div class="cutTop"><b>✂️ Cut out a sticker</b><button type="button" class="ghost" data-cx="1">Cancel</button></div>
      <p class="cutTip">Trace around the part you want with your finger (or mouse). Lift to finish – rough is fine, a little outside the edge looks best.</p>
      <div class="cutStage"><img alt="" referrerpolicy="no-referrer"><canvas></canvas></div>
      <div class="cutBar"><button type="button" class="ghost" id="cRe">↺ Trace again</button><button type="button" class="pri" id="cOk" disabled>✓ Make sticker</button></div>`;
    document.body.appendChild(ov);
    const img = $('img', ov), cv = $('canvas', ov), stage = $('.cutStage', ov), ctx = cv.getContext('2d');
    let pts = cutPts(old), drawing = false, nat = { w: 1, h: 1 };
    const fit = () => {
      const r = img.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
      cv.style.left = img.offsetLeft + 'px'; cv.style.top = img.offsetTop + 'px'; cv.style.width = r.width + 'px'; cv.style.height = r.height + 'px'; cv.width = r.width * dpr; cv.height = r.height * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); draw();
    };
    function draw() {
      const W = cv.clientWidth, H = cv.clientHeight; ctx.clearRect(0, 0, W, H); if (pts.length < 2) return;
      ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x * W, y * H) : ctx.moveTo(x * W, y * H));
      if (!drawing) { ctx.closePath(); ctx.save(); ctx.fillStyle = 'rgba(20,12,35,.6)'; ctx.beginPath(); ctx.rect(0, 0, W, H); pts.forEach(([x, y], i) => i ? ctx.lineTo(x * W, y * H) : ctx.moveTo(x * W, y * H)); ctx.closePath(); ctx.fill('evenodd'); ctx.restore();
        ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x * W, y * H) : ctx.moveTo(x * W, y * H)); ctx.closePath(); }
      ctx.lineJoin = ctx.lineCap = 'round'; ctx.lineWidth = 6; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.lineWidth = 2; ctx.strokeStyle = '#8f73d1'; ctx.stroke();
    }
    const at = e => { const r = cv.getBoundingClientRect(); return [Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))]; };
    cv.addEventListener('pointerdown', e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); drawing = true; pts = [at(e)]; $('#cOk', ov).disabled = true; draw(); });
    cv.addEventListener('pointermove', e => { if (!drawing) return; e.preventDefault(); const p = at(e), l = pts[pts.length - 1]; if (Math.hypot((p[0] - l[0]) * nat.w, (p[1] - l[1]) * nat.h) > Math.max(nat.w, nat.h) * .006) { pts.push(p); draw(); } });
    const up = () => { if (!drawing) return; drawing = false; pts = simplify(pts); $('#cOk', ov).disabled = pts.length < 3; draw(); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    img.onload = () => { nat = { w: img.naturalWidth || 1, h: img.naturalHeight || 1 }; fit(); $('#cOk', ov).disabled = pts.length < 3; };
    img.onerror = () => { $('.cutTip', ov).textContent = 'Couldn’t load that picture.'; };
    img.src = pic(src);
    const onR = () => requestAnimationFrame(fit); window.addEventListener('resize', onR);
    const close = () => { window.removeEventListener('resize', onR); ov.remove(); };
    ov.addEventListener('click', e => { if (e.target.closest('[data-cx]')) close(); });
    $('#cRe', ov).onclick = () => { pts = []; $('#cOk', ov).disabled = true; draw(); };
    $('#cOk', ov).onclick = () => { if (pts.length < 3) return; const b = cutBox(pts); close();
      done(pts.map(([x, y]) => x.toFixed(4) + ',' + y.toFixed(4)).join(' '), +((b.w * nat.w) / (b.h * nat.h)).toFixed(4)); };
  }
  /* keep the shape light: drop points closer than ~0.7% apart, at most ~160 points */
  function simplify(pts) {
    if (pts.length < 3) return pts;
    let out = [pts[0]]; pts.forEach(p => { const l = out[out.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > .007) out.push(p); });
    while (out.length > 160) out = out.filter((_, i) => i % 2 === 0);
    return out;
  }
  /* new cut-out from a picture → added to this page */
  function addCutout(src) { const pk = curPaper().dataset.pk;
    cutter(src, (cut, ar) => { addItem({ t: 'c', v: src, cut, ar, o: 2, c: '#ffffff', w: 30 }); editItem(pk, pageData(pk).items.length - 1); }); }
  async function shrink(file) {
    return new Promise((ok, no) => { const img = new Image(); img.onload = () => { const s = Math.min(1, 1400 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = img.width * s; c.height = img.height * s; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', .85)); }; img.onerror = no; img.src = URL.createObjectURL(file); });
  }

  /* ---------- photos → this site's GitHub repository (v4.9) ----------
     A photo is made smaller on the device, then saved as a file in photos/YYYY-MM/ of the repository (cap136/cookbook).
     The page keeps its raw.githubusercontent.com link, which works right away and on every device. Nothing goes to Google Drive.
     The GitHub key stays on this device only (localStorage cb.ghToken). */
  const ghRepo = () => { const c = (window.COOKBOOK_CONFIG || {}).repo; if (c) return c;
    const h = location.hostname.match(/^([^.]+)\.github\.io$/i), p = location.pathname.split('/').filter(Boolean)[0];
    return h && p && !/\.html?$/i.test(p) ? h[1] + '/' + p : 'cap136/cookbook'; };
  const lsGet = k => { try { const v = localStorage.getItem(k) || ''; try { const j = JSON.parse(v); return typeof j === 'string' ? j : v; } catch (e) { return v; } } catch (e) { return ''; } };
  const ghHead = tok => ({ Authorization: 'Bearer ' + tok, Accept: 'application/vnd.github+json' });
  async function ghCanWrite(tok) {
    if (!tok) return false;
    try { const r = await fetch('https://api.github.com/repos/' + ghRepo(), { headers: ghHead(tok) }); if (!r.ok) return false; const j = await r.json(); return !!(j.permissions && j.permissions.push); } catch (e) { return false; }
  }
  /* the key to use: this site's own, or Teacher Dash's if it can write to this repository; otherwise ask to connect */
  async function ghToken() {
    const own = lsGet('cb.ghToken'); if (own) return own;
    const td = lsGet('td:ghToken'); if (td && await ghCanWrite(td)) { try { localStorage.setItem('cb.ghToken', td); } catch (e) {} return td; }
    return ghConnect();   /* waits until you connect, then the photo carries on saving */
  }
  async function ghUpload(dataUrl, name, again) {
    const tok = await ghToken(), d = new Date();
    const slug = String(name || 'photo').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30) || 'photo';
    const path = `photos/${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}/${Date.now().toString(36)}-${slug}.jpg`;
    const r = await fetch(`https://api.github.com/repos/${ghRepo()}/contents/${path}`, { method: 'PUT', headers: ghHead(tok),
      body: JSON.stringify({ message: 'Cookbook photo: ' + slug, content: String(dataUrl).split(',')[1] }) });
    if ((r.status === 401 || r.status === 403 || r.status === 404) && !again) { try { localStorage.removeItem('cb.ghToken'); } catch (e) {} await ghConnect('That GitHub key can’t save to ' + ghRepo() + ' anymore. Make a new one below.'); return ghUpload(dataUrl, name, true); }
    if (!r.ok) throw new Error('GitHub didn’t save it (' + r.status + '). Try again in a minute.');
    return (await r.json()).content.download_url;
  }
  function ghConnect(why) {
    const has = !!lsGet('cb.ghToken'); let done; const waiting = new Promise(ok => { done = ok; });
    panel('Save photos to GitHub', `${why ? `<p class="small"><b>${esc(why)}</b></p>` : ''}
      <p class="small">Photos you add save in your cookbook site's GitHub (<b>${esc(ghRepo())}</b>), not Google Drive – the same way Visuals Studio keeps pictures. Connect once on each device.</p>
      ${has ? '<p class="small">This device is connected.</p><div class="row2"><button type="button" class="ghost" id="ghOff">Disconnect this device</button></div><h4>Use a different key</h4>' : `
      <ol class="small ghSteps"><li>Tap <b>Make a key on GitHub</b>. A new tab opens with the note and the <b>public_repo</b> box already filled in.</li>
      <li>Under <b>Expiration</b>, pick <b>No expiration</b> (or a date – you'd redo this then).</li>
      <li>Scroll to the bottom, tap <b>Generate token</b>, then tap the copy button next to the long code that starts with <b>ghp_</b>.</li>
      <li>Come back here, paste it in the box, and tap <b>Connect</b>.</li></ol>
      <div class="row2"><a class="ghost" href="https://github.com/settings/tokens/new?scopes=public_repo&amp;description=Cookbook%20photos" target="_blank" rel="noopener">Make a key on GitHub</a></div>`}
      <div class="row2"><input type="password" id="ghT" placeholder="Paste the key (ghp_…)" autocomplete="off" style="flex:1"><button type="button" class="pri" id="ghC">Connect</button></div>
      <div class="small" id="ghS"></div>`, p => {
      $('#ghC', p).onclick = async () => {
        const t = $('#ghT', p).value.trim(), s = $('#ghS', p); if (!t) { s.textContent = 'Paste the key first.'; return; }
        s.textContent = 'Checking…';
        if (!(await ghCanWrite(t))) { s.textContent = 'That key can’t save to ' + ghRepo() + '. Check that public_repo was ticked, then try again.'; return; }
        try { localStorage.setItem('cb.ghToken', t); } catch (e) {}
        closePanel(); toast('GitHub connected ✓'); done(t);
      };
      if ($('#ghOff', p)) $('#ghOff', p).onclick = () => { try { localStorage.removeItem('cb.ghToken'); } catch (e) {} closePanel(); toast('Disconnected'); };
    });
    return waiting;
  }

  /* ---------- 🖼️ image library (Home Hub → 'Cookbook Images' tab + 📷 Cookbook Images folder) ---------- */
  let LIB = null, libTags = [], libFilter = new Set(), libQ = '', libHidden = false;
  async function loadLib(force) {
    if (LIB && !force) return LIB;
    const d = await api('imgList', force ? { sync: true } : {});
    LIB = d.images || []; libTags = d.tags || []; LIB.folder = d.folder || ''; return LIB;
  }
  const libThumb = i => i.thumb || pic(i.url);
  function libShown() {
    const q2 = libQ.toLowerCase();
    return (LIB || []).filter(i => (libHidden || !i.hidden)
      && (!q2 || [i.name, i.tags, i.recipe, i.source].join(' ').toLowerCase().includes(q2))
      && [...libFilter].every(t => list(i.tags).some(x => x.toLowerCase() === t.toLowerCase())))
      .sort((a, b) => String(b.added).localeCompare(String(a.added)) || String(a.name).localeCompare(b.name));
  }
  const usedTags = () => { const s = new Set(); (LIB || []).forEach(i => list(i.tags).forEach(t => s.add(t))); return [...s].sort((a, b) => a.localeCompare(b)); };
  function libBody(manage) {
    const tg = usedTags();
    return `<div class="row2" style="margin-top:0"><input type="text" id="libQ" placeholder="🔍 Search pictures, tags, recipes" value="${esc(libQ)}" style="flex:1"></div>
      ${tg.length ? `<div class="opts libTags">${tg.map(t => `<button type="button" class="opt${libFilter.has(t) ? ' on' : ''}" data-ft="${esc(t)}">${esc(t)}</button>`).join('')}</div>` : ''}
      <div class="libGrid">${libShown().map(i => `<button type="button" class="libItem${i.hidden ? ' hid' : ''}" data-img="${esc(i.id)}" title="${esc(i.name)}"><img src="${esc(libThumb(i))}" alt="" loading="lazy" referrerpolicy="no-referrer"><span>${esc(i.name || '')}</span></button>`).join('') || '<p class="small" style="grid-column:1/-1">No pictures match. Upload one (it saves to your cookbook’s GitHub), or drop photos in your 📷 Cookbook Images folder.</p>'}</div>
      <div class="row2"><label class="ghost libUp">⬆️ Upload<input type="file" id="libFile" accept="image/*" multiple hidden></label><button type="button" class="ghost" id="libLink">🔗 Add a link</button>
      <button type="button" class="ghost" id="libSync">🔄 Check folder</button><button type="button" class="ghost" id="libGrab">✨ Grab recipe pictures</button>
      ${manage ? `<button type="button" class="ghost" id="libHid">${libHidden ? '🙈 Hide hidden' : '👀 Show hidden'}</button>` : ''}${LIB && LIB.folder ? `<a class="ghost" href="${esc(LIB.folder)}" target="_blank" rel="noopener">📂 Folder</a>` : ''}</div><div class="small" id="libSt"></div>`;
  }
  /* wire search, tag filter, upload, sync; onPick(img) when a picture is tapped */
  function wireLib(host, onPick, rerender) {
    const st = t => { const s = $('#libSt', host); if (s) s.textContent = t; };
    const q2 = $('#libQ', host); if (q2) q2.oninput = () => { libQ = q2.value; const at = q2.selectionStart; rerender(); const n = $('#libQ'); if (n) { n.focus(); n.setSelectionRange(at, at); } };
    host.onclick = async e => {
      const ft = e.target.closest('[data-ft]'), it = e.target.closest('[data-img]');
      if (ft) { const t = ft.dataset.ft; libFilter.has(t) ? libFilter.delete(t) : libFilter.add(t); return rerender(); }
      if (it) return onPick(LIB.find(i => i.id === it.dataset.img));
      if (e.target.closest('#libSync')) { st('Checking your folder + recipe pictures…'); try { await loadLib(true); rerender(); } catch (er) { st('Couldn’t check: ' + er.message); } }
      if (e.target.closest('#libGrab')) { st('Looking up pictures for recipe links (up to 8 at a time)…'); try { const d = await api('imgGrab'); LIB = d.images; libTags = d.tags; LIB.folder = d.folder; rerender(); st('Found ' + d.grabbed + ' recipe picture' + (d.grabbed === 1 ? '' : 's') + '.'); } catch (er) { st('Couldn’t: ' + er.message); } }
      if (e.target.closest('#libHid')) { libHidden = !libHidden; rerender(); }
      if (e.target.closest('#libLink')) { const u = prompt('Paste a picture link (https://…)'); if (!u) return; const n = prompt('Name for this picture?', '') || 'Picture';
        try { const d = await api('imgAddLink', { url: u.trim(), name: n, tags: [...libFilter].join(', ') }); if (!d.already) LIB.unshift(d.image); rerender(); } catch (er) { st('Couldn’t add it: ' + er.message); } }
    };
    const f = $('#libFile', host); if (f) f.onchange = async () => {
      const files = [...f.files]; let n = 0;
      for (const file of files) { st(`Uploading ${++n} of ${files.length}…`);
        try { const nm = file.name.replace(/\.[a-z0-9]+$/i, ''), url = await ghUpload(await shrink(file), nm);
          const d = await api('imgAddLink', { url, name: nm, tags: [...libFilter].join(', ') }); if (!d.already) LIB.unshift(d.image); }
        catch (er) { if (er.gh) return; st('Couldn’t upload ' + file.name + ': ' + er.message); return; } }
      rerender(); st(files.length + ' picture' + (files.length === 1 ? '' : 's') + ' added' + (libFilter.size ? ' with the tags you picked' : '') + '.');
    };
  }
  /* inside a book (✏️ Decorate → 🖼️ Library): add to page / recipe photo / cover */
  async function openLibrary() {
    panel('🖼️ Image library', '<p class="small">Loading your pictures…</p>');
    try { await loadLib(); } catch (e) { return panel('🖼️ Image library', `<p class="small">Couldn’t open the library: ${esc(e.message)}<br>In Home Hub run <b>setupCookbookImages</b> once, then redeploy.</p>`); }
    const draw = () => { const p = panel('🖼️ Image library', libBody(false)); p.classList.add('tall'); wireLib(p, pickInBook, draw); };
    draw();
  }
  let CUTPICK = false;
  function pickInBook(img) {
    if (!img) return;
    if (CUTPICK) { CUTPICK = false; return addCutout(img.url); }
    const pk = curPaper().dataset.pk, rid = pk.startsWith('r:') ? pk.slice(2) : '', r = rid && D.recipes.find(x => x.id === rid);
    let fr = 'polaroid';
    panel('🖼️ ' + esc(img.name || 'Picture'), `<img class="libBig" src="${esc(libThumb(img))}" alt="" referrerpolicy="no-referrer">
      <h4>Put it on this page</h4><div class="opts">${[['polaroid', 'Polaroid'], ['tape', 'Taped'], ['plain', 'Plain'], ['round', 'Circle']].map(([v, l]) => `<button type="button" class="opt${v === fr ? ' on' : ''}" data-f="${v}">${l}</button>`).join('')}</div>
      <input type="text" id="cap" placeholder="Caption (polaroid)" style="margin-top:8px">
      <div class="row2"><button type="button" class="pri" id="addP">📷 Add to this page</button><button type="button" class="ghost" id="addC">🧁 Cut out as a sticker</button>
      ${r ? `<button type="button" class="ghost" id="useR">🍽️ Use as “${esc(r.name)}” photo</button>` : ''}
      ${pk === 'cover' ? '<button type="button" class="ghost" id="useC">📕 Use as the book cover</button>' : ''}
      <button type="button" class="ghost" id="back">‹ Library</button></div><div class="small" id="pst"></div>`, p => {
      p.addEventListener('click', e => { const a = e.target.closest('[data-f]'); if (a) { fr = a.dataset.f; p.querySelectorAll('[data-f]').forEach(x => x.classList.toggle('on', x === a)); } });
      $('#addP', p).onclick = () => addItem({ t: 'p', v: img.url, f: fr, cap: $('#cap', p).value.trim(), w: 36 });
      $('#back', p).onclick = openLibrary;
      $('#addC', p).onclick = () => addCutout(img.url);
      const use = async (kind, id, done) => { $('#pst', p).textContent = 'Saving…';
        try { await api('imgUse', { kind, id, url: img.url }); done(); const at = cur; closePanel(); renderBook(at); } catch (e) { $('#pst', p).textContent = 'Didn’t save: ' + e.message; } };
      if ($('#useR', p)) $('#useR', p).onclick = () => use('recipe', r.id, () => { r.photo = img.url; });
      if ($('#useC', p)) $('#useC', p).onclick = () => use('cover', BOOK.id, () => { BOOK.cover = img.url; });
    });
  }
  /* from the shelf: browse, tag, rename, hide, remove */
  async function libraryPage() {
    document.documentElement.removeAttribute('style');
    msg('🖼️', 'Your image library', '<span class="spin" style="display:block"></span>');
    try { await loadLib(); } catch (e) { return msg('🖼️', 'Image library isn’t set up yet', 'In the Home Hub sheet: Extensions → Apps Script → run <b>setupCookbookImages</b> once, then redeploy as a new version. (' + esc(e.message) + ')'); }
    const draw = () => {
      document.body.innerHTML = `<div class="shelfPage libPage"><button type="button" class="ghost" id="toShelf">‹ Shelf</button><h1>🖼️ Image library</h1>
        <p class="sub">Every picture for your cookbooks: your 📷 Cookbook Images folder, uploads, and recipe link pictures. Tap one to name and tag it. In a book, ✏️ Decorate → 🖼️ Library puts them on pages, recipes and covers.</p>
        <div class="libBox">${libBody(true)}</div></div>`;
      $('#toShelf').onclick = () => { history.pushState(null, '', location.pathname); shelf(); };
      wireLib($('.libBox'), editImage, draw);
    };
    draw();
  }
  function editImage(img) {
    if (!img) return;
    const tags = new Set(list(img.tags)), all = () => [...new Set(libTags.concat(usedTags()).concat([...tags]))].sort((a, b) => a.localeCompare(b));
    const chips = () => all().map(t => `<button type="button" class="opt${tags.has(t) ? ' on' : ''}" data-tg="${esc(t)}">${esc(t)}</button>`).join('');
    panel('✎ Picture', `<img class="libBig" src="${esc(libThumb(img))}" alt="" referrerpolicy="no-referrer"><h4>Name</h4><input type="text" id="nm" value="${esc(img.name || '')}">
      <h4>Tags <span style="text-transform:none;letter-spacing:0">(tap to pick – lit up = on this picture)</span></h4><div class="opts" id="tgs">${chips()}</div>
      <div class="row2"><input type="text" id="newT" placeholder="New tag" style="flex:1"><button type="button" class="ghost" id="addT">+ Tag</button></div>
      <p class="small">From: ${esc(img.source || '')}${img.recipe ? ' · Recipe: ' + esc(img.recipe) : ''}</p>
      <div class="row2"><button type="button" class="pri" id="sv">Save</button><button type="button" class="ghost" id="hd">${img.hidden ? '👀 Show again' : '🙈 Hide'}</button>
      ${img.fileId && /Drive|Upload/.test(img.source) ? '<button type="button" class="ghost" id="del">🗑️ Delete</button>' : ''}<a class="ghost" href="${esc(img.url)}" target="_blank" rel="noopener">Open</a></div><div class="small" id="pst"></div>`, p => {
      const tg = $('#tgs', p);
      tg.onclick = e => { const b = e.target.closest('[data-tg]'); if (!b) return; const t = b.dataset.tg; tags.has(t) ? tags.delete(t) : tags.add(t); b.classList.toggle('on', tags.has(t)); };
      $('#addT', p).onclick = () => { const v = $('#newT', p).value.trim(); if (!v) return;
        const ex = all().find(t => t.toLowerCase() === v.toLowerCase()); tags.add(ex || v); $('#newT', p).value = ''; tg.innerHTML = chips();
        $('#pst', p).textContent = ex ? `“${ex}” already exists – picked it.` : ''; };
      const saveImg = async patch => { $('#pst', p).textContent = 'Saving…';
        try { const d = await api('imgSave', { image: Object.assign({ id: img.id }, patch) }); Object.assign(img, d.image); closePanel(); libraryPage(); } catch (e) { $('#pst', p).textContent = 'Didn’t save: ' + e.message; } };
      $('#sv', p).onclick = () => saveImg({ name: $('#nm', p).value.trim(), tags: [...tags].join(', ') });
      $('#hd', p).onclick = () => saveImg({ hidden: !img.hidden });
      if ($('#del', p)) $('#del', p).onclick = async () => {
        if (!confirm('Delete this picture? Its file goes to your Drive trash (you can restore it there for 30 days). Pages already using it will show a blank spot.')) return;
        try { await api('imgDelete', { id: img.id, trash: true }); LIB = LIB.filter(i => i.id !== img.id); closePanel(); libraryPage(); } catch (e) { $('#pst', p).textContent = 'Couldn’t delete: ' + e.message; } };
    });
  }

  /* ---------- clicks in the reader ---------- */
  async function onClick(e) {
    const t = e.target;
    if (editing && t.closest('.paper a')) { e.preventDefault(); return; }
    if (t.closest('[data-print]')) { deselect(); return window.print(); }
    if (t.closest('.bkPrev')) return go(cur - 1);
    if (t.closest('.bkNext')) return go(cur + 1);
    if (t.closest('[data-home]')) { closePanel(); editing = false; history.pushState(null, '', location.pathname); return shelf(); }
    if (t.closest('[data-edit]')) { const at = cur; editing = !editing; deselect(); closePanel(); return renderBook(at); }
    if (t.closest('[data-share]')) return shareBook();
    const g = t.closest('[data-go]'); if (g && !editing) return go(+g.dataset.go);
    if (t.closest('[data-undo]')) return undo();
    if (t.closest('[data-redo]')) return undo(true);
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
    if (KEY && data.owner) keepCover(data);
    SNAP = {}; Object.keys(DECO).forEach(k => SNAP[k] = snapOf(k)); HIST.length = REDO.length = 0;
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
  /* ---------- shelf covers (v5.0): a small copy of each book's real cover page ---------- */
  const COV = id => 'cb.cov.' + id;
  function keepCover(data) {
    const d = data.deco || {}, slim = { book: data.book, deco: { book: d.book || '', cover: d.cover || '' } };
    try { localStorage.setItem(COV(data.book.id), JSON.stringify(slim)); } catch (e) {}
    return slim;
  }
  /* draws the cover page into a shelf book with the same code the reader uses (the page is laid out 640 wide, then shrunk to fit) */
  /* only a cover you've worked on replaces the plain color + emoji book: decorations, a page look, or a cover photo */
  const designed = slim => { const c = parse(slim.deco.cover, null); return !!(slim.book.cover || (c && ((c.items && c.items.length) || (c.look && Object.keys(c.look).length)))); };
  function drawMini(btn, slim, count) {
    if (!designed(slim)) { const o = btn.querySelector('.sbMini'); if (o) o.remove(); btn.classList.remove('hasMini'); return; }
    const keep = [D, BOOK, DECO, THEME, sel, MS, root];
    try {
      BOOK = slim.book; DECO = {}; ['book', 'cover'].forEach(k => { if (slim.deco[k]) DECO[k] = parse(slim.deco[k], { items: [], look: {} }); });
      THEME = themeOf(DECO.book); sel = null; MS = null; root = null;
      const th = THEME, emo = BOOK.emoji || th.e || '📖';
      const box = document.createElement('div'); box.className = 'sbMini';
      box.innerHTML = `<div class="paper cover ${paperClass('cover')}" data-pk="cover" data-hide="${esc(hiddenParts('cover').join(' '))}" style="${pageTint('cover')};--pw:640px;--bg:${esc(th.bg)};--ink:${esc(th.ink)};--accent:${esc(th.accent)};--font:'${esc(th.font)}', Georgia, serif;--head:'${esc(th.head)}', Georgia, serif;color:${esc(th.ink)}">${coverHtml(BOOK, emo, count)}<div class="deco"></div></div>`;
      const old = btn.querySelector('.sbMini'); if (old) old.replaceWith(box); else btn.prepend(box);
      btn.classList.add('hasMini'); fitMini(btn);
      drawDeco(box.querySelector('.paper'));
    } catch (e) { console.warn('cover', e); }
    finally { [D, BOOK, DECO, THEME, sel, MS, root] = keep; }
  }
  const fitMini = btn => { const w = btn.clientWidth; if (w) btn.style.setProperty('--sc', (w / 640).toFixed(5)); };
  const fitMinis = () => document.querySelectorAll('.sbook.hasMini').forEach(fitMini);
  window.addEventListener('resize', () => requestAnimationFrame(fitMinis));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => document.querySelectorAll('.sbMini [data-bcfg]').forEach(layoutBend));
  async function shelfCovers(books) {
    books.forEach(b => { const btn = document.querySelector(`.sbook[data-b="${CSS.escape(b.id)}"]`), c = btn && parse((() => { try { return localStorage.getItem(COV(b.id)); } catch (e) { return ''; } })(), null);
      if (c && c.book) drawMini(btn, c, b.count); });
    await Promise.all(books.map(async b => {
      try { const data = await api('bookData', { id: b.id }), slim = keepCover(data), btn = document.querySelector(`.sbook[data-b="${CSS.escape(b.id)}"]`); if (btn) drawMini(btn, slim, b.count); }
      catch (e) {}
    }));
  }
  async function shelf() {
    document.documentElement.removeAttribute('style');
    msg('📚', 'Your cookbooks', '<span class="spin" style="display:block"></span>');
    let books;
    try { books = await api('bookList'); } catch (e) { return msg('🔑', 'Open this from Home Hub', 'In Home Hub go to Kitchen → 📚 Cookbooks → ✨ Scrapbook. That signs this device in so you can decorate.'); }
    books = books.filter(b => !b.hidden).sort((a, b) => (+a.order || 99) - (+b.order || 99));
    document.body.innerHTML = `<div class="shelfPage"><h1>📚 Your cookbooks</h1><p class="sub">Tap a book to read it, then ✏️ Decorate to scrapbook it. Only you can decorate on this device.</p>
      <div class="shelf">${books.map(b => { const th = themeOf(parse(b.theme, {}));
        return `<button type="button" class="sbook" data-b="${esc(b.id)}" style="background:${esc(b.color || '#ece4fb')};--head:'${esc(th.head)}'">${b.cover ? `<img src="${esc(pic(b.cover))}" alt="" referrerpolicy="no-referrer" style="${shelfCrop(th.coverCrop)}" onerror="this.remove()">` : ''}
        <span class="t">${esc(b.name)}</span>${b.cover ? '<span></span>' : `<span class="e">${esc(b.emoji || th.e)}</span>`}<span class="m">${b.count} recipe${b.count === 1 ? '' : 's'}${b.shared ? ' · 🔗' : ''}</span>${b.shared ? '<span class="lk" title="Shared link is on">🔗</span>' : ''}</button>`; }).join('')}</div>
      <p class="sub" style="margin-top:16px">New books, recipes and sections are made in Home Hub. 🔗 = shared link is on.</p>
      <p><button type="button" class="ghost" data-lib="1">🖼️ Image library</button></p></div>`;
    shelfCovers(books);
    document.body.onclick = e => { if (e.target.closest('[data-lib]')) { document.body.onclick = null; history.pushState(null, '', '?lib=1'); return libraryPage(); } const b = e.target.closest('[data-b]'); if (b) { document.body.onclick = null; history.pushState(null, '', '?b=' + encodeURIComponent(b.dataset.b)); openOwner(b.dataset.b); } };
  }
  window.addEventListener('popstate', () => start());
  function start() {
    const p = new URLSearchParams(location.search), b = p.get('b') || p.get('book'), t = p.get('t');
    if (!API) return msg('⚙️', 'Almost ready', 'This cookbook site isn’t connected to Home Hub yet (config.js).');
    if (KEY && p.get('lib')) return libraryPage();
    if (KEY && b) return openOwner(b);
    if (b && t) return openShared(b, t);
    if (KEY) return shelf();
    msg('📚', 'Home Hub Cookbooks', 'Open a cookbook link someone shared with you from Home Hub.');
  }
  start();
})();

/* Caitlin Handwriting: her own font, in fonts/ */
;(()=>{const s=document.currentScript,st=document.createElement("style");st.textContent='@font-face{font-family:"Caitlin Handwriting";font-display:swap;src:url("'+new URL("fonts/caitlin-handwriting.woff2",(s&&s.src)||location.href).href+'") format("woff2")}';document.head.appendChild(st)})();
