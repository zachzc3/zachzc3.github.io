import * as THREE from 'three';
import { mergeGeometries } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/utils/BufferGeometryUtils.js';

function seeded(seed) {
  let s = seed | 0 || 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makeCanvasTex(w, h, draw, { repeat = [1, 1], srgb = true } = {}) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = 8;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeGrassTextures() {
  const rnd = seeded(4011);
  const map = makeCanvasTex(512, 512, (c, w, h) => {
    c.fillStyle = '#5c7f3b';
    c.fillRect(0, 0, w, h);
    // soft organic patches
    for (let i = 0; i < 160; i++) {
      const x = rnd() * w, y = rnd() * h, r = 18 + rnd() * 52;
      const g = c.createRadialGradient(x, y, 2, x, y, r);
      const warm = rnd() < 0.35;
      g.addColorStop(0, warm ? 'rgba(132,148,62,0.22)' : (rnd() < 0.5 ? 'rgba(72,110,44,0.22)' : 'rgba(108,142,64,0.2)'));
      g.addColorStop(1, 'rgba(92,127,59,0)');
      for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
        c.fillStyle = g;
        c.beginPath(); c.arc(x + ox, y + oy, r, 0, Math.PI * 2); c.fill();
      }
    }
    // fine grass blade strokes
    for (let i = 0; i < 6500; i++) {
      const x = rnd() * w, y = rnd() * h;
      const len = 3 + rnd() * 7;
      const ang = -Math.PI / 2 + (rnd() - 0.5) * 1.1;
      const tone = rnd();
      c.strokeStyle = tone < 0.3 ? 'rgba(62,92,36,0.45)' : tone < 0.72 ? 'rgba(102,138,58,0.42)' : 'rgba(154,158,76,0.34)';
      c.lineWidth = 0.8 + rnd() * 0.9;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      c.stroke();
    }
  });
  const bumpMap = makeCanvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#808080';
    c.fillRect(0, 0, w, h);
    const r2 = seeded(4099);
    for (let i = 0; i < 4200; i++) {
      const v = Math.floor(85 + r2() * 90);
      c.fillStyle = `rgb(${v},${v},${v})`;
      c.fillRect(r2() * w, r2() * h, 1 + r2() * 2, 2 + r2() * 4);
    }
  }, { srgb: false });
  return { map, bumpMap };
}

export function makeConcreteTextures() {
  const rnd = seeded(5101);
  const map = makeCanvasTex(512, 512, (c, w, h) => {
    c.fillStyle = '#cec8ba';
    c.fillRect(0, 0, w, h);
    // weathered tonal variation
    for (let i = 0; i < 90; i++) {
      const x = rnd() * w, y = rnd() * h, r = 24 + rnd() * 70;
      const g = c.createRadialGradient(x, y, 2, x, y, r);
      g.addColorStop(0, rnd() < 0.5 ? 'rgba(165,156,140,0.16)' : 'rgba(226,220,208,0.16)');
      g.addColorStop(1, 'rgba(206,200,186,0)');
      c.fillStyle = g;
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    }
    // mineral aggregate speckles
    for (let i = 0; i < 5500; i++) {
      const v = Math.floor(155 + rnd() * 75);
      c.fillStyle = `rgba(${v},${v - 3},${v - 10},0.35)`;
      c.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 1.6, 1 + rnd() * 1.6);
    }
    // sidewalk expansion joint seams (2x2 slab grid)
    c.strokeStyle = 'rgba(92,86,76,0.52)';
    c.lineWidth = 3;
    for (const p of [0, 256]) {
      c.beginPath(); c.moveTo(0, p); c.lineTo(w, p); c.stroke();
      c.beginPath(); c.moveTo(p, 0); c.lineTo(p, h); c.stroke();
    }
    c.strokeStyle = 'rgba(244,240,232,0.35)';
    c.lineWidth = 1.5;
    for (const p of [3, 259]) {
      c.beginPath(); c.moveTo(0, p); c.lineTo(w, p); c.stroke();
      c.beginPath(); c.moveTo(p, 0); c.lineTo(p, h); c.stroke();
    }
  });
  const bumpMap = makeCanvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#909090';
    c.fillRect(0, 0, w, h);
    const r2 = seeded(5177);
    for (let i = 0; i < 3200; i++) {
      const v = Math.floor(110 + r2() * 60);
      c.fillStyle = `rgb(${v},${v},${v})`;
      c.fillRect(r2() * w, r2() * h, 1.5, 1.5);
    }
    c.strokeStyle = '#202020';
    c.lineWidth = 2.5;
    for (const p of [0, 128]) {
      c.beginPath(); c.moveTo(0, p); c.lineTo(w, p); c.stroke();
      c.beginPath(); c.moveTo(p, 0); c.lineTo(p, h); c.stroke();
    }
  }, { srgb: false });
  return { map, bumpMap };
}

