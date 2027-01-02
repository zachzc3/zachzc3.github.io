// Candidate setup uses the same form across all pages. Only Launch writes the new campaign.
const steps=["Character","Background","Career","Policies","Money","Branding","Review","Settings"];
const pages=["candidate","background","career","policy","money","brand","review","rules"];
let draftSeed, roleDraft;
const fieldText=(id,label,placeholder="")=>`<label>${label}<input id="${id}" maxlength="52" placeholder="${placeholder}"></label>`;
const pickField=(id,label,choices,selected=0)=>`<label>${label}<select id="${id}">${options(choices,selected)}</select></label>`;
const selectedText=id=>$("#"+id).selectedOptions[0]?.textContent||"";
const valueText=(id,fallback="")=>$("#"+id).value.replace(/[^a-zA-Z0-9 .'’!,?-]/g,"").trim()||fallback;
function backgroundFields(){
  return `<h2>Life before politics</h2><div class=fields>
    ${schoolFields()}
    ${pickField("degree","Field of study",["Undeclared","Law","Economics","Education","Engineering","Public policy","Medicine","History"])}
    ${fieldText("occupation","Previous occupation","Optional")}
    ${pickField("service","Military service",["Civilian","Veteran","Reserve","Active duty"])}
    ${pickField("family","Family finances",["Working class","Middle class","Wealthy"],1)}
    ${pickField("speaking","Speaking experience",["First-time speaker","Community meetings","National circuit"],1)}
    </div><p>Working-class roots add 1 momentum. Wealth adds $150K to savings and costs 1 momentum. First-time speakers save $100K but lose a debate point. National speaking experience costs $100K and adds one debate point.</p>`;
}
const roleFields=[
  [["Approval","45%","55%","70%"],["Record","Budget hawk","Education reform","Job creation"]],
  [["Committee","Finance","Armed Services","Judiciary"],["Seniority","Rank and file","Leadership"]],
  [["Branch","Army","Air Force","Marine Corps","Space Force"],["Rank","Brigadier general","Major general","Lieutenant general","General"],["Service record","Logistics","Combat command","Coalition command"]],
  [["Cause","Labor","Climate","Civil rights","Veterans"],["Organization","Local network","State coalition","National nonprofit"],["Following","Local","Regional","National"]],
  [["District"],["Committee","Agriculture","Ways and Means","Foreign Affairs"]],
  [["Approval","45%","55%","70%"]],
  [["Department","State","Treasury","Defense","Education","Labor"],["Administration","Bipartisan","Party ally","Unity cabinet"]],
  [["Presidential approval","40%","50%","65%"],["Administration","Reform","Continuity","Unity"]],
  [["Chamber","Lower house","Upper house"],["District"],["Leadership","Member","Whip","Floor leader"]],
  [["Industry","Technology","Construction","Retail","Agriculture","Manufacturing"],["Employees","Under 50","50–999","1,000+"],["Net worth","$250K","$2M","$20M","$150M"]],
  [["Occupation","Teacher","Lawyer","Doctor","Journalist","Engineer"],["Visibility","Little known","Regional following","National audience"]]
];
function detailPath(){
  if ($("#branch").hidden) return careerPath;
  const job=$("#office").selectedIndex?1:$("#origin").selectedIndex===8?5:0;
  return [...($("#local").selectedIndex?[[8,4,runYear()-8]]:[]),[job,4,runYear()-4]];
}
function roleChoices(job,field){
  const [label,...values]=roleFields[job][field];
  if(label==="District")return Array.from({length:job===4?Math.max(1,votes[$("#origin").selectedIndex]-2):100},(_,n)=>"District "+(n+1));
  return values;
}
function detailIndex(j,k){
  const opts=roleChoices(j,k);
  const fallback=/approval/i.test(roleFields[j][k][0])?1:0;
  return Math.min(opts.length-1,roleDraft[j+"-"+k]??fallback);
}
function roleRecords(){
  return detailPath().map(([j,years,from])=>({
    job:j,years,from,fields:roleFields[j].map(([name],k)=>[name,roleChoices(j,k)[detailIndex(j,k)]]),
    strategy:roleDraft["s"+j]??2
  }));
}
const strategies=["Organize locally · +1 momentum, −$100K","Build donor ties · +$150K, −1 momentum","Stay independent · no adjustment"];
function roleEditor(){
  const box=$("#roleEditor"), records=roleRecords();
  const key=JSON.stringify([records,appearance(),$("#origin").value,$("#age").value,runYear()]);
  if(box.dataset.key===key)return;
  box.dataset.key=key;
  const age=configuration().age;
  box.innerHTML=records.length?`<h2>Shape your record</h2><p>Service dates come from your timeline. Choose a strategy for each role. High approval or visibility builds momentum, while senior posts build donor connections.</p>`+join(records.map(({job:j,years,from,fields})=>{
    const term=termYears(j);
    return `<section class=roleDetail><div>${portrait("",Math.max(18,age-runYear()+from),appearance(),false,pathCards[j][0])}<small>Age ${age-runYear()+from}</small></div>
      <div><b>${resumes[j][0]} · ${states[$("#origin").selectedIndex].code} · ${from}–${from+years}${term?" · "+Math.floor(years/term)+" full term(s)":""}</b>
      <div class=fields>${join(fields.map(([name],k)=>`<label>${name}<select data-detail="${j}-${k}">${options(roleChoices(j,k),detailIndex(j,k))}</select></label>`))}
      <label>Strategy<select data-detail="s${j}">${options(strategies,roleDraft["s"+j]??2)}</select></label></div></div></section>`;
  })):"";
}
function termYears(j){
  return ({0:["NH","VT"].includes(codes[$("#origin").selectedIndex])?2:4,1:6,4:2,5:4,7:4,8:2})[j]||0;
}
function pathMinimum(path,year){
  return Math.max(35,...path.map(([job,,from])=>year-from+({1:30,4:25,7:35,2:38,0:30}[job]||21)));
}
function validatePath(){
  if(!$("#branch").hidden)return "";
  for(const [j,years,start] of careerPath){
    const term=termYears(j);
    if (term && (years%term || (j!==5 && start%2) || (j===7 && start%4)))
      return resumes[j][0]+" uses "+term+"-year terms. Align the timeline to election years or adjust the dates.";
  }
  return "";
}
function alignDates(){
  let end=runYear();
  const path=careerPath.map(x=>x.slice());
  for(const stop of path.reverse()){
    const [j,y]=stop, term=termYears(j);
    if(term){
      end-=end%(j===7?4:j===5?1:2);
      stop[1]=Math.min(careerJobs[j][4],Math.max(1,Math.round(y/term))*term);
    }
    stop[2]=end-=stop[1];
  }
  path.reverse();
  if(pathMinimum(path,runYear())>80)return careerNote("Shorten your timeline first. The minimum age would exceed 80.");
  careerPath=path;
  previewCandidate();
}
function dossierData(){
  const records=roleRecords(), family=$("#family").selectedIndex-1, speech=$("#speaking").selectedIndex-1;
  const manager=$("#manager").selectedIndex;
  let cash=-speech*100+[0,200,-150][manager], momentum=-family+[0,-1,1][manager], savings=family>0?150:0;
  for(const {job:j,fields} of records){
    const strategy=roleDraft["s"+j]??2;
    cash+=[-100,150,0][strategy]; momentum+=[1,-1,0][strategy];
    fields.forEach(([label],k)=>{
      const v=detailIndex(j,k);
      if(/approval/i.test(label))momentum+=v-1;
      if(["Visibility","Following","Service record"].includes(label))momentum+=v-1;
      if(["Leadership","Seniority","Employees","Rank"].includes(label))cash+=50*v;
      if(label==="Net worth")savings+=[100,1200,12000,90000][v];
    });
  }
  return {records,cash:scaleCash(cash,runYear()),momentum,savings,speech,school:collegePlace()?.school||"",occupation:valueText("occupation"),birthplace:birthPlace()?.name||"",life:lifePlaces(),degree:selectedText("degree"),service:selectedText("service"),family:selectedText("family"),speaking:selectedText("speaking"),brand:brandData()};
}
const colorsBrand=["#14395d","#8e273c","#125e56","#4b3976","#332d28"];
const marks=["★","✦","✓","◆"];
function brandFields(){
  return `<div class=fields>${fieldText("slogan","Campaign slogan","A future we share")}${fieldText("nickname","Nickname","Optional")}
    ${pickField("brandColor","Campaign color",["Navy","Red","Evergreen","Violet","Charcoal"])}
    ${pickField("mark","Logo",["Star","Compass","Check","Diamond"])}
    ${fieldText("hqCity","Headquarters","Defaults to home county")}
    ${pickField("manager","Campaign manager",["Generalist","Fundraiser · +$200K, −1 momentum","Organizer · −$150K, +1 momentum"])}
    ${fieldText("message","Core message","Opportunity in every community")}</div>
    <div id=artPreview></div><p>You’ll choose where and when to announce after the midterms.</p>`;
}
function brandData(){
  return {slogan:valueText("slogan","A future we share"),nickname:valueText("nickname"),color:colorsBrand[$("#brandColor").selectedIndex],mark:marks[$("#mark").selectedIndex],hq:valueText("hqCity",selectedText("town")),manager:selectedText("manager").split(" ·")[0],message:valueText("message","Opportunity in every community")};
}
function signName(name){
  const parts=String(name||"").trim().split(/\s+/);
  while(parts.length>1 && /^(jr\.?|sr\.?|ii|iii|iv|v)$/i.test(parts.at(-1)))parts.pop();
  return parts.at(-1)||name;
}
function campaignArt(name,look,age,b,year,office="President"){
  return `<div class=artPair style="--brand:${b.color}"><section class=yard><small>${b.mark} &nbsp; FOR ${office.toUpperCase()} &nbsp; ${b.mark}</small><strong>${signName(name)}</strong><b>${b.slogan}</b></section>
    <section class=poster>${portrait(name,age,look,true)}<div><small>${b.mark} &nbsp; ${year}</small><strong>${name}</strong><b>${b.message}</b></div></section></div>`;
}
function publicBio(d){
  if(!d)return "";
  const b=d.brand;
  return `${lifeMap(d.life)}<h3>${b.nickname||"Campaign identity"} · ${b.slogan}</h3><p>${b.message} · HQ in ${b.hq} · ${b.manager} manager</p>
    <p>${[d.birthplace,d.school,d.degree,d.occupation,d.service,d.family,d.speaking].filter(Boolean).join(" · ")}</p>${join(d.records.map(r=>"<p><b>"+resumes[r.job][0]+"</b> · "+r.fields.map(x=>x.join(" · ")).join(" / ")+" · "+strategies[r.strategy]+"</p>"))}`;
}

function pathMatch(path){
  const jobs=new Set(path.map(x=>x[0]));
  const matches=presidents.map(([,name,year,record])=>{
    const common=record.filter(([j])=>jobs.has(j));
    return {name,year,common,score:common.length/(jobs.size+record.length-common.length)};
  }).sort((a,b)=>b.score-a.score);
  const best=matches[0];
  return best.score ? `<p><b>Closest career example · ${best.name} (${best.year})</b><br>Shared roles · ${best.common.map(([j])=>resumes[j][0]).join(", ")}. Based on role overlap among the example candidates.</p>` : "<p>No matching roles in the sample careers yet.</p>";
}
function readiness(plan,funds,d){
  const path=d.records.map(r=>[r.job,r.years]), t=careerTraits(path);
  if (!t)return "<p>Choose your first role to see a candidate assessment.</p>";
  const ratings=selections(".rating"), senior=path.some(([j])=>[0,1,6,7].includes(j));
  const reach=localProfile(plan)?mayorTier(plan.mayor.population)[1]:1;
  const rate=n=>Math.round(clamp(n,0,100));
  const person = typeof personData === "function" ? personData() : null;
  const famRel = typeof familyRelatability === "function" ? familyRelatability(person, runYear()) : 0;
  const spConn = person?.partner?.connections ?? 0;
  const spMed = person?.partner?.media ?? 1;
  const recognition=rate((20+t.experience*.55+20*senior+5*ratings[5])*reach);
  const scores=[
    recognition,
    t.experience,
    rate(funds/(100*eraScale(runYear()))+ratings[3]*12+(spConn>=2?6:0)),
    rate(15+t.experience*.5+ratings[7]*10+senior*15+(spConn===3?10:spConn===2?5:0)),
    rate(t.authenticity+5*ratings[4]-5+famRel),
    rate(30+ratings[5]*15+d.speech*12+2*d.momentum+(person?.partner?(spMed===2?8:spMed===0?-3:2):0)),
  ];
  scores.push(rate((sum(scores,x=>x)/6-t.baggage*.12)*Math.sqrt(reach)));
  const labels=["Name recognition","Experience","Fundraising","Party support","Grassroots appeal","Media appeal","Electability"];
  const suggestions=["Add a statewide or federal office to raise your profile.","Build a longer record in office.","Review donor options or hire a fundraiser.","Build connections in Settings or take a senior role.","Consider community organizing or a shorter Washington career.","Choose more speaking experience or invest in media skills."];
  const rank=scores.slice(0,6).map((v,i)=>i).sort((a,b)=>scores[b]-scores[a]);
  const warning=localProfile(plan)?mayorTier(plan.mayor.population)[0]:scores[6]<35?"Steep climb":scores[6]<55?"Competitive":"Strong position";
  return `<h2>Candidate assessment · ${warning}</h2><div class=scoreGrid>${join(scores.map((v,i)=>`<label>${labels[i]} <b>${v}/100</b><meter min=0 max=100 value="${v}"></meter></label>`))}</div>
    <p>Planning estimates on a 100-point scale. Polling and election results depend on your opponents and the map.</p>
    <p><b>Strength · ${labels[rank[0]]}</b> &nbsp; <b>Weakest area · ${labels[rank[5]]}</b><br>${suggestions[rank[5]]}</p>${pathMatch(path)}`;
}
// Simulate in memory with the same seed as launch. Restore the saved campaign and its map.
function forecastDraft(args){
  const prior={g,stateIndex,county,zoom,layer,rounds};
  try{
    initializeCampaign(...structuredClone(args));
    if(g.stage)return {cash:g.cash,label:g.localOffice+" support",poll:career(true),region:states[g.origin].name};
    if(!general())matchupPoll();
    const pollShare=nationwide().q;
    const ranked=states.map(s=>({name:s.name,q:poll(s).q})).sort((a,b)=>b.q-a.q);
    return {cash:g.cash,label:general()?"National vote":"National primary poll",poll:pollShare,region:ranked[0].name,weak:ranked.at(-1).name};
  } finally {
    ({g,stateIndex,county,zoom,layer,rounds}=prior);
    if(g.people)world();
  }
}
// Review step: label every fact so the summary reads in plain words, not a bare list of picks.
function reviewFacts(rows){
  return `<p>${rows.filter(([,v])=>v).map(([k,v])=>`${k}: <b>${v}</b>`).join("<br>")}</p>`;
}
function reviewBio(d){
  if(!d)return "";
  const b=d.brand;
  return `<h3>${b.nickname||"Campaign identity"} · ${b.slogan}</h3>${reviewFacts([["Message",b.message],["Headquarters",b.hq],["Campaign manager",b.manager]])}
    <h3>Life before politics</h3>${lifeMap(d.life)}${reviewFacts([["Born in",d.birthplace],["School",d.school],["Studied",d.degree],["Worked as",d.occupation],["Military",d.service],["Family money",d.family],["Speaking",d.speaking]])}
    ${join(d.records.map(r=>`<h3>${resumes[r.job][0]}</h3>`+reviewFacts([...r.fields,["Strategy",strategies[r.strategy].split(" · ")[0]]])))}`;
}
function reviewDraft(){
  const args=draftChoices(), cfg=args.at(-1), d=cfg.dossier, forecast=forecastDraft(args);
  return `${campaignArt(cfg.name,cfg.look,cfg.firstAge,d.brand,cfg.year-(args[5]?8:0),args[5]?cfg.localOffice:"President")}
    <h2>${cfg.name} · Age ${cfg.firstAge} · ${selectedText("party")} · ${selectedText("origin")}</h2>
    <div class=forecast><div>Opening cash<b>${money(forecast.cash)}</b></div><div>${forecast.label}<b>${pct(forecast.poll)}</b></div>
      <div>${forecast.weak?"Strongest state":"Home state"}<b>${forecast.region}</b></div>${forecast.weak?"<div>Weakest state<b>"+forecast.weak+"</b></div>":""}</div>
    ${reviewFacts([["Standing",selectedText("standing")],["Views",selectedText("ideology")],["Education",selectedText("education")],["Before politics",selectedText("background")],["Signature issues",issuePicks.map(sideName).join(", ")||"Balanced"]])}
    <h3>Money choices</h3>${reviewFacts(cfg.launchPlan.money.map((v,i)=>[moneyPolicies[i].title,moneyPolicies[i].options[v][1]]))}
    ${reviewBio(d)}${homeLife(cfg.person,cfg.firstAge,cfg.look,cfg.year-cfg.age+cfg.firstAge)}${readiness(cfg.launchPlan,forecast.cash,d)}
    <div class=tools>${join(steps.slice(0,6).map((step,i)=>button("Edit "+step,"setupPage("+i+")")))}</div>`;
}
function refreshBuilder(funds){
  const d=dossierData();
  if(setupStep===2)roleEditor();
  const warning=validatePath();
  $("#termNote").innerHTML=warning?warning+" "+button("Align terms","alignDates()"):"";
  if(warning && setupStep===2){
    $("#announce").disabled=true;
    $("#launchHint").innerHTML=warning+" "+button("Align terms","alignDates()");
  }
  $("#assessment").hidden=![2,3,4,5].includes(setupStep);
  if(!$("#assessment").hidden)$("#assessment").innerHTML=readiness(launchPlan(),funds,d);
  if(setupStep===5)$("#artPreview").innerHTML=campaignArt(clean("#who","Alex Carter"),appearance(),+$("#age").value,d.brand,runYear()-($("#branch").hidden?0:8),$("#branch").hidden?"President":$("#local").value);
  if(setupStep===6)$("#reviewBody").innerHTML=reviewDraft();
  const skipBtn=$("#quickReview");
  if(skipBtn){
    const ready=(!$("#branch").hidden || careerPath.length>0) && !warning && $("#age").checkValidity();
    skipBtn.hidden=!(ready && setupStep>=2 && setupStep<=5);
  }
  if(setupStep===0 || setupStep===1)$("#launchSummary").textContent=clean("#who","Alex Carter")+" · "+selectedText("town")+", "+codes[$("#origin").selectedIndex];
}
function randomLook(){
  lookTouched=true;
  document.querySelectorAll(".feature").forEach(el=>el.selectedIndex=Math.floor(Math.random()*el.options.length));
  previewCandidate();
}

function toggleLooks(){
  const open=$("#looks").classList.toggle("all");
  $("#moreLooks").textContent=open?"Fewer appearance options":"More appearance options";
  $("#moreLooks").setAttribute("aria-expanded",open);
}
// Fills in every step at random and opens the review, one click from launch.
function randomCandidate(){
  const roll=n=>Math.floor(Math.random()*n), gender=roll(3);
  route(0);
  $("#gender").selectedIndex=gender;
  $("#who").value=freshName(gender)+" "+anyOf(["Bell","Brooks","Chen","Cole","Diaz","Grant","Hall","Mills","Nguyen","Owens","Reyes","Shah","Stone","Walker"]);
  changeGender();
  randomLookFor(gender).slice(0,8).forEach((v,i)=>{document.querySelectorAll(".feature")[i].selectedIndex=v});
  lookTouched=true;
  randomFamily();
  randomHometown();
  $("#background").selectedIndex=roll(backgrounds.length);
  $("#education").selectedIndex=roll(5);
  randomRoots();
  $("#party").selectedIndex=roll(2);
  $("#ideology").selectedIndex=roll(6);
  platformOptions();
  seedLaneIssues(true);
  // Skip mayors, whose small towns can make a first run impossible, and careers that don't fit the election calendar.
  for(let i=0;i<40;i++){
    randomCareer();
    if(careerPath.length && !careerPath.some(([job])=>job===5) && !validatePath() && $("#age").checkValidity())break;
  }
  if(validatePath())alignDates();
  if(!careerPath.length)return setupPage(2);
  steps.slice(0,6).forEach((_,i)=>visitedSteps.add(i));
  setupPage(6);
}
