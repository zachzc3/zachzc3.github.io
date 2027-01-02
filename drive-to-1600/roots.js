// Where the candidate was born, studied and lives now, with a map of all of it. Saved as g.dossier.life.
// Cities come from cities.js. Colleges are real schools, shown by name only: no logos, mascots or colors, and no effect on play.
const capitals = {
  AL: "Montgomery", AK: "Juneau", AZ: "Phoenix", AR: "Little Rock", CA: "Sacramento", CO: "Denver", CT: "Hartford", DE: "Dover", DC: "Washington", FL: "Tallahassee",
  GA: "Atlanta", HI: "Honolulu", ID: "Boise", IL: "Springfield", IN: "Indianapolis", IA: "Des Moines", KS: "Topeka", KY: "Frankfort", LA: "Baton Rouge", ME: "Augusta",
  MD: "Annapolis", MA: "Boston", MI: "Lansing", MN: "St. Paul", MS: "Jackson", MO: "Jefferson City", MT: "Helena", NE: "Lincoln", NV: "Carson City", NH: "Concord",
  NJ: "Trenton", NM: "Santa Fe", NY: "Albany", NC: "Raleigh", ND: "Bismarck", OH: "Columbus", OK: "Oklahoma City", OR: "Salem", PA: "Harrisburg", RI: "Providence",
  SC: "Columbia", SD: "Pierre", TN: "Nashville", TX: "Austin", UT: "Salt Lake City", VT: "Montpelier", VA: "Richmond", WA: "Olympia", WV: "Charleston", WI: "Madison", WY: "Cheyenne",
};
// "School@City". A city cities.js doesn't list is written "City/County".
const colleges = {
  AL: "University of Alabama@Tuscaloosa|Auburn University@Auburn|Tuskegee University@Tuskegee|University of Alabama at Birmingham@Birmingham|University of South Alabama@Mobile|Alabama State University@Montgomery",
  AK: "University of Alaska Anchorage@Anchorage|University of Alaska Fairbanks@Fairbanks|University of Alaska Southeast@Juneau|Alaska Pacific University@Anchorage",
  AZ: "Arizona State University@Tempe|University of Arizona@Tucson|Northern Arizona University@Flagstaff|Grand Canyon University@Phoenix|Embry-Riddle Aeronautical University@Prescott",
  AR: "University of Arkansas@Fayetteville|Arkansas State University@Jonesboro|University of Arkansas at Little Rock@Little Rock|Hendrix College@Conway|University of Central Arkansas@Conway",
  CA: "Stanford University@Palo Alto|University of California, Berkeley@Berkeley|University of California, Los Angeles@Los Angeles|University of Southern California@Los Angeles|San Diego State University@San Diego|University of California, Davis@Davis|Pomona College@Claremont|Fresno State@Fresno",
  CO: "University of Colorado Boulder@Boulder|Colorado State University@Fort Collins|University of Denver@Denver|Colorado College@Colorado Springs|U.S. Air Force Academy@Colorado Springs|Colorado School of Mines@Golden",
  CT: "Yale University@New Haven|University of Connecticut@Mansfield/Tolland|Wesleyan University@Middletown|Trinity College@Hartford|U.S. Coast Guard Academy@New London",
  DE: "University of Delaware@Newark|Delaware State University@Dover|Wilmington University@New Castle",
  DC: "Georgetown University@Washington|Howard University@Washington|George Washington University@Washington|American University@Washington|Catholic University of America@Washington|Gallaudet University@Washington",
  FL: "University of Florida@Gainesville|Florida State University@Tallahassee|University of Miami@Coral Gables|University of Central Florida@Orlando|Florida A&M University@Tallahassee|University of South Florida@Tampa|Florida International University@Miami",
  GA: "University of Georgia@Athens|Georgia Tech@Atlanta|Emory University@Atlanta|Morehouse College@Atlanta|Spelman College@Atlanta|Georgia State University@Atlanta|Mercer University@Macon",
  HI: "University of Hawaiʻi at Mānoa@Honolulu|University of Hawaiʻi at Hilo@Hilo|Hawaiʻi Pacific University@Honolulu|Chaminade University@Honolulu",
  ID: "Boise State University@Boise|University of Idaho@Moscow|Idaho State University@Pocatello|College of Idaho@Caldwell",
  IL: "University of Illinois Urbana-Champaign@Champaign|University of Chicago@Chicago|Northwestern University@Evanston|Southern Illinois University@Carbondale|Illinois State University@Normal|DePaul University@Chicago",
  IN: "University of Notre Dame@South Bend|Indiana University@Bloomington|Purdue University@West Lafayette|Butler University@Indianapolis|Ball State University@Muncie|DePauw University@Greencastle",
  IA: "University of Iowa@Iowa City|Iowa State University@Ames|Drake University@Des Moines|Grinnell College@Grinnell|University of Northern Iowa@Cedar Falls",
  KS: "University of Kansas@Lawrence|Kansas State University@Manhattan|Wichita State University@Wichita|Washburn University@Topeka",
  KY: "University of Kentucky@Lexington|University of Louisville@Louisville|Western Kentucky University@Bowling Green|Berea College@Berea|Kentucky State University@Frankfort",
  LA: "Louisiana State University@Baton Rouge|Tulane University@New Orleans|Southern University@Baton Rouge|Grambling State University@Grambling|Xavier University of Louisiana@New Orleans|University of Louisiana at Lafayette@Lafayette",
  ME: "University of Maine@Orono|Bowdoin College@Brunswick|Bates College@Lewiston|Colby College@Waterville|University of Southern Maine@Portland",
  MD: "University of Maryland@College Park|Johns Hopkins University@Baltimore|U.S. Naval Academy@Annapolis|Morgan State University@Baltimore|Towson University@Towson/Baltimore|St. John’s College@Annapolis",
  MA: "Harvard University@Cambridge|Massachusetts Institute of Technology@Cambridge|Boston College@Newton|Boston University@Boston|University of Massachusetts Amherst@Amherst/Hampshire|Williams College@Williamstown|Wellesley College@Wellesley|Tufts University@Medford",
  MI: "University of Michigan@Ann Arbor|Michigan State University@East Lansing|Wayne State University@Detroit|Western Michigan University@Kalamazoo|Michigan Technological University@Houghton|Hope College@Holland",
  MN: "University of Minnesota@Minneapolis|Macalester College@St. Paul|Carleton College@Northfield|Minnesota State University, Mankato@Mankato|University of Minnesota Duluth@Duluth|St. Olaf College@Northfield",
  MS: "University of Mississippi@Oxford|Mississippi State University@Starkville|Jackson State University@Jackson|University of Southern Mississippi@Hattiesburg|Alcorn State University@Lorman/Claiborne",
  MO: "University of Missouri@Columbia|Washington University in St. Louis@St. Louis|Saint Louis University@St. Louis|Missouri State University@Springfield|Truman State University@Kirksville|University of Missouri–Kansas City@Kansas City",
  MT: "University of Montana@Missoula|Montana State University@Bozeman|Carroll College@Helena|Montana State University Billings@Billings",
  NE: "University of Nebraska–Lincoln@Lincoln|Creighton University@Omaha|University of Nebraska at Omaha@Omaha|University of Nebraska at Kearney@Kearney",
  NV: "University of Nevada, Las Vegas@Las Vegas|University of Nevada, Reno@Reno|Nevada State University@Henderson",
  NH: "Dartmouth College@Hanover|University of New Hampshire@Durham|Saint Anselm College@Manchester|Keene State College@Keene",
  NJ: "Princeton University@Princeton|Rutgers University@New Brunswick|Seton Hall University@South Orange/Essex|Montclair State University@Montclair/Essex|Rowan University@Glassboro|Stevens Institute of Technology@Hoboken",
  NM: "University of New Mexico@Albuquerque|New Mexico State University@Las Cruces|New Mexico Tech@Socorro|Eastern New Mexico University@Portales",
  NY: "Columbia University@New York|Cornell University@Ithaca|New York University@New York|Syracuse University@Syracuse|U.S. Military Academy@West Point/Orange|University at Buffalo@Buffalo|City College of New York@New York|Fordham University@New York",
  NC: "University of North Carolina at Chapel Hill@Chapel Hill|Duke University@Durham|NC State University@Raleigh|Wake Forest University@Winston-Salem|North Carolina A&T State University@Greensboro|Davidson College@Davidson|Appalachian State University@Boone",
  ND: "University of North Dakota@Grand Forks|North Dakota State University@Fargo|Minot State University@Minot|University of Mary@Bismarck",
  OH: "Ohio State University@Columbus|Ohio University@Athens|University of Cincinnati@Cincinnati|Case Western Reserve University@Cleveland|Miami University@Oxford|Oberlin College@Oberlin|Kent State University@Kent|Central State University@Wilberforce/Greene",
  OK: "University of Oklahoma@Norman|Oklahoma State University@Stillwater|University of Tulsa@Tulsa|Langston University@Langston|University of Central Oklahoma@Edmond",
  OR: "University of Oregon@Eugene|Oregon State University@Corvallis|Portland State University@Portland|Reed College@Portland|Willamette University@Salem",
  PA: "University of Pennsylvania@Philadelphia|Penn State@State College|University of Pittsburgh@Pittsburgh|Temple University@Philadelphia|Carnegie Mellon University@Pittsburgh|Villanova University@Villanova/Delaware|Lincoln University@Oxford|Swarthmore College@Swarthmore",
  RI: "Brown University@Providence|University of Rhode Island@South Kingstown|Providence College@Providence|Rhode Island College@Providence",
  SC: "University of South Carolina@Columbia|Clemson University@Clemson|The Citadel@Charleston|College of Charleston@Charleston|South Carolina State University@Orangeburg|Furman University@Greenville",
  SD: "University of South Dakota@Vermillion|South Dakota State University@Brookings|Augustana University@Sioux Falls|South Dakota Mines@Rapid City",
  TN: "University of Tennessee@Knoxville|Vanderbilt University@Nashville|University of Memphis@Memphis|Fisk University@Nashville|Middle Tennessee State University@Murfreesboro|Tennessee State University@Nashville",
  TX: "University of Texas at Austin@Austin|Texas A&M University@College Station|Rice University@Houston|Baylor University@Waco|Texas Tech University@Lubbock|Southern Methodist University@University Park|University of Houston@Houston|Prairie View A&M University@Prairie View|University of Texas at El Paso@El Paso",
  UT: "Brigham Young University@Provo|University of Utah@Salt Lake City|Utah State University@Logan|Weber State University@Ogden|Utah Valley University@Orem",
  VT: "University of Vermont@Burlington|Middlebury College@Middlebury|Norwich University@Northfield|Bennington College@Bennington",
  VA: "University of Virginia@Charlottesville|Virginia Tech@Blacksburg|College of William & Mary@Williamsburg|George Mason University@Fairfax|Virginia Military Institute@Lexington|Hampton University@Hampton|University of Richmond@Richmond",
  WA: "University of Washington@Seattle|Washington State University@Pullman|Gonzaga University@Spokane|Western Washington University@Bellingham|Whitman College@Walla Walla",
  WV: "West Virginia University@Morgantown|Marshall University@Huntington|West Virginia State University@Institute/Kanawha|Shepherd University@Shepherdstown",
  WI: "University of Wisconsin–Madison@Madison|Marquette University@Milwaukee|University of Wisconsin–Milwaukee@Milwaukee|Lawrence University@Appleton|University of Wisconsin–Eau Claire@Eau Claire",
  WY: "University of Wyoming@Laramie",
};
// The census lists one place in Hawaii.
const hawaiiCities = [["Honolulu", "Honolulu"], ["Hilo", "Hawaii"], ["Pearl City", "Honolulu"], ["Kailua", "Honolulu"], ["Kahului", "Maui"]];
const cityName = (name) =>
  ({ "Boise City": "Boise", "Urban Honolulu": "Honolulu" })[name] ||
  (/(\(balance\)|urban county|metro government|-Bibb County)/.test(name) ? name.split(/[-/ ](?=Bibb|Clarke|Richmond|Davidson|Jefferson|Fayette|Silver|city)/)[0] : name);
