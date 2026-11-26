// Checkout rules shared by the Booking page and the client App: the order the
// ways to pay are offered in, card brands, Egyptian wallet numbers, InstaPay
// addresses, Fawry reference codes, and the demo cards that show each outcome.

// Tiered for Egypt: InstaPay settles fastest, cards are the trusted default,
// mobile wallets serve cash-first travellers, Fawry is the cash fallback.
export const ORDER = ['instapay', 'card', 'mwallet', 'fawry'];
// Offered under "Other ways to pay" when switched on in Admin → Settings.
export const OTHER = ['wallet', 'bank', 'cash'];
// Paid in Egyptian pounds whatever currency the trip is priced in.
export const LOCAL = ['instapay', 'mwallet', 'fawry'];

export function digits(v) { return String(v === undefined || v === null ? '' : v).replace(/\D/g, ''); }

// ---------- cards ----------
export const BRANDS = [
  { id: 'visa', label: 'VISA' },
  { id: 'mastercard', label: 'Mastercard' },
  { id: 'meeza', label: 'Meeza' }
];
// Read from the first digits, so the brand shows while the number is typed.
export function cardBrand(num) {
  const d = digits(num);
  if (/^(5078|9818)/.test(d)) return 'meeza';
  if (/^4/.test(d)) return 'visa';
  if (/^(5[1-5]|2(2[2-9]|[3-6]\d|7[01]|720))/.test(d)) return 'mastercard';
  return '';
}
export function formatCard(v) { return digits(v).slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 '); }
export function luhn(d) {
  let sum = 0, alt = false;
  for (let i = d.length - 1; i >= 0; i--) {
    let n = Number(d[i]);
    if (alt) { n *= 2; if (n > 9) n -= 9; }
    sum += n; alt = !alt;
  }
  return d.length > 0 && sum % 10 === 0;
}
export function cardOk(num) { const d = digits(num); return d.length === 16 && luhn(d); }
// mm, yy as typed; now: the demo clock (ms). A card is good through the end of its month.
export function expiryOk(mm, yy, now) {
  const m = Number(digits(mm)), y = Number(digits(yy));
  if (!(m >= 1 && m <= 12) || digits(yy).length !== 2) return false;
  const t = new Date(now || Date.now());
  const cy = t.getFullYear() % 100, cm = t.getMonth() + 1;
  return y > cy || (y === cy && m >= cm);
}
export function cvcOk(v) { return /^\d{3,4}$/.test(digits(v)); }
export function last4(num) { return digits(num).slice(-4); }

// ---------- mobile wallets (Vodafone Cash, Etisalat Cash, Orange Cash, WE Pay) ----------
export const WALLETS = [
  { id: 'vodafone', prefix: '010', en: 'Vodafone Cash', ar: 'فودافون كاش' },
  { id: 'etisalat', prefix: '011', en: 'Etisalat Cash', ar: 'اتصالات كاش' },
  { id: 'orange', prefix: '012', en: 'Orange Cash', ar: 'أورنج كاش' },
  { id: 'we', prefix: '015', en: 'WE Pay', ar: 'وي باي' }
];
// 11 digits starting 010, 011, 012 or 015 (a leading +20 or 20 is dropped).
export function walletNumber(v) {
  let d = digits(v);
  if (d.indexOf('20') === 0 && d.length > 11) d = d.slice(2);
  if (d.length === 10 && d.charAt(0) === '1') d = '0' + d;
  return d.slice(0, 11);
}
export function walletOk(v) { return /^01[0125]\d{8}$/.test(walletNumber(v)); }
export function walletOf(v) {
  const d = walletNumber(v);
  return WALLETS.filter((w) => d.indexOf(w.prefix) === 0)[0] || null;
}
export function formatWallet(v) {
  const d = digits(v).slice(0, 11);
  return [d.slice(0, 3), d.slice(3, 7), d.slice(7, 11)].filter(Boolean).join(' ');
}

// ---------- InstaPay: an instant payment address or a registered mobile ----------
export function ipaOk(v) {
  const t = String(v || '').trim().toLowerCase();
  return /^[a-z0-9._-]{2,}@instapay$/.test(t) || walletOk(t);
}
export const COLLECT_SECONDS = 120;

// ---------- Fawry ----------
export function fawryCode() { return String(Math.floor(100000000 + Math.random() * 899999999)); }
export function formatFawry(c) { return digits(c).replace(/(\d{3})(?=\d)/g, '$1 '); }
export const FAWRY_HOURS = 48;

// ---------- demo outcomes ----------
// Test numbers that show each result. Anything else succeeds.
export const TEST = {
  cards: [['4242 4242 4242 4242', 'visa'], ['5555 5555 5555 4444', 'mastercard'], ['5078 0312 3456 7890', 'meeza']],
  funds: '4000000000009995', timeout: '4000000000000119', declined: '4000000000000002', badOtp: '000000'
};
// Why a payment did not go through, or '' when it did.
export function cardOutcome(num) {
  const d = digits(num);
  if (d === TEST.declined) return 'declined';
  if (d === TEST.funds) return 'funds';
  if (d === TEST.timeout) return 'timeout';
  return '';
}
export function walletOutcome(num) { return /0000$/.test(walletNumber(num)) ? 'funds' : ''; }
export function ipaOutcome(v) {
  const t = String(v || '').trim().toLowerCase();
  if (t.indexOf('decline') === 0) return 'rejected';
  if (t.indexOf('wait') === 0) return 'never';
  return '';
}
export function mask(v) { const d = digits(v); return d.length > 4 ? '•••• ' + d.slice(-4) : d; }
