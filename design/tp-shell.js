/* tp-shell.js — runs the right part of TourPass inside this one page.
 *
 * The Website, Booking page, client App and Admin are separate designs, each in
 * its own file. Shared data is only reachable from this page, so instead of
 * navigating to those files the shell loads one of them in place:
 *   #/admin…                    Admin
 *   #/agent…                    agent portal (in the Admin part)
 *   #/a/CODE[/page][?utm_…]     an agent's referral link → counted and remembered, then that page
 *   #/app…                      client App
 *   #/stop/TOKEN?c=…&l=…        stop WhatsApp messages (the link in every WhatsApp message)
 *   #/search, #/results, #/flow Booking page
 *   anything else               Website (#/home, #/programs, #/contact, …)
 * Moving to another part reloads the page into that part, so each design keeps
 * its own styles exactly as built.
 */
(function () {
  'use strict';

  var PARTS = {
    site: { file: 'tourpass.html', title: 'TourPass' },
    booking: { file: 'tourpass-booking.html', title: 'TourPass Booking' },
    app: { file: 'tourpass-app.html', title: 'TourPass App' },
    admin: { file: 'tourpass-admin.html', title: 'TourPass Admin' },
    stop: { file: '', title: 'TourPass · WhatsApp' }
  };
  var SITE_PAGES = ['home', 'programs', 'program', 'destinations', 'book', 'trip', 'account', 'about', 'guides', 'careers', 'blog', 'post', 'faq', 'contact', 'styleguide', '404'];

  function partOf(hash, current) {
    var seg = String(hash || '').replace(/^#\/?/, '').split(/[/?]/)[0];
    if (seg === 'admin') return 'admin';
    if (seg === 'agent') return 'admin';
    if (seg === 'app') return 'app';
    if (seg === 'stop') return 'stop';
    if (seg === 'search' || seg === 'results' || seg === 'flow') return 'booking';
    if (SITE_PAGES.indexOf(seg) > -1) return 'site';
    // An empty or unknown hash keeps the App and Admin where they are.
    return current === 'app' || current === 'admin' ? current : 'site';
  }

  // An agent's referral link, #/a/CODE[/page][?utm_source=…&utm_campaign=…]: count the
  // click, remember the agent for the attribution window, then open the page it points at.
  function takeRef() {
    var m = /^#\/a\/([A-Za-z0-9_-]{2,24})(\/[^?]*)?(?:\?(.*))?$/.exec(window.location.hash || '');
    if (!m) return false;
    var rest = (m[2] || '').replace(/^\/+|\/+$/g, ''), q = {};
    String(m[3] || '').split('&').forEach(function (kv) {
      if (!kv) return;
      var i = kv.indexOf('=');
      try { q[decodeURIComponent(i < 0 ? kv : kv.slice(0, i))] = i < 0 ? '' : decodeURIComponent(kv.slice(i + 1).replace(/\+/g, ' ')); } catch (e) {}
    });
    var segs = rest.split('/');
    var info = { src: q.utm_source || q.src || q.s || '', med: q.utm_medium || '', camp: q.utm_campaign || q.c || '', page: segs[1] || segs[0] || 'home' };
    if (window.TPData && window.TPData.agents) window.TPData.agents.visit(m[1], info);
    var to = '#/' + (rest || 'home');
    try { history.replaceState(null, '', to); } catch (e) { window.location.hash = to; }
    return true;
  }
  takeRef();
  // A campaign link (#/program/cruise?utm_source=facebook&utm_campaign=winter-nile): the
  // tags are remembered for attribution, then the page opens at its plain address.
  function takeUtm() {
    var h = window.location.hash || '', i = h.indexOf('?');
    if (i < 0 || /^#\/a\//.test(h)) return false;
    var q = {};
    h.slice(i + 1).split('&').forEach(function (kv) {
      if (!kv) return;
      var j = kv.indexOf('=');
      try { q[decodeURIComponent(j < 0 ? kv : kv.slice(0, j))] = j < 0 ? '' : decodeURIComponent(kv.slice(j + 1).replace(/\+/g, ' ')); } catch (e) {}
    });
    if (!q.utm_source && !q.utm_campaign && !q.utm_medium) return false;
    if (window.TPData && window.TPData.track) window.TPData.track.touch(q);
    var to = h.slice(0, i) || '#/home';
    try { history.replaceState(null, '', to); } catch (e) { window.location.hash = to; }
    return true;
  }
  takeUtm();
  var part = partOf(window.location.hash, null);
  window.__TP_PART = part;
  // Visitor analytics (Admin → Visitors): every page of the Website, Booking page and App.
  function trackHere() {
    if (part === 'admin' || part === 'stop' || !window.TPData || !window.TPData.track) return;
    window.TPData.track.page(part, part === 'app' ? 'app' : (window.location.hash || '#/home'));
  }

  // The loading screen lives in tp-boot.js, which runs before anything else on the page.
  function showLoader(p, hash) { if (window.TPLoader) window.TPLoader.show(p, hash); }
  function hideLoader() { if (window.TPLoader) window.TPLoader.hide(); }
  window.addEventListener('hashchange', function (e) {
    var took = takeRef();
    if (takeUtm()) took = true;
    var next = partOf(window.location.hash, part);
    if (next !== part) {
      // leaving for another part: cover the page now, so this part never draws the
      // new address (a 404 for a moment) while the browser reloads
      if (e && e.stopImmediatePropagation) e.stopImmediatePropagation();
      showLoader(next, window.location.hash);
      window.location.reload();
      return;
    }
    if (took) window.dispatchEvent(new HashChangeEvent('hashchange'));
    else trackHere();
    cobrand();
  });

  // Co-branded welcome: a visitor who came through an agent's link sees who
  // recommended TourPass, on the Website, the Booking page and the App.
  var CB_TEXT = {
    en: ['Welcome! You\u2019re browsing our offers recommended by', 'Code {code} · {pct}% off at checkout', 'You\u2019re signed in as this agent here, so bookings from this device earn no commission.', 'Close'],
    ar: ['أهلاً بك! أنت تتصفح عروضنا بترشيح من', 'الكود {code} · خصم {pct}٪ عند الدفع', 'أنت مسجّل كهذا المسوق على هذا الجهاز، لذلك لا تحتسب الحجوزات منه عمولة.', 'إغلاق'],
    es: ['¡Bienvenido! Estás viendo nuestras ofertas recomendadas por', 'Código {code} · {pct}% de descuento al pagar', 'Has iniciado sesión como este agente aquí: las reservas desde este dispositivo no generan comisión.', 'Cerrar'],
    de: ['Willkommen! Sie sehen unsere Angebote auf Empfehlung von', 'Code {code} · {pct}% Rabatt an der Kasse', 'Sie sind hier als dieser Agent angemeldet: Buchungen von diesem Gerät bringen keine Provision.', 'Schließen'],
    fr: ['Bienvenue ! Vous découvrez nos offres recommandées par', 'Code {code} · {pct} % de remise au paiement', 'Vous êtes connecté comme cet agent ici : les réservations depuis cet appareil ne rapportent pas de commission.', 'Fermer']
  };
  function cbLang() {
    var l = 'en';
    try { l = window.localStorage.getItem(part === 'app' ? 'tp-app-lang' : 'tp-lang') || 'en'; } catch (e) {}
    return CB_TEXT[l] ? l : 'en';
  }
  var cbSig = '';
  function cobrand() {
    if (part === 'admin' || part === 'stop' || !document.body) return;
    var K = window.TPData && window.TPData.agents;
    var r = K ? K.ref() : null, off = '';
    try { off = window.sessionStorage.getItem('tp-cobrand-off') || ''; } catch (e) {}
    var bar = document.getElementById('tp-cobrand');
    if (!r || off === r.code) { if (bar) bar.remove(); cbSig = ''; return; }
    var lang = cbLang(), L = CB_TEXT[lang], mine = K.isAgentDevice(r.agent);
    var sig = [r.code, r.person, r.company, r.photo, r.pct, lang, mine].join('|');
    if (bar && sig === cbSig) return;
    cbSig = sig;
    if (!bar) { bar = document.createElement('div'); bar.id = 'tp-cobrand'; document.body.insertBefore(bar, document.body.firstChild); }
    bar.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', L[0] + ' ' + r.person);
    bar.style.cssText = 'position:relative;z-index:60;display:flex;align-items:center;gap:12px;padding:9px max(16px,env(safe-area-inset-left,0px));background:#1C2436;color:#fff;font-size:14px;line-height:1.4;' + (lang === 'ar' ? "font-family:'Cairo','Figtree',system-ui,sans-serif" : "font-family:inherit");
    bar.textContent = '';
    var av = document.createElement('span');
    av.style.cssText = 'flex-shrink:0;width:34px;height:34px;border-radius:50%;background:#EBFA9E center/cover no-repeat;color:#1C2436;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:14px;box-shadow:0 0 0 2px rgba(255,255,255,.25)';
    if (r.photo) { av.style.backgroundImage = 'url("' + String(r.photo).replace(/"/g, '%22') + '")'; av.setAttribute('aria-hidden', 'true'); }
    else av.textContent = String(r.person || r.name || '?').trim().charAt(0).toUpperCase();
    var tx = document.createElement('span');
    tx.style.cssText = 'flex:1;min-width:0;display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 10px';
    var t1 = document.createElement('span');
    t1.appendChild(document.createTextNode(L[0] + ' '));
    var nm = document.createElement('b');
    nm.textContent = r.person + (r.company ? ' · ' + r.company : '');
    nm.style.cssText = 'font-weight:800;color:#EBFA9E';
    t1.appendChild(nm);
    tx.appendChild(t1);
    if (r.pct > 0) {
      var t2 = document.createElement('span');
      t2.style.cssText = 'font-size:12.5px;font-weight:700;color:rgba(255,255,255,.78)';
      t2.textContent = L[1].replace('{code}', r.code).replace('{pct}', r.pct);
      tx.appendChild(t2);
    }
    if (mine) {
      var t3 = document.createElement('span');
      t3.style.cssText = 'flex-basis:100%;font-size:12.5px;font-weight:700;color:#ffc35c';
      t3.textContent = L[2];
      tx.appendChild(t3);
    }
    var x = document.createElement('button');
    x.type = 'button';
    x.setAttribute('aria-label', L[3]);
    x.style.cssText = 'flex-shrink:0;width:32px;height:32px;border:0;border-radius:8px;background:rgba(255,255,255,.1);color:#fff;font-size:18px;line-height:1;cursor:pointer';
    x.textContent = '\u00d7';
    x.onclick = function () { try { window.sessionStorage.setItem('tp-cobrand-off', r.code); } catch (e) {} cobrand(); };
    bar.appendChild(av); bar.appendChild(tx); bar.appendChild(x);
  }

  // The publish wrapper's reset (14px type, 1.4 line height, image max-width) is
  // undone so every part renders exactly as its own design.
  var reset = document.createElement('style');
  reset.textContent = 'body{font-size:medium;line-height:normal}img{max-width:none}';
  document.head.appendChild(reset);
  document.title = PARTS[part].title;

  function addScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = function () { resolve(); };
      s.onerror = function () { reject(new Error('failed to load ' + src)); };
      document.head.appendChild(s);
    });
  }

  function mount(text) {
    var open = /<x-dc(?:\s[^>]*)?>/.exec(text);
    var close = text.lastIndexOf('</x-dc>');
    if (!open || close < open.index) throw new Error('no design in ' + PARTS[part].file);
    var doc = new DOMParser().parseFromString(text, 'text/html');
    var logicEl = doc.querySelector('script[data-dc-script]');
    var logicFile = (/<script src="\.\/(logic-[^"]+\.js)"><\/script>/.exec(text) || [])[1];
    // The design itself, exactly as the browser would parse it in its own file.
    document.body.insertAdjacentHTML('beforeend', text.slice(open.index, close + 7));
    if (logicEl) {
      var sc = document.createElement('script');
      sc.type = 'text/x-dc';
      sc.setAttribute('data-dc-script', '');
      var props = logicEl.getAttribute('data-props');
      if (props !== null) sc.setAttribute('data-props', props);
      sc.textContent = logicEl.textContent;
      document.body.appendChild(sc);
    }
    // The runtime re-reads its root design from this file rather than this page.
    window.__DC_ROOT_URL = PARTS[part].file;
    return (logicFile ? addScript('./' + logicFile) : Promise.resolve()).then(function () { return addScript('./support.js'); });
  }

  function showError(e) {
    console.error('[TourPass]', e);
    hideLoader();
    var p = document.createElement('p');
    p.style.cssText = 'font:16px/1.5 system-ui,sans-serif;padding:24px max(16px,env(safe-area-inset-left,0px));color:#1C2436';
    p.textContent = 'This page could not load. Reload to try again.';
    document.body.appendChild(p);
  }

  // ---------- #/stop/TOKEN: stop (or turn back on) WhatsApp messages, without signing in ----------
  // Every WhatsApp message sent by hand carries this link; a tap on the template's stop button
  // does the same through the webhook. The token names one traveller and nothing else.
  var STOP_TEXT = {
    en: { title: 'WhatsApp messages from TourPass', hi: 'Hi {n},', ask: 'Stop WhatsApp messages from TourPass? You will get no more offers or campaign messages there.', yes: 'Stop the messages', keep: 'Keep getting them',
      done: 'Done. You will get no more WhatsApp messages from TourPass.', doneSub: 'Changed your mind? You can turn them back on at any time.', back: 'Turn them back on',
      on: 'WhatsApp messages are on again. Thank you for staying with us.', again: 'Stop them again', bad: 'This link is no longer valid.', badSub: 'To stop WhatsApp messages, reply STOP to any of our messages, or write to us.',
      site: 'Go to TourPass', busy: 'One moment…', fail: 'That did not work. Please try again.', lang: 'العربية' },
    ar: { title: 'رسائل واتساب من TourPass', hi: 'مرحبًا {n}،', ask: 'هل تريد إيقاف رسائل واتساب من TourPass؟ لن تصلك بعدها أي عروض أو رسائل حملات هناك.', yes: 'إيقاف الرسائل', keep: 'أريد استمرارها',
      done: 'تم. لن تصلك أي رسائل واتساب أخرى من TourPass.', doneSub: 'غيّرت رأيك؟ يمكنك إعادة تفعيلها في أي وقت.', back: 'إعادة تفعيل الرسائل',
      on: 'تمت إعادة تفعيل رسائل واتساب. شكرًا لبقائك معنا.', again: 'إيقافها مرة أخرى', bad: 'هذا الرابط لم يعد صالحًا.', badSub: 'لإيقاف رسائل واتساب، أرسل «إيقاف» ردًا على أي رسالة منا، أو راسلنا.',
      site: 'الذهاب إلى TourPass', busy: 'لحظة…', fail: 'لم يتم ذلك. حاول مرة أخرى.', lang: 'English' }
  };
  function stopPage() {
    var h = window.location.hash || '', m = /^#\/stop\/([A-Za-z0-9]{4,64})/.exec(h), q = {};
    var qi = h.indexOf('?');
    if (qi > -1) h.slice(qi + 1).split('&').forEach(function (kv) { var j = kv.indexOf('='); try { if (kv) q[decodeURIComponent(j < 0 ? kv : kv.slice(0, j))] = j < 0 ? '' : decodeURIComponent(kv.slice(j + 1)); } catch (e) {} });
    var tok = m ? m[1] : '', camp = String(q.c || '').replace(/[^a-z0-9-]/gi, '').slice(0, 60);
    var lang = q.l === 'ar' ? 'ar' : 'en', view = 'busy', first = '', err = '';
    var W = window.TPData && window.TPData.wa;
    if (!document.getElementById('tp-stop-font')) {
      var f = document.createElement('link');
      f.id = 'tp-stop-font'; f.rel = 'stylesheet';
      f.href = 'https://fonts.googleapis.com/css2?family=Figtree:wght@400;600;700;800&family=Cairo:wght@400;600;700;800&display=swap';
      document.head.appendChild(f);
    }
    var root = document.createElement('main');
    root.id = 'tp-stop';
    document.body.appendChild(root);
    document.body.style.background = '#F4F6F3';
    function el(tag, css, text) { var e = document.createElement(tag); if (css) e.style.cssText = css; if (text !== undefined) e.textContent = text; return e; }
    function btn(label, primary, fn, tp) {
      var b = el('button', 'padding:12px 18px;border-radius:10px;font:inherit;font-size:15px;font-weight:800;cursor:pointer;' + (primary ? 'border:0;background:#2A514C;color:#fff' : 'border:1px solid #D5DAD6;background:#fff;color:#1C2436'), label);
      b.type = 'button'; b.setAttribute('data-tp', tp); b.onclick = fn; return b;
    }
    function act(fn, next) {
      if (!W) return;
      view = 'busy'; err = ''; draw();
      fn(tok, camp).then(function (r) { if (!r) { view = 'bad'; } else { view = next; first = r.first || first; } draw(); }, function () { view = 'ask'; err = 'fail'; draw(); });
    }
    function draw() {
      var L = STOP_TEXT[lang];
      document.title = L.title;
      root.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
      root.setAttribute('lang', lang);
      root.style.cssText = 'min-height:100vh;box-sizing:border-box;display:flex;align-items:center;justify-content:center;padding:32px max(16px,env(safe-area-inset-left,0px));color:#1C2436;font-family:' + (lang === 'ar' ? "'Cairo','Figtree'" : "'Figtree','Cairo'") + ',system-ui,sans-serif';
      root.textContent = '';
      var card = el('section', 'width:100%;max-width:460px;box-sizing:border-box;background:#fff;border:1px solid #E3E7E4;border-radius:18px;box-shadow:0 18px 50px rgba(28,36,54,.1);padding:28px clamp(20px,5vw,32px);display:grid;gap:16px');
      card.setAttribute('data-tp', 'stop-card'); card.setAttribute('data-view', view);
      var top = el('div', 'display:flex;align-items:center;gap:12px');
      var badge = el('span', 'flex-shrink:0;width:42px;height:42px;border-radius:12px;background:#1FA855;display:flex;align-items:center;justify-content:center');
      badge.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 20.5l1.6-5.4A8.4 8.4 0 1 1 21 11.5z"></path></svg>';
      top.appendChild(badge);
      top.appendChild(el('b', 'flex:1;min-width:0;font-size:17px;font-weight:800;letter-spacing:-.01em', L.title));
      var sw = el('button', 'flex-shrink:0;padding:6px 10px;border:1px solid #D5DAD6;border-radius:8px;background:#fff;font:inherit;font-size:13px;font-weight:700;color:#1C2436;cursor:pointer', L.lang);
      sw.type = 'button'; sw.setAttribute('data-tp', 'stop-lang'); sw.onclick = function () { lang = lang === 'ar' ? 'en' : 'ar'; draw(); };
      top.appendChild(sw);
      card.appendChild(top);
      var hi = first ? L.hi.replace('{n}', first) : '';
      var msg = function (t, sub) {
        var p = el('p', 'margin:0;font-size:16px;line-height:1.6;font-weight:600'); p.setAttribute('data-tp', 'stop-msg');
        if (hi) { p.appendChild(el('span', 'display:block;font-weight:800', hi)); }
        p.appendChild(document.createTextNode(t)); card.appendChild(p);
        if (sub) card.appendChild(el('p', 'margin:0;font-size:14px;line-height:1.55;color:#5D6473', sub));
      };
      var row = el('div', 'display:flex;flex-wrap:wrap;gap:10px;align-items:center');
      var home = el('a', 'font-size:14px;font-weight:700;color:#2A514C', L.site); home.href = '#/home'; home.setAttribute('data-tp', 'stop-home');
      if (view === 'busy') card.appendChild(el('p', 'margin:0;font-size:15px;color:#5D6473', L.busy));
      else if (view === 'bad') { msg(L.bad, L.badSub); row.appendChild(home); }
      else if (view === 'ask') {
        msg(L.ask);
        row.appendChild(btn(L.yes, true, function () { act(W.stop, 'done'); }, 'stop-yes'));
        var keep = el('a', 'padding:12px 6px;font-size:14px;font-weight:700;color:#5D6473', L.keep); keep.href = '#/home'; keep.setAttribute('data-tp', 'stop-keep'); row.appendChild(keep);
      } else if (view === 'done') {
        msg(L.done, L.doneSub);
        row.appendChild(btn(L.back, false, function () { act(W.back, 'on'); }, 'stop-back')); row.appendChild(home);
      } else if (view === 'on') {
        msg(L.on);
        row.appendChild(btn(L.again, false, function () { act(W.stop, 'done'); }, 'stop-again')); row.appendChild(home);
      }
      if (err) { var e = el('p', 'margin:0;font-size:14px;font-weight:700;color:#B42318', L.fail); e.setAttribute('role', 'alert'); card.appendChild(e); }
      if (row.childNodes.length) card.appendChild(row);
      root.appendChild(card);
    }
    draw();
    hideLoader();
    if (!W || !tok) { view = 'bad'; draw(); return; }
    W.who(tok).then(function (r) {
      if (!r) { view = 'bad'; draw(); return; }
      first = r.first || '';
      view = r.on ? 'ask' : 'done';
      draw();
    }, function () { view = 'bad'; draw(); });
  }

  var data = window.TPData ? window.TPData.ready().catch(function () {}) : Promise.resolve();
  if (part === 'stop') { data.then(stopPage); return; }
  var source = fetch(PARTS[part].file).then(function (r) {
    if (!r.ok) throw new Error(PARTS[part].file + ' returned ' + r.status);
    return r.text();
  });
  Promise.all([source, data]).then(function (r) { return mount(r[0]); }).then(function () {
    trackHere();
    cobrand();
    if (window.TPData) window.TPData.onChange(function () { cobrand(); });
    setInterval(cobrand, 1200);   // follows the part's language switch
  }).catch(showError);
})();
