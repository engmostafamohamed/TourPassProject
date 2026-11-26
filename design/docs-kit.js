// docs-kit.js — the documents an agent adds to a join request.
// A file is checked (JPG, PNG, WebP or PDF, at most 5 MB), a picture is made smaller, and the
// file is kept on this device in IndexedDB under its id. Files never go into the page's shared
// data, which anyone with the link can read; only their details do (type, name, size, dates,
// the team's decision). A real deployment uploads them to private storage on a server.
const DBN = 'tp-docs', ST = 'files', MAX = 5 * 1024 * 1024, RAW_MAX = 25 * 1024 * 1024, EDGE = 1800;
const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf' };
const BY_EXT = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', pdf: 'application/pdf' };
let mem = null, dbp = null;

function open() {
  return new Promise((res, rej) => {
    try {
      const r = indexedDB.open(DBN, 1);
      r.onupgradeneeded = () => { try { r.result.createObjectStore(ST); } catch (e) {} };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
      r.onblocked = () => rej(new Error('blocked'));
    } catch (e) { rej(e); }
  });
}
// IndexedDB, or (a private window, blocked storage) a map kept for this visit only
function db() {
  if (!dbp) dbp = open().catch(() => { mem = mem || new Map(); return null; });
  return dbp;
}
export function where() { return db().then((d) => (d ? 'device' : 'visit')); }
function tx(mode, fn) {
  return db().then((d) => {
    if (!d) return fn(null);
    return new Promise((res, rej) => {
      let out;
      try {
        const t = d.transaction(ST, mode), st = t.objectStore(ST);
        out = fn(st);
        t.oncomplete = () => res(out && out.result !== undefined ? out.result : out);
        t.onerror = () => rej(t.error);
        t.onabort = () => rej(t.error);
      } catch (e) { rej(e); }
    });
  });
}
// rec: { blob, name, type, size }
export function put(id, rec) {
  return tx('readwrite', (st) => { if (!st) { mem.set(id, rec); return 'visit'; } st.put(rec, id); return 'device'; });
}
export function get(id) {
  return db().then((d) => {
    if (!d) return (mem && mem.get(id)) || null;
    return new Promise((res) => {
      try {
        const r = d.transaction(ST, 'readonly').objectStore(ST).get(id);
        r.onsuccess = () => res(r.result || null);
        r.onerror = () => res(null);
      } catch (e) { res(null); }
    });
  });
}
export function del(id) {
  return tx('readwrite', (st) => { if (!st) { if (mem) mem.delete(id); return true; } st.delete(id); return true; }).catch(() => false);
}

function kindOf(file) {
  const t = String(file.type || '').toLowerCase(), ext = String(file.name || '').split('.').pop().toLowerCase();
  return TYPES[t] ? t : (BY_EXT[ext] || '');
}
function loadImage(file) {
  return new Promise((res, rej) => {
    const u = URL.createObjectURL(file), img = new Image();
    img.onload = () => { URL.revokeObjectURL(u); res(img); };
    img.onerror = () => { URL.revokeObjectURL(u); rej({ code: 'read' }); };
    img.src = u;
  });
}
function head(file, n) {
  return new Promise((res) => {
    try { const r = new FileReader(); r.onload = () => res(String(r.result || '')); r.onerror = () => res(''); r.readAsText(file.slice(0, n)); } catch (e) { res(''); }
  });
}
// A picked file, ready to keep: { blob, name, type, size, w, h }. Fails with { code }:
// 'type' (not a picture or a PDF), 'size' (over 5 MB, or a picture too large to shrink), 'read'.
export async function prepare(file) {
  if (!file) throw { code: 'read' };
  const t = kindOf(file), name = String(file.name || 'document').slice(0, 120);
  if (!t) throw { code: 'type' };
  if (t === 'application/pdf') {
    if (file.size > MAX) throw { code: 'size' };
    if (!/^%PDF-/.test(await head(file, 5))) throw { code: 'type' };
    return { blob: file, name: name, type: t, size: file.size, w: 0, h: 0 };
  }
  if (file.size > RAW_MAX) throw { code: 'size' };
  const img = await loadImage(file);
  const w0 = img.naturalWidth, h0 = img.naturalHeight;
  if (!w0 || !h0) throw { code: 'read' };
  const k = Math.min(1, EDGE / Math.max(w0, h0)), w = Math.max(1, Math.round(w0 * k)), h = Math.max(1, Math.round(h0 * k));
  // a small PNG (a logo) stays a PNG; everything else becomes a JPEG
  const keepPng = t === 'image/png' && file.size <= 600 * 1024 && k === 1;
  if (keepPng || (k === 1 && file.size <= 900 * 1024 && t !== 'image/png')) return { blob: file, name: name, type: t, size: file.size, w: w0, h: h0 };
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
  g.drawImage(img, 0, 0, w, h);
  const blob = await new Promise((res) => { try { c.toBlob((b) => res(b), 'image/jpeg', 0.86); } catch (e) { res(null); } });
  if (!blob) throw { code: 'read' };
  if (blob.size > MAX) throw { code: 'size' };
  return { blob: blob, name: name.replace(/\.(png|webp|jpe?g)$/i, '') + '.jpg', type: 'image/jpeg', size: blob.size, w: w, h: h };
}

