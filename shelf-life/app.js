// Shelf Life: books, authors, best-sellers, critics vs. readers, school shelf, book vs. movie, settings map, games.
{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const GC = ['#f26b21', '#e0b13a', '#a98be0', '#57bde3', '#ec6363', '#a6a6a6', '#f39abb', '#5fd3b4', '#ffd23f', '#cfa274', '#97bdf0', '#bcd770'];
const GS = ['Literary', 'Classic', 'Fantasy', 'Sci-fi', 'Mystery', 'Horror', 'Romance', 'YA', "Children's", 'Historical', 'Nonfiction', 'Poetry & drama'];
const LISTS = {M: 'Modern Library 100', T: 'TIME 100 Novels', G: 'The Guardian 100', L: 'Le Monde 100', P: 'Pulitzer Prize', K: 'Booker Prize', N: 'National Book Award', H: 'Hugo Award', E: 'Nebula Award', Y: 'Newbery Medal', C: 'Carnegie Medal'};
let G = [], B = [], A = [], AM = new Map(), BEST = [], BY = new Map(), AU = new Map(), current = null;
const yr = y => y < 0 ? (-y) + ' BC' : String(y);
const yrs = (a, b) => a == null ? '' : (a === b ? yr(a) : yr(a) + '–' + yr(b));
const mil = s => s == null ? '' : s >= 1 ? (s >= 100 ? Math.round(s) : +s.toFixed(1)) + ' million' : Math.round(s * 1000).toLocaleString() + ',000';
const milS = s => s == null ? '' : s >= 1 ? (s >= 100 ? Math.round(s) : +s.toFixed(1)) + 'M' : Math.round(s * 1000) + 'K';
const kN = n => n == null ? '' : n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, '') + 'M' : n + 'K';
const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const store = {get(k, d) { try { const v = localStorage.getItem('shelf-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('shelf-' + k, JSON.stringify(v)); } catch (e) {} }};
const cssColor = (v, fb) => { const e = document.createElement('i'); e.style.color = `var(${v}${fb ? ', ' + fb : ''})`; e.style.display = 'none'; document.body.append(e); const c = getComputedStyle(e).color; e.remove(); return c; };

const fold = s => String(s ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, '').toLowerCase();
const slug = s => fold(s).replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
// Other names people know a book by, for search and guessing.
const ALSO = {'Nineteen Eighty-Four': '1984', "Harry Potter and the Sorcerer's Stone": "Harry Potter and the Philosopher's Stone", 'The Golden Compass': 'Northern Lights', "Alice's Adventures in Wonderland": 'Alice in Wonderland', 'Frankenstein': 'The Modern Prometheus', 'Moby-Dick': 'Moby Dick', 'One Hundred Years of Solitude': '100 Years of Solitude', 'Catch-22': 'Catch 22', 'Slaughterhouse-Five': 'Slaughterhouse 5'};
let MINE = store.get('mine', {}); if (!MINE || typeof MINE !== 'object') MINE = {}; // book slug -> 'r' (read) or 'w' (want to read)
let hiMine = !!store.get('hiMine', false);
const mineCount = () => Object.keys(MINE).length;
function toast(msg) {
  const n = document.createElement('div'); n.className = 'toast'; n.setAttribute('role', 'status'); n.textContent = msg;
  document.body.append(n); setTimeout(() => n.remove(), 2400);
}
async function shareText(text) {
  if (window.shareProject) return window.shareProject('Shelf Life', text);
  try { await navigator.clipboard.writeText(text); toast('Result copied to clipboard'); }
  catch { window.prompt('Copy your result', text); }
}

// ---------- theme, classic covers & nav edge fade ----------
const isDark = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches; };
function syncTheme() {
  const d = isDark();
  $('themeBtn').textContent = d ? 'Light mode' : 'Dark mode';
  $('themeBtn').setAttribute('aria-pressed', d);
  if (current === 'map') paintMap();
}
$('themeBtn').onclick = () => {
  const next = isDark() ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem('shelf-theme', next); } catch {}
  syncTheme();
};
new MutationObserver(syncTheme).observe(document.documentElement, {attributeFilter: ['data-theme']});
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', syncTheme);
syncTheme();

function syncCovers() {
  const on = document.documentElement.dataset.covers === 'classic';
  $('covBtn').setAttribute('aria-pressed', on);
}
$('covBtn').onclick = () => {
  const on = document.documentElement.dataset.covers === 'classic';
  if (on) delete document.documentElement.dataset.covers; else document.documentElement.dataset.covers = 'classic';
  try { localStorage.setItem('shelf-covers', on ? 'all' : 'classic'); } catch {}
  syncCovers();
};
syncCovers();

function syncNavFade() {
  const nav = $('nav'), w = $('navWrap'); if (!nav || !w) return;
  w.classList.toggle('fade-l', nav.scrollLeft > 2);
  w.classList.toggle('fade-r', nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 2);
}
$('nav').addEventListener('scroll', syncNavFade, {passive: true});
addEventListener('resize', syncNavFade);

function syncMineToggles() {
  const n = mineCount(), active = hiMine && n > 0;
  for (const id of ['crMine', 'mpMine', 'scMine', 'bsMine']) {
    const el = $(id); if (!el) continue;
    el.setAttribute('aria-pressed', active);
    el.textContent = n ? `Highlight my books (${n})` : 'Highlight my books';
  }
}
function toggleHiMine() {
  if (!mineCount()) { toast('Mark books as Read or Want on All books or My shelf first.'); return; }
  hiMine = !hiMine; store.set('hiMine', hiMine); syncMineToggles();
  if (current === 'critics') drawCritics();
  else if (current === 'map') updateMap();
  else if (current === 'school') renderSchool();
  else if (current === 'best-sellers') setBestYear(bsY);
}
for (const id of ['crMine', 'mpMine', 'scMine', 'bsMine']) $(id).onclick = toggleHiMine;

// ---------- covers, photos and live Wikipedia lookups ----------
function cover(b, i) {
  const g = b.g == null ? '#bdbdbd' : GC[b.g];
  return `<div class="cv" style="--g:${g}"${b.k ? ` data-k="${esc(b.k)}"${MINE[b.k] ? ` data-m="${MINE[b.k]}"` : ''}` : ''}><span class="k">${esc(b.g == null ? '' : GS[b.g])}</span><div class="m"><div class="ct">${esc(b.t)}</div><div class="ca">${esc(b.a)}</div></div><span class="o"></span>${b.w ? `<img alt="" loading="lazy" data-w="${esc(b.w)}">` : ''}<span class="mk"></span></div>`;
}
function pic(a) {
  const st = AU.get(a.n), g = st && st.top != null ? GC[st.top] : '#f26b21';
  const ini = a.n.replace(/\b(Dr|Jr|Sr)\.?/g, '').split(/\s+/).filter(Boolean).map(w => w[0]).filter(c => /\p{L}/u.test(c));
  const m = (ini[0] || '') + (ini.length > 1 ? ini[ini.length - 1] : '');
  return `<div class="pic" style="--g:${g}">${esc(m)}${a.w ? `<img alt="" loading="lazy" data-w="${esc(a.w)}">` : ''}</div>`;
}
const WI = new Map(); let wikiOff = false, wikiBusy = false, wikiFails = 0;
function applyWiki() {
  for (const img of document.querySelectorAll('img[data-w]:not([src])')) { const w = WI.get(img.dataset.w); if (w && w.img) { img.src = w.img; if (img.complete && img.naturalWidth) img.classList.add('on'); } }
  for (const sum of document.querySelectorAll('[data-sum]')) if (!sum.textContent) { const w = WI.get(sum.dataset.sum); if (w && w.ex) sum.textContent = w.ex; }
}
function loadWiki(extra) {
  if (wikiOff || wikiBusy) return;
  const want = new Set(extra || []);
  for (const img of document.querySelectorAll('img[data-w]:not([src])')) if (!WI.has(img.dataset.w)) want.add(img.dataset.w);
  const titles = [...want].filter(t => !WI.has(t)).slice(0, 20);
  if (!titles.length) return;
  wikiBusy = true;
  const u = 'https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&redirects=1&prop=pageimages%7Cpageprops%7Cextracts&exintro=1&explaintext=1&exsentences=3&exlimit=max&piprop=thumbnail&pithumbsize=400&pilicense=any&ppprop=disambiguation&titles=' + encodeURIComponent(titles.join('|'));
  fetch(u).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(j => {
    const q = j.query || {}, map = {}, pg = {};
    for (const n of (q.normalized || []).concat(q.redirects || [])) map[n.from] = n.to;
    for (const p of q.pages || []) pg[p.title] = p;
    for (const t of titles) {
      let x = t; for (let k = 0; k < 3 && map[x]; k++) x = map[x];
      const p = pg[x], dis = p && p.pageprops && 'disambiguation' in p.pageprops;
      let img = p && p.thumbnail ? p.thumbnail.source : '';
      if (dis || !/^https:\/\/upload\.wikimedia\.org\//.test(img)) img = '';
      WI.set(t, {img, ex: !dis && p && p.extract ? p.extract : ''});
    }
    wikiBusy = false; wikiFails = 0; applyWiki(); loadWiki();
  }).catch(() => { wikiBusy = false; if (++wikiFails >= 3) wikiOff = true; else setTimeout(() => loadWiki(titles), 2500 * wikiFails); });
}
document.addEventListener('load', e => { const t = e.target; if (t.tagName === 'IMG' && t.dataset.w && t.naturalWidth) t.classList.add('on'); }, true);
document.addEventListener('error', e => { const t = e.target; if (t.tagName === 'IMG' && t.dataset.w) { t.classList.remove('on'); t.removeAttribute('src'); t.removeAttribute('data-w'); } }, true);
const afterRender = () => requestAnimationFrame(() => { applyWiki(); loadWiki(); });

// ---------- dialogs ----------
const dlg = $('dlg');
$('dClose').onclick = () => dlg.close();
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
const PCT = {b: [], f: []};
let adSrc = store.get('adSrc', 'imdb');
const SRC = {imdb: ['IMDb', 10, 1], lb: ['Letterboxd', 5, 2]};
const mr = f => adSrc === 'lb' ? f.lb : f.r;
const hasAd = b => !!(b.f && b.r && mr(b.f[0]) != null);
function setPCT() { PCT.b = []; PCT.f = []; for (const b of B) if (hasAd(b)) { PCT.b.push(b.r); PCT.f.push(mr(b.f[0])); } }
const pct = (arr, v) => { let lo = 0, eq = 0; for (const x of arr) { if (x < v) lo++; else if (x === v) eq++; } return Math.round((lo + eq / 2) / arr.length * 100); };
const bp = b => pct(PCT.b, b.r), fp = f => pct(PCT.f, mr(f));
function verdict(b, f) { if (mr(f) == null) return null; const d = bp(b) - fp(f); return d > 10 ? 'b' : d < -10 ? 'm' : 't'; }
const WIN = {b: 'Book wins', m: 'Movie wins', t: 'Tie'};
const markBtns = (b, cls) => ['w', 'r'].map(m => `<button type="button" class="${cls}" data-mark="${m}" data-mk="${esc(b.k)}" aria-pressed="${MINE[b.k] === m}"${cls ? '' : ` aria-label="${m === 'r' ? 'Read' : 'Want to read'}: ${esc(b.t)}"`}>${m === 'r' ? (cls ? "I've read it" : 'Read') : (cls ? 'Want to read' : 'Want')}</button>`).join('');
// Books alike: genre first, then a shared place, the same author, era, and how widely read each is.
function likeness(a, b) {
  let s = a.g === b.g ? 4 : 0;
  if (a.a === b.a) s += 1.5;
  const at = p => p.w || p.n, pa = (a.p || []).map(at);
  if ((b.p || []).some(p => pa.includes(at(p)))) s += 1.5;
  s += 2.5 * Math.exp(-Math.abs(a.y - b.y) / 35);
  if (a.l && b.l) s += .8;
  if (a.h && b.h) s += .4;
  return s + Math.min(1, (b.n || 0) / 3000) + ((b.r || 3.8) - 3.8);
}
function alike(i, n) {
  const per = new Map(), out = [];
  for (const [j] of B.map((b, j) => [j, likeness(B[i], b)]).filter(x => x[0] !== i).sort((p, q) => q[1] - p[1])) { const c = per.get(B[j].a) || 0; if (c >= 2) continue; per.set(B[j].a, c + 1); out.push(j); if (out.length === n) break; }
  return out;
}
function drawBook(i) {
  const b = B[i]; if (!b) return;
  const pl = (b.p || []).filter(p => p.n).map(p => `<li>${esc(p.n)}${p.y0 != null ? ', ' + esc(yrs(p.y0, p.y1)) : ''}</li>`).join('');
  const wl = (b.p || []).filter(p => p.w).map(p => esc(p.w)).join(', ');
  const films = (b.f || []).map(f => { const w = b.r && hasAd(b) ? verdict(b, f) : null; return `<li>${esc(f.t)} (${f.y}), IMDb ${f.r.toFixed(1)}${f.lb != null ? ` · Letterboxd ${f.lb.toFixed(2)}` : ''}${w ? `<span class="win ${w}">${WIN[w]}</span>` : ''}</li>`; }).join('');
  const best = BEST.filter(r => r[4] === i).map(r => `${r[0]} (#${r[1]})`).join(', ');
  $('dBody').innerHTML = `<div class="dtop"><div>${cover(b)}</div><div><h3 id="dTitle">${esc(b.t)}</h3>
   <p style="margin:0 0 6px">by <button type="button" class="alink" data-au="${esc(b.a)}">${esc(b.a)}</button></p>
   <p class="sm" style="margin:0 0 10px">${esc(yr(b.y))} · ${esc(G[b.g])}${b.h ? ' · ' + (b.h === 1 ? 'one of the most assigned books in US high schools' : 'often assigned in US high schools') : ''}</p>
   <div class="marks">${markBtns(b, 'btn')}</div><p data-sum="${esc(b.w || '')}" style="margin:0"></p></div></div>
   <div class="kv">${b.r ? `<div><span>Goodreads</span><b>${b.r.toFixed(2)}</b>${b.n ? ` <span>${kN(b.n)} ratings</span>` : ''}</div>` : ''}${b.s ? `<div><span>Copies sold</span><b>${milS(b.s)}</b><span>${b.sw ? 'Wikipedia estimate' : 'reported estimate'}</span></div>` : ''}${b.c ? `<div><span>Critics' score</span><b>${b.c}</b><span>${b.l.length} list${b.l.length === 1 ? '' : 's'} or prize${b.l.length === 1 ? '' : 's'}</span></div>` : ''}${best ? `<div><span>US top 10 of the year</span><b>${esc(best)}</b></div>` : ''}</div>
   ${b.l ? `<p class="sm" style="margin:0 0 10px">On: ${b.l.split('').map(c => esc(LISTS[c])).join(', ')}</p>` : ''}
   ${pl ? `<h3 style="font-size:16px;margin-top:14px">Where it's set</h3><ul style="margin:0;padding-left:20px">${pl}</ul>` : ''}${wl ? `<p class="sm">Set in a made-up world: ${wl}</p>` : ''}
   ${films ? `<h3 style="font-size:16px;margin-top:14px">On screen</h3><ul style="margin:0;padding-left:20px">${films}</ul><p class="sm" style="margin-top:4px">${b.r && hasAd(b) ? `The book rates higher on Goodreads than ${bp(b)}% of the adapted books here; the winner is whichever version ranks higher on its own site (movies judged on ${SRC[adSrc][0]}).` : ''}</p>` : ''}
   <h3 style="font-size:16px;margin-top:18px">More like this</h3><div class="like">${alike(i, 6).map(tile).join('')}</div>
   ${b.w ? `<p style="margin-top:14px"><a rel="noopener" target="_blank" href="https://en.wikipedia.org/wiki/${encodeURIComponent(b.w.replace(/ /g, '_'))}">Read more on Wikipedia</a></p>` : ''}`;
  if (!dlg.open) dlg.showModal(); dlg.querySelector('.sheet').scrollTop = 0;
  if (b.w) loadWiki([b.w]); afterRender();
}
function drawAuthor(name) {
  const a = AM.get(name); if (!a) return;
  const st = AU.get(name) || {books: [], best: [], gc: []};
  const bks = st.books.map(i => B[i]);
  let html = `<div class="dtop" style="grid-template-columns:120px minmax(0,1fr)"><div>${pic(a)}</div><div><h3 id="dTitle">${esc(a.n)}</h3>
   <p class="sm" style="margin:0 0 8px">${a.b != null ? esc(yr(a.b)) + '–' + (a.d != null ? esc(yr(a.d)) : '') : ''}${a.co ? ' · ' + esc(a.co) : ''}</p>
   ${a.x ? `<p style="margin:0 0 6px">${esc(a.x)}</p>` : ''}<p data-sum="${esc(a.w || '')}" class="sm" style="margin:0"></p>
   <div class="chips">${st.gc.slice(0, 4).map(([g, n]) => `<span class="chip" style="--g:${GC[g]}">${esc(G[g])}</span>`).join('')}</div></div></div>
   <div class="kv">${a.s ? `<div><span>Copies sold, all books</span><b>${milS(a.s)}</b><span>rough estimate</span></div>` : ''}<div><span>Books on this site</span><b>${bks.length}</b></div>${st.best.length ? `<div><span>US yearly top-10 books</span><b>${st.best.length}</b></div>` : ''}${st.avg ? `<div><span>Average Goodreads</span><b>${st.avg.toFixed(2)}</b></div>` : ''}</div>`;
  if (bks.length) {
    const ys = bks.map(b => b.y), lo = Math.min(...ys, a.b != null ? a.b + 18 : Infinity), hi = Math.max(...ys);
    const span = Math.max(hi - lo, 4), pad = span * .06, x = y => ((y - lo + pad) / (span + pad * 2)) * 100;
    const lanes = []; const pts = st.books.map(i => B[i]).map((b, k) => ({b, i: st.books[k], x: x(b.y)})).sort((p, q) => p.x - q.x);
    for (const p of pts) { let l = 0; while (lanes[l] != null && p.x - lanes[l] < 9) l++; lanes[l] = p.x; p.l = l; }
    const h = 74 * Math.max(1, lanes.length) + 12;
    const tick = [lo, Math.round((lo + hi) / 2), hi].filter((v, k, arr) => arr.indexOf(v) === k);
    html += `<h3 style="font-size:16px;margin-top:16px">Career on this site</h3><div class="career" style="height:${h}px">${pts.map(p => `<button type="button" class="pt" data-b="${p.i}" style="left:${p.x}%;bottom:${6 + p.l * 74}px" title="${esc(p.b.t)}, ${esc(yr(p.b.y))}" aria-label="${esc(p.b.t)}, ${esc(yr(p.b.y))}">${cover(p.b)}</button>`).join('')}${tick.map(t => `<span class="yr" style="left:${x(t)}%">${esc(yr(t))}</span>`).join('')}</div>`;
    html += `<ol class="board">${st.books.slice().sort((p, q) => B[p].y - B[q].y).map(i => row(i, yr(B[i].y), B[i].r ? '★ ' + B[i].r.toFixed(2) : '')).join('')}</ol>`;
  }
  if (st.best.length) html += `<h3 style="font-size:16px;margin-top:16px">In the US top 10 of the year</h3><p class="sm" style="margin:0">${st.best.map(r => `${esc(r[2])} (${r[0]}, #${r[1]})`).join(' · ')}</p>`;
  if (a.w) html += `<p style="margin-top:14px"><a rel="noopener" target="_blank" href="https://en.wikipedia.org/wiki/${encodeURIComponent(a.w.replace(/ /g, '_'))}">Read more on Wikipedia</a></p>`;
  $('dBody').innerHTML = html;
  if (!dlg.open) dlg.showModal(); dlg.querySelector('.sheet').scrollTop = 0;
  if (a.w) loadWiki([a.w]); afterRender();
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-b],[data-au]'); if (!t) return;
  if (t.closest('#gBody') && !t.closest('.tli')) return;
  if (t.dataset.b != null) openBook(+t.dataset.b); else openAuthor(t.dataset.au);
});

// ---------- my shelf marks ----------
function syncAllMarks() {
  for (const c of document.querySelectorAll('.cv[data-k]')) { const m = MINE[c.dataset.k]; if (m) c.dataset.m = m; else delete c.dataset.m; }
  for (const b of document.querySelectorAll('[data-mk]')) b.setAttribute('aria-pressed', MINE[b.dataset.mk] === b.dataset.mark);
  syncMineToggles();
}
function setMark(k, m) {
  if (MINE[k] === m) delete MINE[k]; else MINE[k] = m;
  store.set('mine', MINE);
  syncAllMarks();
  if (current === 'my-shelf') renderMine();
  else if (hiMine) {
    if (current === 'critics') drawCritics();
    else if (current === 'map') updateMap();
    else if (current === 'school') renderSchool();
    else if (current === 'best-sellers') setBestYear(bsY);
  }
}
document.addEventListener('click', e => { const b = e.target.closest('[data-mark]'); if (b) setMark(b.dataset.mk, b.dataset.mark); });
addEventListener('storage', e => { if (e.key === 'shelf-mine') { MINE = store.get('mine', {}) || {}; syncAllMarks(); done.clear(); RENDER[current](); done.add(current); } });
const markPill = k => { const m = MINE[k]; return m === 'r' ? '<span class="pill r">Read</span>' : m === 'w' ? '<span class="pill w">Want</span>' : ''; };
const row = (i, sub, v, n, hi) => { const b = B[i], m = hi ? MINE[b.k] : ''; return `<li data-b="${i}"${m ? ` class="hi-${m}"` : ''}>${n != null ? `<span class="n">${n}</span>` : '<span></span>'}<div>${cover(b)}</div><div><button type="button" class="tt lk">${esc(b.t)}</button>${hi ? markPill(b.k) : ''}<div class="sub">${esc(b.a)}${sub ? ' · ' + esc(sub) : ''}</div></div><span class="v">${esc(v || '')}</span></li>`; };
const tileMeta = (i, meta) => { const b = B[i]; return `<button type="button" class="bk" data-b="${i}">${cover(b)}<div class="t">${esc(b.t)}</div><div class="s">${esc(b.a)}</div>${meta ? `<div class="meta">${esc(meta)}</div>` : ''}</button>`; };
const tile = i => tileMeta(i, '');

// ---------- the bookshelf ----------
const spineF = (b, w, h) => Math.max(11, Math.min(20, w * .56, (h - 78) / (b.t.length * .47))).toFixed(1); // shrink long titles to fit
const spine = (i, mark, gap, tab) => { const b = B[i], w = Math.round(24 + Math.sqrt(Math.min(1, (b.n || 20) / 9000)) * 38), h = Math.round(158 + Math.max(0, Math.min(1, ((b.r || 3.8) - 3.3) / 1.3)) * 84); return `<div class="spw${gap ? ' gap' : ''}"><button type="button" class="sp v${Math.floor(hash(b.t + b.a) * 4)}" data-b="${i}" tabindex="${tab ? 0 : -1}" aria-label="${esc(b.t)}, ${esc(b.a)}, ${esc(yr(b.y))}" style="--w:${w}px;--h:${h}px;--f:${spineF(b, w, h)}px;--g:${GC[b.g]}"><b>${esc(b.t)}</b><i></i></button>${mark ? `<em>${esc(mark)}</em>` : ''}</div>`; };
const period = y => y < 0 ? 'BC' : y < 1500 ? 'Before 1500' : y < 1800 ? '1500–1799' : y < 1900 ? (y < 1850 ? '1800–1849' : '1850–1899') : Math.floor(y / 10) * 10 + 's';
const SHELVE = {
  y: [(p, q) => B[p].y - B[q].y, b => period(b.y)],
  g: [(p, q) => B[p].g - B[q].g || B[p].y - B[q].y, b => G[b.g]],
  r: [(p, q) => (B[q].r || 0) - (B[p].r || 0), b => b.r ? '★ ' + (Math.floor(b.r * 10 + 1e-6) / 10).toFixed(1) : 'No rating'],
  n: [(p, q) => (B[q].n || 0) - (B[p].n || 0), b => b.n >= 5000 ? '5 million+ ratings' : b.n >= 1000 ? '1 million+' : b.n >= 500 ? '500,000+' : b.n >= 100 ? '100,000+' : 'Under 100,000'],
};
function spinesHTML(list, how) {
  const [cmp, label] = SHELVE[how]; let last = null;
  return list.slice().sort(cmp).map((i, k) => { const l = label(B[i]), m = l !== last; last = l; return spine(i, m ? l : '', m && k > 0, k === 0); }).join('');
}
function renderSpines() {
  const how = $('spSort').value, el = $('spines');
  $('spSub').textContent = `All ${B.length} books here. Thicker spines are more widely read; taller ones are better rated.`;
  el.innerHTML = spinesHTML(B.map((b, i) => i), how);
  el.scrollLeft = 0;
  $('spInfo').textContent = 'Scroll along the shelf and pull out a book.';
  // By year, start at the turn of the 20th century instead of Gilgamesh; the rest is a scroll to the left.
  if (how === 'y') { const at = [...el.querySelectorAll('em')].find(e => e.textContent === '1900s'); if (at) el.scrollLeft = at.parentNode.offsetLeft; }
}
$('spSort').addEventListener('input', renderSpines);
for (const ev of ['pointerover', 'focusin']) $('spines').addEventListener(ev, e => { const s = e.target.closest('.sp'); if (!s) return; const b = B[+s.dataset.b]; $('spInfo').innerHTML = `<b>${esc(b.t)}</b> by ${esc(b.a)}, ${esc(yr(b.y))}${b.r ? ` · ★ ${b.r.toFixed(2)}` : ''}`; });
document.addEventListener('keydown', e => { // one tab stop per shelf, arrows move along it
  const s = e.target.closest && e.target.closest('.sp'); if (!s || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
  const l = [...s.closest('.spines').querySelectorAll('.sp')], k = l.indexOf(s), n = l[e.key === 'Home' ? 0 : e.key === 'End' ? l.length - 1 : k + (e.key === 'ArrowRight' ? 1 : -1)];
  e.preventDefault(); if (!n) return; s.tabIndex = -1; n.tabIndex = 0; n.focus();
});
function renderDaily() {
  const m = mysToday(), n = mysNo();
  $('daily').innerHTML = `<h3>Mystery book #${n}</h3><p>${m.over ? (m.won ? `You got today's in ${m.g.length}. A new one arrives at midnight.` : "Today's got away. A new one arrives at midnight.") : m.g.length ? `${6 - m.g.length} ${m.g.length === 5 ? 'guess' : 'guesses'} left on today's book.` : 'One famous book a day. Six guesses, and every guess tells you how close you are.'}</p><a href="#games" id="dailyGo">${m.over ? 'See the answer' : m.g.length ? 'Keep guessing' : 'Play today'}</a>`;
  $('dailyGo').onclick = () => { GM.mode = 'mys'; MY.free = null; done.delete('games'); };
}

// ---------- browse ----------
function renderHero() {
  const pool = B.map((b, i) => i).filter(i => B[i].r >= 4 && B[i].n >= 400);
  const hi = pool[Math.floor(Math.random() * pool.length)], hb = B[hi];
  $('hero').innerHTML = `<button type="button" class="bk" data-b="${hi}">${cover(hb)}</button><div><span class="chip" style="--g:${GC[hb.g]}">${esc(G[hb.g])}</span><h3>${esc(hb.t)}</h3><p class="by">${esc(hb.a)} · ${esc(yr(hb.y))}</p><p data-sum="${esc(hb.w || '')}"></p><p class="sm">${[hb.r ? `★ ${hb.r.toFixed(2)} on Goodreads` : '', hb.s ? milS(hb.s) + ' copies sold' : '', hb.f ? 'Filmed ' + hb.f[0].y : '', (hb.p || []).some(p => p.n || p.w) ? 'Set in ' + (hb.p[0].n || hb.p[0].w) : ''].filter(Boolean).join(' · ')}</p><div class="gbtns"><button type="button" class="btn pri" data-b="${hi}">Open the book</button><button type="button" class="btn" id="heroNext">Show me another</button></div></div>`;
  $('heroNext').onclick = () => { renderHero(); $('heroNext').focus(); };
  if (hb.w) loadWiki([hb.w]);
  afterRender();
}
function renderBrowse() {
  renderSpines(); renderHero(); renderDaily();
  const all = B.map((b, i) => i), by = f => (p, q) => (f(B[q]) ?? -1e9) - (f(B[p]) ?? -1e9);
  const shelves = [
    ['The biggest sellers of all time', 'copies sold', all.filter(i => B[i].s).sort(by(b => b.s))],
    ["Readers' highest rated", 'Goodreads, 300,000+ ratings', all.filter(i => B[i].n >= 300).sort(by(b => b.r))],
    ["Critics' favorites", 'most lists and prizes', all.filter(i => B[i].c).sort((p, q) => B[q].c - B[p].c || (B[q].n || 0) - (B[p].n || 0))],
    ['Assigned in high school', 'the classroom staples', all.filter(i => B[i].h === 1).sort(by(b => b.n))],
    ['Became great movies', 'best-rated adaptations', all.filter(i => B[i].f).sort(by(b => Math.max(...b.f.map(f => f.r))))],
    ['Published this century', 'most rated', all.filter(i => B[i].y >= 2000).sort(by(b => b.n))],
  ];
  G.forEach((g, k) => shelves.push([g, 'most rated', all.filter(i => B[i].g === k).sort(by(b => b.n))]));
  const auth = A.filter(a => a.s).sort((p, q) => q.s - p.s).slice(0, 24);
  const shelf = (t, s, items, k) => `<div class="shelf"><div class="hd"><div><h3>${esc(t)}</h3><span>${esc(s)}</span></div><div class="arrows"><button type="button" aria-label="Scroll ${esc(t)} back" data-sc="${k}" data-d="-1">‹</button><button type="button" aria-label="Scroll ${esc(t)} on" data-sc="${k}" data-d="1">›</button></div></div><div class="row" id="row${k}">${items}</div></div>`;
  let html = shelves.slice(0, 2).map((s, k) => shelf(s[0], s[1], s[2].slice(0, 24).map(tile).join(''), k)).join('');
  html += shelf('The best-selling authors', 'tap for their books and career', auth.map(a => `<button type="button" class="bk" data-au="${esc(a.n)}">${pic(a)}<div class="t" style="text-align:center">${esc(a.n)}</div><div class="s" style="text-align:center">${milS(a.s)} sold</div></button>`).join(''), 'a');
  html += shelves.slice(2).filter(s => s[2].length >= 4).map((s, k) => shelf(s[0], s[1], s[2].slice(0, 24).map(tile).join(''), k + 2)).join('');
  $('shelves').innerHTML = html;
  afterRender();
}
$('shelves').addEventListener('click', e => { const b = e.target.closest('[data-sc]'); if (!b) return; const r = $('row' + b.dataset.sc); r.scrollBy({left: +b.dataset.d * r.clientWidth * .85, behavior: 'smooth'}); });

// ---------- all books ----------
let bkMore = 60;
const eachBook = f => B.map((b, i) => i).filter(i => f(B[i]));
function bookMeta(b, s) {
  const parts = [yr(b.y)];
  if (s === 'c' && b.c) parts.push('Critics ' + b.c);
  else if (s === 's' && b.s) parts.push(milS(b.s) + ' sold');
  else if (b.r) parts.push('★ ' + b.r.toFixed(2));
  if (s === 'n' && b.n) parts.push(kN(b.n));
  return parts.join(' · ');
}
const markTile = (i, meta) => `<div class="bcard">${tileMeta(i, meta)}<div class="qm">${markBtns(B[i], '')}</div></div>`;
function renderBooks() {
  const t = fold($('bkFind').value.trim()), g = +$('bkGenre').value, era = $('bkEra').value, only = $('bkOnly').value, s = $('bkSort').value;
  const [lo, hi] = era ? era.split(',').map(Number) : [-1e9, 1e9];
  const ok = {'': () => true, new: b => !MINE[b.k], prize: b => b.c, film: b => b.f, school: b => b.h}[only];
  const list = eachBook(b => (g < 0 || b.g === g) && b.y >= lo && b.y <= hi && ok(b) && (!t || b.q.includes(t)));
  const num = f => (p, q) => (f(B[q]) ?? -1e9) - (f(B[p]) ?? -1e9);
  list.sort(s === 't' ? (p, q) => B[p].t.replace(/^(The|A|An) /, '').localeCompare(B[q].t.replace(/^(The|A|An) /, '')) : num({n: b => b.n, r: b => b.r, c: b => b.c, s: b => b.s, new: b => b.y, old: b => -b.y}[s]));
  $('bkCount').textContent = list.length ? `${list.length} book${list.length === 1 ? '' : 's'}` : 'No books match. Try fewer filters.';
  $('bkGrid').innerHTML = list.slice(0, bkMore).map(i => markTile(i, bookMeta(B[i], s))).join('');
  $('bkMoreP').hidden = list.length <= bkMore;
  $('bkMore').textContent = `Show ${Math.min(60, list.length - bkMore)} more of ${list.length - bkMore}`;
  afterRender();
}
['bkFind', 'bkGenre', 'bkEra', 'bkOnly', 'bkSort'].forEach(id => $(id).addEventListener('input', () => { bkMore = 60; renderBooks(); }));
$('bkMore').onclick = () => { const at = bkMore; bkMore += 60; renderBooks(); $('bkGrid').children[at]?.querySelector('button').focus({preventScroll: true}); };

// ---------- my shelf ----------
function setMyMsg(text) { const el = $('myMsg'); if (!text) { el.hidden = true; el.textContent = ''; return; } el.textContent = text; el.hidden = false; }
function parseCSV(text) {
  const rows = []; let row = [], val = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"' && text[i + 1] === '"') { val += '"'; i++; } else if (ch === '"') q = false; else val += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',') { row.push(val); val = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(val); rows.push(row); row = []; val = ''; }
    else val += ch;
  }
  if (val.length || row.length) { row.push(val); rows.push(row); }
  return rows;
}
function normTitle(s) {
  return fold(String(s || '').replace(/\s*\([^)]*#\d+[^)]*\)\s*$/, '').replace(/\s*:\s*a novel\b.*$/i, '')).replace(/^(the|a|an)\s+/, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}
function lastName(s) { const p = fold(s).replace(/[^\p{L}\p{N}\s]+/gu, ' ').trim().split(/\s+/); return p[p.length - 1] || ''; }
function importGoodreadsCSV(text) {
  const rows = parseCSV(text.replace(/^\uFEFF/, '')).filter(r => r.some(c => c.trim()));
  if (rows.length < 2) return setMyMsg('That file did not look like a Goodreads CSV export.');
  const hdr = rows[0].map(c => c.trim().toLowerCase());
  const ti = hdr.indexOf('title'), ai = hdr.indexOf('author'), si = hdr.indexOf('exclusive shelf'), bsi = hdr.indexOf('bookshelves');
  if (ti < 0) return setMyMsg('Could not find a Title column in that CSV. Export from Goodreads → My Books → Import and export.');
  const byTA = new Map(), byT = new Map(), dupT = new Set();
  const addKey = (nt, ln, b) => {
    if (!nt) return;
    byTA.set(nt + '|' + ln, b);
    if (byT.has(nt) && byT.get(nt) !== b) dupT.add(nt); else byT.set(nt, b);
  };
  for (const b of B) {
    const ln = lastName(b.a);
    addKey(normTitle(b.t), ln, b);
    if (ALSO[b.t]) addKey(normTitle(ALSO[b.t]), ln, b);
  }
  let matched = 0, readN = 0, wantN = 0;
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i], rawT = r[ti] || '', rawA = ai >= 0 ? (r[ai] || '') : '';
    const shelf = (si >= 0 ? r[si] : bsi >= 0 ? r[bsi] : '').trim().toLowerCase();
    const mark = shelf === 'read' ? 'r' : (shelf === 'to-read' || shelf === 'currently-reading' || shelf === 'want-to-read') ? 'w' : '';
    if (!mark) continue;
    const nt = normTitle(rawT), nt2 = normTitle(rawT.replace(/\s*\([^)]+\)\s*$/, '')), ln = lastName(rawA);
    const b = byTA.get(nt + '|' + ln) || byTA.get(nt2 + '|' + ln) || (!dupT.has(nt) && byT.get(nt)) || (!dupT.has(nt2) && byT.get(nt2));
    if (!b) continue;
    if (MINE[b.k] !== 'r' || mark === 'r') MINE[b.k] = mark;
    matched++; if (mark === 'r') readN++; else wantN++;
  }
  if (!matched) return setMyMsg('No matching books found in that CSV. Make sure it has Read or To-Read shelves from Goodreads.');
  store.set('mine', MINE); syncAllMarks(); renderMine();
  setMyMsg(`Imported ${matched} matching book${matched === 1 ? '' : 's'} from Goodreads (${readN} read, ${wantN} want to read).`);
}
$('myGrBtn').onclick = () => $('myGrFile').click();
$('myGrFile').addEventListener('change', e => {
  const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
  f.text().then(importGoodreadsCSV).catch(() => setMyMsg('Could not read that CSV file.'));
});
$('myExpBtn').onclick = () => {
  const payload = JSON.stringify({app: 'shelf-life', version: 1, exportedAt: new Date().toISOString(), mine: MINE}, null, 2);
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([payload], {type: 'application/json'}));
  a.download = 'shelf-life-backup.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  setMyMsg(`Exported ${mineCount()} marked book${mineCount() === 1 ? '' : 's'} to shelf-life-backup.json.`);
};
$('myImpBtn').onclick = () => $('myImpFile').click();
$('myImpFile').addEventListener('change', e => {
  const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
  f.text().then(txt => {
    const j = JSON.parse(txt), src = j && typeof j === 'object' && j.mine && typeof j.mine === 'object' ? j.mine : j;
    if (!src || typeof src !== 'object') throw 0;
    const valid = new Set(B.map(b => b.k)); let n = 0;
    for (const [k, v] of Object.entries(src)) if (valid.has(k) && (v === 'r' || v === 'w')) { MINE[k] = v; n++; }
    if (!n) return setMyMsg('No valid Shelf Life marks found in that backup file.');
    store.set('mine', MINE); syncAllMarks(); renderMine();
    setMyMsg(`Restored ${n} book mark${n === 1 ? '' : 's'} from backup.`);
  }).catch(() => setMyMsg('Could not parse that backup JSON file.'));
});
$('myShareBtn').onclick = () => {
  const read = eachBook(b => MINE[b.k] === 'r'), want = eachBook(b => MINE[b.k] === 'w');
  const rated = read.filter(i => B[i].r), avg = rated.length ? (rated.reduce((s, i) => s + B[i].r, 0) / rated.length).toFixed(2) : null;
  const old = read.length ? read.reduce((p, q) => B[q].y < B[p].y ? q : p) : null;
  const hs = eachBook(b => b.h === 1), hsR = hs.filter(i => MINE[B[i].k] === 'r').length;
  const lines = [`My Shelf Life: ${read.length}/${B.length} famous books read${want.length ? `, ${want.length} want to read` : ''}`];
  if (avg) lines.push(`Average Goodreads rating: ★ ${avg}`);
  if (old != null) lines.push(`Oldest read: ${B[old].t} (${yr(B[old].y)})`);
  if (read.length) lines.push(`High school staples: ${hsR}/${hs.length}`);
  shareText(lines.join('\n'));
};
function renderMine() {
  const read = eachBook(b => MINE[b.k] === 'r'), want = eachBook(b => MINE[b.k] === 'w');
  $('myShareBtn').hidden = !read.length && !want.length;
  const pop = l => l.slice().sort((p, q) => (B[q].n || 0) - (B[p].n || 0));
  const card = i => markTile(i, bookMeta(B[i], 'r'));
  if (!read.length && !want.length) {
    $('myBody').innerHTML = `<p style="max-width:60ch">Nothing here yet. Mark the ones you've read below (or import your Goodreads CSV above) to see how far you are through the school shelf and the critics' lists, and what to read next.</p><h3 style="margin-top:22px">Start with the ones most people have read</h3><div class="bgrid">${pop(eachBook(() => true)).slice(0, 18).map(card).join('')}</div><p style="margin-top:22px"><a href="#books">See all ${B.length} books</a></p>`;
    return afterRender();
  }
  let html = `<div class="facts"><div class="fact"><b>${read.length}</b><span>read, of ${B.length} here</span></div><div class="fact"><b>${want.length}</b><span>want to read</span></div>`;
  if (read.length) {
    const old = read.reduce((p, q) => B[q].y < B[p].y ? q : p), rated = read.filter(i => B[i].r);
    if (rated.length) html += `<div class="fact"><b>${(rated.reduce((s, i) => s + B[i].r, 0) / rated.length).toFixed(2)}</b><span>average Goodreads rating of what you've read</span></div>`;
    html += `<div class="fact"><b>${esc(B[old].t)}</b><span>the oldest you've read (${esc(yr(B[old].y))})</span></div>`;
  }
  html += '</div>';
  const grid = (t, l) => l.length ? `<h3 style="margin-top:26px">${t}</h3><div class="bgrid">${l.map(card).join('')}</div>` : '';
  html += grid('Want to read', pop(want));
  if (read.length) {
    // Suggestions: score every unmarked book by its closest matches among those read.
    const sc = eachBook(b => !MINE[b.k]).map(i => [i, read.map(j => likeness(B[j], B[i])).sort((p, q) => q - p).slice(0, 3).reduce((s, v) => s + v, 0)]).sort((p, q) => q[1] - p[1]);
    const per = new Map(), next = [];
    for (const [i] of sc) { if (per.has(B[i].a)) continue; per.set(B[i].a, 1); next.push(i); if (next.length === 6) break; }
    html += grid("Because of what you've read", next);
    const sets = [['High school staples', b => b.h === 1], ['Every school book', b => b.h], ['Sold 20 million or more', b => b.s >= 20], ...Object.entries(LISTS).map(([c, n]) => [n, b => (b.l || '').includes(c)])];
    const prog = sets.map(([n, f]) => { const l = eachBook(f); return [n, l.filter(i => MINE[B[i].k] === 'r').length, l.length]; }).filter(x => x[2]);
    const gen = G.map((g, k) => [g, read.filter(i => B[i].g === k).length, '']).filter(x => x[1]).sort((p, q) => q[1] - p[1]);
    html += `<div class="split" style="margin-top:30px"><div class="card"><h3>How far through each list you are</h3><p class="note" style="margin-bottom:10px">Counts only the books on this site.</p><div class="bars">${prog.map(([n, a, b]) => `<div class="bar" style="cursor:default"><span>${esc(n)}</span><div class="tr"><i style="width:${a / b * 100}%"></i></div><b>${a} of ${b}</b></div>`).join('')}</div></div><div class="card"><h3>What you read</h3><div class="bars">${barsHTML(gen, gen[0][1], v => v)}</div></div></div>`;
  }
  html += read.length ? `<h3 style="margin-top:26px">Read</h3><div class="spines">${spinesHTML(read, 'y')}</div><div class="bgrid" style="margin-top:16px">${pop(read).map(card).join('')}</div>` : '';
  // A click on a mark redraws this page, so put the focus back on the same button.
  const f = document.activeElement, key = f && f.closest('#myBody') && f.dataset.mk ? [f.dataset.mk, f.dataset.mark] : null;
  $('myBody').innerHTML = html;
  if (key) [...$('myBody').querySelectorAll('[data-mk]')].find(b => b.dataset.mk === key[0] && b.dataset.mark === key[1])?.focus({preventScroll: true});
  afterRender();
}

// ---------- search ----------
const sDlg = $('sDlg');
function openSearch() { if (sDlg.open || dlg.open || !B.length) return; $('sIn').value = ''; drawSearch(); sDlg.showModal(); $('sIn').focus(); }
function drawSearch() {
  const t = fold($('sIn').value.trim());
  if (!t) { $('sOut').innerHTML = `<p class="sm" style="padding:8px">Try "Dickens", "Blade Runner", "Paris" or a best-seller from 1955.</p>`; return; }
  const rank = s => { const k = fold(s); return k === t || k.replace(/^(the|a|an) /, '') === t ? 0 : k.replace(/^(the|a|an) /, '').startsWith(t) || k.startsWith(t) ? 1 : k.includes(' ' + t) ? 2 : k.includes(t) ? 3 : 9; };
  const au = A.map(a => [a, rank(a.n)]).filter(x => x[1] < 9).sort((p, q) => p[1] - q[1] || (AU.get(q[0].n).books.length + AU.get(q[0].n).best.length) - (AU.get(p[0].n).books.length + AU.get(p[0].n).best.length)).slice(0, 5);
  const bk = eachBook(b => b.q.includes(t)).map(i => { const b = B[i], film = (b.f || []).find(f => fold(f.t).includes(t)), pl = (b.p || []).find(p => fold(p.n || p.w).includes(t)); const r = Math.min(rank(b.t), fold(b.a).includes(t) ? 4 : 9, film ? 5 : 9, pl ? 6 : 9); return [i, r, r === 5 ? `filmed as ${film.t} (${film.y})` : r === 6 ? `set in ${pl.n || pl.w}` : '']; }).sort((p, q) => p[1] - q[1] || (B[q[0]].n || 0) - (B[p[0]].n || 0)).slice(0, 20);
  const seen = new Set(), old = BEST.filter(r => r[4] < 0 && (fold(r[2]).includes(t) || String(r[0]) === t) && !seen.has(r[2] + r[3]) && seen.add(r[2] + r[3])).slice(0, 10);
  let html = '';
  if (au.length) html += '<h3>Authors</h3>' + au.map(([a]) => `<button type="button" class="sr" data-au="${esc(a.n)}">${pic(a)}<div><b>${esc(a.n)}</b><span>${AU.get(a.n).books.map(i => B[i].t).slice(0, 3).map(esc).join(', ')}</span></div></button>`).join('');
  if (bk.length) html += '<h3>Books</h3>' + bk.map(([i, , why]) => `<button type="button" class="sr" data-b="${i}">${cover(B[i])}<div><b>${esc(B[i].t)}</b><span>${esc(B[i].a)}, ${esc(yr(B[i].y))}${why ? ' · ' + esc(why) : ''}</span></div></button>`).join('');
  if (old.length) html += '<h3>On the yearly best-seller lists</h3>' + old.map(r => `<button type="button" class="sr" data-yr="${r[0]}">${cover({t: r[2], a: r[3]})}<div><b>${esc(r[2])}</b><span>${esc(r[3])} · #${r[1]} in ${r[0]}</span></div></button>`).join('');
  $('sOut').innerHTML = html || '<p class="sm" style="padding:8px">Nothing here by that name.</p>';
  $('sOut').scrollTop = 0; clearTimeout(sWait); sWait = setTimeout(afterRender, 300);
}
let sWait = null;
$('sIn').addEventListener('input', drawSearch);
$('sOpen').onclick = openSearch; $('sClose').onclick = () => sDlg.close();
sDlg.addEventListener('click', e => {
  if (e.target === sDlg) return sDlg.close();
  const r = e.target.closest('.sr'); if (!r) return;
  sDlg.close();
  if (r.dataset.yr) { bsY = +r.dataset.yr; stopBest(); renderBest(); done.add('best-sellers'); location.hash = '#best-sellers'; }
});
sDlg.addEventListener('keydown', e => {
  if (e.key === 'Escape') { e.preventDefault(); sDlg.close(); return; }
  const l = [...$('sOut').querySelectorAll('.sr')], k = l.indexOf(document.activeElement);
  if (e.key === 'ArrowDown') (l[k + 1] || l[k])?.focus(); else if (e.key === 'ArrowUp' && k >= 0) (l[k - 1] || $('sIn')).focus(); else if (e.key === 'Enter' && e.target === $('sIn') && l[0]) l[0].click(); else return;
  e.preventDefault();
});
document.addEventListener('keydown', e => { if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) && !dlg.open) { e.preventDefault(); openSearch(); } });

