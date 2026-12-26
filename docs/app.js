import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm';
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

// A password-reset link lands here with type=recovery in the address.
const RECOVERING = /type=(recovery|invite)/.test(location.hash + location.search);
const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
const $main = document.getElementById('main');
const $tabs = document.getElementById('tabs');

// ---------- helpers ----------
const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const num = v => { const n = parseFloat(String(v ?? '').replace(/[$,\s]/g, '')); return isFinite(n) ? n : 0; };
const money = n => (n < 0 ? '−$' : '$') + Math.abs(+n || 0).toLocaleString('en-US', { minimumFractionDigits: (+n % 1) ? 2 : 0, maximumFractionDigits: 2 });
const today = () => new Date().toLocaleDateString('en-CA');
const val = id => document.getElementById(id)?.value ?? '';
const fmtDate = d => d ? new Date(d + (d.length === 10 ? 'T12:00:00' : '')).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
const HOARD = 'Karen’s Hoard', STEVES = 'Steve’s House';
const ON_HAND = ['in_stock', 'on_hold', 'sold_awaiting_payment'];
const STATUS = { in_stock: 'In stock', on_hold: 'On hold', sold_awaiting_payment: 'Sold, waiting on payment', sold_paid: 'Sold and paid', returned: 'Returned', given_away: 'Given away', kept_personally: 'Kept personally', broken_lost: 'Broken or lost', deleted: 'Deleted' };
const EXP_CATS = ['Booth rent', 'Storage units', 'Artnet', 'Supplies', 'Restoration', 'Round Top travel', 'Meals', 'Photography', 'Advertising', 'Shipping', 'Property tax', 'Other'];
const CAT_COLORS = { A: '#8a3b5c', ARC: '#6b4f2a', C: '#1d4fa3', CC: '#2f6f8f', F: '#7a4a22', G: '#3f7a3a', L: '#b07a00', M: '#5a5f8f', MIS: '#555', MISC: '#555', P: '#9a3324', R: '#6a2c70', RLG: '#6a2c70', SS: '#7a7f88' };
const ICONS = {
  home: '<path d="M4 11.5 12 5l8 6.5V20a1 1 0 0 1-1 1h-4.5v-5.5h-5V21H5a1 1 0 0 1-1-1z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  find: '<path d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm9 16-4.3-4.3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  add: '<path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  checks: '<rect x="3" y="6" width="18" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7 12h6" stroke="currentColor" stroke-width="2"/>',
  expenses: '<path d="M6 3h9l3 3v15H6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 11h6M9 15h6" stroke="currentColor" stroke-width="2"/>',
  box: '<path d="M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  sold: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7.5 12.5l3 3 6-6.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  tag: '<path d="M3.5 12.5V4.5a1 1 0 0 1 1-1h8L21 12l-8.5 8.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="8" cy="8" r="1.5" fill="currentColor"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  records: '<path d="M4 6h16M4 12h16M4 18h10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  settings: '<circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
};
// One color per part of the app, used on its Home button, its bottom bar icon and the banner at the top
// of its screens. Money in is green, money out is red. The names match the --c-… colors in index.html.
const TABS = [['home', 'Home', 'home'], ['find', 'Inventory', 'box'], ['add', 'Add', 'add'], ['checks', 'Payments', 'checks'], ['expenses', 'Expenses', 'expenses'], ['records', 'Records', 'records'], ['settings', 'Settings', 'settings']];
const HOME_TILES = [
  ['add', 'Add item', 'add'], ['search', 'Find item', 'find'],
  ['sell', 'Something sold', 'sold'], ['find', 'Inventory', 'box'],
  ['checks', 'Payments', 'checks', 'Money in'], ['expenses', 'Expenses', 'expenses', 'Money out'],
  ['tags', 'Price tags', 'tag'], ['records', 'Records', 'records']
];
// Banner title and color for each screen.
const SCREENS = {
  home: ['Home', 'home'], find: ['Inventory', 'find'], search: ['Find item', 'search'], sell: ['Something sold', 'sell'], sold: ['Mark sold', 'sell'],
  item: ['Item', 'find'], edit: ['Edit item', 'find'], move: ['Move item', 'find'], send: ['Send for repair', 'find'], back: ['Back from repair', 'find'],
  add: ['Add item', 'add'], checks: ['Payments', 'checks'], expenses: ['Expenses', 'expenses'], tags: ['Price tags', 'tags'], canva: ['Canva test', 'tags'],
  records: ['Records', 'records'], settings: ['Settings', 'settings'], import: ['Import workbook', 'settings']
};
// Screens with the search box. Opening one from a button starts with a clean search.
const LISTS = ['find', 'search', 'sell'];

// ---------- state ----------
const S = { view: 'home', q: '', filter: '', cat: '', showSold: false, item: null, items: [], places: [], categories: [], settings: null, role: null, photos: {}, receipts: {}, invoices: {}, urls: {}, sales: [], expenses: [], checks: [], newPhoto: null, priceMode: 'default', check: { ticked: {}, fees: {} }, stub: null, tagQueue: [] };

// Uncategorized is always offered; its row is made the first time it is used.
const UNCAT = { prefix: 'U', name: 'Uncategorized' };
const prefixOf = tag => {
  const t = String(tag || '').toUpperCase().trim();
  let best = null;
  for (const c of S.categories) if (t.startsWith(c.prefix) && /^\d/.test(t.slice(c.prefix.length)) && (!best || c.prefix.length > best.length)) best = c.prefix;
  return best;
};
const catName = p => S.categories.find(c => c.prefix === p)?.name || 'Other';
const itemById = id => S.items.find(i => i.id === id);
// How long she has had it, from the purchase date to today.
const onHand = i => {
  if (!ON_HAND.includes(i.status)) return '';
  if (!i.purchase_date) return 'undefined';
  const a = new Date(i.purchase_date + 'T12:00:00'), b = new Date();
  const days = Math.floor((b - a) / 864e5); if (days < 0) return '';
  if (days < 31) return `${days} day${days === 1 ? '' : 's'}`;
  let m = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth() - (b.getDate() < a.getDate() ? 1 : 0);
  const y = Math.floor(m / 12); m %= 12;
  return y ? `${y} yr${m ? ` ${m} mo` : ''}` : `${m} mo`;
};
// A blank purchase price is stored as 0. It only counts as a real $0 when she typed the 0 herself (cost_is_zero, SQL 011).
const costKnown = i => num(i.purchase_price) > 0 || i.cost_is_zero === true;
const NO_COST = 'Cost not entered';
const breakEven = i => Math.ceil(num(i.all_in_cost) / (1 - num(S.settings?.nb_fee_pct ?? 5) / 100));

// ---------- feedback ----------
let toastTimer;
function toast(text, steve = false) {
  const t = document.getElementById('toast');
  t.classList.toggle('msg', !steve);
  t.querySelector('.face').style.display = steve ? '' : 'none';
  document.getElementById('toastText').textContent = text;
  document.getElementById('toastOk').textContent = steve ? 'I agree' : 'OK';
  // Steve's pop-ups wait for an answer; ordinary messages fade on their own.
  t.classList.add('on'); clearTimeout(toastTimer); if (!steve) toastTimer = setTimeout(() => t.classList.remove('on'), 3500);
}
document.getElementById('toastOk').onclick = () => document.getElementById('toast').classList.remove('on');
// Disagreeing with Steve: a joke verdict screen. Nothing is sent or changed; one tap anywhere goes back.
document.getElementById('toastNo').onclick = () => {
  document.getElementById('toast').classList.remove('on');
  document.body.classList.remove('flash'); void document.body.offsetWidth; document.body.classList.add('flash');
  const v = document.createElement('div'); v.className = 'verdict'; v.setAttribute('role', 'alertdialog');
  v.innerHTML = `<div><h2>⚠️ Disagreement detected</h2>
    <p>Your driver’s license has been revoked.</p>
    <p>A room is being prepared for you at a lovely home. The white jackets are being pressed.</p>
    <p>Your daughters have been alerted immediately.</p>
    <p>This choice is not consistent with a grasp on reality. Please accept that your children know best.</p>
    <p class="tap">Tap anywhere to return to the app.</p></div>`;
  v.onclick = () => v.remove(); document.body.append(v);
};

// Steve's commentary: about 2 to 3 a week on each device, only after a save.
// On a buying trip (snark-lines.json "trips", local dates, inclusive) he comments
// after every save, and about half his lines are about the trip.
let SNARK = [], TRIPS = [];
fetch('snark-lines.json').then(r => r.json()).then(j => { SNARK = j.lines || []; TRIPS = j.trips || []; }).catch(() => {});
const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const onTrip = () => { const t = localDay(); return TRIPS.some(x => x.from <= t && t <= x.to); };
function snark(event, force = false) {
  if (!S.settings?.snark_enabled && !force) return;
  let shown = []; try { shown = JSON.parse(localStorage.getItem('snarkShown') || '[]'); } catch {}
  const now = Date.now(), week = shown.filter(t => now - t < 7 * 864e5), trip = onTrip();
  if (!force && !trip && (week.length >= 3 || week.some(t => now - t < 864e5) || Math.random() > 0.25)) return;
  const fits = l => l.event === event || l.event === 'any' || (event === 'storage' && l.event === 'move');
  const tripPool = trip ? SNARK.filter(l => l.event === 'trip') : [];
  let pool = tripPool.length && Math.random() < 0.5 ? tripPool : SNARK.filter(fits);
  // Don't repeat any of the last 20 lines while there are others to pick.
  let recent = []; try { recent = JSON.parse(localStorage.getItem('snarkRecent') || '[]'); } catch {}
  const fresh = pool.filter(l => !recent.includes(l.text)); if (fresh.length) pool = fresh;
  if (!pool.length) return;
  const line = pool[Math.floor(Math.random() * pool.length)].text;
  setTimeout(() => toast(line, true), 900);
  try { localStorage.setItem('snarkShown', JSON.stringify([...week, now])); localStorage.setItem('snarkRecent', JSON.stringify([line, ...recent].slice(0, 20))); } catch {}
}

// ---------- data ----------
async function must(p) { const { data, error } = await p; if (error) throw error; return data; }
async function loadAll() {
  const [settings, categories, places, items, photos, me, repairs, unpaid] = await Promise.all([
    must(sb.from('settings').select('*').eq('id', 1).single()),
    must(sb.from('categories').select('*')),
    must(sb.from('places').select('*').order('sort')),
    fetchAll('items'),
    must(sb.from('photos').select('id,item_id,path,sort,kind,taken_at,orig_name').not('item_id', 'is', null).order('sort')),
    must(sb.from('members').select('role').eq('user_id', S.session.user.id)),
    must(sb.from('repairs').select('item_id,sent_date,repairer,expected_back').is('returned_date', null)),
    must(sb.from('sales').select('item_id,sale_date').eq('paid', false))
  ]);
  S.openRepairs = {}; S.repairer = {}; S.expectedBack = {}; for (const r of repairs) { if (r.sent_date && !(S.openRepairs[r.item_id] > r.sent_date)) { S.openRepairs[r.item_id] = r.sent_date; S.repairer[r.item_id] = r.repairer; S.expectedBack[r.item_id] = r.expected_back; } else if (!S.repairer[r.item_id]) S.repairer[r.item_id] = r.repairer; }
  S.unpaidSince = {}; for (const x of unpaid) if (x.sale_date && !(S.unpaidSince[x.item_id] < x.sale_date)) S.unpaidSince[x.item_id] = x.sale_date;
  Object.assign(S, { settings, categories, places, items: items.filter(i => i.status !== 'deleted') });
  S.loadedAt = Date.now();
  S.role = me[0]?.role || null;
  S.photos = {}; S.receipts = {}; S.invoices = {}; S.photoInfo = {}; for (const p of photos) { ((isInvoice(p.path) ? S.invoices : p.kind === 'receipt' ? S.receipts : S.photos)[p.item_id] ||= []).push(p.path); S.photoInfo[p.path] = p; }
}
async function fetchAll(table, select = '*') {
  const out = []; for (let from = 0; ; from += 1000) {
    const rows = await must(sb.from(table).select(select).range(from, from + 999));
    out.push(...rows); if (rows.length < 1000) return out;
  }
}
async function refreshItem(id) {
  const row = await must(sb.from('items').select('*').eq('id', id).single());
  const k = S.items.findIndex(i => i.id === id);
  if (row.status === 'deleted') { if (k >= 0) S.items.splice(k, 1); } else if (k >= 0) S.items[k] = row; else S.items.push(row);
  return row;
}
// Photo links last 7 days and are remembered on the phone, so the same link is
// used again and the phone can show its saved copy instead of downloading again.
const URL_DAYS = 7, URL_KEY = 'photo-urls';
const urlCache = (() => { try { return JSON.parse(localStorage.getItem(URL_KEY)) || {}; } catch { return {}; } })();
async function signed(paths) {
  const now = Date.now(), fresh = p => urlCache[p] && urlCache[p][1] - now > 864e5;
  for (const p of paths) if (!S.urls[p] && fresh(p)) S.urls[p] = urlCache[p][0];
  const need = [...new Set(paths.filter(p => !S.urls[p] && !S.noThumb.has(p)))];
  if (!need.length) return;
  const { data } = await sb.storage.from('photos').createSignedUrls(need, 86400 * URL_DAYS);
  for (const d of data || []) {
    if (d.signedUrl) { S.urls[d.path] = d.signedUrl; urlCache[d.path] = [d.signedUrl, now + 864e5 * URL_DAYS]; }
    else if (d.path?.startsWith(THUMB)) S.noThumb.add(d.path);
  }
  for (const k in urlCache) if (urlCache[k][1] < now) delete urlCache[k];
  try { localStorage.setItem(URL_KEY, JSON.stringify(urlCache)); } catch { }
}
// Lists show a small copy of each photo (about 30 KB instead of a few hundred).
// It sits beside the full photo under thumbs/. Older photos without one get it
// made in the background, a few at a time.
const THUMB = 'thumbs/', small = p => THUMB + p;
S.noThumb = new Set();
const smallUrl = p => S.urls[small(p)] || S.urls[p];
async function signedSmall(paths) {
  await signed(paths.map(small));
  const missing = paths.filter(p => !S.urls[small(p)]);
  if (missing.length) { await signed(missing); makeSmall(missing); }
}
let making = false;
async function makeSmall(paths) {
  if (making) return; making = true;
  try {
    for (const p of paths.slice(0, 40)) {
      if (!S.urls[p]) continue;
      const blob = await fetch(S.urls[p]).then(r => r.ok ? r.blob() : null).catch(() => null); if (!blob) continue;
      const t = await resize(blob, 320, 0.7).catch(() => null); if (!t) continue;
      const { error } = await sb.storage.from('photos').upload(small(p), t, { contentType: 'image/jpeg' });
      if (!error || /exist/i.test(error.message || '')) S.noThumb.delete(small(p));
    }
  } finally { making = false; }
}
async function resize(file, max = 1600, quality = 0.82) {
  const img = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return new Promise(r => c.toBlob(r, 'image/jpeg', quality));
}
// When the picture was taken, from the photo's own camera data (EXIF), if the
// phone passed it along. Shrinking a photo drops that data, so read it first.
async function takenAt(file) {
  try {
    const v = new DataView(await file.slice(0, 256 * 1024).arrayBuffer());
    if (v.getUint16(0) !== 0xFFD8) return null;
    for (let o = 2; o + 4 < v.byteLength;) {
      const m = v.getUint16(o), len = v.getUint16(o + 2);
      if (m === 0xFFE1 && v.getUint32(o + 4) === 0x45786966) {
        const t = o + 10, le = v.getUint16(t) === 0x4949, u16 = x => v.getUint16(t + x, le), u32 = x => v.getUint32(t + x, le);
        const tags = ifd => { const n = u16(ifd), out = {}; for (let k = 0; k < n; k++) { const e = ifd + 2 + k * 12; out[u16(e)] = e; } return out; };
        const ascii = e => { let r = ''; for (let k = 0; k < 19; k++) r += String.fromCharCode(v.getUint8(t + u32(e + 8) + k)); return r; };
        const t0 = tags(u32(4)), ex = t0[0x8769] ? tags(u32(t0[0x8769] + 8)) : {};
        const e = ex[0x9003] || ex[0x9004] || t0[0x0132]; if (!e) return null;
        const d = ascii(e).match(/^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/); if (!d) return null;
        const when = new Date(+d[1], d[2] - 1, +d[3], +d[4], +d[5], +d[6]);
        return isNaN(when) ? null : when.toISOString();
      }
      if ((m & 0xFF00) !== 0xFF00) return null; o += 2 + len;
    }
  } catch { }
  return null;
}
const origName = f => f.name && !/^image\.(jpe?g|png|heic)$/i.test(f.name) ? f.name : null;
// A receipt can be a picture (made smaller, like photos) or a PDF (kept as is).
// Repair invoices are stored as receipts too; "repair-" in the file name tells them apart.
const INVOICE_OK = '✓ Invoice added. Pick again to change it.';
const isInvoice = path => /^receipts\/[^/]+\/repair-/.test(path || '');
async function addReceipt(itemId, file, repair = false) {
  const pdf = file.type === 'application/pdf', list = repair ? S.invoices : S.receipts;
  const path = `receipts/${itemId}/${repair ? 'repair-' : ''}${crypto.randomUUID()}.${pdf ? 'pdf' : 'jpg'}`;
  const taken_at = pdf ? null : await takenAt(file);
  await must(sb.storage.from('photos').upload(path, pdf ? file : await resize(file, 2400), { contentType: pdf ? 'application/pdf' : 'image/jpeg' }));
  const row = await must(sb.from('photos').insert({ item_id: itemId, path, kind: 'receipt', sort: (list[itemId] || []).length, taken_at, orig_name: origName(file) }).select().single());
  (list[itemId] ||= []).push(path); S.photoInfo[path] = row;
}
// Item photos go under items/, each with a small copy for lists.
async function addPhoto(itemId, file) {
  const taken_at = await takenAt(file);
  const blob = await resize(file);
  const path = `items/${itemId}/${crypto.randomUUID()}.jpg`;
  await must(sb.storage.from('photos').upload(path, blob, { contentType: 'image/jpeg' }));
  await sb.storage.from('photos').upload(small(path), await resize(blob, 320, 0.7), { contentType: 'image/jpeg' }).catch(() => {});
  const row = await must(sb.from('photos').insert({ item_id: itemId, path, sort: (S.photos[itemId] || []).length, taken_at, orig_name: origName(file) }).select().single());
  (S.photos[itemId] ||= []).push(path); S.photoInfo[path] = row;
}

// ---------- rendering ----------
// Days since a date string (YYYY-MM-DD), or null.
const daysSince = d => d ? Math.floor((Date.now() - new Date(d + 'T12:00:00')) / 864e5) : null;
// Flags turn louder once they have been waiting too long: repair over 60 days, payment or tag over 30.
const flagAge = {
  tag: i => daysSince(i.needs_tag_since),
  rep: i => daysSince(S.openRepairs?.[i.id]),
  pay: i => daysSince(S.unpaidSince?.[i.id])
};
const flag = (cls, label, days, limit) => days != null && days > limit
  ? `<span class="flag ${cls} old">${label} · ${days} days</span>` : `<span class="flag ${cls}">${label}</span>`;
// Who has it: the open repair's repairer, else the location unless that is one of her places (booth, storage...).
// Days allowed before the repair flag turns loud: until the expected-back date if she set one, else 60.
const repairLimit = i => { const x = S.expectedBack?.[i.id], s = S.openRepairs?.[i.id]; return x && s ? Math.max(0, daysSince(s) - daysSince(x)) : 60; };
// Out for repair but sitting at one of her places (booth, storage...) instead of with a repairer: needs review.
const repairMismatch = i => i.out_for_repair && S.places.some(p => p.kind === 'place' && p.name === i.location);
// The whole description: the title plus the rest of the description when it adds anything.
const fullDesc = i => { const t = (i.title || '').trim(), d = (i.description || '').trim();
  if (!d) return t; if (d.toLowerCase().startsWith(t.toLowerCase())) return d; return t ? `${t}. ${d}` : d; };
