// Field Command battle engine: terrain, units, orders, combat, morale, fog of war and the AI.
// Pure logic with no drawing, so it also runs in Node for balance tests.
(function (root) {
'use strict';

const ERA = {
  acw: { infRange: 320, infRate: 0.00045, artRange: 1700, can: 380, artLong: 0.0011, artCan: 0.10, ammoSec: 9000, sight: 1700, lineK: 0.33, lineMax: [300, 0.08], ranks: 3.0, sq: false, smoke: true, arcRange: 150, arcRate: 0.0002, cavVsInf: 2.2 },
  nap: { infRange: 170, infRate: 0.0006, artRange: 1150, can: 320, artLong: 0.0018, artCan: 0.11, ammoSec: 28000, sight: 1500, lineK: 0.22, lineMax: [300, 0.08], ranks: 4.5, sq: true, smoke: true, arcRange: 150, arcRate: 0.0002, cavVsInf: 2.2 },
  // no gunpowder: infantry fights hand to hand, missiles come from archers, slingers and javelin men
  anc: { infRange: 0, infRate: 0, artRange: 0, can: 0, artLong: 0, artCan: 0, ammoSec: 1e9, sight: 2200, lineK: 0.06, lineMax: [220, 0.02], ranks: 8, meleeRanks: 4, sq: false, smoke: false, arcRange: 140, arcRate: 0.00025, cavVsInf: 1.4, cavVsHeld: 0.85 },
  med: { infRange: 0, infRate: 0, artRange: 0, can: 0, artLong: 0, artCan: 0, ammoSec: 1e9, sight: 2000, lineK: 0.2, lineMax: [150, 0.06], ranks: 4, meleeRanks: 3, sq: false, smoke: false, arcRange: 210, arcRate: 0.0003, cavVsInf: 1.25, cavVsHeld: 0.6 },
};
const SPEED = { arc: { line: 1.0, column: 1.3, square: 1.0 }, inf: { line: 0.85, column: 1.25, square: 0.2 }, cav: { line: 2.4, column: 2.8, square: 2.4 }, art: { line: 1.5, column: 1.6, square: 1.5 }, hq: { line: 4, column: 4, square: 4 } };
const CREW = 15;           // men per gun
const VCELL = 50;          // fog-of-war grid in meters
const DEG = Math.PI / 180;
const COVER = { open: 0, woods: 1, town: 2, orchard: 3, ice: 4, farm: 5, water: 6 };

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const parseT = s => { const [h, m] = s.split(':').map(Number); return h * 3600 + m * 60; };
const fmtT = t => { const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60); return `${(h + 11) % 12 + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
const angDiff = (a, b) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
const dirAng = (dx, dy) => Math.atan2(dx, -dy); // compass angle of a vector (x east, y south)

// ---------------------------------------------------------------- geometry
function segSeg(p1x, p1y, q1x, q1y, p2x, p2y, q2x, q2y) {
  // squared distance between two segments
  const d1x = q1x - p1x, d1y = q1y - p1y, d2x = q2x - p2x, d2y = q2y - p2y, rx = p1x - p2x, ry = p1y - p2y;
  const a = d1x * d1x + d1y * d1y, e = d2x * d2x + d2y * d2y, f = d2x * rx + d2y * ry;
  let s, t;
  if (a < 1e-9 && e < 1e-9) return rx * rx + ry * ry;
  if (a < 1e-9) { s = 0; t = clamp(f / e, 0, 1); }
  else {
    const c = d1x * rx + d1y * ry;
    if (e < 1e-9) { t = 0; s = clamp(-c / a, 0, 1); }
    else {
      const b = d1x * d2x + d1y * d2y, den = a * e - b * b;
      s = den !== 0 ? clamp((b * f - c * e) / den, 0, 1) : 0;
      t = (b * s + f) / e;
      if (t < 0) { t = 0; s = clamp(-c / a, 0, 1); } else if (t > 1) { t = 1; s = clamp((b - c) / a, 0, 1); }
    }
  }
  const dx = p1x + d1x * s - (p2x + d2x * t), dy = p1y + d1y * s - (p2y + d2y * t);
  return dx * dx + dy * dy;
}
function segsCross(ax, ay, bx, by, cx, cy, dx, dy) {
  const d = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx);
  if (Math.abs(d) < 1e-9) return false;
  const u = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / d, v = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / d;
  return u > 0 && u < 1 && v > 0 && v < 1;
}
function pip(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function distToSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
  const t = l ? clamp(((px - ax) * dx + (py - ay) * dy) / l, 0, 1) : 0;
  return Math.hypot(px - ax - dx * t, py - ay - dy * t);
}
// seeded random for repeatable maps
function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

// ---------------------------------------------------------------- terrain
function buildTerrain(battle, dem) {
  const [la0, la1, lo0, lo1] = dem.bbox, latc = (la0 + la1) / 2;
  const mx = 111320 * Math.cos(latc * DEG), my = 110950;
  const P = ll => [(ll[1] - lo0) * mx, (la1 - ll[0]) * my];
  const T = { W: dem.width, H: dem.height, nx: dem.nx, ny: dem.ny, cell: dem.cell, P };
  T.elev = new Float32Array(dem.data.length);
  for (let i = 0; i < dem.data.length; i++) T.elev[i] = dem.base + dem.data[i] * dem.scale;
  let lo = 1e9, hi = -1e9; for (const v of T.elev) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  T.lo = lo; T.hi = hi;
  const m = battle.map;
  const conv = f => f.poly ? { ...f, poly: f.poly.map(P) } : { ...f, c: P(f.at) };
  T.woods = (m.woods || []).map(conv); T.orchards = (m.orchards || []).map(conv); T.towns = (m.towns || []).map(conv);
  T.farms = (m.farms || []).map(conv); T.ice = (m.ice || []).map(conv);
  T.roads = (m.roads || []).map(r => ({ ...r, pts: r.pts.map(P) }));
  T.streams = (m.streams || []).map(r => ({ ...r, pts: r.pts.map(P) }));
  T.rivers = (m.rivers || []).map(r => ({ ...r, pts: r.pts.map(P) }));
  T.walls = (m.walls || []).map(w => w.map(P));
  T.labels = (m.labels || []).map(l => ({ ...l, c: P(l.at) }));
  // linear obstacles as segments
  T.fences = []; T.brooks = []; T.wallSegs = []; T.roadSegs = [];
  for (const r of T.roads) for (let i = 1; i < r.pts.length; i++) {
    const s = [r.pts[i - 1][0], r.pts[i - 1][1], r.pts[i][0], r.pts[i][1]];
    T.roadSegs.push(s); if (r.fenced) T.fences.push(s);
  }
  for (const r of T.streams) for (let i = 1; i < r.pts.length; i++) T.brooks.push([r.pts[i - 1][0], r.pts[i - 1][1], r.pts[i][0], r.pts[i][1]]);
  for (const w of T.walls) for (let i = 1; i < w.length; i++) T.wallSegs.push([w[i - 1][0], w[i - 1][1], w[i][0], w[i][1]]);
  // cover grid at DEM resolution
  T.cover = new Uint8Array(T.nx * T.ny);
  const inF = (f, x, y, pad = 0) => f.poly ? pip(x, y, f.poly) : Math.hypot(x - f.c[0], y - f.c[1]) <= (f.r || (f.big ? 65 : 40)) + pad;
  for (let j = 0; j < T.ny; j++) for (let i = 0; i < T.nx; i++) {
    const x = i * T.cell, y = j * T.cell; let c = 0;
    for (const f of T.ice) if (inF(f, x, y)) c = COVER.ice;
    for (const f of T.orchards) if (inF(f, x, y)) c = COVER.orchard;
    for (const f of T.woods) if (inF(f, x, y)) c = COVER.woods;
    for (const f of T.towns) if (inF(f, x, y, -T.cell * 0.3)) c = COVER.town;
    for (const f of T.farms) if (inF(f, x, y)) c = COVER.farm;
    for (const r of T.rivers) for (let k = 1; k < r.pts.length; k++) if (distToSeg(x, y, r.pts[k - 1][0], r.pts[k - 1][1], r.pts[k][0], r.pts[k][1]) < r.w / 2 + T.cell * 0.3) { if (!T.roadSegs.some(sg => distToSeg(x, y, sg[0], sg[1], sg[2], sg[3]) < 30)) c = COVER.water; }
    T.cover[j * T.nx + i] = c;
  }
  // fog-of-war grid
  T.vnx = Math.ceil(T.W / VCELL); T.vny = Math.ceil(T.H / VCELL);
  T.vElev = new Float32Array(T.vnx * T.vny); T.vObs = new Float32Array(T.vnx * T.vny); T.vCov = new Uint8Array(T.vnx * T.vny);
  for (let j = 0; j < T.vny; j++) for (let i = 0; i < T.vnx; i++) {
    const x = (i + 0.5) * VCELL, y = (j + 0.5) * VCELL, k = j * T.vnx + i, c = coverAt(T, x, y);
    T.vElev[k] = elevAt(T, x, y); T.vCov[k] = c;
    T.vObs[k] = c === COVER.woods ? 14 : c === COVER.town ? 9 : c === COVER.farm ? 7 : c === COVER.orchard ? 3 : 0;
  }
  return T;
}
function elevAt(T, x, y) {
  const fx = clamp(x / T.cell, 0, T.nx - 1.001), fy = clamp(y / T.cell, 0, T.ny - 1.001);
  const i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, e = T.elev, n = T.nx;
  return e[j * n + i] * (1 - u) * (1 - v) + e[j * n + i + 1] * u * (1 - v) + e[(j + 1) * n + i] * (1 - u) * v + e[(j + 1) * n + i + 1] * u * v;
}
function coverAt(T, x, y) {
  const i = clamp(Math.round(x / T.cell), 0, T.nx - 1), j = clamp(Math.round(y / T.cell), 0, T.ny - 1);
  return T.cover[j * T.nx + i];
}
function nearRoad(T, x, y) { for (const s of T.roadSegs) if (distToSeg(x, y, s[0], s[1], s[2], s[3]) < 18) return true; return false; }

// ---------------------------------------------------------------- units
let UID = 1;
function makeUnit(d, battle, T, era) {
  const t = d.t, men = t === 'art' ? d.m * CREW : d.m;
  const [x, y] = T.P(d.at);
  const u = {
    id: UID++, side: d.s, name: d.n, type: t, nat: d.nat, q: d.q || 1, men, men0: men, x, y, face: (d.f || 0) * DEG,
    form: d.form || 'line', morale: 100, maxMorale: 100, state: d.arrive ? 'pending' : 'ok', arrive: d.arrive ? parseT(d.arrive) : 0,
    plan: (d.plan || []).map(p => ({ ...p, t: p.t ? parseT(p.t) : null, to: p.to ? T.P(p.to) : null, done: false })),
    role: d.role || '', ammo: t === 'art' || t === 'arc' ? (d.ammo || 1) : (d.ammo || 0), ammoTracked: t === 'art' || t === 'arc' || !!d.ammo,
    mode: 'hold', dest: null, target: 0, halt: 0, limbered: false, melee: 0, meleeT: 0, contactT: 0,
    lastFire: -1e9, underFire: -1e9, kills: 0, home: d.home || battle.sides[d.s].home, div: d.div || '',
    fp: d.fp || 1, seen: { A: false, B: false }, ghost: null, autoSq: false, prevForm: 'line', fx: 0, aiT: Math.random() * 10,
    data: d,
  };
  if (t === 'art' || t === 'hq') u.form = 'line';
  return u;
}
function guns(u) { return u.type === 'art' ? u.men / CREW : 0; }
function dims(G, u) {
  const E = G.era, m = Math.max(u.men, 1);
  if (u.type === 'hq') return [22, 22];
  if (u.type === 'art') return u.limbered ? [40, 30 + guns(u) * 3] : [12 + guns(u) * 14, 30];
  if (u.type === 'cav') return u.form === 'column' ? [60, 30 + m * 0.04] : [clamp(Math.min(m * 0.9, 150 + m * 0.08), 40, 600), 32];
  if (u.type === 'arc') return u.form === 'column' ? [60, 25 + m * 0.03] : [clamp(Math.min(m * 0.5, 150 + m * 0.12), 40, 800), 16];
  const lw = clamp(Math.min(m * E.lineK, E.lineMax[0] + m * E.lineMax[1]), 40, 950);
  if (u.form === 'column') return [Math.min(lw, 50 + m * 0.012), 25 + m * 0.035];
  if (u.form === 'square') { const s = clamp(Math.sqrt(m) * 1.6, 35, 160); return [s, s]; }
  return [lw, 18 + m / 250];
}
function capsule(G, u) {
  const [w, d] = dims(G, u), hl = Math.max(0, (w - d) / 2), ax = Math.cos(u.face), ay = Math.sin(u.face);
  return { x1: u.x - ax * hl, y1: u.y - ay * hl, x2: u.x + ax * hl, y2: u.y + ay * hl, r: Math.min(w, d) / 2 };
}
function capDist(G, a, b, ca, cb) {
  ca = ca || capsule(G, a); cb = cb || capsule(G, b);
  return Math.sqrt(segSeg(ca.x1, ca.y1, ca.x2, ca.y2, cb.x1, cb.y1, cb.x2, cb.y2)) - ca.r - cb.r;
}
const alive = u => u.state === 'ok' || u.state === 'rout';
const fighting = u => u.state === 'ok';

// ---------------------------------------------------------------- game creation
function createGame(battle, dem, opts = {}) {
  UID = 1;
  const T = buildTerrain(battle, dem), era = ERA[battle.era];
  const G = {
    battle, T, era, opts: { fog: true, couriers: true, autoSquare: true, player: 'A', ...opts },
    t: parseT(battle.start), t0: parseT(battle.start), tEnd: parseT(battle.end), units: [], couriers: [], log: [], fx: [],
    snaps: [], over: false, result: null, fogUntil: battle.fog ? parseT(battle.fog.until) : 0, fogBelow: battle.fog ? battle.fog.below : 0,
    hqDead: { A: false, B: false }, broken: { A: false, B: false }, fireAcc: 0, objAcc: 0, visAcc: 0, snapAcc: 0, aiAcc: 0,
    stats: { A: { lost: 0, fled: 0 }, B: { lost: 0, fled: 0 } }, mud: !!battle.mud, deploy: !!opts.freeDeploy,
    sq: era.sq && !battle.noSquares, names: { A: battle.sides.A.short, B: battle.sides.B.short },
  };
  if (opts.mystery) { const p = G.opts.player || 'A'; G.names[p] = 'Blue'; G.names[p === 'A' ? 'B' : 'A'] = 'Red'; }
  const W = new Set(opts.whatifs || []);
  const chosen = (battle.whatifs || []).filter(w => W.has(w.id));
  // starting time shift (whatif)
  let shift = 0;
  for (const w of chosen) if (w.start) { shift = parseT(w.start) - G.t0; G.t = G.t0 = parseT(w.start); }
  if (chosen.some(w => w.nofog)) G.fogUntil = 0;
  if (!G.opts.fog) G.fogUntil = 0;
  let list;
  if (opts.draft) {
    list = draftUnits(battle, T, opts.draft);
    G.tEnd = G.t0 + 4 * 3600;
  } else {
    list = battle.units.map(d => ({ ...d }));
    for (const w of chosen) {
      if (w.add) list.push(...w.add.map(d => ({ ...d })));
      if (w.delayNat) for (const d of list) if (d.nat === w.delayNat.nat && d.arrive) d.arrive = addMin(d.arrive, w.delayNat.minutes);
      if (w.delayNames) for (const d of list) if (w.delayNames.names.includes(d.n) && d.arrive) d.arrive = addMin(d.arrive, w.delayNames.minutes);
      if (w.plans) for (const d of list) if (w.plans[d.n]) d.plan = w.plans[d.n];
      if (w.set) for (const d of list) {
        const st = w.set;
        if (st.side && d.s !== st.side || st.type && d.t !== st.type || st.name && d.n !== st.name) continue;
        if (st.ammo != null) d.ammo = st.ammo;
        if (st.q != null) d.q = st.q;
        if (st.m != null) d.m = st.m <= 5 ? Math.round(d.m * st.m) : st.m;
      }
      if (w.remove) list = list.filter(d => !w.remove.includes(d.n));
      if (w.dry) G.mud = false;
      if (w.together) for (const d of list) if (d.s === w.side && d.plan && d.plan[0] && d.plan[0].t) d.plan = [{ ...d.plan[0], t: w.together }, ...d.plan.slice(1)];
    }
    if (shift) for (const d of list) if (d.plan) d.plan = d.plan.map(p => p.t ? { ...p, t: addMin(p.t, shift / 60) } : p);
  }
  for (const x of opts.extra || []) list.push(extraUnit(battle, T, x, G.t0));
  for (const d of list) G.units.push(makeUnitXY(d, battle, T, era));
  for (const u of G.units) if (u.arrive && u.arrive <= G.t) u.state = 'ok';
  G.objectives = battle.objectives.map(o => { const [x, y] = T.P(o.at); return { ...o, x, y, owner: o.own, hold: 0 }; });
  G.zones = {}; for (const s of ['A', 'B']) { const z = battle.zones[s], a = T.P(z[0]), b = T.P(z[1]); G.zones[s] = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]; }
  G.vis = { A: new Uint16Array(T.vnx * T.vny), B: new Uint16Array(T.vnx * T.vny) };
  G.men0 = { A: 0, B: 0 };
  for (const u of G.units) if (u.state === 'ok') G.men0[u.side] += u.men0;
  for (const u of G.units) u.start = [u.x, u.y];
  updateAllVision(G, true); updateSeen(G); snapshot(G);
  if (opts.mystery) anonymize(G);
  log(G, opts.mystery ? 'The battle begins.' : `${battle.title}, ${fmtT(G.t)}. The battle begins.`, '', 'start');
  return G;
}
const ORD = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
// mystery battles: plain names for units and objectives so nothing gives the battle away
function anonymize(G) {
  const word = { inf: 'Infantry', cav: 'Cavalry', art: 'Battery', arc: G.era.infRange ? 'Skirmishers' : 'Archers' };
  const cnt = {};
  for (const u of G.units) {
    if (u.type === 'hq') { u.name = 'Headquarters'; continue; }
    const k = u.side + u.type; cnt[k] = (cnt[k] || 0) + 1;
    u.name = `${ORD(cnt[k])} ${word[u.type]}`;
  }
  const T = G.T, sorted = [...T.elev].sort((a, b) => a - b), high = sorted[Math.floor(sorted.length * 0.7)];
  const used = {};
  G.objectives.forEach(o => {
    const c = coverAt(T, o.x, o.y);
    const w = c === COVER.town ? 'Village' : c === COVER.farm ? 'Farm' : c === COVER.woods ? 'Woods' : elevAt(T, o.x, o.y) > high ? 'Hill' : 'Field';
    used[w] = (used[w] || 0) + 1;
    o.n = `${w} ${String.fromCharCode(64 + used[w])}`;
  });
}
function addMin(s, m) { const t = parseT(s) + m * 60; return `${Math.floor(t / 3600)}:${String(Math.floor(t % 3600 / 60)).padStart(2, '0')}`; }
function homeEdgePoint(T, home, along = 0.5) {
  return home === 'W' ? [30, T.H * along] : home === 'E' ? [T.W - 30, T.H * along] : home === 'N' ? [T.W * along, 30] : [T.W * along, T.H - 30];
}
function extraUnit(battle, T, x, t0) {
  // x: {side, item, delay(min), along(0..1)}
  const side = x.side, home = battle.sides[side].home, [px, py] = homeEdgePoint(T, home, x.along ?? 0.5);
  const d = { ...x.item, s: side, at: null, f: { W: 90, E: 270, N: 180, S: 0 }[home], role: 'reserve', arrive: null };
  d._xy = [px, py];
  if (x.delay > 0) { const t = t0 + x.delay * 60; d.arrive = `${Math.floor(t / 3600)}:${String(Math.floor(t % 3600 / 60)).padStart(2, '0')}`; }
  d.n = (x.item.n) + ' (added)';
  return d;
}
function draftUnits(battle, T, draft) {
  const out = [];
  for (const s of ['A', 'B']) {
    const z = battle.zones[s], a = T.P(z[0]), b = T.P(z[1]);
    const x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), y0 = Math.min(a[1], b[1]), y1 = Math.max(a[1], b[1]);
    const other = battle.zones[s === 'A' ? 'B' : 'A'], oa = T.P(other[0]), ob = T.P(other[1]);
    const ocx = (oa[0] + ob[0]) / 2, ocy = (oa[1] + ob[1]) / 2, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const horiz = Math.abs(ocx - cx) > Math.abs(ocy - cy); // enemy east/west of us
    const f = horiz ? (ocx > cx ? 90 : 270) : (ocy > cy ? 180 : 0);
    // front line position (70% toward enemy), lines along the perpendicular axis
    const frontT = 0.72, backT = 0.4;
    const pos = (tAlong, depthT) => horiz
      ? [ocx > cx ? x0 + (x1 - x0) * depthT : x1 - (x1 - x0) * depthT, y0 + (y1 - y0) * tAlong]
      : [x0 + (x1 - x0) * tAlong, ocy > cy ? y0 + (y1 - y0) * depthT : y1 - (y1 - y0) * depthT];
    const picks = draft[s]; const inf = picks.filter(p => p.t === 'inf'), cav = picks.filter(p => p.t === 'cav'), art = picks.filter(p => p.t === 'art');
    const place = (arr, depthT, from, to) => arr.forEach((p, i) => {
      const tt = arr.length === 1 ? (from + to) / 2 : from + (to - from) * i / (arr.length - 1);
      out.push({ ...p, s, f, _xy: pos(tt, depthT), role: '' });
    });
    place(inf, frontT, 0.2, 0.8); place(art, frontT - 0.12, 0.3, 0.7);
    place(cav.filter((_, i) => i % 2 === 0), backT, 0.08, 0.12); place(cav.filter((_, i) => i % 2 === 1), backT, 0.9, 0.92);
    out.push({ s, n: s === 'A' ? 'Commander (HQ)' : 'Commander (HQ)', t: 'hq', m: 60, nat: picks[0]?.nat || 'fra', f, _xy: pos(0.5, 0.15) });
  }
  return out;
}
// generated units (draft, added reinforcements) carry an _xy position in meters
function makeUnitXY(d, battle, T, era) { if (d._xy) { const u = makeUnit({ ...d, at: [0, 0] }, battle, T, era); u.x = d._xy[0]; u.y = d._xy[1]; return u; } return makeUnit(d, battle, T, era); }

// ---------------------------------------------------------------- logging, couriers, orders
function log(G, text, side, kind, unit) { G.log.push({ t: G.t, text, side, kind, uid: unit ? unit.id : 0, n: G.log.length }); }
function hq(G, side) { return G.units.find(u => u.side === side && u.type === 'hq' && u.state === 'ok'); }
function order(G, u, o, instant) {
  if (!alive(u) || u.state === 'pending') return;
  const useCourier = !instant && !G.deploy && G.opts.couriers && u.type !== 'hq';
  G.couriers = G.couriers.filter(c => c.uid !== u.id || c.o.k === 'form');
  if (!useCourier) return applyOrder(G, u, o);
  const h = hq(G, u.side);
  const sx = h ? h.x : u.start[0], sy = h ? h.y : u.start[1];
  const d = Math.hypot(u.x - sx, u.y - sy);
  const delay = (25 + d / 6) * (h ? 1 : 2);
  G.couriers.push({ uid: u.id, o, t0: G.t, t1: G.t + delay, x: sx, y: sy, side: u.side });
}
function applyOrder(G, u, o) {
  if (u.state !== 'ok') { if (u.state === 'rout') u.pendingRally = o; return; }
  if (o.k === 'form') {
    if (u.type === 'inf' && (o.form !== 'square' || G.sq) || (u.type === 'cav' || u.type === 'arc') && o.form !== 'square') {
      if (u.form !== o.form) { u.form = o.form; u.halt = Math.max(u.halt, o.form === 'square' ? 25 : 50); }
      u.autoSq = false;
    }
    return;
  }
  u.target = 0; u.dest = null; u.plannedCharge = false;
  if (o.k === 'hold') { u.mode = 'hold'; return; }
  if (o.k === 'move' || o.k === 'charge') { u.mode = o.k; u.dest = [clamp(o.x, 10, G.T.W - 10), clamp(o.y, 10, G.T.H - 10)]; if (u.type === 'hq') u.mode = 'move'; }
  if (o.k === 'attack') { u.mode = 'charge'; u.target = o.target; const t = unitById(G, o.target); if (t) u.dest = [t.x, t.y]; }
  if (o.k === 'retreat') { const [hx, hy] = homeVec(u.home); u.mode = 'move'; u.dest = [clamp(u.x + hx * 600, 10, G.T.W - 10), clamp(u.y + hy * 600, 10, G.T.H - 10)]; }
  if (u.type === 'art' && u.mode !== 'hold' && !u.limbered) { u.limbered = true; u.halt = Math.max(u.halt, 40); }
}
function unitById(G, id) { return G.units[id - 1] && G.units[id - 1].id === id ? G.units[id - 1] : G.units.find(u => u.id === id); }
function homeVec(h) { return h === 'W' ? [-1, 0] : h === 'E' ? [1, 0] : h === 'N' ? [0, -1] : [0, 1]; }

// ---------------------------------------------------------------- fog of war
function inFog(G, k) { return G.t < G.fogUntil && G.T.vElev[k] < G.fogBelow; }
function viewshed(G, u) {
  const T = G.T, out = [];
  const ox = u.x, oy = u.y, oi = clamp(Math.floor(ox / VCELL), 0, T.vnx - 1), oj = clamp(Math.floor(oy / VCELL), 0, T.vny - 1);
  const ok = oj * T.vnx + oi;
  let R = (u.type === 'cav' || u.type === 'hq' ? 1.2 : 1) * G.era.sight;
  const fogNow = G.t < G.fogUntil;
  if (fogNow && T.vElev[ok] < G.fogBelow) R = 300;
  const oh = elevAt(T, ox, oy) + (u.type === 'cav' || u.type === 'hq' ? 4 : 2.5);
  const rc = Math.ceil(R / VCELL);
  for (let j = Math.max(0, oj - rc); j <= Math.min(T.vny - 1, oj + rc); j++) {
    for (let i = Math.max(0, oi - rc); i <= Math.min(T.vnx - 1, oi + rc); i++) {
      const tx = (i + 0.5) * VCELL, ty = (j + 0.5) * VCELL, dx = tx - ox, dy = ty - oy, dist = Math.hypot(dx, dy), k = j * T.vnx + i;
      if (dist > R) continue;
      if (fogNow && T.vElev[k] < G.fogBelow && dist > 300) continue;
      if (dist < VCELL * 1.6) { out.push(k); continue; }
      const th = T.vElev[k] + 2, n = Math.ceil(dist / (VCELL * 0.8));
      let vis = true;
      for (let s = 1; s < n; s++) {
        const f = s / n, sx = ox + dx * f, sy = oy + dy * f;
        const si = (sx / VCELL) | 0, sj = (sy / VCELL) | 0, sk = sj * T.vnx + si;
        const lineH = oh + (th - oh) * f;
        const near = f * dist < 80 || (1 - f) * dist < 60;
        if (T.vElev[sk] + (near ? 0 : T.vObs[sk]) > lineH) { vis = false; break; }
      }
      if (vis) out.push(k);
    }
  }
  return out;
}
function updateVision(G, u) {
  const V = G.vis[u.side];
  if (u.vs) for (const k of u.vs) V[k]--;
  u.vs = (u.state === 'ok') ? viewshed(G, u) : null;
  if (u.vs) for (const k of u.vs) V[k]++;
  u.vx = u.x; u.vy = u.y; u.vt = G.t;
}
function updateAllVision(G) { for (const u of G.units) if (u.state === 'ok' || u.vs) updateVision(G, u); }
function stepVision(G, budget) {
  // refresh the observers that moved most or are oldest
  const cand = [];
  for (const u of G.units) {
    if (u.state !== 'ok') { if (u.vs) updateVision(G, u); continue; }
    const moved = u.vs ? Math.hypot(u.x - u.vx, u.y - u.vy) : 1e9, age = G.t - (u.vt || 0);
    const pri = moved / 60 + age / 240 + (G.t < G.fogUntil + 120 && age > 120 ? 2 : 0);
    if (pri >= 1) cand.push([pri, u]);
  }
  cand.sort((a, b) => b[0] - a[0]);
  for (let i = 0; i < Math.min(budget, cand.length); i++) updateVision(G, cand[i][1]);
}
function canSee(G, side, e) {
  if (!G.opts.fog) return true;
  if (e.state === 'pending' || e.state === 'gone') return false;
  const T = G.T, k = clamp(Math.floor(e.y / VCELL), 0, T.vny - 1) * T.vnx + clamp(Math.floor(e.x / VCELL), 0, T.vnx - 1);
  let near = 1e9;
  for (const f of G.units) if (f.side === side && f.state === 'ok') { const d = Math.hypot(f.x - e.x, f.y - e.y); if (d < near) near = d; }
  if (near < 160) return true;
  if (G.vis[side][k] === 0) {
    // muzzle flashes and smoke give away firing guns
    if (e.type === 'art' && G.t - e.lastFire < 90 && near < 2600 && !inFog(G, k)) return true;
    return false;
  }
  const c = coverAt(T, e.x, e.y);
  if ((c === COVER.woods || c === COVER.town) && near > 350) return G.t - e.lastFire < 60;
  return true;
}
function updateSeen(G) {
  for (const e of G.units) for (const s of ['A', 'B']) {
    if (s === e.side) { e.seen[s] = alive(e); continue; }
    const v = alive(e) && canSee(G, s, e);
    e.seen[s] = v;
    if (v && s === G.opts.player) e.ghost = { x: e.x, y: e.y, face: e.face, form: e.form, men: e.men, t: G.t, state: e.state, limbered: e.limbered };
  }
}

// ---------------------------------------------------------------- simulation step
function step(G, dt) {
  if (G.over) return;
  G.t += dt;
  // arrivals
  for (const u of G.units) if (u.state === 'pending' && G.t >= u.arrive) {
    u.state = 'ok'; G.men0[u.side] += u.men0;
    log(G, `${u.name} arrives on the field.`, u.side, 'arrive', u);
  }
  // couriers
  if (G.couriers.length) {
    const keep = [];
    for (const c of G.couriers) { if (G.t >= c.t1) { const u = unitById(G, c.uid); if (u) applyOrder(G, u, c.o); } else keep.push(c); }
    G.couriers = keep;
  }
  const caps = new Map();
  for (const u of G.units) if (alive(u)) caps.set(u.id, capsule(G, u));
  // contacts and melee
  meleeStep(G, dt, caps);
  // movement
  for (const u of G.units) if (alive(u)) moveUnit(G, u, dt, caps);
  separate(G, caps);
  // fire every 4 s
  G.fireAcc += dt; if (G.fireAcc >= 4) { fireStep(G, G.fireAcc); G.fireAcc = 0; }
  // morale & state
  for (const u of G.units) if (alive(u)) moraleStep(G, u, dt);
  // vision + seen every 6 s
  G.visAcc += dt; if (G.visAcc >= 6) { stepVision(G, 8); updateSeen(G); G.visAcc = 0; }
  // AI every 10 s
  G.aiAcc += dt; if (G.aiAcc >= 10) { aiStep(G); G.aiAcc = 0; }
  G.objAcc += dt; if (G.objAcc >= 10) { objectiveStep(G, G.objAcc); G.objAcc = 0; }
  G.snapAcc += dt; if (G.snapAcc >= 60) { snapshot(G); G.snapAcc = 0; }
  for (const f of G.fx) f.age += dt;
  if (G.fx.length) G.fx = G.fx.filter(f => f.age < f.life);
  checkEnd(G);
}

function moveUnit(G, u, dt, caps) {
  const T = G.T;
  if (u.halt > 0) { u.halt -= dt; return; }
  if (u.melee && u.state === 'ok') return;
  let tx, ty, speed, mode = u.mode;
  if (u.state === 'rout') {
    // run home, away from the nearest enemy
    const [hx, hy] = homeVec(u.home); let ax = hx * 2, ay = hy * 2, nd = 1e9;
    for (const e of G.units) if (e.side !== u.side && fighting(e)) { const d = Math.hypot(e.x - u.x, e.y - u.y); if (d < 500 && d > 1) { ax += (u.x - e.x) / d; ay += (u.y - e.y) / d; } nd = Math.min(nd, d); }
    const l = Math.hypot(ax, ay) || 1; tx = u.x + ax / l * 100; ty = u.y + ay / l * 100;
    speed = (u.type === 'cav' ? 4 : u.type === 'art' ? 1.4 : 1.7);
  } else {
    if (u.target) {
      const t = unitById(G, u.target);
      if (!t || !alive(t) || t.state === 'rout' && u.type !== 'cav') { u.target = 0; u.mode = 'hold'; u.dest = null; mode = 'hold'; }
      else if (t.seen[u.side]) u.dest = [t.x, t.y];
    }
    if (mode === 'hold' || !u.dest) {
      if (u.type === 'art' && u.limbered) { u.limbered = false; u.halt = 60; }
      faceEnemy(G, u, dt); return;
    }
    [tx, ty] = u.dest;
    speed = SPEED[u.type][u.form] || 1;
    if (u.type === 'art' && !u.limbered) { u.limbered = true; u.halt = 40; return; }
  }
  const dx = tx - u.x, dy = ty - u.y, dist = Math.hypot(dx, dy);
  if (dist < 6 && u.state === 'ok') { arrive(G, u); return; }
  const want = dirAng(dx, dy);
  // turning: lines wheel slowly before stepping off
  const turn = (u.type === 'inf' ? (u.form === 'line' ? 2.0 : 9) : u.type === 'cav' ? 6 : 12) * DEG * dt;
  let da = angDiff(u.face, want);
  if (u.state === 'rout') u.face += clamp(da, -turn * 3, turn * 3);
  else if (u.type === 'inf' && u.form === 'line' && Math.abs(da) > Math.PI * 0.75 && dist < 400) { da = 0; /* step back without turning */ }
  else u.face += clamp(da, -turn, turn);
  if (u.state === 'ok' && Math.abs(angDiff(u.face, want)) > 35 * DEG && !(u.type === 'inf' && u.form === 'line' && Math.abs(angDiff(u.face, want)) > Math.PI * 0.75 && dist < 400)) return;
  // terrain
  const c = coverAt(T, u.x, u.y);
  let mul = 1;
  if (c === COVER.woods) mul *= u.type === 'inf' ? 0.55 : u.type === 'cav' ? 0.35 : 0.3;
  else if (c === COVER.town || c === COVER.farm) mul *= 0.65;
  else if (c === COVER.ice) mul *= 0.45;
  else if (c === COVER.orchard) mul *= 0.85;
  if (G.mud) mul *= 0.8;
  const sl = (elevAt(T, u.x + dx / dist * 20, u.y + dy / dist * 20) - elevAt(T, u.x, u.y)) / 20;
  if (sl > 0) mul *= 1 - clamp(sl * 6, 0, 0.45);
  if ((u.form === 'column' || u.limbered || u.type === 'hq') && nearRoad(T, u.x, u.y)) mul *= 1.3;
  if (u.state === 'ok' && mode === 'charge') {
    const near = nearestEnemy(G, u, true);
    if (near && near.d < (u.type === 'cav' ? 350 : 200)) mul *= u.type === 'cav' ? 2.0 : 1.5;
  }
  if (u.morale < 45 && u.state === 'ok') mul *= 0.8;
  let stepLen = Math.min(dist, speed * mul * dt);
  if (u.state === 'rout') stepLen = speed * mul * dt;
  let nx = u.x + Math.sin(u.state === 'rout' ? want : u.face) * stepLen, ny = u.y - Math.cos(u.state === 'rout' ? want : u.face) * stepLen;
  if (u.state === 'ok' && u.form === 'line' && u.type === 'inf' && Math.abs(angDiff(u.face, want)) > Math.PI * 0.75) { nx = u.x + dx / dist * stepLen * 0.5; ny = u.y + dy / dist * stepLen * 0.5; }
  // map edge: routing units leave the field
  if (nx < 0 || ny < 0 || nx > T.W || ny > T.H) {
    if (u.state === 'rout') { u.state = 'gone'; u.fled = true; G.stats[u.side].fled += u.men; log(G, `${u.name} has fled the field.`, u.side, 'fled', u); return; }
    nx = clamp(nx, 5, T.W - 5); ny = clamp(ny, 5, T.H - 5);
  }
  // rivers can be crossed only at bridges
  if (coverAt(T, nx, ny) === COVER.water) {
    if (u.state === 'rout') { const l = u.men * 0.002 * dt; u.men -= l; G.stats[u.side].lost += l; }
    return;
  }
  // stop at enemy contact
  if (u.state === 'ok') {
    const cu = caps.get(u.id), ox = nx - u.x, oy = ny - u.y;
    const moved = { x1: cu.x1 + ox, y1: cu.y1 + oy, x2: cu.x2 + ox, y2: cu.y2 + oy, r: cu.r };
    for (const e of G.units) {
      if (e.side === u.side || !alive(e)) continue;
      const ce = caps.get(e.id); if (!ce) continue;
      if (Math.abs(e.x - u.x) > 1500 || Math.abs(e.y - u.y) > 1500) continue;
      const after = Math.sqrt(segSeg(moved.x1, moved.y1, moved.x2, moved.y2, ce.x1, ce.y1, ce.x2, ce.y2)) - moved.r - ce.r;
      if (after < 3) {
        const before = Math.sqrt(segSeg(cu.x1, cu.y1, cu.x2, cu.y2, ce.x1, ce.y1, ce.x2, ce.y2)) - cu.r - ce.r;
        if (after < before) {
          if (!u.contactT) u.contactT = G.t;
          const f = clamp((before - 1) / Math.max(0.01, before - after), 0, 1);
          nx = u.x + (nx - u.x) * f; ny = u.y + (ny - u.y) * f; break;
        }
      }
    }
  }
  // fences, walls and brooks
  if (u.state === 'ok' && u.type !== 'hq') {
    for (const s of T.fences) if (segsCross(u.x, u.y, nx, ny, s[0], s[1], s[2], s[3])) { u.halt = u.form === 'line' ? 45 : 25; if (u.type === 'cav') u.halt = 30; if (u.type === 'art') u.halt = 60; }
    for (const s of T.wallSegs) if (segsCross(u.x, u.y, nx, ny, s[0], s[1], s[2], s[3])) u.halt = Math.max(u.halt, u.type === 'cav' ? 60 : 25);
    for (const s of T.brooks) if (segsCross(u.x, u.y, nx, ny, s[0], s[1], s[2], s[3])) u.halt = Math.max(u.halt, u.type === 'art' ? 90 : 20);
  }
  // crossing the frozen ponds while routing costs men (simplified: the ice broke under artillery fire)
  if (u.state === 'rout' && c === COVER.ice) { const l = u.men * 0.0015 * dt; u.men -= l; G.stats[u.side].lost += l; }
  u.x = nx; u.y = ny;
}
function arrive(G, u) {
  u.dest = null; u.target = 0;
  u.mode = 'hold';
  if (u.type === 'art' && u.limbered) { u.limbered = false; u.halt = 60; }
}
function faceEnemy(G, u, dt) {
  if (u.form === 'square' || u.type === 'hq' || u.melee) return;
  const e = nearestEnemy(G, u, true);
  if (!e) return;
  const range = u.type === 'art' ? G.era.artRange : Math.max(G.era.infRange * 2.5, u.type === 'arc' ? G.era.arcRange * 2 : 400);
  if (e.d > range) return;
  const want = dirAng(e.u.x - u.x, e.u.y - u.y), da = angDiff(u.face, want);
  if (Math.abs(da) < 20 * DEG) return;
  const turn = (u.type === 'inf' && u.form === 'line' ? 2.0 : 6) * DEG * dt;
  u.face += clamp(da, -turn, turn);
}
function nearestEnemy(G, u, seenOnly, filt) {
  let best = null, bd = 1e9;
  for (const e of G.units) {
    if (e.side === u.side || !fighting(e) && !(filt && e.state === 'rout')) continue;
    if (seenOnly && !e.seen[u.side]) continue;
    if (filt && !filt(e)) continue;
    const d = Math.hypot(e.x - u.x, e.y - u.y);
    if (d < bd) { bd = d; best = e; }
  }
  return best ? { u: best, d: bd } : null;
}
function separate(G, caps) {
  const L = G.units.filter(u => u.state === 'ok' && u.type !== 'hq');
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const a = L[i], b = L[j];
    if (a.side !== b.side) continue;
    if (Math.abs(a.x - b.x) > 1000 || Math.abs(a.y - b.y) > 1000) continue;
    const d = capDist(G, a, b, caps.get(a.id), caps.get(b.id));
    if (d < -4) {
      let dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy);
      if (l < 1) { dx = 1; dy = 0; l = 1; }
      const push = Math.min(-d, 30) * 0.08;
      const anchor = u => u.mode === 'hold' && !u.dest && (coverAt(G.T, u.x, u.y) === COVER.farm || coverAt(G.T, u.x, u.y) === COVER.town || G.T.wallSegs.some(sg => distToSeg(u.x, u.y, sg[0], sg[1], sg[2], sg[3]) < 45));
      const wa = anchor(a) ? 0 : a.mode === 'hold' ? 0.3 : 1, wb = anchor(b) ? 0 : b.mode === 'hold' ? 0.3 : 1;
      if (!a.melee) { a.x -= dx / l * push * wa; a.y -= dy / l * push * wa; }
      if (!b.melee) { b.x += dx / l * push * wb; b.y += dy / l * push * wb; }
    }
  }
}

// ---------------------------------------------------------------- fire
function los(G, a, b) {
  const T = G.T, ah = elevAt(T, a.x, a.y) + 2.5, bh = elevAt(T, b.x, b.y) + 2.5;
  const dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy), n = Math.ceil(dist / 40);
  for (let s = 1; s < n; s++) {
    const f = s / n, x = a.x + dx * f, y = a.y + dy * f, h = ah + (bh - ah) * f;
    const near = f * dist < 70 || (1 - f) * dist < 70;
    const c = coverAt(T, x, y), ob = near ? 0 : c === COVER.woods ? 14 : c === COVER.town ? 9 : c === COVER.farm ? 6 : 0;
    if (elevAt(T, x, y) + ob > h + 0.5) return false;
  }
  return true;
}
function coverMod(G, shooter, t) {
  const c = coverAt(G.T, t.x, t.y);
  let m = c === COVER.woods ? 0.6 : c === COVER.town ? 0.45 : c === COVER.farm ? 0.35 : c === COVER.orchard ? 0.85 : 1;
  for (const s of G.T.wallSegs) {
    if (distToSeg(t.x, t.y, s[0], s[1], s[2], s[3]) < 45 && segsCross(shooter.x, shooter.y, t.x, t.y, s[0], s[1], s[2], s[3])) { m = Math.min(m, 0.5); break; }
  }
  return m;
}
function fireStep(G, dt) {
  const E = G.era;
  for (const u of G.units) {
    if (u.state !== 'ok' || u.melee || u.halt > 0 && u.type === 'art') continue;
    if (u.type !== 'inf' && u.type !== 'art' && u.type !== 'arc') continue;
    if (u.type === 'inf' && !E.infRange) continue;
    if (u.type === 'arc' && u.mode !== 'hold' && u.dest) continue;
    if (u.type === 'art' && (u.limbered || u.ammo <= 0)) continue;
    // batteries keep a quarter of their rounds as canister for close defense
    const reserveOnly = u.type === 'art' && u.ammo < 0.25;
    if (u.ammoTracked && u.ammo <= 0) continue;
    if (u.mode === 'charge' && u.dest) { const n = nearestEnemy(G, u, true); if (!n || n.d > 60) continue; }
    const R = u.type === 'art' ? E.artRange : u.type === 'arc' ? E.arcRange : E.infRange;
    const arc = u.type === 'art' ? 60 * DEG : u.form === 'square' ? Math.PI : u.form === 'column' ? 45 * DEG : 75 * DEG;
    const cu = capsule(G, u);
    let best = null, bd = 1e9;
    for (const e of G.units) {
      if (e.side === u.side || !alive(e) || !e.seen[u.side]) continue;
      if (Math.abs(e.x - u.x) > R + 600 || Math.abs(e.y - u.y) > R + 600) continue;
      const d = Math.max(0, capDist(G, u, e, cu));
      if (d > (reserveOnly ? E.can : R)) continue;
      const a = Math.abs(angDiff(u.face, dirAng(e.x - u.x, e.y - u.y)));
      if (a > arc && d > 30) continue;
      const pd = d + (e.type === 'hq' ? 800 : 0) + (e.state === 'rout' ? 300 : 0) + (e.melee && u.type === 'art' ? 400 : 0);
      if (pd < bd) { if (los(G, u, e)) { bd = pd; best = [e, d]; } }
    }
    if (!best) continue;
    const [e, d] = best;
    let cas;
    const mf = 0.5 + 0.5 * u.morale / 100;
    const elev = elevAt(G.T, u.x, u.y) - elevAt(G.T, e.x, e.y), em = elev > 4 ? 1.1 : elev < -8 ? 0.9 : 1;
    if (u.type === 'arc') {
      // arrows, bolts, sling stones and javelins
      const shooters = u.men * (u.form === 'column' ? 0.4 : 1);
      const eff = Math.pow(clamp(1 - d / R, 0, 1), 0.8) * 1.6 + 0.15;
      // a shield wall standing still takes arrows on its shields
      const tm = e.type === 'cav' ? 1.5 : e.type === 'arc' ? 1.2 : e.type === 'hq' ? 0.15 : e.type === 'inf' && !E.infRange && e.mode === 'hold' && !e.dest ? 0.55 : e.form === 'column' ? 1.1 : 1;
      cas = shooters * E.arcRate * (u.fp || 1) * eff * u.q * mf * tm * coverMod(G, u, e) * em * dt;
      e.morale -= dt * (e.type === 'cav' ? 0.012 : 0.003) * clamp(u.men / 2500, 0.3, 1.5) * coverMod(G, u, e);
      u.ammo -= dt / 2700;
      if (u.ammo <= 0 && u.ammo > -dt / 2700) log(G, `${u.name} has run out of missiles.`, u.side, 'ammo', u);
    } else if (u.type === 'inf') {
      const [w] = dims(G, u);
      const shooters = Math.min(u.men, w * E.ranks) * (u.form === 'column' ? 0.3 : u.form === 'square' ? 0.5 : 1) * (u.mode === 'move' && u.dest ? 0.35 : 1);
      const eff = Math.pow(clamp(1 - d / R, 0, 1), 1.4) * 2;
      const tm = e.type === 'cav' ? 1.2 : e.type === 'art' ? 0.6 : e.type === 'hq' ? 0.15 : e.form === 'column' ? 1.25 : e.form === 'square' ? 1.4 : 1;
      // steady troops firing from cover, and enemies coming on in a dense charge, make for deadly volleys
      const cu2 = coverAt(G.T, u.x, u.y), steady = u.mode === 'hold' && !u.dest && (cu2 === COVER.town || cu2 === COVER.farm || cu2 === COVER.woods || G.T.wallSegs.some(sg => distToSeg(u.x, u.y, sg[0], sg[1], sg[2], sg[3]) < 45)) ? 1.6 : 1;
      const rush = e.mode === 'charge' && e.dest ? 1.25 : 1;
      cas = shooters * E.infRate * eff * u.q * mf * tm * coverMod(G, u, e) * em * steady * rush * dt;
      if (d < 150) e.morale -= dt * 0.012 * clamp(shooters / 1500, 0.3, 1.5) * steady;
      if (u.ammoTracked) u.ammo -= 0.00045 * dt;
    } else {
      const g = guns(u);
      const per = d < E.can ? E.artCan * (1 - d / E.can) + 0.025 : E.artLong * Math.pow(1 - d / R, 0.7) * (G.mud ? 0.6 : 1);
      const tm = e.type === 'art' ? 0.55 : e.type === 'hq' ? 0.15 : e.type === 'cav' ? (e.form === 'column' ? 1.6 : 1.35) : e.form === 'column' ? 1.8 : e.form === 'square' ? 2.4 : 1;
      // infantry standing their ground with no enemy foot nearby lie down under long-range fire
      const lying = d >= E.can && e.type === 'inf' && e.mode === 'hold' && !e.dest && !nearestEnemy(G, e, false, x => x.type !== 'art' && Math.hypot(x.x - e.x, x.y - e.y) < 500) ? 0.45 : 1;
      cas = g * per * u.q * mf * tm * coverMod(G, u, e) * em * lying * dt;
      u.ammo -= dt / E.ammoSec * (d < E.can ? 2.5 : 1);
      if (u.ammo <= 0.25 && u.ammo > 0.25 - dt / E.ammoSec && d >= E.can) log(G, `${u.name} is low on ammunition and saves its last rounds for canister.`, u.side, 'ammo', u);
      if (u.ammo <= 0 && u.ammo > -dt / 3000) log(G, `${u.name} is out of ammunition.`, u.side, 'ammo', u);
      // bombardment wears down nerves even when it kills few
      if (d >= E.can) e.morale -= dt * 0.004 * clamp(g / 15, 0.3, 1.5) * coverMod(G, u, e);
    }
    cas = Math.min(cas, e.men);
    hurt(G, e, cas, u);
    u.lastFire = G.t; e.underFire = G.t;
    // smoke and flashes for the renderer
    if (!E.smoke) { if (G.fx.length < 700 && Math.random() < 0.5) G.fx.push({ k: 'shot', x: u.x, y: u.y, tx: e.x + (Math.random() - 0.5) * 60, ty: e.y + (Math.random() - 0.5) * 40, age: 0, life: 6, art: false, arrow: true, side: u.side }); }
    else if (G.fx.length < 700 && Math.random() < (u.type === 'art' ? 0.9 : 0.6)) {
      const [w] = dims(G, u), off = (Math.random() - 0.5) * w;
      G.fx.push({ k: 'smoke', x: u.x + Math.cos(u.face) * off + Math.sin(u.face) * 15, y: u.y + Math.sin(u.face) * off - Math.cos(u.face) * 15, age: 0, life: u.type === 'art' ? 240 : 150, s: u.type === 'art' ? 1.6 : 1 });
      G.fx.push({ k: 'shot', x: u.x, y: u.y, tx: e.x + (Math.random() - 0.5) * 60, ty: e.y + (Math.random() - 0.5) * 40, age: 0, life: 6, art: u.type === 'art', side: u.side });
    }
  }
}
function hurt(G, e, cas, by) {
  if (cas <= 0) return;
  e.men -= cas; G.stats[e.side].lost += cas; if (by) by.kills += cas;
  e.morale -= cas / e.men0 * 160 / e.q;
}

// ---------------------------------------------------------------- melee
function meleeStep(G, dt, caps) {
  for (const u of G.units) u.melee = 0;
  const L = G.units.filter(alive);
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const a = L[i], b = L[j];
    if (a.side === b.side) continue;
    if (Math.abs(a.x - b.x) > 1200 || Math.abs(a.y - b.y) > 1200) continue;
    const d = capDist(G, a, b, caps.get(a.id), caps.get(b.id));
    if (d > 6) continue;
    if (a.state === 'rout' && b.state === 'rout') continue;
    fight(G, a, b, dt);
  }
}
function power(G, u, v, attacking) {
  if (u.state === 'rout') return 0;
  const [w] = dims(G, u);
  let m = Math.min(u.men, u.type === 'inf' ? w * (G.era.meleeRanks || G.era.ranks * 1.5) + 300 : u.type === 'cav' ? w * 2 + 200 : u.men);
  let p = m * u.q * (0.35 + 0.65 * u.morale / 100);
  if (u.type === 'art') p *= 0.35;
  if (u.type === 'arc') p *= 0.55;
  if (u.type === 'hq') p *= 0.2;
  const fresh = G.t - (u.contactT || G.t) < 90;
  if (attacking && fresh) p *= u.type === 'cav' ? 1.8 : 1.35;
  // horses balk at a formed hedge of spears, pikes or stakes that stands its ground
  if (u.type === 'cav' && v.type === 'inf') p *= v.form === 'square' ? 0.2 : G.era.cavVsHeld && v.mode === 'hold' && !v.dest && !v.melee ? G.era.cavVsHeld : v.form === 'column' ? G.era.cavVsInf * 0.75 : G.era.cavVsInf;
  if (G.mud && attacking && u.type !== 'art') p *= 0.8;
  if (u.type === 'inf' && v.type === 'cav' && u.form === 'square') p *= 1.6;
  if (u.type === 'cav' && v.type === 'art') p *= 1.5;
  // flank and rear attacks
  const ang = Math.abs(angDiff(v.face, dirAng(u.x - v.x, u.y - v.y)));
  if (ang > 110 * DEG && v.form !== 'square') p *= 2;
  else if (ang > 70 * DEG && v.form !== 'square' && v.type !== 'cav') p *= 1.4;
  // defending a farm, village or wall
  if (!attacking || u.mode === 'hold') {
    const c = coverAt(G.T, u.x, u.y);
    if (c === COVER.farm) p *= 2.6; else if (c === COVER.town) p *= 2.0; else if (c === COVER.woods) p *= 1.3;
    for (const s of G.T.wallSegs) if (distToSeg(u.x, u.y, s[0], s[1], s[2], s[3]) < 40 && segsCross(u.x, u.y, v.x, v.y, s[0], s[1], s[2], s[3])) { p *= 2.2; break; }
  }
  const dh = elevAt(G.T, u.x, u.y) - elevAt(G.T, v.x, v.y);
  if (dh > 6) p *= 1.15; else if (dh < -6) p *= 0.87;
  return p;
}
function fight(G, a, b, dt) {
  a.melee = b.id; b.melee = a.id;
  if (!a.contactT) a.contactT = G.t; if (!b.contactT) b.contactT = G.t;
  // HQs escape contact rather than fight
  for (const h of [a, b]) if (h.type === 'hq' && h.state === 'ok') { const [hx, hy] = homeVec(h.home); h.mode = 'move'; h.dest = [clamp(h.x + hx * 500, 10, G.T.W - 10), clamp(h.y + hy * 500, 10, G.T.H - 10)]; h.melee = 0; }
  if (a.state === 'rout' || b.state === 'rout') {
    const r = a.state === 'rout' ? a : b, p = r === a ? b : a;
    if (p.type === 'hq') return;
    const l = Math.min(r.men, (p.type === 'cav' ? 0.012 : 0.006) * Math.min(p.men, 2000) * dt);
    r.men -= l; G.stats[r.side].lost += l; p.kills += l;
    return;
  }
  const atkA = a.mode === 'charge', atkB = b.mode === 'charge';
  const pa = power(G, a, b, atkA || !atkB), pb = power(G, b, a, atkB || !atkA), tot = pa + pb + 1;
  const la = Math.min(a.men, 0.0032 * pb * (pb / tot) * dt), lb = Math.min(b.men, 0.0032 * pa * (pa / tot) * dt);
  hurt(G, a, la, b); hurt(G, b, lb, a);
  a.morale -= dt * 0.35 * (pb / tot) / a.q; b.morale -= dt * 0.35 * (pa / tot) / b.q;
  // being hit in the flank or rear shakes a unit far more than the losses alone
  for (const [d, x] of [[a, b], [b, a]]) if (d.form !== 'square' && Math.abs(angDiff(d.face, dirAng(x.x - d.x, x.y - d.y))) > 75 * DEG) d.morale -= dt * 0.2 / d.q;
  a.underFire = b.underFire = G.t;
}

// ---------------------------------------------------------------- morale
function moraleStep(G, u, dt) {
  if (u.melee === 0) u.contactT = 0;
  if (u.men < 0.15 * u.men0 || u.men < 20) {
    u.state = 'gone'; G.stats[u.side].lost += Math.max(0, u.men);
    log(G, u.type === 'art' ? `${u.name} has been overrun.` : `${u.name} has been shattered.`, u.side, 'gone', u); u.men = 0; return;
  }
  const h = hq(G, u.side), hqNear = h && Math.hypot(h.x - u.x, h.y - u.y) < 700;
  if (u.state === 'ok') {
    // an attack under heavy fire stalls short of the enemy: the men go to ground and trade fire
    if (u.mode === 'charge' && u.dest && !u.melee && u.morale < 55 && G.t - u.underFire < 8 && u.type !== 'cav' && u.type !== 'hq') {
      const n = nearestEnemy(G, u, true);
      if (n && n.d < 260 && n.d > 40) { u.mode = 'hold'; u.dest = null; u.target = 0; log(G, `${u.name}'s attack stalls under fire.`, u.side, 'stall', u); }
    }
    if (G.t - u.underFire > 45 && !u.melee) u.morale = Math.min(u.maxMorale, u.morale + dt * 0.035 * (hqNear ? 1.6 : 1));
    const lim = u.men < 0.4 * u.men0 ? 32 : 22;
    if (u.morale < lim && u.type !== 'hq') rout(G, u);
  } else if (u.state === 'rout') {
    const n = nearestEnemy(G, u, false);
    if (!n || n.d > 450) u.morale += dt * 0.06 * (hqNear ? 1.5 : 1);
    if (u.morale >= 50 && (!n || n.d > 450)) {
      u.state = 'ok'; u.mode = 'hold'; u.dest = null; u.target = 0;
      log(G, `${u.name} has rallied.`, u.side, 'rally', u);
      if (u.pendingRally) { applyOrder(G, u, u.pendingRally); u.pendingRally = null; }
    }
  }
  u.morale = Math.max(0, u.morale);
}
function rout(G, u) {
  u.state = 'rout'; u.mode = 'hold'; u.dest = null; u.target = 0; u.melee = 0; u.limbered = false;
  u.maxMorale = Math.max(40, u.maxMorale - 18); u.morale = Math.min(u.morale, 15);
  log(G, `${u.name} breaks and runs!`, u.side, 'rout', u);
  if (u.type === 'art') { // guns abandoned
    u.state = 'gone'; G.stats[u.side].lost += u.men; u.men = 0; log(G, `${u.name}'s guns are abandoned.`, u.side, 'gone', u); return;
  }
  for (const f of G.units) if (f !== u && f.side === u.side && f.state === 'ok' && Math.hypot(f.x - u.x, f.y - u.y) < 320)
    f.morale -= 9 * clamp(u.men / 2000, 0.3, 1.5) / f.q;
}

