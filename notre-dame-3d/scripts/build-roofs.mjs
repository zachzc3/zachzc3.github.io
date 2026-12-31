// Builds roofs.json: hipped roofs for campus buildings and houses, from each OSM footprint's straight skeleton.
// Run from this folder:  npm i straight-skeleton && node scripts/build-roofs.mjs
// Output per building id: v = flat [x, y, t, ...] (t = inset distance in metres), f = faces as vertex index lists.
// The page turns t into height with a pitch chosen from the building's width.
import { readFileSync, writeFileSync } from 'node:fs';
globalThis.self ??= globalThis; // the package is bundled for browsers only, with its WASM inlined
globalThis.window ??= globalThis;
globalThis.document ??= { currentScript: { src: import.meta.url } };
const { SkeletonBuilder } = (await import('straight-skeleton')).default;

const D = JSON.parse(readFileSync(new URL('../data.json', import.meta.url)));

// Buildings that keep a flat roof whatever the rules below say (mid-century and big modern blocks, or custom models)
const FLAT = new Set([
  'Main Building', 'Basilica of the Sacred Heart', 'Hesburgh Library', 'Notre Dame Stadium', 'Joyce Center',
  'Edmund P. Joyce Center', 'Rolfs Sports Recreation Center', 'Compton Family Ice Arena', 'Nieuwland Science Hall',
  'Fitzpatrick Hall of Engineering', 'Hayes-Healy Center',
]);

function wantsRoof(b) {
  if (b.k !== 'bld' || b.con || b.r || b.c === 'fut' || b.c === 'ath') return false;
  if (['stadium', 'roof', 'construction', 'garage', 'pavilion'].includes(b.b)) return false;
  if (FLAT.has(b.n)) return false;
  if (!b.o || b.o.length < 4 || b.A < 40 || b.A > 9000) return false;
  const yr = b.yr || 0;
  const midCentury = yr >= 1955 && yr <= 1992;
  switch (b.c) {
    case 'dorm': return !midCentury;
    case 'faith': return true;
    case 'acad': case 'life': case 'other': return !midCentury && b.A < 7000;
    case 'smc': return (yr ? yr < 1955 : true) && b.A < 4000;
    case 'near': return b.A < 420 && b.h <= 12; // houses
    default: return false;
  }
}

const area = r => { let s = 0; for (let i = 0; i < r.length; i++) { const [x1, y1] = r[i], [x2, y2] = r[(i + 1) % r.length]; s += x1 * y2 - x2 * y1; } return s / 2; };
function clean(ring) {
  const out = [];
  for (const p of ring) { const q = out[out.length - 1]; if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.05) out.push([p[0], p[1]]); }
  while (out.length > 1 && Math.hypot(out[0][0] - out.at(-1)[0], out[0][1] - out.at(-1)[1]) < 0.05) out.pop();
  return out;
}
const close = r => [...r, r[0]];

await SkeletonBuilder.init();
const out = {};
let ok = 0, fail = 0;
for (const b of D.b) {
  if (!wantsRoof(b)) continue;
  let outer = clean(b.o);
  if (outer.length < 3) continue;
  if (area(outer) < 0) outer.reverse();
  const holes = (b.hl || []).map(clean).filter(h => h.length >= 3).map(h => (area(h) > 0 ? h.reverse() : h));
  let sk = null;
  try { sk = SkeletonBuilder.buildFromPolygon([close(outer), ...holes.map(close)]); } catch (e) { sk = null; }
  if (!sk || !sk.polygons.length) { fail++; continue; }
  const v = [];
  for (const [x, y, t] of sk.vertices) v.push(+x.toFixed(2), +y.toFixed(2), +t.toFixed(2));
  out[b.id] = { v, f: sk.polygons };
  ok++;
}
writeFileSync(new URL('../roofs.json', import.meta.url), JSON.stringify(out));
console.log(`roofs: ${ok} built, ${fail} failed`);