// ---------- authors ----------
function barsHTML(items, max, fmt) { return items.map(([label, v, attr]) => `<div class="bar" ${attr || 'style="cursor:default"'}>${attr ? `<button type="button" class="lk">${esc(label)}</button>` : `<span>${esc(label)}</span>`}<div class="tr"><i style="width:${Math.max(2, v / max * 100)}%"></i></div><b>${esc(fmt(v))}</b></div>`).join(''); }
function renderAuthors() {
  const top = A.filter(a => a.s).sort((p, q) => q.s - p.s).slice(0, 15);
  $('auTop').innerHTML = barsHTML(top.map(a => [a.n, a.s, `data-au="${esc(a.n)}"`]), top[0].s, v => (v >= 1000 ? (v / 1000).toFixed(1).replace(/\.0$/, '') + ' billion' : Math.round(v) + 'M'));
  const bt = A.filter(a => AU.get(a.n)?.best.length).sort((p, q) => AU.get(q.n).best.length - AU.get(p.n).best.length).slice(0, 15);
  $('auBest').innerHTML = barsHTML(bt.map(a => [a.n, AU.get(a.n).best.length, `data-au="${esc(a.n)}"`]), AU.get(bt[0].n).best.length, v => v);
  drawAuthorGrid();
}
function drawAuthorGrid() {
  const t = $('auFind').value.trim().toLowerCase(), s = $('auSort').value, g = +$('auGenre').value;
  let list = A.filter(a => (AU.get(a.n)?.books.length || AU.get(a.n)?.best.length) && (!t || a.n.toLowerCase().includes(t) || AU.get(a.n).books.some(i => B[i].t.toLowerCase().includes(t))) && (g < 0 || AU.get(a.n).books.some(i => B[i].g === g)));
  const st = a => AU.get(a.n);
  const key = {s: a => a.s ?? -1, b: a => st(a).best.length, n: a => st(a).books.length, r: a => st(a).avg ?? 0, y: a => -(a.b ?? 9999)}[s];
  list = s === 'a' ? list.sort((p, q) => p.n.localeCompare(q.n)) : list.sort((p, q) => key(q) - key(p) || st(q).books.length - st(p).books.length);
  $('auNone').hidden = !!list.length;
  $('auGrid').innerHTML = list.map(a => { const x = st(a); return `<button type="button" class="ac" data-au="${esc(a.n)}">${pic(a)}<div><h3>${esc(a.n)}</h3><p>${a.b != null ? esc(yr(a.b)) + '–' + (a.d != null ? esc(yr(a.d)) : '') : ''}${a.co ? ' · ' + esc(a.co) : ''}</p><p>${[a.s ? milS(a.s) + ' sold' : '', x.books.length ? x.books.length + ' book' + (x.books.length > 1 ? 's' : '') + ' here' : '', x.best.length ? x.best.length + ' top-10' : ''].filter(Boolean).join(' · ')}</p><div class="chips">${x.gc.slice(0, 3).map(([g]) => `<span class="chip" style="--g:${GC[g]}">${esc(GS[g])}</span>`).join('')}</div></div></button>`; }).join('');
  afterRender();
}
['auFind', 'auSort', 'auGenre'].forEach(id => $(id).addEventListener('input', drawAuthorGrid));

