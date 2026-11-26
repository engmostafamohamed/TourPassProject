// invoice-kit.js — every money document in TourPass, read from the shared data.
//
//   invoice   a booking's invoice (one per booking): INV-<ref without TP->
//   receipt   a payment or a wallet top-up that went through: RCT-<tx number>
//   credit    a refund: CN-<tx number>
//   statement an agent's commission payout (TourPass → agent): its INV-2026-… number once paid
//   manual    an invoice written in the Admin, to a traveller, an agent or a company: TPI-<year>-<seq>
//
// Nothing here writes: the documents are views over bookings, transactions, payouts and
// db.invoices, so totals always match the records they come from. Amounts are kept in
// the document's currency (bookings, receipts and statements are in USD) and in USD.

const DAY = 86400000;
export const KINDS = ['invoice', 'receipt', 'credit', 'statement', 'manual'];
export const OPEN = ['unpaid', 'partial', 'overdue', 'sent'];

const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const iso = (t) => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const at = (isoDay) => { const t = Date.parse(String(isoDay || '') + 'T12:00:00'); return isNaN(t) ? 0 : t; };

export function rateOf(cur, settings) {
  const c = String(cur || 'USD').toUpperCase();
  if (c === 'EGP') return Number(settings && settings.usdEgp) || 48.6;
  if (c === 'EUR') return Number(settings && settings.usdEur) || 0.92;
  return 1;
}
export function toUsd(amount, cur, settings) { return r2((Number(amount) || 0) / rateOf(cur, settings)); }

// A manual invoice's figures: lines × quantity, minus a discount, plus tax.
export function manualTotals(inv) {
  const sub = r2((inv.lines || []).reduce((a, l) => a + (Number(l.qty) || 0) * (Number(l.unit) || 0), 0));
  const disc = r2(Math.min(sub, Number(inv.discount) || 0));
  const tax = r2((sub - disc) * (Number(inv.taxPct) || 0) / 100);
  const total = r2(sub - disc + tax);
  const paid = r2((inv.payments || []).reduce((a, p) => a + (Number(p.amount) || 0), 0));
  return { sub: sub, disc: disc, tax: tax, total: total, paid: paid, balance: r2(Math.max(0, total - paid)) };
}
export function nextManualNo(db, year) {
  const y = year || new Date().getFullYear();
  const used = (db.invoices || []).map((x) => { const m = /^TPI-(\d{4})-(\d+)$/.exec(x.no || ''); return m && +m[1] === y ? +m[2] : 0; });
  return 'TPI-' + y + '-' + String(Math.max(0, ...used, (db.invSeq && db.invSeq[y]) || 0) + 1).padStart(4, '0');
}

