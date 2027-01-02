// Who drew the House districts. Offered on midterm night in the 2028 real world.
// g.houseMap: 0 the real lines, 1 compact, 2 drawn for Democrats, 3 drawn for Republicans. Missing in older saves and
// other worlds, where House seats follow each state's lean.
// house-data.js holds every district's Democratic share of the 2024 presidential vote on each map.
const houseMapRules = {
  even: 50 - 49.25, // Points to add for a tied national vote, because Republicans won 2024 by about 1.5
  close: 5, // A seat within this many points, in margin, counts as close
  incumbent: 0.015, // Extra share for whoever holds the seat in later elections
  luck: 0.09, // How far one district can stray in later elections, from end to end
};
const houseMaps = [
  ["Real lines", "The districts used in 2026, including the nine states that had just redrawn theirs."],
  ["Compact lines", "Equal districts drawn as tight shapes. Party played no part."],
  ["Democratic lines", "Democrats draw every state to win as many seats as they can."],
  ["Republican lines", "Republicans draw every state to win as many seats as they can."],
];
let houseShapes = null,
  houseShapesFailed = false,
  houseView = "";
const houseMapChosen = () => (g.realStart && g.houseMap != null && houseLeans ? g.houseMap : null);
// A district's 2024 Democratic share, from 0 to 1.
const districtLean = (code, n, map = houseMapChosen()) => houseLeans[code]?.[map]?.[n] / 100;
// Points added to a district's real margin when its lines change.
function districtShift(code, n, map = houseMapChosen()) {
  if (!map || !houseLeans[code]) return 0;
  return (districtLean(code, n, map) - districtLean(code, n, 0)) * 200;
}
// A district's 2026 margin on this map. Races without both parties on the ballot use the district's lean.
function districtMargin(code, n, map = houseMapChosen() || 0) {
  const row = midtermHouse[code]?.[n];
  if (row) return row[2] + districtShift(code, n, map);
  return (districtLean(code, n, map) - 0.5) * 200 + houseMapRules.even * 2 + midtermRules.real2026;
}
// Seats for each party with every 2026 margin moved to another national climate.
function houseMapSeats(map, lead) {
  let blue = 0,
    close = 0,
    total = 0;
  Object.entries(midtermHouse).forEach(([code, rows]) =>
    rows.forEach((row, n) => {
      const seat = g.offices[codes.indexOf(code)].filter((x) => x.role.startsWith("House"))[n],
        shift = lead - midtermRules.real2026;
      // An uncontested seat stays with the party that holds it unless new lines take it away.
      const margin = row || map ? districtMargin(code, n, map) + shift : isBlue(seat.party) ? 99 : -99;
      total++;
      if (margin > 0) blue++;
      if (Math.abs(margin) < houseMapRules.close) close++;
    }),
  );
  return { blue, red: total - blue, close };
}
function pickHouseMap(i) {
  if (!midtermOpen() || g.midterm.races || !g.realStart || !houseMaps[i]) return;
  g.houseMap = i;
  render();
}
function houseMapPanel() {
  if (!g.realStart || g.houseMap == null) return "";
  const usual = averageLead(),
    count = ({ blue, red }) => `${blue}\u00a0D, ${red}\u00a0R`;
  return `<article class="pad houseMaps"><h2>Which House map?</h2><p>The voters and the presidential race stay the same. Only the district lines change, so the same votes can elect a friendlier or a tougher House. If you win, its members vote on your agenda.</p><div class=stances>${houseMaps
    .map(([name, note], i) => {
      const real = houseMapSeats(i, midtermRules.real2026),
        average = houseMapSeats(i, usual);
      return button(
        `<b>${g.houseMap === i ? "✓ " : ""}${name}</b><span>${note}</span><small>With 2026’s votes: ${count(real)}<br>On an average night: ${count(average)}<br>${average.close} close seats on that night</small>`,
        `pickHouseMap(${i})`,
      ).replace("<button", `<button aria-pressed=${g.houseMap === i}`);
    })
    .join("")}</div><details ontoggle="if(this.open)loadHouseShapes()" ${houseMapPanel.open ? "open" : ""}><summary>See the districts</summary><div id=houseMapView>${houseMapView()}</div></details></article>`;
}
function loadHouseShapes() {
  houseMapPanel.open = true;
  if (houseShapes) return drawHouseMap();
  houseShapesFailed = false;
  drawHouseMap();
  return fetch("house-shapes.json?v=1")
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
    .then((x) => (houseShapes = x))
    .catch(() => (houseShapesFailed = true))
    .then(drawHouseMap);
}
function drawHouseMap() {
  const box = document.getElementById?.("houseMapView");
  if (box) box.innerHTML = houseMapView();
}
function zoomHouseMap(code) {
  houseView = houseView === code ? "" : code;
  drawHouseMap();
}
const districtColor = (share) => {
  const x = share * 100 + houseMapRules.even - 50;
  return x > 7.5 ? "#174f8a" : x > 2.5 ? "#5b92c9" : x > 0 ? "#b9d3ea" : x > -2.5 ? "#f0c4c0" : x > -7.5 ? "#d0716a" : "#96261f";
};
function houseMapView() {
  const map = houseMapChosen() || 0;
  if (houseShapesFailed) return `<p>The district map didn’t load. The seat counts above still work.</p>${button("Try again", "loadHouseShapes()")}`;
  if (!houseShapes) return "<p>Loading the districts…</p>";
  const view = houseShapes[houseView] ? houseView : "",
    list = view ? [view] : Object.keys(houseShapes),
    margin = (x) => `${x > 0 ? "D" : "R"}+${Math.abs(x).toFixed(1)}`;
  const box = view ? houseShapes[view].box.join(" ") : "-240 -100 20360 12640";
  const paths = list
    .map((code) =>
      houseShapes[code].maps[houseShapes[code].maps[map] ? map : 0]
        .map((d, n) => {
          const share = districtLean(code, n, map),
            name = `${states[codes.indexOf(code)].name}${houseLeans[code][map].length > 1 ? " " + (n + 1) : ""}`;
          return `<path d="${d}" fill="${districtColor(share)}" onclick="zoomHouseMap('${code}')"><title>${name} · ${margin((share * 100 + houseMapRules.even - 50) * 2)} in an even year</title></path>`;
        })
        .join(""),
    )
    .join("");
  const leans = (view ? [view] : Object.keys(houseLeans)).flatMap((code) => houseLeans[code][map]),
    blue = leans.filter((x) => x + houseMapRules.even > 50).length;
  return `<div class=houseMapBar><p><b>${view ? states[codes.indexOf(view)].name : "United States"} · ${houseMaps[map][0]}</b><br>${blue} lean Democratic, ${leans.length - blue} lean Republican in an even year</p>${view ? button("← Whole country", "zoomHouseMap('')") : "<span>Tap a state to zoom in</span>"}</div><svg viewBox="${box}" role=img aria-label="${houseMaps[map][0]} by district">${paths}</svg><div class="legend midtermLegend"><span><i style="background:#174f8a"></i>Safe Democratic</span><span><i style="background:#5b92c9"></i>Leans Democratic</span><span><i style="background:#b9d3ea"></i><i style="background:#f0c4c0"></i>Close</span><span><i style="background:#d0716a"></i>Leans Republican</span><span><i style="background:#96261f"></i>Safe Republican</span></div><p class=source>Real lines from the U.S. Census Bureau. The other three were drawn for this game from 2024 precinct results (<a href="https://redistrictingdatahub.org/" target=_blank rel=noopener>Redistricting Data Hub</a> and state election offices). They balance population and keep each district in one piece, but ignore voting-rights law, city lines and state rules, so no court has approved them.</p>`;
}
// House elections after the midterm, when the map is known: the district's own lean moved by the state's swing.
function districtVote(code, n, stateLean, seat, party, luck) {
  const s = states[codes.indexOf(code)],
    base = sum(s.cs, (c) => c.d * c.n) / sum(s.cs, (c) => c.n);
  return districtLean(code, n) + stateLean - base + (party === "R" ? -1 : 1) * houseMapRules.incumbent + noise(seat * 11 + luck) * houseMapRules.luck;
}
