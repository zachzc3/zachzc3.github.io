/* The Commissioner's Office: spatial room scene, current-year calendar, owner phone, red rival hotline, HQ & staff, TV deals, daily press, trophy case & owners boardroom */
(function(){
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MONTH_NAMES=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const SPORT_CAL={
 nfl:[
  ['Offseason Opens','Review last year’s books & final standings'],
  ['Owners Meeting','League rules, money & big votes'],
  ['Franchise Window','Relocation requests & stadium talks'],
  ['Draft & Expansion','College draft & prospective expansion cities'],
  ['Competition Committee','Rules review & schedule approval'],
  ['League Affairs','Rival leagues, labor & legal business'],
  ['Training Camps','Clubs report to summer camp'],
  ['Preseason Audits','Final payroll & solvency checks'],
  ['Season Kickoff','Opening weekend across the country'],
  ['Midseason Slate','Rivalries heat up & crowds grow'],
  ['Playoff Push','Late-season matchups & standings race'],
  ['Title Game','Play the season & crown the champion']
 ],
 nba:[
  ['Midseason Check','All-Star buzz & attendance check'],
  ['Trade & Arena Talks','Owner calls & arena leases'],
  ['Stretch Run','Playoff races tighten up'],
  ['Playoffs Begin','Postseason series tip off'],
  ['Finals & Crown','Play the season & award the trophy'],
  ['Draft & Expansion','New city bids & summer draft'],
  ['Owners Summit','Rule proposals & broadcast talks'],
  ['League Affairs','Rival leagues & labor discussions'],
  ['Club Audits','Preseason finances & payroll check'],
  ['Opening Night','New season tips off'],
  ['Early Slate','Road trips & arena crowds'],
  ['Holiday Showcase','Marquee rivalry games']
 ],
 mlb:[
  ['Winter Meetings','League rules & broadcast talks'],
  ['Spring Training','Pitchers & catchers report'],
  ['Ballpark Window','Relocation talks & ballpark leases'],
  ['Opening Day','Play ball across the league'],
  ['Early Pennant Race','Attendance & local rivalries'],
  ['Draft & Expansion','Amateur draft & expansion bids'],
  ['All-Star Break','Midseason ratings & league affairs'],
  ['Financial Audits','Club payrolls & struggling markets'],
  ['Pennant Stretch','September races draw big crowds'],
  ['October Classic','Play the season & crown the champion'],
  ['Owners Meeting','Postseason review & rule votes'],
  ['Hot Stove','Offseason planning & club budgets']
 ],
 nhl:[
  ['Midseason Ice','Winter rivalries & arena crowds'],
  ['Owners Meeting','Rule changes & league business'],
  ['Rink & Move Talks','Relocation requests & arena leases'],
  ['Playoffs Drop','Postseason chase begins'],
  ['Cup Finals','Play the season & award the Cup'],
  ['Draft & Expansion','New markets & expansion bids'],
  ['Summer Summit','Broadcast deals & rival leagues'],
  ['Club Audits','Preseason budgets & small markets'],
  ['Training Camps','Skaters hit the ice'],
  ['Opening Faceoff','New season begins'],
  ['Early Schedule','Divisional games build steam'],
  ['Winter Showcase','Holiday games & big crowds']
 ]
};

const isPhoneItem=it=>it.k==='broke'||it.k==='move'||it.k==='arena';
const isHotlineItem=it=>it.k==='rival';
const eraOf=y=>y<1927?{id:'classic',label:'Founding Era · Early League Office'}:y<1950?{id:'classic',label:'Radio Era · League Office'}:y<1972?{id:'classic',label:'Classic Era · Mid-Century Office'}:y<2000?{id:'retro',label:'Network Era · Executive Suite'}:{id:'modern',label:'Modern Era · League HQ'};

// What sits on the credenza: a news wire until national radio (1927), a radio until TV (1950)
const mediaOf=y=>y<1927?{kind:'wire',title:'Wire Desk',nav:'Wire',icon:'WIRE',reach:'Media reach',short:'Media',recap:'Wire Report',sub:'Season results by telegraph, reach & standings'}:
 y<1950?{kind:'radio',title:'Office Radio',nav:'Radio',icon:'AM',reach:'Media reach',short:'Media',recap:'Radio Recap',sub:'Season recaps, 4-year radio contracts, reach & standings'}:
 {kind:'tv',title:'Office TV',nav:'TV',icon:'TV',reach:'TV reach',short:'TV',recap:'Broadcast Recap',sub:'Broadcast recaps, 4-year network TV contracts, reach & standings'};

function yearLabel(G,S){
 const e=S.phase==='end'?S.season-1:G.endOf(S);
 if(S.phase==='end')return G.slab(S.season-1);
 return e>S.season?`${G.slab(S.season)}–${G.slab(e)}`:G.slab(S.season);
}

function slotInboxToMonths(G,S){
 const slots=Array.from({length:12},()=>[]);
 const id=G.L.id;
 const pref={
  nfl:{event:[1,4,5,2],rival:[5,1,6],move:[2,3,1],arena:[2,4,7],broke:[7,0,2]},
  nba:{event:[6,7,1,0],rival:[7,6,8],move:[1,6,5],arena:[1,8,6],broke:[8,1,6]},
  mlb:{event:[0,10,6,1],rival:[6,0,7],move:[2,10,5],arena:[2,7,10],broke:[7,11,2]},
  nhl:{event:[1,6,7,2],rival:[6,7,1],move:[2,5,6],arena:[2,7,6],broke:[7,1,6]}
 }[id]||{event:[1,4,5],rival:[5,6],move:[2,3],arena:[2,4],broke:[7,0]};

 S.inbox.forEach((it,idx)=>{
  const list=pref[it.k]||[1,4,5];
  let chosen=list[0];
  for(const m of list){if(slots[m].length===0){chosen=m;break}}
  if(slots[chosen].length>0){
   const minLen=Math.min(...list.map(m=>slots[m].length));
   chosen=list.find(m=>slots[m].length===minLen)??list[0];
  }
  slots[chosen].push({it,idx});
 });
 return slots;
}

/* City-specific window skyline silhouettes */
function citySkylineSVG(city,eraId,year){
 const fill=eraId==='classic'?'#3b4b5e':'#293c54';
 if(city==='New York')return `<g fill="${fill}" opacity=".74">
  <path d="M32 294V212H54V174H68V212H82V158H90V138H94V112H97V138H101V158H109V204H126V166H142V192H154V142L160 120L166 142V196H186V294Z"/>
 </g>`;
 if(city==='Chicago')return `<g fill="${fill}" opacity=".74">
  <path d="M32 294V208H56V176H74V202H86V124H116V202H130V152L146 152L152 204H168V184H186V294Z"/>
  <line x1="94" y1="124" x2="94" y2="96" stroke="${fill}" stroke-width="2.5"/>
  <line x1="108" y1="124" x2="108" y2="96" stroke="${fill}" stroke-width="2.5"/>
 </g>`;
 if(city==='Philadelphia')return `<g fill="${fill}" opacity=".74">
  <path d="M32 294V216H58V192H84V162H96L104 134L112 162H124V202H144V174L154 146L164 174V212H186V294Z"/>
 </g>`;
 if(city==='Los Angeles')return `<g fill="${fill}" opacity=".72">
  <path d="M32 294Q72 224 114 242Q152 216 186 248V294Z" opacity=".5"/>
  <path d="M62 294V204H84V176H96V162H112V176H122V208H146V190H164V294Z"/>
  <path d="M46 294V246M46 246Q36 240 33 248M46 246Q56 240 59 248M46 246Q42 234 36 236M46 246Q52 234 57 237" stroke="${fill}" stroke-width="2.2" fill="none"/>
 </g>`;
 if(city==='Dallas')return `<g fill="${fill}" opacity=".74">
  <path d="M32 294V212H58V180H82V212H112V150H142V204H162V186H186V294Z"/>
  <rect x="94" y="168" width="6" height="126"/>
  <circle cx="97" cy="160" r="13"/>
 </g>`;
 if(city==='Washington')return `<g fill="${fill}" opacity=".74">
  <path d="M32 294V234H54V214Q74 190 94 214V234H126V294Z"/>
  <polygon points="146,294 150,126 154,116 158,126 162,294"/>
 </g>`;
 if(city==='St. Louis'&&year>=1965)return `<g fill="${fill}" opacity=".74">
  <path d="M32 294V222H68V294ZM144 294V210H186V294Z"/>
  <path d="M72 294Q108 112 144 294" fill="none" stroke="${fill}" stroke-width="9"/>
 </g>`;
 if(city==='Seattle'&&year>=1962)return `<g fill="${fill}" opacity=".74">
  <path d="M32 294V216H74V182H96V294ZM136 294V198H186V294Z"/>
  <path d="M114 294L118 164L122 294Z"/>
  <ellipse cx="118" cy="162" rx="19" ry="6"/>
  <line x1="118" y1="156" x2="118" y2="136" stroke="${fill}" stroke-width="2.5"/>
 </g>`;
 if(city==='Toronto'&&year>=1976)return `<g fill="${fill}" opacity=".74">
  <path d="M32 294V206H72V178H96V294ZM134 294V192H186V294Z"/>
  <polygon points="113,294 116,112 120,112 123,294"/>
  <ellipse cx="118" cy="158" rx="13" ry="6"/>
 </g>`;
 if(city==='Bay Area')return `<g fill="${fill}" opacity=".74">
  <path d="M32 294V216H64V184H86V294ZM148 294V202H186V294Z"/>
  <polygon points="102,294 118,128 134,294"/>
 </g>`;
 return eraId==='classic'
  ?`<path d="M32 294V204H58V170H76V210H102V148H114V132H122V148H134V196H158V176H186V294Z" fill="${fill}" opacity=".68"/>`
  :`<path d="M32 294V186H62V130H94V194H110V106H148V172H164V146H186V294Z" fill="${fill}" opacity=".68"/>`;
}

function miniWallMap(G,S){
 G.ensureOrg(S);
 const pins=G.teams(S),rivals=S.rival?.teams||[],bids=S.phase==='end'?[]:G.bidders(S).map(b=>b.c),C=G.CITY;
 const hqC=C[S.hq];
 return `<svg x="236" y="72" width="438" height="232" viewBox="134 48 650 462" preserveAspectRatio="xMidYMid meet">
  <rect x="134" y="48" width="650" height="462" fill="var(--floor)"/>
  <g>${WORLD.ca.map(d=>`<path d="${d}" fill="var(--land2)" stroke="var(--paint)" stroke-width="1.2"/>`).join('')}${WORLD.us.map(d=>`<path d="${d}" fill="var(--land)" stroke="var(--paint)" stroke-width="1.2"/>`).join('')}</g>
  ${bids.filter(c=>C[c]).map(c=>`<circle cx="${C[c].x}" cy="${C[c].y}" r="11" fill="none" stroke="var(--mapink)" stroke-width="2" stroke-dasharray="4 3"/>`).join('')}
  ${rivals.filter(t=>C[t.city]).map(t=>`<rect x="${C[t.city].x-8}" y="${C[t.city].y-8}" width="16" height="16" rx="2.5" fill="#c62828" stroke="#fff" stroke-width="2"/>`).join('')}
  ${pins.filter(t=>C[t.city]).map(t=>`<circle cx="${C[t.city].x}" cy="${C[t.city].y}" r="8.5" fill="${t.c1}" stroke="#fff" stroke-width="2"/>`).join('')}
  ${hqC?`<circle cx="${hqC.x}" cy="${hqC.y}" r="14" fill="none" stroke="#ffd966" stroke-width="3"/><text x="${hqC.x}" y="${hqC.y+5}" text-anchor="middle" fill="#ffd966" stroke="#2b1b06" stroke-width=".8" font-size="16" font-weight="900">★</text>`:''}
 </svg>`;
}

function sportKeepsakeSVG(id){
 if(id==='nfl')return `<g transform="translate(860,348)">
  <ellipse cx="24" cy="22" rx="22" ry="13" fill="#6b3416" stroke="#361808" stroke-width="2" transform="rotate(-14 24 22)"/>
  <path d="M11 15Q24 22 37 26" stroke="#f5e6cc" stroke-width="2" fill="none"/>
  <path d="M17 15L15 21M23 17L21 23M29 19L27 25" stroke="#f5e6cc" stroke-width="1.7"/>
  <rect x="13" y="31" width="22" height="5" rx="2" fill="#b88930"/>
 </g>`;
 if(id==='nba')return `<g transform="translate(860,344)">
  <circle cx="22" cy="20" r="16" fill="#c75218" stroke="#4d1d06" stroke-width="2"/>
  <path d="M6 20H38M22 4V36M10 9Q22 20 10 31M34 9Q22 20 34 31" stroke="#4d1d06" stroke-width="1.4" fill="none"/>
  <rect x="12" y="34" width="20" height="5" rx="2" fill="#b88930"/>
 </g>`;
 if(id==='mlb')return `<g transform="translate(860,346)">
  <circle cx="22" cy="20" r="15" fill="#f7f4ec" stroke="#b5ada0" stroke-width="2"/>
  <path d="M12 10Q20 20 12 30M32 10Q24 20 32 30" stroke="#c22e26" stroke-width="1.7" stroke-dasharray="3 2" fill="none"/>
  <rect x="12" y="33" width="20" height="5" rx="2" fill="#b88930"/>
 </g>`;
 return `<g transform="translate(860,350)">
  <ellipse cx="22" cy="17" rx="17" ry="7" fill="#232933" stroke="#0d1016" stroke-width="1.8"/>
  <path d="M5 17V26C5 31 39 31 39 26V17" fill="#171b22" stroke="#0d1016" stroke-width="1.8"/>
  <rect x="9" y="30" width="26" height="5" rx="2" fill="#b88930"/>
 </g>`;
}

// Upright phone with a separate earpiece, used before desk sets arrived in the late 1920s
function candlestickSVG(x,c){
 return `<g class="phone-body" transform="translate(${x},0)">
  <ellipse cx="0" cy="534" rx="52" ry="12" fill="rgba(0,0,0,.28)"/>
  <path d="M-38 530C-38 516 -20 510 0 510S38 516 38 530C38 540 -38 540 -38 530Z" fill="${c.body}" stroke="${c.line}" stroke-width="2.5"/>
  <ellipse cx="0" cy="513" rx="19" ry="5" fill="var(--brass)"/>
  <rect x="-6.5" y="452" width="13" height="61" rx="4" fill="${c.body}" stroke="${c.line}" stroke-width="2"/>
  <rect x="-9" y="470" width="18" height="6" rx="2" fill="var(--brass)"/>
  <path d="M-8 473H-30V466" fill="none" stroke="var(--brass)" stroke-width="4.5" stroke-linecap="round"/>
  <path d="M-8 440L20 430V458L-8 452Z" fill="${c.body}" stroke="${c.line}" stroke-width="2"/>
  <ellipse cx="21" cy="444" rx="8" ry="17" fill="${c.lite}" stroke="${c.line}" stroke-width="2.5"/>
  <ellipse cx="22.5" cy="444" rx="4" ry="10" fill="${c.line}"/>
  <path d="M-33 516C-52 520 -56 532 -40 533" fill="none" stroke="${c.line}" stroke-width="2.5"/>
  <g class="phone-handset">
   <path d="M-37 462H-23L-25 506H-35Z" fill="${c.body}" stroke="${c.line}" stroke-width="2"/>
   <path d="M-35 463L-42 450H-18L-25 463Z" fill="${c.lite}" stroke="${c.line}" stroke-width="2"/>
   <rect x="-36" y="502" width="12" height="7" rx="2.5" fill="var(--brass)"/>
  </g>
 </g>`;
}

function phoneSVG(eraId,ringCount,year){
 if(year<1927)return candlestickSVG(112,{body:'#1b1f26',lite:'#323947',line:'#0c0e12'});
 if(eraId==='classic')return `<g class="phone-body" transform="translate(-52,0)">
  <ellipse cx="170" cy="532" rx="68" ry="15" fill="rgba(0,0,0,.28)"/>
  <path d="M118 525L131 468C134 458 142 452 153 452H187C198 452 206 458 209 468L222 525C224 532 218 538 210 538H130C122 538 116 532 118 525Z" fill="#1b1f26" stroke="#0c0e12" stroke-width="2.5"/>
  <rect x="147" y="446" width="11" height="16" rx="3" fill="#2f3642"/>
  <rect x="182" y="446" width="11" height="16" rx="3" fill="#2f3642"/>
  <circle cx="170" cy="500" r="21" fill="#e9e2d2" stroke="#9aa0aa" stroke-width="3"/>
  <circle cx="170" cy="500" r="8.5" fill="#1b1f26"/>
  ${[0,40,80,120,160,200].map(deg=>{const rad=(deg-60)*Math.PI/180;return `<circle cx="${(170+Math.cos(rad)*14.5).toFixed(1)}" cy="${(500+Math.sin(rad)*14.5).toFixed(1)}" r="2.8" fill="#262b34"/>`}).join('')}
  <g class="phone-handset">
   <path d="M108 446C108 431 136 423 170 423C204 423 232 431 232 446C232 456 222 464 211 462L202 451C190 447 150 447 138 451L129 462C118 464 108 456 108 446Z" fill="#232832" stroke="#0c0e12" stroke-width="2.5"/>
   <ellipse cx="121" cy="451" rx="11" ry="8" fill="#323947"/>
   <ellipse cx="219" cy="451" rx="11" ry="8" fill="#323947"/>
  </g>
 </g>`;
 if(eraId==='retro')return `<g class="phone-body" transform="translate(-52,0)">
  <ellipse cx="170" cy="534" rx="72" ry="14" fill="rgba(0,0,0,.28)"/>
  <path d="M108 526L122 452H220L232 526C233 533 228 538 220 538H120C112 538 107 533 108 526Z" fill="#d8cfb9" stroke="#7d735f" stroke-width="2.5"/>
  <rect x="150" y="466" width="58" height="44" rx="5" fill="#2c333d"/>
  ${[0,1,2].map(r=>[0,1,2,3].map(c=>`<rect x="${155+c*12.5}" y="${472+r*11}" width="8.5" height="7" rx="1.5" fill="${c===3?(ringCount?'#ef5350':'#66bb6a'):'#e8edf2'}"/>`).join('')).join('')}
  <g class="phone-handset">
   <rect x="116" y="438" width="26" height="92" rx="9" fill="#bfb49c" stroke="#706652" stroke-width="2.2"/>
   <rect x="122" y="454" width="14" height="58" rx="5" fill="#d8cfb9"/>
  </g>
 </g>`;
 return `<g class="phone-body" transform="translate(-52,0)">
  <ellipse cx="170" cy="534" rx="70" ry="13" fill="rgba(0,0,0,.28)"/>
  <rect x="112" y="446" width="118" height="90" rx="12" fill="#252d39" stroke="#0f141c" stroke-width="2.5"/>
  <rect x="148" y="458" width="72" height="32" rx="5" fill="#112336" stroke="#39526e" stroke-width="1.5"/>
  <text x="184" y="478" text-anchor="middle" fill="${ringCount?'#ff9089':'#89d2ff'}" font-family="Barlow,sans-serif" font-size="10" font-weight="700">${ringCount?`${ringCount} INCOMING`:'OWNER LINE'}</text>
  ${[0,1,2].map(r=>[0,1,2].map(c=>`<rect x="${154+c*19}" y="${498+r*10}" width="13" height="6" rx="2" fill="#465468"/>`).join('')).join('')}
  <g class="phone-handset">
   <rect x="118" y="452" width="24" height="78" rx="8" fill="#354050" stroke="#131922" stroke-width="2"/>
  </g>
 </g>`;
}

function redHotlineSVG(active,year){
 if(year<1927)return (active?'<circle cx="258" cy="488" r="50" fill="rgba(220,38,38,.22)" class="pulse-dot"/>':'')+candlestickSVG(256,{body:active?'#c81e1e':'#8f2323',lite:active?'#ef4444':'#b23a3a',line:'#4f0a0a'});
 return `<g transform="translate(-22,0)">
  <ellipse cx="296" cy="534" rx="58" ry="13" fill="rgba(0,0,0,.28)"/>
  ${active?`<circle cx="296" cy="488" r="52" fill="rgba(220,38,38,.22)" class="pulse-dot"/>`:''}
  <path d="M251 526L262 474C265 465 273 460 283 460H309C319 460 327 465 330 474L341 526C343 533 337 538 330 538H262C255 538 249 533 251 526Z" fill="${active?'#c81e1e':'#8f2323'}" stroke="#4f0a0a" stroke-width="2.5"/>
  <rect x="275" y="484" width="42" height="25" rx="4" fill="#2b0c0c" stroke="#d5a74a" stroke-width="1.6"/>
  <circle cx="296" cy="496.5" r="6" fill="${active?'#ff5252':'#6e2323'}" class="${active?'pulse-dot':''}"/>
  <rect x="277" y="454" width="9" height="14" rx="2.5" fill="#991b1b"/>
  <rect x="306" y="454" width="9" height="14" rx="2.5" fill="#991b1b"/>
  <g class="phone-handset">
   <path d="M242 453C242 438 266 431 296 431C326 431 350 438 350 453C350 462 341 469 331 467L323 457C313 453 279 453 269 457L261 467C251 469 242 462 242 453Z" fill="${active?'#dc2626':'#a32626'}" stroke="#540c0c" stroke-width="2.5"/>
   <ellipse cx="253" cy="457" rx="9" ry="7" fill="#ef4444"/>
   <ellipse cx="339" cy="457" rx="9" ry="7" fill="#ef4444"/>
  </g>
 </g>`;
}

function tvSVG(eraId,G,S,hasRecap,staffTier){
 const media=mediaOf(G.cal(S.season));
 if(media.kind!=='tv')return oldMediaSVG(media.kind,G,S,hasRecap,staffTier);
 const lastChamp=S.champs.at(-1);
 const line1=S.cover?.year===S.season?S.cover.lead:lastChamp?lastChamp.n:S.tvDeal?S.tvDeal.net:`${G.L.name} NETWORK`;
 const line2=S.cover?.year===S.season?'BREAKING NEWS':lastChamp?'DEFENDING CHAMPIONS':hasRecap?'NEW SEASON RECAP':S.tvDeal?`DEAL: $${S.tvDeal.annual}M/YR · TV ${Math.round(Math.min(100,S.tv))}`:`${G.tvOffers(S).length?'NO NETWORK DEAL':'NO NETWORKS YET'} · REACH ${Math.round(Math.min(100,S.tv))}`;
 if(eraId==='classic')return `<g>
  <line x1="1040" y1="126" x2="996" y2="78" stroke="#9aa7b8" stroke-width="3" stroke-linecap="round"/>
  <line x1="1062" y1="126" x2="1106" y2="74" stroke="#9aa7b8" stroke-width="3" stroke-linecap="round"/>
  <circle cx="996" cy="78" r="4" fill="#d5a74a"/>
  <circle cx="1106" cy="74" r="4" fill="#d5a74a"/>
  <rect x="938" y="126" width="228" height="170" rx="14" fill="#5e371f" stroke="${staffTier>=2?'#d5a74a':'#2c170b'}" stroke-width="3"/>
  <rect x="954" y="142" width="154" height="134" rx="18" fill="#172736" stroke="#9b8a74" stroke-width="3"/>
  <rect x="960" y="148" width="142" height="122" rx="13" fill="url(#tvGlow)"/>
  <circle cx="1136" cy="166" r="12" fill="#2a1b12" stroke="#d5a74a" stroke-width="2"/>
  <circle cx="1136" cy="200" r="12" fill="#2a1b12" stroke="#d5a74a" stroke-width="2"/>
  <rect x="1122" y="226" width="28" height="44" rx="4" fill="#3a2011"/>
  ${[0,1,2,3,4].map(i=>`<line x1="1126" y1="${234+i*7}" x2="1146" y2="${234+i*7}" stroke="#7e5536" stroke-width="2"/>`).join('')}
  <text x="1031" y="176" text-anchor="middle" fill="#89d4ff" font-family="Barlow,sans-serif" font-size="11" font-weight="800" letter-spacing="1.2">● ON AIR</text>
  <text x="1031" y="210" text-anchor="middle" fill="#fff" font-family="Barlow Condensed,sans-serif" font-size="18" font-weight="800">${esc(line1.slice(0,18))}</text>
  <text x="1031" y="236" text-anchor="middle" fill="#cfe6ff" font-family="Barlow,sans-serif" font-size="10.5" font-weight="700">${esc(line2)}</text>
 </g>`;
 if(eraId==='retro')return `<g>
  <rect x="936" y="122" width="232" height="174" rx="10" fill="#4f3321" stroke="${staffTier>=2?'#d5a74a':'#26160d'}" stroke-width="3"/>
  <rect x="952" y="136" width="174" height="136" rx="10" fill="#111a24" stroke="#6f7a87" stroke-width="2.5"/>
  <rect x="958" y="142" width="162" height="124" rx="6" fill="url(#tvGlow)"/>
  <rect x="1134" y="144" width="22" height="120" rx="4" fill="#232830"/>
  <circle cx="1145" cy="164" r="5" fill="#d9453c"/>
  <circle cx="1145" cy="184" r="4" fill="#9fb0c4"/>
  <circle cx="1145" cy="200" r="4" fill="#9fb0c4"/>
  <text x="1039" y="172" text-anchor="middle" fill="#ffd98c" font-family="Barlow,sans-serif" font-size="11" font-weight="800" letter-spacing="1.2">LIVE BROADCAST</text>
  <text x="1039" y="208" text-anchor="middle" fill="#fff" font-family="Barlow Condensed,sans-serif" font-size="19" font-weight="800">${esc(line1.slice(0,18))}</text>
  <text x="1039" y="234" text-anchor="middle" fill="#cfe6ff" font-family="Barlow,sans-serif" font-size="10.5" font-weight="700">${esc(line2)}</text>
 </g>`;
 return `<g>
  <rect x="928" y="118" width="248" height="158" rx="9" fill="#131922" stroke="${staffTier>=3?'#d5a74a':'#394557'}" stroke-width="3"/>
  <rect x="938" y="128" width="228" height="138" rx="4" fill="url(#tvGlow)"/>
  ${staffTier>=3?`<line x1="938" y1="242" x2="1166" y2="242" stroke="rgba(255,217,140,.28)" stroke-width="1.5"/><text x="1052" y="257" text-anchor="middle" fill="#ffd98c" font-family="Barlow,sans-serif" font-size="9.5" font-weight="700" letter-spacing="1.2">EXECUTIVE BROADCAST WALL</text>`:''}
  <rect x="1034" y="276" width="36" height="14" fill="#242c38"/>
  <rect x="1004" y="288" width="96" height="8" rx="3" fill="#323d4d"/>
  <circle cx="954" cy="144" r="4.5" fill="#ff5449" class="pulse-dot"/>
  <text x="966" y="148" fill="#ff9e96" font-family="Barlow,sans-serif" font-size="11" font-weight="800" letter-spacing="1">LIVE SPORTS DESK</text>
  <text x="1052" y="194" text-anchor="middle" fill="#fff" font-family="Barlow Condensed,sans-serif" font-size="22" font-weight="800">${esc(line1.slice(0,20))}</text>
  <text x="1052" y="222" text-anchor="middle" fill="#cfe6ff" font-family="Barlow,sans-serif" font-size="11.5" font-weight="700">${esc(line2)}</text>
 </g>`;
}

function oldMediaSVG(kind,G,S,hasRecap,staffTier){
 const reach=Math.round(Math.min(100,S.tv)),champ=S.champs.at(-1),trim=staffTier>=2?'#d5a74a':'#2c170b';
 const line1=champ&&(hasRecap||!S.tvDeal)?champ.n:S.tvDeal?S.tvDeal.net:`${G.L.name} ${kind==='wire'?'WIRE':'ON THE AIR'}`;
 const line2=S.cover?.year===S.season?'BREAKING NEWS':champ?'DEFENDING CHAMPIONS':hasRecap?'NEW SEASON RECAP':S.tvDeal?`$${S.tvDeal.annual}M/YR · REACH ${reach}`:`MEDIA REACH ${reach}`;
 if(kind==='wire')return `<g>
  <rect x="938" y="140" width="146" height="156" rx="5" fill="#5e371f" stroke="${trim}" stroke-width="3"/>
  <rect x="948" y="150" width="126" height="120" rx="2" fill="#26352e"/>
  <text x="1011" y="172" text-anchor="middle" fill="#ffd98c" font-family="Barlow,sans-serif" font-size="10.5" font-weight="800" letter-spacing="1.2">BY TELEGRAPH</text>
  <line x1="960" y1="181" x2="1062" y2="181" stroke="#8fa79a" stroke-width="1.2"/>
  <text x="1011" y="211" text-anchor="middle" fill="#f4f1e6" font-family="Barlow Condensed,sans-serif" font-size="16" font-weight="800">${esc(line1.slice(0,20))}</text>
  <text x="1011" y="238" text-anchor="middle" fill="#cfdcd4" font-family="Barlow,sans-serif" font-size="10" font-weight="700">${esc(line2)}</text>
  <rect x="1094" y="276" width="78" height="20" rx="4" fill="#3a2011" stroke="${trim}" stroke-width="2"/>
  <rect x="1108" y="266" width="50" height="10" rx="2" fill="var(--brass-dark)"/>
  <rect x="1130" y="222" width="6" height="44" fill="var(--brass)"/>
  <circle cx="1133" cy="224" r="17" fill="none" stroke="var(--brass)" stroke-width="5"/>
  <circle cx="1133" cy="224" r="6" fill="var(--brass-dark)"/>
  <rect x="1114" y="246" width="38" height="13" rx="3" fill="#2a1b12" stroke="var(--brass)" stroke-width="1.5"/>
  <path d="M1116 252C1098 252 1108 268 1098 274S1090 284 1097 292" fill="none" stroke="#f6f0dd" stroke-width="5"/>
  <path d="M1103 274V212C1103 172 1163 172 1163 212V274Z" fill="rgba(214,234,246,.18)" stroke="rgba(235,246,252,.75)" stroke-width="2"/>
  <circle cx="1133" cy="178" r="5" fill="rgba(235,246,252,.8)"/>
 </g>`;
 return `<g>
  <path d="M954 296V206C954 92 1150 92 1150 206V296Z" fill="#6b3d20" stroke="${trim}" stroke-width="3"/>
  <path d="M968 284V208C968 110 1136 110 1136 208V284Z" fill="none" stroke="#8d5730" stroke-width="2.5"/>
  <path d="M986 206C986 122 1118 122 1118 206Z" fill="#c9a877"/>
  <path d="M1052 143V206M1024 150V206M1080 150V206M998 172V206M1106 172V206M986 206C1000 170 1034 156 1052 143C1070 156 1104 170 1118 206" fill="none" stroke="#6b3d20" stroke-width="5"/>
  <rect x="974" y="212" width="156" height="42" rx="7" fill="#f3d58d" stroke="var(--brass-dark)" stroke-width="2.5"/>
  <text x="1052" y="230" text-anchor="middle" fill="#3a2011" font-family="Barlow Condensed,sans-serif" font-size="16" font-weight="800">${esc(line1.slice(0,22))}</text>
  <text x="1052" y="246" text-anchor="middle" fill="#6a3b1b" font-family="Barlow,sans-serif" font-size="10" font-weight="700">${esc(line2)}</text>
  ${[1000,1052,1104].map(x=>`<circle cx="${x}" cy="265" r="7" fill="#2a1b12" stroke="#d5a74a" stroke-width="1.8"/>`).join('')}
 </g>`;
}

function officeRoomSVG(ctx){
 const {G,S,M,freshRecap}=ctx;
 G.ensureOrg(S);
 const yrNum=G.cal(S.season);
 const era=eraOf(yrNum);
 const slots=slotInboxToMonths(G,S);
 const pendingCalls=S.inbox.filter(it=>!it.done&&isPhoneItem(it));
 const pendingHot=S.inbox.filter(it=>!it.done&&isHotlineItem(it));
 const pendingMemos=S.inbox.filter(it=>!it.done&&!isPhoneItem(it)&&!isHotlineItem(it));
 const totalPending=pendingCalls.length+pendingHot.length+pendingMemos.length;
 const bidsCount=S.phase==='end'?0:G.bidders(S).length;
 const yrTxt=G.slab(S.phase==='end'?S.season-1:S.season);
 const teamCount=G.teams(S).length;
 const staffLvl=Object.values(S.depts).reduce((a,b)=>a+b,0);
 const staffTier=staffLvl>=12?3:staffLvl>=8?2:1;
 const rivalName=S.rival?.name||G.L.rival?.id||'RIVAL';
 const rivalActive=!!S.rival;
 const hqShort=G.CITY[S.hq]?.a||S.hq.slice(0,3).toUpperCase();
 const shelf=G.trophyShelf(S);
 const unlockedPlaques=shelf.plaques.filter(p=>p.unlocked).length;
 const media=mediaOf(yrNum);
 const noTVDeal=!S.tvDeal&&S.phase!=='end'&&G.tvOffers(S).length>0;

 const calDots=MONTH_NAMES.map((mn,i)=>{
  const col=i%4,row=Math.floor(i/4);
  const cx=748+col*39, cy=182+row*30;
  const hasPend=slots[i].some(x=>!x.it.done);
  const hasDone=slots[i].length>0&&!hasPend;
  return `<g>
   <text x="${cx}" y="${cy}" text-anchor="middle" font-family="Barlow,sans-serif" font-size="9.5" font-weight="700" fill="${hasPend?'#c22e26':'var(--mut)'}">${mn.toUpperCase()}</text>
   ${hasPend?`<circle cx="${cx}" cy="${cy-3.5}" r="12" fill="none" stroke="#c22e26" stroke-width="2"/>`:hasDone?`<circle cx="${cx}" cy="${cy+7}" r="3" fill="#0f7a47"/>`:''}
  </g>`;
 }).join('');

 const sky=era.id==='classic'?'#8fb4cf':era.id==='retro'?'#749ec2':'#5b89b8';
 const sky2=era.id==='classic'?'#e7d6b5':era.id==='retro'?'#c5d6e6':'#b8d4ec';

 return `<svg class="room-svg" viewBox="0 0 1200 650" role="group" aria-label="${esc(G.L.full)} Commissioner's Office in ${esc(yrTxt)}, headquartered in ${esc(S.hq)}">
  <defs>
   <linearGradient id="wallGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--wall-top)"/><stop offset="100%" stop-color="var(--wall-bot)"/></linearGradient>
   <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${sky}"/><stop offset="100%" stop-color="${sky2}"/></linearGradient>
   <linearGradient id="tvGlow" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#142d4c"/><stop offset="100%" stop-color="#0b1829"/></linearGradient>
   <linearGradient id="deskGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--desk-top)"/><stop offset="100%" stop-color="var(--desk-front)"/></linearGradient>
   <radialGradient id="lampGlow" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#ffe599" stop-opacity="${staffTier>=2?'.46':'.34'}"/><stop offset="100%" stop-color="#ffe599" stop-opacity="0"/></radialGradient>
  </defs>

  <!-- Back wall & wainscoting (upgrades visually with Staff Tier) -->
  <rect x="0" y="0" width="1200" height="410" fill="url(#wallGrad)"/>
  <rect x="0" y="296" width="1200" height="114" fill="var(--wainscot)"/>
  <rect x="0" y="292" width="1200" height="8" fill="${staffTier>=2?'#b5862e':'#3a2315'}" opacity="${staffTier>=2?'.85':'.7'}"/>
  ${[40,210,380,550,720,890,1060].map(x=>`<rect x="${x}" y="310" width="126" height="80" rx="4" fill="none" stroke="${staffTier>=3?'rgba(213,167,74,.38)':staffTier>=2?'rgba(213,167,74,.2)':'rgba(255,255,255,.08)'}" stroke-width="${staffTier>=3?'2.5':'2'}"/>`).join('')}
  ${staffTier>=3?`<rect x="0" y="0" width="1200" height="10" fill="#b5862e" opacity=".45"/>`:''}

  <!-- Office Window (city-specific skyline for your current HQ!) -->
  <g class="ohot" data-station="hq" role="button" tabindex="0" aria-label="${esc(G.L.name)} Headquarters in ${esc(S.hq)}, click to move HQ or manage staff">
   <rect class="glow" x="14" y="48" width="190" height="270" rx="10" fill="none" stroke="#ffd98c" stroke-width="5"/>
   <rect x="20" y="54" width="178" height="248" rx="6" fill="#3d2517" stroke="${staffTier>=2?'#c5963a':'#22130b'}" stroke-width="3"/>
   <rect x="32" y="66" width="154" height="224" fill="url(#skyGrad)"/>
   ${citySkylineSVG(S.hq,era.id,yrNum)}
   ${yrNum%3===0?Array.from({length:38},(_,i)=>`<circle class="snow" cx="${39+i*47%136}" cy="${75+i*31%180}" r="1.7" fill="white" style="animation-delay:-${i%5}s"/>`).join(''):''}
   <line x1="109" y1="66" x2="109" y2="290" stroke="#3d2517" stroke-width="4.5"/>
   <line x1="32" y1="178" x2="186" y2="178" stroke="#3d2517" stroke-width="4.5"/>
   <rect x="14" y="298" width="190" height="10" rx="3" fill="#5b3823"/>
   <rect x="25" y="286" width="168" height="23" rx="11.5" class="tag-bg"/>
   <text x="109" y="301" class="tag-tx">★ HQ · ${esc(S.hq.toUpperCase())}</text>
  </g>

  <!-- STATION: OWNERS BOARDROOM DOOR PLAQUE (left wainscot wall) -->
  <g class="ohot" data-station="boardroom" role="button" tabindex="0" aria-label="Owners Boardroom: View owner vote tallies and lobby swing votes">
   <rect class="glow" x="16" y="316" width="186" height="52" rx="10" fill="none" stroke="#ffd98c" stroke-width="4"/>
   <rect x="22" y="320" width="174" height="44" rx="7" fill="#1b2d44" stroke="var(--brass)" stroke-width="2"/>
   <!-- Brass gavel icon -->
   <rect x="34" y="331" width="18" height="9" rx="2" fill="var(--brass)" transform="rotate(-24 43 336)"/>
   <line x1="45" y1="339" x2="60" y2="352" stroke="#d5a74a" stroke-width="3.5" stroke-linecap="round"/>
   <text x="122" y="339" text-anchor="middle" fill="#ffd98c" font-family="Barlow Condensed,sans-serif" font-size="14" font-weight="800" letter-spacing="1">BOARDROOM VOTE</text>
   <text x="122" y="354" text-anchor="middle" fill="#cfe2f7" font-family="Barlow,sans-serif" font-size="10" font-weight="700">${totalPending?`${totalPending} ON AGENDA`:'OWNERS ROLL CALL'}</text>
  </g>

  <!-- STATION: TROPHY CASE IN CREDENZA UNDER TV -->
  <g class="ohot" data-station="trophies" role="button" tabindex="0" aria-label="Trophy Case: ${S.champs.length} champions and ${unlockedPlaques} era plaques">
   <rect class="glow" x="916" y="300" width="270" height="68" rx="8" fill="none" stroke="#ffd98c" stroke-width="4"/>
   <rect x="920" y="303" width="262" height="64" rx="5" fill="#3a2214" stroke="#22120a" stroke-width="2.5"/>
   <rect x="932" y="308" width="238" height="32" rx="4" fill="#17202e" stroke="var(--brass-dark)" stroke-width="1.8"/>
   <!-- Miniature golden trophies & plaques -->
   ${[958,996,1034,1072,1110,1144].map((x,i)=>{
    const lit=i<Math.min(6,Math.max(1,S.champs.length+unlockedPlaques));
    return `<g opacity="${lit?1:.25}"><path d="M${x-6} 314H${x+6}L${x+3.5} 326H${x-3.5}Z" fill="#ffd966"/><rect x="${x-2}" y="326" width="4" height="6" fill="#d5a74a"/><rect x="${x-5.5}" y="332" width="11" height="3.5" rx="1" fill="#b5862e"/></g>`;
   }).join('')}
   <rect x="952" y="343" width="198" height="21" rx="10.5" class="tag-bg"/>
   <text x="1051" y="357" class="tag-tx" style="font-size:12px">TROPHIES · ${S.champs.length} CUPS · ${unlockedPlaques} PLAQUES</text>
  </g>

  <!-- STATION 1: FRAMED WALL MAP WITH CLEAR LEAGUE PLAQUE -->
  <g class="ohot" data-station="map" role="button" tabindex="0" aria-label="${esc(G.L.name)} Wall Map: ${teamCount} teams${rivalActive?`, ${S.rival.teams.length} ${S.rival.name} rivals`:''}${bidsCount?`, ${bidsCount} expansion bids`:''}">
   <rect class="glow" x="218" y="42" width="474" height="292" rx="12" fill="none" stroke="#ffd98c" stroke-width="5"/>
   <rect x="224" y="54" width="462" height="274" rx="8" fill="#4e2e1b" stroke="#241309" stroke-width="3"/>
   <rect x="233" y="64" width="444" height="254" rx="3" fill="none" stroke="var(--brass)" stroke-width="2"/>
   ${miniWallMap(G,S)}
   <rect x="316" y="40" width="278" height="26" rx="6" fill="#17283c" stroke="var(--brass)" stroke-width="2"/>
   <text x="455" y="57" text-anchor="middle" fill="#ffd98c" font-family="Barlow Condensed,sans-serif" font-size="14.5" font-weight="800" letter-spacing="1.4">${esc(G.L.full.toUpperCase())} (${esc(G.L.name)})</text>
   <rect x="332" y="304" width="246" height="24" rx="12" class="tag-bg"/>
   <text x="455" y="320" class="tag-tx">${esc(G.L.name)} MAP · ${teamCount} TEAMS${rivalActive?` VS ${S.rival.name}`:''}</text>
   ${bidsCount?`<g><rect x="606" y="42" width="84" height="25" rx="12.5" class="badge-bg gold"/><text x="648" y="58" class="badge-tx">${bidsCount} ${bidsCount===1?'BID':'BIDS'}</text></g>`:''}
  </g>

  <!-- STATION 2: CURRENT-YEAR WALL CALENDAR -->
  <g class="ohot" data-station="calendar" role="button" tabindex="0" aria-label="Wall Calendar for ${esc(yrTxt)}${totalPending?`, ${totalPending} items remaining`:', ready to play season'}">
   <rect class="glow" x="714" y="48" width="194" height="264" rx="12" fill="none" stroke="#ffd98c" stroke-width="5"/>
   <rect x="720" y="54" width="182" height="252" rx="8" fill="var(--cal-paper)" stroke="#8b7d6b" stroke-width="2.5"/>
   <path d="M720 62C720 57.5 723.5 54 728 54H894C898.5 54 902 57.5 902 62V96H720V62Z" fill="#b82923"/>
   ${[746,778,811,844,876].map(x=>`<rect x="${x-3}" y="46" width="6" height="16" rx="3" fill="#d5a74a" stroke="#6f5016" stroke-width="1"/>`).join('')}
   <text x="811" y="81" text-anchor="middle" fill="#fff" font-family="Barlow,sans-serif" font-size="11.5" font-weight="800" letter-spacing="1.4">${esc(G.L.name)} CALENDAR</text>
   <text x="811" y="148" text-anchor="middle" fill="var(--ink)" font-family="Barlow Condensed,sans-serif" font-size="52" font-weight="800">${esc(yrTxt)}</text>
   <line x1="736" y1="160" x2="886" y2="160" stroke="var(--line)" stroke-width="1.5"/>
   ${calDots}
   <rect x="735" y="276" width="152" height="24" rx="12" class="tag-bg"/>
   <text x="811" y="292" class="tag-tx">${esc(yrTxt)} CALENDAR</text>
   ${totalPending?`<g><rect x="850" y="42" width="60" height="26" rx="13" class="badge-bg"/><text x="880" y="59" class="badge-tx">${totalPending} LEFT</text></g>`:`<g><rect x="844" y="42" width="66" height="26" rx="13" class="badge-bg ok"/><text x="877" y="59" class="badge-tx">READY ✓</text></g>`}
  </g>

  <!-- STATION 3: WIRE DESK / RADIO / TV & NETWORK DEALS -->
  <g class="ohot" data-station="tv" role="button" tabindex="0" aria-label="${media.title}: Season recap, standings and reach ${Math.round(Math.min(100,S.tv))}">
   <rect class="glow" x="924" y="114" width="256" height="186" rx="14" fill="none" stroke="#ffd98c" stroke-width="5"/>
   ${tvSVG(era.id,G,S,freshRecap,staffTier)}
   <rect x="${media.kind==='radio'?958:970}" y="275" width="${media.kind==='radio'?188:164}" height="22" rx="11" class="tag-bg"/>
   <text x="1052" y="290" class="tag-tx">${media.title.toUpperCase()} · ${S.tvDeal?'ON DEAL':noTVDeal?'NEGOTIATE':'STANDINGS'}</text>
   ${freshRecap?`<g><rect x="1102" y="106" width="76" height="25" rx="12.5" class="badge-bg"/><text x="1140" y="122" class="badge-tx">RECAP</text></g>`:noTVDeal?`<g><rect x="1096" y="106" width="82" height="25" rx="12.5" class="badge-bg gold"/><text x="1137" y="122" class="badge-tx">${media.kind==='radio'?'RADIO':'TV'} DEAL</text></g>`:''}
  </g>

  <!-- EXECUTIVE DESK FOREGROUND -->
  <g aria-hidden="true">
   <polygon points="0,418 46,368 1154,368 1200,418 1200,650 0,650" fill="url(#deskGrad)"/>
   <line x1="46" y1="368" x2="1154" y2="368" stroke="${staffTier>=2?'#d5a74a':'#96623d'}" stroke-width="${staffTier>=2?'4':'3'}"/>
   <rect x="0" y="594" width="1200" height="56" fill="#25140b"/>
   ${staffTier>=3?`<line x1="0" y1="595" x2="1200" y2="595" stroke="#d5a74a" stroke-width="2.5" opacity=".7"/>`:''}
   <rect x="348" y="394" width="496" height="194" rx="10" fill="${S.decor==='navy'?'#193348':S.decor==='wine'?'#66313a':'var(--blotter)'}" stroke="${staffTier>=2?'#c5963a':'#10291c'}" stroke-width="3"/>
   <rect x="358" y="404" width="476" height="174" rx="6" fill="none" stroke="rgba(255,255,255,.15)" stroke-width="1.5" stroke-dasharray="6 4"/>
   <!-- Banker's lamp -->
   <circle cx="364" cy="396" r="88" fill="url(#lampGlow)"/>
   <rect x="346" y="384" width="36" height="9" rx="4" fill="var(--brass)"/>
   <rect x="360" y="346" width="7" height="40" fill="var(--brass-dark)"/>
   <path d="M336 348C340 328 388 328 392 348Z" fill="#176944" stroke="#0d3d27" stroke-width="2"/>
   ${sportKeepsakeSVG(G.L.id)}
  </g>

  <!-- STATION 4: OWNER DESK TELEPHONE -->
  <g class="ohot ${pendingCalls.length?'ringing':''}" data-station="phone" role="button" tabindex="0" aria-label="Owner Phone: Call ${esc(G.L.name)} owners${pendingCalls.length?`, ${pendingCalls.length} incoming calls`:''}">
   <rect class="glow" x="30" y="406" width="172" height="176" rx="16" fill="none" stroke="#ffd98c" stroke-width="5"/>
   ${phoneSVG(era.id,pendingCalls.length,yrNum)}
   <rect x="38" y="556" width="154" height="25" rx="12.5" class="tag-bg"/>
   <text x="115" y="573" class="tag-tx">OWNERS PHONE</text>
   ${pendingCalls.length?`<g><rect x="124" y="404" width="76" height="26" rx="13" class="badge-bg"/><text x="162" y="421" class="badge-tx">${pendingCalls.length} ${pendingCalls.length===1?'CALL':'CALLS'}</text></g>`:`<g><rect x="136" y="404" width="60" height="24" rx="12" class="badge-bg ok"/><text x="166" y="420" class="badge-tx">${yrNum<1927?'CALL':'DIAL'}</text></g>`}
  </g>

  <!-- STATION 5: RED HOTLINE PHONE (RIVAL LEAGUE: AFL / ABA) -->
  <g class="ohot ${rivalActive||pendingHot.length?'ringing':''}" data-station="hotline" role="button" tabindex="0" aria-label="Red Hotline Phone to rival league ${esc(rivalName)}${rivalActive?', active rival league':', standby'}">
   <rect class="glow" x="206" y="406" width="136" height="176" rx="16" fill="none" stroke="#ff8a80" stroke-width="5"/>
   ${redHotlineSVG(rivalActive||pendingHot.length>0,yrNum)}
   <rect x="206" y="556" width="136" height="25" rx="12.5" class="tag-bg" style="${rivalActive?'fill:#991b1b':''}"/>
   <text x="274" y="573" class="tag-tx">RED LINE · ${esc(rivalName)}</text>
   ${rivalActive?`<g><rect x="266" y="404" width="76" height="26" rx="13" class="badge-bg"/><text x="304" y="421" class="badge-tx">${pendingHot.length?'HOTLINE!':`${S.rival.teams.length} CLUBS`}</text></g>`:`<g><rect x="272" y="404" width="68" height="24" rx="12" class="badge-bg gold"/><text x="306" y="420" class="badge-tx">WATCH</text></g>`}
  </g>

  <!-- STATION 6: BRASS INBOX TRAY & DESK MEMOS -->
  <g class="ohot" data-station="inbox" role="button" tabindex="0" aria-label="Desk Inbox: ${pendingMemos.length} league memos pending">
   <rect class="glow" x="352" y="408" width="170" height="174" rx="14" fill="none" stroke="#ffd98c" stroke-width="5"/>
   <rect x="360" y="438" width="154" height="112" rx="8" fill="#472816" stroke="#221209" stroke-width="2.5"/>
   <rect x="370" y="426" width="134" height="102" rx="4" fill="#e8d6ab" stroke="#b39c68" stroke-width="1.6" transform="rotate(-1.5 437 477)"/>
   <rect x="374" y="431" width="126" height="100" rx="4" fill="#fbf7ec" stroke="#c8bfa9" stroke-width="1.6"/>
   <rect x="384" y="445" width="62" height="9" rx="2" fill="${pendingMemos.length?'#c22e26':'#0f7a47'}"/>
   <rect x="384" y="464" width="104" height="6" rx="2" fill="#bfc6d1"/>
   <rect x="384" y="478" width="90" height="6" rx="2" fill="#d4dae3"/>
   <rect x="384" y="492" width="78" height="6" rx="2" fill="#d4dae3"/>
   <rect x="394" y="532" width="86" height="14" rx="3" fill="var(--brass)"/>
   <text x="437" y="542" text-anchor="middle" fill="#2b1b06" font-family="Barlow,sans-serif" font-size="8.5" font-weight="800" letter-spacing="1">INBOX TRAY</text>
   <rect x="368" y="556" width="138" height="25" rx="12.5" class="tag-bg"/>
   <text x="437" y="573" class="tag-tx">DESK INBOX</text>
   ${pendingMemos.length?`<g><rect x="444" y="404" width="76" height="26" rx="13" class="badge-bg"/><text x="482" y="421" class="badge-tx">${pendingMemos.length} ${pendingMemos.length===1?'MEMO':'MEMOS'}</text></g>`:`<g><rect x="452" y="404" width="68" height="24" rx="12" class="badge-bg ok"/><text x="486" y="420" class="badge-tx">CLEAR ✓</text></g>`}
  </g>

  <!-- STATION 7: MORNING NEWSPAPER (DAILY PRESS) -->
  <g class="ohot" data-station="press" role="button" tabindex="0" aria-label="Morning Newspaper: Read latest ${esc(G.L.name)} headlines and fan pulse">
   <rect class="glow" x="528" y="410" width="144" height="172" rx="14" fill="none" stroke="#ffd98c" stroke-width="5"/>
   <g transform="rotate(2 600 486)">
    <rect x="538" y="424" width="124" height="122" rx="4" fill="#ece5d3" stroke="#9e947d" stroke-width="2"/>
    <rect x="544" y="430" width="112" height="110" rx="2" fill="#f9f5ea"/>
    <line x1="552" y1="448" x2="648" y2="448" stroke="#222" stroke-width="2.5"/>
    <text x="600" y="443" text-anchor="middle" fill="#1c2028" font-family="Georgia,serif" font-size="9.5" font-weight="700">SPORTS DAILY</text>
    <text x="600" y="465" font-family="Georgia" text-anchor="middle" font-size="8" font-weight="bold" textLength="94" lengthAdjust="spacingAndGlyphs" fill="#232833">${esc(G.pressEdition(S).lead.slice(0,25))}</text>
    <rect x="552" y="476" width="44" height="34" rx="2" fill="#c7c0ae"/>
    <rect x="602" y="476" width="46" height="6" rx="1" fill="#8b929e"/>
    <rect x="602" y="486" width="46" height="6" rx="1" fill="#adb4bf"/>
    <rect x="602" y="496" width="38" height="6" rx="1" fill="#adb4bf"/>
    <rect x="552" y="518" width="96" height="5" rx="1" fill="#adb4bf"/>
    <rect x="552" y="527" width="80" height="5" rx="1" fill="#c7cdd6"/>
   </g>
   <rect x="536" y="556" width="128" height="25" rx="12.5" class="tag-bg"/>
   <text x="600" y="573" class="tag-tx">DAILY PRESS</text>
  </g>

  <!-- STATION 8: LEAGUE FINANCE LEDGER -->
  <g class="ohot" data-station="ledger" role="button" tabindex="0" aria-label="League Ledger: Fund ${M(S.fund)}">
   <rect class="glow" x="678" y="410" width="160" height="172" rx="14" fill="none" stroke="#ffd98c" stroke-width="5"/>
   <rect x="686" y="426" width="144" height="122" rx="6" fill="#2a3d34" stroke="#14211b" stroke-width="2.5"/>
   <rect x="693" y="434" width="63" height="106" rx="2" fill="#f5f1e4"/>
   <rect x="760" y="434" width="63" height="106" rx="2" fill="#f9f5ea"/>
   <line x1="758" y1="432" x2="758" y2="542" stroke="#9e927a" stroke-width="2"/>
   <text x="724" y="454" text-anchor="middle" fill="#466153" font-family="Barlow,sans-serif" font-size="8" font-weight="800">FUND</text>
   <text x="724" y="492" text-anchor="middle" fill="${S.fund<0?'#b3261e':'#135e3c'}" font-family="Barlow Condensed,sans-serif" font-size="24" font-weight="800">${esc(M(S.fund))}</text>
   <text x="791" y="454" text-anchor="middle" fill="#466153" font-family="Barlow,sans-serif" font-size="8" font-weight="800">GRADE</text>
   <text x="791" y="492" text-anchor="middle" fill="#17385c" font-family="Barlow Condensed,sans-serif" font-size="24" font-weight="800">${G.verdict(S).score}</text>
   <rect x="688" y="556" width="140" height="25" rx="12.5" class="tag-bg"/>
   <text x="758" y="573" class="tag-tx">LEDGER · ${esc(M(S.fund))}</text>
  </g>

  <!-- STATION 9: HQ & STAFF DEPARTMENTS BINDER -->
  <g class="ohot" data-station="hq" role="button" tabindex="0" aria-label="HQ and Staff: ${esc(S.hq)}, Staff level ${staffLvl} of 16">
   <rect class="glow" x="844" y="404" width="152" height="178" rx="14" fill="none" stroke="#ffd98c" stroke-width="5"/>
   <rect x="852" y="422" width="136" height="128" rx="8" fill="#1c3554" stroke="#0d1b2d" stroke-width="2.5"/>
   <rect x="860" y="432" width="120" height="108" rx="4" fill="#f4f6fa"/>
   <rect x="860" y="432" width="120" height="24" rx="3" fill="#173459"/>
   <text x="920" y="448" text-anchor="middle" fill="#ffd98c" font-family="Barlow Condensed,sans-serif" font-size="12.5" font-weight="800" letter-spacing="1">${esc(G.L.name)} HQ &amp; STAFF</text>
   <text x="920" y="476" text-anchor="middle" fill="#14182a" font-family="Barlow Condensed,sans-serif" font-size="19" font-weight="800">★ ${esc(hqShort)}</text>
   ${Object.entries(S.depts).map(([k,lv],idx)=>{
    const y=488+idx*12;
    return `<rect x="872" y="${y}" width="96" height="7" rx="3" fill="#dce2ec"/><rect x="872" y="${y}" width="${Math.round(96*lv/4)}" height="7" rx="3" fill="#1957a5"/>`;
   }).join('')}
   <rect x="848" y="556" width="144" height="25" rx="12.5" class="tag-bg"/>
   <text x="920" y="573" class="tag-tx">HQ &amp; STAFF · ${staffLvl}/16</text>
  </g>

  <!-- STATION 10: RECORD BOOKS / ARCHIVES -->
  <g class="ohot" data-station="records" role="button" tabindex="0" aria-label="League Archives: Teams, Venues, Champions, Rivalries, History">
   <rect class="glow" x="1002" y="388" width="176" height="194" rx="14" fill="none" stroke="#ffd98c" stroke-width="5"/>
   <rect x="1012" y="402" width="156" height="150" rx="8" fill="#4d2d1b" stroke="#24130a" stroke-width="2.5"/>
   <rect x="1022" y="416" width="25" height="122" rx="3" fill="#1c3c63" stroke="#0e1e33" stroke-width="1.4"/>
   <rect x="1050" y="420" width="25" height="118" rx="3" fill="#165a3c" stroke="#0c2e1f" stroke-width="1.4"/>
   <rect x="1078" y="416" width="25" height="122" rx="3" fill="#7c2822" stroke="#3e120f" stroke-width="1.4"/>
   <rect x="1106" y="422" width="25" height="116" rx="3" fill="#5e4324" stroke="#2f2111" stroke-width="1.4"/>
   <rect x="1134" y="418" width="24" height="120" rx="3" fill="#2c3e50" stroke="#141e28" stroke-width="1.4"/>
   ${[['TEAMS',1034.5],['VENUES',1062.5],['CHAMPS',1090.5],['RIVALS',1118.5],['LOG',1146]].map(([lbl,x])=>`<text x="${x}" y="480" text-anchor="middle" fill="#f7e2b0" font-family="Barlow Condensed,sans-serif" font-size="10.5" font-weight="700" transform="rotate(-90 ${x} 480)">${lbl}</text>`).join('')}
   <rect x="1020" y="556" width="140" height="25" rx="12.5" class="tag-bg"/>
   <text x="1090" y="573" class="tag-tx">ARCHIVES</text>
  </g>
 </svg>`;
}

function deskStrip(ctx){
 const {G,S,M,sg}=ctx;
 const d=S.report?.d||{};
 const calls=S.inbox.filter(i=>!i.done&&isPhoneItem(i)).length;
 const hot=S.inbox.filter(i=>!i.done&&isHotlineItem(i)).length;
 const memos=S.inbox.filter(i=>!i.done&&!isPhoneItem(i)&&!isHotlineItem(i)).length;
 const yr=yearLabel(G,S);

 let cta='';
 if(S.phase!=='end'){
  if(hot)cta=`<button class="go" style="background:#b91c1c;border-color:#b91c1c" data-station="hotline">Answer Red Phone (${S.rival?.name||'Rival'})</button>`;
  else if(calls)cta=`<button class="go" data-station="phone">Pick up phone (${calls} ${calls===1?'call':'calls'})</button>`;
  else if(memos)cta=`<button class="go" data-station="inbox">Open desk inbox (${memos} ${memos===1?'memo':'memos'})</button>`;
  else cta=`<button class="go" id="play">Play ${esc(yr)} season →</button>`;
 }

 const stat=(label,val,delta,pct,color)=>`<div class="desk-stat"><span>${label}</span><b>${val}</b>${delta&&Math.round(delta)?`<small class="${delta>0?'up':'dn'}">${sg(delta)}</small>`:''}${pct!=null?`<i style="--v:${Math.max(0,Math.min(100,pct))}%;--c:${color||'#6bb3ff'}"></i>`:''}</div>`;
 return `<div class="desk-strip">
  ${stat('Popularity',Math.round(S.pop),d.pop,S.pop,'#6bb3ff')}
  ${stat('Owner support',Math.round(S.sup),d.sup,S.sup,S.sup<30?'#ff7c75':'#7ee5b3')}
  <div class="desk-stat"><span>League fund</span><b class="${S.fund<0?'dn':''}">${esc(M(S.fund))}</b></div>
  ${stat(mediaOf(G.cal(S.season)).reach,Math.round(Math.min(100,S.tv)),0,Math.min(100,S.tv),'#ffd98c')}
  <div class="desk-cta">${cta}</div>
 </div>`;
}

function stationDock(ctx){
 const {G,S,M,station,freshRecap}=ctx;
 G.ensureOrg(S);
 const calls=S.inbox.filter(i=>!i.done&&isPhoneItem(i)).length;
 const hot=S.inbox.filter(i=>!i.done&&isHotlineItem(i)).length;
 const memos=S.inbox.filter(i=>!i.done&&!isPhoneItem(i)&&!isHotlineItem(i)).length;
 const totalLeft=calls+hot+memos;
 const bids=S.phase==='end'?0:G.bidders(S).length;
 const yr=G.slab(S.phase==='end'?S.season-1:S.season);
 const rivalName=S.rival?.name||G.L.rival?.id||'Rival';
 const staffLvl=Object.values(S.depts).reduce((a,b)=>a+b,0);
 const canDeal=!S.tvDeal&&S.phase!=='end'&&G.tvOffers(S).length>0;
 const unlocked=G.trophyShelf(S).plaques.filter(p=>p.unlocked).length;

 const items=[
  {id:'calendar',k:'Wall',title:`${yr} Calendar`,sub:totalLeft?`${totalLeft} on schedule`:'Ready to play',pill:totalLeft?`${totalLeft}`:'Ready',pillCls:totalLeft?'':'ok',urgent:false},
  {id:'phone',k:'Desk',title:'Owners Phone',sub:calls?`${calls} pending`:`${S.callsLeft??2} calls left`,pill:calls?`${calls}`:'',pillCls:'',urgent:calls>0},
  {id:'hotline',k:'Red Line',title:`${rivalName} Hotline`,sub:S.rival?`Str ${Math.round(S.rival.str)} · ${S.rival.teams.length} clubs`:'Rival watch',pill:S.rival?(hot?'LIVE':`${S.rival.teams.length}`):'Watch',pillCls:S.rival?'':'gold',urgent:!!S.rival},
  {id:'map',k:'Wall',title:`${G.L.name} Map`,sub:`${G.teams(S).length} clubs · Enemies`,pill:bids?`${bids} bids`:'',pillCls:'gold',urgent:false},
  {id:'tv',k:'Credenza',title:mediaOf(G.cal(S.season)).title,sub:S.tvDeal?`${S.tvDeal.net}`:canDeal?'Negotiate a deal':'Recap & standings',pill:freshRecap?'Recap':(canDeal?'Deal':''),pillCls:freshRecap?'info':'gold',urgent:false},
  {id:'boardroom',k:'Door',title:'Boardroom',sub:totalLeft?`${totalLeft} vote items`:'Owners roll call',pill:totalLeft?`${totalLeft}`:'',pillCls:'info',urgent:false},
  {id:'inbox',k:'Desk',title:'Desk Inbox',sub:memos?`${memos} unread`:'All clear',pill:memos?`${memos}`:'',pillCls:'',urgent:memos>0},
  {id:'press',k:'Desk',title:'Daily Press',sub:'Headlines & pulse',pill:'',pillCls:'',urgent:false},
  {id:'hq',k:'Office',title:'HQ & Staff',sub:`${S.hq} · Lv ${staffLvl}/16`,pill:`${staffLvl}/16`,pillCls:'info',urgent:false},
  {id:'trophies',k:'Shelf',title:'Trophy Case',sub:`${S.champs.length} cups · ${unlocked} plaques`,pill:S.champs.length?`${S.champs.length}`:'',pillCls:'gold',urgent:false},
  {id:'ledger',k:'Desk',title:'Ledger',sub:`Fund ${M(S.fund)}`,pill:`${G.verdict(S).score}`,pillCls:'info',urgent:S.fund<0},
  {id:'records',k:'Shelf',title:'Archives',sub:'Teams · Venues · Log',pill:'',pillCls:'',urgent:false}
 ];
 return `<nav class="station-dock" aria-label="Office stations">${items.map(it=>`<button class="dock-btn ${it.urgent?'urgent':''} ${station===it.id?'active':''}" data-station="${it.id}">
  <span class="dock-k">${it.k}</span><strong>${esc(it.title)}</strong><span class="dock-sub">${esc(it.sub)}</span>
  ${it.pill?`<span class="dock-pill ${it.pillCls}">${esc(it.pill)}</span>`:''}
 </button>`).join('')}</nav>`;
}

function renderCalendarBody(ctx){
 const {G,S,inboxCard,calFocusIdx}=ctx;
 const slots=slotInboxToMonths(G,S);
 const months=SPORT_CAL[G.L.id]||SPORT_CAL.nfl;
 const yr=G.slab(S.season);
 const left=S.inbox.filter(i=>!i.done).length;
 const bids=G.bidders(S);
 const playMonth=G.L.id==='nfl'?11:G.L.id==='mlb'?9:4;
 const expMonth=G.L.id==='nfl'?3:5;

 const focusItem=calFocusIdx!=null&&S.inbox[calFocusIdx]?inboxCard(S.inbox[calFocusIdx],calFocusIdx):'';

 return `<div class="cal-header-card">
  <div>
   <span class="kicker">Current year only · ${S.cal?'1-year calendar':'Term '+(S.term+1)}</span>
   <div class="cal-year-big">${esc(yr)} ${esc(G.L.name)} Calendar</div>
   <p>${left?`${left} ${left===1?'decision':'decisions'} circled on this year’s calendar. Handle each item to advance.`:`All ${yr} business is settled. Play the season when ready.`}</p>
  </div>
  ${S.phase!=='end'?`<button class="go" data-play ${left?'':'style="background:#ffda91;color:#10243c;border-color:#ffda91"'}>${left?`Jump to next item (${left} left)`:`Play ${esc(yearLabel(G,S))} Season →`}</button>`:''}
 </div>
 ${focusItem?`<div class="cal-focus" style="margin-bottom:16px"><div class="row" style="justify-content:space-between;margin-bottom:8px"><span class="kicker">Selected calendar item</span><button data-cal-clear>Hide item</button></div>${focusItem}</div>`:''}
 <div class="cal-grid">
  ${months.map(([beat,desc],m)=>{
   const items=slots[m];
   const hasPending=items.some(x=>!x.it.done);
   const allDone=items.length>0&&!hasPending;
   const isPlay=m===playMonth;
   return `<article class="cal-month ${hasPending?'has-pending':allDone?'is-done':''} ${isPlay&&!hasPending?'is-play':''}">
    <div class="cal-month-top"><span>${MONTH_NAMES[m]} ${esc(String(G.cal(S.season)+(G.L.off&&m<6?1:0)))}</span><span>${hasPending?'● Action':isPlay?'Season':''}</span></div>
    <div class="cal-month-body">
     <div class="cal-beat">${esc(beat)}</div>
     <div class="cal-note">${esc(desc)}</div>
     ${items.map(({it,idx})=>{
      const d=it.done?null:G.describe(S,it);
      const ttl=it.done?it.title:d.title;
      return `<button class="cal-chip ${it.done?'done':'pending'}" data-cal-item="${idx}"><span>${esc(ttl)}</span><span>${it.done?'✓':'Open'}</span></button>`;
     }).join('')}
     ${m===expMonth&&bids.length&&S.phase!=='end'?`<button class="cal-chip" data-station="map"><span>${bids.length} expansion ${bids.length===1?'bid':'bids'}</span><span>Map →</span></button>`:''}
     ${isPlay&&!left&&S.phase!=='end'?`<button class="go" data-play style="margin-top:auto;padding:7px 10px;min-height:34px;font-size:13px">Play ${esc(yearLabel(G,S))} →</button>`:''}
    </div>
   </article>`;
  }).join('')}
 </div>`;
}

function renderPhoneBody(ctx){
 const {G,S,M,word,ppl,mk,inboxCard,phoneTeamId,lastCallMsg,pushing,homeLine}=ctx;
 const incoming=S.inbox.map((it,idx)=>({it,idx})).filter(x=>isPhoneItem(x.it));
 const pendingIncoming=incoming.filter(x=>!x.it.done);
 const teams=G.teams(S).slice().sort((a,b)=>{
  const au=pendingIncoming.some(x=>x.it.t===a.id)?1:0;
  const bu=pendingIncoming.some(x=>x.it.t===b.id)?1:0;
  return bu-au||a.health-b.health;
 });
 const activeTeam=S.teams[phoneTeamId]||teams[0];
 const y=Math.min(S.season,G.L.last);
 const live=S.phase!=='end';
 const calledMap=S.called||{};
 const callsLeft=S.callsLeft??2;

 let consoleHTML='';
 if(activeTeam){
  const t=activeTeam, h=word(t.health), mood=G.ownerMood(S,t);
  const pc=G.pushCost(S,t), ac=G.arenaCost(S);
  const canCheck=!calledMap[t.id]&&callsLeft>0&&live;
  const canRally=calledMap[t.id]!=='rally'&&S.fund>=4&&live;
  const tg=pushing===t.id?G.targets(S,t,6).concat(G.openCities(S).map(x=>x.c).filter(x=>x!==t.city)).filter((x,i,a)=>a.indexOf(x)===i).slice(0,8):[];
  consoleHTML=`<div class="phone-console">
   <div class="row" style="justify-content:space-between">
    <h3 style="display:flex;align-items:center;gap:8px"><span class="sw" style="background:${t.c1};margin:0"></span>${esc(t.name)} Owner</h3>
    <span class="era-tag">${esc(t.city)}</span>
   </div>
   <p class="sm mut" style="margin-top:4px">${homeLine(t)}</p>
   ${ownerCard(t,live)}
   <div class="quote-bubble">${esc(mood.line)}</div>
   ${lastCallMsg&&lastCallMsg.id===t.id?`<div class="call-result">${esc(lastCallMsg.say)}</div>`:''}
   <div class="facts">
    <div><span>Finances</span><b style="color:${h[1]}">${h[0]} (${Math.round(t.health)})</b></div>
    <div><span>Fans</span><b>${Math.round(t.fans)}/100</b></div>
    <div><span>Market</span><b>${mk(G.market(S,t.city,y,0))} (${ppl(G.pop(t.city,y))})</b></div>
    <div><span>${G.ven[0].toUpperCase()+G.ven.slice(1)} age</span><b>${t.arena>=y?'Brand new':`${y-t.arena} yrs`}</b></div>
   </div>
   ${live?`<div class="opts">
    <button data-call-owner="${t.id}" data-call-kind="checkin" ${canCheck?'':'disabled'}>
     <span>Call owner to check in &amp; lobby vote</span>
     <span class="fx">${calledMap[t.id]?'Already spoke this year (backs you in Boardroom)':callsLeft>0?`Free · ${callsLeft} left this year · Owners +1–2`:'No free calls left this year'}</span>
    </button>
    <button data-call-owner="${t.id}" data-call-kind="rally" ${canRally?'':'disabled'}>
     <span>Offer league marketing blitz for ${esc(t.city)}</span>
     <span class="fx">${calledMap[t.id]==='rally'?'Done this year':'−$4M · Fans +5 · Finances +5 · Owners +1'}</span>
    </button>
    <button data-build="${t.id}" ${S.fund<ac||y-t.arena<8?'disabled':''}>
     <span>Offer league money for a new ${esc(G.ven)}</span>
     <span class="fx">${y-t.arena<8?'Venue is still recent':`${M(-ac)} · Finances +12 · Fans +5`}</span>
    </button>
    <button data-push="${t.id}" ${S.pushed||S.sup<pc?'disabled':''} aria-expanded="${pushing===t.id}">
     <span>Call owner to urge relocation</span>
     <span class="fx">${S.pushed?'Already pushed a club this year':`Owners −${pc}`}</span>
    </button>
   </div>
   ${tg.length?`<div style="margin-top:10px"><p class="sm"><b>Propose a new city over the phone:</b></p><div class="row">${tg.map(x=>`<button data-to="${esc(x)}" data-pt="${t.id}">${esc(x)}</button>`).join('')}</div></div>`:''}`:''}
  </div>`;
 }

 const shareOpt=G.OFFICE.share;
 return `${pendingIncoming.length?`<div style="margin-bottom:16px"><span class="kicker" style="color:var(--bad)">Pending decisions · ${G.L.name} owner calls · ${pendingIncoming.length} ringing</span><div style="margin-top:8px">${pendingIncoming.map(({it,idx})=>inboxCard(it,idx)).join('')}</div></div>`:''}
 <div class="row" style="justify-content:space-between;margin-bottom:10px">
  <div><span class="kicker">${G.L.name} Owner Switchboard · ${G.slab(S.season)}</span><p class="sm mut" style="margin:2px 0 0">Lobbying affects votes. Resolve incoming requests separately. Dial any ${G.L.name} owner (${callsLeft} personal ${callsLeft===1?'call':'calls'} left this year — lobbying also flips swing votes in the Boardroom!). Owner support: <b>${Math.round(S.sup)}/100</b>.</p></div>
  ${live?`<button data-office="share" ${S.did.share||S.fund<shareOpt.cost(S)?'disabled':''}>Conference call: Share fund (${M(-shareOpt.cost(S))} · Owners +7)</button>`:''}
 </div>
 <div class="phone-grid">
  <div class="phone-list" role="listbox" aria-label="Team owners">
   ${teams.map(t=>{
    const h=word(t.health), ring=pendingIncoming.some(x=>x.it.t===t.id);
    return `<button class="owner-row ${ring?'ringing':''}" role="option" aria-selected="${activeTeam&&activeTeam.id===t.id}" data-phone-team="${t.id}">
     <span class="owner-meta"><span class="sw" style="background:${t.c1};margin:0"></span><span><strong>${esc(t.name)}</strong><span>${esc(t.city)} · Fans ${Math.round(t.fans)}</span></span></span>
     <span class="sm" style="font-weight:700;color:${ring?'#c62828':h[1]}">${ring?'CALLING':h[0]}</span>
    </button>`;
   }).join('')}
  </div>
  <div>${consoleHTML}</div>
 </div>
 ${incoming.some(x=>x.it.done)?`<details style="margin-top:16px"><summary>Completed owner calls this year (${incoming.filter(x=>x.it.done).length})</summary><div style="margin-top:10px">${incoming.filter(x=>x.it.done).map(({it,idx})=>inboxCard(it,idx)).join('')}</div></details>`:''}`;
}

function renderHotlineBody(ctx){
 const {G,S,inboxCard,lastRedMsg}=ctx;
 G.ensureOrg(S);
 const intel=G.rivalIntel(S);
 const rivalItems=S.inbox.map((it,idx)=>({it,idx})).filter(x=>isHotlineItem(x.it));
 const live=S.phase!=='end';
 const legalBonus=(S.depts.legal||1)-1;

 return `<div class="hotline-banner ${intel.status==='active'?'':'standby'}">
  <span class="kicker">${intel.status==='active'?`DIRECT RED HOTLINE · ${G.L.name} ↔ ${intel.name}`:`RIVAL INTELLIGENCE DESK · ${G.L.name}`}</span>
  <h3>${esc(intel.boss[0].toUpperCase()+intel.boss.slice(1))}</h3>
  <p>${esc(intel.line)}</p>
  <div class="hotline-vs">
   <div class="hotline-box"><span>Your league</span><b>${esc(G.L.name)} · ${G.teams(S).length} teams</b></div>
   <div class="hotline-box"><span>${intel.status==='active'?'Rival league active':'Rival league watch'}</span><b>${intel.status==='active'?`${esc(intel.name)} · ${intel.teams.length} teams (${intel.str}/100)`:`${esc(intel.name)} · Standby`}</b></div>
  </div>
 </div>
 ${lastRedMsg?`<div class="call-result">${esc(lastRedMsg)}</div>`:''}
 ${rivalItems.length?`<div style="margin-bottom:16px">${rivalItems.map(({it,idx})=>inboxCard(it,idx)).join('')}</div>`:''}
 ${intel.status==='active'?`<section class="card" style="margin-bottom:14px">
  <div class="kicker">Direct hotline actions · 1 per year</div>
  <h3 style="margin-top:4px">Pressure or negotiate with the ${esc(intel.name)}</h3>
  <p class="sm mut">Your Owner Relations &amp; Legal dept (Level ${S.depts.legal}/4) adds extra leverage on every hotline call.</p>
  <div class="opts">
   <button data-call-rival="raid" ${!live||S.did.redline||S.fund<6?'disabled':''}>
    <span>Launch talent &amp; sponsor blitz against ${esc(intel.name)}</span>
    <span class="fx">${S.did.redline?'Used red line this year':`−$6M · ${intel.name} −${8+legalBonus*2} · Popularity +1`}</span>
   </button>
   <button data-call-rival="truce" ${!live||S.did.redline||S.fund<3?'disabled':''}>
    <span>Back-channel ceasefire &amp; common draft talks</span>
    <span class="fx">${S.did.redline?'Used red line this year':`−$3M · Owners +${3+legalBonus} · ${intel.name} −4`}</span>
   </button>
   <button data-open-enemies>
    <span>Inspect ${esc(intel.name)} &amp; battleground cities on Wall Map</span>
    <span class="fx">Opens Enemies &amp; Rivals Map →</span>
   </button>
  </div>
 </section>
 <div class="tv-grid">
  <section class="card">
   <div class="kicker">Head-to-head battlegrounds (${intel.battlegrounds.length})</div>
   ${intel.battlegrounds.length?`<ul class="log" style="margin-top:6px">${intel.battlegrounds.map(b=>`<li><button class="tm" data-city="${esc(b.city)}" style="font-weight:700">${esc(b.city)}</button><div><b>${esc(b.ours.join(', '))}</b> vs <span class="dn">${esc(b.rival)}</span></div></li>`).join('')}</ul>`:'<p class="sm mut">No cities currently share both leagues.</p>'}
  </section>
  <section class="card">
   <div class="kicker">All ${esc(intel.name)} clubs (${intel.teams.length})</div>
   <div class="row" style="margin-top:8px">${intel.teams.map(t=>`<button data-city="${esc(t.city)}"><span class="dn" style="font-weight:800;margin-right:5px">${esc(intel.name)}</span>${esc(t.name)}</button>`).join('')}</div>
  </section>
 </div>`
 :`<section class="card">
  <div class="kicker">Rival territory watch</div>
  <h3 style="margin-top:4px">Keep an eye on open markets</h3>
  <p class="sm mut">When large U.S. cities lack an ${esc(G.L.name)} club, wealthy buyers can launch a rival league like the ${esc(intel.full)}. Expanding into key markets ahead of time shrinks a rival’s footprint.</p>
  ${intel.openThreats.length?`<p class="sm"><b>Top vulnerable cities right now:</b></p><div class="row" style="margin-bottom:12px">${intel.openThreats.map(c=>`<button data-city="${esc(c)}">${esc(c)}</button>`).join('')}</div>`:''}
  <button class="go" data-open-enemies>Open Enemies &amp; Rivals Map →</button>
 </section>`}`;
}

function renderHQBody(ctx){
 const {G,S,M,lastHQMsg}=ctx;
 G.ensureOrg(S);
 const pk=G.hqPerk(S.hq);
 const overhead=G.deptOverhead(S);
 const staffTotal=Object.values(S.depts).reduce((a,b)=>a+b,0);
 const tierName=staffTotal>=12?'Tier 3 · Executive Tower Suite':staffTotal>=8?'Tier 2 · Upgraded League Suite':'Tier 1 · Classic Office Suite';
 const live=S.phase!=='end';
 const quickCities=['New York','Philadelphia','Chicago','Dallas','Los Angeles','Washington','Atlanta','Denver','Montreal','Toronto'].filter(c=>G.CITY[c]&&c!==S.hq);
 const allCities=Object.keys(G.CITY).filter(c=>!G.CITY[c].abroad||G.inCity(S,c).length).sort();

 return `<div class="hq-hero">
  <div>
   <span class="kicker">${esc(G.L.full)} · ${esc(tierName)}</span>
   <h3>★ ${esc(S.hq)} Headquarters</h3>
   <p><b>${esc(pk.tag)}:</b> ${esc(pk.desc)}</p>
  </div>
  <div style="text-align:right">
   <span class="kicker">Staff Rating</span>
   <div style="font:800 34px/1 'Barlow Condensed',sans-serif">${staffTotal} / 16</div>
   <p>HQ Payroll: <b>${overhead?M(-overhead*2)+' / 3 yrs (~'+M(-Math.round(overhead*2/3))+'/yr)':'$0M (base staff)'}</b></p>
  </div>
 </div>
 <section class="card"><h3>Desk leather</h3><div class="row">${['original','navy','wine'].map(d=>`<button data-decor="${d}" aria-pressed="${(S.decor||'original')===d}" ${d==='wine'&&!S.champs.length?'disabled':''}>${d==='wine'&&!S.champs.length?'Wine · unlock after a championship':d}</button>`).join('')}</div></section>
 ${lastHQMsg?`<div class="call-result">${esc(lastHQMsg)}</div>`:''}

 <section class="card" style="margin-bottom:16px">
  <div class="kicker">Relocate League Headquarters · ${M(-G.HQ_MOVE_COST)}</div>
  <h3 style="margin-top:4px">Move ${esc(G.L.name)} HQ to another city</h3>
  <p class="sm mut">Move your office to change your regional perk, your window skyline, and the ★ HQ star on your wall map. One move per year.</p>
  <div class="row" style="margin-top:8px">
   ${quickCities.slice(0,6).map(c=>`<button data-move-hq="${esc(c)}" ${!live||S.did.hq||S.fund<G.HQ_MOVE_COST?'disabled':''}>${esc(c)} <span class="fx">${esc(G.hqPerk(c).tag)}</span></button>`).join('')}
  </div>
  <div class="hq-picker">
   <label class="sm" for="hqCitySel">Or pick any city:</label>
   <select id="hqCitySel">${allCities.map(c=>`<option value="${esc(c)}" ${c===S.hq?'selected':''}>${esc(c)} (${esc(G.hqPerk(c).tag)})</option>`).join('')}</select>
   <button class="go" data-move-hq-select ${!live||S.did.hq||S.fund<G.HQ_MOVE_COST?'disabled':''}>${S.did.hq?'Moved HQ this year':`Relocate HQ (${M(-G.HQ_MOVE_COST)})`}</button>
  </div>
 </section>

 <span class="kicker">League Departments &amp; Staff (Tier 2 decor at 8/16 · Tier 3 at 12/16)</span>
 <div class="dept-grid">
  ${Object.entries(G.DEPTS).map(([k,d])=>{
   const lv=S.depts[k]||1;
   const nextCost=lv<4?d.costs[lv]:null;
   return `<article class="dept-card">
    <div class="row" style="justify-content:space-between">
     <strong>${esc(d.name)}</strong>
     <span class="era-tag">Level ${lv} / 4</span>
    </div>
    <div class="dept-bars" aria-hidden="true">${[1,2,3,4].map(n=>`<span class="${n<=lv?'on':''}"></span>`).join('')}</div>
    <div class="sm"><b>Current:</b> ${esc(d.ranks[lv-1])}${lv<4?` → <span class="mut">Next: ${esc(d.ranks[lv])}</span>`:' · Maxed'}</div>
    <p class="sm mut" style="margin:0">${esc(d.perk)}</p>
    <div class="row" style="margin-top:auto;padding-top:6px">
     ${lv<4?`<button class="go" style="flex:1" data-dept-up="${k}" ${!live||S.fund<nextCost?'disabled':''}>Expand to Lv ${lv+1} (${M(-nextCost)})</button>`:`<button disabled style="flex:1">Max Level</button>`}
     ${lv>1?`<button data-dept-down="${k}" ${!live?'disabled':''}>Trim</button>`:''}
    </div>
   </article>`;
  }).join('')}
 </div>`;
}

function renderTVBody(ctx){
 const {G,S,M,sg,fxText,teamBtn,lastTVMsg}=ctx;
 const r=S.report;
 const rec=Object.fromEntries((r?.table||[]).map(x=>[x[0],x]));
 const tvActions=['grow','parity','farm','rink'].filter(k=>G.OFFICE[k]);
 const offers=G.tvOffers(S);
 const media=mediaOf(G.cal(S.season));
 const live=S.phase!=='end';

 return `<div class="tv-bezel">
  <div class="tv-top-bar">
   <span class="tv-live"><i></i>${r?`${G.L.name} ${media.recap} · ${G.slab(r.a)}${r.e>r.a?'–'+G.slab(r.e):''}`:`${G.L.name} ${media.kind==='wire'?'Wire Desk':'Broadcast Desk'} · ${G.slab(S.season)}`}</span>
   <span>${media.reach} ${Math.round(Math.min(100,S.tv))} · Popularity ${Math.round(S.pop)}</span>
  </div>
  ${r?`<h3>${r.champs.length?`${esc(r.champs.at(-1).n)} claim the ${G.slab(r.champs.at(-1).y)} title`:`Season Recap · ${G.slab(r.a)}`}</h3>
   ${r.champs.map(c=>`<div class="champ"><b>${G.slab(c.y)}</b><span class="sw" style="background:${c.c1}"></span><div><b>${esc(c.n)}</b> defeated the ${esc(G.nick(c.o))}${c.star?`, led by ${esc(c.star)}`:''}<div class="sm mut">${c.w}–${c.l}. ${!c.real?'':c.real===c.n?'Matched real-life champion.':`Real life: ${esc(c.real)}.`}</div></div></div>`).join('')}
   ${r.news.map(n=>`<p>${esc(n)}</p>`).join('')}
   <p class="sm mut">Net league revenue added <b>${M(r.income)}</b> to the league fund.</p>`
  :`<h3>Welcome to the ${G.slab(S.season)} ${esc(G.L.name)} season</h3>
   <p>${esc(G.L.intro)}</p>
   <p class="sm mut">${offers.length?'Negotiate a 4-year network contract below, then play':'Play'} the ${G.slab(S.season)} season to ${media.kind==='wire'?'read the results':media.kind==='radio'?'hear the recap':'watch the broadcast recap'} here.</p>`}
 </div>
 ${lastTVMsg?`<div class="call-result">${esc(lastTVMsg)}</div>`:''}

 <section class="card" style="margin-bottom:14px">
  <div class="row" style="justify-content:space-between">
   <div>
    <div class="kicker">${media.kind==='wire'?'Network contracts':`${media.kind==='tv'?'TV':'Radio'} Network Negotiations · 4-Year Contracts`}</div>
    <h3 style="margin-top:3px">${S.tvDeal?`Active Partner: ${esc(S.tvDeal.net)}`:offers.length?`Choose your ${esc(G.L.name)} broadcast network`:'No national networks yet'}</h3>
   </div>
   ${S.tvDeal?`<span class="era-tag">+$${S.tvDeal.annual}M/yr through ${esc(G.slab(S.tvDeal.until))}</span>`:''}
  </div>
  ${S.tvDeal?`<p class="sm mut">Your 4-year deal with <b>${esc(S.tvDeal.net)}</b> (${esc(S.tvDeal.tag)}) pays <b>+$${S.tvDeal.annual}M every season</b> through ${esc(G.slab(S.tvDeal.until))}. New network bidders will arrive once it expires.</p>`:!offers.length?`<p class="sm mut">National radio networks start bidding in 1927. Until then, fans follow the league in newspapers and at the park.</p>`:`<p class="sm mut">Sign a 4-year broadcast deal, paid at the end of each season, to boost annual income, ${media.reach.replace('Media','media')}, and popularity. Upgrading your Broadcast &amp; Media department raises future bids.</p>
  <div class="deal-grid">${offers.map(o=>`<article class="deal-card">
   <span class="kicker">${esc(o.tag)}</span>
   <strong>${esc(o.net)}</strong>
   <div style="font:800 24px/1 'Barlow Condensed',sans-serif;color:var(--good)">+$${o.annual}M / yr <span class="sm mut" style="font-family:Barlow,sans-serif">(4 yrs)</span></div>
   <p class="sm mut" style="margin:0">${esc(o.desc)}</p>
   <div class="sm" style="margin-top:auto">${media.short} ${sg(o.tv)} · Pop ${sg(o.pop)}${o.sup?` · Owners ${sg(o.sup)}`:''}</div>
   <button class="go" data-sign-tv="${o.id}" ${!live?'disabled':''}>Sign with ${esc(o.net.split(' ')[0])}</button>
  </article>`).join('')}</div>`}
 </section>

 <div class="tv-grid">
  <section class="card">
   <div class="kicker">League media office</div>
   <h3 style="margin-top:4px">Grow your audience</h3>
   <div class="opts">${tvActions.map(k=>{const o=G.OFFICE[k];return `<button data-office="${k}" ${S.phase==='end'||S.did[k]||S.fund<o.cost(S)?'disabled':''}><span>${o.t}</span><span class="fx">${S.did[k]?'Done this year':`${M(-o.cost(S))} · ${fxText(o.fx)}`}</span></button>`}).join('')}</div>
  </section>
  <section class="card">
   <div class="kicker">Standings board</div>
   <h3 style="margin-top:4px">${r?`Last season standings (${G.slab(r.e)})`:`Current ${G.L.name} clubs (${G.teams(S).length})`}</h3>
   <div class="scroll" style="max-height:240px;overflow-y:auto;margin-top:8px">
    <table><thead><tr><th>Club</th><th class="r">Record</th><th class="r">Fans</th></tr></thead>
    <tbody>${G.teams(S).sort((a,b)=>(rec[b.id]?.[1]||0)-(rec[a.id]?.[1]||0)||b.fans-a.fans).map(t=>`<tr><td>${teamBtn(t)}</td><td class="r">${rec[t.id]?`${rec[t.id][1]}–${rec[t.id][2]}`:'—'}</td><td class="r">${Math.round(t.fans)}</td></tr>`).join('')}</tbody></table>
   </div>
  </section>
 </div>`;
}

function renderPressBody(ctx){
 const {G,S}=ctx;
 const p=G.pressEdition(S);
 return `<article class="news-sheet">
  <header class="news-mast">
   <span class="kicker">Morning Edition · ${esc(G.L.full)}</span>
   <h3>${esc(p.paper)}</h3>
   <div class="news-meta"><span>Dateline: ${esc(p.city)} HQ</span><span>${esc(p.year)} Season</span><span>Popularity ${Math.round(S.pop)}/100</span></div>
  </header>
  ${S.editions?.length?`<details><summary>Bound editions · ${S.editions.length}</summary>${S.editions.slice().reverse().map(e=>`<h4>${esc(e.year)} · ${esc(e.lead)}</h4><p>${esc(e.sub)} ${e.decision!==e.sub?esc(e.decision):''}</p>`).join('')}</details>`:''}
  <div class="news-lead ${p.tone}">${esc(p.lead)}</div>
  <p style="font-size:17px;margin-top:4px">${esc(p.sub)}</p>
  <div class="card" style="margin-top:14px;background:var(--bg)">
   <span class="kicker">Public Opinion &amp; Fan Pulse</span>
   <p style="margin:4px 0 0"><b>${esc(p.pulse)}</b></p>
  </div>
  <p><b>Inside the boardroom · Jo Lane</b> — ${esc(G.teams(S).filter(t=>t.trust).sort((a,b)=>a.trust-b.trust).map(t=>t.name+' ('+t.trust+')').slice(0,3).join(', ')||'No commitments yet.')} ${S.sup<35?'A confidence crisis is brewing.':'The chair still has room to negotiate.'}</p>
  <div class="news-cols">
   ${p.briefs.length?p.briefs.map(b=>`<div class="news-brief"><span>${esc(b.tag)}</span><p class="sm" style="margin:2px 0 0">${esc(b.text)}</p></div>`).join(''):`<p class="sm mut">No league wire items yet — make decisions or play your first season to fill the back pages.</p>`}
  </div>
 </article>`;
}

function renderTrophiesBody(ctx){
 const {G,S}=ctx;
 const shelf=G.trophyShelf(S);
 return `<section class="trophy-shelf">
  <span class="kicker">${esc(G.L.full)} Championship Vault</span>
  <h3 style="color:#fff;font-size:28px;margin-top:4px">${shelf.champs.length?`${shelf.champs.length} ${shelf.champs.length===1?'Champion':'Champions'} Crowned`:'Championship Case Ready'}</h3>
  ${shelf.champs.length?`<div class="trophy-grid">${shelf.champs.slice(0,18).map(c=>`<div class="trophy-card">
   <div class="cup" aria-hidden="true">🏆</div>
   <b>${esc(G.slab(c.y))} · ${esc(c.n)}</b>
   <span>${c.w}–${c.l} vs ${esc(G.nick(c.o))}${c.star?` · ${esc(c.star)}`:''}</span>
  </div>`).join('')}</div>`:`<p class="sm" style="color:#c7d9ec">Play your first season to place your league’s first championship trophy in the cabinet.</p>`}
 </section>
 <span class="kicker">Commissioner Career Milestone Plaques</span>
 <div class="plaque-grid">
  ${shelf.plaques.map(p=>`<div class="plaque ${p.unlocked?'unlocked':''}">
   <div><strong>${esc(p.title)}</strong><div class="sm mut">${esc(p.desc)}</div></div>
   <span class="stamp">${p.unlocked?'Unlocked':'Locked'}</span>
  </div>`).join('')}
 </div>`;
}

function renderBoardroomBody(ctx){
 const {G,S,boardItemIdx,boardOptIdx,lastCallMsg}=ctx;
 const openItems=S.inbox.map((it,idx)=>({it,idx})).filter(x=>!x.it.done);
 if(!openItems.length){
  const teams=G.teams(S);
  return `${lastCallMsg?`<div class="call-result">${esc(lastCallMsg.say)}</div>`:''}<section class="card">
   <span class="kicker">${esc(G.L.name)} Owners Boardroom · ${esc(G.slab(S.season))}</span>
   <h3 style="margin-top:4px">${S.phase==='end'?'Your career is complete':'Nothing left on the agenda'}</h3>
   <p class="mut">${S.phase==='end'?'Final':'Current'} boardroom support stands at <b>${Math.round(S.sup)}/100</b> across ${teams.length} franchise owners${S.phase==='end'?'':' (finish at 12 or higher to keep your job)'}.</p>
   ${S.phase==='end'?'':`<div class="row" style="margin-top:10px"><button class="go" data-play>Play ${esc(yearLabel(G,S))} Season →</button><button data-station="phone">Call Owners →</button></div>`}
  </section>`;
 }
 const activeEntry=openItems.find(x=>x.idx===boardItemIdx)||openItems[0];
 const d=G.describe(S,activeEntry.it);
 const optIdx=d.opts[boardOptIdx]?boardOptIdx:0;
 const tally=G.boardVote(S,activeEntry.idx,optIdx);
 const total=Math.max(1,tally.rows.length);
 const defeated=activeEntry.it.defeated?.includes(d.opts[optIdx].t);
 const callsLeft=S.callsLeft??2;

 return `<section class="card" style="margin-bottom:14px">
  <span class="kicker">Owners Boardroom · Live Roll Call</span>
  <div class="row" style="margin-top:8px">
   ${openItems.map(x=>{const dd=G.describe(S,x.it);return `<button data-board-item="${x.idx}" aria-pressed="${x.idx===activeEntry.idx}" style="${x.idx===activeEntry.idx?'border-color:var(--blue);background:var(--panel)':''}">${esc(dd.title)}</button>`}).join('')}
  </div>
  <h3 style="margin-top:14px">${esc(d.title)}</h3>
  <p class="sm mut">${esc(d.text)}</p>
  <div class="row" style="margin-top:10px">
   ${d.opts.map((o,j)=>`<button data-board-opt="${j}" aria-pressed="${j===optIdx}" style="${j===optIdx?'border-color:var(--blue);background:var(--panel)':''}">${esc(o.t)}</button>`).join('')}
  </div>
 </section>
 ${lastCallMsg?`<div class="call-result">${esc(lastCallMsg.say)}</div>`:''}
 <section class="card">
  <div class="row" style="justify-content:space-between">
   <div>
    <span class="kicker">Projected Roll Call for “${esc(tally.option)}”</span>
    <h3 style="margin-top:3px"><span class="up">${tally.yes} Yes</span> · <span style="color:var(--ball)">${tally.swing} Swing</span> · <span class="dn">${tally.no} No</span></h3>
   </div>
   <button class="go" data-vote="${activeEntry.idx}" data-j="${optIdx}" ${d.opts[optIdx].off||defeated?'disabled':''}>${defeated?'Voted down':d.opts[optIdx].off?esc(d.opts[optIdx].why||'Not enough money'):'Call the vote'}</button>
  </div>
  <div class="vote-bar" aria-hidden="true">
   <span class="vy" style="width:${(tally.yes/total*100).toFixed(1)}%"></span>
   <span class="vs" style="width:${(tally.swing/total*100).toFixed(1)}%"></span>
   <span class="vn" style="width:${(tally.no/total*100).toFixed(1)}%"></span>
  </div>
  <p class="sm mut">Yes must beat No to pass${S.rules>=2?'. Clubs moving and league mergers always need a vote. Other motions that pass earn Owners +1.':' (Owners +1).'} A failed vote costs 1 owner support, and that option is off the table here. ${S.rules>=2?`You can still overrule the owners from the inbox or phone for ${G.overrideCost(S)} support.`:'You can still decide alone from the inbox or phone.'} Lobby swing or hesitant owners directly from the table (${callsLeft} free personal ${callsLeft===1?'call':'calls'} left this year).</p>
  <div class="board-grid">
   ${tally.rows.map(r=>`<div class="seat-card">
    <div style="display:flex;align-items:center;gap:8px;min-width:0">
     <span class="sw" style="background:${r.team.c1};margin:0"></span>
     <div style="min-width:0"><strong style="display:block;font-size:14px">${esc(r.team.name)}</strong><span class="sm mut" style="font-size:12px">${esc(r.reason)}</span></div>
    </div>
    <div style="display:flex;align-items:center;gap:6px;flex:none">
     ${!r.lobbied&&r.vote!=='yes'&&callsLeft>0?`<button style="min-height:32px;padding:4px 8px;font-size:12px" data-call-owner="${r.team.id}" data-call-kind="checkin">Lobby</button>`:''}
     <span class="seat-badge ${r.vote}">${r.vote}</span>
    </div>
   </div>`).join('')}
  </div>
 </section>`;
}

function renderInboxBody(ctx){
 const {G,S,inboxCard}=ctx;
 const memos=S.inbox.map((it,idx)=>({it,idx})).filter(x=>!isPhoneItem(x.it)&&!isHotlineItem(x.it));
 const hot=S.inbox.map((it,idx)=>({it,idx})).filter(x=>isHotlineItem(x.it));
 const calls=S.inbox.map((it,idx)=>({it,idx})).filter(x=>isPhoneItem(x.it));
 return `${memos.length?memos.map(({it,idx})=>inboxCard(it,idx)).join(''):`<section class="card"><span class="kicker">Desk inbox · ${G.slab(S.season)}</span><h3 style="margin-top:4px">No league-wide memos waiting</h3><p class="mut">Your desk blotter is clear for ${G.slab(S.season)}.</p></section>`}
 ${hot.length?`<div style="margin-top:16px"><div class="row" style="justify-content:space-between;margin-bottom:8px"><span class="kicker" style="color:var(--bad)">Red hotline items (${hot.filter(x=>!x.it.done).length} open)</span><button data-station="hotline">Pick up Red Phone →</button></div>${hot.map(({it,idx})=>inboxCard(it,idx)).join('')}</div>`:''}
 ${calls.length?`<div style="margin-top:16px"><div class="row" style="justify-content:space-between;margin-bottom:8px"><span class="kicker">Owner phone items (${calls.filter(x=>!x.it.done).length} open)</span><button data-station="phone">Open Owner Phone →</button></div>${calls.map(({it,idx})=>inboxCard(it,idx)).join('')}</div>`:''}`;
}

function renderLedgerBody(ctx){
 const {officeCard,guide}=ctx;
 return `${officeCard()}<div style="margin-top:16px">${guide()}</div>`;
}

function renderStationModal(ctx){
 const {G,S,station,mapCard,cityCard,tabs}=ctx;
 if(!station)return '';
 G.ensureOrg(S);
 const rivalName=S.rival?.name||G.L.rival?.id||'Rival';
 const media=mediaOf(G.cal(S.season));
 const meta={
  calendar:['CAL',`${G.slab(S.season)} ${G.L.name} Calendar`,`Current year only · ${G.L.full}`],
  map:['MAP',`${G.L.name} Wall Map`,`Your ${G.L.name} clubs, ★ HQ (${S.hq}), expansion bids & Enemies/Rivals lens`],
  phone:['TEL',`${G.L.name} Owners Telephone`,'Answer incoming owner calls or dial any club owner directly'],
  hotline:['RED',`Red Hotline · ${G.L.name} ↔ ${rivalName}`,'Direct Cold-War line to the rival league & enemy territory intel'],
  tv:[media.icon,`${G.L.name} ${media.title}${media.kind==='wire'?'':' & Network Deals'}`,media.sub],
  boardroom:['VOTE',`${G.L.name} Owners Boardroom`,'Live owner-by-owner roll call votes & phone lobbying'],
  press:['NEWS',`${G.L.name} Daily Press`,'Front-page league headlines, wire briefs & public opinion pulse'],
  trophies:['CUP',`${G.L.name} Trophy Case`,'Championship vault & Commissioner career milestone plaques'],
  inbox:['INB','Desk Inbox & Memos',`Official ${G.L.name} business for ${G.slab(S.season)}`],
  hq:['HQ',`${G.L.name} Headquarters & Staff`,`Currently in ${S.hq} · Move HQ or expand league departments`],
  ledger:['$',`League Finance Ledger`,'League fund, expansion bidders, office spending & commissioner score'],
  records:['LOG',`${G.L.name} Archives`,'Teams, historical venues, champions, rivalries & your decision log']
 }[station];
 if(!meta)return '';

 let body='';
 if(station==='calendar')body=renderCalendarBody(ctx);
 else if(station==='map')body=`<div id="mapbox">${mapCard()}</div><div id="citybox">${cityCard()}</div>`;
 else if(station==='phone')body=renderPhoneBody(ctx);
 else if(station==='hotline')body=renderHotlineBody(ctx);
 else if(station==='tv')body=renderTVBody(ctx);
 else if(station==='boardroom')body=renderBoardroomBody(ctx);
 else if(station==='press')body=renderPressBody(ctx);
 else if(station==='trophies')body=renderTrophiesBody(ctx);
 else if(station==='inbox')body=renderInboxBody(ctx);
 else if(station==='hq')body=renderHQBody(ctx);
 else if(station==='ledger')body=renderLedgerBody(ctx);
 else if(station==='records')body=tabs();

 const nav=[['calendar','Calendar'],['map','Map'],['phone','Phone'],['hotline','Red Line'],['tv',media.nav],['boardroom','Boardroom'],['press','Press'],['trophies','Trophies'],['inbox','Inbox'],['hq','HQ & Staff'],['ledger','Ledger'],['records','Archives']];
 return `<div class="station-backdrop" data-close-station>
  <section class="station-panel ${station==='map'?'atlas':''}" role="dialog" aria-modal="true" aria-label="${esc(meta[1])}">
   <div class="station-head">
    <div class="station-head-l">
     <div class="station-icon" style="${station==='hotline'?'background:#991b1b;color:#fff':''}" aria-hidden="true">${meta[0]}</div>
     <div><h2>${esc(meta[1])}</h2><p class="sm mut">${esc(meta[2])}</p></div>
    </div>
    <button class="go station-back" data-close-station>Back to office</button>
    <div class="station-nav">
     ${nav.map(([id,lbl])=>`<button data-station="${id}" aria-pressed="${station===id}" style="${station===id?'border-color:var(--blue);background:var(--panel)':''}">${lbl}</button>`).join('')}
    </div>
   </div>
   <div class="station-body">${body}</div>
  </section>
 </div>`;
}

function renderOfficeView(ctx){
 const {G,S,endView}=ctx;
 G.ensureOrg(S);
 const end=S.phase==='end';
 const era=eraOf(G.cal(end?S.season-1:S.season));
 const yr=yearLabel(G,S);
 const calls=S.inbox.filter(i=>!i.done&&isPhoneItem(i)).length;
 const hot=S.inbox.filter(i=>!i.done&&isHotlineItem(i)).length;
 const memos=S.inbox.filter(i=>!i.done&&!isPhoneItem(i)&&!isHotlineItem(i)).length;
 const promptLine=end?'Your term as commissioner is complete. Inspect your trophy case or start a new career.':
  hot?`The Red Phone is ringing — ${S.rival?.name||'rival league'} business demands your call.`:
  calls?`${calls} ${G.L.name} owner ${calls===1?'call':'calls'} ringing on your desk phone${memos?` and ${memos} ${memos===1?'memo':'memos'} in your inbox`:''}.`:
  memos?`${memos} ${G.L.name} ${memos===1?'memo':'memos'} waiting in your desk inbox.`:
  `Your ${yr} ${G.L.name} desk is clear. Click the calendar or desk button to play the ${yr} season.`;

 return `<main class="wrap office-shell">
  <div class="office-banner">
   <div class="title-group">
    <span class="league-badge">${esc(G.L.name)}</span>
    <h1 class="office-yr">${esc(G.L.full)} · ${esc(yr)}</h1>
    <span class="era-tag">★ HQ: ${esc(S.hq)}</span>
    <span class="era-tag">${esc(era.label)}</span>
    ${S.rival?`<button class="rival-pill" data-station="hotline">● ${esc(S.rival.name)} Rival Active (${S.rival.teams.length})</button>`:''}
   </div>
   ${end?esc(promptLine):briefing()}
  </div>
  ${end?endView():''}
  <div class="office-tools"><button class="room-toggle" data-room aria-expanded="${roomOpen}">${roomOpen?'Hide':'Explore'} office</button><button data-sound aria-pressed="${soundOn}">Sound ${soundOn?'on':'off'}</button></div>
  <section class="office-stage ${roomOpen?'show-room':''}" aria-label="Interactive ${esc(G.L.full)} Commissioner's Office">
   ${officeRoomSVG(ctx)}
   ${deskStrip(ctx)}
  </section>
  ${careerFile()}
  ${stationDock(ctx)}
  ${!station&&!end?`<nav class="mobile-office"><button data-top>Office</button><button data-station="inbox">Inbox</button><button data-station="map">Map</button><button data-station="records">League</button><button class="go" data-play>${calls+hot+memos?'Next':'Play'}</button></nav>`:''}
  ${renderStationModal(ctx)}
 </main>`;
}

window.OFFICE_UI={mediaOf,renderOfficeView,isPhoneItem,isHotlineItem,yearLabel};
})();
