// Landmarks shown in the home-page "important places" section, filtered by city id
// (ids match CITIES in tour-data.js).
export const BASE_PLACES = [
  {
    id: 'pyramids', city: 'giza', hours: '3 hrs', open: '08:00 – 17:00',
    en: { name: 'Pyramids of Giza', kicker: 'Old Kingdom · 2560 BC', body: 'Three pyramids, six queens\u2019 pyramids and the Sphinx on one plateau at the edge of the city. Khufu\u2019s is the only one you can go inside, and the interior is a hot, low climb rather than a walk.', tip: 'Go at opening. The panorama point is a five-minute drive west of the ticket gate.' },
    ar: { name: 'أهرامات الجيزة', kicker: 'الدولة القديمة · ٢٥٦٠ ق.م', body: 'ثلاثة أهرامات وستة أهرامات للملكات وأبو الهول على هضبة واحدة عند حدود المدينة. هرم خوفو هو الوحيد الذي يمكن دخوله، والداخل صعود منخفض حار لا مجرد تجوّل.', tip: 'اذهب عند الافتتاح. نقطة المنظر البانورامي على خمس دقائق بالسيارة غربًا من بوابة التذاكر.' }
  },
  {
    id: 'gem', city: 'giza', hours: '4 hrs', open: '09:00 – 18:00',
    en: { name: 'Grand Egyptian Museum', kicker: 'Opened 2025 · 50,000 objects', body: 'The largest archaeological museum built for a single civilisation. Tutankhamun\u2019s complete burial assemblage is here, over 5,000 pieces shown together for the first time since 1922.', tip: 'The hanging obelisk and the grand staircase are free to see from the atrium.' },
    ar: { name: 'المتحف المصري الكبير', kicker: 'افتُتح ٢٠٢٥ · ٥٠٠٠٠ قطعة', body: 'أكبر متحف أثري بُني لحضارة واحدة. مقتنيات توت عنخ آمون كاملة هنا، أكثر من ٥٠٠٠ قطعة تُعرض مجتمعة لأول مرة منذ ١٩٢٢.', tip: 'المسلة المعلقة والسلم العظيم يمكن رؤيتهما من البهو دون تذكرة.' }
  },
  {
    id: 'khanelkhalili', city: 'cairo', hours: '2 hrs', open: 'Daily until late',
    en: { name: 'Khan el-Khalili', kicker: 'Fatimid Cairo · 14th century', body: 'A working market, not a museum: coppersmiths, perfume houses and a coffee house that has been open since 1773. The lanes behind the main run are where the craftsmen still work.', tip: 'Evening is better than afternoon. Prices open high and are expected to be discussed.' },
    ar: { name: 'خان الخليلي', kicker: 'القاهرة الفاطمية · القرن الرابع عشر', body: 'سوق يعمل فعلًا لا متحفًا: نحّاسون وبيوت عطور ومقهى مفتوح منذ ١٧٧٣. الحارات خلف الممر الرئيسي هي حيث ما زال الصنّاع يعملون.', tip: 'المساء أفضل من العصر. الأسعار تبدأ مرتفعة والنقاش متوقّع.' }
  },
  {
    id: 'citadel', city: 'cairo', hours: '2.5 hrs', open: '09:00 – 17:00',
    en: { name: 'Citadel and Muhammad Ali Mosque', kicker: 'Ayyubid · 1176', body: 'Saladin\u2019s fortress on the Mokattam spur, held by every ruler of Egypt for seven hundred years. The alabaster mosque inside it dates from the 1830s and looks over the whole city.', tip: 'The clearest view of the pyramids from central Cairo is from the eastern terrace.' },
    ar: { name: 'القلعة ومسجد محمد علي', kicker: 'أيوبية · ١١٧٦', body: 'قلعة صلاح الدين على مقطم، حكمها كل حاكم لمصر سبعة قرون. مسجد الألبستر داخلها من ثلاثينيات القرن التاسع عشر ويطل على المدينة كلها.', tip: 'أوضح مشهد للأهرامات من وسط القاهرة يكون من الشرفة الشرقية.' }
  },
  {
    id: 'karnak', city: 'luxor', hours: '3 hrs', open: '06:00 – 17:30',
    en: { name: 'Karnak Temple', kicker: 'Built over 2,000 years', body: 'The largest religious building ever raised. The Hypostyle Hall alone holds 134 columns, the tallest of them twenty-four metres, and thirty pharaohs added to the site in turn.', tip: 'Early morning light comes through the hall from the east, which is the shot everyone wants.' },
    ar: { name: 'معبد الكرنك', kicker: 'بُني على ألفي عام', body: 'أكبر بناء ديني أُقيم على الأرض. قاعة الأعمدة وحدها بها ١٣٤ عمودًا أطولها أربعة وعشرون مترًا، وثلاثون فرعونًا أضافوا إلى الموقع بالتوالي.', tip: 'ضوء الصباح الباكر يدخل القاعة من الشرق، وهي الصورة التي يريدها الجميع.' }
  },
  {
    id: 'kings', city: 'luxor', hours: '3 hrs', open: '06:00 – 17:00',
    en: { name: 'Valley of the Kings', kicker: '63 tombs · New Kingdom', body: 'Sixty-three tombs cut into limestone across the river from Luxor. The standard ticket admits you to three; Seti I and Tutankhamun are priced separately and Seti I is the finest painted tomb in Egypt.', tip: 'Take the west bank before 08:00 — by ten the valley holds heat like an oven.' },
    ar: { name: 'وادي الملوك', kicker: '٦٣ مقبرة · الدولة الحديثة', body: 'ثلاث وستون مقبرة محفورة في الحجر الجيري عبر النهر من الأقصر. التذكرة العادية تدخلك ثلاثًا؛ سيتي الأول وتوت عنخ آمون بتذاكر منفصلة، ومقبرة سيتي الأول أجمل مقبرة مرسومة في مصر.', tip: 'اعبر إلى الضفة الغربية قبل الثامنة — بحلول العاشرة يحتفظ الوادي بالحرارة كالفرن.' }
  },
  {
    id: 'philae', city: 'aswan', hours: '2.5 hrs', open: '07:00 – 16:00',
    en: { name: 'Philae Temple', kicker: 'Ptolemaic · moved 1980', body: 'A temple to Isis that was cut into 40,000 blocks and rebuilt on higher ground when Lake Nasser rose. You reach it by motorboat, which is half of why it is memorable.', tip: 'The last boats back leave around four. Confirm the return with your boatman before landing.' },
    ar: { name: 'معبد فيلة', kicker: 'بطلمي · نُقل ١٩٨٠', body: 'معبد لإيزيس قُطع إلى ٤٠٠٠٠ كتلة وأُعيد بناؤه على أرض أعلى عندما ارتفعت بحيرة ناصر. تصل إليه بقارب، وهذا نصف سبب بقائه في الذاكرة.', tip: 'آخر القوارب تعود نحو الرابعة. أكّد موعد العودة مع القارب قبل النزول.' }
  },
  {
    id: 'abusimbel', city: 'aswan', hours: '2 hrs', open: '05:00 – 18:00',
    en: { name: 'Abu Simbel', kicker: 'Ramesses II · 1264 BC', body: 'Two rock temples with four twenty-metre colossi at the front, relocated block by block in the 1960s. Twice a year the sun reaches the inner sanctuary and lights three of the four seated gods.', tip: 'Convoys leave Aswan around 04:00. Flying in gives you an hour on site and back by lunch.' },
    ar: { name: 'أبو سمبل', kicker: 'رمسيس الثاني · ١٢٦٤ ق.م', body: 'معبدان محفوران في الصخر بأربعة تماثيل ضخمة بعشرين مترًا في الواجهة، نُقلا كتلة كتلة في الستينيات. مرتين في العام تصل الشمس إلى قدس الأقداس فتضيء ثلاثة من الأربعة الجالسين.', tip: 'القوافل تنطلق من أسوان نحو الرابعة فجرًا. الطيران يمنحك ساعة في الموقع وعودة قبل الغداء.' }
  },
  {
    id: 'giftun', city: 'hurghada', hours: 'Full day', open: 'Boats 08:00',
    en: { name: 'Giftun Island reefs', kicker: 'Red Sea National Park', body: 'Fringing reef in ten metres of water with visibility that regularly passes thirty. The island itself is protected, so the day is spent on the boat and in the water rather than on the sand.', tip: 'Pick a wooden day boat over a large catamaran; fewer people in the water at each stop.' },
    ar: { name: 'شعاب جزيرة الجفتون', kicker: 'محمية البحر الأحمر', body: 'شعاب حاجزة في عشرة أمتار من الماء بمدى رؤية يتجاوز الثلاثين بانتظام. الجزيرة نفسها محمية، فاليوم يمضي على القارب وفي الماء لا على الرمل.', tip: 'اختر قاربًا خشبيًا يوميًا لا كاتاماران كبيرًا؛ عدد أقل في الماء عند كل محطة.' }
  },
  {
    id: 'rasmohammed', city: 'sharm', hours: 'Full day', open: 'Park 08:00 – 17:00',
    en: { name: 'Ras Mohammed', kicker: 'National park · 1983', body: 'The tip of Sinai, where the Gulfs of Suez and Aqaba meet and the current pushes nutrients over the wall. Shark and Yolanda reefs are the reason divers plan trips around this park.', tip: 'Mangrove channel and the Hidden Bay are worth the drive even if you do not dive.' },
    ar: { name: 'رأس محمد', kicker: 'محمية طبيعية · ١٩٨٣', body: 'طرف سيناء، حيث يلتقي خليجا السويس والعقبة ويدفع التيار الغذاء فوق الجدار. شعاب شارك ويولاندا هي سبب تخطيط الغواصين لرحلاتهم حول هذه المحمية.', tip: 'قناة المانجروف والخليج المخفي تستحقان الطريق حتى إن لم تغُص.' }
  },
  {
    id: 'bibliotheca', city: 'alex', hours: '2 hrs', open: '10:00 – 19:00',
    en: { name: 'Bibliotheca Alexandrina', kicker: 'Opened 2002', body: 'A disc of grey Aswan granite tilted towards the sea, carved with characters from every writing system in use. Eleven cascading floors, four museums and a reading room that seats two thousand.', tip: 'The antiquities museum in the basement is included and usually empty.' },
    ar: { name: 'مكتبة الإسكندرية', kicker: 'افتُتحت ٢٠٠٢', body: 'قرص من جرانيت أسوان الرمادي مائل نحو البحر، منقوش بحروف من كل نظام كتابة مستخدم. أحد عشر طابقًا متدرجًا وأربعة متاحف وقاعة قراءة تتسع لألفين.', tip: 'متحف الآثار في الطابق السفلي مشمول بالتذكرة وعادة ما يكون خاليًا.' }
  },
  {
    id: 'siwaoasis', city: 'siwa', hours: '2 days', open: 'Year round',
    en: { name: 'Shali and the salt lakes', kicker: 'Oasis · 13th century fortress', body: 'A mud-brick fortress town melting slowly back into the ground, surrounded by salt lakes so dense you float without effort. Eight hours from Cairo and the quietest place in Egypt.', tip: 'Stay for sunset at Fatnas Island; the drive back is dark and slow, so plan on it.' },
    ar: { name: 'شالي والبحيرات المالحة', kicker: 'واحة · قلعة من القرن الثالث عشر', body: 'مدينة قلعة من الطوب اللبن تعود ببطء إلى الأرض، تحيط بها بحيرات مالحة كثيفة تطفو فيها دون جهد. ثماني ساعات من القاهرة وأهدأ مكان في مصر.', tip: 'ابقَ لغروب الشمس في جزيرة فطناس؛ طريق العودة مظلم وبطيء فاحسب له.' }
  },
  {
    id: 'bluehole', city: 'dahab', hours: 'Half day', open: 'Daily',
    en: { name: 'The Blue Hole', kicker: 'Sinai coast · 100 m deep', body: 'A submerged sinkhole a few metres from the shore road, ringed by reef at six metres. Snorkelling the rim is calm and shallow; the depth beyond it is for technical divers only.', tip: 'Snorkel the Bells side in the morning, then eat at the shacks above the bay.' },
    ar: { name: 'البلو هول', kicker: 'ساحل سيناء · ١٠٠ متر عمقًا', body: 'حوض غائر على أمتار من طريق الساحل، تحيط به الشعاب عند ستة أمتار. الغطس السطحي على الحافة هادئ وضحل؛ العمق بعدها للغواصين الفنيين فقط.', tip: 'اغطس عند جهة البِلز صباحًا ثم تناول الطعام في الأكشاك أعلى الخليج.' }
  }
];

