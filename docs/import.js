// One-time (and re-runnable) import of Karen's workbook. Runs in the browser:
// the file goes straight from this device to the database, never to GitHub.
const XLSX_URL = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/xlsx.mjs';
const HOARD = 'Karen’s Hoard';
const REPAIRERS = { FEGEN: 'Fegen', FEGANS: 'Fegen', FEGAN: 'Fegen', FEGN: 'Fegen', ALBERT: 'Albert', TONY: 'Tony', MICHAEL: 'Michael', 'DEBRIS RAY': 'Debris Ray' };
const KNOWN = new Set([HOARD, 'Nick Brock', 'Storage', 'eBay', ...Object.values(REPAIRERS)]);

const ON_HAND = ['in_stock', 'on_hold', 'sold_awaiting_payment'];

const isDate = v => v instanceof Date && !isNaN(v);
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function parseDate(v) {
  if (isDate(v)) return v.getFullYear() >= 2000 && v.getFullYear() <= 2030 ? iso(v) : null;
  const m = String(v ?? '').trim().replace(/\/+/g, '/').match(/^(\d{1,2})\/(\d{1,3})\/(\d{2}|\d{4})$/);
  if (!m) return null;
  let [, mo, d, y] = m; y = +y < 100 ? 2000 + +y : +y;
  const dt = new Date(y, +mo - 1, +d);
  return dt.getMonth() === +mo - 1 && dt.getDate() === +d && y >= 2000 && y <= 2030 ? iso(dt) : null;
}
function money(v, issues, label) {
  if (v == null || v === '') return 0;
  if (typeof v === 'number') return Math.round(v * 100) / 100;
  const s = String(v).trim(), m = s.replace(/[$,]/g, '').match(/^-?\d+(\.\d+)?/);
  issues.push(`${label} "${s}" is not a plain number${m ? `; used ${m[0]}` : '; used 0'}`);
  return m ? +m[0] : 0;
}
const tagOf = v => { const t = String(v ?? '').trim(); return /^[A-Za-z]{1,5}\d+[A-Za-z]?$/.test(t.replace(/\s+/g, '')) ? t.replace(/\s+/g, '').toUpperCase() : null; };
const fillOf = (ws, r, c, X) => { const cell = ws[X.utils.encode_cell({ r, c })]; const rgb = cell?.s?.fgColor?.rgb || cell?.s?.bgColor?.rgb; return rgb ? String(rgb).slice(-6).toUpperCase() : null; };
function title(desc) { const s = String(desc || '').trim(); const first = s.split(',').slice(0, 2).join(',').trim(); return (first.length > 60 ? first.slice(0, 60) + '…' : first) || '(no description)'; }
function place(loc) {
  const raw = String(loc ?? '').trim(), u = raw.toUpperCase();
  if (!raw) return { location: HOARD };
  for (const k in REPAIRERS) if (u.includes(k)) return { location: REPAIRERS[k], repairer: REPAIRERS[k] };
  if (/^NB/.test(u)) return { location: 'Nick Brock' };
  if (u === 'K' || /^K\b/.test(u)) return { location: HOARD };
  if (u.includes('STORAGE')) return { location: 'Storage' };
  if (u.includes('EBAY')) return { location: 'eBay' };
  return { location: raw };
}

