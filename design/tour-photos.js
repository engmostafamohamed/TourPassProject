// Photographs come from Wikimedia Commons, addressed through Special:FilePath so
// only the file name is needed (no per-file hash path). Every name here was
// checked against Commons.
//
// Licences vary by file (CC BY, CC BY-SA, CC0, GFDL). Credit them before this
// goes public — each file's terms are at
// https://commons.wikimedia.org/wiki/File:<name>

const BASE = 'https://commons.wikimedia.org/wiki/Special:FilePath/';

// Bundled copies, cut from screenshots of the original design, so the pages work
// where outside images are blocked. The build fills HAVE and ALIAS.
export function slug(file) { return String(file || '').toLowerCase().replace(/\.(jpe?g|png)$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
const LOCAL = new URL('./photos/', import.meta.url).href;
const HAVE = new Set(["abu-simbel-temple-may-30-2007", "abu-simbel-temples", "blue-whole-dahab", "cairo-citadel-and-mosque-of-muhammad-ali", "coral-reef-in-ras-muhammad-nature-park", "egypt-alexandria-bibliotheca-alexandrina", "grand-egyptian-museum-giza-gg-egy-47902615061", "great-hypostyle-hall-karnak", "great-sphinx-of-giza-2", "luxor-temple-luxor-egypt", "oasis-siwa-egypt-2007-05-073-869533410", "shop-at-khan-el-khalili", "sphinx-and-pyramids-of-giza-panorama", "the-hypostyle-hall-of-the-temple-of-isis-philae-egypt-49832615611", "valley-of-the-kings-panorama"]);
// Gallery frames with no copy of their own show another photo of the same place.
const ALIAS = {"the-great-sphinx-of-giza-14802854902": "great-sphinx-of-giza-2", "abu-simbel-great-temple-03": "abu-simbel-temple-may-30-2007", "temple-of-isis-philae-temple-complex-agilkia-island-aswan-ag-egy-48027096927": "the-hypostyle-hall-of-the-temple-of-isis-philae-egypt-49832615611", "ras-mohammed-mangrovie": "coral-reef-in-ras-muhammad-nature-park", "saline-lake-at-ras-mohamed-national-park": "coral-reef-in-ras-muhammad-nature-park"};
// No copy: an empty image, so the frame keeps its colour block.
// (No ';' in it: the page's style templates split declarations on ';'.)
const NONE = 'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%2F%3E';

function fromLibrary(key, width) {
  if (!HAVE.size) return '';
  if (!HAVE.has(key)) return NONE;
  return LOCAL + ((width || 1200) <= 480 ? 's/' : '') + key + '.jpg';
}

export function photo(file, width) {
  if (!file) return '';
  if (HAVE.size) return fromLibrary(ALIAS[slug(file)] || slug(file), width);
  // encodeURIComponent leaves ( and ) raw, and an unquoted CSS url() token
  // cannot contain them — the whole declaration would be dropped as invalid.
  const safe = encodeURIComponent(file).replace(/\(/g, '%28').replace(/\)/g, '%29').replace(/'/g, '%27');
  return BASE + safe + '?width=' + (width || 1200);
}

// ---- Photos chosen in the Admin (programme, place or city): a library photo
// or an uploaded one. Uploads are kept as data URLs and served as blob URLs,
// because a data URL's ';' would break the page's inline style templates.
const TPD = (typeof window !== 'undefined' && window.TPData) ? window.TPData : null;
function chosenMap() { const d = TPD ? TPD.db() : null; return (d && d.photos) || {}; }
const BLOBS = {};
function blobFor(key, dataUrl) {
  key = key + ':' + dataUrl.length + ':' + dataUrl.slice(-32);
  if (BLOBS[key]) return BLOBS[key];
  try {
    const m = /^data:([^;,]+)(;base64)?,(.*)$/.exec(dataUrl);
    if (!m) return '';
    const bin = m[2] ? atob(m[3]) : decodeURIComponent(m[3]);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    BLOBS[key] = URL.createObjectURL(new Blob([bytes], { type: m[1] }));
    return BLOBS[key];
  } catch (e) { return ''; }
}
export function chosen(kind, id, width) {
  const c = chosenMap()[kind + ':' + id];
  if (!c) return null;
  if (c.url) return c.url;
  if (c.data) return blobFor(kind + ':' + id, c.data) || null;
  if (c.lib) return fromLibrary(c.lib, width) || null;
  if (c.asset) return '/_blob/' + c.asset;
  return null;
}
export function library() { return Array.from(HAVE); }
// The address of a photo picked in the Admin (library, upload or photo store), for a preview.
export function refUrl(c, width) {
  if (!c) return '';
  if (c.url) return c.url;
  if (c.data) return blobFor('ref', c.data) || '';
  if (c.lib) return fromLibrary(c.lib, width) || '';
  if (c.asset) return '/_blob/' + c.asset;
  return '';
}
export function libraryUrl(key, width) { return fromLibrary(key, width); }

export const PLACE_PHOTOS = {
  pyramids: 'Great Sphinx of Giza - 2.jpg',
  gem: 'Grand Egyptian Museum, Giza, GG, EGY (47902615061).jpg',
  khanelkhalili: 'Shop at khan el khalili.jpg',
  citadel: 'Cairo Citadel and Mosque of Muhammad Ali.jpg',
  karnak: 'Great Hypostyle Hall Karnak.jpg',
  kings: 'Valley of the Kings panorama.jpg',
  philae: 'The hypostyle hall of the Temple of Isis, Philae, Egypt (49832615611).jpg',
  abusimbel: 'Abu Simbel temples.jpg',
  giftun: 'Giftoun Island near Hurghada.jpg',
  rasmohammed: 'Coral reef in Ras Muhammad nature park.JPG',
  bibliotheca: 'Egypt, Alexandria, Bibliotheca Alexandrina.jpg',
  siwaoasis: 'Oasis Siwa, Egypt (2007-05-073) (869533410).jpg',
  bluehole: 'Blue Whole, Dahab.jpg'
};

export const CITY_PHOTOS = {
  giza: 'Great Sphinx of Giza - 2.jpg',
  cairo: 'Cairo Citadel and Mosque of Muhammad Ali.jpg',
  luxor: 'Luxor Temple, Luxor, Egypt.jpg',
  aswan: 'Abu Simbel Temple May 30 2007.jpg',
  hurghada: 'Giftoun Island near Hurghada.jpg',
  sharm: 'Coral reef in Ras Muhammad nature park.JPG',
  marsa: 'Marsa Alam Port Ghalib landscape.jpg',
  alex: 'Egypt, Alexandria, Bibliotheca Alexandrina.jpg',
  siwa: 'Oasis Siwa, Egypt (2007-05-073) (869533410).jpg',
  dahab: 'Blue Whole, Dahab.jpg',
  bahariya: 'White Desert, Egypt.jpg'
};

// Keyed per programme so two cards never wear the same picture just because
// they happen to start in the same city.
export const PROGRAM_PHOTOS = {
  eg11: 'Sphinx and pyramids of Giza panorama.jpg',
  luxaswan5: 'Luxor Temple, Luxor, Egypt.jpg',
  cruise: 'Great Hypostyle Hall Karnak.jpg',
  cairo4: 'Cairo Citadel and Mosque of Muhammad Ali.jpg',
  whitedesert: 'White Desert, Egypt.jpg',
  siwa3: 'Oasis Siwa, Egypt (2007-05-073) (869533410).jpg',
  abusimbel: 'Abu Simbel temples.jpg',
  giftun: 'Giftoun Island near Hurghada.jpg',
  rasmohammed: 'Coral reef in Ras Muhammad nature park.JPG',
  marsa: 'Green sea turtle near Marsa Alam.JPG',
  dahabday: 'Blue Whole, Dahab.jpg',
  alexday: 'Egypt, Alexandria, Bibliotheca Alexandrina.jpg'
};

// Second and third frames, so a detail page is not the same picture three times.
export const EXTRA_PHOTOS = {
  giza: ['Sphinx and pyramids of Giza panorama.jpg', 'The Great Sphinx of Giza (14802854902).jpg'],
  luxor: ['Great Hypostyle Hall Karnak.jpg', 'Valley of the Kings panorama.jpg'],
  aswan: ['Abu Simbel great temple 03.jpg', 'Temple of Isis, Philae Temple Complex, Agilkia Island, Aswan, AG, EGY (48027096927).jpg'],
  cairo: ['Shop at khan el khalili.jpg', 'Cairo Citadel and Mosque of Muhammad Ali.jpg'],
  hurghada: ['Giftun Soraya01.JPG', 'Beach of giftun island.JPG'],
  sharm: ['Ras Mohammed Mangrovie.JPG', 'Saline Lake at Ras Mohamed National Park.jpg'],
  marsa: ['Carnelia Beach, Marsa Alam (2232052889).jpg', 'Dugong Marsa Alam.jpg'],
  alex: ['Egypt, Alexandria, Bibliotheca Alexandrina.jpg'],
  siwa: ['Oasis Siwa, Egypt (2007-05-073) (869533410).jpg'],
  dahab: ['Blue Whole, Dahab.jpg']
};

export function cityPhoto(id, width) { return chosen('city', id, width) || photo(CITY_PHOTOS[id], width); }
export function placePhoto(id, width) { return chosen('place', id, width) || photo(PLACE_PHOTOS[id], width); }
export function programPhoto(id, width) { return chosen('program', id, width) || photo(PROGRAM_PHOTOS[id], width); }
export function extraPhoto(id, n, width) {
  const set = EXTRA_PHOTOS[id];
  return photo(set ? set[n % set.length] : CITY_PHOTOS[id], width);
}
