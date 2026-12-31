// Made-up polling firms, with ratings and typical D-minus-R margin effects, in points.
// Keep the first six IDs stable for saved survey waves.
const pollHouses = [
  ["Hudson & Vale", "A+", 0.4],
  ["Northgate University", "A-", 1.2],
  ["Carrow College", "A", -0.8],
  ["Fernhill Institute", "A", 0.7],
  ["Daybreak/Ellery", "B+", -0.3],
  ["Tallyhouse", "B+", 0.5],
  ["Lanternway Research", "B", 1.6],
  ["Capitol Compass", "C+", -2.8],
  ["Prairie Opinion", "B-", -1.8],
  ["Broad River Survey", "C", 3.1],
  ["Civic Sample", "B", 0],
  ["Union Square Research", "B-", 2.1],
  ["Iowa Prairie Ledger", "A+", -0.4, "IA"],
  ["Peachtree Courier", "A-", 0.6, "GA"],
  ["Lone Star Dispatch", "A", -0.7, "TX"],
  ["White Mountain Survey Center", "A-", 1.1, "NH"],
  ["Kettle Lakes University", "A", 0.3, "WI"],
  ["Keystone Ridge College", "B+", -0.6, "PA"],
  ["Great Lakes Courier", "B", 1.3, "MI"],
  ["Piedmont Hills University", "B+", 0.8, "NC"],
  ["Silver Basin Gazette", "B", -1.3, "NV"],
  ["Saguaro Survey", "B-", -2, "AZ"],
  ["Palmetto Coast College", "A-", -0.5, "SC"],
  ["Ohio Valley Research", "C+", 2.4, "OH"],
  ["Tidewater Bluffs College", "B+", -1, "VA"],
  ["Sunshine Keys University", "B", -1.4, "FL"],
  ["Golden Coast Institute", "A", 0.9, "CA"],
  ["Empire Valley Poll", "A-", 0.5, "NY"],
  ["Pine Harbor Monitor", "B-", 1.8, "ME"],
  ["North Star Courier", "B+", 0.7, "MN"],
  ["Rocky Mountain Survey", "C", -2.6, "CO"],
  ["Garden State Poll", "B", -1.1, "NJ"],
];
const surveyFirms = pollHouses.map((h) => h[0]);
const localHouse = new Map(pollHouses.slice(12).map((h, j) => [h[3], j + 12]));
const houseSpread = {
  "A+": 0.6,
  A: 0.8,
  "A-": 1,
  "B+": 1.2,
  B: 1.5,
  "B-": 1.8,
  "C+": 2.2,
  C: 2.6,
};
const houseLean = (x) =>
  Math.abs(x) < 0.05
    ? "Even"
    : (x > 0 ? "D" : "R") + "+" + Math.abs(x).toFixed(1);