// ---------------------------------------------------------------- objectives and end
function objectiveStep(G, dt) {
  for (const o of G.objectives) {
    let a = 0, b = 0;
    for (const u of G.units) {
      if (u.state !== 'ok' || u.type === 'hq') continue;
      if (Math.hypot(u.x - o.x, u.y - o.y) > o.r) continue;
      const w = u.type === 'art' ? 0.3 : 1;
      if (u.side === 'A') a += u.men * w; else b += u.men * w;
    }
    const want = a > 50 && b < 1 ? 'A' : b > 50 && a < 1 ? 'B' : null;
    o.contested = a > 50 && b > 50;
    if (want && want !== o.owner) {
      o.hold += dt;
      if (o.hold >= 30) { o.owner = want; o.hold = 0; log(G, `${G.names[want]} troops take ${o.n}.`, want, 'objective'); }
    } else o.hold = 0;
  }
}
function sideStrength(G, s) { let m = 0; for (const u of G.units) if (u.side === s && u.state === 'ok' && u.type !== 'hq') m += u.men; return m; }
function checkEnd(G) {
  for (const s of ['A', 'B']) {
    const pend = G.units.some(u => u.side === s && u.state === 'pending');
    const ratio = sideStrength(G, s) / Math.max(1, G.men0[s]);
    // an army is broken when too few of its men are still fighting for ten minutes in a row
    G.lowT = G.lowT || { A: 0, B: 0 };
    G.lowT[s] = ratio < 0.3 && !pend ? G.lowT[s] + 2 : 0;
    if (G.lowT[s] > 600 && !G.broken[s]) { G.broken[s] = true; log(G, `The ${G.names[s]} army is broken and leaving the field.`, s, 'broken'); }
  }
  if (G.t >= G.tEnd || G.broken.A || G.broken.B) finish(G, G.broken.A || G.broken.B ? 'broken' : 'time');
}
function finish(G, why) {
  if (G.over) return;
  objectiveStep(G, 60); snapshot(G);
  G.over = true; G.result = result(G, why);
}
function lossOf(G, s) {
  let lost = 0, men0 = 0;
  for (const u of G.units) if (u.side === s && u.state !== 'pending') { men0 += u.men0; lost += u.men0 - Math.max(0, u.men); if (u.fled) lost += Math.max(0, u.men) * 0.25; else if (u.state === 'rout') lost += u.men * 0.15; }
  return { lost: Math.round(lost), men0, frac: men0 ? lost / men0 : 0 };
}
function scoreFor(vpShare, enemyFrac, ownFrac) { return Math.round(500 * vpShare + 300 * clamp(enemyFrac, 0, 1) + 200 * (1 - clamp(ownFrac, 0, 1))); }
function result(G, why) {
  const total = G.objectives.reduce((s, o) => s + o.vp, 0);
  const vp = { A: 0, B: 0 }; for (const o of G.objectives) if (o.owner) vp[o.owner] += o.vp;
  const L = { A: lossOf(G, 'A'), B: lossOf(G, 'B') };
  let winner = '';
  if (G.broken.A && !G.broken.B) winner = 'B'; else if (G.broken.B && !G.broken.A) winner = 'A';
  else {
    const sa = vp.A / total + (L.B.frac - L.A.frac) * 0.6;
    winner = sa > 0.55 ? 'A' : sa < 0.42 ? 'B' : '';
  }
  const score = { A: scoreFor(vp.A / total, L.B.frac, L.A.frac), B: scoreFor(vp.B / total, L.A.frac, L.B.frac) };
  // the same formula applied to what really happened
  const H = G.battle.history, hv = { A: 0, B: 0 };
  for (const o of G.battle.objectives) { const w = H.held[o.id]; if (w) hv[w] += o.vp; }
  const base = { A: 0, B: 0 }; for (const d of G.battle.units) base[d.s] += d.t === 'art' ? d.m * CREW : d.m;
  const hf = { A: H.lossA / base.A, B: H.lossB / base.B };
  const hist = { A: scoreFor(hv.A / total, hf.B, hf.A), B: scoreFor(hv.B / total, hf.A, hf.B), lossA: H.lossA, lossB: H.lossB, winner: H.winner };
  let best = null; for (const u of G.units) if (!best || u.kills > best.kills) best = u;
  return { why, winner, vp, total, L, score, hist, best: best && { name: best.name, side: best.side, kills: Math.round(best.kills) } };
}
function snapshot(G) {
  G.snaps.push({ t: G.t, u: G.units.map(u => [Math.round(u.x), Math.round(u.y), +u.face.toFixed(2), Math.round(u.men), u.state === 'ok' ? 1 : u.state === 'rout' ? 2 : 0, u.form === 'column' ? 1 : u.form === 'square' ? 2 : 0, u.limbered ? 1 : 0]), o: G.objectives.map(o => o.owner) });
}

