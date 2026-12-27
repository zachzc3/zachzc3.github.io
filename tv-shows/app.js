{
'use strict';
const $ = id => document.getElementById(id);
const esc = v => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem('prime-time-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('prime-time-' + k, JSON.stringify(v)); } catch (e) {} }
};
const NOW = 2025;
const FAM = {
  comedy: ['Comedy', '#e9a400'], drama: ['Drama', '#d64545'], crime: ['Crime and thriller', '#3b6fd8'],
  scifi: ['Sci-fi and fantasy', '#1fa36a'], horror: ['Horror and supernatural', '#7b4fd3'], action: ['Action and spy', '#e2702c'],
  anim: ['Animation', '#e0559b'], kids: ['Kids and family', '#22aebd'], reality: ['Reality and games', '#97a12f'], talk: ['Talk, news and docs', '#8b8b98']
};
const FK = Object.keys(FAM);
const CN = {US:'United States',UK:'United Kingdom',CA:'Canada',AU:'Australia',JP:'Japan',KR:'South Korea',ES:'Spain',DE:'Germany',DK:'Denmark',SE:'Sweden',FR:'France',IT:'Italy',MX:'Mexico',IN:'India',NZ:'New Zealand',IE:'Ireland',IL:'Israel'};
const TYPE = {
  Broadcast: ['NBC','CBS','ABC','FOX','The CW','The WB','UPN','PBS','Syndicated','Fox Kids'],
  Cable: ['AMC','FX','FXX','USA Network','Comedy Central','Adult Swim','Cartoon Network','Nickelodeon','Disney Channel','Disney XD','MTV','History','Discovery','Bravo','E!','A&E','Food Network','CNN','Syfy','BBC America','Paramount Network','Spike','Logo','VH1','Lifetime','TNT','TBS','ESPN','YTV','Showcase'],
  Premium: ['HBO / Max','Showtime','Starz','MGM+','DirecTV'],
  Streaming: ['Netflix','Prime Video','Hulu','Apple TV+','Disney+','Paramount+','Peacock','YouTube Red','Angel Studios','DC Universe','SonyLIV','TVF']
};
const NTYPE = {};
for (const k in TYPE) for (const n of TYPE[k]) NTYPE[n] = k;
const LOGO = {
  NBC:'nbc', CBS:'cbs', ABC:'abc', FOX:'fox', 'HBO / Max':'hbo-max', Netflix:'netflix', 'Prime Video':'prime-video',
  Hulu:'hulu', 'Apple TV+':'apple-tv', 'Disney+':'disney-plus', 'Paramount+':'paramount-plus', Peacock:'peacock',
  AMC:'amc', FX:'fx', FXX:'fx', Showtime:'showtime', 'USA Network':'usa-network', 'Comedy Central':'comedy-central',
  'Cartoon Network':'cartoon-network', 'Adult Swim':'cartoon-network', Nickelodeon:'nickelodeon',
  'Disney Channel':'disney-channel', MTV:'mtv', PBS:'pbs', 'The CW':'the-cw-wb', 'The WB':'the-cw-wb',
  'Paramount Network':'paramount-network', Discovery:'discovery', CNN:'cnn',
  TNT:'tnt-tbs', TBS:'tnt-tbs', ESPN:'espn', 'Fox News':'fox-news'
};
const NET_ABBR = {
  'BBC One':'BBC1', 'BBC Two':'BBC2', 'BBC Three':'BBC3', 'BBC America':'BBCA',
  'Channel 4':'Ch 4', 'Channel 5':'Ch 5', 'Food Network':'Food', 'Syndicated':'Synd',
  'TV Tokyo':'TV Tokyo', 'Nippon TV':'NTV', 'Yomiuri TV':'YTV', 'TV Asahi':'Asahi',
  'Tokyo MX':'MX', 'Fox Kids':'Fox Kids', 'ABC Kids':'ABC Kids', 'History':'History',
  'Lifetime':'Lifetime', 'YouTube Red':'YouTube', 'Angel Studios':'Angel', 'DC Universe':'DCU',
  'Sky Atlantic':'Sky Atl', 'Sky One':'Sky 1', 'Sky 1':'Sky 1', 'Showcase':'Show',
  'Antena 3':'Antena 3', 'France 2':'Fr 2', 'Fuji TV':'Fuji TV', 'Disney XD':'DXD'
};
const hash = str => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const logo = (n, sm) => {
  if (LOGO[n]) return `<img class="logo${sm ? ' sm' : ''}" src="logos/${LOGO[n]}.svg" alt="" title="${esc(n)}" loading="lazy">`;
  const clean = NET_ABBR[n] || n.replace(/^The /, '');
  const max = sm ? 9 : 8;
  const label = clean.length <= max ? clean : clean.slice(0, max - 1).trimEnd() + '…';
  return `<span class="logo ph${sm ? ' sm' : ''}" style="background:hsl(${hash(n) % 360} 54% 36%)" title="${esc(n)}" aria-hidden="true">${esc(label)}</span>`;
};
const fmtV = k => k >= 1000 ? (k / 1000).toFixed(k >= 9950 ? 0 : 1).replace(/\.0$/, '') + 'M' : k + 'K';
const yrs = s => s.y + (s.e ? (s.e === s.y ? '' : '–' + s.e) : '–');
const slugOf = str => String(str).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const cleanExtract = (txt, max) => {
  const s = (txt || '').replace(/\s+/g, ' ').trim();
  if (!s) return '';
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  const abbr = /\b(?:Dr|Mr|Mrs|Ms|St|Jr|Sr|Prof|Sgt|Lt|Det|Gen|Gov|Sen|Rep|Rev|No|U\.S|U\.K)$/;
  let pos = cut.lastIndexOf('. ');
  while (pos > max * 0.55) {
    if (!abbr.test(cut.slice(0, pos))) return cut.slice(0, pos + 1);
    pos = cut.lastIndexOf('. ', pos - 1);
  }
  return cut.replace(/\s+\S*$/, '').replace(/[,;:\-–—]+$/, '') + '…';
};

/* ---------- toast & share ---------- */
let toastTimer = null;
function toast(msg) {
  const el = $('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}
function copyText(txt, okMsg) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).then(() => toast(okMsg || 'Copied!'), () => toast('Copy blocked here'));
  } else {
    toast('Copy unavailable here');
  }
}
function shareUrl(hashPart, title, text) {
  const url = location.origin + location.pathname + (hashPart ? '#' + hashPart : '');
  if (navigator.share) {
    navigator.share({title: title || 'Prime Time', text: text || '', url}).catch(() => {});
    return;
  }
  copyText(text ? `${text}\n${url}` : url, 'Link copied to clipboard');
}

/* ---------- theme toggle ---------- */
function isDarkTheme() {
  const t = document.documentElement.dataset.theme;
  if (t === 'dark') return true;
  if (t === 'light') return false;
  return matchMedia('(prefers-color-scheme: dark)').matches;
}
function syncThemeBtn() {
  const dark = isDarkTheme();
  const b = $('themeBtn');
  if (!b) return;
  b.textContent = dark ? '☀ Light' : '☾ Dark';
  b.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
  b.setAttribute('aria-label', b.title);
}
syncThemeBtn();
$('themeBtn').onclick = () => {
  const next = isDarkTheme() ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem('prime-time-theme', next); } catch (e) {}
  syncThemeBtn();
  if (current === 'map') requestAnimationFrame(paintMap);
  if (current === 'places') requestAnimationFrame(paintPlaces);
  if (current === 'timeline') drawTL();
};
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
  syncThemeBtn();
  if (current === 'map') requestAnimationFrame(paintMap);
  if (current === 'places') requestAnimationFrame(paintPlaces);
  if (current === 'timeline') drawTL();
});

/* ---------- watchlist & watched ---------- */
const WL = new Set(store.get('watchlist', []));
const WD = new Set(store.get('watched', []));
const isWL = s => WL.has(s.t);
const isWD = s => WD.has(s.t);
function toggleWL(s) {
  if (WL.has(s.t)) { WL.delete(s.t); toast(`Removed "${s.t}" from watchlist`); }
  else { WL.add(s.t); toast(`Added "${s.t}" to watchlist`); }
  store.set('watchlist', [...WL]);
  refreshListState();
}
function toggleWD(s) {
  if (WD.has(s.t)) { WD.delete(s.t); toast(`Unmarked "${s.t}" as watched`); }
  else { WD.add(s.t); WL.delete(s.t); toast(`Marked "${s.t}" as watched`); }
  store.set('watched', [...WD]);
  store.set('watchlist', [...WL]);
  refreshListState();
}
function refreshListState() {
  if (current === 'browse') drawBrowse();
  else if (current === 'top') drawTop();
  else if (current === 'by-year') drawYear();
}

/* ---------- global state & filters ---------- */
let S = [], NO1 = [], byTitle = new Map(), bySlug = new Map(), POSTER_BASE = '', POSTERS = {};
const DEF_F = {fam: FK.slice(), from: 1950, to: NOW, ctry: 'all', nt: 'all', st: 'all', list: 'all', q: ''};
const F = Object.assign({}, DEF_F, store.get('filters', {}));
if (!Array.isArray(F.fam) || !F.fam.length) F.fam = FK.slice();

const pass = s => F.fam.includes(s.f) && s.y >= F.from && s.y <= F.to &&
  (F.ctry === 'all' || (F.ctry === 'other' ? s.c !== 'US' && s.c !== 'UK' : s.c === F.ctry)) &&
  (F.nt === 'all' || s.nt === F.nt) &&
  (F.st === 'all' || (F.st === 'run' ? !s.e : F.st === 'end' ? !!s.e && !s.m : !!s.m)) &&
  (F.list === 'all' || (F.list === 'wl' ? isWL(s) : F.list === 'wd' ? isWD(s) : !isWD(s)));

function activeFilterCount() {
  let n = 0;
  if (F.fam.length !== FK.length) n++;
  if (F.from !== 1950 || F.to !== NOW) n++;
  if (F.ctry !== 'all') n++;
  if (F.nt !== 'all') n++;
  if (F.st !== 'all') n++;
  if (F.list !== 'all') n++;
  if (F.q.trim()) n++;
  return n;
}

/* ---------- shared filters ---------- */
function renderFilters() {
  const fc = activeFilterCount();
  document.querySelectorAll('.filters').forEach(box => {
    const top = box.dataset.f === 'top';
    box.innerHTML = `<div class="chips" role="group" aria-label="Genre families">${FK.map(k => `<button type="button" data-fam="${k}" aria-pressed="${F.fam.includes(k)}"><i class="dot" style="background:${FAM[k][1]}"></i>${FAM[k][0]}</button>`).join('')}</div>
    <div class="ctl">
     <label class="l">Premiered <input type="number" data-k="from" min="1950" max="${NOW}" value="${F.from}" aria-label="Premiered from"> to <input type="number" data-k="to" min="1950" max="${NOW}" value="${F.to}" aria-label="Premiered to"></label>
     <label class="l">Made in <select data-k="ctry"><option value="all">Anywhere</option><option value="US">United States</option><option value="UK">United Kingdom</option><option value="other">Elsewhere</option></select></label>
     <label class="l">First aired on <select data-k="nt"><option value="all">Any network</option><option>Broadcast</option><option>Cable</option><option>Premium</option><option>Streaming</option><option value="Outside the US">Outside the US</option></select></label>
     <label class="l">Status <select data-k="st"><option value="all">Any status</option><option value="run">Still running</option><option value="end">Ended</option><option value="lim">Limited series</option></select></label>
     ${top ? `<label class="l">My list <select data-k="list"><option value="all">All shows</option><option value="wl">Watchlist (${WL.size})</option><option value="wd">Watched (${WD.size})</option><option value="un">Not watched</option></select></label>
     <input type="search" data-k="q" placeholder="Search shows, people, places" aria-label="Search shows, people, places" value="${esc(F.q)}">` : ''}
     <button type="button" class="btn sm${fc ? ' pri' : ''}" data-clear ${fc ? '' : 'disabled'}>Clear filters${fc ? ` (${fc})` : ''}</button>
    </div>`;
    box.querySelector('[data-k=ctry]').value = F.ctry;
    box.querySelector('[data-k=nt]').value = F.nt;
    box.querySelector('[data-k=st]').value = F.st;
    const listSel = box.querySelector('[data-k=list]');
    if (listSel) listSel.value = F.list;
  });
}
document.addEventListener('click', e => {
  const b = e.target.closest('.filters [data-fam]');
  if (b) {
    const k = b.dataset.fam;
    if (e.shiftKey || e.altKey) F.fam = [k];
    else if (F.fam.length === FK.length) F.fam = [k];
    else if (F.fam.includes(k)) F.fam = F.fam.length === 1 ? FK.slice() : F.fam.filter(x => x !== k);
    else F.fam = F.fam.concat(k);
    filtersChanged(true);
  }
  if (e.target.closest('.filters [data-clear]')) {
    Object.assign(F, DEF_F, {fam: FK.slice()});
    filtersChanged(true);
  }
});
document.addEventListener('change', e => {
  const el = e.target.closest('.filters [data-k]');
  if (!el || el.dataset.k === 'q') return;
  const k = el.dataset.k;
  if (k === 'from' || k === 'to') {
    let v = parseInt(el.value, 10);
    if (!Number.isFinite(v)) v = k === 'from' ? 1950 : NOW;
    F[k] = Math.max(1950, Math.min(NOW, v));
    if (F.from > F.to) [F.from, F.to] = [F.to, F.from];
  } else F[k] = el.value;
  filtersChanged(true);
});
document.addEventListener('input', e => {
  const el = e.target.closest('.filters [data-k=q]');
  if (!el) return;
  F.q = el.value;
  filtersChanged(false);
});
function filtersChanged(redraw) {
  store.set('filters', Object.assign({}, F, {q: ''}));
  if (redraw) {
    const q = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.k : null;
    renderFilters();
    if (q === 'q') { const el = document.querySelector('.filters [data-k=q]'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }
  } else {
    const fc = activeFilterCount();
    document.querySelectorAll('.filters [data-clear]').forEach(btn => {
      btn.disabled = !fc;
      btn.classList.toggle('pri', !!fc);
      btn.textContent = fc ? `Clear filters (${fc})` : 'Clear filters';
    });
  }
  show(current, true);
}

/* ---------- global quick search ---------- */
{
  const inp = $('gFind'), drop = $('gDrop'), box = $('gSearchBox'), clr = $('gClr');
  let activeIdx = -1;
  const closeDrop = () => { drop.hidden = true; activeIdx = -1; };
  const renderDrop = () => {
    const raw = inp.value.trim();
    box.classList.toggle('has-q', !!raw);
    if (!raw || !S.length) { closeDrop(); return; }
    const q = raw.toLowerCase();
    const shows = S.filter(s => s.t.toLowerCase().includes(q) || s.n.some(n => n.toLowerCase().includes(q)) || s.g.some(g => g.toLowerCase().includes(q)))
      .sort((a, b) => {
        const at = a.t.toLowerCase(), bt = b.t.toLowerCase();
        const as = at.startsWith(q) ? 2 : at.includes(q) ? 1 : 0;
        const bs = bt.startsWith(q) ? 2 : bt.includes(q) ? 1 : 0;
        return bs - as || b.v - a.v;
      }).slice(0, 6);
    const people = [...PP.idx.values()]
      .filter(p => p.n.toLowerCase().includes(q))
      .sort((a, b) => {
        const as = a.n.toLowerCase().startsWith(q) ? 1 : 0;
        const bs = b.n.toLowerCase().startsWith(q) ? 1 : 0;
        return bs - as || (b.a.length + b.c.length) - (a.a.length + a.c.length);
      }).slice(0, 4);
    const netMap = new Map();
    S.forEach(s => { if (s.ng.toLowerCase().includes(q)) netMap.set(s.ng, (netMap.get(s.ng) || 0) + 1); });
    const nets = [...netMap.entries()].filter(([, c]) => c >= 2).sort((a, b) => b[1] - a[1]).slice(0, 3);
    let html = '';
    if (shows.length) {
      html += '<div class="gdrop-hd">Shows</div>' + shows.map(s => `<button type="button" role="option" data-gshow="${s.id}"><span><b>${esc(s.t)}${isWL(s) ? ' ★' : ''}${isWD(s) ? ' ✓' : ''}</b><small>${logo(s.ng, 1)}${esc(yrs(s))} · ${esc(FAM[s.f][0])}</small></span><span class="gright">${s.i.toFixed(1)}</span></button>`).join('');
    }
    if (people.length) {
      html += '<div class="gdrop-hd">People</div>' + people.map(p => { const n = showsOf(p).length; return `<button type="button" role="option" data-gperson="${esc(p.n)}"><span><b>${esc(p.n)}</b><small>${p.c.length && p.a.length ? 'Creator & cast' : p.c.length ? 'Creator' : 'Actor'}</small></span><span class="gright">${n} ${n === 1 ? 'show' : 'shows'}</span></button>`; }).join('');
    }
    if (nets.length) {
      html += '<div class="gdrop-hd">Networks</div>' + nets.map(([n, c]) => `<button type="button" role="option" data-gnet="${esc(n)}"><span><b>${logo(n, 1)}${esc(n)}</b></span><span class="gright">${c} shows</span></button>`).join('');
    }
    if (!html) html = `<p class="gempty">No shows, people or networks match “${esc(raw)}”.</p>`;
    drop.innerHTML = html;
    drop.hidden = false;
    activeIdx = -1;
  };
  const syncActive = () => {
    const btns = [...drop.querySelectorAll('button')];
    btns.forEach((b, i) => b.classList.toggle('act', i === activeIdx));
    if (btns[activeIdx]) btns[activeIdx].scrollIntoView({block: 'nearest'});
  };
  inp.addEventListener('input', renderDrop);
  inp.addEventListener('focus', () => { if (inp.value.trim()) renderDrop(); });
  clr.addEventListener('click', () => { inp.value = ''; box.classList.remove('has-q'); closeDrop(); inp.focus(); });
  inp.addEventListener('keydown', e => {
    if (drop.hidden) return;
    const btns = [...drop.querySelectorAll('button')];
    if (e.key === 'ArrowDown') { e.preventDefault(); activeIdx = Math.min(btns.length - 1, activeIdx + 1); syncActive(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); activeIdx = Math.max(0, activeIdx - 1); syncActive(); }
    else if (e.key === 'Enter' && btns.length) { e.preventDefault(); (btns[activeIdx] || btns[0]).click(); }
    else if (e.key === 'Escape') { closeDrop(); inp.blur(); }
  });
  drop.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    closeDrop(); inp.value = ''; box.classList.remove('has-q');
    if (b.dataset.gshow != null) openShow(S[+b.dataset.gshow]);
    else if (b.dataset.gperson) { PP.sel = b.dataset.gperson; navigate('people/' + encodeURIComponent(b.dataset.gperson)); }
    else if (b.dataset.gnet) { netType = 'all'; netOpen = b.dataset.gnet; navigate('networks/' + encodeURIComponent(b.dataset.gnet)); }
  });
  document.addEventListener('click', e => { if (!box.contains(e.target)) closeDrop(); });
  document.addEventListener('keydown', e => {
    if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !dlg.open) {
      const tag = document.activeElement && document.activeElement.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      e.preventDefault(); inp.focus(); inp.select();
    }
  });
}

