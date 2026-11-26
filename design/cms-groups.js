// Admin → Settings → Website & pages: which page each Website or App text belongs to, and the
// names shown for lists and their fields. Keys are the ones in tour-strings.js
// (Website), tour-places.js (the "Important places" section, prefixed pu_), tour-deals.js
// (the deals, prefixed dt_) and app-strings.js (App).

// Website texts, in menu order. The first rule a key matches decides its page.
export const SITE_RULES = [
  ['wgSlots', /^slot/],
  ['wgHeader', /^(banner$|nav[A-Z]|bookNow$|bookThis$|viewProgram$|signInNav$|staffLogin$|myProfile$)/],
  ['wgHome', /^(hero|browsePrograms$|orCall$|rated$|trusted$|apple$|trustpilot$|play$|learnMore$|why|aboutUs$|quote|featured|viewAll$|how[A-Z]|cta[A-Z]|talkToUs$|pillars$|stats$|steps$)/],
  ['wgPlaces', /^pu_/],
  ['wgDeals', /^dt_/],
  ['wgDest', /^(dest[A-Z]|programsIn$)/],
  ['wgCurrency', /^(resident|id[A-Z]|egpNote$|verifyToUnlock$|cancelWord$)/],
  ['wgPrograms', /^(programs|whatKind$|price|everythingNote$|anyPrice$|programmesWord$|filter|anyRating$|allEgypt$|clearFilters$|results|noResults|fromPrice$|perPerson$|depositLine$|reviewsWord$|overview$|highlights$|whatsIncluded$|dayByDay$|backToPrograms$|duration$|startsIn$|tripType$|rating$|routeWord$|sort)/],
  ['wgTrack', /^(track|st(Booked|Confirmed|Guide|Active|Done)$|payBalance$|guide(Call|Msg)$|watchClip$|clipOf$|photosOf$|meet[A-Z]|backToTrips$|durLabel$|arriveLabel$|myTrips|trip(Upcoming|Past)$|feat[A-Z]|bookNewTrip$)/],
  ['wgAbout', /^(about(Kicker|Title|Body)$|story|guides(Kicker|Title)?$|values$)/],
  ['wgCareers', /^(careers|openRoles$|perks$|jobs$)/],
  ['wgJournal', /^(blog|allPosts$|read10$|post|share$|copyLink$|reads$)/],
  ['wgFaq', /^faq/],
  ['wgContact', /^(contact|phoneLabelShort$|studio|nameLabel$|namePh$|msg|sendMsg$|sent[A-Z]|sendAnother$|errName$|errMsg$)/],
  ['wgFooter', /^(footer|company$|resources$|newsletter|join$|copyright$|licenses$|privacy$|terms$)/],
  ['wgNotFound', /^(nf[A-Z]|backHome$)/],
  ['wgStyle', /^(sg[A-Z]|h[1-4]$|bodyDemo$|kickerDemo$|primary$|solid$|outline$|textLink$|field(Default|Error)$|swatches$)/],
  ['wgBookForm', /^(book(Kicker|Title|Body)$|step[A-Z]|emailLabel$|emailPh$|phoneLabel$|phonePh$|phoneHint$|sendCodes$|verifyTitle$|verifyBody$|emailCodeLabel$|phoneCodeLabel$|resendBoth$|codesResent$|passTitle$|passLabel$|pass2Label$|pw[A-Z]|createAccount$|done[A-Z]|continueBooking$|bookingFor$|pick[A-Z]|backStep$|err(EmailReq|EmailBad|PhoneReq|PhoneBad|Code|PassShort|PassWeak|PassMatch)$)/],
  ['wgWidgets', /^(cw|aw)[A-Z]/],
  ['wgAccount', /./]
];
export const SITE_ORDER = ['wgHeader', 'wgHome', 'wgPlaces', 'wgDeals', 'wgPrograms', 'wgCurrency', 'wgDest', 'wgBookForm', 'wgAccount', 'wgTrack', 'wgAbout', 'wgCareers', 'wgJournal', 'wgFaq', 'wgContact', 'wgWidgets', 'wgFooter', 'wgNotFound', 'wgStyle', 'wgSlots'];
// Not text: the page direction.
export const SKIP = ['dir'];

export function siteGroupOf(key) {
  for (let i = 0; i < SITE_RULES.length; i++) if (SITE_RULES[i][1].test(key)) return SITE_RULES[i][0];
  return 'wgAccount';
}

// App texts follow the order of the screens: a key belongs to the page of the
// last anchor at or before it.
export const APP_ANCHORS = [
  ['noTripsTitle', 'agDash'], ['allEgypt', 'agTrips'], ['s1', 'agBuilder'], ['voucherDiscount', 'agVouchers'],
  ['setWallet', 'agSettings'], ['fName', 'agProfile'], ['upToN', 'agNotices'], ['navVouchers', 'agVouchers'],
  ['walletNote', 'agWallet'], ['tierMap', 'agLoyalty'], ['plannerName', 'agMessages'], ['dtD', 'agVouchers'],
  ['orAnyAmount', 'agWallet'], ['yourDetails', 'agProfile'], ['everything', 'agTrips'], ['residentRate', 'agResident'],
  ['showMore', 'agDash'], ['favTitle', 'agFav'], ['ratingWord', 'agReviews'], ['paxTitle', 'agCheckout'],
  ['checkout', 'agCheckout'], ['editBooking', 'agChange'], ['gPlacesIn', 'agBuilder'], ['otherTrips', 'agTrack'],
  // the details sheets behind the dashboard cards
  ['adKicker', 'agDash'],
  // a trip picked before signing in, waiting in My trips for payment
  ['heldKicker', 'agTrips'],
  // Messages: voice and translation
  ['vkSettings', 'agMessages']
];
export const APP_ORDER = ['agDash', 'agTrips', 'agTrack', 'agBuilder', 'agCheckout', 'agChange', 'agWallet', 'agVouchers', 'agLoyalty', 'agMessages', 'agReviews', 'agFav', 'agProfile', 'agSettings', 'agResident', 'agNotices'];

