// Private objectives never enter the rivals' decision scores.
const ambitions=["Presidency or bust","Vice presidential hopeful","Cabinet hopeful","Kingmaker","Rising star","Issue candidate","Party loyalist"];
// How each goal is met. Goals are a personal target: they earn a check mark and never change odds or rivals.
const ambitionNotes=["Win the White House yourself. Your usual campaign goal.","If you quit the race, join a rival’s ticket and serve as vice president.","If you quit the race, serve in the nominee’s Cabinet.","Quit before the nomination is settled and back the rival who wins it.","Finish with 5 or more visibility from television, speeches and other work for your nominee.","Get a nominee to adopt your top issue as a priority.","Help your party’s nominee win in November."];
const allyOffices=[
 ["Vice president",0,1,7],["Secretary of State",1,6,7],["Secretary of Defense",2,6],
 ["Treasury secretary",9,1],["Attorney general",1,8],["Commerce secretary",9,0],
 ["Transportation secretary",5,0],["Agriculture secretary",0,4],["Education secretary",8,0],
 ["UN ambassador",1,6],["Chief of staff",6,4],["EPA administrator",3,0],["CIA director",2,6]
];
const allyTasks=[
 ["Host a rally","+2 influence · +1 rapport",2,1,0],
 ["Go on television","+3 influence · +2 visibility",3,0,2],
 ["Raise funds","+4 influence",4,0,0],
 ["Defend the candidate","+2 rapport · +4 trust",0,2,0],
 ["Organize at home","+4 points at home in November",0,0,1],
 ["Complete VP vetting","+18 shortlist points",0,0,0],
 ["Maintain your organization","+3 momentum next campaign",0,0,1],
 ["Give convention speech","+4 influence · +3 visibility",4,0,3]
];
function goalField(){
 return '<div class=goalBox><label>Private ambition<select id=ambition oninput="showAmbition()">'+ambitions.map(x=>'<option>'+x+'</option>').join("")+'</select></label><p id=ambitionNote>'+ambitionNotes[0]+'</p><small>A personal target that only you see. It doesn’t change your odds, and you can change it in Campaign HQ.</small></div>';
}
function showAmbition(){
 $("#ambitionNote").textContent=ambitionNotes[$("#ambition").selectedIndex]||"";
}
function canAlly(){
 return !g.stage&&!g.watch&&!g.gov&&!g.ally&&!general()&&!g.convention&&g.role!==3&&(!g.done||g.partyWinner!=null);
}
function allyLink(inModal=false){
 if(!canAlly())return "";
 if(inModal)return button("Join the nominee","talks()");
 return '<div class="allyLink row"><span><b>Private goal</b> · '+ambitions[g.goal||0]+'</span>'+button(g.done?"Join the nominee":"Alliances & withdrawal","talks()")+'</div>';
}
function fitFor(j){
 return allyOffices[j].slice(1).some(k=>g.launchPlan?.career?.some(r=>r[0]===k)||g.dossier?.records?.some(r=>r.job===k))||(j===4&&g.education===4);
}
function leverage(p){
 return Math.round(32+Math.min(30,totals()[0]*60/majority())+clamp(p.relation,-4,6)*6+((p.trust??60)-60)/2-5*Math.abs(p.ideology-g.ideology)+clamp(g.m,-5,8));
}
function availablePartner(i){
 return canAlly()&&(g.done?g.partyWinner===i:g.people[i]?.active);
}
function talks(){
 if(!canAlly())return;
 modal("Private talks",goalField().replace('id=ambition','id=ambition onchange="g.goal=this.selectedIndex;render()"')+
 '<p>'+fmt(totals()[0])+' delegates · '+(g.done?"Your party has chosen its nominee.":"Meet rivals before withdrawing. Praise costs one action. Attacks and policy differences can hurt your chances.")+'</p>'+
 g.people.map((p,i)=>availablePartner(i)?`<hr><h3>${p.name} · ${p.home}</h3><p>${fmt(totals()[i+1])} delegates · Rapport ${p.relation} · Trust ${Math.round(p.trust??60)}/100 · VP interest ${leverage(p)>60?"High":leverage(p)>38?"Moderate":"Low"}</p>
 ${g.done?"":button("Public praise · 1 action","praiseRival("+i+")",g.ap<1||p.praised===g.year+":"+g.t)}
 ${button("Discuss endorsement","meeting("+i+")")}`:"").join("")+button("Leave talks","dialog.close()"));
 $("#ambition").selectedIndex=g.goal||0;
 showAmbition();
}
function praiseRival(i){
 const p=g.people[i];
 if(!availablePartner(i)||g.done||g.ap<1||p.praised===g.year+":"+g.t)return;
 clearToast(true);g.ap--;p.praised=g.year+":"+g.t;p.relation++;p.trust=Math.min(100,(p.trust??60)+4);
 p.record.push(g.year+" · Praised publicly by "+g.name);render();talks();
}
function meeting(i,ask=-1){
 if(!availablePartner(i))return;
 const p=g.people[i], strength=leverage(p);
 const requests=[...allyOffices.map(([name],j)=>name+(fitFor(j)?" · experience match":"")),"Convention speech","Adopt "+issues[g.signatures?.[0]?.issue??0][0]+" as a priority","Unconditional endorsement"];
 let reply="";
 if(ask>=0){
  const need=ask===15?-Infinity:ask>=13?28:ask===0?60:48;
  const margin=strength+(fitForSafe(ask)?10:0)-need;
  const offer=margin>=0?ask:margin>=-18?13:15;
  reply='<article class=pad><b>'+(offer===ask?"Accepted":offer===13?"Counteroffer":"Request declined")+'</b><p>'+requests[offer]+'. '+(offer<13?"You have a private assurance of consideration. Selection is uncertain.":"")+'</p>'+
  button(g.done?"Join "+p.name:"Withdraw and endorse "+p.name,"joinAlly("+i+","+offer+")")+"</article>";
 }
 modal("Meet "+p.name,`<p>${fmt(totals()[0])} delegates · Negotiating strength ${strength}. Your endorsement helps, but the nominee can pass you over.</p>
 <label class=askField>Request<select id=ask>${requests.map((x,j)=>'<option '+(ask===j?"selected":"")+'>'+x+'</option>').join("")}</select></label>
 ${button("Ask privately","meeting("+i+",document.querySelector('#ask').selectedIndex)")}${reply}
 ${button("Back to rivals","talks()")}${button(g.done?"Leave":"Stay in the race","dialog.close()")}`);
}
function fitForSafe(j){return j<13&&fitFor(j)}
function allyNote(msg){
 g.ally.log.unshift(msg);g.history.push(g.year+" · "+msg);
}
function joinAlly(i,offer){
 if(!availablePartner(i))return;
 dialog.close();clearToast(true);pause();
 const p=g.people[i];
 g.ally={i,offer,phase:"primary",log:[],used:[],impact:0,fame:0,late:g.done,turns:g.done?1:2};
 g.failedBid=true;g.opening=false;
 p.relation+=offer===15?2:1;
 p.record.push(g.year+" · Endorsed by "+g.name);
 allyNote((g.done?"Joined ":"Withdrew and endorsed ")+p.name);
 if(offer===14){p.signature=g.signatures?.[0]?.issue??0;g.ally.impact+=2;}
 if(offer===14)allyNote(p.name+" adopts "+issues[g.signatures?.[0]?.issue??0][0]+" as a platform priority.");
 g.done=false;render();
}
function allyMove(k){
 const a=g.ally,t=allyTasks[k];
 if(!a||!t||!["primary","fall"].includes(a.phase)||a.used.includes(k)||!a.turns||(k===5&&a.phase!=="primary")||(k===7&&a.phase!=="fall"))return;
 const p=g.people[a.i];
 a.turns--;a.used.push(k);a.impact+=t[2]+(k===7&&a.offer===13?3:0);p.relation+=t[3];a.fame+=t[4];
 if(k===3)p.trust=Math.min(100,(p.trust??60)+4);
 allyNote(t[0]+" · "+t[1]);
 if(!a.turns){
  if(a.phase==="primary")allyConvention();
  else allyElection();
 }
 render();
}
function allyConvention(){
 const a=g.ally, votes=totals(), left=Math.max(0,poolSize()-sum(votes,x=>x));
 const field=g.people.map((p,i)=>({i,p,weight:p.power*(i===a.i?1.08+a.impact*.04:1)*(.85+.3*Math.random())})).filter(x=>x.p.active||x.i===a.i);
 const total=sum(field,x=>x.weight);
 for(const x of field)x.score=votes[x.i+1]+left*x.weight/total+(x.i===a.i?votes[0]*.7:0);
 const winner=a.late?a.i:field.sort((x,y)=>y.score-x.score)[0].i;
 if(winner!==a.i){
  allyNote(g.people[a.i].name+" lost the nomination. "+g.people[winner].name+" invites you to join the ticket’s campaign.");
  a.next=winner;a.phase="switch";return;
 }
 if(!a.late)award("kingmaker");
 shortlist();
}
function shortlist(){
 const a=g.ally,p=g.people[a.i];
 a.phase="shortlist";
 if(!a.late)allyNote(p.name+" won the nomination.");
 const home=states[g.origin];
 const score=clamp(leverage(p)+(a.offer===0?20:0)+(a.used.includes(5)?18:0)+(fitFor(0)?12:0)+a.fame+clamp(g.debateScore||0,-8,8)-Math.min(15,(careerTraits(g.launchPlan?.career)?.baggage||0)/5)+(home.code===p.home?-24:Math.min(10,home.ev/2))+4*Math.abs(g.ideology-p.ideology),5,130);
 const list=[{name:g.name,w:score**3,you:true},...g.people.filter((q,i)=>i!==a.i&&i!==5).map(q=>({name:q.name,w:(40+q.power*20+(q.home!==p.home?10:0))**3})).sort((x,y)=>y.w-x.w).slice(0,3)];
 const total=sum(list,x=>x.w);
 a.list=list.map(x=>({...x,chance:x.w/total})).sort((x,y)=>y.w-x.w);
}
function allyElection(){
 const a=g.ally,p=g.people[a.i],swing=(Math.random()-.5)*.08+(a.impact-6)*.002+(a.vp ? .004 : 0);
 let ev=0,pop=0,n=0;
 a.map=states.map((s,i)=>{
  const size=sum(s.cs,c=>c.n),d=sum(s.cs,c=>c.n*c.d)/size;
  const q=clamp((g.p?1-d:d)+swing+(s.code===p.home ? .035 : 0)+(i===g.origin?(a.used.includes(4) ? .04 : 0)+(a.vp ? .025 : 0):0)+(Math.random()-.5)*.04,0,1);
  ev+=g.settings[7]===2?Math.round(s.ev*q):q>.5?s.ev:0;
  pop+=size*q;n+=size;return q;
 });
 a.won=g.settings[7]===1?pop/n>.5:ev>=270;
 setPresident(a.won?g.p:1-g.p);
 allyNote(p.name+(a.won?" won":" lost")+" · "+ev+" electoral votes · "+pct(pop/n)+" popular vote · "+homeResult(a));
 g.archive.push({year:g.year,kind:"Ally · "+p.name,votes:a.map});
 if(!a.won){a.phase="end";return}
 if(a.reelect){
  if(a.vp){appoint(0);return}
  a.job=a.record>=4?1:a.post;
  a.phase="offer";allyNote("Invited to serve a second term as "+allyOffices[a.job][0]);return;
 }
 if(a.vp){appoint(0);return}
 const jobs=allyOffices.map((_,j)=>j).slice(1).map(j=>({j,s:leverage(p)+a.impact+(fitFor(j)?23:0)+(j===a.offer?30:0)+Math.random()*35})).sort((x,y)=>y.s-x.s);
 a.job=jobs[0].s>=78?jobs[0].j:null;
 a.phase=a.job?"offer":"end";
 if(a.offer>0&&a.offer<13&&a.offer!==a.job)betrayed();
 else if(!a.job)allyNote("No administration offer arrived.");
}
function homeResult(a){return states[g.origin].name+" "+pct(a.map[g.origin])}
function betrayed(){
 const a=g.ally;a.after=a.phase;a.phase="snub";
 award("passed");allyNote("Passed over for "+allyOffices[a.offer][0]+" despite private assurances.");
}
function appoint(j){
 const a=g.ally;
 a.post=j;a.phase="service";a.year=1;a.record=0;
 allyNote("Took office as "+allyOffices[j][0]+" under "+g.people[a.i].name);
 award(j?"cabinetAlly":"second");
 if(j&&(g.launchPlan?.career?.some(r=>r[0]===5)||g.dossier?.records?.some(r=>r.job===5)))award("cityHall");
}
function allyChoice(action){
 const a=g.ally;
 if(!a)return;
 const p=g.people[a.i];
 switch(a.phase){
 case "switch":
  if(action==="leave"){a.phase="end";break}
  a.i=a.next;a.offer=15;a.impact=0;a.used=a.used.filter(x=>x!==5);
  allyNote("Joined "+g.people[a.i].name+" without conditions.");shortlist();break;
 case "shortlist":{
  let draw=Math.random();
  const pick=a.list.find(x=>(draw-=x.chance)<=0)||a.list.at(-1);
  a.phase=pick.you?"vp":"fall";a.turns=3;
  allyNote(pick.you?"You received a running mate offer.":pick.name+" was selected for vice president.");
  if(!pick.you&&a.offer===0)betrayed();
  break;
 }
 case "vp":
  a.vp=action==="yes";a.phase="fall";
  allyNote(a.vp?"Accepted the running mate offer.":"Declined VP consideration. You can still serve in the Cabinet.");break;
 case "snub":
  if(action==="yes"){p.relation++;a.phase=a.after;allyNote("Stayed loyal to "+p.name);}
  else{
   p.relation-=4;p.trust=Math.max(0,(p.trust??60)-16);a.phase="end";
   p.record.push(g.year+" · Public split with "+g.name);
   allyNote("Challenged "+p.name+" publicly. Relations deteriorated.");
  }break;
 case "offer":
  if(action==="yes"){
   if(a.job===10)appoint(a.job);
   else{a.phase="senate";a.support=Math.round(35+Math.random()*20+(fitFor(a.job)?6:0)+Math.min(5,p.relation));}
  }else{a.phase="end";allyNote("Declined "+allyOffices[a.job][0]);}
  break;
 case "senate":{
  const count=a.support+(action==="yes"?4:0);
  allyNote("Senate confirmation · "+count+"–"+(100-count));
  if(action==="yes"){p.relation--;a.fame=Math.max(0,a.fame-2)}
  if(count>=51)appoint(a.job);else a.phase="end";
  break;
 }
 case "service":{
  const policy=action==="yes",ok=!policy||Math.random()<.65;
  a.record+=policy?(ok?2:-1):1;
  if(!policy)p.relation++;
  allyNote((g.year+a.year)+" · "+(policy?(ok?"Delivered a policy initiative":"Initiative stalled in Congress"):"Built support for the administration"));
  if(a.post===0&&Math.random()<.02){
   award("heartbeat");award("longGame");g.won=true;g.done=true;
   allyNote("Succeeded the resigning president in "+(g.year+a.year));
   const year=a.year;g.ally=null;g.partyWinner=null;inaugurate(year);return;
  }
  if(++a.year>4)a.phase="end";break;
 }
 case "end":{
  if(action==="reelect"&&a.year===5&&!a.reelect){
   a.reelect=true;a.phase="fall";a.used=a.used.filter(k=>k===6);a.turns=3;
   a.impact=Math.max(0,a.record);a.offer=15;a.year=0;
   g.year+=4;g.age+=4;
   g.people.forEach((q,idx)=>{
    q.age+=4;
    if(idx===a.i||q.age<76)return;
    const retired=q.name;
    g.people[idx]={active:q.active,power:q.power,record:[],relation:0,trust:60};
    fieldStart(idx);
    g.history.push(g.year+" · "+retired+" retired. "+g.people[idx].name+" entered the field.");
   });
   g.primary={};g.delegateCounts=null;world();
   allyNote("Joined "+p.name+" for reelection.");break;
  }
  const bonus=allyBonus(a);
  allyNote(action==="leave"?"Returned to private life.":"Preparing another campaign with "+bonus+" momentum.");
  if(action==="leave"){a.phase="retired";break}
  const archived=!!a.map;
  g.ally=null;g.partyWinner=null;cycle(bonus,archived);return;
 }
 default:return;
 }
 render();
}
function allyBonus(a){
 return Math.min(12,Math.floor(a.fame/2)+(a.used.includes(6)?3:0)+(a.post!=null?4+a.record:0));
}
function allyPage(){
 const a=g.ally,p=g.people[a.i],pick=(label,id="yes")=>button(label,"allyChoice('"+id+"')");
 let title="",body="";
 switch(a.phase){
 case "primary":case "fall":{
  const fall=a.phase==="fall";
  title=fall?(a.vp?"On the ticket":"General election"):a.late?"Pre-convention transition":"Path to the convention";
  body='<p>'+a.turns+' action'+(a.turns===1?'':'s')+' left · '+(fall?"Influence shifts the national vote. Home organizing affects your state.":a.late?"The nomination is settled. Build rapport or complete vetting before the VP shortlist.":"Influence helps win remaining delegates. Vetting improves your VP chances.")+'</p><div class=allyTasks>'+
  allyTasks.map(([name,effect],k)=>a.used.includes(k)||(fall?k===5:k===7)?"":button("<b>"+name+"</b><br><small>"+(k===7&&a.offer===13?"+7 influence · +3 visibility (negotiated slot)":effect)+"</small>","allyMove("+k+")")).join("")+"</div>";break;
 }
 case "switch":title="A new nominee";body=pick("Back "+g.people[a.next].name)+pick("Stand aside","leave");break;
 case "shortlist":title="Vice presidential shortlist";
  body='<p>Simulated selection odds weigh rapport, vetting, experience, home state, debate record and political risk.</p>'+a.list.map(x=>'<div class="row line"><b>'+x.name+(x.you?" · You":"")+'</b><meter max="1" value="'+x.chance+'"></meter>'+pct(x.chance)+'</div>').join("")+pick("Hear the decision");break;
 case "vp":title="Join the ticket?";body=pick("Accept")+pick("Decline and campaign as an ally","no");break;
 case "snub":title="Passed over";body=pick("Remain an ally")+pick("Publicly break with the nominee","no");break;
 case "offer":title="Offer · "+allyOffices[a.job][0];body=pick(a.job===10?"Take office":"Accept nomination")+pick("Decline","no");break;
 case "senate":title="Senate confirmation";body="<p>"+a.support+" votes pledged · 51 needed</p>"+pick("Lobby senators · +4 votes, −1 rapport, −2 visibility")+pick("Call the vote","no");break;
 case "service":title=(g.year+a.year)+" · "+allyOffices[a.post][0];body="<p>Record "+a.record+" · Your work carries into your next presidential bid.</p>"+pick("Lead a policy initiative · 65% chance of +2, otherwise −1")+pick("Campaign for the administration · +1 record and rapport","no");break;
 case "end":title="Your next chapter";body=(a.year===5&&!a.reelect?pick("Help the president seek reelection","reelect"):"")+pick("Run in "+(g.year+4)+" · "+allyBonus(a)+" momentum")+pick("Retire","leave");break;
 case "retired":title="Retired";body=button("Main menu","mainMenu()");break;
 }
 const achieved=[false,a.post===0,a.post>0,!a.late&&!!a.list&&a.next==null,a.fame>=5,a.offer===14||a.log.some(x=>x.includes("platform priority")),a.won][g.goal||0];
 $("main").innerHTML=`<div class=hero><div class=label>${g.year} · ${g.partyLabel} · Ally of ${p.name}</div><h1>${title}</h1></div>
 <article class="pad allyPage"><div class=row>${playerPortrait()}<div><h2>${g.name}</h2><b>${ambitions[g.goal||0]}${achieved?" ✓":""}</b><p>Rapport ${p.relation} · Influence ${a.impact} · Visibility ${a.fame}</p></div></div>
 <div class=allyCols><div><p class=allyLink>${a.log[0]}</p>${body}</div>
 <div><h3>Political record</h3>${a.log.slice(1).map(x=>"<p>"+x+"</p>").join("")}
 ${button("Saves & honors","savesDesk()")}${button("History","historyBook()")}${button("Main menu","mainMenu()")}</div></div></article>`;
}