/* ---------- posters and summaries from Wikipedia ---------- */
const PC = store.get('wiki-v4', {}), pend = {}, queue = [];
let qTimer = null, wikiOff = false, inflight = false, tries = 0;
const cands = s => { const T = s.t.replace(/ \((UK|US|anime|\d{4})\)$/, ''); return s.wk ? [s.wk] : [T + ' (TV series)', T + ` (${s.y} TV series)`, T + (s.c === 'UK' ? ' (British TV series)' : ' (American TV series)'), T]; };
function wiki(s) {
  const K = s.t;
  if (K in PC) return Promise.resolve(PC[K]);
  if (wikiOff || !window.fetch) return Promise.resolve({});
  if (pend[K]) return pend[K].p;
  let res; const p = new Promise(r => res = r);
  pend[K] = {p, res, s}; queue.push(s);
  if (!qTimer) qTimer = setTimeout(flush, 40);
  return p;
}
function flush() {
  qTimer = null;
  if (inflight) { qTimer = setTimeout(flush, 60); return; }
  const batch = queue.splice(0, 12);
  if (!batch.length) return;
  inflight = true;
  const all = batch.flatMap(cands);
  const u = 'https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&redirects=1&prop=pageimages%7Cpageprops%7Cdescription%7Cextracts&exintro=1&explaintext=1&exchars=900&exlimit=max&piprop=thumbnail&pithumbsize=500&pilicense=any&ppprop=disambiguation&titles=' + encodeURIComponent(all.join('|'));
  fetch(u).then(r => r.json()).then(j => {
    const q = j.query || {}, map = {}, pages = {};
    (q.normalized || []).concat(q.redirects || []).forEach(n => map[n.from] = n.to);
    (q.pages || []).forEach(pg => pages[pg.title] = pg);
    const look = t => { for (let i = 0; i < 4 && map[t]; i++) t = map[t]; return pages[t]; };
    for (const s of batch) {
      const c = cands(s); let out = {};
      for (let i = 0; i < c.length; i++) {
        const pg = look(c[i]);
        if (!pg || pg.missing || pg.invalid || (pg.pageprops && 'disambiguation' in pg.pageprops)) continue;
        const d = pg.description || '';
        if (!s.wk && i === c.length - 1 && !/television|tv |tv series|sitcom|miniseries|anime|programme|program|show|cartoon|soap|series/i.test(d)) continue;
        const th = pg.thumbnail;
        let img = th ? th.source : '';
        if (!/^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(img)) img = '';
        out = {u: img, r: th && th.height ? +(th.width / th.height).toFixed(2) : 0, x: (pg.extract || '').slice(0, 880), w: pg.title};
        break;
      }
      PC[s.t] = out; const pd = pend[s.t]; delete pend[s.t]; pd && pd.res(out);
    }
    store.set('wiki-v4', PC);
    tries = 1;
  }).catch(() => {
    if (tries === 0) wikiOff = true;
    const left = wikiOff ? batch.concat(queue.splice(0)) : batch;
    for (const s of left) { const pd = pend[s.t]; delete pend[s.t]; pd && pd.res({}); }
  }).finally(() => { inflight = false; if (queue.length && !qTimer) qTimer = setTimeout(flush, 60); });
}
const PAL = {comedy: [28, 48, 36, 16], drama: [218, 252, 30, 12], crime: [208, 232, 26, 10], scifi: [195, 245, 28, 10], horror: [345, 368, 26, 8], action: [10, 30, 32, 12], anim: [275, 330, 36, 16], kids: [185, 215, 34, 15], reality: [290, 330, 32, 14], talk: [210, 230, 28, 12]};
function artVars(s) {
  const h = hash(s.t), [a, b, l1, l2] = PAL[s.f];
  const h1 = (a + h % (b - a + 1)) % 360, h2 = (h1 + 16 + (h >> 8) % 30) % 360;
  return `--c1:hsl(${h1} 48% ${l1}%);--c2:hsl(${h2} 54% ${l2}%)`;
}
function posterUrl(s, hiRes) {
  const p = POSTERS[s.t];
  if (!p) return '';
  const u = /^https?:\/\//.test(p) ? p : POSTER_BASE + p;
  return hiRes ? u.replace('/medium_portrait/', '/original_untouched/') : u;
}
function attachWikiArt(el, s) {
  wiki(s).then(w => {
    if (!w.u || el.dataset.t !== s.t || el.querySelector('img.pimg,img.pwide')) return;
    const im = new Image(); im.alt = ''; im.decoding = 'async';
    im.onload = () => {
      if (el.dataset.t !== s.t || el.querySelector('img.pimg,img.pwide')) return;
      const r = im.naturalWidth / (im.naturalHeight || 1);
      if (r > 1.15) {
        const bg = new Image(); bg.alt = ''; bg.className = 'pbg'; bg.src = w.u;
        im.className = 'pwide';
        el.append(bg, im);
        el.classList.add('has-wide');
      } else {
        im.className = 'pimg';
        el.append(im);
        el.classList.add('has-img');
      }
    };
    im.src = w.u;
  });
}
function paintPoster(el, s, opt) {
  const hideSub = opt && opt.includes('hide-sub');
  const hiRes = opt && opt.includes('hires');
  const K = {drama: .56, crime: .48, action: .48}[s.f] || .44;
  const longest = Math.max(...s.t.split(/\s+/).map(w => w.length)), L = s.t.length;
  const fs = Math.max(8, Math.min(25, 118 / Math.pow(L, .62) * (.56 / K), 84 / (longest * K)));
  el.className = 'poster f-' + s.f + (opt ? ' ' + opt : '');
  el.setAttribute('style', artVars(s) + `;--fs:${fs.toFixed(1)}`);
  const flags = !hideSub && (isWL(s) || isWD(s))
    ? `<span class="pflag" aria-hidden="true">${isWD(s) ? '<span class="wd" title="Watched">✓</span>' : ''}${isWL(s) ? '<span class="wl" title="On watchlist">★</span>' : ''}</span>`
    : '';
  el.innerHTML = `<div class="tex"></div><div class="glow"></div><span class="bdg">${logo(s.ng, 1)}</span>${flags}<div class="ttl"></div>${hideSub ? '' : `<div class="sub">${s.y}${s.e ? '' : ' · still running'}${s.m ? ' · limited series' : ''}</div>`}`;
  el.querySelector('.ttl').textContent = s.t;
  el.dataset.t = s.t;
  const src = posterUrl(s, hiRes);
  if (src) {
    const im = new Image(); im.alt = ''; im.decoding = 'async'; im.className = 'pimg';
    im.onload = () => { if (el.dataset.t === s.t) el.classList.add('has-img'); };
    im.onerror = () => {
      if (el.dataset.t !== s.t) return;
      const med = posterUrl(s, false);
      if (hiRes && med && im.src !== med) { im.src = med; return; }
      im.remove();
      attachWikiArt(el, s);
    };
    el.append(im);
    im.src = src;
  } else {
    attachWikiArt(el, s);
  }
}

function rowThumb(s) {
  const u = posterUrl(s, false);
  return u ? `<img class="bthumb" src="${esc(u)}" alt="" loading="lazy">` : `<span class="bthumb" style="${artVars(s)}"></span>`;
}
function tipCard(s, subHtml) {
  const u = posterUrl(s, false);
  return `<div class="tip-in">${u ? `<img class="tip-thumb" src="${esc(u)}" alt="">` : ''}<div><b>${esc(s.t)}</b><small>${subHtml}</small></div></div>`;
}

/* ---------- browse ---------- */
const lazy = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { lazy.unobserve(e.target); paintPoster(e.target, S[+e.target.dataset.sid]); } }), {rootMargin: '300px'}) : null;
function shelf(title, list, top10, seeAllAction, minLen) {
  if (list.length < (minLen || 4)) return '';
  const id = 'sh' + (hash(title) % 1e6);
  const seeAll = seeAllAction ? `<button type="button" class="see-all" data-seeall="${esc(seeAllAction)}">See all →</button>` : '';
  return `<section class="shelf"><div class="hd"><div class="hd-left"><h3>${esc(title)}</h3>${seeAll}</div><div class="nav"><button type="button" class="btn" data-scroll="${id}" data-d="-1" aria-label="Scroll ${esc(title)} back">‹</button><button type="button" class="btn" data-scroll="${id}" data-d="1" aria-label="Scroll ${esc(title)} forward">›</button></div></div>
   <div class="rowx${top10 ? ' top10' : ''}" id="${id}">${list.map((s, i) => `<button type="button" data-open="${s.id}" aria-label="${esc(s.t)} (${s.i.toFixed(1)} on IMDb, ${esc(s.n[0])})">${top10 ? `<span class="n" aria-hidden="true">${i + 1}</span>` : ''}<div class="poster ph" data-sid="${s.id}"></div><small>${logo(s.ng, 1)}<span>${s.i.toFixed(1)} · ${esc(s.n[0])}</span></small></button>`).join('')}</div></section>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-scroll]');
  if (b) {
    const r = $(b.dataset.scroll);
    r.scrollBy({left: +b.dataset.d * r.clientWidth * .85, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
    return;
  }
  const sa = e.target.closest('[data-seeall]');
  if (sa) {
    const act = sa.dataset.seeall;
    Object.assign(F, DEF_F, {fam: FK.slice()});
    if (act === 'top-i') topBy = 'i';
    else if (act === 'top-v') topBy = 'v';
    else if (act === 'top-w') topBy = 'w';
    else if (act === 'new-2020') { topBy = 'v'; F.from = 2020; }
    else if (act === 'running') { topBy = 'v'; F.st = 'run'; }
    else if (act === 'limited') { topBy = 'v'; F.st = 'lim'; }
    else if (act === 'uk') { topBy = 'v'; F.ctry = 'UK'; }
    else if (act === 'intl') { topBy = 'v'; F.ctry = 'other'; }
    else if (act === 'classic') { topBy = 'v'; F.to = 1979; }
    else if (act === 'wl') { topBy = 'i'; F.list = 'wl'; }
    else if (act.startsWith('fam:')) { topBy = 'v'; F.fam = [act.slice(4)]; }
    store.set('topBy', topBy);
    store.set('filters', Object.assign({}, F, {q: ''}));
    renderFilters();
    navigate('top');
  }
});
document.addEventListener('keydown', e => {
  const r = e.target.closest && e.target.closest('.rowx');
  if (!r || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
  const items = [...r.children], i = items.indexOf(e.target.closest('.rowx>button'));
  const n = items[i + (e.key === 'ArrowRight' ? 1 : -1)];
  if (n) { e.preventDefault(); n.focus(); n.scrollIntoView({block: 'nearest', inline: 'nearest'}); }
});
let heroShow = null;
function drawBrowse() {
  const by = (f, k, n) => S.filter(f).sort(k).slice(0, n || 24);
  const votes = (a, b) => b.v - a.v, rate = (a, b) => b.i - a.i;
  if (!heroShow) {
    const d = new Date(), pool = S.slice().sort(votes).slice(0, 40);
    heroShow = pool[hash(d.toDateString()) % pool.length];
  }
  const s = heroShow, last = store.get('lastOpened', null), lastS = last != null && byTitle.get(String(last).toLowerCase());
  const heroBg = posterUrl(s, true) || posterUrl(s, false);
  $('hero').setAttribute('style', artVars(s));
  $('hero').innerHTML = `${heroBg ? `<div class="hero-bg" style="background-image:url('${esc(heroBg)}')" aria-hidden="true"></div>` : ''}<div class="poster" id="heroPoster"></div>
   <div class="hero-body">
    <div class="hero-head">
     <p class="meta">${logo(s.ng, 1)}<span>${esc(yrs(s))} · ${esc(FAM[s.f][0])} · ${s.i.toFixed(1)} on IMDb</span></p>
     <h2>${esc(s.t)}</h2>
    </div>
    <p id="heroSum">${esc(s.g.join(' · '))}. Created by ${esc(s.cr.join(', '))}.${s.a.length ? ' Starring ' + esc(s.a.slice(0, 3).join(', ')) + '.' : ''}</p>
    <div class="ctl hero-acts" style="margin-bottom:0">
     <button type="button" class="btn pri" data-open="${s.id}">More info</button>
     <button type="button" class="btn${isWL(s) ? ' saved' : ''}" id="heroWL">${isWL(s) ? '★ On watchlist' : '☆ Watchlist'}</button>
     <button type="button" class="btn" id="heroNext">Show me another</button>
    </div>
   </div>`;
  paintPoster($('heroPoster'), s, 'hires');
  wiki(s).then(w => { if (w.x && heroShow === s && $('heroSum')) { const t = cleanExtract(w.x, 300); if (t) $('heroSum').textContent = t; } });
  $('heroNext').onclick = () => { const pool = S.filter(x => x.v >= 100 && x !== heroShow); heroShow = pick(pool); drawBrowse(); };
  $('heroWL').onclick = () => toggleWL(s);
  const wlList = S.filter(isWL).sort(rate);
  const shelves = [
    wlList.length ? ['Your watchlist', wlList, false, 'wl', 1] : null,
    lastS ? ['Because you looked at ' + lastS.t, lastS.sim.map(i => S[i]), false, null, 4] : null,
    ['Top 10 rated on IMDb', by(x => x.v >= 40, rate, 10), true, 'top-i', 4],
    ['Most watched around the world', by(() => true, votes), false, 'top-v', 4],
    ['New since 2020', by(x => x.y >= 2020, votes), false, 'new-2020', 4],
    ['Still running', by(x => !x.e, votes), false, 'running', 4],
    ['Emmy winners', by(x => x.w.length, (a, b) => b.w.length - a.w.length || b.v - a.v, 40), false, 'top-w', 4],
    ['Limited series', by(x => x.m, votes), false, 'limited', 4],
    ...FK.map(f => [FAM[f][0], by(x => x.f === f, votes), false, 'fam:' + f, 4]),
    ['From Britain', by(x => x.c === 'UK', votes), false, 'uk', 4],
    ['From around the world', by(x => x.c !== 'US' && x.c !== 'UK', votes), false, 'intl', 4],
    ['Classic TV, before 1980', by(x => x.y < 1980, votes), false, 'classic', 4],
    ['Hidden gems: rated 8.3 or better, fewer ratings', by(x => x.i >= 8.3 && x.v < 60, rate), false, null, 4]
  ].filter(Boolean);
  $('shelves').innerHTML = shelves.map(([t, l, top, act, minLen]) => shelf(t, l, top, act, minLen)).join('');
  $('shelves').querySelectorAll('.poster.ph').forEach(p => { if (lazy) lazy.observe(p); else paintPoster(p, S[+p.dataset.sid]); });
}

/* ---------- show details ---------- */
const dlg = $('dlg');
let dlgShow = null;
$('dClose').onclick = () => dlg.close();
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
dlg.addEventListener('close', () => {
  dlgShow = null;
  if (location.hash.startsWith('#show/')) history.replaceState(null, '', '#' + (current || 'browse'));
});
function showRankBadges(s) {
  const out = [];
  if (s.v >= 8) {
    const r = S.filter(x => x.v >= 8 && (x.i > s.i || (x.i === s.i && x.v > s.v))).length + 1;
    if (r <= 100) out.push(`#${r} rated`);
  }
  const vr = S.filter(x => x.v > s.v).length + 1;
  if (vr <= 50) out.push(`#${vr} most rated`);
  const n1 = NO1.filter(r => r[1].toLowerCase() === s.t.toLowerCase());
  if (n1.length) out.push(`Nielsen #1 (${n1.length === 1 ? n1[0][0] : n1.length + ' seasons'})`);
  return out;
}
function openShow(s, updateHash) {
  dlgShow = s;
  const em = s.w.length ? s.w.map(w => ({D: 'Drama', C: 'Comedy', L: 'Limited'}[w[0]] + ' ' + w.slice(1))).join(', ') : '';
  const famLabel = FAM[s.f][0];
  const extraGenres = s.g.filter(g => g.toLowerCase() !== famLabel.toLowerCase());
  const badges = showRankBadges(s);
  $('dBody').innerHTML = `<div class="poster" id="dPoster"></div>
  <div>
   <h3 id="dTitle">${esc(s.t)}</h3>
   <p class="meta">${logo(s.ng, 1)}${esc(yrs(s))} · <button type="button" class="cast-net" data-jump-net="${esc(s.ng)}" style="font:inherit;color:inherit;background:none;border:0;padding:0;text-decoration:underline;text-decoration-color:var(--soft);cursor:pointer">${esc(s.n[0])}</button>${s.n.length > 1 ? ', ' + esc(s.n.slice(1).join(', ')) : ''} · ${esc(CN[s.c] || s.c)}${s.m ? ' · Limited series' : ''}</p>
   ${badges.length ? `<div class="badges">${badges.map(b => `<span class="rank-badge">${esc(b)}</span>`).join('')}</div>` : ''}
   <div class="chips"><button type="button" class="pill" data-jump-fam="${s.f}"><i class="dot" style="background:${FAM[s.f][1]}"></i> ${esc(famLabel)}</button>${extraGenres.map(g => `<button type="button" class="pill" data-jump-q="${esc(g)}">${esc(g)}</button>`).join('')}</div>
   <dl>
    <div><dt>IMDb rating</dt><dd>${s.i.toFixed(1)}</dd></div>
    <div><dt>IMDb ratings</dt><dd>~${fmtV(s.v)}</dd></div>
    <div><dt>Seasons</dt><dd>${s.S}</dd></div>
    <div><dt>Episodes</dt><dd>${s.E.toLocaleString()}${s.e ? '' : '+'}</dd></div>
    <div><dt>Ran</dt><dd>${s.e ? s.run + (s.run === 1 ? ' year' : ' years') : 'Still running'}</dd></div>
   </dl>
   ${em ? `<p><b>Top-series Emmys:</b> ${esc(em)}</p>` : ''}
   <p class="cast"><b>Created by</b> ${s.cr.map(p => `<button type="button" data-person="${esc(p)}">${esc(p)}</button>`).join(', ')}${s.a.length ? `<br><b>Starring</b> ${s.a.map(p => `<button type="button" data-person="${esc(p)}">${esc(p)}</button>`).join(', ')}` : ''}</p>
   ${setIn(s)}
   <p class="note" id="dSum"></p>
   <p id="dLink"></p>
   <div class="ctl" style="margin:12px 0">
    <button type="button" class="btn sm${isWL(s) ? ' saved' : ''}" id="dWL">${isWL(s) ? '★ On watchlist' : '☆ Watchlist'}</button>
    <button type="button" class="btn sm${isWD(s) ? ' watched' : ''}" id="dWD">${isWD(s) ? '✓ Watched' : 'Mark watched'}</button>
    <button type="button" class="btn sm" data-onmap="${s.id}">Find on map</button>
    ${s.pl && s.pl.length ? `<button type="button" class="btn sm" data-onplaces="${s.id}">See on Places</button>` : ''}
    <button type="button" class="btn sm" id="dShare">Copy link</button>
   </div>
   <h3 style="margin-top:12px">Similar shows</h3>
   <div class="chips">${s.sim.slice(0, 8).map(i => `<button type="button" class="pill" data-open="${i}">${esc(S[i].t)}</button>`).join('')}</div>
  </div>`;
  paintPoster($('dPoster'), s, 'hires');
  store.set('lastOpened', s.t);
  $('dWL').onclick = () => { toggleWL(s); openShow(s, false); };
  $('dWD').onclick = () => { toggleWD(s); openShow(s, false); };
  $('dShare').onclick = () => shareUrl('show/' + slugOf(s.t), s.t + ' — Prime Time', `${s.t} (${yrs(s)}, ${s.i.toFixed(1)} on IMDb)`);
  wiki(s).then(w => {
    if (!dlg.open || $('dTitle').textContent !== s.t) return;
    if (w.x) $('dSum').textContent = cleanExtract(w.x, 560);
    if (w.w) { const a = document.createElement('a'); a.href = 'https://en.wikipedia.org/wiki/' + encodeURIComponent(w.w.replace(/ /g, '_')); a.textContent = 'Read more on Wikipedia →'; a.rel = 'noopener'; a.target = '_blank'; $('dLink').replaceChildren(a); }
  });
  if (updateHash !== false) history.replaceState(null, '', '#show/' + slugOf(s.t));
  if (!dlg.open) dlg.showModal();
}
document.addEventListener('click', e => {
  const o = e.target.closest('[data-open]');
  if (o) { openShow(S[+o.dataset.open]); return; }
  const pp = e.target.closest('[data-person]');
  if (pp) { if (dlg.open) dlg.close(); PP.sel = pp.dataset.person; navigate('people/' + encodeURIComponent(pp.dataset.person)); window.scrollTo(0, 0); return; }
  const m = e.target.closest('[data-onmap]');
  if (m) { dlg.close(); MAP.focus = +m.dataset.onmap; MAP.pendingCenter = true; navigate('map'); return; }
  const pl = e.target.closest('[data-onplaces]');
  if (pl) {
    const s = S[+pl.dataset.onplaces];
    dlg.close();
    if (s && s.pl && s.pl.length) {
      const y0 = s.pl[0][2];
      const era = ERAS.find(x => x[0] !== 'all' && y0 >= x[2] && y0 <= x[3]) || ERAS[ERAS.length - 1];
      PLs.era = era[0]; PLs.year = null; PLs.reg = 'world'; PLs.fit = true;
      store.set('plEra', PLs.era); store.set('plReg', PLs.reg);
    }
    navigate('places');
    return;
  }
  const jf = e.target.closest('[data-jump-fam]');
  if (jf) {
    dlg.close();
    Object.assign(F, DEF_F, {fam: [jf.dataset.jumpFam]});
    store.set('filters', Object.assign({}, F, {q: ''}));
    renderFilters();
    navigate('top');
    return;
  }
  const jq = e.target.closest('[data-jump-q]');
  if (jq) {
    dlg.close();
    Object.assign(F, DEF_F, {fam: FK.slice(), q: jq.dataset.jumpQ});
    store.set('filters', Object.assign({}, F, {q: ''}));
    renderFilters();
    navigate('top');
    return;
  }
  const jn = e.target.closest('[data-jump-net]');
  if (jn) {
    dlg.close();
    netType = 'all'; netOpen = jn.dataset.jumpNet;
    navigate('networks/' + encodeURIComponent(jn.dataset.jumpNet));
  }
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.row[data-open]')) { e.preventDefault(); openShow(S[+e.target.dataset.open]); }
});

