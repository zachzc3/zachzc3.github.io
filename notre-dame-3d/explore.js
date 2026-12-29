import * as THREE from 'three';

function insidePoly(x, y, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

// Stylized Notre Dame student avatar + scooter + campus golf cart models
function buildAvatarAndVehicles() {
  const navy = new THREE.MeshStandardMaterial({ color: 0x0c2340, roughness: 0.7 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd4a428, roughness: 0.35, metalness: 0.45 });
  const cream = new THREE.MeshStandardMaterial({ color: 0xf4efe2, roughness: 0.45, metalness: 0.08 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xe3b995, roughness: 0.75 });
  const jeans = new THREE.MeshStandardMaterial({ color: 0x2d4360, roughness: 0.85 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x22262c, roughness: 0.4, metalness: 0.7 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x191b1e, roughness: 0.9 });
  const glass = new THREE.MeshStandardMaterial({ color: 0xbad4ee, roughness: 0.1, metalness: 0.15, transparent: true, opacity: 0.55 });
  const headLightMat = new THREE.MeshStandardMaterial({ color: 0xfff8de, emissive: 0xffe4a0, emissiveIntensity: 1.5, roughness: 0.2 });
  const tailLightMat = new THREE.MeshStandardMaterial({ color: 0xd93025, emissive: 0xd93025, emissiveIntensity: 0.8, roughness: 0.3 });

  // --- Stylized Student Avatar (faces -Z local forward)
  const avatar = new THREE.Group();
  const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.78, 8), jeans);
  legL.position.set(-0.13, 0.39, 0); avatar.add(legL);
  const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.78, 8), jeans);
  legR.position.set(0.13, 0.39, 0); avatar.add(legR);
  // ND Navy hoodie torso with gold chest stripe
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.26), navy);
  torso.position.y = 1.06; avatar.add(torso);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.28), gold);
  stripe.position.y = 1.13; avatar.add(stripe);
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.4, 0.16), darkMetal);
  pack.position.set(0, 1.07, 0.19); avatar.add(pack);
  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.06, 0.54, 8), navy);
  armL.position.set(-0.3, 1.04, 0); avatar.add(armL);
  const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.06, 0.54, 8), navy);
  armR.position.set(0.3, 1.04, 0); avatar.add(armR);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.165, 12, 10), skin);
  head.position.y = 1.52; avatar.add(head);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.172, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), navy);
  cap.position.y = 1.55; avatar.add(cap);
  const brim = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.14), gold);
  brim.position.set(0, 1.56, -0.17); avatar.add(brim);

  // --- Electric Campus Scooter (faces -Z)
  const scooter = new THREE.Group();
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 1.05), navy);
  deck.position.set(0, 0.15, 0); scooter.add(deck);
  const deckTrim = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.025, 0.92), gold);
  deckTrim.position.set(0, 0.18, 0); scooter.add(deckTrim);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.08, 8), darkMetal);
  stem.position.set(0, 0.68, -0.44); stem.rotation.x = 0.14; scooter.add(stem);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.52, 8), darkMetal);
  bar.rotation.z = Math.PI / 2; bar.position.set(0, 1.18, -0.52); scooter.add(bar);
  const sLamp = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.06), headLightMat);
  sLamp.position.set(0, 1.05, -0.54); scooter.add(sLamp);
  for (const wz of [-0.48, 0.48]) {
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.07, 12), rubber);
    wh.rotation.z = Math.PI / 2; wh.position.set(0, 0.13, wz); scooter.add(wh);
  }

  // --- Notre Dame Campus Golf Cart (faces -Z)
  const cart = new THREE.Group();
  // Chassis & body
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.24, 2.55), darkMetal);
  chassis.position.set(0, 0.36, 0); cart.add(chassis);
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.52, 0.88), navy);
  hood.position.set(0, 0.72, -0.82); cart.add(hood);
  const goldBand = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.11, 0.9), gold);
  goldBand.position.set(0, 0.72, -0.82); cart.add(goldBand);
  const rearBody = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.58, 1.02), navy);
  rearBody.position.set(0, 0.76, 0.74); cart.add(rearBody);
  const rearStripe = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.11, 1.04), gold);
  rearStripe.position.set(0, 0.76, 0.74); cart.add(rearStripe);
  // Bench seat & backrest
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.18, 0.56), cream);
  seat.position.set(0, 0.92, 0.24); cart.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.46, 0.15), cream);
  back.position.set(0, 1.24, 0.5); cart.add(back);
  // Steering column & wheel
  const sCol = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.65, 8), darkMetal);
  sCol.position.set(-0.34, 1.08, -0.34); sCol.rotation.x = 0.42; cart.add(sCol);
  const sWhl = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.025, 8, 16), darkMetal);
  sWhl.position.set(-0.34, 1.32, -0.2); sWhl.rotation.x = 0.42; cart.add(sWhl);
  // Roof canopy & 4 struts
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.1, 2.25), cream);
  roof.position.set(0, 1.98, 0.05); cart.add(roof);
  for (const [sx, sz] of [[-0.62, -0.78], [0.62, -0.78], [-0.62, 0.95], [0.62, 0.95]]) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.12, 8), darkMetal);
    strut.position.set(sx, 1.44, sz); cart.add(strut);
  }
  // Windshield
  const ws = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.85, 0.05), glass);
  ws.position.set(0, 1.46, -0.78); ws.rotation.x = 0.12; cart.add(ws);
  // Headlights & taillights
  for (const hx of [-0.46, 0.46]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.06), headLightMat);
    hl.position.set(hx, 0.78, -1.27); cart.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.06), tailLightMat);
    tl.position.set(hx, 0.78, 1.26); cart.add(tl);
  }
  // 4 Wheels
  const cartWheels = [];
  for (const [wx, wz] of [[-0.72, -0.82], [0.72, -0.82], [-0.72, 0.82], [0.72, 0.82]]) {
    const wg = new THREE.Group();
    wg.position.set(wx, 0.28, wz);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 14), rubber);
    tire.rotation.z = Math.PI / 2; wg.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.21, 10), gold);
    rim.rotation.z = Math.PI / 2; wg.add(rim);
    cart.add(wg);
    cartWheels.push(wg);
  }

  for (const g of [avatar, scooter, cart]) {
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  }
  return { avatar, legL, legR, armL, armR, scooter, cart, cartWheels, headLightMat };
}

