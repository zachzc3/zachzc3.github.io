// Midterm night up close: county returns, ballots still out, the rewind bar, House districts and the morning paper.
// Nothing here changes a result. Every count is worked out from the race's final margin, so any moment of the night
// can be drawn again. County returns are simulated. They always add up to the real or simulated statewide margin.
const returnRules = {
  turnout: 0.75, // Midterm ballots as a share of the 2024 presidential vote
  scatter: 0.3, // How far a county can stray from its usual lean, in log odds from end to end
  fastest: 1, // Hours a small county needs to count
  slowest: 3.4, // And the most a big one needs
};
const logit = (x) => Math.log(x / (1 - x));
const sigmoid = (x) => 1 / (1 + Math.exp(-x));
const stateBallots = new WeakMap(),
  raceBallots = new WeakMap();
// Ballots cast in each county, and when its count starts and ends. Every race in the state shares these.
function ballots(s) {
  const home = g.midterm.races,
    saved = stateBallots.get(home) || stateBallots.set(home, {}).get(home);
  if (saved[s.code]) return saved[s.code];
  const i = codes.indexOf(s.code);
  return (saved[s.code] = s.cs.map((c, j) => {
    const roll = (k) => noise(i * 401 + j * 7 + k),
      n = Math.max(20, Math.round(c.n * (returnRules.turnout + roll(1) * 0.1))),
      start = closing[s.code] + 0.3 + roll(2) * 0.4,
      hours = clamp(returnRules.fastest + (Math.log10(n) - 3.5) * 0.9 + roll(3) * 0.8, returnRules.fastest, returnRules.slowest);
    return { n, start, end: Math.min(midtermEnd, start + hours) };
  }));
}
const countedShare = (x, hour) => (hour >= midtermEnd ? 1 : clamp((hour - x.start) / (x.end - x.start), 0, 1) ** 0.85);
// Final Democratic-side votes by county for a Senate or governor race, shifted together until the state matches its margin.
function finalVotes(r) {
  if (raceBallots.has(r)) return raceBallots.get(r);
  const i = codes.indexOf(r.code),
    s = states[i],
    rows = ballots(s),
    total = sum(rows, (x) => x.n),
    want = Math.round(total * (0.5 + r.margin / 200)),
    usual = s.cs.map((c, j) => logit(clamp(c.d, 0.03, 0.97)) + noise(i * 401 + j * 7 + 90 + r.j) * returnRules.scatter);
  let low = -12, high = 12;
  for (let n = 0; n < 40; n++) {
    const mid = (low + high) / 2;
    if (rows.reduce((a, x, j) => a + x.n * sigmoid(usual[j] + mid), 0) < want) low = mid;
    else high = mid;
  }
  const blue = rows.map((x, j) => Math.round(x.n * sigmoid(usual[j] + low)));
  // Rounding leaves a few votes over. The biggest county takes them.
  const big = rows.reduce((a, x, j) => (x.n > rows[a].n ? j : a), 0);
  blue[big] = clamp(blue[big] + want - sum(blue, (x) => x), 0, rows[big].n);
  raceBallots.set(r, blue);
  return blue;
}
// One race at one moment: counted votes by county and in total.
function raceCount(r, hour = g.midterm.hour) {
  const s = states[codes.indexOf(r.code)],
    blue = finalVotes(r);
  const rows = ballots(s).map((x, j) => {
    const share = countedShare(x, hour), n = Math.round(x.n * share), b = Math.min(n, Math.round(blue[j] * share));
    return { j, name: s.cs[j].name, total: x.n, n, blue: b, red: n - b, left: x.n - n };
  });
  return { rows, n: sum(rows, (x) => x.n), total: sum(rows, (x) => x.total), blue: sum(rows, (x) => x.blue), left: sum(rows, (x) => x.left) };
}
// Ballots counted in a state, whatever the race.
function stateCount(code, hour = g.midterm.hour) {
  const rows = ballots(states[codes.indexOf(code)]);
  return { n: sum(rows, (x) => x.n * countedShare(x, hour)), total: sum(rows, (x) => x.n) };
}
function nationCount(hour = g.midterm.hour) {
  const list = states.filter((s) => s.code !== "DC").map((s) => stateCount(s.code, hour));
  return { n: sum(list, (x) => x.n), total: sum(list, (x) => x.total) };
}
// Never 100% while ballots are out, or 0% once some are in.
const inText = (n, total) => (n >= total ? "100%" : n <= 0 ? "0%" : Math.min(99, Math.max(1, Math.round((n / total) * 100))) + "%");
// Both sides of a race, Democratic side first.
function raceSides(r) {
  const win = { name: r.name, party: r.party, won: true },
    other = { name: r.loser || "No opponent", party: r.loserParty && isBlue(r.loserParty) !== isBlue(r.party) ? r.loserParty : isBlue(r.party) ? "R" : "D" };
  return isBlue(r.party) ? [win, other] : [other, win];
}
const countColor = (margin) => {
  const x = Math.abs(margin);
  return margin > 0 ? (x > 20 ? "#174f8a" : x > 8 ? "#5b92c9" : "#a9c8e6") : x > 20 ? "#96261f" : x > 8 ? "#d0716a" : "#edb5b0";
};
const waitingColor = "#cdd5d9";
const rowMargin = (x) => (x.n ? ((x.blue - x.red) / x.n) * 100 : 0);
const rowColor = (x) => (x.n ? countColor(rowMargin(x)) : waitingColor);
const leadText = (margin) => (Math.abs(margin) < 0.05 ? "Even" : `${margin > 0 ? "D" : "R"} +${Math.abs(margin).toFixed(1)}`);

