// Saved answers are stored by position, so add new questions and options at the end.
const QUESTIONS=[
['What weather could you live with?','Hot most of the year','Mild, with a real spring','Proper winters'],
['What work would you want?','Making art or music','Buying and selling','Studying','Building things','Working the land or the sea'],
['You get an afternoon off. Where are you?','Near the water','Somewhere quiet with a book','Wandering the market','Watching a show'],
['What kind of town?','One where everyone knows my family','A port or crossroads, lots of languages','A place that’s growing too fast'],
['How much change can you take?','I’d like next year to look like this one','Some','Turn everything upside down'],
['What’s for dinner?','Rice or noodles','Fresh bread and olive oil','Corn, beans and chili','Meat and something starchy'],
['How far back would you go?','Ancient, before 500','Medieval, 500 to 1450','1450 to 1800','After 1800','I don’t mind'],
['What could you not put up with?','War','Epidemics and bad water','Being stuck in the rank I was born to','Fires, floods and earthquakes','I’d manage']];
const N=QUESTIONS.length, KEY='zc.birthplace.1';
const $=s=>document.querySelector(s), calm=matchMedia('(prefers-reduced-motion:reduce)');
const when=y=>y<0?-y+' BCE':String(y);
const era=y=>y<500?0:y<1450?1:y<1800?2:3;
PLACES.sort((a,b)=>a.year-b.year);

let answers={}, step=0;
try{
  const saved=JSON.parse(localStorage.getItem(KEY));
  QUESTIONS.forEach((q,i)=>{const v=saved?.answers?.['q'+i];if(q.slice(1).some((_,j)=>String(j)===v))answers['q'+i]=v});
  const blank=QUESTIONS.findIndex((_,i)=>answers['q'+i]===undefined), limit=blank<0?N:blank;
  step=Number.isInteger(saved?.step)&&saved.step>=0?Math.min(saved.step,limit):Math.min(limit,N-1);
}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({answers,step,done:step===N}))}catch{}};

// 1 for a fit, .5 for a near fit, 0 for a miss, null if not answered yet
function point(p,i){
  const a=answers['q'+i];
  if(a===undefined)return null;
  if(i===6)return a==='4'||+a===era(p.year)?1:0;
  if(i===7)return a==='4'||+a!==p.hazard?1:0;
  const at=p.fit[i].indexOf(a);
  return at<0?0:at?0.5:1;
}
const score=p=>QUESTIONS.reduce((n,_,i)=>n+(point(p,i)||0),0);
const ranked=()=>PLACES.map(p=>({p,s:score(p)})).sort((a,b)=>b.s-a.s);
const finished=()=>QUESTIONS.every((_,i)=>answers['q'+i]!==undefined);
const fraction=s=>(Math.floor(s)||(s?'':'0'))+(s%1?'½':'');

/* map */
const map=$('#map'), land=$('#land'), dots=$('#dots');
land.firstChild.setAttribute('d',LAND);
dots.innerHTML=PLACES.map(p=>`<a href="#${p.id}" tabindex="-1" data-id="${p.id}"><title>${p.name}, ${when(p.year)}</title><circle class="hit" r="11"/><circle/><text></text></a>`).join('');
const nodes=Object.fromEntries([...dots.children].map(a=>[a.dataset.id,a]));
let view=null, frame=0, focus=null;