const repairAt = i => S.repairer?.[i.id] || (i.location && !S.places.some(p => p.kind === 'place' && p.name === i.location) ? i.location : '');
const flags = i => [i.needs_tag && flag('f-tag', 'Needs tag', flagAge.tag(i), 30), i.out_for_repair && flag('f-rep', (repairMismatch(i) ? '⚠️ ' : '') + 'Out for repair' + (repairAt(i) ? ' at ' + esc(repairAt(i)) : ''), flagAge.rep(i), repairLimit(i)), i.status === 'sold_awaiting_payment' && flag('f-pay', 'Waiting on payment', flagAge.pay(i), 30)].filter(Boolean).join('');
const thumb = i => { const p = (S.photos[i.id] || [])[0]; const pre = i.prefix || '?'; return `<div class="th" style="background:${CAT_COLORS[pre] || '#555'}">${p && smallUrl(p) ? `<img src="${esc(smallUrl(p))}" alt="">` : esc(pre)}</div>`; };
const tabFor = v => ({ reset: 'settings', import: 'settings', item: 'find', edit: 'find', move: 'find', send: 'find', back: 'find' }[v] || v);
const $banner = document.getElementById('banner');

function drawBanner() {
  const [title, color] = SCREENS[S.view] || [];
  $banner.hidden = !title;
  if (!title) return;
  $banner.style.setProperty('--c', `var(--c-${color})`);
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue(`--c-${color}`).trim();
  const name = S.view === 'item' ? 'Item ' + (itemById(S.item)?.tag_no || '') : title;
  $banner.innerHTML = `${S.view === 'home' ? '' : '<button class="navb" id="navBack">‹ Back</button>'}<h1>${esc(name)}</h1>${S.view === 'settings' ? '<button class="navb" id="topSave">Saved</button>' : S.view === 'home' ? '' : `<button class="navb" id="navHome" aria-label="Home"><svg viewBox="0 0 24 24">${ICONS.home}</svg></button>`}`;
}
function render() {
  $tabs.hidden = !S.session || S.view === 'reset';
  const at = $tabs.scrollLeft, cur = tabFor(S.view);
  $tabs.innerHTML = TABS.map(([k, t, ic]) => `<button data-go="${k}" style="--c:var(--c-${k})" aria-current="${cur === k}"><span class="ti"><svg viewBox="0 0 24 24">${ICONS[ic]}</svg></span>${t}</button>`).join('');
  $tabs.scrollLeft = at;
  // Keep the current tab in sight when the bar is wider than the phone.
  const on = $tabs.querySelector('[aria-current=true]');
  if (on && (on.offsetLeft < at || on.offsetLeft + on.offsetWidth > at + $tabs.clientWidth)) $tabs.scrollLeft = on.offsetLeft - 40;
  const view = S.view;
  Promise.resolve(V[view]()).then(html => { if (html != null && S.view === view) { drawBanner(); $main.innerHTML = html; after[view]?.(); } }).catch(showError);
}
// Back and Home: a short trail of screens. Going to a screen already on the
// trail (as after saving a form) cuts the trail back to it.
S.hist = [];
const NO_BAR = ['login', 'reset'];
function go(v, opts = {}, { back = false } = {}) {
  stopMic();
  if (S.view === 'settings' && S.settingsDirty && v !== 'settings') saveSettings(false);
  const from = { view: S.view, item: S.item };
  Object.assign(S, opts);
  if (!back && !NO_BAR.includes(from.view) && !NO_BAR.includes(v) && !(from.view === v && from.item === S.item)) {
    const k = S.hist.findIndex(h => h.view === v && (v !== 'item' || h.item === S.item));
    if (k >= 0) S.hist = S.hist.slice(0, k); else S.hist = [...S.hist, from].slice(-30);
  }
  S.view = v; $main.scrollTop = 0; window.scrollTo(0, 0); render();
}
function goBack() { const h = S.hist.pop(); if (!h) return goHome(); go(h.view, { item: h.item }, { back: true }); }
function goHome() { document.activeElement?.blur?.(); S.hist = []; S.q = ''; S.filter = ''; S.cat = ''; go('home', {}, { back: true }); }
function showError(e) { console.error(e); toast('Something went wrong: ' + (e.message || e)); }

