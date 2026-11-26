// Languages beyond English and Arabic (Admin → Settings → Website & pages → Languages).
//
// English and Arabic are written into the data itself (every text has an `en` and an `ar`).
// Any other language is a layer over the English: a flat map of translations keyed by the
// text's path ("ui.heroTitle", "prog.eg11.title", "place.pyramids.body"…), kept in db.i18n[lang]
// and written by the team or by the AI in the Admin. A page in that language takes the English
// data and swaps each text whose translation exists; anything missing stays English, so a half
// translated language still reads.

export const LANG_CATALOG = [
  { id: 'fr', ar: 'الفرنسية', en: 'French', name: 'Français', loc: 'fr-FR' },
  { id: 'de', ar: 'الألمانية', en: 'German', name: 'Deutsch', loc: 'de-DE' },
  { id: 'it', ar: 'الإيطالية', en: 'Italian', name: 'Italiano', loc: 'it-IT' },
  { id: 'es', ar: 'الإسبانية', en: 'Spanish', name: 'Español', loc: 'es-ES' },
  { id: 'pt', ar: 'البرتغالية', en: 'Portuguese', name: 'Português', loc: 'pt-PT' },
  { id: 'nl', ar: 'الهولندية', en: 'Dutch', name: 'Nederlands', loc: 'nl-NL' },
  { id: 'ru', ar: 'الروسية', en: 'Russian', name: 'Русский', loc: 'ru-RU' },
  { id: 'uk', ar: 'الأوكرانية', en: 'Ukrainian', name: 'Українська', loc: 'uk-UA' },
  { id: 'pl', ar: 'البولندية', en: 'Polish', name: 'Polski', loc: 'pl-PL' },
  { id: 'cs', ar: 'التشيكية', en: 'Czech', name: 'Čeština', loc: 'cs-CZ' },
  { id: 'el', ar: 'اليونانية', en: 'Greek', name: 'Ελληνικά', loc: 'el-GR' },
  { id: 'tr', ar: 'التركية', en: 'Turkish', name: 'Türkçe', loc: 'tr-TR' },
  { id: 'sv', ar: 'السويدية', en: 'Swedish', name: 'Svenska', loc: 'sv-SE' },
  { id: 'da', ar: 'الدنماركية', en: 'Danish', name: 'Dansk', loc: 'da-DK' },
  { id: 'no', ar: 'النرويجية', en: 'Norwegian', name: 'Norsk', loc: 'nb-NO' },
  { id: 'fi', ar: 'الفنلندية', en: 'Finnish', name: 'Suomi', loc: 'fi-FI' },
  { id: 'ro', ar: 'الرومانية', en: 'Romanian', name: 'Română', loc: 'ro-RO' },
  { id: 'hu', ar: 'المجرية', en: 'Hungarian', name: 'Magyar', loc: 'hu-HU' },
  { id: 'zh', ar: 'الصينية المبسطة', en: 'Chinese (Simplified)', name: '简体中文', loc: 'zh-CN' },
  { id: 'ja', ar: 'اليابانية', en: 'Japanese', name: '日本語', loc: 'ja-JP' },
  { id: 'ko', ar: 'الكورية', en: 'Korean', name: '한국어', loc: 'ko-KR' },
  { id: 'hi', ar: 'الهندية', en: 'Hindi', name: 'हिन्दी', loc: 'hi-IN' },
  { id: 'id', ar: 'الإندونيسية', en: 'Indonesian', name: 'Bahasa Indonesia', loc: 'id-ID' },
  { id: 'ms', ar: 'الملايوية', en: 'Malay', name: 'Bahasa Melayu', loc: 'ms-MY' },
  { id: 'he', ar: 'العبرية', en: 'Hebrew', name: 'עברית', loc: 'he-IL', rtl: true },
  { id: 'fa', ar: 'الفارسية', en: 'Persian', name: 'فارسی', loc: 'fa-IR', rtl: true },
  { id: 'ur', ar: 'الأردية', en: 'Urdu', name: 'اردو', loc: 'ur-PK', rtl: true }
];
export const BASE_LANGS = [
  { id: 'en', ar: 'الإنجليزية', en: 'English', name: 'English', loc: 'en-US', base: true },
  { id: 'ar', ar: 'العربية', en: 'Arabic', name: 'العربية', loc: 'ar-EG', rtl: true, base: true }
];
export function langInfo(id) { return BASE_LANGS.concat(LANG_CATALOG).filter((l) => l.id === id)[0] || null; }
export function isRtl(id) { const l = langInfo(id); return !!(l && l.rtl); }
// The languages the team added (settings.langs: [{ id, on }]), with the catalogue's details.
export function addedLangs(S) {
  return ((S && S.langs) || []).map((x) => { const c = LANG_CATALOG.filter((l) => l.id === x.id)[0]; return c ? Object.assign({}, c, { on: x.on !== false }) : null; }).filter(Boolean);
}
// The languages a visitor can pick: English, Arabic and every added language that is switched on.
export function shownLangs(S) { return BASE_LANGS.map((l) => Object.assign({}, l, { on: true })).concat(addedLangs(S).filter((l) => l.on)); }
export function langOk(id, S) { return shownLangs(S).some((l) => l.id === id) ? id : null; }

