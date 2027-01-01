// Plays thousands of games with live-game.js and compares them with the odds the simulator sites give. Run: node scripts/test-live-game.js
const {game} = require("../live-game.js");
const rn = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random()), pois = l => { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= Math.random(); } while (p > L); return k - 1; };
const T = {names: ["A", "B"], colors: ["#900", "#009"]}, mar = (sp, sd) => { let w = 0; for (let i = 0; i < 40000; i++) { const m = Math.round(sp + sd * rn()); w += m > 0 ? 1 : m ? 0 : .5; } return w / 40000; };
const gls = (a, b, f) => { let w = 0, d = 0; for (let i = 0; i < 40000; i++) { const m = pois(a) - pois(b); if (m > 0) w++; else if (!m) { d++; w += f; } } return w / 40000; };
const C = [
  ["NFL even", {sport: "football", exp: [22, 22], sd: 13, years: [2023, 1989]}, () => mar(0, 13)], ["NFL +7", {sport: "football", exp: [26, 19], sd: 13, years: [1985, 2007]}, () => mar(7, 13)], ["NFL 1930s", {sport: "football", exp: [12, 8], sd: 12, years: [1934, 1936]}, () => mar(4, 12)],
  ["CFB +17", {sport: "football", college: 1, exp: [40, 23], sd: 16, years: [2019, 1995]}, () => mar(17, 16)], ["CFB even", {sport: "football", college: 1, exp: [27, 27], sd: 16, years: [1971, 2005]}, () => mar(0, 16)],
  ["NBA +5", {sport: "basketball", sp: 5, total: 210, sd: 12, tsd: 16, years: [1996, 2017]}, () => mar(5, 12)], ["CBB -8", {sport: "basketball", college: 1, sp: -8, total: 145, sd: 11, tsd: 13, years: [1968, 2012]}, () => mar(-8, 11)],
  ["Soccer KO", {sport: "soccer", exp: [1.8, 1.1], ko: 1, years: [2011, 1989]}, () => gls(1.8, 1.1, .5 + .5 * (2 * gls(.6, 1.1 / 3, .5) - 1))], ["Soccer", {sport: "soccer", exp: [2.3, .7], years: [2011, 1989]}, () => gls(2.3, .7, 0)],
  ["NHL", {sport: "hockey", exp: [3.6, 2.7], years: [1984, 2020]}, () => gls(3.6, 2.7, .54)],
  ["MLB even", {sport: "baseball", exp: [4.5, 4.5], home: 1, years: [1927, 2018]}, () => .5], ["MLB 6-4", {sport: "baseball", exp: [6, 4], home: 0, years: [1998, 1975]}, null], ["MLB dead ball", {sport: "baseball", exp: [3.5, 3], home: 0, years: [1906, 1908]}, null]];
let bad = 0;
for (const [n, c, want] of C) {
  const o = {...T, ...c}, N = o.sport === "football" || o.sport === "baseball" ? 3000 : 12000; let w = 0, a = 0, b = 0, m2 = 0, ev = 0, miss = 0, tie = 0;
  const t0 = Date.now(); game(o); const first = Date.now() - t0;
  for (let i = 0; i < N; i++) { const g = game(o), s = g.score, e = g.ev; if (s[0] > s[1] || g.win === 0) w++; if (s[0] === s[1]) tie++; a += s[0]; b += s[1]; m2 += (s[0] - s[1]) ** 2; ev += e.length; const l = e[e.length - 1]; if (l.score.join() !== s.join() || l.line.some((x, t) => x.reduce((p, q) => p + (q || 0), 0) !== s[t]) || e.some(x => !(x.wp >= -1e-9 && x.wp <= 1 + 1e-9) || /undefined|NaN/.test(x.txt + x.clock))) miss++; }
  const p = w / N, x = want ? want() : null, exp = o.exp || [(o.total + o.sp) / 2, (o.total - o.sp) / 2], off = Math.abs(a / N - exp[0]) + Math.abs(b / N - exp[1]), okP = x == null || Math.abs(p - x) < .035, okS = off < (o.sport === "football" ? 3 : o.sport === "basketball" ? 4 : .6); if (!okP || !okS || miss) bad++;
  console.log(`${okP && okS && !miss ? "ok  " : "FAIL"} ${n.padEnd(14)} win ${(p * 100).toFixed(1)}%${x == null ? "" : ` (site ${(x * 100).toFixed(1)}%)`}  score ${(a / N).toFixed(1)}–${(b / N).toFixed(1)} (want ${exp.join("–")})  sd ${Math.sqrt(m2 / N - ((a - b) / N) ** 2).toFixed(1)}  events ${(ev / N).toFixed(0)}  level ${(tie / N * 100).toFixed(0)}%  broken ${miss}  setup ${first}ms`);
}
process.exitCode = bad ? 1 : 0;
