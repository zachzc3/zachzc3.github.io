import * as THREE from 'three';
import { mergeGeometries } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/utils/BufferGeometryUtils.js';

function normGeo(g) {
  const ni = g.index ? g.toNonIndexed() : g;
  if (!ni.attributes.normal) ni.computeVertexNormals();
  for (const k of Object.keys(ni.attributes)) {
    if (k !== 'position' && k !== 'normal' && k !== 'uv') ni.deleteAttribute(k);
  }
  if (!ni.attributes.uv) {
    const n = ni.attributes.position.count;
    ni.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  }
  return ni;
}

// Compute principal axis and oriented bounding box of a 2D polygon [[x,y],...]
function orientedBBox(poly) {
  let bestAngle = 0, bestArea = Infinity, best = null;
  const n = poly.length;
  // test edge directions (unique mod PI/2)
  for (let i = 0; i < n; i++) {
    const [x1, y1] = poly[i], [x2, y2] = poly[(i + 1) % n];
    const len = Math.hypot(x2 - x1, y2 - y1);
    if (len < 3) continue;
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const c = Math.cos(-ang), s = Math.sin(-ang);
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    for (const [x, y] of poly) {
      const rx = x * c - y * s, ry = x * s + y * c;
      if (rx < minX) minX = rx;
      if (rx > maxX) maxX = rx;
      if (ry < minY) minY = ry;
      if (ry > maxY) maxY = ry;
    }
    const area = (maxX - minX) * (maxY - minY);
    if (area < bestArea) {
      bestArea = area;
      bestAngle = ang;
      const cxR = (minX + maxX) * 0.5, cyR = (minY + maxY) * 0.5;
      const ic = Math.cos(ang), is = Math.sin(ang);
      best = {
        cx: cxR * ic - cyR * is,
        cy: cxR * is + cyR * ic,
        w: maxX - minX,
        d: maxY - minY,
        ang,
      };
    }
  }
  return best;
}