// ---------- best-sellers ----------
let bsY = store.get('bsY', 1936), bsTimer = null, bsTop = [];
function renderBest() {
  const cnt = new Map(); for (const r of BEST) cnt.set(r[3], (cnt.get(r[3]) || 0) + 1);
  bsTop = [...cnt].sort((p, q) => q[1] - p[1]).slice(0, 20).map(p => p[0]);
  setBestYear(bsY);
}
function setBestYear(y) {
  bsY = Math.max(1900, Math.min(2024, y)); store.set('bsY', bsY);
  $('bsRange').value = bsY; $('bsYear').textContent = bsY;
  const rows = BY.get(bsY) || [], hi = hiMine && mineCount() > 0;
  $('bsListTitle').textContent = `The best-selling novels of ${bsY}`;
  $('bsBoard').parentElement.classList.toggle('dim', hi && rows.some(r => r[4] >= 0 && MINE[B[r[4]].k]));
  $('bsBoard').innerHTML = rows.map(r => r[4] >= 0 ? row(r[4], yr(B[r[4]].y) !== String(bsY) ? 'published ' + yr(B[r[4]].y) : '', '', r[1], hi) : `<li ${AM.has(r[3]) ? `data-au="${esc(r[3])}"` : ''}><span class="n">${r[1]}</span><div>${cover({t: r[2], a: r[3]})}</div><div>${AM.has(r[3]) ? `<button type="button" class="tt lk">${esc(r[2])}</button>` : `<div class="tt">${esc(r[2])}</div>`}<div class="sub">${esc(r[3])}</div></div><span></span></li>`).join('');
  const d = Math.floor(bsY / 10) * 10, c = new Map();
  for (const r of BEST) if (r[0] >= d && r[0] <= d + 9) c.set(r[3], (c.get(r[3]) || 0) + 1);
  const top = [...c].sort((p, q) => q[1] - p[1]).slice(0, 10);
  $('bsDecTitle').textContent = `Who ruled the ${d}s`;
  $('bsDecNote').textContent = `Books each author put in the yearly top 10 from ${d} to ${Math.min(d + 9, 2024)}.`;
  $('bsDec').innerHTML = barsHTML(top.map(([n, v]) => [n, v, AM.has(n) ? `data-au="${esc(n)}"` : '']), top[0] ? top[0][1] : 1, v => v);
  $('bsStrip').innerHTML = bsTop.map(n => { const per = new Array(125).fill(0); let tot = 0; for (const r of BEST) if (r[3] === n) { per[r[0] - 1900]++; tot++; } return `<div class="srow" ${AM.has(n) ? `data-au="${esc(n)}"` : ''}>${AM.has(n) ? `<button type="button" class="lk">${esc(n)}</button>` : `<span>${esc(n)}</span>`}<div class="cells">${per.map((v, k) => `<i class="${v ? 'on' + Math.min(3, v) : ''}${k === bsY - 1900 ? ' now' : ''}"></i>`).join('')}</div><b style="text-align:right">${tot}</b></div>`; }).join('');
  afterRender();
}
$('bsRange').addEventListener('input', e => setBestYear(+e.target.value));
$('bsPrev').onclick = () => setBestYear(bsY - 1); $('bsNext').onclick = () => setBestYear(bsY + 1);
function stopBest() { clearInterval(bsTimer); bsTimer = null; $('bsPlay').textContent = 'Play'; }
$('bsPlay').onclick = () => {
  if (bsTimer) return stopBest();
  if (bsY >= 2024) setBestYear(1900);
  $('bsPlay').textContent = 'Pause';
  bsTimer = setInterval(() => { if (bsY >= 2024) return stopBest(); setBestYear(bsY + 1); }, 650);
};