// ---------------------------------------------------------------- AI
function aiStep(G) {
  const sides = G.opts.player === 'A' ? ['B'] : G.opts.player === 'B' ? ['A'] : ['A', 'B'];
  const assigned = new Map();
  for (const u of G.units) {
    if (u.state !== 'ok') continue;
    const isAI = sides.includes(u.side);
    // automatic squares (both sides, if allowed)
    if (G.sq && u.type === 'inf' && (isAI || G.opts.autoSquare)) autoSquare(G, u);
    if (!isAI || u.type === 'hq') continue;
    const near = nearestEnemy(G, u, true);
    // historical plan
    const p = u.plan.find(s => !s.done);
    if (p) {
      const timeOk = p.t == null || G.t >= p.t, nearOk = p.near == null || (near && near.d <= p.near);
      if (timeOk && nearOk) {
        p.done = true;
        if (p.form) order(G, u, { k: 'form', form: p.form });
        if (p.m === 'hold') order(G, u, { k: 'hold' });
        else if (p.m === 'move' && p.to) order(G, u, { k: 'move', x: p.to[0], y: p.to[1] });
        else if (p.m === 'charge' && p.to) { order(G, u, { k: 'charge', x: p.to[0], y: p.to[1] }); u.plannedCharge = true; }
        else if (p.m === 'charge' && near) order(G, u, { k: 'attack', target: near.u.id });
        else if (p.m === 'charge') p.done = false;
        continue;
      }
      // a unit waiting for its scripted moment keeps its place
      if (u.role !== 'reserve' && u.role !== 'aggressive') continue;
    }
    if (G.couriers.some(c => c.uid === u.id)) continue;
    const planOver = u.plan.length && u.plan.every(s => s.done);
    const busy = u.mode !== 'hold' && u.dest;
    // reserves counterattack enemies that threaten an objective
    if ((u.role === 'reserve' || u.role === 'aggressive' && !busy) && u.type !== 'art') {
      let threat = null, td = 1e9;
      for (const o of G.objectives) {
        if (o.owner !== u.side) continue;
        for (const e of G.units) {
          if (e.side === u.side || e.state !== 'ok' || !e.seen[u.side] || e.type === 'hq') continue;
          const de = Math.hypot(e.x - o.x, e.y - o.y);
          if (de > o.r + 300) continue;
          const du = Math.hypot(e.x - u.x, e.y - u.y);
          if (du < 2200 && du < td && (assigned.get(e.id) || 0) < 2) { td = du; threat = e; }
        }
      }
      if (threat && u.target !== threat.id) {
        assigned.set(threat.id, (assigned.get(threat.id) || 0) + 1);
        // plug the gap: march to the threatened point and fire; charge only if the enemy is inside it or wavering
        const o = G.objectives.filter(o => o.owner === u.side).sort((a, b) => Math.hypot(threat.x - a.x, threat.y - a.y) - Math.hypot(threat.x - b.x, threat.y - b.y))[0];
        const inside = Math.hypot(threat.x - o.x, threat.y - o.y) < o.r * 0.6;
        if (inside || threat.morale < 45 || u.type === 'cav' && threat.form !== 'square' && (threat.mode !== 'hold' || threat.type === 'art') && (threat.men < u.men * 2.5 || threat.morale < 65)) order(G, u, { k: 'attack', target: threat.id });
        else {
          // form a supporting line just behind the threatened point instead of crowding into it
          const [hx, hy] = homeVec(u.home), tx = o.x + hx * 130, ty = o.y + hy * 130;
          if ((!u.dest || Math.hypot(u.dest[0] - tx, u.dest[1] - ty) > 60) && Math.hypot(u.x - tx, u.y - ty) > 80) order(G, u, { k: 'move', x: tx, y: ty });
        }
        continue;
      }
      if (threat) { assigned.set(threat.id, (assigned.get(threat.id) || 0) + 1); continue; }
    }
    // cavalry pounces on broken or exposed infantry
    if (u.type === 'cav' && !busy && (u.role !== 'hold')) {
      const prey = nearestEnemy(G, u, true, e => (e.state === 'rout' || e.type === 'art' || e.type === 'inf' && e.form !== 'square' && (e.mode !== 'hold' || e.melee)) && e.type !== 'hq');
      if (prey && prey.d < (u.role === 'aggressive' ? 1400 : 700)) { order(G, u, { k: 'attack', target: prey.u.id }); continue; }
    }
    // attackers keep pressing after their plan runs out; aggressive units hunt
    if (!busy && near && (u.role === 'aggressive' || planOver && u.plannedCharge !== false && u.plan.some(s => s.m === 'charge')) && u.type !== 'art') {
      if (near.d < 1500) { order(G, u, { k: 'attack', target: near.u.id }); continue; }
    }
    // draft battles: push toward the nearest enemy-held objective
    if (G.opts.draft && !busy && u.type !== 'art' && G.t - G.t0 > 600 && u.role !== 'reserve') {
      let best = null, bd = 1e9;
      for (const o of G.objectives) if (o.owner !== u.side) { const d = Math.hypot(o.x - u.x, o.y - u.y); if (d < bd) { bd = d; best = o; } }
      if (best) { order(G, u, { k: 'charge', x: best.x, y: best.y }); continue; }
    }
  }
}
function autoSquare(G, u) {
  const cav = nearestEnemy(G, u, true, e => e.type === 'cav' && e.state === 'ok');
  if (cav && cav.d < 380 && u.form !== 'square' && !u.melee && (cav.u.mode === 'charge' || cav.d < 250)) {
    u.prevForm = u.form; u.form = 'square'; u.autoSq = true; u.halt = Math.max(u.halt, 20);
    if (u.side === G.opts.player) log(G, `${u.name} forms square against cavalry.`, u.side, 'square', u);
  } else if (u.autoSq && u.form === 'square' && (!cav || cav.d > 650)) {
    u.form = u.prevForm || 'line'; u.autoSq = false; u.halt = Math.max(u.halt, 30);
  }
}

// ---------------------------------------------------------------- exports
const API = { refreshVision: G => { updateAllVision(G); updateSeen(G); }, ERA, COVER, CREW, VCELL, parseT, fmtT, createGame, step, order, dims, capsule, capDist, elevAt, coverAt, canSee, guns, finish, lossOf, unitById, angDiff, dirAng, sideStrength, clamp, rng, hq, homeVec, buildTerrain };
root.FC = API;
})(typeof window !== 'undefined' ? window : globalThis);