// A drawn stand-in for the demo's sample documents (a card, or a page for certificates).
export function sampleUrl(o) {
  o = o || {};
  const esc = (x) => String(x || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const card = o.shape !== 'page';
  const W = card ? 860 : 620, H = card ? 540 : 860, rtl = !!o.rtl;
  const x0 = rtl ? W - 48 : 48, anchor = rtl ? 'end' : 'start';
  const lines = (o.lines || []).slice(0, 6);
  let svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">'
    + '<rect width="' + W + '" height="' + H + '" rx="' + (card ? 28 : 6) + '" fill="#F4F1EA"/>'
    + '<rect width="' + W + '" height="' + (card ? 92 : 120) + '" rx="' + (card ? 28 : 6) + '" fill="#1F4E46"/><rect y="' + (card ? 64 : 92) + '" width="' + W + '" height="28" fill="#1F4E46"/>'
    + '<text x="' + x0 + '" y="' + (card ? 58 : 72) + '" text-anchor="' + anchor + '" font-family="Arial, sans-serif" font-size="' + (card ? 30 : 32) + '" font-weight="700" fill="#EBFA9E">' + esc(o.title) + '</text>';
  if (card) svg += '<rect x="' + (rtl ? 48 : W - 248) + '" y="132" width="200" height="250" rx="14" fill="#D9D3C4"/><circle cx="' + (rtl ? 148 : W - 148) + '" cy="225" r="52" fill="#BDB5A3"/><rect x="' + (rtl ? 78 : W - 218) + '" y="290" width="140" height="70" rx="35" fill="#BDB5A3"/>';
  lines.forEach((l, i) => {
    const y = (card ? 170 : 200) + i * (card ? 58 : 70);
    svg += '<text x="' + x0 + '" y="' + y + '" text-anchor="' + anchor + '" font-family="Arial, sans-serif" font-size="17" fill="#7A7366">' + esc(l[0]) + '</text>'
      + '<text x="' + x0 + '" y="' + (y + 26) + '" text-anchor="' + anchor + '" font-family="Arial, sans-serif" font-size="24" font-weight="700" fill="#1C2436">' + esc(l[1]) + '</text>';
  });
  if (!card) for (let i = 0; i < 5; i++) svg += '<rect x="48" y="' + (640 + i * 30) + '" width="' + (W - 96 - (i % 2) * 120) + '" height="10" rx="5" fill="#E2DCCD"/>';
  svg += '<text x="' + (W / 2) + '" y="' + (H / 2 + 40) + '" text-anchor="middle" font-family="Arial, sans-serif" font-size="' + (card ? 92 : 110) + '" font-weight="900" fill="#C0392B" fill-opacity=".16" transform="rotate(-18 ' + (W / 2) + ' ' + (H / 2) + ')">' + esc(o.mark || 'SAMPLE') + '</text></svg>';
  // a blob: address (not data:), so pages can use it in CSS backgrounds and <img> alike
  try { return URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })); } catch (e) { return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); }
}
