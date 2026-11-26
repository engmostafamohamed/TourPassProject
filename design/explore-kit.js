// explore-kit.js — the city guide shared by the Website (TpExplore) and the AI chat (TpAi).
//
// A city's places to visit: first the team's own places (tour-places.js, with their
// photos), then the places Claude suggests for that city and the visitor's interests,
// each with a time to allow, opening hours, a tip and the best time to go. Every place
// has links to look it up (Google Maps and Wikipedia, plus any sources the team saved),
// a text to read aloud, and can go into the visitor's trip: the picks are kept for this
// visit (sessionStorage) and shared by the guide and the chat, and become a trip plan
// in the chat's format (trip-ai.js) to send to the App or to the team.
//
// Claude cannot browse from the page, so it never writes links: the links are built from
// the place's name and always open a search or the article. Its suggestions are marked as
// such, with a reminder to check times before going. Answers are kept in this browser for
// two weeks, so a city asked again opens at once and costs nothing.
import { PLACES } from './tour-places.js';
import { CITIES } from './tour-data.js';

export const INTERESTS = ['history', 'family', 'nature', 'food', 'night', 'hidden'];
const KINDS = ['temple', 'tomb', 'museum', 'mosque', 'church', 'market', 'nature', 'beach', 'dive', 'desert', 'garden', 'landmark', 'neighbourhood', 'food', 'night', 'boat'];