// All documents, newest first. ctx: { progs: [programmes], now: ms, settings }
export function documents(db, ctx) {
  ctx = ctx || {};
  const now = ctx.now || Date.now(), S = db.settings || ctx.settings || {}, balanceDays = Number(S.balanceDays) || 14;
  const P = {};
  (ctx.progs || []).forEach((p) => { P[p.id] = p; });
  const C = {};
  (db.customers || []).forEach((c) => { C[c.id] = c; });
  const AG = {};
  (db.agents || []).forEach((a) => { AG[a.id] = a; });
  const cust = (id) => { const c = C[id]; return c ? { kind: 'customer', id: c.id, name: c.name, email: c.email || '', phone: c.phone || '', country: c.country || '' } : { kind: 'customer', id: id, name: id || '—', email: '', phone: '' }; };
  const out = [];
  const byBooking = {};
  (db.txs || []).forEach((t) => { if (t.booking) (byBooking[t.booking] = byBooking[t.booking] || []).push(t); });

  // ---- booking invoices ----
  (db.bookings || []).forEach((b) => {
    const p = P[b.program] || null;
    const title = p ? p.en.title : b.program, titleAr = p ? p.ar.title : b.program;
    const pax = Math.max(1, b.pax || 1), total = r2(b.totalUsd);
    const unit = p ? p.price : r2(total / pax);
    const gross = r2(unit * pax);
    const dates = (sep) => b.start + (b.end && b.end !== b.start ? sep + b.end : '');
    // add-ons (a vehicle, activities, event nights, services) each on their own line
    const UNIT = { person: ['per traveller', 'لكل مسافر'], booking: ['per booking', 'لكل حجز'], day: ['per day', 'لكل يوم'], personday: ['per traveller per day', 'لكل مسافر في اليوم'],
      personnight: ['per traveller per night', 'لكل مسافر في الليلة'], night: ['per night', 'لكل ليلة'] };
    // changes to the programme's route are add-on lines too (src 'route'), their quantity already
    // counting the travellers, nights or days
    const PRE = { swap: ['Upgrade: ', 'ترقية: '], night: ['Extra nights: ', 'ليالٍ إضافية: '] };
    const addonLines = (b.addons || []).filter((l) => (l.total || 0) > 0).map((l) => {
      const u = UNIT[l.unit] || UNIT.person, rt = l.src === 'route', n = rt ? l.qty : (l.unit === 'day' ? l.days : (l.unit === 'personday' ? l.qty + ' × ' + l.days : l.qty)), pre = (rt && PRE[l.op]) || ['', ''];
      return { en: pre[0] + l.en, ar: pre[1] + (l.ar || l.en), subEn: n + ' × $' + l.price + ' ' + u[0] + (l.date ? ' · ' + l.date : ''), subAr: n + ' × $' + l.price + ' ' + u[1] + (l.date ? ' · ' + l.date : ''), amount: r2(l.total), kind: 'addon' };
    });
    // and what the traveller took out of it: an item removed, or a cheaper option
    const creditLines = ((b.custom && b.custom.lines) || []).filter((l) => (l.total || 0) < 0).map((l) => ({
      en: (l.op === 'remove' ? 'Removed: ' : 'Changed to: ') + l.en + (l.op === 'swap' && l.fromEn ? ' (instead of ' + l.fromEn + ')' : ''),
      ar: (l.op === 'remove' ? 'حذف: ' : 'تغيير إلى: ') + (l.ar || l.en) + (l.op === 'swap' && (l.fromAr || l.fromEn) ? ' (بدل ' + (l.fromAr || l.fromEn) + ')' : ''), amount: r2(l.total), kind: 'credit' }));
    const dz = b.disc && b.disc.list ? b.disc : null;
    const listAmt = dz ? r2(dz.list) : gross, listUnit = dz ? r2(dz.list / pax) : unit;
    const lines = [{ en: title, ar: titleAr, subEn: pax + ' × $' + listUnit + ' · ' + dates(' → '), subAr: pax + ' × $' + listUnit + ' · ' + dates(' ← '), amount: listAmt, kind: 'trip' }];
    let left = listAmt;
    if (dz) {
      // newer bookings keep what each discount took off
      if (dz.dealUsd > 0) { lines.push({ en: 'Offer discount −' + dz.deal + '%', ar: 'خصم العرض −' + dz.deal + '٪', amount: -r2(dz.dealUsd), kind: 'disc' }); left = r2(left - dz.dealUsd); }
      addonLines.concat(creditLines).forEach((l) => { lines.push(l); left = r2(left + l.amount); });
      if (dz.codeUsd > 0) { lines.push(dz.codeKind === 'agent' ? { en: 'Agent code ' + dz.code, ar: 'كود الوكيل ' + dz.code, amount: -r2(dz.codeUsd), kind: 'disc' } : { en: 'Voucher ' + dz.code, ar: 'قسيمة ' + dz.code, amount: -r2(dz.codeUsd), kind: 'disc' }); left = r2(left - dz.codeUsd); }
      if (dz.vUsd > 0) { lines.push({ en: 'Voucher ' + dz.vcode, ar: 'قسيمة ' + dz.vcode, amount: -r2(dz.vUsd), kind: 'disc' }); left = r2(left - dz.vUsd); }
      if (dz.pointsUsd > 0) { lines.push({ en: 'Loyalty points (' + dz.points + ')', ar: 'نقاط الولاء (' + dz.points + ')', amount: -r2(dz.pointsUsd), kind: 'disc' }); left = r2(left - dz.pointsUsd); }
    } else {
      if (b.dealOff > 0) { const d = r2(gross * b.dealOff / 100); lines.push({ en: 'Offer discount −' + b.dealOff + '%', ar: 'خصم العرض −' + b.dealOff + '٪', amount: -d, kind: 'disc' }); left = r2(left - d); }
      if (b.agentOff > 0) { const d = r2(left * b.agentOff / 100); lines.push({ en: 'Agent code ' + (b.agentCode || '') + ' −' + b.agentOff + '%', ar: 'كود الوكيل ' + (b.agentCode || '') + ' −' + b.agentOff + '٪', amount: -d, kind: 'disc' }); left = r2(left - d); }
      addonLines.concat(creditLines).forEach((l) => { lines.push(l); left = r2(left + l.amount); });
    }
    const adj = r2(total - left);
    if (Math.abs(adj) >= 0.01) lines.push(adj < 0 ? { en: 'Other discounts (vouchers, resident rate, points)', ar: 'خصومات أخرى (قسائم، سعر المقيمين، نقاط)', amount: adj, kind: 'disc' } : { en: 'Extras and changes', ar: 'إضافات وتعديلات', amount: adj, kind: 'extra' });
    const txs = (byBooking[b.ref] || []).slice().sort((x, y) => x.at - y.at);
    const pays = txs.filter((t) => t.kind === 'payment' && t.status === 'succeeded');
    const refunds = txs.filter((t) => t.kind === 'refund' && (t.status === 'succeeded' || t.status === 'paid'));
    const paid = r2(Math.max(Number(b.paidUsd) || 0, 0));
    const refunded = r2(refunds.reduce((a, t) => a + (Number(t.usd) || 0), 0));
    const startAt = at(b.start), due = startAt ? startAt - balanceDays * DAY : (b.created || now) + 2 * DAY;
    let status;
    if (b.status === 'cancelled') status = refunded > 0 ? 'refunded' : (paid > 0 ? 'credit' : 'void');
    else if (paid >= total - 0.004) status = 'paid';
    else if (paid > 0) status = now > due ? 'overdue' : 'partial';
    else status = b.status === 'pending' && (b.pay === 'failed') ? 'unpaid' : (now > due ? 'overdue' : 'unpaid');
    out.push({
      kind: 'invoice', id: 'inv:' + b.ref, no: 'INV-' + String(b.ref).replace(/^TP-/, ''), booking: b.ref, program: b.program, party: cust(b.customer), date: b.created || startAt || now, due: due,
      cur: 'USD', lines: lines, sub: listAmt, total: total, paid: Math.min(paid, total), balance: b.status === 'cancelled' ? 0 : r2(Math.max(0, total - paid)), refunded: refunded,
      status: status, method: b.method || '', receipts: pays.map((t) => t.id), credits: refunds.map((t) => t.id), agent: b.agent || '', held: !!b.held, usd: total
    });
  });

  // ---- receipts and credit notes ----
  (db.txs || []).forEach((t) => {
    const amount = r2(t.usd);
    if ((t.kind === 'payment' || t.kind === 'topup') && t.status === 'succeeded') {
      const b = (db.bookings || []).filter((x) => x.ref === t.booking)[0] || null, p = b ? P[b.program] : null;
      out.push({
        kind: 'receipt', id: 'rct:' + t.id, no: 'RCT-' + String(t.id).replace(/^TX-/, ''), tx: t.id, booking: t.booking || '', party: cust(t.customer), date: t.at, due: 0, cur: 'USD',
        lines: [t.kind === 'topup' ? { en: 'Wallet top-up', ar: 'شحن المحفظة', amount: amount, kind: 'topup' }
          : { en: 'Payment for ' + (t.booking || 'booking') + (p ? ' · ' + p.en.title : ''), ar: 'دفعة للحجز ' + (t.booking || '') + (p ? ' · ' + p.ar.title : ''), amount: amount, kind: 'pay' }],
        sub: amount, total: amount, paid: amount, balance: 0, status: 'paid', method: t.method || '', usd: amount, topup: t.kind === 'topup', localCur: t.cur || 'usd'
      });
    } else if (t.kind === 'refund') {
      const st = t.status === 'succeeded' || t.status === 'paid' ? 'refunded' : (t.status === 'rejected' || t.status === 'failed' ? 'void' : 'requested');
      out.push({
        kind: 'credit', id: 'cn:' + t.id, no: 'CN-' + String(t.id).replace(/^TX-/, ''), tx: t.id, booking: t.booking || '', party: cust(t.customer), date: t.at, due: 0, cur: 'USD',
        lines: [{ en: 'Refund for ' + (t.booking || 'booking'), ar: 'استرداد للحجز ' + (t.booking || ''), amount: -amount, kind: 'refund' }],
        sub: -amount, total: -amount, paid: st === 'refunded' ? -amount : 0, balance: 0, status: st, method: t.method || '', usd: -amount
      });
    }
  });

  // ---- agent commission statements (TourPass pays the agent) ----
  (db.payouts || []).forEach((p) => {
    const a = AG[p.agent] || null, amount = r2(p.usd);
    const st = { pending: 'pending', approved: 'approved', processing: 'approved', paid: 'paid', rejected: 'void', failed: 'void' }[p.status] || 'pending';
    out.push({
      kind: 'statement', id: 'st:' + p.id, no: p.inv || p.id, payout: p.id, booking: '', party: a ? { kind: 'agent', id: a.id, name: a.company ? a.name + ' · ' + a.company : a.name, email: a.email || '', phone: a.phone || '', code: a.code || '' } : { kind: 'agent', id: p.agent, name: p.agent, email: '', phone: '' },
      date: p.paidAt || p.at, due: 0, cur: 'USD', lines: [{ en: 'Commission payout ' + p.id, ar: 'صرف عمولة ' + p.id, amount: amount, kind: 'comm' }],
      sub: amount, total: amount, paid: st === 'paid' ? amount : 0, balance: st === 'paid' || st === 'void' ? 0 : amount, status: st, method: p.method || '', to: p.to || '',
      localCur: p.cur || 'USD', local: p.local || amount, fx: p.fx || 1, usd: amount, out: true
    });
  });

  // ---- invoices written in the Admin ----
  (db.invoices || []).forEach((inv) => {
    const tt = manualTotals(inv), cur = inv.cur || 'USD';
    const due = at(inv.due) || (inv.issued || now) + 14 * DAY;
    let status = inv.status === 'void' ? 'void' : (inv.status === 'draft' ? 'draft' : (tt.paid >= tt.total - 0.004 && tt.total > 0 ? 'paid' : (tt.paid > 0 ? (now > due ? 'overdue' : 'partial') : (now > due ? 'overdue' : 'sent'))));
    const party = inv.party || {};
    let who = { kind: party.kind || 'other', id: party.id || '', name: party.name || '—', email: party.email || '', phone: party.phone || '', address: party.address || '' };
    if (party.kind === 'customer' && C[party.id]) who = Object.assign(cust(party.id), { address: party.address || '' });
    if (party.kind === 'agent' && AG[party.id]) { const a = AG[party.id]; who = { kind: 'agent', id: a.id, name: a.company ? a.name + ' · ' + a.company : a.name, email: a.email || '', phone: a.phone || '', code: a.code || '', address: party.address || '' }; }
    out.push({
      kind: 'manual', id: 'man:' + inv.id, no: inv.no, inv: inv.id, booking: inv.booking || '', party: who, date: inv.issued || inv.created || now, due: due, cur: cur,
      lines: (inv.lines || []).map((l) => ({ en: l.desc, ar: l.desc, subEn: (Number(l.qty) || 0) + ' × ' + (Number(l.unit) || 0) + ' ' + cur, subAr: (Number(l.qty) || 0) + ' × ' + (Number(l.unit) || 0) + ' ' + cur, amount: r2((Number(l.qty) || 0) * (Number(l.unit) || 0)), kind: 'line' })),
      sub: tt.sub, discount: tt.disc, taxPct: Number(inv.taxPct) || 0, tax: tt.tax, total: tt.total, paid: tt.paid, balance: status === 'void' || status === 'draft' ? tt.balance : tt.balance, status: status,
      method: (inv.payments && inv.payments.length ? inv.payments[inv.payments.length - 1].method : ''), payments: inv.payments || [], note: inv.note || '',
      usd: toUsd(tt.total, cur, S), paidUsd: toUsd(tt.paid, cur, S), balanceUsd: status === 'void' || status === 'draft' ? 0 : toUsd(tt.balance, cur, S), sentAt: inv.sentAt || 0
    });
  });
  out.forEach((x) => {
    if (x.paidUsd === undefined) x.paidUsd = x.cur === 'USD' ? x.paid : toUsd(x.paid, x.cur, S);
    if (x.balanceUsd === undefined) x.balanceUsd = x.cur === 'USD' ? x.balance : toUsd(x.balance, x.cur, S);
    x.day = iso(x.date || now);
  });
  return out.sort((a, b) => (b.date || 0) - (a.date || 0));
}

