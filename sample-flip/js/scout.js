/* Finds parts of a recording that are likely to sample well. Runs as a worker so the page stays responsive.
   Input {sr, ch:[mono]}. Output {bpm, picks:[{kind, s, e, bars, bpm, match}]}, times in seconds. */
if (typeof importScripts === "function") importScripts("dsp.js?v=3");
const SCOUT_CORE = (D => {
  const N = 2048, HOP = 1024, BANDS = 10;
  function fft(re, im, cos, sin) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { const t = re[i]; re[i] = re[j]; re[j] = t; } }
    for (let len = 2; len <= n; len <<= 1) {
      const h = len >> 1, st = n / len;
      for (let i = 0; i < n; i += len) for (let k = 0; k < h; k++) {
        const c = cos[k * st], s = sin[k * st], a = i + k, b = a + h, x = re[b] * c - im[b] * s, y = re[b] * s + im[b] * c;
        re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y;
      }
    }
  }
  /* Per frame: loudness, how much of the sound is held rather than struck, notes, and tone colour. */
  function frames(m, sr0) {
    const x = new Float32Array(m.length >> 1), sr = sr0 / 2; for (let i = 0; i < x.length; i++) x[i] = (m[2 * i] + m[2 * i + 1]) / 2;
    const n = Math.max(0, Math.floor((x.length - N) / HOP) + 1), K = N / 2, cos = new Float32Array(K), sin = new Float32Array(K), win = new Float32Array(N);
    for (let i = 0; i < K; i++) { cos[i] = Math.cos(2 * Math.PI * i / N); sin[i] = -Math.sin(2 * Math.PI * i / N); }
    for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N);
    const note = new Int8Array(K).fill(-1), band = new Int8Array(K);
    for (let k = 1; k < K; k++) { const f = k * sr / N; if (f > 100 && f < 2000) note[k] = ((Math.round(12 * Math.log2(f / 440)) % 12) + 12) % 12; band[k] = Math.max(0, Math.min(BANDS - 1, Math.floor(Math.log2(f / 40) * BANDS / 8.2))); }
    const rms = new Float32Array(n), held = new Float32Array(n), air = new Float32Array(n), bright = Math.round(3000 * N / sr), feat = [], ring = [], G = 3, re = new Float32Array(N), im = new Float32Array(N);
    for (let t = 0; t < n; t++) {
      let e = 0; for (let i = 0; i < N; i++) { const v = x[t * HOP + i]; e += v * v; re[i] = v * win[i]; im[i] = 0; } rms[t] = Math.sqrt(e / N);
      fft(re, im, cos, sin); const mag = new Float32Array(K), f = new Float32Array(12 + BANDS);
      for (let k = 2; k < K; k++) { const v = mag[k] = Math.sqrt(re[k] * re[k] + im[k] * im[k]); if (note[k] >= 0) f[note[k]] += v; f[12 + band[k]] += v * v; }
      for (let k = bright; k < K; k++) air[t] += mag[k];
      let c = 1e-9; for (let k = 0; k < 12; k++) c = Math.max(c, f[k]); for (let k = 0; k < 12; k++) f[k] /= c;
      for (let k = 12; k < f.length; k++) f[k] = Math.log(f[k] + 1e-3);
      feat.push(f); ring.push(mag); if (ring.length > 2 * G + 1) ring.shift();
      if (ring.length === 2 * G + 1) { const a = ring[0], b = ring[G], d = ring[2 * G]; let h = 0, s = 1e-9; for (let k = 2; k < K; k++) { h += Math.min(a[k], b[k], d[k]); s += b[k]; } held[t - G] = h / s; }
    }
    return { rms, held, air, feat, dt: HOP / sr, n };
  }
  /* Beat tracking by dynamic programming, so it follows a live drummer who drifts. */
  function beats(v, dt, bpm) {
    const n = v.length, f = new Float32Array(n), sc = new Float32Array(n), from = new Int32Array(n).fill(-1), p = 60 / bpm / dt; let sd = 0;
    for (let i = 0; i < n; i++) { for (let j = -2; j <= 2; j++) f[i] += (v[i + j] || 0) * [1, 0.7, 0.25][Math.abs(j)]; sd += f[i] * f[i] / n; } sd = Math.sqrt(sd) || 1;
    const lo = Math.round(p * 0.6), hi = Math.round(p * 1.7), pen = new Float32Array(hi + 1); for (let g = lo; g <= hi; g++) pen[g] = 120 * Math.log(g / p) ** 2;
    for (let i = 0; i < n; i++) { let b = 0, w = -1; for (let g = lo; g <= hi && g <= i; g++) { const q = sc[i - g] - pen[g]; if (q > b) { b = q; w = i - g; } } sc[i] = f[i] / sd + b; from[i] = w; }
    let i = n - 1; for (let j = Math.max(0, n - Math.round(p * 1.2)); j < n; j++) if (sc[j] > sc[i]) i = j;
    const out = []; for (; i >= 0; i = from[i]) out.push(i); return out.reverse();
  }
  const cos = (a, b) => { let s = 0, x = 1e-9, y = 1e-9; for (let i = 0; i < a.length; i++) { s += a[i] * b[i]; x += a[i] * a[i]; y += b[i] * b[i]; } return s / Math.sqrt(x * y); };

  function scout(a) {
    const m = a.ch[0], d = m.length / a.sr, F = frames(m, a.sr), fx = D.flux(a, 0, d), none = { bpm: null, picks: [] };
    if (d < 4 || F.n < 20) return none;
    const from = d > 90 ? d * 0.3 : 0, bpm = D.tempo(a, from, d); if (!bpm) return none;
    const grid = beats(fx.v, fx.dt, bpm);
    if (grid.length < 9) return none;
    /* land each beat just before the nearest real hit */
    const snap = grid.map(i => { let b = i; for (let j = i - 3; j <= i + 3; j++) if ((fx.v[j] || 0) > (fx.v[b] || 0)) b = j; return Math.max(0, b * fx.dt - 0.004); });
    const loud = Float32Array.from(F.rms).sort()[Math.floor(F.n * 0.9)] || 1;
    const span = (s, e) => {
      const i0 = Math.min(F.n - 1, Math.round(s / F.dt)), i1 = Math.min(F.n, Math.max(i0 + 1, Math.round(e / F.dt))), f = new Float32Array(12 + BANDS); let r = 0, h = 0, w = 1e-9, a = 0;
      for (let t = i0; t < i1; t++) { r += F.rms[t]; h += F.held[t] * F.rms[t]; w += F.rms[t]; a += F.air[t] / (i1 - i0); for (let k = 0; k < f.length; k++) f[k] += F.feat[t][k] / (i1 - i0); }
      return { f, rms: r / (i1 - i0) / loud, held: h / w, air: a };
    };
    const B = snap.slice(0, -1).map((s, i) => span(s, snap[i + 1])), dim = 12 + BANDS;
    for (let k = 0; k < dim; k++) { let mu = 0, sd = 0; B.forEach(b => mu += b.f[k] / B.length); B.forEach(b => sd += (b.f[k] - mu) ** 2 / B.length); sd = Math.max(Math.sqrt(sd), 0.05); B.forEach(b => b.f[k] = (b.f[k] - mu) / sd * (k < 12 ? 1 : 1.1)); }
    /* how struck each beat is: sharp rises in the fine-grained envelope */
    B.forEach((b, i) => { let q = 0; for (let j = Math.round(snap[i] / fx.dt); j < snap[i + 1] / fx.dt; j++) q = Math.max(q, fx.v[j] || 0); b.hit = q; });
    /* which beat is "one": where notes and tone change most */
    let one = 0, top = -1; for (let o = 0; o < 4; o++) { let q = 0, c = 0; for (let i = o || 4; i < B.length; i += 4) { q += 1 - cos(B[i].f, B[i - 1].f) + 0.15 * B[i].rms; c++; } if (c && q / c > top) { top = q / c; one = o; } }
    const avg = (i, n, g) => { let s = 0; for (let k = i; k < i + n; k++) s += g(B[k], k); return s / n; };
    const same = (i, j, n) => avg(i, n, (b, k) => j + k - i < B.length && j + k - i >= 0 ? cos(b.f, B[j + k - i].f) : 0);
    const C = [];
    for (const bars of [1, 2, 4]) for (let i = one, n = bars * 4; i + n <= B.length; i += 4) {
      const rms = avg(i, n, b => b.rms); if (rms < 0.12) continue;
      const len = snap[i + n] - snap[i], held = avg(i, n, b => b.held), hit = avg(i, n, b => b.hit);
      let uneven = 0; for (let k = i; k < i + n; k++) uneven = Math.max(uneven, Math.abs((snap[k + 1] - snap[k]) / (len / n) - 1)); if (uneven > 0.25) continue;
      const rep = Math.max(i + 2 * n <= B.length ? same(i, i + n, n) : 0, i >= n ? same(i, i - n, n) : 0);
      const minHeld = Math.min(...B.slice(i, i + n).map(b => b.held)), maxHeld = Math.max(...B.slice(i, i + n).map(b => b.held)), air = avg(i, n, b => b.air), maxAir = Math.max(...B.slice(i, i + n).map(b => b.air));
      C.push({ i, n, bars, s: snap[i], e: snap[i + n], bpm: n * 60 / len, rms, held, hit, rep, minHeld, maxHeld, air, maxAir });
    }
    const picks = [], clash = (c, p) => Math.min(c.e, p.e) - Math.max(c.s, p.s) > 0.3 * Math.min(c.e - c.s, p.e - p.s);
    const take = (kind, max, list, score) => {
      const got = [];
      for (const c of list.map(c => ({ ...c, kind, q: score(c) })).sort((x, y) => y.q - x.q)) {
        if (got.length >= max) break;
        if (picks.some(p => clash(c, p)) || got.some(p => c.n && same(c.i, p.i, Math.min(c.n, p.n)) > 0.8)) continue;
        got.push(c); picks.push(c);
      }
    };
    const airs = B.map(b => b.air).sort((x, y) => x - y), fizz = airs[Math.floor(airs.length * 0.7)] || 1;      // the usual amount of hats and snare
    const hits = B.map(b => b.hit).sort((x, y) => x - y), busy = hits[Math.floor(hits.length * 0.75)] || 1;
    take("drums", 2, C.filter(c => c.held < 0.36 && c.maxHeld < 0.47 && c.hit > 0.5 * busy), c => 1 - c.held + 0.2 * c.rep + 0.03 * c.bars);
    take("melody", 3, C.filter(c => c.bars > 1 && c.held > 0.4 && c.minHeld > 0.3 && c.air < 0.4 * fizz && c.maxAir < 0.7 * fizz), c => c.held + 0.5 * (1 - c.air / fizz) + 0.15 * c.rep + 0.1 * Math.min(1, c.rms) + 0.02 * c.bars);
    take("loop", 3, C.filter(c => c.bars > 1 && c.rep > 0.3), c => c.rep + 0.15 * Math.min(1, c.rms) + 0.03 * c.bars);
    /* single hits: a sharp start out of near quiet, left alone to ring */
    const on = D.onsets(a, 0, d, 4000), shots = [], level = (s, e) => { let q = 0, i0 = Math.max(0, Math.floor(s * a.sr)), i1 = Math.min(m.length, Math.floor(e * a.sr)); for (let i = i0; i < i1; i++) q += m[i] * m[i]; return Math.sqrt(q / Math.max(1, i1 - i0)) / loud; };
    on.forEach((s, i) => { const e = Math.min(on[i + 1] ?? d, s + 1.6, d); if (e - s < 0.3) return; const before = level(s - 0.06, s - 0.005), peak = level(s + 0.004, s + 0.08); if (peak < 0.35 || before > peak * 0.2) return; shots.push({ i: -1, n: 0, bars: 0, s, e, bpm: null, rep: 0, q0: Math.min(1, peak) + 0.5 * Math.min(1, e - s) - before / peak }); });
    const used = picks.splice(0); take("hit", 2, shots, c => c.q0); picks.push(...used);
    return { bpm, picks: picks.sort((x, y) => x.s - y.s).map(({ kind, s, e, bars, bpm, rep, held }) => ({ kind, s, e, bars, bpm, rep, held })) };
  }
  return { scout };
})(typeof DSP !== "undefined" ? DSP : require("./dsp.js"));
if (typeof module !== "undefined") module.exports = SCOUT_CORE;
else self.onmessage = e => { try { postMessage(SCOUT_CORE.scout(e.data)); } catch (x) { postMessage({ error: String(x) }); } };
