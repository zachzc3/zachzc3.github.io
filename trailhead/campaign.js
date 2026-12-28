// Historical challenges use modern county geography and simulated tickets.
const challenges = [
  [1960,"The television election","Win Illinois on the television circuit","IL",0,0,1],
  [1968,"A divided field","Carry Ohio in a three-way race","OH",1,0,0],
  [1976,"After Watergate","Rebuild trust and carry Georgia","GA",0,0.012,-1],
  [1980,"The economic squeeze","Carry Michigan despite tight finances","MI",0,-0.018,0],
  [1992,"The independent surge","Defend Colorado against a third ticket","CO",1,0,1],
  [2000,"The Florida margin","Break the deadlock in Florida","FL",0,0,0],
  [2008,"The financial crisis","Carry Virginia during the downturn","VA",0,0,0],
  [2016,"The industrial Midwest","Win Pennsylvania on a tight budget","PA",0,0,0],
  [2020,"The turnout race","Carry Arizona in a close election","AZ",0,0,0],
  [2024,"The blue wall","Carry Wisconsin and the presidency","WI",0,0,0],
];
function timeMachine(i = 5) {
  const [year,title,goal,code,third,tilt,m] = challenges[i];
  const record = snapshot.records.find(x => x.y === year);
  const [red,blue] = record?.ev || [312,226];
  modal("Historical challenges", `<div class=eraGrid>${join(challenges.map(([y],j) =>
    `<button aria-pressed="${j===i}" onclick="timeMachine(${j})">${y}</button>`))}</div>
    <div class=edition><small>${year} · General election</small><h2>${title}</h2>
    <p>${goal}. Win the White House and carry ${code} to earn the challenge medal.</p>
    <b>Historical result · Republican ${red} EV / Democratic ${blue} EV</b></div>
    <p>Play a fictional ticket on today's electoral map. Historical totals are benchmarks. The model uses modern officials and issues, with historical county votes where available in 2008 and 2016.</p>
    <p>${third ? "Three tickets" : "Two tickets"} · ${scenarioBudget(year)===4500?"$4.5M":"$8M"} · ${m} momentum · ${tilt ? Math.abs(tilt*100).toFixed(1)+" point "+(tilt>0?"Democratic":"Republican")+" advantage" : "Standard national conditions"}</p>
    ${button("Democratic · Alex Carter","challengeStart("+i+",0)")}
    ${button("Republican · Morgan Hale","challengeStart("+i+",1)")}
    <p>${button("Back to quick election","quickStart()")}</p>`);
}
function scenarioBudget(year) {
  return [1980,2016].includes(year) ? 4500 : 8000;
}
function challengeStart(i,party) {
  if (g.people && !window.confirm("Replace your saved campaign with this historical challenge?")) return;
  const [year,title,goal,code,third,tilt,m] = challenges[i];
  const tickets = ["Alex Carter","Morgan Hale"];
  start(party,0,0,codes.indexOf(party?"NH":"IA"),0,0,1,1,false,{
    year, name:tickets[party], rival:tickets[1-party], mate:party?"Casey Whitfield":"Jordan Reyes",
    t:12, firstReleases:true, cash:scenarioBudget(year), m, third, worldSeed:year,
    scenario:{year,title,code}, tailwind:party?-tilt:tilt,
    clips:[[year,"Historical challenge",title+" · "+goal]],
  });
  stateIndex=codes.indexOf(code);
  layer=1;
  render();
}
function challengeBar() {
  const x=g.scenario;
  if (!x || x.year!==g.year) return "";
  const [story,national,local]=eraChoices[x.year];
  const prompt=x.choice || g.done ? "" : `<details class=pad open><summary>${story} · Choose once</summary>
    <p>Each option uses one action.</p>
    ${button(national+" · $350K · +3 momentum","eraDecision(false)",!g.ap || g.cash<350)}
    ${button(local+" · +3.5 pts in "+x.code,"eraDecision(true)",!g.ap)}</details>`;
  return `<div class=dispatch><b>${x.year} · ${x.title}</b>Win the presidency and ${x.code}
    ${button("View "+x.code,"choose("+codes.indexOf(x.code)+")")}</div>${prompt}`;
}

