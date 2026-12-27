const assert=require('node:assert/strict');
const sports=require('./leagues/diamond-ice');
const make=require('./engine');
for(const league of ['nba','nfl','mlb','nhl']){
 const g=make(sports[league]||require('./leagues/'+league),require('./world'));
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
  if(!sandbox&&league==="mlb")assert(!s.champs.some(c=>c.y===1994));
  if(!sandbox&&league==="nhl")assert(!s.champs.some(c=>c.y===2005));
  if(sandbox)assert(!s.champs.some(c=>c.star));
 }
}
for(const league of ['nba','nfl','mlb','nhl']){
 const g=make(sports[league]||require('./leagues/'+league),require('./world'),true);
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
const world=require('./world');
const {mlb,nhl}=sports;
assert.equal(make(mlb,world).realTeams(2025).length,30);
assert.equal(make(nhl,world).realTeams(2026).length,32);
const other={season:2001,teams:{x:{city:'Louisville'}},snaps:[{y:1998,t:[['x','Club','Buffalo']]}]};
const rivals=make.sharedMarkets(mlb,sports,()=>other);
assert.deepEqual(rivals('Buffalo',1997),['NHL']);
assert.deepEqual(rivals('Louisville',1999),[]);
assert.deepEqual(rivals('Louisville',2000),['NHL']);
const linked=make(mlb,world,false,rivals),solo=make(mlb,world);
const state=solo.start(123);
assert(linked.market(state,'Louisville',2000,1)<solo.market(state,'Louisville',2000,1));
const hockey=make(nhl,world);
const season=hockey.start(10);
while(hockey.endOf(season)<1968){
 season.inbox.forEach((it,i)=>hockey.choose(season,i,0));
 assert(hockey.play(season));
}
const expansion=hockey.bidders(season).filter(b=>b.hist);
assert.equal(expansion.length,6);
for(const b of expansion)assert(hockey.expand(season,b.c));
assert.equal(hockey.teams(season).length,12);
assert(season.sup>=12);

const venue=require('./leagues/venues');
for(const l of [require('./leagues/nba'),require('./leagues/nfl'),mlb,nhl]){
 const g=make(l,world);
 for(let y=l.first;y<=l.last;y++){
  const roster=g.realTeams(y);
  assert(roster.length>0);
  for(const t of roster)assert(venue(l.id,t.id,g.cal(y)),t.name+' '+y);
 }
}
for(const [league,id,year,before,after] of [
 ['mlb','m76',2025,'Minute Maid Park','Daikin Park'],
 ['nhl','n117',2002,'Molson Centre','Bell Centre'],
 ['nba','GSW',2019,'Oracle Arena','Chase Center'],
 ['nfl','PIT',2022,'Heinz Field','Acrisure Stadium']
]){
 assert.equal(venue(league,id,year-1),before);
 assert.equal(venue(league,id,year),after);
}