const V = {
  login() {
    return `<h1>Old Shit</h1><p class="rs">Sign in once on this device and it stays signed in.</p>
    <form id="loginForm"><div class="field"><label for="em">Email</label><input id="em" type="email" autocomplete="username" required></div>
    <div class="field"><label for="pw">Password</label><input id="pw" type="password" autocomplete="current-password" required></div>
    <div class="err" id="loginErr"></div><button class="btn">Sign in</button></form>
    <button class="btn alt" id="forgot" style="margin-top:10px">Forgot password?</button>`;
  },
  reset() {
    return `<h1>Choose a password</h1><p class="rs">You came here from an email link. Pick a password for this login. Your phone or computer can save it for next time.</p>
    <form id="resetForm"><div class="field"><label for="np">New password</label><input id="np" type="password" autocomplete="new-password" minlength="8" required></div>
    <div class="field"><label for="np2">Type it again</label><input id="np2" type="password" autocomplete="new-password" minlength="8" required></div>
    <div class="err" id="resetErr"></div><button class="btn">Save new password</button></form>`;
  },
  home() {
    return `<div class="tiles">${HOME_TILES.map(([k, t, ic, sub]) => `<button class="tile" data-go="${k}" style="--c:var(--c-${k})"><svg viewBox="0 0 24 24">${ICONS[ic]}</svg><span>${t}</span>${sub ? `<small>${sub}</small>` : ''}</button>`).join('')}</div>`;
  },
  find() { return listPage(); },
  search() { return listPage(); },
  sell() { return `<p class="lead">Which item sold? Search for it, then tap it.</p>` + listPage(); },
  async item() {
    const i = itemById(S.item); if (!i) return go('find');
    const paths = S.photos[i.id] || [], rcpts = S.receipts[i.id] || [], invs = S.invoices[i.id] || []; await signed([...paths, ...rcpts, ...invs]);
    const [repairs, log] = await Promise.all([
      must(sb.from('repairs').select('*').eq('item_id', i.id).order('sent_date', { ascending: false })),
      must(sb.from('change_log').select('*').gte('at', LOG_FROM).or(`row_id.eq.${i.id},new_values->>item_id.eq.${i.id}`).order('at', { ascending: false }).limit(50))
    ]);
    const pics = (list, name) => `<div class="rcpts">${list.map((p, k) => p.endsWith('.pdf') ? `<a class="btn alt" href="${esc(S.urls[p] || '#')}" target="_blank" rel="noopener">📄 ${name} ${list.length > 1 ? k + 1 : ''} (PDF)</a>` : `<a href="${esc(S.urls[p] || '#')}" target="_blank" rel="noopener"><img src="${esc(S.urls[p] || '')}" alt="${name} ${k + 1} for ${esc(i.tag_no)}"></a>`).join('')}</div>`;
    const open = repairs.find(r => !r.returned_date);
    S.openRepair = open || null;
    return `
    <h1 class="iname">${esc(i.title)}</h1>
    <div class="pricetag"><div><div class="lbl">Price</div><div class="big">${i.list_price != null ? money(i.list_price) : '—'}</div>${i.list_price != null && costKnown(i) && num(i.all_in_cost) > 0 ? `<div class="lbl">${Math.round((num(i.list_price) / num(i.all_in_cost) - 1) * 1000) / 10}% over all-in</div>` : ''}</div><div>${costKnown(i) ? `<div class="lbl">All-in cost</div><div class="big">${money(i.all_in_cost)}</div>` : `<div class="lbl">Cost</div><div class="big none">Cost not entered</div>${num(i.all_in_cost) > 0 ? `<div class="lbl">Repair and shipping so far: ${money(i.all_in_cost)}</div>` : ''}`}</div>${costKnown(i) ? `<div style="grid-column:1/-1" class="lbl">Breaks even after the ${num(S.settings.nb_fee_pct)}% Nick Brock fee at ${money(breakEven(i))}</div>` : ''}</div>
    ${flags(i) ? `<div style="margin:0 0 10px">${flags(i)}</div>` : ''}
    ${paths.length ? `<div class="hero">${paths.map(p => `<a href="${esc(S.urls[p] || '#')}" target="_blank" rel="noopener"><img src="${esc(S.urls[p] || '')}" alt="Photo of ${esc(i.title)}"></a>`).join('')}</div><div class="rs" style="margin-top:6px">Tap a photo to see it full size and zoom.${(() => { const t = paths.map(p => S.photoInfo?.[p]?.taken_at).filter(Boolean); return t.length ? ` Original${t.length > 1 ? 's' : ''} taken ${t.map(x => new Date(x).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })).join('; ')}. Find ${t.length > 1 ? 'them' : 'it'} in Photos by that date.` : ''; })()}</div>` : ''}
    <label class="btn alt" style="display:grid;place-items:center;margin-top:8px" for="morePh">+ Add photo<input id="morePh" type="file" accept="image/*" hidden></label>
    ${i.description ? `<p style="margin:12px 0">${esc(i.description)}</p>` : ''}
    <dl class="kv"><dt>Purchase price</dt><dd>${costKnown(i) ? money(i.purchase_price) : 'Not entered'}</dd><dt>Repair</dt><dd>${money(i.repair_cost)}</dd><dt>Shipping</dt><dd>${money(i.shipping_cost)}</dd><dt>Bought</dt><dd>${esc(fmtDate(i.purchase_date)) || '—'}</dd>${onHand(i) === 'undefined' ? `<dt>On hand</dt><dd><button class="linkb" data-setdate="${i.id}">undefined · set the purchase date</button></dd>` : onHand(i) ? `<dt>On hand</dt><dd>${onHand(i)}</dd>` : ''}<dt>Source</dt><dd>${esc(i.source || '—')}</dd><dt>Where</dt><dd>${esc(i.location)}</dd><dt>Status</dt><dd>${esc(STATUS[i.status])}</dd></dl>
    <div class="btns"><button class="btn alt" id="printTag">Price tag</button>${i.needs_tag ? `<button class="btn alt" id="tagDone">Tag is made</button>` : '<span></span>'}</div>
    ${open ? `<div class="sum" style="border-left:4px solid var(--red)"><b>Out for repair with ${esc(open.repairer)}</b><dl class="kv"><dt>Sent</dt><dd>${esc(fmtDate(open.sent_date))}</dd><dt>Estimate</dt><dd>${open.estimate != null ? money(open.estimate) : 'Not known'}</dd>${open.work ? `<dt>Work</dt><dd>${esc(open.work)}</dd>` : ''}</dl><button class="btn" id="backRep">Back from repair</button></div>`
      : (i.out_for_repair ? `<div class="sum" style="border-left:4px solid var(--red)"><b>Out for repair${repairAt(i) ? ' with ' + esc(repairAt(i)) : ''}</b><button class="btn" style="margin-top:10px" id="backRep">Back from repair</button></div>` : '') + (ON_HAND.includes(i.status) ? `<div class="btns"><button class="btn alt" data-go="move">Move</button><button class="btn alt" data-go="send">Send for repair</button></div>` : '')}
    <div class="btns"><button class="btn alt" data-go="edit">Edit</button>${['in_stock', 'on_hold'].includes(i.status) ? `<button class="btn" data-go="sold">Mark sold</button>` : '<span></span>'}</div>
    <h2>Purchase receipt</h2>${rcpts.length ? `${pics(rcpts, 'Purchase receipt')}<p class="rs">Tap a receipt to see it full size.</p>` : '<p class="rs">No receipt yet.</p>'}
    <label class="btn alt" style="display:grid;place-items:center;margin-top:8px" for="addRcpt">🧾 ${rcpts.length ? 'Add another purchase receipt' : 'Add purchase receipt'}<input id="addRcpt" type="file" accept="image/*,application/pdf" hidden></label>
    ${invs.length ? `<h2>Repair invoice${invs.length > 1 ? 's' : ''}</h2>${pics(invs, 'Repair invoice')}` : ''}
    ${realNotes(i) ? `<h2>Notes</h2><div class="rs" style="white-space:pre-wrap">${esc(realNotes(i))}</div>` : ''}
    <h2>History</h2>${log.map(historyLine).join('') || '<div class="rs">No changes yet.</div>'}
    <div class="away"><button class="btn alt danger" id="delItem">🗑 Delete item</button></div>`;
  },
  add() { return itemForm(null); },
  edit() { return itemForm(itemById(S.item)); },
  sold() {
    const i = itemById(S.item);
    return `<div class="rs">${esc(i.tag_no)} · ${esc(i.title)}</div>
    <div class="two"><div class="field"><label for="sp">Sold for $</label><input id="sp" inputmode="decimal" value="${i.list_price ?? ''}"></div><div class="field"><label for="sd">Date</label><input id="sd" type="date" value="${today()}"></div></div>
    <div class="two"><div class="field"><label for="cc">CC charge $ (if known)</label><input id="cc" inputmode="decimal" placeholder="0"></div><div class="field"><label for="ex">Extra comm $</label><input id="ex" inputmode="decimal" placeholder="0"></div></div>
    <div class="field"><label for="buyer">Buyer (optional)</label><input id="buyer"></div>
    <div class="sum" id="soldSum"></div>
    <div class="rs" style="margin:-4px 0 10px">The card fee is usually filled in later, on the Payments screen, when the Nick Brock check arrives.</div>
    <button class="btn" id="saveSale">Save sale</button>`;
  },
  move() {
    const i = itemById(S.item), pl = S.places.filter(p => p.kind === 'place' && p.active && p.name !== STEVES);
    return `<div class="rs">${esc(i.tag_no)} · now at ${esc(i.location)}</div>
    <div class="field"><label for="mvd">Date moved</label><input id="mvd" type="date" value="${today()}"></div>
    <div style="display:grid;gap:10px">${pl.map(p => `<button class="btn ${p.name === i.location ? '' : 'alt'}" data-mv="${esc(p.name)}">${esc(p.name)}</button>`).join('')}
    <div class="two"><input id="newPlace" class="field" style="margin:0;min-height:48px;border:1px solid var(--line);border-radius:12px;padding:0 12px;font:16px inherit;background:var(--bg);color:var(--ink)" placeholder="New place"><button class="btn alt" id="addPlace">+ Add a place</button></div>
    <button class="btn warn" data-mv="${STEVES}">${STEVES} (not recommended)</button></div>
    <div class="rs" style="margin-top:10px">Going to a repairer? Use Send for repair so the cost gets tracked.</div>`;
  },
  send() {
    const i = itemById(S.item), reps = S.places.filter(p => p.kind === 'repairer' && p.active);
    return `<div class="rs">${esc(i.tag_no)} · ${esc(i.title)}</div>
    <div class="field"><label for="rr">Repairer</label><select id="rr">${reps.map(r => `<option>${esc(r.name)}</option>`).join('')}<option value="__add">+ Add a repairer…</option></select></div>
    <div class="field" id="newRepWrap" hidden><label for="newRep">New repairer</label><input id="newRep" placeholder="Name"></div>
    <div class="two"><div class="field"><label for="rd">Date sent</label><input id="rd" type="date" value="${today()}"></div><div class="field"><label for="re">Estimate $ (if known)</label><input id="re" inputmode="decimal" placeholder="Optional"></div></div>
    <div class="field"><label for="rx">Expected back (optional)</label><input id="rx" type="date" min="${today()}"><div class="rs">If she leaves this blank, the flag turns bright red after 60 days.</div></div>
    <div class="field"><label for="rw">What is being done (optional)</label><input id="rw" placeholder="Rewire, regild frame"></div>
    <button class="btn" id="doSend">Send for repair</button>`;
  },
  back() {
    const i = itemById(S.item), r = S.openRepair; if (!r && !i.out_for_repair) return go('item');
    // Items marked out for repair in her old workbook have no repair record, so who has it is a best guess and there is no estimate.
    const who = r ? r.repairer : repairAt(i), est = r?.estimate, upd = S.backCharges;
    const pl = S.places.filter(p => p.kind === 'place' && p.active && p.name !== STEVES);
    return `<div class="rs">${esc(i.tag_no)} · back from ${who ? esc(who) : 'repair'}</div>
    ${upd ? `<label class="btn" style="display:grid;place-items:center;margin:10px 0 0" for="binvCam">📷 Snap a photo of the invoice<input id="binvCam" type="file" accept="image/*" capture="environment" hidden></label>
    <label class="btn alt" style="display:grid;place-items:center;margin-top:8px" for="binvFile">📎 Upload a picture or PDF<input id="binvFile" type="file" accept="image/*,application/pdf" hidden></label>
    <p class="rs" id="binvOk">${S.newInvoice ? INVOICE_OK : 'Use Upload if it was scanned or came by email.'}</p>
    <div class="field"><label for="bc">${r ? 'Final repair cost $' : num(i.repair_cost) > 0 ? `Extra repair charges $ (${money(i.repair_cost)} is already there)` : 'Final repair cost $'}</label><input id="bc" inputmode="decimal" value="${est ?? ''}"></div>` : ''}
    ${r ? `<div class="field"><label for="bd">Date back</label><input id="bd" type="date" value="${today()}"></div>` : ''}
    <div class="field"><label for="bw">Where it goes now</label><select id="bw">${pl.map(p => `<option ${p.name === i.location ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></div>
    <div class="sum"><dl class="kv"><dt>Repair so far</dt><dd>${money(i.repair_cost)}</dd><dt>This repair</dt><dd id="bthis">${money(num(est))}</dd><dt class="total">All-in cost after</dt><dd class="total" id="ball">${money(num(i.all_in_cost) + num(est))}</dd></dl></div>
    <button class="btn" id="doBack">Back from repair</button>`;
  },
  canva() {
    const size = TAG_SIZES[localStorage.getItem('tagSize') || '4x3'], pick = canvaItems();
    return `
    <p class="rs">Makes the same tags for Canva: same wording (private notes left off), price and code, at the size you pick.</p>
    <div class="field"><label for="csz">Tag size</label><select id="csz">${Object.entries(TAG_SIZES).map(([k, v]) => `<option value="${k}" ${size === v ? 'selected' : ''}>${v.label}</option>`).join('')}</select></div>
    <div class="field"><label for="cwhich">Which items</label><select id="cwhich"><option value="tag" ${S.canvaWhich !== 'all' ? 'selected' : ''}>Items that need a tag (${canvaItems('tag').length})</option><option value="all" ${S.canvaWhich === 'all' ? 'selected' : ''}>Everything on hand (${canvaItems('all').length})</option></select></div>
    <h2>1. One sample tag</h2><p class="rs">An exact-size picture of one tag (${size.w} × ${size.h} in). In Canva: Create a design → Custom size ${size.w} × ${size.h} in, then Uploads → upload this file and drag it on.</p>
    <button class="btn alt" id="cvSvg" ${pick.length ? '' : 'disabled'}>Download sample tag${pick[0] ? ` (${esc(pick[0].tag_no)})` : ''}</button>
    <h2>2. All the tags as a list</h2><p class="rs">For Canva’s Bulk Create: make one tag design in Canva, then Apps → Bulk create → Upload data and pick this file. Connect Title, Description, Price and Code to the text boxes, and Canva makes one tag per row.</p>
    <button class="btn alt" id="cvCsv" ${pick.length ? '' : 'disabled'}>Download list of ${pick.length} tag${pick.length === 1 ? '' : 's'} (CSV)</button>`;
  },
  tags() {
    S.tagQueue = S.tagQueue.filter(id => itemById(id));
    const size = TAG_SIZES[localStorage.getItem('tagSize') || '4x3'];
    const needing = S.items.filter(i => i.needs_tag && ON_HAND.includes(i.status) && !S.tagQueue.includes(i.id));
    return `<p class="rs">Tags leave off private notes like what she paid, shipping and where it came from. Read the wording before printing.</p>
    ${tip('tags', `<ol><li>This shows the tag for the item you opened. To print several at once, tap <b>Add all that need a tag</b>.</li><li>Check the wording on each tag. Changes are saved to the item, so next time it’s ready.</li><li>Tap <b>Print</b>, or <b>Email as Word file</b> to send the tags to someone, such as the store, or open them in Word. Print on card stock and cut along the dotted lines.</li></ol>`)}
    <div class="field"><label for="tsz">Tag size</label><select id="tsz">${Object.entries(TAG_SIZES).map(([k, v]) => `<option value="${k}" ${size === v ? 'selected' : ''}>${v.label}</option>`).join('')}</select></div>
    ${needing.length ? `<button class="btn alt" id="addNeeding">Add all ${needing.length} that need a tag</button>` : ''}
    ${S.tagQueue.length ? S.tagQueue.map(id => { const i = itemById(id), t = tagFields(i); return `<div class="sum">
      <div class="tagwrap">${tagHtml(t, size)}</div>
      <details><summary class="rs">Change the wording</summary>
      <div class="field"><label for="tb-${id}">Description</label><textarea id="tb-${id}" data-tf="tag_blurb" data-id="${id}" rows="4">${esc(t.full)}</textarea><div class="rs">The title is the item’s short name. Change it with Edit on the item.</div></div>
      <div class="two"><div class="field"><label for="td-${id}">Size</label><input id="td-${id}" data-tf="dimensions" data-id="${id}" value="${esc(t.dims)}" placeholder='17"h x 27"w x 8"d'></div>
      <div class="field"><label for="tp-${id}">Price is</label><select id="tp-${id}" data-tf="tag_price_note" data-id="${id}">${['', 'each', 'the pair', 'the set'].map(o => `<option value="${o}" ${t.note === o ? 'selected' : ''}>${o || 'just the price'}</option>`).join('')}</select></div></div>
      <div class="field"><label for="tc-${id}">Code</label><input id="tc-${id}" data-tf="tag_code" data-id="${id}" value="${esc(t.code)}"></div></details>
      <button class="btn alt sm" data-unq="${id}">Take off this sheet</button></div>`; }).join('') : `<p class="empty">No tags on this sheet yet. Open an item and tap Price tag${needing.length ? ', or add all that need one' : ''}.</p>`}
    ${S.tagQueue.length ? `<div class="btns"><button class="btn" id="doWord">Email as Word file</button><button class="btn" id="doPrint">Print ${S.tagQueue.length} tag${S.tagQueue.length > 1 ? 's' : ''}</button></div><button class="btn alt" id="tagsDone" style="margin-top:10px">They’re made: mark these as tagged</button>` : ''}
    <button class="btn alt sm" data-go="canva" style="margin-top:28px">Canva test</button>`;
  },
  async checks() {
    const [sales, checks] = await Promise.all([
      must(sb.from('sales').select('*').eq('paid', false).order('sale_date')),
      must(sb.from('nb_checks').select('*').order('check_date', { ascending: false }).limit(12))
    ]);
    S.sales = sales; S.checks = checks;
    for (const s of sales) S.check.fees[s.id] ||= { nb: num(s.nb_fee_pct), cc: num(s.card_fee) };
    return `<h2>Nick Brock check</h2>${stubHtml()}
    <div ${S.stub?.parsed ? 'hidden' : ''}><h2>Or close it out by hand</h2>
    <div class="two"><div class="field"><label for="ca">Check amount $</label><input id="ca" inputmode="decimal" value="${esc(S.check.amount ?? '')}"></div><div class="field"><label for="cd">Date</label><input id="cd" type="date" value="${S.check.date || today()}"></div></div>
    <h2>Sales waiting on payment</h2>${sales.length ? sales.map(s => { const i = itemById(s.item_id) || {}; const f = S.check.fees[s.id]; return `<div class="sum"><label class="chk"><input type="checkbox" data-tick="${s.id}" ${S.check.ticked[s.id] ? 'checked' : ''}><span>${esc(i.tag_no)} · ${esc(i.title)}<br><span class="rs">Sold ${money(s.sale_price)} on ${esc(fmtDate(s.sale_date))}${s.buyer ? ' to ' + esc(s.buyer) : ''}</span></span><b data-net="${s.id}"></b></label>
      <div class="two"><div class="field"><label for="nb-${s.id}">NB fee %</label><input id="nb-${s.id}" data-nb="${s.id}" inputmode="decimal" value="${f.nb}"></div><div class="field"><label for="cc-${s.id}">CC charge $</label><input id="cc-${s.id}" data-cc="${s.id}" inputmode="decimal" value="${f.cc}"></div></div></div>`; }).join('') : '<p class="empty">No sales are waiting on payment.</p>'}
    <div class="sum" id="checkSum"></div><button class="btn" id="closeCheck">Close out this check</button></div>
    ${checks.length ? `<h2>Past checks</h2>${checks.map(c => `<div class="line"><span>${c.check_no ? '#' + esc(c.check_no) + ' · ' : ''}${esc(fmtDate(c.check_date))}</span><b>${money(c.amount)}</b></div>`).join('')}` : ''}`;
  },
  async expenses() {
    const y = new Date().getFullYear();
    S.expenses = await must(sb.from('expenses').select('*').gte('spent_on', `${y}-01-01`).order('spent_on', { ascending: false }));
    const month = today().slice(0, 7), mine = S.expenses.filter(e => e.spent_on.startsWith(month));
    const hasRent = mine.some(e => e.category === 'Booth rent');
    return `<div class="sum"><div class="lbl">This month</div><div class="big">${money(mine.reduce((a, e) => a + num(e.amount), 0))}</div><div class="rs">This year: ${money(S.expenses.reduce((a, e) => a + num(e.amount), 0))}</div></div>
    ${hasRent ? '' : `<button class="btn alt" id="addRent">Add this month’s booth rent, ${money(S.settings.monthly_rent)}</button>`}
    <h2>Add an expense</h2><div class="two"><div class="field"><label for="xd">Date</label><input id="xd" type="date" value="${today()}"></div><div class="field"><label for="xa">Amount $</label><input id="xa" inputmode="decimal"></div></div>
    <div class="field"><label for="xc">Category</label><select id="xc">${EXP_CATS.map(c => `<option>${c}</option>`).join('')}</select></div>
    <div class="two"><div class="field"><label for="xv">Paid to</label><input id="xv"></div><div class="field"><label for="xn">Note</label><input id="xn"></div></div>
    <button class="btn" id="saveExp">Save expense</button>
    <h2>This year</h2>${S.expenses.map(e => `<div class="line"><span>${esc(e.category)}${e.vendor ? ', ' + esc(e.vendor) : ''}<br><span class="rs">${esc(fmtDate(e.spent_on))}${e.note ? ' · ' + esc(e.note) : ''}</span></span><b>${money(e.amount)}</b></div>`).join('') || '<p class="empty">None yet.</p>'}`;
  },
  async records() {
    const log = await must(sb.from('change_log').select('*').gte('at', LOG_FROM).order('at', { ascending: false }).limit(30));
    const onHand = S.items.filter(i => ON_HAND.includes(i.status));
    S.rec = await monthData();
    return `<div class="sum"><dl class="kv"><dt>Items on hand</dt><dd>${onHand.length}</dd><dt>Their all-in cost</dt><dd>${money(onHand.reduce((a, i) => a + num(i.all_in_cost), 0))}</dd>${(n => n ? `<dt>Cost not entered</dt><dd>${n} item${n > 1 ? 's' : ''}</dd>` : '')(onHand.filter(i => !costKnown(i)).length)}<dt>Their sticker prices</dt><dd>${money(onHand.reduce((a, i) => a + num(i.list_price), 0))}</dd></dl></div>
    <h2>Month by month</h2>
    <div class="field"><label for="recMonth">Month</label><select id="recMonth">${S.rec.months.map(m => `<option value="${m}" ${m === S.recMonth ? 'selected' : ''}>${monthName(m)}</option>`).join('')}</select></div>
    <div class="chips" id="recKinds">${REC_KINDS.map(([k, t]) => `<button class="chip" data-reck="${k}" aria-pressed="${k === S.recKind}">${t}</button>`).join('')}</div>
    <div id="recList">${monthList()}</div>
    <h2>For the CPA</h2><p class="rs">A report for one tax year (January to December): sales, purchases, expenses, Nick Brock checks and inventory, with a one-page summary. Save the files, then email them to the CPA yourself.</p>
    <div class="field"><label for="taxYear">Tax year</label><select id="taxYear">${taxYears().map(y => `<option ${y === defaultTaxYear() ? 'selected' : ''}>${y}</option>`).join('')}</select></div>
    <div class="btns"><button class="btn" id="taxXlsx">Download Excel report</button><button class="btn alt" id="taxPdf">Download summary (PDF)</button><button class="btn alt" id="taxPics">Download receipts and check pictures (.zip)</button></div>
    <h2>Full backup</h2><p class="rs">Everything, all years, in one Excel file.</p>
    <button class="btn alt" id="dlExcel">Download Excel now</button>
    <div class="sum"><dl class="kv"><dt>Backup email</dt><dd>${S.settings.backup_frequency === 'off' ? 'Off' : esc({ weekly: 'Weekly', biweekly: 'Every 2 weeks', monthly: 'Monthly' }[S.settings.backup_frequency])}</dd><dt>Sent to</dt><dd>${esc(S.settings.backup_email || 'not set')}</dd><dt>Last sent</dt><dd>${S.settings.last_backup_at ? esc(fmtDate(S.settings.last_backup_at.slice(0, 10))) : 'not yet'}</dd></dl><div class="rs">The backup goes out on Monday mornings when it’s due, as an Excel file. Download Excel gives you one any time.</div></div>
    <h2>Latest changes</h2>${log.map(historyLine).join('') || '<div class="rs">No changes yet.</div>'}`;
  },
  settings() {
    const s = S.settings;
    // Removing hides a place or repairer from every list. Nothing is deleted
    // from the records; adding the same name again brings it back.
    const list = kind => S.places.filter(p => p.kind === kind && p.active && p.name !== STEVES).map(p => `<div class="line"><span>${esc(p.name)}</span>${p.name === HOARD ? '<span class="rs">default</span>' : `<button class="btn alt sm" data-remove="${p.id}" aria-label="Remove ${esc(p.name)}" style="width:auto">🗑 Remove</button>`}</div>`).join('');
    return `
    <h2>Pricing</h2><div class="two"><div class="field"><label for="s-mk">Default markup %</label><input id="s-mk" inputmode="decimal" value="${num(s.default_markup_pct)}"></div><div class="field"><label for="s-nb">Nick Brock fee %</label><input id="s-nb" inputmode="decimal" value="${num(s.nb_fee_pct)}"></div></div>
    <h2>Booth</h2><div class="field"><label for="s-rent">Monthly booth rent $</label><input id="s-rent" inputmode="decimal" value="${num(s.monthly_rent)}"></div>
    <h2>Backups</h2><div class="field"><label for="s-fq">Email a backup</label><select id="s-fq">${[['weekly', 'Weekly'], ['biweekly', 'Every 2 weeks'], ['monthly', 'Monthly'], ['off', 'Off']].map(([v, t]) => `<option value="${v}" ${s.backup_frequency === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
    <div class="field"><label for="s-be">Send backups to</label><input id="s-be" type="email" value="${esc(s.backup_email || '')}"></div>
    <h2>Steve</h2><label class="chk" style="grid-template-columns:minmax(0,1fr) auto"><span>Steve’s commentary<br><span class="rs">${s.snark_enabled ? 'On. He has opinions.' : 'Off. Steve has been silenced.'}</span></span><input type="checkbox" id="s-sn" ${s.snark_enabled ? 'checked' : ''}></label>
    <h2>Help</h2><label class="chk" style="grid-template-columns:minmax(0,1fr) auto"><span>Show how-to tips<br><span class="rs">Step-by-step help on screens like the check stub.</span></span><input type="checkbox" id="s-tips" ${s.show_tips ? 'checked' : ''}></label>
    <div class="rs" style="margin-top:8px">Save with the button at the top. Changes apply to new items and sales. Saved sales keep the fee they were saved with.</div>
    <h2>Places</h2>${list('place')}
    <div class="two" style="align-items:end"><div class="field"><label for="newPlace">New place</label><input id="newPlace" placeholder="Storage 6012"></div><button class="btn alt" data-addplace="place" style="margin:10px 0">+ Add place</button></div>
    <h2>Repairers</h2>${list('repairer')}
    <div class="two" style="align-items:end"><div class="field"><label for="newRepairer">New repairer</label><input id="newRepairer" placeholder="Name"></div><button class="btn alt" data-addplace="repairer" style="margin:10px 0">+ Add repairer</button></div>
    <div class="rs">Remove takes a name off every list. Items keep their history, and adding the same name again brings it back.</div>
    <h2>Photo storage</h2><div id="stor" class="rs">Checking…</div>
    ${S.role === 'developer' ? `<h2>Developer</h2><div class="btns"><button class="btn alt" data-go="import">Import workbook</button><button class="btn alt" id="testSnark">Test a Steve pop-up</button><button class="btn alt" id="testTrip">Test a trip pop-up</button></div><p class="rs">Christmas go-live: wipe everything added or changed in the app since the workbook import (all the testing), then import Karen’s latest workbook.</p><div class="btns"><button class="btn danger" id="goLive">Go-live reset</button></div>` : ''}
    <h2>Account</h2><button class="btn alt" id="signOut">Sign out of this device</button>`;
  },
  import() {
    return `
    <p class="rs">Reads the "10.12.26 ACTIVE 2026" and "SOLD 2026" tabs. Nothing is changed until you press Import. Running it again later updates imported items by tag number and adds new ones, so it can be re-run at Christmas with her latest copy.</p>
    <label class="photo" for="wb">Choose her .xlsx file<input id="wb" type="file" accept=".xlsx,.xlsm,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"></label>
    <div id="impOut"></div>`;
  }
};

// The search box stays put while the results under it change, so the keyboard opens only when she taps the
// box and stays open while she types.
function listPage() {
  const hidden = S.showSold && S.view !== 'sell';
  return `<div class="search"><svg width="22" height="22" viewBox="0 0 24 24">${ICONS.find}</svg><input id="q" type="search" placeholder="Tag or words" value="${esc(S.q)}" aria-label="Search items" autocomplete="off">${micBtn('q')}</div><div class="michint" id="mh-q" role="status" hidden></div>
    <div class="field" style="margin:10px 0 0"><label for="catSel">Show</label><select id="catSel"><option value="">${S.view === 'find' ? 'All categories' : 'Choose a category…'}</option>${S.categories.slice().sort((a, b) => a.name.localeCompare(b.name) || a.prefix.localeCompare(b.prefix)).map(c => { const n = S.items.filter(i => i.prefix === c.prefix && (hidden || inList(i))).length; return n || S.cat === c.prefix ? `<option value="${esc(c.prefix)}" ${S.cat === c.prefix ? 'selected' : ''}>${esc(c.name)} (${esc(c.prefix)}) · ${n}</option>` : ''; }).join('')}</select></div>
    <div id="results">${listResults()}</div>`;
}
// Something sold lists only what can still be sold.
const inList = i => (S.view === 'sell' ? ['in_stock', 'on_hold'] : ON_HAND).includes(i.status);
function listResults() {
  const q = S.q.trim().toLowerCase(), words = q.split(/\s+/).filter(Boolean), sell = S.view === 'sell';
  if (S.view !== 'find' && !words.length && !S.cat) return `<p class="empty">Type or say a few words, like “chinese bowl”, or a tag number.</p>`;
  let list = S.items.filter(i => (S.showSold && !sell) || inList(i));
  // Search the tag, words and category name ("pain" finds the Paintings).
  // Groups whose category name matches come first.
  const catHit = i => words.length && words.every(w => catName(i.prefix).toLowerCase().includes(w));
  if (words.length) list = list.filter(i => { const h = `${i.tag_no} ${i.title} ${i.description || ''} ${i.source || ''} ${catName(i.prefix)}`.toLowerCase(); return words.every(w => h.includes(w)); });
  const f = { tag: i => i.needs_tag, rep: i => i.out_for_repair, pay: i => i.status === 'sold_awaiting_payment' };
  const base = S.cat ? list.filter(i => i.prefix === S.cat) : list;
  const counts = Object.fromEntries(Object.entries(f).map(([k, fn]) => [k, base.filter(fn).length])); // counts follow the search and category
  if (S.filter) list = list.filter(f[S.filter]);
  if (S.cat) list = list.filter(i => i.prefix === S.cat);
  // Best matches first: the word in the item's name, then its description, then only its category.
  const rank = i => { if (!words.length) return 0; const t = ` ${String(i.tag_no)} ${i.title}`.toLowerCase(), d = ` ${i.description || ''} ${i.source || ''}`.toLowerCase();
    let r = 0; for (const w of words) r += t.includes(' ' + w) ? 8 : t.includes(w) ? 6 : d.includes(' ' + w) ? 4 : d.includes(w) ? 3 : 1; return r; };
  list.sort((a, b) => (rank(b) - rank(a)) || (catHit(b) - catHit(a)) || a.tag_no.localeCompare(b.tag_no, undefined, { numeric: true }));
  const shown = list.slice(0, 300);
  signedSmall(shown.map(i => (S.photos[i.id] || [])[0]).filter(Boolean)).then(() => { for (const im of shown) { const p = (S.photos[im.id] || [])[0]; const el = document.querySelector(`[data-i="${im.id}"] .th`); if (p && smallUrl(p) && el && !el.querySelector('img')) el.innerHTML = `<img src="${esc(smallUrl(p))}" alt="" loading="lazy">`; } });
  let out = S.view !== 'find' ? '' : `<div class="chips"><button class="chip" data-f="tag" aria-pressed="${S.filter === 'tag'}">Needs tag<b>${counts.tag}</b></button><button class="chip" data-f="rep" aria-pressed="${S.filter === 'rep'}">Out for repair<b>${counts.rep}</b></button><button class="chip" data-f="pay" aria-pressed="${S.filter === 'pay'}">Waiting on payment<b>${counts.pay}</b></button><button class="chip" id="showSold" aria-pressed="${S.showSold}">Include sold</button></div>`;
  let last = null;
  for (const i of shown) {
    const c = i.prefix ? `${i.prefix} ${catName(i.prefix)}` : 'Other';
    if (c !== last) { out += `<div class="cat">${esc(c)}</div>`; last = c; }
    out += `<button class="row" ${sell ? 'data-sell' : 'data-i'}="${i.id}">${thumb(i)}<div class="rtag">${esc(i.tag_no)}</div><div class="rd">${esc(fullDesc(i))}</div><div class="rf">${flags(i) ? `<div class="rs">${flags(i)}</div>` : ''}${!i.out_for_repair || i.location !== repairAt(i) ? `<div class="rs one">${esc(i.location)}</div>` : ''}</div><div class="rp"><b>${i.list_price != null ? money(i.list_price) : '—'}</b>${sell ? '' : onHand(i) === 'undefined' ? `<span class="age undef" data-setdate="${i.id}">on hand undefined</span>` : onHand(i) ? `<span class="age">on hand ${onHand(i)}</span>` : ''}${costKnown(i) ? `cost ${money(i.all_in_cost)}` : 'cost not entered'}</div></button>`;
  }
  if (!S.items.length) out += `<p class="empty">No items yet. Add one, or import her workbook from Settings.</p>`;
  else if (!list.length) out += `<p class="empty">Nothing matches. Try fewer words.</p>`;
  else if (list.length > shown.length) out += `<p class="rs">Showing the first ${shown.length} of ${list.length}. Type more to narrow it.</p>`;
  return out;
}
const showResults = () => { const el = document.getElementById('results'); if (el) el.innerHTML = listResults(); };

function itemForm(i) {
  const edit = !!i; const pl = S.places.filter(p => p.kind === 'place' && p.active && p.name !== STEVES);
  // Default markup unless the item already has its own price (typed,
  // custom %, or imported from her workbook).
  S.priceMode = edit ? (i.price_mode === 'percent' ? 'percent' : (i.price_mode === 'default' || i.list_price == null) ? 'default' : 'fixed') : (S.priceMode || 'default');
  return `
  ${edit ? '' : `<label class="photo" for="ph">${S.newPhoto ? `<img src="${S.newPhoto.url}" alt="New photo">` : 'Tap to add a photo'}<input id="ph" type="file" accept="image/*"></label>`}
  ${edit ? '' : `<label class="btn alt" style="display:grid;place-items:center;margin:8px 0" for="rc" id="rcLbl">${S.newReceipt ? '🧾 Purchase receipt added ✓ (tap to change)' : '🧾 Add purchase receipt (optional)'}<input id="rc" type="file" accept="image/*,application/pdf" hidden></label>`}
  ${edit ? '' : `<div class="field"><label for="ftype">Item type</label><select id="ftype"><option value="">Choose a type…</option>${S.categories.slice().sort((a, b) => a.name.localeCompare(b.name) || a.prefix.localeCompare(b.prefix)).map(c => `<option value="${esc(c.prefix)}">${esc(c.name)} (${esc(c.prefix)})</option>`).join('')}${S.categories.some(c => c.prefix === UNCAT.prefix) ? '' : `<option value="${UNCAT.prefix}">${UNCAT.name} (${UNCAT.prefix})</option>`}<option value="__add">+ Add a new type…</option></select></div>
  <div id="newTypeWrap" hidden><div class="two"><div class="field"><label for="ntName">New type name</label><input id="ntName" placeholder="Sterling silver"></div><div class="field"><label for="ntCode">Tag letters (1 to 3)</label><input id="ntCode" maxlength="3" autocapitalize="characters" autocomplete="off" placeholder="SS"></div></div></div>`}
  <div class="two"><div class="field"><label for="ft">Tag number</label><input id="ft" autocapitalize="characters" autocomplete="off" value="${esc(i?.tag_no)}" placeholder="${edit ? 'C172' : 'Pick a type'}"></div><div class="field"><label for="fp">Purchase price $</label><input id="fp" inputmode="decimal" value="${i && costKnown(i) ? i.purchase_price : ''}" placeholder="0 if free"></div></div>
  <div class="rs" id="tagHint">&nbsp;</div>
  <div class="field"><label for="fn">Short name</label><div class="withmic"><input id="fn" value="${esc(i?.title)}" placeholder="Bowl, famille rose">${micBtn('fn')}</div><div class="michint" id="mh-fn" role="status" hidden></div></div>
  <div class="field"><label for="fsrc">Source (seller or auction)</label><input id="fsrc" value="${esc(i?.source)}" placeholder="Leland Little, lot 212"></div>
  <div class="field"><label for="fd">Description (optional)</label><div class="withmic"><textarea id="fd" rows="3">${esc(i?.description)}</textarea>${micBtn('fd')}</div><div class="michint" id="mh-fd" role="status" hidden></div></div>
  <div class="two"><div class="field"><label for="fr">Repair $</label><input id="fr" inputmode="decimal" value="${i?.repair_cost ?? ''}" placeholder="0"></div><div class="field"><label for="fs">Shipping $</label><input id="fs" inputmode="decimal" value="${i?.shipping_cost ?? ''}" placeholder="0"></div></div>
  <div class="field"><label for="fdate">Bought on</label><input id="fdate" type="date" value="${i?.purchase_date || today()}"></div>
  <h2>List price</h2><div class="chips" style="margin:6px 0"><button class="chip" data-pm="default" aria-pressed="${S.priceMode === 'default'}">Default +${num(S.settings.default_markup_pct)}%</button><button class="chip" data-pm="percent" aria-pressed="${S.priceMode === 'percent'}">Custom %</button><button class="chip" data-pm="fixed" aria-pressed="${S.priceMode === 'fixed'}">Set price</button></div>
  <div class="field" id="pctWrap" ${S.priceMode === 'percent' ? '' : 'hidden'}><label for="fpct">Markup %</label><input id="fpct" inputmode="decimal" value="${i?.price_pct ?? 40}"></div>
  <div class="field" id="fixWrap" ${S.priceMode === 'fixed' ? '' : 'hidden'}><label for="fl">List $</label><input id="fl" inputmode="decimal" value="${i?.list_price ?? ''}"></div>
  <div class="sum"><div class="lbl" id="lpw">List</div><div class="big" id="lp">—</div></div>
  ${edit ? '' : `<div class="field"><label for="fw">Where</label><select id="fw">${pl.map(p => `<option ${p.name === HOARD ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}<option value="__add">+ Add a place…</option></select></div>
  <div class="field" id="newFwWrap" hidden><label for="newFw">New place</label><input id="newFw" placeholder="Storage 5100"></div>
  <label class="chk" style="grid-template-columns:28px minmax(0,1fr)"><input type="checkbox" id="fneedtag" checked><span>Needs a tag</span></label>`}
  <div class="err" id="formErr"></div><button class="btn" id="saveItem">${edit ? 'Save changes' : 'Save item'}</button>`;
}
function computeList() {
  const all = num(val('fp')) + num(val('fr')) + num(val('fs'));
  if (S.priceMode === 'fixed') {
    const list = val('fl') === '' ? null : num(val('fl'));
    const mk = list != null && all > 0 ? Math.round((list / all - 1) * 1000) / 10 : null;
    return { list, note: mk == null ? 'List, typed' : `List, typed: all-in ${money(all)} + ${mk}% markup` };
  }
  if (!all) return { list: null, pct: S.priceMode === 'percent' ? num(val('fpct')) : num(S.settings.default_markup_pct), note: 'List: enter the purchase price, or tap Set price' };
  const pct = S.priceMode === 'percent' ? num(val('fpct')) : num(S.settings.default_markup_pct);
  return { list: Math.round(all * (1 + pct / 100)), pct, note: `List, all-in ${money(all)} + ${pct}%` };
}
function updateList() { const el = document.getElementById('lp'); if (!el) return; const c = computeList(); el.textContent = c.list == null ? '—' : money(c.list); document.getElementById('lpw').textContent = c.note; }

// Changes before Karen got the app are the family's testing. The database keeps them; the app and backups don't show them.
const LOG_FROM = '2026-12-25T18:00:00Z'; // same moment as LOG_FROM in scripts/backup_email.py
function historyLine(l) {
  const when = new Date(l.at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  const n = l.new_values || {}, o = l.old_values || {};
  let what;
  if (n.imported_from && l.action === 'INSERT') what = `Imported from workbook (${esc(n.imported_from)})`;
  else if (l.table_name === 'moves') what = `Moved ${esc(n.from_location || '')} → ${esc(n.to_location)}`;
  else if (l.table_name === 'repairs') what = l.action === 'INSERT' ? `Sent for repair to ${esc(n.repairer)}${n.estimate != null ? ', estimate ' + money(n.estimate) : ''}` : n.returned_date && !o.returned_date ? `Back from ${esc(n.repairer)}, cost ${money(n.final_cost)}` : 'Repair updated';
  else if (l.table_name === 'sales') what = l.action === 'INSERT' ? `Sold for ${money(n.sale_price)}` : diff(o, n, 'Sale');
  else if (l.table_name === 'photos') what = isInvoice(n.path) ? 'Repair invoice added' : l.new_values?.kind === 'receipt' ? 'Purchase receipt added' : 'Photo added';
  else if (l.action === 'INSERT') what = `${esc(l.table_name)} added${n.tag_no ? ': ' + esc(n.tag_no) : ''}`;
  else what = diff(o, n, n.tag_no || l.table_name);
  return `<div class="log"><b>${what}</b><br>${esc(when)}</div>`;
}
function diff(o, n, label) {
  const skip = new Set(['updated_at', 'all_in_cost', 'nb_fee', 'net', 'import_raw']);
  const ch = Object.keys(n).filter(k => !skip.has(k) && JSON.stringify(o[k]) !== JSON.stringify(n[k])).map(k => `${k.replace(/_/g, ' ')}: ${esc(o[k] ?? '—')} → ${esc(n[k] ?? '—')}`);
  return `${esc(label)}: ${ch.join('; ') || 'updated'}`;
}

// ---------- per-view wiring ----------
function wireList() { document.getElementById('catSel').onchange = e => { S.cat = e.target.value; showResults(); }; }
const after = {
  login() {
    document.getElementById('loginForm').onsubmit = async e => {
      e.preventDefault();
      const { error } = await sb.auth.signInWithPassword({ email: val('em'), password: val('pw') });
      if (error) document.getElementById('loginErr').textContent = error.message;
    };
    document.getElementById('forgot').onclick = busy(async () => {
      const email = val('em').trim();
      if (!email) { document.getElementById('loginErr').textContent = 'Type your email above first, then tap Forgot password.'; return; }
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
      document.getElementById('loginErr').textContent = error ? error.message : '';
      if (!error) toast('If that email has a login, a reset link is on its way. Open it on this device.');
    });
  },
  reset() {
    document.getElementById('resetForm').onsubmit = busy(async e => {
      e.preventDefault();
      if (val('np') !== val('np2')) { document.getElementById('resetErr').textContent = 'The two passwords don’t match.'; return; }
      const { error } = await sb.auth.updateUser({ password: val('np') });
      if (error) { document.getElementById('resetErr').textContent = error.message; return; }
      S.recovering = false; history.replaceState(null, '', location.pathname); toast('Password saved. You’re signed in.');
      if (!S.items.length) await loadAll();
      go('home');
    });
  },
  find: wireList, search: wireList, sell: wireList,
  add() { wireForm(null); },
  edit() { wireForm(itemById(S.item)); },
  sold() {
    const i = itemById(S.item);
    const upd = () => { const p = num(val('sp')), fee = Math.round(p * num(S.settings.nb_fee_pct)) / 100, net = p - fee - num(val('cc')) - num(val('ex')), prof = net - num(i.all_in_cost);
      document.getElementById('soldSum').innerHTML = `<dl class="kv"><dt>Sold for</dt><dd>${money(p)}</dd><dt>Nick Brock ${num(S.settings.nb_fee_pct)}%</dt><dd class="neg">−${money(fee)}</dd><dt>CC charge</dt><dd class="neg">−${money(num(val('cc')))}</dd><dt>Extra comm</dt><dd class="neg">−${money(num(val('ex')))}</dd><dt class="total">Net check</dt><dd class="total">${money(net)}</dd><dt>Profit after all-in cost</dt>${costKnown(i) ? `<dd class="${prof < 0 ? 'neg' : 'pos'}">${money(Math.round(prof * 100) / 100)}</dd>` : '<dd>Cost not entered</dd>'}</dl>`; };
    ['sp', 'cc', 'ex'].forEach(id => document.getElementById(id).oninput = upd); upd();
    document.getElementById('saveSale').onclick = busy(async () => {
      if (num(val('sp')) <= 0) return toast('Enter what it sold for.');
      await must(sb.from('sales').insert({ item_id: i.id, sale_date: val('sd') || today(), sale_price: num(val('sp')), nb_fee_pct: num(S.settings.nb_fee_pct), card_fee: num(val('cc')), extra_comm: num(val('ex')), buyer: val('buyer') || null }));
      await must(sb.from('items').update({ status: 'sold_awaiting_payment' }).eq('id', i.id));
      await refreshItem(i.id); toast('Sale saved.'); snark('sale'); go('item');
    });
  },
  move() {
    const i = itemById(S.item);
    const doMove = async to => { if (to === i.location) return go('item');
      await must(sb.from('moves').insert({ item_id: i.id, from_location: i.location, to_location: to, moved_on: val('mvd') || today() }));
      await must(sb.from('items').update({ location: to }).eq('id', i.id)); await refreshItem(i.id); toast('Moved to ' + to + '.'); if (to !== STEVES) snark(/^storage/i.test(to) ? 'storage' : 'move'); go('item'); };
    document.querySelectorAll('[data-mv]').forEach(b => b.onclick = busy(async () => {
      const to = b.dataset.mv;
      if (to === STEVES && !(await stevesWarning())) return;
      await doMove(to);
    }));
    document.getElementById('addPlace').onclick = busy(async () => { const n = val('newPlace').trim(); if (!n) return toast('Type the place first.');
      const row = await must(sb.from('places').insert({ name: n, kind: 'place', sort: 50 }).select().single()); S.places.push(row); render(); });
  },
  send() {
    const i = itemById(S.item), rr = document.getElementById('rr');
    rr.onchange = () => document.getElementById('newRepWrap').hidden = rr.value !== '__add';
    document.getElementById('doSend').onclick = busy(async () => {
      let rep = rr.value;
      if (rep === '__add') { rep = val('newRep').trim(); if (!rep) return toast('Type the repairer’s name.');
        if (!S.places.some(p => p.name === rep)) S.places.push(await must(sb.from('places').insert({ name: rep, kind: 'repairer', sort: 50 }).select().single())); }
      await must(sb.from('repairs').insert({ item_id: i.id, repairer: rep, sent_date: val('rd') || today(), estimate: val('re') === '' ? null : num(val('re')), expected_back: val('rx') || null, work: val('rw') || null }));
      await must(sb.from('items').update({ out_for_repair: true, location: rep }).eq('id', i.id));
      await refreshItem(i.id); toast('Sent to ' + rep + '.'); snark('repair'); go('item');
    });
  },
  back() {
    const i = itemById(S.item), r = S.openRepair;
    const bc = document.getElementById('bc');
    for (const id of ['binvCam', 'binvFile']) { const f = document.getElementById(id); if (f) f.onchange = () => { if (!f.files[0]) return; S.newInvoice = f.files[0]; document.getElementById('binvOk').textContent = INVOICE_OK; }; }
    if (bc) bc.oninput = () => { const c = num(val('bc')); document.getElementById('bthis').textContent = money(c); document.getElementById('ball').textContent = money(num(i.all_in_cost) + c); };
    document.getElementById('doBack').onclick = busy(async () => {
      // No charges to update: the estimate, if there was one, is the final cost.
      if (bc && bc.value.trim() === '') return toast('Type the repair charge first.');
      const c = num(bc ? bc.value : r?.estimate), to = val('bw');
      if (S.newInvoice) { toast('Uploading invoice…'); await addReceipt(i.id, S.newInvoice, true); S.newInvoice = null; }
      if (r) await must(sb.from('repairs').update({ returned_date: val('bd') || today(), final_cost: c }).eq('id', r.id));
      await must(sb.from('items').update({ repair_cost: num(i.repair_cost) + c, out_for_repair: false, location: to }).eq('id', i.id));
      await refreshItem(i.id); toast('Back from repair.'); snark('repair'); go('item');
    });
  },
  item() {
    const i = itemById(S.item);
    const br = document.getElementById('backRep'); if (br) br.onclick = busy(async () => {
      const est = S.openRepair?.estimate, soFar = num(i.repair_cost);
      S.newInvoice = null;
      S.backCharges = await askBox('Do the repair charges need updating?', est != null ? `The estimate was ${money(est)}.` : soFar > 0 ? `Repair charges on this item so far: ${money(soFar)}.` : 'No repair charges are on this item yet.', 'Yes, update the charges', est != null ? `No, ${money(est)} is right` : 'No, leave them as they are');
      go('back');
    });
    document.getElementById('morePh').onchange = busy(async e => { const f = e.target.files[0]; if (!f) return; toast('Uploading photo…'); await addPhoto(i.id, f); toast('Photo added.'); render(); });
    document.getElementById('addRcpt').onchange = busy(async e => { const f = e.target.files[0]; if (!f) return; toast('Uploading purchase receipt…'); await addReceipt(i.id, f); toast('Purchase receipt saved.'); render(); });
    document.getElementById('printTag').onclick = () => { S.tagQueue = [i.id]; go('tags'); };
    document.getElementById('delItem').onclick = busy(async () => {
      if (!await askBox('Delete this item?', `${i.tag_no} · ${i.title} will disappear from the app. Its history is kept in Records, so Steve can bring it back if this was a mistake.`, 'Delete it', 'Keep it')) return;
      await must(sb.from('items').update({ status: 'deleted' }).eq('id', i.id));
      S.items = S.items.filter(x => x.id !== i.id); S.tagQueue = S.tagQueue.filter(x => x !== i.id);
      toast(`${i.tag_no} deleted.`); goHome();
    });
    const td = document.getElementById('tagDone'); if (td) td.onclick = busy(async () => { await must(sb.from('items').update({ needs_tag: false }).eq('id', i.id)); await refreshItem(i.id); render(); });
  },
  canva() {
    document.getElementById('csz').onchange = e => { localStorage.setItem('tagSize', e.target.value); render(); };
    document.getElementById('cwhich').onchange = e => { S.canvaWhich = e.target.value; render(); };
    const sv = document.getElementById('cvSvg'); if (sv) sv.onclick = () => { const i = canvaItems()[0]; if (i) download(`tag ${i.tag_no}.svg`, tagSvg(tagFields(i), TAG_SIZES[localStorage.getItem('tagSize') || '4x3']), 'image/svg+xml'); };
    const cv = document.getElementById('cvCsv'); if (cv) cv.onclick = () => download(`tags for canva ${today()}.csv`, tagsCsv(canvaItems()), 'text/csv');
  },
  tags() {
    wireTips();
    document.getElementById('tsz').onchange = e => { localStorage.setItem('tagSize', e.target.value); render(); };
    const add = document.getElementById('addNeeding'); if (add) add.onclick = () => { S.items.filter(i => i.needs_tag && ON_HAND.includes(i.status)).forEach(i => S.tagQueue.includes(i.id) || S.tagQueue.push(i.id)); saveQueue(); render(); };
    document.querySelectorAll('[data-unq]').forEach(b => b.onclick = () => { S.tagQueue = S.tagQueue.filter(x => x !== b.dataset.unq); saveQueue(); render(); });
    document.querySelectorAll('[data-tf]').forEach(f => f.onchange = busy(async () => {
      const v = f.value.trim(), i = itemById(f.dataset.id), field = f.dataset.tf;
      const def = { tag_blurb: defaultBlurb(i), tag_code: defaultCode(i) }[field];
      await must(sb.from('items').update({ [field]: v && v !== def ? v : null }).eq('id', i.id)); await refreshItem(i.id);
      const open = f.closest('details'); render(); if (open) setTimeout(() => document.getElementById(f.id)?.closest('details')?.setAttribute('open', ''), 50);
    }));
    fitTags(document);
    const wd = document.getElementById('doWord'); if (wd) wd.onclick = busy(async () => {
      const size = TAG_SIZES[localStorage.getItem('tagSize') || '4x3'], items = S.tagQueue.map(itemById);
      // The tags on screen are already shrunk to fit, so Word uses the same writing size.
      const px = [...$main.querySelectorAll('.ptag-in')].map(el => parseFloat(el.style.fontSize));
      const name = items.length === 1 ? `Price tag ${items[0].tag_no}.docx` : `Price tags ${today()}.docx`;
      await saveFile(name, tagsDocx(items.map(tagFields), size, px));
    });
    const pr = document.getElementById('doPrint'); if (pr) pr.onclick = () => {
      const size = TAG_SIZES[localStorage.getItem('tagSize') || '4x3'];
      let area = document.getElementById('printArea'); if (!area) { area = document.createElement('div'); area.id = 'printArea'; document.body.append(area); }
      area.innerHTML = `<div class="tagsheet" style="grid-template-columns:repeat(${size.cols},${size.w}in)">${S.tagQueue.map(id => tagHtml(tagFields(itemById(id)), size)).join('')}</div>`;
      area.style.cssText = 'display:block;position:absolute;left:-9999px;top:0'; fitTags(area); area.style.cssText = '';
      window.print();
    };
    const dn = document.getElementById('tagsDone'); if (dn) dn.onclick = busy(async () => {
      // Lock in the printed code so a reprint later shows the same one.
      for (const id of S.tagQueue) { const i = itemById(id); if (!i) continue; const ch = {}; if (i.needs_tag) ch.needs_tag = false; if (!i.tag_code) ch.tag_code = defaultCode(i); if (Object.keys(ch).length) { await must(sb.from('items').update(ch).eq('id', id)); await refreshItem(id); } }
      S.tagQueue = []; saveQueue(); toast('Marked as tagged.'); goHome();
    });
  },
  checks() {
    wireStub();
    const upd = () => {
      let sum = 0;
      for (const s of S.sales) { const f = S.check.fees[s.id]; const net = num(s.sale_price) - Math.round(num(s.sale_price) * f.nb) / 100 - f.cc - num(s.extra_comm);
        const el = document.querySelector(`[data-net="${s.id}"]`); if (el) el.textContent = money(Math.round(net * 100) / 100); if (S.check.ticked[s.id]) sum += net; }
      const amt = num(val('ca')), d = Math.round((amt - sum) * 100) / 100;
      document.getElementById('checkSum').innerHTML = `<dl class="kv"><dt>Ticked sales, net</dt><dd>${money(Math.round(sum * 100) / 100)}</dd><dt>Check</dt><dd>${money(amt)}</dd></dl><div class="lbl">Difference</div><div class="big ${Math.abs(d) < 0.01 ? 'pos' : 'neg'}">${money(d)}</div><div class="rs">${Math.abs(d) < 0.01 ? 'Matches. Ready to close.' : 'Adjust the fee or card charge on a sale until this is $0.'}</div>`;
    };
    document.querySelectorAll('[data-tick]').forEach(c => c.onchange = () => { S.check.ticked[c.dataset.tick] = c.checked; upd(); });
    document.querySelectorAll('[data-nb]').forEach(c => c.oninput = () => { S.check.fees[c.dataset.nb].nb = num(c.value); upd(); });
    document.querySelectorAll('[data-cc]').forEach(c => c.oninput = () => { S.check.fees[c.dataset.cc].cc = num(c.value); upd(); });
    document.getElementById('ca').oninput = e => { S.check.amount = e.target.value; upd(); };
    document.getElementById('cd').onchange = e => S.check.date = e.target.value;
    upd();
    document.getElementById('closeCheck').onclick = busy(async () => {
      const ids = Object.keys(S.check.ticked).filter(k => S.check.ticked[k]);
      if (!ids.length || num(val('ca')) <= 0) return toast('Enter the check amount and tick its sales.');
      const chk = await must(sb.from('nb_checks').insert({ check_date: val('cd') || today(), amount: num(val('ca')), closed: true }).select().single());
      for (const id of ids) { const s = S.sales.find(x => x.id === id), f = S.check.fees[id];
        await must(sb.from('sales').update({ nb_fee_pct: f.nb, card_fee: f.cc, paid: true, check_id: chk.id }).eq('id', id));
        await must(sb.from('items').update({ status: 'sold_paid' }).eq('id', s.item_id)); await refreshItem(s.item_id); }
      S.check = { ticked: {}, fees: {} }; toast(`Check closed. ${ids.length} sale${ids.length > 1 ? 's' : ''} marked paid.`); snark('check'); render();
    });
  },
  expenses() {
    const save = async row => { await must(sb.from('expenses').insert(row)); toast('Expense saved.'); render(); };
    const r = document.getElementById('addRent'); if (r) r.onclick = busy(() => save({ spent_on: today().slice(0, 8) + '01', category: 'Booth rent', amount: num(S.settings.monthly_rent), vendor: 'Nick Brock' }));
    document.getElementById('saveExp').onclick = busy(() => num(val('xa')) > 0 ? save({ spent_on: val('xd') || today(), category: val('xc'), amount: num(val('xa')), vendor: val('xv') || null, note: val('xn') || null }) : toast('Enter an amount.'));
  },
  records() {
    document.getElementById('dlExcel').onclick = busy(downloadExcel);
    const redo = () => { document.getElementById('recList').innerHTML = monthList(); document.querySelectorAll('[data-reck]').forEach(b => b.setAttribute('aria-pressed', b.dataset.reck === S.recKind)); };
    document.getElementById('recMonth').onchange = e => { S.recMonth = e.target.value; redo(); };
    document.getElementById('recKinds').onclick = e => { const b = e.target.closest('[data-reck]'); if (b) { S.recKind = b.dataset.reck; redo(); } };
    document.getElementById('taxXlsx').onclick = busy(async () => { toast('Building the report…'); await taxExcel(+val('taxYear')); });
    document.getElementById('taxPdf').onclick = busy(async () => { toast('Building the summary…'); await taxPdf(+val('taxYear')); });
    document.getElementById('taxPics').onclick = busy(async () => { toast('Gathering the pictures…'); await taxPictures(+val('taxYear')); });
  },
  settings() {
    S.settingsDirty = false;
    // Space used by pictures and backups, out of the free plan's 1 GB.
    sb.rpc('storage_usage').then(({ data, error }) => {
      const el = document.getElementById('stor'); if (!el) return;
      if (error || !data) return el.textContent = 'Could not check storage just now.';
      const mb = b => (b / 1048576).toFixed(b < 10485760 ? 1 : 0) + ' MB', total = data.reduce((a, r) => a + Number(r.bytes), 0);
      el.outerHTML = `<dl class="kv">${data.map(r => `<dt>${esc(r.kind)} (${r.files})</dt><dd>${mb(Number(r.bytes))}</dd>`).join('')}<dt><b>Total</b></dt><dd><b>${mb(total)}</b> of 1,024 MB (${Math.round(total / 10737418.24)}%)</dd></dl>`;
    });
    const top = document.getElementById('topSave');
    // Any change lights up the Save button in the top bar, which stays put while she scrolls.
    const dirty = () => { S.settingsDirty = true; if (top) { top.textContent = 'Save'; top.classList.add('dirty'); } };
    ['s-mk', 's-nb', 's-rent', 's-fq', 's-be', 's-sn', 's-tips'].forEach(id => { const el = document.getElementById(id); el.addEventListener('input', dirty); el.addEventListener('change', dirty); });
    const doSave = busy(() => saveSettings(true));
    if (top) top.onclick = doSave;
    document.querySelectorAll('[data-remove]').forEach(c => c.onclick = busy(async () => {
      const p0 = S.places.find(p => p.id === c.dataset.remove); if (!p0) return;
      const there0 = S.items.filter(i => ON_HAND.includes(i.status) && i.location === p0.name).length;
      if (!await askBox(`Remove ${p0.name}?`, `${p0.name} will come off the ${p0.kind === 'place' ? 'places' : 'repairers'} lists. Past records keep it, and adding the name again brings it back.${there0 ? ` ${there0} item${there0 > 1 ? 's are' : ' is'} there right now.` : ''}`, 'Yes, remove it', 'Keep it')) return;
      const row = await must(sb.from('places').update({ active: false }).eq('id', c.dataset.remove).select().single());
      S.places = S.places.map(p => p.id === row.id ? row : p);
      const there = S.items.filter(i => ON_HAND.includes(i.status) && i.location === row.name).length;
      toast(`${row.name} removed.${there ? ` ${there} item${there > 1 ? 's still show' : ' still shows'} it as the location until moved.` : ''}`); render();
    }));
    document.querySelectorAll('[data-addplace]').forEach(b => b.onclick = busy(async () => {
      const kind = b.dataset.addplace, box = document.getElementById(kind === 'place' ? 'newPlace' : 'newRepairer'), name = box.value.trim();
      if (!name) return toast(`Type the ${kind === 'place' ? 'place' : 'repairer'}’s name first.`);
      const same = S.places.find(p => p.name.toLowerCase() === name.toLowerCase());
      if (same && same.active) return toast(`${same.name} is already on the list.`);
      const row = same ? await must(sb.from('places').update({ active: true }).eq('id', same.id).select().single())
        : await must(sb.from('places').insert({ name, kind, sort: 50 }).select().single());
      S.places = S.places.filter(p => p.id !== row.id).concat(row); toast(`${row.name} added.`); render();
    }));
    const t = document.getElementById('testSnark'); if (t) t.onclick = () => snark('purchase', true);
    const gl = document.getElementById('goLive'); if (gl) gl.onclick = async () => {
      let p; try { p = await must(sb.rpc('go_live_preview')); } catch (e) { toast('Could not check: ' + e.message); return; }
      const n = (k, w) => p[k] ? `${p[k]} ${w}` : '';
      const list = [n('items_added', 'items added'), n('items_edited', 'items edited'), n('sales_added', 'sales added'), n('sales_edited', 'sales edited'), n('checks_added', 'checks'), n('expenses_added', 'expenses'), n('moves_added', 'moves'), n('repairs_added', 'repairs'), n('photos_added', 'photos')].filter(Boolean);
      if (!list.length) { toast('Nothing to reset. The data is as imported.'); return; }
      if (!await askBox('Wipe all testing?', `Since the import: ${list.join(', ')}. All of it will be removed or put back to how it was. A copy is kept in the database archive, but the app will not show it again.`, 'Continue', 'Cancel')) return;
      if (!await askBox('Are you sure?', 'This is the Christmas go-live step. After it, import Karen’s latest workbook.', 'Yes, wipe the testing', 'Cancel')) return;
      try { await must(sb.rpc('go_live_reset')); await loadAll(); toast('Testing wiped. Now import her latest workbook.'); render(); } catch (e) { toast('Reset failed: ' + e.message); }
    };
    const tt = document.getElementById('testTrip'); if (tt) tt.onclick = () => { const p = SNARK.filter(l => l.event === 'trip'); if (p.length) toast(p[Math.floor(Math.random() * p.length)].text, true); };
    document.getElementById('signOut').onclick = async () => { await sb.auth.signOut({ scope: 'local' }); };
  },
  import() {
    document.getElementById('wb').onchange = busy(async e => {
      const f = e.target.files[0]; if (!f) return;
      const out = document.getElementById('impOut'); out.innerHTML = '<p class="rs">Reading…</p>';
      const mod = await import('./import.js');
      const plan = await mod.readWorkbook(f, { prefixOf, items: S.items });
      out.innerHTML = mod.previewHtml(plan, esc, money) + `<label class="chk" style="grid-template-columns:minmax(0,1fr) auto"><span>Her workbook wins<br><span class="rs">Also takes places, flags, sticker prices and paid sales from the workbook. Leave this on for go-live. Turn it off once Karen is using the app, or it will undo her changes.</span></span><input type="checkbox" id="wbFirst" ${S.items.every(i => i.imported_from) ? 'checked' : ''}></label><button class="btn" id="runImport">Import</button>`;
      document.getElementById('runImport').onclick = busy(async () => {
        out.querySelector('#runImport').textContent = 'Importing…';
        const res = await mod.runImport(plan, sb, must, S.items, document.getElementById('wbFirst').checked);
        await loadAll(); out.innerHTML = `<div class="sum"><b>Done.</b> ${res.inserted} items added, ${res.updated} updated, ${res.sales} sales added, ${res.salesUpdated} sales updated.</div>` + mod.previewHtml(plan, esc, money, true);
        snark('purchase', true);
      });
    });
  }
};

// ---------- check stub (Live Text paste) ----------
// Lines on the stub become sales: an unpaid sale on that tag is updated to
// the stub price, otherwise a new sale is recorded. Nothing saves until she
// presses Close out.
function stubPlan() {
  const st = S.stub; if (!st?.parsed) return [];
  const byTag = new Map(S.items.map(i => [String(i.tag_no).toUpperCase(), i]));
  return st.parsed.lines.filter(l => l.kind === 'sale').map((l, k) => {
    const pick = st.pick[k];
    const item = pick === '' ? null : pick ? itemById(pick) : (l.tag && byTag.get(l.tag));
    const sale = item && S.sales.find(x => x.item_id === item.id);
    let state = 'skip';
    if (item) state = sale ? 'match' : (item.status === 'sold_paid' && pick === undefined ? 'paid' : 'new');
    return { k, line: l, item, sale, state };
  });
}
// ---------- price tags ----------
// Her printed tag: "Antiques Acquired", the description, the size, the price
// and a code like KC-L123B-626 (tag number, then the month and year bought).
const TAG_SIZES = {
  '4x3': { w: 4, h: 3, cols: 2, label: '4 × 3 in, 6 to a page' },
  '3.5x2': { w: 3.5, h: 2, cols: 2, label: '3.5 × 2 in (business card), 10 to a page' },
  '5x3': { w: 5, h: 3, cols: 1, label: '5 × 3 in (index card), 3 to a page' }
};
const saveQueue = () => {}; // the sheet starts fresh each time
// The workbook import left bookkeeping lines in notes (the original LOC cell,
// column D, an odd sold-date cell). The raw cells are kept in import_raw, so
// these lines are only noise on the item page.
const IMPORT_NOTE = /^(LOC in workbook|Column D|SOLD\/DATE cell):/;
const realNotes = i => (i.notes || '').split('\n').filter(l => l.trim() && !IMPORT_NOTE.test(l.trim())).join('\n');

// What a customer may see. Her spreadsheet descriptions mix in private notes (what she paid, shipping,
// repairer, where it came from, tag numbers), so the default tag text keeps only the descriptive parts.
const PRIVATE_BIT = /\$|\bnet\s*\/\s*k\b|^\s*net\s*$|\bpaid\b|\bpd\b|\bcost\b|\bship|\bgift\b|\bhouse\b|\bmom\b|\bbought\b|\bfrom\s+(mom|dad|estate|auction|sale)|\b(ebay|auction|estate sale)\b|^\s*[A-Z]{1,3}\s*:|\b\d+\s*\/\s*\d*\s*BP\b|\bBP\b/i;
const privateTag = (seg, i) => { const t = seg.trim(); if (!t) return true;
  if (PRIVATE_BIT.test(t)) return true;
  if (/^[A-Z]{1,4}\d+[A-Z]?$/i.test(t)) return true; // another tag number, e.g. F125
  if (i.tag_no && t.toLowerCase() === String(i.tag_no).toLowerCase()) return true;
  if (i.source && t.toLowerCase().includes(String(i.source).toLowerCase())) return true;
  return false; };
const cleanBlurb = (text, i) => (text || '').split(',').filter(seg => !privateTag(seg, i)).map(x => x.trim()).join(', ').replace(/\s+/g, ' ').trim();
// The title goes on its own line. Imported descriptions start with the title, so it is taken off the front of the description.
const defaultTitle = i => { const t = i.title === '(no description)' ? '' : i.title || ''; return cleanBlurb(t, i) || (cleanBlurb(i.description, i) ? '' : t); };
const splitTitle = (title, blurb) => {
  // The import cut long titles short with "…"; the description then says it all.
  if (title.endsWith('…') && blurb) return ['', blurb];
  const t = title.toLowerCase(), b = blurb.toLowerCase();
  if (!t || !b.startsWith(t)) return [title, blurb];
  const rest = blurb.slice(t.length);
  return !rest || /^\s*[,.;:]/.test(rest) ? [title, rest.replace(/^[\s,.;:]+/, '')] : ['', blurb];
};
const defaultBlurb = i => cleanBlurb(i.description, i);
const defaultCode = i => { const d = i.purchase_date ? new Date(i.purchase_date + 'T12:00:00') : new Date(); return `KC-${i.tag_no}-${d.getMonth() + 1}${String(d.getFullYear()).slice(2)}`; };
const tagFields = i => ({ ...(([title, blurb]) => ({ title, blurb }))(splitTitle(defaultTitle(i), i.tag_blurb || defaultBlurb(i))), full: i.tag_blurb || defaultBlurb(i), dims: i.dimensions || '', note: i.tag_price_note || '', code: i.tag_code || defaultCode(i), price: i.list_price });
const tagHtml = (t, size) => `<div class="ptag" style="width:${size.w}in;height:${size.h}in"><div class="ptag-in">
  <div class="ptag-h">Antiques Acquired</div>${t.title ? `<div class="ptag-t">${esc(t.title)}</div>` : ''}${t.blurb ? `<div class="ptag-b">${esc(t.blurb)}</div>` : ''}${t.dims ? `<div class="ptag-d">${esc(t.dims)}</div>` : ''}
  <div class="ptag-p">${t.price != null ? '$' + Math.round(num(t.price)).toLocaleString('en-US') : ''}${t.note ? ' ' + esc(t.note) : ''}</div><div class="ptag-c">${esc(t.code)}</div></div></div>`;
// ----- Canva export -----
const canvaItems = (w = S.canvaWhich) => S.items.filter(i => ON_HAND.includes(i.status) && (w === 'all' || i.needs_tag)).sort((a, b) => a.tag_no.localeCompare(b.tag_no, undefined, { numeric: true }));
const priceText = t => (t.price != null ? '$' + Math.round(num(t.price)).toLocaleString('en-US') : '') + (t.note ? ' ' + t.note : '');
function tagsCsv(items) {
  const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = [['Tag', 'Title', 'Description', 'Size', 'Price', 'Code']].concat(items.map(i => { const t = tagFields(i); return [i.tag_no, t.title, t.blurb, t.dims, priceText(t), t.code]; }));
  return '\ufeff' + rows.map(r => r.map(q).join(',')).join('\r\n') + '\r\n';
}
function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type })), a = document.createElement('a');
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}
// One tag as an exact-size SVG (inches), laid out like the printed tag and shrunk until it fits.
function tagSvg(t, size) {
  const W = size.w * 96, H = size.h * 96, pad = 0.2 * 96, maxW = W - 2 * pad, ctx = document.createElement('canvas').getContext('2d');
  const font = (px, bold) => `${bold ? 'bold ' : ''}${px}px Georgia, 'Times New Roman', serif`;
  const wrap = (text, px, bold) => { ctx.font = font(px, bold); const out = []; let line = '';
    for (const w of String(text).split(/\s+/).filter(Boolean)) { const tryL = line ? line + ' ' + w : w; if (ctx.measureText(tryL).width > maxW && line) { out.push(line); line = w; } else line = tryL; }
    if (line) out.push(line); return out; };
  let f = 17, blocks;
  for (; f >= 6; f -= 0.5) {
    blocks = [{ lines: ['ANTIQUES ACQUIRED'], px: f * 1.1, sp: 0.15 }];
    if (t.title) blocks.push({ lines: wrap(t.title, f * 1.1, true), px: f * 1.1, bold: true, sp: 0.35 });
    if (t.blurb) blocks.push({ lines: wrap(t.blurb, f), px: f, sp: 0.35 });
    if (t.dims) blocks.push({ lines: wrap(t.dims, f * 0.95), px: f * 0.95, sp: 0.35 });
    blocks.push({ lines: [priceText(t)], px: f * 1.3, bold: true, sp: 0.6 }, { lines: [t.code], px: f * 0.85, sp: 0.2 });
    const tall = blocks.reduce((n, b) => n + b.px * b.sp + b.lines.length * b.px * 1.3, 0);
    if (tall <= (H - 2 * pad) * 0.9) break;
  }
  let y = pad, svg = '';
  for (const b of blocks) { y += b.px * b.sp; for (const l of b.lines) { y += b.px * 1.3; svg += `<text x="${W / 2}" y="${(y - b.px * 0.3).toFixed(1)}" font-family="Georgia, 'Times New Roman', serif" font-size="${b.px.toFixed(1)}" ${b.bold ? 'font-weight="bold" ' : ''}${b.lines[0] === 'ANTIQUES ACQUIRED' ? 'letter-spacing="1.5" ' : ''}text-anchor="middle" fill="#111">${esc(l)}</text>`; } }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size.w}in" height="${size.h}in" viewBox="0 0 ${W} ${H}"><rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" fill="#fff" stroke="#999" stroke-dasharray="4 3"/>${svg}</svg>`;
}
// The tags as a Word document: one table per file, each cell the exact size of a tag, dashed cut lines.
const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
function tagsDocx(tags, size, px) {
  const tw = inches => Math.round(inches * 1440), x = s => esc(String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ''));
  const line = (text, pxs, { bold, caps, before = 0 } = {}) => text ? `<w:p><w:pPr><w:spacing w:before="${Math.round(before * 15)}" w:after="0"/><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Georgia" w:hAnsi="Georgia" w:cs="Georgia"/>${bold ? '<w:b/>' : ''}${caps ? '<w:smallCaps/>' : ''}<w:sz w:val="${Math.max(8, Math.round(pxs * 1.5))}"/></w:rPr><w:t xml:space="preserve">${x(text)}</w:t></w:r></w:p>` : '';
  const cell = (t, f) => `<w:tc><w:tcPr><w:tcW w:w="${tw(size.w)}" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>${t ? line('Antiques Acquired', f * 1.25, { caps: true }) + line(t.title, f * 1.1, { bold: true, before: f * 0.4 }) + line(t.blurb, f, { before: f * 0.3 }) + line(t.dims, f * 0.95, { before: f * 0.4 }) + line(priceText(t), f * 1.3, { bold: true, before: f * 0.6 }) + line(t.code, f * 0.85, { before: f * 0.2 }) : '<w:p/>'}</w:tc>`;
  let rows = '';
  for (let k = 0; k < tags.length; k += size.cols) rows += `<w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="${tw(size.h)}" w:hRule="exact"/></w:trPr>${Array.from({ length: size.cols }, (_, c) => cell(tags[k + c], px[k + c] || 14)).join('')}</w:tr>`;
  const edge = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(e => `<w:${e} w:val="dashed" w:sz="4" w:space="0" w:color="999999"/>`).join('');
  const side = tw((8.5 - size.w * size.cols) / 2), head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const doc = `${head}<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:tbl><w:tblPr><w:tblW w:w="${tw(size.w * size.cols)}" w:type="dxa"/><w:jc w:val="center"/><w:tblBorders>${edge}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="${tw(0.2)}" w:type="dxa"/><w:right w:w="${tw(0.2)}" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${`<w:gridCol w:w="${tw(size.w)}"/>`.repeat(size.cols)}</w:tblGrid>${rows}</w:tbl><w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/><w:rPr><w:sz w:val="2"/></w:rPr></w:pPr></w:p><w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="${tw(0.4)}" w:right="${side}" w:bottom="${tw(0.35)}" w:left="${side}" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const enc = new TextEncoder();
  return new Blob([makeZip([
    ['[Content_Types].xml', `${head}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="${DOCX}.main+xml"/></Types>`],
    ['_rels/.rels', `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`],
    ['word/document.xml', doc]
  ].map(([name, text]) => ({ name, data: enc.encode(text) })))], { type: DOCX });
}
// On an iPhone or iPad a file goes to the share sheet, which offers Mail, Word, Print and Save to Files. Elsewhere it downloads.
async function saveFile(name, blob) {
  const file = new File([blob], name, { type: blob.type });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { return await navigator.share({ files: [file] }); } catch (e) { if (e.name === 'AbortError') return; }
  }
  download(name, blob, blob.type);
  toast('Saved to your Downloads. Attach it to an email, or open it in Word.');
}
// Shrink the writing on a tag until it fits.
function fitTags(root) {
  root.querySelectorAll('.ptag').forEach(tag => { const inn = tag.querySelector('.ptag-in'); let f = 17; inn.style.fontSize = f + 'px'; const room = (tag.clientHeight - 2) * 0.85, b = tag.querySelector('.ptag-b');
    const tall = () => [...inn.children].reduce((n, c) => n + c.scrollHeight, 0) * 1.15; // natural height incl. gaps
    while ((tall() > room || (b && b.scrollHeight > b.clientHeight + 1)) && f > 6) inn.style.fontSize = (f -= 0.5) + 'px'; });
}

// Settings save from the top-bar Save button or the one on the page. Leaving the
// page, or closing the app, with unsaved changes saves them too, so nothing is lost.
async function saveSettings(stay) {
  if (!document.getElementById('s-mk')) return;
  const row = { default_markup_pct: num(val('s-mk')), nb_fee_pct: num(val('s-nb')), monthly_rent: num(val('s-rent')), backup_frequency: val('s-fq'), backup_email: val('s-be').trim() || null, snark_enabled: document.getElementById('s-sn').checked, show_tips: document.getElementById('s-tips').checked };
  S.settingsDirty = false;
  try { S.settings = await must(sb.from('settings').update(row).eq('id', 1).select().single()); }
  catch (e) { S.settingsDirty = stay; toast('Settings did not save. Check the connection and try again.'); throw e; }
  if (S.settings.show_tips) Object.keys(localStorage).filter(k => k.startsWith('tip-')).forEach(k => localStorage.removeItem(k));
  toast('Settings saved.'); if (stay) render();
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && S.view === 'settings' && S.settingsDirty) saveSettings(true).catch(() => {}); });

// How-to tips: shown until she turns them off (synced through settings).
// "Hide this tip" hides one tip on this device only.
function tip(key, html) {
  if (!S.settings?.show_tips || localStorage.getItem('tip-' + key)) return '';
  return `<div class="tip"><div class="lbl">How this works</div>${html}<div class="btns"><button class="btn alt sm" data-tiphide="${key}">Hide this tip</button><button class="btn alt sm" data-tipsoff>I’ve got the hang of it</button></div></div>`;
}
function wireTips() {
  document.querySelectorAll('[data-tiphide]').forEach(b => b.onclick = () => { localStorage.setItem('tip-' + b.dataset.tiphide, '1'); render(); });
  document.querySelectorAll('[data-tipsoff]').forEach(b => b.onclick = busy(async () => {
    S.settings = await must(sb.from('settings').update({ show_tips: false }).eq('id', 1).select().single());
    toast('Tips are off. Turn them back on in Settings any time.'); render();
  }));
}
function stubHtml() {
  const st = S.stub;
  const photo = st?.photoUrl ? `<img class="stubimg" src="${st.photoUrl}" alt="Photo of the check stub">` : '';
  const intro = `${st?.parsed ? '' : tip('stub', `<ol><li>Tap <b>Take a photo of the stub</b>. Lay it flat in good light and fill the screen with it.</li>
      <li>When the photo appears, press and hold on the words, tap <b>Select All</b>, then <b>Copy</b>.</li>
      <li>Tap <b>Paste the stub</b>, then tap the little <b>Paste</b> bubble your phone shows.</li>
      <li>Look over the list. Green ticks mean the numbers add up. Then tap <b>Close out</b>.</li></ol>
      <p class="rs">If the words won’t select in here, open the photo in the Photos app, copy the words there, and come back to tap Paste the stub.</p>`)}
    <label class="btn ${st?.photoUrl ? 'alt' : ''}" for="stubPh">${st?.photoUrl ? 'Retake the photo' : 'Take a photo of the stub'}</label>
    <input id="stubPh" type="file" accept="image/*" capture="environment" hidden>
    ${photo}${photo ? '<p class="rs">Press and hold on the words above, tap Select All, then Copy.</p>' : ''}
    <button class="btn ${st?.photoUrl && !st?.parsed ? '' : 'alt'}" id="pasteStub">Paste the stub</button>
    <details${st?.text && !st?.parsed ? ' open' : ''}><summary class="rs">Paste didn’t work? Paste it in a box instead</summary>
    <div class="field"><label for="stubTx">Pasted text</label><textarea id="stubTx" rows="6" placeholder="Paste here">${esc(st?.text || '')}</textarea></div>
    <button class="btn alt" id="readStub">Read it</button></details>`;
  if (!st?.parsed) return intro;
  const p = st.parsed, plan = stubPlan();
  const onHand = S.items.filter(i => i.status !== 'sold_paid').sort((a, b) => String(a.tag_no).localeCompare(String(b.tag_no), undefined, { numeric: true }));
  const pickBox = r => `<select data-pick="${r.k}"><option value="">Skip this line</option>${onHand.map(i => `<option value="${i.id}" ${r.item?.id === i.id ? 'selected' : ''}>${esc(i.tag_no)} · ${esc(i.title)}</option>`).join('')}</select>`;
  const say = r => ({
    match: r.sale && num(r.sale.sale_price) !== r.line.amount ? `Matches her sale. Price changes from ${money(r.sale.sale_price)} to ${money(r.line.amount)}.` : 'Matches her sale.',
    new: 'Not marked sold yet. A sale will be recorded at the stub price.',
    paid: 'Already marked paid on an earlier check. Skipped unless you pick it.',
    skip: r.line.tag ? `Tag ${esc(r.line.tag)} isn’t in the app. Pick the item or skip.` : 'No tag on this line. Pick the item or skip.'
  }[r.state]);
  let gi = -1;
  const rows = p.lines.map(l => {
    if (l.kind === 'comm') return `<div class="line"><span>Less ${l.pct}% commission on ${money(l.base)}</span><b class="${l.ok ? 'pos' : 'neg'}">${money(l.amount)} ${l.ok ? '✓' : '✗'}</b></div>`;
    gi++; const r = plan[gi];
    return `<div class="sum"><div class="line"><span><b>${esc(l.tag || 'No tag')}</b> ${esc(r.item ? r.item.title : l.text)}</span><b>${money(l.amount)}</b></div>
      <div class="rs">${say(r)}</div>${r.state === 'skip' || r.state === 'paid' || st.pick[r.k] !== undefined ? pickBox(r) : ''}</div>`;
  }).join('');
  const used = plan.filter(r => r.state === 'match' || r.state === 'new');
  const allGood = p.totalOk && p.lines.every(l => l.kind !== 'comm' || l.ok) && used.length === plan.length;
  return intro + `<h2>What the stub says</h2>
    <div class="two"><div class="field"><label for="cn">Check number</label><input id="cn" value="${esc(st.checkNo ?? p.checkNo ?? '')}"></div><div class="field"><label for="cd2">Check date</label><input id="cd2" type="date" value="${esc(st.date ?? p.date ?? today())}"></div></div>
    ${rows}
    <div class="sum"><dl class="kv"><dt>Lines add up to</dt><dd>${money(p.sum)}</dd><dt class="total">Stub total</dt><dd class="total ${p.totalOk ? 'pos' : 'neg'}">${p.total == null ? 'not found' : money(p.total)} ${p.totalOk ? '✓' : '✗'}</dd></dl>
    ${p.warnings.map(w => `<p class="rs neg">${esc(w)}</p>`).join('')}
    <p class="rs">${used.length} of ${plan.length} lines will be marked paid. No card charge comes off this stub, so card charges are set to $0.</p></div>
    ${allGood ? '<div class="sum"><b class="pos">Everything matches the stub.</b> <span class="rs">Tap Close out and you’re done.</span></div>' : '<div class="sum"><b class="neg">Something needs a look.</b> <span class="rs">Check the lines marked above before closing out.</span></div>'}
    <button class="btn" id="closeStub">Close out check${st.checkNo ?? p.checkNo ? ' #' + esc(st.checkNo ?? p.checkNo) : ''}</button>
    <button class="btn alt" id="clearStub">Start over</button>`;
}
function wireStub() {
  wireTips();
  const keep = () => { if (S.stub) { const n = document.getElementById('cn'), d = document.getElementById('cd2'); if (n) S.stub.checkNo = n.value; if (d) S.stub.date = d.value; } };
  const read = async text => {
    if (!text.trim()) return toast('Nothing was copied yet. Press and hold the words on the photo, tap Select All, then Copy.');
    const { parseStub } = await import('./stub.js');
    const parsed = parseStub(text);
    if (!parsed.lines.some(l => l.kind === 'sale')) { S.stub = { ...(S.stub || {}), text, parsed: null }; render(); return toast('That text has no KC lines in it. Copy the stub again.'); }
    S.stub = { ...(S.stub || {}), text, parsed, pick: {}, checkNo: undefined, date: undefined }; render();
  };
  document.getElementById('stubPh').onchange = e => { const f = e.target.files[0]; if (!f) return; keep(); S.stub ||= { pick: {} }; if (S.stub.photoUrl) URL.revokeObjectURL(S.stub.photoUrl); S.stub.photo = f; S.stub.photoUrl = URL.createObjectURL(f); render(); };
  document.getElementById('pasteStub').onclick = busy(async () => {
    let text = '';
    try { text = await navigator.clipboard.readText(); } catch { const d = document.querySelector('details'); if (d) d.open = true; return toast('Your device didn’t allow the paste. Paste into the box instead.'); }
    await read(text);
  });
  const tx = document.getElementById('stubTx');
  tx.onpaste = () => setTimeout(() => read(tx.value), 0);
  document.getElementById('readStub').onclick = busy(() => read(tx.value));
  document.querySelectorAll('[data-pick]').forEach(c => c.onchange = () => { keep(); S.stub.pick[c.dataset.pick] = c.value; render(); });
  const clr = document.getElementById('clearStub'); if (clr) clr.onclick = () => { if (S.stub?.photoUrl) URL.revokeObjectURL(S.stub.photoUrl); S.stub = null; render(); };
  const cl = document.getElementById('closeStub'); if (!cl) return;
  cl.onclick = busy(async () => {
    keep();
    const p = S.stub.parsed, plan = stubPlan().filter(r => r.state === 'match' || r.state === 'new');
    if (!plan.length) return toast('No lines are matched to items yet.');
    if (p.total == null) return toast('I couldn’t read the check total.');
    const date = S.stub.date || p.date || today(), checkNo = S.stub.checkNo || p.checkNo || null;
    let photo_path = null;
    if (S.stub.photo) { photo_path = `checks/${crypto.randomUUID()}.jpg`; await must(sb.storage.from('photos').upload(photo_path, await resize(S.stub.photo, 2400), { contentType: 'image/jpeg' })); }
    const chk = await must(sb.from('nb_checks').insert({ check_no: checkNo, check_date: date, amount: p.total, closed: true, photo_path, stub_text: S.stub.text, note: p.totalOk ? 'Read from the stub' : 'Read from the stub; total did not match' }).select().single());
    for (const r of plan) {
      const fields = { sale_price: r.line.amount, nb_fee_pct: r.line.pct, card_fee: 0, paid: true, check_id: chk.id };
      if (r.state === 'match') await must(sb.from('sales').update(fields).eq('id', r.sale.id));
      else await must(sb.from('sales').insert({ ...fields, item_id: r.item.id, sale_date: date, note: `Recorded from check ${checkNo ? '#' + checkNo : 'stub'}` }));
      await must(sb.from('items').update({ status: 'sold_paid' }).eq('id', r.item.id)); await refreshItem(r.item.id);
    }
    S.stub = null; toast(`Check closed. ${plan.length} sale${plan.length > 1 ? 's' : ''} marked paid.`); snark('check'); render();
  });
}

// ---------- speaking instead of typing ----------
// Uses the device's own speech recognition. Apple leaves that out of apps opened from the iPhone Home Screen
// (WebKit bug 225298), so there, and wherever it fails, the button opens the keyboard and points to the
// keyboard's own microphone key.
const micBtn = id => `<button type="button" class="mic" data-mic="${id}" aria-label="Speak instead of typing"><svg viewBox="0 0 24 24">${ICONS.mic}</svg></button>`;
const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
let micOff = !Speech || navigator.standalone === true, rec = null;
function micHint(id, text) { const h = document.getElementById('mh-' + id); if (h) { h.hidden = !text; h.textContent = text || ''; } }
function stopMic() { const r = rec; rec = null; try { r?.abort(); } catch { } }
function dictate(id) {
  const el = document.getElementById(id), btn = document.querySelector(`[data-mic="${id}"]`); if (!el || !btn) return;
  if (rec) { const same = rec.box === id; if (same) return rec.stop(); stopMic(); document.querySelectorAll('.mic.on').forEach(b => b.classList.remove('on')); }
  if (micOff) {
    el.focus(); el.setSelectionRange?.(el.value.length, el.value.length);
    return micHint(id, 'Now tap the microphone on the keyboard and talk.');
  }
  // Search starts over; the name and description add to what is there.
  const before = id === 'q' ? '' : el.value.trim();
  const r = rec = new Speech(); r.box = id; r.lang = 'en-US'; r.interimResults = true; r.continuous = false;
  let alive = false, heard = false, failed = false;
  const done = () => { clearTimeout(watch); btn.classList.remove('on'); if (rec === r) rec = null; };
  const fail = () => { failed = true; micOff = true; done(); try { r.abort(); } catch { } micHint(id, 'Listening isn’t available here. Tap the microphone button again to use the one on the keyboard.'); };
  // Some iPhones start listening but never answer.
  const watch = setTimeout(() => { if (!alive && rec === r) fail(); }, 10000);
  r.onstart = r.onaudiostart = () => { alive = true; if (rec === r) micHint(id, 'Listening… talk now.'); };
  r.onresult = e => {
    if (rec !== r) return; alive = heard = true;
    const said = [...e.results].map(x => x[0].transcript).join(' ').replace(/\s+/g, ' ').trim();
    el.value = before ? before + ' ' + said : id === 'fn' || id === 'fd' ? said.charAt(0).toUpperCase() + said.slice(1) : said;
    el.dispatchEvent(new Event('input', { bubbles: true }));
  };
  r.onerror = e => { if (rec !== r || e.error === 'aborted') return; if (e.error === 'no-speech') { alive = true; return; } fail(); };
  r.onend = () => { if (failed || rec !== r) return; done(); micHint(id, heard ? '' : 'I didn’t hear anything. Tap the microphone and try again.'); };
  btn.classList.add('on'); micHint(id, 'Starting the microphone…');
  try { r.start(); } catch { fail(); }
}

// One pop-up box for questions: title, text, and the two button labels.
function askBox(title, text, yes, no) {
  document.getElementById('modalTitle').textContent = title;
  document.getElementById('modalText').textContent = text;
  document.getElementById('modalYes').textContent = yes;
  document.getElementById('modalNo').textContent = no;
  const m = document.getElementById('modal'); m.classList.add('on');
  return new Promise(res => {
    document.getElementById('modalNo').onclick = () => { m.classList.remove('on'); res(false); };
    document.getElementById('modalYes').onclick = () => { m.classList.remove('on'); res(true); };
  });
}
// Ask for a missing purchase date and save it, so "on hand" can count from it.
function setPurchaseDate(id) {
  const i = itemById(id); if (!i) return;
  const m = document.createElement('div'); m.className = 'modal on';
  m.innerHTML = `<div class="box"><h2 style="color:var(--ink)">When was it bought?</h2><p>${esc(i.tag_no)} · ${esc(i.title)}</p><div class="field"><label for="pdIn">Purchase date</label><input type="date" id="pdIn" max="${today()}" value="${today()}"></div><p class="err" id="pdErr"></p><button class="btn" id="pdSave">Save date</button><button class="btn alt" id="pdNo" style="margin-top:8px">Cancel</button></div>`;
  document.body.appendChild(m);
  const close = () => m.remove();
  m.querySelector('#pdNo').onclick = close;
  m.querySelector('#pdSave').onclick = busy(async () => {
    const v = m.querySelector('#pdIn').value;
    if (!v) { m.querySelector('#pdErr').textContent = 'Pick a date first.'; return; }
    await must(sb.from('items').update({ purchase_date: v }).eq('id', id)); await refreshItem(id);
    close(); toast('Purchase date saved.'); render();
  });
}
async function stevesWarning() {
  document.body.classList.remove('flash'); void document.body.offsetWidth; document.body.classList.add('flash');
  return askBox('Strongly advised against', 'Moving antiques to Steve’s house is ill-advised. Steve has a dog, two left hands and no idea what sancai means. Steve accepts no liability.', 'Do it anyway', 'Never mind');
}

function wireForm(i) {
  const fw = document.getElementById('fw'); if (fw) fw.onchange = () => { document.getElementById('newFwWrap').hidden = fw.value !== '__add'; if (fw.value === '__add') document.getElementById('newFw').focus(); };
  const ft = document.getElementById('ft');
  const hint = () => {
    const t = ft.value.trim().toUpperCase(), p = prefixOf(t) || (t.match(/^[A-Z]+/) || [''])[0];
    const dup = S.items.some(x => x.tag_no.toUpperCase() === t && x.id !== i?.id);
    const used = S.items.filter(x => x.prefix === p && p).map(x => x.tag_no).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    document.getElementById('tagHint').innerHTML = dup ? `<span class="neg">${esc(t)} already exists.</span>` : used.length ? `Last ${esc(p)} used: ${esc(used[used.length - 1])}` : p ? `No ${esc(p)} items yet${prefixOf(t) ? '' : ' (new prefix)'}` : '&nbsp;';
  };
  ft.oninput = hint; hint();
  // Choosing the item type fills in the next free tag number for that type.
  // Deleted items still hold their numbers, so ask the database, not just the list on screen.
  const ftype = document.getElementById('ftype');
  const ntCode = document.getElementById('ntCode');
  let lastTaken = '';
  const codeCheck = (force) => {
    const c = ntCode.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3); if (ntCode.value !== c) ntCode.value = c;
    const taken = S.categories.find(x => x.prefix === c) || (c === UNCAT.prefix ? UNCAT : null);
    if (taken && (force === true || lastTaken !== c)) {
      // Shake the letters box and say so at the bottom, once per new clash (and again on Save).
      ntCode.classList.remove('shake'); void ntCode.offsetWidth; ntCode.classList.add('shake');
      toast(`${c} is already taken by ${taken.name}. Pick other letters, or choose ${taken.name} from the Item type list.`);
    }
    lastTaken = taken ? c : '';
    if (!c) { ft.value = ''; document.getElementById('tagHint').innerHTML = 'Type 1 to 3 letters for the new type.'; return null; }
    if (taken) { ft.value = ''; document.getElementById('tagHint').innerHTML = `<span class="neg">${esc(c)} is already taken by ${esc(taken.name)}. Pick other letters.</span>`; return null; }
    ft.value = c + 1; document.getElementById('tagHint').innerHTML = `New type: its tags will be ${esc(c)}1, ${esc(c)}2 and so on.`; return c;
  };
  if (ntCode) { ntCode.oninput = codeCheck; ntCode.onanimationend = () => ntCode.classList.remove('shake'); }
  if (ftype) ftype.onchange = busy(async () => {
    const p = ftype.value; document.getElementById('newTypeWrap').hidden = p !== '__add';
    if (p === '__add') { document.getElementById('ntName').focus(); codeCheck(); return; }
    if (!p) return;
    const rows = await must(sb.from('items').select('tag_no').eq('prefix', p));
    const n = Math.max(0, ...rows.map(r => r.tag_no.toUpperCase()).filter(t => t.startsWith(p)).map(t => parseInt(t.slice(p.length), 10)).filter(Number.isFinite));
    ft.value = p + (n + 1); hint();
  });
  ['fp', 'fr', 'fs', 'fpct', 'fl'].forEach(id => { const el = document.getElementById(id); if (el) el.oninput = updateList; });
  document.querySelectorAll('[data-pm]').forEach(b => b.onclick = () => { S.priceMode = b.dataset.pm; document.querySelectorAll('[data-pm]').forEach(x => x.setAttribute('aria-pressed', x === b)); document.getElementById('pctWrap').hidden = S.priceMode !== 'percent'; document.getElementById('fixWrap').hidden = S.priceMode !== 'fixed'; updateList(); });
  updateList();
  const rc = document.getElementById('rc');
  if (rc) rc.onchange = () => { const f = rc.files[0]; if (!f) return; S.newReceipt = f; document.getElementById('rcLbl').firstChild.textContent = '🧾 Purchase receipt added ✓ (tap to change)'; };
  const ph = document.getElementById('ph');
  if (ph) ph.onchange = () => { const f = ph.files[0]; if (!f) return; S.newPhoto = { file: f, url: URL.createObjectURL(f) }; const l = ph.closest('label'); l.querySelector('img')?.remove(); l.firstChild.nodeType === 3 && (l.firstChild.textContent = ''); l.insertAdjacentHTML('afterbegin', `<img src="${S.newPhoto.url}" alt="New photo">`); };
  document.getElementById('saveItem').onclick = busy(async () => {
    const err = document.getElementById('formErr'); err.textContent = '';
    const tag = ft.value.trim().toUpperCase(), title = val('fn').trim();
    if (!i && val('ftype') === '__add') {
      const code = val('ntCode'), had = S.categories.find(x => x.prefix === code) || (code === UNCAT.prefix ? UNCAT : null);
      if (!code) return err.textContent = 'Type 1 to 3 letters for the new type.';
      if (had && had.name !== val('ntName').trim()) { codeCheck(true); return err.textContent = `${code} is already taken by ${had.name}. Pick other letters.`; }
    }
    if (!tag || !title) return err.textContent = 'Tag number and short name are needed.';
    if (S.items.some(x => x.tag_no.toUpperCase() === tag && x.id !== i?.id)) return err.textContent = `${tag} already exists.`;
    // A new type is saved first, so the tag's letters belong to a real type.
    if (!i && val('ftype') === '__add') {
      const name = val('ntName').trim(), code = val('ntCode'), had = S.categories.find(x => x.prefix === code);
      if ((had && had.name !== name) || (!had && code === UNCAT.prefix)) { codeCheck(true); return err.textContent = `${code} is already taken. Pick other letters.`; }
      if (!name || !/^[A-Z]{1,3}$/.test(code)) return err.textContent = 'Give the new type a name and 1 to 3 letters.';
      if (!tag.startsWith(code)) return err.textContent = `The tag number should start with ${code}.`;
      if (!had) S.categories.push(await must(sb.from('categories').insert({ prefix: code, name, confirmed: true }).select().single()));
    }
    if (!i && val('ftype') === UNCAT.prefix && !S.categories.some(c => c.prefix === UNCAT.prefix))
      S.categories.push(await must(sb.from('categories').insert({ ...UNCAT, confirmed: true }).select().single()));
    const c = computeList();
    const row = { tag_no: tag, prefix: prefixOf(tag), title, source: val('fsrc') || null, description: val('fd') || null, purchase_price: num(val('fp')), repair_cost: num(val('fr')), shipping_cost: num(val('fs')), purchase_date: val('fdate') || null, list_price: c.list, price_mode: S.priceMode, price_pct: S.priceMode === 'fixed' ? null : c.pct };
    // A typed 0 means it was free. Left out until SQL 011 has added the column.
    if (S.items.some(x => 'cost_is_zero' in x)) row.cost_is_zero = val('fp').trim() !== '' && num(val('fp')) === 0;
    if (i) { await must(sb.from('items').update(row).eq('id', i.id)); await refreshItem(i.id); toast('Saved.'); return go('item'); }
    let where = val('fw') || HOARD;
    if (where === '__add') { where = val('newFw').trim(); if (!where) { err.textContent = 'Type the new place, or pick one from the list.'; return; }
      const old = S.places.find(p => p.name.toLowerCase() === where.toLowerCase());
      if (old) { where = old.name; if (!old.active) { await must(sb.from('places').update({ active: true }).eq('id', old.id)); old.active = true; } }
      else S.places.push(await must(sb.from('places').insert({ name: where, kind: 'place', sort: 50 }).select().single())); }
    Object.assign(row, { location: where, needs_tag: document.getElementById('fneedtag').checked });
    const saved = await must(sb.from('items').insert(row).select().single());
    S.items.push(saved);
    if (S.newPhoto) { toast('Uploading photo…'); await addPhoto(saved.id, S.newPhoto.file); }
    if (S.newReceipt) { toast('Uploading purchase receipt…'); await addReceipt(saved.id, S.newReceipt); }
    S.newPhoto = null; S.newReceipt = null; S.priceMode = 'default'; toast(`${tag} saved.`); snark('purchase'); go('item', { item: saved.id });
  });
}

function busy(fn) { return async e => { const b = e?.currentTarget; if (b?.dataset?.busy) return; if (b?.dataset) b.dataset.busy = 1; try { await fn(e); } catch (x) { showError(x); } finally { if (b?.dataset) delete b.dataset.busy; } }; }

async function downloadExcel() {
  const XLSX = await import('https://cdn.sheetjs.com/xlsx-0.20.3/package/xlsx.mjs');
  const [sales, expenses, log] = await Promise.all([fetchAll('sales'), fetchAll('expenses'), must(sb.from('change_log').select('at,table_name,action,row_id,old_values,new_values').gte('at', LOG_FROM).order('at', { ascending: false }).limit(5000))]);
  const byId = Object.fromEntries(S.items.map(i => [i.id, i]));
  const items = S.items.slice().sort((a, b) => a.tag_no.localeCompare(b.tag_no, undefined, { numeric: true })).map(i => ({ LOC: i.location, 'INV#': i.tag_no, 'Pur.Date': i.purchase_date, Description: i.title + (i.description ? ', ' + i.description : ''), 'K Goods': costKnown(i) ? num(i.purchase_price) : NO_COST, Repair: num(i.repair_cost), SHIPPING: num(i.shipping_cost), 'All-in cost': costKnown(i) ? num(i.all_in_cost) : NO_COST, List: i.list_price, Status: STATUS[i.status], 'Needs tag': i.needs_tag ? 'Yes' : '', 'Out for repair': i.out_for_repair ? 'Yes' : '', Source: i.source, Notes: i.notes }));
  const sl = sales.map(s => ({ 'INV#': byId[s.item_id]?.tag_no, Description: byId[s.item_id]?.title, 'SOLD/DATE': s.sale_date, 'K Goods': costKnown(byId[s.item_id] || {}) ? num(byId[s.item_id].purchase_price) : NO_COST, Repair: num(byId[s.item_id]?.repair_cost), SHIPPING: num(byId[s.item_id]?.shipping_cost), 'Sold for $': num(s.sale_price), Comm: num(s.nb_fee) + num(s.extra_comm), 'CC CHARGE': num(s.card_fee), 'Net Check': num(s.net), 'Profit after all-in cost': costKnown(byId[s.item_id] || {}) ? Math.round((num(s.net) - num(byId[s.item_id].all_in_cost)) * 100) / 100 : NO_COST, Paid: s.paid ? 'Yes' : 'No', Buyer: s.buyer }));
  const ex = expenses.map(e => ({ Date: e.spent_on, Category: e.category, Amount: num(e.amount), 'Paid to': e.vendor, Note: e.note }));
  const lg = log.map(l => ({ When: l.at, Table: l.table_name, Action: l.action, Record: l.row_id, Before: l.old_values ? JSON.stringify(l.old_values) : '', After: l.new_values ? JSON.stringify(l.new_values) : '' }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(items), 'Items');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sl), 'Sales');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(ex), 'Expenses');
  if (lg.length) XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(lg), 'Change log');
  XLSX.writeFile(wb, `Old Shit ${today()}.xlsx`);
}

// ---------- Records: month by month ----------
const REC_KINDS = [['income', 'Income'], ['expenses', 'Expenses'], ['sales', 'Sales'], ['purchases', 'Purchases'], ['repairs', 'Repairs']];
const monthName = m => new Date(m + '-15T12:00:00').toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
async function monthData() {
  const [sales, expenses, checks, repairs] = await Promise.all([fetchAll('sales'), fetchAll('expenses'), fetchAll('nb_checks'), fetchAll('repairs')]);
  const live = new Set(S.items.map(i => i.id));
  const d = { sales: sales.filter(x => live.has(x.item_id)), expenses, checks, repairs: repairs.filter(r => live.has(r.item_id)) };
  // Months that have anything in them, newest first, always including this month.
  const ms = new Set([today().slice(0, 7)]);
  d.sales.forEach(x => ms.add(x.sale_date?.slice(0, 7))); expenses.forEach(e => ms.add(e.spent_on?.slice(0, 7))); checks.forEach(c => ms.add(c.check_date?.slice(0, 7)));
  d.repairs.forEach(r => { ms.add(r.sent_date?.slice(0, 7)); if (r.returned_date) ms.add(r.returned_date.slice(0, 7)); });
  S.items.forEach(i => i.purchase_date && ms.add(i.purchase_date.slice(0, 7)));
  d.months = [...ms].filter(Boolean).sort().reverse();
  if (!S.recMonth || !d.months.includes(S.recMonth)) S.recMonth = d.months[0];
  S.recKind ||= 'income';
  return d;
}
function monthList() {
  const d = S.rec, m = S.recMonth, inM = x => !!x && x.startsWith(m), it = id => itemById(id) || {};
  const row = (left, sub, right, i) => `<div class="line"${i ? ` data-i="${i}" style="cursor:pointer"` : ''}><span>${left}${sub ? `<br><span class="rs">${sub}</span>` : ''}</span><b>${right}</b></div>`;
  const total = (label, v) => `<div class="line"><span><b>${label}</b></span><b>${v}</b></div>`;
  const none = what => `<p class="empty">No ${what} in ${monthName(m)}.</p>`;
  const byDate = k => (a, b) => (a[k] || '').localeCompare(b[k] || '');
  if (S.recKind === 'income') {
    const ck = d.checks.filter(c => inM(c.check_date)).sort(byDate('check_date'));
    if (!ck.length) return none('Nick Brock checks');
    return ck.map(c => row(`Nick Brock check${c.check_no ? ' #' + esc(c.check_no) : ''}`, esc(fmtDate(c.check_date)) + ` · paid ${d.sales.filter(x => x.check_id === c.id).length} sale(s)`, money(c.amount))).join('') + total('Total income', money(ck.reduce((a, c) => a + num(c.amount), 0)));
  }
  if (S.recKind === 'expenses') {
    const ex = d.expenses.filter(e => inM(e.spent_on)).sort(byDate('spent_on'));
    if (!ex.length) return none('expenses');
    const cats = {}; ex.forEach(e => { cats[e.category] = (cats[e.category] || 0) + num(e.amount); });
    return ex.map(e => row(esc(e.category) + (e.vendor ? ', ' + esc(e.vendor) : ''), esc(fmtDate(e.spent_on)) + (e.note ? ' · ' + esc(e.note) : ''), money(e.amount))).join('')
      + total('Total expenses', money(ex.reduce((a, e) => a + num(e.amount), 0)))
      + (Object.keys(cats).length > 1 ? `<p class="rs" style="margin-top:8px">${Object.entries(cats).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${esc(k)} ${money(v)}`).join(' · ')}</p>` : '');
  }
  if (S.recKind === 'sales') {
    const sl = d.sales.filter(x => inM(x.sale_date)).sort(byDate('sale_date'));
    if (!sl.length) return none('sales');
    return sl.map(x => { const i = it(x.item_id); return row(`<b>${esc(i.tag_no)}</b> ${esc(i.title)}`, `${esc(fmtDate(x.sale_date))} · net ${money(x.net)} · ${x.paid ? 'paid' : 'waiting on payment'}`, money(x.sale_price), x.item_id); }).join('')
      + total('Total sold', money(sl.reduce((a, x) => a + num(x.sale_price), 0))) + total('Net to her', money(sl.reduce((a, x) => a + num(x.net), 0)));
  }
  if (S.recKind === 'purchases') {
    const pb = S.items.filter(i => inM(i.purchase_date)).sort(byDate('purchase_date'));
    if (!pb.length) return none('purchases');
    return pb.map(i => row(`<b>${esc(i.tag_no)}</b> ${esc(i.title)}`, esc(fmtDate(i.purchase_date)) + (i.source ? ' · from ' + esc(i.source) : ''), costKnown(i) ? money(i.purchase_price) : 'Cost not entered', i.id)).join('')
      + total(`${pb.length} item${pb.length > 1 ? 's' : ''} bought`, money(pb.reduce((a, i) => a + num(i.purchase_price), 0)));
  }
  // Repairs: sent this month, and older ones that came back this month.
  const cost = r => r.final_cost != null ? money(r.final_cost) : r.estimate != null ? `${money(r.estimate)} est.` : 'TBD';
  const state = r => r.returned_date ? `back ${fmtDate(r.returned_date)}` : `still out${r.expected_back ? ', expected ' + fmtDate(r.expected_back) : ''}`;
  const sent = d.repairs.filter(r => inM(r.sent_date)).sort(byDate('sent_date'));
  const back = d.repairs.filter(r => inM(r.returned_date) && !inM(r.sent_date)).sort(byDate('returned_date'));
  if (!sent.length && !back.length) return none('repairs');
  const one = r => { const i = it(r.item_id); return row(`<b>${esc(i.tag_no)}</b> ${esc(i.title)}`, `${esc(r.repairer)} · sent ${esc(fmtDate(r.sent_date))} · ${esc(state(r))}${r.work ? ' · ' + esc(r.work) : ''}`, cost(r), r.item_id); };
  const known = [...sent, ...back].reduce((a, r) => a + num(r.final_cost ?? r.estimate), 0), tbd = [...sent, ...back].filter(r => r.final_cost == null && r.estimate == null).length;
  return (sent.length ? `<p class="rs" style="margin:6px 0 0"><b>Sent for repair</b></p>` + sent.map(one).join('') : '')
    + (back.length ? `<p class="rs" style="margin:14px 0 0"><b>Came back this month (sent earlier)</b></p>` + back.map(one).join('') : '')
    + total('Cost so far (final, or estimate)', money(known)) + (tbd ? `<p class="rs" style="margin-top:6px">${tbd} repair${tbd > 1 ? 's have' : ' has'} no cost entered yet (TBD).</p>` : '');
}

// ---------- tax-year report for the CPA ----------
// Sales count on the sale date. Nick Brock checks are listed by the date
// received, so the CPA can match them to bank deposits. Each item's cost is
// what she paid plus repair and shipping (all-in cost).
const GONE = ['returned', 'given_away', 'kept_personally', 'broken_lost'];
const r2 = n => Math.round(n * 100) / 100;
const sum = (a, f) => r2(a.reduce((t, x) => t + num(f(x)), 0));
function taxYears() {
  const now = new Date().getFullYear(), ds = S.items.map(i => i.purchase_date).filter(Boolean).sort();
  const first = Math.max(2015, ds.length ? +ds[0].slice(0, 4) : now);
  const out = []; for (let y = now; y >= first; y--) out.push(y); return out;
}
// January to April she is usually doing last year's taxes.
const defaultTaxYear = () => { const d = new Date(); return d.getMonth() < 4 ? d.getFullYear() - 1 : d.getFullYear(); };

async function taxData(year) {
  const y0 = `${year}-01-01`, y1 = `${year}-12-31`, inY = d => !!d && d >= y0 && d <= y1;
  const [items, sales, expenses, checks] = await Promise.all([fetchAll('items'), fetchAll('sales'), fetchAll('expenses'), fetchAll('nb_checks')]);
  const live = items.filter(i => i.status !== 'deleted'), byId = Object.fromEntries(items.map(i => [i.id, i]));
  const asOf = y1 < today() ? y1 : today(), dayBefore = `${year - 1}-12-31`;
  const soldBy = d => new Set(sales.filter(x => x.sale_date <= d).map(x => x.item_id));
  const hasSale = new Set(sales.map(x => x.item_id));
  // On hand on day d: bought by then, not sold by then, not gone (gone dates aren't recorded).
  // A "sold" item with no sale record is left out rather than counted forever.
  const invAt = d => { const sold = soldBy(d); return live.filter(i => !GONE.includes(i.status) && (!i.purchase_date || i.purchase_date <= d) && !sold.has(i.id) && !(i.status.startsWith('sold') && !hasSale.has(i.id))); };
  const ys = sales.filter(x => inY(x.sale_date) && byId[x.item_id]?.status !== 'deleted').sort((a, b) => a.sale_date.localeCompare(b.sale_date));
  const cost = x => byId[x.item_id] || {};
  const ex = expenses.filter(e => inY(e.spent_on)).sort((a, b) => a.spent_on.localeCompare(b.spent_on));
  const ck = checks.filter(c => inY(c.check_date)).sort((a, b) => a.check_date.localeCompare(b.check_date));
  const bought = live.filter(i => inY(i.purchase_date)).sort((a, b) => a.purchase_date.localeCompare(b.purchase_date));
  const begin = invAt(dayBefore), end = invAt(asOf);
  const cats = {}; ex.forEach(e => { cats[e.category] = r2((cats[e.category] || 0) + num(e.amount)); });
  const t = {
    year, asOf, salesN: ys.length, gross: sum(ys, x => x.sale_price), nbFee: sum(ys, x => x.nb_fee), card: sum(ys, x => x.card_fee), extra: sum(ys, x => x.extra_comm), net: sum(ys, x => x.net),
    cogsBuy: sum(ys, x => cost(x).purchase_price), cogsRep: sum(ys, x => cost(x).repair_cost), cogsShip: sum(ys, x => cost(x).shipping_cost), cogs: sum(ys, x => cost(x).all_in_cost),
    expTotal: sum(ex, e => e.amount), cats,
    checksN: ck.length, checks: sum(ck, c => c.amount),
    unpaid: ys.filter(x => !x.paid), boughtN: bought.length, boughtBuy: sum(bought, i => i.purchase_price), boughtRep: sum(bought, i => i.repair_cost), boughtShip: sum(bought, i => i.shipping_cost),
    beginN: begin.length, beginCost: sum(begin, i => i.all_in_cost), endN: end.length, endCost: sum(end, i => i.all_in_cost),
    noDate: new Set([...begin, ...end].filter(i => !i.purchase_date).map(i => i.id)).size, gone: live.filter(i => GONE.includes(i.status))
  };
  t.grossProfit = r2(t.net - t.cogs); t.netProfit = r2(t.grossProfit - t.expTotal);
  return { t, ys, cost, ex, ck, bought, end, byId, sales };
}

function taxSummaryRows(t) {
  const partial = t.asOf !== `${t.year}-12-31`;
  return [
    ['Sales (by sale date)', null],
    ['Items sold', t.salesN, 'n'], ['Gross sales', t.gross], ['Nick Brock commission', -t.nbFee], ['Credit card fees', -t.card], ['Other commission', -t.extra], ['Net to her from sales', t.net],
    ['Cost of items sold', null],
    ['What she paid', t.cogsBuy], ['Repairs', t.cogsRep], ['Shipping', t.cogsShip], ['Total cost of items sold', t.cogs],
    ['Profit', null],
    ['Gross profit (net sales minus cost of items sold)', t.grossProfit], ['Business expenses', -t.expTotal], ['Net profit', t.netProfit],
    ['Business expenses by category', null],
    ...Object.entries(t.cats).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, v]), ['Total expenses', t.expTotal],
    ['Money received', null],
    ['Nick Brock checks received', t.checksN, 'n'], ['Total of those checks', t.checks], [`Sold in ${t.year} but not yet paid`, t.unpaid.length, 'n'], ['Net still owed on those', sum(t.unpaid, x => x.net)],
    ['Inventory (at cost: paid + repairs + shipping)', null],
    [`On hand Jan 1, ${t.year}`, t.beginCost], ['Number of items', t.beginN, 'n'],
    [`Bought in ${t.year}: what she paid`, t.boughtBuy], [`Bought in ${t.year}: repairs`, t.boughtRep], [`Bought in ${t.year}: shipping`, t.boughtShip], ['Number of items bought', t.boughtN, 'n'],
    [`On hand ${partial ? fmtDate(t.asOf) + ' (today; the year is not over)' : 'Dec 31, ' + t.year}`, t.endCost], ['Number of items', t.endN, 'n']
  ];
}
const TAX_NOTES = t => [
  'Prepared from the booth records in the Old Shit app. For the CPA to review; this is not tax advice.',
  'Sales are counted on the sale date. Nick Brock checks are listed by the date received, so they can be matched to bank deposits.',
  'Each item\'s cost is what she paid plus its repairs and shipping. Repairs and shipping are not repeated under business expenses.',
  ...(t.noDate ? [`${t.noDate} item${t.noDate > 1 ? 's have' : ' has'} no purchase date and ${t.noDate > 1 ? 'are' : 'is'} counted as on hand at the start of the year.`] : []),
  ...(t.gone.length ? [`${t.gone.length} item${t.gone.length > 1 ? 's were' : ' was'} returned, given away, kept or broken. The app does not record when, so they are left out of inventory and listed on their own sheet.`] : [])
];