const closings = [
  ["Make a personal appeal","Gain 1 momentum at the cost of 2 fatigue."],
  ["Ask for an endorsement","Gain 2 momentum if your rival likes you. Otherwise lose 1."],
  ["Yield the last word","Recover 2 fatigue without changing your score."],
];
function stageRival() {
  return general() ? null : g.people.filter(p=>p.active).sort((a,b)=>b.power-a.power)[0];
}
function closingDesk(tactic) {
  const rival=stageRival();
  const options=closings.map(([label,note],i)=>{
    if (i===1 && !rival) {
      label="Stand by your platform";
      note="Gain 2 momentum for matching your platform on the opening question. Otherwise lose 1.";
    }
    return `<button onclick="debate(${g.onStage},${tactic},${i})"><b>${label}</b><p>${note}</p></button>`;
  });
  modal("Closing statement", `<p>${dates[g.t]} · ${debateTopic(g.t)[0]} · Fatigue ${g.fatigue}</p>
    <h3>${rival ? rival.name+" · Rapport "+rival.relation : g.rival+" has finished speaking"}</h3>
    <div class=debateOpts>${join(options)}</div>${button("Back to rebuttal","openDebate()")}`);
}
function closingEffect(i,rival,choice,k) {
  if (i===0) { g.fatigue+=2; return 1; }
  if (i===1) return (rival ? rival.relation>0 : choice===g.platform[k]+1) ? 2 : -1;
  if (i===2) g.fatigue=Math.max(0,g.fatigue-2);
  return 0;
}