export async function readWorkbook(file, { prefixOf, items }) {
  const X = await import(XLSX_URL);
  const wb = X.read(await file.arrayBuffer(), { cellDates: true, cellStyles: true });
  const pick = re => wb.SheetNames.filter(n => re.test(n));
  // If she has started a newer tab, use it: "12.20.26 ACTIVE 2026" beats "10.12.26 ACTIVE 2026".
  const tabDate = n => { const [, m, d, y] = n.match(/(\d+)\.(\d+)\.(\d+)/); return (y % 100) * 10000 + m * 100 + +d; };
  const tabYear = n => +n.match(/20\d\d/)[0];
  const actives = pick(/^\s*\d+\.\d+\.\d+\s+ACTIVE\s+20\d\d\s*$/i).sort((a, b) => tabDate(b) - tabDate(a));
  const activeName = actives[0] || pick(/ACTIVE\s+20\d\d/i)[0];
  const soldName = pick(/^\s*SOLD\s+20\d\d\s*$/i).sort((a, b) => tabYear(b) - tabYear(a))[0];
  const plan = { activeName, soldName, items: [], sales: [], exceptions: [], skipped: 0 };
  if (!activeName || !soldName) { plan.exceptions.push({ tag: '-', issue: `Could not find the tabs. Found: ${wb.SheetNames.slice(0, 12).join(', ')}` }); return plan; }
  const seen = new Map();
  const existing = new Map(items.map(i => [i.tag_no.toUpperCase(), i]));

  function rowToItem(r, rowNo, sheet, ws, sold) {
    // Text cells that carry a date format come back as "Invalid Date" when
    // read with cellDates. Take every text cell's own text instead.
    r = r.slice();
    for (let c = 0; c < 20; c++) { const cell = ws[X.utils.encode_cell({ r: rowNo, c })]; if (cell?.t === 's') r[c] = cell.v; }
    const tag = tagOf(r[1]); if (!tag || !r[4]) return null;
    const issues = [];
    const dateCell = isDate(r[2]) || (r[2] && /\d+\/\d+/.test(String(r[2]))) ? r[2] : r[3];
    const purchase_date = parseDate(dateCell);
    if (dateCell && !purchase_date) issues.push(`purchase date "${isDate(dateCell) ? iso(dateCell) : dateCell}" not usable`);
    const memo = !isDate(r[3]) && r[3] != null ? String(r[3]).trim() : '';
    const loc = place(r[0]); const u = String(r[0] ?? '').toUpperCase();
    const fill = fillOf(ws, rowNo, 3, X);
    const item = {
      tag_no: tag, prefix: prefixOf(tag), title: title(r[4]), description: String(r[4]).trim(),
      source: r[16] ? String(r[16]).trim().slice(0, 500) : null, purchase_date,
      purchase_price: money(r[6], issues, 'K Goods'), repair_cost: money(r[7], issues, 'Repair'), shipping_cost: money(r[8], issues, 'Shipping'),
      list_price: r[9] == null || r[9] === '' ? null : money(r[9], issues, 'List'), price_mode: 'imported',
      location: loc.location, status: 'in_stock',
      needs_tag: /TAG/.test(u) || fill === '8EFA00' || /^tag$/i.test(memo),
      out_for_repair: !!loc.repairer || (fill === 'FF0000' && !/BROKEN/.test(u)),
      imported_from: `${sheet} row ${rowNo + 1}`,
      import_raw: { loc: r[0] ?? null, memo: memo || null, fill, sold_date_cell: r[5] instanceof Date ? iso(r[5]) : r[5] ?? null, her_comm: r[11] ?? null, her_cc: r[12] ?? null, her_net: r[13] ?? null, check: r[15] ?? null }
    };
    item.notes = null; // the raw LOC, column D and sold-date cells are kept in import_raw
    if (/BROKEN/.test(u)) item.status = 'broken_lost';
    if (!KNOWN.has(item.location)) issues.push(`location "${item.location}" kept as typed; check it`);
    if (fill === 'FF0000' && !loc.repairer && !/BROKEN/.test(u)) issues.push(`red in column D (out for repair) but location is ${item.location}`);
    if (/SOLD/.test(u) || /WAIT/i.test(memo)) item.status = 'sold_awaiting_payment';
    let sale = null;
    const price = r[10] == null || r[10] === '' ? 0 : money(r[10], issues, 'Sold for');
    if (sold || item.status === 'sold_awaiting_payment') {
      if (price > 0) {
        const comm = money(r[11], issues, 'Comm'), cc = money(r[12], issues, 'CC charge');
        const pct = comm > 0 ? Math.round(comm / price * 10000) / 100 : 5;
        const sale_date = parseDate(r[5]);
        if (!sale_date) issues.push(`sold date "${r[5] instanceof Date ? iso(r[5]) : r[5] ?? 'blank'}" not usable; used 2026-01-01`);
        if (pct !== 5) issues.push(`commission is ${pct}% of the sale, not 5%`);
        const paidNow = !/WAIT/i.test(memo) && !/SOLD TO/.test(u);
        sale = { tag, sale_date: sale_date || '2026-01-01', sale_price: price, nb_fee_pct: Math.min(pct, 100), card_fee: cc, extra_comm: 0, paid: sold && paidNow, buyer: (u.match(/SOLD TO\s+([A-Z]+)/) || [])[1] || null, imported_from: item.imported_from, import_raw: item.import_raw };
        const net = price - Math.round(price * sale.nb_fee_pct) / 100 - cc, her = typeof r[13] === 'number' ? r[13] : null;
        if (her != null && Math.abs(her - net) > 0.05) issues.push(`her Net ${her} differs from calculated ${net.toFixed(2)}`);
        if (r[13] != null && typeof r[13] !== 'number') issues.push(`her Net "${r[13]}" is not a number`);
        item.status = sale.paid ? 'sold_paid' : 'sold_awaiting_payment';
      } else if (sold) { item.status = /BROKEN/.test(u) ? 'broken_lost' : 'on_hold'; issues.push('on the SOLD tab with no sale price; status needs checking'); }
      else issues.push('marked sold or waiting on payment, but no sale price');
    }
    return { item, sale, issues };
  }

  for (const [name, sold] of [[soldName, true], [activeName, false]]) {
    const ws = wb.Sheets[name];
    const rows = X.utils.sheet_to_json(ws, { header: 1, raw: true, defval: null });
    rows.forEach((r, k) => {
      const res = rowToItem(r, k, name, ws, sold);
      if (!res) {
        // A row with a description and money on it but no usable tag number is a real item she would miss.
        if (k > 1 && /[a-z]{3}/i.test(r[4]) && (typeof r[6] === 'number' || typeof r[9] === 'number')) { plan.exceptions.unshift({ tag: String(r[1] ?? '').trim() || '-', issue: `${name} row ${k + 1} not imported, no usable tag number: ${title(r[4])}` }); plan.skipped++; }
        return;
      }
      const { item, sale, issues } = res;
      const prev = seen.get(item.tag_no);
      if (prev) { plan.exceptions.push({ tag: item.tag_no, issue: `also on ${item.imported_from}; kept ${prev}, skipped this row` }); plan.skipped++; return; }
      seen.set(item.tag_no, item.imported_from);
      const ex = existing.get(item.tag_no);
      if (ex && !ex.imported_from) { plan.exceptions.push({ tag: item.tag_no, issue: 'already added in the app by hand; workbook row skipped' }); plan.skipped++; return; }
      if (!item.prefix) issues.push(`prefix of ${item.tag_no} is not in the category list`);
      issues.forEach(i => plan.exceptions.push({ tag: item.tag_no, issue: i }));
      plan.items.push(item); if (sale) plan.sales.push(sale);
    });
  }
  // Still on hand in the app, but no longer anywhere in her workbook. The import leaves these alone.
  for (const i of items) if (i.imported_from && ON_HAND.includes(i.status) && !seen.has(i.tag_no.toUpperCase()))
    plan.exceptions.unshift({ tag: i.tag_no, issue: 'in the app from her earlier workbook, but not in this one; left as it is, check it' });
  return plan;
}