async function taxExcel(year) {
  const XLSX = await import('https://cdn.sheetjs.com/xlsx-0.20.3/package/xlsx.mjs');
  const { t, ys, cost, ex, ck, bought, end, sales, byId } = await taxData(year);
  const wb = XLSX.utils.book_new(), M = '$#,##0.00;[Red]-$#,##0.00';
  const fmt = (ws, cols, widths) => {
    const r = XLSX.utils.decode_range(ws['!ref'] || 'A1');
    for (let R = r.s.r + 1; R <= r.e.r; R++) cols.forEach(C => { const c = ws[XLSX.utils.encode_cell({ r: R, c: C })]; if (c && c.t === 'n') c.z = M; });
    ws['!cols'] = widths.map(w => ({ wch: w }));
    return ws;
  };
  // Section headings in capitals; money cells get a currency format below.
  const out = [[`Antiques booth: ${year} tax year`], [`Prepared ${fmtDate(today())}`], []]; taxSummaryRows(t).forEach(([k, v, kind]) => out.push(v === null ? [k.toUpperCase()] : [k, v]));
  out.push([], ['NOTES'], ...TAX_NOTES(t).map(n => [n]));
  const ws = XLSX.utils.aoa_to_sheet(out);
  taxSummaryRows(t).forEach(([, v, kind], k) => { const c = ws[XLSX.utils.encode_cell({ r: 3 + k, c: 1 })]; if (c && c.t === 'n' && kind !== 'n') c.z = M; });
  ws['!cols'] = [{ wch: 52 }, { wch: 16 }];
  XLSX.utils.book_append_sheet(wb, ws, 'Summary');
  const checkOf = Object.fromEntries(ck.map(c => [c.id, c]));
  XLSX.utils.book_append_sheet(wb, fmt(XLSX.utils.json_to_sheet(ys.map(x => { const i = cost(x); return { 'Sale date': x.sale_date, Tag: i.tag_no, Item: i.title, 'Sold for': num(x.sale_price), 'Nick Brock commission': num(x.nb_fee), 'Card fee': num(x.card_fee), 'Other commission': num(x.extra_comm), 'Net to her': num(x.net), 'Date bought': i.purchase_date, 'She paid': num(i.purchase_price), Repairs: num(i.repair_cost), Shipping: num(i.shipping_cost), 'Total cost': num(i.all_in_cost), Profit: r2(num(x.net) - num(i.all_in_cost)), Paid: x.paid ? 'Yes' : 'Not yet', 'Check date': checkOf[x.check_id]?.check_date || '' }; })), [3, 4, 5, 6, 7, 9, 10, 11, 12, 13], [11, 8, 40, 11, 12, 10, 12, 11, 11, 11, 10, 10, 11, 11, 8, 11]), 'Sales');
  XLSX.utils.book_append_sheet(wb, fmt(XLSX.utils.json_to_sheet(bought.map(i => ({ 'Date bought': i.purchase_date, Tag: i.tag_no, Item: i.title, 'Bought from': i.source || '', 'She paid': num(i.purchase_price), Repairs: num(i.repair_cost), Shipping: num(i.shipping_cost), 'Total cost': num(i.all_in_cost), 'Status now': STATUS[i.status] || i.status, 'Receipt in app': (S.receipts[i.id] || []).length ? 'Yes' : 'No' }))), [4, 5, 6, 7], [11, 8, 40, 24, 11, 10, 10, 11, 20, 14]), 'Purchases');
  XLSX.utils.book_append_sheet(wb, fmt(XLSX.utils.json_to_sheet(ex.map(e => ({ Date: e.spent_on, Category: e.category, Amount: num(e.amount), 'Paid to': e.vendor || '', Note: e.note || '' }))), [2], [11, 18, 11, 24, 30]), 'Expenses');
  XLSX.utils.book_append_sheet(wb, fmt(XLSX.utils.json_to_sheet(ck.map(c => ({ 'Date received': c.check_date, 'Check number': c.check_no || '', Amount: num(c.amount), 'Sales it paid': sales.filter(x => x.check_id === c.id).length }))), [2], [13, 13, 11, 13]), 'Nick Brock checks');
  XLSX.utils.book_append_sheet(wb, fmt(XLSX.utils.json_to_sheet(end.sort((a, b) => a.tag_no.localeCompare(b.tag_no, undefined, { numeric: true })).map(i => ({ Tag: i.tag_no, Item: i.title, 'Date bought': i.purchase_date || 'unknown', Location: i.location, 'She paid': num(i.purchase_price), Repairs: num(i.repair_cost), Shipping: num(i.shipping_cost), 'Total cost': num(i.all_in_cost), 'Sticker price': i.list_price == null ? '' : num(i.list_price) }))), [4, 5, 6, 7, 8], [8, 40, 11, 16, 11, 10, 10, 11, 11]), `Inventory ${t.asOf === `${year}-12-31` ? 'Dec 31' : 'today'}`);
  if (t.gone.length) XLSX.utils.book_append_sheet(wb, fmt(XLSX.utils.json_to_sheet(t.gone.map(i => ({ Tag: i.tag_no, Item: i.title, What: STATUS[i.status], 'Date bought': i.purchase_date || '', 'Total cost': num(i.all_in_cost) }))), [4], [8, 40, 18, 11, 11]), 'Not sold, gone');
  XLSX.writeFile(wb, `Booth ${year} tax report.xlsx`);
}

