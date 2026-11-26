import { PROGRAMS } from './tour-data.js';

// Live deals: discount + a deadline the counter runs down to.
// `endsIn` is hours from first page load, so the demo never shows an expired deal.
export const BASE_DEALS = [
  { id: 'eg11', off: 22, endsIn: 41, seats: 6 },
  { id: 'cruise', off: 18, endsIn: 19, seats: 4 },
  { id: 'cairo4', off: 25, endsIn: 63, seats: 9 },
  { id: 'giftun', off: 30, endsIn: 8, seats: 12 },
  { id: 'siwa3', off: 15, endsIn: 92, seats: 5 }
];

export const BASE_DEAL_T = {
  en: {
    flash: 'Hot deal', off: 'off', ends: 'ends in', seatsLeft: 'seats left',
    book: 'Book now', was: 'was', now: 'now', save: 'you save',
    d: 'd', h: 'h', m: 'm', s: 's',
    dealsTitle: 'Deals ending this week.',
    dealsKicker: 'Limited seats',
    dealsBody: 'Discounts apply to the deposit at checkout. When the counter runs out the price returns to standard.',
    expired: 'This deal has ended'
  },
  ar: {
    flash: 'عرض ساخن', off: 'خصم', ends: 'ينتهي خلال', seatsLeft: 'مقاعد متبقية',
    book: 'احجز الآن', was: 'كان', now: 'الآن', save: 'توفّر',
    d: 'ي', h: 'س', m: 'د', s: 'ث',
    dealsTitle: 'عروض تنتهي هذا الأسبوع.',
    dealsKicker: 'مقاعد محدودة',
    dealsBody: 'الخصم يُطبَّق على الدفعة المقدمة عند الدفع. وعند انتهاء العدّاد يعود السعر إلى وضعه الطبيعي.',
    expired: 'انتهى هذا العرض'
  }
};


const TPD = (typeof window !== 'undefined' && window.TPData) ? window.TPData : null;
// Recomputed whenever the data changes, so a page always reads the current copy.
function live(fn) { if (TPD) { TPD.onChange(fn); TPD.ready().then(fn, () => {}); } }

// ---- The deals texts as edited in Admin → Settings → Website & pages (keys prefixed dt_).
export let DEAL_T = BASE_DEAL_T;
function computeDealText() {
  const d = TPD ? TPD.db() : null, c = (d && d.content) || {};
  const pick = (o) => { const r = {}; Object.keys(o || {}).forEach((k) => { if (k.indexOf('dt_') === 0 && typeof o[k] === 'string') r[k.slice(3)] = o[k]; }); return r; };
  DEAL_T = { en: Object.assign({}, BASE_DEAL_T.en, pick(c.en)), ar: Object.assign({}, BASE_DEAL_T.ar, pick(c.ar)) };
}
computeDealText();
live(computeDealText);

// ---- Deals as the Admin runs them (Deals & vouchers). A deal the Admin has not
// touched keeps rolling like the original design; launched deals end on time.
function effectiveDeals() {
  const DB = TPD ? TPD.db() : null;
  if (!DB || !Array.isArray(DB.deals)) return BASE_DEALS;
  const live = PROGRAMS.map((p) => p.id);
  return DB.deals
    .filter((d) => d.active !== false && live.indexOf(d.id) > -1)
    .map((d) => ({ id: d.id, off: d.off, seats: Math.max(0, d.seats || 0), endsIn: d.rolling ? (d.endsIn || 48) : Math.max(0, ((d.endsAt || 0) - Date.now()) / 3600000) }))
    .filter((d) => d.endsIn > 0);
}

export let DEALS = effectiveDeals();
live(() => { DEALS = effectiveDeals(); });