// ---------- critics vs readers ----------
const crOff = new Set();
function renderCritics() {
  const pts = B.map((b, i) => i).filter(i => B[i].c && B[i].r);
  $('crLegend').innerHTML = G.map((g, k) => pts.some(i => B[i].g === k) ? `<button type="button" aria-pressed="${!crOff.has(k)}" data-g="${k}"><i style="--g:${GC[k]};width:12px;height:12px;border-radius:3px;background:var(--g);display:inline-block"></i>${esc(g)}</button>` : '').join('');
  drawCritics();
  const low = pts.filter(i => B[i].c >= 45).sort((p, q) => B[p].r - B[q].r).slice(0, 10);
  $('crLow').innerHTML = low.map((i, k) => row(i, 'critics ' + B[i].c, '★ ' + B[i].r.toFixed(2), k + 1)).join('');
  const high = B.map((b, i) => i).filter(i => !B[i].c && B[i].n >= 100 && B[i].r).sort((p, q) => B[q].r - B[p].r).slice(0, 10);
  $('crHigh').innerHTML = high.map((i, k) => row(i, yr(B[i].y), '★ ' + B[i].r.toFixed(2), k + 1)).join('');
  afterRender();
}
$('crLegend').addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (!b) return; const g = +b.dataset.g; crOff.has(g) ? crOff.delete(g) : crOff.add(g); b.setAttribute('aria-pressed', !crOff.has(g)); drawCritics(); });
function drawCritics() {
  const svg = $('crSvg'), W = svg.clientWidth || 800, H = Math.max(360, Math.min(560, W * .62));
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px';
  const m = {l: 58, r: 16, t: 18, b: 44}, y0 = 3.0, y1 = 4.7;
  const X = v => m.l + v / 100 * (W - m.l - m.r), Y = v => m.t + (1 - (Math.max(y0, Math.min(y1, v)) - y0) / (y1 - y0)) * (H - m.t - m.b);
  let s = '';
  for (let v = 3; v <= 4.71; v += .25) s += `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="currentColor" stroke-opacity=".12"/><text x="${m.l - 10}" y="${Y(v) + 4}" text-anchor="end" font-size="12" fill="currentColor" fill-opacity=".6">${v.toFixed(2)}</text>`;
  for (let v = 0; v <= 100; v += 20) s += `<line y1="${m.t}" y2="${H - m.b}" x1="${X(v)}" x2="${X(v)}" stroke="currentColor" stroke-opacity=".12"/><text x="${X(v)}" y="${H - m.b + 18}" text-anchor="middle" font-size="12" fill="currentColor" fill-opacity=".6">${v}</text>`;
  s += `<text x="${(W + m.l) / 2}" y="${H - 6}" text-anchor="middle" font-size="13" fill="currentColor" fill-opacity=".75">Critics' score →</text><text transform="translate(14 ${(H - m.b + m.t) / 2}) rotate(-90)" text-anchor="middle" font-size="13" fill="currentColor" fill-opacity=".75">Goodreads rating →</text>`;
  s += `<text x="${m.l + 10}" y="${m.t + 16}" font-size="13" font-weight="700" fill="currentColor" fill-opacity=".55">Readers love it, few lists</text><text x="${W - m.r - 10}" y="${H - m.b - 10}" text-anchor="end" font-size="13" font-weight="700" fill="currentColor" fill-opacity=".55">Critics love it, readers less so</text>`;
  const pts = B.map((b, i) => i).filter(i => B[i].c && B[i].r && !crOff.has(B[i].g)).sort((p, q) => (B[q].n || 0) - (B[p].n || 0));
  const hi = hiMine && mineCount() > 0;
  const drawPt = (i, marked) => {
    const b = B[i], jx = (hash(b.t) - .5) * 3.6, mk = MINE[b.k];
    const op = hi ? (marked ? '1' : '.18') : '.78';
    const st = hi && marked ? 'var(--ink)' : 'var(--bg)';
    const sw = hi && marked ? '2.5' : '1.2';
    const da = hi && mk === 'w' ? ' stroke-dasharray="3 2"' : '';
    return `<circle data-b="${i}" cx="${X(Math.max(0, Math.min(100, b.c + jx)))}" cy="${Y(b.r)}" r="${(3.5 + Math.sqrt(b.n || 1) / 9).toFixed(1)}" fill="${GC[b.g]}" fill-opacity="${op}" stroke="${st}" stroke-width="${sw}"${da} style="cursor:pointer"/>`;
  };
  if (hi) {
    for (const i of pts) if (!MINE[B[i].k]) s += drawPt(i, false);
    for (const i of pts) if (MINE[B[i].k]) s += drawPt(i, true);
    const myR = pts.filter(i => MINE[B[i].k] === 'r'), myW = pts.filter(i => MINE[B[i].k] === 'w');
    if (myR.length) {
      const ar = (myR.reduce((a, i) => a + B[i].r, 0) / myR.length).toFixed(2);
      const ac = Math.round(myR.reduce((a, i) => a + B[i].c, 0) / myR.length);
      $('crMineNote').textContent = `Solid ring: read (${myR.length}, avg ★ ${ar} · critics ${ac})${myW.length ? ` · Dashed ring: want (${myW.length})` : ''}`;
    } else if (myW.length) $('crMineNote').textContent = `Dashed ring: ${myW.length} want-to-read book${myW.length === 1 ? '' : 's'} on this chart`;
    else $('crMineNote').textContent = 'None of your marked books appear in the current genre filter.';
  } else {
    for (const i of pts) s += drawPt(i, false);
    $('crMineNote').textContent = '';
  }
  svg.innerHTML = s;
}
{
  const st = $('crStage'), tip = $('crTip');
  st.addEventListener('pointermove', e => { const c = e.target.closest('circle[data-b]'); if (!c) { tip.style.opacity = 0; return; } const b = B[+c.dataset.b], r = st.getBoundingClientRect(); tip.innerHTML = `<b>${esc(b.t)}</b><br>${esc(b.a)}, ${esc(yr(b.y))}<br>Critics ${b.c} · Goodreads ${b.r.toFixed(2)}`; tip.style.opacity = 1; tip.style.left = Math.min(r.width - 240, e.clientX - r.left + 12) + 'px'; tip.style.top = (e.clientY - r.top + 12) + 'px'; });
  st.addEventListener('pointerleave', () => tip.style.opacity = 0);
}

