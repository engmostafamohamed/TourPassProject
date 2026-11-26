(window.__DC_LOGIC = window.__DC_LOGIC || {})["12bohv_64815"] = function (DCLogic, StreamableLogic, React) {

const T = {
  en: {
    navSearch: 'Find a trip', navSite: 'Main site',
    signIn: 'Sign in', createAccount: 'Create account', hello: 'Welcome back', signOut: 'Sign out',
    appTitle: 'Book your trip in Egypt', appSub: 'One operator, prices on the front, 20% confirms the seat',
    tabFind: 'Find a trip', tabRef: 'My booking',
    fCity: 'City', fType: 'Kind of trip', fSearch: 'Search by name or place',
    searchBtn: 'Search', noneFit: 'Nothing quite fits?', askUs: 'Ask us to build it',
    refLabel: 'Booking reference', lookupBtn: 'Find booking',
    refHint: 'Six digits and two letters, from your confirmation email.',
    refErr: 'Use the format TP-0000-XX.', refNone: 'No booking found with that reference.',
    popular: 'Popular right now',
    newSearch: '← New search', clearAll: 'Clear filters',
    noHits: 'Nothing matches that combination.', noHitsBody: 'Try another city, or widen the kind of trip.',
    perPerson: 'per person', select: 'Select',
    backResults: '← Back to results',
    stepDate: 'Date', stepWho: 'Traveller', stepPay: 'Deposit', stepDone: 'Confirmed',
    pickDate: 'Choose a departure', travellers: 'Travellers', continue: 'Continue', back: 'Back',
    seatsLeft: 'seats left', filling: 'filling fast', open: 'good availability',
    leadTraveller: 'Lead traveller', fullName: 'Full name', namePh: 'Sarah Whitfield',
    email: 'Email', phone: 'Egyptian mobile',
    phoneHint: 'Starts 010, 011, 012 or 015 — your driver calls this number.',
    errName: 'Please enter the lead traveller name.',
    errEmail: 'A valid email address is required.',
    errPhone: 'Egyptian mobiles are 10 digits starting 10, 11, 12 or 15.',
    payDeposit: 'Pay the deposit', agree: 'I accept the booking terms and the free-cancellation window of 24 hours before departure.',
    agreeErr: 'Please accept the terms to continue.',
    mBank: 'Bank transfer', mBankSub: 'Confirmed within one working day',
    confirmed: 'Booking confirmed.', confirmedBody: 'Your itinerary and your guide\u2019s number are on the way by email and SMS. The balance is due 48 hours before departure.',
    paidToday: 'Paid today', bookAnother: 'Book another trip',
    summary: 'Your booking', date: 'Departure', total: 'Total', dueToday: 'Due today',
    promoAsk: 'Have a promo code?', promoPh: 'Promo code', promoApply: 'Apply', promoBad: 'That code is not valid.', promoLabel: 'Promo',
    promoRemove: 'Remove', promoFromLink: 'From your agent\u2019s link', promoFromCode: 'Agent code',
    waOpt: 'Send me offers and trip news on WhatsApp', waOptNote: 'Optional. Reply STOP, or tap "Stop offers", to stop them at any time.',
    customize: 'Customise your trip', customizeSub: 'Choose your vehicle and add what makes the trip yours. Your booking updates as you go.',
    adVehicle: 'Vehicle', adIncluded: 'Included', adPer: { person: 'per traveller', booking: 'per booking', day: 'per day', personday: 'per traveller per day', personnight: 'per traveller per night', night: 'per night' },
    adFor: 'For', adNight: 'Night', adSeats: '{n} seats left', adFull: 'Full', addonsTitle: 'Add-ons', vcLabel: 'Voucher',
    vcNotFit: 'This voucher is for {x}, which this trip does not include.', vcOk: 'Added to your trip.',
    rtSub: 'Everything on this route is already in your price. Change a hotel, take out what you will skip, or add experiences along the way. Your total updates as you go.',
    rtTrip: 'The whole trip', rtTripSub: 'From the first day to the last', rtIncluded: 'Included', rtAddHere: 'Add along the way', rtMore: 'More for this trip', rtAddTrip: 'Add to the whole trip',
    rtRemove: 'Remove', rtUndo: 'Undo', rtRemoved: 'Removed', rtAlways: 'Always included', rtNotNeeded: 'Not needed',
    rtNights: 'Extra nights here', rtNightsNote: '{x} a night for your group at {h}', rtLess: 'One night less', rtMoreN: 'One more night',
    rtChange1: '1 change', rtChangeN: '{n} changes', rtReset: 'Back to the original route', rtYours: 'Your changes',
    rtDay1: 'Day {a}', rtDayN: 'Days {a}–{b}', rtNight1: '1 night', rtNightN: '{n} nights', rtNoNight: 'no overnight',
    rtInc: '{n} included', rtOpt: '{n} to add', rtStopN: 'Stop {n}', rtShow: 'Show the day', rtHide: 'Hide the day',
    rtUpg: 'Upgrade: ', rtXn: 'Extra nights: ', rtRm: 'Removed: ', rtTo: 'Changed to: ', rtInstead: 'instead of {x}',
    rtG: { hotel: 'Hotel', cruise: 'Cabin on the boat', move: 'Getting there', guide: 'Guide', meal: 'Meals', car: 'Vehicle', other: 'Option' },
    copyright: '© 2026 TourPass · Licence 4127', help: 'Help', contact: 'Contact',
    dates: [
      { label: '14 October 2026', sub: '6 seats left', hot: true },
      { label: '28 October 2026', sub: 'good availability', hot: false },
      { label: '11 November 2026', sub: 'good availability', hot: false },
      { label: '2 December 2026', sub: '3 seats left', hot: true }
    ]
  },
  ar: {
    navSearch: 'ابحث عن رحلة', navSite: 'الموقع الرئيسي',
    signIn: 'تسجيل الدخول', createAccount: 'إنشاء حساب', hello: 'أهلًا بك', signOut: 'خروج',
    appTitle: 'احجز رحلتك في مصر', appSub: 'مشغّل واحد، أسعار معلنة، و٢٠٪ تؤكد المقعد',
    tabFind: 'ابحث عن رحلة', tabRef: 'حجزي',
    fCity: 'المدينة', fType: 'نوع الرحلة', fSearch: 'ابحث بالاسم أو المكان',
    searchBtn: 'بحث', noneFit: 'لا يوجد ما يناسبك تمامًا؟', askUs: 'اطلب منا تصميمها',
    refLabel: 'رقم الحجز', lookupBtn: 'ابحث عن الحجز',
    refHint: 'ستة أرقام وحرفان، من بريد التأكيد.',
    refErr: 'استخدم الصيغة TP-0000-XX.', refNone: 'لا يوجد حجز بهذا الرقم.',
    popular: 'الأكثر طلبًا الآن',
    newSearch: '→ بحث جديد', clearAll: 'مسح التصفية',
    noHits: 'لا يوجد ما يطابق هذا الاختيار.', noHitsBody: 'جرّب مدينة أخرى أو وسّع نوع الرحلة.',
    perPerson: 'للفرد', select: 'اختر',
    backResults: '→ العودة إلى النتائج',
    stepDate: 'التاريخ', stepWho: 'المسافر', stepPay: 'الدفعة', stepDone: 'تأكيد',
    pickDate: 'اختر موعد المغادرة', travellers: 'عدد المسافرين', continue: 'متابعة', back: 'رجوع',
    seatsLeft: 'مقاعد متبقية', filling: 'تمتلئ سريعًا', open: 'أماكن متاحة',
    leadTraveller: 'المسافر الرئيسي', fullName: 'الاسم الكامل', namePh: 'سارة ويتفيلد',
    email: 'البريد الإلكتروني', phone: 'موبايل مصري',
    phoneHint: 'يبدأ بـ ٠١٠ أو ٠١١ أو ٠١٢ أو ٠١٥ — السائق يتصل بهذا الرقم.',
    errName: 'من فضلك أدخل اسم المسافر الرئيسي.',
    errEmail: 'مطلوب بريد إلكتروني صحيح.',
    errPhone: 'الرقم المصري عشرة أرقام ويبدأ بـ ١٠ أو ١١ أو ١٢ أو ١٥.',
    payDeposit: 'ادفع الدفعة المقدمة', agree: 'أوافق على شروط الحجز وعلى مهلة الإلغاء المجاني قبل الانطلاق بأربع وعشرين ساعة.',
    agreeErr: 'من فضلك وافق على الشروط للمتابعة.',
    mBank: 'تحويل بنكي', mBankSub: 'يُؤكَّد خلال يوم عمل واحد',
    confirmed: 'تم تأكيد الحجز.', confirmedBody: 'برنامجك ورقم مرشدك في الطريق إليك بالبريد والرسائل النصية. والباقي يُدفع قبل الانطلاق بثمانٍ وأربعين ساعة.',
    paidToday: 'المدفوع اليوم', bookAnother: 'احجز رحلة أخرى',
    summary: 'حجزك', date: 'المغادرة', total: 'الإجمالي', dueToday: 'المستحق اليوم',
    promoAsk: 'لديك كود خصم؟', promoPh: 'كود الخصم', promoApply: 'تطبيق', promoBad: 'هذا الكود غير صالح.', promoLabel: 'كود الخصم',
    promoRemove: 'إزالة', promoFromLink: 'من رابط الوكيل', promoFromCode: 'كود وكيل',
    waOpt: 'أرسلوا لي العروض وأخبار الرحلات على واتساب', waOptNote: 'اختياري. أرسل «إيقاف» أو اضغط «إيقاف العروض» لإيقافها في أي وقت.',
    customize: 'خصّص رحلتك', customizeSub: 'اختر سيارتك وأضف ما يجعل الرحلة على ذوقك، ويتحدث حجزك أولًا بأول.',
    adVehicle: 'المركبة', adIncluded: 'مشمولة', adPer: { person: 'لكل مسافر', booking: 'لكل حجز', day: 'لكل يوم', personday: 'لكل مسافر في اليوم', personnight: 'لكل مسافر في الليلة', night: 'لكل ليلة' },
    adFor: 'لـ', adNight: 'الليلة', adSeats: '{n} مقعد متبقٍ', adFull: 'مكتملة', addonsTitle: 'الإضافات', vcLabel: 'قسيمة',
    vcNotFit: 'هذه القسيمة خاصة بـ{x}، وهي غير متاحة في هذه الرحلة.', vcOk: 'أُضيفت إلى رحلتك.',
    rtSub: 'كل ما في هذا المسار مشمول في سعرك. غيّر الفندق، أو احذف ما لن تحتاجه، أو أضف تجارب على الطريق، ويتحدث الإجمالي أولًا بأول.',
    rtTrip: 'طوال الرحلة', rtTripSub: 'من أول يوم إلى آخر يوم', rtIncluded: 'مشمول', rtAddHere: 'أضف على الطريق', rtMore: 'المزيد لهذه الرحلة', rtAddTrip: 'أضف إلى الرحلة كلها',
    rtRemove: 'حذف', rtUndo: 'تراجع', rtRemoved: 'محذوف', rtAlways: 'مشمول دائمًا', rtNotNeeded: 'لا أحتاجه',
    rtNights: 'ليالٍ إضافية هنا', rtNightsNote: '{x} لليلة لمجموعتك في {h}', rtLess: 'ليلة أقل', rtMoreN: 'ليلة أخرى',
    rtChange1: 'تعديل واحد', rtChangeN: '{n} تعديلات', rtReset: 'العودة إلى المسار الأصلي', rtYours: 'تعديلاتك',
    rtDay1: 'اليوم {a}', rtDayN: 'الأيام {a}–{b}', rtNight1: 'ليلة واحدة', rtNightN: '{n} ليالٍ', rtNoNight: 'بدون مبيت',
    rtInc: '{n} مشمول', rtOpt: '{n} للإضافة', rtStopN: 'المحطة {n}', rtShow: 'اعرض اليوم', rtHide: 'أخفِ اليوم',
    rtUpg: 'ترقية: ', rtXn: 'ليالٍ إضافية: ', rtRm: 'حذف: ', rtTo: 'تغيير إلى: ', rtInstead: 'بدل {x}',
    rtG: { hotel: 'الفندق', cruise: 'الكابينة على الباخرة', move: 'وسيلة الانتقال', guide: 'المرشد', meal: 'الوجبات', car: 'المركبة', other: 'الخيار' },
    copyright: '© ٢٠٢٦ تور باس · ترخيص ٤١٢٧', help: 'المساعدة', contact: 'اتصل بنا',
    dates: [
      { label: '١٤ أكتوبر ٢٠٢٦', sub: '٦ مقاعد متبقية', hot: true },
      { label: '٢٨ أكتوبر ٢٠٢٦', sub: 'أماكن متاحة', hot: false },
      { label: '١١ نوفمبر ٢٠٢٦', sub: 'أماكن متاحة', hot: false },
      { label: '٢ ديسمبر ٢٠٢٦', sub: '٣ مقاعد متبقية', hot: true }
    ]
  }
};

// The departures offered on the date step (their labels are in T.*.dates).
const BOOK_DATES = ['2026-10-14', '2026-10-28', '2026-11-11', '2026-12-02'];
// Departures, seats and prices come from the programme (Admin → Programmes → the editor) through
// TPData.progx: the next open dates with the seats left, children, infants, a single room, the
// season and group price, and the programme's own deposit and when the rest is due.
const PX_L = {
  en: { wd: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], full: 'Full', guar: 'Guaranteed departure', few: 'Only {n} seats left', good: 'Good availability', none: 'No departure is open for booking right now. Ask us for a date.',
    reqTitle: 'Pick the date you want', reqNote: 'This trip runs on request: we confirm the date with you before your deposit is taken.', reqErr: 'Pick a date.',
    adults: 'Adults', kids: 'Children ({a}–{b})', infants: 'Babies under {a}', infFree: 'free, on a lap', singles: 'Single rooms', singleEach: '+{x} each',
    minErr: 'This trip needs at least {n} travellers.', fullErr: 'That date is full. Pick another one.', maxNote: 'Up to {n} travellers per booking.',
    kidLine: '{n} × child', singleLine: 'Single rooms × {n}', adultWord: '{n} adult', adultsWord: '{n} adults', kidWord: '{n} child', kidsWord: '{n} children', infWord: '{n} baby', infsWord: '{n} babies',
    wlTitle: 'This date is full: join the waitlist', wlNote: 'We tell you as soon as a seat opens up. Nothing is charged.', wlName: 'Your name', wlContact: 'WhatsApp number or e-mail', wlPax: 'Travellers', wlJoin: 'Join the waitlist', wlDone: 'You are on the waitlist for {d}. We will be in touch.', wlErr: 'Add your name and a phone number or e-mail.', wlTag: 'Join the waitlist',
    balDue: 'due {n} days before departure', balDue0: 'due on departure day', season: 'Season price', group: 'Group price −{p}%' },
  ar: { wd: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'], full: 'مكتمل', guar: 'خروج مؤكد', few: 'المقاعد المتبقية: {n} فقط', good: 'أماكن متاحة', none: 'لا يوجد موعد مفتوح للحجز الآن. اطلب منا موعدًا.',
    reqTitle: 'اختر التاريخ الذي تريده', reqNote: 'هذه الرحلة عند الطلب: نؤكد معك التاريخ قبل خصم العربون.', reqErr: 'اختر تاريخًا.',
    adults: 'البالغون', kids: 'الأطفال ({a}–{b})', infants: 'الرضّع أقل من {a}', infFree: 'مجانًا وبدون مقعد', singles: 'غرف مفردة', singleEach: '+{x} للغرفة',
    minErr: 'هذه الرحلة تحتاج {n} مسافرين على الأقل.', fullErr: 'هذا الموعد مكتمل. اختر موعدًا آخر.', maxNote: 'حتى {n} مسافرين في الحجز الواحد.',
    kidLine: '{n} × طفل', singleLine: 'غرف مفردة × {n}', adultWord: '{n} بالغ', adultsWord: '{n} بالغين', kidWord: '{n} طفل', kidsWord: '{n} أطفال', infWord: '{n} رضيع', infsWord: '{n} رضّع',
    wlTitle: 'هذا الموعد مكتمل: انضم لقائمة الانتظار', wlNote: 'نبلغك فور توفر مكان. لن يُخصم أي مبلغ.', wlName: 'اسمك', wlContact: 'رقم واتساب أو بريد إلكتروني', wlPax: 'عدد المسافرين', wlJoin: 'انضم لقائمة الانتظار', wlDone: 'أنت في قائمة الانتظار لموعد {d}. سنتواصل معك.', wlErr: 'أضف اسمك ورقم هاتف أو بريدًا إلكترونيًا.', wlTag: 'انضم للانتظار',
    balDue: 'يُدفع قبل الخروج بـ {n} أيام', balDue0: 'يُدفع يوم الخروج', season: 'سعر الموسم', group: 'سعر المجموعة −{p}٪' }
};

class Component extends DCLogic {
  state = {
    lang: 'en', view: 'search', tab: 'find', signedIn: !!(window.TPData && window.TPData.session()),
    city: 'all', ptype: 'all', q: '', ref: '', refErr: '',
    sel: null, step: 1, dateIx: 0, pax: 2, kids: 0, inf: 0, singles: 0, reqDate: '', dateErr: '', waitD: '', wlName: '', wlContact: '', wlPax: 2, wlErr: '', wlDone: '', method: '', agree: false, promo: '', promoOn: '', promoOff: false, promoErr: '', promoOpen: false,
    adSel: {}, adChoice: {}, vcOn: '', waOpt: false, cz: {}, czPid: '', rtOpen: {},
    ckStage: 'form', ipa: '', cname: '', cnum: '', mm: '', yy: '', cvc: '', cardPick: '', saveCard: true, mw: '', otp: '', pin: '', sms: '', mwMode: 'app',
    ckErr: {}, failWhy: '', ckPickOther: false, collectEnd: 0, resendAt: 0, resent: false, approved: false, fawry: null, copied: false, smsSent: false,
    pk: null, ps: null, mo: null, rv: null,
    name: '', email: '', phone: '', err: {}, bookingRef: '',
    data: null
  };

