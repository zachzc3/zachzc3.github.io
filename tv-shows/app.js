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
const LOGO = {NBC:'nbc',CBS:'cbs',ABC:'abc',FOX:'fox','HBO / Max':'hbo-max',Netflix:'netflix','Prime Video':'prime-video',Hulu:'hulu','Apple TV+':'apple-tv','Disney+':'disney-plus','Paramount+':'paramount-plus',Peacock:'peacock',AMC:'amc',FX:'fx',Showtime:'showtime','USA Network':'usa-network','Comedy Central':'comedy-central','Cartoon Network':'cartoon-network','Adult Swim':'cartoon-network',Nickelodeon:'nickelodeon','Disney Channel':'disney-channel',MTV:'mtv',PBS:'pbs','The CW':'the-cw-wb','The WB':'the-cw-wb','Paramount Network':'paramount-network',Discovery:'discovery',CNN:'cnn'};
const logo = (n, sm) => {
  if (LOGO[n]) return `<img class="logo${sm ? ' sm' : ''}" src="logos/${LOGO[n]}.svg" alt="${esc(n)}" loading="lazy">`;
  const clean = n.replace(/^The /, ''), max = sm ? 10 : 12;
  const label = clean.length <= max ? clean : clean.slice(0, max - 1).trimEnd() + '…';
  return `<span class="logo ph${sm ? ' sm' : ''}" style="background:hsl(${hash(n) % 360} 55% 38%)" title="${esc(n)}" aria-hidden="true">${esc(label)}</span>`;
};
const fmtV = k => k >= 1000 ? (k / 1000).toFixed(k >= 9950 ? 0 : 1).replace(/\.0$/, '') + 'M' : k + 'K';
const yrs = s => s.y + (s.e ? (s.e === s.y ? '' : '–' + s.e) : '–');
const hash = str => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

let S = [], NO1 = [], byTitle = new Map();
const F = Object.assign({fam: FK.slice(), from: 1950, to: NOW, ctry: 'all', nt: 'all', q: ''}, store.get('filters', {}));
const pass = s => F.fam.includes(s.f) && s.y >= F.from && s.y <= F.to &&
  (F.ctry === 'all' || (F.ctry === 'other' ? s.c !== 'US' && s.c !== 'UK' : s.c === F.ctry)) &&
  (F.nt === 'all' || s.nt === F.nt);