/* ---------- top shows ---------- */
const TOP = {
  i: ['IMDb rating', s => s.i, s => s.i.toFixed(1), s => '~' + fmtV(s.v) + ' ratings', s => s.v >= 8, t => `${t} is the best-rated show`],
  v: ['Most rated', s => s.v, s => '~' + fmtV(s.v), s => s.i.toFixed(1) + ' on IMDb', () => true, t => `${t} has the most IMDb ratings`],
  S: ['Most seasons', s => s.S + s.run / 1000, s => s.S + (s.S === 1 ? ' season' : ' seasons'), s => yrs(s), () => true, t => `${t} has run the most seasons`],
  E: ['Most episodes', s => s.E, s => s.E.toLocaleString(), s => s.S + ' seasons', () => true, t => `${t} has the most episodes`],
  w: ['Top-series Emmys', s => s.w.length + s.v / 1e6, s => String(s.w.length), s => s.w.map(w => w.slice(1)).join(', '), s => s.w.length > 0, t => `${t} won the most top-series Emmys`]
};
let topBy = store.get('topBy', 'i');
let topView = store.get('topView', 'list');
$('topBy').innerHTML = Object.keys(TOP).map(k => `<button type="button" data-k="${k}">${TOP[k][0]}</button>`).join('');
$('topBy').onclick = e => { const b = e.target.closest('button'); if (!b) return; topBy = b.dataset.k; store.set('topBy', topBy); drawTop(); };
$('topView').onclick = e => { const b = e.target.closest('button'); if (!b) return; topView = b.dataset.k; store.set('topView', topView); drawTop(); };
$('topN').onchange = drawTop;
function textMatch(s, q) {
  if (!q) return true;
  q = q.toLowerCase();
  return [s.t, s.n.join(' '), s.cr.join(' '), s.a.join(' '), s.k.join(' '), s.g.join(' '), CN[s.c] || ''].join(' | ').toLowerCase().includes(q);
}
function drawTop() {
  $('topBy').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === topBy));
  $('topView').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === topView));
  const [lab, val, fmt, sub, ok, title] = TOP[topBy];
  const all = S.filter(s => pass(s) && textMatch(s, F.q));
  const list = all.filter(ok).sort((a, b) => val(b) - val(a) || b.v - a.v);
  const n = +$('topN').value, shown = list.slice(0, n), max = shown.length ? val(shown[0]) : 1;
  const min = topBy === 'i' ? Math.min(...shown.map(val), 9) - .6 : 0;
  $('topTitle').textContent = shown.length ? title(shown[0].t) : 'No shows match';
  $('topNote').textContent = {
    i: 'IMDb user ratings, rounded, among shows with at least 8,000 ratings. Bars start at a common floor so close ratings are easier to tell apart.',
    v: 'How many people have rated each show on IMDb, roughly: the best measure of how widely watched a show is around the world.',
    S: 'Seasons aired as of late 2025. Ties go to the show that ran longer.',
    E: 'Episodes aired as of late 2025. Daily shows and long-running cartoons dominate; use the filters to narrow it down.',
    w: 'Wins for Outstanding Drama, Comedy or Limited Series at the Primetime Emmys.'
  }[topBy];
  const run = all.filter(s => !s.e).length;
  const avg = all.length ? all.reduce((a, s) => a + s.i, 0) / all.length : 0;
  const nets = {}; all.forEach(s => nets[s.ng] = (nets[s.ng] || 0) + 1);
  const topNet = Object.entries(nets).sort((a, b) => b[1] - a[1])[0];
  const emm = all.reduce((a, s) => a + s.w.length, 0);
  $('topFacts').innerHTML = `<div><b>${all.length}</b>${all.length === 1 ? 'show matches' : 'shows match'}</div><div><b>${avg.toFixed(1)}</b>average IMDb rating</div><div><b>${all.length ? Math.round(run / all.length * 100) : 0}%</b>still running</div><div><b>${topNet ? esc(topNet[0]) : '–'}</b>launched the most (${topNet ? topNet[1] : 0})</div><div><b>${emm}</b>${emm === 1 ? 'top-series Emmy' : 'top-series Emmys'}</div>`;
  $('topBoard').hidden = topView !== 'list';
  $('topGrid').hidden = topView !== 'grid';
  if (topView === 'grid') {
    $('topGrid').innerHTML = shown.length ? shown.map((s, i) => `<button type="button" class="pgrid-item" data-open="${s.id}" aria-label="#${i + 1} ${esc(s.t)} (${esc(fmt(s))})"><span class="pgrid-rk">#${i + 1}</span><div class="poster ph" data-sid="${s.id}"></div><b>${esc(s.t)}</b><small>${logo(s.ng, 1)}<span>${esc(fmt(s))} · ${esc(yrs(s))}</span></small></button>`).join('') : '<p class="empty">No shows match these filters.</p>';
    $('topGrid').querySelectorAll('.poster.ph').forEach(p => { if (lazy) lazy.observe(p); else paintPoster(p, S[+p.dataset.sid]); });
  } else {
    $('topBoard').innerHTML = shown.length ? shown.map((s, i) => {
      const marks = (isWL(s) ? '<span class="tag-mark wl" title="On watchlist">★</span>' : '') + (isWD(s) ? '<span class="tag-mark wd" title="Watched">✓</span>' : '');
      return `<li class="row" tabindex="0" data-open="${s.id}"><span class="rk">${i + 1}</span><span class="t"><span class="t-wrap">${rowThumb(s)}<span class="t-txt"><b>${esc(s.t)}${marks}</b><small>${logo(s.ng, 1)}${esc(yrs(s))} · ${esc(s.n[0])}</small></span></span></span><span class="bar"><i style="width:${Math.max(2, (val(s) - min) / (max - min || 1) * 100).toFixed(1)}%;background:${FAM[s.f][1]}"></i></span><span class="v">${esc(fmt(s))}<small>${esc(sub(s))}</small></span></li>`;
    }).join('') : '<li class="empty">No shows match these filters.</li>';
  }
}

/* ---------- by year ---------- */
let yrSel = store.get('year', 2008), yrShowAll = false;
function setYear(y) {
  yrSel = Math.max(1951, Math.min(NOW, y));
  yrShowAll = false;
  store.set('year', yrSel);
  if (current === 'by-year') history.replaceState(null, '', '#by-year/' + yrSel);
  drawYear();
}
function drawYear() {
  const dec = Math.floor(yrSel / 10) * 10;
  $('decades').innerHTML = [1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020].map(d => `<button type="button" data-d="${d}" aria-pressed="${d === dec}">${d}s</button>`).join('');
  $('yrPrev').disabled = yrSel <= 1951;
  $('yrNext').disabled = yrSel >= NOW;
  const years = []; for (let y = dec; y < dec + 10 && y <= NOW; y++) years.push(y);
  const cnt = years.map(y => S.filter(s => s.y === y).length), mx = Math.max(...cnt, 1);
  const cols = `repeat(${years.length},minmax(0,1fr))`;
  $('yrCols').style.gridTemplateColumns = $('yrTicks').style.gridTemplateColumns = cols;
  $('yrCols').innerHTML = years.map((y, i) => `<button type="button" data-y="${y}" aria-pressed="${y === yrSel}" aria-label="${y}: ${cnt[i]} ${cnt[i] === 1 ? 'premiere' : 'premieres'}" title="${y}: ${cnt[i]} premieres"><span class="cnt">${cnt[i] || ''}</span><b style="height:${cnt[i] ? Math.max(4, cnt[i] / mx * 84) : 2}%"></b></button>`).join('');
  $('yrTicks').innerHTML = years.map(y => `<span>${y === yrSel ? '<b>' + y + '</b>' : "'" + String(y).slice(2)}</span>`).join('');
  const list = S.filter(s => s.y === yrSel).sort((a, b) => b.v - a.v);
  $('yrTitle').textContent = list.length ? `${list[0].t} was ${yrSel}'s biggest premiere` : `No premieres from ${yrSel} on this site`;
  $('yrListTitle').textContent = `Shows that premiered in ${yrSel} (${list.length})`;
  const mv = list.length ? list[0].v : 1;
  const visible = yrShowAll ? list : list.slice(0, 15);
  $('yrBoard').innerHTML = visible.map((s, i) => `<li class="row" tabindex="0" data-open="${s.id}"><span class="rk">${i + 1}</span><span class="t"><span class="t-wrap">${rowThumb(s)}<span class="t-txt"><b>${esc(s.t)}</b><small>${logo(s.ng, 1)}${esc(yrs(s))} · ${esc(s.n[0])}</small></span></span></span><span class="bar"><i style="width:${Math.max(2, s.v / mv * 100).toFixed(1)}%;background:${FAM[s.f][1]}"></i></span><span class="v">~${fmtV(s.v)}<small>${s.i.toFixed(1)} on IMDb</small></span></li>`).join('') || '<li class="empty">Nothing yet.</li>';
  $('yrMore').innerHTML = list.length > 15 ? `<button type="button" class="btn sm" id="yrMoreBtn">${yrShowAll ? 'Show top 15' : `Show all ${list.length} premieres`}</button>` : '';
  if ($('yrMoreBtn')) $('yrMoreBtn').onclick = () => { yrShowAll = !yrShowAll; drawYear(); };
  const no1 = NO1.find(r => +r[0].slice(0, 4) === yrSel);
  const best = list.slice().sort((a, b) => b.i - a.i)[0];
  const ended = S.filter(s => s.e === yrSel).sort((a, b) => b.v - a.v);
  const m = no1 && byTitle.get(no1[1].toLowerCase());
  $('yrNo1').innerHTML = (no1 ? `<p class="note" style="margin:0">TV's #1 show, ${esc(no1[0])} season (Nielsen)</p><div class="big">${m ? `<a href="#show/${slugOf(m.t)}" data-open="${m.id}">${esc(no1[1])}</a>` : esc(no1[1])}</div><p class="note" style="margin-top:0">${esc(no1[2])}${no1[3] ? ` · ${no1[3]} household rating` : ''}</p>` : '<p class="note" style="margin:0">No Nielsen season on record for this year.</p>') +
    (best ? `<p class="note" style="margin:14px 0 0">Best-rated premiere</p><div class="big"><a href="#show/${slugOf(best.t)}" data-open="${best.id}">${esc(best.t)}</a></div><p class="note" style="margin-top:0">${best.i.toFixed(1)} on IMDb</p>` : '') +
    (ended.length ? `<p class="note" style="margin:14px 0 4px">Said goodbye in ${yrSel}</p><div class="chips">${ended.slice(0, 10).map(s => `<button type="button" class="pill" data-open="${s.id}">${esc(s.t)}</button>`).join('')}</div>` : '');
}
$('decades').onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = +b.dataset.d; const yrsIn = []; for (let y = d; y < d + 10 && y <= NOW; y++) yrsIn.push(y); const bestY = yrsIn.reduce((a, y) => S.filter(s => s.y === y).length >= S.filter(s => s.y === a).length ? y : a, yrsIn[0]); setYear(bestY); };
$('yrCols').onclick = e => { const b = e.target.closest('button'); if (!b) return; setYear(+b.dataset.y); };
$('yrPrev').onclick = () => setYear(yrSel - 1);
$('yrNext').onclick = () => setYear(yrSel + 1);

/* ---------- networks ---------- */
let netType = 'all', netOpen = null, no1Sel = -1;
$('netType').innerHTML = ['all', 'Broadcast', 'Cable', 'Premium', 'Streaming', 'Outside the US'].map(t => `<button type="button" data-t="${t}">${t === 'all' ? 'All' : t}</button>`).join('');
$('netType').onclick = e => { const b = e.target.closest('button'); if (!b) return; netType = b.dataset.t; drawNets(); };
$('netSort').onchange = drawNets;
$('netBoard').onclick = e => {
  const b = e.target.closest('.netrow');
  if (!b) return;
  netOpen = netOpen === b.dataset.n ? null : b.dataset.n;
  history.replaceState(null, '', netOpen ? '#networks/' + encodeURIComponent(netOpen) : '#networks');
  drawNets();
};
function showNo1Readout(idx) {
  no1Sel = idx;
  const r = NO1[idx];
  if (!r) return;
  $('no1Strip').querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', i === idx));
  const m = byTitle.get(r[1].toLowerCase());
  $('no1Readout').innerHTML = `<span><b>${esc(r[0])}:</b> ${m ? `<button type="button" class="pill" data-open="${m.id}">${esc(r[1])}</button>` : `<b>${esc(r[1])}</b>`} · ${esc(r[2])}</span><span style="color:var(--mut)">${r[3] ? `${r[3]} household rating` : 'Nielsen #1 overall'}</span>`;
}
function drawNets() {
  $('netType').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === netType));
  const g = {};
  S.forEach(s => { (g[s.ng] = g[s.ng] || []).push(s); });
  let rows = Object.entries(g).map(([n, l]) => ({n, l, t: l[0].nt, c: l.length, r: l.reduce((a, s) => a + s.i, 0) / l.length, w: l.reduce((a, s) => a + s.w.length, 0), v: l.reduce((a, s) => a + s.v, 0), top: l.slice().sort((a, b) => b.v - a.v)[0]}))
    .filter(x => x.c >= 2 && (netType === 'all' || x.t === netType));
  const k = $('netSort').value;
  if (k === 'r') rows = rows.filter(x => x.c >= 4);
  const key = {n: x => x.c + x.v / 1e7, r: x => x.r, w: x => x.w + x.c / 1e3, v: x => x.v}[k];
  const rawVal = {n: x => x.c, r: x => x.r, w: x => x.w, v: x => x.v}[k];
  rows.sort((a, b) => key(b) - key(a));
  const fmt = {n: x => String(x.c), r: x => x.r.toFixed(2), w: x => String(x.w), v: x => '~' + fmtV(x.v)}[k];
  const sub = {n: x => 'shows', r: x => x.c + ' shows', w: x => x.w === 1 ? 'Emmy' : 'Emmys', v: x => 'ratings'}[k];
  const mx = rows.length ? rawVal(rows[0]) : 1, mn = k === 'r' ? Math.min(...rows.map(rawVal)) - .3 : 0;
  const lead = rows[0];
  $('netTitle').textContent = lead ? {n: `${lead.n} launched the most shows here`, r: `${lead.n} has the best average rating`, w: `${lead.n} has won the most top-series Emmys`, v: `${lead.n}'s shows have the most IMDb ratings`}[k] : 'No networks';
  $('netBoard').innerHTML = rows.map((x, i) => {
    const rv = rawVal(x);
    const pct = rv <= 0 ? 0 : Math.max(2, (rv - mn) / (mx - mn || 1) * 100);
    return `<button type="button" class="netrow" data-n="${esc(x.n)}" aria-expanded="${netOpen === x.n}"><span class="rk">${i + 1}</span>${logo(x.n)}<span class="t"><b>${esc(x.n)}</b><small>${esc(x.t)} · biggest: ${esc(x.top.t)}</small></span><span class="bar"><i style="width:${pct.toFixed(1)}%"></i></span><span class="v">${fmt(x)}<small>${sub(x)}</small></span></button>` +
      (netOpen === x.n ? `<div class="netshows">${x.l.slice().sort((a, b) => b.v - a.v).map(s => `<button type="button" class="pill" data-open="${s.id}">${esc(s.t)} <span style="color:var(--mut)">${s.y}</span></button>`).join('')}</div>` : '');
  }).join('') || '<p class="empty">No networks of this type.</p>';
  const NC = {NBC: '#e9a400', CBS: '#3b6fd8', ABC: '#1fa36a', FOX: '#d64545'};
  $('no1Strip').innerHTML = NO1.map((r, i) => `<button type="button" data-n1="${i}" aria-pressed="${i === no1Sel}" style="background:${NC[r[2]] || '#8b8b98'}" title="${esc(r[0])}: ${esc(r[1])} (${esc(r[2])})" aria-label="${esc(r[0])}: ${esc(r[1])}, ${esc(r[2])}"></button>`).join('');
  if (no1Sel >= 0 && NO1[no1Sel]) showNo1Readout(no1Sel);
  else if (NO1.length) showNo1Readout(NO1.length - 1);
  const cnt = {}; NO1.forEach(r => cnt[r[2]] = (cnt[r[2]] || 0) + 1);
  $('no1Legend').innerHTML = Object.entries(cnt).sort((a, b) => b[1] - a[1]).map(([n, c]) => `<span><i class="dot" style="background:${NC[n] || '#8b8b98'}"></i>${esc(n)} ${c}</span>`).join('');
}
$('no1Strip').addEventListener('click', e => { const b = e.target.closest('[data-n1]'); if (b) showNo1Readout(+b.dataset.n1); });
$('no1Strip').addEventListener('pointerover', e => { const b = e.target.closest('[data-n1]'); if (b && e.pointerType === 'mouse') showNo1Readout(+b.dataset.n1); });

