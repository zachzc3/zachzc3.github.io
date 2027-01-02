// Hand-modelled Hesburgh Library and Notre Dame Stadium (with Duncan, Corbett and O'Neill halls).
// Plans come from the map outlines. Heights and details were worked out from photographs, so treat them as close estimates.
// Published figures used: library 210 ft tall, mural 134 x 68 ft, video board 54 x 96 ft.
import * as THREE from 'three';
import { mergeGeometries } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/utils/BufferGeometryUtils.js';
import { Reflector } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/objects/Reflector.js';

const LIB = 'r16109833', TOWER = 'w1185999646', STADIUM = 'r287545', CORBETT = 'r16075175', ONEILL = 'r16108939', DUNCAN = 'r16108956';
const STONE = 0xbda06a, STONE_ROOF = 0x8d8a82, BRICK = 0xad9070, MEMBRANE = 0xa9a79f, CONCRETE = 0xa39d90;
const TOWER_TOP = 64, FIN_BASE = 57.2, SHOULDER = 54, PODIUM = 13.4, SOFFIT = 5.0;
const HALL1 = 12.6, PAVILION = 14.8;

const inside = (x, y, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, yi] = p[i], [xj, yj] = p[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
const area = p => p.reduce((s, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return s + x * v - u * y; }, 0) / 2;
const ccw = p => (area(p) < 0 ? [...p].reverse() : p);
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
// move every side of an outline inwards by d
function inset(poly, d) {
  const p = ccw(poly), n = p.length, L = p.map(([x, y], i) => { const [u, v] = p[(i + 1) % n], l = Math.hypot(u - x, v - y), dx = (u - x) / l, dy = (v - y) / l; return { x: x - dy * d, y: y + dx * d, dx, dy }; });
  return L.map((b, i) => { const a = L[(i + n - 1) % n], k = a.dx * b.dy - a.dy * b.dx; if (Math.abs(k) < 0.05) return [b.x, b.y]; const t = ((b.x - a.x) * b.dy - (b.y - a.y) * b.dx) / k; return [a.x + a.dx * t, a.y + a.dy * t]; });
}
const edges = poly => { const p = ccw(poly); return p.map((a, i) => { const b = p[(i + 1) % p.length]; return { a, b, L: Math.hypot(b[0] - a[0], b[1] - a[1]) }; }); };
const outward = ({ a, b, L }, d) => [(a[0] + b[0]) / 2 + (b[1] - a[1]) / L * d, (a[1] + b[1]) / 2 - (b[0] - a[0]) / L * d];
// a box standing just proud of a wall, for the entrance pavilions
const behind = (e, back, out) => { const dx = (e.b[0] - e.a[0]) / e.L, dy = (e.b[1] - e.a[1]) / e.L, q = (p, d) => [p[0] + dy * d, p[1] - dx * d]; return [q(e.a, out), q(e.b, out), q(e.b, -back), q(e.a, -back)]; };

// the stepped upper floors of each hall: [outline, bottom, top]
const TIERS = {
  [DUNCAN]: [[rect(295, -581, 331, -441), HALL1, 20.6], [rect(301, -572, 330, -450), 20.6, 32], [rect(306, -557, 329.4, -465), 32, 37.5]],
  [CORBETT]: [[rect(509, -579, 537, -438), HALL1, 20.6], [rect(510, -570, 532, -448), 20.6, 32], [rect(510.6, -555, 528, -463), 32, 37.5]],
  [ONEILL]: [[rect(376, -659.5, 467, -640), HALL1, 19.4], [rect(388, -656, 455, -641), 19.4, 26.5], [rect(402, -650, 442, -640), 26.5, 43.2]],
};
const isPavilion = e => e.L > 9.4 && e.L < 13.6;

// Solid masses that replace the plain extruded outlines. Each piece: outline, hole, bottom, top, wall, roof, stone?
export function massing(b, stad) {
  const P = (o, z0, z1, wall = BRICK, roof = MEMBRANE, stone = false, hl = null) => ({ o, hl, z0, z1, wall, roof, stone });
  if (b.id === LIB) return [P(inset(b.o, 3.6), 0, SOFFIT, 0x3a3833, STONE_ROOF, true), P(b.o, SOFFIT, PODIUM, STONE, STONE_ROOF, true)];
  if (b.id === TOWER) { const v = b.o; return [P([v[2], v[3], v[8], v[9]], 0, SHOULDER, STONE, STONE_ROOF, true), P([v[0], v[5], v[6], v[11]], 0, TOWER_TOP, STONE, STONE_ROOF, true)]; }
  if (b.id === STADIUM && stad) return [P(stad.outer, 0, 11.6, BRICK, CONCRETE, false, [stad.out]), P(stad.mid, 11.6, 21.2, CONCRETE, CONCRETE, true, [stad.out])];
  if (TIERS[b.id]) {
    const out = [P(b.o, 0, HALL1)];
    for (const e of edges(b.o)) if (isPavilion(e) && !(stad && inside(...outward(e, 4), stad.outer))) out.push(P(behind(e, 6, 0.5), 0, PAVILION));
    if (b.id === ONEILL) for (const x of [401, 425]) out.push(P(rect(x, -665.2, x + 10.5, -657), 0, PAVILION));
    for (const [o, z0, z1] of TIERS[b.id]) out.push(P(o, z0, z1));
    return out;
  }
  return null;
}

// ---------- detail kit: everything below is placed in a wall's own frame (u along, v up, w outwards)
function makeKit(scene, extras) {
  const sets = new Map(), M = new THREE.Matrix4(), cache = new Map();
  const clean = g => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k);
    // drop zero-width slivers: they have no surface direction, and some graphics cards turn them into invalid pixels
    const P = n.attributes.position.array, N = n.attributes.normal.array, p = [], q = [];
    for (let i = 0; i < P.length; i += 9) { let ok = true; for (let j = 0; j < 9; j += 3) if (!(Math.hypot(N[i + j], N[i + j + 1], N[i + j + 2]) > 0.5)) ok = false; if (ok) for (let j = 0; j < 9; j++) { p.push(P[i + j]); q.push(N[i + j]); } }
    n.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); n.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3)); return n; };
  const put = (yr, mat, geo, m) => { const k = yr + mat.uuid; if (!sets.has(k)) sets.set(k, { yr, mat, parts: [] }); const g = geo.clone();
    if (mat.userData.glazed && !g.attributes.aGrid) g.setAttribute('aGrid', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 4).fill(0.5).map((v, i) => (i % 4 > 1 ? 0 : v)), 4));
    g.applyMatrix4(m); sets.get(k).parts.push(g); };
  // stores where each point sits in a cols x rows grid of panes, so the glass shader can draw the bars (half-width hw, metres)
  const grid = (g, w, h, cols, rows, hw) => { const P = g.attributes.position, a = new Float32Array(P.count * 4); for (let i = 0; i < P.count; i++) a.set([(P.getX(i) / w + 0.5) * cols, P.getY(i) / h * rows, hw * cols / w, hw * rows / h], i * 4); g.setAttribute('aGrid', new THREE.BufferAttribute(a, 4)); return g; };
  const unit = clean(new THREE.BoxGeometry(1, 1, 1));
  // an arched (or square) outline of width w, height h with arch rise r, centred on u, standing on v = 0
  const shape = (S, w, h, r) => { const s = new S(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - r); if (r > 0.02) { const R = (w * w / 4 + r * r) / (2 * r), a = Math.asin(Math.min(1, w / 2 / R)); s.absarc(0, h - R, R, Math.PI / 2 - a, Math.PI / 2 + a, false); } else s.lineTo(-w / 2, h); s.lineTo(-w / 2, 0); return s; };
  const surround = (w, h, r, t, d) => { const k = ['s', w, h, r, t, d].map(v => +v.toFixed?.(2) || v).join(); if (!cache.has(k)) { const s = shape(THREE.Shape, w + 2 * t, h + t, r * (w + 2 * t) / w); const hole = shape(THREE.Path, w, h, r); s.holes.push(hole); cache.set(k, clean(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 7 }))); } return cache.get(k); };
  const pane = (w, h, r, cols, rows) => { const k = ['p', w.toFixed(2), h.toFixed(2), r.toFixed(2), cols, rows].join(); if (!cache.has(k)) cache.set(k, grid(clean(new THREE.ShapeGeometry(shape(THREE.Shape, w, h, r), 7)), w, h, cols, rows, 0.045)); return cache.get(k); };
  function face(a, b, yr) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L;
    const F = new THREE.Matrix4().makeBasis(new THREE.Vector3(dx, 0, -dy), new THREE.Vector3(0, 1, 0), new THREE.Vector3(dy, 0, dx)).setPosition(a[0], 0, -a[1]);
    const T = new THREE.Matrix4();
    return {
      L,
      // box centred on u, sitting on v, from the wall outwards: width, height, depth; w0 = where its back is
      box(mat, u, v, w, h, d, w0 = 0) { put(yr, mat, unit, M.multiplyMatrices(F, T.makeScale(w, h, d).setPosition(u, v + h / 2, w0 + d / 2))); },
      geo(mat, g, u, v, w0 = 0) { put(yr, mat, g, M.multiplyMatrices(F, T.makeTranslation(u, v, w0))); },
      window(mats, u, v, w, h, { r = 0, t = 0.2, d = 0.34, cols = 2, rows = 3, glass } = {}) {
        this.geo(mats.lime, surround(w, h, r, t, d), u, v);
        this.box(mats.lime, u, v - 0.16, w + 2 * t + 0.14, 0.2, d + 0.1);
        this.geo(glass || mats.glass(), pane(w, h, r, cols, rows), u, v, 0.16);
      },
      // a flat run of glazing with its mullions, for curtain walls
      glazing(mat, u, v, w, h, w0, cols, rows, hw = 0.06) { const k = ['g', w.toFixed(2), h, cols, rows, hw].join(); if (!cache.has(k)) cache.set(k, grid(clean(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0)), w, h, cols, rows, hw)); this.geo(mat, cache.get(k), u, v, w0); },
    };
  }
  function finish() {
    for (const { yr, mat, parts } of sets.values()) { const m = new THREE.Mesh(mergeGeometries(parts), mat); m.castShadow = m.receiveShadow = true; m.userData.yr = yr; scene.add(m); extras.push(m); }
    for (const g of cache.values()) g.dispose();
  }
  return { face, finish };
}

