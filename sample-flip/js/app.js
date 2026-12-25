/* The page: song state, undo, drawing and input. */
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid = () => Math.random().toString(36).slice(2, 10);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const clock = s => Math.floor(s / 60) + ":" + (s % 60).toFixed(2).padStart(5, "0");
const KEYS = "1234qwerasdfzxcv";
const MAX_CHOPS = 16;

let P = null, sel = null, chopSel = null, view = [0, 1], arm = false;
const missing = new Set(), undoStack = [];
const layer = () => P?.layers.find(l => l.id === sel);
const dur = l => { const a = l && ENGINE.audio[l.sid]; return a ? a.ch[0].length / a.sr : 0; };
ENGINE.bind(() => P);

let statusTimer;
function say(t, hold) { $("#status").textContent = t; clearTimeout(statusTimer); if (!hold) statusTimer = setTimeout(() => $("#status").textContent = "", 6000); }

/* Trust nothing in a loaded file: rebuild every field with a known type and range. */
function clean(o) {
  const num = (v, d, a, b) => clamp(Number.isFinite(+v) && v !== null ? +v : d, a, b), str = (v, d) => String(v ?? d).slice(0, 120);
  const bars = Math.round(num(o.bars, 16, 4, 128));
  const samples = (o.samples || []).map(s => ({ id: str(s.id, uid()), name: str(s.name, "Sample"), credit: str(s.credit, ""), ...(Object.hasOwn(DEMO.make, s.demo) ? { demo: s.demo } : {}) }));
  const layers = (o.layers || []).filter(l => samples.some(s => s.id === l.sid)).map(l => {
    const plen = [1, 2, 4].includes(l.plen) ? l.plen : 1;
    const chops = (l.chops || []).slice(0, MAX_CHOPS).map(c => { const s = num(c.s, 0, 0, 1e5); return { id: str(c.id, uid()), s, e: Math.max(s + 0.02, num(c.e, s + 1, 0, 1e5)), p: num(c.p, 0, -24, 24) }; });
    return {
      id: str(l.id, uid()), name: str(l.name, "Layer"), sid: l.sid, color: Math.round(num(l.color, 0, 0, 7)), vol: num(l.vol, 0.8, 0, 1.2), pan: num(l.pan, 0, -1, 1),
      mute: !!l.mute, solo: !!l.solo, overlap: !!l.overlap, rev: !!l.rev, mode: l.mode === "match" ? "match" : "tape", srcBpm: num(l.srcBpm, 100, 20, 400),
      pitch: num(l.pitch, 0, -12, 12), tone: num(l.tone, 1, 0, 1), space: num(l.space, 0, 0, 1), plen, chops,
      steps: Array.from({ length: plen * 16 }, (_, i) => { const v = (l.steps || [])[i]; return chops.some(c => c.id === v) ? v : null; }),
      on: Array.from({ length: bars }, (_, i) => !!(l.on || [])[i])
    };
  });
  const finds = (o.finds || []).filter(f => /^[\w-]{11}$/.test(f.vid)).slice(0, 200).map(f => { const s = num(f.s, 0, 0, 1e5); return { id: str(f.id, uid()), vid: f.vid, name: str(f.name, "YouTube loop"), s, e: Math.max(s + 0.1, num(f.e, s + 8, 0, 1e5)), beats: [1, 2, 4, 8, 16].includes(f.beats) ? f.beats : 0 }; });
  return { finds, name: str(o.name, "Untitled"), bpm: num(o.bpm, 100, 40, 220), swing: num(o.swing, 0, 0, 100), bars, samples, layers };
}

/* ---- saving and undo ---- */
let saveTimer, saveOk = true;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => STORE.putSong(P).catch(() => { if (saveOk) say("This browser is not letting the page save. Use Song file, Save song file.", true); saveOk = false; }), 400);
}
let lastKey = null, lastAt = 0;
/* Make a change. Quick repeats with the same key (dragging a slider) become one undo step. */
function edit(f, key) {
  const t = Date.now();
  if (!key || key !== lastKey || t - lastAt > 900) { undoStack.push(JSON.stringify(P)); if (undoStack.length > 80) undoStack.shift(); }
  lastKey = key || null; lastAt = t;
  f(); ENGINE.remix(P); save(); $("#undo").disabled = false;
}
function undo() {
  if (!undoStack.length) return;
  P = JSON.parse(undoStack.pop()); lastKey = null;
  if (!layer()) select(P.layers[0]?.id, false);
  ENGINE.remix(P); save(); render();
}
function select(id, draw = true) {
  sel = id || null; const l = layer(); chopSel = l?.chops[0]?.id || null;
  const d = dur(l) || 1;
  if (l && l.chops.length) { const e = Math.max(...l.chops.map(c => c.e)); view = d <= 15 ? [0, d] : [0, Math.min(d, Math.max(12, e * 1.1))]; } else view = [0, Math.min(d, 12)];
  if (ENGINE.T.only) ENGINE.stop();
  if (draw) render();
}

