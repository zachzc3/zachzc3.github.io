const lookSkin=['#ffd2ae','#dfa078','#b87350','#8e5039','#603425'];
const lookHair=['#231e29','#64362a','#c58b48','#9e4930'];
const lookCoat=['#182e50','#742c41','#195058','#3a393e','#906742'];
const lookBack=['#aecddd','#e4b79d','#b3cbc4','#74748e','#d9c5ac'];
const lookTie=["#bf3c41","#285695","#c79533","#176651","#563a75"];
const lookEyes=['#171d32',"#215d83","#236345","#78452e"];
// A saved portrait stores palette and cut indices, so it ages with the candidate.
function likeness(key) {
  let n = 17;
  for (const c of String(key)) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  return [n % 5, (n >>> 4) % 4, (n >>> 8) % 4, (n >>> 12) % 3, (n >>> 16) % 2];
}
function portrait(key, age=44, look=likeness(key), poster=false, role="") {
  const safe = Array.isArray(look) && look.length >= 5 ? look : likeness(key);
  const norm = (v, m) => (((Math.trunc(Number(v)) || 0) % m) + m) % m;
  const tone = norm(safe[0], 5);
  const cut = norm(safe[1], 6);
  const color = norm(safe[2], 4);
  const suit = norm(safe[3], 5);
  const specs = norm(safe[4], 2);
  const skin=lookSkin[tone];
  const hair=age>=65?'#d6d1c7':age>=55?'#888080':lookHair[color];
  const coat=role==="general"?"#263d37":lookCoat[suit];
  const ink='#171d32';
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 144">
  ${poster?'':`<path fill="${lookBack[safe[9]?norm(safe[9]-1,5):suit]}" d="M0 0h160v144H0z"/><circle fill="#fff0cb" cx="80" cy="73" r="62"/><path fill="#fff" opacity=".3" d="M0 77L160 9v12L0 89zm0 19L160 28v5L0 101z"/>`}
  <g fill="${hair}">${cut===1?'<rect x="41" y="14" width="78" height="105" rx="36"/>':cut===2?'<circle cx="80" cy="50" r="43"/><circle cx="48" cy="39" r="14"/><circle cx="110" cy="35" r="16"/>':''}</g>
  <path fill="${coat}" d="M3 144Q7 113 32 108L80 91l48 17q25 5 29 36"/>
  <path fill="#fff9e9" d="M55 100L80 88l25 12-25 51z"/>
  <path fill="${skin}" d="M64 76h32v25l-16 13-16-13z"/><path fill="#542031" opacity=".35" d="M64 84h32v12l-16 12-16-9z"/>
  <path fill="#ffffff" opacity=".14" d="M55 99l-14 18 13 1-7 6 24 20h6zm50 0 14 18-13 1 7 6-24 20h-6z"/>
  <g color="${role==="general"?"#131f27":lookTie[norm(safe[7],5)]}">${(cut!==1 || safe[7]>0 || safe[11]) && safe[7]!==5 || role==="general"?'<path fill="currentColor" d="M80 112l7 5-4 6 5 21H72l5-21-4-6z"/>':''}</g>
  ${safe[8] && (cut!==1 || safe[7]>0 || safe[11]) && safe[7]!==5 && role!=="general" ? safe[8]===1?'<path stroke="#fff" opacity=".65" stroke-width="2" d="M76 129l7-3m-8 11 10-4m-11 11 12-5"/>':'<path stroke="#fff" stroke-width="2" stroke-linecap="round" d="M80 128h.1M78 135h.1M82 140h.1"/>':""}
  <circle cx="119" cy="118" r="3" fill="#f7ca76"/>
  <g fill="${skin}"><ellipse cx="50" cy="63" rx="6" ry="10"/><ellipse cx="110" cy="63" rx="6" ry="10"/><path d="M49 48Q49 17 80 17T111 48L108 76Q105 86 89 96Q80 101 71 96Q55 86 52 76Z"/></g>
  <path fill="#682938" opacity=".18" d="M81 18Q111 16 111 49L108 76Q101 92 81 98l16-21 3-30zM80 54l-6 18 10 1z"/>
  <path fill="${hair}" d="${['M48 62Q32 12 76 12Q124 3 111 62L101 37Q73 46 56 38Z','M46 69Q28 10 80 10Q122 7 114 79L85 29Q74 44 53 48Z','M47 65Q36 12 80 11Q124 12 112 62L101 36Q92 45 83 37Q67 45 58 37Z','M48 62Q34 11 80 14Q122 12 112 61L103 39Q83 27 57 39Z','M46 62Q37 2 80 12Q119 4 113 65L105 38Q92 29 80 38Q64 22 54 41Z','M47 58Q43 25 59 26L51 58ZM113 58Q119 25 101 26L109 58Z'][cut]}"/>
  ${safe[5]===1?`<path fill="${hair}" d="M51 66Q60 86 80 87Q100 86 109 66L106 84Q80 118 54 84Z"/>`:safe[5]===2?`<path fill="${hair}" d="M65 78Q80 66 95 78L80 76Z"/>`:safe[5]===3?`<path fill="${hair}" d="M67 87Q80 92 93 87L87 99H73Z"/>`:""}
  ${safe[10]===1?'<path fill="#b45742" opacity=".42" d="M56 62h12v6H56zm36 0h12v6H92z"/>':safe[10]===2?'<path stroke="#8a5038" stroke-linecap="round" stroke-width="2" d="M58 68h.1M63 71h.1M67 67h.1M93 67h.1M97 71h.1M102 68h.1"/>':""}
  <g stroke="${ink}" stroke-width="2.5" stroke-linecap="round" fill="none"><path d="M59 52q7-4 14-1m14 0q7-3 14 1M70 80q10 7 20 0"/><path stroke="${lookEyes[norm(safe[6],4)]}" stroke-width="5" d="M67 60v1m26-1v1"/>
  ${specs?'<rect x="55" y="55" width="22" height="13" rx="5"/><rect x="83" y="55" width="22" height="13" rx="5"/><path d="M77 59h6"/>':''}
  ${age>=47?'<path opacity=".35" stroke-width="1" d="M60 69l9 2m31-2-9 2M69 75l-5 8m27-8 5 8"/>':''}</g>${roleAccessory(role)}</svg>`;
  return '<img alt="" class="bust" src="data:image/svg+xml,'+encodeURIComponent(svg)+'">';
}
function currentAge(){
  if (g.stage===1) return g.firstAge ?? g.age-8;
  if (g.stage===2) return g.age-4;
  return g.age+(g.gov?Math.min(4,g.termYear||0):0);
}
function playerPortrait(){
  return portrait(g.name,currentAge(),g.look);
}
function editor(){
  return [['Complexion','Light','Warm','Tan','Brown','Deep'],['Hair','Side part','Long','Curls','Crop','Waves','Receding'],['Hair color','Black','Brown','Blond','Auburn'],['Jacket','Navy','Burgundy','Teal','Charcoal','Tan'],['Eyewear','None','Glasses'],['Facial hair','None','Beard','Mustache','Goatee'],['Eyes','Dark','Blue','Green','Brown'],['Tie','Classic','Blue','Gold','Green','Purple','Open collar'],['Tie pattern','Solid','Stripes','Dots'],['Backdrop','Match jacket','Sky','Peach','Sage','Slate','Sand'],['Cheeks','Natural','Blush','Freckles']].map(([label,...options],i)=>`<div class="lookGroup ${lookSwatches(i)?"swatches":"thumbs"}" role=group aria-label="${label}"><div class=lookName>${label} <span></span></div><select class=feature hidden>${options.map((o,j)=>'<option '+(j===(i===7?5:likeness('Alex Carter')[i])?'selected':'')+'>'+o+'</option>').join('')}</select><div class=lookOptions>${options.map((o,j)=>`<button type=button title="${o}" aria-label="${o}" onclick="pickLook(${i},${j})">${lookSwatches(i)?"":`<span class="lookThumb ${i===8?"chest":""}"><img alt=""></span>`}</button>`).join('')}</div></div>`).join('');
}
// Colors get swatches. Shapes get small portraits of your own candidate.
function lookSwatches(i){
  return {0:lookSkin,2:lookHair,3:lookCoat,6:lookEyes,7:[...lookTie,"open"],9:["match",...lookBack]}[i];
}
function pickLook(i,j){
  const all=document.querySelectorAll('.feature'), select=all[i];
  lookTouched=true;
  if(i===8&&all[7].selectedIndex===5)all[7].selectedIndex=0;
  select.selectedIndex=j;
  select.dispatchEvent(new Event('change',{bubbles:true}));
}
// The hidden selects hold the choices. This redraws the buttons from them.
function syncLooks(age){
  const look=appearance();
  document.querySelectorAll('.lookGroup').forEach((group,i)=>{
    const colors=lookSwatches(i);
    group.querySelector('.lookName span').textContent=group.querySelector('select').options[look[i]].textContent+
      (i===2&&age>=55?' · Grays with age':'');
    group.querySelectorAll('button').forEach((b,j)=>{
      b.setAttribute('aria-pressed',look[i]===j);
      if(colors){
        const c=colors[j]==='match'?lookBack[look[3]]:colors[j];
        b.style.background=c==='open'?'linear-gradient(135deg,#fff9e9 46%,#ab2034 47%,#ab2034 53%,#fff9e9 54%)':c;
        return;
      }
      const trial=look.slice();
      trial[i]=j;
      if(i===8&&trial[7]===5)trial[7]=0;
      b.querySelector('img').src=portraitSource(trial,age);
    });
  });
}
const portraitSource=(look,age)=>portrait('',age,look).match(/src="([^"]+)"/)[1];
function appearance(){
  // The last entry marks a tie the player chose, so it shows with any hairstyle.
  return [...Array.from(document.querySelectorAll('.feature'),s=>s.selectedIndex),1];
}
function refreshIdentity(career){
  const input=$('#age'), min=career?22:35;
  input.min=min;
  const age=Math.max(min,Math.min(80,Math.floor(+input.value)));
  $('#portrait').innerHTML=portrait('',age,appearance());
  syncLooks(age);
  $('#ageNote').textContent=(career||careerPath.length?'Age '+input.value+', set by your education and career. ':'Your education and career will set your age. ')+(career?
    'First race in '+(runYear()-Math.max(8,35-age))+' · Statewide at '+(Math.max(35,age+8)-4)+' · Presidential run at '+Math.max(35,age+8):
    'Presidential run in '+runYear()+'.');
  if (!input.validity.valid && setupStep !== 7) {
    $('#announce').disabled=true;
    $('#launchHint').className="launchHint warn";
    $('#launchHint').innerHTML='This résumé would make you '+input.value+'. The limit is 80. <button class=link onclick="setupPage(2)">Shorten your career</button>';
  }
  refreshFamily();
}

function roleAccessory(role) {
  const star='<path fill="#ffda86" d="M0-6 1.6-2 6-2 2.5 1 4 5 0 2.6-4 5-2.5 1-6-2-1.6-2Z"/>';
  const pin='<circle cx="119" cy="119" r="8" fill="#f4c86a"/><circle cx="119" cy="119" r="6" fill="#193e64"/><g transform="translate(119 119) scale(.75)">'+star+'</g>';
  switch (role) {
    case "general":
      return `<path fill="#263d37" stroke="#142d2e" stroke-width="2" d="M41 34 31 20Q80-14 129 20L119 34Z"/>
        <path fill="#111e28" d="M40 26Q80 17 120 26L119 36Q80 53 41 36Z"/>
        <path d="M41 32Q80 23 119 32" fill="none" stroke="#ecc36e" stroke-width="4"/>
        <circle cx="80" cy="20" r="9" fill="#193028" stroke="#ffda86" stroke-width="2"/>
        <g transform="translate(80 20)">${star}</g>
        <path d="M14 118l25-10m82 0 25 10" stroke="#e5b957" stroke-width="7"/>
        <path fill="#171c21" d="M23 127h22v5H23Z"/>
        <g transform="translate(106 122)"><path fill="#f2d782" d="M0 0h28v12H0Z"/><path fill="#bd3749" d="M0 0h9v5H0zm11 7h7v5h-7Z"/><path fill="#518bb0" d="M19 0h9v5h-9zM0 7h9v5H0Z"/></g>`;
    case "mayor": case "council":
      return '<path d="M46 105Q80 162 114 105" stroke="#e6bd67" stroke-width="5" stroke-dasharray="5 1" fill="none"/><circle cx="80" cy="135" r="8" fill="#ffdf83" stroke="#ad7e38" stroke-width="2"/>';
    case "activist": case "outsider":
      return '<path fill="#edece7" d="M15 113l17-8 23 3-7 36H15zm130 0-17-8-23 3 7 36h33Z"/><circle cx="126" cy="123" r="11" fill="#187368"/><path d="M120 123l4 4 8-9" stroke="white" stroke-width="3" fill="none"/>';
    case "business": return '<path fill="#fbf2df" d="M107 135l6-8 6 4 10-6 5 10Z"/><path stroke="#091d32" stroke-width="3" d="M105 136h31"/>';
    case "newcomer": case "new-hope":
      return '<circle cx="120" cy="121" r="11" fill="#c74745" stroke="#fff" stroke-width="2"/><g transform="translate(120 121)">'+star+'</g>';
    case "representative": case "legislator":
      return '<path fill="#fcf3d3" d="M102 131h35v11h-35z"/><path stroke="#9c662a" stroke-width="2" d="M106 135h27m-27 4h19"/>';
    case "senator": case "governor": case "old-guard":
      return pin;
    case "cabinet": return '<path fill="#613831" stroke="#e4bb70" stroke-width="1.5" d="M100 120l40-5 4 29h-40Z"/><g transform="translate(122 131)">' +star+'</g>';
    case "vice-president":
      return '<path stroke="#152f40" stroke-width="3" d="M34 145l8-19m84 19-8-19"/><g fill="#233849"><circle cx="42" cy="125" r="5"/><circle cx="118" cy="125" r="5"/></g><path fill="#825035" d="M13 135h134v9H13Z"/><path stroke="#efc175" stroke-width="2" d="M13 136h134"/>';
    default: return "";
  }
}
function flagFile(code) {
  return code==="US" ? "flags/us.png" : "flags/us-"+code.toLowerCase()+(code==="DC"?".svg":".png");
}
function updateRoleArt() {
  if (setupStep!==2) return;
  const home=states[$("#origin").selectedIndex], town=home.cs[+$("#town").value];
  const look=appearance(), age=Number($("#age").value);
  $("#identityName").textContent=clean("#who","Alex Carter");
  $("#identityTown").textContent=[careerPath.length?"Age "+age:"",town?.name===home.name ? "" : town?.name,home.name,(typeof visitedSteps==="undefined"||visitedSteps.has(3))?$("#party").value:""].filter(Boolean).join(" · ");
  $("#homeFlag").src=flagFile(home.code);
  $("#homeFlag").alt=home.name+" flag";
  document.querySelectorAll("#careerPage .roleArt").forEach(el=>{
    const role=home.code==="DC" && el.closest("[data-office='0']")?"mayor":el.dataset.role;
    const federal=["senator","general","representative","cabinet","vice-president","old-guard"].includes(role);
    const flag=federal?"US":home.code;
    const key=[role,flag,age,...look].join("-");
    if (el.dataset.key===key) return;
    el.dataset.key=key;
    el.innerHTML=`<img class="officeFlag" alt="${federal?"U.S.":home.name} flag" src="${flagFile(flag)}">${portrait("",age,look,true,role)}`;
  });
}