export function appGroups(keys) {
  const out = {};
  let g = APP_ANCHORS[0][1];
  const at = {};
  APP_ANCHORS.forEach((a) => { at[a[0]] = a[1]; });
  keys.forEach((k) => { if (at[k]) g = at[k]; out[k] = g; });
  return out;
}

// Booking page texts, in the order of the steps (same rule as the App: the page of
// the last anchor at or before a key). The departure dates are data, not text.
export const BOOK_ANCHORS = [['navSearch', 'bgFrame'], ['appTitle', 'bgSearch'], ['backResults', 'bgFlow'], ['payDeposit', 'bgPay'],
  ['confirmed', 'bgDone'], ['summary', 'bgPay'], ['copyright', 'bgFrame']];
export const BOOK_ORDER = ['bgSearch', 'bgFlow', 'bgPay', 'bgDone', 'bgFrame'];
export const BOOK_SKIP = ['dates'];
// Checkout texts (pay-strings.js), by screen.
export const PAY_ANCHORS = [['ckChoose', 'pgChoose'], ['ckIpaLabel', 'pgInsta'], ['ckCardName', 'pgCard'], ['ckProvider', 'pgWallet'],
  ['ckFawryHow', 'pgFawry'], ['ckBusy', 'pgChoose'], ['ck3dsTitle', 'pgCard'], ['ckCollectTitle', 'pgInsta'], ['ckConfirmIn', 'pgWallet'],
  ['ckFawryKicker', 'pgFawry'], ['ckFailKicker', 'pgFail'], ['ckDemo', 'pgChoose']];
export const PAY_ORDER = ['pgChoose', 'pgInsta', 'pgCard', 'pgWallet', 'pgFawry', 'pgFail'];
export function anchorGroups(keys, anchors) {
  const out = {}, at = {};
  let g = anchors[0][1];
  anchors.forEach((a) => { at[a[0]] = a[1]; });
  keys.forEach((k) => { if (at[k]) g = at[k]; out[k] = g; });
  return out;
}
// Lists on the Website, with the name of each field.
export const LIST_NAMES = {
  pillars: ['Home · three pillars', 'الرئيسية · الركائز الثلاث'],
  whyPoints: ['Home · why points', 'الرئيسية · نقاط لماذا نحن'],
  stats: ['Home · numbers', 'الرئيسية · الأرقام'],
  steps: ['Home · how it works', 'الرئيسية · كيف يعمل'],
  postTitles: ['Journal · article titles', 'المدونة · عناوين المقالات'],
  reads: ['Journal · further reading', 'المدونة · قراءات أخرى'],
  values: ['About · values', 'من نحن · القيم'],
  guides: ['About · guides', 'من نحن · المرشدون'],
  perks: ['Careers · perks', 'الوظائف · المزايا'],
  jobs: ['Careers · open roles', 'الوظائف · الوظائف المتاحة'],
  faqs: ['FAQ · questions', 'الأسئلة · الأسئلة والأجوبة'],
  swatches: ['Style guide · colours', 'دليل التصميم · الألوان']
};
export const FIELD_NAMES = {
  title: ['Title', 'العنوان'], body: ['Text', 'النص'], lead: ['Lead', 'البداية'], rest: ['Rest', 'التكملة'],
  n: ['Number', 'الرقم'], label: ['Label', 'التسمية'], num: ['Step', 'الخطوة'], q: ['Question', 'السؤال'], a: ['Answer', 'الجواب'],
  name: ['Name', 'الاسم'], role: ['Role', 'الدور'], team: ['Team', 'الفريق'], place: ['Place', 'المكان'], type: ['Type', 'النوع'],
  hex: ['Colour', 'اللون'], _: ['Text', 'النص']
};

// "heroKicker" → "Hero kicker"; "pu_title" → "Title"; "dt_dealsTitle" → "Deals title".
const CK_WORDS = { sub: 'note', ph: 'placeholder', err: 'error', num: 'number', ipa: 'InstaPay address', gen: 'generate', egp: 'pounds',
  cvv: 'CVV', otp: 'one-time code', '3ds': '3-D Secure', insta: 'InstaPay', sms: 'SMS', pin: 'PIN' };
export function labelOf(key) {
  // Checkout keys: "ckCardName" → "Card name"; "ckWhyFundsT" → "Why funds · title".
  const why = /^ckWhy([A-Z][a-z]+)([TB])$/.exec(String(key));
  if (why) return 'Why ' + (CK_WORDS[why[1].toLowerCase()] || why[1].toLowerCase()) + ' · ' + (why[2] === 'T' ? 'title' : 'text');
  const k = String(key).replace(/^(pu|dt)_/, '').replace(/^ck(?=[A-Z0-9])/, '');
  let words = k.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/([a-z]{2,})([0-9]+)/g, '$1 $2').toLowerCase();
  if (/^ck(?=[A-Z0-9])/.test(String(key))) words = words.split(' ').map((w) => CK_WORDS[w] || w).join(' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}