// The middle of a county on the map, from its outline.
function countySpot(i, j) {
  const box = pathBox([states[i].cs[j].path]);
  return [box[0] + box[2] / 2, box[1] + box[3] / 2].map((x) => +x.toFixed(1));
}
// x, y, width and height around some outlines.
function pathBox(paths) {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const path of paths)
    for (const [, x, y] of path.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)) {
      x0 = Math.min(x0, +x); x1 = Math.max(x1, +x);
      y0 = Math.min(y0, +y); y1 = Math.max(y1, +y);
    }
  return [x0, y0, x1 - x0, y1 - y0];
}
const cityLists = {};
// Every city in a state, biggest first: [name, population, county]. A city in several counties goes to the one it shares a name with, or the one with the most votes.
function citiesIn(i) {
  if (cityLists[i]) return cityLists[i];
  const found = new Map();
  states[i].cs.forEach((c, j) =>
    (mayorCities[i + "-" + j] || []).forEach(([raw, pop]) => {
      const name = cityName(raw), old = found.get(name);
      const better = (k) => (states[i].cs[k].name === name ? Infinity : states[i].cs[k].n);
      if (!old || pop > old[1] || (pop === old[1] && better(j) > better(old[2]))) found.set(name, [name, pop, j]);
    }),
  );
  if (states[i].code === "HI")
    hawaiiCities.forEach(([name, county], n) => found.set(name, [name, 350000 - n, states[i].cs.findIndex((c) => c.name === county)]));
  return (cityLists[i] = [...found.values()].sort((a, b) => b[1] - a[1]));
}
const findCity = (i, name) => citiesIn(i).find((c) => c[0].toLowerCase() === name.trim().toLowerCase());
// A named place with its spot on the map. Places the census doesn't list sit in the middle of the state.
function placeAt(i, name, county = null) {
  const s = states[i], j = county ?? findCity(i, name)?.[2];
  return { name: (name ? name + ", " : "") + s.name, i, at: j == null || j < 0 ? s.pos.map(Number) : countySpot(i, j) };
}
const collegeList = (i) =>
  (colleges[states[i].code] || "").split("|").filter(Boolean).map((row) => {
    const [name, where] = row.split("@"), [city, county] = where.split("/");
    return { name, city, county: county ? states[i].cs.findIndex((c) => c.name === county) : (findCity(i, city)?.[2] ?? -1) };
  });
