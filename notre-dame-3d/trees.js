import * as THREE from 'three';

const seeded = seed => { let s = seed | 0 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// a bent, tapering limb as a tube through pts with matching radii
function limb(pts, rad, sides, out) {
  const ring = [];
  for (let i = 0; i < pts.length; i++) {
    const t = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize();
    const a = Math.abs(t.x) > 0.8 ? V(0, 0, 1) : V(1, 0, 0), u = a.clone().cross(t).normalize(), w = t.clone().cross(u);
    ring.push([...Array(sides + 1)].map((_, k) => {
      const an = k / sides * Math.PI * 2, n = u.clone().multiplyScalar(Math.cos(an)).addScaledVector(w, Math.sin(an));
      return { p: pts[i].clone().addScaledVector(n, rad[i]), n, u: k / sides * Math.max(1, Math.round(rad[0] * 4)) };
    }));
  }
  let len = 0;
  for (let i = 1; i < pts.length; i++) {
    const l2 = len + pts[i].distanceTo(pts[i - 1]);
    for (let k = 0; k < sides; k++)
      for (const [r, c] of [[i - 1, k], [i - 1, k + 1], [i, k], [i - 1, k + 1], [i, k + 1], [i, k]]) {
        const q = ring[r][c]; out.pos.push(q.p.x, q.p.y, q.p.z); out.nor.push(q.n.x, q.n.y, q.n.z); out.uv.push(q.u, (r === i ? l2 : len) / 2.4);
      }
    len = l2;
  }
}
const toGeo = o => {
  const g = new THREE.BufferGeometry();
  for (const [k, a, n] of [['position', o.pos, 3], ['normal', o.nor, 3], ['uv', o.uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
  if (o.col) g.setAttribute('color', new THREE.Float32BufferAttribute(o.col, 3));
  return g;
};

// One leaf card: a quad facing dir, showing one of the 4 sprays. Its normals follow the crown's rounded
// shape rather than the card, so the whole tree lights as one soft volume.
function card(out, p, size, rnd, centre, crown, cells = 4) {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler((rnd() - 0.5) * 2.2, rnd() * 6.283, (rnd() - 0.5) * 2.2));
  const cell = Math.floor(rnd() * cells), n2 = cells === 4 ? 2 : 1, cu = (cell % n2) / n2, cv = Math.floor(cell / n2) / n2;
  const rel = p.clone().sub(centre), depth = Math.min(1, Math.hypot(rel.x / crown.x, rel.y / crown.y, rel.z / crown.z));
  const face = V(0, 0, 1).applyQuaternion(q); if (face.dot(rel) < 0) face.negate();
  const tone = 0.82 + rnd() * 0.36;
  const quad = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
  for (const [a, b] of quad) {
    const c = V(a * size / 2, b * size / 2, 0).applyQuaternion(q).add(p);
    const n = c.clone().sub(centre).divide(crown).normalize().lerp(face, 0.16).normalize();
    out.pos.push(c.x, c.y, c.z); out.nor.push(n.x, n.y, n.z);
    out.uv.push(cu + (a * 0.47 + 0.5) / n2, cv + (b * 0.47 + 0.5) / n2);
    const h = Math.min(1, Math.max(0, (rel.y / crown.y + 1) / 2));
    const ao = (0.42 + 0.58 * depth * depth) * (0.70 + 0.30 * h) * tone;
    out.col.push(ao, ao, ao);
  }
}

// Broadleaf tree: a trunk that forks three times, with leaf sprays hung on the outer branches.
function broadleaf(seed, { fork, spread, crown, centre }) {
  const rnd = seeded(seed), wood = { pos: [], nor: [], uv: [] }, thin = { pos: [], nor: [], uv: [] }, tips = [];
  const grow = (p, dir, len, r, level) => {
    const pts = [p.clone()], rad = [r], steps = level ? 3 : 4;
    const d = dir.clone();
    for (let i = 1; i <= steps; i++) {
      d.add(V((rnd() - 0.5) * 0.22, level ? 0.07 : 0, (rnd() - 0.5) * 0.22)).normalize();
      pts.push(pts[i - 1].clone().addScaledVector(d, len / steps)); rad.push(r * (1 - 0.42 * i / steps));
    }
    if (!level) { // flared root collar
      pts.splice(1, 0, p.clone().lerp(pts[1], 0.28)); rad.splice(1, 0, r * 0.97); rad[0] = r * 1.55;
    }
    limb(pts, rad, level === 0 ? 10 : level === 1 ? 7 : level === 2 ? 5 : 3, wood);
    if (level < 2) limb([pts[0], pts[pts.length - 1]], [rad[0] * 0.9, rad[rad.length - 1]], level ? 3 : 5, thin);
    const end = pts[pts.length - 1];
    if (level >= 2) tips.push(pts[2].clone());
    if (level === 3) { tips.push(end); return; }
    const n = level === 0 ? fork : 3, a0 = rnd() * 6.283;
    for (let k = 0; k < n; k++) {
      const a = a0 + (k + (rnd() - 0.5) * 0.5) / n * 6.283, tilt = (level === 0 ? spread : 0.72) * (0.75 + rnd() * 0.5);
      const side = V(Math.cos(a), 0, Math.sin(a)), nd = d.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(side, Math.sin(tilt)).normalize();
      const from = level === 0 && k % 2 ? pts[pts.length - 2].clone().lerp(end, 0.5) : end;
      grow(from, nd, len * (level === 0 ? 0.80 : 0.66) * (0.85 + rnd() * 0.3), r * (level === 0 ? 0.50 : 0.52), level + 1);
    }
  };
  grow(V(0, -0.1, 0), V(0, 1, 0), 4.3, 0.36, 0);
  // leaf positions: most on real branch tips, the rest fill a lumpy crown so the outline stays full
  const spots = [];
  const lumps = [...Array(11)].map(() => { const a = rnd() * 6.283, y = rnd() * 1.7 - 0.75, r = Math.sqrt(Math.max(0, 1 - y * y * 0.8)); return V(Math.cos(a) * r, y, Math.sin(a) * r).multiplyScalar(0.62).multiply(crown).add(centre); });
  for (const t of tips) spots.push(t);
  const fill = (n, arr) => { for (let i = 0; i < n; i++) { const l = lumps[i % lumps.length], a = rnd() * 6.283, y = rnd() * 2 - 1, r = Math.sqrt(1 - y * y), k = Math.cbrt(0.25 + 0.75 * rnd()); arr.push(l.clone().add(V(Math.cos(a) * r * 2.3 * k, y * 1.9 * k, Math.sin(a) * r * 2.3 * k))); } return arr; };
  const stem = { pos: [], nor: [], uv: [] }; limb([V(0, -0.1, 0), V(0, 4, 0), V(0, 8, 0)], [0.36, 0.25, 0.1], 4, stem);
  const build = (pts, size) => { const o = { pos: [], nor: [], uv: [], col: [] }; for (const p of pts) card(o, p, size * (0.8 + rnd() * 0.45), rnd, centre, crown); return toGeo(o); };
  const near = [...spots]; for (const t of tips) near.push(t.clone().add(V((rnd() - 0.5) * 1.5, (rnd() - 0.5) * 1.1, (rnd() - 0.5) * 1.5)));
  return {
    wood: [toGeo(wood), toGeo(thin), toGeo(thin), toGeo(stem)],
    leaf: [build(fill(330, near), 1.6), build(fill(210, []), 2.1), build(fill(58, []), 3.5), build(fill(22, []), 5.4)],
  };
}

// Spruce: whorls of drooping fans, long at the bottom and short at the top
function spruce(seed) {
  const rnd = seeded(seed), H = 15, centre = V(0, 6.5, 0), crown = V(3.6, 8.5, 3.6);
  const mk = (rows, per, wide) => {
    const o = { pos: [], nor: [], uv: [], col: [] };
    for (let j = 0; j < rows; j++) {
      const f = j / (rows - 1), y = 1.3 + f * (H - 1.9), L = (3.9 * (1 - f) + 0.55) * (0.9 + rnd() * 0.2), n = Math.max(3, Math.round(per * (1 - f * 0.55)));
      for (let k = 0; k < n; k++) {
        const a = (k + rnd() * 0.5 + j * 0.37) / n * 6.283, droop = -0.38 + f * 0.75 + (rnd() - 0.5) * 0.25, l = L * (0.85 + rnd() * 0.3), w = l * wide;
        const dir = V(Math.cos(a) * Math.cos(droop), Math.sin(droop), Math.sin(a) * Math.cos(droop)), side = V(-Math.sin(a), (rnd() - 0.5) * 0.9, Math.cos(a)).normalize();
        const base = V(0, y, 0);
        for (const [s, t] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) {
          const p = base.clone().addScaledVector(dir, l * t).addScaledVector(side, s * w / 2), nn = V(Math.cos(a), 0.75, Math.sin(a)).addScaledVector(side, s * 0.25).normalize();
          o.pos.push(p.x, p.y, p.z); o.nor.push(nn.x, nn.y, nn.z); o.uv.push(s / 2 + 0.5, t);
          const ao = (0.35 + 0.65 * t) * (0.72 + 0.28 * f); o.col.push(ao, ao, ao);
        }
      }
    }
    return toGeo(o);
  };
  const w = { pos: [], nor: [], uv: [] }; limb([V(0, -0.1, 0), V(0, 5, 0), V(0, H - 0.4, 0)], [0.3, 0.19, 0.03], 7, w);
  const g = toGeo(w);
  const w2 = { pos: [], nor: [], uv: [] }; limb([V(0, -0.1, 0), V(0, 6, 0), V(0, H - 1, 0)], [0.3, 0.18, 0.04], 4, w2); const g2 = toGeo(w2);
  return { wood: [g, g, g2, g2], leaf: [mk(22, 11, 0.85), mk(13, 8, 1.1), mk(7, 6, 1.5), mk(5, 4, 1.9)] };
}

// Hands out every tree to a near, middle or far version by distance from the camera.
export function makeForest({ treePts, tex, lowPower }) {
  const group = new THREE.Group();
  const kinds = [
    broadleaf(4107, { fork: 4, spread: 0.62, crown: V(4.9, 4.5, 4.9), centre: V(0, 9.1, 0) }),
    broadleaf(9133, { fork: 3, spread: 0.45, crown: V(4.0, 5.4, 4.0), centre: V(0, 10.0, 0) }),
    spruce(611),
  ];
  const leafMat = (map, tint, cut) => {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, map, alphaTest: cut, side: THREE.DoubleSide, roughness: 0.72, envMapIntensity: 0.8 });
    m.onBeforeCompile = sh => {
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <map_fragment>', `vec4 lf = texture2D(map, vMapUv);
          // distant leaves blur to half-transparent and vanish; strengthen them as the texture shrinks
          vec2 lt = vMapUv * vec2(textureSize(map, 0)); float lod = max(0., .5 * log2(max(dot(dFdx(lt), dFdx(lt)), dot(dFdy(lt), dFdy(lt)))));
          diffuseColor.a = lf.g * (1. + lod * .15);
          diffuseColor.rgb *= mix(lf.r * 1.5, .95, min(.4, lod * .09));
          diffuseColor.rgb *= 1. + (lf.b - .5) * vec3(${tint});`)
        .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace(/normal \*= faceDirection;/g, '') + `
          normal = normalize(normal + (fract(vec3(lf.b * 7.3, lf.b * 13.7, lf.b * 23.1)) - .5) * .9); // every leaf hangs at its own angle`)
        // sunlight glowing through thin leaves when you look towards the sun
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          #if NUM_DIR_LIGHTS > 0
            float thru = pow(max(dot(-geometryViewDir, directionalLights[0].direction), 0.), 2.) * .30 + max(-dot(normal, directionalLights[0].direction), 0.) * .10;
            reflectedLight.directDiffuse += diffuseColor.rgb * diffuseColor.rgb * directionalLights[0].color * thru * 1.6;
          #endif`);
    };
    m.customProgramCacheKey = () => 'leaf' + tint;
    return m;
  };
  const depth = map => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaMap: map, alphaTest: 0.42, side: THREE.DoubleSide });
  const broadMat = leafMat(tex.leaves, '.55, .18, .1', 0.42), needleMat = leafMat(tex.needles, '.1, .15, .1', 0.36);
  const broadDepth = depth(tex.leaves), needleDepth = depth(tex.needles);
  const bark = new THREE.MeshStandardMaterial({ color: 0x6b5c4c, map: tex.bark, normalMap: tex.bark_n, normalScale: new THREE.Vector2(1.6, 1.6), roughness: 0.95, envMapIntensity: 0.7 });
  bark.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.rgb *= texture2D(map, vMapUv).rgb * 2.;'); };

  const N = treePts.length, mats = new Float32Array(N * 16), cols = new Float32Array(N * 3), kind = new Uint8Array(N);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), up = V(0, 1, 0);
  const count = [0, 0, 0];
  const SIZE = kinds.map(k => { const g = k.leaf[0]; g.computeBoundingBox(); const b = g.boundingBox; return { h: b.max.y, r: (b.max.x - b.min.x + b.max.z - b.min.z) / 4 }; });
  treePts.forEach(([x, y, k, con, H, R], i) => {
    kind[i] = con ? 2 : ((i * 7) % 5 < 3 ? 0 : 1); count[kind[i]]++;
    const sc = k * (0.84 + ((i * 7919) % 100) / 260);
    q.setFromAxisAngle(up, (i * 2.399) % 6.283);
    if (H) { const z = SIZE[kind[i]], v = H / z.h, w = Math.min(1.9 * v, Math.max(0.5 * v, R * 0.86 / z.r)); m4.compose(V(x, 0, -y), q, s.set(w, v, w)).toArray(mats, i * 16); return; } // measured tree
    m4.compose(V(x, 0, -y), q, s.set(sc, sc * (0.86 + ((i * 31) % 36) / 100), sc * (0.9 + ((i * 47) % 20) / 100))).toArray(mats, i * 16);
  });
  const sets = kinds.map((g, k) => [0, 1, 2, 3].map(l => {
    const mk = (geo, mat) => {
      const im = new THREE.InstancedMesh(geo, mat, Math.max(1, count[k]));
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.count = 0; group.add(im); return im;
    };
    const wood = mk(g.wood[l], bark), leaf = mk(g.leaf[l], k === 2 ? needleMat : broadMat);
    leaf.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, count[k]) * 3), 3); leaf.instanceColor.setUsage(THREE.DynamicDrawUsage);
    leaf.customDepthMaterial = k === 2 ? needleDepth : broadDepth;
    return { wood, leaf };
  }));
  const R1 = lowPower ? 36 : 85, R2 = lowPower ? 115 : 330, R3 = lowPower ? 330 : 700, last = V(1e9, 0, 0);
  const lastDir = V(0, 0, 0), dir = V(0, 0, 0), frustum = new THREE.Frustum(), pv = new THREE.Matrix4(), ball = new THREE.Sphere(V(0, 0, 0), 60); // 60 m: room for shadows and for small turns of the head
  let view = null, lastFov = 0;
  function update(cam, force, camera) {
    if (camera) { view = camera; camera.getWorldDirection(dir); }
    if (!group.visible || (!force && last.distanceTo(cam) < Math.max(5, cam.y * 0.08) && dir.dot(lastDir) > 0.995 && view && Math.abs(view.fov * view.aspect - lastFov) < 0.5)) return;
    last.copy(cam);
    if (view) { lastDir.copy(dir); lastFov = view.fov * view.aspect; view.updateMatrixWorld(); frustum.setFromProjectionMatrix(pv.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse)); }
    for (const k of sets) for (const l of k) l.leaf.count = 0;
    for (let i = 0; i < N; i++) {
      const o = i * 16, dx = mats[o + 12] - cam.x, dz = mats[o + 14] - cam.z, d = Math.sqrt(dx * dx + dz * dz + cam.y * cam.y);
      if (view && d > 120) { ball.center.set(mats[o + 12], 10, mats[o + 14]); if (!frustum.intersectsSphere(ball)) continue; }
      const { wood, leaf } = sets[kind[i]][d < R1 ? 0 : d < R2 ? 1 : d < R3 ? 2 : 3], n = leaf.count++;
      const a = leaf.instanceMatrix.array, c = leaf.instanceColor.array, t = n * 16;
      for (let j = 0; j < 16; j++) a[t + j] = mats[o + j];
      c[n * 3] = cols[i * 3]; c[n * 3 + 1] = cols[i * 3 + 1]; c[n * 3 + 2] = cols[i * 3 + 2];
    }
    for (const k of sets) for (const { wood, leaf } of k) {
      wood.instanceMatrix = leaf.instanceMatrix; wood.count = leaf.count; // trunk and crown share one buffer
      leaf.instanceMatrix.needsUpdate = leaf.instanceColor.needsUpdate = true;
      wood.visible = leaf.visible = leaf.count > 0;
    }
  }
  // Mid-October in northern Indiana: many trees still green or just turning, with gold, orange and a few reds
  const AUTUMN = [[0.265, 0.40, 0.155], [0.235, 0.46, 0.175], [0.185, 0.52, 0.20], [0.145, 0.62, 0.24], [0.118, 0.70, 0.27], [0.092, 0.72, 0.26], [0.062, 0.72, 0.23], [0.025, 0.64, 0.18]];
  const ODDS = [0.42, 0.66, 0.76, 0.83, 0.89, 0.94, 0.98, 1];
  function setSeason(season) {
    const c = new THREE.Color();
    for (let i = 0; i < N; i++) {
      const h = ((i * 2654435761) >>> 0) / 4294967296, j = ((i * 37) % 11) / 11 - 0.5, l = ((i * 13) % 9) / 9 - 0.5;
      if (kind[i] === 2) c.setHSL(0.30 + j * 0.05, 0.34, 0.13 + l * 0.03);
      else if (season === 'autumn') { const [H, S, L] = AUTUMN[ODDS.findIndex(o => h <= o)]; c.setHSL(H + j * 0.022, S, L + l * 0.05); }
      else c.setHSL(0.245 + j * 0.05, 0.50, 0.165 + l * 0.05);
      c.toArray(cols, i * 3);
    }
    update(last.clone(), true);
  }
  return { group, update, setSeason };
}

