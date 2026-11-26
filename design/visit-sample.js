// visit-sample.js — sample traffic for Admin → Visitors and Campaigns.
// The dashboards show it with a "Sample data" label, beside the site's real visits,
// so they read like a working business while real traffic builds up. Nothing here is
// saved: the same calendar day always makes the same sessions (seeded), relative to
// the demo clock. Sample IP lookups are shown as IP-located (geo: 'ip'), which is what a
// server would record; real visits here are located by time zone (geo: 'tz').

import { planPrice } from './trip-ai.js';

const DAY = 86400000;
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function pickW(r, w) {
  const ks = Object.keys(w);
  let tot = 0;
  ks.forEach((k) => { tot += w[k]; });
  let x = r() * tot;
  for (let i = 0; i < ks.length; i++) { x -= w[ks[i]]; if (x <= 0) return ks[i]; }
  return ks[ks.length - 1];
}

// Country → [weight, { city: [weight, tz] }, languages {tag: weight}]
const GEO = {
  GB: [18, { London: [50, 'Europe/London'], Manchester: [15, 'Europe/London'], Birmingham: [10, 'Europe/London'], Edinburgh: [8, 'Europe/London'], Bristol: [7, 'Europe/London'], Leeds: [5, 'Europe/London'], Glasgow: [5, 'Europe/London'] }, { 'en-GB': 1 }],
  EG: [16, { Cairo: [55, 'Africa/Cairo'], Alexandria: [15, 'Africa/Cairo'], Giza: [12, 'Africa/Cairo'], Hurghada: [6, 'Africa/Cairo'], Mansoura: [6, 'Africa/Cairo'], Luxor: [3, 'Africa/Cairo'], Aswan: [3, 'Africa/Cairo'] }, { 'ar-EG': 7, 'en-US': 3 }],
  DE: [13, { Berlin: [25, 'Europe/Berlin'], Munich: [20, 'Europe/Berlin'], Hamburg: [15, 'Europe/Berlin'], Frankfurt: [12, 'Europe/Berlin'], Cologne: [10, 'Europe/Berlin'], Stuttgart: [8, 'Europe/Berlin'], 'Düsseldorf': [6, 'Europe/Berlin'] }, { 'de-DE': 8, 'en-GB': 2 }],
  US: [12, { 'New York': [25, 'America/New_York'], 'Los Angeles': [15, 'America/Los_Angeles'], Chicago: [10, 'America/Chicago'], Houston: [8, 'America/Chicago'], Miami: [10, 'America/New_York'], 'San Francisco': [8, 'America/Los_Angeles'], Boston: [8, 'America/New_York'], Seattle: [6, 'America/Los_Angeles'], Washington: [10, 'America/New_York'] }, { 'en-US': 1 }],
  IT: [9, { Rome: [30, 'Europe/Rome'], Milan: [30, 'Europe/Rome'], Naples: [12, 'Europe/Rome'], Turin: [10, 'Europe/Rome'], Florence: [10, 'Europe/Rome'], Bologna: [8, 'Europe/Rome'] }, { 'it-IT': 9, 'en-GB': 1 }],
  FR: [7, { Paris: [50, 'Europe/Paris'], Lyon: [15, 'Europe/Paris'], Marseille: [12, 'Europe/Paris'], Toulouse: [8, 'Europe/Paris'], Nice: [8, 'Europe/Paris'], Bordeaux: [7, 'Europe/Paris'] }, { 'fr-FR': 1 }],
  SA: [6, { Riyadh: [45, 'Asia/Riyadh'], Jeddah: [35, 'Asia/Riyadh'], Dammam: [12, 'Asia/Riyadh'], Mecca: [8, 'Asia/Riyadh'] }, { 'ar-SA': 8, 'en-US': 2 }],
  AE: [5, { Dubai: [60, 'Asia/Dubai'], 'Abu Dhabi': [30, 'Asia/Dubai'], Sharjah: [10, 'Asia/Dubai'] }, { 'ar-AE': 5, 'en-GB': 5 }],
  ES: [4, { Madrid: [45, 'Europe/Madrid'], Barcelona: [40, 'Europe/Madrid'], Valencia: [15, 'Europe/Madrid'] }, { 'es-ES': 1 }],
  NL: [3, { Amsterdam: [55, 'Europe/Amsterdam'], Rotterdam: [25, 'Europe/Amsterdam'], Utrecht: [20, 'Europe/Amsterdam'] }, { 'nl-NL': 7, 'en-GB': 3 }],
  JP: [2, { Tokyo: [60, 'Asia/Tokyo'], Osaka: [25, 'Asia/Tokyo'], Kyoto: [15, 'Asia/Tokyo'] }, { 'ja-JP': 1 }],
  KR: [1, { Seoul: [80, 'Asia/Seoul'], Busan: [20, 'Asia/Seoul'] }, { 'ko-KR': 1 }],
  IE: [2, { Dublin: [80, 'Europe/Dublin'], Cork: [20, 'Europe/Dublin'] }, { 'en-IE': 1 }],
  CA: [2, { Toronto: [50, 'America/Toronto'], Vancouver: [25, 'America/Vancouver'], Montreal: [25, 'America/Toronto'] }, { 'en-CA': 7, 'fr-CA': 3 }]
};
const CC_W = {};
Object.keys(GEO).forEach((k) => { CC_W[k] = GEO[k][0]; });
// City names in Arabic, for the Admin in Arabic.
export const CITY_AR = {
  London: 'لندن', Manchester: 'مانشستر', Birmingham: 'برمنغهام', Edinburgh: 'إدنبرة', Bristol: 'بريستول', Leeds: 'ليدز', Glasgow: 'غلاسكو',
  Cairo: 'القاهرة', Alexandria: 'الإسكندرية', Giza: 'الجيزة', Hurghada: 'الغردقة', Mansoura: 'المنصورة', Luxor: 'الأقصر', Aswan: 'أسوان',
  Berlin: 'برلين', Munich: 'ميونخ', Hamburg: 'هامبورغ', Frankfurt: 'فرانكفورت', Cologne: 'كولونيا', Stuttgart: 'شتوتغارت', 'Düsseldorf': 'دوسلدورف',
  'New York': 'نيويورك', 'Los Angeles': 'لوس أنجلوس', Chicago: 'شيكاغو', Houston: 'هيوستن', Miami: 'ميامي', 'San Francisco': 'سان فرانسيسكو', Boston: 'بوسطن', Seattle: 'سياتل', Washington: 'واشنطن',
  Rome: 'روما', Milan: 'ميلانو', Naples: 'نابولي', Turin: 'تورينو', Florence: 'فلورنسا', Bologna: 'بولونيا',
  Paris: 'باريس', Lyon: 'ليون', Marseille: 'مرسيليا', Toulouse: 'تولوز', Nice: 'نيس', Bordeaux: 'بوردو',
  Riyadh: 'الرياض', Jeddah: 'جدة', Dammam: 'الدمام', Mecca: 'مكة', Dubai: 'دبي', 'Abu Dhabi': 'أبوظبي', Sharjah: 'الشارقة',
  Madrid: 'مدريد', Barcelona: 'برشلونة', Valencia: 'فالنسيا', Amsterdam: 'أمستردام', Rotterdam: 'روتردام', Utrecht: 'أوترخت',
  Tokyo: 'طوكيو', Osaka: 'أوساكا', Kyoto: 'كيوتو', Seoul: 'سول', Busan: 'بوسان', Dublin: 'دبلن', Cork: 'كورك',
  Toronto: 'تورنتو', Vancouver: 'فانكوفر', Montreal: 'مونتريال', Kiev: 'كييف', Kyiv: 'كييف', Istanbul: 'إسطنبول', Moscow: 'موسكو', Kuwait: 'الكويت', Qatar: 'قطر',
  Bahrain: 'البحرين', Muscat: 'مسقط', Amman: 'عمّان', Beirut: 'بيروت', Baghdad: 'بغداد', Casablanca: 'الدار البيضاء', Tunis: 'تونس', Algiers: 'الجزائر', Khartoum: 'الخرطوم',
  Sydney: 'سيدني', Melbourne: 'ملبورن', Vienna: 'فيينا', Zurich: 'زيورخ', Brussels: 'بروكسل', Stockholm: 'ستوكهولم', Oslo: 'أوسلو', Copenhagen: 'كوبنهاغن', Lisbon: 'لشبونة',
  Athens: 'أثينا', Warsaw: 'وارسو', Prague: 'براغ', Budapest: 'بودابست', Helsinki: 'هلسنكي', Shanghai: 'شنغهاي', Singapore: 'سنغافورة', Kolkata: 'كولكاتا', Karachi: 'كراتشي'
};
const SRC_W = { google: 34, direct: 24, instagram: 9, facebook: 8, whatsapp: 6, tiktok: 5, email: 4, referral: 3, youtube: 2, agent: 5 };
const MED = { google: 'organic', instagram: 'social', facebook: 'social', tiktok: 'social', youtube: 'social', whatsapp: 'chat', email: 'newsletter', referral: 'referral', agent: 'affiliate', direct: '' };
const REFS = ['tripadvisor.com', 'lonelyplanet.com', 'reddit.com', 'travelblog.org'];
const PAGES = ['programs', 'destinations', 'about', 'faq', 'contact', 'blog', 'guides'];
const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