export function previewHtml(plan, esc, money, done = false) {
  const onHand = plan.items.filter(i => ON_HAND.includes(i.status));
  const s2026 = plan.sales.filter(s => s.sale_date.startsWith('2026'));
  return `<div class="sum"><dl class="kv">
    <dt>Tabs read</dt><dd>${esc(plan.activeName || '?')}, ${esc(plan.soldName || '?')}</dd>
    <dt>Items</dt><dd>${plan.items.length}</dd><dt>On hand</dt><dd>${onHand.length}</dd>
    <dt>On-hand all-in cost</dt><dd>${money(onHand.reduce((a, i) => a + i.purchase_price + i.repair_cost + i.shipping_cost, 0))}</dd>
    <dt>On-hand sticker prices</dt><dd>${money(onHand.reduce((a, i) => a + (i.list_price || 0), 0))}</dd>
    <dt>2026 sales</dt><dd>${s2026.length}, ${money(s2026.reduce((a, s) => a + s.sale_price, 0))} gross</dd>
    <dt>Rows skipped</dt><dd>${plan.skipped}</dd></dl></div>
    <h2>Exceptions (${plan.exceptions.length})${done ? '' : ', for review after import'}</h2>
    <div class="scroll"><table class="x"><tr><th>Tag</th><th>Issue</th></tr>${plan.exceptions.map(e => `<tr><td>${esc(e.tag)}</td><td>${esc(e.issue)}</td></tr>`).join('')}</table></div>`;
}

