/* The starter sounds and starter song. Everything is synthesised here, so there is nothing to license. */
const DEMO = (() => {
  const SR = 44100, hz = n => 440 * Math.pow(2, (n - 69) / 12);
  const rng = seed => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
  const blank = s => new Float32Array(Math.round(s * SR));
  const finish = (x, peak = 0.8) => {
    let m = 0; for (const v of x) m = Math.max(m, Math.abs(v));
    for (let i = 0; i < x.length; i++) x[i] *= peak / m;
    return { sr: SR, ch: [x] };
  };
  function pluck(out, t, note, vel, dur, r) {
    const P = SR / hz(note), n = Math.floor(P), line = new Float32Array(n), o = Math.floor(t * SR);
    let lp = 0;
    for (let i = 0; i < n; i++) { lp += 0.45 * (r() - lp); line[i] = lp; }
    let k = 0, last = 0;
    for (let i = 0; i < dur * SR && o + i < out.length; i++) {
      const v = line[k], y = 0.5 * (v + last) * 0.9965; last = v; line[k] = y; k = (k + 1) % n;
      out[o + i] += v * vel * Math.min(1, (dur * SR - i) / 2000);
    }
  }
  function guitar() {                       // 2 bars at 84 BPM: Am | F G
    const b = 60 / 84, x = blank(b * 8), r = rng(7);
    [45, 57, 60, 64, 52, 60, 59, 57, 41, 57, 60, 65, 43, 59, 62, 67].forEach((n, i) => {
      pluck(x, i * b / 2 + 0.002, n, i % 4 ? 0.7 : 1, i % 4 ? 1.3 : 2, r);
      if (i % 4 === 2) pluck(x, i * b / 2 + 0.018, n - 3 - (i === 6 ? 1 : 0), 0.4, 1, r);
    });
    return finish(x);
  }
  function drums() {                        // 2-bar break at 92 BPM
    const b = 60 / 92, x = blank(b * 8), r = rng(21);
    const add = (t, d, f) => { const o = Math.floor(t * SR); for (let i = 0; i < d * SR && o + i < x.length; i++) x[o + i] += f(i / SR); };
    const kick = (t, v = 1) => add(t, 0.32, s => v * Math.sin(2 * Math.PI * (48 * s + 5.5 * (1 - Math.exp(-s * 32)))) * Math.exp(-s * 11));
    const snare = (t, v = 1) => { let h = 0; add(t, 0.24, s => { const n = r(); h += 0.35 * (n - h); return v * ((n - h * 0.5) * 0.55 * Math.exp(-s * 19) + 0.5 * Math.sin(2 * Math.PI * 186 * s) * Math.exp(-s * 26)); }); };
    const hat = (t, v = 1, d = 60) => { let p = 0; add(t, 0.12, s => { const n = r(), y = n - p; p = n; return v * 0.2 * y * Math.exp(-s * d); }); };
    [0, 2.5, 4, 5.75, 6.5].forEach((q, i) => kick(q * b + 0.002, i % 2 ? 0.8 : 1));
    [1, 3, 5, 7].forEach(q => snare(q * b + 0.002)); [3.75, 7.5].forEach(q => snare(q * b, 0.3));
    for (let i = 0; i < 16; i++) hat(i * b / 2 + 0.002, i % 2 ? 0.7 : 1, i === 15 ? 18 : 60);
    for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * 1.5) + r() * 0.004;
    return finish(x);
  }
  function bells() {                        // toy xylophone, 2 bars at 110 BPM
    const b = 60 / 110, x = blank(b * 8);
    [[0, 76], [1, 72], [1.5, 74], [2, 69], [3.5, 71], [4, 72], [5, 69], [6, 71], [6.5, 74], [7, 67]].forEach(([q, n]) => {
      const f = hz(n), o = Math.floor((q * b + 0.002) * SR);
      for (let i = 0; i < 0.9 * SR && o + i < x.length; i++) {
        const s = i / SR;
        x[o + i] += Math.sin(2 * Math.PI * f * s) * Math.exp(-s * 7) + 0.35 * Math.sin(2 * Math.PI * f * 3.93 * s) * Math.exp(-s * 22) + 0.12 * Math.sin(2 * Math.PI * f * 9.2 * s) * Math.exp(-s * 60);
      }
    });
    return finish(x, 0.7);
  }
  function choir() {                        // sung "ah" on an open fifth
    const x = blank(4.8);
    [45, 57, 64, 69].forEach((n, v) => [-0.07, 0.06].forEach((det, d) => {
      const f = hz(n + det); let ph = v * 1.3 + d;
      const amps = []; for (let h = 1; h * f < 4200; h++) amps.push(([[750, 130, 1], [1150, 150, 0.6], [2700, 260, 0.2]].reduce((a, [c, w, g]) => a + g * Math.exp(-(((h * f - c) / w) ** 2) / 2), 0.05)) / Math.sqrt(h));
      for (let i = 0; i < x.length; i++) {
        const s = i / SR; ph += 2 * Math.PI * f * (1 + 0.004 * Math.sin(2 * Math.PI * 5.1 * s + v)) / SR;
        let y = 0; for (let h = 0; h < amps.length; h++) y += amps[h] * Math.sin(ph * (h + 1));
        x[i] += y * Math.min(1, s / 0.25) * Math.min(1, (4.8 - s) / 0.8);
      }
    }));
    return finish(x, 0.6);
  }
  function bass() {
    const x = blank(1.4), f = hz(33);
    for (let i = 0; i < x.length; i++) {
      const s = i / SR; let y = 0;
      for (let h = 1; h < 7; h++) y += Math.sin(2 * Math.PI * f * h * s) / h * Math.exp(-s * (1.4 + h * 1.6));
      x[i] = Math.tanh(y * 1.3) * Math.min(1, s / 0.004) * Math.min(1, (1.4 - s) / 0.1);
    }
    return finish(x);
  }
  const make = { guitar, drums, bells, choir, bass };
  const samples = [
    { id: "demo-guitar", demo: "guitar", name: "Nylon guitar", credit: "Starter sound, 84 BPM" },
    { id: "demo-drums", demo: "drums", name: "Dusty break", credit: "Starter sound, 92 BPM" },
    { id: "demo-bass", demo: "bass", name: "One bass note", credit: "Starter sound" },
    { id: "demo-bells", demo: "bells", name: "Toy xylophone", credit: "Starter sound, 110 BPM" },
    { id: "demo-choir", demo: "choir", name: "Choir", credit: "Starter sound" }
  ];
  const cut = (n, len, p = []) => Array.from({ length: n }, (_, i) => ({ id: "c" + i, s: i * len / n, e: (i + 1) * len / n, p: p[i] || 0 }));
  const pat = (n, o) => Array.from({ length: n }, (_, i) => i in o ? "c" + o[i] : null);
  const on = (from, to) => Array.from({ length: 16 }, (_, i) => i >= from && i < to);
  const base = { pan: 0, mute: false, solo: false, overlap: false, rev: false, tone: 1, space: 0, plen: 2 };
  const project = () => ({
    name: "Starter song", bpm: 100, swing: 10, bars: 16, samples: samples.map(s => ({ ...s })),
    layers: [
      { ...base, id: "l1", name: "Guitar, sped up", sid: "demo-guitar", color: 0, vol: 0.8, mode: "tape", srcBpm: 84, pitch: 3, space: 0.2, chops: cut(8, 60 / 84 * 8), steps: pat(32, { 0: 0, 4: 1, 8: 0, 12: 3, 16: 4, 20: 5, 24: 6, 28: 7 }), on: on(0, 16) },
      { ...base, id: "l2", name: "Drums, rechopped", sid: "demo-drums", color: 1, vol: 0.75, mode: "match", srcBpm: 92, pitch: -1, chops: cut(8, 60 / 92 * 8), steps: pat(32, { 0: 0, 4: 1, 8: 2, 12: 1, 16: 4, 20: 5, 22: 0, 24: 6, 28: 5, 30: 5 }), on: on(4, 16) },
      { ...base, id: "l3", name: "Bass, one note replayed", sid: "demo-bass", color: 2, vol: 0.75, mode: "tape", srcBpm: 100, pitch: 3, tone: 0.7, chops: [0, -4, -2].map((p, i) => ({ id: "c" + i, s: 0, e: 1.4, p })), steps: pat(32, { 0: 0, 6: 0, 10: 0, 16: 1, 22: 1, 24: 2, 30: 2 }), on: on(4, 16) },
      { ...base, id: "l4", name: "Xylophone", sid: "demo-bells", color: 3, vol: 0.5, pan: 0.25, mode: "match", srcBpm: 110, pitch: 3, space: 0.35, chops: cut(4, 60 / 110 * 8), steps: pat(32, { 0: 0, 8: 1, 16: 2, 24: 3 }), on: on(8, 16) },
      { ...base, id: "l5", name: "Choir, reversed", sid: "demo-choir", color: 4, vol: 0.4, pan: -0.2, rev: true, mode: "tape", srcBpm: 100, pitch: 3, space: 0.6, chops: cut(1, 4.8), steps: pat(32, { 0: 0 }), on: on(12, 16) }
    ]
  });
  return { make, samples, project };
})();
