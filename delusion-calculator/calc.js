// The arithmetic, with no page code, so test.cjs can run it too.
const Calc = {
  // Standards that leave everyone in.
  open: { a0: 18, a1: 80, st: 0, inc: 0, h0: 56, h1: 82, body: 0, edu: 0, race: 31, kids: 0, par: 0, emp: 0, smoke: 0, occ: 0, binge: 0, fit: 0, pol: 0, rel: 0, maj: 0, vet: 0, own: 0, drug: 0 },

  unpack([main, more]) {
    const bytes = b => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
    const v = new Uint32Array(bytes(main).buffer), x = bytes(more), n = v.length;
    const key = new Uint32Array(n), w = new Float32Array(n);
    let total = 0;
    for (let i = 0; i < n; i++) { key[i] = v[i] & 0x1ffffff; w[i] = .3 * Math.exp((v[i] >>> 25) * .1); total += w[i]; }
    return { key, x, w, total, n };
  },

  cdf(z) { // normal distribution, good to 1e-7
    const t = 1 / (1 + .2316419 * Math.abs(z));
    const p = .3989422804 * Math.exp(-z * z / 2) * t * (.31938153 + t * (-.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
    return z > 0 ? 1 - p : p;
  },

  // Chance of meeting a weight, smoking, drinking or exercise standard, by age band, race, education, status and income.
  odds(m, off, bands) {
    const t = new Float32Array(bands * 5 * 5 * 4 * 27); let i = 0;
    for (let a = 0; a < bands; a++) for (let r = 0; r < 5; r++) for (let e = 0; e < 5; e++) for (let s = 0; s < 4; s++) for (let n = 0; n < 27; n++)
      t[i++] = 1 / (1 + Math.exp(-(m.c + off + m.age[a] + m.race[r] + m.edu[e] + m.inc[s][n])));
    return t;
  },

  offset(m, place) {
    const k = Object.keys(place.st);
    return k.length ? k.reduce((x, j) => x + m.st[j] * place.st[j], 0) : m.us;
  },

  // Share of each kind of person whose religion and party are both acceptable. V.t runs over sex, age group,
  // race, education, status, then religion and party; V.adj shifts it to match each place.
  views(V, place, sex, pol, rel) {
    const [o, h] = V.adj[place.id] || [Array(9).fill(0), [0, 0, 0]], f = new Float32Array(320);
    for (let c = 0; c < 320; c++) {
      let yes = 0, all = 0, i = (sex * 320 + c) * 27;
      for (let r = 0; r < 9; r++) for (let p = 0; p < 3; p++) {
        const x = V.t[i++] * Math.exp(o[r] + h[p]); all += x;
        if ((!rel || rel >> r & 1) && (!pol || pol >> p & 1)) yes += x;
      }
      f[c] = yes / all;
    }
    return f;
  },

  // rows: unpack() output. Returns weighted people meeting q, everyone, and singles in the age range.
  run(rows, q, place, sex, meta) {
    const M = meta.model.sex[sex], B = meta.model.bands, nb = B.length;
    const band = new Uint8Array(63), hb = new Uint8Array(63);
    for (let a = 0; a < 63; a++) { const y = a + 18; band[a] = B.filter(b => b <= y).length - 1; hb[a] = y < 40 ? 0 : y < 60 ? 1 : y < 75 ? 2 : 3; }
    let ht = null;
    if (q.h0 > 56 || q.h1 < 82) {
      ht = new Float32Array(100);
      for (let r = 0; r < 5; r++) for (let a = 0; a < 4; a++) for (let e = 0; e < 5; e++) {
        const m = M.ht.c + M.ht.race[r] + M.ht.age[a] + M.ht.edu[e];
        ht[(r * 4 + a) * 5 + e] = (q.h1 < 82 ? this.cdf((q.h1 + 1 - m) / M.ht.sd) : 1) - (q.h0 > 56 ? this.cdf((q.h0 - m) / M.ht.sd) : 0);
      }
    }
    let habit = null;   // the estimated standards in force, multiplied together
    for (const m of [q.body && (q.body == 1 ? M.bmi30 : M.bmi25), q.smoke && M.nosmoke, q.binge && M.nobinge, q.fit && M.active]) if (m) {
      const t = this.odds(m, this.offset(m, place), nb);
      if (habit) for (let i = 0; i < t.length; i++) habit[i] *= t[i]; else habit = t;
    }
    const view = (q.pol || q.rel) && this.views(meta.views, place, sex, q.pol, q.rel);
    if (q.drug) {   // 1 no drugs at all, 2 marijuana is fine but nothing harder, 3 uses marijuana
      const weed = this.odds(M.weed, this.offset(M.weed, place), nb), h0 = q.drug < 3 && this.odds(M.hard, 0, nb), h1 = q.drug == 2 && this.odds(M.hard, M.hard.weed, nb);
      const t = weed.map((p, i) => q.drug == 3 ? p : q.drug == 1 ? (1 - p) * (1 - h0[i]) : 1 - p * h1[i] - (1 - p) * h0[i]);
      if (habit) for (let i = 0; i < t.length; i++) habit[i] *= t[i]; else habit = t;
    }
    // q.st: 0 anyone, 1 not married, 2 also no live-in partner, 3 also never married
    const okS = [[1, 1, 1, 1], [1, 1, 1, 0], [1, 1, 0, 0], [1, 0, 0, 0]][q.st];
    const { key, x, w, n } = rows, a0 = q.a0 - 18, a1 = q.a1 - 18;
    let sum = 0, sq = 0, pool = 0;
    for (let i = 0; i < n; i++) {
      const k = key[i], a = k & 63;
      if (a < a0 || a > a1) continue;
      const s = k >> 6 & 3;
      if (s < 2) pool += w[i];
      if (!okS[s]) continue;
      const e = k >> 8 & 7, r = k >> 11 & 7, inc = k >> 20 & 31, occ = k >> 16 & 15;
      if (inc < q.inc || e < q.edu || !(q.race >> r & 1) || (q.kids && k >> 14 & 1) || (q.par && k >> 15 & 1) || (q.emp && !occ) || (q.occ && !(q.occ >> occ & 1))) continue;
      if ((q.maj && !(q.maj >> (x[i] & 15) & 1)) || (q.vet && !(x[i] & 16)) || (q.own && !(x[i] & 32))) continue;
      let p = w[i];
      if (ht) p *= ht[(r * 4 + hb[a]) * 5 + e];
      if (view) p *= view[(((a < 12 ? 0 : a < 32 ? 1 : a < 47 ? 2 : 3) * 5 + r) * 4 + (e && e - 1)) * 4 + s];
      if (habit) p *= habit[(((band[a] * 5 + r) * 5 + e) * 4 + s) * 27 + Math.min(inc, 26)];
      sum += p; sq += p * w[i];
    }
    const total = rows.total, se = Math.sqrt(sq), few = sum * sum < 5 * sq || !sum;
    return { share: sum / total, people: sum, total, pool, few,
      lo: Math.max(0, sum - 1.645 * se) / total, hi: (sum + (few ? 3 * Math.max(total / n, sum ? sq / sum : 0) : 1.645 * se)) / total };
  },

  // Small changes that at least double the pool. steps: income thresholds in $K. try_: runs a set of standards.
  // Each candidate has an effort: about 1 per inch, 2 years, 10% of income.
  compromise(q, steps, try_) {
    const now = try_(q), ok = r => !r.few && (now.few || r.people >= 2 * now.people), out = [];
    const ways = {
      inc: n => q.inc - n >= 0 && [{ inc: q.inc - n }, (1 - steps[q.inc - n] / steps[q.inc]) * 10],
      h0: n => q.h0 > 56 && n <= 6 && q.h0 - n > 56 && [{ h0: q.h0 - n }, n],
      h1: n => q.h1 < 82 && n <= 6 && q.h1 + n < 82 && [{ h1: q.h1 + n }, n],
      a1: n => q.a1 < 80 && n <= 10 && q.a1 + n < 80 && [{ a1: q.a1 + n }, n / 2],
      a0: n => q.a0 > 18 && n <= 10 && q.a0 - n >= 18 && [{ a0: q.a0 - n }, n / 2],
      edu: n => q.edu - n >= 0 && [{ edu: q.edu - n }, 4 * n],
      body: n => q.body - n >= 0 && [{ body: q.body - n }, 4 * n],
      st: n => q.st == 3 && n == 1 && [{ st: 2 }, 3]   // never suggests people who are taken
    };
    for (const k in ways) for (let n = 1; n < 31; n++) {
      const w = ways[k](n); if (!w) break;
      const r = try_({ ...q, ...w[0] }); if (ok(r)) { out.push({ change: w[0], effort: w[1], r }); break; }
    }
    // A little of each: the same small number of steps on every slider at once
    for (let n = 1; n < 5; n++) {
      const all = [['inc', n], ['h0', n], ['h1', n], ['a1', n], ['a0', n]].map(([k, m]) => ways[k](m)).filter(Boolean);
      if (all.length < 2) break;
      const change = Object.assign({}, ...all.map(w => w[0])), r = try_({ ...q, ...change });
      if (ok(r)) { out.push({ change, effort: Math.max(...all.map(w => w[1])) + 1, r, mix: true }); break; }
    }
    return { now, list: out.sort((a, b) => a.effort - b.effort).slice(0, 4) };
  }
};
if (typeof module !== 'undefined') module.exports = Calc;
