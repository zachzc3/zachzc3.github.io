const assert=require('node:assert/strict');
const make=require('./engine'),world=require('./world'),sports=require('./leagues/diamond-ice');
for(const id of ['nba','nfl','mlb','nhl']){
 const league=sports[id]||require('./leagues/'+id);
 for(const year of [1970,1985,2000,2010]){
  const g=make(league,world,false,null,year);
  const s=g.start(42,false,[],true,{challenge:'home',hard:true,charter:'share'});
  assert.equal(g.cal(s.season),year);
  assert.equal(s.fund,18);
  assert.equal(s.sup,56);
  assert.deepEqual(g.teams(s).map(t=>t.id),g.realTeams(s.season-1).map(t=>t.id));
  while(s.phase!=='end'){
   s.inbox.forEach((it,i)=>{
    const j=g.describe(s,it).opts.findIndex(o=>!o.off);
    assert.ok(g.choose(s,i,j));
   });
   assert.ok(g.play(s));
   assert.ok(Number.isFinite(s.fund+s.sup+s.pop+s.tv));
   assert.ok(s.editions.length===s.term);
  }
  console.log(id,year,s.season);
 }
}
const g=make(require('./leagues/nba'),world),s=g.start(42,false,[],true);
const i=s.inbox.findIndex(x=>x.k==='broke'),t=s.teams[s.inbox[i].t];
g.callOwner(s,t.id);
assert.equal(t.trust,1);
assert.ok(!s.inbox[i].done);
g.choose(s,i,0);
assert.equal(t.trust,4);
assert.equal(t.review,s.season);
assert.equal(g.pressEdition(s).sub,s.inbox[i].done.say);
const globalGame=make(require('./leagues/nba'),world,false,null,2000,true);
const worldSave=globalGame.start(23,false,[],true,{international:true});
assert.ok(globalGame.expand(worldSave,'London','London Knights'));
assert.ok(globalGame.teams(worldSave).some(t=>t.city==='London'));
const sale=g.start(1,false,[],true);
const saleItem=sale.inbox.findIndex(it=>it.k==='broke');
const option=g.describe(sale,sale.inbox[saleItem]).opts.findIndex(o=>o.sale);
assert.ok(g.choose(sale,saleItem,option));
assert.ok(sale.did.sale);

// Historical assignments must put the actual crisis in play on day one.
for(const [id,year,event,flag] of [['mlb',1994,'strike94','saved94'],['nhl',2004,'lock05','saved05']]){
 for(const choice of [0,1]){
  const g=make(sports[id],world,false,null,year);
  const s=g.start(42,false,[],true,{});
  const i=s.inbox.findIndex(x=>x.e===event);
  assert.ok(i>=0);
  assert.ok(g.choose(s,i,choice));
  assert.equal(!!s.flags[flag],choice===1);
  assert.equal(s.pending[event],1);
  assert.equal(s.snaps[0].support,62);
 }
}
for(const [id,year,name] of [['nba',1967,'ABA'],['nfl',1966,'AFL']]){
 const g=make(require('./leagues/'+id),world,false,null,year);
 assert.equal(g.start(42,false,[],true,{}).rival.name,name);
}
