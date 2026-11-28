// Reads the text of a Nick Brock check stub, as copied with Apple Live Text.
// No AI and no network: plain pattern matching on the printed lines.
//
// Stub layout (paper):  KC-<TAG>-<code>  description ......  amount
//                       Less Sales Commissions @ 5%  ......  -779.80
//                       ...                                  33,417.20
// Live Text may copy row by row (description and amount on one line) or
// column by column (all descriptions, then all amounts). Both are handled.

const AMT = /\(?-?\s?\$?\s?\d{1,3}(?:,\d{3})*\.\d{2}\)?|\(?-?\s?\$?\s?\d+\.\d{2}\)?/g;
const TAG = /\bKC\s*[-–]\s*([A-Z]{1,4}\s?\d{1,4}[A-Z]?)\s*[-–]\s*\d{2,4}\b/i;
const COMM = /less\s+sales\s+comm\w*(?:[^\d]*(\d+(?:\.\d+)?)\s*%)?/i;
const toNum = s => { const neg = /^\(|-/.test(s.trim()); const n = parseFloat(s.replace(/[^\d.]/g, '')); return neg ? -n : n; };
const r2 = n => Math.round(n * 100) / 100;

export function parseStub(text) {
  const raw = String(text || '').replace(/\r/g, '').split('\n').map(l => l.trim()).filter(Boolean);
  const out = { checkNo: null, date: null, total: null, lines: [], warnings: [] };

  // Check date: first mm/dd/yyyy (or mm/dd/yy) on the stub.
  const dm = raw.join(' ').match(/\b(\d{1,2})\/(\d{1,2})\/(\d{2,4})\b/);
  if (dm) { const y = dm[3].length === 2 ? '20' + dm[3] : dm[3]; out.date = `${y}-${dm[1].padStart(2, '0')}-${dm[2].padStart(2, '0')}`; }
  // Check number: a 4 to 7 digit number after "check", "no" or "#".
  const cm = raw.join(' ').match(/(?:check\s*(?:no\.?|number|#)?|\bno\.?|#)\s*:?\s*(\d{4,7})\b/i);
  if (cm) out.checkNo = cm[1];

  // Entries are tag lines, untagged "KC ..." lines and commission lines, in order.
  const entries = [];
  const loose = [];   // amounts that sat on a line of their own (column mode)
  const totals = [];  // amounts on a line that says Total
  for (const l of raw) {
    if (/\d{1,2}\/\d{1,2}\/\d{2,4}/.test(l) && !TAG.test(l)) continue;     // date lines
    const amts = (l.match(AMT) || []).map(toNum);
    const t = l.match(TAG), c = l.match(COMM);
    if (t || c || /^KC\b/i.test(l)) {
      const e = c ? { kind: 'comm', pct: c[1] ? +c[1] : null, text: l } :
        { kind: 'sale', tag: t ? t[1].replace(/\s/g, '').toUpperCase() : null, text: l.replace(TAG, '').replace(AMT, '').replace(/^KC\b\s*/i, '').replace(/[.\s_]+$/, '').trim() };
      if (amts.length) e.amount = amts[amts.length - 1];
      entries.push(e);
    } else if (amts.length && /\btotal\b/i.test(l)) totals.push(...amts);
    else if (amts.length && l.replace(AMT, '').replace(/[\s$.,:*-]/g, '').length <= 2) loose.push(...amts);
  }

  // Column mode: pair entries that have no amount with the loose amounts, in order.
  const missing = entries.filter(e => e.amount == null);
  if (missing.length) {
    if (loose.length >= missing.length) {
      // Extra loose amounts (the check face, a total) may sit before or after
      // the column. Try each offset and keep the one where the most
      // commission lines come out at exactly their percentage.
      let best = 0, bestScore = -1;
      for (let off = 0; off <= loose.length - missing.length; off++) {
        missing.forEach((e, k) => e.amount = loose[off + k]);
        const score = scoreGroups(entries);
        if (score > bestScore) { best = off; bestScore = score; }
      }
      missing.forEach((e, k) => e.amount = loose[best + k]);
      loose.splice(best, missing.length);
    } else out.warnings.push(`${missing.length} line${missing.length > 1 ? 's have' : ' has'} no amount I could pair. Check them below.`);
  }
  for (const e of entries) if (e.kind === 'comm' && e.amount > 0) e.amount = -e.amount;

  // Total: the largest amount left over, else the largest anywhere.
  const all = entries.map(e => e.amount).filter(n => n != null).concat(loose);
  const left = totals.concat(loose);
  out.total = left.length ? Math.max(...left) : (all.length ? Math.max(...all) : null);

  // Groups: each commission line covers the sales since the last one.
  let group = [], gi = 0;
  for (const e of entries) {
    if (e.kind === 'sale') { e.group = gi; group.push(e); out.lines.push(e); continue; }
    const base = r2(group.reduce((a, s) => a + (s.amount || 0), 0));
    const pct = e.pct ?? (base ? r2(-e.amount / base * 100) : 5);
    e.base = base; e.pct = pct; e.expected = -r2(base * pct / 100);
    e.ok = e.amount != null && Math.abs(e.expected - e.amount) < 0.015;
    group.forEach(s => s.pct = pct);
    out.lines.push(e); group = []; gi++;
  }
  if (group.length) out.warnings.push(`${group.length} sale line${group.length > 1 ? 's come' : ' comes'} after the last commission line. I used 5% for ${group.length > 1 ? 'them' : 'it'}.`);
  group.forEach(s => s.pct = 5);

  const sum = r2(out.lines.reduce((a, e) => a + (e.amount || 0), 0));
  out.sum = sum;
  out.totalOk = out.total != null && Math.abs(sum - out.total) < 0.015;
  if (out.total != null && !out.totalOk) out.warnings.push(`The lines add up to ${sum.toFixed(2)}, but the stub total reads ${out.total.toFixed(2)}.`);
  for (const e of out.lines) if (e.kind === 'comm' && !e.ok) out.warnings.push(`A commission line reads ${e.amount?.toFixed(2)}, but ${e.pct}% of ${e.base.toFixed(2)} is ${(-e.expected).toFixed(2)}.`);
  return out;
}

// How many commission lines equal their percentage of the sales above them.
function scoreGroups(entries) {
  let base = 0, score = 0;
  for (const e of entries) {
    if (e.kind === 'sale') { base += Math.abs(e.amount || 0); continue; }
    const pct = e.pct ?? 5;
    if (Math.abs(Math.abs(e.amount || 0) - r2(base * pct / 100)) < 0.015) score++;
    base = 0;
  }
  return score;
}
