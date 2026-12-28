// A saved portrait stores palette and cut indices, so it ages with the candidate.
function likeness(key) {
  let n = 17;
  for (const c of String(key)) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  return [n % 5, (n >>> 4) % 4, (n >>> 8) % 4, (n >>> 12) % 3, (n >>> 16) % 2];
}
function portrait(key, age=44, look=likeness(key), poster=false) {
  const safe = Array.isArray(look) && look.length >= 5 ? look : likeness(key);
  const norm = (v, m) => (((Math.trunc(Number(v)) || 0) % m) + m) % m;
  const tone = norm(safe[0], 5);
  const cut = norm(safe[1], 4);
  const color = norm(safe[2], 4);
  const suit = norm(safe[3], 3);
  const specs = norm(safe[4], 2);
  const skin=['#ffd2ae','#dfa078','#b87350','#8e5039','#603425'][tone];
  const hair=age>=65?'#d6d1c7':age>=55?'#888080':['#231e29','#64362a','#c58b48','#9e4930'][color];
  const coat=['#182e50','#742c41','#195058'][suit];
  const ink='#171d32';
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 144">
  ${poster?'':`<path fill="${['#aecddd','#e4b79d','#b3cbc4'][suit]}" d="M0 0h160v144H0z"/><circle fill="#fff0cb" cx="80" cy="73" r="62"/><path fill="#fff" opacity=".3" d="M0 77L160 9v12L0 89zm0 19L160 28v5L0 101z"/>`}
  <g fill="${hair}">${cut===1?'<rect x="41" y="14" width="78" height="105" rx="36"/>':cut===2?'<circle cx="80" cy="50" r="43"/><circle cx="48" cy="39" r="14"/><circle cx="110" cy="35" r="16"/>':''}</g>
  <path fill="${coat}" d="M3 144Q7 113 32 108L80 91l48 17q25 5 29 36"/>
  <path fill="#fff9e9" d="M55 100L80 88l25 12-25 51z"/>
  <path fill="${skin}" d="M64 76h32v25l-16 13-16-13z"/><path fill="#542031" opacity=".35" d="M64 84h32v12l-16 12-16-9z"/>
  <path fill="#ffffff" opacity=".14" d="M55 99l-14 18 13 1-7 6 24 20h6zm50 0 14 18-13 1 7 6-24 20h-6z"/>
  ${cut!==1?'<path fill="#bf3c41" d="M80 112l7 5-4 6 5 21H72l5-21-4-6z"/>':''}
  <circle cx="119" cy="118" r="3" fill="#f7ca76"/>
  <g fill="${skin}"><ellipse cx="50" cy="63" rx="6" ry="10"/><ellipse cx="110" cy="63" rx="6" ry="10"/><path d="M49 48Q49 17 80 17T111 48L108 76Q105 86 89 96Q80 101 71 96Q55 86 52 76Z"/></g>
  <path fill="#682938" opacity=".18" d="M81 18Q111 16 111 49L108 76Q101 92 81 98l16-21 3-30zM80 54l-6 18 10 1z"/>
  <path fill="${hair}" d="${['M48 62Q32 12 76 12Q124 3 111 62L101 37Q73 46 56 38Z','M46 69Q28 10 80 10Q122 7 114 79L85 29Q74 44 53 48Z','M47 65L43 28H115L112 62L101 36Q92 45 83 37Q67 45 58 37Z','M48 62Q34 11 80 14Q122 12 112 61L103 39Q83 27 57 39Z'][cut]}"/>
  <g stroke="${ink}" stroke-width="2.5" stroke-linecap="round" fill="none"><path d="M59 52q7-4 14-1m14 0q7-3 14 1M70 80q10 7 20 0"/><path stroke-width="4" d="M67 60v1m26-1v1"/>
  ${specs?'<rect x="55" y="55" width="22" height="13" rx="5"/><rect x="83" y="55" width="22" height="13" rx="5"/><path d="M77 59h6"/>':''}
  ${age>=47?'<path opacity=".35" stroke-width="1" d="M60 69l9 2m31-2-9 2M69 75l-5 8m27-8 5 8"/>':''}</g></svg>`;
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
  return [['Complexion','Light','Warm','Tan','Brown','Deep'],['Hair','Side part','Long','Curls','Crop'],['Hair color','Black','Brown','Blond','Auburn'],['Jacket','Navy','Burgundy','Teal'],['Eyewear','None','Glasses']].map(([label,...options],i)=>`<label>${label}<select class=feature>${options.map((o,j)=>'<option '+(j===likeness('Alex Carter')[i]?'selected':'')+'>'+o+'</option>').join('')}</select></label>`).join('');
}
function appearance(){
  return Array.from(document.querySelectorAll('.feature'),s=>s.selectedIndex);
}
function refreshIdentity(career){
  const input=$('#age'), min=career?22:Math.max(35,careerAge(careerPath));
  input.min=min;
  const age=Math.max(min,Math.min(80,Math.floor(+input.value)));
  $('#portrait').innerHTML=portrait('',age,appearance());
  $('#ageNote').textContent=(input.validity.valid?'':'Set your age to '+min+'–80. ')+(career?
    'First race in '+(runYear()-Math.max(8,35-age))+' · Statewide at '+(Math.max(35,age+8)-4)+' · Presidential run at '+Math.max(35,age+8):
    'Presidential run in '+runYear()+' · Minimum age '+min+(min>35?' for this résumé':''));
  if(!input.validity.valid) $('#announce').disabled=true;
}