const signedPoint = (x) => (x > 0 ? "+" : "") + x.toFixed(1);
function firmGuide() {
  const releases = new Map();
  const phase = general();
  for (const [key, wave] of Object.entries(g.surveyBook || {})) {
    const [year, t, code] = key.split("-");
    if (+year !== g.year || +t >= 12 !== phase) continue;
    for (const a of wave.reports || []) {
      const time = code === "launch" ? -1 : +t;
      if ((releases.get(a.firm)?.time ?? -2) < time)
        releases.set(a.firm, {
          time,
          a,
          place: code === "launch" ? "US" : code,
        });
    }
  }
  const ids = pollHouses.map((_, i) => i);
  const section = (label, indices) => {
    // Lead with published samples inside each group.
    const ordered = indices.sort(
      (a, b) => (releases.get(b)?.time ?? -2) - (releases.get(a)?.time ?? -2),
    );
    return (
      `<h3>${label}</h3>` +
      ordered
        .map((i) => {
          const [name, grade, lean, code] = pollHouses[i];
          const release = releases.get(i);
          if (release)
            return `<div class=releaseHead>${release.place} · Typical bias ${houseLean(lean)}</div>${pollCard(release.a, false)}`;
          return `<div class="row line"><span>${code ? code + " · " : ""}${name}<small class=inactivePoll>No release yet</small></span><b>${grade} · ${houseLean(lean)}</b></div>`;
        })
        .join("")
    );
  };
  modal(
    "Pollster report card",
    `<p>All grades and biases are fictional game settings. Grades describe consistency. Lean is the usual shift in the D–R margin, not a guarantee for any poll.</p>
  <p>Latest release per firm this phase · your raw → adjusted share. Expand a release to see its estimated bias and crosstabs.</p>
  ${warCols(section("National firms", ids.slice(0, 12)), section("State partners", ids.slice(12)))}`,
  );
}
// Separate the estimable house effect from shared turnout error and release noise.
// Transfer only between the two major parties in November, including independent runs.
function houseModel(i, firm) {
  const [, grade, lean] = pollHouses[firm],
    width = houseSpread[grade];
  const seed = 710003 + 317 * i + 4739 * firm + 701 * g.year;
  const context = noise(seed) * 2 + noise(seed + g.t * 37 + 11) * 1.2;
  const independent = general() && g.role === 3;
  const a = independent ? 2 : 0,
    b = 1;
  const estimate = general()
    ? ((g.p ? -1 : 1) * (lean + context)) / 2
    : (g.ideology - 1) * noise(1351 + firm * 41) * 2 + context * 0.65;
  const actual =
    estimate +
    width * 2 * noise(seed + g.t * 733 + 55) +
    noise(8431 + g.year * 17 + g.t) * 1.8 +
    noise(i * 757 + g.year) * 1.4;
  return { a, b, estimate, actual };
}
function shiftSurvey(shares, a, b, pts, primary) {
  const v = shares.slice();
  const rest = primary ? sum(v, (x) => x) - v[a] : v[b];
  if (!v[a] || !rest) return v;
  const delta = clamp(pts / 100, -v[a] * 0.95, rest * 0.95);
  if (primary) {
    for (let j = 0; j < v.length; j++) if (j !== a) v[j] *= 1 - delta / rest;
  } else v[b] -= delta;
  v[a] += delta;
  return v;
}
function adjustedShares(report) {
  const shares = report.v.map((n) => n / report.n);
  return report.effect == null
    ? shares
    : shiftSurvey(shares, report.side, 1, -report.effect, report.primary);
}
// Partition observed ballots, preserving candidate and sample totals. Small cells
// have much noisier conditional weights and can run counter to the overall result.
function crossRows(report, geography = false) {
  const groups = geography
    ? ["Urban", "Suburban", "Small town", "Rural"]
    : ["18–29", "30–44", "45–64", "65+"];
  const weights = geography
    ? [0.24, 0.43, 0.14, 0.19]
    : [0.13, 0.22, 0.36, 0.29];
  const rows = groups.map(() => report.v.map(() => 0));
  report.v.forEach((count, j) => {
    const profile = report.primary
      ? (([g, ...g.people][j]?.ideology ?? 1) - 1) * (g.p ? -1 : 1)
      : j === report.side
        ? g.p
          ? -1
          : 1
        : j === 1
          ? g.p
            ? 1
            : -1
          : 0;
    const w = weights.map(
      (x, k) =>
        x *
        Math.exp(
          profile * (1.5 - k) * 0.13 +
            noise(
              report.cellSeed + j * 367 + k * 77 + (geography ? 27319 : 0),
            ) *
              Math.min(2.8, 12 / Math.sqrt(1 + count * x)),
        ),
    );
    let left = count;
    w.forEach((x, k) => {
      const n =
        k === 3 ? left : Math.round((left * x) / sum(w.slice(k), (z) => z));
      rows[k][j] = n;
      left -= n;
    });
  });
  return rows.map((v, k) => ({ label: groups[k], v, n: sum(v, (x) => x) }));
}
function pollCard(a, used) {
  const h = pollHouses[a.firm],
    adj = adjustedShares(a);
  const known = a.effect != null;
  const bias = known
    ? `Simulated lean ${houseLean(h[2])} on the D–R margin. ${a.primary ? "Estimated primary effect on you" : "Estimated effect on " + names()[a.side]} ${signedPoint(a.effect)} pts.`
    : h
      ? "Legacy release · no correction available."
      : "Internal sample · no house correction.";
  const row = (label, v, n) =>
    `<tr><th>${label}</th>${v.map((x) => `<td>${n ? pct(x / n) : "—"}</td>`).join("")}</tr>`;
  return `<details class=pollCard><summary><b>${h ? h[0] + " · " + h[1] : "Private · Campaign research"}</b>
  <small>${a.date} · n=${fmt(a.n)} · ±${(98 / Math.sqrt(a.n)).toFixed(1)} pts${used ? " · In map" : ""}</small>
  <span>You · Raw ${pct(a.q)} → Adjusted ${pct(adj[0])}</span></summary>
  <p>${bias} Adjusted shares remove the estimated effect. Sampling and turnout errors remain.</p>
  <div class=tabScroll tabindex="0" aria-label="Scroll across candidate results"><table><thead><tr><th>Share</th>${names()
    .map((n) => `<th>${n}</th>`)
    .join("")}</tr></thead><tbody>
  ${row("Raw", a.v, a.n)}${row("Adjusted", adj, 1)}
  ${a.cellSeed == null ? "" : [...crossRows(a), ...crossRows(a, true)].map((r) => row(r.label + " · n=" + r.n, r.v, r.n)).join("")}</tbody></table></div>
  <small>Age and geography each partition the raw sample. Small groups can look surprising. The margin of error above applies to the full sample.</small></details>`;
}

