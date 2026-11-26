// aff-kit.js — browser tools for the agent portal and the Admin: QR codes,
// two-step sign-in codes (TOTP), invoice PDFs, banners and short videos made
// from the programme photos. Everything runs in the page; nothing is uploaded.
import qrcode from './qr-lib.js';

// ---------- QR codes ----------
function qrMake(text, ecc) {
  const q = qrcode(0, ecc || 'M');
  q.addData(String(text || ''));
  q.make();
  return q;
}
const QRC = {};
// A small GIF data URL, for showing on the page.
export function qrDataUrl(text, cell) {
  const k = (cell || 4) + '|' + text;
  if (!QRC[k]) QRC[k] = qrMake(text).createDataURL(cell || 4, 2);
  return QRC[k];
}
// A large PNG for printing: dark modules on white, with a caption under it.
export function qrCanvas(text, size, caption) {
  const q = qrMake(text, 'Q'), n = q.getModuleCount();
  const pad = Math.round(size * 0.08), cell = Math.floor((size - pad * 2) / n), side = cell * n + pad * 2;
  const capH = caption ? Math.round(size * 0.12) : 0;
  const c = document.createElement('canvas');
  c.width = side; c.height = side + capH;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#1C2436';
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect(pad + k * cell, pad + r * cell, cell, cell);
  if (caption) {
    g.font = '700 ' + Math.round(capH * 0.38) + 'px Figtree, Cairo, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(caption, side / 2, side + capH * 0.42, side - pad * 2);
  }
  return c;
}
export function toBlob(c, type, quality) {
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej({ code: 'canvas' })), type || 'image/png', quality));
}

