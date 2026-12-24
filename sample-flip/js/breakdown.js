/* The breakdown: for each layer, the original recording, then the flip, then everything so far together. */
(() => {
  const dlg = $("#breakdown"), body = $("#bdBody");
  let stages = [], at = 0, t0 = 0, len = 0, raf = 0, timer = 0;
  const WHITE = "#ffffff";

  function build() {
    const ls = P.layers.filter(l => ENGINE.audio[l.sid] && l.steps.some(Boolean) && l.on.some(Boolean)).sort((a, b) => a.on.indexOf(true) - b.on.indexOf(true));
    const out = [];
    ls.forEach((l, i) => { out.push({ kind: "raw", l }, { kind: "flip", l }); if (i) out.push({ kind: "stack", ls: ls.slice(0, i + 1) }); });
    return out;
  }
  function range(l) {                    // the stretch of the original that the pattern really uses
    const c = l.chops.filter(c => l.steps.includes(c.id)), s = Math.min(...c.map(c => c.s)), a = ENGINE.audio[l.sid];
    return [s, Math.min(a.ch[0].length / a.sr, s + 8, Math.max(...c.map(c => c.e)))];
  }
  function recipe(l) {
    const used = new Set(l.steps.filter(Boolean)).size, w = [`${used} ${used > 1 ? "chops" : "chop"}, replayed in a new pattern`];
    if (l.pitch) w.push(`${Math.abs(l.pitch)} ${Math.abs(l.pitch) > 1 ? "semitones" : "semitone"} ${l.pitch > 0 ? "up" : "down"}`);
    if (l.mode === "match" && Math.abs(l.srcBpm - P.bpm) > 0.5) w.push(`${Math.round(l.srcBpm)} BPM moved to ${Math.round(P.bpm)}`);
    if (l.mode === "tape" && l.pitch) w.push(l.pitch > 0 ? "sped up like a record" : "slowed down like a record");
    if (l.rev) w.push("reversed"); if (l.tone < 0.9) w.push("highs rolled off"); if (l.space > 0.3) w.push("washed in reverb");
    return w.join(", ") + ".";
  }
  function show(i) {
    clearTimeout(timer); cancelAnimationFrame(raf); at = i;
    const st = stages[i], r = ENGINE.rig(); r.hush(); t0 = ENGINE.time() + 0.25;
    dlg.querySelector("[data-act=bdPrev]").disabled = i === 0;
    dlg.querySelector("[data-act=bdNext]").textContent = i === stages.length - 1 ? "Play full song" : "Next";
    $("#bdCount").textContent = `${i + 1} of ${stages.length}`;
    dlg.className = st.l ? "k" + st.l.color : "";
    const step = ENGINE.stepLen(P); let paint;
    if (st.kind === "raw") {
      const s = P.samples.find(s => s.id === st.l.sid), a = ENGINE.audio[s.id], [f, e] = range(st.l); len = e - f;
      body.innerHTML = `<p>The original${s.credit ? ": " + esc(s.credit) : ""}</p><h2>${esc(s.name)}</h2><canvas id="bdWave" role="img" aria-label="Waveform"></canvas><p>${clock(f)} to ${clock(e)}</p>`;
      const i0 = Math.floor(f * a.sr), i1 = Math.floor(e * a.sr); r.play(ENGINE.toBuffer(a.ch.map(x => x.slice(i0, i1)), a.sr), r.out, t0);
      const cv = $("#bdWave"); paintWave(cv, a, f, e, WHITE); const img = document.createElement("canvas"); img.width = cv.width; img.height = cv.height; img.getContext("2d").drawImage(cv, 0, 0);
      paint = t => { const g = cv.getContext("2d"), x = cv.width * clamp(t / len, 0, 1); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.globalAlpha = 0.4; g.drawImage(img, 0, 0); g.globalAlpha = 1; if (x >= 1) g.drawImage(img, 0, 0, x, cv.height, 0, 0, x, cv.height); g.fillStyle = WHITE; g.fillRect(x, 0, 4, cv.height); };
    } else {
      const ls = st.ls || [st.l], n = 16 * (st.ls ? 4 : Math.max(2, st.l.plen)); len = n * step; r.mix(ls, true, true);
      for (let q = 0; q < n; q++) ls.forEach(l => ENGINE.fire(r, P, l, q % l.steps.length, t0 + q * step));
      ls.forEach(l => r.rest(l, t0 + len));
      if (st.l) {
        const l = st.l;
        body.innerHTML = `<p>The flip</p><h2>${esc(l.name)}</h2><div class="bdpat">${l.steps.map(s => `<i class="${s ? "on" : ""}">${s ? l.chops.findIndex(c => c.id === s) + 1 : ""}</i>`).join("")}</div><p>${esc(recipe(l))}</p>`;
      } else {
        const last = ls[ls.length - 1];
        body.innerHTML = `<h2>${ls.length === 2 ? "Put them together" : "Add " + esc(last.name)}</h2><div class="bdstack">${ls.map(l => `<div class="k${l.color}"><span>${esc(l.name)}</span><b>${Array.from({ length: 32 }, (_, i) => `<i class="${l.steps[i % l.steps.length] ? "on" : ""}"></i>`).join("")}</b></div>`).join("")}</div>`;
      }
      const rows = st.l ? [[...body.querySelectorAll(".bdpat i")]] : [...body.querySelectorAll(".bdstack b")].map(b => [...b.children]);
      let was = -1;
      paint = t => { const q = t < 0 ? -1 : Math.floor(t / step); if (q === was) return; was = q; rows.forEach(c => c.forEach((e, i) => e.classList.toggle("now", i === q % c.length))); };
    }
    const loop = () => { paint(ENGINE.time() - t0); raf = requestAnimationFrame(loop); }; loop();
    const wait = () => { const left = t0 + len + 0.15 - ENGINE.time(); timer = left > 0 ? setTimeout(wait, Math.max(30, left * 1000)) : (at < stages.length - 1 ? show(at + 1) : 0); }; wait();
  }
  const end = () => { clearTimeout(timer); cancelAnimationFrame(raf); ENGINE.rig().hush(); ENGINE.remix(P); };
  Object.assign(ACT, {
    breakdown: () => { stages = build(); if (!stages.length) return say("Add a sample and place some chops first."); hush(); ENGINE.stop(); dlg.showModal(); show(0); },
    bdClose: () => dlg.close(), bdPrev: () => show(Math.max(0, at - 1)), bdReplay: () => show(at),
    bdNext: () => { if (at < stages.length - 1) show(at + 1); else { dlg.close(); setTimeout(() => ENGINE.start(P), 60); } }
  });
  dlg.addEventListener("close", end);
  dlg.addEventListener("keydown", e => { if (e.key === "ArrowRight") ACT.bdNext(); if (e.key === "ArrowLeft") ACT.bdPrev(); });
})();
