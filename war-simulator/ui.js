// Field Command interface: menus, map drawing, controls, results and replay.
{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const n0 = v => Math.round(v).toLocaleString('en-US');
const DEM = {};
const loadDem = async id => DEM[id] || (DEM[id] = await (await fetch(`dem/${id}.json`)).json());
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const SPEEDS = [0, 1, 2, 4, 8], TIMESCALE = 30, DT = 2;
const DEG = Math.PI / 180;
const S = { screen: 'home', battle: null, side: 'A', whatifs: new Set(), extra: [], G: null, opts: null, speed: 2, sel: new Set(), charge: false, showPlan: false, replay: null, lastLog: 0, feed: [], histDone: new Set(), draft: null, tc: null, cam: { x: 0, y: 0, z: 1 } };

// ------------------------------------------------------------------ terrain drawing
function niceStep(r) { for (const s of [1, 2, 2.5, 5, 10, 20]) if (r / s <= 26) return s; return 25; }
function hash(i, j) { let h = i * 374761393 + j * 668265263; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function renderTerrain(battle, T, maxPx = 2400) {
  const s = Math.min(maxPx / T.W, maxPx / T.H, 0.6);
  const w = Math.round(T.W * s), h = Math.round(T.H * s);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d'), img = ctx.createImageData(w, h), px = img.data;
  const E = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) E[y * w + x] = FC.elevAt(T, x / s, y / s);
  const land = battle.land || (battle.winter || battle.id === 'austerlitz' ? 'winter' : 'green'), winter = land === 'winter';
  const pal = winter ? [[206, 207, 192], [192, 196, 176], [214, 210, 196], [186, 188, 170]] : land === 'dry' ? [[214, 196, 150], [202, 186, 140], [222, 206, 162], [196, 178, 134], [208, 194, 146]] : [[182, 194, 128], [200, 198, 140], [166, 184, 116], [196, 182, 126], [176, 190, 120]];
  const ci = niceStep(T.hi - T.lo), ang = 0.35;
  const ca = Math.cos(ang), sa = Math.sin(ang), L = [-0.55, -0.6, 0.58];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x, e = E[k];
    const gx = (E[y * w + Math.min(w - 1, x + 1)] - E[y * w + Math.max(0, x - 1)]) * s / 2 * 3.2;
    const gy = (E[Math.min(h - 1, y + 1) * w + x] - E[Math.max(0, y - 1) * w + x]) * s / 2 * 3.2;
    const nl = Math.hypot(gx, gy, 1), lam = (-gx * L[0] - gy * L[1] + L[2]) / nl;
    const sh = 0.62 + 0.62 * lam;
    // patchwork of fields on a rotated grid
    const wx = x / s, wy = y / s, fx = (wx * ca + wy * sa) / 170, fy = (-wx * sa + wy * ca) / 120;
    const fc = pal[(hash(Math.floor(fx), Math.floor(fy)) * pal.length) | 0];
    const t = (e - T.lo) / (T.hi - T.lo + 1e-6);
    let r = fc[0] * (0.92 + 0.12 * t), g = fc[1] * (0.95 + 0.06 * t), b = fc[2] * (0.92 + 0.1 * t);
    r *= sh; g *= sh; b *= sh;
    // contour lines
    const lv = Math.floor(e / ci), lr = Math.floor(E[y * w + Math.min(w - 1, x + 1)] / ci), ld = Math.floor(E[Math.min(h - 1, y + 1) * w + x] / ci);
    if (lv !== lr || lv !== ld) { const major = Math.max(lv, lr, ld) % 4 === 0; const f = major ? 0.62 : 0.8; r = r * f + 60 * (1 - f); g = g * f + 40 * (1 - f); b = b * f + 20 * (1 - f); }
    px[k * 4] = r; px[k * 4 + 1] = g; px[k * 4 + 2] = b; px[k * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  ctx.save(); ctx.scale(s, s);
  const rnd = FC.rng(7);
  const shape = f => { ctx.beginPath(); if (f.poly) { f.poly.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); } else ctx.arc(f.c[0], f.c[1], f.r || (f.big ? 65 : 40), 0, 7); };
  const bbox = f => { if (!f.poly) { const r = f.r || 40; return [f.c[0] - r, f.c[1] - r, f.c[0] + r, f.c[1] + r]; } let a = [1e9, 1e9, -1e9, -1e9]; for (const [x, y] of f.poly) a = [Math.min(a[0], x), Math.min(a[1], y), Math.max(a[2], x), Math.max(a[3], y)]; return a; };
  // frozen ponds
  for (const f of T.ice) { shape(f); ctx.fillStyle = '#d2e3ea'; ctx.fill(); ctx.strokeStyle = '#7d9aa8'; ctx.lineWidth = 3; ctx.stroke(); ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(90,120,135,.5)'; ctx.lineWidth = 2; const [x0, y0, x1, y1] = bbox(f); for (let i = 0; i < 40; i++) { const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rnd() - .5) * 160, y + (rnd() - .5) * 90); ctx.stroke(); } ctx.restore(); }
  // orchards
  for (const f of T.orchards) { shape(f); ctx.fillStyle = winter ? 'rgba(150,140,110,.35)' : 'rgba(120,150,70,.45)'; ctx.fill(); ctx.save(); ctx.clip(); ctx.fillStyle = winter ? '#6d6a55' : '#4f6e34'; const [x0, y0, x1, y1] = bbox(f); for (let x = x0; x < x1; x += 14) for (let y = y0; y < y1; y += 14) { ctx.beginPath(); ctx.arc(x, y, 3.2, 0, 7); ctx.fill(); } ctx.restore(); }
  // woods with a canopy of trees
  for (const f of T.woods) {
    shape(f); ctx.fillStyle = winter ? '#6f7a5e' : '#567a3e'; ctx.fill();
    ctx.save(); ctx.clip(); const [x0, y0, x1, y1] = bbox(f), n = (x1 - x0) * (y1 - y0) / 150;
    for (let i = 0; i < n; i++) { const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0), r = 5 + rnd() * 5; ctx.fillStyle = winter ? (rnd() < .5 ? '#56604a' : '#7d866a') : (rnd() < .5 ? '#3f5f2c' : '#6b8f48'); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
    ctx.restore(); shape(f); ctx.strokeStyle = winter ? '#47503b' : '#34502a'; ctx.lineWidth = 2.5; ctx.stroke();
  }
  // rivers, crossable only at bridges (where roads cross)
  for (const r of T.rivers || []) for (const [col, w] of [['#3c6a94', r.w + 12], ['#6c9cc8', r.w]]) { ctx.beginPath(); r.pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }
  // streams
  for (const r of T.streams) { ctx.beginPath(); r.pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.strokeStyle = '#4b7fb3'; ctx.lineWidth = Math.max(2 / s, 7); ctx.lineJoin = 'round'; ctx.stroke(); }
  // roads, fences along fenced roads
  for (const r of T.roads) {
    const path = () => { ctx.beginPath(); r.pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); };
    path(); ctx.strokeStyle = '#6b5a42'; ctx.lineWidth = Math.max(3.2 / s, 15); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
    path(); ctx.strokeStyle = winter ? '#e4dccb' : '#e0cc9a'; ctx.lineWidth = Math.max(1.8 / s, 9); ctx.stroke();
    if (r.fenced) for (const off of [-13, 13]) {
      ctx.beginPath();
      for (let i = 1; i < r.pts.length; i++) { const [ax, ay] = r.pts[i - 1], [bx, by] = r.pts[i], l = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / l * off, ny = (bx - ax) / l * off; ctx.moveTo(ax + nx, ay + ny); ctx.lineTo(bx + nx, by + ny); }
      ctx.strokeStyle = '#4a3b2a'; ctx.lineWidth = Math.max(1.2 / s, 3); ctx.setLineDash([9, 6]); ctx.stroke(); ctx.setLineDash([]);
    }
  }
  // towns and farms
  const house = (x, y, a, bw, bh) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = rnd() < .5 ? '#9a5a45' : '#8d7a66'; ctx.fillRect(-bw / 2, -bh / 2, bw, bh); ctx.strokeStyle = '#3d2a20'; ctx.lineWidth = 1.5; ctx.strokeRect(-bw / 2, -bh / 2, bw, bh); ctx.restore(); };
  for (const f of T.towns) {
    const r = f.r; ctx.beginPath(); ctx.arc(f.c[0], f.c[1], r, 0, 7); ctx.fillStyle = 'rgba(120,100,80,.18)'; ctx.fill();
    const a0 = rnd() * 3; ctx.strokeStyle = '#d6c294'; ctx.lineWidth = 8;
    for (const a of [a0, a0 + 1.6]) { ctx.beginPath(); ctx.moveTo(f.c[0] - Math.cos(a) * r, f.c[1] - Math.sin(a) * r); ctx.lineTo(f.c[0] + Math.cos(a) * r, f.c[1] + Math.sin(a) * r); ctx.stroke(); }
    const n = r * r / 260;
    for (let i = 0; i < n; i++) { const d = Math.sqrt(rnd()) * r * .95, t = rnd() * 7; house(f.c[0] + Math.cos(t) * d, f.c[1] + Math.sin(t) * d, a0 + (rnd() < .5 ? 0 : 1.57), 10 + rnd() * 10, 7 + rnd() * 6); }
  }
  for (const f of T.farms) {
    const k = f.big ? 1.6 : 1, a = rnd() * 3;
    if (f.big) { ctx.save(); ctx.translate(f.c[0], f.c[1]); ctx.rotate(a); ctx.strokeStyle = '#5c5045'; ctx.lineWidth = 3; ctx.strokeRect(-34, -28, 68, 56); ctx.restore(); }
    for (let i = 0; i < 3 + (f.big ? 2 : 0); i++) house(f.c[0] + (rnd() - .5) * 40 * k, f.c[1] + (rnd() - .5) * 34 * k, a, 14 + rnd() * 12, 8 + rnd() * 6);
  }
  // stone walls
  for (const wl of T.walls) { ctx.beginPath(); wl.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.strokeStyle = '#59574f'; ctx.lineWidth = Math.max(2.4 / s, 6); ctx.setLineDash([10, 4]); ctx.stroke(); ctx.setLineDash([]); }
  ctx.restore();
  return { c, s };
}

