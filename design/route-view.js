// A programme's route as the traveller's own, for the Booking page and the client App: the
// whole trip, then each stop with what it includes (keep it, change it within its group, or
// take it out) and what can be added there, plus extra nights where there is a hotel. The
// store (TPData.routes.offer / quote) prices every choice; this builds what the pages draw,
// with each page's words (L), money format and colours (C).
//
// o: { off: TPData.routes.offer(...), sel: programme, L, ar, pax, money(v), fmtDate(iso),
//      places, cityName(id), set(fn) to change the choices, opened: {key: bool},
//      toggle(key, open), catalog: [add-ons], C: colours }
export const C_BOOKING = {
  on: '#2A514C', line: '#E6E8EC', btnLine: '#DDE1E6', sel: '#1C2436', selBg: '#FBFDF3', card: '#fff', soft: '#F7F8F9', text: '#1C2436', muted: '#8A9099',
  okBg: '#E8F1EC', okFg: '#2A514C', offBg: '#EDEFF2', badge: '#EBFA9E', num: '#F2F4F6', box: '#C9CED6'
};
export const C_APP = {
  on: 'var(--brand)', line: 'var(--line)', btnLine: 'var(--line)', sel: 'var(--brand)', selBg: 'var(--brand-soft)', card: 'var(--card)', soft: 'var(--bg-soft)', text: 'var(--text)', muted: 'var(--muted)',
  okBg: 'var(--ok-soft)', okFg: 'var(--ok-ink)', offBg: 'var(--bg-soft)', badge: 'var(--accent, var(--brand-soft))', num: 'var(--bg-soft)', box: 'var(--line)'
};

const DIG = '٠١٢٣٤٥٦٧٨٩';
const MOVE = ['flight', 'train', 'transfer', 'transport'];