export function makeAsphaltTextures() {
  const rnd = seeded(6029);
  const map = makeCanvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#4c5057';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 4800; i++) {
      const v = Math.floor(55 + rnd() * 56);
      c.fillStyle = `rgba(${v},${v + 2},${v + 5},0.45)`;
      c.fillRect(rnd() * w, rnd() * h, 1.4, 1.4);
    }
  });
  return { map };
}

export function makeBarkTextures() {
  const rnd = seeded(7103);
  const map = makeCanvasTex(256, 512, (c, w, h) => {
    c.fillStyle = '#4a3a2d';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 180; i++) {
      const x = rnd() * w;
      const rw = 2 + rnd() * 8;
      c.fillStyle = rnd() < 0.45 ? 'rgba(34,25,18,0.55)' : 'rgba(98,80,64,0.35)';
      c.fillRect(x, 0, rw, h);
    }
    for (let i = 0; i < 1400; i++) {
      const x = rnd() * w, y = rnd() * h;
      c.fillStyle = rnd() < 0.5 ? 'rgba(26,18,12,0.45)' : 'rgba(116,96,76,0.3)';
      c.fillRect(x, y, 1 + rnd() * 3, 8 + rnd() * 28);
    }
  });
  const bumpMap = makeCanvasTex(128, 256, (c, w, h) => {
    c.fillStyle = '#7c7c7c';
    c.fillRect(0, 0, w, h);
    const r2 = seeded(7129);
    for (let i = 0; i < 420; i++) {
      const v = Math.floor(35 + r2() * 170);
      c.fillStyle = `rgb(${v},${v},${v})`;
      c.fillRect(r2() * w, r2() * h, 1 + r2() * 3, 14 + r2() * 44);
    }
  }, { srgb: false });
  return { map, bumpMap };
}

export function makeGoldDomeTextures() {
  const map = makeCanvasTex(512, 512, (c, w, h) => {
    const grd = c.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#f5d26a');
    grd.addColorStop(0.5, '#e2b13a');
    grd.addColorStop(1, '#c7921e');
    c.fillStyle = grd;
    c.fillRect(0, 0, w, h);
    // subtle diamond / standing-seam gold leaf tile pattern
    const step = 32;
    c.strokeStyle = 'rgba(135,92,12,0.38)';
    c.lineWidth = 1.4;
    for (let y = -step; y <= h + step; y += step) {
      for (let x = -step; x <= w + step; x += step) {
        c.beginPath();
        c.moveTo(x, y + step / 2);
        c.lineTo(x + step / 2, y);
        c.lineTo(x + step, y + step / 2);
        c.lineTo(x + step / 2, y + step);
        c.closePath();
        c.stroke();
      }
    }
    // vertical ribs
    c.strokeStyle = 'rgba(255,238,175,0.42)';
    c.lineWidth = 2;
    for (let x = 0; x < w; x += 32) {
      c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke();
    }
  }, { repeat: [3, 2] });
  const bumpMap = makeCanvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#909090';
    c.fillRect(0, 0, w, h);
    const step = 16;
    c.strokeStyle = '#383838';
    c.lineWidth = 1.2;
    for (let y = -step; y <= h + step; y += step) {
      for (let x = -step; x <= w + step; x += step) {
        c.beginPath();
        c.moveTo(x, y + step / 2);
        c.lineTo(x + step / 2, y);
        c.lineTo(x + step, y + step / 2);
        c.lineTo(x + step / 2, y + step);
        c.closePath();
        c.stroke();
      }
    }
    c.strokeStyle = '#e5e5e5';
    c.lineWidth = 1.8;
    for (let x = 0; x < w; x += 16) {
      c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke();
    }
  }, { repeat: [3, 2], srgb: false });
  return { map, bumpMap };
}

