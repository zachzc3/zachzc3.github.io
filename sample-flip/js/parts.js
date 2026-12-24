/* "Parts to sample": asks the scout worker for suggestions and shows them on the song's waveform. */
const PARTS = (() => {
  const box = $("#parts"), found = new Map(); let open = null, voice = null, playing = null, job = 0;
  const KIND = {
    drums: ["Drum break", 1, p => "Sounds like mostly drums, so it should be easy to put your own music over it."],
    melody: ["Drum-free part", 3, p => "The hats and snare seem to drop out here, so your own drums should fit."],
    loop: ["Clean loop", 0, p => p.rep > 0.75 ? "The next bars are nearly the same, so it should repeat smoothly." : "The next bars are similar, so it should repeat well."],
    hit: ["Single hit", 4, p => "One sound with space around it. Good for playing at different pitches."]
  };
  const len = p => p.bars ? `${p.bars} ${p.bars > 1 ? "bars" : "bar"}, ${Math.round(p.bpm)} BPM` : `${(p.e - p.s).toFixed(2)} seconds`;
  const analyse = a => new Promise((ok, no) => {
    const w = new Worker("js/scout.js?v=3"), m = DSP.mono(a).slice();
    w.onmessage = e => { w.terminate(); e.data.error ? no(e.data.error) : ok(e.data); }; w.onerror = e => { w.terminate(); no(e.message); };
    w.postMessage({ sr: a.sr, ch: [m] }, [m.buffer]);
  });
  async function run(s) {
    stop(); open = s.id; box.hidden = false; const mine = ++job;
    if (!found.has(s.id)) {
      box.innerHTML = `<div class="head"><h2>Parts to sample in ${esc(s.name)}</h2></div><p class="hint" role="status">Looking for good parts…</p>`;
      try { found.set(s.id, await analyse(ENGINE.audio[s.id])); } catch (e) { found.set(s.id, { bpm: null, picks: [], failed: true }); }
      if (mine !== job) return;
    }
    draw(); box.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function draw() {
    const s = P.samples.find(s => s.id === open), r = found.get(open); if (!s) { stop(); box.hidden = true; open = null; return; } if (!r) return;
    const others = P.samples.filter(x => found.has(x.id));
    box.innerHTML = `<div class="head"><h2>Parts to sample in ${esc(s.name)}</h2><span class="push"></span>
      ${others.length > 1 ? `<label>Song <select id="partSong">${others.map(x => `<option value="${esc(x.id)}" ${x.id === open ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select></label>` : ""}<button data-act="partsClose">Close</button></div>
      ${r.picks.length ? `<canvas id="partWave" role="img" aria-label="Whole song with the suggested parts marked"></canvas>
      <ul>${r.picks.map((p, i) => `<li class="k${KIND[p.kind][1]}"><b class="num">${i + 1}</b><div><strong>${KIND[p.kind][0]}</strong><span>${clock(p.s)} to ${clock(p.e)}, ${len(p)}</span><span class="hint">${KIND[p.kind][2](p)}</span></div><button data-act="partPlay" data-i="${i}">${playing === i ? "Stop" : "Listen"}</button><button data-act="partUse" data-i="${i}">Make a layer</button></li>`).join("")}</ul>
      <p class="hint">These are guesses from the beat, loudness and tone. It can't tell singing from other instruments, so let your ears decide.</p>`
      : `<p>${r.failed ? "Something went wrong while looking through this file." : "Nothing stood out in this one. It may be too short, or have no steady beat."} You can still choose your own part.</p><div class="row"><button data-act="partSelf">Choose my own part</button></div>`}`;
    wave();
  }
  function wave() {
    const cv = $("#partWave"), a = ENGINE.audio[open]; if (!cv || !a) return;
    const d = a.ch[0].length / a.sr, g = paintWave(cv, a, 0, d, getComputedStyle(cv).getPropertyValue("--ink")), W = cv.clientWidth, H = cv.clientHeight, rows = [...box.querySelectorAll("li")]; let last = -99, low = 0;
    found.get(open).picks.forEach((p, i) => {
      const x = p.s / d * W, w = Math.max(3, (p.e - p.s) / d * W); g.fillStyle = getComputedStyle(rows[i]).getPropertyValue("--k");
      g.globalAlpha = 0.4; g.fillRect(x, 0, w, H); g.globalAlpha = 1; low = x - last < 24 ? low + 1 : 0; last = x;
      const bx = Math.min(x, W - 22), y = low % 4 * 20; g.fillRect(x, 0, 2, H); g.fillRect(bx, y, 22, 18); g.fillStyle = "#fff"; g.font = "700 12px Archivo,sans-serif"; g.fillText(i + 1, bx + 5, y + 13);
    });
  }
  function stop() {
    if (voice) { const t = ENGINE.time(); voice.gain.gain.setTargetAtTime(0, t, 0.01); voice.src.stop(t + 0.06); voice = null; } playing = null;
    box.querySelectorAll("[data-act=partPlay]").forEach(b => b.textContent = "Listen");
  }
  function play(i, b) {
    if (playing === i) return stop();
    ENGINE.stop(); hush(); FINDER.pause(); stop();
    const p = found.get(open).picks[i], a = ENGINE.audio[open], r = ENGINE.rig(), cx = ENGINE.context(), i0 = Math.floor(p.s * a.sr), i1 = Math.floor(p.e * a.sr);
    const chs = a.ch.map(x => { const y = x.slice(i0, i1), f = Math.min(200, y.length >> 2); for (let k = 0; k < f; k++) { y[k] *= k / f; y[y.length - 1 - k] *= k / f; } return y; });
    const src = cx.createBufferSource(), gain = cx.createGain(); src.buffer = ENGINE.toBuffer(chs, a.sr); src.loop = p.bars > 0; src.connect(gain); gain.connect(r.out); src.start();
    const v = voice = { src, gain }; playing = i; b.textContent = "Stop"; src.onended = () => { if (voice === v) stop(); };
  }
  Object.assign(ACT, {
    suggest: b => run(P.samples.find(s => s.id === b.closest("li").dataset.sid)),
    partsClose: () => { stop(); job++; box.hidden = true; open = null; },
    partSelf: () => { const s = P.samples.find(s => s.id === open); ACT.partsClose(); addLayer(s); },
    partPlay: b => play(+b.dataset.i, b),
    partUse: b => {
      const p = found.get(open).picks[+b.dataset.i], s = P.samples.find(s => s.id === open), first = !P.layers.length; stop();
      addLayer(s, { s: p.s, e: p.e, beats: p.bars * 4, name: s.name, bpm: first && p.bars ? clamp(Math.round(p.bpm * 10) / 10, 40, 220) : 0, label: `${KIND[p.kind][0]}, ${s.name}`.slice(0, 120) });
      say(`${KIND[p.kind][0]} added as a layer${first && p.bars ? ", and the song now runs at its tempo" : ""}. Edit it below.`);
    }
  });
  box.addEventListener("change", e => { if (e.target.id === "partSong") { stop(); open = e.target.value; draw(); } });
  const was = ENGINE.T.onchange; ENGINE.T.onchange = () => { was(); if (ENGINE.T.playing) stop(); };
  for (const k of ["breakdown", "hear", "mic", "ytPlay", "findPlay"]) { const f = ACT[k]; ACT[k] = b => { stop(); f(b); }; }
  addEventListener("resize", wave);
  return { run, stop, draw: () => { if (open && !box.hidden) draw(); } };
})();
