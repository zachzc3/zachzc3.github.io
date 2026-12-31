// Settings apply to new games only. The first slot retains the original storage keys.
let slot=1,opening=1950,layer='Clubs',settings={hard:false,charter:'open',challenge:'none'};
try{slot=[2,3].includes(+localStorage.commissionerSlot)?+localStorage.commissionerSlot:1}catch{}
function careerOptions(){
 const select=(id,label,value,options)=>`<label>${label}<select id="${id}">${Object.entries(options).map(([k,v])=>`<option value="${k}" ${String(value)===k?'selected':''}>${v}</option>`).join('')}</select></label>`;
 return `<div class="career-options">
 ${founder?'':select('opening','Opening year',opening,{1950:1950,1966:1966,1967:1967,1970:1970,1994:1994,2004:2004,1985:1985,2000:2000,2010:2010})}
 ${select('hard','Difficulty',+settings.hard,{0:'Standard',1:'Hard · $18M start, rising costs, tougher owner demands, support ≥22'})}
 <label><input type="checkbox" id="international" ${settings.international?'checked':''}> International bids from 1985 · London and Mexico City (inset markers, estimated populations, travel penalty)</label>
 ${select('charter' ,'Constitution',settings.charter,{open:'Open rules',cap:'Salary cap · better finances, −5 popularity',share:'Revenue sharing · smaller market gap, −6 support'})}
 ${settings.assignment?'':select('challenge','Career goal',settings.challenge,{none:'Free play',home:'Keep all original clubs at home',...(!sandbox&&!founder&&G.L.rival&&G.L.rival.close>=G.L.first?{independent:'Avoid a rival merger'}:{})})}
 </div>`;
}
function mission(){
 const c=S.settings?.challenge;
 if(!c||c==='none')return '';
 return (c==='home'?'Keep original clubs home':'Avoid merger')+' · '+((c==='home'?S.failedHome:S.failedMerger)?'Failed':S.phase==='end'?(S.fired?'Incomplete':'Complete'):'In progress');
}
function demandLine(){
 const d=S.phase==='end'?null:G.demandText(S);
 if(!d)return '';
 return `<p class="demand"><b>Owners’ demand for ${d.due}:</b> ${esc(d.what)} · now ${esc(d.now)}${d.met?' ✓':''}${d.warned?` · <b>Final warning: miss it with support under ${d.floor} and you’re out</b>`:''}</p>`;
}
function briefing(){
 const open=S.inbox.map((it,i)=>({it,i})).filter(x=>!x.it.done);
 const first=!S.term&&open.length===S.inbox.length&&open.length;
 const next=open.find(x=>x.it.e&&x.it.e===assignments[S.settings?.assignment]?.[4])||open.find(x=>x.it.k==='broke')||open.find(x=>x.it.k==='rival')||open[0];
 const crisis=next?.it.k==='broke',n=open.filter(x=>x.it.k==='broke').length;
 const title=next?G.describe(S,next.it).title:'All decisions settled';
 const extra=!S.tvDeal&&G.cal(S.season)>=1927?'<button data-station="tv">Review broadcast offers</button>':'';
 return `<section class="brief">
 <div>${first?`<small>YOUR FIRST DAY · ${G.teams(S).length} CLUBS · ${M(S.fund)} AVAILABLE</small><p>Start with this decision. You can explore the office after you answer.</p>`:`<small>${crisis?'URGENT':'COMMISSIONER’S BRIEFING'} · ${open.length} REQUIRED · $${S.fund}M AVAILABLE</small>`}
 <h2>${esc(title)}</h2>
 ${S.sup<35?`<p>Confidence vote at term end · Keep support at ${S.settings?.hard?22:12} or higher.</p>`:''}
 ${crisis?`<p>${n} ${n===1?'club needs':'clubs need'} help. A bailout buys time. Owners will review the recovery.</p>`:''}
 ${first?'':demandLine()}
 ${assignmentStatus()?`<p>${esc(assignmentStatus())}</p>`:''}
 ${mission()?`<p>${mission()}</p>`:''}
 ${S.report?.news?.length?`<button data-station="press">${esc(S.report.news[0])} →</button>`:''}
 </div><div><button class="go" ${next?'data-next="'+next.i+'"':'data-play'}>${next?(crisis?'Decide '+esc(S.teams[next.it.t].city)+'’s future':'Review decision'):'Play '+G.slab(S.season)} →</button>
 <details><summary>Optional business</summary>${extra}<button data-station="map">Explore bids (${G.bidders(S).length})</button><button data-station="phone">Lobby owners</button><button data-legacy>Legacy card</button></details></div></section>`;
}
function ownerCard(t,live){
 const o=G.owner(t);
 return `<div class="owner-file"><b>${o.role} · Trust ${o.trust>0?'+':''}${o.trust}/5</b>
 <p>Priority · ${o.goal}. Lobbying also influences other ${o.role} owners. ${esc(t.memory||'No history together yet.')}</p>
 ${t.promise!=null?'Venue promise outstanding. Build by the next review in '+G.slab(t.promise+(S.cal?1:G.len(S)-1))+'.':live&&S.season-t.arena>=8&&t.pledged==null?`<button data-pledge="${t.id}">Promise a new venue · trust +1 now, −4 if broken</button>`:''}
 ${t.review!=null?'<p>Bailout review pending · finances of 40 or higher earn +2 owner support. Otherwise −2.</p>':''}</div>`;
}
function leagueAtlas(p){
 const layers={'Finances':t=>t.health,'Fans':t=>t.fans,'Population':t=>G.pop(t.city,S.season)*10,
 'Venue age':t=>100-(S.season-t.arena)*3,'TV potential':t=>Math.min(100,G.pop(t.city,S.season)*10)*t.fans/100,
 'Rivalries':t=>G.rivalries(S).find(r=>r.a===t||r.b===t)?.v||0};
 if(!p.now||mapMode!=='yours')return '';
 const fn=layers[layer];
 if(layer==='Expansion')p.pins=G.bidders(S).map(b=>({city:b.c,name:b.c+' · $'+b.fee+'M · '+G.stars5(b.m)+' stars',c1:b.m>=1?'#086756':b.m>=0?'#f7b84c':'#af3044'}));
 if(fn) p.pins=p.pins.map(t=>{
  if(t.rival)return t;
  const n=fn(t),value=layer==='Population'?(n/10).toFixed(2)+'M':layer==='Venue age'?Math.max(0,S.season-t.arena)+' yrs':Math.round(n);
  return {...t,c1:n>=65?'#086756':n>=35?'#f7b84c':'#af3044',name:t.name+' · '+layer+' '+value};
 });
 return `<div class="mapctl">${['Clubs','Expansion',...Object.keys(layers)].map(k=>`<button data-layer="${k}" aria-pressed="${layer===k}">${k}</button>`).join('')}</div>
 ${layer==='Expansion'?'<p class="sm">Bids only · Green strong, gold moderate, red risky. Select a city to negotiate.</p>':''}
 ${fn?`<p class="sm">● Red low · Gold medium · Green high. ${({'Population':'Thresholds at 3.5M and 6.5M.','Venue age':'Green means newer.','TV potential':'Estimate based on population and fan support.','Rivalries':'Strongest rivalry per club.'})[layer]||'Thresholds at 35 and 65.'}</p>`:''}`;
}
function legacy(){
 const v=G.verdict(S),T=G.teams(S).sort((a,b)=>(b.trust||0)-(a.trust||0));
 const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=900;
 const c=canvas.getContext('2d');
 c.fillStyle='#10243c';c.fillRect(0,0,1200,900);
 const line=(t,y,size=34,color='#fff')=>{c.fillStyle=color;c.font='bold '+size+'px sans-serif';c.fillText(t,72,y,1050)};
 line('THE COMMISSIONER   /   '+G.L.name+'    •    '+G.cal(G.L.first)+' — '+Math.max(G.cal(G.L.first),v.y),94,32,'#ffcd7f');
 line(v.title,206,64);line(v.score+' / 100     •     '+T.length+' clubs     •     '+v.orig+' originals at home',290);
 line(founder?'Charter · 8 clubs':'Historical league · '+v.realN+' clubs',356);
 line(S.moves+' moves     •     '+v.champs+' different champions',422);
 line('Strongest ally   '+(T[0]?.trust>0?T[0].name:'Undecided'),527);
 line('Toughest critic   '+(T.at(-1)?.trust<0?T.at(-1).name:'Undecided'),592);
 line(S.log.filter(l=>['save','move','fold','rival','add'].includes(l.kind)).at(-1)?.text||'Opening day',700,30,'#ffcd7f');
 line(mission()||'zachzc3.github.io/commissioner',810,28);
 const a=document.createElement('a');a.href=canvas.toDataURL();a.download=G.L.name+'-legacy.png';a.click();
}