const floorPlans = [
  ["Unity address","Gain 2 momentum and repair one point of rapport with each estranged rival."],
  ["Organizing drive","Start the general election with an extra $900K."],
  ["Home delegation","Add 3 points of support in your home state."],
];
function floorPanel(a) {
  const needed=Math.max(0,majority()-a[0]);
  return `<section class=edition><small>Convention floor · First ballot</small>
    <h2>${needed ? fmt(needed)+" delegates short" : "Majority secured"}</h2>
    ${join(a.map((v,i)=>v?`<div class=rollRow><span>${names()[i]}</span><meter min=0 max="${poolSize()}" value="${v}"></meter><b>${v}</b></div>`:""))}</section>
    <h3>Set your convention agenda</h3><p>Select one benefit for a winning ticket. You can change it until you pick your running mate.</p>
    <div class=eraGrid>${join(floorPlans.map(([title],i)=>`<button aria-pressed="${(g.floorPlan??0)===i}" onclick="g.floorPlan=${i};render()">${title}</button>`))}</div>
    <p>${floorPlans[g.floorPlan??0][1]}</p>`;
}
function conventionBenefit() {
  const plan=g.floorPlan??0;
  if (plan===0) {
    g.m+=2;
    for (const p of g.people) if (p.relation<0) p.relation++;
  } else if (plan===1) g.cash+=900;
  else {
    const home=states[g.origin].code;
    g.boost[home]=(g.boost[home]||0)+0.03;
  }
  g.history.push(g.year+" · "+floorPlans[plan][0]+" · "+floorPlans[plan][1]);
  g.clips.unshift([g.year,"Convention floor",g.name+" and "+g.mate+" take the nomination · "+floorPlans[plan][0]]);
}
function liveBoard(ps,totals) {
  const pending=ps.map((r,i)=>({r,i})).filter(({r})=>r.n && !r.called)
    .map(({r,i})=>{
      const ranked=r.v.slice().sort((a,b)=>b-a);
      return {i,lead:ranked[0]-ranked[1],share:r.n/(r.n+r.left),gap:(ranked[0]-ranked[1])/r.n};
    }).sort((a,b)=>a.gap-b.gap).slice(0,3);
  const leader=leaderIndex(totals);
  const title=g.settings[7]===1 ? "National plurality · electoral votes for reference" :
    totals[leader]>=270 ? names()[leader]+" reaches 270 in the count" :
    g.night===20 ? "No electoral majority" : "Road to 270";
  return `<section class="edition broadcast"><small>Election desk · ${g.night===20?"Count complete":"Live returns"}</small>
    <h2 aria-live=polite>${title}</h2>
    <div class=evTrack>${join(totals.map((n,i)=>`<span style="width:${n/538*100}%;background:${i===2?"#ffcf70":i===g.p?"#69baff":"#f4887d"}"></span>`))}</div>
    <div class=tools>${join(totals.map((n,i)=>`<b>${names()[i]} · ${n} EV</b>`))}</div>
    ${pending.length?`<h3>Closest uncalled races</h3><div class=eraGrid>${join(pending.map(({i,lead,share})=>
      button(states[i].name+" · "+pct(share)+" counted<br>"+(lead?names()[leaderIndex(ps[i].v)]+" +"+fmt(lead):"Tied"),"choose("+i+")")))}</div>`:
      g.night===20?"<p>Results are provisional until certification and recounts.</p>":"<p>Waiting for more returns.</p>"}</section>`;
}

function relationsDesk() {
  modal("Political relationships", `<p>Rapport follows returning rivals across campaigns. Joint events build trust. Public feuds and debate attacks damage it. Each ally can make one home-state visit per election.</p>
    ${join(g.people.map((p,i)=>`<hr><h3>${p.name} · ${p.home}</h3><b>${p.relation>=2?"Ally":p.relation<0?"Estranged":"Open to talks"} · Rapport ${p.relation}</b>
      <p>${(p.record||[]).slice(-3).join("<br>")||"No shared history yet."}</p>
      ${button(p.visitYear===g.year?"Already visited":"Surrogate visit · 1 action · +2 pts in "+p.home,"sendAlly("+i+")",!canVisit(p))}`))}
    <hr>${button("Manage alliances","profiles(0)")}`);
}
function canVisit(p) {
  return p && p.relation>=2 && p.visitYear!==g.year && g.ap>0 && !g.done && !g.watch && !g.convention && (general() || !p.active);
}
function sendAlly(i) {
  const p=g.people[i];
  if (!canVisit(p)) return;
  g.ap--;
  p.visitYear=g.year;
  award("coalition");
  g.boost[p.home]=(g.boost[p.home]||0)+0.02;
  const report=p.name+" campaigns for "+g.name+" in "+p.home;
  p.record.push(g.year+" · "+report);
  g.clips.unshift([dates[g.t],"Surrogate desk",report]);
  render();
  relationsDesk();
}

const honors = {
  stage:["Commanding performance","Score at least 5 momentum in a debate."],
  coalition:["Shared stage","Earn a surrogate visit from an ally."],
  nominee:["Top of the ticket","Win the nomination."],
  victory:["The keys to 1600","Win a presidential election."],
  sweep:["Landslide","Win at least 400 electoral votes."],
  challenge:["Rewrite history","Win a historical challenge and its target state."],
  law:["Signed into law","Pass legislation as president."],
  encore:["Second term","Take office twice."],
};
function award(id) {
  if (g.watch) return;
  g.medals??={};
  if (g.medals[id]) return;
  g.medals[id]=g.year+(g.gov?g.termYear:0);
  g.history.push(g.medals[id]+" · Achievement · "+honors[id][0]);
}
function careerLibrary() {
  const entries=g.library||[], years=g.termLog||[];
  const earned=Object.keys(g.medals||{}).length;
  modal("Presidential library", `<div class=edition><small>Career collection · ${earned} / ${Object.keys(honors).length} honors</small>
    <h2>${g.name}</h2><p>${entries.length} certified election${entries.length===1?"":"s"} · ${g.terms||0} term${g.terms===1?"":"s"} · ${g.judges||0} judicial appointments</p></div>
    <h3>Election returns</h3>${join(entries.map((e,i)=>button(e.year+" · "+e.ev+" EV · "+pct(e.q)+(e.challenge?" · "+e.challenge:""),"recordBook("+i+")")))||"<p>Certify a general election to open its returns.</p>"}
    <h3>Years in office</h3>${join(years.map(y=>`<div class=rollRow><b>${y.year}</b><meter min=0 max=100 value="${y.rating}"></meter><span>${y.rating}% approval</span></div><p>${y.note}</p>`))||"<p>Annual approval and policy decisions appear here as you govern.</p>"}
    <p>Legislation · ${(g.laws||[]).join(", ")||"No laws signed yet"}</p>
    <h3>Career achievements</h3><div class=honorGrid>${join(Object.entries(honors).map(([id,[name,desc]])=>
      `<div class="${g.medals?.[id]?"earned":""}"><small>${g.medals?.[id]?"★ "+g.medals[id]:"Locked"}</small><h3>${name}</h3>${desc}</div>`))}</div>
    <p>${button("Full timeline and maps","historyBook()")}</p>`);
}

// Fictional campaign choices inspired by the issues of each election.
const eraChoices = {
  1960:["The first televised showdown","Rehearse for the cameras","Organize radio listening parties"],
  1968:["A fractured convention","Broadcast a unity appeal","Bring local party leaders together"],
  1976:["Restoring public trust","Buy airtime for an ethics address","Hold open county meetings"],
  1980:["Inflation hits households","Present a national price plan","Meet laid-off factory workers"],
  1992:["An independent draws crowds","Air an economic comparison","Host a small-business forum"],
  2000:["A razor-thin Florida poll","Launch a closing national ad","Recruit election observers"],
  2008:["The financial system falters","Deliver a televised rescue plan","Meet homeowners facing foreclosure"],
  2016:["Factory jobs dominate the trail","Release a national trade plan","Visit a union hall"],
  2020:["In-person events are limited","Produce a virtual convention","Expand local phone banks"],
  2024:["The cost of living takes center stage","Buy a national grocery-price ad","Hold a local housing roundtable"],
};
function eraDecision(local) {
  const x=g.scenario;
  if (!x || x.year!==g.year || x.choice || g.done || !g.ap || g.watch || (!local && g.cash<350)) return;
  const label=eraChoices[x.year][local?2:1];
  g.ap--;
  if (local) g.boost[x.code]=(g.boost[x.code]||0)+0.035;
  else { g.cash-=350; g.m+=3; }
  x.choice=label;
  g.history.push(g.year+" · "+label);
  g.clips.unshift([dates[g.t],"Campaign strategy",g.name+" · "+label]);
  render();
}