function target(){
  const w=map.clientWidth,h=map.clientHeight;
  if(focus){
    const k=Math.min(w/480,h/190);
    return {x:focus.lon*8.5,y:-focus.lat*10,k};
  }
  const k=Math.min(w/2480,h/1010);
  return {x:80,y:-225,k};
}
function paint(v){
  view=v;
  const w=map.clientWidth,h=map.clientHeight;
  land.setAttribute('transform',`translate(${w/2-v.x*v.k} ${h/2-v.y*v.k}) scale(${v.k})`);
  const order=ranked(), any=Object.keys(answers).length>0, best=order[0].s, used=[];
  const top=focus?[focus.id]:any?order.slice(0,3).map(o=>o.p.id):[];
  const list=focus?[{p:focus,s:score(focus)},...order.filter(o=>o.p!==focus)]:order;
  const at=list.map(({p,s})=>{
    const r=top.includes(p.id)?8:any&&!focus?2.5+3*(best?s/best:0):4.5;
    return {p,r,x:w/2+(p.lon*8.5-v.x)*v.k,y:h/2+(-p.lat*10-v.y)*v.k};
  });
  for(const {x,y,r} of at)used.push([x-r,y-r,x+r,y+r]);
  const small=w<700;
  [...top].reverse().forEach(id=>dots.append(nodes[id])); // draw the leaders over the rest
  for(const {p,x,y,r} of at){
    const a=nodes[p.id], big=top.includes(p.id), text=a.lastChild;
    a.setAttribute('transform',`translate(${x} ${y})`);
    a.setAttribute('class',big?'top':'');
    a.children[2].setAttribute('r',r);
    const label=big?`${p.name}, ${when(p.year)}`:p.name, tw=label.length*(big?8.3:7.2), g=r+4;
    const spot=[[g,5,'start',0],[-g,5,'end',-tw],[0,-g,'middle',-tw/2],[0,g+12,'middle',-tw/2]].find(([dx,dy,,l])=>{
      const b=[x+(l===0?dx:l===-tw?dx-tw:l),y+dy-13,0,y+dy+3];b[2]=b[0]+tw;
      if(b[0]<4||b[2]>w-4||b[1]<2||b[3]>h-2)return false;
      if(used.some((u,i)=>!(big&&i<at.length&&!top.includes(at[i].p.id))&&u[0]<b[2]&&u[2]>b[0]&&u[1]<b[3]&&u[3]>b[1]&&!(u[0]===x-r&&u[1]===y-r)))return false;
      used.push(b);return true;
    });
    const show=spot&&(big||focus||!small);
    text.textContent=show?label:'';
    if(show){text.setAttribute('x',spot[0]);text.setAttribute('y',spot[1]);text.setAttribute('text-anchor',spot[2])}
  }
}
function moveMap(){
  cancelAnimationFrame(frame);
  const to=target(), from=view;
  if(!from||calm.matches||from.x===to.x&&from.k===to.k)return paint(to);
  const t0=performance.now();
  frame=requestAnimationFrame(function tick(t){
    const u=Math.min(1,Math.max(0,(t-t0)/650)), e=u*u*(3-2*u);
    paint({x:from.x+(to.x-from.x)*e,y:from.y+(to.y-from.y)*e,k:from.k*(to.k/from.k)**e});
    if(u<1)frame=requestAnimationFrame(tick);
  });
}
const resized=new ResizeObserver(()=>{cancelAnimationFrame(frame);paint(target())});
resized.observe(map);
document.fonts?.ready.then(()=>view&&paint(view));