// What her workbook says about place, flags and sticker price, for an item already in the app.
// Place and flags count only if she changed that row's cells since the last import.
function workbookWins(item, cur) {
  const was = cur.import_raw || {}, now = item.import_raw, same = k => String(was[k] ?? '') === String(now[k] ?? '');
  const out = {};
  if (Number(item.list_price ?? -1) !== Number(cur.list_price ?? -1)) Object.assign(out, { list_price: item.list_price, price_mode: 'imported' });
  if (!same('loc')) out.location = item.location;
  if (!same('loc') || !same('memo') || !same('fill')) Object.assign(out, { needs_tag: item.needs_tag, out_for_repair: item.out_for_repair });
  return out;
}

// workbookFirst (the go-live import): her workbook also decides place, flags, sticker price and
// the details of sales imported before. Without it, those stay as they are in the app.
export async function runImport(plan, sb, must, current, workbookFirst = false) {
  const byTag = new Map(current.map(i => [i.tag_no.toUpperCase(), i]));
  const fresh = plan.items.filter(i => !byTag.has(i.tag_no)), again = plan.items.filter(i => byTag.has(i.tag_no));
  let inserted = 0, updated = 0, sales = 0, salesUpdated = 0;
  for (let k = 0; k < fresh.length; k += 200) { const rows = await must(sb.from('items').insert(fresh.slice(k, k + 200)).select('id,tag_no')); rows.forEach(r => byTag.set(r.tag_no.toUpperCase(), r)); inserted += rows.length; }
  // A few at a time, so hundreds of items take seconds rather than minutes.
  for (let k = 0; k < again.length; k += 8) await Promise.all(again.slice(k, k + 8).map(async i => {
    const cur = byTag.get(i.tag_no);
    // Keep what she has changed in the app (location, flags, list price) and refresh the workbook facts.
    const { location, needs_tag, out_for_repair, list_price, price_mode, ...facts } = i;
    await must(sb.from('items').update(workbookFirst ? { ...facts, ...workbookWins(i, cur) } : facts).eq('id', cur.id)); updated++;
  }));
  const ids = plan.sales.map(s => byTag.get(s.tag)?.id).filter(Boolean);
  const have = new Map();
  for (let k = 0; k < ids.length; k += 200) (await must(sb.from('sales').select('id,item_id,imported_from,check_id').in('item_id', ids.slice(k, k + 200)))).forEach(r => have.set(r.item_id, r));
  const all = plan.sales.map(({ tag, ...s }) => ({ ...s, item_id: byTag.get(tag)?.id })).filter(s => s.item_id);
  const rows = all.filter(s => !have.has(s.item_id));
  for (let k = 0; k < rows.length; k += 200) { await must(sb.from('sales').insert(rows.slice(k, k + 200))); sales += Math.min(200, rows.length - k); }
  // A sale that was waiting on payment last time may be paid now. Sales entered in the app, or closed out against a check, are left alone.
  if (workbookFirst) for (const s of all) {
    const old = have.get(s.item_id); if (!old || !old.imported_from || old.check_id) continue;
    await must(sb.from('sales').update(s).eq('id', old.id)); salesUpdated++;
  }
  return { inserted, updated, sales, salesUpdated };
}
