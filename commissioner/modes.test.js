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
// One-year pace, every sport and mode, several seeds
for(const league of ['nba','nfl','mlb','nhl'])for(const mode of ['historical','sandbox','founder']){
 const g=make(sports[league]||require('./leagues/'+league),world,mode==='founder');
 const clubs=Object.keys(g.CITY).slice(0,8).map((city,i)=>({city,nickname:'Club '+i}));
 for(let seed=1;seed<=8;seed++){
  let s=g.start(seed*7919,mode==='sandbox',clubs,true),pick=seed;
  while(s.phase!=='end'){
   s=JSON.parse(JSON.stringify(s));
   s.inbox.forEach((it,i)=>{
    const open=g.describe(s,it).opts.map((o,j)=>o.off?-1:j).filter(j=>j>=0);
    pick=pick*16807%2147483647;
    assert(g.choose(s,i,open[pick%open.length]));
   });
   const offer=!s.tvDeal&&g.tvOffers(s)[0];
   if(offer)assert(g.signTVDeal(s,offer.id));
   assert(g.play(s));
  }
  assert(s.fired||s.season===g.L.last+1);
  const crowned=s.champs.length;
  assert.equal(g.play(s),null,'a finished career stays finished');
  assert.equal(s.champs.length,crowned);
 }
 console.log(league,mode,'1-year pace');
}
// A 4-year deal pays exactly four fees at either pace
for(const cal of [true,false]){
 const g=make(require('./leagues/nfl'),world),run=deal=>{
  const s=g.start(5,false,[],cal);
  if(deal){const before=s.fund;g.signTVDeal(s,'cbs');assert.equal(s.fund,before);s.tvDeal.annual=1000}
  const got=[];
  while(s.season<1956){s.inbox=[];s.fund=0;got.push(g.play(s).income)}
  return got.reduce((n,x)=>n+Math.floor((x+500)/1000),0);
 };
 assert.equal(run(true),4);assert.equal(run(false),0);
}
{// Networks only bid in years they existed
 const g=make(require('./leagues/nfl'),world,true),clubs=Object.keys(g.CITY).slice(0,8).map(city=>({city,nickname:'Club'}));
 const s=g.start(1,true,clubs,true),nets=y=>{s.season=y;return g.tvOffers(s).map(o=>o.net).join()};
 assert.equal(nets(1900),'');
 for(let y=1927;y<=2050;y++){
  const n=nets(y);assert(n);
  assert.equal(/Radio/.test(n),y<1950);
  if(y<1934)assert(!/Mutual/.test(n));
  if(y>=1956)assert(!/DuMont/.test(n));
  if(y<1980)assert(!/ESPN/.test(n));
 }
}
{// Boardroom votes bind: No blocks the option, Yes enacts it
 const g=make(require('./leagues/nfl'),world),s=g.start(5,true,[],true),o=g.describe(s,s.inbox[0]).opts;
 s.sup=0;const j=o.findIndex((x,k)=>!x.off&&g.boardVote(s,0,k).yes<=g.boardVote(s,0,k).no);
 assert(j>=0);assert.equal(g.callVote(s,0,j).passed,false);assert(!s.inbox[0].done);assert.equal(g.callVote(s,0,j),null);
 s.sup=100;for(const t of g.teams(s))s.called[t.id]='checkin';
 const k=o.findIndex((x,n)=>n!==j&&!x.off);assert.equal(g.callVote(s,0,k).passed,true);assert(s.inbox[0].done);
}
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