/* pages */
const main=$('#main');
function quiz(){
  const [title,...options]=QUESTIONS[step], mine=answers['q'+step];
  const started=Object.keys(answers).length>0;
  main.innerHTML=`<div class="quiz ${started?'asked':''}"><form>
    <aside><h1>Where should I have been born?</h1>
    <p>${started?'The red dots are your best matches so far.':'Eight questions, 36 real places. The map changes as you answer.'}</p></aside>
    <div><h2 tabindex="-1" id="question">${title}</h2>
    <div class="options" role="group" aria-labelledby="question">${options.map((o,j)=>`<button type="button" data-v="${j}" aria-pressed="${mine===String(j)}">${o}</button>`).join('')}</div>
    <div class="row"><span style="padding:12px 0">${step+1} of ${N}</span>${step?'<button type="button" id="back">Back</button>':''}${mine!==undefined?'<button type="button" id="next">Keep this answer</button>':''}${started?'<button type="button" id="reset">Start over</button>':''}</div></div>
  </form></div>`;
  main.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{answers['q'+step]=b.dataset.v;go(step+1)});
  if($('#back'))$('#back').onclick=()=>go(step-1);
  if($('#next'))$('#next').onclick=()=>go(step+1);
  if($('#reset'))$('#reset').onclick=reset;
}
function place(p,isResult){
  const done=finished(), best=done?ranked():[];
  const others=best.filter(o=>o.p!==p).slice(0,4);
  const events=p.events.map(([y,t])=>`<div><dt><small>age</small>${y-p.year}</dt><dd><time>${when(y)}</time>${t}</dd></div>`).join('');
  const fits=QUESTIONS.map((q,i)=>{const n=point(p,i);return `<li class="${n?'':'no'}"><span>${i===7&&answers.q7!=='4'?'Can’t stand: ':''}${q[+answers['q'+i]+1]}</span><b>${n===1?'Yes':n?'Nearly':'No'}</b></li>`});
  main.innerHTML=`<div class="head">${isResult?'<p style="margin:0 0 6px">You should have been born in</p>':''}
    <h1 tabindex="-1">${p.name}, ${when(p.year)}</h1><p>${p.day}</p></div>
    <div class="place"><div>
      <section><h2>What you’d live through</h2><dl class="life">${events}</dl></section>
      <section><h3>Dinner</h3><p>${p.dinner}</p><h3>The catch</h3><p>${p.snag}</p><h3>On a map today</h3><p>${p.now}</p></section>
    </div><div>
      ${done?`<section><h2>${fraction(score(p))} out of ${N} for you</h2><ul class="fits">${fits.join('')}</ul></section>
      <section><h2>${isResult?'Close behind':'Your best matches'}</h2><ul class="fits">${others.map(o=>`<li><a href="#${o.p.id}">${o.p.name}, ${when(o.p.year)}</a><span>${fraction(o.s)}</span></li>`).join('')}</ul></section>`
      :`<section><h2>Would it suit you?</h2><p>Answer eight questions and see how this place scores against the other 35.</p><button type="button" class="solid" id="take">${Object.keys(answers).length?'Finish the quiz':'Take the quiz'}</button></section>`}
      <div class="row" style="margin-top:24px;align-items:center"><button type="button" ${done?'class="solid"':''} id="share">Share this place</button>
      ${done?`<button type="button" id="edit">Change answers</button><button type="button" id="reset">Start over</button>`:''}</div>
    </div></div>`;
  if($('#take'))$('#take').onclick=()=>go(step);
  if($('#edit'))$('#edit').onclick=()=>go(0);
  if($('#reset'))$('#reset').onclick=reset;
  $('#share').onclick=()=>{
    history.replaceState(null,'','#'+p.id);
    shareProject('Where should I have been born?',isResult?`I should have been born in ${p.name}, ${when(p.year)}.`:`${p.name}, ${when(p.year)}`);
  };
}
const fromHash=()=>PLACES.find(p=>'#'+p.id===location.hash);
function render(move){
  const linked=fromHash(), done=step===N&&finished();
  focus=linked||(done?ranked()[0].p:null);
  if(focus)place(focus,done&&focus===ranked()[0].p);else quiz();
  const all=finished();
  $('#list').innerHTML=PLACES.map(p=>`<li><a href="#${p.id}" ${p===focus?'aria-current="true"':''}><span>${when(p.year)}</span><b>${p.name}</b><span>${all?fraction(score(p)):''}</span></a></li>`).join('');
  moveMap();
  if(move){
    main.querySelector(focus?'h1':'h2').focus({preventScroll:true});
    if(focus||map.getBoundingClientRect().bottom<60)scrollTo({top:0});
  }
}
function go(n){
  step=n;save();
  if(location.hash)history.pushState(null,'',location.pathname+location.search);
  render(true);
}
function reset(){answers={};go(0)}
addEventListener('hashchange',()=>{if(fromHash()||!location.hash)render(true)});
addEventListener('popstate',()=>{if(!location.hash)render(true)});
$('#home').onclick=e=>{e.preventDefault();go(step)};
$('#random').onclick=()=>{let p;do p=PLACES[Math.random()*PLACES.length|0];while(p===focus);location.hash=p.id};
render(false);