export const STR = {
  en: {
    title: 'Explore a city', kicker: 'AI city guide', head: 'What to see in {c}', sub: 'Pick a city and what you enjoy. We show the places worth your time; add the ones you like and we build the trip.',
    city: 'City', interests: 'You enjoy', optional: 'optional',
    int_history: 'History & temples', int_family: 'With children', int_nature: 'Nature & sea', int_food: 'Food & markets', int_night: 'Evenings out', int_hidden: 'Hidden gems',
    show: 'Show places', update: 'Update the places', loading: 'Finding the best places in {c}…',
    read: 'Read more', less: 'Show less', listen: 'Listen', stop: 'Stop', sources: 'Sources', add: 'Add to my trip', added: 'In my trip', ask: 'Ask the AI',
    tip: 'Tip', open: 'Opening hours', best: 'Best time', time: 'Allow',
    ours: 'In our guide', ai: 'AI suggestion', aiNote: 'Suggested by AI: check opening times before you go.',
    maps: 'Google Maps', wiki: 'Wikipedia', search: 'Search the web',
    trayN: '{n} in your trip', build: 'Build my trip', clear: 'Clear',
    none: 'No places for this city yet.', libOnly: 'These are the places in our guide. More suggestions from the AI are not available right now.',
    both: 'Our guide first, then more ideas from the AI.', cached: 'Saved from your last search.',
    intro: 'Places worth your time in {c}.', chatAsk: 'Places to visit in {c}', chatAskInt: 'Places to visit in {c} ({i})',
    planReply: 'Here is a trip with the places you picked. Send it to the App to book it, or to our team to tailor it.',
    askAbout: 'Tell me more about {p} in {c}: is it worth it, and how long should I stay?',
    sights: 'Your places', pickCity: 'Choose a city', retry: 'Try again'
  },
  ar: {
    title: 'اكتشف مدينة', kicker: 'دليل المدن بالذكاء الاصطناعي', head: 'ماذا تزور في {c}', sub: 'اختر مدينة وما تحبه، ونعرض لك الأماكن التي تستحق وقتك؛ أضف ما يعجبك ونبني لك الرحلة.',
    city: 'المدينة', interests: 'تحب', optional: 'اختياري',
    int_history: 'التاريخ والمعابد', int_family: 'مع الأطفال', int_nature: 'الطبيعة والبحر', int_food: 'الأكل والأسواق', int_night: 'السهر', int_hidden: 'أماكن غير معروفة',
    show: 'اعرض الأماكن', update: 'حدّث الأماكن', loading: 'نبحث عن أفضل الأماكن في {c}…',
    read: 'اقرأ المزيد', less: 'أقل', listen: 'استمع', stop: 'إيقاف', sources: 'المصادر', add: 'أضف لرحلتي', added: 'في رحلتي', ask: 'اسأل الـ AI',
    tip: 'نصيحة', open: 'مواعيد الفتح', best: 'أفضل وقت', time: 'المدة',
    ours: 'من دليلنا', ai: 'اقتراح الـ AI', aiNote: 'اقتراح من الـ AI: تأكد من مواعيد الفتح قبل الذهاب.',
    maps: 'خرائط Google', wiki: 'ويكيبيديا', search: 'ابحث على الإنترنت',
    trayN: '{n} في رحلتك', build: 'اعمل رحلتي', clear: 'مسح',
    none: 'لا توجد أماكن لهذه المدينة بعد.', libOnly: 'هذه أماكن دليلنا. اقتراحات الـ AI الإضافية غير متاحة الآن.',
    both: 'أماكن دليلنا أولًا، ثم أفكار أكثر من الـ AI.', cached: 'محفوظة من بحثك السابق.',
    intro: 'أماكن تستحق وقتك في {c}.', chatAsk: 'أماكن للزيارة في {c}', chatAskInt: 'أماكن للزيارة في {c} ({i})',
    planReply: 'هذه رحلة بالأماكن التي اخترتها. أرسلها إلى التطبيق لتحجزها، أو إلى فريقنا ليعدّلها لك.',
    askAbout: 'أخبرني المزيد عن {p} في {c}: هل يستحق الزيارة، وكم أبقى هناك؟',
    sights: 'أماكنك', pickCity: 'اختر مدينة', retry: 'حاول مرة أخرى'
  }
};
export function S(lang) { return STR[lang === 'ar' ? 'ar' : 'en']; }
const AR_D = '٠١٢٣٤٥٦٧٨٩';
const arNum = (v) => String(v).replace(/\d/g, (d) => AR_D.charAt(+d)).replace(/\./g, '٫');
// "3 places" / "٣ أماكن"
export function countPlaces(n, lang) {
  if (lang !== 'ar') return n + (n === 1 ? ' place' : ' places');
  if (n === 1) return 'مكان واحد';
  if (n === 2) return 'مكانان';
  return arNum(n) + (n % 100 >= 3 && n % 100 <= 10 ? ' أماكن' : ' مكانًا');
}
// hours to allow: "2 hrs" / "ساعتان"
export function hoursLabel(h, lang) {
  h = Number(h) || 0;
  if (!(h > 0)) return '';
  if (lang === 'ar') {
    if (h === 1) return 'ساعة';
    if (h === 2) return 'ساعتان';
    if (h >= 3 && h <= 10 && h % 1 === 0) return arNum(h) + ' ساعات';
    return arNum(h) + ' ساعة';
  }
  return h === 1 ? '1 hr' : h + ' hrs';
}
export function cityList() { return CITIES; }
export function cityOf(id) { return CITIES.filter((c) => c.id === id)[0] || { id: id, en: id, ar: id }; }
export function cityName(id, lang) { const c = cityOf(id); return lang === 'ar' ? c.ar : c.en; }
const str = (v, n) => String(v === undefined || v === null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n || 300);
const norm = (t) => String(t || '').toLowerCase().replace(/^the\s+/, '').replace(/[^a-z0-9؀-ۿ]+/g, '');
const slug = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'place';

