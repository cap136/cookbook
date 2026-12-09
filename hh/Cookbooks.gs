/**
 * HOME HUB – Cookbooks (add-on file, v1.4 · Dec 9, 2026)
 * v1.4: rename from the cookbook site – bookPatch (book name / emoji / welcome page, rename a section) and recipeRename; saved straight to the tabs.
 * v1.3: hands img… actions to CookbookImages.gs (the cookbook image library).
 * v1.2: scrapbook – 'Cookbook Decor' tab holds each page's stickers, tape, photos, notes, text and page look (+ the book theme, page 'book').
 *       Decorating happens on the cookbook site (cap136/cookbook) with the app key; shared links show it read-only.
 * v1.1: ?book=ID&t=KEY&format=json for the GitHub cookbook site; share links use Settings → 'Cookbook site' when it's filled in.
 * Lives next to Code.gs in the Home Hub Apps Script project. Needs the HTML file "BookReader".
 *
 * Kitchen → 📚 Cookbooks in the app: a bookshelf of virtual cookbooks.
 *  - Open a book and swipe through it like a real cookbook: cover, welcome/story page, contents, section pages, one recipe per page.
 *  - One recipe can be in many books (📚 Books on any recipe). Books can have sections (Breakfast, Mains, Desserts…).
 *  - Smart books fill themselves (a tag, a category, a star rating, never cooked yet, quick recipes…).
 *  - Cover photo, color + emoji, welcome/story page. 🖨️ Print or Save as PDF (one page per sheet).
 *  - 🔗 Share a read-only link to one book (family can read and print it, nothing else). Turn the link off any time.
 * Tabs: "Cookbooks" (one row per book) and "Cookbook Recipes" (which recipe is in which book + section).
 * loadStarterCookbooks() – one time: Family Favorites, Weeknight Dinners, Holiday & Special, Sweets & Treats (smart), To Try (smart).
 */

T.books = {
  sheet: 'Cookbooks', fields: 'id name emoji color cover intro sections smart order:n hidden:b shareKey:t notes', lazy: true,
  head: ['Book ID', 'Cookbook', 'Emoji', 'Color', 'Cover photo link', 'Welcome / story page', 'Sections (in order, commas)', 'Fills itself with (smart rule)', 'Order', 'Hidden', 'Share key (blank = not shared)', 'Notes']
};
T.bookItems = {
  sheet: 'Cookbook Recipes', fields: 'id bookId recipeId recipe section order:n note', lazy: true,
  head: ['Row ID', 'Book ID', 'Recipe ID', 'Recipe', 'Section', 'Order', 'Note on this page']
};
T.bookDeco = {
  sheet: 'Cookbook Decor', fields: 'id bookId page data:t updated:d', lazy: true,
  head: ['Row ID', 'Book ID', 'Page (book = theme)', 'Decorations (JSON – edit on the cookbook site)', 'Updated']
};
T.bookDeco.spec = parseSpec_(T.bookDeco.fields);
T.books.spec = parseSpec_(T.books.fields);
T.bookItems.spec = parseSpec_(T.bookItems.fields);

function cookbookRoute_(r) {
  switch (r.action) {
    case 'bookSave': return withLock_(() => bookSave_(r.book, r.items));
    case 'bookSet': return withLock_(() => bookSet_(r.recipeId, r.items || []));
    case 'bookDelete': return withLock_(() => bookDelete_(r.id));
    case 'bookShare': return withLock_(() => bookShare_(r.id, r.off));
    case 'bookList': return bookList_();
    case 'bookData': { const d = bookPublicData_(r.id, '', true); if (!d.ok) throw new Error('That book is gone'); return d; }
    case 'bookDecoSave': return withLock_(() => bookDecoSave_(r.bookId, r.page, r.data));
    case 'bookPatch': return withLock_(() => bookPatch_(r.id, r.patch || {}));
    case 'recipeRename': return withLock_(() => recipeRename_(r.id, r.name));
    case 'bookStarter': return withLock_(() => { bookStarters_(); return { books: read_(T.books), bookItems: read_(T.bookItems) }; });
  }
  if (/^img/.test(String(r.action || '')) && typeof imageRoute_ === 'function') return imageRoute_(r); // v1.3
  return undefined;
}

const bkList_ = s => String(s || '').split(/\s*[,\n]\s*/).map(x => x.trim()).filter(Boolean);
function bkRecipeName_(id) { const r = read_(T.recipes).find(x => x.id === id); return r ? r.name : ''; }