export function routeView(o) {
  const off = o.off, L = o.L, ar = !!o.ar, pax = Math.max(1, o.pax || 1), C = o.C || C_BOOKING, set = o.set;
  const none = { rtOn: false, rt: null, cq: null, inRoute: {}, inGroup: {}, sumLines: [], optFor: () => null };
  if (!off) return none;
  // amounts inside Arabic sentences are isolated so they read left to right
  const I = (x) => (ar ? '⁦' + x + '⁩' : x);
  const N = (v) => (ar ? String(v).replace(/\d/g, (x) => DIG.charAt(+x)) : String(v));
  const cq = off.quote, money = o.money, M = (v) => money(Math.abs(Math.round(v))), nm = (x) => (ar ? (x.ar || x.en) : x.en);
  const dot = (on) => ({ dotBd: on ? C.on : C.btnLine, dotBg: on ? C.on : C.card, bd: on ? C.sel : C.line, bg: on ? C.selBg : C.card, dot: on ? C.on : C.card });
  const inRoute = {}, inGroup = {}, blocks = [off.trip].concat(off.stops);
  blocks.forEach((b) => b.items.forEach((x) => { inRoute[x.id] = 1; if (x.group) inGroup[x.group] = 1; (x.alts || []).forEach((y) => { inRoute[y.id] = 1; }); }));
  const gLabel = (x) => L.rtG[x.kind === 'hotel' ? 'hotel' : (x.kind === 'cruise' ? 'cruise' : (MOVE.indexOf(x.kind) > -1 ? 'move' : (x.kind === 'guide' || x.id === 'guide' ? 'guide' : (x.kind === 'meal' ? 'meal' : (x.group === 'car' ? 'car' : 'other')))))];
  const stars = (n) => (n ? ' ' + '★'.repeat(n) : '');
  const block = (b) => {
    const groups = [], incs = [], opts = [];
    b.items.forEach((x) => {
      if (x.on && x.alts && x.alts.length > 1) {
        const cur = x.removed ? '' : x.pick;
        const list = x.alts.map((y) => Object.assign({ id: y.id, name: nm(y) + stars(y.stars), desc: ar ? (y.dAr || y.dEn) : y.dEn,
          price: y.base || !y.delta ? L.adIncluded : (y.delta > 0 ? '+' : '−') + M(y.delta), priceFg: y.delta < 0 || y.base ? C.okFg : C.text, on: cur === y.id ? 'true' : 'false',
          pick: () => set((c) => { c.sw = c.sw || {}; c.rm = c.rm || {}; delete c.rm[x.key]; if (y.base) delete c.sw[x.key]; else c.sw[x.key] = y.id; }) }, dot(cur === y.id)));
        if (!x.lock && x.credit > 0) list.push(Object.assign({ id: '', name: L.rtNotNeeded, desc: '', price: '−' + M(x.credit), priceFg: C.okFg, on: x.removed ? 'true' : 'false',
          pick: () => set((c) => { c.rm = c.rm || {}; c.sw = c.sw || {}; c.rm[x.key] = 1; delete c.sw[x.key]; }) }, dot(x.removed)));
        groups.push({ label: gLabel(x), opts: list });
      } else if (x.on) {
        const desc = ar ? (x.dAr || x.dEn) : x.dEn, rmv = !!x.removed;
        incs.push({ id: x.id, name: nm(x) + stars(x.stars), sub: x.lock ? [desc, L.rtAlways].filter(Boolean).join(' · ') : (rmv ? L.rtRemoved + ' · ' + I('−' + M(x.credit)) : desc),
          canRm: !x.lock && x.credit > 0, removed: rmv ? 'true' : 'false', btn: rmv ? L.rtUndo : L.rtRemove + ' ' + I('−' + M(x.credit)), btnFg: rmv ? C.okFg : C.text,
          toggle: () => set((c) => { c.rm = c.rm || {}; if (c.rm[x.key]) delete c.rm[x.key]; else c.rm[x.key] = 1; }),
          bg: rmv ? C.soft : C.card, fg: rmv ? C.muted : C.text, deco: rmv ? 'line-through' : 'none',
          ico: rmv ? 'M18 6 6 18M6 6l12 12' : 'M20 6 9 17l-5-5', icoBg: rmv ? C.offBg : C.okBg, icoFg: rmv ? C.muted : C.okFg });
      } else {
        const on = !!x.added, nights = x.nights || [];
        opts.push({ id: x.id, name: nm(x), desc: ar ? (x.dAr || x.dEn || '') : (x.dEn || ''), price: '+' + money(x.price) + ' ' + (L.adPer[x.unit] || ''),
          on: on ? 'true' : 'false', isOn: on, bd: on ? C.sel : C.line, bg: on ? C.selBg : C.card, boxBg: on ? C.on : C.card, box: on ? C.on : C.card, boxBd: on ? C.on : C.box, tick: on ? '1' : '0',
          toggle: () => set((c) => { c.add = c.add || {}; if (c.add[x.key]) delete c.add[x.key]; else c.add[x.key] = { qty: pax, date: x.kind === 'event' ? ((nights.filter((e) => e.left >= pax)[0] || nights.filter((e) => e.left > 0)[0] || {}).d || '') : '' }; }),
          showQty: on && x.perP && pax > 1, qty: N(x.who), qtyLabel: L.adFor,
          less: () => set((c) => { c.add[x.key] = Object.assign({}, c.add[x.key], { qty: Math.max(1, x.who - 1) }); }),
          more: () => set((c) => { c.add[x.key] = Object.assign({}, c.add[x.key], { qty: Math.min(pax, x.who + 1) }); }),
          isEvent: on && x.kind === 'event', nightLabel: L.adNight, night: x.date || '',
          nights: nights.map((e) => ({ value: e.d, label: o.fmtDate(e.d) + ' · ' + (e.left ? L.adSeats.replace('{n}', N(e.left)) : L.adFull) })),
          onNight: (e) => { const v = e.target.value; set((c) => { c.add[x.key] = Object.assign({}, c.add[x.key], { date: v }); }); },
          lineTotal: x.lineTotal ? '+' + money(x.lineTotal) : '' });
      }
    });
    const xn = b.stay ? b.xn : 0;
    return { groups: groups, incs: incs, opts: opts, hasIncs: incs.length > 0, hasOpts: opts.length > 0, optHead: b.w < 0 ? L.rtAddTrip : L.rtAddHere,
      hasXn: !!b.stay, xn: N(xn), xnNote: b.stay ? L.rtNightsNote.replace('{x}', I(money(b.stay.perNight))).replace('{h}', nm(b.stay)) : '', xnTotal: xn ? '+' + money(b.stay.perNight * xn) : '',
      xnLess: () => set((c) => { c.xn = c.xn || {}; c.xn[b.w] = Math.max(0, (Number(c.xn[b.w]) || 0) - 1); if (!c.xn[b.w]) delete c.xn[b.w]; }),
      xnMore: () => set((c) => { c.xn = c.xn || {}; c.xn[b.w] = Math.min(7, (Number(c.xn[b.w]) || 0) + 1); }) };
  };
  const sel = o.sel, own = ar ? sel.ar.plan : sel.en.plan, plan = (own && own.length ? own : sel.en.plan) || [];
  const places = o.places || [], opened = o.opened || {};
  let cum = 0;
  const stops = off.stops.map((st, i) => {
    const a = st.days > 0 ? cum + 1 : Math.max(1, cum), z = st.days > 0 ? cum + st.days : Math.max(1, cum); cum += st.days;
    const tx = (ar ? st.ar : st.en) || plan[i] || {}, pl = places.filter((x) => x.id === st.place)[0];
    const key = sel.id + ':' + i, open = opened[key] !== undefined ? !!opened[key] : i === 0;
    const ch = cq.lines.filter((l) => l.w === i).length, nInc = st.items.filter((x) => x.on).length, nOpt = st.items.filter((x) => !x.on).length;
    return {
      n: N(i + 1), when: [a === z ? L.rtDay1.replace('{a}', N(a)) : L.rtDayN.replace('{a}', N(a)).replace('{b}', N(z)), o.cityName(st.city), st.nights ? (st.nights === 1 ? L.rtNight1 : L.rtNightN.replace('{n}', N(st.nights))) : L.rtNoNight].join(' · '),
      title: tx.t || L.rtStopN.replace('{n}', N(i + 1)), body: tx.b || '', hasBody: !!tx.b,
      sub: [pl ? (ar ? (pl.ar.name || pl.en.name) : pl.en.name) : '', nInc ? L.rtInc.replace('{n}', N(nInc)) : '', nOpt ? L.rtOpt.replace('{n}', N(nOpt)) : ''].filter(Boolean).join(' · '),
      hasBadge: ch > 0, badge: ch === 1 ? L.rtChange1 : L.rtChangeN.replace('{n}', N(ch)), numBg: ch ? C.badge : C.num,
      open: open ? 'true' : 'false', isOpen: open, rot: open ? '180deg' : '0deg', bd: open ? C.sel : C.line,
      toggle: () => o.toggle(key, !open),
      block: [block(st)]
    };
  });
  const pre = { swap: L.rtUpg, night: L.rtXn, remove: L.rtRm };
  const sumLines = cq.lines.map((l) => ({ name: (l.op === 'swap' && l.total < 0 ? L.rtTo : (pre[l.op] || '')) + nm(l) + (l.op === 'swap' && (l.fromEn || l.fromAr) ? ' (' + L.rtInstead.replace('{x}', ar ? (l.fromAr || l.fromEn) : l.fromEn) + ')' : '') + (l.op === 'night' ? ' ×' + N(l.nights) : ''),
    amount: (l.total < 0 ? '−' : '+') + M(l.total), fg: l.total < 0 ? C.okFg : C.text }));
  const cat = o.catalog || [];
  const optFor = (code) => { let hit = null; blocks.forEach((b) => b.items.forEach((x) => { if (!hit && !x.on && cat.some((a) => a.id === x.id && a.voucher === code)) hit = x; })); return hit; };
  return {
    rtOn: true, cq: cq, inRoute: inRoute, inGroup: inGroup, sumLines: sumLines, optFor: optFor,
    rt: {
      hasChanges: cq.n > 0, changes: (cq.n === 1 ? L.rtChange1 : L.rtChangeN.replace('{n}', N(cq.n))) + (cq.addUsd ? ' · ' + I('+' + M(cq.addUsd)) : '') + (cq.creditUsd ? ' · ' + I('−' + M(cq.creditUsd)) : ''),
      tripSub: L.rtTripSub, tripBlock: [block(off.trip)], stops: stops, hasMore: false
    }
  };
}
