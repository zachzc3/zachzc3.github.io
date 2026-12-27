const assert=require('node:assert/strict');
const make=require('./engine');
for(const league of ['nba','nfl']){
 const g=make(require('./leagues/'+league),require('./world'));
 for(const sandbox of [false,true]){
  let s=g.start(42,sandbox);
  while(s.phase!=='end'){
   s=JSON.parse(JSON.stringify(s));
   assert.equal(s.inbox.filter(i=>i.scenario).length,Number(sandbox));
   if(sandbox){
    assert(!g.bidders(s).some(b=>b.hist));
    assert(!s.inbox.some(i=>i.hist||i.e||i.m>=0||i.k==='rival'));
   }
   s.inbox.forEach((it,i)=>{
    const d=g.describe(s,it);
    assert(g.choose(s,i,d.opts.findIndex(o=>!o.off)));
   });
   assert(g.play(s));
  }
  console.log(league,sandbox,s.season,s.fired);
  assert.equal(s.season,g.L.last+1);
  if(sandbox)assert(!s.champs.some(c=>c.star));
 }
}
for(const league of ['nba','nfl']){
 const g=make(require('./leagues/'+league),require('./world'),true);
 const clubs=Object.keys(g.CITY).slice(0,8).map((city,i)=>({city,nickname:'Club '+i}));
 assert.throws(()=>g.start(42,true,clubs.slice(1)));
 let s=g.start(42,true,clubs);
 assert.equal(g.teams(s).length,8);
 while(s.phase!=='end'){
  s=JSON.parse(JSON.stringify(s));
  s.inbox.forEach((it,i)=>assert(g.choose(s,i,g.describe(s,it).opts.findIndex(o=>!o.off))));
  assert(g.play(s));
  assert(g.teams(s).every(t=>Number.isFinite(t.w)));
 }
 assert.equal(s.season,2051);
 assert(Number.isFinite(g.verdict(s).score));
 console.log(league,'Founder',s.champs.length,'seasons');
}
