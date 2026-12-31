const questions=[
['Which climate feels like home?','Warm','Mild','Cold winters'],
['What work draws you in?','Making art','Trading goods','Studying ideas','Building things'],
['How would you spend a free afternoon?','By the water','Among books','In a busy market','At a show'],
['What kind of community appeals to you?','Close local ties','International crossroads','Fast-growing city'],
['What pace suits you?','Steady routines','Some surprises','Constant change']];
const atlas=[
['Florence',1485,'10200','Join a workshop mixing pigments and learning perspective. Guild membership and wealthy patrons shaped who could succeed.'],
['Baghdad',830,'02111','Follow translators and scholars comparing manuscripts under Abbasid patronage. Access to books depended heavily on wealth and connections.'],
['Kyoto',1720,'20300','Study textile patterns and spend an evening at a kabuki theater. Status rules constrained travel and occupations.'],
['Venice',1500,'11011','Watch merchants unload spices on the Grand Canal. Maritime fortunes could disappear in a single storm.'],
['Timbuktu',1550,'02110','Meet manuscript traders and study with scholars near Sankore. The regional economy also depended on enslaved labor.'],
['Amsterdam',1660,'13011','Build ships beside the busy harbor. Colonial exploitation and slavery underpinned much of the trading economy.'],
['New York',1925,'20322','Find jazz clubs, publishers and theaters in a city building upward. Segregation and housing discrimination limited opportunities.'],
['London',1851,'13122','Explore machinery at the Great Exhibition. Factory work could mean long hours and dangerous conditions.'],
['Tenochtitlan',1480,'11221','Visit the enormous market at Tlatelolco by canoe. Tribute obligations and warfare shaped daily life.'],
['Alexandria',-250,'02011','Study geometry in a Mediterranean port. Royal scholarly institutions served a small elite.'],
['Chicago',1893,'23222','See new steel structures rise above crowded streets. Industrial injury and labor conflict were common.'],
['Malacca',1450,'01212','Trade across monsoon routes in a multilingual port. Seasonal winds and maritime hazards dictated travel.']];

const form=document.querySelector('form'), key='zc.birthplace.1';
let answers={}, step=0;
try {
  const saved=JSON.parse(localStorage.getItem(key));
  questions.forEach((q,i)=>{
    const value=saved?.answers?.['q'+i];
    if(q.slice(1).some((_,j)=>String(j)===value)) answers['q'+i]=value;
  });
  const firstBlank=questions.findIndex((_,i)=>answers['q'+i]===undefined);
  const limit=firstBlank<0?5:firstBlank;
  step=saved?.done?limit:Math.min(limit,4);
  if(Number.isInteger(saved?.step)&&saved.step>=0&&saved.step<=limit) step=saved.step;
} catch {}

function save(){
  try {localStorage.setItem(key,JSON.stringify({answers,step,done:step===5}))} catch {}
}

function results(){
  const ranked=atlas.map(([name,year,code,story])=>{
    const hits=[...code].flatMap((v,i)=>answers['q'+i]===v?[questions[i][+v+1]]:[]);
    return {name,year,story,hits};
  }).sort((a,b)=>b.hits.length-a.hits.length);
  return ranked.slice(0,3).map(({name,year,story,hits},i)=>`
    <article><small>${i?'Alternative':'Your closest match'} · ${hits.length}/5</small>
    <h2 tabindex="-1">${name}, ${year<0?-year+' BCE':year}</h2>
    ${hits.join(' · ')}<p>${story}</p></article>`).join('')+
    '<footer><button type="button" id="edit">Review answers</button><button type="reset" class="primary">Start over</button></footer>';
}

function render(move=true){
  if(step===5){
    form.innerHTML=results();
    document.querySelector('#edit').onclick=()=>go(0);
  } else {
    const [title,...options]=questions[step];
    form.innerHTML=`
      <div class="step"><small>Question ${step+1} of 5</small>
      ${questions.map((_,i)=>`<i class="${i<=step?'active':''}"></i>`).join('')}</div>
      <h2 tabindex="-1" id="question">${title}</h2>
      <div role="radiogroup" aria-labelledby="question" class="options ${options.length===4?'four':''}">
      ${options.map((option,j)=>`<label>
        <input type="radio" required name="q${step}" value="${j}" ${answers['q'+step]===String(j)?'checked':''}>
        ${step===0?`<b style="--x:${j*50}%"></b>`:''}${option}</label>`).join('')}
      </div>
      <footer>${step?'<button type="button" id="back">← Back</button>':'<button type="reset">↺ &nbsp; Start over</button>'}
      <button class="primary">${step===4?'Find my era':'Continue'}<span>→</span></button></footer>`;
    if(step) document.querySelector('#back').onclick=()=>go(step-1);
  }
  if(move){
    form.querySelector('h2').focus({preventScroll:true});
    form.closest('main').scrollIntoView({block:'nearest'});
  }
}
function go(n){step=n;save();render()}
form.onchange=e=>{answers[e.target.name]=e.target.value;save()};
form.onsubmit=e=>{e.preventDefault();if(step<5)go(step+1)};
form.onreset=e=>{e.preventDefault();answers={};go(0)};
render(false);