export function makeSlateRoofTextures() {
  const rnd = seeded(8111);
  const map = makeCanvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#47505a';
    c.fillRect(0, 0, w, h);
    const rh = 16, rw = 24;
    for (let row = 0; row < h / rh; row++) {
      const off = (row % 2) * (rw / 2);
      for (let col = -1; col <= w / rw + 1; col++) {
        const v = Math.floor(62 + rnd() * 28);
        c.fillStyle = `rgb(${v},${v + 7},${v + 15})`;
        c.fillRect(col * rw + off + 1, row * rh + 1, rw - 2, rh - 2);
      }
    }
  }, { repeat: [4, 4] });
  return { map };
}

export function makeWoodSlatTexture() {
  const rnd = seeded(8821);
  const map = makeCanvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#9a6134';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) {
      const y = rnd() * h;
      c.fillStyle = rnd() < 0.5 ? 'rgba(72,40,18,0.22)' : 'rgba(188,128,74,0.2)';
      c.fillRect(0, y, w, 1 + rnd() * 4);
    }
  });
  return { map };
}

export function makeCloudDome() {
  const uniforms = {
    uSunDir: { value: new THREE.Vector3(0.5, 0.3, 0.5).normalize() },
    uSunColor: { value: new THREE.Color(0xffcfa0) },
    uSkyColor: { value: new THREE.Color(0x9ab8d9) },
    uNight: { value: 0.0 },
    uTime: { value: 0.0 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    fog: false,
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyColor;
      uniform float uNight;
      uniform float uTime;
      varying vec3 vDir;

      float hash(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.5);
        return fract(p.x * p.y);
      }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      float fbm(vec2 p) {
        float v = 0.0, a = 0.5;
        mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 5; i++) {
          v += a * noise(p);
          p = m * p * 2.03 + vec2(1.7, 9.2);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vDir);
        if (d.y < 0.03) discard;
        vec2 uv = d.xz / (d.y + 0.16) * 0.95 + vec2(uTime * 0.004, uTime * 0.0018);
        float c = fbm(uv);
        float c2 = fbm(uv * 2.1 - vec2(uTime * 0.006, 0.0));
        float density = smoothstep(0.47, 0.78, c * 0.72 + c2 * 0.28);
        float horizonFade = smoothstep(0.04, 0.24, d.y);
        float alpha = density * horizonFade * mix(0.68, 0.28, uNight);
        if (alpha < 0.01) discard;

        float sunDot = max(0.0, dot(d, normalize(uSunDir)));
        vec3 baseCol = mix(vec3(0.86, 0.89, 0.94), uSkyColor * 1.05, 0.35);
        vec3 warmCol = mix(uSunColor, vec3(1.0, 0.82, 0.68), 0.35);
        float rim = pow(sunDot, 3.0) * 0.65 + pow(sunDot, 16.0) * 0.55;
        vec3 shade = mix(baseCol * 0.82, baseCol * 1.06, smoothstep(0.45, 0.85, c));
        vec3 col = mix(shade, warmCol * 1.18, clamp(rim + (1.0 - uSunDir.y) * 0.42, 0.0, 0.85));
        col = mix(col, vec3(0.18, 0.2, 0.34), uNight * 0.75);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(12500, 32, 18), mat);
  mesh.renderOrder = -1;
  return { mesh, uniforms };
}