// ---- the team's own places ----
export function libraryFor(city, lang) {
  return PLACES.filter((p) => p.city === city).map((p) => {
    const t = (lang === 'ar' ? p.ar : p.en) || p.en || {};
    return { key: city + ':' + p.id, id: p.id, city: city, lib: true, name: t.name || p.en.name, nameEn: p.en.name, kicker: t.kicker || '', body: t.body || '', tip: t.tip || '',
      time: parseFloat(p.hours) || 0, hours: p.open || '', best: '', kind: 'landmark', tags: [], sources: (p.sources || []).filter((x) => x && /^https?:\/\//.test(x.url || '')) };
  });
}

// ---- Claude ----
const LANG = { ar: 'Arabic', en: 'English', de: 'German', fr: 'French', es: 'Spanish', it: 'Italian' };
export function prompt(o) {
  const c = cityOf(o.city), lib = libraryFor(o.city, 'en');
  const L = [];
  L.push('You are the city guide on the website of TourPass, a tour operator in Egypt.');
  L.push('List the 8 places most worth a traveller\'s time in ' + c.en + ', Egypt' + ((o.interests || []).length ? ', for a traveller who enjoys: ' + o.interests.join(', ') : '') + '.');
  if (lib.length) L.push('These are already shown from our own guide, so do not repeat them: ' + lib.map((x) => x.nameEn).join('; ') + '.');
  L.push('Write every text in ' + (LANG[o.lang] || 'English') + ', except "name_en", which is the usual English name.');
  L.push('Be accurate. Opening hours change: give the usual hours only when you are confident, otherwise "". Never write links or prices.');
  L.push('Return only JSON: {"intro": "<one sentence about the city for this traveller>", "places": [{"name": "", "name_en": "", "kind": "' + KINDS.join('|') + '", "kicker": "<era or type, up to 6 words>", "body": "<2 or 3 sentences: what it is and why go>", "tip": "<one practical tip>", "time": <hours to allow, a number>, "best": "<best time of day or year, a few words>", "hours": "<usual opening hours or \'\'>", "tags": ["' + INTERESTS.join('|') + '"]}]}');
  return L.join('\n');
}
function clean(r, o) {
  const lib = libraryFor(o.city, 'en').map((x) => norm(x.nameEn));
  const seen = {};
  const list = (r && Array.isArray(r.places) ? r.places : []).map((p) => {
    const nameEn = str(p && (p.name_en || p.name), 90), name = str(p && p.name, 90) || nameEn;
    if (!name || !nameEn) return null;
    const n = norm(nameEn);
    if (!n || seen[n] || lib.some((x) => x === n || (x.length > 5 && n.indexOf(x) > -1) || (n.length > 5 && x.indexOf(n) > -1))) return null;
    seen[n] = 1;
    const time = Math.round(Math.max(0, Math.min(12, Number(p.time) || 0)) * 2) / 2;
    return { key: o.city + ':ai-' + slug(nameEn), id: '', city: o.city, lib: false, name: name, nameEn: nameEn, kicker: str(p.kicker, 80), body: str(p.body, 600), tip: str(p.tip, 240),
      time: time, hours: str(p.hours, 60), best: str(p.best, 60), kind: KINDS.indexOf(str(p.kind, 20)) > -1 ? str(p.kind, 20) : 'landmark',
      tags: (Array.isArray(p.tags) ? p.tags : []).filter((t) => INTERESTS.indexOf(t) > -1).slice(0, 4), sources: [] };
  }).filter(Boolean).slice(0, 10);
  return { intro: str(r && r.intro, 300), list: list };
}
const CKEY = 'tp-ex-v1', CDAYS = 14 * 86400000;
function ckey(o) { return [o.city, o.lang, (o.interests || []).slice().sort().join('+')].join('|'); }
function cget(o) {
  try { const all = JSON.parse(window.localStorage.getItem(CKEY) || '{}'), v = all[ckey(o)]; return v && Date.now() - v.at < CDAYS ? v : null; } catch (e) { return null; }
}
function cput(o, v) {
  try {
    const all = JSON.parse(window.localStorage.getItem(CKEY) || '{}');
    all[ckey(o)] = Object.assign({ at: Date.now() }, v);
    const keys = Object.keys(all).sort((a, b) => all[b].at - all[a].at);
    keys.slice(30).forEach((k) => { delete all[k]; });
    window.localStorage.setItem(CKEY, JSON.stringify(all));
  } catch (e) {}
}
// The places for a city. o: { city, lang, interests, sample (the page's Claude or null), signal, fresh }.
// Resolves { intro, list, src: 'both' | 'library', cached, code }; rejects only {code:'cancelled'}.
export function explore(o) {
  const lib = libraryFor(o.city, o.lang), byTag = (l) => sortFor(l, o.interests);
  const hit = !o.fresh && cget(o);
  if (hit) return Promise.resolve({ intro: hit.intro || '', list: byTag(lib).concat(byTag(hit.list || [])), src: 'both', cached: true });
  if (!o.sample || typeof o.sample.json !== 'function') return Promise.resolve({ intro: '', list: byTag(lib), src: 'library', code: 'unavailable' });
  const opts = { modelTier: 'default' };
  if (o.signal) opts.signal = o.signal;
  return o.sample.json(prompt(o), opts).then((r) => {
    const c = clean(r, o);
    if (!c.list.length) return { intro: '', list: byTag(lib), src: 'library', code: 'empty' };
    cput(o, c);
    return { intro: c.intro, list: byTag(lib).concat(byTag(c.list)), src: 'both' };
  }, (e) => {
    const code = (e && e.code) || 'upstream_error';
    if (code === 'cancelled') throw { code: code };
    return { intro: '', list: byTag(lib), src: 'library', code: code };
  });
}
// the places that match more of the interests first (the order is otherwise kept)
function sortFor(list, ints) {
  if (!(ints || []).length) return list;
  return list.map((p, i) => ({ p: p, i: i, n: (p.tags || []).filter((t) => ints.indexOf(t) > -1).length })).sort((a, b) => b.n - a.n || a.i - b.i).map((x) => x.p);
}

// ---- links: searches that always open, never written by the AI ----
export function links(p, lang) {
  const c = cityOf(p.city), q = (t) => encodeURIComponent(t);
  const L = S(lang);
  const out = [
    { label: L.maps, url: 'https://www.google.com/maps/search/?api=1&query=' + q(p.nameEn + ', ' + c.en + ', Egypt'), kind: 'maps' },
    { label: L.wiki, url: 'https://' + (lang === 'ar' ? 'ar' : 'en') + '.wikipedia.org/w/index.php?search=' + q(lang === 'ar' ? p.name : p.nameEn), kind: 'wiki' }
  ];
  (p.sources || []).forEach((x) => out.push({ label: str(x.label, 40) || x.url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0], url: x.url, kind: 'own' }));
  return out;
}
// what is read aloud
export function speech(p, lang) {
  const L = S(lang);
  return [p.name + '.', p.kicker ? p.kicker + '.' : '', p.body, p.tip ? L.tip + ': ' + p.tip : '', p.hours ? L.open + ': ' + p.hours : ''].filter(Boolean).join(' ');
}

// ---- the visitor's picks, for this visit, shared by the guide and the chat ----
const PKEY = 'tp-ex-pick';
let PMEM = [];
const lite = (p) => ({ key: p.key, id: p.id || '', city: p.city, lib: !!p.lib, name: p.name, nameEn: p.nameEn, time: p.time || 0 });
export const picks = {
  get() { try { const v = JSON.parse(window.sessionStorage.getItem(PKEY) || 'null'); if (Array.isArray(v)) return v; } catch (e) {} return PMEM.slice(); },
  save(l) { PMEM = l.slice(0, 20); try { window.sessionStorage.setItem(PKEY, JSON.stringify(PMEM)); } catch (e) {} try { window.dispatchEvent(new CustomEvent('tp-ex-pick', { detail: { n: PMEM.length } })); } catch (e) {} },
  has(key) { return picks.get().some((x) => x.key === key); },
  toggle(p) { const l = picks.get(); picks.save(l.some((x) => x.key === p.key) ? l.filter((x) => x.key !== p.key) : l.concat([lite(p)])); },
  clear() { picks.save([]); },
  on(fn) { const h = () => fn(picks.get()); window.addEventListener('tp-ex-pick', h); return () => window.removeEventListener('tp-ex-pick', h); }
};

// ---- a trip from the picks, in the chat's plan format (trip-ai.js) ----
// One stop per city in the order picked; about six hours of visits a day; the team's own
// places go in `places` (ids), the others in `sights` (names, as the visitor read them).
export function planOf(list) {
  const order = [], by = {};
  (list || []).forEach((p) => { if (!by[p.city]) { by[p.city] = []; order.push(p.city); } by[p.city].push(p); });
  if (!order.length) return null;
  const far = ['luxor', 'aswan', 'hurghada', 'sharm', 'dahab', 'marsa', 'siwa'];
  const cities = order.map((c) => {
    const L = by[c], hrs = L.reduce((a, p) => a + (Number(p.time) || 2), 0);
    return { id: c, nights: Math.max(1, Math.min(14, Math.ceil(hrs / 6))), places: L.filter((p) => p.lib && p.id).map((p) => p.id), sights: L.filter((p) => !(p.lib && p.id)).map((p) => p.name) };
  });
  const nights = cities.reduce((a, c) => a + c.nights, 0);
  const flight = order.some((c) => far.indexOf(c) > -1) && order.some((c) => far.indexOf(c) < 0) && nights <= 8;
  return { title: '', cities: cities, days: Math.max(2, nights + 1), pax: 2, hotel: 4, transport: flight ? 'flight' : 'car', meals: 'half', from: 'explore' };
}

// ---- how a place looks without a photo ----
const TONE = { temple: '#F3E3C3', tomb: '#EADBC8', museum: '#E1E4F2', mosque: '#DDEBE6', church: '#E8E1F1', market: '#F6DCC9', nature: '#D7EED9', beach: '#CFEAF2', dive: '#C9E3F4',
  desert: '#F1E2C6', garden: '#DCEFD0', landmark: '#E5E8EC', neighbourhood: '#ECE3DA', food: '#F7DDD2', night: '#D9D9EE', boat: '#D3E7F0' };
const ICON = {
  temple: 'M3 21h18M5 21V10M9 21V10M15 21V10M19 21V10M2 10l10-6 10 6',
  tomb: 'M4 21V11a8 8 0 0 1 16 0v10M4 21h16M9 21v-6h6v6',
  museum: 'M3 21h18M4 10h16M12 3 3 8h18zM6 10v8M10 10v8M14 10v8M18 10v8',
  mosque: 'M4 21V12a8 8 0 0 1 16 0v9M2 21h20M12 4V2M9 21v-4a3 3 0 0 1 6 0v4',
  church: 'M12 2v6M9 5h6M6 21V12l6-4 6 4v9M3 21h18',
  market: 'M4 7h16l-1 4a3 3 0 0 1-6 0 3 3 0 0 1-6 0L4 7zM5 11v10h14V11M4 7l2-4h12l2 4',
  nature: 'M12 22V12M12 12c-4 0-7-3-7-7 4 0 7 3 7 7zm0 0c4 0 7-3 7-7-4 0-7 3-7 7z',
  beach: 'M2 20c2-1 4-1 6 0s4 1 6 0 4-1 6 0M12 4a7 7 0 0 1 7 7H5a7 7 0 0 1 7-7zM12 11v7',
  dive: 'M2 12c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0M2 17c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0M12 3v5',
  desert: 'M2 20h20M4 20c2-5 5-8 8-8s6 3 8 8M17 5a2 2 0 1 0 0 .1',
  garden: 'M12 21V9M7 13c-3 0-4-3-4-5 3 0 5 2 5 5M17 13c3 0 4-3 4-5-3 0-5 2-5 5M12 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  landmark: 'M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  neighbourhood: 'M3 21V9l6-4 6 4v12M15 21V12l6-3v12M3 21h18M7 21v-4h4v4',
  food: 'M7 2v9M4 2v5a3 3 0 0 0 6 0V2M7 11v11M17 2c-2 2-3 5-3 8h3v12',
  night: 'M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z',
  boat: 'M3 17l2 4h14l2-4H3zM12 3v14M12 4l6 9h-6'
};
export function look(p) { const k = ICON[p.kind] ? p.kind : 'landmark'; return { tone: TONE[k], icon: ICON[k] }; }