// ---------- two-step sign-in (TOTP, RFC 6238: SHA-1, 30 s, 6 digits) ----------
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export function newSecret(bytes) {
  const b = new Uint8Array(bytes || 20);
  crypto.getRandomValues(b);
  let bits = '', out = '';
  b.forEach((x) => { bits += x.toString(2).padStart(8, '0'); });
  for (let i = 0; i + 5 <= bits.length; i += 5) out += B32[parseInt(bits.slice(i, i + 5), 2)];
  return out;
}
function b32bytes(s) {
  const clean = String(s || '').toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = '';
  for (const ch of clean) bits += B32.indexOf(ch).toString(2).padStart(5, '0');
  const out = new Uint8Array(Math.floor(bits.length / 8));
  for (let i = 0; i < out.length; i++) out[i] = parseInt(bits.slice(i * 8, i * 8 + 8), 2);
  return out;
}
// SHA-1 and HMAC in plain script, for browsers or pages where crypto.subtle is missing.
function sha1(bytes) {
  const ml = bytes.length, words = ((ml + 8) >> 6) + 1, w = new Uint32Array(words * 16);
  for (let i = 0; i < ml; i++) w[i >> 2] |= bytes[i] << (24 - (i % 4) * 8);
  w[ml >> 2] |= 0x80 << (24 - (ml % 4) * 8);
  w[words * 16 - 1] = ml * 8;
  let h0 = 0x67452301, h1 = 0xEFCDAB89, h2 = 0x98BADCFE, h3 = 0x10325476, h4 = 0xC3D2E1F0;
  const x = new Uint32Array(80), rot = (n, s) => (n << s) | (n >>> (32 - s));
  for (let blk = 0; blk < w.length; blk += 16) {
    for (let i = 0; i < 16; i++) x[i] = w[blk + i];
    for (let i = 16; i < 80; i++) x[i] = rot(x[i - 3] ^ x[i - 8] ^ x[i - 14] ^ x[i - 16], 1);
    let a = h0, b = h1, c = h2, d = h3, e = h4;
    for (let i = 0; i < 80; i++) {
      const f = i < 20 ? ((b & c) | (~b & d)) : (i < 40 ? (b ^ c ^ d) : (i < 60 ? ((b & c) | (b & d) | (c & d)) : (b ^ c ^ d)));
      const k = i < 20 ? 0x5A827999 : (i < 40 ? 0x6ED9EBA1 : (i < 60 ? 0x8F1BBCDC : 0xCA62C1D6));
      const tmp = (rot(a, 5) + f + e + k + x[i]) >>> 0;
      e = d; d = c; c = rot(b, 30) >>> 0; b = a; a = tmp;
    }
    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0; h4 = (h4 + e) >>> 0;
  }
  const out = new Uint8Array(20);
  [h0, h1, h2, h3, h4].forEach((v, i) => { out[i * 4] = v >>> 24; out[i * 4 + 1] = (v >>> 16) & 255; out[i * 4 + 2] = (v >>> 8) & 255; out[i * 4 + 3] = v & 255; });
  return out;
}
function hmacSha1(key, msg) {
  let k = key.length > 64 ? sha1(key) : key;
  const pad = new Uint8Array(64); pad.set(k);
  const ipad = new Uint8Array(64 + msg.length), opad = new Uint8Array(64 + 20);
  for (let i = 0; i < 64; i++) { ipad[i] = pad[i] ^ 0x36; opad[i] = pad[i] ^ 0x5c; }
  ipad.set(msg, 64);
  opad.set(sha1(ipad), 64);
  return sha1(opad);
}
export async function totp(secret, t, step) {
  const counter = Math.floor((t || Date.now()) / 1000 / (step || 30));
  const msg = new ArrayBuffer(8), dv = new DataView(msg);
  dv.setUint32(0, Math.floor(counter / 4294967296));
  dv.setUint32(4, counter >>> 0);
  let h;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const key = await crypto.subtle.importKey('raw', b32bytes(secret), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
    h = new Uint8Array(await crypto.subtle.sign('HMAC', key, msg));
  } else h = hmacSha1(b32bytes(secret), new Uint8Array(msg));
  const o = h[h.length - 1] & 15;
  const v = ((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(v % 1000000).padStart(6, '0');
}
// A code is accepted for the current 30 seconds and one step either side (clock drift).
export async function totpCheck(secret, code, t) {
  const c = String(code || '').replace(/\D/g, '');
  if (c.length !== 6) return false;
  const now = t || Date.now();
  for (const d of [0, -30000, 30000]) if ((await totp(secret, now + d)) === c) return true;
  return false;
}
export function otpauth(label, secret, issuer) {
  const iss = issuer || 'TourPass';
  return 'otpauth://totp/' + encodeURIComponent(iss + ':' + label) + '?secret=' + secret + '&issuer=' + encodeURIComponent(iss) + '&algorithm=SHA1&digits=6&period=30';
}

// ---------- drawing helpers ----------
function fontFor(lang, weight, px) { return weight + ' ' + Math.round(px) + 'px ' + (lang === 'ar' ? "Cairo, 'Figtree', sans-serif" : "Figtree, Cairo, sans-serif"); }
async function fontsReady(lang) {
  if (!document.fonts || !document.fonts.load) return;
  try { await Promise.all(['400', '700', '800'].map((w) => document.fonts.load(fontFor(lang, w, 40), lang === 'ar' ? 'مرحبا' : 'Hello'))); } catch (e) {}
}
export function loadImage(url) {
  return new Promise((res) => {
    if (!url || /^data:image\/svg/.test(url)) { res(null); return; }
    const img = new Image();
    if (!/^(data|blob):/.test(url) && new URL(url, location.href).origin !== location.origin) img.crossOrigin = 'anonymous';
    img.onload = () => res(img.naturalWidth ? img : null);
    img.onerror = () => res(null);
    img.src = url;
  });
}
function cover(g, img, x, y, w, h, zoom, panX, panY) {
  const z = zoom || 1;
  const s = Math.max(w / img.naturalWidth, h / img.naturalHeight) * z;
  const iw = img.naturalWidth * s, ih = img.naturalHeight * s;
  g.drawImage(img, x + (w - iw) / 2 + (panX || 0), y + (h - ih) / 2 + (panY || 0), iw, ih);
}
function wrap(g, text, maxW, maxLines) {
  const words = String(text || '').split(/\s+/), lines = [];
  let cur = '';
  words.forEach((w) => {
    const t = cur ? cur + ' ' + w : w;
    if (g.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
  });
  if (cur) lines.push(cur);
  if (lines.length > maxLines) { lines.length = maxLines; lines[maxLines - 1] = lines[maxLines - 1].replace(/\s*\S*$/, '') + '…'; }
  return lines;
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function pill(g, text, x, y, h, bg, fg, align, font) {
  g.font = font;
  const w = g.measureText(text).width + h * 0.9;
  const x0 = align === 'right' ? x - w : x;
  g.fillStyle = bg; rr(g, x0, y, w, h, h / 2); g.fill();
  g.fillStyle = fg; g.textBaseline = 'middle'; g.textAlign = 'center';
  g.fillText(text, x0 + w / 2, y + h / 2 + 1);
  return w;
}
function fallbackBg(g, w, h) {
  const gr = g.createLinearGradient(0, 0, w, h);
  gr.addColorStop(0, '#2A514C'); gr.addColorStop(1, '#1C2436');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.globalAlpha = 0.08; g.fillStyle = '#EBFA9E';
  for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(w * (i % 3) / 2.2 + w * 0.1, h * Math.floor(i / 3) / 2.2 + h * 0.12, Math.min(w, h) * 0.18, 0, Math.PI * 2); g.fill(); }
  g.globalAlpha = 1;
}
const SIZES = { square: [1080, 1080], wide: [1200, 628], story: [1080, 1920] };

// One frame of a banner. o: { lang, title, price, code, pct, by, link, img, kind }; p: 0..1 animation progress (1 = still).
function drawBanner(g, o, kind, p, zoom) {
  const [W, H] = SIZES[kind] || SIZES.square, ar = o.lang === 'ar', u = Math.min(W, H) / 1080;
  g.clearRect(0, 0, W, H);
  if (o.img) cover(g, o.img, 0, 0, W, H, zoom || 1); else fallbackBg(g, W, H);
  const sh = g.createLinearGradient(0, H * 0.35, 0, H);
  sh.addColorStop(0, 'rgba(18,22,34,0)'); sh.addColorStop(1, 'rgba(18,22,34,.86)');
  g.fillStyle = sh; g.fillRect(0, 0, W, H);
  const top = g.createLinearGradient(0, 0, 0, H * 0.22);
  top.addColorStop(0, 'rgba(18,22,34,.55)'); top.addColorStop(1, 'rgba(18,22,34,0)');
  g.fillStyle = top; g.fillRect(0, 0, W, H * 0.22);
  const m = Math.round(64 * u), side = ar ? 'right' : 'left', x = ar ? W - m : m;
  g.direction = ar ? 'rtl' : 'ltr';
  // wordmark and who recommends it
  g.fillStyle = '#EBFA9E'; rr(g, ar ? W - m - 66 * u : m, m, 66 * u, 66 * u, 16 * u); g.fill();
  g.fillStyle = '#1C2436'; g.font = fontFor('en', 900, 40 * u); g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('T', ar ? W - m - 33 * u : m + 33 * u, m + 35 * u);
  g.fillStyle = '#fff'; g.font = fontFor('en', 800, 40 * u); g.textAlign = side;
  g.fillText('TourPass', ar ? W - m - 84 * u : m + 84 * u, m + 35 * u);
  if (o.by) pill(g, o.by, ar ? m : W - m, m + 8 * u, 50 * u, 'rgba(255,255,255,.16)', '#fff', ar ? 'left' : 'right', fontFor(o.lang, 700, 24 * u));
  const ease = (t) => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
  const a1 = ease(p * 3), a2 = ease(p * 3 - 0.6), a3 = ease(p * 3 - 1.2);
  // title
  g.font = fontFor(o.lang, 800, (kind === 'wide' ? 62 : 76) * u);
  const lines = wrap(g, o.title, W - m * 2, kind === 'story' ? 3 : 2);
  const lh = (kind === 'wide' ? 70 : 86) * u;
  const baseY = kind === 'story' ? H * 0.62 : (kind === 'wide' ? H * 0.43 : H * 0.55);
  g.globalAlpha = a1; g.fillStyle = '#fff'; g.textAlign = side; g.textBaseline = 'alphabetic';
  lines.forEach((ln, i) => g.fillText(ln, x, baseY + i * lh + (1 - a1) * 40 * u));
  let y = baseY + lines.length * lh + 18 * u;
  g.globalAlpha = a2;
  if (o.price) { pill(g, o.price, ar ? W - m : m, y, 70 * u, '#EBFA9E', '#1C2436', ar ? 'right' : 'left', fontFor(o.lang, 800, 34 * u)); y += 100 * u; }
  g.globalAlpha = a3;
  if (o.code) {
    g.fillStyle = '#fff'; g.font = fontFor(o.lang, 700, 34 * u); g.textAlign = side; g.textBaseline = 'alphabetic';
    g.fillText(o.codeLine, x, y + 30 * u);
    y += 60 * u;
  }
  if (o.link) { g.fillStyle = 'rgba(255,255,255,.75)'; g.font = fontFor('en', 600, 24 * u); g.textAlign = side; g.fillText(o.link, x, Math.min(H - m * 0.6, y + 24 * u)); }
  g.globalAlpha = 1;
}
export async function banner(o, kind) {
  await fontsReady(o.lang);
  const [W, H] = SIZES[kind] || SIZES.square;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  drawBanner(c.getContext('2d'), o, kind, 1, 1);
  return c;
}
export function videoType() {
  if (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream) return '';
  const t = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'].filter((x) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(x))[0];
  return t || '';
}
function record(c, seconds, draw, onProgress) {
  const type = videoType();
  if (!type) return Promise.reject({ code: 'no_video' });
  return new Promise((resolve, reject) => {
    const stream = c.captureStream(30), chunks = [];
    let rec;
    try { rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 6000000 }); } catch (e) { reject({ code: 'no_video' }); return; }
    rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    rec.onstop = () => { stream.getTracks().forEach((t) => t.stop()); resolve(new Blob(chunks, { type: type.split(';')[0] })); };
    rec.onerror = () => reject({ code: 'record' });
    const t0 = performance.now(), ms = seconds * 1000;
    let done = false;
    const frame = () => {
      const t = Math.min(1, (performance.now() - t0) / ms);
      draw(t);
      if (onProgress) onProgress(t);
      if (t >= 1) { if (!done) { done = true; setTimeout(() => rec.stop(), 120); } return; }
      requestAnimationFrame(frame);
    };
    draw(0);
    rec.start(250);
    requestAnimationFrame(frame);
  });
}
// A 6-second square banner: slow zoom on the photo, the words arriving one by one.
export async function animatedBanner(o, onProgress) {
  await fontsReady(o.lang);
  const c = document.createElement('canvas');
  c.width = 1080; c.height = 1080;
  const g = c.getContext('2d');
  return record(c, 6, (t) => drawBanner(g, o, 'square', Math.min(1, t * 1.6), 1 + 0.12 * t), onProgress);
}
// A 15-second vertical video: up to four photos with captions, then the code and link.
export async function promoVideo(o, onProgress) {
  await fontsReady(o.lang);
  const W = 1080, H = 1920, ar = o.lang === 'ar';
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const slides = (o.slides && o.slides.length ? o.slides : [{ img: o.img, text: o.title }]).slice(0, 4);
  const per = 15 / (slides.length + 1);
  const drawSlide = (s, k, alpha, local) => {
    g.globalAlpha = alpha;
    if (s.img) cover(g, s.img, 0, 0, W, H, 1.04 + 0.1 * local, (ar ? -1 : 1) * 30 * local, 0); else fallbackBg(g, W, H);
    const sh = g.createLinearGradient(0, H * 0.45, 0, H);
    sh.addColorStop(0, 'rgba(18,22,34,0)'); sh.addColorStop(1, 'rgba(18,22,34,.85)');
    g.fillStyle = sh; g.fillRect(0, 0, W, H);
    g.direction = ar ? 'rtl' : 'ltr';
    g.fillStyle = '#fff'; g.font = fontFor(o.lang, 800, 78); g.textAlign = ar ? 'right' : 'left'; g.textBaseline = 'alphabetic';
    wrap(g, s.text, W - 160, 3).forEach((ln, i) => g.fillText(ln, ar ? W - 80 : 80, H * 0.72 + i * 92));
    g.fillStyle = '#EBFA9E'; g.font = fontFor('en', 800, 40); g.fillText('TourPass', ar ? W - 80 : 80, 140);
    g.globalAlpha = 1;
  };
  return record(c, 15, (t) => {
    const sec = t * 15, k = Math.min(slides.length, Math.floor(sec / per)), local = (sec - k * per) / per;
    g.clearRect(0, 0, W, H);
    if (k < slides.length) {
      drawSlide(slides[k], k, 1, local);
      if (local > 0.82 && k + 1 < slides.length) drawSlide(slides[k + 1], k + 1, (local - 0.82) / 0.18, 0);
    } else {
      drawBanner(g, o, 'story', Math.min(1, local * 2), 1.02 + 0.06 * local);
    }
  }, onProgress);
}

// ---------- invoice PDF ----------
// o: { lang, no, date, status, from: {name, lines[]}, to: {name, lines[]}, rows: [[desc, sub, amount]], total, local, rate, method, ref, note, labels }
// optional: totals [[label, value, size]] in place of total/rate/paid; accent, accentSoft, accentInk, logoInk, statusColor
export async function invoicePdf(o) {
  await fontsReady(o.lang);
  const S = 2, W = 595 * S, H = 842 * S, ar = o.lang === 'ar', L = o.labels;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
  g.direction = ar ? 'rtl' : 'ltr';
  const m = 48 * S, X = (x) => (ar ? W - x : x), al = (a) => (ar ? (a === 'left' ? 'right' : (a === 'right' ? 'left' : a)) : a);
  const text = (t, x, y, size, weight, color, align) => { g.font = fontFor(o.lang, weight || 400, size * S); g.fillStyle = color || '#1C2436'; g.textAlign = al(align || 'left'); g.textBaseline = 'alphabetic'; g.fillText(String(t), X(x), y); };
  const ACC = o.accent || '#696cff', ACC_SOFT = o.accentSoft || '#ececff', ACC_INK = o.accentInk || '#5457e5';
  // header band
  g.fillStyle = ACC; g.fillRect(0, 0, W, 8 * S);
  g.fillStyle = ACC; rr(g, ar ? W - m - 34 * S : m, 34 * S, 34 * S, 34 * S, 8 * S); g.fill();
  g.fillStyle = o.logoInk || '#fff'; g.font = fontFor('en', 900, 19 * S); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('T', ar ? W - m - 17 * S : m + 17 * S, 52 * S);
  text('TourPass', m + 44 * S, 52 * S + 7 * S, 19, 800);
  text(L.title, m, 104 * S, 22, 800);
  text(L.sub, m, 124 * S, 10.5, 400, '#6c7f95');
  // number, date, status
  const rx = W - m;
  [[L.no, o.no], [L.date, o.date], [L.status, o.status]].forEach((r, i) => {
    text(r[0], rx - 120 * S, (44 + i * 22) * S, 9.5, 700, '#6c7f95', 'right');
    text(r[1], rx, (44 + i * 22) * S, 10.5, 800, i === 2 ? (o.statusColor || '#2f7a10') : '#1C2436', 'right');
  });
  // from / to
  const block = (title, who, x, y) => {
    text(title, x, y, 9, 800, '#a1acb8');
    text(who.name, x, y + 18 * S, 12, 800);
    who.lines.forEach((ln, i) => text(ln, x, y + (34 + i * 15) * S, 9.5, 400, '#384c66'));
  };
  g.strokeStyle = '#e8e9f1'; g.lineWidth = S;
  g.beginPath(); g.moveTo(m, 146 * S); g.lineTo(W - m, 146 * S); g.stroke();
  block(L.from, o.from, m, 172 * S);
  block(L.to, o.to, 320 * S, 172 * S);
  // lines
  let y = 290 * S;
  g.fillStyle = '#f5f5f9'; g.fillRect(m, y - 18 * S, W - m * 2, 26 * S);
  text(L.colDesc, m + 10 * S, y, 9, 800, '#6c7f95');
  text(L.colAmount, rx - 10 * S, y, 9, 800, '#6c7f95', 'right');
  y += 28 * S;
  o.rows.slice(0, 18).forEach((r) => {
    text(r[0], m + 10 * S, y, 10.5, 700);
    if (r[1]) text(r[1], m + 10 * S, y + 14 * S, 9, 400, '#6c7f95');
    text(r[2], rx - 10 * S, y, 10.5, 800, '#1C2436', 'right');
    y += (r[1] ? 34 : 24) * S;
    g.beginPath(); g.moveTo(m, y - 12 * S); g.lineTo(W - m, y - 12 * S); g.stroke();
  });
  if (o.rows.length > 18) { text('+ ' + (o.rows.length - 18), m + 10 * S, y, 9.5, 700, '#6c7f95'); y += 22 * S; }
  // totals
  y += 10 * S;
  (o.totals || [[L.total, o.total, 13], [L.rate, o.rate, 10], [L.paid, o.local, 13]]).forEach((r) => {
    text(r[0], rx - 170 * S, y, r[2] === 13 ? 11 : 9.5, 700, '#6c7f95', 'right');
    // numbers and "1 USD = 48.6 EGP" stay left-to-right inside an Arabic invoice
    text(o.lang === 'ar' ? '\u2066' + r[1] + '\u2069' : r[1], rx, y, r[2], 800, '#1C2436', 'right');
    y += 24 * S;
  });
  // payment
  y += 14 * S;
  g.fillStyle = ACC_SOFT; rr(g, m, y - 18 * S, W - m * 2, 66 * S, 8 * S); g.fill();
  text(L.method, m + 14 * S, y, 9, 800, ACC_INK);
  text(o.method, m + 14 * S, y + 17 * S, 10.5, 700);
  text(L.ref + ' ' + o.ref, m + 14 * S, y + 34 * S, 9.5, 400, '#384c66');
  // footer
  text(o.note, m, H - 54 * S, 8.5, 400, '#6c7f95');
  text(L.footer, m, H - 38 * S, 8.5, 400, '#a1acb8');
  const jpg = new Uint8Array(await (await toBlob(c, 'image/jpeg', 0.92)).arrayBuffer());
  return pdfFromJpeg(jpg, W, H, o.no);
}
// A statement over as many A4 pages as its lines need: the agent's commission statement
// and the customer's account. o = { lang, no, date, title, sub, from: {name, lines}, to: {name, lines},
// summary: [[label, value, tone]], sections: [{ title, cols: [{ label, w, align }], rows: [[cell]], empty }],
// note, labels: { no, date, page, footer, from, to } }. A cell is text or { t, s } (a second, grey line).
export async function statementPdf(o) {
  await fontsReady(o.lang);
  const S = 2, W = 595 * S, H = 842 * S, ar = o.lang === 'ar', L = o.labels || {};
  const m = 40 * S, IW = W - m * 2, ACC = o.accent || '#1C2436', SOFT = o.accentSoft || '#F3FBDD', INK = o.accentInk || '#2A514C';
  const TONES = { ok: ['#E8F6EC', '#1E7A3C'], warn: ['#FFF4DF', '#9A5B00'], danger: ['#FDECEC', '#B42318'], info: ['#E8F1FB', '#1F5FA8'], brand: [SOFT, INK], muted: ['#F2F3F6', '#4A5568'] };
  const pages = [];
  let g = null, y = 0;
  const X = (x) => (ar ? W - x : x), al = (a) => (ar ? (a === 'left' ? 'right' : (a === 'right' ? 'left' : a)) : a);
  // numbers, money and codes stay left-to-right inside Arabic lines
  const keep = (t) => { const v = String(t == null ? '' : t); return ar && /^[\s$€£\d.,%+−\-–:/#A-Za-z()·]+$/.test(v) ? '⁦' + v + '⁩' : v; };
  const fit = (t, w) => { let v = String(t == null ? '' : t); if (!w || g.measureText(v).width <= w) return v; while (v.length > 1 && g.measureText(v + '…').width > w) v = v.slice(0, -1); return v + '…'; };
  // a long line broken into lines that fit the width
  const wrap = (t, w, size, weight) => {
    g.font = fontFor(o.lang, weight || 400, size * S);
    const out = [];
    let cur = '';
    String(t == null ? '' : t).split(/\s+/).forEach((wd) => {
      const next = cur ? cur + ' ' + wd : wd;
      if (cur && g.measureText(next).width > w) { out.push(cur); cur = wd; } else cur = next;
    });
    if (cur) out.push(cur);
    return out;
  };
  const text = (t, x, yy, size, weight, color, align, w) => {
    g.font = fontFor(o.lang, weight || 400, size * S); g.fillStyle = color || '#1C2436'; g.textAlign = al(align || 'left'); g.textBaseline = 'alphabetic';
    g.fillText(fit(keep(t), w), X(x), yy);
  };
  const line = (yy) => { g.strokeStyle = '#E6E8EF'; g.lineWidth = S; g.beginPath(); g.moveTo(m, yy); g.lineTo(W - m, yy); g.stroke(); };
  const newPage = (first) => {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
    g.direction = ar ? 'rtl' : 'ltr';
    pages.push({ c: c, g: g });
    g.fillStyle = ACC; g.fillRect(0, 0, W, 6 * S);
    g.fillStyle = ACC; rr(g, ar ? W - m - 30 * S : m, 26 * S, 30 * S, 30 * S, 7 * S); g.fill();
    g.fillStyle = o.logoInk || '#EBFA9E'; g.font = fontFor('en', 900, 17 * S); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('T', ar ? W - m - 15 * S : m + 15 * S, 41 * S);
    text('TourPass', m + 38 * S, 47 * S, 16, 800);
    text(o.title, W - m, 40 * S, first ? 15 : 11, 800, '#1C2436', 'right', IW / 2);
    text((L.no || '') + ' ' + (o.no || '') + ' · ' + (o.date || ''), W - m, 56 * S, 9, 600, '#6c7f95', 'right', IW / 2);
    y = 78 * S;
    if (!first) return;
    if (o.sub) { wrap(o.sub, IW, 10, 500).forEach((ln) => { text(ln, m, y, 10, 500, '#4A5568', 'left', IW); y += 14 * S; }); y += 4 * S; }
    line(y); y += 22 * S;
    const block = (title, who, x, w) => {
      if (!who) return 0;
      text(title, x, y, 8.5, 800, '#A1ACB8', 'left', w);
      text(who.name, x, y + 17 * S, 11.5, 800, '#1C2436', 'left', w);
      (who.lines || []).filter(Boolean).slice(0, 4).forEach((ln, i) => text(ln, x, y + (32 + i * 14) * S, 9, 400, '#384c66', 'left', w));
      return 32 * S + Math.min(4, (who.lines || []).filter(Boolean).length) * 14 * S;
    };
    const h1 = block(L.from || '', o.from, m, IW / 2 - 10 * S), h2 = block(L.to || '', o.to, m + IW / 2 + 10 * S, IW / 2 - 10 * S);
    y += Math.max(h1, h2) + 14 * S;
    // the summary, four boxes to a row
    const sm = o.summary || [];
    for (let i = 0; i < sm.length; i += 4) {
      const row = sm.slice(i, i + 4), bw = (IW - 3 * 8 * S) / 4;
      row.forEach((b, k) => {
        const tn = TONES[b[2]] || TONES.muted, bx = m + k * (bw + 8 * S);
        g.fillStyle = tn[0]; rr(g, ar ? W - bx - bw : bx, y, bw, 46 * S, 7 * S); g.fill();
        text(b[0], bx + 9 * S, y + 17 * S, 8, 800, tn[1], 'left', bw - 18 * S);
        text(b[1], bx + 9 * S, y + 36 * S, 12.5, 800, '#1C2436', 'left', bw - 18 * S);
      });
      y += 54 * S;
    }
    y += 6 * S;
  };
  const room = (h) => { if (y + h > H - 56 * S) newPage(false); };
  newPage(true);
  (o.sections || []).forEach((sec) => {
    const cols = sec.cols || [], tw = cols.reduce((a, c) => a + (c.w || 1), 0);
    const xs = [];
    let acc = m;
    cols.forEach((c) => { const w = IW * (c.w || 1) / tw; xs.push([acc, w]); acc += w; });
    const head = () => {
      g.fillStyle = '#F5F6F9'; g.fillRect(m, y - 15 * S, IW, 22 * S);
      cols.forEach((c, i) => { const r = c.align === 'right'; text(c.label, r ? xs[i][0] + xs[i][1] - 6 * S : xs[i][0] + 6 * S, y, 8, 800, '#6c7f95', r ? 'right' : 'left', xs[i][1] - 12 * S); });
      y += 24 * S;
    };
    room(70 * S);
    text(sec.title, m, y, 11.5, 800, INK, 'left', IW);
    y += 20 * S;
    if (!(sec.rows || []).length) { text(sec.empty || '—', m + 6 * S, y, 9.5, 400, '#6c7f95', 'left', IW); y += 26 * S; return; }
    head();
    (sec.rows || []).forEach((r, ri) => {
      const two = r.some((cell) => cell && typeof cell === 'object' && cell.s);
      const rh = (two ? 30 : 20) * S;
      if (y + rh > H - 56 * S) { newPage(false); head(); }
      if (ri % 2) { g.fillStyle = '#FBFBFD'; g.fillRect(m, y - 13 * S, IW, rh); }
      r.forEach((cell, i) => {
        if (!xs[i]) return;
        const c = cols[i], right = c.align === 'right', x = right ? xs[i][0] + xs[i][1] - 6 * S : xs[i][0] + 6 * S, w = xs[i][1] - 12 * S;
        const t = cell && typeof cell === 'object' ? cell.t : cell, sub = cell && typeof cell === 'object' ? cell.s : '';
        text(t, x, y, 9, c.bold ? 800 : 600, (cell && cell.color) || '#1C2436', right ? 'right' : 'left', w);
        if (sub) text(sub, x, y + 13 * S, 7.5, 400, '#6c7f95', right ? 'right' : 'left', w);
      });
      y += rh;
    });
    if (sec.total) {
      room(26 * S);
      line(y - 10 * S);
      sec.total.forEach((cell, i) => { if (!xs[i] || cell === '') return; const right = cols[i].align === 'right'; text(cell, right ? xs[i][0] + xs[i][1] - 6 * S : xs[i][0] + 6 * S, y + 4 * S, 9.5, 800, '#1C2436', right ? 'right' : 'left', xs[i][1] - 12 * S); });
      y += 22 * S;
    }
    y += 14 * S;
  });
  if (o.note) { const nl = wrap(o.note, IW, 8.5, 400); room((nl.length * 12 + 20) * S); nl.forEach((ln, i) => text(ln, m, y + (6 + i * 12) * S, 8.5, 400, '#4A5568', 'left', IW)); }
  // page numbers and the footer, now that the count is known
  pages.forEach((p, i) => {
    g = p.g;
    text(L.footer || '', m, H - 30 * S, 7.5, 400, '#A1ACB8', 'left', IW - 80 * S);
    text((L.page || '') + ' ' + (i + 1) + ' / ' + pages.length, W - m, H - 30 * S, 7.5, 700, '#6c7f95', 'right', 80 * S);
  });
  const jpgs = [];
  for (const p of pages) jpgs.push(new Uint8Array(await (await toBlob(p.c, 'image/jpeg', 0.9)).arrayBuffer()));
  return pdfFromJpegs(jpgs, W, H, o.no || o.title);
}
// Several pages, one JPEG each (statements).
function pdfFromJpegs(jpgs, w, h, title) {
  const PW = 595.28, PH = 841.89, enc = new TextEncoder(), parts = [], offs = [];
  let len = 0;
  const push = (x) => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
  push('%PDF-1.4\n'); push(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));
  const obj = (n, f) => { offs[n] = len; push(n + ' 0 obj\n'); f(); push('\nendobj\n'); };
  const n = jpgs.length, pageObj = (i) => 4 + i * 3, kids = jpgs.map((_, i) => pageObj(i) + ' 0 R').join(' ');
  obj(1, () => push('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(2, () => push('<< /Type /Pages /Kids [' + kids + '] /Count ' + n + ' >>'));
  obj(3, () => push('<< /Title (' + String(title || 'Statement').replace(/[()\\]/g, '').replace(/[^\x20-\x7e]/g, '') + ') /Producer (TourPass) >>'));
  const content = 'q ' + PW + ' 0 0 ' + PH + ' 0 0 cm /Im0 Do Q';
  jpgs.forEach((jpg, i) => {
    const p = pageObj(i);
    obj(p, () => push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PW + ' ' + PH + '] /Resources << /XObject << /Im0 ' + (p + 1) + ' 0 R >> /ProcSet [/PDF /ImageC] >> /Contents ' + (p + 2) + ' 0 R >>'));
    obj(p + 1, () => { push('<< /Type /XObject /Subtype /Image /Width ' + w + ' /Height ' + h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpg.length + ' >>\nstream\n'); push(jpg); push('\nendstream'); });
    obj(p + 2, () => push('<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream'));
  });
  const total = 4 + n * 3, xref = len;
  push('xref\n0 ' + total + '\n0000000000 65535 f \n' + offs.slice(1, total).map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join(''));
  push('trailer\n<< /Size ' + total + ' /Root 1 0 R /Info 3 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
  return new Blob(parts, { type: 'application/pdf' });
}
function pdfFromJpeg(jpg, w, h, title) {
  const PW = 595.28, PH = 841.89, enc = new TextEncoder(), parts = [], offs = [];
  let len = 0;
  const push = (x) => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
  push('%PDF-1.4\n'); push(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));
  const obj = (n, f) => { offs[n] = len; push(n + ' 0 obj\n'); f(); push('\nendobj\n'); };
  obj(1, () => push('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(2, () => push('<< /Type /Pages /Kids [3 0 R] /Count 1 >>'));
  obj(3, () => push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PW + ' ' + PH + '] /Resources << /XObject << /Im0 4 0 R >> /ProcSet [/PDF /ImageC] >> /Contents 5 0 R >>'));
  obj(4, () => { push('<< /Type /XObject /Subtype /Image /Width ' + w + ' /Height ' + h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpg.length + ' >>\nstream\n'); push(jpg); push('\nendstream'); });
  const content = 'q ' + PW + ' 0 0 ' + PH + ' 0 0 cm /Im0 Do Q';
  obj(5, () => push('<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream'));
  obj(6, () => push('<< /Title (' + String(title || 'Invoice').replace(/[()\\]/g, '') + ') /Producer (TourPass) >>'));
  const xref = len;
  push('xref\n0 7\n0000000000 65535 f \n' + offs.slice(1).map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join(''));
  push('trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
  return new Blob(parts, { type: 'application/pdf' });
}

// ---------- files ----------
export async function fetchBlob(url) {
  const r = await fetch(url);
  if (!r.ok) throw { code: 'fetch' };
  return r.blob();
}
// Rows → CSV text (Excel opens it with the right characters).
export function csv(rows) {
  const esc = (v) => { const x = String(v === undefined || v === null ? '' : v); return /[",\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; };
  return '﻿' + rows.map((r) => r.map(esc).join(',')).join('\n');
}
// CSV text → rows, for a bank file uploaded back into the Admin.
export function parseCsv(text) {
  const out = [];
  let row = [], cell = '', q = false;
  const s = String(text || '').replace(/^﻿/, '');
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q) { if (ch === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; continue; }
    if (ch === '"') q = true;
    else if (ch === ',' || ch === ';') { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && s[i + 1] === '\n') i++; row.push(cell); out.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell); out.push(row); }
  return out.filter((r) => r.some((x) => String(x).trim()));
}