/* ---------- map ---------- */
const MAP = {by: store.get('mapBy', 'sim'), k: 1, ox: 0, oy: 0, focus: null, hover: null, pts: [], groups: [], labels: [], anim: 0, fitted: false, pendingCenter: false};
const MB = [['sim', 'Similar shows'], ['f', 'Genre'], ['ng', 'Network'], ['dec', 'Decade'], ['c', 'Country'], ['cr', 'Creator']];
$('mapBy').innerHTML = MB.map(([k, l]) => `<button type="button" data-k="${k}">${l}</button>`).join('');
$('mapBy').onclick = e => { const b = e.target.closest('button'); if (!b) return; MAP.by = b.dataset.k; store.set('mapBy', MAP.by); MAP.fitted = false; drawMap(); };
$('mapClearFocus').onclick = () => { MAP.focus = null; $('mapFind').value = ''; $('mapClearFocus').hidden = true; renderMapNeighbors(); requestAnimationFrame(paintMap); };
function renderMapNeighbors() {
  const box = $('mapNeighbors');
  const s = MAP.focus != null ? S[MAP.focus] : null;
  if (!s) { box.hidden = true; box.innerHTML = ''; return; }
  box.hidden = false;
  box.innerHTML = `<div class="map-nb-hd">
    <h3>Nearest to ${esc(s.t)}</h3>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
     <button type="button" class="btn sm pri" data-open="${s.id}">More info</button>
     <button type="button" class="btn sm" id="mapNbClr">Clear</button>
    </div>
   </div>
   <div class="map-nb-row">${s.sim.slice(0, 8).map(id => {
     const n = S[id], u = posterUrl(n, false);
     return `<button type="button" class="map-nb-card" data-maphop="${n.id}" title="Hop to ${esc(n.t)} on the map">${u ? `<img src="${esc(u)}" alt="" loading="lazy">` : ''}<b title="${esc(n.t)}">${esc(n.t)}</b><small>${n.i.toFixed(1)} · ${esc(n.n[0])}</small></button>`;
   }).join('')}</div>`;
  $('mapNbClr').onclick = () => $('mapClearFocus').click();
}
$('mapNeighbors').addEventListener('click', e => {
  const h = e.target.closest('[data-maphop]');
  if (!h) return;
  const s = S[+h.dataset.maphop];
  if (!s) return;
  if (!pass(s)) { Object.assign(F, DEF_F, {fam: FK.slice()}); renderFilters(); }
  MAP.focus = s.id; MAP.pendingCenter = true; drawMap();
});
const cv = $('mapCv'), ctx = cv.getContext('2d');
function gkey(s, m) {
  if (m === 'f') return FAM[s.f][0];
  if (m === 'ng') return s.ng;
  if (m === 'dec') return Math.floor(s.y / 10) * 10 + 's';
  if (m === 'c') return CN[s.c] || s.c;
  if (m === 'cr') return s.cr[0];
  return null;
}
function layout() {
  const vis = S.filter(pass);
  const T = new Map();
  MAP.groups = [];
  if (MAP.by === 'sim') {
    vis.forEach(s => T.set(s.id, [s.x * 1000, s.yy * 1000]));
  } else {
    const g = new Map();
    vis.forEach(s => { const k = gkey(s, MAP.by); if (!g.has(k)) g.set(k, []); g.get(k).push(s); });
    let groups = [...g.entries()];
    if (MAP.by === 'cr') groups = groups.filter(([, l]) => l.length >= 2);
    if (MAP.by === 'ng' || MAP.by === 'c') {
      const small = groups.filter(([, l]) => l.length < 3), big = groups.filter(([, l]) => l.length >= 3);
      if (small.length) big.push([MAP.by === 'ng' ? 'Other networks' : 'Other countries', small.flatMap(([, l]) => l)]);
      groups = big;
    }
    if (MAP.by === 'dec') groups.sort((a, b) => parseInt(a[0]) - parseInt(b[0]));
    else groups.sort((a, b) => b[1].length - a[1].length);
    const u = 14, total = groups.reduce((a, [, l]) => a + l.length, 0);
    const W = Math.max(500, Math.sqrt(total) * u * 2.6);
    let x = 0, y = 0, rowH = 0;
    for (const [name, l] of groups) {
      l.sort((a, b) => b.v - a.v);
      const R = u * Math.sqrt(l.length) * 0.62 + u;
      const D = R * 2 + 40;
      if (x + D > W && x > 0) { x = 0; y += rowH; rowH = 0; }
      const cx = x + D / 2, cy = y + D / 2 + 18;
      l.forEach((s, i) => { const r = u * 0.62 * Math.sqrt(i + 0.5), a = i * 2.39996; T.set(s.id, [cx + r * Math.cos(a), cy + r * Math.sin(a)]); });
      MAP.groups.push({name, n: l.length, x: cx, y: cy - R - 8});
      x += D; rowH = Math.max(rowH, D + 22);
    }
  }
  const t0 = performance.now(), from = new Map(MAP.pts.map(p => [p.s.id, [p.x, p.y]]));
  MAP.pts = vis.filter(s => T.has(s.id)).map(s => { const [tx, ty] = T.get(s.id), f = from.get(s.id) || [tx, ty]; return {s, fx: f[0], fy: f[1], tx, ty, x: f[0], y: f[1]}; });
  MAP.t0 = t0;
  $('mapCount').textContent = `${MAP.pts.length} of ${S.length} shows`;
  computeLabels();
}
function computeLabels() {
  MAP.labels = [];
  if (MAP.by !== 'sim') return;
  const tok = new Map();
  for (const p of MAP.pts) for (const t of p.s.g.concat(p.s.k)) { const k = t.toLowerCase(); if (!tok.has(k)) tok.set(k, {t, l: []}); tok.get(k).l.push(p); }
  const out = [];
  for (const {t, l} of tok.values()) {
    if (l.length < 6) continue;
    const mx = l.reduce((a, p) => a + p.tx, 0) / l.length, my = l.reduce((a, p) => a + p.ty, 0) / l.length;
    const sp = Math.sqrt(l.reduce((a, p) => a + (p.tx - mx) ** 2 + (p.ty - my) ** 2, 0) / l.length);
    if (sp > 120) continue;
    out.push({t, x: mx, y: my, n: l.length, score: l.length / (sp + 30)});
  }
  out.sort((a, b) => b.score - a.score);
  MAP.labels = out.slice(0, 40);
}
function resizeCv(c) {
  const r = c.getBoundingClientRect(), d = window.devicePixelRatio || 1;
  if (c.width !== Math.round(r.width * d) || c.height !== Math.round(r.height * d)) { c.width = Math.round(r.width * d); c.height = Math.round(r.height * d); }
  return [r.width, r.height, d];
}
function fit() {
  const [w, h] = resizeCv(cv);
  if (!MAP.pts.length) return;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of MAP.pts) { x0 = Math.min(x0, p.tx); y0 = Math.min(y0, p.ty - 14); x1 = Math.max(x1, p.tx); y1 = Math.max(y1, p.ty); }
  for (const g of MAP.groups) { y0 = Math.min(y0, g.y - 10); }
  const pad = 40;
  MAP.k = Math.min((w - pad * 2) / (x1 - x0 || 1), (h - pad * 2) / (y1 - y0 || 1));
  MAP.k0 = MAP.k;
  MAP.ox = w / 2 - (x0 + x1) / 2 * MAP.k; MAP.oy = h / 2 - (y0 + y1) / 2 * MAP.k;
}
const rad = s => (1.8 + Math.sqrt(s.v) / 8) * Math.min(2.4, Math.max(.8, Math.sqrt(MAP.k / (MAP.k0 || 1))));
function paintMap() {
  if (current !== 'map') return;
  const [w, h, d] = resizeCv(cv);
  const now = performance.now(), p = Math.min(1, (now - MAP.t0) / 650), e = 1 - (1 - p) ** 3;
  for (const q of MAP.pts) { q.x = q.fx + (q.tx - q.fx) * e; q.y = q.fy + (q.ty - q.fy) * e; }
  ctx.setTransform(d, 0, 0, d, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const ink = cssColor('--ink'), bg = cssColor('--bg'), deep = cssColor('--deep');
  const X = x => x * MAP.k + MAP.ox, Y = y => y * MAP.k + MAP.oy;
  const focusPt = MAP.focus != null ? MAP.pts.find(q => q.s.id === MAP.focus) : null;
  const focusSim = focusPt ? new Set(focusPt.s.sim) : null;
  $('mapClearFocus').hidden = !focusPt;
  if (focusPt && p >= 1) {
    ctx.save();
    ctx.strokeStyle = deep;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 1.6;
    const fx = X(focusPt.x), fy = Y(focusPt.y);
    for (const q of MAP.pts) {
      if (!focusSim.has(q.s.id)) continue;
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(X(q.x), Y(q.y)); ctx.stroke();
    }
    ctx.restore();
  }
  const pts = MAP.pts.slice().sort((a, b) => a.s.v - b.s.v);
  for (const q of pts) {
    const r = rad(q.s), x = X(q.x), y = Y(q.y);
    if (x < -20 || y < -20 || x > w + 20 || y > h + 20) continue;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7);
    ctx.fillStyle = FAM[q.s.f][1];
    ctx.globalAlpha = focusPt ? (q.s.id === focusPt.s.id || focusSim.has(q.s.id) ? 1 : .28) : .9;
    ctx.fill();
    ctx.globalAlpha = 1; ctx.lineWidth = focusSim && focusSim.has(q.s.id) ? 1.8 : .8; ctx.strokeStyle = focusSim && focusSim.has(q.s.id) ? deep : bg; ctx.stroke();
  }
  const taken = [];
  const put = (txt, x, y, font, weight, col) => {
    ctx.font = `${weight} ${font}px Figtree,system-ui,sans-serif`;
    const tw = ctx.measureText(txt).width, box = [x - tw / 2 - 2, y - font, x + tw / 2 + 2, y + 4];
    if (box[0] < 0 || box[2] > w || box[1] < 0 || box[3] > h) return false;
    if (taken.some(b => !(box[2] < b[0] || box[0] > b[2] || box[3] < b[1] || box[1] > b[3]))) return false;
    taken.push(box);
    ctx.lineWidth = 3.5; ctx.strokeStyle = bg; ctx.lineJoin = 'round'; ctx.strokeText(txt, x - tw / 2, y);
    ctx.fillStyle = col || ink; ctx.fillText(txt, x - tw / 2, y); return true;
  };
  if (focusPt) {
    const x = X(focusPt.x), y = Y(focusPt.y), r = rad(focusPt.s) + 5;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.lineWidth = 3; ctx.strokeStyle = '#ffd400'; ctx.stroke();
    put(focusPt.s.t, x, y - r - 4, 16, 800);
    if (p >= 1) {
      for (const q of MAP.pts) {
        if (!focusSim.has(q.s.id)) continue;
        put(q.s.t, X(q.x), Y(q.y) - rad(q.s) - 3, 12.5, 700, deep);
      }
    }
  }
  for (const g of MAP.groups) put(`${g.name} (${g.n})`, X(g.x), Y(g.y), 15, 800);
  if (p >= 1) for (const l of MAP.labels) put(l.t, X(l.x), Y(l.y), 16, 800);
  const big = MAP.pts.slice().sort((a, b) => b.s.v - a.s.v);
  const lim = Math.round(18 * Math.max(1, MAP.k / (MAP.k0 || 1)) ** 1.5);
  let n = 0;
  if (p >= 1) for (const q of big) { if (n >= lim) break; const x = X(q.x), y = Y(q.y); if (x < 0 || x > w || y < 0 || y > h) continue; if (put(q.s.t, x, y - rad(q.s) - 3, 12.5, 600)) n++; }
  if (p < 1) requestAnimationFrame(paintMap);
}
function drawMap() {
  $('mapBy').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === MAP.by));
  layout();
  if (!MAP.fitted) { fit(); MAP.fitted = true; }
  if (MAP.pendingCenter && MAP.focus != null) {
    const q = MAP.pts.find(q => q.s.id === MAP.focus);
    const [w, h] = resizeCv(cv);
    if (q) { MAP.k = Math.max(MAP.k, (MAP.k0 || MAP.k) * 3); MAP.ox = w / 2 - q.tx * MAP.k; MAP.oy = h / 2 - q.ty * MAP.k; }
    MAP.pendingCenter = false;
  }
  requestAnimationFrame(paintMap);
  renderMapNeighbors();
}
function hit(mx, my) {
  let best = null, bd = 1e9;
  for (const q of MAP.pts) {
    const x = q.x * MAP.k + MAP.ox, y = q.y * MAP.k + MAP.oy, d = Math.hypot(x - mx, y - my);
    if (d < rad(q.s) + 4 && d < bd) { bd = d; best = q; }
  }
  return best;
}
{
  let drag = null, moved = false;
  const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const pointers = new Map();
  for (const t of ['touchstart', 'touchmove']) cv.addEventListener(t, e => { if (e.touches.length > 1) e.preventDefault(); }, {passive: false});
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pointers.set(e.pointerId, pos(e)); drag = {p: pos(e), ox: MAP.ox, oy: MAP.oy}; moved = false; });
  cv.addEventListener('pointermove', e => {
    const m = pos(e);
    if (pointers.has(e.pointerId) && pointers.size === 2) {
      const prev = [...pointers.values()];
      pointers.set(e.pointerId, m);
      const now = [...pointers.values()];
      const d0 = Math.hypot(prev[0][0] - prev[1][0], prev[0][1] - prev[1][1]), d1 = Math.hypot(now[0][0] - now[1][0], now[0][1] - now[1][1]);
      MAP.ox += (now[0][0] + now[1][0] - prev[0][0] - prev[1][0]) / 2; MAP.oy += (now[0][1] + now[1][1] - prev[0][1] - prev[1][1]) / 2;
      if (d0 > 0) zoomAt((now[0][0] + now[1][0]) / 2, (now[0][1] + now[1][1]) / 2, d1 / d0);
      moved = true; return;
    }
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, m);
    if (drag) {
      const dx = m[0] - drag.p[0], dy = m[1] - drag.p[1];
      if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
      if (moved) { MAP.ox = drag.ox + dx; MAP.oy = drag.oy + dy; requestAnimationFrame(paintMap); }
      return;
    }
    const q = hit(...m), tip = $('mapTip');
    cv.style.cursor = q ? 'pointer' : 'grab';
    if (q) { tip.style.display = 'block'; tip.innerHTML = tipCard(q.s, `${logo(q.s.ng, 1)}${esc(yrs(q.s))} · ${q.s.i.toFixed(1)} on IMDb`); tip.style.left = Math.min(m[0] + 14, cv.clientWidth - 295) + 'px'; tip.style.top = Math.min(m[1] + 14, cv.clientHeight - 85) + 'px'; }
    else tip.style.display = 'none';
  });
  const end = e => {
    if (e.type === 'pointercancel' && drag && pointers.size === 1) { MAP.ox = drag.ox; MAP.oy = drag.oy; requestAnimationFrame(paintMap); }
    pointers.delete(e.pointerId);
    if (e.type === 'pointerup' && drag && !moved && pointers.size === 0) { const q = hit(...pos(e)); if (q) { MAP.focus = q.s.id; renderMapNeighbors(); requestAnimationFrame(paintMap); openShow(q.s); } }
    if (pointers.size === 0) drag = null;
    else if (drag) drag = {p: [...pointers.values()][0], ox: MAP.ox, oy: MAP.oy};
  };
  cv.addEventListener('pointerup', end);
  cv.addEventListener('pointercancel', end);
  cv.addEventListener('pointerleave', () => { $('mapTip').style.display = 'none'; });
  cv.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = pos(e); zoomAt(x, y, Math.exp(-e.deltaY * 0.0015)); }, {passive: false});
}
function zoomAt(x, y, f) {
  const k = Math.max((MAP.k0 || 1) * 0.5, Math.min((MAP.k0 || 1) * 40, MAP.k * f));
  f = k / MAP.k;
  MAP.ox = x - (x - MAP.ox) * f; MAP.oy = y - (y - MAP.oy) * f; MAP.k = k;
  requestAnimationFrame(paintMap);
}
$('zIn').onclick = () => zoomAt(cv.clientWidth / 2, cv.clientHeight / 2, 1.6);
$('zOut').onclick = () => zoomAt(cv.clientWidth / 2, cv.clientHeight / 2, 1 / 1.6);
$('zFit').onclick = () => { MAP.focus = null; $('mapFind').value = ''; fit(); renderMapNeighbors(); requestAnimationFrame(paintMap); };
$('mapFind').addEventListener('change', e => {
  const s = byTitle.get(e.target.value.trim().toLowerCase());
  if (!s) return;
  if (!pass(s)) { Object.assign(F, DEF_F, {fam: FK.slice()}); renderFilters(); }
  MAP.focus = s.id; MAP.pendingCenter = true; drawMap();
});
new ResizeObserver(() => { if (current === 'places') requestAnimationFrame(paintPlaces); if (current === 'map') requestAnimationFrame(paintMap); if (current === 'timeline') drawTL(); }).observe($('main'));

/* ---------- timeline ---------- */
const tcv = $('tlCv'), tctx = tcv.getContext('2d');
const TL_ERAS = [
  ['all', 'All (1950–2025)', 1950, NOW],
  ['classic', '1950–1989', 1950, 1989],
  ['90s', '1990–2009', 1990, 2009],
  ['peak', '2000–2025', 2000, NOW],
  ['recent', '2015–2025', 2015, NOW]
];
const TL = {
  bars: [],
  mode: store.get('tlMode', 'list'),
  era: store.get('tlEra', 'all'),
  sort: store.get('tlSort', 'run'),
  group: store.get('tlGroup', 'none'),
  q: '',
  pinYear: null,
  pinOnly: false,
  limit: 60
};
const probe = document.createElement('span');
probe.hidden = true; document.body.append(probe);
const cssColor = v => { probe.style.color = `var(${v})`; probe.hidden = false; const c = getComputedStyle(probe).color; probe.hidden = true; return c; };