// ------------------------------------------------------------------ home
const PERIOD = b => b.era === 'anc' ? 'Ancient' : b.era === 'med' ? 'Medieval' : b.era === 'acw' ? 'Civil War' : b.noSquares ? '1700s' : 'Napoleonic';
const YEAR = b => { const m = b.date.match(/(\d+)\s*BC/); return m ? -m[1] : +b.date.match(/(\d{3,4})\s*$/)[1]; };
let thumbQ = [], thumbBusy = false, IO = null;
const thumbCache = {};
async function home() {
  show('home');
  const cards = $('cards'), best = store.get('fc_best', {}), per = S.period || 'All';
  const list = [...BATTLES].sort((a, b) => YEAR(a) - YEAR(b));
  $('chips').innerHTML = ['All', ...new Set(list.map(PERIOD))].map(p => `<button data-p="${esc(p)}" class="${per === p ? 'on' : ''}" aria-pressed="${per === p}">${esc(p)}</button>`).join('');
  $('chips').querySelectorAll('button').forEach(b => b.onclick = () => { S.period = b.dataset.p; home(); });
  const shown = list.filter(b => per === 'All' || PERIOD(b) === per);
  cards.innerHTML = `<button class="card special" data-b="mystery"><div class="mq" aria-hidden="true">?</div><div class="b"><span class="meta">${BATTLES.length} battles, ${new Set(BATTLES.map(PERIOD)).size} eras</span><h3>Mystery battle</h3><p>Command a random battle without being told which one. Names, places and dates stay hidden until the end, when you guess what it was.</p><span class="best">${best.mystery != null ? 'Best score ' + best.mystery : 'Not played'}</span></div></button>` +
    shown.map(b => `<button class="card" data-b="${b.id}"><canvas width="480" height="270" data-t="${b.id}"></canvas><div class="b">
    <span class="meta">${esc(b.date)} · ${esc(b.war)}</span><h3>${esc(b.title)}</h3><p>${esc(b.blurb)}</p>
    <span class="best">${['A', 'B'].map(s => `${esc(b.sides[s].who)}: ${best[b.id + s] != null ? 'best score ' + best[b.id + s] : 'not played'}`).join(' · ')}</span></div></button>`).join('') +
    `<button class="card" data-b="draft"><canvas width="480" height="270" data-t="waterloo" data-draft="1"></canvas><div class="b"><span class="meta">Sandbox</span><h3>Draft battle</h3><p>Take turns with a rival picking famous units, from Companion cavalry and longbowmen to the Iron Brigade and the Old Guard, then fight it out on any of these fields.</p><span class="best">${best.draft != null ? 'Best score ' + best.draft : 'Not played'}</span></div></button>`;
  cards.querySelectorAll('.card').forEach(c => c.onclick = () => c.dataset.b === 'draft' ? openDraft() : c.dataset.b === 'mystery' ? openMystery() : openSetup(c.dataset.b));
  // thumbnails are drawn as the cards scroll into view
  thumbQ = [];
  if (IO) IO.disconnect();
  const cvs = [...cards.querySelectorAll('canvas[data-t]')];
  if (window.IntersectionObserver) { IO = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { IO.unobserve(e.target); thumbQ.push(e.target); } pumpThumbs(); }, { rootMargin: '300px' }); cvs.forEach(c => IO.observe(c)); }
  else { thumbQ.push(...cvs); pumpThumbs(); }
  if (!S.heroDone) { S.heroDone = true; loadDem('gettysburg').then(dem => heroMap(BATTLES[0], dem)); }
}
async function pumpThumbs() {
  if (thumbBusy) return; thumbBusy = true;
  try {
    while (thumbQ.length) {
      const cv = thumbQ.shift(), id = cv.dataset.t, dr = !!cv.dataset.draft, key = id + (dr ? 'd' : '');
      if (!cv.isConnected) continue;
      if (!thumbCache[key]) {
        const b = BATTLES.find(x => x.id === id), T = FC.buildTerrain(b, await loadDem(id));
        const c2 = document.createElement('canvas'); c2.width = cv.width; c2.height = cv.height; thumb(c2, b, T, dr); thumbCache[key] = c2;
      }
      cv.getContext('2d').drawImage(thumbCache[key], 0, 0);
      await new Promise(r => setTimeout(r, 0));
    }
  } finally { thumbBusy = false; }
}
function thumb(cv, b, T, draftLook) {
  const r = renderTerrain(b, T, 700), ctx = cv.getContext('2d');
  const sc = Math.max(cv.width / T.W, cv.height / T.H);
  ctx.drawImage(r.c, (cv.width - T.W * sc) / 2, (cv.height - T.H * sc) / 2, T.W * sc, T.H * sc);
  ctx.save(); ctx.translate((cv.width - T.W * sc) / 2, (cv.height - T.H * sc) / 2); ctx.scale(sc, sc);
  for (const d of b.units) { if (d.arrive || d.t === 'hq') continue; const [x, y] = T.P(d.at); ctx.save(); ctx.translate(x, y); ctx.rotate((d.f || 0) * DEG); const w = d.t === 'art' ? d.m * 14 : Math.min(d.m * .3, 300 + d.m * .08); ctx.fillStyle = draftLook ? (d.s === 'A' ? '#2f4f9a' : '#b5302b') : NATIONS[d.nat].color; ctx.fillRect(-w / 2, -22, w, 44); ctx.strokeStyle = '#111'; ctx.lineWidth = 6; ctx.strokeRect(-w / 2, -22, w, 44); ctx.restore(); }
  ctx.restore();
}
async function heroMap(b, dem) {
  const cv = $('heroMap'), G = FC.createGame(b, dem, { player: 'A', fog: false });
  const r = renderTerrain(b, G.T, 1400);
  const ctx = cv.getContext('2d'), o = G.objectives[0];
  const z = 0.42, cam = { x: o.x - 520, y: o.y + 60, z };
  drawWorld(ctx, cv.width, cv.height, cam, G, r, { hero: true });
}