/* ---- samples ---- */
async function loadAudio(s) {
  if (ENGINE.audio[s.id]) return;
  if (s.demo) { ENGINE.audio[s.id] = DEMO.make[s.demo](); return; }
  try { const buf = await STORE.getFile(s.id); if (!buf) throw 0; ENGINE.audio[s.id] = await ENGINE.decode(buf.slice(0)); }
  catch (e) { missing.add(s.id); }
}
const files = {};                       // original bytes, for song files when storage is blocked
async function addSample(name, buf) {
  const keep = buf.slice(0), a = await ENGINE.decode(buf), id = uid();
  ENGINE.audio[id] = a; files[id] = keep;
  STORE.putFile(id, keep).catch(() => say("Added, but this browser will not keep it after you close the page. Save a song file.", true));
  const s = { id, name: name.replace(/\.[a-z0-9]{2,4}$/i, "").slice(0, 120), credit: "" };
  edit(() => P.samples.push(s)); render();
  if (FINDER.take(s)) return;
  if (a.ch[0].length / a.sr > 20) { await PARTS.run(s); say(`${s.name} added. Pick a part to sample.`); } else addLayer(s);
}
function addLayer(s, loop) {
  const a = ENGINE.audio[s.id]; if (!a) return;
  const d = a.ch[0].length / a.sr, bpm = DSP.tempo(a), used = P.layers.map(l => l.color);
  const l = {
    id: uid(), name: s.name, sid: s.id, color: [0, 1, 2, 3, 4, 5, 6, 7].find(c => !used.includes(c)) ?? P.layers.length % 8, vol: 0.8, pan: 0, mute: false, solo: false,
    overlap: false, rev: false, mode: "tape", srcBpm: bpm || 100, pitch: 0, tone: 1, space: 0, plen: 2, chops: autoChops(a, 0, Math.min(d, 8), "hits"), steps: Array(32).fill(null), on: Array(P.bars).fill(true)
  };
  if (loop) {
    l.chops = [{ id: uid(), s: loop.s, e: loop.e, p: 0 }];
    if (loop.beats) { l.mode = "match"; l.srcBpm = clamp(loop.beats * 60 / (loop.e - loop.s), 20, 400); l.plen = { 8: 2, 16: 4 }[loop.beats] || 1; l.steps = Array(l.plen * 16).fill(null); }
    for (let i = 0; loop.beats && i < l.steps.length; i += loop.beats * 4) l.steps[i] = l.chops[0].id;
  }
  l.steps[0] = l.chops[0].id;
  if (loop?.label) l.name = loop.label;
  edit(() => { if (loop?.bpm) P.bpm = loop.bpm; P.layers.push(l); }); select(l.id);
  if (loop) { const w = Math.min(d, Math.max(4, (loop.e - loop.s) * 2)), v = clamp((loop.s + loop.e - w) / 2, 0, d - w); view = [v, v + w]; drawEditor(); return; }
  say(`${s.name}: cut into ${l.chops.length} ${l.chops.length === 1 ? "chop" : "chops"}. Tap them, then place them in the pattern.`);
}
function autoChops(a, s, e, how) {
  let cuts;
  if (how === "hits") { cuts = DSP.onsets(a, s, e); if (!cuts.length) cuts = [s]; }
  else cuts = Array.from({ length: +how }, (_, i) => s + (e - s) * i / how);
  return cuts.map((c, i) => ({ id: uid(), s: c, e: Math.max(c + 0.02, cuts[i + 1] ?? e), p: 0 }));
}
async function addFiles(list) {
  for (const f of list) {
    say(`Reading ${f.name}…`, true);
    try { await addSample(f.name, await f.arrayBuffer()); }
    catch (e) { say(`Could not read ${f.name}. Try an MP3, WAV or M4A file.`, true); }
  }
}
let recorder = null;
async function mic() {
  if (recorder) { recorder.stop(); return; }
  try {
    const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    const parts = []; recorder = new MediaRecorder(st);
    recorder.ondataavailable = e => parts.push(e.data);
    recorder.onstop = async () => {
      st.getTracks().forEach(t => t.stop()); recorder = null; $("#mic").textContent = "Record"; $("#mic").setAttribute("aria-pressed", false);
      try { await addSample("Recording " + (P.samples.length + 1), await new Blob(parts).arrayBuffer()); } catch (e) { say("That recording came out empty. Try again."); }
    };
    recorder.start(); $("#mic").textContent = "Stop recording"; $("#mic").setAttribute("aria-pressed", true); say("Recording from your microphone", true);
  } catch (e) { say("No microphone access. Allow it in your browser's site settings.", true); }
}