// The documents a traveller sees in the App, or an agent in the portal.
export function forCustomer(docs, id) { return docs.filter((d) => d.party.kind === 'customer' && d.party.id === id && d.kind !== 'statement' && d.status !== 'draft'); }
export function forAgent(docs, id) { return docs.filter((d) => d.party.kind === 'agent' && d.party.id === id && d.status !== 'draft'); }

// Figures for the Admin's cards (all in USD).
export function summary(docs, from, to) {
  const inP = (d) => (!from || d.date >= from) && (!to || d.date < to);
  const sum = (l, f) => Math.round(l.reduce((a, d) => a + f(d), 0) * 100) / 100;
  const inv = docs.filter((d) => (d.kind === 'invoice' || d.kind === 'manual') && d.status !== 'void' && d.status !== 'draft');
  return {
    invoiced: sum(inv.filter(inP), (d) => d.usd),
    collected: sum(docs.filter((d) => d.kind === 'receipt' && inP(d)), (d) => d.usd) + sum(inv.filter((d) => d.kind === 'manual' && inP(d)), (d) => d.paidUsd),
    outstanding: sum(inv.filter((d) => d.balanceUsd > 0), (d) => d.balanceUsd),
    overdue: sum(inv.filter((d) => d.status === 'overdue'), (d) => d.balanceUsd),
    overdueN: inv.filter((d) => d.status === 'overdue').length,
    openN: inv.filter((d) => d.balanceUsd > 0).length,
    refunded: sum(docs.filter((d) => d.kind === 'credit' && d.status === 'refunded' && inP(d)), (d) => -d.usd),
    agentsPaid: sum(docs.filter((d) => d.kind === 'statement' && d.status === 'paid' && inP(d)), (d) => d.usd),
    agentsDue: sum(docs.filter((d) => d.kind === 'statement' && (d.status === 'pending' || d.status === 'approved')), (d) => d.usd)
  };
}