/** save a book; items (optional) = the full list of [{recipeId, section, note}] in page order */
function bookSave_(book, items) {
  book = Object.assign({}, book);
  book.sections = bkList_(book.sections).join(', ');
  if (!book.id && (book.order === '' || book.order == null)) book.order = read_(T.books).length + 1;
  const saved = upsert_(T.books, [book])[0];
  if (Array.isArray(items)) {
    const old = read_(T.bookItems).filter(i => i.bookId === saved.id), byR = {};
    old.forEach(i => byR[i.recipeId] = i);
    const want = new Set(items.map(i => i.recipeId));
    const gone = old.filter(i => !want.has(i.recipeId)).map(i => i.id);
    if (gone.length) removeIds_(T.bookItems, gone);
    const names = {}; read_(T.recipes).forEach(r => names[r.id] = r.name);
    const rows = items.filter(i => names[i.recipeId]).map((i, n) => Object.assign({}, byR[i.recipeId] || { id: '' },
      { bookId: saved.id, recipeId: i.recipeId, recipe: names[i.recipeId], section: i.section || '', order: n + 1, note: i.note !== undefined ? i.note : (byR[i.recipeId] || {}).note || '' }));
    if (rows.length) upsert_(T.bookItems, rows);
  }
  return { book: saved, bookItems: read_(T.bookItems) };
}
/** put one recipe in these books (and take it out of the others): items = [{bookId, section}] */
function bookSet_(recipeId, items) {
  const name = bkRecipeName_(recipeId); if (!name) throw new Error('That recipe is gone – pull to refresh.');
  const all = read_(T.bookItems), mine = all.filter(i => i.recipeId === recipeId), want = {};
  items.forEach(i => want[i.bookId] = i);
  const gone = mine.filter(i => !want[i.bookId]).map(i => i.id);
  if (gone.length) removeIds_(T.bookItems, gone);
  const rows = items.map(i => {
    const was = mine.find(x => x.bookId === i.bookId);
    const max = Math.max(0, ...all.filter(x => x.bookId === i.bookId).map(x => +x.order || 0));
    return Object.assign({}, was || { id: '', note: '', order: max + 1 }, { bookId: i.bookId, recipeId, recipe: name, section: i.section || '' });
  });
  if (rows.length) upsert_(T.bookItems, rows);
  return { bookItems: read_(T.bookItems) };
}
function bookDelete_(id) {
  const rows = read_(T.bookItems).filter(i => i.bookId === id).map(i => i.id);
  if (rows.length) removeIds_(T.bookItems, rows);
  removeIds_(T.books, [id]);
  const deco = read_(T.bookDeco).filter(d => d.bookId === id).map(d => d.id);
  if (deco.length) removeIds_(T.bookDeco, deco);
  return { books: read_(T.books), bookItems: read_(T.bookItems) };
}
function bookShare_(id, off) {
  const b = read_(T.books).find(x => x.id === id); if (!b) throw new Error('That book is gone – pull to refresh.');
  b.shareKey = off ? '' : (b.shareKey || Utilities.getUuid().replace(/-/g, '').slice(0, 16));
  const saved = upsert_(T.books, [b])[0];
  if (off) return { book: saved, url: '' };
  const q = 'book=' + encodeURIComponent(saved.id) + '&t=' + saved.shareKey;
  const site = String(setting_('Cookbook site') || '').trim(); // v1.1: e.g. the GitHub cookbook site
  return { book: saved, url: site ? site + (site.indexOf('?') > -1 ? '&' : '?') + 'b=' + encodeURIComponent(saved.id) + '&t=' + saved.shareKey : appUrl_() + '?' + q, appUrl: appUrl_() + '?' + q };
}

/** v1.4: change only these fields of a book (keeps share key, order, notes…); patch.renameSection = {from, to} */
function bookPatch_(id, patch) {
  const b = read_(T.books).find(x => x.id === String(id || '')); if (!b) throw new Error('That book is gone – refresh.');
  ['name', 'emoji', 'intro', 'color'].forEach(k => { if (patch[k] !== undefined) b[k] = String(patch[k]).slice(0, k === 'intro' ? 5000 : 120); });
  if (!String(b.name).trim()) throw new Error('The book needs a name');
  const rs = patch.renameSection;
  if (rs && String(rs.from || '').trim() && String(rs.to || '').trim()) {
    const from = String(rs.from).trim(), to = String(rs.to).trim().slice(0, 80), low = from.toLowerCase();
    const secs = bkList_(b.sections);
    b.sections = (secs.some(x => x.toLowerCase() === low) ? secs.map(x => x.toLowerCase() === low ? to : x) : secs.concat(to)).join(', ');
    const rows = read_(T.bookItems).filter(i => i.bookId === b.id && String(i.section).trim().toLowerCase() === low).map(i => Object.assign(i, { section: to }));
    if (rows.length) upsert_(T.bookItems, rows);
  }
  return { book: upsert_(T.books, [b])[0] };
}
/** v1.4: rename a recipe (Recipes tab) and the recipe name copies on the Cookbook Recipes tab */
function recipeRename_(id, name) {
  name = String(name || '').trim().slice(0, 150); if (!name) throw new Error('The recipe needs a name');
  const r = read_(T.recipes).find(x => x.id === String(id || '')); if (!r) throw new Error('That recipe is gone – refresh.');
  r.name = name; upsert_(T.recipes, [r]);
  const rows = read_(T.bookItems).filter(i => i.recipeId === r.id).map(i => Object.assign(i, { recipe: name }));
  if (rows.length) upsert_(T.bookItems, rows);
  return { recipeId: r.id, name };
}