// ------------------------------------------------------------------ setup
async function openSetup(id, mystery) {
  const b = BATTLES.find(x => x.id === id);
  if (S.battle !== b || S.mystery !== !!mystery) { S.whatifs = new Set(); S.extra = []; }
  S.battle = b; S.draft = null; S.mystery = !!mystery;
  show('setup');
  $('sTitle').textContent = mystery ? 'Mystery battle' : b.title;
  $('sMeta').textContent = mystery ? 'Which battle is this? You find out at the end.' : `${b.date} · ${b.place} · ${b.war}`;
  $('mRow').style.display = mystery ? '' : 'none';
  $('wiBox').style.display = mystery ? 'none' : '';
  $('oSqRow').style.display = b.era === 'nap' && !b.noSquares ? '' : 'none';
  $('oHist').closest('label').style.display = mystery ? 'none' : '';
  renderSetup();
}
function openMystery() {
  const era = $('mEra').value, all = BATTLES.filter(b => !era || PERIOD(b) === era);
  const pool = all.length > 1 ? all.filter(b => b !== S.battle) : all;
  const b = pool[Math.floor(Math.random() * pool.length)];
  S.side = Math.random() < 0.5 ? 'A' : 'B';
  openSetup(b.id, true);
}
$('mAnother').onclick = openMystery; $('mEra').onchange = openMystery;
const armyMen = (b, s, later) => b.units.filter(d => d.s === s && d.t !== 'hq' && !!d.arrive === !!later).reduce((t, d) => t + (d.t === 'art' ? d.m * 15 : d.m), 0);
const attackerOf = b => { const v = { A: 0, B: 0 }; for (const o of b.objectives) if (o.own) v[o.own] += o.vp; return v.A <= v.B ? 'A' : 'B'; };
function mysteryBrief(b, s) {
  const E = s === 'A' ? 'B' : 'A', mine = b.units.filter(d => d.s === s && !d.arrive && d.t !== 'hq');
  const sum = t => mine.filter(d => d.t === t).reduce((a, d) => a + d.m, 0);
  const month = (b.date.match(/January|February|March|April|May|June|July|August|September|October|November|December/) || [''])[0];
  const season = { December: 'winter', January: 'winter', February: 'winter', March: 'spring', April: 'spring', May: 'spring', June: 'summer', July: 'summer', August: 'summer', September: 'autumn', October: 'autumn', November: 'autumn' }[month] || '';
  const h = +b.start.split(':')[0], part = h < 10 ? 'morning' : h < 14 ? 'midday' : 'afternoon';
  const era = { anc: 'No gunpowder. Spears, swords, javelins, slings and bows, with cavalry on the wings.', med: 'No gunpowder. Armored knights, men-at-arms fighting on foot, and archers.', acw: 'Rifled muskets that kill at a few hundred yards, and cannon firing shell and canister.', nap: b.noSquares ? 'Muskets, cannon and cavalry. Infantry has no good answer to cavalry yet, so guard your flanks.' : 'Muskets, cannon and cavalry. Infantry can form square when cavalry charges.' }[b.era];
  const weather = [b.fog ? 'Fog lies in the low ground this morning.' : '', b.mud ? 'Rain has turned the ground to mud.' : '', b.land === 'winter' || b.winter ? 'It is cold.' : ''].filter(Boolean).join(' ');
  const parts = [['infantry', sum('inf')], ['cavalry', sum('cav')], [b.era === 'anc' || b.era === 'med' ? 'archers and skirmishers' : 'skirmishers', sum('arc')]].filter(x => x[1]).map(([w, n]) => `${n0(Math.round(n / 100) * 100)} ${w}`);
  const g = sum('art');
  const att = attackerOf(b) === s, later = armyMen(b, s, true), est = Math.round(armyMen(b, E) / 5000) * 5000 || Math.round(armyMen(b, E) / 1000) * 1000;
  return `<h3>Your briefing</h3><p><b>When:</b> a ${season} ${part}.${weather ? ' ' + weather : ''}</p><p><b>How armies fight here:</b> ${era}</p>
    <p><b>Your army:</b> about ${n0(Math.round(armyMen(b, s) / 500) * 500)} men: ${parts.join(', ')}${g ? `, and ${g} guns` : ''}.${later ? ` About ${n0(Math.round(later / 500) * 500)} more are expected during the day.` : ''}</p>
    <p><b>The enemy:</b> scouts guess about ${n0(est)} men.</p>
    <p><b>Your task:</b> ${att ? 'attack. Take the objectives the enemy holds, marked with flags on the map.' : 'defend. Hold the objectives marked with your flags until the battle ends.'} The day ends at ${FC.fmtT(FC.parseT(b.end))}.</p>`;
}
function renderSetup() {
  const b = S.battle;
  $('sSides').innerHTML = ['A', 'B'].map(s => S.mystery
    ? `<button class="side ${S.side === s ? 'on' : ''}" data-s="${s}"><b>${attackerOf(b) === s ? 'The attacking army' : 'The defending army'}</b><span>About ${n0(Math.round(armyMen(b, s) / 500) * 500)} men</span></button>`
    : `<button class="side ${S.side === s ? 'on' : ''}" data-s="${s}"><b>${esc(b.sides[s].who)}</b><span>${esc(b.sides[s].name)}</span></button>`).join('');
  $('sSides').querySelectorAll('button').forEach(x => x.onclick = () => { S.side = x.dataset.s; renderSetup(); });
  $('sBrief').innerHTML = S.mystery ? mysteryBrief(b, S.side) : `<h3>Your briefing</h3>` + b.brief[S.side];
  $('sWhatifs').innerHTML = b.whatifs.map(w => `<label class="chk wi"><input type="checkbox" data-w="${w.id}" ${S.whatifs.has(w.id) ? 'checked' : ''}><span><b>${esc(w.n)}</b><span class="tag" style="background:${b.sides[w.side].color};color:${w.side === S.side ? '#fff' : '#fff'}">${w.side === S.side ? 'helps you' : 'helps the enemy'}</span><br><span class="small">${esc(w.d)}</span></span></label>`).join('');
  $('sWhatifs').querySelectorAll('input').forEach(i => i.onchange = () => { i.checked ? S.whatifs.add(i.dataset.w) : S.whatifs.delete(i.dataset.w); });
  const pool = POOL[b.era];
  $('rUnit').innerHTML = pool.map((p, i) => `<option value="${i}">${esc(p.n)} (${p.t === 'art' ? p.m + ' guns' : n0(p.m) + ' ' + (p.t === 'cav' ? 'cavalry' : 'infantry')})</option>`).join('');
  $('rList').innerHTML = S.extra.map((x, i) => `<li><span>${esc(x.item.n)}, ${x.mine ? 'your army' : 'enemy'}, ${x.delay ? 'after ' + x.delay / 60 + ' h' : 'at the start'}</span><button data-i="${i}">Remove</button></li>`).join('');
  $('rList').querySelectorAll('button').forEach(x => x.onclick = () => { S.extra.splice(+x.dataset.i, 1); renderSetup(); });
}
$('rAdd').onclick = () => { const item = POOL[S.battle.era][+$('rUnit').value]; S.extra.push({ item, mine: $('rSide').value === 'me', delay: +$('rTime').value }); renderSetup(); };
$('backHome').onclick = () => home();
$('startBtn').onclick = () => {
  const b = S.battle;
  start(b, {
    player: S.side, fog: $('oFog').checked, couriers: $('oCour').checked, autoSquare: $('oSq').checked, hist: $('oHist').checked && !S.mystery, freeDeploy: $('oDeploy').checked, mystery: S.mystery,
    whatifs: S.mystery ? [] : [...S.whatifs], extra: S.extra.map((x, i) => ({ side: x.mine ? S.side : (S.side === 'A' ? 'B' : 'A'), item: x.item, delay: x.delay, along: 0.3 + 0.4 * ((i * 0.37) % 1) })),
  });
};

// ------------------------------------------------------------------ draft
function openDraft() {
  show('draft');
  $('dMap').innerHTML = BATTLES.map(b => `<option value="${b.id}">${esc(b.title)} field (${b.era === 'acw' ? 'Civil War units' : 'Napoleonic units'})</option>`).join('');
  if (S.draftMap) $('dMap').value = S.draftMap;
  resetDraft();
}
function resetDraft() {
  S.draftMap = $('dMap').value;
  const b = BATTLES.find(x => x.id === S.draftMap);
  S.draft = { b, pool: POOL[b.era].map((p, i) => ({ ...p, i })), mine: [], theirs: [], n: +$('dPicks').value, turn: 'me' };
  renderDraft();
}
$('dMap').onchange = resetDraft; $('dPicks').onchange = resetDraft; $('dReset').onclick = resetDraft;
$('draftBack').onclick = () => home();
function aiPick(D) {
  const left = D.pool.filter(p => !p.taken), has = t => D.theirs.some(p => p.t === t);
  let c = left;
  if (!has('art') && D.theirs.length >= 2 && left.some(p => p.t === 'art')) c = left.filter(p => p.t === 'art');
  else if (!has('cav') && D.theirs.length >= 3 && left.some(p => p.t === 'cav')) c = left.filter(p => p.t === 'cav');
  c = [...c].sort((a, b) => b.v - a.v + (Math.random() - .5) * 1.5);
  return c[0];
}
function renderDraft() {
  const D = S.draft, done = D.mine.length >= D.n && D.theirs.length >= D.n;
  $('dStatus').textContent = done ? 'Both armies are ready. You deploy in the west or south zone and the rival holds the original defenders\' objectives.' : D.turn === 'me' ? `Your pick (${D.mine.length + 1} of ${D.n}). Strong units cost you a turn like any other, so think about balance.` : 'The rival is choosing…';
  const li = p => `<li>${esc(p.n)} <span class="small">${p.t === 'art' ? p.m + ' guns' : n0(p.m) + ' men'}</span></li>`;
  $('dMine').innerHTML = D.mine.map(li).join(''); $('dTheirs').innerHTML = D.theirs.map(li).join('');
  const ty = { inf: 'Infantry', cav: 'Cavalry', art: 'Artillery' };
  $('dPool').innerHTML = D.pool.map(p => `<button class="pc ${p.taken ? 'taken' : ''}" data-i="${p.i}" ${p.taken || D.turn !== 'me' || done ? 'disabled' : ''}><span class="ty">${ty[p.t]} · ${p.t === 'art' ? p.m + ' guns' : n0(p.m) + ' men'} · quality ${Math.round(p.q * 100)}</span><b>${esc(p.n)}</b><span class="small">${esc(p.d)}</span></button>`).join('');
  $('dPool').querySelectorAll('button').forEach(x => x.onclick = () => {
    const p = D.pool[+x.dataset.i]; if (p.taken || D.turn !== 'me') return;
    p.taken = 'me'; D.mine.push(p); D.turn = 'ai'; renderDraft();
    if (D.theirs.length < D.n) setTimeout(() => { const q = aiPick(D); if (q) { q.taken = 'ai'; D.theirs.push(q); } D.turn = D.mine.length < D.n ? 'me' : 'done'; renderDraft(); }, 450);
    else { D.turn = 'done'; renderDraft(); }
  });
  $('dGo').disabled = !done;
}
$('dGo').onclick = () => {
  const D = S.draft, conv = p => ({ n: p.n, t: p.t, m: p.m, q: p.q, nat: p.nat });
  S.battle = D.b;
  start(D.b, { player: 'A', fog: true, couriers: true, autoSquare: true, hist: false, freeDeploy: true, draft: { A: D.mine.map(conv), B: D.theirs.map(conv) } });
};