function addVertexColorAO(geo, yMin, yMax) {
  const pos = geo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const fy = Math.max(0, Math.min(1, (y - yMin) / Math.max(0.01, yMax - yMin)));
    const r = Math.hypot(x, z);
    const shade = 0.66 + 0.34 * fy + Math.min(0.14, r * 0.025);
    col[i * 3] = shade;
    col[i * 3 + 1] = shade;
    col[i * 3 + 2] = shade * 0.96;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

// Leaf cluster with transparent gaps: light grey leaves so each tree's season colour tints them.
// The centre is solid on purpose (crown cores sample it).
export function makeLeafTexture() {
  const rnd = seeded(5150);
  const tex = makeCanvasTex(256, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.2);
    g.addColorStop(0, '#c9c9c9'); g.addColorStop(1, 'rgba(190,190,190,0)');
    c.fillStyle = g; c.beginPath(); c.arc(w / 2, h / 2, w * 0.2, 0, Math.PI * 2); c.fill();
    for (let i = 0; i < 520; i++) {
      const a = rnd() * Math.PI * 2, rr = Math.pow(rnd(), 0.62) * w * 0.47;
      const x = w / 2 + Math.cos(a) * rr, y = h / 2 + Math.sin(a) * rr;
      const L = 7 + rnd() * 7, W = L * (0.42 + rnd() * 0.2);
      const v = Math.round(168 + rnd() * 87);
      c.save(); c.translate(x, y); c.rotate(rnd() * Math.PI * 2);
      c.fillStyle = `rgb(${v},${v},${Math.round(v * 0.94)})`;
      c.beginPath(); c.ellipse(0, 0, L, W, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = `rgba(90,90,80,0.35)`; c.lineWidth = 0.8;
      c.beginPath(); c.moveTo(-L, 0); c.lineTo(L, 0); c.stroke();
      c.restore();
    }
  });
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

export function makeTreeGeometries() {
  // Branching trunk with 4 upward limbs
  const tParts = [];
  const mainT = new THREE.CylinderGeometry(0.28, 0.54, 5.4, 7);
  mainT.translate(0, 2.7, 0);
  tParts.push(mainT.toNonIndexed());
  const branches = [
    [0.0, 4.2, 0.0, 0.14, 0.24, 3.2, 0.52, 0.3],
    [0.0, 4.4, 0.0, 0.13, 0.22, 3.0, -0.48, 2.1],
    [0.0, 4.6, 0.0, 0.12, 0.21, 2.8, 0.45, 4.2],
    [0.0, 3.8, 0.0, 0.11, 0.18, 2.5, 0.62, 5.3],
  ];
  for (const [bx, by, bz, r1, r2, len, tilt, yaw] of branches) {
    const bg = new THREE.CylinderGeometry(r1, r2, len, 5);
    bg.translate(0, len / 2, 0);
    bg.rotateZ(tilt);
    bg.rotateY(yaw);
    bg.translate(bx, by, bz);
    tParts.push(bg.toNonIndexed());
  }
  const trunkGeo = mergeGeometries(tParts);

  // Deciduous crown: each lobe is a small dark core (so you can't see through the middle)
  // wrapped in leaf cards cut out by the leaf texture. Normals point away from the crown centre,
  // so the whole crown lights like one soft volume instead of flat cards.
  const lobes = [
    [0.0, 9.2, 0.0, 4.0, 1.05],
    [2.3, 7.6, 1.2, 3.0, 0.92],
    [-2.2, 7.8, -1.3, 3.1, 0.95],
    [-1.4, 8.2, 2.1, 2.7, 0.9],
    [1.6, 8.4, -2.0, 2.6, 0.92],
    [0.3, 11.4, -0.3, 2.8, 1.02],
    [2.6, 9.5, -0.5, 2.1, 0.88],
    [-2.4, 9.7, 0.7, 2.2, 0.9],
  ];
  const rnd = seeded(7717);
  const C = new THREE.Vector3(0, 9.0, 0);
  const sphereNormals = (g, k) => {
    const p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(), fn = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.set(p.getX(i), p.getY(i), p.getZ(i)).sub(C).normalize();
      fn.set(n.getX(i), n.getY(i), n.getZ(i));
      v.lerp(fn, 1 - k).normalize();
      n.setXYZ(i, v.x, v.y, v.z);
    }
  };
  const dParts = [];
  for (const [x, y, z, r, sy] of lobes) {
    const core = new THREE.IcosahedronGeometry(r * 0.66, 0);
    core.scale(1.0, sy, 1.0); core.translate(x, y, z);
    const ci = core.toNonIndexed();
    const cuv = new Float32Array(ci.attributes.position.count * 2).fill(0.5); // centre of the leaf texture is solid
    ci.setAttribute('uv', new THREE.BufferAttribute(cuv, 2));
    sphereNormals(ci, 0.6);
    dParts.push(ci);
    for (let k = 0; k < 7; k++) {
      const s = r * (1.55 + rnd() * 0.5);
      const card = new THREE.PlaneGeometry(s, s * sy);
      card.rotateX((rnd() - 0.5) * 1.4);
      card.rotateY(rnd() * Math.PI);
      card.rotateZ((rnd() - 0.5) * 0.6);
      card.translate(x + (rnd() - 0.5) * r * 0.9, y + (rnd() - 0.5) * r * 0.7, z + (rnd() - 0.5) * r * 0.9);
      const ni = card.toNonIndexed();
      sphereNormals(ni, 0.85);
      dParts.push(ni);
    }
  }
  const decidGeo = addVertexColorAO(mergeGeometries(dParts), 4.8, 14.0);

  // 4-tier evergreen pine/spruce
  const tiers = [
    [3.6, 5.0, 4.8],
    [3.0, 4.8, 7.5],
    [2.3, 4.4, 10.0],
    [1.5, 3.8, 12.2],
  ];
  const cParts = tiers.map(([r, h, y]) => {
    const g = new THREE.ConeGeometry(r, h, 8);
    g.translate(0, y, 0);
    const ni = g.toNonIndexed();
    if (ni.attributes.uv) ni.deleteAttribute('uv');
    return ni;
  });
  const conifGeo = addVertexColorAO(mergeGeometries(cParts), 2.5, 14.2);

  return { trunkGeo, decidGeo, conifGeo };
}

