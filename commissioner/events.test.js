const assert=require('node:assert/strict');
const make=require('./engine'),world=require('./world'),sports=require('./leagues/diamond-ice');
const KEYS=['pop','sup','fund','tv','bal','rival'];
for(const id of ['mlb','nhl']){
 const L=sports[id];
 assert(L.events.length>=30);
 assert.equal(new Set(L.events.map(e=>e.id)).size,L.events.length);
 for(const e of L.events){
  assert(e.s>=L.first&&e.s<=L.last,e.id);assert(e.title&&e.text&&e.really,e.id);assert(e.opts.length>=2);
  for(const t of [...(e.need||[]),...Object.keys(e.at||{})])assert(L.real[t],e.id+' '+t);
  for(const [t,c] of Object.entries(e.at||{}))assert(L.real[t].eras.some(x=>x[0]<=e.s&&e.s<=x[1]&&x[3]===c),e.id+' '+t+' '+c);
  for(const m of JSON.stringify(e).matchAll(/\{(\w+)\}/g))assert(e.need?.includes(m[1]),e.id+' '+m[1]);
  for(const o of e.opts)for(const r of [o,...(o.chance?[o.win,o.lose]:[])]){
   for(const k of Object.keys(r.fx||{}))assert(KEYS.includes(k),e.id+' '+k);
   if(!o.chance||r!==o)assert(r.say,e.id);
  }
 }
}
// Settling a labor fight brings the season back; holding out loses it
function play(id,pick,until,edit){
 const g=make(sports[id],world),s=g.start(7,false,[],true);
 while(s.season<=until){
  s.sup=70;s.fund=60;s.demand=null;edit?.(g,s);
  s.inbox.forEach((it,i)=>{const o=g.describe(s,it).opts;assert(g.choose(s,i,it.e&&pick[it.e]!=null?pick[it.e]:o.findIndex(x=>!x.off)))});
  assert(g.play(s));
 }
 return{g,s};
}
const won=(s,y)=>s.champs.some(c=>c.y===y);
assert(!won(play('mlb',{strike94:0},1994).s,1994));
{const {s}=play('mlb',{strike94:1},1995),c=y=>s.champs.find(c=>c.y===y);assert(won(s,1994));assert.equal(c(1994).w+c(1994).l,162);assert.equal(c(1995).w+c(1995).l,162)}
assert(!won(play('nhl',{lock05:0},2005).s,2005));
assert(won(play('nhl',{lock05:1},2005).s,2005));
{// The WHA opens in 1972-73 with its own clubs, and the ones that really joined can merge in
 let seen;const {g,s}=play('nhl',{},1980,(g,s)=>{
  if(s.season===1973){seen=s.rival;assert.equal(s.rival.name,'WHA');assert(['Edmonton','Quebec City','Winnipeg'].every(c=>s.rival.teams.some(t=>t.city===c)))}
  if(s.rival&&s.season<1980)s.rival.str=70;
  if(s.rival&&s.season===1980){assert(!g.bidders(s).some(b=>s.rival.teams.some(t=>t.id&&t.id===b.real)));const i=s.inbox.findIndex(x=>x.k==='rival'),j=g.describe(s,s.inbox[i]).opts.findIndex(o=>o.n);assert(g.choose(s,i,j));s.inbox=[]}
 });
 assert(seen);assert(!s.rival);assert(g.teams(s).some(t=>t.real==='n69'||t.real==='n4'||t.real==='n55'||t.real==='n31'));
}
console.log('events ok');