// ------------------------------------------------------------------ game
const cv = $('map'), ctx = cv.getContext('2d');
let fogC = document.createElement('canvas'), fogCtx = fogC.getContext('2d'), fogAt = 0;
async function start(b, opts) {
  const dem = await loadDem(b.id);
  S.opts = opts; S.battle = b;
  const G = FC.createGame(b, dem, opts);
  S.G = G; S.sel.clear(); S.charge = false; S.replay = null; S.lastLog = 0; S.feed = []; S.histDone = new Set(); S.speed = 2; S.showPlan = false;
  S.tc = renderTerrain(b, G.T);
  fogC.width = G.T.vnx; fogC.height = G.T.vny; fogAt = -1;
  show('game');
  S.guess = null;
  $('gTitle').textContent = opts.mystery ? 'Mystery battle' : opts.draft ? `Draft battle on the ${b.title} field` : `${b.title}, ${b.date}`;
  $('deploy').classList.toggle('show', !!opts.freeDeploy);
  $('replay').classList.remove('show');
  if (opts.freeDeploy) S.speed = 0;
  resize(); fit();
  // start the camera on your own army
  const mine = G.units.filter(u => u.side === opts.player && u.state === 'ok');
  if (mine.length) { const cx = mine.reduce((s, u) => s + u.x, 0) / mine.length, cy = mine.reduce((s, u) => s + u.y, 0) / mine.length; S.cam.x = (S.cam.x + cx) / 2; S.cam.y = (S.cam.y + cy) / 2; }
  // look toward the enemy zone a little
  renderSpeeds(); hud(); panel();
  if (opts.hist !== false) pushHistory(true);
}
$('beginBtn').onclick = () => { S.G.deploy = false; $('deploy').classList.remove('show'); S.speed = 2; renderSpeeds(); for (const u of S.G.units) u.start = [u.x, u.y]; };
function resize() { const r = $('mapwrap').getBoundingClientRect(), d = devicePixelRatio || 1; cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); }
function fit() { const G = S.G, w = cv.width / (devicePixelRatio || 1), h = cv.height / (devicePixelRatio || 1); S.cam = { x: G.T.W / 2, y: G.T.H / 2, z: Math.min(w / G.T.W, h / G.T.H) * 1.6 }; S.zmin = Math.min(w / G.T.W, h / G.T.H) * 0.9; clampCam(); }
function clampCam() { const G = S.G; if (!G) return; S.cam.z = FC.clamp(S.cam.z, S.zmin || 0.02, 3); S.cam.x = FC.clamp(S.cam.x, 0, G.T.W); S.cam.y = FC.clamp(S.cam.y, 0, G.T.H); }
addEventListener('resize', () => { if (S.G) { resize(); clampCam(); } });

function renderSpeeds() {
  $('speeds').innerHTML = SPEEDS.map((s, i) => `<button class="${S.speed === s ? 'on' : ''}" data-i="${i}" aria-label="${s ? s + ' times speed' : 'Pause'}">${s ? s + '×' : 'Pause'}</button>`).join('');
  $('speeds').querySelectorAll('button').forEach(b => b.onclick = () => { if (S.G.deploy) return; S.speed = SPEEDS[+b.dataset.i]; renderSpeeds(); });
}
let last = performance.now(), acc = 0, hudAt = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const real = Math.min(0.1, (now - last) / 1000); last = now;
  const G = S.G;
  if (!G || S.screen !== 'game') return;
  if (S.replay) { replayTick(real); draw(); return; }
  if (!G.over && S.speed && !G.deploy) {
    acc += real * S.speed * TIMESCALE;
    let n = 0; while (acc >= DT && n < 70) { FC.step(G, DT); acc -= DT; n++; }
    if (n >= 70) acc = 0;
    if (G.over) setTimeout(results, 600);
  }
  if (now - hudAt > 250) { hudAt = now; hud(); feed(); if (S.sel.size) panel(true); }
  draw();
}
requestAnimationFrame(loop);

