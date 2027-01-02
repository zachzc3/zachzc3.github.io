// The midterm that opens a new campaign: election night two years before the presidential race.
// It decides who holds Congress and the governorships, and where the president's approval starts.
// g.midterm is missing from older saves, historical challenges and career starts, which skip it.
const midtermRules = {
  average: -5, // Points the president's party usually loses the national House vote by
  perPoint: 0.45, // Approval gained or lost for each point better or worse than that
  real2026: 14.2, // The Democratic lead in the 2026 national House vote
  spread: 6, // How far approval can drift in either direction before the campaign starts
};
// When each state's last polls close, in hours ET. 24 is midnight.
const pollClose = {
  19: "GA IN KY SC VT VA",
  19.5: "NC OH WV",
  20: "AL CT DC DE FL IL MA MD ME MO MS NH NJ OK PA RI TN",
  20.5: "AR",
  21: "AZ CO IA KS LA MI MN ND NE NM NY SD TX WI WY",
  22: "MT NV UT",
  23: "CA ID OR WA",
  24: "HI",
  25: "AK",
};
const closing = Object.fromEntries(
  Object.entries(pollClose).flatMap(([hour, list]) => list.split(" ").map((code) => [code, +hour])),
);
const midtermStart = 19,
  midtermEnd = 28;
const midtermOpen = () => !!g.midterm && !g.midterm.done;
const midtermYear = () => g.year - 2;
const triangle = () => Math.random() + Math.random() - 1;
const isBlue = (party) => party !== "R";
// One decimal, and never 0.0, so the sign always shows who won.
const roundMargin = (x) => (x > 0 ? 1 : -1) * Math.max(0.1, Math.round(Math.abs(x) * 10) / 10);

function beginMidterm() {
  if (g.scenario || g.stage || g.midterm) return false;
  g.midterm = { done: false, tab: 0 };
  if (g.realStart) g.houseMap = 0;
  else delete g.houseMap;
  setupOwnRace();
  return true;
}
// Closer races take longer to call.
function callHour(code, margin) {
  const m = margin == null ? 99 : Math.abs(margin),
    wait = m > 15 ? 0 : m > 9 ? 0.5 : m > 5 ? 1.5 : m > 2.5 ? 2.5 : 4;
  return Math.min(midtermEnd, closing[code] + wait);
}
const pickTime = (row) => ({ ...row, at: callHour(row.code, row.margin) });