/* ---------- read-only shared book (doGet ?book=ID&t=KEY) ---------- */
function bookMatch_(rule, r) {
  const m = String(rule || '').trim().match(/^(\w+)\s*:?\s*(.*)$/); if (!m) return false;
  const k = m[1].toLowerCase(), v = m[2].trim().toLowerCase();
  switch (k) {
    case 'tag': return bkList_(r.tags).map(x => x.toLowerCase()).indexOf(v) > -1;
    case 'category': return String(r.cat || '').trim().toLowerCase() === v;
    case 'rating': return (+r.rating || 0) >= (+v || 5);
    case 'notcooked': return !(+r.timesCooked);
    case 'cooked': return (+r.timesCooked || 0) >= (+v || 1);
    case 'time': { const t = (+r.prep || 0) + (+r.cook || 0); return t > 0 && t <= (+v || 30); }
    case 'search': return !!v && [r.name, r.tags, r.cat, r.notes].join(' ').toLowerCase().indexOf(v) > -1;
  }
  return false;
}
function bookPublicPage_(id, t, format) {
  if (format === 'json') { // v1.1: the GitHub cookbook site (cap136/cookbook) reads books from here
    let body;
    try { body = bookPublicData_(id, t); } catch (e) { body = { ok: false, error: 'Something went wrong' }; }
    return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
  }
  const out = html => HtmlService.createHtmlOutput(html).setTitle('Cookbook')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  const D = bookPublicData_(id, t);
  if (!D.ok)
    return out('<div style="font-family:sans-serif;padding:40px;text-align:center"><h2>📖 This cookbook link isn’t shared anymore</h2><p>Ask for a new link.</p></div>');
  const b = D.book;
  const data = JSON.stringify(D).replace(/</g, '\\x3c');
  const reader = HtmlService.createHtmlOutputFromFile('BookReader').getContent();
  return out(`<!doctype html><html><head><meta charset="utf-8"><title>${cgEsc_(b.name || 'Cookbook')}</title>
<style>html,body{margin:0;background:#2b2140}</style></head><body>${reader}
<script>(function(){var D=${data};BookReader.open(BookReader.resolve(D.book,D.items,D.recipes,D.ingr),{closable:false});})();</script></body></html>`)
    .setTitle(b.name || 'Cookbook');
}

/** one shared book, read-only: only that book's recipes + ingredients, nothing else from Home Hub */
function bookPublicData_(id, t, owner) {
  const b = read_(T.books).find(x => x.id === String(id || ''));
  if (!b) return { ok: false, error: 'not shared' };
  if (!owner && (!b.shareKey || String(t || '') !== b.shareKey)) return { ok: false, error: 'not shared' };
  const recipes = read_(T.recipes), items = read_(T.bookItems).filter(i => i.bookId === b.id)
    .map(i => ({ bookId: i.bookId, recipeId: i.recipeId, section: i.section, order: i.order, note: i.note }));
  const keep = new Set(items.map(i => i.recipeId));
  recipes.forEach(r => { if (b.smart && bookMatch_(b.smart, r)) keep.add(r.id); });
  const pick = ['id', 'name', 'cat', 'servings', 'prep', 'cook', 'steps', 'source', 'tags', 'rating', 'timesCooked', 'notes', 'photo'];
  const rs = recipes.filter(r => keep.has(r.id)).map(r => { const o = {}; pick.forEach(k => o[k] = r[k]); return o; });
  const ing = read_(T.ingr).filter(g => keep.has(g.recipeId)).map(g => ({ recipeId: g.recipeId, name: g.name, qty: g.qty, unit: g.unit, optional: g.optional, note: g.note }));
  const book = { id: b.id, name: b.name, emoji: b.emoji, color: b.color, cover: b.cover, intro: b.intro, sections: b.sections, smart: b.smart };
  const deco = {}; read_(T.bookDeco).filter(d => d.bookId === b.id).forEach(d => deco[d.page] = d.data);
  return { ok: true, book, items, recipes: rs, ingr: ing, deco, owner: !!owner, shared: !!b.shareKey, shareKey: owner ? b.shareKey : undefined };
}
/** owner shelf for the cookbook site: every book + its theme + how many recipes */
function bookList_() {
  const recipes = read_(T.recipes), items = read_(T.bookItems), deco = read_(T.bookDeco).filter(d => d.page === 'book');
  return read_(T.books).filter(b => b.name).map(b => {
    const ids = new Set(items.filter(i => i.bookId === b.id).map(i => i.recipeId));
    if (b.smart) recipes.forEach(r => { if (bookMatch_(b.smart, r)) ids.add(r.id); });
    const th = deco.find(d => d.bookId === b.id);
    return { id: b.id, name: b.name, emoji: b.emoji, color: b.color, cover: b.cover, order: b.order, hidden: b.hidden, shared: !!b.shareKey, shareKey: b.shareKey, count: ids.size, theme: th ? th.data : '' };
  });
}
/** save one page's decorations (page 'book' = the book's theme). Blank data removes the row. */
function bookDecoSave_(bookId, page, data) {
  if (!read_(T.books).some(b => b.id === bookId)) throw new Error('That book is gone');
  page = String(page || '').slice(0, 120); data = String(data || '');
  if (data.length > 45000) throw new Error('This page has too much on it – remove a few things.');
  const was = read_(T.bookDeco).find(d => d.bookId === bookId && d.page === page);
  if (!data || data === '{}') { if (was) removeIds_(T.bookDeco, [was.id]); return { page, removed: true }; }
  const row = upsert_(T.bookDeco, [Object.assign({}, was || { id: '' }, { bookId, page, data, updated: todayIso_() })])[0];
  return { page, id: row.id };
}