// ---------- high school shelf ----------
let scW = 0;
function renderSchool() {
  const sb = B.filter(b => b.h && b.r), all = B.filter(b => b.r);
  const avg = l => l.reduce((s, b) => s + b.r, 0) / l.length;
  const siteAvg = avg(all), avgPos = ((siteAvg - 3) / 1.65 * 100).toFixed(1);
  const best = sb.slice().sort((p, q) => q.r - p.r)[0], worst = sb.slice().sort((p, q) => p.r - q.r)[0];
  $('scFacts').innerHTML = `<div class="fact"><b>${sb.length}</b><span>books on school reading lists</span></div><div class="fact"><b>${avg(sb).toFixed(2)}</b><span>their average Goodreads rating, against ${siteAvg.toFixed(2)} for every book here</span></div><div class="fact"><b>${esc(best.t)}</b><span>the best-loved assignment (${best.r.toFixed(2)})</span></div><div class="fact"><b>${esc(worst.t)}</b><span>the least-loved assignment (${worst.r.toFixed(2)})</span></div>`;
  for (const b of $('scWhich').children) b.setAttribute('aria-pressed', +b.dataset.k === scW);
  const s = $('scSort').value;
  const list = B.map((b, i) => i).filter(i => B[i].h && B[i].r && (!scW || B[i].h === scW)).sort((p, q) => s === 'y' ? B[p].y - B[q].y : s === 'n' ? (B[q].n || 0) - (B[p].n || 0) : B[q].r - B[p].r);
  const rs = list.map(i => B[i].r).sort((p, q) => p - q), q1 = rs[Math.floor(rs.length * .2)], q3 = rs[Math.floor(rs.length * .8)];
  const hi = hiMine && mineCount() > 0;
  const ticks = [3.0, 3.5, 4.0, 4.5].map(v => `<span style="left:${((v - 3) / 1.65 * 100).toFixed(1)}%">${v.toFixed(1)}</span>`).join('');
  $('scScale').innerHTML = `<span>Goodreads scale (3.0–4.65)</span><div class="axis">${ticks}<span class="avg" style="left:${avgPos}%;bottom:13px">Avg ${siteAvg.toFixed(2)}</span></div><span></span>`;
  $('scBars').classList.toggle('dim', hi && list.some(i => MINE[B[i].k]));
  $('scBars').innerHTML = list.map(i => { const b = B[i], m = hi ? MINE[b.k] : ''; const col = b.r <= q1 ? 'var(--bad)' : b.r >= q3 ? 'var(--good)' : 'var(--or)'; return `<div class="bar${m ? ' hi-' + m : ''}" data-b="${i}"><span><button type="button" class="lk sm-t">${esc(b.t)}</button>${hi ? markPill(b.k) : ''} <span class="sm">${esc(b.a)}, ${esc(yr(b.y))}${b.f ? ' · filmed' : ''}</span></span><div class="tr"><i style="width:${Math.max(3, (b.r - 3) / 1.65 * 100)}%;background:${col}"></i><span class="ref" style="left:${avgPos}%" title="Site average ${siteAvg.toFixed(2)}"></span></div><b>${b.r.toFixed(2)}</b></div>`; }).join('');
}
$('scWhich').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; scW = +b.dataset.k; renderSchool(); });
$('scSort').addEventListener('input', renderSchool);

// ---------- book vs movie ----------
let adMore = 60;
function renderAdapt() {
  setPCT();
  for (const b of $('adSrc').children) b.setAttribute('aria-pressed', b.dataset.k === adSrc);
  const all = B.map((b, i) => i).filter(i => hasAd(B[i]));
  const miss = B.filter(b => b.f && b.r && !hasAd(b)).length;
  $('adSrcNote').textContent = adSrc === 'lb' ? `Letterboxd averages are out of 5, read from each film's Letterboxd page in December 2026. ${miss} adaptations, mostly TV series, have no Letterboxd average and are left out here.` : 'IMDb ratings are out of 10 and approximate, as of late 2025.';
  const v = all.map(i => verdict(B[i], B[i].f[0]));
  const nb = v.filter(x => x === 'b').length, nm = v.filter(x => x === 'm').length, nt = v.length - nb - nm;
  const mw = all.slice().sort((p, q) => (fp(B[q].f[0]) - bp(B[q])) - (fp(B[p].f[0]) - bp(B[p])))[0];
  $('adFacts').innerHTML = `<div class="fact"><b>${nb}</b><span>times the book won</span></div><div class="fact"><b>${nm}</b><span>times the movie won</span></div><div class="fact"><b>${nt}</b><span>near ties</span></div><div class="fact"><b>${esc(B[mw].f[0].t)}</b><span>the movie that beat its book by the most (${SRC[adSrc][0]} ${mr(B[mw].f[0]).toFixed(SRC[adSrc][2])}, book ${B[mw].r.toFixed(2)} on Goodreads)</span></div>`;
  drawAdapt();
}
function drawAdapt() {
  const s = $('adSort').value, g = +$('adGenre').value, t = $('adFind').value.trim().toLowerCase();
  const d = i => bp(B[i]) - fp(B[i].f[0]);
  const list = B.map((b, i) => i).filter(i => hasAd(B[i]) && (g < 0 || B[i].g === g) && (!t || B[i].t.toLowerCase().includes(t) || B[i].f.some(f => f.t.toLowerCase().includes(t)) || B[i].a.toLowerCase().includes(t)))
    .sort((p, q) => s === 'b' ? d(q) - d(p) : s === 'm' ? d(p) - d(q) : s === 'f' ? mr(B[q].f[0]) - mr(B[p].f[0]) : B[q].f[0].y - B[p].f[0].y);
  $('adList').innerHTML = (list.length ? '' : '<p class="empty">No books match.</p>') + list.slice(0, adMore).map(i => { const b = B[i], f = b.f[0], w = verdict(b, f); return `<div class="vs" data-b="${i}"><div>${cover(b)}</div><div><button type="button" class="lk sm-t">${esc(b.t)}</button><span class="win ${w}">${WIN[w]}</span><div class="sm">${esc(b.a)}, ${esc(yr(b.y))} · ${esc(f.t)} (${f.y})${b.f.length > 1 ? ` and ${esc(b.f[1].t)} (${b.f[1].y})` : ''}</div></div><div class="two"><div><span>Book</span><div class="tr"><i style="width:${b.r / 5 * 100}%;background:var(--or)"></i></div><b>${b.r.toFixed(2)}</b></div><div><span>Movie</span><div class="tr"><i style="width:${mr(f) / SRC[adSrc][1] * 100}%;background:var(--ink)"></i></div><b>${mr(f).toFixed(SRC[adSrc][2])}</b></div></div></div>`; }).join('') + (list.length > adMore ? `<p><button type="button" class="btn" id="adMoreBtn">Show ${Math.min(60, list.length - adMore)} more of ${list.length - adMore}</button></p>` : '');
  if ($('adMoreBtn')) $('adMoreBtn').onclick = () => { adMore += 60; drawAdapt(); };
  afterRender();
}
['adSort', 'adGenre', 'adFind'].forEach(id => $(id).addEventListener('input', () => { adMore = 60; drawAdapt(); }));
$('adSrc').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; adSrc = b.dataset.k; store.set('adSrc', adSrc); adMore = 60; renderAdapt(); });