// Real margins with made-up candidates, moved by `shift` points toward Democrats plus luck in each race.
function runKnownMidterm(shift, luck) {
  const races = [];
  function decide(i, j, loser, loserParty, margin, held, lines = 0) {
    const x = g.offices[i][j],
      now = margin + lines + shift + triangle() * luck,
      flips = now > 0 !== margin > 0,
      winner = flips ? { name: loser, party: loserParty } : { name: x.name, party: x.party },
      other = flips ? x.name : loser,
      otherParty = flips ? x.party : loserParty;
    races.push(pickTime({ code: x.code, j, name: winner.name, party: winner.party, loser: other, loserParty: otherParty, margin: roundMargin(now), held, kind: x.role[0] }));
    Object.assign(x, winner);
  }
  midtermStatewide.forEach(([code, j, ...row]) => decide(codes.indexOf(code), j, ...row));
  states.forEach((s, i) => {
    const first = g.offices[i].findIndex((x) => x.role.startsWith("House"));
    (midtermHouse[s.code] || []).forEach((row, n) => {
      const x = g.offices[i][first + n];
      if (row) decide(i, first + n, ...row, undefined, districtShift(s.code, n));
      else if (houseMapChosen() && districtMargin(s.code, n) > 0 !== isBlue(x.party)) {
        // New lines turned an uncontested seat, so the other party finds a candidate.
        const sign = isBlue(x.party) ? 1 : -1;
        decide(i, first + n, officialName(i * 60 + n + 2100), sign > 0 ? "R" : "D", sign * 0.1, undefined, districtMargin(s.code, n) - sign * 0.1);
      }
      else races.push(pickTime({ code: s.code, j: first + n, name: x.name, party: x.party, margin: null, kind: "H" }));
    });
  });
  return races;
}
// Two senators left their seats after winning governor. If they didn't win, they are still senators.
// The row in officials.js for the senator who ran for governor.
const risingSenator = (code) => incoming[states[codes.indexOf(code)].name][0];
function returnSenators() {
  // In Minnesota and Tennessee a sitting senator won the governor's race.
  ["MN", "TN"].forEach((code) => {
    const [, name, party] = risingSenator(code);
    const list = g.offices[codes.indexOf(code)];
    if (list[0].name !== name && !list[1].you) Object.assign(list[1], { name, party });
  });
}
// Randomized worlds and other years vote from each state's lean.
function runModeledMidterm(lead) {
  const races = [];
  let seat = 0;
  states.forEach((s, i) =>
    g.offices[i].forEach((x, j) => {
      const n = seat++;
      if (s.code === "DC" || !seatUp(x, j, midtermYear())) return;
      const house = x.role.startsWith("House"),
        held = isBlue(x.party) ? "D" : "R",
        vote = seatLean(s, midtermYear()) + (held === "R" ? -0.09 : 0.09) + (Math.random() - 0.5) * (house ? 0.56 : 0.32) + lead / 200,
        party = vote >= 0.5 ? "D" : "R",
        challenger = officialName(n + 700);
      const old = x.name;
      if (party !== held) Object.assign(x, { name: challenger, party });
      races.push(pickTime({ code: s.code, j, name: x.name, party: x.party, loser: party !== held ? old : challenger, margin: roundMargin(clamp((vote - 0.4999999) * 200, -70, 70)), held, kind: x.role[0] }));
    }),
  );
  return races;
}
function playMidterm(real) {
  if (!midtermOpen() || g.midterm.races) return;
  // Two years after a presidential election, the president's party usually loses ground.
  const side = g.presidentParty === 0 ? 1 : -1,
    known = g.realStart,
    before = (g.offices || []).flat().filter((x) => x.role.startsWith("House"));
  real = real && known;
  const lead = real ? midtermRules.real2026 : side * (midtermRules.average + triangle() * 10);
  const houseBefore = known ? [215, 220] : [before.filter((x) => isBlue(x.party)).length, 0];
  if (!known) houseBefore[1] = 435 - houseBefore[0];
  const races = known ? runKnownMidterm(real ? 0 : lead - midtermRules.real2026, real ? 0 : 8) : runModeledMidterm(lead);
  runOwnRace(races, lead);
  if (known) returnSenators();
  Object.assign(g.midterm, { real, lead: +lead.toFixed(1), races, houseBefore, hour: midtermStart });
  if (g.mood)
    g.mood.approval = clamp(
      moodRules.neutral + (side * lead - midtermRules.average) * midtermRules.perPoint + triangle() * midtermRules.spread,
      28,
      62,
    );
  // Republican delegate bonuses count the officials who just won.
  g.delegateCounts = null;
  world();
  pause();
  timer = setInterval(midtermTick, 1100);
  render();
}
function midtermTick() {
  if (!midtermOpen() || !g.midterm.races) return pause();
  g.midterm.hour = Math.min(midtermEnd, g.midterm.hour + 0.5);
  if (g.midterm.hour >= midtermEnd) {
    g.midterm.seen = true;
    pause();
  }
  render();
}
function toggleMidterm() {
  if (timer) pause();
  else {
    // Playing from the end starts the night over.
    if (g.midterm.hour >= midtermEnd) g.midterm.hour = midtermStart;
    timer = setInterval(midtermTick, 1100);
  }
  render();
}
function finishMidtermCount() {
  g.midterm.hour = midtermEnd;
  g.midterm.seen = true;
  pause();
  render();
}
// Seats by side for one chamber. Only called races count until the night is over.
function chamber(kind) {
  const role = { S: "Senator", G: "Governor", H: "House" }[kind],
    up = new Map(g.midterm.races.filter((r) => r.kind === kind).map((r) => [r.code + r.j, r])),
    seats = [0, 0];
  let open = 0;
  g.offices.forEach((list) =>
    list.forEach((x, j) => {
      if (!x.role.startsWith(role)) return;
      const race = up.get(x.code + j);
      if (race && race.at > g.midterm.hour) return open++;
      seats[isBlue(x.party) ? 0 : 1]++;
    }),
  );
  const flips = [...up.values()].filter((r) => r.at <= g.midterm.hour && r.held && isBlue(r.held) !== isBlue(r.party));
  // Real districts were redrawn, so the House compares totals instead of seats.
  const gain = kind === "H" ? seats[0] - g.midterm.houseBefore[0] : sum(flips, (r) => (isBlue(r.party) ? 1 : -1));
  return { seats, open, gain, final: !open };
}
const partyName = (blue) => (blue ? "Democrats" : "Republicans");
const midtermGoal = { S: 51, H: 218 };
function chamberCard(kind) {
  const { seats, open, gain, final } = chamber(kind),
    goal = midtermGoal[kind],
    total = seats[0] + seats[1] + open,
    title = { S: "Senate", G: "Governors", H: "House" }[kind],
    winner = goal ? seats.findIndex((n) => n >= goal) : -1,
    note = winner >= 0
      ? `${partyName(!winner)} ${final ? "win" : "will control"} the ${title}`
      : goal && !open
        ? "Tied. The vice president breaks ties"
        : goal
          ? `${goal} needed for control`
          : `${open ? open + " races left" : "All races called"}`;
  return `<div class=chamber><div class=row><b>${title}</b><small>${final ? (gain ? `${partyName(gain > 0)} +${Math.abs(gain)}` : "No net change") : open + " uncalled"}</small></div><div class=chamberCount><span class=dem>D ${seats[0]}</span><span class=rep>${seats[1]} R</span></div><div class=chamberBar><i class=dem style="width:${(seats[0] / total) * 100}%"></i><i class=rep style="width:${(seats[1] / total) * 100}%"></i></div><p>${note}</p></div>`;
}
const marginText = (r) =>
  r.margin == null ? "Unopposed by the other party" : `${isBlue(r.party) ? r.party : "R"} +${Math.abs(r.margin).toFixed(1)}`;