function loadJsPdf() {
  if (window.jspdf) return Promise.resolve(window.jspdf);
  return new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = 'vendor/jspdf.umd.min.js'; sc.onload = () => ok(window.jspdf); sc.onerror = () => no(new Error('Could not load the PDF maker.')); document.head.append(sc); });
}
// The PDF's built-in font has no true minus sign, so use a plain hyphen.
const pdfMoney = v => (v < 0 ? '-$' : '$') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// A plain .zip (pictures are already compressed, so files are stored as is).
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = ~0; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
function makeZip(files) {
  const enc = new TextEncoder(), parts = [], dir = []; let off = 0;
  const d = new Date(), dosT = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), dosD = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  for (const f of files) {
    const name = enc.encode(f.name), data = f.data, crc = crc32(data);
    const h = new DataView(new ArrayBuffer(30));
    [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x0800, 2], [8, 0, 2], [10, dosT, 2], [12, dosD, 2], [14, crc, 4], [18, data.length, 4], [22, data.length, 4], [26, name.length, 2], [28, 0, 2]].forEach(([o, v, n]) => n === 4 ? h.setUint32(o, v, true) : h.setUint16(o, v, true));
    const c = new DataView(new ArrayBuffer(46));
    [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x0800, 2], [10, 0, 2], [12, dosT, 2], [14, dosD, 2], [16, crc, 4], [20, data.length, 4], [24, data.length, 4], [28, name.length, 2], [30, 0, 2], [32, 0, 2], [34, 0, 2], [36, 0, 2], [38, 0, 4], [42, off, 4]].forEach(([o, v, n]) => n === 4 ? c.setUint32(o, v, true) : c.setUint16(o, v, true));
    parts.push(h, name, data); dir.push(c, name); off += 30 + name.length + data.length;
  }
  const size = dir.reduce((a, x) => a + x.byteLength, 0), e = new DataView(new ArrayBuffer(22));
  [[0, 0x06054b50, 4], [8, files.length, 2], [10, files.length, 2], [12, size, 4], [16, off, 4]].forEach(([o, v, n]) => n === 4 ? e.setUint32(o, v, true) : e.setUint16(o, v, true));
  return new Blob([...parts, ...dir, e], { type: 'application/zip' });
}
// For the CPA: the year's purchase receipts and Nick Brock check stubs, named by date and tag.
async function taxPictures(year) {
  const inY = d => !!d && d.slice(0, 4) === String(year), clean = t => String(t || '').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
  const [items, photos, checks] = await Promise.all([fetchAll('items'), must(sb.from('photos').select('item_id,path,created_at').eq('kind', 'receipt')), fetchAll('nb_checks')]);
  const byId = Object.fromEntries(items.map(i => [i.id, i])), want = [], used = new Set();
  const nameOf = (folder, base, path) => { const ext = path.split('.').pop(); let n = `${folder}/${base}.${ext}`, k = 2; while (used.has(n)) n = `${folder}/${base} (${k++}).${ext}`; used.add(n); return n; };
  for (const p of photos) {
    const i = byId[p.item_id]; if (!i || i.status === 'deleted') continue;
    // Her local day, not UTC, so one added on the evening of Dec 31 stays in that year.
    const added = p.created_at ? localDay(new Date(p.created_at)) : '';
    // Repair invoices go by the day they were added; purchase receipts by the purchase date.
    if (isInvoice(p.path)) { if (inY(added)) want.push({ path: p.path, name: nameOf('Repair invoices', clean(`${added} ${i.tag_no} ${i.title}`), p.path) }); continue; }
    if (!(inY(i.purchase_date) || (!i.purchase_date && inY(added)))) continue;
    want.push({ path: p.path, name: nameOf('Purchase receipts', clean(`${i.purchase_date || 'no date'} ${i.tag_no} ${i.title}`), p.path) });
  }
  for (const c of checks) if (c.photo_path && inY(c.check_date)) want.push({ path: c.photo_path, name: nameOf('Nick Brock check stubs', clean(`${c.check_date} check ${c.check_no || ''} ${money(c.amount)}`), c.photo_path) });
  if (!want.length) return toast(`No receipt or check pictures for ${year}.`);
  const { data } = await sb.storage.from('photos').createSignedUrls(want.map(w => w.path), 600);
  const url = Object.fromEntries((data || []).map(d => [d.path, d.signedUrl]));
  const files = [], missed = [];
  for (const w of want) {
    const r = url[w.path] && await fetch(url[w.path]).catch(() => null);
    if (r?.ok) files.push({ name: w.name, data: new Uint8Array(await r.arrayBuffer()) }); else missed.push(w.name);
  }
  if (missed.length) files.push({ name: 'MISSING.txt', data: new TextEncoder().encode('These pictures could not be downloaded:\n' + missed.join('\n')) });
  const blob = makeZip(files), a = document.createElement('a'), u = URL.createObjectURL(blob);
  a.href = u; a.download = `Booth ${year} receipts and check stubs.zip`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 10000);
  toast(`${files.length - (missed.length ? 1 : 0)} pictures saved${missed.length ? `, ${missed.length} could not be downloaded` : ''}.`);
}
async function taxPdf(year) {
  const { jsPDF } = await loadJsPdf();
  const { t } = await taxData(year);
  const doc = new jsPDF({ unit: 'pt', format: 'letter' }), L = 54, R = 558, B = 740;
  let y = 64;
  const line = (k, v, o = {}) => {
    if (y > B) { doc.addPage(); y = 64; }
    doc.setFont('helvetica', o.bold ? 'bold' : 'normal'); doc.setFontSize(o.size || 11);
    doc.text(k, L + (o.indent || 0), y);
    if (v != null) doc.text(v, R, y, { align: 'right' });
    y += o.gap || 17;
  };
  line(`Antiques booth: ${year} tax year summary`, null, { bold: true, size: 17, gap: 20 });
  line(`Prepared ${fmtDate(today())} from the Old Shit app records`, null, { size: 10, gap: 22 });
  for (const [k, v, kind] of taxSummaryRows(t)) {
    if (v === null) { y += 6; if (y > B - 50) { doc.addPage(); y = 64; } line(k, null, { bold: true, size: 12, gap: 16 }); doc.setDrawColor(180); doc.line(L, y - 11, R, y - 11); continue; }
    const strong = /^(Net profit|Net to her|Total cost of items sold|Total expenses|Gross profit)/.test(k);
    line(k, kind === 'n' ? String(v) : pdfMoney(v), { indent: 10, bold: strong });
  }
  y += 10; if (y > B - 70) { doc.addPage(); y = 64; } line('Notes', null, { bold: true, size: 12 });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5);
  for (const n of TAX_NOTES(t)) { for (const w of doc.splitTextToSize('• ' + n, R - L - 10)) { if (y > B) { doc.addPage(); y = 64; } doc.text(w, L + 10, y); y += 13; } }
  line('', null, { gap: 6 }); line('Details for every sale, purchase, expense and check are in the Excel report.', null, { size: 9.5 });
  doc.save(`Booth ${year} tax summary.pdf`);
}

