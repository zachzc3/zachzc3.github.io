(function(){
 const data=typeof RECORDS==='undefined'?require('./records'):RECORDS;
 const extra=typeof DIAMOND_ICE_EVENTS==='undefined'?require('./diamond-ice-events'):DIAMOND_ICE_EVENTS;
 const leagues={};
 for(const id of ['mlb','nhl']){
  const ice=id==='nhl', off=Number(ice), {real,champs}=data[id];
  const bids=[],moves=[];
  for(const [key,t] of Object.entries(real)){
   const [start,,name,city]=t.eras[0];
   if(start>=1950+off)bids.push([start,key,city,name]);
   t.eras.slice(1).forEach(([s,,name,to],i)=>{
    const from=t.eras[i][3];
    if(to!==from)moves.push({s,id:key,to,name,why:`A group in ${to} wants to bring the franchise over from ${from}. The owners are asking for your vote.`,really:`The franchise played as the ${name} in ${s-off}.`});
   });
  }
  const votes=ice?[
   [1956,'Shorter power plays','A dominant power play can score repeatedly on one minor penalty.','End the penalty after a goal','Keep the full two minutes',{bal:6}],
   [1967,'Double the league','Six new arenas want a place in the league. New clubs need players.','Hold an expansion draft','Protect existing rosters',{bal:9,sup:-3}],
   [1979,'Helmets for rookies','Players are divided over mandatory protection.','Require helmets for incoming players','Let players decide',{pop:4}],
   [1983,'Overtime returns','Fans want a winner after a tied third period.','Add five minutes','Keep regular season ties',{pop:4,tv:3}],
   [2005,'Tie payrolls to income?','Smaller clubs want payroll tied to league revenue.','Set a salary cap','Allow unrestricted spending',{bal:10,sup:3},'cap'],
   [2015,'Open ice','Coaches want more room to create overtime chances.','Play three against three','Keep four skaters per side',{pop:5,tv:2}]
  ]:[
   [1965,'A draft for amateur players','The richest clubs can sign entire classes of prospects.','Introduce a draft','Keep open bidding',{bal:8},'draft'],
   [1969,'Two divisions per league','Expansion has made it harder to reach the World Series.','Add a championship series','Keep the pennant race',{tv:5,pop:3},'division'],
   [1973,'A hitter for the pitcher','American League owners want more offense.','Adopt the designated hitter','Keep pitchers at bat',{pop:4}],
   [1995,'A wild card in October','A strong second-place team wants a path to the title.','Add wild cards','Keep division winners only',{tv:6,pop:3},'wild'],
   [2002,'Unequal local TV deals','Small markets want a share of the biggest local contracts.','Expand revenue sharing','Keep the money local',{bal:8,sup:-3},'share'],
   [2023,'The pitch clock','Long pauses between pitches are driving families home early.','Put pitchers on a timer','Leave the pace to the umpire',{tv:4,pop:5}]
  ];
  // What really happened, by the year of each vote above
  const history=ice?{
   1956:'Montreal’s Jean Béliveau scored three times in 44 seconds on one power play in November 1955. Owners changed the rule in June 1956, with only Montreal voting no.',
   1967:'The league went from six teams to twelve in 1967–68. Each of the original clubs could protect one goalie and eleven skaters to start the expansion draft.',
   1979:'Helmets became mandatory for players who signed after June 1, 1979. Craig MacTavish, the last to play without one, retired in 1997.',
   1983:'The league had dropped regular-season overtime in 1942 because of wartime travel limits. Five minutes of it came back in 1983–84.',
   2005:'The deal that ended the lockout in July 2005 set a cap of $39 million a team, tied to league revenue.',
   2015:'Owners approved three-on-three overtime in June 2015. It replaced four-on-four, and a shootout still settles games that stay tied.'
  }:{
   1965:'Owners approved the draft in December 1964. The first one was held in June 1965, and the Athletics took Rick Monday with the first pick.',
   1969:'Both leagues agreed to split in 1968, and the first League Championship Series were played in 1969. The Mets and Orioles won them.',
   1973:'American League owners voted 8–4 for the designated hitter in January 1973. The National League didn’t adopt it for good until 2022.',
   1995:'Owners approved the wild card in September 1993. The 1994 strike wiped out its first October, so it began in 1995 with the Yankees and Rockies.',
   2002:'The August 2002 labor deal raised the share of local revenue that clubs pool from 20 percent to 34 percent.',
   2023:'The clock was approved in September 2022 over the players’ votes. In 2023 the average game got about 24 minutes shorter.'
  };
  const events=extra[id].concat(votes.map(([year,title,text,yes,no,fx,flag])=>({
   s:year+off,id:'vote'+year,title,text,really:history[year],
   opts:[{t:yes,say:yes+'.',fx,flag},{t:no,say:no+'.',fx:{sup:3}}]
  }))).sort((a,b)=>a.s-b.s);
  const names={};
  const pool=ice?['Glaciers','Wolves','Blades','Bears','Falcons','Storm','Lynx','Frost']:['Captains','Oaks','Pilots','Hawks','Comets','Foxes','Bisons','Stars'];
  for(const c of Object.keys(typeof WORLD==='undefined'?require('../world').cities:WORLD.cities).concat(Object.keys(data.extra))){
   const i=c.charCodeAt(0)%pool.length;
   names[c]=pool.slice(i).concat(pool.slice(0,i));
  }
  leagues[id]={id,off,name:id.toUpperCase(),full:ice?'National Hockey League':'Major League Baseball',
   sport:ice?'hockey':'baseball',venue:ice?'rink':'ballpark',others:'Other major teams',
   first:1950+off,last:2025+off,term:3,extra:ice?data.extra:{},real,champs,bids,moves,events,names,
   intro:ice?'Six clubs compete for the Stanley Cup in 1950. Will you keep hockey close to its northern roots or take it across the continent?':'In 1950, sixteen clubs play for two pennants. St. Louis has two teams and the West Coast has none.',
   games:ice?[[1900,70],[1968,74],[1969,76],[1971,78],[1975,80],[1993,84],[1996,82]]:[[1900,154],[1962,162]],
   field:ice?[[1900,4],[1968,8],[1980,16]]:[[1900,2],[1969,4,'division'],[1995,8,'wild']],
   edge:ice?.27:.18,swing:ice?1:.68,wear:ice?30:38,limit:ice?6:4,
   room:ice?[[1950,6],[1967,12],[1980,21],[2000,30],[2025,32]]:[[1950,16],[1970,24],[1998,30]],
   need:[[1950,.85],[1980,1.2],[2025,1.55]],tv:[[1950,3],[1970,32],[1990,65],[2025,95]],
   two:['Chicago','Los Angeles','Bay Area','Boston','St. Louis','Philadelphia'],
   draw:ice?Object.fromEntries(['Winnipeg','Calgary','Edmonton','Quebec City','Ottawa','Buffalo'].map(c=>[c,1.3])):{},
   start:{},stars:[],
   // Popularity from big decisions, as in nba.js
   trends:ice?[['cap',2006,3,-3,0]]:[['division',1969,3,-3,0],['wild',1995,4,-4,0]],
   // Seasons a labor fight cuts short, unless the player's settlement set this flag
   saves:ice?{1995:'saved95',2005:'saved05',2013:'saved13'}:{1981:'saved81',1994:'saved94',1995:'saved94'},
   ...(ice?{rival:extra.wha}:{}),broke:{},brokeReal:{},brokeAt:ice?{n29:1979}:{}
  };
 }
 if(typeof LEAGUES!=='undefined')Object.assign(LEAGUES,leagues);
 else module.exports=leagues;
})();