/* ---------- shared filters ---------- */
function renderFilters() {
  document.querySelectorAll('.filters').forEach(box => {
    const top = box.dataset.f === 'top';
    box.innerHTML = `<div class="chips" role="group" aria-label="Genre families">${FK.map(k => `<button type="button" data-fam="${k}" aria-pressed="${F.fam.includes(k)}"><i class="dot" style="background:${FAM[k][1]}"></i>${FAM[k][0]}</button>`).join('')}</div>
    <div class="ctl">
     <label class="l">Premiered <input type="number" data-k="from" min="1950" max="${NOW}" value="${F.from}" aria-label="Premiered from"> to <input type="number" data-k="to" min="1950" max="${NOW}" value="${F.to}" aria-label="Premiered to"></label>
     <label class="l">Made in <select data-k="ctry"><option value="all">Anywhere</option><option value="US">United States</option><option value="UK">United Kingdom</option><option value="other">Elsewhere</option></select></label>
     <label class="l">First aired on <select data-k="nt"><option value="all">Any network</option><option>Broadcast</option><option>Cable</option><option>Premium</option><option>Streaming</option><option value="Outside the US">Outside the US</option></select></label>
     ${top ? `<input type="search" data-k="q" placeholder="Search shows, people, places" aria-label="Search shows" value="${esc(F.q)}">` : ''}
     <button type="button" class="btn" data-clear>Clear filters</button>
    </div>`;
    box.querySelector('[data-k=ctry]').value = F.ctry;
    box.querySelector('[data-k=nt]').value = F.nt;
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
    Object.assign(F, {fam: FK.slice(), from: 1950, to: NOW, ctry: 'all', nt: 'all', q: ''});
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
  }
  show(current, true);
}

/* ---------- posters and summaries from Wikipedia ---------- */
// Live on github.io: each show's poster or title art and a short summary come from its Wikipedia article.
// Where Wikipedia can't be reached (like the claude.ai preview) every show keeps its own drawn title art.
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
        out = {u: img, r: th && th.height ? +(th.width / th.height).toFixed(2) : 0, x: (pg.extract || '').slice(0, 700), w: pg.title};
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
const PAL = {comedy: [20, 55, 62, 48], drama: [215, 280, 38, 22], crime: [205, 235, 30, 12], scifi: [190, 285, 36, 12], horror: [345, 375, 30, 7], action: [5, 35, 44, 18], anim: [0, 360, 56, 40], kids: [150, 210, 50, 34], reality: [285, 335, 46, 24], talk: [195, 225, 34, 18]};
function artVars(s) {
  const h = hash(s.t), [a, b, l1, l2] = PAL[s.f];
  const h1 = (a + h % (b - a + 1)) % 360, h2 = (h1 + 18 + (h >> 8) % 40) % 360;
  return `--c1:hsl(${h1} 62% ${l1}%);--c2:hsl(${h2} 66% ${l2}%)`;
}
function paintPoster(el, s, opt) {
  const K = {comedy: .58, drama: .56, crime: .56, scifi: .95, horror: .52, action: .42, anim: .58, kids: .58, reality: .56, talk: .56}[s.f];
  const longest = Math.max(...s.t.split(/\s+/).map(w => w.length)), L = s.t.length;
  const fs = Math.max(6.5, Math.min(24, 118 / Math.pow(L, .62) * (.58 / K), 84 / (longest * K)));
  el.className = 'poster f-' + s.f + (opt ? ' ' + opt : '');
  el.setAttribute('style', artVars(s) + `;--fs:${fs.toFixed(1)}`);
  el.innerHTML = `<div class="tex"></div><div class="glow"></div><span class="bdg">${logo(s.ng, 1)}</span><div class="ttl"></div><div class="sub">${s.y}${s.e ? '' : ' · still running'}${s.m ? ' · limited series' : ''}</div>`;
  el.querySelector('.ttl').textContent = s.t;
  el.dataset.t = s.t;
  wiki(s).then(w => {
    if (!w.u || el.dataset.t !== s.t) return;
    const im = new Image(); im.alt = ''; im.decoding = 'async';
    im.onload = () => {
      if (el.dataset.t !== s.t || el.querySelector('img.pimg,img.plg')) return;
      const r = im.naturalWidth / (im.naturalHeight || 1);
      if (r > 1.15) { // a wide title logo or title card: show it as the title art, Netflix style
        im.className = 'plg'; const plate = document.createElement('div'); plate.className = 'plate'; plate.append(im);
        el.append(plate); el.classList.add('has-logo');
      } else { im.className = 'pimg'; el.append(im); el.classList.add('has-img'); }
    };
    im.src = w.u;
  });
}

/* ---------- browse ---------- */
const lazy = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { lazy.unobserve(e.target); paintPoster(e.target, S[+e.target.dataset.sid]); } }), {rootMargin: '300px'}) : null;
function shelf(title, list, top10) {
  if (list.length < 4) return '';
  const id = 'sh' + (hash(title) % 1e6);
  return `<section class="shelf"><div class="hd"><h3>${esc(title)}</h3><div class="nav"><button type="button" class="btn" data-scroll="${id}" data-d="-1" aria-label="Back">‹</button><button type="button" class="btn" data-scroll="${id}" data-d="1" aria-label="More">›</button></div></div>
   <div class="rowx${top10 ? ' top10' : ''}" id="${id}">${list.map((s, i) => `<button type="button" data-open="${s.id}" aria-label="${esc(s.t)}">${top10 ? `<span class="n" aria-hidden="true">${i + 1}</span>` : ''}<div class="poster ph" data-sid="${s.id}"></div><small>${s.i.toFixed(1)} · ${esc(s.n[0])}</small></button>`).join('')}</div></section>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-scroll]');
  if (!b) return;
  const r = $(b.dataset.scroll);
  r.scrollBy({left: +b.dataset.d * r.clientWidth * .85, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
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
  $('hero').setAttribute('style', artVars(s));
  $('hero').innerHTML = `<div class="poster" id="heroPoster"></div><div><p class="meta">${logo(s.ng, 1)}${esc(yrs(s))} · ${esc(FAM[s.f][0])} · ${s.i.toFixed(1)} on IMDb</p><h2>${esc(s.t)}</h2><p id="heroSum">${esc(s.g.join(' · '))}. Created by ${esc(s.cr.join(', '))}. Starring ${esc(s.a.slice(0, 3).join(', '))}.</p><div class="ctl" style="margin-bottom:0"><button type="button" class="btn pri" data-open="${s.id}">More info</button><button type="button" class="btn" id="heroNext">Show me another</button></div></div>`;
  paintPoster($('heroPoster'), s);
  wiki(s).then(w => { if (w.x && heroShow === s && $('heroSum')) { let t = w.x.replace(/\s+/g, ' '); if (t.length > 300) t = t.slice(0, 300).replace(/\s\S*$/, '') + '…'; $('heroSum').textContent = t; } });
  $('heroNext').onclick = () => { const pool = S.filter(x => x.v >= 100 && x !== heroShow); heroShow = pick(pool); drawBrowse(); };
  const shelves = [
    lastS ? ['Because you looked at ' + lastS.t, lastS.sim.map(i => S[i])] : null,
    ['Top 10 rated on IMDb', by(x => x.v >= 40, rate, 10), true],
    ['Most watched around the world', by(() => true, votes)],
    ['New since 2020', by(x => x.y >= 2020, votes)],
    ['Still running', by(x => !x.e, votes)],
    ['Emmy winners', by(x => x.w.length, (a, b) => b.w.length - a.w.length || b.v - a.v, 40)],
    ['Limited series', by(x => x.m, votes)],
    ...FK.map(f => [FAM[f][0], by(x => x.f === f, votes)]),
    ['From Britain', by(x => x.c === 'UK', votes)],
    ['From around the world', by(x => x.c !== 'US' && x.c !== 'UK', votes)],
    ['Classic TV, before 1980', by(x => x.y < 1980, votes)],
    ['Hidden gems: rated 8.3 or better, fewer ratings', by(x => x.i >= 8.3 && x.v < 60, rate)]
  ].filter(Boolean);
  $('shelves').innerHTML = shelves.map(([t, l, top]) => shelf(t, l, top)).join('');
  $('shelves').querySelectorAll('.poster.ph').forEach(p => { if (lazy) lazy.observe(p); else paintPoster(p, S[+p.dataset.sid]); });
}

/* ---------- show details ---------- */
const dlg = $('dlg');
$('dClose').onclick = () => dlg.close();
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
function openShow(s) {
  const em = s.w.length ? s.w.map(w => ({D: 'Drama', C: 'Comedy', L: 'Limited'}[w[0]] + ' ' + w.slice(1))).join(', ') : '';
  $('dBody').innerHTML = `<div class="poster" id="dPoster"></div>
  <div>
   <h3 id="dTitle">${esc(s.t)}</h3>
   <p class="meta">${logo(s.ng, 1)}${esc(yrs(s))} · ${esc(s.n.join(', '))} · ${esc(CN[s.c] || s.c)}${s.m ? ' · Limited series' : ''}</p>
   <div class="chips"><span class="pill" style="cursor:default"><i class="dot" style="background:${FAM[s.f][1]}"></i> ${esc(FAM[s.f][0])}</span>${s.g.map(g => `<span class="pill" style="cursor:default">${esc(g)}</span>`).join('')}</div>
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
   <h3 style="margin-top:14px">Similar shows</h3>
   <div class="chips">${s.sim.slice(0, 8).map(i => `<button type="button" class="pill" data-open="${i}">${esc(S[i].t)}</button>`).join('')}</div>
   <div class="ctl"><button type="button" class="btn" data-onmap="${s.id}">Find on the map</button></div>
  </div>`;
  paintPoster($('dPoster'), s);
  store.set('lastOpened', s.t);
  wiki(s).then(w => {
    if (!dlg.open || $('dTitle').textContent !== s.t) return;
    if (w.x) $('dSum').textContent = w.x;
    if (w.w) { const a = document.createElement('a'); a.href = 'https://en.wikipedia.org/wiki/' + encodeURIComponent(w.w.replace(/ /g, '_')); a.textContent = 'Read more on Wikipedia'; a.rel = 'noopener'; a.target = '_blank'; $('dLink').append(a); }
  });
  if (!dlg.open) dlg.showModal();
}
document.addEventListener('click', e => {
  const o = e.target.closest('[data-open]');
  if (o) { openShow(S[+o.dataset.open]); return; }
  const pp = e.target.closest('[data-person]');
  if (pp) { if (dlg.open) dlg.close(); PP.sel = pp.dataset.person; if (current === 'people') drawPeople(); else location.hash = 'people'; window.scrollTo(0, 0); return; }
  const m = e.target.closest('[data-onmap]');
  if (m) { dlg.close(); MAP.focus = +m.dataset.onmap; MAP.pendingCenter = true; location.hash = 'map'; if (current === 'map') show('map', true); }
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
$('topBy').innerHTML = Object.keys(TOP).map(k => `<button type="button" data-k="${k}">${TOP[k][0]}</button>`).join('');
$('topBy').onclick = e => { const b = e.target.closest('button'); if (!b) return; topBy = b.dataset.k; store.set('topBy', topBy); drawTop(); };
$('topN').onchange = drawTop;
function textMatch(s, q) {
  if (!q) return true;
  q = q.toLowerCase();
  return [s.t, s.n.join(' '), s.cr.join(' '), s.a.join(' '), s.k.join(' '), s.g.join(' '), CN[s.c] || ''].join(' | ').toLowerCase().includes(q);
}
function drawTop() {
  $('topBy').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === topBy));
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
  $('topFacts').innerHTML = `<div><b>${all.length}</b>shows match</div><div><b>${avg.toFixed(1)}</b>average IMDb rating</div><div><b>${all.length ? Math.round(run / all.length * 100) : 0}%</b>still running</div><div><b>${topNet ? esc(topNet[0]) : '–'}</b>launched the most (${topNet ? topNet[1] : 0})</div><div><b>${emm}</b>top-series Emmys between them</div>`;
  $('topBoard').innerHTML = shown.length ? shown.map((s, i) => `<li class="row" tabindex="0" data-open="${s.id}"><span class="rk">${i + 1}</span><span class="t"><b>${esc(s.t)}</b><small>${logo(s.ng, 1)}${esc(yrs(s))} · ${esc(s.n[0])}</small></span><span class="bar"><i style="width:${Math.max(2, (val(s) - min) / (max - min || 1) * 100).toFixed(1)}%;background:${FAM[s.f][1]}"></i></span><span class="v">${esc(fmt(s))}<small>${esc(sub(s))}</small></span></li>`).join('') : '<li class="empty">No shows match these filters.</li>';
}

/* ---------- by year ---------- */
let yrSel = store.get('year', 2008);
function drawYear() {
  const dec = Math.floor(yrSel / 10) * 10;
  $('decades').innerHTML = [1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020].map(d => `<button type="button" data-d="${d}" aria-pressed="${d === dec}">${d}s</button>`).join('');
  const years = []; for (let y = dec; y < dec + 10 && y <= NOW; y++) years.push(y);
  const cnt = years.map(y => S.filter(s => s.y === y).length), mx = Math.max(...cnt, 1);
  const cols = `repeat(${years.length},minmax(0,1fr))`;
  $('yrCols').style.gridTemplateColumns = $('yrTicks').style.gridTemplateColumns = cols;
  $('yrCols').innerHTML = years.map((y, i) => `<button type="button" data-y="${y}" aria-pressed="${y === yrSel}" aria-label="${y}: ${cnt[i]} premieres" title="${y}: ${cnt[i]} premieres"><b style="height:${Math.max(2, cnt[i] / mx * 100)}%"></b></button>`).join('');
  $('yrTicks').innerHTML = years.map(y => `<span>${y === yrSel ? '<b>' + y + '</b>' : "'" + String(y).slice(2)}</span>`).join('');
  const list = S.filter(s => s.y === yrSel).sort((a, b) => b.v - a.v);
  $('yrTitle').textContent = list.length ? `${list[0].t} was ${yrSel}'s biggest premiere` : `No premieres from ${yrSel} on this site`;
  $('yrListTitle').textContent = `Shows that premiered in ${yrSel} (${list.length})`;
  const mv = list.length ? list[0].v : 1;
  $('yrBoard').innerHTML = list.slice(0, 15).map((s, i) => `<li class="row" tabindex="0" data-open="${s.id}"><span class="rk">${i + 1}</span><span class="t"><b>${esc(s.t)}</b><small>${logo(s.ng, 1)}${esc(yrs(s))} · ${esc(s.n[0])}</small></span><span class="bar"><i style="width:${Math.max(2, s.v / mv * 100).toFixed(1)}%;background:${FAM[s.f][1]}"></i></span><span class="v">~${fmtV(s.v)}<small>${s.i.toFixed(1)} on IMDb</small></span></li>`).join('') || '<li class="empty">Nothing yet.</li>';
  const no1 = NO1.find(r => +r[0].slice(0, 4) === yrSel);
  const best = list.slice().sort((a, b) => b.i - a.i)[0];
  const ended = S.filter(s => s.e === yrSel).sort((a, b) => b.v - a.v);
  const m = no1 && byTitle.get(no1[1].toLowerCase());
  $('yrNo1').innerHTML = (no1 ? `<p class="note" style="margin:0">TV's #1 show, ${esc(no1[0])} season (Nielsen)</p><div class="big">${m ? `<a href="#by-year" data-open="${m.id}">${esc(no1[1])}</a>` : esc(no1[1])}</div><p class="note" style="margin-top:0">${esc(no1[2])}${no1[3] ? ` · ${no1[3]} household rating` : ''}</p>` : '<p class="note" style="margin:0">No Nielsen season on record for this year.</p>') +
    (best ? `<p class="note" style="margin:14px 0 0">Best-rated premiere</p><div class="big"><a href="#by-year" data-open="${best.id}">${esc(best.t)}</a></div><p class="note" style="margin-top:0">${best.i.toFixed(1)} on IMDb</p>` : '') +
    (ended.length ? `<p class="note" style="margin:14px 0 4px">Said goodbye in ${yrSel}</p><div class="chips">${ended.slice(0, 8).map(s => `<button type="button" class="pill" data-open="${s.id}">${esc(s.t)}</button>`).join('')}</div>` : '');
}
$('decades').onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = +b.dataset.d; const yrsIn = []; for (let y = d; y < d + 10 && y <= NOW; y++) yrsIn.push(y); yrSel = yrsIn.reduce((a, y) => S.filter(s => s.y === y).length >= S.filter(s => s.y === a).length ? y : a, yrsIn[0]); store.set('year', yrSel); drawYear(); };
$('yrCols').onclick = e => { const b = e.target.closest('button'); if (!b) return; yrSel = +b.dataset.y; store.set('year', yrSel); drawYear(); };