const isFlip = (r) => r.held && isBlue(r.held) !== isBlue(r.party);
function raceRow(r) {
  const seat = r.kind === "S" ? "Senate" : r.kind === "G" ? "governor" : g.offices[codes.indexOf(r.code)][r.j].role.replace(" At-large", " at large");
  return `<li class="${isBlue(r.party) ? "dem" : "rep"}"><b>${states[codes.indexOf(r.code)].name} ${seat}${isFlip(r) ? " <em>Flip</em>" : ""}${r.you ? " <em>You</em>" : ""}</b><span>${r.name} (${r.party}) ${r.loser ? "beats " + r.loser : "wins"} · ${marginText(r)}</span></li>`;
}
const midtermClock = (h) => `${((Math.floor(h) + 11) % 12) + 1}:${h % 1 ? "30" : "00"} ${h >= 24 ? "a.m." : "p.m."} ET`;
function midtermMap() {
  const { races, hour, tab } = g.midterm,
    kind = "SGH"[tab];
  const label = (s, fill) => `<path d="${s.path}" fill="${fill[0]}" stroke="white" stroke-width="1.6" onclick="focusMidterm('${s.code}')"><title>${s.name} · ${fill[1]}</title></path>`;
  const paintState = (s) => {
    const rows = races.filter((r) => r.kind === kind && r.code === s.code);
    if (!rows.length) return ["#e3e8ea", kind === "H" ? "No House seat" : "No race this year"];
    const called = rows.filter((r) => r.at <= hour);
    if (kind !== "H") {
      const r = rows.length > 1 ? called.at(-1) || rows[0] : rows[0];
      return r.at > hour
        ? [hour >= closing[s.code] ? "#f2d27c" : "#b9c4ca", hour >= closing[s.code] ? "Too close to call" : "Polls open"]
        : [isBlue(r.party) ? (isFlip(r) ? "#174f8a" : "#5b92c9") : isFlip(r) ? "#96261f" : "#d0716a", `${r.name} (${r.party}) · ${marginText(r)}`];
    }
    if (!called.length) return ["#b9c4ca", "No seats called"];
    const d = called.filter((r) => isBlue(r.party)).length,
      share = d / called.length;
    return [share === 0.5 ? "#a89bb5" : share > 0.5 ? (share > 0.75 ? "#174f8a" : "#5b92c9") : share < 0.25 ? "#96261f" : "#d0716a", `D ${d}, R ${called.length - d} of ${rows.length}`];
  };
  return `<svg viewBox="-12 -5 1018 632" role=img aria-label="${["Senate", "Governor", "House"][tab]} results by state">${states.map((s) => label(s, paintState(s))).join("")}</svg>`;
}
function midtermNight() {
  const m = g.midterm,
    year = midtermYear();
  if (!m.races) {
    const party = g.presidentParty == null ? "" : g.presidentParty ? "Republican" : "Democratic";
    const range = (low, high) => (g.mood ? `<small>President’s starting approval ${low}% to ${high}%</small>` : "");
    $("main").innerHTML = `<section class="midterm midtermSetup"><div class=hero><div class=label>${g.realStart ? "November 3" : "November"}, ${year} · Two years before your election</div><h1>The ${year} midterms</h1></div>${houseMapPanel()}${ownRacePanel()}<article class=pad><h2>How should the night go?</h2><p>The winners become the Congress and governors you campaign alongside. ${party ? `The night also sets the ${party} president’s approval, which helps or hurts you in November ${g.year}.` : ""}</p><div class=stances>${
      g.realStart
        ? button(`<b>Use the real margins</b><span>${g.houseMap ? "Real Senate and governor margins. House races keep their 2026 votes, moved by how their district changed. Candidates are fictional." : "The real margin in every Senate, governor and House race, with fictional candidates."}</span>${range(34, 46)}`, "playMidterm(true)") +
          button("<b>Simulate a different night</b><span>The same candidates run in a new national climate. Close races can go either way.</span>" + range(33, 55), "playMidterm(false)")
        : button("<b>Start election night</b><span>Every race is simulated from this world’s voters.</span>" + range(33, 55), "playMidterm(false)")
    }</div></article></section>`;
    return;
  }
  const focused = document.activeElement?.id;
  $("main").innerHTML = nightPage();
  mountFineMap();
  if (focused?.startsWith("midterm")) document.getElementById?.(focused)?.focus({ preventScroll: true });
}
// m.seen is set once the whole night has been counted, so the campaign can start even while it's rewound.
function nightPage() {
  const m = g.midterm,
    year = midtermYear();
  const finished = m.hour >= midtermEnd,
    calls = m.races.filter((r) => r.at <= m.hour),
    recent = calls
      .filter((r) => r.kind !== "H" || (r.margin != null && Math.abs(r.margin) < (m.tab === 2 ? 10 : 3)))
      .sort((a, b) => b.at - a.at || Number(isFlip(b) || 0) - Number(isFlip(a) || 0) || Math.abs(a.margin) - Math.abs(b.margin));
  const houseTab = m.tab === 2,
    listed = (finished ? (houseTab ? closeSeats(calls) : memorable(calls)) : recent.filter((r) => !houseTab || r.kind === "H")).slice(0, 8);
  return `<section class="midterm midtermLive"><div class="hero row"><div><div class=label>${year} midterms · ${m.real ? (g.houseMap ? "2026’s votes, redrawn House" : m.races.some((r) => r.you) ? "Real margins, except your race" : "Real margins") : "Simulated results"} · Fictional candidates · Simulated call times</div><h1>${finished ? "The results are in" : midtermClock(m.hour)}</h1></div><div class=tools>${
    finished || m.seen
      ? `${finished ? "" : `<button id=midtermSkip onclick="finishMidtermCount()">Back to final results</button>`}<button class=gold onclick="finishMidterm()">Start your ${g.year} campaign →</button>`
      : `<button id=midtermSkip onpointerdown="finishMidtermCount()" onclick="if(event.detail===0)finishMidtermCount()">Skip to results</button>`
  }</div></div>
 ${timeBar()}
 <div class=chambers aria-live=polite>${["S", "H", "G"].map(chamberCard).join("")}</div>
 ${ownRaceCard()}
 ${finished ? paperPage(makePaper()) : ""}
 <div class=midtermGrid><article><div class="pad midtermTabs">${["Senate", "Governors", "House"].map((x, i) => `<button aria-pressed=${m.tab === i} onclick="pickMidtermTab(${i})">${x}</button>`).join("")}${mapSwitch()}</div>${nightMap()}<div class="legend midtermLegend">${nightLegend()}</div></article>
 <article class=pad><h3>${finished ? (houseTab ? "Closest House races" : "Races to remember") : houseTab ? "Latest House calls" : "Latest calls"}</h3><ul class=calls>${listed.map(raceRow).join("") || (m.hour < 20 ? "<li>First polls close at 7:00 p.m. ET.</li>" : "<li>No races called yet.</li>")}</ul></article></div></section>`;
}
const closeSeats = (calls) =>
  calls
    .filter((r) => r.kind === "H" && r.margin != null)
    .sort((a, b) => Number(!!b.you) - Number(!!a.you) || Math.abs(a.margin) - Math.abs(b.margin));
