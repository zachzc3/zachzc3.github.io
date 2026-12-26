// The arithmetic, with no page code, so test.cjs can run it too.
const Calc = {
  // Standards that leave everyone in.
  open: { a0: 18, a1: 80, st: 0, inc: 0, h0: 56, h1: 82, body: 0, edu: 0, race: 31, kids: 0, par: 0, emp: 0, smoke: 0 },

  unpack(b64) {
    const s = atob(b64), u = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    const v = new Uint32Array(u.buffer), n = v.length;
    const key = new Uint32Array(n), w = new Float32Array(n);
    let total = 0;
    for (let i = 0; i < n; i++) { key[i] = v[i] & 0x3fffff; w[i] = .3 * Math.exp((v[i] >>> 22) * .013); total += w[i]; }
    return { key, w, total, n };
  },

  cdf(z) { // normal distribution, good to 1e-7
    const t = 1 / (1 + .2316419 * Math.abs(z));
    const p = .3989422804 * Math.exp(-z * z / 2) * t * (.31938153 + t * (-.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
    return z > 0 ? 1 - p : p;
  },

  // Chance of meeting a body or smoking standard, by age band, race, education, status and income.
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
    const bm = q.body && (q.body == 1 ? M.bmi30 : M.bmi25);
    const body = bm && this.odds(bm, this.offset(bm, place), nb);
    const smoke = q.smoke && this.odds(M.nosmoke, this.offset(M.nosmoke, place), nb);
    // q.st: 0 anyone, 1 not married, 2 also no live-in partner, 3 also never married
    const okS = [[1, 1, 1, 1], [1, 1, 1, 0], [1, 1, 0, 0], [1, 0, 0, 0]][q.st];
    const { key, w, n } = rows, a0 = q.a0 - 18, a1 = q.a1 - 18;
    let sum = 0, sq = 0, pool = 0;
    for (let i = 0; i < n; i++) {
      const k = key[i], a = k & 63;
      if (a < a0 || a > a1) continue;
      const s = k >> 6 & 3;
      if (s < 2) pool += w[i];
      if (!okS[s]) continue;
      const e = k >> 8 & 7, r = k >> 11 & 7, inc = k >> 17 & 31;
      if (inc < q.inc || e < q.edu || !(q.race >> r & 1) || (q.kids && k >> 14 & 1) || (q.par && k >> 15 & 1) || (q.emp && !(k >> 16 & 1))) continue;
      let p = w[i];
      if (ht) p *= ht[(r * 4 + hb[a]) * 5 + e];
      if (body || smoke) {
        const j = (((band[a] * 5 + r) * 5 + e) * 4 + s) * 27 + Math.min(inc, 26);
        if (body) p *= body[j];
        if (smoke) p *= smoke[j];
      }
      sum += p; sq += p * w[i];
    }
    const total = rows.total, se = Math.sqrt(sq), few = sum * sum < 5 * sq || !sum;
    return { share: sum / total, people: sum, total, pool, few,
      lo: Math.max(0, sum - 1.645 * se) / total, hi: (sum + (few ? 3 * Math.max(total / n, sum ? sq / sum : 0) : 1.645 * se)) / total };
  }
};
if (typeof module !== 'undefined') module.exports = Calc;