// ---------- map ----------
const ERAS = [['all', 'All time', -1300, 2030], ['anc', 'Ancient', -1300, 499], ['mid', 'Middle Ages', 500, 1499], ['early', '1500–1799', 1500, 1799], ['c19', '1800s', 1800, 1899], ['war', '1900–1945', 1900, 1945], ['late', '1946–1999', 1946, 1999], ['now', '2000 on', 2000, 2030]];
const MP = {era: 'c19', year: 1850, whole: true, k: 0, k0: 0, ox: 0, oy: 0, fit: true, pts: [], geo: null, loading: null, timer: null, shown: []};
// Outlines that cross the date line (Russia, Fiji) jump from 180 to -180; unwrap them so they stay one shape,
// then draw a copy shifted by 360 degrees wherever a shape runs past the edge of the map.
function unwrap(r) {
  const o = [r[0], r[1]]; let lo = r[0], hi = r[0];
  for (let j = 2; j < r.length; j += 2) { let x = r[j]; const px = o[o.length - 2]; while (x - px > 180) x -= 360; while (x - px < -180) x += 360; o.push(x, r[j + 1]); lo = Math.min(lo, x); hi = Math.max(hi, x); }
  return {p: o, offs: [0].concat(hi > 180 ? [-360] : [], lo < -180 ? [360] : [])};
}
const SEA = /\b(Ocean|Sea)\b/;
function mapPoints() { MP.pts = []; B.forEach((b, i) => (b.p || []).forEach(p => { if (p.la == null) return; const y0 = p.y0 ?? b.y, y1 = p.y1 ?? p.y0 ?? b.y; MP.pts.push({i, n: p.n, la: p.la, lo: p.lo, y0: Math.min(y0, y1), y1: Math.max(y0, y1), est: p.y0 == null}); })); }
function renderMap() {
  $('mpEra').innerHTML = ERAS.map(e => `<button type="button" data-e="${e[0]}" aria-pressed="${e[0] === MP.era}">${esc(e[1])}</button>`).join('');
  const e = ERAS.find(x => x[0] === MP.era);
  const r = $('mpYear'); r.min = e[2]; r.max = Math.min(e[3], 2025); if (MP.year < e[2] || MP.year > e[3]) MP.year = e[2]; r.value = MP.year;
  $('mpWhole').setAttribute('aria-pressed', MP.whole);
  const worlds = new Map(); B.forEach((b, i) => (b.p || []).forEach(p => { if (p.w) { if (!worlds.has(p.w)) worlds.set(p.w, []); worlds.get(p.w).push(i); } }));
  $('mpWorlds').innerHTML = [...worlds].sort((p, q) => q[1].length - p[1].length || p[0].localeCompare(q[0])).map(([w, l]) => `<p style="margin:0 0 8px"><b>${esc(w)}</b><br>${l.map(i => `<button type="button" class="alink" data-b="${i}">${esc(B[i].t)}</button>`).join(', ')}</p>`).join('');
  if (!MP.geo && !MP.loading) MP.loading = fetch('geo.json?v=2').then(r => r.json()).then(d => { MP.geo = {land: d.land.map(unwrap), states: d.states.map(unwrap)}; paintMap(); }).catch(() => { $('mpCount').textContent = 'The map outline could not load.'; });
  updateMap();
}
function updateMap() {
  const e = ERAS.find(x => x[0] === MP.era);
  const a = MP.whole ? e[2] : MP.year, b = MP.whole ? e[3] : MP.year;
  MP.shown = MP.pts.filter(p => p.y0 <= b && p.y1 >= a);
  $('mpYearOut').textContent = MP.whole ? yrs(e[2], Math.min(e[3], 2025)) : yr(MP.year);
  const books = [...new Set(MP.shown.map(p => p.i))].sort((p, q) => (B[q].n || 0) - (B[p].n || 0));
  const hi = hiMine && mineCount() > 0, myBooks = hi ? books.filter(i => MINE[B[i].k]) : [];
  $('mpCount').textContent = `${books.length} book${books.length === 1 ? '' : 's'}, ${MP.shown.length} place${MP.shown.length === 1 ? '' : 's'}${hi ? ` · ${myBooks.length} on your shelf` : ''}`;
  $('mpTitle').textContent = MP.whole ? `Where stories happen: ${e[1].toLowerCase() === 'all time' ? 'all time' : e[1]}` : `Where stories happen in ${yr(MP.year)}`;
  $('mpListTitle').textContent = `Set in this window (${books.length})`;
  $('mpBoard').parentElement.classList.toggle('dim', hi && myBooks.length > 0);
  $('mpBoard').innerHTML = books.slice(0, 60).map(i => { const ps = MP.shown.filter(p => p.i === i); return row(i, ps.map(p => p.n).join(', '), yrs(ps[0].y0, ps[0].y1), null, hi); }).join('') + (books.length > 60 ? `<li style="cursor:default"><span></span><span></span><span class="sub">and ${books.length - 60} more on the map</span></li>` : '');
  paintMap(); afterRender();
}
function sizeMap() { const cv = $('mpCv'), w = cv.clientWidth || 800, h = Math.max(320, Math.min(560, w * .58)), dpr = devicePixelRatio || 1; if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.height = h + 'px'; } return [w, h, dpr]; }
function paintMap() {
  if (current !== 'map') return;
  const cv = $('mpCv'), [w, h, dpr] = sizeMap(), c = cv.getContext('2d');
  if (MP.fit || !MP.k0) { MP.k0 = Math.min(w / 360, h / 142); MP.k = MP.k0; MP.ox = w / 2; MP.oy = h / 2 + 12 * MP.k; MP.fit = false; }
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
  const P = (lo, la) => [MP.ox + lo * MP.k, MP.oy - la * MP.k];
  c.fillStyle = cssColor('--sea', '#eaf1f6'); c.fillRect(0, 0, w, h);
  if (MP.geo) {
    c.fillStyle = cssColor('--land', '#d8d4cc'); c.strokeStyle = cssColor('--coast', '#ffffff'); c.lineWidth = .7;
    const ring = (r, off) => { c.beginPath(); for (let j = 0; j < r.p.length; j += 2) { const [x, y] = P(r.p[j] + off, r.p[j + 1]); j ? c.lineTo(x, y) : c.moveTo(x, y); } c.closePath(); };
    for (const r of MP.geo.land) for (const off of r.offs) { ring(r, off); c.fill(); c.stroke(); }
    if (MP.k / MP.k0 > 2.2) { c.lineWidth = .5; for (const r of MP.geo.states) for (const off of r.offs) { ring(r, off); c.stroke(); } }
  }
  const rad = Math.min(9, 4 + Math.log2(MP.k / MP.k0 + 1) * 1.6);
  const hi = hiMine && mineCount() > 0, ink = cssColor('--ink'), bg = cssColor('--bg');
  const drawDot = (p, marked) => {
    const [x, y] = P(p.lo, p.la); if (x < -12 || y < -12 || x > w + 12 || y > h + 12) return;
    const r = hi && marked ? rad + 1.5 : rad;
    c.save();
    c.globalAlpha = hi ? (marked ? 1 : .18) : 1;
    c.beginPath(); c.arc(x, y, r, 0, 7);
    if (SEA.test(p.n)) { c.lineWidth = hi && marked ? 3 : 2.5; c.strokeStyle = GC[B[p.i].g]; c.stroke(); }
    else { c.fillStyle = GC[B[p.i].g]; c.strokeStyle = hi && marked ? ink : bg; c.lineWidth = hi && marked ? 2.4 : 1.2; c.fill(); c.stroke(); }
    c.restore();
  };
  if (hi) {
    for (const p of MP.shown) if (!MINE[B[p.i].k]) drawDot(p, false);
    for (const p of MP.shown) if (MINE[B[p.i].k]) drawDot(p, true);
  } else {
    for (const p of MP.shown) drawDot(p, false);
  }
}
function mapHit(e) {
  const cv = $('mpCv'), r = cv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
  let best = null, bd = 144;
  for (const p of MP.shown) { const dx = MP.ox + p.lo * MP.k - mx, dy = MP.oy - p.la * MP.k - my, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = p; } }
  return [best, mx, my];
}
{
  const cv = $('mpCv'), tip = $('mpTip'); let drag = null, moved = false;
  cv.addEventListener('pointerdown', e => { drag = {x: e.clientX, y: e.clientY, ox: MP.ox, oy: MP.oy}; moved = false; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => {
    if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 4) moved = true; if (moved) { MP.ox = drag.ox + dx; MP.oy = drag.oy + dy; tip.style.opacity = 0; requestAnimationFrame(paintMap); return; } }
    const [p, mx, my] = mapHit(e);
    if (!p) { tip.style.opacity = 0; cv.style.cursor = drag ? 'grabbing' : 'grab'; return; }
    const here = MP.shown.filter(q => q.la === p.la && q.lo === p.lo).map(q => B[q.i].t);
    tip.innerHTML = `<b>${esc(p.n)}</b><br>${[...new Set(here)].slice(0, 5).map(esc).join('<br>')}${here.length > 5 ? '<br>…' : ''}<br><span style="opacity:.75">${esc(yrs(p.y0, p.y1))}${p.est ? ' (year published)' : ''}</span>`;
    tip.style.opacity = 1; tip.style.left = Math.min(cv.clientWidth - 240, mx + 12) + 'px'; tip.style.top = (my + 12) + 'px'; cv.style.cursor = 'pointer';
  });
  cv.addEventListener('pointerup', e => { if (drag && !moved) { const [p] = mapHit(e); if (p) openBook(p.i); } drag = null; });
  cv.addEventListener('pointerleave', () => tip.style.opacity = 0);
  const zoom = (x, y, f) => { const k = Math.max(MP.k0 * .8, Math.min(MP.k0 * 40, MP.k * f)); f = k / MP.k; MP.ox = x - (x - MP.ox) * f; MP.oy = y - (y - MP.oy) * f; MP.k = k; requestAnimationFrame(paintMap); };
  cv.addEventListener('wheel', e => { e.preventDefault(); const r = cv.getBoundingClientRect(); zoom(e.clientX - r.left, e.clientY - r.top, e.deltaY < 0 ? 1.25 : .8); }, {passive: false});
  $('mIn').onclick = () => zoom(cv.clientWidth / 2, cv.clientHeight / 2, 1.5);
  $('mOut').onclick = () => zoom(cv.clientWidth / 2, cv.clientHeight / 2, 1 / 1.5);
  $('mFit').onclick = () => { MP.fit = true; paintMap(); };
  cv.addEventListener('keydown', e => { const s = 40; if (e.key === 'ArrowLeft') MP.ox += s; else if (e.key === 'ArrowRight') MP.ox -= s; else if (e.key === 'ArrowUp') MP.oy += s; else if (e.key === 'ArrowDown') MP.oy -= s; else if (e.key === '+' || e.key === '=') return $('mIn').click(); else if (e.key === '-') return $('mOut').click(); else return; e.preventDefault(); paintMap(); });
  $('mpEra').addEventListener('click', e => { const b = e.target.closest('[data-e]'); if (!b) return; MP.era = b.dataset.e; MP.whole = true; const er = ERAS.find(x => x[0] === MP.era); MP.year = er[2]; stopMapPlay(); renderMap(); });
  $('mpYear').addEventListener('input', e => { MP.year = +e.target.value; MP.whole = false; $('mpWhole').setAttribute('aria-pressed', false); updateMap(); });
  $('mpWhole').onclick = () => { MP.whole = true; stopMapPlay(); $('mpWhole').setAttribute('aria-pressed', true); updateMap(); };
  $('mpPlay').onclick = () => {
    if (MP.timer) return stopMapPlay();
    const er = ERAS.find(x => x[0] === MP.era), lo = er[2], hi = Math.min(er[3], 2025), step = Math.max(1, Math.round((hi - lo) / 120));
    if (MP.whole || MP.year >= hi) MP.year = lo; MP.whole = false; $('mpPlay').textContent = 'Pause';
    MP.timer = setInterval(() => { MP.year = Math.min(hi, MP.year + step); $('mpYear').value = MP.year; updateMap(); if (MP.year >= hi) stopMapPlay(); }, 260);
  };
}
function stopMapPlay() { clearInterval(MP.timer); MP.timer = null; $('mpPlay').textContent = 'Play'; }

