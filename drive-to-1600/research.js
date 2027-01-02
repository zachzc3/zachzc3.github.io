// Place-level inputs are joined by the snapshot FIPS, including remixed counties.
const growthPaths = [
  "Current trends",
  "Sun Belt boom",
  "Rust Belt renaissance",
  "Urban revival",
  "Rural resurgence",
  "Climate migration",
  "Randomized America",
];
const localTopics = [
  "Housing",
  "Commuting",
  "Jobs",
  "Retirement",
  "Education",
  "Rural services",
  "Agriculture & resources",
  "Manufacturing",
];
function localFacts(c) {
  const [burden, rent, travel] = localACS[snapshot.county[c.source][0]] || [];
  const cycles = Math.max(0, (g.year - g.startYear) / 4) * g.settings[6];
  return {
    burden:
      burden == null ? null : clamp(burden / 1000 + cycles * c.pressure, 0, 1),
    rent:
      rent > 0 ? Math.round(rent * Math.pow(1.08 + c.pressure, cycles)) : null,
    travel: travel ? travel / 10 : null,
  };
}
function localAgenda(c) {
  const f = localFacts(c),
    d = c.demo,
    [resources, industry] = sectorGDP[+c.id.split("-")[0]];
  return [
    (f.burden ?? 0.45) / 0.45,
    (f.travel ?? 25) / 25,
    d.unemployment / 0.05,
    d.senior / 0.18,
    d.young / 0.18,
    (1 - d.u) * 1.7,
    resources * 14 * (1.3 - d.u),
    industry * 7,
  ].map((x, j) =>
    clamp(x + noise(c.source * 13 + j * 37 + g.year) * 0.35, 0.15, 2),
  );
}
function speechWeights(s, c) {
  if (c) return localAgenda(c);
  const n = sum(s.cs, (x) => x.n),
    w = localTopics.map(() => 0);
  for (const x of s.cs)
    localAgenda(x).forEach((v, k) => (w[k] += (v * x.n) / n));
  return w;
}
const speechRules = {
  local: 0.5, // How much local interest changes a rally
  low: -0.3,
  high: 0.25,
  stale: 0.15, // Lost for each time you gave the same speech lately
  memory: 3, // Turns before people forget
};
const speechUses = (topic) => (g.speeches || []).filter((x) => x.topic === topic && x.year === g.year && g.t - x.t < speechRules.memory).length;
// Share a topic adds to a rally, or takes away. A stump speech is always 0.
function speechEffect(topic, s, c) {
  if (topic < 0) return 0;
  return clamp((speechWeights(s, c)[topic] - 1) * speechRules.local, speechRules.low, speechRules.high) - speechRules.stale * speechUses(topic);
}
function speechPicker(s, c) {
  return `<label>Speech topic<select id=speechTopic><option>Stump speech</option>${localTopics.map((t, j) => `<option>${t} · ${plusMinus(speechEffect(j, s, c) * 100, 0)}%${speechUses(j) ? " · used lately" : ""}</option>`).join("")}</select></label><p>Topics people here care about move more voters. The wrong one moves fewer. Each time you repeat a topic within ${speechRules.memory} turns, it loses ${speechRules.stale * 100} points. Venue estimates assume a stump speech.</p>`;
}
function evolveCounty(c, i, cycles) {
  const d = c.demo,
    code = codes[i],
    roll = Math.sin((g.worldSeed || 1) * 3 + i * 97);
  const rate = [
    0,
    /^(AZ|NV|TX|GA|FL|NC|SC|TN)$/.test(code) ? 0.05 : -0.008,
    /^(MI|OH|WI|PA|IN|IL)$/.test(code) ? 0.05 : -0.006,
    (d.u - 0.45) * 0.09,
    (0.45 - d.u) * 0.09,
    /^(FL|LA|AZ|TX)$/.test(code)
      ? -0.045
      : /^(MN|MI|WI|NY|VT|ME)$/.test(code)
        ? 0.035
        : 0,
    roll * 0.06,
  ][g.growthPath || 0];
  const local = rate + (d.education - 0.3) * 0.035 + (d.u - 0.45) * 0.02;
  c.pressure = local * 0.5;
  const t = cycles * g.settings[6];
  if (t) {
    const cohort = clamp(t, 0, 10);
    c.demo = {
      ...d,
      young: clamp(d.young + local * cohort * 0.14),
      senior: clamp(d.senior + cohort * (0.006 - local * 0.1)),
      unemployment: clamp(d.unemployment - local * 0.04 * cohort, 0.005, 0.4),
      education: clamp(d.education + 0.006 * cohort),
    };
    c.d = clamp(
      c.d +
        cohort *
          ((d.education - 0.3) * 0.022 + (d.u - 0.5) * 0.009 + roll * 0.003),
      0.01,
      0.99,
    );
  }
  return local * g.settings[6];
}
// Preserve the allocation between census years. The first election after each
// census uses that census's projected population rather than another four years.
function updateCensus() {
  const census = Math.floor((g.year - 2) / 10) * 10;
  const year = Math.max(g.startYear, census);

  if (g.world !== 2 && (!g.settings[6] || year === g.startYear)) return;
  const seats = states.map(() => 3);
  const pop = states.map((s) => sum(s.cs, (c) => c.censusPop));
  for (let j = 50; j < 435; j++) {
    const priorities = seats.map((n, i) =>
      codes[i] === "DC" ? 0 : pop[i] / Math.sqrt((n - 2) * (n - 1)),
    );
    seats[leaderIndex(priorities)]++;
  }
  const prior = g.apportionment;
  if (!prior || prior.year !== year) {
    const before = prior?.seats || Array.from(votes);
    g.apportionment = { year, seats, before };
  }
  states.forEach((s, i) => (s.ev = seats[i]));
}
function reconcileHouse() {
  if (!g.apportionment || g.apportionment.year <= g.startYear) return;
  states.forEach((s, i) => {
    if (s.code === "DC") return;
    const rows = g.offices[i],
      target = s.ev - 2;
    let count = rows.filter((x) => x.role.startsWith("House")).length;
    while (count > target) {
      const last = rows.findLastIndex(
        (x) => x.role.startsWith("House") && !x.you,
      );
      if (last < 0) break;
      rows.splice(last, 1);
      count--;
    }
    while (count < target) {
      rows.push({
        role: "House " + ++count,
        party: partyLean(s) > 0.5 ? "D" : "R",
        name: officialName(4001 + i * 80 + count),
        code: s.code,
        id: i + "-" + rows.length,
      });
    }
  });
}
function logOutlay(s, type, amount) {
  const ledger = (g.fieldLedger ??= {});
  const entry = (ledger[s.code] ??= {});
  entry[type] = (entry[type] || 0) + amount;
}
function populationDesk() {
  const a = g.apportionment,
    prior = a?.before || votes;
  const rows = states
    .map((s, i) => ({
      s,
      i,
      growth: s.pop / s.referencePop - 1,
      delta: s.ev - prior[i],
    }))
    .sort((x, y) => y.growth - x.growth);
  modal(
    "Population & electoral power",
    `<h3>${growthPaths[g.growthPath || 0]} · ${g.year}</h3><p>Simulated population change since ${g.startYear}. ${a ? `Seat changes since the previous allocation, using the ${a.year} population model.` : "No new census allocation yet."} The model uses net moves and local growth. Party preferences evolve separately.</p>
 <div class=popRows>${rows.map(({ s, i, growth, delta }) => `<div class="row line"><button class=link onclick="researchDesk(${i},0)">${s.name}</button><span>${fmt(s.pop)} · ${signedPoint(100 * growth)}%</span><b>${s.ev} EV ${delta ? "(" + plusMinus(delta, 0) + ")" : ""}</b></div>`).join("")}</div>${sourceLinks}`,
  );
}
function countyPast(c, k = 1) {
  const x = snapshot.county[c.source],
    total = x[k] + x[k + 1];
  return total ? (g.p ? x[k] : x[k + 1]) / total : null;
}
function statePrior(s) {
  return g.p ? 1 - partyLean(s) : partyLean(s);
}
function oldSurvey(i) {
  const s = states[i];
  for (let t = g.t - 1; t >= (general() ? 12 : 0); t--) {
    const reports = g.surveyBook?.[[g.year, t, s.code].join("-")]?.reports;
    if (reports?.length) return publicBlend(reports).q;
  }
  return null;
}
function researchRow(s, i, mode) {
  const locked = (general() ? g.final : g.primary)[s.code];
  const state = locked || surveyEstimate(s),
    prior = statePrior(s),
    prev = mode === 4 ? oldSurvey(i) : null;

  return s.cs.map((c, j) => {
    const base = g.p ? 1 - c.d : c.d,
      past = countyPast(c),
      earlier = countyPast(c, 4);
    const uncertainty =
      (5 - (g.analysisLevel || 0)) * 0.012 * noise(c.source + 413);
    const q = locked
      ? locked.rows[j].q
      : clamp(
          state.q +
            (general() && g.role !== 3
              ? base - prior
              : (c.demo.u - 0.5) * 0.03) +
            uncertainty,
        );
    const delta = general() && g.role !== 3 ? 2 * (q - base) : q - state.q;
    const youth = clamp(c.demo.young),
      potential = clamp(1 - c.demo.turnout);
    const history = [7, 8].map((k) => {
      const pair = snapshot.county[c.source][k];
      return pair?.[0] + pair?.[1] > 0
        ? pair[g.p ? 0 : 1] / (pair[0] + pair[1])
        : null;
    });
    const values = [
      base * 2 - 1,
      q,
      delta,
      past != null && earlier != null ? 2 * (past - earlier) : null,
      prev != null && state.used?.length ? state.q - prev : null,
      clamp((1 - Math.abs(base - 0.5) * 2) * (0.16 + 0.12 * youth)),
      potential,
      c.pop / geography[c.source][0] - 1,
      ...[...history, earlier, past].map((v) => (v == null ? null : v * 2 - 1)),
    ];
    return { c, j, q, value: values[mode], missing: state.missing };
  });
}
const labModes = [
  "Party margin",
  "Your support",
  "Overperformance",
  "2020 → 2024 swing",
  "Since previous state poll",
  "Persuadable share",
  "Turnout potential",
  "Population change",
  "2008 party margin",
  "2016 party margin",
  "2020 party margin",
  "2024 party margin",
];
function labTint(value, mode) {
  if (!Number.isFinite(value)) return "#d3dce1";
  const t =
    mode === 1
      ? value
      : mode === 5 || mode === 6
        ? value * 2.4
        : 0.5 +
          value *
            (mode === 0 || mode >= 8
              ? 0.9
              : mode === 4
                ? 6
                : mode === 2
                  ? 7
                  : 3);
  return [
    "#9a412a",
    "#cb7050",
    "#e6ac8b",
    "#f1e0cb",
    "#e9eeee",
    "#b5dad5",
    "#6ab7af",
    "#29867f",
    "#095558",
  ][Math.round(clamp(t) * 8)];
}
function researchDesk(i = stateIndex, j = Math.max(0, county), mode = 2) {
  const s = states[i];
  j = s.cs[j] ? j : 0;
  const rows = researchRow(s, i, mode),
    { c, value, q, missing } = rows[j],
    f = localFacts(c);
  const w = localAgenda(c),
    topic = leaderIndex(w);
  const formatValue = (x) =>
    !Number.isFinite(x)
      ? "Unavailable"
      : [1, 5, 6].includes(mode)
        ? pct(x)
        : signedPoint(x * 100) + (mode === 7 ? "%" : " pts");
  const cb = (k) => `researchDesk(${i},${k},${mode})`;
  const select = (label, labels, n, fn) =>
    `<label>${label}<select onchange="${fn}">${options(labels, n)}</select></label>`;
  const tags = rows
    .map(
      (r) =>
        `<path d="${r.c.path}" fill="${labTint(r.value, mode)}" onclick="${cb(r.j)}"><title>${r.c.name} · ${formatValue(r.value)}</title></path>`,
    )
    .join("");
  modal(
    "Research department",
    `<div class=labPick>${select(
        "State",
        states.map((x) => x.name),
        i,
        `researchDesk(this.selectedIndex,0,${mode})`,
      )}${select(
        "County",
        s.cs.map((x) => x.name),
        j,
        cb("this.selectedIndex"),
      )}${select("Map", labModes, mode, `researchDesk(${i},${j},this.selectedIndex)`)}</div>
 <details ${mode >= 8 ? "open" : ""}><summary>Political evolution · compare elections</summary><div class=tools>${button("Play", `playCountyHistory(${i},${j})`)}${[2008, 2016, 2020, 2024].map((yr, k) => button(yr + "", `researchDesk(${i},${j},${k + 8})`)).join("")}</div></details>
 <div class=labGrid><div><svg id=labMap viewBox="-12 -5 1018 632"><g>${tags}<path class=labSelected d="${c.path}" fill="none"/></g></svg>
 <div class=labLegend></div><div class=row><small>Lower</small><small>Gray · unavailable</small><small>Higher</small></div></div>
 <div><small>${c.name}, ${s.code}</small><h2>${labModes[mode]} · ${formatValue(value)}</h2>
 <p>${mode === 2 ? (general() && g.role !== 3 ? "Margin compared with your party baseline." : "Support compared with your statewide share.") : mode === 4 ? "Statewide share change. Requires two state releases." : mode === 3 ? "Two-party margin change for your party." : ""} ${(general() ? g.final : g.primary)[s.code] ? "Counted support" : missing ? "National fallback" : "State survey model"} · ${pct(q)}. County estimates are modeled, not local polls.</p>
 <b>Top local topic · ${localTopics[topic]}</b>
 <p>Rent ${f.rent ? "$" + fmt(f.rent) : "—"} · burdened renters ${f.burden == null ? "—" : pct(f.burden)} · commute ${f.travel ? f.travel + " min" : "—"} · unemployment ${pct(c.demo.unemployment)}</p><p>State GDP · manufacturing ${pct(sectorGDP[i][1])} · farming, forestry and mining ${pct(sectorGDP[i][0])}</p>
 ${button("Focus campaign here", `dialog.close();choose(${i},${j})`)} ${button("Election history", `dataDesk(${i},${j})`)}
 <h3>Political twins</h3><p>Similar counties outside ${s.name} by voting history, growth, education, density, age, income, work and housing. More research improves the match.</p>${politicalTwins(i, c, mode)}</div></div>
 <p>State Atlas · ACS 2020–24 and 2025 sector GDP. Housing and labor trends after ${g.startYear} are simulated. Persuasion and turnout estimates are proxies.</p>${sourceLinks}`,
  );
  const svg = $("#labMap"),
    box = svg?.querySelector("g")?.getBBox();
  if (box?.width)
    svg.setAttribute(
      "viewBox",
      [
        box.x - box.width * 0.03,
        box.y - box.height * 0.03,
        box.width * 1.06,
        box.height * 1.06,
      ].join(" "),
    );
}
function politicalTwins(i, c, mode) {
  const features = (x) => {
    const d = x.demo,
      f = localFacts(x);
    return [
      x.d * 4,
      d.education * 3,
      d.u,
      d.senior * 4,
      d.income / 80,
      d.unemployment * 6,
      (f.burden ?? 0.45) * 2,
      (f.travel || 25) / 35,
      ((countyPast(x) ?? 0.5) - (countyPast(x, 4) ?? 0.5)) * 7,
      x.pop / geography[x.source][0],
      ...sectorGDP[+x.id.split("-")[0]].map((v) => v * 4),
    ];
  };
  const a = features(c),
    level = g.analysisLevel || 0;
  return states
    .flatMap((s, k) =>
      k === i
        ? []
        : s.cs.map((x, j) => ({
            x,
            k,
            j,
            distance:
              sum(
                features(x).map((z, l) => (z - a[l]) ** 2),
                (z) => z,
              ) *
              (1 + noise(x.source) * 0.36 * (4 - level)),
          })),
    )
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 3 + level)
    .map(
      ({ x, k, j }) =>
        `<div class="row line"><button class=link onclick="researchDesk(${k},${j},${mode})">${x.name}, ${codes[k]}</button><span>${pct(x.demo.education)} college · ${localTopics[leaderIndex(localAgenda(x))]}</span></div>`,
    )
    .join("");
}
const swingGroups = [
  "College",
  "Non-college",
  "Young adults",
  "Seniors",
  "Rural",
  "Urban",
  "Other areas",
];
function blocShares(c) {
  const d = c.demo,
    urban = clamp((d.u - 0.55) * 3),
    rural = clamp((0.45 - d.u) * 3);
  return [
    d.education,
    1 - d.education,
    d.young,
    d.senior,
    rural,
    urban,
    1 - rural - urban,
  ];
}
// Marginal rates, not joint records. Mix a single probability per county.
// A voter exposed to overlapping changes receives a weighted average.
function scenarioShift(c, changes) {
  const weights = blocShares(c);
  let exposure = 0,
    delta = 0;
  changes.forEach((v, j) => {
    if (v) {
      delta += v * weights[j];
      exposure += weights[j];
    }
  });
  return delta / Math.max(1, exposure) / 100;
}
function swingDesk() {
  swingBase = null;
  modal(
    "Swingometer",
    `<div class="warCols swingCols"><div><p>What if your support changed by up to 15 points in each group? Overlapping shifts are averaged within counties. This exercise never spends money or changes votes.</p>
 <div class=labPick>${swingGroups.map((t, j) => `<label>${t} <output id=labVal${j}>0</output><input type=range id=labRange${j} min=-15 max=15 value=0 oninput="refreshSwing()"></label>`).join("")}</div>
 ${button("Reset sliders", "swingDesk()")}</div><div id=labOutcome></div></div>`,
  );
  refreshSwing();
}
let swingBase;
function refreshSwing() {
  const change = swingGroups.map((_, j) => {
    const x = +$("#labRange" + j).value || 0;
    $("#labVal" + j).textContent = plusMinus(x, 0);
    return x;
  });
  const gen = general(),
    popular = gen && g.settings[7] === 1;
  if (!swingBase || swingBase.el !== $("#labOutcome")) {
    swingBase = {
      el: $("#labOutcome"),
      data: states.map((s) => {
        const a = surveyEstimate(s),
          locked = !!(gen ? g.final : g.primary)[s.code];
        return { s, a, locked, n: sum(s.cs, (c) => c.n) };
      }),
    };
  }
  let now = 0,
    then = 0,
    total = 0,
    flips = [],
    paths = "";
  swingBase.data.forEach(({ s, a, locked, n }, i) => {
    const response =
      1 + (4 - (g.analysisLevel || 0)) * 0.08 * noise(i * 711 + 713);
    const shift = locked
      ? 0
      : (response * sum(s.cs, (c) => c.n * scenarioShift(c, change))) / n;
    const q = clamp(a.q + shift, 0.001, 0.999);
    const v = a.v.map((x, k) =>
      k ? (x * (1 - q)) / Math.max(0.000001, 1 - a.q) : q * a.n,
    );
    const after = locked || !shift ? a.a : allocation(s, v);
    now += popular ? a.y : a.a[0];
    then += popular ? (locked ? a.y : q * a.n) : after[0];
    total += a.n;
    const diff = after[0] - a.a[0];
    if (diff) flips.push({ i, diff });
    paths += `<path d="${s.path}" fill="${locked ? "#adb6bf" : labTint(diff / 100, 2)}"><title>${s.name} · ${a.a[0]} → ${after[0]}</title></path>`;
  });
  const format = (x) => (popular ? pct(x / total) : fmt(x));
  $("#labOutcome").innerHTML =
    `<div class=labLead><small>Current → scenario · ${popular ? "national share" : gen ? "electoral votes" : "delegates"}</small><h2>${format(now)} → ${format(then)}</h2></div>
 <svg class=labUSA viewBox="-12 -5 1018 632">${paths}</svg><p>Teal gains · rust losses · gray completed. ${gen ? "Electoral votes use" : "Delegate allocation uses"} statewide estimates. Group overlap is approximate. ${analystLevels[g.analysisLevel || 0]} · modeled response noise up to ${4 * (4 - (g.analysisLevel || 0))}% of the shift.</p>
 ${
   flips
     .sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff))
     .map(({ i, diff }) =>
       button(codes[i] + " " + plusMinus(diff, 0), `researchDesk(${i},0)`),
     )
     .join("") || "No projected seat changes."
 }`;
}
function fundamentalBase(s, len) {
  const lean = statePrior(s),
    incumbent = g.mood?.self ? 1 : 0;
  const climate = (g.settings[2] - 1) * 0.012 + incumbent * 0.02;
  if (general()) {
    const minor = len === 3 ? (g.role === 3 ? 0.12 : 0.055) : 0;
    const q = clamp(lean + climate, 0.05, 0.95);
    return g.role === 3
      ? [minor, (1 - q) * (1 - minor), q * (1 - minor)]
      : [q * (1 - minor), (1 - q) * (1 - minor), minor].slice(0, len);
  }
  const w = [g, ...g.people].map((p, j) =>
    j && !p.active
      ? 0
      : 1 +
        ((j ? p.home === s.code : states[g.origin]?.code === s.code)
          ? 0.45
          : 0) +
        (p.ideology - 1) * (lean - 0.5) +
        (j ? 0 : climate),
  );
  const total = sum(w, (x) => x);
  return w.map((x) => x / total);
}
function threeModels(us, picks) {
  const poll = colbaltForecast(us, [], "poll"),
    prior = colbaltForecast(us, [], "fundamentals");
  return `<details ${innerWidth >= deskWide ? "open" : ""}><summary>Compare forecast models</summary><p>First-place odds in 200 trials per model. Fundamentals use party history, the economy and incumbency in November, or home states and ideology in primaries. The blend gives released state polls more weight.</p>
 <div class=tabScroll><table><tr><th>Candidate</th><th>Polls</th><th>Fundamentals</th><th>Colbalt</th></tr>${names()
   .map((x, j) =>
     !general() && j && !g.people[j - 1].active
       ? ""
       : `<tr><th>${x}</th><td>${pct(poll[j] / 200)}</td><td>${pct(prior[j] / 200)}</td><td>${pct(picks[j] / 200)}</td></tr>`,
   )
   .join("")}</table></div></details>`;
}
function takeForecast() {
  if (g.researchSnapshot?.year === g.year) return;
  const wave = nationwide();
  if (!wave?.reports?.length) return;
  const odds = [],
    wins = colbaltForecast(publicBlend(wave.reports), odds);
  g.researchSnapshot = {
    year: g.year,
    wins,
    odds,
    prior: states.map((s) => statePrior(s)),
    control: controlCounts(),
  };
}
function controlCounts() {
  return ["House", "Senator", "Governor"].map((role) => {
    const all = g.offices.flat().filter((x) => x.role.startsWith(role));
    return [all.filter((x) => isBlue(x.party)).length, all.length];
  });
}
function controlBars(counts, previous) {
  return `<div class=labPick>${counts
    .map(
      ([blue, n], j) => `<div><b>${["House", "Senate", "Governors"][j]}</b>
 <div class=controlTrack><i style="width:${(blue / n) * 100}%"></i></div><div class=row><span>D ${blue}</span><span>R ${n - blue}</span></div>
 <small>${previous ? "D " + plusMinus(blue - previous[j][0], 0) + " since opening count" : "Includes independents with D"}</small></div>`,
    )
    .join("")}</div>`;
}
function projectControl(ps) {
  const result = [
    [0, 0],
    [0, 0],
    [0, 0],
  ];
  let seat = 0;
  g.offices.forEach((list, i) => {
    const s = states[i],
      r = ps[i],
      base = partyLean(s);
    const partial = r.n ? (g.p ? 1 - r.q : r.q) : base;
    const lean =
      base + (0.5 * (partial - base) * r.n) / Math.max(1, r.n + r.left);
    const first = list.findIndex((x) => x.role.startsWith("House"));
    list.forEach((member, j) => {
      const x = { ...member };
      const k = x.role.startsWith("House") ? 0 : x.role === "Senator" ? 1 : 2;
      if (x.role !== "Mayor") {
        if (seatUp(x, j, g.year))
          electSeat(x, seat, lean, g.year, k === 0 ? j - first : -1);
        result[k][1]++;
        if (isBlue(x.party)) result[k][0]++;
      }
      seat++;
    });
  });
  return result;
}
function nightResearch(ps) {
  const forecast = g.researchSnapshot;
  const close = ps
    .map((r, i) => {
      const v = r.v.slice().sort((a, b) => b - a);
      return { r, i, gap: (v[0] - v[1]) / r.n };
    })
    .filter((x) => x.r.n && !x.r.called)
    .sort((x, y) => x.gap - y.gap)
    .slice(0, 4);
  const surprises = ps
    .map((r, i) => ({
      i,
      r,
      odds: forecast?.odds.find((x) => x.i === i)?.wins[leaderIndex(r.v)],
    }))
    .filter((x) => x.r.called && x.odds < 60);
  const s = states[stateIndex],
    r = ps[stateIndex];
  const expected = forecast?.odds.find((x) => x.i === stateIndex)?.wins;
  const outlook = expected
    ? `<p>${s.name} · Colbalt gave you ${pct(expected[0] / 200)} odds here. ${r.n ? "You have " + pct(r.q) + " of counted votes." : "No votes yet."}</p>`
    : "";
  const outstanding = r.rows
    .map((x, j) => ({ c: s.cs[j], left: g.final[s.code].rows[j].n - x.n, x }))
    .sort((x, y) => y.left - x.left);
  return `<article class=pad><h3>On the bubble</h3>
 ${close.map(({ r, i, gap }) => `<div class="row line"><button class=link onclick="choose(${i},-1,false)">${states[i].name}</button><b>${names()[leaderIndex(r.v)]} · ${pct(gap)} lead</b><span>${fmt(r.left)} left</span></div>`).join("") || "No open races reporting."}
 <p>Colbalt · ${forecast ? pct(forecast.wins[0] / 200) + " pre-election chance of finishing first" : "forecast unavailable"} · ${surprises.length} unexpected calls ${surprises.map((x) => codes[x.i]).join(", ")}</p>
 ${outlook}<details><summary>${s.name} · outstanding votes and party shifts</summary>${outstanding.map(({ c, x, left }) => `<p>${c.name} · ${fmt(left)} left · ${x.n ? signedPoint((x.q - (g.p ? 1 - c.d : c.d)) * 100) + " pts vs party" : "waiting"}</p>`).join("")}</details>
 <h3>Projected control</h3>${controlBars(projectControl(ps), forecast?.control)}<p>Projections use partial returns blended with state history. Control is final at certification.</p></article>`;
}
// Dynamic programming over electoral votes. Each switch takes one vote from
// the winner and gives one to the runner-up. Require outright wins, not ties.
function closestPath(rows) {
  if (!general()) return "";
  if (g.settings[7] === 1) {
    const totals = names()
      .map((_, k) => sum(rows, (x) => x.r.v[k]))
      .sort((a, b) => b - a);
    return (
      fmt(Math.floor((totals[0] - totals[1]) / 2) + 1) +
      " vote switches from first to second would reverse the national vote."
    );
  }
  if (g.settings[7] === 2 || g.third || g.role === 3)
    return "See the closest statewide margins below. A two-party winner-take-all path does not apply here.";
  const won = score() >= 270,
    need = 270 - (won ? 538 - score() : score());
  const best = [{ cost: 0, codes: [] }];
  for (const { r, s } of rows.filter((x) => Boolean(x.r.won) === won)) {
    const cost = Math.floor(Math.abs(margin(r)) / 2) + 1;
    for (let j = best.length - 1; j >= 0; j--) {
      if (!best[j]) continue;
      const k = Math.min(need, j + s.ev);
      if (!best[k] || best[k].cost > best[j].cost + cost)
        best[k] = {
          cost: best[j].cost + cost,
          codes: [...best[j].codes, s.code],
        };
    }
  }
  return best[need]
    ? `${fmt(best[need].cost)} vote switches across ${best[need].codes.join(", ")} would give ${won ? "your opponent" : "you"} an outright majority. Assumes statewide winner-take-all awards and no ties.`
    : "No switch path found.";
}
function pollAudit(rows) {
  const stats = new Map();
  for (const { s, r } of rows) {
    const seen = new Set();
    for (let t = g.t; t >= (general() ? 12 : 0); t--) {
      const wave = g.surveyBook?.[[g.year, t, s.code].join("-")];
      if (!wave) continue;
      for (const a of [
        ...wave.reports,
        ...(wave.internal ? [wave.internal] : []),
      ]) {
        if (seen.has(a.firm)) continue;
        seen.add(a.firm);
        const entry = stats.get(a.firm) || { raw: 0, adj: 0, n: 0 };
        entry.n++;
        entry.raw += Math.abs(r.q - a.q);
        entry.adj += Math.abs(r.q - adjustedShares(a)[0]);
        stats.set(a.firm, entry);
      }
    }
  }
  return `<details><summary>Pollster accuracy · ${stats.size} sources</summary><p>Mean absolute miss on your share in points. Last release per firm per state, including private polls. Samples cover different contests.</p>
 <div class=tabScroll><table><tr><th>Source</th><th>States</th><th>Raw</th><th>Adjusted</th></tr>
 ${Array.from(stats)
   .sort(([, a], [, b]) => a.adj / a.n - b.adj / b.n)
   .map(
     ([id, x]) =>
       `<tr><th>${surveyFirms[id] || "Internal"}</th><td>${x.n}</td><td>${((x.raw * 100) / x.n).toFixed(1)}</td><td>${((x.adj * 100) / x.n).toFixed(1)}</td></tr>`,
   )
   .join("")}</table></div></details>`;
}
function alternateTicket(rows) {
  if (!general() || !g.ticket || g.settings[7] === 1) return "";
  const options = vpList()
    .map(vpPerson)
    .filter((x) => x && x.name !== g.mate);
  if (!options.length) return "";
  return `<details><summary>Other tickets</summary><p>Estimated electoral votes replacing only the home-state bonus for ${g.mate}. All other campaign effects stay fixed.</p>${options
    .map((x) => {
      const ev = sum(rows, ({ s, r }) => {
        const dq =
          (s.code === x.code ? x.home : 0) -
          (s.code === g.ticket ? (g.running?.home ?? 0.035) : 0);
        const q = clamp(r.q + dq);
        return dq
          ? allocation(
              s,
              r.v.map((v, k) =>
                k ? (v * (1 - q)) / Math.max(0.0001, 1 - r.q) : q * r.n,
              ),
            )[0]
          : r.won;
      });
      return `<p>${x.name} · ${ev} EV</p>`;
    })
    .join("")}</details>`;
}
function autopsy() {
  if (!g.done) return;
  const gen = general(),
    snap = g.researchSnapshot;
  const rows = states
    .map((s, i) => ({ s, i, r: (gen ? g.final : g.primary)[s.code] }))
    .filter((x) => x.r?.n);
  if (!rows.length)
    return modal("Campaign autopsy", "<p>No completed contests yet.</p>");
  const counties = rows.flatMap(({ s, i, r }) =>
    r.rows.map((x, j) => {
      const c = s.cs[j],
        past = countyPast(c) ?? (g.p ? 1 - c.d : c.d);
      return {
        s,
        c,
        i,
        j,
        x,
        gain: x.q - (gen ? past : r.q),
        flipped: gen && past < 0.5 && x.q > 0.5,
      };
    }),
  );
  const best = (county) =>
    button(
      county.c.name +
        ", " +
        county.s.code +
        " · " +
        signedPoint(county.gain * 100) +
        " pts",
      `researchDesk(${county.i},${county.j},2)`,
    );
  counties.sort((a, b) => b.gain - a.gain);
  const spending = rows
    .map(({ s, r, i }) => {
      const amounts = g.fieldLedger?.[s.code] || {},
        spent = sum(Object.values(amounts), (x) => x);
      return { s, i, spent, amounts, r };
    })
    .filter((x) => x.spent)
    .sort((a, b) => b.spent - a.spent);
  const shifts = swingGroups
    .map((label, j) => {
      const weight = (x) => blocShares(x.c)[j] * x.x.n;
      return {
        label,
        shift:
          sum(counties, (x) => weight(x) * x.gain) /
          Math.max(1, sum(counties, weight)),
      };
    })
    .sort((a, b) => b.shift - a.shift);
  const closest = rows.sort(
    (a, b) => Math.abs(margin(a.r)) / a.r.n - Math.abs(margin(b.r)) / b.r.n,
  );
  modal(
    "Campaign autopsy",
    warCols(`<div class=labLead><small>${g.year} · ${gen ? "Election" : "Primary"} results</small><h2>${g.name} · ${fmt(score())} ${gen ? "EV" : "delegates"}</h2>
 <p>${snap ? `Colbalt gave you ${pct(snap.wins[0] / 200)} odds of finishing first.` : ""} ${gen ? `You won a majority in ${counties.filter((x) => x.flipped).length} counties where your party trailed in 2024.` : "County performance is relative to your state results."}</p></div>
 <h3>What stood out</h3><p>Biggest share changes vs ${gen ? "2024 party share" : "statewide share"}</p>${best(counties[0])} ${best(counties.at(-1))}
 <p>${closestPath(rows)}</p>
 <h3>Closest contests</h3>${closest
   .slice(0, 5)
   .map(
     ({ s, i, r }) =>
       `<div class="row line">${button(s.name, `researchDesk(${i},0,1)`)}<span>Your margin · ${signedPoint((margin(r) * 100) / r.n)} pts</span></div>`,
   )
   .join("")}
 ${gen ? controlBars(controlCounts(), snap?.control) : ""}
`, ` <details open><summary>Coalition shifts</summary><p>County results weighted by each group’s presence. These estimates cannot identify individual votes.</p>${shifts.map((x) => `<p>${x.label} · ${signedPoint(x.shift * 100)} pts</p>`).join("")}</details>
 <details><summary>Where the money went</summary><p>Recorded rally venues, direct TV buys and offices across the campaign. Large margins can flag money worth reconsidering. Spending alone cannot establish impact.</p>${investmentRead(spending)}
 ${
   spending
     .map(
       ({ s, amounts, spent, r }) =>
         `<p><b>${s.name} · ${money(spent)}</b> · ${signedPoint((margin(r) * 100) / r.n)} pts<br>${Object.entries(
           amounts,
         )
           .map(([name, x]) => name + " " + money(x))
           .join(" · ")}</p>`,
     )
     .join("") || "No tracked purchases."
 }</details>
 ${pollAudit(rows)}${alternateTicket(rows)}
 ${button("Back to results", "nextChapter()")}`),
  );
}

// Step through the four available snapshots, stopping if the dialog changes.
function playCountyHistory(i, j, frame = 0) {
  researchDesk(i, j, 8 + frame);
  const map = $("#labMap");
  if (frame < 3)
    setTimeout(() => {
      if (dialog.open && $("#labMap") === map)
        playCountyHistory(i, j, frame + 1);
    }, 1350);
}
function investmentRead(spending) {
  const closeWin = spending
    .filter((x) => x.r.won && margin(x.r) >= 0)
    .sort((a, b) => margin(a.r) / a.r.n - margin(b.r) / b.r.n)[0];
  const remote = spending.find((x) => Math.abs(margin(x.r)) / x.r.n > 0.15);
  return (
    (closeWin
      ? `<p>Closest win with recorded spending · ${closeWin.s.name}, ${money(closeWin.spent)} at a ${pct(margin(closeWin.r) / closeWin.r.n)} margin.</p>`
      : "") +
    (remote
      ? `<p>Review ${remote.s.name} first. You spent ${money(remote.spent)} in a contest decided by more than 15 points.</p>`
      : "")
  );
}