// Six local blocs. State demographics persist, while cycle shifts vary by seed.
// Normalize state weights before aggregating the national electorate.
const laneCache = new WeakMap();
function laneBook() {
  const key = [g.seed, g.year, g.p, g.worldSeed].join("/");
  const old = laneCache.get(g);
  if (old?.key === key) return old;
  const national = Array(6).fill(0);
  const local = states.map((s, i) => {
    const n = sum(s.cs, (c) => c.n);
    const avg = (k) => sum(s.cs, (c) => c.n * c.demo[k]) / n;
    const urban = avg("u"),
      degree = avg("education"),
      faith = avg("evangelical"),
      union = avg("union");
    const base = g.p
      ? [
          9 + 15 * degree,
          14 + 18 * degree,
          14 + 18 * faith,
          21 + 13 * (1 - urban),
          9 + 6 * (1 - urban),
          6 + 24 * faith,
        ]
      : [
          12 + 11 * degree,
          22 + 10 * urban,
          11 + 18 * urban,
          6 + 10 * avg("young"),
          9 + 45 * union,
          5 + 18 * (1 - urban),
        ];
    const w = base.map(
      (x, j) =>
        x *
        (1 +
          noise(317 * g.year + j * 733) * 0.45 +
          noise(i * 91 + j * 67) * 0.55),
    );
    const total = sum(w, (x) => x);
    const voters = sum(s.cs, (c) => c.n * (g.p ? 1 - c.d : c.d));
    return w.map((x, j) => {
      national[j] += (voters * x) / total;
      return x / total;
    });
  });
  const total = sum(national, (x) => x);
  const data = { key, local, national: national.map((x) => x / total) };
  laneCache.set(g, data);
  return data;
}
function candidateLane(p, i) {
  if (!i) return g.archetype ?? g.ideology ?? 1;
  if (campaignTypes[g.p][p.lane]) return p.lane;
  // Campaigns from before rivals picked a lane.
  const choices = campaignTypes[g.p]
    .map((t, j) => (t[1] === p.ideology ? j : -1))
    .filter((j) => j >= 0);
  return choices[(i + p.age) % choices.length] ?? p.ideology ?? 1;
}
const laneRules = {
  local: 1.2, // How much a lane gains where its voters are common
  size: 0.22, // How much a big lane is worth everywhere
  crowd: 0.03, // Lost for every rival in the same lane
  avoid: 0.55, // How much each candidate already in a lane puts a new rival off
};
// A rival runs where the voters are, at home and nationally, and stays clear of crowded lanes. A little of it is taste.
function pickRivalLane(p, i) {
  const { national, local } = laneBook(),
    home = local[codes.indexOf(p.home)] || national,
    taken = Array(6).fill(0);
  taken[candidateLane(g, 0)]++;
  g.people.forEach((x, k) => k !== i && x.active !== false && campaignTypes[g.p][x.lane] && taken[x.lane]++);
  return leaderIndex(national.map((x, j) => (x * 0.7 + home[j] * 0.3) * laneRules.avoid ** taken[j] * (1 + noise(i * 113 + j * 41 + 4) * 0.5)));
}
function laneField() {
  return [g, ...g.people]
    .map((p, i) => ({ i, p, lane: candidateLane(p, i) }))
    .filter((x) => !x.i || x.p.active);
}
function laneFactors(i) {
  const { national, local } = laneBook(),
    shares = local[i],
    field = laneField(),
    result = Array(g.people.length + 1).fill(1);
  for (const { i: j, lane } of field) {
    const rivals = field.filter((x) => x.lane === lane).length - 1;
    result[j] = clamp(
      1 +
        (shares[lane] - national[lane]) * laneRules.local +
        (national[lane] - 1 / 6) * laneRules.size -
        (g.rivals?.lanes ? laneRules.crowd : 0.012) * rivals,
      0.8,
      1.2,
    );
  }
  return result;
}
const analystLevels = [
  "Public data",
  "Junior analyst",
  "Research desk",
  "Data science team",
  "Election lab",
];
const analystCosts = [0, 450, 1100, 2200, 4000];
function laneEstimate(i = -1) {
  const level = g.analysisLevel || 0,
    error = [10, 7, 4, 3, 2][level] * (g.staff.includes(1) ? 0.8 : 1);
  const book = laneBook(),
    real = i < 0 ? book.national : book.local[i];
  // Convex interpolation makes each upgrade strictly less noisy for the same sample.
  const noisy = real.map((x, j) =>
    Math.max(0.015, x + 0.18 * noise(5519 + 71 * i + 101 * j + g.year)),
  );
  const total = sum(noisy, (x) => x);
  return real.map((x, j) => x + ((noisy[j] / total - x) * error) / 10);
}
function pressName(p) {
  if (g.scenario) return p.name;
  if (p.pressTag) return p.pressTag;
  const first = p.name.split(" ")[0];
  const tag =
    p.relation < 0
      ? "Bare Knuckles"
      : p.relation >= 3
        ? "Best Friend"
        : {
            Pragmatist: g.p ? "RINO" : "Both Sides",
            Firebrand: "Gas Stove",
            Dealmaker: "Backroom",
            "Wonky reformer": "Spreadsheet",
            "Retail campaigner": "Diner",
            "Party elder": "Old Guard",
          }[p.character] || "Podcast";
  return tag + " " + first;
}
function proposedNickname(j) {
  return (
    [
      "Pothole",
      "Filibuster",
      "Golden Parachute",
      "Soundbite",
      "Parking Ticket",
      "Motorcade",
    ][j % 6] +
    " " +
    g.people[j].name.split(" ")[0]
  );
}
function pushNickname(j) {
  const p = g.people[j];
  if (
    !p?.active ||
    g.scenario ||
    general() ||
    g.done ||
    g.watch ||
    !g.ap ||
    g.cash < 300 ||
    p.triedTag
  )
    return;
  p.triedTag = true;
  g.cash -= 300;
  g.ap--;
  lastActionUndo = null;
  p.relation--;
  const tag = proposedNickname(j);
  const stuck = noise(9171 + g.t * 33 + j * 59) > -0.1;
  if (stuck) {
    p.pressTag = tag;
    p.power *= 0.97;
  } else g.m -= 2;
  const headline = stuck
    ? `“${tag}” catches on. ${p.name} loses ground.`
    : `Your “${tag}” ad backfires. −2 momentum.`;
  g.clips.unshift([dates[g.t], "On the trail", headline]);
  render();
  modal(
    "On the trail",
    `<p>${headline}</p><button onclick="raceDesk()">Race overview</button>`,
  );
}
function buyAnalyst(level, i) {
  if (
    level !== (g.analysisLevel || 0) + 1 ||
    !analystCosts[level] ||
    g.cash < analystCosts[level] ||
    g.done ||
    g.watch ||
    general()
  )
    return;
  g.cash -= analystCosts[level];
  g.analysisLevel = level;
  lastActionUndo = null;
  render();
  raceDesk(i);
}
function laneSummary() {
  if (general() || g.watch || g.scenario || !g.people) return "";
  const lane = candidateLane(g, 0),
    count = laneField().filter((x) => x.lane === lane).length - 1;
  const mix = laneEstimate();
  return `<details class=launchMix><summary><b>${campaignTypes[g.p][lane][0]}</b> · about ${pct(mix[lane])} of primary voters · ${count ? count + " rival" + (count === 1 ? "" : "s") : "no rivals"} · View lanes</summary>
  <p>Estimated primary voters · public data</p>${mix.map((x, j) => `<div class="row line">${campaignTypes[g.p][j][0]}<b>${pct(x)}</b></div>`).join("")}
  <p>Hire analysts under Polls &amp; Data → Race overview for a closer read.</p></details>`;
}
function raceDesk(i = -1) {
  if (general()) return colbaltList();
  const field = laneField(),
    level = g.analysisLevel || 0,
    cost = analystCosts[level + 1];
  const shares = laneEstimate(i),
    you = candidateLane(g, 0);
  const lanes = shares
    .map((share, j) => ({
      share,
      j,
      people: field.filter((x) => x.lane === j),
    }))
    .sort((a, b) => b.share - a.share);
  const open = lanes.find((l) => !l.people.length);
  const support = nationwide()?.v || [];
  const national = laneEstimate();
  modal(
    "Race overview",
    `${warCols(`<h3>${g.partyLabel} primary electorate</h3>
  <select aria-label="Electorate" onchange="raceDesk(this.selectedIndex-1)">${options(["National", ...states.map((s) => s.name)], i + 1)}</select>
  <p>${analystLevels[level]} · estimated mix · roughly ±${([10, 7, 4, 3, 2][level] * (g.staff.includes(1) ? 0.8 : 1)).toFixed(1)} pts. Voters can cross lanes.</p>
  ${lanes
    .map(
      ({
        share,
        j,
        people,
      }) => `<div class=laneRead><div class=row><b>${campaignTypes[g.p][j][0]}${j === you ? " · You" : ""}</b><b>${pct(share)}</b></div>
  <div><i style="width:${share * 100}%;background:${j === you ? "#078475" : "#49729c"}"></i></div>
  <small>${people.map(({ i, p }) => (i ? pressName(p) : "You")).join(" · ") || "Uncontested"}</small></div>`,
    )
    .join("")}
  <p>${open ? "No one owns the " + campaignTypes[g.p][open.j][0] + " lane." : "Every lane has a contender."} ${g.rivals?.lanes ? "Each rival who shares a lane costs everyone in it about half a point." : "Candidates in the same lane split their advantage."}</p>`, `<button onclick="field()">Rival profiles</button>
  ${
    !g.scenario && !g.watch && !g.done
      ? `<details><summary>Give a rival a nickname</summary>
  <p>One action and ${money(300)}. A 60% chance of denting their support. A flop costs 2 momentum. Either way, expect worse relations.</p>
  ${field
    .filter((x) => x.i && !x.p.triedTag)
    .map(
      (x) =>
        `<button onclick="pushNickname(${x.i - 1})" ${!g.ap || g.cash < 300 ? "disabled" : ""}>${x.p.name} → “${proposedNickname(x.i - 1)}”</button>`,
    )
    .join("")}</details>`
      : ""
  }
  <h3>Internal analytics</h3>
  ${
    cost
      ? `<button onclick="buyAnalyst(${level + 1},${i})" ${g.cash < cost || g.done || g.watch ? "disabled" : ""}>Hire · ${analystLevels[level + 1]} · ${money(cost)}</button>
  <p>One-time cost. Sharpen all estimates${level === 1 ? " and unlock second-choice modeling" : level === 2 ? " and test withdrawals" : level === 3 ? " and stress-test turnout" : ""}. Cash ${money(g.cash)}.</p>`
      : "Election lab · fully staffed"
  }
  ${
    level >= 2
      ? field
          .filter((x) => x.i)
          .map(({ p, i: j, lane }) => {
            const others = field.filter((x) => x.i !== j);
            const weights = others.map(
              (x) =>
                (1 +
                  (x.lane === lane ? 2 : 0) +
                  (x.p.ideology === p.ideology ? 1 : 0)) *
                national[x.lane],
            );
            const best = others[leaderIndex(weights)],
              gain =
                (((support[j] || 0) /
                  Math.max(
                    1,
                    sum(support, (x) => x),
                  )) *
                  weights[others.indexOf(best)]) /
                sum(weights, (x) => x);
            return `<p>${pressName(p)} voters lean toward ${best.i ? best.p.name : "you"} next.${level >= 3 ? " If withdrawn, estimated national gain +" + (100 * gain).toFixed(1) + " pts." : ""}</p>`;
          })
          .join("")
      : ""
  }
  ${level === 4 ? `<p>With 20% higher turnout in your lane alone, its share rises to ${pct((shares[you] * 1.2) / (1 + shares[you] * 0.2))}.</p>` : ""}`)}`,
  );
}