/* ---- drawing ---- */
function render() {
  $("#songName").value = P.name; $("#bpm").value = +P.bpm.toFixed(1); $("#swing").value = P.swing; $("#undo").disabled = !undoStack.length;
  $("#barCount").textContent = `${P.bars} bars, ${clock(P.bars * 16 * ENGINE.stepLen(P)).split(".")[0]}`;
  drawCrate(); drawTimeline(); drawEditor(); drawPlay(); FINDER.draw(); PARTS.draw();
}
function drawCrate() {
  $("#crate").innerHTML = P.samples.map(s => `<li data-sid="${esc(s.id)}">
    <div><input class="nm" data-field="name" aria-label="Sample name" value="${esc(s.name)}"><input class="cr" data-field="credit" aria-label="Artist or source" placeholder="Add artist or source" value="${esc(s.credit)}"></div>
    ${missing.has(s.id) ? `<p class="hint">Audio not found. Remove it and add the file again.</p>` : ""}
    <div class="row">${missing.has(s.id) ? "" : `<button data-act="hear">Listen</button><button data-act="use">New layer</button><button data-act="suggest">Suggest parts</button>`}<button data-act="dropSample" aria-label="Remove ${esc(s.name)}">Remove</button></div></li>`).join("");
}
function drawTimeline() {
  const solo = P.layers.some(l => l.solo), box = $("#timeline"); box.style.setProperty("--bars", P.bars);
  const four = i => i && i % 4 === 0 ? " b4" : "";
  box.innerHTML = `<div class="ruler"><span class="lab hint">Click a bar number to play from there</span>${Array.from({ length: P.bars }, (_, i) => `<button class="rb${four(i)}" data-act="from" data-bar="${i}" aria-label="Play from bar ${i + 1}">${i + 1}</button>`).join("")}</div>` +
    P.layers.map(l => `<div class="trk k${l.color}${l.id === sel ? " sel" : ""}${l.mute || (solo && !l.solo) ? " quiet" : ""}" data-lid="${esc(l.id)}"><div class="lab">
      <button class="pick" data-act="pick" aria-pressed="${l.id === sel}" title="${esc(l.name)}">${esc(l.name)}</button>
      <button class="ms" data-act="mute" aria-pressed="${l.mute}" aria-label="Mute ${esc(l.name)}" title="Mute">M</button><button class="ms" data-act="solo" aria-pressed="${l.solo}" aria-label="Solo ${esc(l.name)}" title="Solo">S</button>
      <input type="range" data-vol min="0" max="1.2" step="0.01" value="${l.vol}" aria-label="Volume of ${esc(l.name)}" title="Volume"></div>
      ${l.on.map((v, i) => `<button class="bar${v ? " on" : ""}${four(i)}" data-bar="${i}" aria-pressed="${v}" aria-label="${esc(l.name)}, bar ${i + 1}"></button>`).join("")}</div>`).join("") +
    (P.layers.length ? "" : `<p class="empty">No layers yet. Add an audio file or record something to get started.</p>`);
}
const KNOBS = {
  pitch: ["Pitch", -12, 12, 1, v => v ? (v > 0 ? "+" : "−") + Math.abs(v) + (Math.abs(v) === 1 ? " semitone" : " semitones") : "original"],
  tone: ["Tone", 0, 1, 0.01, v => v >= 0.99 ? "open" : Math.round(200 * Math.pow(100, v)) + " Hz"],
  space: ["Reverb", 0, 1, 0.01, v => Math.round(v * 100) + "%"],
  pan: ["Left / right", -1, 1, 0.05, v => Math.abs(v) < 0.03 ? "centre" : Math.round(Math.abs(v) * 100) + (v < 0 ? "% left" : "% right")]
};
function drawEditor() {
  const l = layer(), ed = $("#editor"); ed.className = "editor" + (l ? " k" + l.color : ""); ed.hidden = !l; if (!l) return;
  const s = P.samples.find(s => s.id === l.sid), d = dur(l), c = l.chops.find(c => c.id === chopSel), i = l.chops.indexOf(c);
  const knob = k => { const [n, a, b, st, f] = KNOBS[k]; return `<label><span class="lv">${n}<output>${f(l[k])}</output></span><input type="range" data-knob="${k}" min="${a}" max="${b}" step="${st}" value="${l[k]}"></label>`; };
  ed.innerHTML = `
  <div class="sub"><input class="lname" id="lname" aria-label="Layer name" value="${esc(l.name)}"><span class="hint">from ${esc(s.name)}</span><span class="push"></span>
    <button data-act="copyLayer">Duplicate layer</button><button data-act="delLayer">Delete layer</button></div>
  <div class="sub"><h3>1. Chop the sample</h3><span class="hint">Drag across the wave to cut a chop. Drag its edges to adjust.</span><span class="push"></span>
    <label>Auto-chop what's in view <select id="auto"><option value="">choose…</option><option value="hits">on each hit</option><option value="4">4 equal parts</option><option value="8">8 equal parts</option><option value="16">16 equal parts</option></select></label>
    <button data-act="zoomOut" aria-label="Zoom out">−</button><button data-act="zoomIn" aria-label="Zoom in">+</button></div>
  <canvas id="wave" role="img" aria-label="Waveform of ${esc(s.name)} with ${l.chops.length} chops"></canvas>
  <input type="range" id="pan" min="0" max="1000" aria-label="Scroll the waveform" ${view[1] - view[0] > d - 0.01 ? "hidden" : ""}>
  <div class="pads">${l.chops.map((c, i) => `<button data-pad="${esc(c.id)}" class="${c.id === chopSel ? "sel" : ""}" aria-label="Play chop ${i + 1}">${i + 1}<kbd>${KEYS[i].toUpperCase()}</kbd></button>`).join("")}</div>
  ${c ? `<div class="sub"><strong>Chop ${i + 1}</strong>
    <label>Start <input type="number" data-chop="s" step="0.01" min="0" value="${c.s.toFixed(3)}"></label><label>End <input type="number" data-chop="e" step="0.01" min="0" value="${c.e.toFixed(3)}"></label>
    <label>Pitch <input type="number" data-chop="p" step="1" min="-24" max="24" value="${c.p}"></label>
    <span class="sub">Move ${[["-1", "−1s"], ["-0.02", "−0.02"], ["0.02", "+0.02"], ["1", "+1s"]].map(([v, t]) => `<button data-act="move" data-by="${v}" aria-label="Move chop ${v} seconds">${t}</button>`).join("")}</span>
    <button data-act="copyChop" ${l.chops.length >= MAX_CHOPS ? "disabled" : ""}>Duplicate chop</button><button data-act="delChop">Delete chop</button></div>` : ""}
  <div class="sub"><h3>2. Replay the chops</h3><span class="hint">Columns are 16th notes. One chop per column.</span><span class="push"></span>
    <button data-act="loopLayer" id="loopLayer">Play this layer</button><button data-act="arm" aria-pressed="${arm}">Record taps</button>
    <label>Length <select id="plen">${[1, 2, 4].map(n => `<option value="${n}" ${n === l.plen ? "selected" : ""}>${n} ${n > 1 ? "bars" : "bar"}</option>`).join("")}</select></label><button data-act="clearPat">Clear</button></div>
  <div class="scroll"><div class="pat" id="pat" style="--n:${l.steps.length}">${l.chops.map((c, r) => `<div class="prow"><button class="plab" data-pad="${esc(c.id)}">Chop ${r + 1}</button>${l.steps.map((v, i) => `<button class="stp${v === c.id ? " on" : ""}${i && i % 4 === 0 ? " beat" : ""}" data-step="${i}" data-cid="${esc(c.id)}" aria-pressed="${v === c.id}" aria-label="Chop ${r + 1}, step ${i + 1}"></button>`).join("")}</div>`).join("")}</div></div>
  <div class="sub"><h3>3. Shape the sound</h3></div>
  <div class="knobs">${knob("pitch")}
    <div><span class="lv">Speed</span><select data-prop="mode" aria-label="Speed"><option value="tape" ${l.mode === "tape" ? "selected" : ""}>Like a record: pitch changes speed</option><option value="match" ${l.mode === "match" ? "selected" : ""}>Fit song tempo, keep pitch</option></select>
    ${l.mode === "match" ? `<div class="sub"><label>Sample is <input type="number" data-prop="srcBpm" min="20" max="400" step="0.1" value="${+l.srcBpm.toFixed(2)}"> BPM</label><button data-act="detect">Detect</button></div>
      ${c ? `<label>or chop ${i + 1} lasts <select id="beats"><option value="">…</option>${[1, 2, 4, 8, 16].map(n => `<option value="${n}">${n} ${n > 1 ? "beats" : "beat"}</option>`).join("")}</select></label>` : ""}` : ""}</div>
    ${knob("tone")}${knob("space")}${knob("pan")}
    <div><label class="check"><input type="checkbox" data-prop="rev" ${l.rev ? "checked" : ""}> Reverse</label><label class="check"><input type="checkbox" data-prop="overlap" ${l.overlap ? "checked" : ""}> Let chops ring over each other</label></div></div>`;
  $("#pan").value = d > view[1] - view[0] ? view[0] / (d - (view[1] - view[0])) * 1000 : 0;
  drawWave();
}
/* Shared by the editor and the breakdown. */
function paintWave(cv, a, from, to, color) {
  const r = devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight; cv.width = W * r; cv.height = H * r;
  const g = cv.getContext("2d"), m = a._mono || (a._mono = DSP.mono(a)); g.scale(r, r);
  if (!a._peak) { a._peak = 0.01; for (let i = 0; i < m.length; i += 7) a._peak = Math.max(a._peak, Math.abs(m[i])); }
  g.fillStyle = color; const span = (to - from) * a.sr / W;
  for (let x = 0; x < W; x += 1) {
    const i0 = Math.floor(from * a.sr + x * span), i1 = i0 + Math.max(1, span), st = Math.max(1, Math.floor(span / 150)); let lo = 0, hi = 0;
    for (let i = i0; i < i1; i += st) { const v = m[i] || 0; if (v < lo) lo = v; if (v > hi) hi = v; }
    const k = H * 0.45 / a._peak; g.fillRect(x, H / 2 - hi * k, 1, Math.max(1, (hi - lo) * k));
  }
  return g;
}
function drawWave() {
  const cv = $("#wave"), l = layer(), a = l && ENGINE.audio[l.sid]; if (!cv || !a) return;
  const css = getComputedStyle(cv), k = css.getPropertyValue("--k"), ink = css.getPropertyValue("--ink"), g = paintWave(cv, a, view[0], view[1], ink);
  const W = cv.clientWidth, H = cv.clientHeight, X = t => (t - view[0]) / (view[1] - view[0]) * W;
  l.chops.forEach((c, i) => {
    const x = X(c.s), w = X(c.e) - x, on = c.id === chopSel; if (x > W || x + w < 0) return;
    g.fillStyle = k; g.globalAlpha = on ? 0.38 : 0.13; g.fillRect(x, 0, w, H); g.globalAlpha = 1;
    g.fillRect(x, 0, on ? 3 : 1.5, H); if (on) g.fillRect(x + w - 3, 0, 3, H);
    if (w > 14) { g.fillStyle = k; g.fillRect(x, 0, i > 8 ? 24 : 18, 18); g.fillStyle = "#fff"; g.font = "700 12px Archivo,sans-serif"; g.fillText(i + 1, x + 5, 13); }
  });
}
function drawPlay() {
  const T = ENGINE.T; $("#play").textContent = T.playing && !T.only ? "Stop" : "Play";
  const b = $("#loopLayer"); if (b) { b.textContent = T.only ? "Stop layer" : "Play this layer"; b.setAttribute("aria-pressed", !!T.only); }
}
ENGINE.T.onchange = drawPlay;