// ------------------------------------------------------------------ drawing
const sideColor = (G, s) => G.opts.draft || G.opts.mystery ? (s === G.opts.player ? '#2f4f9a' : '#b5302b') : G.battle.sides[s].color;
function unitColor(G, u) { if (G.opts.draft || G.opts.mystery) return u.side === G.opts.player ? '#2f4f9a' : '#b5302b'; return (NATIONS[u.nat] || {}).color || sideColor(G, u.side); }
function unitInk(G, u) { if (G.opts.draft || G.opts.mystery) return '#fff'; return (NATIONS[u.nat] || {}).ink || '#fff'; }
function draw() {
  const d = devicePixelRatio || 1;
  drawWorld(ctx, cv.width / d, cv.height / d, S.cam, S.G, S.tc, { dpr: d });
}
function drawWorld(c, cw, ch, cam, G, tc, o = {}) {
  const d = o.dpr || 1, z = cam.z, px = 1 / z, P = G.opts.player, replay = S.replay && !o.hero;
  c.setTransform(d, 0, 0, d, 0, 0); c.fillStyle = '#2c3326'; c.fillRect(0, 0, cw, ch);
  c.setTransform(d * z, 0, 0, d * z, d * (cw / 2 - cam.x * z), d * (ch / 2 - cam.y * z));
  c.imageSmoothingEnabled = true;
  c.drawImage(tc.c, 0, 0, G.T.W, G.T.H);
  // deployment area
  if (G.deploy && !o.hero) {
    c.fillStyle = 'rgba(255,240,190,.16)';
    if (G.opts.draft) { const zn = G.zones[P]; c.fillRect(zn[0], zn[1], zn[2] - zn[0], zn[3] - zn[1]); }
    else { c.beginPath(); for (const u of G.units) if (u.side === P && u.state === 'ok') { c.moveTo(u.start[0] + 700, u.start[1]); c.arc(u.start[0], u.start[1], 700, 0, 7); } c.fill(); }
  }
  // objectives
  for (const ob of G.objectives) {
    const own = replay ? S.replay.snap.o[G.objectives.indexOf(ob)] : ob.owner, col = own ? sideColor(G, own) : '#ddd';
    c.beginPath(); c.arc(ob.x, ob.y, ob.r, 0, 7); c.strokeStyle = col; c.lineWidth = 2.5 * px; c.setLineDash([8 * px, 6 * px]); c.stroke(); c.setLineDash([]);
    c.fillStyle = col + '22'; c.fill();
  }
  // historical plan arrows
  if (S.showPlan && !o.hero) drawPlans(c, G, px);
  // smoke
  const [wx, wy] = G.battle.wind || [0, 0];
  if (!replay) for (const f of G.fx) if (f.k === 'smoke') {
    const a = f.age / f.life, r = (14 + 60 * a) * f.s;
    c.fillStyle = `rgba(236,234,226,${0.42 * (1 - a)})`; c.beginPath(); c.arc(f.x + wx * f.age * 0.6, f.y + wy * f.age * 0.6, r, 0, 7); c.fill();
  }
  // fog of war and morning mist dim the ground, not the troops
  if (!o.hero && !replay) drawFog(c, G);
  // units
  const list = replay ? S.replay.units : G.units;
  const sel = S.sel;
  for (const u of list) {
    if (u.state === 'pending' || u.state === 'gone') continue;
    const mine = u.side === P || P == null || o.hero;
    if (!mine && !replay && G.opts.fog && !u.seen[P]) { if (u.ghost && G.t - u.ghost.t < 2400 && !o.hero) drawUnit(c, G, { ...u, ...u.ghost }, px, { ghost: true }); continue; }
    drawUnit(c, G, u, px, { sel: sel.has(u.id), hero: o.hero });
  }
  // shots
  if (!replay && !o.hero) for (const f of G.fx) if (f.k === 'shot') {
    const a = 1 - f.age / f.life;
    c.strokeStyle = f.art ? `rgba(255,220,140,${0.7 * a})` : f.arrow ? `rgba(30,25,15,${0.45 * a})` : `rgba(255,255,230,${0.35 * a})`; c.lineWidth = (f.art ? 1.6 : 1) * px;
    c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.tx, f.ty); c.stroke();
    if (f.art) { c.fillStyle = `rgba(255,200,90,${a})`; c.beginPath(); c.arc(f.x, f.y, 5 * px, 0, 7); c.fill(); }
  }
  // orders and couriers for your side
  if (!o.hero && !replay) {
    for (const u of G.units) if (u.side === P && (sel.has(u.id) || u.mode === 'charge') && u.state === 'ok' && u.dest) {
      c.strokeStyle = u.mode === 'charge' ? 'rgba(220,60,40,.9)' : 'rgba(255,240,200,.85)'; c.lineWidth = 2 * px; c.setLineDash([6 * px, 5 * px]);
      c.beginPath(); c.moveTo(u.x, u.y); c.lineTo(u.dest[0], u.dest[1]); c.stroke(); c.setLineDash([]);
      arrowHead(c, u.x, u.y, u.dest[0], u.dest[1], px, c.strokeStyle);
    }
    for (const k of G.couriers) if (k.side === P) {
      const u = FC.unitById(G, k.uid); if (!u) continue;
      const f = FC.clamp((G.t - k.t0) / (k.t1 - k.t0), 0, 1), x = k.x + (u.x - k.x) * f, y = k.y + (u.y - k.y) * f;
      c.strokeStyle = 'rgba(255,240,200,.35)'; c.lineWidth = 1 * px; c.beginPath(); c.moveTo(k.x, k.y); c.lineTo(u.x, u.y); c.stroke();
      c.fillStyle = '#f4d35e'; c.strokeStyle = '#000'; c.beginPath(); c.arc(x, y, 4.5 * px, 0, 7); c.fill(); c.stroke();
    }
  }
  // labels in screen-sized type
  c.textAlign = 'center'; c.textBaseline = 'middle';
  const nearObj = (x, y) => G.objectives.some(ob => Math.hypot(ob.x - x, ob.y - y) < 160);
  const lab = (t, x, y, size, rot, col = 'rgba(40,30,20,.85)') => { if (nearObj(x, y) && size < 15) return; c.save(); c.translate(x, y); if (rot) c.rotate(rot * DEG); c.font = `italic ${size * px}px 'IM Fell English',Georgia,serif`; c.fillStyle = col; c.strokeStyle = 'rgba(255,250,235,.55)'; c.lineWidth = 3 * px; c.strokeText(t, 0, 0); c.fillText(t, 0, 0); c.restore(); };
  if (!G.opts.mystery) {
  for (const l of G.T.labels) lab(l.t, l.c[0], l.c[1], l.s + 2, l.rot);
  if (z > 0.12) for (const f of G.T.towns) lab(f.n, f.c[0], f.c[1] - f.r - 8 * px, 14);
  if (z > 0.3) for (const f of G.T.farms) lab(f.n, f.c[0], f.c[1] + 34 + 8 * px, 11);
  if (z > 0.25) for (const f of G.T.woods) if (f.n) { const p = f.poly ? f.poly.reduce((a, q) => [a[0] + q[0] / f.poly.length, a[1] + q[1] / f.poly.length], [0, 0]) : f.c; lab(f.n, p[0], p[1], 11, 0, 'rgba(20,40,15,.85)'); }
  }
  // objective flags and names
  for (const ob of G.objectives) {
    const own = replay ? S.replay.snap.o[G.objectives.indexOf(ob)] : ob.owner, col = own ? sideColor(G, own) : '#ddd';
    c.fillStyle = '#222'; c.fillRect(ob.x - 1 * px, ob.y - 22 * px, 2 * px, 22 * px);
    c.fillStyle = col; c.beginPath(); c.moveTo(ob.x + px, ob.y - 22 * px); c.lineTo(ob.x + 15 * px, ob.y - 17 * px); c.lineTo(ob.x + px, ob.y - 12 * px); c.fill(); c.strokeStyle = '#111'; c.lineWidth = px; c.stroke();
    c.font = `600 ${12 * px}px Barlow,sans-serif`; c.fillStyle = '#fff'; c.strokeStyle = 'rgba(0,0,0,.75)'; c.lineWidth = 3 * px; c.strokeText(ob.n, ob.x, ob.y + 10 * px); c.fillText(ob.n, ob.x, ob.y + 10 * px);
  }
  // unit symbols and names on top of everything
  for (const u of list) {
    if (u.state === 'pending' || u.state === 'gone') continue;
    const mine = u.side === P || P == null || o.hero;
    if (!mine && !replay && G.opts.fog && !u.seen[P]) { if (u.ghost && G.t - u.ghost.t < 2400 && !o.hero) drawTag(c, G, { ...u, ...u.ghost }, px, z, { ghost: true }); continue; }
    drawTag(c, G, u, px, z, { sel: sel.has(u.id), hero: o.hero });
  }
  // selection box
  if (S.box) { c.strokeStyle = '#f4d35e'; c.lineWidth = 1.5 * px; c.setLineDash([5 * px, 4 * px]); c.strokeRect(S.box[0], S.box[1], S.box[2] - S.box[0], S.box[3] - S.box[1]); c.setLineDash([]); }
  // scale bar
  c.setTransform(d, 0, 0, d, 0, 0);
  if (!o.hero) {
    const m = [100, 250, 500, 1000, 2000].find(v => v * z > 70) || 2000, w = m * z, x0 = cw - w - 16, y0 = ch - 18;
    c.fillStyle = 'rgba(20,24,18,.7)'; c.fillRect(x0 - 8, y0 - 18, w + 16, 26); c.fillStyle = '#f1ecdf'; c.fillRect(x0, y0, w, 3);
    c.font = '600 12px Barlow,sans-serif'; c.textAlign = 'center'; c.fillText(m >= 1000 ? m / 1000 + ' km' : m + ' m', x0 + w / 2, y0 - 8);
  }
}
function arrowHead(c, x0, y0, x1, y1, px, col) {
  const a = Math.atan2(y1 - y0, x1 - x0), s = 10 * px;
  c.fillStyle = col; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x1 - Math.cos(a - .45) * s, y1 - Math.sin(a - .45) * s); c.lineTo(x1 - Math.cos(a + .45) * s, y1 - Math.sin(a + .45) * s); c.fill();
}
function drawPlans(c, G, px) {
  c.font = `600 ${11 * px}px Barlow,sans-serif`; c.textAlign = 'center';
  for (const u of G.units) {
    if (!u.plan.length) continue;
    let x = u.start[0], y = u.start[1];
    for (const p of u.plan) {
      if (!p.to) continue;
      const col = u.side === 'A' ? 'rgba(255,230,150,.9)' : 'rgba(180,210,255,.9)';
      c.strokeStyle = col; c.lineWidth = 2 * px; c.setLineDash([3 * px, 4 * px]); c.beginPath(); c.moveTo(x, y); c.lineTo(p.to[0], p.to[1]); c.stroke(); c.setLineDash([]);
      arrowHead(c, x, y, p.to[0], p.to[1], px, col);
      if (p.t) { c.fillStyle = col; c.fillText(FC.fmtT(p.t), (x + p.to[0]) / 2, (y + p.to[1]) / 2 - 8 * px); }
      x = p.to[0]; y = p.to[1];
    }
  }
}
function drawFog(c, G) {
  const T = G.T, P = G.opts.player, mist = G.t < G.fogUntil + 1200 && G.fogBelow;
  if (!G.opts.fog && !mist) return;
  if (G.t !== fogAt) {
    fogAt = G.t;
    const img = fogCtx.createImageData(T.vnx, T.vny), p = img.data, V = G.vis[P], ma = mist ? FC.clamp((G.fogUntil + 1200 - G.t) / 1200, 0, 1) : 0;
    for (let k = 0; k < V.length; k++) {
      const m = mist && T.vElev[k] < G.fogBelow ? ma : 0;
      if (m > 0.05) { p[k * 4] = 232; p[k * 4 + 1] = 234; p[k * 4 + 2] = 230; p[k * 4 + 3] = 170 * m; }
      else if (G.opts.fog && V[k] === 0) { p[k * 4] = 18; p[k * 4 + 1] = 22; p[k * 4 + 2] = 16; p[k * 4 + 3] = 120; }
    }
    fogCtx.putImageData(img, 0, 0);
  }
  c.imageSmoothingEnabled = true; c.drawImage(fogC, 0, 0, T.vnx * FC.VCELL, T.vny * FC.VCELL);
}
function drawUnit(c, G, u, px, o = {}) {
  const [w, dpt] = FC.dims(G, u);
  c.save(); c.translate(u.x, u.y); c.rotate(u.face);
  c.globalAlpha = o.ghost ? 0.32 : u.state === 'rout' ? 0.55 + 0.25 * Math.sin(performance.now() / 150) : 1;
  const col = unitColor(G, u);
  const W = Math.max(w, 10 * px), D = Math.max(dpt, 6 * px);
  if (u.type === 'hq') { c.restore(); return; }
  if (u.form === 'square' && u.type === 'inf') {
    c.strokeStyle = col; c.lineWidth = Math.max(D * 0.22, 3 * px); c.strokeRect(-W / 2, -D / 2, W, D); c.strokeStyle = '#111'; c.lineWidth = 1.2 * px; c.strokeRect(-W / 2, -D / 2, W, D);
  } else {
    c.fillStyle = col; c.fillRect(-W / 2, -D / 2, W, D);
    c.strokeStyle = o.ghost ? '#ddd' : '#111'; c.lineWidth = 1.3 * px; if (o.ghost) c.setLineDash([4 * px, 3 * px]); c.strokeRect(-W / 2, -D / 2, W, D); c.setLineDash([]);
    // front edge
    c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(-W / 2, -D / 2, W, Math.max(1.6 * px, D * 0.14));
    if (u.type === 'art' && !u.limbered) { c.fillStyle = '#111'; const n = Math.max(1, Math.min(14, Math.round(FC.guns(u)))); for (let i = 0; i < n; i++) { const x = -W / 2 + W * (i + .5) / n; c.beginPath(); c.arc(x, -D * .1, Math.min(4 * px + 2, W / n / 2.5), 0, 7); c.fill(); } }
    if (u.type === 'cav') { c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 1.2 * px; c.beginPath(); c.moveTo(-W / 2, D / 2); c.lineTo(W / 2, -D / 2); c.stroke(); }
  }
  if (o.sel) { c.strokeStyle = '#f4d35e'; c.lineWidth = 2.5 * px; c.strokeRect(-W / 2 - 4 * px, -D / 2 - 4 * px, W + 8 * px, D + 8 * px); }
  c.restore();
}
function drawTag(c, G, u, px, z, o = {}) {
  const bw = 24 * px, bh = 15 * px, x = u.x, y = u.y;
  c.globalAlpha = o.ghost ? 0.45 : 1;
  if (u.type === 'hq') {
    c.fillStyle = '#222'; c.fillRect(x - px, y - 20 * px, 2 * px, 22 * px);
    c.fillStyle = unitColor(G, u); c.fillRect(x + px, y - 20 * px, 16 * px, 11 * px); c.strokeStyle = '#000'; c.lineWidth = px; c.strokeRect(x + px, y - 20 * px, 16 * px, 11 * px);
    c.fillStyle = '#f4d35e'; c.beginPath(); c.arc(x, y, 3.5 * px, 0, 7); c.fill(); c.stroke();
  } else {
    c.fillStyle = 'rgba(255,255,255,.92)'; c.fillRect(x - bw / 2, y - bh / 2, bw, bh); c.strokeStyle = unitColor(G, u); c.lineWidth = 2.2 * px; c.strokeRect(x - bw / 2, y - bh / 2, bw, bh);
    c.strokeStyle = '#111'; c.lineWidth = 1.3 * px; c.fillStyle = '#111'; c.beginPath();
    if (u.type === 'inf') { c.moveTo(x - bw / 2, y - bh / 2); c.lineTo(x + bw / 2, y + bh / 2); c.moveTo(x + bw / 2, y - bh / 2); c.lineTo(x - bw / 2, y + bh / 2); c.stroke(); }
    else if (u.type === 'cav') { c.moveTo(x - bw / 2, y + bh / 2); c.lineTo(x + bw / 2, y - bh / 2); c.stroke(); }
    else if (u.type === 'arc') { const r = 5.5 * px, cx = x - 3 * px, k = Math.sin(1.05) * r; c.arc(cx, y, r, -1.05, 1.05); c.moveTo(cx + Math.cos(1.05) * r, y - k); c.lineTo(cx + Math.cos(1.05) * r, y + k); c.stroke(); }
    else { c.arc(x, y, 3.2 * px, 0, 7); c.fill(); }
    if (!o.ghost) {
      const f = FC.clamp(u.men / u.men0, 0, 1), m = FC.clamp(u.morale / 100, 0, 1);
      c.fillStyle = 'rgba(0,0,0,.7)'; c.fillRect(x - bw / 2, y + bh / 2 + px, bw, 5 * px);
      c.fillStyle = '#e8d9a8'; c.fillRect(x - bw / 2, y + bh / 2 + px, bw * f, 2.2 * px);
      c.fillStyle = m > .6 ? '#6fc06a' : m > .35 ? '#e0b84f' : '#e0563f'; c.fillRect(x - bw / 2, y + bh / 2 + 3.6 * px, bw * m, 2.2 * px);
    }
    if (u.state === 'rout') { c.font = `700 ${11 * px}px Barlow,sans-serif`; c.fillStyle = '#ff6a4d'; c.strokeStyle = '#000'; c.lineWidth = 3 * px; c.strokeText('RUNNING', x, y - bh); c.fillText('RUNNING', x, y - bh); }
    else if (u.melee && !o.ghost) { c.fillStyle = '#ff6a4d'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = (i % 2 ? 4 : 9) * px; c.lineTo(x + bw / 2 + 6 * px + Math.cos(a) * r, y - bh / 2 + Math.sin(a) * r); } c.fill(); }
  }
  if ((z > 0.32 || o.sel) && !o.hero) {
    const label = o.ghost ? `${u.name} (seen ${Math.round((G.t - u.t) / 60)} min ago)` : u.name;
    c.font = `600 ${11 * px}px Barlow,sans-serif`; c.textAlign = 'center'; c.fillStyle = o.ghost ? '#ddd' : '#fff'; c.strokeStyle = 'rgba(0,0,0,.8)'; c.lineWidth = 3 * px;
    c.strokeText(label, x, y - bh - 4 * px); c.fillText(label, x, y - bh - 4 * px);
  }
  c.globalAlpha = 1;
}