// My own simplified picture in the spirit of the library mural: a robed figure with raised arms and a gold halo above
// rows of gathered people, built from flat cuts of stone. It is not a copy of Millard Sheets's artwork.
function muralTexture() {
  const W = 1024, H = 2018, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
  let sd = 1964; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];
  const poly = (pts, col) => { c.fillStyle = col; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); c.strokeStyle = 'rgba(60,48,40,.35)'; c.lineWidth = 2; c.stroke(); };
  const ground = ['#8d6d60', '#7b5a52', '#9c7c69', '#a88a6c', '#6e534e', '#b08f5e', '#8a7466'];
  for (let y = 0; y < H; y += 168) for (let x = 0; x < W; x += 128) poly([[x, y], [x + 128, y], [x + 128, y + 168], [x, y + 168]], pick(ground));
  for (let i = 0; i < 26; i++) { const x = rnd() * W, y = rnd() * H, w = 90 + rnd() * 200, h = 120 + rnd() * 260; c.globalAlpha = 0.5; poly([[x, y], [x + w, y + rnd() * 50], [x + w * 0.9, y + h], [x - 20, y + h * 0.9]], pick(ground)); c.globalAlpha = 1; }
  // the crowd: overlapping robed people in rows, larger towards the front
  const robes = ['#d8d2c2', '#b9b0a0', '#8f8a82', '#4b4a4c', '#6a5c58', '#c9bda6', '#7c4b44', '#a79c8c', '#3e4146', '#e4dfd2'], skin = ['#c49a79', '#a47a5c', '#d8b595', '#80604c'];
  const person = (x, y, s) => { const a = pick(robes), b = pick(robes), lean = (rnd() - 0.5) * 26 * s;
    poly([[x - 34 * s, y], [x - 24 * s + lean, y - 128 * s], [x + lean, y - 142 * s], [x, y]], a); poly([[x, y], [x + lean, y - 142 * s], [x + 25 * s + lean, y - 126 * s], [x + 36 * s, y]], b);
    poly([[x - 10 * s, y], [x - 4 * s + lean, y - 96 * s], [x + 7 * s, y]], pick(robes));
    c.fillStyle = pick(skin); c.beginPath(); c.ellipse(x + lean, y - 160 * s, 20 * s, 27 * s, lean / 90, 0, 7); c.fill();
    c.fillStyle = pick(['#3b302b', '#55463c', '#7a6a58', '#cfc6b4']); c.beginPath(); c.ellipse(x + lean, y - 170 * s, 21 * s, 19 * s, 0, Math.PI, 0); c.fill(); };
  for (const [y, n, s, gap] of [[520, 9, 0.95, 300], [700, 9, 1.05, 260], [960, 11, 1.15, 0], [1180, 10, 1.3, 0], [1420, 10, 1.4, 0], [1680, 9, 1.55, 0], [1960, 9, 1.7, 0]])
    for (let i = 0; i < n; i++) { const x = (i + 0.5) / n * W + (rnd() - 0.5) * 34; if (gap && Math.abs(x - W / 2) < gap * 0.62) continue; person(x, y + (rnd() - 0.5) * 36, s); }
  // halo and figure
  const X = W / 2, hy = 250; for (const [r, col] of [[134, '#8c6a2e'], [124, '#d3a643'], [98, '#8a5f40'], [90, '#c9983a']]) { c.fillStyle = col; c.beginPath(); c.arc(X, hy, r, 0, 7); c.fill(); }
  const white = ['#efeadd', '#ddd6c6', '#cbc3b2', '#f6f2e8', '#b8b0a2'];
  for (const s of [-1, 1]) { const q = (x, y) => [X + s * x, y];
    poly([q(40, 400), q(150, 372), q(330, 196), q(372, 222), q(300, 420), q(214, 560), q(120, 610)], white[0]);
    poly([q(150, 420), q(330, 250), q(300, 420), q(214, 560)], white[1]); poly([q(214, 470), q(318, 300), q(280, 470), q(226, 548)], white[2]);
    poly([q(330, 200), q(352, 120), q(384, 96), q(398, 128), q(374, 222)], '#b58a6b'); }
  poly([[X - 128, 388], [X + 128, 388], [X + 150, 700], [X + 190, 1120], [X - 190, 1120], [X - 150, 700]], white[1]);
  for (let i = -5; i < 6; i++) poly([[X + i * 21, 400 + Math.abs(i) * 8], [X + i * 21 + 21, 400 + Math.abs(i + 1) * 8], [X + i * 34 + 36, 1124 + (i % 2) * 22], [X + i * 34, 1124 - (i % 2) * 18]], white[(i + 10) % 5]);
  poly([[X - 36, 330], [X + 36, 330], [X + 50, 400], [X, 440], [X - 50, 400]], '#a97f62');
  c.fillStyle = '#4a3528'; c.beginPath(); c.ellipse(X, 262, 60, 82, 0, 0, 7); c.fill(); c.fillStyle = '#b98d6c'; c.beginPath(); c.ellipse(X, 266, 40, 58, 0, 0, 7); c.fill();
  c.fillStyle = '#4a3528'; c.beginPath(); c.moveTo(X - 34, 288); c.quadraticCurveTo(X, 372, X + 34, 288); c.quadraticCurveTo(X, 312, X - 34, 288); c.fill(); c.fillRect(X - 22, 252, 13, 5); c.fillRect(X + 9, 252, 13, 5); c.fillRect(X - 3, 256, 6, 24);
  // the joints between the 324 stone panels
  c.strokeStyle = 'rgba(45,36,30,.38)'; c.lineWidth = 2; for (let i = 1; i < 12; i++) { c.beginPath(); c.moveTo(i * W / 12, 0); c.lineTo(i * W / 12, H); c.stroke(); } for (let j = 1; j < 27; j++) { c.beginPath(); c.moveTo(0, j * H / 27); c.lineTo(W, j * H / 27); c.stroke(); }
  const im = c.getImageData(0, 0, W, H), d = im.data; for (let i = 0; i < d.length; i += 4) { const n = (rnd() - 0.5) * 20; d[i] += n; d[i + 1] += n; d[i + 2] += n; } c.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t;
}

