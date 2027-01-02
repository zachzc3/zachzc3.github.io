// Buildings, paving and trees measured from public survey data instead of guessed:
//   roof shapes and heights, trees: USGS 3DEP aerial laser scan of Indiana, 2017 (public domain)
//   roof colours and paving:        State of Indiana aerial photography
// The data files in measured/ are made by scripts/measure/*.py.
import * as THREE from 'three';
export const BOX = { x0: -620, y0: -760, x1: 700, y1: 520 };
const inBox = (x, y, m = 0) => x > BOX.x0 + m && x < BOX.x1 - m && y > BOX.y0 + m && y < BOX.y1 - m;
export { inBox };

export async function loadMeasured() {
  const json = f => fetch('measured/' + f).then(r => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); });
  const img = async f => { const im = new Image(); im.src = 'measured/' + f; await im.decode(); return im; };
  const [roofs, trees, ground, skip] = await Promise.all([json('roofs3d.json?v=1'), json('trees.json?v=1'), img('ground.webp?v=1'), img('skip.webp?v=1')]);
  const t = new THREE.Texture(ground); t.anisotropy = 8; t.needsUpdate = true;
  const s = new THREE.Texture(skip); s.needsUpdate = true;
  const cv = document.createElement('canvas'); cv.width = 1320; cv.height = 1280; const c = cv.getContext('2d', { willReadFrequently: true }); c.drawImage(ground, 0, 0, 1320, 1280); const px = c.getImageData(0, 0, 1320, 1280).data;
  const paved = (x, y) => { const u = Math.floor(x - BOX.x0), v = Math.floor(BOX.y1 - y); if (u < 0 || v < 0 || u >= 1320 || v >= 1280) return false; const k = (v * 1320 + u) * 4; return px[k + 2] > 90 || px[k] > 90; };
  return { roofs, trees, ground: t, skip: s, paved };
}