/* ---------- starter books ---------- */
const BOOK_STARTERS = [
  { name: 'Family Favorites', emoji: '❤️', color: '#ffd6e0', sections: 'Breakfast, Mains, Sides, Desserts', intro: 'The recipes we make again and again.\n\nAdd the ones everybody asks for.' },
  { name: 'Weeknight Dinners', emoji: '🌙', color: '#cdeffd', sections: 'Chicken, Beef & Pork, Meatless, Sides', intro: 'Quick, easy dinners for busy nights.' },
  { name: 'Holiday & Special', emoji: '🎄', color: '#e3d7ff', sections: 'Thanksgiving, Christmas, Birthdays, Parties', intro: 'For the days worth celebrating.' },
  { name: 'Sweets & Treats', emoji: '🍪', color: '#ffe9c7', sections: '', smart: 'category:Dessert', intro: 'Every dessert recipe lands here by itself. You can add others too.' },
  { name: 'To Try', emoji: '🧪', color: '#d7f5e3', sections: '', smart: 'notcooked', intro: 'Recipes we haven’t made yet. Once one gets cooked, it leaves this book by itself.' }
];
function bookStarters_() {
  const have = new Set(read_(T.books).map(b => String(b.name).trim().toLowerCase()));
  let n = read_(T.books).length;
  const rows = BOOK_STARTERS.filter(s => !have.has(s.name.toLowerCase()))
    .map(s => ({ id: '', name: s.name, emoji: s.emoji, color: s.color, cover: '', intro: s.intro, sections: s.sections, smart: s.smart || '', order: ++n, hidden: false, shareKey: '', notes: '' }));
  const saved = rows.length ? upsert_(T.books, rows) : [];
  // the Pretzel-Crusted Chicken (and any chicken dinner) goes in Weeknight Dinners → Chicken
  const wk = read_(T.books).find(b => b.name === 'Weeknight Dinners');
  if (wk && saved.some(b => b.id === wk.id)) {
    const chick = read_(T.recipes).filter(r => /chicken/i.test(r.name) && /dinner|main/i.test(r.cat || 'dinner'));
    if (chick.length) upsert_(T.bookItems, chick.map((r, i) => ({ id: '', bookId: wk.id, recipeId: r.id, recipe: r.name, section: 'Chicken', order: i + 1, note: '' })));
  }
  return saved.length;
}
function loadStarterCookbooks() {
  const n = withLock_(() => bookStarters_());
  sh_(T.bookItems);
  SpreadsheetApp.getActiveSpreadsheet().toast(n ? 'Added ' + n + ' starter cookbooks.' : 'The starter cookbooks are already there.', 'Home Hub', 6);
}
/** v1.1: share links open on the GitHub cookbook site (run once after the site is live; clear the setting to go back) */
function useCookbookSite() {
  cgSetSetting_('Cookbook site', 'https:' + '/' + '/cap136.github.io/cookbook/', 'Share links for cookbooks open here (blank = the Home Hub app page).');
  SpreadsheetApp.getActiveSpreadsheet().toast('Cookbook share links now open on cap136.github.io/cookbook', 'Home Hub', 6);
}