// ------------------------------------------------------------------ HUD, feed, panel
function hud() {
  const G = S.G; if (!G) return;
  const P = G.opts.player, E = P === 'A' ? 'B' : 'A';
  $('clock').textContent = FC.fmtT(G.t);
  const mine = FC.sideStrength(G, P);
  let seen = 0; for (const u of G.units) if (u.side === E && u.state === 'ok' && u.seen[P] && u.type !== 'hq') seen += u.men;
  const left = Math.max(0, G.tEnd - G.t);
  $('str').innerHTML = `<span>Your army <b>${n0(mine)}</b> of ${n0(G.men0[P])}</span><span>Enemy in sight <b>${G.opts.fog ? 'about ' + n0(Math.round(seen / 500) * 500) : n0(FC.sideStrength(G, E))}</b></span><span>Ends ${FC.fmtT(G.tEnd)} (${Math.floor(left / 3600)} h ${Math.floor(left % 3600 / 60)} min)</span>`;
  $('objs').innerHTML = G.objectives.map(o => `<span class="obj"><i style="background:${o.owner ? sideColor(G, o.owner) : '#ccc'}"></i>${esc(o.n)}${o.contested ? ' (contested)' : ''}</span>`).join('');
}
function pushMsg(text, cls, t, uid) {
  S.feed.unshift({ text, cls, t, uid, at: performance.now() });
  S.feed = S.feed.slice(0, 5);
}
function pushHistory(force) {
  const G = S.G; if (!G || G.opts.draft || G.opts.hist === false) return;
  for (const [tm, text] of G.battle.events) {
    const t = FC.parseT(tm);
    if (!S.histDone.has(tm) && G.t >= t - 1 && (G.t - t < 1800 || force && G.t - t < 60)) { S.histDone.add(tm); pushMsg(text, 'hist', t); }
    if (G.t > t + 1800) S.histDone.add(tm);
  }
}
function feed() {
  const G = S.G; if (!G) return;
  const P = G.opts.player;
  for (; S.lastLog < G.log.length; S.lastLog++) {
    const l = G.log[S.lastLog], u = l.uid && FC.unitById(G, l.uid);
    const show = l.kind === 'objective' || l.kind === 'broken' || l.side === P && l.kind !== 'square' || u && u.seen && u.seen[P] && ['rout', 'gone', 'arrive', 'fled'].includes(l.kind);
    if (show && l.kind !== 'start') pushMsg(l.text, l.side === P ? 'mine' : 'theirs', l.t, l.uid);
  }
  pushHistory();
  const now = performance.now();
  S.feed = S.feed.filter(m => now - m.at < (m.cls === 'hist' ? 30000 : 16000));
  $('feed').innerHTML = S.feed.map((m, i) => `<div class="msg ${m.cls}" data-i="${i}" style="border-left-color:${m.cls === 'mine' ? sideColor(G, P) : m.cls === 'theirs' ? sideColor(G, P === 'A' ? 'B' : 'A') : ''}"><span class="tm">${FC.fmtT(m.t)}</span>${esc(m.text)}</div>`).join('');
  $('feed').querySelectorAll('.msg').forEach(el => el.onclick = () => { const m = S.feed[+el.dataset.i]; const u = m && m.uid && FC.unitById(G, m.uid); if (u) { S.cam.x = u.x; S.cam.y = u.y; } });
}
function moraleWord(m) { return m > 75 ? 'Steady' : m > 55 ? 'Shaken' : m > 35 ? 'Wavering' : 'Close to breaking'; }
function panel(refresh) {
  const G = S.G, el = $('panel');
  const L = [...S.sel].map(id => FC.unitById(G, id)).filter(u => u && (u.state === 'ok' || u.state === 'rout'));
  if (L.length !== S.sel.size) S.sel = new Set(L.map(u => u.id));
  if (!L.length) { el.classList.remove('show'); el.innerHTML = ''; return; }
  el.classList.add('show');
  const u = L[0], nap = G.sq;
  const courier = G.couriers.filter(k => S.sel.has(k.uid));
  let html;
  if (L.length === 1) {
    const what = u.type === 'art' ? `${Math.round(FC.guns(u))} guns, ${n0(u.men)} gunners` : u.type === 'hq' ? 'Headquarters and staff' : `${n0(u.men)} of ${n0(u.men0)} ${u.type === 'cav' ? 'riders' : 'men'}`;
    const tw = u.type === 'inf' ? 'infantry' : u.type === 'cav' ? 'cavalry' : u.type === 'art' ? 'artillery' : u.type === 'arc' ? (G.era.infRange ? 'skirmishers' : 'archers and missile troops') : '';
    const status = u.state === 'rout' ? 'Running for the rear' : u.melee ? 'In hand-to-hand fighting' : u.halt > 0 ? (u.limbered ? 'Limbering the guns' : 'Halted (crossing, reforming or unlimbering)') : u.mode === 'charge' ? 'Charging' : u.dest ? 'Marching' : 'Holding position';
    html = `<h3>${esc(u.name)}</h3><div class="small">${G.opts.mystery ? '' : esc((NATIONS[u.nat] || {}).name || '')} ${tw}${u.type !== 'hq' ? ', quality ' + Math.round(u.q * 100) : ''}</div>
      <dl class="stats" style="margin-top:6px"><dt>Strength</dt><dd>${what}</dd>${u.type !== 'hq' ? `<dt>Morale</dt><dd>${moraleWord(u.morale)}</dd>` : ''}<dt>Doing</dt><dd>${status}</dd>${u.type !== 'hq' && u.type !== 'art' ? `<dt>Formation</dt><dd>${u.form}</dd>` : ''}${u.type === 'art' ? `<dt>Ammunition</dt><dd>${u.ammo > 0.25 ? Math.round(u.ammo * 100) + '%' : u.ammo > 0 ? 'canister only' : 'none'}</dd>` : ''}${u.type === 'arc' ? `<dt>Missiles left</dt><dd>${Math.max(0, Math.round(u.ammo * 100))}%</dd>` : ''}${courier.length ? `<dt>Courier</dt><dd>orders arrive in ${Math.max(1, Math.round((courier[0].t1 - G.t) / 60))} min</dd>` : ''}</dl>
      ${u.type !== 'hq' ? `<div class="meter"><i style="width:${FC.clamp(u.morale, 0, 100)}%;background:${u.morale > 60 ? '#6fc06a' : u.morale > 35 ? '#e0b84f' : '#e0563f'}"></i></div>` : '<p class="small" style="margin:6px 0 0">Orders ride out from here. Units near headquarters recover their nerve faster.</p>'}`;
  } else {
    const men = L.reduce((s, x) => s + x.men, 0);
    html = `<h3>${L.length} units selected</h3><div class="small">${n0(men)} men${courier.length ? ` · ${courier.length} orders on the way` : ''}</div>`;
  }
  const hasInf = L.some(x => x.type === 'inf'), hasMove = L.some(x => x.type !== 'hq');
  html += `<div class="row"><button data-a="charge" class="${S.charge ? 'on' : ''}" title="C">${S.charge ? 'Charge: pick target' : 'Charge'}</button><button data-a="hold" title="H">Hold</button><button data-a="retreat" title="R">Fall back</button></div>`;
  if (hasMove && L.some(x => x.type === 'inf' || x.type === 'cav' || x.type === 'arc')) html += `<div class="row"><button data-a="line" title="L">Line</button><button data-a="column" title="K">Column</button>${nap && hasInf ? '<button data-a="square" title="Q">Square</button>' : ''}</div>`;
  html += `<p class="small" style="margin:8px 0 0">${matchMedia('(pointer:coarse)').matches ? 'Tap the ground to move, tap an enemy to attack.' : 'Right-click the ground to move, right-click an enemy to attack.'}</p>`;
  if (refresh && el.dataset.k === html) return;
  el.dataset.k = html; el.innerHTML = html;
  el.querySelectorAll('button').forEach(b => b.onclick = () => act(b.dataset.a));
}
function act(a) {
  const G = S.G; if (!G) return;
  const L = [...S.sel].map(id => FC.unitById(G, id)).filter(Boolean);
  if (a === 'charge') { S.charge = !S.charge; panel(); return; }
  for (const u of L) {
    if (a === 'hold') FC.order(G, u, { k: 'hold' });
    if (a === 'retreat') FC.order(G, u, { k: 'retreat' });
    if (['line', 'column', 'square'].includes(a) && (u.type === 'inf' || (u.type === 'cav' || u.type === 'arc') && a !== 'square')) FC.order(G, u, { k: 'form', form: a }, G.deploy);
  }
  panel();
}