// Which map each tab shows: 0 states, 1 counties or House districts. House starts on districts.
const fineView = () => g.midterm.fine?.[g.midterm.tab] ?? (g.midterm.tab === 2 ? 1 : 0);
function setFineView(x) {
  const m = g.midterm;
  m.fine ??= [0, 0, 1];
  m.fine[m.tab] = x;
  m.focus = null;
  render();
}
function pickMidtermTab(i) {
  const m = g.midterm;
  m.tab = i;
  if (m.focus && !nightRaces(m.focus).length) m.focus = null;
  m.county = null;
  render();
}
const nightRaces = (code) => g.midterm.races.filter((r) => r.kind === "SGH"[g.midterm.tab] && r.code === code);
function focusMidterm(code) {
  if (code && !nightRaces(code).length) return;
  g.midterm.focus = code || null;
  g.midterm.county = null;
  render();
}
// District outlines match only while each state still has the seats it has now.
function districtsFit() {
  return !!houseShapes && Object.entries(houseShapes).every(([code, x]) => {
    const maps = x.maps[houseMapChosen() || 0] || x.maps[0];
    return maps.length === g.midterm.races.filter((r) => r.kind === "H" && r.code === code).length;
  });
}
const districtPaths = (code) => houseShapes[code].maps[houseMapChosen() || 0] || houseShapes[code].maps[0];
let shapesAsked = false;
function needShapes() {
  if (houseShapes || shapesAsked || typeof fetch !== "function") return;
  shapesAsked = true;
  const open = houseMapPanel.open;
  Promise.resolve(loadHouseShapes()).then(() => {
    houseMapPanel.open = open;
    if (midtermOpen() && g.midterm.races) redrawNight();
  });
}
function retryShapes() {
  shapesAsked = houseShapesFailed = false;
  render();
}
const seatColor = (r, hour) =>
  r.at > hour ? (hour >= closing[r.code] ? "#f2d27c" : waitingColor) : r.margin == null ? (isBlue(r.party) ? "#174f8a" : "#96261f") : countColor(r.margin);
const seatNote = (r) => (r.at > g.midterm.hour ? (g.midterm.hour >= closing[r.code] ? "Too close to call" : "Polls open") : `${r.name} (${r.party}) · ${marginText(r)}`);
const seatTitle = (r) => `${states[codes.indexOf(r.code)].name} ${g.offices[codes.indexOf(r.code)][r.j].role.replace("House ", "")}`;

