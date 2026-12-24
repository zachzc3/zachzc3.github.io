/* Playback. A "rig" is one mixer; the live page, the breakdown and WAV export all use the same one. */
const ENGINE = (() => {
  const SR = 44100;
  let ctx = null, live = null;
  const audio = {};                 // sample id -> {sr, ch}
  let cache = new Map();

  const context = () => {
    if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: SR }); live = rig(ctx); }
    if (ctx.state !== "running") ctx.resume();
    return ctx;
  };
  const decode = async buf => {
    const b = await new OfflineAudioContext(2, 1, SR).decodeAudioData(buf);
    return { sr: b.sampleRate, ch: Array.from({ length: Math.min(2, b.numberOfChannels) }, (_, i) => b.getChannelData(i).slice()) };
  };
  const toBuffer = (chs, sr) => {
    const b = new AudioBuffer({ length: chs[0].length, numberOfChannels: chs.length, sampleRate: sr });
    chs.forEach((x, i) => b.copyToChannel(x, i));
    return b;
  };

  function chopBuffer(l, c, bpm) {
    const a = audio[l.sid]; if (!a) return null;
    const duration = l.mode === "match" ? l.srcBpm / bpm : null, semis = l.pitch + c.p;
    const key = [l.sid, c.s, c.e, semis, duration, l.rev].join("|");
    let b = cache.get(key);
    if (b) cache.delete(key);
    else b = toBuffer(DSP.renderChop(a, c.s, c.e, { semis, duration, reverse: l.rev }), a.sr);
    cache.set(key, b);
    if (cache.size > 160) cache.delete(cache.keys().next().value);
    return b;
  }

  let impulse = null;
  function rig(cx) {
    const out = cx.createGain(), limit = cx.createDynamicsCompressor(), verb = cx.createConvolver();
    out.gain.value = 0.85; limit.threshold.value = -6; limit.ratio.value = 12; limit.attack.value = 0.003; limit.release.value = 0.15;
    if (!impulse) {
      const n = SR * 2, chs = [0, 1].map(() => { const x = new Float32Array(n); let lp = 0; for (let i = 0; i < n; i++) { lp += 0.4 * (Math.random() * 2 - 1 - lp); x[i] = lp * Math.exp(-i / SR * 3.2); } return x; });
      impulse = toBuffer(chs, SR);
    }
    verb.buffer = impulse; verb.connect(out); out.connect(limit); limit.connect(cx.destination);
    const strips = new Map(), voices = new Set();
    function strip(l) {
      let s = strips.get(l.id);
      if (!s) {
        s = { tone: cx.createBiquadFilter(), pan: cx.createStereoPanner(), gain: cx.createGain(), send: cx.createGain(), last: null };
        s.tone.type = "lowpass"; s.tone.connect(s.pan); s.pan.connect(s.gain); s.gain.connect(out); s.gain.connect(s.send); s.send.connect(verb);
        strips.set(l.id, s); set(s, l, 1, true);
      }
      return s;
    }
    function set(s, l, audible, now) {
      const put = (p, v) => now ? p.value = v : p.setTargetAtTime(v, cx.currentTime, 0.015);
      put(s.tone.frequency, 200 * Math.pow(100, l.tone)); put(s.pan.pan, l.pan); put(s.send.gain, l.space * 1.2); put(s.gain.gain, audible ? l.vol : 0);
    }
    /* everyone = ignore mute and solo (used by the breakdown) */
    function mix(layers, everyone, now) {
      const solo = layers.some(l => l.solo);
      layers.forEach(l => set(strip(l), l, everyone || (!l.mute && (!solo || l.solo)), now));
    }
    function choke(s, t) {
      const v = s.last; if (!v || v.end <= t) return;
      v.cut.gain.setValueAtTime(1, t); v.cut.gain.linearRampToValueAtTime(0, t + 0.008); v.src.stop(t + 0.02); s.last = null;
    }
    function play(buffer, dest, t) {
      const src = cx.createBufferSource(), cut = cx.createGain(), env = cx.createGain(), d = buffer.duration, f = Math.min(0.006, d / 4);
      src.buffer = buffer; src.connect(env); env.connect(cut); cut.connect(dest);
      env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(1, t + f / 2);
      env.gain.setValueAtTime(1, t + d - f); env.gain.linearRampToValueAtTime(0, t + d);
      src.start(t);
      const v = { src, cut, end: t + d }; voices.add(v); src.onended = () => { voices.delete(v); cut.disconnect(); };
      return v;
    }
    return {
      mix, play, out,
      hit(l, c, t, bpm) {
        const b = chopBuffer(l, c, bpm); if (!b) return;
        const s = strip(l); if (!l.overlap) choke(s, t);
        s.last = play(b, s.tone, t);
      },
      rest(l, t) { choke(strip(l), t); },
      hush() {
        const t = cx.currentTime;
        voices.forEach(v => { try { v.cut.gain.cancelScheduledValues(t); v.cut.gain.setTargetAtTime(0, t, 0.006); v.src.stop(t + 0.04); } catch (e) {} });
        strips.forEach(s => s.last = null);
      }
    };
  }

  /* ---- reading the song ---- */
  const stepLen = P => 60 / P.bpm / 4;
  const late = (P, step) => step % 2 ? stepLen(P) * P.swing / 100 * 0.66 : 0;
  /* Position in a layer's pattern at a song step. The pattern restarts wherever the layer comes back in. */
  function patternStep(l, step) {
    const bar = Math.floor(step / 16); if (!l.on[bar]) return -1;
    let from = bar; while (from > 0 && l.on[from - 1]) from--;
    return (step - from * 16) % (l.plen * 16);
  }
  function fire(r, P, l, ps, t) {
    const c = l.steps[ps] && l.chops.find(c => c.id === l.steps[ps]);
    if (c) r.hit(l, c, t + late(P, ps), P.bpm);
  }
  function fireSong(r, P, step, t) {
    P.layers.forEach(l => {
      const ps = patternStep(l, step);
      if (ps >= 0) fire(r, P, l, ps, t);
      else if (step % 16 === 0) r.rest(l, t);
    });
  }

  /* ---- transport ---- */
  const T = { playing: false, only: null, step: 0, loop: true };
  let next = 0, timer = null, log = [], getP = null;
  function tick() {
    const P = getP(), ahead = document.hidden ? 1.3 : 0.14;
    const l = T.only && P.layers.find(x => x.id === T.only);
    if (T.only && !l) return stop();
    if (next < ctx.currentTime - 0.3) next = ctx.currentTime + 0.05;
    while (next < ctx.currentTime + ahead) {
      const total = l ? l.plen * 16 : P.bars * 16;
      if (T.step >= total) { if (!l && !T.loop) { if (ctx.currentTime > next) stop(); return; } T.step = 0; }
      if (l) fire(live, P, l, T.step, next); else fireSong(live, P, T.step, next);
      log.push({ step: T.step, t: next }); if (log.length > 64) log.shift();
      T.step++; next += stepLen(P);
    }
  }
  function start(P, { only = null, from = 0 } = {}) {
    context(); clearInterval(timer); live.hush();
    Object.assign(T, { playing: true, only, step: from }); log = []; next = ctx.currentTime + 0.08;
    remix(P); tick(); timer = setInterval(tick, 30); T.onchange && T.onchange();
  }
  function stop() {
    clearInterval(timer); if (live) live.hush();
    const was = T.playing; T.playing = false; T.only = null; log = []; if (was && T.onchange) T.onchange();
  }
  const remix = P => { if (live) live.mix(P.layers, false); if (live && T.only) { const l = P.layers.find(x => x.id === T.only); if (l) live.mix([{ ...l, solo: false, mute: false }], true); } };
  function now() {                  // the step being heard, or -1
    if (!T.playing) return -1;
    const t = ctx.currentTime; let s = -1;
    for (const e of log) if (e.t <= t) s = e.step;
    return s;
  }
  function nearest() {              // the step closest to now, for recording taps
    if (!T.playing || !log.length) return -1;
    const t = ctx.currentTime - (ctx.outputLatency || 0);
    return log.reduce((a, b) => Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a).step;
  }

  async function exportWav(P) {
    const len = P.bars * 16 * stepLen(P), cx = new OfflineAudioContext(2, Math.ceil((len + 2.5) * SR), SR), r = rig(cx);
    r.mix(P.layers, false, true);
    for (let s = 0; s < P.bars * 16; s++) { fireSong(r, P, s, s * stepLen(P)); if (s % 64 === 63) await new Promise(f => setTimeout(f)); }
    P.layers.forEach(l => r.rest(l, len));
    const b = await cx.startRendering();
    return DSP.wav([b.getChannelData(0), b.getChannelData(1)], SR);
  }
  return {
    SR, audio, context, decode, toBuffer, chopBuffer, stepLen, patternStep, fire, T, start, stop, remix, now, nearest, exportWav,
    bind(f) { getP = f; }, rig: () => { context(); return live; }, time: () => ctx ? ctx.currentTime : 0
  };
})();