/* ---------- networks ---------- */
let netType = 'all', netOpen = null;
$('netType').innerHTML = ['all', 'Broadcast', 'Cable', 'Premium', 'Streaming', 'Outside the US'].map(t => `<button type="button" data-t="${t}">${t === 'all' ? 'All' : t}</button>`).join('');
$('netType').onclick = e => { const b = e.target.closest('button'); if (!b) return; netType = b.dataset.t; drawNets(); };
$('netSort').onchange = drawNets;
$('netBoard').onclick = e => { const b = e.target.closest('.netrow'); if (!b) return; netOpen = netOpen === b.dataset.n ? null : b.dataset.n; drawNets(); };
function drawNets() {
  $('netType').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === netType));
  const g = {};
  S.forEach(s => { (g[s.ng] = g[s.ng] || []).push(s); });
  let rows = Object.entries(g).map(([n, l]) => ({n, l, t: l[0].nt, c: l.length, r: l.reduce((a, s) => a + s.i, 0) / l.length, w: l.reduce((a, s) => a + s.w.length, 0), v: l.reduce((a, s) => a + s.v, 0), top: l.slice().sort((a, b) => b.v - a.v)[0]}))
    .filter(x => x.c >= 2 && (netType === 'all' || x.t === netType));
  const k = $('netSort').value;
  if (k === 'r') rows = rows.filter(x => x.c >= 4);
  const key = {n: x => x.c + x.v / 1e7, r: x => x.r, w: x => x.w + x.c / 1e3, v: x => x.v}[k];
  rows.sort((a, b) => key(b) - key(a));
  const fmt = {n: x => String(x.c), r: x => x.r.toFixed(2), w: x => String(x.w), v: x => '~' + fmtV(x.v)}[k];
  const sub = {n: x => 'shows', r: x => x.c + ' shows', w: x => 'Emmys', v: x => 'ratings'}[k];
  const mx = rows.length ? key(rows[0]) : 1, mn = k === 'r' ? Math.min(...rows.map(key)) - .3 : 0;
  const lead = rows[0];
  $('netTitle').textContent = lead ? {n: `${lead.n} launched the most shows here`, r: `${lead.n} has the best average rating`, w: `${lead.n} has won the most top-series Emmys`, v: `${lead.n}'s shows have the most IMDb ratings`}[k] : 'No networks';
  $('netBoard').innerHTML = rows.map((x, i) => `<button type="button" class="netrow" data-n="${esc(x.n)}" aria-expanded="${netOpen === x.n}"><span class="rk">${i + 1}</span>${logo(x.n)}<span class="t"><b>${esc(x.n)}</b><small>${esc(x.t)} · biggest: ${esc(x.top.t)}</small></span><span class="bar"><i style="width:${Math.max(2, (key(x) - mn) / (mx - mn || 1) * 100).toFixed(1)}%"></i></span><span class="v">${fmt(x)}<small>${sub(x)}</small></span></button>` +
    (netOpen === x.n ? `<div class="netshows">${x.l.slice().sort((a, b) => b.v - a.v).map(s => `<button type="button" class="pill" data-open="${s.id}">${esc(s.t)} <span style="color:var(--mut)">${s.y}</span></button>`).join('')}</div>` : '')).join('') || '<p class="empty">No networks of this type.</p>';
  const NC = {NBC: '#e9a400', CBS: '#3b6fd8', ABC: '#1fa36a', FOX: '#d64545'};
  $('no1Strip').innerHTML = NO1.map(r => `<span style="background:${NC[r[2]] || '#8b8b98'}" title="${esc(r[0])}: ${esc(r[1])} (${esc(r[2])})"></span>`).join('');
  const cnt = {}; NO1.forEach(r => cnt[r[2]] = (cnt[r[2]] || 0) + 1);
  $('no1Legend').innerHTML = Object.entries(cnt).sort((a, b) => b[1] - a[1]).map(([n, c]) => `<span><i class="dot" style="background:${NC[n] || '#8b8b98'}"></i>${esc(n)} ${c}</span>`).join('');
}