$('tlEra').innerHTML = TL_ERAS.map(([k, l]) => `<button type="button" data-k="${k}">${l}</button>`).join('');
$('tlSort').value = TL.sort;
$('tlGroup').value = TL.group;
$('tlN').value = store.get('tlN', '150');

$('tlMode').onclick = e => { const b = e.target.closest('button'); if (!b) return; TL.mode = b.dataset.k; store.set('tlMode', TL.mode); drawTL(); };
$('tlEra').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  TL.era = b.dataset.k; store.set('tlEra', TL.era);
  const [, , y0, y1] = TL_ERAS.find(x => x[0] === TL.era) || TL_ERAS[0];
  if (TL.pinYear != null && (TL.pinYear < y0 || TL.pinYear > y1)) { TL.pinYear = null; TL.pinOnly = false; }
  TL.limit = 60;
  drawTL();
};
$('tlSort').onchange = () => { TL.sort = $('tlSort').value; store.set('tlSort', TL.sort); TL.limit = 60; drawTL(); };
$('tlGroup').onchange = () => { TL.group = $('tlGroup').value; store.set('tlGroup', TL.group); TL.limit = 60; drawTL(); };
$('tlFind').addEventListener('input', () => { TL.q = $('tlFind').value.trim(); TL.limit = 60; drawTL(); });
$('tlN').onchange = () => { store.set('tlN', $('tlN').value); drawTL(); };

function tlPinSet(yr) {
  if (TL.pinYear === yr) { TL.pinYear = null; TL.pinOnly = false; }
  else { TL.pinYear = yr; }
  if (current === 'timeline') history.replaceState(null, '', TL.pinYear ? '#timeline/' + TL.pinYear : '#timeline');
  drawTL();
}
function tlTicksFor(Y0, Y1) {
  const span = Y1 - Y0;
  const narrow = window.innerWidth <= 680;
  const step = narrow
    ? (span <= 15 ? 5 : span <= 35 ? 10 : 20)
    : (span <= 15 ? 2 : span <= 35 ? 5 : 10);
  const ticks = [Y0];
  let y = Math.ceil(Y0 / step) * step;
  if (y === Y0) y += step;
  for (; y < Y1; y += step) {
    if (y - Y0 >= step * 0.72 && Y1 - y >= step * 0.72) ticks.push(y);
  }
  ticks.push(Y1);
  return ticks;
}
function tlRowHTML(s, Y0, Y1, ticks, pinPct) {
  const span = (Y1 + 1) - Y0;
  const endY = s.e || NOW;
  const clipL = s.y < Y0, clipR = endY > Y1;
  const x0 = Math.max(Y0, s.y);
  const x1 = Math.min(Y1 + 1, endY + 1);
  const left = ((x0 - Y0) / span * 100);
  const width = Math.max(0.8, ((x1 - x0) / span * 100));
  const onAir = TL.pinYear != null && s.y <= TL.pinYear && endY >= TL.pinYear;
  const cls = TL.pinYear != null ? (onAir ? ' hit' : ' dim') : '';
  const thumb = posterUrl(s, false);
  const durTxt = `${s.run} ${s.run === 1 ? 'yr' : 'yrs'}${s.e ? '' : ' · running'}`;
  const barCls = `tl-bar${!s.e && !clipR ? ' live' : ''}${clipL ? ' clip-l' : ''}${clipR ? ' clip-r' : ''}`;
  const rightEdge = left + width;
  let durHtml = '';
  if (rightEdge < 80) {
    durHtml = `<span class="tl-dur" style="left:calc(${rightEdge.toFixed(2)}% + 8px)">${durTxt}</span>`;
  } else if (width > 24) {
    durHtml = `<span class="tl-dur inside" style="left:calc(${left.toFixed(2)}% + 8px)">${durTxt}</span>`;
  } else {
    durHtml = `<span class="tl-dur" style="right:calc(${(100 - left).toFixed(2)}% + 8px)">${durTxt}</span>`;
  }
  const grids = ticks.map(t => `<span class="tl-grid" style="left:${((t - Y0) / span * 100).toFixed(2)}%"></span>`).join('');
  const pinLine = pinPct != null ? `<span class="tl-pinline" style="left:${pinPct.toFixed(2)}%"></span>` : '';
  return `<div class="tl-row${cls}" role="button" tabindex="0" data-open="${s.id}">
   <div class="tl-info">
    ${thumb ? `<img class="tl-thumb" src="${esc(thumb)}" alt="" loading="lazy">` : `<span class="tl-thumb" style="${artVars(s)}"></span>`}
    <div class="tl-meta">
     <b>${esc(s.t)}</b>
     <small>${logo(s.ng, 1)}${esc(yrs(s))} · ${s.i.toFixed(1)} · ${s.S}S</small>
    </div>
   </div>
   <div class="tl-track">
    ${grids}${pinLine}
    <span class="${barCls}" style="left:${left.toFixed(2)}%;width:${width.toFixed(2)}%;background:${FAM[s.f][1]}" title="${esc(s.t)} (${esc(yrs(s))}, ${s.S} seasons, ${s.E.toLocaleString()} episodes)"></span>
    ${durHtml}
   </div>
  </div>`;
}

function drawTL() {
  if (current !== 'timeline') return;
  $('tlMode').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === TL.mode));
  $('tlEra').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === TL.era));
  $('tlListCtls').hidden = TL.mode !== 'list';
  $('tlCompactCtls').hidden = TL.mode !== 'compact';
  $('tlListWrap').hidden = TL.mode !== 'list';
  $('tlMore').hidden = TL.mode !== 'list';
  $('tlStage').hidden = TL.mode !== 'compact';

  const [, , Y0, Y1] = TL_ERAS.find(x => x[0] === TL.era) || TL_ERAS[0];
  const base = S.filter(s => pass(s) && s.y <= Y1 && (s.e || NOW) >= Y0 && (!TL.q || textMatch(s, TL.q)));

  // Activity histogram (shows on air each year in [Y0, Y1])
  const years = [];
  for (let y = Y0; y <= Y1; y++) years.push(y);
  const counts = years.map(y => base.filter(s => s.y <= y && (s.e || NOW) >= y).length);
  const maxC = Math.max(...counts, 1);
  let peakY = Y0, peakC = 0;
  counts.forEach((c, i) => { if (c >= peakC) { peakC = c; peakY = years[i]; } });

  // Facts strip
  const longest = base.slice().sort((a, b) => b.run - a.run || b.E - a.E)[0];
  const runs = base.map(s => s.run).sort((a, b) => a - b);
  const med = runs.length ? runs[Math.floor(runs.length / 2)] : 0;
  const liveCnt = base.filter(s => !s.e).length;
  $('tlTitle').textContent = TL.pinYear
    ? `${counts[TL.pinYear - Y0] || 0} shows were on the air in ${TL.pinYear}`
    : (longest ? `${longest.t} ran the longest (${longest.run} years)` : 'No shows match');
  $('tlFacts').innerHTML = `<div><b>${base.length}</b>${base.length === 1 ? 'show in view' : 'shows in view'}</div>` +
    `<div><b>${longest ? `<button type="button" style="font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;text-decoration:underline;text-decoration-color:var(--soft)" data-open="${longest.id}">${esc(longest.t)}</button>` : '–'}</b>longest run${longest ? ` (${longest.run} yrs)` : ''}</div>` +
    `<div><b>${med} ${med === 1 ? 'yr' : 'yrs'}</b>median run length</div>` +
    `<div><b>${liveCnt}</b>still running</div>` +
    `<div><b>${peakC ? `<button type="button" style="font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;text-decoration:underline;text-decoration-color:var(--soft)" data-tlpin="${peakY}">${peakY}</button>` : '–'}</b>busiest year (${peakC} on air)</div>`;

  // Render histogram
  $('tlHist').style.gridTemplateColumns = `repeat(${years.length}, minmax(0, 1fr))`;
  $('tlHist').innerHTML = years.map((y, i) => `<button type="button" data-tly="${y}" aria-pressed="${TL.pinYear === y}" title="${y}: ${counts[i]} shows on air" aria-label="${y}: ${counts[i]} shows on air"><i style="height:${counts[i] ? Math.max(5, counts[i] / maxC * 100) : 2}%"></i></button>`).join('');
  const hTicks = tlTicksFor(Y0, Y1);
  $('tlHistTicks').innerHTML = hTicks.map(t => `<span style="left:${((t - Y0) / ((Y1 - Y0) || 1) * 100).toFixed(2)}%">${t}</span>`).join('');

  // Pin banner
  const renderPinBar = hoverY => {
    const y = hoverY != null ? hoverY : TL.pinYear;
    if (y != null) {
      const c = counts[y - Y0] || 0;
      const isPin = hoverY == null;
      $('tlPinBar').innerHTML = `<b>${y}: ${c} ${c === 1 ? 'show' : 'shows'} on air</b>` +
        (isPin ? `<button type="button" class="btn sm" id="tlPinOnly" aria-pressed="${TL.pinOnly}">Only ${y}</button><button type="button" class="btn sm" id="tlPinClr">Clear</button>` : '<span style="color:var(--mut)">Click bar to pin</span>');
      if (isPin) {
        $('tlPinOnly').onclick = () => { TL.pinOnly = !TL.pinOnly; TL.limit = 60; drawTL(); };
        $('tlPinClr').onclick = () => { TL.pinYear = null; TL.pinOnly = false; history.replaceState(null, '', '#timeline'); drawTL(); };
      }
    } else {
      $('tlPinBar').innerHTML = '<span style="color:var(--mut)">Click any year to compare what aired together</span>';
    }
  };
  renderPinBar(null);
  $('tlHist').onpointerover = e => { const b = e.target.closest('[data-tly]'); if (b && e.pointerType === 'mouse' && TL.pinYear == null) renderPinBar(+b.dataset.tly); };
  $('tlHist').onpointerleave = () => { if (TL.pinYear == null) renderPinBar(null); };

  const activeList = (TL.pinYear != null && TL.pinOnly)
    ? base.filter(s => s.y <= TL.pinYear && (s.e || NOW) >= TL.pinYear)
    : base;

  if (TL.mode === 'list') {
    const cmp = {
      run: (a, b) => b.run - a.run || b.E - a.E || b.v - a.v,
      v: (a, b) => b.v - a.v,
      i: (a, b) => b.i - a.i || b.v - a.v,
      y: (a, b) => a.y - b.y || b.run - a.run,
      yn: (a, b) => b.y - a.y || b.v - a.v
    }[TL.sort];
    const sorted = activeList.slice().sort(cmp);
    const span = (Y1 + 1) - Y0;
    const pinPct = TL.pinYear != null ? ((TL.pinYear - Y0 + 0.5) / span * 100) : null;
    const ticks = tlTicksFor(Y0, Y1);
    const axisHTML = `<div class="tl-axis">
      <div class="tl-axis-l"><span>Show</span><span style="font-weight:500;color:var(--mut)">${sorted.length}</span></div>
      <div class="tl-axis-r">
       ${ticks.map((t, idx) => `<span class="${idx === ticks.length - 1 ? 'end' : ''}" style="left:${((t - Y0) / span * 100).toFixed(2)}%">${t}</span>`).join('')}
       ${pinPct != null ? `<span class="pin-tag" style="left:${pinPct.toFixed(2)}%">${TL.pinYear}</span>` : ''}
      </div>
     </div>`;
    if (!sorted.length) {
      $('tlListWrap').innerHTML = axisHTML + '<p class="empty" style="padding:20px 16px">No shows match these filters.</p>';
      $('tlMore').innerHTML = '';
      return;
    }
    const shown = sorted.slice(0, TL.limit);
    let bodyHTML = '';
    if (TL.group === 'none') {
      bodyHTML = shown.map(s => tlRowHTML(s, Y0, Y1, ticks, pinPct)).join('');
    } else {
      const gMap = new Map();
      for (const s of shown) {
        const gk = TL.group === 'f' ? FAM[s.f][0] : TL.group === 'ng' ? s.ng : (Math.floor(s.y / 10) * 10 + 's');
        if (!gMap.has(gk)) gMap.set(gk, []);
        gMap.get(gk).push(s);
      }
      const entries = [...gMap.entries()];
      if (TL.group === 'dec') entries.sort((a, b) => parseInt(a[0]) - parseInt(b[0]));
      else entries.sort((a, b) => b[1].length - a[1].length);
      bodyHTML = entries.map(([name, list]) => `<div class="tl-group-hd"><span>${esc(name)}</span><small>${list.length} ${list.length === 1 ? 'show' : 'shows'}</small></div>` + list.map(s => tlRowHTML(s, Y0, Y1, ticks, pinPct)).join('')).join('');
    }
    $('tlListWrap').innerHTML = axisHTML + bodyHTML;
    $('tlMore').innerHTML = sorted.length > shown.length
      ? `<div class="ctl" style="margin:0"><button type="button" class="btn sm" id="tlLoadMore">Show 60 more (${sorted.length - shown.length} left)</button><button type="button" class="btn sm" id="tlLoadAll">Show all ${sorted.length}</button></div>`
      : '';
    if ($('tlLoadMore')) $('tlLoadMore').onclick = () => { TL.limit += 60; drawTL(); };
    if ($('tlLoadAll')) $('tlLoadAll').onclick = () => { TL.limit = sorted.length; drawTL(); };
    return;
  }

  // Compact swimlanes canvas mode
  const stageW = $('tlStage').clientWidth;
  const W = Math.max(stageW, 680);
  const vis = activeList.slice().sort((a, b) => b.v - a.v).slice(0, +$('tlN').value);
  const left = 10, right = 16, top = 34, rowH = 22;
  const xs = y => left + (y - Y0) / ((Y1 + 1 - Y0) || 1) * (W - left - right);
  const bars = []; let y = top;
  const heads = [];
  tctx.font = '600 11.5px Figtree,system-ui,sans-serif';
  for (const f of FK) {
    const l = vis.filter(s => s.f === f).sort((a, b) => a.y - b.y || (b.e || NOW) - (a.e || NOW));
    if (!l.length) continue;
    heads.push([f, y]); y += 24;
    const rows = [], lanes = [];
    for (const s of l) {
      const x0 = Math.max(left, xs(s.y));
      const x1 = Math.min(W - right, Math.max(x0 + 5, xs((s.e || NOW) + 1)));
      const tw = Math.min(tctx.measureText(s.t).width + 8, 110);
      let r = rows.findIndex(end => end + 4 <= x0);
      if (r < 0) { r = rows.length; rows.push(0); lanes.push([]); }
      rows[r] = Math.max(x1 + (s.e ? 0 : 6), x0 + tw);
      const b = {s, x0, x1, y: y + r * rowH};
      lanes[r].push(b); bars.push(b);
    }
    for (const lane of lanes) lane.forEach((b, i) => { b.room = (lane[i + 1] ? lane[i + 1].x0 : W - right) - b.x0 - 4; });
    y += rows.length * rowH + 14;
  }
  const H = Math.max(120, y + 10), d = window.devicePixelRatio || 1;
  tcv.style.width = W + 'px';
  tcv.style.height = H + 'px';
  tcv.width = Math.round(W * d); tcv.height = Math.round(H * d);
  tctx.setTransform(d, 0, 0, d, 0, 0);
  const ink = cssColor('--ink'), mut = cssColor('--mut'), line = cssColor('--line');
  tctx.clearRect(0, 0, W, H);
  if (!vis.length) {
    tctx.font = '600 15px Figtree,system-ui,sans-serif'; tctx.fillStyle = mut;
    tctx.fillText('No shows match these filters.', 16, 44);
    TL.bars = []; return;
  }
  const ticks = tlTicksFor(Y0, Y1);
  tctx.font = '13px Figtree,system-ui,sans-serif';
  for (const yr of ticks) {
    const x = xs(yr); tctx.fillStyle = line; tctx.fillRect(x, top - 6, 1, H - top);
    tctx.fillStyle = mut; tctx.fillText(String(yr), Math.min(x + 3, W - 36), 18);
  }
  if (TL.pinYear != null) {
    const px = xs(TL.pinYear + 0.5);
    tctx.fillStyle = '#ffd400'; tctx.fillRect(px - 1, top - 10, 2, H - top + 10);
  }
  for (const [f, hy] of heads) { tctx.font = '800 15px Figtree,system-ui,sans-serif'; tctx.fillStyle = ink; tctx.fillText(`${FAM[f][0]} (${vis.filter(s => s.f === f).length})`, left, hy + 15); }
  tctx.font = '600 11.5px Figtree,system-ui,sans-serif';
  for (const b of bars) {
    const dim = TL.pinYear != null && !(b.s.y <= TL.pinYear && (b.s.e || NOW) >= TL.pinYear);
    tctx.globalAlpha = dim ? 0.25 : 1;
    tctx.fillStyle = FAM[b.s.f][1];
    tctx.fillRect(b.x0, b.y, b.x1 - b.x0, 7);
    if (!b.s.e && (b.s.e || NOW) <= Y1) { tctx.beginPath(); tctx.moveTo(b.x1, b.y - 1); tctx.lineTo(b.x1 + 5, b.y + 3.5); tctx.lineTo(b.x1, b.y + 8); tctx.fill(); }
    let t = b.s.t;
    if (tctx.measureText(t).width > b.room) { while (t.length > 3 && tctx.measureText(t + '…').width > b.room) t = t.slice(0, -1); t = t.length > 3 ? t + '…' : ''; }
    if (t) { tctx.fillStyle = ink; tctx.fillText(t, b.x0, b.y + 18); }
  }
  tctx.globalAlpha = 1;
  TL.bars = bars;
}
$('tlHist').addEventListener('click', e => { const b = e.target.closest('[data-tly]'); if (b) tlPinSet(+b.dataset.tly); });
$('tlFacts').addEventListener('click', e => { const b = e.target.closest('[data-tlpin]'); if (b) tlPinSet(+b.dataset.tlpin); });
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.tl-row[data-open]')) { e.preventDefault(); openShow(S[+e.target.dataset.open]); }
});
{
  const at = e => { const r = tcv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; return TL.bars.find(b => x >= b.x0 - 2 && x <= Math.max(b.x1, b.x0 + Math.min(b.room, 70)) + 2 && y >= b.y - 3 && y <= b.y + 20); };
  tcv.addEventListener('pointermove', e => {
    const b = at(e), tip = $('tlTip');
    if (!b) { tip.style.display = 'none'; return; }
    const r = $('tlStage').getBoundingClientRect();
    tip.style.display = 'block';
    tip.innerHTML = `<b>${esc(b.s.t)}</b><small>${logo(b.s.ng, 1)}${esc(yrs(b.s))} · ${b.s.S} seasons, ${b.s.E.toLocaleString()} episodes</small>`;
    tip.style.left = Math.min(e.clientX - r.left + $('tlStage').scrollLeft + 14, tcv.clientWidth - 270) + 'px';
    tip.style.top = (e.clientY - r.top + $('tlStage').scrollTop + 14) + 'px';
  });
  tcv.addEventListener('pointerleave', () => { $('tlTip').style.display = 'none'; });
  tcv.addEventListener('click', e => { const b = at(e); if (b) openShow(b.s); });
}

