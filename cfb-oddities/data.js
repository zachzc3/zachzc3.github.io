// College football oddities: the "Weird Games" list from the Sports Channel Video Ideas doc.
// Each game was checked against the sources listed with it (December 2026).
// approx: true means the venue is gone and the pin marks its area, not an exact spot.
window.GAMES = [
{
  id: "rutgers-princeton-1869",
  title: "Rutgers vs Princeton",
  date: "1869-11-06", when: "November 6, 1869",
  venue: "Rutgers campus, College Avenue", place: "New Brunswick, New Jersey",
  lat: 40.5017, lon: -74.4482, approx: true,
  cat: "birth",
  score: "Rutgers 6, Princeton 4",
  odd: "The game counted as college football's first had 25 players a side, a round ball and no running with it, so it looked more like soccer. Princeton won the rematch a week later, 8–0, under its own rules.",
  hook: "College football's first game had 50 players and nobody was allowed to run with the ball.",
  sources: [
    ["1869 college football season (Wikipedia)", "https://en.wikipedia.org/wiki/1869_college_football_season"]
  ]
},
{
  id: "harvard-mcgill-1874",
  title: "Harvard vs McGill",
  date: "1874-05-14", when: "May 14–15, 1874",
  venue: "Jarvis Field (now Harvard Law School)", place: "Cambridge, Massachusetts",
  lat: 42.3780, lon: -71.1195, approx: true,
  cat: "birth",
  score: "Day 1: Harvard 3, McGill 0 · Day 2: 0–0",
  odd: "A Canadian school came south for two games. Day one used Harvard's own Boston rules; day two used McGill's rugby rules, and Harvard liked carrying the ball so much it kept the rugby style. That choice set American football on its path, and the rugby try later became the touchdown.",
  hook: "American football exists partly because Harvard borrowed a Canadian team's rules.",
  sources: [
    ["1874 Harvard vs. McGill football game (Wikipedia)", "https://en.wikipedia.org/wiki/1874_Harvard_vs._McGill_football_game"],
    ["150th anniversary (Harvard Law School)", "https://hls.harvard.edu/today/150th-anniversary-of-rah-rah-haavards"]
  ]
},
{
  id: "harvard-yale-1875",
  title: "Harvard vs Yale",
  date: "1875-11-13", when: "November 13, 1875",
  venue: "Hamilton Park (now Edgewood Park area)", place: "New Haven, Connecticut",
  lat: 41.3236, lon: -72.9537, approx: true,
  cat: "birth",
  score: "Harvard 4 goals, Yale 0",
  odd: "The first Harvard–Yale game, now known as The Game, was played under \"concessionary rules\": Yale gave ground to Harvard's rugby style and Harvard to Yale's soccer-like game. Each side had 15 players.",
  hook: "The first Harvard–Yale game was played under rules both schools had to compromise on.",
  sources: [
    ["Harvard–Yale football rivalry (Wikipedia)", "https://en.wikipedia.org/wiki/Harvard%E2%80%93Yale_football_rivalry"],
    ["Hamilton Park, New Haven (Wikipedia)", "https://en.wikipedia.org/wiki/Hamilton_Park_(New_Haven)"]
  ]
},
{
  id: "lsu-havana-1907",
  title: "LSU vs University of Havana",
  date: "1907-12-25", when: "December 25, 1907",
  venue: "Almendares Park", place: "Havana, Cuba",
  lat: 23.1236, lon: -82.3860, approx: true,
  cat: "abroad",
  score: "LSU 56, Havana 0",
  odd: "LSU spent Christmas Day playing in Cuba, the first American college team to play there. End Doc Fenton ran, passed and kicked so well that Cubans called him \"El Rubio Vaselino\", the greased blond. The game is often called the Bacardi Bowl.",
  hook: "LSU spent Christmas 1907 playing football in Havana, and won 56–0.",
  sources: [
    ["Bacardi Bowl (Wikipedia)", "https://en.wikipedia.org/wiki/Bacardi_Bowl"],
    ["American Football in Cuba, 1907 (U.S. Sport History)", "https://ussporthistory.com/2015/12/31/american-football-in-cuba-l-s-u-vs-university-of-havana-1907/"]
  ]
},
{
  id: "nd-giants-1930",
  title: "Notre Dame All-Stars vs New York Giants",
  date: "1930-12-14", when: "December 14, 1930",
  venue: "Polo Grounds", place: "New York City",
  lat: 40.8303, lon: -73.9375, approx: false,
  cat: "pros",
  score: "Giants 22, Notre Dame All-Stars 0",
  odd: "Knute Rockne brought back the Four Horsemen and other former stars to play an NFL team for the city's unemployed. The game raised more than $115,000. Notre Dame managed one first down, and Rockne called the Giants \"the greatest football machine I ever saw.\"",
  hook: "Knute Rockne's best college stars played an NFL team. It wasn't close.",
  sources: [
    ["The Game that Put the NFL's Reputation on the Line (Smithsonian)", "https://www.smithsonianmag.com/history/the-game-that-put-the-nfls-reputation-on-the-line-84128969/"],
    ["Rockne and the Four Horsemen's Last Ride (Notre Dame Magazine)", "https://magazine.nd.edu/stories/echoes-rockne-and-the-four-horsemens-last-ride/"]
  ]
},
{
  id: "rose-bowl-1942",
  title: "Rose Bowl: Oregon State vs Duke",
  date: "1942-01-01", when: "January 1, 1942",
  venue: "Duke Stadium (now Wallace Wade Stadium)", place: "Durham, North Carolina",
  lat: 35.9955, lon: -78.9417, approx: false,
  cat: "moved",
  score: "Oregon State 20, Duke 16",
  odd: "After Pearl Harbor, large crowds were banned on the West Coast, so Duke hosted the Rose Bowl. It was the only Rose Bowl played outside Pasadena until 2021. Duke was the favorite, and it is still Oregon State's only Rose Bowl win.",
  hook: "The Rose Bowl was once played in North Carolina.",
  sources: [
    ["1942 Rose Bowl (Wikipedia)", "https://en.wikipedia.org/wiki/1942_Rose_Bowl"],
    ["The Transplanted 28th Rose Bowl (National Archives)", "https://text-message.blogs.archives.gov/2015/12/31/the-transplanted-28th-rose-bowl"]
  ]
},
{
  id: "great-lakes-nd-1943",
  title: "Great Lakes Navy vs Notre Dame",
  date: "1943-11-27", when: "November 27, 1943",
  venue: "Ross Field, Naval Station Great Lakes", place: "Great Lakes, Illinois",
  lat: 42.3070, lon: -87.8470, approx: true,
  cat: "pros",
  score: "Great Lakes 19, Notre Dame 14",
  odd: "Unbeaten, No. 1 Notre Dame lost its last game to a Navy training station team, on a 46-yard touchdown pass from Steve Lach to Paul Anderson with under a minute left. Notre Dame was still named national champion.",
  hook: "The 1943 national champions lost their final game to a Navy base.",
  sources: [
    ["1943 Great Lakes Navy Bluejackets football team (Wikipedia)", "https://en.wikipedia.org/wiki/1943_Great_Lakes_Navy_Bluejackets_football_team"],
    ["Steve Lach (Wikipedia)", "https://en.wikipedia.org/wiki/Steve_Lach"],
    ["Great Lakes vs Notre Dame 1943 (Pigskin Dispatch)", "https://pigskindispatch.com/great-lakes-vs-notre-dame-1943/"]
  ]
},
{
  id: "nd-miami-1979",
  title: "Notre Dame vs Miami in Tokyo",
  date: "1979-11-24", when: "November 24, 1979",
  venue: "National Olympic Stadium (Mirage Bowl)", place: "Tokyo, Japan",
  lat: 35.6782, lon: 139.7147, approx: false,
  cat: "abroad",
  score: "Notre Dame 40, Miami 15",
  odd: "A regular-season game moved to Tokyo as the Mirage Bowl, named for a Mitsubishi car. About 62,500 fans, most of them new to the sport, sat through a raw drizzle and clapped whenever the ball moved.",
  hook: "Notre Dame and Miami once played a regular-season game in Tokyo.",
  sources: [
    ["Coca-Cola Classic / Mirage Bowl (Wikipedia)", "https://en.wikipedia.org/wiki/Mirage_Bowl"],
    ["1979 Notre Dame Fighting Irish football team (Wikipedia)", "https://en.wikipedia.org/wiki/1979_Notre_Dame_Fighting_Irish_football_team"],
    ["Land of the Rising Pigskin (Sports Illustrated)", "https://vault.si.com/vault/1980/11/03/land-of-the-rising-pigskin-the-teams-notre-dame-and-miami-were-imported-and-the-fans-were-wet-and-bewildered-but-if-past-form-holds-theyll-soon-be-chanting-quotwere-no-1quot"]
  ]
},
{
  id: "bc-army-1988",
  title: "Boston College vs Army in Dublin",
  date: "1988-11-19", when: "November 19, 1988",
  venue: "Lansdowne Road", place: "Dublin, Ireland",
  lat: 53.3352, lon: -6.2284, approx: false,
  cat: "abroad",
  score: "Boston College 38, Army 24",
  odd: "The Emerald Isle Classic was the first major college football game played in Europe. ESPN showed it live with a 7 a.m. kickoff on the East Coast, and an Army parachutist dropped into the stadium with the game ball.",
  hook: "The first big college game in Europe kicked off at 7 a.m. back home.",
  sources: [
    ["Silver Anniversary: Army vs BC in Dublin (Boston College Athletics)", "https://bceagles.com/news/2013/10/4/Silver_Anniversary_Army_vs_BC_in_Dublin"],
    ["1988 Boston College Eagles football team (Wikipedia)", "https://en.wikipedia.org/wiki/1988_Boston_College_Eagles_football_team"]
  ]
},
{
  id: "fsu-iowa-state-2002",
  title: "Florida State vs Iowa State at Arrowhead",
  date: "2002-08-24", when: "August 24, 2002",
  venue: "Arrowhead Stadium", place: "Kansas City, Missouri",
  lat: 39.0490, lon: -94.4839, approx: false,
  cat: "moved",
  score: "Florida State 38, Iowa State 31",
  odd: "A season opener played in the Chiefs' stadium as the Eddie Robinson Classic. On the last play, Iowa State quarterback Seneca Wallace rolled out and was stopped just short of the goal line, and No. 3 Florida State escaped.",
  hook: "Iowa State came within inches of beating No. 3 Florida State in an NFL stadium.",
  sources: [
    ["Inches away from an upset (Iowa State Daily)", "https://iowastatedaily.com/200401/sports/inches-away-from-an-upset"],
    ["Box score (Sports Reference)", "https://www.sports-reference.com/cfb/boxscores/2002-08-24-florida-state.html"],
    ["Eddie Robinson Classic (Wikipedia)", "https://en.wikipedia.org/wiki/Eddie_Robinson_Classic"]
  ]
}
];

window.CATS = [
  {id: "birth", name: "Birth of the game", blurb: "The first games, before football looked like football."},
  {id: "abroad", name: "Played abroad", blurb: "College teams that took a game overseas."},
  {id: "moved", name: "Odd venues", blurb: "Games moved somewhere they didn't belong."},
  {id: "pros", name: "Pros and service teams", blurb: "College stars against the NFL and the Navy."}
];