export const BASE_PLACE_UI = {
  en: { kicker: 'Important places', title: 'The places worth planning a trip around.', body: 'Thirteen sites our guides take people to most. Filter by city, then open one to read what it is and how long it takes.', filterAll: 'All cities', city: 'City', hours: 'Time needed', open: 'Opening hours', tip: 'Guide\u2019s tip', close: 'Close', see: 'Programmes here', none: 'No places listed for this city yet.' },
  ar: { kicker: 'أماكن مهمة', title: 'الأماكن التي تستحق أن تُخطّط رحلة حولها.', body: 'ثلاثة عشر موقعًا يأخذ مرشدونا الناس إليها أكثر من غيرها. صفِّ بالمدينة، ثم افتح واحدًا لتقرأ ما هو وكم يستغرق.', filterAll: 'كل المدن', city: 'المدينة', hours: 'الوقت اللازم', open: 'مواعيد العمل', tip: 'نصيحة المرشد', close: 'إغلاق', see: 'برامج هنا', none: 'لا أماكن مسجلة لهذه المدينة بعد.' }
};


// ---- Places as edited in Admin → Places & destinations: text and hours per
// place, hidden places, and new ones.
const TPD = (typeof window !== 'undefined' && window.TPData) ? window.TPData : null;
// Recomputed whenever the data changes, so a page always reads the current copy.
function live(fn) { if (TPD) { TPD.onChange(fn); TPD.ready().then(fn, () => {}); } }

