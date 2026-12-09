/**
 * HOME HUB – Cookbook Images (add-on file, v1 · Dec 9, 2026)
 * Lives next to Code.gs + Cookbooks.gs (v1.3) in the Home Hub Apps Script project.
 *
 * One picture library for every cookbook:
 *  - 'Cookbook Images' tab: one row per picture (link, name, tags, where it came from, recipe, hidden, preview).
 *  - 📷 Cookbook Images folder in Drive: drop photos in (sub-folders become tags, e.g. "Desserts"). They join the library by themselves.
 *  - Photos you upload on the cookbook site land in that folder too.
 *  - Recipe link pictures: every recipe photo (from 🔗 From a link) is added, and "Grab missing pictures" looks up a picture
 *    for recipes that have a link but no photo yet.
 *  - Use a picture as a recipe photo, a book cover, or a photo sticker on any page (on the cookbook site, ✏️ Decorate → 🖼️ Library).
 * Run setupCookbookImages() once (makes the folder, the tab, the tag list), then redeploy as a new version.
 */

T.images = {
  sheet: 'Cookbook Images', fields: 'id url name tags source recipeId recipe fileId added:d hidden:b notes', lazy: true,
  head: ['Image ID', 'Picture link', 'Name', 'Tags', 'From', 'Recipe ID', 'Recipe', 'Drive file ID', 'Added', 'Hidden', 'Notes']
};
T.images.spec = parseSpec_(T.images.fields);
const IMG_PREVIEW_COL = 12; // column L – =IMAGE() preview, kept outside the data fields
const IMG_TAGS_TAB = 'Image Tags';
const IMG_STARTER_TAGS = ['Breakfast', 'Mains', 'Sides', 'Desserts', 'Baking', 'Snacks', 'Drinks', 'Holiday', 'Christmas', 'Thanksgiving',
  'Birthday', 'Family', 'Kitchen', 'Ingredients', 'Cover', 'Background', 'Cute', 'Seasonal'];

function imageRoute_(r) {
  switch (r.action) {
    case 'imgList': return imgList_(!!r.sync);
    case 'imgSync': return withLock_(() => { imgSync_(); return imgList_(false); });
    case 'imgGrab': return withLock_(() => { const n = imgGrab_(); return Object.assign(imgList_(false), { grabbed: n }); });
    case 'imgUpload': return withLock_(() => imgUpload_(r.data, r.name, r.tags));
    case 'imgAddLink': return withLock_(() => imgAddLink_(r.url, r.name, r.tags));
    case 'imgSave': return withLock_(() => imgSave_(r.image));
    case 'imgDelete': return withLock_(() => imgDelete_(r.id, !!r.trash));
    case 'imgUse': return withLock_(() => imgUse_(r.kind, r.id, r.url));
  }
  return undefined;
}

/* ---------- helpers ---------- */
const imgDriveId_ = u => { const s = String(u || ''); if (!/drive\.google\.com|googleusercontent/.test(s)) return ''; const m = s.match(/[-\w]{25,}/); return m ? m[0] : ''; };
const imgThumb_ = (u, fid) => { const id = fid || imgDriveId_(u); return id ? 'https:' + '/' + '/drive.google.com/thumbnail?sz=w400&id=' + id : String(u || ''); };
const imgKey_ = u => imgDriveId_(u) || String(u || '').trim();
const imgTags_ = s => bkList_(s).filter((t, i, a) => a.findIndex(x => x.toLowerCase() === t.toLowerCase()) === i);