// One building: roof planes, walls that rise to meet them, parapets, eaves, dormers, chimneys and rooftop units
const WHITE = new THREE.Color();
export function measuredGeometry(r, wall) {
  const pos = [], nor = [], col = [], piece = [], aw = [];
  const srgb = (c, k) => { const o = new THREE.Color(); o.setRGB(Math.min(1, c[0] / 255 * k), Math.min(1, c[1] / 255 * k), Math.min(1, c[2] / 255 * k), THREE.SRGBColorSpace); return o; };
  const slope = r.sc ? srgb(r.sc, 1.08) : new THREE.Color(0x565d64), lime = new THREE.Color(0xb9ae97), metal = new THREE.Color(0x9a9c9c), dark = new THREE.Color(0x1d2328);
  const flatC = r.fc ? srgb(r.fc, 1.12) : new THREE.Color(0x77756f);
  const tri = (A, B, C, c, z0, z1, fl, wA, wB, wC) => {
    const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz); if (l < 1e-5) return;
    for (const [P, w] of [[A, wA], [B, wB], [C, wC]]) { pos.push(P[0], P[2], -P[1]); nor.push(nx / l, nz / l, -ny / l); col.push(c.r, c.g, c.b); piece.push(z0, z1, fl); aw.push(w ? w[0] : 0, w ? w[1] : 0); }
  };
  const quad = (A, B, C, D, c, z0 = 0, z1 = 0, fl = 10, wl, wr) => { tri(A, B, C, c, z0, z1, fl, wl, wr, wr); tri(A, C, D, c, z0, z1, fl, wl, wr, wl); }; // A,B bottom left/right, C,D top right/left
  const roofFlag = 10 + (r.st ? 80 : 0), faces = [];
  for (const [rings, pl, c] of r.f) {
    const z = (x, y) => pl[0] * x + pl[1] * y + pl[2], R = rings.map(a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push(new THREE.Vector2(a[i], a[i + 1])); return o; });
    const g = Math.hypot(pl[0], pl[1]), color = g < 0.06 ? (c ? srgb(c, 1.12) : flatC) : slope; faces.push({ R, pl, g, z });
    let T; try { T = THREE.ShapeUtils.triangulateShape(R[0], R.slice(1)); } catch { continue; } const V = R.flat();
    for (let [a, b, d] of T) { const [A, B, C] = [V[a], V[b], V[d]]; if ((B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x) < 0) [b, d] = [d, b]; tri(...[a, b, d].map(k => [V[k].x, V[k].y, z(V[k].x, V[k].y)]), color, 0, z(V[a].x, V[a].y), roofFlag); }
  }
  const inP = (x, y, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i].y > y) !== (p[j].y > y) && x < (p[j].x - p[i].x) * (y - p[i].y) / (p[j].y - p[i].y) + p[i].x) c = !c; return c; };
  const at = (x, y) => faces.find(f => inP(x, y, f.R[0]) && !f.R.slice(1).some(h => inP(x, y, h)));
  // outer walls, listed anticlockwise, so "outwards" is to the right of travel
  for (const [x0, y0, x1, y1, , , za, zb, t0, L] of r.w) {
    const l = Math.hypot(x1 - x0, y1 - y0); if (l < 0.02) continue; const dx = (x1 - x0) / l, dy = (y1 - y0) / l, nx = dy, ny = -dx, f = at((x0 + x1) / 2 - nx * 0.15, (y0 + y1) / 2 - ny * 0.15);
    const flat = !f || f.g < 0.06, up = flat && l > 0.4 ? 0.75 : 0, lo = Math.max(1.5, Math.min(za, zb)) + up, A = [x0, y0], B = [x1, y1], w0 = [t0, L], w1 = [t0 + l, L];
    quad([...A, -0.4], [...B, -0.4], [...B, lo], [...A, lo], wall, 0, lo, r.church ? 10 : 0, w0, w1);
    if (Math.abs(za - zb) > 0.05) { if (za > zb) tri([...A, lo], [...B, lo], [...A, za + up], wall, 0, za, 10, w0, w1, w0); else tri([...A, lo], [...B, lo], [...B, zb + up], wall, 0, zb, 10, w0, w1, w1); }
    if (up) { // stone-capped parapet
      const o = (P, d, z) => [P[0] + nx * d, P[1] + ny * d, z]; quad(o(A, 0.12, lo), o(B, 0.12, lo), o(B, -0.42, lo), o(A, -0.42, lo), lime); quad(o(A, 0.12, lo - 0.3), o(B, 0.12, lo - 0.3), o(B, 0.12, lo), o(A, 0.12, lo), lime); quad(o(B, -0.42, lo - up), o(A, -0.42, lo - up), o(A, -0.42, lo), o(B, -0.42, lo), lime);
    } else if (f) { // eaves carry on past the wall
      const d = f.pl[0] * nx + f.pl[1] * ny < -0.15 ? 0.5 : 0.28, P = (Q, e) => [Q[0] + nx * e, Q[1] + ny * e], A2 = P(A, d), B2 = P(B, d), z = (Q, e = 0) => [...Q, f.z(Q[0], Q[1]) + e];
      quad(z(A2), z(B2), z(B), z(A), slope, 0, 0, roofFlag); quad(z(A2, -0.28), z(B2, -0.28), z(B2), z(A2), lime); quad(z(B2, -0.28), z(A2, -0.28), z(A, -0.28), z(B, -0.28), lime);
    }
  }
  for (const [x0, y0, x1, y1, a0, a1, b0, b1] of r.s) {
    const l = Math.hypot(x1 - x0, y1 - y0), lo = Math.max(a0, a1), hi = Math.min(b0, b1); // tall steps between roofs get windows like any other wall
    if (hi - lo > 4 && l > 2.6 && !r.church) { quad([x0, y0, lo], [x1, y1, lo], [x1, y1, hi], [x0, y0, hi], wall, lo, hi, 0, [0, l], [l, l]); quad([x0, y0, a0 - 0.05], [x1, y1, a1 - 0.05], [x1, y1, lo], [x0, y0, lo], wall, 0, lo, 10, [0, 1], [1, 1]); if (b0 > hi + 0.05) tri([x0, y0, hi], [x1, y1, hi], [x0, y0, b0], wall, 0, b0, 10, [0, 1], [1, 1], [0, 1]); if (b1 > hi + 0.05) tri([x0, y0, hi], [x1, y1, hi], [x1, y1, b1], wall, 0, b1, 10, [0, 1], [1, 1], [1, 1]); }
    else quad([x0, y0, a0 - 0.05], [x1, y1, a1 - 0.05], [x1, y1, b1], [x0, y0, b0], wall, 0, Math.max(b0, b1), 10, [0, 1], [1, 1]);
  }
  const ca = Math.cos(r.ang), sa = Math.sin(r.ang);
  const box = (cx, cy, ux, uy, w, d, z0, z1, c, cap = c) => { const vx = -uy, vy = ux, P = (i, j, z) => [cx + ux * i * w / 2 + vx * j * d / 2, cy + uy * i * w / 2 + vy * j * d / 2, z], k = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let i = 0; i < 4; i++) { const a = k[i], b = k[(i + 1) % 4]; quad(P(...a, z0), P(...b, z0), P(...b, z1), P(...a, z1), c); } quad(P(-1, -1, z1), P(1, -1, z1), P(1, 1, z1), P(-1, 1, z1), cap); };
  for (const [cx, cy, w, d, z, t, gx, gy] of r.b) {
    const g = Math.hypot(gx, gy), h = t - z;
    if (g < 0.2) { if (h < 0.5 || w * d > 130) continue; const big = w * d > 22; box(cx, cy, ca, sa, w * 0.88, d * 0.88, z - 0.1, t, big ? wall : metal, big ? flatC : metal); continue; }
    if (h > 2.4 && Math.max(w, d) < 2.4) { box(cx, cy, ca, sa, Math.max(0.9, w * 0.7), Math.max(0.9, d * 0.7), z - 2, t + 0.3, wall, lime); continue; } // chimney
    // dormer facing down the slope: gabled front with a window, its ridge running back into the roof
    const fx = -gx / g, fy = -gy / g, along = Math.abs(fx * ca + fy * sa) > 0.7, wd = Math.min(3.4, Math.max(1.5, (along ? d : w) * 0.85)), ln = Math.min(3, Math.max(1.2, along ? w : d)), sx = -fy, sy = fx;
    const top = Math.max(t, z + 1.1) + 0.25, ev = top - wd * 0.42, F = [cx + fx * ln / 2, cy + fy * ln / 2], zf = z - g * ln / 2 - 0.2, back = Math.min(6, (top - z) / g + 0.4), Bk = [cx - fx * back, cy - fy * back];
    const P = (Q, s, z) => [Q[0] + sx * s, Q[1] + sy * s, z], h2 = wd / 2; if (ev - zf < 0.5) continue;
    quad(P(F, -h2, zf), P(F, h2, zf), P(F, h2, ev), P(F, -h2, ev), lime); tri(P(F, -h2, ev), P(F, h2, ev), P(F, 0, top), lime, 0, 0, 10);
    quad(P(F, h2, zf), P(Bk, h2, zf), P(Bk, h2, ev), P(F, h2, ev), slope); quad(P(Bk, -h2, zf), P(F, -h2, zf), P(F, -h2, ev), P(Bk, -h2, ev), slope);
    const o = [F[0] + fx * 0.25, F[1] + fy * 0.25], e = h2 + 0.18, ez = ev - 0.15; quad(P(o, e, ez), P(Bk, e, ez), P(Bk, 0, top + 0.06), P(o, 0, top + 0.06), slope, 0, 0, roofFlag); quad(P(Bk, -e, ez), P(o, -e, ez), P(o, 0, top + 0.06), P(Bk, 0, top + 0.06), slope, 0, 0, roofFlag);
    const G = [F[0] + fx * 0.1, F[1] + fy * 0.1], gw = h2 * 0.56, g0 = Math.max(zf + 0.3, ev - 1.5); if (ev - g0 > 0.4) quad(P(G, -gw, g0), P(G, gw, g0), P(G, gw, ev + 0.05), P(G, -gw, ev + 0.05), dark);
  }
  const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n);
  g.setAttribute('position', F(pos, 3)); g.setAttribute('normal', F(nor, 3)); g.setAttribute('color', F(col, 3)); g.setAttribute('aWall', F(aw, 2)); g.setAttribute('aPiece', F(piece, 3)); return g;
}

