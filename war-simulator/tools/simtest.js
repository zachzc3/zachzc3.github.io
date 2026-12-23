// Runs a battle AI against AI in Node and prints the outcome. Usage: node simtest.js <battle> [whatifs,comma]
const fs = require('fs'), path = require('path'), vm = require('vm');
const dir = path.join(__dirname, '..');
const ctx = { console, Math, globalThis: {} }; ctx.globalThis = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(dir + '/battles.js', 'utf8') + '\n' + fs.readFileSync(dir + '/battles-more.js', 'utf8') + '\nglobalThis.BATTLES=BATTLES;globalThis.POOL=POOL;', ctx);
vm.runInContext(fs.readFileSync(dir + '/engine.js', 'utf8'), ctx);
const FC = ctx.FC, id = process.argv[2] || 'gettysburg', wi = (process.argv[3] || '').split(',').filter(Boolean);
const b = ctx.BATTLES.find(x => x.id === id), dem = JSON.parse(fs.readFileSync(`${dir}/dem/${id}.json`));
const t0 = Date.now();
const G = FC.createGame(b, dem, { player: null, whatifs: wi });
let last = G.t, n = 0;
while (!G.over) { FC.step(G, 2); n++; if (G.t - last >= 1800) { last = G.t; const s = s => Math.round(FC.sideStrength(G, s)); console.log(FC.fmtT(G.t), 'A', s('A'), 'B', s('B'), G.objectives.map(o => o.id + ':' + o.owner).join(' ')); } }
const keep = new Set(['rout', 'gone', 'objective', 'broken', 'fled', 'ammo', 'rally']);
for (const l of G.log) if (keep.has(l.kind)) console.log(' ', FC.fmtT(l.t), l.text);
console.log(JSON.stringify(G.result, null, 1));
console.log('steps', n, 'ms', Date.now() - t0);
