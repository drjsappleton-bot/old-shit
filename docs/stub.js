// Reads the text of a Nick Brock check stub, as copied with Apple Live Text.
// No AI and no network: pattern matching plus arithmetic.
//
// Real Live Text output is messy. It can hold the stub more than once, the
// check face and invoice noise, lines in column order (all descriptions,
// then all amounts) or mixed, two stub lines run together, and dropped
// decimal points ("72000" for 720.00). So the reader:
//   1. splits the text into stub lines (tag lines, commission lines) and
//      amounts;
//   2. takes every unbroken run of stub lines as a candidate copy of the stub;
//   3. slides that copy along the amounts and keeps the fit where the most
//      "Less Sales Commissions @ 5%" lines equal exactly 5% of the sales above
//      them. The arithmetic is the check, so a wrong pairing can't pass.

const AMT = /\(?-?\s?\$?\s?\d{1,3}(?:,\d{3})+\.\d{2}\)?|\(?-?\s?\$?\s?\d+\.\d{2}\)?/g;
const TAG = /\bKC\s*[-–]\s*([A-Z]{1,4}\s?\d{1,4}[A-Z]?)\s*[-–]\s*\d{2,4}\b/i;
const COMM = /less\s+sales\s+comm\w*(?:[^\d]*(\d+(?:\.\d+)?)\s*%)?/i;
const toNum = s => { const neg = /^\(|-/.test(s.trim()); const n = parseFloat(s.replace(/[^\d.]/g, '')); return neg ? -n : n; };
const r2 = n => Math.round(n * 100) / 100;
const near = (a, b) => Math.abs(a - b) < 0.015;

function tokenize(text) {
  const out = [];
  for (let raw of String(text || '').replace(/\r/g, '').split('\n')) {
    raw = raw.trim();
    if (!raw) continue;
    // Split lines where Live Text ran two stub lines together.
    const parts = raw.split(/(?=\s-?KC\s*[-–]\s*[A-Z]{1,4}\s?\d)|(?=\sLess\s+Sales\s+Comm)/i).map(p => p.trim()).filter(Boolean);
    for (const part of parts) {
      const l = part.replace(/^[\s\-–·*#•.]+(?=KC|Less)/i, '');
      const t = l.match(TAG), c = l.match(COMM);
      const amts = (l.match(AMT) || []).map(toNum);
      if (t || c || /^KC\s+[A-Z]/i.test(l)) {
        const e = c ? { kind: 'comm', pct: c[1] ? +c[1] : null, text: 'Less Sales Commissions' } :
          { kind: 'sale', tag: t ? t[1].replace(/\s/g, '').toUpperCase() : null, text: l.replace(TAG, '').replace(AMT, '').replace(/^KC\b\s*/i, '').replace(/[.\s_-]+$/, '').trim() };
        if (amts.length) e.inline = amts[amts.length - 1];
        out.push({ type: 'entry', e });
      } else if (amts.length && l.replace(AMT, '').replace(/[\s$.,:*#·=-]/g, '').length <= 2) {
        out.push(...amts.map(v => ({ type: 'amt', v })));
      } else if (amts.length && /\btotal\b/i.test(l)) {
        out.push(...amts.map(v => ({ type: 'amt', v })));
      } else if (/^-?\d{3,6}$/.test(l)) {
        // A stub amount whose decimal point was dropped: 72000 -> 720.00.
        out.push({ type: 'amt', v: toNum(l) / 100, guessed: true });
      } else {
        out.push({ type: 'other' });
      }
    }
  }
  return out;
}

// How many commission lines equal their percentage of the sales above them.
function score(entries, amounts) {
  let base = 0, hits = 0, n = 0;
  entries.forEach((e, k) => {
    const a = amounts[k];
    if (e.kind === 'sale') { base += a; return; }
    n++;
    if (a < 0 && near(-a, r2(base * (e.pct ?? 5) / 100))) hits++;
    base = 0;
  });
  return { hits, n };
}

export function parseStub(text) {
  const out = { checkNo: null, date: null, total: null, sum: 0, totalOk: false, lines: [], warnings: [] };
  const all = String(text || '');

  // Date: the full date that shows up most often.
  const dates = {};
  for (const m of all.matchAll(/\b(\d{1,2})\/(\d{1,2})\/(20\d{2})/g)) { const k = `${m[3]}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`; dates[k] = (dates[k] || 0) + 1; }
  out.date = Object.entries(dates).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  // Check number: after "check no" if printed, else the 4 to 7 digit number
  // that sits on a line of its own most often (it is printed several times).
  const cm = all.match(/check\s*(?:no\.?|number|#)\s*:?\s*(\d{4,7})\b/i);
  if (cm) out.checkNo = cm[1];
  else {
    const nums = {};
    for (const m of all.matchAll(/^\s*0?(\d{4,7})\W?\s*$/gm)) nums[m[1]] = (nums[m[1]] || 0) + 1;
    const top = Object.entries(nums).sort((a, b) => b[1] - a[1])[0];
    if (top && top[1] >= 2) out.checkNo = top[0];
  }

  const toks = tokenize(all);
  const values = toks.filter(t => t.type === 'amt').map(t => t.v);

  // Candidate copies of the stub: unbroken runs of stub lines, plus every
  // stub line in the order first seen, without repeats.
  const blocks = [];
  let run = [];
  for (const t of toks) { if (t.type === 'entry') run.push(t.e); else if (run.length) { blocks.push(run); run = []; } }
  if (run.length) blocks.push(run);
  const seen = new Set(), firsts = [];
  for (const t of toks) if (t.type === 'entry') { const e = t.e, key = e.kind === 'sale' ? (e.tag || e.text) : null; if (key && seen.has(key)) continue; if (key) seen.add(key); firsts.push(e); }
  blocks.push(firsts);

  let best = null;
  const consider = (entries, amounts) => {
    const s = score(entries, amounts);
    const rank = s.hits * 1000 + (s.n && s.hits === s.n ? 500 : 0) + entries.length;
    if (!best || rank > best.rank) best = { entries, amounts, rank, ...s };
  };
  for (const b of blocks) {
    if (!b.some(e => e.kind === 'sale')) continue;
    if (b.every(e => e.inline != null)) consider(b, b.map(e => e.inline));                       // row order
    for (let off = 0; off + b.length <= values.length; off++) consider(b, values.slice(off, off + b.length)); // column order
  }
  // Amounts first: Live Text sometimes scrambles the order of the tag lines
  // but keeps the amount column in order. Find the longest run of amounts
  // whose commission lines all check out, then give each tag the amount
  // printed right under it, and the rest in the order the tags were read.
  if (!best || best.hits < best.n || !best.n) {
    const fit = amountRun(values);
    const sales = firsts.filter(e => e.kind === 'sale');
    if (fit && fit.sales.length === sales.length) {
      const free = fit.sales.map((v, k) => ({ v, k, used: false }));
      const got = new Map();
      toks.forEach((t, k) => {
        if (t.type !== 'entry' || t.e.kind !== 'sale' || got.has(t.e) || !sales.includes(t.e)) return;
        const nx = toks[k + 1];
        const v = t.e.inline ?? (nx?.type === 'amt' ? nx.v : null);
        const slot = v == null ? null : free.find(f => !f.used && near(f.v, v));
        if (slot) { slot.used = true; got.set(t.e, slot); }
      });
      const rest = free.filter(f => !f.used);
      sales.forEach(e => { if (!got.has(e)) { const f = rest.shift(); f.used = true; got.set(e, f); } });
      // Rebuild in stub order: each sale in its amount slot, commissions after their group.
      const order = [...got.entries()].sort((a, b) => a[1].k - b[1].k);
      const entries = [], amounts = [];
      let gi = 0;
      for (const [e, f] of order) {
        while (gi < fit.comms.length && f.k >= fit.comms[gi].after) { entries.push({ kind: 'comm', pct: 5, text: 'Less Sales Commissions' }); amounts.push(fit.comms[gi].v); gi++; }
        entries.push(e); amounts.push(f.v);
      }
      for (; gi < fit.comms.length; gi++) { entries.push({ kind: 'comm', pct: 5, text: 'Less Sales Commissions' }); amounts.push(fit.comms[gi].v); }
      const s = score(entries, amounts);
      const rank = s.hits * 1000 + (s.n && s.hits === s.n ? 500 : 0) + entries.length - 1;
      if (!best || rank > best.rank) { best = { entries, amounts, rank, ...s }; out.warnings.push('Live Text mixed up the order of some lines. Check that each tag has the right price.'); }
    }
  }
  if (!best) { out.warnings.push('I couldn’t find any KC lines with amounts.'); return out; }

  let group = [], gi = 0;
  best.entries.forEach((src, k) => {
    const e = { ...src, amount: best.amounts[k] };
    delete e.inline;
    if (e.kind === 'sale') { e.group = gi; group.push(e); out.lines.push(e); return; }
    if (e.amount > 0) e.amount = -e.amount;
    const base = r2(group.reduce((a, s) => a + s.amount, 0));
    e.pct = e.pct ?? 5; e.base = base; e.expected = -r2(base * e.pct / 100); e.ok = near(e.expected, e.amount);
    group.forEach(s => s.pct = e.pct);
    out.lines.push(e); group = []; gi++;
  });
  if (group.length) { out.warnings.push(`${group.length} sale line${group.length > 1 ? 's come' : ' comes'} after the last commission line. I used 5% for ${group.length > 1 ? 'them' : 'it'}.`); group.forEach(s => s.pct = 5); }

  const tags = out.lines.filter(l => l.tag).map(l => l.tag);
  const dup = [...new Set(tags.filter((t, k) => tags.indexOf(t) !== k))];
  if (dup.length) out.warnings.push(`Tag ${dup.join(', ')} shows up twice. Check those lines.`);

  // Total: the lines must add up to an amount printed on the stub.
  out.sum = r2(out.lines.reduce((a, e) => a + e.amount, 0));
  const printed = values.concat(toks.filter(t => t.type === 'entry' && t.e.inline != null).map(t => t.e.inline));
  out.totalOk = printed.some(v => near(v, out.sum));
  out.total = out.totalOk ? out.sum : (printed.length ? Math.max(...printed) : null);
  if (!out.totalOk) out.warnings.push(`The lines add up to ${out.sum.toFixed(2)}, but I couldn’t find that total printed on the stub.`);
  for (const e of out.lines) if (e.kind === 'comm' && !e.ok) out.warnings.push(`A commission line reads ${e.amount.toFixed(2)}, but ${e.pct}% of ${e.base.toFixed(2)} is ${(-e.expected).toFixed(2)}.`);
  return out;
}

// The longest run of amounts shaped like a stub: sales, then a negative line
// that is exactly 5% of them, repeated.
function amountRun(values) {
  let best = null;
  for (let i = 0; i < values.length; i++) {
    let base = 0, sales = [], comms = [], okEnd = null;
    for (let j = i; j < values.length; j++) {
      const v = values[j];
      if (v > 0) { base += v; sales.push(v); continue; }
      if (sales.length && near(-v, r2(base * 0.05))) { comms.push({ v, after: sales.length }); base = 0; okEnd = { sales: sales.slice(), comms: comms.slice() }; continue; }
      break;
    }
    if (okEnd && (!best || okEnd.sales.length > best.sales.length)) best = okEnd;
  }
  return best;
}
