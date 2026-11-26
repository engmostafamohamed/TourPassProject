// The website's pages and the sections on each, as the team arranges them in
// Admin → Settings → Website & pages: a section can be hidden or moved up and down,
// and a page can be switched off (it leaves the menu and the footer, and its link
// shows the not-found page). Kept in db.siteLayout:
//   { order: { home: ['hero', 'why', …] }, hide: { 'home.stats': true }, off: { careers: true } }
// Only what the team changed is kept; everything else follows the original design.

// [page, its sections in the original order]. Home and Programmes are always on.
export const PAGES = [
  { id: 'home', fixed: true, secs: ['hero', 'trust', 'strip', 'places', 'featured', 'pillars', 'why', 'deals', 'stats', 'how', 'quote'] },
  { id: 'programs', fixed: true, secs: ['intro', 'filters', 'results'] },
  { id: 'destinations', secs: ['intro', 'cities', 'guide'] },
  { id: 'about', secs: ['intro', 'photo', 'story', 'values'] },
  { id: 'guides', secs: ['intro', 'list'] },
  { id: 'careers', secs: ['intro', 'photo', 'perks', 'roles'] },
  { id: 'blog', secs: ['intro', 'posts'] },
  { id: 'faq', secs: ['intro', 'list'] },
  { id: 'contact', secs: [] },
  { id: 'styleguide', secs: [] },
  // the not-found page always answers a broken link; its switch only takes it out of the menu
  { id: 'notfound', secs: [] }
];
// across every page: the deals bar above the menu and the band above the footer
export const SITEWIDE = ['ticker', 'cta'];
// a page that goes with another (the sample article belongs to the Journal)
export const PART_OF = { post: 'blog', program: 'programs', '404': 'notfound' };

const TPD = (typeof window !== 'undefined' && window.TPData) ? window.TPData : null;
function live(fn) { if (TPD) { TPD.onChange(fn); TPD.ready().then(fn, () => {}); } }

// a safe copy of what was saved (anything unknown is dropped)
export function norm(L) {
  const o = { order: {}, hide: {}, off: {} };
  if (!L || typeof L !== 'object') return o;
  PAGES.forEach((p) => {
    const ord = L.order && Array.isArray(L.order[p.id]) ? L.order[p.id].filter((x, i, a) => p.secs.indexOf(x) > -1 && a.indexOf(x) === i) : null;
    if (ord && ord.length) o.order[p.id] = ord;
    if (!p.fixed && L.off && L.off[p.id] === true) o.off[p.id] = true;
  });
  Object.keys((L && L.hide) || {}).forEach((k) => { if (L.hide[k] === true) o.hide[k] = true; });
  return o;
}
// a page's sections in the order the team set (a section added later keeps its place in the design)
export function sections(L, page) {
  const p = PAGES.filter((x) => x.id === page)[0];
  if (!p) return [];
  const n = norm(L), saved = n.order[page] || [];
  const out = saved.slice();
  p.secs.forEach((id, i) => {
    if (out.indexOf(id) > -1) return;
    // after the section that comes before it in the design, or first
    let at = 0;
    for (let j = i - 1; j >= 0; j--) { const k = out.indexOf(p.secs[j]); if (k > -1) { at = k + 1; break; } }
    out.splice(at, 0, id);
  });
  return out.map((id, i) => ({ id: id, n: i, on: !n.hide[page + '.' + id] }));
}
export function pageOn(L, page) {
  const id = PART_OF[page] || page, p = PAGES.filter((x) => x.id === id)[0];
  if (!p || p.fixed) return true;
  return !norm(L).off[id];
}
export function siteOn(L, id) { return !norm(L).hide['site.' + id]; }

function read() { const d = TPD ? TPD.db() : null; return norm(d && d.siteLayout); }
export let LAYOUT = read();
live(() => { LAYOUT = read(); });