export function applyTreeSeasonColors(crowns, cones, decidCount, conifCount, season) {
  const c = new THREE.Color();
  const autumnPalette = [
    [0.115, 0.84, 0.46], // bright golden yellow
    [0.085, 0.86, 0.45], // warm amber
    [0.055, 0.82, 0.42], // burnt orange
    [0.022, 0.74, 0.36], // crimson maple
    [0.145, 0.65, 0.38], // golden olive
    [0.245, 0.46, 0.25], // deep autumn oak green
    [0.275, 0.42, 0.21], // forest green
  ];
  for (let i = 0; i < decidCount; i++) {
    if (season === 'autumn') {
      const h = (i * 2654435761 >>> 0) % 100;
      // ~72% autumn golds/oranges/reds, ~28% deep greens for contrast like Notre Dame fall
      const pick = h < 22 ? 0 : h < 40 ? 1 : h < 56 ? 2 : h < 68 ? 3 : h < 78 ? 4 : h < 90 ? 5 : 6;
      const [hue, sat, lig] = autumnPalette[pick];
      c.setHSL(
        hue + (((i * 37) % 11) - 5) * 0.004,
        sat + (((i * 19) % 9) - 4) * 0.015,
        lig + (((i * 13) % 9) - 4) * 0.016
      );
    } else {
      c.setHSL(0.24 + ((i * 37) % 10) / 210, 0.47, 0.22 + ((i * 13) % 10) / 88);
    }
    crowns.setColorAt(i, c);
  }
  for (let i = 0; i < conifCount; i++) {
    c.setHSL(0.34 + ((i * 31) % 10) / 260, season === 'autumn' ? 0.36 : 0.4, 0.14 + ((i * 17) % 8) / 110);
    cones.setColorAt(i, c);
  }
  if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
  if (cones.instanceColor) cones.instanceColor.needsUpdate = true;
}