const placeText = (v) => String(v ?? "").replace(/[^\p{L}\p{M}0-9 .,'’–-]/gu, "").trim().slice(0, 40);

// Setup form.
let mapSets = 0, // What a click on the map chooses: 0 birthplace, 1 home state
  schoolStateTouched = false;
function rootsFields() {
  return `<section><h2>Where are you from?</h2>
 <div class=fields><label>Birth state<select id=bornState onchange="bornChanged()"><option value="">Choose a state</option>${join(states.map((s, i) => `<option value="${i}">${s.name}</option>`))}</select></label>
 <label>Birth city or town<input id=bornCity maxlength=40 list=bornCities placeholder="Type any town" autocomplete=off oninput="previewCandidate()" disabled></label><datalist id=bornCities></datalist></div>
 <div class=cityChips id=bornChips role=group aria-label="Biggest cities in your birth state"></div>
 <div class=fields><label>Home state<select id=origin onchange="towns()">${join(states.map((s, i) => `<option value="${i}" ${i === (g.origin ?? 15) ? "selected" : ""}>${s.name}</option>`))}</select></label>
 <label>Home county<select id=town></select></label></div>
 <p>Your home state gets a polling boost, with 6 extra points in your home county. Your birthplace is part of your story and doesn’t change the polls.</p>
 <button type=button class=link onclick="randomHometown()">${dieSvg}Randomize hometown</button></section>
 <section class=lifeSide><div class=row><h2>Your life on the map</h2><div class=mapSets role=group aria-label="What a click on the map sets"><button type=button onclick="setMapPick(0)" aria-pressed=true>Set birthplace</button><button type=button onclick="setMapPick(1)" aria-pressed=false>Set home</button></div></div><div id=lifeMap></div></section>`;
}
function setMapPick(i) {
  mapSets = i;
  document.querySelectorAll(".mapSets button").forEach((b, j) => b.setAttribute("aria-pressed", i === j));
}
function pickMapState(i) {
  if (mapSets) {
    $("#origin").value = String(i);
    towns();
  } else {
    $("#bornState").value = String(i);
    bornChanged();
  }
  previewCandidate();
}
function bornChanged(city = "") {
  const v = $("#bornState").value, list = v === "" ? [] : citiesIn(+v);
  $("#bornCity").disabled = v === "";
  $("#bornCity").value = city;
  $("#bornCities").innerHTML = join(list.slice(0, 400).map((c) => `<option value="${c[0]}">`));
  $("#bornChips").innerHTML = join(list.slice(0, 5).map((c, n) => `<button type=button onclick="pickBornCity(${n})">${c[0]}</button>`));
  previewCandidate();
}
function pickBornCity(n) {
  $("#bornCity").value = citiesIn(+$("#bornState").value)[n][0];
  previewCandidate();
}
function birthPlace() {
  const v = $("#bornState").value;
  if (v === "" || !states[v]) return null;
  const typed = placeText($("#bornCity").value), known = typed && findCity(+v, typed);
  return placeAt(+v, known ? known[0] : typed);
}
function schoolFields() {
  return `<label data-college>College state<select id=schoolState onchange="schoolStateTouched=true;fillSchools()">${join(states.map((s, i) => `<option value="${i}">${s.name}</option>`))}</select></label>
    <label data-college>College or university<select id=schoolPick></select></label>
    <label id=schoolOther data-college hidden>School name<input id=school maxlength=40 placeholder="Type any school" oninput="previewCandidate()"></label>`;
}
const wentToCollege = () => $("#education").selectedIndex > 1;
function fillSchools(pick = "") {
  const i = +$("#schoolState").value || 0;
  $("#schoolPick").innerHTML = `<option value="">Optional</option>${join(collegeList(i).map((x, n) => `<option value="${n}">${x.name}</option>`))}<option value=other>Another school</option>`;
  $("#schoolPick").value = String(pick);
}
function collegePlace() {
  const v = $("#schoolPick").value, i = +$("#schoolState").value;
  if (!wentToCollege() || v == null || v === "") return null;
  if (v === "other") {
    const name = placeText($("#school").value);
    return name ? { ...placeAt(i, ""), name, school: name } : null;
  }
  const x = collegeList(i)[+v];
  return x ? { ...placeAt(i, x.city, x.county), name: `${x.name}, ${x.city}`, school: x.name } : null;
}
// Where the candidate lives at launch: with the office they hold, or at home.
function livingNow() {
  const i = +$("#origin").value, j = +$("#town").value || 0, s = states[i],
    home = { ...placeAt(i, "", j), name: `${s.cs[j]?.name || ""}, ${s.name}` },
    last = $("#branch").hidden ? careerPath.at(-1) : null,
    serving = last && last[1] && last[2] + last[1] >= runYear(),
    dc = codes.indexOf("DC");
  if (!serving) return { home };
  const job = last[0];
  if (job === 0 || job === 8) return { home, work: { ...placeAt(i, capitals[s.code]), why: job ? "state capitol" : s.code === "DC" ? "mayor’s office" : "governor’s residence" } };
  if ([1, 4, 6, 7].includes(job)) return { home, work: { ...placeAt(dc, ""), name: "Washington, D.C.", why: { 1: "U.S. Senate", 4: "U.S. House", 6: "the Cabinet", 7: "vice president’s residence" }[job] } };
  if (job === 2) return { home, work: { ...placeAt(codes.indexOf("VA"), "Arlington", states[codes.indexOf("VA")].cs.findIndex((c) => c.name === "Arlington")), why: "the Pentagon" } };
  const city = job === 5 && chosenCity();
  return city ? { home, work: { ...home, name: `${cityName(city.name)}, ${s.name}`, why: "city hall" } } : { home };
}
// Every stop, oldest first: [kind, place name, spot, state].
function lifePlaces() {
  const born = birthPlace(), school = collegePlace(), { home, work } = livingNow(), list = [];
  if (born) list.push(["Born", born.name, born.at, born.i]);
  if (school) list.push(["Studied", school.name, school.at, school.i]);
  if (work) list.push(["Home base", home.name, home.at, home.i], ["Lives now", `${work.name} (${work.why})`, work.at, work.i]);
  else list.push(["Lives now", home.name, home.at, home.i]);
  return list;
}
const lifeColors = { Born: "#b4502a", Studied: "#4b3976", "Home base": "#14395d", "Lives now": "#06786d" };
function lifeMap(list, pick = false) {
  if (!list?.length) return "";
  const spots = [];
  // Stops in the same county sit side by side.
  list.forEach(([, , [x, y]]) => {
    while (spots.some(([a, b]) => Math.hypot(a - x, b - y) < 27)) x += 28;
    spots.push([x, y]);
  });
  const lit = new Set(list.map((x) => x[3]));
  const pins = list.map(([kind], n) => `<g transform="translate(${spots[n].join(" ")})"><circle r=16 fill="${lifeColors[kind]}" stroke="#fff" stroke-width=3 /><text y=7 text-anchor=middle>${n + 1}</text></g>`);
  return `<div class="lifeMap${pick ? " clickable" : ""}"><svg viewBox="-12 -5 1018 632" role=img aria-label="${list.map((x) => x[0] + ": " + x[1]).join(". ")}">${join(
    states.map((s, i) => `<path d="${s.path}" fill="${lit.has(i) ? "#bcd9d3" : "#e3e8ea"}"${pick ? ` onclick="pickMapState(${i})"` : ""}><title>${s.name}</title></path>`),
  )}<polyline points="${spots.map((p) => p.join(",")).join(" ")}"/>${join(pins)}</svg><ol>${join(list.map(([kind, name]) => `<li><i style="background:${lifeColors[kind]}"></i><b>${kind}</b> ${name}</li>`))}</ol></div>`;
}
function refreshRoots() {
  const box = $("#lifeMap");
  if (!box) return;
  document.querySelectorAll("[data-college]").forEach((el) => (el.hidden = !wentToCollege()));
  $("#schoolOther").hidden = !wentToCollege() || $("#schoolPick").value !== "other";
  // The college list follows the home state until the player picks another.
  if (!schoolStateTouched && $("#schoolPick").value === "" && $("#schoolState").value !== $("#origin").value) {
    $("#schoolState").value = $("#origin").value;
    fillSchools();
  }
  const list = lifePlaces(), key = JSON.stringify(list);
  document.querySelectorAll("#bornChips button").forEach((b) => b.setAttribute("aria-pressed", b.textContent === $("#bornCity").value));
  if (box.dataset.key === key) return;
  box.dataset.key = key;
  box.innerHTML = lifeMap(list, true);
}
function resetRoots() {
  mapSets = 0;
  schoolStateTouched = false;
  $("#schoolState").value = $("#origin").value;
  fillSchools();
}
// Most people are born in the state they run in, or go to college there.
function randomRoots() {
  const any = () => (Math.random() < 0.65 ? +$("#origin").value : Math.floor(Math.random() * states.length)), i = any(), at = any();
  $("#bornState").value = String(i);
  bornChanged(anyOf(citiesIn(i).slice(0, 5))[0]);
  $("#schoolState").value = String(at);
  schoolStateTouched = true;
  fillSchools(Math.floor(Math.random() * collegeList(at).length));
  previewCandidate();
}
