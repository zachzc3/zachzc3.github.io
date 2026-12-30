// Record pages: each holder holds the record from f to t (null = today). thin = record unclear.
window.REC = {
 stadiums:{
  label:"Stadiums",title:"The biggest stadiums ever built",unit:"people",short:"capacity",
  lede:"The largest arena or stadium of each era, by how many people it could hold. Ancient figures are estimates, and the biggest modern crowds stood on terraces that no longer exist.",
  note:"Racetracks are left out of the record line. Indianapolis Motor Speedway, with about 257,000 seats, appears in the peak and today comparison below.",
  holders:[
   {id:"circus",n:"Circus Maximus",c:"Rome",k:"Italy",lat:41.8861,lon:12.4851,v:150000,ab:1,f:-50,t:549,b:"Rebuilt in stone from c. 50 BC; enlarged under Trajan",civ:"Roman Republic and Empire",note:"A chariot-racing track about 600 m long. Ancient writers give figures from 150,000 to 250,000 spectators. The last races were held in 549, and today it is an open park.",wp:"Circus_Maximus",today:0},
   {id:"gap",n:"No clear record",c:"",k:"",lat:null,lon:null,v:0,thin:1,f:549,t:1903,b:"",civ:"",note:"For about 1,350 years no single venue is known to have matched the Circus Maximus; medieval and early modern crowds gathered in squares and on open fields."},
   {id:"hampden",n:"Hampden Park",c:"Glasgow",k:"Scotland",lat:55.8258,lon:-4.2519,v:149547,f:1903,t:1926,b:"Opened 1903",civ:"United Kingdom (Queen's Park Football Club)",note:"Its record crowd of 149,547 for Scotland against England in 1937 is still a European record. All-seat rebuilding has cut it to about 52,000.",wp:"Hampden_Park",today:51866},
   {id:"strahov",n:"Strahov Stadium",c:"Prague",k:"Czech Republic",lat:50.0806,lon:14.3878,v:220000,ab:1,f:1926,t:null,b:"1926, rebuilt in concrete in the 1930s",civ:"Czechoslovakia (built for the Sokol gymnastics festivals)",note:"Built for mass gymnastics displays with thousands of performers on a field big enough for several football pitches. Figures run from about 220,000 to 250,000, it was never filled, and it no longer hosts big events.",wp:"Strahov_Stadium",today:0}
  ],
  compareTitle:"Peak crowd or capacity, against what each holds today",
  compare:[
   {n:"Circus Maximus",peak:150000,now:0,ab:1,nowNote:"ruin, now a park"},
   {n:"Strahov Stadium",peak:220000,now:0,ab:1,nowNote:"no big events"},
   {n:"Maracanã",peak:199854,now:78838,nowNote:"1950 World Cup crowd"},
   {n:"Indianapolis Motor Speedway",peak:400000,now:257325,ab:1,nowNote:"racetrack, seats today"},
   {n:"Rungrado 1st of May Stadium",peak:150000,now:114000,ab:1,nowNote:"claimed original capacity"},
   {n:"Hampden Park",peak:149547,now:51866,nowNote:"1937 crowd"},
   {n:"Estadio Azteca",peak:136274,now:87523,nowNote:"record crowd"},
   {n:"Old Estádio da Luz",peak:135000,now:64642,nowNote:"replaced in 2003"},
   {n:"Narendra Modi Stadium",peak:132000,now:132000,nowNote:"largest stadium in use"},
   {n:"Old Wembley",peak:127000,now:90000,nowNote:"replaced by new Wembley"},
   {n:"Melbourne Cricket Ground",peak:121696,now:100024,nowNote:"1970 crowd"},
   {n:"Michigan Stadium",peak:115109,now:107601,nowNote:"2013 crowd"}
  ]
 },
 bridges:{
  label:"Bridges",title:"The longest bridge span through history",unit:"m",short:"main span",
  lede:"The longest single span of any bridge, from Roman stone arches to suspension bridges two kilometres across. Older spans are approximate.",
  note:"A bridge can be long overall and still have short spans. This tracks the biggest gap a bridge crosses in one leap.",
  holders:[
   {id:"pontsm",n:"Pont-Saint-Martin bridge",c:"Pont-Saint-Martin",k:"Italy",lat:45.5975,lon:7.7955,v:35,ab:1,f:-25,t:605,b:"c. 25 BC",civ:"Roman Empire",note:"A single Roman stone arch over a mountain torrent in the Alps, still in use.",wp:"Pont-Saint-Martin_(bridge)"},
   {id:"zhaozhou",n:"Zhaozhou Bridge",c:"Zhao County",k:"China",lat:37.7108,lon:114.764,v:37.4,f:605,t:1356,b:"595 to 605",civ:"Sui dynasty (engineer Li Chun)",note:"The oldest open-spandrel stone arch bridge in the world. Its side openings save weight and let floodwater through.",wp:"Zhaozhou_Bridge"},
   {id:"castel",n:"Castelvecchio Bridge",c:"Verona",k:"Italy",lat:45.44,lon:10.9875,v:48.7,f:1356,t:1377,b:"1354 to 1356",civ:"Della Scala lords of Verona",note:"Blown up by retreating German troops in 1945 and rebuilt from the original stones.",wp:"Castelvecchio_Bridge"},
   {id:"trezzo",n:"Trezzo sull'Adda Bridge",c:"Trezzo sull'Adda",k:"Italy",lat:45.6063,lon:9.5196,v:72,f:1377,t:1416,b:"1370 to 1377",civ:"Visconti lords of Milan",note:"A stone arch so far ahead of its time that no masonry arch matched it for about 500 years. It was destroyed in a war in 1416.",wp:"Trezzo_sull'Adda_Bridge"},
   {id:"castel2",ref:"castel",f:1416,t:1430},
   {id:"chakzam",n:"Chushul Chakzam",c:"near Chushul, Tibet",k:"China",lat:29.36,lon:90.73,v:137,ab:1,f:1430,t:1820,b:"c. 1430",civ:"Tibet (the engineer and monk Thangtong Gyalpo)",note:"An iron-chain footbridge, one of many chain bridges Thangtong Gyalpo built across Himalayan rivers centuries before Europe's.",wp:"Chushul_Chakzam"},
   {id:"union",n:"Union Chain Bridge",c:"Horncliffe",k:"England and Scotland",lat:55.7528,lon:-2.1052,v:137,f:1820,t:1826,b:"1818 to 1820",civ:"United Kingdom (Samuel Brown)",note:"The oldest suspension bridge still carrying traffic, joining England and Scotland over the River Tweed.",wp:"Union_Chain_Bridge"},
   {id:"menai",n:"Menai Suspension Bridge",c:"Anglesey",k:"Wales",lat:53.2203,lon:-4.1627,v:176,f:1826,t:1834,b:"1819 to 1826",civ:"United Kingdom (Thomas Telford)",note:"Built high enough for tall sailing ships to pass beneath, on the road from London to Ireland.",wp:"Menai_Suspension_Bridge"},
   {id:"fribourg",n:"Great Suspension Bridge",c:"Fribourg",k:"Switzerland",lat:46.8065,lon:7.162,v:271,f:1834,t:1849,b:"1832 to 1834",civ:"Switzerland (Joseph Chaley)",note:"Hung on wire cables rather than chains, an early sign of how suspension bridges would grow. Replaced in 1924.",wp:"Zähringen_Bridge"},
   {id:"wheeling",n:"Wheeling Suspension Bridge",c:"Wheeling, West Virginia",k:"United States",lat:40.07,lon:-80.7266,v:308,f:1849,t:1851,b:"1847 to 1849",civ:"United States (Charles Ellet Jr.)",note:"A storm tore its deck down in 1854; rebuilt, it still carries cars over the Ohio River.",wp:"Wheeling_Suspension_Bridge"},
   {id:"queenston",n:"Queenston–Lewiston Bridge",c:"Lewiston, New York",k:"United States and Canada",lat:43.1533,lon:-79.0447,v:317,f:1851,t:1866,b:"1851",civ:"United States and Canada (Edward Serrell)",note:"Its cables spanned 317 m across the Niagara gorge. Ice storms wrecked it in 1864.",wp:"Queenston–Lewiston_Bridge"},
   {id:"roebling",n:"John A. Roebling Suspension Bridge",c:"Cincinnati and Covington",k:"United States",lat:39.0922,lon:-84.5097,v:322,f:1866,t:1869,b:"1856 to 1866",civ:"United States (John A. Roebling)",note:"Roebling's rehearsal for the Brooklyn Bridge.",wp:"John_A._Roebling_Suspension_Bridge"},
   {id:"clifton",n:"Niagara Clifton Bridge",c:"Niagara Falls",k:"United States and Canada",lat:43.0907,lon:-79.07,v:384,f:1869,t:1883,b:"1868 to 1869",civ:"United States and Canada (Samuel Keefer)",note:"A narrow carriage bridge within sight of the falls. A storm destroyed it in 1889.",wp:"Niagara_Clifton_Bridge"},
   {id:"brooklyn",n:"Brooklyn Bridge",c:"New York City",k:"United States",lat:40.7061,lon:-73.9969,v:486,f:1883,t:1890,b:"1869 to 1883",civ:"United States (John, Washington and Emily Roebling)",note:"The first steel-wire suspension bridge. Emily Roebling ran much of the work after her husband fell ill.",wp:"Brooklyn_Bridge"},
   {id:"forth",n:"Forth Bridge",c:"Queensferry",k:"Scotland",lat:56.0005,lon:-3.3884,v:521,f:1890,t:1917,b:"1882 to 1890",civ:"United Kingdom (John Fowler and Benjamin Baker)",note:"A steel cantilever railway bridge built after the Tay Bridge disaster, deliberately massive so people would trust it.",wp:"Forth_Bridge"},
   {id:"quebec",n:"Quebec Bridge",c:"Quebec City",k:"Canada",lat:46.7464,lon:-71.2878,v:549,f:1917,t:1929,b:"1904 to 1917",civ:"Canada",note:"It collapsed twice while being built, in 1907 and 1916, killing 88 workers. It is still the longest cantilever span.",wp:"Quebec_Bridge"},
   {id:"ambassador",n:"Ambassador Bridge",c:"Detroit and Windsor",k:"United States and Canada",lat:42.3122,lon:-83.0743,v:564,f:1929,t:1931,b:"1927 to 1929",civ:"United States and Canada",note:"Still one of the busiest border crossings in North America.",wp:"Ambassador_Bridge"},
   {id:"gwb",n:"George Washington Bridge",c:"New York City",k:"United States",lat:40.8517,lon:-73.9527,v:1067,f:1931,t:1937,b:"1927 to 1931",civ:"United States (Othmar Ammann)",note:"It nearly doubled the record in one jump, and it is now the busiest motor-vehicle bridge in the world.",wp:"George_Washington_Bridge"},
   {id:"gg",n:"Golden Gate Bridge",c:"San Francisco",k:"United States",lat:37.8199,lon:-122.4783,v:1280,f:1937,t:1964,b:"1933 to 1937",civ:"United States (Joseph Strauss)",note:"Painted International Orange so it stands out in the fog.",wp:"Golden_Gate_Bridge"},
   {id:"verrazzano",n:"Verrazzano-Narrows Bridge",c:"New York City",k:"United States",lat:40.6066,lon:-74.0447,v:1298,f:1964,t:1981,b:"1959 to 1964",civ:"United States (Othmar Ammann)",note:"Its towers are about 4 cm farther apart at the top than at the bottom, because of the curve of the Earth.",wp:"Verrazzano-Narrows_Bridge"},
   {id:"humber",n:"Humber Bridge",c:"Hull",k:"England",lat:53.7062,lon:-0.4502,v:1410,f:1981,t:1998,b:"1972 to 1981",civ:"United Kingdom",note:"Its towers are concrete, not steel, an unusual choice for a record suspension bridge.",wp:"Humber_Bridge"},
   {id:"akashi",n:"Akashi Kaikyō Bridge",c:"Kobe",k:"Japan",lat:34.6167,lon:135.0214,v:1991,f:1998,t:2022,b:"1988 to 1998",civ:"Japan",note:"The 1995 Kobe earthquake pushed its towers about a metre apart during construction, lengthening the span.",wp:"Akashi_Kaikyō_Bridge"},
   {id:"canakkale",n:"1915 Çanakkale Bridge",c:"Dardanelles",k:"Turkey",lat:40.3483,lon:26.6386,v:2023,f:2022,t:null,b:"2017 to 2022",civ:"Turkey",note:"Its 2,023 m span marks the centenary of the Turkish Republic in 2023, and its towers are 318 m tall.",wp:"1915_Çanakkale_Bridge"}
  ]
 },
 domes:{
  label:"Domes",title:"The widest domes ever built",unit:"m",short:"diameter",
  lede:"The widest dome of each era, from a Bronze Age tomb to stadium roofs over 300 metres across. For about 1,300 years, nothing beat the Pantheon.",
  note:"Figures follow Wikipedia's list of largest domes. Sources disagree for 1985 to 2001, after the Istra dome collapsed.",
  holders:[
   {id:"atreus",n:"Treasury of Atreus",c:"Mycenae",k:"Greece",lat:37.7277,lon:22.7535,v:14.5,f:-1250,t:-100,b:"c. 1250 BC",civ:"Mycenaean Greece",note:"A tomb roofed by rings of stone, each stepped slightly inward. It stayed the widest dome for over a thousand years.",wp:"Treasury_of_Atreus"},
   {id:"baiae",n:"Temple of Mercury",c:"Baiae",k:"Italy",lat:40.8167,lon:14.07,v:21.55,f:-100,t:-19,b:"1st century BC",civ:"Roman Republic",note:"Probably part of a bath complex. It is the oldest surviving large concrete dome.",wp:"Temple_of_Mercury_(Baiae)"},
   {id:"agrippa",n:"Baths of Agrippa",c:"Rome",k:"Italy",lat:41.8977,lon:12.4763,v:25,ab:1,f:-19,t:109,b:"c. 19 BC",civ:"Roman Empire",note:"The first great public baths of Rome. Only fragments survive.",wp:"Baths_of_Agrippa"},
   {id:"trajan",n:"Baths of Trajan",c:"Rome",k:"Italy",lat:41.8925,lon:12.4955,v:30,ab:1,f:109,t:128,b:"104 to 109",civ:"Roman Empire",note:"A half dome over part of a vast bath complex built on the ruins of Nero's palace.",wp:"Baths_of_Trajan"},
   {id:"pantheon",n:"Pantheon",c:"Rome",k:"Italy",lat:41.8986,lon:12.4769,v:43.4,f:128,t:1436,b:"113 to 125",civ:"Roman Empire (Emperor Hadrian)",note:"Its concrete gets lighter toward the top, and a 9 m hole at the crown lets in the sky. It is still the largest unreinforced concrete dome.",wp:"Pantheon,_Rome"},
   {id:"florence",n:"Florence Cathedral",c:"Florence",k:"Italy",lat:43.7731,lon:11.256,v:45.5,ab:1,f:1436,t:1871,b:"Dome 1420 to 1436",civ:"Republic of Florence (Filippo Brunelleschi)",note:"Built without a wooden frame to hold it up, using a herringbone brick pattern that held each ring in place. Measurements vary from about 42 to 45.5 m.",wp:"Florence_Cathedral"},
   {id:"albert",n:"Royal Albert Hall",c:"London",k:"England",lat:51.5009,lon:-0.1774,v:56.5,f:1871,t:1873,b:"1867 to 1871",civ:"United Kingdom",note:"An oval iron-and-glass dome, 56.5 m across its width.",wp:"Royal_Albert_Hall"},
   {id:"rotunde",n:"Rotunde",c:"Vienna",k:"Austria",lat:48.2167,lon:16.408,v:101.7,f:1873,t:1937,b:"1873",civ:"Austria-Hungary",note:"Built for the 1873 World's Fair, with a wrought-iron dome over 100 m wide. It burned down in 1937.",wp:"Rotunde_(Vienna)"},
   {id:"leipzig",n:"Leipzig Market Hall",c:"Leipzig",k:"Germany",lat:51.325,lon:12.38,v:65.8,f:1937,t:1955,b:"1929 to 1930",civ:"Germany",note:"A thin reinforced-concrete dome that took the record when the Rotunde burned.",wp:"Großmarkthalle_Leipzig"},
   {id:"charlotte",n:"Charlotte Coliseum",c:"Charlotte, North Carolina",k:"United States",lat:35.2061,lon:-80.8167,v:101,f:1955,t:1957,b:"1955",civ:"United States",note:"A steel dome over a sports arena, now called Bojangles Coliseum.",wp:"Bojangles_Coliseum"},
   {id:"belgrade",n:"Belgrade Fair, Hall 1",c:"Belgrade",k:"Serbia",lat:44.7853,lon:20.4422,v:109,f:1957,t:1963,b:"1957",civ:"Yugoslavia",note:"A prestressed concrete dome over an exhibition hall.",wp:"Belgrade_Fair"},
   {id:"assembly",n:"Assembly Hall",c:"Champaign, Illinois",k:"United States",lat:40.0962,lon:-88.2359,v:122,f:1963,t:1964,b:"1959 to 1963",civ:"United States (University of Illinois)",note:"A concrete saucer of a roof over a college basketball arena, now the State Farm Center.",wp:"State_Farm_Center"},
   {id:"astrodome",n:"Astrodome",c:"Houston",k:"United States",lat:29.6847,lon:-95.4072,v:196,f:1964,t:1975,b:"1962 to 1965",civ:"United States",note:"The first domed sports stadium. Grass died under its roof, so it gave the world AstroTurf.",wp:"Astrodome"},
   {id:"superdome",n:"Louisiana Superdome",c:"New Orleans",k:"United States",lat:29.9511,lon:-90.0812,v:207,f:1975,t:1984,b:"1971 to 1975",civ:"United States",note:"Its steel roof covers about 5 hectares. It sheltered thousands during Hurricane Katrina in 2005.",wp:"Caesars_Superdome"},
   {id:"istra",n:"Istra dome",c:"Istra",k:"Russia",lat:55.92,lon:36.86,v:236.5,f:1984,t:1985,b:"1984",civ:"Soviet Union",note:"A huge steel dome that collapsed in January 1985, a few months after it was finished.",wp:"",ab:1},
   {id:"super2",ref:"superdome",f:1985,t:2001,unc:1},
   {id:"oita",n:"Oita Stadium",c:"Ōita",k:"Japan",lat:33.2006,lon:131.6575,v:274,f:2001,t:2013,b:"1996 to 2001",civ:"Japan (Kisho Kurokawa)",note:"Its roof slides open like an eyelid. Built for the 2002 World Cup.",wp:"Oita_Stadium"},
   {id:"singapore",n:"Singapore National Stadium",c:"Singapore",k:"Singapore",lat:1.304,lon:103.8746,v:312,f:2013,t:null,b:"2010 to 2014",civ:"Singapore",note:"The largest dome in the world, with a roof that can close over the stadium in about 20 minutes.",wp:"National_Stadium,_Singapore"}
  ]
 },
 statues:{
  label:"Statues",title:"The tallest statues through history",unit:"m",short:"statue height",
  lede:"The tallest statue standing in each era, measured without its pedestal. The Great Sphinx held the record for over 2,000 years, and a Buddha carved from a cliff in China held it for more than 1,100.",
  note:"Heights follow Wikipedia's list of tallest statues, statue only. Ancient heights are estimates.",
  holders:[
   {id:"sphinx",n:"Great Sphinx of Giza",c:"Giza",k:"Egypt",lat:29.9753,lon:31.1376,v:20,f:-2500,t:-280,b:"c. 2500 BC",civ:"Old Kingdom Egypt",note:"Carved from the bedrock of the Giza plateau, about 73 m long and 20 m high.",wp:"Great_Sphinx_of_Giza",ab:1},
   {id:"rhodes",n:"Colossus of Rhodes",c:"Rhodes",k:"Greece",lat:36.451,lon:28.226,v:33,ab:1,f:-280,t:-226,b:"c. 292 to 280 BC",civ:"Hellenistic Rhodes",note:"A bronze statue of the sun god Helios, paid for by selling the weapons of a failed siege. An earthquake toppled it in 226 BC.",wp:"Colossus_of_Rhodes"},
   {id:"sgap",n:"No clear record",lat:null,lon:null,v:0,thin:1,f:-226,t:68,c:"",k:"",b:"",civ:"",note:"After the Colossus fell, no statue of its size is known until the Romans."},
   {id:"nero",n:"Colossus of Nero",c:"Rome",k:"Italy",lat:41.8908,lon:12.4914,v:30,ab:1,f:68,t:618,unc:1,b:"c. AD 64 to 68",civ:"Roman Empire",note:"A bronze statue of Nero later turned into the sun god. It gave its name to the Colosseum beside it. When it finally disappeared is not known.",wp:"Colossus_of_Nero"},
   {id:"bamiyan",n:"Buddhas of Bamiyan",c:"Bamiyan",k:"Afghanistan",lat:34.832,lon:67.8266,v:55,f:618,t:803,b:"c. AD 590 to 640",civ:"Buddhist kingdoms on the Silk Road",note:"Two Buddhas carved into a cliff, the taller 55 m. The Taliban destroyed them in 2001.",wp:"Buddhas_of_Bamiyan",ab:1},
   {id:"leshan",n:"Leshan Giant Buddha",c:"Leshan",k:"China",lat:29.5446,lon:103.7733,v:71,f:803,t:1967,b:"713 to 803",civ:"Tang dynasty",note:"Carved from a red sandstone cliff where three rivers meet, partly to calm the waters for boats. The tallest statue for about 1,160 years.",wp:"Leshan_Giant_Buddha"},
   {id:"motherland",n:"The Motherland Calls",c:"Volgograd",k:"Russia",lat:48.7424,lon:44.537,v:85,f:1967,t:1989,b:"1959 to 1967",civ:"Soviet Union",note:"A memorial to the Battle of Stalingrad. Steel cables inside the concrete hold it up.",wp:"The_Motherland_Calls"},
   {id:"kitanomiyako",n:"Kita no Miyako Dai Kannon",c:"Ashibetsu",k:"Japan",lat:43.518,lon:142.19,v:88,f:1989,t:1991,b:"1989",civ:"Japan",note:"A white statue of the goddess of mercy on the island of Hokkaido.",wp:"Hokkaido_Kannon"},
   {id:"sendai",n:"Sendai Daikannon",c:"Sendai",k:"Japan",lat:38.326,lon:140.85,v:92,f:1991,t:1993,b:"1991",civ:"Japan",note:"Holds a wish-granting jewel and a water flask; visitors can go up inside it.",wp:"Sendai_Daikannon"},
   {id:"ushiku",n:"Ushiku Daibutsu",c:"Ushiku",k:"Japan",lat:35.9826,lon:140.219,v:100,f:1993,t:2008,b:"1989 to 1993",civ:"Japan",note:"A bronze Buddha with a viewing floor at chest height, 120 m tall with its base.",wp:"Ushiku_Daibutsu"},
   {id:"laykyun",n:"Laykyun Sekkya",c:"Monywa",k:"Myanmar",lat:22.0786,lon:95.2878,v:115.8,f:2008,t:2008,b:"1996 to 2008",civ:"Myanmar",note:"A standing Buddha that held the record for only a few months in 2008.",wp:"Laykyun_Sekkya"},
   {id:"springtemple",n:"Spring Temple Buddha",c:"Lushan County",k:"China",lat:33.7766,lon:112.4596,v:128,f:2008,t:2018,b:"1997 to 2008",civ:"China",note:"Built partly in response to the destruction of the Bamiyan Buddhas. With its lotus throne and base it stands 208 m.",wp:"Spring_Temple_Buddha"},
   {id:"unity",n:"Statue of Unity",c:"Kevadiya",k:"India",lat:21.838,lon:73.7191,v:182,f:2018,t:null,b:"2013 to 2018",civ:"India",note:"A statue of the independence leader Vallabhbhai Patel, about twice the height of the Statue of Liberty with its pedestal.",wp:"Statue_of_Unity"}
  ]
 }
};