export function makeFallenLeaves(D, isInsideBuilding) {
  const rnd = seeded(9413);
  const pts = [];
  // Dense fallen leaves along God Quad sidewalks & surrounding quads
  for (const l of D.lines.foot) {
    const p = l.p;
    for (let i = 1; i < p.length; i++) {
      const [x1, y1] = p[i - 1], [x2, y2] = p[i];
      const mx = (x1 + x2) * 0.5, my = (y1 + y2) * 0.5;
      const inGodQuad = mx > -115 && mx < 115 && my > -275 && my < 35;
      const inCore = mx > -280 && mx < 320 && my > -450 && my < 180;
      if (!inCore) continue;
      const len = Math.hypot(x2 - x1, y2 - y1);
      const count = Math.min(28, Math.floor(len * (inGodQuad ? 1.55 : 0.35)));
      for (let k = 0; k < count; k++) {
        const t = rnd();
        const spread = (rnd() - 0.5) * (inGodQuad ? 4.8 : 3.2);
        const nx = -(y2 - y1) / (len || 1), ny = (x2 - x1) / (len || 1);
        const lx = x1 + (x2 - x1) * t + nx * spread;
        const ly = y1 + (y2 - y1) * t + ny * spread;
        if (isInsideBuilding(lx, ly)) continue;
        const onPath = Math.abs(spread) < 1.35;
        pts.push([lx, ly, onPath ? 0.215 : 0.115, rnd() * Math.PI * 2, 0.16 + rnd() * 0.22]);
        if (pts.length >= 6200) break;
      }
      if (pts.length >= 6200) break;
    }
    if (pts.length >= 6200) break;
  }
  // Extra cluster on God Quad lawns
  for (let i = 0; i < 1400 && pts.length < 7600; i++) {
    const lx = -90 + rnd() * 190;
    const ly = -260 + rnd() * 235;
    if (isInsideBuilding(lx, ly)) continue;
    pts.push([lx, ly, 0.11, rnd() * Math.PI * 2, 0.18 + rnd() * 0.24]);
  }

  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, -0.5);
  leafShape.quadraticCurveTo(0.45, -0.1, 0.32, 0.32);
  leafShape.quadraticCurveTo(0, 0.65, -0.32, 0.32);
  leafShape.quadraticCurveTo(-0.45, -0.1, 0, -0.5);
  const g = new THREE.ShapeGeometry(leafShape);
  g.rotateX(-Math.PI / 2);

  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.85,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const mesh = new THREE.InstancedMesh(g, mat, pts.length);
  mesh.receiveShadow = true;

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), c = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
  const leafColors = [0xe8b52d, 0xd97a22, 0xc94f1c, 0xa82820, 0xb8762d, 0xd49b34, 0x8d5224];
  pts.forEach(([x, y, z, rot, sc], i) => {
    q.setFromAxisAngle(up, rot);
    m.compose(new THREE.Vector3(x, z, -y), q, s.set(sc, 1, sc * (0.85 + (i % 5) * 0.08)));
    mesh.setMatrixAt(i, m);
    c.setHex(leafColors[i % leafColors.length]);
    c.offsetHSL(0, 0, ((i % 7) - 3) * 0.02);
    mesh.setColorAt(i, c);
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return mesh;
}
