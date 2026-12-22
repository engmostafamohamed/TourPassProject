/**
 * Which photograph belongs to which city and which place, and what each one shows.
 *
 * The two maps are `CITY_PHOTOS` and `PLACE_PHOTOS` from `design/tour-photos.js`, and
 * `photos.spec.mts` reads that file and asserts these are still equal to it — a copied map is
 * right until somebody edits the original, and this project has three times been caught by two
 * copies of one rule.
 *
 * The alt text is **ours**. The prototype has none: it renders every photograph as a CSS
 * background, which needs no alt and gives a screen reader nothing. Every traveller-facing text
 * exists in English and Arabic (CLAUDE.md).
 */

/**
 * The prototype's own `slug()`, ported exactly: lower case, drop the extension, every run of
 * anything else becomes one hyphen, no hyphen at either end.
 *
 * It is what turns `Coral reef in Ras Muhammad nature park.JPG` into the name of the file that
 * is actually bundled, so the maps above can go on naming Wikimedia's originals.
 */
export function slugOf(file: string): string {
  return file
    .toLowerCase()
    .replace(/\.(jpe?g|png)$/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** `design/tour-photos.js` → `CITY_PHOTOS`. Keyed by the city id the catalogue uses. */
export const CITY_PHOTOS: Readonly<Record<string, string>> = {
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
  bahariya: 'White Desert, Egypt.jpg',
};

/** `design/tour-photos.js` → `PLACE_PHOTOS`. */
export const PLACE_PHOTOS: Readonly<Record<string, string>> = {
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
  bluehole: 'Blue Whole, Dahab.jpg',
};

/**
 * What each bundled photograph shows, for somebody who cannot see it.
 *
 * Keyed by slug, so one description serves every city and place that uses the same file — the
 * Citadel photograph is both the city of Cairo and the place `citadel`, and describing the same
 * picture twice is two descriptions that can disagree.
 *
 * **Three of the maps' files were never bundled** — Giftoun Island, Marsa Alam and the White
 * Desert — so Hurghada, Marsa Alam and the place `giftun` have no photograph and no entry here.
 * That is the prototype's gap, not a missing step: `fromLibrary` answers them with an empty SVG.
 */
export const ALT: Readonly<Record<string, { en: string; ar: string }>> = {
  'abu-simbel-temple-may-30-2007': {
    en: 'The rock-cut front of the Great Temple of Abu Simbel',
    ar: 'واجهة معبد أبو سمبل الكبير المنحوتة في الصخر',
  },
  'abu-simbel-temples': {
    en: 'The colossal seated statues of Ramesses II at Abu Simbel',
    ar: 'تماثيل رمسيس الثاني الجالسة الضخمة في أبو سمبل',
  },
  'blue-whole-dahab': {
    en: 'The Blue Hole at Dahab, where the reef drops away a few metres from the shore',
    ar: 'البلو هول في دهب، حيث تنحدر الشعاب إلى العمق على بعد أمتار من الشاطئ',
  },
  'cairo-citadel-and-mosque-of-muhammad-ali': {
    en: 'The domes and minarets of the Mosque of Muhammad Ali above the Citadel of Cairo',
    ar: 'قباب ومآذن مسجد محمد علي فوق قلعة القاهرة',
  },
  'coral-reef-in-ras-muhammad-nature-park': {
    en: 'A coral reef and shoaling fish in Ras Muhammad National Park',
    ar: 'شعاب مرجانية وأسراب من الأسماك في محمية رأس محمد',
  },
  'egypt-alexandria-bibliotheca-alexandrina': {
    en: 'The sloping glass disc of the Bibliotheca Alexandrina',
    ar: 'القرص الزجاجي المائل لمكتبة الإسكندرية',
  },
  'grand-egyptian-museum-giza-gg-egy-47902615061': {
    en: 'The stone entrance front of the Grand Egyptian Museum at Giza',
    ar: 'الواجهة الحجرية لمدخل المتحف المصري الكبير بالجيزة',
  },
  'great-hypostyle-hall-karnak': {
    en: 'The carved columns of the Great Hypostyle Hall at Karnak',
    ar: 'أعمدة قاعة الأعمدة الكبرى المنقوشة في الكرنك',
  },
  'great-sphinx-of-giza-2': {
    en: 'The Great Sphinx of Giza, with a pyramid rising behind it',
    ar: 'أبو الهول بالجيزة ومن خلفه أحد الأهرامات',
  },
  'luxor-temple-luxor-egypt': {
    en: 'Luxor Temple and its avenue of columns, lit after sunset',
    ar: 'معبد الأقصر وطريق أعمدته، مضاءً بعد الغروب',
  },
  'oasis-siwa-egypt-2007-05-073-869533410': {
    en: 'Palm groves and salt lakes in the Siwa Oasis',
    ar: 'بساتين النخيل والبحيرات المالحة في واحة سيوة',
  },
  'shop-at-khan-el-khalili': {
    en: 'A lamp and lantern shop in the Khan el-Khalili bazaar',
    ar: 'محل مصابيح وفوانيس في خان الخليلي',
  },
  'sphinx-and-pyramids-of-giza-panorama': {
    en: 'The Sphinx and the three pyramids of Giza in one wide view',
    ar: 'أبو الهول وأهرامات الجيزة الثلاثة في مشهد عريض واحد',
  },
  'the-hypostyle-hall-of-the-temple-of-isis-philae-egypt-49832615611': {
    en: 'The hypostyle hall of the Temple of Isis on the island of Philae',
    ar: 'قاعة الأعمدة في معبد إيزيس بجزيرة فيلة',
  },
  'valley-of-the-kings-panorama': {
    en: 'The Valley of the Kings, cut into the hills of the west bank at Luxor',
    ar: 'وادي الملوك المحفور في تلال البر الغربي بالأقصر',
  },
};

/** Where a catalogue photograph lives in the bucket. */
export function photoKey(slug: string): string {
  return `catalog/photos/${slug}.jpg`;
}
