/* Encore karaoke engine: pitch detection, melody learning, note charts, scoring.
   Works in the browser (window.Encore) and in Node (module.exports) for tests. */
(function (root) {
  'use strict';

  const A4 = 440;
  const hzToMidi = f => 69 + 12 * Math.log2(f / A4);
  const midiToHz = m => A4 * Math.pow(2, (m - 69) / 12);
  const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const midiName = m => NOTE_NAMES[((Math.round(m) % 12) + 12) % 12] + (Math.floor(Math.round(m) / 12) - 1);
  function nameToMidi(s) {
    const m = /^([A-Ga-g])([#b]?)(-?\d)$/.exec(s.trim());
    if (!m) return NaN;
    const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1].toUpperCase()];
    const acc = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
    return (parseInt(m[3], 10) + 1) * 12 + base + acc;
  }
  // distance between two pitches ignoring octave (0..6 semitones)
  function octaveDist(a, b) {
    let d = (a - b) % 12; if (d < 0) d += 12;
    return d > 6 ? 12 - d : d;
  }
  // move pitch p into the octave nearest to target
  function foldTo(p, target) {
    let x = p;
    while (x - target > 6) x -= 12;
    while (target - x > 6) x += 12;
    return x;
  }

  /* ---------------- Mic pitch: YIN ---------------- */
  function yin(buf, sr, opts) {
    opts = opts || {};
    const thr = opts.threshold || 0.13, fmin = opts.fmin || 70, fmax = opts.fmax || 1100;
    const N = buf.length, W = N >> 1;
    const tauMin = Math.max(2, Math.floor(sr / fmax));
    const tauMax = Math.min(W - 1, Math.floor(sr / fmin));
    const d = new Float32Array(tauMax + 2);
    for (let tau = 1; tau <= tauMax + 1; tau++) {
      let s = 0;
      for (let i = 0; i < W; i++) { const v = buf[i] - buf[i + tau]; s += v * v; }
      d[tau] = s;
    }
    // cumulative mean normalised difference
    let run = 0; d[0] = 1;
    for (let tau = 1; tau <= tauMax + 1; tau++) { run += d[tau]; d[tau] = run > 0 ? d[tau] * tau / run : 1; }
    let tau = -1;
    for (let t = tauMin; t <= tauMax; t++) {
      if (d[t] < thr) { while (t + 1 <= tauMax && d[t + 1] < d[t]) t++; tau = t; break; }
    }
    if (tau < 0) return null;
    const a = d[tau - 1], b = d[tau], c = d[tau + 1];
    const den = a - 2 * b + c;
    const shift = den !== 0 ? 0.5 * (a - c) / den : 0;
    const f = sr / (tau + Math.max(-1, Math.min(1, shift)));
    return { hz: f, midi: hzToMidi(f), clarity: 1 - b };
  }
  function rms(buf) { let s = 0; for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i]; return Math.sqrt(s / buf.length); }
  // halve the sample rate (simple 2-tap average) for cheaper YIN
  function decimate2(src, out) {
    const n = src.length >> 1;
    for (let i = 0; i < n; i++) out[i] = 0.5 * (src[2 * i] + src[2 * i + 1]);
    return out;
  }

  /* ---------------- FFT (radix 2, in place) ---------------- */
  function makeFFT(N) {
    const rev = new Uint32Array(N);
    const bits = Math.log2(N);
    for (let i = 0; i < N; i++) { let r = 0, x = i; for (let b = 0; b < bits; b++) { r = (r << 1) | (x & 1); x >>= 1; } rev[i] = r; }
    const cos = new Float64Array(N / 2), sin = new Float64Array(N / 2);
    for (let i = 0; i < N / 2; i++) { cos[i] = Math.cos(-2 * Math.PI * i / N); sin[i] = Math.sin(-2 * Math.PI * i / N); }
    return function fft(re, im) {
      for (let i = 0; i < N; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
      for (let size = 2; size <= N; size <<= 1) {
        const half = size >> 1, step = N / size;
        for (let i = 0; i < N; i += size) {
          for (let j = 0, k = 0; j < half; j++, k += step) {
            const a = i + j, b = a + half;
            const tr = re[b] * cos[k] - im[b] * sin[k];
            const ti = re[b] * sin[k] + im[b] * cos[k];
            re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
          }
        }
      }
    };
  }

  /* ---------------- Melody learner ----------------
     Listens to a stereo song (live tab audio or a decoded file) and tracks the
     main vocal pitch. Vocals are usually mixed in the centre, so each bin is
     weighted by how alike the left and right channels are, then a harmonic sum
     picks the strongest pitch between G2 and C6. */
  class MelodyLearner {
    constructor(inputRate) {
      this.dec = inputRate >= 32000 ? 2 : 1;
      this.sr = inputRate / this.dec;
      this.N = 2048;
      this.hop = Math.round(this.sr * 0.02);
      this.ringL = new Float32Array(this.N); this.ringR = new Float32Array(this.N);
      this.pos = 0; this.filled = 0; this.sinceHop = 0;
      this.carryL = 0; this.carryR = 0; this.carryOn = false;
      this.fft = makeFFT(this.N);
      this.re = new Float64Array(this.N); this.im = new Float64Array(this.N);
      this.win = new Float64Array(this.N);
      for (let i = 0; i < this.N; i++) this.win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (this.N - 1));
      this.binHz = this.sr / this.N;
      this.kLo = Math.max(1, Math.floor(70 / this.binHz));
      this.kHi = Math.min(this.N / 2 - 2, Math.ceil(5000 / this.binHz));
      this.mag = new Float64Array(this.N / 2);
      // candidate pitches every 10 cents from G2 (43) to C6 (84)
      this.cands = [];
      for (let m = 43; m <= 84; m += 0.1) this.cands.push(m);
      this.candBins = this.cands.map(m => {
        const f = midiToHz(m), arr = [];
        for (let h = 1; h <= 10; h++) { const k = h * f / this.binHz; if (k >= this.kHi) break; arr.push(k); }
        return arr;
      });
      this.hw = []; for (let h = 0; h < 10; h++) this.hw.push(Math.pow(0.82, h));
      this.frames = { t: [], p: [], s: [], r: [], e: [] };
    }
    // L, R: Float32Array chunks; t0: song time of the first sample; rate: playback speed
    push(L, R, t0, rate) {
      rate = rate || 1;
      const inRate = this.sr * this.dec;
      R = R || L;
      for (let i = 0; i < L.length; i++) {
        let l = L[i], r = R[i];
        if (this.dec === 2) {
          if (!this.carryOn) { this.carryL = l; this.carryR = r; this.carryOn = true; continue; }
          l = 0.5 * (l + this.carryL); r = 0.5 * (r + this.carryR); this.carryOn = false;
        }
        this.ringL[this.pos] = l; this.ringR[this.pos] = r;
        this.pos = (this.pos + 1) % this.N;
        if (this.filled < this.N) this.filled++;
        if (++this.sinceHop >= this.hop && this.filled === this.N) {
          this.sinceHop = 0;
          const tNewest = t0 + (i / inRate) * rate;
          this._frame(tNewest - (this.N / 2) / this.sr * rate);
        }
      }
    }
    _frame(t) {
      const N = this.N, re = this.re, im = this.im, w = this.win;
      for (let i = 0; i < N; i++) { const j = (this.pos + i) % N; re[i] = this.ringL[j] * w[i]; im[i] = this.ringR[j] * w[i]; }
      this.fft(re, im);
      const mag = this.mag; let tot = 0, cen = 0;
      for (let k = this.kLo; k <= this.kHi; k++) {
        const kr = N - k;
        const Lr = 0.5 * (re[k] + re[kr]), Li = 0.5 * (im[k] - im[kr]);
        const Rr = 0.5 * (im[k] + im[kr]), Ri = -0.5 * (re[k] - re[kr]);
        const Mr = Lr + Rr, Mi = Li + Ri, Sr = Lr - Rr, Si = Li - Ri;
        const mM = Math.hypot(Mr, Mi), mS = Math.hypot(Sr, Si);
        let c = mM / (mM + mS + 1e-12); // 1 = centre, 0.5 = one side, 0 = out of phase
        c = Math.max(0, (c - 0.55) / 0.45); c = c * c;
        const v = mM * c;
        tot += mM; cen += v;
        mag[k] = Math.sqrt(v);
      }
      let best = -1, bestS = 0, sum = 0;
      const cb = this.candBins, hw = this.hw, bin = this.binHz;
      for (let ci = 0; ci < cb.length; ci++) {
        const ks = cb[ci]; let s = 0;
        for (let h = 0; h < ks.length; h++) {
          const k = Math.round(ks[h]);
          let m = mag[k]; if (mag[k - 1] > m) m = mag[k - 1]; if (mag[k + 1] > m) m = mag[k + 1];
          s += hw[h] * m;
        }
        sum += s;
        if (s > bestS) { bestS = s; best = ci; }
      }
      const mean = sum / cb.length;
      const fr = this.frames;
      fr.t.push(t);
      fr.p.push(best >= 0 ? this.cands[best] : NaN);
      fr.s.push(bestS);
      fr.r.push(mean > 0 ? bestS / mean : 0);
      fr.e.push(tot > 0 ? cen / tot : 0);
      void bin;
    }
    // turn raw frames into a voiced pitch track
    finish() {
      const fr = this.frames, n = fr.t.length;
      if (!n) return { t: [], p: [] };
      const sorted = fr.s.slice().sort((a, b) => a - b);
      const pct = q => sorted[Math.min(n - 1, Math.floor(q * n))];
      const thrS = Math.max(pct(0.35), 0.22 * pct(0.97));
      const p = new Array(n);
      for (let i = 0; i < n; i++) {
        const voiced = fr.s[i] >= thrS && fr.r[i] >= 1.9 && fr.e[i] >= 0.18;
        p[i] = voiced ? fr.p[i] : NaN;
      }
      // fold octave jumps toward the local median
      const med = (arr) => { const a = arr.filter(x => !isNaN(x)).sort((x, y) => x - y); return a.length ? a[a.length >> 1] : NaN; };
      const q = p.slice();
      for (let i = 0; i < n; i++) {
        if (isNaN(p[i])) continue;
        const m = med(p.slice(Math.max(0, i - 25), Math.min(n, i + 26)));
        if (!isNaN(m)) q[i] = foldTo(p[i], m);
      }
      // 5-frame median smoothing over voiced frames
      const s = q.slice();
      for (let i = 0; i < n; i++) {
        if (isNaN(q[i])) continue;
        const m = med(q.slice(Math.max(0, i - 2), Math.min(n, i + 3)));
        s[i] = m;
      }
      // fill tiny gaps and drop short blips
      const dt = n > 1 ? (fr.t[n - 1] - fr.t[0]) / (n - 1) : 0.02;
      const minRun = Math.max(3, Math.round(0.12 / Math.max(dt, 0.005)));
      for (let i = 1; i < n - 2; i++) {
        if (isNaN(s[i]) && !isNaN(s[i - 1])) {
          let j = i; while (j < n && isNaN(s[j]) && j - i < 3) j++;
          if (j < n && !isNaN(s[j]) && Math.abs(s[j] - s[i - 1]) < 1) for (let k = i; k < j; k++) s[k] = s[i - 1];
        }
      }
      for (let i = 0; i < n;) {
        if (isNaN(s[i])) { i++; continue; }
        let j = i; while (j < n && !isNaN(s[j])) j++;
        if (j - i < minRun) for (let k = i; k < j; k++) s[k] = NaN;
        i = j;
      }
      return { t: fr.t.slice(), p: s };
    }
  }

  /* Group a pitch track into notes: runs that stay near one pitch. */
  function trackToNotes(track, opts) {
    opts = opts || {};
    const minLen = opts.minLen || 0.12, tol = opts.tol || 0.75;
    const t = track.t, p = track.p, notes = [];
    let cur = null;
    const close = () => {
      if (!cur) return;
      const ps = cur.ps.slice().sort((a, b) => a - b);
      const pitch = ps[ps.length >> 1];
      if (cur.t1 - cur.t0 >= minLen) notes.push({ t0: cur.t0, t1: cur.t1, p: Math.round(pitch * 2) / 2 });
      cur = null;
    };
    for (let i = 0; i < t.length; i++) {
      const v = p[i];
      if (isNaN(v)) { if (cur && t[i] - cur.t1 > 0.06) close(); continue; }
      if (cur) {
        const ps = cur.ps.slice(-12).sort((a, b) => a - b), m = ps[ps.length >> 1];
        if (Math.abs(v - m) <= tol && t[i] - cur.t1 <= 0.08) { cur.t1 = t[i]; cur.ps.push(v); continue; }
        close();
      }
      cur = { t0: t[i], t1: t[i], ps: [v] };
    }
    close();
    // merge back-to-back notes at the same pitch
    const out = [];
    for (const nn of notes) {
      const last = out[out.length - 1];
      if (last && Math.abs(last.p - nn.p) < 0.01 && nn.t0 - last.t1 < 0.07) last.t1 = nn.t1;
      else out.push(nn);
    }
    return out;
  }

  /* ---------------- Lyrics (LRC) ---------------- */
  function parseLRC(text) {
    const lines = [];
    let offsetMs = 0;
    for (const raw of String(text || '').split(/\r?\n/)) {
      const off = /^\[offset:\s*([+-]?\d+)\]/i.exec(raw);
      if (off) { offsetMs = parseInt(off[1], 10); continue; }
      const stamps = []; let rest = raw, m;
      const re = /^\[(\d{1,3}):(\d{1,2}(?:[.:]\d{1,3})?)\]/;
      while ((m = re.exec(rest))) {
        stamps.push(parseInt(m[1], 10) * 60 + parseFloat(m[2].replace(':', '.')));
        rest = rest.slice(m[0].length);
      }
      if (!stamps.length) continue;
      const txt = rest.replace(/<\d+:\d+(?:\.\d+)?>/g, '').trim();
      for (const s of stamps) lines.push({ t: s, text: txt });
    }
    lines.sort((a, b) => a.t - b.t);
    for (const l of lines) l.t -= offsetMs / 1000; // LRC offset: positive means lyrics come sooner
    for (let i = 0; i < lines.length; i++) {
      const next = lines[i + 1] ? lines[i + 1].t : lines[i].t + 6;
      lines[i].end = Math.min(next, lines[i].t + 12);
    }
    return lines.filter(l => l.text.length);
  }

  /* ---------------- Built-in chart notation ----------------
     A song line is a string of tokens "syllable:Note:beats". Use "-" as the
     syllable joiner ("Jin-" then "gle"), "~" for a rest token ("~:0:1"). */
  function buildChart(song) {
    const spb = 60 / song.bpm, lead = (song.leadBeats || 0) * spb;
    const tr = song.transpose || 0, bpb = song.beatsPerBar || 4;
    const pickup = song.pickup || 0, reps = song.repeat || 1;
    let beat = -pickup;
    const notes = [], lines = [], bars = [];
    for (let rep = 0; rep < reps; rep++) {
      if (rep > 0) beat += song.repeatGapBeats || 0;
      const down = beat + pickup;
      (song.chords || []).forEach((c, i) => bars.push({ beat: down + i * bpb, chord: c }));
      for (const lineSrc of song.lines) {
        const line = { notes: [] };
        for (const tok of lineSrc.trim().split(/\s+/)) {
          const [syl, nm, b] = tok.split(':');
          const beats = parseFloat(b);
          if (syl !== '~') {
            const midi = nameToMidi(nm) + tr;
            const n = { t0: lead + beat * spb, t1: lead + (beat + beats) * spb - Math.min(0.06, beats * spb * 0.15), p: midi, syl: syl === '+' ? '' : syl.replace(/_/g, ' ') };
            notes.push(n); line.notes.push(n);
          }
          beat += beats;
        }
        if (line.notes.length) {
          line.t = line.notes[0].t0; line.end = line.notes[line.notes.length - 1].t1;
          line.text = joinSyllables(line.notes.map(n => n.syl));
          lines.push(line);
        }
      }
    }
    for (let i = 0; i < lines.length; i++) lines[i].next = lines[i + 1] ? lines[i + 1].t : lines[i].end + 2;
    return { notes, lines, bars, spb, bpb, lead, endBeat: beat, duration: lead + beat * spb + 1.5 };
  }
  function joinSyllables(sylls) {
    let s = '';
    for (const x of sylls) { if (!x) continue; if (s && !s.endsWith('-')) s += ' '; s += x; }
    return s.replace(/-/g, '');
  }

  /* ---------------- Scoring ---------------- */
  const LEVELS = {
    easy: { tol: 2.0, label: 'Easy' },
    medium: { tol: 1.3, label: 'Medium' },
    hard: { tol: 0.85, label: 'Hard' },
    expert: { tol: 0.55, label: 'Expert' }
  };
  const RATINGS = [
    { min: 0.9, word: 'Flawless', cls: 'r5' },
    { min: 0.75, word: 'Great', cls: 'r4' },
    { min: 0.55, word: 'Solid', cls: 'r3' },
    { min: 0.35, word: 'Shaky', cls: 'r2' },
    { min: 0, word: 'Missed', cls: 'r1' }
  ];
  const rateOf = acc => RATINGS.find(r => acc >= r.min);

  class Scorer {
    // notes: [{t0,t1,p}], phrases: [{t,end}] in song time. mode 'melody' or 'practice'
    constructor(notes, phrases, level, mode) {
      this.mode = mode || 'melody';
      this.tol = (LEVELS[level] || LEVELS.medium).tol;
      this.notes = notes.map(n => Object.assign({}, n, { hit: 0, segs: [] })).sort((a, b) => a.t0 - b.t0);
      this.phrases = phrases.map(p => ({ t: p.t, end: p.end, text: p.text, done: false, acc: 0 }));
      if (this.mode === 'melody') {
        for (const ph of this.phrases) ph.notes = [];
        let pi = 0;
        for (const n of this.notes) {
          while (pi < this.phrases.length - 1 && n.t0 >= this.phrases[pi + 1].t - 0.05) pi++;
          if (this.phrases[pi]) this.phrases[pi].notes.push(n);
        }
        for (const ph of this.phrases) {
          if (ph.notes.length) { ph.t = Math.min(ph.t, ph.notes[0].t0); ph.end = Math.max(ph.notes[ph.notes.length - 1].t1, ph.t); }
          ph.want = ph.notes.reduce((s, n) => s + (n.t1 - n.t0), 0);
        }
        this.phrases = this.phrases.filter(ph => ph.want > 0.05);
      } else {
        for (const ph of this.phrases) { ph.want = Math.max(0.6, (ph.end - ph.t) * 0.55); ph.got = 0; }
      }
      this.score = 0; this.streak = 0; this.bestStreak = 0; this.mult = 1;
      this.events = []; this.ratings = { Flawless: 0, Great: 0, Solid: 0, Shaky: 0, Missed: 0 };
      this.ni = 0; this.lastT = null;
    }
    // t: song time of a mic reading; p: sung midi pitch or NaN; dt: time since last reading
    feed(t, p, dt) {
      dt = Math.min(Math.max(dt, 0), 0.06);
      if (this.mode === 'melody') {
        while (this.ni < this.notes.length && this.notes[this.ni].t1 + 0.25 < t) this.ni++;
        let best = null, bestCredit = 0;
        for (let i = this.ni; i < this.notes.length && this.notes[i].t0 - 0.2 <= t; i++) {
          const n = this.notes[i];
          if (t < n.t0 - 0.2 || t > n.t1 + 0.2) continue;
          if (isNaN(p)) { if (!best) best = n; continue; }
          const d = octaveDist(p, n.p);
          const credit = d <= this.tol ? 1 : Math.max(0, 1 - (d - this.tol) / 0.6);
          if (credit > bestCredit || !best) { bestCredit = credit; best = n; }
        }
        if (best && bestCredit > 0) {
          const room = (best.t1 - best.t0) - best.hit;
          const add = Math.min(room, bestCredit * dt);
          if (add > 0) {
            best.hit += add;
            this.score += add * 100 * this.mult;
            const tt = Math.min(Math.max(t, best.t0), best.t1);
            const last = best.segs[best.segs.length - 1];
            if (last && tt - last[1] < 0.09) last[1] = tt; else best.segs.push([tt, tt]);
          }
        }
        return best ? { note: best, credit: bestCredit } : null;
      }
      // practice: in-tune singing during lyric lines
      const ph = this.phrases.find(x => !x.done && t >= x.t - 0.2 && t <= x.end);
      if (ph && !isNaN(p)) {
        const cents = Math.abs(p - Math.round(p)) * 100;
        const credit = cents <= 18 ? 1 : Math.max(0, 1 - (cents - 18) / 32);
        const add = Math.min(ph.want - ph.got, (0.35 + 0.65 * credit) * dt);
        if (add > 0) { ph.got += add; this.score += add * 100 * this.mult; }
        return { credit };
      }
      return null;
    }
    // call every frame with the current song time: closes finished phrases
    tick(t) {
      const out = [];
      for (const ph of this.phrases) {
        if (ph.done || ph.cut || t < ph.end + 0.3) continue;
        ph.done = true;
        const got = this.mode === 'melody' ? ph.notes.reduce((s, n) => s + n.hit, 0) : ph.got;
        ph.acc = ph.want ? Math.min(1, got / ph.want) : 0;
        const r = rateOf(ph.acc);
        this.ratings[r.word]++;
        if (ph.acc >= 0.55) { this.streak++; this.score += Math.round(ph.acc * 50 * this.mult); } else this.streak = 0;
        this.bestStreak = Math.max(this.bestStreak, this.streak);
        this.mult = Math.min(4, 1 + Math.floor(this.streak / 2));
        const ev = { phrase: ph, rating: r, mult: this.mult, streak: this.streak };
        this.events.push(ev); out.push(ev);
      }
      return out;
    }
    // stop early at song time t: score the lines already started, drop the rest
    finish(t) {
      for (const ph of this.phrases) if (!ph.done && ph.t > t) ph.cut = true;
      return this.tick(Infinity);
    }
    summary() {
      const done = this.phrases.filter(p => p.done);
      const want = done.reduce((s, p) => s + p.want, 0) || 1;
      const got = done.reduce((s, p) => s + p.acc * p.want, 0);
      const acc = got / want;
      const stars = acc >= 0.9 ? 5 : acc >= 0.78 ? 4 : acc >= 0.63 ? 3 : acc >= 0.48 ? 2 : acc >= 0.3 ? 1 : 0;
      return { score: Math.round(this.score), accuracy: acc, stars, gold: acc >= 0.97, bestStreak: this.bestStreak, ratings: this.ratings, phrases: done.length };
    }
  }

  const api = { hzToMidi, midiToHz, midiName, nameToMidi, octaveDist, foldTo, yin, rms, decimate2, makeFFT, MelodyLearner, trackToNotes, parseLRC, buildChart, joinSyllables, Scorer, LEVELS, RATINGS, rateOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Encore = api;
})(typeof window !== 'undefined' ? window : this);
