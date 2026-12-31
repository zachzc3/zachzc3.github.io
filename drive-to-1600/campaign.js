// Historical challenges are switched off for now. Set this to true to bring back the menu button, the medals, the
// "Rewrite history" honor and the 2008 and 2016 scenarios. Saved challenges still load and finish either way.
const historicalOn = false;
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
  const eras = loadHonors().eras;
  const doneCount = challenges.filter(([y]) => eras[y]).length;
  modal("Historical challenges", `<p>${doneCount} / ${challenges.length} historical challenges completed.${g.people ? " Tip: save your current career in Save slots before starting." : ""}</p><div class=eraGrid>${join(challenges.map(([y],j) =>
    `<button aria-pressed="${j===i}" onclick="timeMachine(${j})">${eras[y] ? "★ " : ""}${y}</button>`))}</div>
    <div class=edition><small>${year} · General election${eras[year] ? " · ★ Completed" : ""}</small><h2>${title}</h2>
    <p>${goal}. Win the White House and carry ${code} to earn the challenge medal.</p>
    <b>Historical result · Republican ${red} EV / Democratic ${blue} EV</b></div>
    <p>Play a fictional ticket on today's electoral map. Historical totals are benchmarks. The model uses modern officials and issues, with historical county votes where available in 2008 and 2016.</p>
    <p>${third ? "Three tickets" : "Two tickets"} · ${money(scenarioBudget(year))} war chest · ${m} momentum · ${tilt ? Math.abs(tilt*100).toFixed(1)+" point "+(tilt>0?"Democratic":"Republican")+" advantage" : "Standard national conditions"}</p>
    ${button("Democratic · Alex Carter","challengeStart("+i+",0)")}
    ${button("Republican · Morgan Hale","challengeStart("+i+",1)")}
    <div class=tools>${button("Close", "dialog.close()")}${button("Quick election", "quickStart()")}${g.people ? button("Save slots","savesDesk()") : ""}</div>`);
}
function scenarioBudget(year) {
  return scaleCash([1980,2016].includes(year) ? 14000 : 25000, year);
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
  // Set scenarios keep the simpler opponent they were balanced for.
  delete g.rivals;
  stateIndex=codes.indexOf(code);
  layer=1;
  render();
}
function challengeBar() {
  const x=g.scenario;
  if (!x || x.year!==g.year) return "";
  const [story,national,local]=eraChoices[x.year];
  const adCost=genCash(350,3);
  const prompt=x.choice || g.done ? "" : `<details class=pad open><summary>${story} · Choose once</summary>
    <p>Each option uses one action.</p>
    ${button(national+" · "+money(adCost)+" · +3 momentum","eraDecision(false)",!g.ap || g.cash<adCost)}
    ${button(local+" · +3.5 pts in "+x.code,"eraDecision(true)",!g.ap)}</details>`;
  return `<div class=dispatch><b>${x.year} · ${x.title}</b>Win the presidency and ${x.code}
    ${button("View "+x.code,"choose("+codes.indexOf(x.code)+")")}</div>${prompt}`;
}