function imgFolder_(make) {
  const v = String(setting_('Cookbook images folder') || '').trim();
  const id = (v.match(/[-\w]{25,}/) || [])[0];
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { if (!make) throw new Error('The Cookbook images folder in Settings can’t be opened.'); } }
  if (!make) return null;
  const ss = DriveApp.getFileById(SpreadsheetApp.getActiveSpreadsheet().getId());
  const parents = ss.getParents(), parent = parents.hasNext() ? parents.next() : DriveApp.getRootFolder();
  const found = parent.getFoldersByName('📷 Cookbook Images');
  const f = found.hasNext() ? found.next() : parent.createFolder('📷 Cookbook Images');
  cgSetSetting_('Cookbook images folder', f.getUrl(), 'Drop pictures here for the cookbook image library (sub-folders become tags).');
  return f;
}
/** pictures must be viewable by link so shared cookbooks can show them */
function imgShare_(file) { try { file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {} }

/* ---------- list ---------- */
function imgList_(sync) {
  const props = PropertiesService.getScriptProperties(), last = +props.getProperty('imgSyncAt') || 0;
  if (sync || Date.now() - last > 10 * 60 * 1000) { try { withLock_(() => imgSync_()); } catch (e) {} }
  const rows = read_(T.images).filter(i => i.url);
  const tags = imgAllTags_(rows);
  const f = imgFolder_(false);
  return { images: rows.map(i => Object.assign({}, i, { thumb: imgThumb_(i.url, i.fileId) })), tags, folder: f ? f.getUrl() : '' };
}
function imgAllTags_(rows) {
  const all = IMG_STARTER_TAGS.slice();
  (rows || read_(T.images)).forEach(i => imgTags_(i.tags).forEach(t => all.push(t)));
  read_(T.recipes).forEach(r => { if (r.cat) all.push(String(r.cat).trim()); bkList_(r.tags).forEach(t => all.push(t)); });
  return imgTags_(all.join(',')).sort((a, b) => a.localeCompare(b));
}

/* ---------- sync: Drive folder + recipe photos ---------- */
function imgSync_() {
  const rows = read_(T.images), have = new Set(rows.map(i => imgKey_(i.url))), add = [], today = todayIso_();
  const folder = imgFolder_(true);
  const walk = (f, tag, depth) => {
    const files = f.getFiles();
    while (files.hasNext()) {
      const file = files.next(); if (!/^image\//.test(file.getMimeType()) || file.isTrashed()) continue;
      const id = file.getId(); if (have.has(id)) continue;
      imgShare_(file); have.add(id);
      add.push({ id: '', url: 'https:' + '/' + '/drive.google.com/file/d/' + id + '/view', name: file.getName().replace(/\.[a-z0-9]+$/i, ''),
        tags: tag || '', source: 'Drive folder', recipeId: '', recipe: '', fileId: id, added: today, hidden: false, notes: '' });
    }
    if (depth < 2) { const subs = f.getFolders(); while (subs.hasNext()) { const s = subs.next(); walk(s, [tag, s.getName()].filter(Boolean).join(', '), depth + 1); } }
  };
  walk(folder, '', 0);
  read_(T.recipes).forEach(r => {
    const u = String(r.photo || '').trim(); if (!u || have.has(imgKey_(u))) return;
    have.add(imgKey_(u));
    add.push({ id: '', url: u, name: r.name, tags: imgTags_([r.cat, r.tags].filter(Boolean).join(',')).join(', '), source: 'Recipe link',
      recipeId: r.id, recipe: r.name, fileId: imgDriveId_(u), added: today, hidden: false, notes: '' });
  });
  if (add.length) upsert_(T.images, add);
  imgPreviews_();
  PropertiesService.getScriptProperties().setProperty('imgSyncAt', String(Date.now()));
  return add.length;
}

/** recipes with a website/Pinterest link but no photo: look up the page's main picture (up to 8 at a time) */
function imgGrab_() {
  const t0 = Date.now(), recipes = read_(T.recipes).filter(r => !String(r.photo || '').trim() && /^https?:/.test(String(r.source || '')));
  const done = [];
  for (const r of recipes) {
    if (done.length >= 8 || Date.now() - t0 > 20000) break;
    const u = imgPagePicture_(r.source); if (!u) continue;
    r.photo = u; done.push(r);
  }
  if (done.length) upsert_(T.recipes, done);
  imgSync_();
  return done.length;
}
function imgPagePicture_(url) {
  try {
    const res = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true, headers: { 'User-Agent': 'Mozilla/5.0 (HomeHub cookbook)' } });
    if (res.getResponseCode() >= 400) return '';
    const h = res.getContentText().slice(0, 400000);
    const meta = h.match(/<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)(?::src)?["'][^>]*>/i);
    if (meta) { const c = meta[0].match(/content=["']([^"']+)["']/i); if (c) return c[1].replace(/&amp;/g, '&'); }
    const ld = h.match(/"image"\s*:\s*(?:\[\s*)?(?:\{[^}]*?"url"\s*:\s*)?"(https?:[^"]+)"/i);
    return ld ? ld[1].replace(/\\\//g, '/') : '';
  } catch (e) { return ''; }
}

/* ---------- add / edit ---------- */
function imgUpload_(data, name, tags) {
  const m = String(data || '').match(/^data:(image\/[\w+.-]+);base64,(.+)$/); if (!m) throw new Error('That isn’t a picture');
  const blob = Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], (String(name || 'Cookbook picture').slice(0, 80)) + '.jpg');
  const file = imgFolder_(true).createFile(blob); imgShare_(file);
  const row = upsert_(T.images, [{ id: '', url: 'https:' + '/' + '/drive.google.com/file/d/' + file.getId() + '/view', name: String(name || 'Cookbook picture').slice(0, 80),
    tags: imgTags_(tags).join(', '), source: 'Upload', recipeId: '', recipe: '', fileId: file.getId(), added: todayIso_(), hidden: false, notes: '' }])[0];
  imgPreviews_();
  return { image: Object.assign({}, row, { thumb: imgThumb_(row.url, row.fileId) }) };
}
function imgAddLink_(url, name, tags) {
  url = String(url || '').trim(); if (!/^https?:/.test(url)) throw new Error('Paste a picture link that starts with https');
  const was = read_(T.images).find(i => imgKey_(i.url) === imgKey_(url));
  if (was) return { image: Object.assign({}, was, { thumb: imgThumb_(was.url, was.fileId) }), already: true };
  const row = upsert_(T.images, [{ id: '', url, name: String(name || 'Picture').slice(0, 80), tags: imgTags_(tags).join(', '), source: 'Link',
    recipeId: '', recipe: '', fileId: imgDriveId_(url), added: todayIso_(), hidden: false, notes: '' }])[0];
  imgPreviews_();
  return { image: Object.assign({}, row, { thumb: imgThumb_(row.url, row.fileId) }) };
}
function imgSave_(img) {
  const was = read_(T.images).find(i => i.id === String((img || {}).id || '')); if (!was) throw new Error('That picture is gone – refresh.');
  ['name', 'notes'].forEach(k => { if (img[k] !== undefined) was[k] = String(img[k]).slice(0, 200); });
  if (img.tags !== undefined) was.tags = imgTags_(Array.isArray(img.tags) ? img.tags.join(',') : img.tags).join(', ');
  if (img.hidden !== undefined) was.hidden = !!img.hidden;
  const row = upsert_(T.images, [was])[0];
  imgPreviews_();
  return { image: Object.assign({}, row, { thumb: imgThumb_(row.url, row.fileId) }) };
}
/** take a picture out of the library; trash = also move its Drive file to the trash (only files in the library folder) */
function imgDelete_(id, trash) {
  const was = read_(T.images).find(i => i.id === String(id || '')); if (!was) return { removed: false };
  let trashed = false;
  if (trash && was.fileId) {
    try { const f = DriveApp.getFileById(was.fileId), lib = imgFolder_(false), ps = f.getParents();
      let inLib = false; while (ps.hasNext()) { const p = ps.next(); if (lib && (p.getId() === lib.getId() || imgIsInside_(p, lib))) inLib = true; }
      if (inLib) { f.setTrashed(true); trashed = true; } } catch (e) {}
  }
  if (!trashed) { was.hidden = true; upsert_(T.images, [was]); imgPreviews_(); return { hidden: true }; } // hidden, so the next sync doesn't bring it back
  removeIds_(T.images, [was.id]); imgPreviews_();
  return { removed: true };
}
function imgIsInside_(folder, lib) { try { const ps = folder.getParents(); while (ps.hasNext()) { const p = ps.next(); if (p.getId() === lib.getId()) return true; } } catch (e) {} return false; }