// ---------- global events ----------
document.addEventListener('click', e => {
  const sd = e.target.closest('[data-setdate]'); if (sd) { e.preventDefault(); e.stopPropagation(); return setPurchaseDate(sd.dataset.setdate); }
  const b = e.target.closest('button,[data-i],[data-sell]'); if (!b) return;
  if (b.dataset.i) return go('item', { item: b.dataset.i });
  if (b.dataset.sell) return go('sold', { item: b.dataset.sell });
  if (b.dataset.mic) return dictate(b.dataset.mic);
  if (b.dataset.f) { S.filter = S.filter === b.dataset.f ? '' : b.dataset.f; return showResults(); }
  if (b.id === 'showSold') { S.showSold = !S.showSold; return render(); }
  if (b.id === 'navBack') return goBack();
  if (b.id === 'navHome') return goHome();
  if (b.dataset.go === 'home') return goHome();
  if (LISTS.includes(b.dataset.go)) Object.assign(S, { q: '', filter: '', cat: '' });
  if (b.dataset.go) { if (b.dataset.go === 'add') { S.newPhoto = null; S.newReceipt = null; S.priceMode = 'default'; } go(b.dataset.go); }
});
let qTimer;
document.addEventListener('input', e => { if (e.target.id === 'q') { S.q = e.target.value; clearTimeout(qTimer); qTimer = setTimeout(showResults, 120); } });