let shown = "";
(function frame() {
  requestAnimationFrame(frame); if (!P) return;
  const s = ENGINE.now(), l = layer(), only = ENGINE.T.only, bar = s >= 0 && !only ? Math.floor(s / 16) : -1, ps = s < 0 || !l ? -1 : only ? s : ENGINE.patternStep(l, s);
  const key = [bar, ps, sel].join(); if (key === shown) return; shown = key;
  document.querySelectorAll(".rb").forEach((b, i) => b.classList.toggle("now", i === bar));
  document.querySelectorAll("#pat .now").forEach(b => b.classList.remove("now"));
  if (ps >= 0) {
    document.querySelectorAll(`#pat [data-step="${ps}"]`).forEach(b => b.classList.add("now"));
    if (l.steps[ps]) flash(l.steps[ps]);
  }
})();
function flash(id) {
  const b = [...document.querySelectorAll(".pads [data-pad]")].find(b => b.dataset.pad === id); if (!b) return;
  b.classList.add("hit"); setTimeout(() => b.classList.remove("hit"), 130);
}

/* ---- actions ---- */
function playPad(id) {
  const l = layer(), c = l?.chops.find(c => c.id === id); if (!c) return;
  const r = ENGINE.rig(); ENGINE.remix(P); if (!ENGINE.T.playing) r.mix([l], true);
  r.hit(l, c, ENGINE.time() + 0.005, P.bpm); flash(id);
  if (arm && ENGINE.T.playing) {
    const n = ENGINE.nearest(), ps = ENGINE.T.only ? n : ENGINE.patternStep(l, n);
    if (ps >= 0) { edit(() => l.steps[ps] = id, "taps"); syncSteps(l); }
  }
}
function pickChop(id) { if (chopSel !== id) { chopSel = id; drawEditor(); } }
function syncSteps(l) {
  document.querySelectorAll("#pat .stp").forEach(b => { const v = l.steps[b.dataset.step] === b.dataset.cid; b.classList.toggle("on", v); b.setAttribute("aria-pressed", v); });
}
function setBars(n) {
  n = clamp(n, 4, 128); if (n === P.bars) return;
  edit(() => { P.layers.forEach(l => { while (l.on.length < n) l.on.push(l.on[l.on.length - 1]); l.on.length = n; }); P.bars = n; }); render();
}
function zoom(f, at) {
  const d = dur(layer()), w = clamp((view[1] - view[0]) * f, 0.1, d), c = at ?? (view[0] + view[1]) / 2, k = (c - view[0]) / (view[1] - view[0]);
  const s = clamp(c - w * k, 0, d - w); view = [s, s + w]; drawEditor();
}
function download(data, name, type) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
const fileName = () => P.name.replace(/[^\w\- ]+/g, "").trim() || "song";
async function saveFile() {
  const audio = {};
  for (const s of P.samples) {
    if (s.demo) continue;
    const buf = files[s.id] || await STORE.getFile(s.id).catch(() => null); if (!buf) continue;
    audio[s.id] = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result.split(",")[1]); r.readAsDataURL(new Blob([buf])); });
  }
  download(JSON.stringify({ app: "sample-flip", version: 1, song: P, audio }), fileName() + ".flip.json", "application/json"); say("Song file saved, with its audio inside.");
}
async function openFile(f) {
  try {
    const o = JSON.parse(await f.text()); if (o.app !== "sample-flip") throw 0;
    const song = clean(o.song);
    for (const s of song.samples) if (!s.demo && Object.hasOwn(o.audio || {}, s.id)) {
      const buf = Uint8Array.from(atob(o.audio[s.id]), c => c.charCodeAt(0)).buffer;
      files[s.id] = buf; ENGINE.audio[s.id] = await ENGINE.decode(buf.slice(0)); missing.delete(s.id); STORE.putFile(s.id, buf).catch(() => {});
    }
    await swap(song); say(`Opened ${song.name}`);
  } catch (e) { say("That is not a Sample Flip song file.", true); }
}
async function swap(song) {
  ENGINE.stop(); await Promise.all(song.samples.map(loadAudio));
  edit(() => P = song); select(P.layers[0]?.id);
}
let taps = [];
const ACT = {
  undo, addFiles: () => { FINDER.forget(); $("#fileAudio").click(); }, mic, openFile: () => $("#fileSong").click(), saveFile,
  play: () => ENGINE.T.playing && !ENGINE.T.only ? ENGINE.stop() : P.layers.length ? ENGINE.start(P) : say("Add a sample first."),
  from: b => ENGINE.start(P, { from: b.dataset.bar * 16 }),
  loopLayer: () => ENGINE.T.only ? ENGINE.stop() : ENGINE.start(P, { only: sel }),
  arm: b => { arm = !arm; b.setAttribute("aria-pressed", arm); if (arm) { if (!ENGINE.T.playing) ENGINE.start(P, { only: sel }); say("Tap chops in time and they are written into the pattern."); } },
  new: () => swap(clean({ name: "Untitled", bpm: 90, bars: 16 })), demo: () => swap(clean(DEMO.project())),
  tap: () => {
    const t = performance.now(); if (taps.length && t - taps[taps.length - 1] > 2000) taps = []; taps.push(t); if (taps.length > 8) taps.shift();
    if (taps.length > 2) { const b = clamp(60000 * (taps.length - 1) / (t - taps[0]), 40, 220); edit(() => P.bpm = Math.round(b * 10) / 10, "tap"); $("#bpm").value = P.bpm; } else say("Keep tapping");
  },
  async export(b) {
    if (!P.layers.length) return say("Add a sample first.");
    b.disabled = true; say("Rendering the song…", true);
    try { download(await ENGINE.exportWav(P), fileName() + ".wav", "audio/wav"); say("WAV exported"); } catch (e) { say("Export failed. Try a shorter song.", true); }
    b.disabled = false;
  },
  lessBars: () => setBars(P.bars - 4), moreBars: () => setBars(P.bars + 4),
  hear: b => { const id = b.closest("li").dataset.sid, a = ENGINE.audio[id]; hearing === id ? hush() : hear(id, a, b); },
  use: b => addLayer(P.samples.find(s => s.id === b.closest("li").dataset.sid)),
  dropSample: b => {
    const id = b.closest("li").dataset.sid, n = P.layers.filter(l => l.sid === id).length; hush();
    edit(() => { P.samples = P.samples.filter(s => s.id !== id); P.layers = P.layers.filter(l => l.sid !== id); });
    if (!layer()) select(P.layers[0]?.id, false); render(); say(n ? `Removed, along with ${n} ${n > 1 ? "layers" : "layer"} that used it. Undo brings it back.` : "Removed. Undo brings it back.");
  },
  pick: b => select(b.closest(".trk").dataset.lid),
  mute: b => flip(b, "mute"), solo: b => flip(b, "solo"),
  copyLayer: () => { const l = { ...structuredClone(layer()), id: uid() }; l.name += " copy"; l.color = (l.color + 1) % 8; edit(() => P.layers.splice(P.layers.indexOf(layer()) + 1, 0, l)); select(l.id); },
  delLayer: () => { const i = P.layers.indexOf(layer()); edit(() => P.layers.splice(i, 1)); select((P.layers[i] || P.layers[i - 1])?.id); say("Layer deleted. Undo brings it back."); },
  zoomIn: () => zoom(0.5), zoomOut: () => zoom(2),
  copyChop: () => { const l = layer(), i = l.chops.findIndex(c => c.id === chopSel), c = { ...l.chops[i], id: uid() }; edit(() => l.chops.splice(i + 1, 0, c)); chopSel = c.id; drawEditor(); },
  move: b => {
    const l = layer(), c = l.chops.find(c => c.id === chopSel), d = dur(l), by = clamp(+b.dataset.by, -c.s, Math.max(0, d - c.e)); if (!by) return;
    edit(() => { c.s += by; c.e += by; }, "move"); const w = view[1] - view[0]; if (c.s < view[0] || c.e > view[1]) { const s = clamp((c.s + c.e - w) / 2, 0, d - w); view = [s, s + w]; }
    drawEditor(); document.querySelector(`[data-act=move][data-by="${b.dataset.by}"]`).focus({ preventScroll: true }); playPad(c.id);
  },
  delChop: () => { const l = layer(), i = l.chops.findIndex(c => c.id === chopSel); edit(() => { const [c] = l.chops.splice(i, 1); l.steps = l.steps.map(s => s === c.id ? null : s); }); chopSel = (l.chops[i] || l.chops[i - 1])?.id || null; drawEditor(); },
  clearPat: () => { const l = layer(); edit(() => l.steps.fill(null)); syncSteps(l); },
  detect: () => { const l = layer(), b = DSP.tempo(ENGINE.audio[l.sid], view[0], view[1]); if (!b) return say("Too short to detect a tempo. Set how many beats a chop lasts instead."); edit(() => l.srcBpm = b); drawEditor(); say(`Sounds like ${b.toFixed(1)} BPM. If it drags or races, try half or double.`); }
};
function flip(b, k) { const l = P.layers.find(l => l.id === b.closest(".trk").dataset.lid); edit(() => l[k] = !l[k]); drawTimeline(); }
let hearing = null, hearVoice = null, hearBtn = null;
function hush() { if (hearVoice) { const v = hearVoice; hearVoice = null; v.cut.gain.setTargetAtTime(0, ENGINE.time(), 0.01); v.src.stop(ENGINE.time() + 0.06); } if (hearBtn) hearBtn.textContent = "Listen"; hearing = hearBtn = null; }
function hear(id, a, b) {
  hush(); ENGINE.stop(); const r = ENGINE.rig(), v = r.play(ENGINE.toBuffer(a.ch, a.sr), r.out, ENGINE.time() + 0.02);
  hearing = id; hearVoice = v; hearBtn = b; b.textContent = "Stop"; v.src.addEventListener("ended", () => { if (hearVoice === v) hush(); });
}

