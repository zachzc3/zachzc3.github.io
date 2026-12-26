// node test.cjs [exact.json]  checks the page's arithmetic; exact.json comes from build.py
const fs = require('fs'), C = require('./calc.js'), assert = require('assert');
const meta = JSON.parse(fs.readFileSync(__dirname + '/cells/meta.json'));
const place = id => meta.places.find(p => p.id == id);
const cache = {}, rows = (id, s) => cache[id + s] ??= C.unpack(JSON.parse(fs.readFileSync(`${__dirname}/cells/${'mw'[s]}${place(id).f}.json`))[id]);
const run = (id, s, q) => C.run(rows(id, s), { ...C.open, ...q }, place(id), s, meta);
const inc = k => meta.steps.indexOf(k);
const Q = [{ a0: 28, a1: 40, st: 2, inc: inc(100) }, { a0: 25, a1: 35, st: 3, edu: 3, kids: 1 }, { a0: 30, a1: 45, st: 1, race: 1, inc: inc(200) }, { a0: 25, a1: 40, st: 2, occ: 1 << 8 | 1 << 9 },
  { a0: 30, a1: 50, st: 2, own: 1, vet: 1 }, { a0: 25, a1: 40, st: 2, maj: 1 << 1 | 1 << 5 }];
let n = 0, inside = 0;
if (process.argv[2]) JSON.parse(fs.readFileSync(process.argv[2])).forEach(([id, s, want], i) => {
  const r = run(id, s, Q[i % 6]);
  console.log(id, 'mw'[s], 'exact', (want * 100).toFixed(3) + '%', 'page', (r.share * 100).toFixed(3) + '%', 'range', (r.lo * 100).toFixed(3), (r.hi * 100).toFixed(3));
  // the page claims a 90% range: every answer must be near it, and most must be inside it
  assert(Math.abs(r.share - want) < (r.hi - r.lo)); n++; if (want >= r.lo && want <= r.hi) inside++;
});
if (n) { console.log(`exact answer inside the stated range: ${inside} of ${n}`); assert(inside / n >= .8); }
for (const p of meta.places) for (const s of [0, 1]) {
  const r = rows(p.id, s); assert(Math.abs(r.total / p.pop[s] - 1) < .02, p.name + r.total / p.pop[s]);
  assert(Math.abs(run(p.id, s, {}).share - 1) < 1e-6);
}
const show = (n, id, s, q) => { const r = run(id, s, q); console.log(n, (r.share * 100).toFixed(3) + '%', Math.round(r.people)); return r.share; };
const near = (x, a, b) => assert(x > a && x < b, x);
near(show('men 6ft+', 'us', 0, { h0: 72 }), .135, .165);
near(show('women 5ft4 or shorter', 'us', 1, { h1: 64 }), .5, .75);
near(show('men BMI<30', 'us', 0, { body: 1 }), .58, .62);
near(show('women nonsmokers', 'us', 1, { smoke: 1 }), .9, .94);
show('men BMI<30 CO', 's08', 0, { body: 1 }); show('men BMI<30 WV', 's54', 0, { body: 1 });
show('men single 25-40 6ft 100K', 'us', 0, { a0: 25, a1: 40, st: 2, inc: inc(100), h0: 72 });
near(show('men no binge drinking', 'us', 0, { binge: 1 }), .75, .87); near(show('women active', 'us', 1, { fit: 1 }), .7, .8);
{ // every job group plus no job adds up to everyone
  let t = 0; for (let o = 0; o < 16; o++) t += o ? run('us', 0, { occ: 1 << o }).share : 1 - run('us', 0, { emp: 1 }).share; assert(Math.abs(t - 1) < 1e-6);
  const q = { ...C.open, a0: 25, a1: 40, st: 2, h0: 72, inc: inc(100) }, t0 = performance.now(), c = C.compromise(q, meta.steps, x => run('us', 0, x));
  console.log('compromise', (performance.now() - t0).toFixed(0), 'ms', c.list.map(x => JSON.stringify(x.change) + ' x' + (x.r.people / c.now.people).toFixed(1)).join('  '));
  assert(c.list.length && c.list.every(x => x.r.people >= 2 * c.now.people));
}
near(show('women not religious', 'us', 1, { rel: 256 }), .24, .32); near(show('Utah men Latter-day Saint', 's49', 0, { rel: 4 }), .4, .52);
near(show('New York City women Jewish', 'm35620', 1, { rel: 8 }), .05, .1); near(show('Wyoming men Republican', 's56', 0, { pol: 4 }), .62, .8);
{ const D = { a0: 18, a1: 29, st: 2, pol: 1 }, all = { ...D, pol: 0 }; const s = x => run('us', x, D).people / run('us', x, all).people; console.log('single under 30, Democratic: men', s(0).toFixed(2), 'women', s(1).toFixed(2)); assert(s(1) > s(0) + .1); }
for (const p of ['us', 's06', 'm12420']) { let t = 0; for (let r = 0; r < 9; r++) for (let k = 0; k < 3; k++) t += run(p, 0, { rel: 1 << r, pol: 1 << k }).share; near(t, .9999, 1.0001); }
assert(run('us', 0, { rel: 256, pol: 1 }).share > run('us', 0, { rel: 256 }).share * run('us', 0, { pol: 1 }).share * 1.2); // linked, not multiplied
near(show('men veterans', 'us', 0, { vet: 1 }), .1, .12); near(show('women homeowners', 'us', 1, { own: 1 }), .53, .57);
near(show('men with any degree, by major', 'us', 0, { maj: 8190 }), run('us', 0, { edu: 3 }).share - 1e-6, run('us', 0, { edu: 3 }).share + 1e-6);
{ const [a, b, c] = [1, 2, 3].map(drug => show('men drugs ' + drug, 'us', 0, { drug })); near(b, .92, .98); assert(a < 1 - c && a > 1 - c - .05); }
show('men use weed, Oregon', 's41', 0, { drug: 3 }); show('men use weed, Texas', 's48', 0, { drug: 3 }); show('men 25-34 use weed (all)', 'us', 0, { drug: 3, a0: 25, a1: 34 });
let last = 1; for (const h0 of [60, 66, 70, 72, 74, 76]) { const x = run('us', 0, { h0 }).share; assert(x < last); last = x; }
let t = performance.now(); run('us', 0, { h0: 70, body: 2, smoke: 1 }); console.log('one US run', (performance.now() - t).toFixed(0), 'ms');
console.log('ok');
