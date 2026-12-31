// Historical assignments use the same events and outcomes as a full career.
const assignments = {
 rescue:['nba',1950,'Save the NBA','Finish year one without a club folding.'],
 aba:['nba',1967,'Face the ABA','Keep the NBA independent through 1976.'],
 afl:['nfl',1966,'Unite pro football','Complete a merger with the AFL.'],
 strike:['mlb',1994,'Save the World Series','Settle the strike and play the Series.','strike94','saved94'],
 ice:['nhl',2004,'Break the lockout','Keep the 2004–05 season alive.','lock05','saved05']
};
function assignmentPicker(){
 if(founder||sandbox)return '';
 return `<label class="assignment">Historical challenge
 <select id="assignment"><option value="">Free play</option>${Object.entries(assignments).filter(([,a])=>a[0]===G.L.id).map(([id,a])=>`<option value="${id}" ${settings.assignment===id?'selected':''}>${a[1]} · ${a[2]}</option>`).join('')}</select></label>`;
}
function assignmentStatus(){
 const id=S.settings?.assignment,a=assignments[id];
 if(!a)return '';
 let result;
 if(a[4])result=S.flags[a[5]]?true:S.pending[a[4]]?false:null;
 else if(id==='rescue')result=S.log.some(x=>x.kind==='fold'&&x.y===G.L.first)?false:S.term?true:null;
 else if(id==='aba')result=S.failedMerger?false:S.season>1976?true:null;
 else result=S.failedMerger?true:S.flags.rival&&!S.rival?false:null;
 return a[2]+' · '+(result==null?(S.phase==='end'?'Incomplete':a[3]):result?'Complete':'Failed');
}
function seasonsPlayed(){
 return Math.max(0,S.season-G.L.first);
}
function careerFile(){
 const support=S.snaps.slice(1).filter(x=>x.support!=null);

 const counts={};
 for(const x of S.log)counts[x.kind]=(counts[x.kind]||0)+1;
 const stats=[['Seasons played',seasonsPlayed()],['Clubs today',G.teams(S).length],['Bailouts',counts.save],['Clubs folded',counts.fold],['Additions',counts.add],['Relocations',counts.move],['Policy decisions',counts.rule],['Owner support',Math.round(S.sup)+'/100']];
 const events=S.log.filter(x=>['review','save','move','fold','sale','rule','rival','add','tv'].includes(x.kind)).reverse();
 return `<details class="file"><summary>Commissioner’s legacy · ${G.L.name} · ${seasonsPlayed()} seasons</summary>
 <p>${esc(assignmentStatus())}</p><div class="totals">${stats.map(([k,n])=>`<div><b>${n||0}</b>${k}</div>`).join('')}</div>
 ${support.length?`<details><summary>Owner support by term</summary><div class="chronicle">${support.slice().reverse().map(x=>`<div>${G.slab(x.y)} <meter min="0" max="100" value="${x.support}"></meter> ${x.support}/100</div>`).join('')}</div></details>`:''}
 <button data-legacy>Download legacy card</button> <button data-copy>Copy career story</button>
 <h3>Decisions &amp; consequences</h3><div class="chronicle">${events.map(x=>`<p><b>${G.slab(x.y)}</b> · ${esc(x.text)}${x.really?`<br><small>In real life · ${esc(x.really)}</small>`:''}</p>`).join('')||'Your first decision will appear here.'}</div></details>`;
}
function stakes(o,j){
 if(o.off)return '';
 const effect=o.city?'Leave the home market':o.sale?'Reset owner trust · finances +25':j===0?'Finances +34 · recovery review to follow':'Remove this club from the league';
 return `<small class="stakes">${effect}${o.fx?.fund?' · '+M(S.fund+o.fx.fund)+' left':''}</small>`;
}
let roomOpen=false, soundOn=false, audioDesk;
function deskSound(){
 if(!soundOn||!window.AudioContext)return;
 try{
  audioDesk??=new AudioContext();
  const t=audioDesk.currentTime,osc=audioDesk.createOscillator(),gain=audioDesk.createGain();
  osc.frequency.setValueAtTime(480,t);
  osc.frequency.exponentialRampToValueAtTime(80,t+.055);
  gain.gain.setValueAtTime(.045,t);
  gain.gain.exponentialRampToValueAtTime(.0001,t+.06);
  osc.connect(gain).connect(audioDesk.destination);
  osc.start(t);osc.stop(t+.065);
 }catch{}
}