// Nationwide county and district maps have thousands of shapes, so they are built once and only recolored.
let fineMap = null;
function fineMapKey() {
  const { tab } = g.midterm;
  return tab === 2 ? "H" + (houseMapChosen() || 0) : "counties";
}
function buildFineMap(key) {
  const holder = document.createElement("div");
  holder.innerHTML =
    key === "counties"
      ? `<svg class=fineMap viewBox="-12 -5 1018 632" role=img aria-label="Results by county">${states.map((s) => `<g onclick="focusMidterm('${s.code}')" data-code=${s.code}>${s.cs.map((c) => `<path d="${c.path}"><title>${c.name}, ${s.code}</title></path>`).join("")}</g>`).join("")}<g class=stateLines>${states.map((s) => `<path d="${s.path}"/>`).join("")}</g></svg>`
      : `<svg class=fineMap viewBox="-240 -100 20360 12640" role=img aria-label="House results by district">${Object.keys(houseShapes).map((code) => `<g onclick="focusMidterm('${code}')" data-code=${code}>${districtPaths(code).map((d) => `<path d="${d}"><title></title></path>`).join("")}</g>`).join("")}</svg>`;
  fineMap = { key, svg: holder.firstElementChild };
}
function mountFineMap() {
  const box = document.getElementById?.("fineMap");
  if (!box?.append || !document.createElement) return;
  const key = fineMapKey(), { hour } = g.midterm;
  if (fineMap?.key !== key) buildFineMap(key);
  fineMap.svg.querySelectorAll("g[data-code]").forEach((group) => {
    const races = nightRaces(group.dataset.code), paths = group.children;
    if (key === "counties") {
      const rows = races.length ? raceCount(races.at(-1)).rows : null;
      for (let j = 0; j < paths.length; j++) paths[j].setAttribute("fill", rows ? rowColor(rows[j]) : "#edf0f1");
    } else
      races.forEach((r, n) => {
        paths[n].setAttribute("fill", seatColor(r, hour));
        paths[n].firstChild.textContent = `${seatTitle(r)} · ${seatNote(r)}`;
      });
  });
  box.append(fineMap.svg);
}
// The map for the open tab, and what sits under it.
function nightMap() {
  const m = g.midterm;
  if (m.tab === 2) needShapes();
  if (m.focus) return m.tab === 2 ? houseState(m.focus) : stateReturns(m.focus);
  if (!fineView()) return midtermMap();
  if (m.tab === 2 && !districtsFit())
    return midtermMap() + `<p class=pad>${houseShapesFailed ? `The district map didn’t load. ${button("Try again", "retryShapes()")}` : houseShapes ? "This world has its own House seats, so they’re shown by state." : "Loading the districts…"}</p>`;
  return "<div id=fineMap></div>";
}
function mapSwitch() {
  const m = g.midterm, fine = fineView();
  if (m.focus) return `<button onclick="focusMidterm('')">← Whole country</button>`;
  return `<span class=viewSwitch role=group aria-label="Map detail">${["States", m.tab === 2 ? "Districts" : "Counties"].map((x, i) => `<button aria-pressed=${fine === i} onclick="setFineView(${i})">${x}</button>`).join("")}</span>`;
}
function nightLegend() {
  const m = g.midterm, chip = (color, text) => `<span><i style="background:${color}"></i>${text}</span>`;
  if (!fineView() && !m.focus)
    return chip("#5b92c9", "Democratic") + chip("#d0716a", "Republican") + (m.tab === 2 ? "<span>Darker = over 75% of seats</span>" : "<span>Darker = flip</span>" + chip("#f2d27c", "Too close to call")) + "<span>Select a state for its returns</span>";
  return `<span><i style="background:#174f8a"></i><i style="background:#5b92c9"></i><i style="background:#a9c8e6"></i>Democratic</span><span><i style="background:#96261f"></i><i style="background:#d0716a"></i><i style="background:#edb5b0"></i>Republican</span><span>Darker = bigger lead</span>${chip(waitingColor, m.tab === 2 ? "Polls open" : "No votes yet")}${m.tab === 2 ? chip("#f2d27c", "Too close to call") : ""}${m.focus ? "" : "<span>Select a state to zoom in</span>"}`;
}
function pickCounty(j) {
  g.midterm.county = g.midterm.county === j ? null : j;
  render();
}
const zoomBox = (box, pad = 0.04) => {
  const edge = Math.max(box[2], box[3]) * pad;
  return [box[0] - edge, box[1] - edge, box[2] + edge * 2, box[3] + edge * 2].map((x) => +x.toFixed(2)).join(" ");
};
// One state, county by county.
function stateReturns(code) {
  const m = g.midterm, i = codes.indexOf(code), s = states[i], races = nightRaces(code);
  return races.slice(-1).map((r) => {
    const count = raceCount(r), called = r.at <= m.hour, open = m.hour < closing[code], picked = count.rows[m.county];
    const line = (x) => `${x.n ? leadText(rowMargin(x)) : "No votes yet"} · ${inText(x.n, x.total)} in · ${fmt(x.left)} left`;
    const sides = raceSides(r).map((x, k) => {
      const votes = k ? count.n - count.blue : count.blue;
      return `<li class=${k ? "rep" : "dem"}><b>${called && x.won ? "✓ " : ""}${x.name} (${x.party})</b><span>${fmt(votes)}</span><strong>${count.n ? ((votes / count.n) * 100).toFixed(1) + "%" : "–"}</strong></li>`;
    });
    const waiting = count.rows.filter((x) => x.left).sort((a, b) => b.left - a.left),
      list = (waiting.length ? waiting : count.rows.slice().sort((a, b) => b.total - a.total)).slice(0, 8);
    return `<div class=stateNight><div><svg viewBox="${zoomBox(pathBox(s.cs.map((c) => c.path)))}" role=img aria-label="${s.name} by county">${count.rows.map((x) => `<path d="${s.cs[x.j].path}" fill="${rowColor(x)}" class="${x.j === m.county ? "picked" : ""}" onclick="pickCounty(${x.j})"><title>${x.name} · ${line(x)}</title></path>`).join("")}</svg></div>
 <div class=stateCount><h3>${s.name} ${m.tab ? "governor" : "Senate"}${isFlip(r) && called ? " · Flip" : ""}</h3><p class=callLine>${called ? `Called for ${r.name}` : open ? `Polls close at ${midtermClock(closing[code])}` : "Too close to call"}</p><ul class=sides>${sides.join("")}</ul>
 <p><b>${inText(count.n, count.total)} counted</b> · ${count.left ? `about ${fmt(count.left)} ballots left` : "every ballot is in"}</p>${picked ? `<p class=pickedCounty><b>${picked.name}</b> · ${line(picked)}</p>` : ""}
 <table><caption>${waiting.length ? "Most ballots still out" : "Largest counties"}</caption><thead><tr><th>County</th><th>Lead</th><th>In</th><th>${waiting.length ? "Left" : "Votes"}</th></tr></thead><tbody>${list.map((x) => `<tr onclick="pickCounty(${x.j})"><td>${x.name}</td><td style="color:${x.n ? (rowMargin(x) > 0 ? "#1f5f9f" : "#ad332b") : "inherit"}">${x.n ? leadText(rowMargin(x)) : "–"}</td><td>${inText(x.n, x.total)}</td><td>${fmt(waiting.length ? x.left : x.n)}</td></tr>`).join("")}</tbody></table></div></div>`;
  }).join("");
}
// One state's House seats, with every district's result.
function houseState(code) {
  const m = g.midterm, s = states[codes.indexOf(code)], races = nightRaces(code), count = stateCount(code);
  const called = races.filter((r) => r.at <= m.hour), blue = called.filter((r) => isBlue(r.party)).length;
  const map = districtsFit()
    ? `<svg viewBox="${houseShapes[code].box.join(" ")}" role=img aria-label="${s.name} by House district">${districtPaths(code).map((d, n) => `<path d="${d}" fill="${seatColor(races[n], m.hour)}"><title>${seatTitle(races[n])} · ${seatNote(races[n])}</title></path>`).join("")}</svg>`
    : `<svg viewBox="${zoomBox(pathBox([s.path]))}" role=img aria-label="${s.name}"><path d="${s.path}" fill="${waitingColor}"/></svg>`;
  return `<div class=stateNight><div>${map}</div><div class=stateCount><h3>${s.name} · ${races.length} House seat${races.length > 1 ? "s" : ""}</h3><p class=callLine><span class=dem>${blue} Democratic</span> · <span class=rep>${called.length - blue} Republican</span>${called.length < races.length ? ` · ${races.length - called.length} uncalled` : ""}</p><p><b>${inText(count.n, count.total)} counted</b> · ${count.total - count.n >= 1 ? `about ${fmt(count.total - count.n)} ballots left statewide` : "every ballot is in"}</p><ul class="calls seatList">${races
    .map((r) => `<li class="${r.at > m.hour ? "" : isBlue(r.party) ? "dem" : "rep"}"><b>${g.offices[codes.indexOf(code)][r.j].role.replace("House ", "District ").replace("District At-large", "At large")}${r.you ? " <em>You</em>" : ""}</b><span>${r.at > m.hour ? seatNote(r) : `${r.name} (${r.party}) · ${marginText(r)}`}</span></li>`)
    .join("")}</ul></div></div>`;
}