/* ---------- higher or lower ---------- */
const SETS = [['all', 'All shows', () => true], ['comedy', 'Comedies', s => s.f === 'comedy'], ['drama', 'Drama and crime', s => s.f === 'drama' || s.f === 'crime'], ['anim', 'Animation', s => s.f === 'anim'], ['scifi', 'Sci-fi, fantasy and horror', s => s.f === 'scifi' || s.f === 'horror'], ['classic', 'Classics (before 1990)', s => s.y < 1990], ['stream', 'Streaming era (2013 on)', s => s.y >= 2013], ['uk', 'British shows', s => s.c === 'UK']];
const Q = {
  i: {q: 'Which has the higher IMDb rating?', lab: 'on IMDb', val: s => s.i, fmt: v => v.toFixed(1), hi: true, ok: (a, b) => Math.abs(a.i - b.i) >= .15},
  y: {q: 'Which premiered first?', lab: 'premiered', val: s => s.y, fmt: v => String(v), hi: false, ok: (a, b) => a.y !== b.y},
  E: {q: 'Which has more episodes?', lab: 'episodes', val: s => s.E, fmt: v => v.toLocaleString(), hi: true, ok: (a, b) => Math.max(a.E, b.E) / Math.min(a.E, b.E) >= 1.15},
  S: {q: 'Which ran more seasons?', lab: 'seasons', val: s => s.S, fmt: v => String(v), hi: true, ok: (a, b) => a.S !== b.S},
  v: {q: 'Which has more IMDb ratings?', lab: 'ratings', val: s => s.v, fmt: v => '~' + fmtV(v), hi: true, ok: (a, b) => Math.max(a.v, b.v) / Math.min(a.v, b.v) >= 1.3}
};
const QK = ['i', 'y', 'E', 'S', 'v'];
const HL = {mode: store.get('hlMode', 'streak'), set: store.get('hlSet', 'all'), q: store.get('hlQ', 'mix'), style: store.get('hlStyle', 'stay')};
$('hlMode').innerHTML = [['streak', 'Streak'], ['daily', 'Daily five'], ['order', 'Premiere order'], ['tline', 'Timeline']].map(([k, l]) => `<button type="button" data-k="${k}">${l}</button>`).join('');
$('hlSet').innerHTML = SETS.map(([k, l]) => `<option value="${k}">${l}</option>`).join('');
$('hlSet').value = HL.set;
$('hlMode').onclick = e => { const b = e.target.closest('button'); if (!b) return; HL.mode = b.dataset.k; store.set('hlMode', HL.mode); startHL(); };
$('hlSet').onchange = () => { HL.set = $('hlSet').value; store.set('hlSet', HL.set); startHL(); };
function pool(set) {
  const f = (SETS.find(x => x[0] === set) || SETS[0])[2];
  let l = S.filter(s => f(s) && s.v >= 25);
  if (l.length < 40) l = S.filter(f);
  return l;
}
const pick = (l, R) => l[Math.floor((R || Math.random)() * l.length)];
function pair(l, k, keep, R) {
  R = R || Math.random;
  for (let n = 0; n < 500; n++) {
    const a = keep || pick(l, R), b = pick(l, R);
    if (a !== b && Q[k].ok(a, b)) return [a, b];
  }
  return null;
}
function better(a, b, k) { const va = Q[k].val(a), vb = Q[k].val(b); return Q[k].hi ? va >= vb : va <= vb; }
function cardHTML(i) { return `<button type="button" class="card2" data-c="${i}"><div class="poster"></div><b></b><small class="note nt" style="margin:0"></small><span class="ans" aria-live="polite"></span></button>`; }
function fillCard(el, s) {
  paintPoster(el.querySelector('.poster'), s, 'hide-sub');
  el.querySelector('b').textContent = s.t;
  el.querySelector('.nt').innerHTML = logo(s.ng, 1) + esc(s.n[0]);
  el.querySelector('.ans').textContent = '';
  el.classList.remove('ok', 'no');
  el.disabled = false;
  el.setAttribute('aria-label', `${s.t}, ${s.n[0]}`);
}
let hlKeyHandler = null;
function setHLKeys(fn) {
  if (hlKeyHandler) document.removeEventListener('keydown', hlKeyHandler);
  hlKeyHandler = fn;
  if (fn) document.addEventListener('keydown', fn);
}
function startHL() {
  setHLKeys(null);
  $('hlMode').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === HL.mode));
  ({streak: hlStreak, daily: hlDaily, order: hlOrder, tline: hlTline})[HL.mode]();
}
function hlStreak() {
  const st = {score: 0, cur: null, k: null};
  const bestKey = () => `best-${HL.set}-${HL.q}-${HL.style}`;
  $('hlBody').innerHTML = `<div class="ctl"><label class="l">Question <select id="hlQ"><option value="mix">Mixed</option>${QK.map(k => `<option value="${k}">${Q[k].q.replace('Which ', '').replace('?', '')}</option>`).join('')}</select></label>
   <div class="seg" role="group" aria-label="Next round" id="hlStyle"><button type="button" data-k="stay">Winner stays</button><button type="button" data-k="new">Two new shows</button></div></div>
   <div class="score"><div><b id="hlScore">0</b>streak</div><div><b id="hlBest">0</b>best</div></div>
   <p class="q" id="hlQtext"></p>
   <div class="duel">${cardHTML(0)}<span class="vs">or</span>${cardHTML(1)}</div>
   <p class="msg" id="hlMsg" aria-live="polite"></p>
   <div class="ctl"><button type="button" class="btn pri" id="hlNext" hidden>Next</button><span id="hlInspect" style="display:inline-flex;gap:6px;flex-wrap:wrap"></span><span class="note" style="margin:0">Tip: press 1 or 2 to pick, Enter for next.</span></div>`;
  $('hlQ').value = HL.q;
  const syncStyle = () => $('hlStyle').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === HL.style));
  syncStyle();
  $('hlQ').onchange = () => { HL.q = $('hlQ').value; store.set('hlQ', HL.q); hlStreak(); };
  $('hlStyle').onclick = e => { const b = e.target.closest('button'); if (!b) return; HL.style = b.dataset.k; store.set('hlStyle', HL.style); hlStreak(); };
  const P = pool(HL.set), cards = [...$('hlBody').querySelectorAll('.card2')];
  const showBest = () => $('hlBest').textContent = store.get(bestKey(), 0);
  showBest();
  function round(keep) {
    const k = HL.q === 'mix' ? pick(QK) : HL.q;
    let pr = null;
    for (let t = 0; t < 6 && !pr; t++) pr = pair(P, t < 3 ? k : pick(QK), keep);
    if (!pr) pr = pair(P, 'y');
    st.cur = Math.random() < .5 ? pr : [pr[1], pr[0]];
    st.k = QK.find(q => q === k && Q[q].ok(pr[0], pr[1])) || QK.find(q => Q[q].ok(pr[0], pr[1]));
    $('hlQtext').textContent = Q[st.k].q;
    cards.forEach((c, i) => fillCard(c, st.cur[i]));
    if (keep) { const i = st.cur.indexOf(keep); cards[i].querySelector('.ans').textContent = Q[st.k].fmt(Q[st.k].val(keep)) + ' ' + Q[st.k].lab; }
    $('hlMsg').textContent = ''; $('hlMsg').className = 'msg'; $('hlNext').hidden = true; $('hlInspect').innerHTML = '';
  }
  cards.forEach((c, i) => c.onclick = () => {
    if (c.disabled) return;
    const [a, b] = st.cur, me = st.cur[i], other = st.cur[1 - i], k = st.k;
    const right = better(me, other, k);
    cards.forEach((cc, j) => { cc.disabled = true; cc.querySelector('.ans').textContent = Q[k].fmt(Q[k].val(st.cur[j])) + ' ' + Q[k].lab; cc.classList.add(better(st.cur[j], st.cur[1 - j], k) ? 'ok' : 'no'); });
    if (right) {
      st.score++; $('hlMsg').textContent = 'Right!'; $('hlMsg').className = 'msg ok';
      if (st.score > store.get(bestKey(), 0)) { store.set(bestKey(), st.score); showBest(); }
      $('hlNext').textContent = 'Next'; st.win = better(a, b, k) ? a : b;
    } else {
      $('hlMsg').textContent = `Not this time. Your streak ends at ${st.score}.`; $('hlMsg').className = 'msg no';
      st.score = 0; st.win = null; $('hlNext').textContent = 'Play again';
    }
    $('hlInspect').innerHTML = `<button type="button" class="pill" data-open="${a.id}">Info: ${esc(a.t)}</button><button type="button" class="pill" data-open="${b.id}">Info: ${esc(b.t)}</button>`;
    $('hlScore').textContent = st.score; $('hlNext').hidden = false; $('hlNext').focus();
  });
  $('hlNext').onclick = () => round(HL.style === 'stay' && st.win ? st.win : null);
  setHLKeys(e => {
    if (current !== 'higher-or-lower' || HL.mode !== 'streak' || dlg.open) return;
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    if ((e.key === '1' || e.key === 'ArrowLeft') && !cards[0].disabled) { e.preventDefault(); cards[0].click(); }
    else if ((e.key === '2' || e.key === 'ArrowRight') && !cards[1].disabled) { e.preventDefault(); cards[1].click(); }
    else if ((e.key === 'Enter' || e.key === ' ') && !$('hlNext').hidden && document.activeElement !== $('hlNext')) { e.preventDefault(); $('hlNext').click(); }
  });
  round(null);
}
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hlDaily() {
  const d = new Date(), day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const R = mulberry(hash('prime-time-' + day)), P = S.filter(s => s.v >= 60).sort((a, b) => a.id - b.id);
  const rounds = []; const used = new Set();
  for (let i = 0; rounds.length < 5 && i < 200; i++) {
    const k = QK[Math.floor(R() * QK.length)], pr = pair(P, k, null, R);
    if (!pr || used.has(pr[0].id) || used.has(pr[1].id)) continue;
    used.add(pr[0].id); used.add(pr[1].id); rounds.push({k, pr});
  }
  const saved = store.get('daily', {});
  const res = saved.day === day ? saved.res : [];
  const dstats = Object.assign({played: 0, total: 0, streak: 0, best: 0, lastDay: ''}, store.get('dailyStats', {}));
  const yest = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1);
  const yestStr = `${yest.getFullYear()}-${String(yest.getMonth() + 1).padStart(2, '0')}-${String(yest.getDate()).padStart(2, '0')}`;
  $('hlBody').innerHTML = `<p class="note">Five questions, the same for everyone today, from well-known shows. A new set comes at midnight.</p>
   <div class="score"><div><b id="dScore">0/5</b>today</div><div><b id="dRound">1</b>question</div><div><b id="dPlayed">${dstats.played}</b>days played</div><div><b id="dAvg">${dstats.played ? (dstats.total / dstats.played).toFixed(1) : '–'}</b>avg / 5</div><div><b id="dStreak">${dstats.streak}</b>day streak</div></div>
   <p class="q" id="hlQtext"></p><div class="duel">${cardHTML(0)}<span class="vs">or</span>${cardHTML(1)}</div>
   <p class="msg" id="hlMsg" aria-live="polite"></p>
   <ul class="daily-review" id="dReview" hidden></ul>
   <div class="ctl"><button type="button" class="btn pri" id="hlNext" hidden>Next</button><span id="dInspect" style="display:inline-flex;gap:6px;flex-wrap:wrap"></span><button type="button" class="btn pri" id="dCopy" hidden>Share my result</button></div>`;
  const cards = [...$('hlBody').querySelectorAll('.card2')];
  const recordDaily = sc => {
    if (dstats.lastDay === day) return;
    dstats.played++;
    dstats.total += sc;
    dstats.streak = dstats.lastDay === yestStr ? dstats.streak + 1 : 1;
    dstats.best = Math.max(dstats.best, dstats.streak);
    dstats.lastDay = day;
    store.set('dailyStats', dstats);
    $('dPlayed').textContent = dstats.played;
    $('dAvg').textContent = (dstats.total / dstats.played).toFixed(1);
    $('dStreak').textContent = dstats.streak;
  };
  const done = () => {
    const sc = res.filter(Boolean).length;
    recordDaily(sc);
    $('dScore').textContent = `${sc}/5`;
    $('dRound').textContent = 'Done';
    $('hlQtext').textContent = `You got ${sc} of 5 today.`;
    $('hlMsg').textContent = res.map(r => r ? '🟩' : '🟥').join(' ');
    $('hlMsg').className = 'msg';
    $('dInspect').innerHTML = '';
    $('hlBody').querySelector('.duel').hidden = true; $('hlNext').hidden = true; $('dCopy').hidden = false;
    $('dReview').hidden = false;
    $('dReview').innerHTML = rounds.map(({k, pr}, idx) => {
      const a = pr[0], b = pr[1];
      const va = Q[k].fmt(Q[k].val(a)), vb = Q[k].fmt(Q[k].val(b));
      return `<li class="${res[idx] ? 'ok' : 'no'}"><span><b>${res[idx] ? '✓' : '✗'} ${esc(Q[k].q)}</b><br><button type="button" class="pill" data-open="${a.id}">${esc(a.t)} (${esc(va)})</button> vs <button type="button" class="pill" data-open="${b.id}">${esc(b.t)} (${esc(vb)})</button></span></li>`;
    }).join('');
  };
  $('dCopy').onclick = () => {
    const txt = `Prime Time daily five, ${day}: ${res.filter(Boolean).length}/5 ` + res.map(r => r ? '🟩' : '🟥').join('');
    if (window.shareProject) window.shareProject('Prime Time — Daily Five', txt);
    else copyText(txt, 'Result copied!');
  };
  function round() {
    const i = res.length;
    if (i >= rounds.length) return done();
    const {k, pr} = rounds[i];
    $('dRound').textContent = `${i + 1}/5`; $('dScore').textContent = `${res.filter(Boolean).length}/5`;
    $('hlQtext').textContent = Q[k].q;
    cards.forEach((c, j) => fillCard(c, pr[j]));
    $('hlMsg').textContent = ''; $('hlMsg').className = 'msg'; $('hlNext').hidden = true; $('dInspect').innerHTML = '';
  }
  cards.forEach((c, j) => c.onclick = () => {
    if (c.disabled) return;
    const {k, pr} = rounds[res.length], right = better(pr[j], pr[1 - j], k);
    cards.forEach((cc, x) => { cc.disabled = true; cc.querySelector('.ans').textContent = Q[k].fmt(Q[k].val(pr[x])) + ' ' + Q[k].lab; cc.classList.add(better(pr[x], pr[1 - x], k) ? 'ok' : 'no'); });
    res.push(right); store.set('daily', {day, res});
    $('hlMsg').textContent = right ? 'Right!' : 'Not this time.'; $('hlMsg').className = 'msg ' + (right ? 'ok' : 'no');
    $('dScore').textContent = `${res.filter(Boolean).length}/5`;
    $('dInspect').innerHTML = `<button type="button" class="pill" data-open="${pr[0].id}">Info: ${esc(pr[0].t)}</button><button type="button" class="pill" data-open="${pr[1].id}">Info: ${esc(pr[1].t)}</button>`;
    $('hlNext').textContent = res.length >= 5 ? 'See my score' : 'Next'; $('hlNext').hidden = false; $('hlNext').focus();
  });
  $('hlNext').onclick = round;
  setHLKeys(e => {
    if (current !== 'higher-or-lower' || HL.mode !== 'daily' || dlg.open || res.length >= 5) return;
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    if ((e.key === '1' || e.key === 'ArrowLeft') && !cards[0].disabled) { e.preventDefault(); cards[0].click(); }
    else if ((e.key === '2' || e.key === 'ArrowRight') && !cards[1].disabled) { e.preventDefault(); cards[1].click(); }
    else if ((e.key === 'Enter' || e.key === ' ') && !$('hlNext').hidden && document.activeElement !== $('hlNext')) { e.preventDefault(); $('hlNext').click(); }
  });
  res.length >= 5 ? done() : round();
}
function hlOrder() {
  const P = pool(HL.set), tally = store.get('order-' + HL.set, {r: 0, p: 0});
  $('hlBody').innerHTML = `<p class="q">Put these in the order they premiered, oldest at the top.</p>
   <p class="note">Drag the rows, or use the arrows.</p>
   <div class="score"><div><b id="oPerf">${tally.p}</b>perfect rounds</div><div><b id="oRounds">${tally.r}</b>rounds played</div></div>
   <ol class="order" id="oList"></ol><p class="msg" id="hlMsg" aria-live="polite"></p>
   <div class="ctl"><button type="button" class="btn pri" id="oCheck">Check</button><button type="button" class="btn" id="hlNext" hidden>New round</button></div>`;
  let items = [];
  const deal = () => {
    items = [];
    for (let t = 0; t < 400 && items.length < 5; t++) { const s = pick(P); if (!items.some(x => x.y === s.y || x === s)) items.push(s); }
    render(false);
  };
  const render = checked => {
    const right = items.slice().sort((a, b) => a.y - b.y);
    $('oList').innerHTML = items.map((s, i) => `<li draggable="${!checked}" data-i="${i}" class="${checked ? (right[i] === s ? 'ok' : 'no') : ''}"><span class="rk">${i + 1}</span><span><b>${esc(s.t)}</b><small>${checked ? s.y + ' · ' : ''}${esc(s.n[0])}</small></span><span class="mv">${checked ? '' : `<button type="button" class="btn" data-up="${i}" aria-label="Move ${esc(s.t)} up">↑</button><button type="button" class="btn" data-dn="${i}" aria-label="Move ${esc(s.t)} down">↓</button>`}</span></li>`).join('');
  };
  const mv = (i, j) => { if (j < 0 || j >= items.length) return; const [x] = items.splice(i, 1); items.splice(j, 0, x); render(false); };
  $('oList').onclick = e => { const u = e.target.closest('[data-up]'), d = e.target.closest('[data-dn]'); if (u) { mv(+u.dataset.up, +u.dataset.up - 1); const b = $('oList').querySelector(`[data-up="${Math.max(0, +u.dataset.up - 1)}"]`); b && b.focus(); } if (d) { mv(+d.dataset.dn, +d.dataset.dn + 1); const b = $('oList').querySelector(`[data-dn="${Math.min(4, +d.dataset.dn + 1)}"]`); b && b.focus(); } };
  let from = null;
  $('oList').addEventListener('dragstart', e => { const li = e.target.closest('li'); if (!li) return; from = +li.dataset.i; li.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', ''); } catch (x) {} });
  $('oList').addEventListener('dragover', e => { e.preventDefault(); });
  $('oList').addEventListener('drop', e => { e.preventDefault(); const li = e.target.closest('li'); if (li && from != null) mv(from, +li.dataset.i); from = null; });
  $('oList').addEventListener('dragend', () => { from = null; $('oList').querySelectorAll('.drag').forEach(x => x.classList.remove('drag')); });
  $('oCheck').onclick = () => {
    const right = items.slice().sort((a, b) => a.y - b.y), n = items.filter((s, i) => right[i] === s).length;
    render(true);
    tally.r++; if (n === 5) tally.p++; store.set('order-' + HL.set, tally);
    $('oPerf').textContent = tally.p; $('oRounds').textContent = tally.r;
    $('hlMsg').textContent = n === 5 ? 'Perfect order!' : `${n} of 5 in the right place.`; $('hlMsg').className = 'msg ' + (n === 5 ? 'ok' : 'no');
    $('oCheck').hidden = true; $('hlNext').hidden = false; $('hlNext').focus();
  };
  $('hlNext').onclick = () => { $('oCheck').hidden = false; $('hlNext').hidden = true; $('hlMsg').textContent = ''; deal(); };
  deal();
}
function hlTline() {
  const key = store.get('tlKey', 'y');
  const P = pool(HL.set);
  $('hlBody').innerHTML = `<div class="ctl"><div class="seg" role="group" aria-label="Order by" id="tkey"><button type="button" data-k="y">Premiere year</button><button type="button" data-k="i">IMDb rating</button></div></div>
   <p class="q">Place each show on your timeline. One miss ends the run.</p>
   <div class="score"><div><b id="tScore">0</b>placed</div><div><b id="tBest">${store.get(`tbest-${HL.set}-${key}`, 0)}</b>best</div></div>
   <div class="deal" id="tDeal"><div class="poster"></div><div><b id="tName"></b><br><span class="note" id="tSub"></span></div></div>
   <div class="tline" id="tLine"></div><p class="msg" id="hlMsg" aria-live="polite"></p>
   <div class="ctl"><button type="button" class="btn pri" id="hlNext" hidden>Play again</button></div>`;
  $('tkey').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === key));
  $('tkey').onclick = e => { const b = e.target.closest('button'); if (!b) return; store.set('tlKey', b.dataset.k); hlTline(); };
  const val = s => key === 'y' ? s.y : s.i, fmt = s => key === 'y' ? String(s.y) : s.i.toFixed(1);
  const tie = key === 'y' ? 0 : 0.1;
  let line = [], cur = null, score = 0, over = false;
  const left = P.slice();
  const draw = () => {
    const sorted = line;
    let h = '';
    for (let i = 0; i <= sorted.length; i++) {
      if (!over) h += `<button type="button" class="slot" data-slot="${i}">${i === 0 ? (key === 'y' ? 'Earlier than this' : 'Lower than this') : i === sorted.length ? (key === 'y' ? 'Later than this' : 'Higher than this') : 'Between these'}</button>`;
      if (i < sorted.length) { const s = sorted[i]; h += `<div class="placed ${s === line.last ? (line.lastOk ? 'new' : 'bad') : ''}"><span class="yr">${fmt(s)}</span><span><b>${esc(s.t)}</b><br><small class="note">${esc(s.n[0])}</small></span></div>`; }
    }
    $('tLine').innerHTML = h;
  };
  const deal = () => {
    for (let t = 0; t < 500; t++) {
      const i = Math.floor(Math.random() * left.length), s = left[i];
      if (line.some(x => Math.abs(val(x) - val(s)) <= tie)) continue;
      left.splice(i, 1); cur = s; break;
    }
    if (!cur) { over = true; $('hlMsg').textContent = 'You placed every show!'; return; }
    paintPoster($('tDeal').querySelector('.poster'), cur, 'hide-sub');
    $('tName').textContent = cur.t; $('tSub').textContent = `${cur.n[0]} · ${FAM[cur.f][0]}`;
  };
  const start = () => { line = []; score = 0; over = false; cur = null; const first = pick(left); left.splice(left.indexOf(first), 1); line.push(first); deal(); draw(); $('tScore').textContent = 0; $('hlMsg').textContent = ''; $('hlMsg').className = 'msg'; $('hlNext').hidden = true; $('tDeal').hidden = false; };
  $('tLine').onclick = e => {
    const b = e.target.closest('[data-slot]'); if (!b || over || !cur) return;
    const i = +b.dataset.slot, lo = line[i - 1], hi = line[i], v = val(cur);
    const ok = (!lo || v >= val(lo) - tie) && (!hi || v <= val(hi) + tie);
    line.lastOk = ok;
    if (ok) {
      line.splice(i, 0, cur); line.last = cur; score++; $('tScore').textContent = score;
      const bk = `tbest-${HL.set}-${key}`; if (score > store.get(bk, 0)) { store.set(bk, score); $('tBest').textContent = score; }
      $('hlMsg').textContent = `Right: ${cur.t}, ${fmt(cur)}.`; $('hlMsg').className = 'msg ok';
      cur = null; deal(); draw();
    } else {
      line.push(cur); line.sort((a, b) => val(a) - val(b)); line.last = cur; over = true; draw();
      $('hlMsg').textContent = `${cur.t} is ${fmt(cur)}. You placed ${score}.`; $('hlMsg').className = 'msg no';
      $('tDeal').hidden = true; $('hlNext').hidden = false; $('hlNext').focus();
    }
  };
  $('hlNext').onclick = () => { left.length = 0; left.push(...P); start(); };
  start();
}