// ---------- games ----------
const GM = {mode: 'mys', stat: 's', set: 'all', hl: null, tl: null};
const STATS = {s: ['Copies sold', b => b.s, b => mil(b.s)], r: ['Goodreads rating', b => b.r, b => b.r.toFixed(2)], y: ['Year published', b => b.y, b => yr(b.y)]};
const SETS = {all: () => true, old: b => b.y < 1950, new: b => b.y >= 1950, kids: b => b.g === 7 || b.g === 8, school: b => !!b.h};
const same = (st, a, b) => st === 's' ? Math.abs(a - b) <= Math.max(a, b) * .05 : st === 'r' ? Math.abs(a - b) < .015 : a === b;
const pool = () => B.map((b, i) => i).filter(i => SETS[GM.set](B[i]) && STATS[GM.stat][1](B[i]) != null && (GM.stat !== 'r' || B[i].n >= 20));
const bestKey = () => `best-${GM.mode}-${GM.stat}-${GM.set}`;
function renderGames() {
  const modes = [['mys', 's', 'Mystery book'], ['hl', 's', 'Higher or Lower: sales'], ['hl', 'r', 'Higher or Lower: Goodreads'], ['hl', 'y', 'Higher or Lower: year'], ['tl', 'y', 'Timeline: year'], ['tl', 's', 'Timeline: sales']];
  $('gMode').innerHTML = modes.map(m => `<button type="button" data-m="${m[0]}" data-s="${m[1]}" aria-pressed="${GM.mode === m[0] && (m[0] === 'mys' || GM.stat === m[1])}">${esc(m[2])}</button>`).join('');
  $('gSetL').hidden = GM.mode === 'mys'; $('gSet').value = GM.set;
  if (GM.mode === 'mys') return drawMys();
  $('gNote').textContent = GM.mode === 'hl'
    ? `Is the second book's ${STATS[GM.stat][0].toLowerCase()} higher or lower than the first? The winner stays for the next round.${GM.stat === 's' ? ' Sales are rough public estimates, so books within 5% count either way.' : GM.stat === 'r' ? ' Ratings are approximate; a dead heat counts either way.' : ' The same year counts either way.'}`
    : `Place each book on your timeline, ${GM.stat === 'y' ? 'latest at the top and earliest at the bottom' : 'biggest seller at the top'}. One wrong placement ends the run.${GM.stat === 's' ? ' Sales are rough estimates, so books within 5% count either way.' : ''}`;
  if (GM.mode === 'hl') { if (!GM.hl || GM.hl.k !== bestKey()) newHL(); drawHL(); } else { if (!GM.tl || GM.tl.k !== bestKey()) newTL(); drawTL(); }
}
$('gMode').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b) return; GM.mode = b.dataset.m; GM.stat = b.dataset.s; renderGames(); snap(); });
$('gSet').addEventListener('input', e => { GM.set = e.target.value; renderGames(); snap(); });
function pick(p, not) { for (let t = 0; t < 60; t++) { const i = p[Math.floor(Math.random() * p.length)]; if (!not.includes(i) && !not.some(j => same(GM.stat, STATS[GM.stat][1](B[i]), STATS[GM.stat][1](B[j])))) return i; } return p.find(i => !not.includes(i)); }
function newHL() { const p = pool(); if (p.length < 6) { GM.hl = {k: bestKey(), few: true}; return; } const a = pick(p, []); GM.hl = {k: bestKey(), a, b: pick(p, [a]), streak: 0, shown: false, ok: null, seen: [a]}; }
function drawHL() {
  const h = GM.hl, [label, get, fmt] = STATS[GM.stat];
  if (h.few) { $('gBody').innerHTML = '<p class="empty">Too few books in this set for this game. Pick another set.</p>'; return; }
  const best = store.get(bestKey(), 0), A1 = B[h.a], B1 = B[h.b];
  const side = (b, i, show) => `<div class="side"><div>${cover(b)}</div><div><h3>${esc(b.t)}</h3><p>${esc(b.a)}${GM.stat !== 'y' ? ', ' + esc(yr(b.y)) : ''}</p><div class="val">${show ? esc(fmt(b)) : '?'}</div><p>${esc(label)}</p></div></div>`;
  $('gBody').innerHTML = `<div class="score"><span><b>${h.streak}</b>streak</span><span><b>${Math.max(best, h.streak)}</b>best</span></div>
   <div class="duel">${side(A1, h.a, true)}<span class="or">vs</span>${side(B1, h.b, h.shown)}</div>
   <div class="msg ${h.ok == null ? '' : h.ok ? 'ok' : 'no'}" aria-live="polite">${h.ok == null ? '' : h.ok ? 'Right!' : `Not quite. Your streak ends at ${h.streak}.`}</div>
   <div class="gbtns">${!h.shown ? `<button type="button" class="btn pri" data-g="hi">Higher</button><button type="button" class="btn pri" data-g="lo">Lower</button>` : h.ok ? `<button type="button" class="btn pri" data-g="next">Next book</button>` : `<button type="button" class="btn pri" data-g="again">Play again</button><button type="button" class="btn" data-g="hlshare">Share result</button>`}<button type="button" class="btn" data-bk="${h.b}" ${h.shown ? '' : 'hidden'}>About this book</button></div>`;
  afterRender();
}
function drawTL() {
  const t = GM.tl, [label, get, fmt] = STATS[GM.stat];
  if (t.few) { $('gBody').innerHTML = '<p class="empty">Too few books in this set for this game. Pick another set.</p>'; return; }
  const best = store.get(bestKey(), 0);
  const placed = t.placed.slice().sort((p, q) => get(B[q]) - get(B[p]));
  const slot = k => t.over ? '' : `<button type="button" class="slot" data-slot="${k}" aria-label="Place it ${k === 0 ? 'at the top' : k === placed.length ? 'at the bottom' : 'between ' + esc(B[placed[k - 1]].t) + ' and ' + esc(B[placed[k]].t)}">Place here</button>`;
  const cur = B[t.cur];
  $('gBody').innerHTML = `<div class="score"><span><b>${t.placed.length - 1}</b>placed</span><span><b>${Math.max(best, t.placed.length - 1)}</b>best</span></div>
   ${t.over ? `<div class="msg no" aria-live="polite">Not quite. ${esc(cur.t)} goes where it's outlined: ${esc(fmt(cur))}. You placed ${t.placed.length - 1}.</div><div class="gbtns" style="margin-bottom:14px"><button type="button" class="btn pri" data-g="tagain">Play again</button><button type="button" class="btn" data-g="tlshare">Share result</button></div>`
    : `<div class="place"><div>${cover(cur)}</div><div><span class="sm">Place this book</span><h3 style="margin:2px 0">${esc(cur.t)}</h3><p class="sm" style="margin:0">${esc(cur.a)}${GM.stat === 's' ? ', ' + esc(yr(cur.y)) : ''}</p></div></div><div class="msg ok" aria-live="polite">${t.ok ? 'Right!' : ''}</div>`}
   <div class="tl"><span class="sm">${GM.stat === 'y' ? 'Latest' : 'Most copies'}</span>${placed.map((i, k) => slot(k) + `<div class="tli ${i === t.last ? 'new' : ''}" data-b="${i}">${cover(B[i])}<div><button type="button" class="lk sm-t">${esc(B[i].t)}</button><div class="sm">${esc(B[i].a)}</div></div><b>${esc(GM.stat === 's' ? milS(B[i].s) : yr(B[i].y))}</b></div>`).join('')}${slot(placed.length)}${t.over ? '' : ''}<span class="sm">${GM.stat === 'y' ? 'Earliest' : 'Fewest copies'}</span></div>`;
  if (t.over) { const el = document.querySelector(`.tli[data-b="${t.cur}"]`); if (el) el.classList.add('bad'); }
  afterRender();
}
function newTL() { const p = shuffle(pool()); if (p.length < 6) { GM.tl = {k: bestKey(), few: true}; return; } GM.tl = {k: bestKey(), deck: p.slice(2), placed: [p[0]], cur: p[1], over: false, ok: false, last: null}; }
$('gBody').addEventListener('click', e => {
  const bk = e.target.closest('[data-bk]'); if (bk) return openBook(+bk.dataset.bk);
  const g = e.target.closest('[data-g]'), s = e.target.closest('[data-slot]');
  const get = STATS[GM.stat][1];
  if (g && GM.mode === 'hl') {
    const h = GM.hl, va = get(B[h.a]), vb = get(B[h.b]);
    if (g.dataset.g === 'hlshare') {
      const best = Math.max(store.get(bestKey(), 0), h.streak);
      return shareText(`Shelf Life Higher or Lower (${STATS[GM.stat][0].toLowerCase()}): streak of ${h.streak} (best ${best})`);
    }
    if (g.dataset.g === 'hi' || g.dataset.g === 'lo') {
      h.ok = same(GM.stat, va, vb) || (g.dataset.g === 'hi' ? vb > va : vb < va); h.shown = true;
      if (h.ok) { h.streak++; if (h.streak > store.get(bestKey(), 0)) store.set(bestKey(), h.streak); }
    } else if (g.dataset.g === 'next') { const p = pool(); h.seen.push(h.b); h.a = h.b; h.b = pick(p.filter(i => !h.seen.includes(i)).length > 3 ? p.filter(i => !h.seen.includes(i)) : p, [h.a]); h.shown = false; h.ok = null; }
    else if (g.dataset.g === 'again') newHL();
    drawHL(); snap(); return;
  }
  if (g && g.dataset.g === 'tlshare') {
    const t = GM.tl, n = t.placed.length - 1, best = Math.max(store.get(bestKey(), 0), n);
    return shareText(`Shelf Life Timeline (${STATS[GM.stat][0].toLowerCase()}): placed ${n} books (best ${best})`);
  }
  if (g && g.dataset.g === 'tagain') { newTL(); drawTL(); snap(); return; }
  if (s && GM.mode === 'tl') {
    const t = GM.tl, placed = t.placed.slice().sort((p, q) => get(B[q]) - get(B[p])), k = +s.dataset.slot, v = get(B[t.cur]);
    const above = k > 0 ? get(B[placed[k - 1]]) : Infinity, below = k < placed.length ? get(B[placed[k]]) : -Infinity;
    const ok = (v <= above || same(GM.stat, v, above)) && (v >= below || same(GM.stat, v, below));
    t.placed.push(t.cur);
    if (ok) { t.ok = true; t.last = t.cur; const n = t.placed.length - 1; if (n > store.get(bestKey(), 0)) store.set(bestKey(), n); if (!t.deck.length) t.deck = shuffle(pool().filter(i => !t.placed.includes(i))); if (!t.deck.length) { t.over = true; } else t.cur = t.deck.shift(); }
    else { t.over = true; t.ok = false; t.last = null; }
    drawTL(); snap();
  }
});

// ---------- mystery book: one a day, six guesses ----------
const MY = {free: null, note: ''};
const dayNo = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5; };
const mysNo = () => dayNo() - Date.UTC(2026, 11, 23) / 864e5;
let mysPool = null;
function mysBooks() { // well-known books only, in one fixed shuffled order so none repeats until all have been used
  if (!mysPool) mysPool = eachBook(b => b.n >= 250 && b.r && (b.p || []).length).sort((p, q) => hash('mystery ' + B[p].k) - hash('mystery ' + B[q].k));
  return mysPool;
}
const mysAnswer = () => { const p = mysBooks(); return MY.free ? MY.free.a : p[((mysNo() % p.length) + p.length) % p.length]; };
const byKey = k => B.findIndex(b => b.k === k);
const mysLoad = () => MY.free || mysToday();
function mysToday() { const m = store.get('mys', null); return m && m.day === dayNo() ? m : {day: dayNo(), g: [], over: false, won: false}; }
function miles(a, b) { const r = Math.PI / 180, s = Math.sin((b.la - a.la) * r / 2) ** 2 + Math.cos(a.la * r) * Math.cos(b.la * r) * Math.sin((b.lo - a.lo) * r / 2) ** 2; return 7918 * Math.asin(Math.min(1, Math.sqrt(s))); }
// Each clue is [label, text, how close: y exact, c close, n no].
function clues(g, a) {
  const arrow = d => d > 0 ? ' ↑' : d < 0 ? ' ↓' : '';
  const dy = a.y - g.y, dr = g.r ? Math.round((a.r - g.r) * 100) / 100 : null;
  const real = b => (b.p || []).filter(p => p.la != null), made = b => (b.p || []).filter(p => p.w).map(p => p.w);
  let set;
  if (real(g).length && real(a).length) {
    let best = Infinity, at = null; for (const p of real(g)) for (const q of real(a)) { const d = miles(p, q); if (d < best) { best = d; at = p; } }
    set = [at.n, best < 15 ? 'y' : best < 500 ? 'c' : 'n', best < 15 ? 'same place' : `${(best < 100 ? Math.round(best) : Math.round(best / 10) * 10).toLocaleString()} miles off`];
  } else if (made(g).length && made(a).length) { const s = made(g).some(w => made(a).includes(w)); set = [made(g)[0], s ? 'y' : 'c', s ? 'same world' : 'a different made-up world']; }
  else set = [real(g).length ? real(g)[0].n : made(g)[0] || 'Unknown', 'n', real(a).length ? 'it\'s set in a real place' : 'it\'s set in a made-up world'];
  const film = !!g.f === !!a.f;
  return [
    ['Author', g.a, g.a === a.a ? 'y' : 'n', g.a === a.a ? 'same author' : 'someone else'],
    ['Genre', G[g.g], g.g === a.g ? 'y' : 'n', g.g === a.g ? 'same genre' : 'another genre'],
    ['Published', yr(g.y) + arrow(dy), !dy ? 'y' : Math.abs(dy) <= 10 ? 'c' : 'n', !dy ? 'same year' : dy > 0 ? 'it\'s newer' : 'it\'s older'],
    ['Goodreads', dr == null ? 'No rating' : g.r.toFixed(2) + arrow(dr), dr === 0 ? 'y' : dr != null && Math.abs(dr) <= .1 ? 'c' : 'n', dr == null ? '' : !dr ? 'same rating' : dr > 0 ? 'it\'s higher' : 'it\'s lower'],
    ['Setting', set[0], set[1], set[2]],
    ['On screen', g.f ? 'Yes' : 'No', film ? 'y' : 'n', film ? 'same' : a.f ? 'it was filmed' : 'no well-known film'],
  ];
}
function drawMys(focus) {
  const m = mysLoad(), ai = mysAnswer(), a = B[ai], st = store.get('mysStats', {played: 0, won: 0, streak: 0, best: 0});
  $('gNote').textContent = 'Name the book in six guesses. Each guess is compared with the mystery book, and the arrows say which way to go.';
  const left = 6 - m.g.length, letters = a.t.replace(/^(The|A|An) /, '');
  const hint = m.over ? '' : left <= 1 ? `Last guess. The author is ${a.a}.` : left <= 3 ? `Hint: the title starts with ${letters[0].toUpperCase()}${letters !== a.t ? ' (after “' + a.t.split(' ')[0] + '”)' : ''}.` : '';
  const guesses = m.g.map(k => B[byKey(k)]).filter(Boolean);
  const pips = Array.from({length: 6}, (_, k) => `<i class="${k < m.g.length ? (m.won && k === m.g.length - 1 ? 'w' : 'u') : ''}"></i>`).join('');
  $('gBody').innerHTML = `<div class="mys"><h3 style="font:400 28px/1.1 'DM Serif Display',Georgia,serif">${MY.free ? 'Practice book' : 'Mystery book #' + mysNo()}</h3>
   <div class="pips" role="img" aria-label="${m.g.length} of 6 guesses used">${pips}</div>
   ${m.over ? `<div class="rev"><div>${cover(a)}</div><div><div class="msg ${m.won ? 'ok' : 'no'}" style="margin:0" aria-live="polite">${m.won ? `Got it in ${m.g.length}!` : 'Out of guesses. It was:'}</div><h3>${esc(a.t)}</h3><p style="margin:0">${esc(a.a)}, ${esc(yr(a.y))}</p><div class="gbtns">${MY.free ? '' : '<button type="button" class="btn pri" data-my="share">Share result</button>'}<button type="button" class="btn" data-bk="${ai}">About this book</button><button type="button" class="btn" data-my="free">${MY.free ? 'Another practice book' : 'Practice with a random book'}</button>${MY.free ? '<button type="button" class="btn" data-my="day">Today\'s book</button>' : ''}</div></div></div>`
    : `${hint ? `<p class="mhint">${esc(hint)}</p>` : ''}<div class="mbox"><input type="search" id="mIn2" autocomplete="off" placeholder="Guess a title or author" aria-label="Guess ${m.g.length + 1} of 6: type a title or author"><div id="mList"></div></div>`}
   ${guesses.length ? '<div class="key"><span><i style="background:#1f7a44"></i>Match</span><span><i style="background:#e8b93c"></i>Close: within 10 years, 0.1 stars or 500 miles</span></div>' : ''}
   ${guesses.slice().reverse().map(g => `<div class="gs"><h3>${esc(g.t)} <span>${esc(g.a)}</span></h3><div class="cl">${clues(g, a).map(c => `<div class="${c[2]}"><span>${c[0]}</span>${esc(c[1])}<span>${esc(c[3])}</span></div>`).join('')}</div></div>`).join('')}
   ${MY.free || !st.played ? '' : `<div class="score" style="margin-top:20px"><span><b>${st.played}</b>played</span><span><b>${Math.round(st.won / st.played * 100)}%</b>solved</span><span><b>${st.streak}</b>day streak</span><span><b>${st.best}</b>best streak</span></div>`}</div>`;
  const inp = $('mIn2');
  if (inp) { inp.addEventListener('input', () => mysSuggest(m)); if (focus) inp.focus(); }
  else if (focus) $('gBody').querySelector('.rev .btn').focus();
  afterRender();
}
function mysSuggest(m) {
  const t = fold($('mIn2').value.trim());
  const l = !t ? [] : eachBook(b => !m.g.includes(b.k) && fold([b.t, ALSO[b.t], b.a].join(' | ')).includes(t)).sort((p, q) => fold(B[q].t).replace(/^(the|a|an) /, '').startsWith(t) - fold(B[p].t).replace(/^(the|a|an) /, '').startsWith(t) || (B[q].n || 0) - (B[p].n || 0)).slice(0, 7);
  $('mList').innerHTML = l.map(i => `<button type="button" class="sr" style="grid-template-columns:minmax(0,1fr)" data-guess="${i}"><div><b>${esc(B[i].t)}</b><span>${esc(B[i].a)}</span></div></button>`).join('') || (t ? '<p class="sm" style="padding:6px 8px;margin:0">Not one of the books on this site.</p>' : '');
}
function mysGuess(i) {
  const m = mysLoad(); if (m.over || m.g.includes(B[i].k)) return drawMys(true);
  m.g.push(B[i].k); m.won = i === mysAnswer(); m.over = m.won || m.g.length >= 6;
  if (!MY.free) {
    store.set('mys', m);
    if (m.over) {
      const s = store.get('mysStats', {played: 0, won: 0, streak: 0, best: 0}), kept = s.last === m.day - 1;
      s.played++; if (m.won) { s.won++; s.streak = kept ? s.streak + 1 : 1; s.last = m.day; s.best = Math.max(s.best, s.streak); } else s.streak = 0;
      store.set('mysStats', s);
    }
    done.delete('browse');
  }
  drawMys(true);
}
function mysShare() {
  const m = mysLoad(), a = B[mysAnswer()], sq = {y: '🟩', c: '🟨', n: '⬜'};
  const text = `Shelf Life mystery book #${mysNo()}: ${m.won ? m.g.length : 'X'}/6\n` + m.g.map(k => clues(B[byKey(k)], a).map(c => sq[c[2]]).join('')).join('\n');
  shareText(text);
}
$('gBody').addEventListener('click', e => {
  const g = e.target.closest('[data-guess]'); if (g) return mysGuess(+g.dataset.guess);
  const b = e.target.closest('[data-my]'); if (!b) return;
  if (b.dataset.my === 'share') return mysShare();
  if (b.dataset.my === 'day') MY.free = null;
  else { const p = mysBooks().filter(i => i !== mysAnswer()); MY.free = null; const today = mysAnswer(), q = p.filter(i => i !== today); MY.free = {a: q[Math.floor(Math.random() * q.length)], g: [], over: false, won: false}; }
  drawMys(true);
});
$('gBody').addEventListener('keydown', e => {
  if (!$('mIn2')) return;
  const l = [...$('mList').querySelectorAll('.sr')], k = l.indexOf(document.activeElement);
  if (e.key === 'ArrowDown') (l[k + 1] || l[k])?.focus(); else if (e.key === 'ArrowUp' && k >= 0) (l[k - 1] || $('mIn2')).focus(); else if (e.key === 'Enter' && e.target === $('mIn2') && l[0]) l[0].click(); else return;
  e.preventDefault();
});

