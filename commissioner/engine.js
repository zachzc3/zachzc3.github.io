/* The Commissioner: rules. No page code here, and nothing about any one league: that lives in leagues/. */
(function(root){
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const lerp=(pts,y)=>{if(y<=pts[0][0])return pts[0][1];for(let i=1;i<pts.length;i++)if(y<=pts[i][0]){const [a,p]=pts[i-1],[b,q]=pts[i];return p+(q-p)*(y-a)/(b-a)}return pts.at(-1)[1]};
const COLORS=['#0f766e','#b45309','#6d28d9','#be123c','#1d4ed8','#15803d','#9d174d','#0369a1','#7c2d12','#4338ca','#a16207','#047857'];

// Each sport uses its own season convention. Align snapshots by opening year.
function sharedMarkets(active,leagues,load){
 const sources=Object.values(leagues).filter(l=>l.id!==active.id).map(l=>{
  const save=load(l.id);
  const history=(save?.snaps||[]).map(frame=>({
   year:frame.y-l.off,cities:frame.t.map(t=>t[2])
  }));
  if(save)history.push({year:save.season-l.off,cities:Object.values(save.teams).map(t=>t.city)});
  return {l,history};
 });
 const cache=new Map();
 return (city,season)=>{
  const year=season-active.off;
  if(!cache.has(year)){
   const byCity=new Map();
   for(const {l,history} of sources){
    const frame=history.findLast(f=>f.year<=year);
    const y=Math.min(l.last,year+l.off);
    const cities=frame?frame.cities:Object.values(l.real).filter(t=>t.joined&&t.joined<=y)
     .map(t=>t.eras.find(e=>e[0]<=y&&y<=e[1])?.[3]).filter(Boolean);
    for(const c of cities){
     if(!byCity.has(c))byCity.set(c,[]);
     byCity.get(c).push(l.name);
    }
   }
   cache.set(year,byCity);
  }
  return cache.get(year).get(city)||[];
 };
}
make.sharedMarkets=sharedMarkets;
function make(L,W,founder=false,competition=null,opening=1950,international=false){
 // Optional fictional markets. Map positions are inset markers, population inputs are estimates.
 if(international)W={...W,cities:{...W.cities,
  'Mexico City':{a:'MEX',x:395,y:484,p:[3000,5100,8800,13000,15500,18400,20100,21800,22500],abroad:true},
  'London':{a:'LDN',x:748,y:100,p:[8300,8100,7500,6800,6800,7200,8200,9000,9000],abroad:true}
 }};
 const later=!founder&&opening>1950;
 if(later)L={...L,first:opening+(L.off||0),intro:'Take over the previous season’s clubs in '+opening+'. Finances and fan support are simulated.'};
 if(founder)L={...L,first:1900+L.off,last:2050,travel:null,
  intro:'Eight clubs sign the charter in 1900. Grow your league through 2050.',
  games:L.id==='mlb'||L.id==='nhl'?L.games:L.id==='nfl'?[[1900,10],[1920,12],[1961,14],[1978,16],[2021,17]]:[[1900,24],[1930,48],[1950,66],[1967,82]],
  field:[[1900,4],[1950,8],[1980,16]]};
 if(L.extra)W={...W,cities:{...W.cities,...L.extra}};
 const CITY=W.cities,cities=Object.keys(CITY);
 const pop=(c,y)=>lerp(W.years.map((yr,i)=>[yr,CITY[c].p[i]/1000]),y);
 const others=(c,y)=>{if(competition)return competition(c,y).length;let n=0;for(const [a,k] of CITY[c].o?.[L.id]||[])if(a<=y)n=k;return n};
 const need=y=>lerp(L.need,y);
 // Seasons are named by one year. Where a season runs into the next year (off:1), that's the year it ends
 const off=L.off||0,cal=s=>s-off,slab=s=>off?`${s-1}–${String(s%100).padStart(2,'0')}`:String(s);
 // The last entry of a [year, value, flag] list that applies; a flagged one needs that decision to have been made
 const step=(s,list,y)=>{let v;for(const [a,x,f] of list)if(a<=y&&(!f||s.flags[f]))v=x;return v};
 const ven=L.venue||'arena',aven=(/^[aeiou]/.test(ven)?'an ':'a ')+ven;
 // seeded random numbers, so a saved game replays the same way
 const rnd=s=>{s.seed=(s.seed+0x6D2B79F5)|0;let t=s.seed;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};
 const norm=s=>Math.sqrt(-2*Math.log(1-rnd(s)))*Math.cos(6.28318*rnd(s));
 const eraOf=(id,s)=>L.real[id]?.eras.find(e=>e[0]<=s&&s<=e[1]);
 const realTeams=s=>Object.keys(L.real).filter(id=>{const t=L.real[id];return t.joined&&t.joined<=s&&eraOf(id,s)}).map(id=>{const e=eraOf(id,s);return{id,name:e[2],city:e[3],c1:L.real[id].c1}});
 const teams=s=>Object.values(s.teams);
 const inCity=(s,c)=>teams(s).filter(t=>t.city===c);
 const rivalIn=(s,c)=>s.rival?s.rival.teams.filter(t=>t.city===c):[];
 const len=s=>s.cal?1:s.season+2*L.term-1>L.last?L.last-s.season+1:L.term;
 const endOf=s=>s.season+len(s)-1;
 const nick=n=>{for(const c of [...cities,'New England','Golden State','Kansas City–Omaha','Brooklyn','New Jersey','San Francisco','Utah','Indiana','Minnesota','Texas','Carolina','Virginia','Kentucky','Capital','Oakland','Anaheim','Tennessee','Arizona'].sort((a,b)=>b.length-a.length))if(n.startsWith(c+' '))return n.slice(c.length+1);return n.split(' ').at(-1)};
 const short=t=>nick(t.name);

 /* How good a market is for one more team (or for the team already there), about -2 to 2 */
 function market(s,c,y,extra=0){
  const n=inCity(s,c).length+extra+rivalIn(s,c).length*.6;
  return (CITY[c].abroad?-1.8:0)+Math.log2(Math.max(.05,pop(c,y)+(L.draw?.[c]||0))/Math.pow(Math.max(1,n),.85)/need(y))-(competition ? .18*others(c,y):.1*Math.max(0,others(c,y)-1))*(pop(c,y)<4?1:.4);
 }
 const stars5=v=>clamp(Math.round((v+2.1)*1.25*2)/2,.5,5);
 const DEFAULT_HQ={nfl:'Philadelphia',nba:'New York',mlb:'Cincinnati',nhl:'Montreal'};
 const HQ_MOVE_COST=8;
 const MEDIA_HQS=new Set(['New York','Los Angeles','Bay Area']);
 const HUB_HQS=new Set(['Chicago','Dallas','Detroit','Atlanta','Denver','St. Louis','Kansas City','Minneapolis']);
 const LEGAL_HQS=new Set(['Philadelphia','Boston','Washington','Montreal','Toronto','Baltimore']);
 function hqPerk(city){
  if(MEDIA_HQS.has(city))return {kind:'media',tag:'Media Capital',desc:'Faster audience growth (+15%) and stronger broadcast deals.'};
  if(HUB_HQS.has(city))return {kind:'hub',tag:'Central Hub',desc:'Shorter travel for owners meetings (+1 owner support per term).'};
  if(LEGAL_HQS.has(city))return {kind:'legal',tag:'Heritage & Legal',desc:'Lower HQ overhead (−$1M/yr) and steadier league balance.'};
  return {kind:'regional',tag:'Regional Spotlight',desc:'Boosts fan goodwill (+1 popularity per term) in emerging markets.'};
 }
 const DEPTS={
  media:{name:'Broadcast & Media',costs:[0,10,18,28],ranks:['Radio & Press Desk','Network Office','Prime-Time Studios','Global Broadcast HQ'],perk:'Boosts audience growth & media revenue each season.'},
  ops:{name:'Officiating & Competition',costs:[0,10,18,28],ranks:['Part-Time Officials','Film Review Room','Full-Time Crews','Replay Command Center'],perk:'Improves competitive balance & game-day popularity.'},
  legal:{name:'Owner Relations & Legal',costs:[0,10,18,28],ranks:['League Secretary','General Counsel','Labor & Antitrust Staff','Executive Boardroom'],perk:'Cushions owner support & helps in court / merger talks.'},
  growth:{name:'Marketing & Expansion',costs:[0,10,18,28],ranks:['Publicity Desk','League Films & Highlights','Market Research Dept','National Brand Agency'],perk:'Grows fan popularity & boosts expansion franchise fees.'}
 };
 function ensureOrg(s){
  if(!s.hq||!CITY[s.hq])s.hq=CITY[DEFAULT_HQ[L.id]]?DEFAULT_HQ[L.id]:cities[0];
  if(!s.depts)s.depts={media:1,ops:1,legal:1,growth:1};
  for(const k of Object.keys(DEPTS))if(!s.depts[k])s.depts[k]=1;
  return s;
 }
 function deptOverhead(s){
  ensureOrg(s);
  const extra=Object.values(s.depts).reduce((a,lv)=>a+Math.max(0,lv-1),0);
  const disc=hqPerk(s.hq).kind==='legal'&&extra>0?1:0;
  return Math.max(0,extra-disc);
 }
 function moveHQ(s,city){
  ensureOrg(s);
  if(!CITY[city]||s.hq===city||s.fund<HQ_MOVE_COST||s.did.hq)return null;
  const old=s.hq;s.fund-=HQ_MOVE_COST;s.hq=city;s.did.hq=1;
  const pk=hqPerk(city);
  note(s,'hq',`You relocate ${L.name} headquarters from ${old} to ${city} (${pk.tag}).`);
  return {old,city,perk:pk};
 }
 function upgradeDept(s,k){
  ensureOrg(s);
  const d=DEPTS[k];if(!d)return null;
  const lv=s.depts[k]||1;if(lv>=4)return null;
  const cost=d.costs[lv];if(s.fund<cost)return null;
  s.fund-=cost;s.depts[k]=lv+1;
  if(k==='ops')s.bal=clamp(s.bal+3,0,100);
  if(k==='legal')s.sup=clamp(s.sup+2,0,100);
  if(k==='growth')s.pop=clamp(s.pop+2,0,100);
  if(k==='media')s.tv=clamp(s.tv+2,0,130);
  note(s,'staff',`Expanded ${d.name} to Level ${lv+1} (${d.ranks[lv]}).`);
  return {dept:d,level:lv+1,cost};
 }
 function downgradeDept(s,k){
  ensureOrg(s);
  const d=DEPTS[k];if(!d)return null;
  const lv=s.depts[k]||1;if(lv<=1)return null;
  s.depts[k]=lv-1;
  note(s,'staff',`Trimmed ${d.name} back to Level ${lv-1} to reduce HQ payroll.`);
  return {dept:d,level:lv-1};
 }
 const fee=(s,c)=>{ensureOrg(s);const gBonus=1+((s.depts.growth||1)-1)*.08+(hqPerk(s.hq).kind==='media'?.05:0);return Math.round(clamp(12+7*market(s,c,s.season,1),5,32)*(1+s.tv/140)*(.55+s.pop/110)*gBonus)};
 /* ---------- balance rules 2. Careers started earlier have no s.rules and finish under the old ones ---------- */
 const tuned=s=>s.rules>=2;
 // How many clubs the country can support. Past this, talent and money run thin.
 const FOUNDER_ROOM=[[1900,8],[1950,16],[2000,30],[2050,36]];
 const seats=y=>Math.round(lerp(founder?FOUNDER_ROOM:L.room,y));
 const crowd=(s,extra=0)=>Math.max(0,teams(s).length+extra-seats(s.season));
 const COOLDOWN=3,PER_WINDOW=2;
 function expandBlock(s,b){
  if(s.added>=limit)return 'You’ve reached this term’s expansion limit. Wait for the next term.';
  if(!tuned(s)||b?.hist)return '';
  const recent=(s.adds||[]).filter(y=>s.season-y<COOLDOWN);
  return recent.length>=PER_WINDOW?`The league needs time to absorb its new clubs. The next opening is in ${slab(recent.at(-PER_WINDOW)+COOLDOWN)}.`:'';
 }
 // Going over the owners' heads costs more each time you do it within ten years
 const overrideCost=s=>6+3*(s.overrides||[]).filter(y=>s.season-y<10).length;
 const decide=(s,v)=>({yes:v.yes,no:v.no,swing:v.swing,rows:v.rows,passes:v.yes>v.no,cost:v.yes>v.no?0:overrideCost(s)});
 function override(s,v,what){
  s.sup=clamp(s.sup-v.cost,0,100);(s.overrides??=[]).push(s.season);
  for(const x of v.rows)if(x.vote==='no'&&s.teams[x.team.id])remember(x.team,-1,'Overruled in '+cal(s.season));
  note(s,'vote',`You overrule the owners, ${v.no}–${v.yes}: ${what}.`);
 }
 // Null when you can decide alone. Relocations and mergers need a majority, and so does anything the board already voted down.
 function ruling(s,i,j){
  const it=s.inbox[i];if(!tuned(s)||!it||it.done)return null;
  const o=describe(s,it).opts[j];if(!o)return null;
  const down=it.defeated?.includes(o.t);
  if(!down&&!(it.k==='move'&&o.city)&&!o.n)return null;
  const d=decide(s,boardVote(s,i,j));
  return down?{...d,passes:false,cost:overrideCost(s)}:d;
 }
 function expandRuling(s,b){
  // Clubs that really joined that year already have the owners' backing, as long as there's room
  const over=crowd(s,1);if(!tuned(s)||b.hist&&!over)return null;
  return decide(s,tally(s,{fx:{sup:-expandCost(s),fund:b.fee},city:b.c,add:true,bonus:.55+clamp(b.m,-1,1.5)*.3-over*.2}));
 }
 function pushRuling(s,t,c){
  return tuned(s)?decide(s,tally(s,{fx:{sup:-pushCost(s,t)/3},city:c,team:t.id,against:true,bonus:moveGain(s,t,c)})):null;
 }
 const moveGain=(s,t,c)=>clamp((market(s,c,s.season,1)-market(s,t.city,s.season))*.4,-.5,1);

 // Every five seasons the owners hold a confidence vote on a target they set in advance
 const REVIEW=5,avgHealth=s=>teams(s).reduce((a,t)=>a+t.health,0)/teams(s).length;
 const floorOf=s=>s.settings?.hard?22:12,reviewFloor=s=>s.settings?.hard?32:22;
 const demandNow=(s,k)=>Math.floor(k==='pop'?s.pop:k==='health'?avgHealth(s):k==='fund'?s.fund:teams(s).length);
 function setDemand(s,due){
  const hard=s.settings?.hard,up=hard?6:3,last=s.demand?.k;s.demand=null;
  if(due>L.last)return;
  const now=k=>demandNow(s,k),room=seats(Math.min(due,L.last))-now('clubs');
  const list=[
   {k:'pop',at:now('pop')/(hard?72:64),target:Math.min(now('pop')+up,hard?72:64)},
   {k:'health',at:now('health')/(hard?64:58),target:Math.min(now('health')+up,hard?64:58)},
   {k:'fund',at:now('fund')/(hard?60:40),target:Math.round((hard?25:15)+s.tv*(hard?.35:.2))},
   ...(room>=2?[{k:'clubs',at:now('clubs')/seats(due),target:now('clubs')+Math.min(room,hard?3:2)}]:[])
  ].filter(d=>d.k!==last).sort((a,b)=>a.at-b.at);
  s.demand={k:list[0].k,target:Math.max(1,list[0].target),due};
 }
 function demandText(s){
  const d=s.demand;if(!d)return null;
  const now=demandNow(s,d.k),what={pop:`popularity at ${d.target} or higher`,health:`average club finances at ${d.target} or higher`,fund:`$${d.target}M or more in the league fund`,clubs:`at least ${d.target} clubs`}[d.k];
  return {what,now:d.k==='fund'?`$${now}M`:String(now),met:now>=d.target,due:slab(d.due),warned:!!s.strikes,miss:s.settings?.hard?8:5,floor:reviewFloor(s)};
 }
 function confidence(s,e,news){
  if(!s.demand||e<s.demand.due)return false;
  const d=demandText(s),miss=s.settings?.hard?8:5;
  s.sup=clamp(s.sup+(d.met?4:-miss),0,100);
  // One miss is a warning. A second in a row can cost you the job
  s.strikes=d.met?0:(s.strikes||0)+1;
  const out=s.strikes>1&&s.sup<d.floor;
  const line=`Confidence vote: the owners wanted ${d.what}. You finished with ${d.now}. Owners ${d.met?'+4':'−'+miss}.${out?' You lose the vote.':d.met?' You keep the job.':s.sup<d.floor?` This is a warning: miss the next one with support under ${d.floor} and you’re out.`:' You keep the job.'}`;
  news.unshift(line);note(s,'review',line);
  let due=s.demand.due;while(due<=e)due+=REVIEW;
  setDemand(s,due);
  return out;
 }
 // Share of fans a full, well-placed league would reach in a given year
 const ideal=y=>reach(cities.filter(c=>!CITY[c].abroad).sort((a,b)=>pop(b,y)-pop(a,y)).slice(0,seats(y)),y);

 const cap=(c,y)=>{const p=pop(c,y);return p>=12?3:p>=8||L.two?.includes(c)?2:1};
 const jets=(s,c)=>!L.travel||s.season>=L.travel.until||CITY[c].x>=L.travel.x;
 const canAdd=(s,c)=>!(CITY[c].abroad&&(cal(s.season)<1985||inCity(s,c).length))&&jets(s,c)&&inCity(s,c).length<cap(c,s.season);
 function openCities(s,y=s.season){return cities.filter(c=>canAdd(s,c)).map(c=>({c,m:market(s,c,y,1)})).filter(x=>x.m>-.75).sort((a,b)=>b.m-a.m)}
 function bidders(s){
  const y=s.season,e=endOf(s),out=[],used=new Set();
  if(!s.sandbox)for(const [yr,id,city,name,really] of L.bids)if(yr>=y&&yr<=e&&!teams(s).some(t=>t.real===id)&&!(L.rival?.clubs&&s.rival?.teams.some(t=>t.id===id))&&!used.has(city)&&inCity(s,city).length<cap(city,y)){used.add(city);out.push({c:city,real:id,name,hist:yr,really,m:market(s,city,y,1)})}
  for(const x of openCities(s))if(!used.has(x.c)&&(inCity(s,x.c).length===0?x.m>-.35:x.m>.5)&&(!CITY[x.c].ca||L.id==="nhl"||y>=1984)){out.push({...x});if(out.length>=9)break}
  if(international)for(const c of cities)if(CITY[c].abroad&&canAdd(s,c)&&!out.some(b=>b.c===c))out.push({c,m:market(s,c,y,1)});
  return out.map(b=>({...b,name:b.name||newName(s,b.c),fee:fee(s,b.c),back:s.lost[b.c]&&!inCity(s,b.c).length?s.lost[b.c]:null}));
 }
 const at=c=>L.place?.[c]||c;
 function newName(s,c){
  const taken=new Set(teams(s).map(short));
  // the real team this city got, if it isn't playing already
  const r=s.sandbox?[]:Object.entries(L.real).filter(([id,t])=>t.joined&&t.eras.some(e=>e[3]===c&&e[0]>=s.season-2)&&!teams(s).some(x=>x.real===id)&&!s.gone[id]).map(([id,t])=>t.eras.find(e=>e[3]===c&&e[0]>=s.season-2)[2]);
  for(const n of [...(s.lost[c]?[s.lost[c].name]:[]),...r])if(!taken.has(nick(n)))return n;
  for(const n of L.names[c]||[])if(!taken.has(n))return at(c)+' '+n;
  return at(c)+' Club';
 }
 const realFor=(s,c,name)=>Object.entries(L.real).find(([id,t])=>t.joined&&t.eras.some(e=>e[2]===name&&e[3]===c)&&t.last>=s.season&&!teams(s).some(x=>x.real===id))?.[0]||null;

 function start(seed,sandbox=false,clubs=[],calendar=false,settings={}){
  if(founder){
   sandbox=true;
   if(clubs.length!==8||new Set(clubs.map(t=>t.city)).size!==8||
      clubs.some(t=>!cities.includes(t.city)||!t.nickname?.trim()))throw Error('Choose eight different cities and name each club.');
  }
  const s={opening:cal(L.first),settings,v:1,sandbox,cal:!!calendar,offers:{},league:L.id,seed:seed??((Math.random()*2**31)|0),season:L.first,term:0,fund:30,pop:42,sup:62,tv:3,bal:50,hq:CITY[DEFAULT_HQ[L.id]]?DEFAULT_HQ[L.id]:cities[0],depts:{media:1,ops:1,legal:1,growth:1},teams:{},nid:1,lost:{},gone:{},riv:{},champs:[],log:[],snaps:[],inbox:[],flags:{},pending:{},stars:{},div:0,rival:null,added:0,pushed:0,moves:0,folds:0,called:{},callsLeft:2,phase:'office',report:null};
  if(founder){
   for(const {city,nickname} of clubs)addTeam(s,city,city+' '+nickname.trim().slice(0,22),{health:60,fans:50,alt:0});
   s.charter=teams(s).map(({city,name,c1})=>({city,name,c1}));
  }else for(const r of realTeams(L.first-1)){const [h,f]=later?[55,52]:L.start[r.id]||[50,45];s.teams[r.id]={id:r.id,real:r.id,name:r.name,city:r.city,c1:r.c1,c2:L.real[r.id].c2,since:L.real[r.id].eras[0][0],born:L.real[r.id].eras[0][0],health:h,fans:f,arena:L.first-12,alt:0,titles:[],finals:0,past:[]}}
  if(later){
   s.tv=lerp(L.tv,L.first);
   for(const e of L.events)if(e.s<L.first){
    const flag=e.opts[0]?.flag;
    if(flag)s.flags[flag]=e.s;
   }
   if(!sandbox&&L.rival&&L.rival.s<L.first&&L.rival.close>=L.first)launch(s);
  }
  s.fund=settings.hard?18:30;
  if(settings.charter==='share'){s.flags.share=L.first;s.sup-=6}
  if(settings.charter==='cap'){s.flags.cap=L.first;s.pop-=5}
  s.originals=teams(s).map(t=>t.id);
  s.rules=2;setDemand(s,L.first+REVIEW-1);
  s.snaps.push(snap(s,founder?L.first:L.first-1));openTerm(s);return s;
 }
 const snap=(s,y)=>({y,support:Math.round(s.sup),t:teams(s).map(t=>[t.id,t.name,t.city,t.c1]),r:s.rival?s.rival.teams.map(t=>[t.name,t.city]):[]});
 const note=(s,kind,text,really)=>s.log.push({y:s.season,kind,text,...(really?{really}:{})});

 function fx(s,f={},t){
  if(f.pop)s.pop=clamp(s.pop+f.pop,0,100);if(f.sup)s.sup=clamp(s.sup+f.sup,0,100);if(f.fund)s.fund=Math.round(s.fund+f.fund);
  if(f.tv)s.tv=clamp(s.tv+f.tv,0,130);if(f.bal)s.bal=clamp(s.bal+f.bal,0,100);if(f.rival&&s.rival)s.rival.str=clamp(s.rival.str+f.rival,0,100);
  if(t){if(f.health)t.health=clamp(t.health+f.health,0,100);if(f.fans)t.fans=clamp(t.fans+f.fans,0,100)}
 }
 function addTeam(s,c,name,o={}){
  const id=o.real&&!s.teams[o.real]?o.real:'X'+s.nid++,r=o.real?L.real[o.real]:null,back=s.lost[c]&&!inCity(s,c).length;
  const used=new Set(teams(s).map(t=>t.c1));if(teams(s).some(t=>t.name===name))name=newName(s,c);
  s.teams[id]={id,real:o.real||null,name,city:c,c1:r?.c1||COLORS.find(x=>!used.has(x))||COLORS[s.nid%12],c2:r?.c2||'#ffffff',since:s.season,born:s.season,health:o.health??clamp(52+market(s,c,s.season,1)*8,30,75),fans:o.fans??(back?62:42),arena:s.season,alt:o.alt??-6,titles:[],finals:0,past:[]};
  if(back)delete s.lost[c];return s.teams[id];
 }
 function moveTeam(s,t,c,name,as){
  const from=t.city;t.past.push([t.since,s.season-1,t.name,from]);
  if(!inCity(s,from).filter(x=>x!==t).length)s.lost[from]={y:s.season,name:t.name};
  const back=s.lost[c]&&!inCity(s,c).length;
  t.city=c;t.name=name;t.since=s.season;t.fans=back?64:clamp(48+market(s,c,s.season)*5,35,62);t.health=clamp(t.health+18+market(s,c,s.season)*8,28,85);t.arena=s.season-3;if(as)t.real=as;
  if(back)delete s.lost[c];
  for(const k of Object.keys(s.riv))if(k.split('|').includes(t.id))s.riv[k]*=.45;
  s.moves++;
 }
 function fold(s,t){if(!inCity(s,t.city).filter(x=>x!==t).length)s.lost[t.city]={y:s.season,name:t.name};if(t.real)s.gone[t.real]=1;s.folds++;s.dead=(s.dead||[]).concat([[t.name,t.city,t.titles.length,s.season]]);delete s.teams[t.id]}
 const expectReal=(t,y)=>{const e=t.real&&eraOf(t.real,y);return e?e[3]===t.city:false};

 /* ---------- the inbox ---------- */
 function targets(s,t,n=3){return openCities(s).filter(x=>x.c!==t.city&&(!CITY[x.c].ca||L.id==="nhl"||s.season>=1984)&&x.m>market(s,t.city,s.season)+.35).slice(0,n).map(x=>x.c)}
 // Draw from current league conditions. Keep the offer in the save until resolved.
 function scenario(s){
  const pool=[],resting=[];
  function offer(id,title,text,yes,fxYes,no,fxNo){
   (s.term-(s.offers[id]??-10)<(s.cal?8:4)?resting:pool).push({id,title,text,opts:[{t:yes,fx:fxYes,say:yes+'.'},{t:no,fx:fxNo,say:no+'.'}]});
  }
  const city=openCities(s).find(x=>!inCity(s,x.c).length)?.c;
  if(L.id==='mlb')offer('bullpen','A crowded pitching schedule','Small clubs want more roster spots for relief pitchers. Owners will have to cover extra salaries.','Expand the bullpen',{bal:6,sup:-2},'Hold roster sizes steady',{sup:3});
  if(L.id==='nhl')offer('winter','Outdoor hockey','A northern city wants a winter showcase. Bad weather could force a postponement.','Book an outdoor game',{pop:5,fund:-4},'Stay inside the rink',{sup:2});
  if(city)offer('tour',`A showcase in ${city}`, 'Local promoters want a regular season game. One club would give up a home date.',
   'Take the game on the road',{pop:4,sup:-2},'Protect home dates',{sup:2});
  const weak=teams(s).filter(t=>t.health<40).length;
  if(weak)offer('pool','A safety net for struggling clubs',`${weak} of your teams have shaky finances. Wealthier owners oppose sharing local ticket revenue.`,
   'Pool gate receipts',{bal:6,sup:-4},'Keep ticket money local',{sup:3,bal:-3});
  const champ=s.champs.at(-1);
  if(champ&&s.season>=1950)offer('champ','Who gets opening night?',`Networks want the defending champion ${champ.n} in prime time. Smaller markets want a turn.`,
   'Feature the champions',{tv:3,fund:4},'Rotate the spotlight',{sup:3,pop:2});
  if(s.pop<65)offer('tickets','Empty seats in the upper deck','Fans want a block of low-cost seats at every game.',
   'Reserve seats for families',{pop:5,sup:-3},'Leave prices to the owners',{sup:3});
  if(s.fund>=8)offer('youth','The next generation',`Schools are asking for help starting youth ${L.sport} programs.`,
   'Fund local clinics',{fund:-8,pop:5},'Ask clubs to donate equipment',{pop:1,sup:-1});
  if(s.season<1950)offer('rail','The cost of rail travel','Long trips are eating into gate receipts.', 'Buy league rail passes',{fund:-5,sup:4},'Schedule more local games',{pop:2,bal:-2});
  else offer('travel','A grueling road schedule','Players want an extra day of rest after long trips. Broadcasters want to keep their weekend slots.',
   'Guarantee a rest day',{bal:4,tv:-2},'Keep the broadcast slots',{tv:3,bal:-2});
  if(s.season>=1920)offer('radio','A voice for visiting fans','A radio network wants exclusive rights to road games. Local stations could lose their audiences.',
   'Sign the exclusive deal',{fund:9,pop:-2},'Keep local broadcasts',{pop:3});
  offer('draft','A vote on draft order','Owners are split over how much help the bottom teams should get.',
   'Give the weakest clubs first pick',{bal:5,sup:-2},'Draw lots for the first pick',{sup:3,bal:-2});
  offer('officials','Disputed calls','Coaches want full-time officials after a string of close games.',
   'Hire a permanent crew',{fund:-5,pop:3,bal:2},'Keep part-time crews',{sup:2});
  // One-year turns can use up every proposal. Bring back the one seen longest ago.
  if(!pool.length)pool.push(resting.reduce((a,b)=>s.offers[b.id]<s.offers[a.id]?b:a));
  const e=pool[Math.floor(rnd(s)*pool.length)];
  s.offers[e.id]=s.term;
  return {k:'event',y:s.season,scenario:e};
 }
 function openTerm(s){
  const a=s.season,b=endOf(s),box=[];s.added=0;s.pushed=0;s.did={};s.called={};s.callsLeft=2;const busy=new Set();
  s.inbox=box;
  if(!s.sandbox){
   // a first team that lived on takes over the record of the real team that replaced it
   for(const [x,[y,id]] of Object.entries(L.heir||{})){const t=teams(s).find(t=>t.real===x);if(t&&a>=y&&!t.past.length&&!teams(s).some(o=>o.real===id))t.real=id}
   for(const t of teams(s)){const e=t.real&&eraOf(t.real,a);if(e&&e[3]===t.city&&e[2]!==t.name&&L.real[t.real].eras.some(x=>x[2]===t.name&&x[0]<e[0])&&!teams(s).some(o=>o.name===e[2])){note(s,'name',`The ${t.name} are now called the ${e[2]}.`);t.name=e[2]}}
   for(const t of teams(s)){const y=L.retire?.[short(t)];if(y&&a>=y){const old=t.name;t.name=newName(s,t.city);note(s,'name',`The ${old} drop their old name and become the ${t.name}.`)}}
   for(const m of L.moves)if(m.s>=a&&m.s<=b){const t=teams(s).find(t=>t.real===m.id);const e=eraOf(m.id,m.s-1);if(t&&e&&t.city===e[3]&&t.city!==m.to&&canAdd(s,m.to)&&!busy.has(t.id)){busy.add(t.id);box.push({k:'move',y:m.s,t:t.id,to:m.to,m:L.moves.indexOf(m)})}}
   for(const [id,y] of Object.entries(L.brokeAt||{})){const t=teams(s).find(t=>t.real===id);if(y>=a&&y<=b&&t&&eraOf(id,y-1)?.[3]===t.city&&!busy.has(t.id)){busy.add(t.id);box.push({k:'broke',y,t:t.id,hist:1})}}
  }
  // clubs that can't pay their bills
  const poorCap=founder||L.limit?Math.max(0,Math.min(4,teams(s).length-4)):s.term?(s.cal?3:4):9;
  const poor=teams(s).filter(t=>!busy.has(t.id)&&t.health<24).sort((x,y)=>x.health-y.health).slice(0,poorCap);
  for(const t of poor){busy.add(t.id);box.push({k:'broke',y:a,t:t.id})}
  // an owner with a wandering eye
  const moveReady=s.cal?s.season-L.first>=4:s.term>1, moveChance=s.cal?.16:.45;
  if(moveReady&&rnd(s)<moveChance){const c=teams(s).filter(t=>!busy.has(t.id)&&t.health<46&&s.season-t.since>5&&market(s,t.city,a)<-.1).map(t=>({t,to:targets(s,t,1)[0]})).filter(x=>x.to&&market(s,x.to,a,1)>market(s,x.t.city,a)+.8);if(c.length){const x=c[Math.floor(rnd(s)*c.length)];busy.add(x.t.id);box.push({k:'move',y:a,t:x.t.id,to:x.to,m:-1})}}
  // an old arena in a city that would like to keep its team
  const old=teams(s).filter(t=>!busy.has(t.id)&&a-t.arena>=(L.wear||26)).sort((x,y)=>x.arena-y.arena);
  const arenaReady=s.cal?s.season-L.first>=6:s.term>2, arenaChance=s.cal?.28:.75;
  if(arenaReady&&old.length&&rnd(s)<arenaChance){const t=old[Math.floor(rnd(s)*Math.min(3,old.length))];busy.add(t.id);box.push({k:'arena',y:a,t:t.id})}
  if(s.sandbox)box.push(scenario(s));
  else {
   if(s.rival&&L.rival.moves)for(const x of s.rival.teams){const e=x.id&&eraOf(x.id,a);if(e&&(e[3]===x.city||!inCity(s,e[3]).length&&!s.rival.teams.some(o=>o.city===e[3]))){x.city=e[3];x.name=e[2]}}
   if(s.rival)box.push({k:'rival',y:a});
   else if(L.rival&&!s.flags.rival&&L.rival.s>=a&&L.rival.s<=b){launch(s);box.push({k:'rival',y:L.rival.s,first:1})}
   const has=id=>teams(s).find(t=>t.real===id);
   for(const e of L.events)if(!s.pending[e.id]&&((e.s>=a&&e.s<=b)||(e.again&&s.flags['no_'+e.id]&&s.flags['no_'+e.id]<a-L.term))&&(!e.need||e.need.every(has))&&(!e.at||Object.entries(e.at).every(([id,c])=>has(id)?.city===c)))box.push({k:'event',y:Math.max(a,e.s),e:e.id});
  }
  box.sort((x,y)=>x.y-y.y);
 }
 function launch(s){
  const R=L.rival;s.flags.rival=1;
  const own=R.clubs?R.clubs.map(([id,name,city,c1])=>({id,name,city,c1})):Object.entries(L.real).filter(([id,t])=>t.eras.some(e=>e[0]<=R.s&&e[1]>=R.s)&&!t.joined||(t.joined>R.s&&t.eras[0][0]<=R.s)).map(([id,t])=>{const e=t.eras.find(e=>e[0]<=R.s&&e[1]>=R.s);return{id,name:e[2],city:e[3],c1:t.c1}});
  const list=[],have=new Set(teams(s).map(t=>t.real));
  for(const t of own)if(!(t.id&&have.has(t.id))&&(inCity(s,t.city).length===0||pop(t.city,R.s)>(R.share||4)))list.push(t);
  for(const x of openCities(s)){if(list.length>=R.size)break;if(!inCity(s,x.c).length&&!list.some(t=>t.city===x.c)&&!CITY[x.c].ca)list.push({id:null,name:newName(s,x.c),city:x.c,c1:COLORS[list.length]})}
  const size=clamp(R.size-Math.max(0,teams(s).length-(R.room||12)),5,R.size);
  s.rival={name:R.id,str:0,teams:list.slice(0,size),since:R.s};
  s.rival.str=Math.round(clamp((R.base||18)+list.slice(0,size).reduce((a,t)=>a+clamp(pop(t.city,R.s),.3,4),0)*1.7,20,70));
  note(s,'rival',`The ${R.full} opens with ${s.rival.teams.length} teams.`,R.really);
 }
 const evOf=id=>L.events.find(e=>e.id===id);
 const fill=(s,t)=>t.replace(/\{(\w+)\}/g,(_,id)=>{const x=teams(s).find(t=>t.real===id);return x?short(x):id});
 const saveCost=s=>Math.round(8+s.tv/5),arenaCost=s=>Math.round(14+s.tv/3);
 const OFFICE={share:{t:'Share money with the owners',cost:s=>Math.round(10+s.tv/4),fx:{sup:7}},grow:{t:'Pay for a national ad campaign',cost:s=>Math.round(8+s.tv/5),fx:{pop:4}},parity:{t:'Share league income with small cities',cost:s=>Math.round(10+s.tv/3),fx:{bal:7,sup:-2}}};
 if(L.id==='mlb')OFFICE.farm={t:'Fund farm teams for losing clubs',cost:s=>12,fx:{bal:3}};
 if(L.id==='nhl')OFFICE.rink={t:'Build youth rinks in small markets',cost:s=>9,fx:{pop:2}};
 function office(s,k){const o=OFFICE[k],c=o.cost(s);if(s.did[k]||s.fund<c)return null;s.fund-=c;s.did[k]=1;fx(s,o.fx);if(k==='farm')for(const t of teams(s).filter(t=>t.w<t.l))t.alt+=3;
 if(k==='rink')for(const t of teams(s).filter(t=>pop(t.city,s.season)<2))t.fans=clamp(t.fans+10,0,100);
 if(k==='parity')for(const t of teams(s))if(market(s,t.city,s.season)<.1)t.health=clamp(t.health+5,0,100);return o}

 function describe(s,it){const d=describe0(s,it);for(const o of d.opts)if(o.city&&!canAdd(s,o.city)){o.off=true;o.why=`${o.city} is full`}return d}
 function describe0(s,it){
  const t=it.t&&s.teams[it.t];
  if(it.k==='event'){const e=it.scenario||evOf(it.e);return{title:fill(s,e.title),text:fill(s,e.text),opts:e.opts.map(o=>({t:fill(s,o.t),fx:o.fx,risk:!!o.chance}))}}
  if(it.k==='broke'){
   const c=saveCost(s),to=targets(s,t,2);
   return{title:`The ${t.name} are out of money`,text:((!later&&!s.sandbox&&s.term===0||it.hist)&&L.broke[t.real])||`The ${short(t)} can’t make payroll in ${t.city}. ${t.titles.length?`They’ve won ${t.titles.length} ${t.titles.length>1?'titles':'title'}, but that doesn’t pay the bills.`:'Without help they’ll be gone before next season.'}`,team:t.id,
    opts:[{t:`Bail them out for $${c}M`,fx:{fund:-c,pop:1},off:s.fund<c},{t:'Force a sale to a local investor',sale:true,fx:{sup:-4},off:s.did.sale,why:'One forced sale per term'},...to.map(x=>({t:`Move them to ${x}`,fx:{sup:-1},city:x})),{t:'Let them fold',fx:{pop:pop(t.city,s.season)>1?-3:-1,sup:s.term?-1:1}}]};
  }
  if(it.k==='move'){
   const m=L.moves[it.m],alt=targets(s,t,4).filter(x=>x!==it.to).slice(0,2),hard=m?.defy?-6:-4,c=arenaCost(s);
   const occupied=inCity(s,it.to).length;
   return{title:`The ${t.name} want to move to ${it.to}`,text:(m?m.why:`The owner says ${t.city} can’t support the team and has an offer from ${it.to}.`)+(occupied?` The ${inCity(s,it.to).map(short).join(' and ')} already play there.`:''),team:t.id,
    opts:[{t:`Approve the move to ${it.to}`,fx:{sup:3,pop:t.fans>55?-3:-1},city:it.to},...alt.map(x=>({t:`Steer them to ${x} instead`,fx:{sup:-2,pop:-1},city:x})),{t:`Keep them in ${t.city}`,fx:{sup:hard,pop:3}},{t:`Keep them, and pay $${c}M toward ${aven}`,fx:{fund:-c,sup:-1,pop:4},off:s.fund<c}]};
  }
  if(it.k==='arena'){const c=arenaCost(s);return{title:`The ${short(t)} need a new ${ven}`,text:`Their building in ${t.city} is ${s.season-t.arena} years old. The city will pay half if the league helps with the rest.`,team:t.id,opts:[{t:`Put in $${c}M`,fx:{fund:-c,sup:2},off:s.fund<c},{t:'Tell the owner to pay for it',fx:{sup:-3}},{t:'Hint that the team could leave',fx:{pop:-4},risk:1}]}}
  if(it.k==='rival'){
   const R=s.rival,n=R.teams.length,late=s.season>=(L.rival.late||1974)||s.season-R.since>=6,fit=joinable(s).length,top=Math.min(4,fit),c=Math.round(10+s.tv/8);
   const text=(it.first?L.rival.text+' ':'')+`The ${R.name} has ${n} teams: ${R.teams.map(t=>t.city).join(', ')}. ${R.str>60?'It’s a real threat.':R.str>35?'It’s holding on.':'It’s running out of money.'}`+(late?'':' '+(L.rival.wary||'Judges are wary of a merger while players are suing over it.'));
   return{title:it.first?`A rival league: the ${R.name}`:`What to do about the ${R.name}`,text,opts:[{t:'Outbid them for players',fx:{fund:-c,rival:-20,sup:-1},off:s.fund<c},...(top?[{t:`Offer to merge, taking ${top} ${top>1?'teams':'team'}`,fx:{sup:late?2:-2},risk:!late,n:top}]:[]),...(fit>5?[{t:`Offer to merge, taking ${fit===n?'all ':''}${fit} teams`,fx:{sup:late?L.rival.all||-7:-6,pop:3},risk:!late,n:fit}]:[]),{t:'Ignore them',fx:{rival:4,pop:-2}}]};
  }
 }
 // Rival teams the league has room for: no city goes over its limit
 function joinable(s){const k={};return s.rival.teams.filter(t=>inCity(s,t.city).length+(k[t.city]=(k[t.city]||0)+1)<=cap(t.city,s.season))}
 function takeRival(s,n){
  const R=s.rival,pri=L.rival.take||[];
  const list=joinable(s).sort((a,b)=>(pri.includes(b.id)-pri.includes(a.id))*3+market(s,b.city,s.season)-market(s,a.city,s.season)).slice(0,n);
  s.rival=null;const got=[];
  for(const x of list){const era=x.id&&eraOf(x.id,s.season);const real=x.id&&L.real[x.id].joined?x.id:null;const t=addTeam(s,x.city,x.name,{real,alt:-1,fans:54,health:44+clamp(market(s,x.city,s.season,1)*6,-8,14)});if(era&&era[3]===x.city&&!teams(s).some(o=>o.name===era[2]))t.name=era[2];got.push(t.name)}
  s.fund+=4*got.length;s.pop=clamp(s.pop+5,0,100);return got;
 }
 /* Make a choice. Returns {say, really}. */
 function choose(s,i,j){
  const it=s.inbox[i],d=describe(s,it),o=d.opts[j];if(!o||o.off||it.done)return null;
  const vote=ruling(s,i,j);if(vote&&!vote.passes)override(s,vote,o.t);
  const t=it.t&&s.teams[it.t];let say='',really='';fx(s,o.fx);
  if(it.k==='event'){
   const e=it.scenario||evOf(it.e),x=e.opts[j];say=x.say;really=e.really;if(!it.scenario)s.pending[e.id]=1;
   if(x.chance){const r=rnd(s)<x.chance?x.win:x.lose;fx(s,r.fx);say=r.say;it.fx=r.fx}
   if(x.team){const q=teams(s).find(t=>t.real===x.team[0]);if(q){fx(s,x.team[1],q);if(x.team[1].arena)q.arena=s.season+1}}
   if(x.flag){s.flags[x.flag]=s.season;delete s.flags['no_'+e.id]}
   else if(e.again){s.flags['no_'+e.id]=s.season;delete s.pending[e.id]}
   if(j>0)s.div++;say=fill(s,say);note(s,'rule',`${fill(s,e.title)}: ${(x=>x[0].toLowerCase()+x.slice(1))(fill(s,x.t))}.`,e.really);
  }else if(it.k==='broke'){
   const real=!later&&!s.sandbox&&s.term===0||it.hist?L.brokeReal[t.real]:'';really=real||'';
   if(o.city){const old=t.name,n=nameAfterMove(s,t,o.city);moveTeam(s,t,o.city,n);s.div++;say=`The ${old} become the ${n}.`;note(s,'move',say,real)}
   else if(o.sale){
    s.did.sale=true;t.succession=(t.succession||0)+1;t.trust=0;delete t.promise;delete t.pledged;delete s.called[t.id];
    t.health=clamp(t.health+25,0,100);say=t.name+' stay home under new ownership. Finances +25.';note(s,'sale',say);
   }
   else if(j===0){t.health=clamp(t.health+34,0,100);say=`The ${short(t)} will play on in ${t.city}.`;if(real)s.div++;note(s,'save',`You bail out the ${t.name}.`,real)}
   else{say=`${t.city} loses its team.`;const c=t.name;fold(s,t);if(!real)s.div++;note(s,'fold',`The ${c} fold.`,real)}
  }else if(it.k==='move'){
   const m=L.moves[it.m];really=m?.really||'';
   if(o.city){const old=t.name,ok=m&&o.city===m.to,n=ok&&!(m.empty&&inCity(s,m.to).length)&&!teams(s).some(x=>x!==t&&x.name===m.name)?m.name:nameAfterMove(s,t,o.city);moveTeam(s,t,o.city,n,ok&&m.as&&!s.teams[m.as]?m.as:null);if(!ok||m.blocked)s.div++;say=old===n?`The ${old} move to ${o.city} and keep their name.`:`The ${old} are now the ${n}.`;note(s,'move',say,really)}
   else{if(!m?.blocked)s.div++;const paid=/pay \$/.test(o.t);t.fans=clamp(t.fans+(paid?12:7),0,100);t.health=clamp(t.health+(paid?20:-5),0,100);if(paid)t.arena=s.season+1;say=`The ${short(t)} stay in ${t.city}.${paid?` A new ${ven} is on the way.`:' The owner isn’t happy.'}`;note(s,'stay',`You keep the ${t.name} from leaving for ${it.to}.`,really)}
  }else if(it.k==='arena'){
   if(j===0){t.arena=s.season+1;t.health=clamp(t.health+10,0,100);t.fans=clamp(t.fans+6,0,100);say=`${t.city} breaks ground.`;note(s,'arena',`${t.city} gets a new ${ven} for the ${short(t)}.`)}
   else if(j===1){t.health=clamp(t.health-7,0,100);say='The owner patches the roof and complains to anyone who’ll listen.'}
   else if(rnd(s)<.55){t.arena=s.season+1;t.fans=clamp(t.fans-6,0,100);say=`It works. ${t.city} finds the money.`;note(s,'arena',`${t.city} pays for ${aven} after you hint the ${short(t)} could leave.`)}
   else{t.fans=clamp(t.fans-16,0,100);t.health=clamp(t.health-6,0,100);say=`${t.city} calls your bluff, and fans are furious.`}
  }else if(it.k==='rival'){
   really=L.rival.really;
   if(o.n){const late=!o.risk;if(late||rnd(s)<.3){const got=takeRival(s,o.n);s.failedMerger=true;say=`The leagues merge. In come the ${got.join(', the ')}.`;note(s,'rival',`The ${L.rival.id} merges into the ${L.name}. ${got.length} teams join.`,L.rival.really)}else{s.fund-=5;s.rival.str=clamp(s.rival.str+3,0,100);const J=L.rival.judge||'A judge';say=`${J} blocks the merger. You’re out $5M in legal fees.`;note(s,'rival',`${J} blocks a merger with the ${s.rival.name}.`)}}
   else if(j===0)say='Your owners win a few bidding wars. Every salary in the league goes up.';
   else say='You say nothing, and they sign two of your best players.';
  }
  if(t&&s.teams[t.id]){
   const aid=it.k==='broke'&&!o.city&&j===0;
   remember(t,o.sale?0:aid?3:o.city||j===0?1:-2,cal(s.season)+' · '+o.t);
   if(aid)t.review=s.season;
   if(o.city)for(const peer of teams(s))if(peer!==t&&owner(peer).role==='Traditionalist')remember(peer,-1,'Opposed the move to '+o.city);
  }
  if(vote)say+=vote.passes?` The owners approved it, ${vote.yes}–${vote.no}.`:` You overruled the owners, ${vote.no}–${vote.yes}. Owners −${vote.cost}.`;
  s.cover={year:s.season,lead:d.title,sub:say};
  it.done={j,say,really};return it.done;
 }
 function nameAfterMove(s,t,c){
  const back=s.lost[c];if(back&&!inCity(s,c).length&&!teams(s).some(x=>x.name===back.name))return back.name;
  const n=short(t),dup=teams(s).some(x=>x!==t&&x.city===c&&short(x)===n);return dup||L.retire?.[n]?newName(s,c):`${at(c)} ${n}`;
 }
 /* ---------- things you can do any time ---------- */
 const limit=L.limit||3;
 function expand(s,c,name){
  const b=bidders(s).find(b=>b.c===c);if(!b||expandBlock(s,b))return null;
  const vote=expandRuling(s,b);if(vote&&!vote.passes)override(s,vote,'A new team in '+c);
  const nm=(name||b.name).trim().slice(0,34)||b.name;
  const real=!s.sandbox&&(b.real||realFor(s,c,b.name));const cost=expandCost(s);
  const t=addTeam(s,c,nm,{real:real&&!s.gone[real]?real:null});s.fund+=b.fee;s.sup=clamp(s.sup-cost,0,100);s.pop=clamp(s.pop+(b.back?5:b.m>0?3:1),0,100);s.added++;if(!b.hist){s.div++;if(tuned(s))(s.adds??=[]).push(s.season)}
  if(s.rival&&rivalIn(s,c).length)s.rival.str=clamp(s.rival.str-6,0,100);
  note(s,'add',`${c} gets a team, the ${nm}${b.back?`. It had been without one since ${cal(b.back.y)}`:''}.`,b.hist?b.really||`The ${b.name} joined the ${L.name} in ${cal(b.hist)}.`:'');return t;
 }
 // Spread the cost of historical expansion waves over the larger bid slate.
 const expandCost=s=>3+s.added*(L.id==='nhl'&&!s.sandbox?1:4);
 function pushCost(s,t){return t.health<35?4:t.health<55?9:15}
 function push(s,t,c){if(s.pushed||s.sup<pushCost(s,t))return null;const vote=pushRuling(s,t,c);if(vote&&!vote.passes)override(s,vote,`Move the ${t.name} to ${c}`);const k=pushCost(s,t),old=t.name;s.sup-=k;s.pop=clamp(s.pop-(t.fans>55?6:3),0,100);moveTeam(s,t,c,nameAfterMove(s,t,c));s.pushed=1;s.div++;s.inbox=s.inbox.filter(i=>i.done||i.t!==t.id);note(s,'move',`You push the ${old} out. They’re now the ${t.name}.`);return t}
 function build(s,t){const c=arenaCost(s);if(s.fund<c||s.season-t.arena<8)return null;s.fund-=c;t.arena=s.season+1;t.health=clamp(t.health+12,0,100);t.fans=clamp(t.fans+5,0,100);s.inbox=s.inbox.filter(i=>i.done||i.k!=='arena'||i.t!==t.id);note(s,'arena',`The league helps ${t.city} build ${aven} for the ${short(t)}.`);return t}
 function ownerMood(s,t){
  const age=Math.max(0,s.season-t.arena),m=market(s,t.city,s.season),r=rivalIn(s,t.city).length;
  if(s.fund<0)return {tone:'tense',line:`“The league office is in the red, Commissioner. Before we talk about ${t.city}, get the books balanced.”`};
  if(t.health<28)return {tone:'urgent',line:`“Payroll is tight in ${t.city}. If gate receipts don’t turn around soon, we’ll need league help or a new city.”`};
  if(r)return {tone:'tense',line:`“Having the ${s.rival.name} right here in ${t.city} is bleeding our ticket sales. What’s the league’s plan?”`};
  if(age>=(L.wear||26)-3)return {tone:'worried',line:`“Our ${ven} in ${t.city} is ${age} years old. Fans want modern seats and we could use the league’s backing.”`};
  if(m<-.25)return {tone:'worried',line:`“${t.city} loves the ${short(t)}, but it’s a tough market compared to the big cities. Revenue sharing matters to us.”`};
  if(t.titles.at(-1)===s.season-1)return {tone:'warm',line:`“Still celebrating the championship in ${t.city}! Season tickets are flying off the shelf—you’ve got our vote.”`};
  if(t.health>=68&&t.fans>=60)return {tone:'warm',line:`“Business is booming in ${t.city}. Keep the schedule steady and the league checks growing and we’re right behind you.”`};
  return {tone:'steady',line:`“Things are steady in ${t.city} with ${Math.round(t.fans)}/100 fan interest. Always glad to hear from the league office.”`};
 }
 // Preferences stay with the franchise through moves. Trust is bounded so votes remain competitive.
 function owner(t){
  const profiles=[['Traditionalist','Keep clubs at home'],['Negotiator','Owner support'],['Broadcaster','TV growth'],['Steward','Cash reserves'],['Reformer','League parity']];
  const i=([...String(t.id)].reduce((n,c)=>n+c.charCodeAt(0),0)+(t.succession||0))%profiles.length;
  const [role,goal]=profiles[i];
  return {role,goal,trust:t.trust||0};
 }
 function remember(t,n,why){
  t.trust=clamp((t.trust||0)+n,-5,5);
  t.memory=why;
 }
 function callOwner(s,id,kind='checkin'){
  const t=s.teams[id];if(!t)return null;
  s.called=s.called||{};if(s.callsLeft==null)s.callsLeft=2;
  if(kind==='rally'){
   const cost=4;if(s.fund<cost||s.called[id]==='rally')return null;
   s.fund-=cost;t.fans=clamp(t.fans+5,0,100);t.health=clamp(t.health+5,0,100);s.sup=clamp(s.sup+1,0,100);
   s.called[id]='rally';remember(t,1,'Funded a local promotion in '+cal(s.season));
   note(s,'call',`You called the ${t.name} and committed $${cost}M for a local promotion in ${t.city}.`);
   return {say:`You pledged $${cost}M in league promotion for the ${short(t)}. Fans +5 · Finances +5 · Owners +1.`};
  }
  if(s.called[id]||s.callsLeft<=0)return null;
  s.called[id]='checkin';remember(t,1,'Personal call in '+cal(s.season));s.callsLeft--;
  const mood=ownerMood(s,t);
  const supGain=t.health>=50&&s.fund>=0?2:1;
  s.sup=clamp(s.sup+supGain,0,100);
  if(t.fans<45)t.fans=clamp(t.fans+2,0,100);
  return {say:`${mood.line} (Owner support +${supGain}${t.fans<47?' · Local morale lifted':''})`};
 }
 function rivalIntel(s){
  const R=L.rival;
  const active=s.rival;
  const boss=R?.boss||(L.id==='nfl'?(s.season>=1966?'AFL Commissioner Al Davis':'AFL Commissioner Joe Foss'):L.id==='nba'?'ABA Commissioner George Mikan':`${active?.name||R?.id||'Rival'} Commissioner`);
  const battlegrounds=active?active.teams.filter(rt=>inCity(s,rt.city).length>0).map(rt=>({city:rt.city,rival:rt.name,ours:inCity(s,rt.city).map(t=>t.name)})):[];
  const openThreats=openCities(s).filter(x=>!inCity(s,x.c).length&&!CITY[x.c].ca).slice(0,5).map(x=>x.c);
  if(active){
   const line=active.str>60?`“Commissioner, this is ${boss}. Our ${active.name} clubs are outdrawing you in half these markets. Either talk merger on our terms or keep signing bigger checks.”`:
    active.str>35?`“${boss[0].toUpperCase()+boss.slice(1)} on the red line. Nobody wins a bidding war forever—let’s see how long your ${L.name} owners want to bleed payroll.”`:
    `“${boss[0].toUpperCase()+boss.slice(1)} here. Some of our owners are feeling the squeeze, I won’t lie. Put a real offer on the table.”`;
   return {status:'active',name:active.name,full:R?.full||active.name,boss,str:Math.round(active.str),teams:active.teams,battlegrounds,line,openThreats};
  }
  if(R&&!s.sandbox&&!s.flags.rival){
   return {status:'watch',name:R.id,full:R.full,boss:`Rival Watch (${R.id})`,str:0,teams:[],battlegrounds:[],openThreats,
    line:`No rival ${L.sport} league has launched yet. Watch big underserved cities (${openThreats.slice(0,3).join(', ')})—rumors say investors may form the ${R.full} (${R.id}) around ${cal(R.s)}.`};
  }
  return {status:'clear',name:R?.id||'Rival',full:R?.full||'Rival league',boss:'Direct Line Standby',str:0,teams:[],battlegrounds:[],openThreats,
   line:`The ${L.name} stands alone in pro ${L.sport}. Use the Enemies & Rivals map view to track competing sports in your cities.`};
 }
 function callRival(s,action){
  if(!s.rival||s.did.redline)return null;
  ensureOrg(s);
  const legalBonus=(s.depts.legal||1)-1;
  if(action==='raid'){
   const cost=6;if(s.fund<cost)return null;
   s.fund-=cost;s.did.redline=1;
   const hit=8+legalBonus*2;
   s.rival.str=clamp(s.rival.str-hit,0,100);
   s.pop=clamp(s.pop+1,0,100);
   note(s,'rival',`On the red hotline, you launched a talent & sponsor blitz against the ${s.rival.name} (Rival −${hit}).`);
   return {say:`You pressured ${s.rival.name} sponsors and signed away key talent. ${s.rival.name} strength −${hit} · Popularity +1.`};
  }
  if(action==='truce'){
   const cost=3;if(s.fund<cost)return null;
   s.fund-=cost;s.did.redline=1;
   const supGain=3+legalBonus;
   s.sup=clamp(s.sup+supGain,0,100);
   s.rival.str=clamp(s.rival.str-4,0,100);
   note(s,'rival',`Back-channel ceasefire call with the ${s.rival.name} calmed the bidding war (Owners +${supGain}).`);
   return {say:`Back-channel ceasefire talks cooled the salary war with the ${s.rival.name}. Owners +${supGain} · ${s.rival.name} strength −4.`};
  }
  return null;
 }
 function tvOffers(s){
  ensureOrg(s);
  const y=cal(s.season), dMedia=(s.depts.media||1)-1, hqBoost=hqPerk(s.hq).kind==='media'?1.12:1;
  const base=Math.max(2,Math.round((2+s.tv*.08+s.pop*.05+dMedia*1.4)*hqBoost));
  if(y<1927)return []; // no national networks yet
  const eras=y<1950?[
   {id:'nbc',net:'NBC Radio',tag:'Coast-to-coast radio',annual:base+1,tv:3,pop:2,sup:0,desc:'Carries your biggest games to living-room radios nationwide.'},
   {id:'cbs',net:'CBS Radio',tag:'Weekly game slot',annual:base+2,tv:2,pop:1,sup:1,desc:'A steady weekly broadcast on a growing chain of stations.'},
   ...(y>=1934?[{id:'mutual',net:'Mutual Radio',tag:'Local station co-op',annual:base,tv:2,pop:3,sup:1,desc:'Hundreds of small-town stations share your games.'}]:[])
  ]:y<1956?[
   {id:'dumont',net:'DuMont Television',tag:'Pioneering broadcast',annual:base,tv:3,pop:2,sup:0,desc:'Early nationwide coverage to build name recognition.'},
   {id:'cbs',net:'CBS Sports',tag:'Broad Sunday slate',annual:base+2,tv:4,pop:1,sup:1,desc:'Strong affiliate lineup across major Eastern and Midwestern cities.'},
   {id:'nbc',net:'NBC Television',tag:'Championship showcase',annual:base+1,tv:2,pop:3,sup:1,desc:'Puts your title game in living rooms coast to coast.'}
  ]:y<1962?[
   {id:'cbs',net:'CBS Sports',tag:'Regular-season slate',annual:base+2,tv:4,pop:1,sup:1,desc:'Strong affiliate lineup across major Eastern and Midwestern cities.'},
   {id:'nbc',net:'NBC Television',tag:'Championship showcase',annual:base+1,tv:2,pop:3,sup:1,desc:'Puts your title game in living rooms coast to coast.'},
   {id:'abc',net:'ABC Television',tag:'Hungry newcomer',annual:base,tv:3,pop:2,sup:0,desc:'The youngest network gives your league extra promotion.'}
  ]:y<1970?[
   {id:'cbs',net:'CBS Network',tag:'Free over-the-air',annual:base+2,tv:5,pop:2,sup:1,desc:'Biggest household reach in America for regular-season games.'},
   {id:'nbc',net:'NBC Network',tag:'Color broadcast push',annual:base+3,tv:4,pop:1,sup:2,desc:'Higher rights check with color broadcasts in key markets.'},
   {id:'abc',net:'ABC Sports',tag:'Prime-time challenger',annual:base+1,tv:3,pop:3,sup:0,desc:'Aggressive promotion and flashy prime-time highlights.'}
  ]:y<1993?[
   {id:'cbs',net:'CBS + NBC Package',tag:'Broadcast backbone',annual:base+3,tv:5,pop:2,sup:2,desc:'Reliable free-TV reach that keeps casual fans tuned in.'},
   {id:'abc',net:'ABC Prime-Time Deal',tag:'National spotlight',annual:base+4,tv:6,pop:3,sup:1,desc:'Turns weeknight games into watercooler national events.'},
   y<1980?{id:'local',net:'Independent Stations',tag:'Cash-heavy rights',annual:base+6,tv:2,pop:-1,sup:4,desc:'Bigger check for owners, though fewer homes get the games.'}:
   {id:'cable',net:'Early Cable / ESPN',tag:'Cash-heavy rights',annual:base+6,tv:2,pop:-1,sup:4,desc:'Bigger check for owners, though fewer homes carry cable yet.'}
  ]:y<2016?[
   {id:'fox',net:'Fox + CBS Broadcast',tag:'Blockbuster broadcast',annual:base+5,tv:5,pop:2,sup:3,desc:'Massive broadcast rights check plus bold new game graphics.'},
   {id:'espn',net:'ESPN / Cable Bundle',tag:'Cable juggernaut',annual:base+8,tv:3,pop:-1,sup:5,desc:'Huge subscriber fees thrill owners, with slightly smaller free-TV reach.'},
   {id:'nbc',net:'NBC Sunday Prime',tag:'Ratings & prestige',annual:base+4,tv:6,pop:3,sup:2,desc:'Marquee prime-time slot drives national popularity and star power.'}
  ]:[
   {id:'broadcast',net:'CBS / Fox / NBC Broadcast',tag:'Maximum free reach',annual:base+6,tv:5,pop:3,sup:2,desc:'Keeps every marquee matchup accessible on free over-the-air TV.'},
   {id:'hybrid',net:'Broadcast + ESPN Hybrid',tag:'Balanced mega-deal',annual:base+8,tv:4,pop:1,sup:4,desc:'Strong blend of broadcast visibility and cable rights money.'},
   {id:'stream',net:'Prime-Time Streaming Bundle',tag:'Record cash rights',annual:base+11,tv:2,pop:-2,sup:6,desc:'Record-breaking rights payout from tech giants; some traditional fans grumble.'}
  ];
  return eras.map(o=>({...o,years:4,until:s.season+3}));
 }
 function signTVDeal(s,offerId){
  if(s.tvDeal&&s.tvDeal.until>=s.season)return null;
  const o=tvOffers(s).find(x=>x.id===offerId);if(!o)return null;
  s.tvDeal={id:o.id,net:o.net,tag:o.tag,annual:o.annual,until:o.until,signed:s.season};
  fx(s,{tv:o.tv,pop:o.pop,sup:o.sup}); // the rights fee is paid each season, in play()
  note(s,'tv',`Signed a 4-year ${L.name} broadcast deal with ${o.net} ($${o.annual}M/yr through ${slab(o.until)}).`);
  return o;
 }
 function boardVote(s,itemIdx,optIdx=0){
  ensureOrg(s);
  const it=s.inbox[itemIdx];if(!it||it.done)return null;
  const d=describe(s,it), o=d.opts[optIdx];if(!o)return null;
  // Owners will take a merger over a bidding war they're losing
  const bonus=!tuned(s)?0:it.k==='move'&&o.city?moveGain(s,s.teams[it.t],o.city):o.n?.5+s.rival.str*.008:0;
  return {title:d.title,option:o.t,...tally(s,{fx:o.fx,city:o.city,team:it.t,against:optIdx!==0,stay:it.k==='move'&&!o.city,bonus})};
 }
 // How each owner would vote. p: {fx, city, team, against, stay, add, bonus}
 function tally(s,p){
  ensureOrg(s);
  const fxo=p.fx||{},legal=(s.depts.legal||1)-1,called=s.called||{};
  const rows=teams(s).map(t=>{
   const bigMkt=pop(t.city,s.season)>=3;
   let score=(s.sup-58)*.025 + legal*.22 + (p.bonus||0);
   if(fxo.sup)score+=fxo.sup*.18;
   if(fxo.bal)score+=(bigMkt?-1:1)*fxo.bal*.16;
   if(fxo.fund)score+=fxo.fund>0?.4:(bigMkt?-.35:(t.health<45?-.25:-.15));
   if(fxo.tv)score+=fxo.tv*(bigMkt?.15:.08);
   if(fxo.pop)score+=fxo.pop*.08;
   if(p.team===t.id)score+=p.against?-.9:1.1;
   else if(p.add&&t.city===p.city)score-=1.5;
   else if(t.health<40)score+=fxo.bal>0?.45:-.18;
   else if(t.health>=68)score+=fxo.fund<0?-.22:.28;
   const {role,goal,trust}=owner(t);
   const alignment={Traditionalist:p.add?0:p.city?-1:p.stay?1:0,Negotiator:fxo.sup,Broadcaster:fxo.tv,Steward:fxo.fund,Reformer:fxo.bal}[role]||0;
   score+=trust*.17+Math.sign(alignment)*.45;
   const bloc=teams(s).some(peer=>called[peer.id]&&peer!==t&&owner(peer).role===role);
   if(bloc)score+=.25;
   if(called[t.id])score+=1.25;
   const vote=score>=.35?'yes':score<=-.35?'no':'swing';
   const reason=called[t.id]?'Backed you after your personal phone call':
    p.team===t.id?'Directly affected franchise':
    p.add&&t.city===p.city?'Doesn’t want to share the city':
    vote==='yes'?(fxo.sup>0||fxo.fund>0?'Likes the financial upside':'Supports your leadership'):
    vote==='no'?(bigMkt&&(fxo.bal>0||fxo.fund<0)?'Big-market owner dislikes the cost':'Skeptical of this move'):
    'Undecided — call this owner on the phone to sway their vote';
   return {team:t,vote,reason:role+(bloc?" · Allied lobby":"")+" · "+goal+" · Trust "+trust+" · "+reason,lobbied:!!called[t.id]};
  });
  const yes=rows.filter(r=>r.vote==='yes').length, no=rows.filter(r=>r.vote==='no').length, swing=rows.filter(r=>r.vote==='swing').length;
  return {yes,no,swing,rows};
 }
 // Yes must beat No. A defeated option can't come back to the table, but the commissioner can overrule the board outside it.
 function callVote(s,i,j){
  const v=boardVote(s,i,j),it=s.inbox[i],big=!!ruling(s,i,j);if(!v)return null;
  const o=describe(s,it).opts[j];if(o.off||it.defeated?.includes(o.t))return null;
  if(v.yes>v.no){
   const r=choose(s,i,j);if(!r)return null;
   if(!big)s.sup=clamp(s.sup+1,0,100);
   return {passed:true,say:`Motion carries, ${v.yes}–${v.no}. ${r.say}${big?'':' Owners +1 for putting it to a vote.'}`};
  }
  (it.defeated??=[]).push(o.t);s.sup=clamp(s.sup-1,0,100);
  note(s,'vote',`The owners vote down “${o.t}”, ${v.no}–${v.yes}.`);
  return {passed:false,say:`Motion fails, ${v.yes}–${v.no}. Owners −1. Try another option${tuned(s)?`, or overrule them from the inbox or phone for ${overrideCost(s)} owner support`:', or decide on your own from the inbox or phone'}.`};
 }
 function pressEdition(s){
  ensureOrg(s);
  const papers={nfl:'The National Gridiron Chronicle',nba:'The Hardwood Herald',mlb:'The Diamond Dispatch',nhl:'The Rinkside Post'};
  const name=papers[L.id]||`The ${L.name} Daily`;
  const y=slab(s.phase==='end'?s.season-1:s.season);
  const r=s.report, lastChamp=r?.champs?.at(-1)||s.champs.at(-1);
  let lead='',sub='',tone='steady';
  if(s.fired){lead=`OWNERS OUST ${L.name} COMMISSIONER`;sub=`Board loses confidence in ${S_hq(s)} after support collapses below threshold.`;tone='bad';}
  else if(s.sup<28){lead=`OWNERS GROW RESTLESS IN ${s.hq.toUpperCase()}`;sub=`Support slips to ${Math.round(s.sup)}/100 as club owners question the league office’s direction.`;tone='bad';}
  else if(s.rival&&s.rival.str>=50){lead=`${L.name}–${s.rival.name} WAR HEATS UP`;sub=`The ${s.rival.name} (${s.rival.teams.length} clubs) is raiding talent and challenging ${L.name} markets head-to-head.`;tone='bad';}
  else if(lastChamp&&r&&r.champs.length){lead=`${lastChamp.n.toUpperCase()} RULE THE ${L.name}!`;sub=`${lastChamp.n} (${lastChamp.w}–${lastChamp.l}) knock off the ${nick(lastChamp.o)}${lastChamp.star?` behind ${lastChamp.star}`:''}.`;tone='good';}
  else if(s.tvDeal&&s.tvDeal.signed===s.season){lead=`${L.name} INKS BLOCKBUSTER ${s.tvDeal.net.toUpperCase()} DEAL`;sub=`New $${s.tvDeal.annual}M/yr broadcast pact runs through ${slab(s.tvDeal.until)}.`;tone='good';}
  else if(s.pop>=72){lead=`${L.name} FEVER SWEEPS THE NATION`;sub=`Popularity climbs to ${Math.round(s.pop)}/100 with ${teams(s).length} franchises drawing packed houses.`;tone='good';}
  else {lead=`${L.name} OPENS ${y} CAMPAIGN FROM ${s.hq.toUpperCase()}`;sub=`${teams(s).length} clubs take the field as Commissioner weighs expansion, rules and growth.`;tone='steady';}
  if(!s.fired&&s.cover?.year===s.season){lead=s.cover.lead;sub=s.cover.sub}
  const briefs=[
   ...(r?.news||[]).map(x=>({tag:'Season Wire',text:x})),
   ...s.log.slice(-5).reverse().map(l=>({tag:slab(l.y),text:l.text}))
  ].slice(0,6);
  const pulse=s.pop>=70?'Electric — fans pack stadiums and tune in nationwide.':s.pop>=50?'Solid — steady crowds and growing media buzz.':s.pop>=35?'Mixed — casual fans want more excitement and marquee matchups.':'Sluggish — the league needs stars, TV reach, or cleaner competition.';
  return {paper:name,year:y,city:s.hq,lead,sub,tone,briefs,pulse};
 }
 const S_hq=s=>s.hq||'League HQ';
 function trophyShelf(s){
  ensureOrg(s);
  const staffLvl=Object.values(s.depts).reduce((a,b)=>a+b,0);
  const plaques=[
   {id:'start',title:`${cal(L.first)} Charter`,desc:`Took the helm of the ${L.full}.`,unlocked:true},
   {id:'hq',title:`${s.hq} Headquarters`,desc:s.hq!==DEFAULT_HQ[L.id]?`Relocated ${L.name} HQ to ${s.hq}.`:`Operating from historic ${s.hq} HQ.`,unlocked:s.hq!==DEFAULT_HQ[L.id]},
   {id:'tv',title:'Broadcast Architect',desc:s.tvDeal?`Signed ${s.tvDeal.net} contract.`:`Sign a 4-year network contract.`,unlocked:!!s.tvDeal||s.tv>=40},
   {id:'grow',title:'Coast-to-Coast Expansion',desc:`Grow the ${L.name} to 18+ franchises.`,unlocked:teams(s).length>=18},
   {id:'rival',title:'Rival Survivor',desc:`Outlast or merge with a rival league.`,unlocked:!!(L.rival&&s.flags.rival&&!s.rival)},
   {id:'staff',title:'Executive Powerhouse',desc:`Build HQ Staff to Level 10/16 or higher.`,unlocked:staffLvl>=10},
   {id:'hof',title:'Hall of Fame Pace',desc:`Reach a Commissioner Score of 80+.`,unlocked:verdict(s).score>=80}
  ];
  return {champs:s.champs.slice().reverse(),plaques,staffLvl};
 }

 /* ---------- playing the seasons ---------- */
 function starTeam(s,st,y){
  let seg=null;st.slice(4).forEach((x,i)=>{const id=x.slice(0,3),from=+x.slice(3)||st[1];if(from<=y)seg=id+i});
  const id=seg.slice(0,3),t=teams(s).find(t=>t.real===id);if(t)return t;
  const k=st[0]+seg,cur=s.teams[s.stars[k]];if(cur)return cur;
  const list=teams(s).sort((a,b)=>a.alt-b.alt);const p=list[Math.floor(rnd(s)*Math.min(list.length,8))];s.stars[k]=p.id;return p;
 }
 const series=(s,a,b,edge=.6)=>rnd(s)<1/(1+Math.exp(-(a.r-b.r+edge)*(L.edge||.34)));
 const rkey=(a,b)=>[a.id,b.id].sort().join('|');
 const addRiv=(s,a,b,n)=>{const k=rkey(a,b);s.riv[k]=(s.riv[k]||0)+n};
 // League-wide approximations for shortened schedules. Split seasons use ending years.
 const shortened={nba:{1999:50,2012:66,2020:72,2021:72},nfl:{1982:9,1987:15},
  mlb:{1981:108,1994:114,1995:144,2020:60},nhl:{1995:48,2013:48,2020:70,2021:56}};
 function playSeason(s,y){
  const T=teams(s),on={};
  if(!s.sandbox)for(const st of L.stars)if(st[1]<=y&&y<=st[2]){const t=starTeam(s,st,y);(on[t.id]??=[]).push(st)}
  const spread=1.15-s.bal/250,sw=L.swing||1,N=(!s.sandbox&&!s.flags[L.saves?.[y]]&&shortened[L.id]?.[y])||(Array.isArray(L.games)?step(s,L.games,y):L.games),low=N>40?7:0;
  for(const t of T){
   t.alt=t.alt*.72+norm(s)*2.6;const age=[1,.7,.4][y-Math.max(t.born,0)]??0;
   const R=!s.sandbox&&t.real?L.real[t.real].m[y]:undefined,w=R===undefined||s.gone[t.real]?0:clamp(.88*Math.pow(.988,s.div)*(expectReal(t,y)?1:.7),0,.9);
   const st=(on[t.id]||[]).reduce((a,x)=>a+Math.max(0,(x[3]-1.5)*.95),0),alt=((t.alt-2.2+Math.min(st,13))*spread-age*4)*sw;
   t.r=w*(R||0)+(1-w)*alt+norm(s)*1.1*sw;
  }
  const mean=T.reduce((a,t)=>a+t.r,0)/T.length;
  for(const t of T){t.r-=mean;t.w=clamp(Math.round(N*(.5+t.r*.032)+norm(s)*Math.sqrt(N)*.22),low,N-low);t.l=N-t.w}
  const order=T.slice().sort((a,b)=>b.w-a.w||b.r-a.r);
  if(!s.sandbox&&L.id==="mlb"&&y===1994&&!s.flags.saved94)return;
  let field=order.slice(0,Math.min(T.length>=20?16:T.length>=10?8:4,s.sandbox&&L.id==='mlb'?(y>=1995?8:y>=1969?4:2):L.field?step(s,L.field,y):16)),last=null;
  T.forEach(t=>t.po=0);
  while(field.length>1){
   const next=[];for(let i=0;i<field.length/2;i++){const a=field[i],b=field[field.length-1-i],aw=series(s,a,b);next.push(aw?a:b);a.po++;b.po++;if(field.length<=4)addRiv(s,a,b,field.length===2?4:2);if(field.length===2)last=aw?b:a}
   field=next;
  }
  const c=field[0];c.titles.push(y);c.finals++;last.finals++;c.po++;
  const star=(on[c.id]||[]).sort((a,b)=>b[3]-a[3])[0]?.[0]||null;
  const rc=!founder&&L.champs[y],re=rc&&eraOf(rc,y);
  s.champs.push({y,id:c.id,n:c.name,city:c.city,c1:c.c1,w:c.w,l:c.l,o:last.name,star,real:re?re[2]:null});
  for(const t of T){t.fans=clamp(t.fans+(46+t.r*2.6/sw+Math.min(12,(y-t.since)*.35)+(t===c?14:0)-t.fans)*.16,0,100)}
 }
 const dist=(a,b)=>Math.hypot(CITY[a].x-CITY[b].x,CITY[a].y-CITY[b].y);
 const reach=(list,y)=>{let a=0,b=0;const set=new Set(list);for(const c of cities){const p=pop(c,y);b+=p;if(set.has(c))a+=p}return a/b};
 function play(s){
  if(s.phase==='end'||s.inbox.some(i=>!i.done))return null;
  const a=s.season,n=len(s),before={pop:s.pop,sup:s.sup,fund:s.fund,n:teams(s).length};
  const e=a+n-1,news=[],firstChamp=s.champs.length;
  for(let y=a;y<=e;y++){
   if(!s.sandbox&&L.id==='nhl'&&y===2005&&!s.flags.saved05){
    news.push('The lockout canceled the 2004–05 season. No Stanley Cup was awarded.');
    continue;
   }
   playSeason(s,y);
   if(!s.sandbox&&L.id==='mlb'&&y===1994&&!s.flags.saved94)news.push('The 1994 strike ended the season before the World Series.');
  }
  // money
  ensureOrg(s);
  const k=n/3, sk=Math.sqrt(k);
  const hRate=k===1?.42:1-Math.pow(.58,k), pRate=k===1?.3:1-Math.pow(.7,k), sRate=k===1?.25:1-Math.pow(.75,k);
  const dMedia=(s.depts.media||1)-1, dOps=(s.depts.ops||1)-1, dLegal=(s.depts.legal||1)-1, dGrowth=(s.depts.growth||1)-1;
  const hqPk=hqPerk(s.hq).kind;
  const tvMult=1+dMedia*.12+(hqPk==='media'?.15:0);
  s.tv=clamp(s.tv+(lerp(L.tv,e+1)-lerp(L.tv,a))*(.7+s.pop/170)*tvMult,0,130);
  for(const t of teams(s)){
   const m=clamp(market(s,t.city,e),-2.3,1.7),old=Math.max(0,e-t.arena-22);
   const goal=44-(L.squeeze||0)+m*13*(1-(s.flags.share?.55:.3)*Math.min(1,s.tv/110))+(t.fans-48)*.55+t.r*.8/(L.swing||1)+(s.pop-55)*.35+s.tv*.05-Math.min(14,old*.7)-(s.rival?s.rival.str*.14:0)+(s.flags.cap?5:0)+(s.bal-50)*.08;
   t.health=clamp(t.health+(goal-t.health)*hRate+norm(s)*2.5*sk,0,100);
  }
  const thin=tuned(s)?crowd(s):0;
  if(thin){for(const t of teams(s))t.health=clamp(t.health-Math.min(20,thin*1.6)*hRate,0,100);s.bal=clamp(s.bal-Math.min(3,thin*.4)*k,0,100);news.push(`${teams(s).length} clubs is more than the country can support. Talent and gate money are spread thin.`)}
  const H=teams(s).reduce((q,t)=>q+t.health,0)/teams(s).length;
  const overhead=Math.round(deptOverhead(s)*k*2);
  const tvContractPay=s.tvDeal&&s.tvDeal.until>=a?s.tvDeal.annual*(Math.min(e,s.tvDeal.until)-a+1):0;
  const gross=Math.round((5+s.tv*.17+teams(s).filter(t=>t.health>50).length*.25+dMedia*1.8)*(s.pop/60)*(n/3))+tvContractPay;
  const costs=!s.settings?.hard?0:n+(tuned(s)?Math.round(Math.max(0,gross)*Math.min(.4,(a-L.first)*.008)):0);
  const income=gross-overhead-costs;s.fund+=income;
  if(s.tvDeal&&s.tvDeal.until<=e){news.push(`Your contract with ${s.tvDeal.net} has expired. Check the Office ${cal(e+1)<1950?'Radio':'TV'} to negotiate a new network deal.`);s.tvDeal=null}
  if(s.fund>130){const cut=Math.round((s.fund-130)*.6);s.fund-=cut;s.sup=clamp(s.sup+Math.min(5,cut/12),0,100);news.push(`The league fund had more than it needed, so the owners split $${cut}M of it.`)}
  // popularity drifts towards what the league has earned
  const cov=reach(teams(s).map(t=>t.city),e),top=rivalries(s).slice(0,5).reduce((q,x)=>q+Math.min(20,x.v),0);
  const big=new Set(s.champs.slice(-6).map(c=>c.id)).size;
  const goal=17+cov*42+Math.min(12,top*.15)+big*1.5+dGrowth*2.5+dOps*1.5+(hqPk==='regional'?1.5:0)+(s.sandbox?(s.pop-50)*.25:L.trends.reduce((q,[f,from,yes,no,before])=>q+(s.flags[f]?yes:a>=from?no:before),0))-(s.rival?s.rival.str*.12:0)-Math.max(0,teams(s).length-(tuned(s)?seats(e):pop30(e)))*1.4;
  s.pop=clamp(s.pop+(goal-s.pop)*pRate+norm(s)*1.6*sk,0,100);
  s.sup=clamp(s.sup+(clamp(6+H*.85+dLegal*3+(hqPk==='hub'?2:0),15,88)-s.sup)*sRate+(s.fund<0?-9*k:0),0,100);
  if(dOps>0||hqPk==='legal')s.bal=clamp(s.bal+(dOps*.8+(hqPk==='legal'?.3:0))*k,0,100);
  for(const rk of Object.keys(s.riv)){const [p,q]=rk.split('|').map(i=>s.teams[i]);if(!p||!q){delete s.riv[rk];continue}s.riv[rk]*=k===1?.9:Math.pow(.9,k);if(s.riv[rk]<.4)delete s.riv[rk]}
  const T=teams(s);for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++)if(dist(T[i].city,T[j].city)<48)addRiv(s,T[i],T[j],1.1*k);
  if(s.rival){
   const R=s.rival;R.str=clamp(R.str-((L.rival.fade??5)+Math.max(0,e-L.rival.close)*2)*k+norm(s)*4*sk,0,100);
   if(R.str<45&&R.teams.length>4){const x=R.teams.splice(Math.floor(rnd(s)*R.teams.length),1)[0];news.push(`The ${R.name}’s ${x.name} go out of business.`)}
   if(e-R.since>3&&(R.str<=9||R.teams.length<4)){news.push(`The ${R.name} folds. You have pro ${L.sport} to yourself.`);s.season=e;note(s,'rival',`The ${R.name} folds.`,L.rival.really);s.season=a;s.rival=null;s.pop=clamp(s.pop+3,0,100)}
  }
  if(s.fund<0){news.push('The league office is in debt, and owners want to know why.');}
  for(const t of T){
   if(t.review!=null&&e>t.review){
    const recovered=t.health>=40;
    s.sup=clamp(s.sup+(recovered?2:-2),0,100);
    const line=t.name+(recovered?' recover after league aid. Owners +2.':' still struggling after bailout. Owners −2.');
    news.push(line);note(s,'review',line);delete t.review;
   }
   if(t.promise!=null&&e>t.promise){
    const kept=t.arena>t.promise;
    remember(t,kept?2:-4,kept?'Venue promise kept':'Broken venue promise');
    news.push(t.name+': '+t.memory+'.');note(s,'promise',t.name+': '+t.memory);delete t.promise;
   }
   if(t.health<30&&rnd(s)<.08){
    delete t.promise;delete t.pledged;
    t.succession=(t.succession||0)+1;t.trust=0;t.memory='New ownership';
    news.push(t.name+' sold to a new owner. '+owner(t).goal+' is the priority.');
   }
  }

  if(s.settings?.challenge==='home'&&!s.failedHome&&s.originals.some(id=>!s.teams[id]||s.teams[id].past.length))s.failedHome=true;

  const voted=confidence(s,e,news);
  s.season=e+1;s.term++;
  s.snaps.push(snap(s,e));
  s.report={a,e,champs:s.champs.slice(firstChamp),news,income,d:{pop:s.pop-before.pop,sup:s.sup-before.sup},n:T.length,rn:realTeams(e).length,table:T.slice().sort((x,y)=>y.w-x.w).map(t=>[t.id,t.w,t.l])};
  (s.editions??=[]).push({year:slab(e),lead:s.report.champs.at(-1)?.n+' win the title',sub:news[0]||(s.cover?.year===a?s.cover.sub:'The season closes.'),decision:s.cover?.year===a?s.cover.sub:''});
  if(!s.report.champs.length)s.editions.at(-1).lead='No championship awarded';
  if(voted||s.sup<floorOf(s)){s.phase='end';s.fired=e;note(s,'end','The owners vote you out.')}
  else if(s.season>L.last)s.phase='end';
  else openTerm(s);
  return s.report;
 }
 const pop30=y=>lerp(L.room,y);
 function rivalries(s){return Object.entries(s.riv).map(([k,v])=>{const [a,b]=k.split('|').map(i=>s.teams[i]);return a&&b?{a,b,v}:null}).filter(Boolean).sort((x,y)=>y.v-x.v)}
 const realMoves=y=>{let n=0;for(const t of Object.values(L.real))if(t.joined)t.eras.forEach((e,i)=>{if(i&&e[3]!==t.eras[i-1][3]&&e[0]<=y&&e[0]>t.joined)n++});return n+(L.also||[]).filter(a=>a<=y).length};
 function verdict(s){
  const y=Math.min(L.last,s.season-1),T=teams(s),cov=reach(T.map(t=>t.city),y),rc=reach((s.charter||realTeams(y)).map(t=>t.city),y);
  const H=T.reduce((a,t)=>a+t.health,0)/T.length,champs=new Set(s.champs.map(c=>c.id)).size,same=s.champs.filter(c=>c.real===c.n).length;
  const left=Object.keys(s.lost).length,orig=T.filter(t=>(founder?s.charter.some(c=>c.name===t.name):t.born<=L.first)&&!t.past.length).length;
  const now=tuned(s),aim=now&&founder?ideal(y):0,fans=T.reduce((a,t)=>a+t.fans,0)/T.length;
  // Stability is earned over 20 seasons; the rest of Loyalty is how much fans care
  const stable=clamp(5+Math.min(20,y-L.first+1)*.5-(s.moves+s.folds)*.5-left*.2,0,15);
  const parts=[['Reach',aim?clamp(cov/aim*25,0,25):clamp(cov/rc*20,0,25),`${Math.round(cov*100)}% of big-city fans have a team. ${aim?`A full league of ${seats(y)} clubs could reach`:founder?'Your founding cities cover':'The real '+L.name+' has'} ${Math.round((aim||rc)*100)}%.`],['Popularity',s.pop*.25,`${Math.round(s.pop)} out of 100.`],['Money',clamp(H*.22+clamp(s.fund/25,0,5),0,25),`Your average team’s finances rate ${Math.round(H)} out of 100.`],['Loyalty',now?stable+clamp(fans/7,0,10):clamp(25-(s.moves+s.folds)*.75-left*.3,0,25),`${now?`Fan support averages ${Math.round(fans)} out of 100. `:''}${s.moves} moves and ${s.folds} folded teams. ${left} ${left===1?'city':'cities'} lost a team for good.`]];
  let score=Math.round(parts.reduce((a,p)=>a+p[1],0));if(s.fired)score=Math.round(score*.6);
  const title=s.fired?'Voted out':score>=86?'Hall of Fame commissioner':score>=76?'Builder of the game':score>=66?'Steady hand':score>=54?'Caretaker':'The owners’ regret';
  return{score,title,parts,cov,rc,H,champs,same,left,orig,realMoves:realMoves(y),realN:realTeams(y).length,y};
 }
 function story(s){
  const v=verdict(s),T=teams(s),best=T.slice().sort((a,b)=>b.titles.length-a.titles.length)[0];
  const l=[`The Commissioner: my ${L.name}, ${cal(L.first)} to ${v.y}`,`${v.title}, ${v.score}/100`,'',`${T.length} teams (the real ${L.name} has ${v.realN}), ${s.moves} moves (really ${v.realMoves})`];
  if(founder)l[3]=`${T.length} teams, ${s.moves} moves, ${v.orig} original clubs still at home`;
  if(best?.titles.length)l.push(`Most titles: ${best.name}, ${best.titles.length}`);
  if(founder)return l.join("\n");
  const odd=T.filter(t=>!realTeams(v.y).some(r=>r.city===t.city)).map(t=>t.name),miss=[...new Set(realTeams(v.y).filter(r=>!T.some(t=>t.city===r.city)).map(r=>r.city))];
  if(odd.length)l.push(`Only in my league: ${odd.join(', ')}`);if(miss.length)l.push(`No team in: ${miss.join(', ')}`);
  return l.join('\n');
 }
 return{owner,competition,cal,ven,aven,L,W,CITY,pop,others,need,market,stars5,fee,bidders,openCities,start,describe,choose,expand,expandCost,limit,push,pushCost,build,ownerMood,callOwner,DEPTS,HQ_MOVE_COST,hqPerk,ensureOrg,deptOverhead,moveHQ,upgradeDept,downgradeDept,rivalIntel,callRival,tvOffers,signTVDeal,boardVote,callVote,pressEdition,trophyShelf,ruling,expandRuling,pushRuling,expandBlock,overrideCost,demandText,seats,crowd,floorOf,OFFICE,office,arenaCost,targets,play,len,endOf,realTeams,inCity,teams,short,rivalries,verdict,story,slab,reach,realMoves,nick};
}
root.makeGame=make;if(typeof module!=='undefined')module.exports=make;
})(typeof window!=='undefined'?window:globalThis);
