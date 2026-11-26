// Seed data for the TourPass operator dashboard. Generated from the shared
// catalogue with a fixed seed, so programmes, prices and cities match the
// website and the traveller app, and the figures are stable between loads.
import { BASE_PROGRAMS as PROGRAMS } from './tour-data.js';
import { BASE_DEALS as DEALS } from './tour-deals.js';

export const TODAY = '2026-10-09';
const DAY = 86400000;
export const NOW = new Date(TODAY + 'T09:00:00').getTime();

function seeded(seed) {
  let t = seed >>> 0;
  return function () {
    t += 0x6D2B79F5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}
const R = seeded(2026);
const pick = (a) => a[Math.floor(R() * a.length)];
const int = (lo, hi) => lo + Math.floor(R() * (hi - lo + 1));
const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
const pad = (n, w) => String(n).padStart(w, '0');

export const COUNTRIES = {
  GB: { flag: '🇬🇧', en: 'United Kingdom', ar: 'المملكة المتحدة' },
  IT: { flag: '🇮🇹', en: 'Italy', ar: 'إيطاليا' },
  DE: { flag: '🇩🇪', en: 'Germany', ar: 'ألمانيا' },
  JP: { flag: '🇯🇵', en: 'Japan', ar: 'اليابان' },
  FR: { flag: '🇫🇷', en: 'France', ar: 'فرنسا' },
  US: { flag: '🇺🇸', en: 'United States', ar: 'الولايات المتحدة' },
  ES: { flag: '🇪🇸', en: 'Spain', ar: 'إسبانيا' },
  IE: { flag: '🇮🇪', en: 'Ireland', ar: 'أيرلندا' },
  KR: { flag: '🇰🇷', en: 'South Korea', ar: 'كوريا الجنوبية' },
  EG: { flag: '🇪🇬', en: 'Egypt', ar: 'مصر' }
};

const PEOPLE = [
  ['Sarah', 'Whitfield', 'GB'], ['Marco', 'Bellini', 'IT'], ['Emma', 'Schulz', 'DE'], ['Aiko', 'Tanaka', 'JP'],
  ['Lucas', 'Martin', 'FR'], ['Olivia', 'Brown', 'US'], ['Noah', 'Fischer', 'DE'], ['Sofia', 'García', 'ES'],
  ['Liam', "O'Connor", 'IE'], ['Chloé', 'Dubois', 'FR'], ['Daniel', 'Kim', 'KR'], ['James', 'Carter', 'US'],
  ['Mostafa', 'Mohammed', 'EG'], ['Youssef', 'Kamal', 'EG'], ['Omar', 'Farouk', 'EG'], ['Nour', 'El-Sayed', 'EG'],
  ['Mariam', 'Adel', 'EG'], ['Karim', 'Hassan', 'EG'], ['Salma', 'Fathy', 'EG'], ['Ahmed', 'Samir', 'EG'],
  ['Hana', 'Mahmoud', 'EG'], ['Isabella', 'Rossi', 'IT'], ['Hannah', 'Müller', 'DE'], ['Ethan', 'Walker', 'GB']
];
const FIRST = { EG: ['Ali', 'Mona', 'Sara', 'Tamer', 'Laila', 'Hassan', 'Dina', 'Ziad'], X: ['Anna', 'Tom', 'Lena', 'Max', 'Julia', 'Ben', 'Mia', 'Leo'] };
const PHONE = { GB: '+44 7', IT: '+39 3', DE: '+49 15', JP: '+81 90', FR: '+33 6', US: '+1 646', ES: '+34 6', IE: '+353 8', KR: '+82 10', EG: '+20 1' };

function nationalId() {
  const old = R() < 0.85;
  const yy = old ? int(62, 99) : int(0, 6);
  return (old ? '2' : '3') + pad(yy, 2) + pad(int(1, 12), 2) + pad(int(1, 28), 2) + pick(['01', '02', '03', '12', '21', '88']) + pad(int(0, 9999), 4) + int(0, 9);
}

export const CUSTOMERS = PEOPLE.map((p, i) => {
  const eg = p[2] === 'EG';
  return {
    id: 'c' + pad(i + 1, 2), first: p[0], last: p[1], name: p[0] + ' ' + p[1], country: p[2], resident: eg,
    email: (p[0] + '.' + p[1]).toLowerCase().normalize('NFD').replace(/[^a-z.]/g, '') + '@' + pick(['gmail.com', 'outlook.com', 'icloud.com', 'yahoo.com']),
    phone: PHONE[p[2]] + pad(int(0, 99999999), 8).replace(/(\d{2})(\d{3})(\d{3})/, '$1 $2 $3'),
    points: int(200, 7400), wallet: pick([0, 0, 25, 40, 75, 120, 180, 260]),
    joined: iso(NOW - int(20, 900) * DAY), lastSeen: int(0, 60),
    nid: eg ? nationalId() : '', status: i === 9 ? 'blocked' : 'active', note: ''
  };
});
// The traveller signed in to the app in every demo.
Object.assign(CUSTOMERS[12], { email: 'eng.mostafa155@gmail.com', phone: '+20 101 520 5152', points: 3480, wallet: 180, joined: '2026-03-02', lastSeen: 0 });

export const GUIDES = [
  { id: 'g1', name: 'Hesham Adel', base: 'cairo', langs: ['EN', 'AR', 'FR'], rating: 4.9, trips: 312, status: 'ontrip', week: [1, 1, 1, 1, 1, 0, 0] },
  { id: 'g2', name: 'Rania Saeed', base: 'luxor', langs: ['EN', 'AR', 'DE'], rating: 4.9, trips: 268, status: 'available', week: [0, 0, 1, 1, 0, 0, 2] },
  { id: 'g3', name: 'Tarek Nabil', base: 'aswan', langs: ['EN', 'AR', 'IT'], rating: 4.8, trips: 241, status: 'available', week: [0, 1, 1, 0, 0, 1, 1] },
  { id: 'g4', name: 'Mona Ezzat', base: 'giza', langs: ['EN', 'AR', 'ES'], rating: 4.8, trips: 197, status: 'ontrip', week: [1, 1, 1, 0, 0, 0, 2] },
  { id: 'g5', name: 'Karim Wahba', base: 'hurghada', langs: ['EN', 'AR', 'RU'], rating: 4.7, trips: 164, status: 'available', week: [0, 0, 0, 1, 1, 1, 0] },
  { id: 'g6', name: 'Dina Lotfy', base: 'alex', langs: ['EN', 'AR', 'FR'], rating: 4.8, trips: 142, status: 'off', week: [2, 2, 2, 0, 0, 0, 0] },
  { id: 'g7', name: 'Amr Fawzy', base: 'dahab', langs: ['EN', 'AR', 'DE'], rating: 4.9, trips: 133, status: 'available', week: [0, 0, 1, 1, 1, 0, 0] },
  { id: 'g8', name: 'Yasmin Ali', base: 'luxor', langs: ['EN', 'AR', 'JA'], rating: 4.8, trips: 118, status: 'ontrip', week: [1, 1, 0, 0, 1, 1, 0] }
];

const durDays = (p) => {
  const m = /(\d+)/.exec(p.en.dur || '');
  if (!m) return 1;
  const n = +m[1];
  if (/hour|ساعة/i.test(p.en.dur)) return 1;
  return /night/i.test(p.en.dur) ? n + 1 : n;
};
const guideFor = (p) => (GUIDES.filter((g) => p.cities.indexOf(g.base) > -1)[0] || pick(GUIDES)).id;

export const BOOKINGS = [];
function addBooking(o) {
  const p = PROGRAMS.filter((x) => x.id === o.program)[0];
  const c = CUSTOMERS.filter((x) => x.id === o.customer)[0];
  const trav = [];
  for (let k = 0; k < o.pax; k++) {
    const t = { name: k === 0 ? c.name : pick(FIRST[c.resident ? 'EG' : 'X']) + ' ' + c.last };
    if (o.cur === 'egp') { t.nid = k === 0 && c.nid ? c.nid : nationalId(); t.idState = 'verified'; }
    else t.passport = c.country + pad(int(0, 99999999), 8);
    trav.push(t);
  }
  BOOKINGS.push(Object.assign({ days: durDays(p), travellers: trav, notes: '', dealOff: 0 }, o));
}
addBooking({ ref: 'TP-EG11-2647', customer: 'c13', program: 'eg11', start: '2026-10-14', end: '2026-10-24', pax: 2, cur: 'usd', method: 'card', totalUsd: 2680, paidUsd: 536, status: 'confirmed', pay: 'deposit', step: 2, guide: 'g1', created: NOW - 6 * 3600000 });
addBooking({ ref: 'TP-DAHA-2612', customer: 'c13', program: 'dahabday', start: '2026-03-02', end: '2026-03-02', pax: 2, cur: 'usd', method: 'card', totalUsd: 180, paidUsd: 180, status: 'completed', pay: 'paid', step: 5, guide: 'g7', created: NOW - 230 * DAY });

const METHODS_INTL = ['card', 'card', 'card', 'wallet', 'bank'];
const METHODS_EG = ['card', 'instapay', 'fawry', 'wallet', 'cash'];
for (let i = 0; i < 56; i++) {
  const c = CUSTOMERS[i < 24 ? i : int(0, 23)];
  const p = PROGRAMS[(i * 5 + int(0, 3)) % PROGRAMS.length];
  const start = NOW + int(-130, 85) * DAY;
  const days = durDays(p);
  const end = start + (days - 1) * DAY;
  const pax = pick([1, 2, 2, 2, 3, 4, 4, 5, 6]);
  const cur = c.resident ? (R() < 0.8 ? 'egp' : 'usd') : pick(['usd', 'usd', 'usd', 'eur']);
  const method = pick(cur === 'egp' ? METHODS_EG : METHODS_INTL);
  const deal = DEALS.filter((d) => d.id === p.id)[0];
  const future = start > NOW;
  const unit = deal && future ? Math.round(p.price * (100 - deal.off) / 100) : p.price;
  const total = unit * pax;
  let status;
  if (end < NOW) status = R() < 0.07 ? 'cancelled' : 'completed';
  else if (start <= NOW) status = 'travelling';
  else { const r = R(); status = r < 0.16 ? 'pending' : (r < 0.22 ? 'cancelled' : 'confirmed'); }
  let pay;
  if (status === 'completed' || status === 'travelling') pay = 'paid';
  else if (status === 'confirmed') pay = R() < 0.55 ? 'paid' : 'deposit';
  else if (status === 'pending') pay = ['fawry', 'bank', 'instapay', 'cash'].indexOf(method) > -1 ? 'awaiting' : 'failed';
  else pay = 'refunded';
  const soon = start - NOW < 21 * DAY;
  let step;
  if (status === 'pending') step = 0;
  else if (status === 'cancelled') step = -1;
  else if (status === 'completed') step = 5;
  else if (status === 'travelling') step = 4;
  else step = pay === 'deposit' ? 1 : (soon ? (R() < 0.6 ? 3 : 2) : (R() < 0.5 ? 2 : 1));
  let created = Math.min(NOW - int(1, 6) * 3600000, start - int(6, 70) * DAY);
  if (future && i % 9 === 0) created = NOW - int(1, 20) * 3600000;
  addBooking({
    ref: 'TP-' + p.id.slice(0, 4).toUpperCase() + '-' + (2601 + i * 3), customer: c.id, program: p.id,
    start: iso(start), end: iso(end), pax: pax, cur: cur, method: method, totalUsd: total,
    paidUsd: pay === 'paid' ? total : (pay === 'deposit' ? Math.round(total * 0.2) : 0),
    status: status, pay: pay, step: step, guide: step >= 3 ? guideFor(p) : '', created: created,
    dealOff: deal && future ? deal.off : 0
  });
}
// A few resident IDs still need a human look before departure.
BOOKINGS.filter((b) => b.cur === 'egp' && (b.status === 'confirmed' || b.status === 'pending')).slice(0, 4).forEach((b, i) => {
  const t = b.travellers[b.travellers.length > 1 ? 1 : 0];
  t.idState = i === 2 ? 'mismatch' : 'pending';
});
BOOKINGS.sort((x, y) => y.created - x.created);

export const TXS = [];
let txn = 10480;
BOOKINGS.slice().reverse().forEach((b, i) => {
  const base = { booking: b.ref, customer: b.customer, method: b.method, cur: b.cur, at: b.created + 600000 };
  const add = (o) => TXS.push(Object.assign({ id: 'TX-' + (txn++) }, base, o));
  if (b.pay === 'paid' || b.pay === 'deposit') add({ kind: 'payment', usd: b.paidUsd, status: 'succeeded' });
  if (b.pay === 'awaiting') add({ kind: 'payment', usd: Math.round(b.totalUsd * 0.2), status: 'pending' });
  if (b.pay === 'failed') add({ kind: 'payment', usd: Math.round(b.totalUsd * 0.2), status: 'failed' });
  if (b.pay === 'refunded') {
    add({ kind: 'payment', usd: Math.round(b.totalUsd * 0.2), status: 'succeeded' });
    add({ kind: 'refund', usd: Math.round(b.totalUsd * 0.2), status: i % 3 === 0 ? 'requested' : 'succeeded', at: b.created + 3 * DAY });
  }
});
[['c03', 'card', 200], ['c15', 'instapay', 150], ['c18', 'fawry', 100], ['c05', 'card', 250], ['c13', 'card', 200], ['c20', 'fawry', 50]].forEach((x, i) => {
  TXS.push({ id: 'TX-' + (txn++), kind: 'topup', booking: '', customer: x[0], method: x[1], cur: x[0] >= 'c13' && x[0] <= 'c21' ? 'egp' : 'usd', usd: x[2], status: i === 5 ? 'pending' : 'succeeded', at: NOW - int(1, 40) * DAY });
});
TXS.sort((a, b) => b.at - a.at);

const RV = {
  5: ['Every pickup was on time and our guide knew the history without reading from a script.', 'Small group, no rushing, and the photo stops were chosen by someone who actually takes photos.', 'Booked for my parents. They came back asking when they can go again.', 'The best organised trip we have done anywhere. Worth every pound.', 'Clear instructions before the trip and a WhatsApp group someone actually answered.'],
  4: ['Great overall. The lunch stop was crowded, so I would ask for an earlier slot.', 'Hotel was fine rather than special, but the itinerary itself is excellent.', 'Long drive on day two, otherwise very well run.'],
  3: ['Good guide, but we waited forty minutes for the transfer back.'],
  2: ['The cruise cabin was not the grade we paid for and it took two days to fix.']
};
const REPLIES = ['Thank you — we have passed this on to the guide team.', 'Thanks for the note on timing. We now offer an 11:30 lunch slot on this route.', 'We are sorry about the wait. The transfer company has been changed for this route.'];
export const REVIEWS = BOOKINGS.filter((b) => b.status === 'completed').slice(0, 16).map((b, i) => {
  const rating = [5, 5, 4, 5, 4, 5, 3, 5, 2, 5, 4, 5, 5, 4, 5, 4][i];
  const pool = RV[rating];
  return {
    id: 'r' + (i + 1), booking: b.ref, customer: b.customer, program: b.program, rating: rating,
    text: pool[i % pool.length], at: new Date(b.end + 'T12:00:00').getTime() + int(1, 9) * DAY, likes: int(0, 30),
    reply: rating >= 4 && i % 2 === 0 ? REPLIES[0] : (rating === 4 && i % 3 === 0 ? REPLIES[1] : ''),
    hidden: false, featured: rating === 5 && i % 3 === 0
  };
});

export const THREADS = [
  { id: 't1', customer: 'c13', booking: 'TP-EG11-2647', subject: 'Balloon add-on in Luxor', status: 'open', assignee: 's3', unread: 1, msgs: [
    { me: false, text: 'Is the balloon add-on still open for the Luxor leg?', at: 'Today 09:14' },
    { me: true, text: 'It is, and you have enough points to take it as a reward instead of paying for it.', at: 'Today 09:15' },
    { me: false, text: 'Perfect — can you add it for both of us?', at: 'Today 09:40' }] },
  { id: 't2', customer: 'c17', booking: '', subject: 'تغيير موعد الرحلة', status: 'open', assignee: 's3', unread: 2, msgs: [
    { me: false, text: 'السلام عليكم، هل يمكن تأجيل رحلة الأقصر أسبوعًا؟', at: 'Today 08:02' },
    { me: false, text: 'الحجز كان منذ ثلاثة أيام', at: 'Today 08:03' }] },
  { id: 't3', customer: 'c19', booking: '', subject: 'Fawry code not working', status: 'open', assignee: 's5', unread: 1, msgs: [
    { me: false, text: 'The Fawry outlet says the reference has expired.', at: 'Yesterday 19:22' }] },
  { id: 't4', customer: 'c02', booking: '', subject: 'Wheelchair access at Karnak', status: 'open', assignee: '', unread: 0, msgs: [
    { me: false, text: 'My father uses a wheelchair. Is Karnak manageable?', at: 'Yesterday 11:05' },
    { me: true, text: 'Most of the main axis is flat. We can arrange a private car to the east gate.', at: 'Yesterday 11:30' }] },
  { id: 't5', customer: 'c04', booking: '', subject: 'Visa on arrival', status: 'resolved', assignee: 's6', unread: 0, msgs: [
    { me: false, text: 'Can I buy the visa at Cairo airport?', at: '6 Oct 10:12' },
    { me: true, text: 'Yes, at the bank counters before passport control. 25 USD in cash.', at: '6 Oct 10:20' }] },
  { id: 't6', customer: 'c09', booking: '', subject: 'Refund status', status: 'open', assignee: 's4', unread: 0, msgs: [
    { me: false, text: 'When will the refund reach my card?', at: '5 Oct 16:40' },
    { me: true, text: 'It was approved today; banks usually take 3–5 working days.', at: '5 Oct 17:02' }] },
  { id: 't7', customer: 'c22', booking: '', subject: 'Airport pickup time', status: 'resolved', assignee: 's3', unread: 0, msgs: [
    { me: false, text: 'Our flight lands at 02:40. Is pickup still included?', at: '3 Oct 09:30' },
    { me: true, text: 'Yes, night arrivals are included. Your driver will track the flight.', at: '3 Oct 09:41' }] }
];
BOOKINGS.forEach((b) => THREADS.forEach((t) => { if (!t.booking && t.customer === b.customer && b.status !== 'completed') t.booking = b.ref; }));

export const VOUCHERS = [
  { code: 'TP-WELCOME10', kind: 'pct', value: 10, used: 214, limit: 0, expires: '2026-12-31', active: true, scope: 'all' },
  { code: 'TP-NILE250', kind: 'flat', value: 250, used: 38, limit: 100, expires: '2026-10-15', active: true, scope: 'cruise' },
  { code: 'TP-BALLOON', kind: 'addon', value: 120, used: 61, limit: 150, expires: '2026-12-31', active: true, scope: 'luxor' },
  { code: 'TP-FRIEND75', kind: 'flat', value: 75, used: 92, limit: 0, expires: '2027-02-28', active: true, scope: 'all' },
  { code: 'TP-EGYPT20', kind: 'pct', value: 20, used: 147, limit: 500, expires: '2026-11-30', active: true, scope: 'residents' },
  { code: 'TP-GROUP8', kind: 'pct', value: 8, used: 23, limit: 0, expires: '2027-06-30', active: true, scope: 'groups' },
  { code: 'TP-RAMADAN15', kind: 'pct', value: 15, used: 310, limit: 300, expires: '2026-04-01', active: false, scope: 'all' },
  { code: 'TP-SPRING05', kind: 'pct', value: 5, used: 12, limit: 0, expires: '2026-05-31', active: false, scope: 'all' }
];

export const ADMIN_DEALS = DEALS.map((d, i) => ({ id: d.id, off: d.off, seats: d.seats, sold: 6 + i * 3, endsIn: d.endsIn || 48, active: true }));

export const STAFF = [
  { id: 's1', name: 'Nadia Fawzy', role: 'owner', email: 'nadia@tourpass.eg', seen: 'Online' },
  { id: 's2', name: 'Sherif Hamdy', role: 'manager', email: 'sherif@tourpass.eg', seen: '12 min' },
  { id: 's3', name: 'Aya Mostafa', role: 'planner', email: 'aya@tourpass.eg', seen: 'Online' },
  { id: 's4', name: 'Mahmoud Reda', role: 'finance', email: 'mahmoud@tourpass.eg', seen: '1 h' },
  { id: 's5', name: 'Laila Kamel', role: 'support', email: 'laila@tourpass.eg', seen: 'Online' },
  { id: 's6', name: 'Ziad Morsy', role: 'planner', email: 'ziad@tourpass.eg', seen: 'Yesterday' }
];
export const ROLES = ['owner', 'manager', 'planner', 'finance', 'support'];
export const AREAS = ['bookings', 'payments', 'programmes', 'deals', 'customers', 'reviews', 'messages', 'team', 'settings'];
export const PERMS = {
  owner: AREAS.slice(),
  manager: ['bookings', 'payments', 'programmes', 'deals', 'customers', 'reviews', 'messages', 'team'],
  planner: ['bookings', 'programmes', 'customers', 'messages'],
  finance: ['bookings', 'payments', 'customers'],
  support: ['bookings', 'customers', 'reviews', 'messages']
};

export const MONTHS = [
  ['Nov', 'نوف', 38400, 61], ['Dec', 'ديس', 46200, 72], ['Jan', 'ينا', 31800, 49], ['Feb', 'فبر', 35600, 55],
  ['Mar', 'مار', 52300, 81], ['Apr', 'أبر', 48900, 74], ['May', 'ماي', 41200, 63], ['Jun', 'يون', 36700, 58],
  ['Jul', 'يول', 44100, 69], ['Aug', 'أغس', 58600, 90], ['Sep', 'سبت', 67300, 104], ['Oct', 'أكت', 24900, 38]
].map((m) => ({ en: m[0], ar: m[1], usd: m[2], count: m[3] }));

export const FUNNEL = [['visits', 48210], ['views', 21940], ['checkout', 3210], ['paid', 1184]];

export const BROADCASTS = [
  { id: 'b1', title: 'Nile cruise is 18% off until Friday', audience: 'all', channels: ['push', 'email'], at: NOW - 1 * DAY, reach: 4820, open: 38 },
  { id: 'b2', title: 'Your guide details are in the app', audience: 'upcoming', channels: ['push', 'sms'], at: NOW - 3 * DAY, reach: 212, open: 81 },
  { id: 'b3', title: 'أسعار خاصة للمقيمين في مصر', audience: 'residents', channels: ['push', 'sms'], at: NOW - 8 * DAY, reach: 1940, open: 46 },
  { id: 'b4', title: 'Pharaoh members: free airport fast track', audience: 'pharaoh', channels: ['email'], at: NOW - 15 * DAY, reach: 186, open: 64 },
  { id: 'b5', title: 'Autumn in Aswan — new dates', audience: 'all', channels: ['email'], at: NOW + 2 * DAY, reach: 0, open: 0, scheduled: true }
];

export const TIERS = [
  { id: 'explorer', en: 'Explorer', ar: 'المستكشف', from: 0, earn: 5 },
  { id: 'nile', en: 'Nile', ar: 'النيل', from: 2500, earn: 8 },
  { id: 'pharaoh', en: 'Pharaoh', ar: 'الفرعون', from: 6000, earn: 12 }
];
export const REWARDS = [
  { id: 'r50', en: '$50 off any booking', ar: '٥٠ دولارًا على أي حجز', pts: 1000, hours: 72, taken: 412, active: true },
  { id: 'r120', en: '$120 off a package', ar: '١٢٠ دولارًا على باقة', pts: 2000, hours: 48, taken: 168, active: true },
  { id: 'rballoon', en: 'Balloon ride in Luxor', ar: 'رحلة بالون في الأقصر', pts: 3500, hours: 120, taken: 74, active: true },
  { id: 'rnight', en: 'Extra hotel night', ar: 'ليلة فندقية إضافية', pts: 5000, hours: 168, taken: 29, active: true }
];

export const SETTINGS = {
  company: 'TourPass Egypt', phone: '+20 2 2735 0100', email: 'help@tourpass.eg',
  usdEgp: 48.6, usdEur: 0.92, residentPct: 35, depositPct: 20, changeHours: 24, selfServe: true, balanceDays: 14,
  methods: { card: true, wallet: true, instapay: true, mwallet: true, fawry: true, bank: true, cash: true },
  langs: { en: true, ar: true, es: true, de: true, fr: true },
  alerts: { newBooking: true, payment: true, review: true, message: true }
};

export const AUDIT = [
  { who: 's4', what: 'Confirmed a Fawry payment', target: 'TP-LUXA-2632', at: NOW - 2 * 3600000 },
  { who: 's3', what: 'Assigned a guide', target: 'TP-EG11-2647', at: NOW - 5 * 3600000 },
  { who: 's2', what: 'Published a deal', target: 'Nile cruise −18%', at: NOW - 26 * 3600000 },
  { who: 's5', what: 'Replied to a review', target: 'Blue Hole day', at: NOW - 30 * 3600000 },
  { who: 's1', what: 'Changed the resident discount', target: '35%', at: NOW - 4 * DAY },
  { who: 's4', what: 'Approved a refund', target: 'TP-ABUS-2617', at: NOW - 5 * DAY }
];