/* ---------- where a show is set ---------- */
const yspan = (a, b) => { const f = y => y < 0 ? -y + ' BC' : String(y); return a === b ? f(a) : f(a) + '–' + f(b); };
function setIn(s) {
  const parts = (s.pl || []).map(p => `${esc(p[4])} (${yspan(p[2], p[3])})`).concat((s.wo || []).map(esc));
  return parts.length ? `<p><b>Set in</b> ${parts.join(', ')}</p>` : '';
}

/* ---------- people ---------- */
const PP = {sel: null, role: 'a', idx: new Map()};
const PP_PAIR_IDEAS = [
  ['Bryan Cranston', 'Amy Poehler'],
  ['Pedro Pascal', 'Julia Louis-Dreyfus'],
  ['Steve Carell', 'David Tennant'],
  ['Jennifer Aniston', 'Giancarlo Esposito']
];
function buildPeople() {
  PP.idx = new Map();
  const add = (n, id, r) => { if (!PP.idx.has(n)) PP.idx.set(n, {n, a: [], c: []}); const p = PP.idx.get(n); if (!p[r].includes(id)) p[r].push(id); };
  S.forEach(s => { s.a.forEach(n => add(n, s.id, 'a')); s.cr.forEach(n => add(n, s.id, 'c')); });
  $('allPeople').innerHTML = [...PP.idx.keys()].sort().map(n => `<option value="${esc(n)}">`).join('');
  const validPairs = PP_PAIR_IDEAS.filter(([a, b]) => PP.idx.has(a) && PP.idx.has(b));
  $('ppPresets').innerHTML = validPairs.length
    ? `<span class="note" style="margin:0;align-self:center">Try:</span>` + validPairs.map(([a, b]) => `<button type="button" class="pill" data-pppair="${esc(a)}|${esc(b)}">${esc(a)} ↔ ${esc(b)}</button>`).join('')
    : '';
}
const showsOf = p => [...new Set(p.a.concat(p.c))].map(i => S[i]);
function findPerson(q) {
  q = (q || '').trim().toLowerCase();
  if (!q) return null;
  for (const p of PP.idx.values()) if (p.n.toLowerCase() === q) return p;
  for (const p of PP.idx.values()) if (p.n.toLowerCase().includes(q)) return p;
  return null;
}
function connect(A, B) {
  const prev = new Map([[A.n, null]]), q = [A.n];
  while (q.length) {
    const n = q.shift();
    if (n === B.n) break;
    for (const s of showsOf(PP.idx.get(n))) for (const m of s.a.concat(s.cr)) if (!prev.has(m)) { prev.set(m, [n, s.id]); q.push(m); }
  }
  if (!prev.has(B.n)) return null;
  const steps = []; let n = B.n;
  while (prev.get(n)) { const [p, sid] = prev.get(n); steps.unshift([p, sid, n]); n = p; }
  return steps;
}
function drawChain(A, B) {
  const out = $('ppChain');
  if (!A || !B) { out.innerHTML = `<p class="note">${!A && !B ? 'Type two names from the list.' : 'One of those names isn\u2019t on this site. Pick a name from the list.'}</p>`; return; }
  if (A === B) { out.innerHTML = '<p class="note">That\u2019s the same person twice.</p>'; return; }
  const ch = connect(A, B);
  if (!ch) { out.innerHTML = `<p class="note">No chain links ${esc(A.n)} and ${esc(B.n)} through the shows on this site.</p>`; return; }
  const summary = `${A.n} → ` + ch.map(([, sid, n]) => `${S[sid].t} → ${n}`).join(' → ');
  out.innerHTML = `<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-top:12px"><p class="big" style="font-size:28px;margin:0">${ch.length} ${ch.length === 1 ? 'step' : 'steps'} apart</p><button type="button" class="btn sm" id="ppCopyChain">Copy chain</button></div><div class="chain"><button type="button" class="pill p" data-person="${esc(A.n)}">${esc(A.n)}</button>` +
    ch.map(([, sid, n]) => {
      const sh = S[sid], u = posterUrl(sh, false);
      return `<span class="arr">in</span><button type="button" class="pill cs" data-open="${sid}">${u ? `<img src="${esc(u)}" alt="">` : ''}<span>${esc(sh.t)}</span></button><span class="arr">with</span><button type="button" class="pill p" data-person="${esc(n)}">${esc(n)}</button>`;
    }).join('') + '</div>';
  $('ppCopyChain').onclick = () => shareUrl(`people/${encodeURIComponent(A.n)}/${encodeURIComponent(B.n)}`, 'Prime Time — Six Degrees', `${ch.length} ${ch.length === 1 ? 'step' : 'steps'}: ${summary}`);
}
$('ppGo').onclick = () => {
  const A = findPerson($('ppA').value), B = findPerson($('ppB').value);
  drawChain(A, B);
  if (A && B && A !== B) history.replaceState(null, '', `#people/${encodeURIComponent(A.n)}/${encodeURIComponent(B.n)}`);
};
$('ppPresets').onclick = e => {
  const b = e.target.closest('[data-pppair]');
  if (!b) return;
  const [a, c] = b.dataset.pppair.split('|');
  $('ppA').value = a; $('ppB').value = c;
  $('ppGo').click();
};
$('ppRand').onclick = () => {
  const big = [...PP.idx.values()].filter(p => p.a.length >= 2);
  for (let t = 0; t < 50; t++) {
    const A = pick(big), B = pick(big), ch = A !== B && connect(A, B);
    if (ch && ch.length >= 3) { $('ppA').value = A.n; $('ppB').value = B.n; drawChain(A, B); return; }
  }
};
[$('ppA'), $('ppB')].forEach(el => el.addEventListener('keydown', e => { if (e.key === 'Enter') $('ppGo').click(); }));
$('ppFind').addEventListener('change', () => { const p = findPerson($('ppFind').value); if (p) { PP.sel = p.n; history.replaceState(null, '', '#people/' + encodeURIComponent(p.n)); drawPeople(); } });
$('ppRole').onclick = e => { const b = e.target.closest('button'); if (!b) return; PP.role = b.dataset.k; drawPeople(); };
function drawPeople() {
  $('ppRole').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === PP.role));
  const p = PP.sel && PP.idx.get(PP.sel);
  if (p) {
    const list = showsOf(p).sort((a, b) => a.y - b.y);
    const co = new Map();
    for (const s of list) for (const m of s.a.concat(s.cr)) if (m !== p.n) co.set(m, (co.get(m) || []).concat(s.id));
    const often = [...co.entries()].filter(([, l]) => l.length >= 2).sort((a, b) => b[1].length - a[1].length).slice(0, 12);
    const reach = connectCount(p);
    $('ppCard').hidden = false;
    $('ppCard').classList.add('pcard');
    $('ppCard').innerHTML = `<h3>${esc(p.n)}</h3><p class="note" style="margin-top:2px">${p.a.length ? `In ${p.a.length} ${p.a.length === 1 ? 'show' : 'shows'}` : ''}${p.a.length && p.c.length ? ' · ' : ''}${p.c.length ? `created ${p.c.length}` : ''} on this site · linked to ${reach.n.toLocaleString()} people, ${reach.d} steps away at most</p>
     <ol class="board" style="margin-top:10px">${list.map(s => `<li class="row" tabindex="0" data-open="${s.id}"><span class="rk">${s.y}</span><span class="t"><span class="t-wrap">${rowThumb(s)}<span class="t-txt"><b>${esc(s.t)}</b><small>${logo(s.ng, 1)}${esc(yrs(s))} · ${p.c.includes(s.id) ? (p.a.includes(s.id) ? 'creator and cast' : 'creator') : 'cast'}</small></span></span></span><span class="bar"><i style="width:${(s.i * 10).toFixed(0)}%;background:${FAM[s.f][1]}"></i></span><span class="v">${s.i.toFixed(1)}<small>on IMDb</small></span></li>`).join('')}</ol>
     ${often.length ? `<p class="note" style="margin:14px 0 6px">Worked together more than once</p><div class="chips">${often.map(([m, l]) => `<button type="button" class="pill" data-person="${esc(m)}">${esc(m)} <span style="color:var(--mut)">${l.length}</span></button>`).join('')}</div>` : ''}
     <div class="ctl"><button type="button" class="btn sm" id="ppUseA">Connect from ${esc(p.n)}</button><button type="button" class="btn sm" id="ppShare">Copy link</button></div>`;
    $('ppUseA').onclick = () => { $('ppA').value = p.n; $('ppB').focus(); };
    $('ppShare').onclick = () => shareUrl('people/' + encodeURIComponent(p.n), p.n + ' — Prime Time', `${p.n} on Prime Time`);
    $('ppTitle').textContent = p.n;
  } else { $('ppCard').hidden = true; $('ppTitle').textContent = 'The people who connect TV'; }
  if (PP.role === 'd') {
    if (!PP.duos) {
      const pairs = new Map();
      for (const s of S) {
        const ppl = [...new Set(s.a.concat(s.cr))].sort();
        for (let i = 0; i < ppl.length; i++) for (let j = i + 1; j < ppl.length; j++) {
          const k = ppl[i] + '|' + ppl[j];
          if (!pairs.has(k)) pairs.set(k, {a: ppl[i], b: ppl[j], shows: []});
          pairs.get(k).shows.push(s.id);
        }
      }
      PP.duos = [...pairs.values()].filter(x => x.shows.length >= 2)
        .sort((x, y) => y.shows.length - x.shows.length || y.shows.reduce((a, id) => a + S[id].v, 0) - x.shows.reduce((a, id) => a + S[id].v, 0))
        .slice(0, 40);
    }
    const maxD = PP.duos.length ? PP.duos[0].shows.length : 1;
    $('ppBoard').innerHTML = PP.duos.map((d, i) => `<li class="row" tabindex="0" data-ppduo="${esc(d.a)}|${esc(d.b)}"><span class="rk">${i + 1}</span><span class="t"><b>${esc(d.a)} &amp; ${esc(d.b)}</b><small>${d.shows.map(id => esc(S[id].t)).slice(0, 4).join(', ')}${d.shows.length > 4 ? '…' : ''}</small></span><span class="bar"><i style="width:${(d.shows.length / maxD * 100).toFixed(0)}%"></i></span><span class="v">${d.shows.length}<small>shows</small></span></li>`).join('');
  } else {
    const rows = [...PP.idx.values()].filter(x => x[PP.role].length >= 2).sort((a, b) => b[PP.role].length - a[PP.role].length || a.n.localeCompare(b.n)).slice(0, 40);
    $('ppBoard').innerHTML = rows.map((x, i) => `<li class="row" tabindex="0" data-person="${esc(x.n)}"><span class="rk">${i + 1}</span><span class="t"><b>${esc(x.n)}</b><small>${x[PP.role].map(id => esc(S[id].t)).slice(0, 4).join(', ')}${x[PP.role].length > 4 ? '…' : ''}</small></span><span class="bar"><i style="width:${(x[PP.role].length / rows[0][PP.role].length * 100).toFixed(0)}%"></i></span><span class="v">${x[PP.role].length}<small>shows</small></span></li>`).join('');
  }
}
document.addEventListener('click', e => {
  const duo = e.target.closest('[data-ppduo]');
  if (!duo) return;
  const [a, b] = duo.dataset.ppduo.split('|');
  $('ppA').value = a; $('ppB').value = b;
  $('ppGo').click();
  $('ppChain').scrollIntoView({behavior: 'smooth', block: 'center'});
});
const reachCache = new Map();
function connectCount(p) {
  if (reachCache.has(p.n)) return reachCache.get(p.n);
  const seen = new Map([[p.n, 0]]), q = [p.n]; let d = 0;
  while (q.length) { const n = q.shift(), k = seen.get(n); d = Math.max(d, k); for (const s of showsOf(PP.idx.get(n))) for (const m of s.a.concat(s.cr)) if (!seen.has(m)) { seen.set(m, k + 1); q.push(m); } }
  const r = {n: seen.size - 1, d}; reachCache.set(p.n, r); return r;
}
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.row[data-person]')) { e.preventDefault(); e.target.click(); } });