// The rewind bar.
function timeBar() {
  const m = g.midterm;
  return `<div class="timeBar pad" id=midtermTime><button id=midtermReplay onpointerdown="toggleMidterm()" onclick="if(event.detail===0)toggleMidterm()">${timer ? "❚❚ Pause" : m.hour >= midtermEnd ? "↺ Replay the night" : "▶ Play"}</button><label><span>Move through the night</span><input type=range id=midtermSlide min=${midtermStart} max=${midtermEnd} step=0.5 value=${m.hour} aria-valuetext="${midtermClock(m.hour)}" oninput="scrubNight(+this.value)"></label><div id=midtermRead aria-live=off>${timeRead()}</div></div>`;
}
function timeRead() {
  const x = nationCount();
  return `<b>${midtermClock(g.midterm.hour)}</b><span>${inText(x.n, x.total)} of ballots counted · ${x.n >= x.total ? "none" : ((x.total - x.n) / 1e6).toFixed(1) + "M"} left</span>`;
}
function scrubNight(hour) {
  const m = g.midterm;
  if (!midtermOpen() || !m.races) return;
  m.hour = clamp(hour, midtermStart, midtermEnd);
  if (m.hour >= midtermEnd) m.seen = true;
  pause();
  redrawNight(true);
}
// Redraws the night. While the slider is being dragged it has to stay in place, so everything around it is swapped instead.
let scrubFrame = 0;
function redrawNight(keepBar = false) {
  const bar = keepBar && document.getElementById?.("midtermTime");
  if (!bar?.parentNode?.insertBefore || typeof requestAnimationFrame !== "function") return render();
  cancelAnimationFrame(scrubFrame);
  scrubFrame = requestAnimationFrame(() => {
    if (!bar.isConnected || !midtermOpen()) return;
    const holder = document.createElement("div"), page = bar.parentNode;
    holder.innerHTML = nightPage();
    const fresh = [...holder.firstElementChild.childNodes], at = fresh.findIndex((x) => x.id === "midtermTime");
    [...page.childNodes].forEach((x) => x !== bar && x.remove());
    fresh.slice(0, at).forEach((x) => page.insertBefore(x, bar));
    page.append(...fresh.slice(at + 1));
    document.getElementById("midtermRead").innerHTML = timeRead();
    document.getElementById("midtermReplay").textContent = fresh[at].querySelector("button").textContent;
    document.getElementById("midtermSlide").setAttribute("aria-valuetext", midtermClock(g.midterm.hour));
    mountFineMap();
    saveTrail();
  });
}

