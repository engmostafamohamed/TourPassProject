(window.__DC_LOGIC = window.__DC_LOGIC || {})["782ev4_84101"] = function (DCLogic, StreamableLogic, React) {

const TONES = ['#CFF2ED', '#E4F79B', '#E7DBF7', '#F6DCCB', '#D8E4F5'];
// Demo accounts. Sign-in is checked against these static records — no backend.
const ACCOUNTS_DEMO = [
  {
    phone: '1015205152', pass: 'tourpass2026', name: 'Mostafa Mohammed', email: 'eng.mostafa155@gmail.com',
    trips: [
      { id: 'eg11', date: '14 October 2026', dateAr: '١٤ أكتوبر ٢٠٢٦', past: false },
      { id: 'dahabday', date: '2 March 2026', dateAr: '٢ مارس ٢٠٢٦', past: true }
    ]
  },
  {
    phone: '1012345678', pass: 'nile1234', name: 'Sarah Whitfield', email: 'sarah@example.com',
    trips: [
      { id: 'cruise', date: '3 December 2026', dateAr: '٣ ديسمبر ٢٠٢٦', past: false }
    ]
  },
  {
    phone: '1098765432', pass: 'siwa1234', name: 'Youssef Kamal', email: 'youssef@example.com',
    trips: [
      { id: 'whitedesert', date: '21 November 2026', dateAr: '٢١ نوفمبر ٢٠٢٦', past: false },
      { id: 'abusimbel', date: '8 January 2026', dateAr: '٨ يناير ٢٠٢٦', past: true }
    ]
  }
];
// Accounts come from the shared data (Admin → Customers) once it exists; the
// three demo sign-ins above are the same people.
const ACCOUNTS = ACCOUNTS_DEMO.slice();
const KNOWN = [];
function syncAccounts() {
  const live = (window.TPData && window.TPData.accounts()) || null;
  ACCOUNTS.length = 0;
  (live || ACCOUNTS_DEMO).forEach((a) => ACCOUNTS.push(a));
  KNOWN.length = 0;
  ACCOUNTS.forEach((a) => KNOWN.push(a.phone));
}
syncAccounts();
const PAGES = ['home','programs','program','destinations','book','trip','account','about','guides','careers','blog','post','faq','contact','styleguide','404'];
const MONTHS = {
  en: ['January','February','March','April','May','June','July','August','September','October','November','December'],
  ar: ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر']
};
const WDAYS = {
  en: ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],
  ar: ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت']
};

// A transparent pixel: what a photo frame points at until its URL resolves,
// so no request is ever made for an unresolved template hole.
const PX = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

class Component extends DCLogic {
  state = {
    minRate: 0, filtersOpen: false,
    page: 'home', lang: 'en', pagesOpen: false, menuOpen: false, langOpen: false, width: 1280,
    city: 'all', ptype: 'all', sel: 'eg11', faqOpen: 0, day: 0, dealIx: 0,
    zoom: '', band: 'all', cur: 'usd', resident: false, curOpen: false, idOpen: false, natId: '', idErr: '', pmin: null, pmax: null, mf: {}, mfOpen: false, dragging: false, pcity: 'all', popen: '', trSort: 'asc', authPhone: '', loginid: '', loginNotice: '', resetCh: 'sms', codeSent: false, phoneOk: false, emailSent: false, emailOk: false, bstep: 'login', pick: null, bbusy: false, bname: '', bemail: '', bphone: '', bcode1: '', bcode2: '', bpass: '', bpass2: '', berr: {}, resent: false, loginpass: '',
    name: '', email: '', msg: '', errors: {}, sent: false,
    data: null
  };