/* ---------- places map ---------- */
const GEO = {url: null, data: null, loading: null};
const REG = {world: ['World', -170, 75, 190, -58], us: ['United States', -126, 50, -66, 23], eu: ['Europe', -12, 62, 32, 35], asia: ['East Asia', 70, 50, 150, 5]};
const ERAS = [['old', 'Before 1500', -100, 1499, 'before 1500'], ['early', '1500–1899', 1500, 1899, 'between 1500 and 1899'], ['1900', '1900–1949', 1900, 1949, 'between 1900 and 1949'], ['1950', '1950–1999', 1950, 1999, 'between 1950 and 1999'], ['2000', '2000–2029', 2000, 2029, 'between 2000 and 2029'], ['future', 'The future', 2030, 3020, 'in the future, from 2030 on'], ['all', 'All of time', -100, 3020, 'anywhere on Earth, at any time']];
const PLs = {reg: store.get('plReg', 'world'), era: store.get('plEra', '1950'), year: null, k: 1, ox: 0, oy: 0, dots: [], play: null, showAll: false};
$('plRegion').innerHTML = Object.entries(REG).map(([k, r]) => `<button type="button" data-k="${k}">${r[0]}</button>`).join('');
$('plEra').innerHTML = ERAS.map(([k, l]) => `<button type="button" data-k="${k}">${l}</button>`).join('');
$('plRegion').onclick = e => { const b = e.target.closest('button'); if (!b) return; PLs.reg = b.dataset.k; store.set('plReg', PLs.reg); PLs.fit = true; drawPlaces(); };
$('plEra').onclick = e => { const b = e.target.closest('button'); if (!b) return; PLs.era = b.dataset.k; store.set('plEra', PLs.era); PLs.year = null; PLs.showAll = false; stopPlay(); drawPlaces(); };
$('plYear').addEventListener('input', () => { PLs.year = +$('plYear').value; drawPlaces(true); });
$('plWhole').onclick = () => { PLs.year = null; stopPlay(); drawPlaces(); };
function stopPlay() { if (PLs.play) { clearInterval(PLs.play); PLs.play = null; $('plPlay').textContent = 'Play'; } }
$('plPlay').onclick = () => {
  if (PLs.play) return stopPlay();
  const era = ERAS.find(x => x[0] === PLs.era), step = Math.max(1, Math.round((era[3] - era[2]) / 120));
  if (PLs.year == null || PLs.year >= era[3]) PLs.year = era[2];
  $('plPlay').textContent = 'Pause';
  PLs.play = setInterval(() => { PLs.year = Math.min(era[3], PLs.year + step); drawPlaces(true); if (PLs.year >= era[3] || current !== 'places') stopPlay(); }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 600 : 160);
};
const pcv = $('plCv'), pctx = pcv.getContext('2d');
function plWindow() { const era = ERAS.find(x => x[0] === PLs.era); return PLs.year == null ? [era[2], era[3]] : [PLs.year, PLs.year]; }
function drawPlaces(quick) {
  if (current !== 'places') return;
  $('plRegion').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === PLs.reg));
  $('plEra').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === PLs.era));
  const era = ERAS.find(x => x[0] === PLs.era);
  const yr = $('plYear');
  if (+yr.min !== era[2] || +yr.max !== era[3]) { yr.min = era[2]; yr.max = era[3]; }
  const whole = PLs.year == null;
  yr.value = whole ? Math.round((era[2] + era[3]) / 2) : PLs.year;
  yr.style.opacity = whole ? '0.45' : '1';
  $('plWhole').setAttribute('aria-pressed', whole);
  const [w0, w1] = plWindow();
  $('plYearOut').textContent = whole ? 'Whole era' : yspan(PLs.year, PLs.year);
  const vis = S.filter(pass);
  const dots = [];
  for (const s of vis) for (const p of s.pl || []) if (p[3] >= w0 && p[2] <= w1) dots.push({s, lat: p[0], lon: p[1], a: p[2], b: p[3], place: p[4]});
  PLs.dots = dots;
  const shows = [...new Set(dots.map(d => d.s))].sort((a, b) => b.v - a.v);
  $('plCount').textContent = `${shows.length} ${shows.length === 1 ? 'show' : 'shows'}`;
  const when = whole ? era[4] : 'in ' + yspan(PLs.year, PLs.year);
  $('plTitle').textContent = shows.length ? `${shows.length} ${shows.length === 1 ? 'show is' : 'shows are'} set ${when}` : `No shows are set ${when}`;
  $('plListTitle').textContent = `The biggest shows set ${when}`;
  const cityMap = new Map();
  for (const dt of dots) {
    if (!cityMap.has(dt.place)) cityMap.set(dt.place, {name: dt.place, lat: dt.lat, lon: dt.lon, ids: new Set()});
    cityMap.get(dt.place).ids.add(dt.s.id);
  }
  const topCities = [...cityMap.values()].filter(c => c.ids.size >= 2).sort((a, b) => b.ids.size - a.ids.size).slice(0, 12);
  $('plCities').innerHTML = topCities.length
    ? `<span class="note" style="margin:0;align-self:center">Zoom to:</span>` + topCities.map(c => `<button type="button" class="pill" data-plzoom="${c.lat},${c.lon}">${esc(c.name)} <span style="color:var(--mut)">${c.ids.size}</span></button>`).join('')
    : '';
  const lim = PLs.showAll ? shows.length : 25;
  $('plBoard').innerHTML = shows.slice(0, lim).map((s, i) => {
    const here = dots.filter(d => d.s === s);
    const first = here[0];
    return `<li class="row" tabindex="0" data-open="${s.id}"><span class="rk">${i + 1}</span><span class="t"><span class="t-wrap">${rowThumb(s)}<span class="t-txt"><b>${esc(s.t)}</b><small>${logo(s.ng, 1)}${esc([...new Set(here.map(d => d.place))].join(', '))}<button type="button" class="pl-zoom" data-plzoom="${first.lat},${first.lon}" aria-label="Zoom map to ${esc(first.place)}">Map</button></small></span></span></span><span class="bar"><i style="width:${(s.v / shows[0].v * 100).toFixed(1)}%;background:${FAM[s.f][1]}"></i></span><span class="v">${yspan(Math.min(...here.map(d => d.a)), Math.max(...here.map(d => d.b)))}<small>in the story</small></span></li>`;
  }).join('') || '<li class="empty">Try another era or clear the filters.</li>';
  $('plMore').innerHTML = shows.length > 25 ? `<button type="button" class="btn sm" id="plMoreBtn">${PLs.showAll ? 'Show top 25' : `Show all ${shows.length} shows`}</button>` : '';
  if ($('plMoreBtn')) $('plMoreBtn').onclick = () => { PLs.showAll = !PLs.showAll; drawPlaces(true); };
  if (!quick) {
    const worlds = new Map();
    vis.forEach(s => (s.wo || []).forEach(w => { if (!worlds.has(w)) worlds.set(w, []); worlds.get(w).push(s); }));
    $('plWorlds').innerHTML = [...worlds.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])).map(([w, l]) => `<p style="margin:10px 0 4px"><b>${esc(w)}</b></p><div class="chips">${l.map(s => `<button type="button" class="pill" data-open="${s.id}">${esc(s.t)}</button>`).join('')}</div>`).join('') || '<p class="empty">None matching these filters.</p>';
  }
  if (!GEO.data) {
    if (!GEO.loading && GEO.url) GEO.loading = fetch(GEO.url).then(r => r.json()).then(d => { GEO.data = d; PLs.fit = true; requestAnimationFrame(paintPlaces); }).catch(() => { $('plCount').textContent = 'The map outline could not load.'; });
  }
  if (PLs.fit === undefined) PLs.fit = true;
  requestAnimationFrame(paintPlaces);
}
const proj = (lon, lat) => [lon, -lat * 1.25];
function fitPlaces() {
  const [w, h] = resizeCv(pcv), r = REG[PLs.reg];
  const [x0, y0] = proj(r[1], r[2]), [x1, y1] = proj(r[3], r[4]);
  PLs.k = Math.min(w / (x1 - x0), h / (y1 - y0));
  PLs.k0 = PLs.k;
  PLs.ox = w / 2 - (x0 + x1) / 2 * PLs.k; PLs.oy = h / 2 - (y0 + y1) / 2 * PLs.k;
  PLs.fit = false;
}
function paintPlaces() {
  if (current !== 'places') return;
  const [w, h, d] = resizeCv(pcv);
  if (PLs.fit) fitPlaces();
  pctx.setTransform(d, 0, 0, d, 0, 0);
  pctx.clearRect(0, 0, w, h);
  const X = (lon, lat) => { const [x, y] = proj(lon, lat); return [x * PLs.k + PLs.ox, y * PLs.k + PLs.oy]; };
  const land = cssColor('--bg'), edge = cssColor('--line'), ink = cssColor('--ink'), mut = cssColor('--mut');
  if (GEO.data) {
    const ring = r => { pctx.beginPath(); for (let i = 0; i < r.length; i += 2) { const [x, y] = X(r[i], r[i + 1]); i ? pctx.lineTo(x, y) : pctx.moveTo(x, y); } pctx.closePath(); };
    pctx.fillStyle = land; pctx.strokeStyle = edge; pctx.lineWidth = .8;
    for (const r of GEO.data.land) { ring(r); pctx.fill(); pctx.stroke(); }
    if (PLs.k / PLs.k0 > 0 && PLs.reg !== 'eu' && PLs.reg !== 'asia') { pctx.lineWidth = .5; for (const r of GEO.data.states) { ring(r); pctx.stroke(); } }
  }
  const groups = new Map();
  for (const dt of PLs.dots) { const k = dt.lat + ',' + dt.lon; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(dt); }
  const r0 = Math.min(2.2, Math.max(.9, Math.sqrt(PLs.k / (PLs.k0 || 1))));
  PLs.drawn = [];
  for (const g of groups.values()) {
    g.sort((a, b) => b.s.v - a.s.v);
    const [cx, cy] = X(g[0].lon, g[0].lat);
    g.forEach((dt, i) => {
      const rr = (2 + Math.sqrt(dt.s.v) / 9) * r0, sp = 4.2 * r0 * Math.sqrt(i), an = i * 2.39996;
      const x = cx + sp * Math.cos(an), y = cy + sp * Math.sin(an);
      PLs.drawn.push({dt, x, y, r: rr});
    });
  }
  PLs.drawn.sort((a, b) => a.dt.s.v - b.dt.s.v);
  for (const q of PLs.drawn) { pctx.beginPath(); pctx.arc(q.x, q.y, q.r, 0, 7); pctx.fillStyle = FAM[q.dt.s.f][1]; pctx.globalAlpha = .88; pctx.fill(); pctx.globalAlpha = 1; pctx.lineWidth = .8; pctx.strokeStyle = land; pctx.stroke(); }
  const taken = [];
  const put = (txt, x, y, size, wt, col) => {
    pctx.font = `${wt} ${size}px Figtree,system-ui,sans-serif`;
    const tw = pctx.measureText(txt).width, box = [x - tw / 2 - 4, y - size - 1, x + tw / 2 + 4, y + 5];
    if (box[0] < 0 || box[2] > w || box[1] < 0 || box[3] > h || taken.some(b => !(box[2] < b[0] || box[0] > b[2] || box[3] < b[1] || box[1] > b[3]))) return false;
    taken.push(box); pctx.lineWidth = 3.5; pctx.lineJoin = 'round'; pctx.strokeStyle = land; pctx.strokeText(txt, x - tw / 2, y); pctx.fillStyle = col || ink; pctx.fillText(txt, x - tw / 2, y); return true;
  };
  const labeledShows = new Set();
  const places = [...groups.values()].sort((a, b) => b.length - a.length);
  for (const g of places.slice(0, 14)) {
    const [x, y] = X(g[0].lon, g[0].lat);
    if (g.length >= 2) put(`${g[0].place} ${g.length}`, x, y + 22 * r0, 12, 700, mut);
  }
  let n = 0;
  for (const q of PLs.drawn.slice().sort((a, b) => b.dt.s.v - a.dt.s.v)) {
    if (n > 24 * Math.max(1, PLs.k / PLs.k0)) break;
    if (labeledShows.has(q.dt.s.id)) continue;
    if (put(q.dt.s.t, q.x, q.y - q.r - 3, 12.5, 600)) { labeledShows.add(q.dt.s.id); n++; }
  }
}
{
  let drag = null, moved = false;
  const pos = e => { const r = pcv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const hitP = (mx, my) => { let b = null, bd = 1e9; for (const q of PLs.drawn || []) { const dd = Math.hypot(q.x - mx, q.y - my); if (dd < q.r + 4 && dd < bd) { bd = dd; b = q; } } return b; };
  const pts = new Map();
  for (const t of ['touchstart', 'touchmove']) pcv.addEventListener(t, e => { if (e.touches.length > 1) e.preventDefault(); }, {passive: false});
  pcv.addEventListener('pointerdown', e => { pcv.setPointerCapture(e.pointerId); pts.set(e.pointerId, pos(e)); drag = {p: pos(e), ox: PLs.ox, oy: PLs.oy}; moved = false; });
  pcv.addEventListener('pointermove', e => {
    const m = pos(e);
    if (pts.has(e.pointerId) && pts.size === 2) {
      const a = [...pts.values()]; pts.set(e.pointerId, m); const b = [...pts.values()];
      const d0 = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]), d1 = Math.hypot(b[0][0] - b[1][0], b[0][1] - b[1][1]);
      PLs.ox += (b[0][0] + b[1][0] - a[0][0] - a[1][0]) / 2; PLs.oy += (b[0][1] + b[1][1] - a[0][1] - a[1][1]) / 2;
      if (d0 > 0) zoomP((b[0][0] + b[1][0]) / 2, (b[0][1] + b[1][1]) / 2, d1 / d0);
      moved = true; return;
    }
    if (pts.has(e.pointerId)) pts.set(e.pointerId, m);
    if (drag) { const dx = m[0] - drag.p[0], dy = m[1] - drag.p[1]; if (Math.abs(dx) + Math.abs(dy) > 4) moved = true; if (moved) { PLs.ox = drag.ox + dx; PLs.oy = drag.oy + dy; requestAnimationFrame(paintPlaces); } return; }
    const q = hitP(...m), tip = $('plTip');
    pcv.style.cursor = q ? 'pointer' : 'grab';
    if (q) { tip.style.display = 'block'; tip.innerHTML = tipCard(q.dt.s, `${esc(q.dt.place)}, ${yspan(q.dt.a, q.dt.b)} in the story · ${logo(q.dt.s.ng, 1)}aired ${esc(yrs(q.dt.s))}`); tip.style.left = Math.min(m[0] + 14, pcv.clientWidth - 295) + 'px'; tip.style.top = Math.min(m[1] + 14, pcv.clientHeight - 85) + 'px'; }
    else tip.style.display = 'none';
  });
  const end = e => { if (e.type === 'pointercancel' && drag && pts.size === 1) { PLs.ox = drag.ox; PLs.oy = drag.oy; requestAnimationFrame(paintPlaces); } pts.delete(e.pointerId); if (e.type === 'pointerup' && drag && !moved && !pts.size) { const q = hitP(...pos(e)); if (q) openShow(q.dt.s); } drag = pts.size ? {p: [...pts.values()][0], ox: PLs.ox, oy: PLs.oy} : null; };
  pcv.addEventListener('pointerup', end);
  pcv.addEventListener('pointercancel', end);
  pcv.addEventListener('pointerleave', () => { $('plTip').style.display = 'none'; });
  const zoomP = (x, y, f) => { const k = Math.max(PLs.k0 * .7, Math.min(PLs.k0 * 30, PLs.k * f)); f = k / PLs.k; PLs.ox = x - (x - PLs.ox) * f; PLs.oy = y - (y - PLs.oy) * f; PLs.k = k; requestAnimationFrame(paintPlaces); };
  pcv.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = pos(e); zoomP(x, y, Math.exp(-e.deltaY * .0015)); }, {passive: false});
  $('pIn').onclick = () => zoomP(pcv.clientWidth / 2, pcv.clientHeight / 2, 1.6);
  $('pOut').onclick = () => zoomP(pcv.clientWidth / 2, pcv.clientHeight / 2, 1 / 1.6);
  $('pFit').onclick = () => { fitPlaces(); requestAnimationFrame(paintPlaces); };
  document.addEventListener('click', e => {
    const z = e.target.closest('[data-plzoom]');
    if (!z) return;
    e.stopPropagation();
    const [lat, lon] = z.dataset.plzoom.split(',').map(Number);
    const [w, h] = resizeCv(pcv);
    const [px, py] = proj(lon, lat);
    PLs.fit = false;
    PLs.k = Math.max(PLs.k0 * 5.5, 18);
    PLs.ox = w / 2 - px * PLs.k;
    PLs.oy = h / 2 - py * PLs.k;
    requestAnimationFrame(paintPlaces);
    $('plStage').scrollIntoView({behavior: 'smooth', block: 'center'});
  }, true);
}

/* ---------- routing ---------- */
const VIEWS = ['browse', 'top', 'by-year', 'networks', 'map', 'places', 'people', 'timeline', 'higher-or-lower'];
let current = null;
function navigate(hash) {
  if (location.hash === '#' + hash) parseRoute(hash);
  else location.hash = hash;
}
function parseRoute(raw) {
  const parts = (raw || '').split('/').filter(Boolean);
  const head = parts[0] || 'browse';
  if (head === 'show' && parts[1]) {
    const s = bySlug.get(parts[1].toLowerCase()) || byTitle.get(decodeURIComponent(parts[1]).toLowerCase());
    show(current || 'browse', false);
    if (s) openShow(s, false);
    return;
  }
  if (head === 'by-year' && parts[1]) {
    const y = parseInt(parts[1], 10);
    if (y >= 1951 && y <= NOW) { yrSel = y; store.set('year', yrSel); }
  }
  if (head === 'networks' && parts[1]) {
    netOpen = decodeURIComponent(parts[1]);
  }
  if (head === 'people' && parts[1]) {
    if (parts[2]) {
      const a = decodeURIComponent(parts[1]), b = decodeURIComponent(parts[2]);
      $('ppA').value = a; $('ppB').value = b;
      show('people', false);
      drawChain(findPerson(a), findPerson(b));
      return;
    }
    const p = findPerson(decodeURIComponent(parts[1]));
    if (p) PP.sel = p.n;
  }
  if (head === 'timeline' && parts[1]) {
    const y = parseInt(parts[1], 10);
    if (y >= 1950 && y <= NOW) TL.pinYear = y;
  }
  show(head, false);
}
function show(v, again) {
  if (!VIEWS.includes(v)) v = 'browse';
  const changed = v !== current;
  current = v;
  VIEWS.forEach(x => $('v-' + x).hidden = x !== v);
  document.querySelectorAll('nav a').forEach(a => {
    const active = a.getAttribute('href') === '#' + v;
    a.setAttribute('aria-current', active ? 'page' : 'false');
    if (active && changed && a.scrollIntoView) a.scrollIntoView({block: 'nearest', inline: 'center'});
  });
  if (v === 'browse' && (changed || !again)) drawBrowse();
  if (v === 'top') drawTop();
  if (v === 'by-year') drawYear();
  if (v === 'networks') drawNets();
  if (v === 'map') drawMap();
  if (v === 'timeline') drawTL();
  if (v === 'places') drawPlaces();
  if (v === 'people') drawPeople();
  if (v === 'higher-or-lower' && changed) startHL();
}
window.addEventListener('hashchange', () => parseRoute(location.hash.slice(1)));

Promise.all([
  fetch('data.json').then(r => r.json()),
  fetch('posters.json').then(r => r.ok ? r.json() : {base: '', p: {}}).catch(() => ({base: '', p: {}}))
]).then(([d, pdata]) => {
  S = d.shows; NO1 = d.no1;
  POSTER_BASE = (pdata && pdata.base) || '';
  POSTERS = (pdata && pdata.p) || {};
  S.forEach((s, i) => {
    s.id = i;
    s.ng = s.n[0] === 'HBO' || s.n[0] === 'HBO Max' ? 'HBO / Max' : s.n[0];
    s.nt = NTYPE[s.ng] || (s.c === 'US' ? 'Cable' : 'Outside the US');
    s.run = (s.e || NOW) - s.y + 1;
    byTitle.set(s.t.toLowerCase(), s);
    bySlug.set(slugOf(s.t), s);
  });
  $('allTitles').innerHTML = S.map(s => `<option value="${esc(s.t)}">`).join('');
  buildPeople();
  GEO.url = 'geo.json';
  $('loading').remove();
  renderFilters();
  parseRoute(location.hash.slice(1));
}).catch(() => { $('loading').textContent = 'The show list could not load. Try reloading the page.'; });
}