// The morning paper. The headline comes from the national vote, seats gained and who controls Congress,
// and reads the same way whichever party had the good night.
function nightStory() {
  const { lead } = g.midterm,
    presBlue = g.presidentParty === 0,
    out = presBlue ? 1 : 0, // Index of the party out of the White House
    house = chamber("H"),
    senate = chamber("S"),
    side = out ? -1 : 1,
    outGain = house.gain * side,
    outLead = lead * side,
    wins = (seats) => (seats[0] === seats[1] ? 1 - out : Number(seats[1] > seats[0])) === out, // The vice president breaks Senate ties.
    outHouse = wins(house.seats),
    outSenate = wins(senate.seats),
    hadHouse = wins(g.midterm.houseBefore),
    color = out ? "Red" : "Blue",
    other = out ? "Blue" : "Red",
    them = partyName(!out),
    us = partyName(out),
    seats = (n) => `${n} seat${n === 1 ? "" : "s"}`;
  const congress = outSenate ? `${them} win both the House and the Senate` : `${them} ${hadHouse ? "keep" : "take"} the House, but ${us} hold the Senate`;
  if (outHouse && (outGain >= 40 || outLead >= 10)) return [`${color} tsunami`, outGain > 0 ? `${them} gain ${seats(outGain)} in the House. ${congress}` : congress];
  if (outHouse && (outGain >= 20 || outLead >= 7.5)) return [`${color} wave`, congress];
  if (outHouse && outSenate) return ["Congress turns on the president", congress];
  if (outHouse && (outGain > 0 || !hadHouse) && outLead >= 4) return ["A rebuke of the president", congress];
  if (outHouse) return outGain < 0 ? ["President limits the damage", `${them} keep the House but lose ${seats(-outGain)}`] : ["Split decision", congress];
  if (outSenate) return ["Split decision", `${them} win the Senate, but ${us} hold the House`];
  if (outLead >= 5) return ["More votes, no majority", `${them} win the national House vote by ${outLead.toFixed(1)} points and still fall short`];
  if (outGain <= -40 || outLead <= -10) return [`${other} tsunami`, `The president’s party gains ${seats(Math.max(0, -outGain))} in the House and defies history`];
  if (outGain <= -15 || outLead <= -6) return [`${other} wave`, "The president’s party grows its House majority in a midterm, which almost never happens"];
  if (outGain < 0) return ["President defies history", `The president’s party gains ${seats(-outGain)} in the House, where it usually loses them`];
  return [`A disappointing night for ${them}`, outGain ? `They gain ${seats(outGain)} in the House but don’t win control` : "They gain nothing in the House, and the president’s party keeps Congress"];
}
// The day after the election, which falls on the Tuesday after the first Monday in November.
function paperDate(year) {
  const day = new Date(Date.UTC(year, 10, 1)).getUTCDay(), monday = 1 + ((8 - day) % 7);
  return `Wednesday, November ${monday + 2}, ${year}`;
}
function makePaper() {
  const m = g.midterm, [head, deck] = nightStory(), senate = chamber("S"), gov = chamber("G"),
    score = (x) => `${Math.max(...x)}–${Math.min(...x)}`,
    change = (x) => (x ? `${partyName(x > 0)} gain ${Math.abs(x)}` : "No net change"),
    statewide = m.races.filter((r) => r.kind !== "H" && r.margin != null),
    close = statewide.slice().sort((a, b) => Math.abs(a.margin) - Math.abs(b.margin))[0],
    flips = statewide.filter(isFlip).length,
    mine = m.races.find((r) => r.you),
    where = (r) => `${states[codes.indexOf(r.code)].name} ${r.kind === "S" ? "Senate" : r.kind === "G" ? "governor" : "House"}`;
  const stories = [
    [midtermHeadline(), `${partyName(m.lead > 0)} won the national House vote by ${Math.abs(m.lead).toFixed(1)} points. Senate: ${change(senate.gain).toLowerCase().replace(/democrats|republicans/, (x) => x[0].toUpperCase() + x.slice(1))}.`],
    ...(g.mood ? [[`President at ${Math.round(g.mood.approval)}% approval`, `That’s worth <b>${moodPoints(moodPull())}</b> to you in November ${g.year} if it holds.`]] : []),
    ...(mine ? [[`${g.name} ${m.own?.won ? "wins" : "loses"} at home`, `The ${where(mine)} race ends ${marginText(mine)}.`]] : []),
    [gov.seats[0] === gov.seats[1] ? `Governors split ${score(gov.seats)}` : `${partyName(gov.seats[0] > gov.seats[1])} lead governors ${score(gov.seats)}`, `${change(gov.gain)}. ${flips} Senate and governor seat${flips === 1 ? "" : "s"} changed parties.`],
    ...(close ? [["Closest call", `${close.name} (${close.party}) wins the ${where(close)} race by ${Math.abs(close.margin).toFixed(1)} points.`]] : []),
  ];
  return { head, deck, stories, date: paperDate(midtermYear()) };
}
const paperPage = (p) =>
  p ? `<article class="paper1600"><div class=paperTop><span>Late edition</span><strong>The Avenue Ledger</strong><span>${p.date}</span></div><h2>${p.head}</h2><p class=paperDeck>${p.deck}</p><div class=paperCols>${p.stories.map(([h, t]) => `<section><h3>${h}</h3><p>${t}</p></section>`).join("")}</div></article>` : "";