// Lawns, planting beds and every path, plaza and car park in their true shapes, on one sheet
export function campusGround({ groundMat, LAWN, TEX, M }) {
  const m = groundMat(LAWN), base = m.onBeforeCompile;
  m.onBeforeCompile = sh => {
    base(sh); Object.assign(sh.uniforms, { tG: { value: M.ground }, tK: { value: M.skip }, tC: { value: TEX.concrete }, tS: { value: TEX.asphalt }, tM: { value: TEX.fallen } });
    sh.fragmentShader = 'uniform sampler2D tG, tK, tC, tS, tM;\n' + sh.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      vec2 guv = vec2((vGP.x - (${BOX.x0}.)) / ${BOX.x1 - BOX.x0}., (-vGP.z - (${BOX.y0}.)) / ${BOX.y1 - BOX.y0}.); if (texture2D(tK, guv).r > .5) discard;
      vec3 gk = texture2D(tG, guv).rgb; float gw = clamp(fwidth(guv.x) * ${BOX.x1 - BOX.x0}. * .6, .07, .4), pave = smoothstep(.5 - gw, .5 + gw, gk.b + (vn(vGP.xz * 2.7) - .5) * .05);
      float near = clamp(1.3 - fwidth(vGP.x) * 7., 0., 1.);
      vec3 c1 = texture2D(tC, vGP.xz / 2.4).rgb * 2., c2 = texture2D(tC, vGP.zx / 9.7).rgb * 2.; vec2 sl = abs(fract(vGP.xz / 1.52) - .5); float jt = smoothstep(.486, .494, max(sl.x, sl.y)) * near;
      vec3 conc = vec3(.56, .49, .385) * c1 * mix(vec3(1.), c2, .5) * (.95 + .1 * h21(floor(vGP.xz / 1.52))) * (1. - .3 * jt) * (.9 + .2 * vn(vGP.xz * .13));
      vec3 asph = vec3(.175, .175, .178) * texture2D(tS, vGP.xz / 3.1).rgb * 2. * (.82 + .36 * vn(vGP.xz * .15));
      vec3 bedc = vec3(.13, .085, .055) * (.55 + .9 * vn(vGP.xz * 3.1)) * (.7 + .6 * vn(vGP.xz * .7));
      diffuseColor.rgb = mix(diffuseColor.rgb, bedc, smoothstep(.4, .6, gk.r));
      diffuseColor.rgb *= 1. - .38 * smoothstep(.16, .5, gk.b) * (1. - pave); // worn, shaded edge of the turf
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(asph, conc, smoothstep(.25, .6, gk.g)), pave); roughnessFactor = mix(roughnessFactor, .88, pave);`)
      .replace('#include <lights_physical_fragment>', 'normal = normalize(mix(normal, normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz), pave * .85));\n#include <lights_physical_fragment>');
  };
  m.customProgramCacheKey = () => 'campusGround';
  const w = BOX.x1 - BOX.x0, h = BOX.y1 - BOX.y0, g = new THREE.PlaneGeometry(w, h, 40, 40); g.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(g, m); mesh.position.set((BOX.x0 + BOX.x1) / 2, 0.172, -(BOX.y0 + BOX.y1) / 2); mesh.receiveShadow = true; return mesh;
}
