const assert=require('node:assert/strict');
const make=require('./engine'),world=require('./world'),sports=require('./leagues/diamond-ice');
const league=id=>sports[id]||require('./leagues/'+id);
const clubs=['New York','Chicago','Boston','Philadelphia','Detroit','St. Louis','Baltimore','Minneapolis'].map((city,i)=>({city,nickname:'Club '+i}));
const fresh=(id,hard=false,seed=3)=>{const g=make(league(id),world);return{g,s:g.start(seed,false,[],true,{hard})}};

{// Two ordinary expansion clubs in three seasons, then a wait
 const {g,s}=fresh('mlb');s.sup=100;
 const open=()=>g.bidders(s).find(b=>!b.hist);
 for(let i=0;i<2;i++){assert.equal(g.expandBlock(s,open()),'');assert(g.expand(s,open().c));s.sup=100}
 assert(g.expandBlock(s,open()));assert.equal(g.expand(s,open().c),null);
 s.season+=3;s.added=0;assert.equal(g.expandBlock(s,open()),'');
}
{// Overruling the owners works, costs what the page said, and gets dearer
 const {g,s}=fresh('nba');s.sup=30;
 const bid=()=>g.bidders(s).find(b=>!b.hist);
 const b=bid(),v=g.expandRuling(s,b),share=g.expandCost(s);
 assert(!v.passes);assert.equal(v.cost,6);
 assert(g.expand(s,b.c));assert.equal(s.sup,30-v.cost-share);assert.equal(g.overrideCost(s),9);
}
{// A motion the board voted down can't be had for free elsewhere
 const g=make(league('nfl'),world),s=g.start(5,true,[],true),o=g.describe(s,s.inbox[0]).opts;
 s.sup=0;const j=o.findIndex((x,k)=>!x.off&&g.boardVote(s,0,k).yes<=g.boardVote(s,0,k).no);
 assert.equal(g.ruling(s,0,j),null);g.callVote(s,0,j);s.sup=50;
 const r=g.ruling(s,0,j);assert(!r.passes);const fx=o[j].fx.sup||0;
 g.choose(s,0,j);assert.equal(s.sup,50-r.cost+fx);
}
{// First miss warns, second straight miss ends it, and meeting the target clears the warning
 const run=ks=>{const {g,s}=fresh('nhl');for(const met of ks){s.inbox=[];s.season=s.demand.due;s.sup=16;s.demand={k:'clubs',target:met?1:99,due:s.demand.due};g.play(s);if(s.fired)return true}return false};
 assert.equal(run([false]),false);assert.equal(run([false,false]),true);assert.equal(run([false,true,false]),false);
}
{// Saves from before these rules keep the old ones
 const {g,s}=fresh('mlb');delete s.rules;delete s.demand;
 for(let i=0;i<4;i++){s.sup=30;const b=g.bidders(s)[0],c=g.expandCost(s);assert.equal(g.expandRuling(s,b),null);assert(g.expand(s,b.c));assert.equal(s.sup,30-c)}
 s.inbox.forEach((it,i)=>g.choose(s,i,g.describe(s,it).opts.findIndex(o=>!o.off)));
 assert(g.play(s));assert.equal(g.demandText(s),null);
}
// Careful play finishes well, expansion at any price doesn't, and standing still isn't rewarded
function career(id,mode,bot,seed){
 const g=make(league(id),world,mode==='founder'),s=g.start(seed,false,clubs,true);
 while(s.phase!=='end'){
  if(bot==='careful'){const t=g.tvOffers(s);if(!s.tvDeal&&t.length)g.signTVDeal(s,t[0].id)}
  s.inbox.forEach((it,i)=>{
   const list=g.describe(s,it).opts.map((o,j)=>({o,j,r:g.ruling(s,i,j)})).filter(x=>!x.o.off);
   const v=({o,j,r})=>(o.fx?.sup||0)+(o.fx?.pop||0)+(o.fx?.fund||0)*.2-(r?.cost||0)+(it.k==='broke'&&!j?12:0);
   assert(g.choose(s,i,(bot==='careful'?list.sort((a,b)=>v(b)-v(a)):list)[0].j));
  });
  if(bot==='greedy')for(let k=0;k<3;k++){const b=g.bidders(s).filter(b=>!g.expandBlock(s,b))[0];if(b)g.expand(s,b.c)}
  if(bot==='careful'){const b=g.bidders(s).find(b=>!g.expandBlock(s,b)&&!g.crowd(s,1)&&(g.expandRuling(s,b)?.passes??true));if(b&&s.sup>40)g.expand(s,b.c);if(s.fund>60)g.office(s,'grow')}
  assert(g.play(s));
 }
 return{score:g.verdict(s).score,fired:s.fired,n:g.teams(s).length};
}
for(const id of ['nba','nfl','mlb','nhl'])for(const mode of ['history','founder']){
 const [still,greedy,careful]=['still','greedy','careful'].map(b=>career(id,mode,b,11));
 console.log(id,mode,'still',still,'greedy',greedy,'careful',careful);
 assert(!careful.fired);
 assert(careful.score>=70);
 assert(careful.score>greedy.score+15);
 assert(careful.score>still.score+8);
 assert(greedy.n<45);
}