/** use a picture: kind 'recipe' (id = recipe ID → its photo) or 'cover' (id = book ID → its cover photo) */
function imgUse_(kind, id, url) {
  url = String(url || '').trim(); if (!url) throw new Error('Pick a picture');
  if (kind === 'recipe') {
    const r = read_(T.recipes).find(x => x.id === id); if (!r) throw new Error('That recipe is gone');
    r.photo = url; upsert_(T.recipes, [r]);
    const img = read_(T.images).find(i => imgKey_(i.url) === imgKey_(url));
    if (img && !img.recipeId) { img.recipeId = r.id; img.recipe = r.name; upsert_(T.images, [img]); }
    return { recipeId: r.id, photo: url };
  }
  if (kind === 'cover') {
    const b = read_(T.books).find(x => x.id === id); if (!b) throw new Error('That book is gone');
    b.cover = url; upsert_(T.books, [b]);
    return { bookId: b.id, cover: url };
  }
  throw new Error('Unknown use');
}

/* ---------- sheet: previews + tag dropdown ---------- */
function imgPreviews_() {
  const sh = sh_(T.images) || SpreadsheetApp.getActiveSpreadsheet().getSheetByName(T.images.sheet), n = sh.getLastRow() - 1;
  sh.getRange(1, IMG_PREVIEW_COL).setValue('Preview');
  if (n < 1) return;
  const v = sh.getRange(2, 1, n, T.images.head.length).getValues();
  sh.getRange(2, IMG_PREVIEW_COL, n, 1).setFormulas(v.map(r => [r[1] ? '=IMAGE("' + imgThumb_(r[1], r[7]).replace(/"/g, '""') + '")' : '']));
}
/** one time: folder, tab, tag list + dropdown, previews */
function setupCookbookImages() {
  const f = imgFolder_(true), ss = SpreadsheetApp.getActiveSpreadsheet(), sh = sh_(T.images) || ss.getSheetByName(T.images.sheet);
  let tg = ss.getSheetByName(IMG_TAGS_TAB);
  if (!tg) {
    tg = ss.insertSheet(IMG_TAGS_TAB);
    tg.getRange('A1:C1').setValues([['Tags you can add (type more below)', 'Tags in use (automatic)', 'Dropdown list (automatic)']]).setFontWeight('bold');
    tg.getRange(2, 1, IMG_STARTER_TAGS.length, 1).setValues(IMG_STARTER_TAGS.map(t => [t]));
    tg.getRange('B2').setFormula("=IFERROR(SORT(UNIQUE(TRIM(FLATTEN(SPLIT(FILTER('Cookbook Images'!D2:D,'Cookbook Images'!D2:D<>\"\"),\",\"))))),\"\")");
    tg.getRange('C2').setFormula('=IFERROR(SORT(UNIQUE(FILTER({A2:A;B2:B},{A2:A;B2:B}<>""))),"")');
    tg.hideSheet();
  }
  const rule = SpreadsheetApp.newDataValidation().requireValueInRange(tg.getRange('C2:C'), true).setAllowInvalid(true)
    .setHelpText('Pick tags (turn on "Allow multiple selections" once in Data → Data validation). New tags typed here join the list.').build();
  sh.getRange('D2:D').setDataValidation(rule);
  sh.getRange('J2:J').insertCheckboxes();
  sh.setColumnWidth(IMG_PREVIEW_COL, 110); sh.setFrozenRows(1);
  const n = withLock_(() => imgSync_());
  if (sh.getLastRow() > 1) sh.setRowHeights(2, sh.getLastRow() - 1, 80);
  ss.toast('Cookbook image library ready (' + n + ' pictures added). Folder: ' + f.getName(), 'Home Hub', 8);
}
/** menu-friendly: pull new pictures from the folder + recipe photos, and grab pictures for recipe links */
function refreshCookbookImages() {
  const a = withLock_(() => imgSync_()), b = withLock_(() => imgGrab_());
  SpreadsheetApp.getActiveSpreadsheet().toast('Added ' + a + ' pictures, found ' + b + ' recipe pictures from links.', 'Home Hub', 6);
}
