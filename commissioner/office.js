/* The Commissioner's Office: spatial room scene, current-year calendar, owner phone, office TV & desk stations */
(function(){
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MONTH_NAMES=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const SPORT_CAL={
 nfl:[
  ['Offseason Opens','Review last year’s books & final standings'],
  ['Owners Meeting','League rules, TV deals & big votes'],
  ['Franchise Window','Relocation requests & stadium talks'],
  ['Draft & Expansion','College draft & prospective expansion cities'],
  ['Competition Committee','Rules review & schedule approval'],
  ['League Affairs','Rival leagues, labor & legal business'],
  ['Training Camps','Clubs report to summer camp'],
  ['Preseason Audits','Final payroll & solvency checks'],
  ['Season Kickoff','Opening weekend across the country'],
  ['Midseason Slate','Rivalries & TV ratings heat up'],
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
  ['Holiday Showcase','Marquee rivalry games on TV']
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
  ['Winter Showcase','Holiday games & national TV']
 ]
};

const isPhoneItem=it=>it.k==='broke'||it.k==='move'||it.k==='arena';
const eraOf=y=>y<1972?{id:'classic',label:'Classic Era · Mid-Century Office'}:y<2000?{id:'retro',label:'Network Era · Executive Suite'}:{id:'modern',label:'Modern Era · League HQ'};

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

function miniWallMap(G,S){
 const pins=G.teams(S),rivals=S.rival?.teams||[],bids=S.phase==='end'?[]:G.bidders(S).map(b=>b.c),C=G.CITY;
 return `<svg x="252" y="68" width="424" height="236" viewBox="134 48 650 462" preserveAspectRatio="xMidYMid meet">
  <rect x="134" y="48" width="650" height="462" fill="var(--floor)"/>
  <g>${WORLD.ca.map(d=>`<path d="${d}" fill="var(--land2)" stroke="var(--paint)" stroke-width="1.2"/>`).join('')}${WORLD.us.map(d=>`<path d="${d}" fill="var(--land)" stroke="var(--paint)" stroke-width="1.2"/>`).join('')}</g>
  ${bids.filter(c=>C[c]).map(c=>`<circle cx="${C[c].x}" cy="${C[c].y}" r="11" fill="none" stroke="var(--mapink)" stroke-width="2" stroke-dasharray="4 3"/>`).join('')}
  ${rivals.filter(t=>C[t.city]).map(t=>`<rect x="${C[t.city].x-7}" y="${C[t.city].y-7}" width="14" height="14" rx="2" fill="#fff" stroke="#b3261e" stroke-width="2.2"/>`).join('')}
  ${pins.filter(t=>C[t.city]).map(t=>`<circle cx="${C[t.city].x}" cy="${C[t.city].y}" r="8.5" fill="${t.c1}" stroke="#fff" stroke-width="2"/>`).join('')}
 </svg>`;
}

function sportKeepsakeSVG(id){
 if(id==='nfl')return `<g transform="translate(866,356)">
  <ellipse cx="26" cy="24" rx="24" ry="14" fill="#6b3416" stroke="#361808" stroke-width="2" transform="rotate(-14 26 24)"/>
  <path d="M12 16Q26 24 40 28" stroke="#f5e6cc" stroke-width="2" fill="none"/>
  <path d="M19 16L16 23M25 18L22 25M31 20L28 27" stroke="#f5e6cc" stroke-width="1.8"/>
  <rect x="14" y="34" width="24" height="6" rx="2" fill="#b88930"/>
 </g>`;
 if(id==='nba')return `<g transform="translate(866,350)">
  <circle cx="24" cy="22" r="18" fill="#c75218" stroke="#4d1d06" stroke-width="2"/>
  <path d="M6 22H42M24 4V40M11 10Q24 22 11 34M37 10Q24 22 37 34" stroke="#4d1d06" stroke-width="1.5" fill="none"/>
  <rect x="14" y="38" width="20" height="5" rx="2" fill="#b88930"/>
 </g>`;
 if(id==='mlb')return `<g transform="translate(866,352)">
  <circle cx="24" cy="22" r="16" fill="#f7f4ec" stroke="#b5ada0" stroke-width="2"/>
  <path d="M13 11Q22 22 13 33M35 11Q26 22 35 33" stroke="#c22e26" stroke-width="1.8" stroke-dasharray="3 2" fill="none"/>
  <rect x="14" y="36" width="20" height="5" rx="2" fill="#b88930"/>
 </g>`;
 return `<g transform="translate(866,358)">
  <ellipse cx="24" cy="18" rx="19" ry="8" fill="#232933" stroke="#0d1016" stroke-width="1.8"/>
  <path d="M5 18V28C5 34 43 34 43 28V18" fill="#171b22" stroke="#0d1016" stroke-width="1.8"/>
  <rect x="10" y="32" width="28" height="5" rx="2" fill="#b88930"/>
 </g>`;
}

function phoneSVG(eraId,ringCount){
 if(eraId==='classic')return `<g class="phone-body">
  <ellipse cx="170" cy="532" rx="84" ry="18" fill="rgba(0,0,0,.28)"/>
  <path d="M108 525L124 468C127 458 138 452 150 452H190C202 452 213 458 216 468L232 525C234 532 228 538 220 538H120C112 538 106 532 108 525Z" fill="#1b1f26" stroke="#0c0e12" stroke-width="2.5"/>
  <rect x="144" y="446" width="12" height="16" rx="3" fill="#2f3642"/>
  <rect x="184" y="446" width="12" height="16" rx="3" fill="#2f3642"/>
  <circle cx="170" cy="500" r="24" fill="#e9e2d2" stroke="#9aa0aa" stroke-width="3"/>
  <circle cx="170" cy="500" r="10" fill="#1b1f26"/>
  ${[0,32,64,96,128,160,192,224].map(deg=>{const rad=(deg-60)*Math.PI/180;return `<circle cx="${(170+Math.cos(rad)*16.5).toFixed(1)}" cy="${(500+Math.sin(rad)*16.5).toFixed(1)}" r="3.2" fill="#262b34"/>`}).join('')}
  <path d="M114 522Q86 528 90 502Q94 476 116 476" fill="none" stroke="#181b21" stroke-width="5" stroke-dasharray="4 3"/>
  <g class="phone-handset">
   <path d="M98 446C98 430 132 422 170 422C208 422 242 430 242 446C242 456 232 464 218 462L208 451C194 447 146 447 132 451L122 462C108 464 98 456 98 446Z" fill="#232832" stroke="#0c0e12" stroke-width="2.5"/>
   <ellipse cx="112" cy="451" rx="13" ry="9" fill="#323947"/>
   <ellipse cx="228" cy="451" rx="13" ry="9" fill="#323947"/>
  </g>
 </g>`;
 if(eraId==='retro')return `<g class="phone-body">
  <ellipse cx="170" cy="534" rx="88" ry="16" fill="rgba(0,0,0,.28)"/>
  <path d="M96 526L114 452H228L244 526C245 533 240 538 232 538H108C100 538 95 533 96 526Z" fill="#d8cfb9" stroke="#7d735f" stroke-width="2.5"/>
  <rect x="150" y="466" width="68" height="44" rx="5" fill="#2c333d"/>
  ${[0,1,2].map(r=>[0,1,2,3].map(c=>`<rect x="${157+c*14}" y="${472+r*11}" width="10" height="7" rx="1.5" fill="${c===3?(ringCount?'#ef5350':'#66bb6a'):'#e8edf2'}"/>`).join('')).join('')}
  <g class="phone-handset">
   <rect x="108" y="438" width="32" height="92" rx="11" fill="#bfb49c" stroke="#706652" stroke-width="2.2"/>
   <rect x="115" y="454" width="18" height="58" rx="6" fill="#d8cfb9"/>
  </g>
 </g>`;
 return `<g class="phone-body">
  <ellipse cx="170" cy="534" rx="88" ry="15" fill="rgba(0,0,0,.28)"/>
  <rect x="102" y="446" width="138" height="90" rx="12" fill="#252d39" stroke="#0f141c" stroke-width="2.5"/>
  <rect x="148" y="458" width="80" height="32" rx="5" fill="#112336" stroke="#39526e" stroke-width="1.5"/>
  <text x="188" y="478" text-anchor="middle" fill="${ringCount?'#ff9089':'#89d2ff'}" font-family="Barlow,sans-serif" font-size="11" font-weight="700">${ringCount?`${ringCount} INCOMING`:'OWNER LINE'}</text>
  ${[0,1,2].map(r=>[0,1,2].map(c=>`<rect x="${154+c*22}" y="${498+r*10}" width="16" height="6" rx="2" fill="#465468"/>`).join('')).join('')}
  <g class="phone-handset">
   <rect x="110" y="452" width="28" height="78" rx="9" fill="#354050" stroke="#131922" stroke-width="2"/>
  </g>
 </g>`;
}

function tvSVG(eraId,G,S,hasRecap){
 const lastChamp=S.champs.at(-1);
 const line1=hasRecap&&S.report?.champs?.at(-1)?S.report.champs.at(-1).n:lastChamp?lastChamp.n:`${G.L.name} NETWORK`;
 const line2=hasRecap?'NEW SEASON RECAP':`TV REACH ${Math.round(Math.min(100,S.tv))} · POP ${Math.round(S.pop)}`;
 if(eraId==='classic')return `<g>
  <line x1="1040" y1="126" x2="996" y2="78" stroke="#9aa7b8" stroke-width="3" stroke-linecap="round"/>
  <line x1="1062" y1="126" x2="1106" y2="74" stroke="#9aa7b8" stroke-width="3" stroke-linecap="round"/>
  <circle cx="996" cy="78" r="4" fill="#d5a74a"/>
  <circle cx="1106" cy="74" r="4" fill="#d5a74a"/>
  <rect x="938" y="126" width="228" height="170" rx="14" fill="#5e371f" stroke="#2c170b" stroke-width="3"/>
  <rect x="954" y="142" width="154" height="134" rx="18" fill="#172736" stroke="#9b8a74" stroke-width="3"/>
  <rect x="960" y="148" width="142" height="122" rx="13" fill="url(#tvGlow)"/>
  <circle cx="1136" cy="166" r="12" fill="#2a1b12" stroke="#d5a74a" stroke-width="2"/>
  <circle cx="1136" cy="200" r="12" fill="#2a1b12" stroke="#d5a74a" stroke-width="2"/>
  <rect x="1122" y="226" width="28" height="44" rx="4" fill="#3a2011"/>
  ${[0,1,2,3,4].map(i=>`<line x1="1126" y1="${234+i*7}" x2="1146" y2="${234+i*7}" stroke="#7e5536" stroke-width="2"/>`).join('')}
  <rect x="962" y="296" width="18" height="16" rx="2" fill="#3b2113"/>
  <rect x="1124" y="296" width="18" height="16" rx="2" fill="#3b2113"/>
  <text x="1031" y="176" text-anchor="middle" fill="#89d4ff" font-family="Barlow,sans-serif" font-size="11" font-weight="800" letter-spacing="1.2">● ON AIR</text>
  <text x="1031" y="210" text-anchor="middle" fill="#fff" font-family="Barlow Condensed,sans-serif" font-size="18" font-weight="800">${esc(line1.slice(0,18))}</text>
  <text x="1031" y="236" text-anchor="middle" fill="#cfe6ff" font-family="Barlow,sans-serif" font-size="11" font-weight="700">${esc(line2)}</text>
 </g>`;
 if(eraId==='retro')return `<g>
  <rect x="936" y="122" width="232" height="178" rx="10" fill="#4f3321" stroke="#26160d" stroke-width="3"/>
  <rect x="952" y="136" width="174" height="138" rx="10" fill="#111a24" stroke="#6f7a87" stroke-width="2.5"/>
  <rect x="958" y="142" width="162" height="126" rx="6" fill="url(#tvGlow)"/>
  <rect x="1134" y="144" width="22" height="120" rx="4" fill="#232830"/>
  <circle cx="1145" cy="164" r="5" fill="#d9453c"/>
  <circle cx="1145" cy="184" r="4" fill="#9fb0c4"/>
  <circle cx="1145" cy="200" r="4" fill="#9fb0c4"/>
  <text x="1039" y="172" text-anchor="middle" fill="#ffd98c" font-family="Barlow,sans-serif" font-size="11" font-weight="800" letter-spacing="1.2">LIVE BROADCAST</text>
  <text x="1039" y="208" text-anchor="middle" fill="#fff" font-family="Barlow Condensed,sans-serif" font-size="19" font-weight="800">${esc(line1.slice(0,18))}</text>
  <text x="1039" y="234" text-anchor="middle" fill="#cfe6ff" font-family="Barlow,sans-serif" font-size="11" font-weight="700">${esc(line2)}</text>
 </g>`;
 return `<g>
  <rect x="930" y="122" width="244" height="154" rx="9" fill="#131922" stroke="#394557" stroke-width="3"/>
  <rect x="940" y="132" width="224" height="134" rx="4" fill="url(#tvGlow)"/>
  <rect x="1034" y="276" width="36" height="16" fill="#242c38"/>
  <rect x="1004" y="290" width="96" height="8" rx="3" fill="#323d4d"/>
  <circle cx="956" cy="148" r="4.5" fill="#ff5449" class="pulse-dot"/>
  <text x="968" y="152" fill="#ff9e96" font-family="Barlow,sans-serif" font-size="11" font-weight="800" letter-spacing="1">LIVE SPORTS DESK</text>
  <text x="1052" y="198" text-anchor="middle" fill="#fff" font-family="Barlow Condensed,sans-serif" font-size="22" font-weight="800">${esc(line1.slice(0,20))}</text>
  <text x="1052" y="226" text-anchor="middle" fill="#cfe6ff" font-family="Barlow,sans-serif" font-size="12" font-weight="700">${esc(line2)}</text>
 </g>`;
}

function officeRoomSVG(ctx){
 const {G,S,esc,M,freshRecap}=ctx;
 const era=eraOf(G.cal(S.season));
 const slots=slotInboxToMonths(G,S);
 const pendingCalls=S.inbox.filter(it=>!it.done&&isPhoneItem(it));
 const pendingMemos=S.inbox.filter(it=>!it.done&&!isPhoneItem(it));
 const totalPending=pendingCalls.length+pendingMemos.length;
 const bidsCount=S.phase==='end'?0:G.bidders(S).length;
 const yrTxt=G.slab(S.phase==='end'?S.season-1:S.season);
 const teamCount=G.teams(S).length;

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

 return `<svg class="room-svg" viewBox="0 0 1200 650" role="group" aria-label="The Commissioner's Office in ${esc(yrTxt)}">
  <defs>
   <linearGradient id="wallGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--wall-top)"/><stop offset="100%" stop-color="var(--wall-bot)"/></linearGradient>
   <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${sky}"/><stop offset="100%" stop-color="${sky2}"/></linearGradient>
   <linearGradient id="tvGlow" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#142d4c"/><stop offset="100%" stop-color="#0b1829"/></linearGradient>
   <linearGradient id="deskGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--desk-top)"/><stop offset="100%" stop-color="var(--desk-front)"/></linearGradient>
   <radialGradient id="lampGlow" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#ffe599" stop-opacity=".35"/><stop offset="100%" stop-color="#ffe599" stop-opacity="0"/></radialGradient>
  </defs>

  <!-- Back wall & wainscoting -->
  <rect x="0" y="0" width="1200" height="410" fill="url(#wallGrad)"/>
  <rect x="0" y="296" width="1200" height="114" fill="var(--wainscot)"/>
  <rect x="0" y="292" width="1200" height="8" fill="#3a2315" opacity=".7"/>
  ${[40,210,380,550,720,890,1060].map(x=>`<rect x="${x}" y="310" width="126" height="80" rx="4" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="2"/>`).join('')}

  <!-- Office Window (left wall, atmospheric skyline) -->
  <g aria-hidden="true">
   <rect x="26" y="54" width="178" height="256" rx="6" fill="#3d2517" stroke="#22130b" stroke-width="3"/>
   <rect x="38" y="66" width="154" height="232" fill="url(#skyGrad)"/>
   ${era.id==='classic'
    ?`<path d="M38 298V204H64V170H82V210H108V148H120V132H128V148H140V196H164V176H192V298Z" fill="#3d4d61" opacity=".68"/>`
    :`<path d="M38 298V186H68V130H100V194H116V106H154V172H170V146H192V298Z" fill="#2c3e55" opacity=".68"/>`}
   <line x1="115" y1="66" x2="115" y2="298" stroke="#3d2517" stroke-width="5"/>
   <line x1="38" y1="182" x2="192" y2="182" stroke="#3d2517" stroke-width="5"/>
   <rect x="20" y="306" width="190" height="12" rx="3" fill="#5b3823"/>
  </g>

  <!-- Credenza under TV -->
  <g aria-hidden="true">
   <rect x="920" y="306" width="262" height="88" rx="4" fill="#462918" stroke="#25140b" stroke-width="2.5"/>
   <line x1="1051" y1="312" x2="1051" y2="390" stroke="#25140b" stroke-width="2"/>
   <circle cx="1038" cy="348" r="4" fill="var(--brass)"/>
   <circle cx="1064" cy="348" r="4" fill="var(--brass)"/>
  </g>

  <!-- STATION 1: FRAMED WALL MAP -->
  <g class="ohot" data-station="map" role="button" tabindex="0" aria-label="Wall Map: ${teamCount} teams${bidsCount?`, ${bidsCount} expansion bids`:''}">
   <rect class="glow" x="234" y="48" width="460" height="284" rx="12" fill="none" stroke="#ffd98c" stroke-width="5"/>
   <rect x="240" y="54" width="448" height="272" rx="8" fill="#4e2e1b" stroke="#241309" stroke-width="3"/>
   <rect x="249" y="63" width="430" height="254" rx="3" fill="none" stroke="var(--brass)" stroke-width="2"/>
   ${miniWallMap(G,S)}
   <rect x="366" y="302" width="196" height="24" rx="12" class="tag-bg"/>
   <text x="464" y="318" class="tag-tx">WALL MAP · ${teamCount} TEAMS</text>
   ${bidsCount?`<g><rect x="608" y="42" width="84" height="26" rx="13" class="badge-bg gold"/><text x="650" y="59" class="badge-tx">${bidsCount} ${bidsCount===1?'BID':'BIDS'}</text></g>`:''}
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

  <!-- STATION 3: OFFICE TV -->
  <g class="ohot" data-station="tv" role="button" tabindex="0" aria-label="Office TV: Broadcast recap and TV reach ${Math.round(Math.min(100,S.tv))}">
   <rect class="glow" x="924" y="114" width="256" height="198" rx="14" fill="none" stroke="#ffd98c" stroke-width="5"/>
   ${tvSVG(era.id,G,S,freshRecap)}
   <rect x="976" y="290" width="152" height="24" rx="12" class="tag-bg"/>
   <text x="1052" y="306" class="tag-tx">OFFICE TV · ${Math.round(Math.min(100,S.tv))}%</text>
   ${freshRecap?`<g><rect x="1102" y="108" width="76" height="26" rx="13" class="badge-bg"/><text x="1140" y="125" class="badge-tx">RECAP</text></g>`:''}
  </g>

  <!-- EXECUTIVE DESK FOREGROUND -->
  <g aria-hidden="true">
   <polygon points="0,418 46,368 1154,368 1200,418 1200,650 0,650" fill="url(#deskGrad)"/>
   <line x1="46" y1="368" x2="1154" y2="368" stroke="#96623d" stroke-width="3"/>
   <rect x="0" y="594" width="1200" height="56" fill="#25140b"/>
   <rect x="308" y="394" width="620" height="194" rx="10" fill="var(--blotter)" stroke="#10291c" stroke-width="3"/>
   <rect x="318" y="404" width="600" height="174" rx="6" fill="none" stroke="rgba(255,255,255,.15)" stroke-width="1.5" stroke-dasharray="6 4"/>
   <!-- Banker's lamp -->
   <circle cx="305" cy="402" r="95" fill="url(#lampGlow)"/>
   <rect x="285" y="388" width="40" height="10" rx="4" fill="var(--brass)"/>
   <rect x="301" y="346" width="8" height="44" fill="var(--brass-dark)"/>
   <path d="M274 348C278 326 332 326 336 348Z" fill="#176944" stroke="#0d3d27" stroke-width="2"/>
   ${sportKeepsakeSVG(G.L.id)}
  </g>

  <!-- STATION 4: DESK TELEPHONE (CALL OWNERS) -->
  <g class="ohot ${pendingCalls.length?'ringing':''}" data-station="phone" role="button" tabindex="0" aria-label="Desk Telephone: Call team owners${pendingCalls.length?`, ${pendingCalls.length} incoming owner calls`:''}">
   <rect class="glow" x="64" y="406" width="212" height="172" rx="16" fill="none" stroke="#ffd98c" stroke-width="5"/>
   ${phoneSVG(era.id,pendingCalls.length)}
   <rect x="84" y="556" width="172" height="25" rx="12.5" class="tag-bg"/>
   <text x="170" y="573" class="tag-tx">PHONE · OWNERS</text>
   ${pendingCalls.length?`<g><rect x="200" y="404" width="84" height="27" rx="13.5" class="badge-bg"/><text x="242" y="422" class="badge-tx">${pendingCalls.length} ${pendingCalls.length===1?'CALL':'CALLS'}</text></g>`:`<g><rect x="206" y="404" width="70" height="25" rx="12.5" class="badge-bg ok"/><text x="241" y="421" class="badge-tx">DIAL</text></g>`}
  </g>

  <!-- STATION 5: BRASS INBOX TRAY & DESK MEMOS -->
  <g class="ohot" data-station="inbox" role="button" tabindex="0" aria-label="Desk Inbox: ${pendingMemos.length} league memos pending">
   <rect class="glow" x="352" y="406" width="286" height="172" rx="14" fill="none" stroke="#ffd98c" stroke-width="5"/>
   <!-- Wooden/brass inbox tray -->
   <rect x="364" y="438" width="262" height="114" rx="8" fill="#472816" stroke="#221209" stroke-width="2.5"/>
   <rect x="378" y="424" width="234" height="106" rx="4" fill="#e8d6ab" stroke="#b39c68" stroke-width="1.8" transform="rotate(-1.5 495 477)"/>
   <rect x="382" y="430" width="226" height="104" rx="4" fill="#fbf7ec" stroke="#c8bfa9" stroke-width="1.8"/>
   <rect x="398" y="446" width="88" height="10" rx="2" fill="${pendingMemos.length?'#c22e26':'#0f7a47'}"/>
   <rect x="398" y="466" width="184" height="6" rx="2" fill="#bfc6d1"/>
   <rect x="398" y="480" width="160" height="6" rx="2" fill="#d4dae3"/>
   <rect x="398" y="494" width="142" height="6" rx="2" fill="#d4dae3"/>
   <rect x="444" y="534" width="102" height="14" rx="3" fill="var(--brass)"/>
   <text x="495" y="544" text-anchor="middle" fill="#2b1b06" font-family="Barlow,sans-serif" font-size="9.5" font-weight="800" letter-spacing="1.2">INBOX TRAY</text>
   <rect x="405" y="556" width="180" height="25" rx="12.5" class="tag-bg"/>
   <text x="495" y="573" class="tag-tx">DESK INBOX · MEMOS</text>
   ${pendingMemos.length?`<g><rect x="556" y="404" width="88" height="27" rx="13.5" class="badge-bg"/><text x="600" y="422" class="badge-tx">${pendingMemos.length} ${pendingMemos.length===1?'MEMO':'MEMOS'}</text></g>`:`<g><rect x="562" y="404" width="76" height="25" rx="12.5" class="badge-bg ok"/><text x="600" y="421" class="badge-tx">CLEAR ✓</text></g>`}
  </g>

  <!-- STATION 6: LEAGUE LEDGER (FUND & SPENDING) -->
  <g class="ohot" data-station="ledger" role="button" tabindex="0" aria-label="League Ledger: Fund ${M(S.fund)}">
   <rect class="glow" x="676" y="410" width="234" height="168" rx="14" fill="none" stroke="#ffd98c" stroke-width="5"/>
   <rect x="688" y="426" width="210" height="122" rx="6" fill="#2a3d34" stroke="#14211b" stroke-width="2.5"/>
   <rect x="698" y="434" width="90" height="106" rx="2" fill="#f5f1e4"/>
   <rect x="794" y="434" width="94" height="106" rx="2" fill="#f9f5ea"/>
   <line x1="791" y1="432" x2="791" y2="542" stroke="#9e927a" stroke-width="2"/>
   ${[0,1,2,3].map(i=>`<line x1="706" y1="${458+i*18}" x2="780" y2="${458+i*18}" stroke="#c9d6cc" stroke-width="1.5"/>`).join('')}
   <text x="743" y="452" text-anchor="middle" fill="#466153" font-family="Barlow,sans-serif" font-size="9.5" font-weight="800">LEAGUE FUND</text>
   <text x="743" y="494" text-anchor="middle" fill="${S.fund<0?'#b3261e':'#135e3c'}" font-family="Barlow Condensed,sans-serif" font-size="30" font-weight="800">${esc(M(S.fund))}</text>
   <text x="841" y="454" text-anchor="middle" fill="#466153" font-family="Barlow,sans-serif" font-size="9" font-weight="800">OFFICE GRADE</text>
   <text x="841" y="494" text-anchor="middle" fill="#17385c" font-family="Barlow Condensed,sans-serif" font-size="30" font-weight="800">${G.verdict(S).score}/100</text>
   <!-- Fountain pen -->
   <line x1="814" y1="528" x2="884" y2="504" stroke="#1c222b" stroke-width="5" stroke-linecap="round"/>
   <line x1="876" y1="507" x2="886" y2="503" stroke="var(--brass)" stroke-width="3"/>
   <rect x="708" y="556" width="170" height="25" rx="12.5" class="tag-bg"/>
   <text x="793" y="573" class="tag-tx">LEDGER · ${esc(M(S.fund))}</text>
  </g>

  <!-- STATION 7: RECORD BOOKS / ARCHIVES -->
  <g class="ohot" data-station="records" role="button" tabindex="0" aria-label="League Archives: Teams, Venues, Champions, Rivalries, History">
   <rect class="glow" x="944" y="384" width="222" height="196" rx="14" fill="none" stroke="#ffd98c" stroke-width="5"/>
   <rect x="956" y="400" width="198" height="154" rx="8" fill="#4d2d1b" stroke="#24130a" stroke-width="2.5"/>
   <!-- Bound archive books on top rack -->
   <rect x="970" y="414" width="32" height="126" rx="3" fill="#1c3c63" stroke="#0e1e33" stroke-width="1.5"/>
   <rect x="1006" y="418" width="32" height="122" rx="3" fill="#165a3c" stroke="#0c2e1f" stroke-width="1.5"/>
   <rect x="1042" y="414" width="32" height="126" rx="3" fill="#7c2822" stroke="#3e120f" stroke-width="1.5"/>
   <rect x="1078" y="422" width="32" height="118" rx="3" fill="#5e4324" stroke="#2f2111" stroke-width="1.5"/>
   <rect x="1114" y="416" width="28" height="124" rx="3" fill="#2c3e50" stroke="#141e28" stroke-width="1.5"/>
   ${[['TEAMS',986],['VENUES',1022],['CHAMPS',1058],['RIVALS',1094],['LOG',1128]].map(([lbl,x])=>`<text x="${x}" y="482" text-anchor="middle" fill="#f7e2b0" font-family="Barlow Condensed,sans-serif" font-size="11.5" font-weight="700" transform="rotate(-90 ${x} 482)">${lbl}</text>`).join('')}
   <rect x="974" y="556" width="162" height="25" rx="12.5" class="tag-bg"/>
   <text x="1055" y="573" class="tag-tx">ARCHIVES &amp; LOG</text>
  </g>
 </svg>`;
}

function deskStrip(ctx){
 const {G,S,esc,M,sg}=ctx;
 const d=S.report?.d||{};
 const calls=S.inbox.filter(i=>!i.done&&isPhoneItem(i)).length;
 const memos=S.inbox.filter(i=>!i.done&&!isPhoneItem(i)).length;
 const left=calls+memos;
 const yr=yearLabel(G,S);

 let cta='';
 if(S.phase!=='end'){
  if(calls)cta=`<button class="go" data-station="phone">Pick up phone (${calls} ${calls===1?'call':'calls'})</button>`;
  else if(memos)cta=`<button class="go" data-station="inbox">Open desk inbox (${memos} ${memos===1?'memo':'memos'})</button>`;
  else cta=`<button class="go" id="play">Play ${esc(yr)} season →</button>`;
 }

 const stat=(label,val,delta,pct,color)=>`<div class="desk-stat"><span>${label}</span><b>${val}</b>${delta&&Math.round(delta)?`<small class="${delta>0?'up':'dn'}">${sg(delta)}</small>`:''}${pct!=null?`<i style="--v:${Math.max(0,Math.min(100,pct))}%;--c:${color||'#6bb3ff'}"></i>`:''}</div>`;
 return `<div class="desk-strip">
  ${stat('Popularity',Math.round(S.pop),d.pop,S.pop,'#6bb3ff')}
  ${stat('Owner support',Math.round(S.sup),d.sup,S.sup,S.sup<30?'#ff7c75':'#7ee5b3')}
  <div class="desk-stat"><span>League fund</span><b class="${S.fund<0?'dn':''}">${esc(M(S.fund))}</b></div>
  ${stat(S.season<1950?'Media reach':'TV reach',Math.round(Math.min(100,S.tv)),0,Math.min(100,S.tv),'#ffd98c')}
  <div class="desk-cta">${cta}</div>
 </div>`;
}

function stationDock(ctx){
 const {G,S,esc,M,station,freshRecap}=ctx;
 const calls=S.inbox.filter(i=>!i.done&&isPhoneItem(i)).length;
 const memos=S.inbox.filter(i=>!i.done&&!isPhoneItem(i)).length;
 const totalLeft=calls+memos;
 const bids=S.phase==='end'?0:G.bidders(S).length;
 const yr=G.slab(S.phase==='end'?S.season-1:S.season);
 const items=[
  {id:'calendar',k:'Wall',title:`${yr} Calendar`,sub:totalLeft?`${totalLeft} on schedule`:'Ready to play',pill:totalLeft?`${totalLeft} left`:'Ready',pillCls:totalLeft?'':'ok',urgent:false},
  {id:'phone',k:'Desk',title:'Owner Phone',sub:calls?`${calls} ringing now`:`${S.callsLeft??2} calls left`,pill:calls?`${calls} ${calls===1?'call':'calls'}`:'',pillCls:'',urgent:calls>0},
  {id:'map',k:'Wall',title:'League Map',sub:`${G.teams(S).length} active clubs`,pill:bids?`${bids} ${bids===1?'bid':'bids'}`:'',pillCls:'gold',urgent:false},
  {id:'tv',k:'Credenza',title:'Office TV',sub:`TV reach ${Math.round(Math.min(100,S.tv))}`,pill:freshRecap?'Recap':'',pillCls:'info',urgent:false},
  {id:'inbox',k:'Desk',title:'Desk Inbox',sub:memos?`${memos} unread`:'All clear',pill:memos?`${memos}`:'',pillCls:'',urgent:memos>0},
  {id:'ledger',k:'Desk',title:'League Ledger',sub:`Fund ${M(S.fund)}`,pill:`${G.verdict(S).score} pts`,pillCls:'info',urgent:S.fund<0},
  {id:'records',k:'Shelf',title:'Archives',sub:'Teams · Venues · Log',pill:'',pillCls:'',urgent:false}
 ];
 return `<nav class="station-dock" aria-label="Office stations">${items.map(it=>`<button class="dock-btn ${it.urgent?'urgent':''} ${station===it.id?'active':''}" data-station="${it.id}">
  <span class="dock-k">${it.k}</span><strong>${esc(it.title)}</strong><span class="dock-sub">${esc(it.sub)}</span>
  ${it.pill?`<span class="dock-pill ${it.pillCls}">${esc(it.pill)}</span>`:''}
 </button>`).join('')}</nav>`;
}

function renderCalendarBody(ctx){
 const {G,S,esc,inboxCard,calFocusIdx}=ctx;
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
 const {G,S,esc,M,word,ppl,mk,inboxCard,phoneTeamId,lastCallMsg,pushing,homeLine}=ctx;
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
     <span>Call owner to check in &amp; lobby</span>
     <span class="fx">${calledMap[t.id]?'Already spoke this year':callsLeft>0?`Free · ${callsLeft} left this year · Owners +1–2`:'No free calls left this year'}</span>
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
 return `${pendingIncoming.length?`<div style="margin-bottom:16px"><span class="kicker" style="color:var(--bad)">Incoming owner calls · ${pendingIncoming.length} ringing</span><div style="margin-top:8px">${pendingIncoming.map(({it,idx})=>inboxCard(it,idx)).join('')}</div></div>`:''}
 <div class="row" style="justify-content:space-between;margin-bottom:10px">
  <div><span class="kicker">Owner switchboard · ${G.slab(S.season)}</span><p class="sm mut" style="margin:2px 0 0">Pick up the phone to call any franchise owner directly (${callsLeft} personal ${callsLeft===1?'call':'calls'} remaining this year). Owner support: <b>${Math.round(S.sup)}/100</b>${S.sup<30?' (danger below 12!)':''}.</p></div>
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

function renderTVBody(ctx){
 const {G,S,esc,M,fxText,teamBtn}=ctx;
 const r=S.report;
 const rec=Object.fromEntries((r?.table||[]).map(x=>[x[0],x]));
 const tvActions=['grow','parity','farm','rink'].filter(k=>G.OFFICE[k]);
 return `<div class="tv-bezel">
  <div class="tv-top-bar">
   <span class="tv-live"><i></i>${r?`${G.L.name} Broadcast Recap · ${G.slab(r.a)}${r.e>r.a?'–'+G.slab(r.e):''}`:`${G.L.name} Broadcast Desk · ${G.slab(S.season)}`}</span>
   <span>TV Reach ${Math.round(Math.min(100,S.tv))} · Popularity ${Math.round(S.pop)}</span>
  </div>
  ${r?`<h3>${r.champs.length?`${esc(r.champs.at(-1).n)} claim the ${G.slab(r.champs.at(-1).y)} title`:`Season Recap · ${G.slab(r.a)}`}</h3>
   ${r.champs.map(c=>`<div class="champ"><b>${G.slab(c.y)}</b><span class="sw" style="background:${c.c1}"></span><div><b>${esc(c.n)}</b> defeated the ${esc(G.nick(c.o))}${c.star?`, led by ${esc(c.star)}`:''}<div class="sm mut">${c.w}–${c.l}. ${!c.real?'':c.real===c.n?'Matched real-life champion.':`Real life: ${esc(c.real)}.`}</div></div></div>`).join('')}
   ${r.news.map(n=>`<p>${esc(n)}</p>`).join('')}
   <p class="sm mut">Broadcast &amp; league revenue added <b>${M(r.income)}</b> to the league fund.</p>`
  :`<h3>Welcome to the ${G.slab(S.season)} ${esc(G.L.name)} season</h3>
   <p>${esc(G.L.intro)}</p>
   <p class="sm mut">Handle this year’s calls and memos, then play the ${G.slab(S.season)} season to watch the broadcast recap here.</p>`}
 </div>
 <div class="tv-grid">
  <section class="card">
   <div class="kicker">Broadcast &amp; media office</div>
   <h3 style="margin-top:4px">Grow TV &amp; fan reach</h3>
   <p class="sm mut">TV reach boosts annual broadcast income and expansion fees. Popularity drives crowds and ratings.</p>
   <div class="opts">${tvActions.map(k=>{const o=G.OFFICE[k];return `<button data-office="${k}" ${S.phase==='end'||S.did[k]||S.fund<o.cost(S)?'disabled':''}><span>${o.t}</span><span class="fx">${S.did[k]?'Done this year':`${M(-o.cost(S))} · ${fxText(o.fx)}`}</span></button>`}).join('')}</div>
  </section>
  <section class="card">
   <div class="kicker">Broadcast standings board</div>
   <h3 style="margin-top:4px">${r?`Last season standings (${G.slab(r.e)})`:`Current clubs (${G.teams(S).length})`}</h3>
   <div class="scroll" style="max-height:240px;overflow-y:auto;margin-top:8px">
    <table><thead><tr><th>Club</th><th class="r">Record</th><th class="r">Fans</th></tr></thead>
    <tbody>${G.teams(S).sort((a,b)=>(rec[b.id]?.[1]||0)-(rec[a.id]?.[1]||0)||b.fans-a.fans).map(t=>`<tr><td>${teamBtn(t)}</td><td class="r">${rec[t.id]?`${rec[t.id][1]}–${rec[t.id][2]}`:'—'}</td><td class="r">${Math.round(t.fans)}</td></tr>`).join('')}</tbody></table>
   </div>
  </section>
 </div>`;
}

function renderInboxBody(ctx){
 const {G,S,inboxCard}=ctx;
 const memos=S.inbox.map((it,idx)=>({it,idx})).filter(x=>!isPhoneItem(x.it));
 const calls=S.inbox.map((it,idx)=>({it,idx})).filter(x=>isPhoneItem(x.it));
 return `${memos.length?memos.map(({it,idx})=>inboxCard(it,idx)).join(''):`<section class="card"><span class="kicker">Desk inbox · ${G.slab(S.season)}</span><h3 style="margin-top:4px">No league-wide memos waiting</h3><p class="mut">Your desk blotter is clear for ${G.slab(S.season)}.</p></section>`}
 ${calls.length?`<div style="margin-top:18px"><div class="row" style="justify-content:space-between;margin-bottom:8px"><span class="kicker">Owner phone items (${calls.filter(x=>!x.it.done).length} open)</span><button data-station="phone">Open Owner Phone →</button></div>${calls.map(({it,idx})=>inboxCard(it,idx)).join('')}</div>`:''}`;
}

function renderLedgerBody(ctx){
 const {G,S,officeCard,guide}=ctx;
 return `${officeCard()}<div style="margin-top:16px">${guide()}</div>`;
}

function renderStationModal(ctx){
 const {G,S,esc,station,mapCard,cityCard,tabs}=ctx;
 if(!station)return '';
 const meta={
  calendar:['CAL',`${G.slab(S.season)} Wall Calendar`,`Current year only · ${G.L.name}`],
  map:['MAP','Framed League Map','Click any city to inspect markets, expansion bids, stadiums or relocations'],
  phone:['TEL','Commissioner’s Telephone','Answer incoming owner calls or dial any club owner directly'],
  tv:['TV','Office Television & Broadcast Desk','Season broadcast recaps, TV reach, ratings and standings'],
  inbox:['INB','Desk Inbox & Memos',`Official league business for ${G.slab(S.season)}`],
  ledger:['$',`League Finance Ledger`,'League fund, expansion bidders, office spending & commissioner score'],
  records:['LOG','League Archives','Teams, historical venues, champions, rivalries & your decision log']
 }[station];
 if(!meta)return '';

 let body='';
 if(station==='calendar')body=renderCalendarBody(ctx);
 else if(station==='map')body=`<div id="mapbox">${mapCard()}</div><div id="citybox">${cityCard()}</div>`;
 else if(station==='phone')body=renderPhoneBody(ctx);
 else if(station==='tv')body=renderTVBody(ctx);
 else if(station==='inbox')body=renderInboxBody(ctx);
 else if(station==='ledger')body=renderLedgerBody(ctx);
 else if(station==='records')body=tabs();

 const nav=[['calendar','Calendar'],['map','Map'],['phone','Phone'],['tv','TV'],['inbox','Inbox'],['ledger','Ledger'],['records','Archives']];
 return `<div class="station-backdrop" data-close-station>
  <section class="station-panel" role="dialog" aria-modal="true" aria-label="${esc(meta[1])}">
   <div class="station-head">
    <div class="station-head-l">
     <div class="station-icon" aria-hidden="true">${meta[0]}</div>
     <div><h2>${esc(meta[1])}</h2><p class="sm mut">${esc(meta[2])}</p></div>
    </div>
    <div class="station-nav">
     ${nav.map(([id,lbl])=>`<button data-station="${id}" aria-pressed="${station===id}" style="${station===id?'border-color:var(--blue);background:var(--panel)':''}">${lbl}</button>`).join('')}
     <button class="go" data-close-station>Back to office</button>
    </div>
   </div>
   <div class="station-body">${body}</div>
  </section>
 </div>`;
}

function renderOfficeView(ctx){
 const {G,S,esc,endView}=ctx;
 const end=S.phase==='end';
 const era=eraOf(G.cal(end?S.season-1:S.season));
 const yr=yearLabel(G,S);
 const calls=S.inbox.filter(i=>!i.done&&isPhoneItem(i)).length;
 const memos=S.inbox.filter(i=>!i.done&&!isPhoneItem(i)).length;
 const promptLine=end?'Your term as commissioner is complete. Inspect your archives or start a new career.':
  calls?`${calls} owner ${calls===1?'call':'calls'} ringing on your desk phone${memos?` and ${memos} ${memos===1?'memo':'memos'} in your inbox`:''}.`:
  memos?`${memos} league ${memos===1?'memo':'memos'} waiting in your desk inbox.`:
  `Your ${yr} desk is clear. Click the calendar or desk button to play the ${yr} season.`;

 return `<main class="wrap office-shell">
  <div class="office-banner">
   <div class="title-group">
    <h1 class="office-yr">${esc(G.L.name)} Office · ${esc(yr)}</h1>
    <span class="era-tag">${esc(era.label)}</span>
   </div>
   <p class="sm mut" style="margin:0">${esc(promptLine)}</p>
  </div>
  ${end?endView():''}
  <section class="office-stage" aria-label="Interactive Commissioner's Office">
   ${officeRoomSVG(ctx)}
   ${deskStrip(ctx)}
  </section>
  ${stationDock(ctx)}
  ${renderStationModal(ctx)}
 </main>`;
}

window.OFFICE_UI={renderOfficeView,isPhoneItem,yearLabel};
})();