export function mergePlace(x, e) {
  if (!e) return x;
  return Object.assign({}, x, e.city ? { city: e.city } : {}, e.hours ? { hours: e.hours } : {}, e.open ? { open: e.open } : {},
    { hidden: !!e.hidden, en: Object.assign({}, x.en, e.en || {}), ar: Object.assign({}, x.ar, e.ar || {}) });
}

function effectivePlaces() {
  const PDB = TPD ? TPD.db() : null;
  return PDB
  ? BASE_PLACES.map((x) => mergePlace(x, (PDB.placeEdits || {})[x.id])).concat((PDB.placesExtra || []).map((x) => mergePlace(x, (PDB.placeEdits || {})[x.id]))).filter((x) => !x.hidden)
  : BASE_PLACES;
}
export let PLACES = effectivePlaces();
live(() => { PLACES = effectivePlaces(); });

// The section's headings, as edited in Admin → Pages & texts (keys prefixed pu_).
export let PLACE_UI = BASE_PLACE_UI;
function computePlaceUi() {
  const d = TPD ? TPD.db() : null, c = (d && d.content) || {};
  const pick = (o) => { const r = {}; Object.keys(o || {}).forEach((k) => { if (k.indexOf('pu_') === 0) r[k.slice(3)] = o[k]; }); return r; };
  PLACE_UI = { en: Object.assign({}, BASE_PLACE_UI.en, pick(c.en)), ar: Object.assign({}, BASE_PLACE_UI.ar, pick(c.ar)) };
}
computePlaceUi();
live(computePlaceUi);
