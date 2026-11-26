// Currency. Prices are authored in USD; everything else is derived at display
// time so there is one source of truth per programme.
//
// EGP is not offered to everyone: Egyptian residents pay a domestic rate, and
// that rate is only unlocked once a national ID has been confirmed. The gate
// lives here so both the site and the app apply the same rule.

// The currencies a booking can be paid in. Others added in Admin → Settings → Business →
// Currencies only show prices (round: what a price is rounded to).
const BASE_CURRENCIES = [
  { id: 'usd', code: 'USD', symbol: '$', rate: 1, before: true, round: 1, pay: true, en: 'US dollar', ar: 'دولار أمريكي', arShort: 'دولار', flag: '🇺🇸' },
  { id: 'eur', code: 'EUR', symbol: '€', rate: 0.92, before: true, round: 1, pay: true, en: 'Euro', ar: 'يورو', arShort: 'يورو', flag: '🇪🇺' },
  { id: 'egp', code: 'EGP', symbol: 'ج.م', rate: 48.6, before: false, round: 10, pay: true, en: 'Egyptian pound', ar: 'جنيه مصري', arShort: 'جنيه', flag: '🇪🇬', gated: true }
];
const BASE_IDS = { usd: 1, eur: 1, egp: 1 };

// Rates, the resident discount and the deposit come from Admin → Settings.
const TPD = (typeof window !== 'undefined' && window.TPData) ? window.TPData : null;
// Recomputed whenever the data changes, so a page always reads the current copy.
function live(fn) { if (TPD) { TPD.onChange(fn); TPD.ready().then(fn, () => {}); } }
function settingsNow() { return (TPD && TPD.settings()) || null; }
const ROUNDS = [1, 5, 10, 50, 100, 500, 1000];
// a currency the team added, made safe (anything odd leaves it out)
function added(x) {
  if (!x || typeof x !== 'object' || x.on === false || BASE_IDS[x.id] || !/^[a-z]{3}$/.test(String(x.id || ''))) return null;
  const rate = Number(x.rate);
  if (!(rate > 0) || !isFinite(rate)) return null;
  const txt = (v, d) => String(v === undefined || v === null ? d : v).trim().slice(0, 40) || d;
  const code = String(x.id).toUpperCase();
  return { id: x.id, code: code, symbol: txt(x.symbol, code), rate: rate, before: x.before !== false, round: ROUNDS.indexOf(Number(x.round)) > -1 ? Number(x.round) : 1,
    en: txt(x.en, code), ar: txt(x.ar, code), arShort: txt(x.arShort || x.ar, code), flag: txt(x.flag, ''), added: true };
}
function rates(SETTINGS) {
  const S = SETTINGS || {}, off = S.curOff || {};
  const base = BASE_CURRENCIES.map((c) => {
    if (c.id === 'egp' && S.usdEgp > 0) return Object.assign({}, c, { rate: Number(S.usdEgp) });
    if (c.id === 'eur' && S.usdEur > 0) return Object.assign({}, c, { rate: Number(S.usdEur) });
    return c;
  }).filter((c) => c.id !== 'eur' || off.eur !== true);
  const seen = {};
  const more = (Array.isArray(S.currencies) ? S.currencies : []).map(added).filter((c) => c && !seen[c.id] && (seen[c.id] = 1));
  return base.concat(more);
}
export let CURRENCIES, PAY_CURRENCIES, DEPOSIT_PCT, BALANCE_DAYS, METHODS_ON, CONTACT, RESIDENT_DISCOUNT, SITE;
// Search & sharing (Admin → Settings → Website & pages → Search & sharing): the site's title and
// description, each page's own (or none: the website makes them), the programme pages' patterns,
// whether search engines may list the site, its address and the search console's code.
const SEO_PAGE_IDS = ['home', 'programs', 'destinations', 'about', 'guides', 'careers', 'blog', 'post', 'faq', 'contact'];
function seoOf(seo) {
  const pair = (o) => ({ en: String((o && o.en) || '').trim(), ar: String((o && o.ar) || '').trim() });
  const pages = {}, P = (seo && seo.pages) || {};
  SEO_PAGE_IDS.forEach((id) => { const x = P[id] || {}; pages[id] = { title: pair(x.title), desc: pair(x.desc), noindex: x.noindex === true }; });
  const dom = String((seo && seo.domain) || '').trim();
  return {
    title: pair(seo && seo.title), desc: pair(seo && seo.desc), index: !seo || seo.index !== false,
    domain: /^https:\/\/[^\s/]+\.[^\s]{2,}$/i.test(dom) ? dom.replace(/\/+$/, '') : '',
    verify: String((seo && seo.verify) || '').trim().replace(/[^\w\-]/g, '').slice(0, 120),
    pages: pages, prog: { title: pair(seo && seo.prog && seo.prog.title), desc: pair(seo && seo.prog && seo.prog.desc) }
  };
}
// What the Website shows and offers (Admin → Settings → Website & pages and Business).
function siteOf(S) {
  const s = (S && S.site) || {}, n = s.notice || {}, seo = s.seo || {}, soc = (S && S.social) || {};
  const pair = (o) => ({ en: String((o && o.en) || '').trim(), ar: String((o && o.ar) || '').trim() });
  return {
    chat: s.chat !== false, ai: s.ai !== false, newsletter: s.newsletter !== false,
    notice: { on: !!n.on && !!(String(n.en || '').trim() || String(n.ar || '').trim()), en: String(n.en || '').trim(), ar: String(n.ar || '').trim(), link: String(n.link || '').trim() },
    seo: seoOf(seo),
    social: ['facebook', 'instagram', 'tiktok', 'youtube', 'x', 'linkedin'].filter((k) => /^https:\/\//i.test(String(soc[k] || '').trim())).map((k) => ({ id: k, url: String(soc[k]).trim() })),
    lang: S && S.defLang === 'ar' ? 'ar' : 'en', cur: S && rates(S).some((c) => c.id === S.defCur && !c.gated) ? S.defCur : 'usd'
  };
}
function computeMoney() {
  const SETTINGS = settingsNow();
  CURRENCIES = rates(SETTINGS);
  PAY_CURRENCIES = CURRENCIES.filter((c) => c.pay);
  DEPOSIT_PCT = SETTINGS && SETTINGS.depositPct > 0 ? Number(SETTINGS.depositPct) : 20;
  BALANCE_DAYS = SETTINGS && SETTINGS.balanceDays > 0 ? Number(SETTINGS.balanceDays) : 14;
  METHODS_ON = (SETTINGS && SETTINGS.methods) || null;
  CONTACT = SETTINGS ? { company: SETTINGS.company, phone: SETTINGS.phone, email: SETTINGS.email, address: SETTINGS.address || '', whatsapp: SETTINGS.whatsapp || '', legal: SETTINGS.legal || '' } : null;
  SITE = siteOf(SETTINGS);
  RESIDENT_DISCOUNT = SETTINGS && SETTINGS.residentPct >= 0 ? Number(SETTINGS.residentPct) / 100 : 0.35;
}
computeMoney();
live(computeMoney);

// The domestic rate: what an Egyptian member pays instead of the tourist price.
// Applied only when EGP is unlocked, so switching currency for a visitor never
// silently discounts the trip.

export function find(id) {
  return CURRENCIES.filter((c) => c.id === id)[0] || CURRENCIES[0];
}

export function convert(usd, id, resident) {
  const c = find(id);
  const base = (c.id === 'egp' && resident) ? usd * (1 - RESIDENT_DISCOUNT) : usd;
  return base * c.rate;
}

// Rounded the way each currency is quoted (pounds to the nearest ten, dollars and euros to the
// nearest unit; an added currency as the team set it).
function rounded(v, c) { const r = c.round > 1 ? c.round : 1; return Math.round(v / r) * r; }
export function format(usd, id, resident) {
  const c = find(id);
  let v = convert(usd, id, resident);
  v = rounded(v, c);
  const n = v.toLocaleString('en-US');
  return c.before ? c.symbol + n : n + ' ' + c.symbol;
}

// Only the numeral, for sliders and inputs where the symbol sits outside.
export function raw(usd, id, resident) {
  const c = find(id);
  const v = convert(usd, id, resident);
  return rounded(v, c);
}

// Back to USD, so a typed figure in any currency lands on the same filter.
export function toUsd(amount, id, resident) {
  const c = find(id);
  const usd = Number(amount || 0) / c.rate;
  return (c.id === 'egp' && resident) ? usd / (1 - RESIDENT_DISCOUNT) : usd;
}

// A national ID is 14 digits: century digit, YYMMDD, governorate, serial,
// check digit. This validates the shape and the birth date inside it — enough
// to reject a typo, not a substitute for the real registry check.
export function checkNationalId(v) {
  const s = String(v || '').replace(/\D/g, '');
  if (s.length !== 14) return { ok: false, reason: 'length' };
  const century = { 2: 1900, 3: 2000 }[s[0]];
  if (!century) return { ok: false, reason: 'century' };
  const y = century + Number(s.slice(1, 3));
  const m = Number(s.slice(3, 5));
  const day = Number(s.slice(5, 7));
  if (m < 1 || m > 12 || day < 1 || day > 31) return { ok: false, reason: 'date' };
  const dt = new Date(y, m - 1, day);
  if (dt.getMonth() !== m - 1 || dt.getDate() !== day) return { ok: false, reason: 'date' };
  const gov = Number(s.slice(7, 9));
  if (gov < 1 || gov > 88) return { ok: false, reason: 'gov' };
  return { ok: true, birth: y + '-' + String(m).padStart(2, '0') + '-' + String(day).padStart(2, '0') };
}