/* ---- input ---- */
document.addEventListener("click", e => {
  const b = e.target.closest("button"); document.querySelectorAll(".menu[open]").forEach(m => { if (!m.contains(e.target) || b) m.open = false; });
  if (!b) return;
  if (b.dataset.act) { if (ACT[b.dataset.act]) ACT[b.dataset.act](b); return; }
  if (b.classList.contains("bar") || b.classList.contains("stp")) { if (e.detail === 0 || touched) paintCell(b, !b.classList.contains("on")); }
  else if (b.dataset.pad && e.detail === 0) { pickChop(b.dataset.pad); playPad(b.dataset.pad); }
});
/* Mouse: press and drag to paint squares. Touch: tap, so that swiping still scrolls. */
let paint = null, touched = false;
function paintCell(b, v) {
  if (b.classList.contains("on") === v) return;
  if (b.classList.contains("bar")) { const l = P.layers.find(l => l.id === b.closest(".trk").dataset.lid); edit(() => l.on[b.dataset.bar] = v, "paint"); b.classList.toggle("on", v); b.setAttribute("aria-pressed", v); }
  else { const l = layer(), i = +b.dataset.step; edit(() => l.steps[i] = v ? b.dataset.cid : null, "paint"); syncSteps(l); if (v && !ENGINE.T.playing) playPad(b.dataset.cid); }
}
document.addEventListener("pointerdown", e => {
  touched = e.pointerType !== "mouse"; const b = e.target.closest("button"); if (!b || e.button) return;
  if (b.dataset.pad) { const id = b.dataset.pad; playPad(id); pickChop(id); return; }
  if (!touched && b.matches(".bar,.stp")) { lastKey = null; paint = { v: !b.classList.contains("on"), row: b.parentNode }; paintCell(b, paint.v); }
});
document.addEventListener("pointerover", e => { if (paint && e.target.matches?.(".bar,.stp") && (e.target.parentNode === paint.row)) paintCell(e.target, paint.v); });
document.addEventListener("pointerup", () => paint = null);

