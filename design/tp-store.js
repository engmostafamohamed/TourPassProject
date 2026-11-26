/* tp-store.js — the one TourPass database, shared by the Website, Booking page,
 * client App and Admin.
 *
 * Where the data lives, newest copy wins:
 *   1. built-in demo data (the seed, built from the data files)
 *   2. the published snapshot inside the page itself (Admin → Publish): every
 *      visitor sees it, signed in to Claude or not
 *   3. the live online copy (the artifact's database): signed-in viewers read it
 *      as it changes; only the owner writes it
 *   4. this browser's working copy: what a viewer who cannot write online changed
 *      here, and a cache of the newest copy so pages open instantly
 *
 * Exposes window.TPData (classic script, loaded before any page runs):
 *   db()            current database (read-only object) or null before ready()
 *   ready()         Promise of the database once the online copy has answered
 *   update(fn)      Promise; fn(db) edits a fresh copy, which is then saved
 *   save(db)        write a whole database (the Admin does this)
 *   onChange(fn)    fn(external) after any save; external = it came from elsewhere
 *   status()        { mode: 'shared'|'local', saving, error, unpublished, canPublish, publishedAt, savedAt }
 *   onStatus(fn)    called when status() changes
 *   publish()       Promise; republishes the page with the current data for everyone
 *   now()           the demo clock (starts 9 Oct 2026 09:00 and runs from first visit)
 *   session / signIn / signOut / customer   who is signed in on Website and App
 *   accounts, register, setPassword, contact, book, findBooking  Website + Booking
 *   pick.get/set/clear/claim/ready/seen  a trip picked before signing in: held
 *                   as a booking once the visitor signs in, then shown in the App
 *   client(defaults) builds the App's lists from the database; client.* writes
 *   reset()         back to the original demo data
 */
(function () {
  'use strict';

  var LKEY = 'tp-demo-db-v2';          // this browser's working copy: { at, db }
  var SKEY = 'tp-demo-session-v1';     // who is signed in on the Website and App
  var COLL = 'tp';                     // online: one document per top-level key, { v, at }
  var KEY = LKEY;
  var DAY = 86400000;
  var mem = {};

  function rget(k) {
    try { var v = window.localStorage.getItem(k); if (v !== null) return v; } catch (e) {}
    return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null;
  }
  function rset(k, v) {
    mem[k] = v;
    try { window.localStorage.setItem(k, v); return true; } catch (e) { return false; }
  }
  function rdel(k) {
    delete mem[k];
    try { window.localStorage.removeItem(k); } catch (e) {}
  }
  function clone(x) { return JSON.parse(JSON.stringify(x)); }

  // ---------- the copies ----------
  function readPublished() {
    try {
      var el = document.getElementById('tp-published');
      var j = el ? JSON.parse(el.textContent || 'null') : null;
      return j && j.db && typeof j.db === 'object' ? { at: j.at || j.db._at || 1, db: j.db } : null;
    } catch (e) { return null; }
  }
  function readLocal() {
    try {
      var j = JSON.parse(rget(LKEY) || 'null');
      return j && j.db && typeof j.db === 'object' ? { at: j.at || j.db._at || 1, db: j.db } : null;
    } catch (e) { return null; }
  }
  var lastError = '';
  function writeLocal(db) {
    var ok = false;
    try { ok = rset(LKEY, JSON.stringify({ at: db._at || 1, db: db })); } catch (e) { ok = false; }
    lastError = ok ? '' : 'quota';
    return ok;
  }

  var PUB = readPublished();
  var cur = null;                       // the database every page reads
  // The newest copy this page already has (run once everything below is defined).
  function pick() {
    var loc = readLocal();
    var best = null;
    [PUB, loc].forEach(function (c) { if (c && (!best || c.at > best.at)) best = c; });
    if (best) { upgrade(best.db); cur = best.db; cur._at = best.at; }
  }

  function load() { return cur; }
  function fresh() { return cur ? clone(cur) : null; }

  var listeners = [];
  function emit(external) {
    listeners.slice().forEach(function (fn) { try { fn(!!external); } catch (e) { console.error('[TPData] listener', e); } });
  }
  var statusFns = [];
  function emitStatus() {
    var st = status();
    statusFns.slice().forEach(function (fn) { try { fn(st); } catch (e) { console.error('[TPData] status listener', e); } });
  }

  // Another tab of this browser saved: take its copy if it is newer.
  window.addEventListener('storage', function (e) {
    if (e.key === SKEY) { emit(true); return; }
    if (e.key !== LKEY && e.key !== null) return;
    var loc = readLocal();
    if (loc && (!cur || loc.at > (cur._at || 0))) { upgrade(loc.db); cur = loc.db; cur._at = loc.at; emit(true); emitStatus(); }
  });

  // ---------- online copy (the artifact's database) ----------
  var share = {
    api: null, user: null, writable: null, editor: null, at: 0, sent: {}, started: false, answered: false,
    busy: false, again: false, pending: false, timer: 0, error: '', unsub: null
  };
  function canShare() { return !!share.api && share.writable !== false; }
  function startShared() {
    if (share.started) return share.first;
    share.started = true;
    var C = window.claude;
    if (!C || typeof C.use !== 'function') { share.answered = true; share.first = Promise.resolve(); return share.first; }
    share.first = Promise.all([C.use('db'), C.use('user')]).then(function (r) {
      share.api = r[0] || null;
      share.user = r[1] || null;
      if (share.user) {
        share.user.can('data.write').then(function (w) { share.writable = w; emitStatus(); }, function () {});
        share.user.canEdit().then(function (e) { share.editor = !!e; emitStatus(); }, function () { share.editor = false; });
      } else share.editor = false;
      if (!share.api) { share.answered = true; emitStatus(); return; }
      return new Promise(function (resolve) {
        var done = false;
        var finish = function () { if (!done) { done = true; share.answered = true; emitStatus(); resolve(); } };
        try {
          share.unsub = share.api.collection(COLL).onSnapshot(function (snap) { onShared(snap); finish(); },
            function (err) { share.api = null; share.error = (err && err.code) || 'unavailable'; finish(); });
        } catch (e) { share.api = null; finish(); }
      });
    }).catch(function () { share.api = null; share.answered = true; emitStatus(); });
    return share.first;
  }

  function onShared(snap) {
    if (snap.metadata && snap.metadata.hasPendingWrites) return;   // our own write, still in flight
    var db = {}, at = 0, n = 0;
    snap.docs.forEach(function (d) {
      if (!d.exists) return;
      var b = d.data();
      if (!b || typeof b !== 'object' || !('v' in b)) return;
      db[d.id] = b.v;
      share.sent[d.id] = JSON.stringify(b.v);
      at = Math.max(at, b.at || 0);
      n++;
    });
    share.at = Math.max(share.at, at);
    if (!n) { if (cur && canShare()) queueShared(0); return; }   // nothing online yet: the owner fills it
    var mine = cur ? (cur._at || 0) : 0;
    if (at > mine) {
      // A newer copy online (the owner saved it, here or on another device).
      var before = cur ? JSON.stringify(strip(cur)) : '';
      db._at = at;
      db._rev = (cur && cur._rev) || 0;
      var upg = upgrade(db);
      cur = db;
      writeLocal(cur);
      if (before !== JSON.stringify(strip(cur))) emit(true);
      emitStatus();
      var agentsOnline = snap.docs.some(function (x) { return x.id === 'agents' && x.exists; });
      if ((!agentsOnline || upg) && canShare()) queueShared(0);
    } else if (mine > at && canShare()) {
      queueShared(0);   // ours is newer (published or changed while offline): bring the online copy up to date
    }
  }
  function strip(db) { var o = {}; Object.keys(db).forEach(function (k) { if (k.charAt(0) !== '_') o[k] = db[k]; }); return o; }

  function queueShared(delay) {
    if (!canShare()) return;
    clearTimeout(share.timer);
    share.pending = true;
    share.timer = setTimeout(flushShared, delay === undefined ? 700 : delay);
  }
  function flushShared() {
    share.pending = false;
    if (!canShare() || !cur) return;
    if (share.busy) { share.again = true; return; }
    var db = cur, at = db._at || Date.now();
    var keys = Object.keys(db).filter(function (k) { return k.charAt(0) !== '_'; });
    var js = {};
    var changed = keys.filter(function (k) { js[k] = JSON.stringify(db[k] === undefined ? null : db[k]); return js[k] !== share.sent[k]; });
    if (!changed.length) { emitStatus(); return; }
    share.busy = true; share.error = '';
    emitStatus();
    var i = 0;
    (function next() {
      if (i >= changed.length) {
        share.busy = false;
        share.at = Math.max(share.at, at);
        emitStatus();
        if (share.again) { share.again = false; flushShared(); }
        return;
      }
      var k = changed[i];
      if (js[k].length > 240000) { console.warn('[TPData] "' + k + '" is too large to save online'); i++; next(); return; }
      share.api.doc(COLL + '/' + k).set({ v: JSON.parse(js[k]), at: at }).then(function () {
        share.sent[k] = js[k];
        i++;
        next();
      }, function (e) {
        share.busy = false;
        var code = (e && e.code) || 'unavailable';
        if (code === 'invalid_argument' || code === 'not_granted' || code === 'revoked') { share.writable = false; share.error = ''; }
        else if (code === 'resource_exhausted' || code === 'unavailable') { share.error = code; setTimeout(flushShared, 2500 + Math.random() * 1500); }
        else share.error = code;
        emitStatus();
      });
    })();
  }

  function save(db) {
    if (!db) return false;
    try { reconcileAff(db); } catch (e) { console.warn('[TPData] commission check', e); }
    db._rev = (db._rev || 0) + 1;
    db._at = Math.max(Date.now(), (cur && cur._at || 0) + 1);
    cur = db;
    var ok = writeLocal(db);
    emit(false);
    queueShared();
    emitStatus();
    return ok;
  }

  function status() {
    var shared = canShare();
    return {
      mode: shared ? 'shared' : 'local',
      answered: !!share.answered,
      saving: !!(shared && (share.busy || share.pending)),
      error: share.error,
      signedIn: !!share.api,
      canPublish: share.editor === true,
      unpublished: !!(cur && (cur._at || 0) > (PUB ? PUB.at : 1)),
      publishedAt: PUB ? PUB.at : 0,
      savedAt: cur ? (cur._at || 0) : 0
    };
  }

  // ---------- publish for everyone ----------
  // The page republishes itself with the data inside it, in exactly the shape the
  // Artifact tool publishes (see the build), so visitors who are not signed in see it.
  var SKELETON = '<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><style>:root{color-scheme:light;box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}html{scroll-padding-top:env(safe-area-inset-top,0px)}body{margin:0;padding:0;font:14px -apple-system,BlinkMacSystemFont,sans-serif;background:#fff;color:#000}img{max-width:100%}[hidden]:not([hidden=until-found i]){display:none!important}</style></head><body>';
  function pageContent(snapshotJson) {
    return '<title>TourPass</title>\n<script type="application/json" id="tp-published">' + snapshotJson + '</script>\n<script src="./tp-boot.js"></script>\n<script src="./tp-store.js"></script>\n<script src="./tp-shell.js"></script>';
  }
  function snapshotJson(db) {
    var LS = String.fromCharCode(0x2028), PS = String.fromCharCode(0x2029);
    return JSON.stringify({ at: db._at || 1, db: db }).replace(/</g, '\\u003c').split(LS).join('\\u2028').split(PS).join('\\u2029');
  }
  function publish() {
    var C = window.claude;
    if (!cur) return Promise.reject({ code: 'not_ready', message: 'Nothing to publish yet' });
    if (!C || typeof C.use !== 'function') return Promise.reject({ code: 'not_granted', message: 'Publishing works inside Claude' });
    return C.use('artifact').then(function (art) {
      if (!art) throw { code: 'not_granted', message: 'This view cannot publish' };
      var db = clone(cur);
      delete db.visits;
      delete db.aiChats;
      // the team signs in from the shared data, never from the page anyone can open
      (db.staff || []).forEach(function (m) { delete m.pw; delete m.lock; });
      // files sent in conversations stay in the shared data, not in the page itself
      Object.keys(db).forEach(function (k) { if (k.indexOf('att_') === 0) delete db[k]; });
      var html = SKELETON + '\n' + pageContent(snapshotJson(db)) + '\n</body></html>';
      try { window.sessionStorage.setItem('tp-just-published', String(db._at || 1)); } catch (e) {}
      return art.publish(html);
    });
  }

  // ---------- helpers ----------
  var MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var MON_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var MONTHS_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  function arNum(v) { return String(v).replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.charAt(+d); }); }
  function isoDay(ms) { var d = new Date(ms); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function parseIso(iso) { var t = new Date(String(iso || '') + 'T12:00:00').getTime(); return isNaN(t) ? 0 : t; }
  function fmtDate(iso, lang, style) {
    var t = parseIso(iso);
    if (!t) return String(iso || '');
    var d = new Date(t);
    if (lang === 'ar') return arNum(d.getDate()) + ' ' + MONTHS_AR[d.getMonth()] + ' ' + arNum(d.getFullYear());
    return d.getDate() + ' ' + (style === 'long' ? MONTHS_EN : MON_EN)[d.getMonth()] + ' ' + d.getFullYear();
  }
  function stamp(ms) {
    var d = new Date(ms || now());
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }
  function ago(ms, lang) {
    var m = Math.max(0, Math.round((now() - ms) / 60000));
    var ar = lang === 'ar';
    if (m < 1) return ar ? 'الآن' : 'Just now';
    if (m < 60) return ar ? 'منذ ' + arNum(m) + ' دقيقة' : m + ' min ago';
    var h = Math.round(m / 60);
    if (h < 24) return ar ? 'منذ ' + arNum(h) + ' ساعة' : (h === 1 ? '1 hour ago' : h + ' hours ago');
    var dd = Math.round(h / 24);
    if (dd === 1) return ar ? 'أمس' : 'Yesterday';
    if (dd < 7) return ar ? 'منذ ' + arNum(dd) + ' أيام' : dd + ' days ago';
    return fmtDate(isoDay(ms), lang);
  }
  function digits(v) { return String(v || '').replace(/[^\d]/g, ''); }
  function egMobile(v) { return digits(v).replace(/^20/, '').replace(/^0+/, ''); }
  function uid(p) { return p + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36); }

  // ---------- passwords ----------
  // Agents' passwords (and the codes that reset them) are kept as a salted SHA-256 run a
  // thousand times, never as text: the data a published page carries can be read by anyone
  // with its link. A real deployment checks passwords on a server.
  var SHA_K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
    0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
    0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
    0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
  function sha256(text) {
    var msg = unescape(encodeURIComponent(String(text))), l = msg.length, wd = [], i, j;
    for (i = 0; i < l; i++) wd[i >> 2] |= (msg.charCodeAt(i) & 0xff) << (24 - (i % 4) * 8);
    wd[l >> 2] |= 0x80 << (24 - (l % 4) * 8);
    wd[(((l + 8) >> 6) << 4) + 15] = l * 8;
    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19], w = new Array(64);
    for (j = 0; j < wd.length; j += 16) {
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (i = 0; i < 64; i++) {
        if (i < 16) w[i] = wd[j + i] | 0;
        else {
          var x = w[i - 15], y = w[i - 2];
          w[i] = (w[i - 16] + (((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3)) + w[i - 7] + (((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10))) | 0;
        }
        var t1 = (h + (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) + ((e & f) ^ (~e & g)) + SHA_K[i] + w[i]) | 0;
        var t2 = ((((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    return H.map(function (v) { return ('00000000' + (v >>> 0).toString(16)).slice(-8); }).join('');
  }
  function randHex(n) {
    var out = '', b = null;
    try { b = new Uint8Array(n); window.crypto.getRandomValues(b); } catch (e) { b = null; }
    for (var i = 0; i < n; i++) out += ('0' + ((b ? b[i] : Math.floor(Math.random() * 256)) & 0xff).toString(16)).slice(-2);
    return out;
  }
  function pwHash(pass, salt) { var h = salt + ':' + String(pass); for (var i = 0; i < 1000; i++) h = sha256(h + ':' + salt); return h; }
  // o: { temp, days (how long a temporary one lasts), by (who issued it) }
  function pwMake(pass, o) {
    o = o || {};
    var salt = randHex(12), t = now();
    return { salt: salt, hash: pwHash(pass, salt), at: t, temp: !!o.temp, exp: o.temp ? t + (o.days || 7) * DAY : 0, by: o.by || '' };
  }
  function pwCheck(rec, pass) { return !!(rec && rec.salt && rec.hash && pwHash(pass, rec.salt) === rec.hash); }
  // a temporary password the team gives out: three groups of four, easy to read out loud
  function pwTemp() {
    var U = 'ABCDEFGHJKLMNPQRSTUVWXYZ', L = 'abcdefghijkmnpqrstuvwxyz', D = '23456789', all = U + L + D, hx = randHex(12), k = 0;
    var pick = function (set) { var v = parseInt(hx.substr((k++ % 12) * 2, 2), 16); return set.charAt(v % set.length); };
    var g = function () { return pick(U) + pick(L) + pick(D) + pick(all); };
    hx = randHex(12) + randHex(12);
    return g() + '-' + g() + '-' + g();
  }

  function now() {
    var db = load();
    if (db && db.clock && db.clock.base) return db.clock.base + (Date.now() - db.clock.real);
    return new Date('2026-10-09T09:00:00').getTime() + (Date.now() - BOOT);
  }
  var BOOT = Date.now();

  // ---------- seed ----------
  var building = null;
  function durDays(p) {
    var m = /(\d+)/.exec((p && p.en && p.en.dur) || '');
    if (!m) return 1;
    if (/hour|ساعة/i.test(p.en.dur)) return 1;
    return /night/i.test(p.en.dur) ? +m[1] + 1 : +m[1];
  }
  function seed() {
    return Promise.all([import('./admin-data.js'), import('./tour-data.js')]).then(function (mods) {
      var A = mods[0], TD = mods[1];
      var progs = TD.BASE_PROGRAMS || TD.PROGRAMS;
      var c = clone;
      var db = {
        v: 1,
        bookings: c(A.BOOKINGS), customers: c(A.CUSTOMERS), txs: c(A.TXS), reviews: c(A.REVIEWS), threads: c(A.THREADS),
        vouchers: c(A.VOUCHERS),
        deals: c(A.ADMIN_DEALS).map(function (d) { d.rolling = true; return d; }),
        staff: c(A.STAFF), perms: c(A.PERMS), broadcasts: c(A.BROADCASTS), tiers: c(A.TIERS), rewards: c(A.REWARDS),
        settings: c(A.SETTINGS), audit: c(A.AUDIT), guides: c(A.GUIDES),
        meta: {}, extra: [], read: [],
        notes: [], campaigns: [], subscribers: [],
        content: { en: {}, ar: {} }, placeEdits: {}, placesExtra: [], cityEdits: {}, photos: {},
        clock: { base: A.NOW, real: Date.now() }
      };
      db.settings.address = db.settings.address || '12 Abu El Feda St, Zamalek, Cairo';
      db.settings.whatsapp = db.settings.whatsapp || '+20 100 735 0100';
      // The Website's three demo sign-ins, now attached to Admin customers.
      var logins = { c13: ['1015205152', 'tourpass2026'], c01: ['1012345678', 'nile1234'], c14: ['1098765432', 'siwa1234'] };
      db.customers.forEach(function (cu) {
        if (logins[cu.id]) cu.login = { phone: logins[cu.id][0], pass: logins[cu.id][1] };
        cu.wa = true;
      });
      var mo = db.customers.filter(function (x) { return x.id === 'c13'; })[0];
      if (mo) {
        mo.profile = { nationality: 'Egyptian', passport: 'A21 448 902', dob: '1994-06-12', city: 'Cairo', emergency: '+20 100 224 8890' };
        // Earlier years of spending and the points history the App was designed with.
        mo.spendHistory = { 2023: 640, 2024: 1180, 2025: 860 };
        mo.pointsLog = [
          { at: parseIso('2026-08-12'), pts: 1240, en: 'Egypt in 11 days · booking', ar: 'مصر في ١١ يومًا · حجز' },
          { at: parseIso('2026-03-02'), pts: 180, en: 'Blue Hole day · booking', ar: 'البلو هول · حجز' },
          { at: parseIso('2026-02-18'), pts: 500, en: 'Referral · Sarah W.', ar: 'إحالة · سارة' },
          { at: parseIso('2026-01-04'), pts: -1000, en: 'Redeemed $50 voucher', ar: 'استبدال قسيمة ٥٠ دولارًا' }
        ];
      }
      // The App shows the Egypt in 11 days trip mid-route.
      db.bookings.forEach(function (b) { if (b.ref === 'TP-EG11-2647') b.current = 2; });
      // Trips the Website lists for its other two demo accounts.
      var add = function (o) {
        var p = progs.filter(function (x) { return x.id === o.program; })[0];
        if (!p) return;
        var days = durDays(p), start = parseIso(o.start);
        var cu = db.customers.filter(function (x) { return x.id === o.customer; })[0];
        var total = p.price * o.pax;
        var paid = o.status === 'completed' ? total : Math.round(total * 0.2);
        db.bookings.push({
          ref: o.ref, customer: o.customer, program: o.program, start: o.start, end: isoDay(start + (days - 1) * DAY),
          days: days, pax: o.pax, cur: 'usd', method: 'card', totalUsd: total, paidUsd: paid,
          status: o.status, pay: o.status === 'completed' ? 'paid' : 'deposit', step: o.status === 'completed' ? 5 : 1,
          guide: o.status === 'completed' ? 'g3' : '', created: A.NOW - o.agoDays * DAY, notes: '', dealOff: 0,
          travellers: [{ name: cu ? cu.name : '', passport: 'GB' + String(40000000 + o.pax * 7919) }].concat(o.pax > 1 ? [{ name: 'Guest ' + (cu ? cu.last : '') }] : [])
        });
        db.txs.unshift({ id: 'TX-' + (9000 + db.txs.length), kind: 'payment', booking: o.ref, customer: o.customer, method: 'card', cur: 'usd', usd: paid, status: 'succeeded', at: A.NOW - o.agoDays * DAY + 600000 });
      };
      add({ ref: 'TP-CRUI-3101', customer: 'c01', program: 'cruise', start: '2026-12-03', pax: 2, status: 'confirmed', agoDays: 12 });
      add({ ref: 'TP-WHIT-3102', customer: 'c14', program: 'whitedesert', start: '2026-11-21', pax: 2, status: 'confirmed', agoDays: 20 });
      add({ ref: 'TP-ABUS-3103', customer: 'c14', program: 'abusimbel', start: '2026-01-08', pax: 1, status: 'completed', agoDays: 300 });
      // The App's welcome note opens the conversation the Admin answers.
      var t1 = db.threads.filter(function (t) { return t.id === 't1'; })[0];
      if (t1) {
        t1.msgs.unshift({ me: true, text: 'Welcome back. Your Egypt in 11 days booking is confirmed and I have your documents ready.', at: 'Today 09:12',
          card: ['Trip documents', 'مستندات الرحلة'], cardT: ['TP-EG11-2647 · voucher, visas, insurance', 'TP-EG11-2647 · القسيمة والتأشيرات والتأمين'], cardB: ['Open My trips', 'افتح رحلاتي'] });
      }
    upgrade(db);
      return db;
    });
  }


  // ---------- agents and affiliates ----------
  // The affiliate programme. Money is kept in US dollars; an agent is paid in their
  // own currency at the rate of the day. The rules live in settings.agents (Admin →
  // Agents); each booking keeps the terms it was booked under (b.comm), so a later
  // change to the rules never rewrites commission already earned.
  var COMP_KEYS = ['flights', 'hotels', 'tours', 'transfers', 'extras'];
  var CURS = ['USD', 'EGP', 'EUR', 'SAR', 'AED'];
  var AGENT_DEFAULTS = {
    v: 2,
    defaultRate: 10,          // flat rule: % of the booking value
    discountPct: 5,           // what a traveller saves with an agent's code or link
    windowDays: 30,           // how long a referral is remembered (the cookie window)
    attribution: 'last',      // last | first: whose link wins when two were opened
    release: 'paid_end',      // paid_end (paid in full and the trip ended) | cancel_window | trip_start | trip_end | paid
    afterDays: 0,             // paid_end: days after the trip ends before the commission is due
    minPayout: 50,            // smallest withdrawal, USD
    open: true,               // new applications accepted
    siteUrl: 'https://claude.ai/artifact/KJ3CGpZ57ivKDKEePSMo3U',
    methods: { bank: true, wallet: true, instapay: true, paypal: true, cash: true },
    mode: 'components',       // components | category | flat
    comp: { flights: 2, hotels: 8, tours: 20, transfers: 5, extras: 5 },
    cat: { economy: 5, standard: 8, luxury: 12 },
    tiers: [
      { id: 'bronze', en: 'Bronze', ar: 'برونزي', sales: 0, count: 0, bonus: 0 },
      { id: 'silver', en: 'Silver', ar: 'فضي', sales: 3000, count: 3, bonus: 1 },
      { id: 'gold', en: 'Gold', ar: 'ذهبي', sales: 10000, count: 6, bonus: 3 }
    ],
    promos: [],
    subOn: true, subRate: 1,  // a recruiter's share of their recruits' sales, paid on top
    selfBlock: true,          // no commission on an agent's own bookings
    fraud: { dedupeHours: 24, maxPerHour: 30, autoFreeze: true, freezeScore: 80 },
    fx: { EUR: 0.92, EGP: 48.6, SAR: 3.75, AED: 3.6725 },
    invoice: { company: 'TourPass Egypt', address: '12 Abu El Feda St, Zamalek, Cairo', taxId: '512-334-118', email: 'payouts@tourpass.eg' },
    progs: {}
  };
  function r2(n) { return Math.round((n || 0) * 100) / 100; }
  function r1(n) { return Math.round((n || 0) * 10) / 10; }
  function up(v) { return String(v || '').trim().toUpperCase(); }
  var SCACHE = typeof WeakMap === 'function' ? new WeakMap() : null;
  function agentSettings(db) {
    var key = db && db.settings && typeof db.settings === 'object' ? db.settings : null;
    if (key && SCACHE && SCACHE.has(key)) return SCACHE.get(key);
    var o = agentSettings0(db);
    if (key && SCACHE) SCACHE.set(key, o);
    return o;
  }
  function agentSettings0(db) {
    var s0 = (db && db.settings && db.settings.agents) || {}, st = (db && db.settings) || {}, o = {};
    Object.keys(AGENT_DEFAULTS).forEach(function (k) { o[k] = s0[k] === undefined ? clone(AGENT_DEFAULTS[k]) : s0[k]; });
    ['methods', 'comp', 'cat', 'fraud', 'invoice'].forEach(function (k) { o[k] = Object.assign({}, AGENT_DEFAULTS[k], s0[k] || {}); });
    o.fx = Object.assign({}, AGENT_DEFAULTS.fx, s0.fx || {});
    if (st.usdEgp) o.fx.EGP = st.usdEgp;
    if (st.usdEur) o.fx.EUR = st.usdEur;
    o.tiers = Array.isArray(s0.tiers) && s0.tiers.length ? s0.tiers : clone(AGENT_DEFAULTS.tiers);
    o.promos = Array.isArray(s0.promos) ? s0.promos : [];
    o.progs = s0.progs || {};
    if (s0.release === undefined && s0.clearance) o.release = s0.clearance === 'immediate' ? 'paid' : 'cancel_window';
    return o;
  }
  function agentIn(db, id) { return ((db && db.agents) || []).filter(function (a) { return a.id === id; })[0] || null; }
  // A code typed at checkout: an agent's own code or one of their coupons (MOHAMED10…).
  function codeLookup(db, code, t) {
    var c = up(code);
    if (!c || !db) return null;
    var S = agentSettings(db), today = isoDay(t || nowFor(db)), hit = null;
    (db.agents || []).some(function (a) {
      if (a.status !== 'active') return false;
      if (a.code && a.code.toUpperCase() === c) { hit = { agent: a, coupon: null, pct: typeof a.disc === 'number' ? a.disc : S.discountPct }; return true; }
      var cp = (a.coupons || []).filter(function (x) { return x.code && x.code.toUpperCase() === c; })[0];
      if (!cp) return false;
      if (cp.on === false || (cp.until && cp.until < today) || (cp.limit > 0 && (cp.used || 0) >= cp.limit)) return false;
      hit = { agent: a, coupon: cp, pct: Number(cp.pct) || 0 };
      return true;
    });
    return hit;
  }
  function agentByCodeIn(db, code) { var h = codeLookup(db, code); return h ? h.agent : null; }
  // Codes, coupons and vouchers share one name space.
  function codeTaken(db, code, exceptAgent) {
    var c = up(code);
    if (!c) return false;
    return ((db && db.agents) || []).some(function (a) {
      if (a.id === exceptAgent) return false;
      return (a.code && a.code.toUpperCase() === c) || (a.coupons || []).some(function (x) { return up(x.code) === c; });
    }) || ((db && db.vouchers) || []).some(function (v) { return up(v.code) === c; });
  }
  // "Nile Pro Tours" → "NILEPRO"; unique among agents.
  function agentCodeFor(db, name) {
    var words = String(name || '').toUpperCase().replace(/[^A-Z0-9 ]/g, ' ').split(/\s+/).filter(function (w) { return w && ['THE', 'AND', 'OF', 'LLC', 'CO', 'TOURS', 'TRAVEL', 'TRAVELS'].indexOf(w) < 0; });
    var base = (words.slice(0, 2).join('') || 'AGENT').slice(0, 10);
    if (base.length < 4) base = (base + 'TRIP').slice(0, 6);
    var code = base, n = 2;
    while (codeTaken(db, code)) code = base + (n++);
    return code;
  }
  // The tracked link: the site, the agent's code, the page it opens and where it was shared.
  function agentLink(db, code, route, q) {
    var u = String(agentSettings(db).siteUrl || '').replace(/#.*$/, '');
    var r = String(route || '').replace(/^#?\/?/, '');
    var qs = q ? Object.keys(q).filter(function (k) { return q[k]; }).map(function (k) { return k + '=' + encodeURIComponent(q[k]); }).join('&') : '';
    return u + '#/a/' + code + (r && r !== 'home' ? '/' + r : '') + (qs ? '?' + qs : '');
  }

  // ---- programmes ----
  // How each programme is put together (share of the price per part: flights,
  // hotels, tours, transfers, extras), its class, and how long its commission is
  // held: the free-cancellation window before departure (the site's 24 hours unless
  // the Admin sets another), then an extra hold — 14 days on a long package, 24 hours on a day trip.
  var AFF_PROGS = {
    eg11: { cat: 'luxury', type: 'package', cities: ['cairo', 'giza', 'luxor', 'aswan', 'hurghada'], split: [20, 40, 30, 5, 5], cancelH: 24, holdH: 336 },
    luxaswan5: { cat: 'standard', type: 'package', cities: ['luxor', 'aswan'], split: [25, 40, 25, 10, 0], cancelH: 24, holdH: 72 },
    cruise: { cat: 'luxury', type: 'route', cities: ['luxor', 'aswan'], split: [0, 60, 30, 10, 0], cancelH: 24, holdH: 168 },
    cairo4: { cat: 'standard', type: 'package', cities: ['cairo', 'giza'], split: [0, 50, 35, 15, 0], cancelH: 24, holdH: 72 },
    whitedesert: { cat: 'standard', type: 'package', cities: ['cairo'], split: [0, 30, 60, 10, 0], cancelH: 24, holdH: 48 },
    siwa3: { cat: 'standard', type: 'package', cities: ['siwa'], split: [0, 45, 40, 15, 0], cancelH: 24, holdH: 48 },
    abusimbel: { cat: 'economy', type: 'day', cities: ['aswan'], split: [0, 0, 85, 15, 0], cancelH: 24, holdH: 24 },
    giftun: { cat: 'economy', type: 'day', cities: ['hurghada'], split: [0, 0, 80, 10, 10], cancelH: 24, holdH: 24 },
    rasmohammed: { cat: 'economy', type: 'day', cities: ['sharm'], split: [0, 0, 80, 10, 10], cancelH: 24, holdH: 24 },
    marsa: { cat: 'economy', type: 'day', cities: ['marsa'], split: [0, 0, 80, 10, 10], cancelH: 24, holdH: 24 },
    dahabday: { cat: 'economy', type: 'day', cities: ['dahab'], split: [0, 0, 80, 10, 10], cancelH: 24, holdH: 24 },
    alexday: { cat: 'economy', type: 'route', cities: ['cairo', 'alex'], split: [0, 0, 75, 25, 0], cancelH: 24, holdH: 24 }
  };
  function progProfile(db, id, days) {
    var own = (agentSettings(db).progs || {})[id] || {};
    var base = AFF_PROGS[id] ? clone(AFF_PROGS[id]) : null;
    if (!base) {
      var x = ((db && db.extra) || []).filter(function (p) { return p.id === id; })[0];
      var d = days || (x ? durDays(x) : 1);
      base = d >= 5 ? { cat: 'standard', split: [15, 45, 30, 10, 0], cancelH: 24, holdH: d >= 8 ? 336 : 168 }
        : (d >= 2 ? { cat: 'standard', split: [0, 45, 40, 15, 0], cancelH: 24, holdH: 72 } : { cat: 'economy', split: [0, 0, 80, 10, 10], cancelH: 24, holdH: 24 });
      base.type = x ? x.type : (d >= 2 ? 'package' : 'day');
      base.cities = x ? (x.cities || []) : [];
    }
    // the programme's own free-cancellation window (Programmes → the editor → Policies & info)
    var pm = (((db && db.meta) || {})[id] || {}).x;
    if (pm && pm.policy && typeof pm.policy.freeH === 'number') base.cancelH = pm.policy.freeH;
    return {
      cat: own.cat || base.cat, split: Array.isArray(own.split) && own.split.length === 5 ? own.split : base.split,
      cancelH: typeof own.cancelH === 'number' ? own.cancelH : base.cancelH, holdH: typeof own.holdH === 'number' ? own.holdH : base.holdH,
      type: base.type, cities: base.cities,
      // a net price per traveller for agents (Programmes → the editor → Agents): they keep what they sell above it
      net: typeof own.net === 'number' && own.net > 0 ? own.net : 0
    };
  }

  // ---- WhatsApp ----
  // Marketing on WhatsApp needs the traveller's opt-in (Meta's policy): it is kept on the
  // customer with when and where it was given (sign-up, booking, chat, the team), and an opt-out
  // is kept the same way. Templates and campaigns live in waTemplates and waCampaigns.
  function waOptIn(cu, on, src) { cu.waOpt = { on: !!on, at: now(), src: src || 'admin' }; }
  function waSeed(db, t) {
    var S = db.settings = db.settings || {};
    if (!S.wa) S.wa = { waba: '', phoneId: '', number: S.whatsapp || '', name: 'TourPass Egypt', status: 'manual', tier: 250, rates: { MARKETING: 0.0644, UTILITY: 0.0036 }, ver: 'v23.0' };
    if (!Array.isArray(db.waTemplates)) db.waTemplates = [
      { id: 'wt1', name: 'autumn_offer', cat: 'MARKETING', lang: 'en', status: 'draft', at: t,
        header: { type: 'text', text: 'Autumn offer on the Nile' },
        body: 'Hi {{1}}, {{2}} is {{3}}% off this week. Seats at this price are limited, so book soon to keep yours.',
        footer: 'Reply STOP to stop offers',
        vars: ['first', 'prog', 'deal'],
        buttons: [{ type: 'URL', text: 'Book now', act: 'book', url: '' }, { type: 'QUICK_REPLY', text: 'Talk to the team', act: 'team' }, { type: 'QUICK_REPLY', text: 'Stop offers', act: 'stop' }] },
      { id: 'wt2', name: 'trip_reminder_ar', cat: 'UTILITY', lang: 'ar', status: 'draft', at: t,
        header: { type: 'none', text: '' },
        body: 'مرحبًا {{1}}، نذكّرك بأن {{2}} تبدأ يوم {{3}}. سيتواصل معك مرشدك قبلها بيوم، وتجد كل التفاصيل في التطبيق.',
        footer: 'TourPass Egypt',
        vars: ['first', 'prog', 'start'],
        buttons: [{ type: 'URL', text: 'تفاصيل الرحلة', act: 'trip', url: '' }, { type: 'PHONE_NUMBER', text: 'اتصل بنا', act: 'call', phone: '' }] },
      { id: 'wt3', name: 'autumn_offer_ar', cat: 'MARKETING', lang: 'ar', status: 'draft', at: t,
        header: { type: 'text', text: 'عرض الخريف على النيل' },
        body: 'أهلًا {{1}}، {{2}} عليها خصم {{3}}% هذا الأسبوع. الأماكن بهذا السعر محدودة، فاحجز مبكرًا لتضمن مكانك.',
        footer: 'أرسل «إيقاف» لإيقاف العروض',
        vars: ['first', 'prog', 'deal'],
        buttons: [{ type: 'URL', text: 'احجز الآن', act: 'book', url: '' }, { type: 'QUICK_REPLY', text: 'تحدث مع الفريق', act: 'team' }, { type: 'QUICK_REPLY', text: 'إيقاف العروض', act: 'stop' }] }
    ];
    if (!Array.isArray(db.waCampaigns)) db.waCampaigns = [];
    // The demo travellers (sample data) come with recorded opt-ins, three in four of them; anyone
    // who signed up, booked or chatted for real has not been asked yet and stays out of campaigns.
    (db.customers || []).forEach(function (c, i) {
      if (c.waOpt) return;
      var demo = /^c\d{2}$/.test(c.id) && !c.source && !c.lead;
      c.waOpt = demo ? { on: !!c.phone && i % 4 !== 3, at: parseIso(c.joined || isoDay(t)), src: 'sample' } : { on: false, at: 0, src: '' };
    });
  }

  // Templates v2 (shapes, business cases, a stop button on every template) and a stop token per
  // traveller: the stop link (#/stop/<token>) turns their WhatsApp messages off without signing in.
  // the same traveller gets the same token in every copy of the data (it needs their details)
  function waTokNew(c) { return sha256('wa-stop|' + c.id + '|' + (c.email || '') + '|' + (c.phone || '') + '|' + (c.joined || '')).slice(0, 16); }
  function waV2(db, t) {
    (db.customers || []).forEach(function (c) { if (!c.waTok) c.waTok = waTokNew(c); });
    var L = db.waTemplates = Array.isArray(db.waTemplates) ? db.waTemplates : [];
    var biz = { wt1: 'offer', wt2: 'trip', wt3: 'offer' };
    L.forEach(function (x) {
      if (!x.biz && biz[x.id]) x.biz = biz[x.id];
      if (!x.shape) x.shape = 'standard';
      // every template lets people stop
      if (x.shape === 'standard' && !(x.buttons || []).some(function (b) { return b.act === 'stop'; })) {
        x.buttons = (x.buttons || []).concat([{ type: 'QUICK_REPLY', text: x.cat === 'UTILITY' ? (x.lang === 'ar' ? 'إيقاف الرسائل' : 'Stop messages') : (x.lang === 'ar' ? 'إيقاف العروض' : 'Stop promotions'), act: 'stop' }]);
      }
    });
    var have = {}; L.forEach(function (x) { have[x.id] = 1; });
    var add = [
      { id: 'wt4', name: 'top_trips', cat: 'MARKETING', lang: 'en', biz: 'offer', shape: 'carousel', status: 'approved', at: t,
        header: { type: 'none', text: '', url: '', src: 'url', prog: '' },
        body: 'Hi {{1}}, here are the trips everyone is booking this season. Swipe to pick yours.', vars: ['first'], footer: '', buttons: [],
        cards: [{ prog: 'cruise', body: 'Discover {{1}}, from {{2}} per person.', vars: ['prog', 'price'] }, { prog: 'giftun', body: 'Discover {{1}}, from {{2}} per person.', vars: ['prog', 'price'] }, { prog: 'whitedesert', body: 'Discover {{1}}, from {{2}} per person.', vars: ['prog', 'price'] }],
        cardBtns: [{ type: 'URL', text: 'Book', act: 'book' }, { type: 'QUICK_REPLY', text: 'Stop promotions', act: 'stop' }] },
      { id: 'wt5', name: 'last_minute', cat: 'MARKETING', lang: 'en', biz: 'offer', shape: 'lto', status: 'submitted', at: t,
        header: { type: 'image', text: '', url: '', src: 'prog', prog: '' }, lto: { text: 'Last seats!' },
        body: 'Hi {{1}}, only {{2}} seats are left on {{3}} at {{4}}. Use your code before the offer ends. Reply STOP to stop offers.', vars: ['first', 'seats', 'prog', 'price'], footer: '',
        buttons: [{ type: 'COPY_CODE', text: '', act: 'code', code: '' }, { type: 'URL', text: 'Book now', act: 'book' }] },
      { id: 'wt6', name: 'special_offer_ar', cat: 'MARKETING', lang: 'ar', biz: 'offer', shape: 'standard', status: 'approved', at: t,
        header: { type: 'image', text: '', url: '', src: 'prog', prog: '' },
        body: 'أهلًا {{1}}، خصم {{2}}% هذا الأسبوع على *{{3}}*: {{4}} للفرد. الأماكن بهذا السعر محدودة، فاحجز مبكرًا لتضمن مكانك.', vars: ['first', 'deal', 'prog', 'price'], footer: 'TourPass Egypt',
        buttons: [{ type: 'URL', text: 'احجز الآن', act: 'book' }, { type: 'QUICK_REPLY', text: 'تحدث مع الفريق', act: 'team' }, { type: 'QUICK_REPLY', text: 'إيقاف العروض', act: 'stop' }] }
    ];
    add.forEach(function (x) { if (!have[x.id]) L.push(x); });
    db.waV = 2;
  }
  // The stop link: the traveller with this token gets no more WhatsApp messages; the campaign
  // that carried the link counts the stop. Turning them back on is recorded the same way.
  function waByTok(db, tok) { return tok ? (db.customers || []).filter(function (c) { return c.waTok && c.waTok === tok; })[0] || null : null; }
  function waStop(tok, slug) {
    return update(function (d) {
      var cu = waByTok(d, tok);
      if (!cu) return null;
      var was = !!(cu.waOpt && cu.waOpt.on);
      cu.waOpt = { on: false, at: now(), src: 'stop', camp: slug || '' };
      var cp = slug ? (d.waCampaigns || []).filter(function (x) { return x.slug === slug; })[0] : null;
      if (cp) { cp.stops = cp.stops || {}; if (!cp.stops[cu.id]) cp.stops[cu.id] = now(); }
      if (was) audit(d, 'WhatsApp messages stopped by the traveller', cu.name + (slug ? ' · ' + slug : ''));
      return { first: cu.first || String(cu.name || '').split(' ')[0], was: was };
    });
  }
  function waBack(tok, slug) {
    return update(function (d) {
      var cu = waByTok(d, tok);
      if (!cu) return null;
      cu.waOpt = { on: true, at: now(), src: 'back', camp: slug || '' };
      // a stop undone on the spot is not counted against the campaign
      var cp = slug ? (d.waCampaigns || []).filter(function (x) { return x.slug === slug; })[0] : null;
      if (cp && cp.stops && cp.stops[cu.id] && now() - cp.stops[cu.id] < 3600000) delete cp.stops[cu.id];
      audit(d, 'WhatsApp messages turned back on by the traveller', cu.name);
      return { first: cu.first || String(cu.name || '').split(' ')[0] };
    });
  }
  function waWho(tok) {
    return ready().then(function (d) { var cu = waByTok(d, tok); return cu ? { first: cu.first || String(cu.name || '').split(' ')[0], on: !!(cu.waOpt && cu.waOpt.on) } : null; });
  }

  // ---- add-ons ----
  // What a trip can be customised with: a vehicle (one choice per group), optional activities,
  // dated events with seats each night, and services. Each add-on is linked to the programmes
  // it can be added to (progs) or to every programme (all), is priced per person, per booking,
  // per day or per person per day, and has the operator's own cost for profitability. On an
  // agent's booking the add-ons earn the extras rate (5% unless set in Agents → Settings).
  function exRate(db) { var S = agentSettings(db); return S.addonRate === undefined || S.addonRate === null || S.addonRate === '' ? 5 : Math.max(0, Number(S.addonRate) || 0); }
  // net price: the agent keeps what the trip sold for above the net price for each traveller (add-ons at the extras rate)
  function commNet(db, b, c) {
    var ad = Math.max(0, Math.min(b.totalUsd || 0, b.addonsUsd || 0)), trip = (b.totalUsd || 0) - ad, seats = (b.pax || 1);
    return r2(Math.max(0, trip - (c.net || 0) * seats) + ad * exRate(db) / 100);
  }
  function commAt(db, total, addons, rate) { var ad = Math.max(0, Math.min(total || 0, addons || 0)); return r2(((total || 0) - ad) * (rate || 0) / 100 + ad * exRate(db) / 100); }
  function addonFits(a, progId) { return !!a && (a.all || (a.progs || []).indexOf(progId) > -1); }
  function addonFor(db, progId) {
    var order = { choice: 0, activity: 1, event: 2, service: 3 };
    return ((db && db.addons) || []).filter(function (a) { return a.active !== false && isExtra(a) && addonFits(a, progId); })
      .sort(function (x, y) { return (order[x.kind] - order[y.kind]) || ((x.group || '') < (y.group || '') ? -1 : ((x.group || '') > (y.group || '') ? 1 : 0)) || (x.price - y.price); });
  }
  // nights of an event still open, with the seats left
  function addonDates(a, t) {
    var today = isoDay(t || now());
    return ((a && a.events) || []).filter(function (e) { return e.d >= today; }).map(function (e) { return { d: e.d, seats: e.seats, sold: e.sold || 0, left: Math.max(0, (e.seats || 0) - (e.sold || 0)) }; });
  }
  function addonQuote(db, progId, pax, days, picks) {
    var cat = (db && db.addons) || [], out = [], usd = 0, cost = 0, groups = {};
    (picks || []).forEach(function (pk) {
      var a = cat.filter(function (x) { return x.id === pk.id; })[0];
      if (!a || a.active === false || !isExtra(a) || !addonFits(a, progId)) return;
      if (a.kind === 'choice') { if (groups[a.group]) return; groups[a.group] = 1; }
      var perPerson = a.unit === 'person' || a.unit === 'personday';
      var q = perPerson ? Math.max(1, Math.min(pax || 1, Math.round(Number(pk.qty) || pax || 1))) : 1, d = Math.max(1, days || 1);
      var mult = a.unit === 'day' ? d : (a.unit === 'personday' ? q * d : q);
      var date = a.kind === 'event' ? String(pk.date || '') : '';
      if (a.kind === 'event') {
        var ev = (a.events || []).filter(function (e) { return e.d === date; })[0];
        if (!ev || (ev.seats || 0) - (ev.sold || 0) < q) return;
      }
      var line = { id: a.id, kind: a.kind, group: a.group || '', en: a.en, ar: a.ar, unit: a.unit, price: a.price, qty: q, days: d, total: r2(a.price * mult), cost: r2((a.cost || 0) * mult), date: date };
      out.push(line); usd += line.total; cost += line.cost;
    });
    return { lines: out, usd: r2(usd), cost: r2(cost) };
  }
  // an event night's seats taken (sign 1) or given back (sign −1)
  function addonSeats(db, lines, sign) {
    (lines || []).forEach(function (l) {
      if (l.kind !== 'event' || !l.date) return;
      var a = ((db && db.addons) || []).filter(function (x) { return x.id === l.id; })[0];
      var ev = a ? (a.events || []).filter(function (e) { return e.d === l.date; })[0] : null;
      if (ev) ev.sold = Math.max(0, (ev.sold || 0) + sign * (l.qty || 1));
    });
  }
  // where each starter add-on happens, for the advisor's suggestions
  var ADDON_CITIES = { guide: ['cairo', 'giza', 'luxor', 'aswan', 'alex'], balloon: ['luxor'], felucca: ['aswan'], soundlight: ['giza', 'luxor'], nubian: ['aswan'],
    glassboat: ['hurghada', 'sharm', 'marsa', 'dahab'], extradive: ['hurghada', 'sharm', 'marsa', 'dahab'] };
  function seedAddons(t) {
    var ids = Object.keys(AFF_PROGS);
    var ofType = function (list) { return ids.filter(function (id) { return list.indexOf(AFF_PROGS[id].type) > -1; }); };
    var nights = [];
    for (var i = 1; i <= 21; i++) nights.push({ d: isoDay(t + i * DAY), seats: 40, sold: (i * 7) % 23 });
    var x = function (o) { return Object.assign({ group: '', dEn: '', dAr: '', cost: 0, all: false, progs: [], cities: ADDON_CITIES[o.id] || [], active: true, dflt: false, voucher: '', events: null, at: t }, o); };
    return [
      x({ id: 'car-sedan', kind: 'choice', group: 'car', en: 'Private sedan with air conditioning', ar: 'سيارة سيدان خاصة مكيّفة', dEn: 'Included. Up to three travellers with their luggage.', dAr: 'مشمولة. حتى ثلاثة مسافرين مع أمتعتهم.', price: 0, cost: 0, unit: 'booking', all: true, dflt: true }),
      x({ id: 'car-suv', kind: 'choice', group: 'car', en: 'SUV upgrade', ar: 'ترقية إلى سيارة دفع رباعي', dEn: 'More room for four travellers and big bags.', dAr: 'مساحة أكبر لأربعة مسافرين وحقائب كبيرة.', price: 35, cost: 22, unit: 'day', all: true }),
      x({ id: 'car-van', kind: 'choice', group: 'car', en: 'Minibus for groups', ar: 'ميني باص للمجموعات', dEn: 'Up to twelve travellers, with a driver who stays with you.', dAr: 'حتى اثني عشر مسافرًا، مع سائق يرافقكم.', price: 60, cost: 40, unit: 'day', all: true }),
      x({ id: 'guide', kind: 'service', en: 'Private Egyptologist guide', ar: 'مرشد أثري خاص', dEn: 'Your own licensed guide at every site, in your language.', dAr: 'مرشد مرخّص خاص بكم في كل موقع وبلغتكم.', price: 55, cost: 35, unit: 'day', progs: ['eg11', 'luxaswan5', 'cairo4'] }),
      x({ id: 'balloon', kind: 'activity', en: 'Hot-air balloon at dawn, Luxor', ar: 'منطاد الفجر في الأقصر', dEn: 'Forty-five minutes over the West Bank temples at sunrise.', dAr: 'خمس وأربعون دقيقة فوق معابد البر الغربي مع الشروق.', price: 120, cost: 70, unit: 'person', progs: ['luxaswan5', 'eg11'], voucher: 'TP-BALLOON' }),
      x({ id: 'felucca', kind: 'activity', en: 'Felucca sail at sunset, Aswan', ar: 'رحلة فلوكة مع الغروب في أسوان', dEn: 'An hour on the Nile around Elephantine and Kitchener islands.', dAr: 'ساعة على النيل حول جزيرتي إلفنتين والنباتات.', price: 25, cost: 10, unit: 'person', progs: ['cruise'] }),
      x({ id: 'soundlight', kind: 'event', en: 'Sound and light show', ar: 'عرض الصوت والضوء', dEn: 'The evening show at the pyramids or Karnak. Seats are limited each night.', dAr: 'العرض المسائي عند الأهرامات أو الكرنك. المقاعد محدودة كل ليلة.', price: 30, cost: 18, unit: 'person', progs: ['cairo4', 'eg11', 'luxaswan5'], events: nights }),
      x({ id: 'nubian', kind: 'activity', en: 'Nubian village by boat', ar: 'القرية النوبية بالمركب', dEn: 'Tea in a Nubian home, the colourful village and the river ride there.', dAr: 'شاي في بيت نوبي، والقرية الملونة، والرحلة النهرية إليها.', price: 35, cost: 18, unit: 'person', progs: ['luxaswan5'] }),
      x({ id: 'glassboat', kind: 'activity', en: 'Glass-bottom boat', ar: 'قارب بقاع زجاجي', dEn: 'The reef without getting wet, good for children and non-swimmers.', dAr: 'الشعاب المرجانية دون أن تبتل، مناسب للأطفال ومن لا يسبح.', price: 25, cost: 12, unit: 'person', progs: ['giftun'] }),
      x({ id: 'extradive', kind: 'activity', en: 'Extra dive with a guide', ar: 'غطسة إضافية مع مرشد', dEn: 'One more guided dive, with tank and weights.', dAr: 'غطسة إضافية مع مرشد، شاملة الأسطوانة والأوزان.', price: 45, cost: 25, unit: 'person', progs: ['rasmohammed', 'dahabday'] }),
      x({ id: 'fasttrack', kind: 'service', en: 'Airport fast-track and visa help', ar: 'إنهاء سريع بالمطار ومساعدة في التأشيرة', dEn: 'Met at the gate, visa and passport control handled with you.', dAr: 'استقبال عند البوابة وإنهاء التأشيرة والجوازات معكم.', price: 30, cost: 15, unit: 'person', progs: ofType(['package', 'route']) }),
      x({ id: 'insurance', kind: 'service', en: 'Travel insurance', ar: 'تأمين السفر', dEn: 'Medical cover and trip cancellation for each traveller, per day.', dAr: 'تغطية طبية وإلغاء الرحلة لكل مسافر، لكل يوم.', price: 4, cost: 2.5, unit: 'personday', all: true }),
      x({ id: 'photographer', kind: 'service', en: 'Private photographer, half a day', ar: 'مصوّر خاص لنصف يوم', dEn: 'Edited photos sent within three days.', dAr: 'صور معدّلة تصلكم خلال ثلاثة أيام.', price: 90, cost: 50, unit: 'booking', all: true })
    ];
  }

  // ---- the components library and the programmes' routes ----
  // Beyond the add-ons above, the library holds what every trip is made of: hotels (per traveller
  // per night), the Nile cruise, flights, trains and road transfers, the guide, entrance tickets,
  // meal plans, and the activities each place offers. Items sharing a group are alternatives
  // (3, 4 or 5 stars; flight or train). Prices and costs start as estimates (est) until the
  // team enters its own. A locked item stays in a trip when it is included.
  var EXTRA_KINDS = ['choice', 'activity', 'event', 'service'];
  function isExtra(a) { return !!a && EXTRA_KINDS.indexOf(a.kind) > -1; }
  function seedComponents(t) {
    var c = function (id, kind, group, unit, price, cost, cities, en, ar, dEn, dAr, more) {
      return Object.assign({ id: id, kind: kind, group: group, en: en, ar: ar, dEn: dEn || '', dAr: dAr || '', price: price, cost: cost, unit: unit, all: false, progs: [], cities: cities,
        active: true, dflt: false, voucher: '', events: null, lock: false, est: true, at: t }, more || {});
    };
    var CA = ['cairo', 'giza'];
    return [
      // hotels: per traveller per night, sharing a double room, breakfast included
      c('hotel-cai-3', 'hotel', 'hotel-cairo', 'personnight', 40, 28, CA, '3-star hotel in Cairo', 'فندق ٣ نجوم في القاهرة', 'Central and simple, breakfast included.', 'في موقع مركزي وبسيط، مع الإفطار.', { stars: 3 }),
      c('hotel-cai-4', 'hotel', 'hotel-cairo', 'personnight', 65, 45, CA, '4-star hotel near the pyramids', 'فندق ٤ نجوم قرب الأهرامات', 'Pyramid-view rooms on request, breakfast included.', 'غرف مطلة على الأهرامات عند الطلب، مع الإفطار.', { stars: 4, dflt: true }),
      c('hotel-cai-5', 'hotel', 'hotel-cairo', 'personnight', 115, 85, CA, '5-star hotel on the Nile', 'فندق ٥ نجوم على النيل', 'River-view room, spa and fine dining.', 'غرفة مطلة على النيل، وسبا ومطاعم راقية.', { stars: 5 }),
      c('hotel-lxr-3', 'hotel', 'hotel-luxor', 'personnight', 30, 20, ['luxor'], '3-star hotel in Luxor', 'فندق ٣ نجوم في الأقصر', 'A short walk from Luxor Temple.', 'على بعد خطوات من معبد الأقصر.', { stars: 3 }),
      c('hotel-lxr-4', 'hotel', 'hotel-luxor', 'personnight', 50, 35, ['luxor'], '4-star hotel on the Nile, Luxor', 'فندق ٤ نجوم على النيل في الأقصر', 'Pool and a terrace over the river.', 'مسبح وتراس مطل على النهر.', { stars: 4, dflt: true }),
      c('hotel-lxr-5', 'hotel', 'hotel-luxor', 'personnight', 95, 70, ['luxor'], 'Historic 5-star on the Corniche', 'فندق تاريخي ٥ نجوم على الكورنيش', 'Gardens, a grand terrace and old-world rooms.', 'حدائق وتراس فخم وغرف بطابع قديم.', { stars: 5 }),
      c('hotel-asw-3', 'hotel', 'hotel-aswan', 'personnight', 30, 20, ['aswan'], '3-star hotel in Aswan', 'فندق ٣ نجوم في أسوان', 'On the Corniche, close to the market.', 'على الكورنيش وقريب من السوق.', { stars: 3 }),
      c('hotel-asw-4', 'hotel', 'hotel-aswan', 'personnight', 55, 38, ['aswan'], '4-star island hotel, Aswan', 'فندق ٤ نجوم على جزيرة في أسوان', 'Rooms over the cataract, a free boat to town.', 'غرف تطل على الشلال، ومركب مجاني إلى المدينة.', { stars: 4, dflt: true }),
      c('hotel-asw-5', 'hotel', 'hotel-aswan', 'personnight', 150, 112, ['aswan'], 'Legendary 5-star above the cataract', 'فندق أسطوري ٥ نجوم فوق الشلال', 'The terrace where travellers have taken tea for a century.', 'التراس الذي يشرب فيه المسافرون الشاي منذ قرن.', { stars: 5 }),
      c('hotel-hrg-3', 'hotel', 'hotel-hurghada', 'personnight', 32, 22, ['hurghada'], '3-star hotel in Hurghada', 'فندق ٣ نجوم في الغردقة', 'In town, breakfast included.', 'داخل المدينة، مع الإفطار.', { stars: 3 }),
      c('hotel-hrg-4', 'hotel', 'hotel-hurghada', 'personnight', 55, 38, ['hurghada'], '4-star beach resort, all inclusive', 'منتجع شاطئي ٤ نجوم، شامل كليًا', 'Private beach, house reef and all meals.', 'شاطئ خاص وشعاب أمام الفندق وكل الوجبات.', { stars: 4, dflt: true }),
      c('hotel-hrg-5', 'hotel', 'hotel-hurghada', 'personnight', 95, 68, ['hurghada'], '5-star beach resort, all inclusive', 'منتجع شاطئي ٥ نجوم، شامل كليًا', 'Bigger rooms, quieter beach, à la carte dinners.', 'غرف أوسع وشاطئ أهدأ وعشاء من قائمة الطعام.', { stars: 5 }),
      c('hotel-ssh-4', 'hotel', 'hotel-sharm', 'personnight', 55, 38, ['sharm'], '4-star resort in Sharm El Sheikh', 'منتجع ٤ نجوم في شرم الشيخ', 'Close to Naama Bay, all inclusive.', 'قريب من خليج نعمة، شامل كليًا.', { stars: 4, dflt: true }),
      c('hotel-ssh-5', 'hotel', 'hotel-sharm', 'personnight', 95, 68, ['sharm'], '5-star resort in Sharm El Sheikh', 'منتجع ٥ نجوم في شرم الشيخ', 'Reef on the doorstep, all inclusive.', 'الشعاب أمام الباب، شامل كليًا.', { stars: 5 }),
      c('hotel-dhb-3', 'hotel', 'hotel-dahab', 'personnight', 30, 20, ['dahab'], 'Boutique hotel in Dahab', 'فندق بوتيك في دهب', 'On the lagoon, breakfast included.', 'على البحيرة، مع الإفطار.', { stars: 3, dflt: true }),
      c('hotel-dhb-4', 'hotel', 'hotel-dahab', 'personnight', 45, 30, ['dahab'], '4-star hotel in Dahab', 'فندق ٤ نجوم في دهب', 'Pool, sea view and a dive centre.', 'مسبح وإطلالة على البحر ومركز غوص.', { stars: 4 }),
      c('hotel-rmf-4', 'hotel', 'hotel-marsa', 'personnight', 55, 38, ['marsa'], '4-star eco-resort, Marsa Alam', 'منتجع بيئي ٤ نجوم في مرسى علم', 'Turtle bay in front, all inclusive.', 'خليج السلاحف أمامه، شامل كليًا.', { stars: 4, dflt: true }),
      c('hotel-rmf-5', 'hotel', 'hotel-marsa', 'personnight', 90, 65, ['marsa'], '5-star resort, Marsa Alam', 'منتجع ٥ نجوم في مرسى علم', 'Long private beach, all inclusive.', 'شاطئ خاص طويل، شامل كليًا.', { stars: 5 }),
      c('hotel-alx-4', 'hotel', 'hotel-alex', 'personnight', 55, 38, ['alex'], '4-star hotel on the Corniche, Alexandria', 'فندق ٤ نجوم على كورنيش الإسكندرية', 'Sea-view rooms, breakfast included.', 'غرف مطلة على البحر، مع الإفطار.', { stars: 4, dflt: true }),
      c('hotel-alx-5', 'hotel', 'hotel-alex', 'personnight', 90, 65, ['alex'], 'Historic 5-star palace hotel, Alexandria', 'فندق قصر تاريخي ٥ نجوم في الإسكندرية', 'In the Montaza gardens.', 'داخل حدائق المنتزه.', { stars: 5 }),
      c('lodge-siwa', 'hotel', 'hotel-siwa', 'personnight', 55, 38, ['siwa'], 'Mudbrick eco-lodge, Siwa', 'نُزل بيئي من الطوب اللبن في سيوة', 'Built the Siwan way, breakfast and dinner.', 'مبني على الطريقة السيوية، مع الإفطار والعشاء.', { dflt: true }),
      c('lodge-siwa-lux', 'hotel', 'hotel-siwa', 'personnight', 210, 160, ['siwa'], 'Candle-lit luxury eco-lodge, Siwa', 'نُزل بيئي فاخر على ضوء الشموع في سيوة', 'No electricity, everything else taken care of.', 'لا كهرباء، وكل ما عداها مُعتنى به.'),
      c('camp-tent', 'hotel', 'camp', 'personnight', 40, 25, ['cairo'], 'Desert camp tent', 'خيمة في مخيم الصحراء', 'Dinner, breakfast and bedding.', 'العشاء والإفطار وأدوات النوم.', { dflt: true }),
      c('camp-private', 'hotel', 'camp', 'personnight', 75, 50, ['cairo'], 'Private tent with camp beds', 'خيمة خاصة بأسرّة ميدانية', 'Your own tent, set apart from the group.', 'خيمة خاصة بكم بعيدًا عن المجموعة.'),
      // the Nile cruise: per traveller per night, full board
      c('cruise-std', 'cruise', 'cruise-cabin', 'personnight', 95, 66, ['luxor', 'aswan'], 'Nile cruise, standard cabin', 'باخرة نيلية، كابينة عادية', 'Full board, river view.', 'إقامة كاملة، بإطلالة على النهر.', { dflt: true }),
      c('cruise-upper', 'cruise', 'cruise-cabin', 'personnight', 120, 85, ['luxor', 'aswan'], 'Nile cruise, upper-deck cabin', 'باخرة نيلية، كابينة في الطابق العلوي', 'Full board, a balcony over the water.', 'إقامة كاملة، وشرفة على الماء.'),
      c('cruise-suite', 'cruise', 'cruise-cabin', 'personnight', 175, 125, ['luxor', 'aswan'], 'Nile cruise, suite', 'باخرة نيلية، جناح', 'Full board, a panoramic window and a sitting area.', 'إقامة كاملة، ونافذة بانورامية وركن جلوس.'),
      // getting from place to place
      c('flight-cai-lxr', 'flight', 'leg-cai-lxr', 'person', 85, 62, ['cairo', 'luxor'], 'Flight Cairo to Luxor', 'طيران من القاهرة إلى الأقصر', 'One hour, checked bag included.', 'ساعة واحدة، مع حقيبة مسجلة.', { dflt: true }),
      c('train-cai-lxr', 'train', 'leg-cai-lxr', 'person', 35, 22, ['cairo', 'luxor'], 'First-class day train Cairo to Luxor', 'قطار نهاري درجة أولى من القاهرة إلى الأقصر', 'About ten hours along the Nile valley.', 'نحو عشر ساعات على طول وادي النيل.'),
      c('convoy-abusimbel', 'transfer', 'abusimbel-way', 'booking', 70, 48, ['aswan'], 'Road to Abu Simbel and back, private car', 'الطريق إلى أبو سمبل والعودة بسيارة خاصة', 'Three and a half hours each way in the morning convoy.', 'ثلاث ساعات ونصف في كل اتجاه مع قافلة الصباح.', { dflt: true }),
      c('flight-abusimbel', 'flight', 'abusimbel-way', 'person', 190, 150, ['aswan'], 'Flight to Abu Simbel and back', 'طيران إلى أبو سمبل والعودة', 'Twenty-five minutes each way instead of the road.', 'خمس وعشرون دقيقة في كل اتجاه بدل الطريق.'),
      c('transfer-asw-hrg', 'transfer', 'leg-asw-hrg', 'booking', 120, 85, ['aswan', 'hurghada'], 'Road transfer Aswan to Hurghada', 'انتقال برّي من أسوان إلى الغردقة', 'Private car, about six hours.', 'سيارة خاصة، نحو ست ساعات.', { dflt: true }),
      c('flight-asw-hrg', 'flight', 'leg-asw-hrg', 'person', 140, 110, ['aswan', 'hurghada'], 'Flight Aswan to Hurghada via Cairo', 'طيران من أسوان إلى الغردقة عبر القاهرة', 'Half a day saved on the road.', 'توفير نصف يوم على الطريق.'),
      c('transfer-lxr-asw', 'transfer', '', 'booking', 75, 50, ['luxor', 'aswan'], 'Road Luxor to Aswan with temple stops', 'الطريق من الأقصر إلى أسوان مع توقفات المعابد', 'Private car, Edfu and Kom Ombo on the way.', 'سيارة خاصة، مع إدفو وكوم أمبو في الطريق.', { lock: true }),
      c('transfer-cai-arr', 'transfer', '', 'booking', 25, 15, CA, 'Cairo airport pickup', 'الاستقبال من مطار القاهرة', 'Met inside arrivals with a name sign.', 'استقبال داخل صالة الوصول بلافتة باسمكم.', { lock: true }),
      c('transfer-cai-dep', 'transfer', '', 'booking', 25, 15, CA, 'Transfer to Cairo airport', 'الانتقال إلى مطار القاهرة', 'Timed to your flight.', 'في موعد يناسب رحلتكم.', { lock: true }),
      c('transfer-lxr-arr', 'transfer', '', 'booking', 20, 12, ['luxor'], 'Luxor airport pickup', 'الاستقبال من مطار الأقصر', 'Met inside arrivals with a name sign.', 'استقبال داخل صالة الوصول بلافتة باسمكم.', { lock: true }),
      c('transfer-asw-dep', 'transfer', '', 'booking', 20, 12, ['aswan'], 'Transfer to Aswan airport', 'الانتقال إلى مطار أسوان', 'Timed to your flight.', 'في موعد يناسب رحلتكم.', { lock: true }),
      c('transfer-hrg-dep', 'transfer', '', 'booking', 20, 12, ['hurghada'], 'Transfer to Hurghada airport', 'الانتقال إلى مطار الغردقة', 'Three hours before your flight.', 'قبل موعد رحلتكم بثلاث ساعات.', { lock: true }),
      c('siwa-matrouh', 'transfer', 'siwa-way', 'booking', 70, 48, ['siwa'], 'Transfer from Marsa Matrouh and back', 'الانتقال من مرسى مطروح والعودة', 'Four hours each way across the desert.', 'أربع ساعات في كل اتجاه عبر الصحراء.', { dflt: true }),
      c('siwa-cairo', 'transfer', 'siwa-way', 'booking', 220, 160, ['siwa', 'cairo'], 'Private transfer from Cairo and back', 'انتقال خاص من القاهرة والعودة', 'Door to door, about nine hours each way.', 'من الباب إلى الباب، نحو تسع ساعات في كل اتجاه.'),
      c('jeep-desert', 'transport', '', 'booking', 160, 110, ['cairo'], '4x4 with a desert driver, from Cairo and back', 'سيارة دفع رباعي مع سائق صحراوي من القاهرة والعودة', 'Through the Black and White deserts.', 'عبر الصحراء السوداء والبيضاء.', { lock: true }),
      c('car-alex', 'transport', '', 'booking', 70, 48, ['cairo', 'alex'], 'Private car Cairo to Alexandria and back', 'سيارة خاصة من القاهرة إلى الإسكندرية والعودة', 'With a driver for the day.', 'مع سائق طوال اليوم.', { lock: true }),
      c('boat-giftun', 'transport', '', 'person', 30, 18, ['hurghada'], 'Boat to Giftun with gear and lunch', 'مركب إلى الجفتون مع المعدات والغداء', 'Mask, snorkel, fins and lunch on board.', 'قناع وأنبوب وزعانف وغداء على المركب.', { lock: true }),
      c('dive-boat', 'transport', '', 'person', 50, 32, ['sharm'], 'Dive boat, two dives with lunch', 'مركب غوص، غطستان مع الغداء', 'Tanks, weights and a guide.', 'الأسطوانات والأوزان ومرشد.', { lock: true }),
      c('boat-samadai', 'transport', '', 'person', 38, 22, ['marsa'], 'Boat to Samadai with gear and lunch', 'مركب إلى صمداي مع المعدات والغداء', 'Snorkel gear and lunch on the way back.', 'معدات السنوركل والغداء في طريق العودة.', { lock: true }),
      c('bluehole-day', 'transport', '', 'person', 38, 22, ['dahab'], 'Blue Hole day: transfer, gear, camel ride and lunch', 'يوم البلو هول: الانتقال والمعدات وركوب الجمال والغداء', 'Everything for the day at the Blue Hole and Abu Galum.', 'كل ما يلزم يوم البلو هول وأبو جالوم.', { lock: true }),
      // the guide
      c('guide-std', 'guide', 'guide', 'day', 40, 25, ['cairo', 'giza', 'luxor', 'aswan', 'alex'], 'Egyptologist guide', 'مرشد آثار', 'A licensed guide at every site, shared by your group.', 'مرشد مرخّص في كل موقع لمجموعتكم.', { dflt: true }),
      c('guide-siwa', 'guide', '', 'day', 30, 18, ['siwa'], 'Local Siwan guide', 'مرشد سيوي محلي', 'Born in the oasis, speaks Siwi, Arabic and English.', 'من أهل الواحة، يتحدث السيوية والعربية والإنجليزية.'),
      // entrance tickets, per traveller
      c('tix-giza', 'ticket', '', 'person', 18, 14, ['giza'], 'Giza plateau', 'هضبة الجيزة', 'Pyramids and the Sphinx.', 'الأهرامات وأبو الهول.', { lock: true }),
      c('tix-khufu', 'ticket', '', 'person', 35, 31, ['giza'], 'Inside the Great Pyramid', 'داخل الهرم الأكبر', 'The climb to the King’s Chamber.', 'الصعود إلى حجرة الملك.'),
      c('tix-gem', 'ticket', '', 'person', 38, 34, ['giza'], 'Grand Egyptian Museum', 'المتحف المصري الكبير', 'Including the Tutankhamun galleries.', 'شاملًا قاعات توت عنخ آمون.'),
      c('tix-saqqara', 'ticket', '', 'person', 12, 9, ['giza'], 'Saqqara and the Step Pyramid', 'سقارة وهرم زوسر المدرج', '', ''),
      c('tix-dahshur', 'ticket', '', 'person', 6, 4, ['giza'], 'Dahshur: the Bent and Red Pyramids', 'دهشور: الهرم المنحني والهرم الأحمر', '', ''),
      c('tix-citadel', 'ticket', '', 'person', 10, 8, ['cairo'], 'Citadel of Saladin', 'قلعة صلاح الدين', '', ''),
      c('tix-museum', 'ticket', '', 'person', 12, 9, ['cairo'], 'Egyptian Museum, Tahrir', 'المتحف المصري بالتحرير', '', ''),
      c('tix-karnak', 'ticket', '', 'person', 14, 12, ['luxor'], 'Karnak Temple', 'معبد الكرنك', '', ''),
      c('tix-luxor', 'ticket', '', 'person', 12, 10, ['luxor'], 'Luxor Temple', 'معبد الأقصر', '', ''),
      c('tix-kings', 'ticket', '', 'person', 18, 15, ['luxor'], 'Valley of the Kings, three tombs', 'وادي الملوك، ثلاث مقابر', '', ''),
      c('tix-tut', 'ticket', '', 'person', 16, 14, ['luxor'], 'Tomb of Tutankhamun', 'مقبرة توت عنخ آمون', '', ''),
      c('tix-nefertari', 'ticket', '', 'person', 45, 40, ['luxor'], 'Tomb of Nefertari', 'مقبرة نفرتاري', 'Ten minutes in the best-painted tomb in Egypt.', 'عشر دقائق في أجمل مقبرة مرسومة في مصر.'),
      c('tix-hatshepsut', 'ticket', '', 'person', 11, 9, ['luxor'], 'Temple of Hatshepsut', 'معبد حتشبسوت', '', ''),
      c('tix-edfu', 'ticket', '', 'person', 13, 11, ['aswan'], 'Edfu Temple', 'معبد إدفو', '', ''),
      c('tix-komombo', 'ticket', '', 'person', 11, 9, ['aswan'], 'Kom Ombo Temple', 'معبد كوم أمبو', '', ''),
      c('tix-philae', 'ticket', '', 'person', 16, 13, ['aswan'], 'Philae Temple with the boat', 'معبد فيلة مع المركب', '', ''),
      c('tix-abusimbel', 'ticket', '', 'person', 18, 15, ['aswan'], 'Abu Simbel temples', 'معابد أبو سمبل', '', '', { lock: true }),
      c('tix-highdam', 'ticket', '', 'person', 4, 3, ['aswan'], 'High Dam', 'السد العالي', '', ''),
      c('tix-giftun', 'ticket', '', 'person', 8, 8, ['hurghada'], 'Giftun marine park fee', 'رسوم محمية الجفتون', '', '', { lock: true }),
      c('tix-ras', 'ticket', '', 'person', 5, 5, ['sharm'], 'Ras Mohammed park fee', 'رسوم محمية رأس محمد', '', '', { lock: true }),
      c('tix-samadai', 'ticket', '', 'person', 8, 8, ['marsa'], 'Samadai reserve fee', 'رسوم محمية صمداي', '', '', { lock: true }),
      c('tix-catacombs', 'ticket', '', 'person', 6, 5, ['alex'], 'Catacombs of Kom el Shoqafa', 'مقابر كوم الشقافة', '', ''),
      c('tix-qaitbay', 'ticket', '', 'person', 5, 4, ['alex'], 'Qaitbay Citadel', 'قلعة قايتباي', '', ''),
      c('tix-library', 'ticket', '', 'person', 6, 5, ['alex'], 'Bibliotheca Alexandrina', 'مكتبة الإسكندرية', '', ''),
      c('tix-shali', 'ticket', '', 'person', 4, 3, ['siwa'], 'Shali fortress and the Oracle temple', 'قلعة شالي ومعبد الوحي', '', ''),
      c('tix-whitedesert', 'ticket', '', 'person', 5, 5, ['cairo'], 'White Desert park fee', 'رسوم محمية الصحراء البيضاء', '', '', { lock: true }),
      // meal plans, per traveller per night at the hotels
      c('meal-bb', 'meal', 'meals', 'personnight', 0, 0, [], 'Breakfast', 'الإفطار', 'Breakfast at every hotel.', 'الإفطار في كل فندق.', { dflt: true }),
      c('meal-hb', 'meal', 'meals', 'personnight', 18, 11, [], 'Half board', 'نصف إقامة', 'Breakfast and dinner.', 'الإفطار والعشاء.'),
      c('meal-fb', 'meal', 'meals', 'personnight', 30, 19, [], 'Full board', 'إقامة كاملة', 'Breakfast, lunch and dinner.', 'الإفطار والغداء والعشاء.'),
      // what each place offers, per traveller
      c('camel-giza', 'activity', '', 'person', 25, 12, ['giza'], 'Camel ride at the plateau', 'ركوب الجمال عند الهضبة', 'Half an hour to the panorama point.', 'نصف ساعة حتى نقطة البانوراما.'),
      c('saqqara-trip', 'activity', '', 'person', 65, 40, ['giza'], 'Saqqara and Dahshur, half day', 'سقارة ودهشور، نصف يوم', 'Car, guide and both tickets.', 'السيارة والمرشد والتذكرتان.'),
      c('khan-dinner', 'activity', '', 'person', 35, 20, ['cairo'], 'Dinner in Khan el-Khalili', 'عشاء في خان الخليلي', 'Old Cairo by night, then dinner in the bazaar.', 'القاهرة القديمة ليلًا ثم العشاء في السوق.'),
      c('nile-dinner', 'activity', '', 'person', 45, 25, ['cairo'], 'Dinner cruise on the Nile', 'عشاء على مركب في النيل', 'Two hours with a show on board.', 'ساعتان مع عرض على المركب.'),
      c('westbank-bike', 'activity', '', 'person', 20, 10, ['luxor'], 'West Bank by bicycle at dawn', 'البر الغربي بالدراجة فجرًا', 'Village lanes to the Colossi of Memnon.', 'طرق القرى حتى تمثالي ممنون.'),
      c('dendera-trip', 'activity', '', 'person', 60, 36, ['luxor'], 'Dendera Temple day trip', 'رحلة يوم إلى معبد دندرة', 'The painted ceilings of Hathor’s temple.', 'الأسقف المرسومة في معبد حتحور.'),
      c('luxor-carriage', 'activity', '', 'person', 15, 8, ['luxor'], 'Horse carriage along the Corniche', 'حنطور على الكورنيش', 'Evening ride to the souk.', 'جولة مسائية حتى السوق.'),
      c('philae-sl', 'activity', '', 'person', 25, 14, ['aswan'], 'Philae sound and light', 'الصوت والضوء في فيلة', 'The temple lit at night, reached by boat.', 'المعبد مضاءً ليلًا، والوصول بالمركب.'),
      c('botanical', 'activity', '', 'person', 12, 6, ['aswan'], 'Botanical island by felucca', 'جزيرة النباتات بالفلوكة', '', ''),
      c('abusimbel-day', 'activity', '', 'person', 95, 62, ['aswan'], 'Abu Simbel day trip by road', 'رحلة يوم إلى أبو سمبل بالطريق', 'Convoy, both temples and a guide.', 'القافلة والمعبدان ومرشد.'),
      c('reef-day', 'activity', '', 'person', 45, 28, ['hurghada'], 'Full reef day at Giftun with lunch', 'يوم كامل على شعاب الجفتون مع الغداء', '', ''),
      c('dive-intro', 'activity', '', 'person', 60, 34, ['hurghada', 'sharm', 'marsa', 'dahab'], 'Try diving with an instructor', 'تجربة الغوص مع مدرب', 'No licence needed, twelve metres at most.', 'دون رخصة، وبحد أقصى اثنا عشر مترًا.'),
      c('quad-safari', 'activity', '', 'person', 30, 15, ['hurghada', 'sharm'], 'Quad bike desert safari at sunset', 'سفاري بالدراجات الرباعية عند الغروب', 'With tea in a Bedouin camp.', 'مع الشاي في مخيم بدوي.'),
      c('orange-bay', 'activity', '', 'person', 35, 18, ['hurghada'], 'Orange Bay island day', 'يوم في جزيرة أورانج باي', '', ''),
      c('dolphin-house', 'activity', '', 'person', 45, 25, ['hurghada'], 'Dolphin House snorkel trip', 'رحلة سنوركل إلى بيت الدلافين', '', ''),
      c('colored-canyon', 'activity', '', 'person', 45, 25, ['sharm'], 'Coloured Canyon hike', 'الكانيون الملوّن سيرًا', '', ''),
      c('dugong', 'activity', '', 'person', 40, 22, ['marsa'], 'Abu Dabbab: turtles and dugongs', 'أبو دباب: السلاحف وأبقار البحر', '', ''),
      c('siwa-safari', 'activity', '', 'person', 45, 25, ['siwa'], 'Great Sand Sea by 4x4 with sandboarding', 'بحر الرمال الأعظم بالدفع الرباعي مع التزلج على الرمال', '', ''),
      c('siwa-stars', 'activity', '', 'person', 20, 10, ['siwa'], 'Stargazing night in the desert', 'ليلة رصد النجوم في الصحراء', '', ''),
      c('siwa-dates', 'activity', '', 'person', 12, 6, ['siwa'], 'Date and olive farm visit', 'زيارة مزرعة تمر وزيتون', '', ''),
      c('campfire', 'activity', '', 'person', 15, 8, ['cairo'], 'Bedouin music by the campfire', 'موسيقى بدوية حول النار', '', ''),
      c('alex-seafood', 'activity', '', 'person', 25, 14, ['alex'], 'Seafood lunch on the Corniche', 'غداء مأكولات بحرية على الكورنيش', '', ''),
      c('alex-montaza', 'activity', '', 'person', 6, 4, ['alex'], 'Montaza gardens', 'حدائق المنتزه', '', ''),
      // services for the whole trip
      c('late-checkout', 'service', '', 'booking', 35, 20, [], 'Late check-out on the last day', 'تأخير موعد مغادرة الفندق في اليوم الأخير', 'Keep the room until the evening.', 'احتفظوا بالغرفة حتى المساء.'),
      c('sim-card', 'service', '', 'person', 10, 5, [], 'Local SIM card with data', 'شريحة اتصال محلية مع إنترنت', 'Waiting for you at pickup.', 'تنتظركم عند الاستقبال.')
    ];
  }
  // The operator's fixed expenses (overheads), by category, per month or per year. These are
  // examples for the demo until the team enters its own; example rows are tagged in the Admin.
  function seedExpenses(t) {
    var e = function (id, cat, usd, per) { return { id: id, cat: cat, note: '', usd: usd, per: per || 'month', on: true, example: true, at: t }; };
    return [e('ex-staff', 'staff', 900), e('ex-office', 'office', 250), e('ex-ads', 'marketing', 300), e('ex-soft', 'software', 60), e('ex-lic', 'licences', 480, 'year')];
  }
  // Join requests (Agents → Join requests). The demo has the two agents who applied before
  // requests carried documents, a travel agency asked for two more documents, and their
  // documents are drawn samples (sample: true), not real files. Real files never go into this
  // data: they stay on the device they were added on (parts/docs-kit.js).
  function seedApps(db, t) {
    var ag = function (id) { return (db.agents || []).filter(function (a) { return a.id === id; })[0] || null; };
    var doc = function (app, type, name, st, o) {
      o = o || {};
      return { id: 'sd-' + app + '-' + type, type: type, name: name, mime: o.mime || (/\.pdf$/.test(name) ? 'application/pdf' : 'image/jpeg'), size: o.size || 184000, at: o.at || t, exp: o.exp || '',
        status: st || 'pending', note: o.note || '', sample: true };
    };
    var out = [], a4 = ag('ag4'), a9 = ag('ag9');
    if (a4) {
      var t4 = a4.joined || t - 3 * DAY;
      out.push({ id: 'AP-1001', at: t4, upd: t - 2 * DAY, status: 'review', kind: 'company', biz: 'hotel', name: a4.name, email: a4.email, phone: a4.phone, cc: 'EG', city: 'Hurghada', nat: 'EG',
        idType: 'nid', idLast4: '2207', langs: ['ar', 'en', 'de'],
        co: { legal: 'Red Sea Stays Hospitality LLC', cr: '178452', tax: '545-221-903', lic: '', licCat: '', vat: '', addr: 'Sheraton Road, Hurghada, Red Sea', sign: a4.name, role: 'Managing partner' },
        promo: { site: a4.site || 'redseastays.example', socials: 'instagram.com/redseastays', where: a4.note || 'Guests at our two hotels and our booking newsletter', audience: '10k', monthly: '5-15', heard: 'agent' },
        by: a4.parent || '', payout: null, terms: t4, sign: a4.name, ask: null, reason: '', agent: 'ag4',
        docs: [doc('AP-1001', 'cr', 'commercial-register-178452.pdf', 'ok', { at: t4, exp: isoDay(t4 - 26 * DAY) }), doc('AP-1001', 'tax', 'tax-card.jpg', 'ok', { at: t4 }),
          doc('AP-1001', 'sign_id', 'omar-farouk-id.jpg', 'pending', { at: t4, exp: '2029-04-30' }), doc('AP-1001', 'logo', 'red-sea-stays-logo.png', 'pending', { at: t4, mime: 'image/png', size: 42000 })],
        log: [{ at: t4, by: 'applicant', what: 'submitted' }, { at: t - 2 * DAY, by: 's2', what: 'review' }] });
    }
    if (a9) {
      var t9 = a9.joined || t - DAY;
      out.push({ id: 'AP-1002', at: t9, upd: t9, status: 'new', kind: 'person', biz: 'blogger', name: a9.name, email: a9.email, phone: a9.phone, cc: 'EG', city: 'Luxor', nat: 'EG',
        idType: 'nid', idLast4: '5168', langs: ['ar', 'en', 'fr'], co: null,
        promo: { site: a9.site || 'luxorinsider.example', socials: 'instagram.com/luxorinsider · youtube.com/@luxorinsider', where: a9.note || 'My Luxor travel blog and YouTube channel', audience: '50k', monthly: '1-5', heard: 'social' },
        by: a9.parent || '', payout: null, terms: t9, sign: a9.name, ask: null, reason: '', agent: 'ag9',
        docs: [doc('AP-1002', 'nid_front', 'national-id-front.jpg', 'pending', { at: t9, exp: '2031-02-11' }), doc('AP-1002', 'nid_back', 'national-id-back.jpg', 'pending', { at: t9 }),
          doc('AP-1002', 'selfie', 'selfie-with-id.jpg', 'pending', { at: t9 })],
        log: [{ at: t9, by: 'applicant', what: 'submitted' }] });
    }
    var t3 = t - 6 * DAY;
    out.push({ id: 'AP-1003', at: t3, upd: t - 4 * DAY, status: 'info', kind: 'company', biz: 'travel_agency', name: 'Tarek Mansour', email: 'tarek@sinaitrails.example', phone: '+20 122 410 7788', cc: 'EG', city: 'Sharm El Sheikh', nat: 'EG',
      idType: 'nid', idLast4: '9034', langs: ['ar', 'en', 'it', 'ru'],
      co: { legal: 'Sinai Trails Travel', cr: '90321', tax: '388-104-562', lic: '1187', licCat: 'A', vat: '', addr: 'Naama Bay, Sharm El Sheikh, South Sinai', sign: 'Tarek Mansour', role: 'Owner' },
      promo: { site: 'sinaitrails.example', socials: 'facebook.com/sinaitrails', where: 'Walk-in customers at our Naama Bay office and partner hotels in Sharm', audience: '10k', monthly: '15-50', heard: 'search' },
      by: '', payout: { method: 'bank', bank: 'Banque Misr', holder: 'Sinai Trails Travel', iban: 'EG380002001156789012345678901', swift: 'BMISEGCX' }, terms: t3, sign: 'Tarek Mansour',
      ask: { at: t - 4 * DAY, by: 's2', text: 'Thank you. Please upload your tax card, and the renewed tourism licence: the one you sent ended on 30 June 2026.', docs: ['tax', 'licence'] },
      reason: '', agent: '',
      docs: [doc('AP-1003', 'cr', 'sinai-trails-cr.pdf', 'ok', { at: t3, exp: isoDay(t3 - 41 * DAY) }), doc('AP-1003', 'licence', 'tourism-licence-1187.pdf', 'rejected', { at: t3, exp: '2026-06-30', note: 'Expired on 30 June 2026' }),
        doc('AP-1003', 'sign_id', 'tarek-mansour-id.jpg', 'ok', { at: t3, exp: '2030-09-14' }), doc('AP-1003', 'bank', 'bank-letter.pdf', 'ok', { at: t3 })],
      log: [{ at: t3, by: 'applicant', what: 'submitted' }, { at: t - 5 * DAY, by: 's2', what: 'review' }, { at: t - 4 * DAY, by: 's2', what: 'info', text: 'Thank you. Please upload your tax card, and the renewed tourism licence: the one you sent ended on 30 June 2026.' }] });
    return out;
  }
  // Conversations beyond a traveller and the team (db.convs; see "conversations" below):
  // an agent and the team, an agent and one of their customers, a team leader and an agent
  // in their team.
  function seedConvs(db, t) {
    var H = 3600000, out = [], ag = function (id) { return agentIn(db, id); }, cu = function (id) { return customerById(db, id); };
    var m = function (by, text, ts, o) { return Object.assign({ id: 'sm-' + Math.round(ts / 1000).toString(36) + by, by: by, text: text, ts: ts, lang: 'en' }, o || {}); };
    if (ag('ag1')) out.push({ id: 'cv-1001', kind: 'ag', agent: 'ag1', team: true, subject: 'Siwa banners · White Desert dates', status: 'open', assignee: 's2', at: t - 50 * H, upd: t - 3 * H,
      seen: { team: t - 47 * H, ag1: t - 46 * H },
      msgs: [m('ag1', 'Hi team, could you send me the new Siwa banners in Arabic? Most of my Instagram audience reads Arabic.', t - 50 * H),
        m('team', 'Of course, Karim — they are in Marketing tools now, in Arabic and English, with your code on them.', t - 47 * H, { staff: 's2' }),
        m('ag1', 'Thank you! One more: a customer asks if the White Desert trip can start on a Thursday.', t - 3 * H)] });
    if (ag('ag3')) out.push({ id: 'cv-1002', kind: 'ag', agent: 'ag3', team: true, subject: 'Payouts to a new UAE account', status: 'resolved', assignee: 's4', at: t - 130 * H, upd: t - 100 * H,
      seen: { team: t - 99 * H, ag3: t - 98 * H },
      msgs: [m('ag3', 'Can my next payout go to my new UAE bank account?', t - 130 * H),
        m('team', 'Yes — add it in Wallet & payouts and we will check it within a working day.', t - 128 * H, { staff: 's4' }),
        m('ag3', 'Done, thank you!', t - 100 * H)] });
    var c13 = cu('c13'), c01 = cu('c01');
    if (ag('ag1') && c13) out.push({ id: 'cv-1003', kind: 'ac', agent: 'ag1', customer: 'c13', team: false, subject: 'Siwa after Egypt in 11 days', status: 'open', at: t - 30 * H, upd: t - 2 * H,
      seen: { ag1: t - 20 * H, c13: t - 21 * H },
      msgs: [m('ag1', 'Hi ' + c13.first + ', it is Karim from Nile Pro Tours. You asked about Siwa after your Egypt in 11 days trip — there is a 3-day Siwa trip that starts the day after you are back in Cairo.', t - 30 * H),
        m('c13', 'That sounds great. What would it cost for two of us?', t - 21 * H),
        m('ag1', 'For two it is $760, and my code NILEPRO takes 5% off. Shall I send you the booking link?', t - 2 * H)] });
    if (ag('ag1') && c01) out.push({ id: 'cv-1004', kind: 'ac', agent: 'ag1', customer: 'c01', team: false, subject: 'Hotel pickup in Giza', status: 'open', at: t - 6 * H, upd: t - 6 * H,
      seen: { c01: t - 6 * H },
      msgs: [m('c01', 'Hi Karim, is hotel pickup included on the Giza day?', t - 6 * H)] });
    if (ag('ag2') && ag('ag5')) out.push({ id: 'cv-1005', kind: 'aa', agent: 'ag2', peer: 'ag5', team: false, subject: 'فيديو جولات القاهرة', status: 'open', at: t - 75 * H, upd: t - 72 * H,
      seen: { ag2: t - 71 * H, ag5: t - 72 * H },
      msgs: [m('ag2', 'يوسف، فيديو جولات القاهرة رائع! جرّب أن تذكر كودك في أول خمس ثوانٍ.', t - 75 * H, { lang: 'ar' }),
        m('ag5', 'حاضر، شكرًا يا هناء 🙏', t - 72 * H, { lang: 'ar' })] });
    return out;
  }
  // Agents' passwords move to a salted hash (the demo agents keep theirs: agent2026).
  function agentsPw(db) {
    var moved = false;
    (db.agents || []).forEach(function (a) {
      if (typeof a.pass === 'string' && a.pass) { a.pw = pwMake(a.pass); a.pw.at = a.joined || a.pw.at; delete a.pass; moved = true; }
    });
    return moved;
  }
  // Each programme as stops in the order of its itinerary (aligned with plan in tour-data.js):
  // the city, the days and nights spent there, what is included (on) and what travellers may
  // add (off). n / d set the nights or days an item covers when it spans several stops.
  function seedRoutes(t) {
    var it = function (list, on) { return (list || []).map(function (x) { var o = typeof x === 'string' ? { id: x } : x; return Object.assign({ on: on }, o); }); };
    var S = function (city, days, nights, on, off, place) { return { city: city, place: place || '', days: days, nights: nights, items: it(on, true).concat(it(off, false)) }; };
    var R = function (trip, tripOff, stops) { return { v: 1, at: t, by: 'seed', trip: it(trip, true).concat(it(tripOff, false)), stops: stops }; };
    var X = ['insurance', 'fasttrack', 'photographer', 'sim-card'];
    return {
      eg11: R(['car-sedan', 'meal-bb'], X, [
        S('giza', 2, 2, ['transfer-cai-arr', 'hotel-cai-4', 'tix-giza', 'tix-gem', 'guide-std'], ['tix-khufu', 'camel-giza', 'saqqara-trip', 'soundlight', 'khan-dinner', 'nile-dinner']),
        S('luxor', 1, 1, ['flight-cai-lxr', { id: 'cruise-std', n: 4 }, 'tix-karnak', 'guide-std'], ['tix-luxor', 'luxor-carriage']),
        S('aswan', 3, 3, ['tix-kings', 'tix-hatshepsut', 'tix-edfu', 'tix-komombo', 'tix-philae', 'guide-std'], ['balloon', 'tix-tut', 'tix-nefertari', 'westbank-bike', 'felucca', 'nubian']),
        S('aswan', 1, 1, ['convoy-abusimbel', 'tix-abusimbel', 'hotel-asw-4', 'guide-std'], ['philae-sl', 'botanical'], 'abusimbel'),
        S('hurghada', 3, 3, ['transfer-asw-hrg', 'hotel-hrg-4', 'reef-day'], ['dive-intro', 'quad-safari', 'orange-bay', 'dolphin-house']),
        S('hurghada', 1, 0, ['transfer-hrg-dep'], ['late-checkout'])
      ]),
      luxaswan5: R(['car-sedan', 'meal-bb'], X, [
        S('luxor', 1, 1, ['transfer-lxr-arr', { id: 'hotel-lxr-4', n: 2 }, 'tix-karnak', 'guide-std'], ['soundlight', 'tix-luxor', 'luxor-carriage']),
        S('luxor', 1, 1, ['tix-kings', 'tix-hatshepsut', 'guide-std'], ['balloon', 'tix-tut', 'tix-nefertari', 'westbank-bike', 'dendera-trip']),
        S('aswan', 1, 1, ['transfer-lxr-asw', 'tix-edfu', 'tix-komombo', { id: 'hotel-asw-4', n: 2 }, 'guide-std'], []),
        S('aswan', 1, 1, ['convoy-abusimbel', 'tix-abusimbel', 'tix-philae', 'felucca', 'guide-std'], ['nubian', 'philae-sl', 'botanical'], 'abusimbel'),
        S('aswan', 1, 0, ['transfer-asw-dep'], ['late-checkout'])
      ]),
      cruise: R([], ['insurance', 'fasttrack', 'photographer'], [
        S('luxor', 1, 1, ['transfer-lxr-arr', { id: 'cruise-std', n: 4 }, 'tix-karnak', 'tix-luxor', 'guide-std'], ['soundlight', 'luxor-carriage']),
        S('luxor', 1, 1, ['tix-kings', 'tix-hatshepsut', 'guide-std'], ['balloon', 'tix-tut', 'tix-nefertari', 'westbank-bike']),
        S('aswan', 1, 1, ['tix-edfu', 'tix-komombo', 'guide-std'], []),
        S('aswan', 1, 1, ['tix-philae', 'tix-highdam', 'guide-std'], ['felucca', 'nubian', 'philae-sl', 'abusimbel-day']),
        S('aswan', 1, 0, ['transfer-asw-dep'], [])
      ]),
      cairo4: R(['car-sedan', 'meal-bb'], X, [
        S('cairo', 1, 1, ['transfer-cai-arr', { id: 'hotel-cai-4', n: 3 }], ['khan-dinner', 'nile-dinner']),
        S('giza', 1, 1, ['tix-giza', 'guide-std'], ['tix-khufu', 'camel-giza', 'soundlight']),
        S('giza', 1, 1, ['tix-gem', 'tix-saqqara', 'guide-std'], ['tix-dahshur']),
        S('cairo', 1, 0, ['guide-std', 'transfer-cai-dep'], ['tix-citadel', 'tix-museum', 'late-checkout'])
      ]),
      whitedesert: R(['jeep-desert'], ['insurance'], [
        S('cairo', 1, 0, ['tix-whitedesert'], []),
        S('cairo', 0, 1, ['camp-tent'], ['campfire']),
        S('cairo', 1, 0, [], [])
      ]),
      siwa3: R(['siwa-matrouh'], ['insurance', 'sim-card'], [
        S('siwa', 1, 1, [{ id: 'lodge-siwa', n: 2 }, 'tix-shali', 'guide-siwa'], ['siwa-dates']),
        S('siwa', 1, 1, ['siwa-safari', 'guide-siwa'], ['siwa-stars']),
        S('siwa', 1, 0, [], [])
      ]),
      abusimbel: R([], ['insurance'], [
        S('aswan', 1, 0, ['convoy-abusimbel'], []),
        S('aswan', 0, 0, ['tix-abusimbel', { id: 'guide-std', d: 1 }], [], 'abusimbel'),
        S('aswan', 0, 0, [], ['philae-sl'])
      ]),
      giftun: R([], ['insurance'], [
        S('hurghada', 1, 0, ['boat-giftun'], []),
        S('hurghada', 0, 0, ['tix-giftun'], ['glassboat', 'dive-intro']),
        S('hurghada', 0, 0, [], [])
      ]),
      rasmohammed: R([], ['insurance'], [
        S('sharm', 1, 0, ['dive-boat'], []),
        S('sharm', 0, 0, ['tix-ras'], ['extradive']),
        S('sharm', 0, 0, [], [])
      ]),
      marsa: R([], ['insurance'], [
        S('marsa', 1, 0, ['boat-samadai'], []),
        S('marsa', 0, 0, ['tix-samadai'], ['dugong']),
        S('marsa', 0, 0, [], [])
      ]),
      dahabday: R([], ['insurance'], [
        S('dahab', 1, 0, ['bluehole-day'], []),
        S('dahab', 0, 0, [], ['extradive']),
        S('dahab', 0, 0, [], [])
      ]),
      alexday: R(['car-alex'], ['insurance'], [
        S('cairo', 1, 0, [], []),
        S('alex', 0, 0, ['tix-catacombs', 'tix-qaitbay', 'tix-library', { id: 'guide-std', d: 1 }], ['alex-montaza']),
        S('alex', 0, 0, [], ['alex-seafood'])
      ])
    };
  }
  // How many of an item a trip needs: per traveller, per night, per day, or once.
  function compQty(a, it, pax, days, nights) {
    var n = it && it.n !== undefined && it.n !== null && it.n !== '' ? Number(it.n) : nights, d = it && it.d !== undefined && it.d !== null && it.d !== '' ? Number(it.d) : days;
    var u = a && a.unit;
    if (u === 'person') return pax;
    if (u === 'personnight') return pax * n;
    if (u === 'night') return n;
    if (u === 'personday') return pax * d;
    if (u === 'day') return d;
    return 1;
  }
  function routeOf(db, pid) { var r = db && db.routes ? db.routes[pid] : null; return r && Array.isArray(r.stops) ? r : null; }
  function routeDims(r) {
    var days = 0, nights = 0;
    ((r && r.stops) || []).forEach(function (s) { days += Number(s.days) || 0; nights += Number(s.nights) || 0; });
    return { days: Math.max(1, days), nights: nights };
  }
  // Every item of a route priced for a number of travellers: stop −1 is the whole trip.
  function routeLines(db, pid, pax, route) {
    var r = route || routeOf(db, pid), cat = (db && db.addons) || [], out = [];
    if (!r) return out;
    var D = routeDims(r), P = Math.max(1, pax || 1);
    var one = function (it, si, days, nights) {
      var a = cat.filter(function (x) { return x.id === it.id; })[0];
      if (!a) { out.push({ stop: si, id: it.id, on: !!it.on, missing: true, qty: 0, total: 0, cost: 0 }); return; }
      var q = compQty(a, it, P, days, nights);
      var alts = a.group ? cat.filter(function (x) { return x.group === a.group && x.id !== a.id && x.active !== false; }).length : 0;
      out.push({ stop: si, id: a.id, kind: a.kind, group: a.group || '', on: !!it.on, lock: !!(it.lock !== undefined ? it.lock : a.lock), unit: a.unit, qty: q, price: a.price || 0, unitCost: a.cost || 0,
        total: r2((a.price || 0) * q), cost: r2((a.cost || 0) * q), credit: r2((a.credit !== undefined && a.credit !== null && a.credit !== '' ? Number(a.credit) : (a.cost || 0)) * q), alts: alts, est: !!a.est, active: a.active !== false });
    };
    (r.trip || []).forEach(function (it) { one(it, -1, D.days, D.nights); });
    r.stops.forEach(function (s, si) { (s.items || []).forEach(function (it) { one(it, si, Number(s.days) || 0, Number(s.nights) || 0); }); });
    return out;
  }
  // What the included items are worth and cost, for the whole booking and per traveller.
  function routeSums(db, pid, pax, route) {
    var L = routeLines(db, pid, pax, route).filter(function (l) { return l.on && !l.missing; }), P = Math.max(1, pax || 1);
    var value = L.reduce(function (a, l) { return a + l.total; }, 0), cost = L.reduce(function (a, l) { return a + l.cost; }, 0);
    return { value: r2(value), cost: r2(cost), perValue: r2(value / P), perCost: r2(cost / P), items: L.length, est: L.some(function (l) { return l.est; }) };
  }

  // ---- a traveller's own version of a route (booking page and App) ----
  // The choices travellers make, cz: { rm: {key: 1}, sw: {key: toId}, add: {key: {qty, date}},
  // xn: {stop: nights} }, where key is "<stop>:<item id>" and stop −1 is the whole trip.
  // Included items can be removed unless locked (the traveller gets back the item's credit,
  // else its cost) or swapped within their group (an upgrade costs the price difference; a
  // cheaper option gives back what it saves); optional items can be added (per-traveller ones
  // for some of the group, event nights while seats last); hotel stays can take extra nights.
  function czKey(w, id) { return w + ':' + id; }
  function czCredit(a) { return a.credit !== undefined && a.credit !== null && a.credit !== '' ? Number(a.credit) : (a.cost || 0); }
  function czStay(r, si, cz, byId) {
    var st = r.stops[si], z = cz || {}, rm = z.rm || {}, sw = z.sw || {}, out = null;
    ((st && st.items) || []).forEach(function (it) {
      var a = byId[it.id];
      if (out || !it.on || !a || a.kind !== 'hotel' || rm[czKey(si, it.id)]) return;
      var to = sw[czKey(si, it.id)] ? byId[sw[czKey(si, it.id)]] : null;
      out = to && to.group === a.group && to.active !== false ? to : a;
    });
    return out;
  }
  function routeQuote(db, pid, pax, cz) {
    var r = routeOf(db, pid), cat = (db && db.addons) || [], out = [], P = Math.max(1, pax || 1);
    var z = cz || {}, rm = z.rm || {}, sw = z.sw || {}, add = z.add || {}, xn = z.xn || {};
    if (!r) return { lines: [], addUsd: 0, creditUsd: 0, deltaUsd: 0, cost: 0, n: 0, nights: 0, v: 0 };
    var D = routeDims(r), byId = {}; cat.forEach(function (a) { byId[a.id] = a; });
    // travellers see whole dollars: each change is rounded, its cost kept to the cent
    var push = function (o) { o.total = Math.round(o.total); o.cost = r2(o.cost); out.push(o); };
    var each = function (list, w, days, nights) {
      (list || []).forEach(function (it) {
        var a = byId[it.id], k = czKey(w, it.id);
        if (!a) return;
        var q = compQty(a, it, P, days, nights);
        if (it.on) {
          var locked = !!(it.lock !== undefined ? it.lock : a.lock);
          if (rm[k] && !locked) { push({ w: w, id: a.id, op: 'remove', qty: q, unit: a.unit, total: -czCredit(a) * q, cost: -(a.cost || 0) * q, en: a.en, ar: a.ar, kind: a.kind, group: a.group || '' }); return; }
          var to = sw[k] ? byId[sw[k]] : null;
          if (to && to.id !== a.id && a.group && to.group === a.group && to.active !== false) {
            var q2 = compQty(to, it, P, days, nights), up = (to.price || 0) * q2 - (a.price || 0) * q;
            push({ w: w, id: to.id, from: a.id, op: 'swap', qty: q2, unit: to.unit, total: up >= 0 ? up : -Math.max(0, czCredit(a) * q - (to.cost || 0) * q2),
              cost: (to.cost || 0) * q2 - (a.cost || 0) * q, en: to.en, ar: to.ar, fromEn: a.en, fromAr: a.ar, kind: to.kind, group: to.group });
          }
        } else if (add[k] && a.active !== false) {
          var o = add[k] || {}, perP = a.unit === 'person' || a.unit === 'personday' || a.unit === 'personnight';
          var who = perP ? Math.max(1, Math.min(P, Math.round(Number(o.qty) || P))) : P, qa = compQty(a, it, who, days, nights);
          var date = a.kind === 'event' ? String(o.date || '') : '';
          if (a.kind === 'event') { var ev = (a.events || []).filter(function (e) { return e.d === date; })[0]; if (!ev || (ev.seats || 0) - (ev.sold || 0) < who) return; }
          push({ w: w, id: a.id, op: 'add', qty: qa, who: who, unit: a.unit, total: (a.price || 0) * qa, cost: (a.cost || 0) * qa, en: a.en, ar: a.ar, kind: a.kind, group: a.group || '', date: date });
        }
      });
    };
    each(r.trip, -1, D.days, D.nights);
    var nights = 0;
    r.stops.forEach(function (st, si) {
      each(st.items, si, Number(st.days) || 0, Number(st.nights) || 0);
      var n = Math.max(0, Math.min(7, Math.round(Number(xn[si]) || 0))), stay = n ? czStay(r, si, cz, byId) : null;
      if (stay) {
        var qn = stay.unit === 'night' ? n : (stay.unit === 'booking' ? 1 : P * n);
        push({ w: si, id: stay.id, op: 'night', qty: qn, nights: n, unit: stay.unit, total: (stay.price || 0) * qn, cost: (stay.cost || 0) * qn, en: stay.en, ar: stay.ar, kind: stay.kind, group: stay.group || '' });
        nights += n;
      }
    });
    var addUsd = 0, creditUsd = 0, cost = 0;
    out.forEach(function (l) { if (l.total >= 0) addUsd += l.total; else creditUsd -= l.total; cost += l.cost; });
    return { lines: out, addUsd: r2(addUsd), creditUsd: r2(creditUsd), deltaUsd: r2(addUsd - creditUsd), cost: r2(cost), n: out.length, nights: nights, v: r.v || 1 };
  }
  // Everything a traveller can change on a route, priced for the group: per stop (−1 is the
  // whole trip) the included items (removable or not, the credit, the alternatives with what
  // each changes) and the optional ones (their price, event nights with seats), plus the stay
  // that can take extra nights. The pages add the day text and their own words.
  function routeOffer(db, pid, pax, cz) {
    var r = routeOf(db, pid), cat = (db && db.addons) || [], P = Math.max(1, pax || 1), z = cz || {};
    if (!r) return null;
    var D = routeDims(r), byId = {}; cat.forEach(function (a) { byId[a.id] = a; });
    var q = routeQuote(db, pid, P, z), today = isoDay(now());
    var items = function (list, w, days, nights) {
      return (list || []).map(function (it) {
        var a = byId[it.id];
        if (!a || (!it.on && a.active === false)) return null;
        var k = czKey(w, it.id), qty = compQty(a, it, P, days, nights), locked = !!(it.lock !== undefined ? it.lock : a.lock);
        var o = { key: k, w: w, id: a.id, kind: a.kind, group: a.group || '', en: a.en, ar: a.ar, dEn: a.dEn || '', dAr: a.dAr || '', unit: a.unit, stars: a.stars || 0, on: !!it.on, lock: locked, qty: qty,
          price: a.price || 0, total: Math.round((a.price || 0) * qty), credit: Math.round(czCredit(a) * qty), est: !!a.est };
        if (it.on) {
          o.removed = !locked && !!(z.rm || {})[k];
          var to = (z.sw || {})[k];
          o.alts = a.group ? cat.filter(function (x) { return x.group === a.group && x.active !== false; }).map(function (x) {
            var q2 = compQty(x, it, P, days, nights), up = (x.price || 0) * q2 - (a.price || 0) * qty;
            return { id: x.id, en: x.en, ar: x.ar, dEn: x.dEn || '', dAr: x.dAr || '', stars: x.stars || 0, unit: x.unit, price: x.price || 0, base: x.id === a.id, delta: x.id === a.id ? 0 : Math.round(up >= 0 ? up : -Math.max(0, czCredit(a) * qty - (x.cost || 0) * q2)) };
          }).sort(function (x, y) { return (x.price - y.price) || ((x.stars || 0) - (y.stars || 0)); }) : [];
          o.pick = o.alts.some(function (x) { return x.id === to; }) ? to : a.id;
        } else {
          var own = (z.add || {})[k];
          o.added = !!own;
          o.perP = a.unit === 'person' || a.unit === 'personday' || a.unit === 'personnight';
          o.who = o.perP ? Math.max(1, Math.min(P, Math.round(Number(own && own.qty) || P))) : P;
          o.date = own && own.date ? own.date : '';
          if (a.kind === 'event') o.nights = (a.events || []).filter(function (e) { return e.d >= today; }).map(function (e) { return { d: e.d, left: Math.max(0, (e.seats || 0) - (e.sold || 0)) }; });
          var line = q.lines.filter(function (l) { return l.op === 'add' && l.w === w && l.id === a.id; })[0];
          o.lineTotal = line ? line.total : 0;
        }
        return o;
      }).filter(Boolean);
    };
    return {
      v: r.v || 1, days: D.days, nights: D.nights, quote: q,
      trip: { w: -1, items: items(r.trip, -1, D.days, D.nights) },
      stops: r.stops.map(function (st, si) {
        var stay = czStay(r, si, z, byId), n = Math.max(0, Math.min(7, Math.round(Number((z.xn || {})[si]) || 0)));
        return { w: si, city: st.city, place: st.place || '', days: Number(st.days) || 0, nights: Number(st.nights) || 0, en: st.en || null, ar: st.ar || null,
          items: items(st.items, si, Number(st.days) || 0, Number(st.nights) || 0),
          stay: stay ? { id: stay.id, en: stay.en, ar: stay.ar, unit: stay.unit, price: stay.price || 0, perNight: Math.round((stay.price || 0) * (stay.unit === 'night' || stay.unit === 'booking' ? 1 : P)) } : null, xn: stay ? n : 0 };
      })
    };
  }

  // ---- levels ----
  function isPaidB(b) { return (b.paidUsd || 0) > 0 && b.pay !== 'refunded' && b.pay !== 'failed'; }
  function monthBounds(t) { var d = new Date(t); return [new Date(d.getFullYear(), d.getMonth(), 1).getTime(), new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime()]; }
  // Bookings an agent brought in between two moments that count toward a level.
  function salesIn(db, id, from, to) {
    var list = ((db && db.bookings) || []).filter(function (b) {
      return b.agent === id && !b.commBlock && b.status !== 'cancelled' && isPaidB(b) && b.created >= from && b.created < to;
    }).sort(function (x, y) { return x.created - y.created; });
    return { count: list.length, sales: Math.round(list.reduce(function (a, b) { return a + (b.totalUsd || 0); }, 0)), list: list };
  }
  function tierFor(S, count, sales) {
    var t = S.tiers[0];
    S.tiers.forEach(function (x) {
      if ((!x.count && !x.sales) || (x.count > 0 && count >= x.count) || (x.sales > 0 && sales >= x.sales)) t = x;
    });
    return t;
  }
  // The level is the best of last month and this month so far, so a new month
  // never starts at the bottom.
  function tierInfo(db, id, t) {
    var S = agentSettings(db), mb = monthBounds(t), pb = monthBounds(mb[0] - DAY);
    var cur = salesIn(db, id, mb[0], Math.min(mb[1], t)), prev = salesIn(db, id, pb[0], pb[1]);
    var tc = tierFor(S, cur.count, cur.sales), tp = tierFor(S, prev.count, prev.sales);
    var ic = S.tiers.indexOf(tc), ip = S.tiers.indexOf(tp), idx = Math.max(ic, ip), tier = S.tiers[idx];
    var next = S.tiers[idx + 1] || null, goal = next || tier;
    var needCount = Math.max(0, (goal.count || 0) - cur.count), needSales = Math.max(0, (goal.sales || 0) - cur.sales);
    var pc = goal.count ? cur.count / goal.count : 0, ps = goal.sales ? cur.sales / goal.sales : 0;
    // when this month crossed each level, for the "you moved up" note
    var ups = [];
    S.tiers.forEach(function (x, k) {
      if (k === 0 || k <= ip) return;
      var n = 0, usd = 0;
      cur.list.some(function (b) { n++; usd += b.totalUsd || 0; if ((x.count > 0 && n >= x.count) || (x.sales > 0 && usd >= x.sales)) { ups.push({ tier: x, at: b.created }); return true; } return false; });
    });
    return {
      tier: tier, idx: idx, next: next, goal: goal, top: !next, fromPrev: ip > ic, cur: { count: cur.count, sales: cur.sales }, prev: { count: prev.count, sales: prev.sales },
      needCount: needCount, needSales: needSales, pct: Math.min(1, Math.max(pc, ps)), reached: !next && ic >= idx,
      bonusUp: next ? (Number(next.bonus) || 0) - (Number(tier.bonus) || 0) : 0, monthEnd: mb[1], ups: ups
    };
  }

  // ---- commission terms ----
  function promoHits(S, prof, progId, t) {
    return (S.promos || []).filter(function (p) {
      if (p.on === false || !(t >= p.from && t < p.to)) return false;
      if (p.scope === 'city') return (prof.cities || []).indexOf(p.target) > -1;
      if (p.scope === 'program') return p.target === progId;
      if (p.scope === 'type') return prof.type === p.target || (p.target === 'package' && prof.type === 'route');
      if (p.scope === 'cat') return prof.cat === p.target;
      return true;
    });
  }
  // What an agent earns on a programme booked at moment t: the rule (parts of the
  // package, its class or one flat rate) or the agent's own rate, plus their level,
  // then the best running promotion if it pays more.
  function commTerms(db, ag, progId, days, t) {
    var S = agentSettings(db), prof = progProfile(db, progId, days);
    var o = { v: 2, at: t, mode: S.mode, base: 0, rate: 0, parts: null, cat: prof.cat, tier: 'bronze', bonus: 0, promo: null, custom: false, sub: null };
    if (ag && typeof ag.customRate === 'number' && ag.customRate > 0) { o.mode = 'custom'; o.base = ag.customRate; o.custom = true; }
    else if (prof.net > 0) { o.mode = 'net'; o.net = prof.net; }
    else if (S.mode === 'category') o.base = Number(S.cat[prof.cat]) || 0;
    else if (S.mode === 'flat') o.base = Number(S.defaultRate) || 0;
    else {
      o.parts = COMP_KEYS.map(function (k, i) { return [k, Number(prof.split[i]) || 0, Number(S.comp[k]) || 0]; }).filter(function (p) { return p[1] > 0; });
      o.base = r2(o.parts.reduce(function (a, p) { return a + p[1] * p[2] / 100; }, 0));
    }
    if (ag) {
      var ti = tierInfo(db, ag.id, t);
      o.tier = ti.tier.id;
      if (!o.custom) o.bonus = Number(ti.tier.bonus) || 0;
    }
    var rate = o.base + o.bonus, best = null;
    promoHits(S, prof, progId, t).forEach(function (p) {
      var v = p.kind === 'plus' ? rate + (Number(p.value) || 0) : Math.max(rate, Number(p.value) || 0);
      if (v > rate + 0.001 && (!best || v > best.v)) best = { v: v, p: p };
    });
    if (best) { o.promo = { id: best.p.id, en: best.p.en, ar: best.p.ar, kind: best.p.kind, value: Number(best.p.value) || 0 }; rate = best.v; }
    o.rate = r2(Math.min(50, rate));
    if (o.mode === 'net') { o.rate = 0; o.bonus = 0; o.promo = null; }
    if (ag && ag.parent && S.subOn && Number(S.subRate) > 0) o.sub = { agent: ag.parent, rate: Number(S.subRate) };
    return o;
  }
  // Terms of a booking; bookings from before the rules engine keep their flat rate.
  function commOf(db, b, S) {
    if (b.comm && b.comm.v === 2) return b.comm;
    var ag = agentIn(db, b.agent);
    var rate = typeof b.agentRate === 'number' ? b.agentRate : ((ag && ag.rate) || S.defaultRate);
    return { v: 1, mode: 'legacy', base: rate, rate: rate, bonus: 0, tier: '', promo: null, parts: null, custom: false, sub: null, total: b.totalUsd };
  }

  // ---- commission rows ----
  // Paid in full: when the payments that make up the whole price went through (0 if not yet).
  function isFullB(b) { return (b.paidUsd || 0) >= (b.totalUsd || 0) - 0.5 && (b.totalUsd || 0) > 0 && b.pay === 'paid'; }
  function fullPaidAt(db, b) {
    if (!isFullB(b)) return 0;
    var txs = (db.txs || []).filter(function (x) { return x.booking === b.ref && x.kind === 'payment' && x.status === 'succeeded'; }).sort(function (x, y) { return x.at - y.at; });
    var sum = 0;
    for (var i = 0; i < txs.length; i++) { sum += txs[i].usd || 0; if (sum >= (b.totalUsd || 0) - 0.5) return txs[i].at; }
    return txs.length ? txs[txs.length - 1].at : (b.created || 1);
  }
  // The trip is over: its last day has passed, or the team marked it completed.
  function tripEndAt(b) { var end = parseIso(b.end || b.start) + 9 * 3600000; return b.status === 'completed' && b.completedAt ? Math.min(end, b.completedAt) : end; }
  function bookingPaidAt(db, b) {
    var tx = (db.txs || []).filter(function (x) { return x.booking === b.ref && x.kind === 'payment' && x.status === 'succeeded'; })
      .sort(function (x, y) { return x.at - y.at; })[0];
    return isPaidB(b) ? (tx ? tx.at : b.created) : 0;
  }
  // Cancellation shield: commission is withdrawable once free cancellation has
  // closed (or the trip started/ended, or right after payment: the Admin decides),
  // plus the programme's extra hold.
  function releaseAt(db, S, b, paidAt) {
    // paid_end: due once the traveller has paid in full and the trip has ended (plus any days the Admin adds)
    if (S.release === 'paid_end') return Math.max(tripEndAt(b), fullPaidAt(db, b) || 0) + (Number(S.afterDays) || 0) * DAY;
    var prof = progProfile(db, b.program, b.days);
    var start = parseIso(b.start) - 3 * 3600000, end = parseIso(b.end || b.start) + 9 * 3600000;
    var anchor = S.release === 'paid' ? paidAt : (S.release === 'trip_start' ? start : (S.release === 'trip_end' ? end : start - (prof.cancelH || 0) * 3600000));
    return Math.max(anchor, paidAt || 0) + (prof.holdH || 0) * 3600000;
  }
  function rowStatus(b, paidAt, rel, t, waitFull) {
    if (b.status === 'cancelled' || b.pay === 'refunded') return 'cancelled';
    if (b.commBlock) return 'blocked';
    if (!paidAt || t < paidAt) return 'awaiting';
    if (waitFull) return 'pending';
    if (t >= rel) return 'verified';
    return 'pending';
  }
  function ownRows(db, S, id, t) {
    return (db.bookings || []).filter(function (b) { return b.agent === id; }).map(function (b) {
      var c = commOf(db, b, S), paidAt = bookingPaidAt(db, b), rel = releaseAt(db, S, b, paidAt);
      var waitFull = S.release === 'paid_end' && !isFullB(b);
      var st = rowStatus(b, paidAt, rel, t, waitFull);
      var verifiedAt = st === 'verified' || st === 'paid' ? rel : 0;
      return { kind: 'own', ref: b.ref, booking: b, agent: id, customer: b.customer, program: b.program, start: b.start, end: b.end, total: b.totalUsd || 0,
        // a net price shows as the share of the booking the agent kept
        rate: c.mode === 'net' ? (b.totalUsd ? r2(commNet(db, b, c) / b.totalUsd * 100) : 0) : c.rate, terms: c, usd: c.mode === 'net' ? commNet(db, b, c) : commAt(db, b.totalUsd, b.addonsUsd, c.rate), exUsd: r2(Math.min(b.totalUsd || 0, b.addonsUsd || 0) * exRate(db) / 100), exRate: exRate(db),
        status: st, paidAt: paidAt, releaseAt: rel, verifiedAt: verifiedAt,
        at: b.created, via: b.agentVia || 'link', src: b.agentSrc || '', camp: b.agentCamp || '', coupon: b.agentCoupon || '', block: b.commBlock || '',
        waitFull: waitFull, owed: r2(Math.max(0, (b.totalUsd || 0) - (b.paidUsd || 0))), ended: t >= tripEndAt(b) };
    });
  }
  // A recruiter's share of their recruits' bookings (it never comes out of the recruit's commission).
  function subRows(db, S, id, t) {
    var kids = (db.agents || []).filter(function (a) { return a.parent === id; }).map(function (a) { return a.id; });
    if (!kids.length) return [];
    return (db.bookings || []).filter(function (b) { return kids.indexOf(b.agent) > -1; }).map(function (b) {
      var c = commOf(db, b, S);
      var sr = c.sub && c.sub.agent === id ? c.sub.rate : (c.v === 1 && S.subOn ? Number(S.subRate) || 0 : 0);
      if (!(sr > 0)) return null;
      var paidAt = bookingPaidAt(db, b), rel = releaseAt(db, S, b, paidAt), waitFull = S.release === 'paid_end' && !isFullB(b), st = rowStatus(b, paidAt, rel, t, waitFull);
      return { kind: 'sub', ref: b.ref, booking: b, agent: id, recruit: b.agent, customer: b.customer, program: b.program, start: b.start, end: b.end, total: b.totalUsd || 0,
        rate: sr, terms: c, usd: r2((b.totalUsd || 0) * sr / 100), status: st, paidAt: paidAt, releaseAt: rel, verifiedAt: st === 'verified' ? Math.min(rel, parseIso(b.start)) : 0,
        at: b.created, via: 'team', src: '', camp: '', coupon: '', block: b.commBlock || '', waitFull: waitFull, owed: r2(Math.max(0, (b.totalUsd || 0) - (b.paidUsd || 0))), ended: t >= tripEndAt(b) };
    }).filter(Boolean);
  }
  function payoutsOf(db, id) { return ((db && db.payouts) || []).filter(function (p) { return p.agent === id; }).sort(function (x, y) { return y.at - x.at; }); }
  function sumPays(list, sts) { return r2(list.filter(function (p) { return sts.indexOf(p.status) > -1; }).reduce(function (a, p) { return a + (p.usd || 0); }, 0)); }
  // Every commission line of an agent (their own bookings, then their team's), newest
  // first. Money already paid out covers the oldest withdrawable lines first.
  function agentRows(db, id, t) {
    var S = agentSettings(db);
    var rows = ownRows(db, S, id, t).concat(subRows(db, S, id, t));
    var paid = sumPays(payoutsOf(db, id), ['paid']);
    rows.filter(function (r) { return r.status === 'verified'; }).sort(function (x, y) { return (x.verifiedAt - y.verifiedAt) || (x.ref < y.ref ? -1 : 1); }).forEach(function (r) {
      if (paid + 0.004 >= r.usd) { paid = r2(paid - r.usd); r.status = 'paid'; }
      else { r.paidPart = paid; paid = 0; }
    });
    return rows.sort(function (x, y) { return (y.at - x.at) || (x.kind === 'own' ? -1 : 1); });
  }
  function clickTotals(db, id, from, to) {
    var c = ((db && db.affClicks) || {})[id], o = { total: 0, unique: 0, bots: 0 };
    if (!c || !c.d) return o;
    Object.keys(c.d).forEach(function (k) {
      if (from || to) { var tk = parseIso(k); if ((from && tk < from) || (to && tk >= to)) return; }
      var v = c.d[k] || [];
      o.total += v[0] || 0; o.unique += v[1] || 0; o.bots += v[2] || 0;
    });
    return o;
  }
  // Balances. Pending: paid trips still inside their hold. Withdrawable: verified
  // commission minus what was paid out or asked for.
  function agentMoney(db, id, t) {
    var rows = agentRows(db, id, t), pays = payoutsOf(db, id);
    var sum = function (f) { return r2(rows.filter(f).reduce(function (a, r) { return a + r.usd; }, 0)); };
    var pending = sum(function (r) { return r.status === 'pending'; }), verified = sum(function (r) { return r.status === 'verified'; });
    var paidRows = sum(function (r) { return r.status === 'paid'; }), released = r2(verified + paidRows);
    var paidOut = sumPays(pays, ['paid']), reserved = sumPays(pays, ['pending', 'approved', 'processing']);
    var own = rows.filter(function (r) { return r.kind === 'own'; });
    var conv = own.filter(function (r) { return r.status === 'pending' || r.status === 'verified' || r.status === 'paid'; }).length;
    var ck = clickTotals(db, id);
    var ag = agentIn(db, id);
    if (!ck.total && ag && ag.clicks) { ck.total = ag.clicks; ck.unique = Math.round(ag.clicks * 0.82); }
    return {
      rows: rows, payouts: pays, pending: pending, verified: verified, paidRows: paidRows, released: released, earned: released,
      paidOut: paidOut, reserved: reserved, available: r2(released - paidOut - reserved), total: r2(pending + released),
      cancelled: sum(function (r) { return r.status === 'cancelled'; }), blocked: sum(function (r) { return r.status === 'blocked'; }),
      awaiting: own.filter(function (r) { return r.status === 'awaiting'; }).length, awaitingUsd: sum(function (r) { return r.status === 'awaiting'; }),
      conversions: conv, confirmed: conv, clicks: ck.total, unique: ck.unique, bots: ck.bots,
      convRate: ck.unique ? r2(conv / ck.unique * 100) : 0,
      subUsd: sum(function (r) { return r.kind === 'sub' && r.status !== 'cancelled' && r.status !== 'blocked' && r.status !== 'awaiting'; }),
      sales: Math.round(own.filter(function (r) { return r.status === 'pending' || r.status === 'verified' || r.status === 'paid'; }).reduce(function (a, r) { return a + r.total; }, 0))
    };
  }
  // Clicks and bookings per day (last 14), week (last 8) or month (last 6), oldest first.
  function agentSeries(db, id, t, mode) {
    var S = agentSettings(db), c = ((db.affClicks || {})[id]) || { d: {} };
    var own = ownRows(db, S, id, t).filter(function (r) { return r.status === 'pending' || r.status === 'verified'; });
    var out = [], i, day0 = parseIso(isoDay(t)) - DAY / 2;
    var bucket = function (from, to, en, ar) {
      var clicks = 0, uniq = 0;
      for (var x = from + DAY / 2; x < to; x += DAY) { var v = c.d[isoDay(x)]; if (v) { clicks += v[0] || 0; uniq += v[1] || 0; } }
      var inR = own.filter(function (r) { return r.at >= from && r.at < to; });
      out.push({ from: from, to: to, en: en, ar: ar, clicks: clicks, unique: uniq, count: inR.length, bookings: inR.length, usd: r2(inR.reduce(function (a, r) { return a + r.usd; }, 0)) });
    };
    if (mode === 'days') {
      for (i = 13; i >= 0; i--) { var f = day0 - i * DAY; bucket(f, f + DAY, fmtDate(isoDay(f + DAY / 2), 'en').replace(/ \d{4}$/, ''), fmtDate(isoDay(f + DAY / 2), 'ar').replace(/ [٠-٩]{4}$/, '')); }
      return out;
    }
    if (mode === 'weeks') {
      for (i = 7; i >= 0; i--) { var to = day0 + DAY - i * 7 * DAY, from = to - 7 * DAY; bucket(from, to, fmtDate(isoDay(from + DAY / 2), 'en').replace(/ \d{4}$/, ''), fmtDate(isoDay(from + DAY / 2), 'ar').replace(/ [٠-٩]{4}$/, '')); }
      return out;
    }
    var d = new Date(t);
    for (i = 5; i >= 0; i--) {
      var m0 = new Date(d.getFullYear(), d.getMonth() - i, 1).getTime(), m1 = new Date(d.getFullYear(), d.getMonth() - i + 1, 1).getTime();
      bucket(m0, m1, MONTHS_EN[new Date(m0).getMonth()].slice(0, 3), MONTHS_AR[new Date(m0).getMonth()]);
    }
    return out;
  }
  // Where an agent's visitors come from, and what each source and campaign sold.
  function agentTraffic(db, id, t) {
    var c = ((db.affClicks || {})[id]) || {};
    var rows = ownRows(db, agentSettings(db), id, t).filter(function (r) { return r.status === 'pending' || r.status === 'verified'; });
    var S2 = agentRows(db, id, t).filter(function (r) { return r.kind === 'own' && (r.status === 'pending' || r.status === 'verified' || r.status === 'paid'); });
    var list = function (m, key) {
      return Object.keys(m || {}).map(function (k) {
        var hit = key ? S2.filter(function (r) { return (r[key] || '') === k; }) : [];
        return { k: k, n: m[k], bookings: hit.length, usd: r2(hit.reduce(function (a, r) { return a + r.usd; }, 0)) };
      }).sort(function (a, b) { return b.n - a.n; });
    };
    var tot = clickTotals(db, id);
    return { src: list(c.src, 'src'), cc: list(c.cc), dev: c.dev || {}, camp: list(c.camp, 'camp'), pages: list(c.pg), total: tot.total, unique: tot.unique, bots: tot.bots, rows: rows.length };
  }
  // The agents an agent brought into the programme, with what they sold and the share it pays.
  function agentTeam(db, id, t) {
    var mine = agentRows(db, id, t).filter(function (r) { return r.kind === 'sub'; });
    return (db.agents || []).filter(function (a) { return a.parent === id; }).map(function (a) {
      var rs = mine.filter(function (r) { return r.recruit === a.id; });
      var live = rs.filter(function (r) { return r.status === 'pending' || r.status === 'verified' || r.status === 'paid'; });
      return { agent: a, bookings: live.length, sales: Math.round(live.reduce(function (x, r) { return x + r.total; }, 0)), usd: r2(live.reduce(function (x, r) { return x + r.usd; }, 0)),
        pending: r2(rs.filter(function (r) { return r.status === 'pending'; }).reduce(function (x, r) { return x + r.usd; }, 0)) };
    });
  }

  // ---- notifications ----
  function affNote(d, to, kind, en, ar, t, extra) {
    var n = Object.assign({ id: 'an' + Math.round(t).toString(36) + Math.floor(Math.random() * 46656).toString(36), at: t, to: to, kind: kind, en: en, ar: ar || en }, extra || {});
    d.affNotes = [n].concat(d.affNotes || []).slice(0, 300);
    return n;
  }
  function usd0(n) { var v = r2(n); return '$' + v.toLocaleString('en-US', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }); }
  // What an agent is told: notes kept in the data plus commission that became
  // withdrawable and levels reached, worked out from the bookings.
  function agentNotes(db, id, t) {
    var ag = agentIn(db, id);
    if (!ag) return [];
    var ti = tierInfo(db, id, t);
    var stored = (db.affNotes || []).filter(function (n) { return n.at <= t + 60000 && (n.to === id || (n.to === '*' && (!n.tier || n.tier === ti.tier.id) && n.at >= (ag.approvedAt || ag.joined || 0))); });
    var derived = agentRows(db, id, t).filter(function (r) { return r.kind === 'own' && (r.status === 'verified' || r.status === 'paid') && r.verifiedAt && r.verifiedAt <= t && r.verifiedAt > t - 75 * DAY; }).map(function (r) {
      return { id: 'v-' + r.ref, at: r.verifiedAt, to: id, kind: 'verified', ref: r.ref,
        en: ['Commission verified · ' + usd0(r.usd), r.ref + ' can now be withdrawn.'], ar: ['تم تأكيد العمولة · ' + usd0(r.usd), 'يمكنك الآن سحب عمولة ' + r.ref + '.'] };
    });
    ti.ups.forEach(function (u) {
      if (u.at > t) return;
      derived.push({ id: 'tier-' + u.tier.id + '-' + isoDay(u.at), at: u.at, to: id, kind: 'tier',
        en: ['You reached ' + u.tier.en, 'Your commission is now ' + (u.tier.bonus ? '+' + u.tier.bonus + ' points' : 'at the base rate') + ' on new bookings.'],
        ar: ['وصلت إلى المستوى ' + u.tier.ar, 'عمولتك الآن ' + (u.tier.bonus ? '+' + arNum(u.tier.bonus) + ' نقطة' : 'بالنسبة الأساسية') + ' على الحجوزات الجديدة.'] });
    });
    return stored.concat(derived).sort(function (a, b) { return b.at - a.at; }).slice(0, 80);
  }

  // ---- the Admin's view of everyone ----
  function affSummary(db, t) {
    var S = agentSettings(db), list = db.agents || [], by = {}, progs = {}, src = {}, cc = {}, dev = {};
    list.forEach(function (a) { by[a.id] = { agent: a, money: agentMoney(db, a.id, t), tier: tierInfo(db, a.id, t) }; });
    var all = [];
    list.forEach(function (a) { by[a.id].money.rows.forEach(function (r) { if (r.kind === 'own') all.push(r); }); });
    var live = all.filter(function (r) { return r.status === 'pending' || r.status === 'verified' || r.status === 'paid'; });
    live.forEach(function (r) { var p = progs[r.program] || (progs[r.program] = { id: r.program, n: 0, sales: 0, usd: 0 }); p.n++; p.sales += r.total; p.usd += r.usd; });
    list.forEach(function (a) {
      var c = (db.affClicks || {})[a.id] || {};
      ['src', 'cc', 'dev'].forEach(function (k, i) { var dst = [src, cc, dev][i]; Object.keys(c[k] || {}).forEach(function (x) { dst[x] = (dst[x] || 0) + c[k][x]; }); });
    });
    var top = function (m) { return Object.keys(m).map(function (k) { return { k: k, n: m[k] }; }).sort(function (a, b) { return b.n - a.n; }); };
    var sum = function (f) { return r2(list.reduce(function (acc, a) { return acc + f(by[a.id].money, a); }, 0)); };
    return {
      settings: S, by: by, rows: all, live: live,
      top: list.filter(function (a) { return a.status === 'active' || a.status === 'suspended'; }).map(function (a) { return by[a.id]; })
        .sort(function (x, y) { return y.money.sales - x.money.sales; }),
      progs: Object.keys(progs).map(function (k) { var p = progs[k]; p.sales = Math.round(p.sales); p.usd = r2(p.usd); return p; }).sort(function (a, b) { return b.sales - a.sales; }),
      src: top(src), cc: top(cc), dev: dev,
      owed: sum(function (m) { return Math.max(0, m.released - m.paidOut); }), pending: sum(function (m) { return m.pending; }),
      available: sum(function (m) { return Math.max(0, m.available); }), paidOut: sum(function (m) { return m.paidOut; }),
      clicks: list.reduce(function (acc, a) { return acc + by[a.id].money.clicks; }, 0), unique: list.reduce(function (acc, a) { return acc + by[a.id].money.unique; }, 0),
      conversions: list.reduce(function (acc, a) { return acc + by[a.id].money.conversions; }, 0),
      sales: Math.round(live.reduce(function (a, r) { return a + r.total; }, 0)), commission: r2(live.reduce(function (a, r) { return a + r.usd; }, 0))
    };
  }

  // ---- money out ----
  // "Banque Misr · EG38…0002", "hana@instapay", "PayPal payments@…", "Cash · Cairo office".
  var OFFICES = { cairo: ['Cairo office, Zamalek', 'مكتب القاهرة، الزمالك'], hurghada: ['Hurghada office, Sheraton Rd', 'مكتب الغردقة، طريق الشيراتون'], luxor: ['Luxor office, Corniche', 'مكتب الأقصر، الكورنيش'] };
  function payoutTo(p, lang) {
    p = p || {};
    if (p.method === 'bank') return [p.bank, p.iban ? p.iban.slice(0, 4) + '…' + p.iban.slice(-4) : ''].filter(Boolean).join(' · ');
    if (p.method === 'paypal') return p.paypal || '';
    if (p.method === 'instapay') return p.ipa || '';
    if (p.method === 'wallet') return p.wallet || '';
    if (p.method === 'cash') { var o = OFFICES[p.office] || OFFICES.cairo; return (lang === 'ar' ? o[1] : o[0]) + (p.cname ? ' · ' + p.cname : ''); }
    return '';
  }
  function fxRate(db, cur) { if (!cur || cur === 'USD') return 1; return Number(agentSettings(db).fx[cur]) || 1; }
  function toCur(db, usd, cur) { return r2((usd || 0) * fxRate(db, cur)); }
  function nextPayoutId(d) {
    var nums = (d.payouts || []).map(function (p) { return Number(String(p.id).replace(/\D/g, '')) || 0; });
    return 'PO-' + (Math.max.apply(null, nums.concat([400])) + 1);
  }
  function nextInvoice(d, t) {
    d.affInvSeq = (d.affInvSeq || 40) + 1;
    return 'INV-' + new Date(t).getFullYear() + '-' + String(d.affInvSeq).padStart(4, '0');
  }
  var ops = {
    // An agent asks to be paid.
    request: function (d, id, usd, method, t) {
      var a = agentIn(d, id);
      if (!a) return null;
      var cur = a.cur || 'USD', fx = fxRate(d, cur);
      var rec = { id: nextPayoutId(d), agent: id, usd: r2(usd), method: method, to: payoutTo(Object.assign({}, a.payout, { method: method })), status: 'pending',
        at: t, decidedAt: 0, paidAt: 0, reason: '', ref: '', batch: '', cur: cur, fx: fx, local: r2(usd * fx), inv: '' };
      d.payouts = [rec].concat(d.payouts || []);
      return rec;
    },
    approve: function (d, ids, t) {
      (d.payouts || []).forEach(function (p) {
        if (ids.indexOf(p.id) < 0 || p.status !== 'pending') return;
        p.status = 'approved'; p.decidedAt = t;
        affNote(d, p.agent, 'payout', ['Withdrawal approved · ' + usd0(p.usd), p.id + ' goes out with the next payment run.'], ['تمت الموافقة على السحب · ' + usd0(p.usd), 'سيُحوَّل ' + p.id + ' مع دفعة التحويلات القادمة.'], t);
      });
    },
    reject: function (d, ids, reason, t) {
      (d.payouts || []).forEach(function (p) {
        if (ids.indexOf(p.id) < 0 || ['pending', 'approved', 'processing'].indexOf(p.status) < 0) return;
        p.status = 'rejected'; p.decidedAt = t; p.reason = String(reason || '').slice(0, 300); p.batch = '';
        affNote(d, p.agent, 'payout', ['Withdrawal not approved · ' + usd0(p.usd), p.reason || p.id], ['لم تتم الموافقة على السحب · ' + usd0(p.usd), p.reason || p.id], t);
      });
    },
    // Approved withdrawals grouped into one payment run (exported for the bank).
    batch: function (d, ids, t) {
      var pick = (d.payouts || []).filter(function (p) { return ids.indexOf(p.id) > -1 && p.status === 'approved'; });
      if (!pick.length) return null;
      var dt = new Date(t), n = (d.payBatches || []).length + 1;
      var id = 'PB-' + String(dt.getFullYear()).slice(2) + String(dt.getMonth() + 1).padStart(2, '0') + String(dt.getDate()).padStart(2, '0') + '-' + n;
      pick.forEach(function (p) {
        p.status = 'processing'; p.batch = id;
        affNote(d, p.agent, 'payout', ['Payment on its way · ' + usd0(p.usd), p.id + ' is in payment run ' + id + '.'], ['الدفعة في الطريق · ' + usd0(p.usd), p.id + ' ضمن دفعة التحويلات ' + id + '.'], t);
      });
      var b = { id: id, at: t, ids: pick.map(function (p) { return p.id; }), usd: r2(pick.reduce(function (a, p) { return a + p.usd; }, 0)), status: 'processing', paidAt: 0, exported: 0 };
      d.payBatches = [b].concat(d.payBatches || []);
      return b;
    },
    // Money sent: the payout is paid and gets its invoice number.
    paid: function (d, ids, t, refs) {
      var done = [];
      (d.payouts || []).filter(function (p) { return ids.indexOf(p.id) > -1 && ['approved', 'processing', 'pending'].indexOf(p.status) > -1; })
        .sort(function (x, y) { return x.at - y.at; }).forEach(function (p) {
          p.status = 'paid'; p.paidAt = t; p.decidedAt = p.decidedAt || t;
          p.ref = (refs && refs[p.id]) || p.ref || ('TRF-' + String(100000 + Math.floor(Math.random() * 899999)));
          p.fx = fxRate(d, p.cur || 'USD'); p.local = r2(p.usd * p.fx);
          p.inv = nextInvoice(d, t);
          affNote(d, p.agent, 'payout', ['Payout paid · ' + usd0(p.usd), 'Invoice ' + p.inv + ' is ready in your wallet.'], ['تم تحويل الدفعة · ' + usd0(p.usd), 'الفاتورة ' + p.inv + ' جاهزة في محفظتك.'], t);
          done.push(p.id);
        });
      (d.payBatches || []).forEach(function (b) {
        if (b.status === 'paid') return;
        var left = (d.payouts || []).filter(function (p) { return b.ids.indexOf(p.id) > -1 && p.status === 'processing'; });
        if (!left.length && b.ids.some(function (x) { return done.indexOf(x) > -1; })) { b.status = 'paid'; b.paidAt = t; }
      });
      return done;
    },
    // Active, frozen (suspended), blocked, rejected.
    setStatus: function (d, id, status, reason, t, by) {
      var a = agentIn(d, id);
      if (!a) return;
      var was = a.status;
      a.status = status;
      if (status === 'active') { a.freeze = null; a.approvedAt = a.approvedAt || t; }
      else if (status === 'suspended' || status === 'blocked') a.freeze = { by: by || 'admin', at: t, reason: String(reason || '') };
      if (was !== status) {
        var en = { active: ['Your account is active', 'Your links and codes work again.'], suspended: ['Your account is paused', reason || 'Our team is reviewing your account.'], blocked: ['Your account is closed', reason || 'It breaks the programme terms.'] }[status];
        var ar = { active: ['حسابك نشط', 'روابطك وأكوادك تعمل من جديد.'], suspended: ['تم إيقاف حسابك مؤقتًا', reason || 'فريقنا يراجع حسابك.'], blocked: ['تم إغلاق حسابك', reason || 'لمخالفته شروط البرنامج.'] }[status];
        if (en) affNote(d, id, 'account', en, ar, t);
      }
    },
    broadcast: function (d, o, t) {
      var b = { id: 'AB-' + ((d.affBroadcasts || []).length + 1), at: t, aud: o.aud || 'all', en: o.en, ar: o.ar || o.en, by: o.by || 's1' };
      var reach = (d.agents || []).filter(function (a) { return a.status === 'active' && (b.aud === 'all' || tierInfo(d, a.id, t).tier.id === b.aud); }).length;
      b.reach = reach;
      d.affBroadcasts = [b].concat(d.affBroadcasts || []).slice(0, 100);
      affNote(d, '*', 'news', [o.en.title, o.en.body], [(o.ar || o.en).title, (o.ar || o.en).body], t, b.aud !== 'all' ? { tier: b.aud } : null);
      return b;
    },
    notify: affNote,
    fraud: fraudAlert
  };

  // ---- fraud ----
  function fraudAlert(d, id, kind, score, detail, t) {
    var S = agentSettings(d), a = agentIn(d, id);
    var f = (d.fraud || []).filter(function (x) { return x.agent === id && x.kind === kind && x.status === 'open' && t - x.at < 6 * 3600000; })[0];
    if (f) {
      // the same burst keeps going: one alert, its score climbing
      f.score = Math.min(99, Math.max(f.score, Math.round(score))); f.n = (f.n || 1) + 1; f.detail = detail || f.detail;
    } else {
      f = { id: 'FR-' + String(((d.fraud || []).length + 1)).padStart(3, '0'), at: t, agent: id, kind: kind, score: Math.min(99, Math.round(score)), n: 1, detail: detail || {}, status: 'open', action: '' };
      d.fraud = [f].concat(d.fraud || []).slice(0, 200);
    }
    if (a && a.status === 'active' && S.fraud.autoFreeze && f.score >= S.fraud.freezeScore && kind !== 'self' && !f.action) {
      ops.setStatus(d, id, 'suspended', 'Unusual click activity is being reviewed.', t, 'system');
      f.action = 'frozen';
    }
    return f;
  }

  // ---- tracking: who opened a link, from where ----
  var TZ_CC = (function () {
    var o = {};
    ('Africa/Cairo:EG Europe/London:GB Europe/Dublin:IE Europe/Paris:FR Europe/Berlin:DE Europe/Rome:IT Europe/Madrid:ES Europe/Amsterdam:NL Europe/Brussels:BE ' +
      'Europe/Zurich:CH Europe/Vienna:AT Europe/Stockholm:SE Europe/Oslo:NO Europe/Copenhagen:DK Europe/Helsinki:FI Europe/Warsaw:PL Europe/Prague:CZ Europe/Budapest:HU ' +
      'Europe/Lisbon:PT Europe/Athens:GR Europe/Istanbul:TR Europe/Moscow:RU Europe/Kiev:UA Europe/Kyiv:UA Europe/Bucharest:RO Europe/Sofia:BG Europe/Belgrade:RS ' +
      'Europe/Zagreb:HR Asia/Riyadh:SA Asia/Dubai:AE Asia/Kuwait:KW Asia/Qatar:QA Asia/Bahrain:BH Asia/Muscat:OM Asia/Amman:JO Asia/Beirut:LB Asia/Baghdad:IQ ' +
      'Asia/Damascus:SY Asia/Jerusalem:IL Asia/Gaza:PS Asia/Hebron:PS Asia/Tehran:IR Asia/Karachi:PK Asia/Kolkata:IN Asia/Calcutta:IN Asia/Dhaka:BD Asia/Shanghai:CN ' +
      'Asia/Hong_Kong:HK Asia/Tokyo:JP Asia/Seoul:KR Asia/Singapore:SG Asia/Kuala_Lumpur:MY Asia/Jakarta:ID Asia/Manila:PH Asia/Bangkok:TH Asia/Ho_Chi_Minh:VN ' +
      'Asia/Taipei:TW Australia/Sydney:AU Australia/Melbourne:AU Australia/Perth:AU Australia/Brisbane:AU Pacific/Auckland:NZ America/New_York:US America/Chicago:US ' +
      'America/Denver:US America/Los_Angeles:US America/Phoenix:US America/Anchorage:US Pacific/Honolulu:US America/Toronto:CA America/Vancouver:CA America/Montreal:CA ' +
      'America/Mexico_City:MX America/Sao_Paulo:BR America/Argentina/Buenos_Aires:AR America/Bogota:CO America/Lima:PE America/Santiago:CL Africa/Casablanca:MA ' +
      'Africa/Algiers:DZ Africa/Tunis:TN Africa/Tripoli:LY Africa/Khartoum:SD Africa/Lagos:NG Africa/Nairobi:KE Africa/Johannesburg:ZA Africa/Addis_Ababa:ET ' +
      'Africa/Accra:GH Asia/Yerevan:AM Asia/Baku:AZ Asia/Tbilisi:GE Asia/Tashkent:UZ Asia/Almaty:KZ').split(' ').forEach(function (x) { var p = x.split(':'); o[p[0]] = p[1]; });
    return o;
  })();
  var LANG_CC = { ar: 'EG', en: 'GB', de: 'DE', fr: 'FR', it: 'IT', es: 'ES', ja: 'JP', ko: 'KR', nl: 'NL', pt: 'PT', ru: 'RU', tr: 'TR', zh: 'CN' };
  function strHash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
  // Signals about this browser. There is no server here, so the time zone stands in
  // for the visitor's country and a device fingerprint stands in for the IP address.
  function clickSignals() {
    var n = window.navigator || {}, ua = String(n.userAgent || '');
    var vid = rget('tp-vid');
    if (!vid) { vid = 'v' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); rset('tp-vid', vid); }
    var tz = '';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    var scr = window.screen ? window.screen.width + 'x' + window.screen.height : '';
    var lang = String(n.language || '');
    var reg = (/-([A-Za-z]{2})$/.exec(lang) || [])[1];
    var bot = !!n.webdriver || /bot|crawl|spider|slurp|headless|phantom|puppeteer|playwright|selenium|lighthouse/i.test(ua) || (n.languages && n.languages.length === 0);
    return {
      vid: vid, fp: strHash([ua, lang, tz, scr, n.platform || '', n.hardwareConcurrency || ''].join('|')), bot: bot,
      dev: /iPad|Tablet/i.test(ua) ? 't' : (/Mobi|Android|iPhone|iPod/i.test(ua) ? 'm' : 'd'),
      cc: TZ_CC[tz] || (reg ? reg.toUpperCase() : '') || LANG_CC[lang.slice(0, 2).toLowerCase()] || '', tz: tz
    };
  }
  var SEENKEY = 'tp-aff-seen-v1', DEVKEY = 'tp-agent-devs-v1';
  function localJson(k) { try { return JSON.parse(rget(k) || 'null') || {}; } catch (e) { return {}; } }
  // An agent who signed in to the portal here: their own clicks and bookings from this browser don't count.
  function markDevice(id) { var m = localJson(DEVKEY); m[id] = Date.now(); rset(DEVKEY, JSON.stringify(m)); }
  function isAgentDevice(id) {
    var m = localJson(DEVKEY);
    if (m[id] && Date.now() - m[id] < 180 * DAY) return true;
    try { var me = JSON.parse(rget('tp-agent-me') || 'null'); return !!(me && me.id === id); } catch (e) { return false; }
  }
  // The referral this browser carries: { code, at, via, src, camp, med, page }.
  var RKEY = 'tp-agent-ref-v1';
  function readRef() { try { return JSON.parse(rget(RKEY) || 'null'); } catch (e) { return null; } }
  function setRef(code, via, info) {
    info = info || {};
    rset(RKEY, JSON.stringify({ code: up(code), at: Date.now(), via: via || 'link', src: info.src || '', camp: info.camp || '', med: info.med || '', page: info.page || '' }));
    emit(false);
  }
  function clearRef() { rdel(RKEY); emit(false); }
  // The agent this browser came through, while the attribution window lasts.
  function refNow() {
    var r = readRef(), db = load();
    if (!r || !r.code || !db) return null;
    var S = agentSettings(db);
    if (Date.now() - (r.at || 0) > S.windowDays * DAY) return null;
    var h = codeLookup(db, r.code);
    if (!h) return null;
    var ag = h.agent;
    return { code: h.coupon ? up(h.coupon.code) : ag.code, agentCode: ag.code, coupon: !!h.coupon, agent: ag.id, name: ag.company || ag.name, person: ag.name, company: ag.company || '', photo: ag.photo || '', via: r.via || 'link', at: r.at,
      pct: h.pct, src: r.src || '', camp: r.camp || '', page: r.page || '', days: Math.max(0, Math.ceil((r.at + S.windowDays * DAY - Date.now()) / DAY)) };
  }
  function normSrc(v) {
    var s = String(v || '').toLowerCase().replace(/[^a-z0-9_-]/g, '');
    var alias = { fb: 'facebook', ig: 'instagram', insta: 'instagram', wa: 'whatsapp', tt: 'tiktok', yt: 'youtube', tw: 'x', twitter: 'x', mail: 'email', newsletter: 'email', web: 'website', site: 'website', qr: 'qr' };
    return alias[s] || s || 'direct';
  }
  // Someone opened an agent's link: remember it here (the cookie) and count the click.
  function visitRef(code, info) {
    var c = up(code);
    if (!/^[A-Z0-9_-]{2,24}$/.test(c)) return Promise.resolve(null);
    info = info || {};
    var sig = clickSignals();
    var src = normSrc(info.src), camp = String(info.camp || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40), page = String(info.page || '').slice(0, 40);
    var prev = readRef(), db0 = load(), S0 = db0 ? agentSettings(db0) : AGENT_DEFAULTS;
    var keepPrev = prev && prev.code && prev.code !== c && S0.attribution === 'first' && Date.now() - (prev.at || 0) < S0.windowDays * DAY;
    if (!keepPrev) setRef(c, 'link', { src: src, camp: camp, med: info.med || '', page: page });
    return ready().then(function () {
      var h = codeLookup(load(), c);
      if (!h) return null;
      var id = h.agent.id;
      return update(function (d) { recordClick(d, id, { src: src, camp: camp, page: page }, sig, now()); return id; });
    });
  }
  function bump(m, k) { if (k) m[k] = (m[k] || 0) + 1; }
  function recordClick(d, id, info, sig, t) {
    var S = agentSettings(d), F = S.fraud, a = agentIn(d, id), day = isoDay(t);
    d.affClicks = d.affClicks || {};
    var c = d.affClicks[id] || (d.affClicks[id] = { d: {}, src: {}, cc: {}, dev: {}, camp: {}, pg: {} });
    ['d', 'src', 'cc', 'dev', 'camp', 'pg'].forEach(function (k) { c[k] = c[k] || {}; });
    var seen = localJson(SEENKEY), mine = (seen[id] || []).filter(function (x) { return Date.now() - x < Math.max(F.dedupeHours, 1) * 3600000; });
    var lastHour = mine.filter(function (x) { return Date.now() - x < 3600000; }).length;
    var unique = !mine.length, self = isAgentDevice(id), fast = lastHour >= F.maxPerHour;
    mine.push(Date.now());
    seen[id] = mine.slice(-200);
    rset(SEENKEY, JSON.stringify(seen));
    var flags = [];
    if (sig.bot) flags.push('bot');
    if (!unique) flags.push('dup');
    if (fast) flags.push('velocity');
    if (self) flags.push('self');
    var row = c.d[day] || (c.d[day] = [0, 0, 0]);
    var counted = !sig.bot && !self && !fast;
    if (counted) {
      row[0]++;
      if (unique) row[1]++;
      bump(c.src, info.src || 'direct'); bump(c.cc, sig.cc || 'ZZ'); bump(c.dev, sig.dev); bump(c.camp, info.camp); bump(c.pg, info.page || 'home');
      if (a) a.clicks = (a.clicks || 0) + 1;
    } else row[2]++;
    var days = Object.keys(c.d).sort();
    while (days.length > 200) delete c.d[days.shift()];
    d.affEvents = [{ at: t, ag: id, src: info.src || 'direct', cc: sig.cc || '', dev: sig.dev, u: unique ? 1 : 0, f: flags.join(','), v: sig.fp.slice(0, 6), camp: info.camp || '', page: info.page || '' }]
      .concat(d.affEvents || []).slice(0, 300);
    if (counted) {
      // One live note per ten minutes, with the count.
      var last = (d.affNotes || []).filter(function (n) { return n.to === id && n.kind === 'click'; })[0];
      if (last && t - last.at < 10 * 60000) {
        last.n = (last.n || 1) + 1; last.at = t;
        last.srcs = last.srcs || [];
        if (last.srcs.indexOf(info.src || 'direct') < 0) last.srcs.push(info.src || 'direct');
      } else affNote(d, id, 'click', null, null, t, { n: 1, srcs: [info.src || 'direct'], cc: sig.cc || '' });
    }
    // Bursts from robots or one device: the Admin hears about it, and very likely fraud pauses the account.
    if (sig.bot || fast) {
      var hour = (d.affEvents || []).filter(function (e) { return e.ag === id && t - e.at < 3600000 && /bot|velocity/.test(e.f); }).length;
      if (hour >= 10) fraudAlert(d, id, sig.bot ? 'bot' : 'velocity', 50 + hour, { clicks: hour, minutes: 60, device: sig.fp.slice(0, 6) }, t);
    }
  }
  // Cross-device: once a visitor who came through a link signs in or books, the
  // referral is kept on their account, so a booking from another device still counts.
  function linkIdentity(customerId) {
    var r = refNow();
    if (!r || !customerId) return;
    ready().then(function () {
      var cu = customerById(load(), customerId);
      var S = agentSettings(load());
      if (!cu) return;
      if (cu.ref && cu.ref.agent === r.agent && cu.ref.at === r.at) return;
      if (cu.ref && S.attribution === 'first' && Date.now() - (cu.ref.at || 0) < S.windowDays * DAY && cu.ref.agent !== r.agent) return;
      update(function (d) {
        var c2 = customerById(d, customerId);
        if (c2) c2.ref = { agent: r.agent, code: r.code, at: r.at, via: r.via, src: r.src, camp: r.camp };
      });
    }).catch(function () {});
  }
  function selfReferral(d, ag, cu, o) {
    if (!agentSettings(d).selfBlock || !ag) return '';
    var dg = function (v) { return digits(v).replace(/^20/, '').replace(/^0+/, ''); };
    var em = String((cu && cu.email) || o.email || '').trim().toLowerCase();
    var ph = dg((cu && cu.phone) || o.phone || '');
    if (em && ag.email && em === String(ag.email).toLowerCase()) return 'email';
    if (ph && ph.length >= 9 && (ph === dg(ag.phone) || ph === dg(ag.login))) return 'phone';
    if (isAgentDevice(ag.id)) return 'device';
    return '';
  }

  // ---- the modification agent ----
  // Run on every save: a booking whose value changed (more travellers, an extra
  // day, a room upgrade) gets its commission recalculated and the change logged;
  // a cancelled one has its commission voided.
  function nowFor(db) {
    if (db && db.clock && db.clock.base) return db.clock.base + (Date.now() - db.clock.real);
    return parseIso('2026-10-09') - 3 * 3600000 + (Date.now() - (BOOT || Date.now()));
  }
  function addAdj(d, b, from, to, why, t, fromAd, toAd) {
    var c = b.comm, o = commAt(d, from, fromAd || 0, c.rate), n = commAt(d, to, toAd || 0, c.rate), delta = r2(n - o);
    var id = 'AD-' + (1000 + (d.affAdjust || []).length + 1);
    d.affAdjust = [{ id: id, at: t, ref: b.ref, agent: b.agent, from: from, to: to, oldUsd: o, newUsd: n, delta: delta, why: why, rate: c.rate }].concat(d.affAdjust || []).slice(0, 300);
    var sign = delta >= 0 ? '+' : '−';
    if (why === 'cancel') affNote(d, b.agent, 'adjust', ['Booking cancelled · ' + b.ref, 'Commission of ' + usd0(o) + ' no longer counts.'], ['تم إلغاء الحجز · ' + b.ref, 'لم تعد عمولة ' + usd0(o) + ' محسوبة.'], t, { ref: b.ref });
    else affNote(d, b.agent, 'adjust', ['Booking changed · ' + b.ref, usd0(from) + ' → ' + usd0(to) + ' · commission ' + sign + usd0(Math.abs(delta))], ['تم تعديل الحجز · ' + b.ref, usd0(from) + ' ← ' + usd0(to) + ' · العمولة ' + sign + usd0(Math.abs(delta))], t, { ref: b.ref });
  }
  function reconcileAff(db) {
    if (!db || !Array.isArray(db.bookings) || !Array.isArray(db.agents)) return;
    var t = nowFor(db);
    db.bookings.forEach(function (b) {
      if (!b.agent || !b.comm || b.comm.v !== 2) return;
      var c = b.comm, gone = b.status === 'cancelled' || b.pay === 'refunded';
      if (c.total === undefined) { c.total = b.totalUsd; c.pax = b.pax; c.days = b.days; return; }
      if (gone) { if (!c.voidAt) { c.voidAt = t; addAdj(db, b, c.total, 0, 'cancel', t, c.addons || 0, 0); } return; }
      if (c.voidAt) delete c.voidAt;
      if (Math.abs((b.totalUsd || 0) - c.total) > 0.004) {
        var why = b.pax !== c.pax ? 'pax' : (b.days !== c.days ? 'days' : ((b.addonsUsd || 0) !== (c.addons || 0) ? 'addon' : (b.priceWhy || 'price')));
        addAdj(db, b, c.total, b.totalUsd || 0, why, t, c.addons || 0, b.addonsUsd || 0);
        c.total = b.totalUsd || 0; c.pax = b.pax; c.days = b.days; c.addons = b.addonsUsd || 0;
        delete b.priceWhy;
      }
    });
  }

  // ---- demo data ----
  function prng(seedStr) {
    var a = parseInt(strHash(seedStr), 36) >>> 0;
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var x = Math.imul(a ^ a >>> 15, 1 | a); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
  }
  // Split n by weights, largest remainders first, so totals add up exactly.
  function spreadBy(n, w) {
    var keys = Object.keys(w), tot = keys.reduce(function (a, k) { return a + w[k]; }, 0), out = {}, given = 0;
    var rem = keys.map(function (k) { var x = n * w[k] / tot; out[k] = Math.floor(x); given += out[k]; return [k, x - out[k]]; }).sort(function (a, b) { return b[1] - a[1]; });
    for (var i = 0; given < n && i < rem.length; i++, given++) out[rem[i][0]]++;
    keys.forEach(function (k) { if (!out[k]) delete out[k]; });
    return out;
  }
  var AFF_SEED = {
    ag1: { per: 7, from: '2026-03-14', src: { whatsapp: 38, facebook: 27, direct: 15, email: 10, website: 10 }, cc: { EG: 40, GB: 12, DE: 10, IT: 8, FR: 7, US: 6, ES: 5, SA: 4, AE: 3, NL: 3, CA: 2 },
      dev: { m: 72, d: 24, t: 4 }, camp: { 'hotel-concierge': 45, 'nile-cruise-oct': 30, 'whatsapp-groups': 25 }, pg: { home: 30, eg11: 20, cruise: 18, luxaswan5: 12, cairo4: 10, giftun: 10 } },
    ag2: { per: 22, from: '2026-05-04', src: { instagram: 46, tiktok: 28, whatsapp: 12, facebook: 8, youtube: 6 }, cc: { EG: 55, SA: 12, AE: 9, KW: 5, GB: 5, US: 4, DE: 3, QA: 3, JO: 2, LB: 2 },
      dev: { m: 88, d: 9, t: 3 }, camp: { 'reels-oct': 40, 'tiktok-redsea': 35, 'story-swipe': 25 }, pg: { home: 25, giftun: 22, rasmohammed: 15, marsa: 13, dahabday: 13, alexday: 12 } },
    ag3: { per: 4, from: '2026-06-23', src: { whatsapp: 40, instagram: 20, facebook: 15, email: 15, website: 10 }, cc: { AE: 45, SA: 25, KW: 10, QA: 8, BH: 4, OM: 4, EG: 4 },
      dev: { m: 70, d: 26, t: 4 }, camp: { 'gulf-families': 60, 'winter-luxor': 40 }, pg: { home: 30, eg11: 25, luxaswan5: 20, cruise: 15, siwa3: 10 } },
    ag5: { per: 3, from: '2026-06-02', src: { website: 70, facebook: 15, x: 10, direct: 5 }, cc: { US: 20, GB: 18, DE: 15, FR: 12, IT: 10, ES: 8, NL: 6, CA: 6, AU: 5 },
      dev: { m: 48, d: 46, t: 6 }, camp: { 'blog-itinerary': 65, 'blog-guide': 35 }, pg: { home: 20, alexday: 30, cairo4: 25, eg11: 25 } },
    ag6: { per: 5, from: '2026-07-10', src: { instagram: 70, whatsapp: 20, facebook: 10 }, cc: { EG: 70, SA: 10, AE: 8, KW: 6, JO: 6 },
      dev: { m: 92, d: 6, t: 2 }, camp: { 'insta-bio': 100 }, pg: { home: 40, rasmohammed: 30, giftun: 30 } },
    ag7: { per: 2, from: '2026-08-20', src: { website: 90, direct: 10 }, cc: { EG: 30, US: 30, NL: 20, DE: 20 }, dev: { d: 80, m: 20 }, camp: { 'ads-net': 100 }, pg: { home: 100 } },
    ag8: { per: 1, from: '2026-09-01', src: { whatsapp: 60, direct: 40 }, cc: { EG: 100 }, dev: { m: 100 }, camp: {}, pg: { home: 100 } }
  };
  // Who brought which booking in. Refs come from the demo bookings.
  var AFF_PLAN = {
    ag1: ['TP-CRUI-2739', 'TP-LUXA-2751', 'TP-LUXA-2760', 'TP-CRUI-2601', 'TP-CAIR-2724', 'TP-EG11-2673', 'TP-EG11-2622',
      'TP-RASM-2685', 'TP-LUXA-2715', 'TP-MARS-2670', 'TP-CAIR-2646', 'TP-WHIT-2733', 'TP-DAHA-2643', 'TP-EG11-3305', 'TP-LUXA-2730'],
    ag2: ['TP-EG11-2607', 'TP-CAIR-2745', 'TP-GIFT-2727', 'TP-CAIR-2652', 'TP-SIWA-2676', 'TP-RASM-2757', 'TP-ABUS-2697', 'TP-WHIT-2616',
      'TP-GIFT-3311', 'TP-MARS-3312', 'TP-RASM-3313', 'TP-DAHA-3314', 'TP-ALEX-3315', 'TP-SIWA-2604', 'TP-MARS-2649'],
    ag3: ['TP-SIWA-2703', 'TP-CRUI-2694', 'TP-LUXA-2766', 'TP-EG11-2679'],
    ag5: ['TP-ALEX-2736', 'TP-ALEX-2658', 'TP-CAIR-2688'],
    ag6: ['TP-GIFT-2742', 'TP-DAHA-2634', 'TP-MARS-2763', 'TP-GIFT-2625', 'TP-RASM-2748'],
    ag7: ['TP-MARS-2664'],
    ag8: ['TP-CAIR-3320']
  };
  function affSeed(db) {
    var base = (db.clock && db.clock.base) || (parseIso('2026-10-09') - 3 * 3600000);
    var tnow = nowFor(db);
    var at = function (iso) { return parseIso(iso) - 2 * 3600000; };
    db.settings = db.settings || {};
    var s0 = db.settings.agents || {};
    // Programme rules: earlier choices stay, the new rules start from the defaults.
    var S = clone(AGENT_DEFAULTS);
    ['defaultRate', 'discountPct', 'windowDays', 'minPayout', 'open', 'siteUrl'].forEach(function (k) { if (s0[k] !== undefined) S[k] = s0[k]; });
    if (s0.methods) S.methods = Object.assign({}, AGENT_DEFAULTS.methods, s0.methods, { cash: s0.methods.cash !== false });
    var day = function (n) { return parseIso(isoDay(tnow)) - DAY / 2 + n * DAY; };
    S.promos = [
      { id: 'pr1', en: 'Hurghada week', ar: 'أسبوع الغردقة', kind: 'rate', value: 15, scope: 'city', target: 'hurghada', from: Math.min(base - 5 * DAY, day(-3)), to: Math.max(base + 6 * DAY, day(7)), on: true },
      { id: 'pr2', en: 'Summer packages bonus', ar: 'بونص باقات الصيف', kind: 'plus', value: 2, scope: 'type', target: 'package', from: Math.min(base - DAY, day(-1)), to: Math.max(base + 6 * DAY, day(6)), on: true },
      { id: 'pr3', en: 'White Desert launch', ar: 'إطلاق رحلة الصحراء البيضاء', kind: 'rate', value: 18, scope: 'program', target: 'whitedesert', from: base - 60 * DAY, to: base - 46 * DAY, on: true }
    ];
    db.settings.agents = S;

    // The agents. Demo agents that already exist keep what was changed on them.
    var pay = function (o) { return Object.assign({ method: 'bank', bank: '', holder: '', iban: '', swift: '', paypal: '', ipa: '', wallet: '', office: 'cairo', cname: '', cid: '' }, o); };
    var prefs = { click: [true, false], booking: [true, true], payout: [true, true], news: [true, true] };
    var seedAgents = [
      { id: 'ag1', name: 'Karim Adel', company: 'Nile Pro Tours', email: 'karim@nileprotours.example', phone: '+20 100 112 2334', login: '1001122334', pass: 'agent2026',
        country: 'EG', code: 'NILEPRO', status: 'active', rate: 12, customRate: null, cur: 'EGP', joined: at('2026-03-12'), approvedAt: at('2026-03-13'), note: 'Group tours from Cairo hotels',
        bio: 'Licensed tour leader in Cairo since 2014. Small groups, named hotels, no surprises.', site: 'nileprotours.example', social: 'facebook.com/nileprotours',
        coupons: [{ code: 'KARIM10', pct: 10, limit: 100, used: 12, until: '2026-12-31', on: true }],
        payout: pay({ method: 'bank', bank: 'Banque Misr', holder: 'Nile Pro Tours LLC', iban: 'EG380019000500000000263180002', swift: 'BMISEGCX' }) },
      { id: 'ag2', name: 'Hana Mostafa', company: '', email: 'hana.mostafa@example.com', phone: '+20 112 345 6789', login: '1123456789', pass: 'agent2026',
        country: 'EG', code: 'HANATRAVELS', status: 'active', rate: 10, customRate: null, cur: 'EGP', joined: at('2026-05-02'), approvedAt: at('2026-05-03'), note: 'Travel creator, 120k followers',
        bio: 'Red Sea days and weekend escapes, filmed for 120k followers.', site: '', social: 'instagram.com/hana.travels',
        coupons: [{ code: 'HANA10', pct: 10, limit: 0, used: 41, until: '2026-12-31', on: true }],
        payout: pay({ method: 'instapay', ipa: 'hana.mostafa@instapay' }) },
      { id: 'ag3', name: 'Lina Haddad', company: 'Wanderlust Middle East', email: 'lina@wanderlust.example', phone: '+971 50 123 4567', login: '971501234567', pass: 'agent2026',
        country: 'AE', code: 'WANDERLUST', status: 'active', rate: 8, customRate: 11, cur: 'AED', joined: at('2026-06-20'), approvedAt: at('2026-06-22'), note: 'Dubai agency, Gulf families · custom rate agreed for 2026',
        bio: 'Family holidays from the Gulf to Egypt.', site: 'wanderlust.example', social: '', coupons: [],
        payout: pay({ method: 'paypal', paypal: 'payments@wanderlust.example' }) },
      { id: 'ag4', name: 'Omar Farouk', company: 'Red Sea Stays', email: 'omar@redseastays.example', phone: '+20 128 765 4321', login: '1287654321', pass: 'agent2026',
        country: 'EG', code: '', status: 'pending', rate: 0, customRate: null, cur: 'EGP', joined: base - 2 * DAY, approvedAt: 0, note: 'Hurghada hotels and day trips',
        bio: '', site: 'redseastays.example', social: '', coupons: [], payout: pay({ method: 'wallet', wallet: '01287654321' }) },
      { id: 'ag5', name: 'Youssef Nabil', company: 'Cairo Walks blog', email: 'youssef@cairowalks.example', phone: '+20 106 220 4471', login: '1062204471', pass: 'agent2026',
        country: 'EG', code: 'CAIROWALKS', status: 'active', rate: 10, customRate: null, cur: 'USD', parent: 'ag2', joined: at('2026-05-30'), approvedAt: at('2026-06-01'), note: 'Invited by Hana Mostafa',
        bio: 'Itineraries and walking guides for first-time visitors.', site: 'cairowalks.example', social: 'x.com/cairowalks', coupons: [],
        payout: pay({ method: 'wallet', wallet: '01062204471' }) },
      { id: 'ag6', name: 'Mona Saeed', company: '', email: 'mona.saeed@example.com', phone: '+20 101 877 3302', login: '1018773302', pass: 'agent2026',
        country: 'EG', code: 'MONATRIPS', status: 'active', rate: 10, customRate: null, cur: 'EGP', parent: 'ag2', joined: at('2026-07-08'), approvedAt: at('2026-07-09'), note: 'Invited by Hana Mostafa',
        bio: 'Weekend trips for students and young families.', site: '', social: 'instagram.com/mona.trips', coupons: [],
        payout: pay({ method: 'cash', office: 'cairo', cname: 'Mona Saeed', cid: '4821' }) },
      { id: 'ag7', name: 'Ahmed Zaki', company: 'FastClick Media', email: 'ads@fastclick.example', phone: '+20 155 900 1122', login: '1559001122', pass: 'agent2026',
        country: 'EG', code: 'FASTCLICK', status: 'suspended', rate: 10, customRate: null, cur: 'USD', joined: at('2026-08-18'), approvedAt: at('2026-08-19'), note: 'Ad network',
        bio: '', site: 'fastclick.example', social: '', coupons: [], freeze: { by: 'system', at: base - 0.9 * DAY, reason: 'Unusual click activity is being reviewed.' },
        payout: pay({ method: 'paypal', paypal: 'billing@fastclick.example' }) },
      { id: 'ag8', name: 'Sami Rashed', company: '', email: 'sami.rashed@example.com', phone: '+20 114 552 9087', login: '1145529087', pass: 'agent2026',
        country: 'EG', code: 'SAMITRIPS', status: 'blocked', rate: 10, customRate: null, cur: 'EGP', joined: at('2026-08-28'), approvedAt: at('2026-08-30'), note: 'Booked his own trip through his code',
        bio: '', site: '', social: '', coupons: [], freeze: { by: 'admin', at: base - 7 * DAY, reason: 'Self-referral: booked his own trip with his own code.' },
        payout: pay({ method: 'wallet', wallet: '01145529087' }) },
      { id: 'ag9', name: 'Laila Hassan', company: 'Luxor Insider', email: 'laila@luxorinsider.example', phone: '+20 109 334 1290', login: '1093341290', pass: 'agent2026',
        country: 'EG', code: '', status: 'pending', rate: 0, customRate: null, cur: 'USD', parent: 'ag1', joined: base - 0.4 * DAY, approvedAt: 0, note: 'Luxor guide and blogger',
        bio: 'West Bank sunrise walks and temple guides.', site: 'luxorinsider.example', social: '', coupons: [], payout: pay({ method: 'bank', bank: 'CIB', holder: 'Laila Hassan', iban: 'EG800010000000000123456789012', swift: 'CIBEEGCX' }) }
    ];
    db.agents = Array.isArray(db.agents) ? db.agents : [];
    seedAgents.forEach(function (sa) {
      var cur = agentIn(db, sa.id);
      if (!cur) { db.agents.push(Object.assign({ clicks: 0, photo: '', tfa: { on: false, secret: '', at: 0 }, prefs: clone(prefs), seen: 0, freeze: null, parent: '' }, sa)); return; }
      Object.keys(sa).forEach(function (k) { if (cur[k] === undefined) cur[k] = clone(sa[k]); });
      if (cur.payout && cur.payout.office === undefined) Object.assign(cur.payout, { office: 'cairo', cname: '', cid: '' });
    });
    db.agents.forEach(function (a) {
      if (a.customRate === undefined) a.customRate = null;
      if (!a.cur) a.cur = a.country === 'EG' ? 'EGP' : (a.country === 'AE' ? 'AED' : (a.country === 'SA' ? 'SAR' : 'USD'));
      if (!a.coupons) a.coupons = [];
      if (!a.tfa) a.tfa = { on: false, secret: '', at: 0 };
      if (!a.prefs) a.prefs = clone(prefs);
      if (a.seen === undefined) a.seen = 0;
      if (a.parent === undefined) a.parent = '';
      if (a.freeze === undefined) a.freeze = null;
      if (a.photo === undefined) a.photo = '';
    });

    // Bookings. The demo's own: drop the old demo tags, then tag per plan; new ones are added.
    var seedRef = /^TP-[A-Z0-9]+-(2[67]\d\d|310[1-3])$/;
    db.bookings.forEach(function (b) {
      if (b.agent && seedRef.test(b.ref) && !b.comm) {
        delete b.agent; delete b.agentCode; delete b.agentRate; delete b.agentVia;
        var cu = customerById(db, b.customer);
        if (cu && /^ag[1-3]$/.test(cu.referredBy || '')) delete cu.referredBy;
      }
    });
    var nc = function (o) { if (!customerById(db, o.id)) db.customers.push(Object.assign({ points: 0, wallet: 0, lastSeen: 0, nid: '', status: 'active', note: '', source: 'website', wa: true, resident: o.country === 'EG' }, o)); };
    nc({ id: 'c25', first: 'Sami', last: 'Rashed', name: 'Sami Rashed', country: 'EG', email: 'sami.rashed@example.com', phone: '+20 114 552 9087', joined: '2026-08-31', note: 'Also an agent (SAMITRIPS)' });
    var addB = function (o) {
      if (db.bookings.some(function (b) { return b.ref === o.ref; })) return;
      var p = AFF_PROGS[o.program], days = o.days || 1, start = parseIso(o.start);
      var created = base - o.ago * DAY;
      var total = o.unit * o.pax, paid = o.pay === 'paid' ? total : (o.pay === 'deposit' ? Math.round(total * 0.2) : 0);
      var cu = customerById(db, o.customer);
      db.bookings.push({ ref: o.ref, customer: o.customer, program: o.program, start: o.start, end: isoDay(start + (days - 1) * DAY), days: days, pax: o.pax, cur: o.cur || 'usd',
        method: o.method || 'card', totalUsd: total, paidUsd: paid, status: o.status || 'confirmed', pay: o.pay, step: o.status === 'pending' ? 0 : 1, guide: '', created: created, notes: '', dealOff: 0,
        travellers: [{ name: cu ? cu.name : 'Guest' }].concat(o.pax > 1 ? Array.apply(null, Array(o.pax - 1)).map(function (x, i) { return { name: 'Traveller ' + (i + 2) }; }) : []), source: o.source || 'website' });
      if (paid > 0) db.txs.unshift({ id: 'TX-' + (15000 + db.txs.length), kind: 'payment', booking: o.ref, customer: o.customer, method: o.method || 'card', cur: o.cur || 'usd', usd: paid, status: 'succeeded', at: created + 900000 });
      return p;
    };
    addB({ ref: 'TP-EG11-3305', customer: 'c07', program: 'eg11', start: '2026-11-26', days: 11, pax: 2, unit: 1340, pay: 'deposit', ago: 1.6, method: 'card', source: 'booking page' });
    addB({ ref: 'TP-GIFT-3311', customer: 'c19', program: 'giftun', start: isoDay(base + 9 * DAY), pax: 6, unit: 42, pay: 'paid', ago: 6.2, method: 'instapay', cur: 'egp', source: 'app' });
    addB({ ref: 'TP-MARS-3312', customer: 'c16', program: 'marsa', start: isoDay(base + 12 * DAY), pax: 2, unit: 48, pay: 'paid', ago: 5.4, method: 'mwallet', cur: 'egp', source: 'app' });
    addB({ ref: 'TP-RASM-3313', customer: 'c11', program: 'rasmohammed', start: isoDay(base + 15 * DAY), pax: 4, unit: 58, pay: 'paid', ago: 4.1, method: 'card', source: 'booking page' });
    addB({ ref: 'TP-DAHA-3314', customer: 'c21', program: 'dahabday', start: isoDay(base + 4 * DAY), pax: 2, unit: 40, pay: 'paid', ago: 3.3, method: 'fawry', cur: 'egp', source: 'app' });
    addB({ ref: 'TP-ALEX-3315', customer: 'c20', program: 'alexday', start: isoDay(base + 18 * DAY), pax: 2, unit: 75, pay: 'paid', ago: 1.2, method: 'instapay', cur: 'egp', source: 'booking page' });
    addB({ ref: 'TP-CAIR-3320', customer: 'c25', program: 'cairo4', start: '2026-11-20', days: 4, pax: 2, unit: 520, pay: 'deposit', ago: 8, method: 'card', cur: 'egp', source: 'booking page' });
    // Sources the demo bookings came from, in proportion to each agent's traffic.
    Object.keys(AFF_PLAN).forEach(function (aid) {
      var ag = agentIn(db, aid), prof = AFF_SEED[aid], rnd = prng('plan-' + aid);
      var srcs = Object.keys(prof.src), camps = Object.keys(prof.camp);
      AFF_PLAN[aid].forEach(function (ref, i) {
        var b = db.bookings.filter(function (x) { return x.ref === ref; })[0];
        if (!b || (b.agent && b.agent !== aid)) return;
        b.agent = aid; b.agentCode = ag.code;
        b.agentVia = i % 3 === 1 ? 'code' : (i % 7 === 5 ? 'device' : 'link');
        var pick = function (w) { var ks = Object.keys(w), tot = ks.reduce(function (a, k) { return a + w[k]; }, 0), x = rnd() * tot; for (var j = 0; j < ks.length; j++) { x -= w[ks[j]]; if (x <= 0) return ks[j]; } return ks[0]; };
        b.agentSrc = b.agentVia === 'code' ? (srcs.indexOf('instagram') > -1 ? 'instagram' : 'direct') : pick(prof.src);
        if (camps.length && rnd() < 0.8) b.agentCamp = pick(prof.camp);
        if (b.agentVia === 'code' && ag.coupons && ag.coupons[0] && i % 2) b.agentCoupon = ag.coupons[0].code;
        if (aid === 'ag8') { b.commBlock = 'self'; b.agentVia = 'code'; b.agentSrc = 'direct'; }
        var cu = customerById(db, b.customer);
        if (cu && !cu.referredBy) cu.referredBy = aid;
      });
    });
    // TP-CAIR-2724 went from five to six travellers after booking.
    var cair = db.bookings.filter(function (b) { return b.ref === 'TP-CAIR-2724' && b.agent === 'ag1'; })[0];
    // Terms for every agent booking, worked out at the moment it was made.
    db.bookings.filter(function (b) { return b.agent && !(b.comm && b.comm.v === 2); }).forEach(function (b) {
      var ag = agentIn(db, b.agent);
      b.comm = commTerms(db, ag, b.program, b.days, b.created);
      b.comm.total = b.totalUsd; b.comm.pax = b.pax; b.comm.days = b.days;
      b.agentRate = b.comm.rate;
    });

    // Clicks: a day-by-day history, with sources, countries, devices and campaigns.
    db.affClicks = db.affClicks || {};
    Object.keys(AFF_SEED).forEach(function (aid) {
      var ag = agentIn(db, aid), prof = AFF_SEED[aid];
      if (!ag || (db.affClicks[aid] && Object.keys(db.affClicks[aid].d || {}).length)) return;
      var rnd = prng('clicks-' + aid), c = { d: {}, src: {}, cc: {}, dev: {}, camp: {}, pg: {} }, total = 0;
      var t0 = parseIso(prof.from), t1 = parseIso(isoDay(base));
      for (var x = t0; isoDay(x) <= isoDay(t1); x = parseIso(isoDay(x + DAY + 6 * 3600000))) {
        var dow = new Date(x).getDay(), f = (dow === 5 || dow === 6) ? 1.3 : 1;
        var trend = 0.65 + 0.7 * ((x - t0) / Math.max(DAY, t1 - t0));
        var n = Math.max(0, Math.round(prof.per * f * trend * (0.55 + rnd() * 0.9)));
        var u = Math.round(n * (0.76 + rnd() * 0.14)), bots = rnd() < 0.1 ? 1 + Math.floor(rnd() * 3) : 0;
        if (aid === 'ag7' && x === t1) bots = 412;
        if (aid === 'ag7' && x === t1 - DAY) bots = 96;
        c.d[isoDay(x)] = [n, u, bots];
        total += n;
      }
      c.src = spreadBy(total, prof.src); c.cc = spreadBy(total, prof.cc); c.dev = spreadBy(total, prof.dev);
      if (Object.keys(prof.camp).length) c.camp = spreadBy(Math.round(total * 0.72), prof.camp);
      c.pg = spreadBy(total, prof.pg);
      db.affClicks[aid] = c;
      ag.clicks = total;
    });
    // Live activity of the last two days, and the robot burst that paused FASTCLICK.
    if (!Array.isArray(db.affEvents) || !db.affEvents.length) {
      var ev = [], rnd2 = prng('events');
      ['ag1', 'ag2', 'ag3', 'ag5', 'ag6'].forEach(function (aid) {
        var prof = AFF_SEED[aid], k = Math.round(prof.per * 1.6);
        var pick = function (w) { var ks = Object.keys(w), tot = ks.reduce(function (a, q) { return a + w[q]; }, 0), y = rnd2() * tot; for (var j = 0; j < ks.length; j++) { y -= w[ks[j]]; if (y <= 0) return ks[j]; } return ks[0]; };
        for (var i = 0; i < k; i++) {
          ev.push({ at: Math.round(base - rnd2() * 2 * DAY), ag: aid, src: pick(prof.src), cc: pick(prof.cc), dev: pick(prof.dev), u: rnd2() < 0.8 ? 1 : 0, f: '', v: strHash(aid + i).slice(0, 6),
            camp: Object.keys(prof.camp).length ? pick(prof.camp) : '', page: pick(prof.pg) });
        }
      });
      for (var j = 0; j < 24; j++) ev.push({ at: Math.round(base - 0.9 * DAY + j * 95000), ag: 'ag7', src: 'website', cc: ['US', 'NL', 'DE'][j % 3], dev: 'd', u: j < 3 ? 1 : 0, f: 'bot,velocity', v: ['9k2f1a', '9k2f1a', 'p0q7c3'][j % 3], camp: 'ads-net', page: 'home' });
      db.affEvents = ev.sort(function (a, b) { return b.at - a.at; }).slice(0, 300);
    }

    // Payouts: drop the old demo ones, then paid runs, one approved, two waiting, one processing, one rejected.
    db.payouts = (db.payouts || []).filter(function (p) { return ['PO-301', 'PO-302', 'PO-304', 'PO-305', 'PO-307'].indexOf(p.id) < 0; });
    db.payBatches = Array.isArray(db.payBatches) ? db.payBatches : [];
    var have = function (id) { return db.payouts.some(function (p) { return p.id === id; }); };
    var releasedAt = function (aid, t) {
      var save = db.payouts; db.payouts = save.filter(function (p) { return p.agent !== aid; });
      var m = agentMoney(db, aid, t); db.payouts = save;
      return m.released;
    };
    var seq = 40;
    var po = function (id, aid, usd, status, when, extra) {
      if (have(id) || !(usd >= 50)) return null;
      var a = agentIn(db, aid), cur = a.cur || 'USD', fx = cur === 'USD' ? 1 : (cur === 'EGP' ? 48.2 : agentSettings(db).fx[cur] || 1);
      var rec = Object.assign({ id: id, agent: aid, usd: usd, method: a.payout.method, to: payoutTo(a.payout), status: status, at: when,
        decidedAt: status === 'pending' ? 0 : when + 0.6 * DAY, paidAt: status === 'paid' ? when + 2 * DAY : 0, reason: '', ref: '', batch: '', cur: cur, fx: fx, local: r2(usd * fx), inv: '' }, extra || {});
      if (status === 'paid') { seq++; rec.inv = 'INV-2026-' + String(seq).padStart(4, '0'); rec.ref = rec.ref || ('TRF-' + (884100 + seq * 7)); }
      db.payouts.push(rec);
      return rec;
    };
    var floor10 = function (n) { return Math.floor(n / 10) * 10; };
    var runs = [];
    var r1a = releasedAt('ag1', base - 72 * DAY), p401 = po('PO-401', 'ag1', floor10(r1a * 0.85), 'paid', base - 72 * DAY);
    var r2a = releasedAt('ag2', base - 52 * DAY), p402 = po('PO-402', 'ag2', floor10(r2a * 0.9), 'paid', base - 52 * DAY);
    var r3a = releasedAt('ag3', base - 38 * DAY), p403 = po('PO-403', 'ag3', floor10(r3a * 0.9), 'paid', base - 38 * DAY);
    var r1b = releasedAt('ag1', base - 24 * DAY), p404 = po('PO-404', 'ag1', floor10((r1b - (p401 ? p401.usd : 0)) * 0.9), 'paid', base - 24 * DAY);
    var r5a = releasedAt('ag5', base - 11 * DAY), p405 = po('PO-405', 'ag5', Math.max(50, floor10(r5a * 0.8)), 'rejected', base - 11 * DAY, { reason: 'The name on the wallet does not match your account. Update your payout details and ask again.' });
    var m2 = agentMoney(db, 'ag2', base), p406 = po('PO-406', 'ag2', floor10(Math.min(m2.available, 200)), 'approved', base - 3 * DAY);
    var m6 = agentMoney(db, 'ag6', base), p407 = po('PO-407', 'ag6', floor10(Math.min(m6.available, 90)), 'processing', base - 1.6 * DAY);
    var m1 = agentMoney(db, 'ag1', base), p409 = po('PO-409', 'ag1', floor10(Math.min(m1.available, 250)), 'pending', base - 0.6 * DAY);
    var m5 = agentMoney(db, 'ag5', base), p410 = po('PO-410', 'ag5', floor10(Math.min(m5.available, 60)), 'pending', base - 1.1 * DAY);
    [p401, p402, p403, p404].forEach(function (p, i) {
      if (!p) return;
      var id = 'PB-' + isoDay(p.paidAt).slice(2).replace(/-/g, '') + '-1';
      p.batch = id;
      if (!db.payBatches.some(function (b) { return b.id === id; })) db.payBatches.push({ id: id, at: p.at + DAY, ids: [p.id], usd: p.usd, status: 'paid', paidAt: p.paidAt, exported: p.at + DAY });
      runs.push(p);
    });
    if (p407 && !db.payBatches.some(function (b) { return b.id === 'PB-' + isoDay(base - DAY).slice(2).replace(/-/g, '') + '-2'; })) {
      var bid = 'PB-' + isoDay(base - DAY).slice(2).replace(/-/g, '') + '-2';
      p407.batch = bid;
      db.payBatches.push({ id: bid, at: base - DAY, ids: ['PO-407'], usd: p407.usd, status: 'processing', paidAt: 0, exported: base - DAY + 3600000 });
    }
    db.payBatches.sort(function (a, b) { return b.at - a.at; });
    db.payouts.sort(function (a, b) { return b.at - a.at; });
    db.affInvSeq = Math.max(db.affInvSeq || 0, seq);

    // What changed on bookings after they were made, and the alerts.
    db.affAdjust = Array.isArray(db.affAdjust) ? db.affAdjust : [];
    if (cair && cair.comm && !db.affAdjust.some(function (x) { return x.ref === cair.ref; })) {
      var unit = cair.totalUsd / cair.pax, from = Math.round(unit * (cair.pax - 1));
      db.affAdjust.push({ id: 'AD-1001', at: base - 12 * DAY, ref: cair.ref, agent: 'ag1', from: from, to: cair.totalUsd, oldUsd: r2(from * cair.comm.rate / 100), newUsd: r2(cair.totalUsd * cair.comm.rate / 100),
        delta: r2((cair.totalUsd - from) * cair.comm.rate / 100), why: 'pax', rate: cair.comm.rate });
    }
    var gone = db.bookings.filter(function (b) { return b.ref === 'TP-EG11-2622' && b.agent === 'ag1'; })[0];
    if (gone && gone.comm && !db.affAdjust.some(function (x) { return x.ref === gone.ref; })) {
      gone.comm.voidAt = parseIso('2026-08-20');
      db.affAdjust.push({ id: 'AD-1000', at: parseIso('2026-08-20'), ref: gone.ref, agent: 'ag1', from: gone.totalUsd, to: 0, oldUsd: r2(gone.totalUsd * gone.comm.rate / 100), newUsd: 0,
        delta: -r2(gone.totalUsd * gone.comm.rate / 100), why: 'cancel', rate: gone.comm.rate });
    }
    db.bookings.forEach(function (b) { if (b.agent && b.comm && (b.status === 'cancelled' || b.pay === 'refunded') && !b.comm.voidAt) b.comm.voidAt = b.created + 5 * DAY; });
    db.affAdjust.sort(function (a, b) { return b.at - a.at; });

    db.fraud = Array.isArray(db.fraud) ? db.fraud : [];
    if (!db.fraud.length) {
      db.fraud = [
        { id: 'FR-003', at: base - 0.9 * DAY, agent: 'ag7', kind: 'bot', score: 96, n: 412, detail: { clicks: 412, minutes: 38, devices: 3, bookings: 0, ua: 'HeadlessChrome' }, status: 'open', action: 'frozen' },
        { id: 'FR-002', at: base - 2.2 * DAY, agent: 'ag2', kind: 'dup', score: 34, n: 18, detail: { clicks: 18, minutes: 60, devices: 1 }, status: 'open', action: '' },
        { id: 'FR-001', at: base - 8 * DAY + 3600000, agent: 'ag8', kind: 'self', score: 92, n: 1, detail: { ref: 'TP-CAIR-3320', match: 'email' }, status: 'actioned', action: 'blocked' }
      ];
    }
    // Notes the agents were sent, and the Admin's announcements.
    db.affBroadcasts = Array.isArray(db.affBroadcasts) ? db.affBroadcasts : [];
    db.affNotes = Array.isArray(db.affNotes) ? db.affNotes : [];
    if (!db.affBroadcasts.length) {
      var bc = function (id, when, aud, en, ar, reach) {
        db.affBroadcasts.push({ id: id, at: when, aud: aud, en: en, ar: ar, by: 's1', reach: reach });
        db.affNotes.push({ id: 'an-' + id, at: when, to: '*', kind: 'news', en: [en.title, en.body], ar: [ar.title, ar.body], tier: aud === 'all' ? undefined : aud });
      };
      bc('AB-3', Math.max(base - DAY, day(-1)), 'all', { title: 'Extra 2% on summer packages this week', body: 'Every multi-day package booked through your link or code until Sunday earns 2 more points of commission.' },
        { title: 'بونص إضافي ٢٪ على باقات الصيف هذا الأسبوع', body: 'كل باقة متعددة الأيام تُحجز من رابطك أو كودك حتى الأحد تكسبك نقطتين إضافيتين من العمولة.' }, 6);
      bc('AB-2', base - 4 * DAY, 'all', { title: '15% on Hurghada trips this week', body: 'Giftun and every Hurghada trip pays 15% commission until the end of the Hurghada week.' },
        { title: '١٥٪ عمولة على رحلات الغردقة هذا الأسبوع', body: 'جزيرة الجفتون وكل رحلات الغردقة بعمولة ١٥٪ حتى نهاية أسبوع الغردقة.' }, 6);
      bc('AB-1', base - 12 * DAY, 'all', { title: 'New in the media kit: Nile cruise', body: 'Fresh photos, three banner sizes and a 15-second video for the Nile cruise are ready to download.' },
        { title: 'جديد في حقيبة المواد الإعلانية: رحلة النيل', body: 'صور جديدة وثلاثة مقاسات بنرات وفيديو ١٥ ثانية لرحلة النيل جاهزة للتحميل.' }, 6);
      bc('AB-0', base - 30 * DAY, 'gold', { title: 'Gold partners: early access to winter dates', body: 'Winter cruise dates open to your clients a week before everyone else.' },
        { title: 'شركاء المستوى الذهبي: مواعيد الشتاء أولًا', body: 'مواعيد رحلات الشتاء متاحة لعملائك قبل الجميع بأسبوع.' }, 1);
    }
    if (!db.affNotes.some(function (n) { return n.to !== '*'; })) {
      var add = function (to, when, kind, en, ar, extra) { db.affNotes.push(Object.assign({ id: 'an-s' + db.affNotes.length, at: when, to: to, kind: kind, en: en, ar: ar }, extra || {})); };
      add('ag1', base - 0.15 * DAY, 'click', null, null, { n: 5, srcs: ['whatsapp', 'facebook'], cc: 'EG' });
      add('ag1', base - 0.3 * DAY, 'booking', ['New booking · TP-WHIT-2733', 'White Desert overnight safari · $1,080 · commission pending until free cancellation ends.'],
        ['حجز جديد · TP-WHIT-2733', 'رحلة الصحراء البيضاء · ١٬٠٨٠ دولار · العمولة معلقة حتى انتهاء الإلغاء المجاني.'], { ref: 'TP-WHIT-2733' });
      add('ag1', base - 0.32 * DAY, 'booking', ['New booking · TP-LUXA-2730', 'Luxor and Aswan · $3,450 · waiting for the traveller’s payment.'], ['حجز جديد · TP-LUXA-2730', 'الأقصر وأسوان · ٣٬٤٥٠ دولار · بانتظار دفع المسافر.'], { ref: 'TP-LUXA-2730' });
      if (p404) add('ag1', p404.paidAt, 'payout', ['Payout paid · ' + usd0(p404.usd), 'Invoice ' + p404.inv + ' is ready in your wallet.'], ['تم تحويل الدفعة · ' + usd0(p404.usd), 'الفاتورة ' + p404.inv + ' جاهزة في محفظتك.']);
      if (cair) add('ag1', base - 12 * DAY, 'adjust', ['Booking changed · ' + cair.ref, 'One more traveller · commission recalculated.'], ['تم تعديل الحجز · ' + cair.ref, 'مسافر إضافي · تمت إعادة حساب العمولة.'], { ref: cair.ref });
      add('ag2', base - 0.2 * DAY, 'click', null, null, { n: 14, srcs: ['instagram', 'tiktok'], cc: 'EG' });
      if (p406) add('ag2', p406.decidedAt, 'payout', ['Withdrawal approved · ' + usd0(p406.usd), p406.id + ' goes out with the next payment run.'], ['تمت الموافقة على السحب · ' + usd0(p406.usd), 'سيُحوَّل ' + p406.id + ' مع دفعة التحويلات القادمة.']);
      if (p405) add('ag5', p405.decidedAt, 'payout', ['Withdrawal not approved · ' + usd0(p405.usd), p405.reason], ['لم تتم الموافقة على السحب · ' + usd0(p405.usd), 'الاسم على المحفظة لا يطابق حسابك. حدّث بيانات الدفع ثم اطلب مرة أخرى.']);
      if (p407) add('ag6', base - DAY, 'payout', ['Payment on its way · ' + usd0(p407.usd), p407.id + ' is ready for pickup soon at the Cairo office.'], ['الدفعة في الطريق · ' + usd0(p407.usd), p407.id + ' ستكون جاهزة للاستلام قريبًا من مكتب القاهرة.']);
      add('ag7', base - 0.9 * DAY, 'account', ['Your account is paused', 'Unusual click activity is being reviewed.'], ['تم إيقاف حسابك مؤقتًا', 'نراجع نشاط نقرات غير معتاد.']);
      add('ag8', base - 7 * DAY, 'account', ['Your account is closed', 'Self-referral: booked his own trip with his own code.'], ['تم إغلاق حسابك', 'إحالة ذاتية: حجز رحلة لنفسه بكوده الخاص.']);
    }
    db.affNotes.sort(function (a, b) { return b.at - a.at; });
  }
  // ---------- the team ----------
  // The ready-made roles: a level per part of the dashboard (0 hidden, 1 view, 2 edit, 3 full).
  var ROLES_SEED = [
    { id: 'owner', lock: 1, perms: { overview: 3, bookings: 3, programmes: 3, deals: 3, customers: 3, payments: 3, invoices: 3, reports: 3, reviews: 3, messages: 3, broadcasts: 3, marketing: 3, agents: 3, content: 3, team: 3, settings: 3 }, contacts: true, export: true },
    { id: 'manager', perms: { overview: 1, bookings: 3, programmes: 3, deals: 3, customers: 3, payments: 3, invoices: 3, reports: 1, reviews: 3, messages: 3, broadcasts: 3, marketing: 3, agents: 3, content: 3, team: 2, settings: 2 }, contacts: true, export: true },
    { id: 'planner', perms: { overview: 1, bookings: 2, programmes: 2, deals: 1, customers: 2, reports: 1, reviews: 1, messages: 2, content: 1 }, contacts: true, export: false },
    { id: 'finance', perms: { overview: 1, bookings: 1, customers: 1, payments: 3, invoices: 3, reports: 1, agents: 3 }, contacts: false, export: true },
    { id: 'support', perms: { overview: 1, bookings: 1, customers: 1, reviews: 2, messages: 3, broadcasts: 1 }, contacts: true, export: false },
    { id: 'marketing', perms: { overview: 1, deals: 2, customers: 1, reports: 1, reviews: 1, broadcasts: 3, marketing: 3, content: 2 }, contacts: false, export: true },
    { id: 'content', perms: { overview: 1, programmes: 2, reviews: 1, content: 3 }, contacts: false, export: false },
    { id: 'agentmgr', perms: { overview: 1, bookings: 1, reports: 1, messages: 2, agents: 3 }, contacts: false, export: true },
    { id: 'viewer', perms: { overview: 1, bookings: 1, programmes: 1, deals: 1, customers: 1, payments: 1, invoices: 1, reports: 1, reviews: 1, messages: 1, broadcasts: 1, marketing: 1, agents: 1, content: 1 }, contacts: false, export: false }
  ];
  // The first Team page gave each role a list of areas (Team → Permissions). Where the team
  // changed that list, the new role follows it: an area given opens its parts for editing,
  // an area taken away hides them. [old area → the parts of the dashboard it opened]
  var OLD_AREAS = { bookings: ['bookings'], payments: ['payments', 'invoices', 'agents'], programmes: ['programmes', 'content'], deals: ['deals', 'marketing'],
    customers: ['customers'], reviews: ['reviews'], messages: ['messages', 'broadcasts'], team: ['team'], settings: ['settings'] };
  // what each role had on that page before anyone changed it
  var OLD_PERMS = { manager: ['bookings', 'payments', 'programmes', 'deals', 'customers', 'reviews', 'messages', 'team'], planner: ['bookings', 'programmes', 'customers', 'messages'],
    finance: ['bookings', 'payments', 'customers'], support: ['bookings', 'customers', 'reviews', 'messages'] };
  function rolesFrom(perms) {
    var roles = clone(ROLES_SEED);
    if (!perms || typeof perms !== 'object') return roles;
    roles.forEach(function (r) {
      var was = OLD_PERMS[r.id], now = perms[r.id];
      if (r.lock || !Array.isArray(was) || !Array.isArray(now)) return;
      Object.keys(OLD_AREAS).forEach(function (a) {
        var had = was.indexOf(a) > -1, has = now.indexOf(a) > -1;
        if (had === has) return;
        OLD_AREAS[a].forEach(function (m) { if (has) r.perms[m] = Math.max(r.perms[m] || 0, 2); else delete r.perms[m]; });
      });
    });
    return roles;
  }
  // the demo accounts shown on the sign-in page, until the team changes them
  var STAFF_DEMO_PW = { s1: 'super2026', s2: 'manager2026', s4: 'finance2026' };

  // ---------- settings added later (Admin → Settings) ----------
  // A copy made before a setting existed gets its starting value once.
  var SET_DEF = {
    legal: '', taxId: '', social: { facebook: '', instagram: '', tiktok: '', youtube: '', x: '', linkedin: '' },
    defLang: 'en', defCur: 'usd', vatPct: 0, invNote: { en: '', ar: '' },
    langs: [{ id: 'es', on: true }, { id: 'de', on: true }, { id: 'fr', on: true }],
    site: { chat: true, ai: true, newsletter: true, notice: { on: false, en: '', ar: '', link: '' }, seo: { title: { en: '', ar: '' }, desc: { en: '', ar: '' } } },
    app: { sec: { dash: true, book: true, trips: true, custom: true, wallet: true, invoices: true, vouchers: true, deals: true, loyalty: true, messages: true } },
    portal: { sec: { overview: true, bookings: true, analytics: true, tools: true, team: true, wallet: true, msgs: true }, msgTrav: true, fullName: false,
      docs: { selfie: 'req', address: 'opt', tax: 'req', licence: 'auto', poa: 'opt', vat: 'opt', logo: 'opt', bank: 'payout' } },
    sec: { pwMin: 10, pwUpper: true, pwLower: true, pwDigit: true, pwSymbol: true, tempDays: 7, lockN: 5, lockMin: 15, idleMin: 0, demo: true },
    alerts: { newBooking: true, payment: true, ids: true, message: true, review: true, agentApp: true, payout: true, refund: true },
    msg: { auto: false, days: [0, 1, 2, 3, 4, 5, 6], from: '09:00', to: '21:00', away: { en: '', ar: '' } }
  };
  function fillIn(o, d) {
    var moved = false;
    Object.keys(d).forEach(function (k) {
      var dv = d[k], isObj = dv && typeof dv === 'object' && !Array.isArray(dv);
      if (o[k] === undefined || (isObj && (!o[k] || typeof o[k] !== 'object' || Array.isArray(o[k])))) { o[k] = clone(dv); moved = true; }
      else if (isObj && fillIn(o[k], dv)) moved = true;
    });
    return moved;
  }
  // Working hours: is this moment inside them, in Cairo time? (Admin → Settings → Messages)
  var DOW = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  function cairoAt(ms) {
    try {
      var o = {};
      new Intl.DateTimeFormat('en-US', { timeZone: 'Africa/Cairo', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(ms)).forEach(function (x) { o[x.type] = x.value; });
      return { day: DOW[o.weekday] === undefined ? new Date(ms).getDay() : DOW[o.weekday], hm: (o.hour === '24' ? '00' : o.hour) + ':' + o.minute };
    } catch (e) {
      var d = new Date(ms);
      return { day: d.getDay(), hm: String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') };
    }
  }
  function inHours(M, ms) {
    var c = cairoAt(ms || now()), days = Array.isArray(M && M.days) ? M.days : [0, 1, 2, 3, 4, 5, 6];
    var from = (M && M.from) || '09:00', to = (M && M.to) || '21:00', inside;
    if (from <= to) inside = days.indexOf(c.day) > -1 && c.hm >= from && c.hm < to;
    // hours past midnight: the evening belongs to that day, the small hours to the day before
    else inside = (days.indexOf(c.day) > -1 && c.hm >= from) || (days.indexOf((c.day + 6) % 7) > -1 && c.hm < to);
    return { inside: inside, day: c.day, hm: c.hm };
  }
  // A traveller's or visitor's message outside working hours gets the automatic reply, once
  // until the team writes (or once in 12 hours, when nobody has answered yet).
  var AWAY_TEXT = { en: 'Thanks for your message! Our team is offline now and will reply as soon as we\u2019re back.', ar: 'شكرًا لرسالتك! فريقنا غير متاح الآن وسيرد عليك فور عودته.' };
  function awayReply(d, th, m) {
    var M = (d.settings && d.settings.msg) || {};
    if (!M.auto || !th || !m) return false;
    var t = now();
    if (inHours(M, t).inside) return false;
    for (var i = th.msgs.length - 2; i >= 0; i--) {
      var x = th.msgs[i];
      if (x.me && !x.auto) break;
      if (x.me && x.auto) { if (t - (x.ts || 0) < 12 * 3600000) return false; break; }
    }
    var ar = m.lang ? m.lang === 'ar' : /[\u0600-\u06FF]/.test(m.text || ''), away = M.away || {};
    var txt = String((ar ? away.ar : away.en) || '').trim() || AWAY_TEXT[ar ? 'ar' : 'en'];
    th.msgs.push({ me: true, auto: true, text: txt, at: 'Today ' + stamp(t), ts: t + 1, lang: ar ? 'ar' : 'en' });
    return true;
  }

  // Data made before the programme (or before its second version) gets the demo
  // agents, the bookings they brought in, their clicks and payouts. Runs once per copy.
  function upgrade(db) {
    if (!db || typeof db !== 'object' || !Array.isArray(db.bookings) || !Array.isArray(db.customers)) return false;
    // Commission is due once the traveller has paid in full and the trip has ended (the
    // rule asked for in November 2026); the Admin can still pick another in Agents → Settings.
    var moved = false;
    // languages were once an on/off map of the App's three extras; they are a list now
    if (db.settings && db.settings.langs && !Array.isArray(db.settings.langs)) {
      var lgOld = db.settings.langs;
      db.settings.langs = ['es', 'de', 'fr'].map(function (id) { return { id: id, on: lgOld[id] !== false }; });
      moved = true;
    }
    if (db.settings && typeof db.settings === 'object' && fillIn(db.settings, SET_DEF)) moved = true;
    // roles and the team's sign-in (Admin → Settings → Employees, Roles & permissions)
    if (!Array.isArray(db.roles) || !db.roles.length) { db.roles = rolesFrom(db.perms); moved = true; }
    // (the demo accounts get their demo passwords only while they are on: Settings → Security)
    var demoOn = !(db.settings && db.settings.sec && db.settings.sec.demo === false);
    (db.staff || []).forEach(function (m) {
      if (!m.status) { m.status = 'active'; moved = true; }
      if (!m.pw && demoOn && STAFF_DEMO_PW[m.id]) { m.pw = pwMake(STAFF_DEMO_PW[m.id]); moved = true; }
    });
    if (db.settings && typeof db.settings === 'object' && (!db.settings.agents || db.settings.agents.relV !== 2)) {
      db.settings.agents = Object.assign({}, db.settings.agents || {}, { release: 'paid_end', afterDays: 0, relV: 2 });
      moved = true;
    }
    if (!Array.isArray(db.waTemplates) || !db.settings || !db.settings.wa) { waSeed(db, nowFor(db)); moved = true; }
    if (db.waV !== 2) { waV2(db, nowFor(db)); moved = true; }
    else (db.customers || []).forEach(function (c) { if (!c.waTok) { c.waTok = waTokNew(c); moved = true; } });
    if (!Array.isArray(db.addons)) { db.addons = seedAddons(nowFor(db)); moved = true; }
    else db.addons.forEach(function (a) { if (!Array.isArray(a.cities)) { a.cities = ADDON_CITIES[a.id] || []; moved = true; } });
    // the components library (once: a component the team deletes stays deleted) and the routes
    if (!db.compV) {
      var have = {}; db.addons.forEach(function (a) { have[a.id] = 1; if (a.id === 'guide' && !a.group) a.group = 'guide'; });
      seedComponents(nowFor(db)).forEach(function (a) { if (!have[a.id]) db.addons.push(a); });
      db.compV = 1; moved = true;
    }
    if (!db.routes || typeof db.routes !== 'object') { db.routes = seedRoutes(nowFor(db)); moved = true; }
    // from when travellers could customise routes (the share of customised bookings counts from here)
    if (!db.czSince) { db.czSince = nowFor(db); moved = true; }
    // overheads (once: a team that clears them keeps an empty list)
    if (!Array.isArray(db.expenses)) { db.expenses = seedExpenses(nowFor(db)); moved = true; }
    if (!(db.affV === 2 && Array.isArray(db.agents))) { affSeed(db); db.affV = 2; moved = true; }
    // agents' passwords kept hashed, and the join requests (with their documents' details)
    if (agentsPw(db)) moved = true;
    if (!Array.isArray(db.agentApps)) { db.agentApps = seedApps(db, nowFor(db)); moved = true; }
    if (!Array.isArray(db.convs)) { db.convs = seedConvs(db, nowFor(db)); moved = true; }
    return moved;
  }

  // ---------- visitors: sessions, pages, events (Admin → Visitors) ----------
  // The Website, Booking page and App count every page a visitor opens. There is no
  // server here, so the device's time zone and language stand in for the IP address:
  // each record says how it was located (geo: 'tz'), and the Admin labels it so. A
  // session ends after 30 minutes without activity. Team devices (signed in to the
  // Admin here) are marked so the dashboard can leave them out.
  var VSKEY = 'tp-visit-v1', TOUCHKEY = 'tp-touch-v1', VSEEN = 'tp-vseen', VIS_CAP = 300, SESSION_GAP = 30 * 60000;
  var vis = null, visT = 0, visFlushed = 0;
  function tzArea(tz) { var p = String(tz || '').split('/'); return p.length > 1 ? p[p.length - 1].replace(/_/g, ' ') : ''; }
  function uaInfo(ua) {
    var os = /Windows/i.test(ua) ? 'windows' : (/iPhone|iPad|iPod/i.test(ua) ? 'ios' : (/Android/i.test(ua) ? 'android' : (/CrOS/i.test(ua) ? 'chromeos' : (/Mac OS X|Macintosh/i.test(ua) ? 'macos' : (/Linux/i.test(ua) ? 'linux' : 'other')))));
    var br = /Edg\//.test(ua) ? 'edge' : (/OPR\/|Opera/.test(ua) ? 'opera' : (/SamsungBrowser/.test(ua) ? 'samsung' : (/Firefox\/|FxiOS/.test(ua) ? 'firefox' : (/CriOS|Chrome\//.test(ua) ? 'chrome' : (/Safari\//.test(ua) ? 'safari' : 'other')))));
    return { os: os, br: br };
  }
  function refHost() {
    var r = '';
    try { r = document.referrer || ''; } catch (e) {}
    if (!r) return '';
    try { var h = new URL(r).hostname.replace(/^www\./, ''); return h && h !== window.location.hostname ? h : ''; } catch (e) { return ''; }
  }
  // Where a referring site sends people from, as a source name.
  function srcOfHost(h) {
    if (!h) return '';
    var t = [[/(^|\.)google\./, 'google'], [/(^|\.)bing\./, 'bing'], [/facebook\.|(^|\.)fb\.(com|me)/, 'facebook'], [/instagram\./, 'instagram'], [/tiktok\./, 'tiktok'],
      [/(^|\.)t\.co$|twitter\.|(^|\.)x\.com/, 'x'], [/youtube\.|youtu\.be/, 'youtube'], [/whatsapp\.|(^|\.)wa\.me/, 'whatsapp'], [/linkedin\./, 'linkedin'], [/snapchat\./, 'snapchat'],
      [/(mail|outlook)\./, 'email'], [/claude\.ai$/, 'claude']];
    for (var i = 0; i < t.length; i++) if (t[i][0].test(h)) return t[i][1];
    return 'referral';
  }
  function slug(v) { return String(v || '').toLowerCase().trim().replace(/[^a-z0-9\u0600-\u06ff]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60); }
  // The last marketing touch this browser came through (UTM tags on a link), kept 30
  // days so a booking made later still counts for the campaign.
  function readTouch() {
    try { var t = JSON.parse(rget(TOUCHKEY) || 'null'); return t && Date.now() - (t.at || 0) < 30 * DAY ? t : null; } catch (e) { return null; }
  }
  function setTouch(q) {
    q = q || {};
    var src = String(q.utm_source || q.src || '').trim(), camp = slug(q.utm_campaign || q.camp || '');
    if (!src && !camp) return null;
    var t = { src: normSrc(src || 'other'), med: String(q.utm_medium || q.med || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 30), camp: camp,
      cnt: String(q.utm_content || q.cnt || '').slice(0, 60), term: String(q.utm_term || q.term || '').slice(0, 60), at: Date.now() };
    rset(TOUCHKEY, JSON.stringify(t));
    var v = curVisit(false);
    if (v) { v.src = t.src; v.med = t.med; v.camp = t.camp; v.cnt = t.cnt; saveVisitSoon(true); }
    return t;
  }
  function staffDevice() {
    var a = rget('tp-admin-me');
    if (!a) { try { a = window.sessionStorage.getItem('tp-admin-me'); } catch (e) {} }
    return !!a;
  }
  function readVisit() { try { var v = JSON.parse(rget(VSKEY) || 'null'); return v && v.id ? v : null; } catch (e) { return null; } }
  // This browser's current session; create: start one when there is none.
  function curVisit(create) {
    var t = now(), v = vis || readVisit();
    if (v && t - (v.t1 || 0) > SESSION_GAP) v = null;
    if (!v && create) {
      var sig = clickSignals(), n = window.navigator || {}, u = uaInfo(String(n.userAgent || ''));
      var seen = rget(VSEEN), tc = readTouch(), rh = refHost(), rf = null;
      try { rf = refNow(); } catch (e) { rf = null; }
      v = { id: uid('s'), v: sig.vid, t0: t, t1: t, n: 0, pg: [], land: '', ref: rh,
        src: tc ? tc.src : (rf ? 'agent' : (srcOfHost(rh) || 'direct')), med: tc ? tc.med : (rf ? 'affiliate' : (rh ? 'referral' : '')),
        camp: tc ? tc.camp : (rf && rf.camp ? slug(rf.camp) : ''), cnt: tc ? tc.cnt : '', ag: rf ? rf.agentCode : '',
        dev: sig.dev, os: u.os, br: u.br, scr: window.screen ? window.screen.width + 'x' + window.screen.height : '', lng: String(n.language || '').slice(0, 8),
        tz: sig.tz, cc: sig.cc, area: tzArea(sig.tz), geo: 'tz', cu: (session() || {}).customer || '', ret: !!seen, ev: {}, staff: staffDevice(), bot: !!sig.bot, part: '' };
      if (!seen) rset(VSEEN, String(Date.now()));
    }
    if (v) vis = v;
    return v;
  }
  function saveVisitSoon(soon) {
    if (!vis) return;
    rset(VSKEY, JSON.stringify(vis));
    clearTimeout(visT);
    visT = setTimeout(flushVisit, soon ? 500 : 2500);
  }
  function flushVisit() {
    var v = vis;
    if (!v || v.bot) return;
    if (!load()) { visT = setTimeout(flushVisit, 1500); return; }
    visFlushed = Date.now();
    var copy = clone(v);
    update(function (d) {
      var L = Array.isArray(d.visits) ? d.visits : [];
      var i = -1;
      for (var k = 0; k < L.length; k++) if (L[k].id === copy.id) { i = k; break; }
      if (i > -1) L[i] = copy; else L.unshift(copy);
      d.visits = L.length > VIS_CAP ? L.slice(0, VIS_CAP) : L;
    }).catch(function () {});
  }
  // A page was opened: part = site | booking | app; route = the address after #/.
  function trackPage(part, route) {
    if (part === 'admin') return;
    var v = curVisit(true);
    if (!v) return;
    var r = String(route || '').replace(/^#\/?/, '').split('?')[0].replace(/\/+$/, '').slice(0, 60) || (part === 'app' ? 'app' : 'home');
    var last = v.pg[v.pg.length - 1];
    if (last && last[0] === r && now() - last[1] < 4000) return;
    if (!v.land) v.land = r;
    if (!v.part) v.part = part;
    v.pg.push([r, now()]);
    if (v.pg.length > 20) v.pg = v.pg.slice(-20);
    v.n = (v.n || 0) + 1;
    v.t1 = now();
    var se = session();
    if (se) v.cu = se.customer;
    saveVisitSoon(false);
  }
  // Something the visitor did: chat, ai, signup, signin, pick, plan, book (the ref).
  function trackEvent(kind, val) {
    var v = curVisit(true);
    if (!v) return;
    v.ev = v.ev || {};
    v.ev[kind] = val === undefined ? 1 : val;
    v.t1 = now();
    var se = session();
    if (se) v.cu = se.customer;
    saveVisitSoon(true);
  }
  // While the page is open and in view, the session stays alive (saved every few minutes).
  setInterval(function () {
    if (!vis || (typeof document !== 'undefined' && document.hidden)) return;
    if (now() - (vis.t1 || 0) > SESSION_GAP) return;
    vis.t1 = now();
    rset(VSKEY, JSON.stringify(vis));
    if (Date.now() - visFlushed > 180000) flushVisit();
  }, 60000);

  // ---------- chat on the Website ----------
  // A visitor without an account can chat with the team. The first message makes a
  // contact (a customer record marked lead) and a conversation the Admin answers in
  // Messages. Signing in or opening an account later joins that conversation to the
  // account, so it is in the App's Messages with everything after it.
  var CHATKEY = 'tp-chat-v1';
  function chatLocal() { try { var g = JSON.parse(rget(CHATKEY) || 'null'); return g && g.cid ? g : null; } catch (e) { return null; } }
  function chatCid() { var se = session(), g = chatLocal(); return se ? se.customer : (g ? g.cid : ''); }
  function chatThread(db) {
    db = db || load();
    var cid = chatCid();
    if (!db || !cid) return null;
    return (db.threads || []).filter(function (t) { return t.customer === cid; })[0] || null;
  }
  function phoneOf(c) {
    var d = digits(c);
    if (!d || d.length < 7) return '';
    if (/^0\d{10}$/.test(d) || /^1\d{9}$/.test(d)) return '+20 ' + egMobile(d).replace(/(\d{3})(\d{3})(\d+)/, '$1 $2 $3');
    return '+' + d.replace(/^00/, '');
  }
  // o: { name, contact (phone or e-mail), lang }
  function chatStart(o) {
    o = o || {};
    var se = session();
    if (se) return Promise.resolve({ cid: se.customer, guest: false });
    var g = chatLocal();
    return ready().then(function () {
      return update(function (d) {
        var cu = g ? customerById(d, g.cid) : null;
        var sig = clickSignals(), v = curVisit(true) || {};
        var name = String(o.name || '').trim().replace(/\s+/g, ' ').slice(0, 60);
        var c = String(o.contact || '').trim().slice(0, 80), email = /@/.test(c) ? c : '', ph = email ? '' : phoneOf(c);
        if (!cu) {
          var parts = (name || 'Visitor').split(' ');
          cu = { id: nextCustomerId(d), first: parts[0], last: parts.slice(1).join(' '), name: name || 'Visitor', country: sig.cc || 'EG', resident: sig.cc === 'EG',
            email: email, phone: ph, points: 0, wallet: 0, joined: isoDay(now()), lastSeen: 0, nid: '', status: 'active', note: 'Website chat · no account yet',
            source: 'chat', wa: !!ph, lead: true, vid: sig.vid };
          if (ph && o.waOpt) cu.waOpt = { on: true, at: now(), src: 'chat' };
          d.customers.push(cu);
          audit(d, 'Website chat started', cu.name);
        } else if (cu.lead) {
          if (name) { var pp = name.split(' '); cu.name = name; cu.first = pp[0]; cu.last = pp.slice(1).join(' '); }
          if (email) cu.email = email;
          if (ph) { cu.phone = ph; cu.wa = true; }
          if (ph && o.waOpt) waOptIn(cu, true, 'chat');
        }
        var th = d.threads.filter(function (t) { return t.customer === cu.id; })[0];
        var page = v.pg && v.pg.length ? v.pg[v.pg.length - 1][0] : '';
        if (!th) {
          th = { id: uid('t'), customer: cu.id, booking: '', subject: 'Website chat', status: 'open', assignee: '', unread: 0, msgs: [], channel: 'web', guest: true, at: now() };
          d.threads.unshift(th);
        }
        th.visitor = { vid: sig.vid, cc: sig.cc, area: tzArea(sig.tz), tz: sig.tz, dev: sig.dev, os: v.os || '', br: v.br || '', lng: String(o.lang || '').slice(0, 5), page: page, src: v.src || '', camp: v.camp || '' };
        rset(CHATKEY, JSON.stringify({ cid: cu.id, name: cu.name, at: Date.now() }));
        return { cid: cu.id, tid: th.id, guest: true };
      });
    }).then(function (r) { trackEvent('chat'); return r; });
  }
  // meta: { lang, orig: { text, lang } } as in the App.
  function chatSend(text, meta) {
    var cid = chatCid();
    if (!cid) return Promise.reject({ code: 'no_chat' });
    var t = String(text || '').trim().slice(0, 4000);
    if (!t) return Promise.reject({ code: 'empty' });
    return update(function (d) {
      var cu = customerById(d, cid);
      if (!cu) throw { code: 'no_chat' };
      var th = d.threads.filter(function (x) { return x.customer === cid; })[0];
      if (!th) { th = { id: uid('t'), customer: cid, booking: '', subject: 'Website chat', status: 'open', assignee: '', unread: 0, msgs: [], channel: 'web', guest: !!cu.lead, at: now() }; d.threads.unshift(th); }
      var m = { me: false, text: t, at: 'Today ' + stamp(), ts: now(), via: 'web' };
      if (meta && /^[a-z]{2,3}$/.test(String(meta.lang || ''))) m.lang = meta.lang;
      if (meta && meta.orig && meta.orig.text) m.orig = { text: String(meta.orig.text).slice(0, 4000), lang: /^[a-z]{2,3}$/.test(String(meta.orig.lang || '')) ? meta.orig.lang : '' };
      th.msgs.push(m);
      th.status = 'open';
      th.unread = (th.unread || 0) + 1;
      cu.lastSeen = 0;
      awayReply(d, th, m);
      return th.id;
    });
  }
  // Signing in (or opening an account) here after chatting: the chat joins the account.
  function linkGuest(customerId) {
    var g = chatLocal();
    if (!g) return;
    if (g.cid === customerId) { rdel(CHATKEY); return; }
    ready().then(function () {
      return update(function (d) {
        var acc = customerById(d, customerId), lead = customerById(d, g.cid);
        if (!acc) return;
        var gts = d.threads.filter(function (t) { return t.customer === g.cid; });
        var main = d.threads.filter(function (t) { return t.customer === customerId; })[0] || null;
        gts.forEach(function (t) {
          if (!main) { t.customer = customerId; t.guest = false; t.linkedAt = now(); main = t; return; }
          main.msgs = main.msgs.concat(t.msgs.map(function (m) { return Object.assign({}, m, { fromChat: true }); }));
          main.unread = (main.unread || 0) + (t.unread || 0);
          main.status = 'open';
          if (t.visitor && !main.visitor) main.visitor = t.visitor;
          d.threads = d.threads.filter(function (x) { return x !== t; });
        });
        if (lead && lead.lead && !d.bookings.some(function (b) { return b.customer === lead.id; })) d.customers = d.customers.filter(function (c) { return c.id !== lead.id; });
        if (gts.length) audit(d, 'Website chat joined an account', acc.name);
      });
    }).then(function () { rdel(CHATKEY); }, function () {});
  }

  // ---------- conversations: the team, agents and customers ----------
  // db.convs holds every conversation that is not a traveller with the team (db.threads):
  // { id, kind: 'ag' (an agent and the team) | 'ac' (an agent and one of their customers;
  //   the team can join) | 'aa' (a team leader and an agent in their team),
  //   agent, customer, peer, team (the team takes part), subject, status, assignee, at, upd,
  //   seen: { who: when they last read }, msgs: [{ id, by: 'team' | agent id | customer id,
  //   staff, text, ts, lang, orig, file, sys }] }.
  // A file is { kind: 'img' | 'pdf', name, mime, size, w, h } and where it is kept: asset
  // (the photo store) with its url, or att (a shared doc of its own, att_<id>).
  function cvLang(meta) {
    var o = {};
    if (meta && /^[a-z]{2,3}$/.test(String(meta.lang || ''))) o.lang = meta.lang;
    if (meta && meta.orig && meta.orig.text) o.orig = { text: String(meta.orig.text).slice(0, 4000), lang: /^[a-z]{2,3}$/.test(String(meta.orig.lang || '')) ? meta.orig.lang : '' };
    return o;
  }
  function cvFile(f) {
    if (!f || (f.kind !== 'img' && f.kind !== 'pdf')) return null;
    var o = { kind: f.kind, name: String(f.name || '').slice(0, 80), mime: String(f.mime || ''), size: Number(f.size) || 0 };
    if (f.w) { o.w = Number(f.w) || 0; o.h = Number(f.h) || 0; }
    if (f.asset) { o.asset = String(f.asset); o.url = String(f.url || ''); }
    else if (f.att) o.att = String(f.att);
    else return null;
    return o;
  }
  function cvWhen(ts) {
    var d = new Date(ts), n = new Date(now()), hm = stamp(ts);
    var same = d.toDateString() === n.toDateString(), y = new Date(n.getTime() - DAY).toDateString() === d.toDateString();
    if (same) return ['Today ' + hm, 'اليوم ' + arNum(hm)];
    if (y) return ['Yesterday ' + hm, 'أمس ' + arNum(hm)];
    return [d.getDate() + ' ' + MONTHS_EN[d.getMonth()].slice(0, 3) + ' ' + hm, arNum(d.getDate()) + ' ' + MONTHS_AR[d.getMonth()] + ' ' + arNum(hm)];
  }
  // unread for one side: messages after they last read, from someone else
  function cvUnread(v, who) {
    var at = (v.seen || {})[who] || 0;
    return (v.msgs || []).filter(function (m) { return !m.sys && m.by !== who && (m.ts || 0) > at; }).length;
  }
  // Pictures are made smaller; with no photo store here, a picture or a small PDF is kept
  // in a shared doc of its own so the other side can open it on their own device.
  var ATT_MAX = 200000;
  function shrink(c, max, q) {
    var k = Math.min(1, max / Math.max(c.width, c.height)), o = c;
    if (k < 1) { o = document.createElement('canvas'); o.width = Math.max(1, Math.round(c.width * k)); o.height = Math.max(1, Math.round(c.height * k)); o.getContext('2d').drawImage(c, 0, 0, o.width, o.height); }
    return { data: o.toDataURL('image/jpeg', q), w: o.width, h: o.height };
  }
  // inline: the page keeps the data itself (the Admin saves its own copy of the data)
  function attKeep(data, meta, inline) {
    if (data.length > ATT_MAX) return Promise.reject({ code: 'size_here' });
    var id = uid('f');
    if (inline) return Promise.resolve(Object.assign(meta, { att: id, data: data }));
    return update(function (d) { d['att_' + id] = { data: data, name: meta.name, mime: meta.mime, at: now() }; }).then(function () { return Object.assign(meta, { att: id }); });
  }
  function attach(file, o) {
    var inline = !!(o && o.inline);
    if (!file) return Promise.reject({ code: 'read' });
    var mime = String(file.type || '').toLowerCase(), isImg = /^image\/(png|jpe?g|webp|gif)$/.test(mime), isPdf = mime === 'application/pdf' || (!mime && /\.pdf$/i.test(file.name || ''));
    if (!isImg && !isPdf) return Promise.reject({ code: 'type' });
    if (file.size > 5 * 1048576) return Promise.reject({ code: 'size' });
    var C = window.claude, name = String(file.name || (isPdf ? 'document.pdf' : 'photo.jpg')).replace(/[\\/]/g, '_').slice(0, 80);
    var store = (C && typeof C.use === 'function' && canShare()) ? C.use('assets').catch(function () { return null; }) : Promise.resolve(null);
    if (isImg) {
      return scaled(file, 1600).then(function (c) {
        var meta = { kind: 'img', name: name.replace(/\.(png|webp|gif|jpeg)$/i, '.jpg'), mime: 'image/jpeg', w: c.width, h: c.height, size: 0 };
        return store.then(function (assets) {
          var up = assets ? new Promise(function (res) { c.toBlob(res, 'image/jpeg', 0.85); }).then(function (blob) {
            if (!blob) throw { code: 'read' };
            meta.size = blob.size;
            return assets.upload(blob, { type: 'image/jpeg' });
          }).then(function (r) { return Object.assign(meta, { asset: r.id, url: r.url || ('/_blob/' + r.id) }); }) : Promise.reject({ code: 'no_store' });
          return up.catch(function () {
            var steps = [[1280, 0.78], [1024, 0.7], [820, 0.62], [640, 0.55]], pick = null;
            for (var i = 0; i < steps.length; i++) { pick = shrink(c, steps[i][0], steps[i][1]); if (pick.data.length <= ATT_MAX) break; }
            meta.w = pick.w; meta.h = pick.h; meta.size = Math.round(pick.data.length * 0.74);
            return attKeep(pick.data, meta, inline);
          });
        });
      }, function () { throw { code: 'read' }; });
    }
    return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(r.result); }; r.onerror = function () { rej({ code: 'read' }); }; r.readAsArrayBuffer(file); }).then(function (buf) {
      var head = new Uint8Array(buf.slice(0, 5)), sig = String.fromCharCode.apply(null, head);
      if (sig.indexOf('%PDF') !== 0) throw { code: 'type' };
      var meta = { kind: 'pdf', name: /\.pdf$/i.test(name) ? name : name + '.pdf', mime: 'application/pdf', size: file.size };
      var blob = new Blob([buf], { type: 'application/pdf' });
      return store.then(function (assets) {
        var up = assets ? assets.upload(blob, { type: 'application/pdf' }).then(function (r) { return Object.assign(meta, { asset: r.id, url: r.url || ('/_blob/' + r.id) }); }) : Promise.reject({ code: 'no_store' });
        return up.catch(function () {
          return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result)); }; r.onerror = function () { rej({ code: 'read' }); }; r.readAsDataURL(blob); }).then(function (data) { return attKeep(data, meta, inline); });
        });
      });
    });
  }
  // where a file can be opened from: the photo store, or its shared doc
  function attUrl(f, db) {
    if (!f) return '';
    if (f.url) return f.url;
    if (f.asset) return '/_blob/' + f.asset;
    if (f.att) { var d = (db || load() || {})['att_' + f.att]; return d && d.data ? d.data : ''; }
    return '';
  }

  // ---------- a trip plan from the AI assistant ----------
  // "Customize in the App": the plan waits on this device (two weeks) and the App opens
  // its trip builder on it after signing in.
  var PLANKEY = 'tp-plan-v1';
  function planGet() { try { var p = JSON.parse(rget(PLANKEY) || 'null'); return p && p.cities && Date.now() - (p.at || 0) < 14 * DAY ? p : null; } catch (e) { return null; } }
  function planSet(p) {
    if (!p || !Array.isArray(p.cities) || !p.cities.length) return null;
    var o = { title: String(p.title || '').slice(0, 120), cities: p.cities.slice(0, 8).map(function (c) { return { id: String(c.id), nights: Math.max(1, Math.min(14, parseInt(c.nights, 10) || 1)), places: (c.places || []).slice(0, 8).map(String) }; }),
      days: Math.max(2, Math.min(21, parseInt(p.days, 10) || 7)), pax: Math.max(1, Math.min(12, parseInt(p.pax, 10) || 2)), hotel: [3, 4, 5].indexOf(+p.hotel) > -1 ? +p.hotel : 4,
      transport: ['car', 'bus', 'flight'].indexOf(p.transport) > -1 ? p.transport : 'car', meals: ['bb', 'half', 'full'].indexOf(p.meals) > -1 ? p.meals : 'half',
      start: /^\d{4}-\d{2}-\d{2}$/.test(String(p.start || '')) ? p.start : '', at: Date.now() };
    rset(PLANKEY, JSON.stringify(o));
    trackEvent('plan');
    return o;
  }
  function planClear() { rdel(PLANKEY); }

  // ---------- conversations with the AI assistant (Admin → AI chats) ----------
  // One record per visit's talk with the assistant (db.aiChats, newest first): what the
  // visitor asked, what it answered (trips, a custom plan), who and where they were, and
  // what came of it — a trip opened, Book pressed, the plan sent to the team or the App,
  // a booking made. This tab's conversation is also kept in sessionStorage, so it carries
  // on across the Website and the Booking page and starts afresh after 30 idle minutes.
  // Saved online from browsers that can save, like visits; anyone else's stays with them.
  var AIKEY = 'tp-ai-conv-v1', AI_CAP = 150, AI_BYTES = 200000, AI_MSGS = 40;
  var aiT = 0;
  function sget(k) { try { return window.sessionStorage.getItem(k); } catch (e) { return null; } }
  function sset(k, v) { try { window.sessionStorage.setItem(k, v); } catch (e) {} }
  function sdel(k) { try { window.sessionStorage.removeItem(k); } catch (e) {} }
  function aiCurrent() {
    try { var c = JSON.parse(sget(AIKEY) || 'null'); return c && c.id && Date.now() - (c.rt || 0) < SESSION_GAP ? c : null; } catch (e) { return null; }
  }
  function cut(v, n) { var s = String(v == null ? '' : v); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function aiMsg(m) {
    var o = { r: m.r === 'u' ? 'u' : 'a', t: cut(m.t, m.r === 'u' ? 1000 : 1600), at: +m.at || now() };
    if (m.picks && m.picks.length) o.picks = m.picks.slice(0, 6).map(String);
    if (m.f && typeof m.f === 'object') o.f = { type: String(m.f.type || 'all').slice(0, 12), min: +m.f.min || 0, max: +m.f.max || 0, cities: (m.f.cities || []).slice(0, 6).map(String), minDays: +m.f.minDays || 0, maxDays: +m.f.maxDays || 0 };
    if (m.plan && Array.isArray(m.plan.cities) && m.plan.cities.length) {
      var p = m.plan;
      o.plan = { title: cut(p.title, 120), days: +p.days || 0, pax: +p.pax || 0, hotel: +p.hotel || 0, transport: String(p.transport || '').slice(0, 10), meals: String(p.meals || '').slice(0, 6), per: +p.per || 0, total: +p.total || 0,
        cities: p.cities.slice(0, 8).map(function (c) { var o2 = { id: String(c.id), nights: +c.nights || 0, places: (c.places || []).slice(0, 8).map(String) }; if (c.sights && c.sights.length) o2.sights = c.sights.slice(0, 10).map(function (x) { return cut(x, 90); }); return o2; }) };
      if (p.from) o.plan.from = String(p.from).slice(0, 12);
    }
    // the city guide's places shown in this answer: their names for the team; the cards
    // themselves stay in this tab only (pl), so the chat can show them again on the next page
    if (m.x && m.x.length) { o.x = m.x.slice(0, 12).map(function (x) { return cut(x, 90); }); o.xc = String(m.xc || '').slice(0, 20); }
    if (m.pl && m.pl.length) o.pl = m.pl.slice(0, 14).map(function (q) {
      return { key: cut(q.key, 80), id: cut(q.id, 40), city: cut(q.city, 20), lib: !!q.lib, name: cut(q.name, 90), nameEn: cut(q.nameEn, 90), kicker: cut(q.kicker, 80), body: cut(q.body, 600), tip: cut(q.tip, 240),
        time: +q.time || 0, hours: cut(q.hours, 60), best: cut(q.best, 60), kind: cut(q.kind, 16), tags: (q.tags || []).slice(0, 4).map(String), sources: (q.sources || []).slice(0, 4) };
    });
    if (m.m) o.m = m.m === 'c' ? 'c' : 'l';
    if (m.lang) o.lang = String(m.lang).slice(0, 5);
    if (m.n) o.n = +m.n || 0;
    return o;
  }
  // o: { msgs: [{ r: 'u'|'a', t, at, picks, f, plan, m, lang, n }], tabs: [ids], ev: { view, go, app, team }, lang }
  function aiSave(o) {
    o = o || {};
    var sig = clickSignals();
    if (sig.bot) return null;
    var c = aiCurrent(), t = now();
    if (!c) {
      var v = curVisit(true) || {}, last = v.pg && v.pg.length ? v.pg[v.pg.length - 1][0] : '';
      c = { id: uid('ai'), t0: t, vid: sig.vid, ses: v.id || '', cc: sig.cc, area: tzArea(sig.tz), tz: sig.tz, geo: 'tz', dev: sig.dev, os: v.os || '', br: v.br || '', lng: v.lng || '',
        src: v.src || '', camp: v.camp || '', ag: v.ag || '', page: last, part: v.part || 'site', lang: String(o.lang || '').slice(0, 5), staff: staffDevice(), cu: '', msgs: [], tabs: [], ev: {} };
    }
    c.t1 = t;
    c.rt = Date.now();
    if (o.msgs) c.msgs = o.msgs.slice(-AI_MSGS).map(aiMsg);
    if (o.tabs) c.tabs = o.tabs.filter(function (x, i, a) { return x && a.indexOf(x) === i; }).slice(0, 8);
    if (o.ev) Object.keys(o.ev).forEach(function (k) { c.ev[k] = o.ev[k]; });
    var lastAi = c.msgs.filter(function (m) { return m.r === 'a' && m.m; }).pop();
    if (lastAi) c.mode = lastAi.m;
    c.cu = chatCid() || c.cu || '';
    sset(AIKEY, JSON.stringify(c));
    // nothing asked yet: nothing for the team to read
    if (c.msgs.some(function (m) { return m.r === 'u'; })) { clearTimeout(aiT); aiT = setTimeout(flushAi, 400); }
    return c;
  }
  function flushAi() {
    var c = aiCurrent();
    if (!c) return;
    if (!load()) { aiT = setTimeout(flushAi, 1500); return; }
    var copy = clone(c);
    delete copy.rt;
    (copy.msgs || []).forEach(function (m) { delete m.pl; });
    update(function (d) {
      var L = Array.isArray(d.aiChats) ? d.aiChats : [], i = -1;
      for (var k = 0; k < L.length; k++) if (L[k].id === copy.id) { i = k; break; }
      if (i > -1) {
        // what the store added on its own (a booking) stays
        copy.ev = Object.assign({}, L[i].ev || {}, copy.ev || {});
        if (!copy.cu && L[i].cu) copy.cu = L[i].cu;
        L[i] = copy;
      } else L.unshift(copy);
      if (L.length > AI_CAP) L = L.slice(0, AI_CAP);
      while (L.length > 10 && JSON.stringify(L).length > AI_BYTES) L.pop();
      d.aiChats = L;
    }).catch(function () {});
  }
  function aiClear() { clearTimeout(aiT); var c = aiCurrent(); if (c && c.msgs && c.msgs.length) flushAi(); sdel(AIKEY); }
  // A booking (or a held pick) made in the same visit as a conversation counts for it.
  function aiBooked(dbx, ref, cid, held, progId) {
    var c = aiCurrent();
    if (!c || !Array.isArray(dbx.aiChats)) return;
    var rec = dbx.aiChats.filter(function (x) { return x.id === c.id; })[0];
    var k = held ? 'held' : 'book';
    c.ev[k] = ref; c.ev[k + 'P'] = progId; c.cu = cid;
    sset(AIKEY, JSON.stringify(c));
    if (rec) { rec.ev = rec.ev || {}; rec.ev[k] = ref; rec.ev[k + 'P'] = progId; rec.cu = cid; }
  }
  // Signed in here: this browser's conversations belong to that account (never someone else's).
  function aiLink(customerId) {
    var c = aiCurrent(), vid = rget('tp-vid');
    if (c) { c.cu = customerId; sset(AIKEY, JSON.stringify(c)); }
    if (!vid) return;
    ready().then(function () {
      var d0 = load(), mine = function (d, x) { var cu = x.cu ? customerById(d, x.cu) : null; return x.vid === vid && x.cu !== customerId && (!x.cu || !cu || cu.lead); };
      if (!d0 || !(d0.aiChats || []).some(function (x) { return mine(d0, x); })) return;
      return update(function (d) { (d.aiChats || []).forEach(function (x) { if (mine(d, x)) x.cu = customerId; }); });
    }).catch(function () {});
  }

  // ---------- session ----------
  function session() {
    try { var s = JSON.parse(rget(SKEY) || 'null'); return s && s.customer ? s : null; } catch (e) { return null; }
  }
  // how: 'password' for a real sign-in, 'booking' when a booking signed the traveller in.
  function signIn(customerId, how) {
    rset(SKEY, JSON.stringify({ customer: customerId, at: Date.now(), how: how || 'password' }));
    if (how !== 'booking') { var cu0 = customerById(load(), customerId); logSign({ kind: 'customer', who: customerId, name: cu0 ? cu0.name : customerId, login: cu0 ? (cu0.email || cu0.phone || '') : '', ok: true, how: how || 'password' }); }
    emit(false);
    if (how !== 'booking') linkIdentity(customerId);
    linkGuest(customerId);
    aiLink(customerId);
    if (how !== 'booking') trackEvent('signin');
  }
  function signOut() { rdel(SKEY); emit(false); }
  function customerById(db, id) { return ((db && db.customers) || []).filter(function (c) { return c.id === id; })[0] || null; }
  function currentCustomer() {
    var db = load();
    if (!db) return null;
    var s = session();
    var c = s ? customerById(db, s.customer) : null;
    if (c && c.status === 'blocked') return null;
    return c || customerById(db, 'c13');
  }

  // ---------- programme lookup for writes ----------
  function programmes() { return import('./tour-data.js').then(function (m) { return m.PROGRAMS; }); }
  function dealOff(db, id) {
    var d = (db.deals || []).filter(function (x) { return x.id === id && x.active !== false; })[0];
    if (!d) return 0;
    var ends = d.rolling ? Date.now() + 1 : d.endsAt;
    return ends > Date.now() ? d.off : 0;
  }
  // ---- a programme's departures, seats and prices (Admin → Programmes → the editor) ----
  // Kept on the programme's edits as meta[id].x (a draft keeps its own copy until saved as
  // changes). sched: how it departs — on set dates, on weekdays, daily, or on request — with
  // seats per departure, a booking cut-off, a season it runs in, days it does not run, and the
  // smallest and largest booking. pricing: children, a single room, seasons, a lower price for a
  // bigger group, a price per vehicle, the team's cost, and the deposit and when the rest is due.
  // A programme with nothing set departs every Saturday (daily for a day trip) with its seats.
  var PX_DAY = 86400000;
  function pxNum(v, d) { var n = Number(v); return v === '' || v === null || v === undefined || isNaN(n) ? d : n; }
  function pxCfg(db, p) { var m = ((db && db.meta) || {})[p.id] || {}; return (p && p.x) || m.x || {}; }
  function pxSched(db, p) {
    var s = pxCfg(db, p).sched || {}, day = p.type === 'day';
    var mode = ['dates', 'weekly', 'daily', 'request'].indexOf(s.mode) > -1 ? s.mode : (day ? 'daily' : 'weekly');
    var days = Array.isArray(s.days) && s.days.length ? s.days.map(Number) : (day ? [0, 1, 2, 3, 4, 5, 6] : [6]);
    return { mode: mode, days: days, seats: Math.max(1, pxNum(s.seats, p.seats || 16)),
      dates: (Array.isArray(s.dates) ? s.dates : []).filter(function (x) { return x && parseIso(x.d); }).slice().sort(function (a, b) { return a.d < b.d ? -1 : 1; }),
      cutoffH: Math.max(0, pxNum(s.cutoffH, day ? 12 : 48)), from: s.from || '', until: s.until || '',
      blackout: (Array.isArray(s.blackout) ? s.blackout : []).filter(function (x) { return x && x.from; }),
      minPax: Math.max(1, pxNum(s.minPax, 1)), maxPax: Math.max(1, pxNum(s.maxPax, 12)), horizon: Math.max(7, pxNum(s.horizon, day ? 60 : 180)), paused: !!s.paused };
  }
  function pxSold(db, pid, iso) {
    return (db.bookings || []).filter(function (b) { return b.program === pid && b.start === iso && b.status !== 'cancelled'; })
      .reduce(function (a, b) { return a + (b.pax || 0); }, 0);
  }
  function pxBlocked(S, iso) {
    if (S.from && iso < S.from) return true;
    if (S.until && iso > S.until) return true;
    return S.blackout.some(function (r) { return iso >= r.from && iso <= (r.to || r.from); });
  }
  // the next departures still open for booking (o.all: past the cut-off and closed ones too, for the Admin)
  function pxDepartures(db, p, o) {
    o = o || {};
    var S = pxSched(db, p), t = now(), n = o.n || 12, out = [];
    var open = function (iso) { return o.all || parseIso(iso) - 4 * 3600000 - S.cutoffH * 3600000 > t; };
    var row = function (iso, seats, st, price) {
      var sold = pxSold(db, p.id, iso), left = Math.max(0, seats - sold);
      return { d: iso, seats: seats, sold: sold, left: left, st: st || 'open', full: left <= 0, guaranteed: st === 'guaranteed', price: price > 0 ? price : 0 };
    };
    if (S.mode === 'request' || (S.paused && !o.all)) return [];
    if (S.mode === 'dates') {
      S.dates.forEach(function (x) {
        if (out.length >= n || (!o.all && (x.st === 'closed' || !open(x.d))) || (!o.all && parseIso(x.d) < t)) return;
        out.push(row(x.d, Math.max(1, pxNum(x.seats, S.seats)), x.st, pxNum(x.price, 0)));
      });
      return out;
    }
    var start = parseIso(isoDay(t));
    for (var i = 0; i <= S.horizon && out.length < n; i++) {
      var iso = isoDay(start + i * PX_DAY), wd = new Date(start + i * PX_DAY).getDay();
      if ((S.mode === 'daily' || S.days.indexOf(wd) > -1) && !pxBlocked(S, iso) && open(iso)) out.push(row(iso, S.seats));
    }
    return out;
  }
  // ---- the waitlist of a full departure ----
  // o = { program, date, name, phone, email, pax, lang }. The team sees it in the editor's Departures
  // tab; when a seat frees up (a cancellation, more seats) the first ones get a message.
  function pxWaitAdd(db, o) {
    db.waitlist = db.waitlist || [];
    var w = { id: uid('w'), program: o.program, date: o.date, name: String(o.name || '').slice(0, 80), phone: String(o.phone || '').slice(0, 30),
      email: String(o.email || '').slice(0, 120), pax: Math.max(1, Math.min(20, Number(o.pax) || 1)), lang: o.lang === 'ar' ? 'ar' : 'en', at: now(), status: 'waiting', customer: o.customer || '' };
    db.waitlist.push(w);
    return w;
  }
  function pxWaitFor(db, pid, iso) {
    return (db.waitlist || []).filter(function (w) { return w.program === pid && (!iso || w.date === iso) && w.status !== 'removed'; })
      .sort(function (a, b) { return a.at - b.at; });
  }
  // the balance of a booking: when it is due and whether a reminder went out
  function pxBalance(db, b) {
    var p = ((db.extra || []).filter(function (x) { return x.id === b.program; })[0]) || { id: b.program, type: 'package', price: 0 };
    var P = pxPricing(db, p), owed = Math.max(0, r2((b.totalUsd || 0) - (b.paidUsd || 0)));
    var due = b.start ? isoDay(parseIso(b.start) - P.balanceDays * PX_DAY) : '';
    return { owed: owed, due: due, remindDays: P.remindDays, sent: (b.reminders || []).slice() };
  }
  // Reminders of a balance: an App message N days before it is due and on the day itself,
  // once each. Runs where the team works (the Admin) and is safe to run again.
  function pxRemind(db) {
    var t = now(), today = isoDay(t), sent = [];
    (db.bookings || []).forEach(function (b) {
      if (b.status === 'cancelled' || b.status === 'completed' || !b.start || !b.customer) return;
      var B = pxBalance(db, b);
      if (B.owed < 1 || !B.due || today > b.start) return;
      var early = isoDay(parseIso(B.due) - B.remindDays * PX_DAY), kind = today >= B.due ? 'due' : (today >= early ? 'soon' : '');
      if (!kind || (b.reminders || []).some(function (r) { return r.kind === kind; })) return;
      b.reminders = (b.reminders || []).concat([{ kind: kind, at: t, due: B.due, usd: B.owed }]);
      var amt = usd0(B.owed), d = B.due;
      addNote(db, { to: b.customer, kind: 'trip', go: { view: 'trips', ref: b.ref },
        en: [kind === 'due' ? 'Your balance is due today' : 'Your balance is due soon', b.ref + ' · ' + amt + ' to pay by ' + d + '. Pay it in Trips.'],
        ar: [kind === 'due' ? 'باقي المبلغ مستحق اليوم' : 'باقي المبلغ مستحق قريبًا', b.ref + ' · ' + amt + ' تُدفع قبل ' + d + '. ادفعها من رحلاتي.'] });
      sent.push({ ref: b.ref, kind: kind });
    });
    // a seat freed up on a full departure: the first ones waiting with an account get a message
    (db.waitlist || []).filter(function (w) { return w.status === 'waiting' && w.customer && w.date >= today; }).sort(function (a, b) { return a.at - b.at; }).forEach(function (w) {
      var p = ((db.extra || []).filter(function (x) { return x.id === w.program; })[0]) || { id: w.program, type: 'package', seats: 16 };
      var dep = pxDepartures(db, p, { all: true, n: 400 }).filter(function (x) { return x.d === w.date; })[0];
      if (!dep || dep.left < w.pax) return;
      w.status = 'notified'; w.notifiedAt = t;
      addNote(db, { to: w.customer, kind: 'trip', go: { view: 'home' },
        en: ['A seat opened up', 'The ' + w.date + ' departure you waited for has room again. Book it before it fills.'],
        ar: ['توفر مكان', 'موعد ' + w.date + ' الذي انتظرته أصبح فيه مكان. احجزه قبل أن يكتمل.'] });
      sent.push({ wait: w.id });
    });
    return sent;
  }
  function pxRemindDue(db) {
    var today = isoDay(now());
    return (db.bookings || []).some(function (b) {
      if (b.status === 'cancelled' || b.status === 'completed' || !b.start || !b.customer || today > b.start) return false;
      var B = pxBalance(db, b); if (B.owed < 1 || !B.due) return false;
      var kind = today >= B.due ? 'due' : (today >= isoDay(parseIso(B.due) - B.remindDays * PX_DAY) ? 'soon' : '');
      return kind && !(b.reminders || []).some(function (r) { return r.kind === kind; });
    }) || (db.waitlist || []).some(function (w) { return w.status === 'waiting' && w.customer && w.date >= today; });
  }
  function pxPricing(db, p) {
    var r = pxCfg(db, p).pricing || {}, ch = r.child || {}, sg = r.single || {}, vh = r.vehicle || {};
    var st = (db && db.settings) || {};
    return {
      child: { on: !!ch.on, from: pxNum(ch.from, 2), to: pxNum(ch.to, 11), pct: Math.min(100, Math.max(0, pxNum(ch.pct, 70))) },
      single: { on: !!sg.on && p.type !== 'day', usd: Math.max(0, pxNum(sg.usd, 0)) },
      seasons: (Array.isArray(r.seasons) ? r.seasons : []).filter(function (x) { return x && x.from && pxNum(x.pct, 0); }),
      tiers: (Array.isArray(r.tiers) ? r.tiers : []).filter(function (x) { return x && pxNum(x.min, 0) >= 2 && pxNum(x.pct, 0) > 0; })
        .map(function (x) { return { min: pxNum(x.min, 2), pct: pxNum(x.pct, 0) }; }).sort(function (a, b) { return a.min - b.min; }),
      vehicle: { on: !!vh.on, usd: Math.max(0, pxNum(vh.usd, 0)), cap: Math.max(1, pxNum(vh.cap, 4)) },
      cost: Math.max(0, pxNum(r.cost, 0)),
      depositPct: Math.min(100, Math.max(0, pxNum(r.depositPct, st.depositPct > 0 ? st.depositPct : 20))),
      balanceDays: Math.max(0, pxNum(r.balanceDays, 2)), remindDays: Math.max(0, pxNum(r.remindDays, 3))
    };
  }
  function pxSeason(P, iso) { return iso ? P.seasons.filter(function (x) { return iso >= x.from && iso <= (x.to || x.from); })[0] || null : null; }
  // what a booking costs before add-ons and codes: o = { date, adults, children, infants, singles, off (the deal, %) }
  function pxQuote(db, p, o) {
    o = o || {};
    var P = pxPricing(db, p), adults = Math.max(0, pxNum(o.adults, 1)), kids = P.child.on ? Math.max(0, pxNum(o.children, 0)) : 0;
    var inf = Math.max(0, pxNum(o.infants, 0)), pax = adults + kids, off = Math.max(0, pxNum(o.off, 0));
    var dep = o.date ? pxDepartures(db, p, { all: true, n: 400 }).filter(function (x) { return x.d === o.date; })[0] : null;
    var list = dep && dep.price ? dep.price : p.price;
    var sea = pxSeason(P, o.date), tier = P.tiers.filter(function (x) { return pax >= x.min; }).pop() || null;
    var base = list * (1 + (sea ? pxNum(sea.pct, 0) : 0) / 100) * (1 - (tier ? tier.pct : 0) / 100);
    var full = Math.round(base), unit = Math.round(base * (100 - off) / 100);
    var childUnit = Math.round(unit * P.child.pct / 100), childFull = Math.round(full * P.child.pct / 100);
    var vehicles = P.vehicle.on ? Math.max(1, Math.ceil(pax / P.vehicle.cap)) : 0;
    var gross = P.vehicle.on ? Math.round(vehicles * P.vehicle.usd * (1 + (sea ? pxNum(sea.pct, 0) : 0) / 100) * (100 - off) / 100) : adults * unit + kids * childUnit;
    var listUsd = P.vehicle.on ? Math.round(vehicles * P.vehicle.usd) : adults * Math.round(list) + kids * Math.round(list * P.child.pct / 100);
    var singles = P.single.on ? Math.min(Math.max(0, pxNum(o.singles, 0)), adults) : 0, singleUsd = singles * P.single.usd;
    return { pax: pax, adults: adults, kids: kids, inf: inf, singles: singles, unit: P.vehicle.on ? Math.round(gross / Math.max(1, pax)) : unit, childUnit: childUnit,
      fullUnit: full, childFull: childFull, list: Math.round(list), season: sea, seasonPct: sea ? pxNum(sea.pct, 0) : 0, tier: tier, tierPct: tier ? tier.pct : 0,
      vehicles: vehicles, vehicleUsd: P.vehicle.usd, perVehicle: P.vehicle.on, gross: gross, singleUsd: singleUsd, total: gross + singleUsd,
      listUsd: listUsd + singleUsd, depositPct: P.depositPct, balanceDays: P.balanceDays, pricing: P };
  }

  function nextCustomerId(db) {
    var n = 0;
    db.customers.forEach(function (c) { var m = /^c(\d+)$/.exec(c.id); if (m) n = Math.max(n, +m[1]); });
    return 'c' + String(n + 1).padStart(2, '0');
  }
  function nextRef(db, progId) {
    var n = 3200 + db.bookings.length;
    var ref;
    do { ref = 'TP-' + String(progId || 'TRIP').slice(0, 4).toUpperCase() + '-' + (n++); } while (db.bookings.some(function (b) { return b.ref === ref; }));
    return ref;
  }
  function addNote(db, o) {
    db.notes = db.notes || [];
    db.notes.unshift(Object.assign({ id: uid('n'), at: now(), to: '*' }, o));
    if (db.notes.length > 300) db.notes.length = 300;
  }
  function threadFor(db, cid, subject) {
    var t = db.threads.filter(function (x) { return x.customer === cid; })[0];
    if (!t) {
      t = { id: uid('t'), customer: cid, booking: '', subject: subject || 'Message', status: 'open', assignee: '', unread: 0, msgs: [] };
      db.threads.unshift(t);
    }
    return t;
  }
  function logPoints(cu, pts, en, ar) {
    if (!cu || !pts) return;
    cu.pointsLog = cu.pointsLog || [];
    cu.pointsLog.unshift({ at: now(), pts: pts, en: en, ar: ar || en });
    if (cu.pointsLog.length > 60) cu.pointsLog.length = 60;
  }
  function audit(db, what, target) {
    db.audit = db.audit || [];
    db.audit.unshift({ who: 'web', what: what, target: target, at: now() });
  }

  // ---------- Website: accounts ----------
  function accounts() {
    var db = load();
    if (!db) return null;
    var t = now();
    return db.customers.filter(function (c) { return c.login && c.status !== 'blocked'; }).map(function (c) {
      var trips = db.bookings.filter(function (b) { return b.customer === c.id && b.status !== 'cancelled'; })
        .sort(function (a, b) { return parseIso(a.start) - parseIso(b.start); })
        .map(function (b) {
          return { id: b.program, ref: b.ref, date: fmtDate(b.start, 'en', 'long'), dateAr: fmtDate(b.start, 'ar'), past: parseIso(b.end || b.start) < t || b.status === 'completed',
            held: b.status === 'pending' && b.pay === 'awaiting' };
        });
      return { id: c.id, phone: c.login.phone, pass: c.login.pass, name: c.name, email: c.email || '', trips: trips };
    });
  }
  function register(o) {
    var db = load();
    var g = chatLocal(), lead = g && db ? customerById(db, g.cid) : null;
    var useLead = !!(lead && lead.lead);
    var id = useLead ? lead.id : (db ? nextCustomerId(db) : 'c' + Date.now().toString(36));
    var parts = String(o.name || '').trim().split(/\s+/);
    var rec = {
      id: id, first: parts[0] || 'Guest', last: parts.slice(1).join(' '), name: String(o.name || '').trim() || 'Guest',
      country: 'EG', resident: true, email: String(o.email || '').trim(), phone: '+20 ' + egMobile(o.phone).replace(/(\d{3})(\d{3})(\d+)/, '$1 $2 $3'),
      points: 0, wallet: 0, joined: isoDay(now()), lastSeen: 0, nid: '', status: 'active', note: 'Signed up on the website', wa: true,
      login: { phone: egMobile(o.phone), pass: o.pass }, source: 'website'
    };
    if (o.waOpt) rec.waOpt = { on: true, at: now(), src: 'signup' };
    signIn(id);
    trackEvent('signup');
    return update(function (d) {
      var ld = useLead ? customerById(d, id) : null;
      if (ld && ld.lead) {
        // the visitor who chatted first: the same record becomes the account
        ['first', 'last', 'name', 'email', 'phone', 'login', 'waOpt'].forEach(function (k) { if (rec[k]) ld[k] = rec[k]; });
        delete ld.lead;
        d.threads.forEach(function (t) { if (t.customer === id && t.guest) { t.guest = false; t.linkedAt = now(); } });
        ld.note = 'Signed up on the website after chatting';
        ld.wa = true;
        addNote(d, { to: id, kind: 'voucher', go: { view: 'vouchers' }, en: ['Welcome to TourPass', 'Your account is ready. Your chat with our team is in Messages.'], ar: ['أهلًا بك في TourPass', 'حسابك جاهز. محادثتك مع فريقنا في الرسائل.'] });
        audit(d, 'New account on the website (after a chat)', ld.name);
        return id;
      }
      if (d.customers.some(function (c) { return c.id === id; })) { rec.id = id = nextCustomerId(d); signIn(id); }
      d.customers.push(rec);
      addNote(d, { to: id, kind: 'voucher', go: { view: 'vouchers' }, en: ['Welcome to TourPass', 'Your account is ready. Vouchers and trips will show up here.'], ar: ['أهلًا بك في TourPass', 'حسابك جاهز. ستظهر القسائم والرحلات هنا.'] });
      audit(d, 'New account on the website', rec.name);
      return id;
    });
  }
  function setPassword(customerId, pass) {
    return update(function (d) {
      var c = customerById(d, customerId);
      if (c) c.login = Object.assign({}, c.login || {}, { pass: pass });
    });
  }
  function contact(o) {
    return update(function (d) {
      var email = String(o.email || '').trim().toLowerCase();
      var c = d.customers.filter(function (x) { return (x.email || '').toLowerCase() === email; })[0];
      if (!c) {
        var parts = String(o.name || '').trim().split(/\s+/);
        c = { id: nextCustomerId(d), first: parts[0] || 'Guest', last: parts.slice(1).join(' '), name: String(o.name || '').trim(), country: 'EG', resident: false,
          email: String(o.email || '').trim(), phone: '', points: 0, wallet: 0, joined: isoDay(now()), lastSeen: 0, nid: '', status: 'active', note: 'Website enquiry', source: 'website', wa: false };
        d.customers.push(c);
      }
      var t = { id: uid('t'), customer: c.id, booking: '', subject: o.subject || 'Website enquiry', status: 'open', assignee: '', unread: 1,
        msgs: [{ me: false, text: String(o.msg || '').trim(), at: 'Today ' + stamp() }] };
      d.threads.unshift(t);
      audit(d, 'Contact form message', c.name);
      return t.id;
    });
  }
  function subscribe(email) {
    return update(function (d) {
      d.subscribers = d.subscribers || [];
      var e = String(email || '').trim().toLowerCase();
      if (e && d.subscribers.indexOf(e) < 0) d.subscribers.push(e);
    });
  }

  // ---------- Booking page and App: new bookings ----------
  // o: { program, pax, start (iso), method, name, email, phone, customer, totalUsd, paidUsd, pay, status, cur, voucher, walletUsed, pointsUsed, earn, source }
  // A card kept at checkout, as a token: brand, last 4 digits, expiry and name only.
  function keepCard(cu, c) {
    var last4 = String(c.last4 || '').replace(/\D/g, '').slice(-4);
    if (last4.length !== 4 || !c.brand) return;
    var list = (cu.cards || []).filter(function (x) { return !(x.brand === c.brand && x.last4 === last4); });
    list.unshift({ id: 'tok_' + Math.random().toString(36).slice(2, 10), brand: String(c.brand), last4: last4,
      mm: String(c.mm || '').slice(0, 2), yy: String(c.yy || '').slice(0, 2), name: String(c.name || '').slice(0, 40), added: now() });
    cu.cards = list.slice(0, 3);
  }
  function book(o) {
    return Promise.all([ready(), programmes()]).then(function (r) {
      var progs = r[1];
      var result = null;
      var dbx = fresh();
      var p = progs.filter(function (x) { return x.id === o.program; })[0] || progs[0];
      var cid = o.customer;
      if (!cid) {
        var ph = egMobile(o.phone), em = String(o.email || '').trim().toLowerCase();
        var hit = dbx.customers.filter(function (c) {
          return (ph && c.login && c.login.phone === ph) || (ph && egMobile(c.phone) === ph) || (em && (c.email || '').toLowerCase() === em);
        })[0];
        if (hit) cid = hit.id;
        else {
          var parts = String(o.name || '').trim().split(/\s+/);
          var rec = { id: nextCustomerId(dbx), first: parts[0] || 'Guest', last: parts.slice(1).join(' '), name: String(o.name || '').trim() || 'Guest',
            country: 'EG', resident: true, email: String(o.email || '').trim(), phone: ph ? '+20 ' + ph.replace(/(\d{3})(\d{3})(\d+)/, '$1 $2 $3') : '',
            points: 0, wallet: 0, joined: isoDay(now()), lastSeen: 0, nid: '', status: 'active', note: 'Booked on the website', source: 'website', wa: true,
            login: ph ? { phone: ph, pass: 'tourpass' + ph.slice(-4) } : undefined };
          dbx.customers.push(rec);
          cid = rec.id;
        }
      }
      var cu = customerById(dbx, cid);
      // Paying for a booking already waiting for this traveller (a trip they picked
      // before signing in, or a code they never paid): that booking is confirmed in
      // place, keeping its reference, dates and agent, instead of booking it twice.
      var heldB = o.payFor ? dbx.bookings.filter(function (x) { return x.ref === o.payFor && x.customer === cid && x.status === 'pending' && x.pay === 'awaiting'; })[0] || null : null;
      if (heldB) p = progs.filter(function (x) { return x.id === heldB.program; })[0] || p;
      var days = durDays(p);
      var startMs = parseIso(o.start) || (heldB ? parseIso(heldB.start) : 0) || (now() + 21 * DAY);
      var ref = heldB ? heldB.ref : (o.ref || nextRef(dbx, p.id));
      var paxN = o.pax || (heldB ? heldB.pax : 0) || 1;
      var unit = o.unitUsd || Math.round(p.price * (100 - dealOff(dbx, p.id)) / 100);
      // the traveller's own version of the programme's route: what they removed, swapped or
      // added along the way, and extra nights (a booking already waiting keeps its own)
      var cq = heldB && heldB.custom ? null : (o.custom ? routeQuote(dbx, p.id, paxN, o.custom) : null);
      if (cq && !cq.n) cq = null;
      var keptCz = heldB && heldB.custom ? heldB.custom : null;
      days += cq ? cq.nights : (keptCz ? keptCz.nights || 0 : 0);
      // add-ons chosen with the trip (a vehicle, activities, an event night, services)
      var adq = o.addons && o.addons.length ? addonQuote(dbx, p.id, paxN, days, o.addons) : (heldB && heldB.addons ? { lines: heldB.addons.filter(function (l) { return l.src !== 'route'; }), usd: r2(heldB.addons.filter(function (l) { return l.src !== 'route'; }).reduce(function (a, l) { return a + (l.total || 0); }, 0)), cost: 0 } : null);
      var czAdd = cq ? cq.addUsd : (keptCz ? keptCz.addUsd || 0 : 0), czCut = cq ? cq.creditUsd : (keptCz ? keptCz.creditUsd || 0 : 0);
      var adUsd = r2((adq ? adq.usd : 0) + czAdd);
      var total = o.totalUsd !== undefined ? o.totalUsd : r2(unit * paxN + adUsd - czCut);
      var paid = o.paidUsd !== undefined ? o.paidUsd : 0;
      var status = o.status || (paid > 0 ? 'confirmed' : 'pending');
      var pay = o.pay || (paid >= total ? 'paid' : (paid > 0 ? 'deposit' : 'awaiting'));
      var trav = [];
      for (var k = 0; k < paxN; k++) trav.push({ name: heldB && heldB.travellers && heldB.travellers[k] ? heldB.travellers[k].name : (k === 0 ? (cu ? cu.name : o.name || '') : 'Traveller ' + (k + 1)) });
      var b = {
        ref: ref, customer: cid, program: p.id, start: isoDay(startMs), end: isoDay(startMs + (days - 1) * DAY), days: days,
        pax: paxN, cur: o.cur || 'usd', method: o.method || 'card', totalUsd: total, paidUsd: paid,
        status: status, pay: pay, step: status === 'pending' ? 0 : 1, guide: '', created: heldB && !(paid > 0) ? heldB.created : now(), notes: o.notes || (heldB ? heldB.notes : '') || '', dealOff: dealOff(dbx, p.id),
        travellers: trav, source: heldB ? heldB.source || 'website' : (o.source || 'website')
      };
      // What the traveller was charged against the list price: the programme's deal, a voucher
      // or an agent's coupon, points and wallet money (Deals & vouchers → Discounts & profitability,
      // and the customer's history).
      // An agent's coupon (its discount in agentOff) and a TourPass voucher can both apply; the
      // App sends an agent's code as its voucher, so the two are told apart by agentOff.
      var agCode = o.agentOff ? String(o.agentCode || o.voucher || '').trim().toUpperCase() : '';
      var vCode = String(o.voucher || '').trim().toUpperCase();
      if (vCode && vCode === agCode) vCode = '';
      var ptsUsd = r2((o.pointsUsed || 0) / 20);
      var listT = r2(Math.max(unit, Math.round(p.price || unit)) * paxN), grossT = r2(unit * paxN);
      // children, infants and single rooms priced by the programme (pxQuote): its own list and gross
      if (o.px) { listT = r2(Math.max(o.px.total, o.px.listUsd)); grossT = r2(o.px.total); b.kids = o.px.kids || 0; b.inf = o.px.inf || 0; b.singles = o.px.singles || 0; }
      var gap = r2(Math.max(0, grossT + adUsd - czCut - total - ptsUsd));
      var codeUsd = agCode ? r2(o.agentOff) : (vCode ? gap : 0), vUsd = agCode && vCode ? r2(Math.max(0, gap - codeUsd)) : 0;
      b.disc = heldB && heldB.disc && o.unitUsd === undefined ? heldB.disc : {
        list: listT, deal: b.dealOff || 0, dealUsd: r2(Math.max(0, listT - grossT)),
        code: agCode || vCode, codeKind: agCode ? 'agent' : (vCode ? 'voucher' : ''), codeUsd: codeUsd, vcode: agCode ? vCode : '', vUsd: vUsd,
        points: o.pointsUsed || 0, pointsUsd: ptsUsd, walletUsd: r2(o.walletUsed || 0),
        other: r2(Math.max(0, gap - codeUsd - vUsd))
      };
      if (vCode) b.voucher = vCode;
      if (adq && adq.lines.length) {
        b.addons = adq.lines; b.addonsUsd = adq.usd;
        if (!heldB || !heldB.addons) addonSeats(dbx, adq.lines, 1);
      }
      // the route changes: what they add is an add-on line (its own commission rate, the add-on
      // report); what they take out comes off the total
      if (cq) {
        var czLines = cq.lines.filter(function (l) { return l.total > 0; }).map(function (l) {
          return { id: l.id, kind: l.kind, group: l.group || '', en: l.en, ar: l.ar, unit: l.unit, price: l.qty ? r2(l.total / l.qty) : l.total, qty: l.qty, days: days, total: l.total, cost: l.cost, date: l.date || '', src: 'route', op: l.op, w: l.w, from: l.from || '', nights: l.nights || 0 };
        });
        b.custom = { v: cq.v, at: now(), lines: cq.lines, addUsd: cq.addUsd, creditUsd: cq.creditUsd, nights: cq.nights, n: cq.n, cost: cq.cost };
        if (czLines.length) {
          b.addons = (b.addons || []).concat(czLines); b.addonsUsd = r2((b.addonsUsd || 0) + cq.addUsd);
          addonSeats(dbx, czLines, 1);
        }
      } else if (keptCz) {
        b.custom = keptCz;
        var keptLines = (heldB.addons || []).filter(function (l) { return l.src === 'route'; });
        if (keptLines.length) { b.addons = (b.addons || []).concat(keptLines); b.addonsUsd = r2((b.addonsUsd || 0) + (keptCz.addUsd || 0)); }
      }
      // the visitor and the marketing touch (UTM) that led here, for Visitors and Campaigns
      if (b.source !== 'admin') {
        var sgx = clickSignals(), tcx = readTouch();
        b.vid = sgx.vid;
        if (heldB && heldB.utm) b.utm = heldB.utm;
        else if (tcx) b.utm = { src: tcx.src, med: tcx.med, camp: tcx.camp, cnt: tcx.cnt || '' };
      }
      // Held for the traveller until they pay: no payment has been started, so nothing
      // waits under Payments; the booking itself shows as awaiting payment.
      if (o.held && !heldB) { b.held = true; b.heldAt = now(); }
      if (heldB && status === 'pending' && heldB.held) { b.held = true; b.heldAt = heldB.heldAt || heldB.created; }
      // Agent or affiliate: a code typed at checkout (theirs or one of their coupons),
      // else this browser's referral link, else the traveller's account (they opened
      // the link on another device). A held booking keeps the agent it came in with.
      var agx = null, agVia = '', hitc = null, rf = null, Sx = agentSettings(dbx);
      var keptAg = heldB && heldB.agent ? agentIn(dbx, heldB.agent) : null;
      if (keptAg) {
        ['agent', 'agentCode', 'agentVia', 'agentSrc', 'agentCamp', 'agentCoupon', 'agentRate', 'commBlock'].forEach(function (f) { if (heldB[f] !== undefined) b[f] = heldB[f]; });
        if (o.agentOff) b.agentOff = o.agentOff; else if (heldB.agentOff) b.agentOff = heldB.agentOff;
        b.comm = heldB.comm ? clone(heldB.comm) : commTerms(dbx, keptAg, p.id, days, now());
        b.comm.total = total; b.comm.pax = b.pax; b.comm.days = days;
        if (paid > 0 && !b.commBlock) {
          var usdK = b.comm.mode === 'net' ? commNet(dbx, Object.assign({}, b, { totalUsd: total }), b.comm) : r2(total * (b.comm.rate || 0) / 100), tK = (p.en && p.en.title) || p.id, tKA = (p.ar && p.ar.title) || tK;
          affNote(dbx, keptAg.id, 'booking', ['Payment received · ' + ref + ' · ' + usd0(paid), tK + ' · commission ' + usd0(usdK) + ' pending'],
            ['تم استلام الدفع · ' + ref + ' · ' + usd0(paid), tKA + ' · عمولة ' + usd0(usdK) + ' معلقة'], now(), { ref: ref, usd: usdK });
        }
      }
      if (!keptAg && o.agentCode) { hitc = codeLookup(dbx, o.agentCode); agVia = o.agentVia || 'code'; }
      if (!keptAg && !hitc && o.voucher) { hitc = codeLookup(dbx, o.voucher); agVia = 'code'; }
      if (hitc) agx = hitc.agent;
      if (!agx && !keptAg && o.useRef !== false) {
        rf = refNow();
        if (rf) {
          agx = agentIn(dbx, rf.agent); agVia = rf.via || 'link';
          // A link made from a coupon (#/a/HANA10): the coupon is the code used.
          if (rf.coupon) { hitc = codeLookup(dbx, rf.code); if (!hitc || hitc.agent.id !== rf.agent) hitc = null; }
        }
      }
      if (!agx && !keptAg && o.useRef !== false && cu && cu.ref && Date.now() - (cu.ref.at || 0) < Sx.windowDays * DAY) {
        var ax2 = agentIn(dbx, cu.ref.agent);
        if (ax2 && ax2.status === 'active') { agx = ax2; agVia = 'device'; rf = cu.ref; }
      }
      if (agx) {
        var tnow = now();
        b.agent = agx.id; b.agentCode = agx.code; b.agentVia = agVia;
        if (hitc && hitc.coupon) {
          b.agentCoupon = hitc.coupon.code;
          var cpx = (agx.coupons || []).filter(function (x) { return x.code === hitc.coupon.code; })[0];
          if (cpx) cpx.used = (cpx.used || 0) + 1;
        }
        var rr = rf || (agVia === 'code' ? null : refNow());
        if (rr && (rr.agent === agx.id)) { if (rr.src) b.agentSrc = rr.src; if (rr.camp) b.agentCamp = rr.camp; }
        if (!b.agentSrc) b.agentSrc = 'direct';
        if (o.agentOff) b.agentOff = o.agentOff;
        b.comm = commTerms(dbx, agx, p.id, days, tnow);
        b.comm.total = total; b.comm.pax = b.pax; b.comm.days = days;
        b.agentRate = b.comm.rate;
        var selfx = selfReferral(dbx, agx, cu, o);
        if (selfx) { b.commBlock = 'self'; fraudAlert(dbx, agx.id, 'self', 90, { ref: ref, match: selfx }, tnow); }
        if (cu && !cu.referredBy) cu.referredBy = agx.id;
        if (cu) cu.ref = { agent: agx.id, code: agx.code, at: Date.now(), via: agVia, src: b.agentSrc || '', camp: b.agentCamp || '' };
        b.comm.addons = adUsd;
        var usdC = commAt(dbx, total, adUsd, b.comm.rate), titleN = (p.en && p.en.title) || p.id, titleNA = (p.ar && p.ar.title) || titleN;
        if (selfx) affNote(dbx, agx.id, 'booking', ['Booking not eligible · ' + ref, 'It was made with your own details or from your own device, so it earns no commission.'],
          ['حجز غير مؤهل · ' + ref, 'تم ببياناتك أو من جهازك، لذلك لا يحتسب عمولة.'], tnow, { ref: ref });
        else affNote(dbx, agx.id, 'booking', ['New booking · ' + ref + ' · ' + usd0(total), titleN + ' · ' + (paid > 0 ? 'commission ' + usd0(usdC) + ' pending' : 'waiting for the traveller\u2019s payment')],
          ['حجز جديد · ' + ref + ' · ' + usd0(total), titleNA + ' · ' + (paid > 0 ? 'عمولة ' + usd0(usdC) + ' معلقة' : 'بانتظار دفع المسافر')], tnow, { ref: ref, usd: usdC });
      }
      if (heldB) {
        dbx.bookings[dbx.bookings.indexOf(heldB)] = b;
        // a Fawry code or transfer that was waiting for this booking is replaced by this payment
        dbx.txs = dbx.txs.filter(function (x) { return !(x.booking === ref && x.kind === 'payment' && x.status === 'pending'); });
      } else dbx.bookings.unshift(b);
      var txBase = { booking: ref, customer: cid, method: b.method, cur: b.cur, at: now(), ref: o.payRef || '', payer: o.payer || '' };
      if (o.payExpires) txBase.expires = o.payExpires;
      if (paid > 0) dbx.txs.unshift(Object.assign({ id: 'TX-' + (12000 + dbx.txs.length), kind: 'payment', usd: paid, status: 'succeeded' }, txBase));
      if (status === 'pending' && !b.held) dbx.txs.unshift(Object.assign({ id: 'TX-' + (12000 + dbx.txs.length), kind: 'payment', usd: o.dueUsd || Math.round(total * ((dbx.settings.depositPct || 20) / 100)), status: 'pending' }, txBase));
      if (cu) {
        if (o.walletUsed) cu.wallet = Math.max(0, Math.round((cu.wallet - o.walletUsed) * 100) / 100);
        if (o.pointsUsed) cu.points = Math.max(0, cu.points - o.pointsUsed);
        if (o.earn) { cu.points += o.earn; logPoints(cu, o.earn, ((p.en && p.en.title) || p.id) + ' · booking', ((p.ar && p.ar.title) || (p.en && p.en.title) || p.id) + ' · حجز'); }
        if (o.pointsUsed) logPoints(cu, -o.pointsUsed, 'Points used on ' + ref, 'نقاط مستخدمة في ' + ref);
        if (o.saveCard) keepCard(cu, o.saveCard);
        if (o.waOpt && cu.phone) waOptIn(cu, true, 'booking');
        cu.lastSeen = 0;
      }
      if (o.voucher) dbx.vouchers.forEach(function (v) { if (v.code === o.voucher) v.used = (v.used || 0) + 1; });
      var title = (p.en && p.en.title) || p.id, titleAr = (p.ar && p.ar.title) || title;
      if (b.held && !heldB) addNote(dbx, { to: cid, kind: 'trip', go: { view: 'trips', ref: ref },
        en: ['Saved in your bookings · ' + ref, title + ' · waiting for your payment'],
        ar: ['محفوظة في حجوزاتك · ' + ref, titleAr + ' · بانتظار الدفع'] });
      else addNote(dbx, { to: cid, kind: 'trip', go: { view: 'trips', trip: 0 },
        en: [status === 'pending' ? 'Booking received · ' + ref : 'Booking confirmed · ' + ref, title + ' · ' + fmtDate(b.start, 'en')],
        ar: [status === 'pending' ? 'تم استلام الحجز · ' + ref : 'تم تأكيد الحجز · ' + ref, titleAr + ' · ' + fmtDate(b.start, 'ar')] });
      audit(dbx, heldB ? 'Payment for a booking waiting for it (' + (o.source || 'website') + ')' : (b.held ? 'Trip picked before signing in, held as a booking' : 'New booking (' + (o.source || 'website') + ')'), ref);
      if (b.source !== 'admin') aiBooked(dbx, ref, cid, !!b.held, p.id);
      save(dbx);
      result = { ref: ref, customer: cid, booking: b };
      if (b.source !== 'admin') trackEvent(b.held ? 'pick' : 'book', ref);
      // A trip picked before signing in and now booked anyway is no longer waiting.
      var pk0 = savedGet();
      if (pk0 && !b.held && pk0.program === p.id) rdel(PICK_KEY);
      var was = session();
      if (o.signIn !== false && !(was && was.customer === cid)) signIn(cid, 'booking');
      return result;
    });
  }

  // ---------- a trip picked before signing in ----------
  // A visitor who chooses a trip and is then asked to sign in or open an account keeps
  // the choice on this device for a week. Signing in turns it into a booking held for
  // them (awaiting payment), and the App opens on it so they can pay.
  var PICK_KEY = 'tp-pick-v1', PICK_READY = 'tp-pick-ready-v1', PICK_DAYS = 7;
  function savedGet() {
    try {
      var x = JSON.parse(rget(PICK_KEY) || 'null');
      return x && x.program && Date.now() - (x.at || 0) < PICK_DAYS * DAY ? x : null;
    } catch (e) { return null; }
  }
  // o: { program, pax?, start? (iso day), from? }
  function savedSet(o) {
    if (!o || !o.program) return null;
    var n = parseInt(o.pax, 10);
    var x = { program: String(o.program), pax: n >= 1 && n <= 12 ? n : 0, start: /^\d{4}-\d{2}-\d{2}$/.test(String(o.start || '')) ? o.start : '',
      from: o.from === 'booking page' ? 'booking page' : 'website', at: Date.now() };
    rset(PICK_KEY, JSON.stringify(x));
    return x;
  }
  function savedClear() { rdel(PICK_KEY); }
  // After signing in or opening an account: the pick becomes a held booking of the
  // signed-in traveller (picked again: the one already waiting is updated). Resolves
  // with { ref } or null; the App then shows it once (savedReady).
  function savedClaim(opts) {
    var x = savedGet(), s = session();
    if (!x || !s) return Promise.resolve(null);
    rdel(PICK_KEY);
    var mark = function (ref) {
      if (ref) rset(PICK_READY, JSON.stringify({ ref: ref, customer: s.customer, fresh: !!(opts && opts.fresh), at: Date.now() }));
      return ref ? { ref: ref } : null;
    };
    return ready().then(function () {
      var db0 = load();
      var same = db0 ? db0.bookings.filter(function (b) { return b.customer === s.customer && b.program === x.program && b.held && b.status === 'pending' && b.pay === 'awaiting'; })[0] : null;
      if (!same) {
        return book({ program: x.program, pax: x.pax || 1, start: x.start || undefined, customer: s.customer, held: true, status: 'pending', pay: 'awaiting', paidUsd: 0,
          method: 'card', source: x.from, signIn: false, notes: 'Picked before signing in; held until the traveller pays.' }).then(function (r) { return mark(r && r.ref); });
      }
      return update(function (d) {
        d.bookings.forEach(function (b) {
          if (b.ref !== same.ref) return;
          var st = x.start ? parseIso(x.start) : 0;
          if (st) { b.start = isoDay(st); b.end = isoDay(st + ((b.days || 1) - 1) * DAY); }
          if (x.pax && x.pax !== b.pax) {
            var unit = b.totalUsd / Math.max(1, b.pax);
            b.pax = x.pax; b.totalUsd = Math.round(unit * x.pax);
            if (b.comm) { b.comm.total = b.totalUsd; b.comm.pax = b.pax; }
            b.travellers = b.travellers || [];
            while (b.travellers.length < x.pax) b.travellers.push({ name: 'Traveller ' + (b.travellers.length + 1) });
            b.travellers.length = x.pax;
          }
        });
      }).then(function () { return mark(same.ref); });
    }).catch(function () { return null; });
  }
  // The held booking the App should open on, once, for whoever is signed in now.
  function savedReady() {
    try {
      var x = JSON.parse(rget(PICK_READY) || 'null'), s = session();
      return x && x.ref && s && x.customer === s.customer && Date.now() - (x.at || 0) < DAY ? x : null;
    } catch (e) { return null; }
  }
  function savedSeen() { rdel(PICK_READY); }

  // A payment that did not go through (declined, short of funds, expired…), so
  // the Admin sees it under Payments → Failed. Only for a known traveller.
  function payFailed(o) {
    return ready().then(function () {
      var dbx = fresh();
      var cid = o.customer || (session() && session().customer) || '';
      if (!cid || !customerById(dbx, cid)) return null;
      var tx = { id: 'TX-' + (14000 + dbx.txs.length), kind: 'payment', booking: '', customer: cid, method: o.method || 'card', cur: o.cur || 'usd',
        usd: o.usd || 0, status: 'failed', at: now(), reason: o.reason || '', payer: o.payer || '', program: o.program || '' };
      dbx.txs.unshift(tx);
      audit(dbx, 'Payment did not go through (' + (o.reason || 'failed') + ')', (o.payer || o.method || '') + ' · $' + (o.usd || 0));
      dbx.logOut = capLog([{ at: now(), ch: 'payment', what: 'Payment did not go through · ' + (o.method || 'card') + ' · $' + (o.usd || 0), to: logMaskOn(dbx) ? maskText(o.payer || '') : String(o.payer || ''), ok: false, why: String(o.reason || 'failed').slice(0, 80), where: logWhere() }].concat(dbx.logOut || []), LOG_CAP.logOut);
      save(dbx);
      return tx;
    });
  }
  function findBooking(ref) {
    var db = load();
    if (!db) return null;
    var r = String(ref || '').trim().toUpperCase();
    return db.bookings.filter(function (b) { return b.ref.toUpperCase() === r; })[0] || null;
  }
  function settings() {
    var db = load();
    return (db && db.settings) || null;
  }

  // ---------- client App ----------
  var APP_STEP = function (b) { return b.status === 'cancelled' ? 0 : Math.min(4, Math.max(1, b.step || 0)); };
  function tierOf(db, pts) {
    var t = db.tiers[0];
    db.tiers.forEach(function (x) { if (pts >= x.from) t = x; });
    return t;
  }
  function audienceMatch(db, c, aud) {
    if (!aud || aud === 'all') return true;
    var t = now();
    var at = function (b) { return parseIso(b.start); };
    if (aud === 'upcoming') return db.bookings.some(function (b) { return b.customer === c.id && b.status !== 'cancelled' && at(b) > t && at(b) - t < 30 * DAY; });
    if (aud === 'residents') return !!c.resident;
    if (aud === 'lapsed') return !db.bookings.some(function (b) { return b.customer === c.id && t - at(b) < 365 * DAY; });
    if (aud === 'pharaoh' || aud === 'nile' || aud === 'explorer') return tierOf(db, c.points).id === aud;
    return true;
  }
  function notesFor(db, c) {
    var hidden = (db.hiddenNotes && db.hiddenNotes[c.id]) || [];
    var tnow = now() + 60000;
    return (db.notes || []).filter(function (n) {
      if (hidden.indexOf(n.id) > -1) return false;
      if (n.at > tnow) return false;   // scheduled for later
      if (n.to === c.id) return true;
      if (n.to === '*') return audienceMatch(db, c, n.aud) && (!n.since || parseIso(c.joined) <= n.at);
      return false;
    });
  }

  // Builds the App's lists in place from the database; returns the client's state.
  function baseOf(arr) {
    if (!arr.__base) Object.defineProperty(arr, '__base', { value: arr.slice(), enumerable: false });
    return arr.__base;
  }
  function client(D) {
    var db = load();
    if (!db) return null;
    var c = currentCustomer();
    if (!c) return null;
    var t = now();
    // vouchers
    if (D.VOUCHERS) {
      var base = baseOf(D.VOUCHERS);
      var byCode = {};
      base.forEach(function (v) { byCode[v.code] = v; });
      var scopeEn = { all: 'any booking', residents: 'for residents', groups: 'group bookings of 6+', luxor: 'in Luxor', cruise: 'the Nile cruise' };
      var scopeAr = { all: 'أي حجز', residents: 'للمقيمين', groups: 'حجوزات المجموعات من ٦', luxor: 'في الأقصر', cruise: 'الرحلة النيلية' };
      var live = db.vouchers.filter(function (v) {
        return v.active && parseIso(v.expires) + DAY > t && (!v.limit || (v.used || 0) < v.limit) && (v.scope !== 'residents' || c.resident) &&
          (!v.customer || v.customer === c.id);
      });
      D.VOUCHERS.length = 0;
      live.forEach(function (v, i) {
        var o = byCode[v.code];
        var val = v.kind === 'pct' ? v.value + '%' : (v.kind === 'flat' ? '$' + v.value : '');
        var valAr = v.kind === 'pct' ? arNum(v.value) + '٪' : (v.kind === 'flat' ? arNum(v.value) + ' دولارًا' : '');
        var sEn = scopeEn[v.scope] || v.scope, sAr = scopeAr[v.scope] || v.scope;
        D.VOUCHERS.push({
          code: v.code, kind: v.kind, value: v.value,
          title: o ? o.title : (v.kind === 'addon' ? 'Free add-on ' + sEn : val + ' off ' + sEn),
          titleAr: o ? o.titleAr : (v.kind === 'addon' ? 'إضافة مجانية ' + sAr : valAr + ' على ' + sAr),
          terms: o ? o.terms : 'Use code ' + v.code + ' at checkout.' + (v.limit ? ' First ' + v.limit + ' bookings only.' : ''),
          termsAr: o ? o.termsAr : 'استخدم الكود ' + v.code + ' عند الدفع.' + (v.limit ? ' لأول ' + arNum(v.limit) + ' حجز فقط.' : ''),
          expires: fmtDate(v.expires, 'en'), expiresAr: fmtDate(v.expires, 'ar'),
          dark: i === 0
        });
      });
    }
    // loyalty tiers and rewards
    if (D.TIERS) {
      var tb = {};
      baseOf(D.TIERS).forEach(function (x) { tb[x.id] = x; });
      var tiers = db.tiers.slice().sort(function (a, b) { return a.from - b.from; }).map(function (x) {
        var o = tb[x.id];
        var perks = o ? o.perks.slice() : [];
        if (perks.length) perks[0] = [x.earn + '% back as points', arNum(x.earn) + '٪ تُرد كنقاط'];
        else perks = [[x.earn + '% back as points', arNum(x.earn) + '٪ تُرد كنقاط']];
        return { id: x.id, en: x.en, ar: x.ar, from: x.from, earn: x.earn, perks: perks };
      });
      D.TIERS.length = 0;
      tiers.forEach(function (x) { D.TIERS.push(x); });
    }
    if (D.REDEEM) {
      var rb = {};
      baseOf(D.REDEEM).forEach(function (x) { rb[x.id] = x; });
      var rewards = db.rewards.filter(function (x) { return x.active; }).map(function (x) {
        var o = rb[x.id];
        return Object.assign({}, o || { kind: 'addon', value: 0, feature: 'reward-' + x.id,
          perksEn: ['Redeem with points, no cash needed', 'Added to your next booking', 'Planner confirms the details'],
          perksAr: ['يُستبدل بالنقاط دون دفع', 'يُضاف إلى حجزك القادم', 'يؤكد المخطط التفاصيل'] }, { id: x.id, en: x.en, ar: x.ar, pts: x.pts, hours: x.hours });
      });
      D.REDEEM.length = 0;
      rewards.forEach(function (x) { D.REDEEM.push(x); });
    }
    if (D.METHODS) {
      var on = (db.settings && db.settings.methods) || {};
      var keep = baseOf(D.METHODS).filter(function (m) { return on[m.id] !== false; });
      if (keep.length) { D.METHODS.length = 0; keep.forEach(function (m) { D.METHODS.push(m); }); }
    }
    if (D.LANGS) {
      var lon = (db.settings && db.settings.langs) || [];
      var onL = function (id) { if (Array.isArray(lon)) { var r = lon.filter(function (x) { return x && x.id === id; })[0]; return !!r && r.on !== false; } return lon[id] !== false; };
      var lk = baseOf(D.LANGS).filter(function (l) { return l.id === 'en' || l.id === 'ar' || onL(l.id); });
      D.LANGS.length = 0;
      lk.forEach(function (l) { D.LANGS.push(l); });
    }
    // trips
    if (D.MY_TRIPS) {
      var mine = db.bookings.filter(function (b) { return b.customer === c.id; });
      var live2 = mine.filter(function (b) { return b.status !== 'completed' && b.status !== 'cancelled'; }).sort(function (a, b) { return parseIso(a.start) - parseIso(b.start); });
      var past = mine.filter(function (b) { return b.status === 'completed'; }).sort(function (a, b) { return parseIso(b.start) - parseIso(a.start); });
      var gone = mine.filter(function (b) { return b.status === 'cancelled'; }).sort(function (a, b) { return b.created - a.created; });
      D.MY_TRIPS.length = 0;
      live2.concat(past, gone).forEach(function (b) {
        var done = b.status === 'completed';
        var pax = b.pax || 1;
        var arPax = pax === 1 ? (done ? 'سافر واحد' : 'مسافر واحد') : (pax === 2 ? (done ? 'سافر اثنان' : 'مسافران') : arNum(pax) + (done ? ' سافروا' : ' مسافرين'));
        var g = (db.guides || []).filter(function (x) { return x.id === b.guide; })[0];
        D.MY_TRIPS.push({
          id: b.program, ref: b.ref, when: [fmtDate(b.start, 'en'), fmtDate(b.start, 'ar')],
          members: [pax + (done ? ' travelled' : ' travelling'), arPax],
          step: APP_STEP(b), current: b.status === 'travelling' ? (b.current || 0) : (b.current === undefined ? null : b.current),
          done: done, cancelled: b.status === 'cancelled', bookedHrsAgo: Math.max(0, Math.round((t - (b.created || t)) / 3600000)),
          iso: b.start, pax: pax, status: b.status, pay: b.pay, paidUsd: b.paidUsd, totalUsd: b.totalUsd, guide: g ? g.name : '',
          // waiting for the traveller to pay: picked before signing in, or a code never paid
          held: b.status === 'pending' && b.pay === 'awaiting', picked: !!b.held, created: b.created || 0,
          // what the traveller changed on the programme's route when booking
          custom: b.custom && b.custom.lines && b.custom.lines.length ? b.custom : null, days: b.days || 0
        });
      });
    }
    // notifications from the Admin, newest first, ahead of the designed ones
    if (D.NOTIFS) {
      var baseN = baseOf(D.NOTIFS);
      var dyn = notesFor(db, c).map(function (n) {
        return { id: n.id, kind: n.kind || 'message', when: [ago(n.at, 'en'), ago(n.at, 'ar')], to: n.go || { view: 'notif' }, en: n.en, ar: n.ar || n.en, wa: n.kind === 'whatsapp' };
      });
      D.NOTIFS.length = 0;
      dyn.concat(c.id === 'c13' ? baseN : []).forEach(function (n) { D.NOTIFS.push(n); });
    }
    // messages: the Admin's `me` is staff, the App's `me` is the traveller
    var th = db.threads.filter(function (x) { return x.customer === c.id; })[0];
    // the traveller's last messages the team has not opened yet (the rest are read)
    var unreadMine = th ? (th.unread || 0) : 0, mineLeft = 0;
    if (th) th.msgs.forEach(function (m) { if (!m.me) mineLeft++; });
    var msgs = th ? th.msgs.map(function (m) {
      var o = { me: !m.me, t: [m.text], w: m.ts ? cvWhen(m.ts) : [m.at], card: m.card, cardT: m.cardT, cardB: m.cardB, lang: m.lang || '', orig: m.orig || null, file: m.file || null };
      if (!m.me) { o.read = mineLeft > unreadMine; mineLeft--; }
      return o;
    }) : [];
    // the agents this traveller can write to: agents they booked through, and agents who wrote first
    var acs = (db.convs || []).filter(function (v) { return v.kind === 'ac' && v.customer === c.id; }), agIds = [];
    db.bookings.forEach(function (b) { if (b.customer === c.id && b.agent && agIds.indexOf(b.agent) < 0) agIds.push(b.agent); });
    acs.forEach(function (v) { if (agIds.indexOf(v.agent) < 0) agIds.push(v.agent); });
    var myAgents = agIds.map(function (id) {
      var a = agentIn(db, id), v = acs.filter(function (x) { return x.agent === id; })[0] || null;
      if (!a || (a.status !== 'active' && !v)) return null;
      var seenOther = v ? Math.max((v.seen || {})[id] || 0, v.team ? ((v.seen || {}).team || 0) : 0) : 0;
      return { id: id, name: a.name, first: a.name.split(' ')[0], company: a.company || '', photo: a.photo || '', conv: v ? v.id : '', canWrite: a.status === 'active', team: !!(v && v.team),
        unread: v ? cvUnread(v, c.id) : 0, upd: v ? v.upd || v.at : 0,
        msgs: v ? v.msgs.map(function (m) {
          var who = m.by === 'team' ? 'TourPass' : (m.by === id ? a.name.split(' ')[0] : '');
          return { me: m.by === c.id, sys: m.sys || '', t: [m.text], w: cvWhen(m.ts), lang: m.lang || '', orig: m.orig || null, file: m.file || null, who: who, read: m.by === c.id && seenOther >= m.ts };
        }) : [] };
    }).filter(Boolean).sort(function (x, y) { return y.upd - x.upd; });
    var unreadStaff = 0;
    if (th) { for (var i = th.msgs.length - 1; i >= 0 && th.msgs[i].me; i--) unreadStaff++; }
    // reviews the traveller has written, keyed by programme
    var myReviews = {};
    db.reviews.filter(function (r) { return r.customer === c.id && !r.hidden; }).forEach(function (r) {
      myReviews[r.program] = { rating: r.rating, text: r.text, when: ago(r.at, 'en'), reply: r.reply || '' };
    });
    // wallet and points history
    var txs = db.txs.filter(function (x) { return x.customer === c.id && x.status === 'succeeded'; }).sort(function (a, b) { return b.at - a.at; });
    var walletLog = txs.filter(function (x) { return x.kind === 'topup' || x.kind === 'refund' || x.method === 'wallet'; }).map(function (x) {
      var plus = x.kind === 'topup' || x.kind === 'refund';
      var b = db.bookings.filter(function (y) { return y.ref === x.booking; })[0];
      return {
        en: x.kind === 'topup' ? 'Top-up · ' + x.method : (x.kind === 'refund' ? 'Refund · ' + (x.booking || '') : (b ? b.ref : '') + ' · payment'),
        ar: x.kind === 'topup' ? 'إضافة رصيد' : (x.kind === 'refund' ? 'استرداد · ' + (x.booking || '') : (b ? b.ref : '') + ' · دفع'),
        d: [fmtDate(isoDay(x.at), 'en'), fmtDate(isoDay(x.at), 'ar')], a: (plus ? '+$' : '−$') + Math.round(x.usd)
      };
    });
    var added = 0, spent = 0, refunded = 0;
    db.txs.filter(function (x) { return x.customer === c.id && x.status === 'succeeded'; }).forEach(function (x) {
      if (x.kind === 'topup') added += x.usd;
      else if (x.kind === 'refund') { refunded += x.usd; added += x.usd; }
      else spent += x.usd;
    });
    // Spending by year, the last four years, from payments (plus earlier history on record).
    var yNow = new Date(t).getFullYear(), years = [yNow - 3, yNow - 2, yNow - 1, yNow];
    var hist = c.spendHistory || {};
    var spend = years.map(function (y) {
      var paidY = db.txs.filter(function (x) { return x.customer === c.id && x.status === 'succeeded' && x.kind === 'payment' && new Date(x.at).getFullYear() === y; })
        .reduce(function (a, x) { return a + (x.usd || 0); }, 0);
      return Math.round(paidY + (hist[y] || 0));
    });
    var ledger = (c.pointsLog || []).slice().sort(function (a, b) { return b.at - a.at; }).map(function (x) {
      var n = Math.abs(x.pts).toLocaleString('en-US');
      return { en: x.en, ar: x.ar || x.en, d: [fmtDate(isoDay(x.at), 'en'), fmtDate(isoDay(x.at), 'ar')], p: (x.pts >= 0 ? '+' : '−') + n };
    });
    var KICK = { trip: ['Trip update', 'تحديث الرحلة'], deal: ['Deal', 'عرض'], review: ['Review', 'تقييم'], voucher: ['Voucher', 'قسيمة'], message: ['Message', 'رسالة'], points: ['Points', 'نقاط'], wallet: ['Wallet', 'المحفظة'], whatsapp: ['WhatsApp', 'واتساب'] };
    var centre = notesFor(db, c).map(function (n) {
      var k = KICK[n.kind] || KICK.message;
      return { id: n.id, kicker: k, when: [ago(n.at, 'en'), ago(n.at, 'ar')], title: [n.en[0], (n.ar || n.en)[0]], body: [n.en[1] || '', (n.ar || n.en)[1] || ''], go: n.go || null };
    });
    var prof = c.profile || {};
    var co = { EG: 'Egyptian', GB: 'British', IT: 'Italian', DE: 'German', JP: 'Japanese', FR: 'French', US: 'American', ES: 'Spanish', IE: 'Irish', KR: 'Korean' };
    var joined = parseIso(c.joined) || t;
    var jd = new Date(joined);
    return {
      id: c.id, name: c.name,
      pf: { name: c.name, email: c.email || '', phone: c.phone || '', nationality: prof.nationality || co[c.country] || '', passport: prof.passport || '', dob: prof.dob || '', city: prof.city || '', emergency: prof.emergency || '' },
      wallet: c.wallet || 0, points: c.points || 0, pass: (c.login && c.login.pass) || '',
      owned: (D.VOUCHERS || []).map(function (v) { return v.code; }),
      since: [MONTHS_EN[jd.getMonth()] + ' ' + jd.getFullYear(), MONTHS_AR[jd.getMonth()] + ' ' + arNum(jd.getFullYear())],
      msgs: msgs, unreadStaff: unreadStaff, myReviews: myReviews, agents: myAgents,
      walletLog: walletLog, walletStats: { added: added, spent: spent, refunded: refunded },
      spend: spend, spendYears: years.map(String), ledger: ledger, centre: centre, designed: c.id === 'c13',
      threadMsgs: th ? th.msgs.length : 0,
      cards: (c.cards || []).map(function (x) { return { id: x.id, brand: x.brand, last4: x.last4, mm: x.mm, yy: x.yy, name: x.name || '' }; }),
      resident: !!c.resident
    };
  }

  function withCustomer(fn) {
    var c = currentCustomer();
    if (!c) return Promise.resolve(null);
    return update(function (d) {
      var cu = customerById(d, c.id);
      return cu ? fn(d, cu) : null;
    });
  }
  // The signed-in traveller removes one of their saved cards.
  client.removeCard = function (id) {
    return withCustomer(function (d, cu) {
      var before = (cu.cards || []).length;
      cu.cards = (cu.cards || []).filter(function (x) { return x.id !== id; });
      if (cu.cards.length !== before) audit(d, 'Saved card removed by the traveller', cu.name);
      return true;
    });
  };
  // meta (optional): { lang, orig: { text, lang } } — the message's language and, when the
  // App translated it before sending, what the traveller wrote; ui: the App's language.
  client.send = function (text, meta) {
    return withCustomer(function (d, cu) {
      var th = threadFor(d, cu.id, String(text).slice(0, 40));
      var m = { me: false, text: String(text), at: 'Today ' + stamp(), ts: now() };
      if (meta && /^[a-z]{2,3}$/.test(String(meta.lang || ''))) m.lang = meta.lang;
      if (meta && meta.orig && meta.orig.text) m.orig = { text: String(meta.orig.text).slice(0, 4000), lang: /^[a-z]{2,3}$/.test(String(meta.orig.lang || '')) ? meta.orig.lang : '' };
      var f = meta && cvFile(meta.file);
      if (f) m.file = f;
      th.msgs.push(m);
      th.seenC = m.ts;
      if (meta && /^[a-z]{2}$/.test(String(meta.ui || ''))) cu.lang = meta.ui;
      th.status = 'open';
      th.unread = (th.unread || 0) + 1;
      awayReply(d, th, m);
      return th.id;
    });
  };
  // A message to one of the traveller's agents (the conversation starts with the first one).
  client.convSend = function (agentId, text, meta) {
    return withCustomer(function (d, cu) {
      var a = agentIn(d, agentId);
      if (!a || a.status !== 'active') throw { code: 'no_agent' };
      var t = now(), txt = String(text || '').trim().slice(0, 4000), f = meta && cvFile(meta.file);
      if (!txt && !f) throw { code: 'empty' };
      d.convs = d.convs || [];
      var v = d.convs.filter(function (x) { return x.kind === 'ac' && x.agent === agentId && x.customer === cu.id; })[0];
      if (!v) { v = { id: uid('cv-'), kind: 'ac', agent: agentId, customer: cu.id, team: false, subject: (txt || (f ? f.name : '')).slice(0, 48), status: 'open', at: t, upd: t, seen: {}, msgs: [] }; d.convs.unshift(v); }
      var quiet = cvUnread(v, agentId) > 0;
      var m = Object.assign({ id: uid('m'), by: cu.id, text: txt, ts: t }, cvLang(meta));
      if (f) m.file = f;
      v.msgs.push(m); v.upd = t; v.status = 'open';
      v.seen = Object.assign({}, v.seen || {}); v.seen[cu.id] = t;
      if (meta && /^[a-z]{2}$/.test(String(meta.ui || ''))) cu.lang = meta.ui;
      // one note per new burst: the agent's bell, not one per message
      if (!quiet) affNote(d, agentId, 'message', ['New message from ' + cu.name, (txt || f.name).slice(0, 120)], ['رسالة جديدة من ' + cu.name, (txt || f.name).slice(0, 120)], t, { conv: v.id });
      return v.id;
    });
  };
  // The traveller read a conversation: 'team' (TourPass) or a conversation with an agent.
  client.seen = function (which) {
    return withCustomer(function (d, cu) {
      var t = now();
      if (which === 'team') { var th = d.threads.filter(function (x) { return x.customer === cu.id; })[0]; if (th && (th.seenC || 0) < t) th.seenC = t; return; }
      var v = (d.convs || []).filter(function (x) { return x.id === which && x.customer === cu.id; })[0];
      if (v) { v.seen = Object.assign({}, v.seen || {}); v.seen[cu.id] = t; }
    });
  };
  client.saveProfile = function (pf) {
    return withCustomer(function (d, cu) {
      var parts = String(pf.name || cu.name).trim().split(/\s+/);
      cu.name = String(pf.name || cu.name).trim(); cu.first = parts[0] || cu.first; cu.last = parts.slice(1).join(' ') || cu.last;
      cu.email = pf.email || ''; cu.phone = pf.phone || cu.phone;
      if (cu.login && pf.phone) cu.login.phone = egMobile(pf.phone) || cu.login.phone;
      cu.profile = { nationality: pf.nationality || '', passport: pf.passport || '', dob: pf.dob || '', city: pf.city || '', emergency: pf.emergency || '' };
      audit(d, 'Traveller updated their profile', cu.name);
    });
  };
  client.setPassword = function (pass) {
    return withCustomer(function (d, cu) { cu.login = Object.assign({}, cu.login || { phone: egMobile(cu.phone) }, { pass: pass }); });
  };
  client.topUp = function (amount, method, ref, pending) {
    return withCustomer(function (d, cu) {
      if (!pending) cu.wallet = Math.round(((cu.wallet || 0) + amount) * 100) / 100;
      d.txs.unshift({ id: 'TX-' + (13000 + d.txs.length), kind: 'topup', booking: '', customer: cu.id, method: method, cur: 'usd', usd: amount, status: pending ? 'pending' : 'succeeded', at: now(), ref: ref || '' });
      audit(d, pending ? 'Wallet top-up waiting for payment' : 'Wallet top-up', cu.name + ' · $' + amount);
    });
  };
  client.redeem = function (rewardId, pts) {
    return withCustomer(function (d, cu) {
      cu.points = Math.max(0, (cu.points || 0) - pts);
      var rw = (d.rewards || []).filter(function (r) { return r.id === rewardId; })[0];
      logPoints(cu, -pts, 'Redeemed · ' + (rw ? rw.en : rewardId), 'استبدال · ' + (rw ? rw.ar || rw.en : rewardId));
      d.rewards.forEach(function (r) { if (r.id === rewardId) r.taken = (r.taken || 0) + 1; });
      audit(d, 'Redeemed a reward', cu.name + ' · ' + rewardId);
    });
  };
  client.review = function (program, rating, text) {
    return withCustomer(function (d, cu) {
      var b = d.bookings.filter(function (x) { return x.customer === cu.id && x.program === program && x.status === 'completed'; })[0];
      d.reviews.unshift({ id: uid('r'), booking: b ? b.ref : '', customer: cu.id, program: program, rating: rating, text: text, at: now(), likes: 0, reply: '', hidden: false, featured: false });
      audit(d, 'New review from the app', cu.name);
    });
  };
  client.editTrip = function (ref, iso, pax) {
    return withCustomer(function (d, cu) {
      d.bookings.forEach(function (b) {
        if (b.ref !== ref || b.customer !== cu.id) return;
        var st = parseIso(iso) || parseIso(b.start);
        b.start = isoDay(st); b.end = isoDay(st + ((b.days || 1) - 1) * DAY);
        if (pax && pax !== b.pax) {
          var unit = b.totalUsd / Math.max(1, b.pax);
          b.pax = pax; b.totalUsd = Math.round(unit * pax);
          while (b.travellers.length < pax) b.travellers.push({ name: 'Traveller ' + (b.travellers.length + 1) });
          b.travellers.length = pax;
        }
      });
      audit(d, 'Traveller changed dates or travellers', ref);
    });
  };
  client.cancelTrip = function (ref, refundUsd, pointsBack) {
    return withCustomer(function (d, cu) {
      d.bookings.forEach(function (b) { if (b.ref === ref && b.customer === cu.id) { b.status = 'cancelled'; b.pay = 'refunded'; b.step = -1; } });
      if (refundUsd) {
        cu.wallet = Math.round(((cu.wallet || 0) + refundUsd) * 100) / 100;
        d.txs.unshift({ id: 'TX-' + (13000 + d.txs.length), kind: 'refund', booking: ref, customer: cu.id, method: 'wallet', cur: 'usd', usd: refundUsd, status: 'succeeded', at: now() });
      }
      if (pointsBack) { cu.points = Math.max(0, (cu.points || 0) - pointsBack); logPoints(cu, -pointsBack, 'Cancelled · ' + ref, 'إلغاء · ' + ref); }
      audit(d, 'Traveller cancelled a booking', ref);
    });
  };
  client.request = function (text) {
    return withCustomer(function (d, cu) {
      var th = { id: uid('t'), customer: cu.id, booking: '', subject: 'Custom trip request', status: 'open', assignee: '', unread: 1,
        msgs: [{ me: false, text: String(text), at: 'Today ' + stamp() }] };
      d.threads.unshift(th);
      audit(d, 'Custom trip request', cu.name);
    });
  };
  client.hideNote = function (id) {
    return withCustomer(function (d, cu) {
      d.hiddenNotes = d.hiddenNotes || {};
      var l = d.hiddenNotes[cu.id] || (d.hiddenNotes[cu.id] = []);
      if (l.indexOf(id) < 0) l.push(id);
    });
  };

  // ---------- photos picked in the Admin ----------
  // The file is scaled down first. The owner's copy goes to the page's own photo
  // store, which every visitor can load; anyone else keeps it in this browser.
  function scaled(file, max) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        try {
          var w = img.naturalWidth, h = img.naturalHeight;
          if (!w || !h) throw new Error('empty image');
          var k = Math.min(1, max / Math.max(w, h));
          var c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(w * k));
          c.height = Math.max(1, Math.round(h * k));
          var g = c.getContext('2d');
          g.fillStyle = '#ffffff';
          g.fillRect(0, 0, c.width, c.height);
          g.drawImage(img, 0, 0, c.width, c.height);
          URL.revokeObjectURL(url);
          resolve(c);
        } catch (e) { URL.revokeObjectURL(url); reject({ code: 'bad_image' }); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject({ code: 'bad_image' }); };
      img.src = url;
    });
  }
  function uploadPhoto(file) {
    if (!file || !/^image\/(png|jpeg|jpg|webp|gif)$/i.test(file.type || '')) return Promise.reject({ code: 'bad_image' });
    var C = window.claude;
    var local = function () { return scaled(file, 1000).then(function (c) { return { data: c.toDataURL('image/jpeg', 0.8) }; }); };
    var store = (C && typeof C.use === 'function' && canShare()) ? C.use('assets').catch(function () { return null; }) : Promise.resolve(null);
    return store.then(function (assets) {
      if (!assets) return local();
      return scaled(file, 1600).then(function (c) {
        return new Promise(function (res) { c.toBlob(res, 'image/jpeg', 0.86); });
      }).then(function (blob) {
        if (!blob) throw { code: 'bad_image' };
        return assets.upload(blob, { type: 'image/jpeg' }).then(function (r) { return { asset: r.id }; });
      }).catch(function (e) {
        if (e && e.code === 'bad_image') throw e;
        console.warn('[TPData] photo kept in this browser:', e && e.code);
        return local();
      });
    });
  }

  // A file for the viewer to keep (CSV, PDF, PNG, video): the page's downloads
  // capability inside Claude, else an ordinary browser download.
  function saveFile(filename, data, type) {
    var blob = data instanceof Blob ? data : new Blob([data], { type: type || 'application/octet-stream' });
    var viaAnchor = function () {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
      return { status: 'saved', via: 'browser' };
    };
    var C = window.claude;
    if (!C || typeof C.use !== 'function') { try { return Promise.resolve(viaAnchor()); } catch (e) { return Promise.reject({ code: 'unavailable' }); } }
    return C.use('downloads').catch(function () { return null; }).then(function (dl) {
      if (!dl) return viaAnchor();
      return dl.save({ filename: filename, data: blob });
    });
  }
  // A small square portrait for an agent: the owner's goes to the photo store, anyone else's stays in this browser.
  function uploadAvatar(file) {
    if (!file || !/^image\/(png|jpeg|jpg|webp|gif)$/i.test(file.type || '')) return Promise.reject({ code: 'bad_image' });
    return scaled(file, 600).then(function (c) {
      var s = Math.min(c.width, c.height), o = document.createElement('canvas');
      o.width = 240; o.height = 240;
      o.getContext('2d').drawImage(c, (c.width - s) / 2, (c.height - s) / 2, s, s, 0, 0, 240, 240);
      var C = window.claude;
      var store = (C && typeof C.use === 'function' && canShare()) ? C.use('assets').catch(function () { return null; }) : Promise.resolve(null);
      return store.then(function (assets) {
        if (!assets) return o.toDataURL('image/jpeg', 0.82);
        return new Promise(function (res) { o.toBlob(res, 'image/jpeg', 0.86); }).then(function (blob) {
          return assets.upload(blob, { type: 'image/jpeg' }).then(function (r) { return r.url || ('/_blob/' + r.id); });
        }).catch(function () { return o.toDataURL('image/jpeg', 0.82); });
      });
    });
  }

  // ---------- getting ready ----------
  // Pages start once the online copy has answered (or after a short wait), so the
  // first frame already shows the newest data. A later online change reloads them.
  var readyP = null;
  function ready() {
    if (readyP) return readyP;
    var seeded = cur ? Promise.resolve(cur) : seed().then(function (d) {
      if (!cur) {
        d._at = 1;          // the seed is the oldest copy: any saved copy wins over it
        d._rev = 0;
        cur = d;
        writeLocal(cur);
        if (canShare() && share.answered) queueShared(0);
      }
      return cur;
    });
    var online = startShared();
    var waited = new Promise(function (resolve) { setTimeout(resolve, 2500); });
    readyP = Promise.all([seeded, Promise.race([online, waited])]).then(function () {
      emitStatus();
      return cur;
    }).catch(function (e) { console.error('[TPData] not ready', e); readyP = null; throw e; });
    return readyP;
  }
  function update(fn) {
    return ready().then(function () {
      var db = fresh();
      var out = fn(db);
      save(db);
      return out;
    });
  }

  function reset() {
    rdel(SKEY); rdel(PICK_KEY); rdel(PICK_READY); rdel(CHATKEY); rdel(PLANKEY); rdel(TOUCHKEY); sdel(AIKEY);
    if (canShare()) {
      // The owner: the original demo data, everywhere (publish to reach signed-out visitors).
      return seed().then(function (d) { save(d); emit(true); });
    }
    // Anyone else: drop what this browser changed and follow the shared copy again.
    rdel(LKEY);
    cur = null;
    PUB = readPublished();
    if (PUB) { upgrade(PUB.db); cur = PUB.db; cur._at = PUB.at; }
    readyP = null;
    return ready().then(function () { emit(true); });
  }

  pick();
  // ---------- Logs & monitoring (Admin → Settings → Logs & monitoring) ----------
  // Sign-ins (staff, agents, travellers), errors on every page grouped by kind, and what
  // went out or ran (WhatsApp, e-mail, App notes, the AI, payments, scheduled jobs). The
  // activity log of admin changes stays in db.audit (with before/after when known). Each list
  // is capped by count and by size, so it always fits the online store; Admin applies how
  // long each kind is kept. With "Hide personal data" on (the default), e-mails and phone
  // numbers are stored masked. In the real product these go to the API (see handoff/PLAN.md).
  var LOG_CAP = { logSign: 600, logErr: 150, logOut: 600, logAlert: 200 };
  var LOG_CHARS = 180000;
  function capLog(list, n) {
    list = (list || []).slice(0, n || 500);
    var js = JSON.stringify(list);
    while (list.length > 20 && js.length > LOG_CHARS) { list = list.slice(0, Math.floor(list.length * 0.85)); js = JSON.stringify(list); }
    return list;
  }
  function logMaskOn(db) { var L = db && db.settings && db.settings.logs; return !L || L.mask !== false; }
  function maskText(t) {
    return String(t === undefined || t === null ? '' : t)
      .replace(/([A-Za-z0-9])[A-Za-z0-9._%+-]*(@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/g, '$1•••$2')
      .replace(/\+?\d[\d\s-]{7,}\d/g, function (m) { var d = m.replace(/\D/g, ''); return d.length >= 8 ? '•••' + d.slice(-3) : m; })
      .replace(/\b([A-Z]{1,2})\d{6,9}\b/g, '$1•••••');
  }
  function logDev() {
    var u = '';
    try { u = navigator.userAgent || ''; } catch (e) {}
    var x = uaInfo(u), phone = /Mobi|iPhone|Android.+Mobile/i.test(u);
    var B = { edge: 'Edge', opera: 'Opera', samsung: 'Samsung Internet', firefox: 'Firefox', chrome: 'Chrome', safari: 'Safari' }, O = { windows: 'Windows', ios: 'iOS', android: 'Android', chromeos: 'ChromeOS', macos: 'macOS', linux: 'Linux' };
    return (B[x.br] || 'Browser') + ' · ' + (O[x.os] || 'Other') + (phone ? ' · phone' : '');
  }
  function logWhere() {
    var h = '';
    try { h = window.location.hash || ''; } catch (e) {}
    if (/^#\/agent/.test(h)) return 'agent';
    if (/^#\/admin/.test(h)) return 'admin';
    if (/^#\/app/.test(h)) return 'app';
    if (/^#\/(book|pay)/.test(h)) return 'booking';
    return 'website';
  }
  // A page that keeps its own copy of the data and saves it whole (Admin) takes the log
  // writes itself (setSink), so they are not lost when it saves.
  var logSink = null;
  function logApply(key, fn) {
    if (logSink) { try { logSink(key, function (L) { return capLog(fn(L || []), LOG_CAP[key]); }); } catch (e) {} return Promise.resolve(null); }
    if (!cur) return Promise.resolve(null);
    return update(function (d) { d[key] = capLog(fn(d[key] || []), LOG_CAP[key]); }).catch(function () { return null; });
  }
  function logPush(key, rec) { return logApply(key, function (L) { return [rec].concat(L); }).then(function () { return rec; }); }
  // a sign-in: { kind: 'staff'|'agent'|'customer', who, name, login, ok, why, how }
  function logSign(o) {
    var db = load(), mask = logMaskOn(db), dev = logDev();
    var prev = (db && db.logSign || []).filter(function (x) { return x.ok && x.kind === o.kind && x.who && x.who === o.who; });
    var rec = { at: now(), kind: o.kind || 'customer', who: o.who || '', name: String(o.name || '').slice(0, 80), login: String(mask ? maskText(o.login || '') : (o.login || '')).slice(0, 80),
      ok: !!o.ok, why: String(o.why || '').slice(0, 30), how: String(o.how || 'password').slice(0, 20), dev: dev, where: logWhere() };
    if (rec.ok && prev.length && !prev.some(function (x) { return x.dev === dev; })) rec.newDev = true;
    return logPush('logSign', rec);
  }
  // what went out or ran: { ch: 'whatsapp'|'email'|'app'|'ai'|'payment'|'job', what, to, ok, why, n }
  function logOut(o) {
    var db = load(), mask = logMaskOn(db);
    var rec = { at: now(), ch: String(o.ch || 'job').slice(0, 12), what: String(o.what || '').slice(0, 140), to: String(mask ? maskText(o.to || '') : (o.to || '')).slice(0, 80),
      ok: o.ok !== false, why: String(o.why || '').slice(0, 80), where: logWhere() };
    if (o.n !== undefined) rec.n = Number(o.n) || 0;
    return logPush('logOut', rec);
  }
  // errors: the same message from the same place is one row with a count
  var errSeen = {}, errPend = {}, errTimer = {}, errBusy = false;
  function errSig(msg, src) {
    var t = String(msg) + '|' + String(src), h = 0;
    for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0;
    return 'e' + (h >>> 0).toString(36);
  }
  function logError(msg, src, kind) {
    msg = String(msg || '').replace(/\s+/g, ' ').trim();
    if (!msg || errBusy || !cur) return;
    if (/ResizeObserver loop|^Script error\.?$|Non-Error promise rejection|AbortError|cancelled/i.test(msg)) return;
    var where = logWhere(), sig = errSig(msg, where + '|' + src), t = Date.now();
    // the same error again within 20 seconds: counted, and written once the 20 seconds are up
    if (errSeen[sig] && t - errSeen[sig] < 20000) {
      errPend[sig] = (errPend[sig] || 0) + 1;
      if (!errTimer[sig]) errTimer[sig] = setTimeout(function () { errTimer[sig] = 0; var n = errPend[sig] || 0; errPend[sig] = 0; if (n) logApply('logErr', function (L) { return L.map(function (x) { return x.id === sig ? Object.assign({}, x, { n: (x.n || 1) + n, last: now() }) : x; }); }); }, 20000 - (t - errSeen[sig]));
      return;
    }
    errSeen[sig] = t;
    var db = load(), mask = logMaskOn(db), page = '';
    try { page = (window.location.hash || '#/').split('?')[0].slice(0, 60); } catch (e) {}
    errBusy = true;
    logApply('logErr', function (L0) {
      var L = (L0 || []).slice(), at = now(), i = -1;
      for (var k = 0; k < L.length; k++) if (L[k].id === sig) { i = k; break; }
      if (i > -1) {
        var x = Object.assign({}, L[i], { n: (L[i].n || 1) + 1, last: at, page: page, dev: logDev() });
        if (x.status === 'resolved') { x.status = 'new'; x.back = true; }
        L.splice(i, 1); L.unshift(x);
      } else {
        L.unshift({ id: sig, msg: (mask ? maskText(msg) : msg).slice(0, 300), kind: kind || 'error', where: where, page: page, src: String(src || '').slice(0, 80), dev: logDev(), n: 1, first: at, last: at, status: 'new' });
      }
      return L;
    }).then(function () { errBusy = false; }, function () { errBusy = false; });
  }
  try {
    window.addEventListener('error', function (ev) {
      if (!ev || !ev.message) return;
      var f = String(ev.filename || '').split('/').pop().split('?')[0];
      logError(ev.message, f ? f + ':' + (ev.lineno || 0) : '', 'error');
    });
    window.addEventListener('unhandledrejection', function (ev) {
      var r = ev && ev.reason, m = r && (r.message || (typeof r === 'string' ? r : ''));
      if (r && r.code && !m) return;           // a refused call ({code}) is handled where it was made
      logError(m || '', r && r.stack ? String(r.stack).split('\n')[1] || '' : '', 'promise');
    });
  } catch (e) {}

  window.TPData = {
    KEY: KEY, db: load, ready: ready, update: update, save: save,
    onChange: function (fn) { listeners.push(fn); return function () { listeners = listeners.filter(function (x) { return x !== fn; }); }; },
    status: status,
    onStatus: function (fn) { statusFns.push(fn); return function () { statusFns = statusFns.filter(function (x) { return x !== fn; }); }; },
    publish: publish, pageContent: pageContent, snapshotJson: snapshotJson,
    now: now, fmtDate: fmtDate, ago: ago, arNum: arNum, isoDay: isoDay, parseIso: parseIso, stamp: stamp, egMobile: egMobile,
    session: session, signIn: signIn, signOut: signOut, customer: currentCustomer,
    accounts: accounts, register: register, setPassword: setPassword, contact: contact, subscribe: subscribe,
    book: book, payFailed: payFailed, findBooking: findBooking, settings: settings, client: client, audienceMatch: audienceMatch, addNote: addNote,
    inHours: inHours, cairoAt: cairoAt,
    pick: { get: savedGet, set: savedSet, clear: savedClear, claim: savedClaim, ready: savedReady, seen: savedSeen },
    track: { page: trackPage, event: trackEvent, touch: setTouch, lastTouch: readTouch, session: function () { return curVisit(false); }, ua: uaInfo, area: tzArea, srcOfHost: srcOfHost, slug: slug },
    chat: { start: chatStart, send: chatSend, thread: chatThread, mine: chatCid, local: chatLocal, isGuest: function () { return !session() && !!chatLocal(); } },
    plan: { get: planGet, set: planSet, clear: planClear },
    ai: { current: aiCurrent, save: aiSave, clear: aiClear },
    logs: { sign: logSign, out: logOut, error: logError, mask: maskText, dev: logDev, cap: capLog, setSink: function (fn) { logSink = fn || null; } },
    reset: reset, lastError: function () { return lastError; }, uploadPhoto: uploadPhoto, uploadAvatar: uploadAvatar, saveFile: saveFile,
    attach: attach, attUrl: attUrl, conv: { unread: cvUnread, when: cvWhen, file: cvFile, lang: cvLang },
    pw: { make: pwMake, check: pwCheck, temp: pwTemp, hash: pwHash, sha256: sha256, rand: randHex },
    wa: {
      stop: waStop, back: waBack, who: waWho, tok: waTokNew,
      optIn: function (cid, on, src) {
        return update(function (d) { var cu = customerById(d, cid); if (cu) { waOptIn(cu, on, src); audit(d, on ? 'WhatsApp opt-in recorded' : 'WhatsApp opt-out recorded', cu.name); } return !!cu; });
      }
    },
    addons: {
      list: function (db) { return ((db || load()).addons || []); },
      forProgram: function (progId, db) { return addonFor(db || load(), progId); },
      fits: addonFits,
      dates: function (a, t) { return addonDates(a, t); },
      quote: function (progId, pax, days, picks, db) { return addonQuote(db || load(), progId, pax, days, picks); },
      seats: addonSeats,
      exRate: function (db) { return exRate(db || load()); },
      commAt: function (total, addons, rate, db) { return commAt(db || load(), total, addons, rate); },
      isExtra: isExtra
    },
    progx: {
      sched: function (p, db) { return pxSched(db || load(), p); },
      departures: function (p, o, db) { return pxDepartures(db || load(), p, o); },
      pricing: function (p, db) { return pxPricing(db || load(), p); },
      quote: function (p, o, db) { return pxQuote(db || load(), p, o); },
      sold: function (pid, iso, db) { return pxSold(db || load(), pid, iso); },
      waitlist: function (pid, iso, db) { return pxWaitFor(db || load(), pid, iso); },
      balance: function (b, db) { return pxBalance(db || load(), b); },
      // the waitlist and the reminders write to the shared data
      joinWait: function (o) { var w = null; update(function (d) { w = pxWaitAdd(d, o); }); return w; },
      remind: function () { var r = []; var probe = load(); if (!pxRemindDue(probe)) return r; update(function (d) { r = pxRemind(d); }); return r; },
      // the same on a copy the Admin keeps (it saves its whole copy, so it runs them there)
      remindDue: function (db) { return pxRemindDue(db); },
      remindIn: function (db) { return pxRemind(db); },
      // cancellation and the practical details (meta[id].x.policy / .info), with the site's 24 hours as the default
      policy: function (p, db) { var po = pxCfg(db || load(), p).policy || {}; return { freeH: pxNum(po.freeH, 24), rules: (po.rules || []).slice().sort(function (a, b) { return b.days - a.days; }), noteEn: po.noteEn || '', noteAr: po.noteAr || '' }; },
      info: function (p, db) { return pxCfg(db || load(), p).info || null; }
    },
    routes: {
      get: function (pid, db) { return routeOf(db || load(), pid); },
      lines: function (pid, pax, db, route) { return routeLines(db || load(), pid, pax, route); },
      sums: function (pid, pax, db, route) { return routeSums(db || load(), pid, pax, route); },
      dims: routeDims, qty: compQty, seed: function () { return seedRoutes(Date.now()); },
      quote: function (pid, pax, cz, db) { return routeQuote(db || load(), pid, pax, cz); },
      offer: function (pid, pax, cz, db) { return routeOffer(db || load(), pid, pax, cz); },
      key: czKey
    },
    agents: {
      settings: function (db) { return agentSettings(db || load()); },
      get: function (id, db) { return agentIn(db || load(), id); },
      byCode: function (code, db) { return agentByCodeIn(db || load(), code); },
      lookup: function (code, db) { return codeLookup(db || load(), code); },
      discountFor: function (code, db) { var h = codeLookup(db || load(), code); return h ? h.pct : 0; },
      codeFor: function (name, db) { return agentCodeFor(db || load(), name); },
      codeTaken: function (code, except, db) { return codeTaken(db || load(), code, except); },
      link: function (code, db, route, q) { return agentLink(db || load(), code, route, q); },
      terms: function (agentId, progId, days, t, db) { var d = db || load(); return commTerms(d, agentIn(d, agentId), progId, days, t || now()); },
      profile: function (progId, days, db) { return progProfile(db || load(), progId, days); },
      release: function (b, db) { var d = db || load(), S = agentSettings(d); return releaseAt(d, S, b, bookingPaidAt(d, b)); },
      rows: function (id, db, t) { return agentRows(db || load(), id, t || now()); },
      money: function (id, db, t) { return agentMoney(db || load(), id, t || now()); },
      series: function (id, db, t, mode) { return agentSeries(db || load(), id, t || now(), mode); },
      traffic: function (id, db, t) { return agentTraffic(db || load(), id, t || now()); },
      team: function (id, db, t) { return agentTeam(db || load(), id, t || now()); },
      tier: function (id, db, t) { return tierInfo(db || load(), id, t || now()); },
      notes: function (id, db, t) { return agentNotes(db || load(), id, t || now()); },
      summary: function (db, t) { return affSummary(db || load(), t || now()); },
      clicks: function (id, db, from, to) { return clickTotals(db || load(), id, from, to); },
      payoutTo: payoutTo, fx: function (cur, db) { return fxRate(db || load(), cur); }, toCur: function (usd, cur, db) { return toCur(db || load(), usd, cur); },
      CURS: CURS, COMP: COMP_KEYS, OFFICES: OFFICES, PROGS: AFF_PROGS, TZ: TZ_CC,
      ops: ops, reconcile: reconcileAff,
      ref: refNow, setRef: setRef, clearRef: clearRef, visit: visitRef, markDevice: markDevice, isAgentDevice: isAgentDevice, signals: clickSignals
    }
  };

  // Start right away: the online copy answers while the page loads.
  ready().catch(function () {});
})();