const memorable = (calls) =>
  calls
    .filter((r) => r.kind !== "H" || r.you)
    .sort((a, b) => Number(!!b.you) - Number(!!a.you) || Number(!!isFlip(b)) - Number(!!isFlip(a)) || Math.abs(a.margin) - Math.abs(b.margin));
function midtermHeadline() {
  const house = chamber("H").seats,
    senate = chamber("S").seats,
    lead = (x) => (x[0] === x[1] ? -1 : Number(x[1] > x[0])),
    count = (x) => `${Math.max(...x)}–${Math.min(...x)}`;
  return lead(house) === lead(senate)
    ? `${partyName(!lead(house))} win the House ${count(house)} and the Senate ${count(senate)}`
    : `${partyName(!lead(house))} win the House ${count(house)}. ${lead(senate) < 0 ? "The Senate is tied 50–50" : `${partyName(!lead(senate))} hold the Senate ${count(senate)}`}`;
}
function finishMidterm() {
  const m = g.midterm;
  if (!midtermOpen() || !m.races) return;
  m.hour = midtermEnd;
  pause();
  const headline = midtermHeadline();
  g.history.push(`${midtermYear()} · Midterms (${m.real ? (g.houseMap ? "real votes" : "real margins") : "simulated"}${g.houseMap ? ", House on " + houseMaps[g.houseMap][0].toLowerCase().replace(/democratic|republican/, (x) => x[0].toUpperCase() + x.slice(1)) : ""}) · ${headline}`);
  g.clips.unshift(["Nov " + midtermYear(), "Midterm results", headline]);
  // Keep the statewide races for the archive and drop 435 House rows from the save.
  m.totals = Object.fromEntries(["S", "H", "G"].map((k) => [k, { seats: chamber(k).seats, gain: chamber(k).gain }]));
  m.headline = headline;
  m.paper = makePaper();
  delete m.focus;
  delete m.county;
  m.year = midtermYear();
  m.races = memorable(m.races);
  m.done = true;
  finishOwnRace();
  const meeting = beginInsider();
  render();
  if (g.opening && !meeting) beginRunup();
  window.scrollTo(0, 0);
}
function midtermArchive() {
  const m = g.midterm;
  if (!m?.done) return;
  modal(
    `${m.year} midterms`,
    `${paperPage(m.paper)}<div class=invitation><small>${m.real ? (g.houseMap ? "2026’s votes, redrawn House" : "Real margins") : "Simulated results"} · Fictional candidates</small><h2>${m.headline}</h2><p>Governors: ${m.totals.G.seats[0]} Democratic, ${m.totals.G.seats[1]} Republican</p>${houseMapChosen() != null ? `<p>House map: ${houseMaps[g.houseMap][0]}</p>` : ""}</div><h3>Senate and governor races</h3><ul class=calls>${m.races.map(raceRow).join("")}</ul>`,
  );
}
// Starts a campaign with the midterm first.
function startWithMidterm(...args) {
  start(...args);
  if (!beginMidterm()) return;
  dialog.onclose = null;
  dialog.close();
  render();
  window.scrollTo(0, 0);
}