// ---- the texts of a structure, by path ----
// Walks strings in nested objects and arrays; fn(path, text) for each. Numbers, booleans and
// keys that are not text (colours, ids, times) are left alone.
const SKIP_KEY = /^(id|dir|hex|tone|img|photo|icon|href|url|time|cur|code|lang|loc|type|city|cities|from|to|price|off|seats|rating|reviews|status|hidden|featured|days|pax|at|date|dateAr|key|k)$/;
export function walk(obj, fn, prefix) {
  prefix = prefix || '';
  if (obj === null || obj === undefined) return;
  if (typeof obj === 'string') { if (obj.trim()) fn(prefix.replace(/\.$/, ''), obj); return; }
  if (Array.isArray(obj)) { obj.forEach((x, i) => walk(x, fn, prefix + i + '.')); return; }
  if (typeof obj === 'object') Object.keys(obj).forEach((k) => { if (!SKIP_KEY.test(k)) walk(obj[k], fn, prefix + k + '.'); });
}
// A copy of base with every text replaced by its translation in map (keys prefixed), when there is one.
export function layer(base, map, prefix) {
  prefix = prefix || '';
  if (!map) return base;
  const go = (obj, p) => {
    if (typeof obj === 'string') { const t = map[p.replace(/\.$/, '')]; return typeof t === 'string' && t.trim() ? t : obj; }
    if (Array.isArray(obj)) return obj.map((x, i) => go(x, p + i + '.'));
    if (obj && typeof obj === 'object') { const o = {}; Object.keys(obj).forEach((k) => { o[k] = SKIP_KEY.test(k) ? obj[k] : go(obj[k], p + k + '.'); }); return o; }
    return obj;
  };
  return go(base, prefix);
}
// The website's data in a language: English with the translations laid over it, so every
// page reads `.en` as usual. English and Arabic come back unchanged.
export function dataIn(d, lang, tr) {
  if (!d || lang === 'en' || lang === 'ar' || !tr) return d;
  const mapObj = (o, fn) => { const r = {}; Object.keys(o || {}).forEach((k) => { r[k] = fn(o[k], k); }); return r; };
  const out = Object.assign({}, d);
  if (d.EN) out.EN = layer(d.EN, tr, 'ui.');
  if (d.PROGRAMS) out.PROGRAMS = d.PROGRAMS.map((p) => Object.assign({}, p, { en: layer(p.en, tr, 'prog.' + p.id + '.') }));
  if (d.CITIES) out.CITIES = d.CITIES.map((c) => Object.assign({}, c, { en: tr['city.' + c.id] || c.en }));
  if (d.TYPES) out.TYPES = d.TYPES.map((x) => Object.assign({}, x, { en: tr['type.' + x.id + '.name'] || x.en, noteEn: tr['type.' + x.id + '.note'] || x.noteEn }));
  if (d.BANDS) out.BANDS = d.BANDS.map((b) => Object.assign({}, b, { en: tr['band.' + b.id] || b.en }));
  if (d.STOPS) out.STOPS = mapObj(d.STOPS, (v, id) => Object.assign({}, v, { en: layer(v.en, tr, 'stops.' + id + '.') }));
  if (d.GUIDE) out.GUIDE = Object.assign({}, d.GUIDE, { en: layer(d.GUIDE.en, tr, 'guide.') });
  if (d.TIMELINE) out.TIMELINE = Object.assign({}, d.TIMELINE, { en: layer(d.TIMELINE.en, tr, 'timeline.') });
  if (d.DEAL_T) out.DEAL_T = Object.assign({}, d.DEAL_T, { en: layer(d.DEAL_T.en, tr, 'dealT.') });
  if (d.PLACES) out.PLACES = d.PLACES.map((x) => Object.assign({}, x, { en: layer(x.en, tr, 'place.' + x.id + '.') }));
  if (d.PLACE_UI) out.PLACE_UI = Object.assign({}, d.PLACE_UI, { en: layer(d.PLACE_UI.en, tr, 'placeUi.') });
  if (d.UI) out.UI = layer(d.UI, tr, 'app.');
  return out;
}
// Every text of the website and the App that a language needs, from the English: [path, text, group].
export function sources(src) {
  const out = [], push = (g, prefix, obj) => walk(obj, (p, t) => out.push([p, t, g]), prefix);
  if (src.EN) push('site', 'ui.', src.EN);
  (src.PROGRAMS || []).forEach((p) => push('prog', 'prog.' + p.id + '.', p.en));
  (src.CITIES || []).forEach((c) => { if (c.en) out.push(['city.' + c.id, c.en, 'prog']); });
  (src.TYPES || []).forEach((x) => { if (x.en) out.push(['type.' + x.id + '.name', x.en, 'prog']); if (x.noteEn) out.push(['type.' + x.id + '.note', x.noteEn, 'prog']); });
  (src.BANDS || []).forEach((b) => { if (b.en) out.push(['band.' + b.id, b.en, 'prog']); });
  Object.keys(src.STOPS || {}).forEach((id) => push('prog', 'stops.' + id + '.', src.STOPS[id].en));
  if (src.GUIDE) push('prog', 'guide.', src.GUIDE.en);
  if (src.TIMELINE) push('prog', 'timeline.', src.TIMELINE.en);
  if (src.DEAL_T) push('places', 'dealT.', src.DEAL_T.en);
  (src.PLACES || []).forEach((x) => push('places', 'place.' + x.id + '.', x.en));
  if (src.PLACE_UI) push('places', 'placeUi.', src.PLACE_UI.en);
  if (src.UI) push('app', 'app.', src.UI);
  return out;
}