/* ---------- map ---------- */
const MAP = {by: store.get('mapBy', 'sim'), k: 1, ox: 0, oy: 0, focus: null, hover: null, pts: [], groups: [], labels: [], anim: 0, fitted: false, pendingCenter: false};
const MB = [['sim', 'Similar shows'], ['f', 'Genre'], ['ng', 'Network'], ['dec', 'Decade'], ['c', 'Country'], ['cr', 'Creator']];
$('mapBy').innerHTML = MB.map(([k, l]) => `<button type="button" data-k="${k}">${l}</button>`).join('');
$('mapBy').onclick = e => { const b = e.target.closest('button'); if (!b) return; MAP.by = b.dataset.k; store.set('mapBy', MAP.by); MAP.fitted = false; drawMap(); };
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
  const ink = cssColor('--ink'), bg = cssColor('--bg');
  const X = x => x * MAP.k + MAP.ox, Y = y => y * MAP.k + MAP.oy;
  const pts = MAP.pts.slice().sort((a, b) => a.s.v - b.s.v);
  for (const q of pts) {
    const r = rad(q.s), x = X(q.x), y = Y(q.y);
    if (x < -20 || y < -20 || x > w + 20 || y > h + 20) continue;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7);
    ctx.fillStyle = FAM[q.s.f][1]; ctx.globalAlpha = MAP.focus != null && MAP.focus !== q.s.id ? .55 : .9; ctx.fill();
    ctx.globalAlpha = 1; ctx.lineWidth = .8; ctx.strokeStyle = bg; ctx.stroke();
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
  if (MAP.focus != null) {
    const q = MAP.pts.find(q => q.s.id === MAP.focus);
    if (q) { const x = X(q.x), y = Y(q.y), r = rad(q.s) + 5; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.lineWidth = 3; ctx.strokeStyle = '#ffd400'; ctx.stroke(); put(q.s.t, x, y - r - 4, 16, 800); }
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
  // Up or down swipes scroll the page, sideways drags move the map, two fingers do both.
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
    if (q) { tip.style.display = 'block'; tip.innerHTML = `<b>${esc(q.s.t)}</b><small>${logo(q.s.ng, 1)}${esc(yrs(q.s))} · ${q.s.i.toFixed(1)} on IMDb</small>`; tip.style.left = Math.min(m[0] + 14, cv.clientWidth - 270) + 'px'; tip.style.top = (m[1] + 14) + 'px'; }
    else tip.style.display = 'none';
  });
  const end = e => {
    if (e.type === 'pointercancel' && drag && pointers.size === 1) { MAP.ox = drag.ox; MAP.oy = drag.oy; requestAnimationFrame(paintMap); }
    pointers.delete(e.pointerId);
    if (e.type === 'pointerup' && drag && !moved && pointers.size === 0) { const q = hit(...pos(e)); if (q) { MAP.focus = q.s.id; requestAnimationFrame(paintMap); openShow(q.s); } }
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
$('zFit').onclick = () => { MAP.focus = null; fit(); requestAnimationFrame(paintMap); };
$('mapFind').addEventListener('change', e => {
  const s = byTitle.get(e.target.value.trim().toLowerCase());
  if (!s) return;
  if (!pass(s)) { Object.assign(F, {fam: FK.slice(), from: 1950, to: NOW, ctry: 'all', nt: 'all'}); renderFilters(); }
  MAP.focus = s.id; MAP.pendingCenter = true; drawMap();
});
new ResizeObserver(() => { if (current === 'places') requestAnimationFrame(paintPlaces); if (current === 'map') requestAnimationFrame(paintMap); if (current === 'timeline') drawTL(); }).observe($('main'));

/* ---------- timeline ---------- */
const tcv = $('tlCv'), tctx = tcv.getContext('2d');
let TL = {bars: []};
const probe = document.createElement('span');
probe.hidden = true; document.body.append(probe);
const cssColor = v => { probe.style.color = `var(${v})`; probe.hidden = false; const c = getComputedStyle(probe).color; probe.hidden = true; return c; };
function drawTL() {
  if (current !== 'timeline') return;
  const W = $('tlStage').clientWidth, Y0 = 1950, Y1 = NOW + 1, left = 10, right = 14, top = 34, rowH = 17;
  const xs = y => left + (y - Y0) / (Y1 - Y0) * (W - left - right);
  const vis = S.filter(pass).sort((a, b) => b.v - a.v).slice(0, +$('tlN').value);
  const bars = []; let y = top;
  const heads = [];
  tctx.font = '600 11px Figtree,system-ui,sans-serif';
  for (const f of FK) {
    const l = vis.filter(s => s.f === f).sort((a, b) => a.y - b.y || (b.e || NOW) - (a.e || NOW));
    if (!l.length) continue;
    heads.push([f, y]); y += 22;
    const rows = [], lanes = [];
    for (const s of l) {
      const x0 = xs(s.y), x1 = Math.max(x0 + 4, xs((s.e || NOW) + 1));
      const tw = Math.min(tctx.measureText(s.t).width + 6, 90);
      let r = rows.findIndex(end => end + 3 <= x0);
      if (r < 0) { r = rows.length; rows.push(0); lanes.push([]); }
      rows[r] = Math.max(x1 + (s.e ? 0 : 6), x0 + tw);
      const b = {s, x0, x1, y: y + r * rowH};
      lanes[r].push(b); bars.push(b);
    }
    for (const lane of lanes) lane.forEach((b, i) => { b.room = (lane[i + 1] ? lane[i + 1].x0 : W) - b.x0 - 4; });
    y += rows.length * rowH + 12;
  }
  const H = y + 10, d = window.devicePixelRatio || 1;
  tcv.style.height = H + 'px';
  tcv.width = Math.round(W * d); tcv.height = Math.round(H * d);
  tctx.setTransform(d, 0, 0, d, 0, 0);
  const ink = cssColor('--ink'), mut = cssColor('--mut'), line = cssColor('--line');
  tctx.clearRect(0, 0, W, H);
  tctx.font = '13px Figtree,system-ui,sans-serif';
  for (let yr = 1950; yr <= NOW; yr += 10) {
    const x = xs(yr); tctx.fillStyle = line; tctx.fillRect(x, top - 6, 1, H - top);
    tctx.fillStyle = mut; tctx.fillText(String(yr), x + 3, 18);
  }
  for (const [f, hy] of heads) { tctx.font = '800 15px Figtree,system-ui,sans-serif'; tctx.fillStyle = ink; tctx.fillText(`${FAM[f][0]} (${vis.filter(s => s.f === f).length})`, left, hy + 14); }
  tctx.font = '600 11px Figtree,system-ui,sans-serif';
  for (const b of bars) {
    tctx.fillStyle = FAM[b.s.f][1];
    tctx.fillRect(b.x0, b.y, b.x1 - b.x0, 6);
    if (!b.s.e) { tctx.beginPath(); tctx.moveTo(b.x1, b.y - 1); tctx.lineTo(b.x1 + 5, b.y + 3); tctx.lineTo(b.x1, b.y + 7); tctx.fill(); }
    let t = b.s.t;
    if (tctx.measureText(t).width > b.room) { while (t.length > 3 && tctx.measureText(t + '…').width > b.room) t = t.slice(0, -1); t = t.length > 3 ? t + '…' : ''; }
    if (t) { tctx.fillStyle = ink; tctx.fillText(t, b.x0, b.y + 16); }
  }
  TL.bars = bars;
}
$('tlN').value = store.get('tlN', '150');
$('tlN').onchange = () => { store.set('tlN', $('tlN').value); drawTL(); };
{
  const at = e => { const r = tcv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; return TL.bars.find(b => x >= b.x0 - 2 && x <= Math.max(b.x1, b.x0 + Math.min(b.room, 60)) + 2 && y >= b.y - 3 && y <= b.y + 18); };
  tcv.addEventListener('pointermove', e => {
    const b = at(e), tip = $('tlTip');
    if (!b) { tip.style.display = 'none'; return; }
    const r = $('tlStage').getBoundingClientRect();
    tip.style.display = 'block';
    tip.innerHTML = `<b>${esc(b.s.t)}</b><small>${logo(b.s.ng, 1)}${esc(yrs(b.s))} · ${b.s.S} seasons, ${b.s.E.toLocaleString()} episodes</small>`;
    tip.style.left = Math.min(e.clientX - r.left + 14, r.width - 270) + 'px'; tip.style.top = (e.clientY - r.top + $('tlStage').scrollTop + 14) + 'px';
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
function fillCard(el, s) { paintPoster(el.querySelector('.poster'), s); el.querySelector('b').textContent = s.t; el.querySelector('.nt').innerHTML = logo(s.ng, 1) + esc(s.n[0]); el.querySelector('.ans').textContent = ''; el.classList.remove('ok', 'no'); el.disabled = false; el.setAttribute('aria-label', s.t); }
function startHL() {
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
   <div class="ctl"><button type="button" class="btn pri" id="hlNext" hidden>Next</button></div>`;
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
    $('hlMsg').textContent = ''; $('hlMsg').className = 'msg'; $('hlNext').hidden = true;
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
    $('hlScore').textContent = st.score; $('hlNext').hidden = false; $('hlNext').focus();
  });
  $('hlNext').onclick = () => round(HL.style === 'stay' && st.win ? st.win : null);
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
  $('hlBody').innerHTML = `<p class="note">Five questions, the same for everyone today, from well-known shows. A new set comes at midnight.</p>
   <div class="score"><div><b id="dScore">0/5</b>today</div><div><b id="dRound">1</b>question</div></div>
   <p class="q" id="hlQtext"></p><div class="duel">${cardHTML(0)}<span class="vs">or</span>${cardHTML(1)}</div>
   <p class="msg" id="hlMsg" aria-live="polite"></p><div class="ctl"><button type="button" class="btn pri" id="hlNext" hidden>Next</button><button type="button" class="btn" id="dCopy" hidden>Copy my result</button></div>`;
  const cards = [...$('hlBody').querySelectorAll('.card2')];
  const done = () => {
    const sc = res.filter(Boolean).length;
    $('dScore').textContent = `${sc}/5`;
    $('hlQtext').textContent = `You got ${sc} of 5 today.`;
    $('hlMsg').textContent = res.map(r => r ? '✓' : '✗').join(' ');
    $('hlMsg').className = 'msg';
    $('hlBody').querySelector('.duel').hidden = true; $('hlNext').hidden = true; $('dCopy').hidden = false;
  };
  $('dCopy').onclick = () => {
    const txt = `Prime Time daily five, ${day}: ${res.filter(Boolean).length}/5 ` + res.map(r => r ? '🟩' : '🟥').join('');
    if (navigator.clipboard) navigator.clipboard.writeText(txt).then(() => { $('dCopy').textContent = 'Copied'; }, () => { $('dCopy').textContent = 'Copy blocked here'; });
  };
  function round() {
    const i = res.length;
    if (i >= rounds.length) return done();
    const {k, pr} = rounds[i];
    $('dRound').textContent = i + 1; $('dScore').textContent = `${res.filter(Boolean).length}/5`;
    $('hlQtext').textContent = Q[k].q;
    cards.forEach((c, j) => fillCard(c, pr[j]));
    $('hlMsg').textContent = ''; $('hlMsg').className = 'msg'; $('hlNext').hidden = true;
  }
  cards.forEach((c, j) => c.onclick = () => {
    if (c.disabled) return;
    const {k, pr} = rounds[res.length], right = better(pr[j], pr[1 - j], k);
    cards.forEach((cc, x) => { cc.disabled = true; cc.querySelector('.ans').textContent = Q[k].fmt(Q[k].val(pr[x])) + ' ' + Q[k].lab; cc.classList.add(better(pr[x], pr[1 - x], k) ? 'ok' : 'no'); });
    res.push(right); store.set('daily', {day, res});
    $('hlMsg').textContent = right ? 'Right!' : 'Not this time.'; $('hlMsg').className = 'msg ' + (right ? 'ok' : 'no');
    $('dScore').textContent = `${res.filter(Boolean).length}/5`;
    $('hlNext').textContent = res.length >= 5 ? 'See my score' : 'Next'; $('hlNext').hidden = false; $('hlNext').focus();
  });
  $('hlNext').onclick = round;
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
    $('tLine').innerHTML = key === 'y' ? h : h;
  };
  const deal = () => {
    for (let t = 0; t < 500; t++) {
      const i = Math.floor(Math.random() * left.length), s = left[i];
      if (line.some(x => Math.abs(val(x) - val(s)) <= tie)) continue;
      left.splice(i, 1); cur = s; break;
    }
    if (!cur) { over = true; $('hlMsg').textContent = 'You placed every show!'; return; }
    paintPoster($('tDeal').querySelector('.poster'), cur);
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
function buildPeople() {
  PP.idx = new Map();
  const add = (n, id, r) => { if (!PP.idx.has(n)) PP.idx.set(n, {n, a: [], c: []}); const p = PP.idx.get(n); if (!p[r].includes(id)) p[r].push(id); };
  S.forEach(s => { s.a.forEach(n => add(n, s.id, 'a')); s.cr.forEach(n => add(n, s.id, 'c')); });
  $('allPeople').innerHTML = [...PP.idx.keys()].sort().map(n => `<option value="${esc(n)}">`).join('');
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
  // breadth-first search over people and shows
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
  out.innerHTML = `<p class="big" style="font-size:28px;margin:12px 0 0">${ch.length} ${ch.length === 1 ? 'step' : 'steps'} apart</p><div class="chain"><button type="button" class="pill p" data-person="${esc(A.n)}">${esc(A.n)}</button>` +
    ch.map(([, sid, n]) => `<span class="arr">in</span><button type="button" class="pill" data-open="${sid}">${esc(S[sid].t)}</button><span class="arr">with</span><button type="button" class="pill p" data-person="${esc(n)}">${esc(n)}</button>`).join('') + '</div>';
}
$('ppGo').onclick = () => drawChain(findPerson($('ppA').value), findPerson($('ppB').value));
$('ppRand').onclick = () => {
  const big = [...PP.idx.values()].filter(p => p.a.length >= 2);
  for (let t = 0; t < 50; t++) {
    const A = pick(big), B = pick(big), ch = A !== B && connect(A, B);
    if (ch && ch.length >= 3) { $('ppA').value = A.n; $('ppB').value = B.n; drawChain(A, B); return; }
  }
};
[$('ppA'), $('ppB')].forEach(el => el.addEventListener('keydown', e => { if (e.key === 'Enter') $('ppGo').click(); }));
$('ppFind').addEventListener('change', () => { const p = findPerson($('ppFind').value); if (p) { PP.sel = p.n; drawPeople(); } });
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
     <ol class="board" style="margin-top:10px">${list.map(s => `<li class="row" tabindex="0" data-open="${s.id}"><span class="rk">${s.y}</span><span class="t"><b>${esc(s.t)}</b><small>${logo(s.ng, 1)}${esc(yrs(s))} · ${p.c.includes(s.id) ? (p.a.includes(s.id) ? 'creator and cast' : 'creator') : 'cast'}</small></span><span class="bar"><i style="width:${(s.i * 10).toFixed(0)}%;background:${FAM[s.f][1]}"></i></span><span class="v">${s.i.toFixed(1)}<small>on IMDb</small></span></li>`).join('')}</ol>
     ${often.length ? `<p class="note" style="margin:14px 0 6px">Worked together more than once</p><div class="chips">${often.map(([m, l]) => `<button type="button" class="pill" data-person="${esc(m)}">${esc(m)} <span style="color:var(--mut)">${l.length}</span></button>`).join('')}</div>` : ''}
     <div class="ctl"><button type="button" class="btn" id="ppUseA">Connect from ${esc(p.n)}</button></div>`;
    $('ppUseA').onclick = () => { $('ppA').value = p.n; $('ppB').focus(); };
    $('ppTitle').textContent = p.n;
  } else { $('ppCard').hidden = true; $('ppTitle').textContent = 'The people who connect TV'; }
  const rows = [...PP.idx.values()].filter(x => x[PP.role].length >= 2).sort((a, b) => b[PP.role].length - a[PP.role].length || a.n.localeCompare(b.n)).slice(0, 40);
  $('ppBoard').innerHTML = rows.map((x, i) => `<li class="row" tabindex="0" data-person="${esc(x.n)}"><span class="rk">${i + 1}</span><span class="t"><b>${esc(x.n)}</b><small>${x[PP.role].map(id => esc(S[id].t)).slice(0, 4).join(', ')}${x[PP.role].length > 4 ? '…' : ''}</small></span><span class="bar"><i style="width:${(x[PP.role].length / rows[0][PP.role].length * 100).toFixed(0)}%"></i></span><span class="v">${x[PP.role].length}<small>shows</small></span></li>`).join('');
}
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
const PLs = {reg: store.get('plReg', 'world'), era: store.get('plEra', '1950'), year: null, k: 1, ox: 0, oy: 0, dots: [], play: null};
$('plRegion').innerHTML = Object.entries(REG).map(([k, r]) => `<button type="button" data-k="${k}">${r[0]}</button>`).join('');
$('plEra').innerHTML = ERAS.map(([k, l]) => `<button type="button" data-k="${k}">${l}</button>`).join('');
$('plRegion').onclick = e => { const b = e.target.closest('button'); if (!b) return; PLs.reg = b.dataset.k; store.set('plReg', PLs.reg); PLs.fit = true; drawPlaces(); };
$('plEra').onclick = e => { const b = e.target.closest('button'); if (!b) return; PLs.era = b.dataset.k; store.set('plEra', PLs.era); PLs.year = null; stopPlay(); drawPlaces(); };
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
  yr.value = PLs.year == null ? era[2] : PLs.year;
  const [w0, w1] = plWindow();
  $('plYearOut').textContent = PLs.year == null ? 'whole era' : yspan(PLs.year, PLs.year);
  const vis = S.filter(pass);
  const dots = [];
  for (const s of vis) for (const p of s.pl || []) if (p[3] >= w0 && p[2] <= w1) dots.push({s, lat: p[0], lon: p[1], a: p[2], b: p[3], place: p[4]});
  PLs.dots = dots;
  const shows = [...new Set(dots.map(d => d.s))].sort((a, b) => b.v - a.v);
  $('plCount').textContent = `${shows.length} shows`;
  const when = PLs.year == null ? era[4] : 'in ' + yspan(PLs.year, PLs.year);
  $('plTitle').textContent = shows.length ? `${shows.length} ${shows.length === 1 ? 'show is' : 'shows are'} set ${when}` : `No shows are set ${when}`;
  $('plListTitle').textContent = `The biggest shows set ${when}`;
  $('plBoard').innerHTML = shows.slice(0, 20).map((s, i) => { const here = dots.filter(d => d.s === s); return `<li class="row" tabindex="0" data-open="${s.id}"><span class="rk">${i + 1}</span><span class="t"><b>${esc(s.t)}</b><small>${logo(s.ng, 1)}${esc([...new Set(here.map(d => d.place))].join(', '))}</small></span><span class="bar"><i style="width:${(s.v / shows[0].v * 100).toFixed(1)}%;background:${FAM[s.f][1]}"></i></span><span class="v">${yspan(Math.min(...here.map(d => d.a)), Math.max(...here.map(d => d.b)))}<small>in the story</small></span></li>`; }).join('') || '<li class="empty">Try another era or clear the filters.</li>';
  if (!quick) {
    const worlds = new Map();
    vis.forEach(s => (s.wo || []).forEach(w => { if (!worlds.has(w)) worlds.set(w, []); worlds.get(w).push(s); }));
    $('plWorlds').innerHTML = [...worlds.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])).map(([w, l]) => `<p style="margin:10px 0 4px"><b>${esc(w)}</b></p><div class="chips">${l.map(s => `<button type="button" class="pill" data-open="${s.id}">${esc(s.t)}</button>`).join('')}</div>`).join('');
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
    const ring = (r, fill) => { pctx.beginPath(); for (let i = 0; i < r.length; i += 2) { const [x, y] = X(r[i], r[i + 1]); i ? pctx.lineTo(x, y) : pctx.moveTo(x, y); } pctx.closePath(); };
    pctx.fillStyle = land; pctx.strokeStyle = edge; pctx.lineWidth = .8;
    for (const r of GEO.data.land) { ring(r); pctx.fill(); pctx.stroke(); }
    if (PLs.k / PLs.k0 > 0 && PLs.reg !== 'eu' && PLs.reg !== 'asia') { pctx.lineWidth = .5; for (const r of GEO.data.states) { ring(r); pctx.stroke(); } }
  }
  // spread dots that share a place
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
  // labels for the biggest shows and the busiest places
  const taken = [];
  const put = (txt, x, y, size, wt, col) => {
    pctx.font = `${wt} ${size}px Figtree,system-ui,sans-serif`;
    const tw = pctx.measureText(txt).width, box = [x - tw / 2 - 2, y - size, x + tw / 2 + 2, y + 4];
    if (box[0] < 0 || box[2] > w || box[1] < 0 || box[3] > h || taken.some(b => !(box[2] < b[0] || box[0] > b[2] || box[3] < b[1] || box[1] > b[3]))) return false;
    taken.push(box); pctx.lineWidth = 3.5; pctx.lineJoin = 'round'; pctx.strokeStyle = land; pctx.strokeText(txt, x - tw / 2, y); pctx.fillStyle = col || ink; pctx.fillText(txt, x - tw / 2, y); return true;
  };
  const places = [...groups.values()].sort((a, b) => b.length - a.length);
  for (const g of places.slice(0, 14)) { const [x, y] = X(g[0].lon, g[0].lat); put(`${g[0].place} ${g.length}`, x, y + 22 * r0, 12, 700, mut); }
  let n = 0;
  for (const q of PLs.drawn.slice().sort((a, b) => b.dt.s.v - a.dt.s.v)) { if (n > 26 * Math.max(1, PLs.k / PLs.k0)) break; if (put(q.dt.s.t, q.x, q.y - q.r - 3, 12.5, 600)) n++; }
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
    if (q) { tip.style.display = 'block'; tip.innerHTML = `<b>${esc(q.dt.s.t)}</b><small>${esc(q.dt.place)}, ${yspan(q.dt.a, q.dt.b)} in the story · ${logo(q.dt.s.ng, 1)}aired ${esc(yrs(q.dt.s))}</small>`; tip.style.left = Math.min(m[0] + 14, pcv.clientWidth - 270) + 'px'; tip.style.top = (m[1] + 14) + 'px'; }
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
}