// Real grass blades on the lawn around the camera, planted tile by tile and only where isLawn says so.
export function makeGrass({ isLawn, lowPower }) {
  const TILE = 5, R = lowPower ? 15 : 27, PER = lowPower ? 220 : 430, rnd = seeded(31);
  const pos = [], nor = [], col = [];
  for (let b = 0; b < 5; b++) {
    const a = rnd() * 6.283, h = 0.065 + rnd() * 0.055, w = 0.0065 + rnd() * 0.004, lean = 0.02 + rnd() * 0.05, ox = (rnd() - 0.5) * 0.13, oz = (rnd() - 0.5) * 0.13, c = Math.cos(a), s = Math.sin(a);
    const P = (x, y, z) => [ox + x * c - z * s, y, oz + x * s + z * c];
    const A = P(-w, 0, 0), B = P(w, 0, 0), C = P(-w * 0.7, h * 0.55, lean * 0.35), D = P(w * 0.7, h * 0.55, lean * 0.35), T = P(0, h, lean);
    for (const p of [A, B, D, A, D, C, C, D, T]) { pos.push(...p); nor.push(-s * 0.25, 0.95, c * 0.25); const k = 0.50 + 0.62 * p[1] / 0.1; col.push(k, k, k * 0.92); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.8, envMapIntensity: 0.7 });
  const uEye = { value: new THREE.Vector3() };
  mat.onBeforeCompile = sh => {
    sh.uniforms.uEye = uEye;
    sh.vertexShader = 'uniform vec3 uEye;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 root = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz;
      transformed *= 1. - smoothstep(${(R * 0.55).toFixed(1)}, ${(R * 0.97).toFixed(1)}, distance(root.xz, uEye.xz));`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace(/normal \*= faceDirection;/g, ''));
  };
  const span = Math.ceil(R / TILE), SLOTS = (span * 2 + 2) ** 2;
  const mesh = new THREE.InstancedMesh(geo, mat, SLOTS * PER);
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(SLOTS * PER * 3), 3);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
  mesh.receiveShadow = true; mesh.castShadow = false; mesh.frustumCulled = false; mesh.visible = false; mesh.count = 0;
  const cache = new Map(), c = new THREE.Color(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3();
  function plant(i, j) {
    const r = seeded(Math.abs(i * 73856093 ^ j * 19349663) % 2147483646 + 1), M = [], C = [];
    for (let k = 0; k < PER; k++) {
      const x = (i + r()) * TILE, y = (j + r()) * TILE, a = r(), b = r(), d = r(), f = r();
      if (!isLawn(x, y)) continue;
      const sc = 0.75 + b * 0.7; q.setFromEuler(e.set((d - 0.5) * 0.3, a * 6.283, (f - 0.5) * 0.3));
      m4.compose(V(x, 0.045, -y), q, s.set(sc * 1.25, sc, sc * 1.25)); M.push(...m4.elements);
      c.setHSL(0.235 + (d - 0.5) * 0.05, 0.46 + f * 0.12, 0.20 + b * 0.07); if (a > 0.94) c.setHSL(0.14, 0.42, 0.34); // the odd dry blade
      C.push(c.r, c.g, c.b);
    }
    return { M: new Float32Array(M), C: new Float32Array(C) };
  }
  let ci = 1e9, cj = 1e9;
  return {
    mesh,
    update(cam, show) {
      mesh.visible = show && cam.y < 13; if (!mesh.visible) return;
      uEye.value.copy(cam);
      const i0 = Math.floor(cam.x / TILE), j0 = Math.floor(-cam.z / TILE);
      if (i0 === ci && j0 === cj) return; ci = i0; cj = j0;
      let n = 0;
      for (let i = i0 - span; i <= i0 + span; i++) for (let j = j0 - span; j <= j0 + span; j++) {
        if (Math.hypot(i - i0, j - j0) > span + 0.7) continue;
        const key = i + ',' + j; let t = cache.get(key); if (!t) cache.set(key, t = plant(i, j));
        mesh.instanceMatrix.array.set(t.M, n * 16); mesh.instanceColor.array.set(t.C, n * 3); n += t.M.length / 16;
      }
      if (cache.size > 900) cache.clear();
      mesh.count = n; mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    },
  };
}