let drag = null;
const timeAt = e => { const r = $("#wave").getBoundingClientRect(); return clamp(view[0] + (e.clientX - r.left) / r.width * (view[1] - view[0]), 0, dur(layer())); };
$("#editor").addEventListener("pointerdown", e => {
  if (e.target.id !== "wave" || e.button) return;
  const l = layer(), t = timeAt(e), near = (e.pointerType === "mouse" ? 7 : 16) / e.target.clientWidth * (view[1] - view[0]), c = l.chops.find(c => c.id === chopSel);
  e.target.setPointerCapture(e.pointerId); lastKey = null;
  if (c && Math.abs(t - c.e) < near) drag = { c, edge: "e" };
  else if (c && Math.abs(t - c.s) < near) drag = { c, edge: "s" };
  else drag = { from: t, x: e.clientX };
});
$("#editor").addEventListener("pointermove", e => {
  if (e.target.id !== "wave") return;
  const l = layer(), t = timeAt(e);
  if (!drag) { const c = l.chops.find(c => c.id === chopSel), n = 7 / e.target.clientWidth * (view[1] - view[0]); e.target.style.cursor = c && (Math.abs(t - c.s) < n || Math.abs(t - c.e) < n) ? "ew-resize" : ""; return; }
  if (!drag.c) {
    if (Math.abs(e.clientX - drag.x) < 6) return;
    if (l.chops.length >= MAX_CHOPS) { say("16 chops is the most a layer can hold. Delete one, or duplicate the layer."); drag = null; return; }
    const c = { id: uid(), s: drag.from, e: drag.from + 0.02, p: 0 }; edit(() => l.chops.push(c), "chop"); drag = { c, from: drag.from, isNew: true }; chopSel = c.id;
  }
  const c = drag.c;
  edit(() => {
    if (drag.isNew) { c.s = Math.min(drag.from, t); c.e = Math.max(drag.from, t, c.s + 0.02); }
    else if (drag.edge === "s") c.s = clamp(t, 0, c.e - 0.02); else c.e = Math.max(t, c.s + 0.02);
  }, "chop");
  lastAt = Date.now(); drawWave();
});
const drop = e => {
  if (!drag) return; const l = layer(), d = drag; drag = null;
  if (d.c) { drawEditor(); playPad(d.c.id); return; }
  if (e.type === "pointercancel") return;
  const c = l.chops.filter(c => d.from >= c.s && d.from < c.e).sort((a, b) => (a.e - a.s) - (b.e - b.s))[0]; if (c) { playPad(c.id); pickChop(c.id); }
};
$("#editor").addEventListener("pointerup", drop); $("#editor").addEventListener("pointercancel", drop);
$("#editor").addEventListener("wheel", e => {
  if (e.target.id !== "wave") return;
  if (e.ctrlKey || e.metaKey) { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.01), timeAt(e)); }
  else if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); const w = view[1] - view[0], s = clamp(view[0] + e.deltaX / e.target.clientWidth * w, 0, dur(layer()) - w); view = [s, s + w]; $("#pan").value = s / Math.max(1e-6, dur(layer()) - w) * 1000; drawWave(); }
}, { passive: false });