  componentDidMount() {
    // once the page moves, the toolbar (which stays at the top on wider screens) gets a soft shadow
    this._onScrollHdr = () => { const past = (window.scrollY || window.pageYOffset || 0) > 4; if (past !== this._past) { this._past = past; if (past) document.documentElement.setAttribute('data-tp-scrolled', ''); else document.documentElement.removeAttribute('data-tp-scrolled'); } };
    window.addEventListener('scroll', this._onScrollHdr, { passive: true });
    this._onScrollHdr();
    if (window.TPData) {
      // The Admin changed the data (here or on another device): redraw with it in
      // place, so a visitor keeps their scroll position and anything typed. A change
      // of who is signed in reloads.
      this._sess = JSON.stringify(window.TPData.session() || null);
      this._offStore = window.TPData.onChange((external) => {
        const sess = JSON.stringify(window.TPData.session() || null);
        if (!external) { this._sess = sess; return; }
        if (sess !== this._sess) { window.location.reload(); return; }
        clearTimeout(this._refreshT);
        this._refreshT = setTimeout(() => this.refreshData(), 300);
      });
    }
    Promise.all([import('./tour-data.js'), import('./tour-deals.js'), import('./pay-kit.js'), import('./pay-strings.js'), import('./tour-money.js'), import('./tour-places.js'), import('./route-view.js')])
      .then(([d, g, pk, ps, mo, pl, rv]) => this.setState({ pk: pk, ps: ps, mo: mo, rv: rv, data: { CITIES: d.CITIES, TYPES: d.TYPES, PROGRAMS: d.PROGRAMS, DEALS: g.DEALS, PLACES: pl.PLACES || [] } }));
    this._onHash = () => {
      const raw = (window.location.hash || '').replace(/^#\/?/, '');
      const parts = raw.split('/');
      const v = parts[0] || 'search';
      const next = { view: ['search', 'results', 'flow'].indexOf(v) > -1 ? v : 'search' };
      if (v === 'flow' && parts[1]) { next.sel = parts[1]; next.step = 1; }
      this.ckClear();
      next.ckStage = 'form'; next.approved = false; next.ckPickOther = false;
      this.setState(next);
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', this._onHash);
    let saved = null;
    try { saved = window.localStorage.getItem('tp-lang'); } catch (e) {}
    if (saved === 'ar') this.setState({ lang: 'ar' });
    // a first visit opens in the language chosen in Admin → Settings
    else if (!saved && window.TPData) window.TPData.ready().then(() => { const S = window.TPData.settings() || {}; if (S.defLang === 'ar' && this.state.lang !== 'ar') this.setState({ lang: 'ar' }); }, () => {});
    if (window.location.hash) this._onHash();
  }

  componentWillUnmount() { this.ckClear(); window.removeEventListener('hashchange', this._onHash); window.removeEventListener('scroll', this._onScrollHdr); document.documentElement.removeAttribute('data-tp-scrolled'); if (this._offStore) this._offStore(); }

  // Deposit and payment methods follow Admin → Settings.
  // The newest programmes and deals, without a reload.
  refreshData() {
    Promise.all([import('./tour-data.js'), import('./tour-deals.js'), import('./tour-places.js')])
      .then(([d, g, pl]) => this.setState({ data: { CITIES: d.CITIES, TYPES: d.TYPES, PROGRAMS: d.PROGRAMS, DEALS: g.DEALS, PLACES: pl.PLACES || [] } }));
  }
  depositPct() { const st = window.TPData && window.TPData.settings(); return st && st.depositPct > 0 ? st.depositPct : 20; }
  methodOn(id) { const st = window.TPData && window.TPData.settings(); return !st || !st.methods || st.methods[id] !== false; }


  // ================= checkout =================
  // c: what renderVals worked out (programme, prices, traveller); kept for the timers.
  checkout(c) {
    const s = this.state, K = s.pk, ar = c.ar, L = c.L;
    const pt = (window.TPData && window.TPData.db() && window.TPData.db().payText) || {};
    const P = s.ps ? Object.assign({}, ar ? s.ps.BASE_PAY_AR : s.ps.BASE_PAY_EN, pt[ar ? 'ar' : 'en'] || {}) : {};
    if (!K) return { P: P, methods: [], others: [], form: true };
    const on = (id) => this.methodOn(id);
    const tiers = K.ORDER.filter(on);
    const others = ['bank'].filter(on);
    const method = (tiers.concat(others).indexOf(s.method) > -1) ? s.method : (tiers[0] || others[0] || 'card');
    const local = K.LOCAL.indexOf(method) > -1;
    // Local ways to pay charge pounds at the tourist rate: "EGP 20,310" / "20,310 ج.م".
    const egp = (usd) => {
      const v = Math.round((s.mo ? s.mo.convert(usd, 'egp', false) : usd * 48.6) / 10) * 10;
      return ar ? v.toLocaleString('en-US') + ' ج.م' : 'EGP ' + v.toLocaleString('en-US');
    };
    const amount = local ? egp(c.deposit) : this.money(c.deposit);
    this._ck = Object.assign({}, c, { method: method, amount: amount, P: P });
    const meta = {
      instapay: { label: P.ckInsta, sub: P.ckInstaSub, tag: P.ckFast },
      card: { label: P.ckCard, sub: P.ckCardSub, marks: K.BRANDS.map((b) => ({ label: b.label })) },
      mwallet: { label: P.ckWallet, sub: P.ckWalletSub },
      fawry: { label: P.ckFawry, sub: P.ckFawrySub },
      bank: { label: L.mBank, sub: L.mBankSub }
    };
    const tile = (id) => Object.assign({
      label: meta[id].label, sub: meta[id].sub, on: method === id, hasTag: !!meta[id].tag, tag: meta[id].tag || '',
      hasMarks: !!(meta[id].marks && meta[id].marks.length), marks: meta[id].marks || [],
      pick: () => this.setState({ method: id, ckErr: {}, ckPickOther: false })
    }, c.dot(method === id));
    const er = s.ckErr || {};
    const bad = (k) => (er[k] ? '#C0392B' : '#DDE1E6');
    const clearErr = (k) => Object.assign({}, er, { [k]: '' });
    const brand = K.cardBrand(s.cnum);
    const brandLabel = (K.BRANDS.filter((b) => b.id === brand)[0] || { label: '' }).label;
    // Saved cards (tokens) of the signed-in traveller: the first is ready with its CVV, or a new card.
    const brandOf = (id) => (K.BRANDS.filter((b) => b.id === id)[0] || { label: String(id || '').toUpperCase() }).label;
    const sess = window.TPData && window.TPData.session();
    const trusted = !!(sess && sess.how !== 'booking');
    const saved = ((trusted && c.me && c.me.cards) || []).filter((x) => x && x.id && x.last4);
    const pickId = s.cardPick === 'new' || !saved.length ? 'new' : (saved.some((x) => x.id === s.cardPick) ? s.cardPick : saved[0].id);
    const savedCard = method === 'card' && pickId !== 'new' ? saved.filter((x) => x.id === pickId)[0] : null;
    this._ck.savedCard = savedCard;
    const shownBrand = savedCard ? brandOf(savedCard.brand) : brandLabel;
    const shownMask = savedCard ? '•••• ' + savedCard.last4 : K.mask(s.cnum);
    const wal = K.walletOf(s.mw);
    const wNum = K.walletNumber(s.mw);
    const left = Math.max(0, Math.ceil(((s.collectEnd || 0) - Date.now()) / 1000));
    const resendLeft = Math.max(0, Math.ceil(((s.resendAt || 0) - Date.now()) / 1000));
    const st = (window.TPData && window.TPData.settings()) || {};
    const phone = st.phone || '+20 10 1234 5678';
    const WHY = { funds: 'Funds', timeout: 'Timeout', otp: 'Otp', expired: 'Expired', rejected: 'Rejected', declined: 'Declined' };
    const why = WHY[s.failWhy] || 'Declined';
    const until = s.fawry ? new Date(s.fawry.until) : null;
    return {
      P: P, methods: tiers.map(tile), others: others.map(tile), hasOther: others.length > 0,
      form: s.ckStage === 'form', busy: s.ckStage === 'busy', s3ds: s.ckStage === '3ds', sCollect: s.ckStage === 'collect',
      sWallet: s.ckStage === 'wallet', sFawry: s.ckStage === 'fawry', sFail: s.ckStage === 'fail',
      dueLine: L.dueToday + ': ' + amount + (local ? ' · ' + P.ckInEgp + ' (≈ ' + this.money(c.deposit) + ')' : ''),
      pickOther: !!s.ckPickOther, amount: amount,
      isInsta: method === 'instapay', isCard: method === 'card', isWallet: method === 'mwallet', isFawry: method === 'fawry', isBank: method === 'bank',
      cta: method === 'fawry' ? P.ckGenCode : P.ckPayNow + ' · ' + amount,
      // InstaPay
      ipa: s.ipa, onIpa: (e) => this.setState({ ipa: e.target.value, ckErr: clearErr('ipa') }), ipaErr: er.ipa || '', ipaBd: bad('ipa'),
      // card
      cname: s.cname, onCname: (e) => this.setState({ cname: e.target.value.toUpperCase(), ckErr: clearErr('cname') }), cnameErr: er.cname || '', cnameBd: bad('cname'),
      cnum: s.cnum, onCnum: (e) => this.setState({ cnum: K.formatCard(e.target.value), ckErr: clearErr('cnum') }), cnumErr: er.cnum || '', cnumBd: bad('cnum'),
      brandName: brandLabel,
      hasSaved: saved.length > 0, isNewCard: !savedCard, isSavedCard: !!savedCard, cvvFlex: savedCard ? '0 1 260px' : '1 1 170px',
      saved: saved.map((x) => {
        const on = !!savedCard && savedCard.id === x.id;
        return Object.assign({
          brand: brandOf(x.brand), num: '•••• ' + x.last4, sub: P.ckExpires + ' ' + x.mm + '/' + x.yy + (x.name ? ' · ' + x.name : ''), on: on,
          pick: () => this.setState({ cardPick: x.id, cvc: '', ckErr: {} }),
          remove: () => { if (window.TPData && window.TPData.client.removeCard) window.TPData.client.removeCard(x.id); this.setState({ cardPick: '', cvc: '', ckErr: {} }); },
          removeLabel: P.ckRemove + ' ' + brandOf(x.brand) + ' •••• ' + x.last4
        }, c.dot(on));
      }),
      newOn: !savedCard, newBd: c.dot(!savedCard).bd, newBg: c.dot(!savedCard).bg, newDotBd: c.dot(!savedCard).dotBd, newDotBg: c.dot(!savedCard).dotBg,
      pickNew: () => this.setState({ cardPick: 'new', cvc: '', ckErr: {} }),
      saveOn: !!s.saveCard, toggleSave: () => this.setState({ saveCard: !s.saveCard }),
      brands: K.BRANDS.map((b) => ({ label: b.label, bd: brand === b.id ? '#1C2436' : '#DDE1E6', bg: brand === b.id ? '#1C2436' : '#fff', fg: brand === b.id ? '#EBFA9E' : '#1C2436', op: !brand || brand === b.id ? '1' : '.3' })),
      mm: s.mm, yy: s.yy,
      onMm: (e) => {
        const v = K.digits(e.target.value).slice(0, 2);
        this.setState({ mm: v, ckErr: clearErr('exp') });
        if (v.length === 2) { const y = document.getElementById('ck-yy'); if (y) y.focus(); }
      },
      onYy: (e) => this.setState({ yy: K.digits(e.target.value).slice(0, 2), ckErr: clearErr('exp') }),
      expErr: er.exp || '', expBd: bad('exp'),
      cvc: s.cvc, onCvc: (e) => this.setState({ cvc: K.digits(e.target.value).slice(0, 4), ckErr: clearErr('cvc') }), cvcErr: er.cvc || '', cvcBd: bad('cvc'),
      // mobile wallet
      providers: K.WALLETS.map((w) => {
        const hit = !!(wal && wal.id === w.id);
        return { label: ar ? w.ar : w.en, prefix: w.prefix, on: hit, bd: hit ? '#1C2436' : '#DDE1E6', bg: hit ? '#1C2436' : '#fff', fg: hit ? '#fff' : '#1C2436',
          pick: () => { if (!wal || wal.id !== w.id) this.setState({ mw: K.formatWallet(w.prefix + wNum.slice(3)), ckErr: clearErr('mw') }); const i = document.getElementById('ck-mw'); if (i) i.focus(); } };
      }),
      mw: s.mw, onMw: (e) => this.setState({ mw: K.formatWallet(K.walletNumber(e.target.value)), ckErr: clearErr('mw') }),
      mwHint: wal ? P.ckWalletFound + ' ' + (ar ? wal.ar : wal.en) : P.ckWalletHint, mwHintFg: wal ? '#2A514C' : '#8A9099', mwHintW: wal ? '700' : '400',
      mwErr: er.mw || '', mwBd: bad('mw'),
      // card: 3-D Secure
      secureName: (shownBrand || P.ckCardWord) + ' · 3-D Secure', phoneEnd: '•• ' + String(s.phone || '').slice(-2),
      s3dsRows: [{ k: P.ckMerchant, v: 'TourPass' }, { k: P.ckAmount, v: amount }, { k: P.ckCardWord, v: (shownBrand ? shownBrand + ' ' : '') + shownMask }],
      otp: s.otp, onOtp: (e) => this.setState({ otp: K.digits(e.target.value).slice(0, 6), ckErr: clearErr('otp') }), otpErr: er.otp || '', otpBd: bad('otp'),
      confirmOtp: () => this.ckConfirmOtp(), resend: () => this.ckResend(),
      resendOff: resendLeft > 0, resendFg: resendLeft > 0 ? '#8A9099' : '#2A514C',
      resendLabel: resendLeft > 0 ? P.ckResendIn + ' 0:' + String(resendLeft).padStart(2, '0') : P.ckResend, resentNote: !!s.resent,
      cancel: () => this.ckCancel(),
      // InstaPay: waiting for approval
      clock: Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0'),
      ringDash: (left / K.COLLECT_SECONDS * 100).toFixed(2) + ' 100', ringColor: left <= 20 ? '#C0392B' : '#2A514C',
      ipaShown: String(s.ipa || '').trim(), waiting: !s.approved,
      collectStatus: s.approved ? P.ckApproved : P.ckWaiting, statusBg: s.approved ? '#EBFA9E' : '#F2F4F6',
      // mobile wallet: confirm
      walletName: wal ? (ar ? wal.ar : wal.en) : P.ckWallet, mwShown: K.formatWallet(wNum),
      mwApp: s.mwMode !== 'pin', mwPin: s.mwMode === 'pin',
      usePin: () => { clearTimeout(this._ckT); this.setState({ mwMode: 'pin', ckErr: {} }); },
      useApp: () => { this.setState({ mwMode: 'app', ckErr: {} }); this.ckWalletWait(); },
      pin: s.pin, onPin: (e) => this.setState({ pin: K.digits(e.target.value).slice(0, 6), ckErr: {} }), pinBd: bad('pin'),
      sms: s.sms, onSms: (e) => this.setState({ sms: K.digits(e.target.value).slice(0, 6), ckErr: {} }), smsBd: bad('sms'),
      pinErr: er.pin || er.sms || '', confirmPin: () => this.ckConfirmPin(),
      // Fawry
      fawryCode: s.fawry ? K.formatFawry(s.fawry.code) : '', fawryAria: s.fawry ? s.fawry.code.split('').join(' ') : '',
      fawryUntil: until ? until.toLocaleString(ar ? 'ar-EG' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '',
      copyLabel: s.copied ? P.ckCopied + ' ✓' : P.ckCopy, copyCode: () => this.ckCopy(),
      smsLabel: s.smsSent ? P.ckSmsSent + ' ' + K.formatWallet('0' + (s.phone || '')) : P.ckSms, smsCode: () => this.setState({ smsSent: true }),
      // when it did not go through
      failTitle: P['ckWhy' + why + 'T'], failBody: P['ckWhy' + why + 'B'],
      retry: () => this.ckRetry(), otherWay: () => this.ckOtherWay(),
      chatHref: 'https://wa.me/' + String(st.whatsapp || phone).replace(/[^\d]/g, ''), telHref: 'tel:' + String(phone).replace(/[^+\d]/g, ''), phoneShown: phone
    };
  }
  ckClear() { clearTimeout(this._ckT); clearInterval(this._ckTick); this._ckT = 0; this._ckTick = 0; }
  // One tick a second while a timer is on screen (InstaPay countdown, resend code).
  ckTicker() {
    clearInterval(this._ckTick);
    this._ckTick = setInterval(() => {
      const st = this.state;
      if (st.ckStage === 'collect' && !st.approved && Date.now() >= st.collectEnd) { this.ckFail('expired'); return; }
      if (st.ckStage !== 'collect' && st.ckStage !== '3ds') { clearInterval(this._ckTick); return; }
      this.setState({ tick: Date.now() });
    }, 1000);
  }
  // A timer only acts while the traveller is still on the checkout step it was set for.
  ckLater(fn, ms, stage) {
    clearTimeout(this._ckT);
    this._ckT = setTimeout(() => { const st = this.state; if (st.view === 'flow' && st.step === 3 && (!stage || st.ckStage === stage)) fn(); }, ms);
  }
  ckSubmit() {
    const s = this.state, K = s.pk, c = this._ck;
    if (!K || !c) return;
    const P = c.P, er = {};
    if (!s.agree) { this.setState({ err: Object.assign({}, s.err, { agree: c.L.agreeErr }) }); return; }
    if (c.method === 'instapay') {
      if (!K.ipaOk(s.ipa)) { this.setState({ ckErr: { ipa: P.ckIpaErr } }); return; }
      this.setState({ ckStage: 'collect', collectEnd: Date.now() + K.COLLECT_SECONDS * 1000, approved: false, ckErr: {} });
      this.ckTicker();
      const out = K.ipaOutcome(s.ipa);
      if (out === 'rejected') this.ckLater(() => this.ckFail('rejected'), 4000, 'collect');
      else if (out !== 'never') this.ckLater(() => { this.setState({ approved: true }); this.ckLater(() => this.ckComplete(), 1300, 'collect'); }, 5000, 'collect');
      return;
    }
    if (c.method === 'card' && c.savedCard) {
      if (!K.cvcOk(s.cvc)) { this.setState({ ckErr: { cvc: P.ckErrCvv } }); return; }
      this.setState({ ckStage: 'busy', ckErr: {} });
      this.ckLater(() => { this.setState({ ckStage: '3ds', otp: '', resendAt: Date.now() + 30000, resent: false }); this.ckTicker(); }, 1100, 'busy');
      return;
    }
    if (c.method === 'card') {
      if (!s.cname.trim()) er.cname = P.ckErrName;
      if (!K.cardOk(s.cnum)) er.cnum = P.ckErrNum;
      const mm = Number(s.mm);
      if (s.mm.length !== 2 || s.yy.length !== 2 || !(mm >= 1 && mm <= 12)) er.exp = P.ckErrExp;
      else if (!K.expiryOk(s.mm, s.yy, window.TPData ? window.TPData.now() : Date.now())) er.exp = P.ckErrExpired;
      if (!K.cvcOk(s.cvc)) er.cvc = P.ckErrCvv;
      if (Object.keys(er).length) { this.setState({ ckErr: er }); return; }
      this.setState({ ckStage: 'busy', ckErr: {} });
      if (K.cardOutcome(s.cnum) === 'declined') { this.ckLater(() => this.ckFail('declined'), 1300, 'busy'); return; }
      this.ckLater(() => { this.setState({ ckStage: '3ds', otp: '', resendAt: Date.now() + 30000, resent: false }); this.ckTicker(); }, 1100, 'busy');
      return;
    }
    if (c.method === 'mwallet') {
      if (!K.walletOk(s.mw)) { this.setState({ ckErr: { mw: P.ckErrWallet } }); return; }
      this.setState({ ckStage: 'wallet', mwMode: 'app', pin: '', sms: '', ckErr: {} });
      this.ckWalletWait();
      return;
    }
    if (c.method === 'fawry') { this.setState({ ckStage: 'busy', ckErr: {} }); this.ckLater(() => this.ckFawry(), 900, 'busy'); return; }
    this.ckBook(false);   // bank transfer: booked now, paid later
  }
  // The wallet app approves on its own after a few seconds in this demo.
  ckWalletWait() {
    const out = this.state.pk.walletOutcome(this.state.mw);
    this.ckLater(() => {
      if (this.state.mwMode === 'pin') return;
      if (out) this.ckFail(out); else this.ckComplete();
    }, 7000, 'wallet');
  }
  ckConfirmOtp() {
    const s = this.state, K = s.pk, P = this._ck.P;
    if (!/^\d{6}$/.test(s.otp)) { this.setState({ ckErr: { otp: P.ckErrOtp } }); return; }
    const out = s.otp === K.TEST.badOtp ? 'otp' : (this._ck.savedCard ? '' : K.cardOutcome(s.cnum));
    this.setState({ ckStage: 'busy', ckErr: {} });
    this.ckLater(() => (out ? this.ckFail(out) : this.ckComplete()), out === 'timeout' ? 2600 : 1000, 'busy');
  }
  ckConfirmPin() {
    const s = this.state, K = s.pk, P = this._ck.P;
    if (!/^\d{6}$/.test(s.pin)) { this.setState({ ckErr: { pin: P.ckErrPin } }); return; }
    if (!/^\d{6}$/.test(s.sms)) { this.setState({ ckErr: { sms: P.ckErrOtp } }); return; }
    const out = s.sms === K.TEST.badOtp ? 'otp' : K.walletOutcome(s.mw);
    this.setState({ ckStage: 'busy', ckErr: {} });
    this.ckLater(() => (out ? this.ckFail(out) : this.ckComplete()), 1000, 'busy');
  }
  ckResend() { if (Date.now() < this.state.resendAt) return; this.setState({ resendAt: Date.now() + 30000, resent: true, otp: '' }); }
  ckCancel() { this.ckClear(); this.setState({ ckStage: 'form', approved: false, otp: '', pin: '', sms: '', ckErr: {} }); }
  // Try again keeps everything typed except the security code and one-time codes.
  ckRetry() { this.ckClear(); this.setState({ ckStage: 'form', ckPickOther: false, otp: '', cvc: '', pin: '', sms: '', approved: false, ckErr: {} }); }
  ckOtherWay() {
    this.ckClear();
    // The highest tier that is not the one that just failed.
    const c = this._ck, next = this.state.pk.ORDER.filter((id) => this.methodOn(id) && id !== c.method)[0] || c.method;
    this.setState({ ckStage: 'form', ckPickOther: true, method: next, otp: '', cvc: '', pin: '', sms: '', approved: false, ckErr: {} });
    try { window.scrollTo(0, 0); } catch (e) {}
  }
  payerOf(m) {
    const s = this.state, K = s.pk;
    const sc = this._ck && this._ck.savedCard;
    if (m === 'card' && sc) return ((K.BRANDS.filter((b) => b.id === sc.brand)[0] || { label: 'Card' }).label) + ' •••• ' + sc.last4;
    if (m === 'card') return ((K.BRANDS.filter((b) => b.id === K.cardBrand(s.cnum))[0] || { label: 'Card' }).label) + ' ' + K.mask(s.cnum);
    if (m === 'mwallet') { const w = K.walletOf(s.mw); return (w ? w.en + ' ' : '') + K.formatWallet(K.walletNumber(s.mw)); }
    if (m === 'instapay') return String(s.ipa || '').trim();
    return '';
  }
  ckFail(why) {
    this.ckClear();
    const c = this._ck;
    this.setState({ ckStage: 'fail', failWhy: why, approved: false, otp: '', cvc: '', pin: '', sms: '' });
    try { window.scrollTo(0, 0); } catch (e) {}
    if (window.TPData && c) window.TPData.payFailed({ customer: c.me ? c.me.id : '', method: c.method, usd: c.deposit, cur: 'usd', reason: why, payer: this.payerOf(c.method), program: c.sel.id });
  }
  ckComplete() { this.ckClear(); this.ckBook(true); }
  newRef() { return 'TP-' + String(1000 + Math.floor(Math.random() * 8999)) + '-EG'; }
  // ---------- the route, day by day (Admin → Programmes → Routes) ----------
  // What each stop includes (keep it, change it within its group, or take it out) and what can
  // be added there, plus extra nights where there is a hotel. The changes (TPData.routes) are
  // kept per programme and priced by the store, which books them with the trip.
  czOf(pid) { const s = this.state; return s.czPid === pid && s.cz ? s.cz : {}; }
  setCz(pid, fn) { this.setState((st) => { const next = JSON.parse(JSON.stringify(st.czPid === pid && st.cz ? st.cz : {})); fn(next); return { cz: next, czPid: pid }; }); }
  rtView(sel, L, ar, pax, d) {
    const R = window.TPData && window.TPData.routes, s = this.state, RV = s.rv;
    const off = R && RV && sel ? R.offer(sel.id, pax, this.czOf(sel.id)) : null;
    const v = RV ? RV.routeView({ off: off, sel: sel, L: L, ar: ar, pax: pax, money: (x) => this.money(x), fmtDate: (iso) => window.TPData.fmtDate(iso, ar ? 'ar' : 'en'),
      places: d.PLACES || [], cityName: (id) => this.name(d.CITIES, id, ar), set: (fn) => this.setCz(sel.id, fn), opened: s.rtOpen || {},
      toggle: (key, open) => this.setState({ rtOpen: Object.assign({}, this.state.rtOpen, { [key]: open }) }),
      catalog: (window.TPData.db() && window.TPData.db().addons) || [], C: RV.C_BOOKING }) : null;
    if (!v || !v.rtOn) return { rtOn: false, rt: null, cq: null, inRoute: {}, inGroup: {}, sumLines: [], optFor: () => null };
    v.rt.reset = () => this.setState({ cz: {}, czPid: sel.id });
    return v;
  }

  // A real booking: it shows in Admin → Bookings and in this traveller's App.
  ckBook(paid) {
    const s = this.state, c = this._ck, r = this.newRef();
    const later = !paid, keep = paid ? this.cardToKeep() : null;
    this.setState({ step: 4, err: {}, bookingRef: r, signedIn: true, ckStage: 'form', otp: '', cvc: '', pin: '', sms: '', approved: false, cardPick: '' });
    try { window.scrollTo(0, 0); } catch (e) {}
    if (window.TPData) {
      window.TPData.book({ ref: r, program: c.sel.id, pax: s.pax, start: c.start, method: c.method,
        name: s.name, email: s.email, phone: s.phone, customer: c.me ? c.me.id : undefined, unitUsd: c.unit, totalUsd: c.total,
        paidUsd: later ? 0 : c.deposit, dueUsd: c.deposit, status: later ? 'pending' : 'confirmed', pay: later ? 'awaiting' : 'deposit',
        source: 'booking page', payer: this.payerOf(c.method), saveCard: keep,
        agentCode: c.promo ? c.promo.code : '', agentVia: c.promo ? c.promo.via : '', agentOff: c.promo ? c.promo.usd : 0, useRef: !c.noRef,
        addons: c.addons || [], custom: c.custom || null, voucher: c.vc || '', waOpt: !!c.waOpt, px: c.px || undefined,
        notes: c.req ? 'Date requested by the traveller: confirm it with them.' : undefined });
    }
  }
  // A new card the traveller asked to keep: stored as a token (brand, last 4 digits, expiry).
  cardToKeep() {
    const s = this.state, K = s.pk, c = this._ck;
    if (!K || !c || c.method !== 'card' || c.savedCard || !s.saveCard || !K.cardOk(s.cnum)) return null;
    return { brand: K.cardBrand(s.cnum) || 'card', last4: K.last4(s.cnum), mm: s.mm, yy: s.yy, name: s.cname };
  }
  ckFawry() {
    const s = this.state, c = this._ck, K = s.pk, r = this.newRef();
    const code = K.fawryCode(), until = (window.TPData ? window.TPData.now() : Date.now()) + K.FAWRY_HOURS * 3600000;
    this.setState({ ckStage: 'fawry', fawry: { code: code, until: until }, bookingRef: r, signedIn: true, copied: false, smsSent: false });
    try { window.scrollTo(0, 0); } catch (e) {}
    if (window.TPData) {
      window.TPData.book({ ref: r, program: c.sel.id, pax: s.pax, start: c.start, method: 'fawry',
        name: s.name, email: s.email, phone: s.phone, customer: c.me ? c.me.id : undefined, unitUsd: c.unit, totalUsd: c.total,
        paidUsd: 0, dueUsd: c.deposit, status: 'pending', pay: 'awaiting', source: 'booking page', payRef: code, payExpires: until, payer: 'Fawry ' + code,
        agentCode: c.promo ? c.promo.code : '', agentVia: c.promo ? c.promo.via : '', agentOff: c.promo ? c.promo.usd : 0, useRef: !c.noRef,
        addons: c.addons || [], custom: c.custom || null, voucher: c.vc || '', waOpt: !!c.waOpt, px: c.px || undefined,
        notes: c.req ? 'Date requested by the traveller: confirm it with them.' : undefined });
    }
  }
  ckCopy() {
    const code = this.state.fawry ? this.state.fawry.code : '';
    const done = () => this.setState({ copied: true });
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(code).then(done, () => { this.copyFallback(code); done(); }); return; }
    } catch (e) {}
    this.copyFallback(code); done();
  }
  copyFallback(text) {
    try {
      const t = document.createElement('textarea');
      t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove();
    } catch (e) {}
  }

  go(h) { window.location.hash = h; }

  money(n) { return '$' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  name(list, id, ar) {
    const x = list.filter((y) => y.id === id)[0];
    return x ? (ar ? x.ar : x.en) : '';
  }

  // Tells the page shell that real content is on screen, so its loading screen can go.
  tpReady() {
    if (this._tpReady) return;
    this._tpReady = true;
    const go = () => { if (window.__tpReady) window.__tpReady(); };
    if (window.requestAnimationFrame) window.requestAnimationFrame(() => window.requestAnimationFrame(go)); else setTimeout(go, 30);
  }
  renderVals() {
    const s = this.state;
    const ar = s.lang === 'ar';
    const over = (window.TPData && window.TPData.db() && window.TPData.db().bookText) || {};
    const L = Object.assign({}, T[ar ? 'ar' : 'en'], over[ar ? 'ar' : 'en'] || {});
    const d = s.data;
    const base = {
      dir: ar ? 'rtl' : 'ltr', t: L,
      isEn: !ar, isAr: ar, langLabel: ar ? 'ع' : 'EN',
      loggedIn: s.signedIn, loggedOut: !s.signedIn,
      initials: (() => { const c = window.TPData && window.TPData.session() ? window.TPData.customer() : null; const n = (c ? c.name : s.name || 'Sarah Whitfield').trim().split(/\s+/); return ((n[0] || '').charAt(0) + (n[1] || '').charAt(0)).toUpperCase() || 'TP'; })(),
      swapLang: () => {
        const nx = ar ? 'en' : 'ar';
        try { window.localStorage.setItem('tp-lang', nx); } catch (e) {}
        this.setState({ lang: nx });
      },
      // Sign in / Create account part-way through a booking: the trip, date and number of
      // travellers are kept, and wait in the traveller's bookings once they are signed in.
      signIn: () => {
        const TPk = window.TPData && window.TPData.pick;
        const id = s.view === 'flow' && s.step < 4 && d ? ((d.PROGRAMS.filter((x) => x.id === s.sel)[0] || {}).id || '') : '';
        if (id && TPk && !window.TPData.session()) {
          TPk.set({ program: id, pax: s.pax, start: this._startIso || '', from: 'booking page' });
          window.location.href = '#/book/' + id;
        } else window.location.href = '#/book';
      },
      signOut: () => { if (window.TPData) window.TPData.signOut(); this.setState({ signedIn: false }); },
      atSearch: s.view === 'search', atResults: s.view === 'results', atFlow: s.view === 'flow',
      // the chat stays for help at every step; the AI assistant is for finding a trip, not during checkout
      wLang: ar ? 'ar' : 'en', wAi: s.view !== 'flow',
      goSearch: () => this.go('#/search'), goResults: () => this.go('#/results')
    };
    if (!d) return base;
    this.tpReady();

    const cityOpts = [{ id: 'all', label: ar ? 'كل المدن' : 'All cities' }]
      .concat(d.CITIES.map((c) => ({ id: c.id, label: ar ? c.ar : c.en })));
    const typeOpts = [{ id: 'all', label: ar ? 'كل الأنواع' : 'All kinds' }]
      .concat(d.TYPES.map((x) => ({ id: x.id, label: ar ? x.ar : x.en })));

    const dealOf = (id) => d.DEALS.filter((g) => g.id === id)[0];
    const row = (p) => {
      const src = ar ? p.ar : p.en;
      const g = dealOf(p.id);
      const now = g ? Math.round(p.price * (100 - g.off) / 100) : p.price;
      return {
        id: p.id, title: src.title, dur: src.dur, tone: p.tone,
        typeLabel: this.name(d.TYPES, p.type, ar),
        cityLabel: p.cities.map((c) => this.name(d.CITIES, c, ar)).join(' · '),
        priceLabel: this.money(now), hasOff: !!g, offLabel: g ? '−' + g.off + '%' : '',
        pick: () => { this.setState({ sel: p.id, step: 1 }); this.go('#/flow/' + p.id); }
      };
    };

    const ql = s.q.trim().toLowerCase();
    const hits = d.PROGRAMS
      .filter((p) => s.city === 'all' || p.cities.indexOf(s.city) > -1)
      .filter((p) => s.ptype === 'all' || p.type === s.ptype)
      .filter((p) => !ql || (p.en.title + ' ' + p.ar.title + ' ' + p.cities.join(' ')).toLowerCase().indexOf(ql) > -1)
      .map(row);

    const sel = d.PROGRAMS.filter((p) => p.id === s.sel)[0] || d.PROGRAMS[0];
    const selSrc = ar ? sel.ar : sel.en;
    const g = dealOf(sel.id);
    const PX = window.TPData && window.TPData.progx, PL = PX_L[ar ? 'ar' : 'en'];
    const sch = PX ? PX.sched(sel) : null, deps = PX ? PX.departures(sel, { n: 8 }) : [];
    const isReq = !!sch && sch.mode === 'request';
    const dIx = Math.min(s.dateIx, Math.max(0, deps.length - 1)), dep = deps[dIx] || null;
    const startIso = isReq ? (s.reqDate || '') : (dep ? dep.d : '');
    this._startIso = startIso;
    const kids = Math.min(s.kids || 0, s.pax), adults = Math.max(0, s.pax - kids);
    const pqIn = { date: startIso, adults: adults, children: kids, infants: s.inf || 0, singles: s.singles || 0 };
    const pq = PX ? PX.quote(sel, Object.assign({ off: g ? g.off : 0 }, pqIn)) : null, pq0 = PX && g ? PX.quote(sel, pqIn) : pq;
    const unit = pq ? pq.unit : (g ? Math.round(sel.price * (100 - g.off) / 100) : sel.price);
    // An agent's promo code, typed here or carried by their referral link.
    const AK = window.TPData && window.TPData.agents;
    const promoRef = AK && !s.promoOff && !s.promoOn ? AK.ref() : null;
    const promoAg = AK ? (s.promoOn ? AK.byCode(s.promoOn) : (promoRef ? AK.get(promoRef.agent) : null)) : null;
    // An agent's own code or one of their coupons (KARIM10…): each carries its own discount.
    const promoCode = promoAg ? (s.promoOn || (promoRef ? promoRef.code : promoAg.code)) : '';
    const promoPct = promoAg ? (s.promoOn ? AK.discountFor(s.promoOn) : (promoRef ? promoRef.pct : AK.settings().discountPct)) : 0;
    const gross = pq ? pq.total : unit * s.pax;
    const promoUsd = promoAg ? Math.round(gross * promoPct / 100) : 0;
    // Add-ons for this programme: one vehicle per choice group, then activities, event nights
    // and services (TPData.addons). A voucher such as TP-BALLOON makes one of its add-on free.
    const AD = window.TPData && window.TPData.addons;
    // With a route (Admin → Programmes → Routes) the trip is customised day by day: what each
    // stop includes and what can be added there (rtView); the programme's other add-ons follow.
    const RT = this.rtView(sel, L, ar, s.pax, d);
    const fitAd = (AD ? AD.forProgram(sel.id) : []).filter((a) => !RT.inRoute[a.id] && !(a.kind === 'choice' && RT.inGroup[a.group]));
    const durM = /(\d+)/.exec((sel.en && sel.en.dur) || ''), tripDays = (!durM || /hour/i.test(sel.en.dur) ? 1 : (/night/i.test(sel.en.dur) ? +durM[1] + 1 : +durM[1])) + (RT.cq ? RT.cq.nights : 0);
    const groups = {};
    fitAd.filter((a) => a.kind === 'choice').forEach((a) => { (groups[a.group] = groups[a.group] || []).push(a); });
    const choiceOf = (g) => { const own = s.adChoice[g]; return groups[g].some((a) => a.id === own) ? own : (groups[g].filter((a) => a.dflt)[0] || groups[g][0]).id; };
    const picks = Object.keys(groups).map((g) => ({ id: choiceOf(g) })).concat(Object.keys(s.adSel).filter((id) => fitAd.some((a) => a.id === id && a.kind !== 'choice'))
      .map((id) => ({ id: id, qty: Math.min(s.pax, s.adSel[id].qty || s.pax), date: s.adSel[id].date || '' })));
    const adq = AD ? AD.quote(sel.id, s.pax, tripDays, picks) : { lines: [], usd: 0 };
    const vcRec = s.vcOn && window.TPData && window.TPData.db() ? (window.TPData.db().vouchers || []).filter((v) => v.code === s.vcOn)[0] : null;
    // a voucher makes one of its add-on free, whether it was added along the route or below it
    const catAll = (window.TPData && window.TPData.db() && window.TPData.db().addons) || [];
    const vcPool = adq.lines.map((l) => ({ id: l.id, total: l.total, price: l.price })).concat(RT.cq ? RT.cq.lines.filter((l) => l.op === 'add').map((l) => ({ id: l.id, total: l.total, price: l.qty ? l.total / l.qty : l.total })) : []);
    const vcLine = vcRec ? vcPool.filter((l) => catAll.some((a) => a.id === l.id && a.voucher === vcRec.code))[0] : null;
    const vcUsd = vcLine ? Math.round(Math.min(vcLine.total, vcLine.price, vcRec.value || vcLine.price)) : 0;
    const czAdd = RT.cq ? RT.cq.addUsd : 0, czCut = RT.cq ? RT.cq.creditUsd : 0;
    const total = gross - promoUsd + adq.usd + czAdd - czCut - vcUsd;
    const depPct = pq ? pq.depositPct : this.depositPct();
    const deposit = Math.round(total * depPct / 100);
    const me = window.TPData && window.TPData.session() ? window.TPData.customer() : null;
    const DATES = BOOK_DATES;

    const stepLabels = [L.stepDate, L.stepWho, L.stepPay, L.stepDone];
    const dot = (on) => ({ dotBd: on ? '#2A514C' : '#DDE1E6', dotBg: on ? '#2A514C' : '#fff', bd: on ? '#1C2436' : '#E6E8EC', bg: on ? '#FBFDF3' : '#fff' });
    const ck = this.checkout({ ar: ar, L: L, sel: sel, unit: unit, total: total, deposit: deposit, me: me, start: startIso || DATES[0], dot: dot, req: isReq,
      px: pq ? { kids: pq.kids, inf: pq.inf, singles: pq.singles, listUsd: pq0 ? pq0.listUsd : pq.listUsd, total: pq.total } : null,
      promo: promoAg ? { code: promoCode, usd: promoUsd, via: s.promoOn ? 'code' : 'link' } : null, noRef: !!s.promoOff,
      addons: adq.lines.map((l) => ({ id: l.id, qty: l.qty, date: l.date })), custom: RT.cq && RT.cq.n ? this.czOf(sel.id) : null, vc: vcUsd ? vcRec.code : '', waOpt: !!s.waOpt });

    return Object.assign(base, {
      cityOpts: cityOpts, typeOpts: typeOpts,
      fCity: s.city, fType: s.ptype, q: s.q,
      onCity: (e) => this.setState({ city: e.target.value }),
      onType: (e) => this.setState({ ptype: e.target.value }),
      onQ: (e) => this.setState({ q: e.target.value }),
      runSearch: (e) => { e.preventDefault(); this.go('#/results'); },
      onFind: s.tab === 'find', onRef: s.tab === 'ref',
      pickTabFind: () => this.setState({ tab: 'find' }),
      pickTabRef: () => this.setState({ tab: 'ref' }),
      tabFindBd: s.tab === 'find' ? '#2A514C' : 'transparent',
      tabFindFg: s.tab === 'find' ? '#1C2436' : '#8A9099',
      tabRefBd: s.tab === 'ref' ? '#2A514C' : 'transparent',
      tabRefFg: s.tab === 'ref' ? '#1C2436' : '#8A9099',
      refVal: s.ref, refErr: s.refErr, refBd: s.refErr ? '#C0392B' : '#DDE1E6',
      onRefVal: (e) => this.setState({ ref: e.target.value.toUpperCase(), refErr: '', refOk: '' }),
      refOk: s.refOk || '', hasRefOk: !!s.refOk,
      lookupRef: (e) => {
        e.preventDefault();
        const hit = window.TPData && window.TPData.findBooking(s.ref);
        if (hit) {
          const p = d.PROGRAMS.filter((x) => x.id === hit.program)[0];
          const stEn = { pending: 'waiting for payment', confirmed: 'confirmed', travelling: 'travelling now', completed: 'completed', cancelled: 'cancelled' };
          const stAr = { pending: 'بانتظار الدفع', confirmed: 'مؤكد', travelling: 'في الرحلة الآن', completed: 'مكتمل', cancelled: 'ملغى' };
          this.setState({ refErr: '', refOk: (p ? (ar ? p.ar.title : p.en.title) + ' · ' : '') + window.TPData.fmtDate(hit.start, ar ? 'ar' : 'en') + ' · ' + hit.pax + (ar ? ' مسافر · ' : ' travellers · ') + (ar ? stAr[hit.status] : stEn[hit.status]) });
        } else if (!/^TP-[A-Z0-9]{2,6}-[A-Z0-9]{2,6}$/.test(s.ref.trim())) this.setState({ refErr: L.refErr, refOk: '' });
        else this.setState({ refErr: L.refNone, refOk: '' });
      },
      chips: d.CITIES.map((c) => ({
        label: ar ? c.ar : c.en,
        pick: () => { this.setState({ city: c.id, ptype: 'all', q: '' }); this.go('#/results'); }
      })),

      hits: hits, hasHits: hits.length > 0, noHits: hits.length === 0,
      hitsTitle: s.city === 'all' ? (ar ? 'كل الرحلات' : 'All trips') : this.name(d.CITIES, s.city, ar),
      hitsSub: hits.length + ' ' + (ar ? 'نتيجة' : (hits.length === 1 ? 'result' : 'results')),
      clearAll: () => this.setState({ city: 'all', ptype: 'all', q: '' }),

      steps: stepLabels.map((label, i) => ({
        label: label, num: String(i + 1),
        numBg: s.step > i + 1 ? '#1C2436' : (s.step === i + 1 ? '#EBFA9E' : '#F2F4F6'),
        numFg: s.step > i + 1 ? '#fff' : '#1C2436',
        fg: s.step >= i + 1 ? '#1C2436' : '#8A9099',
        barBg: s.step > i + 1 ? '#1C2436' : (s.step === i + 1 ? '#EBFA9E' : '#E6E8EC')
      })),
      atDate: s.step === 1, atWho: s.step === 2, atPay: s.step === 3, atDone: s.step === 4,

      dates: deps.map((x, i) => Object.assign({
        label: PL.wd[new Date(x.d + 'T12:00:00').getDay()] + (ar ? '، ' : ', ') + window.TPData.fmtDate(x.d, ar ? 'ar' : 'en', 'long'),
        sub: x.full ? PL.full + ' · ' + PL.wlTag : (x.guaranteed ? PL.guar + ' · ' : '') + (x.left <= 5 ? PL.few.replace('{n}', String(x.left)) : PL.good),
        subFg: x.full ? '#8A9099' : (x.left <= 5 ? '#C0392B' : (x.guaranteed ? '#2A514C' : '#8A9099')),
        priceTag: x.price && x.price !== sel.price ? this.money(x.price) : '', hasPriceTag: !!(x.price && x.price !== sel.price), op: x.full ? '.5' : '1',
        pick: () => { if (!x.full) this.setState({ dateIx: i, dateErr: '', waitD: '' }); else this.setState({ waitD: x.d, wlErr: '', wlDone: '' }); }
      }, dot(dIx === i && !x.full))),
      hasDates: deps.length > 0, noDates: !deps.length && !isReq, isReq: isReq, px: PL,
      // a full date: the traveller can wait for a seat (TPData.progx.joinWait)
      wlOn: !!s.waitD && !s.wlDone, wlDoneOn: !!s.wlDone, wlDoneTxt: s.wlDone, wlTitle: PL.wlTitle + ' — ' + (s.waitD ? window.TPData.fmtDate(s.waitD, ar ? 'ar' : 'en') : ''),
      wlName: s.wlName, wlContact: s.wlContact, wlPaxV: String(s.wlPax), wlErr: s.wlErr, hasWlErr: !!s.wlErr,
      onWlName: (e) => this.setState({ wlName: e.target.value }), onWlContact: (e) => this.setState({ wlContact: e.target.value }),
      onWlPax: (e) => this.setState({ wlPax: Math.max(1, Math.min(20, Number(e.target.value) || 1)) }),
      wlJoin: (e) => {
        if (e && e.preventDefault) e.preventDefault();
        const c = String(s.wlContact || '').trim(), mail = /@/.test(c);
        if (!String(s.wlName || '').trim() || (!mail && c.replace(/[^\d]/g, '').length < 7)) { this.setState({ wlErr: PL.wlErr }); return; }
        const se = window.TPData.session ? window.TPData.session() : null;
        window.TPData.progx.joinWait({ program: sel.id, date: s.waitD, name: s.wlName.trim(), phone: mail ? '' : c, email: mail ? c : '', pax: s.wlPax, lang: ar ? 'ar' : 'en', customer: se && se.customer ? se.customer : '' });
        this.setState({ wlDone: PL.wlDone.replace('{d}', window.TPData.fmtDate(s.waitD, ar ? 'ar' : 'en')), wlErr: '' });
      },
      reqDate: s.reqDate, onReqDate: (e) => this.setState({ reqDate: e.target.value, dateErr: '' }),
      reqMin: window.TPData.isoDay(window.TPData.now() + ((sch ? sch.cutoffH : 48) + 24) * 3600000),
      pax: String(adults), dateErr: s.dateErr, hasDateErr: !!s.dateErr,
      less: () => this.setState({ pax: Math.max(kids + 1, s.pax - 1) }),
      more: () => this.setState({ pax: Math.min(sch ? Math.min(sch.maxPax, dep && !isReq ? dep.left : 99) : 12, s.pax + 1) }),
      kidsOn: !!(pq && pq.pricing.child.on), kidsLbl: pq ? PL.kids.replace('{a}', pq.pricing.child.from).replace('{b}', pq.pricing.child.to) : '', kidsN: String(kids),
      kidsPrice: pq && pq.pricing.child.on ? this.money(pq.childUnit) : '',
      kidsLess: () => this.setState({ kids: Math.max(0, kids - 1), pax: Math.max(1, s.pax - 1) }),
      kidsMore: () => { if (s.pax < (sch ? Math.min(sch.maxPax, dep && !isReq ? dep.left : 99) : 12)) this.setState({ kids: kids + 1, pax: s.pax + 1 }); },
      infLbl: pq ? PL.infants.replace('{a}', pq.pricing.child.from) : '', infN: String(s.inf || 0),
      infLess: () => this.setState({ inf: Math.max(0, (s.inf || 0) - 1) }), infMore: () => this.setState({ inf: Math.min(6, (s.inf || 0) + 1) }),
      singlesOn: !!(pq && pq.pricing.single.on), singlesN: String(pq ? pq.singles : 0), singlesPrice: pq ? PL.singleEach.replace('{x}', this.money(pq.pricing.single.usd)) : '',
      singlesLess: () => this.setState({ singles: Math.max(0, (s.singles || 0) - 1) }), singlesMore: () => this.setState({ singles: Math.min(adults, (s.singles || 0) + 1) }),
      maxNote: sch ? PL.maxNote.replace('{n}', String(sch.maxPax)) : '',
      submitDate: (e) => {
        e.preventDefault();
        if (isReq && !s.reqDate) { this.setState({ dateErr: PL.reqErr }); return; }
        if (!isReq && (!dep || dep.full)) { this.setState({ dateErr: dep ? PL.fullErr : PL.none }); return; }
        if (sch && s.pax < sch.minPax) { this.setState({ dateErr: PL.minErr.replace('{n}', String(sch.minPax)) }); return; }
        if (dep && s.pax > dep.left) { this.setState({ dateErr: PL.fullErr }); return; }
        this.setState({ step: 2, dateErr: '' });
      },

      cName: s.name || (me ? me.name : ''), cEmail: s.email || (me ? me.email : ''), cPhone: s.phone || (me && me.login ? me.login.phone : ''),
      cNameErr: s.err.name || '', cEmailErr: s.err.email || '', cPhoneErr: s.err.phone || '',
      cNameBd: s.err.name ? '#C0392B' : '#DDE1E6',
      cEmailBd: s.err.email ? '#C0392B' : '#DDE1E6',
      cPhoneBd: s.err.phone ? '#C0392B' : '#DDE1E6',
      onCName: (e) => this.setState({ name: e.target.value, err: Object.assign({}, s.err, { name: '' }) }),
      onCEmail: (e) => this.setState({ email: e.target.value, err: Object.assign({}, s.err, { email: '' }) }),
      onCPhone: (e) => this.setState({ phone: e.target.value.replace(/[^\d]/g, '').slice(0, 10), err: Object.assign({}, s.err, { phone: '' }) }),
      submitWho: (e) => {
        e.preventDefault();
        const er = {};
        const nm = (s.name || (me ? me.name : '')).trim(), em = (s.email || (me ? me.email : '')).trim(), ph = (s.phone || (me && me.login ? me.login.phone : '')).trim();
        if (!nm) er.name = L.errName;
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) er.email = L.errEmail;
        if (!/^1[0125]\d{8}$/.test(ph)) er.phone = L.errPhone;
        if (Object.keys(er).length) this.setState({ err: er });
        else this.setState({ step: 3, err: {}, name: nm, email: em, phone: ph });
      },
      backDate: () => this.setState({ step: 1 }),

      methods: ck.methods, otherMethods: ck.others,
      agree: s.agree, agreeErr: s.err.agree || '',
      // the programme's own free-cancellation window (Programmes → Policies & info)
      agreeText: (() => { const h = PX ? PX.policy(sel).freeH : 24; return h === 24 ? L.agree : (ar ? L.agree.replace('بأربع وعشرين ساعة', 'بـ ' + String(h).replace(/\d/g, (c) => '٠١٢٣٤٥٦٧٨٩'[c]) + ' ساعة') : L.agree.replace('24 hours', h + ' hours')); })(),
      onAgree: (e) => this.setState({ agree: e.target.checked, err: Object.assign({}, s.err, { agree: '' }) }),
      submitPay: (e) => { if (e && e.preventDefault) e.preventDefault(); this.ckSubmit(); },
      backWho: () => { this.ckClear(); this.setState({ step: 2, ckStage: 'form', ckPickOther: false }); },
      newRef: s.bookingRef || 'TP-4127-EG',
      p: ck.P, ck: ck,

      selTitle: selSrc.title, selTone: sel.tone,
      selCity: sel.cities.map((c) => this.name(d.CITIES, c, ar)).join(' · '),
      selDate: startIso ? window.TPData.fmtDate(startIso, ar ? 'ar' : 'en') : '—', selPrice: this.money(unit),
      paxText: [adults ? (adults === 1 ? PL.adultWord : PL.adultsWord).replace('{n}', adults) : '', kids ? (kids === 1 ? PL.kidWord : PL.kidsWord).replace('{n}', kids) : '',
        s.inf ? (s.inf === 1 ? PL.infWord : PL.infsWord).replace('{n}', s.inf) : ''].filter(Boolean).join(' · '),
      pxRows: pq ? [].concat(pq.kids ? [{ k: 'kids', name: PL.kidLine.replace('{n}', pq.kids), amount: this.money(pq.childUnit * pq.kids) }] : [],
        pq.singles ? [{ k: 'single', name: PL.singleLine.replace('{n}', pq.singles), amount: '+' + this.money(pq.singleUsd) }] : [],
        pq.seasonPct ? [{ k: 'season', name: PL.season + ' ' + (pq.seasonPct > 0 ? '+' : '') + pq.seasonPct + '%', amount: '' }] : [],
        pq.tierPct ? [{ k: 'tier', name: PL.group.replace('{p}', pq.tierPct), amount: '' }] : []) : [],
      depositPct: String(depPct), balanceWhen: pq && pq.balanceDays ? PL.balDue.replace('{n}', pq.balanceDays) : PL.balDue0,
      hasDiscount: !!g, offLabel: g ? '−' + g.off + '%' : '',
      saveLabel: this.money(pq && pq0 ? Math.max(0, pq0.total - pq.total) : (sel.price - unit) * s.pax),
      totalLabel: this.money(total), depositLabel: this.money(deposit),
      waOptOn: !!s.waOpt, toggleWaOpt: () => this.setState({ waOpt: !this.state.waOpt }),
      adOn: fitAd.length > 0 && !RT.rtOn,
      rtOn: RT.rtOn, rt: RT.rt ? Object.assign({}, RT.rt, { hasMore: fitAd.length > 0 }) : null, hasCzLines: RT.sumLines.length > 0, czLines: RT.sumLines,
      adGroups: Object.keys(groups).map((g) => ({ label: g === 'car' ? L.adVehicle : g, opts: groups[g].map((a) => Object.assign({
        name: ar ? (a.ar || a.en) : a.en, desc: ar ? (a.dAr || a.dEn || '') : (a.dEn || ''), price: a.price ? '+' + this.money(a.price) + ' ' + L.adPer[a.unit] : L.adIncluded,
        on: choiceOf(g) === a.id ? 'true' : 'false', pick: () => this.setState({ adChoice: Object.assign({}, s.adChoice, { [g]: a.id }) })
      }, dot(choiceOf(g) === a.id))) })),
      adItems: fitAd.filter((a) => a.kind !== 'choice').map((a) => {
        const own = s.adSel[a.id], on = !!own, perP = a.unit === 'person' || a.unit === 'personday', q = on ? Math.min(s.pax, own.qty || s.pax) : s.pax;
        const nights = a.kind === 'event' && AD ? AD.dates(a) : [], line = adq.lines.filter((l) => l.id === a.id)[0];
        const setOwn = (patch) => this.setState({ adSel: Object.assign({}, s.adSel, { [a.id]: Object.assign({}, own || { qty: s.pax }, patch) }) });
        return {
          id: a.id, name: ar ? (a.ar || a.en) : a.en, desc: ar ? (a.dAr || a.dEn || '') : (a.dEn || ''), price: this.money(a.price) + ' ' + L.adPer[a.unit],
          on: on ? 'true' : 'false', isOn: on, bd: on ? '#1C2436' : '#E6E8EC', bg: on ? '#FBFDF3' : '#fff', boxBg: on ? '#2A514C' : '#fff', boxBd: on ? '#2A514C' : '#C9CED6', tick: on ? '1' : '0',
          toggle: () => {
            const next = Object.assign({}, s.adSel);
            if (on) delete next[a.id];
            else next[a.id] = { qty: s.pax, date: a.kind === 'event' ? ((nights.filter((n) => n.left >= s.pax)[0] || nights.filter((n) => n.left > 0)[0] || {}).d || '') : '' };
            this.setState({ adSel: next });
          },
          showQty: on && perP && s.pax > 1, qty: String(q), qtyLabel: L.adFor,
          less: () => setOwn({ qty: Math.max(1, q - 1) }), more: () => setOwn({ qty: Math.min(s.pax, q + 1) }),
          isEvent: on && a.kind === 'event', nightLabel: L.adNight, night: on ? own.date || '' : '',
          nights: nights.map((n) => ({ value: n.d, label: window.TPData.fmtDate(n.d, ar ? 'ar' : 'en') + ' · ' + (n.left ? L.adSeats.replace('{n}', ar ? String(n.left).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'.charAt(+d)) : n.left) : L.adFull) })),
          onNight: (e) => setOwn({ date: e.target.value }),
          lineTotal: line ? '+' + this.money(line.total) : ''
        };
      }),
      adLines: adq.lines.filter((l) => l.total > 0).map((l) => ({ name: ar ? (l.ar || l.en) : l.en, amount: '+' + this.money(l.total) })),
      hasAdLines: adq.lines.some((l) => l.total > 0),
      vcRow: vcUsd > 0, vcText: vcUsd ? L.vcLabel + ' ' + vcRec.code : '', vcSave: '−' + this.money(vcUsd),
      removeVc: () => this.setState({ vcOn: '' }),
      balanceLabel: this.money(total - deposit),
      promoRow: !!promoAg, promoAsk: !promoAg, promoOpen: !promoAg && !!s.promoOpen, promoClosed: !promoAg && !s.promoOpen,
      promoLabel: promoAg ? L.promoLabel + ' ' + promoCode + ' −' + promoPct + '%' : '', promoSave: '−' + this.money(promoUsd),
      promoNote: promoAg ? (s.promoOn ? L.promoFromCode : L.promoFromLink) + ' · ' + (promoAg.company || promoAg.name) : '',
      promo: s.promo, promoErr: s.promoErr, promoBd: s.promoErr ? '#C0392B' : '#DDE1E6',
      openPromo: () => this.setState({ promoOpen: true, promoErr: '' }),
      onPromo: (e) => this.setState({ promo: e.target.value.toUpperCase(), promoErr: '' }),
      applyPromo: () => {
        const code = String(this.state.promo || '').trim().toUpperCase(), ag = AK && code ? AK.byCode(code) : null;
        // a voucher for an add-on (TP-BALLOON): adds the add-on, one of it free
        const vx = !ag && code && window.TPData && window.TPData.db() ? (window.TPData.db().vouchers || []).filter((v) => v.code === code && v.active !== false && v.kind === 'addon')[0] : null;
        if (vx) {
          const rx = RT.optFor(code);
          if (rx) {
            // added on its own day, and that day opens so the traveller sees it
            this.setCz(sel.id, (c) => { c.add = c.add || {}; c.add[rx.key] = c.add[rx.key] || { qty: this.state.pax, date: '' }; });
            this.setState({ vcOn: code, promo: '', promoErr: '', promoOpen: false, rtOpen: rx.w < 0 ? this.state.rtOpen : Object.assign({}, this.state.rtOpen, { [sel.id + ':' + rx.w]: true }) });
            return;
          }
          const ax = fitAd.filter((a) => a.voucher === code)[0];
          if (!ax) {
            const any = ((window.TPData.db().addons) || []).filter((a) => a.voucher === code)[0];
            this.setState({ promoErr: L.vcNotFit.replace('{x}', any ? (ar ? any.ar || any.en : any.en) : code) });
            return;
          }
          this.setState({ vcOn: code, adSel: Object.assign({}, this.state.adSel, { [ax.id]: this.state.adSel[ax.id] || { qty: this.state.pax, date: '' } }), promo: '', promoErr: '', promoOpen: false });
          return;
        }
        if (!ag) { this.setState({ promoErr: L.promoBad }); return; }
        this.setState({ promoOn: code, promoOff: false, promoErr: '', promoOpen: false });
      },
      removePromo: () => this.setState({ promoOn: '', promoOff: true, promo: '', promoOpen: false, promoErr: '' })
    });
  }
}

;return (typeof Component!=="undefined"&&Component)||undefined;
};
(window.__DC_LOGIC = window.__DC_LOGIC || {})["b05ogf_20721"] = function (DCLogic, StreamableLogic, React) {

// The Website's chat: a WhatsApp-style window at the bottom left. A visitor without an
// account gives a name (and, if they like, a phone or e-mail) and chats with the team,
// who answer in Admin → Messages. Opening an account later keeps the conversation: it
// moves into the account, where the App's Messages shows it. A signed-in traveller chats
// in the same conversation as the App. Replies can be translated (Claude) and read
// aloud; the microphone types what is said (voice-kit.js).
const CSS_ID = 'tp-chat-css';
const CSS = '[data-tp="chat-body"]>*{flex-shrink:0}@keyframes cwPop{from{transform:scale(.4);opacity:0}to{transform:none;opacity:1}}' +
  '@keyframes cwRing{0%{transform:scale(1);opacity:.6}100%{transform:scale(1.8);opacity:0}}' +
  '@keyframes cwNudge{0%,86%,100%{transform:rotate(0)}88%{transform:rotate(-13deg)}90%{transform:rotate(11deg)}92%{transform:rotate(-8deg)}94%{transform:rotate(5deg)}96%{transform:rotate(-2deg)}}' +
  '@keyframes cwIn{from{opacity:0;transform:translateY(18px) scale(.94)}to{opacity:1;transform:none}}' +
  '@keyframes cwTeaser{from{opacity:0;transform:translateY(10px) scale(.9)}to{opacity:1;transform:none}}' +
  '@keyframes cwMsg{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:none}}' +
  '@keyframes cwRec{0%{box-shadow:0 0 0 0 rgba(234,67,53,.5)}100%{box-shadow:0 0 0 14px rgba(234,67,53,0)}}' +
  '@keyframes cwDots{0%,80%,100%{opacity:.25}40%{opacity:1}}' +
  '[data-tp="chat-body"]::-webkit-scrollbar{width:6px}[data-tp="chat-body"]::-webkit-scrollbar-thumb{background:rgba(11,20,26,.18);border-radius:3px}' +
  '[data-tp="chat"] input::placeholder{color:#8696A0}' +
  '@media (prefers-reduced-motion: reduce){[data-tp="chat"] *{animation:none!important}}';
const WALL = (() => {
  const g = '<g fill="none" stroke="#5b4f3a" stroke-opacity=".085" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M18 46 33 20 48 46z"/><path d="M27 46 33 35 39 46"/>' +
    '<circle cx="146" cy="30" r="9"/><path d="M146 14v4M146 42v4M130 30h4M158 30h4"/>' +
    '<path d="M104 158c0-15 6-26 6-26M110 132c-8-2-14 2-16 7M110 132c8-3 14 0 16 6M110 132c-5-8-12-9-16-6M110 132c5-8 12-9 16-6"/>' +
    '<path d="M22 118c8 4 16 4 24 0s16-4 24 0M22 128c8 4 16 4 24 0s16-4 24 0"/>' +
    '<path d="M152 112l9-3-9-3-3-6-3 6-9 3 9 3 3 6z"/>' +
    '<path d="M64 78h30l-5 8H69z"/><path d="M79 78V58l12 14H79"/>' +
    '<circle cx="168" cy="168" r="2"/><circle cx="8" cy="90" r="2"/><circle cx="128" cy="78" r="1.6"/></g>';
  return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 180 180">' + g + '</svg>') + '")';
})();
const FONT = { en: "'Figtree','Cairo',system-ui,sans-serif", ar: "'Cairo','Figtree',system-ui,sans-serif" };

class Component extends DCLogic {
  state = { open: false, teaser: false, draft: '', name: '', contact: '', err: '', busy: '', rec: false, note: '', tick: 0, w: 1280,
    say: '', ai: '', trBusy: {}, hide: {}, S: null, other: false, autoTr: false };

  componentDidMount() {
    if (!document.getElementById(CSS_ID)) { const st = document.createElement('style'); st.id = CSS_ID; st.textContent = CSS; document.head.appendChild(st); }
    this._onResize = () => this.setState({ w: window.innerWidth });
    window.addEventListener('resize', this._onResize);
    let auto = false;
    try { auto = window.localStorage.getItem('tp-chat-autotr') === '1'; } catch (e) {}
    this.setState({ w: window.innerWidth, autoTr: auto });
    import('./tour-strings.js').then((m) => this.setState({ S: m })).catch(() => {});
    import('./voice-kit.js').then((VK) => { this._vk = VK; this.setState({ tick: this.state.tick + 1 }); return VK.ai(); }).then((sm) => this.setState({ ai: sm ? 'ready' : 'none' })).catch(() => {});
    const TP = window.TPData;
    if (TP) {
      this._off = TP.onChange(() => this.setState((p) => ({ tick: p.tick + 1 })));
      this._offS = TP.onStatus(() => this.setState((p) => ({ tick: p.tick + 1 })));
    }
    // a short hello beside the button, once a visit, after a few seconds
    let shown = false;
    try { shown = !!window.sessionStorage.getItem('tp-chat-teaser'); } catch (e) {}
    if (!shown && this.threadMsgs().length === 0) {
      this._teaserT = setTimeout(() => {
        if (!this.state.open) this.setState({ teaser: true });
        try { window.sessionStorage.setItem('tp-chat-teaser', '1'); } catch (e) {}
        this._teaserOff = setTimeout(() => this.setState({ teaser: false }), 12000);
      }, 6000);
    }
    // the AI assistant hands a plan or question over to the team
    this._onAsk = (e) => {
      const d = (e && e.detail) || {};
      this.setState({ open: true, teaser: false, draft: d.text || this.state.draft, note: '' });
      this.broadcast(true);
      setTimeout(() => { this.scrollEnd(true); this.focusInput(); }, 80);
    };
    window.addEventListener('tp-chat-open', this._onAsk);
    // the other corner's window opened: on a phone this button steps aside
    this._onOther = (e) => { const d = (e && e.detail) || {}; if (d.who !== 'chat') this.setState({ other: !!d.open }); };
    window.addEventListener('tp-widget', this._onOther);
  }
  componentWillUnmount() {
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('tp-chat-open', this._onAsk);
    window.removeEventListener('tp-widget', this._onOther);
    if (this._off) this._off();
    if (this._offS) this._offS();
    clearTimeout(this._teaserT); clearTimeout(this._teaserOff);
    if (this._vk) { this._vk.stopListening(); this._vk.stopSpeaking(); }
  }
  componentDidUpdate() {
    if (!this.state.open) return;
    const n = this.threadMsgs().length;
    if (n !== this._n) { this._n = n; this.scrollEnd(this._first !== true); this._first = true; this.markSeen(); this.autoTranslate(); }
  }

  lang() { return this.props.lang === 'ar' ? 'ar' : 'en'; }
  L() {
    const S = this.state.S;
    return (S && (this.lang() === 'ar' ? S.AR : S.EN)) || {};
  }
  thread() { const TP = window.TPData; return TP && TP.chat ? TP.chat.thread() : null; }
  threadMsgs() { const t = this.thread(); return t ? t.msgs || [] : []; }
  // The language replies are read in: what the visitor writes in, else the page's.
  reader() {
    const VK = this._vk, own = this.threadMsgs().filter((m) => !m.me);
    for (let i = own.length - 1; i >= 0 && VK; i--) { const l = own[i].lang || VK.detectLang(own[i].text); if (l && VK.lang(l)) return l; }
    return this.lang();
  }
  seenKey() { const TP = window.TPData; return 'tp-chat-seen-' + ((TP && TP.chat && TP.chat.mine()) || 'none'); }
  teamCount() { return this.threadMsgs().filter((m) => m.me).length; }
  seen() { try { return parseInt(window.localStorage.getItem(this.seenKey()), 10) || 0; } catch (e) { return 0; } }
  markSeen() { try { window.localStorage.setItem(this.seenKey(), String(this.teamCount())); } catch (e) {} }
  broadcast(open) { try { window.dispatchEvent(new CustomEvent('tp-widget', { detail: { who: 'chat', open: !!open } })); } catch (e) {} }
  scrollEnd(smooth) {
    requestAnimationFrame(() => {
      const el = document.querySelector('[data-tp="chat-body"]');
      if (!el) return;
      if (smooth && el.scrollTo) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' }); else el.scrollTop = el.scrollHeight;
    });
  }
  focusInput() {
    if (this.state.w < 760) return;
    setTimeout(() => { const el = document.querySelector('[data-tp="chat-input"]'); if (el) el.focus(); }, 40);
  }
  openPanel() {
    this.setState({ open: true, teaser: false, note: '' });
    this.broadcast(true);
    this._n = -1; this._first = false;
    setTimeout(() => { this.markSeen(); this.scrollEnd(false); this.focusInput(); this.autoTranslate(); }, 60);
    const TP = window.TPData;
    if (TP && TP.track) TP.track.event('chatOpen');
  }
  closePanel() {
    if (this._vk) { this._vk.stopListening(); this._vk.stopSpeaking(); }
    this.setState({ open: false, rec: false, say: '' });
    this.broadcast(false);
  }

  // ---- sending ----
  send(e) {
    if (e && e.preventDefault) e.preventDefault();
    const s = this.state, TP = window.TPData, L = this.L();
    if (s.rec) { if (this._vk) this._vk.stopListening(); return; }
    const text = s.draft.trim();
    if (!text) { this.mic(); return; }
    if (!TP || !TP.chat) return;
    if (!TP.chat.mine()) {
      // a visitor says who they are first; a name typed already starts the chat
      if (s.name.trim()) { this.start(null, text); return; }
      this.setState({ err: L.cwErrName || 'Please enter your name.' });
      setTimeout(() => { const el = document.querySelector('[data-tp="chat-name"]'); if (el) el.focus(); }, 30);
      return;
    }
    this.post(text);
  }
  post(text) {
    const TP = window.TPData, VK = this._vk, L = this.L();
    this.setState({ busy: 'send', draft: '', note: '' });
    TP.chat.send(text, { lang: VK ? VK.detectLang(text) : '' }).then(() => {
      this.setState({ busy: '' });
      this.scrollEnd(true);
    }, () => this.setState({ busy: '', draft: text, note: L.cwErrSend || "Couldn't send. Try again." }));
  }
  start(e, then) {
    if (e && e.preventDefault) e.preventDefault();
    const s = this.state, TP = window.TPData, L = this.L();
    const name = s.name.trim();
    if (!name) { this.setState({ err: L.cwErrName || 'Please enter your name.' }); return; }
    if (!TP || !TP.chat || s.busy) return;
    this.setState({ busy: 'start', err: '' });
    const msg = then || s.draft.trim();
    const VK = this._vk, said = msg && VK ? VK.detectLang(msg) : '';
    TP.chat.start({ name: name, contact: s.contact, lang: said || this.reader(), waOpt: !!s.waOpt }).then(() => {
      this.setState({ busy: '' });
      if (msg) this.post(msg);
      else this.focusInput();
    }, () => this.setState({ busy: '', err: L.cwErrSend || "Couldn't send. Try again." }));
  }

  // ---- voice ----
  mic() {
    const VK = this._vk, L = this.L();
    if (!VK) return;
    if (this.state.rec) { VK.stopListening(); return; }
    VK.stopSpeaking();
    if (!VK.canListen()) { this.setState({ note: (L.cwNoMic || '') + ' ' + this.dictHelp(), say: '' }); this.focusInput(); return; }
    this._base = this.state.draft;
    this._keep = false;
    this.setState({ rec: true, note: '', say: '' });
    VK.listen({
      loc: VK.locFor(this.reader()),
      onText: (fin, mid) => { if (this.state.rec && !this._keep) this.setState({ draft: VK.joinSpeech(this._base, (fin + ' ' + mid).trim()) }); },
      onEnd: (err, fin) => {
        const patch = { rec: false };
        if (!this._keep) patch.draft = VK.joinSpeech(this._base, fin);
        this._keep = false;
        if (err && err !== 'no-speech') patch.note = (err === 'not-allowed' || err === 'service-not-allowed' ? (L.cwMicBlocked || '') : (L.cwNoMic || '')) + ' ' + this.dictHelp();
        else if (err) patch.note = L.cwNoSpeech || '';
        this.setState(patch);
      }
    });
  }
  dictHelp() {
    const VK = this._vk, L = this.L(), h = VK ? VK.dictationHint() : 'other';
    return L['cwHelp_' + h] || L.cwHelp_other || '';
  }
  speak(key, text, lang) {
    const VK = this._vk;
    if (!VK) return;
    if (this.state.say === key) { VK.stopSpeaking(); this.setState({ say: '' }); return; }
    if (!VK.canSpeak()) return;
    this.setState({ say: key });
    VK.speak(text, { lang: lang, voice: 'woman' }).then(() => { if (this.state.say === key) this.setState({ say: '' }); }, () => this.setState({ say: '' }));
  }

  // ---- translating the team's replies into the visitor's language (Claude) ----
  translate(texts, manual) {
    const VK = this._vk, to = this.reader();
    if (!VK || !texts.length || this.state.ai !== 'ready') return;
    const b = Object.assign({}, this.state.trBusy);
    texts.forEach((t) => { b[to + '|' + t] = 1; });
    this.setState({ trBusy: b });
    VK.translate(texts, to).then(() => {
      const b2 = Object.assign({}, this.state.trBusy);
      texts.forEach((t) => { delete b2[to + '|' + t]; });
      this.setState({ trBusy: b2 });
      if (manual && !this.state.autoTr) { try { window.localStorage.setItem('tp-chat-autotr', '1'); } catch (e) {} this.setState({ autoTr: true }); }
    }, (err) => {
      const b2 = Object.assign({}, this.state.trBusy);
      texts.forEach((t) => { delete b2[to + '|' + t]; });
      const patch = { trBusy: b2 };
      if (VK.aiOff()) patch.ai = 'off';
      if (manual) patch.note = (this.L().cwTrFail || '');
      this.setState(patch);
    });
  }
  autoTranslate() {
    const VK = this._vk;
    if (!VK || !this.state.autoTr || this.state.ai !== 'ready' || !this.state.open) return;
    const to = this.reader();
    this._tried = this._tried || {};
    const want = this.threadMsgs().filter((m) => m.me && m.text && VK.needs(m.text, to) && !VK.cached(m.text, to) && !this._tried[to + '|' + m.text]).map((m) => m.text).slice(-8);
    if (!want.length) return;
    want.forEach((t) => { this._tried[to + '|' + t] = 1; });
    this.translate(want, false);
  }

  renderVals() {
    const s = this.state, L = this.L(), TP = window.TPData, VK = this._vk, ar = this.lang() === 'ar';
    const phone = s.w < 560, narrow = s.w < 760;
    const th = this.thread();
    const msgs = th ? th.msgs || [] : [];
    const mine = TP && TP.chat ? TP.chat.mine() : '';
    const guest = TP && TP.chat ? !TP.session() : true;
    const st = TP ? TP.status() : { mode: 'local' };
    const shared = st.mode === 'shared';
    const settings = TP && TP.db() ? TP.db().settings || {} : {};
    const wa = String(settings.whatsapp || '').replace(/[^\d]/g, '');
    const to = this.reader();
    const unread = Math.max(0, msgs.filter((m) => m.me).length - this.seen());
    // read receipts: a reply after it, or the team opened the conversation
    let lastTeam = -1;
    msgs.forEach((m, i) => { if (m.me) lastTeam = i; });
    const flip = (inPart) => (ar ? !inPart : inPart);
    const tailClip = (start) => ((start ? !ar : ar) ? 'polygon(100% 0,0 0,100% 100%)' : 'polygon(0 0,100% 0,0 100%)');
    const rows = msgs.map((m, i) => {
      const team = !!m.me, prev = msgs[i - 1], first = !prev || !!prev.me !== team;
      const key = (th ? th.id : '') + ':' + i;
      const mLang = m.lang || (VK ? VK.detectLang(m.text) : '');
      let alt = '', altLabel = '';
      if (team && VK) {
        const c = VK.cached(m.text, to);
        if (c && !c.same && mLang !== to) { alt = c.text; altLabel = (L.cwTranslated || 'Translated from {lang}').replace('{lang}', VK.langName(c.src || mLang, ar ? 'ar' : 'en')); }
      }
      const hidden = !!s.hide[key], showAlt = !!alt && !hidden;
      const canTrNow = team && !alt && !!VK && s.ai === 'ready' && !!mLang && mLang !== to && VK.needs(m.text, to);
      const busy = team && !alt && !!s.trBusy[to + '|' + m.text];
      const read = i < lastTeam || (th && th.unread === 0 && !m.me);
      const sayKey = 'm' + i, saying = s.say === sayKey;
      const t = m.ts ? new Date(m.ts) : null;
      const time = t ? String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0') : String(m.at || '').replace(/^Today\s*/i, '');
      const start = team;
      return {
        text: m.text, just: team ? 'flex-start' : 'flex-end', gap: first ? '6px' : '0px', tail: first,
        bg: team ? '#FFFFFF' : '#D9FDD3', radius: first ? (flip(start) ? '0 8px 8px 8px' : '8px 0 8px 8px') : '8px',
        tailL: flip(start) ? '-8px' : 'auto', tailR: flip(start) ? 'auto' : '-8px', tailClip: tailClip(start),
        hasAlt: showAlt, alt: alt, altLabel: altLabel, trBusy: busy,
        canSay: team && !!VK && VK.canSpeak(), saying: saying, sayWord: saying ? (L.cwStop || 'Stop') : (L.cwListen || 'Listen'), sayFg: saying ? '#D93025' : '#008069',
        say: () => this.speak(sayKey, showAlt ? alt : m.text, showAlt ? to : (mLang || to)),
        canTr: !!alt || (canTrNow && !busy),
        trWord: alt ? (hidden ? (L.cwShowTr || 'Show translation') : (L.cwShowOrig || 'Show original')) : (L.cwTranslate || 'Translate'),
        tr: () => {
          if (alt) { const h = Object.assign({}, this.state.hide); if (h[key]) delete h[key]; else h[key] = 1; this.setState({ hide: h }); return; }
          this.translate([m.text], true);
        },
        time: time, one: !team && !shared, two: !team && shared,
        tickFg: read ? '#53BDEB' : '#8696A0', tickLabel: !shared ? (L.cwSent || 'Sent') : (read ? (L.cwRead || 'Read') : (L.cwDelivered || 'Delivered'))
      };
    });
    const hasText = !!s.draft.trim();
    const canMic = !!VK;
    const showIntro = guest && !mine;
    const quickKeys = ['cwQuick1', 'cwQuick2', 'cwQuick3', 'cwQuick4'];
    const edge = phone ? '16px' : '22px';
    const edgeB = 'calc(' + (phone ? '16px' : '22px') + ' + env(safe-area-inset-bottom,0px))';
    return {
      dir: ar ? 'rtl' : 'ltr', fwd: ar ? '←' : '→', font: FONT[ar ? 'ar' : 'en'], L: L, wall: WALL,
      edge: edge, edgeB: edgeB, size: phone ? '58px' : '62px', teaserB: 'calc(' + (phone ? '86px' : '96px') + ' + env(safe-area-inset-bottom,0px))',
      showLauncher: !(s.open && phone) && !(s.other && narrow), ringOn: !s.open && unread === 0, open: s.open, notOpen: !s.open, openStr: s.open ? 'true' : 'false',
      hasUnread: !s.open && unread > 0, unread: String(unread > 9 ? '9+' : unread),
      showTeaser: s.teaser && !s.open && !(s.other && narrow),
      toggle: () => (this.state.open ? this.closePanel() : this.openPanel()),
      openFromTeaser: () => this.openPanel(),
      closeTeaser: (e) => { if (e && e.stopPropagation) e.stopPropagation(); this.setState({ teaser: false }); },
      close: () => this.closePanel(),
      pLeft: phone ? '0' : edge, pBottom: phone ? '0' : 'calc(100px + env(safe-area-inset-bottom,0px))', pTop: phone ? '0' : 'auto',
      pW: phone ? '100%' : 'min(384px,calc(100vw - 44px))', pH: phone ? '100%' : 'min(640px,calc(100vh - 130px))', pR: phone ? '0' : '18px',
      headTop: phone ? 'max(10px,env(safe-area-inset-top,0px))' : '10px', footBottom: phone ? 'max(8px,env(safe-area-inset-bottom,0px))' : '8px',
      status: mine && !guest ? (L.cwSignedAs || 'Chatting as {name}').replace('{name}', (TP.customer() || {}).first || '') : (L.cwStatus || ''),
      hasWa: !!wa, waHref: 'https://wa.me/' + wa + '?text=' + encodeURIComponent((L.cwWaMsg || 'Hello TourPass! ') + (s.draft || '')),
      isLocal: !shared && !!st.answered,
      radiusIn: ar ? '8px 0 8px 8px' : '0 8px 8px 8px', tailInL: ar ? 'auto' : '-8px', tailInR: ar ? '-8px' : 'auto', tailInClip: tailClip(true),
      msgs: rows, sending: s.busy === 'send',
      showQuick: msgs.length === 0, quick: quickKeys.map((k) => ({ label: L[k] || '', use: () => { this.setState({ draft: L[k] || '', err: '' }); this.focusInput(); } })),
      showIntro: showIntro, name: s.name, contact: s.contact,
      onName: (e) => this.setState({ name: e.target.value, err: '' }), onContact: (e) => this.setState({ contact: e.target.value }),
      waOptOn: !!s.waOpt, toggleWaOpt: () => this.setState({ waOpt: !this.state.waOpt }),
      nameBd: s.err ? '#D93025' : '#D1D7DB', hasErr: !!s.err, err: s.err, starting: s.busy === 'start',
      startWord: s.busy === 'start' ? (L.cwStarting || '…') : (L.cwStart || 'Start chat'), start: (e) => this.start(e),
      showKeep: guest && !!mine && msgs.some((m) => !m.me), goSignUp: () => this.closePanel(),
      hasNote: !!s.note, note: s.note,
      rec: s.rec, liveLine: (L.cwListening || 'Listening…') + ' · ' + (VK ? VK.speechName(VK.locFor(to), ar ? 'ar' : 'en') : ''),
      // grows with the text, up to five lines; Enter sends on a computer, Shift+Enter starts a new line
      inH: Math.min(5, Math.max(1, s.draft.split('\n').reduce((a, l) => a + Math.max(1, Math.ceil(l.length / (phone ? 30 : 36))), 0))) * 22 + 22 + 'px',
      inOv: s.draft.split('\n').length > 5 || s.draft.length > 180 ? 'auto' : 'hidden',
      onKey: (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && window.matchMedia && window.matchMedia('(pointer: fine)').matches) { e.preventDefault(); this.send(); } },
      draft: s.draft, onDraft: (e) => { if (this.state.rec && this._vk) { this._keep = true; this._vk.stopListening(); } this.setState({ draft: e.target.value, note: '' }); },
      ph: s.rec ? (L.cwListening || 'Listening…') : (L.cwPh || 'Type a message'),
      send: (e) => this.send(e),
      showSend: hasText || !canMic, showMic: !hasText && canMic,
      btnBg: s.rec ? '#EA4335' : '#00A884', btnAnim: s.rec ? 'cwRec 1.3s ease-out infinite' : 'none',
      btnLabel: s.rec ? (L.cwMicStop || 'Stop listening') : (hasText || !canMic ? (L.cwSend || 'Send') : (L.cwMic || 'Speak your message')),
      sendFlip: ar ? 'scaleX(-1)' : 'none'
    };
  }
}

;return (typeof Component!=="undefined"&&Component)||undefined;
};
(window.__DC_LOGIC = window.__DC_LOGIC || {})["u3lt9f_37183"] = function (DCLogic, StreamableLogic, React) {

// The Website's AI trip assistant, at the bottom right. Tabs show the latest offers,
// the most booked trips and the most visited cities (counted from real bookings) and a
// price search; "Ask" takes a request in any words — typed or spoken — and answers
// with matching trips or a custom trip (trip-ai.js; Claude when this view has it, a
// smart search otherwise). A custom trip goes to the App's builder or to the team.
const CSS_ID = 'tp-ai-css';
const CSS = '@keyframes awPop{from{transform:scale(.3) rotate(-30deg);opacity:0}to{transform:none;opacity:1}}' +
  '@keyframes awSpin{to{transform:rotate(360deg)}}' +
  '@keyframes awGlow{0%,100%{box-shadow:0 10px 28px rgba(28,36,54,.45),0 0 0 0 rgba(235,250,158,0)}50%{box-shadow:0 10px 28px rgba(28,36,54,.45),0 0 18px 4px rgba(235,250,158,.38)}}' +
  // the robot: blinks, looks around, tilts its head, waves hello, talks with the teaser, scans while thinking
  '.rb .rb-eye,.rb .rb-bulb,.rb .rb-halo,.rb .rb-talk{transform-box:fill-box;transform-origin:center}' +
  '.rb .rb-happy,.rb .rb-talk,.rb .rb-halo{opacity:0}.rb .rb-eyes,.rb .rb-happy,.rb .rb-smile,.rb .rb-talk{transition:opacity .15s ease}.rb .rb-gaze{transition:transform .35s ease}' +
  '.rb-big .rb-bob{animation:rbFloat 3.2s ease-in-out infinite}.rb-big .rb-head{transform-origin:32px 44px;animation:rbTilt 8s ease-in-out 2s infinite}.rb-big .rb-arm{transform-origin:19px 52px;opacity:0}' +
  '.rb-live .rb-eye{animation:rbBlink 4.6s infinite}.rb-live .rb-look{animation:rbLook 7.5s ease-in-out infinite}.rb-live .rb-bulb{animation:rbBulb 1.8s ease-in-out infinite}.rb-live .rb-halo{animation:rbPing 2.4s ease-out infinite}' +
  '.rb-think .rb-look{animation:rbScan .9s ease-in-out infinite}.rb-think .rb-bulb{animation:rbBulb .5s ease-in-out infinite}' +
  '[data-tp="ai-launcher"]:hover .rb-eyes{opacity:0}[data-tp="ai-launcher"]:hover .rb-happy{opacity:1}' +
  '[data-tp="ai-launcher"]:hover .rb-arm,[data-tp="ai-launcher"][data-wave="1"] .rb-arm{animation:rbWave 2.4s ease-in-out both}' +
  '[data-tp="ai-launcher"][data-talk="1"] .rb-smile{opacity:0}[data-tp="ai-launcher"][data-talk="1"] .rb-talk{opacity:1;animation:rbTalk .2s ease-in-out infinite alternate}' +
  '[data-tp="ai-launcher"][data-busy="1"] .rb-look{animation:rbScan .9s ease-in-out infinite}[data-tp="ai-launcher"][data-busy="1"] .rb-bulb{animation:rbBulb .5s ease-in-out infinite}' +
  '[data-tp="ai-launcher"][aria-expanded="true"] .rb-gaze{transform:translateY(-2.2px)}' +
  '[data-tp="ai-launcher"][data-rec="true"] .rb-bulb,[data-tp="ai-launcher"][data-rec="true"] .rb-halo{fill:#EA4335}' +
  '@keyframes rbFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-1.6px)}}' +
  '@keyframes rbTilt{0%,60%,100%{transform:rotate(0deg)}68%{transform:rotate(-7deg)}78%{transform:rotate(5deg)}86%{transform:rotate(0deg)}}' +
  '@keyframes rbBlink{0%,91%,100%{transform:scaleY(1)}94%{transform:scaleY(.1)}97%{transform:scaleY(1)}}' +
  '@keyframes rbLook{0%,22%,100%{transform:translateX(0)}28%,42%{transform:translateX(-2.6px)}50%,64%{transform:translateX(2.6px)}72%{transform:translateX(0)}}' +
  '@keyframes rbScan{0%,100%{transform:translateX(-2.8px)}50%{transform:translateX(2.8px)}}' +
  '@keyframes rbBulb{0%,100%{opacity:1}50%{opacity:.5}}' +
  '@keyframes rbPing{0%{transform:scale(1);opacity:.6}80%,100%{transform:scale(2.5);opacity:0}}' +
  '@keyframes rbTalk{from{transform:scaleY(.3)}to{transform:scaleY(1)}}' +
  '@keyframes rbWave{0%{opacity:0;transform:rotate(50deg) scale(.5)}14%{opacity:1;transform:rotate(0deg) scale(1)}28%{opacity:1;transform:rotate(-18deg) scale(1)}42%{opacity:1;transform:rotate(8deg) scale(1)}56%{opacity:1;transform:rotate(-16deg) scale(1)}70%{opacity:1;transform:rotate(6deg) scale(1)}86%{opacity:1;transform:rotate(0deg) scale(1)}100%{opacity:0;transform:rotate(50deg) scale(.5)}}' +
  '@keyframes awIn{from{opacity:0;transform:translateY(18px) scale(.94)}to{opacity:1;transform:none}}' +
  '@keyframes awFade{from{opacity:0}to{opacity:1}}' +
  '@keyframes awTeaser{from{opacity:0;transform:translateY(10px) scale(.9)}to{opacity:1;transform:none}}' +
  '@keyframes awMsg{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}' +
  '@keyframes awBlink{0%,80%,100%{opacity:.25}40%{opacity:1}}' +
  '@keyframes awRec{0%{box-shadow:0 0 0 0 rgba(234,67,53,.45)}100%{box-shadow:0 0 0 12px rgba(234,67,53,0)}}' +
  '[data-tp="ai"] [role=tablist]::-webkit-scrollbar{display:none}[data-tp="ai-body"]::-webkit-scrollbar{width:6px}[data-tp="ai-body"]::-webkit-scrollbar-thumb{background:rgba(28,36,54,.18);border-radius:3px}' +
  '[data-tp="ai"] input::placeholder{color:#9AA1AB}[data-tp="ai-body"]>*{flex-shrink:0}' +
  '@media (prefers-reduced-motion: reduce){[data-tp="ai"] *{animation:none!important}}';
const FONT = { en: "'Figtree','Cairo',system-ui,sans-serif", ar: "'Cairo','Figtree',system-ui,sans-serif" };
const BUDGETS = [[0, 0], [0, 100], [100, 500], [500, 1000], [1000, 0]];
// Counted words. Arabic: 1, 2, 3-10 (plural), 11-99 (accusative singular), hundreds (genitive singular).
const WORDS = {
  days: { en: ['day', 'days'], ar: ['يوم واحد', 'يومان', 'أيام', 'يومًا', 'يوم'] },
  nights: { en: ['night', 'nights'], ar: ['ليلة واحدة', 'ليلتان', 'ليالٍ', 'ليلة', 'ليلة'] },
  pax: { en: ['traveller', 'travellers'], ar: ['مسافر واحد', 'مسافران', 'مسافرين', 'مسافرًا', 'مسافر'] },
  trips: { en: ['trip', 'trips'], ar: ['رحلة واحدة', 'رحلتان', 'رحلات', 'رحلة', 'رحلة'] },
  bookings: { en: ['booking', 'bookings'], ar: ['حجز واحد', 'حجزان', 'حجوزات', 'حجزًا', 'حجز'] }
};
function countOf(n, k, ar) {
  const f = WORDS[k][ar ? 'ar' : 'en'];
  n = Math.round(Number(n) || 0);
  if (!ar) return n + ' ' + (n === 1 ? f[0] : f[1]);
  if (n === 1) return f[0];
  if (n === 2) return f[1];
  const r = n % 100;
  return n + ' ' + (r >= 3 && r <= 10 ? f[2] : (r >= 11 ? f[3] : f[4]));
}
const LENS = [['', 0, 0], ['1', 1, 1], ['2-4', 2, 4], ['5-8', 5, 8], ['9', 9, 0]];
// "$1,042" inside Arabic stays "$1,042" (not "1,042$"): amounts kept left-to-right
function bidiAmounts(t) { const x = String(t || ''); return /[\u0600-\u06FF]/.test(x) ? x.replace(/(?:[$€]\s?\d[\d,.]*|\d[\d,.]*\s?(?:USD|EUR|EGP|ج\.م))/g, (m) => '\u2066' + m + '\u2069') : x; }
const TABS = [['ask', 'awTabAsk'], ['offers', 'awTabOffers'], ['top', 'awTabTop'], ['cities', 'awTabCities'], ['price', 'awTabPrice']];

class Component extends DCLogic {
  state = { open: false, teaser: false, wave: false, talk: false, tPrev: false, tNext: false, tab: 'ask', draft: '', chat: [], busy: false, rec: false, note: '', w: 1280, other: false, say: '',
    ai: '', pType: 'all', pBudget: 0, pMin: '', pMax: '', pCity: '', pLen: '', M: null, tick: 0 };

  componentDidMount() {
    if (!document.getElementById(CSS_ID)) { const st = document.createElement('style'); st.id = CSS_ID; st.textContent = CSS; document.head.appendChild(st); }
    this._onResize = () => this.setState({ w: window.innerWidth });
    window.addEventListener('resize', this._onResize);
    this.setState({ w: window.innerWidth });
    Promise.all([import('./tour-data.js'), import('./tour-deals.js'), import('./tour-places.js'), import('./tour-strings.js'), import('./tour-photos.js'), import('./tour-money.js'), import('./trip-ai.js')])
      .then(([d, g, pl, s, ph, mo, A]) => this.setState({ M: { d: d, g: g, pl: pl, s: s, ph: ph, mo: mo, A: A } })).catch(() => {});
    import('./voice-kit.js').then((VK) => { this._vk = VK; this.setState({ tick: this.state.tick + 1 }); return VK.ai(); }).then((sm) => { this._sample = sm; this.setState({ ai: sm ? 'ready' : 'none' }); }).catch(() => this.setState({ ai: 'none' }));
    const TP = window.TPData;
    if (TP) this._off = TP.onChange(() => this.setState((p) => ({ tick: p.tick + 1 })));
    // this tab's conversation carries on (from another page of the site, or after a reload)
    const was = TP && TP.ai ? TP.ai.current() : null;
    this._ev = was && was.ev ? Object.assign({}, was.ev) : {};
    this._tabs = was && was.tabs ? was.tabs.slice() : [];
    if (was && was.msgs && was.msgs.length) this.setState({ chat: was.msgs.map((m) => ({ role: m.r === 'u' ? 'user' : 'ai', text: m.t, at: m.at, picks: m.picks, filters: m.f || null, plan: m.plan || null, m: m.m, lang: m.lang })) });
    let shown = false;
    try { shown = !!window.sessionStorage.getItem('tp-ai-teaser'); } catch (e) {}
    // a short hello beside the button, once a visit; on a narrow screen it waits for the chat's to go
    let tries = 0;
    const show = () => {
      if (this.state.open) return;
      if (this.state.w < 760 && document.querySelector('[data-tp="chat-teaser"]') && tries++ < 4) { this._teaserT = setTimeout(show, 6000); return; }
      this.setState({ teaser: true, talk: true });
      this.wave();
      try { window.sessionStorage.setItem('tp-ai-teaser', '1'); } catch (e) {}
      this._talkOff = setTimeout(() => this.setState({ talk: false }), 3000);
      this._teaserOff = setTimeout(() => this.setState({ teaser: false }), 14000);
    };
    if (!shown) this._teaserT = setTimeout(show, 20000);
    // the robot waves hello as it arrives, then now and again until the visitor has opened it
    this._waveT = setTimeout(() => this.wave(), 1500);
    this._idle = setInterval(() => { if (!this._seen && !this.state.open && !this.state.teaser && !document.hidden) this.wave(); }, 30000);
    this._onOther = (e) => { const dt = (e && e.detail) || {}; if (dt.who !== 'ai') this.setState({ other: !!dt.open }); };
    window.addEventListener('tp-widget', this._onOther);
  }
  // (the runtime hands over only the previous props, so the last state seen is kept here)
  componentDidUpdate() {
    const s = this.state, was = this._seenUi || {};
    this._seenUi = { open: s.open, tab: s.tab, lang: this.props.lang, M: s.M };
    if (was.tab && s.tab !== was.tab && s.tab !== 'ask' && this._tabs && this._tabs.indexOf(s.tab) < 0) { this._tabs.push(s.tab); this.record(); }
    if (!s.open) { this._tabsEl = null; return; }
    this.bindTabs();
    if (!was.open || was.lang !== this.props.lang || was.M !== s.M) { this.tabsSync(); this.tabIntoView(false); }
    else if (was.tab !== s.tab) this.tabIntoView(true);
  }
  // ---- the tab row: a slider when the tabs don't fit ----
  // Arrows show on the side that has more, the edges fade, and it moves by swipe, drag,
  // mouse wheel, the arrows or the keyboard; the chosen tab is always brought into view.
  tabsEl() { return document.querySelector('[data-tp="ai-tabbar"]'); }
  bindTabs() {
    const el = this.tabsEl();
    if (!el || el === this._tabsEl) return;
    this._tabsEl = el;
    const sync = () => this.tabsSync();
    el.addEventListener('scroll', sync, { passive: true });
    el.addEventListener('wheel', (e) => {
      if (el.scrollWidth <= el.clientWidth + 1 || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      e.preventDefault();
      el.scrollLeft += (getComputedStyle(el).direction === 'rtl' ? -1 : 1) * e.deltaY;
    }, { passive: false });
    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0 || el.scrollWidth <= el.clientWidth + 1) return;
      const x0 = e.clientX, s0 = el.scrollLeft;
      let moved = false;
      const move = (ev) => {
        const dx = ev.clientX - x0;
        if (!moved && Math.abs(dx) > 5) { moved = true; el.style.cursor = 'grabbing'; }
        if (moved) el.scrollLeft = s0 - dx;
      };
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        el.style.cursor = '';
        if (!moved) return;
        // a drag is not a click on the tab it ends on
        const stop = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
        el.addEventListener('click', stop, { capture: true, once: true });
        setTimeout(() => el.removeEventListener('click', stop, { capture: true }), 0);
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    });
    if (this._ro) this._ro.disconnect();
    if (typeof ResizeObserver === 'function') { this._ro = new ResizeObserver(sync); this._ro.observe(el); }
    sync();
  }
  tabsSync() {
    const el = this.tabsEl();
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth, pos = Math.abs(el.scrollLeft);
    const prev = max > 2 && pos > 2, next = max > 2 && pos < max - 2;
    if (prev !== this.state.tPrev || next !== this.state.tNext) this.setState({ tPrev: prev, tNext: next });
  }
  tabIntoView(smooth) {
    const el = this.tabsEl();
    const b = el && el.querySelector('[aria-selected="true"]');
    if (!b) return;
    const er = el.getBoundingClientRect(), br = b.getBoundingClientRect(), pad = 42;
    let d = 0;
    if (br.left < er.left + pad) d = br.left - (er.left + pad);
    else if (br.right > er.right - pad) d = br.right - (er.right - pad);
    if (Math.abs(d) > 1) el.scrollBy({ left: d, behavior: smooth ? 'smooth' : 'auto' });
  }
  // dir: 1 toward the last tab, -1 toward the first
  tabsPage(dir) {
    const el = this.tabsEl();
    if (!el) return;
    const rtl = getComputedStyle(el).direction === 'rtl';
    el.scrollBy({ left: (rtl ? -1 : 1) * dir * Math.max(120, el.clientWidth * 0.7), behavior: 'smooth' });
  }
  pickTab(id) {
    this.setState({ tab: id, note: '' });
  }
  componentWillUnmount() {
    if (this._ro) this._ro.disconnect();
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('tp-widget', this._onOther);
    if (this._off) this._off();
    clearTimeout(this._teaserT); clearTimeout(this._teaserOff); clearTimeout(this._talkOff);
    clearTimeout(this._waveT); clearTimeout(this._waveOff); clearInterval(this._idle);
    if (this._ctl) this._ctl.abort();
    if (this._vk) { this._vk.stopListening(); this._vk.stopSpeaking(); }
  }
  lang() { return this.props.lang === 'ar' ? 'ar' : 'en'; }
  L() { const M = this.state.M; return (M && (this.lang() === 'ar' ? M.s.AR : M.s.EN)) || {}; }
  broadcast(open) { try { window.dispatchEvent(new CustomEvent('tp-widget', { detail: { who: 'ai', open: !!open } })); } catch (e) {} }
  // kept left-to-right inside Arabic lines, so "$2,360" never reads "2,360$"
  money(usd) { const M = this.state.M, v = M ? M.mo.format(usd || 0, this.props.cur || 'usd', !!this.props.resident) : '$' + Math.round(usd || 0); return this.lang() === 'ar' ? '\u2066' + v + '\u2069' : v; }
  inCur(usd) { const M = this.state.M; return M ? M.mo.raw(usd, this.props.cur || 'usd', !!this.props.resident) : usd; }
  count(n, k) { return countOf(n, k, this.lang() === 'ar'); }
  scrollEnd() { requestAnimationFrame(() => { const el = document.querySelector('[data-tp="ai-body"]'); if (el) el.scrollTop = el.scrollHeight; }); }
  now() { const TP = window.TPData; return TP && TP.now ? TP.now() : Date.now(); }
  // The conversation as the team reads it in Admin → AI chats (tp-store keeps it).
  record(ev, chat) {
    const TP = window.TPData, M = this.state.M;
    if (!TP || !TP.ai) return;
    if (ev) Object.keys(ev).forEach((k) => { this._ev[k] = ev[k]; });
    const list = chat || this.state.chat;
    TP.ai.save({ lang: this.lang(), tabs: this._tabs, ev: this._ev, msgs: list.map((c) => {
      const o = { r: c.role === 'user' ? 'u' : 'a', t: c.text || '', at: c.at, picks: c.picks, f: c.filters, m: c.m, lang: c.lang };
      if (c.plan && M) { const pr = M.A.planPrice(c.plan); o.plan = Object.assign({}, c.plan, { per: pr.per, total: pr.total }); }
      return o;
    }) });
  }
  // what came of it: a trip opened (view) or booked (go) from the assistant, the plan to the App or the team
  mark(k, id) {
    if (!id) { this.record({ [k]: 1 }); return; }
    const L = Array.isArray(this._ev[k]) ? this._ev[k].slice() : [];
    if (L.indexOf(id) < 0) L.push(id);
    this.record({ [k]: L.slice(-8) });
  }
  newChat() {
    const TP = window.TPData;
    if (this._ctl) this._ctl.abort();
    this._ctl = null;
    if (this._vk) { this._vk.stopListening(); this._vk.stopSpeaking(); }
    if (TP && TP.ai) TP.ai.clear();
    this._ev = {}; this._tabs = [];
    this.setState({ chat: [], busy: false, rec: false, say: '', note: '', draft: '', tab: 'ask' });
  }
  wave() {
    clearTimeout(this._waveOff);
    this.setState({ wave: true });
    this._waveOff = setTimeout(() => this.setState({ wave: false }), 2600);
  }
  openPanel(tab) {
    this._seen = true;
    clearTimeout(this._waveOff); clearTimeout(this._talkOff);
    this.setState({ open: true, teaser: false, wave: false, talk: false, tab: tab || this.state.tab, note: '' });
    this.broadcast(true);
    const TP = window.TPData;
    if (TP && TP.track) TP.track.event('aiOpen');
    setTimeout(() => { if (this.state.w >= 760) { const el = document.querySelector('[data-tp="ai-input"]'); if (el) el.focus(); } }, 80);
  }
  closePanel() {
    if (this._vk) { this._vk.stopListening(); this._vk.stopSpeaking(); }
    this.setState({ open: false, rec: false, say: '' });
    this.broadcast(false);
  }
  go(hash) { this.closePanel(); window.location.hash = hash; }
  book(id) {
    const TP = window.TPData;
    if (TP && TP.track) TP.track.event('aiBook', id);
    this.mark('go', id);
    this.go(TP && TP.session() ? '#/flow/' + id : '#/book/' + id);
  }
  ctx() {
    const M = this.state.M, TP = window.TPData;
    const progs = M.d.PROGRAMS, pop = M.A.popularity(TP ? TP.db() : null, progs);
    return { progs: progs, deals: M.g.DEALS, cities: M.d.CITIES, places: M.pl.PLACES, top: pop.top, pop: pop, lang: this.lang() };
  }

  // ---- asking ----
  ask(text) {
    const t = String(text || '').trim(), M = this.state.M;
    if (!t || !M || this.state.busy) return;
    const TP = window.TPData, VK = this._vk, L = this.L();
    if (TP && TP.track) TP.track.event('ai');
    const history = this.state.chat.map((c) => ({ role: c.role, text: c.text }));
    const own = VK ? VK.detectLang(t) : '';
    const chat = this.state.chat.concat([{ role: 'user', text: t, at: this.now(), lang: own || '' }]);
    this.setState({ chat: chat, draft: '', tab: 'ask', note: '', busy: true });
    this.scrollEnd();
    this.record(null, chat);
    const ctx = this.ctx();
    ctx.lang = own && (own === 'ar' || own === 'en' || (VK && VK.lang(own))) ? own : this.lang();
    const local = () => Object.assign(this.localAnswer(t, ctx), { m: 'l' });
    const done = (a) => {
      const next = this.state.chat.concat([Object.assign({ role: 'ai', at: this.now() }, a)]);
      this.setState({ chat: next, busy: false });
      this.scrollEnd();
      this.record(null, next);
    };
    if (this.state.ai === 'ready' && this._sample) {
      this._ctl = typeof AbortController === 'function' ? new AbortController() : null;
      M.A.ask(this._sample, t, history, ctx, this._ctl ? this._ctl.signal : undefined).then((a) => {
        this._ctl = null;
        if (!a.reply && !a.picks.length && !a.plan) { done(local()); return; }
        const f = a.filters, real = !!f && (f.type !== 'all' || f.min || f.max || f.cities.length || f.minDays || f.maxDays);
        done({ text: a.reply, picks: a.picks, filters: real ? f : null, plan: a.plan, m: 'c' });
      }, (e) => {
        this._ctl = null;
        const code = (e && e.code) || 'upstream_error';
        if (code === 'cancelled') { this.setState({ busy: false }); return; }
        const patch = {};
        if (VK && VK.aiOff()) { patch.ai = 'off'; }
        patch.note = code === 'rate_limited' ? (L.awBusy || '') : (code === 'not_granted' ? (L.awNoGrant || '') : '');
        this.setState(patch);
        done(local());
      });
    } else setTimeout(() => done(local()), 350);
  }
  // What the smart search answers on its own.
  localAnswer(t, ctx) {
    const M = this.state.M, A = M.A;
    // answer in the language of the question when it is one the site speaks
    const L = ctx.lang === 'ar' ? M.s.AR : (ctx.lang === 'en' ? M.s.EN : this.L());
    const settings = window.TPData && window.TPData.db() ? window.TPData.db().settings || {} : {};
    const q = A.parse(t, ctx.cities, settings.usdEgp);
    if (q.offers) return { text: L.awOffersReply || '', picks: A.offers(ctx.deals, ctx.progs).slice(0, 3).map((x) => x.id) };
    if (q.popular) return { text: L.awTopReply || '', picks: ctx.top.slice(0, 3).map((x) => x.id) };
    if (q.topCities) { setTimeout(() => this.setState({ tab: 'cities' }), 900); return { text: L.awCitiesReply || '' }; }
    // nothing to go on yet: say what helps, and start from the favourites
    if (q.type === 'all' && !q.min && !q.max && !q.cities.length && !q.days && !q.pax && !q.hotel && !q.plan) return { text: L.awGeneric || '', picks: ctx.top.slice(0, 3).map((x) => x.id) };
    const f = { type: q.plan ? 'all' : q.type, min: q.min, max: q.max, cities: q.cities, minDays: q.days ? Math.max(1, q.days - 2) : 0, maxDays: q.days ? q.days + 2 : 0 };
    const hits = A.search(ctx.progs, f, ctx.pop);
    if (q.plan || (!hits.length && (q.cities.length || q.days))) {
      const plan = A.localPlan(q, ctx);
      return { text: (hits.length ? (L.awPlanAlso || '') : (L.awPlanReply || '')), picks: hits.slice(0, 2).map((p) => p.id), filters: f, plan: plan };
    }
    if (!hits.length) return { text: L.awNothing || '', filters: f };
    return { text: (hits.length === 1 ? (L.awFoundOne || '') : (L.awFoundN || '').replace('{n}', hits.length)), picks: hits.slice(0, 3).map((p) => p.id), filters: f };
  }
  stop() { if (this._ctl) this._ctl.abort(); this._ctl = null; this.setState({ busy: false }); }
  showAll(f) {
    const b = BUDGETS.findIndex((x) => x[0] === (f.min || 0) && x[1] === (f.max || 0));
    this.setState({ tab: 'price', pType: f.type || 'all', pBudget: b > -1 ? b : -1, pMin: f.min ? String(this.inCur(f.min)) : '', pMax: f.max ? String(this.inCur(f.max)) : '',
      pCity: f.cities && f.cities.length ? f.cities[0] : '', pLen: f.minDays || f.maxDays ? this.lenFor(f) : '' });
  }
  lenFor(f) {
    const d = f.maxDays || f.minDays;
    return d <= 1 ? '1' : (d <= 4 ? '2-4' : (d <= 8 ? '5-8' : '9'));
  }
  planText(p) {
    const M = this.state.M, L = this.L(), ar = this.lang() === 'ar';
    const cn = (id) => { const c = M.d.CITIES.filter((x) => x.id === id)[0]; return c ? (ar ? c.ar : c.en) : id; };
    const pn = (id) => { const x = M.pl.PLACES.filter((y) => y.id === id)[0]; return x ? (ar ? x.ar : x.en).name : id; };
    const price = M.A.planPrice(p);
    const parts = [(L.awPlanMsg || 'Trip plan from TourPass AI') + ':', p.cities.map((c) => cn(c.id) + ' (' + this.count(c.nights, 'nights') + ')').join(ar ? ' ← ' : ' → '),
      this.count(p.days, 'days') + ' · ' + this.count(p.pax, 'pax') + ' · ' + p.hotel + '★ · ' + (L['awTr_' + p.transport] || p.transport) + ' · ' + (L['awMeal_' + p.meals] || p.meals),
      (L.awAbout || 'about') + ' ' + this.money(price.per) + ' ' + (L.awPerPerson || 'per person')];
    const pl = [];
    p.cities.forEach((c) => (c.places || []).forEach((x) => pl.push(pn(x))));
    if (pl.length) parts.push((L.awPlaces || 'Places') + ': ' + pl.join(', '));
    return parts.join('\n');
  }
  toApp(p) {
    const TP = window.TPData, L = this.L();
    if (!TP || !TP.plan) return;
    TP.plan.set(p);
    this.mark('app');
    if (TP.session()) { this.go('#/app'); return; }
    this.setState({ note: L.awSignInFirst || '' });
    setTimeout(() => this.go('#/book'), 1200);
  }
  toTeam(p) {
    const text = this.planText(p);
    this.mark('team');
    this.closePanel();
    try { window.dispatchEvent(new CustomEvent('tp-chat-open', { detail: { text: text } })); } catch (e) {}
  }
  mic() {
    const VK = this._vk, L = this.L();
    if (!VK) return;
    if (this.state.rec) { VK.stopListening(); return; }
    if (!VK.canListen()) { this.setState({ note: (L.cwNoMic || '') + ' ' + (L['cwHelp_' + VK.dictationHint()] || '') }); return; }
    this._base = this.state.draft;
    this._keep = false;
    this.setState({ rec: true, note: '', tab: 'ask' });
    VK.listen({
      loc: VK.locFor(this.lang()),
      onText: (fin, mid) => { if (this.state.rec && !this._keep) this.setState({ draft: VK.joinSpeech(this._base, (fin + ' ' + mid).trim()) }); },
      onEnd: (err, fin) => {
        const said = VK.joinSpeech(this._base, fin);
        const keep = this._keep;
        this._keep = false;
        this.setState({ rec: false, draft: keep ? this.state.draft : said, note: err && err !== 'no-speech' ? ((L.cwNoMic || '') + ' ' + (L['cwHelp_' + VK.dictationHint()] || '')) : '' });
        // spoken: ask right away
        if (!err && !keep && fin) this.ask(said);
      }
    });
  }
  speak(i, text) {
    const VK = this._vk;
    if (!VK) return;
    const key = 'a' + i;
    if (this.state.say === key) { VK.stopSpeaking(); this.setState({ say: '' }); return; }
    this.setState({ say: key });
    const l = VK.detectLang(text) || this.lang();
    VK.speak(text, { lang: l, voice: 'woman' }).then(() => { if (this.state.say === key) this.setState({ say: '' }); }, () => this.setState({ say: '' }));
  }

  card(p, M, ar, L, deals, pop) {
    const d = deals.filter((x) => x.id === p.id)[0];
    const typeN = (M.d.TYPES.filter((x) => x.id === p.type)[0] || {})[ar ? 'ar' : 'en'] || '';
    const price = d ? Math.round(p.price * (100 - d.off) / 100) : p.price;
    const img = M.ph.programPhoto(p.id, 240);
    const n = pop ? pop.byProg[p.id] || 0 : 0;
    return { id: p.id, title: (ar ? p.ar : p.en).title, meta: [typeN, (ar ? p.ar : p.en).dur, '★ ' + p.rating].filter(Boolean).join(' · '),
      price: this.money(price), was: this.money(p.price), hasDeal: !!d, off: d ? '-' + d.off + '%' : '', tone: p.tone || '#DDE6E4', img: img ? 'url("' + img + '")' : 'none', n: n,
      view: () => { this.mark('view', p.id); this.go('#/program/' + p.id); }, book: () => this.book(p.id) };
  }

  renderVals() {
    const s = this.state, L = this.L(), M = s.M, ar = this.lang() === 'ar', VK = this._vk;
    const phone = s.w < 560, narrow = s.w < 760;
    const edge = phone ? '16px' : '22px';
    const base = {
      dir: ar ? 'rtl' : 'ltr', font: FONT[ar ? 'ar' : 'en'], L: L, edge: edge, edgeB: 'calc(' + edge + ' + env(safe-area-inset-bottom,0px))', size: phone ? '58px' : '62px',
      teaserB: 'calc(' + (phone ? '88px' : '98px') + ' + env(safe-area-inset-bottom,0px))',
      showLauncher: !(s.open && phone) && !(s.other && narrow), open: s.open, notOpen: !s.open, openStr: s.open ? 'true' : 'false',
      waveStr: s.wave && !s.open ? '1' : '0', talkStr: s.talk && !s.open ? '1' : '0', busyStr: s.busy ? '1' : '0',
      showTeaser: s.teaser && !s.open && !(s.other && narrow),
      toggle: () => (this.state.open ? this.closePanel() : this.openPanel()), openFromTeaser: () => this.openPanel('ask'),
      closeTeaser: (e) => { if (e && e.stopPropagation) e.stopPropagation(); this.setState({ teaser: false }); }, close: () => this.closePanel(),
      pRight: phone ? '0' : edge, pBottom: phone ? '0' : 'calc(100px + env(safe-area-inset-bottom,0px))', pTop: phone ? '0' : 'auto',
      pW: phone ? '100%' : 'min(404px,calc(100vw - 44px))', pH: phone ? '100%' : 'min(660px,calc(100vh - 130px))', pR: phone ? '0' : '18px',
      headTop: phone ? 'max(12px,env(safe-area-inset-top,0px))' : '12px', footBottom: phone ? 'max(10px,env(safe-area-inset-bottom,0px))' : '10px',
      modeLabel: s.ai === 'ready' ? (L.awModeAi || 'Claude') : (L.awModeLocal || 'Smart search'),
      tAsk: s.tab === 'ask', tOffers: s.tab === 'offers', tTop: s.tab === 'top', tCities: s.tab === 'cities', tPrice: s.tab === 'price',
      tabs: TABS.map((x) => {
        const on = s.tab === x[0];
        return { label: L[x[1]] || x[0], on: on ? 'true' : 'false', ti: on ? '0' : '-1', bg: on ? '#EBFA9E' : 'rgba(255,255,255,.08)', fg: on ? '#1C2436' : '#fff', bd: on ? '#EBFA9E' : 'rgba(255,255,255,.22)', pick: () => this.pickTab(x[0]) };
      }),
      tPrev: s.tPrev, tNext: s.tNext, tabsPrev: () => this.tabsPage(-1), tabsNext: () => this.tabsPage(1),
      // the edges fade where there are more tabs (left/right swap in Arabic)
      tabMask: (() => {
        const L0 = ar ? s.tNext : s.tPrev, R0 = ar ? s.tPrev : s.tNext;
        if (!L0 && !R0) return 'none';
        return 'linear-gradient(to right,' + (L0 ? 'transparent 10px,#000 50px' : '#000 0') + ',' + (R0 ? '#000 calc(100% - 50px),transparent calc(100% - 10px)' : '#000 100%') + ')';
      })(),
      tabKeys: (e) => {
        const i = TABS.findIndex((x) => x[0] === this.state.tab);
        let j = -1;
        if (e.key === 'ArrowRight') j = ar ? i - 1 : i + 1;
        else if (e.key === 'ArrowLeft') j = ar ? i + 1 : i - 1;
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = TABS.length - 1;
        else return;
        if (e.preventDefault) e.preventDefault();
        j = (j + TABS.length) % TABS.length;
        this.pickTab(TABS[j][0]);
        requestAnimationFrame(() => { const b = document.querySelectorAll('[data-tp="ai-tab"]')[j]; if (b) b.focus({ preventScroll: true }); });
      },
      noChat: !s.chat.length, hasChat: s.chat.length > 0, newChat: () => this.newChat(), chat: [], thinking: s.busy, stop: () => this.stop(),
      ideas: ['awIdea1', 'awIdea2', 'awIdea3', 'awIdea4'].map((k) => ({ label: L[k] || '', use: () => this.ask(L[k] || '') })),
      hasNote: !!s.note, note: s.note,
      rec: s.rec, recStr: s.rec ? 'true' : 'false', canMic: !!VK, mic: () => this.mic(), micLabel: s.rec ? (L.cwMicStop || 'Stop') : (L.awMic || 'Speak'),
      micBd: s.rec ? '#EA4335' : '#D9DEE5', micBg: s.rec ? '#EA4335' : '#fff', micFg: s.rec ? '#fff' : '#1C2436', micAnim: s.rec ? 'awRec 1.3s ease-out infinite' : 'none',
      liveLine: (L.cwListening || 'Listening…') + (VK ? ' · ' + VK.speechName(VK.locFor(this.lang()), ar ? 'ar' : 'en') : ''),
      draft: s.draft, onDraft: (e) => { if (this.state.rec && this._vk) { this._keep = true; this._vk.stopListening(); } this.setState({ draft: e.target.value }); },
      ph: s.rec ? (L.cwListening || 'Listening…') : (L.awPh || ''), send: (e) => { if (e && e.preventDefault) e.preventDefault(); this.ask(this.state.draft); },
      sendFlip: ar ? 'scaleX(-1)' : 'none',
      offerCards: [], topRows: [], cityRows: [], typeChips: [], budgetChips: [], cityOpts: [], lenOpts: [], results: [], noResults: false, hasReset: false
    };
    if (!M) return base;
    const A = M.A, progs = M.d.PROGRAMS, deals = M.g.DEALS, TP = window.TPData;
    const pop = A.popularity(TP ? TP.db() : null, progs);
    const P = {};
    progs.forEach((p) => { P[p.id] = p; });
    const cn = (id) => { const c = M.d.CITIES.filter((x) => x.id === id)[0]; return c ? (ar ? c.ar : c.en) : id; };
    const arrow = ar ? '←' : '→';
    base.chat = s.chat.map((c, i) => {
      const user = c.role === 'user';
      const cards = (c.picks || []).filter((id) => P[id]).map((id) => this.card(P[id], M, ar, L, deals, pop));
      const f = c.filters || null;
      const all = f ? A.search(progs, f, pop) : [];
      let plan = null;
      if (c.plan) {
        const pr = A.planPrice(c.plan);
        const pl = [];
        c.plan.cities.forEach((x) => (x.places || []).forEach((y) => { const q = M.pl.PLACES.filter((z) => z.id === y)[0]; if (q) pl.push((ar ? q.ar : q.en).name); }));
        plan = {
          title: c.plan.title || (c.plan.cities.map((x) => cn(x.id)).join(' · ') + ' · ' + this.count(c.plan.days, 'days')),
          stops: c.plan.cities.map((x, k) => ({ name: cn(x.id), nights: this.count(x.nights, 'nights'), arrow: k < c.plan.cities.length - 1 })), arrow: arrow,
          hasPlaces: pl.length > 0, places: (L.awPlaces || 'Places') + ': ' + pl.join(' · '),
          facts: [this.count(c.plan.days, 'days'), this.count(c.plan.pax, 'pax'), c.plan.hotel + '★', L['awTr_' + c.plan.transport] || c.plan.transport, L['awMeal_' + c.plan.meals] || c.plan.meals].join(' · '),
          perLabel: L.awPerPersonFrom || 'Per person, about', per: this.money(pr.per), total: (L.awTotal || 'Total') + ' (' + this.count(c.plan.pax, 'pax') + '): ' + this.money(pr.total),
          toApp: () => this.toApp(c.plan), toTeam: () => this.toTeam(c.plan)
        };
      }
      const saying = s.say === 'a' + i;
      return {
        ai: !user, just: user ? 'flex-end' : 'flex-start', maxW: user ? '82%' : 'calc(100% - 36px)', radius: user ? '14px 4px 14px 14px' : '4px 14px 14px 14px',
        bg: user ? '#1C2436' : '#fff', fg: user ? '#fff' : '#1C2436', hasText: !!c.text, text: bidiAmounts(c.text), cards: cards,
        hasMore: !!f && all.length > cards.length, moreLabel: (L.awSeeAll || 'See all {n} matches').replace('{n}', all.length), more: () => this.showAll(f),
        hasPlan: !!plan, plan: plan || { stops: [], toApp: () => {}, toTeam: () => {} },
        canSay: !user && !!c.text && !!VK && VK.canSpeak(), sayWord: saying ? (L.cwStop || 'Stop') : (L.cwListen || 'Listen'), sayFg: saying ? '#D93025' : '#2A514C', say: () => this.speak(i, c.text)
      };
    });
    // offers
    const now = TP ? TP.now() : Date.now();
    base.offerCards = A.offers(deals, progs).map((o) => {
      const c = this.card(o.p, M, ar, L, deals, pop);
      return Object.assign(c, { ends: (L.awEnds || 'Ends in {h}h').replace('{h}', o.endsIn) + (o.seats ? ' · ' + (L.awSeats || '{n} seats left').replace('{n}', o.seats) : ''), img: (M.ph.programPhoto(o.id, 640) ? 'url("' + M.ph.programPhoto(o.id, 640) + '")' : 'none') });
    });
    // most booked
    base.topRows = pop.top.slice(0, 6).map((x, k) => {
      const c = this.card(x.p, M, ar, L, deals, pop);
      return Object.assign(c, { rank: String(k + 1), rankFg: k === 0 ? '#C08A00' : (k < 3 ? '#2A514C' : '#8A9099'),
        meta: this.count(x.n, 'bookings') + ' · ★ ' + x.p.rating });
    });
    // most visited cities
    const maxPax = Math.max.apply(null, pop.cities.map((c) => c.pax).concat([1]));
    base.cityRows = pop.cities.slice(0, 7).map((c) => {
      const img = M.ph.cityPhoto(c.id, 200);
      return { name: cn(c.id), meta: this.count(c.pax, 'pax'), pct: Math.max(6, Math.round(c.pax / maxPax * 100)) + '%', img: img ? 'url("' + img + '")' : 'none',
        trips: () => this.setState({ tab: 'price', pCity: c.id, pType: 'all', pBudget: 0, pMin: '', pMax: '', pLen: '' }) };
    });
    // price search
    const types = [['all', L.awAll || 'All']].concat(M.d.TYPES.map((t) => [t.id, ar ? t.ar : t.en]));
    const chip = (on) => ({ bg: on ? '#1C2436' : '#fff', fg: on ? '#EBFA9E' : '#1C2436', bd: on ? '#1C2436' : '#D9DEE5', on: on ? 'true' : 'false' });
    base.typeChips = types.map((t) => Object.assign(chip(s.pType === t[0]), { label: t[1], pick: () => this.setState({ pType: t[0] }) }));
    const bl = (b) => (!b[0] && !b[1] ? (L.awAnyPrice || 'Any price') : (!b[0] ? (L.awUnder || 'Under {x}').replace('{x}', this.money(b[1])) : (!b[1] ? this.money(b[0]) + '+' : this.money(b[0]) + '–' + this.money(b[1]))));
    base.budgetChips = BUDGETS.map((b, k) => Object.assign(chip(s.pBudget === k), { label: bl(b), pick: () => this.setState({ pBudget: k, pMin: b[0] ? String(this.inCur(b[0])) : '', pMax: b[1] ? String(this.inCur(b[1])) : '' }) }));
    const code = M.mo.find(this.props.cur || 'usd').code;
    base.minLabel = (L.awMin || 'Min') + ' (' + code + ')'; base.maxLabel = (L.awMax || 'Max') + ' (' + code + ')';
    base.pMin = s.pMin; base.pMax = s.pMax; base.pCity = s.pCity; base.pLen = s.pLen;
    base.onMin = (e) => this.setState({ pMin: e.target.value.replace(/[^\d]/g, ''), pBudget: -1 });
    base.onMax = (e) => this.setState({ pMax: e.target.value.replace(/[^\d]/g, ''), pBudget: -1 });
    base.onCity = (e) => this.setState({ pCity: e.target.value });
    base.onLen = (e) => this.setState({ pLen: e.target.value });
    base.cityOpts = [{ value: '', label: L.awAnyCity || 'Any city' }].concat(M.d.CITIES.map((c) => ({ value: c.id, label: ar ? c.ar : c.en })));
    const dw = ar ? 'أيام' : 'days';
    base.lenOpts = LENS.map((x) => ({ value: x[0], label: !x[0] ? (L.awAnyLength || 'Any length') : (x[0] === '1' ? this.count(1, 'days') : (x[0] === '9' ? '9+ ' + dw : x[0].replace('-', '–') + ' ' + dw)) }));
    const len = LENS.filter((x) => x[0] === s.pLen)[0] || LENS[0];
    const typed = (v, up) => { const n = parseInt(v, 10); if (!(n > 0)) return 0; const u = M.mo.toUsd(n, this.props.cur || 'usd', !!this.props.resident); return up ? Math.ceil(u) : Math.floor(u); };
    const f = { type: s.pType, min: typed(s.pMin, false), max: typed(s.pMax, true), cities: s.pCity ? [s.pCity] : [], minDays: len[1], maxDays: len[2] };
    const hits = A.search(progs, f, pop);
    base.results = hits.map((p) => this.card(p, M, ar, L, deals, pop));
    base.noResults = !hits.length;
    base.resultLine = this.count(hits.length, 'trips');
    base.hasReset = s.pType !== 'all' || !!s.pMin || !!s.pMax || !!s.pCity || !!s.pLen;
    base.reset = () => this.setState({ pType: 'all', pBudget: 0, pMin: '', pMax: '', pCity: '', pLen: '' });
    base.planFromSearch = () => {
      const q = { cities: f.cities.length ? f.cities : [], days: f.maxDays || f.minDays || 0, pax: 2, hotel: 0 };
      const plan = A.localPlan(q, this.ctx());
      this.setState({ tab: 'ask', chat: this.state.chat.concat([{ role: 'ai', text: L.awPlanReply || '', plan: plan }]) });
      this.scrollEnd();
    };
    return base;
  }
}

;return (typeof Component!=="undefined"&&Component)||undefined;
};