  componentDidMount() {
    Promise.all([import('./tour-data.js'), import('./tour-strings.js'), import('./tour-stops.js'), import('./tour-deals.js'), import('./tour-places.js'), import('./tour-photos.js'), import('./tour-money.js'), import('./site-layout.js'), import('./tour-i18n.js')])
      .then(([d, s, k, g, pl, ph, mo, sl, i18]) => this.setState({ ph: ph, mo: mo, sl: sl, i18: i18, data: { CITIES: d.CITIES, TYPES: d.TYPES, PROGRAMS: d.PROGRAMS, BASE_PROGRAMS: d.BASE_PROGRAMS, mergeProgram: d.mergeProgram, dayInfo: d.dayInfo, guideOf: d.guideOf, BANDS: d.BANDS, EN: s.EN, AR: s.AR, STOPS: k.STOPS, GUIDE: k.GUIDE, TIMELINE: k.TIMELINE, DEALS: g.DEALS, DEAL_T: g.DEAL_T, PLACES: pl.PLACES, PLACE_UI: pl.PLACE_UI } }));
    this._t0 = Date.now();
    this._tick = setInterval(() => this.setState({ now: Date.now() }), 1000);
    this._roll = setInterval(() => this.setState((p) => ({ dealIx: (p.dealIx || 0) + 1 })), 10000);
    this._onHash = () => {
      const full = (window.location.hash || '').replace(/^#\/?/, ''), qi = full.indexOf('?');
      const raw = qi < 0 ? full : full.slice(0, qi);
      const p = raw.split('/')[0] || 'home';
      const arg = raw.split('/')[1];
      const next = { page: PAGES.indexOf(p) > -1 ? p : '404', pagesOpen: false, menuOpen: false, langOpen: false };
      // a section asked for by its name (#/home?sec=why): scrolled to once the page is drawn
      const sec = qi < 0 ? '' : ((/(?:^|&)sec=([a-z]+)/.exec(full.slice(qi + 1)) || [])[1] || '');
      next.goSec = sec ? p + '.' + sec : '';
      next.preview = qi > -1 && /(?:^|&)preview=1/.test(full.slice(qi + 1));
      if (arg) next.sel = arg;
      // #/book/<id> is a trip picked by a visitor who is not signed in yet: kept for
      // them (with any date and travellers already chosen on the Booking page).
      const TPk = window.TPData && window.TPData.pick;
      if (p === 'book' && arg && TPk && !window.TPData.session()) {
        const had = TPk.get();
        next.pick = had && had.program === arg ? had : TPk.set({ program: arg, from: 'website' });
      } else if (TPk) next.pick = TPk.get();
      // the sign-in page shows the trip that is waiting, whichever programme was open before
      if (p === 'book' && !arg && next.pick) next.sel = next.pick.program;
      this.setState(next);
      window.scrollTo(0, 0);
    };
    this._onResize = () => {
      const w = window.innerWidth;
      if (Math.abs(w - this.state.width) > 2) this.setState({ width: w, menuOpen: w > 1040 ? false : this.state.menuOpen });
    };
    this._onKey = (e) => { if (e.key === 'Escape') this.setState({ pagesOpen: false, menuOpen: false, langOpen: false }); };
    window.addEventListener('hashchange', this._onHash);
    window.addEventListener('resize', this._onResize);
    window.addEventListener('keydown', this._onKey);
    let saved = null;
    try { saved = window.localStorage.getItem('tp-lang'); } catch (e) {}
    this.setState({ width: window.innerWidth, lang: saved === 'ar' || saved === 'en' ? saved : (saved || 'en'), pick: window.TPData && window.TPData.pick ? window.TPData.pick.get() : null });
    this.restoreSession();
    // a first visit opens in the language and currency chosen in Admin → Settings
    if (window.TPData) window.TPData.ready().then(() => {
      const S = window.TPData.settings() || {};
      // a saved language the team no longer offers falls back to English
      const okL = (id) => id === 'en' || id === 'ar' || ((S.langs || []).some && (S.langs || []).some((x) => x && x.id === id && x.on !== false));
      if (saved && !okL(this.state.lang)) this.setState({ lang: 'en' });
      if (!saved && S.defLang && S.defLang !== 'en' && okL(S.defLang) && this.state.lang !== S.defLang) this.setState({ lang: S.defLang });
      // (any currency the team shows, except the pound: that one is for verified residents)
      if (S.defCur && S.defCur !== 'usd' && S.defCur !== 'egp') import('./tour-money.js').then((M) => {
        if ((this.state.cur || 'usd') === 'usd' && !this.state.resident && M.CURRENCIES.some((c) => c.id === S.defCur && !c.gated)) this.setState({ cur: S.defCur });
      }, () => {});
    }, () => {});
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
    if (window.location.hash) this._onHash();
    this._seen = new WeakSet();
    this._io = new IntersectionObserver((es) => {
      es.forEach((en) => { if (en.isIntersecting) { en.target.style.opacity = '1'; en.target.style.transform = 'none'; this._io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    this._onScroll = () => {
      if (this._raf) return;
      this._raf = requestAnimationFrame(() => {
        this._raf = null;
        // past the deals bar: the toolbar, now on its own at the top, gets a soft shadow
        const past = (window.scrollY || window.pageYOffset || 0) > 46;
        if (past !== this._past) { this._past = past; if (past) document.documentElement.setAttribute('data-tp-scrolled', ''); else document.documentElement.removeAttribute('data-tp-scrolled'); }
        const vh = window.innerHeight;
        document.querySelectorAll('[data-para]').forEach((el) => {
          const r = el.getBoundingClientRect();
          if (r.bottom < -200 || r.top > vh + 200) return;
          const mid = r.top + r.height / 2 - vh / 2;
          el.style.willChange = 'transform';
          el.style.setProperty('--py', (-mid * parseFloat(el.getAttribute('data-para') || '0.06')).toFixed(1) + 'px');
          el.style.translate = '0 ' + (-mid * parseFloat(el.getAttribute('data-para') || '0.06')).toFixed(1) + 'px';
        });
      });
    };
    window.addEventListener('scroll', this._onScroll, { passive: true });
    this._onScroll();
    this.syncReveal();
  }

  componentDidUpdate() {
    this.syncReveal(); this.applySeo(); this.showSec();
    const lock = !!this.state.menuOpen && this.state.width <= 1040;
    if (lock !== !!this._navLock) { this._navLock = lock; document.documentElement.style.overflow = lock ? 'hidden' : ''; if (lock) document.documentElement.setAttribute('data-tp-menu', ''); else document.documentElement.removeAttribute('data-tp-menu'); }
  }

  // a page switched off in Admin → Settings → Website & pages (the not-found page always answers)
  pageOn(page) {
    const LY = this.state.sl;
    return !LY || page === '404' || LY.pageOn(LY.LAYOUT, page);
  }

  // #/home?sec=why: bring that section into view and mark it for a moment
  showSec() {
    const id = this.state.goSec;
    if (!id || !this.state.data || typeof document === 'undefined') return;
    const el = document.querySelector('[data-sec="' + id + '"]');
    if (!el) return;
    this.setState({ goSec: '' });
    setTimeout(() => {
      const top = el.getBoundingClientRect().top + (window.scrollY || 0) - 90;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      el.style.transition = 'box-shadow .4s ease';
      el.style.boxShadow = 'inset 0 0 0 4px #EBFA9E';
      setTimeout(() => { el.style.boxShadow = 'none'; }, 2200);
    }, 120);
  }

  // The title and description set in Admin → Settings → Search & sharing, in the page's language.
  // What search engines and shared links see, page by page (Admin → Settings → Website & pages →
  // Search & sharing): the title, the description, whether the page may be listed, its address,
  // the sharing card and the structured data. A page without its own title and description gets
  // its name and the site's description; a programme its title and summary.
  applySeo() {
    const s = this.state, M = s.mo, SI = M && M.SITE, d = this.dataFor();
    if (!SI || typeof document === 'undefined') return;
    const ar = s.lang === 'ar', L = d ? (ar ? d.AR : d.EN) : {}, SEO = SI.seo, C = M.CONTACT || {};
    const pick = (p) => (p ? String(ar ? p.ar || p.en : p.en || p.ar || '') : '');
    const brand = String(C.company || 'TourPass').trim() || 'TourPass', site = pick(SEO.title) || brand;
    const page = s.page, P = (SEO.pages || {})[page] || {};
    const NAME = { programs: 'navPrograms', destinations: 'navDestinations', about: 'navAbout', guides: 'navGuides', careers: 'navCareers', blog: 'navBlog', post: 'navPost',
      faq: 'navFaq', contact: 'navContact', styleguide: 'navStyle', '404': 'nfTitle', account: 'myProfile', trip: 'myTrips', book: 'bookNow' };
    const base = SEO.domain || (window.location.origin + window.location.pathname).replace(/\/index\.html$/, '').replace(/\/+$/, '');
    const url = base + '/#/' + (page === 'program' && s.sel ? 'program/' + s.sel : page);
    const abs = (u) => { if (!u || /^(blob|data):/.test(u)) return ''; try { return new URL(u, window.location.href).href; } catch (e) { return ''; } };
    let title = pick(P.title), desc = pick(P.desc), img = '', type = 'website';
    const org = { '@type': 'TravelAgency', '@id': base + '/#org', name: brand, url: base + '/' };
    if (C.phone) org.telephone = C.phone;
    if (C.email) org.email = C.email;
    if (C.address) org.address = C.address;
    if ((SI.social || []).length) org.sameAs = SI.social.map((x) => x.url);
    const graph = [org];
    if (page === 'program' && d) {
      const pr = d.PROGRAMS.filter((x) => x.id === s.sel)[0];
      if (pr) {
        const src = ar ? pr.ar : pr.en, city = pr.cities.map((c) => this.cityName(c, ar)).join(' · ');
        const fill = (tpl) => tpl.replace(/\{title\}/g, src.title).replace(/\{days\}/g, src.dur || '').replace(/\{price\}/g, this.money(pr.price)).replace(/\{city\}/g, city).replace(/\{site\}/g, site).trim();
        title = src.seoTitle || fill(pick(SEO.prog.title)) || src.title + ' · ' + site;
        desc = src.seoDesc || fill(pick(SEO.prog.desc)) || String(src.blurb || '');
        img = abs(this.ppic(pr.id, 1200));
        type = 'product';
        graph.push({ '@type': 'TouristTrip', name: src.title, description: String(src.blurb || ''), url: url, image: img || undefined, provider: { '@id': org['@id'] },
          offers: { '@type': 'Offer', price: String(pr.price), priceCurrency: 'USD', url: url, availability: 'https://schema.org/InStock' } });
      }
    }
    if (!title) title = page === 'home' ? site : (L[NAME[page]] ? L[NAME[page]] + ' · ' + site : site);
    if (!desc) desc = pick(SEO.desc);
    const ph = s.ph;
    if (!img && ph) img = abs(ph.chosen('site', 'share', 1200) || ph.chosen('site', 'hero', 1200) || ph.photo(ph.CITY_PHOTOS.giza, 1200));
    const priv = { book: 1, trip: 1, account: 1, '404': 1, styleguide: 1 };
    const robots = !SEO.index || P.noindex || priv[page] || !this.pageOn(page) ? 'noindex, nofollow' : 'index, follow';
    const sig = [title, desc, robots, url, img, type, ar, SEO.verify, JSON.stringify(graph)].join('|');
    if (this._seoSig === sig) return;
    this._seoSig = sig;
    const meta = (attr, key, val) => {
      let m = document.head.querySelector('meta[' + attr + '="' + key + '"]');
      if (!val) { if (m) m.remove(); return; }
      if (!m) { m = document.createElement('meta'); m.setAttribute(attr, key); document.head.appendChild(m); }
      if (m.getAttribute('content') !== val) m.setAttribute('content', val);
    };
    if (document.title !== title) document.title = title;
    meta('name', 'description', desc);
    meta('name', 'robots', robots);
    meta('name', 'google-site-verification', SEO.verify);
    meta('property', 'og:title', title); meta('property', 'og:description', desc); meta('property', 'og:type', type);
    meta('property', 'og:url', url); meta('property', 'og:image', img); meta('property', 'og:site_name', site); meta('property', 'og:locale', (this.langsNow().filter((l) => l.id === s.lang)[0] || {}).loc ? (this.langsNow().filter((l) => l.id === s.lang)[0]).loc.replace('-', '_') : ar ? 'ar_EG' : 'en_US');
    meta('name', 'twitter:card', img ? 'summary_large_image' : 'summary'); meta('name', 'twitter:title', title); meta('name', 'twitter:description', desc); meta('name', 'twitter:image', img);
    let canon = document.head.querySelector('link[rel="canonical"]');
    if (!canon) { canon = document.createElement('link'); canon.setAttribute('rel', 'canonical'); document.head.appendChild(canon); }
    if (canon.getAttribute('href') !== url) canon.setAttribute('href', url);
    let ld = document.getElementById('tp-ld');
    if (!ld) { ld = document.createElement('script'); ld.type = 'application/ld+json'; ld.id = 'tp-ld'; document.head.appendChild(ld); }
    ld.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph });
    document.documentElement.setAttribute('lang', s.lang || 'en');
  }

  // The newest programmes, texts, places, deals and photos, without a reload.
  refreshData() {
    syncAccounts();
    Promise.all([import('./tour-data.js'), import('./tour-strings.js'), import('./tour-stops.js'), import('./tour-deals.js'), import('./tour-places.js'), import('./tour-photos.js'), import('./tour-money.js'), import('./site-layout.js'), import('./tour-i18n.js')])
      .then(([d, s, k, g, pl, ph, mo, sl, i18]) => this.setState({ ph: ph, mo: mo, sl: sl, i18: i18, data: { CITIES: d.CITIES, TYPES: d.TYPES, PROGRAMS: d.PROGRAMS, BASE_PROGRAMS: d.BASE_PROGRAMS, mergeProgram: d.mergeProgram, dayInfo: d.dayInfo, guideOf: d.guideOf, BANDS: d.BANDS, EN: s.EN, AR: s.AR, STOPS: k.STOPS, GUIDE: k.GUIDE, TIMELINE: k.TIMELINE, DEALS: g.DEALS, DEAL_T: g.DEAL_T, PLACES: pl.PLACES, PLACE_UI: pl.PLACE_UI } }));
  }

  restoreSession() {
    const sess = window.TPData && window.TPData.session();
    if (!sess) return;
    const acc = ACCOUNTS.filter((a) => a.id === sess.customer)[0];
    if (acc) this.setState({ authPhone: acc.phone, bname: acc.name, bemail: acc.email, bphone: acc.phone });
  }

  depositPct() {
    const M = this.state.mo;
    return (M && M.DEPOSIT_PCT) || this.props.depositPercent || 20;
  }

  componentWillUnmount() {
    clearTimeout(this._refreshT);
    if (this._offStore) this._offStore();
    window.removeEventListener('hashchange', this._onHash);
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('keydown', this._onKey);
    window.removeEventListener('scroll', this._onScroll);
    document.documentElement.removeAttribute('data-tp-scrolled');
    if (this._io) this._io.disconnect();
    if (this._tick) clearInterval(this._tick);
    if (this._roll) clearInterval(this._roll);
  }

  countdown(hoursFromLoad, L) {
    const end = (this._t0 || Date.now()) + hoursFromLoad * 3600000;
    let left = Math.max(0, end - (this.state.now || Date.now()));
    const dd = Math.floor(left / 86400000); left -= dd * 86400000;
    const hh = Math.floor(left / 3600000); left -= hh * 3600000;
    const mm = Math.floor(left / 60000); left -= mm * 60000;
    const ss = Math.floor(left / 1000);
    const p = (n) => (n < 10 ? '0' + n : String(n));
    return { d: p(dd), h: p(hh), m: p(mm), s: p(ss), over: end <= (this.state.now || Date.now()) };
  }

  syncReveal() {
    if (!this._io) return;
    requestAnimationFrame(() => {
      const groups = new Map();
      document.querySelectorAll('[data-reveal]').forEach((el) => {
        if (this._seen.has(el)) return;
        this._seen.add(el);
        const p = el.parentElement;
        const n = groups.get(p) || 0;
        groups.set(p, n + 1);
        el.style.transitionDelay = Math.min(n * 90, 540) + 'ms';
        el.style.transitionDuration = '.9s';
        el.style.transitionTimingFunction = 'cubic-bezier(.22,1,.36,1)';
        this._io.observe(el);
      });
      if (this._onScroll) this._onScroll();
    });
  }

  setLang(lang) {
    try { window.localStorage.setItem('tp-lang', lang); } catch (e) {}
    this.setState({ lang: lang, langOpen: false });
  }

  // English, Arabic, or English with an added language's translations laid over it (db.i18n).
  // a programme previewed from the Admin: its saved draft over its live copy (or its unpublished self)
  previewData(d) {
    const s = this.state;
    if (!d || !s.preview || s.page !== 'program' || !d.mergeProgram) return d;
    const DB = window.TPData && window.TPData.db(), m = (DB && DB.meta || {})[s.sel] || {};
    const base = (d.BASE_PROGRAMS || []).filter((p) => p.id === s.sel)[0] || ((DB && DB.extra) || []).filter((p) => p.id === s.sel)[0];
    if (!base) return d;
    const pr = d.mergeProgram(base, Object.assign({}, m, m.draft || {}));
    const c = this._pvC;
    if (c && c.d === d && c.m === m) return c.out;
    const out = Object.assign({}, d, { PROGRAMS: d.PROGRAMS.filter((p) => p.id !== pr.id).concat([pr]) });
    this._pvC = { d: d, m: m, out: out };
    return out;
  }
  dataFor() {
    const s = this.state, lang = s.lang || 'en';
    if (s.preview && s.page === 'program') return this.previewData(this.dataForLang());
    return this.dataForLang();
  }
  dataForLang() {
    const s = this.state, lang = s.lang || 'en';
    if (!s.data || !s.i18 || lang === 'en' || lang === 'ar') return s.data;
    const tr = ((window.TPData && window.TPData.db() && window.TPData.db().i18n) || {})[lang];
    if (!tr) return s.data;
    const c = this._i18c;
    if (c && c.lang === lang && c.src === s.data && c.tr === tr) return c.out;
    const out = s.i18.dataIn(s.data, lang, tr);
    this._i18c = { lang: lang, src: s.data, tr: tr, out: out };
    return out;
  }
  // the languages a visitor can pick, as the team set them (Settings → Languages)
  langsNow() {
    const S = (window.TPData && window.TPData.settings()) || {};
    return this.state.i18 ? this.state.i18.shownLangs(S) : [{ id: 'en', name: 'English', loc: 'en-US' }, { id: 'ar', name: 'العربية', loc: 'ar-EG', rtl: true }];
  }
  rtlNow() { const l = this.state.lang; return l === 'ar' || !!(this.state.i18 && this.state.i18.isRtl(l)); }

  findAccount(id) {
    const v = String(id || '').trim().toLowerCase();
    if (!v) return null;
    const digits = v.replace(/[^\d]/g, '').replace(/^20/, '').replace(/^0+/, '');
    return ACCOUNTS.filter((a) => a.phone === digits || a.email.toLowerCase() === v)[0] || null;
  }

  maskMail(v) {
    const parts = String(v || '').split('@');
    if (parts.length < 2) return v || '';
    return parts[0].slice(0, 2) + '•••@' + parts[1];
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

  settle() {
    if (this._settle) clearTimeout(this._settle);
    this._settle = setTimeout(() => this.setState({ dragging: false }), 700);
  }

  pic(id, w) { const P = this.state.ph; return P ? P.cityPhoto(id, w || 900) : ''; }
  ppic(id, w) { const P = this.state.ph; return P ? (P.programPhoto(id, w || 900) || '') : ''; }
  placePic(id, w) { const P = this.state.ph; return P ? P.placePhoto(id, w || 900) : ''; }
  // Page photos picked in Admin → Pages & texts, else the city's photo.
  sitePic(k, city, w) { const P = this.state.ph; return P ? ((P.chosen && P.chosen('site', k, w || 900)) || P.cityPhoto(city, w || 900)) : ''; }

  go(hash) { window.location.hash = hash; }

  // "Book this trip" and a deal's "Book". Signed in: straight to checkout. Not signed in:
  // the trip is kept on this device, and once they sign in or open an account it is
  // waiting in their bookings (held, awaiting payment) and the App opens on it.
  startBooking(id) {
    if (!id) return;
    const TP = window.TPData;
    if (TP && TP.session()) { this.go('#/flow/' + id); return; }
    const had = TP && TP.pick ? TP.pick.get() : null;
    const pick = TP && TP.pick ? (had && had.program === id ? had : TP.pick.set({ program: id, from: 'website' })) : null;
    this.setState({ pick: pick, bstep: this.state.bstep === 1 ? 1 : 'login', berr: {}, loginNotice: '' });
    this.go('#/book/' + id);
  }

  // Signed in or account opened: a trip picked before is now held in their bookings,
  // then the App opens (on that trip, when there is one).
  afterAuth(fresh) {
    const TP = window.TPData;
    const go = () => { this.appLang(); window.location.href = '#/app'; };
    if (TP && TP.pick && TP.pick.get()) { this.setState({ bbusy: true }); TP.pick.claim({ fresh: !!fresh }).then(go, go); }
    else go();
  }

  // The App keeps its own language. Arriving from the Arabic site opens it in Arabic
  // (and from the English site, out of Arabic), so the welcome reads the same way.
  appLang() {
    try {
      const app = window.localStorage.getItem('tp-app-lang') || 'en';
      if (this.state.lang === 'ar' && app !== 'ar') window.localStorage.setItem('tp-app-lang', 'ar');
      else if (this.state.lang !== 'ar' && app === 'ar') window.localStorage.setItem('tp-app-lang', 'en');
    } catch (e) {}
  }

  money(n) {
    const M = this.state.mo;
    if (!M) return '$' + String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return M.format(n || 0, this.state.cur || 'usd', !!this.state.resident);
  }

  cityName(id, ar) {
    const d = this.dataFor();
    if (!d) return '';
    const c = d.CITIES.filter((x) => x.id === id)[0];
    return c ? (ar ? c.ar : c.en) : '';
  }

  typeName(id, ar) {
    const d = this.dataFor();
    if (!d) return '';
    const x = d.TYPES.filter((y) => y.id === id)[0];
    return x ? (ar ? x.ar : x.en) : '';
  }

  // Lucide-ish glyph bodies (stroke set on the parent <svg> in the template).
  glyph(name) {
    const P = {
      badge: ['M12 2 4 5v6c0 5 3.5 8.5 8 11 4.5-2.5 8-6 8-11V5z', 'M9 12l2 2 4-4'],
      tag: ['M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z', 'M7.5 7.5h.01'],
      route: ['M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z', 'M18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z', 'M16 7H9a3 3 0 0 0 0 6h6a3 3 0 0 1 0 6H8'],
      users: ['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2', 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z', 'M22 21v-2a4 4 0 0 0-3-3.9'],
      clock: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z', 'M12 7v5l3 2'],
      compass: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z', 'm16 8-2.5 5.5L8 16l2.5-5.5z']
    };
    const paths = P[name] || P.compass;
    return paths.map((dd, i) => React.createElement('path', { key: i, d: dd }));
  }

  card(p, ar, L) {
    const loc = p.type === 'route'
      ? this.cityName(p.from, ar) + ' → ' + this.cityName(p.to, ar)
      : p.cities.map((c) => this.cityName(c, ar)).join(' · ');
    const src = ar ? p.ar : p.en;
    return {
      id: p.id, title: src.title, blurb: src.blurb, dur: src.dur,
      priceLabel: this.money(p.price), rating: p.rating, isNew: !!p.isNew || !(Number(p.reviews) > 0), hasRating: !p.isNew && Number(p.reviews) > 0, newLabel: ar ? 'برنامج جديد' : 'New',
      reviewsLabel: p.reviews + ' ' + L.reviewsWord,
      reviewsN: Number(p.reviews).toLocaleString('en-US'),
      starsText: '★★★★★'.slice(0, Math.round(parseFloat(p.rating))) + '☆☆☆☆☆'.slice(0, 5 - Math.round(parseFloat(p.rating))),
      typeLabel: this.typeName(p.type, ar), cityLabel: loc,
      tone: p.tone, slot: 'tp-' + p.id, slotLabel: L.slotProgram, shot: this.ppic(p.id, 700),
      noShot: !this.ppic(p.id), hasShot: !!this.ppic(p.id),
      open: () => { this.setState({ sel: p.id, day: 0 }); this.go('#/program/' + p.id); }
    };
  }

  // Tells the page shell that real content is on screen, so its loading screen can go.
  tpReady() {
    if (this._tpReady) return;
    this._tpReady = true;
    const go = () => { if (window.__tpReady) window.__tpReady(); };
    if (window.requestAnimationFrame) window.requestAnimationFrame(() => window.requestAnimationFrame(go)); else setTimeout(go, 30);
  }
  // "Before you book" on a programme page: cancellation, meeting and timing, the group and
  // guide, good to know, and the programme's own questions (Admin → Programmes → Policies & info)
  beforeBook(p, ar, L, arD) {
    const PX = window.TPData && window.TPData.progx;
    if (!PX) return { has: false, facts: [], cancel: [], bring: [], faq: [] };
    const po = PX.policy(p), inf = PX.info(p) || {}, A = ar ? 'Ar' : 'En', tx = (k) => inf[k + A] || inf[k + 'En'] || '';
    const LN = { en: ['English', 'الإنجليزية'], ar: ['Arabic', 'العربية'], fr: ['French', 'الفرنسية'], de: ['German', 'الألمانية'], it: ['Italian', 'الإيطالية'], es: ['Spanish', 'الإسبانية'], ru: ['Russian', 'الروسية'], zh: ['Chinese', 'الصينية'] };
    const facts = [];
    const add = (k, label, value) => { if (value) facts.push({ k: k, label: label, value: value }); };
    add('meet', L.meetLbl, tx('meet'));
    if (inf.pickup) {
      // where and when we collect travellers in each city, when the team set it
      const pk = inf.pickups || {}, cs = Object.keys(pk).filter((c) => pk[c] && (pk[c].en || pk[c].ar || pk[c].time));
      if (cs.length) cs.forEach((c) => add('pickup-' + c, L.pickupLbl + ' · ' + this.cityName(c, ar), [ar ? (pk[c].ar || pk[c].en) : (pk[c].en || pk[c].ar), pk[c].time ? arD(pk[c].time) : ''].filter(Boolean).join(' · ')));
      else add('pickup', L.pickupLbl, L.pickupYes);
    }
    add('start', L.startLbl, inf.start ? arD(inf.start) : '');
    add('end', L.endLbl, tx('end'));
    if (inf.style) add('group', L.groupLbl, (inf.style === 'private' ? L.privateG : L.sharedG) + (inf.groupMax ? ' · ' + (L.upTo || '').replace('{n}', arD(inf.groupMax)) : ''));
    add('langs', L.langsLbl, (inf.langs || []).map((c) => (LN[c] ? LN[c][ar ? 1 : 0] : c)).join(ar ? '، ' : ', '));
    if (inf.level) add('level', L.levelLbl, ({ easy: L.lvEasy, moderate: L.lvModerate, hard: L.lvHard })[inf.level] || '');
    add('age', L.minAgeLbl, inf.minAge ? (L.ageN || '{n}+').replace('{n}', arD(inf.minAge)) : '');
    add('access', L.accessLbl, tx('access'));
    add('season', L.seasonLbl, tx('season'));
    const cancel = [{ k: 'free', t: (L.freeCancel || '').replace('{h}', arD(po.freeH)) }].concat(po.rules.map((r, i) => ({ k: 'r' + i, t: (L.refundStep || '').replace('{d}', arD(r.days)).replace('{p}', arD(r.pct)) })));
    const note = ar ? (po.noteAr || po.noteEn) : po.noteEn;
    const bring = (inf['bring' + A] && inf['bring' + A].length ? inf['bring' + A] : (inf.bringEn || [])).map((v, i) => ({ k: 'b' + i, v: v }));
    const faq = (inf['faq' + A] && inf['faq' + A].length ? inf['faq' + A] : (inf.faqEn || [])).map((r, i) => ({ k: 'q' + i, q: r.q, a: r.a }));
    return { has: true, facts: facts, hasFacts: facts.length > 0, cancel: cancel, note: note || '', hasNote: !!note, bring: bring, hasBring: bring.length > 0, faq: faq, hasFaq: faq.length > 0 };
  }
  renderVals() {
    const s = this.state;
    const d = this.dataFor();
    const ar = s.lang === 'ar';
    if (!d) {
      const SI0 = (s.mo && s.mo.SITE) || {};
      return { dir: this.rtlNow() ? 'rtl' : 'ltr', t: {}, isEn: s.lang === 'en', isAr: ar, isOther: !ar && s.lang !== 'en', otherName: (this.langsNow().filter((l) => l.id === s.lang)[0] || {}).name || '', otherCode: String(s.lang || '').toUpperCase(), extraLangs: [], desktopNav: s.width > 1040, mobileNav: s.width <= 1040, isHome: s.page === 'home', wLang: ar ? 'ar' : 'en', wCur: s.cur || 'usd', wRes: !!s.resident,
        wChat: SI0.chat !== false, wAi: SI0.ai !== false, nt: { on: false }, ly: {}, anyPages: true, lyTicker: true, lyCta: true,
        pon: { destinations: true, about: true, guides: true, careers: true, blog: true, faq: true, contact: true, styleguide: true, notfound: true } };
    }
    this.tpReady();
    const L = ar ? d.AR : d.EN;
    const desktop = s.width > 1040;
    const featured = d.PROGRAMS.filter((p) => p.featured).map((p) => this.card(p, ar, L));
    const BANDS = d.BANDS || [{ id: 'all', min: 0, max: 99999, en: 'Any price', ar: 'أي سعر' }];
    const band = BANDS.filter((b) => b.id === (s.band || 'all'))[0] || BANDS[0];

    // The slider's ends come from the catalogue, rounded outward to a round
    // number so the rail reads cleanly whatever the prices happen to be.
    const M = s.mo;
    const curNow = M ? M.find(s.cur || 'usd') : { symbol: '$', code: 'USD', flag: '🇺🇸' };
    const prices = d.PROGRAMS.map((p) => p.price);
    const pFloor = Math.floor(Math.min.apply(null, prices) / 50) * 50;
    const pCeil = Math.ceil(Math.max.apply(null, prices) / 50) * 50;
    const pStep = 25;
    // A chosen band drives the handles, so chips and slider stay in step.
    const bandLo = band.id === 'all' ? null : Math.max(pFloor, band.min);
    const bandHi = band.id === 'all' ? null : Math.min(pCeil, band.max);
    const pLo = s.pmin === null || s.pmin === undefined ? (bandLo === null ? pFloor : bandLo) : s.pmin;
    const pHi = s.pmax === null || s.pmax === undefined ? (bandHi === null ? pCeil : bandHi) : s.pmax;
    const pct = (v) => (((v - pFloor) / (pCeil - pFloor)) * 100).toFixed(2) + '%';
    const inCity = (p) => s.city === 'all' || p.cities.indexOf(s.city) > -1;
    const inCat = (p) => s.ptype === 'all' || p.type === s.ptype;
    const inPrice = (p) => p.price >= pLo - 0.5 && p.price <= pHi + 0.5;
    const inRate = (p) => !s.minRate || parseFloat(p.rating) >= s.minRate - 0.001;
    // more filters, from what the team fills in for each programme (Policies & info, departures)
    const MX = window.TPData && window.TPData.progx, mf = s.mf || {};
    const infoOf = (p) => (MX ? MX.info(p) : null) || null;
    const departsIn = (p, a, b) => { if (!MX) return true; const sc = MX.sched(p); if (sc.mode === 'request') return true; return MX.departures(p, { n: 120 }).some((x) => !x.full && (!a || x.d >= a) && (!b || x.d <= b)); };
    const mfTest = (p, o) => {
      const I = infoOf(p);
      if (o.level && !(I && I.level === o.level)) return false;
      if (o.style && !(I && I.style === o.style)) return false;
      if (o.kids && I && I.minAge !== '' && I.minAge !== undefined && Number(I.minAge) > 6) return false;
      if (o.lang && !(I && (I.langs || []).indexOf(o.lang) > -1)) return false;
      if (o.pickup && !(I && I.pickup)) return false;
      if ((o.from || o.to) && !departsIn(p, o.from, o.to)) return false;
      return true;
    };
    const inMore = (p) => mfTest(p, mf);
    const results = d.PROGRAMS
      .filter(inCity)
      .filter(inCat)
      .filter(inPrice)
      .filter(inRate)
      .filter(inMore)
      .map((p) => this.card(p, ar, L));
    const selected = d.PROGRAMS.filter((p) => p.id === s.sel)[0] || d.PROGRAMS[0];
    const src = ar ? selected.ar : selected.en;
    const selDeal = (d.DEALS || []).filter((g) => g.id === selected.id)[0];
    const unitPrice = selDeal ? Math.round(selected.price * (100 - selDeal.off) / 100) : selected.price;
    // the programme's own departures, children's price and deposit (TPData.progx)
    const WPX = window.TPData && window.TPData.progx;
    const wq = WPX ? WPX.quote(selected, { adults: 1, off: selDeal ? selDeal.off : 0 }) : null;
    const wsch = WPX ? WPX.sched(selected) : null, wdeps = WPX ? WPX.departures(selected, { n: 4 }) : [];
    const depPct = wq ? wq.depositPct : this.depositPct();
    const deposit = Math.round(unitPrice * depPct / 100);
    const arD = (n) => (ar ? String(n).replace(/\d/g, (c) => '٠١٢٣٤٥٦٧٨٩'[c]) : String(n));
    const prog = {
      depositLine: L.depositPctLine ? L.depositPctLine.replace('{n}', arD(depPct)) : L.depositLine, depositW: depPct + '%',
      balanceWhen: wq && wq.balanceDays ? (L.balDays || '').replace('{n}', arD(wq.balanceDays)) : (L.balDay0 || '48h'),
      hasChild: !!(wq && wq.pricing.child.on), childLine: wq && wq.pricing.child.on ? (L.childLine || '').replace('{a}', arD(wq.pricing.child.from)).replace('{b}', arD(wq.pricing.child.to)).replace('{p}', this.money(wq.childUnit)) : '',
      deps: wdeps.map((x) => ({ k: x.d, day: window.TPData.fmtDate(x.d, ar ? 'ar' : 'en'), sub: x.full ? L.depFull : (x.guaranteed ? L.depGuar + ' · ' : '') + (L.depSeats || '').replace('{n}', arD(x.left)),
        fg: x.full ? '#8A9099' : (x.left <= 5 ? '#C0392B' : '#2A514C') })),
      hasDeps: wdeps.length > 0, depReq: !!wsch && wsch.mode === 'request', depNone: !!wsch && wsch.mode !== 'request' && !wdeps.length,
      bk: this.beforeBook(selected, ar, L, arD),
      // more photos from the editor (Photos tab), as a strip under the main one
      gal: (((selected.x || {}).gallery) || []).map((ref, i) => ({ k: 'g' + i, url: this.state.ph && this.state.ph.refUrl ? this.state.ph.refUrl(ref, 600) : '' })).filter((g) => g.url && g.url.indexOf('data:image/svg') !== 0),
      hasGal: !!(((selected.x || {}).gallery) || []).length,
      title: src.title, blurb: src.blurb, dur: src.dur, tone: selected.tone,
      slot: 'tp-' + selected.id, slotLabel: L.slotProgram, shot: this.ppic(selected.id, 1400),
      noShot: !this.ppic(selected.id), hasShot: !!this.ppic(selected.id),
      priceLabel: this.money(unitPrice), depositLabel: this.money(deposit),
      balanceLabel: this.money(unitPrice - deposit),
      wasLabel: this.money(selected.price), discounted: !!selDeal,
      rating: selected.rating, reviewsLabel: selected.reviews + ' ' + L.reviewsWord, hasRating: Number(selected.reviews) > 0, isNew: !(Number(selected.reviews) > 0), newLabel: ar ? 'برنامج جديد · لا مراجعات بعد' : 'New · no reviews yet',
      typeLabel: this.typeName(selected.type, ar),
      cityLabel: selected.cities.map((c) => this.cityName(c, ar)).join(' · '),
      highlights: src.highlights, includes: src.includes, excludes: src.excludes || [], hasExcludes: !!(src.excludes || []).length,
      isPreview: !!s.preview && s.page === 'program',
      plan: src.plan.map((x, i) => ({ d: x.d, t: x.t, b: x.b, tone: TONES[i % TONES.length] }))
    };
    const stopMeta = d.dayInfo ? d.dayInfo(selected, ar ? 'ar' : 'en', (d.STOPS[selected.id] || {})[ar ? 'ar' : 'en']) : ((d.STOPS[selected.id] || {})[ar ? 'ar' : 'en'] || []);
    const cur = Math.min(s.day, src.plan.length - 1);
    const stops = src.plan.map((x, i) => {
      const m = stopMeta[i] || {};
      const done = i < cur, now = i === cur;
      // the line beside the title: the day, the start time and how long, whichever are set
      const meta = [m.time ? '' : x.d, m.time, m.dur].filter(Boolean).join(' · ');
      const note = String(m.note || '').trim();
      return {
        n: String(i + 1), t: x.t, d: x.d, b: x.b,
        time: m.time || x.d, dur: m.dur || '', note: note, meta: meta, hasMeta: !!meta, hasNote: !!note && note !== String(x.b || '').trim(),
        isNow: now, notNow: !now,
        mark: done ? '✓' : String(i + 1),
        dotBg: done ? '#2A514C' : (now ? '#EBFA9E' : '#fff'),
        dotFg: done ? '#fff' : '#1C2436',
        dotBd: now ? '#1C2436' : (done ? '#2A514C' : '#DDE1E6'),
        dotStyle: now ? 'solid' : (done ? 'solid' : 'dashed'),
        titleFg: done || now ? '#1C2436' : '#5D6473',
        titleWt: now ? '800' : '700',
        lineBg: done ? '#2A514C' : '#DDE1E6',
        rowBg: now ? '#FBFDF3' : 'transparent',
        pick: () => this.setState({ day: i })
      };
    });
    // the programme's own guide (picked in the editor), with the block's labels
    const gl = d.GUIDE[ar ? 'ar' : 'en'], gx = d.guideOf ? d.guideOf(selected, ar ? 'ar' : 'en') : null;
    const guide = gx ? Object.assign({}, gl, { name: gx.name, role: gx.role, initials: gx.initials, hasInitials: !!gx.initials, noInitials: !gx.initials }) : Object.assign({ initials: 'MH', hasInitials: true, noInitials: false }, gl);
    const tl = d.TIMELINE[ar ? 'ar' : 'en'];
    const DT = d.DEAL_T[ar ? 'ar' : 'en'];
    const deals = d.DEALS.map((g) => {
      const p = d.PROGRAMS.filter((x) => x.id === g.id)[0];
      if (!p) return null;
      const cd = this.countdown(g.endsIn, DT);
      const now = Math.round(p.price * (100 - g.off) / 100);
      return {
        id: g.id, title: (ar ? p.ar : p.en).title, dur: (ar ? p.ar : p.en).dur,
        tone: p.tone, slot: 'tp-deal-' + p.id, offLabel: '−' + g.off + '%',
        shot: this.ppic(p.id, 700), noShot: !this.ppic(p.id), hasShot: !!this.ppic(p.id),
        cursor: this.ppic(p.id) ? 'zoom-in' : 'default',
        wasLabel: this.money(p.price), nowLabel: this.money(now),
        saveLabel: this.money(p.price - now),
        seatsLabel: g.seats + ' ' + DT.seatsLeft,
        dd: cd.d, hh: cd.h, mm: cd.m, ss: cd.s, over: cd.over, live: !cd.over,
        cityLabel: p.cities.map((c) => this.cityName(c, ar)).join(' · '),
        open: () => { this.setState({ sel: p.id, day: 0 }); this.go('#/program/' + p.id); },
        bookHref: (s.authPhone ? '#/flow/' : '#/book/') + p.id,
        book: (e) => { if (e && e.preventDefault) e.preventDefault(); this.startBooking(p.id); }
      };
    }).filter(Boolean);
    const pd = d.DEALS.filter((g) => g.id === selected.id)[0];
    const progDeal = pd ? deals.filter((x) => x.id === selected.id)[0] : null;

    // Trip tracking: a demo departure 34 days out, with the plan dated from it.
    const k = ar ? 'ar' : 'en';
    const dep = new Date((this._t0 || Date.now()) + 34 * 86400000);
    const trStops = d.dayInfo ? d.dayInfo(selected, k, (d.STOPS[selected.id] || {})[k]) : (d.STOPS[selected.id] ? (ar ? d.STOPS[selected.id].ar : d.STOPS[selected.id].en) : []);
    const mins = (hm) => { const p = String(hm || '00:00').split(':'); return (+p[0] || 0) * 60 + (+p[1] || 0); };
    let trPlan = src.plan.map((x, i) => {
      const st = trStops[i] || {};
      const day = new Date(dep.getTime() + i * 86400000);
      return {
        key: 'tr' + i, dayLabel: x.d, title: x.t, body: x.b, note: st.note || '', hasNote: !!st.note && String(st.note).trim() !== String(x.b || '').trim(),
        time: st.time || '—', dur: st.dur || '—',
        dateLabel: WDAYS[k][day.getDay()] + ' · ' + day.getDate() + ' ' + MONTHS[k][day.getMonth()],
        sortKey: i * 10000 + mins(st.time),
        slot: 'tp-trip-' + selected.id + '-' + i,
        vslot: 'tp-clip-' + selected.id + '-' + i,
        shot: this.pic(selected.cities[Math.min(i, selected.cities.length - 1)], 600),
        noShot: !this.pic(selected.cities[Math.min(i, selected.cities.length - 1)]), hasShot: !!this.pic(selected.cities[Math.min(i, selected.cities.length - 1)]),
        tone: TONES[i % TONES.length]
      };
    });
    trPlan = trPlan.sort((a, b) => (s.trSort === 'desc' ? b.sortKey - a.sortKey : a.sortKey - b.sortKey));
    const daysToGo = Math.max(0, Math.round((dep.getTime() - (this._t0 || Date.now())) / 86400000));
    const trDeposit = Math.round((pd ? Math.round(selected.price * (100 - pd.off) / 100) : selected.price) * this.depositPct() / 100);
    const trTotal = pd ? Math.round(selected.price * (100 - pd.off) / 100) : selected.price;

    const PU = ar ? d.PLACE_UI.ar : d.PLACE_UI.en;
    const pcity = s.pcity || 'all';
    const placeList = d.PLACES.filter((x) => pcity === 'all' || x.city === pcity);
    const openPlace = d.PLACES.filter((x) => x.id === s.popen)[0];
    const opSrc = openPlace ? (ar ? openPlace.ar : openPlace.en) : null;

    // what Admin → Settings turns on: the chat, the AI planner, the newsletter, a notice bar, social links
    const SI = (M && M.SITE) || { chat: true, ai: true, newsletter: true, notice: { on: false }, social: [] };
    const nt = SI.notice || { on: false }, ntLink = String(nt.link || '');
    const SOC = { facebook: ['Facebook', 'f'], instagram: ['Instagram', 'ig'], tiktok: ['TikTok', 'tt'], youtube: ['YouTube', 'yt'], x: ['X', 'X'], linkedin: ['LinkedIn', 'in'] };
    const CT = (M && M.CONTACT) || {};
    const waDigits = String(CT.whatsapp || '').replace(/\D/g, '');
    // Admin → Settings → Website & pages: the sections each page shows and their order, the
    // pages that are on (a page switched off leaves the menu and its address shows not found)
    const LY = s.sl, LAY = LY ? LY.LAYOUT : null;
    const ly = {}, pon = {};
    (LY ? LY.PAGES : []).forEach((p) => {
      const o = {};
      LY.sections(LAY, p.id).forEach((x) => { o[x.id] = { o: String(x.n), d: x.on ? 'block' : 'none' }; });
      ly[p.id] = o; pon[p.id] = LY.pageOn(LAY, p.id);
    });
    ['destinations', 'about', 'guides', 'careers', 'blog', 'faq', 'contact', 'styleguide', 'notfound'].forEach((k) => { if (pon[k] === undefined) pon[k] = true; });
    return {
      ly: ly, pon: pon, anyPages: ['about', 'guides', 'careers', 'blog', 'faq', 'styleguide', 'notfound'].some((k) => pon[k]),
      lyTicker: !LY || LY.siteOn(LAY, 'ticker'), lyCta: !LY || LY.siteOn(LAY, 'cta'),
      // the chat (bottom left) and the AI assistant (bottom right) follow the page's language and currency
      wLang: ar ? 'ar' : 'en', wCur: s.cur || 'usd', wRes: !!s.resident, wChat: SI.chat !== false, wAi: SI.ai !== false, nlOn: SI.newsletter !== false,
      nt: { on: !!nt.on, text: (ar ? nt.ar || nt.en : nt.en || nt.ar) || '', hasLink: !!ntLink, link: ntLink, target: /^https:/i.test(ntLink) ? '_blank' : '_self', more: ar ? 'اعرف المزيد ←' : 'See more →' },
      socials: (SI.social || []).map((x) => ({ url: x.url, name: (SOC[x.id] || [x.id])[0], tag: (SOC[x.id] || [x.id, x.id])[1] })), hasSocial: (SI.social || []).length > 0,
      ctAddr: CT.address || L.studioAddr, ctHasWa: waDigits.length >= 7, ctWa: CT.whatsapp || '', ctWaHref: 'https://wa.me/' + waDigits,
      pu: PU,
      placeChips: [{ id: 'all', label: PU.filterAll }].concat(d.CITIES.map((c) => ({ id: c.id, label: ar ? c.ar : c.en })))
        .map((c) => ({
          label: c.label,
          bg: pcity === c.id ? '#1C2436' : '#fff',
          fg: pcity === c.id ? '#fff' : '#1C2436',
          bd: pcity === c.id ? '#1C2436' : '#DDE1E6',
          pick: () => this.setState({ pcity: c.id, popen: '' })
        })),
      places: placeList.map((x, i) => {
        const src = ar ? x.ar : x.en;
        return {
          shot: this.placePic(x.id, 600),
          noShot: !this.placePic(x.id), hasShot: !!this.placePic(x.id),
          name: src.name, kicker: src.kicker, body: src.body,
          hours: x.hours, cityLabel: this.cityName(x.city, ar),
          slot: 'tp-place-' + x.id, tone: TONES[i % TONES.length],
          shot: this.placePic(x.id, 600), noShot: !this.placePic(x.id), hasShot: !!this.placePic(x.id),
          cursor: this.placePic(x.id) ? 'zoom-in' : 'default',
          isOpen: s.popen === x.id,
          open: () => this.setState({ popen: s.popen === x.id ? '' : x.id })
        };
      }),
      hasPlaces: placeList.length > 0, noPlaces: placeList.length === 0,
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
      pOpen: !!openPlace,
      pName: opSrc ? opSrc.name : '', pKicker: opSrc ? opSrc.kicker : '',
      pBody: opSrc ? opSrc.body : '', pTip: opSrc ? opSrc.tip : '',
      pHours: openPlace ? openPlace.hours : '', pOpenHours: openPlace ? openPlace.open : '',
      pCity: openPlace ? this.cityName(openPlace.city, ar) : '',
      pSlot: openPlace ? 'tp-placebig-' + openPlace.id : 'tp-placebig-none',
      pShot: openPlace ? this.placePic(openPlace.id, 1100) : '',
      pNoShot: !(openPlace && this.placePic(openPlace.id)),
      hasPShot: !!(openPlace && this.placePic(openPlace.id)),
      pCursor: (openPlace && this.placePic(openPlace.id)) ? 'zoom-in' : 'default',
      pClose: () => this.setState({ popen: '' }),
      pSeeHref: openPlace ? '#/programs' : '#/programs',
      isTrip: s.page === 'trip',
      trTitle: src.title, trTone: selected.tone, trSlot: 'tp-' + selected.id,
      trRefLabel: 'TP-' + String(selected.id).toUpperCase().slice(0, 4) + '-' + (2600 + src.plan.length * 7),
      trDepart: WDAYS[k][dep.getDay()] + ' · ' + dep.getDate() + ' ' + MONTHS[k][dep.getMonth()] + ' ' + dep.getFullYear(),
      trDaysToGo: daysToGo,
      trBalanceLabel: this.money(trTotal - trDeposit),
      trPaidLabel: this.money(trDeposit),
      trPlan: trPlan,
      trSteps: [L.stBooked, L.stConfirmed, L.stGuide, L.stActive, L.stDone].map((label, i) => ({
        label: label,
        bg: i <= 2 ? '#1C2436' : '#F2F4F6',
        fg: i <= 2 ? '#fff' : '#8A9099',
        bar: i <= 2 ? '#2A514C' : '#E6E8EC',
        num: String(i + 1)
      })),
      trSortAsc: s.trSort !== 'desc',
      trSortLabel: s.trSort === 'desc' ? L.sortLatest : L.sortEarliest,
      trToggleSort: () => this.setState({ trSort: s.trSort === 'desc' ? 'asc' : 'desc' }),
      trProgramHref: '#/program/' + selected.id,
      dir: this.rtlNow() ? 'rtl' : 'ltr', t: L,
      isEn: s.lang === 'en', isAr: ar, isOther: !ar && s.lang !== 'en', langOpen: s.langOpen,
      otherName: (this.langsNow().filter((l) => l.id === s.lang)[0] || {}).name || '', otherCode: String(s.lang || '').toUpperCase(),
      extraLangs: this.langsNow().filter((l) => l.id !== 'en' && l.id !== 'ar').map((l) => ({ id: l.id, code: l.id.toUpperCase(), name: l.name, on: s.lang === l.id,
        bg: s.lang === l.id ? '#F0F5EA' : 'transparent', segBd: s.lang === l.id ? '#1C2436' : '#E6E8EC', pick: () => this.setLang(l.id) })),
      enRowBg: s.lang === 'en' ? '#F0F5EA' : 'transparent', arRowBg: ar ? '#F0F5EA' : 'transparent',
      toggleLang: () => this.setState({ langOpen: !s.langOpen }),
      setEn: () => this.setLang('en'), setAr: () => this.setLang('ar'),
      anyNavOpen: !!(s.menuOpen || s.langOpen || s.curOpen || s.pagesOpen),
      closeNavMenus: () => this.setState({ menuOpen: false, langOpen: false, curOpen: false, pagesOpen: false }),
      desktopNav: desktop, mobileNav: !desktop, navWide: s.width > 520, narrowNav: !desktop && s.width <= 520, signedOutNav: !s.authPhone,
      barGap: s.width > 520 ? '10px' : '6px', barPad: s.width > 520 ? '18px 28px' : '12px 14px', showWordmark: s.width > 400,
      enSegBd: s.lang === 'en' ? '#1C2436' : '#E6E8EC', arSegBd: ar ? '#1C2436' : '#E6E8EC',
      pagesOpen: s.pagesOpen, menuOpen: s.menuOpen && !desktop,
      togglePages: () => this.setState({ pagesOpen: !s.pagesOpen }),
      toggleMenu: () => this.setState({ menuOpen: !s.menuOpen }),
      navItems: [
        ['home', '#/home', 'navOverview', 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z'],
        ['programs', '#/programs', 'navPrograms', 'M4 5h16M4 12h16M4 19h10'],
        ['destinations', '#/destinations', 'navDestinations', 'M12 21s-7-6.1-7-11.5A7 7 0 0 1 19 9.5C19 14.9 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z'],
        ['about', '#/about', 'navAbout', 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16v-4M12 8h.01'],
        ['guides', '#/guides', 'navGuides', 'M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM21 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8'],
        ['careers', '#/careers', 'navCareers', 'M4 7h16v13H4zM9 7V4h6v3'],
        ['blog', '#/blog', 'navBlog', 'M4 4h16v16H4zM8 9h8M8 13h8M8 17h5'],
        ['faq', '#/faq', 'navFaq', 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01'],
        ['styleguide', '#/styleguide', 'navStyle', 'M12 3a9 9 0 0 0 0 18c1 0 1.6-.8 1.6-1.6 0-.9-.6-1.3-.6-2.1 0-.9.7-1.6 1.6-1.6H17a4 4 0 0 0 4-4C21 6.9 17 3 12 3zM7.5 11h.01M10 7.5h.01M15 7.5h.01'],
        ['contact', '#/contact', 'navContact', 'M4 5h16v14H4zM4 6l8 7 8-7']
      ].filter((x) => x[0] === 'home' || x[0] === 'programs' || (pon || {})[x[0]] !== false).map((x) => {
        const on = s.page === x[0] || (x[0] === 'programs' && s.page === 'program') || (x[0] === 'blog' && s.page === 'post');
        return { id: x[0], href: x[1], label: (L || {})[x[2]] || '', ico: x[3], cur: on ? 'page' : 'false',
          bg: on ? '#F0F5EA' : 'transparent', fg: on ? '#2A514C' : '#1C2436', icoBg: on ? '#2A514C' : '#F3F5F1', icoFg: on ? '#EBFA9E' : '#2A514C' };
      }),

      isHome: s.page === 'home', isPrograms: s.page === 'programs', isProgram: s.page === 'program',
      prog: prog,
      progRoute: !!(selected && selected.type === 'route'),
      progFrom: selected && selected.from ? this.cityName(selected.from, ar) : '',
      progTo: selected && selected.to ? this.cityName(selected.to, ar) : '',
      bookSel: () => this.startBooking(selected ? selected.id : ''),
      stops: stops, guide: guide, tl: tl,
      dt: DT, deals: deals, hasDeals: deals.length > 0,
      ticker: deals.map((x, i) => Object.assign({}, x, { key: 'k' + i, href: '#/program/' + x.id })),
      dealShift: '-' + ((s.dealIx || 0) % Math.max(1, deals.length)) * 46 + 'px',
      dealHref: this.props.bookingUrl || '#/search',
      progDeal: progDeal, hasProgDeal: !!progDeal,
      progressPct: Math.round(((cur + 1) / src.plan.length) * 100) + '%',
      stopCounter: (cur + 1) + ' / ' + src.plan.length,

      isBook: s.page === 'book',
      bName: s.bname, bNameErr: s.berr.name || '',
      bNameBd: s.berr.name ? '#C0392B' : '#DDE1E6',
      onBName: (e) => this.setState({ bname: e.target.value, berr: Object.assign({}, s.berr, { name: '' }) }),
      hasEmail: !!s.bemail.trim(),
      doneBodyText: s.bemail.trim() ? L.doneBody : (L.doneBodyPhone || L.doneBody),
      accountExists: s.bstep === 'exists', notExists: s.bstep !== 'exists',
      atTrips: s.bstep === 'trips',
      firstName: (s.bname || '').split(' ')[0] || '',
      loginPass: s.loginpass, loginErr: s.berr.login || '',
      loginBd: s.berr.login ? '#C0392B' : '#DDE1E6',
      onLoginPass: (e) => this.setState({ loginpass: e.target.value, berr: Object.assign({}, s.berr, { login: '' }) }),
      doLogin: (e) => {
        e.preventDefault();
        const acc = ACCOUNTS.filter((a) => a.phone === s.bphone)[0];
        if (!acc || s.loginpass !== acc.pass) {
          // a failed traveller sign-in (Admin → Settings → Logs & monitoring → Sign-ins)
          if (window.TPData && window.TPData.logs) window.TPData.logs.sign({ kind: 'customer', who: acc ? acc.id : '', name: acc ? acc.name : '', login: s.bphone, ok: false, why: acc ? 'wrong-password' : 'unknown-email', how: 'password' });
          this.setState({ berr: { login: L.errWrongPass } });
        }
        else { if (window.TPData && acc.id) window.TPData.signIn(acc.id); this.setState({ authPhone: acc.phone, bname: acc.name, bemail: acc.email, berr: {} }); this.afterAuth(false); }
      },
      otherNumber: () => this.setState({ bstep: 'login', bphone: '', loginpass: '', bcode2: '', codeSent: false, phoneOk: false, berr: {} }),
      isAccount: s.page === 'account',
      signedIn: !!s.authPhone,
      signedOut: !s.authPhone,
      accNameVal: s.bname || '—',
      accPhoneVal: s.authPhone ? '+20 ' + s.authPhone : '—',
      accEmailVal: s.bemail.trim() || L.accNoEmail,
      logOut: () => { if (window.TPData) window.TPData.signOut(); this.setState({ bstep: 'login', loginid: '', loginNotice: '', authPhone: '', bname: '', bemail: '', bphone: '', loginpass: '', bcode1: '', bcode2: '', bpass: '', bpass2: '', codeSent: false, phoneOk: false, emailSent: false, emailOk: false, berr: {} }); this.go('#/home'); },
      accInitial: (s.bname || '?').trim().charAt(0).toUpperCase(),
      myTrips: (ACCOUNTS.filter((a) => a.phone === (s.authPhone || s.bphone))[0] || ACCOUNTS[0]).trips.map((tr) => {
        const p = d.PROGRAMS.filter((x) => x.id === tr.id)[0] || d.PROGRAMS[0];
        return {
          title: (ar ? p.ar : p.en).title,
          when: ar ? tr.dateAr : tr.date,
          tag: tr.past ? L.tripPast : L.tripUpcoming,
          tagBg: tr.past ? '#F2F4F6' : '#EBFA9E',
          tone: p.tone, slot: 'tp-mytrip-' + p.id,
          shot: this.ppic(p.id, 500), noShot: !this.ppic(p.id), hasShot: !!this.ppic(p.id),
          href: '#/trip/' + p.id, cta: L.trackThis
        };
      }),
      features: [
        { title: L.featDocs, body: L.featDocsBody, tone: '#CFF2ED' },
        { title: L.featGuide, body: L.featGuideBody, tone: '#EBFA9E' },
        { title: L.featChange, body: L.featChangeBody, tone: '#E7DBF7' },
        { title: L.featBalance, body: L.featBalanceBody, tone: '#F6DCCB' }
      ],
      crumbs: (s.bstep === 1 || s.bstep === 2 || s.bstep === 3) === false ? [] : [L.stepDetails, L.stepPassword, L.stepDone].map((label, i) => ({
        label: label, num: String(i + 1),
        numBg: s.bstep > i + 1 ? '#1C2436' : (s.bstep === i + 1 ? '#EBFA9E' : '#F2F4F6'),
        numFg: s.bstep > i + 1 ? '#fff' : '#1C2436',
        labelFg: s.bstep >= i + 1 ? '#1C2436' : '#8A9099',
        barBg: s.bstep > i + 1 ? '#1C2436' : '#E6E8EC'
      })),
      // Verification is now inline on step 1, so the old standalone verify step never renders.
      isStep1: s.bstep === 1, isStep2: false, isStep3: s.bstep === 2, isStep4: s.bstep === 3,
      showSteps: s.bstep === 1 || s.bstep === 2 || s.bstep === 3,
      atRegister: s.bstep === 1,
      codeSent: s.codeSent && !s.phoneOk, phoneOk: s.phoneOk,
      emailCodeSent: s.emailSent && !s.emailOk, emailOk: s.emailOk,
      showVerifyPhone: /^1[0125]\d{8}$/.test(s.bphone) && !s.codeSent && !s.phoneOk,
      showVerifyEmail: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.bemail.trim()) && !s.emailSent && !s.emailOk,
      sendPhoneCode: () => this.setState({ codeSent: true, bcode2: '', resent: false }),
      sendEmailCode: () => this.setState({ emailSent: true, bcode1: '' }),
      phoneDigits: s.bphone.length + '/10',
      phoneHintText: /^1[0125]\d{8}$/.test(s.bphone) ? L.phoneWhy : (s.bphone ? L.phoneHint + ' · ' + s.bphone.length + '/10' : L.phoneWhy),
      resendEmail: () => this.setState({ bcode1: '' }),
      nextBg: s.phoneOk && s.bname.trim() ? '#EBFA9E' : '#F0F2F4',
      nextFg: s.phoneOk && s.bname.trim() ? '#1C2436' : '#A9AFB8',
      nextCursor: s.phoneOk && s.bname.trim() ? 'pointer' : 'not-allowed',
      nextBlocked: !(s.phoneOk && s.bname.trim()),
      nextHint: s.phoneOk ? '' : L.verifyFirst,
      resendCode: () => this.setState({ resent: true, bcode2: '' }),
      atReset: s.bstep === 'reset',
      atLogin: s.bstep === 'login',
      demoAccounts: ACCOUNTS.map((a) => ({
        line: '+20 ' + a.phone + '  /  ' + a.pass,
        fill: () => this.setState({ loginid: a.phone, bphone: a.phone, loginpass: a.pass, berr: {} })
      })),
      goLogin: () => this.setState({ bstep: 'login', loginpass: '', berr: {} }),
      goRegister: () => this.setState({ bstep: 1, loginpass: '', berr: {}, loginNotice: '' }),
      loginId: s.loginid, loginIdErr: s.berr.id || '',
      loginIdBd: s.berr.id ? '#C0392B' : '#DDE1E6',
      onLoginId: (e) => this.setState({ loginid: e.target.value, berr: Object.assign({}, s.berr, { id: '' }) }),
      loginNotice: s.loginNotice || '', hasNotice: !!s.loginNotice,
      doSignIn: (e) => {
        e.preventDefault();
        const acc = this.findAccount(s.loginid);
        const er = {};
        if (!s.loginid.trim()) er.id = L.errIdEmpty;
        else if (!acc) er.id = L.errIdNotFound;
        if (acc && s.loginpass !== acc.pass) er.login = L.errWrongPass;
        if (!acc && !s.loginpass) er.login = L.errWrongPass;
        if (Object.keys(er).length) { this.setState({ berr: er }); return; }
        if (window.TPData && acc.id) window.TPData.signIn(acc.id);
        this.setState({ authPhone: acc.phone, bname: acc.name, bemail: acc.email, bphone: acc.phone, loginNotice: '', berr: {} });
        this.afterAuth(false);
      },

      leftKick: (s.bstep === 'login') ? L.signInNav : ((s.bstep === 'reset' || s.bstep === 'resetcode' || s.bstep === 'resetnew') ? L.forgotPass : L.bookKicker),
      leftTitle: (s.bstep === 'login') ? L.signInTitle : ((s.bstep === 'reset' || s.bstep === 'resetcode' || s.bstep === 'resetnew') ? L.resetPickTitle : L.bookTitle),
      leftBody: (s.bstep === 'login') ? L.signInBody : ((s.bstep === 'reset' || s.bstep === 'resetcode' || s.bstep === 'resetnew') ? L.resetPickBody : L.bookBody),
      atResetPick: s.bstep === 'reset', atResetCode: s.bstep === 'resetcode', atResetNew: s.bstep === 'resetnew',
      goResetPick: () => this.setState({ bstep: 'reset', bcode2: '', bpass: '', bpass2: '', berr: {} }),
      resetCh: s.resetCh,
      smsBg: s.resetCh === 'sms' ? '#F6FCE4' : '#fff', smsBd: s.resetCh === 'sms' ? '#1C2436' : '#DDE1E6',
      smsDot: s.resetCh === 'sms' ? '#1C2436' : 'transparent',
      emailBg: s.resetCh === 'email' ? '#F6FCE4' : '#fff', emailBd: s.resetCh === 'email' ? '#1C2436' : '#DDE1E6',
      emailDot: s.resetCh === 'email' ? '#1C2436' : 'transparent',
      pickSms: () => this.setState({ resetCh: 'sms', berr: Object.assign({}, s.berr, { id: '' }) }),
      pickEmail: () => this.setState({ resetCh: 'email', berr: Object.assign({}, s.berr, { id: '' }) }),
      resetPhoneMask: (() => { const acc = this.findAccount(s.loginid); return acc ? '+20 ' + acc.phone.slice(0, 3) + ' ••• ' + acc.phone.slice(-2) : ''; })(),
      resetEmailMask: (() => { const acc = this.findAccount(s.loginid); return acc ? this.maskMail(acc.email) : ''; })(),
      resetTarget: (() => {
        const acc = this.findAccount(s.loginid);
        if (!acc) return '';
        return s.resetCh === 'email' ? this.maskMail(acc.email) : '+20 ' + acc.phone.slice(0, 3) + ' ••• ' + acc.phone.slice(-2);
      })(),
      sendReset: (e) => {
        e.preventDefault();
        const acc = this.findAccount(s.loginid);
        if (!s.loginid.trim()) { this.setState({ berr: { id: L.errIdEmpty } }); return; }
        if (!acc) { this.setState({ berr: { id: L.errIdNotFound } }); return; }
        this.setState({ bstep: 'resetcode', resetCh: s.resetCh || 'sms', bcode2: '', berr: {} });
      },
      verifyReset: (e) => {
        e.preventDefault();
        if (!/^\d{6}$/.test(s.bcode2)) this.setState({ berr: { code2: L.errCode } });
        else this.setState({ bstep: 'resetnew', bpass: '', bpass2: '', berr: {} });
      },
      doReset: (e) => {
        e.preventDefault();
        const er = {};
        if (s.bpass.length < 8) er.pass = L.errPassShort;
        if (s.bpass !== s.bpass2) er.pass2 = L.errPassMatch;
        if (Object.keys(er).length) { this.setState({ berr: er }); return; }
        const acc = this.findAccount(s.loginid);
        if (acc) { acc.pass = s.bpass; if (window.TPData && acc.id) window.TPData.setPassword(acc.id, s.bpass); }
        this.setState({ bstep: 'login', loginpass: '', bpass: '', bpass2: '', bcode2: '', loginNotice: L.resetOkNotice, berr: {} });
      },
      bookTrip: prog.title, bookTripPrice: prog.priceLabel, bookTripDeposit: prog.depositLabel,
      // the trip kept for a visitor who is not signed in yet (see startBooking)
      hasPick: !!(s.pick && !s.authPhone && s.pick.program === selected.id),
      hasPickMeta: !!(s.pick && (s.pick.start || s.pick.pax)),
      pickMeta: (() => {
        const pk = s.pick, TP = window.TPData;
        if (!pk) return '';
        const n = pk.pax || 0, num = (x) => (ar && TP ? TP.arNum(x) : String(x));
        const who = !n ? '' : (n === 1 ? L.pickOne : (n === 2 ? L.pickTwo : L.pickMany.replace('{n}', num(n))));
        const when = pk.start && TP ? TP.fmtDate(pk.start, ar ? 'ar' : 'en') : '';
        return [when, who].filter(Boolean).join(' · ');
      })(),
      pickRemoveAria: L.pickRemove + ' · ' + prog.title,
      dropPick: () => { if (window.TPData && window.TPData.pick) window.TPData.pick.clear(); this.setState({ pick: null }); if (/^#\/book\//.test(window.location.hash)) this.go('#/book'); },
      bbusy: !!s.bbusy,
      signInLabel: s.bbusy ? L.pickOpening : L.signInBtn,
      createLabel: s.bbusy ? L.pickCreating : L.createAccount,
      bEmail: s.bemail, bPhone: s.bphone, bCode1: s.bcode1, bCode2: s.bcode2,
      bPass: s.bpass, bPass2: s.bpass2,
      bEmailErr: s.berr.email || '', bPhoneErr: s.berr.phone || '',
      bCode1Err: s.berr.code1 || '', bCode2Err: s.berr.code2 || '',
      bPassErr: s.berr.pass || '', bPass2Err: s.berr.pass2 || '',
      bEmailBd: s.berr.email ? '#C0392B' : '#DDE1E6', bPhoneBd: s.berr.phone ? '#C0392B' : '#DDE1E6',
      bCode1Bd: s.berr.code1 ? '#C0392B' : '#DDE1E6', bCode2Bd: s.berr.code2 ? '#C0392B' : '#DDE1E6',
      bPassBd: s.berr.pass ? '#C0392B' : '#DDE1E6', bPass2Bd: s.berr.pass2 ? '#C0392B' : '#DDE1E6',
      maskedEmail: s.bemail, maskedPhone: '+20 ' + s.bphone,
      resent: s.resent,
      bWaOn: !!s.bwa, toggleBWa: () => this.setState({ bwa: !this.state.bwa }),
      pwChecks: [
        { label: L.pwLen, ok: s.bpass.length >= 8 },
        { label: L.pwLetter, ok: /[A-Za-z\u0621-\u064A]/.test(s.bpass) },
        { label: L.pwNum, ok: /\d/.test(s.bpass) },
        { label: L.pwMatch, ok: s.bpass.length > 0 && s.bpass === s.bpass2 }
      ].map((c) => ({ label: c.label, bg: c.ok ? '#EBFA9E' : '#F2F4F6', fg: c.ok ? '#1C2436' : '#8A9099', mark: c.ok ? '✓' : '·' })),
      onBEmail: (e) => {
        const v = e.target.value;
        const valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
        this.setState({ bemail: v, emailSent: valid ? s.emailSent : false, emailOk: valid ? s.emailOk : false, bcode1: valid ? s.bcode1 : '', berr: Object.assign({}, s.berr, { email: '' }) });
      },
      onBPhone: (e) => {
        // People type the local leading 0 (0101…) — drop it, the +20 prefix is already shown.
        const v = e.target.value.replace(/[^\d]/g, '').replace(/^0+/, '').slice(0, 10);
        const valid = /^1[0125]\d{8}$/.test(v);
        const next = { bphone: v, berr: Object.assign({}, s.berr, { phone: '' }) };
        if (!valid) { next.phoneOk = false; next.codeSent = false; next.bcode2 = ''; }
        if (valid && KNOWN.indexOf(v) > -1 && s.bstep === 1) next.bstep = 'exists';
        this.setState(next);
      },
      onBCode1: (e) => {
        const v = e.target.value.replace(/[^\d]/g, '').slice(0, 6);
        this.setState({ bcode1: v, emailOk: /^\d{6}$/.test(v), berr: Object.assign({}, s.berr, { code1: '' }) });
      },
      onBCode2: (e) => {
        const v = e.target.value.replace(/[^\d]/g, '').slice(0, 6);
        this.setState({ bcode2: v, phoneOk: /^\d{6}$/.test(v), berr: Object.assign({}, s.berr, { code2: '' }) });
      },
      onBPass: (e) => this.setState({ bpass: e.target.value, berr: Object.assign({}, s.berr, { pass: '' }) }),
      onBPass2: (e) => this.setState({ bpass2: e.target.value, berr: Object.assign({}, s.berr, { pass2: '' }) }),
      submitStep1: (e) => {
        e.preventDefault();
        const er = {};
        if (!s.bname.trim()) er.name = L.errNameReq;
        if (!s.bphone.trim()) er.phone = L.errPhoneReq;
        else if (!/^1[0125]\d{8}$/.test(s.bphone.trim())) er.phone = L.errPhoneBad;
        if (s.bemail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.bemail.trim())) er.email = L.errEmailBad;
        if (!s.phoneOk) er.code2 = L.errCode;
        if (Object.keys(er).length) { this.setState({ berr: er }); return; }
        if (KNOWN.indexOf(s.bphone.trim()) > -1) this.setState({ bstep: 'exists', berr: {} });
        else this.setState({ bstep: 2, berr: {} });
      },
      submitStep2: (e) => {
        e.preventDefault();
        const er = {};
        if (!/^\d{6}$/.test(s.bcode2)) er.code2 = L.errCode;
        if (s.bemail.trim() && s.bcode1.trim() && !/^\d{6}$/.test(s.bcode1)) er.code1 = L.errCode;
        if (Object.keys(er).length) this.setState({ berr: er });
        else this.setState({ bstep: 3, berr: {} });
      },
      submitStep3: (e) => {
        e.preventDefault();
        const er = {};
        if (s.bpass.length < 8) er.pass = L.errPassShort;
        else if (!/[A-Za-z\u0621-\u064A]/.test(s.bpass) || !/\d/.test(s.bpass)) er.pass = L.errPassWeak;
        if (s.bpass !== s.bpass2) er.pass2 = L.errPassMatch;
        if (Object.keys(er).length) this.setState({ berr: er });
        else if (s.bbusy) return;
        else {
          // A trip picked before: the account opens straight into the App, on that trip.
          const waiting = !!(window.TPData && window.TPData.pick && window.TPData.pick.get());
          this.setState(waiting ? { bbusy: true, authPhone: s.bphone, berr: {} } : { bstep: 3, authPhone: s.bphone, berr: {} });
          // The new traveller is a real customer from now on: Admin → Customers, and the App.
          if (window.TPData) window.TPData.register({ name: s.bname, phone: s.bphone, email: s.bemail, pass: s.bpass, waOpt: !!s.bwa }).then(() => {
            syncAccounts();
            if (waiting) this.afterAuth(true); else this.setState({ tick: Date.now() });
          }, () => { if (waiting) this.setState({ bbusy: false, bstep: 3 }); });
        }
      },
      resendCodes: () => this.setState({ resent: true }),
      backTo1: () => this.setState({ bstep: 1, berr: {} }),
      backTo2: () => this.setState({ bstep: 2, berr: {} }),
      bookingHref: this.props.bookingUrl || '#/search',

      isDest: s.page === 'destinations' && this.pageOn('destinations'), guideCity: s.guideCity || '', isAbout: s.page === 'about' && this.pageOn('about'), isGuides: s.page === 'guides' && this.pageOn('guides'),
      isCareers: s.page === 'careers' && this.pageOn('careers'), isBlog: s.page === 'blog' && this.pageOn('blog'), isPost: s.page === 'post' && this.pageOn('post'),
      isFaq: s.page === 'faq' && this.pageOn('faq'), isContact: s.page === 'contact' && this.pageOn('contact'), isStyleguide: s.page === 'styleguide' && this.pageOn('styleguide'),
      isNotFound: s.page === '404' || !this.pageOn(s.page),
      destinations: d.CITIES.map((c, i) => {
        const n = d.PROGRAMS.filter((p) => p.cities.indexOf(c.id) > -1).length;
        return {
          shot: this.pic(c.id, 600),
          noShot: !this.pic(c.id), hasShot: !!this.pic(c.id),
          name: ar ? c.ar : c.en, countLabel: n + ' ' + L.programsIn,
          tone: TONES[i % TONES.length], slot: 'tp-city-' + c.id, slotLabel: L.slotCity,
          shot: this.pic(c.id, 600), cursor: this.pic(c.id) ? 'zoom-in' : 'default',
          pick: () => { this.setState({ city: c.id, ptype: 'all' }); this.go('#/programs'); }
        };
      }),
      values: L.values.map((v, i) => ({
        title: v.title, body: v.body,
        tone: ['#EBFA9E', '#CFF2ED', '#E7DBF7'][i],
        icon: this.glyph(['users', 'clock', 'compass'][i] || 'compass')
      })),
      heroSlot: 'tp-hero', heroSlotLabel: 'Hero photograph',
      aboutSlot: 'tp-about', aboutSlotLabel: 'About photograph',
      heroShot: this.sitePic('hero', 'giza', 1200), heroNoShot: !this.sitePic('hero', 'giza'), hasHeroShot: !!this.sitePic('hero', 'giza'),
      heroCursor: this.sitePic('hero', 'giza') ? 'zoom-in' : 'default',
      aboutShot: this.sitePic('about', 'luxor', 1600), aboutNoShot: !this.sitePic('about', 'luxor'), hasAboutShot: !!this.sitePic('about', 'luxor'),
      aboutCursor: this.sitePic('about', 'luxor') ? 'zoom-in' : 'default',
      guides: L.guides.map((m, i) => {
        const cid = ['cairo', 'luxor', 'aswan', 'dahab', 'siwa', 'alex'][i % 6];
        return {
          name: m.name, role: m.role, tone: TONES[i % TONES.length], slot: 'tp-guide-' + i,
          shot: this.pic(cid, 500), noShot: !this.pic(cid), hasShot: !!this.pic(cid),
          cursor: this.pic(cid) ? 'zoom-in' : 'default'
        };
      }),
      perks: L.perks, jobs: L.jobs, swatches: L.swatches,
      posts: L.postTitles.map((title, i) => ({
        title: title, read: L.reads[i], author: L.quoteName,
        shot: this.pic(["giza","luxor","aswan","cairo","hurghada","dahab","alex","siwa","sharm"][i % 9], 700),
        tone: TONES[i % TONES.length], slot: 'tp-post-' + i, slotLabel: L.slotPost
      })),
      faqs: L.faqs.map((f, i) => ({
        q: f.q, a: f.a,
        sign: s.faqOpen === i ? '–' : '+',
        iconBg: s.faqOpen === i ? '#EBFA9E' : '#F2F4F6',
        maxH: s.faqOpen === i ? '320px' : '0px',
        toggle: () => this.setState({ faqOpen: s.faqOpen === i ? -1 : i })
      })),
      sent: s.sent, notSent: !s.sent,
      fName: s.name, fEmail: s.email, fMsg: s.msg,
      nameError: s.errors.name || '', emailError: s.errors.email || '', msgError: s.errors.msg || '',
      nameBorder: s.errors.name ? '#C0392B' : '#DDE1E6',
      emailBorder: s.errors.email ? '#C0392B' : '#DDE1E6',
      msgBorder: s.errors.msg ? '#C0392B' : '#DDE1E6',
      onName: (e) => this.setState({ name: e.target.value, errors: Object.assign({}, s.errors, { name: '' }) }),
      onEmail: (e) => this.setState({ email: e.target.value, errors: Object.assign({}, s.errors, { email: '' }) }),
      onMsg: (e) => this.setState({ msg: e.target.value, errors: Object.assign({}, s.errors, { msg: '' }) }),
      submitForm: (e) => {
        e.preventDefault();
        const er = {};
        if (!s.name.trim()) er.name = L.errName;
        if (!s.email.trim()) er.email = L.errEmailReq;
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.email.trim())) er.email = L.errEmailBad;
        if (s.msg.trim().length < 10) er.msg = L.errMsg;
        if (Object.keys(er).length) this.setState({ errors: er });
        else {
          this.setState({ sent: true, errors: {} });
          if (window.TPData) window.TPData.contact({ name: s.name, email: s.email, msg: s.msg });
        }
      },
      resetForm: () => this.setState({ sent: false, name: '', email: '', msg: '', errors: {} }),
      nlEmail: s.nlEmail || '', onNl: (e) => this.setState({ nlEmail: e.target.value, nlState: '' }),
      nlLabel: s.nlState === 'ok' ? (ar ? 'تم الاشتراك ✓' : 'Subscribed ✓') : L.join,
      nlBd: s.nlState === 'bad' ? '#E9A39A' : '#3F635E',
      joinNl: () => {
        const v = String(s.nlEmail || '').trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { this.setState({ nlState: 'bad' }); return; }
        if (window.TPData) window.TPData.subscribe(v);
        this.setState({ nlState: 'ok', nlEmail: '' });
      },
      ctEmail: (s.mo && s.mo.CONTACT && s.mo.CONTACT.email) || 'book@tourpass.eg',
      ctPhone: (s.mo && s.mo.CONTACT && s.mo.CONTACT.phone) || '+20 10 1234 5678',
      ctTel: 'tel:' + String((s.mo && s.mo.CONTACT && s.mo.CONTACT.phone) || '+20 10 1234 5678').replace(/[^+\d]/g, ''),
      featured: featured,
      strip: (function (list) { return list.concat(list); })(d.CITIES.filter((c) => !!this.pic(c.id))).map((c, i) => ({
        name: ar ? c.ar : c.en,
        slot: 'tp-strip-' + c.id + '-' + i,
        shot: this.pic(c.id, 500), noShot: !this.pic(c.id), hasShot: !!this.pic(c.id),
        tone: TONES[i % TONES.length]
      })),
      rateChips: [0, 4.9, 4.8, 4.7].map((v) => {
        const on = (s.minRate || 0) === v;
        const n = d.PROGRAMS.filter((p) => inCity(p) && inCat(p) && inPrice(p) && (!v || parseFloat(p.rating) >= v - 0.001)).length;
        return {
          label: v ? v.toFixed(1) + '+ · ' + n : L.anyRating, hasStar: v > 0,
          bg: on ? '#1C2436' : '#fff', fg: on ? '#fff' : '#1C2436', bd: on ? '#1C2436' : '#E6E8EC',
          pick: () => this.setState({ minRate: v })
        };
      }),
      cityChips: [{ id: 'all', label: L.allEgypt }].concat(d.CITIES.map((c) => ({ id: c.id, label: ar ? c.ar : c.en }))).map((c) => ({
        label: c.label,
        bg: s.city === c.id ? '#1C2436' : '#fff',
        fg: s.city === c.id ? '#fff' : '#1C2436',
        bd: s.city === c.id ? '#1C2436' : '#DDE1E6',
        pick: () => this.setState({ city: c.id })
      })),
      catCards: [{ id: 'all', label: L.filterAll, note: L.everythingNote }]
        .concat(d.TYPES.map((x) => ({ id: x.id, label: ar ? x.ar : x.en, note: ar ? (x.noteAr || '') : (x.noteEn || '') })))
        .map((x) => {
          const on = s.ptype === x.id;
          const n = d.PROGRAMS.filter((p) => (x.id === 'all' || p.type === x.id) && inCity(p) && inPrice(p) && inRate(p)).length;
          return {
            label: x.label, note: x.note, count: String(n),
            showNote: s.width > 1040, pad: s.width > 1040 ? '18px 20px' : '12px 14px', fs: s.width > 1040 ? '17px' : '15px',
            bg: on ? '#F7FBE8' : '#fff',
            bd: on ? '#1C2436' : '#E6E8EC',
            fg: '#1C2436',
            noteFg: on ? '#4A5340' : '#8A9099',
            pillBg: on ? '#EBFA9E' : '#F2F4F6',
            pillFg: '#1C2436',
            pick: () => this.setState({ ptype: x.id })
          };
        }),
      // --- price range -------------------------------------------------
      pFloor: pFloor, pCeil: pCeil, pStep: pStep,
      pMinVal: pLo, pMaxVal: pHi,
      pMinText: String(M ? M.raw(pLo, s.cur || 'usd', !!s.resident) : pLo),
      pMaxText: String(M ? M.raw(pHi, s.cur || 'usd', !!s.resident) : pHi),
      pMinLabel: this.money(pLo), pMaxLabel: this.money(pHi),
      pMinPct: pct(pLo), pMaxPct: pct(pHi),
      pFillStart: pct(pLo), pFillWidth: (((pHi - pLo) / (pCeil - pFloor)) * 100).toFixed(2) + '%',
      pBubbleOp: s.dragging ? '1' : '.55',
      priceReadout: (pLo <= pFloor && pHi >= pCeil)
        ? L.anyPrice
        : this.money(pLo) + ' – ' + this.money(pHi) + '  ·  ' + results.length + ' ' + L.programmesWord,
      onPMin: (e) => {
        const v = Math.min(Number(e.target.value), pHi - pStep);
        this.setState({ pmin: Math.max(pFloor, v), band: 'all', dragging: true });
        this.settle();
      },
      onPMax: (e) => {
        const v = Math.max(Number(e.target.value), pLo + pStep);
        this.setState({ pmax: Math.min(pCeil, v), band: 'all', dragging: true });
        this.settle();
      },
      onPMinText: (e) => {
        const usd = M ? M.toUsd(String(e.target.value).replace(/[^\d]/g, ''), s.cur || 'usd', !!s.resident) : Number(e.target.value);
        this.setState({ pmin: Math.max(pFloor, Math.min(usd, pHi - pStep)), band: 'all' });
      },
      onPMaxText: (e) => {
        const usd = M ? M.toUsd(String(e.target.value).replace(/[^\d]/g, ''), s.cur || 'usd', !!s.resident) : Number(e.target.value);
        this.setState({ pmax: Math.min(pCeil, Math.max(usd, pLo + pStep)), band: 'all' });
      },
      resetPrice: () => this.setState({ pmin: null, pmax: null, band: 'all' }),

      // --- currency ---------------------------------------------------
      curSymbol: curNow.symbol, curCode: curNow.code, curLabel: ar ? curNow.arShort : curNow.code,
      curOpen: !!s.curOpen,
      toggleCur: () => this.setState({ curOpen: !s.curOpen, langOpen: false }),
      residentOn: !!s.resident,
      residentNote: s.resident ? L.residentOn : '',
      curList: (M ? M.CURRENCIES : []).map((c) => ({
        code: c.code, label: ar ? c.arShort : c.code, name: ar ? c.ar : c.en, symbol: c.symbol,
        locked: !!c.gated && !s.resident,
        lockLabel: (!!c.gated && !s.resident) ? L.verifyToUnlock : '',
        on: (s.cur || 'usd') === c.id,
        bg: (s.cur || 'usd') === c.id ? '#F7F8F5' : '#fff',
        segBd: (s.cur || 'usd') === c.id ? '#1C2436' : '#E6E8EC',
        fg: '#1C2436',
        pick: () => this.setState({ cur: c.id, resident: c.id === 'egp', payCur: '', curOpen: false })
      })),
      idOpen: !!s.idOpen, natId: s.natId || '', idErr: s.idErr || '',
      idBd: s.idErr ? '#C0392B' : '#DDE1E6',
      onNatId: (e) => this.setState({ natId: e.target.value.replace(/[^\d]/g, '').slice(0, 14), idErr: '' }),
      natIdCount: (s.natId || '').length + ' / 14',
      closeId: () => this.setState({ idOpen: false, idErr: '' }),
      submitId: () => {
        const r = M ? M.checkNationalId(s.natId) : { ok: false, reason: 'length' };
        if (!r.ok) {
          this.setState({ idErr: r.reason === 'length' ? L.idErrLength : L.idErrShape });
          return;
        }
        this.setState({ resident: true, cur: 'egp', idOpen: false, idErr: '' });
      },
      bandChips: BANDS.map((b) => ({
        label: ar ? b.ar : b.en,
        bg: (s.band || 'all') === b.id ? '#EBFA9E' : '#fff',
        fg: '#1C2436',
        bd: (s.band || 'all') === b.id ? '#1C2436' : '#E6E8EC',
        pick: () => this.setState({ band: b.id })
      })),
      fCompact: s.width <= 1040,
      filtersOpen: !!s.filtersOpen,
      showFilters: s.width > 1040 || !!s.filtersOpen,
      toggleFilters: () => this.setState({ filtersOpen: !s.filtersOpen }),
      chevron: s.filtersOpen ? 'rotate(180deg)' : 'none',
      fPad: s.width > 1040 ? 'clamp(22px,2.6vw,32px)' : '16px 18px',
      fGap: s.width > 1040 ? 'clamp(22px,2.4vw,30px)' : '20px',
      fLabelGap: s.width > 1040 ? '14px' : '10px',
      kGap: s.width > 1040 ? '12px' : '8px',
      kCols: s.width > 1040 ? 'repeat(auto-fit,minmax(min(100%,190px),1fr))' : 'repeat(auto-fit,minmax(min(100%,140px),1fr))',
      activeN: String([s.city !== 'all', s.ptype !== 'all', (s.band && s.band !== 'all') || s.pmin !== null || s.pmax !== null, !!s.minRate].filter(Boolean).length + Object.keys(mf).filter((k) => mf[k]).length),
      hasActive: [s.city !== 'all', s.ptype !== 'all', (s.band && s.band !== 'all') || s.pmin !== null || s.pmax !== null, !!s.minRate, Object.keys(mf).some((k) => mf[k])].some(Boolean),
      mfx: (() => {
        // each choice shows how many programmes it leaves; a filter no programme has data for stays hidden
        const base = d.PROGRAMS.filter((p) => inCity(p) && inCat(p) && inPrice(p) && inRate(p));
        const count = (patch) => base.filter((p) => mfTest(p, Object.assign({}, mf, patch))).length;
        const infos = d.PROGRAMS.map(infoOf).filter(Boolean);
        const setMf = (patch) => this.setState((st) => ({ mf: Object.assign({}, st.mf || {}, patch) }));
        const chip = (key, val, label) => { const on = mf[key] === val; return { k: key + '-' + val, label: label + ' · ' + count({ [key]: on ? '' : val }), on: on ? 'true' : 'false',
          bg: on ? '#1C2436' : '#fff', fg: on ? '#fff' : '#1C2436', bd: on ? '#1C2436' : '#E6E8EC', pick: () => setMf({ [key]: on ? '' : val }) }; };
        const LN = { en: ['English', 'الإنجليزية'], ar: ['Arabic', 'العربية'], fr: ['French', 'الفرنسية'], de: ['German', 'الألمانية'], it: ['Italian', 'الإيطالية'], es: ['Spanish', 'الإسبانية'], ru: ['Russian', 'الروسية'], zh: ['Chinese', 'الصينية'] };
        const levels = ['easy', 'moderate', 'hard'].filter((v) => infos.some((I) => I.level === v));
        const styles = ['shared', 'private'].filter((v) => infos.some((I) => I.style === v));
        const langs = Object.keys(LN).filter((v) => infos.some((I) => (I.langs || []).indexOf(v) > -1));
        const groups = [];
        if (levels.length > 1) groups.push({ k: 'level', label: L.fLevel, chips: levels.map((v) => chip('level', v, ({ easy: L.lvEasy, moderate: L.lvModerate, hard: L.lvHard })[v])) });
        if (styles.length > 1) groups.push({ k: 'style', label: L.fStyle, chips: styles.map((v) => chip('style', v, v === 'private' ? L.privateG : L.sharedG)) });
        if (langs.length > 1) groups.push({ k: 'lang', label: L.fLang, chips: langs.map((v) => chip('lang', v, LN[v][ar ? 1 : 0])) });
        const flags = [];
        if (infos.length) flags.push(chip('kids', true, L.fKids));
        if (infos.some((I) => I.pickup)) flags.push(chip('pickup', true, L.fPickup));
        if (flags.length) groups.push({ k: 'flags', label: '', chips: flags });
        const n = Object.keys(mf).filter((k) => mf[k]).length;
        return { has: true, open: !!s.mfOpen, groups: groups, hasGroups: groups.length > 0,
          toggle: () => this.setState({ mfOpen: !s.mfOpen }), label: (s.mfOpen ? L.fewerFilters : L.moreFilters) + (n ? ' (' + n + ')' : ''),
          from: mf.from || '', to: mf.to || '', onFrom: (e) => setMf({ from: e.target.value }), onTo: (e) => setMf({ to: e.target.value }),
          minDate: window.TPData ? window.TPData.isoDay(window.TPData.now()) : '' };
      })(),
      results: results,
      resultsLabel: results.length + ' ' + (results.length === 1 ? L.resultsOne : L.resultsMany),
      hasResults: results.length > 0, noResults: results.length === 0,
      clearFilters: () => this.setState({ minRate: 0, city: 'all', ptype: 'all', band: 'all', pmin: null, pmax: null, mf: {} }),
      pillars: L.pillars.map((p, i) => ({
        title: p.title, body: p.body,
        tone: ['#CFF2ED', '#EBFA9E', '#E7DBF7'][i],
        icon: this.glyph(['badge', 'tag', 'route'][i] || 'compass')
      })),
      whyPoints: L.whyPoints, stats: L.stats, steps: L.steps
    };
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
