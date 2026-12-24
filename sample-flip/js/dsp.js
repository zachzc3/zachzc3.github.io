/* Pure audio maths: no page, no Web Audio. Every sample is handled as {sr, ch:[Float32Array,...]}. */
const DSP = (() => {
  const mono = a => {
    if (a.ch.length === 1) return a.ch[0];
    const [l, r] = a.ch, m = new Float32Array(l.length);
    for (let i = 0; i < m.length; i++) m[i] = (l[i] + r[i]) / 2;
    return m;
  };

  /* Varispeed, like a turntable: rate 2 = twice as fast and an octave up. */
  function resample(x, rate) {
    if (Math.abs(rate - 1) < 1e-6) return x;
    const n = Math.max(1, Math.floor(x.length / rate)), out = new Float32Array(n), last = x.length - 1;
    for (let i = 0; i < n; i++) {
      const p = i * rate, k = p | 0, f = p - k;
      const a = x[k > 0 ? k - 1 : 0], b = x[k], c = x[k < last ? k + 1 : last], d = x[k + 2 <= last ? k + 2 : last];
      out[i] = b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
    }
    return out;
  }

  /* WSOLA time stretch: factor 2 = twice as long at the same pitch. */
  function stretch(chs, factor) {
    const len = chs[0].length, N = 2048, H = N / 2, S = 512;
    if (Math.abs(factor - 1) < 0.003 || len < N * 2) return chs;
    const outLen = Math.round(len * factor);
    const m = mono({ ch: chs });
    const win = new Float32Array(N);
    for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N);
    const outs = chs.map(() => new Float32Array(outLen + N));
    const score = (a, b) => {
      let s = 0, e = 1e-9;
      for (let i = 0; i < H; i += 4) { const v = m[b + i] || 0; s += (m[a + i] || 0) * v; e += v * v; }
      return s / Math.sqrt(e);
    };
    let prev = 0;
    for (let o = 0; o < outLen; o += H) {
      let pos = Math.round(o / factor);
      if (o > 0) {
        const want = prev + H, base = pos;
        let best = -Infinity;
        const look = d => {
          const q = base + d;
          if (q < 0 || q >= len) return;
          const v = score(want, q);
          if (v > best) { best = v; pos = q; }
        };
        for (let d = -S; d <= S; d += 8) look(d);
        const c = pos - base;
        for (let d = c - 7; d <= c + 7; d++) look(d);
      }
      chs.forEach((x, c) => {
        const y = outs[c];
        for (let i = 0; i < N; i++) {
          const v = x[pos + i];
          if (v !== undefined) y[o + i] += v * (o === 0 && i < H ? 1 : win[i]);
        }
      });
      prev = pos;
    }
    return outs.map(y => y.slice(0, outLen));
  }

  /* Cut [s,e] seconds out, then pitch, stretch and reverse it. duration = multiplier on length, null = tape. */
  function renderChop(a, s, e, { semis = 0, duration = null, reverse = false }) {
    const i0 = Math.max(0, Math.floor(s * a.sr)), i1 = Math.min(a.ch[0].length, Math.max(i0 + 64, Math.ceil(e * a.sr)));
    let chs = a.ch.slice(0, 2).map(x => x.slice(i0, i1));
    const rate = Math.pow(2, semis / 12);
    chs = chs.map(x => resample(x, rate));
    if (duration !== null) chs = stretch(chs, duration * rate);
    if (reverse) chs = chs.map(x => x.slice().reverse());
    return chs;
  }

  /* How sharply the sound gets louder, 1 value per 512 samples. */
  function flux(a, s, e) {
    const m = mono(a), hop = 512, i0 = Math.floor(s * a.sr), i1 = Math.min(m.length, Math.floor(e * a.sr));
    const n = Math.max(0, Math.floor((i1 - i0) / hop)), env = new Float32Array(n), out = new Float32Array(n);
    for (let k = 0; k < n; k++) {
      let q = 0;
      for (let i = i0 + k * hop + 1, z = i + hop - 1; i < z; i++) { const d = m[i] - 0.6 * m[i - 1]; q += d * d; }
      env[k] = Math.log(1 + 3000 * q / hop);
      out[k] = Math.max(0, env[k] - (k ? env[k - 1] : 0));
    }
    return { v: out, dt: hop / a.sr };
  }

  function onsets(a, s, e, max = 16) {
    const { v, dt } = flux(a, s, e), n = v.length;
    let mean = 0, sd = 0;
    v.forEach(x => mean += x / n); v.forEach(x => sd += (x - mean) ** 2 / n); sd = Math.sqrt(sd);
    const gap = Math.ceil(0.09 / dt), hits = [];
    for (let k = 0; k < n; k++) {
      if (v[k] < mean + sd * 1.2 || v[k] < 0.05) continue;
      let peak = true;
      for (let j = Math.max(0, k - gap); j <= Math.min(n - 1, k + gap); j++) if (v[j] > v[k] || (v[j] === v[k] && j < k)) { peak = false; break; }
      if (peak) hits.push([k, v[k]]);
    }
    return hits.sort((x, y) => y[1] - x[1]).slice(0, max).map(h => Math.max(s, s + h[0] * dt - 0.004)).sort((x, y) => x - y);
  }

  /* Best guess at tempo, 70 to 160 BPM. Null when there is too little to go on. */
  function tempo(a, s = 0, e = 60) {
    const { v, dt } = flux(a, s, Math.min(e, s + 60)), n = v.length;
    if (n * dt < 2) return null;
    let mean = 0; v.forEach(x => mean += x / n);
    const x = v.map(q => q - mean);
    const ac = lag => {
      const k = Math.floor(lag), f = lag - k; let t = 0;
      for (let i = 0; i + k + 1 < n; i++) t += x[i] * (x[i + k] * (1 - f) + x[i + k + 1] * f);
      return t / (n - k);
    };
    let best = null, top = 0;
    for (let b = 70; b <= 160; b += 0.25) {
      const lag = 60 / b / dt;
      let t = ac(lag) + 0.5 * (n > lag * 3 ? ac(lag * 2) : 0) + 0.5 * (n > lag * 5 ? ac(lag * 4) : 0);
      t *= Math.exp(-0.5 * (Math.log2(b / 105) / 0.7) ** 2);
      if (t > top) { top = t; best = b; }
    }
    return best;
  }

  function wav(chs, sr) {
    const n = chs[0].length, c = chs.length, buf = new ArrayBuffer(44 + n * c * 2), d = new DataView(buf);
    const str = (o, s) => { for (let i = 0; i < s.length; i++) d.setUint8(o + i, s.charCodeAt(i)); };
    str(0, "RIFF"); d.setUint32(4, 36 + n * c * 2, true); str(8, "WAVEfmt "); d.setUint32(16, 16, true);
    d.setUint16(20, 1, true); d.setUint16(22, c, true); d.setUint32(24, sr, true); d.setUint32(28, sr * c * 2, true);
    d.setUint16(32, c * 2, true); d.setUint16(34, 16, true); str(36, "data"); d.setUint32(40, n * c * 2, true);
    let o = 44;
    for (let i = 0; i < n; i++) for (let k = 0; k < c; k++) { d.setInt16(o, Math.max(-1, Math.min(1, chs[k][i])) * 32767, true); o += 2; }
    return buf;
  }
  return { mono, resample, stretch, renderChop, flux, onsets, tempo, wav };
})();
if (typeof module !== "undefined") module.exports = DSP;