// ---------- state across reloads ----------
const snap = () => {};
let hot = null;
try { hot = window.claude && window.claude.hot; } catch (e) {}

// ---------- routing ----------
const VIEWS = ['browse', 'books', 'my-shelf', 'authors', 'best-sellers', 'critics', 'school', 'adaptations', 'map', 'games'];
const RENDER = {browse: renderBrowse, books: renderBooks, 'my-shelf': renderMine, authors: renderAuthors, 'best-sellers': renderBest, critics: renderCritics, school: renderSchool, adaptations: renderAdapt, map: renderMap, games: renderGames};
const done = new Set();
// Books and authors have their own addresses (#book/dune, #author/frank-herbert) and open over whichever view is showing.
// history.state.d counts how many of them were opened in a row, so closing goes back to the view underneath.
const isDeep = () => /^#(book|author)\//.test(location.hash);
function go(hash, draw) {
  try { history.pushState({d: (isDeep() && history.state && history.state.d || 0) + 1}, '', hash); } catch (e) { return draw(); }
  show();
}
function openBook(i) { if (B[i]) go('#book/' + B[i].k, () => drawBook(i)); }
function openAuthor(n) { if (AM.has(n)) go('#author/' + slug(n), () => drawAuthor(n)); }
dlg.addEventListener('close', () => {
  document.title = 'Shelf Life';
  if (isDeep()) history.go(-(history.state && history.state.d || 1));
});
function show() {
  let h = location.hash.slice(1); try { h = decodeURIComponent(h); } catch (e) {}
  const m = h.match(/^(book|author)\/(.+)$/);
  if (m) {
    const i = m[1] === 'book' ? B.findIndex(b => b.k === m[2]) : -1, a = m[1] === 'author' ? A.find(a => slug(a.n) === m[2]) : null;
    if (i < 0 && !a) { history.replaceState(null, '', '#' + (current || 'browse')); return showView(current || 'browse'); }
    if (!(history.state && history.state.d)) { const to = location.hash; history.replaceState(null, '', '#' + (current || 'browse')); history.pushState({d: 1}, '', to); } // arrived by link
    if (!current) showView('browse');
    if (a) drawAuthor(a.n); else drawBook(i);
    document.title = (a ? a.n : B[i].t) + ' · Shelf Life';
    return;
  }
  if (dlg.open) dlg.close();
  showView(VIEWS.includes(h) ? h : 'browse');
}
function showView(v) {
  if (v === current) return;
  const first = current == null;
  if (bsTimer) stopBest(); if (MP.timer) stopMapPlay();
  current = v;
  document.body.classList.toggle('inner', v !== 'browse');
  for (const x of VIEWS) $('v-' + x).hidden = x !== v;
  for (const a of $('nav').children) { if (a.getAttribute('href') === '#' + v) { a.setAttribute('aria-current', 'page'); $('nav').scrollLeft = a.offsetLeft - $('nav').offsetLeft - ($('nav').clientWidth - a.offsetWidth) / 2; } else a.removeAttribute('aria-current'); }
  syncNavFade();
  if (!first) { const bar = document.querySelector('.navbar'), top = $('main').offsetTop - bar.offsetHeight; if (scrollY > top) scrollTo(0, top); }
  if (!done.has(v) || ['map', 'critics', 'my-shelf', 'books', 'school', 'best-sellers'].includes(v)) { RENDER[v](); done.add(v); } else afterRender();
}
addEventListener('hashchange', () => { if (sDlg.open) sDlg.close(); show(); });
let rz = null;
new ResizeObserver(() => { clearTimeout(rz); rz = setTimeout(() => { if (current === 'critics') drawCritics(); if (current === 'map') paintMap(); }, 80); }).observe($('main'));

// ---------- load ----------
function boot(state) {
  fetch('data.json?v=3').then(r => r.json()).then(d => {
    G = d.genres; B = d.books; A = d.authors; BEST = d.best;
    const titles = new Map(); for (const b of B) titles.set(slug(b.t), (titles.get(slug(b.t)) || 0) + 1);
    for (const b of B) { b.k = slug(b.t); if (titles.get(b.k) > 1) b.k += '-' + slug(b.a); b.q = fold([b.t, ALSO[b.t], b.a, ...(b.f || []).map(f => f.t), ...(b.p || []).map(p => p.n || p.w)].join(' | ')); }
    for (const a of A) AM.set(a.n, a);
    for (const a of A) AU.set(a.n, {books: [], best: [], gc: []});
    B.forEach((b, i) => { if (!AU.has(b.a)) { const a = {n: b.a}; A.push(a); AM.set(b.a, a); AU.set(b.a, {books: [], best: [], gc: []}); } AU.get(b.a).books.push(i); });
    for (const r of BEST) { if (!BY.has(r[0])) BY.set(r[0], []); BY.get(r[0]).push(r); if (AU.has(r[3])) AU.get(r[3]).best.push(r); }
    for (const l of BY.values()) l.sort((p, q) => p[1] - q[1]);
    for (const [n, s] of AU) { const c = new Map(); let sum = 0, k = 0; for (const i of s.books) { c.set(B[i].g, (c.get(B[i].g) || 0) + 1); if (B[i].r) { sum += B[i].r; k++; } } s.gc = [...c].sort((p, q) => q[1] - p[1]); s.top = s.gc.length ? s.gc[0][0] : null; s.avg = k ? sum / k : null; }
    $('auGenre').innerHTML += G.map((g, k) => `<option value="${k}">${esc(g)}</option>`).join('');
    $('bkGenre').innerHTML += G.map((g, k) => `<option value="${k}">${esc(g)}</option>`).join('');
    $('adGenre').innerHTML += G.map((g, k) => `<option value="${k}">${esc(g)}</option>`).join('');
    mapPoints();
    setPCT();
    syncMineToggles();
    if (state && state.gm) Object.assign(GM, state.gm);
    $('loading').hidden = true;
    show();
    syncNavFade();
  }).catch(() => { $('loading').textContent = 'The books could not load. Try reloading the page.'; });
}
if (hot && hot.snapshot) hot.snapshot(() => ({gm: {mode: GM.mode, stat: GM.stat, set: GM.set, hl: GM.hl, tl: GM.tl}}));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data);
}