// Sample campaigns (read-only on the dashboard; "Duplicate" makes a real one from them).
// Dates are days relative to the demo clock's today.
export function sampleCampaigns(base) {
  const d0 = Math.floor(base / DAY) * DAY;
  const iso = (n) => { const d = new Date(d0 + n * DAY); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  return [
    { id: 'smp-winter-nile', sample: true, name: 'Winter on the Nile', slug: 'winter-nile', objective: 'bookings', status: 'active', channels: ['facebook', 'instagram'],
      promote: { kind: 'program', id: 'cruise' }, landing: 'program/cruise', code: '', budget: { kind: 'daily', usd: 45 }, start: iso(-26), end: iso(20),
      audience: { countries: ['GB', 'DE', 'IT', 'US'], langs: ['en', 'de', 'it'], age: [30, 65], interests: 'Ancient Egypt, river cruises, luxury travel', retarget: ['visitors'] },
      creative: { headline: 'Four nights on the Nile, Luxor to Aswan', text: 'Temples by day, a sundeck by night. Small groups, Egyptologist guides, everything arranged.', cta: 'book', image: 'cruise' }, created: base - 30 * DAY },
    { id: 'smp-red-sea', sample: true, name: 'Red Sea diving days', slug: 'red-sea-dive', objective: 'traffic', status: 'active', channels: ['tiktok', 'instagram'],
      promote: { kind: 'program', id: 'rasmohammed' }, landing: 'program/rasmohammed', code: '', budget: { kind: 'daily', usd: 25 }, start: iso(-18), end: iso(12),
      audience: { countries: ['EG', 'SA', 'AE', 'DE'], langs: ['ar', 'en', 'de'], age: [21, 40], interests: 'Diving, snorkelling, beaches', retarget: [] },
      creative: { headline: 'Coral walls at Ras Mohammed', text: 'A full day on the reef: two dives or snorkels, lunch on board, back by sunset.', cta: 'learn', image: 'rasmohammed' }, created: base - 20 * DAY },
    { id: 'smp-search', sample: true, name: 'Search — Egypt tours', slug: 'egypt-tours-search', objective: 'leads', status: 'active', channels: ['google'],
      promote: { kind: 'page', id: 'programs' }, landing: 'programs', code: '', budget: { kind: 'daily', usd: 35 }, start: iso(-40), end: iso(30),
      audience: { countries: ['GB', 'US', 'DE', 'FR', 'IT'], langs: ['en'], age: [25, 65], interests: 'egypt tours, nile cruise, pyramids tour', retarget: [] },
      creative: { headline: 'Egypt Tours 2026 · Nile, Pyramids & Red Sea', text: 'Small-group and private trips with local guides. Book with 20% down.', cta: 'learn', image: 'eg11' }, created: base - 42 * DAY },
    { id: 'smp-wa-return', sample: true, name: 'Returning travellers — WhatsApp', slug: 'wa-returning', objective: 'messages', status: 'completed', channels: ['whatsapp'],
      promote: { kind: 'deal', id: 'luxaswan5' }, landing: 'program/luxaswan5', code: '', budget: { kind: 'total', usd: 0 }, start: iso(-35), end: iso(-28),
      audience: { countries: [], langs: ['en', 'ar'], age: [18, 80], interests: '', retarget: ['past'] },
      creative: { headline: 'Back to Egypt?', text: 'As one of our travellers you get 10% off Luxor & Aswan this month. Reply here and we will hold your dates.', cta: 'message', image: 'luxaswan5' }, created: base - 36 * DAY }
  ];
}
const CH_COST = { facebook: [6.5, 0.018], instagram: [7.5, 0.014], tiktok: [4.2, 0.011], google: [0, 0.052, 0.95] };

// Spend, impressions and clicks per sample campaign and day.
export function sampleSpend(base) {
  const out = [], camps = sampleCampaigns(base), d0 = Math.floor(base / DAY) * DAY;
  camps.forEach((c, ci) => {
    const a = Date.parse(c.start + 'T00:00:00'), b = Math.min(Date.parse(c.end + 'T00:00:00'), d0);
    for (let t = a; t <= b; t += DAY) {
      const dayN = Math.floor(t / DAY), r = rng(dayN * 31 + ci * 977 + 7);
      c.channels.forEach((ch) => {
        if (ch === 'whatsapp') {
          if (t === a) out.push({ c: c.id, day: dayIso(t), ch: ch, usd: 0, imp: 412, clicks: 96, sample: true });
          return;
        }
        const k = CH_COST[ch] || [6, 0.015];
        const usd = Math.round((c.budget.usd / c.channels.length) * (0.82 + r() * 0.3) * 100) / 100;
        let imp, clicks;
        if (ch === 'google') { clicks = Math.round(usd / (k[2] * (0.85 + r() * 0.3))); imp = Math.round(clicks / (k[1] * (0.8 + r() * 0.4))); }
        else { imp = Math.round(usd / k[0] * 1000 * (0.85 + r() * 0.3)); clicks = Math.round(imp * k[1] * (0.8 + r() * 0.4)); }
        out.push({ c: c.id, day: dayIso(t), ch: ch, usd: usd, imp: imp, clicks: clicks, sample: true });
      });
    }
  });
  return out;
}
function dayIso(t) { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

const UA = {
  m: { ios: 48, android: 52 }, d: { windows: 62, macos: 34, linux: 4 }, t: { ios: 70, android: 30 }
};
const BR = { ios: { safari: 85, chrome: 15 }, android: { chrome: 80, samsung: 15, firefox: 5 }, windows: { chrome: 65, edge: 25, firefox: 10 }, macos: { safari: 55, chrome: 40, firefox: 5 }, linux: { chrome: 60, firefox: 40 } };
const SCR = { m: ['390x844', '412x915', '393x873', '375x812'], d: ['1920x1080', '1536x864', '1440x900', '2560x1440'], t: ['820x1180', '810x1080'] };

// Sessions for the 60 days up to the demo clock's now.
// opts: { programs: [ids], popular: { id: weight }, agents: [codes] }
export function sampleVisits(base, opts) {
  opts = opts || {};
  const progs = (opts.programs && opts.programs.length ? opts.programs : ['eg11', 'cruise', 'luxaswan5', 'cairo4', 'abusimbel', 'whitedesert', 'siwa3', 'rasmohammed', 'giftun', 'marsa', 'dahabday', 'alexday']);
  const popW = {};
  progs.forEach((p, i) => { popW[p] = (opts.popular && opts.popular[p]) || Math.max(1, 12 - i); });
  const agents = opts.agents && opts.agents.length ? opts.agents : ['HANA10'];
  const camps = sampleCampaigns(base), spend = sampleSpend(base);
  const clicksOf = {};
  spend.forEach((s) => { const k = s.c + '|' + s.day; clicksOf[k] = (clicksOf[k] || 0) + s.clicks; });
  const d0 = Math.floor(base / DAY) * DAY, out = [];
  const pool = [];
  for (let n = 59; n >= 0; n--) {
    const dStart = d0 - n * DAY, dayN = Math.floor(dStart / DAY), r = rng(dayN * 7919 + 13);
    const wd = new Date(dStart).getDay();
    const organic = Math.round((17 + (59 - n) * 0.12) * (wd === 0 || wd === 6 ? 1.25 : 1) * (0.8 + r() * 0.4));
    const plan = [];
    for (let i = 0; i < organic; i++) plan.push(null);
    camps.forEach((c) => {
      const k = c.id + '|' + dayIso(dStart);
      if (clicksOf[k]) { const s = Math.round(clicksOf[k] * (c.channels[0] === 'whatsapp' ? 0.9 : 0.12)); for (let i = 0; i < s; i++) plan.push(c); }
    });
    plan.forEach((camp, i) => {
      // returning visitors come back from the pool
      let vid, ret = false, cc, city, tz, lng, dev, os, br, scr;
      if (pool.length > 20 && r() < 0.2) {
        const p = pool[Math.floor(r() * pool.length)];
        vid = p.v; ret = true; cc = p.cc; city = p.area; tz = p.tz; lng = p.lng; dev = p.dev; os = p.os; br = p.br; scr = p.scr;
      } else {
        vid = 'smp' + dayN.toString(36) + i.toString(36) + Math.floor(r() * 1e6).toString(36);
        let ccW = CC_W;
        if (camp && camp.audience.countries.length) { ccW = {}; camp.audience.countries.forEach((x) => { ccW[x] = CC_W[x] || 2; }); }
        cc = pickW(r, ccW);
        const cities = {};
        Object.keys(GEO[cc][1]).forEach((x) => { cities[x] = GEO[cc][1][x][0]; });
        city = pickW(r, cities); tz = GEO[cc][1][city][1]; lng = pickW(r, GEO[cc][2]);
        dev = pickW(r, camp && /tiktok|instagram/.test(camp.channels.join()) ? { m: 82, d: 13, t: 5 } : { m: 61, d: 34, t: 5 });
        os = pickW(r, cc === 'EG' || cc === 'SA' ? (dev === 'd' ? UA.d : { ios: 35, android: 65 }) : UA[dev]);
        br = pickW(r, BR[os] || BR.windows);
        scr = SCR[dev][Math.floor(r() * SCR[dev].length)];
      }
      let src, med, cmp = '', ag = '', ref = '';
      if (camp) { src = camp.channels[Math.floor(r() * camp.channels.length)]; med = src === 'google' ? 'cpc' : (src === 'whatsapp' ? 'chat' : 'paid_social'); cmp = camp.slug; }
      else {
        src = pickW(r, SRC_W); med = MED[src] || '';
        if (src === 'agent') ag = agents[Math.floor(r() * agents.length)];
        if (src === 'referral') ref = REFS[Math.floor(r() * REFS.length)];
        if (src === 'email' && r() < 0.5) cmp = 'newsletter-' + MON[new Date(dStart).getMonth()];
      }
      // the pages they open
      const prog = () => pickW(r, popW);
      let land;
      if (camp) land = camp.landing;
      else if (src === 'google') land = r() < 0.6 ? 'program/' + prog() : (r() < 0.5 ? 'home' : 'programs');
      else if (src === 'agent') land = r() < 0.5 ? 'program/' + prog() : 'home';
      else land = r() < 0.7 ? 'home' : 'program/' + prog();
      const bounce = r() < (camp ? 0.45 : 0.36);
      const n2 = bounce ? 1 : 2 + Math.floor(-Math.log(1 - r()) * 2.6);
      const t0 = dStart + Math.floor((0.25 + r() * 0.72) * DAY);
      let t = t0;
      const pg = [[land, t]];
      let at = land;
      for (let k = 1; k < Math.min(n2, 14); k++) {
        t += Math.floor((15 + r() * 160) * 1000);
        let next;
        if (/^program\//.test(at)) next = r() < 0.18 ? 'book' : (r() < 0.1 ? 'flow/' + at.split('/')[1] : (r() < 0.5 ? 'programs' : 'program/' + prog()));
        else if (at === 'home') next = r() < 0.5 ? 'programs' : (r() < 0.6 ? 'program/' + prog() : PAGES[Math.floor(r() * PAGES.length)]);
        else if (at === 'programs') next = 'program/' + prog();
        else if (/^flow\//.test(at)) next = 'app';
        else next = r() < 0.5 ? 'home' : 'program/' + prog();
        pg.push([next, t]);
        at = next;
      }
      const t1 = t + Math.floor((10 + r() * 90) * 1000);
      if (t0 > base) return;
      const ev = {};
      const warm = ret || src === 'email' || src === 'whatsapp' || src === 'agent' || (camp && camp.objective === 'bookings');
      if (!bounce) {
        if (r() < 0.03) ev.chat = 1;
        if (n <= 20 && r() < 0.06) ev.ai = 1;
        if (r() < 0.025) ev.signup = 1;
        if (pg.some((x) => x[0] === 'book') && r() < 0.35) ev.pick = 1;
        if (r() < (warm ? 0.032 : 0.011) || (pg.some((x) => /^flow\//.test(x[0])) && r() < 0.35)) ev.book = 'sample';
        if (camp && camp.objective === 'messages' && r() < 0.25) ev.chat = 1;
      }
      const ses = { id: 'smp' + dayN.toString(36) + '-' + i, v: vid, t0: t0, t1: Math.min(t1, base), n: pg.length, pg: pg, land: land, ref: ref, src: src, med: med, camp: cmp, cnt: '', ag: ag,
        dev: dev, os: os, br: br, scr: scr, lng: lng, tz: tz, cc: cc, area: city, geo: 'ip', cu: '', ret: ret, ev: ev, staff: false, bot: false, part: /^(flow|book|search|results)/.test(land) ? 'booking' : 'site', sample: true };
      out.push(ses);
      if (!ret) pool.push(ses);
      if (pool.length > 900) pool.splice(0, 100);
    });
  }
  return out.sort((x, y) => y.t0 - x.t0);
}

// ---------- sample conversations with the AI assistant (Admin → AI chats) ----------
// Real questions travellers ask, in the languages the site hears, with the answers the
// assistant gives (trips it suggested, custom plans priced like the App's builder) and
// what happened next. Seeded per calendar day like the visits; marked sample.
// A turn: [question, answer, { picks, f, plan, tab }]; {per} in an answer is the plan's price.
const AI_SCRIPTS = [
  { lang: 'en', cc: { GB: 5, US: 4, IE: 1, CA: 1 }, mode: 'c', outs: { book: 3, go: 1, view: 3, none: 2 }, turns: [
    ['A beach trip under $500 for two people', 'These sea days fit well under $500 for two. Giftun Island is the easiest snorkelling, Ras Mohammed is the best diving, and Marsa Alam is where the dolphins are.', { picks: ['giftun', 'rasmohammed', 'marsa'], f: { type: 'day', max: 500, cities: ['hurghada', 'sharm', 'marsa'] } }],
    ['Which one is best with kids aged 6 and 9?', 'Giftun Island: calm, shallow water off a long sandy beach, lunch on the island and child-size snorkel vests. Pick-up is from any Hurghada hotel.', { picks: ['giftun'] }]
  ] },
  { lang: 'en', cc: { GB: 4, US: 5, CA: 1 }, mode: 'c', outs: { team: 3, app: 2, book: 1, none: 1 }, turns: [
    ['7 days in October: Cairo, Luxor and a Nile cruise. 4-star hotels please', 'Here is a 7-day plan: three nights in Cairo for the pyramids and the Grand Egyptian Museum, then a flight to Luxor for Karnak and the Valley of the Kings, and two nights in Aswan. About {per} per person.', { picks: ['cruise', 'luxaswan5'], plan: { title: 'Cairo, Luxor & Aswan in 7 days', days: 7, pax: 2, hotel: 4, transport: 'flight', meals: 'half', cities: [{ id: 'cairo', nights: 3, places: ['pyramids', 'gem', 'khanelkhalili'] }, { id: 'luxor', nights: 2, places: ['karnak', 'kings'] }, { id: 'aswan', nights: 2, places: ['philae'] }] } }],
    ['Can you add Abu Simbel?', 'Yes. The Abu Simbel dawn trip leaves Aswan around 4 am and is back by lunch, so it fits your last morning. It adds $95 per person.', { picks: ['abusimbel'] }]
  ] },
  { lang: 'en', cc: { GB: 3, US: 3, DE: 1, NL: 1 }, mode: 'l', outs: { view: 4, book: 1, none: 4 }, turns: [
    ["What are today's offers?", 'These are the best offers right now:', { picks: ['giftun', 'cairo4', 'eg11'], tab: 'offers' }]
  ] },
  { lang: 'en', cc: { US: 3, GB: 3, IE: 1 }, mode: 'l', outs: { view: 3, go: 1, book: 1, none: 3 }, turns: [
    ['Cheapest way to see the pyramids', 'I found one trip that fits:', { picks: ['cairo4'], f: { type: 'all', cities: ['giza'] } }]
  ] },
  { lang: 'en', cc: { GB: 4, US: 3, CA: 1 }, mode: 'c', outs: { view: 3, book: 2, none: 2 }, turns: [
    ['Is Abu Simbel worth it if we are staying in Aswan?', "For most travellers it's the highlight of the south: the temples of Ramses II at sunrise, with far fewer people than Karnak. The day trip leaves Aswan around 4 am and is back by early afternoon.", { picks: ['abusimbel'] }]
  ] },
  { lang: 'en', cc: { US: 3, GB: 2, DE: 1 }, mode: 'c', outs: { view: 3, team: 1, none: 2 }, turns: [
    ['Desert safari with a night under the stars?', 'Two good choices: the White Desert overnight from Cairo (two days, camp among the chalk formations) or three days in Siwa Oasis with the salt lakes and the Great Sand Sea.', { picks: ['whitedesert', 'siwa3'], f: { type: 'package', cities: ['siwa'] } }]
  ] },
  { lang: 'en', cc: { GB: 3, US: 3, IE: 1 }, mode: 'c', outs: { team: 3, app: 2, book: 1, none: 1 }, turns: [
    ['10 days in Egypt for a family of 4, mid budget, flying home from Hurghada', 'The 11-day Egypt programme is close: it ends on the Red Sea. Or here is a 10-day custom trip with 4-star hotels, about {per} per person:', { picks: ['eg11'], plan: { title: 'Family Egypt in 10 days', days: 10, pax: 4, hotel: 4, transport: 'car', meals: 'half', cities: [{ id: 'cairo', nights: 3, places: ['pyramids', 'citadel'] }, { id: 'luxor', nights: 2, places: ['karnak', 'kings'] }, { id: 'aswan', nights: 2, places: ['philae', 'abusimbel'] }, { id: 'hurghada', nights: 3, places: ['giftun'] }] } }]
  ] },
  { lang: 'en', cc: { GB: 3, DE: 2, IT: 1 }, mode: 'l', outs: { view: 3, book: 1, none: 3 }, turns: [
    ['diving in sharm next week, 2 days', 'I found 2 trips that fit. Here are the best:', { picks: ['rasmohammed', 'dahabday'], f: { type: 'all', cities: ['sharm', 'dahab'], minDays: 1, maxDays: 4 } }]
  ] },
  { lang: 'ar', cc: { EG: 6, SA: 2, AE: 1 }, mode: 'l', outs: { view: 4, go: 1, book: 1, none: 3 }, turns: [
    ['رحلة بحر أقل من ٥٠٠ دولار لشخصين', 'وجدت 3 من الرحلات المناسبة. هذه أفضلها:', { picks: ['giftun', 'marsa', 'dahabday'], f: { type: 'all', max: 500, cities: ['hurghada', 'sharm', 'marsa', 'dahab'] } }]
  ] },
  { lang: 'ar', cc: { EG: 5, SA: 2, AE: 1 }, mode: 'c', outs: { team: 3, app: 2, book: 1, none: 1 }, turns: [
    ['عايز برنامج القاهرة والأقصر ٦ أيام لاتنين', 'هذه خطة ٦ أيام: ثلاث ليالٍ في القاهرة للأهرامات والمتحف المصري الكبير، ثم ثلاث ليالٍ في الأقصر لمعبد الكرنك ووادي الملوك. حوالي {per} للفرد.', { plan: { title: 'القاهرة والأقصر في ٦ أيام', days: 6, pax: 2, hotel: 4, transport: 'flight', meals: 'half', cities: [{ id: 'cairo', nights: 3, places: ['pyramids', 'gem'] }, { id: 'luxor', nights: 3, places: ['karnak', 'kings'] }] } }],
    ['ممكن فنادق ٥ نجوم؟', 'أكيد. بفنادق ٥ نجوم يصبح السعر حوالي {per} للفرد، والبرنامج كما هو.', { plan: { title: 'القاهرة والأقصر في ٦ أيام · ٥ نجوم', days: 6, pax: 2, hotel: 5, transport: 'flight', meals: 'half', cities: [{ id: 'cairo', nights: 3, places: ['pyramids', 'gem'] }, { id: 'luxor', nights: 3, places: ['karnak', 'kings'] }] } }]
  ] },
  { lang: 'ar', cc: { EG: 6, SA: 2, AE: 2 }, mode: 'l', outs: { view: 4, book: 1, none: 4 }, turns: [
    ['ايه أفضل العروض النهاردة؟', 'هذه أفضل العروض الآن:', { picks: ['giftun', 'cairo4', 'cruise'], tab: 'offers' }]
  ] },
  { lang: 'ar', cc: { EG: 5, SA: 3, AE: 2 }, mode: 'c', outs: { view: 3, book: 2, none: 2 }, turns: [
    ['كم سعر الرحلة النيلية؟', 'الرحلة النيلية من الأقصر إلى أسوان مدتها ٥ أيام وتبدأ من ٧٨٠ دولارًا للفرد، وعليها الآن خصم ١٨٪ فتصبح ٦٤٠ دولارًا.', { picks: ['cruise'] }]
  ] },
  { lang: 'ar', cc: { EG: 7, SA: 1 }, mode: 'l', outs: { view: 3, book: 1, none: 3 }, turns: [
    ['رحلة يوم من القاهرة للإسكندرية', 'وجدت رحلة واحدة مناسبة:', { picks: ['alexday'], f: { type: 'all', cities: ['alex'] } }]
  ] },
  { lang: 'ar', cc: { SA: 5, AE: 3, EG: 1 }, mode: 'c', outs: { team: 3, app: 1, book: 1, none: 1 }, turns: [
    ['أبغى رحلة عائلية للغردقة ٥ أيام', 'هذه خطة ٥ أيام في الغردقة للعائلة بفندق ٤ نجوم ونصف إقامة، ومعها يوم جزيرة الجفتون. حوالي {per} للفرد:', { picks: ['giftun'], plan: { title: 'الغردقة للعائلة في ٥ أيام', days: 5, pax: 4, hotel: 4, transport: 'flight', meals: 'half', cities: [{ id: 'hurghada', nights: 4, places: ['giftun'] }] } }]
  ] },
  { lang: 'en', cc: { GB: 3, US: 2, NL: 1 }, mode: 'l', outs: { view: 3, book: 1, none: 3 }, turns: [
    ['Something under $100 per person for a day out from Hurghada', 'I found one trip that fits:', { picks: ['giftun'], f: { type: 'day', max: 100, cities: ['hurghada'] } }]
  ] },
  { lang: 'en', cc: { US: 4, GB: 2, CA: 1 }, mode: 'c', outs: { team: 3, app: 1, book: 1, none: 1 }, turns: [
    ['Luxury Egypt for our anniversary: 12 days, 5-star hotels, up to $3,000 each', 'Happy anniversary! Here is a 12-day plan with 5-star hotels, full board and flights between cities, about {per} per person:', { f: { type: 'all', max: 3000 }, plan: { title: 'Anniversary Egypt in 12 days', days: 12, pax: 2, hotel: 5, transport: 'flight', meals: 'full', cities: [{ id: 'cairo', nights: 3, places: ['pyramids', 'gem', 'citadel'] }, { id: 'luxor', nights: 3, places: ['karnak', 'kings'] }, { id: 'aswan', nights: 2, places: ['philae', 'abusimbel'] }, { id: 'sharm', nights: 4, places: ['rasmohammed'] }] } }]
  ] },
  { lang: 'ar', cc: { EG: 5, SA: 2 }, mode: 'l', outs: { view: 3, go: 1, book: 1, none: 2 }, turns: [
    ['رحلة الأقصر وأسوان بحد أقصى ١٠٠٠ دولار', 'وجدت 2 من الرحلات المناسبة. هذه أفضلها:', { picks: ['luxaswan5', 'cruise'], f: { type: 'all', max: 1000, cities: ['luxor', 'aswan'] } }]
  ] },
  { lang: 'en', cc: { GB: 2, DE: 1, US: 1 }, mode: 'l', outs: { none: 1 }, turns: [
    ['Hot air balloon over Luxor at sunrise, under $60', 'Nothing matches all of that yet. Try a higher budget or another city — or ask me to build a custom trip.', { f: { type: 'all', max: 60, cities: ['luxor'] } }]
  ] },
  { lang: 'ar', cc: { EG: 4, SA: 1 }, mode: 'l', outs: { none: 2, team: 0 }, turns: [
    ['رحلة سفاري في الفيوم يوم واحد', 'لا توجد رحلة تطابق كل ذلك حاليًا. جرّب ميزانية أعلى أو مدينة أخرى — أو اطلب مني تصميم رحلة مخصصة.', { f: { type: 'day', cities: [], minDays: 1, maxDays: 1 } }]
  ] },
  { lang: 'de', cc: { DE: 1 }, mode: 'c', outs: { view: 3, book: 1, team: 1, none: 2 }, turns: [
    ['Wir suchen eine Nilkreuzfahrt im November für zwei Personen', 'Gern! Die 5-tägige Nilkreuzfahrt von Luxor nach Assuan passt gut und ist gerade 18 % günstiger. Wer mehr Zeit hat, kann sie mit Kairo kombinieren.', { picks: ['cruise', 'luxaswan5', 'eg11'] }]
  ] },
  { lang: 'it', cc: { IT: 1 }, mode: 'c', outs: { view: 3, book: 1, none: 2 }, turns: [
    ['Tour di 11 giorni in Egitto con qualche giorno di mare alla fine?', 'Il programma «Egitto in 11 giorni» fa proprio questo: Il Cairo, Luxor, Assuan e tre notti sul Mar Rosso a Hurghada. In questo momento è scontato del 22%.', { picks: ['eg11'] }]
  ] },
  { lang: 'fr', cc: { FR: 1 }, mode: 'c', outs: { view: 3, none: 2, book: 1 }, turns: [
    ['Combien de jours faut-il pour Siwa ?', "Trois jours suffisent : les lacs salés, le temple de l'Oracle et le coucher de soleil sur la Grande Mer de Sable. Notre circuit part du Caire avec chauffeur.", { picks: ['siwa3'] }]
  ] }
];
const LANG_OF = { en: { GB: 'en-GB', US: 'en-US', IE: 'en-IE', CA: 'en-CA' }, ar: { EG: 'ar-EG', SA: 'ar-SA', AE: 'ar-AE' }, de: { DE: 'de-DE' }, it: { IT: 'it-IT' }, fr: { FR: 'fr-FR' } };
// opts: { customers: [ids], programs: [ids] }
export function sampleAiChats(base, opts) {
  opts = opts || {};
  const cus = (opts.customers || []).slice(), known = {};
  (opts.programs || []).forEach((p) => { known[p] = 1; });
  const okPick = (p) => !opts.programs || !opts.programs.length || known[p];
  const d0 = Math.floor(base / DAY) * DAY, out = [];
  const usd = (n) => '$' + Math.round(n).toLocaleString('en-US');
  for (let n = 59; n >= 0; n--) {
    const dStart = d0 - n * DAY, dayN = Math.floor(dStart / DAY), r = rng(dayN * 104729 + 7);
    // the assistant is used more as the weeks go by
    const count = n >= 30 ? Math.floor(0.6 + r() * 2.6) : 1 + Math.floor(r() * 3);
    for (let i = 0; i < count; i++) {
      const sc = AI_SCRIPTS[Math.floor(r() * AI_SCRIPTS.length)];
      const cc = pickW(r, sc.cc), g = GEO[cc] || GEO.GB;
      const cities = {};
      Object.keys(g[1]).forEach((x) => { cities[x] = g[1][x][0]; });
      const city = pickW(r, cities), tz = g[1][city][1];
      const dev = pickW(r, { m: 64, d: 32, t: 4 }), os = pickW(r, cc === 'EG' || cc === 'SA' ? (dev === 'd' ? UA.d : { ios: 35, android: 65 }) : UA[dev]);
      const br = pickW(r, BR[os] || BR.windows);
      let t = dStart + Math.floor((0.3 + r() * 0.66) * DAY);
      if (t > base - 5 * 60000) t = base - Math.floor((10 + r() * 50) * 60000);
      const t0 = t, msgs = [], tabs = [];
      sc.turns.forEach((tn, k) => {
        if (k) t += Math.floor((25 + r() * 110) * 1000);
        msgs.push({ r: 'u', t: tn[0], at: t, lang: sc.lang });
        t += Math.floor((sc.mode === 'c' ? 6 + r() * 9 : 1 + r() * 2) * 1000);
        const x = tn[2] || {}, m = { r: 'a', t: tn[1], at: t, m: sc.mode };
        if (x.picks) m.picks = x.picks.filter(okPick);
        if (x.f) m.f = Object.assign({ type: 'all', min: 0, max: 0, cities: [], minDays: 0, maxDays: 0 }, x.f);
        if (x.plan) { const pr = planPrice(x.plan); m.plan = Object.assign({}, x.plan, { per: pr.per, total: pr.total }); m.t = m.t.replace('{per}', usd(pr.per)); }
        if (x.tab && tabs.indexOf(x.tab) < 0) tabs.push(x.tab);
        msgs.push(m);
      });
      const picks = [];
      msgs.forEach((m) => (m.picks || []).forEach((p) => { if (picks.indexOf(p) < 0) picks.push(p); }));
      const hasPlan = msgs.some((m) => m.plan);
      const ow = Object.assign({}, sc.outs);
      if (!hasPlan) { delete ow.team; delete ow.app; }
      if (!picks.length) { delete ow.view; delete ow.go; delete ow.book; }
      const o = Object.keys(ow).length ? pickW(r, ow) : 'none', ev = {};
      const first = picks[0] || '';
      if (o === 'view' || o === 'go' || o === 'book') ev.view = [first];
      if (o === 'go' || o === 'book') ev.go = [first];
      if (o === 'book') { ev.book = 'sample'; ev.bookP = first; }
      if (o === 'team') ev.team = 1;
      if (o === 'app') ev.app = 1;
      // signed-in travellers (and everyone who booked) are known customers
      const cu = cus.length && (o === 'book' || r() < 0.3) ? cus[Math.floor(r() * cus.length)] : '';
      const src = pickW(r, { google: 30, direct: 26, instagram: 12, facebook: 9, whatsapp: 6, tiktok: 6, email: 5, referral: 6 });
      const page = r() < 0.55 ? 'home' : (first && r() < 0.6 ? 'program/' + first : 'programs');
      out.push({ id: 'smpai' + dayN.toString(36) + '-' + i, sample: true, t0: t0, t1: t, vid: 'smpv' + dayN.toString(36) + i.toString(36), ses: '', cc: cc, area: city, tz: tz, geo: 'ip', dev: dev, os: os, br: br,
        lng: (LANG_OF[sc.lang] || {})[cc] || ({ en: 'en-GB', ar: 'ar-EG' }[sc.lang] || sc.lang), src: src, camp: '', ag: '', page: page, part: 'site', lang: sc.lang === 'ar' ? 'ar' : 'en', staff: false, cu: cu, mode: sc.mode, msgs: msgs, tabs: tabs, ev: ev });
    }
  }
  return out.sort((a, b) => b.t1 - a.t1);
}