/* ---------- routing ---------- */
const VIEWS = ['browse', 'top', 'by-year', 'networks', 'map', 'places', 'people', 'timeline', 'higher-or-lower'];
let current = null;
function show(v, again) {
  if (!VIEWS.includes(v)) v = 'browse';
  const changed = v !== current;
  current = v;
  VIEWS.forEach(x => $('v-' + x).hidden = x !== v);
  document.querySelectorAll('nav a').forEach(a => a.setAttribute('aria-current', a.getAttribute('href') === '#' + v ? 'page' : 'false'));
  if (v === 'browse' && (changed || !again)) drawBrowse();
  if (v === 'top') drawTop();
  if (v === 'by-year') drawYear();
  if (v === 'networks') drawNets();
  if (v === 'map') drawMap();
  if (v === 'timeline') drawTL();
  if (v === 'places') drawPlaces();
  if (v === 'people') drawPeople();
  if (v === 'higher-or-lower' && changed && !again) startHL();
  if (v === 'higher-or-lower' && again && changed) startHL();
}
window.addEventListener('hashchange', () => show(location.hash.slice(1)));

fetch('data.json').then(r => r.json()).then(d => {
  S = d.shows; NO1 = d.no1;
  S.forEach((s, i) => {
    s.id = i;
    s.ng = s.n[0] === 'HBO' || s.n[0] === 'HBO Max' ? 'HBO / Max' : s.n[0];
    s.nt = NTYPE[s.ng] || (s.c === 'US' ? 'Cable' : 'Outside the US');
    s.run = (s.e || NOW) - s.y + 1;
    byTitle.set(s.t.toLowerCase(), s);
  });
  $('allTitles').innerHTML = S.map(s => `<option value="${esc(s.t)}">`).join('');
  buildPeople();
  GEO.url = 'geo.json';
  $('loading').remove();
  renderFilters();
  show(location.hash.slice(1));
}).catch(() => { $('loading').textContent = 'The show list could not load. Try reloading the page.'; });
}
