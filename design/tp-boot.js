/* tp-boot.js — the very first script on the page: puts up the TourPass loading screen
 * at once (before the data store and the part's design have loaded), in the look of
 * the part being opened: Website/Booking page, or the App/Admin dashboards.
 * tp-shell.js calls TPLoader.show() again when a link leaves for another part, and
 * each part calls window.__tpReady() once its real content is on screen.
 */
(function () {
  'use strict';
  function partOf(hash) {
    var segs = String(hash || '').replace(/^#\/?/, '').split(/[/?]/);
    if (segs[0] === 'a') segs = segs.slice(2);   // #/a/CODE/page: an agent's link to a page
    var seg = segs[0] || '';
    if (seg === 'admin' || seg === 'agent') return 'admin';
    if (seg === 'app') return 'app';
    if (seg === 'search' || seg === 'results' || seg === 'flow') return 'booking';
    return 'site';
  }
  // Shown from the first moment (and the moment a link leaves for another part) until
  // the part has drawn its real content, so no half-built page, raw template or
  // "page not found" ever flashes by. Each part's look: Website/Booking or App/Admin.
  var LOAD_TEXT = {
    en: { site: 'Loading TourPass…', booking: 'Loading your booking…', app: 'Opening your account…', admin: 'Opening the dashboard…', agent: 'Opening the agent portal…', sub: { admin: 'Operator', agent: 'Agents', app: 'Traveller app' } },
    ar: { site: 'جارٍ تحميل TourPass…', booking: 'جارٍ تحميل الحجز…', app: 'جارٍ فتح حسابك…', admin: 'جارٍ فتح لوحة الإدارة…', agent: 'جارٍ فتح بوابة الوكلاء…', sub: { admin: 'لوحة التشغيل', agent: 'الوكلاء', app: 'تطبيق المسافر' } },
    es: { site: 'Cargando TourPass…', booking: 'Cargando tu reserva…', app: 'Abriendo tu cuenta…', admin: 'Abriendo el panel…', agent: 'Abriendo el portal de agentes…', sub: { admin: 'Operador', agent: 'Agentes', app: 'App del viajero' } },
    de: { site: 'TourPass wird geladen…', booking: 'Buchung wird geladen…', app: 'Dein Konto wird geöffnet…', admin: 'Dashboard wird geöffnet…', agent: 'Agentenportal wird geöffnet…', sub: { admin: 'Betreiber', agent: 'Agenten', app: 'Reise-App' } },
    fr: { site: 'Chargement de TourPass…', booking: 'Chargement de votre réservation…', app: 'Ouverture de votre compte…', admin: 'Ouverture du tableau de bord…', agent: 'Ouverture du portail agents…', sub: { admin: 'Opérateur', agent: 'Agents', app: 'Appli voyageur' } }
  };
  function store(k) { try { return window.localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function loaderKind(p, hash) { return p === 'admin' && /^#\/agent/.test(hash || '') ? 'agent' : p; }
  function loaderLang(p) {
    var l = p === 'admin' ? (store('tp-admin-lang') || (store('tp-lang') === 'ar' ? 'ar' : 'en')) : (p === 'app' ? store('tp-app-lang') || store('tp-lang') : store('tp-lang'));
    return LOAD_TEXT[l] ? l : 'en';
  }
  var loaderEl = null, loaderTimer = 0;
  function showLoader(p, hash) {
    if (!document.body) return;
    var kind = loaderKind(p, hash), lang = loaderLang(p), L = LOAD_TEXT[lang];
    var dash = p === 'admin' || p === 'app';
    var dark = dash && store(p === 'admin' ? 'tp-admin-theme' : 'tp-app-theme') === 'dark';
    // the Admin in the TourPass brand (unless its classic look was chosen), the App in its indigo
    var brand = p === 'admin' && store('tp-admin-accent') !== 'classic';
    var C = dash ? (brand ? (dark ? { bg: '#0f141c', ink: '#ffffff', muted: '#a6aebc', track: '#273041', brand: '#EBFA9E', mark: '#EBFA9E', markInk: '#1C2436', glow: 'rgba(235,250,158,.22)' }
        : { bg: '#f4f6f3', ink: '#1C2436', muted: '#5D6473', track: '#e3e7e9', brand: '#2A514C', mark: '#EBFA9E', markInk: '#1C2436', glow: 'rgba(42,81,76,.22)' })
      : (dark ? { bg: '#232333', ink: '#ffffff', muted: '#a7a9cb', track: '#3a3b55', brand: '#7c7fff', mark: '#7c7fff', markInk: '#fff', glow: 'rgba(105,108,255,.32)' } : { bg: '#f5f5f9', ink: '#2b2c40', muted: '#6c7f95', track: '#e2e3ee', brand: '#696cff', mark: '#696cff', markInk: '#fff', glow: 'rgba(105,108,255,.32)' }))
      : { bg: '#ffffff', ink: '#1C2436', muted: '#5D6473', track: '#EDEFF2', brand: '#2A514C' };
    if (!document.getElementById('tp-loader-css')) {
      var css = document.createElement('style');
      css.id = 'tp-loader-css';
      css.textContent = '@keyframes tpLdSpin{to{transform:rotate(330deg)}}@keyframes tpLdBar{0%{transform:translateX(-110%)}100%{transform:translateX(260%)}}@keyframes tpLdIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}' +
        '#tp-loader .tp-ld-arc{animation:tpLdSpin .9s cubic-bezier(.5,.1,.5,.9) infinite}#tp-loader .tp-ld-run{animation:tpLdBar 1.15s ease-in-out infinite}#tp-loader .tp-ld-box{animation:tpLdIn .3s ease .12s both}' +
        '@media (prefers-reduced-motion:reduce){#tp-loader .tp-ld-arc,#tp-loader .tp-ld-run{animation-duration:3s}}';
      document.head.appendChild(css);
    }
    var el = loaderEl || document.createElement('div');
    el.id = 'tp-loader';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    el.style.cssText = 'position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:24px;background:' + C.bg + ';color:' + C.ink + ';opacity:1;transition:opacity .28s ease;' +
      "font-family:" + (lang === 'ar' ? "'Cairo','Figtree'" : "'Figtree','Cairo'") + ",system-ui,-apple-system,'Segoe UI',sans-serif";
    var mark = dash
      ? '<span style="width:44px;height:44px;border-radius:12px;background:' + C.mark + ';display:flex;align-items:center;justify-content:center;font-size:21px;font-weight:900;color:' + C.markInk + ';box-shadow:0 8px 22px ' + C.glow + '">T</span>' +
        '<span style="display:grid;gap:2px;text-align:start"><b style="font-size:20px;font-weight:800;letter-spacing:-.02em;line-height:1.1">TourPass</b><span style="font-size:10.5px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:' + C.muted + '">' + (L.sub[kind] || '') + '</span></span>'
      : '<span style="position:relative;display:block;width:44px;height:44px;border:4px solid ' + C.brand + ';border-radius:50%;box-sizing:border-box"><span class="tp-ld-arc" style="position:absolute;inset:6px;border:4px solid #C7E86B;border-right-color:transparent;border-radius:50%;transform:rotate(-30deg);box-sizing:border-box"></span></span>' +
        '<b style="font-size:22px;font-weight:800;letter-spacing:-.03em">TourPass</b>';
    var bar = dash ? '<span style="display:block;width:160px;height:4px;border-radius:4px;background:' + C.track + ';overflow:hidden"><span class="tp-ld-run" style="display:block;width:42%;height:100%;border-radius:4px;background:' + C.brand + '"></span></span>' : '';
    el.innerHTML = '<div class="tp-ld-box" style="display:grid;justify-items:center;gap:18px">' +
      '<span style="display:flex;align-items:center;gap:12px">' + mark + '</span>' + bar +
      '<span style="font-size:13.5px;font-weight:600;color:' + C.muted + '">' + (L[kind] || L.site) + '</span></div>';
    if (!loaderEl) { document.body.appendChild(el); loaderEl = el; }
    document.documentElement.style.background = C.bg;
    document.documentElement.style.overflow = 'hidden';
    clearTimeout(loaderTimer);
    // never trap anyone behind it: a part that is very slow (or broken) shows itself
    loaderTimer = setTimeout(hideLoader, 15000);
  }
  function hideLoader() {
    clearTimeout(loaderTimer);
    var el = loaderEl;
    if (!el) return;
    loaderEl = null;
    document.documentElement.style.overflow = '';
    el.style.opacity = '0';
    el.style.pointerEvents = 'none';
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); document.documentElement.style.background = ''; }, 320);
  }
  // A part calls this once it has drawn its real content.
  window.__tpReady = hideLoader;

  window.TPLoader = { show: showLoader, hide: hideLoader, partOf: partOf };
  showLoader(partOf(window.location.hash), window.location.hash);
})();