// Hipped roof BufferGeometry centered at (0,0,0) with base w x d and ridge height h
// height of a building's measured roof at a point
function deckAt(b, x, y) { let z = 24; for (const [rings, p] of b._faces || []) { const a = rings[0]; let c = false; for (let i = 0, j = a.length - 2; i < a.length; j = i, i += 2) if ((a[i + 1] > y) !== (a[j + 1] > y) && x < (a[j] - a[i]) * (y - a[i + 1]) / (a[j + 1] - a[i + 1]) + a[i]) c = !c; if (c) z = p[0] * x + p[1] * y + p[2]; } return z; }
function makeHippedRoofGeo(w, d, h) {
  const hw = w * 0.5, hd = d * 0.5;
  const ridgeAlongX = w >= d;
  const rHalf = Math.max(0.4, (ridgeAlongX ? w - d : d - w) * 0.5);
  const p = [
    [-hw, 0, -hd], // 0: NW
    [hw, 0, -hd],  // 1: NE
    [hw, 0, hd],   // 2: SE
    [-hw, 0, hd],  // 3: SW
  ];
  const r1 = ridgeAlongX ? [-rHalf, h, 0] : [0, h, -rHalf];
  const r2 = ridgeAlongX ? [rHalf, h, 0] : [0, h, rHalf];

  const pos = [], uvs = [];
  const tri = (a, b, c) => {
    pos.push(...a, ...b, ...c);
    uvs.push(a[0] * 0.12, a[2] * 0.12 + a[1] * 0.12, b[0] * 0.12, b[2] * 0.12 + b[1] * 0.12, c[0] * 0.12, c[2] * 0.12 + c[1] * 0.12);
  };
  if (ridgeAlongX) {
    // north slope (0, r1, r2, 1)
    tri(p[0], r1, p[1]); tri(p[1], r1, r2);
    // south slope (2, r2, r1, 3)
    tri(p[2], r2, p[3]); tri(p[3], r2, r1);
    // west hip (3, r1, 0)
    tri(p[3], r1, p[0]);
    // east hip (1, r2, 2)
    tri(p[1], r2, p[2]);
  } else {
    // west slope (0, 3, r2, r1)
    tri(p[0], p[3], r1); tri(p[3], r2, r1);
    // east slope (2, 1, r1, r2)
    tri(p[2], p[1], r2); tri(p[1], r1, r2);
    // north hip (1, 0, r1)
    tri(p[1], p[0], r1);
    // south hip (3, 2, r2)
    tri(p[3], p[2], r2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.computeVertexNormals();
  return g;
}

export function buildLandmarksAndProps({ scene, D, B, byName, textures, slate, stone, extras, isInsideBuilding }) {
  const { goldTex, woodTex } = textures;

  const gold = new THREE.MeshStandardMaterial({
    color: 0xf0c24b,
    map: goldTex.map,
    bumpMap: goldTex.bumpMap,
    bumpScale: 0.14,
    metalness: 0.9,
    roughness: 0.2,
    envMapIntensity: 1.45,
    emissive: 0x453000,
    emissiveIntensity: 0.22,
  });
  const goldSolid = new THREE.MeshStandardMaterial({
    color: 0xf4c958,
    metalness: 0.92,
    roughness: 0.18,
    envMapIntensity: 1.5,
    emissive: 0x4a3300,
    emissiveIntensity: 0.26,
  });
  const stoneTrim = new THREE.MeshStandardMaterial({ color: 0xc4b798, roughness: 0.82 });
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x3a2618, roughness: 0.72 });
  const darkGlass = new THREE.MeshStandardMaterial({ color: 0x1a2634, roughness: 0.14, metalness: 0.25, envMapIntensity: 0.9 });
  const warmGlass = new THREE.MeshStandardMaterial({ color: 0x3b352a, roughness: 0.2, emissive: 0xffb85c, emissiveIntensity: 0.15 });
  const bronze = new THREE.MeshStandardMaterial({ color: 0x4a554c, roughness: 0.48, metalness: 0.68, envMapIntensity: 0.8 });
  const granite = new THREE.MeshStandardMaterial({ color: 0x8d8a84, roughness: 0.8 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1f2429, roughness: 0.45, metalness: 0.72 });
  const benchWood = new THREE.MeshStandardMaterial({ color: 0xa89078, map: woodTex.map, roughness: 0.68 });
  const padConcrete = new THREE.MeshStandardMaterial({ color: 0x9a948a, roughness: 0.94 });
  const lampGlobeMat = new THREE.MeshStandardMaterial({
    color: 0xfff5dc,
    roughness: 0.2,
    emissive: 0xffc66e,
    emissiveIntensity: 0.55,
  });
  const rose = document.createElement('canvas'); rose.width = rose.height = 512;
  { const c = rose.getContext('2d'), glass = ['#27406f', '#7a2530', '#b98a35', '#2f5d55', '#47315f'];
    c.fillStyle = '#9d917a'; c.fillRect(0, 0, 512, 512); c.translate(256, 256);
    const pane = (r, a, w, h, col) => { c.save(); c.rotate(a); c.beginPath(); c.ellipse(0, -r, w, h, 0, 0, 7); c.fillStyle = col; c.fill(); c.lineWidth = 3; c.strokeStyle = '#2b2721'; c.stroke(); c.beginPath(); c.moveTo(0, -r - h); c.lineTo(0, -r + h); c.moveTo(-w, -r); c.lineTo(w, -r); c.lineWidth = 2; c.stroke(); c.restore(); };
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; pane(128, a, 24, 62, glass[i % 2]); pane(212, a + Math.PI / 12, 29, 29, glass[2 + i % 3]); }
    pane(0, 0, 50, 50, glass[2]); }
  const roseTex = new THREE.CanvasTexture(rose); roseTex.colorSpace = THREE.SRGBColorSpace; roseTex.anisotropy = 8;
  const roseWindowMat = new THREE.MeshStandardMaterial({
    map: roseTex, emissiveMap: roseTex,
    roughness: 0.25,
    metalness: 0,
    emissive: 0xffc890,
    emissiveIntensity: 0.25,
  });
  const candleGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffe4a0,
    emissive: 0xff9b28,
    emissiveIntensity: 1.8,
    roughness: 0.3,
  });

  let bayGlassRef = null;
  const nightMaterials = [warmGlass, lampGlobeMat, roseWindowMat];
  let extraYear = 0;

  const reg = (obj, yr = extraYear) => {
    obj.traverse(o => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
    });
    obj.userData.yr = yr;
    scene.add(obj);
    extras.push(obj);
    return obj;
  };

  // =========================================================================
  // 1. MAIN BUILDING & GOLDEN DOME (Hero upgrade)
  // =========================================================================
  const MB = byName('Main Building');
  if (MB) {
    extraYear = MB.yr;
    const top = MB.h; // 24m
    const mbTilt = 0.045;
    const mbGroup = new THREE.Group();

    // Body, roofs, decks and dormers come from the survey (measured.js). Here: porch, steps, skylights, turrets and the dome.
    const at = (x, y, z = 0) => [x, z, -y];
    const box = (m, w, h, d, x, y, z, rot = 0) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(...at(x, y, z + h / 2)); q.rotation.y = rot; mbGroup.add(q); return q; };
    // front steps and the low covered porch across the entrance
    for (let s = 0; s < 14; s++) box(stoneTrim, 5.4, 0.235 * (s + 1), 0.42, 2.3, -39.4 + s * 0.36, 0, mbTilt);
    for (const sx of [-1, 1]) { box(stone, 0.7, 3.9, 5.4, 2.3 + sx * 3.1, -37, 0, mbTilt); box(stoneTrim, 0.9, 0.25, 5.6, 2.3 + sx * 3.1, -37, 3.9, mbTilt); }
    box(stone, 16.4, 3.3, 3.8, 2.2, -32.7, 0, mbTilt); box(stoneTrim, 16.8, 0.3, 4.1, 2.2, -32.7, 3.2, mbTilt);
    for (const cx of [-7.4, -5.2, -3.1, 3.1, 5.2, 7.4]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 4.3, 12), stoneTrim); c.position.set(...at(2.2 + cx, -34.2 + cx * 0.045, 5.6)); mbGroup.add(c); box(stoneTrim, 0.8, 0.35, 0.8, 2.2 + cx, -34.2 + cx * 0.045, 7.6, mbTilt); }
    for (const cx of [-6.3, 6.3]) box(stoneTrim, 2.6, 0.9, 0.25, 2.2 + cx, -34.2, 3.5, mbTilt);
    box(stoneTrim, 17, 0.75, 4.5, 2.2, -32.6, 7.9, mbTilt); box(slate, 16.6, 0.35, 4.2, 2.2, -32.6, 8.65, mbTilt);
    box(stoneTrim, 4.2, 4.3, 0.4, 2.2, -30.9, 3.5, mbTilt); box(darkWood, 3.2, 3.4, 0.5, 2.2, -31, 3.5, mbTilt);
    const bayGlass = new THREE.MeshStandardMaterial({ color: 0x272d33, roughness: 0.15, metalness: 0.3, emissive: 0xffc46b, emissiveIntensity: 0 }); bayGlassRef = bayGlass;
    // tall centre bay above the porch: arched windows, string courses and a gable
    {
      const c = new THREE.Group(); c.position.set(2.4, 0, 30.1); c.rotation.y = mbTilt; mbGroup.add(c);
      const put = (m, g, x, y, z) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; c.add(q); };
      put(stone, new THREE.BoxGeometry(16.2, 12.6, 2.2), 0, 14.6, -0.4);
      for (const [y, h] of [[12.7, 0.3], [16.7, 0.3], [20.6, 0.75]]) put(stoneTrim, new THREE.BoxGeometry(16.6, h, 2.6), 0, y, -0.4);
      for (const s of [-1, 1]) put(stoneTrim, new THREE.BoxGeometry(0.7, 11.6, 2.5), s * 7.9, 14.8, -0.4);
      const arch = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, 0, Math.PI, false); s.closePath(); return s; };
      for (const y of [9.6, 13.4, 17.4]) for (const x of [-6.1, -3.5, 0, 3.5, 6.1]) {
        const w = x ? 1.3 : 2.2, h = 2.7, o = arch(w + 0.5, h + 0.3); o.holes.push(new THREE.Path(arch(w, h).getPoints(10)));
        put(stoneTrim, new THREE.ExtrudeGeometry(o, { depth: 0.2, bevelEnabled: false }), x, y, 0.7); put(bayGlass, new THREE.ShapeGeometry(arch(w, h), 10), x, y, 0.76);
        put(stoneTrim, new THREE.BoxGeometry(0.1, h - 0.2, 0.08), x, y + h / 2 - 0.1, 0.8); put(stoneTrim, new THREE.BoxGeometry(w, 0.1, 0.08), x, y + h * 0.5, 0.8); put(stoneTrim, new THREE.BoxGeometry(w + 0.8, 0.2, 0.35), x, y - 0.1, 0.85);
      }
      const gb = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-4, 0), new THREE.Vector2(4, 0), new THREE.Vector2(0, 4.6)]), { depth: 7, bevelEnabled: false }); gb.translate(0, 0, -6.4); put(stone, gb, 0, 20.9, 0);
      for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(6.6, 0.3, 7.6); g.rotateZ(-s * Math.atan2(4.6, 4)); put(slate, g, s * 2.1, 23.35, -2.8); const t = new THREE.BoxGeometry(6.6, 0.42, 0.4); t.rotateZ(-s * Math.atan2(4.6, 4)); put(stoneTrim, t, s * 2.1, 23.33, 0.95); }
      put(stoneTrim, new THREE.ExtrudeGeometry(arch(1.9, 2.5), { depth: 0.15, bevelEnabled: false }), 0, 21.2, 0.6); put(darkGlass, new THREE.ShapeGeometry(arch(1.3, 2.1), 10), 0, 21.35, 0.78);
    }
    // glass skylights on the decks (positions read off the aerial photo)
    const teal = new THREE.MeshStandardMaterial({ color: 0x2f8f9c, roughness: 0.12, metalness: 0.35, emissive: 0x0d4650, emissiveIntensity: 0.4 });
    for (const [px, py, w, d] of [[333, 500, 7, 3.6], [900, 477, 7, 3.6], [620, 600, 3.6, 3.6], [610, 360, 3.6, 3.6], [487, 487, 2.9, 1.9], [743, 477, 2.9, 1.9]]) {
      const x = (px / 8 - 75 - 0.974) / 0.99837, y = (65 - py / 8 + 0.779) / 1.00333, sh = new THREE.CylinderGeometry(0.001, Math.SQRT1_2, 1, 4, 1); sh.rotateY(Math.PI / 4);
      const zt = deckAt(MB, x, y); box(stoneTrim, w + 0.5, 0.5, d + 0.5, x, y, zt - 0.1, mbTilt); const g = new THREE.Mesh(sh, teal); g.scale.set(w, 1.3, d); g.rotation.y = mbTilt; g.position.set(...at(x, y, zt + 1.05)); mbGroup.add(g);
    }
    // the pair of slim stair turrets in the front inner corners
    for (const [px, py] of [[455, 556], [783, 540]]) {
      const x = (px / 8 - 75 - 0.974) / 0.99837, y = (65 - py / 8 + 0.779) / 1.00333;
      box(stone, 3.6, 27, 3.6, x, y, 0, mbTilt); box(stoneTrim, 4.1, 0.5, 4.1, x, y, 26.8, mbTilt);
      for (const a of [0, 1, 2, 3]) { const w = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.6, 0.2), darkGlass); w.position.set(x + Math.sin(a * Math.PI / 2 + mbTilt) * 1.78, 24.4, -y + Math.cos(a * Math.PI / 2 + mbTilt) * 1.78); w.rotation.y = a * Math.PI / 2 + mbTilt; mbGroup.add(w); }
      const sp = new THREE.Mesh(new THREE.ConeGeometry(2.9, 6.2, 4).rotateY(Math.PI / 4), slate); sp.rotation.y = mbTilt; sp.position.set(x, 30.4, -y); mbGroup.add(sp);
      const f = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.1, 1.8, 6), stoneTrim); f.position.set(x, 34.2, -y); mbGroup.add(f);
    }
    // square stone base under the drum, with its balustrade and corner urns
    box(stone, 15.6, 9.6, 15.6, 0.45, 5, 20.4, mbTilt); box(stoneTrim, 16.5, 0.7, 16.5, 0.45, 5, 29.6, mbTilt); box(stoneTrim, 16, 0.4, 16, 0.45, 5, 24.6, mbTilt);
    for (let k = -7; k <= 7; k++) for (const s of [-1, 1]) { const u = k * 1.08; for (const [ex, ey] of [[u, s * 7.7], [s * 7.7, u]]) box(stoneTrim, 0.34, 1, 0.34, 0.45 + ex + ey * 0.045, 5 + ey - ex * 0.045 * -1, 30.3, mbTilt); }
    for (const s of [-1, 1]) { box(stoneTrim, 15.8, 0.25, 0.5, 0.45, 5 + s * 7.7, 31.2, mbTilt); box(stoneTrim, 0.5, 0.25, 15.8, 0.45 + s * 7.7, 5, 31.2, mbTilt); for (const t of [-1, 1]) { box(stoneTrim, 1.3, 2.2, 1.3, 0.45 + s * 7.5, 5 + t * 7.5, 30.3, mbTilt); const o = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), stoneTrim); o.position.set(...at(0.45 + s * 7.5, 5 + t * 7.5, 32.9)); mbGroup.add(o); } }

    // --- Iconic Golden Dome + Pilastered Drum + Lantern Cupola + Mary Statue
    const dx = 0.45, dz = -5; // centre, width and height from the laser scan: drum to 41 m, statue to 61 m
    const dg = new THREE.Group();
    dg.position.set(dx, 29.2, dz); dg.scale.set(0.76, 0.985, 0.76); dg.rotation.y = mbTilt;
    // Eight copper-clad bays, recessed arched lights and paired pilasters.
    const bronze = new THREE.MeshStandardMaterial({color:0x695244,roughness:.56,metalness:.24});
    const trim = new THREE.MeshStandardMaterial({color:0xad8970,roughness:.48,metalness:.28});
    const batches = new Map();
    function detail(mat, geo, x, y, z, angle=0) {
      geo.translate(x,y,z).rotateY(angle);
      if (!batches.has(mat)) batches.set(mat, []);
      batches.get(mat).push(normGeo(geo));
    }
    function oct(mat,r,h,y) {
      detail(mat,new THREE.CylinderGeometry(r,r,h,8,1,false,Math.PI/8),0,y,0);
    }
    oct(bronze,10.1,12,6);
    for(const [y,r,h] of [[5.4,10.7,.55],[5.9,10.4,.26],[11.8,10.65,.52],[12.3,10.4,.24]]) oct(trim,r,h,y);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      const box=(m,x,y,z,w,h,d)=>detail(m,new THREE.BoxGeometry(w,h,d),x,y,z,a);
      box(darkGlass,0,7.75,9.36,3.4,3.3,.16);
      detail(darkGlass,new THREE.CircleGeometry(1.7,32,0,Math.PI),0,9.4,9.46,a);
      detail(trim,new THREE.TorusGeometry(1.77,.13,6,28,Math.PI),0,9.4,9.54,a);
      for(const x of [-3.48,-2.97,2.97,3.48]){
        box(trim,x,6.3,9.44,.32,10.6,.46);
        for(const y of [6.3,11.32]) box(trim,x,y,9.52,.49,.32,.61);
      }
      for(const x of [-1.73,-.58,.58,1.73]) box(trim,x,7.77,9.53,.12,3.36,.14);
      for(const y of [7.94,9.4]) box(trim,0,y,9.54,3.5,.12,.14);
      for(let j=1;j<6;j++){
        const b=j*Math.PI/6;
        detail(trim,new THREE.BoxGeometry(1.7,.085,.12).rotateZ(b),.85*Math.cos(b),9.4+.85*Math.sin(b),9.55,a);
      }
      for(const s of [-1,1]) detail(bronze,new THREE.BoxGeometry(4.25,.27,.52).rotateZ(-s*.27),s*2,12.7,9.56,a);
    }
    // Curved sheet metal with a distinct crease at each of the eight hips.
    gold.color.set(0xfff4da); gold.roughness=.29; gold.metalness=.73;
    gold.emissive.set(0x945500); gold.emissiveIntensity=.34;
    const shell = new THREE.SphereGeometry(9.64,8,28,Math.PI/8,Math.PI*2,.21,Math.PI/2-.21);
    shell.scale(1,1.12,1);
    const panels = shell.toNonIndexed();
    const normals=panels.attributes.normal;
    for(let j=0;j<normals.count;j++){
      const a=(Math.floor(j/6)%8+1)*Math.PI/4;
      const u=normals.getY(j), r=Math.sqrt(Math.max(0,1-u*u));
      normals.setXYZ(j,-Math.cos(a)*r,u,Math.sin(a)*r);
    }
    detail(gold,panels,0,12.36,0);
    oct(bronze,2.52,.44,23);
    oct(bronze,2.02,1.9,24);
    for(const y of [23.5,24.2,24.9]) oct(trim,2.17,.14,y);
    oct(goldSolid,1.68,.48,25.16);
    for(const [material,parts] of batches) dg.add(new THREE.Mesh(mergeGeometries(parts),material));
    // Sculpted Golden Statue of Mary atop the Dome (facing South toward God Quad)
    const mary = new THREE.Group();
    mary.position.y = 25.4;
    const mPed = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.2, 1.3, 12), goldSolid);
    mPed.position.y = 0.65; mary.add(mPed);
    const mRobe = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.05, 4.2, 12), goldSolid);
    mRobe.position.y = 3.4; mary.add(mRobe);
    const mTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.56, 1.4, 10), goldSolid);
    mTorso.position.y = 5.9; mary.add(mTorso);
    const mHead = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 10), goldSolid);
    mHead.position.y = 7.05; mary.add(mHead);
    // Outstretched welcoming arms
    for (const s of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.9, 8), goldSolid);
      arm.position.set(s * 0.95, 5.4, 0.25);
      arm.rotation.z = s * 0.52;
      arm.rotation.x = 0.2;
      mary.add(arm);
    }
    // The veil falls from the head to the shoulders, above a pleated mantle.
    const veil=new THREE.Mesh(new THREE.SphereGeometry(.56,16,12),goldSolid);
    veil.scale.set(1.12,1.64,.91); veil.position.set(0,6.72,-.24); mary.add(veil);
    const folds=[];
    for(let i=0;i<14;i++){
      const angle=i*Math.PI/7;
      folds.push(normGeo(new THREE.CylinderGeometry(.07,.17,4.35,6)
        .rotateX(-.105).translate(0,3.5,.78).rotateY(angle)));
    }
    mary.add(new THREE.Mesh(mergeGeometries(folds),goldSolid));
    // Halo / crown ring behind head
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.08, 8, 20), goldSolid);
    halo.position.set(0, 7.25, -0.15);
    mary.add(halo);
    dg.add(mary);

    mbGroup.add(dg);
    reg(mbGroup, MB.yr);
  }

  // =========================================================================
  // 2. BASILICA OF THE SACRED HEART (Hero Gothic upgrade)
  // =========================================================================
  const BAS = byName('Basilica of the Sacred Heart');
  if (BAS) {
    extraYear = BAS.yr;
    const bg = new THREE.Group();
    const tx = -60.3, ty = -77.4, w = 8.4, basH = 20;

    // Belfry tower shaft + Gothic louvered arches + 4 corner pinnacles + spire
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(w, 22, w), stone);
    shaft.position.set(tx, basH + 11, -ty); bg.add(shaft);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      // Corner buttress strips
      const but = new THREE.Mesh(new THREE.BoxGeometry(1.1, 21.5, 1.1), stoneTrim);
      but.position.set(tx + sx * (w * 0.5), basH + 10.75, -ty + sz * (w * 0.5));
      bg.add(but);
      // 4 Gothic corner pinnacles at spire base
      const pinBase = new THREE.Mesh(new THREE.BoxGeometry(1.3, 3.2, 1.3), stoneTrim);
      pinBase.position.set(tx + sx * (w * 0.48), basH + 23.6, -ty + sz * (w * 0.48));
      bg.add(pinBase);
      const pinTop = new THREE.Mesh(new THREE.ConeGeometry(0.85, 5.2, 4), stoneTrim);
      pinTop.rotation.y = Math.PI / 4;
      pinTop.position.set(tx + sx * (w * 0.48), basH + 27.8, -ty + sz * (w * 0.48));
      bg.add(pinTop);
    }
    // Belfry dark arched louvers on all 4 sides
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const louver = new THREE.Mesh(new THREE.BoxGeometry(3.2, 8.5, 0.5), darkGlass);
      louver.position.set(tx + Math.sin(a) * (w * 0.51), basH + 15.5, -ty + Math.cos(a) * (w * 0.51));
      louver.rotation.y = a;
      bg.add(louver);
      for (let k = 0; k < 13; k++) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.1, 0.55), darkWood);
        slat.position.set(tx + Math.sin(a) * (w * 0.53), basH + 11.7 + k * 0.63, -ty + Math.cos(a) * (w * 0.53)); slat.rotation.set(0.5, a, 0, 'YXZ'); bg.add(slat);
      }
    }
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 1.0, 1.3, w + 1.0), stoneTrim);
    cornice.position.set(tx, basH + 22.2, -ty); bg.add(cornice);
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.32, w * 0.6, 29, 8), slate);
    spire.position.set(tx, basH + 37.2, -ty); bg.add(spire);
    // Gold cross atop spire
    const cV = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 3.6, 6), goldSolid);
    cV.position.set(tx, basH + 53.3, -ty); bg.add(cV);
    const cH = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.28, 0.28), goldSolid);
    cH.position.set(tx, basH + 54.1, -ty); bg.add(cH);

    // Gabled slate roofs: nave (N-S) + transept (E-W)
    const gable = (gw, rise, len) => {
      const sh = new THREE.Shape([new THREE.Vector2(-gw / 2, 0), new THREE.Vector2(gw / 2, 0), new THREE.Vector2(0, rise)]);
      const g = new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false });
      g.translate(0, 0, -len / 2);
      return g;
    };
    // tall pointed windows with stone surrounds, and a stepped buttress between each pair, along the surveyed walls
    const lancet = (w, h, r) => { const q = new THREE.Shape(); q.moveTo(-w / 2, 0); q.lineTo(w / 2, 0); q.lineTo(w / 2, h - r); q.quadraticCurveTo(w / 2, h - r * 0.35, 0, h); q.quadraticCurveTo(-w / 2, h - r * 0.35, -w / 2, h - r); q.closePath(); return q; };
    const stained = new THREE.MeshStandardMaterial({ color: 0x25304a, roughness: 0.18, metalness: 0.4 }), parts = { a: [], b: [], c: [] };
    for (const [x0, y0, x1, y1, , , za, zb] of BAS._walls || []) {
      const L = Math.hypot(x1 - x0, y1 - y0), eave = Math.min(za, zb); if (L < 2.6 || eave < 5) continue;
      const n = Math.max(1, Math.round(L / 4.6)), ux = (x1 - x0) / L, uy = (y1 - y0) / L, nx = uy, ny = -ux, rot = Math.atan2(uy, ux), h = Math.min(9.5, eave * 0.62), w = Math.min(1.7, L / n * 0.42), base = Math.max(1.6, eave * 0.18);
      const put = (g, k, u, z, d) => { g.rotateY(rot); g.translate(x0 + ux * u + nx * d, z, -(y0 + uy * u + ny * d)); parts[k].push(normGeo(g)); };
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) * L / n, o = lancet(w + 0.7, h + 0.5, w * 1.1); o.holes.push(new THREE.Path(lancet(w, h, w).getPoints(8)));
        put(new THREE.ExtrudeGeometry(o, { depth: 0.25, bevelEnabled: false }), 'a', u, base, 0.02); put(new THREE.ShapeGeometry(lancet(w, h, w), 8), 'b', u, base, 0.14); put(new THREE.BoxGeometry(0.12, h * 0.8, 0.14), 'a', u, base + h * 0.4, 0.16);
      }
      if (L > 6) for (let i = 0; i <= n; i++) { const u = Math.min(L - 0.5, Math.max(0.5, i * L / n)); put(new THREE.BoxGeometry(0.95, eave * 0.55, 1.3), 'c', u, eave * 0.275, 0.55); put(new THREE.BoxGeometry(0.8, eave * 0.36, 0.8), 'c', u, eave * 0.7, 0.3); put(new THREE.BoxGeometry(1.1, 0.25, 1.5), 'a', u, eave * 0.56, 0.6); put(new THREE.BoxGeometry(0.95, 0.25, 1.0), 'a', u, eave * 0.89, 0.34); }
    }
    for (const [k, m] of [['a', stoneTrim], ['b', stained], ['c', stone]]) if (parts[k].length) { const q = new THREE.Mesh(mergeGeometries(parts[k]), m); q.castShadow = q.receiveShadow = true; bg.add(q); }

    // Stained-glass rose window on south facade facing God Quad approach
    const roseRing = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.4, 10, 24), stoneTrim);
    roseRing.position.set(-60.3, 14.5, 81.2); bg.add(roseRing);
    const roseDisc = new THREE.Mesh(new THREE.CircleGeometry(3.2, 24), roseWindowMat);
    roseDisc.position.set(-60.3, 14.5, 81.25); bg.add(roseDisc);

    // East Portal / WWI Memorial Door ("GOD · COUNTRY · NOTRE DAME") facing God Quad (+X)
    const eastDoor = new THREE.Group();
    eastDoor.position.set(-43.6, 0, 43.0);
    eastDoor.rotation.y = Math.PI / 2;
    const edFrame = new THREE.Mesh(new THREE.BoxGeometry(6.2, 7.6, 1.4), stoneTrim);
    edFrame.position.y = 3.8; eastDoor.add(edFrame);
    const edGable = new THREE.Mesh(gable(6.8, 3.0, 1.5), stoneTrim);
    edGable.position.y = 7.6; eastDoor.add(edGable);
    const edLeaf = new THREE.Mesh(new THREE.BoxGeometry(3.8, 4.8, 1.6), darkWood);
    edLeaf.position.y = 2.4; eastDoor.add(edLeaf);
    bg.add(eastDoor);

    reg(bg, BAS.yr);
  }

  // =========================================================================
  // 3. PITCHED / HIPPED SLATE ROOFS FOR GOD QUAD & CLASSIC COLLEGIATE HALLS
  // =========================================================================
  const pitchedNames = [
    'Washington Hall', 'Sorin Hall', 'Walsh Hall', 'LaFortune Student Center',
    'Crowley Hall of Music', 'Corby Hall', "Saint Edward's Hall",
    'Zahm Hall', 'Cavanaugh Hall', 'Hurley Hall', 'Presbytery',
  ];
  for (const name of pitchedNames) {
    const b = byName(name);
    if (!b || !b.o || b.o.length < 4 || b._roof || b._meas) continue; // _roof: already roofed from roofs.json
    const ob = orientedBBox(b.o);
    if (!ob) continue;
    const rise = Math.min(5.6, Math.max(2.6, Math.min(ob.w, ob.d) * 0.22));
    const g = new THREE.Group();
    const roof = new THREE.Mesh(makeHippedRoofGeo(ob.w * 0.94, ob.d * 0.94, rise), slate);
    g.add(roof);
    const eave = new THREE.Mesh(new THREE.BoxGeometry(ob.w * 0.97, 0.55, ob.d * 0.97), stoneTrim);
    eave.position.y = -0.15;
    g.add(eave);
    // Data (x,y) -> Three (x, -y); rotation around Y by +ang maps +X toward (cos(ang), -sin(ang)) = +data(cos, sin)
    g.position.set(ob.cx, b.h, -ob.cy);
    g.rotation.y = ob.ang;
    reg(g, b.yr || 0);
  }

  // =========================================================================
  // 4. GOD QUAD STATUES & THE GROTTO
  // =========================================================================
  // Sacred Heart of Jesus Statue — exact center circle of God Quad (x=7.6, y=-134.4)
  {
    const sg = new THREE.Group();
    sg.position.set(7.6, 0.1, 134.4);
    const curb = new THREE.Mesh(new THREE.CylinderGeometry(6.3, 6.5, 0.35, 28), stoneTrim);
    curb.position.y = 0.18; sg.add(curb);
    const flowerBed = new THREE.Mesh(new THREE.CylinderGeometry(5.8, 5.9, 0.42, 24), new THREE.MeshStandardMaterial({ color: 0x3a4a26, roughness: 0.95 }));
    flowerBed.position.y = 0.22; sg.add(flowerBed);
    // Stepped granite pedestal
    const p1 = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.9, 0.45, 8), granite);
    p1.position.y = 0.6; sg.add(p1);
    const p2 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.6, 2.2), granite);
    p2.position.y = 2.1; sg.add(p2);
    const pCap = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.35, 2.5), stoneTrim);
    pCap.position.y = 3.55; sg.add(pCap);
    // Bronze inscription plaque
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.7, 0.12), bronze);
    plaque.position.set(0, 2.1, 1.12); sg.add(plaque);
    // Bronze statue of Christ with outstretched arms (facing south +Z)
    const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.58, 2.4, 10), bronze);
    robe.position.y = 4.9; sg.add(robe);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), bronze);
    head.position.y = 6.38; sg.add(head);
    for (const s of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 1.25, 8), bronze);
      arm.position.set(s * 0.66, 5.55, 0.18);
      arm.rotation.z = s * 0.78;
      arm.rotation.x = 0.22;
      sg.add(arm);
    }
    reg(sg, 1893);
  }

  // Father Edward Sorin Statue — south circle of God Quad (x=12.4, y=-259.1)
  {
    const fg = new THREE.Group();
    fg.position.set(12.4, 0.1, 259.1);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(5.4, 5.6, 0.35, 28), stoneTrim);
    base.position.y = 0.18; fg.add(base);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.5, 2.3), granite);
    plinth.position.y = 1.6; fg.add(plinth);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.32, 2.6), stoneTrim);
    cap.position.y = 2.95; fg.add(cap);
    const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.56, 2.35, 10), bronze);
    robe.position.y = 4.25; fg.add(robe);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 10, 8), bronze);
    head.position.y = 5.68; fg.add(head);
    reg(fg, 1906);
  }

  // The Grotto of Our Lady of Lourdes (x=-116.1, y=2.8)
  {
    const gg = new THREE.Group();
    gg.position.set(-116.1, 0, -2.8);
    gg.rotation.y = 0.55;
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x7c766b, roughness: 0.96, flatShading: true });
    // Fieldstone arch boulders
    const boulders = [
      [-3.6, 1.8, 0, 2.2], [-2.8, 4.0, -0.3, 2.0], [-1.0, 5.4, -0.5, 2.1],
      [1.2, 5.3, -0.4, 2.0], [3.0, 3.8, -0.2, 2.0], [3.7, 1.7, 0.1, 2.1],
      [0, 3.2, -2.4, 3.0], [-2.2, 2.2, -2.0, 2.2], [2.2, 2.2, -2.0, 2.2],
    ];
    for (const [bx, by, bz, br] of boulders) {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(br, 1), rockMat);
      m.position.set(bx, by, bz);
      m.scale.set(1.15, 0.92, 0.88);
      gg.add(m);
    }
    // Upper niche statue of Mary
    const gMary = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 1.4, 10), stoneTrim);
    gMary.position.set(1.7, 3.7, 0.2); gg.add(gMary);
    // Warm glowing candle racks
    for (let r = -1; r <= 1; r++) {
      const rack = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.75, 0.55), ironMat);
      rack.position.set(r * 1.9, 0.38, 1.1); gg.add(rack);
      const candles = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.28, 0.42), candleGlowMat);
      candles.position.set(r * 1.9, 0.9, 1.1); gg.add(candles);
    }
    reg(gg, 1896);
  }

  // =========================================================================
  // 5. INSTANCED STREET PROPS: PARK BENCHES & CLASSIC CAMPUS LAMPPOSTS
  // =========================================================================
  // Collect candidate placements along God Quad & adjacent footpaths
  const benchSlots = [];
  const lampSlots = [];
  const nearAny = (list, x, y, minD) => {
    for (const o of list) if (Math.hypot(o.x - x, o.y - y) < minD) return true;
    return false;
  };
  // first spot beside the path that is grass, not paving
  const verge = (px, py, nx, ny, side, d0) => { for (const d of [d0, d0 + 0.8, d0 + 1.6, d0 + 2.6, d0 + 3.8]) for (const s of [side, -side]) { const x = px + nx * s * d, y = py + ny * s * d; if (!D.paved(x, y)) return [x, y, s]; } return null; };
  for (const l of D.lines.foot) {
    const p = l.p;
    for (let i = 1; i < p.length; i++) {
      const [x1, y1] = p[i - 1], [x2, y2] = p[i];
      const len = Math.hypot(x2 - x1, y2 - y1);
      if (len < 8) continue;
      const dx = (x2 - x1) / len, dy = (y2 - y1) / len;
      const nx = -dy, ny = dx; // perpendicular in data coords
      // Walk along segment
      for (let d = 5; d < len - 4; d += 12) {
        const px = x1 + dx * d, py = y1 + dy * d;
        const inGodQuad = px > -115 && px < 115 && py > -275 && py < 35;
        const inCore = px > -260 && px < 320 && py > -420 && py < 140;
        if (!inCore) continue;

        // Place benches along God Quad paths
        if (inGodQuad && benchSlots.length < 44) {
          const at = verge(px, py, nx, ny, (benchSlots.length % 2 === 0) ? 1 : -1, 2.25); if (!at) continue;
          const [bx, by, side] = at;
          if (!isInsideBuilding(bx, by) && !nearAny(benchSlots, bx, by, 14)) {
            // Face the footpath: vector toward path is (-nx*side, -ny*side) in data -> (-nx*side, +ny*side) in Three XZ
            const fx = -nx * side, fz = ny * side;
            benchSlots.push({ x: bx, y: by, rot: Math.atan2(fx, fz) });
          }
        }
        // Place lampposts across God Quad & core quads
        const lampStep = inGodQuad ? 17 : 24;
        if (lampSlots.length < 420) {
          const at = verge(px, py, nx, ny, (lampSlots.length % 2 === 0) ? -1 : 1, 2.0); if (!at) continue;
          const [lx, ly] = at;
          if (!isInsideBuilding(lx, ly) && !nearAny(lampSlots, lx, ly, lampStep) && !nearAny(benchSlots, lx, ly, 3.5)) {
            lampSlots.push({ x: lx, y: ly });
          }
        }
      }
    }
  }

  // --- Instanced Notre Dame Park Benches (wood slats + black cast-iron frame + concrete pad)
  let benchMeshes = [];
  if (benchSlots.length) {
    const padG = normGeo(new THREE.BoxGeometry(2.5, 0.14, 1.25));
    padG.translate(0, 0.07, 0);

    const frameParts = [];
    for (const sx of [-0.9, 0.9]) {
      const fLeg = new THREE.BoxGeometry(0.09, 0.46, 0.09); fLeg.translate(sx, 0.34, 0.24); frameParts.push(normGeo(fLeg));
      const bLeg = new THREE.BoxGeometry(0.09, 0.92, 0.09); bLeg.translate(sx, 0.56, -0.26); frameParts.push(normGeo(bLeg));
      const seatBar = new THREE.BoxGeometry(0.08, 0.08, 0.58); seatBar.translate(sx, 0.52, -0.01); frameParts.push(normGeo(seatBar));
      const arm = new THREE.BoxGeometry(0.09, 0.07, 0.54); arm.translate(sx, 0.76, 0.01); frameParts.push(normGeo(arm));
      const armPost = new THREE.BoxGeometry(0.07, 0.25, 0.07); armPost.translate(sx, 0.63, 0.24); frameParts.push(normGeo(armPost));
    }
    const frameG = mergeGeometries(frameParts);

    const slatParts = [];
    for (const sz of [0.22, 0.06, -0.1]) {
      const s = new THREE.BoxGeometry(2.1, 0.055, 0.12); s.translate(0, 0.56, sz); slatParts.push(normGeo(s));
    }
    for (let i = 0; i < 3; i++) {
      const s = new THREE.BoxGeometry(2.1, 0.11, 0.05);
      s.rotateX(-0.16);
      s.translate(0, 0.72 + i * 0.14, -0.24 - i * 0.024);
      slatParts.push(normGeo(s));
    }
    const slatG = mergeGeometries(slatParts);

    const padM = new THREE.InstancedMesh(padG, padConcrete, benchSlots.length);
    const frmM = new THREE.InstancedMesh(frameG, ironMat, benchSlots.length);
    const woodM = new THREE.InstancedMesh(slatG, benchWood, benchSlots.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sv = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
    benchSlots.forEach((b, i) => {
      q.setFromAxisAngle(up, b.rot);
      m.compose(new THREE.Vector3(b.x, 0.12, -b.y), q, sv);
      padM.setMatrixAt(i, m); frmM.setMatrixAt(i, m); woodM.setMatrixAt(i, m);
    });
    for (const im of [padM, frmM, woodM]) {
      im.castShadow = true; im.receiveShadow = true;
      scene.add(im);
      benchMeshes.push(im);
    }
  }

  // --- Instanced Classic Campus Lampposts (black fluted poles + warm glowing globes)
  let lampMeshes = [], poolMat = null;
  if (lampSlots.length) {
    const pParts = [];
    const plinth = new THREE.CylinderGeometry(0.18, 0.26, 0.65, 8); plinth.translate(0, 0.32, 0); pParts.push(normGeo(plinth));
    const pole = new THREE.CylinderGeometry(0.065, 0.11, 3.25, 8); pole.translate(0, 2.25, 0); pParts.push(normGeo(pole));
    const collar = new THREE.CylinderGeometry(0.22, 0.11, 0.22, 8); collar.translate(0, 3.9, 0); pParts.push(normGeo(collar));
    const cap = new THREE.ConeGeometry(0.26, 0.28, 8); cap.translate(0, 4.55, 0); pParts.push(normGeo(cap));
    const poleG = mergeGeometries(pParts);

    const globeG = new THREE.SphereGeometry(0.22, 12, 10);
    globeG.translate(0, 4.22, 0);

    const poleM = new THREE.InstancedMesh(poleG, ironMat, lampSlots.length);
    const globeM = new THREE.InstancedMesh(globeG, lampGlobeMat, lampSlots.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sv = new THREE.Vector3(1, 1, 1);
    lampSlots.forEach((l, i) => {
      m.compose(new THREE.Vector3(l.x, 0.12, -l.y), q, sv);
      poleM.setMatrixAt(i, m);
      globeM.setMatrixAt(i, m);
    });
    poleM.castShadow = true; poleM.receiveShadow = true;
    scene.add(poleM); scene.add(globeM);
    // the warm pool each lamp throws on the ground after dark
    const pc = document.createElement('canvas'); pc.width = pc.height = 128;
    { const c = pc.getContext('2d'), g = c.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(0.25, '#8a8a8a'); g.addColorStop(0.6, '#262626'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }
    poolMat = new THREE.MeshBasicMaterial({ color: 0xffa64d, map: new THREE.CanvasTexture(pc), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const poolG = new THREE.PlaneGeometry(20, 20); poolG.rotateX(-Math.PI / 2); poolG.translate(0, 0.14, 0);
    const poolM = new THREE.InstancedMesh(poolG, poolMat, lampSlots.length); poolM.instanceMatrix = poleM.instanceMatrix; poolM.visible = false; scene.add(poolM);
    poolMat.userData.mesh = poolM;
    lampMeshes = [poleM, globeM];
  }

  return {
    updateLighting(nightFactor, goldenFactor) {
      lampGlobeMat.emissiveIntensity = 0.25 + goldenFactor * 0.9 + nightFactor * 3.4;
      if (poolMat) { poolMat.opacity = nightFactor * 0.62; poolMat.userData.mesh.visible = nightFactor > 0.02; }
      warmGlass.emissiveIntensity = 0.1 + goldenFactor * 0.35 + nightFactor * 1.4;
      if (bayGlassRef) bayGlassRef.emissiveIntensity = nightFactor * 0.9;
      roseWindowMat.emissiveIntensity = 0.15 + goldenFactor * 0.4 + nightFactor * 1.3;
      gold.emissiveIntensity = 0.16 + goldenFactor * 0.22;
      goldSolid.emissiveIntensity = 0.2 + goldenFactor * 0.24;
    },
    setPropsVisible(vis) {
      for (const m of [...benchMeshes, ...lampMeshes]) m.visible = vis;
    },
  };
}