// ---------- start ----------
// Supabase holds a lock while this callback runs, so any Supabase call made
// inside it waits forever (stuck on "Loading…"). Do the work just after.
S.recovering = RECOVERING;
sb.auth.onAuthStateChange((ev, session) => { if (ev === 'PASSWORD_RECOVERY') S.recovering = true; setTimeout(() => onSession(session), 0); });
async function onSession(session) {
  const was = !!S.session; S.session = session;
  if (!session) { S.items = []; return go('login'); }
  if (S.recovering) return go('reset');
  if (was) return;
  try { await loadAll(); } catch (e) { $main.innerHTML = `<h1>Old Shit</h1><p class="err">Could not load: ${esc(e.message)}</p><p class="rs">If this is a new login, it may not have been added as a member yet.</p><button class="btn alt" id="signOut2">Sign out</button>`; document.getElementById('signOut2').onclick = () => sb.auth.signOut({ scope: 'local' }); return; }
  if (!S.role) { $main.innerHTML = `<h1>Not set up yet</h1><p class="rs">This login works but has not been added to the app. Ask Steve.</p><button class="btn alt" id="signOut2">Sign out</button>`; document.getElementById('signOut2').onclick = () => sb.auth.signOut({ scope: 'local' }); return; }
  go('home');
}

// Another device may have added or changed items. When the app comes back to the front, reload the list
// (only on screens without a half-filled form, so nothing she is typing gets lost).
const SAFE_TO_RELOAD = ['home', 'find', 'search', 'sell', 'item', 'records'];
// A home-screen app on iPhone stays open in the background for days, so it
// keeps running old code after an update. When it comes back to the front on
// a safe screen, check the published version and reload the page if it changed.
const appVersion = () => fetch('sw.js', { cache: 'no-store' }).then(r => r.text()).then(t => (t.match(/old-shit-v\d+/) || [''])[0]).catch(() => '');
let loadedVersion = '';
appVersion().then(v => { loadedVersion = v; });
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState !== 'visible' || !SAFE_TO_RELOAD.includes(S.view)) return;
  const v = await appVersion();
  if (v && loadedVersion && v !== loadedVersion) { location.reload(); return; }
  if (!S.session || !S.role) return;
  if (Date.now() - (S.loadedAt || 0) < 30e3) return;
  try { await loadAll(); render(); } catch (e) { console.error(e); }
});