// Colbalt reads public releases and certified results only. No internal data.
function publicBlend(reports) {
  const weights = reports.map(
    (a) => a.n / (1 + houseSpread[pollHouses[a.firm][1]] ** 2),
  );
  const total = sum(weights, (x) => x),
    v = reports[0].v.map(() => 0);
  reports.forEach((a, i) =>
    adjustedShares(a).forEach((x, j) => (v[j] += (x * weights[i]) / total)),
  );
  return { v, n: 1, q: v[0] };
}
function colbaltForecast(us, stateOdds = [],model="blend") {
  const races = states.map((s) => {
    const fixed = (general() ? g.final : g.primary)[s.code];
    if (fixed) return { fixed };
    const reports = surveyWave(s).reports;
    const base = reports.length
      ? publicBlend(reports)
      : general() && model!=="poll"
        ? usualResult(s, us)
        : us;
    const prior=fundamentalBase(s,base.v.length);
    const weight=model==="poll"?1:model==="fundamentals"?0:reports.length?.8:.45;
    return { v: base.v.map((x,j)=>x*weight+prior[j]*(1-weight)), scale: model==="fundamentals"?.12:reports.length ? 0.06 : 0.14 };
  });
  races.forEach(({ fixed, scale }, i) => {
    if (!fixed)
      stateOdds.push({ i, polled: scale === 0.06, wins: us.v.map(() => 0) });
  });
  const byState = new Map(stateOdds.map((r) => [r.i, r.wins]));
  const wins = us.v.map(() => 0),
    popular = general() && g.settings[7] === 1;
  for (let k = 0; k < 200; k++) {
    const tally = wins.map(() => 0);
    const swing = tally.map((_, j) => noise(541313 + 997 * k + j * 83) * 0.09);
    races.forEach(({ fixed, v, scale }, i) => {
      const s = states[i];
      const draw = fixed
        ? fixed.v
        : v.map((x, j) =>
            x && (general() || !j || g.people[j - 1]?.active)
              ? Math.max(
                  0.001,
                  x + swing[j] + scale * noise(13397 * k + 241 * i + 11 * j),
                )
              : 0,
          );
      if (!fixed) byState.get(i)[seededLeader(draw, k * 97 + i)]++;
      const total = sum(draw, (x) => x) || 1;
      const points = popular
        ? draw.map((x) => (x / total) * s.pop)
        : fixed
          ? fixed.a
          : allocation(
              s,
              draw.map((x) => (x / total) * 100000),
            );
      points.forEach((x, j) => (tally[j] += x));
    });
    wins[seededLeader(tally, k + 303)]++;
  }
  return wins;
}
function colbaltList() {
  const wave = nationwide();
  if (!wave?.reports?.length)
    return modal(
      "The Colbalt List",
      "<p>Voting has closed. See the certified results.</p>",
    );
  const us = publicBlend(wave.reports),
    stateOdds = [],
    wins = colbaltForecast(us, stateOdds);
  const picks = stateOdds
    .map(({ i, polled, wins }) => {
      const best = leaderIndex(wins);
      return { i, polled, best, chance: wins[best] / 200 };
    })
    .sort((a, b) => Number(b.polled) - Number(a.polled) || a.chance - b.chance);
  const order = names()
    .map((name, i) => ({ name, i }))
    .filter(({ i }) => general() || !i || g.people[i - 1]?.active)
    .sort((a, b) => wins[b.i] - wins[a.i] || us.v[b.i] - us.v[a.i]);
  const leader = order[0],
    second = order[1];
  const title =
    leader.i !== leaderIndex(us.v)
      ? "The polls and the map disagree"
      : wins[leader.i] < 125
        ? "Please put away the coronation confetti"
        : leader.name + " has the inside track";
  const edge = second ? (us.v[leader.i] - us.v[second.i]) * 100 : 0;
  modal(
    "The Colbalt List",
    `<article class=colbalt>${warCols(`<div class=ianByline>${portrait("Ian Colbalt", 48)}<small>IAN COLBALT · ${launchWindow() ? "LAUNCH" : dates[g.t]} · ${g.year}</small></div>
  <h2>${title}</h2><p>${leader.name} finishes first in ${wins[leader.i]} of my 200 simulations.${second ? ` In the adjusted national average, that’s a ${Math.abs(edge).toFixed(1)}-point ${edge < 0 ? "deficit against" : "lead over"} ${second.name}.` : ""} ${general() ? "Watch the states with thin polling." : "A delegate lead and a majority are two different things. I have a feeling I’ll be repeating this."}</p>
  <div class=listRow><b>Candidate</b><b>Poll</b><b>Odds¹</b></div>
  ${order.map(({ name, i }) => `<div class=listRow><span>${name}${!general() && i ? `<small>${pressName(g.people[i - 1])}</small>` : ""}</span><b>${pct(us.v[i])}</b><b>${pct(wins[i] / 200)}</b></div>`).join("")}
  ${g.lastRecap?.debateLine ? `<h3>Debate watch</h3><p>${g.lastRecap.debateLine} I’ll wait for the next survey before I call it a bounce.</p>` : ""}
  <p>¹ Chance of finishing first in ${general() ? (g.settings[7] === 1 ? "the popular vote" : "electoral votes") : "delegates before convention bargaining"}. Public surveys and fundamentals. Surveys are adjusted for house effects and weighted by sample size and grade. Unpolled states use national estimates${general() ? " with historical lean for major-party races" : ""} and wider uncertainty. Statewide approximation.</p>`, `${threeModels(us,wins)}<details ${innerWidth >= deskWide ? "open" : ""}><summary>State predictions · ${picks.length} left</summary>
  <p>Chance of leading the statewide vote. States with local polling appear first.</p>
  <div class=stateOdds>${picks.map(({ i, polled, best, chance }) => `<div class="row line"><button class=link onclick="forecasts(${i})">${states[i].name}</button><span>${names()[best]} · ${pct(chance)}<small class=inactivePoll>${polled ? "State polls" : "National fallback"}</small></span></div>`).join("")}</div></details>`)}</article>`,
  );
}
