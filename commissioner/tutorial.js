// The practice league never reaches the save or resume handlers.
function tutorial(league,world){
 const dialog=document.querySelector('#practice');
 const g=makeGame(league,world);
 const s=g.start(league.extra?8:7,true);
 s.inbox=s.inbox.filter(item=>item.scenario);
 const decision=g.describe(s,s.inbox[0]);
 const bid=g.bidders(s)[0];
 const stats=()=>`<div class="practiceStats">${[['Popularity',s.pop],['Owner support',s.sup],['League fund',M(s.fund)]].map(([label,value])=>`<div>${label}<strong>${typeof value==='number'?Math.round(value):value}</strong></div>`).join('')}</div>`;
 function step(n,title,body){
  dialog.innerHTML=`<div class="practiceTop"><span class="kicker">${league.name} practice · ${n} of 4</span><button data-exit>Exit tutorial</button></div>
   <progress max="4" value="${n}" aria-label="Tutorial progress"></progress>
   <h2 id="lesson" tabindex="-1">${title}</h2>${stats()}${body}
   <p class="sm mut">Practice only · Your saves are untouched.</p>`;
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
  dialog.querySelector('h2').focus({preventScroll:true});
 }
 function start(){
  step(1,'Make a decision',`<p>Your job is to keep fans interested and clubs healthy. Finish a term below 12 owner support and you lose the job.</p>
   <div class="lesson"><h3>${esc(decision.title)}</h3><p>${esc(decision.text)}</p>
   <div class="opts">${decision.opts.map((o,i)=>`<button data-choice="${i}">${esc(o.t)}<span class="fx">${fxText(o.fx)}</span></button>`).join('')}</div></div>
   <p>Pick one option. The numbers show how it changes your league.</p>`);
 }
 dialog.onclick=e=>{
  const button=e.target.closest('button');
  if(!button)return;
  const d=button.dataset;
  if('exit' in d){dialog.close();return}
  if('retry' in d){tutorial(league,world);return}
  if('choice' in d){
   const result=g.choose(s,0,+d.choice);
   step(2,'Consider an expansion bid',`<p>${esc(result.say)} <strong>${fxText(decision.opts[+d.choice].fx)}</strong></p>
    <p>Dashed circles on the map mark cities seeking teams. You can expand or pass. A fee boosts your fund, but the owners have to share revenue with another club.</p>
    <div class="lesson"><h3>${esc(bid.name)}</h3><div class="opts"><button data-award>Give ${esc(bid.c)} a team<span class="fx">+${M(bid.fee)} · Owners −${g.expandCost(s)}</span></button><button data-pass>Keep the league at ${g.teams(s).length} teams</button></div></div>`);
  }else if('award' in d||'pass' in d){
   const club='award' in d&&g.expand(s,bid.c);
   step(3,'Play your first term',`<p>${club?esc(club.name)+' joined the league.':'You kept the existing lineup.'} You now have ${g.teams(s).length} teams.</p>
    <p>Once you answer every required decision, the bottom button changes to Play. You can still spend the league fund or save it for a future crisis.</p>
    <button class="go" data-sim>Play ${g.slab(s.season)} to ${g.slab(g.endOf(s))}</button>`);
  }else if('sim' in d){
   g.play(s);
   step(4,'Read your season report',`<p>League income added ${M(s.report.income)}. Results and club finances also changed fan popularity and owner support.</p>
    <div class="lesson"><h3>Champions</h3>${s.report.champs.map(c=>`<div class="winner"><span>${g.slab(c.y)}</span><b>${esc(c.n)}</b></div>`).join('')}</div>
    <p>Repeat each term. Your final score rewards market reach, popularity, financial health and loyalty to cities. Check the history tabs to see how your decisions played out.</p>
    <div class="row"><button class="go" data-exit>Finish tutorial</button><button data-retry>Try again</button></div>`);
  }
 };
 start();
}
