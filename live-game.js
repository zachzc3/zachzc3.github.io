// Plays one game out, play by play, for the cross-era simulators. Each site calls LiveGame.setup({...}) when its matchup changes.
// The engines below make the whole game first (a list of events); the player then shows it at the speed picked.
//   sport: football, basketball, soccer, hockey or baseball      years, colors: [A, B]
//   names [A, B] as plays call them, or full [A, B] with nicknames, which are then shortened to the city
//   football:   exp [points A, points B], sd (of the margin), college
//   basketball: sp (A's expected margin), total, sd, tsd (sd of the total), college, pace, three (share of threes; else by year)
//   soccer, hockey: exp [goals A, goals B], ko (extra time and penalties instead of a draw)
//   baseball:   exp [runs A, runs B], home (0 A, 1 B)
// Checked against the sites' own odds by scripts/test-live-game.js.
(() => {
const R = Math.random, pick = a => a[Math.floor(R() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const randn = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R());
const Phi = z => { const t = 1 / (1 + .2316419 * Math.abs(z)), p = .3989423 * Math.exp(-z * z / 2) * t * (.3193815 + t * (-.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };
const lerp = (y, pts) => { if (y <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (y <= pts[i][0]) { const [a, b] = [pts[i - 1], pts[i]]; return b[0] === a[0] ? b[1] : a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); } return pts[pts.length - 1][1]; };
const clk = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
const ord = n => n + (["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || "th");
const normWP = (m, sp, sd, left) => left <= 0 ? (m > 0 ? 1 : m < 0 ? 0 : .5) : Phi((m + sp * left) / (sd * Math.sqrt(left)));

/* ---------- football: every snap ---------- */
function football(o, e, rec) {
  const N = o.names, yr = o.years, ev = [], drives = [], score = [0, 0], line = [[0], [0]], st = [0, 1].map(() => ({yd: 0, ru: 0, pa: 0, fd: 0, to: 0, t3: 0, m3: 0, top: 0}));
  const passShare = yr.map(y => o.college ? lerp(y, [[1906, .1], [1940, .22], [1970, .33], [1990, .42], [2012, .5], [2025, .5]]) : lerp(y, [[1920, .15], [1940, .3], [1960, .46], [1977, .44], [1995, .56], [2020, .59]]));
  const fgMid = yr.map(y => lerp(y, [[1920, 31], [1950, 36], [1970, 44], [1990, 50], [2010, 54], [2025, 58]]) - (o.college ? 3 : 0));
  let q = 0, sec = 900, poss = R() < .5 ? 0 : 1, yl = 25, down = 1, dist = 10, D = null, ot = false;
  const first = poss, X = (t, y) => t ? 100 - y : y, spot = y => y === 50 ? "midfield" : y < 50 ? "own " + Math.max(1, y) : "the " + Math.max(1, 100 - y);
  const per = () => q > 3 ? (q > 4 ? q - 3 + "OT" : "OT") : "Q" + (q + 1);
  const push = (txt, from, to, x = {}) => { if (rec) { const left = ot ? 0 : (2700 - q * 900 + sec) / 3600; ev.push({per: per(), clock: ot && o.college ? "" : clk(sec), score: score.slice(), line: line.map(l => l.slice()), poss, txt, from: X(poss, from), to: X(poss, to), down: x.nodown ? null : [down, dist], los: X(poss, yl), fd: X(poss, Math.min(100, yl + dist)), stats: st.map(s => ({...s})), nd: drives.length, w: 1, wp: ot && left === 0 && score[0] === score[1] ? .5 : normWP(score[0] - score[1] + (left > 0 ? (poss ? -1 : 1) * Math.max(0, (yl - 15) / 22) : 0), o.exp[0] - o.exp[1], o.sd, left), ...x}); } };
  const add = (t, n) => { score[t] += n; const k = Math.min(q, 9); if (line[0][k] == null) { line[0][k] = 0; line[1][k] = 0; } line[t][k] += n; };
  const start = (t, y) => { poss = t; yl = y; down = 1; dist = Math.min(10, 100 - y); D = {t, a: y, b: y, n: 0, sec: 0, q: per(), clock: clk(sec)}; };
  const end = res => { if (D) { D.b = clamp(yl, 0, 100); D.res = res; if (rec) drives.push({...D, xa: X(D.t, D.a), xb: X(D.t, D.b)}); D = null; } };
  const kick = t => start(1 - t, R() < .6 ? 25 : clamp(Math.round(24 + randn() * 7), 8, 60));
  const td = (t, how, from, to, kind) => {
    add(t, 6); const d = score[t] - score[1 - t]; let extra = "";
    const two = (d === -2 || d === 1 && q === 3 && sec < 600 || d === 5 && q === 3) && yr[t] >= (o.college ? 1958 : 1994);
    if (ot && !o.college) extra = ""; else if (two) { if (R() < .47) { add(t, 2); extra = " The two-point try is good."; } else extra = " The two-point try fails."; }
    else if (R() < lerp(yr[t], [[1920, .7], [1950, .9], [2014, .99], [2016, .945]])) { add(t, 1); extra = " Kick is good."; } else extra = " The kick is no good.";
    push(how + extra, from, to, {big: "TOUCHDOWN", team: t, w: 3, nodown: 1, kind});
  };
  const snap = () => {   // one play; returns "score", "change" or ""
    const t = poss, d = score[t] - score[1 - t], E = e[t], late = q === 3 && sec < 300, half = (q === 1 || q === 3) && sec < 120 && (q === 1 || d <= 0), to100 = 100 - yl;
    const run = s => { if (ot && o.college) return; const u = Math.min(sec, s); sec -= u; st[t].top += u; if (D) D.sec += u; };
    const fgD = to100 + 17, fgP = 1 / (1 + Math.exp((fgD - fgMid[t]) / 5.5));
    const tryFG = () => { const y0 = yl, ok = R() < fgP; run(5); if (ok) { add(t, 3); push(`${N[t]} field goal from ${fgD} yards is good.`, y0, 105, {big: "FIELD GOAL", team: t, w: 2.5, nodown: 1, kick: 1, kind: "kick"}); end("Field goal"); return "score"; } push(`${N[t]} field goal from ${fgD} yards is no good.`, y0, 102, {w: 1.6, nodown: 1, kick: 1, kind: "kick"}); end("Missed FG"); start(1 - t, clamp(100 - yl + 7, 20, 99)); return "change"; };
    if (q === 3 && d > 0 && sec < (4 - down) * 40 && !ot) { run(41); if (D) D.n++; push(`${N[t]} takes a knee.`, yl, yl - 1, {w: .6, kind: "run"}); yl = Math.max(1, yl - 1); down++; if (down > 4) { end("Downs"); start(1 - t, 100 - yl); return "change"; } return ""; }
    if (!ot && ((q === 1 && sec < 12) || (q === 3 && sec < 25 && d <= 0 && d >= -3)) && fgP > .25) return tryFG();
    if (down === 4) {
      const need = (late && d < 0 && (sec < 150 || yl > 45)) || (ot && o.college && d < -3), must = late && d < -3, go = need && (must || fgP < .4) || (!need && dist <= 2 && yl > 52 && R() < lerp(yr[t], [[1980, .12], [2015, .25], [2024, .5]]));
      if (!go && fgP > .5 && !must) return tryFG();
      if (!go && !(ot && o.college)) { const n = clamp(Math.round(41 + randn() * 7), 20, 62); let y = yl + n; const tb = y >= 100; run(10); push(`${N[t]} punts${tb ? " into the end zone" : ` ${n} yards`}.`, yl, Math.min(y, 102), {nodown: 1, kick: 1, kind: "kick"}); end("Punt"); start(1 - t, tb ? 20 : clamp(100 - y, 3, 90)); return "change"; }
    }
    if (D) D.n++;
    const pen = R();
    if (pen < .025 && yl > 20) { const y0 = yl; push(`Holding on ${N[t]}, 10 yards.`, y0, yl - 10, {w: .8, kind: "pen"}); yl -= 10; dist += 10; return ""; }
    if (pen > .965 && to100 > 16) { const g = R() < .6 ? 5 : 15, y0 = yl; push(`Penalty on ${N[1 - t]}, ${g} yards.`, y0, yl + g, {w: .8, kind: "pen"}); yl += g; dist -= g; if (dist <= 0) { down = 1; dist = Math.min(10, 100 - yl); st[t].fd++; } return ""; }
    let ps = passShare[t]; if (down >= 3) ps += dist > 5 ? .28 : dist > 2 ? .1 : -.2; if (down === 2 && dist > 8) ps += .08; if ((late || half) && d < 0 || half && q === 1) ps += .25; if (late && d > 0) ps -= .35; if (to100 < 4) ps -= .2;
    const y0 = yl, was = [down, dist], third = down === 3; let g, txt, pass = R() < ps, stop = false; if (third) st[t].t3++;
    if (pass) {
      const r = R(), sk = .065 * Math.exp(-.11 * E), it = .029 * Math.exp(-.13 * E);
      if (r < sk) { g = -Math.round(4 + R() * 6); txt = `${N[t]} quarterback is sacked for a loss of ${-g}.`; }
      else if (r < sk + it) {
        const far = clamp(Math.round(6 + R() * 22), 1, to100 + 5), at = Math.min(99, yl + far); st[t].to++; run(8);
        if (R() < .07) { push(`${N[t]} pass is intercepted.`, y0, at, {w: 1.4, kind: "pass", lost: 1}); end("Interception"); start(1 - t, 100 - at); yl = 100; td(1 - t, `${N[1 - t]} returns the interception for a touchdown.`, 100 - at, 104, "run"); end("Return TD"); return "score"; }
        push(`${N[t]} pass is intercepted by ${N[1 - t]}.`, y0, at, {big: "INTERCEPTION", team: 1 - t, w: 1.8, kind: "pass", lost: 1}); end("Interception"); start(1 - t, clamp(100 - at + Math.round(R() * 12), 2, 95)); return "change";
      }
      else if (r < sk + it + (1 - sk - it) * (1 - clamp(.595 + .03 * E, .25, .88))) { g = 0; stop = true; txt = `${N[t]} pass falls incomplete.`; }
      else { g = Math.round(1 + -Math.log(1 - R()) * (8.4 + .75 * E) + randn() * 2); if (R() < .05) g += Math.round(R() * 30); g = clamp(g, -3, to100); txt = g > 0 ? `${N[t]} complete for ${g}.` : `${N[t]} complete for no gain.`; }
    } else { g = Math.round(3.5 + .42 * E + randn() * 3.3); if (R() < .05 + .006 * E) g += Math.round(-Math.log(1 - R()) * 16); g = clamp(g, -5, to100); txt = g > 0 ? `${N[t]} runs for ${g}.` : g === 0 ? `${N[t]} stopped for no gain.` : `${N[t]} run loses ${-g}.`; }
    run(stop ? 6 : (half || late && d < 0) ? 15 : late && d > 0 ? 42 : 33 + R() * 8);
    yl += g; st[t].yd += g; st[t][pass ? "pa" : "ru"] += g;
    if (yl >= 100) { if (third) st[t].m3++; st[t].fd++; yl = 100; td(t, `${N[t]} ${pass ? "pass" : "run"} of ${g} ${g === 1 ? "yard" : "yards"} for a touchdown.`, y0, 104, pass ? "pass" : "run"); end("Touchdown"); return "score"; }
    if (yl <= 0) { add(1 - t, 2); yl = 0; push(`${N[t]} is tackled in the end zone for a safety.`, y0, -3, {big: "SAFETY", team: 1 - t, w: 2.5, nodown: 1, kind: pass ? "pass" : "run"}); end("Safety"); start(1 - t, 35); return "safety"; }
    if (!stop && R() < .011 * Math.exp(-.08 * E)) { st[t].to++; push(txt + ` Fumble, and ${N[1 - t]} recovers.`, y0, yl, {big: "FUMBLE", team: 1 - t, w: 1.8, kind: pass ? "pass" : "run", lost: 1}); end("Fumble"); start(1 - t, 100 - yl); return "change"; }
    dist -= g; down++;
    if (dist <= 0) { down = 1; dist = Math.min(10, 100 - yl); st[t].fd++; if (third) st[t].m3++; txt += " First down."; }
    push(txt, y0, yl, {down: was, los: X(t, y0), fd: X(t, Math.min(100, y0 + was[1])), w: Math.abs(g) > 19 ? 1.3 : 1, kind: pass ? "pass" : "run"});
    if (down > 4) { end("Downs"); start(1 - t, 100 - yl); return "change"; }
    return "";
  };
  start(poss, 25); push(`${N[1 - poss]} kicks off.`, 35, 25, {nodown: 1, kick: 1, from: X(1 - poss, 35)});
  for (q = 0; q < 4; q++) {
    sec = 900; line[0][q] = line[1][q] = 0;
    if (q === 2) { end("End of half"); start(1 - first, 25); push(`Second half. ${N[1 - first]} receives the kickoff.`, 25, 25, {nodown: 1, w: 1.5}); }
    while (sec > 0) { if (snap() === "score") kick(lastScorer()); }
  }
  function lastScorer() { const s = score; const t = s[0] > seen[0] ? 0 : 1; seen = s.slice(); return t; }
  q = 3; end("End of game");
  for (let n = 0; score[0] === score[1] && n < 40; n++) {   // overtime: college teams trade turns from the 25; the pros play on until someone leads
    ot = true; q = 4 + (o.college ? n : 0); sec = 600;
    if (n && !o.college) { poss = 1 - poss; }
    const f = o.college ? (n % 2 ? 1 : 0) : n ? poss : R() < .5 ? 0 : 1;
    if (o.college) for (const t of [f, 1 - f]) { start(t, 75); push(`Overtime. ${N[t]} ball at the 25.`, 75, 75, {w: 1.3}); let r = ""; while (!r) r = snap(); D = null; if (r === "safety" || score[1 - f] > score[f] && t === f) break; }
    else { sec = 600; start(f, 25); push(`Overtime. ${N[f]} has the ball.`, 25, 25, {nodown: 1, w: 1.5}); let turns = 0; while (sec > 0) { const r = snap(); if (r) { turns++; if (score[0] !== score[1] && (turns > 1 || Math.abs(score[0] - score[1]) !== 3)) break; if (r === "score") { start(1 - f, 25); } } } D = null; }
  }
  if (rec) { const l = ev[ev.length - 1]; ev.push({...l, per: "Final", clock: "", txt: fin(N, score), down: null, big: null, w: 1, wp: score[0] > score[1] ? 1 : 0, stats: st, nd: drives.length, score: score.slice(), line: line.map(x => x.slice()), last: 1}); }
  return {ev, score, drives};
}
let seen = [0, 0];
const fin = (N, s) => s[0] === s[1] ? `It ends level, ${s[0]}–${s[1]}.` : `${N[+(s[1] > s[0])]} wins, ${Math.max(...s)}–${Math.min(...s)}.`;
const playF = (o, e, rec) => { seen = [0, 0]; return football(o, e, rec); };
/* how well each offense must play for its average score to be what the site expects, and how much day-to-day form the margin needs on top */
function tune(play, want, e, slope, rounds, n, form) {
  let sd = 0;
  for (let k = 0; k < rounds; k++) {
    let a = 0, b = 0, m2 = 0; for (let i = 0; i < n; i++) { const s = play(e).score; a += s[0]; b += s[1]; m2 += (s[0] - s[1]) ** 2; }
    a /= n; b /= n; sd = Math.sqrt(Math.max(1, m2 / n - (a - b) ** 2));
    const g = 1 / (1 + k * .35); e = [e[0] + g * (want[0] - a) / slope, e[1] + g * (want[1] - b) / slope];
  }
  const gap = d => { let m = 0; for (let i = 0; i < n; i++) { const s = play([e[0] + d, e[1] - d]).score; m += s[0] - s[1]; } return m / n; };
  return {e, sd, per: form ? Math.max(2, (gap(1) - gap(-1)) / 2) : 0};   // per: points of margin for one step of form each way
}

/* ---------- basketball: the final score comes from the site's own model, and the possessions are drawn to add up to it ---------- */
function basketball(o) {
  const N = o.names, ev = [], m = o.sp + randn() * o.sd, t = Math.max(Math.abs(m) + 60, o.total + randn() * o.tsd), reg = [Math.round((t + m) / 2), Math.round((t - m) / 2)];
  const P = [reg], score = [0, 0], line = [[], []], st = [0, 1].map(() => ({fg: 0, fga: 0, t3: 0, a3: 0, ft: 0, fta: 0, to: 0, or: 0}));
  let s = reg.slice(); while (s[0] === s[1]) { const b = Math.max(4, Math.round((o.college ? 9 : 10) + randn() * 3)), w = R() < 1 / (1 + Math.exp(-o.sp / 5)) ? 0 : 1, x = [b, b]; x[w] += 1 + Math.floor(R() * 7); P.push(x); s = [s[0] + x[0], s[1] + x[1]]; }
  const three = o.years.map(y => o.three != null ? o.three : o.college ? lerp(y, [[1986, 0], [1987, .15], [2000, .32], [2024, .39]]) : lerp(y, [[1979, 0], [1980, .03], [1990, .08], [1997, .2], [2012, .23], [2024, .42]]));
  const pace = Math.round(o.pace || (o.college ? 69 : 99)), qs = o.college ? 2 : 4, len = o.college ? 1200 : 720;
  const make = (pts, n, th) => {   // n possessions worth pts in all: 0, 1, 2 or 3 each (4 if a basket and a free throw)
    const a = Array.from({length: n}, () => { const r = R(); return r < .5 ? 0 : r < .535 ? 1 : r < .535 + .465 * th * .75 && th ? 3 : 2; }); let sum = a.reduce((x, y) => x + y, 0), g = 0;
    while (sum !== pts && g++ < 9999) { const i = Math.floor(R() * n), up = sum < pts, v = a[i]; let w = v; if (up) w = v === 0 ? (R() < .1 || pts - sum === 1 ? 1 : 2) : v === 1 ? 2 : v === 2 && R() < (th ? .25 : .05) ? 3 : v; else w = v === 3 ? 2 : v === 2 ? (sum - pts === 1 || R() < .07 ? 1 : 0) : 0; if (up ? sum + w - v <= pts : sum + w - v >= pts) { a[i] = w; sum += w - v; } }
    return a;
  };
  let streak = 0, by = -1;
  P.forEach((pts, k) => {
    const n = k ? 10 : pace, L = k ? 300 : len * qs, A = pts.map((p, t) => make(p, Math.max(n, Math.ceil(p / 2) + 2), three[t])), cnt = Math.max(A[0].length, A[1].length), f = R() < .5 ? 0 : 1, gaps = Array.from({length: cnt * 2}, () => .55 + R()), tot = gaps.reduce((x, y) => x + y, 0);
    let el = 0;
    for (let i = 0; i < cnt * 2; i++) {
      const t = (i + f) % 2, v = A[t][i >> 1]; el += gaps[i] / tot * L; if (v === undefined) continue;
      const left = Math.max(0, L - el), pi = k ? qs + k - 1 : Math.min(qs - 1, Math.floor((el - 1e-6) / len)), S = st[t], dir = t ? -1 : 1;
      const spotOf = far => { const th = (R() - .5) * (far ? 2.6 : 3), r = far ? 245 + R() * 22 : Math.pow(R(), .8) * 190 + 8; const x = 52 + Math.max(far ? 0 : -25, Math.cos(th) * r), y = clamp(250 + Math.sin(th) * r, 14, 486); return [dir > 0 ? 940 - x : x, y]; };
      let txt, xy, kind, big;
      const miss = () => { const far = R() < three[t] * 1.05; S.fga++; if (far) S.a3++; return [far, spotOf(far)]; };
      if (v === 0) { if (R() < .27) { S.to++; kind = "to"; xy = [470 + dir * R() * 300, 60 + R() * 380]; txt = pick([`${N[t]} turns it over.`, `${N[1 - t]} steals it.`, `${N[t]} loses it out of bounds.`]); } else { const [far, p] = miss(); xy = p; kind = "miss"; txt = R() < .1 ? `${N[t]} shot is blocked.` : far ? `${N[t]} misses from three.` : `${N[t]} misses ${Math.abs(p[0] - (dir > 0 ? 888 : 52)) < 70 ? "inside" : "a jumper"}.`; if (R() < .08) { S.fta += 2; S.fga--; if (far) S.a3--; txt = `${N[t]} misses both free throws.`; xy = [dir > 0 ? 750 : 190, 250]; } } }
      else {
        if (v > 1 && R() < .11) { miss(); S.or++; txt = `${N[t]} grabs the offensive rebound and `; }
        if (v === 1) { S.ft++; S.fta += 2; xy = [dir > 0 ? 750 : 190, 250]; kind = "ft"; txt = `${N[t]} makes one of two free throws.`; }
        else if (v === 2 && R() < .17) { S.ft += 2; S.fta += 2; xy = [dir > 0 ? 750 : 190, 250]; kind = "ft"; txt = `${N[t]} makes both free throws.`; }
        else if (v === 3 && three[t] && R() < .9) { S.fg++; S.fga++; S.t3++; S.a3++; xy = spotOf(true); kind = "made"; txt = (txt || `${N[t]} `) + "hits a three."; }
        else { S.fg++; S.fga++; xy = spotOf(false); kind = "made"; const near = Math.hypot(xy[0] - (dir > 0 ? 888 : 52), xy[1] - 250); txt = (txt || `${N[t]} `) + (near < 45 ? pick(["scores at the rim", "finishes a layup", "dunks it"]) : near < 110 ? "scores in the lane" : "hits a jumper"); if (v === 3) { S.ft++; S.fta++; txt += " and the free throw"; } txt += "."; }
        score[t] += v;
      }
      for (const x of line) while (x.length <= pi) x.push(0); line[t][pi] += v;
      const r = k ? left / (len * qs) : left / L, tied = score[0] === score[1];
      const lead = score[0] - score[1], was = lead - (t ? -v : v); if (v && Math.sign(was) !== Math.sign(lead) && lead) big = left < 120 ? "GO-AHEAD" : null;
      let hot = 0; if (v) { const b4 = by === t ? streak : 0; streak = b4 + v; by = t; if (!big && Math.floor(streak / 4) > Math.floor(b4 / 4) && streak >= 8) { hot = 1; big = streak + "–0 RUN"; } }
      ev.push({per: k ? (k > 1 ? k : "") + "OT" : (o.college ? ord(pi + 1) + " half" : "Q" + (pi + 1)), clock: clk(k ? left : left - (qs - 1 - pi) * len), score: score.slice(), line: line.map(x => x.slice()), poss: t, txt, xy, kind, team: t, big, pts: v, stats: st.map(x => ({...x})), run: hot, w: big ? 2 : left < 60 ? 1.8 : 1, wp: left <= 0 && tied ? .5 : normWP(lead, o.sp, o.sd, Math.max(r, .0004))});
    }
    if (k + 1 < P.length) ev.push({...ev[ev.length - 1], txt: "Tied at the end of " + (k ? "overtime" : "regulation") + ". Overtime.", kind: null, big: "OVERTIME", w: 2, wp: .5, clock: "0:00"});
  });
  ev.push({...ev[ev.length - 1], per: "Final", clock: "", txt: fin(N, score), kind: null, big: null, w: 1, last: 1, wp: score[0] > score[1] ? 1 : 0});
  return {ev, score};
}

/* ---------- soccer and hockey: attacks up and down, each with a chance of a shot and a goal ---------- */
function poisWP(d, la, lb, tie) { const P = l => { const a = [Math.exp(-l)]; for (let k = 1; k < 14; k++) a.push(a[k - 1] * l / k); return a; }, A = P(la), B = P(lb); let w = 0, t = 0; for (let i = 0; i < 14; i++) for (let j = 0; j < 14; j++) { const m = d + i - j, p = A[i] * B[j]; if (m > 0) w += p; else if (m === 0) t += p; } return [w + t * tie, t]; }
function goals(o) {
  const N = o.names, ice = o.sport === "hockey", ev = [], score = [0, 0], line = [[], []], st = [0, 1].map(() => ice ? {sh: 0, sv: 0, pim: 0, ppg: 0, pp: 0} : {pos: 0, sh: 0, on: 0, co: 0, fo: 0, yc: 0, rc: 0});
  const W = ice ? 1000 : 1050, H = ice ? 425 : 680, [la, lb] = o.exp, share = clamp(.5 + .32 * (la - lb) / (la + lb), .25, .75);
  let pp = null, pens = null, pos = [W / 2, H / 2];
  const tie = ice ? .5 + .2 * (la - lb) / (la + lb) : .5;
  const snapS = () => { const q = st[0].pos + st[1].pos; return st.map(x => ice ? {...x} : {...x, pos: q ? Math.round(x.pos / q * 100) : 50}); };
  const push = (per, clock, left, x) => { let wp, dr = 0; if (left <= 0) wp = score[0] > score[1] ? 1 : score[0] < score[1] ? 0 : .5; else [wp, dr] = poisWP(score[0] - score[1], la * left, lb * left, tie); if (!ice && !o.ko) { wp -= dr * tie; if (left <= 0 && score[0] === score[1]) { wp = 0; dr = 1; } } else dr = null; ev.push({per, clock, score: score.slice(), line: line.map(l => l.slice()), stats: snapS(), w: 1, wp, draw: dr, pens: pens && pens.map(p => p.slice()), ...x}); };
  const at = (t, f, y) => [t ? W * (1 - f) : W * f, y];
  const goalAt = t => [t ? (ice ? 47 : 2) : W - (ice ? 47 : 2), H / 2 + (R() - .5) * (ice ? 16 : 44)];
  const stretch = (pi, label, K, T, lam, left0, left1, added) => {   // one period: K attacks at random times in T seconds
    for (const l of line) while (l.length <= pi) l.push(0);
    const times = Array.from({length: K}, () => R() * T).sort((a, b) => a - b), base = ice ? 30 : 12.5;
    for (let i = 0; i < K; i++) {
      const s = times[i], t = R() < (ice ? .5 : share) ? 0 : 1, l = lam[t], full = ice ? 170 : 150, mine = full * (ice ? .5 : t ? 1 - share : share);
      const cap = (pi < 2 ? (pi + 1) * 45 : 90 + (pi - 1) * 15), m0 = pi < 2 ? pi * 45 : 90 + (pi - 2) * 15, mm = m0 + Math.floor(s / 60) + 1;
      const clock = ice ? clk(T - s) : mm > cap ? `${cap}+${mm - cap}′` : mm + "′", left = Math.max(.0005, left0 + (left1 - left0) * (i + 1) / K);
      if (pp && s > pp.end) pp = null;
      const adj = !ice ? 1 : (pp ? (pp.t === t ? 2.2 : .3) : 1) / 1.05;
      const all = o.exp[t], shots = ice ? 30 * Math.pow(all / 3, .25) : base * Math.pow(all / 1.35, .5), pShot = Math.min(.95, shots / mine * adj), pGoal = all / shots, y = 40 + R() * (H - 80);
      if (!ice) st[t].pos += .6 + R();
      const mid = at(t, .3 + R() * .3, 40 + R() * (H - 80)), path = [pos, mid];
      if (R() < pShot) {
        st[t].sh++; const close = Math.pow(R(), 1.3), from = at(t, ice ? .9 - close * .25 : .93 - close * .24, H / 2 + (R() - .5) * (ice ? 260 : 380) * (.35 + close)); path.push(from);
        const g = goalAt(t), pen = !ice && R() < .09;
        if (R() < pGoal) {
          score[t]++; line[t][pi]++; if (ice) { if (pp && pp.t === t) st[t].ppg++; } else st[t].on++;
          const how = ice ? (pp ? (pp.t === t ? "scores on the power play" : "scores shorthanded") : pick(["scores from the slot", "scores on a rebound", "beats the goalie with a wrist shot", "scores on a one-timer", "scores on a breakaway"])) : pen ? "scores from the penalty spot" : pick(["scores from close range", "scores with a header", "finishes a counterattack", "scores from outside the box", "scores after a corner", "finishes a through ball"]);
          const p2 = pen ? [pos, mid, at(t, .895, H / 2)] : path; push(label, clock, left, {txt: `GOAL! ${N[t]} ${how}.`, path: [...p2, g], shot: "goal", from: p2[p2.length - 1], team: t, poss: t, big: "GOAL", w: 5, pp: pp && pp.t});
          if (ice && pp && pp.t === t) pp = null; pos = [W / 2, H / 2]; continue;
        }
        const on = ice || R() < .28; if (on) { if (ice) st[1 - t].sv++; else st[t].on++; }
        const wide = at(t, .995, H / 2 + (R() < .5 ? -1 : 1) * (40 + R() * 90));
        push(label, clock, left, {txt: on ? `${N[t]} ${pick(ice ? ["shot", "slap shot", "wrist shot"] : ["shot", "header", "effort from distance"])} is saved.` : `${N[t]} ${pick(["shoots wide", "shoots over the bar", "has a shot blocked", "hits the side netting"])}.`, path: [...path, on ? g : wide], shot: on ? "save" : "miss", from, team: t, poss: t, w: 1.3, pp: pp && pp.t});
        if (!ice && R() < .3) st[t].co++; pos = on ? at(t, .9, H / 2) : at(t, .95, y); continue;
      }
      const e = at(t, .5 + R() * .32, y); path.push(e); pos = e; let txt, x = {};
      if (ice) {
        if (!pp && R() < .052) { const d = 1 - t; st[d].pim += 2; st[t].pp++; pp = {t, end: s + 120}; txt = `${N[d]} penalty, two minutes for ${pick(["tripping", "hooking", "slashing", "holding", "interference", "high-sticking"])}.`; x = {w: 1.5, card: "pen"}; }
        else txt = pick([`${N[t]} carries into the zone; ${N[1 - t]} clears.`, `${N[1 - t]} breaks up the pass.`, `${N[t]} dumps it in and changes.`, `${N[t]} turns it over at the blue line.`, `Battle along the boards, ${N[1 - t]} comes away with it.`]);
      } else {
        const r = R();
        if (r < .17) { const d = 1 - t; st[d].fo++; if (R() < .17) { st[d].yc++; txt = `Yellow card, ${N[d]}.`; x = {card: "yel", w: 1.5}; } else if (R() < .006) { st[d].rc++; txt = `Red card! ${N[d]} loses a player.`; x = {card: "red", w: 3}; } else txt = `${N[d]} gives away a free kick.`; }
        else if (r < .24) { st[t].co++; txt = `Corner for ${N[t]}, cleared.`; path.push(at(t, .995, y < H / 2 ? 6 : H - 6)); }
        else if (r < .28) txt = `${N[t]} is caught offside.`;
        else txt = pick([`${N[t]} builds from the back, and ${N[1 - t]} wins it.`, `${N[t]} cross is headed clear.`, `${N[1 - t]} intercepts in midfield.`, `${N[t]} keeps the ball, then loses it out wide.`, `${N[t]} long ball runs through to the keeper.`]);
      }
      push(label, clock, left, {txt, path, team: t, poss: t, pp: pp && pp.t, w: .8, ...x});
    }
  };
  const brk = (per, left, txt) => { pp = null; pos = [W / 2, H / 2]; push(per, "", left, {txt, path: [pos], w: 1.5}); };
  if (ice) {
    for (let i = 0; i < 3; i++) { const K = i < 2 ? 57 : 56; stretch(i, ord(i + 1), K, 1200, o.exp, 1 - i / 3, 1 - (i + 1) / 3); if (i < 2) brk(ord(i + 1) + " int.", 1 - (i + 1) / 3, `End of the ${["first", "second"][i]} period.`); }
    if (score[0] === score[1]) {
      for (const l of line) l.push(0); pp = null; const dec = R() < .6, w = dec ? (R() < la / (la + lb) ? 0 : 1) : R() < .5 + .15 * (la - lb) / (la + lb) ? 0 : 1, n = 3 + Math.floor(R() * 9), ot = o.playoff ? 1200 : 300; brk("OT", .02, "Tied after three periods. Overtime.");
      for (let i = 0; i < n; i++) { const t = R() < .5 ? 0 : 1, f = at(t, .7 + R() * .2, H * .2 + R() * H * .6), c = clk(ot * (1 - (i + 1) / (dec ? 12.5 : n))), sh = R() < .4; if (i === n - 1 && dec) { score[w]++; line[w][3]++; st[w].sh++; const f2 = at(w, .88, H / 2 + (R() - .5) * 120); push("OT", c, 0, {txt: `GOAL! ${N[w]} wins it in overtime.`, path: [pos, f2, goalAt(w)], from: f2, shot: "goal", team: w, poss: w, big: "OVERTIME WINNER", w: 5}); } else { if (sh) { st[t].sh++; st[1 - t].sv++; } push("OT", c, .02, {txt: sh ? `${N[t]} shot is saved.` : `${N[t]} can't get a shot away.`, path: [pos, f, ...(sh ? [goalAt(t)] : [])], from: f, shot: sh ? "save" : null, team: t, poss: t}); pos = f; } }
      if (!dec) shootout(w, .33, 3, "SO");
    }
  } else {
    stretch(0, "1st half", 74, 2700 + 60 * (1 + R() * 3), o.exp, 1, .5); brk("Half-time", .5, "Half-time."); stretch(1, "2nd half", 76, 2700 + 60 * (2 + R() * 5), o.exp, .5, 0);
    if (o.ko && score[0] === score[1]) { brk("Extra time", 1 / 3, "Level after 90 minutes. Extra time."); stretch(2, "Extra time", 25, 960, o.exp, 1 / 3, 1 / 6); stretch(3, "Extra time", 25, 960, o.exp, 1 / 6, 0); if (score[0] === score[1]) shootout(-1, .76, 5, "Penalties"); }
  }
  function shootout(w, p, n, label) {   // w: the winner if already settled (hockey's shootout odds come from the site's model), else -1
    let kicks; do { kicks = []; const s = [0, 0], k = [0, 0]; for (let i = 0; ; i++) { const t = i % 2, ok = R() < p; k[t]++; if (ok) s[t]++; kicks.push([t, ok, s.slice()]); const rem = [Math.max(0, n - k[0]), Math.max(0, n - k[1])]; if (k[0] >= n && k[1] >= n ? k[0] === k[1] && s[0] !== s[1] : s[0] > s[1] + rem[1] || s[1] > s[0] + rem[0]) break; } kicks.win = s[0] > s[1] ? 0 : 1; } while (w >= 0 && kicks.win !== w);
    pens = [[], []]; push(label, "", .001, {txt: ice ? "Still tied. Shootout." : "Still level. Penalties.", path: [[W / 2, H / 2]], w: 2});
    kicks.forEach(([t, ok, s]) => { pens[t].push(ok ? 1 : 0); const f = at(0, ice ? .87 : .895, H / 2); push(label, `${s[0]}–${s[1]}`, .001, {txt: `${N[t]} ${ok ? "scores" : pick(["is saved", "misses"])}.`, path: [f, ok ? goalAt(0) : [W - 20, H / 2 + (R() < .5 ? -60 : 60)]], from: f, shot: ok ? "goal" : "miss", team: t, poss: t, w: 2, wp: clamp(.5 + (s[0] - s[1]) * .2, .05, .95)}); });
    pens.win = kicks.win; if (ice) { score[kicks.win]++; line[kicks.win][3]++; }
  }
  const win = pens ? pens.win : score[0] > score[1] ? 0 : score[1] > score[0] ? 1 : -1;
  push("Final", "", 0, {txt: pens && !ice ? `${N[win]} wins on penalties, ${pens[win].filter(Boolean).length}–${pens[1 - win].filter(Boolean).length}.` : fin(N, score) + (pens ? " Won in the shootout." : ""), path: null, last: 1}); if (win >= 0) { const l = ev[ev.length - 1]; l.wp = win ? 0 : 1; if (l.draw != null) l.draw = 0; }
  return {ev, score, win};
}

/* ---------- baseball: every plate appearance ---------- */
function baseball(o, e, rec) {
  const N = o.names, yr = o.years, ev = [], score = [0, 0], line = [[], []], st = [0, 1].map(() => ({h: 0, hr: 0, bb: 0, k: 0, lob: 0})), away = 1 - o.home;
  const mix = yr.map(y => ({hr: lerp(y, [[1900, .004], [1919, .005], [1930, .014], [1955, .022], [1968, .016], [1987, .027], [2000, .03], [2019, .036], [2026, .031]]), k: lerp(y, [[1871, .04], [1900, .08], [1930, .08], [1960, .135], [1990, .15], [2010, .185], [2024, .225]]), d: lerp(y, [[1900, .032], [1930, .045], [1970, .036], [2020, .045]]), t: lerp(y, [[1900, .013], [1930, .01], [1960, .006], [2020, .004]]), bb: lerp(y, [[1875, .015], [1900, .065], [1950, .1], [2024, .09]]), s: lerp(y, [[1900, .175], [1930, .18], [1970, .165], [2024, .14]])}));
  const home = [500, 540], B = [home, [650, 400], [500, 262], [350, 400]], land = (a, r) => [500 + Math.sin(a) * r, 540 - Math.cos(a) * r];
  const maxI = 30; let inn = 0;
  for (; inn < maxI; inn++) for (let h = 0; h < 2; h++) {
    const t = h ? o.home : away; if (h && inn >= 8 && score[t] > score[1 - t]) break;
    let outs = 0, b = [0, 0, 0]; line[t][inn] = 0; const f = Math.exp(e[t]), M = mix[t], lab = (h ? "Bottom " : "Top ") + ord(inn + 1);
    const wp = () => { const done = inn + (h ? (outs / 3) : 0), leftT = Math.max(0, 9 - inn - outs / 3), leftO = h ? Math.max(0, 8 - inn) : Math.max(0, 9 - inn), la = o.exp[t] / 9, lb = o.exp[1 - t] / 9, xr = (b[0] * .38 + b[1] * .63 + b[2] * .9) * (1 - outs * .27); const mu = score[t] - score[1 - t] + xr + la * leftT - lb * leftO, v = 2.1 * (la * leftT + lb * leftO) + .35 * xr; const p = v < .01 ? (mu > .01 ? 1 : mu < -.01 ? 0 : .5) : Phi(mu / Math.sqrt(v)); return t ? 1 - p : p; };
    const push = (txt, x = {}) => rec && ev.push({per: lab, clock: "", score: score.slice(), line: line.map(l => l.slice()), poss: t, txt, outs, bases: b.slice(), stats: st.map(s => ({...s})), w: 1, wp: wp(), team: t, ...x});
    push(inn === 9 && !h ? `Extra innings. ${N[t]} comes to bat.` : `${lab}. ${N[t]} comes to bat.`, {w: .8, bases: [0, 0, 0]});
    while (outs < 3) {
      const r = R(), pHR = M.hr * f * f, pT = M.t * f, pD = M.d * f, pS = M.s * f, pBB = M.bb * f, kk = clamp(M.k / Math.sqrt(f), .02, .4), a = (R() - .5) * 1.5; let runs = 0, txt, at, big, hit = 0, air = 1;
      const was = b.slice(), sc = n => { runs += n; };
      if (r < pHR) { sc(1 + b[0] + b[1] + b[2]); b = [0, 0, 0]; hit = 4; at = land(a, 440 + R() * 40); txt = runs === 4 ? `GRAND SLAM! ${N[t]} clears the bases.` : runs > 1 ? `${N[t]} hits a ${runs === 2 ? "two" : "three"}-run home run.` : `${N[t]} hits a solo home run.`; big = runs === 4 ? "GRAND SLAM" : "HOME RUN"; st[t].hr++; }
      else if (r < pHR + pT) { sc(b[0] + b[1] + b[2]); b = [0, 0, 1]; hit = 3; at = land((R() < .5 ? -1 : 1) * (.45 + R() * .25), 385); txt = `${N[t]} triples`; }
      else if (r < pHR + pT + pD) { const f1 = b[0] && R() < .42; sc(b[1] + b[2] + (f1 ? 1 : 0)); b = [0, 1, b[0] && !f1 ? 1 : 0]; hit = 2; at = land((R() < .5 ? -1 : 1) * (.2 + R() * .5), 340); txt = `${N[t]} doubles`; }
      else if (r < pHR + pT + pD + pS) { const s2 = b[1] && R() < .6, f3 = b[0] && !(b[1] && !s2) && R() < .28; sc(b[2] + (s2 ? 1 : 0)); b = [1, b[0] && !f3 ? 1 : 0, (b[1] && !s2) || f3 ? 1 : 0]; hit = 1; at = land(a, 250 + R() * 50); air = .4; txt = `${N[t]} singles`; }
      else if (r < pHR + pT + pD + pS + pBB) { if (b[0] && b[1] && b[2]) sc(1); b = [1, b[0] || b[1] ? (b[0] ? 1 : b[1]) : 0, b[0] && b[1] ? 1 : b[2]]; st[t].bb++; at = null; txt = R() < .1 ? `${N[t]} batter is hit by a pitch` : `${N[t]} draws a walk`; }
      else if (r < pHR + pT + pD + pS + pBB + kk) { outs++; st[t].k++; at = null; txt = `${N[t]} strikes out`; }
      else if (R() < .47) { at = land(a * .9, 150 + R() * 40); air = 0; if (b[0] && outs < 2 && R() < .25) { outs += 2; const all = b[2] && outs < 3; if (all) sc(1); b = [0, 0, b[1] && outs < 3 ? 1 : 0]; txt = `${N[t]} grounds into a double play`; } else { outs++; if (outs < 3) { if (b[2] && !b[0] && R() < .45) { sc(1); b[2] = 0; } if (b[1] && !b[2] && R() < .5) { b[1] = 0; b[2] = 1; } } txt = `${N[t]} grounds out`; } }
      else { outs++; const deep = R() < .5; at = land(a, deep ? 330 : 240); txt = `${N[t]} ${pick(["flies out", "flies out", "lines out", "pops out"])}`; if (deep && b[2] && outs < 3 && R() < .75) { sc(1); b[2] = 0; txt = `${N[t]} hits a sacrifice fly`; } }
      if (inn >= 8 && h && score[t] + runs > score[1 - t] && hit !== 4) runs = Math.min(runs, score[1 - t] - score[t] + 1);
      score[t] += runs; line[t][inn] += runs; if (hit) st[t].h++; if (outs >= 3) { st[t].lob += was[0] + was[1] + was[2]; }
      const off = inn >= 8 && h && score[t] > score[1 - t]; if (off) big = "WALK-OFF";
      push(txt + (hit === 4 || txt.includes("bases") ? "" : runs ? `, ${runs === 1 ? "a run scores" : runs + " runs score"}.` : "."), {at, air, hit, big: big || (runs > 1 ? runs + " RUNS" : null), runs, w: big ? 3.5 : runs ? 2 : 1, outs: Math.min(3, outs), ...(off ? {wp: t ? 0 : 1} : {})});
      if (off) { outs = 9; }
    }
    if (inn >= 8 && h && score[0] !== score[1]) { inn = 99; break; }
    if (inn >= 8 && !h && score[o.home] > score[away]) { inn = 99; break; }
  }
  if (score[0] === score[1]) score[R() < o.exp[0] / (o.exp[0] + o.exp[1]) ? 0 : 1]++;
  if (rec) ev.push({...ev[ev.length - 1], per: "Final", txt: fin(N, score), at: null, hit: 0, big: null, bases: [0, 0, 0], outs: 0, w: 1, wp: score[0] > score[1] ? 1 : 0, last: 1, score: score.slice()});
  return {ev, score};
}

/* one whole game */
const memo = {};
function game(o) {
  if (o.sport === "basketball") return basketball(o);
  if (o.sport === "soccer" || o.sport === "hockey") return goals(o);
  const fb = o.sport === "football", key = JSON.stringify([o.sport, o.college, o.exp, o.sd, o.years, o.home]);
  const T = memo[key] || (memo[key] = fb ? tune(e => playF(o, e, false), o.exp, o.exp.map(x => (x - 21) / 5), 5.5, 7, 300, true) : tune(e => baseball(o, e, false), o.exp, [0, 0], Math.max(3, (o.exp[0] + o.exp[1]) * 1.1), 7, 420));
  const more = fb ? randn() * Math.sqrt(Math.max(0, o.sd ** 2 - T.sd ** 2)) / T.per : 0;
  const e = [T.e[0] + more, T.e[1] - more]; return fb ? playF(o, e, true) : baseball(o, e, true);
}

if (typeof document === "undefined") { module.exports = {game}; return; }

/* ================= the player ================= */
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
const CSS = `.lvg{margin:16px 0;background:var(--card,#fff);color:var(--ink,#111);border:1px solid var(--line,#ddd);border-radius:10px;padding:18px}
.lvg h2{margin:0 0 4px}.lvg p{margin:0}.lvg button:disabled{opacity:.4;cursor:default}.lvg .v-s{color:var(--mute,#666);font-size:14px}
.lvg button,.lvg select{width:auto;min-height:42px;padding:0 14px;cursor:pointer}.lvg .v-go{background:var(--ink,#111);color:var(--card,#fff);border-color:var(--ink,#111);font-weight:600}
.lvg .v-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:12px}.lvg .v-bar label{display:flex;gap:8px;align-items:center;margin:0;font-size:14px;color:var(--mute,#666)}
.lvg .v-sb{display:grid;grid-template-columns:1fr auto 1fr;gap:12px;align-items:center;background:#15171a;color:#f5f3ec;border-radius:10px 10px 0 0;padding:10px 16px;margin-top:14px}
.lvg .v-sb>div{display:flex;align-items:center;gap:10px;min-width:0}.lvg .v-sb>div:last-child{flex-direction:row-reverse;text-align:right}.lvg .v-sb i{width:8px;height:38px;border-radius:3px;flex:none;border:1px solid #fff5}
.lvg .v-sb span{font-weight:600;line-height:1.15;overflow-wrap:anywhere}.lvg .v-sb b{font-size:36px;line-height:1;margin-left:auto;font-variant-numeric:tabular-nums}.lvg .v-sb>div:last-child b{margin:0 auto 0 0}
.lvg .v-sb .v-ck{flex-direction:column;gap:2px;min-width:84px;white-space:nowrap;text-align:center;font-weight:600;font-variant-numeric:tabular-nums}.lvg .v-sb .v-ck small{font-weight:500;color:#b9bdc3;font-size:13px}
.lvg .v-fd{position:relative;overflow:hidden;background:#15171a}.lvg .v-fd svg{display:block;width:100%;height:auto;max-height:min(520px,70vh)}
.lvg .v-pop{position:absolute;left:50%;top:14%;transform:translateX(-50%);padding:6px 18px;border-radius:8px;color:#fff;border:2px solid #fff;font-weight:700;font-size:clamp(18px,4vw,32px);white-space:nowrap;pointer-events:none}
.lvg .v-call{background:#15171a;color:#f5f3ec;padding:10px 16px;min-height:62px;border-radius:0 0 10px 10px;font-size:17px;line-height:1.3}
.lvg .v-cols{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:22px;margin-top:16px}.lvg h3{font-size:16px;margin:0 0 6px}
.lvg .v-log{max-height:300px;overflow:auto;font-size:14px;line-height:1.35}.lvg .v-log div{padding:5px 0;border-bottom:1px solid var(--line,#ddd);display:grid;grid-template-columns:82px 1fr auto;gap:8px}.lvg .v-log small{color:var(--mute,#666);font-size:12.5px}.lvg .v-log .v-k{font-weight:650}
.lvg table{width:100%;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums;margin:0 0 14px}.lvg td,.lvg th{padding:4px 6px;border-bottom:1px solid var(--line,#ddd);text-align:center;white-space:nowrap}.lvg td:first-child,.lvg th:first-child{text-align:left;white-space:normal}
.lvg .v-ls{overflow-x:auto}.lvg .v-wp{display:block;width:100%;height:110px}.lvg .v-drs{max-height:520px;margin-bottom:14px}.lvg .v-log button.v-dr{display:grid;grid-template-columns:72px 1fr 118px;gap:8px;align-items:center;width:100%;min-height:44px;padding:4px;margin:0;border:0;border-bottom:1px solid var(--line,#ddd);border-radius:0;background:none;color:inherit;font:inherit;font-size:12.5px;line-height:1.3;text-align:left}.lvg .v-log button.v-dr:hover,.lvg .v-log button.v-dr[aria-expanded=true]{background:color-mix(in srgb,var(--ink,#111) 7%,transparent)}.lvg .v-dr svg{width:100%;height:18px;display:block}.lvg .v-dr em{font-style:normal;color:var(--mute,#666)}.lvg .v-dr span b,.lvg .v-dr span em{display:block}
.lvg .v-log .v-open{display:block;padding:0 0 8px}.lvg .v-open svg{display:block;width:100%;height:auto}.lvg .v-dh,.lvg .v-log .v-dh{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 16px;align-items:center;background:#15171a;color:#f5f3ec;padding:8px 16px 0;font-size:14px;border:0}.lvg .v-log .v-dh{padding:8px 10px}.lvg .v-key{display:flex;flex-wrap:wrap;gap:2px 14px;font-size:13px;color:#cfd2d6}.lvg .v-key span{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}.lvg .v-key i{width:16px;height:9px;border-radius:2px}.lvg .v-key .v-no{width:10px;height:10px;box-sizing:border-box;border:2.5px solid #9aa0a6;border-radius:50%;background:#fff}
@keyframes lvgCut{from{clip-path:var(--cut)}to{clip-path:inset(-9px -60px)}}.lvg .v-now{animation:lvgCut var(--ms,.5s) linear}
@media(max-width:760px){.lvg .v-cols{grid-template-columns:minmax(0,1fr)}.lvg{padding:14px}.lvg .v-sb{padding:8px 10px;gap:6px}.lvg .v-sb b{font-size:27px}.lvg .v-sb span{font-size:13.5px}.lvg .v-sb{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:4px 30px}.lvg .v-sb>div{gap:8px}.lvg .v-sb>div>span{min-width:0;flex:1}.lvg .v-sb>div>b{flex:none}.lvg .v-sb .v-ck>span{flex:none}.lvg .v-sb .v-ck{grid-column:1/-1;order:-1;flex-direction:row;justify-content:center;gap:10px;font-size:15px}.lvg .v-log button.v-dr{grid-template-columns:60px 1fr 100px}.lvg .v-log div{grid-template-columns:70px 1fr auto}}`;
const L = (x1, y1, x2, y2, x = "") => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${x}/>`;
const FIELD = {
  football: (c, H = 480) => {   // yard lines every five yards, a tick for every yard, numbers along the top; the drive is stacked below them
    const f = H > 600 ? 46 : 30; let s = `<rect width="1200" height="${H}" fill="#1f7a34"/><rect width="100" height="${H}" fill="${c[0]}"/><rect x="1100" width="100" height="${H}" fill="${c[1]}"/><g stroke="#fff" stroke-width="2">`;
    for (let y = 0; y <= 100; y++) s += y % 5 ? L(100 + y * 10, 0, 100 + y * 10, 16, 'opacity=".8"') + L(100 + y * 10, H - 16, 100 + y * 10, H, 'opacity=".8"') : L(100 + y * 10, 0, 100 + y * 10, H, `opacity="${y % 10 ? .4 : .75}"`);
    s += `</g><g fill="#fff" stroke="#1f7a34" stroke-width="8" paint-order="stroke" font-size="${f}" font-weight="700" text-anchor="middle">`; for (let y = 10; y < 100; y += 10) s += `<text x="${100 + y * 10}" y="${24 + f}">${y > 50 ? 100 - y : y}</text>`;
    return [`0 0 1200 ${H}`, s + "</g>"];
  },
  basketball: () => { const half = `<rect x="0" y="170" width="190" height="160" fill="#b9783f"/><circle cx="190" cy="250" r="60"/><path d="M0 30H140A237 237 0 0 1 140 470H0"/><line x1="40" y1="220" x2="40" y2="280"/><circle cx="52" cy="250" r="9" stroke="#e0442c" stroke-width="4"/>`; return ["0 0 940 500", `<rect width="940" height="500" fill="#d9a066"/><g fill="none" stroke="#fff" stroke-width="3"><rect x="1.5" y="1.5" width="937" height="497"/>${L(470, 0, 470, 500)}<circle cx="470" cy="250" r="60"/><g>${half}</g><g transform="translate(940 0) scale(-1 1)">${half}</g></g>`]; },
  soccer: () => { let s = `<rect width="1050" height="680" fill="#2f7d40"/>`; for (let i = 0; i < 10; i += 2) s += `<rect x="${i * 105}" width="105" height="680" fill="#34854a"/>`; const h = `<rect x="2" y="138.5" width="165" height="403"/><rect x="2" y="248.5" width="55" height="183"/><path d="M165 267A91 91 0 0 1 165 413"/><rect x="-8" y="303" width="12" height="74" stroke-width="5"/>`; return ["-12 -4 1074 688", s + `<g fill="none" stroke="#fff" stroke-width="3" opacity=".85"><rect x="1.5" y="1.5" width="1047" height="677"/>${L(525, 0, 525, 680)}<circle cx="525" cy="340" r="91"/><g>${h}</g><g transform="translate(1050 0) scale(-1 1)">${h}</g></g>`]; },
  hockey: () => { const h = `${L(55, 8, 55, 417, 'stroke="#c8323c" stroke-width="2"')}<path d="M55 190A26 26 0 0 1 55 235" fill="#8cc7ea"/><rect x="42" y="199" width="13" height="27" stroke="#c8323c" stroke-width="3"/><circle cx="155" cy="102" r="74" stroke="#c8323c" stroke-width="2"/><circle cx="155" cy="323" r="74" stroke="#c8323c" stroke-width="2"/>${L(375, 2, 375, 423, 'stroke="#2456a8" stroke-width="8"')}`; return ["0 0 1000 425", `<rect x="2" y="2" width="996" height="421" rx="130" fill="#f4f9fc" stroke="#8a949c" stroke-width="4"/><g fill="none">${L(500, 2, 500, 423, 'stroke="#c8323c" stroke-width="6"')}<circle cx="500" cy="212" r="74" stroke="#2456a8" stroke-width="2"/><g>${h}</g><g transform="translate(1000 0) scale(-1 1)">${h}</g></g>`]; },
  baseball: () => ["0 40 1000 540", `<rect y="40" width="1000" height="540" fill="#20262b"/><path d="M500 560L140 200A520 520 0 0 1 860 200Z" fill="#2f7a3d" stroke="#d9c7a0" stroke-width="10"/><path d="M500 560L322 382A250 250 0 0 1 678 382Z" fill="#b98250"/><path d="M500 520L630 400L500 285L370 400Z" fill="#37874a"/>${L(500, 545, 140, 200, 'stroke="#fff" stroke-width="2"')}${L(500, 545, 860, 200, 'stroke="#fff" stroke-width="2"')}<circle cx="500" cy="405" r="15" fill="#b98250"/><path d="M500 548l9-8v-8h-18v8z" fill="#fff"/>`]
};
const STAT = {football: [["yd", "Total yards"], ["pa", "Passing"], ["ru", "Rushing"], ["fd", "First downs"], ["t3", "Third downs", s => s.m3 + " of " + s.t3], ["to", "Turnovers"], ["top", "Possession", s => clk(s.top)]],
  basketball: [["fg", "Field goals", s => s.fg + "–" + s.fga], ["t3", "Threes", s => s.t3 + "–" + s.a3], ["ft", "Free throws", s => s.ft + "–" + s.fta], ["or", "Second-chance baskets"], ["to", "Turnovers"]],
  soccer: [["pos", "Possession", s => s.pos + "%"], ["sh", "Shots"], ["on", "On target"], ["co", "Corners"], ["fo", "Fouls"], ["yc", "Yellow cards"], ["rc", "Red cards"]],
  hockey: [["sh", "Shots"], ["sv", "Saves"], ["ppg", "Power-play goals", s => s.ppg + " of " + s.pp], ["pim", "Penalty minutes"]],
  baseball: [["h", "Hits"], ["hr", "Home runs"], ["bb", "Walks"], ["k", "Strikeouts"], ["lob", "Left on base"]]};
const ABOUT = {football: "Every snap is played out: down, distance, clock, field goals, punts and turnovers.", basketball: "The final score is drawn from the same model as the 10,000 games, then played out possession by possession. Shot locations are illustrative.", soccer: "Each attack has a chance of a shot and each shot a chance of a goal, set by the two teams’ expected goals.", hockey: "Each rush has a chance of a shot and each shot a chance of a goal, set by the two teams’ expected goals, with power plays.", baseball: "Every plate appearance is played out, with home runs, strikeouts and walks at about the rate of each team’s era."};
const TITLE = {football: "Watch it snap by snap", basketball: "Watch it possession by possession", soccer: "Watch the match", hockey: "Watch it shift by shift", baseball: "Watch it at-bat by at-bat"};
let O = null, root = null, G = null, i = 0, timer = 0, raf = 0, paused = false;
const q = s => root.querySelector(s), calm = matchMedia("(prefers-reduced-motion:reduce)");
const stop = () => { clearTimeout(timer); cancelAnimationFrame(raf); timer = raf = 0; };
const cities = f => f.map(n => n.replace(/ (Trail Blazers|Red Sox|White Sox|Blue Jays|Maple Leafs|Red Wings|Blue Jackets|Golden Knights|Golden Seals|North Stars|Hockey Club|Football Team|\S+)$/, "") || n);   // "Chicago scores", not "Chicago Bulls scores"
function setup(o) {   // a new matchup: put the player away until it is asked for
  O = o = {...o, names: o.names || cities(o.full), full: o.full || o.names}; if (o.names[0] === o.names[1]) o.names = o.years[0] === o.years[1] ? o.full : o.names.map((n, k) => o.years[k] + " " + n); stop(); G = null; const after = document.getElementById(o.after || "board"); if (!after) return;
  if (!root) { const st = document.createElement("style"); st.textContent = CSS; document.head.append(st); root = document.createElement("section"); root.className = "lvg"; root.setAttribute("aria-label", "Watch a simulated game"); after.after(root); }
  root.innerHTML = `<h2>${TITLE[o.sport]}</h2><p class="v-s">One simulated game, sped up. Anything can happen in one game.</p><div class="v-bar"><button type="button" class="v-go" data-a="new">▶ Watch a game</button>${speedBox()}</div><div class="v-show" hidden></div>`;
  root.onclick = e => { const b = e.target.closest("button[data-a]"); if (b) act(b.dataset.a, +b.dataset.k); };
  q("select").onchange = e => { try { localStorage.setItem("lvgSpeed", e.target.value); } catch {} if (G && !paused) { stop(); next(); } };
}
function speedBox() { let v = "120"; try { v = localStorage.getItem("lvgSpeed") || v; } catch {} return `<label>Whole game in <select>${[["30", "30 seconds"], ["60", "1 minute"], ["120", "2 minutes"], ["300", "5 minutes"], ["900", "15 minutes"]].map(([k, l]) => `<option value="${k}"${k === v ? " selected" : ""}>${l}</option>`).join("")}</select></label>`; }
function act(a, k) {
  if (a === "new") { stop(); G = game(O); G.tot = G.ev.reduce((s, e) => s + e.w, 0); i = 0; paused = false; openD = -1; drawnD = ""; build(); show(true); next(); }
  else if (!G) return;
  else if (a === "drive") { openD = openD === k ? -1 : k; drives(G.ev[i]); const b = q(`[data-k="${k}"]`); if (b) b.focus(); }
  else if (a === "pause") { paused = !paused; stop(); show(false); if (!paused) next(); }
  else if (a === "step") { stop(); paused = true; if (i < G.ev.length - 1) i++; show(true); }
  else if (a === "end") { stop(); i = G.ev.length - 1; paused = true; show(false); }
}
const wait = e => +q("select").value * 1000 * e.w / G.tot;
function next() { if (i >= G.ev.length - 1) return; timer = setTimeout(() => { i++; show(true); next(); }, wait(G.ev[i])); }
function build() {
  const [vb, f] = FIELD[O.sport](O.colors, O.sport === "football" ? fieldH() : undefined), c = O.colors, n = O.full.map((x, k) => `${(O.labels || O.years)[k]} ${esc(x)}`);
  q(".v-go").textContent = "▶ Watch another"; const sh = q(".v-show"); sh.hidden = false;
  sh.innerHTML = `<div class="v-sb"><div><i style="background:${c[0]}"></i><span>${n[0]}</span><b></b></div><div class="v-ck"><span></span><small></small></div><div><i style="background:${c[1]}"></i><span>${n[1]}</span><b></b></div></div>
<div class="v-fd"><svg viewBox="${vb}" role="img" aria-label="The ${O.sport === "basketball" ? "court" : O.sport === "hockey" ? "rink" : "field"}, showing the current play">${f}<g class="v-mk"></g><g class="v-dy"></g></svg><div class="v-pop" hidden></div></div>${O.sport === "football" ? `<div class="v-dh"><b></b>${key()}</div>` : ""}<div class="v-call"></div>
<div class="v-bar"><button type="button" data-a="pause">Pause</button><button type="button" data-a="step">Next play</button><button type="button" data-a="end">Skip to final</button></div>
<div class="v-cols"><div>${O.sport === "football" ? `<h3>Every drive</h3><p class="v-s">Pick a drive to see its plays.</p><div class="v-drs v-log"></div>` : `<h3>${O.sport === "basketball" ? "Runs and late lead changes" : O.sport === "baseball" ? "Scoring plays" : "Goals"}</h3><div class="v-sc v-log" style="max-height:190px;margin-bottom:14px"></div>`}<h3>Play by play</h3><div class="v-all v-log"></div></div>
<div><h3>Chance of winning</h3><p class="v-s v-wt"></p><svg class="v-wp" viewBox="0 0 400 110" preserveAspectRatio="none" role="img" aria-label="Chance of winning through the game"></svg><div class="v-ls"><table class="v-lt"></table></div><table class="v-st"></table></div></div><p class="v-s">${ABOUT[O.sport]}</p>`;
}
const SX = x => 100 + x * 10;
/* a drive chart: one arrow per play, top to bottom, colored by the kind of play */
const KIND = {run: ["#2b5cff", "Run"], pass: ["#e3261b", "Pass"], pen: ["#ffdc1e", "Penalty"], kick: ["#fff", "Kick"]};
const fieldH = () => matchMedia("(max-width:760px)").matches ? 800 : 480;
const playsOf = (k, E) => E.filter(x => x.kind && x.nd === k && !x.last);
function stack(P, H, live) {   // returns the arrows, and where the last one runs
  const top = H > 600 ? 96 : 72, gap = Math.min(H > 600 ? 62 : 40, (H - top - 26) / Math.max(1, P.length)), h = gap * .66; let out = "", y = 0;
  P.forEach((x, i) => {
    const a = SX(x.from), b = SX(x.to), d = Math.sign(b - a) || (x.poss ? -1 : 1), len = Math.abs(b - a), c = KIND[x.kind][0], now = live && i === P.length - 1; y = top + gap * (i + .5);
    const edge = `stroke="#06210d" stroke-width="2"`, tip = Math.min(h * .55, len); let g;
    if (x.kind === "kick") g = `<path d="M${a} ${y}H${b}" stroke="${c}" stroke-width="${h * .28}" stroke-dasharray="${h * .5} ${h * .4}" fill="none"/>`;
    else if (!len) g = `<circle cx="${a}" cy="${y}" r="${h * .36}" fill="#fff" stroke="${c}" stroke-width="${h * .2}"/>`;
    else g = `<path d="M${a} ${y - h / 2}H${b - d * tip}L${b} ${y}L${b - d * tip} ${y + h / 2}H${a}Z" fill="${c}" ${edge}/>`;
    if (x.lost) { const r = h * .42, m = b + d * (r + 8); g += `<path d="M${m - r} ${y - r}L${m + r} ${y + r}M${m + r} ${y - r}L${m - r} ${y + r}" stroke="#fff" stroke-width="${h * .26}" stroke-linecap="round"/>`; }
    out += `<g${now ? ` class="v-now" style="--cut:${d > 0 ? "inset(-9px 100% -9px 0)" : "inset(-9px 0 -9px 100%)"}"` : ""}><title>${esc(x.txt)}</title>${g}</g>`;
  });
  return [out, y, h];
}
const driveName = (t, P) => { const n = P.filter(x => x.kind === "run" || x.kind === "pass"), l = P.filter(x => x.kind !== "kick" && !(x.lost && x.kind === "pass")), y = l.length ? Math.round((l[l.length - 1].to - l[0].from) * (t ? -1 : 1)) : 0; return [n.length, clampY(y, l, t)]; };
const clampY = (y, l, t) => l.length ? Math.min(y, t ? l[0].from : 100 - l[0].from) : 0;
const key = () => `<span class="v-key">${Object.values(KIND).map(([c, n]) => `<span><i style="background:${c}"></i>${n}</span>`).join("")}<span><i class="v-no"></i>No gain</span></span>`;
let openD = -1, drawnD = "";
function show(anim) {
  const e = G.ev[i], c = O.colors, n = O.names, E = G.ev.slice(0, i + 1), sp = O.sport;
  const b = root.querySelectorAll(".v-sb b"); b[0].textContent = e.score[0]; b[1].textContent = e.score[1];
  q(".v-ck span").textContent = e.per.replace("Bottom", "Bot") + (e.clock ? (sp === "soccer" ? " " : " · ") + e.clock : "");
  q(".v-ck small").textContent = sp === "football" && e.down ? `${ord(e.down[0])} & ${e.down[1] >= 100 - (e.poss ? 100 - e.los : e.los) ? "goal" : e.down[1]}` : sp === "baseball" && !e.last ? `${e.outs} out${e.outs === 1 ? "" : "s"}` : e.pp != null ? "Power play" : "";
  q(".v-call").textContent = e.txt;
  const pop = q(".v-pop"); pop.hidden = !e.big; if (e.big) { pop.textContent = e.big; pop.style.background = c[e.team]; }
  const pb = q("[data-a=pause]"); pb.textContent = paused && i < G.ev.length - 1 ? "Resume" : "Pause"; for (const a of ["pause", "step", "end"]) q(`[data-a=${a}]`).disabled = i === G.ev.length - 1;
  draw(e, E, anim && !calm.matches);
  const row = (x, k) => `<div><small>${esc(x.per)}${x.clock ? " " + x.clock : ""}</small><span${k ? ' class="v-k"' : ""}>${esc(x.txt)}</span><small>${x.score.join("–")}</small></div>`;
  q(".v-all").innerHTML = E.slice(-60).reverse().map(x => row(x, x.big)).join("");
  const sc = q(".v-sc"); if (sc) sc.innerHTML = E.filter(x => sp === "basketball" ? x.big : sp === "baseball" ? x.runs : x.shot === "goal").reverse().map(x => row(x)).join("") || `<p class="v-s">None yet.</p>`;
  if (sp === "football") drives(e);
  const pc = v => (v > .995 && !e.last ? ">99" : v < .005 && !e.last ? "<1" : Math.round(v * 100)) + "%"; q(".v-wt").textContent = e.draw != null ? `${n[0]} ${pc(e.wp)} · draw ${pc(e.draw)} · ${n[1]} ${pc(1 - e.wp - e.draw)}` : `${n[0]} ${pc(e.wp)} · ${n[1]} ${pc(1 - e.wp)}`;
  const X = k => k / (G.ev.length - 1) * 400, pts = E.map((x, k) => [X(k), 5 + 100 * (1 - x.wp - (x.draw || 0) / 2)]), ln = pts.map(p => p.map(v => v.toFixed(1)).join(",")).join(" ");
  q(".v-wp").innerHTML = `<defs><clipPath id="lvgU"><rect width="400" height="55"/></clipPath><clipPath id="lvgD"><rect y="55" width="400" height="55"/></clipPath></defs><path d="M0 55H400" stroke="currentColor" opacity=".35" vector-effect="non-scaling-stroke"/>${[0, 1].map(t => `<g clip-path="url(#lvg${t ? "D" : "U"})"><polygon points="0,55 ${ln} ${X(i)},55" fill="${c[t]}" opacity=".55"/></g>`).join("")}<polyline points="${ln}" fill="none" stroke="currentColor" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`;
  const P = e.line, k = sp === "baseball" ? Math.max(9, P[0].length, P[1].length) : Math.max(P[0].length, P[1].length, {football: 4, basketball: O.college ? 2 : 4, hockey: 3, soccer: 2}[sp]);
  const hd = j => sp === "soccer" ? ["1st", "2nd", "ET1", "ET2"][j] : sp === "hockey" && j > 2 ? "OT" : sp === "football" && j > 3 || sp === "basketball" && j >= (O.college ? 2 : 4) ? "OT" : j + 1;
  q(".v-lt").innerHTML = `<tr><th></th>${Array.from({length: k}, (_, j) => `<th>${hd(j)}</th>`).join("")}<th>${sp === "baseball" ? "R" : "T"}</th></tr>` + (sp === "baseball" ? [1 - O.home, O.home] : [0, 1]).map(t => `<tr><td>${esc(n[t])}</td>${Array.from({length: k}, (_, j) => `<td>${P[t][j] ?? ""}</td>`).join("")}<td><b>${e.score[t]}</b></td></tr>`).join("");
  q(".v-st").innerHTML = `<tr><th></th><th>${esc(n[0])}</th><th>${esc(n[1])}</th></tr>` + STAT[sp].map(([key, l, f]) => `<tr><td>${l}</td>${e.stats.map(s => `<td>${f ? f(s) : s[key]}</td>`).join("")}</tr>`).join("");
}
function drives(e) {   // the list of finished drives; redrawn only when it changes, so a focused row keeps its focus
  const k = e.nd + "/" + openD, el = q(".v-drs"), c = O.colors; if (k === drawnD) return; drawnD = k; const H = fieldH();
  el.innerHTML = G.drives.slice(0, e.nd).map((d, n) => {
    const P = playsOf(n, G.ev), s = Math.sign(d.xb - d.xa) || 1, tip = Math.min(3, Math.abs(d.xb - d.xa)), on = n === openD, [vb, f] = on ? FIELD.football(c, H) : []; 
    return `<button type="button" class="v-dr" data-a="drive" data-k="${n}" aria-expanded="${on}"><em>${d.q} ${d.clock}</em><svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><rect width="100" height="10" fill="#1f7a34"/><path d="M50 0V10M25 0V10M75 0V10" stroke="#fff" stroke-width=".3" opacity=".6"/>${tip ? `<path d="M${d.xa} 1.5H${d.xb - s * tip}L${d.xb} 5L${d.xb - s * tip} 8.5H${d.xa}Z" fill="${c[d.t]}" stroke="#fff" stroke-width=".5"/>` : `<rect x="${d.xa - .6}" y="1" width="1.2" height="8" fill="#fff"/>`}</svg><span><b>${esc(d.res)}</b><em>${d.n} ${d.n === 1 ? "play" : "plays"}, ${d.b - d.a} yd</em></span></button>${on ? `<div class="v-open"><svg viewBox="${vb}" role="img" aria-label="${esc(O.names[d.t])} drive, play by play">${f}${stack(P, H)[0]}</svg><div class="v-dh"><b>${esc(O.names[d.t])} ${d.t ? "◀" : "▶"}</b>${key()}</div></div>` : ""}`;
  }).reverse().join("") || `<p class="v-s">The first drive is under way.</p>`;
}
const dot = (x, y, c, r, o = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="#fff" stroke-width="2.5" ${o}/>`;
function run(pts, ms, arc, ball) {   // move the ball along a path
  const seg = pts.slice(1).map((p, k) => Math.hypot(p[0] - pts[k][0], p[1] - pts[k][1])), tot = seg.reduce((a, b) => a + b, 0) || 1, t0 = performance.now(), last = pts[pts.length - 1];
  const put = f => { let d = f * tot, k = 0; while (k < seg.length - 1 && d > seg[k]) d -= seg[k++]; const a = pts[k], b = pts[k + 1] || a, u = seg[k] ? Math.min(1, d / seg[k]) : 1, h = arc ? Math.sin(Math.PI * f) * arc : 0; ball.setAttribute("transform", `translate(${a[0] + (b[0] - a[0]) * u} ${a[1] + (b[1] - a[1]) * u - h}) scale(${1 + h / 260})`); };
  cancelAnimationFrame(raf); if (!ms) { put(1); return; } put(0); const step = now => { const f = Math.min(1, (now - t0) / ms); put(f); if (f < 1) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step);
}
function draw(e, E, anim) {
  const sp = O.sport, c = O.colors, mk = q(".v-mk"), dy = q(".v-dy"), ms = anim ? Math.min(900, wait(e) * .7) : 0; let s = "", m = "";
  if (sp === "football") {
    const H = +q(".v-fd svg").getAttribute("viewBox").split(" ")[3], k = e.last && i ? G.ev[i - 1].nd : e.nd, P = playsOf(k, E), D = G.drives[k], [out, yy, h] = stack(P, H, anim && e.kind);
    if (e.down && e.fd > 0 && e.fd < 100) s += L(SX(e.fd), H > 600 ? 84 : 64, SX(e.fd), H, 'stroke="#ffb020" stroke-width="5"');
    const a = SX(e.from), b = SX(e.to), y = e.kind ? yy : H / 2, d = Math.sign(b - a) || 1, z = (h || 20) / 24;
    if (!e.kind && !e.last) s += `<path d="M${a} ${y}H${b}" stroke="#fff" stroke-width="6" stroke-dasharray="12 10"/>`;
    dy.style.setProperty("--ms", ms + "ms");
    dy.innerHTML = s + out + (e.last ? "" : `<g class="v-bl"><ellipse rx="${16 * z}" ry="${10 * z}" fill="#7a3d17" stroke="#fff" stroke-width="2.5"/></g>`);
    const t = P.length ? P[0].poss : e.poss, n = D && E.some(x => x.nd > k) || e.last ? D : null, [np, yd] = driveName(t, P);
    q(".v-dh b").textContent = `${O.names[t]} ${t ? "◀" : "▶"} ${n ? n.n : np} ${(n ? n.n : np) === 1 ? "play" : "plays"}, ${n ? n.b - n.a : yd} yards`;
    if (!e.last) run([[a, y], [b + (e.lost || e.kind === "kick" ? 0 : d * 18 * z), y]], ms, e.kick ? Math.min(90, y - 30) : 0, q(".v-bl")); return;
  }
  if (sp === "basketball") {
    const P = E.filter(x => x.kind === "made" || x.kind === "miss"); mk.innerHTML = P.slice(-90).map(x => x.kind === "made" ? dot(...x.xy, c[x.team], 7, 'opacity=".85"') : `<path d="M${x.xy[0] - 5} ${x.xy[1] - 5}l10 10m0 -10l-10 10" stroke="${c[x.team]}" stroke-width="3" opacity=".55"/>`).join("");
    if (!e.kind) { dy.innerHTML = ""; return; }
    const rim = [e.team ? 52 : 888, 250], far = [470, 250]; dy.innerHTML = `<g class="v-bl"><circle r="12" fill="#e8742c" stroke="#3a1d0b" stroke-width="2.5"/></g>${e.pts ? `<text x="${clamp(rim[0], 60, 880)}" y="200" text-anchor="middle" font-size="40" font-weight="700" fill="${c[e.team]}" stroke="#fff" stroke-width="7" paint-order="stroke">+${e.pts}</text>` : ""}`;
    run(e.kind === "to" ? [far, e.xy] : [far, e.xy, rim], ms, 0, q(".v-bl")); return;
  }
  if (sp === "soccer" || sp === "hockey") {
    const so = /^(Pen|SO)/.test(e.per);
    if (so && e.pens) { mk.innerHTML = e.pens.map((p, t) => p.map((v, k) => `<circle cx="${60 + k * 42}" cy="${60 + t * 48}" r="16" fill="${v ? c[t] : "#fff"}" stroke="${v ? "#fff" : c[t]}" stroke-width="4"/>`).join("")).join(""); }
    else mk.innerHTML = E.filter(x => x.shot && x.from && !/^(Pen|SO)/.test(x.per)).map(x => dot(x.from[0], x.from[1], x.shot === "goal" ? c[x.team] : "none", x.shot === "goal" ? 13 : 7, x.shot === "goal" ? "" : `style="stroke:${c[x.team]}" opacity=".6"`)).join("");
    if (!e.path) { dy.innerHTML = ""; return; }
    const pts = e.path, col = c[e.team ?? 0];
    dy.innerHTML = `<polyline points="${pts.map(p => p.join(",")).join(" ")}" fill="none" stroke="${sp === "hockey" ? col : "#fff"}" stroke-width="3" stroke-dasharray="4 8" opacity=".75"/>${e.card ? `<rect x="${pts[pts.length - 1][0] + 16}" y="${pts[pts.length - 1][1] - 34}" width="22" height="30" rx="3" fill="${e.card === "yel" ? "#ffd52e" : "#e0332c"}" stroke="#fff" stroke-width="2"/>` : ""}<g class="v-bl">${sp === "hockey" ? `<circle r="15" fill="${col}" stroke="#fff" stroke-width="3"/><ellipse rx="8" ry="5" fill="#111"/>` : `<circle r="17" fill="${col}" opacity=".9"/><circle r="10" fill="#fff" stroke="#111" stroke-width="2.5"/>`}</g>`;
    run(pts, ms, 0, q(".v-bl")); return;
  }
  const B = [[650, 400], [500, 262], [350, 400]];
  mk.innerHTML = E.filter(x => x.hit && x.at && x.per !== "Final").slice(-40).map(x => dot(x.at[0], x.at[1], c[x.team], x.hit === 4 ? 9 : 5, 'opacity=".6"')).join("");
  s = B.map((p, k) => `<rect x="${p[0] - 15}" y="${p[1] - 15}" width="30" height="30" transform="rotate(45 ${p[0]} ${p[1]})" fill="${e.bases[k] ? c[e.poss] : "#fff"}" stroke="#fff" stroke-width="4"/>${e.bases[k] ? `<circle cx="${p[0]}" cy="${p[1]}" r="6" fill="#fff"/>` : ""}`).join("") + `<g transform="translate(790 530)">${[0, 1, 2].map(k => `<circle cx="${k * 42}" cy="0" r="14" fill="${e.outs > k ? "#e0442c" : "none"}" stroke="#fff" stroke-width="3"/>`).join("")}<text x="42" y="40" fill="#fff" text-anchor="middle" font-size="22">Outs</text></g>`;
  if (e.at) s += L(500, 540, e.at[0], e.at[1], `stroke="${e.hit ? "#fff" : "#ffffff88"}" stroke-width="3" stroke-dasharray="4 8"`) + `<g class="v-bl"><circle r="9" fill="#fff" stroke="#c8323c" stroke-width="2.5"/></g>`;
  dy.innerHTML = s; if (e.at) run([[500, 540], e.at], ms, e.air ? 110 * e.air : 0, q(".v-bl"));
}
window.LiveGame = {setup, game};
})();