document.addEventListener("input", e => {
  const t = e.target, l = layer();
  if (t.id === "swing") edit(() => P.swing = +t.value, "swing");
  else if (t.id === "loop") ENGINE.T.loop = t.checked;
  else if (t.id === "songName") edit(() => P.name = t.value, "name");
  else if (t.id === "lname") { edit(() => l.name = t.value, "lname"); drawTimeline(); }
  else if (t.id === "pan") { const w = view[1] - view[0], s = t.value / 1000 * (dur(l) - w); view = [s, s + w]; drawWave(); }
  else if (t.dataset.vol !== undefined) { const k = P.layers.find(k => k.id === t.closest(".trk").dataset.lid); edit(() => k.vol = +t.value, "vol" + k.id); }
  else if (t.dataset.knob) { const k = t.dataset.knob; edit(() => l[k] = +t.value, k); t.closest("label").querySelector("output").textContent = KNOBS[k][4](l[k]); }
  else if (t.dataset.field) { const s = P.samples.find(s => s.id === t.closest("li").dataset.sid); edit(() => s[t.dataset.field] = t.value, "smp" + s.id + t.dataset.field); }
});
document.addEventListener("change", e => {
  const t = e.target, l = layer(), v = parseFloat(t.value);
  if (t.id === "bpm") { if (v > 0) edit(() => P.bpm = clamp(v, 40, 220)); render(); }
  else if (t.id === "auto" && t.value) { const c = autoChops(ENGINE.audio[l.sid], view[0], view[1], t.value); edit(() => { const old = l.chops; l.chops = c; l.steps = l.steps.map(s => { const i = old.findIndex(o => o.id === s); return c[i]?.id || null; }); }); chopSel = c[0].id; drawEditor(); say(`Cut into ${c.length}. The pattern now plays the new chops.`); }
  else if (t.id === "plen") { const n = +t.value * 16; edit(() => { const o = l.steps; l.steps = Array.from({ length: n }, (_, i) => o[i % o.length]); l.plen = +t.value; }); if (ENGINE.T.only) ENGINE.start(P, { only: sel }); drawEditor(); }
  else if (t.id === "beats" && v) { const c = l.chops.find(c => c.id === chopSel); edit(() => l.srcBpm = clamp(v * 60 / (c.e - c.s), 20, 400)); drawEditor(); }
  else if (t.dataset.chop) {
    const c = l.chops.find(c => c.id === chopSel), k = t.dataset.chop;
    if (Number.isFinite(v)) edit(() => { if (k === "p") c.p = clamp(v, -24, 24); else if (k === "s") c.s = clamp(v, 0, c.e - 0.02); else c.e = clamp(v, c.s + 0.02, dur(l)); });
    drawEditor(); playPad(c.id);
  }
  else if (t.dataset.prop) { const k = t.dataset.prop; if (t.type === "checkbox") edit(() => l[k] = t.checked); else if (k === "srcBpm") { if (v > 0) edit(() => l.srcBpm = clamp(v, 20, 400)); drawEditor(); } else { edit(() => l[k] = t.value); drawEditor(); } }
  else if (t.id === "fileAudio") { addFiles([...t.files]); t.value = ""; }
  else if (t.id === "fileSong" && t.files[0]) { openFile(t.files[0]); t.value = ""; }
});
document.addEventListener("keydown", e => {
  if ($("#breakdown").open || e.repeat) return;
  const typing = e.target.matches("input:not([type=range]):not([type=checkbox]),select,textarea");
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !typing) { e.preventDefault(); undo(); return; }
  if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === "Space" && !e.target.closest("button,summary,input")) { e.preventDefault(); ACT.play(); return; }
  const l = layer(), i = KEYS.indexOf(e.key.toLowerCase()); if (i >= 0 && l?.chops[i]) playPad(l.chops[i].id);
});
let depth = 0;
const hasFiles = e => [...(e.dataTransfer?.types || [])].includes("Files");
addEventListener("dragenter", e => { if (hasFiles(e)) { depth++; document.body.classList.add("dragging"); } });
addEventListener("dragleave", e => { if (hasFiles(e) && --depth <= 0) { depth = 0; document.body.classList.remove("dragging"); } });
addEventListener("dragover", e => { if (hasFiles(e)) e.preventDefault(); });
addEventListener("drop", e => { if (!hasFiles(e)) return; e.preventDefault(); depth = 0; document.body.classList.remove("dragging"); const f = [...e.dataTransfer.files]; if (f[0]?.name.endsWith(".json")) openFile(f[0]); else addFiles(f); });
addEventListener("resize", drawWave); matchMedia("(prefers-color-scheme:dark)").addEventListener("change", drawWave);

(async () => {
  // render() needs FINDER and PARTS, which load after this file.
  if (document.readyState === "loading") await new Promise(ok => document.addEventListener("DOMContentLoaded", ok, { once: true }));
  let song = null; try { song = await STORE.getSong(); } catch (e) {}
  song = clean(song || DEMO.project()); await Promise.all(song.samples.map(loadAudio)); P = song;
  STORE.sweep(P.samples.map(s => s.id)).catch(() => {});
  select(P.layers[0]?.id);
})();
