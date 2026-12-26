// node test.cjs [exact.json]  checks the page's arithmetic; exact.json comes from build.py
const fs = require('fs'), C = require('./calc.js'), assert = require('assert');
const meta = JSON.parse(fs.readFileSync(__dirname + '/data/meta.json'));
const place = id => meta.places.find(p => p.id == id);
const cache = {}, rows = (id, s) => cache[id + s] ??= C.unpack(JSON.parse(fs.readFileSync(`${__dirname}/data/${'mw'[s]}${place(id).f}.json`))[id]);
const run = (id, s, q) => C.run(rows(id, s), { ...C.open, ...q }, place(id), s, meta);
const inc = k => meta.steps.indexOf(k);
const Q = [{ a0: 28, a1: 40, st: 2, inc: inc(100) }, { a0: 25, a1: 35, st: 3, edu: 3, kids: 1 }, { a0: 30, a1: 45, st: 1, race: 1, inc: inc(200) }];
if (process.argv[2]) JSON.parse(fs.readFileSync(process.argv[2])).forEach(([id, s, want], i) => {
  const r = run(id, s, Q[i % 3]);
  console.log(id, 'mw'[s], 'exact', (want * 100).toFixed(3) + '%', 'page', (r.share * 100).toFixed(3) + '%', 'range', (r.lo * 100).toFixed(3), (r.hi * 100).toFixed(3));
  assert(Math.abs(r.share - want) / want < .15);
});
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
let last = 1; for (const h0 of [60, 66, 70, 72, 74, 76]) { const x = run('us', 0, { h0 }).share; assert(x < last); last = x; }
let t = performance.now(); run('us', 0, { h0: 70, body: 2, smoke: 1 }); console.log('one US run', (performance.now() - t).toFixed(0), 'ms');
console.log('ok');
