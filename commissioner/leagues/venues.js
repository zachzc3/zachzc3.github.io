// Primary home names by opening calendar year. Midseason changes use one representative name.
const homeVenue=(()=>{
 const rows={
 mlb:`
m7 1950 Braves Field|1953 County Stadium|1966 Atlanta Stadium|1976 Atlanta–Fulton County Stadium|1997 Turner Field|2017 SunTrust Park|2020 Truist Park
m20 1950 Fenway Park
m22 1950 Ebbets Field|1958 Los Angeles Memorial Coliseum|1962 Dodger Stadium
m40 1950 Wrigley Field
m43 1950 Comiskey Park|2003 U.S. Cellular Field|2017 Guaranteed Rate Field|2025 Rate Field
m46 1950 Crosley Field|1970 Riverfront Stadium|1996 Cinergy Field|2003 Great American Ball Park
m52 1950 Cleveland Stadium|1994 Jacobs Field|2008 Progressive Field
m68 1950 Briggs Stadium|1961 Tiger Stadium|2000 Comerica Park
m129 1950 Polo Grounds|1958 Seals Stadium|1960 Candlestick Park|1995 3Com Park|2000 Pacific Bell Park|2004 SBC Park|2006 AT&T Park|2019 Oracle Park
m137 1950 Yankee Stadium|1974 Shea Stadium|1976 Yankee Stadium
m6 1950 Shibe Park|1953 Connie Mack Stadium|1955 Municipal Stadium|1968 Oakland–Alameda County Coliseum|1998 Network Associates Coliseum|2004 McAfee Coliseum|2009 Oakland–Alameda County Coliseum|2011 O.co Coliseum|2016 Oakland Coliseum|2019 RingCentral Coliseum|2023 Oakland Coliseum|2025 Sutter Health Park
m149 1950 Shibe Park|1953 Connie Mack Stadium|1971 Veterans Stadium|2004 Citizens Bank Park
m156 1950 Forbes Field|1970 Three Rivers Stadium|2001 PNC Park
m14 1950 Sportsman’s Park|1954 Memorial Stadium|1992 Oriole Park at Camden Yards
m181 1950 Sportsman’s Park|1953 Busch Stadium|1966 Busch Memorial Stadium|2006 Busch Stadium
m114 1950 Griffith Stadium|1961 Metropolitan Stadium|1982 Hubert H. Humphrey Metrodome|2010 Target Field
m0 1961 Wrigley Field|1962 Chávez Ravine|1966 Anaheim Stadium|1998 Edison International Field of Anaheim|2004 Angel Stadium of Anaheim
m191 1961 Griffith Stadium|1962 D.C. Stadium|1969 RFK Stadium|1972 Arlington Stadium|1994 The Ballpark in Arlington|2004 Ameriquest Field|2007 Rangers Ballpark in Arlington|2014 Globe Life Park|2020 Globe Life Field
m76 1962 Colt Stadium|1965 Astrodome|2000 Enron Field|2002 Minute Maid Park|2025 Daikin Park
m133 1962 Polo Grounds|1964 Shea Stadium|2009 Citi Field
m89 1969 Municipal Stadium|1973 Royals Stadium|1993 Kauffman Stadium
m118 1969 Jarry Park|1977 Olympic Stadium|2005 RFK Stadium|2008 Nationals Park
m166 1969 San Diego Stadium|1981 Jack Murphy Stadium|1997 Qualcomm Stadium|2004 Petco Park
m108 1969 Sick’s Stadium|1970 County Stadium|2001 Miller Park|2021 American Family Field
m173 1977 Kingdome|1999 Safeco Field|2019 T-Mobile Park
m192 1977 Exhibition Stadium|1989 SkyDome|2005 Rogers Centre|2020 Sahlen Field|2021 TD Ballpark / Sahlen Field / Rogers Centre|2022 Rogers Centre
m56 1993 Mile High Stadium|1995 Coors Field
m70 1993 Joe Robbie Stadium|1996 Pro Player Stadium|2005 Dolphins Stadium|2006 Dolphin Stadium|2009 Land Shark Stadium|2010 Sun Life Stadium|2012 Marlins Park|2021 loanDepot park
m5 1998 Bank One Ballpark|2006 Chase Field
m186 1998 Tropicana Field|2025 George M. Steinbrenner Field`,
 nhl:`
n17 1950 Boston Garden|1995 FleetCenter|2005 TD Banknorth Garden|2009 TD Garden
n36 1950 Chicago Stadium|1994 United Center
n67 1950 Olympia Stadium|1979 Joe Louis Arena|2017 Little Caesars Arena
n117 1950 Montreal Forum|1995 Montreal Forum / Molson Centre|1996 Molson Centre|2002 Bell Centre
n135 1950 Madison Square Garden
n194 1950 Maple Leaf Gardens|1998 Maple Leaf Gardens / Air Canada Centre|1999 Air Canada Centre|2018 Scotiabank Arena
n98 1967 The Forum|1988 Great Western Forum|1999 Staples Center|2021 Staples Center / Crypto.com Arena|2022 Crypto.com Arena
n60 1967 Met Center|1993 Reunion Arena|2001 American Airlines Center
n29 1967 Oakland–Alameda County Coliseum Arena|1976 Richfield Coliseum
n148 1967 Spectrum|1996 CoreStates Center|1998 First Union Center|2003 Wachovia Center|2010 Wells Fargo Center|2025 Xfinity Mobile Arena
n155 1967 Civic Arena|1999 Mellon Arena|2010 Consol Energy Center|2016 PPG Paints Arena
n178 1967 St. Louis Arena|1977 Checkerdome|1983 St. Louis Arena|1994 Kiel Center|2000 Savvis Center|2006 Scottrade Center|2018 Enterprise Center
n26 1970 Buffalo Memorial Auditorium|1996 Marine Midland Arena|2000 HSBC Arena|2011 First Niagara Center|2016 KeyBank Center
n200 1970 Pacific Coliseum|1995 General Motors Place|2010 Rogers Arena
n9 1972 Omni Coliseum|1980 Stampede Corral|1983 Olympic Saddledome|1995 Canadian Airlines Saddledome|2000 Pengrowth Saddledome|2010 Scotiabank Saddledome
n130 1972 Nassau Coliseum|2015 Barclays Center|2018 Nassau Coliseum / Barclays Center|2020 Nassau Coliseum|2021 UBS Arena
n56 1974 Kemper Arena|1976 McNichols Sports Arena|1982 Brendan Byrne Arena|1996 Continental Airlines Arena|2007 Prudential Center
n204 1974 Capital Centre|1993 USAir Arena|1997 MCI Center|2006 Verizon Center|2017 Capital One Arena
n69 1979 Northlands Coliseum|1995 Edmonton Coliseum|1998 Skyreach Centre|2003 Rexall Place|2016 Rogers Place
n31 1979 Hartford Civic Center|1997 Greensboro Coliseum|1999 Raleigh Entertainment and Sports Arena|2002 RBC Center|2012 PNC Arena|2024 Lenovo Center
n55 1979 Colisée de Québec|1995 McNichols Sports Arena|1999 Pepsi Center|2020 Ball Arena
n4 1979 Winnipeg Arena|1996 America West Arena|2003 Glendale Arena|2006 Jobing.com Arena|2014 Gila River Arena|2022 Mullett Arena|2024 Delta Center
n171 1991 Cow Palace|1993 San Jose Arena|2001 Compaq Center|2002 HP Pavilion|2013 SAP Center
n144 1992 Ottawa Civic Centre|1995 Ottawa Civic Centre / The Palladium|1996 Corel Centre|2006 Scotiabank Place|2013 Canadian Tire Centre
n187 1992 Expo Hall|1993 ThunderDome|1996 Ice Palace|2002 St. Pete Times Forum|2011 Tampa Bay Times Forum|2014 Amalie Arena|2025 Benchmark International Arena
n71 1993 Miami Arena|1998 National Car Rental Center|2002 Office Depot Center|2005 BankAtlantic Center|2012 BB&T Center|2021 FLA Live Arena|2023 Amerant Bank Arena
n1 1993 Arrowhead Pond of Anaheim|2006 Honda Center
n119 1998 Nashville Arena|1999 Gaylord Entertainment Center|2007 Sommet Center|2010 Bridgestone Arena
n11 1999 Philips Arena|2011 MTS Centre|2017 Bell MTS Place|2021 Canada Life Centre
n57 2000 Nationwide Arena
n116 2000 Xcel Energy Center|2025 Grand Casino Arena
n202 2017 T-Mobile Arena
n172 2021 Climate Pledge Arena`,
 nba:`
ATL 1950 Wharton Field House|1951 Milwaukee Arena|1955 Kiel Auditorium|1968 Alexander Memorial Coliseum|1972 Omni Coliseum|1997 Georgia Dome|1999 Philips Arena|2018 State Farm Arena
BOS 1950 Boston Garden|1995 FleetCenter|2005 TD Banknorth Garden|2009 TD Garden
BKN 1976 Nassau Coliseum|1977 Rutgers Athletic Center|1981 Brendan Byrne Arena|1996 Continental Airlines Arena|2007 Izod Center|2010 Prudential Center|2012 Barclays Center
CHA 1988 Charlotte Coliseum|2005 Charlotte Bobcats Arena|2008 Time Warner Cable Arena|2016 Spectrum Center
CHI 1966 International Amphitheatre|1967 Chicago Stadium|1994 United Center
CLE 1970 Cleveland Arena|1974 Richfield Coliseum|1994 Gund Arena|2005 Quicken Loans Arena|2019 Rocket Mortgage FieldHouse|2025 Rocket Arena
DAL 1980 Reunion Arena|2001 American Airlines Center
DEN 1975 McNichols Sports Arena|1999 Pepsi Center|2020 Ball Arena
DET 1950 North Side High School Gym|1952 Allen County War Memorial Coliseum|1957 Olympia Stadium|1961 Cobo Arena|1978 Pontiac Silverdome|1988 The Palace of Auburn Hills|2017 Little Caesars Arena
GSW 1950 Philadelphia Arena|1952 Philadelphia Convention Hall|1962 Cow Palace|1966 San Francisco Civic Auditorium|1971 Oakland Coliseum Arena|1996 San Jose Arena|1997 The Arena in Oakland|2006 Oracle Arena|2019 Chase Center
HOU 1967 San Diego Sports Arena|1971 Hofheinz Pavilion|1975 The Summit|1998 Compaq Center|2003 Toyota Center
IND 1974 Market Square Arena|1999 Conseco Fieldhouse|2011 Bankers Life Fieldhouse|2021 Gainbridge Fieldhouse
LAC 1970 Buffalo Memorial Auditorium|1978 San Diego Sports Arena|1984 Los Angeles Memorial Sports Arena|1999 Staples Center|2021 Staples Center / Crypto.com Arena|2022 Crypto.com Arena|2024 Intuit Dome
LAL 1950 Minneapolis Auditorium|1960 Los Angeles Memorial Sports Arena|1967 The Forum|1988 Great Western Forum|1999 Staples Center|2021 Staples Center / Crypto.com Arena|2022 Crypto.com Arena
MEM 1995 General Motors Place|2001 Pyramid Arena|2004 FedExForum
MIA 1988 Miami Arena|1999 AmericanAirlines Arena|2021 FTX Arena|2023 Kaseya Center
MIL 1968 Milwaukee Arena|1974 MECCA Arena|1988 Bradley Center|2012 BMO Harris Bradley Center|2018 Fiserv Forum
MIN 1989 Hubert H. Humphrey Metrodome|1990 Target Center
NOP 2002 New Orleans Arena|2005 Ford Center (Oklahoma City)|2007 New Orleans Arena|2014 Smoothie King Center
NYK 1950 Madison Square Garden
OKC 1967 Seattle Center Coliseum|1978 Kingdome|1985 Seattle Center Coliseum|1994 Tacoma Dome|1995 KeyArena|2008 Ford Center|2010 Oklahoma City Arena|2011 Chesapeake Energy Arena|2021 Paycom Center
ORL 1989 Orlando Arena|1999 TD Waterhouse Centre|2006 Amway Arena|2010 Amway Center|2023 Kia Center
PHI 1950 State Fair Coliseum|1951 Onondaga County War Memorial|1963 Philadelphia Convention Hall|1967 Spectrum|1996 CoreStates Center|1998 First Union Center|2003 Wachovia Center|2010 Wells Fargo Center|2025 Xfinity Mobile Arena
PHX 1968 Arizona Veterans Memorial Coliseum|1992 America West Arena|2006 US Airways Center|2015 Talking Stick Resort Arena|2020 Phoenix Suns Arena|2021 Footprint Center|2025 Mortgage Matchup Center
POR 1970 Memorial Coliseum|1995 Rose Garden|2013 Moda Center
SAC 1950 Edgerton Park Arena|1955 Rochester War Memorial|1957 Cincinnati Gardens|1972 Municipal Auditorium / Omaha Civic Auditorium|1974 Kemper Arena|1985 ARCO Arena|2011 Power Balance Pavilion|2012 Sleep Train Arena|2016 Golden 1 Center
SAS 1973 HemisFair Arena|1993 Alamodome|2002 SBC Center|2005 AT&T Center|2023 Frost Bank Center
TOR 1995 SkyDome|1998 Air Canada Centre|2018 Scotiabank Arena|2020 Amalie Arena (Tampa)|2021 Scotiabank Arena
UTA 1974 Municipal Auditorium|1975 Louisiana Superdome|1979 Salt Palace|1991 Delta Center|2006 EnergySolutions Arena|2015 Vivint Smart Home Arena|2020 Vivint Arena|2023 Delta Center
WAS 1961 International Amphitheatre|1962 Chicago Coliseum|1963 Baltimore Civic Center|1973 Capital Centre|1993 USAir Arena|1997 MCI Center|2006 Verizon Center|2017 Capital One Arena
BLB 1950 Baltimore Coliseum
INO 1950 Butler Fieldhouse
WSC 1950 Uline Arena`,
 nfl:`
ARI 1950 Comiskey Park|1960 Busch Stadium|1966 Busch Memorial Stadium|1988 Sun Devil Stadium|2006 University of Phoenix Stadium|2018 State Farm Stadium
ATL 1966 Atlanta Stadium|1976 Atlanta–Fulton County Stadium|1992 Georgia Dome|2017 Mercedes-Benz Stadium
BAL 1996 Memorial Stadium|1998 Ravens Stadium at Camden Yards|1999 PSINet Stadium|2002 Ravens Stadium|2003 M&T Bank Stadium
BUF 1960 War Memorial Stadium|1973 Rich Stadium|1998 Ralph Wilson Stadium|2016 New Era Field|2020 Bills Stadium|2021 Highmark Stadium
CAR 1995 Memorial Stadium (Clemson)|1996 Ericsson Stadium|2004 Bank of America Stadium
CHI 1950 Wrigley Field|1971 Soldier Field|2002 Memorial Stadium (Champaign)|2003 Soldier Field
CIN 1968 Nippert Stadium|1970 Riverfront Stadium|1996 Cinergy Field|2000 Paul Brown Stadium|2022 Paycor Stadium
CLE 1950 Cleveland Stadium|1999 Cleveland Browns Stadium|2013 FirstEnergy Stadium|2023 Cleveland Browns Stadium|2024 Huntington Bank Field
DAL 1960 Cotton Bowl|1971 Texas Stadium|2009 Cowboys Stadium|2013 AT&T Stadium
DEN 1960 Bears Stadium|1968 Mile High Stadium|2001 Invesco Field at Mile High|2011 Sports Authority Field at Mile High|2018 Broncos Stadium at Mile High|2019 Empower Field at Mile High
DET 1950 Briggs Stadium|1961 Tiger Stadium|1975 Pontiac Silverdome|2002 Ford Field
GNB 1950 City Stadium|1965 Lambeau Field
HOU 2002 Reliant Stadium|2014 NRG Stadium
IND 1953 Memorial Stadium|1984 Hoosier Dome|1994 RCA Dome|2008 Lucas Oil Stadium
JAX 1995 Jacksonville Municipal Stadium|1997 Alltel Stadium|2007 Jacksonville Municipal Stadium|2010 EverBank Field|2018 TIAA Bank Field|2023 EverBank Stadium
KAN 1960 Cotton Bowl|1963 Municipal Stadium|1972 Arrowhead Stadium|2021 GEHA Field at Arrowhead Stadium
OAK 1960 Kezar Stadium|1961 Candlestick Park|1962 Frank Youell Field|1966 Oakland–Alameda County Coliseum|1982 Los Angeles Memorial Coliseum|1995 Oakland–Alameda County Coliseum|1998 Network Associates Coliseum|2004 McAfee Coliseum|2008 Oakland Coliseum|2011 O.co Coliseum|2016 Oakland Coliseum|2019 RingCentral Coliseum|2020 Allegiant Stadium
LAC 1960 Los Angeles Memorial Coliseum|1961 Balboa Stadium|1967 San Diego Stadium|1981 Jack Murphy Stadium|1997 Qualcomm Stadium|2017 StubHub Center|2019 Dignity Health Sports Park|2020 SoFi Stadium
LAR 1950 Los Angeles Memorial Coliseum|1980 Anaheim Stadium|1995 Trans World Dome|2002 Edward Jones Dome|2016 Los Angeles Memorial Coliseum|2020 SoFi Stadium
MIA 1966 Orange Bowl|1987 Joe Robbie Stadium|1996 Pro Player Stadium|2005 Dolphins Stadium|2006 Dolphin Stadium|2009 Land Shark Stadium|2010 Sun Life Stadium|2016 Hard Rock Stadium
MIN 1961 Metropolitan Stadium|1982 Hubert H. Humphrey Metrodome|2014 TCF Bank Stadium|2016 U.S. Bank Stadium
NWE 1960 Nickerson Field|1963 Fenway Park|1969 Alumni Stadium|1970 Harvard Stadium|1971 Schaefer Stadium|1983 Sullivan Stadium|1990 Foxboro Stadium|2002 Gillette Stadium
NOR 1967 Tulane Stadium|1975 Louisiana Superdome|2005 Alamodome / Tiger Stadium / Giants Stadium|2006 Louisiana Superdome|2011 Mercedes-Benz Superdome|2021 Caesars Superdome
NYG 1950 Polo Grounds|1956 Yankee Stadium|1973 Yale Bowl|1975 Shea Stadium|1976 Giants Stadium|2010 New Meadowlands Stadium|2011 MetLife Stadium
NYJ 1960 Polo Grounds|1964 Shea Stadium|1984 Giants Stadium|2010 New Meadowlands Stadium|2011 MetLife Stadium
PHI 1950 Shibe Park|1953 Connie Mack Stadium|1958 Franklin Field|1971 Veterans Stadium|2003 Lincoln Financial Field
PIT 1950 Forbes Field|1958 Pitt Stadium / Forbes Field|1964 Pitt Stadium|1970 Three Rivers Stadium|2001 Heinz Field|2022 Acrisure Stadium
SFO 1950 Kezar Stadium|1971 Candlestick Park|1995 3Com Park|2003 Candlestick Park|2004 Monster Park|2008 Candlestick Park|2014 Levi’s Stadium
SEA 1976 Kingdome|2000 Husky Stadium|2002 Seahawks Stadium|2004 Qwest Field|2011 CenturyLink Field|2020 Lumen Field
TAM 1976 Tampa Stadium|1996 Houlihan’s Stadium|1998 Raymond James Stadium
TEN 1960 Jeppesen Stadium|1965 Rice Stadium|1968 Astrodome|1997 Liberty Bowl Memorial Stadium|1998 Vanderbilt Stadium|1999 Adelphia Coliseum|2002 The Coliseum|2006 LP Field|2015 Nissan Stadium
WSH 1950 Griffith Stadium|1961 D.C. Stadium|1969 RFK Stadium|1997 Jack Kent Cooke Stadium|1999 FedExField|2024 Northwest Stadium
BCL 1950 Memorial Stadium
DTX 1952 Cotton Bowl
NYY 1950 Yankee Stadium`
 };
 const history=new Map();
 for(const [league,lines] of Object.entries(rows)){
  for(const line of lines.trim().split('\n')){
   const [id]=line.split(' ');
   history.set(league+id,line.slice(id.length+1).split('|').map(x=>[Number(x.slice(0,4)),x.slice(5)]));
  }
 }
 return (league,id,year)=>history.get(league+id)?.findLast(([from])=>from<=year)?.[1];
})();
if(typeof module!=='undefined')module.exports=homeVenue;
