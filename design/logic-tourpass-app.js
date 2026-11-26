(window.__DC_LOGIC = window.__DC_LOGIC || {})["13etgog_254970"] = function (DCLogic, StreamableLogic, React) {

const VOUCHERS = [
  { code: 'TP-WELCOME10', kind: 'pct', value: 10, title: '10% off any package', titleAr: '١٠٪ على أي باقة', terms: 'One booking, any programme. Not valid with a flash deal.', termsAr: 'حجز واحد على أي برنامج. لا تُجمع مع عرض سريع.', expires: '30 Sep 2026', expiresAr: '٣٠ سبتمبر ٢٠٢٦', dark: true },
  { code: 'TP-NILE250', kind: 'flat', value: 250, title: '$250 off the Nile cruise', titleAr: '٢٥٠ دولارًا على الرحلة النيلية', terms: 'Applies to the four-night Luxor to Aswan cruise only.', termsAr: 'تنطبق على رحلة الأقصر–أسوان أربع ليالٍ فقط.', expires: '15 Oct 2026', expiresAr: '١٥ أكتوبر ٢٠٢٦', dark: false },
  { code: 'TP-BALLOON', kind: 'addon', value: 0, title: 'Free balloon ride in Luxor', titleAr: 'رحلة بالون مجانية في الأقصر', terms: 'Added to any Luxor programme of three nights or more.', termsAr: 'تُضاف لأي برنامج في الأقصر ثلاث ليالٍ أو أكثر.', expires: '31 Dec 2026', expiresAr: '٣١ ديسمبر ٢٠٢٦', dark: false },
  { code: 'TP-FRIEND75', kind: 'flat', value: 75, title: '$75 to give away', titleAr: '٧٥ دولارًا لإهدائها', terms: 'Gift this to a friend. They can use it on a first booking.', termsAr: 'أهدها لصديق ليستخدمها في أول حجز له.', expires: '28 Feb 2027', expiresAr: '٢٨ فبراير ٢٠٢٧', dark: false }
];

const ADDONS = [
  { id: 'balloon', label: 'Balloon over Luxor', ar: 'بالون على الأقصر', price: 120 },
  { id: 'dive', label: 'Two-tank dive day', ar: 'يوم غوص بأسطوانتين', price: 95 },
  { id: 'cruisenight', label: 'Extra cruise night', ar: 'ليلة إضافية على الباخرة', price: 180 },
  { id: 'quad', label: 'Desert quad evening', ar: 'أمسية دراجات في الصحراء', price: 60 },
  { id: 'felucca', label: 'Private felucca dinner', ar: 'عشاء على فلوكة خاصة', price: 45 }
];

const ICO = {
  plane: 'M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z',
  chart: 'M3 3v16a2 2 0 0 0 2 2h16M7 16l4-4 4 4 6-6',
  ticket: 'M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2ZM13 5v2M13 17v2M13 11v2',
  award: 'M12 15a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM8.21 13.89 7 23l5-3 5 3-1.21-9.12',
  gift: 'M20 12v10H4V12M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z',
  tag: 'M12.6 2.6A2 2 0 0 0 11.2 2H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8.7 8.7a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4zM7.5 7.5h.01',
  pin: 'M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0ZM12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  msg: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z',
  star: 'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z',
  wallet: 'M21 12V7H5a2 2 0 0 1 0-4h14v4M3 5v14a2 2 0 0 0 2 2h16v-5M18 12a2 2 0 0 0 0 4h4v-4Z'
};

const KINDS = {
  trip: { ico: ICO.pin, bg: 'var(--brand-soft)', fg: 'var(--brand)' },
  deal: { ico: ICO.tag, bg: 'rgba(255,62,29,.12)', fg: 'var(--danger)' },
  review: { ico: ICO.star, bg: 'rgba(255,171,0,.16)', fg: '#b47800' },
  voucher: { ico: ICO.gift, bg: 'rgba(255,171,0,.16)', fg: '#b47800' },
  message: { ico: ICO.msg, bg: 'rgba(3,195,236,.14)', fg: '#0284a8' },
  points: { ico: ICO.award, bg: 'var(--brand-soft)', fg: 'var(--brand)' },
  wallet: { ico: ICO.wallet, bg: 'rgba(113,221,55,.16)', fg: '#3f8f1a' }
};

// Each notification carries where it leads; opening one marks it read.
const NOTIFS = [
  { id: 'n1', kind: 'trip', when: ['12 min ago', 'منذ ١٢ دقيقة'], to: { view: 'trips', trip: 0 },
    en: ['Your Cairo guide is confirmed', 'Hesham meets you at arrivals with a TourPass board. His number is in My trips.'],
    ar: ['تم تأكيد مرشدك في القاهرة', 'يستقبلك هشام في صالة الوصول بلوحة TourPass. رقمه في «رحلاتي».'] },
  { id: 'n2', kind: 'deal', when: ['1 hour ago', 'منذ ساعة'], to: { view: 'deals' },
    en: ['Nile cruise is 18% off until Friday', 'Four cabins left at this price.'],
    ar: ['الرحلة النيلية بخصم ١٨٪ حتى الجمعة', 'بقيت أربع كبائن بهذا السعر.'] },
  { id: 'n3', kind: 'review', when: ['3 hours ago', 'منذ ٣ ساعات'], to: { view: 'program', sel: 'dahabday', reviews: true },
    en: ['TourPass replied on a trip you took', 'A new reply in the Dahab reviews.'],
    ar: ['رد TourPass على رحلة قمت بها', 'رد جديد في تقييمات دهب.'] },
  { id: 'n4', kind: 'voucher', when: ['Yesterday', 'أمس'], to: { view: 'vouchers' },
    en: ['A welcome voucher landed in your wallet', '10% off any package · TP-WELCOME10'],
    ar: ['وصلت قسيمة ترحيب إلى محفظتك', '١٠٪ على أي باقة · TP-WELCOME10'] },
  { id: 'n5', kind: 'message', when: ['Yesterday', 'أمس'], to: { view: 'messages' },
    en: ['Hesham sent you a message', 'The balloon add-on is still open for the Luxor leg.'],
    ar: ['أرسل لك هشام رسالة', 'إضافة البالون ما زالت متاحة في الأقصر.'] },
  { id: 'n6', kind: 'points', when: ['12 Aug', '١٢ أغسطس'], to: { view: 'loyalty' },
    en: ['You earned 1,240 points', 'From your Egypt in 11 days booking.'],
    ar: ['حصلت على ١٢٤٠ نقطة', 'من حجز «مصر في ١١ يومًا».'] },
  { id: 'n7', kind: 'wallet', when: ['4 Aug', '٤ أغسطس'], to: { view: 'wallet' },
    en: ['$180 refund is in your wallet', 'From the Dahab day trip.'],
    ar: ['استرداد ١٨٠ دولارًا في محفظتك', 'من رحلة دهب اليومية.'] }
];

// Seed reviews; replies nest to any depth and render as one indented thread.
const REVIEW_POOL = [
  { id: 'a', name: 'Sarah Whitfield', rating: 5, likes: 24, when: ['3 weeks ago', 'منذ ٣ أسابيع'],
    text: ['Every pickup was on time and our guide knew the history without reading from a script. Worth every pound.', 'كل مواعيد النقل كانت دقيقة ومرشدنا يعرف التاريخ دون أن يقرأ من ورقة. تستحق كل جنيه.'],
    replies: [{ id: 'a1', name: 'TourPass', staff: true, likes: 6, when: ['3 weeks ago', 'منذ ٣ أسابيع'],
      text: ['Thank you, Sarah — we have passed this on to Hesham.', 'شكرًا يا سارة — أوصلنا كلامك لهشام.'],
      replies: [{ id: 'a1a', name: 'Sarah Whitfield', likes: 2, when: ['2 weeks ago', 'منذ أسبوعين'],
        text: ['Please do. We are already planning the next one.', 'من فضلكم. نخطط للرحلة القادمة بالفعل.'], replies: [] }] }] },
  { id: 'b', name: 'Youssef Kamal', rating: 4, likes: 11, when: ['1 month ago', 'منذ شهر'],
    text: ['Great day overall. The lunch stop was crowded, so I would ask for an earlier slot next time.', 'يوم رائع عمومًا. مكان الغداء كان مزدحمًا، لذا سأطلب موعدًا أبكر المرة القادمة.'],
    replies: [{ id: 'b1', name: 'Lina Haddad', likes: 3, when: ['4 weeks ago', 'منذ ٤ أسابيع'],
      text: ['Same for us — the 11:30 lunch was much quieter.', 'نفس الشيء معنا — غداء ١١:٣٠ كان أهدأ بكثير.'], replies: [] }] },
  { id: 'c', name: 'Marco Bellini', rating: 5, likes: 17, when: ['2 months ago', 'منذ شهرين'],
    text: ['Small group, no rushing, and the photo stops were chosen by someone who actually takes photos.', 'مجموعة صغيرة بلا استعجال، ونقاط التصوير اختارها شخص يصوّر فعلًا.'], replies: [] },
  { id: 'd', name: 'Emma Schulz', rating: 5, likes: 9, when: ['2 months ago', 'منذ شهرين'],
    text: ['Booked for my parents. They came back asking when they can go again.', 'حجزت لوالديّ وعادا يسألان متى يمكنهما الذهاب مجددًا.'],
    replies: [{ id: 'd1', name: 'TourPass', staff: true, likes: 4, when: ['2 months ago', 'منذ شهرين'],
      text: ['That is the best review we can get. Thank you, Emma.', 'هذا أفضل تقييم يمكن أن نحصل عليه. شكرًا يا إيما.'], replies: [] }] },
  { id: 'e', name: 'Omar Farouk', rating: 4, likes: 6, when: ['3 months ago', 'منذ ٣ أشهر'],
    text: ['Hotel was fine rather than special, but the itinerary itself is excellent.', 'الفندق كان مقبولًا لا مميزًا، لكن البرنامج نفسه ممتاز.'], replies: [] },
  { id: 'f', name: 'Aiko Tanaka', rating: 5, likes: 13, when: ['4 months ago', 'منذ ٤ أشهر'],
    text: ['Clear instructions before the trip and a WhatsApp group that someone actually answered.', 'تعليمات واضحة قبل الرحلة ومجموعة واتساب يرد عليها أحد فعلًا.'], replies: [] }
];

const TIERS = [
  { id: 'explorer', en: 'Explorer', ar: 'المستكشف', from: 0, perks: [['5% back as points', '٥٪ تُرد كنقاط'], ['Free date changes', 'تغيير التواريخ مجانًا']] },
  { id: 'nile', en: 'Nile', ar: 'النيل', from: 2500, perks: [['8% back as points', '٨٪ تُرد كنقاط'], ['Free room upgrade once a year', 'ترقية غرفة مجانًا سنويًا'], ['Priority guide booking', 'أولوية في حجز المرشد']] },
  { id: 'pharaoh', en: 'Pharaoh', ar: 'الفرعون', from: 6000, perks: [['12% back as points', '١٢٪ تُرد كنقاط'], ['Airport fast track', 'مسار سريع في المطار'], ['One free add-on per trip', 'إضافة مجانية كل رحلة'], ['Dedicated planner', 'مخطط مخصص']] }
];

const REDEEM = [
  { id: 'r50', pts: 1000, kind: 'flat', value: 50, feature: 'discount', hours: 72,
    en: '$50 off any booking', ar: '٥٠ دولارًا على أي حجز',
    perksEn: ['Comes off the total before the deposit is worked out', 'Works on any programme, any city', 'Stacks with wallet balance and points'],
    perksAr: ['يُخصم من الإجمالي قبل حساب العربون', 'يصلح لأي برنامج وأي مدينة', 'يُجمع مع رصيد المحفظة والنقاط'] },
  { id: 'r120', pts: 2000, kind: 'flat', value: 120, feature: 'discount', hours: 48,
    en: '$120 off a package', ar: '١٢٠ دولارًا على باقة',
    perksEn: ['Biggest cash discount we issue for points', 'Packages of five nights or more', 'Transferable to one other traveller on the booking'],
    perksAr: ['أكبر خصم نقدي نصدره مقابل النقاط', 'الباقات من خمس ليالٍ أو أكثر', 'قابل للتحويل لمسافر آخر في نفس الحجز'] },
  { id: 'rballoon', pts: 3500, kind: 'addon', value: 0, feature: 'addon', hours: 120,
    en: 'Balloon ride in Luxor', ar: 'رحلة بالون في الأقصر',
    perksEn: ['Sunrise flight, about 45 minutes over the west bank', 'Hotel pickup and drop-off included', 'Rebooked free if the wind grounds the flight'],
    perksAr: ['رحلة شروق نحو ٤٥ دقيقة فوق الضفة الغربية', 'النقل من الفندق وإليه مشمول', 'إعادة الحجز مجانًا إذا منعت الريح الطيران'] },
  { id: 'rnight', pts: 5000, kind: 'addon', value: 0, feature: 'addon', hours: 168,
    en: 'Extra hotel night', ar: 'ليلة فندقية إضافية',
    perksEn: ['One extra night at your booked hotel', 'Same room grade, breakfast included', 'Added at either end of the trip'],
    perksAr: ['ليلة إضافية في فندق حجزك', 'نفس درجة الغرفة والإفطار مشمول', 'تُضاف في بداية الرحلة أو نهايتها'] }
];

const METHODS = [
  { id: 'instapay', en: 'InstaPay', ar: 'إنستاباي', noteEn: 'Approve in your banking app', noteAr: 'وافق من تطبيق بنكك', instant: true },
  { id: 'card', en: 'Card', ar: 'بطاقة', noteEn: 'Visa, Mastercard, Meeza', noteAr: 'فيزا، ماستركارد، ميزة', instant: true },
  { id: 'mwallet', en: 'Mobile wallet', ar: 'محفظة موبايل', noteEn: 'Vodafone Cash, Etisalat Cash, Orange Cash, WE Pay', noteAr: 'فودافون كاش واتصالات كاش وأورنج كاش ووي باي', instant: true },
  { id: 'fawry', en: 'Fawry', ar: 'فوري', noteEn: 'Pay at any outlet with a code', noteAr: 'ادفع في أي منفذ بكود', instant: false },
  { id: 'wallet', en: 'Wallet balance', ar: 'رصيد المحفظة', noteEn: 'Pay from your TourPass balance', noteAr: 'ادفع من رصيد TourPass', instant: true },
  { id: 'bank', en: 'Bank transfer', ar: 'تحويل بنكي', noteEn: 'IBAN, clears in 1–2 days', noteAr: 'آيبان، يستغرق يوم أو يومين', instant: false },
  { id: 'cash', en: 'Cash on arrival', ar: 'نقدًا عند الوصول', noteEn: 'Deposit now, rest to your guide', noteAr: 'العربون الآن والباقي للمرشد', instant: false }
];

const HOTELS = [{ id: 3, label: '3-star', ar: '٣ نجوم', mult: 1 }, { id: 4, label: '4-star', ar: '٤ نجوم', mult: 1.28 }, { id: 5, label: '5-star', ar: '٥ نجوم', mult: 1.7 }];
const TRANSPORT = [{ id: 'car', label: 'Private car', ar: 'سيارة خاصة', price: 0 }, { id: 'bus', label: 'Minibus', ar: 'ميني باص', price: -40 }, { id: 'flight', label: 'Domestic flights', ar: 'طيران داخلي', price: 210 }];
const MEALS = [{ id: 'bb', label: 'Bed & breakfast', ar: 'مبيت وإفطار', price: 0 }, { id: 'half', label: 'Half board', ar: 'نصف إقامة', price: 26 }, { id: 'full', label: 'Full board', ar: 'إقامة كاملة', price: 48 }];
const GUIDE_LANGS = [{ id: 'English', ar: 'الإنجليزية' }, { id: 'Arabic', ar: 'العربية' }, { id: 'French', ar: 'الفرنسية' }, { id: 'German', ar: 'الألمانية' }, { id: 'Spanish', ar: 'الإسبانية' }, { id: 'Italian', ar: 'الإيطالية' }];
const MAX_MEMBERS = 12;

// The traveller's own bookings. `current` is the stop they are standing on.
const MY_TRIPS = [
  { id: 'eg11', ref: 'TP-EG11-2647', when: ['14 Oct 2026', '١٤ أكتوبر ٢٠٢٦'], members: ['2 travelling', 'مسافران'], step: 2, current: 2, done: false, bookedHrsAgo: 6, iso: '2026-10-14', pax: 2 },
  { id: 'dahabday', ref: 'TP-DAHA-2612', when: ['2 Mar 2026', '٢ مارس ٢٠٢٦'], members: ['2 travelled', 'سافر اثنان'], step: 4, current: null, done: true, bookedHrsAgo: 4200, iso: '2026-03-02', pax: 2 }
];

// A transparent pixel: what a photo frame points at until its URL resolves,
// so no request is ever made for an unresolved template hole.
const PX = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

class Component extends DCLogic {
  state = {
    view: 'dash', city: 'all', ptype: 'all', band: 'all', sel: '', members: 2,
    favs: ['cruise'], favOpen: false, notifOpen: false, readIds: ['n6', 'n7'], minRate: 0,
    myReviews: {}, myReplies: [], liked: {}, replyTo: '', replyDraft: '', rvStars: 0, rvDraft: '', rvErr: '',
    paxIds: [], paxTouched: false, hoverCity: null,
    cur: 'usd', resident: false, curOpen: false, idOpen: false, natId: '', idErr: '',
    pmin: null, pmax: null, dragging: false, panel: '',
    coupon: '', couponOk: '', applied: '', owned: ['TP-WELCOME10', 'TP-NILE250', 'TP-BALLOON', 'TP-FRIEND75'],
    set: { wallet: true, code: true, gift: true, notify: true },
    editing: false, toast: '', read: false,
    pf: { name: 'Mostafa Mohammed', email: 'eng.mostafa155@gmail.com', phone: '+20 101 520 5152', nationality: 'Egyptian', passport: 'A21 448 902', dob: '1994-06-12', city: 'Cairo', emergency: '+20 100 224 8890' },
    bCities: ['cairo', 'luxor', 'aswan'], bDays: 8, bHotel: 4, bMembers: 2,
    bPlaces: { cairo: ['citadel'], luxor: ['karnak', 'kings'], aswan: ['philae'] },
    confirmCity: null, bookErr: '', places: null,
    payFrom: '', payMembers: 2, payAmount: 'deposit', payMethod: '', payPct: 50, payBack: '', payCz: {}, payCzPid: '', payRtOpen: {}, rv: null,
    ipa: '', mwNum: '', mwMode: 'app', mwPin: '', mwSms: '', failWhy: '', pickOther: false, collectEnd: 0, resendAt: 0, resent: false,
    approved: false, fawry: null, fawryCopied: false, smsSent: false, pk: null, ps: null, cardPick: '', saveCard: true,
    topStage: 'form', topCard: '', topOtp: '', topErr: '', topRef: '', topCustom: '', setOpen: false,
    accountPass: 'tourpass2026',
    pwOpen: false, pwOld: '', pwNew: '', pwNew2: '', pwErr: {}, pwDone: false,
    phOpen: false, phNew: '', phCode: '', phSent: false, phErr: '', phDone: false,
    payStage: 'form', payUseWallet: true, payUsePoints: false, payRef: '',
    card: { num: '', name: 'MOSTAFA MOHAMMED', mm: '', yy: '', cvc: '' }, cardOtp: '', payErr: {},
    walletCash: 180, points: 3480, redeemed: [],
    editTrip: null, editDate: '', editMembers: 2, cancelTrip: null, zoom: '', copied: '',
    msgRead: false, msgDraft: '', msgs: null, lastNow: Date.now(), msgWith: 'team', agents: [], msgAtt: null, msgAttBusy: false, msgAttErr: '', msgImg: null,
    askRedeem: null, active: {}, topOpen: false, topAmount: 100, topMethod: 'card',
    bTransport: 'car', bLang: 'English', bAddons: ['balloon'], bStart: '2026-11-14', bMeals: 'half',
    width: 1280, data: null, geo: null, stops: null, ph: null, lang: 'en', theme: 'light', ui: null,
    selTrip: null, selStop: null,
    // a booking waiting for payment: payFor is the one being paid, heldPop the one shown on arrival
    payFor: '', heldPop: '', heldFresh: false,
    // Messages: voice and translation (voice-kit.js)
    vkReady: false, vkAi: '', vkLoc: '', vkTo: 'off', vkVoice: 'woman', vkSpeed: '1', vkAuto: true, vkBar: false, vkRec: false,
    vkBusy: '', vkPrev: null, vkNote: null, vkHide: {}, vkSay: '', vkTick: 0, vkTrBusy: {}
  };

  componentDidMount() {
    Promise.all([import('./tour-data.js'), import('./tour-deals.js'), import('./app-strings.js'), import('./tour-route.js'), import('./tour-stops.js'), import('./tour-places.js'), import('./app-lang.js'), import('./tour-photos.js'), import('./tour-money.js'), import('./tour-i18n.js'), import('./pay-kit.js'), import('./pay-strings.js'), import('./route-view.js')])
      .then(([d, g, u, r, k, pl, xl, ph, mo, i18, pk, ps, rv]) => this.setState({ mo: mo, pk: pk, ps: ps, rv: rv, i18: i18,
        data: { CITIES: d.CITIES, TYPES: d.TYPES, PROGRAMS: d.PROGRAMS, BANDS: d.BANDS, DEALS: g.DEALS }, dayInfo: d.dayInfo,
        geo: { PLACES: r.PLACES, ROUTES: r.ROUTES, NILE: r.NILE, RED_SEA: r.RED_SEA, MED: r.MED },
        stops: k.STOPS, places: pl.PLACES, ph: ph,
        ui: { en: u.UI_EN, ar: u.UI_AR, es: xl.UI_ES, de: xl.UI_DE, fr: xl.UI_FR }, sel: d.PROGRAMS[0].id
      }));
    let savedTheme = 'light', savedLang = 'en';
    try { savedTheme = window.localStorage.getItem('tp-app-theme') || 'light'; savedLang = window.localStorage.getItem('tp-app-lang') || 'en'; } catch (e) {}
    this.setState({ theme: savedTheme, lang: savedLang });
    // a first visit opens in the language chosen in Admin → Settings
    let hadLang = false;
    try { hadLang = !!window.localStorage.getItem('tp-app-lang'); } catch (e) {}
    if (!hadLang && window.TPData) window.TPData.ready().then(() => {
      const S = window.TPData.settings() || {};
      const okL = (id) => id === 'en' || id === 'ar' || ((S.langs || []).some && (S.langs || []).some((x) => x && x.id === id && x.on !== false));
      if (S.defLang && S.defLang !== 'en' && okL(S.defLang) && this.state.lang !== S.defLang) { this.setState({ lang: S.defLang }); this.applyShell(this.state.theme, S.defLang); }
    }, () => {});
    if (hadLang && window.TPData) window.TPData.ready().then(() => {
      const S = window.TPData.settings() || {};
      const okL = (id) => id === 'en' || id === 'ar' || ((S.langs || []).some && (S.langs || []).some((x) => x && x.id === id && x.on !== false));
      if (!okL(this.state.lang)) { this.setState({ lang: 'en' }); this.applyShell(this.state.theme, 'en'); }
    }, () => {});
    try {
      const favs = JSON.parse(window.localStorage.getItem('tp-app-favs') || 'null');
      const seen = JSON.parse(window.localStorage.getItem('tp-app-read') || 'null');
      const restore = {};
      if (Array.isArray(favs)) restore.favs = favs;
      if (Array.isArray(seen)) restore.readIds = seen;
      this.setState(restore);
    } catch (e) {}
    this._tick = setInterval(() => this.setState({ lastNow: Date.now() }), 1000);
    this.applyShell(savedTheme, savedLang);
    // The traveller's account lives in the shared data: the Admin edits it, the App shows it.
    if (window.TPData) {
      window.TPData.ready().then(() => { this.syncClient(); this.checkHeld(); this.checkPlan(); }, () => {});
      this._offStore = window.TPData.onChange((external) => { if (external) this.refreshData(); this.syncClient(); });
    }
    this._onResize = () => this.setState({ width: window.innerWidth });
    window.addEventListener('resize', this._onResize);
    this.setState({ width: window.innerWidth });
    // Speaking, listening and translating in Messages: loaded on its own, nothing waits for it.
    this.vkInit();
  }

  componentWillUnmount() {
    window.removeEventListener('resize', this._onResize);
    if (this._offStore) this._offStore();
    if (this._tick) clearInterval(this._tick);
    this.akClear();
    if (this._toastT) clearTimeout(this._toastT);
    this.vkStopAll();
  }

  componentDidUpdate() {
    this.vkAutoCheck();
    // a section turned off in Admin → Settings opens the home screen instead
    if (this.appOff(this.state.view)) this.setState({ view: 'dash' });
  }
  // Admin → Settings → Client app → App sections
  appOff(id) {
    const S = (window.TPData && window.TPData.settings && window.TPData.settings()) || {}, sec = (S.app && S.app.sec) || {};
    return ['book', 'trips', 'custom', 'wallet', 'invoices', 'vouchers', 'deals', 'loyalty', 'messages'].indexOf(id) > -1 && sec[id] === false;
  }

  // Rebuilds the App's lists (vouchers, tiers, rewards, trips, notifications) from
  // the shared data and copies the traveller's figures into state.
  syncClient() {
    const TP = window.TPData;
    if (!TP || !TP.db()) return;
    const me = TP.client({ VOUCHERS: VOUCHERS, TIERS: TIERS, REDEEM: REDEEM, METHODS: METHODS, MY_TRIPS: MY_TRIPS, NOTIFS: NOTIFS });
    if (!me) return;
    const seen = this.seenMsgs(me.id);
    let unseen = 0;
    for (let i = me.msgs.length - 1; i >= Math.max(0, seen); i--) { if (!me.msgs[i].me) unseen++; }
    // the traveller's agents (booked through, or who wrote first), each with their own conversation
    const agents = me.agents || [];
    const patch = { me: me, meId: me.id, walletCash: me.wallet, points: me.points, owned: me.owned, msgs: me.msgs, myReviews: me.myReviews, agents: agents };
    if (this.state.msgWith !== 'team' && !agents.some((x) => x.id === this.state.msgWith)) patch.msgWith = 'team';
    // unread: the team's replies, and each agent's (not the conversation open now)
    const viewing = this.state.view === 'messages' ? (patch.msgWith || this.state.msgWith || 'team') : '';
    const teamUn = viewing === 'team' ? 0 : unseen, agUn = agents.reduce((a, x) => a + (x.id === viewing ? 0 : (x.unread || 0)), 0);
    Object.assign(patch, { msgTeamUn: teamUn, msgUnseen: teamUn + agUn, msgRead: teamUn + agUn === 0 });
    if (!this.state.editing) patch.pf = me.pf;
    if (me.pass) patch.accountPass = me.pass;
    if (viewing) {
      if (viewing === 'team') this.markMsgsSeen(me.id, me.msgs.length);
      this.msgSeen(viewing, me);
    }
    this.setState(patch);
  }
  // A trip picked on the Website before signing in becomes a booking held for this
  // traveller (TPData.pick); the App opens on it once, to pay or keep for later.
  checkHeld() {
    const TP = window.TPData;
    if (!TP || !TP.pick || !TP.session()) return;
    const show = () => {
      const r = TP.pick.ready();
      if (!r) return;
      TP.pick.seen();
      this.syncClient();
      this.setState({ heldPop: r.ref, heldFresh: !!r.fresh, notifOpen: false, favOpen: false });
    };
    if (TP.pick.get()) TP.pick.claim().then(show, show); else show();
  }
  // A custom trip planned with the Website's AI assistant (TPData.plan): the trip builder
  // opens on it once, with its cities, places, days, hotel, transport, meals and travellers.
  checkPlan() {
    const TP = window.TPData;
    if (!TP || !TP.plan || !TP.session()) return;
    const p = TP.plan.get();
    if (!p) return;
    const go = (cityList, places) => {
      const known = {};
      (cityList || []).forEach((c) => { known[c.id] = 1; });
      const cityOf = {};
      (places || []).forEach((x) => { cityOf[x.id] = x.city; });
      const cities = [], byCity = {};
      p.cities.forEach((c) => {
        if (!known[c.id]) return;
        if (cities.indexOf(c.id) < 0) cities.push(c.id);
        (c.places || []).forEach((pid) => {
          // a place belongs to its own city here (the Pyramids are in Giza): that city joins the route next to it
          const home = cityOf[pid] || c.id;
          if (!known[home]) return;
          if (cities.indexOf(home) < 0) cities.splice(cities.indexOf(c.id) + 1, 0, home);
          byCity[home] = (byCity[home] || []).concat(byCity[home] && byCity[home].indexOf(pid) > -1 ? [] : [pid]);
        });
      });
      if (!cities.length) { TP.plan.clear(); return; }
      const patch = { view: 'custom', bCities: cities, bPlaces: byCity, bDays: Math.max(2, Math.min(21, p.days)), bHotel: p.hotel, bMembers: Math.max(1, Math.min(MAX_MEMBERS, p.pax)),
        bTransport: p.transport, bMeals: p.meals, bAddons: [], bookErr: '', openStep: 'route' };
      if (p.start) patch.bStart = p.start;
      TP.plan.clear();
      this.setState(patch);
      this.flash(this.t('aiPlanLoaded', 'Your trip from TourPass AI is in the builder — adjust anything, then send it.'));
      try { window.scrollTo(0, 0); } catch (e) {}
    };
    // the catalogue may still be loading when the account is ready: read it straight from its modules
    Promise.all([import('./tour-data.js'), import('./tour-places.js')]).then(([d, pl]) => go(d.CITIES, pl.PLACES), () => {});
  }
  // Pay for a booking that is waiting (held, or a code never paid): the checkout opens
  // on it, and paying confirms that same booking.
  payHeld(t) {
    if (!t || !t.ref) return;
    this.akClear();
    this.setState({ heldPop: '', view: 'pay', payFor: t.ref, payFrom: t.id, payMembers: t.pax || 1, payStage: 'form', payErr: {}, cardOtp: '',
      pickOther: false, approved: false, payBack: 'trips', editTrip: null, cancelTrip: null });
    try { window.scrollTo(0, 0); } catch (e) {}
  }
  seenMsgs(id) { try { const v = parseInt(window.localStorage.getItem('tp-app-msgseen-' + id), 10); return isNaN(v) ? -1 : v; } catch (e) { return -1; } }
  markMsgsSeen(id, n) { try { window.localStorage.setItem('tp-app-msgseen-' + id, String(n)); } catch (e) {} }
  // Programmes, deals, places and prices changed in the Admin while the App was open.
  refreshData() {
    this._ends = {};
    Promise.all([import('./tour-data.js'), import('./tour-deals.js'), import('./tour-places.js'), import('./tour-photos.js'), import('./tour-money.js')]).then(([d, g, pl, ph, mo]) => {
      this.setState({ mo: mo, ph: ph, places: pl.PLACES, data: Object.assign({}, this.state.data || {}, { CITIES: d.CITIES, TYPES: d.TYPES, PROGRAMS: d.PROGRAMS, BANDS: d.BANDS, DEALS: g.DEALS }) });
    });
  }
  // Shown when the traveller has no trips yet, so every screen still has something to draw.
  noTrip(d) {
    const p = (d && d.PROGRAMS && d.PROGRAMS[0]) || { id: 'eg11' };
    return { id: p.id, ref: '', when: ['', ''], members: ['', ''], step: 0, current: null, done: false, cancelled: false, iso: '', pax: 1, none: true };
  }
  openMessages(withId) {
    const me = this.state.me, s = this.state, w = withId || s.msgWith || 'team';
    if (me && w === 'team') this.markMsgsSeen(me.id, (s.msgs || []).length);
    const agUn = (s.agents || []).reduce((a, x) => a + (x.id === w ? 0 : (x.unread || 0)), 0);
    const teamLeft = w === 'team' ? 0 : (s.msgTeamUn || 0);
    this.setState({ view: 'messages', msgWith: w, msgTeamUn: teamLeft, msgRead: agUn + teamLeft === 0, msgUnseen: agUn + teamLeft, msgAtt: null, msgAttErr: '' });
    this.msgSeen(w, me);
  }
  // The traveller read a conversation: tell the other side (read marks), once per new message.
  msgSeen(w, me) {
    const TP = window.TPData;
    if (!TP || !me || !TP.client.seen) return;
    if (w === 'team') {
      const last = (me.msgs || []).length, key = 'team:' + last;
      if (this._seenKey === key || !(me.msgs || []).some((m) => !m.me)) return;
      this._seenKey = key; TP.client.seen('team');
      return;
    }
    const ag = (me.agents || []).filter((x) => x.id === w)[0];
    if (!ag || !ag.conv || !ag.unread) return;
    const key = ag.conv + ':' + ag.msgs.length;
    if (this._seenKey === key) return;
    this._seenKey = key; TP.client.seen(ag.conv);
  }
  // A photo or PDF for the next message: made smaller and kept for the other side.
  msgPickFile(e) {
    const f = e && e.target && e.target.files && e.target.files[0];
    try { if (e && e.target) e.target.value = ''; } catch (x) {}
    if (!f || !window.TPData || !window.TPData.attach) return;
    this.setState({ msgAttBusy: true, msgAttErr: '' });
    window.TPData.attach(f).then((meta) => this.setState({ msgAttBusy: false, msgAtt: meta }), (er) => {
      const code = (er && er.code) || 'read', T = (k, fb) => this.t(k, fb);
      const msg = { type: T('cvErrType', 'Send a photo (JPG, PNG, WebP) or a PDF.'), size: T('cvErrSize', 'The file is over 5 MB.'), size_here: T('cvErrSizeHere', 'This PDF is too large to send from here (up to 140 KB). Send a smaller one, or a photo of the page.') }[code] || T('cvErrRead', "That file couldn't be read. Try another one.");
      this.setState({ msgAttBusy: false, msgAtt: null, msgAttErr: msg });
    });
  }
  // a file in a message: a picture to open, a PDF to save
  msgFileVals(f) {
    const TP = window.TPData, T = (k, fb) => this.t(k, fb);
    if (!f || !TP || !TP.attUrl) return { hasFile: false, fileImg: false, filePdf: false, fileGone: false };
    const url = TP.attUrl(f);
    const size = f.size ? (f.size >= 1048576 ? (Math.round(f.size / 104857.6) / 10) + ' MB' : Math.max(1, Math.round(f.size / 1024)) + ' KB') : '';
    return { hasFile: true, fileImg: !!url && f.kind === 'img', filePdf: !!url && f.kind === 'pdf', fileGone: !url, fileGoneText: T('cvFileGone', 'not available here'),
      fileUrl: url || '', fileName: f.name || '', fileSize: size, fileRatio: f.w && f.h ? (f.w + ' / ' + f.h) : '4 / 3',
      fileOpen: () => this.setState({ msgImg: { url: url, name: f.name || '' } }),
      fileSave: () => { if (url) fetch(url).then((r) => r.blob()).then((b) => TP.saveFile(f.name || 'file.pdf', b)).catch(() => {}); } };
  }

  applyShell(theme, lang) {
    const r = document.documentElement;
    r.setAttribute('data-theme', theme);
    r.setAttribute('dir', lang === 'ar' || lang === 'he' || lang === 'fa' || lang === 'ur' ? 'rtl' : 'ltr');
    r.setAttribute('lang', lang);
    document.body.style.fontFamily = lang === 'ar' || lang === 'fa' || lang === 'ur' ? "'Cairo','Figtree',system-ui,sans-serif" : "'Figtree',system-ui,sans-serif";
  }

  setLang(lang) {
    try { window.localStorage.setItem('tp-app-lang', lang); } catch (e) {}
    this.applyShell(this.state.theme, lang);
    this.setState({ lang: lang });
  }

  setTheme(theme) {
    try { window.localStorage.setItem('tp-app-theme', theme); } catch (e) {}
    this.applyShell(theme, this.state.lang);
    this.setState({ theme: theme });
  }

  projector(pts, pad) {
    const W = 800, H = 500;
    const latMid = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    const k = Math.cos(latMid * Math.PI / 180);
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    pts.forEach((p) => {
      const x = p[0] * k;
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1];
    });
    // The floor scales with the route's own extent, so a three-stop walk in
    // Dahab is not forced open to the same span as a Cairo-to-Aswan run.
    const extent = Math.max(maxX - minX, maxY - minY);
    const floor = Math.max(0.34, extent * 0.42);
    const grow = (lo, hi, min) => {
      if (hi - lo >= min) return [lo, hi];
      const c = (lo + hi) / 2;
      return [c - min / 2, c + min / 2];
    };
    const gx = grow(minX, maxX, floor); minX = gx[0]; maxX = gx[1];
    const gy = grow(minY, maxY, floor); minY = gy[0]; maxY = gy[1];
    const px = (maxX - minX) * 0.3, py = (maxY - minY) * 0.3;
    minX -= px; maxX += px; minY -= py; maxY += py;
    const bw = maxX - minX, bh = maxY - minY;
    const iw = W - pad * 2, ih = H - pad * 2;
    const sc = Math.min(iw / bw, ih / bh);
    const ox = pad + (iw - bw * sc) / 2, oy = pad + (ih - bh * sc) / 2;
    return (lon, lat) => [ox + (lon * k - minX) * sc, oy + (maxY - lat) * sc];
  }

  polyLen(xy) {
    let n = 0;
    for (let i = 1; i < xy.length; i++) {
      n += Math.sqrt(Math.pow(xy[i][0] - xy[i - 1][0], 2) + Math.pow(xy[i][1] - xy[i - 1][1], 2));
    }
    return Math.round(n);
  }

  // A voucher notification's deadline is fixed the first time it is read, so
  // the counter runs down instead of resetting on every render.
  _noteEnds(code, hrs) {
    if (!this._nEnds) this._nEnds = {};
    if (!this._nEnds[code]) this._nEnds[code] = Date.now() + hrs * 3600000;
    return this._nEnds[code];
  }

  _dealEnds(g) {
    if (!this._ends) this._ends = {};
    if (!this._ends[g.id]) this._ends[g.id] = Date.now() + (g.endsIn || 48) * 3600000;
    return this._ends[g.id];
  }

  // meta: { lang, orig } — the message's language and, when it was translated before
  // sending, what the traveller wrote.
  pushMsg(text, meta) {
    const now = new Date(), s = this.state, att = s.msgAtt;
    const stamp = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    const extra = Object.assign({ ui: s.lang }, meta || {}, att ? { file: att } : {});
    // to one of the traveller's agents: their own conversation
    if (s.msgWith && s.msgWith !== 'team') {
      this.setState({ msgDraft: '', msgAtt: null, msgAttErr: '', vkBusy: '', vkPrev: null, vkNote: null });
      if (window.TPData) window.TPData.client.convSend(s.msgWith, text, extra).catch(() => this.flash(this.t('cvAgentOff', 'This agent can\'t receive messages right now.')));
      return;
    }
    const base = s.msgs || this._seed || [];
    const m = { me: true, t: [text], w: ['Today ' + stamp], read: false };
    if (meta && meta.lang) m.lang = meta.lang;
    if (meta && meta.orig) m.orig = meta.orig;
    if (att) m.file = att;
    const next = base.concat([m]);
    this.setState({ msgs: next, msgDraft: '', msgTyping: false, msgRead: true, vkBusy: '', vkPrev: null, vkNote: null, msgAtt: null, msgAttErr: '' });
    // Goes to Admin → Messages; the planner's answer arrives here.
    if (window.TPData) window.TPData.client.send(text, extra).then(() => { const me = this.state.me; if (me) this.markMsgsSeen(me.id, (this.state.msgs || []).length); });
  }

  // Reads the photograph off whichever container was clicked, at full size.
  shotFrom(el) {
    let n = el;
    for (let i = 0; n && i < 4; i++) {
      const layer = n.querySelector ? n.querySelector('.tp-shot') : null;
      const bg = layer ? (layer.style.backgroundImage || '') : '';
      const hit = bg.match(/url\(["']?(.*?)["']?\)/);
      const src = (hit && hit[1]) || '';
      if (src) return src.replace(/([?&]width=)\d+/, '$11800');
      n = n.parentElement;
    }
    return '';
  }


  // An unresolved photograph must not become url("") — that fires a resource error.
  css(url) { return url ? 'url("' + url + '")' : 'none'; }

  pic(id, w) { const P = this.state.ph; return P ? P.cityPhoto(id, w || 900) : ''; }
  ppic(id, w) { const P = this.state.ph; return P ? (P.programPhoto(id, w || 900) || '') : ''; }
  pic2(id, n, w) { const P = this.state.ph; return P ? P.extraPhoto(id, n, w || 900) : ''; }
  placePic(id, w) { const P = this.state.ph; return P ? P.placePhoto(id, w || 900) : ''; }

  settle() {
    if (this._settle) clearTimeout(this._settle);
    this._settle = setTimeout(() => this.setState({ dragging: false }), 700);
  }

  saveRead(ids) {
    try { window.localStorage.setItem('tp-app-read', JSON.stringify(ids)); } catch (e) {}
  }

  // A traveller's own review moves the average like any other would.
  rateOf(p) {
    const base = parseFloat(p.rating) || 0, n = p.reviews || 0;
    const mine = (this.state.myReviews || {})[p.id];
    if (!mine) return { avg: base, count: n };
    return { avg: Math.round(((base * n + mine.rating) / (n + 1)) * 10) / 10, count: n + 1 };
  }

  // a programme no traveller has reviewed yet reads as new, not as 0.0
  rateText(p) { const r = this.rateOf(p); return r.count ? r.avg.toFixed(1) : (this.state.lang === 'ar' ? 'جديد' : 'New'); }
  countText(p) { const r = this.rateOf(p); return r.count ? r.count.toLocaleString('en-US') : (this.state.lang === 'ar' ? 'لا مراجعات بعد' : 'no reviews yet'); }
  starFills(v) { return [0, 1, 2, 3, 4].map((i) => (v >= i + 0.5 ? '#ffab00' : 'var(--line)')); }

  distOf(avg) {
    const five = Math.max(5, Math.min(92, Math.round((avg - 3) * 45)));
    const four = Math.round((100 - five) * 0.62);
    const three = Math.round((100 - five - four) * 0.6);
    const two = Math.round((100 - five - four - three) * 0.6);
    const one = Math.max(0, 100 - five - four - three - two);
    return [five, four, three, two, one].map((v, i) => ({ n: String(5 - i), pct: v + '%' }));
  }

  toggleFav(id, e) {
    if (e && e.stopPropagation) e.stopPropagation();
    const favs = this.state.favs || [];
    const has = favs.indexOf(id) > -1;
    const next = has ? favs.filter((x) => x !== id) : favs.concat([id]);
    try { window.localStorage.setItem('tp-app-favs', JSON.stringify(next)); } catch (err) {}
    this.setState({ favs: next });
    this.flash(has ? this.t('favRemoved', 'Removed from favourites') : this.t('favAdded', 'Saved to favourites'));
  }

  // Stat cards, notifications and favourites all route through here.
  goTo(to) {
    if (to.view === 'messages') {
      // a note about an agent's message opens that agent's conversation
      const ag = to.conv ? (this.state.agents || []).filter((x) => x.conv === to.conv)[0] : null;
      this.openMessages(ag ? ag.id : 'team'); this.setState({ notifOpen: false, favOpen: false, langOpen: false, curOpen: false }); return;
    }
    const next = { view: to.view, notifOpen: false, favOpen: false, langOpen: false, curOpen: false };
    if (to.view === 'trips') {
      const byRef = to.ref ? MY_TRIPS.findIndex((t) => t.ref === to.ref) : -1;
      next.selTrip = byRef > -1 ? byRef : (to.trip === undefined ? null : to.trip); next.selStop = null;
    }
    if (to.view === 'program' && to.sel) next.sel = to.sel;
    this.setState(next);
    setTimeout(() => {
      const el = to.reviews ? document.getElementById('tp-reviews') : null;
      window.scrollTo({ top: el ? el.getBoundingClientRect().top + window.pageYOffset - 96 : 0, behavior: 'smooth' });
    }, to.reviews ? 180 : 0);
  }

  seedReviews(id) {
    let h = 0;
    for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 997;
    const start = id === 'dahabday' ? 0 : h % REVIEW_POOL.length;
    const pre = (r) => Object.assign({}, r, { id: id + '-' + r.id, replies: (r.replies || []).map(pre) });
    return [0, 1, 2].map((k) => pre(REVIEW_POOL[(start + k) % REVIEW_POOL.length]));
  }

  // Reviews render as one flat list with a depth, so replies can nest without limit.
  buildReviews(p) {
    const s = this.state, ar = s.lang === 'ar';
    const T = (k, f) => this.t(k, f);
    const me = (s.pf && s.pf.name) || 'You';
    const mine = (s.myReviews || {})[p.id];
    const tops = (mine ? [{ id: 'mine-' + p.id, name: me, mine: true, rating: mine.rating, likes: 0, when: [mine.when], text: [mine.text], replies: [] }] : []).concat(this.seedReviews(p.id));
    const flat = [];
    const walk = (node, depth) => {
      flat.push({ node: node, depth: depth });
      const own = (s.myReplies || []).filter((r) => r.parent === node.id)
        .map((r) => ({ id: r.id, name: me, mine: true, likes: 0, when: [r.when], text: [r.text], replies: [] }));
      (node.replies || []).concat(own).forEach((k) => walk(k, depth + 1));
    };
    tops.forEach((t) => walk(t, 0));
    const rate = this.rateOf(p);
    const doneTrip = MY_TRIPS.filter((t) => t.id === p.id && t.done && !t.cancelled)[0];
    return {
      avg: rate.avg.toFixed(1), stars: this.starFills(rate.avg), dist: this.distOf(rate.avg),
      countLabel: rate.count.toLocaleString('en-US') + ' ' + T('reviewsWord', 'reviews'),
      canWrite: !!doneTrip && !mine, locked: !doneTrip,
      bookedNote: doneTrip ? T('reviewBooked', 'You travelled on this on') + ' ' + (ar ? doneTrip.when[1] : doneTrip.when[0]) + '.' : '',
      picker: [1, 2, 3, 4, 5].map((n) => ({ label: n + ' / 5', fill: n <= (s.rvStars || 0) ? '#ffab00' : 'none', pick: () => this.setState({ rvStars: n, rvErr: '' }) })),
      draft: s.rvDraft || '', err: s.rvErr || '',
      onDraft: (e) => this.setState({ rvDraft: e.target.value, rvErr: '' }),
      submit: () => {
        if (!s.rvStars) { this.setState({ rvErr: T('errStars', 'Choose a star rating.') }); return; }
        if ((s.rvDraft || '').trim().length < 10) { this.setState({ rvErr: T('errText', 'Write at least a sentence.') }); return; }
        this.setState({ myReviews: Object.assign({}, s.myReviews, { [p.id]: { rating: s.rvStars, text: s.rvDraft.trim(), when: T('justNow', 'Just now') } }), rvStars: 0, rvDraft: '', rvErr: '' });
        if (window.TPData) window.TPData.client.review(p.id, s.rvStars, s.rvDraft.trim());
        this.flash(T('reviewPosted', 'Thanks — your review is live.'));
      },
      thread: flat.map((x) => {
        const n = x.node, dep = x.depth, liked = !!(s.liked || {})[n.id];
        const shown = n.staff ? 'TourPass' : n.name;
        return {
          indent: (Math.min(dep, 3) * 24) + 'px', padStart: dep ? '16px' : '0',
          rail: dep ? '2px solid var(--line)' : '0', topRule: dep ? '0' : '1px solid var(--line)',
          initial: shown.charAt(0),
          avBg: n.staff ? 'var(--brand)' : (n.mine ? 'var(--ink)' : 'var(--brand-soft)'),
          avFg: (n.staff || n.mine) ? '#fff' : 'var(--brand)',
          name: shown, isStaff: !!n.staff, isMine: !!n.mine,
          when: ar && n.when[1] ? n.when[1] : n.when[0],
          text: ar && n.text[1] ? n.text[1] : n.text[0],
          hasStars: dep === 0 && !!n.rating, stars: this.starFills(n.rating || 0),
          liked: liked, likes: String((n.likes || 0) + (liked ? 1 : 0)),
          likeFill: liked ? 'var(--brand-soft)' : 'none', likeFg: liked ? 'var(--brand)' : 'var(--muted)',
          like: () => this.setState({ liked: Object.assign({}, s.liked, { [n.id]: !liked }) }),
          replying: s.replyTo === n.id,
          reply: () => this.setState({ replyTo: s.replyTo === n.id ? '' : n.id, replyDraft: '' }),
          replyPh: T('replyTo', 'Reply to') + ' ' + shown.split(' ')[0],
          sendReply: (e) => {
            if (e && e.preventDefault) e.preventDefault();
            const txt = (s.replyDraft || '').trim();
            if (!txt) return;
            this.setState({ myReplies: (s.myReplies || []).concat([{ id: 'u' + Date.now(), parent: n.id, text: txt, when: T('justNow', 'Just now') }]), replyTo: '', replyDraft: '' });
          }
        };
      })
    };
  }

  countdown(until) {
    const ms = Math.max(0, (until || 0) - Date.now());
    const h2 = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, sec = Math.floor(ms / 1000) % 60;
    const p = (v) => String(v).padStart(2, '0');
    return p(h2) + ':' + p(m) + ':' + p(sec);
  }


  // ================= checkout =================
  // c: what renderVals worked out for this payment; kept for the timers.
  appCheckout(c) {
    const s = this.state, K = s.pk, ar = c.ar, T = c.T;
    // Read straight from the data, so an edit in Admin → Pages & texts shows on the next draw.
    const pt = (window.TPData && window.TPData.db() && window.TPData.db().payText) || {};
    const P = s.ps ? Object.assign({}, ar ? s.ps.BASE_PAY_AR : s.ps.BASE_PAY_EN, pt[ar ? 'ar' : 'en'] || {}) : {};
    if (!K) { this._ak = Object.assign({}, c, { method: s.payMethod || 'card', amount: this.payMoney(c.payDue), P: P }); return { P: P, tiers: [], others: [], method: s.payMethod || 'card' }; }
    const ids = METHODS.map((m) => m.id);
    const tiers = K.ORDER.filter((id) => ids.indexOf(id) > -1);
    const others = K.OTHER.filter((id) => ids.indexOf(id) > -1);
    const method = tiers.concat(others).indexOf(s.payMethod) > -1 ? s.payMethod : (tiers[0] || others[0] || 'card');
    const local = K.LOCAL.indexOf(method) > -1;
    // Local ways to pay charge pounds: the resident rate when paying as a resident, else the tourist rate.
    const egp = (usd) => {
      const v = Math.round((s.mo ? s.mo.convert(usd, 'egp', c.egpPay) : usd * 48.6) / 10) * 10;
      return ar ? v.toLocaleString('en-US') + ' ج.م' : 'EGP ' + v.toLocaleString('en-US');
    };
    const amount = local && !c.egpPay ? egp(c.payDue) : this.payMoney(c.payDue);
    this._ak = Object.assign({}, c, { method: method, amount: amount, P: P });
    const META = { instapay: [P.ckInsta, P.ckInstaSub], card: [P.ckCard, P.ckCardSub], mwallet: [P.ckWallet, P.ckWalletSub], fawry: [P.ckFawry, P.ckFawrySub] };
    const tile = (id) => {
      const m = METHODS.filter((x) => x.id === id)[0] || { en: id, ar: id, noteEn: '', noteAr: '' };
      const on = method === id, short = id === 'wallet' && s.walletCash < c.payDue;
      return {
        label: META[id] ? META[id][0] : (ar ? m.ar : m.en),
        note: META[id] ? META[id][1] : (short ? T('walletShort', 'Balance too low') + ' · ' + this.payMoney(s.walletCash) : (ar ? m.noteAr : m.noteEn)),
        on: on, hasTag: id === 'instapay', tag: P.ckFast, hasMarks: id === 'card', marks: id === 'card' ? K.BRANDS.map((b) => ({ label: b.label })) : [],
        bg: on ? 'var(--brand-soft)' : 'var(--card)', bd: on ? 'var(--brand)' : 'var(--line)', dot: on ? 'var(--brand)' : 'transparent', dotBd: on ? 'var(--brand)' : 'var(--line)',
        fg: short ? 'var(--muted2)' : 'var(--text)',
        pick: () => this.setState({ payMethod: id, payErr: {}, pickOther: false })
      };
    };
    const er = s.payErr || {};
    const bad = (k) => (er[k] ? 'var(--danger)' : 'var(--line)');
    const brand = K.cardBrand(s.card.num);
    const brandLabel = (K.BRANDS.filter((b) => b.id === brand)[0] || { label: '' }).label;
    // Saved cards (tokens): the first is ready to use with its CVV, or a new card.
    const brandOf = (id) => (K.BRANDS.filter((b) => b.id === id)[0] || { label: String(id || '').toUpperCase() }).label;
    const saved = ((s.me && s.me.cards) || []).filter((x) => x && x.id && x.last4);
    const pickId = s.cardPick === 'new' || !saved.length ? 'new' : (saved.some((x) => x.id === s.cardPick) ? s.cardPick : saved[0].id);
    const savedCard = method === 'card' && pickId !== 'new' ? saved.filter((x) => x.id === pickId)[0] : null;
    this._ak.savedCard = savedCard;
    const shownBrand = savedCard ? brandOf(savedCard.brand) : brandLabel;
    const shownMask = savedCard ? '•••• ' + savedCard.last4 : K.mask(s.card.num);
    const wal = K.walletOf(s.mwNum), wNum = K.walletNumber(s.mwNum);
    const left = Math.max(0, Math.ceil(((s.collectEnd || 0) - Date.now()) / 1000));
    const resendLeft = Math.max(0, Math.ceil(((s.resendAt || 0) - Date.now()) / 1000));
    const st = (window.TPData && window.TPData.settings()) || {};
    const phone = st.phone || '+20 10 1234 5678';
    const WHY = { funds: 'Funds', timeout: 'Timeout', otp: 'Otp', expired: 'Expired', rejected: 'Rejected', declined: 'Declined' };
    const why = WHY[s.failWhy] || 'Declined';
    const until = s.fawry ? new Date(s.fawry.until) : null;
    const otherNote = (METHODS.filter((m) => m.id === method)[0] || {});
    const myPhone = (s.me && s.me.pf && s.me.pf.phone) || (s.pf && s.pf.phone) || '';
    return {
      P: P, method: method, isLocal: local && !c.egpPay, amount: amount,
      tiers: tiers.map(tile), others: others.map(tile), hasOther: others.length > 0, pickOther: !!s.pickOther,
      isInsta: method === 'instapay', isWallet: method === 'mwallet', isFawry: method === 'fawry', isOther: K.OTHER.indexOf(method) > -1,
      otherNote: ar ? (otherNote.noteAr || '') : (otherNote.noteEn || ''),
      cta: method === 'fawry' ? P.ckGenCode + ' · ' + amount : (K.OTHER.indexOf(method) > -1 ? (s.payAmount === 'deposit' ? T('payNowDeposit', 'Pay the deposit') : (s.payAmount === 'part' ? T('payNowPart', 'Pay this amount') : T('payNowFull', 'Pay in full'))) : P.ckPayNow) + ' · ' + amount,
      // InstaPay
      ipa: s.ipa, onIpa: (e) => this.setState({ ipa: e.target.value, payErr: {} }), ipaErr: er.ipa || '', ipaBd: bad('ipa'),
      // card
      brandName: brandLabel,
      brands: K.BRANDS.map((b) => ({ label: b.label, bd: brand === b.id ? 'var(--brand)' : 'var(--line)', bg: brand === b.id ? 'var(--brand)' : 'var(--card)', fg: brand === b.id ? '#fff' : 'var(--text)', op: !brand || brand === b.id ? '1' : '.3' })),
      mm: s.card.mm || '', yy: s.card.yy || '',
      onMm: (e) => {
        const v = K.digits(e.target.value).slice(0, 2);
        this.setState({ card: Object.assign({}, s.card, { mm: v }), payErr: Object.assign({}, er, { exp: '' }) });
        if (v.length === 2) { const y = document.getElementById('cd-yy'); if (y) y.focus(); }
      },
      onYy: (e) => this.setState({ card: Object.assign({}, s.card, { yy: K.digits(e.target.value).slice(0, 2) }), payErr: Object.assign({}, er, { exp: '' }) }),
      nameErr: er.name || '', numErr: er.num || '', expErr: er.exp || '', cvcErr: er.cvc || '',
      hasSaved: saved.length > 0, isNewCard: !savedCard, isSavedCard: !!savedCard, cvvFlex: savedCard ? '0 1 260px' : '1 1 160px',
      saved: saved.map((x) => {
        const on = !!savedCard && savedCard.id === x.id;
        return {
          brand: brandOf(x.brand), num: '•••• ' + x.last4, sub: P.ckExpires + ' ' + x.mm + '/' + x.yy + (x.name ? ' · ' + x.name : ''), on: on,
          bd: on ? 'var(--brand)' : 'var(--line)', bg: on ? 'var(--brand-soft)' : 'var(--card)', dot: on ? 'var(--brand)' : 'transparent', dotBd: on ? 'var(--brand)' : 'var(--line)',
          pick: () => this.setState({ cardPick: x.id, card: Object.assign({}, s.card, { cvc: '' }), payErr: {} }),
          remove: () => { if (window.TPData && window.TPData.client.removeCard) window.TPData.client.removeCard(x.id); this.setState({ cardPick: '', card: Object.assign({}, s.card, { cvc: '' }), payErr: {} }); this.flash(P.ckCardRemoved); },
          removeLabel: P.ckRemove + ' ' + brandOf(x.brand) + ' •••• ' + x.last4
        };
      }),
      newOn: !savedCard, newBd: !savedCard ? 'var(--brand)' : 'var(--line)', newBg: !savedCard ? 'var(--brand-soft)' : 'var(--card)',
      newDot: !savedCard ? 'var(--brand)' : 'transparent', newDotBd: !savedCard ? 'var(--brand)' : 'var(--line)',
      pickNew: () => this.setState({ cardPick: 'new', card: Object.assign({}, s.card, { cvc: '' }), payErr: {} }),
      saveOn: !!s.saveCard, toggleSave: () => this.setState({ saveCard: !s.saveCard }),
      // mobile wallet
      providers: K.WALLETS.map((w) => {
        const hit = !!(wal && wal.id === w.id);
        return { label: ar ? w.ar : w.en, prefix: w.prefix, on: hit, bd: hit ? 'var(--brand)' : 'var(--line)', bg: hit ? 'var(--brand)' : 'var(--card)', fg: hit ? '#fff' : 'var(--text)',
          pick: () => { if (!hit) this.setState({ mwNum: K.formatWallet(w.prefix + wNum.slice(3)), payErr: {} }); const i = document.getElementById('ak-mw'); if (i) i.focus(); } };
      }),
      mw: s.mwNum, onMw: (e) => this.setState({ mwNum: K.formatWallet(K.walletNumber(e.target.value)), payErr: {} }),
      mwHint: wal ? P.ckWalletFound + ' ' + (ar ? wal.ar : wal.en) : P.ckWalletHint, mwHintFg: wal ? 'var(--brand)' : 'var(--muted)', mwHintW: wal ? '800' : '500',
      mwErr: er.mw || '', mwBd: bad('mw'),
      // card: 3-D Secure
      secureName: (shownBrand || P.ckCardWord) + ' · 3-D Secure', phoneEnd: '•• ' + K.digits(myPhone).slice(-2),
      s3dsRows: [{ k: P.ckMerchant, v: 'TourPass' }, { k: P.ckAmount, v: amount }, { k: P.ckCardWord, v: (shownBrand ? shownBrand + ' ' : '') + shownMask }],
      resend: () => { if (Date.now() >= s.resendAt) this.setState({ resendAt: Date.now() + 30000, resent: true, cardOtp: '' }); },
      resendOff: resendLeft > 0, resendFg: resendLeft > 0 ? 'var(--muted2)' : 'var(--brand)',
      resendLabel: resendLeft > 0 ? P.ckResendIn + ' 0:' + String(resendLeft).padStart(2, '0') : P.ckResend, resentNote: !!s.resent,
      cancel: () => this.akCancel(),
      // InstaPay: waiting for approval
      stCollect: s.payStage === 'collect', stWallet: s.payStage === 'mwallet', stFawry: s.payStage === 'fawry',
      clock: Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0'),
      ringDash: (left / K.COLLECT_SECONDS * 100).toFixed(2) + ' 100', ringColor: left <= 20 ? 'var(--danger)' : 'var(--brand)',
      ipaShown: String(s.ipa || '').trim(), waiting: !s.approved,
      collectStatus: s.approved ? P.ckApproved : P.ckWaiting, statusBg: s.approved ? 'var(--brand)' : 'var(--bg-soft)', statusFg: s.approved ? '#fff' : 'var(--text)',
      // mobile wallet: confirm
      walletName: wal ? (ar ? wal.ar : wal.en) : P.ckWallet, mwShown: K.formatWallet(wNum),
      mwApp: s.mwMode !== 'pin', mwPin: s.mwMode === 'pin',
      usePin: () => { this.akClear(); this.setState({ mwMode: 'pin', payErr: {} }); },
      useApp: () => { this.setState({ mwMode: 'app', payErr: {} }); this.akWalletWait(); },
      pin: s.mwPin, onPin: (e) => this.setState({ mwPin: K.digits(e.target.value).slice(0, 6), payErr: {} }), pinBd: bad('pin'),
      sms: s.mwSms, onSms: (e) => this.setState({ mwSms: K.digits(e.target.value).slice(0, 6), payErr: {} }), smsBd: bad('sms'),
      pinErr: er.pin || er.sms || '', confirmPin: () => this.akConfirmPin(),
      // Fawry
      fawryCode: s.fawry ? K.formatFawry(s.fawry.code) : '', fawryAria: s.fawry ? s.fawry.code.split('').join(' ') : '',
      fawryUntil: until ? until.toLocaleString(ar ? 'ar-EG' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '',
      copyLabel: s.fawryCopied ? P.ckCopied + ' ✓' : P.ckCopy, copyCode: () => this.akCopy(),
      smsLabel: s.smsSent ? P.ckSmsSent + ' ' + myPhone : P.ckSms, smsCode: () => this.setState({ smsSent: true }),
      // when it did not go through
      failTitle: P['ckWhy' + why + 'T'], failBody: P['ckWhy' + why + 'B'],
      retry: () => this.akRetry(), otherWay: () => this.akOtherWay(),
      chat: () => { this.akClear(); this.setState({ payStage: 'form' }); this.openMessages(); },
      telHref: 'tel:' + String(phone).replace(/[^+\d]/g, ''), phoneShown: phone
    };
  }
  akClear() { clearTimeout(this._akT); clearInterval(this._akTick); this._akT = 0; this._akTick = 0; }
  // A timer only acts while the traveller is still on the checkout step it was set for.
  akLater(fn, ms, stage) {
    clearTimeout(this._akT);
    this._akT = setTimeout(() => { const st = this.state; if (st.view === 'pay' && (!stage || st.payStage === stage)) fn(); }, ms);
  }
  // The InstaPay countdown runs out on its own.
  akWatch() {
    clearInterval(this._akTick);
    this._akTick = setInterval(() => {
      const st = this.state;
      if (st.view !== 'pay' || st.payStage !== 'collect') { clearInterval(this._akTick); return; }
      if (!st.approved && Date.now() >= st.collectEnd) this.akFail('expired');
    }, 1000);
  }
  akSubmit() {
    const s = this.state, K = s.pk, c = this._ak;
    if (!K || !c) return;
    const P = c.P, T = c.T, er = {};
    if (c.egpPay && !c.idsReady) { this.setState({ paxTouched: true, payErr: Object.assign({}, s.payErr, { ids: T('idsNeeded', 'Add a valid national ID for every traveller to pay in pounds.') }) }); return; }
    const m = c.method;
    if (m === 'instapay') {
      if (!K.ipaOk(s.ipa)) { this.setState({ payErr: { ipa: P.ckIpaErr } }); return; }
      this.setState({ payStage: 'collect', collectEnd: Date.now() + K.COLLECT_SECONDS * 1000, approved: false, payErr: {} });
      this.akWatch();
      const out = K.ipaOutcome(s.ipa);
      if (out === 'rejected') this.akLater(() => this.akFail('rejected'), 4000, 'collect');
      else if (out !== 'never') this.akLater(() => { this.setState({ approved: true }); this.akLater(() => this.akComplete(), 1300, 'collect'); }, 5000, 'collect');
      return;
    }
    if (m === 'card' && c.savedCard) {
      if (!K.cvcOk(s.card.cvc)) { this.setState({ payErr: { cvc: P.ckErrCvv } }); return; }
      this.setState({ payStage: 'busy', payErr: {}, cardOtp: '' });
      this.akLater(() => this.setState({ payStage: 'otp', resendAt: Date.now() + 30000, resent: false }), 1100, 'busy');
      return;
    }
    if (m === 'card') {
      const cd = s.card;
      if (!String(cd.name || '').trim()) er.name = P.ckErrName;
      if (!K.cardOk(cd.num)) er.num = P.ckErrNum;
      const mm = Number(cd.mm);
      if (String(cd.mm || '').length !== 2 || String(cd.yy || '').length !== 2 || !(mm >= 1 && mm <= 12)) er.exp = P.ckErrExp;
      else if (!K.expiryOk(cd.mm, cd.yy, window.TPData ? window.TPData.now() : Date.now())) er.exp = P.ckErrExpired;
      if (!K.cvcOk(cd.cvc)) er.cvc = P.ckErrCvv;
      if (Object.keys(er).length) { this.setState({ payErr: er }); return; }
      this.setState({ payStage: 'busy', payErr: {}, cardOtp: '' });
      if (K.cardOutcome(cd.num) === 'declined') { this.akLater(() => this.akFail('declined'), 1300, 'busy'); return; }
      this.akLater(() => this.setState({ payStage: 'otp', resendAt: Date.now() + 30000, resent: false }), 1100, 'busy');
      return;
    }
    if (m === 'mwallet') {
      if (!K.walletOk(s.mwNum)) { this.setState({ payErr: { mw: P.ckErrWallet } }); return; }
      this.setState({ payStage: 'mwallet', mwMode: 'app', mwPin: '', mwSms: '', payErr: {} });
      this.akWalletWait();
      return;
    }
    if (m === 'fawry') { this.setState({ payStage: 'busy', payErr: {} }); this.akLater(() => this.akFawry(), 900, 'busy'); return; }
    if (m === 'wallet') {
      if (s.walletCash < c.payDue) { this.setState({ payErr: { method: T('walletShort', 'Balance too low') } }); return; }
      this.setState({ payStage: 'busy', payErr: {} });
      this.akLater(() => this.setState({ payStage: 'done', walletCash: this.state.walletCash - c.payDue, points: this.state.points + Math.round(c.payGross * c.earnRate) }), 900, 'busy');
      c.book(c.payTarget, false);
      return;
    }
    // bank transfer and cash on arrival: booked now, paid later
    this.setState({ payStage: 'busy', payErr: {} });
    this.akLater(() => this.setState({ payStage: 'pending', payRef: 'TP' + Math.floor(2e5 + Math.random() * 7e5) }), 900, 'busy');
    c.book(0, true);
  }
  // The wallet app approves on its own after a few seconds in this demo.
  akWalletWait() {
    const out = this.state.pk.walletOutcome(this.state.mwNum);
    this.akLater(() => {
      if (this.state.mwMode === 'pin') return;
      if (out) this.akFail(out); else this.akComplete();
    }, 7000, 'mwallet');
  }
  akConfirmOtp() {
    const s = this.state, K = s.pk, c = this._ak;
    if (!/^\d{6}$/.test(s.cardOtp)) { this.setState({ payErr: { otp: c.P.ckErrOtp } }); return; }
    const out = s.cardOtp === K.TEST.badOtp ? 'otp' : (c.savedCard ? '' : K.cardOutcome(s.card.num));
    this.setState({ payStage: 'busy', payErr: {} });
    this.akLater(() => (out ? this.akFail(out) : this.akComplete()), out === 'timeout' ? 2600 : 1000, 'busy');
  }
  akConfirmPin() {
    const s = this.state, K = s.pk, c = this._ak;
    if (!/^\d{6}$/.test(s.mwPin)) { this.setState({ payErr: { pin: c.P.ckErrPin } }); return; }
    if (!/^\d{6}$/.test(s.mwSms)) { this.setState({ payErr: { sms: c.P.ckErrOtp } }); return; }
    const out = s.mwSms === K.TEST.badOtp ? 'otp' : K.walletOutcome(s.mwNum);
    this.setState({ payStage: 'busy', payErr: {} });
    this.akLater(() => (out ? this.akFail(out) : this.akComplete()), 1000, 'busy');
  }
  akCancel() { this.akClear(); this.setState({ payStage: 'form', approved: false, cardOtp: '', mwPin: '', mwSms: '', payErr: {} }); }
  // Try again keeps everything typed except the security code and one-time codes.
  akRetry() { this.akClear(); this.setState({ payStage: 'form', pickOther: false, approved: false, cardOtp: '', mwPin: '', mwSms: '', payErr: {}, card: Object.assign({}, this.state.card, { cvc: '' }) }); }
  akOtherWay() {
    this.akClear();
    const c = this._ak, K = this.state.pk, ids = METHODS.map((m) => m.id);
    const next = K.ORDER.filter((id) => ids.indexOf(id) > -1 && id !== c.method)[0] || c.method;
    this.setState({ payStage: 'form', pickOther: true, payMethod: next, approved: false, cardOtp: '', mwPin: '', mwSms: '', payErr: {}, card: Object.assign({}, this.state.card, { cvc: '' }) });
    try { window.scrollTo(0, 0); } catch (e) {}
  }
  akPayer(m) {
    const s = this.state, K = s.pk;
    const sc = this._ak && this._ak.savedCard;
    if (m === 'card' && sc) return ((K.BRANDS.filter((b) => b.id === sc.brand)[0] || { label: 'Card' }).label) + ' •••• ' + sc.last4;
    if (m === 'card') return ((K.BRANDS.filter((b) => b.id === K.cardBrand(s.card.num))[0] || { label: 'Card' }).label) + ' ' + K.mask(s.card.num);
    if (m === 'mwallet') { const w = K.walletOf(s.mwNum); return (w ? w.en + ' ' : '') + K.formatWallet(K.walletNumber(s.mwNum)); }
    if (m === 'instapay') return String(s.ipa || '').trim();
    return '';
  }
  akFail(why) {
    this.akClear();
    const s = this.state, c = this._ak;
    this.setState({ payStage: 'fail', failWhy: why, approved: false, cardOtp: '', mwPin: '', mwSms: '', card: Object.assign({}, s.card, { cvc: '' }) });
    try { window.scrollTo(0, 0); } catch (e) {}
    if (window.TPData && c && s.me) window.TPData.payFailed({ customer: s.me.id, method: c.method, usd: c.payDue, cur: c.payCurId, reason: why, payer: this.akPayer(c.method), program: c.progId });
  }
  akComplete() {
    this.akClear();
    const c = this._ak, keep = this.akCardToKeep();
    this.setState({ payStage: 'done', approved: false, cardPick: '', points: this.state.points + Math.round(c.payGross * c.earnRate), card: Object.assign({}, this.state.card, { cvc: '' }), cardOtp: '', mwPin: '', mwSms: '' });
    c.book(c.payTarget, false, keep ? { payer: this.akPayer(c.method), saveCard: keep } : { payer: this.akPayer(c.method) });
  }
  // A new card the traveller asked to keep: stored as a token (brand, last 4 digits, expiry).
  akCardToKeep() {
    const s = this.state, K = s.pk, c = this._ak;
    if (!K || !c || c.method !== 'card' || c.savedCard || !s.saveCard || !K.cardOk(s.card.num)) return null;
    return { brand: K.cardBrand(s.card.num) || 'card', last4: K.last4(s.card.num), mm: s.card.mm, yy: s.card.yy, name: s.card.name };
  }
  akFawry() {
    const s = this.state, c = this._ak, K = s.pk;
    const code = K.fawryCode(), until = (window.TPData ? window.TPData.now() : Date.now()) + K.FAWRY_HOURS * 3600000;
    this.setState({ payStage: 'fawry', fawry: { code: code, until: until }, fawryCopied: false, smsSent: false });
    try { window.scrollTo(0, 0); } catch (e) {}
    c.book(0, true, { payRef: code, payExpires: until, payer: 'Fawry ' + code });
  }
  akCopy() {
    const code = this.state.fawry ? this.state.fawry.code : '';
    const done = () => this.setState({ fawryCopied: true });
    const fallback = () => {
      try { const t = document.createElement('textarea'); t.value = code; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); } catch (e) {}
      done();
    };
    try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(code).then(done, fallback); return; } } catch (e) {}
    fallback();
  }

  // the currency a booking is paid in: the one picked at checkout, else the one prices show in
  // when it can be paid in (a currency added only to show prices pays in dollars)
  payCurOf() {
    const s = this.state, M = s.mo, c = s.payCur || s.cur || 'usd';
    return !M || (M.PAY_CURRENCIES || M.CURRENCIES).some((x) => x.id === c) ? c : 'usd';
  }
  payMoney(n) {
    const s = this.state, M = s.mo;
    const c = this.payCurOf();
    return M ? M.format(n || 0, c, c === 'egp') : this.money(n);
  }

  money(n) {
    const M = this.state.mo;
    if (M) return M.format(n || 0, this.state.cur || 'usd', !!this.state.resident);
    return '$' + Math.round(n).toLocaleString('en-US'); }

  flash(msg) {
    this.setState({ toast: msg });
    if (this._toastT) clearTimeout(this._toastT);
    this._toastT = setTimeout(() => this.setState({ toast: '' }), 3600);
  }

  offFor(id) {
    const d = (this.state.data && this.state.data.DEALS) || [];
    const hit = d.filter((x) => x.id === id)[0];
    return hit ? hit.off : 0;
  }

  netPrice(p) {
    const off = this.offFor(p.id);
    return off ? Math.round(p.price * (100 - off) / 100) : p.price;
  }

  // ---------- the pay screen: the programme's route as the traveller's own ----------
  payCzOf(pid) { const s = this.state; return s.payCzPid === pid && s.payCz ? s.payCz : {}; }
  setPayCz(pid, fn) { this.setState((st) => { const next = JSON.parse(JSON.stringify(st.payCzPid === pid && st.payCz ? st.payCz : {})); fn(next); return { payCz: next, payCzPid: pid }; }); }
  payRouteView(prog, sel, ar, pax, T, d) {
    const s = this.state, R = window.TPData && window.TPData.routes, RV = s.rv;
    const none = { rtOn: false, rt: null, cq: null, inRoute: {}, inGroup: {}, sumLines: [], optFor: () => null };
    if (!R || !RV || !sel) return none;
    const L = {
      adIncluded: T('adIncluded', 'Included'), adFor: T('adForWord', 'For'), adNight: T('adNightWord', 'Night'), adSeats: T('adSeatsLeft', '{n} seats left'), adFull: T('adFull', 'Full'),
      adPer: { person: T('adU_person', 'per traveller'), booking: T('adU_booking', 'per booking'), day: T('adU_day', 'per day'), personday: T('adU_personday', 'per traveller per day'), personnight: T('adU_personnight', 'per traveller per night'), night: T('adU_night', 'per night') },
      rtG: { hotel: T('rtGHotel', 'Hotel'), cruise: T('rtGCruise', 'Cabin on the boat'), move: T('rtGMove', 'Getting there'), guide: T('rtGGuide', 'Guide'), meal: T('rtGMeal', 'Meals'), car: T('rtGCar', 'Vehicle'), other: T('rtGOther', 'Option') }
    };
    ['rtTripSub', 'rtAddHere', 'rtAddTrip', 'rtRemove', 'rtUndo', 'rtRemoved', 'rtAlways', 'rtNotNeeded', 'rtNightsNote', 'rtChange1', 'rtChangeN', 'rtDay1', 'rtDayN', 'rtNight1', 'rtNightN', 'rtNoNight',
      'rtInc', 'rtOpt', 'rtStopN', 'rtUpg', 'rtXn', 'rtRm', 'rtTo', 'rtInstead'].forEach((k) => { L[k] = T(k, ''); });
    const off = R.offer(sel.id, pax, this.payCzOf(sel.id));
    const v = RV.routeView({ off: off, sel: sel, L: L, ar: ar, pax: pax, money: (x) => this.payMoney(x), fmtDate: (iso) => window.TPData.fmtDate(iso, ar ? 'ar' : 'en'),
      places: s.places || [], cityName: (id) => this.cityName(id), set: (fn) => this.setPayCz(sel.id, fn), opened: s.payRtOpen || {},
      toggle: (key, open) => this.setState({ payRtOpen: Object.assign({}, this.state.payRtOpen, { [key]: open }) }),
      catalog: (window.TPData.db() && window.TPData.db().addons) || [], C: RV.C_APP });
    if (!v.rtOn) return none;
    v.rt.reset = () => this.setState({ payCz: {}, payCzPid: sel.id });
    return v;
  }
  cityNameIn(id, lang) {
    const c = ((this.state.data && this.state.data.CITIES) || []).filter((x) => x.id === id)[0];
    return c ? (lang === 'ar' ? c.ar : c.en) : id;
  }
  cityName(id) {
    const c = ((this.state.data && this.state.data.CITIES) || []).filter((x) => x.id === id)[0];
    if (!c) return id;
    return this.state.lang === 'ar' ? c.ar : c.en;
  }

  uiFor(lang) {
    const u = this.state.ui;
    if (!u) return null;
    if (lang === 'ar') return u.ar;
    if (lang === 'en') return u.en;
    const tr = ((window.TPData && window.TPData.db && window.TPData.db() && window.TPData.db().i18n) || {})[lang];
    const c = this._uiC;
    if (c && c.lang === lang && c.tr === tr && c.u === u) return c.set;
    const over = {};
    if (tr) Object.keys(tr).forEach((k) => { if (k.indexOf('app.') === 0 && typeof tr[k] === 'string' && tr[k].trim()) over[k.slice(4)] = tr[k]; });
    const set = Object.assign({}, u.en, u[lang] || {}, over);
    this._uiC = { lang: lang, tr: tr, u: u, set: set };
    return set;
  }
  // the languages a traveller can pick, as the team set them (Admin → Settings → Languages)
  appLangs() {
    const M = this.state.i18, S = (window.TPData && window.TPData.settings && window.TPData.settings()) || {};
    return M ? M.shownLangs(S) : [{ id: 'en', name: 'English' }, { id: 'ar', name: 'العربية', rtl: true }];
  }
  t(key, fallback) {
    const set = this.uiFor(this.state.lang);
    return (set && set[key]) || fallback;
  }

  chip(active) {
    return {
      bg: active ? 'var(--brand)' : 'var(--card)',
      fg: active ? '#fff' : 'var(--text)',
      bd: active ? 'var(--brand)' : 'var(--line)'
    };
  }

  voucherValue(v) {
    if (v.kind === 'pct') return v.value + '%';
    if (v.kind === 'flat') return this.money(v.value);
    return 'Free';
  }

  // An agent's promo code (applied like a voucher) or this browser's referral link.
  appPromo() {
    const s = this.state, AK = window.TPData && window.TPData.agents;
    if (!AK) return null;
    if (s.applied) { const h = AK.lookup(s.applied); return h ? { code: s.applied, pct: h.pct, via: 'code', name: h.agent.company || h.agent.name } : null; }
    const r = s.refOff ? null : AK.ref();
    return r ? { code: r.code, pct: r.pct, via: 'link', name: r.name } : null;
  }
  discountOn(base, adq, fit) {
    const v = VOUCHERS.filter((x) => x.code === this.state.applied)[0];
    if (!v) { const p = this.appPromo(); return p ? Math.round(base * p.pct / 100) : 0; }
    if (v.kind === 'pct') return Math.round(base * v.value / 100);
    if (v.kind === 'flat') return Math.min(v.value, base);
    // an add-on voucher (TP-BALLOON): one of the add-on it is linked to, free
    if (v.kind === 'addon' && adq) {
      const l = adq.lines.filter((x) => (fit || []).some((a) => a.id === x.id && a.voucher === v.code))[0];
      return l ? Math.min(l.total, l.price, v.value || l.price) : 0;
    }
    return 0;
  }

  // Tells the page shell that real content is on screen, so its loading screen can go.
  tpReady() {
    if (this._tpReady) return;
    this._tpReady = true;
    const go = () => { if (window.__tpReady) window.__tpReady(); };
    if (window.requestAnimationFrame) window.requestAnimationFrame(() => window.requestAnimationFrame(go)); else setTimeout(go, 30);
  }
  // A list shown a page at a time, with the same page buttons as the dashboards' tables.
  apg(key, list, size) {
    const st = (this.state.pg || {})[key] || {}, sz = st.size || size || 5;
    const pages = Math.max(1, Math.ceil(list.length / sz)), page = Math.min(st.page || 0, pages - 1);
    const set = (patch) => this.setState((s) => ({ pg: Object.assign({}, s.pg, { [key]: Object.assign({}, (s.pg || {})[key], patch) }) }));
    return { rows: list.slice(page * sz, page * sz + sz), pager: { total: list.length, page: page, size: sz, sizes: [sz < 10 ? sz : 10, 10, 25].filter((v, i, a) => a.indexOf(v) === i),
      onPage: (n) => set({ page: n }), onSize: (n) => set({ size: n, page: 0 }) } };
  }

  // ================= Details behind the dashboard cards =================
  // Each card on the dashboard opens a sheet with the records behind its number:
  // trips, payments, vouchers or points. Filters: the period (exact from/to date and
  // time), status, type and method; a line opens to show its trip.
  adOpen(o) {
    const sp = this.adSpec(o.set);
    if (!sp) return;
    const f = { period: 'all', from: '', fromT: '', to: '', toT: '', q: '', sort: sp.sorts[0][0], dateBy: sp.dates ? sp.dates[0][0] : '' };
    sp.filters.forEach((x) => { f[x.k] = 'all'; });
    Object.assign(f, o.preset || {});
    this.setState({ ad: Object.assign({}, o, { f: f, base: Object.assign({}, f), page: 0, size: 10, row: '' }), notifOpen: false, favOpen: false, langOpen: false, curOpen: false });
  }
  adMe() {
    const TP = window.TPData, db = TP && TP.db(), me = this.state.me;
    if (!db || !me) return null;
    return { db: db, c: (db.customers || []).filter((x) => x.id === me.id)[0] || null };
  }
  adL(x) { return this.state.lang === 'ar' ? '\u2066' + x + '\u2069' : String(x); }
  // a booking reference that never breaks at its hyphens and keeps its order in Arabic
  adRef(ref) { return this.adL(String(ref || '').replace(/-/g, '\u2011')); }
  adWhen(ms, noTime) {
    if (!ms) return '—';
    const o = noTime ? { day: 'numeric', month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' };
    return new Date(ms).toLocaleString(this.state.lang === 'ar' ? 'ar-EG' : 'en-GB', o);
  }
  adIso(ms) { const d = new Date(ms), p = (n) => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  adHm(ms) { const d = new Date(ms), p = (n) => String(n).padStart(2, '0'); return p(d.getHours()) + ':' + p(d.getMinutes()); }
  adNow() { return window.TPData ? window.TPData.now() : Date.now(); }
  adSpan(f, sp) {
    if (!sp.dates || f.period === 'all') return null;
    const t = this.adNow(), d = new Date(t), dk = f.dateBy || sp.dates[0][0], DAYMS = 86400000;
    const top = (sp.future || []).indexOf(dk) > -1 ? t : Infinity;
    const sod = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    if (f.period === 'today') return [sod, sod + DAYMS - 1];
    if (f.period === 'month') return [new Date(d.getFullYear(), d.getMonth(), 1).getTime(), new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime() - 1];
    if (f.period === 'year') return [new Date(d.getFullYear(), 0, 1).getTime(), new Date(d.getFullYear() + 1, 0, 1).getTime() - 1];
    const back = { '30d': 30, '90d': 90, '365d': 365 }[f.period];
    if (back) return [t - back * DAYMS, top];
    if (f.period === 'custom') {
      const at = (day, hm, end) => new Date(day + 'T' + (hm || (end ? '23:59' : '00:00')) + ':00').getTime() + (end ? 59999 : 0);
      const lo = f.from ? at(f.from, f.fromT, false) : -Infinity, hi = f.to ? at(f.to, f.toT, true) : Infinity;
      return [isNaN(lo) ? -Infinity : lo, isNaN(hi) ? Infinity : hi];
    }
    return null;
  }
  adProg(id) { const d = this.state.data; const l = (d && d.PROGRAMS) || []; return l.filter((p) => p.id === id)[0] || l[0] || { id: id, en: { title: id }, ar: { title: id } }; }
  adTitle(id) { const p = this.adProg(id); return this.state.lang === 'ar' ? ((p.ar && p.ar.title) || p.en.title) : p.en.title; }
  adMethod(id) { const m = METHODS.filter((x) => x.id === id)[0]; return m ? (this.state.lang === 'ar' ? m.ar : m.en) : (id || ''); }
  adPax(n) { const T = (k, fb) => this.t(k, fb); return this.state.lang === 'ar' ? (n === 1 ? 'مسافر واحد' : (n === 2 ? 'مسافران' : n + (n <= 10 ? ' مسافرين' : ' مسافرًا'))) : n + ' ' + (n === 1 ? T('adTraveller', 'traveller') : T('adTravellers', 'travellers')); }
  adDates(b) {
    const L = this.state.lang === 'ar' ? 'ar-EG' : 'en-GB', P = window.TPData.parseIso;
    const a = new Date(P(b.start)), z = new Date(P(b.end || b.start));
    const o = { day: 'numeric', month: 'short' };
    return (b.end && b.end !== b.start ? a.toLocaleDateString(L, o) + (this.state.lang === 'ar' ? ' ← ' : ' → ') + z.toLocaleDateString(L, o) : a.toLocaleDateString(L, o)) + ' ' + z.toLocaleDateString(L, { year: 'numeric' });
  }
  adStatus(b) {
    const T = (k, fb) => this.t(k, fb);
    return ({ pending: ['warn', T('adStPending', 'Waiting for payment')], confirmed: ['brand', T('adStConfirmed', 'Confirmed')], travelling: ['info', T('adStTravelling', 'Travelling now')],
      completed: ['ok', T('adStCompleted', 'Completed')], cancelled: ['muted', T('adStCancelled', 'Cancelled')] })[b.status] || ['muted', b.status];
  }
  adPay(p) {
    const T = (k, fb) => this.t(k, fb);
    return ({ paid: ['ok', T('adPayPaid', 'Paid in full')], deposit: ['brand', T('adPayDeposit', 'Deposit paid')], awaiting: ['warn', T('adPayAwaiting', 'Waiting for payment')],
      failed: ['danger', T('adPayFailed', 'Payment failed')], refunded: ['muted', T('adPayRefunded', 'Refunded')] })[p] || ['muted', p || ''];
  }
  adTx(st) {
    const T = (k, fb) => this.t(k, fb);
    return ({ succeeded: ['ok', T('adTxOk', 'Succeeded')], pending: ['warn', T('adTxPending', 'Pending')], failed: ['danger', T('adTxFailed', 'Failed')], requested: ['info', T('adTxRequested', 'Requested')] })[st] || ['muted', st || ''];
  }
  adTone(k) { return { ok: ['rgba(113,221,55,.16)', '#3f8f1a'], warn: ['rgba(255,171,0,.16)', '#a26900'], info: ['rgba(3,195,236,.14)', '#0284a8'], danger: ['var(--danger-soft)', '#c7270d'], brand: ['var(--brand-soft)', 'var(--brand)'], muted: ['var(--bg)', 'var(--muted)'] }[k] || ['var(--bg)', 'var(--muted)']; }
  adSorts(amount) {
    const out = [['new', 'adNewest', 'Newest first', (a, b, dk) => ((b.t && b.t[dk]) || 0) - ((a.t && a.t[dk]) || 0)], ['old', 'adOldest', 'Oldest first', (a, b, dk) => ((a.t && a.t[dk]) || 0) - ((b.t && b.t[dk]) || 0)]];
    if (amount) out.push(['hi', 'adHigh', 'Highest amount', (a, b) => (b.usd || 0) - (a.usd || 0)], ['lo', 'adLow', 'Lowest amount', (a, b) => (a.usd || 0) - (b.usd || 0)]);
    return out;
  }
  // The trip a line belongs to, as key/value lines and its payments.
  adTripLines(b, db) {
    const T = (k, fb) => this.t(k, fb), st = this.adStatus(b), py = this.adPay(b.pay);
    const g = (db.guides || []).filter((x) => x.id === b.guide)[0];
    const lines = [
      { k: T('adLnRef', 'Booking'), v: b.ref, ltr: true },
      { k: T('adLnTrip', 'Trip'), v: this.adTitle(b.program) },
      { k: T('adLnDates', 'Travel dates'), v: this.adDates(b) + ' · ' + (b.days || 1) + ' ' + T('adDays', 'days') },
      { k: T('adLnPax', 'Travellers'), v: this.adPax(b.pax || 1) + ((b.travellers || []).length ? ' · ' + b.travellers.map((x) => x.name).join(', ') : '') },
      { k: T('adLnBooked', 'Booked on'), v: this.adWhen(b.created) },
      { k: T('adLnStatus', 'Trip status'), v: st[1] },
      { k: T('adLnPay', 'Payment'), v: py[1] + ' · ' + this.adL(this.money(b.paidUsd || 0)) + ' ' + T('adOf', 'of') + ' ' + this.adL(this.money(b.totalUsd || 0)) },
      { k: T('adLnMethod', 'Paid with'), v: this.adMethod(b.method) }
    ];
    if (g) lines.push({ k: T('adLnGuide', 'Guide'), v: g.name });
    const pays = (db.txs || []).filter((x) => x.booking === b.ref).sort((x, y) => x.at - y.at).map((x) => {
      const s2 = this.adTx(x.status), tn = this.adTone(s2[0]);
      return { when: this.adWhen(x.at), what: (x.kind === 'refund' ? T('adKRefund', 'Refund') : T('adKPayment', 'Payment')) + ' · ' + this.adMethod(x.method),
        amt: (x.kind === 'refund' ? '−' : '') + this.money(x.usd), st: s2[1], bg: tn[0], fg: tn[1] };
    });
    return { lines: lines.map((x) => Object.assign({ dir: x.ltr ? 'ltr' : 'auto' }, x)), pays: pays, hasPays: pays.length > 0 };
  }
  adSpec(set) {
    const T = (k, fb) => this.t(k, fb), ctx = this.adMe();
    if (!ctx || !ctx.c) return null;
    const db = ctx.db, c = ctx.c, P = window.TPData.parseIso, DAYMS = 86400000, ar = this.state.lang === 'ar';
    const mine = (db.bookings || []).filter((b) => b.customer === c.id);
    const byRef = {};
    mine.forEach((b) => { byRef[b.ref] = b; });
    const tripIndex = (ref) => MY_TRIPS.findIndex((x) => x.ref === ref);
    const openTrip = (ref) => { const i = tripIndex(ref); this.setState({ ad: null }); this.goTo({ view: 'trips', trip: i > -1 ? i : undefined }); };
    if (set === 'trips') {
      const rows = mine.map((b) => ({ id: b.ref, b: b, usd: b.totalUsd || 0, paid: b.paidUsd || 0, t: { trip: P(b.start) - DAYMS / 2, booked: b.created } }));
      return {
        sub: T('adSubTrips', 'Every trip behind this number. Open one to see its dates, travellers and payments.'), rows: rows,
        dates: [['trip', 'adByTrip', 'Trip date'], ['booked', 'adByBooked', 'Booking date']], future: ['trip'],
        filters: [
          { k: 'status', label: T('adStatus', 'Status'), all: T('adAllStatus', 'All trips'), opts: [['upcoming', T('adUpcoming', 'Upcoming and current')], ['travelling', T('adStTravelling', 'Travelling now')], ['completed', T('adStCompleted', 'Completed')], ['cancelled', T('adStCancelled', 'Cancelled')]],
            test: (r, v) => (v === 'upcoming' ? r.b.status !== 'completed' && r.b.status !== 'cancelled' : r.b.status === v) },
          { k: 'pay', label: T('adPayWord', 'Payment'), all: T('adAllPay', 'All payment states'), opts: ['paid', 'deposit', 'awaiting', 'failed', 'refunded'].map((k) => [k, this.adPay(k)[1]]), test: (r, v) => r.b.pay === v }
        ],
        text: (r) => [r.b.ref, this.adTitle(r.b.program)].join(' '),
        sorts: [['soon', 'adSoonest', 'Trip date', (a, b) => a.t.trip - b.t.trip]].concat(this.adSorts(true)),
        tiles: (L) => [
          { id: 'count', label: T('adTTrips', 'Trips'), value: String(L.length), sub: L.reduce((a, r) => a + (r.b.pax || 1), 0) + ' ' + T('adTravellers', 'travellers') },
          { id: 'sum', label: T('adTValue', 'Trips value'), value: this.money(L.reduce((a, r) => a + r.usd, 0)), sub: T('adTAllShown', 'all trips shown') },
          { id: 'paid', label: T('adTPaid', 'Paid so far'), value: this.money(L.reduce((a, r) => a + r.paid, 0)), sub: T('adTLeft', 'Left to pay') + ' ' + this.adL(this.money(Math.max(0, L.reduce((a, r) => a + r.usd - r.paid, 0)))) }
        ],
        row: (r) => { const b = r.b, st = this.adStatus(b), tn = this.adTone(st[0]);
          return { id: b.ref, title: this.adTitle(b.program), sub: this.adRef(b.ref) + ' · ' + this.adDates(b) + ' · ' + this.adPax(b.pax || 1), amt: this.money(b.totalUsd || 0), amtSub: T('adTPaidShort', 'Paid') + ' ' + this.adL(this.money(b.paidUsd || 0)),
            pill: st[1], pBg: tn[0], pFg: tn[1], ico: ICO.plane, detail: this.adTripLines(b, db), act: T('adOpenTrip', 'Open this trip'), go: () => openTrip(b.ref) }; }
      };
    }
    if (set === 'pays') {
      const txs = (db.txs || []).filter((x) => x.customer === c.id);
      const rows = txs.map((x) => ({ id: x.id, x: x, b: x.booking ? byRef[x.booking] || null : null, kind: x.kind, status: x.status, usd: x.usd || 0, t: { at: x.at } }));
      const hist = c.spendHistory || {};
      Object.keys(hist).forEach((y) => rows.push({ id: 'y' + y, hist: y, kind: 'history', status: 'succeeded', usd: hist[y] || 0, t: { at: new Date(Number(y), 11, 31, 12).getTime() } }));
      const kinds = [['spent', T('adKSpent', 'Spent on trips')], ['payment', T('adKPayments', 'Payments')], ['history', T('adKHistory', 'Earlier years')], ['refund', T('adKRefunds', 'Refunds')], ['topup', T('adKTopups', 'Wallet top-ups')]];
      return {
        sub: T('adSubPays', 'Every payment behind this number, with the trip it paid for.'), rows: rows,
        dates: [['at', 'adByWhen', 'Date']],
        filters: [
          { k: 'kind', label: T('adKind', 'Type'), all: T('adAllKinds', 'All types'), opts: kinds, test: (r, v) => (v === 'spent' ? r.kind === 'payment' || r.kind === 'history' : r.kind === v) },
          { k: 'status', label: T('adStatus', 'Status'), all: T('adAllStatus2', 'All statuses'), opts: ['succeeded', 'pending', 'failed', 'requested'].map((k) => [k, this.adTx(k)[1]]), test: (r, v) => r.status === v },
          { k: 'method', label: T('adMethod', 'Paid with'), all: T('adAllMethods', 'All methods'), opts: METHODS.filter((m) => txs.some((x) => x.method === m.id)).map((m) => [m.id, ar ? m.ar : m.en]), test: (r, v) => !!r.x && r.x.method === v }
        ],
        text: (r) => (r.x ? [r.x.id, r.x.booking || '', r.b ? this.adTitle(r.b.program) : ''].join(' ') : String(r.hist)),
        sorts: this.adSorts(true),
        tiles: (L) => {
          const sum = (f) => L.filter(f).reduce((a, r) => a + r.usd, 0);
          return [
            { id: 'sum', label: T('adTSum', 'Total of the lines'), value: this.money(L.reduce((a, r) => a + r.usd, 0)), sub: L.length + ' ' + T('adLinesWord', 'lines') },
            { id: 'refund', label: T('adKRefunds', 'Refunds'), value: this.money(sum((r) => r.kind === 'refund' && r.status === 'succeeded')), sub: T('adBackToYou', 'back to you') },
            { id: 'topup', label: T('adKTopups', 'Wallet top-ups'), value: this.money(sum((r) => r.kind === 'topup' && r.status === 'succeeded')), sub: T('adAddedWord', 'added to your wallet') },
            { id: 'count', label: T('adKPayments', 'Payments'), value: String(L.filter((r) => r.kind === 'payment').length), sub: L.filter((r) => r.kind === 'payment' && r.status !== 'succeeded').length + ' ' + T('adNotDone', 'not completed') }
          ];
        },
        row: (r) => {
          if (r.hist) return { id: r.id, title: T('adKHistory', 'Earlier years') + ' · ' + r.hist, sub: T('adHistSub', 'Trips before this account, as a yearly total'), amt: this.money(r.usd), amtSub: '', pill: this.adTx('succeeded')[1], pBg: this.adTone('ok')[0], pFg: this.adTone('ok')[1], ico: ICO.chart, detail: null, act: '', go: null };
          const x = r.x, b = r.b, s2 = this.adTx(x.status), tn = this.adTone(s2[0]);
          const what = x.kind === 'refund' ? T('adKRefund', 'Refund') : (x.kind === 'topup' ? T('adKTopup', 'Wallet top-up') : T('adKPayment', 'Payment'));
          const detail = b ? this.adTripLines(b, db) : { lines: [{ k: T('adLnTx', 'Transaction'), v: x.id, dir: 'ltr' }, { k: T('adLnWhen', 'When'), v: this.adWhen(x.at), dir: 'auto' }, { k: T('adLnMethod', 'Paid with'), v: this.adMethod(x.method), dir: 'auto' }], pays: [], hasPays: false };
          if (b) detail.lines.unshift({ k: T('adLnTx', 'Transaction'), v: x.id + (x.ref ? ' · ' + x.ref : ''), dir: 'ltr' });
          return { id: r.id, title: what + (b ? ' · ' + this.adTitle(b.program) : ''), sub: this.adWhen(x.at) + ' · ' + this.adMethod(x.method) + (b ? ' · ' + this.adRef(b.ref) : ''),
            amt: (x.kind === 'refund' ? '+' : (x.kind === 'topup' ? '+' : '')) + this.money(x.usd), amtSub: '', pill: s2[1], pBg: tn[0], pFg: tn[1], ico: x.kind === 'topup' ? ICO.wallet : (x.kind === 'refund' ? 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5' : 'M2 7a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2zM2 10h20M6 15h4'),
            detail: detail, act: b ? T('adOpenTrip', 'Open this trip') : '', go: b ? () => openTrip(b.ref) : null };
        }
      };
    }
    if (set === 'vouchers') {
      const dbv = {};
      (db.vouchers || []).forEach((v) => { dbv[v.code] = v; });
      const s = this.state, t = this.adNow();
      const rows = VOUCHERS.filter((v) => s.owned.indexOf(v.code) > -1).map((v) => { const e = dbv[v.code] ? P(dbv[v.code].expires) : 0; return { id: v.code, v: v, usd: v.kind === 'flat' ? v.value : 0, exp: e, t: { exp: e } }; });
      const kindName = (k) => ({ pct: T('kindDiscount', 'Discount'), flat: T('kindCash', 'Cash off'), addon: T('kindAddon', 'Add-on') })[k] || k;
      return {
        sub: T('adSubVouchers', 'Every voucher you can use now. Copy a code and enter it at checkout.'), rows: rows, dates: null,
        filters: [
          { k: 'kind', label: T('adKind', 'Type'), all: T('adAllKinds', 'All types'), opts: ['pct', 'flat', 'addon'].map((k) => [k, kindName(k)]), test: (r, v) => r.v.kind === v },
          { k: 'ends', label: T('adEnds', 'Expires'), all: T('adAnyTime', 'Any time'), opts: [['7', T('adIn7', 'Within 7 days')], ['30', T('adIn30', 'Within 30 days')], ['later', T('adLater', 'Later')]],
            test: (r, v) => (v === 'later' ? r.exp - t > 30 * DAYMS : r.exp && r.exp - t <= Number(v) * DAYMS) }
        ],
        text: (r) => [r.v.code, r.v.title, r.v.titleAr].join(' '),
        sorts: [['soon', 'adEndsFirst', 'Expiring first', (a, b) => (a.exp || 9e15) - (b.exp || 9e15)], ['hi', 'adHigh', 'Highest amount', (a, b) => b.usd - a.usd]],
        tiles: (L) => [
          { id: 'count', label: T('adTVouchers', 'Vouchers'), value: String(L.length), sub: ['pct', 'flat', 'addon'].map((k) => { const n = L.filter((r) => r.v.kind === k).length; return n ? n + ' ' + kindName(k).toLowerCase() : ''; }).filter(Boolean).join(' · ') },
          { id: 'sum', label: T('adTWorth', 'Cash value'), value: this.money(L.reduce((a, r) => a + r.usd, 0)), sub: T('adCashOnly', 'cash-off vouchers') },
          { id: 'soon', label: T('adTSoon', 'Expiring in 30 days'), value: String(L.filter((r) => r.exp && r.exp - t <= 30 * DAYMS).length), sub: T('adUseSoon', 'use them before they go') }
        ],
        row: (r) => { const v = r.v, soon = r.exp && r.exp - t <= 7 * DAYMS, tn = this.adTone(soon ? 'warn' : 'brand');
          return { id: v.code, title: ar ? v.titleAr : v.title, sub: this.adRef(v.code) + ' · ' + T('adEnds', 'Expires') + ' ' + (r.exp ? this.adWhen(r.exp, true) : '—'), amt: this.voucherValue(v), amtSub: '', pill: kindName(v.kind), pBg: tn[0], pFg: tn[1], ico: ICO.ticket,
            detail: { lines: [{ k: T('adLnCode', 'Code'), v: v.code, dir: 'ltr' }, { k: T('adLnTerms', 'Terms'), v: ar ? v.termsAr : v.terms, dir: 'auto' }, { k: T('adEnds', 'Expires'), v: r.exp ? this.adWhen(r.exp, true) : '—', dir: 'auto' }], pays: [], hasPays: false },
            act: T('adCopyCode', 'Copy the code'), go: () => { try { const w = navigator.clipboard && navigator.clipboard.writeText(v.code); if (w && w.catch) w.catch(() => {}); } catch (e) {} this.flash(T('adCopied', 'Code copied') + ' · ' + v.code); } }; }
      };
    }
    if (set === 'points') {
      const rows = (c.pointsLog || []).map((x, i) => ({ id: 'p' + i, x: x, usd: x.pts, pts: x.pts, t: { at: x.at } }));
      return {
        sub: T('adSubPoints', 'How your points came in and where they went.'), rows: rows,
        dates: [['at', 'adByWhen', 'Date']],
        filters: [{ k: 'kind', label: T('adKind', 'Type'), all: T('adAllKinds', 'All types'), opts: [['earned', T('adEarned', 'Earned')], ['spent', T('adRedeemed', 'Redeemed')]], test: (r, v) => (v === 'earned' ? r.pts > 0 : r.pts < 0) }],
        text: (r) => [r.x.en, r.x.ar].join(' '),
        sorts: this.adSorts(false).concat([['hi', 'adMostPts', 'Most points', (a, b) => Math.abs(b.pts) - Math.abs(a.pts)]]),
        tiles: (L) => [
          { id: 'earned', label: T('adEarned', 'Earned'), value: '+' + L.filter((r) => r.pts > 0).reduce((a, r) => a + r.pts, 0).toLocaleString('en-US'), sub: T('ptsWord', 'pts') },
          { id: 'spent', label: T('adRedeemed', 'Redeemed'), value: '−' + Math.abs(L.filter((r) => r.pts < 0).reduce((a, r) => a + r.pts, 0)).toLocaleString('en-US'), sub: T('ptsWord', 'pts') },
          { id: 'count', label: T('adLinesTitle', 'Lines'), value: String(L.length), sub: T('adInHistory', 'in your points history') }
        ],
        row: (r) => { const up = r.pts >= 0, tn = this.adTone(up ? 'ok' : 'warn');
          return { id: r.id, title: ar ? (r.x.ar || r.x.en) : r.x.en, sub: this.adWhen(r.x.at, true), amt: (up ? '+' : '−') + Math.abs(r.pts).toLocaleString('en-US') + ' ' + T('ptsWord', 'pts'), amtSub: '',
            pill: up ? T('adEarned', 'Earned') : T('adRedeemed', 'Redeemed'), pBg: tn[0], pFg: tn[1], ico: ICO.award, detail: null, act: '', go: null }; }
      };
    }
    return null;
  }
  // The sheet's values for the template.
  adVals() {
    const s = this.state, d = s.ad, T = (k, fb) => this.t(k, fb), ar = s.lang === 'ar';
    if (!d) return { open: false };
    const sp = this.adSpec(d.set);
    if (!sp) return { open: false };
    const f = d.f, span = this.adSpan(f, sp), dk = f.dateBy || (sp.dates ? sp.dates[0][0] : '');
    const q = String(f.q || '').trim().toLowerCase();
    const pass = (r) => {
      if (span) { const v = r.t ? r.t[dk] : undefined; if (!(v >= span[0] && v <= span[1])) return false; }
      for (let i = 0; i < sp.filters.length; i++) { const x = sp.filters[i], v = f[x.k]; if (v && v !== 'all' && !x.test(r, v)) return false; }
      return !q || sp.text(r).toLowerCase().indexOf(q) > -1;
    };
    const L = sp.rows.filter(pass);
    const so = sp.sorts.filter((x) => x[0] === f.sort)[0] || sp.sorts[0];
    L.sort((a, b) => so[3](a, b, dk));
    const setF = (patch) => this.setState((st) => (st.ad ? { ad: Object.assign({}, st.ad, { f: Object.assign({}, st.ad.f, patch), page: 0, row: '' }) } : {}));
    // the card's own number first
    const h = d.hl || { k: 'count' };
    let hv;
    if (h.k === 'value') hv = h.value;
    else if (h.k === 'sum') hv = this.money(L.reduce((a, r) => a + (r.usd || 0), 0));
    else hv = String(L.length);
    const std = sp.tiles(L);
    const tiles = [{ label: d.title, value: hv, sub: h.sub || (std.filter((x) => x.id === h.id)[0] || {}).sub || '', on: true }]
      .concat(std.filter((x) => x.id !== h.id).slice(0, 3).map((x) => Object.assign({ on: false }, x)))
      .map((x) => Object.assign(x, { bd: x.on ? 'var(--brand)' : 'var(--line)', bg: x.on ? 'var(--brand-soft)' : 'var(--card)', lfg: x.on ? 'var(--brand)' : 'var(--muted2)', hasSub: !!x.sub }));
    let shownSpan = { from: f.from, fromT: f.fromT, to: f.to, toT: f.toT };
    if (f.period !== 'custom') {
      shownSpan = { from: '', fromT: '', to: '', toT: '' };
      if (span) { const hi = isFinite(span[1]) ? span[1] : this.adNow(); shownSpan = { from: this.adIso(span[0]), fromT: this.adHm(span[0]), to: this.adIso(hi), toT: this.adHm(hi) }; }
    }
    const toCustom = (patch) => setF(Object.assign({ period: 'custom' }, f.period === 'custom' ? {} : shownSpan, patch));
    const PERIODS = [['month', 'adMonth', 'This month'], ['30d', 'ad30', 'Last 30 days'], ['90d', 'ad90', 'Last 90 days'], ['year', 'adYear', 'This year'], ['365d', 'ad365', 'Last 12 months'], ['all', 'adAll', 'All time'], ['custom', 'adCustom', 'Custom dates']];
    const active = sp.filters.filter((x) => f[x.k] && f[x.k] !== 'all').length + (f.q ? 1 : 0) + (f.period === 'custom' ? 1 : 0);
    const compact = (s.width || window.innerWidth) < 700;
    // a page at a time, with the same page buttons as the dashboards' tables
    const size = d.size || 10, pages = Math.max(1, Math.ceil(L.length / size)), pgIx = Math.min(d.page || 0, pages - 1);
    const page = L.slice(pgIx * size, pgIx * size + size);
    const setAd = (patch) => this.setState((st) => (st.ad ? { ad: Object.assign({}, st.ad, patch) } : {}));
    return {
      open: true, title: d.title, sub: sp.sub, ico: d.ico, icoBg: d.icoBg, icoFg: d.icoFg, arrow: ar ? '←' : '→',
      lbl: { kicker: T('adKicker', 'Details'), close: T('adClose', 'Close'), period: T('adPeriod', 'Period'), from: T('adFrom', 'From'), to: T('adTo', 'To'),
        fromDate: T('adFromDate', 'From date'), fromTime: T('adFromTime', 'From time'), toDate: T('adToDate', 'To date'), toTime: T('adToTime', 'To time'),
        dateBy: T('adDateBy', 'Date counted'), search: T('adSearch', 'Search…'), sort: T('adSort', 'Sort'), reset: T('adReset', 'Reset filters') },
      close: () => this.setState({ ad: null }),
      onKey: (e) => { if (e.key === 'Escape') { e.stopPropagation(); this.setState({ ad: null }); } },
      tiles: tiles,
      hasPeriod: !!sp.dates,
      periods: PERIODS.map((x) => { const on = f.period === x[0]; return { label: T(x[1], x[2]), on: on ? 'true' : 'false', bg: on ? 'var(--brand)' : 'var(--card)', fg: on ? '#fff' : 'var(--text)', bd: on ? 'var(--brand)' : 'var(--line)',
        pick: () => setF(x[0] === 'custom' ? Object.assign({ period: 'custom' }, f.period === 'custom' ? {} : shownSpan) : { period: x[0], from: '', fromT: '', to: '', toT: '' }) }; }),
      from: shownSpan.from, fromT: shownSpan.fromT, to: shownSpan.to, toT: shownSpan.toT,
      onFrom: (e) => toCustom({ from: e.target.value }), onFromT: (e) => toCustom({ fromT: e.target.value }), onTo: (e) => toCustom({ to: e.target.value }), onToT: (e) => toCustom({ toT: e.target.value }),
      hasDateBy: !!(sp.dates && sp.dates.length > 1), dateBy: dk, dateByOpts: (sp.dates || []).map((x) => ({ value: x[0], label: T(x[1], x[2]) })), onDateBy: (e) => setF({ dateBy: e.target.value }),
      selects: sp.filters.map((x) => ({ label: x.label, value: f[x.k] || 'all', options: [{ value: 'all', label: x.all }].concat(x.opts.map((o) => ({ value: o[0], label: o[1] }))), onChange: (e) => setF({ [x.k]: e.target.value }) })),
      q: f.q, onQ: (e) => setF({ q: e.target.value }),
      sort: f.sort, sortOpts: sp.sorts.map((x) => ({ value: x[0], label: T(x[1], x[2]) })), onSort: (e) => setF({ sort: e.target.value }),
      changed: Object.keys(d.base).some((k) => String(d.base[k] || '') !== String(f[k] || '')),
      reset: () => this.setState((st) => (st.ad ? { ad: Object.assign({}, st.ad, { f: Object.assign({}, st.ad.base), page: 0, row: '' }) } : {})),
      compact: compact, showFilters: !compact || !!d.fOpen, fOpenStr: d.fOpen ? 'true' : 'false', fLabel: T('adFilters', 'Filters') + (active ? ' · ' + active : ''),
      fBd: active ? 'var(--brand)' : 'var(--line)', fFg: active ? 'var(--brand)' : 'var(--text)',
      fToggle: () => this.setState((st) => (st.ad ? { ad: Object.assign({}, st.ad, { fOpen: !st.ad.fOpen }) } : {})),
      countLine: L.length === 1 ? T('adResult1', '1 result') : T('adResults', '{n} results').replace('{n}', L.length),
      hint: L.length && L.some((r) => { const x = sp.row(r); return !!x.detail; }) ? T('adHint', 'Tap a line to see its trip and payments') : '',
      noRows: !L.length, empty: T('adEmpty', 'Nothing matches these filters.'),
      rows: page.map((r) => {
        const x = sp.row(r), on = d.row === x.id && !!x.detail;
        return Object.assign(x, { on: on, onStr: on ? 'true' : 'false', canOpen: !!x.detail, hasAmtSub: !!x.amtSub, hasAct: on && !!x.go && !!x.act, hasSub: !!x.sub,
          toggle: () => { if (x.detail) this.setState((st) => (st.ad ? { ad: Object.assign({}, st.ad, { row: st.ad.row === x.id ? '' : x.id }) } : {})); },
          chev: on ? 'rotate(180deg)' : 'none', bd: on ? 'var(--brand)' : 'var(--line)', detail: x.detail || { lines: [], pays: [], hasPays: false } });
      }),
      pager: { total: L.length, page: pgIx, size: size, sizes: [10, 25, 50],
        onPage: (n, e) => { setAd({ page: n, row: '' }); const el = e && e.currentTarget && e.currentTarget.closest ? e.currentTarget.closest('[data-tp="list"]') : null; if (el && el.getBoundingClientRect().top < 72) setTimeout(() => el.scrollIntoView({ block: 'start', behavior: 'smooth' }), 30); },
        onSize: (n) => setAd({ size: n, page: 0, row: '' }) }
    };
  }
  // ---------- Invoices & receipts (invoice-kit.js) ----------
  // The traveller's own documents: an invoice per booking, a receipt per payment or top-up,
  // credit notes for refunds and invoices TourPass wrote to them. Each one downloads as a PDF.
  appDocs() {
    const TP = window.TPData, s = this.state;
    if (!s.ik && !this._ikP) this._ikP = import('./invoice-kit.js').then((m) => this.setState({ ik: m }), () => { this._ikP = null; });
    if (!TP || !TP.db() || !s.ik || !s.meId) return [];
    const db = TP.db(), hour = Math.floor(TP.now() / 3600000);
    if (this._dcSrc === db && this._dcHour === hour && this._dcMe === s.meId && this._dcAll) return this._dcAll;
    const progs = (s.data && s.data.PROGRAMS) || [];
    this._dcAll = s.ik.forCustomer(s.ik.documents(db, { progs: progs, now: TP.now() }), s.meId);
    this._dcSrc = db; this._dcHour = hour; this._dcMe = s.meId;
    return this._dcAll;
  }
  appDocMoney(n, cur) {
    const c = String(cur || 'USD').toUpperCase(), v = Math.round((Number(n) || 0) * 100) / 100, a = Math.abs(v), ar = this.state.lang === 'ar';
    const t = a.toLocaleString('en-US', { minimumFractionDigits: a % 1 ? 2 : 0, maximumFractionDigits: 2 });
    const out = (v < 0 ? '−' : '') + (c === 'USD' ? '$' + t : (c === 'EUR' ? '€' + t : t + (ar ? ' ج.م' : ' EGP')));
    return ar ? '⁦' + out + '⁩' : out;
  }
  appDocStatus(st) {
    const T = (k, f) => this.t(k, f);
    const M = { paid: ['ok', T('invSPaid', 'Paid')], partial: ['info', T('invSPartial', 'Deposit paid')], unpaid: ['warn', T('invSUnpaid', 'Awaiting payment')], overdue: ['danger', T('invSOverdue', 'Overdue')],
      refunded: ['muted', T('invSRefunded', 'Refunded')], credit: ['info', T('invSCredit', 'In credit')], void: ['muted', T('invSVoid', 'Cancelled')], requested: ['warn', T('invSRequested', 'Refund requested')], sent: ['info', T('invSSent', 'To pay')] };
    const x = M[st] || M.sent;
    const C = { ok: ['var(--ok-soft)', 'var(--ok-ink)'], info: ['var(--brand-soft)', 'var(--brand)'], warn: ['var(--live-soft)', 'var(--live-ink)'], danger: ['var(--danger-soft)', 'var(--danger-ink)'], muted: ['var(--bg-soft)', 'var(--muted)'] }[x[0]];
    return { label: x[1], bg: C[0], fg: C[1], tone: x[0] };
  }
  appDocPdf(d) {
    const T = (k, f) => this.t(k, f), ar = this.state.lang === 'ar', TP = window.TPData, S = (TP && TP.db() && TP.db().settings) || {};
    import('./aff-kit.js').then((k) => {
      const st = this.appDocStatus(d.status);
      const totals = [];
      if (d.discount) totals.push([T('invDiscount', 'Discount'), '−' + this.appDocMoney(d.discount, d.cur), 10]);
      if (d.tax) totals.push([T('invTax', 'Tax') + ' ' + d.taxPct + '%', this.appDocMoney(d.tax, d.cur), 10]);
      totals.push([T('invTotal', 'Total'), this.appDocMoney(d.total, d.cur), 13]);
      if (d.kind !== 'credit') totals.push([T('invPaid', 'Paid'), this.appDocMoney(d.paid, d.cur), 10]);
      if (d.balance > 0 && d.status !== 'void') totals.push([T('invBalance', 'Balance'), this.appDocMoney(d.balance, d.cur), 13]);
      const kindT = { invoice: T('invKInvoice', 'Invoice'), receipt: T('invKReceipt', 'Receipt'), credit: T('invKCredit', 'Credit note'), manual: T('invKInvoice', 'Invoice') }[d.kind];
      const o = {
        lang: ar ? 'ar' : 'en', no: d.no, date: new Date(d.date).toLocaleDateString(ar ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }), status: st.label,
        statusColor: { ok: '#2f7a10', danger: '#b42318', warn: '#b26a00', info: '#1f6fb2', muted: '#6c7f95' }[st.tone] || '#2f7a10',
        from: { name: S.company || 'TourPass Egypt', lines: [S.address || '', S.email || '', S.phone || ''].filter(Boolean) },
        to: { name: d.party.name, lines: [d.party.email, d.party.phone].filter(Boolean) },
        rows: d.lines.map((l) => [(ar ? (l.ar || l.en) : l.en).slice(0, 70), (ar ? l.subAr : l.subEn) || '', this.appDocMoney(l.amount, d.cur)]),
        totals: totals, method: d.method ? String(d.method).charAt(0).toUpperCase() + String(d.method).slice(1) : '—', ref: d.booking || d.no,
        note: d.note || (d.balance > 0 && d.due ? T('invDueBy', 'Balance due by {date}.').replace('{date}', new Date(d.due).toLocaleDateString(ar ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' })) : T('invThanks', 'Thank you for travelling with TourPass.')),
        labels: { title: kindT, sub: d.booking ? T('invBookingW', 'Booking') + ' ' + d.booking : (S.company || 'TourPass'), no: T('invNo', 'Number'), date: T('invDate', 'Date'), status: T('invStatus', 'Status'),
          from: T('invFrom', 'From'), to: T('invTo', 'Bill to'), colDesc: T('invDesc', 'Description'), colAmount: T('invAmount', 'Amount'), total: T('invTotal', 'Total'), rate: '', paid: T('invPaid', 'Paid'),
          method: T('invMethod', 'Paid with'), ref: T('invRef', 'Reference'), footer: T('invFooter', 'Made by TourPass from its records. Questions: help@tourpass.eg') },
        accent: '#1C2436', accentSoft: '#F3FBDD', accentInk: '#2A514C', logoInk: '#EBFA9E'
      };
      return k.invoicePdf(o).then((b) => TP.saveFile(d.no + '.pdf', b)).then((r) => { if (r && r.status !== 'delivered') this.flash(T('invSaved', 'Saved') + ' · ' + d.no + '.pdf'); });
    }).catch((e) => { if (!e || e.code !== 'declined') this.flash(T('invSaveFail', 'That file could not be saved here.')); });
  }
  appInvoices() {
    const s = this.state, T = (k, f) => this.t(k, f), ar = s.lang === 'ar', TP = window.TPData;
    const docs = this.appDocs(), tab = s.invTab || 'all';
    const list = docs.filter((d) => tab === 'all' || (tab === 'invoice' ? d.kind === 'invoice' || d.kind === 'manual' : d.kind === tab));
    const fmt = (t) => new Date(t).toLocaleDateString(ar ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    const db = TP && TP.db();
    const open = docs.filter((d) => (d.kind === 'invoice' || d.kind === 'manual') && d.balance > 0 && d.status !== 'void');
    const chip = (on) => ({ bg: on ? 'var(--brand)' : 'var(--card)', fg: on ? '#fff' : 'var(--text)', bd: on ? 'var(--brand)' : 'var(--line)' });
    return {
      invTabs: [['all', T('invAll', 'All')], ['invoice', T('invInvoices', 'Invoices')], ['receipt', T('invReceipts', 'Receipts')], ['credit', T('invCredits', 'Refunds')]]
        .map((x) => Object.assign(chip(tab === x[0]), { label: x[1], n: String(x[0] === 'all' ? docs.length : docs.filter((d) => (x[0] === 'invoice' ? d.kind === 'invoice' || d.kind === 'manual' : d.kind === x[0])).length), pick: () => this.setState({ invTab: x[0] }) })),
      invOpenLine: open.length ? T('invOpenLine', '{n} to pay · {amount} in all').replace('{n}', open.length).replace('{amount}', this.appDocMoney(open.reduce((a, d) => a + d.balanceUsd, 0), 'USD')) : T('invAllPaid', 'Everything is paid. Thank you!'),
      invHasOpen: open.length > 0,
      invNone: !list.length, invList: list.map((d) => {
        const st = this.appDocStatus(d.status), b = db && d.booking ? (db.bookings || []).filter((x) => x.ref === d.booking)[0] : null;
        const prog = b && s.data ? (s.data.PROGRAMS || []).filter((p) => p.id === b.program)[0] : null;
        const kind = { invoice: T('invKInvoice', 'Invoice'), receipt: d.topup ? T('invKTopup', 'Wallet top-up') : T('invKReceipt', 'Receipt'), credit: T('invKCredit', 'Credit note'), manual: T('invKInvoice', 'Invoice') }[d.kind];
        const awaiting = !!b && b.status === 'pending' && b.pay !== 'paid' && !(b.paidUsd > 0);
        return { no: d.no, kind: kind, date: fmt(d.date), title: prog ? (ar ? prog.ar.title : prog.en.title) : ((ar ? d.lines[0].ar : d.lines[0].en) || ''), total: this.appDocMoney(d.total, d.cur),
          stLabel: st.label, stBg: st.bg, stFg: st.fg, hasBalance: d.balance > 0 && d.status !== 'void', balance: T('invBalanceLine', '{amount} left to pay').replace('{amount}', this.appDocMoney(d.balance, d.cur)) + (d.due ? ' · ' + T('invDueW', 'due') + ' ' + fmt(d.due) : ''),
          pdf: () => this.appDocPdf(d), canPay: awaiting, pay: () => { const i = MY_TRIPS.findIndex((t) => t.ref === d.booking); this.payHeld(i > -1 ? MY_TRIPS[i] : { ref: d.booking, id: b.program, pax: b.pax }); },
          canTrip: !!b && !awaiting && d.balance > 0, goTrip: () => { const i = MY_TRIPS.findIndex((t) => t.ref === d.booking); this.setState({ view: 'trips', selTrip: i > -1 ? i : s.selTrip }); } };
      })
    };
  }
  // ---------- Messages: speaking, listening and translating (voice-kit.js) ----------
  // Shared by the Admin and the App. Each page gives: vkT(key, fallback), vkUi() (its
  // language), vkReader() (the language messages are read in), vkPrefKey(),
  // vkDefaultTo(), vkInMessages(), vkWhere() (which conversation is open),
  // vkThreadMsgs() ([{ key, me, text, lang, orig }]) and vkColors().
  vkInit() {
    let p = {};
    try { p = JSON.parse(window.localStorage.getItem(this.vkPrefKey()) || '{}') || {}; } catch (e) { p = {}; }
    this.setState({ vkLoc: typeof p.loc === 'string' ? p.loc : '', vkTo: typeof p.to === 'string' && p.to ? p.to : this.vkDefaultTo(),
      vkVoice: typeof p.voice === 'string' ? p.voice : 'woman', vkSpeed: typeof p.speed === 'string' ? p.speed : '1', vkAuto: p.auto !== false });
    import('./voice-kit.js').then((VK) => {
      this._vk = VK;
      const s = this.state, fix = { vkReady: true };
      if (!VK.VOICES.some((v) => v.id === s.vkVoice)) fix.vkVoice = 'woman';
      if (VK.SPEEDS.indexOf(s.vkSpeed) < 0) fix.vkSpeed = '1';
      if (s.vkLoc && !VK.SPEECH.some((x) => x.loc === s.vkLoc)) fix.vkLoc = '';
      if (s.vkTo !== 'auto' && s.vkTo !== 'off' && !VK.lang(s.vkTo)) fix.vkTo = this.vkDefaultTo();
      this.setState(fix);
      return VK.ai().then((sm) => this.setState({ vkAi: sm ? 'ready' : 'none' }));
    }).catch(() => {});
  }
  vkPref(k, v) {
    const s = this.state, cur = { loc: s.vkLoc, to: s.vkTo, voice: s.vkVoice, speed: s.vkSpeed, auto: s.vkAuto };
    cur[k] = v;
    try { window.localStorage.setItem(this.vkPrefKey(), JSON.stringify(cur)); } catch (e) {}
    const patch = { vkLoc: cur.loc, vkTo: cur.to, vkVoice: cur.voice, vkSpeed: cur.speed, vkAuto: cur.auto };
    if (k === 'to') patch.vkPrev = null;
    if (k === 'loc' && s.vkRec && this._vk) this._vk.stopListening();
    if (k === 'auto' && v) { this._vkTried = {}; this._vkSig = ''; }
    this.setState(patch);
  }
  // The accent speech is heard in: the one picked, else the page language's.
  vkLocNow() {
    const VK = this._vk, l = this.state.vkLoc;
    if (l && (!VK || VK.SPEECH.some((x) => x.loc === l))) return l;
    return VK ? VK.locFor(this.vkReader()) : 'en-US';
  }
  vkFocus() {
    setTimeout(() => { try { const el = document.querySelector('[data-tp="msg-input"]'); if (el && !el.disabled) el.focus(); } catch (e) {} }, 30);
  }
  // The microphone: what is heard goes into the message box after what was typed.
  vkMic() {
    const VK = this._vk, s = this.state;
    if (!VK) return;
    if (s.vkRec) { VK.stopListening(); return; }
    VK.stopSpeaking();
    if (!VK.canListen()) { this.setState({ vkNote: { kind: 'mic', code: 'unsupported' }, vkSay: '' }); this.vkFocus(); return; }
    this._vkBase = s.msgDraft || '';
    this._vkKeep = false;
    this.setState({ vkRec: true, vkNote: null, vkPrev: null, vkSay: '' });
    VK.listen({
      loc: this.vkLocNow(),
      onText: (fin, mid) => { if (this.state.vkRec && !this._vkKeep) this.setState({ msgDraft: VK.joinSpeech(this._vkBase, (fin + ' ' + mid).trim()) }); },
      onEnd: (err, fin) => {
        const patch = { vkRec: false };
        if (!this._vkKeep) patch.msgDraft = VK.joinSpeech(this._vkBase, fin);
        this._vkKeep = false;
        if (err) patch.vkNote = { kind: 'mic', code: err };
        this.setState(patch);
        // back to the box to edit — not on touch screens, where it would pop the keyboard up
        let fine = true;
        try { fine = !window.matchMedia || window.matchMedia('(pointer: fine)').matches; } catch (e) {}
        if (!err && fine) this.vkFocus();
      }
    });
  }
  // Typing while the microphone is on: keep what is typed and stop listening.
  vkTyped() { if (this.state.vkRec && this._vk) { this._vkKeep = true; this._vk.stopListening(); } }
  // Sends a message as it is, or first translated into `to`. post(text, meta) writes it;
  // meta carries the language and, when translated, the original.
  vkSend(txt, to, post, opts) {
    const VK = this._vk, s = this.state, asIs = !!(opts && opts.asIs);
    if (s.vkRec && VK) { this._vkKeep = true; VK.stopListening(); }
    if (!VK) { post(txt, null); return; }
    const src = VK.detectLang(txt);
    const p = s.vkPrev;
    if (!asIs && p && p.from === txt && p.to === to) {
      post(p.text.trim() || txt, p.same ? { lang: to } : { lang: to, orig: { text: txt, lang: p.src || src } });
      return;
    }
    if (asIs || !to || !src || src === to || s.vkAi !== 'ready') { post(txt, src ? { lang: src } : null); return; }
    const fail = (err) => this.setState({ vkBusy: '', vkNote: { kind: 'ai', code: (err && err.code) || 'upstream_error', retry: true }, vkAi: VK.aiOff() ? 'off' : this.state.vkAi });
    this.setState({ vkBusy: 'send', vkNote: null });
    VK.translate([txt], to).then((r) => {
      const t = r && r[0];
      if (!t) { fail({ code: 'invalid_json' }); return; }
      post(t.same ? txt : t.text, t.same ? { lang: to } : { lang: to, orig: { text: txt, lang: t.src || src } });
    }, fail);
  }
  // Shows the translation before it goes, to read, hear or correct.
  vkPreview(txt, to) {
    const VK = this._vk;
    if (!VK || !txt || !to || this.state.vkBusy) return;
    if (this.state.vkRec) { this._vkKeep = true; VK.stopListening(); }
    const src = VK.detectLang(txt);
    this.setState({ vkBusy: 'preview', vkNote: null });
    VK.translate([txt], to).then((r) => {
      const t = r && r[0];
      if (!t) { this.setState({ vkBusy: '', vkNote: { kind: 'ai', code: 'invalid_json' } }); return; }
      this.setState({ vkBusy: '', vkPrev: { from: txt, to: to, src: t.src || src, text: t.text, same: !!t.same } });
    }, (err) => this.setState({ vkBusy: '', vkNote: { kind: 'ai', code: (err && err.code) || 'upstream_error' }, vkAi: VK.aiOff() ? 'off' : this.state.vkAi }));
  }
  // Reads a text aloud in its language with the chosen voice; the same key again stops it.
  vkSpeakMsg(key, text, lang) {
    const VK = this._vk, s = this.state;
    if (!VK) return;
    if (s.vkSay === key) { VK.stopSpeaking(); this.setState({ vkSay: '' }); return; }
    if (!VK.canSpeak()) { this.setState({ vkNote: { kind: 'voice', code: 'unsupported' } }); return; }
    if (!String(text || '').trim()) return;
    if (s.vkRec) VK.stopListening();
    const here = this.vkLocNow();
    const loc = VK.langOfLoc(here) === lang ? here : VK.locFor(lang);
    this.setState({ vkSay: key, vkNote: s.vkNote && s.vkNote.kind === 'voice' ? null : s.vkNote });
    VK.speak(text, { lang: lang, loc: loc, voice: s.vkVoice, speed: s.vkSpeed }).then((r) => {
      const patch = {};
      if (this.state.vkSay === key) patch.vkSay = '';
      if (r && r.missing) patch.vkNote = { kind: 'voice', code: 'missing', lang: lang };
      this.setState(patch);
    }, (err) => { if (this.state.vkSay === key) this.setState({ vkSay: '', vkNote: { kind: 'voice', code: (err && err.code) || 'synthesis-failed' } }); });
  }
  // Translates messages into the reader's language, in one call.
  vkTranslateMsgs(texts, to, manual) {
    const VK = this._vk;
    if (!VK || !texts.length || !to) return;
    const mark = (on) => {
      const b = Object.assign({}, this.state.vkTrBusy || {});
      texts.forEach((t) => { if (on) b[to + '|' + t] = 1; else delete b[to + '|' + t]; });
      return b;
    };
    this.setState({ vkTrBusy: mark(true) });
    VK.translate(texts, to).then((r) => {
      const gap = (r || []).some((x) => !x);
      const patch = { vkTrBusy: mark(false), vkTick: (this.state.vkTick || 0) + 1 };
      if (gap && manual) patch.vkNote = { kind: 'ai', code: 'invalid_json' };
      this.setState(patch);
    }, (err) => {
      const code = (err && err.code) || 'upstream_error';
      const patch = { vkTrBusy: mark(false) };
      if (manual || VK.AI_PERMANENT.indexOf(code) > -1 || code === 'rate_limited' || code === 'session_expired') patch.vkNote = { kind: 'ai', code: code };
      if (VK.aiOff()) patch.vkAi = 'off';
      // too many at once: stop translating by itself until the person turns it back on
      if (code === 'rate_limited') patch.vkAuto = false;
      this.setState(patch);
    });
  }
  // After each render: leaving a conversation stops the voice and the microphone; an
  // open conversation gets its messages in other languages translated, once each.
  vkAutoCheck() {
    const s = this.state, VK = this._vk;
    const inMsgs = this.vkInMessages();
    const where = inMsgs ? this.vkWhere() : '';
    // the newest message stays in view: on opening a conversation, when one arrives, and
    // when translations make the last ones taller (unless the reader has scrolled up)
    if (inMsgs) {
      const n = this.vkThreadMsgs().length, tick = s.vkTick || 0;
      const was = this._vkAt || { where: '', n: -1, tick: 0 };
      if (was.where !== where || was.n !== n) this.vkScrollEnd(true);
      else if (was.tick !== tick) this.vkScrollEnd(false);
      this._vkAt = { where: where, n: n, tick: tick };
    } else this._vkAt = null;
    if (!VK) return;
    if (where !== this._vkWhere) {
      const was = this._vkWhere;
      this._vkWhere = where;
      if (was && (s.vkSay || s.vkRec || s.vkPrev)) {
        VK.stopSpeaking();
        if (s.vkRec) { this._vkKeep = true; VK.stopListening(); }
        this.setState({ vkSay: '', vkRec: false, vkPrev: null });
        return;
      }
    }
    if (!inMsgs || !s.vkAuto || s.vkAi !== 'ready') { this._vkSig = ''; return; }
    const to = this.vkReader();
    const msgs = this.vkThreadMsgs();
    const last = msgs.length ? msgs[msgs.length - 1].text : '';
    const sig = where + '|' + to + '|' + msgs.length + '|' + last;
    if (sig === this._vkSig) return;
    this._vkSig = sig;
    clearTimeout(this._vkAutoT);
    this._vkAutoT = setTimeout(() => {
      if (!this.vkInMessages() || !this.state.vkAuto || this.state.vkAi !== 'ready' || !VK.lang(to)) return;
      this._vkTried = this._vkTried || {};
      const want = [];
      this.vkThreadMsgs().forEach((m) => {
        if (m.me || !m.text) return;
        if (m.orig && m.orig.lang === to) return;
        const l = m.lang || VK.detectLang(m.text);
        if (!l || l === to) return;
        if (VK.cached(m.text, to) || this._vkTried[to + '|' + m.text]) return;
        if (want.indexOf(m.text) < 0) want.push(m.text);
      });
      if (!want.length) return;
      const batch = want.slice(-12);
      batch.forEach((t) => { this._vkTried[to + '|' + t] = 1; });
      this.vkTranslateMsgs(batch, to, false);
    }, 250);
  }
  vkScrollEnd(force) {
    const go = () => {
      const el = document.querySelector('[data-tp="msg-list"]');
      if (el && (force || el.scrollHeight - el.scrollTop - el.clientHeight < 420)) el.scrollTop = el.scrollHeight;
    };
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(go); else setTimeout(go, 16);
  }
  vkStopAll() {
    clearTimeout(this._vkAutoT);
    if (this._vk) { this._vk.stopSpeaking(); this._vk.stopListening(); }
  }
  // What a notice under the message box says.
  vkNoteVals(n) {
    const VK = this._vk, T = (k, f) => this.vkT(k, f), ui = this.vkUi(), C = this.vkColors();
    const none = { hasNote: false, noteText: '', noteHelp: '', noteHasHelp: false, noteRetry: false, noteBg: C.infoBg, noteFg: C.infoFg };
    if (!n || !VK) return none;
    let text = '', help = '';
    const dict = () => T('vkHelp_' + VK.dictationHint(), T('vkHelp_other', "Use your keyboard's voice typing — it types straight into the box."));
    if (n.kind === 'mic') {
      const c = n.code;
      if (c === 'unsupported') text = T('vkNoMic', "Voice typing isn't available in this browser here.");
      else if (c === 'not-allowed' || c === 'service-not-allowed') text = T('vkMicBlocked', "This page isn't allowed to use the microphone.");
      else if (c === 'audio-capture') text = T('vkNoAudio', 'No microphone was found.');
      else if (c === 'no-speech') text = T('vkNoSpeech', "Didn't catch anything. Try again a little closer to the microphone.");
      else if (c === 'network') text = T('vkNetErr', 'Voice typing needs an internet connection.');
      else if (c === 'language-not-supported') text = T('vkLangNo', "This browser can't listen in {lang}.").replace('{lang}', VK.speechName(this.vkLocNow(), ui));
      else text = T('vkMicFail', "Voice typing couldn't start.");
      if (c !== 'no-speech') help = dict();
    } else if (n.kind === 'ai') {
      const c = n.code;
      if (c === 'not_granted') text = T('vkAiGrant', "Translation is off: Claude wasn't allowed for this page. You can allow it from the page's permissions.");
      else if (c === 'unavailable') text = T('vkAiNone', 'Translation works when this page is opened in Claude.');
      else if (['sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'].indexOf(c) > -1) text = T('vkAiDisabled', "Claude isn't available on this account, so translation is off.");
      else if (c === 'rate_limited') text = T('vkAiBusy', 'Too many translations at once. Try again in a minute.');
      else if (c === 'session_expired') text = T('vkAiSignIn', 'Sign in to Claude again to translate.');
      else text = T('vkAiFail', "Couldn't translate that. Try again.");
    } else {
      if (n.code === 'unsupported') text = T('vkNoSpeak', "This browser can't read messages aloud.");
      else if (n.code === 'missing') text = T('vkNoVoice', "This device has no {lang} voice, so it may sound wrong. You can add one in the device's speech settings.").replace('{lang}', VK.langName(n.lang, ui));
      else text = T('vkSpeakErr', "Couldn't play the voice. Try again.");
    }
    const warn = n.kind === 'ai';
    return { hasNote: true, noteText: text, noteHelp: help, noteHasHelp: !!help, noteRetry: !!n.retry,
      noteBg: warn ? C.warnBg : C.infoBg, noteFg: warn ? C.warnFg : C.infoFg };
  }
  // What the composer's voice and translation tools draw from.
  // c: { to (the language a message goes out in; '' as written), toOpts, sumTo, autoLabel,
  //      prevTitle, ph, sendWord, post(text, meta) }
  vkToolVals(c) {
    const VK = this._vk, s = this.state, T = (k, f) => this.vkT(k, f), ui = this.vkUi();
    const L = { settings: T('vkSettings', 'Voice & translation'), speakIn: T('vkSpeakIn', 'Speak in'), sendIn: T('vkSendIn', 'Send in'), voice: T('vkVoice', 'Voice'),
      speed: T('vkSpeed', 'Speed'), cancel: T('vkCancel', 'Cancel'), sendThis: T('vkSendThis', 'Send this'), sendAsIs: T('vkSendAsIs', 'Send as written'), dismiss: T('vkDismiss', 'Dismiss') };
    const busySend = s.vkBusy === 'send';
    const base = { on: !!VK, L: L, ph: c.ph, sendWord: busySend ? T('vkTranslating', 'Translating…') : c.sendWord, busySend: busySend, sending: busySend, notSending: !busySend,
      rec: false, bar: false, hasHint: false, hasPrev: false, aiOn: false };
    if (!VK) return Object.assign(base, this.vkNoteVals(null));
    const aiOn = s.vkAi === 'ready';
    const draft = String(s.msgDraft || '').trim(), dLang = draft ? VK.detectLang(draft) : '';
    const to = c.to;
    const willTr = aiOn && !!to && !!dLang && dLang !== to;
    const p = s.vkPrev, prevOk = !!(p && draft && p.from === draft && p.to === to);
    const loc = this.vkLocNow();
    const vName = (id) => T('vkV_' + id, id);
    const speedName = { '0.8': T('vkSlow', 'Slow'), '1': T('vkNormal', 'Normal'), '1.2': T('vkFast', 'Fast'), '1.4': T('vkFaster', 'Faster') };
    const auto = !!s.vkAuto, testing = s.vkSay === 'test', bar = !!s.vkBar;
    return Object.assign(base, this.vkNoteVals(s.vkNote), {
      bar: bar, barStr: bar ? 'true' : 'false', barBd: bar ? 'var(--brand)' : 'var(--line)', barBg: bar ? 'var(--brand-soft)' : 'var(--bg-soft)', barRot: bar ? '180deg' : '0deg',
      toggleBar: () => this.setState({ vkBar: !this.state.vkBar }),
      sumTo: c.sumTo, sumToFg: to && aiOn ? 'var(--brand)' : 'var(--text)',
      sumVoice: vName(s.vkVoice) + (s.vkSpeed && s.vkSpeed !== '1' ? ' · \u2066' + s.vkSpeed + '×\u2069' : ''),
      sumLoc: VK.speechName(loc, ui),
      loc: loc, locOpts: VK.SPEECH.map((x) => ({ value: x.loc, label: VK.speechName(x.loc, ui) })), onLoc: (e) => this.vkPref('loc', e.target.value),
      aiOn: aiOn, to: s.vkTo, toOpts: c.toOpts, onTo: (e) => this.vkPref('to', e.target.value),
      voice: s.vkVoice, voiceOpts: VK.VOICES.map((v) => ({ value: v.id, label: vName(v.id), sub: T('vkVs_' + v.id, '') })), onVoice: (e) => this.vkPref('voice', e.target.value),
      speed: s.vkSpeed, speedOpts: VK.SPEEDS.map((x) => ({ value: x, label: '\u2066' + x + '×\u2069 · ' + speedName[x] })), onSpeed: (e) => this.vkPref('speed', e.target.value),
      test: () => this.vkSpeakMsg('test', T('vkTryLine', 'Hello! This is how messages will sound with this voice.'), this.vkReader()),
      testWord: testing ? T('vkStop', 'Stop') : T('vkTry', 'Try the voice'), testStr: testing ? 'true' : 'false', testFg: testing ? 'var(--brand)' : 'var(--text)',
      testing: testing, notTesting: !testing,
      autoStr: auto ? 'true' : 'false', autoTrack: auto ? 'var(--brand)' : 'var(--line)', autoJust: auto ? 'flex-end' : 'flex-start', autoLabel: c.autoLabel,
      toggleAuto: () => this.vkPref('auto', !this.state.vkAuto),
      fine: (aiOn ? T('vkFineAi', "Translations are made by Claude on your Claude account; you're asked once.")
        : (s.vkAi === 'off' ? T('vkFineAiOff', 'Translation is off for this page.') : T('vkFineNoAi', 'Translation works when this page is opened in Claude.'))) +
        ' ' + T('vkFineVoice', "Voices come from this device — natural ones where it has them; the characters change the voice's pitch and pace."),
      mic: () => this.vkMic(), rec: !!s.vkRec, recStr: s.vkRec ? 'true' : 'false', micLabel: s.vkRec ? T('vkMicStop', 'Stop listening') : T('vkMicStart', 'Speak your message'),
      micBd: s.vkRec ? 'var(--danger)' : 'var(--line)', micBg: s.vkRec ? 'var(--danger)' : 'var(--bg-soft)', micFg: s.vkRec ? '#fff' : 'var(--text)', micAnim: s.vkRec ? 'vkRing 1.4s ease-out infinite' : 'none',
      liveLine: T('vkListening', 'Listening — speak in {lang}').replace('{lang}', VK.speechName(loc, ui)),
      ph: s.vkRec ? T('vkListeningPh', 'Listening…') : c.ph,
      hasHint: willTr && !prevOk && !s.vkRec && !busySend, hint: T('vkWillSend', 'Goes out in {lang} when you send').replace('{lang}', VK.langName(to, ui)),
      prevBusy: s.vkBusy === 'preview', prevWord: s.vkBusy === 'preview' ? T('vkTranslating', 'Translating…') : T('vkPreview', 'Preview'), preview: () => this.vkPreview(draft, to),
      hasPrev: prevOk, prevTitle: c.prevTitle, prevText: prevOk ? p.text : '',
      onPrev: (e) => this.setState({ vkPrev: Object.assign({}, this.state.vkPrev, { text: e.target.value }) }),
      prevSend: () => {
        const q = this.state.vkPrev;
        if (!q || !q.text.trim()) return;
        c.post(q.text.trim(), q.same ? { lang: q.to } : { lang: q.to, orig: { text: q.from, lang: q.src || dLang } });
      },
      prevSay: () => this.vkSpeakMsg('prev', p ? p.text : '', to), prevSayWord: s.vkSay === 'prev' ? T('vkStop', 'Stop') : T('vkListen', 'Listen'),
      prevSaying: s.vkSay === 'prev', prevNotSaying: s.vkSay !== 'prev',
      prevCancel: () => this.setState({ vkPrev: null }),
      sendAsIs: () => { if (draft) this.vkSend(draft, '', c.post, { asIs: true }); },
      closeNote: () => this.setState({ vkNote: null })
    });
  }
  // A message bubble's translation, original and Listen / Translate buttons.
  // m: { me, text, lang, orig }; key: the message's place in its conversation.
  vkMsgVals(m, key) {
    const VK = this._vk, s = this.state, T = (k, f) => this.vkT(k, f), ui = this.vkUi(), to = this.vkReader();
    const mine = !!m.me;
    const off = { hasAlt: false, alt: '', altLabel: '', altLine: 'transparent', altKick: 'inherit', trBusy: false, busyWord: '', canSay: false, saying: false, notSaying: true, canTr: false };
    if (!VK || !m.text) return off;
    const mLang = m.lang || VK.detectLang(m.text);
    let alt = '', altLang = '', label = '', kind = '';
    if (m.orig && m.orig.text && (mine || m.orig.lang === to)) {
      alt = m.orig.text; altLang = m.orig.lang || ''; kind = 'orig';
      label = (mine ? T('vkYouWrote', 'You wrote · {lang}') : T('vkTheyWrote', 'Written in {lang}')).replace('{lang}', VK.langName(altLang, ui));
    } else if (!mine && mLang && mLang !== to) {
      const c = VK.cached(m.text, to);
      if (c && !c.same) { alt = c.text; altLang = to; kind = 'tr'; label = T('vkFromLang', 'Translated from {lang}').replace('{lang}', VK.langName(c.src || mLang, ui)); }
    } else if (!mine && m.orig && m.orig.text) {
      // their own words, before the App translated them: hidden until asked for
      alt = m.orig.text; altLang = m.orig.lang || ''; kind = 'theirs';
      label = T('vkTheyWrote', 'Written in {lang}').replace('{lang}', VK.langName(altLang, ui));
    }
    const flip = !!(s.vkHide || {})[key];
    const hidden = kind === 'theirs' ? !flip : flip;
    const show = !!alt && !hidden;
    const needTr = !mine && !!mLang && mLang !== to && !(m.orig && m.orig.lang === to) && !!VK.lang(to);
    const busy = !alt && !!(s.vkTrBusy || {})[to + '|' + m.text];
    const sayKey = 'm:' + key, saying = s.vkSay === sayKey;
    // their message with a translation showing: read the translation, in my language
    const readAlt = show && !mine && altLang === to;
    const sayText = readAlt ? alt : m.text, sayLang = readAlt ? to : (mLang || to);
    return {
      hasAlt: show, alt: alt, altLabel: label, altLine: mine ? 'rgba(255,255,255,.3)' : 'var(--line)', altKick: mine ? 'rgba(255,255,255,.85)' : 'var(--muted)',
      trBusy: busy, busyWord: T('vkTranslating', 'Translating…'),
      canSay: VK.canSpeak(), saying: saying, notSaying: !saying, sayingStr: saying ? 'true' : 'false',
      sayWord: saying ? T('vkStop', 'Stop') : T('vkListen', 'Listen'), sayFg: saying ? 'var(--brand)' : 'var(--muted)',
      say: () => this.vkSpeakMsg(sayKey, sayText, sayLang),
      canTr: !!alt || (needTr && s.vkAi === 'ready' && !busy),
      trWord: alt ? (hidden ? (kind === 'tr' ? T('vkShowTr', 'Show translation') : T('vkShowOrig', 'Show original')) : (kind === 'tr' ? T('vkHideTr', 'Hide translation') : T('vkHideOrig', 'Hide original'))) : T('vkTranslate', 'Translate'),
      tr: () => {
        if (alt) { const h = Object.assign({}, this.state.vkHide || {}); if (h[key]) delete h[key]; else h[key] = 1; this.setState({ vkHide: h }); return; }
        if (this._vkTried) delete this._vkTried[to + '|' + m.text];
        this.vkTranslateMsgs([m.text], to, true);
      }
    };
  }
  // What the shared voice and translation code needs from the App.
  vkT(k, f) { return this.t(k, f); }
  vkUi() { return this.state.lang || 'en'; }
  vkReader() { return this.state.lang || 'en'; }
  vkPrefKey() { return 'tp-app-vk'; }
  vkDefaultTo() { return 'off'; }
  vkColors() { return { infoBg: 'var(--brand-soft)', infoFg: 'var(--brand)', warnBg: 'var(--live-soft)', warnFg: 'var(--live-ink)' }; }
  vkInMessages() { return this.state.view === 'messages'; }
  vkWhere() { return 'app:' + (this.state.msgWith || 'team'); }
  // The conversation as shown: the designed messages carry English and Arabic.
  vkThreadMsgs() {
    const s = this.state, ar = s.lang === 'ar';
    const ag = s.msgWith && s.msgWith !== 'team' ? (s.agents || []).filter((x) => x.id === s.msgWith)[0] : null;
    if (ag) return ag.msgs.map((m, i) => ({ key: 'ag:' + ag.id + ':' + i, me: !!m.me, text: m.sys ? '' : (m.t[0] || ''), lang: m.lang, orig: m.orig }));
    return (s.msgs || this._seed || []).map((m, i) => {
      const two = !!(m.t && m.t[1]);
      return { key: 'app:' + i, me: !!m.me, text: two && ar ? m.t[1] : (m.t ? m.t[0] : ''), lang: two ? (ar ? 'ar' : 'en') : m.lang, orig: m.orig };
    });
  }

  renderVals() {
    const s = this.state;
    const d = s.data;
    const w = s.width;
    const ar = s.lang === 'ar';
    const U = s.ui
      ? (ar ? s.ui.ar : Object.assign({}, s.ui.en, s.ui[s.lang] || {}))
      : {};
    const T = (k, f) => U[k] || f;
    const M = s.mo;
    const cur = M ? M.find(s.cur || 'usd') : { symbol: '$', code: 'USD', flag: '🇺🇸' };
    const unreadCount = NOTIFS.filter((n) => (s.readIds || []).indexOf(n.id) < 0).length;
    const sinceLabel = s.me && s.me.since ? (ar ? s.me.since[1] : s.me.since[0]) : T('since', 'March 2026');

    const nav = [
      { id: 'dash', label: T('navDash', 'Dashboard') },
      { id: 'book', label: T('navBook', 'Book a trip') },
      { id: 'trips', label: T('navTrips', 'My trips') },
      { id: 'custom', label: T('navCustom', 'Custom trip') },
      { id: 'wallet', label: T('navWallet', 'Wallet') },
      { id: 'invoices', label: T('navInvoices', 'Invoices') },
      { id: 'vouchers', label: T('navVouchers', 'Vouchers') },
      { id: 'deals', label: T('navDeals', 'Deals') },
      { id: 'loyalty', label: T('navLoyalty', 'Loyalty') },
      { id: 'messages', label: T('navMessages', 'Messages'), badge: !s.msgRead, badgeN: String(s.msgUnseen || 1) }
    ].filter((n) => !this.appOff(n.id)).map((n) => {
      const on = s.view === n.id || (n.id === 'book' && s.view === 'program') || (n.id === (s.payBack === 'deals' ? 'deals' : (s.payBack === 'trips' ? 'trips' : 'book')) && s.view === 'pay');
      return {
        label: n.label, badge: !!n.badge, badgeN: n.badgeN || '',
        bg: on ? 'var(--brand)' : 'transparent', fg: on ? '#fff' : 'var(--nav-text)', dot: on ? '#fff' : 'var(--nav-soft)',
        go: () => (n.id === 'messages' ? this.openMessages() : this.setState({ view: n.id }))
      };
    });

    // ---- loyalty + checkout maths ----
    let tier = TIERS[0], nextTier = null;
    for (let i = 0; i < TIERS.length; i++) { if (s.points >= TIERS[i].from) tier = TIERS[i]; }
    for (let i = 0; i < TIERS.length; i++) { if (TIERS[i].from > s.points) { nextTier = TIERS[i]; break; } }
    const tierPct = nextTier ? Math.round((s.points - tier.from) / (nextTier.from - tier.from) * 100) : 100;
    let tierReached = 0;
    for (let i = 0; i < TIERS.length; i++) { if (s.points >= TIERS[i].from) tierReached = i + 1; }
    const earnRate = tier.id === 'pharaoh' ? 0.12 : (tier.id === 'nile' ? 0.08 : 0.05);
    const tierName = ar ? tier.ar : tier.en;
    const tierTitle = ar ? T('tierWord', 'فئة') + ' ' + tierName : tierName + ' ' + T('tierWord', 'tier');
    const tierGapLine = nextTier
      ? (nextTier.from - s.points).toLocaleString('en-US') + ' ' + T('ptsTo', 'points to') + ' ' + (ar ? nextTier.ar : nextTier.en)
      : T('topTier', 'Top tier reached');

    // Voucher expiry dates, as timestamps, so the cards can count down.
    const vEnds = {};
    VOUCHERS.forEach((v) => { const t = Date.parse(v.expires); if (!isNaN(t)) vEnds[v.code] = t; });

    const activeIds = Object.keys(s.active).filter((k) => s.active[k] > s.lastNow);
    const seed = [
      { me: false, t: ['Welcome back. Your Egypt in 11 days booking is confirmed and I have your documents ready.', 'أهلًا بعودتك. حجز «مصر في ١١ يومًا» مؤكد ومستنداتك جاهزة.'], w: ['09:12', '٩:١٢'], card: ['Trip documents', 'مستندات الرحلة'], cardT: ['TP-EG11-2647 · voucher, visas, insurance', 'TP-EG11-2647 · القسيمة والتأشيرات والتأمين'], cardB: ['Open My trips', 'افتح رحلاتي'] },
      { me: true, t: ['Thanks. Is the balloon add-on still open for the Luxor leg?', 'شكرًا. هل إضافة البالون في الأقصر ما زالت متاحة؟'], w: ['09:14', '٩:١٤'] },
      { me: false, t: ['It is, and you have 3,480 points — enough to take it as a reward instead of paying for it. It has to be used within five days once redeemed.', 'نعم، ولديك ٣٤٨٠ نقطة — تكفي لأخذها كمكافأة بدل الدفع. يجب استخدامها خلال خمسة أيام بعد الاستبدال.'], w: ['09:15', '٩:١٥'] }
    ];
    this._seed = seed;
    // which conversation is open: the TourPass team, or one of the traveller's agents
    const agNow = s.msgWith && s.msgWith !== 'team' ? (s.agents || []).filter((x) => x.id === s.msgWith)[0] || null : null;
    const thread = agNow ? agNow.msgs.map((m, i) => Object.assign({
      text: m.t[0] || '', hasText: !!m.t[0], when: m.w ? (ar && m.w[1] ? m.w[1] : m.w[0]) : '', sys: !!m.sys, notSys: !m.sys,
      sysText: m.sys ? (m.sys === 'left' ? T('cvAppLeft', 'The TourPass team left the conversation') : T('cvAppJoined', 'The TourPass team joined the conversation')) : '',
      just: m.me ? 'flex-end' : 'flex-start', align: m.me ? 'end' : 'start', radius: m.me ? '14px 14px 3px 14px' : '14px 14px 14px 3px',
      bg: m.me ? 'var(--brand)' : 'var(--card)', fg: m.me ? '#fff' : 'var(--text)', hasCard: false, cardBg: '', cardKick: '', cardKicker: '', cardTitle: '', cardBtn: '', cardGo: () => {},
      hasWho: !m.me && m.who === 'TourPass', whoName: T('cvTeamShort', 'TourPass team'),
      hasTick: !!m.me, tick: m.read ? '✓✓' : '✓', tickFg: m.read ? 'var(--info, #0a84ff)' : 'var(--muted2)', tickRead: m.read ? 'true' : 'false', tickTitle: m.read ? T('cvRead', 'Read') : T('cvSent', 'Sent')
    }, this.msgFileVals(m.file), this.vkMsgVals({ me: !!m.me, text: m.t[0] || '', lang: m.lang, orig: m.orig }, 'ag:' + agNow.id + ':' + i))) : (s.msgs || seed).map((m, i) => ({
      text: ar && m.t[1] ? m.t[1] : m.t[0],
      when: ar && m.w[1] ? m.w[1] : m.w[0],
      just: m.me ? 'flex-end' : 'flex-start',
      align: m.me ? 'end' : 'start',
      radius: m.me ? '14px 14px 3px 14px' : '14px 14px 14px 3px',
      bg: m.me ? 'var(--brand)' : 'var(--card)',
      fg: m.me ? '#fff' : 'var(--text)',
      hasCard: !!m.card,
      cardBg: m.me ? 'rgba(255,255,255,.16)' : 'var(--bg-soft)',
      cardKick: m.me ? 'rgba(255,255,255,.72)' : 'var(--muted2)',
      cardKicker: m.card ? (ar ? m.card[1] : m.card[0]) : '',
      cardTitle: m.cardT ? (ar ? m.cardT[1] : m.cardT[0]) : '',
      cardBtn: m.cardB ? (ar ? m.cardB[1] : m.cardB[0]) : '',
      cardGo: () => this.setState({ view: 'trips' }),
      hasText: !!(m.t && m.t[0]), sys: false, notSys: true, hasWho: false, whoName: '',
      hasTick: !!m.me && m.read !== undefined, tick: m.read ? '✓✓' : '✓', tickFg: m.read ? 'var(--info, #0a84ff)' : 'var(--muted2)', tickRead: m.read ? 'true' : 'false', tickTitle: m.read ? T('cvRead', 'Read') : T('cvSent', 'Sent'),
      hasFile: false, fileImg: false, filePdf: false, fileGone: false
    }));
    // translation, original and Listen / Translate on each message; files
    if (!agNow) {
      this.vkThreadMsgs().forEach((v, i) => { if (thread[i]) Object.assign(thread[i], this.vkMsgVals(v, v.key)); });
      (s.msgs || seed).forEach((m, i) => { if (thread[i] && m.file) Object.assign(thread[i], this.msgFileVals(m.file)); });
    }
    // the language a message goes out in ('' as written) and how it is sent
    const VKM = this._vk;
    const vkTo = VKM && s.vkTo && s.vkTo !== 'off' && VKM.lang(s.vkTo) ? s.vkTo : '';
    const vkPost = (txt, meta) => this.pushMsg(txt, meta);

    const titles = { vouchers: T('navVouchers', 'Vouchers'), deals: T('navDeals', 'Deals'), messages: T('navMessages', 'Messages'), topup: T('topUp', 'Top up'), dash: T('navDash', 'Dashboard'), book: T('navBook', 'Book a trip'), program: T('navBook', 'Book a trip'), trips: T('navTrips', 'My trips'), custom: T('navCustom', 'Custom trip'), wallet: T('navWallet', 'Wallet'), invoices: T('navInvoices', 'Invoices'), loyalty: T('navLoyalty', 'Loyalty'), notif: T('navNotif', 'Notifications'), profile: T('navProfile', 'Profile'), pay: T('checkout', 'Checkout') };
    const base = {
      // (before the data: no trip is open, so the trip map isn't drawn with empty values)
      tripOpen: false,
      isDesk: w >= 960, isMob: w < 960,
      nav,
      ui: U,
      pageTitle: titles[s.view] || '',
      favOpen: !!s.favOpen, notifOpen: !!s.notifOpen,
      anyMenu: !!(s.favOpen || s.notifOpen || s.langOpen || s.curOpen),
      closeMenus: () => this.setState({ favOpen: false, notifOpen: false, langOpen: false, curOpen: false }),
      toggleFavs: () => this.setState({ favOpen: !s.favOpen, notifOpen: false, langOpen: false, curOpen: false }),
      toggleNotifs: () => this.setState({ notifOpen: !s.notifOpen, favOpen: false, langOpen: false, curOpen: false }),
      hasFavs: s.favs.length > 0, noFavs: s.favs.length === 0, favCount: String(s.favs.length),
      favHead: T('favTitle', 'Favourites') + (s.favs.length ? ' · ' + s.favs.length : ''),
      favIconFill: s.favs.length ? 'var(--danger)' : 'none',
      favIconStroke: s.favs.length ? 'var(--danger)' : 'currentColor',
      favList: ((d && d.PROGRAMS) || []).filter((p) => s.favs.indexOf(p.id) > -1).map((p) => ({
        title: (ar ? p.ar : p.en).title, tone: p.tone,
        shot: this.ppic(p.id, 200), hasShot: !!this.ppic(p.id),
        rating: this.rateText(p), price: this.money(this.netPrice(p)),
        open: () => this.goTo({ view: 'program', sel: p.id }),
        remove: (e) => this.toggleFav(p.id, e)
      })),
      hasUnread: unreadCount > 0, unreadN: String(unreadCount),
      unreadLabel: unreadCount + ' ' + T('newWord', 'new'),
      markAllRead: () => { const all = NOTIFS.map((n) => n.id); this.saveRead(all); this.setState({ readIds: all, read: true }); },
      seeAllNotifs: () => this.goTo({ view: 'notif' }),
      notifList: NOTIFS.map((n) => {
        const seen = (s.readIds || []).indexOf(n.id) > -1;
        const k = KINDS[n.kind] || KINDS.trip;
        return {
          title: ar ? n.ar[0] : n.en[0], body: ar ? n.ar[1] : n.en[1], when: ar ? n.when[1] : n.when[0],
          ico: k.ico, icoBg: k.bg, icoFg: k.fg,
          bg: seen ? 'transparent' : 'var(--brand-soft)', weight: seen ? '600' : '800',
          dot: seen ? 'transparent' : 'var(--brand)',
          open: () => {
            const next = seen ? s.readIds : (s.readIds || []).concat([n.id]);
            this.saveRead(next);
            this.setState({ readIds: next });
            this.goTo(n.to);
          }
        };
      }),
      curSymbol: cur.symbol, curCode: ar ? (cur.arShort || cur.code) : cur.code, curFlag: cur.flag,
      curOpen: !!s.curOpen,
      toggleCur: () => this.setState({ curOpen: !s.curOpen, langOpen: false, favOpen: false, notifOpen: false }),
      curList: (M ? M.CURRENCIES : []).map((c) => ({
        code: ar ? (c.arShort || c.code) : c.code, name: ar ? c.ar : c.en, flag: c.flag, symbol: c.symbol,
        locked: !!c.gated && !s.resident,
        on: (s.cur || 'usd') === c.id,
        bg: (s.cur || 'usd') === c.id ? 'var(--brand-soft)' : 'transparent',
        fg: (s.cur || 'usd') === c.id ? 'var(--brand)' : 'var(--text)', fw: (s.cur || 'usd') === c.id ? '700' : '500', checkOp: (s.cur || 'usd') === c.id ? '1' : '0',
        pick: () => this.setState({ cur: c.id, resident: c.id === 'egp', payCur: '', curOpen: false })
      })),
      idOpen: !!s.idOpen, natId: s.natId || '', idErr: s.idErr || '',
      idBd: s.idErr ? 'var(--danger)' : 'var(--line)',
      natIdCount: (s.natId || '').length + ' / 14',
      onNatId: (e) => this.setState({ natId: e.target.value.replace(/[^\d]/g, '').slice(0, 14), idErr: '' }),
      closeId: () => this.setState({ idOpen: false, idErr: '' }),
      submitId: () => {
        const r = M ? M.checkNationalId(s.natId) : { ok: false, reason: 'length' };
        if (!r.ok) { this.setState({ idErr: r.reason === 'length' ? T('idErrLength', 'A national ID is 14 digits.') : T('idErrShape', 'That does not look valid.') }); return; }
        this.setState({ resident: true, cur: 'egp', idOpen: false, idErr: '' });
        this.flash(T('residentOn', 'Resident rate applied'));
      },
      langOpen: !!s.langOpen,
      toggleLangMenu: () => this.setState({ langOpen: !s.langOpen, curOpen: false, favOpen: false, notifOpen: false }),
      langShort: String(s.lang || 'en').toUpperCase(),
      langList: this.appLangs().map((l) => ({
        name: l.name, code: l.id.toUpperCase(), on: l.id === s.lang,
        bg: l.id === s.lang ? 'var(--brand-soft)' : 'transparent',
        fg: l.id === s.lang ? 'var(--brand)' : 'var(--text)', fw: l.id === s.lang ? '700' : '500', checkOp: l.id === s.lang ? '1' : '0',
        pick: () => { this.setState({ langOpen: false }); this.setLang(l.id); }
      })),
      toggleTheme: () => this.setTheme(s.theme === 'dark' ? 'light' : 'dark'),
      themeLabel: s.theme === 'dark' ? T('themeDark', 'Dark') : T('themeLight', 'Light'),
      goNotif: () => this.setState({ view: 'notif' }),
      unread: unreadCount > 0,
      zoomOpen: !!s.zoom,
      zoomSrc: s.zoom || '',
      // Built here, not in the template: a {{ hole }} inside src is fetched
      // literally while the template streams, before any value exists.
      zoomImg: s.zoom ? React.createElement('img', {
        src: s.zoom, alt: '',
        style: { display: 'block', width: '100%', maxHeight: '82vh', objectFit: 'contain', boxShadow: '0 30px 90px rgba(0,0,0,.6)' }
      }) : null,
      closeZoom: () => this.setState({ zoom: '' }),
      zoom: (e) => {
        const url = this.shotFrom(e.currentTarget || e.target);
        if (url) this.setState({ zoom: url });
      },
      initial: (s.pf.name || '?').trim().charAt(0).toUpperCase(),
      goDash: () => this.setState({ view: 'dash' }),
      logOut: () => { if (window.TPData) window.TPData.signOut(); },
      hasTrips: MY_TRIPS.length > 0, noTrips: MY_TRIPS.length === 0,
      goCustom: () => this.setState({ view: 'custom' }),
      goWallet: () => this.setState({ view: 'wallet' }),
      goProfile: () => this.setState({ view: 'profile' }),
      vBook: s.view === 'book', goBook: () => this.setState({ view: 'book' }),
      vDash: s.view === 'dash', vProgram: s.view === 'program', vTrips: s.view === 'trips',
      vCustom: s.view === 'custom', vWallet: s.view === 'wallet', vInvoices: s.view === 'invoices', vNotif: s.view === 'notif', vProfile: s.view === 'profile',
      vLoyalty: s.view === 'loyalty', vPay: s.view === 'pay',
      vVouchers: s.view === 'vouchers', vDeals: s.view === 'deals', vMessages: s.view === 'messages',
      goVouchers: () => this.setState({ view: 'vouchers' }),
      pf: { name: s.pf.name, tier: tierTitle, since: sinceLabel, tierLine: tierTitle + ' · ' + T('joined', 'joined') + ' ' + sinceLabel },
      set: s.set,
      toast: !!s.toast, toastMsg: s.toast,
      members: s.members, memHint: T('upToN', 'Up to 12 people on one booking'),
      memUp: () => this.setState({ members: Math.min(MAX_MEMBERS, s.members + 1) }),
      memDown: () => this.setState({ members: Math.max(1, s.members - 1) }),
      coupon: s.coupon,
      couponBd: s.couponOk === 'bad' ? 'var(--danger)' : 'var(--line)',
      couponMsg: s.couponOk === 'bad' ? T('notRecognised', 'That code is not recognised.') : (s.couponOk === 'ok' ? T('codeApplied', 'Code applied.') : ''),
      couponMsgFg: s.couponOk === 'bad' ? 'var(--danger)' : 'var(--brand)',
      onCoupon: (e) => this.setState({ coupon: e.target.value.toUpperCase(), couponOk: '' }),
      applyCoupon: () => {
        const hit = VOUCHERS.filter((v) => v.code === s.coupon.trim())[0];
        if (!hit) {
          const AK = window.TPData && window.TPData.agents, code = s.coupon.trim().toUpperCase(), h = AK ? AK.lookup(code) : null;
          if (!h) { this.setState({ couponOk: 'bad' }); return; }
          this.setState({ applied: code, couponOk: 'ok', refOff: false });
          this.flash(T('agentCodeApplied', 'Agent code applied:') + ' ' + code + ' · −' + h.pct + '%');
          return;
        }
        this.setState({ applied: hit.code, couponOk: 'ok' });
        this.flash((ar ? hit.titleAr : hit.title) + ' ' + T('appliedToBooking', 'applied to this booking.'));
      },
      readAll: () => { const all = NOTIFS.map((n) => n.id); this.saveRead(all); this.setState({ read: true, readIds: all }); },
      editing: s.editing, notEditing: !s.editing,
      editLabel: s.editing ? T('cancel', 'Cancel') : T('editInfo', 'Edit information'),
      editBg: s.editing ? 'transparent' : 'var(--brand)',
      editFg: s.editing ? 'var(--card)' : 'var(--text)',
      editBd: s.editing ? 'var(--nav-soft)' : 'var(--brand)',
      toggleEdit: () => this.setState({ editing: !s.editing }),
      saveProfile: () => { this.setState({ editing: false }); if (window.TPData) window.TPData.client.saveProfile(s.pf); this.flash(T('savedInfo', 'Personal information saved.')); },
      initialBig: (s.pf.name || '?').trim().charAt(0).toUpperCase(),
      profileMeta: [
        { label: T('fPhone', 'Mobile'), value: s.pf.phone, ok: true },
        { label: T('fEmail', 'Email'), value: s.pf.email, ok: !!s.pf.email },
        { label: T('memberSince', 'Member since'), value: sinceLabel, ok: true }
      ],
      // ---- password change ----
      pwOpen: s.pwOpen === true, pwClosed: s.pwOpen !== true,
      openPw: () => this.setState({ pwOpen: true, pwOld: '', pwNew: '', pwNew2: '', pwErr: {}, pwDone: false }),
      closePw: () => this.setState({ pwOpen: false }),
      pwOld: s.pwOld || '', pwNew: s.pwNew || '', pwNew2: s.pwNew2 || '',
      pwOldBd: s.pwErr && s.pwErr.old ? 'var(--danger)' : 'var(--line)',
      pwNewBd: s.pwErr && s.pwErr.neu ? 'var(--danger)' : 'var(--line)',
      pwNew2Bd: s.pwErr && s.pwErr.match ? 'var(--danger)' : 'var(--line)',
      pwErrText: (s.pwErr && (s.pwErr.old || s.pwErr.neu || s.pwErr.match)) || '',
      onPwOld: (e) => this.setState({ pwOld: e.target.value, pwErr: {} }),
      onPwNew: (e) => this.setState({ pwNew: e.target.value, pwErr: {} }),
      onPwNew2: (e) => this.setState({ pwNew2: e.target.value, pwErr: {} }),
      pwStrength: (function () {
        const v = s.pwNew || '';
        let n = 0;
        if (v.length >= 8) n++;
        if (/[A-Z]/.test(v) && /[a-z]/.test(v)) n++;
        if (/\d/.test(v)) n++;
        if (/[^\w\s]/.test(v)) n++;
        return n;
      })(),
      pwBars: [1, 2, 3, 4].map((i) => {
        const v = s.pwNew || '';
        let n = 0;
        if (v.length >= 8) n++;
        if (/[A-Z]/.test(v) && /[a-z]/.test(v)) n++;
        if (/\d/.test(v)) n++;
        if (/[^\w\s]/.test(v)) n++;
        return { bg: i <= n ? (n < 3 ? 'var(--danger)' : (n === 3 ? 'var(--live)' : 'var(--ok)')) : 'var(--line)' };
      }),
      pwStrengthLabel: (function () {
        const v = s.pwNew || '';
        if (!v) return T('pwRules', 'Eight characters, one number, one capital.');
        let n = 0;
        if (v.length >= 8) n++;
        if (/[A-Z]/.test(v) && /[a-z]/.test(v)) n++;
        if (/\d/.test(v)) n++;
        if (/[^\w\s]/.test(v)) n++;
        return n < 3 ? T('pwWeak', 'Weak') : (n === 3 ? T('pwOk', 'Good') : T('pwStrong', 'Strong'));
      })(),
      pwSaved: s.pwDone === true,
      savePw: () => {
        const er = {};
        if ((s.pwOld || '') !== (s.accountPass || 'tourpass2026')) er.old = T('errWrongPass', 'That password is not right.');
        if ((s.pwNew || '').length < 8) er.neu = T('errPassShort', 'Use eight characters or more.');
        if (s.pwNew !== s.pwNew2) er.match = T('errPassMatch', 'The two passwords do not match.');
        if (Object.keys(er).length) { this.setState({ pwErr: er }); return; }
        this.setState({ accountPass: s.pwNew, pwDone: true, pwErr: {}, pwOld: '', pwNew: '', pwNew2: '' });
        if (window.TPData) window.TPData.client.setPassword(s.pwNew);
        this.flash(T('pwChanged', 'Password changed.'));
        setTimeout(() => this.setState({ pwOpen: false, pwDone: false }), 1800);
      },
      // ---- change and verify mobile ----
      phOpen: s.phOpen === true, phClosed: s.phOpen !== true,
      phCannotSend: !/^1[0125]\d{8}$/.test(s.phNew || ''),
      openPh: () => this.setState({ phOpen: true, phNew: '', phCode: '', phSent: false, phErr: '', phDone: false }),
      closePh: () => this.setState({ phOpen: false }),
      phNew: s.phNew || '', phCode: s.phCode || '',
      phBd: s.phErr === 'num' ? 'var(--danger)' : 'var(--line)',
      phCodeBd: s.phErr === 'code' ? 'var(--danger)' : 'var(--line)',
      phErrText: s.phErr === 'num' ? T('errPhoneBad', 'That is not an Egyptian mobile number.')
        : (s.phErr === 'code' ? T('errCode', 'Enter the six-digit code.')
        : (s.phErr === 'same' ? T('errSameNumber', 'That is already your number.') : '')),
      onPhNew: (e) => this.setState({ phNew: e.target.value.replace(/[^\d]/g, '').replace(/^0+/, '').slice(0, 10), phErr: '', phSent: false }),
      onPhCode: (e) => this.setState({ phCode: e.target.value.replace(/[^\d]/g, '').slice(0, 6), phErr: '' }),
      phSent: s.phSent === true, phNotSent: s.phSent !== true,
      phCanSend: /^1[0125]\d{8}$/.test(s.phNew || ''),
      phSendBg: /^1[0125]\d{8}$/.test(s.phNew || '') ? 'var(--brand)' : 'var(--bg)',
      phSendFg: /^1[0125]\d{8}$/.test(s.phNew || '') ? '#fff' : 'var(--muted2)',
      phMask: s.phNew ? '+20 ' + (s.phNew || '').slice(0, 3) + ' ••• ' + (s.phNew || '').slice(-2) : '',
      phDone: s.phDone === true,
      sendPhCode: () => {
        const v = s.phNew || '';
        if (!/^1[0125]\d{8}$/.test(v)) { this.setState({ phErr: 'num' }); return; }
        if ('+20 ' + v === (s.pf.phone || '').replace(/\s+/g, ' ')) { this.setState({ phErr: 'same' }); return; }
        this.setState({ phSent: true, phCode: '', phErr: '' });
      },
      confirmPh: () => {
        if (!/^\d{6}$/.test(s.phCode || '')) { this.setState({ phErr: 'code' }); return; }
        const pretty = '+20 ' + (s.phNew || '').slice(0, 3) + ' ' + (s.phNew || '').slice(3, 6) + ' ' + (s.phNew || '').slice(6);
        this.setState({ pf: Object.assign({}, s.pf, { phone: pretty }), phDone: true, phErr: '' });
        if (window.TPData) window.TPData.client.saveProfile(Object.assign({}, s.pf, { phone: pretty }));
        this.flash(T('phoneChanged', 'Mobile number verified and saved.'));
        setTimeout(() => this.setState({ phOpen: false, phDone: false }), 1800);
      },
      fields: [
        { k: 'name', label: T('fName', 'Full name'), ph: 'Your name' },
        { k: 'email', label: T('fEmail', 'Email'), ph: 'you@example.com' },
        { k: 'phone', label: T('fPhone', 'Mobile'), ph: '+20 …' },
        { k: 'nationality', label: T('fNat', 'Nationality'), ph: 'Nationality' },
        { k: 'passport', label: T('fPass', 'Passport number'), ph: 'Passport' },
        { k: 'dob', label: T('fDob', 'Date of birth'), ph: 'YYYY-MM-DD' },
        { k: 'city', label: T('fCity', 'Home city'), ph: 'City' },
        { k: 'emergency', label: T('fEmerg', 'Emergency contact'), ph: '+20 …' }
      ].map((f) => ({
        label: f.label, ph: f.ph, value: s.pf[f.k] || '',
        shown: s.pf[f.k] ? s.pf[f.k] : T('notAdded', 'Not added'),
        fg: s.pf[f.k] ? 'var(--text)' : 'var(--muted2)',
        onChange: (e) => this.setState({ pf: Object.assign({}, s.pf, { [f.k]: e.target.value }) })
      })),

      vouchers: VOUCHERS.filter((v) => s.owned.indexOf(v.code) > -1).map((v) => ({
        code: v.code, title: ar ? v.titleAr : v.title,
        terms: (ar ? v.termsAr : v.terms) + ' · ' + (ar ? v.expiresAr : v.expires),
        valueLabel: this.voucherValue(v) + ' ' + (v.kind === 'addon' ? T('freeAddon', 'add-on') : T('offWord', 'off')),
        kicker: v.kind === 'addon' ? T('voucherAddon', 'Add-on voucher') : T('voucherDiscount', 'Discount voucher'),
        tag: s.applied === v.code ? T('applied', 'Applied') : T('ready', 'Ready'),
        cardBg: v.dark ? 'var(--ink)' : 'var(--card)',
        fg: v.dark ? '#fff' : 'var(--text)',
        subFg: v.dark ? 'var(--ink-text)' : 'var(--muted)',
        kickerFg: v.dark ? 'var(--ink-text)' : 'var(--muted2)',
        codeBd: v.dark ? 'var(--ink-soft)' : 'var(--line)',
        tagBg: s.applied === v.code ? 'var(--brand)' : (v.dark ? 'var(--ink-soft)' : 'var(--bg)'),
        tagFg: s.applied === v.code ? '#fff' : (v.dark ? '#fff' : 'var(--muted)'),
        btnBg: 'var(--brand)',
        btnFg: '#fff',
        btnBd: 'var(--brand)',
        giftBd: v.dark ? 'var(--ink-soft)' : 'var(--line)',
        useLabel: s.applied === v.code ? T('appliedTag', 'Applied · tap to remove') : T('useOnBooking', 'Use on a booking'),
        use: () => {
          const on = s.applied === v.code;
          this.setState({ applied: on ? '' : v.code });
          this.flash(on ? (ar ? v.titleAr : v.title) + ' ' + T('unapplied', 'removed from your next booking.')
                        : (ar ? v.titleAr : v.title) + ' ' + T('willApply', 'will apply to your next booking.'));
        },
        // Applied confirmation, shown in the card itself.
        isApplied: s.applied === v.code,
        appliedNote: T('appliedNote', 'Applied to your next booking. The discount appears at checkout.'),
        // Deadline counter, only where the voucher expires soon enough to matter.
        hasClock: !!vEnds[v.code],
        clockLabel: vEnds[v.code] && vEnds[v.code] - s.lastNow < 24 * 3600000 ? T('endingSoon', 'Ending soon') : T('expiresInShort', 'Expires in'),
        clockFg: vEnds[v.code] && vEnds[v.code] - s.lastNow < 24 * 3600000 ? 'var(--danger)' : (v.dark ? 'var(--live)' : 'var(--brand)'),
        units: (function (self) {
          const left = Math.max(0, (vEnds[v.code] || 0) - s.lastNow);
          const p = (x) => String(x).padStart(2, '0');
          return [
            { v: p(Math.floor(left / 86400000)), k: T('dtD', 'days') },
            { v: p(Math.floor(left / 3600000) % 24), k: T('dtH', 'hrs') },
            { v: p(Math.floor(left / 60000) % 60), k: T('dtM', 'min') },
            { v: p(Math.floor(left / 1000) % 60), k: T('dtS', 'sec') }
          ];
        })(this),
        unitBg: v.dark ? 'var(--ink-soft)' : 'var(--bg)',
        unitFg: v.dark ? '#fff' : 'var(--text)',
        unitKeyFg: v.dark ? 'var(--ink-text)' : 'var(--muted2)',
        copied: s.copied === v.code, notCopied: s.copied !== v.code,
        copyLabel: s.copied === v.code ? T('copiedWord', 'Copied') : T('copyWord', 'Copy'),
        copy: () => {
          const done = () => { this.setState({ copied: v.code }); this.flash(v.code + ' ' + T('codeCopied', 'copied. Paste it at checkout.')); setTimeout(() => this.setState({ copied: '' }), 2200); };
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(v.code).then(done, done);
          else done();
        },
        gift: () => this.flash(v.code + ' ' + T('giftSent', 'sent. Your friend gets it by email and SMS.'))
      })),
      cashBalance: this.money(s.walletCash),
      vEndsReady: true,
      walletPager: this.apg('wallet', (s.me && s.me.walletLog) || [], 5).pager,
      walletLog: (s.me ? this.apg('wallet', s.me.walletLog || [], 5).rows : [
        { en: 'Top-up · card', ar: 'إضافة رصيد · بطاقة', d: ['28 Aug 2026', '٢٨ أغسطس ٢٠٢٦'], a: '+$200' },
        { en: 'Egypt in 11 days · deposit', ar: 'مصر في ١١ يومًا · عربون', d: ['12 Aug 2026', '١٢ أغسطس ٢٠٢٦'], a: '−$418' },
        { en: 'Refund · Dahab day trip', ar: 'استرداد · رحلة دهب', d: ['4 Aug 2026', '٤ أغسطس ٢٠٢٦'], a: '+$180' },
        { en: 'Referral bonus', ar: 'مكافأة إحالة', d: ['18 Jul 2026', '١٨ يوليو ٢٠٢٦'], a: '+$25' }
      ]).map((x) => ({
        title: ar ? x.ar : x.en, when: ar ? x.d[1] : x.d[0], amount: x.a,
        fg: x.a.charAt(0) === '+' ? 'var(--ok)' : 'var(--muted)'
      })),
      topOpen: s.topOpen,
      openTopUp: () => this.setState({ topOpen: true, topStage: 'form', topErr: '' }),
      closeTopUp: () => this.setState({ topOpen: false, topStage: 'form', topErr: '' }),
      topUpBtn: T('addWord', 'Add') + ' ' + this.money(s.topAmount),
      topAmounts: [50, 100, 250, 500].map((v) => ({
        label: this.money(v),
        bg: s.topAmount === v ? 'var(--brand)' : 'var(--card)',
        fg: s.topAmount === v ? '#fff' : 'var(--text)',
        bd: s.topAmount === v ? 'var(--brand)' : 'var(--line)',
        pick: () => this.setState({ topAmount: v })
      })),
      topMethods: METHODS.filter((m) => m.id === 'card' || m.id === 'instapay' || m.id === 'fawry').map((m) => ({
        label: ar ? m.ar : m.en,
        bg: s.topMethod === m.id ? 'var(--brand-soft)' : 'var(--card)',
        bd: s.topMethod === m.id ? 'var(--brand)' : 'var(--line)',
        dot: s.topMethod === m.id ? 'var(--brand)' : 'transparent',
        pick: () => this.setState({ topMethod: m.id })
      })),
      topStage: s.topStage || 'form',
      tpForm: (s.topStage || 'form') === 'form', tpBusy: s.topStage === 'busy',
      tpOtp: s.topStage === 'otp', tpDone: s.topStage === 'done',
      tpPending: s.topStage === 'pending', tpFail: s.topStage === 'fail',
      topCustom: s.topCustom || '',
      onTopCustom: (e) => {
        const v = e.target.value.replace(/[^\d]/g, '').slice(0, 5);
        this.setState({ topCustom: v, topAmount: v ? Number(v) : 0 });
      },
      topCardNum: s.topCard || '',
      topCardBd: s.topErr === 'num' ? 'var(--danger)' : 'var(--line)',
      topErrText: s.topErr === 'num' ? T('errCardNum', 'Enter the 16-digit card number.')
        : (s.topErr === 'amount' ? T('errTopAmount', 'Enter an amount of $10 or more.')
        : (s.topErr === 'otp' ? T('errCode', 'Enter the six-digit code.') : '')),
      onTopCard: (e) => this.setState({ topCard: e.target.value.replace(/[^\d]/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim(), topErr: '' }),
      topOtp: s.topOtp || '',
      onTopOtp: (e) => this.setState({ topOtp: e.target.value.replace(/[^\d]/g, '').slice(0, 6), topErr: '' }),
      topIsCard: s.topMethod === 'card',
      topRefLabel: s.topRef || '',
      topNewBalance: this.money(s.walletCash),
      topPendingBody: s.topMethod === 'fawry' ? T('pendFawry', 'Give this code at any Fawry outlet.') : T('pendInsta', 'Approve the request in your banking app.'),
      doTopUp: () => {
        if (!s.topAmount || s.topAmount < 10) { this.setState({ topErr: 'amount' }); return; }
        if (s.topMethod === 'card') {
          const digits = (s.topCard || '').replace(/\s/g, '');
          if (digits.length < 16) { this.setState({ topErr: 'num' }); return; }
          if (digits === '4000000000000002') { this.setState({ topStage: 'fail', topErr: '' }); return; }
          this.setState({ topStage: 'busy', topErr: '', topOtp: '' });
          setTimeout(() => this.setState({ topStage: 'otp' }), 900);
          return;
        }
        this.setState({ topStage: 'busy', topErr: '' });
        const tref = 'TW' + Math.floor(2e5 + Math.random() * 7e5);
        setTimeout(() => this.setState({ topStage: 'pending', topRef: tref }), 900);
        if (window.TPData) window.TPData.client.topUp(s.topAmount, s.topMethod, tref, true);
      },
      confirmTopOtp: () => {
        if (!/^\d{6}$/.test(s.topOtp || '')) { this.setState({ topErr: 'otp' }); return; }
        this.setState({ topStage: 'busy', topErr: '' });
        setTimeout(() => this.setState({ topStage: 'done', walletCash: s.walletCash + s.topAmount }), 900);
        if (window.TPData) window.TPData.client.topUp(s.topAmount, 'card', 'TC' + Math.floor(2e5 + Math.random() * 7e5), false);
      },
      retryTop: () => this.setState({ topStage: 'form', topErr: '', topOtp: '' }),
      finishTop: () => {
        this.setState({ topOpen: false, topStage: 'form', topCard: '', topOtp: '', topCustom: '' });
        this.flash(this.money(s.topAmount) + ' ' + T('topUpDone', 'added to your wallet.'));
      },
      // ---- 6. wallet detail behind a settings button ----
      setOpen: !!s.setOpen,
      toggleSet: () => this.setState({ setOpen: !s.setOpen }),
      setCount: Object.keys(s.set).filter((k) => s.set[k]).length + ' / 4',
      walletStats: [
        { label: T('inflowWord', 'Added this year'), value: this.money(s.me ? s.me.walletStats.added : 405) },
        { label: T('spentWord', 'Spent on trips'), value: this.money(s.me ? s.me.walletStats.spent : 418) },
        { label: T('refundWord', 'Refunded to you'), value: this.money(s.me ? s.me.walletStats.refunded : 180) },
        { label: T('vouchersHeld', 'Vouchers held'), value: String(s.owned.length) }
      ],
      hasActive: activeIds.length > 0,
      activeList: activeIds.map((id) => {
        const r = REDEEM.filter((x) => x.id === id)[0];
        const left = Math.max(0, s.active[id] - s.lastNow);
        const p = (v) => String(v).padStart(2, '0');
        return {
          title: r ? (ar ? r.ar : r.en) : id,
          units: [
            { v: p(Math.floor(left / 3600000)), k: T('dtH', 'hrs') },
            { v: p(Math.floor(left / 60000) % 60), k: T('dtM', 'min') },
            { v: p(Math.floor(left / 1000) % 60), k: T('dtS', 'sec') }
          ]
        };
      }),
      dealCards: ((d && d.DEALS) || []).map((g) => {
        const p = d.PROGRAMS.filter((x) => x.id === g.id)[0] || d.PROGRAMS[0];
        const ends = this._dealEnds(g);
        const left = Math.max(0, ends - s.lastNow);
        const pz = (v) => String(v).padStart(2, '0');
        return {
          rating: this.rateText(p), reviewsN: this.countText(p), stars: this.starFills(this.rateOf(p).avg),
          title: (ar ? p.ar : p.en).title, tone: p.tone, slot: 'tp-app-' + p.id,
          shot: this.ppic(p.id, 700), 
          noShot: !this.ppic(p.id), hasShot: !!this.ppic(p.id),
          cursor: this.ppic(p.id) ? 'zoom-in' : 'default',
          off: '−' + g.off + '%',
          now: this.money(Math.round(p.price * (100 - g.off) / 100)), was: this.money(p.price),
          seats: (ar ? 'باقي ' + g.seats + ' مقاعد' : g.seats + ' seats left'),
          units: [
            { v: pz(Math.floor(left / 86400000)), k: T('dtD', 'days') },
            { v: pz(Math.floor(left / 3600000) % 24), k: T('dtH', 'hrs') },
            { v: pz(Math.floor(left / 60000) % 60), k: T('dtM', 'min') },
            { v: pz(Math.floor(left / 1000) % 60), k: T('dtS', 'sec') }
          ],
          book: () => this.setState({ view: 'pay', pickOther: false, payFor: '', payFrom: p.id, payMembers: s.members, payStage: 'form', payErr: {}, payBack: 'deals' })
        };
      }),
      thread: thread,
      typing: !!s.msgTyping && !agNow,
      msgDraft: s.msgDraft,
      onMsgDraft: (e) => { this.vkTyped(); this.setState({ msgDraft: e.target.value }); },
      // the conversations: TourPass first, then each agent (with their unread)
      hasMsgTabs: (s.agents || []).length > 0,
      msgTabs: [{ id: 'team', label: T('cvTeamShort', 'TourPass team'), sub: T('cvTeamTabSub', 'Your planner'), n: agNow ? (s.msgTeamUn || 0) : 0, initial: 'T' }]
        .concat((s.agents || []).map((a) => ({ id: a.id, label: a.name, sub: a.company || T('cvYourAgent', 'Your travel agent'), n: a.id === s.msgWith ? 0 : (a.unread || 0), initial: a.name.charAt(0) })))
        .map((x) => { const on = (s.msgWith || 'team') === x.id; return { id: x.id, label: x.label, sub: x.sub, initial: x.initial, on: on, cur: on ? 'true' : 'false', hasN: x.n > 0, n: String(x.n),
          bd: on ? 'var(--brand)' : 'var(--line)', bg: on ? 'var(--brand-soft)' : 'var(--card)', pick: () => this.openMessages(x.id) }; }),
      chatName: agNow ? agNow.name : T('plannerName', 'Hesham · your planner'), chatInitial: agNow ? agNow.name.charAt(0) : 'H',
      chatSub: agNow ? (agNow.company ? agNow.company + ' · ' : '') + T('cvYourAgent', 'Your travel agent') : T('onlineNow', 'Online now'),
      chatIsTeam: !agNow, chatIsAgent: !!agNow, chatTeamIn: !!(agNow && agNow.team), chatTeamInText: T('cvAppTeamIn', 'The TourPass team is also in this conversation.'),
      chatEmpty: !!agNow && !agNow.msgs.length, chatEmptyText: agNow ? T('cvAppEmpty', 'Ask {name} anything about your trip — they see your message straight away.').replace('{name}', agNow.first) : '',
      quickAsks: (agNow ? [
        [T('qaAg1', 'Can you send me the booking link?'), 'link'],
        [T('qaAg2', 'Is there a discount with your code?'), 'code'],
        [T('qaAg3', 'Can you call me on WhatsApp?'), 'call']
      ] : [
        [T('qaDocs', 'Where are my documents?'), 'docs'],
        [T('qaDate', 'Can I move my dates?'), 'date'],
        [T('qaGuide', 'Who is my guide?'), 'guide']
      ]).map((q) => ({ label: q[0], send: () => { if (!s.vkBusy) this.vkSend(q[0], vkTo, vkPost); } })),
      sendMsg: (e) => {
        e.preventDefault();
        if (s.vkBusy || s.msgAttBusy) return;
        if (s.msgDraft.trim()) this.vkSend(s.msgDraft.trim(), vkTo, vkPost);
        else if (s.msgAtt) vkPost('', null);
      },
      pickMsgFile: (e) => this.msgPickFile(e), msgAttBusy: !!s.msgAttBusy, msgAttErr: s.msgAttErr || '', hasMsgAttErr: !!s.msgAttErr,
      hasMsgAtt: !!s.msgAtt, msgAttName: s.msgAtt ? s.msgAtt.name : '', msgAttSize: s.msgAtt && s.msgAtt.size ? Math.max(1, Math.round(s.msgAtt.size / 1024)) + ' KB' : '',
      msgAttIsImg: !!s.msgAtt && s.msgAtt.kind === 'img', msgAttThumb: s.msgAtt && s.msgAtt.kind === 'img' && window.TPData ? this.css(window.TPData.attUrl(s.msgAtt)) : 'none',
      dropMsgAtt: () => this.setState({ msgAtt: null, msgAttErr: '' }),
      mv: s.msgImg ? { open: true, url: s.msgImg.url, name: s.msgImg.name, close: () => this.setState({ msgImg: null }), saveLabel: T('cvDownload', 'Download'), closeLabel: T('closeWord', 'Close'),
        save: (e) => { if (e && e.stopPropagation) e.stopPropagation(); const v = s.msgImg; fetch(v.url).then((r) => r.blob()).then((b) => window.TPData.saveFile(v.name || 'photo.jpg', b)).catch(() => {}); } } : { open: false },
      vk: this.vkToolVals({
        to: vkTo, ph: T('msgPlaceholder', 'Write a message'), sendWord: T('sendWord', 'Send'), post: vkPost,
        toOpts: VKM ? [{ value: 'off', label: T('vkToOff', 'As I write it') }].concat(VKM.LANGS.map((l) => ({ value: l.id, label: VKM.langName(l.id, s.lang), sub: s.lang === 'ar' || s.lang === 'en' ? l.own : '' }))) : [],
        sumTo: !VKM ? '' : (s.vkAi !== 'ready' ? T('vkSumTrOff', 'Translation off') : (vkTo ? T('vkSumTo', 'Sends in {lang}').replace('{lang}', VKM.langName(vkTo, s.lang)) : T('vkSumAsIs', 'Sends as written'))),
        autoLabel: VKM ? T('vkAutoIn', 'Translate replies into {lang}').replace('{lang}', VKM.langName(s.lang, s.lang)) : '',
        prevTitle: VKM ? (agNow ? T('cvAppPrev', 'What {name} will read · {lang}').replace('{name}', agNow.first) : T('vkPrevTitle', 'What TourPass will read · {lang}')).replace('{lang}', VKM.langName(vkTo, s.lang)) : ''
      }),
      walletWorth: T('worthAbout', 'Worth about') + ' ' + this.money(VOUCHERS.filter((v) => s.owned.indexOf(v.code) > -1 && v.kind === 'flat').reduce((a, v) => a + v.value, 0) + 260) + ' ' + T('inTotal', 'in total'),
      settings: [
        { k: 'wallet', label: T('setWallet', 'Vouchers land in my wallet automatically'), note: T('setWalletNote', '') },
        { k: 'code', label: T('setCode', 'Show a coupon code field at booking'), note: T('setCodeNote', '') },
        { k: 'gift', label: T('setGift', 'Let me gift vouchers to a friend'), note: T('setGiftNote', '') },
        { k: 'notify', label: T('setNotify', 'Notify me about new deals and vouchers'), note: T('setNotifyNote', '') }
      ].map((it) => {
        const on = !!s.set[it.k];
        return {
          label: it.label, note: it.note, on: on,
          trackBg: on ? 'var(--brand)' : 'var(--card)', knobBg: 'var(--text)', just: on ? 'flex-end' : 'flex-start',
          toggle: () => this.setState({ set: Object.assign({}, s.set, { [it.k]: !on }) })
        };
      })
    };

    if (!d) return base;
    this.tpReady();

    const off = (id) => this.offFor(id);
    const BANDS = d.BANDS || [{ id: 'all', min: 0, max: 99999, en: 'Any price', ar: 'أي سعر' }];
    const prices = d.PROGRAMS.map((p) => p.price);
    const pFloor = Math.floor(Math.min.apply(null, prices) / 50) * 50;
    const pCeil = Math.ceil(Math.max.apply(null, prices) / 50) * 50;
    const pStep = 25;
    const bandNow = BANDS.filter((b) => b.id === (s.band || 'all'))[0] || BANDS[0];
    const bandLo = bandNow.id === 'all' ? null : Math.max(pFloor, bandNow.min);
    const bandHi = bandNow.id === 'all' ? null : Math.min(pCeil, bandNow.max);
    const pLo = (s.pmin === null || s.pmin === undefined) ? (bandLo === null ? pFloor : bandLo) : s.pmin;
    const pHi = (s.pmax === null || s.pmax === undefined) ? (bandHi === null ? pCeil : bandHi) : s.pmax;
    const pctOf = (v) => (((v - pFloor) / (pCeil - pFloor)) * 100).toFixed(2) + '%';

    // Cities visited, tallied from the booking history rather than hard-coded,
    // so the donut follows the trips list.
    const PIE = ['var(--brand)', '#71dd37', '#ffab00', '#03c3ec', '#8592a3'];
    const tally = {};
    MY_TRIPS.filter((t) => !t.cancelled).forEach((t) => {
      const p = d.PROGRAMS.filter((x) => x.id === t.id)[0];
      if (!p) return;
      p.cities.forEach((c) => { tally[c] = (tally[c] || 0) + 1; });
    });
    const cityCounts = Object.keys(tally)
      .sort((x, y) => tally[y] - tally[x])
      .slice(0, 5)
      .map((c, ix) => ({ name: this.cityName(c), n: tally[c], color: PIE[ix % PIE.length] }));
    const pieTotal = cityCounts.reduce((acc, c) => acc + c.n, 0) || 1;
    let sweep = 0;
    const donutStops = cityCounts.map((c) => {
      const from = (sweep / pieTotal) * 360;
      sweep += c.n;
      const to = (sweep / pieTotal) * 360;
      return c.color + ' ' + from.toFixed(1) + 'deg ' + to.toFixed(1) + 'deg';
    }).join(', ') || 'var(--line) 0deg 360deg';

    // Each dashboard card opens the same panel shell with its own rows.
    const nextTrip = MY_TRIPS.filter((t) => !t.done && !t.cancelled)[0] || MY_TRIPS[0] || this.noTrip(d);
    const nextProg = d.PROGRAMS.filter((x) => x.id === nextTrip.id)[0] || d.PROGRAMS[0];
    const pz2 = (v) => String(v).padStart(2, '0');
    const panelRows = (function (self) {
      if (s.panel === 'next') {
        const legs = (s.geo && s.geo.ROUTES[nextTrip.id]) || nextProg.cities;
        return legs.map((c, ix) => ({
          title: self.cityName(c),
          note: T('stop', 'Stop') + ' ' + (ix + 1) + ' · ' + (ar ? nextProg.ar : nextProg.en).dur,
          value: '', valueFg: 'var(--muted)',
          hasShot: true, shot: self.pic(c, 200), hasClock: false, clock: ''
        }));
      }
      if (s.panel === 'vouchers') {
        return VOUCHERS.filter((v) => s.owned.indexOf(v.code) > -1).map((v) => ({
          title: ar ? v.titleAr : v.title,
          note: (ar ? v.termsAr : v.terms),
          value: self.voucherValue(v), valueFg: 'var(--brand)',
          hasShot: false, shot: '', hasClock: false, clock: ''
        }));
      }
      if (s.panel === 'deals') {
        return (d.DEALS || []).map((g) => {
          const p = d.PROGRAMS.filter((x) => x.id === g.id)[0] || d.PROGRAMS[0];
          const left = Math.max(0, self._dealEnds(g) - s.lastNow);
          return {
            title: (ar ? p.ar : p.en).title,
            note: T('endsIn', 'Ends in') + ' · ' + g.seats + ' ' + T('seatsWord', 'seats left'),
            value: self.money(Math.round(p.price * (100 - g.off) / 100)), valueFg: 'var(--brand)',
            hasShot: true, shot: self.ppic(p.id, 200), hasClock: true,
            clock: pz2(Math.floor(left / 3600000)) + ':' + pz2(Math.floor(left / 60000) % 60) + ':' + pz2(Math.floor(left / 1000) % 60)
          };
        });
      }
      if (s.panel === 'history') {
        return MY_TRIPS.map((t) => {
          const p = d.PROGRAMS.filter((x) => x.id === t.id)[0] || d.PROGRAMS[0];
          return {
            title: (ar ? p.ar : p.en).title,
            note: (ar ? t.when[1] : t.when[0]) + ' · ' + (ar ? t.members[1] : t.members[0]),
            value: self.money(self.netPrice(p) * (t.pax || 2)), valueFg: 'var(--text)',
            hasShot: true, shot: self.ppic(p.id, 200), hasClock: false, clock: ''
          };
        });
      }
      return [];
    })(this);

    const inCity = (p) => s.city === 'all' || p.cities.indexOf(s.city) > -1;
    const inCat = (p) => s.ptype === 'all' || p.type === s.ptype;
    const inPrice = (p) => p.price >= pLo - 0.5 && p.price <= pHi + 0.5;
    const inRate = (p) => !s.minRate || this.rateOf(p).avg >= s.minRate - 0.001;
    const list = d.PROGRAMS.filter((p) => inCity(p) && inCat(p) && inPrice(p) && inRate(p));
    const catOf = (p) => (d.TYPES.filter((t) => t.id === p.type)[0] || {});
    const selected = d.PROGRAMS.filter((p) => p.id === s.sel)[0] || d.PROGRAMS[0];
    const src = ar ? selected.ar : selected.en;
    const net = this.netPrice(selected);
    const sub = net * s.members;
    const disc = this.discountOn(sub);

    const cityChips = [{ id: 'all', en: T('allEgypt', 'All of Egypt'), ar: T('allEgypt', 'All of Egypt') }].concat(d.CITIES).map((c) => {
      const st = this.chip(s.city === c.id);
      return { label: ar ? c.ar : c.en, bg: st.bg, fg: st.fg, bd: st.bd, pick: () => this.setState({ city: c.id }) };
    });
    const catCards = [{ id: 'all', en: T('everything', 'Everything'), ar: T('everything', 'Everything'), noteEn: T('everythingNote', 'Every kind we run'), noteAr: T('everythingNote', 'Every kind we run') }]
      .concat(d.TYPES).map((c) => {
        const on = s.ptype === c.id;
        const n = d.PROGRAMS.filter((p) => (c.id === 'all' || p.type === c.id) && inCity(p) && inPrice(p) && inRate(p)).length;
        return {
          label: ar ? c.ar : c.en,
          note: ar ? (c.noteAr || '') : (c.noteEn || ''),
          count: String(n),
          bg: on ? 'var(--brand-soft)' : 'var(--card)',
          bd: on ? 'var(--brand)' : 'var(--line)',
          fg: on ? 'var(--brand)' : 'var(--text)',
          noteFg: on ? 'var(--brand)' : 'var(--muted)',
          pillBg: on ? 'var(--brand)' : 'var(--bg)',
          pillFg: on ? '#fff' : 'var(--muted)',
          pick: () => this.setState({ ptype: c.id })
        };
      });
    const bandChips = BANDS.map((b) => {
      const st = this.chip((s.band || 'all') === b.id);
      return { label: ar ? b.ar : b.en, bg: st.bg, fg: st.fg, bd: st.bd, pick: () => this.setState({ band: b.id }) };
    });

    // Custom builder maths
    const hotel = HOTELS.filter((h) => h.id === s.bHotel)[0] || HOTELS[1];
    const trans = TRANSPORT.filter((t) => t.id === s.bTransport)[0] || TRANSPORT[0];
    const meal = MEALS.filter((m) => m.id === s.bMeals)[0] || MEALS[0];
    const addonSum = ADDONS.filter((a) => s.bAddons.indexOf(a.id) > -1).reduce((a, x) => a + x.price, 0);
    const perPerson = Math.round(s.bDays * (88 * hotel.mult + meal.price) + trans.price + addonSum);
    const cusTotal = perPerson * s.bMembers;
    const cusDisc = this.discountOn(cusTotal);
    const nightsEach = Math.max(1, Math.floor(s.bDays / Math.max(1, s.bCities.length)));

    const allPlaces = s.places || [];
    const placeCount = s.bCities.reduce((a, c) => a + (s.bPlaces[c] || []).length, 0);

    const chipsGroup = (label, opts, isOn, pick) => ({
      label: label, isChips: true, isStepper: false, isDate: false,
      opts: opts.map((o) => {
        const st = this.chip(isOn(o));
        return { label: (ar && o.ar) ? o.ar : (o.label || o.id), bg: st.bg, fg: st.fg, bd: st.bd, pick: () => pick(o) };
      })
    });

    const steps = [
      {
        n: '1', id: 'route', title: T('s1', 'Route and length'),
        summary: (s.bCities.length ? s.bCities.map((c) => this.cityName(c)).join(' → ') : T('pickCities', 'Pick your cities')) + ' · ' + s.bDays + ' ' + T('days', 'days') + ' · ' + placeCount + ' ' + T('placesN', 'places'),
        groups: [
          chipsGroup(T('gCities', 'Cities'), d.CITIES.map((c) => ({ id: c.id, label: c.en, ar: c.ar })),
            (o) => s.bCities.indexOf(o.id) > -1,
            (o) => {
              const on = s.bCities.indexOf(o.id) > -1;
              if (!on) { this.setState({ bCities: s.bCities.concat([o.id]), bookErr: '' }); return; }
              // Dropping a city that holds chosen places asks first; an empty one just goes.
              if ((s.bPlaces[o.id] || []).length) { this.setState({ confirmCity: o.id }); return; }
              this.setState({ bCities: s.bCities.filter((x) => x !== o.id), bookErr: '' });
            }),
          ...s.bCities.map((cid) => {
            const inCity = allPlaces.filter((p) => p.city === cid);
            const chosen = s.bPlaces[cid] || [];
            const g = chipsGroup(
              T('gPlacesIn', 'Places in') + ' ' + this.cityName(cid),
              inCity.map((p) => ({ id: p.id, label: (ar ? p.ar : p.en).name + ' · ' + p.hours, ar: (ar ? p.ar : p.en).name + ' · ' + p.hours })),
              (o) => chosen.indexOf(o.id) > -1,
              (o) => {
                const next = chosen.indexOf(o.id) > -1 ? chosen.filter((x) => x !== o.id) : chosen.concat([o.id]);
                this.setState({ bPlaces: Object.assign({}, s.bPlaces, { [cid]: next }), bookErr: '' });
              });
            g.warn = chosen.length === 0 && inCity.length > 0;
            g.warnText = T('errNoPlace', 'Choose at least one place here.');
            if (!inCity.length) { g.warn = true; g.warnText = T('noPlacesCity', 'No places listed for this city yet.'); }
            return g;
          }),
          { label: T('gDays', 'Days'), isChips: false, isStepper: true, isDate: false, value: s.bDays,
            up: () => this.setState({ bDays: Math.min(21, s.bDays + 1) }),
            down: () => this.setState({ bDays: Math.max(2, s.bDays - 1) }) }
        ]
      },
      {
        n: '2', id: 'when', title: T('s2', 'Dates and people'),
        summary: s.bStart + ' · ' + s.bMembers + ' ' + T('travellingN', 'travelling'),
        groups: [
          { label: T('gStart', 'Start date'), isChips: false, isStepper: false, isDate: true, value: s.bStart,
            onChange: (e) => this.setState({ bStart: e.target.value }) },
          { label: T('gMembers', 'Members'), isChips: false, isStepper: true, isDate: false, value: s.bMembers,
            up: () => this.setState({ bMembers: Math.min(MAX_MEMBERS, s.bMembers + 1) }),
            down: () => this.setState({ bMembers: Math.max(1, s.bMembers - 1) }) }
        ]
      },
      {
        n: '3', id: 'comfort', title: T('s3', 'Comfort'),
        summary: (ar ? hotel.ar : hotel.label) + ' · ' + (ar ? trans.ar : trans.label) + ' · ' + (ar ? meal.ar : meal.label),
        groups: [
          chipsGroup(T('gHotel', 'Hotel level'), HOTELS, (o) => s.bHotel === o.id, (o) => this.setState({ bHotel: o.id })),
          chipsGroup(T('gTransport', 'Transport'), TRANSPORT, (o) => s.bTransport === o.id, (o) => this.setState({ bTransport: o.id })),
          chipsGroup(T('gMeals', 'Meals'), MEALS, (o) => s.bMeals === o.id, (o) => this.setState({ bMeals: o.id })),
          chipsGroup(T('gLang', 'Guide language'), GUIDE_LANGS, (o) => s.bLang === o.id, (o) => this.setState({ bLang: o.id }))
        ]
      },
      {
        n: '4', id: 'addons', title: T('s4', 'Add-ons'),
        summary: s.bAddons.length ? s.bAddons.length + ' ' + T('chosen', 'chosen') : T('nothingAdded', 'Nothing added yet'),
        groups: [
          chipsGroup(T('gExtras', 'Extras'), ADDONS.map((x) => ({ id: x.id, label: x.label + ' · ' + this.money(x.price), ar: x.ar + ' · ' + this.money(x.price) })),
            (o) => s.bAddons.indexOf(o.id) > -1,
            (o) => this.setState({ bAddons: s.bAddons.indexOf(o.id) > -1 ? s.bAddons.filter((x) => x !== o.id) : s.bAddons.concat([o.id]) }))
        ]
      }
    ].map((st) => {
      const open = (s.openStep || 'route') === st.id;
      return {
        n: st.n, title: st.title, summary: st.summary, groups: st.groups, open: open,
        action: open ? T('close', 'Close') : T('change', 'Change'),
        bd: open ? 'var(--brand)' : 'var(--line)',
        headBg: open ? 'var(--bg-soft)' : 'var(--card)',
        numBg: open ? 'var(--brand)' : 'var(--bg)',
        numFg: open ? '#fff' : 'var(--text)',
        toggle: () => this.setState({ openStep: open ? '' : st.id })
      };
    });

    // ---- live trip tracking ----
    // Default to the trip actually under way; finished ones collapse below.
    let firstLive = 0;
    for (let i = 0; i < MY_TRIPS.length; i++) { if (!MY_TRIPS[i].done) { firstLive = i; break; } }
    const tripIx = s.selTrip === null ? firstLive : s.selTrip;
    const tripOpen = tripIx >= 0 && tripIx < MY_TRIPS.length;
    const trip = MY_TRIPS[tripOpen ? tripIx : firstLive] || MY_TRIPS[0] || this.noTrip(d);
    const tripProg = d.PROGRAMS.filter((x) => x.id === trip.id)[0] || d.PROGRAMS[0];
    const tripSrc = ar ? tripProg.ar : tripProg.en;
    const geo = s.geo;
    // The stops: the day-by-day plan, each with its place, time, length and things to do
    // (TD.dayInfo: the editor's details, else the built-in notes, else the route and cities).
    // The first programmes keep their hand-drawn legs unless the Admin set the places.
    const builtNotes = (s.stops && s.stops[trip.id]) ? (ar ? s.stops[trip.id].ar : s.stops[trip.id].en) : [];
    const info = s.dayInfo ? s.dayInfo(tripProg, ar ? 'ar' : 'en', builtNotes) : builtNotes;
    const drawn = geo && geo.ROUTES[trip.id] && !info.some((x) => x && x.placeSet) ? geo.ROUTES[trip.id] : null;
    const legs = drawn || (tripSrc.plan.length ? tripSrc.plan.map((x, i) => ({ place: (info[i] && info[i].place) || tripProg.cities[0], acts: { en: [], ar: [] } }))
      : tripProg.cities.map((c) => ({ place: c, acts: { en: [], ar: [] } })));
    const place = (id) => (geo && geo.PLACES[id]) || { lon: 31, lat: 27, en: this.cityNameIn(id, 'en'), ar: this.cityNameIn(id, 'ar') };
    const cityIds = ((d.CITIES) || []).map((c) => c.id);

    const routeStops = legs.map((lg, i) => {
      const pl = place(lg.place);
      const pln = tripSrc.plan[i] || { d: '', t: '', b: '' };
      const nt = info[i] || { time: '', dur: '', note: '', acts: [] };
      const own = (nt.acts || []).length ? nt.acts : ((ar ? lg.acts.ar : lg.acts.en) || []);
      return {
        lon: pl.lon, lat: pl.lat, via: lg.via || [],
        place: ar ? pl.ar : pl.en,
        // the photo comes from the stop's own city when it is one of the cities
        photo: !drawn && cityIds.indexOf(lg.place) > -1 ? lg.place : (tripProg.cities[i] || tripProg.cities[0]),
        day: pln.d, title: pln.t, body: pln.b,
        time: nt.time === '—' ? '' : (nt.time || ''), dur: nt.dur || '', note: nt.note && String(nt.note).trim() !== String(pln.b || '').trim() ? nt.note : '',
        guide: ar ? 'مرشد آثار' : 'Egyptologist',
        acts: own
      };
    });

    const lastDone = trip.done ? routeStops.length - 1 : (trip.current === null ? -1 : trip.current);
    const activeStop = s.selStop === null ? Math.max(0, lastDone) : Math.min(s.selStop, routeStops.length - 1);
    const selStopData = routeStops[activeStop] || { day: '', title: '', place: '', time: '', dur: '', note: '', body: '', acts: [], photo: tripProg.cities[0] };
    // what the traveller changed on the route when booking: this day's changes and the whole trip's
    const czPre = { swap: T('rtUpg', 'Upgrade: '), night: T('rtXn', 'Extra nights: '), remove: T('rtRm', 'Removed: ') };
    const myCz = trip.custom ? trip.custom.lines.filter((l) => l.w === activeStop || l.w === -1).map((l) => ({
      name: (l.op === 'swap' && l.total < 0 ? T('rtTo', 'Changed to: ') : (czPre[l.op] || '')) + (ar ? (l.ar || l.en) : l.en) + (l.op === 'night' ? ' ×' + (l.nights || 1) : ''),
      sub: l.w < 0 ? T('rtTrip', 'The whole trip') : '', hasSub: l.w < 0, amount: (l.total < 0 ? '−' : '+') + this.payMoney(Math.abs(l.total)), fg: l.total < 0 ? 'var(--ok-ink)' : 'var(--text)' })) : [];

    const tripRow = (items) => items.map((x) => {
      const p = d.PROGRAMS.filter((y) => y.id === x.t.id)[0] || d.PROGRAMS[0];
      const legN = ((s.geo && s.geo.ROUTES[x.t.id]) || p.cities).length;
      const seen = x.t.done ? legN : (x.t.current === null ? 0 : x.t.current + 1);
      return {
        title: (ar ? p.ar : p.en).title, tone: p.tone, slot: 'tp-trip-' + p.id, shot: this.ppic(p.id, 300), ref: x.t.ref,
        noShot: !this.ppic(p.id), hasShot: !!this.ppic(p.id),
        cursor: this.ppic(p.id) ? 'zoom-in' : 'default',
        meta: (ar ? x.t.when[1] : x.t.when[0]) + ' · ' + seen + ' / ' + legN + ' ' + T('stopsN', 'stops'),
        tag: x.t.cancelled ? T('refundedTag', 'Cancelled') : (x.t.done ? T('completed', 'Completed') : (x.t.held ? T('awaitingWord', 'Awaiting payment') : T('upcoming', 'Upcoming'))),
        tagBg: x.t.cancelled ? 'var(--danger-soft)' : (x.t.done ? 'var(--bg)' : (x.t.held ? 'var(--live-soft)' : 'var(--brand-soft)')),
        tagFg: x.t.cancelled ? 'var(--danger)' : (x.t.done ? 'var(--muted)' : (x.t.held ? 'var(--live-ink)' : 'var(--brand)')),
        pick: () => this.setState({ selTrip: x.i, selStop: null })
      };
    });

    const hrsAgo = trip.bookedHrsAgo === undefined ? 999 : trip.bookedHrsAgo;
    const cancelled = !!trip.cancelled;
    // nothing paid yet: the trip can be changed or dropped at any time
    const editable = !cancelled && (hrsAgo < 24 || !!trip.held);
    const leftMins = Math.max(0, Math.round((24 - hrsAgo) * 60));
    const hoursLeft = Math.floor(leftMins / 60), minsLeft = leftMins % 60;
    const refundAmt = Math.min(this.netPrice(tripProg) * (trip.pax || 2), typeof trip.paidUsd === 'number' ? trip.paidUsd : Infinity);

    const pctNum = trip.done ? 100 : (lastDone < 0 ? 0 : Math.round(((lastDone + 0.5) / Math.max(1, routeStops.length)) * 100));
    const tripHead = {
      title: tripSrc.title, tone: tripProg.tone, slot: 'tp-trip-' + tripProg.id, shot: this.ppic(tripProg.id, 500), 
      cursor: this.ppic(tripProg.id) ? 'zoom-in' : 'default',
      noShot: !this.ppic(tripProg.id), hasShot: !!this.ppic(tripProg.id),
      when: ar ? trip.when[1] : trip.when[0], members: ar ? trip.members[1] : trip.members[0],
      ref: trip.ref,
      tag: trip.done ? T('completed', 'Completed') : (trip.held && !cancelled ? T('awaitingWord', 'Awaiting payment') : T('upcoming', 'Upcoming')),
      tagBg: trip.done ? 'var(--bg)' : (trip.held && !cancelled ? 'var(--live-soft)' : 'var(--brand-soft)'),
      tagFg: trip.held && !cancelled ? 'var(--live-ink)' : 'var(--text)',
      // waiting for payment: picked before signing in, or a code never paid
      held: !!trip.held && !cancelled, payNow: () => this.payHeld(trip), payLabel: T('heldPay', 'Complete payment'),
      heldNote: trip.picked ? T('heldTripNote', 'Held for you since you picked it. Pay the deposit to confirm your places.') : T('heldTripNoteCode', 'Waiting for your payment. Pay now to confirm your places.'),
      pct: pctNum + '%', pctLabel: pctNum + '%',
      steps: [T('stBooked', 'Booked'), T('stDocs', 'Documents ready'), T('stGuide', 'Guide assigned'), T('stTravelling', 'Travelling')].map((label, i) => ({
        label: label, fg: i < trip.step ? 'var(--text)' : 'var(--muted2)'
      })),
      // Edits and cancellations are free for 24 hours after the booking is placed.
      winLabel: cancelled ? T('refundedTag', 'Cancelled')
        : (trip.held ? T('heldWindow', 'Change or cancel any time before you pay')
        : (editable ? T('changeWindow', 'Free changes for') + ' ' + hoursLeft + 'h ' + minsLeft + 'm' : T('windowClosed', 'Free-change window closed'))),
      winBg: cancelled ? 'var(--danger-soft)' : (editable ? 'var(--brand-soft)' : 'var(--bg)'),
      winFg: cancelled ? 'var(--danger)' : (editable ? 'var(--brand)' : 'var(--muted2)'),
      locked: !editable && !cancelled,
      actBd: editable ? 'var(--line)' : 'var(--line)',
      actBg: editable ? 'var(--bg-soft)' : 'transparent',
      actFg: editable ? 'var(--text)' : 'var(--muted2)',
      cancelFg: editable ? 'var(--danger)' : 'var(--muted2)',
      actCursor: editable ? 'pointer' : 'not-allowed',
      edit: () => { if (editable) this.setState({ editTrip: tripIx, editDate: trip.iso, editMembers: trip.pax }); },
      cancel: () => { if (editable) this.setState({ cancelTrip: tripIx }); },
      canReview: !!trip.done && !trip.cancelled,
      reviewLabel: (s.myReviews || {})[trip.id] ? T('seeReview', 'See your review') : T('rateTrip', 'Rate & review'),
      review: () => this.goTo({ view: 'program', sel: trip.id, reviews: true })
    };

    // The route is drawn as a designed diagram, not a projection: stops are
    // spaced evenly along a gentle wave, so every marker and label has room
    // whatever the geography. Coordinates come from the layout, never lon/lat.
    const nStops = routeStops.length;
    const vertical = w < 780;
    const VW = vertical ? 520 : 800, VH = vertical ? 820 : 500;
    const alongLen = vertical ? VH : VW;
    const crossLen = vertical ? VW : VH;
    const padA = Math.max(78, Math.min(120, alongLen * 0.12));
    const amp = Math.min(crossLen * 0.24, vertical ? 96 : 112);
    const pts = routeStops.map((r, i) => {
      const t = nStops < 2 ? 0.5 : i / (nStops - 1);
      const along = padA + t * (alongLen - padA * 2);
      const cross = crossLen / 2 + Math.sin(t * Math.PI * 1.55 + 0.4) * amp;
      return vertical ? [cross, along] : [along, cross];
    });

    const spline = (p) => {
      const rr = (q) => Math.round(q[0] * 10) / 10 + ',' + Math.round(q[1] * 10) / 10;
      if (!p.length) return 'M-60,-60';
      if (p.length === 1) return 'M' + rr(p[0]);
      let dd = 'M' + rr(p[0]);
      for (let i = 0; i < p.length - 1; i++) {
        const p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p[i + 1];
        dd += ' C' + rr([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]) +
              ' ' + rr([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]) +
              ' ' + rr(p2);
      }
      return dd;
    };

    const donePts = pts.slice(0, Math.max(0, lastDone + 1));
    const nextIx = lastDone + 1;
    const hasNext = !trip.done && lastDone >= 0 && nextIx < nStops;

    const mapVals = {
      vb: '0 0 ' + VW + ' ' + VH,
      aspect: VW + '/' + VH,
      full: spline(pts),
      done: donePts.length > 1 ? spline(donePts) : (donePts.length === 1 ? spline([donePts[0], donePts[0]]) : 'M-60,-60'),
      doneLen: Math.max(1, Math.round(this.polyLen(donePts) * 1.14)),
      nextLeg: hasNext ? spline([pts[lastDone], pts[nextIx]]) : 'M-60,-60',
      dotOp: hasNext ? 1 : 0,
      liveLabel: trip.done ? T('allDone', 'Every stop completed') : T('liveNow', 'Live'),
      liveDot: trip.done ? 'var(--brand)' : 'var(--live)',
      stops: routeStops.map((r, i) => {
        const q = pts[i];
        const state = trip.done || i < lastDone ? 'done' : (i === lastDone && !trip.done ? 'here' : 'next');
        const on = i === activeStop;
        const flip = i % 2 === 1;
        return {
          xp: (q[0] / VW * 100).toFixed(2) + '%', yp: (q[1] / VH * 100).toFixed(2) + '%',
          city: r.place + (r.dur ? ' · ' + r.dur : ''),
          label: state === 'done' ? '✓' : String(i + 1),
          size: state === 'here' ? '46px' : '38px',
          fs: state === 'done' ? '16px' : '14px',
          bg: state === 'done' ? 'var(--brand)' : (state === 'here' ? 'var(--live)' : 'var(--card)'),
          fg: state === 'next' ? 'var(--muted)' : '#fff',
          border: state === 'next' ? '2px dashed var(--map-route)' : '3px solid var(--card)',
          shadow: on ? '0 0 0 3px var(--brand)' : '0 4px 12px rgba(28,36,54,.26)',
          anim: state === 'here' ? 'ringPulse 2.1s ease-out infinite' : 'none',
          labelShow: 'block',
          labTop: vertical ? '50%' : (flip ? 'calc(100% + 9px)' : 'auto'),
          labBottom: vertical ? 'auto' : (flip ? 'auto' : 'calc(100% + 9px)'),
          labLeft: vertical ? (flip ? 'auto' : 'calc(100% + 9px)') : '50%',
          labRight: vertical ? (flip ? 'calc(100% + 9px)' : 'auto') : 'auto',
          labShift: vertical ? 'translateY(-50%)' : 'translateX(-50%)',
          labBg: on ? 'var(--brand)' : 'var(--ink)',
          labFg: '#fff',
          z: state === 'here' ? 6 : (on ? 5 : 4),
          pick: () => this.setState({ selStop: i })
        };
      })
    };


    const payProg = d.PROGRAMS.filter((p) => p.id === (s.payFrom || s.sel))[0] || d.PROGRAMS[0];
    const payForTrip = s.payFor ? MY_TRIPS.filter((t) => t.ref === s.payFor)[0] || null : null;
    // the departure and the party (TPData.progx): open dates with seats left, children's price,
    // the season and group price, and the programme's own deposit
    const APX = window.TPData && window.TPData.progx;
    const payDeps = APX && !payForTrip ? APX.departures(payProg, { n: 6 }) : [];
    const paySch = APX && !payForTrip ? APX.sched(payProg) : null, payReq = !!paySch && paySch.mode === 'request';
    const payDIx = Math.min(s.payDateIx || 0, Math.max(0, payDeps.length - 1)), payDep = payDeps[payDIx] || null;
    const payKids = Math.min(s.payKids || 0, Math.max(0, s.payMembers - 1));
    const payQ = APX && !payForTrip ? APX.quote(payProg, { date: payDep ? payDep.d : '', adults: s.payMembers - payKids, children: payKids, off: this.offFor(payProg.id) || 0 }) : null;
    const payUnit = payQ ? payQ.unit : this.netPrice(payProg);
    // Add-ons for this programme (TPData.addons): a vehicle, activities, event nights and services,
    // priced into the booking. A booking already waiting for payment keeps the add-ons it has.
    const ADX = window.TPData && window.TPData.addons;
    // With a route the trip is customised day by day (route-view.js); the programme's other
    // add-ons follow. A booking already waiting for payment keeps its own changes.
    const PRT = this.payRouteView(payProg, payForTrip ? null : payProg, ar, s.payMembers, T, d);
    const payFit = (ADX && payProg && !payForTrip ? ADX.forProgram(payProg.id) : []).filter((a) => !PRT.inRoute[a.id] && !(a.kind === 'choice' && PRT.inGroup[a.group]));
    const pdm = /(\d+)/.exec((payProg && payProg.en && payProg.en.dur) || '');
    const payDays = (!pdm || /hour/i.test(payProg.en.dur) ? 1 : (/night/i.test(payProg.en.dur) ? +pdm[1] + 1 : +pdm[1])) + (PRT.cq ? PRT.cq.nights : 0);
    const payGroups = {};
    payFit.filter((a) => a.kind === 'choice').forEach((a) => { (payGroups[a.group] = payGroups[a.group] || []).push(a); });
    const payChoice = (g) => { const own = (s.payAdChoice || {})[g]; return payGroups[g].some((a) => a.id === own) ? own : (payGroups[g].filter((a) => a.dflt)[0] || payGroups[g][0]).id; };
    const paySel = s.payAdSel || {};
    const payPicks = Object.keys(payGroups).map((g) => ({ id: payChoice(g) })).concat(Object.keys(paySel).filter((id) => payFit.some((a) => a.id === id && a.kind !== 'choice'))
      .map((id) => ({ id: id, qty: Math.min(s.payMembers, paySel[id].qty || s.payMembers), date: paySel[id].date || '' })));
    const payAd = ADX && payFit.length ? ADX.quote(payProg.id, s.payMembers, payDays, payPicks) : { lines: [], usd: 0 };
    const payGross = payQ ? payQ.total : payUnit * s.payMembers;
    // an add-on voucher finds its add-on whether it was added along the route or below it
    const payCatAll = (window.TPData && window.TPData.db() && window.TPData.db().addons) || [];
    const payVcPool = { lines: payAd.lines.concat(PRT.cq ? PRT.cq.lines.filter((l) => l.op === 'add').map((l) => ({ id: l.id, total: l.total, price: l.qty ? l.total / l.qty : l.total })) : []) };
    const payVoucher = this.discountOn(payGross, payVcPool, payCatAll);
    const promoNow = this.appPromo();
    const payCzA = PRT.cq ? PRT.cq.addUsd : 0, payCzC = PRT.cq ? PRT.cq.creditUsd : 0;
    const payAfterDisc = Math.max(0, payGross + payAd.usd + payCzA - payCzC - payVoucher);
    const pointsWorth = s.payUsePoints ? Math.min(Math.floor(s.points / 20), payAfterDisc) : 0;
    const payAfterPts = Math.max(0, payAfterDisc - pointsWorth);
    const payDeposit = Math.round(payAfterPts * (payQ ? payQ.depositPct : ((M && M.DEPOSIT_PCT) || this.props.depositPercent || 20)) / 100);
    const book = (paid, pending, extra) => {
      if (!window.TPData || !s.me) return;
      const via = (this._ak && this._ak.method) || s.payMethod || 'card';
      window.TPData.book(Object.assign({
        program: payProg.id, pax: s.payMembers, method: via, customer: s.me.id, cur: payCurId, start: payDep ? payDep.d : undefined,
        px: payQ ? { kids: payQ.kids, inf: 0, singles: 0, listUsd: payQ.listUsd, total: payQ.total } : undefined,
        unitUsd: payUnit, totalUsd: payAfterPts, paidUsd: pending ? 0 : paid, dueUsd: payTarget,
        status: pending ? 'pending' : 'confirmed', pay: pending ? 'awaiting' : (paid >= payAfterPts ? 'paid' : 'deposit'),
        addons: payAd.lines.map((l) => ({ id: l.id, qty: l.qty, date: l.date })), custom: PRT.cq && PRT.cq.n ? this.payCzOf(payProg.id) : null,
        voucher: s.applied || '', walletUsed: via === 'wallet' ? walletCut + payDue : walletCut, pointsUsed: pointsWorth ? pointsWorth * 20 : 0,
        earn: pending ? 0 : Math.round(payGross * earnRate), source: 'app', signIn: false, payFor: s.payFor || undefined,
        agentOff: this.appPromo() ? payVoucher : 0, useRef: !s.refOff
      }, extra || {})).then(() => { if (s.applied) this.setState({ applied: '' }); });
    };
    const pctRaw = s.payPct === undefined ? 50 : s.payPct;
    const payPart = Math.max(payDeposit, Math.min(payAfterPts, Math.round(payAfterPts * pctRaw / 100)));
    const payTarget = s.payAmount === 'deposit' ? payDeposit : (s.payAmount === 'part' ? payPart : payAfterPts);
    const walletCut = s.payUseWallet ? Math.min(s.walletCash, payTarget) : 0;
    const payDue = Math.max(0, payTarget - walletCut);
    const payLater = Math.max(0, payAfterPts - payTarget);

    // Resident (EGP) prices need an Egyptian national ID for every traveller.
    const payCurId = this.payCurOf();
    const egpPay = payCurId === 'egp';
    const paxIds = Array.from({ length: s.payMembers || 1 }, (x, i) => ((s.paxIds || [])[i] !== undefined ? s.paxIds[i] : (i === 0 ? (s.natId || '') : '')));
    const idCheck = paxIds.map((v, i) => {
      const r = M ? M.checkNationalId(v) : { ok: v.length === 14 };
      const dup = !!v && paxIds.indexOf(v) !== i;
      return { ok: !!r.ok && !dup, dup: dup };
    });
    const idsOk = idCheck.filter((c) => c.ok).length;
    const idsReady = idsOk === paxIds.length;
    const idRows = egpPay ? paxIds.map((v, i) => {
      const c = idCheck[i];
      const show = !!s.paxTouched || v.length === 14;
      const err = c.ok ? '' : (c.dup ? T('idDup', 'Each traveller needs their own ID.')
        : (show ? (v.length < 14 ? T('idErrLength', 'A national ID is 14 digits.') : T('idErrShape', 'That number does not look like a valid national ID.')) : ''));
      return {
        label: i === 0 ? T('paxYou', 'Traveller 1 · you') : T('paxN', 'Traveller') + ' ' + (i + 1),
        value: v, count: v.length + ' / 14', ok: c.ok, err: err,
        bd: err ? 'var(--danger)' : (c.ok ? 'var(--ok)' : 'var(--line)'),
        onChange: (e) => {
          const next = paxIds.slice();
          next[i] = e.target.value.replace(/[^\d]/g, '').slice(0, 14);
          this.setState({ paxIds: next, payErr: Object.assign({}, s.payErr, { ids: '' }) });
        }
      };
    }) : [];

    const ak = this.appCheckout({ ar: ar, T: T, book: book, payDue: payDue, payTarget: payTarget, payGross: payGross, earnRate: earnRate,
      payCurId: payCurId, egpPay: egpPay, idsReady: idsReady, progId: payProg ? payProg.id : '' });
    const line = (label, value, strong) => ({
      label: label, value: value,
      size: strong ? '19px' : '14px',
      weight: strong ? '800' : '600',
      fg: strong ? 'var(--text)' : 'var(--muted)'
    });

    // ---- bookings waiting for payment: the popup on arrival and the dashboard banner ----
    const heldList = MY_TRIPS.filter((t) => t.held && !t.cancelled);
    const heldT = s.heldPop ? MY_TRIPS.filter((t) => t.ref === s.heldPop && t.held && !t.cancelled)[0] || null : null;
    const heldOf = (t) => {
      const hp = (t && d.PROGRAMS.filter((x) => x.id === t.id)[0]) || d.PROGRAMS[0];
      const n = (t && t.pax) || 1, tot = this.netPrice(hp) * n;
      const dep = Math.round(tot * ((M && M.DEPOSIT_PCT) || this.props.depositPercent || 20) / 100);
      return {
        trip: (ar ? hp.ar : hp.en).title, tone: hp.tone, slot: 'tp-held-' + hp.id, shot: this.ppic(hp.id, 400),
        hasShot: !!this.ppic(hp.id), noShot: !this.ppic(hp.id), ref: t ? t.ref : '',
        when: t ? (ar ? t.when[1] : t.when[0]) : '', members: t ? (ar ? t.members[1] : t.members[0]) : '',
        total: this.money(tot), deposit: this.money(dep),
        totalLabel: T('heldTotal', 'Trip total'), depositLabel: T('heldDeposit', 'Deposit to confirm'),
        payLabel: T('heldPay', 'Complete payment'), laterLabel: T('heldLater', 'Later'), changeLabel: T('heldChange', 'Change date or travellers'),
        openLabel: T('heldSeeAll', 'See in My trips')
      };
    };
    const firstName = String((s.pf && s.pf.name) || '').trim().split(/\s+/)[0] || '';
    const heldNum = (n) => (ar && window.TPData ? window.TPData.arNum(n) : String(n));

    return Object.assign(base, s.view === 'invoices' ? this.appInvoices() : {}, {
      ad: this.adVals(),
      heldOpen: !!heldT,
      held: Object.assign(heldOf(heldT), {
        kicker: T('heldKicker', 'Waiting in your bookings'),
        title: (s.heldFresh ? T('heldTitleNew', 'Your account is ready, {name}.') : T('heldTitle', 'Welcome back, {name}.')).replace('{name}', firstName).replace(/,\s*\./, '.').replace(/،\s*\./, '.'),
        body: T('heldBody', 'You picked this trip before signing in, so we saved it in My trips. Pay the deposit now to confirm your places, or come back to it later.'),
        pay: () => this.payHeld(heldT),
        later: () => { this.setState({ heldPop: '' }); this.flash(T('heldSaved', 'Saved in My trips. Pay whenever you are ready.')); },
        change: () => {
          const ix = heldT ? MY_TRIPS.indexOf(heldT) : -1;
          if (ix < 0) { this.setState({ heldPop: '' }); return; }
          this.setState({ heldPop: '', view: 'trips', selTrip: ix, selStop: null, editTrip: ix, editDate: heldT.iso, editMembers: heldT.pax || 1 });
        }
      }),
      hasHeld: heldList.length > 0,
      heldBar: Object.assign(heldOf(heldList[0] || null), {
        line: heldList.length > 1 ? T('heldBarMany', '{n} trips are waiting for your payment').replace('{n}', heldNum(heldList.length)) : T('heldBarOne', 'A trip is waiting for your payment'),
        pay: () => this.payHeld(heldList[0]),
        open: () => this.goTo({ view: 'trips', ref: heldList[0] ? heldList[0].ref : '' }),
        more: heldList.length > 1
      }),
      hello: T('welcomeBack', 'Welcome back,') + ' ' + s.pf.name.split(' ')[0] + '.',
      stats: (function (self) {
        const live = MY_TRIPS.filter((t) => !t.done && !t.cancelled);
        const nx = live[0] || null;
        const nxIx = nx ? MY_TRIPS.indexOf(nx) : -1;
        const nxProg = nx ? (d.PROGRAMS.filter((x) => x.id === nx.id)[0] || d.PROGRAMS[0]) : null;
        const days = nx ? Math.max(0, Math.ceil((new Date(nx.iso + 'T00:00:00').getTime() - s.lastNow) / 86400000)) : 0;
        const steps = [T('stBooked', 'Booked'), T('stDocs', 'Documents ready'), T('stGuide', 'Guide assigned'), T('stTravelling', 'Travelling')];
        const spend = (s.me && s.me.spend) || [640, 1180, 860, 1758];
        const total = spend.reduce((x, y) => x + y, 0);
        const change = spend[2] ? Math.round((spend[3] - spend[2]) / spend[2] * 100) : 0;
        const hi = Math.max.apply(null, spend), lo = Math.min.apply(null, spend) === hi ? hi - 1 : Math.min.apply(null, spend);
        const yrs = (s.me && s.me.spendYears) || ['2023', '2024', '2025', '2026'];
        const yOf = (v) => Math.round((31 - (v - lo) / (hi - lo) * 26) * 10) / 10;
        const line = 'M' + spend.map((v, i) => (15 + i * 30) + ',' + yOf(v)).join(' L');
        const pts = spend.map((v, i) => ({ left: (12.5 + i * 25) + '%', top: (yOf(v) / 36 * 100).toFixed(1) + '%', tip: yrs[i] + ' · ' + self.money(v) }));
        const owned = VOUCHERS.filter((v) => s.owned.indexOf(v.code) > -1);
        const segs = [['pct', T('kindDiscount', 'Discount'), 'var(--brand)'], ['flat', T('kindCash', 'Cash off'), '#71dd37'], ['addon', T('kindAddon', 'Add-on'), '#ffab00']]
          .map((k) => ({ n: owned.filter((v) => v.kind === k[0]).length, label: k[1], color: k[2] }))
          .filter((k) => k.n > 0)
          .map((k) => ({ flex: String(k.n), color: k.color, label: k.label + ' · ' + k.n }));
        const cash = owned.filter((v) => v.kind === 'flat').reduce((acc, v) => acc + v.value, 0);
        const blank = { tip: '', pts: [], isBar: false, isSpark: false, isSeg: false, pct: '0%', barColor: 'var(--brand)', barFrom: '', barTo: '', line: '', area: '', ticks: [], segs: [], hasTrend: false, trend: '', trendBg: '', trendFg: '' };
        return [
          Object.assign({}, blank, {
            label: T('statNext', 'Next trip'), value: String(live.length), unit: T('upcomingWord', 'upcoming'),
            hasTrend: !!nx, trend: T('inWord', 'in') + ' ' + days + ' ' + T('daysWord', 'days'), trendBg: 'var(--brand-soft)', trendFg: 'var(--brand)',
            note: nx ? nx.ref + ' · ' + (ar ? nxProg.ar : nxProg.en).title + ' · ' + (ar ? nx.when[1] : nx.when[0]) : T('noUpcoming', 'Nothing booked yet'),
            ico: ICO.plane, icoBg: 'var(--brand-soft)', icoFg: 'var(--brand)',
            isBar: !!nx, pct: nx ? Math.round(nx.step / 4 * 100) + '%' : '0%',
            tip: nx ? Math.round(nx.step / 4 * 100) + '% · ' + nx.step + ' / 4' : '',
            barFrom: nx ? nx.step + ' / 4 ' + T('stepsReady', 'steps ready') : '',
            barTo: nx ? T('nextWord', 'Next') + ': ' + steps[Math.min(nx.step, 3)] : '',
            go: () => self.adOpen({ set: 'trips', title: T('statNext', 'Next trip'), ico: ICO.plane, icoBg: 'var(--brand-soft)', icoFg: 'var(--brand)', preset: { status: 'upcoming' },
              hl: { k: 'count', id: 'count', sub: T('upcomingWord', 'upcoming') + (nx ? ' · ' + T('inWord', 'in') + ' ' + days + ' ' + T('daysWord', 'days') : '') } })
          }),
          Object.assign({}, blank, {
            label: T('statSpent', 'Total spent'), value: self.money(total), unit: '',
            hasTrend: true, trend: (change >= 0 ? '+' : '') + change + '% ' + T('vsLastYear', 'vs 2025'), trendBg: 'rgba(113,221,55,.16)', trendFg: '#3f8f1a',
            note: '3 ' + T('tripsWord', 'trips') + ' · 24 ' + T('nightsAway', 'nights away'),
            ico: ICO.chart, icoBg: 'rgba(113,221,55,.16)', icoFg: '#3f8f1a',
            isSpark: true, line: line, area: line + ' L105,36 L15,36 Z', ticks: yrs, pts: pts,
            go: () => self.adOpen({ set: 'pays', title: T('statSpent', 'Total spent'), ico: ICO.chart, icoBg: 'rgba(113,221,55,.16)', icoFg: '#3f8f1a', preset: { kind: 'spent', status: 'succeeded' },
              hl: { k: 'sum', id: 'sum', sub: self.adL(yrs[0] + '–' + yrs[yrs.length - 1]) } })
          }),
          Object.assign({}, blank, {
            label: T('statVouchers', 'Vouchers ready'), value: String(owned.length), unit: T('readyWord', 'ready'),
            hasTrend: activeIds.length > 0, trend: activeIds.length + ' ' + T('runningWord', 'running'), trendBg: 'rgba(255,171,0,.16)', trendFg: '#b47800',
            note: T('worthAbout', 'Worth about') + ' ' + self.money(cash) + ' · ' + T('statVouchersNote', 'Tap one at checkout to apply it'),
            ico: ICO.ticket, icoBg: 'rgba(255,171,0,.16)', icoFg: '#b47800',
            isSeg: segs.length > 0, segs: segs,
            go: () => self.adOpen({ set: 'vouchers', title: T('statVouchers', 'Vouchers ready'), ico: ICO.ticket, icoBg: 'rgba(255,171,0,.16)', icoFg: '#b47800', preset: {}, hl: { k: 'count', id: 'count' } })
          }),
          Object.assign({}, blank, {
            label: T('statPoints', 'Loyalty points'), value: s.points.toLocaleString('en-US'), unit: T('ptsWord', 'pts'),
            hasTrend: true, trend: tierName, trendBg: 'rgba(3,195,236,.14)', trendFg: '#0284a8',
            note: tierGapLine,
            ico: ICO.award, icoBg: 'rgba(3,195,236,.14)', icoFg: '#0284a8',
            isBar: true, pct: tierPct + '%', tip: s.points.toLocaleString('en-US') + (nextTier ? ' / ' + nextTier.from.toLocaleString('en-US') : '') + ' ' + T('ptsWord', 'pts'), barColor: '#03c3ec', barFrom: tierName, barTo: nextTier ? (ar ? nextTier.ar : nextTier.en) : T('topTier', 'Top tier reached'),
            go: () => self.adOpen({ set: 'points', title: T('statPoints', 'Loyalty points'), ico: ICO.award, icoBg: 'rgba(3,195,236,.14)', icoFg: '#0284a8', preset: {},
              hl: { k: 'value', value: s.points.toLocaleString('en-US'), sub: T('ptsWord', 'pts') + ' · ' + tierName } })
          })
        ];
      })(this),

      // Bars are drawn as heights against the tallest year, so the chart keeps
      // its shape whatever the amounts are.
      spendBars: (function (self) {
        const rows = [{ y: '2023', v: 640 }, { y: '2024', v: 1180 }, { y: '2025', v: 860 }, { y: '2026', v: 1758 }];
        const top = Math.max.apply(null, rows.map((r) => r.v));
        return rows.map((r, ix) => ({
          year: r.y, label: self.money(r.v),
          delta: ix === 0 ? self.t('firstYear', 'First year with us') : (function (p) { const ch = Math.round((r.v - p) / p * 100); return (ch >= 0 ? '+' : '') + ch + '% ' + self.t('vsWord', 'vs') + ' ' + rows[ix - 1].y; })(rows[ix - 1] ? rows[ix - 1].v : 1),
          deltaFg: ix === 0 ? 'rgba(255,255,255,.72)' : (r.v >= rows[ix - 1].v ? '#9be27a' : '#ff9f8a'),
          // the end bars keep their tooltip inside the card (in Arabic the first bar sits on the right)
          tipLeft: (function (e) { return e === 'start' ? (self.state.lang === 'ar' ? '100%' : '0') : (e === 'end' ? (self.state.lang === 'ar' ? '0' : '100%') : '50%'); })(ix === 0 ? 'start' : (ix === rows.length - 1 ? 'end' : '')),
          tipX: (function (e) { return e === 'start' ? (self.state.lang === 'ar' ? 'translateX(-100%)' : 'none') : (e === 'end' ? (self.state.lang === 'ar' ? 'none' : 'translateX(-100%)') : 'translateX(-50%)'); })(ix === 0 ? 'start' : (ix === rows.length - 1 ? 'end' : '')),
          h: Math.max(8, Math.round(r.v / top * 100)) + '%',
          bg: ix === rows.length - 1 ? 'var(--brand)' : 'var(--brand-soft)',
          fg: ix === rows.length - 1 ? 'var(--brand)' : 'var(--muted2)'
        }));
      })(this),

      donut: donutStops,
      cityTotal: String(cityCounts.length),
      cityLegend: cityCounts.map((c, ix) => ({
        name: c.name, n: String(c.n), color: c.color,
        bg: s.hoverCity === ix ? 'var(--bg-soft)' : 'transparent',
        op: (s.hoverCity !== null && s.hoverCity !== undefined && s.hoverCity !== ix) ? '.45' : '1',
        enter: () => this.setState({ hoverCity: ix })
      })),
      leaveCity: () => this.setState({ hoverCity: null }),
      ring: (function (self) {
        let at = 0;
        const gap = cityCounts.length > 1 ? 0.8 : 0;
        return cityCounts.map((c, ix) => {
          const pct = c.n / pieTotal * 100;
          const row = {
            color: c.color,
            dash: Math.max(0.1, pct - gap).toFixed(2) + ' ' + (100 - pct + gap).toFixed(2),
            offset: (-at).toFixed(2),
            sw: s.hoverCity === ix ? '7.5' : '5',
            op: (s.hoverCity !== null && s.hoverCity !== undefined && s.hoverCity !== ix) ? '0.35' : '1',
            enter: () => self.setState({ hoverCity: ix })
          };
          at += pct;
          return row;
        });
      })(this),
      ringValue: (s.hoverCity !== null && s.hoverCity !== undefined && cityCounts[s.hoverCity]) ? Math.round(cityCounts[s.hoverCity].n / pieTotal * 100) + '%' : String(cityCounts.length),
      ringLabel: (s.hoverCity !== null && s.hoverCity !== undefined && cityCounts[s.hoverCity]) ? cityCounts[s.hoverCity].name + ' · ' + cityCounts[s.hoverCity].n : T('citiesChart', 'Cities visited'),
      ringFg: (s.hoverCity !== null && s.hoverCity !== undefined && cityCounts[s.hoverCity]) ? cityCounts[s.hoverCity].color : 'var(--text)',

      dashDeals: (d.DEALS || []).slice(0, 3).map((g) => {
        const p = d.PROGRAMS.filter((x) => x.id === g.id)[0] || d.PROGRAMS[0];
        const left = Math.max(0, this._dealEnds(g) - s.lastNow);
        const pz = (v) => String(v).padStart(2, '0');
        return {
          title: (ar ? p.ar : p.en).title, tone: p.tone, shot: this.ppic(p.id, 300), hasShot: !!this.ppic(p.id),
          off: '−' + g.off + '%',
          now: this.money(Math.round(p.price * (100 - g.off) / 100)), was: this.money(p.price),
          clock: pz(Math.floor(left / 86400000)) + 'd ' + pz(Math.floor(left / 3600000) % 24) + ':' + pz(Math.floor(left / 60000) % 60) + ':' + pz(Math.floor(left / 1000) % 60),
          clockFg: left < 86400000 ? 'var(--danger)' : 'var(--muted)',
          go: () => this.setState({ view: 'pay', pickOther: false, payFor: '', payFrom: p.id, payMembers: s.members, payStage: 'form', payErr: {} })
        };
      }),

      dashVouchers: VOUCHERS.filter((v) => s.owned.indexOf(v.code) > -1).slice(0, 3).map((v) => ({
        value: this.voucherValue(v), title: ar ? v.titleAr : v.title, code: v.code,
        exp: ar ? v.expiresAr : v.expires,
        expFg: 'var(--muted2)'
      })),

      // --- the slide-in panel behind each dashboard card ---------------
      panelOpen: !!s.panel,
      closePanel: () => this.setState({ panel: '' }),
      panelKicker: { next: T('navTrips', 'My trips'), vouchers: T('navVouchers', 'Vouchers'), history: T('navLoyalty', 'Loyalty'), deals: T('navDeals', 'Deals') }[s.panel] || '',
      panelTitle: {
        next: T('nextTripPanel', 'Your next trip'),
        vouchers: T('vouchersPanel', 'Vouchers ready to use'),
        history: T('historyPanel', 'Your travel history'),
        deals: T('lastDeals', 'Deals sent to you')
      }[s.panel] || '',
      panelCta: {
        next: T('seeTrip', 'See my trip'),
        vouchers: T('seeWallet', 'Open wallet'),
        history: T('navLoyalty', 'Loyalty'),
        deals: T('seeAllDeals', 'See all deals')
      }[s.panel] || '',
      panelGo: () => {
        const to = { next: 'trips', vouchers: 'vouchers', history: 'loyalty', deals: 'deals' }[s.panel] || 'dash';
        this.setState({ view: to, panel: '' });
      },
      panelHasFigures: s.panel === 'history' || s.panel === 'next',
      panelFigures: s.panel === 'history'
        ? [
            { label: T('tripsWord', 'trips'), value: '3' },
            { label: T('nightsAway', 'nights away'), value: '24' },
            { label: T('avgTrip', 'Average trip'), value: this.money(1150) }
          ]
        : (s.panel === 'next'
            ? [
                { label: T('daysWord', 'days'), value: '42' },
                { label: T('membersLbl', 'Members'), value: String(nextTrip.pax || 2) },
                { label: T('total', 'Total'), value: this.money(this.netPrice(nextProg) * (nextTrip.pax || 2)) }
              ]
            : []),
      panelRows: panelRows,

      openHistory: () => this.goTo({ view: 'trips', trip: -1 }),
      openDeals: () => this.goTo({ view: 'deals' }),
      openVouchers: () => this.goTo({ view: 'vouchers' }),
      resultCount: list.length + ' ' + T('progCountA', 'of') + ' ' + d.PROGRAMS.length + ' ' + T('programmes', 'programmes'),
      cityChips: cityChips, catCards: catCards, bandChips: bandChips,
      rateChips: [0, 4.9, 4.8, 4.7].map((v) => {
        const on = (s.minRate || 0) === v;
        const n = d.PROGRAMS.filter((p) => inCity(p) && inCat(p) && inPrice(p) && (!v || this.rateOf(p).avg >= v - 0.001)).length;
        return {
          label: v ? v.toFixed(1) + '+ · ' + n : T('anyRating', 'Any rating'), hasStar: v > 0,
          bg: on ? 'var(--brand)' : 'var(--card)', fg: on ? '#fff' : 'var(--text)', bd: on ? 'var(--brand)' : 'var(--line)',
          pick: () => this.setState({ minRate: v })
        };
      }),
      pFloor: pFloor, pCeil: pCeil, pStep: pStep, pMinVal: pLo, pMaxVal: pHi,
      pMinText: String(M ? M.raw(pLo, s.cur || 'usd', !!s.resident) : pLo),
      pMaxText: String(M ? M.raw(pHi, s.cur || 'usd', !!s.resident) : pHi),
      pMinLabel: this.money(pLo), pMaxLabel: this.money(pHi),
      pMinPct: pctOf(pLo), pMaxPct: pctOf(pHi),
      pFillStart: pctOf(pLo), pFillWidth: (((pHi - pLo) / (pCeil - pFloor)) * 100).toFixed(2) + '%',
      pBubbleOp: s.dragging ? '1' : '.5',
      priceReadout: (pLo <= pFloor && pHi >= pCeil) ? T('anyPrice', 'Any price') : this.money(pLo) + ' – ' + this.money(pHi),
      onPMin: (e) => { this.setState({ pmin: Math.max(pFloor, Math.min(Number(e.target.value), pHi - pStep)), band: 'all', dragging: true }); this.settle(); },
      onPMax: (e) => { this.setState({ pmax: Math.min(pCeil, Math.max(Number(e.target.value), pLo + pStep)), band: 'all', dragging: true }); this.settle(); },
      onPMinText: (e) => {
        const usd = M ? M.toUsd(String(e.target.value).replace(/[^\d]/g, ''), s.cur || 'usd', !!s.resident) : Number(e.target.value);
        this.setState({ pmin: Math.max(pFloor, Math.min(usd, pHi - pStep)), band: 'all' });
      },
      onPMaxText: (e) => {
        const usd = M ? M.toUsd(String(e.target.value).replace(/[^\d]/g, ''), s.cur || 'usd', !!s.resident) : Number(e.target.value);
        this.setState({ pmax: Math.min(pCeil, Math.max(usd, pLo + pStep)), band: 'all' });
      },
      noResults: list.length === 0,
      anyFilter: !!s.minRate || s.city !== 'all' || s.ptype !== 'all' || (s.pmin !== null && s.pmin !== undefined) || (s.pmax !== null && s.pmax !== undefined),
      clearFilters: () => this.setState({ city: 'all', ptype: 'all', band: 'all', pmin: null, pmax: null, minRate: 0 }),
      progs: list.map((p) => ({
        title: (ar ? p.ar : p.en).title, dur: (ar ? p.ar : p.en).dur, tone: p.tone, slot: 'tp-app-' + p.id,
        shot: this.ppic(p.id, 700), 
        noShot: !this.ppic(p.id), hasShot: !!this.ppic(p.id),
        cursor: this.ppic(p.id) ? 'zoom-in' : 'default',
        cityLabel: p.cities.slice(0, 2).map((c) => this.cityName(c)).join(' · '),
        catLabel: ar ? (catOf(p).ar || '') : (catOf(p).en || ''),
        priceLabel: this.money(this.netPrice(p)), wasLabel: this.money(p.price),
        hasDeal: off(p.id) > 0, offLabel: off(p.id) + '% off',
        rating: this.rateText(p), reviewsN: this.countText(p),
        stars: this.starFills(this.rateOf(p).avg),
        isFav: s.favs.indexOf(p.id) > -1,
        heartFill: s.favs.indexOf(p.id) > -1 ? 'var(--danger)' : 'none',
        heartStroke: s.favs.indexOf(p.id) > -1 ? 'var(--danger)' : '#384c66',
        favLabel: s.favs.indexOf(p.id) > -1 ? T('removeFav', 'Remove from favourites') : T('saveFav', 'Save'),
        fav: (e) => this.toggleFav(p.id, e),
        open: () => this.setState({ view: 'program', sel: p.id })
      })),

      rv: this.buildReviews(selected),
      replyDraft: s.replyDraft,
      onReplyDraft: (e) => this.setState({ replyDraft: e.target.value }),
      cancelReply: () => this.setState({ replyTo: '', replyDraft: '' }),
      det: {
        isFav: s.favs.indexOf(selected.id) > -1,
        rateAvg: this.rateText(selected),
        rateCount: '(' + (this.rateOf(selected).count ? this.rateOf(selected).count.toLocaleString('en-US') + ' ' + T('reviewsWord', 'reviews') : this.countText(selected)) + ')',
        stars: this.starFills(this.rateOf(selected).avg),
        heartFill: s.favs.indexOf(selected.id) > -1 ? 'var(--danger)' : 'none',
        heartStroke: s.favs.indexOf(selected.id) > -1 ? 'var(--danger)' : 'currentColor',
        favBd: s.favs.indexOf(selected.id) > -1 ? 'var(--danger)' : 'var(--line)',
        favText: s.favs.indexOf(selected.id) > -1 ? T('savedFav', 'Saved') : T('saveFav', 'Save'),
        fav: (e) => this.toggleFav(selected.id, e),
        toReviews: () => this.goTo({ view: 'program', sel: selected.id, reviews: true }),
        title: src.title, blurb: src.blurb, tone: selected.tone,
        cityLabel: selected.cities.map((c) => this.cityName(c)).join(' → '),
        priceLabel: this.money(net), wasLabel: this.money(selected.price), hasDeal: off(selected.id) > 0,
        facts: [src.dur, (ar ? (catOf(selected).ar || '') : (catOf(selected).en || '')), T('guideIncluded', 'Guide included')],
        slotVideo: 'tp-film-' + selected.id, slotA: 'tp-a-' + selected.id, slotB: 'tp-b-' + selected.id,
        shot: this.ppic(selected.id, 1200), shotA: this.pic2(selected.cities[0], 0, 700), shotB: this.pic2(selected.cities[0], 1, 700), 
        cursor: this.ppic(selected.id) ? 'zoom-in' : 'default',
        noShot: !this.ppic(selected.id), hasShot: !!this.ppic(selected.id), noShotA: !this.pic2(selected.cities[0], 0), hasShotA: !!this.pic2(selected.cities[0], 0), noShotB: !this.pic2(selected.cities[0], 1), hasShotB: !!this.pic2(selected.cities[0], 1),
        route: selected.cities.map((c, i) => ({
          city: this.cityName(c),
          nights: i === selected.cities.length - 1 ? T('departure', 'Departure') : T('stop', 'Stop') + ' ' + (i + 1),
          rail: i === selected.cities.length - 1 ? 'transparent' : 'var(--line)'
        })),
        plan: src.plan
      },
      applicable: VOUCHERS.filter((v) => s.owned.indexOf(v.code) > -1).map((v) => ({
        title: v.title, valueLabel: this.voucherValue(v),
        bg: s.applied === v.code ? 'var(--brand-soft)' : 'var(--card)',
        bd: s.applied === v.code ? 'var(--text)' : 'var(--line)',
        dot: s.applied === v.code ? 'var(--text)' : 'transparent',
        apply: () => this.setState({ applied: s.applied === v.code ? '' : v.code })
      })),
      totals: [
        line(this.money(net) + ' × ' + s.members, this.money(sub), false),
        line(T('voucherWord', 'Voucher'), disc ? '− ' + this.money(disc) : T('noneApplied', 'None applied'), false),
        line(T('total', 'Total'), this.money(sub - disc), true)
      ],
      bookErr: s.bookErr,
      confirmOpen: !!s.confirmCity,
      confirmTitle: T('confirmTitle', 'Remove this city?').replace('{city}', s.confirmCity ? this.cityName(s.confirmCity) : ''),
      confirmBody: T('confirmBody', 'These chosen places will be removed with it.'),
      confirmPlaces: (s.confirmCity ? (s.bPlaces[s.confirmCity] || []) : []).map((pid) => {
        const p = allPlaces.filter((x) => x.id === pid)[0];
        return p ? (ar ? p.ar : p.en).name : pid;
      }),
      confirmYes: () => this.setState({
        bCities: s.bCities.filter((x) => x !== s.confirmCity),
        bPlaces: Object.assign({}, s.bPlaces, { [s.confirmCity]: [] }),
        confirmCity: null, bookErr: ''
      }),
      confirmNo: () => this.setState({ confirmCity: null }),
      requestTrip: () => {
        if (!s.bCities.length) { this.setState({ bookErr: T('errNoCity', 'Choose at least one city.'), openStep: 'route' }); return; }
        const empty = s.bCities.filter((c) => !(s.bPlaces[c] || []).length);
        if (empty.length) {
          this.setState({
            bookErr: T('errPlacesIn', 'Choose at least one place in') + ' ' + empty.map((c) => this.cityName(c)).join(', ') + '.',
            openStep: 'route'
          });
          return;
        }
        this.setState({ bookErr: '' });
        if (window.TPData) {
          const cityLine = s.bCities.map((c) => this.cityName(c) + ' (' + (s.bPlaces[c] || []).map((pid) => { const pp = allPlaces.filter((x) => x.id === pid)[0]; return pp ? pp.en.name : pid; }).join(', ') + ')').join(' → ');
          const extras = ADDONS.filter((a) => s.bAddons.indexOf(a.id) > -1).map((a) => a.label).join(', ');
          window.TPData.client.request('Custom trip request: ' + cityLine + '. ' + s.bDays + ' days from ' + s.bStart + ', ' + s.bMembers + ' travelling. '
            + hotel.label + ', ' + trans.label + ', ' + meal.label + ', guide in ' + s.bLang + '.' + (extras ? ' Add-ons: ' + extras + '.' : '')
            + ' Estimate ' + this.money(cusTotal - cusDisc) + '.');
        }
        this.flash(s.set.notify ? T('bookingSent', 'Booking request sent.') : T('bookingSentPlain', 'Booking request sent.'));
      },
      // ---- loyalty ----
      goLoyalty: () => this.setState({ view: 'loyalty' }),
      pointsLabel: s.points.toLocaleString('en-US'),
      tierNow: tierName,
      tierNext: nextTier ? (ar ? nextTier.ar : nextTier.en) : '',
      tierPct: tierPct + '%',
      tierNextLabel: nextTier ? (ar ? nextTier.ar : nextTier.en) : T('topTier', 'Top tier reached'),
      earnLine: T('earnRate', 'You earn') + ' ' + Math.round(earnRate * 100) + '% ' + T('backAsPoints', 'back as points on every booking') + '.',
      tierMapNote: tierReached + ' / ' + TIERS.length + ' ' + T('tiersUnlocked', 'unlocked'),
      ledgerNote: T('last12', 'Last 12 months'),
      redeemNote: s.points.toLocaleString('en-US') + ' ' + T('ptsWord', 'pts') + ' ' + T('toSpend', 'to spend'),
      railFill: (tierReached < 1 ? 0 : Math.min(100, ((tierReached - 1) + tierPct / 100) / (TIERS.length - 1) * 100)).toFixed(1) + '%',
      tierGap: tierGapLine,
      tierTrackTop: '31px',
      tierFill: (tierReached === TIERS.length ? 100 : Math.max(6, (tierReached - 1) / (TIERS.length - 1) * 100 + tierPct / (TIERS.length - 1))).toFixed(1) + '%',
      tierLadder: TIERS.map((tr, i) => {
        const lit = s.points >= tr.from;
        const here = tr.id === tier.id;
        return {
          name: ar ? tr.ar : tr.en,
          from: tr.from.toLocaleString('en-US') + ' ' + T('ptsWord', 'pts'),
          state: here ? T('youAreHere', 'You are here') : (lit ? T('unlockedWord', 'Unlocked') : T('lockedWord', 'Locked')),
          stateFg: here ? '#fff' : (lit ? 'var(--ok)' : 'var(--muted2)'),
          stateBg: here ? 'var(--brand)' : (lit ? 'rgba(113,221,55,.16)' : 'var(--bg)'),
          lit: lit, lampSize: here ? '58px' : '46px',
          locked: !lit,
          lampBg: lit ? (here ? 'var(--brand)' : 'var(--brand-soft)') : 'var(--bg)',
          lampBd: lit ? 'var(--brand)' : 'var(--line)',
          lampGlow: here ? '0 0 0 7px rgba(105,108,255,.15)' : 'none',
          bulb: lit ? (here ? '#fff' : 'var(--brand)') : 'transparent',
          bulbAnim: here ? 'pulse 2s ease-in-out infinite' : 'none',
          nameFg: lit ? 'var(--text)' : 'var(--muted2)',
          panelBg: here ? 'var(--brand-soft)' : 'var(--bg-soft)',
          panelBd: here ? 'var(--brand)' : 'var(--line)',
          perkFg: lit ? 'var(--text)' : 'var(--muted2)',
          dotFg: lit ? 'var(--brand)' : 'var(--muted2)',
          perks: tr.perks.map((p) => ar ? p[1] : p[0])
        };
      }),
      redeemOpen: !!s.askRedeem,
      closeRedeem: () => this.setState({ askRedeem: null }),
      ask: (function (self) {
        const r = REDEEM.filter((x) => x.id === s.askRedeem)[0];
        if (!r) return { perks: [] };
        const clashKey = Object.keys(s.active).filter((k) => {
          const o = REDEEM.filter((x) => x.id === k)[0];
          return o && o.feature === r.feature && s.active[k] > s.lastNow;
        })[0];
        const clashItem = clashKey ? REDEEM.filter((x) => x.id === clashKey)[0] : null;
        return {
          title: ar ? r.ar : r.en,
          cost: r.pts.toLocaleString('en-US') + ' ' + T('ptsWord', 'pts') + ' · ' + T('balanceAfter', 'balance after') + ' ' + (s.points - r.pts).toLocaleString('en-US'),
          perks: ar ? r.perksAr : r.perksEn,
          expiry: T('expiresIn', 'Once redeemed it must be used within') + ' ' + r.hours + T('hoursShort', 'h') + '.',
          clash: !!clashItem,
          clashText: clashItem ? T('clashWith', 'You already hold') + ' “' + (ar ? clashItem.ar : clashItem.en) + '”. ' + T('clashRule', 'Only one of this kind can be active at a time.') : '',
          btnBg: clashItem ? 'var(--bg)' : 'var(--brand)',
          btnFg: clashItem ? 'var(--muted2)' : '#fff',
          btnCursor: clashItem ? 'not-allowed' : 'pointer',
          confirm: () => {
            if (clashItem) return;
            if (window.TPData) window.TPData.client.redeem(r.id, r.pts);
            self.setState({
              points: s.points - r.pts,
              redeemed: s.redeemed.concat([r.id]),
              active: Object.assign({}, s.active, { [r.id]: Date.now() + r.hours * 3600000 }),
              askRedeem: null
            });
            self.flash((ar ? r.ar : r.en) + ' — ' + T('addedWallet', 'added to your wallet.'));
          }
        };
      })(this),
      redeemList: REDEEM.map((r) => {
        const owned = s.redeemed.indexOf(r.id) > -1;
        const clash = !owned && Object.keys(s.active).some((k) => {
          const other = REDEEM.filter((x) => x.id === k)[0];
          return other && other.feature === r.feature && s.active[k] > s.lastNow;
        });
        const can = s.points >= r.pts && !owned && !clash;
        return {
          title: ar ? r.ar : r.en,
          pts: r.pts.toLocaleString('en-US') + ' ' + T('ptsWord', 'pts'),
          label: owned ? T('redeemed', 'In your wallet') : (can ? T('redeemBtn', 'Redeem') : (clash ? T('oneAtATime', 'One of this kind at a time') : T('needMore', 'Not enough points'))),
          kind: r.kind === 'addon' ? T('freeAddon', 'add-on') : T('offWord', 'discount'),
          kindBg: can ? 'var(--brand-soft)' : 'var(--bg)',
          kindFg: can ? 'var(--brand)' : 'var(--muted2)',
          cardBd: can ? 'var(--brand)' : 'var(--line)',
          cardBg: owned ? 'var(--bg-soft)' : 'var(--card)',
          titleFg: (can || owned) ? 'var(--text)' : 'var(--muted)',
          ptsFg: can ? 'var(--brand)' : 'var(--muted2)',
          barFg: can ? 'var(--brand)' : 'var(--line)',
          gap: owned ? T('redeemed', 'In your wallet') : (s.points >= r.pts ? T('affordable', 'Ready') : (r.pts - s.points).toLocaleString('en-US') + ' ' + T('toGo', 'to go')),
          live: !!s.active[r.id] && s.active[r.id] > s.lastNow,
          liveLabel: this.countdown(s.active[r.id]),
          bg: can ? 'var(--brand)' : 'var(--bg)',
          fg: can ? '#fff' : 'var(--muted2)',
          bd: can ? 'var(--brand)' : 'var(--line)',
          cursor: can ? 'pointer' : 'not-allowed',
          pct: Math.min(100, Math.round(s.points / r.pts * 100)) + '%',
          take: () => { if (s.points >= r.pts && !owned) this.setState({ askRedeem: r.id }); }
        };
      }),
      ledgerPager: this.apg('ledger', (s.me && s.me.ledger) || [], 5).pager,
      ledger: (s.me ? this.apg('ledger', s.me.ledger || [], 5).rows : [
        { en: 'Egypt in 11 days · booking', ar: 'مصر في ١١ يومًا · حجز', d: ['12 Aug 2026', '١٢ أغسطس ٢٠٢٦'], p: '+1,240' },
        { en: 'Blue Hole day · booking', ar: 'البلو هول · حجز', d: ['2 Mar 2026', '٢ مارس ٢٠٢٦'], p: '+180' },
        { en: 'Referral · Sarah W.', ar: 'إحالة · سارة', d: ['18 Feb 2026', '١٨ فبراير ٢٠٢٦'], p: '+500' },
        { en: 'Redeemed $50 voucher', ar: 'استبدال قسيمة ٥٠ دولارًا', d: ['4 Jan 2026', '٤ يناير ٢٠٢٦'], p: '−1,000' }
      ]).map((x) => ({
        title: ar ? x.ar : x.en, when: ar ? x.d[1] : x.d[0], pts: x.p,
        fg: x.p.charAt(0) === '+' ? 'var(--ok)' : 'var(--muted)'
      })),

      // ---- checkout ----
      payTitle: payProg ? (ar ? payProg.ar : payProg.en).title : '',
      payTone: payProg ? payProg.tone : 'var(--bg)',
      paySlot: payProg ? 'tp-app-' + payProg.id : 'tp-pay',
      payShot: payProg ? this.ppic(payProg.id, 400) : '',
      payCursor: (payProg && this.ppic(payProg.id)) ? 'zoom-in' : 'default',
      payNoShot: !(payProg && this.ppic(payProg.id)),
      hasPayShot: !!(payProg && this.ppic(payProg.id)),
      payMembers: s.payMembers,
      payMemberLine: (payKids ? (s.payMembers - payKids) + ' × ' + this.payMoney(payUnit) + ' · ' + (payKids === 1 ? T('pxKidWord') : T('pxKidsWord')).replace('{n}', payKids) + ' × ' + this.payMoney(payQ.childUnit) : s.payMembers + ' × ' + this.payMoney(payUnit)),
      payDepOn: !payForTrip && !!APX, payDeps: payDeps.map((x, i) => ({ k: x.d, label: window.TPData.fmtDate(x.d, ar ? 'ar' : 'en'),
        sub: x.full ? T('pxFull') : (x.guaranteed ? T('pxGuar') + ' · ' : '') + T('pxFew').replace('{n}', ar ? String(x.left).replace(/\d/g, (c) => '٠١٢٣٤٥٦٧٨٩'[c]) : x.left),
        on: payDIx === i && !x.full ? 'true' : 'false', bd: payDIx === i && !x.full ? 'var(--brand)' : 'var(--line)', bg: payDIx === i && !x.full ? 'var(--brand-soft)' : 'var(--card)', op: x.full ? '.5' : '1',
        pick: () => { if (!x.full) this.setState({ payDateIx: i, payMembers: Math.min(s.payMembers, x.left) }); } })),
      payNoDeps: !payForTrip && !!APX && !payDeps.length && !payReq, payReqNote: payReq,
      payKidsOn: !!(payQ && payQ.pricing.child.on), payKidsLbl: payQ ? T('pxKids').replace('{a}', payQ.pricing.child.from).replace('{b}', payQ.pricing.child.to) : '',
      payKidsN: String(payKids), payKidsSub: payQ ? T('pxKidEach').replace('{x}', this.payMoney(payQ.childUnit)) : '',
      payKidsLess: () => this.setState({ payKids: Math.max(0, payKids - 1) }), payKidsMore: () => this.setState({ payKids: Math.min(s.payMembers - 1, payKids + 1) }),
      payAdOn: payFit.length > 0, payAdHead: PRT.rtOn ? T('rtMore', 'More for this trip') : T('adCustomize', 'Customise your trip'),
      payRtOn: PRT.rtOn, payRt: PRT.rt,
      payAdGroups: Object.keys(payGroups).map((g) => ({ label: g === 'car' ? T('adVehicle', 'Vehicle') : g, opts: payGroups[g].map((a) => {
        const on = payChoice(g) === a.id;
        return { name: ar ? (a.ar || a.en) : a.en, desc: ar ? (a.dAr || a.dEn || '') : (a.dEn || ''), price: a.price ? '+' + this.payMoney(a.price) + ' ' + T('adU_' + a.unit, { person: 'per traveller', booking: 'per booking', day: 'per day', personday: 'per traveller per day' }[a.unit]) : T('adIncluded', 'Included'),
          on: on ? 'true' : 'false', bg: on ? 'var(--brand-soft)' : 'var(--card)', bd: on ? 'var(--brand)' : 'var(--line)', dot: on ? 'var(--brand)' : 'transparent',
          pick: () => this.setState({ payAdChoice: Object.assign({}, s.payAdChoice || {}, { [g]: a.id }) }) };
      }) })),
      payAdItems: payFit.filter((a) => a.kind !== 'choice').map((a) => {
        const own = paySel[a.id], on = !!own, perP = a.unit === 'person' || a.unit === 'personday', q = on ? Math.min(s.payMembers, own.qty || s.payMembers) : s.payMembers;
        const nights = a.kind === 'event' && ADX ? ADX.dates(a) : [], line = payAd.lines.filter((l) => l.id === a.id)[0];
        const setOwn = (patch) => this.setState({ payAdSel: Object.assign({}, paySel, { [a.id]: Object.assign({}, own || { qty: s.payMembers }, patch) }) });
        return {
          name: ar ? (a.ar || a.en) : a.en, desc: ar ? (a.dAr || a.dEn || '') : (a.dEn || ''),
          price: this.payMoney(a.price) + ' ' + T('adU_' + a.unit, { person: 'per traveller', booking: 'per booking', day: 'per day', personday: 'per traveller per day' }[a.unit]),
          on: on ? 'true' : 'false', bg: on ? 'var(--brand-soft)' : 'var(--card)', bd: on ? 'var(--brand)' : 'var(--line)', box: on ? 'var(--brand)' : 'transparent', boxBd: on ? 'var(--brand)' : 'var(--line)', tick: on ? '1' : '0',
          toggle: () => {
            const next = Object.assign({}, paySel);
            if (on) delete next[a.id];
            else next[a.id] = { qty: s.payMembers, date: a.kind === 'event' ? ((nights.filter((n) => n.left >= s.payMembers)[0] || nights.filter((n) => n.left > 0)[0] || {}).d || '') : '' };
            this.setState({ payAdSel: next });
          },
          showQty: on && perP && s.payMembers > 1, qty: String(q), less: () => setOwn({ qty: Math.max(1, q - 1) }), more: () => setOwn({ qty: Math.min(s.payMembers, q + 1) }),
          isEvent: on && a.kind === 'event', night: on ? own.date || '' : '',
          nights: nights.map((n) => ({ value: n.d, label: window.TPData.fmtDate(n.d, ar ? 'ar' : 'en') + ' · ' + (n.left ? T('adSeatsLeft', '{n} seats left').replace('{n}', n.left) : T('adFull', 'Full')) })),
          onNight: (e) => setOwn({ date: e.target.value }), lineTotal: line && line.total ? '+' + this.payMoney(line.total) : ''
        };
      }),
      payAdTotal: payAd.usd ? '+' + this.payMoney(payAd.usd) : '',
      hasPayHeld: !!payForTrip,
      payHeldLine: payForTrip ? (ar ? payForTrip.when[1] : payForTrip.when[0]) + ' · ' + T('heldRefWord', 'Booking') + ' ' + payForTrip.ref : '',
      payStage: s.payStage,
      stForm: s.payStage === 'form', stOtp: s.payStage === 'otp', stBusy: s.payStage === 'busy',
      stDone: s.payStage === 'done', stFail: s.payStage === 'fail', stPending: s.payStage === 'pending',
      payAmountOpts: [
        { id: 'deposit', label: T('payDeposit', 'Deposit now') + ' · ' + this.payMoney(payDeposit), note: T('payDepositNote', 'Balance due 14 days before you travel') },
        { id: 'part', label: T('payPart', 'Pay part now') + ' · ' + this.payMoney(payPart), note: T('payPartNote', 'Choose any amount from the deposit up to the full price') },
        { id: 'full', label: T('payFull', 'Pay in full') + ' · ' + this.payMoney(payAfterPts), note: T('payFullNote', 'Nothing left to settle later') }
      ].map((o) => ({
        label: o.label, note: o.note,
        bg: s.payAmount === o.id ? 'var(--brand-soft)' : 'var(--card)',
        bd: s.payAmount === o.id ? 'var(--brand)' : 'var(--line)',
        dot: s.payAmount === o.id ? 'var(--brand)' : 'transparent',
        pick: () => this.setState({ payAmount: o.id, payErr: {} })
      })),
      isPart: s.payAmount === 'part',
      partPct: Math.round(s.payPct || 50),
      partValue: this.payMoney(payPart),
      partRemain: this.payMoney(Math.max(0, payAfterPts - payPart)),
      partMin: this.payMoney(payDeposit), partMax: this.payMoney(payAfterPts),
      onPart: (e) => this.setState({ payPct: Number(e.target.value) }),
      partSteps: [25, 50, 75, 100].map((p) => ({
        label: p + '%',
        bg: Math.round(s.payPct || 50) === p ? 'var(--brand)' : 'var(--card)',
        fg: Math.round(s.payPct || 50) === p ? '#fff' : 'var(--text)',
        bd: Math.round(s.payPct || 50) === p ? 'var(--brand)' : 'var(--line)',
        pick: () => this.setState({ payPct: p })
      })),
      backFromPay: () => this.setState({ view: s.payBack === 'deals' ? 'deals' : (s.payBack === 'program' ? 'program' : (s.payBack === 'trips' ? 'trips' : 'dash')), payFor: '' }),
      backLabel: s.payBack === 'deals' ? T('backDeals', '← Back to deals') : (s.payBack === 'trips' ? T('backTrips', '← Back to my trips') : T('backProgramme', '← Back to the programme')),
      isCard: ak.method === 'card', ak: ak, pw: ak.P,
      cardNum: s.card.num, cardName: s.card.name, cardCvc: s.card.cvc,
      cardNameBd: s.payErr.name ? 'var(--danger)' : 'var(--line)',
      cardNumBd: s.payErr.num ? 'var(--danger)' : 'var(--line)',
      cardExpBd: s.payErr.exp ? 'var(--danger)' : 'var(--line)',
      cardCvcBd: s.payErr.cvc ? 'var(--danger)' : 'var(--line)',
      onCardNum: (e) => this.setState({ card: Object.assign({}, s.card, { num: s.pk ? s.pk.formatCard(e.target.value) : e.target.value }), payErr: Object.assign({}, s.payErr, { num: '' }) }),
      onCardName: (e) => this.setState({ card: Object.assign({}, s.card, { name: e.target.value.toUpperCase() }), payErr: Object.assign({}, s.payErr, { name: '' }) }),
      onCardCvc: (e) => this.setState({ card: Object.assign({}, s.card, { cvc: e.target.value.replace(/[^\d]/g, '').slice(0, 4) }), payErr: Object.assign({}, s.payErr, { cvc: '' }) }),
      cardOtp: s.cardOtp,
      onCardOtp: (e) => this.setState({ cardOtp: e.target.value.replace(/[^\d]/g, '').slice(0, 6), payErr: {} }),
      otpErr: s.payErr.otp || '',
      otpBd: s.payErr.otp ? 'var(--danger)' : 'var(--line)',
      useWallet: s.payUseWallet, walletCut: this.payMoney(Math.min(s.walletCash, payAfterDisc)),
      walletBal: this.payMoney(s.walletCash),
      toggleWallet: () => this.setState({ payUseWallet: !s.payUseWallet }),
      walletTrack: s.payUseWallet ? 'var(--brand)' : 'var(--card)',
      walletJust: s.payUseWallet ? 'flex-end' : 'flex-start',
      usePoints: s.payUsePoints, pointsCut: this.payMoney(pointsWorth),
      pointsAvail: s.points.toLocaleString('en-US') + ' ' + T('ptsWord', 'pts'),
      togglePoints: () => this.setState({ payUsePoints: !s.payUsePoints }),
      pointsTrack: s.payUsePoints ? 'var(--brand)' : 'var(--card)',
      pointsJust: s.payUsePoints ? 'flex-end' : 'flex-start',
      payPromoNote: s.couponOk === 'bad' ? T('notRecognised', 'That code is not recognised.')
        : (promoNow ? (promoNow.via === 'link' ? T('promoFromLink', 'From your agent\u2019s link') : T('promoFromCode', 'Agent code')) + ' · ' + promoNow.name : (s.couponOk === 'ok' ? T('codeApplied', 'Code applied.') : '')),
      payLines: [
        line(s.payMembers + ' × ' + this.payMoney(payUnit), this.payMoney(payGross), false)].concat(payAd.usd ? [line(T('adLineWord', 'Add-ons'), '+ ' + this.payMoney(payAd.usd), false)] : [])
        .concat(payCzA ? [line(T('rtAddedLine', 'Added to the route'), '+ ' + this.payMoney(payCzA), false)] : []).concat(payCzC ? [line(T('rtCutLine', 'Taken out of the route'), '− ' + this.payMoney(payCzC), false)] : []).concat([
        line(promoNow ? T('promoWord', 'Promo') + ' ' + promoNow.code + ' −' + promoNow.pct + '%' : T('voucherWord', 'Voucher'), payVoucher ? '− ' + this.payMoney(payVoucher) : T('noneApplied', 'None applied'), false),
        line(T('pointsWord', 'Points'), pointsWorth ? '− ' + this.payMoney(pointsWorth) : T('none', 'None'), false),
        line(T('walletWord', 'Wallet'), walletCut ? '− ' + this.payMoney(walletCut) : T('none', 'None'), false),
        line(s.payAmount === 'full' ? T('total', 'Total') : T('payDueNow', 'Due now'), this.payMoney(payDue), true),
        line(T('payLater', 'Settled later'), payLater ? this.payMoney(payLater) : T('none', 'None'), false)
      ]),
      payDueLabel: this.payMoney(payDue),
      payEarn: '+' + Math.round(payGross * earnRate).toLocaleString('en-US') + ' ' + T('ptsWord', 'pts'),
      payRefLabel: s.payRef,
      pendingTitle: T('payPending', 'Waiting for your payment'),
      pendingBody: s.payMethod === 'fawry' ? T('pendFawry', 'Give this code at any Fawry outlet within 48 hours.')
        : (s.payMethod === 'bank' ? T('pendBank', 'Transfer to the account below and send us the receipt.')
        : (s.payMethod === 'instapay' ? T('pendInsta', 'Approve the request in your banking app.') : T('pendCash', 'Your guide collects the balance on arrival.'))),
      payBtnLabel: s.payAmount === 'deposit' ? T('payNowDeposit', 'Pay the deposit')
        : (s.payAmount === 'part' ? T('payNowPart', 'Pay this amount') : T('payNowFull', 'Pay in full')),
      needIds: egpPay, idRows: idRows,
      idsProgress: idsOk + ' / ' + paxIds.length + ' ' + T('idsConfirmed', 'confirmed'),
      idsPillBg: idsReady ? 'rgba(113,221,55,.16)' : 'var(--bg)',
      idsPillFg: idsReady ? '#3f8f1a' : 'var(--muted)',
      idsCardBd: (egpPay && s.payErr && s.payErr.ids) ? 'var(--danger)' : 'var(--line)',
      idsBlock: egpPay && !idsReady && !!(s.payErr && s.payErr.ids),
      payInUsd: () => this.setState({ payCur: 'usd', payErr: {} }),
      // (bookings are paid in dollars, euros or, for residents, pounds; other currencies only show prices)
      payCurOpts: (M ? (M.PAY_CURRENCIES || M.CURRENCIES) : []).map((c) => ({
        code: c.code, flag: c.flag, on: payCurId === c.id,
        note: c.gated ? T('payEgpNote', 'Residents · a national ID for every traveller') : (ar ? c.ar : c.en),
        bg: payCurId === c.id ? 'var(--brand-soft)' : 'var(--card)',
        bd: payCurId === c.id ? 'var(--brand)' : 'var(--line)',
        dot: payCurId === c.id ? 'var(--brand)' : 'transparent',
        pick: () => this.setState({ payCur: c.id, payErr: {} })
      })),
      submitPay: () => this.akSubmit(),
      confirmOtp: () => this.akConfirmOtp(),
      retryPay: () => this.akRetry(),
      payDone: () => { const ix = s.payFor ? MY_TRIPS.findIndex((t) => t.ref === s.payFor) : -1; this.setState({ view: 'trips', payStage: 'form', payFor: '', selTrip: ix > -1 ? ix : null, selStop: null }); },
      methodErr: s.payErr.method || '',
      doBook: () => this.flash(s.set.notify ? T('bookingSent', 'Booking request sent.') : T('bookingSentPlain', 'Booking request sent.')),

      steps: steps,
      liveRoute: (s.bCities.length ? s.bCities : ['cairo']).map((c, i) => ({
        n: String(i + 1).padStart(2, '0'), city: this.cityName(c),
        nights: nightsEach + ' ' + (nightsEach === 1 ? T('night', 'night') : T('nights', 'nights'))
      })),
      liveTotals: [
        line(s.bDays + ' ' + T('days', 'days') + ' · ' + (ar ? hotel.ar : hotel.label), this.money(perPerson) + ' ' + T('pp', 'pp'), false),
        line(T('s4', 'Add-ons'), addonSum ? this.money(addonSum) : T('none', 'None'), false),
        line(T('voucherWord', 'Voucher'), cusDisc ? '− ' + this.money(cusDisc) : T('noneApplied', 'None applied'), false),
        line(T('totalFor', 'Total for') + ' ' + s.bMembers, this.money(cusTotal - cusDisc), true)
      ],

      tripOpen: tripOpen,
      collapseTrip: () => this.setState({ selTrip: -1 }),
      rowsBefore: tripRow(MY_TRIPS.map((t, i) => ({ t: t, i: i })).filter((x) => !tripOpen || x.i < tripIx)),
      rowsAfter: tripRow(MY_TRIPS.map((t, i) => ({ t: t, i: i })).filter((x) => tripOpen && x.i > tripIx)),
      trip: tripHead,
      editOpen: s.editTrip !== null, cancelOpen: s.cancelTrip !== null,
      editRef: trip.ref, editDate: s.editDate, editMembers: s.editMembers,
      onEditDate: (e) => this.setState({ editDate: e.target.value }),
      editUp: () => this.setState({ editMembers: Math.min(MAX_MEMBERS, s.editMembers + 1) }),
      editDown: () => this.setState({ editMembers: Math.max(1, s.editMembers - 1) }),
      closeEdit: () => this.setState({ editTrip: null }),
      saveEdit: () => {
        const t = MY_TRIPS[s.editTrip];
        if (t) {
          t.iso = s.editDate; t.pax = s.editMembers;
          const dd = new Date(s.editDate + 'T00:00:00');
          const nice = isNaN(dd) ? t.when[0] : dd.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
          t.when = [nice, nice];
          t.members = [s.editMembers + ' ' + T('travellingN', 'travelling'), s.editMembers + ' ' + T('travellingN', 'travelling')];
          if (window.TPData && t.ref) window.TPData.client.editTrip(t.ref, s.editDate, s.editMembers);
        }
        this.setState({ editTrip: null });
        this.flash(T('bookingSaved', 'Booking updated.'));
      },
      closeCancel: () => this.setState({ cancelTrip: null }),
      refundLine: refundAmt > 0 ? T('walletWord', 'Wallet') + ' + ' + this.money(refundAmt) : T('heldNoRefund', 'Nothing has been paid yet, so there is nothing to refund.'),
      doCancel: () => {
        const t = MY_TRIPS[s.cancelTrip];
        if (t) { t.cancelled = true; t.done = false; t.step = 0; t.current = null; }
        if (t && window.TPData && t.ref) window.TPData.client.cancelTrip(t.ref, refundAmt, Math.round(refundAmt * earnRate));
        this.setState({ cancelTrip: null, walletCash: s.walletCash + refundAmt, points: Math.max(0, s.points - Math.round(refundAmt * earnRate)) });
        this.flash(T('cancelled', 'Booking cancelled.'));
      },
      goPay: () => this.setState({ view: 'pay', pickOther: false, payFor: '', payFrom: s.sel, payMembers: s.members, payStage: 'form', payErr: {}, cardOtp: '', payBack: 'program' }),
      stopCount: routeStops.length + ' ' + T('stopsN', 'stops'),
      map: mapVals,
      stopList: routeStops.map((st, i) => {
        const on = i === activeStop;
        const state = trip.done || (trip.current !== null && i < trip.current) ? 'done' : (i === trip.current ? 'here' : 'next');
        return {
          n: String(i + 1),
          title: st.title,
          meta: [st.day, st.place, st.dur].filter(Boolean).join(' · '),
          tag: state === 'done' ? T('visitedTag', 'Visited') : (state === 'here' ? T('hereTag', 'You are here') : T('comingTag', 'To come')),
          tagBg: state === 'done' ? 'var(--brand-soft)' : (state === 'here' ? 'var(--live)' : 'var(--bg)'),
          tagFg: state === 'here' ? '#fff' : (state === 'done' ? 'var(--brand)' : 'var(--muted)'),
          bd: on ? 'var(--brand)' : 'var(--line)',
          bg: on ? 'var(--card)' : 'var(--card)',
          shadow: on ? 'var(--shadow-lg)' : 'var(--shadow)',
          dotBd: state === 'next' ? '2px dashed var(--map-route)' : '0',
          dotBg: state === 'done' ? 'var(--brand)' : (state === 'here' ? 'var(--live)' : 'transparent'),
          dotFg: state === 'next' ? 'var(--muted2)' : '#fff',
          thumb: 'tp-stopthumb-' + trip.id + '-' + i, shot: this.pic(st.photo, 300), 
          cursor: this.pic(st.photo) ? 'zoom-in' : 'default',
          noShot: !this.pic(st.photo), hasShot: !!this.pic(st.photo),
          pick: () => this.setState({ selStop: i })
        };
      }),
      sel: {
        day: selStopData.day,
        title: selStopData.title,
        place: selStopData.place,
        note: selStopData.note, hasNote: !!selStopData.note,
        body: selStopData.body,
        acts: selStopData.acts, hasActs: (selStopData.acts || []).length > 0, hasCz: myCz.length > 0, cz: myCz,
        shot: this.pic2(selStopData.photo, 0, 900), 
        shotA: this.pic2(selStopData.photo, 1, 500), 
        shotB: this.pic(selStopData.photo, 500), 
        noShot: !this.pic2(selStopData.photo, 0), hasShot: !!this.pic2(selStopData.photo, 0),
        noShotA: !this.pic2(selStopData.photo, 1), hasShotA: !!this.pic2(selStopData.photo, 1),
        noShotB: !this.pic(selStopData.photo), hasShotB: !!this.pic(selStopData.photo),
        cursorA: this.pic2(selStopData.photo, 1) ? 'zoom-in' : 'default',
        cursorB: this.pic(selStopData.photo) ? 'zoom-in' : 'default',
        slotFilm: 'tp-stopfilm-' + trip.id + '-' + activeStop,
        slotA: 'tp-stopa-' + trip.id + '-' + activeStop,
        slotB: 'tp-stopb-' + trip.id + '-' + activeStop,
        facts: [
          { k: T('arrives', 'Arrives'), v: selStopData.time },
          { k: T('stays', 'Time there'), v: selStopData.dur },
          { k: T('stopN', 'Stop'), v: (activeStop + 1) + ' / ' + routeStops.length },
          { k: T('gGuide', 'Guide'), v: selStopData.guide }
        ].filter((x) => x.v),
        open: () => this.setState({ view: 'program', sel: trip.id })
      },

      notes: ((s.me && s.me.centre) || []).map((n) => ({ kicker: n.kicker, when: n.when, title: n.title, body: n.body, unread: (s.readIds || []).indexOf(n.id) < 0 })).concat((s.me && !s.me.designed) ? [] : [
        { kicker: ['Voucher earned', 'قسيمة جديدة'], when: ['2 hours ago', 'منذ ساعتين'], title: ['A welcome voucher landed in your wallet', 'وصلت قسيمة ترحيب إلى محفظتك'], body: ['Your third booking moved you to Explorer tier. This one stacks on any package outside a flash deal.', 'حجزك الثالث نقلك إلى فئة المستكشف. تُستخدم مع أي باقة خارج العروض السريعة.'], unread: true, v: VOUCHERS[0], hrs: 72 },
        { kicker: ['Flash deal', 'عرض سريع'], when: ['Yesterday', 'أمس'], title: ['Nile cruise is 18% off until Friday', 'الرحلة النيلية بخصم ١٨٪ حتى الجمعة'], body: ['Four nights Luxor to Aswan, four cabins left at this price. The counter is on the programme page.', 'أربع ليالٍ من الأقصر إلى أسوان، وبقيت أربع كبائن بهذا السعر. العدّاد في صفحة البرنامج.'], unread: true, v: VOUCHERS[1], hrs: 4 },
        { kicker: ['Trip update', 'تحديث الرحلة'], when: ['3 days ago', 'منذ ٣ أيام'], title: ['Your Cairo guide is confirmed', 'تم تأكيد مرشدك في القاهرة'], body: ['Hesham will meet you at arrivals with a TourPass board. His number appears in My trips 48 hours before you fly.', 'سيستقبلك هشام في صالة الوصول بلوحة TourPass. يظهر رقمه في «رحلاتي» قبل ٤٨ ساعة من سفرك.'], unread: false, v: null },
        { kicker: ['Gift received', 'هدية'], when: ['Last week', 'الأسبوع الماضي'], title: ['Sarah sent you $75', 'أرسلت لك سارة ٧٥ دولارًا'], body: ['Use it on any booking. It cannot be split across two trips.', 'استخدمها في أي حجز. لا يمكن تقسيمها على رحلتين.'], unread: false, v: VOUCHERS[3], hrs: 240 }
      ]).map((n) => ({
        kicker: ar ? n.kicker[1] : n.kicker[0], when: ar ? n.when[1] : n.when[0],
        title: ar ? n.title[1] : n.title[0], body: ar ? n.body[1] : n.body[0],
        dot: (n.unread && !s.read) ? 'var(--danger)' : 'var(--line)',
        hasVoucher: !!n.v && s.set.notify,
        vValue: n.v ? this.voucherValue(n.v) : '', vTitle: n.v ? (ar ? n.v.titleAr : n.v.title) : '', vCode: n.v ? n.v.code : '',
        hasDeadline: !!(n.v && n.hrs),
        deadlineLabel: n.hrs && this._noteEnds(n.v ? n.v.code : '', n.hrs) - s.lastNow < 6 * 3600000 ? T('endingSoon', 'Ending soon') : T('expiresInShort', 'Expires in'),
        deadlineFg: n.hrs && this._noteEnds(n.v ? n.v.code : '', n.hrs) - s.lastNow < 6 * 3600000 ? 'var(--danger)' : 'var(--live)',
        units: (function (self) {
          if (!n.v || !n.hrs) return [];
          const left = Math.max(0, self._noteEnds(n.v.code, n.hrs) - s.lastNow);
          const p = (v) => String(v).padStart(2, '0');
          return [
            { v: p(Math.floor(left / 86400000)), k: T('dtD', 'days') },
            { v: p(Math.floor(left / 3600000) % 24), k: T('dtH', 'hrs') },
            { v: p(Math.floor(left / 60000) % 60), k: T('dtM', 'min') },
            { v: p(Math.floor(left / 1000) % 60), k: T('dtS', 'sec') }
          ];
        })(this),
        confirmed: !!(n.v && s.owned.indexOf(n.v.code) > -1),
        confirmText: n.v ? T('savedToWallet', 'Saved to your wallet') + ' · ' + n.v.code : '',
        addLabel: n.v && s.owned.indexOf(n.v.code) > -1 ? T('inWallet', 'In your wallet') : T('addWallet', 'Add to wallet'),
        add: () => {
          if (!n.v) return;
          if (s.owned.indexOf(n.v.code) > -1) {
            this.flash(n.v.code + ' ' + T('alreadyInWallet', 'is already in your wallet — opening it now.'));
            this.setState({ view: 'vouchers' });
            return;
          }
          this.setState({ owned: s.owned.concat([n.v.code]) });
          this.flash(n.v.code + ' ' + T('addedWallet', 'added to your wallet.'));
        }
      }))
    });
  }
}


;return (typeof Component!=="undefined"&&Component)||undefined;
};
(window.__DC_LOGIC = window.__DC_LOGIC || {})["1emgk3n_5820"] = function (DCLogic, StreamableLogic, React) {

// One dropdown for the Admin and the agent portal: a button that opens a list.
// onChange receives { target: { value } }, the same shape a native <select> gives.
class Component extends DCLogic {
  state = { open: false, up: false, start: true };
  componentWillUnmount() { this.unbind(); }
  unbind() {
    if (!this._doc) return;
    document.removeEventListener('mousedown', this._doc, true);
    document.removeEventListener('touchstart', this._doc, true);
    window.removeEventListener('resize', this._shut);
    this._doc = null;
  }
  close(focus) {
    this.unbind();
    if (this.state.open) this.setState({ open: false });
    if (focus && this._wrap) { const b = this._wrap.querySelector('button'); if (b) b.focus(); }
  }
  openMenu(wrap) {
    if (!wrap) return;
    this._wrap = wrap;
    const r = wrap.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight;
    const n = (this.props.options || []).length, need = Math.min(300, n * 40 + 14);
    const below = H - r.bottom, up = below < need + 12 && r.top > below;
    const rtl = document.documentElement.getAttribute('dir') === 'rtl';
    const est = Math.max(r.width, Math.min(320, W - 24));
    const start = rtl ? r.right - est >= 8 : r.left + est <= W - 8;
    this.setState({ open: true, up: up, start: start }, () => {
      const list = this._wrap && this._wrap.querySelector('[role=listbox]');
      const sel = list && (list.querySelector('[aria-selected="true"]') || list.querySelector('[role=option]'));
      if (sel) { try { sel.focus({ preventScroll: true }); } catch (e) { sel.focus(); } if (sel.scrollIntoView) sel.scrollIntoView({ block: 'nearest' }); }
    });
    this.unbind();
    this._doc = (e) => { if (this._wrap && !this._wrap.contains(e.target)) this.close(false); };
    this._shut = () => this.close(false);
    document.addEventListener('mousedown', this._doc, true);
    document.addEventListener('touchstart', this._doc, true);
    window.addEventListener('resize', this._shut);
  }
  pick(v) {
    this.close(true);
    const f = this.props.onChange;
    if (typeof f === 'function' && String(v) !== String(this.props.value === undefined || this.props.value === null ? '' : this.props.value)) {
      f({ target: { value: v }, currentTarget: { value: v }, preventDefault() {}, stopPropagation() {} });
    }
  }
  onMenuKey(e) {
    const items = Array.prototype.slice.call(e.currentTarget.querySelectorAll('[role=option]'));
    const i = items.indexOf(document.activeElement);
    const go = (x) => { if (x) { e.preventDefault(); x.focus(); } };
    if (e.key === 'ArrowDown') go(items[i + 1] || items[0]);
    else if (e.key === 'ArrowUp') go(items[i - 1] || items[items.length - 1]);
    else if (e.key === 'Home') go(items[0]);
    else if (e.key === 'End') go(items[items.length - 1]);
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.close(true); }
    else if (e.key === 'Tab') this.close(false);
    else if (e.key && e.key.length === 1 && /\S/.test(e.key)) {
      // type to jump: the next option starting with that letter
      const ch = e.key.toLowerCase(), from = i + 1;
      const order = items.slice(from).concat(items.slice(0, from));
      go(order.filter((b) => b.textContent.trim().toLowerCase().indexOf(ch) === 0)[0]);
    }
  }
  renderVals() {
    const p = this.props, s = this.state;
    const opts = (p.options || []).map((o) => ({ value: String(o.value !== undefined ? o.value : (o.id !== undefined ? o.id : '')), label: o.label === undefined || o.label === null ? '' : String(o.label), sub: o.sub || '' }));
    const v = p.value === undefined || p.value === null ? '' : String(p.value);
    const cur = opts.filter((o) => o.value === v)[0];
    const sm = p.size === 'sm';
    const auto = p.width === 'auto';
    const rtl = typeof document !== 'undefined' && document.documentElement.getAttribute('dir') === 'rtl';
    const side = s.start ? (rtl ? 'right' : 'left') : (rtl ? 'left' : 'right');
    return {
      disp: auto ? 'inline-block' : 'block', width: auto ? 'auto' : (p.width || '100%'), minW: p.minWidth || '0', id: p.id || undefined,
      aria: p.label || (cur ? cur.label : (p.placeholder || '')),
      label: cur ? cur.label : (p.placeholder || (opts[0] ? opts[0].label : '')), labelFg: cur || !p.placeholder ? 'var(--text)' : 'var(--muted2)',
      sizer: auto ? opts.map((o) => o.label) : [],
      h: sm ? '40px' : '42px', fs: sm ? '13px' : '14px', fw: sm ? '600' : '500',
      bg: p.bg === 'card' ? 'var(--card)' : 'var(--bg-soft)',
      bd: s.open ? 'var(--brand)' : (p.bd || 'var(--line)'), ring: s.open ? '0 0 0 3px var(--brand-soft)' : 'none',
      chevFg: s.open ? 'var(--brand)' : 'var(--muted2)', rot: s.open ? '180deg' : '0deg',
      open: s.open, openStr: s.open ? 'true' : 'false',
      top: s.up ? 'auto' : 'calc(100% + 6px)', bottom: s.up ? 'calc(100% + 6px)' : 'auto',
      left: side === 'left' ? '0' : 'auto', right: side === 'right' ? '0' : 'auto', maxH: '300px',
      toggle: (e) => { if (this.state.open) this.close(false); else this.openMenu(e.currentTarget.parentElement); },
      onTrigKey: (e) => {
        if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !this.state.open) { e.preventDefault(); this.openMenu(e.currentTarget.parentElement); }
        else if (e.key === 'Escape' && this.state.open) { e.preventDefault(); this.close(true); }
      },
      onMenuKey: (e) => this.onMenuKey(e),
      noItems: !opts.length,
      items: opts.map((o) => {
        const on = o.value === v;
        return { label: o.label, sub: o.sub, hasSub: !!o.sub, sel: on ? 'true' : 'false', bg: on ? 'var(--brand-soft)' : 'transparent', fg: on ? 'var(--brand)' : 'var(--text)',
          fw: on ? '700' : '500', checkOp: on ? '1' : '0', pick: () => this.pick(o.value) };
      })
    };
  }
}

;return (typeof Component!=="undefined"&&Component)||undefined;
};
(window.__DC_LOGIC = window.__DC_LOGIC || {})["161w8yk_3973"] = function (DCLogic, StreamableLogic, React) {

// Page buttons under a table or a list: "Showing 11–20 of 68", rows per page, ‹ 1 2 … 7 ›.
// The parent keeps the page; onPage(index, event) and onSize(rows) report the reader's choice.
const PG_L = {
  en: { showing: 'Showing', of: 'of', rows: 'Rows per page', prev: 'Previous page', next: 'Next page', page: 'Page', nav: 'Pages' },
  ar: { showing: 'يُعرض', of: 'من', rows: 'عدد الصفوف', prev: 'الصفحة السابقة', next: 'الصفحة التالية', page: 'صفحة', nav: 'الصفحات' },
  es: { showing: 'Mostrando', of: 'de', rows: 'Filas por página', prev: 'Página anterior', next: 'Página siguiente', page: 'Página', nav: 'Páginas' },
  de: { showing: 'Zeige', of: 'von', rows: 'Zeilen pro Seite', prev: 'Vorherige Seite', next: 'Nächste Seite', page: 'Seite', nav: 'Seiten' },
  fr: { showing: 'Affichage', of: 'sur', rows: 'Lignes par page', prev: 'Page précédente', next: 'Page suivante', page: 'Page', nav: 'Pages' }
};
class Component extends DCLogic {
  renderVals() {
    const p = this.props;
    const lang = (typeof document !== 'undefined' && document.documentElement.getAttribute('lang')) || 'en';
    const L = PG_L[lang] || PG_L.en;
    const rtl = typeof document !== 'undefined' && document.documentElement.getAttribute('dir') === 'rtl';
    const total = Math.max(0, Number(p.total) || 0);
    const sizes = Array.isArray(p.sizes) && p.sizes.length ? p.sizes.map(Number) : [10, 25, 50];
    const size = Math.max(1, Number(p.size) || sizes[0]);
    const pages = Math.max(1, Math.ceil(total / size));
    const page = Math.min(Math.max(0, Number(p.page) || 0), pages - 1);
    const go = (n, e) => { const to = Math.min(Math.max(0, n), pages - 1); if (to !== page && typeof p.onPage === 'function') p.onPage(to, e); };
    // 1 … 4 5 6 … 12: the ends, the current page and its neighbours
    const want = {};
    [0, pages - 1, page - 1, page, page + 1].forEach((i) => { if (i >= 0 && i < pages) want[i] = 1; });
    if (page <= 2) [1, 2, 3].forEach((i) => { if (i < pages) want[i] = 1; });
    if (page >= pages - 3) [pages - 2, pages - 3, pages - 4].forEach((i) => { if (i >= 0) want[i] = 1; });
    const idx = Object.keys(want).map(Number).sort((a, b) => a - b);
    const nums = [];
    idx.forEach((i, k) => {
      if (k && i - idx[k - 1] > 1) nums.push({ gap: true, btn: false });
      const on = i === page;
      nums.push({ gap: false, btn: true, label: String(i + 1), cur: on ? 'page' : 'false', aria: L.page + ' ' + (i + 1),
        bd: on ? 'var(--brand)' : 'var(--line)', bg: on ? 'var(--brand)' : 'var(--card)', fg: on ? '#fff' : 'var(--text)', pick: (e) => go(i, e) });
    });
    const narrow = typeof window !== 'undefined' && window.innerWidth < 560;
    const from = total ? page * size + 1 : 0, to = Math.min(total, (page + 1) * size);
    const left = 'm15 18-6-6 6-6', right = 'm9 18 6-6-6-6';
    return {
      // every list with rows shows where the reader is; rows per page only once there is more than one page's worth
      show: total > 0,
      L: L, total: total.toLocaleString('en-US'), range: from.toLocaleString('en-US') + '–' + to.toLocaleString('en-US'),
      pad: p.flush ? '12px 0 0' : '12px 16px', line: p.flush ? '0' : '1px solid var(--line)', bg: p.flush ? 'transparent' : 'var(--card)',
      hasSizes: typeof p.onSize === 'function' && total > sizes[0], sizeStr: String(size), sizeOpts: sizes.map((n) => ({ value: String(n), label: String(n) })),
      onSizeSel: (e) => { const n = Number(e.target.value); if (n && typeof p.onSize === 'function') p.onSize(n); },
      compact: narrow, wide: !narrow, nums: nums, pageOf: (page + 1) + ' / ' + pages,
      prevPath: rtl ? right : left, nextPath: rtl ? left : right,
      prevOff: page === 0, prevOp: page === 0 ? '.4' : '1', prevCur: page === 0 ? 'default' : 'pointer', prev: (e) => go(page - 1, e),
      nextOff: page >= pages - 1, nextOp: page >= pages - 1 ? '.4' : '1', nextCur: page >= pages - 1 ? 'default' : 'pointer', next: (e) => go(page + 1, e)
    };
  }
}

;return (typeof Component!=="undefined"&&Component)||undefined;
};