// ------------------------------------------------------------------ input
function toWorld(sx, sy) { const r = cv.getBoundingClientRect(); return [(sx - r.left - r.width / 2) / S.cam.z + S.cam.x, (sy - r.top - r.height / 2) / S.cam.z + S.cam.y]; }
function hit(wx, wy, filt) {
  const G = S.G, px = 1 / S.cam.z; let best = null, bd = 1e9;
  for (const u of G.units) {
    if (!(u.state === 'ok' || u.state === 'rout') || !filt(u)) continue;
    const dx = wx - u.x, dy = wy - u.y, ca = Math.cos(-u.face), sa = Math.sin(-u.face), lx = dx * ca - dy * sa, ly = dx * sa + dy * ca;
    const [w, d] = FC.dims(G, u), inRect = Math.abs(lx) < Math.max(w / 2, 10 * px) && Math.abs(ly) < Math.max(d / 2, 10 * px);
    const inTag = Math.abs(dx) < 16 * px && Math.abs(dy) < 13 * px;
    const dist = Math.hypot(dx, dy);
    if ((inRect || inTag) && dist < bd) { bd = dist; best = u; }
  }
  return best;
}
const mineF = u => u.side === S.G.opts.player;
const enemyF = u => u.side !== S.G.opts.player && (u.seen[S.G.opts.player] || !S.G.opts.fog);
function orderAt(wx, wy) {
  const G = S.G; if (!S.sel.size) return;
  const L = [...S.sel].map(id => FC.unitById(G, id)).filter(u => u && u.side === G.opts.player);
  const tgt = hit(wx, wy, enemyF);
  if (G.deploy) { deployMove(L, wx, wy); return; }
  if (tgt) { for (const u of L) if (u.type !== 'hq') FC.order(G, u, { k: 'attack', target: tgt.id }); else FC.order(G, u, { k: 'move', x: wx, y: wy }); }
  else {
    const cx = L.reduce((s, u) => s + u.x, 0) / L.length, cy = L.reduce((s, u) => s + u.y, 0) / L.length;
    for (const u of L) { const x = wx + (L.length > 1 ? u.x - cx : 0), y = wy + (L.length > 1 ? u.y - cy : 0); FC.order(G, u, { k: S.charge && u.type !== 'hq' ? 'charge' : 'move', x, y }); }
  }
  S.charge = false; panel();
}
function deployMove(L, wx, wy) {
  const G = S.G, cx = L.reduce((s, u) => s + u.x, 0) / L.length, cy = L.reduce((s, u) => s + u.y, 0) / L.length;
  for (const u of L) {
    let x = wx + (L.length > 1 ? u.x - cx : 0), y = wy + (L.length > 1 ? u.y - cy : 0);
    if (G.opts.draft) { const z = G.zones[u.side]; x = FC.clamp(x, z[0], z[2]); y = FC.clamp(y, z[1], z[3]); }
    else { const dx = x - u.start[0], dy = y - u.start[1], l = Math.hypot(dx, dy); if (l > 700) { x = u.start[0] + dx / l * 700; y = u.start[1] + dy / l * 700; } }
    u.x = x; u.y = y;
  }
  FC.refreshVision(G);
}
const ptrs = new Map(); let drag = null;
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => {
  if (!S.G) return;
  cv.setPointerCapture(e.pointerId);
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; drag = { pinch: Math.hypot(a.x - b.x, a.y - b.y), z: S.cam.z }; return; }
  drag = { x: e.clientX, y: e.clientY, cx: S.cam.x, cy: S.cam.y, btn: e.button, touch: e.pointerType !== 'mouse', moved: false, shift: e.shiftKey };
});
cv.addEventListener('pointermove', e => {
  if (!ptrs.has(e.pointerId) || !drag) return;
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (drag.pinch) { if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; S.cam.z = drag.z * Math.hypot(a.x - b.x, a.y - b.y) / drag.pinch; clampCam(); } return; }
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (Math.hypot(dx, dy) > 7) drag.moved = true;
  if (!drag.moved) return;
  if (drag.touch || drag.btn === 2 || drag.btn === 1) { S.cam.x = drag.cx - dx / S.cam.z; S.cam.y = drag.cy - dy / S.cam.z; clampCam(); }
  else if (drag.btn === 0 && !S.replay) { const a = toWorld(drag.x, drag.y), b = toWorld(e.clientX, e.clientY); S.box = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]; }
});
cv.addEventListener('pointerup', e => {
  ptrs.delete(e.pointerId);
  if (!drag) return;
  const d = drag; if (d.pinch) { if (!ptrs.size) drag = null; return; }
  drag = null;
  if (S.replay) return;
  const [wx, wy] = toWorld(e.clientX, e.clientY);
  if (S.box) { const [x0, y0, x1, y1] = S.box; S.box = null; if (!d.shift) S.sel.clear(); for (const u of S.G.units) if (mineF(u) && u.state === 'ok' && u.x > x0 && u.x < x1 && u.y > y0 && u.y < y1 && u.type !== 'hq') S.sel.add(u.id); panel(); return; }
  if (d.moved) return;
  if (d.btn === 2) { orderAt(wx, wy); return; }
  const mine = hit(wx, wy, mineF);
  if (mine) {
    if (d.shift || e.ctrlKey || e.metaKey) S.sel.has(mine.id) ? S.sel.delete(mine.id) : S.sel.add(mine.id);
    else if (d.touch && S.sel.size && S.sel.has(mine.id) && S.sel.size === 1) S.sel.clear();
    else { S.sel.clear(); S.sel.add(mine.id); }
    S.charge = false; panel(); return;
  }
  if (d.touch || S.charge) { if (S.sel.size) orderAt(wx, wy); return; }
  S.sel.clear(); panel();
});
cv.addEventListener('wheel', e => {
  e.preventDefault(); if (!S.G) return;
  const [wx, wy] = toWorld(e.clientX, e.clientY), f = Math.exp(-e.deltaY * 0.0015);
  S.cam.z *= f; clampCam(); const [nx, ny] = toWorld(e.clientX, e.clientY); S.cam.x += wx - nx; S.cam.y += wy - ny; clampCam();
}, { passive: false });
addEventListener('keydown', e => {
  if (S.screen !== 'game' || !S.G || e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
  const k = e.key.toLowerCase(), pan = 80 / S.cam.z;
  if (k === ' ') { e.preventDefault(); if (!S.G.deploy) { S.speed = S.speed ? 0 : 2; renderSpeeds(); } }
  else if ('12345'.includes(k) && k.length === 1) { if (!S.G.deploy) { S.speed = SPEEDS[+k - 1]; renderSpeeds(); } }
  else if (k === 'c') act('charge'); else if (k === 'h') act('hold'); else if (k === 'r') act('retreat');
  else if (k === 'l') act('line'); else if (k === 'k') act('column'); else if (k === 'q') act('square');
  else if (k === 'a') { S.sel = new Set(S.G.units.filter(u => mineF(u) && u.state === 'ok' && u.type !== 'hq').map(u => u.id)); panel(); }
  else if (k === 'escape') { S.sel.clear(); S.charge = false; panel(); }
  else if (k === 'arrowleft') S.cam.x -= pan; else if (k === 'arrowright') S.cam.x += pan; else if (k === 'arrowup') S.cam.y -= pan; else if (k === 'arrowdown') S.cam.y += pan;
  else if (k === '+' || k === '=') S.cam.z *= 1.2; else if (k === '-') S.cam.z /= 1.2;
  else return;
  clampCam();
});

// ------------------------------------------------------------------ menu, results, replay
let pausedSpeed = 2;
$('menuBtn').onclick = () => { pausedSpeed = S.speed; S.speed = 0; renderSpeeds(); $('menuModal').classList.add('show'); $('mHistory').textContent = S.showPlan ? 'Hide the historical plan' : 'Show the historical plan'; $('mHistory').style.display = S.G.opts.mystery ? 'none' : ''; };
$('mResume').onclick = () => { $('menuModal').classList.remove('show'); if (!S.G.deploy) S.speed = pausedSpeed || 2; renderSpeeds(); };
$('mHistory').onclick = () => { S.showPlan = !S.showPlan; $('mResume').onclick(); };
$('mRestart').onclick = () => { $('menuModal').classList.remove('show'); start(S.battle, S.opts); };
$('mQuit').onclick = () => { $('menuModal').classList.remove('show'); S.G = null; home(); };
$('endBtn').onclick = () => { if (S.G && !S.G.over) { FC.finish(S.G, 'ended'); results(); } };
function renderGuess() {
  const G = S.G, b = G.battle, per = PERIOD(b);
  const others = BATTLES.filter(x => x !== b).sort(() => Math.random() - 0.5).sort((x, y) => (PERIOD(y) === per) - (PERIOD(x) === per));
  const opts = [b, ...others.slice(0, 3)].sort(() => Math.random() - 0.5);
  $('resSheet').innerHTML = `<h2>Which battle was it?</h2><p class="verdict">The fighting is over. Take a guess before the reveal.</p><div class="guess">${opts.map(x => `<button data-g="${x.id}">${esc(x.title)}<span>${esc(x.date)}</span></button>`).join('')}</div>`;
  $('resModal').classList.add('show');
  $('resSheet').querySelectorAll('[data-g]').forEach(btn => btn.onclick = () => {
    if (S.guess) return;
    S.guess = { id: btn.dataset.g, right: btn.dataset.g === b.id };
    $('resSheet').querySelectorAll('[data-g]').forEach(x => x.classList.add(x.dataset.g === b.id ? 'right' : x === btn ? 'wrong' : 'x'));
    setTimeout(() => results(true), 1100);
  });
}
function results(force) {
  const G = S.G; if (!G || !G.result || $('resModal').classList.contains('show') && !force) return;
  if (G.opts.mystery && !S.guess) { renderGuess(); return; }
  const R = G.result, b = G.battle, P = G.opts.player, E = P === 'A' ? 'B' : 'A', draft = !!G.opts.draft;
  const sn = s => draft ? (s === P ? 'Your army' : 'The rival') : b.sides[s].short;
  const title = R.winner === P ? `${draft ? 'Your' : sn(P)} victory` : R.winner === E ? `${draft ? 'Rival' : sn(E)} victory` : 'A drawn battle';
  const decisive = R.why === 'broken' ? ' The beaten army has broken and is leaving the field.' : '';
  const hs = R.hist[P], ms = R.score[P];
  let verdict;
  if (draft) verdict = `You scored ${ms}.${decisive}`;
  else {
    const histWin = R.hist.winner === P, nowWin = R.winner === P;
    const changed = !histWin && nowWin ? 'You changed history. ' : histWin && !nowWin ? `History went better: ${b.sides[P].who} won this battle. ` : '';
    verdict = `${changed}You scored ${ms}. ${b.sides[P].who}'s real result scores ${hs} by the same measure, so you did ${ms > hs + 25 ? 'better than' : ms < hs - 25 ? 'worse than' : 'about the same as'} history.${decisive}`;
  }
  if (G.opts.mystery) { const gb = BATTLES.find(x => x.id === S.guess.id); verdict = `It was ${b.title}, ${b.date}, and you commanded ${b.sides[P].who}'s side. ${S.guess.right ? 'You guessed it.' : `You guessed ${gb.title}.`} ` + verdict; }
  const best = store.get('fc_best', {}), key = draft ? 'draft' : G.opts.mystery ? 'mystery' : b.id + P;
  if (G.opts.mystery && best[b.id + P] != null && ms > best[b.id + P] || G.opts.mystery && best[b.id + P] == null) best[b.id + P] = ms;
  if (best[key] == null || ms > best[key]) { best[key] = ms; store.set('fc_best', best); }
  const mx = Math.max(R.L[P].lost, R.L[E].lost, R.hist['loss' + P], R.hist['loss' + E], 1);
  const bar = (v, col, lab) => `<div style="width:${v / mx * 100}%;background:${col}" title="${lab}"></div>`;
  const cmp = (label, mine, hist) => `<div><div class="l"><span>${label}</span><span>${n0(mine)}${draft ? '' : ' (history ' + n0(hist) + ')'}</span></div><div class="bars">${bar(mine, '#e0b84f', 'You')}${draft ? '' : bar(hist, '#7d7a6c', 'History')}</div></div>`;
  const held = G.objectives.map(o => `<span class="obj" style="display:inline-flex;margin:2px"><i style="background:${o.owner ? sideColor(G, o.owner) : '#ccc'}"></i>${esc(o.n)}</span>`).join('');
  $('resSheet').innerHTML = `<h2>${esc(title)}</h2><p class="verdict">${esc(verdict)}</p>
    <div class="big"><div><span>Your score</span><b>${ms}</b></div><div><span>${draft ? 'Rival\'s score' : esc(b.sides[P].who) + ' in history'}</span><b>${draft ? R.score[E] : hs}</b></div></div>
    <div class="cmp">${cmp('Your losses', R.L[P].lost, R.hist['loss' + P])}${cmp('Enemy losses', R.L[E].lost, R.hist['loss' + E])}</div>
    <p class="small" style="margin:0 0 4px">Objectives at the end (${R.vp[P]} of ${R.total} points yours)</p><div>${held}</div>
    ${R.best ? `<p class="small">Hardest-hitting unit: ${esc(R.best.name)}, about ${n0(R.best.kills)} enemy casualties.</p>` : ''}
    <p class="small">Score: up to 500 for objectives, 300 for enemy losses and 200 for keeping your own army whole. Losses include men captured or scattered.</p>
    ${draft ? '' : `<h3 style="font-size:26px;margin:14px 0 6px">What really happened</h3><div class="histtext">${b.history.text}</div>`}
    <div class="btns"><button class="pri" id="rReplay">Watch the replay</button><button id="rAgain">Fight again</button>${draft ? '<button id="rDraft">New draft</button>' : '<button id="rChange">Change history</button>'}<button id="rHome">Battles</button></div>`;
  $('resModal').classList.add('show');
  $('rReplay').onclick = () => { $('resModal').classList.remove('show'); startReplay(); };
  $('rAgain').onclick = () => { $('resModal').classList.remove('show'); start(S.battle, S.opts); };
  if ($('rChange')) $('rChange').onclick = () => { $('resModal').classList.remove('show'); openSetup(b.id); };
  if ($('rDraft')) $('rDraft').onclick = () => { $('resModal').classList.remove('show'); openDraft(); };
  $('rHome').onclick = () => { $('resModal').classList.remove('show'); S.G = null; home(); };
}
function startReplay() {
  const G = S.G;
  S.replay = { i: 0, playing: true, units: G.units.map(u => ({ ...u })), snap: G.snaps[0] };
  S.sel.clear(); panel(); $('replay').classList.add('show');
  $('rpSlider').max = G.snaps.length - 1; $('rpSlider').value = 0; $('rpPlay').textContent = 'Pause';
  fit();
}
function replayTick(real) {
  const R = S.replay, G = S.G;
  if (R.playing) R.i = Math.min(G.snaps.length - 1, R.i + real * 6);
  if (R.i >= G.snaps.length - 1) { R.playing = false; $('rpPlay').textContent = 'Play'; }
  const i = Math.floor(R.i), f = R.i - i, a = G.snaps[i], b = G.snaps[Math.min(i + 1, G.snaps.length - 1)];
  R.snap = a;
  R.units.forEach((u, k) => {
    const p = a.u[k], q = b.u[k];
    u.x = p[0] + (q[0] - p[0]) * f; u.y = p[1] + (q[1] - p[1]) * f; u.face = p[2] + FC.angDiff(p[2], q[2]) * f; u.men = p[3];
    u.state = p[4] === 1 ? 'ok' : p[4] === 2 ? 'rout' : 'gone'; u.form = ['line', 'column', 'square'][p[5]]; u.limbered = !!p[6]; u.melee = 0; u.morale = 100;
  });
  $('rpSlider').value = Math.floor(R.i); $('rpTime').textContent = FC.fmtT(a.t); $('clock').textContent = FC.fmtT(a.t);
}
$('rpPlay').onclick = () => { const R = S.replay; if (!R) return; if (R.i >= S.G.snaps.length - 1) R.i = 0; R.playing = !R.playing; $('rpPlay').textContent = R.playing ? 'Pause' : 'Play'; };
$('rpSlider').oninput = () => { if (S.replay) { S.replay.i = +$('rpSlider').value; } };
$('rpClose').onclick = () => { S.replay = null; $('replay').classList.remove('show'); results(); };

function show(id) {
  S.screen = id;
  for (const s of ['home', 'setup', 'draft']) $(s).classList.toggle('show', s === id);
  $('game').classList.toggle('show', id === 'game');
  window.claude?.hot?.snapshot?.(() => ({ screen: S.screen === 'game' ? 'setup' : S.screen, battle: S.battle && S.battle.id, side: S.side }));
}
const boot = d => { if (d && d.battle && d.screen === 'setup') { S.side = d.side || 'A'; home().then(() => openSetup(d.battle)); } else if (d && d.screen === 'draft') { home(); openDraft(); } else home(); };
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});
}