const closings = [
  ["Make a personal appeal","Safe. A small lift, but it tires you out."],
  ["Ask for an endorsement","Works if your rival likes you. Awkward if they don’t."],
  ["Yield the last word","Save your energy. The night stands as it is."],
];
function stageRival() {
  return general() ? null : g.people.filter(p=>p.active).sort((a,b)=>b.power-a.power)[0];
}
function closingDesk(tactic) {
  const rival=stageRival();
  const options=closings.map(([label,note],i)=>{
    if (i===1 && !rival) {
      label="Stand by your platform";
      note="Works if your opening answer matched your platform. Awkward if it didn’t.";
    }
    return `<button onclick="debate(${g.onStage},${tactic},${i})"><b>${label}</b><p>${note}</p></button>`;
  });
  modal("Closing statement", `${photoBanner("debate",debateTopic(g.t)[0]+" · "+dates[g.t],"The last word is yours",(rival ? rival.name+" · Rapport "+rival.relation : g.rival+" has finished speaking")+" · Fatigue "+g.fatigue)}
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
  ["Organizing drive",()=>"Start the general election with an extra "+money(scaleCash(2500))+"."],
  ["Home delegation","Add 3 points of support in your home state."],
];
const floorNote = (i) => typeof floorPlans[i][1] === "function" ? floorPlans[i][1]() : floorPlans[i][1];
function floorPanel(a) {
  const needed=Math.max(0,majority()-a[0]);
  return `<section class=edition><small>Convention floor · First ballot</small>
    <h2>${needed ? fmt(needed)+" delegates short" : "Majority secured"}</h2>
    <div class=floorBoard>${join(a.map((v,i)=>v?`<div class="floorRow ${i?"":"you"}"><span>${names()[i]}${i?"":" (You)"}</span><i class=floorBar><i style="width:${Math.min(100,v/poolSize()*100)}%"></i><em style="left:${majority()/poolSize()*100}%"></em></i><b>${fmt(v)}</b></div>`:""))}</div><p class=floorKey>The line marks ${fmt(majority())}, the first-ballot majority.</p></section>
    <h3>Set your convention agenda</h3><p>Select one benefit for a winning ticket. You can change it until you pick your running mate.</p>
    <div class=eraGrid>${join(floorPlans.map(([title],i)=>`<button aria-pressed="${(g.floorPlan??0)===i}" onclick="g.floorPlan=${i};render()">${title}</button>`))}</div>
    <p>${floorNote(g.floorPlan??0)}</p>`;
}
function conventionBenefit() {
  const plan=g.floorPlan??0;
  if (plan===0) {
    g.m+=2;
    for (const p of g.people) if (p.relation<0) p.relation++;
  } else if (plan===1) g.cash+=scaleCash(2500);
  else {
    const home=states[g.origin].code;
    g.boost[home]=(g.boost[home]||0)+0.03;
  }
  g.history.push(g.year+" · "+floorPlans[plan][0]+" · "+floorNote(plan));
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
    <div class=evTrackWrap><span class=ev270>270 to win</span><div class=evTrack>${join(totals.map((n,i)=>`<span style="width:${n/538*100}%;background:${i===2?"#ffcf70":i===g.p?"#69baff":"#f4887d"}"></span>`))}</div></div>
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
  kingmaker:["The Kingmaker","Back the eventual nominee before the convention."],
  second:["Second in Command","Take office as vice president."],
  cabinetAlly:["A Seat at the Table","Join an administration as an appointee."],
  longGame:["Playing the Long Game","Become president after leaving a presidential race."],
  passed:["The Betrayal","Get passed over after a private assurance."],
  cityHall:["From City Hall to Washington","Earn an appointment after serving as mayor."],
  heartbeat:["A Heartbeat Away","Succeed a president as vice president."],
  stage:["Commanding performance","Score at least 5 momentum in a debate."],
  coalition:["Shared stage","Earn a surrogate visit from an ally."],
  nominee:["Top of the ticket","Win the nomination."],
  victory:["The keys to 1600","Win a presidential election."],
  sweep:["Landslide","Win at least 400 electoral votes."],
  challenge:["Rewrite history","Win a historical challenge and its target state."],
  law:["Signed into law","Pass legislation as president."],
  encore:["Second term","Take office twice."],
  climb:["From the ground up","Win a local office and then a statewide one before running for president."],
  homeSeat:["Local favorite","Win your own race in the midterms."],
  firstWin:["On the board","Win your first primary or caucus."],
  bigNight:["Clean sweep","Win every contest on a night when at least five states vote."],
  underdog:["Nobody saw it coming","Win the nomination after starting as an insurgent."],
  floor:["Floor fight","Win the nomination at a contested convention."],
  photoFinish:["Photo finish","Win the presidency with 285 electoral votes or fewer."],
  splitVote:["The map, not the math","Win the presidency while losing the popular vote."],
  crossover:["Across the aisle","In November, win a state where at least 57% of voters lean toward the other party."],
  iron:["No second chances","Win the presidency on Ironman or Real world."],
  fullCabinet:["Fully staffed","Fill every Cabinet post."],
  priority:["Promise kept","Pass a law on one of your campaign priorities."],
  legacy:["One for the history books","Finish a term with a legacy score of at least 145."],
};
// Honors a player can earn right now, and how many of them these medals cover.
const openHonors = () => Object.entries(honors).filter(([id]) => historicalOn || id !== "challenge");
const honorsEarned = (medals) => openHonors().filter(([id]) => medals[id]).length;
function loadHonors() {
  try {
    const raw = JSON.parse(localStorage.trailHonors || "{}");
    return {
      medals: raw && typeof raw.medals === "object" && raw.medals ? raw.medals : {},
      eras: raw && typeof raw.eras === "object" && raw.eras ? raw.eras : {},
    };
  } catch {
    return { medals: {}, eras: {} };
  }
}
function saveHonors(data) {
  try {
    localStorage.trailHonors = JSON.stringify(data);
  } catch {}
}
function recordEraWin(year, title, name, ev) {
  if (g.watch) return;
  const h = loadHonors();
  h.eras[year] = { title, name, ev };
  saveHonors(h);
}
function award(id) {
  if (g.watch) return;
  const year = g.year + (g.gov ? g.termYear : 0);
  g.medals ??= {};
  if (!g.medals[id]) {
    g.medals[id] = year;
    g.history.push(year + " · Achievement · " + honors[id][0]);
  }
  const h = loadHonors();
  if (!h.medals[id]) {
    h.medals[id] = year;
    saveHonors(h);
    medalNotice(id);
  }
}
function loadSlots() {
  try {
    const raw = JSON.parse(localStorage.trailSlots || "[]");
    return Array.isArray(raw) ? raw.slice(0, 3) : [];
  } catch {
    return [];
  }
}
function saveSlots(slots) {
  try {
    localStorage.trailSlots = JSON.stringify(slots.slice(0, 3));
  } catch {}
}
function saveToSlot(idx) {
  if (!g.people) return;
  const slots = loadSlots();
  while (slots.length < 3) slots.push(null);
  slots[idx] = {
    name: g.name,
    year: g.year,
    party: g.partyLabel,
    savedAt: new Date().toLocaleDateString(),
    data: JSON.stringify(g),
  };
  saveSlots(slots);
  savesDesk();
}
function loadFromSlot(idx) {
  const slot = loadSlots()[idx];
  if (!slot?.data) return;
  if (g.people && !window.confirm("Load " + slot.name + " (" + slot.year + ") and replace the active slot?")) return;
  try {
    const parsed = normalizeCampaign(JSON.parse(slot.data));
    if (!parsed) return;
    g = parsed;
    localStorage.trail = JSON.stringify(g);
    world();
    dialog.close();
    render();
  } catch {}
}
function clearSlot(idx) {
  const slots = loadSlots();
  if (!slots[idx]) return;
  slots[idx] = null;
  saveSlots(slots);
  savesDesk();
}
function savesDesk() {
  const slots = loadSlots();
  while (slots.length < 3) slots.push(null);
  const h = loadHonors();
  const earned = honorsEarned({ ...h.medals, ...(g.medals || {}) });
  const eraDone = challenges.filter(([y]) => h.eras[y]).length;
  modal("Save slots", `<p>Store up to 3 separate careers locally so you can try ${historicalOn ? "Historical challenges or " : ""}alternate worlds without losing your main run.</p>
    ${join(slots.map((s, i) => `<div class=recapRow><div><b>Slot ${i + 1}${s ? " · " + s.name : " · Empty"}</b><p>${s ? s.year + " · " + s.party + " · Saved " + s.savedAt : "No campaign saved here yet."}</p></div><div class=tools>${g.people ? button(s ? "Overwrite" : "Save current", "saveToSlot(" + i + ")") : ""}${s ? button("Load", "loadFromSlot(" + i + ")") + button("Clear", "clearSlot(" + i + ")") : ""}</div></div>`))}
    <hr><p><b>All-time progress:</b> ${earned} / ${openHonors().length} achievements${historicalOn ? ` · ${eraDone} / ${challenges.length} historical challenges` : ""}.</p>
    <div class=tools>${button("Open Presidential library", "careerLibrary()")}${button("Close", "dialog.close()")}</div>${saveFileTools()}`);
}
function careerLibrary() {
  const entries = g.library || [], years = g.termLog || [];
  const meta = loadHonors();
  const mergedMedals = { ...meta.medals, ...(g.medals || {}) };
  const earned = honorsEarned(mergedMedals);
  const eraDone = challenges.filter(([y]) => meta.eras[y]).length;
  const hasCampaign = !!g.people;
  modal("Presidential library", `<div class=edition><small>Career collection · ${earned} / ${openHonors().length} achievements${historicalOn ? ` · ${eraDone} / ${challenges.length} eras` : ""}</small>
    <h2>${hasCampaign ? g.name : "All-time archive"}</h2><p>${hasCampaign ? `${entries.length} certified election${entries.length===1?"":"s"} · ${g.terms||0} term${g.terms===1?"":"s"} · ${g.judges||0} judicial appointments` : `Achievements${historicalOn ? " and historical challenge medals" : ""} persist across every campaign in this browser.`}</p></div>
    ${hasCampaign && g.dossier ? campaignArt(g.name, g.look, currentAge(), g.dossier.brand, g.year, "President") : ""}
    ${hasCampaign ? `<h3>Election returns</h3>${join(entries.map((e,i)=>button(e.year+" · "+e.ev+" EV · "+pct(e.q)+(e.challenge?" · "+e.challenge:""),"recordBook("+i+")")))||"<p>Certify a general election to open its returns.</p>"}
    <h3>Years in office</h3>${join(years.map(y=>`<div class=rollRow><b>${y.year}</b><meter min=0 max=100 value="${y.rating}"></meter><span>${y.rating}% approval</span></div><p>${y.note}</p>`))||"<p>Annual approval and policy decisions appear here as you govern.</p>"}
    <p>Legislation · ${(g.laws||[]).join(", ")||"No laws signed yet"}</p>` : ""}
    <h3>Achievements</h3><p>${button(`See all · ${earned} of ${openHonors().length} earned`,"achievementsPage()")}</p>
    ${historicalOn ? `<h3>Historical challenge medals (${eraDone} / ${challenges.length})</h3><div class=honorGrid>${join(challenges.map(([y,title,,code])=>{
      const win = meta.eras[y];
      return `<div class="${win?"earned":""}"><small>${win?"★ Won · "+win.ev+" EV":"Locked · "+code}</small><h3>${y} · ${title}</h3>${win?win.name+" carried "+code:"Win the presidency and "+code+"."}</div>`;
    }))}</div>` : ""}
    <p>${hasCampaign ? button("Full timeline and maps","historyBook()") + " " : ""}${button("Save slots","savesDesk()")}</p>`);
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
  const adCost=genCash(350,3);
  if (!x || x.year!==g.year || x.choice || g.done || !g.ap || g.watch || (!local && g.cash<adCost)) return;
  const label=eraChoices[x.year][local?2:1];
  g.ap--;
  if (local) g.boost[x.code]=(g.boost[x.code]||0)+0.035;
  else { g.cash-=adCost; g.m+=3; }
  x.choice=label;
  g.history.push(g.year+" · "+label);
  g.clips.unshift([dates[g.t],"Campaign strategy",g.name+" · "+label]);
  render();
}