export function createExplorer({ scene, camera, controls, domElement, B, getYear, onModeChange }) {
  // Spatial grid of building footprints for smooth wall sliding
  const CELL = 25;
  const grid = new Map();
  const cKey = (i, j) => i * 100000 + j;
  for (const b of B) {
    if (!b.o || b.o.length < 3 || b.k !== 'bld') continue;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const [x, y] of b.o) {
      if (x < x0) x0 = x; if (y < y0) y0 = y;
      if (x > x1) x1 = x; if (y > y1) y1 = y;
    }
    const pad = 2.0;
    const rec = { b, bb: [x0 - pad, y0 - pad, x1 + pad, y1 + pad] };
    for (let i = Math.floor((x0 - pad) / CELL); i <= Math.floor((x1 + pad) / CELL); i++) {
      for (let j = Math.floor((y0 - pad) / CELL); j <= Math.floor((y1 + pad) / CELL); j++) {
        const k = cKey(i, j);
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push(rec);
      }
    }
  }

  function hitsBuilding(wx, wz, radius = 1.1) {
    // Convert Three (wx, wz) -> data (x = wx, y = -wz)
    const dx = wx, dy = -wz;
    const yr = getYear();
    const list = grid.get(cKey(Math.floor(dx / CELL), Math.floor(dy / CELL)));
    if (!list) return false;
    for (const { b, bb } of list) {
      if (b.yr && b.yr > yr) continue;
      if (dx < bb[0] || dx > bb[2] || dy < bb[1] || dy > bb[3]) continue;
      if (insidePoly(dx, dy, b.o)) return true;
      // Check slightly expanded ring points for body radius
      if (radius > 0) {
        if (insidePoly(dx + radius, dy, b.o) || insidePoly(dx - radius, dy, b.o) ||
            insidePoly(dx, dy + radius, b.o) || insidePoly(dx, dy - radius, b.o)) return true;
      }
    }
    return false;
  }

  function findClearSpot(wx, wz) {
    if (!hitsBuilding(wx, wz, 1.5)) return [wx, wz];
    for (let r = 4; r <= 60; r += 4) {
      for (let a = 0; a < 16; a++) {
        const ang = (a / 16) * Math.PI * 2;
        const tx = wx + Math.cos(ang) * r, tz = wz + Math.sin(ang) * r;
        if (!hitsBuilding(tx, tz, 1.5)) return [tx, tz];
      }
    }
    return [7.6, 102]; // fallback: God Quad central walkway
  }

  // Player rig & vehicles
  const rig = new THREE.Group();
  rig.visible = false;
  scene.add(rig);

  const models = buildAvatarAndVehicles();
  rig.add(models.avatar, models.scooter, models.cart);

  // Warm headlight beam for scooter / golf cart at golden hour & twilight
  const headSpot = new THREE.PointLight(0xffe1a6, 0, 26, 1.6);
  headSpot.position.set(0, 1.2, -2.4);
  rig.add(headSpot);

  let mode = 'map'; // 'map' | 'walk' | 'scooter' | 'cart' | 'fly'
  let thirdPerson = true;
  let speedMult = 1;
  let pos = new THREE.Vector3(7.6, 0.2, 104); // God Quad walkway looking north at Main Building!
  let yaw = 0; // 0 = facing North (-Z)
  let pitch = 0.06;
  let vel = new THREE.Vector3();
  let walkPhase = 0;
  let steerLean = 0;

  const keys = new Set();
  const touchMove = { fwd: 0, strafe: 0, up: 0 };

  const SPEEDS = {
    walk: 5.8,
    scooter: 12.2,
    cart: 15.0,
    fly: 32.0,
  };

  function syncRigModels() {
    const showSelf = mode !== 'map' && mode !== 'fly' && thirdPerson;
    rig.visible = showSelf;
    models.avatar.visible = showSelf;
    models.scooter.visible = showSelf && mode === 'scooter';
    models.cart.visible = showSelf && mode === 'cart';

    if (mode === 'scooter') {
      models.avatar.position.set(0, 0.16, 0.08);
      models.avatar.scale.set(1, 1, 1);
      models.legL.rotation.x = 0.08; models.legR.rotation.x = -0.08;
      models.armL.rotation.x = -0.68; models.armR.rotation.x = -0.68;
    } else if (mode === 'cart') {
      models.avatar.position.set(-0.34, 0.34, 0.2);
      models.legL.rotation.x = -1.2; models.legR.rotation.x = -1.2;
      models.armL.rotation.x = -0.82; models.armR.rotation.x = -0.82;
    } else {
      models.avatar.position.set(0, 0, 0);
    }
  }

  function setMode(next, opts = {}) {
    if (next === mode && !opts.force) return;
    const prev = mode;
    mode = next;
    vel.set(0, 0, 0);

    if (mode === 'map') {
      controls.enabled = true;
      rig.visible = false;
      // Place OrbitControls target nicely ahead of where we were exploring
      const ahead = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)).multiplyScalar(45);
      controls.target.set(pos.x + ahead.x, 0, pos.z + ahead.z);
      if (camera.position.y < 35) {
        camera.position.set(pos.x - ahead.x * 1.4, Math.max(55, pos.y + 45), pos.z - ahead.z * 1.4);
      }
      controls.update();
    } else {
      controls.enabled = false;
      // Default third-person ON for scooter/cart so vehicles shine, keep user choice otherwise
      if (prev === 'map') {
        thirdPerson = mode === 'scooter' || mode === 'cart' || mode === 'walk';
      }
      if (opts.x !== undefined && opts.y !== undefined) {
        const [cx, cz] = mode === 'fly' ? [opts.x, -opts.y] : findClearSpot(opts.x, -opts.y);
        pos.set(cx, mode === 'fly' ? (opts.h ?? 38) : 0.2, cz);
        yaw = opts.yaw ?? 0;
        pitch = mode === 'fly' ? -0.18 : 0.07;
      } else if (prev === 'map') {
        const camDist = camera.position.distanceTo(controls.target);
        if (mode === 'fly') {
          pos.copy(camera.position);
          const look = controls.target.clone().sub(camera.position).normalize();
          yaw = Math.atan2(-look.x, -look.z);
          pitch = Math.asin(Math.max(-0.9, Math.min(0.9, look.y)));
        } else if (camDist > 260) {
          // Far aerial map view -> drop into iconic God Quad walkway facing Golden Dome!
          pos.set(7.6, 0.2, 102);
          yaw = 0.04; // looking straight north toward Main Building portico & Golden Dome
          pitch = 0.1;
        } else {
          // Already zoomed into a campus spot -> drop right there!
          const [cx, cz] = findClearSpot(controls.target.x, controls.target.z);
          pos.set(cx, 0.2, cz);
          const look = controls.target.clone().sub(camera.position);
          yaw = Math.atan2(-look.x, -look.z);
          pitch = 0.07;
        }
      } else {
        // Switching between explore modes
        if (mode === 'fly') {
          pos.y = Math.max(pos.y + 12, 22);
          pitch = Math.min(pitch, -0.05);
        } else {
          const [cx, cz] = findClearSpot(pos.x, pos.z);
          pos.set(cx, 0.2, cz);
          pitch = Math.max(-0.25, Math.min(0.45, pitch));
        }
      }
      syncRigModels();
    }
    needsRender = true;
    onModeChange?.(mode, { thirdPerson, speedMult });
  }

  function returnToGodQuad() {
    if (mode === 'map') {
      setMode('walk', { x: 7.6, y: -102, yaw: 0.04, force: true });
    } else {
      setMode(mode, { x: 7.6, y: -102, yaw: 0.04, h: 48, force: true });
    }
  }

  function dropAt(x, y, targetYaw = 0) {
    setMode(mode === 'map' || mode === 'fly' ? 'walk' : mode, { x, y, yaw: targetYaw, force: true });
  }

  function toggleThirdPerson() {
    thirdPerson = !thirdPerson;
    syncRigModels();
    needsRender = true;
    onModeChange?.(mode, { thirdPerson, speedMult });
  }

  function toggleSpeed() {
    speedMult = speedMult === 1 ? 2 : 1;
    onModeChange?.(mode, { thirdPerson, speedMult });
  }

  // --- Mouse / Touch look dragging on canvas while in explore modes
  let dragging = false, lastX = 0, lastY = 0, needsRender = true;
  domElement.addEventListener('pointerdown', e => {
    if (mode === 'map') return;
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
  });
  window.addEventListener('pointermove', e => {
    if (!dragging || mode === 'map') return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    yaw -= dx * 0.0046;
    pitch = Math.max(-1.05, Math.min(1.15, pitch - dy * 0.0042));
    needsRender = true;
  });
  window.addEventListener('pointerup', () => { dragging = false; });
  window.addEventListener('pointercancel', () => { dragging = false; });

  // Scroll wheel zooms third-person distance slightly or nudges forward in fly
  domElement.addEventListener('wheel', e => {
    if (mode === 'map') return;
    if (mode === 'fly') {
      const fwd = new THREE.Vector3(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
      pos.addScaledVector(fwd, -Math.sign(e.deltaY) * 6);
      pos.y = Math.max(2.0, Math.min(900, pos.y));
      needsRender = true;
    }
  }, { passive: true });

  // --- Keyboard controls
  function isTyping() {
    const a = document.activeElement;
    return a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.isContentEditable);
  }
  window.addEventListener('keydown', e => {
    if (isTyping()) return;
    const k = e.key.toLowerCase();
    keys.add(k);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k) && mode !== 'map') {
      e.preventDefault();
    }
    if (k === 'g') setMode('walk');
    else if (k === 'r') setMode('scooter');
    else if (k === 'c' && mode !== 'fly') setMode('cart');
    else if (k === 'f') setMode('fly');
    else if (k === 'm') setMode('map');
    else if (k === 'v' && mode !== 'map') toggleThirdPerson();
    else if (k === 'x' && mode !== 'map') toggleSpeed();
    else if (k === 'escape' && mode !== 'map') setMode('map');
  });
  window.addEventListener('keyup', e => { keys.delete(e.key.toLowerCase()); });
  window.addEventListener('blur', () => { keys.clear(); dragging = false; });

  const lookTarget = new THREE.Vector3();

  function update(dt, nightFactor = 0) {
    if (mode === 'map') return false;

    const shift = keys.has('shift') ? 1.85 : 1.0;
    const maxSpd = SPEEDS[mode] * speedMult * shift;

    let fwdIn = touchMove.fwd;
    if (keys.has('w') || keys.has('arrowup')) fwdIn += 1;
    if (keys.has('s') || keys.has('arrowdown')) fwdIn -= 1;

    let sideIn = touchMove.strafe;
    if (keys.has('d') || keys.has('arrowright')) sideIn += 1;
    if (keys.has('a') || keys.has('arrowleft')) sideIn -= 1;

    let upIn = touchMove.up;
    if (mode === 'fly') {
      if (keys.has(' ') || keys.has('e')) upIn += 1;
      if (keys.has('q') || keys.has('c')) upIn -= 1;
    }

    // For scooter & golf cart, A/D smoothly steers yaw when moving (or gently rotates in place)
    let moveX = 0, moveZ = 0, moveY = 0;
    if (mode === 'cart' || mode === 'scooter') {
      const steerRate = mode === 'scooter' ? 2.2 : 1.75;
      const dirSign = fwdIn < -0.1 ? -1 : 1;
      if (Math.abs(sideIn) > 0.05) {
        yaw -= sideIn * steerRate * dt * dirSign;
      }
      steerLean += (sideIn * 0.14 - steerLean) * Math.min(1, dt * 8);
      const fwdX = -Math.sin(yaw), fwdZ = -Math.cos(yaw);
      moveX = fwdX * fwdIn * maxSpd;
      moveZ = fwdZ * fwdIn * maxSpd;
    } else if (mode === 'fly') {
      const fwdX = -Math.sin(yaw) * Math.cos(pitch);
      const fwdY = Math.sin(pitch);
      const fwdZ = -Math.cos(yaw) * Math.cos(pitch);
      const rgtX = Math.cos(yaw), rgtZ = -Math.sin(yaw);
      moveX = (fwdX * fwdIn + rgtX * sideIn) * maxSpd;
      moveZ = (fwdZ * fwdIn + rgtZ * sideIn) * maxSpd;
      moveY = (fwdY * fwdIn + upIn) * maxSpd;
    } else {
      // Walk mode: WASD relative to view yaw
      const fwdX = -Math.sin(yaw), fwdZ = -Math.cos(yaw);
      const rgtX = Math.cos(yaw), rgtZ = -Math.sin(yaw);
      const mag = Math.hypot(fwdIn, sideIn) || 1;
      const fi = fwdIn / (Math.hypot(fwdIn, sideIn) > 1 ? mag : 1);
      const si = sideIn / (Math.hypot(fwdIn, sideIn) > 1 ? mag : 1);
      moveX = (fwdX * fi + rgtX * si) * maxSpd;
      moveZ = (fwdZ * fi + rgtZ * si) * maxSpd;
    }

    // Smooth acceleration / damping
    const accel = mode === 'cart' ? 5.5 : mode === 'scooter' ? 7.5 : 10.5;
    const damp = Math.min(1, dt * accel);
    vel.x += (moveX - vel.x) * damp;
    vel.y += (moveY - vel.y) * damp;
    vel.z += (moveZ - vel.z) * damp;

    // Apply movement with axis-separated sliding collision on ground modes
    const nx = pos.x + vel.x * dt;
    const nz = pos.z + vel.z * dt;
    if (mode === 'fly') {
      pos.x = Math.max(-2200, Math.min(2200, nx));
      pos.z = Math.max(-2200, Math.min(2200, nz));
      pos.y = Math.max(2.2, Math.min(950, pos.y + vel.y * dt));
    } else {
      const colRad = mode === 'cart' ? 1.55 : 0.95;
      if (!hitsBuilding(nx, pos.z, colRad)) pos.x = nx; else vel.x = 0;
      if (!hitsBuilding(pos.x, nz, colRad)) pos.z = nz; else vel.z = 0;
      pos.x = Math.max(-1800, Math.min(1800, pos.x));
      pos.z = Math.max(-1800, Math.min(1800, pos.z));
      pos.y = 0.2;
    }

    const horizSpeed = Math.hypot(vel.x, vel.z);

    // Animate rig & camera
    rig.position.copy(pos);
    rig.rotation.y = yaw;
    models.scooter.rotation.z = mode === 'scooter' ? -steerLean : 0;

    if (mode === 'walk') {
      if (horizSpeed > 0.35) {
        walkPhase += dt * (4.2 + horizSpeed * 0.85);
        const sw = Math.sin(walkPhase) * 0.55;
        models.legL.rotation.x = sw;
        models.legR.rotation.x = -sw;
        models.armL.rotation.x = -sw * 0.8;
        models.armR.rotation.x = sw * 0.8;
      } else {
        models.legL.rotation.x *= 0.85;
        models.legR.rotation.x *= 0.85;
        models.armL.rotation.x *= 0.85;
        models.armR.rotation.x *= 0.85;
      }
    } else if (mode === 'cart') {
      for (const w of models.cartWheels) w.rotation.x -= horizSpeed * dt * 2.5;
    }

    // Headlight glow at dusk/twilight
    headSpot.intensity = (mode === 'cart' || mode === 'scooter') ? (0.4 + nightFactor * 4.2) : 0;

    // Position camera (first-person or third-person chase camera)
    const dirX = -Math.sin(yaw) * Math.cos(pitch);
    const dirY = Math.sin(pitch);
    const dirZ = -Math.cos(yaw) * Math.cos(pitch);

    if (mode === 'fly') {
      camera.position.copy(pos);
      lookTarget.set(pos.x + dirX * 20, pos.y + dirY * 20, pos.z + dirZ * 20);
      camera.lookAt(lookTarget);
    } else if (!thirdPerson) {
      const eyeH = mode === 'cart' ? 1.55 : mode === 'scooter' ? 1.82 : 1.72;
      const bob = mode === 'walk' && horizSpeed > 0.3 ? Math.sin(walkPhase * 2) * 0.045 : 0;
      camera.position.set(pos.x, pos.y + eyeH + bob, pos.z);
      lookTarget.set(camera.position.x + dirX * 20, camera.position.y + dirY * 20, camera.position.z + dirZ * 20);
      camera.lookAt(lookTarget);
    } else {
      const chaseDist = mode === 'cart' ? 6.6 : mode === 'scooter' ? 4.8 : 4.4;
      const chaseH = mode === 'cart' ? 2.85 : 2.35;
      const focusY = mode === 'cart' ? 1.45 : 1.55;
      const cx = pos.x - dirX * chaseDist;
      const cz = pos.z - dirZ * chaseDist;
      const cy = Math.max(0.85, pos.y + chaseH - dirY * chaseDist * 0.65);
      camera.position.set(cx, cy, cz);
      lookTarget.set(pos.x + dirX * 8, pos.y + focusY + dirY * 5, pos.z + dirZ * 8);
      camera.lookAt(lookTarget);
    }
    // Keep controls.target synced so sun shadows follow the explorer!
    controls.target.set(pos.x, 0, pos.z);
    const active = needsRender || dragging || Math.abs(fwdIn) > 0.01 || Math.abs(sideIn) > 0.01 || Math.abs(upIn) > 0.01 || vel.lengthSq() > 0.0004 || Math.abs(steerLean) > 0.003 || Math.abs(models.legL.rotation.x) > 0.01;
    needsRender = false;
    return active;
  }

  return {
    getMode: () => mode,
    getYaw: () => yaw,
    getState: () => ({ mode, thirdPerson, speedMult }),
    setMode,
    returnToGodQuad,
    dropAt,
    toggleThirdPerson,
    toggleSpeed,
    setTouch(fwd, strafe, up = 0) { touchMove.fwd = fwd; touchMove.strafe = strafe; touchMove.up = up; },
    update,
  };
}
