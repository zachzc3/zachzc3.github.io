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

export function makeFallenLeaves(D, isInsideBuilding, atlas) {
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

  // each leaf shows one of the 16 scanned maple leaves, slightly curled
  const g = new THREE.PlaneGeometry(1, 1, 2, 2); g.rotateX(-Math.PI / 2);
  { const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getX(i) || p.getZ(i)) p.setY(i, 0.10 + 0.08 * ((i * 7) % 3)); g.computeVertexNormals(); }
  const cell = new Float32Array(pts.length * 2); for (let i = 0; i < pts.length; i++) { const k = (i * 11) % 16; cell[i * 2] = (k % 4) / 4; cell[i * 2 + 1] = (k >> 2) / 4; }
  g.setAttribute('aCell', new THREE.InstancedBufferAttribute(cell, 2));
  const mat = new THREE.MeshStandardMaterial({ map: atlas, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -1 });
  mat.onBeforeCompile = sh => { sh.vertexShader = 'attribute vec2 aCell;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = vMapUv * .25 + aCell;'); };
  const mesh = new THREE.InstancedMesh(g, mat, pts.length);
  mesh.receiveShadow = true;

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), c = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
  pts.forEach(([x, y, z, rot, sc], i) => {
    q.setFromAxisAngle(up, rot);
    m.compose(new THREE.Vector3(x, z, -y), q, s.setScalar(sc * 0.8));
    mesh.setMatrixAt(i, m);
    c.setScalar(0.62 + (i % 7) * 0.06);
    mesh.setColorAt(i, c);
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return mesh;
}