export function buildHandmade({ scene, B, D, extras, worldMat, TEX, stad, monogram, lowPower }) {
  const by = id => B.find(b => b.id === id), kit = makeKit(scene, extras);
  const std = (color, roughness, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...o });
  const brick = worldMat(BRICK, TEX.brick, TEX.brick_n, 3, 0.88), lime = std(0xb9ae97, 0.82), stone = std(STONE, 0.82), frame = std(0x8f8a7c, 0.6), dark = std(0x24231f, 0.5), conc = std(0xa8a193, 0.9);
  const glassA = std(0x56646c, 0.07, { metalness: 0.55, emissive: 0xffb060, emissiveIntensity: 0 }), glassB = std(0x46535b, 0.1, { metalness: 0.5 });
  const warm = std(0x1d1814, 0.5, { emissive: 0xffa04a, emissiveIntensity: 0.15 }), rail = std(0x8fb7b2, 0.05, { metalness: 0.2, transparent: true, opacity: 0.35 });
  // window bars drawn inside the glass, so they thin out smoothly with distance instead of flickering
  for (const m of [glassA, glassB, warm]) {
    m.userData.glazed = true;
    m.onBeforeCompile = sh => {
      sh.vertexShader = 'attribute vec4 aGrid; varying vec4 vGrid;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGrid = aGrid;');
      sh.fragmentShader = `varying vec4 vGrid;
        float bars() { vec2 f = max(fwidth(vGrid.xy), 1e-5), d = .5 - abs(fract(vGrid.xy) - .5), w = max(vGrid.zw, f * .5); vec2 c = clamp((w - d) / f + .5, 0., 1.) * vGrid.zw / max(w, 1e-5); c = mix(c, min(vGrid.zw * 2., 1.), smoothstep(.35, .9, f)); return 1. - (1. - c.x) * (1. - c.y); }\n` + sh.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\nfloat bar = bars(); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.27, .25, .21), bar);')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .6, bar);')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1. - bar;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= 1. - bar;');
    };
    m.customProgramCacheKey = () => 'handGlass';
  }
  let gi = 0; const mats = { lime, frame, glass: () => ((gi = (gi * 7 + 3) % 31) % 5 < 3 ? glassA : glassB) };

  // ================= Hesburgh Library =================
  const lib = by(LIB), tw = by(TOWER);
  if (lib && tw) {
    const Y = 1963, v = tw.o;
    // --- podium: upper storey floats over a recessed glass ground floor on stone piers
    for (const e of edges(lib.o)) {
      const f = kit.face(e.a, e.b, Y), n = Math.max(1, Math.round(e.L / 5.9)), mid = outward(e, 0), court = mid[1] < -88 && mid[0] > 394 && mid[0] < 419;
      f.box(lime, e.L / 2, SOFFIT - 0.35, e.L + 0.3, 0.5, 0.25, -0.1); f.box(lime, e.L / 2, PODIUM - 0.1, e.L + 0.5, 0.5, 0.55, -0.3);
      if (court && e.L < 24) continue; // the back of the court is the tower entrance, below
      for (let i = 0; i <= n; i++) f.box(stone, Math.min(e.L - 0.5, Math.max(0.5, i * e.L / n)), 0, 0.75, SOFFIT, 0.75, -1.0);
      // narrow slot windows upstairs, except on the two blank walls facing the pool
      if (!(e.L > 34 && e.L < 38 && mid[1] < -100)) for (let u = 2.2; u < e.L - 1.5; u += 2.95) { f.box(glassB, u, 7.2, 0.68, 4.2, 0.16); f.box(lime, u - 0.42, 7.0, 0.16, 4.6, 0.3); f.box(lime, u + 0.42, 7.0, 0.16, 4.6, 0.3); }
      // stone courses
      for (const z of [6.9, 8.9, 10.9]) f.box(stone, e.L / 2, z, e.L, 0.12, 0.14);
    }
    for (const e of edges(inset(lib.o, 3.6))) { const f = kit.face(e.a, e.b, Y); f.glazing(mats.glass(), e.L / 2, 0.3, e.L - 0.2, SOFFIT - 0.6, 0.18, Math.max(1, Math.round(e.L / 1.9)), 2); f.box(lime, e.L / 2, 0, e.L, 0.35, 0.2); }
    // --- tower front: entrance, mural, crown of fins
    const south = { a: v[0], b: v[11] }, f = kit.face(south.a, south.b, Y), c = f.L / 2;
    f.box(dark, c, 0, 22.4, 12.6, 0.5, 0); f.glazing(glassA, c, 0.3, 21.6, 11.6, 0.68, 12, 4, 0.07);
    for (const u of [-10.4, -3.5, 3.5, 10.4]) f.box(stone, c + u, 0, 0.95, 12.8, 0.95, 1.5);
    f.box(stone, c, 12.6, 24, 1.1, 3.0); f.box(lime, c, 3.1, 9, 0.35, 3.6, 0.5);
    const MW = 20.73, MH = 40.84, MY = FIN_BASE - 0.9 - MH;
    for (const s of [-1, 1]) f.box(dark, c + s * (MW / 2 + 0.28), MY - 0.5, 0.5, MH + 1, 0.3); for (const z of [MY - 0.5, MY + MH]) f.box(dark, c, z, MW + 1, 0.5, 0.3);
    const tex = muralTexture(), mural = new THREE.Mesh(new THREE.PlaneGeometry(MW, MH), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0 }));
    const dx = (south.b[0] - south.a[0]) / f.L, dy = (south.b[1] - south.a[1]) / f.L;
    mural.position.set((south.a[0] + south.b[0]) / 2 + dy * 0.2, MY + MH / 2, -((south.a[1] + south.b[1]) / 2 - dx * 0.2)); mural.rotation.y = Math.atan2(dy, dx); mural.receiveShadow = true; mural.userData.yr = 1964; scene.add(mural); extras.push(mural);
    lib._mural = mural.material;
    for (const e of edges([v[0], v[5], v[6], v[11]])) { // ribbed stone crown on all four sides of the centre block
      const w = kit.face(e.a, e.b, Y), n = Math.round(e.L / 1.35);
      w.box(dark, e.L / 2, FIN_BASE, e.L, 0.55, 0.16); w.box(stone, e.L / 2, TOWER_TOP - 0.55, e.L + 1.3, 0.75, 0.65);
      for (let i = 0; i <= n; i++) w.box(stone, i * e.L / n, FIN_BASE + 0.5, 0.42, TOWER_TOP - FIN_BASE - 0.9, 0.6);
    }
    for (const e of edges([v[2], v[3], v[8], v[9]])) { // lower shoulders: coping, panel joints, and the slim windows tucked into the corners
      const w = kit.face(e.a, e.b, Y); w.box(dark, e.L / 2, SHOULDER - 0.9, e.L + 0.1, 0.35, 0.16); w.box(lime, e.L / 2, SHOULDER - 0.45, e.L + 0.5, 0.6, 0.3);
      if (e.L > 38) for (const u of [5.9, e.L - 5.9]) { w.box(glassB, u, 15, 0.9, SHOULDER - 17, 0.16); for (let z = 18; z < SHOULDER - 3; z += 3.35) w.box(dark, u, z, 0.95, 0.5, 0.3); }
    }
    // rooftop plant
    { const r = kit.face([398, -74], [414, -73.3], Y); r.box(conc, 8, TOWER_TOP, 15, 2.2, 10, -10); r.box(frame, 3, TOWER_TOP + 2.2, 0.12, 7, 0.12, -5); }
  }

  // ================= Stadium halls =================
  const facing = e => !stad || !inside(...outward(e, 4), stad.outer); // skip walls buried against the bowl
  // coping stone over a row of little corbelled arches, seen on every parapet
  const parapet = (f, top, w0 = 0) => { f.box(lime, f.L / 2, top - 0.35, f.L + 0.5, 0.55, 0.32, w0); for (let u = 0.45; u < f.L; u += 0.82) f.box(brick, u, top - 1.35, 0.34, 0.95, 0.22, w0); f.box(brick, f.L / 2, top - 0.75, f.L, 0.42, 0.24, w0); };
  const pier = (f, u, z0, z1, w = 0.85, d = 0.5) => { f.box(brick, u, z0, w, z1 - z0, d); f.box(lime, u, z1, w + 0.12, 0.28, d + 0.08); f.box(lime, u, z0, w + 0.1, 0.5, d + 0.08); };
  const pavilion = (f, w0) => { // tall arched window over the doors, framed in limestone
    const c = f.L / 2, at = (m, u, v, w, h, d, o = 0) => f.box(m, u, v, w, h, d, w0 + o), W = Math.min(5.4, f.L * 0.5);
    const g = { ...f, geo: (m, s, u, v, o = 0) => f.geo(m, s, u, v, o + w0), box: (m, u, v, w, h, d, o = 0) => at(m, u, v, w, h, d, o) };
    g.window(mats, c, 4.5, W, 7.6, { r: W * 0.2, t: 0.55, d: 0.42, cols: 5, rows: 5 });
    at(lime, c, 3.2, W + 1.1, 1.35, 0.4); at(dark, c, 0, W, 3.2, 0.14); at(warm, c, 0.15, W - 0.5, 2.7, 0.14, 0.14);
    for (let i = -2; i <= 2; i++) at(frame, c + i * (W - 0.4) / 4, 0, 0.14, 3.2, 0.42);
    for (const s of [-1, 1]) { const u = c + s * (f.L / 2 - 0.75); at(brick, u, 0, 1.5, PAVILION - 1.6, 0.45); at(lime, u, PAVILION - 1.6, 1.62, 0.35, 0.53); at(lime, c + s * (W / 2 + 1.25), 9.8, 0.4, 1.9, 0.25); }
    at(lime, c, PAVILION - 0.4, f.L + 0.6, 0.75, 0.45); for (let u = 1.9; u < f.L - 1.6; u += 0.82) at(brick, u, PAVILION - 1.4, 0.34, 0.95, 0.22);
  };
  for (const id of [DUNCAN, CORBETT, ONEILL]) {
    const b = by(id); if (!b) continue; const Y = 2017;
    for (const e of edges(b.o)) {
      if (!facing(e) || e.L < 2) continue;
      const f = kit.face(e.a, e.b, Y);
      if (isPavilion(e)) { pavilion(f, 0.5); continue; }
      parapet(f, HALL1); if (e.L < 4.2) continue;
      const n = Math.max(1, Math.round(e.L / 5.4)), bw = e.L / n;
      for (let i = 0; i <= n; i++) pier(f, Math.min(e.L - 0.43, Math.max(0.43, i * bw)), 0, HALL1 - 1.7);
      for (let i = 0; i < n; i++) { const u = (i + 0.5) * bw; for (const s of [-0.82, 0.82]) { f.window(mats, u + s, 1.3, 1.25, 4.3, { rows: 5 }); f.window(mats, u + s, 7.3, 1.25, 2.7, { r: 0.24, rows: 3 }); } }
    }
    if (id === ONEILL) for (const x of [401, 425]) pavilion(kit.face([x, -665.2], [x + 10.5, -665.2], Y), 0);
    TIERS[id].forEach(([o, z0, z1], t) => {
      for (const e of edges(o)) {
        const m = outward(e, 0); if (id === DUNCAN ? m[0] > 329 : id === CORBETT ? m[0] < 511 : m[1] > -642) continue; // field side, handled below
        const f = kit.face(e.a, e.b, Y), n = Math.max(1, Math.round(e.L / (t === 1 ? 4.6 : 5.2))), bw = e.L / n, h = z1 - z0;
        parapet(f, z1); for (let i = 0; i <= n; i++) pier(f, Math.min(e.L - 0.4, Math.max(0.4, i * bw)), z0, z1 - 1.7, 0.75, 0.42);
        if (id === ONEILL && t === 2) continue; // the blank brick back of the video board
        for (let i = 0; i < n; i++) {
          const u = (i + 0.5) * bw;
          if (t === 1 && h > 9 && i % 7 === 3) { // limestone bay window running the full height
            f.box(lime, u, z0 + 0.6, 3.3, h - 1.2, 0.9); const g = { ...f, geo: (a, s, x, y, w = 0) => f.geo(a, s, x, y, w + 0.9), box: (a, x, y, w, hh, d, w0 = 0) => f.box(a, x, y, w, hh, d, w0 + 0.9) };
            for (const z of [1.6, 4.9, 8]) for (const s of [-0.75, 0.75]) g.window(mats, u + s, z0 + z, 1.15, 2.3, { t: 0.08, d: 0.3, rows: 2 }); continue;
          }
          const rows = t === 1 && h > 9 ? [[1.0, 3.0], [5.2, 3.4]] : h > 7.5 ? [[0.9, 2.3], [4.2, 2.1]] : [[0.9, Math.min(2.6, h - 3.2)]];
          for (const [z, wh] of rows) for (const s of [-0.72, 0.72]) f.window(mats, u + s, z0 + z, 1.05, wh, { rows: 3 });
          if (t === 1 && h > 9) for (const s of [-0.72, 0.72]) f.box(lime, u + s, z0 + 4.1, 1.05, 0.95, 0.16);
        }
      }
    });
  }
  // --- premium levels above the sidelines: stacked terraces with glass walls and rails
  for (const [A, Bp] of [[[331, -449], [331, -573]], [[509, -571], [509, -447]]]) {
    // walls run so that "outwards" is towards the field
    const f = kit.face(...(A[0] < 400 ? [Bp, A] : [Bp, A]), 2017), L = f.L, c = L / 2;
    [[21.9, 10.5], [26.4, 7.6], [30.9, 4.9]].forEach(([z, d], k) => {
      const w = L - k * 9; f.box(conc, c, z, w, 0.45, d); f.box(lime, c, z - 0.3, w + 0.2, 0.85, 0.3, d); f.box(rail, c, z + 0.55, w - 0.3, 1.1, 0.05, d + 0.1); f.box(frame, c, z + 1.62, w - 0.3, 0.06, 0.08, d + 0.09);
      const gd = d - 3.6; f.glazing(k % 2 ? glassB : glassA, c, z + 0.45, w - 3, 3.5, gd + 0.1, Math.round((w - 3) / 2.05), 2);
      for (let u = c - w / 2 + 0.6; u <= c + w / 2; u += (w - 1.2) / 8) f.box(brick, u, z + 0.45, 0.8, 4.05, 0.8, gd + 0.3);
      for (const s of [-1, 1]) f.box(brick, c + s * (w / 2 - 0.35), z, 0.7, 4.5, gd);
    });
    f.box(lime, c, 35.4, L - 16, 0.55, 6.8); f.box(conc, c, 35.95, L - 17, 0.15, 6.4); // roof canopy
    for (let u = c - L / 2 + 14; u < c + L / 2 - 12; u += 12) { f.box(frame, u, 35.95, 0.3, 2.6, 0.3, 4.5); f.box(warm, u, 38.5, 3.2, 0.7, 0.35, 4.5); } // light banks
  }

  // ================= the bowl's own outer wall =================
  if (stad) {
    const P = stad.outer, N = P.length, Y = 1930;
    for (let k = 0; k < N; k++) {
      const e = { a: P[k], b: P[(k + 1) % N] }; e.L = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]);
      const f = kit.face(e.a, e.b, Y), c = e.L / 2;
      pier(f, 0, 0, 10.2, 1.0, 0.55); parapet(f, 11.9);
      if (e.L > 3.4) {
        if (k % 2) { const w = Math.min(3, e.L - 1.5), g = warm; f.window({ ...mats, glass: () => g }, c, 0.2, w, 7.6, { r: w / 2 - 0.05, t: 0.35, d: 0.42, cols: 6, rows: 4 }); } // arched gate with iron bars
        else { f.window(mats, c, 5.6, Math.min(1.9, e.L - 1.8), 2.5, { r: 0.3, cols: 3 }); f.box(lime, c, 1.0, Math.min(2.2, e.L - 1.6), 2.6, 0.16); f.box(brick, c, 1.2, Math.min(1.8, e.L - 2), 2.2, 0.14, 0.16); }
      }
      // open concourse under the upper deck: columns, raking beams, deck edge
      if (k % 2 === 0) { f.box(conc, 0, 11.6, 0.8, 7.2, 0.8, -1.9); f.box(conc, 0, 17.3, 0.6, 1.4, 4.2, -5.2); }
      f.box(conc, c, 18.6, e.L + 0.35, 0.5, 5.6, -5.9); f.box(lime, c, 18.35, e.L + 0.3, 1.1, 0.3, -0.5); f.box(frame, c, 12.6, e.L, 0.07, 0.07, -0.6); f.box(conc, c, 21.2, e.L + 0.3, 0.3, 0.7, -5.9);
      if (k % 4 === 1) f.box(warm, c, 18.2, 1.6, 0.18, 0.5, -3.5);
    }
  }

  // --- video board on O'Neill Hall: 96 x 54 ft
  {
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 576; const c = cv.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 576);
    g.addColorStop(0, '#0a1c36'); g.addColorStop(1, '#173a63'); c.fillStyle = g; c.fillRect(0, 0, 1024, 576); c.fillStyle = '#c6ab71'; c.fillRect(0, 22, 1024, 7); c.fillRect(0, 547, 1024, 7);
    monogram(c, 512, 236, 2.3); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = 'bold 62px Georgia'; c.fillText('NOTRE DAME', 512, 482);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const f = kit.face([441.9, -640], [402.1, -640], 2017), L = f.L, z = 25.2;
    f.box(dark, L / 2, z - 0.5, 30.4, 17.5, 0.7); for (const s of [-1, 1]) { f.box(brick, L / 2 + s * 17.6, 11, 4.2, 31.6, 1.6); f.box(lime, L / 2 + s * 17.6, 42.6, 4.6, 0.9, 1.9); f.box(lime, L / 2 + s * 15.45, z - 0.9, 0.5, 18.2, 1.3); }
    f.box(lime, L / 2, z + 17, 31.4, 0.9, 1.5); f.box(lime, L / 2, z - 1.5, 31.4, 0.9, 1.5);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(29.26, 16.46), new THREE.MeshBasicMaterial({ map: t, color: 0xbfbfbf })); screen.rotation.y = Math.PI; screen.position.set(422, z + 8.23, 640 - 0.9); screen.userData.yr = 2017; scene.add(screen); extras.push(screen);
  }
  kit.finish();

  // ================= reflecting pool =================
  const pool = D.areas.water.find(a => { const x = a.o.reduce((s, p) => s + p[0], 0) / a.o.length, y = a.o.reduce((s, p) => s + p[1], 0) / a.o.length; return Math.abs(x - 408) < 15 && Math.abs(y + 145) < 15; });
  let mirror = null;
  if (pool) {
    const k2 = makeKit(scene, extras); for (const e of edges(pool.o)) { const f = k2.face(e.a, e.b, 1963); f.box(lime, e.L / 2, 0, e.L + 1.8, 0.42, 0.9); } k2.finish();
    if (!lowPower) { // true mirror, drawn only when you are close enough to see into it
      const s = new THREE.Shape(pool.o.map(([x, y]) => new THREE.Vector2(x, y)));
      mirror = new Reflector(new THREE.ShapeGeometry(s), { textureWidth: 1024, textureHeight: 1024, clipBias: 0.002, shader: {
        name: 'pool', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
        vertexShader: `uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vP;
          #include <common>
          #include <logdepthbuf_pars_vertex>
          void main() { vUv = textureMatrix * vec4(position, 1.); vP = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
          #include <logdepthbuf_vertex>
          }`,
        fragmentShader: `uniform sampler2D tDiffuse; varying vec4 vUv; varying vec3 vP;
          #include <common>
          #include <logdepthbuf_pars_fragment>
          void main() {
          #include <logdepthbuf_fragment>
            vec2 r = vec2(sin(vP.x * 2.1 + vP.z * 1.3) + sin(vP.x * 5.3 - vP.z * 3.1) * .5, sin(vP.z * 1.7 - vP.x * 1.1) + sin(vP.z * 6.1) * .4) * .0011;
            vec3 m = texture2D(tDiffuse, vUv.xy / vUv.w + r).rgb; float f = pow(1. - max(normalize(cameraPosition - vP).y, 0.), 3.);
            gl_FragColor = vec4(mix(vec3(.010, .014, .013), m * vec3(.86, .90, .90), .30 + .62 * f), 1.);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }` } });
      mirror.rotation.x = -Math.PI / 2; mirror.position.y = 0.24; mirror.visible = false; scene.add(mirror);
      const draw = mirror.onBeforeRender; let drawn = false; mirror.onBeforeRender = (...a) => { if (!drawn) { drawn = true; draw.apply(mirror, a); } }; mirror.userData.fresh = () => { drawn = false; };
    }
  }
  return {
    updateLighting(lamps) { glassA.emissiveIntensity = lamps * 0.75; warm.emissiveIntensity = 0.02 + lamps * 1.4; if (lib?._mural) lib._mural.emissiveIntensity = lamps * 0.5; },
    frame(cam, year) { if (mirror) { mirror.visible = year >= 1963 && cam.y < 90 && Math.hypot(cam.x - 408, cam.z - 145) < 190; mirror.userData.fresh(); } },
  };
}
