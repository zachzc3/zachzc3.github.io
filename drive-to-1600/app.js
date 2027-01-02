const codes =
  "AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(
    " ",
  );
const votes = [
  9, 3, 11, 6, 54, 10, 7, 3, 3, 30, 16, 4, 4, 19, 11, 6, 6, 8, 8, 4, 10, 11, 15,
  10, 6, 10, 4, 5, 6, 4, 14, 5, 28, 16, 3, 17, 7, 8, 19, 4, 9, 3, 11, 40, 6, 3,
  13, 12, 4, 10, 3,
];
const classicRounds = [
  "IA",
  "NH",
  "NV SC",
  "MI",
  "CA TX AL AR CO MA ME MN NC OK TN UT VA VT",
  "GA MS HI WA",
  "AZ FL IL KS OH",
  "LA MO ND WY",
  "CT NY RI WI",
  "PA DE MD",
  "IN NE WV KY OR",
  "NJ NM MT SD DC ID AK",
].map((s) => s.split(" "));
const classicDates = [
  "Jan 17",
  "Jan 25",
  "Feb 12",
  "Feb 27",
  "Mar 7",
  "Mar 14",
  "Mar 21",
  "Mar 28",
  "Apr 4",
  "Apr 25",
  "May 16",
  "Jun 6",
  "Aug 1",
  "Aug 15",
  "Sep 1",
  "Sep 15",
  "Oct 1",
  "Oct 15",
  "Nov 7",
];
const fallDates = classicDates.slice(12);
// The 2028 primaries as known in December 2026. Democrats: order and dates approved by the DNC.
// Republicans: Iowa, New Hampshire, Nevada and South Carolina keep their order, but only Nevada's
// date is in state law. The others are estimates. States with no 2028 date keep their classic slot.
// Entries are [date, states]. superTurn, exits (turns when a rival quits) and sweepTurn (first
// Republican winner-take-all turn) are indexes into the twelve rounds.
const calendars2028 = [
  {
    schedule: [
      ["Jan 22", "SC"],
      ["Feb 1", "NV"],
      ["Feb 8", "NH"],
      ["Feb 15", "NM"],
      ["Feb 22", "MI"],
      ["Feb 29", "VA"],
      ["Mar 7", "CA TX AL AR CO IA MA ME MN NC OK RI TN UT VT"],
      ["Mar 14", "GA MS HI WA"],
      ["Mar 21–28", "AZ FL IL KS OH LA MO ND WY"],
      ["Apr 4", "CT NY WI"],
      ["Apr 25", "PA DE MD"],
      ["May 2–Jun 6", "IN NE WV KY OR NJ MT SD DC ID AK"],
    ],
    superTurn: 6,
    exits: [2, 4, 7, 8, 10],
    sweepTurn: 8,
  },
  {
    schedule: [
      ["Jan 3", "IA"],
      ["Jan 11", "NH"],
      ["Feb 1", "NV"],
      ["Feb 19", "SC"],
      ["Feb 22", "MI"],
      ["Mar 7", "CA TX AL AR CO MA ME MN NC OK RI TN UT VA VT"],
      ["Mar 14", "GA MS HI WA"],
      ["Mar 21", "AZ FL IL KS OH"],
      ["Mar 28", "LA MO ND WY"],
      ["Apr 4", "CT NY WI"],
      ["Apr 25", "PA DE MD"],
      ["May 2–Jun 6", "IN NE WV KY OR NJ NM MT SD DC ID AK"],
    ],
    superTurn: 5,
    exits: [2, 4, 6, 8, 10],
    sweepTurn: 7,
  },
].map(({ schedule, ...plan }) => ({
  ...plan,
  rounds: schedule.map(([, list]) => list.split(" ")),
  dates: [...schedule.map(([date]) => date), ...fallDates],
}));
const classicPlan = { rounds: classicRounds, dates: classicDates, superTurn: 4, exits: [2, 3, 5, 7, 9], sweepTurn: 6 };
// g.calendar is missing from older saves, which finish on the calendar they started with.
const calendarPlan = () => (g.calendar === 2028 ? calendars2028[g.p] : classicPlan);
// Democrats split every state's delegates, so the field has to thin for anyone to reach a majority.
// `behind` is the share of the leader's delegates a rival needs to stay in after Super Tuesday.
// `statewide` is the share of a state's delegates won statewide, which a candidate who quits gives up.
// `rally` is the support each rival loses when you win the most delegates of the night.
const fieldRules = { behind: 0.6, statewide: 0.35, rally: 0.05 };
let rounds = classicRounds;
let dates = classicDates;
function calendarFor(seed, year) {
  let n = (seed ^ Math.imul(year, 2654435761)) >>> 0;
  const take = (max) => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return Math.floor((n / 4294967296) * max);
  };
  const pool = codes.slice();
  const big = 4 + take(3);
  const sizes = [1, 1, 1 + take(2), 1 + take(2), 3, 3, 3, 3, 3, 3, 3, 3];
  sizes[big] = 11 + take(6);
  for (
    let remaining = pool.length - sizes.reduce((a, b) => a + b);
    remaining > 0;
    remaining--
  ) {
    let i = 4 + take(8);
    if (i === big) i = 4 + ((i - 3) % 8);
    sizes[i]++;
  }
  return sizes.map((size) =>
    Array.from({ length: size }, () => pool.splice(take(pool.length), 1)[0]),
  );
}
function setCalendar() {
  // Preserve an in-progress legacy primary. Future cycles use its world settings.
  const active =
    g.calendarMode === 1 ||
    (!g.calendarMode && (g.world > 0 || g.stateRules === 1));
  if (!g.contests && Object.keys(g.primary).length) g.contests = classicRounds;
  if (!g.contests) {
    delete g.calendar;
    if (!g.calendarMode && !active && g.year >= 2028) g.calendar = 2028;
  }
  g.contests ??= extraCalendar();
  g.contests ??= active ? calendarFor(g.worldSeed, g.year) : calendarPlan().rounds;
  rounds = g.contests;
  dates = calendarPlan().dates;
  g.calendarShuffled = JSON.stringify(rounds) !== JSON.stringify(classicRounds);
  stateIndex = codes.indexOf(rounds[g.t]?.[0] || "PA");
}
function calendarName() {
  if (g.calendar === 2028) return "2028 " + (g.p ? "Republican" : "Democratic") + " calendar";
  if (g.calendarMode === 3) return "Regional sweep";
  if (g.calendarMode === 4) return "National primary";
  return g.calendarShuffled ? "Shuffled · seed " + g.worldSeed : "Classic order";
}
function roundTitle(i) {
  if (g.calendarMode === 4)
    return i === 11 ? "National primary" : "National campaign";
  const largest = Math.max(...rounds.map((r) => r.length));
  return rounds[i].length === largest
    ? "Super Tuesday · " + largest + " contests"
    : rounds[i].length > 4
      ? rounds[i].length + " contests"
      : rounds[i].join(" + ") + " vote";
}
const states = data.map(([name, path, pos, cs], i) => ({
  name,
  path,
  pos,
  code: codes[i],
  ev: votes[i],
  del: votes[i] * 7,
  cs: cs.map(([name, path, n, d], j) => ({
    name,
    path,
    n,
    d,
    id: i + "-" + j,
  })),
}));
const $ = (s) => document.querySelector(s),
  dialog = $("dialog"),
  sum = (a, f) => a.reduce((v, x) => v + f(x), 0),
  pct = (x) => (100 * x).toFixed(1) + "%",
  fmt = (n) => Math.round(n).toLocaleString("en-US"),
  money = (n) => {
    const a = Math.abs(n),
      s = n < 0 ? "−" : "";
    if (a >= 1e6) return s + "$" + (a / 1e6).toFixed(2).replace(/\.?0+$/, "") + "B";
    if (a >= 1e5) return s + "$" + Math.round(a / 1e3) + "M";
    if (a >= 1e3) return s + "$" + (a / 1e3).toFixed(a >= 1e4 ? 1 : 2).replace(/\.?0+$/, "") + "M";
    return s + "$" + Math.round(a) + "K";
  };
function eraScale(year) {
  const y = Number(year ?? g?.year ?? (typeof runYear === "function" ? runYear() : 2028)) || 2028;
  if (y <= 1964) return 1.5;
  if (y <= 1972) return 2.5;
  if (y <= 1980) return 3.5;
  if (y <= 1992) return 6;
  if (y <= 2000) return 9;
  if (y <= 2012) return 12;
  if (y <= 2020) return 14;
  return 15;
}
const scaleCash = (k, year) => Math.round(k * eraScale(year));
const genCash = (k, mult = 4, year) =>
  Math.round(k * eraScale(year) * (g && general() ? mult : 1));
const sigFundBonus = () =>
  1 + 0.05 * (g?.signatures?.filter((x) => !x.broken).length || 0);
const fundraiseAmount = () =>
  Math.round(genCash((g.bg === 2 ? 850 : 600) + (skill(3) - 1) * 100, 4) * sigFundBonus() * teamBonus("donors", 1) * ownDonors());
const pacAmount = () => Math.round(genCash(1000, 4) * teamBonus("donors", 1));
const warPrice = (i) =>
  i === 8 ? genCash(prices[i], 3) : scaleCash(prices[i]);
let saveWarning = "";
const isPlainObject = (x) => !!x && typeof x === "object" && !Array.isArray(x);
function backupUnreadableSave(raw) {
  saveWarning = "Could not read your campaign. Starting a new one will replace it.";
  try {
    if (raw) {
      localStorage.trailRecovery = raw;
      saveWarning = "Could not read your campaign. A copy is saved locally as trailRecovery.";
    }
  } catch {
    // The original remains in place if storage is full.
  }
}
function downloadRecovery() {
  const raw = localStorage.trailRecovery;
  if (raw) download(raw, "trail-recovery.json");
}
function normalizeCampaign(save) {
  if (!isPlainObject(save) || ![0, 1].includes(save.p))
    throw new Error("Invalid campaign");
  if (
    save.people != null &&
    (!Array.isArray(save.people) ||
      save.people.length !== 6 ||
      save.people.some((p) => !isPlainObject(p)))
  )
    throw new Error("Invalid campaign");
  if (!Number.isInteger(save.challenge) || !levels[save.challenge])
    save.challenge = 2;
  if (!isPlainObject(save.primary)) save.primary = {};
  if (!isPlainObject(save.final)) save.final = {};
  if (!isPlainObject(save.boost)) save.boost = {};
  if (!isPlainObject(save.aired)) save.aired = {};
  if (!isPlainObject(save.field)) save.field = {};
  if (!Number.isInteger(save.t) || save.t < 0 || save.t > 18) save.t = 0;
  if (!Number.isInteger(save.origin) || !states[save.origin]) save.origin = 15;
  if (!Number.isInteger(save.town) || !states[save.origin].cs[save.town])
    save.town = 0;
  if (!Number.isInteger(save.style) || save.style < 0 || save.style > 2) save.style = 0;
  if (!Number.isInteger(save.standing) || save.standing < 0 || save.standing > 2) save.standing = 1;
  if (!Number.isInteger(save.ideology) || save.ideology < 0 || save.ideology > 2) save.ideology = 1;
  if (!Number.isInteger(save.bg) || save.bg < 0 || save.bg > 3) save.bg = 0;
  if (!Number.isFinite(save.cash)) save.cash = 3200;
  if (!Number.isFinite(save.m)) save.m = 0;
  if (!Number.isInteger(save.ap) || save.ap < 0) save.ap = 4;
  if (!Number.isFinite(save.seed)) save.seed = Math.random() * 500;
  if (!Number.isFinite(save.fatigue) || save.fatigue < 0) save.fatigue = 0;
  if (!Number.isFinite(save.tailwind)) save.tailwind = 0;
  if (!Number.isInteger(save.year)) save.year = 2028;
  if (!Number.isFinite(save.age)) save.age = 46;
  if (!Array.isArray(save.staff)) save.staff = [];
  if (!Array.isArray(save.history)) save.history = [];
  if (!Array.isArray(save.news)) save.news = [];
  if (!Array.isArray(save.archive)) save.archive = [];
  if (
    !Array.isArray(save.platform) ||
    save.platform.length !== 10 ||
    save.platform.some((x) => !Number.isFinite(x))
  )
    save.platform = Array(10).fill(0);
  if (save.people) {
    save.people.forEach((p, i) => {
      p.name ||= "Candidate " + (i + 1);
      p.job ||= "Governor";
      p.home = codes.includes(p.home) ? p.home : ["CA", "TX", "FL", "NY", "IL", "OH"][i];
      if (!Number.isFinite(p.age)) p.age = 44 + i * 4;
      if (!Number.isInteger(p.ideology) || p.ideology < 0 || p.ideology > 2) p.ideology = i % 3;
      if (!Number.isFinite(p.ambition)) p.ambition = 4 + i;
      if (!Number.isFinite(p.relation)) p.relation = 0;
      if (typeof p.active !== "boolean") p.active = i !== 5;
      if (!Number.isFinite(p.power) || p.power <= 0) p.power = 1;
      if (!Array.isArray(p.record)) p.record = [];
    });
  }
  if (isPlainObject(save.launchPlan) && Array.isArray(save.launchPlan.money)) {
    save.launchPlan.money = moneyPolicies.map((pol, i) => {
      const pick = save.launchPlan.money[i];
      return Number.isInteger(pick) && pol.options[pick] ? pick : defaultMoney[i];
    });
  }
  if (!save.economy) {
    const mult = eraScale(save.year);
    save.cash = Math.round(save.cash * mult);
    save.people?.forEach((p) => {
      if (Number.isFinite(p.warChest)) p.warChest = Math.round(p.warChest * mult);
    });
    save.economy = 2;
  }
  return save;
}
function loadCampaign() {
  const raw = localStorage.trail;
  if (!raw) return null;
  try {
    const save = JSON.parse(raw);
    if (save === null) return null;
    return normalizeCampaign(save);
  } catch {
    backupUnreadableSave(raw);
    return null;
  }
}
let g = loadCampaign(),
  stateIndex = 15,
  county = -1,
  zoom = false,
  layer = 1;
function start(...args) {
  pause();
  clearToast(true);
  saveWarning = "";
  const learn = firstCampaign();
  initializeCampaign(...args);
  if (learn) g.learn = true;
  if (!g.opening) dialog.close();
  render();
  if (g.opening) openingBrief();
}
function initializeCampaign(
  p = 0,
  style = 0,
  bg = 0,
  origin = 15,
  town = 0,
  stage = 0,
  standing = 1,
  ideology = 1,
  senate = false,
  config = {},
) {
  g = {
    standing,
    ideology,
    senate,
    p,
    style,
    bg,
    origin,
    town,
    stage,
    history: [],
    moves: [],
    t: 0,
    economy: 2,
    cash: scaleCash((bg === 1 ? 4400 : 3200) + standings[standing][1], config.year),
    ap: 4,
    m: 0,
    boost: {},
    aired: {},
    field: {},
    primary: {},
    final: {},
    seed: Math.random() * 500,
    done: false,
  };
  universe({season:true,challenge:2,...config});
  g.goal=config.goal||0;
  g.worldSeed ??= 1; fieldStart();
  world();
  stateIndex = codes.indexOf(rounds[g.t]?.[0] || "PA");
  county = -1;
  zoom = false;
  layer = 1;
  announceRun();
  startMood();
  layer = homeLayer();
}
const general = () => g.t >= 12,
  opponent = () => (general() ? g.rival : "Other candidates"),
  noise = (n) => {
    let a = Math.sin(n + g.seed) * 43998;
    return a - Math.floor(a) - 0.5;
  };
// These effects are shared by all counties in one poll.
function campaignEffects() {
  const gen = general(),
    career = careerSupport(careerTraits(g.launchPlan?.career), gen),
    money = (gen ? moneyEffect("general") : moneyEffect("primary")) / 100,
    sigSet = issues.map((_, i) => !!signatureOn(i)),
    shared =
      career +
      money +
      (typeof familySupport === "function" ? familySupport(g.person, g.year) : 0) +
      standings[g.standing ?? 1][2] * Math.max(0, 1 - g.t / 6) +
      g.m * 0.002 +
      fundsSupport() +
      ownSupport() +
      runupSupport() +
      shadySupport() +
      fallSupport() +
      rivalSupport() +
      (gen
        ? novemberMood() - (g.opponentShift || 0) + surpriseSupport()
        : (matchupPoll().bonus + (g.pitchTurn === g.t ? g.pitchExtra : 0)) / 100 + primaryMood()) +
      (skill(4) - 1) * 0.003 +
      (g.settings[2] - 1) * 0.007 +
      g.tailwind +
      (g.season ? difficultyShift[g.challenge] : 0) +
      primaryShift() +
      partyEdge();
  return {
    gen,
    reach: mayorReach(),
    career,
    money,
    shared,
    arch: archetype(),
    sigSet,
    year2008: g.year === 2008 ? (g.p ? -0.018 : 0.018) : 0,
  };
}
function stateEffects(s, effects) {
  const idx = codes.indexOf(s.code),
    fmt = effects.gen ? null : format(s);
  return {
    idx,
    stateBoost: (g.boost[s.code] || 0) + springSupport(s.code),
    stateNoise: effects.gen ? 0 : noise(idx * 9) * 0.055,
    originBonus:
      g.origin === idx
        ? g.careerBonus
          ? g.senate
            ? 0.03
            : 0.055
          : 0.02
        : 0,
    regionNoise: (g.settings[4] - 1) * noise(Math.floor(s.pos[0] / 200)) * 0.04,
    ticketBonus: effects.gen && g.ticket === s.code ? g.running?.home ?? 0.035 : 0,
    isOrigin: s === states[g.origin],
    homeTown: states[g.origin]?.cs[g.town],
    rate: effects.gen ? 1 : fmt.rate,
    caucusMult: !effects.gen && fmt.caucus ? 2 : 1,
  };
}
function model(s, c, effects = campaignEffects(), st = stateEffects(s, effects)) {
  let base = g.p ? 1 - c.d : c.d,
    urban = Math.log10(c.n + 1) - 4;
  let local = st.stateBoost + (g.boost[c.id] || 0);
  let affinity = [0, urban * 0.024, -urban * 0.024][g.style];
  let share =
    (effects.gen
      ? base + (g.p ? -0.015 : 0.015) + affinity * 0.38
      : 0.49 +
        noise(c.id.split("-")[1] * 71 + s.ev) * 0.092 +
        st.stateNoise +
        affinity +
        urban * 0.013) +
    lean(base) +
    local +
    noise(c.marketId) * 0.02 +
    typeEffect(c, base, effects.arch, effects.gen) +
    (st.isOrigin && c === st.homeTown ? 0.06 : 0) +
    st.originBonus +
    alignment(c, effects.sigSet, effects.year2008) +
    teamSupport(c, effects.gen) +
    messageSupport(c) +
    tourSupport(c) +
    launchSupport(c) +
    blocSupport(c) +
    effects.shared +
    st.regionNoise +
    st.ticketBonus;
  let n =
    c.n *
    st.rate *
    (0.85 + c.demo.turnout * 0.23) *
    (effects.gen ? 1 : 0.09 + 0.28 * base);
  let extra = n * st.caucusMult * ((g.field[c.id] || 0) + tourTurnout(c) + blocTurnout(c) + canvassTurnout(s.code) + fallTurnout(s.code));
  let clamped = Math.min(0.97, Math.max(0.03, share));
  return { n: n + extra, y: n * clamped + extra, baseN: n, baseShare: clamped, extra };
}
let lastActionUndo = null,
  toastTimer = null;
function clearToast(dropUndo = false) {
  clearTimeout(toastTimer);
  toastTimer = null;
  if (dropUndo) lastActionUndo = null;
  const el = document.querySelector("#toast");
  if (el && el.classList) {
    el.classList.remove("show");
    // Empty it once it has faded, so screen readers don't keep reading an old action.
    setTimeout(() => {
      if (!el.classList.contains("show")) el.innerHTML = "";
    }, 600);
  }
}
function showToast(msg, canUndo = false) {
  if (!document.body?.appendChild) return;
  let el = document.querySelector("#toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "toast";
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    document.body.appendChild(el);
  }
  el.innerHTML =
    `<span>${msg}</span>` +
    (canUndo && lastActionUndo
      ? `<button type=button class=toastUndo onclick="undoLastAction()">Undo</button>`
      : "");
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => clearToast(false), 4500);
}
function undoLastAction() {
  if (!lastActionUndo || ironRules()) return;
  try {
    const snap = JSON.parse(lastActionUndo.state);
    const label = lastActionUndo.label;
    lastActionUndo = null;
    g = snap;
    localStorage.trail = JSON.stringify(g);
    render();
    showToast("Undid: " + label, false);
  } catch {
    lastActionUndo = null;
  }
}
function action(i) {
  let s = states[stateIndex],
    c = s.cs[county],
    k = c?.id || s.code;
  if (!g.ap || g.done || g.cash < cost(i)) return;
  // A rally without a chosen venue uses the fairgrounds.
  if (i === 0) return holdRally(1);
  const spent = cost(i);
  const raised = fundraiseAmount();
  const label = [
    "",
    `Ran TV ads in ${s.name} · −${money(spent)}`,
    `Opened field office in ${c ? c.name + ", " + s.code : s.name} · −${money(spent)}`,
    `Fundraised +${money(raised)}`,
  ][i];
  lastActionUndo =
    ironRules() ? null : { state: JSON.stringify(g), label };
  g.cash -= spent;
  if(i===1||i===2)logOutlay(s,i===1?"TV":"Offices",spent);
  g.ap--;
  if (i === 3) g.cash += raised;
  else if (i === 2) g.field[k] = (g.field[k] || 0) + (g.bg === 0 ? 0.11 : 0.08) + teamBonus("field");
  else {
    if (i === 1) {
      tvBuy(s, null);
      render();
      showToast(label, !ironRules());
      return;
    }
  }
  render();
  showToast(label, !ironRules());
}
function cost(i) {
  return [
    venueCost(0),
    genCash(200 + states[stateIndex].ev * 20, 3),
    genCash(150, 2),
    0,
  ][i];
}
const icons = [
  "M2 6h20v13H2z M2 10h20 M6 15h4",
  "M4 17l6-6 4 4 7-9 M14 6h7v7",
  "M4 20v-5m6 5V9m6 11V4m5 16H2",
  "M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z",
  "M3 10v5h5l12 5V4L8 10z M7 15l2 6",
  "M2 5h20v13H2z M8 22h8",
  "M3 21V8l9-6 9 6v13z M9 21v-8h6v8",
];
function icon(i) {
  return (
    '<span class=icon><svg width=21 height=21 viewBox="0 0 24 24" fill=none stroke=currentColor stroke-width=1.8 stroke-linejoin=round stroke-linecap=round><path d="' +
    icons[i] +
    '"/></svg></span>'
  );
}
function delegateNote() {
  return (
    "Simulation · " + fmt(poolSize()) + " delegates across 50 states and D.C. " +
    (g.legacyPool
      ? "This saved race keeps seven delegates per electoral vote."
      : g.p
        ? "Republican weights use a state base, House districts and bonuses for modeled presidential wins and Republican governors and senators. D.C. has a separate weight."
        : "Democratic weights split evenly between electoral votes and modeled Democratic presidential vote totals.") +
    " Registration can affect eligibility. Districts approximate geography using county groups. These are simulated rules and totals, which vary from official party plans."
  );
}
let returnLayer = 1;
function choose(i, j = -1, z = true) {
  stateIndex = i;
  county = j;
  if (z && (layer === 1 || layer === 6)) {
    returnLayer = layer;
    layer = 0;
  }
  zoom = z;
  render();
}
function home() {
  if (zoom && layer === 0) layer = returnLayer;
  dialog.close();
  choose(stateIndex, -1, false);
}
const colors = [
  "#aa4d2f",
  "#d67b52",
  "#efb18d",
  "#f6dbbe",
  "#c5e5de",
  "#83c9be",
  "#359e98",
  "#096a69",
];
function shade(q) {
  return colors[
    [0.42, 0.46, 0.48, 0.5, 0.52, 0.54, 0.58].filter((x) => q >= x).length
  ];
}
// Election night uses party colors, like the scoreboard beside the map. Darker means a larger lead.
const nightSide = (i) => nightColors[i === 2 ? "third" : i === g.p ? "blue" : "red"];
const nightColors = {
  blue: ["#cfe3f7", "#8fc0ee", "#4a90d9", "#1f5f9f"],
  red: ["#f8d5cf", "#ee9d93", "#d65f55", "#ad332b"],
  third: ["#fbeac0", "#f5d27a", "#e0ac36", "#a87812"],
};
function nightShade(r) {
  const v = r.v.slice().sort((a, b) => b - a),
    lead = (v[0] - v[1]) / r.n,
    who = leaderIndex(r.v);
  if (!lead) return "#dce2e2";
  return nightSide(who)[[0.04, 0.08, 0.16].filter((x) => lead >= x).length];
}
function saveTrail() {
  try {
    localStorage.trail = JSON.stringify(g);
  } catch {}
}
function liveShare(r) {
  if (!r) return null;
  if (general() || !r.v) return r.q;
  const v = r.v.map((x, i) => (!i || g.people[i - 1]?.active ? x : 0)),
    n = sum(v, (x) => x);
  return n ? v[0] / n : r.q;
}
function render() {
  if (midtermOpen()) return saveTrail(), midtermNight();
  if (insiderOpen()) return saveTrail(), insiderPage();
  if (launchOpen()) return saveTrail(), launchPage();
  if (runupOpen()) return saveTrail(), runupPage();
  if (g.ally) return saveTrail(), allyPage();
  if (g.gov) return saveTrail(), government();
  if (g.night != null) {
    layer = 0;
    return saveTrail(), night();
  }
  if (g.stage) return saveTrail(), career();
  if (g.convention) return saveTrail(), convention();
  if (!general() && !g.done) matchupPoll();
  let s = states[stateIndex],
    c = s.cs[county],
    ps = states.map((s) => surveyEstimate(s)),
    r = ps[stateIndex],
    a = c && !r.used ? r.rows[county] : r,
    gen = general(),
    locked = (gen ? g.final : g.primary)[s.code],
    counted = gen && g.done && states.every((x) => g.final?.[x.code]),
    national = counted ? sum(states, (x) => g.final[x.code].y) / sum(states, (x) => g.final[x.code].n) : liveShare(nationwide()) ?? sum(ps, (r) => r.y) / sum(ps, (r) => r.n);
  let projected = sum(ps, (r) => r.won);
  const rivalsHere =
    !gen && !locked
      ? g.people.filter((p) => p.active && p.target === s.code)
      : [];
  const panelTop = $("main > .grid > article:last-child")?.scrollTop || 0;
  $("main").innerHTML =
    `<div class="hero row"><div class=heroId>${playerPortrait()}<div class=heroMeta><div class=label>★ ${g.year} / ${gen ? "General election" : g.partyLabel + " primary"}</div><h1>${g.name} <span class=heroSub>· ${g.done ? "Race complete" : "Campaign HQ"}</span></h1><button class=link onclick="profile()">${g.launchPlan?.resume===5 && g.launchPlan.mayor ? mayorTitle(g.launchPlan.mayor) : g.launchPlan ? heldTitle(resumes[g.launchPlan.resume][0]) : backgrounds[g.bg ?? 0][0]} · ${states[g.origin ?? 15].code} · ${standings[g.standing ?? 1][0]} · ${archetype()[0]} →</button></div></div><div class="row heroTurn"><div class=right><b>${launchWindow() ? (g.runup?.done && g.runup.month >= runupRules.months.length ? "Early January, " + g.year : launchTimes[g.launchPlan?.timing] ? launchDate(g.launchPlan.timing) : "Launch, " + g.year) : dates[g.t] + ", " + g.year}</b><p>${g.done || g.watch ? "" : `<span class=moveCount>${g.ap} move${g.ap === 1 ? "" : "s"} left · </span>`}${turnNote()}</p></div><button class=gold onclick="endTurn()">${turnLabel()} →</button></div></div>
${g.done ? allyLink() : ""}${todoStrip()}<section class=stats>${["Cash on hand", "Momentum", "National " + (g.done ? "vote" : "support"), gen ? "Electoral votes" : "Delegates"].map((x, i) => `<div class=stat>${icon(i)}<div><small>${x}</small><b>${[money(g.cash), (g.m >= 0 ? "+" : "") + g.m, pct(national) + pollChange(), fmt(score()) + " <small>/ " + (gen ? "270" : fmt(majority())) + "</small>"][i]}</b></div></div>`).join("")}</section>
${moreTools()}${trailWire(national,gen)}<section class=grid><div class=mapSide><article><div class="pad row map-heading"><div class=map-location>${zoom ? '<button class=back-map onclick="home()">← National map</button>' : ""}<h2>${zoom ? s.name : "National"} map</h2></div><select onchange="layer=+this.value;if(layer===6||layer===1){zoom=false;county=-1}render()">${[g.done ? "County margins" : "Counties & results", "State polling", "Party lean", "Population centers", "Primary formats", "Electoral votes", "Delegate cartogram", "TV markets"].map((x, i) => "<option " + (layer === i ? "selected" : "") + " value=" + i + ">" + x + "</option>").join("")}</select></div>
${g.done ? "" : surveyControls()}<div class=map><svg viewBox="-12 -5 1018 632" id=atlas></svg><div class=zoom><button aria-label="Zoom to selected state" onclick="choose(stateIndex,county)">+</button><button aria-label="Return to national map" onclick="home()">−</button></div></div>
<div class=legend>${layer >= 3 && layer !== 6 ? layerLegend() : ` ${layer === 2 ? "Other party" : opponent()} <span>${colors.map((x) => '<i style="background:' + x + '"></i>').join("")}</span> ${layer === 2 ? "Your party" : g.name + " (You)"}`}</div>${[1, 6].includes(layer) ? `<details class=pad><summary style="cursor:pointer">${layer === 6 ? "Circle area = delegates · Color = polling margin" : "Delegates by state"} · How counts work</summary><p>${delegateNote()}</p><div class=tools>${states.map((s, i) => '<button onclick="choose(' + i + ')">' + s.code + " · " + s.del + "</button>").join("")}</div></details>` : ""}</article><div class=underMap>${briefing(ps)}${campaignDesk()}</div></div>
<article><aside class="pad focusPanel"><div><div class=row><small>Campaign focus</small><span class=badge>${gen ? s.ev + " EV" : s.del + " delegates"}</span></div>
<select id=stateSelect style="font-size:17px" onchange="choose(+this.value)">${states.map((x, i) => "<option value=" + i + " " + (i === stateIndex ? "selected" : "") + ">" + x.name + (gen ? "" : " · " + x.del + " delegates") + "</option>").join("")}</select>
<select id=countySelect onchange="choose(stateIndex,+this.value)"><option value=-1>All counties (${s.cs.length})</option>${s.cs.map((x, i) => "<option value=" + i + " " + (i === county ? "selected" : "") + ">" + x.name + "</option>").join("")}</select>
${stateIndex === g.origin ? `<button class=link onclick="choose(g.origin,g.town)">★ Home · ${s.cs[g.town].name} · +6 local pts</button>` : ""}${rivalsHere.length ? `<p class=rivalHere>Also campaigning here: <b>${rivalsHere.map((p) => p.name).join(", ")}</b></p>` : ""}<p>${gen ? g.rival + " · " + s.ev + " EV" : format(s).access + " " + (format(s).caucus ? "caucus" : "primary") + " · " + format(s).rule}</p><button class=link onclick="demographics()">Electorate →</button> ${locked ? '<button class=link onclick="ledger()">Compare counties →</button>' : ""}<hr><div class=row><h3>Campaign actions</h3><span class=badge>${g.done ? "Race over" : `${g.ap} / ${g.staff.includes(0) ? 5 : 4} left${g.plans.length ? " · " + g.plans.length + " planned" : ""}`}</span></div><div class=actions>
${["Hold rally", "Run TV ads", "Open field office", "Fundraise"].map((x, i) => { return `<button onclick="${i ? `action(${i})` : "rallyDesk()"}" ${g.watch || g.done || !g.ap || g.cash < cost(i) || (i === 2 && !c) || (locked && i !== 3) ? "disabled" : ""}>${icon([4, 5, 6, 0][i])}<div>${x}<p>${["Choose a venue. Bigger crowds move more voters", tvInfo(s, null), c ? "Mobilize " + Math.round((g.bg === 0 ? 11 : 8) + teamBonus("field") * 100) + "% more voters" : "Pick a county above ↑", "National donor call" + (sigFundBonus() > 1 ? " · +" + Math.round((sigFundBonus() - 1) * 100) + "% platform" : "")][i]}</p></div><b>${i === 3 ? "+" + money(fundraiseAmount()) : (i ? "" : "from ") + money(cost(i))}</b></button>`; }).join("")}${c && !locked ? button("Regional TV · " + money(warPrice(8)) + " · " + tvInfo(s, c), "work(8)", g.watch || g.done || !g.ap || g.cash < warPrice(8)) : ""}${!c && !locked && !g.done ? '<button class="link countyHint" onclick="focusCounty()">Select a county above to unlock field offices & regional TV ↑</button>' : ""}</div><hr></div><div><div class=row><h3>${locked ? "Final vote" : r.missing ? "National polling" : "State polling"}</h3><p>${locked ? fmt(a.n) + " votes" : "n=" + fmt(r.sample)}</p></div>
${r.missing ? "<p>No state survey selected. Showing the national sample.</p>" : ""}${shares(r.missing ? nationwide() : a, !locked)}${locked ? "" : `<button class=link onclick="forecasts()">${r.missing ? "Order state poll" : r.used.some((x) => x.firm < 0) ? (r.used.length === 1 ? "Internal only" : "Published + internal") : "Published polls"} · ${dates[g.t]} →</button>`}</div></aside></article></section>
<footer class=row><b>${ps.some((r) => r.missing) ? `Projection using ${gen ? "the usual party lean" : "national support"} in unpolled states` : "Projected total"} &nbsp; ${fmt(projected)} ${gen ? "EV" : "delegates"}</b><button onclick="results()">Results & calendar →</button></footer>${actionBar(locked)}`;
  saveTrail();
  draw(ps);
  layoutDesk();
  const panel = $("main > .grid > article:last-child");
  if (panel) panel.scrollTop = panelTop;
}
const geographicColors = [
  "#e1edea",
  "#bddece",
  "#77b69f",
  "#3f9082",
  "#125e60",
  "#153748",
];
const formats = ["Open", "Mixed", "Closed", "Caucus"];
function layerLegend() {
  if (layer === 7)
    return "Approximate TV markets · Select a county to highlight its market and buy regional ads.";
  if (layer === 4)
    return join(
      formats.map(
        (x, i) =>
          '<span><i style="background:' +
          palette[i] +
          '"></i> ' +
          x +
          "</span>",
      ),
    );
  return (
    (layer === 3 ? "Small counties" : "3 EV") +
    " <span>" +
    join(geographicColors.map((x) => '<i style="background:' + x + '"></i>')) +
    "</span> " +
    (layer === 3 ? "1M+ people" : "40+ EV")
  );
}
function paint(s, c, r) {
  if (layer === 7)
    return c.tv === states[stateIndex].cs[county]?.tv
      ? "#faac3c"
      : [
          "#93bcc9",
          "#f5d3a1",
          "#a6cfc1",
          "#ccaac2",
          "#c1c8e9",
          "#dfac9d",
          "#b8ce99",
        ][c.marketId % 7];
  if (layer === 4) {
    let f = format(s);
    return palette[f.caucus ? 3 : formats.indexOf(f.access)];
  }
  if (layer === 3 || layer === 5)
    return geographicColors[
      (layer === 3
        ? [10000, 40000, 100000, 400000, 1000000]
        : [5, 9, 15, 25, 40]
      ).filter((v) => (layer === 3 ? c.pop : s.ev) >= v).length
    ];
  if (!r.n || (layer !== 2 && (r.missing || r.masked))) return "#dce2e2";
  if (g.night != null && layer !== 2) return nightShade(r);
  return shade(layer === 2 ? (g.p ? 1 - c.d : c.d) : mapShare(r));
}
let cachedDelegateLayout = null,
  cachedDelegateKey = "";
function delegateLayout() {
  const key = states.map((s) => s.del).join(",");
  if (cachedDelegateLayout && cachedDelegateKey === key)
    return cachedDelegateLayout;
  const nodes = states.map((s) => ({
    x: s.pos[0],
    y: s.pos[1],
    r: 4.65 * Math.sqrt(s.del),
  }));
  for (let k = 0; k < 240; k++) {
    for (const [i, a] of nodes.entries()) {
      for (let j = 0; j < i; j++) {
        const b = nodes[j],
          dx = a.x - b.x,
          dy = a.y - b.y,
          d = Math.hypot(dx, dy) || 1;
        const shift = Math.max(0, (a.r + b.r + 6 - d) / (2 * d));
        a.x += dx * shift;
        a.y += dy * shift;
        b.x -= dx * shift;
        b.y -= dy * shift;
      }
    }
    for (const a of nodes) {
      a.x = clamp(a.x, a.r, 975 - a.r);
      a.y = clamp(a.y, a.r, 619 - a.r);
    }
  }
  cachedDelegateKey = key;
  return (cachedDelegateLayout = nodes);
}
const northeastCallouts = ["VT", "NH", "MA", "RI", "CT", "NJ", "DE", "MD", "DC"];
function calloutFill(s, r) {
  if (layer === 2) {
    const share = sum(s.cs, (c) => c.n * c.d) / sum(s.cs, (c) => c.n);
    return shade(g.p ? 1 - share : share);
  }
  if (layer === 3) {
    const topPop = Math.max(...s.cs.map((c) => c.pop));
    return geographicColors[
      [10000, 40000, 100000, 400000, 1000000].filter((v) => topPop >= v).length
    ];
  }
  if (layer === 4 || layer === 5 || layer === 7) return paint(s, s.cs[0], r);
  return paint(s, null, r);
}
function tooltipInfo(s, c, r, statewide) {
  const f = format(s);
  if (statewide || !c) {
    if (layer === 2) {
      const share = sum(s.cs, (x) => x.n * x.d) / sum(s.cs, (x) => x.n);
      return pct(g.p ? 1 - share : share) + " party share";
    }
    if (layer === 3) return fmt(s.pop) + " residents";
    if (layer === 4)
      return f.access + " " + (f.caucus ? "caucus" : "primary") + " · " + f.rule;
    if (layer === 5) return s.ev + " EV";
    if (layer === 7) return s.cs[0].tv + " · Approximate TV market";
    return (
      (r.missing || r.masked
        ? "No state poll"
        : pct(r.q) + (layer === 0 ? " vote" : " statewide")) +
      " · " +
      (general() ? s.ev + " EV" : s.del + " delegates")
    );
  }
  return [
    r.masked
      ? c.tv + " · TV market"
      : r.n
        ? pct(r.q) + " vote"
        : "No returns",
    pct(r.q) + " statewide",
    pct(g.p ? 1 - c.d : c.d) + " party share",
    fmt(c.pop) + " residents · " + (c.city || c.zone),
    f.access + " " + (f.caucus ? "caucus" : "primary") + " · " + f.rule,
    s.ev + " EV",
    "",
    c.tv + " · Approximate TV market",
  ][layer];
}
function draw(ps) {
  let svg = $("#atlas"),
    tip = $("#tip");
  tip.style.display = "none";
  const statewide = layer === 1 || layer === 6;
  if (layer === 6) {
    svg.innerHTML = delegateLayout()
      .map(({ x, y, r }, i) => {
        const s = states[i],
          size = Math.min(21, r * 0.76);
        return `<circle class="county" data-i="${i}" cx="${x}" cy="${y}" r="${r}" fill="${paint(s, null, ps[i])}" stroke="${i === stateIndex ? "#172c3b" : "white"}" stroke-width="3"/><text pointer-events="none" text-anchor="middle" x="${x}" y="${y - size * 0.1}" font-size="${size}" font-weight="700" fill="#193143" stroke="white" stroke-width="3" paint-order="stroke">${s.code}<tspan x="${x}" dy="${size}">${s.del}</tspan></text>`;
      })
      .join("");
  } else {
    svg.innerHTML = states
      .map((s, i) =>
        zoom && i !== stateIndex
          ? ""
          : statewide
            ? `<path class="county" data-i="${i}" d="${s.path}" fill="${paint(s, null, ps[i])}" stroke="white" stroke-width="1.6"/>`
            : `<g>${s.cs.map((c, j) => `<path class=county data-i="${i}" data-j="${j}" d="${c.path}" fill="${paint(s, c, layer === 1 ? ps[i] : ps[i].rows[j])}" stroke="#fff" stroke-opacity="${layer === 1 && !zoom ? 0 : 0.5}" stroke-width=".42" vector-effect="non-scaling-stroke"/>`).join("")}<path d="${s.path}" fill="none" pointer-events="none" stroke="white" stroke-width="1.6" vector-effect="non-scaling-stroke"/></g>`,
      )
      .join("");
    let s = states[stateIndex];
    svg.innerHTML +=
      '<path pointer-events="none" fill="none" stroke="#172c3b" stroke-width="2.4" vector-effect="non-scaling-stroke" d="' +
      (statewide ? s : s.cs[county] || s).path +
      '"/>';
    if (zoom) {
      let { x, y, width: w, height: h } = svg.getBBox();
      svg.setAttribute(
        "viewBox",
        [x - w * 0.06, y - h * 0.06, w * 1.12, h * 1.12].join(" "),
      );
    } else {
      svg.innerHTML +=
        states
          .map((s, i) =>
            ["DC", "DE", "RI", "CT", "NJ", "MD", "MA", "VT", "NH", "HI"].includes(
              s.code,
            )
              ? ""
              : `<text x="${s.pos[0]}" y="${s.pos[1] + 4}" pointer-events="none" text-anchor="middle" font-family="I" font-size="13" font-weight="700" stroke="white" stroke-width="3" paint-order="stroke" fill="#193143">${s.code}${layer === 1 && !ps[i].missing && s.ev >= 5 && !["MD", "NJ", "MA", "CT", "DE", "RI"].includes(s.code) ? '<tspan x="' + s.pos[0] + '" dy="12" font-size="10">' + (!general() || g.third ? (() => { const m = Math.round((margin(ps[i]) / (ps[i].n || 1)) * 100); return (m > 0 ? "+" : m < 0 ? "−" : "") + Math.abs(m); })() : Math.round(ps[i].q * 100) + "%") + "</tspan>" : ""}</text>`,
          )
          .join("") +
        northeastCallouts
          .map((code, idx) => {
            const i = codes.indexOf(code),
              st = states[i],
              y = 158 + idx * 24,
              fill = calloutFill(st, ps[i]),
              mTag =
                layer === 1 && !ps[i].missing
                  ? " " +
                    (!general() || g.third
                      ? (() => {
                          const m = Math.round((margin(ps[i]) / (ps[i].n || 1)) * 100);
                          return (m > 0 ? "+" : m < 0 ? "−" : "") + Math.abs(m);
                        })()
                      : Math.round(ps[i].q * 100) + "%")
                  : "";
            return `<g class="callout"><line x1="${st.pos[0]}" y1="${st.pos[1]}" x2="944" y2="${y + 10}" stroke="#9db0b8" stroke-width="1" stroke-dasharray="2 2" pointer-events="none"/><rect class="county" data-i="${i}" x="944" y="${y}" width="54" height="20" rx="4" fill="${fill}" stroke="${i === stateIndex ? "#172c3b" : "#ffffff"}" stroke-width="${i === stateIndex ? 2.2 : 1.2}"/><text x="971" y="${y + 14}" pointer-events="none" text-anchor="middle" font-family="I" font-size="10" font-weight="700" stroke="white" stroke-width="2.6" paint-order="stroke" fill="#193143">${code}${mTag}</text></g>`;
          })
          .join("");
    }
  }
  svg.onclick = (e) => {
    let { i, j } = e.target.dataset;
    if (i != null)
      choose(
        +i,
        j != null && (zoom || layer === 7) ? +j : -1,
        layer !== 7 || zoom || j == null,
      );
  };
  svg.onmousemove = (e) => {
    let { i, j } = e.target.dataset;
    if (i == null) {
      tip.style.display = "none";
      return;
    }
    let s = states[i],
      c = j != null ? s.cs[j] : null,
      r = statewide || !c ? ps[i] : ps[i].rows[j],
      info = tooltipInfo(s, c, r, statewide);
    tip.textContent =
      (statewide || !c ? s.name : c.name + ", " + s.code) + " · " + info;
    Object.assign(tip.style, {
      display: "block",
      left: Math.min(innerWidth - 240, e.clientX + 12) + "px",
      top: Math.max(8, e.clientY - 48) + "px",
    });
  };
  svg.onmouseleave = () => (tip.style.display = "none");
}
let confirmCallback = null;
function confirmAction(title, body, confirmLabel, onConfirm, cancelLabel = "Cancel", onCancel = null) {
  confirmCallback = { ok: onConfirm, cancel: onCancel };
  modal(
    title,
    body +
      `<div class=tools>${button(confirmLabel, "runConfirm(true)").replace("<button ", "<button class=gold autofocus ")}${button(cancelLabel, "runConfirm(false)")}</div>`,
  );
  // autofocus works only when the window is newly opened.
  $("dialog [autofocus]")?.focus?.();
}
function runConfirm(ok) {
  const cb = confirmCallback;
  confirmCallback = null;
  dialog.close();
  if (ok) cb?.ok?.();
  else cb?.cancel?.();
}
function modal(title, body) {
  dialog.onchange = null;
  const tab = roomTab(title);
  dialog.classList.toggle("warRoom", !!tab);
  dialog.innerHTML = tab
    ? warFrame(tab, body)
    : "<div class=row><h2>" +
      title +
      '</h2><button onclick="dialog.close()">×</button></div><hr>' +
      body;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function detail(i, primary) {
  let s = states[i],
    r = (primary ? g.primary : g.final)[s.code],
    labels = primary
      ? [g.name, ...g.people.map((p) => p.name)]
      : g.role === 3
        ? [g.name, g.rival, g.p ? "Republican nominee" : "Democratic nominee"]
        : [g.name, g.rival, "Taylor Park"],
    isRanked = primary && g.rules === 3 && r.order?.length;
  modal(
    s.name + " · " + (primary ? "Primary" : "General"),
    "<p>" +
      (primary
        ? format(s).rule
        : g.settings[7] === 2
          ? "Proportional electoral votes"
          : g.settings[7] === 1
            ? "National plurality"
            : g.third === 2
              ? "Ranked choice"
              : "Winner takes all") +
      " · " +
      fmt(r.n) +
      " votes" +
      (isRanked ? " · First-preference shares shown" : "") +
      "</p>" +
      (isRanked
        ? "<p><b>Runoff finish:</b> " +
          r.order.map((idx, pos) => ordinal(pos + 1) + " " + labels[idx]).join(" · ") +
          "</p>"
        : "") +
      join(
        r.v.map((v, k) =>
          v
            ? '<div class="row line"><b>' +
              labels[k] +
              "</b><span>" +
              pct(v / r.n) +
              (isRanked ? " first-pref" : "") +
              " · " +
              r.a[k] +
              (primary ? " delegates" : " EV") +
              "</span></div>"
            : "",
        ),
      ) +
      button("Back to calendar", "results()") +
      button("View current map", "dialog.close();choose(" + i + ")"),
  );
}
function resultRow(s, r, isGen = general()) {
  return `<button class="row line" style="width:100%" onclick="${r ? "detail(" + codes.indexOf(s.code) + "," + (r === g.primary[s.code]) + ")" : "dialog.close();choose(" + codes.indexOf(s.code) + ")"}">${s.name}<span>${r ? pct(r.q) + " · " + r.won + " won" : isGen ? s.ev + " EV" : s.del + " delegates"}</span></button>`;
}
function results(tab = 0) {
  if (g.stage) return profile();
  if (g.night != null) return pathDesk();
  const gen = general(),
    decidedPrimary = Object.keys(g.primary).length,
    decidedGeneral = Object.keys(g.final).length,
    decided = gen ? decidedGeneral : decidedPrimary,
    wins = gen
      ? Object.values(g.final).filter((r) => r.won > 0).length
      : Object.values(g.primary).filter((r) => primaryWinner(r) === 0).length,
    standingsList = !gen
      ? totals()
          .map((d, i) => ({ name: names()[i], del: d, me: i === 0 }))
          .filter((x) => x.me || x.del > 0)
          .sort((a, b) => b.del - a.del)
          .slice(0, 4)
      : [];
  const primaryBlocks = rounds
    .map((rs, i) => {
      const items = rs
        .map((k) => ({ s: states[codes.indexOf(k)], r: g.primary[k] }))
        .filter((x) => (tab === 1 ? !!x.r : tab === 2 ? !x.r : true));
      if (!items.length) return "";
      return (
        "<small>" +
        dates[i] +
        " · " +
        roundTitle(i) +
        " · " +
        sum(items, (x) => x.s.del) +
        " delegates</small>" +
        items.map((x) => resultRow(x.s, x.r)).join("")
      );
    })
    .join("");
  const generalRows = states
    .map((s) => ({ s, r: g.final[s.code] }))
    .filter((x) => (tab === 1 ? !!x.r : tab === 2 ? !x.r : true))
    .map((x) => resultRow(x.s, x.r, true))
    .join("");
  modal(
    "Results & calendar",
    `<p>${calendarName()} · ${g.year} · ${gen ? "General election" : g.partyLabel + " primary"}</p>
    <div class=scoreboard>
      <div><small>${gen ? "Electoral votes" : "Delegates"}</small><b>${fmt(score())} / ${gen ? "270" : fmt(majority())}</b></div>
      <div><small>Contests decided</small><b>${decided} / ${states.length}</b></div>
      <div><small>First-place wins</small><b>${wins}</b></div>
    </div>
    ${standingsList.length > 1 ? `<p><b>Delegate leaders:</b> ${standingsList.map((x) => `${x.me ? "<u>" + x.name + "</u>" : x.name} (${fmt(x.del)})`).join(" · ")}</p>` : ""}
    <div class=tabBar>
      <button class="${tab === 0 ? "active" : ""}" onclick="results(0)">All contests</button>
      <button class="${tab === 1 ? "active" : ""}" onclick="results(1)">Completed (${decided})</button>
      <button class="${tab === 2 ? "active" : ""}" onclick="results(2)">Upcoming (${states.length - decided})</button>
    </div>
    ${primaryBlocks || (tab === 1 && !gen ? "<p>No primary contests have settled yet. End a turn to see returns here.</p>" : "")}
    ${generalRows ? "<h3>November 7 · General election</h3>" + generalRows : ""}`,
  );
}
function calendarNote() {
  if (g.calendar !== 2028) return "The primary calendar is fictional.";
  if (!g.p && insiderPick("calendar"))
    return "Your party changed its early states in a 2027 vote. The order is simulated, on the dates of the Democrats’ approved 2028 calendar.";
  return g.p
    ? "Iowa, New Hampshire, Nevada and South Carolina vote first, as Republicans plan for 2028. Most of their early dates aren’t set, so the ones here are estimates."
    : "The first six states and dates follow the Democrats’ approved 2028 calendar. New Mexico and Virginia still need new laws to vote that early.";
}
function guide() {
  // The header button is also on the main menu, before any campaign exists.
  if (!g.people && !g.stage) return menuHelp();
  if (g.stage)
    return modal(
      "Career mode",
      "<p>Pick four tactics for council or five for the legislature, then six statewide. Your background boosts one tactic. Win both elections to earn a presidential campaign bonus. A loss lets you retry the current race.</p>",
    );
  modal(
    "How to play",
    helpTopics(`<div class=helpIntro><p><b>Your goal.</b> You’re ${g.name}, a ${g.p ? "Republican" : "Democrat"}. Win ${fmt(majority())} delegates to become your party’s nominee, then 270 electoral votes in November to become president.</p>
<p><b>Your turn.</b> You get about four moves. Click a state on the map, then spend them:</p>
<ul><li><b>Rallies</b> raise support and can build momentum.</li><li><b>TV ads</b> reach a whole state, but each repeat does less.</li><li><b>Field offices</b> bring out more voters in one county.</li><li><b>Fundraising</b> pays for the rest.</li></ul>
<p>Put your moves into the states that vote next, then press End turn. Unused moves are lost.</p>
<p><b>Reading the map.</b> Teal means you’re ahead and orange means your opponent is. Darker means a bigger lead, and gray means no poll yet. On election night the map switches to party colors, blue and red.</p>
${toolLevel() < 4 ? `<p>More menus appear over your first few turns. ${allToolsButton()}</p>` : ""}</div><h2>More about</h2><h3>How moves and momentum work</h3><p>The middle map shades are within two points of 50%. Target large counties in close states.</p>
<p>Rallies and ads raise support until the phase ends. Approximate TV markets share a local effect of up to one point. Regional ads reach the whole market, including across state lines. Statewide ads spill into shared markets at half strength. Each repeat in a TV market gains ${Math.round((1 - adRepeat()) * 100)}% less than the last. Markets reset for the general election. Each field office adds votes for you equal to ${g.bg === 0 ? 11 : 8}% of projected base turnout. Half of this bonus survives the convention. Each momentum point adds 0.17 points in primaries and 0.2 points in the general election. End turn settles scheduled contests with up to ±2.5 points of state uncertainty and ±2 county points. Unused actions expire. End a turn without using any and you lose ${quietRules.momentum} momentum and ${Math.round((1 - quietRules.donors) * 100)}% of that turn’s donations, unless you debated.</p>
<h3>Start with the midterms</h3><p>A new campaign opens on the last midterm night. Use the real 2026 margins or simulate a different night. Every candidate is fictional. If your own seat is up, you run for it too. The winners become your Congress and governors, and the result sets the president’s starting approval.</p>
<h3>Work the party insiders</h3><p>In 2027 your party votes on its calendar, convention city and debate rules. Spend influence to raise the odds of the rules you want. Experienced officeholders have more of it than newcomers.</p>
<h3>Read the national mood</h3><p>The president’s approval helps or hurts your party in November, and changes every turn. Choose how close to stand to the president from the National mood bar. When voters have turned against you, ads and rallies gain less.</p>
<h3>Watch your rivals</h3><p>Open Rival watch from the Coalition menu to see where rivals are heading, with each one’s strength and weakness. The front-runner gets attacked, and you can spend 1 action to answer. On most levels, rivals also spend against you where you gain the most. Difficulty sets how sharp they are.</p>
<h3>Build a voter coalition</h3><p>Open Voter coalition from the Coalition menu to recruit up to three groups. Loyal groups support you, turn out and donate. Loyalty fades each turn, so visit them. Agreeing with a group on its main issue slows that, and breaking with it later costs a lot. Groups on the other side of an issue may cool on you.</p>
<h3>Play the year before</h3><p>From April to December you get 3 moves a month to visit early states, raise money, find small donors and prepare for debates. You need enough donors and support to get on a debate stage. Announce whenever you like, or skip straight to the primaries.</p>
<h3>Launch your campaign</h3><p>Choose the setting, state and timing of your launch. Each setting wins some voters and loses others. An early launch raises more money but brings fatigue and scrutiny. A late one brings momentum, but rivals reach party officials first, so endorsements take more trust.</p>
<h3>Raise money fast</h3><p>Open Campaign money from the Campaign menu to take a loan, host donor events or publish a private poll. Loans are repaid with interest. Galas make you look out of touch, which hurts more when voters want change. A published poll that turns out wrong costs momentum.</p>
<h3>Go on a media tour</h3><p>Open Media tour from the Media menu to publish a book, go on shows that reach different voters, or hold campus drives. You can do one show or newsroom interview per turn. A slip on air costs momentum.</p>
<h3>Hold rallies</h3><p>Choose a town square, the fairgrounds or an indoor arena. A full house at a bigger venue adds momentum, but one under half full costs you. Bad weather halves outdoor crowds. Rallies can’t be undone.</p>
<h3>Hold focus groups</h3><p>Open Focus groups from the Polls &amp; Data menu to study six kinds of voters. You’ll see roughly how much they support you and which issue could move them, then you can run up to two messages. Early readings can be wrong.</p>
<h3>Choose a running mate</h3><p>Open the vice president shortlist from the Coalition menu once voting starts. Vetting shows whether a rival has a hidden problem, and an interview shows how they’ll do in the vice presidential debate. You make the pick at the convention.</p>
<h3>Hire senior staff</h3><p>Add a press secretary, a political director and up to two voter liaisons. Each has a strength, a drawback and a salary you pay every turn.</p>
<h3>Survive the October surprise</h3><p>One strikes every fall: a story about you, a story about your opponent, a market crash or a war. You get one response, with the odds shown. The result lasts through Election Day, and some mistakes make officials withdraw their support.</p>
<h3>Simulation rules</h3><p>Candidates are fictional. ${calendarNote()} ${delegateNote()} By default, Democrats split delegates above 15%. Republicans use a 20% threshold, district winners in some states, and from ${calendarPlan().dates[g.sweepTurn ?? calendarPlan().sweepTurn]} a candidate with 50% of a state takes every delegate. Electoral votes are winner-take-all. The primary map compares you to your strongest rival. County profiles and alternate years are synthetic scenarios using the same modern boundaries and 2024 baseline. Ties at the national threshold do not win.</p>
<p>County turnout and general party lean use <a href="https://github.com/tonmcg/US_County_Level_Election_Results_08-24">2024 returns</a> and US Atlas boundaries. Alaska, Connecticut and Kalawao use statewide estimates. Primary preferences are simulated. Progress saves in this browser.</p>`),
  );
}
function ledger(sort = 0) {
  if (!(general() ? g.final : g.primary)[states[stateIndex].code])
    return demographics();
  let s = states[stateIndex],
    r = surveyEstimate(s),
    rows = s.cs.map((c, i) => ({
      ...r.rows[i],
      name: c.name,
      i,
      margin: margin(r.rows[i]),
    }));
  rows.sort(
    [
      (a, b) => b.n - a.n,
      (a, b) => Math.abs(a.margin) - Math.abs(b.margin),
      (a, b) => a.q - b.q,
      (a, b) => a.name.localeCompare(b.name),
    ][sort],
  );
  modal(
    s.name + " counties",
    `<p>${(general() ? g.final : g.primary)[s.code] ? "Final" : "Projected"} statewide margin &nbsp; <b>${fmt(margin(r))} votes</b></p><select onchange="ledger(this.selectedIndex)">${["Largest turnout", "Closest vote margin", "Lowest support", "County name"].map((n, i) => "<option " + (i === sort ? "selected" : "") + ">" + n + "</option>").join("")}</select>
 <small class="ledger">County <span>Votes</span><span>You</span><span>Margin</span></small>${rows.map((x) => `<button class=ledger onclick="dialog.close();choose(stateIndex,${x.i})">${x.name}<span>${fmt(x.n)}</span><span>${pct(x.q)}</span><span style="color:${x.margin < 0 ? "#aa4d2f" : "#08766e"}">${x.margin > 0 ? "+" : ""}${fmt(x.margin)}</span></button>`).join("")}`,
  );
}
const backgrounds = [
  ["Community organizer", "Field offices mobilize 11% instead of 8%."],
  ["Entrepreneur", "Start the presidential race with an extra $1.2M."],
  ["Nonprofit director", "Fundraising calls bring in $850K instead of $600K."],
  ["Veteran", "Rallies cost $50K instead of $100K."],
];
const standings = [
  [
    "Frontrunner",
    2000,
    0.05,
    "+$2M and +5 points at launch. Early losses cost extra momentum.",
  ],
  ["Contender", 0, 0, "Even footing with standard fundraising and momentum."],
  [
    "Dark horse",
    -1400,
    -0.06,
    "−$1.4M and −6 points at launch. Early wins earn extra momentum.",
  ],
];
const ideologies = [
  ["Moderate", "Mainstream Democrat", "Progressive"],
  ["Moderate", "Mainstream Republican", "Conservative"],
];
const leanNotes = [
  "Gain ground in opposition territory and give up support in party strongholds.",
  "No adjustment to county support.",
  "Gain ground in party strongholds and give up support in opposition territory.",
];
function lean(base) {
  return ((g.ideology ?? 1) - 1) * (base - 0.5) * 0.1;
}
function platformOptions() {
  let choice = Math.max(0, $("#ideology").selectedIndex);
  $("#ideology").innerHTML = campaignTypes[$("#party").selectedIndex]
    .map((t) => t[0])
    .map((x) => "<option>" + x + "</option>")
    .join("");
  $("#ideology").selectedIndex = choice;
  laneCards();
  if (typeof seedLaneIssues === "function") seedLaneIssues();
}
function previewCandidate() {
  $("#age").value = resumeAge(!$("#branch").hidden, careerPath, $("#education").selectedIndex, runYear());
  // Changing the election year moves the whole career with it.
  if (careerYear && careerYear !== runYear())
    for (const stop of careerPath) stop[2] += runYear() - careerYear;
  careerYear = runYear();
  $("#resume").value = careerPath.length ? String(careerPath.at(-1)[0]) : "";
  let rank = $("#standing").selectedIndex,
    career = $(".routes button:last-child").classList.contains("active");
  mayorPicker(career);
  let senate = career && $("#office").selectedIndex === 1;
  let funds =
    planPreview(career) +
    scaleCash(
      3200 +
        standings[rank][1] +
        ($("#background").selectedIndex === 1 ? 1200 : 0) +
        (career ? (senate ? 500 : 1000) : 0) +
        (career && $("#local").selectedIndex ? 300 : 0),
      runYear(),
    );
  perk();
  if (typeof refreshSetupCards === "function") refreshSetupCards();
  showPicks(career, funds);
  refreshIdentity(career);
  updateRoleArt();
  refreshBuilder(funds);
  const locked = !career && !careerPath.length;
  for (let i = 3; i <= 6; i++) {
    const b = $("#step" + i);
    if (b) {
      b.classList.toggle("locked", locked);
      b.setAttribute("aria-disabled", locked ? "true" : "false");
    }
  }
  document.querySelectorAll("#laneCards .ladderCard").forEach((el, i) => el.setAttribute("aria-pressed", i === $("#ideology").selectedIndex));
  $("#typeHelp").textContent = typeNote(
    campaignTypes[$("#party").selectedIndex][$("#ideology").selectedIndex],
  );
}
const dieSvg = '<svg class=dieIcon viewBox="0 0 16 16" aria-hidden=true><rect x="1.5" y="1.5" width="13" height="13" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="5" cy="5" r="1.2" fill="currentColor"/><circle cx="11" cy="5" r="1.2" fill="currentColor"/><circle cx="8" cy="8" r="1.2" fill="currentColor"/><circle cx="5" cy="11" r="1.2" fill="currentColor"/><circle cx="11" cy="11" r="1.2" fill="currentColor"/></svg>';
function setup(settings = false) {
  draftSeed=Math.random()*500;
  roleDraft={};
  setupStep=settingsReturn=0;
  resetFamily();
  stopReel();
  pause();
  dialog.close();
  $("main").innerHTML = `<section class="setupScreen${settings ? " standaloneSettings" : ""}"><div id=setupForm>
 <div class=setupTop><button class=backHome onclick="mainMenu()">← Main menu</button><h1 id=setupTitle tabindex=-1>${settings ? "Campaign settings" : "Design your candidate"}</h1><div class=tools${settings ? " hidden" : ""}>
 ${join(steps.map((label,i)=>`<button id="step${i}" onclick="setupPage(${i})">${i<7?i+1+" · ":""}${label}</button>`))}</div></div>
 <div id=candidatePage>
 <div class=surpriseMe><div><b>In a hurry?</b> Get a random candidate, ready to launch. You can still change anything.</div><button type=button onclick="randomCandidate()">${dieSvg}Random candidate</button></div>
 <div class=routes><button class=active onclick="route(0)">Presidential run<p>Start in the primaries.</p></button><button onclick="route(1)">Political career<p>Win two offices first.</p></button></div>
 <div class=identity><div id=portrait></div><div><div class=fields><label>Candidate name<input id=who maxlength=26 value="Alex Carter"></label>
 ${homeFields()}
 ${fieldText("birthplace","Birthplace","City and state")}</div>
 <input type=number required min=35 max=80 value=46 id=age hidden>
 <p id=ageNote aria-live=polite></p><div class=looks id=looks>${editor()}</div><div class=lookLinks><button type=button class=link id=moreLooks aria-expanded=false onclick="toggleLooks()">More appearance options</button><button type=button class=link onclick="randomLook()">${dieSvg}Randomize appearance</button></div></div></div>
 <details class=familyFold><summary><b>Your family</b> · Optional. Add a partner, children or pets</summary>${familyCard()}</details>
 <div class=setupSplit>
 <section><h2>Where are you from?</h2><div class=fields>
 <label>Home state<select id=origin onchange="towns()">${states.map((s, i) => `<option value="${i}" ${i === (g.origin ?? 15) ? "selected" : ""}>${s.name}</option>`).join("")}</select></label>
 <label>Home county<select id=town></select></label></div>
 <p>Your state gets a polling boost, with 6 extra points in your home county.</p>
 <button type=button class=link onclick="randomHometown()">${dieSvg}Randomize hometown</button></section>
 <section><h2>Your route</h2><p>Build a résumé for a presidential run, or play through two earlier elections. You can return to any step before announcing.</p></section></div></div>
 <div id=backgroundPage class=paper hidden><div class=fields> <label>Education<select id=education><option>High school</option><option>Trade school</option><option selected>College</option><option>Graduate school</option><option>Law school</option></select></label> <label>Professional background<select id=background onchange="perk()">${backgrounds.map((b) => "<option>" + b[0] + "</option>").join("")}</select></label></div><p id=perk></p>${backgroundFields()}</div>
 <div id=careerPage hidden>
 <div class=homeStrip><img id=homeFlag alt=""><div><b id=identityName></b><div id=identityTown></div></div><button class=link onclick="setupPage(0)">Edit character</button></div>
 <div id=resumeCards><h2 id=careerQuestion aria-live=polite></h2><p class=careerSub>Stack up to 5 roles to shape your record. Your <b>latest role</b> grants its card perk.</p>${resumeGrid()}</div>
 <div id=branch hidden>${branchGrid()}</div>
 <section id=mayorPicker hidden><h2>Where were you mayor?</h2>
 <div class=fields><label>City or town<select id=mayorCity></select></label>
 <label id=townNameField hidden>Town name<input maxlength=40 id=townName oninput="previewCandidate()"></label>
 <div><b id=mayorLocation></b> <button class=link onclick="setupPage(0)">Change county</button></div></div>
 <div id=mayorWarning role=status></div>
 <div id=mayorOptions hidden><button type=button onclick="pickResume(0)">Add Governor</button> <button type=button onclick="pickResume(1)">Add U.S. senator</button></div>
 <small>2024 U.S. Census Bureau population estimates. Recognition is a game rule. Towns under 25,000 face the impossible first-run challenge.</small></section>
 ${pathHistory()}<div id=termNote></div><div id=roleEditor></div>
 <h2>Pick your style</h2>${styleGrid()}</div>
 <div id=policyPage class=paper hidden> <section><h2>Political identity</h2><div class=fields>
 <label>Party<select id=party onchange="platformOptions()"><option>Democratic</option><option>Republican</option></select></label>
 <label>Coalition<select id=base><option>Broad appeal</option><option>Large counties</option><option>Small counties</option></select></label></div>
 <select id=ideology hidden><option></option><option selected></option></select>
 <h3 id=laneTitle>Political lane</h3><div id=laneCards class="moneyOptions laneCards" role=group aria-labelledby=laneTitle></div>
 <p id=typeHelp role=status></p></section>${issueCards()}</div>
 <div id=moneyPage hidden>${moneyPage()}</div>
 <div id=brandPage class=paper hidden>${goalField()}${brandFields()}</div>
 <div id=reviewPage class=paper hidden><div id=mayorSummary hidden></div><div id=reviewBody></div></div>
 <section id=assessment hidden></section>
 <div id=rulesPage hidden>${fieldSetup()}${scenarioForm()}</div>
 <div class=launch><div class=launchText><b id=launchSummary></b><p id=launchHint class=launchHint></p></div><button id=setupBack onclick="setupPage(setupStep-1)">← Back</button><button type=button id=quickReview hidden onclick="setupPage(6)">Quick review →</button><button class=gold id=announce onclick="setupNext()">Launch campaign →</button></div></div></section>`;
  clearToast(true);
  visitedSteps = new Set([0]);
  $("#setupForm").onchange = (event) => {
    const el=event.target;
    if(el.dataset.detail) roleDraft[el.dataset.detail]=el.selectedIndex;
    previewCandidate();
  };
  $("#who").oninput = previewCandidate;
  $("#gender").onchange = $("#orientation").onchange = changeGender;
  $("#familyForm").oninput = familyInput;
  drawFamilyForm();
  $("#brandPage").oninput = e=>{if(e.target.tagName==="INPUT") previewCandidate();};
  platformOptions();
  towns();
  perk();
  route(0);
  settingsReturn = setupStep = 0;
  setupPage(settings ? 7 : 0);
}
function focusResume() {
  setupPage(2);
  const el = $("#resumeCards");
  if (!el) return;
  el.scrollIntoView({ behavior: "smooth", block: "start" });
  $(".pathCard").focus({ preventScroll: true });
  el.classList.remove("pulseSelect");
  void el.offsetWidth;
  el.classList.add("pulseSelect");
}
function focusCounty() {
  const el = $("#countySelect");
  if (!el) return;
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  el.focus();
  el.classList.remove("pulseSelect");
  void el.offsetWidth;
  el.classList.add("pulseSelect");
}
function randomHometown() {
  const i = Math.floor(Math.random() * states.length);
  $("#origin").value = String(i);
  towns();
  $("#town").value = String(Math.floor(Math.random() * states[i].cs.length));
  previewCandidate();
}
function towns() {
  let dc = states[$("#origin").value].code === "DC";
  $("#office").options[0].textContent =
    (dc ? "Mayor" : "Governor") +
    " · +" +
    money(scaleCash(1000, runYear())) +
    " and stronger home support";
  $("#office").options[1].disabled = dc;
  if (dc) $("#office").selectedIndex = 0;
  syncBranchCards(dc);
  $("#town").innerHTML = states[$("#origin").value].cs
    .map((c, i) => ({ name: c.name, i }))
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((c) => `<option value="${c.i}">${c.name}</option>`)
    .join("");
}
function perk() {
  const i = $("#background").selectedIndex,
    yr = runYear();
  $("#perk").textContent = [
    "Field offices mobilize 11% instead of 8%.",
    "Start the presidential race with an extra " + money(scaleCash(1200, yr)) + ".",
    "Fundraising calls bring in " + money(scaleCash(850, yr)) + " instead of " + money(scaleCash(600, yr)) + " in primaries.",
    "Rallies cost " + money(scaleCash(50, yr)) + " instead of " + money(scaleCash(100, yr)) + " in primaries.",
  ][i];
}
function route(i) {
  document
    .querySelectorAll(".routes button")
    .forEach((b, j) => b.classList.toggle("active", i === j));
  $("#branch").hidden = !i;
  previewCandidate();
}
function launch(confirmed = false) {
  let career = +!$("#branch").hidden;
  if (!$("#age").checkValidity()) return setupPage(2);
  if (!career && $("#resume").value === "") return;
  const plan=launchPlan();
  if (!confirmed) {
    const lowMayor = localProfile(plan) && mayorTier(plan.mayor.population)[1]<.5;
    const notes = [];
    if (lowMayor) {
      const impossible=plan.mayor.population<25000;
      notes.push(`<p><b>${mayorTitle(plan.mayor)}</b> · ${impossible
        ? "A first-run presidential win is impossible."
        : "Your national profile is very low. You start with "+pct(mayorTier(plan.mayor.population)[1])+" of normal support outside your state."}</p>`);
    }
    if (g.people) notes.push("<p>Launching a new campaign will replace your current saved campaign. Use Save slots if you want to keep it.</p>");
    if (notes.length) {
      return confirmAction(
        lowMayor ? "Confirm campaign launch" : "Replace saved campaign?",
        notes.join(""),
        lowMayor ? "Run anyway" : "Replace & launch",
        () => launch(true),
        lowMayor ? "Return to career" : "Cancel",
        lowMayor ? () => setupPage(2) : null,
      );
    }
  }
  const choices = draftChoices(confirmed);
  openingQuote(() => startWithMidterm(...choices));
}
function draftChoices(quick=false) {
  const career=+!$("#branch").hidden;
  return [
    $("#party").selectedIndex,
    $("#base").selectedIndex,
    $("#background").selectedIndex,
    +$("#origin").value,
    +$("#town").value,
    career,
    $("#standing").selectedIndex,
    campaignTypes[$("#party").selectedIndex][$("#ideology").selectedIndex][1],
    !!career && $("#office").selectedIndex === 1,
    {
      ...configuration(),
      seed:draftSeed, goal:quick?0:$("#ambition").selectedIndex, dossier:quick?null:dossierData(), person:quick?null:personData(),
      challenge: $("#challenge").selectedIndex,
      archetype: $("#ideology").selectedIndex,
      launchPlan: launchPlan(),
    },
  ];
}
function profile() {
  let s = states[g.origin ?? 15],
    b = backgrounds[g.bg ?? 0];
  modal(
    g.name,
    `${playerPortrait()}<h3>${["High school","Trade school","College","Graduate school","Law school"][g.education] || "Career record"} · ${b[0]}</h3>${g.announcement ? "<p>" + g.announcement + "</p>" : ""}${publicBio(g.dossier)}${homeLife()}${g.dossier?campaignArt(g.name,g.look,currentAge(),g.dossier.brand,g.year-(g.stage===1?8:g.stage===2?4:0),g.stage===1?g.localOffice:g.stage===2?(g.origin===8?"Mayor":g.senate?"U.S. Senate":"Governor"):"President"):""}${biography()}${careerRecord()}${moneyRecord()}${signatureNote()}<h3>${b[0]} · ${g.p ? "Republican" : "Democratic"}</h3><p>${s.cs[g.town ?? 0].name}, ${s.name} · ${["Broad appeal", "Large counties", "Small counties"][g.style]}</p><p>${b[1]}</p><h3>${standings[g.standing ?? 1][0]} · ${archetype()[0]}</h3><p>${standings[g.standing ?? 1][3]} The polling adjustment fades over six primary rounds. Winning a majority of scheduled contests gives a dark horse +3 momentum. Losing a majority costs a frontrunner 3 during these rounds.</p><p>${typeNote(archetype())}</p>${(g.history || []).map((h) => "<p>" + h + "</p>").join("")}${g.stage ? "<p>Win both offices to unlock the presidential race.</p>" : "<p>Presidential home-state bonus +" + (g.careerBonus ? (g.senate ? "3" : "5.5") : g.origin != null ? "2" : "0") + " points. Home county adds another 6 points before vote adjustments.</p>"}`,
  );
}
const tactics = [
  "Knock on doors",
  "Meet business leaders",
  "Build a volunteer network",
  "Hold a town hall",
  "Debate your opponent",
  "Seek a union endorsement",
  "Tour rural communities",
  "Run urban radio ads",
];
function career(preview=false) {
  let s = states[g.origin],
    c = s.cs[g.town],
    local = g.stage === 1,
    limit = local ? (g.localOffice === "State legislature" ? 5 : 4) : 6,
    office = local
      ? g.localOffice
      : g.origin === 8
        ? "Mayor"
        : g.senate
          ? "U.S. Senate"
          : "Governor",
    year = g.year - g.age + currentAge();
  let bonus = (i) =>
    [local ? 2.8 : 1.1, 1.9, 2, 2.2, 3, 1.8, 2, 2][i] + (i === g.bg ? 2 : 0);
  let rows = s.cs.map((x) => {
    let urban = Math.log10(x.n + 1) - 4,
      party = (g.p ? 1 - x.d : x.d) - 0.5;
    let q =
      alignment(x) * 0.4 +
      lean(party + 0.5) * 0.4 +
      (local
        ? g.localOffice === "State legislature"
          ? 0.402
          : 0.424
        : 0.398) +
      party * (local ? 0.06 : 0.12) +
      [0, 0.011, -0.011][g.style] * urban +
      (!local && x === c ? 0.04 : 0);
    for (let i of g.moves)
      q +=
        (bonus(i) +
          (i === 6 ? -urban : i === 7 ? urban : i === 5 ? party * 4 : 0)) /
        100;
    return { q, n: x.n };
  });
  let q = local
    ? rows[g.town].q
    : sum(rows, (r) => r.q * r.n) / sum(rows, (r) => r.n);
  if(preview)return q;
  let remaining = limit - g.moves.length;
  $("main").innerHTML =
    `<section class=career><div class="hero row"><div>${playerPortrait()}<div class=label>★ ${year} · Age ${currentAge()} · Step ${g.stage} of 3</div><h1>${office} campaign</h1><button class=link onclick="profile()">${g.name} · ${backgrounds[g.bg][0]} →</button></div><button class=gold id=vote ${remaining ? "disabled" : ""}>Election night →</button></div>
 <section class=grid><article><div class="pad row"><h2>${local ? c.name + ", " + s.code : s.name}</h2><b>${pct(q)} support</b></div><div class=map><svg id=region>${s.cs.map((x, i) => `<path d="${x.path}" fill="${local && x !== c ? "#dae2e4" : shade(rows[i].q)}" stroke="white" vector-effect="non-scaling-stroke"><title>${x.name} · ${pct(rows[i].q)}</title></path>`).join("")}<path d="${c.path}" fill="none" stroke="#172c3b" stroke-width="2" vector-effect="non-scaling-stroke"/></svg></div>
 <div class=pad><h2>Road to the White House</h2><p>${local ? "Win a seat in your home community to advance." : "Your local record gives you four extra points in your home county. Win statewide to unlock your presidential launch bonus."}</p><hr><p>Win more than 50% of the vote. Election night can shift support by up to three points in either direction.</p></div></article>
 <article class=pad><div class=row><h2>Campaign plan</h2><span class=badge>${remaining} moves left</span></div><p>${remaining ? "Choose a tactic each turn." : "Your campaign is ready. Select Election night."}</p><div class=actions>${tactics.map((t, i) => `<button onclick="g.moves.push(${i});render()" ${!remaining || g.moves.includes(i) ? "disabled" : ""}><div>${t}<p>${g.moves.includes(i) ? "Completed" : i === g.bg ? "Background bonus included" : i === 6 ? "Stronger in small counties" : i === 7 ? "Stronger in large counties" : i === 5 ? "Stronger on friendly turf" : "All voters"}</p></div><b>+${bonus(i).toFixed(1)}${i >= 5 ? "*" : ""}</b></button>`).join("")}</div><p>* Base points vary by county.</p></article></section></section>`;
  let svg = $("#region"),
    { x, y, width: w, height: h } = svg.getBBox();
  svg.setAttribute(
    "viewBox",
    [x - w * 0.05, y - h * 0.05, w * 1.1, h * 1.1].join(" "),
  );
  $("#vote").onclick = () => {
    let share = q + (Math.random() - 0.5) * 0.06,
      win = share > 0.5;
    g.moves = [];
    if (!win) g.history.push(year+" · Lost "+office+" with "+pct(share));
    if (win) {
      g.history.push(year + " · " + office + " won with " + pct(share));
      g.stage = local ? 2 : 0;
      if (local && g.localOffice === "State legislature") g.cash += scaleCash(300);
      if (!local) {
        award("climb");
        g.cash += scaleCash(g.senate ? 500 : 1000);
        if (g.senate) g.m = 4;
        announceRun();
        stateIndex = codes.indexOf(rounds[g.t]?.[0] || "PA");
        zoom = false;
        county = -1;
      }
    }
    render();
    if (g.opening) return beginRunup();
    modal(
      office + (win ? " victory" : " defeat"),
      "<p>You received " +
        pct(share) +
        " of the vote. " +
        (win
          ? local
            ? "Your next race covers your entire home jurisdiction."
            : g.senate
              ? "Senate victory earns " + money(scaleCash(500)) + ", +4 momentum and +3 points at home."
              : "You enter the presidential primaries with an extra " + money(scaleCash(1000)) + " and +5.5 points at home."
          : "Try another campaign plan for this office.") +
        '</p><button class=gold onclick="dialog.close()">' +
        (win ? "Continue" : "Try again") +
        "</button>",
    );
  };
}
const clamp = (x, l = 0, h = 1) => Math.max(l, Math.min(h, x));
const issues = [
  "Taxes|Raise top rates|Cut taxes",
  "Health|Public coverage|Private plans",
  "Immigration|Legalization|Enforcement",
  "Abortion|Protect access|Restrict access",
  "Guns|Regulation|Gun rights",
  "Climate|Clean energy|Expand drilling",
  "Foreign policy|Restraint|Intervention",
  "Trade|Free trade|Tariffs",
  "Justice|Rehabilitation|Longer sentences",
  "Institutions|Reform|Continuity",
].map((x) => x.split("|"));
const palette = [
  "#13877f",
  "#dc8056",
  "#6967b8",
  "#b79a36",
  "#508ac2",
  "#bd6287",
  "#87968a",
];
const join = (a) => a.join("");
const button = (t, fn, d = false) =>
  `<button ${d ? "disabled" : ""} onclick="${fn.replaceAll('"', "&quot;")}">${t}</button>`;
const clean = (id, fallback) =>
  $(id)
    .value.replace(/[^a-zA-Z0-9 .'’-]/g, "")
    .trim() || fallback;
function scenarioForm() {
  return `<div class="options worldForm"><label>World model<select id=worldType onchange="describeWorld()"><option>2024 baseline</option><option>Remixed coalitions</option><option>Rebuilt America</option></select></label><label>World seed<input id=worldSeed type=number value="${Math.floor(Math.random() * 999999) + 1}"></label><p id=worldHelp>Keep 2024 county returns and electoral votes. The 2028 scenario starts with a December 2026 officeholder snapshot. All outcomes are simulated.</p></div><div class=options><label>Scenario<select id=era><option>2028</option>${historicalOn ? "<option>2008 · Recession</option><option>2016 · Trade backlash</option>" : ""}<option>2032 · Green transition</option></select></label></div>
${expandedForm()}<details><summary>Sandbox rules</summary><div class=options>
<label>Delegate rules<select id=rules><option>Party rules</option><option>Proportional</option><option>Winner takes all</option><option>Ranked choice</option><option>Districts & filing deadlines</option></select></label>
<label>General election<select id=third><option>Two parties</option><option>Independent challenge</option><option>Ranked choice runoff</option></select></label>
<label>Party label<input id=partyLabel maxlength=22 placeholder="Use party default"></label>
<label>Primary calendar<select id=calendarMode><option>Auto · 2028 party calendars</option><option>Shuffled by seed</option><option>Classic · Iowa first</option><option>Regional sweep</option><option>National primary</option></select></label>
<label>State formats<select id=stateRules><option>U.S. inspired</option><option>Randomized by seed</option><option>All open primaries</option><option>All closed caucuses</option></select></label>
<label>Play mode<select id=watch><option>Manage campaign</option><option>Observe AI</option></select></label>
</div><p>Alternate years use fictional conditions and modern boundaries. Custom labels retain the selected party’s voter base.</p></details>`;
}
function planks(values) {
  return (
    "<div class=options>" +
    join(
      issues.map(
        ([title, l, r], i) =>
          `<label>${title}<select class=plank>${[l, "Balanced", r].map((v, k) => `<option ${values[i] === k - 1 ? "selected" : ""}>${v}</option>`).join("")}</select></label>`,
      ),
    ) +
    "</div>"
  );
}
const positions = () =>
  Array.from(document.querySelectorAll(".plank"), (e) => e.selectedIndex - 1);
function describeWorld() {
  $("#worldHelp").textContent = [
    "Keep 2024 county returns and electoral votes. The 2028 scenario starts with a December 2026 officeholder snapshot. All outcomes are simulated.",
    "Keep populations in place. Remix voting coalitions and shuffle the primary calendar.",
    "Relocate county populations, including major cities. Shuffle coalitions, primary dates and electoral votes.",
  ][$("#worldType").selectedIndex];
}
function configuration() {
  return {
    ...configureMore(),
    calendarMode: $("#calendarMode").selectedIndex,
    stateRules: $("#stateRules").selectedIndex,
    world: $("#worldType").selectedIndex,
    worldSeed: Math.trunc(+$("#worldSeed").value) || 1,
    name: clean("#who", "Alex Carter"),
    year: parseInt($("#era").value),
    look: appearance(),
    education: $("#education").selectedIndex,
    firstAge: +$("#age").value,
    age: $("#branch").hidden ? Math.max(35,+$("#age").value,careerAge(careerPath)) : Math.max(35,+$("#age").value+8),
    localOffice: $("#local").value,
    rules: $("#rules").selectedIndex,
    third: $("#third").selectedIndex,
    watch: !!$("#watch").selectedIndex,
    partyLabel: clean("#partyLabel", $("#party").value),
    platform: setupPlatform(),
    signatures: issuePicks.map((x) => ({ ...x })),
  };
}
function universe(config) {
  Object.assign(g, {
    world: 0,
    worldSeed: 1,
    name: "Alex Carter",
    year: 2028,
    age: 46,
    partyLabel: g.p ? "Republican" : "Democratic",
    localOffice: "Local council",
    rules: 0,
    third: 0,
    platform: issues.map(() => 0),
    news: [],
    staff: [],
    fatigue: 0,
    tailwind: 0,
    terms: 0,
    careerBonus: !!g.stage,
    rival: "Jordan Reed",
    archive: [],
    ...config,
  });
  const playerLast = ((g.name || "").split(/\s+/).pop() || "").toLowerCase();
  g.people = [
    "Morgan Ellis",
    "Sam Rivera",
    playerLast === "brooks" ? "Dana Cole" : "Dana Brooks",
    "Robin Patel",
    "Lee Walker",
    "Chris Bell",
  ].map((name, i) => ({
    name,
    job: [
      "Governor",
      "Senator",
      "Entrepreneur",
      "Representative",
      "Mayor",
      "Governor",
    ][i],
    age: 44 + i * 4,
    home: ["CA", "TX", "FL", "NY", "IL", "OH"][i],
    ideology: i % 3,
    ambition: 4 + i,
    relation: 0,
    active: i !== 5,
    power: [1.28, 1.15, 1, 0.86, 0.74, 1][i],
    record: [],
  }));
}
// National average and spread of weekly worship across counties, weighted by voters.
const worshipScale = [0.2428, 0.0681];
let censusRow = 0;
states.forEach((s, i) =>
  s.cs.forEach((c, j) => {
    let [degree, older, median, jobless, density] = census[censusRow++];
    let u = clamp(Math.log10(density + 1) / 4),
      education = degree / 100,
      senior = older / 100,
      income = median / 1000,
      unemployment = jobless / 100;
    const [black, hispanic, asian, young, smallbiz, groups] = blocCounties[i][j],
      [worship, evangelical, jewish, lgbt, catholic, union] = blocStateData[i];
    // The state's weekly worship rate, adjusted by how many religious organizations the county has.
    const weekly = clamp((worship / 100) * Math.sqrt(groups / 100));
    c.demo = {
      u,
      education,
      senior,
      worship: weekly,
      black: black / 100,
      hispanic: hispanic / 100,
      asian: asian / 100,
      young: young / 100,
      smallbiz,
      evangelical: evangelical / 100,
      jewish: jewish / 100,
      lgbt: lgbt / 100,
      catholic: catholic / 100,
      union: union / 100,
      income,
      unemployment,
      turnout: 0.52 + education * 0.31 + senior * 0.29,
    };
    // Faith is worship on the scale the voter rules were tuned to.
    const faith = (c.demo.faith = clamp(0.394 + ((weekly - worshipScale[0]) / worshipScale[1]) * 0.092));
    c.preferences = [
      income / 60 - 1 - unemployment * 3,
      0.34 - senior * 2,
      1 - 2 * u,
      faith * 2 - 0.85,
      0.9 - u * 2,
      0.7 - education * 2,
      senior * 3 - 0.5,
      0.7 - u * 1.5,
      0.55 - u,
      education - 0.3,
    ];
  }),
);
function alignment(c, sigSet, year2008) {
  return (
    g.platform.reduce(
      (a, v, i) =>
        a +
        ((sigSet ? sigSet[i] : signatureOn(i)) ? 0 : v) *
          c.preferences[i] *
          ((g.year === 2016 && i === 7) ||
          (g.year === 2032 && i === 5) ||
          (g.year === 2008 && i === 0)
            ? 0.014
            : 0.004),
      0,
    ) +
    signatureSupport(c) +
    (year2008 ?? (g.year === 2008 ? (g.p ? -0.018 : 0.018) : 0))
  );
}
function demographics() {
  let s = states[stateIndex],
    x = s.cs[county],
    list = x ? [x] : s.cs,
    avg = (k) => sum(list, (c) => c.n * c.demo[k]) / sum(list, (c) => c.n),
    u = avg("u");
  const profileBits = [
    "Population " + fmt(sum(list, (c) => c.pop)),
    x ? x.city || x.zone : "",
    "Voter profile",
    u > 0.72 ? "Urban" : u > 0.48 ? "Suburban" : u > 0.24 ? "Exurban" : "Rural",
    x ? "Market " + x.zone : "State average",
  ].filter(Boolean);
  modal(
    (x?.name || s.name) + " electorate",
    `<p>${profileBits.join(" · ")}</p>${Object.entries(
      {
        College: "education",
        "Age 65+": "senior",
        "Age 18–29": "young",
        "Weekly worship": "worship",
        Black: "black",
        Hispanic: "hispanic",
        "Asian American": "asian",
        Unemployment: "unemployment",
        Turnout: "turnout",
      },
    )
      .map(([l, k]) => `<div class="row line">${l}<b>${pct(avg(k))}</b></div>`)
      .join(
        "",
      )}<p>Household income $${fmt(avg("income") * 1000)} · Baseline Democratic share ${pct(sum(list, (c) => c.n * c.d) / sum(list, (c) => c.n))}</p><p><a href="https://www.openintro.org/data/index.php?data=county_complete">OpenIntro</a> · 2019 bachelor’s degrees, seniors, median household income and unemployment. Density uses 2010 figures. State summaries weight counties by 2024 votes. Race, ethnicity and age 18–29 are Census Bureau estimates for adults in 2020. Weekly worship is <a href="https://www.pewresearch.org/religious-landscape-study/">Pew Research Center’s</a> 2023–24 state figure, adjusted by each county’s number of religious organizations. Turnout and issue preferences are simulated. Platform impact ${((100 * sum(list, (c) => c.n * alignment(c))) / sum(list, (c) => c.n)).toFixed(2)} points including scenario effects.</p>`,
  );
}
const names = () =>
  general()
    ? g.role === 3
      ? [g.name, g.rival, g.p ? "Republican nominee" : "Democratic nominee"]
      : [g.name, g.rival, ...(g.third ? ["Taylor Park"] : [])]
    : [g.name, ...g.people.map((x) => x.name)];
const leaderIndex = (v) => v.indexOf(Math.max(...v));
const margin = (r) => r.y - Math.max(...r.v.slice(1));
const mapShare = (r) => 0.5 + margin(r) / (2 * (r.n || 1));
const score = () =>
  sum(Object.values(general() ? g.final : g.primary), (r) => r.won);
// Split tied awards evenly. A seeded draw assigns any indivisible remainder.
function splitLeaders(n, votes, salt) {
  const high = Math.max(...votes);
  const tied = votes.flatMap((v, i) => (v === high ? [i] : []));
  const awards = votes.map((v) =>
    v === high ? Math.floor(n / tied.length) : 0,
  );
  const start = Math.floor((noise(salt) + 0.5) * tied.length) % tied.length;
  for (let i = 0; i < n % tied.length; i++)
    awards[tied[(start + i) % tied.length]]++;
  return awards;
}
function seededLeader(votes, salt) {
  const high = Math.max(...votes);
  const tied = votes.flatMap((v, i) => (v === high ? [i] : []));
  if (tied.length <= 1) return tied[0] ?? 0;
  return tied[Math.floor((noise(salt) + 0.5) * tied.length) % tied.length];
}
function primaryWinner(result) {
  const votes = g.rules === 3 ? result.a : result.v;
  const first = leaderIndex(votes);
  if (g.rules !== 3 && votes.lastIndexOf(votes[first]) !== first) return -1;
  return first;
}
function allocation(s, v, order) {
  const salt = codes.indexOf(s.code);
  if (general() && g.settings[7] === 2) return proportional(s.ev, v, 0, salt);
  let n = general() ? s.ev : s.del,
    a = v.map(() => 0),
    winner = seededLeader(v, salt + 409);
  let ranked = general() ? g.third === 2 : g.rules === 3;
  if (ranked) {
    let remaining = v.map((x, i) => i).filter((i) => v[i]),
      counts = v.slice(),
      round = 0;
    const rankTie = (i, j) =>
      noise(salt * 31 + round * 17 + i) - noise(salt * 31 + round * 17 + j);
    while (remaining.length > 2) {
      remaining.sort((i, j) => counts[i] - counts[j] || rankTie(i, j));
      let k = remaining.shift(),
        weight = (i) =>
          general()
            ? i === 0
              ? g.p
                ? 0.43
                : 0.57
              : g.p
                ? 0.57
                : 0.43
            : 1 /
              (1 +
                Math.abs(
                  (g.people[k - 1]?.ideology ?? g.ideology) -
                    (g.people[i - 1]?.ideology ?? g.ideology),
                ));
      let total = sum(remaining, weight);
      for (let i of remaining) counts[i] += (counts[k] * weight(i)) / total;
      counts[k] = 0;
      order?.unshift(k);
      round++;
    }
    remaining.sort((i, j) => counts[j] - counts[i] || rankTie(j, i));
    order?.unshift(...remaining);
    winner = remaining[0] ?? winner;
  }
  if (
    !general() &&
    !g.rules &&
    broadWinner(s) &&
    v[winner] >= sum(v, (x) => x) * sweepShare()
  )
    return splitLeaders(n, v, salt);
  if (general() || ranked || g.rules === 2) a[winner] = n;
  else {
    const thresholdRatio = g.rules === 1 ? 0 : g.p && g.season ? 0.2 : 0.15;
    return proportional(n, v, thresholdRatio, salt);
  }
  return a;
}
function tally(rows, s) {
  const order = !general() && g.rules === 3 ? [] : null;
  let v = rows[0].v.map((_, i) => sum(rows, (r) => r.v[i])),
    n = sum(v, (x) => x),
    a = n
      ? !general() && districtRace(s)
        ? districtSeats(s, rows, v)
        : allocation(s, v, order)
      : v;
  return { rows, v, n, y: v[0], q: v[0] / (n || 1), a, won: a[0], ...(order && { order }) };
}
function poll(s, resolve = false) {
  let locked = (general() ? g.final : g.primary)[s.code];
  if (locked) return locked;
  const effects = campaignEffects(),
    st = stateEffects(s, effects),
    gen = effects.gen,
    laneFit = gen || g.scenario ? null : laneFactors(st.idx),
    reach = st.isOrigin ? 1 : effects.reach,
    isCaucus = !gen && st.caucusMult === 2,
    roundIdx = !gen && g.rules === 4 ? rounds.findIndex((l) => l.includes(s.code)) : -1,
    missedFiling = !gen && g.rules === 4 && resolve && !g.filed?.[roundIdx];
  let shift = resolve
    ? noise(g.t * 67 + st.idx) * 0.05 * (0.5 + 0.5 * g.settings[5]) + (gen ? lateBreak() : 0)
    : 0;
  let rows = s.cs.map((c, i) => {
    let raw = model(s, c, effects, st),
      n = Math.round(raw.n),
      countyNoise = resolve ? noise(i * 27 + g.t) * 0.04 : 0,
      q = raw.y / raw.n + shift + countyNoise,
      v;
    if (gen) {
      let third = g.third
        ? Math.round(n * (0.06 + 0.12 * c.demo.u + 0.04 * noise(i)))
        : 0;
      let y = Math.round(clamp(q, 0.01, 0.99) * (n - third));
      y = Math.round(y * reach);
      v = [y, n - third - y, third].slice(0, g.third ? 3 : 2);
      if (g.role === 3) {
        let ind = Math.round(
          n *
            clamp(
              0.31 +
                (0.5 - Math.abs(c.d - 0.5)) * 0.08 +
                (q - (g.p ? 1 - c.d - 0.015 : c.d + 0.015)) +
                0.08 * noise(i),
              0.02,
              0.93,
            ),
        );
        ind = Math.round(ind * reach);
        let major = Math.round((n - ind) * (g.p ? c.d : 1 - c.d));
        v = [ind, major, n - ind - major];
      }
    } else {
      let weights = g.people.map((p, k) =>
        p.active
          ? p.power * (laneFit?.[k+1] ?? 1) *
            (1 +
              (p.home === s.code ? 0.85 : 0) +
              0.32 * noise(k * 73 + i + s.ev) +
              (p.ideology - 1) * (c.d - 0.5) * (g.p ? -1 : 1) +
              rivalPush(p, s.code))
          : 0,
      );
      let total = sum(weights, (x) => x),
        base = (laneFit?.[0] ?? 1) / ((laneFit?.[0] ?? 1) + total);
      // Apply field-office extra votes strictly to the player rather than leaking them to rivals.
      let bn = Math.max(1, Math.round(raw.baseN)),
        ex = Math.round(raw.extra),
        baseQ = raw.baseShare + shift + countyNoise;
      let baseY = Math.round(bn * clamp(base + (baseQ - 0.49) * 0.85, 0.02, 0.97));
      if (reach < 1) {
        // Convert unrecognized supporters to rival votes without changing turnout.
        baseY = Math.round((baseY + ex) * reach);
        bn += ex;
        ex = 0;
      }
      v = [baseY, ...weights.map((w) => Math.floor(((bn - baseY) * w) / total))];
      v[leaderIndex(weights) + 1] += bn - sum(v, (x) => x);
      v[0] += ex;
      n = bn + ex;
      if (g.rules === 4) {
        if (missedFiling) {
          v[leaderIndex(weights) + 1] += v[0];
          v[0] = 0;
        }
        if (isCaucus) realign(v);
      }
    }
    return { v, n, y: v[0], q: v[0] / n };
  });
  return tally(rows, s);
}
function shares(r, live = false) {
  // In a live poll, rivals who quit are gone and everyone is listed by share.
  if (live && !general()) {
    const v = r.v.map((x, i) => (!i || g.people[i - 1]?.active ? x : 0));
    r = { ...r, v, n: sum(v, (x) => x) || r.n };
  }
  const color = (i) => (g.night != null ? nightSide(i)[2] : palette[i]);
  const order = r.v.map((_, i) => i).sort((a, b) => (live ? r.v[b] - r.v[a] : a - b));
  return (
    "<div class=bar>" +
    join(
      r.v.map(
        (v, i) =>
          `<div style="background:${color(i)};width:${pct(v / (r.n || 1))}"></div>`,
      ),
    ) +
    "</div>" +
    join(
      order.map((i) => {
        const n = names()[i];
        if (!r.v[i]) return "";
        const share = pct(r.v[i] / r.n);
        const rival = live && !general() && i && g.people[i-1];
        const face = rival ? `<button class=pollFace onclick="field()" aria-label="View rivals including ${n}">${portrait(n,rival.age)}</button>` : "";
        return `<div class="row line${i === 0 ? " selfPoll" : ""}"><span><i class=dot style="background:${color(i)}"></i>${face}${n}${rival && !g.scenario ? `<small class=trailName>${pressName(rival)}</small>` : ""}${i === 0 ? ' <small class=youTag>(You)</small>' : ""}</span><b>${share}</b></div>`;
      }),
    )
  );
}
const counties = states.flatMap((s) => s.cs);
const original = counties.map((c, i) => ({
  n: c.n,
  d: c.d,
  pop: geography[i][0],
  city: geography[i][1],
  zone: geography[i][2],
  demo: c.demo,
  preferences: c.preferences,
  source: i,
}));
function world() {
  issueSpread = null;
  initMore();
  setCalendar();
  let seed = g.worldSeed || 1,
    random = () =>
      (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  let offset = 0;
  states.forEach(
    (s) => (s.referencePop = sum(s.cs, () => geography[offset++][0])),
  );
  let order = original.slice();
  if (g.world === 2)
    for (let i = order.length - 1; i > 0; i--) {
      let j = Math.floor(random() * (i + 1));
      [order[j], order[i]] = [order[i], order[j]];
    }
  seed = g.worldSeed || 1;
  random();
  let coefficients = Array.from({ length: 5 }, () => random() * 0.65 - 0.325);
  g.coalition = coefficients;
  counties.forEach((c, i) => {
    let x = order[i],
      d = x.demo;
    Object.assign(c, x);
    const code = codes[+c.id.split("-")[0]];
    c.tv =
      sharedTV.find(([label, areas]) =>
        areas[code]?.split("|").includes(c.name),
      )?.[0] || code + " · " + original[i].zone;
    c.marketId = Array.from(c.tv).reduce(
      (n, x) => (31 * n + x.charCodeAt(0)) >>> 0,
      0,
    );
    applyBaseline(c, +c.id.split("-")[0]);
    if (g.world)
      c.d = clamp(
        0.5 +
          (c.d - 0.5) * 0.42 +
          [
            d.u - 0.4,
            (d.education - 0.3) * 2,
            (d.senior - 0.2) * 4,
            (d.faith - 0.45) * 2,
            (d.income - 60) / 65,
          ].reduce((v, k, j) => v + k * coefficients[j], 0),
        0.05,
        0.95,
      );
  });
  states.forEach((s, i) => {
    s.ev = g.world === 2 ? 3 : votes[i];
    s.pop = sum(s.cs, (c) => c.pop);
  });
  updateCensus();
  seedOffices();
  reconcileHouse();
  laneCache.delete(g);
  if (!g.delegateCounts) {
    if (Object.keys(g.primary || {}).length) {
      g.legacyPool = true;
      g.delegateCounts = states.map((s) => s.ev * 7);
    } else {
      const blue = states.map((s) => sum(s.cs, (c) => c.n * c.d)),
        total = sum(blue, (x) => x);
      const weights = states.map((s, i) => {
        if (!g.p) return s.ev / 538 + blue[i] / total;
        if (s.code === "DC") return 19;
        const wins = g.offices[i].filter(
          (o) => o.party === "R" && ["Governor", "Senator"].includes(o.role),
        ).length;
        return (
          10 +
          3 * (s.ev - 2) +
          wins +
          (blue[i] < sum(s.cs, (c) => c.n) / 2 ? 4 + 0.6 * s.ev : 0)
        );
      });
      g.delegateCounts = proportional(g.p ? 2401 : 3766, weights);
    }
  }
  states.forEach((s, i) => (s.del = g.delegateCounts[i]));
}
function format(s) {
  let inList = (list) => list.split(" ").includes(s.code);
  let caucus = g.p ? inList("IA NV MO ND ID HI WY") : inList("WY ID ND");
  let access = inList("AL AR GA IL IN MI MN MS MO MT ND OH SC TN TX VA VT WI")
    ? "Open"
    : inList("DE FL KY MD NV NY OR PA WY DC")
      ? "Closed"
      : "Mixed";
  if (g.p && inList("CA ID OK SD UT")) access = "Closed";
  if (g.p && inList("WA HI")) access = "Open";
  let roll = Math.abs(Math.sin(g.worldSeed * 71 + states.indexOf(s) * 131));
  if (g.stateRules === 1) {
    access = ["Open", "Mixed", "Closed"][Math.floor(roll * 11) % 3];
    caucus = roll < 0.23;
  }
  if (g.stateRules === 2) {
    access = "Open";
    caucus = false;
  }
  if (g.stateRules === 3) {
    access = "Closed";
    caucus = true;
  }
  let wta = !g.rules && broadWinner(s);
  return {
    caucus,
    access,
    rule: [
      districtRace(s) ? (g.p ? "District winners + statewide winner" : "District & statewide · 15%") : wta ? (g.season ? "Winner takes all at 50% · ties split" : "Winner takes all") : g.p && g.season ? "20% threshold" : "15% threshold",
      "Proportional",
      "Winner takes all",
      "Ranked runoff",
      "District allocation",
    ][g.rules],
    rate:
      (caucus ? 0.52 : 1) *
      (access === "Open" ? 1.18 : access === "Closed" ? 0.87 : 1),
  };
}
function atlas() {
  let s = states[stateIndex],
    f = format(s);
  modal(
    "United States · Seed " + g.worldSeed,
    `<p>${[[2008,2016].includes(g.startYear)?g.startYear+" baseline":"2024 baseline", "Remixed coalitions", "Rebuilt America"][g.world]} · ${g.partyLabel} · ${s.name}</p>
 <div class=tools>${[3, 4, 5, 2].map((v, i) => button(["Population", "Formats", "EV", "Party vote"][i], "dialog.close();layer=" + v + ";home()")).join("")}</div>
 <p>${fmt(s.pop)} people · ${s.ev} EV (${s.ev - votes[stateIndex] >= 0 ? "+" : ""}${s.ev - votes[stateIndex]} vs. current map) · ${s.del} delegates</p>
 <h3>${f.access} ${f.caucus ? "caucus" : "primary"} · ${f.rule}</h3><p>Open contests add 18% turnout. Closed contests reduce it by 13%. Mixed contests use the base. Caucuses draw 52% of that pool and double field organizing. Open allows voters from outside the party. Closed models party members only. Mixed approximates unaffiliated access. A caucus models a smaller organizing meeting. A primary models a ballot election. These are simplified game rules inspired by U.S. contests. Ranked transfers are estimated by ideology.</p>
 ${g.world ? "<h3>Coalition shifts</h3><p>Democratic lean per normalized group unit. Negative numbers favor Republicans.</p>" + join(["Urban", "College", "Older", "Religious", "Higher income"].map((v, i) => '<div class="row line">' + v + "<b>" + (100 * g.coalition[i]).toFixed(1) + " pts</b></div>")) : ""}
 <p>County vote weights from 2024 and 2019 populations from <a href="https://github.com/OpportunityInsights/EconomicTracker">Opportunity Insights</a>. Rebuilt America moves whole county populations, then reapportions 435 House seats by equal proportions. City labels refer to population origins.</p>
 <h3>Find a city or county</h3><input id=citySearch maxlength=50 placeholder="Try Chicago" oninput="locateCity(this.value)"><div id=matches></div><h3>Largest population centers</h3>${join(
   counties
     .slice()
     .sort((a, b) => b.pop - a.pop)
     .slice(0, 15)
     .map((c) => {
       let [i, j] = c.id.split("-");
       return button(
         (c.city || c.zone) +
           " → " +
           c.name +
           ", " +
           codes[i] +
           " · " +
           fmt(c.pop),
         "dialog.close();choose(" + i + "," + j + ")",
       );
     }),
 )}
 <h3>Contest directory</h3>${join(
   states.map((x, i) => {
     let y = format(x);
     return button(
       x.code +
         " · " +
         x.ev +
         " EV · " +
         y.access +
         " " +
         (y.caucus ? "caucus" : "primary") +
         " · " +
         y.rule,
       "dialog.close();choose(" + i + ")",
     );
   }),
 )}`,
  );
}
function locateCity(value) {
  let needle = value.trim().toLowerCase();
  let hits = counties
    .filter((c) =>
      [c.city, c.zone, c.name].some((x) => x.toLowerCase().includes(needle)),
    )
    .sort((a, b) => b.pop - a.pop)
    .slice(0, 12);
  $("#matches").innerHTML = !needle
    ? ""
    : join(
        hits.map((c) => {
          let [i, j] = c.id.split("-");
          return button(
            (c.city || c.zone) +
              " → " +
              c.name +
              ", " +
              codes[i] +
              " · " +
              fmt(c.pop),
            "dialog.close();layer=3;choose(" + i + "," + j + ")",
          );
        }),
      ) || "<p>No matching city or county.</p>";
}
// Voters rally to a winner. Rivals gain this way in rivalSurge(), so you do too.
function rallyBehind(before, after) {
  if (!splitsDelegates()) return;
  const won = after.map((x, i) => x - before[i]);
  if (won[0] > 0 && leaderIndex(won) === 0) for (const p of g.people) if (p.active) p.power *= 1 - fieldRules.rally;
}
// Democrats divide delegates by vote share unless a custom rule gives each state to one winner.
const splitsDelegates = () => !g.p && ![2, 3].includes(g.rules);
// Real Democratic rules: when a candidate quits, their statewide delegates are divided again among
// the candidates still running who reached 15% there. They keep the ones won in House districts.
// Returns how many each candidate gained.
function releaseDelegates(k) {
  const gains = names().map(() => 0);
  if (!splitsDelegates()) return gains;
  for (const [code, r] of Object.entries(g.primary)) {
    const free = Math.floor(r.a[k + 1] * fieldRules.statewide),
      votes = r.v.map((x, i) => ((!i || g.people[i - 1]?.active) && x >= r.n * 0.15 ? x : 0));
    if (!free || !sum(votes, (x) => x)) continue;
    r.a[k + 1] -= free;
    proportional(free, votes, 0, codes.indexOf(code)).forEach((x, i) => {
      r.a[i] += x;
      gains[i] += x;
    });
    r.won = r.a[0];
  }
  return gains;
}
const totals = () =>
  [0, ...g.people].map((_, i) => sum(Object.values(g.primary), (r) => r.a[i]));
// One invitation per campaign round. Football dates are fictional campaign windows.
const invitations = [
  [
    "IA",
    "Polk",
    "Des Moines",
    "County party dinner",
    "The keynote speaker missed a flight. The chair offers you the microphone just as the pie comes out.",
    "dinner",
  ],
  [
    "NH",
    "Hillsborough",
    "Manchester",
    "First shift at the diner",
    "A waitress hands you a coffee pot. The morning regulars want to know if you can take their orders without an aide.",
  ],
  [
    "SC",
    "Charleston",
    "Charleston",
    "Lowcountry oyster roast",
    "The mayor wants a photo on the pier. The volunteers could use another hand at the shucking table.",
  ],
  [
    "MI",
    "Wayne",
    "Detroit",
    "Auto workers’ fish fry",
    "A retired machinist invites you to sit with the night shift before the speeches begin.",
  ],
  [
    "AL",
    "Tuscaloosa",
    "Tuscaloosa",
    "Alabama football alumni dinner",
    "A former player asks for your best game-day story. The booster club is passing the hat.",
    "dinner",
  ],
  [
    "GA",
    "Fulton",
    "Atlanta",
    "Community supper",
    "Local chefs are raising money for a neighborhood kitchen. The organizers offer you the closing toast.",
    "dinner",
  ],
  [
    "AZ",
    "Maricopa",
    "Phoenix",
    "Spring training",
    "A youth baseball team needs a first-base coach. A camera crew wants you in the broadcast booth.",
  ],
  [
    "LA",
    "Orleans",
    "New Orleans",
    "Crawfish boil",
    "The brass band is warming up. A neighborhood association asks you to pull up a folding chair.",
  ],
  [
    "WI",
    "Milwaukee",
    "Milwaukee",
    "Bowling night",
    "The league is one player short. A local sportscaster offers to call your first frame live.",
  ],
  [
    "PA",
    "Allegheny",
    "Pittsburgh",
    "Steelworkers’ banquet",
    "The union hall is packed. The chair invites you to meet the apprentices before dessert.",
    "dinner",
  ],
  [
    "KY",
    "Jefferson",
    "Louisville",
    "Derby week breakfast",
    "The chefs are plating biscuits while the morning radio crew sets up near the entrance.",
  ],
  [
    "NJ",
    "Atlantic",
    "Atlantic City",
    "Boardwalk opening",
    "Seasonal workers gather at the arcade. A local reporter challenges you to a round of skee-ball.",
  ],
  [
    "OH",
    "Franklin",
    "Columbus",
    "Ohio State Fair",
    "The livestock auction is starting. The butter sculpture line stretches past the radio tent.",
  ],
  [
    "IA",
    "Polk",
    "Des Moines",
    "Iowa State Fair",
    "You have twenty minutes before the bus leaves. There’s a line at the pork tent and an open mic at the soapbox.",
  ],
  [
    "IA",
    "Johnson",
    "Iowa City",
    "Cy-Hawk game",
    "Hawkeyes and Cyclones fans surround your bus. A reporter holds up two caps and asks which one you’ll wear.",
    "rivalry",
  ],
  [
    "AL",
    "Tuscaloosa",
    "Tuscaloosa",
    "Alabama football Saturday",
    "The Quad is full of tailgaters. A student hands you a megaphone just as a booster invites you upstairs.",
    "football",
  ],
  [
    "TX",
    "Dallas",
    "Dallas",
    "Red River weekend",
    "Fans fill the fairgrounds ahead of kickoff. A student station offers you a guest spot on the pregame show.",
  ],
  [
    "NY",
    "New York",
    "Manhattan",
    "Charity gala",
    "Your speechwriter has a risky opening joke. Your finance chair wants you to skip the podium and work the tables.",
    "dinner",
  ],
  [
    "PA",
    "Philadelphia",
    "Philadelphia",
    "Election morning breakfast",
    "Volunteers have been awake since four. The first canvassers are about to head out.",
  ],
];
const eventThemes = {
  sports: [
    "A youth team needs a last-minute coach. A sports reporter wants a bold prediction before the cameras roll.",
    "Coach the kids",
    "Families stay for photos long after practice.",
    "Predict a hometown victory",
    "Your prediction leads the local sports bulletin.",
    "Auction a signed jersey",
  ],
  food: [
    "A judge just canceled. The kitchen crew also needs an extra pair of hands.",
    "Join the serving line",
    "The cooks put your photo above the counter.",
    "Judge the finalists on air",
    "A split decision keeps callers arguing until midnight.",
    "Sell tickets for a second tasting",
  ],
  farm: [
    "A grower offers you a ride around the grounds while the farm bureau sets up a microphone.",
    "Ride along with a producer",
    "You leave with an invitation to the next co-op meeting.",
    "Take questions on farm radio",
    "Your answers travel across the state before dawn.",
    "Host a growers’ reception",
  ],
  work: [
    "The shop steward wants you to hear from the night shift. A news crew is waiting at the gate.",
    "Meet workers off camera",
    "The crew signs up to knock on doors.",
    "Speak at the gate",
    "The shift-change speech leads the evening news.",
    "Meet the local business council",
  ],
  music: [
    "A local band is short a roadie. The host has also offered you the last minute of the live broadcast.",
    "Help haul the gear",
    "The musicians put a campaign sticker on the tour van.",
    "Introduce the headliner",
    "Your introduction gets a huge cheer on the live feed.",
    "Host a backstage fundraiser",
  ],
  campus: [
    "Students want an unscripted question period. The paper is holding its front page for an interview.",
    "Stay for every question",
    "Students start a volunteer chapter before you leave.",
    "Sit down with the student press",
    "The interview is picked up by papers statewide.",
    "Meet alumni over coffee",
  ],
  outdoor: [
    "The organizers need hands on the ground. A camera crew has a better view from the overlook.",
    "Join the volunteer crew",
    "Organizers share your volunteer signup link.",
    "Record a trail-side interview",
    "The landscape steals the show, but your message travels.",
    "Hold an outdoor gear raffle",
  ],
  dinner: [
    "A place opens up at the head table just as the volunteers ask for help with the first course.",
  ],
};
const localTour =
  `AL|Jefferson|Birmingham|work|Steel mill shift change|music|Gospel choir showcase
AK|Anchorage|Anchorage|outdoor|Sled dog club fundraiser|food|Salmon bake
AZ|Pima|Tucson|outdoor|Desert trail cleanup|campus|Wildcats student forum
AR|Pulaski|Little Rock|food|River Market cook-off|work|River port tour
CA|Los Angeles|Los Angeles|music|Eastside mariachi night|work|Longshore workers’ breakfast
CO|Denver|Denver|farm|Western stock show reception|sports|Hockey watch party
CT|New Haven|New Haven|food|Apizza tasting|campus|Yale student debate
DE|New Castle|Wilmington|work|Amtrak workshop visit|dinner|Riverfront benefit dinner
DC|District of Columbia|Washington|music|Go-go block party|campus|Howard student radio hour
FL|Miami-Dade|Miami|food|Little Havana cafecito stop|sports|Youth soccer tournament
GA|Clarke|Athens|sports|Bulldogs booster breakfast|music|College radio concert
HI|Honolulu|Honolulu|outdoor|Waikiki beach cleanup|food|Plate lunch fundraiser
ID|Ada|Boise|farm|Potato growers’ breakfast|sports|Blue turf alumni reunion
IL|Cook|Chicago|work|South Side rail yard visit|food|Italian beef taste test
IN|Marion|Indianapolis|sports|Speedway pit crew reunion|work|Engine plant open house
IA|Story|Ames|farm|Corn growers’ pancake breakfast|campus|Iowa State student town hall
KS|Sedgwick|Wichita|work|Aircraft assembly line walk|farm|Wheat growers’ roundtable
KY|Fayette|Lexington|sports|Wildcats basketball watch party|farm|Thoroughbred farm tour
LA|Orleans|New Orleans|music|Frenchmen Street jam|food|Gumbo cook-off
ME|Cumberland|Portland|work|Lobster wharf morning shift|food|Clam chowder supper
MD|Anne Arundel|Annapolis|food|Chesapeake crab feast|outdoor|Bay restoration day
MA|Suffolk|Boston|sports|Fenway neighborhood baseball clinic|work|Harbor ferry crew meeting
MI|Washtenaw|Ann Arbor|campus|Wolverine student senate|music|Folk club benefit
MN|Hennepin|Minneapolis|sports|Pond hockey fundraiser|food|Hotdish showdown
MS|Hinds|Jackson|music|Blues night on Farish Street|campus|Jackson State campus walk
MO|Jackson|Kansas City|food|Pitmasters’ barbecue challenge|sports|Chiefs fans’ charity drive
MT|Yellowstone|Billings|farm|Cattle auction|outdoor|Yellowstone River cleanup
NE|Lancaster|Lincoln|sports|Huskers volleyball reunion|farm|Farm equipment expo
NV|Clark|Las Vegas|work|Casino night shift breakfast|music|Stagehands’ benefit show
NH|Merrimack|Concord|dinner|Granite State civic dinner|food|Maple syrup pancake line
NJ|Essex|Newark|work|Port Newark truckers’ forum|music|Jazz club fundraiser
NM|Bernalillo|Albuquerque|food|Red or green chile contest|outdoor|Balloon crew field day
NY|Erie|Buffalo|sports|Bills fans’ snow bowl|food|Wing festival judging
NC|Durham|Durham|campus|Duke student press night|sports|Tobacco Road hoops clinic
ND|Cass|Fargo|farm|Sugar beet co-op meeting|sports|Bison football fan night
OH|Cuyahoga|Cleveland|music|Rock hall benefit|work|Lakefront steelworkers’ lunch
OK|Oklahoma|Oklahoma City|sports|Thunder basketball fan zone|farm|Stockyards auction
OR|Multnomah|Portland|outdoor|Willamette bike ride|food|Food cart crawl
PA|Centre|State College|sports|Nittany Lions alumni rally|campus|Penn State dorm forum
RI|Providence|Providence|food|Federal Hill pasta night|campus|Student design exhibition
SC|Greenville|Greenville|work|Textile workers’ reunion|outdoor|Swamp Rabbit Trail ride
SD|Minnehaha|Sioux Falls|farm|Livestock producers’ meeting|outdoor|Big Sioux River cleanup
TN|Davidson|Nashville|music|Songwriters’ round|food|Hot chicken challenge
TX|Travis|Austin|music|Live music benefit|campus|Longhorns student assembly
UT|Salt Lake|Salt Lake City|outdoor|Wasatch ski patrol fundraiser|sports|Jazz youth basketball camp
VT|Chittenden|Burlington|farm|Dairy co-op breakfast|music|Church Street buskers’ night
VA|Fairfax|Fairfax|campus|George Mason campus forum|dinner|Volunteer firehouse dinner
WA|King|Seattle|work|Shipyard apprentices’ tour|food|Pike Place fish toss
WV|Kanawha|Charleston|work|Coal miners’ pension forum|music|Mountain string band night
WI|Dane|Madison|campus|Badgers student newspaper Q&A|farm|Dairy farmers’ cheese auction
WY|Laramie|Cheyenne|farm|Rodeo committee breakfast|work|Railroad depot reunion`
    .split("\n")
    .map((line) => line.split("|"));
const fallTour = `WI|Milwaukee|Milwaukee|music|Lakefront festival encore
VA|Fairfax|Fairfax|dinner|County firefighters’ picnic
CO|Denver|Denver|sports|Broncos training camp
MN|Hennepin|Minneapolis|food|State fair food preview
NV|Clark|Las Vegas|work|Hospitality union gathering
ME|Cumberland|Portland|outdoor|Casco Bay regatta
MI|Wayne|Detroit|work|Labor Day parade
GA|Clarke|Athens|sports|Georgia football opening weekend
NH|Hillsborough|Manchester|dinner|Labor council supper
PA|Centre|State College|sports|Penn State whiteout tailgate
AZ|Pima|Tucson|campus|Wildcats voter registration drive
NC|Wake|Raleigh|music|Bluegrass street festival
FL|Miami-Dade|Miami|sports|Hurricanes homecoming
OH|Franklin|Columbus|sports|Buckeyes game day
VT|Chittenden|Burlington|farm|Apple harvest open house
WI|Dane|Madison|sports|Jump Around at Camp Randall
OR|Multnomah|Portland|outdoor|Autumn river walk
IA|Polk|Des Moines|dinner|Fall party banquet
GA|Fulton|Atlanta|music|Election eve concert
MI|Washtenaw|Ann Arbor|campus|Campus rides to the polls
NV|Clark|Las Vegas|food|Sunrise canvasser cookout`
  .split("\n")
  .map((line) => line.split("|"));
function offers(t) {
  const list = [];
  const add = ([code, countyName, city, kind, title]) =>
    list.push([code, countyName, city, title, eventThemes[kind][0], kind]);
  if (t >= 12 || !g.calendarShuffled || !rounds[t]?.length)
    list.push(invitations[t]);
  if (t < 12) {
    for (const code of rounds[t]) {
      const [st, c, city, a, x, b, y] = localTour[codes.indexOf(code)];
      add([st, c, city, a, x]);
      add([st, c, city, b, y]);
      if (g.calendarShuffled)
        list.push(...invitations.slice(0, 12).filter((row) => row[0] === code));
    }
  } else fallTour.slice((t - 12) * 3, (t - 11) * 3).forEach(add);
  return list;
}
function stopInfo(t, index = 0) {
  let [code, countyName, city, title, story, kind] = offers(t)[index];
  if (kind === "rivalry" && g.year % 4 === 0) {
    city = "Ames";
    countyName = "Story";
  }
  const state = states[codes.indexOf(code)],
    host = state.cs.find((c) => c.name === countyName);
  return { code, city, title, story, kind, state, host };
}
function booked(t) {
  return g.visits?.[g.year + "-" + t];
}
function itinerary(selected = 0) {
  const t = g.t,
    list = offers(t),
    e = stopInfo(t, selected);
  const pick = booked(t)
    ? "<p>✓ " + booked(t) + "</p>"
    : `
 <p>Pick one stop this turn. Each visit uses one action and adds one fatigue. You have ${g.ap} actions and ${money(g.cash)}.</p>
 <label class=picker>Invitations · ${list.length}<select id=stopPick onchange="itinerary(+this.value)">${join(list.map(([code, , city, title], i) => `<option value="${i}" ${selected === i ? "selected" : ""}>${code} · ${title} — ${city}</option>`))}</select></label>
 <div class=invitation><small>${dates[t]} · ${e.city}, ${e.code}</small><h2>${e.title}</h2><p>${e.story}</p></div>
 <div class=actions>${stopChoices(e)
   .map(
     (a, i) =>
       `<button onclick="visitStop(${i},${selected})" ${!g.ap || g.cash + a.cash < 0 || g.watch ? "disabled" : ""}><div>${a.label}<p>${stopEffect(a)}</p></div></button>`,
   )
   .join("")}</div>`;
  modal(
    "Campaign events",
    pick +
      `<hr><h3>Tour calendar</h3><p>Open any date to scout the invitations. Unused stops expire when the turn ends.</p>${join(dates.map((date, i) => `<details class=tourDay><summary>${date} · ${i < 12 ? roundTitle(i) : "General"} · ${booked(i) ? "✓" : i < t ? "Passed" : i === t ? "Now" : offers(i).length + " stops"}</summary>${booked(i) || join(offers(i).map(([code, , city, title], j) => (i === t ? button(code + " · " + title, "itinerary(" + j + ")") : `<p>${city}, ${code} · ${title}</p>`)))}</details>`))}`,
  );
}
function stopChoices(e) {
  const { host, kind, state } = e;
  const choice = (
    label,
    cash,
    m,
    local,
    wide,
    note,
    target = host,
    other = null,
  ) => ({
    label,
    cash: cash > 0 ? genCash(cash, 3) : cash < 0 ? -genCash(-cash, 2) : 0,
    m,
    local,
    wide,
    note,
    target,
    other,
  });
  if (eventThemes[kind] && kind !== "dinner") {
    const [, local, localNews, air, airNews, fund] = eventThemes[kind];
    const [cost, boost, momentum, raised] = {
      sports: [70, 11, 3, 550],
      food: [20, 8, 2, 460],
      campus: [35, 10, 3, 650],
      work: [50, 12, 2, 700],
      music: [90, 9, 4, 750],
      farm: [30, 9, 2, 580],
      outdoor: [10, 7, 3, 500],
    }[kind];
    return [
      choice(local, -cost, 1, boost, 0, localNews),
      choice(
        air,
        -cost - 85,
        momentum,
        0,
        kind === "farm" ? 2.6 : 1.6,
        airNews,
      ),
      choice(
        fund,
        raised,
        raised >= 650 ? -1 : 1,
        0,
        0,
        "The finance team reports " +
          money(genCash(raised, 3)) +
          " in new pledges from " +
          e.city +
          ".",
      ),
    ];
  }
  if (kind === "rivalry") {
    let ia = state.cs.find((c) => c.name === "Johnson"),
      isu = state.cs.find((c) => c.name === "Story");
    return [
      choice(
        "Wear black and gold",
        -40,
        2,
        10,
        0,
        "Hawkeye fans start a chant. The Cyclones student paper runs the photo on its front page.",
        ia,
        isu,
      ),
      choice(
        "Wear cardinal and gold",
        -40,
        2,
        10,
        0,
        "The Ames crowd erupts. Iowa City callers light up sports radio.",
        isu,
        ia,
      ),
      choice(
        "Trade the hats for an Iowa corn cob",
        -70,
        1,
        0,
        2,
        "Both fan bases laugh. Your corn cob makes the evening news.",
      ),
    ];
  }
  if (kind === "football")
    return [
      choice(
        "Lead a Roll Tide chant on the Quad",
        -60,
        3,
        8,
        0,
        "The student section picks up the chant before you finish.",
      ),
      choice(
        "Visit the booster suite",
        850,
        -2,
        0,
        0,
        "The checks roll in, but a photo of your empty seat in the stands goes viral.",
      ),
      choice(
        "Walk the tailgates with the marching band",
        -90,
        1,
        0,
        2.5,
        "A drumline follows you through the crowd and onto the statewide broadcast.",
      ),
    ];
  if (kind === "dinner")
    return [
      choice(
        "Take the keynote slot",
        -80,
        2,
        0,
        2,
        "The room gives you a standing ovation. Local stations replay your closing line.",
      ),
      choice(
        "Host a private donor reception",
        950,
        -2,
        0,
        0,
        "You leave with a stack of pledges. Reporters ask why the doors were closed.",
      ),
      choice(
        "Serve dinner with the volunteers",
        0,
        1,
        8,
        0,
        "The kitchen crew signs up for your next canvass.",
      ),
    ];
  return [
    choice(
      "Spend the day with locals",
      -40,
      1,
      9,
      0,
      "Neighbors share photos from your visit all evening.",
    ),
    choice(
      "Go live on local radio",
      -120,
      2,
      0,
      1.8,
      "Clips from the interview run across the state.",
    ),
    choice(
      "Collect small donations",
      450,
      1,
      0,
      0,
      "Your volunteers fill the donation jar before the bus leaves.",
    ),
  ];
}
function stopEffect(a) {
  return [
    a.cash ? (a.cash > 0 ? "+" : "−") + money(Math.abs(a.cash)) : "Free",
    (a.m > 0 ? "+" : "") + a.m + " momentum",
    a.local ? "+" + a.local + " pts in " + a.target.name : "",
    a.other ? "−4 pts in " + a.other.name : "",
    a.wide ? "+" + a.wide + " pts statewide" : "",
  ]
    .filter(Boolean)
    .join(" · ");
}
function visitStop(i, index = 0) {
  const e = stopInfo(g.t, index),
    a = stopChoices(e)[i];
  if (!g.ap || g.watch || g.done || booked(g.t) || g.cash + a.cash < 0) return;
  g.ap--;
  g.cash += a.cash;
  g.fatigue++;
  g.m += a.m;
  const add = (k, n) => (g.boost[k] = (g.boost[k] || 0) + n / 100);
  if (a.local) add(a.target.id, a.local);
  if (a.wide) add(e.code, a.wide);
  if (a.other) add(a.other.id, -4);
  let line = e.city + ", " + e.code + " · " + e.title + " · " + a.label;
  g.visits ??= {};
  g.visits[g.year + "-" + g.t] = line;
  g.history.push(g.year + " · " + line);
  g.news.push(line + " · " + a.note);
  stateIndex = codes.indexOf(e.code);
  county = a.local ? e.state.cs.indexOf(a.target) : -1;
  zoom = true;
  layer = 0;
  render();
  modal(
    e.title,
    `<h3>${a.label}</h3><p>${a.note}</p><p>${stopEffect(a)}</p>${button("View " + e.state.name, "dialog.close()")}`,
  );
}
function toolbar() {
  const crisis = !g.done && shocks[g.crisis];
  const [date, desk, headline] = g.clips?.[0] || [g.year, "Campaign launch", g.name + " enters the presidential race"];
  const lead = crisis ? crisis[0] : headline;
  return `<button class="wireLead ${crisis ? "breaking" : ""}" onclick="newsroom()">
    <strong>${crisis ? "Breaking news" : "Campaign Wire"}</strong>
    <span><small>${crisis ? "Breaking · " + issues[crisis[1]][0] : date + " · " + desk}</small>
    ${String(lead).replaceAll("&","&amp;").replaceAll("<","&lt;")}</span>
    <b>${crisis && !g.watch ? "Respond" : "Newsroom"} →</b>
  </button><div class=dispatch><span><b>${[[2008,2016].includes(g.startYear)?g.startYear+" baseline":"2024 baseline", "Remixed coalitions", "Rebuilt America"][g.world]} · </b>${g.news.at(-1) || g.partyLabel + " · " + (g.watch ? "Observer mode" : "Choose a state to plan your first moves.")}</span>${g.lastRecap ? '<button class=link onclick="showTurnRecap()">Last turn recap →</button>' : ""}</div>`;
}
function field() {
  profiles(0);
}
function alliance(i) {
  if (!g.ap || g.done || g.watch || general() || !g.people[i]?.active) return;
  g.people[i].relation++;
  g.ap--;
  render();
  profiles(0);
}
function platform() {
  modal(
    "Policy platform",
    commitments()
      .filter((d) => !d.broken && d.kind === "policy")
      .map(
        (d) =>
          "<p>Promised to " +
          d.name +
          " · " +
          d.label +
          " · Reversing costs their support and 3 momentum.</p>",
      )
      .join("") +
      signatureNote() +
      planks(g.platform) +
      "<p>Changes cost one action and one momentum point per changed position. Reversing a signature issue costs " +
      issueWeight.broken +
      " points everywhere for the rest of the campaign.</p>" +
      button("Save positions", "revise()", g.watch || !g.ap || g.done),
  );
}
function revise() {
  if (g.watch || !g.ap || g.done) return;
  let p = positions(),
    flips = p.filter((v, i) => v !== g.platform[i]).length;
  if (flips) {
    g.platform = p;
    checkPledges();
    g.ap--;
    g.m -= flips;
    g.news.push("Platform revision · −" + flips + " momentum");
  }
  dialog.close();
  render();
}
const jobs = [
  "Campaign manager · 5 actions next turn",
  "Pollster · 4× internal sample",
  "Communications director · soften bad press",
  "Internal poll · 600 voters (2,400 with pollster)",
  "Debate rehearsal · next debate",
  "Opposition research · target leader",
  "PAC reception · +$1M, −2 momentum",
  "Rest · reset fatigue",
  "Regional ads · selected county market",
  "Small donors · +$400K, +1 momentum",
];
const prices = [1100, 450, 650, 80, 180, 400, 0, 0, 200, 0];
function oppoEffectLabel() {
  const used = g.oppoCount || 0;
  if (general()) {
    const gain = Math.max(1, 3 - used);
    return `Opposition research · +${gain} momentum (1/turn)`;
  }
  const drop = [12, 8, 4][Math.min(2, used)];
  return `Opposition research · −${drop}% leader strength (1/turn)`;
}
function war() {
  const warBtn = (i) => {
    const v =
      i === 5
        ? oppoEffectLabel()
        : i === 6
          ? `PAC reception · +${money(pacAmount())}, −2 momentum`
          : i === 9
            ? `Small donors · +${money(genCash(400, 4))}, +1 momentum`
            : jobs[i];
    const p = warPrice(i);
    return button(
      (i < 3 ? portrait(jobs[i]) : "") +
        "<span>" +
        v +
        (i === 6 && refusesPacs() ? " · ruled out by your pledge" : "") +
        (i === 5 && g.oppoTurn === g.t ? " · used this turn" : "") +
        (p ? " · " + money(p) : "") +
        "</span>",
      "work(" + i + ")",
      g.watch ||
        !g.ap ||
        g.done ||
        p > g.cash ||
        g.staff.includes(i) ||
        (i === 4 && (g.prepared || g.t > 17)) ||
        (i === 5 && g.oppoTurn === g.t) ||
        (i === 6 && refusesPacs()) ||
        (i === 8 && county < 0),
    );
  };
  const pollBlock = pollOrder(stateIndex);
  modal(
    "War room",
    `<p>${money(g.cash)} · ${g.ap} action${g.ap === 1 ? "" : "s"} · Fatigue ${g.fatigue}. Each rally adds 1 or 2, and ${fatigueRules.rest} wear off each turn. At turn end, ${fatigueRules.tired} fatigue costs 1 momentum and ${fatigueRules.tired + fatigueRules.step} costs 2. Being tired never pulls momentum below zero.</p><p>${g.pollText || "Commission a poll for a snapshot of local support."}</p>` +
      warCols(
        `<h3>Campaign staff</h3><div class=warGrid>${join([0, 1, 2].map(warBtn))}</div>${button("Press secretary, political director & liaisons →", "staffDesk()")}` +
          (pollBlock ? `<hr>${pollBlock}` : ""),
        `<h3>Operations &amp; fundraising</h3><div class=warGrid>${join([4, 5, 6, 7, 8, 9].map(warBtn))}</div>`,
      ),
  );
}
const refusesPacs = () => g.launchPlan?.money?.[0] === 0;
function canSurvey(s) {
  return !(general() ? g.final : g.primary)[s.code] && !surveyWave(s).internal;
}
function work(i, tier = 1) {
  if (!g.ap || g.done || g.watch) return;
  const pollFee = i === 3 ? scaleCash(pollTiers[tier][1]) : 0;
  const itemCost = i === 3 ? pollFee : warPrice(i);
  if (i === 3) {
    if (!canSurvey(states[stateIndex]) || g.cash < pollFee) return;
  } else {
    if (itemCost > g.cash) return;
    if (i < 3 && g.staff.includes(i)) return;
    if (i === 4 && (g.prepared || g.t > 17)) return;
    if (i === 5 && g.oppoTurn === g.t) return;
    if (i === 6 && refusesPacs()) return;
    if (i === 8 && county < 0) return;
  }
  let s = states[stateIndex];
  g.cash -= itemCost;
  g.ap--;
  if (i < 3) g.staff.push(i);
  if (i === 3) {
    const a = (surveyWave(s).internal = sampleSurvey(
      poll(s),
      stateIndex,
      -1,
      pollTiers[tier][2] * (g.staff.includes(1) ? 4 : 1),
    ));
    g.pollText =
      s.name +
      " · " +
      a.date +
      " · " +
      pct(a.q) +
      " ± " +
      (98 / Math.sqrt(a.n)).toFixed(1) +
      " pts";
  }
  if (i === 4) g.prepared = true;
  if (i === 5) {
    const used = g.oppoCount || 0;
    if (general()) g.m += Math.max(1, 3 - used);
    else {
      const topRival = g.people
        .filter((x) => x.active)
        .sort((a, b) => b.power - a.power)[0];
      if (topRival) topRival.power *= [0.88, 0.92, 0.96][Math.min(2, used)];
    }
    g.oppoCount = used + 1;
    g.oppoTurn = g.t;
  }
  if (i === 6) {
    g.cash += pacAmount();
    g.m -= 2;
  }
  if (i === 7) g.fatigue = 0;
  if (i === 8 && county >= 0) tvBuy(s, s.cs[county]);
  if (i === 9) {
    g.cash += genCash(400, 4);
    g.m++;
  }
  render();
  war();
}
function settle() {
  const turnDate = dates[g.t],
    wasGeneral = general(),
    title = wasGeneral ? "General election week" : roundTitle(g.t),
    startScore = score(),
    startMomentum = g.m,
    startCash = g.cash;
  const quiet = quietTurn();
  closeSurprise();
  const weekLine = runWeek();
  runOddYears(g.year - 1);
  newsRound();
  driftMood();
  g.dealAttack = null;
  if (wasGeneral || g.t % 2 === 1) attackDeal();
  signatureAttack();
  if (typeof rollFamilyEvent === "function") rollFamilyEvent();
  if (g.watch) {
    let s = wasGeneral
      ? closestState()
      : states.find((s) => rounds[g.t].includes(s.code)) || states[0];
    g.boost[s.code] = (g.boost[s.code] || 0) + 0.045;
  }
  const debateLine =
    g.debated === g.t && g.debateLog
      ? g.debateLog.at(-1).split(" · ").slice(2).join(" · ")
      : "";
  let report = debateLine ? debateLine + " · " : "";
  const recap = {
    date: turnDate,
    phase: wasGeneral ? "general" : "primary",
    title,
    contests: [],
    wins: 0,
    totalContests: 0,
    delDelta: 0,
    totalDel: 0,
    debateLine,
    debateScore: g.debated === g.t ? g.debateScore : null,
    entry: "",
    exit: "",
    rivalAd: "",
    answered: "",
    week: weekLine,
    eventLabel: "",
    eventDelta: 0,
    softened: false,
    crisis:
      g.crisis != null && shocks[g.crisis]
        ? { headline: shocks[g.crisis][0], issue: issues[shocks[g.crisis][1]][0] }
        : null,
    dealExposed: g.dealAttack ? g.dealAttack.headline || g.dealAttack.label || "A private endorsement deal leaked to rivals." : "",
  };
  recap.answered = rivalAnswers();
  const delegatesBefore = wasGeneral ? null : totals();
  if (!wasGeneral) {
    recap.spring = runSpring();
    let list = states.filter((s) => rounds[g.t].includes(s.code));
    if (g.watch && g.rules === 4) (g.filed ??= {})[g.t] = true;
    for (let s of list) {
      const res = poll(s, true);
      res.first = res.a.slice();
      g.primary[s.code] = res;
      const rank = res.order?.includes(0)
        ? res.order.indexOf(0) + 1
        : res.v.filter(v => v > res.v[0]).length + 1;
      let topIdx = 0;
      res.rows.forEach((row, idx) => {
        if (row.n * row.q > res.rows[topIdx].n * res.rows[topIdx].q) topIdx = idx;
      });
      recap.contests.push({
        code: s.code,
        name: s.name,
        index: codes.indexOf(s.code),
        share: res.q,
        place: rank,
        tied: rank === 1 && primaryWinner(res) === -1,
        won: res.won,
        del: s.del,
        topCounty: s.cs[topIdx]?.name || "",
      });
    }
    let wins = list.filter((s) => primaryWinner(g.primary[s.code]) === 0).length;
    if (localProfile(g.launchPlan)) g.mayorWins=(g.mayorWins||0)+wins;
    recap.wins = wins;
    primaryMedals(wins, list.length);
    recap.totalContests = list.length;
    recap.totalDel = score();
    recap.delDelta = recap.totalDel - startScore;
    if (list.length) {
      g.m =
        Math.round(0.7 * g.m + 4 * (wins / list.length - 0.35)) +
        (g.t < 6
          ? wins > list.length / 2 && g.standing === 2
            ? 3
            : wins < list.length / 2 && !g.standing
              ? -3
              : 0
          : 0);
      report +=
        "Won " +
        wins +
        " of " +
        list.length +
        " contests · " +
        score() +
        " delegates. ";
    } else {
      g.m = Math.round(0.85 * g.m);
      report += "National campaign week · " + score() + " delegates. ";
    }
    let a = totals();
    const night = a;
    if (g.t === 1) {
      g.people[5].active = true;
      recap.entry = "" + g.people[5].name + " enters the race.";
      report += "" + g.people[5].name + " enters the race. ";
    }
    const dropRival = () => {
      const activeList = g.people.filter((p) => p.active);
      if (activeList.length <= 1) return;
      // Someone who entered this week gets at least one round.
      const settled = activeList.filter((p) => !(g.t === 1 && p === g.people[5]));
      let p = (settled.length ? settled : activeList).sort(
        (x, y) =>
          a[g.people.indexOf(x) + 1] +
          x.ambition -
          a[g.people.indexOf(y) + 1] -
          y.ambition,
      )[0];
      p.active = false;
      let allies = g.people
        .filter((x) => x.active)
        .sort(
          (x, y) =>
            Math.abs(x.ideology - p.ideology) -
            Math.abs(y.ideology - p.ideology),
        );
      p.endorse = endorsementChoice(p, allies);
      if (!p.endorse) g.m += 4;
      else g.people[p.endorse - 1].power *= 1.09;
      const gains = releaseDelegates(g.people.indexOf(p)),
        freed = sum(gains, (x) => x);
      a = totals();
      recap.totalDel = score();
      const msg =
        p.name + " exits the race and endorses " + names()[p.endorse] + "." +
        (freed ? ` ${freed === 1 ? "1 statewide delegate is" : fmt(freed) + " statewide delegates are"} divided again. You gain ${fmt(gains[0])}.` : "");
      recap.exit = recap.exit ? recap.exit + " " + msg : msg;
      report += p.name + " exits and endorses " + names()[p.endorse] + ". ";
    };
    const votedCount = Object.keys(g.primary).length;
    if (calendarPlan().exits.includes(g.t) && votedCount > 0) {
      dropRival();
    }
    // Once Super Tuesday votes, Democratic rivals too far behind to win quit, as they do in real life.
    if (splitsDelegates() && votedCount && g.t >= calendarPlan().superTurn) {
      const behind = () =>
        g.people.filter((p, i) => p.active && a[i + 1] < Math.max(...a) * fieldRules.behind).length;
      while (behind() && g.people.filter((p) => p.active).length > 1) dropRival();
    }
    const next = rounds[g.t + 1]?.length ? rounds[g.t + 1] : codes;
    if (g.rivals) {
      rivalSurge(delegatesBefore, night);
      rallyBehind(delegatesBefore, night);
      planRivals(next);
    } else for (let p of g.people.filter((p) => p.active)) {
      delete p.target;
      if(p.reason) trailReport(p,next); else p.target = next[Math.floor(Math.random() * next.length)];
      p.power *= 0.93 + Math.random() * 0.13;
    }
  } else {
    g.m = Math.round(g.m * 0.85);
    recap.fall = runFall();
    const blitzCount = [1, 2, 2, 3, 3, 3][g.challenge ?? 2],
      targets = g.rivals?.fall ? g.rivals.fall.map((c) => states[codes.indexOf(c)]) : closestStates(blitzCount);
    targets.forEach((st, idx) => {
      g.boost[st.code] = (g.boost[st.code] || 0) - opponentBlitz(idx);
    });
    const listNames = targets.map((st) => st.name).join(" and ");
    recap.rivalAd =
      g.rival +
      " launches heavy ad blitzes in " +
      listNames +
      ".";
    report += g.rival + " buys ads in " + listNames + ". ";
    if (g.rivals && !g.watch) planOpponent(blitzCount);
  }
  recap.outsideAd = outsideAds();
  recap.moneyNote = moneyNote();
  recap.ticket = ticketNews();
  recap.message = messageNews();
  // Each kind of story has a few versions, and the wire avoids the ones it ran lately.
  const wireStories = [
    ["Union endorsement", "Newspaper endorsement", "Big crowd goes viral", "Local leaders rally to you"],
    ["Strong interview", "Town hall hit", "Viral clip", "Sharp op-ed"],
    ["Campaign leak", "Hot-mic gaffe", "Staff shake-up", "Rough news cycle"],
    ["Finance scandal"],
  ];
  let event =
    (Math.random() < clamp(newsRisk(careerTraits(g.launchPlan?.career)) + teamBonus("news") + bookRisk() + launchRisk() + ownNews(), 0.15, 0.9) ? 2 : 0) +
    Math.floor(Math.random() * 2);
  const recent = Array.isArray(g.wireRecent) ? g.wireRecent : [];
  // A mild bad story right after another one is half as likely.
  if (event === 2 && recent[0] && wireStories[2].includes(recent[0]) && Math.random() < 0.5) event = Math.floor(Math.random() * 2);
  const fresh = wireStories[event].filter((x) => !recent.includes(x)),
    pool = fresh.length ? fresh : wireStories[event];
  const eventLabels = wireStories.map((list, i) => (i === event ? pool[Math.floor(Math.random() * pool.length)] : list[0]));
  g.wireRecent = [eventLabels[event], ...recent].slice(0, 4);
  recap.quiet = quiet ? `You made no moves, so the campaign went quiet. −${quietRules.momentum} momentum, and donors gave ${Math.round((1 - quietRules.donors) * 100)}% less.` : "";
  if (quiet) g.m -= quietRules.momentum;
  const softened = event > 1 && g.staff.includes(2);
  const rawDelta = [2, 3, -2, -3][event] + (softened ? 2 : 0);
  recap.eventLabel = eventLabels[event];
  recap.eventDelta = rawDelta;
  recap.softened = softened;
  recap.cause = event === 3 ? scandalCause() : "";
  g.m = clamp(g.m + rawDelta - fatigueDrain(g.m + rawDelta), -12, 14);
  g.news.push(dates[g.t] + " · " + report + eventLabels[event]);
  g.fatigue = Math.max(0, Math.min(fatigueRules.limit, g.fatigue) - fatigueRules.rest);
  g.cash = Math.max(
    0,
    g.cash +
      genCash(
        ((g.season ? difficultyTurnBase[g.challenge] : 350) +
          moneyEffect("turn")) * (quiet ? quietRules.donors : 1),
        4,
      ),
  );
  const quit = payTeam();
  recap.blocs = blocNews();
  recap.funds = fundsNews();
  if (!wasGeneral) recap.spring = [recap.spring, endSpring(startMomentum)].filter(Boolean).join(" ");
  recap.shady = shadyNews();
  for (const headline of [quit,recap.ticket,recap.message,recap.entry,recap.exit,recap.rivalAd,recap.dealExposed,recap.cause]) if(headline) g.clips.unshift([turnDate,"Campaign wire",headline])
  if(recap.contests.length){
    const race=recap.contests.slice().sort((a,b)=>b.del-a.del)[0]
    const res = g.primary[race.code], winner = primaryWinner(res);
    const label = g.rules === 3 ? " first preferences" : "";
    const headline = winner < 0
      ? `${race.name} ends in a tie for first at ${pct(Math.max(...res.v) / res.n)} each`
      : `${names()[winner]} wins ${race.name} with ${pct(res.v[winner] / res.n)}${label} and takes ${(res.first || res.a)[winner]} of ${race.del} delegates`;
    g.clips.unshift([turnDate, "Decision desk", headline]);
  }
  g.ap = g.staff.includes(0) ? 5 : 4;
  recap.mDelta = g.m - (g.turnStartM ?? startMomentum);
  // The next turn counts its momentum from here, debates and moves included.
  g.turnStartM = g.m;
  recap.mEnd = g.m;
  recap.cashDelta = g.cash - startCash;
  g.lastRecap = recap;
  if (g.season && ironRules()) g.history.push(turnDate+" · "+levels[g.challenge]+" · "+money(g.cash)+" on hand")
  if (g.t === 11) {
    g.convention = true;
    recap.nextLabel = "the convention";
    return;
  }
  g.pollText = null;
  g.t++;
  if (layer >= 3) layer = 1;
  stateIndex = general() ? 38 : codes.indexOf(rounds[g.t][0] || "PA");
  county = -1;
  zoom = false;
  recap.surprise = strikeSurprise();
  recap.nextLabel = dates[g.t] + " · " + (general() ? "General election" : roundTitle(g.t));
}
function ordinal(n) {
  return n === 1 ? "1st" : n === 2 ? "2nd" : n === 3 ? "3rd" : n + "th";
}
function showTurnRecap() {
  const r = g.lastRecap;
  if (!r) return;
  const heading =
    r.phase === "primary" && r.totalContests
      ? `Primary night · ${r.date}`
      : `Campaign recap · ${r.date}`;
  const bannerTitle =
    r.phase === "primary" && r.totalContests
      ? `Won ${r.wins} of ${r.totalContests} contest${r.totalContests === 1 ? "" : "s"} · +${fmt(r.delDelta)} delegates`
      : r.title;
  const mEnd = r.mEnd ?? g.m,
    mNote = `${mEnd >= 0 ? "+" : ""}${mEnd} (${r.mDelta >= 0 ? "+" : ""}${r.mDelta} this turn)`;
  const bannerSub =
    r.phase === "primary"
      ? `${fmt(r.totalDel)} / ${fmt(majority())} delegates total · Momentum ${mNote}`
      : `Momentum ${mNote} · Cash ${money(g.cash)}`;
  const contestRows = r.contests.length
    ? `<div class=recapList>${r.contests
        .map(
          (c) => `<div class="recapRow ${c.place === 1 && !c.tied ? "won" : "lost"}">
            <div><b>${c.name}</b> <small>${c.tied ? "Tied for first" : ordinal(c.place) + " place"}</small><p>${pct(c.share)} ${g.rules === 3 ? "first-preference share" : "vote share"}${c.topCounty ? " · Top votes in " + c.topCounty : ""}</p></div>
            <span>+${c.won} / ${c.del} del<br><button class=link onclick="dialog.close();choose(${c.index})">Map →</button></span>
          </div>`,
        )
        .join("")}</div>`
    : "";
  const notes = [
    r.debateLine
      ? `<div class="recapNote ${r.debateScore >= 0 ? "good" : "bad"}"><b>Debate scorecard:</b> ${r.debateLine}</div>`
      : "",
    r.surprise ? `<div class="recapNote bad"><b>October surprise:</b> ${r.surprise}.</div>` : "",
    r.message ? `<div class=recapNote><b>Campaign message:</b> ${r.message}</div>` : "",
    r.ticket ? `<div class=recapNote><b>Running mate:</b> ${r.ticket}</div>` : "",
    r.entry ? `<div class=recapNote><b>New rival:</b> ${r.entry}</div>` : "",
    r.exit ? `<div class=recapNote><b>Field shakeup:</b> ${r.exit}</div>` : "",
    r.rivalAd ? `<div class="recapNote bad"><b>Opposition move:</b> ${r.rivalAd}</div>` : "",
    r.quiet ? `<div class=recapNote><b>A quiet week:</b> ${r.quiet}</div>` : "",
    r.week ? `<div class=recapNote><b>Your rallies:</b> ${r.week}</div>` : "",
    r.answered ? `<div class="recapNote bad"><b>Rivals answer you:</b> ${r.answered}</div>` : "",
    r.spring ? `<div class=recapNote><b>Primary budget:</b> ${r.spring}</div>` : "",
    r.fall ? `<div class=recapNote><b>Fall budget:</b> ${r.fall}</div>` : "",
    r.outsideAd ? `<div class="recapNote good"><b>Outside help:</b> ${r.outsideAd} +2.5 points there.</div>` : "",
    r.blocs ? `<div class=recapNote><b>Your coalition:</b> ${r.blocs}</div>` : "",
    r.funds ? `<div class=recapNote><b>Campaign money:</b> ${r.funds}</div>` : "",
    r.shady ? `<div class=recapNote><b>Behind the scenes:</b> ${r.shady}</div>` : "",
    r.moneyNote ? `<div class=recapNote><b>Your money choices:</b> ${r.moneyNote}</div>` : "",
    r.eventLabel
      ? `<div class="recapNote ${r.eventDelta >= 0 ? "good" : "bad"}"><b>Campaign wire · ${r.eventLabel}:</b> ${r.eventDelta >= 0 ? "+" : ""}${r.eventDelta} momentum${r.softened ? " (softened by Communications Director)" : ""}.${r.cause ? " " + r.cause : ""}</div>`
      : "",
    r.dealExposed
      ? `<div class="recapNote bad"><b>Leaked deal:</b> ${r.dealExposed}</div>`
      : "",
    r.crisis
      ? `<div class="recapNote bad"><b>● Breaking news (${r.crisis.issue}):</b> ${r.crisis.headline}</div>`
      : "",
  ].join("");
  modal(
    heading,
    `${photoBanner("night", bannerTitle === r.title ? r.date : r.title, bannerTitle, bannerSub)}
    ${!g.coachOff && r.phase === "primary" && r.totalContests && Object.keys(g.primary).length === r.totalContests
      ? `<p>States award delegates under party rules. You need ${fmt(Math.max(0, majority()-r.totalDel))} more for a majority. Watch the delegate count even when you lose a state.</p>` : ""}
    ${contestRows}${notes}
    <div class=tools>
      ${r.surprise && surpriseOpen() ? button("Respond to the October surprise →", "surpriseDesk()") : ""}${r.shady && scandalOpen() ? button("Respond to the scandal →", "shadyDesk()") : ""}<button class=gold onclick="dialog.close()">Continue to ${r.nextLabel || dates[g.t]} →</button>
      ${r.crisis ? button("Respond in Newsroom →", "newsroom()") : ""}
      ${r.contests.length ? button("Full results", "results(1)") : ""}
    </div>`,
  );
}
const debateSlots = [1, 4, 9, 14, 17];
const debateTopics = [
  [
    "Health",
    "What would you do for families whose insurance premiums just doubled?",
    1,
  ],
  ["Guns", "What should change after another school shooting?", 4],
  ["Institutions", "How would you restore trust in federal elections?", 9],
  ["Taxes", "Who should pay for your first budget?", 0],
  ["Trade", "A local factory is closing. What do you tell the workers?", 7],
];
function debateTopic(t) {
  const i = debateSlots.indexOf(t);
  const recorded = g.debatedTopics?.[i];
  if (recorded != null)
    return [issues[recorded][0], debateQuestions[recorded], recorded];
  // Your signature issues come up in the first, third and last debates.
  const slots = [0, 2, 4],
    used = new Set((g.debatedTopics || []).filter((x) => x != null)),
    owned = slots.filter(
      (_, j) =>
        g.signatures?.[j] &&
        !g.signatures[j].broken &&
        !used.has(g.signatures[j].issue),
    ),
    own = owned.includes(i) && g.signatures[slots.indexOf(i)];
  if (own) return [issues[own.issue][0], debateQuestions[own.issue], own.issue];
  const first = g.world ? Math.abs(g.worldSeed) % 5 : 0,
    pool = debateTopics.map((_, k) => debateTopics[(first + k) % 5]),
    rest = pool.filter((x) => !activeSignature(x[2]) && !used.has(x[2])),
    fallback = pool.filter((x) => !used.has(x[2]));
  const pickIndex = i - owned.filter((k) => k < i).length;
  return (
    rest[pickIndex] ||
    rest[0] ||
    fallback[0] ||
    pool[i % pool.length]
  );
}
// What the rival says back. kind 0: you kept your platform, 1: you changed position, 2: you pivoted to money.
// Picked once per debate, and never the same line as the debate before.
const rebuttalLines = [
  [
    "Your plan sounds good on stage. How would you get it through Congress?",
    "We’ve heard that speech before. What have you actually delivered?",
    "Who pays for it? Families can’t afford another promise.",
    "That’s a talking point, not a plan.",
    "Name one vote from the other side you’d win for it.",
    "You’ve had years to do this. Why should anyone believe you now?",
  ],
  [
    "That isn’t what you promised voters last week. Which position should they believe?",
    "You’ve changed your answer since the primaries. What changed, the facts or the polls?",
    "Voters deserve to know where you’ll stand next month, not just tonight.",
  ],
  [
    "Can you answer the question without asking for money?",
    "This is a debate, not a fundraiser.",
  ],
];
function rebuttalLine(kind) {
  const key = g.t + "-" + kind,
    last = g.rebuttal?.line;
  if (g.rebuttal?.key !== key) {
    const list = rebuttalLines[kind].filter((x) => x !== last && (general() || !x.includes("since the primaries")));
    g.rebuttal = { key, line: list[Math.floor(Math.random() * list.length)] };
  }
  return g.rebuttal.line;
}
function debateDesk() {
  const next = debateSlots.find((t) => t >= g.t && g.debated !== t);
  modal(
    "Debate circuit",
    `<p>Three primary debates and two general election debates. End the scheduled turn to go on stage. Preparation carries to the next debate.</p>${insiderPick("debates") ? `<p><b>${debateRules[insiderPick("debates")][0]}.</b> ${g.insider.results.find((r) => r.id === "debates").note}</p>` : ""}
 ${join(debateSlots.map((t) => `<div class="row line"><b>${dates[t]} · ${debateTopic(t)[0]}</b><span>${t === next ? "Up next" : t < g.t ? "Complete" : t < 12 ? "Primary" : "General"}</span></div>`))}
 ${next != null && !g.done ? button(g.prepared ? "Prepared" : "Rehearse · " + money(warPrice(4)) + " · 1 action", "work(4);debateDesk()", g.prepared || !g.ap || g.cash < warPrice(4) || g.watch) : ""}
 <hr><h3>Scorecards</h3>${
   join(
     (g.debateLog || [])
       .slice()
       .reverse()
       .map((s) => "<p>" + s + "</p>"),
   ) || "<p>No debates yet.</p>"
 }`,
  );
}
function openDebate() {
  let [topic, question, k] = debateTopic(g.t);
  let rival = general()
    ? g.rival
    : g.people.filter((p) => p.active).sort((a, b) => b.power - a.power)[0]
        .name;
  const edge = general() ? 0 : rivalDebate(g.people.find((p) => p.name === rival));
  let options = [
    issues[k][1],
    "Stay balanced",
    issues[k][2],
    "Pivot to fundraising",
  ];
  let choice = g.onStage;
  // Your own position is marked, and so is any answer that would break a signature issue.
  const mark = (i) =>
    i === g.platform[k] + 1
      ? "<small class=good>Your position</small>"
      : i < 3 && activeSignature(k)
        ? "<small class=bad>Breaks a signature issue</small>"
        : "";
  if (choice == null)
    return modal(
      topic + " · Opening answer",
      `${photoBanner("debate", "The moderator asks", question, `${dates[g.t]} · ${general() ? "General election" : g.people.filter((p) => p.active).length + 1 + " candidates"} · ${g.prepared ? "Prepared" : "Unrehearsed"}`)}<p>Your platform favors “${options[g.platform[k] + 1]}”. ${signatureOn(k) && !signatureOn(k).broken ? "This is a signature issue: holding firm plays to your strengths. Reversing is risky, and will cost you support everywhere." : "Changing course costs credibility."} Pivoting raises ${money(genCash(250, 3))}.</p><div class=debateGrid>` +
        join(options.map((x, i) => button(`<span>${x}</span>${mark(i)}`, "answerDebate(" + i + ")"))) +
        "</div>",
    );
  modal(
    "Rebuttal · " + rival,
    `${photoBanner("debate", rival + " responds", "“" + rebuttalLine(choice === 3 ? 2 : choice !== g.platform[k] + 1 ? 1 : 0) + "”", `You chose “${options[choice]}”.`)}
 <p>${g.prepared ? "You’ve rehearsed for this." : "You haven’t rehearsed."} High fatigue hurts delivery.${edge ? ` ${rival} is a ${edge < 0 ? "strong" : "weak"} debater.` : ""} A strong performance boosts momentum and helps win endorsements.</p><div class=debateOpts>${join(
   [
     ["Explain the details", "Safe. Only impresses if you’ve rehearsed"],
     ["Go on offense", "Risky. It can win the night or backfire, and it costs you rapport"],
     ["Offer a compromise", "Safe. A small gain, and it improves rapport"],
   ].map(
     ([title, note], i) =>
       `<button onclick="closingDesk(${i})"><b>${title}</b><p>${note}</p></button>`,
   ),
 )}</div>`,
  );
}
function answerDebate(i) {
  g.onStage = i;
  saveTrail();
  openDebate();
}
function debate(choice, tactic = 0, closing = null) {
  if (g.debated===g.t || !debateSlots.includes(g.t)) return;
  const [topic, , k] = debateTopic(g.t),
    rival = general()
      ? null
      : g.people.filter((p) => p.active).sort((a, b) => b.power - a.power)[0];
  let score =
    (choice === 3 ? -2 : g.platform[k] === choice - 1 ? (activeSignature(k) ? 3 : 2) : activeSignature(k) ? -3 : -1) +
    (g.prepared ? 2 : 0) -
    fatigueLevel();
  score += (g.dossier?.speech||0) + skill(1) - 1 + debateEdge(careerTraits(g.launchPlan?.career));
  score += [g.prepared ? 2 : 0, noise(g.t + 70) > 0 ? 4 : -3, 1][tactic];
  score += closingEffect(closing,rival,choice,k) + rivalDebate(rival);
  score = insiderDebateScore(score);
  if (score >= 5 && localProfile(g.launchPlan)) g.mayorDebates=(g.mayorDebates||0)+1;
  if (score >= 5) award("stage");
  if (choice === 3) g.cash += genCash(250, 3);
  else g.platform[k] = choice - 1;
  checkPledges();
  if (rival) {
    rival.relation += [0, -1, 1][tactic];
    if (tactic) rival.record.push(g.year+" · "+(tactic===1?"Attacked by ":"Reached a compromise with ")+g.name+" on "+topic);
    rival.power *= 1 - score * 0.012;
  }
  g.m += score;
  g.debated = g.t;
  const slotIdx = debateSlots.indexOf(g.t);
  if (slotIdx >= 0) (g.debatedTopics ??= [])[slotIdx] = k;
  g.onStage = null;
  g.prepared = false;
  let record =
    g.year +
    " · " +
    dates[g.t] +
    " · " +
    topic +
    " vs " +
    (rival?.name || g.rival) +
    " · " +
    [issues[k][1], "Balanced", issues[k][2], "Pivot"][choice] +
    " · " +
    ["Details", "Attack", "Compromise"][tactic] +
    " · " +
    (score >= 0 ? "+" : "") +
    score +
    " momentum";
  if (closing!=null) record += " · "+(closing===1 && !rival?"Stand by your platform":closings[closing][0]);
  (g.debateLog ??= []).push(record);
  g.clips.unshift([dates[g.t],"Debate desk",record]);
  g.history.push(record);
  g.debateScore = score;
  dialog.close();
  advance();
}
function officialName(n) {
  const first =
    "Ari Avery Cameron Casey Drew Ellis Finley Frankie Harper Jamie Jo Jules Kai Kendall Lane Logan Marley Max Noel Parker Payton Quinn Reese Riley Robin Rowan Sage Sam Sidney Skyler Taylor Wesley".split(
      " ",
    );
  const last =
    "Abbott Adams Banks Bell Brooks Carter Chen Cole Davis Diaz Grant Green Hall Jones Khan Lee Lewis Lin Mills Nguyen Owens Park Patel Reed Reyes Shah Singh Stone Torres Walker Wilson Young".split(
      " ",
    );
  let key = (n * 317 + g.worldSeed + g.year * 7) >>> 0;
  return first[key % 32] + " " + last[Math.floor(key / 32) % 32];
}
function seedOffices() {
  if (g.offices) return;
  g.realStart = g.year === 2028 && !g.world;
  let seq = 0;
  g.offices = states.map((s, i) => {
    let lean = sum(s.cs, (c) => c.d * c.n) / sum(s.cs, (c) => c.n);
    let seats =
      s.code === "DC"
        ? ["Mayor"]
        : [
            "Governor",
            "Senator",
            "Senator",
            ...Array.from({ length: s.ev - 2 }, (_, j) => "House " + (j + 1)),
          ];
    let rows = g.realStart
      ? incoming[s.name]
      : seats.map((role) => {
          const n = seq++,
            draw = Math.sin((g.worldSeed + 17) * 13 + n * 71) * 43531;
          return [
            role,
            officialName(n),
            draw - Math.floor(draw) < lean ? "D" : "R",
          ];
        });
    return rows.map(([role, name, party], j) => ({
      role,
      // A member moving up to another office leaves the old seat to a simulated successor.
      name:
        rows.slice(0, j).some((row) => row[1] === name)
          ? officialName(i + 600) + " (simulated successor)"
          : name,
      party,
      code: s.code,
      id: i + "-" + j,
    }));
  });
}
const allied = (x) =>
  x.party === (g.p ? "R" : "D") || (!g.p && x.party === "I");
function officials(i = stateIndex) {
  const list = g.offices[i],
    s = states[i],
    locked = g.done || g.watch || (!general() && g.primary[s.code]),
    endorsed = list.filter((x) => x.backing).length,
    contacted = list.filter((x) => !x.backing && x.contact).length;
  modal(
    "Elected officials · " + s.name,
    `<select style="width:100%" onchange="officials(+this.value)">${join(states.map((st, j) => '<option value="' + j + '" ' + (j === i ? "selected" : "") + ">" + st.name + "</option>"))}</select>
 <p><b>${s.name}:</b> ${list.length} officials · ${endorsed} endorsed · ${contacted} in talks${locked ? " · Primary settled" : ""}</p>
 <p>Every officeholder is fictional. ${g.realStart ? "Parties and seats start from the real 2026 results, with later changes simulated." : "This world’s officials are generated for it."} All endorsements, races and votes from here are simulated.</p>
 <p>${g.ap} actions left · All negotiations and requests are fictional. Meet once to open talks. Build trust for unconditional support or offer a commitment. Cross-party talks take longer.</p>
 ${button("Review promises", "dealBook()")}
 ${join(
   list.map((x, j) => {
     const t = termsFor(i, j);
     return `<div class="row line"><span>${portrait(x.name)}<b>${x.name} (${x.party})</b><br>${x.role}${x.role.startsWith("House") ? "" : " · up in " + nextRace(x, j)} · ${x.backing ? "Endorsed in game" : x.walked ? "Withdrew support" : (x.contact || 0) + " / " + (threshold(x) + 1) + " trust"}<p>${t.policy}${t.favor ? " · Aligned pledge" : ""}</p></span>${x.you ? "<b>You</b>" : button(x.contact ? "Negotiate" : "Meet · 1 action", (x.contact ? "offerPanel(" : "meet(") + i + "," + j + ")", locked || !canTalk(x) || (!x.contact && !g.ap))}</div>`;
   }),
 )}`,
  );
}
function threshold(x) {
  const [i, j] = x.id.split("-").map(Number),
    t = termsFor(i, j);
  const cold = commitments().some(
    (d) =>
      !d.broken &&
      d.kind === "policy" &&
      d.issue === t.issue &&
      d.side !== t.side,
  );
  const leak = commitments().some((d) => d.exposed && d.kind === "role");
  return Math.max(
    1,
    (x.role.startsWith("House") ? 1 : x.role === "Senator" ? 2 : 3) +
      (allied(x) ? 0 : 2) +
      Number(leak) +
      Number(cold) +
      (allied(x) ? launchTrust() : 0) -
      Number(t.favor),
  );
}
function meet(i, j) {
  let x = g.offices[i][j];
  if (
    !g.ap ||
    x.backing ||
    g.watch ||
    g.done ||
    (!general() && g.primary[x.code])
  )
    return;
  g.ap--;
  x.contact =
    (x.contact || 0) +
    (g.trait === 2 || skill(7) > 1 ? 1 : 0) +
    teamBonus("trust") +
    (g.debateScore >= 4 ? 2 : 1);
  render();
  offerPanel(i, j);
}
// States in each Senate class. Class 3 votes in 2028, Class 1 in 2030 and Class 2 in 2032.
const senateClasses = [
  "AZ CA CT DE FL HI IN ME MD MA MI MN MS MO MT NE NV NJ NM NY ND OH PA RI TN TX UT VT VA WA WV WI WY",
  "AL AK AR CO DE GA ID IL IA KS KY LA ME MA MI MN MS MT NE NH NJ NM NC OK OR RI SC SD TN TX VA WV WY",
  "AL AK AZ AR CA CO CT FL GA HI ID IL IN IA KS KY LA MD MO NV NH NY NC ND OH OK OR PA SC SD UT VT WA WI",
].map((list) => list.split(" "));
// Offices list each state's lower class first, at index 1, as officials.js does.
const senateClass = (code, j) =>
  [1, 2, 3].filter((k) => senateClasses[k - 1].includes(code))[j - 1];
function senateUp(code, j, year, name) {
  const k = senateClass(code, j);
  // Tennessee's new governor was a senator, so 2028 fills the last two years of that term.
  if (g.realStart && year === 2028 && code === "TN" && k === 1 && !(name === risingSenator("TN")[1] && g.midterm && g.offices[codes.indexOf("TN")][0].name !== name)) return true;
  return k === { 0: 3, 2: 1, 4: 2 }[year % 6];
}
// Last November that Congress was elected. Saves from before this field work it out from the campaign.
function congressThrough() {
  if (g.congressYear) return g.congressYear;
  if (g.gov) return g.year + (g.termYear > 2 ? 2 : 0);
  return g.done && general() ? g.year : g.year - 2;
}
// Runs any congressional election that the player's own story skipped, such as a midterm after a loss.
function catchUpCongress(midterm) {
  if (congressThrough() < g.year) downBallot();
  if (midterm && congressThrough() < g.year + 2) downBallot(true);
}
// Governors serve four years, except in New Hampshire and Vermont, which vote every two.
// States not listed here, and the D.C. mayor, vote in midterm years.
const governorYears = { 0: "DE IN MO MT NC ND NH UT VT WA WV", 1: "NJ VA", 3: "KY LA MS" };
function governorUp(code, year) {
  const listed = (k) => governorYears[k].split(" ").includes(code);
  if (code === "NH" || code === "VT") return year % 2 === 0;
  return year % 4 === 2 ? ![0, 1, 3].some(listed) : listed(year % 4);
}
// States whose governors are term-limited or retiring at their next election, as of December 2026.
const openSeats = { 2027: "KY MS", 2028: "MT UT", 2030: "AZ AR HI MD NE OR PA" };
// Virginia never allows two terms in a row.
const openSeat = (code, year) =>
  code === "VA" || !!(g.realStart && openSeats[year]?.split(" ").includes(code));
function seatUp(x, j, year) {
  if (x.role.startsWith("House")) return year % 2 === 0;
  if (x.role !== "Senator") return governorUp(x.code, year);
  // Minnesota's new governor was a senator too. The appointed replacement serves until a November 2027 election.
  if (year % 2) return g.realStart && year === 2027 && x.code === "MN" && senateClass("MN", j) === 1 && x.name !== risingSenator("MN")[1] && !x.you;
  return senateUp(x.code, j, year, x.name);
}
// Last odd year whose elections were held. Saves from before this field work it out.
function oddYearThrough() {
  if (g.oddYear) return g.oddYear;
  if (g.gov) return g.year + (g.termYear > 2 ? 1 : -1);
  return g.year - (launchWindow() ? 3 : 1);
}
function nextRace(x, j) {
  let year = Math.min(oddYearThrough() + 2, Math.max(g.year, congressThrough() + 2));
  while (year <= (year % 2 ? oddYearThrough() : congressThrough()) || !seatUp(x, j, year)) year++;
  return year;
}
// The Democratic share a state gives its down-ballot candidates that year.
function seatLean(s, year) {
  const prior = sum(s.cs, (c) => c.d * c.n) / sum(s.cs, (c) => c.n);
  // Without the player in office, other years follow the state's usual lean.
  const result = year === g.year || g.gov ? g.final[s.code]?.q : null;
  const presidential = result ?? (g.p ? 1 - prior : prior);
  const lean = 0.5 * prior + 0.5 * (g.p ? 1 - presidential : presidential);
  return lean + (g.gov && year > g.year ? ((g.approval - 54) * 0.005 + (g.desk?.trips || 0) * deskRules.tour / 100) * (g.p ? -1 : 1) : 0);
}
function electSeat(x, seat, lean, year, district = -1) {
  const [luck, names] = { 0: [0, 0], 1: [7, 131], 2: [5, 87], 3: [9, 173] }[year % 4];
  const vote = district >= 0 && houseMapChosen() != null && Number.isFinite(districtLean(x.code,district)) ? districtVote(x.code, district, lean, seat, x.party, luck) :
    lean +
    (x.party === "R" ? -0.09 : 0.09) +
    noise(seat * 11 + luck) * (x.role.startsWith("House") ? 0.56 : 0.32);
  const flips = vote >= 0.5 === (x.party === "R");
  // Someone running for president gives up the seat instead of running for it again.
  if (!flips && !x.you && !(x.role === "Governor" && openSeat(x.code, year))) return;
  delete x.you;
  x.party = flips ? (vote >= 0.5 ? "D" : "R") : x.party;
  x.name = officialName(seat + 300 + names);
  x.walked = false;
  x.contact = 0;
  x.backing = false;
}
function runOddYears(through) {
  for (let year = oddYearThrough() + 2; year <= through; year += 2) {
    const winners = [];
    let seat = 0;
    states.forEach((s, i) =>
      g.offices[i].forEach((x, j) => {
        const n = seat++;
        if (!seatUp(x, j, year)) return;
        electSeat(x, n, seatLean(s, year), year);
        winners.push(`${s.name}${x.role === "Senator" ? " Senate" : ""}: ${x.name} (${x.party})`);
      }),
    );
    g.oddYear = year;
    const report = "Off-year elections · " + winners.join(" · ");
    g.history.push(year + " · " + report);
    g.clips.unshift(["Nov " + year, "Election results", report]);
  }
}
function downBallot(midterm = false) {
  const year = g.year + (midterm ? 2 : 0);
  runOddYears(year - 1);
  g.congressYear = year;
  let n = 0;
  g.legislators = [];
  for (let [i, s] of states.entries()) {
    const lean = seatLean(s, year);
    for (let [j, x] of g.offices[i].entries()) {
      let seat = n++;
      let house = x.role.startsWith("House"),
        senate = x.role === "Senator";
      if (seatUp(x, j, year)) electSeat(x, seat, lean, year, house ? j - g.offices[i].findIndex((o) => o.role.startsWith("House")) : -1);
      if (house || senate)
        g.legislators.push({ ...x, lean: Math.random(), loyal: Math.random() });
    }
  }
  g.legislators.sort(
    (a, b) =>
      Number(a.role === "Senator") - Number(b.role === "Senator") ||
      Number(allied(b)) - Number(allied(a)),
  );
  g.house = g.legislators.slice(0, 435).filter(allied).length;
  g.senators = g.legislators.slice(435).filter(allied).length;
  g.history.push(
    g.year +
      (midterm ? 2 : 0) +
      " · Simulated Congress · " +
      g.house +
      " allied House seats and " +
      g.senators +
      " Senate seats",
  );
}
function advance() {
  clearToast(true);
  if (launchWindow()) {
    const weekLine = runWeek();
    runOddYears(g.year - 1);
    g.firstReleases = true;
    if (layer === 2) layer = 1;
    g.ap = g.staff.includes(0) ? 5 : 4;
    render();
    if (weekLine) showToast("Your rallies: " + weekLine);
    return;
  }
  if (g.done) return nextChapter();
  if (g.t === 18) {
    runWeek();
    return beginNight();
  }
  if (
    !general() &&
    g.rules === 4 &&
    !g.watch &&
    !g.filed?.[g.t] &&
    rounds[g.t].length &&
    g.waived !== g.t
  )
    return modal(
      "Ballot deadline",
      "<p>Ending this turn without filing gives you zero votes in these contests.</p>" +
        button("File now", "ballotDesk()", !g.ap) +
        button("Skip these contests", "g.waived=g.t;dialog.close();advance()"),
    );
  if (!g.watch && debateSlots.includes(g.t) && g.debated !== g.t) {
    if (!missesDebate()) return openDebate();
    skipDebate();
  }
  settle();
  const quiet = !g.watch && !g.convention && !g.done && g.lastRecap && general() && !recapNeedsAnswer(g.lastRecap);
  g.recapInline = !!quiet;
  render();
  if (!quiet && !g.watch && !g.done && g.lastRecap && (!g.convention || g.lastRecap.phase === "primary")) showTurnRecap();
}
// A recap only needs its own window when something in it asks for a response.
const recapNeedsAnswer = (r) => !!((r.surprise && surpriseOpen()) || (r.shady && scandalOpen()) || r.crisis);
// The fall recap as a card on HQ: the main numbers, the stories, and the full recap one click away.
function recapCard() {
  const r = g.lastRecap;
  if (!g.recapInline || !r || g.done || g.watch || !general()) return "";
  const mEnd = r.mEnd ?? g.m,
    signed = (n) => (n >= 0 ? "+" : "") + n,
    lines = [
      r.debateLine && "Debate: " + r.debateLine,
      r.eventLabel && `${r.eventLabel}: ${signed(r.eventDelta)} momentum`,
      r.quiet,
      r.rivalAd,
      r.fall && "Fall budget: " + r.fall,
    ].filter(Boolean);
  return `<section class="coach recapCard"><div><small>Last turn · ${r.date}</small><h2>Momentum ${signed(mEnd)} (${signed(r.mDelta)} this turn) · Cash ${money(g.cash)}</h2>${lines.map((x) => `<p>${x}</p>`).join("")}</div><div class=coachActs>${button("Full recap", "showTurnRecap()")}<button class=link onclick="g.recapInline=false;render()">Hide</button></div></section>`;
}
function convention() {
  let a = totals(),
    settled = Math.max(...a) >= majority(),
    rivalWon = settled && leaderIndex(a) !== 0;
  $("main").innerHTML =
    `${photoBanner("floor", `${g.year} ${g.partyLabel} National Convention${hostCity() ? " · " + hostCity()[0] : ""}`, rivalWon ? names()[leaderIndex(a)] + " wins the nomination" : settled ? "The nomination is yours" : "Contested convention", rivalWon ? `Your campaign ends on the convention floor, ${fmt(majority() - a[0])} delegates short of a majority.` : settled ? `You have the ${fmt(majority())} delegates you need. Now pick a running mate.` : `Nobody has the ${fmt(majority())} delegates needed. The floor decides.`, "h1")}<article class="pad conventionPage">${rivalWon ? "<h2>How the race was run</h2>" + primaryRecap() : ""}<p>${rivalWon ? names()[leaderIndex(a)] + " clinched a first-ballot majority before the convention opened." : `First ballot · ${fmt(majority())} needed. If negotiations leave a deadlock, ${g.p ? "unbound" : "automatic"} delegates join the next ballot and the majority rises. On a contested ballot, withdrawn delegates follow endorsements, and a rival you pick brings their delegates unless they won more than you did or already endorsed someone else. A majority on the first ballot stands.`}</p>${rivalWon ? "" : `<div class=convCols><div>${g.watch ? "" : floorPanel(a)}${settled ? "" : cabinetTalk()}</div><div>`}${rivalWon ? "" : `<h2>Pick your running mate</h2><p>${g.watch ? "" : `${g.ap} action${g.ap === 1 ? "" : "s"} left · ${money(g.cash)}. Interviews here use actions from your first week of the fall campaign.`}</p>${vpBoard()}</div></div>`}<div class=actions>${rivalWon ? button("Concede nomination →", "nominate(0)").replace("<button ", "<button class=gold ") : ""}</div>${rivalWon ? "" : `<details class=raceSoFar><summary>How the race was run</summary>${primaryRecap()}</details>`}</article>`;
}
// A rival who won more delegates than you won't hand them over.
const leadsYou = (i) => totals()[i + 1] > totals()[0];
// Quitting rivals weigh delegates won, shared politics, rapport with you and luck.
// Returns 0 for you, or a rival's index plus one.
function endorsementChoice(p, allies) {
  const won = totals(),
    index = (x) => g.people.indexOf(x) + 1,
    top = Math.max(1, won[0], ...allies.map((x) => won[index(x)]));
  const appeal = (ideology, delegates, rapport) =>
    2 * (delegates / top) ** 2 -
    0.6 * Math.abs(ideology - p.ideology) +
    0.8 * clamp(rapport, -3, 3) +
    0.8 * Math.random();
  let best = 0,
    high = appeal(g.ideology, won[0], p.relation);
  for (const x of allies) {
    const score = appeal(x.ideology, won[index(x)], p.backer===index(x)-1?1:0);
    if (score > high) {
      high = score;
      best = index(x);
    }
  }
  return best;
}
function nominate(i, auto = false) {
  let a = totals(),
    // A number is a rival. A string is a shortlist key, for a rival or an official.
    key = typeof i === "string" ? i : "p" + i,
    p = key[0] === "p" ? g.people[+key.slice(1)] : null;
  if (p) i = +key.slice(1);
  const joins = !!p && vpBrings(i),
    runner = vpRunnerUp(),
    snubbed = runner && runner !== key ? vpPerson(runner).name : null;
  const clinched = Math.max(...a) >= majority();
  if (Math.max(...a) < majority()) {
    // Resolve withdrawn-rival endorsement chains first, redirecting pledged and joining rivals to the player.
    const toPlayer = new Set();
    if (g.pledge != null) toPlayer.add(g.pledge + 1);
    if (joins) toPlayer.add(i + 1);
    for (let j = 0; j < g.people.length; j++) {
      if (toPlayer.has(j + 1) || g.people[j].endorse == null) continue;
      let k = g.people[j].endorse,
        hops = 0;
      while (k && !toPlayer.has(k) && g.people[k - 1].endorse != null && hops++ < 8)
        k = g.people[k - 1].endorse;
      const dest = toPlayer.has(k) ? 0 : k;
      a[dest] += a[j + 1];
      a[j + 1] = 0;
    }
    for (const idx of toPlayer) {
      a[0] += a[idx];
      a[idx] = 0;
    }
  }
  g.convention = false;
  if(g.season && Math.max(...a)<majority()){
    const reserve=Math.round(poolSize()*(g.p ? .03 : .12))
    const bloc=proportional(reserve,a.map((v,j)=>v*Math.max(.25,1+(j?g.people[j-1].trust/100:skill(7)*.2))),0,g.year+101)
    a=a.map((v,j)=>v+bloc[j])
    g.history.push(g.year+" · Second ballot · "+reserve+" "+(g.p?"unbound":"automatic")+" delegates joined · "+a[0]+" for "+g.name)
    g.ballotTarget=Math.floor((poolSize()+reserve)/2)+1
  }
  const target=g.ballotTarget||majority()
  let elimStep = 0;
  while (Math.max(...a) < target) {
    const running = a.map((v, idx) => idx).filter((idx) => a[idx] > 0);
    if (running.length <= 2) break;
    const low = Math.min(...running.map((idx) => a[idx]));
    const lowTied = running.filter((idx) => a[idx] === low);
    const out =
      lowTied.length > 1
        ? lowTied[Math.floor((noise(g.year + 503 + elimStep * 13) + 0.5) * lowTied.length) % lowTied.length]
        : lowTied[0];
    elimStep++;
    const transfer = proportional(
      a[out],
      a.map((v, idx) =>
        idx === out ? 0 : v * (idx === 0 ? 1 + skill(7) * 0.15 : 1),
      ),
      0,
      g.year + 607 + elimStep * 17,
    );
    a[out] = 0;
    transfer.forEach((x, idx) => (a[idx] += x));
    g.history.push(
      g.year + " · Convention ballot · " + names()[out] + " eliminated",
    );
  }
  const tied = a.flatMap((v, j) => v > 0 && v === Math.max(...a) ? [j] : []);
  if (tied.length === 2 && a[tied[0]] < target) {
    const [left, right] = tied;
    // Preserve the rapport rule for the player. Rival ties use a seeded draw.
    const pick = left === 0
      ? (g.people[right - 1].relation > 0 ? left : right)
      : (noise(g.year + 311) < 0 ? left : right);
    a[pick]++;
    a[pick === left ? right : left]--;
    g.history.push("Tie broken by one delegate switching to " + names()[pick]);
  }
  let win = a[0] >= target;g.ballotTarget=null;
  g.history.push(g.year + " nomination · " + names()[leaderIndex(a)]);
  for (let x of g.people)
    x.record.push(
      g.year + " · " + totals()[g.people.indexOf(x) + 1] + " delegates",
    );
  if (win) {
    // Someone you promised a Cabinet job has no shortlist entry, so older rules apply to them.
    const change = vpPerson(key) ? joinTicket(key, snubbed) : 0;
    g.mate = p ? p.name : g.running.name;
    g.ticket = p ? p.home : g.running.code;
    if (p) p.relation += 2;
    g.news.push(g.mate + " joins the ticket.");
    const rivalPick = opponents()[Math.floor((noise(g.year + 77) + 0.5) * 3)];
    g.rival = rivalPick.name;
    g.opponentShift = rivalPick.type[3] / 100;
    g.news.push("Opposing nominee · " + g.rival + " · " + rivalPick.type[0]);
    g.t = 12;
    g.cash += scaleCash(20000);
    startFall();
    g.oppoCount = 0;
    g.oppoTurn = null;
    g.boost = {};
    g.focus = null;
    g.tour = null;
    g.surprise = null;
    g.aired = {};
    g.offices.flat().forEach((x) => {
      if (x.backing) x.carried = true;
      if (x.backing)
        g.boost[x.code] =
          (g.boost[x.code] || 0) +
          (x.role.startsWith("House")
            ? 0.005
            : x.role === "Senator"
              ? 0.0125
              : 0.02);
    });
    conventionHost();
    g.m = clamp(g.m, -5, 6);
    if (!auto && !g.watch) {
      conventionBenefit();
      nominationMedals(clinched);
    }
    g.m += change;
    // Primary attack ads stop here. The one behind them may be your running mate now.
    if (g.rivals) g.rivals.attack = null;
    g.dealAttack = null;
    attackDeal();
    for (let k in g.field) g.field[k] *= 0.5;
    stateIndex = 38;
    zoom = false;
    county = -1;
    layer = 1;
  } else {
    g.partyWinner=leaderIndex(a.slice(1));
    g.failedBid=true;
    g.done = true;
    g.news.push(g.history.at(-1));
  }
  if (!auto) {
    render();
    if (!win) nominationLost(names()[leaderIndex(a)], !clinched);
  }
}
// A rival who clinched early already showed the full recap on the convention page.
function nominationLost(winner, full = true) {
  const own = totals()[0],
    backing = g.people.filter((p) => p.endorse === 0).length;
  modal(
    "The race is over",
    `${photoBanner("floor", g.year + " " + g.partyLabel + " nominee", winner + " wins the nomination")}${full ? primaryRecap() : ""}<p>You won ${fmt(own)} of the ${fmt(majority())} delegates needed. ${backing ? backing + (backing === 1 ? " rival" : " rivals") + " who quit backed you." : "No rival who quit backed you."}</p><p>To win next time, take more early states and use Build alliance in Field &amp; news before rivals quit.</p><button class=gold onclick="nextChapter()">Plan next chapter</button>`,
  );
}
function simulate() {
  while (!g.done && g.t < 18) {
    if (g.convention) {
      let a = totals().slice(1);
      nominate(leaderIndex(a), true);
    } else settle();
  }
  if (g.done) render();
  else beginNight();
}
function pathDesk() {
  pause();
  night();
  let ps = states.map(live);
  let called = sum(ps, (r) => (r.called ? r.won : 0));
  modal(
    "Path to 270",
    `<p>Test a combination of uncalled states. Your picks do not change the count.</p><h2 id=pathScore></h2><div class=options>${join(states.map((s, i) => (ps[i].called ? "" : "<label class=pick><input type=checkbox value=" + s.ev + " " + (ps[i].won ? "checked" : "") + ' onchange="pathScore(' + called + ')">' + s.code + " · " + s.ev + " EV</label>")))}</div>`,
  );
  pathScore(called);
}
function pathScore(called) {
  let n =
    called +
    sum(
      Array.from(document.querySelectorAll(".pick input:checked")),
      (x) => +x.value,
    );
  $("#pathScore").textContent =
    n + " EV · " + (n >= 270 ? "Majority" : 270 - n + " needed");
}
function beginNight() {
  takeForecast();
  for (let s of states) g.final[s.code] = poll(s, true);
  g.callLog=[]; g.night = 0;
  layer = 0;
  zoom = false;
  county = -1;
  render();
}
let timer;
function tick() {
  g.night = Math.min(20, g.night + 1);
  render();
}
function pause() {
  clearInterval(timer);
  timer = null;
}
// Election night runs from 6 PM to 4 AM ET in half-hour steps.
const nightRules = {
  count: 9, // Steps a state takes to count
  swing: 0.57, // How far early batches can mislead in a tied state
  calm: 0.07, // Final margin where that is mostly gone, so a called state rarely shows the loser ahead
  least: 0.12,
  // The desk calls a state this many steps after its polls close once the final margin is this big. Closer states wait for the count.
  calls: [[0.2, 1], [0.12, 3], [0.08, 5], [0.05, 7]],
};
function live(s) {
  let result = g.final[s.code],
    delay = Math.round((closing[s.code] - 18) * 2),
    // The last polls close late, so those states count faster to finish by 4 AM.
    length = Math.min(nightRules.count, 18 - delay),
    ranked = result.v.slice().sort((a, b) => b - a),
    gap = (ranked[0] - ranked[1]) / result.n,
    swing = Math.max(nightRules.least, nightRules.swing * (1 - gap / nightRules.calm));
  let rows = result.rows.map((r, i) => {
    let t = clamp((g.night - delay - (i % 4) * 0.6) / length);
    let mailFirst = states.indexOf(s) % 2 === 0;
    let v = r.v.map((n, j) =>
      Math.round(
        n *
          clamp(
            t +
              (j === 2
                ? 0
                : ((j === 0) !== !!g.p ? 1 : -1) *
                  (mailFirst ? 1 : -1) *
                  swing *
                  t *
                  (1 - t)),
          ),
      ),
    );
    let n = sum(v, (x) => x);
    return { v, n, y: v[0], q: v[0] / (n || 1) };
  });
  let r = tally(rows, s),
    left = result.n - r.n;
  const callable = g.settings[7] !== 2 && g.third !== 2 && r.n > 0,
    lead = r.v.slice().sort((a, b) => b - a),
    wait = nightRules.calls.find(([size]) => gap >= size)?.[1];
  r.called = (callable && (lead[0] - lead[1] > left || g.night >= delay + wait)) || !left;
  // A projection always names the final winner, even if the early count is behind.
  if (r.called && left) {
    r.a = result.a.slice();
    r.won = result.won;
  }
  r.left = left;
  return r;
}
function night() {
  let ps = states.map(live),
    s = states[stateIndex],
    r = ps[stateIndex],
    a = county < 0 ? r : r.rows[county],
    finished = g.night === 20;
  let totals = names().map((_, i) => sum(ps, (r) => (r.called ? r.a[i] : 0)));
  let total = sum(ps, (r) => r.n),
    left = sum(ps, (r) => r.left),
    unclaimed = 538 - sum(totals, (x) => x);
  if (finished) pause();
  nightSound(ps.filter((r) => r.called).length, finished, finished && (g.settings[7] === 1 ? nationalWinner() : score() >= 270));
  let forecast =
    Array.from({ length: 200 }, (_, k) =>
      sum(ps, (r) => {
        if (r.called) return r.won;
        let index = ps.indexOf(r),
          s = states[index],
          reported = r.n / (r.left + r.n);
        let baseShare =
          sum(s.cs, (c) => c.n * (g.p ? 1 - c.d : c.d)) / sum(s.cs, (c) => c.n);
        let prior =
          g.role === 3
            ? 0.5 + (0.3 - 0.7 * Math.max(baseShare, 1 - baseShare)) / 2
            : baseShare;
        let edge =
          (prior - 0.5) * (1 - reported) + (mapShare(r) - 0.5) * reported;
        return edge +
          (noise(k * 100 + index) * 0.2 + noise(k) * 0.06) * (1 - reported) >
          0
          ? s.ev
          : 0;
      }),
    ).filter((v) => v >= 270).length / 200;
  const report1600 = deskReport(ps);
  let needed = Math.ceil((r.left - margin(r) + 1) / 2);
  $("main").innerHTML =
    `<div class="hero row"><div><div class=label>${g.year} · Election desk · ET</div><h1>${(18 + Math.floor(g.night / 2)) % 24}:${g.night % 2 ? "30" : "00"} · ${pct(total / (total + left))} counted</h1></div><div class=tools>${finished ? button("Certify results", "certify()") : button(timer ? "Pause" : "Play", "toggleNight()") + button("+30 min", "tick()") + button("Path to 270", "pathDesk()") + button("Finish count", "g.night=20;render()")}</div></div>
 ${resultsWire(ps, finished)}${liveBoard(ps,totals)}${report1600}${nightResearch(ps)}<article class=pad><h3>${["Electoral College", "National plurality · EV shown for reference", "Proportional electoral votes"][g.settings[7]]}</h3><p>Popular vote · ${names()
   .map((n, i) => n + " " + fmt(sum(ps, (r) => r.v[i])) + (total ? " (" + pct(sum(ps, (r) => r.v[i]) / total) + ")" : ""))
   .join(
     " · ",
   )}</p><div class=tools>${join(names().map((n, i) => "<b>" + n + " · " + totals[i] + " EV</b>"))} <span>${unclaimed ? `${unclaimed} uncalled · ${Math.max(0, 270 - totals[0])} needed` : "All states called"}</span></div><progress max=538 value=${totals[0]} style="accent-color:${nightSide(0)[2]}"></progress><p>Modeled chance of 270 · ${pct(forecast)} · 200 simulations using prior lean and current leads</p><p>${fmt(left)} ballots outstanding · Simulated mail and in-person batches report in different orders. Clear winners are called soon after the polls close. Close states wait until a lead exceeds the remaining ballots. Ranked races wait for all returns.</p></article>
 <section class=grid><article class=map><svg id=atlas viewBox="-12 -5 1018 632"></svg>${button("← National map", "home()")}</article>
 <article class=pad><h2>${s.name} · ${s.ev} EV</h2><p>${r.called ? (r.left ? "Projected for " : "Called for ") + names()[leaderIndex(r.a)] : "Counting"} · ${fmt(r.left)} outstanding</p><select onchange="choose(stateIndex,+this.value)"><option value=-1>Statewide</option>${join(s.cs.map((c, i) => `<option value=${i} ${county === i ? "selected" : ""}>${c.name}</option>`))}</select>${shares(a)}<p>${fmt(a.n)} votes counted · ${fmt((county < 0 ? g.final[s.code] : g.final[s.code].rows[county]).n - a.n)} left</p>${r.left && !r.called && !g.third ? "<p>To win this state you need " + (needed <= 0 ? "no more votes" : needed > r.left ? "more votes than remain" : pct(needed / r.left) + " of outstanding ballots") + ".</p>" : ""}<hr><h3>Closest reporting states</h3>${join(
   states
     .filter((s, i) => ps[i].n)
     .sort(
       (a, b) =>
         Math.abs(mapShare(ps[states.indexOf(a)]) - 0.5) -
         Math.abs(mapShare(ps[states.indexOf(b)]) - 0.5),
     )
     .slice(0, 6)
     .map((s) =>
       button(
         s.code + " · " + fmt(margin(ps[states.indexOf(s)])),
         "choose(" + states.indexOf(s) + ")",
       ),
     ),
 )}</article></section>`;
  draw(ps);
}
function toggleNight() {
  if (timer) pause();
  else timer = setInterval(tick, 1400);
  render();
}
function certify() {
  pause();
  g.night = null;
  g.done = true;
  let close = states.filter(
    (s) => Math.abs(margin(g.final[s.code])) / g.final[s.code].n < 0.005,
  );
  for (let s of close) {
    let r = g.final[s.code],
      x = r.rows.slice().sort((a, b) => b.n - a.n)[0],
      opp = r.v.slice(1).reduce((best, v, idx) => (v > r.v[best] ? idx + 1 : best), 1),
      delta = Math.round(noise(s.ev) * Math.min(r.n * 0.0004, x.v[0], x.v[opp]));
    x.v[0] += delta;
    x.v[opp] -= delta;
    x.y = x.v[0];
    x.q = x.y / x.n;
    g.final[s.code] = tally(r.rows, s);
  }
  let ev = score();
  if (g.settings[7] === 1)
    g.history.push("National plurality · " + nationalPoll());
  g.history.push(
    g.year +
      " presidential election · " +
      ev +
      " EV · " +
      close.length +
      (close.length === 1 ? " recount" : " recounts"),
  );
  g.certifiedResult = g.history.at(-1);
  g.news.push(g.certifiedResult);
  g.won = g.settings[7] === 1 ? nationalWinner() : ev >= 270;
  if(!g.won)g.failedBid=true;
  // Read the mood before the White House changes hands, because its effect depends on who held it.
  g.moodResult = moodRecap();
  if (g.moodResult) g.history.push(g.year + " · " + g.moodResult);
  setPresident(g.won ? g.p : 1 - g.p);
  if (g.won) vacateOwnSeat();
  downBallot();
  historicRecord();
  electionMedals(ev);
  if (g.scenario?.year===g.year) {
    const r=g.final[g.scenario.code];
    g.scenario.complete=g.won && r.v[0]>Math.max(...r.v.slice(1));
    if (g.scenario.complete) {
      award("challenge");
      recordEraWin(g.scenario.year, g.scenario.title, g.name, ev);
    }
    g.library.at(-1).challenge+=g.scenario.complete?" · Completed":" · Missed";
  }
  render();
  nextChapter(true);
}
function nextChapter(celebrate = false) {
  // November gets a full screen. The rest of this covers nominations and campaigns that end early.
  if (general() && states.every((s) => g.final?.[s.code])) return finalScreen(celebrate);
  modal(
    g.won
      ? "Elected president"
      : general()
        ? "Presidential race lost"
        : "Nomination lost",
    "<p>" +
      (general() ? (g.certifiedResult || g.history.slice(-2).join("<br>")) : g.history.at(-1)) +
      "</p>" +
      (g.won && company(g.person, g.year) ? groupPortrait(g.person, currentAge(), g.look, g.year) + `<p>${g.name} celebrates with ${company(g.person, g.year)}.</p>` : "") +
      (g.moodResult && general() ? "<p>" + g.moodResult + "</p>" : "") +
      (betResult() ? "<p>" + betResult() + "</p>" : "") +
      (g.scenario?.year===g.year ? "<p>"+g.scenario.title+" · "+(g.scenario.complete?"Challenge complete":"Challenge missed")+"</p>" : "") +
      button("Campaign autopsy","autopsy()") +
      button("Presidential library","careerLibrary()") +
      (g.won
        ? button("Take office", "inaugurate()")
        : interimChoices()+button("Plan a comeback", "cycle()") +
          button(
            "Switch parties & run",
            'g.p=1-g.p;g.partyLabel=g.p?"Republican":"Democratic";cycle()',
          ) +
          (general()
            ? button(
                "Accept cabinet post · +2 momentum",
                'g.history.push(g.year+" · Cabinet appointment");cycle(2)',
              )
            : allyLink(true))) +
      (g.role === 5 ? button("Pass the torch", "successor()") : "") +
      button("Review history", "historyBook()"),
  );
}
function inaugurate(startYear = 1) {
  dialog.close();
  if(g.failedBid)award("longGame");
  g.gov = true;
  seatVicePresident();
  for (const d of commitments())
    if (!d.broken && d.kind === "role") {
      d.fulfilled = true;
      logDeal("Nomination submitted · " + d.name + " · " + d.label);
    }
  if (startYear <= 2) g.terms++;
  if (g.terms === 1 && company(g.person, g.year)) g.history.push(`${g.year} · ${g.name} moves into the White House with ${company(g.person, g.year)}`);
  g.termYear = startYear;
  if (g.terms===2) award("encore");
  g.approval = 52 + (g.settings[2] - 1) * 5;
  shadyInOffice();
  g.growth = 2;
  g.laws ??= [];
  g.judges ??= 0;
  if (!g.legislators) downBallot();
  catchUpCongress(startYear > 2);
  openDesk();
  render();
}
function legislature() {
  modal(
    "Congress · last roll call",
    `<p>Simulated legislators · ${g.house} allied representatives and ${g.senators} allied senators. Select a chamber.</p><select id=chamber aria-label=Chamber onchange="roster()"><option>House</option><option>Senate</option></select><div id=roll class=rollCall></div>`,
  );
  roster();
}
function roster() {
  let senate = $("#chamber").selectedIndex;
  $("#roll").innerHTML = join(
    g.legislators
      .slice(senate ? 435 : 0, senate ? 535 : 435)
      .map(
        (x, j) =>
          '<div class="row line"><b>' +
          x.name +
          (x.code ? " · " + x.code + " (" + x.party + ")" : "") +
          "</b><span>" +
          (j < (senate ? g.senators : g.house) ? "Ally" : "Opposition") +
          " · " +
          (x.vote || "No vote") +
          "</span></div>",
      ),
  );
}
function cycle(bonus = 0, skipArchive = false) {
  const lastWallet = g.wallet,
    lastWon = !!g.won || !!g.gov;
  vacateOwnSeat();
  catchUpCongress(true);
  settleWhiteHouse(general() && g.done);
  const presidentAgain = !!g.gov && g.terms > 0,
    approvalNow = g.gov ? g.approval : null;
  g.partyWinner=null;
  g.certifiedResult=null;
  g.floorPlan=null;
  if (g.scenario) { g.scenario=null; g.third=0; }
  g.matchups = null;
  g.opponentShift = 0;
  renewSignatures();
  g.pitched = null;
  g.pitchTurn = null;
  g.ideology = archetype()[1];
  g.commitments = [];
  g.dealAttack = null;
  g.familyEvent = null;
  g.familyShift = 0;
  g.familySeen = [];
  g.spouseTurn = null;
  g.familyShield = false;
  g.lastRecap = null;
  dialog.close();
  if (!skipArchive)
    g.archive.push({
      year: g.year,
      kind: general() ? "General election" : "Primary",
      votes: states.map((s) => (g.final[s.code] || g.primary[s.code])?.q ?? null),
    });
  for (let p of g.people) {
    p.age += 4;
    p.active = p !== g.people[5];
    p.power = 0.9 + Math.random() * 0.35;
    delete p.endorse;
    delete p.target;
  }
  Object.assign(g, {
    year: g.year + 4,
    age: g.age + 4,
    gov: false,
    won: false,
    done: false,
    t: 0,
    primary: {},
    final: {},
    boost: {},
    aired: {},
    field: {},
    ticket: null,
    economy: 2,
    cash: scaleCash(4200, g.year + 4),
    m: bonus,
    seed: Math.random() * 500,
    tailwind: bonus * 0.003,
    standing: g.gov ? 0 : 1,
    staff: g.role === 1 ? [0] : [],
    team: null,
    vp: null,
    focus: null,
    surprise: null,
    book: null,
    funds: null,
    wallet: null,
    shady: null,
    fall: null,
    launchDay: null,
    runup: null,
    rivals: {},
    blocs: null,
    tour: null,
    stops: null,
    running: null,
    ap: g.role === 1 ? 5 : 4,
    fatigue: 0,
    pollText: null,
  });
  if (g.role === 3) {
    g.t = 12;
    g.third = g.third || 1;
    g.cash += scaleCash(12000, g.year);
  }
  nextWallet(lastWallet, lastWon);
  delete g.spring;
  startSpring();
  g.oppoCount = 0;
  g.oppoTurn = null;
  g.debatedTopics = [];
  g.waived = null;
  g.mate = null;
  g.contests = null;
  // Party rules are decided once, so later campaigns go back to the standard ones.
  delete g.insider;
  delete g.sweepTurn;
  g.surveyBook = {};
  g.analysisLevel = 0;
  g.researchSnapshot=null; g.fieldLedger={};
  g.firstReleases = false;
  g.delegateCounts = null;
  g.season=true
  g.challenge??=2;g.callLog=[]
  // Retain returning rivals and give retiring candidates a new generation of challengers.
  g.people.forEach((p,i)=>{
    if (p.age < 76) return;
    const retired = p.name;
    g.people[i] = {active:p.active, power:p.power, record:[], relation:0, trust:60};
    fieldStart(i);
    g.history.push(g.year+" · "+retired+" retired. "+g.people[i].name+" entered the field.");
  });
  if(g.interim?.year===g.year-2)g.boost[states[g.origin].code]=g.interim.bonus*.018
  for(const p of g.people)if(p.reason){p.warChest=1600+Math.floor(Math.random()*2200);p.exposed=false}
  g.legacyPool = false;
  g.trend = [];
  g.clips.unshift([g.year, "Campaign launch", g.name + " begins a new campaign"]);
  g.plans = [];
  g.crisis = null;
  g.filed = {};
  g.mate = null;
  g.pledge = null;
  g.interview = null;
  g.lastStop = null;
  g.debateScore = 0;
  world();
  startMood(presidentAgain, approvalNow);
  g.debated = null;
  g.onStage = null;
  g.prepared = false;
  g.debateScore = 0;
  g.offices.flat().forEach((x) => {
    x.walked = false;
    x.contact = 0;
    x.backing = false;
  });
  layer = 1;
  g.news.push("New cycle · " + g.year);
  home();
}
function archivedMap(i) {
  let a = g.archive[i];
  modal(
    a.year + " · " + (a.kind || "State results"),
    `<svg viewBox="-12 -5 1000 632">${join(states.map((s, j) => `<path d="${s.path}" stroke="white" fill="${a.votes[j] == null ? "#eee" : shade(a.votes[j])}"><title>${s.name} · ${a.votes[j] == null ? "No results" : pct(a.votes[j])}</title></path>`))}</svg><p>Teal indicates at least 50% of the vote for ${g.name}. Gray states have no returns.</p>` +
      button("Back to history", "historyBook()"),
  );
}
function historyBook() {
  modal(
    "Political history",
    button("Presidential library", "careerLibrary()") +
      button("Encyclopedia", "encyclopedia()") +
      button("Download county CSV", "exportVotes()") +
      (ironRules()?"":button("Export universe", 'download(JSON.stringify(g),"universe.json")')) +
      join(g.history.map((h) => "<p>" + h + "</p>")) +
      join(
        g.archive.map(
          (a, i) =>
            "<h3>" +
            a.year +
            " · State vote shares</h3>" +
            button("View map", "archivedMap(" + i + ")") +
            "<p>" +
            a.votes
              .map((v, i) => (v == null ? "" : codes[i] + " " + pct(v)))
              .join(" ") +
            "</p>",
        ),
      ),
  );
}
function download(content, name) {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content]));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function exportVotes() {
  let lines = ["Year,Stage,State,County,Candidate,Votes"];
  for (let s of states)
    for (let [stage, r, people] of [
      ["primary", g.primary[s.code], [g.name, ...g.people.map((p) => p.name)]],
      ["general", g.final[s.code], names()],
    ]) {
      if (!r) continue;
      r.rows.forEach((x, j) =>
        x.v.forEach((v, i) =>
          lines.push(
            [g.year, stage, s.code, s.cs[j].name, people[i], v].join(","),
          ),
        ),
      );
    }
  download(lines.join("\n"), "county-results.csv");
}
const lines = [
  [
    "The vice presidency isn’t worth a bucket of warm spit.",
    "Attributed to John Nance Garner · Wording varies",
  ],
  [
    "The only thing we have to fear is fear itself.",
    "Franklin D. Roosevelt · First inaugural address, 1933",
  ],
  [
    "Ask not what your country can do for you — ask what you can do for your country.",
    "John F. Kennedy · Inaugural address, 1961",
  ],
  [
    "With malice toward none, with charity for all…",
    "Abraham Lincoln · Second inaugural address, 1865",
  ],
  [
    "Government is not the solution to our problem. Government is the problem.",
    "Ronald Reagan · First inaugural address, 1981",
  ],
];
const archives = [
  [
    "john-f-kennedy.webp",
    "1961\u201363",
    "John F. Kennedy",
    "35th president",
    45,
    9,
    "https://commons.wikimedia.org/wiki/File:John_F._Kennedy%2C_White_House_color_photo_portrait.jpg",
  ],
  [
    "dallas.jpg",
    "1984",
    "Ronald Reagan and George H. W. Bush at the Republican convention",
    "Dallas",
    51,
    30,
    "https://commons.wikimedia.org/wiki/File:President_Reagan_and_Vice-President_Bush_at_the_Republican_National_Convention%2C_Dallas%2C_TX_-_NARA_-_198555.jpg",
  ],
  [
    "ronald-reagan.webp",
    "1981\u201389",
    "Ronald Reagan",
    "40th president",
    55,
    9,
    "https://commons.wikimedia.org/wiki/File:Official_Portrait_of_President_Reagan_1981.jpg",
  ],
  [
    "franklin-d-roosevelt.webp",
    "1933\u201345",
    "Franklin D. Roosevelt",
    "32nd president",
    54,
    9,
    "https://commons.wikimedia.org/wiki/File:FDR-1944-Campaign-Portrait_%283x4_retouched%2C_cropped%29.jpg",
  ],
  [
    "jimmy-carter.webp",
    "1977\u201381",
    "Jimmy Carter",
    "39th president",
    50,
    9,
    "https://commons.wikimedia.org/wiki/File:Jimmy_Carter_%28cropped%29.jpg",
  ],
  [
    "george-h-w-bush.webp",
    "1989\u201393",
    "George H. W. Bush",
    "41st president",
    47,
    9,
    "https://commons.wikimedia.org/wiki/File:George_H._W._Bush_presidential_portrait_%28cropped_5%29.jpg",
  ],
  [
    "lyndon-b-johnson.webp",
    "1963\u201369",
    "Lyndon B. Johnson",
    "36th president",
    48,
    9,
    "https://commons.wikimedia.org/wiki/File:Lyndon_B._Johnson%2C_photo_portrait%2C_color_%283x4_cropped%29%282%29.jpg",
  ],
  [
    "richard-nixon.webp",
    "1969\u201374",
    "Richard Nixon",
    "37th president",
    53,
    9,
    "https://commons.wikimedia.org/wiki/File:Richard_Nixon_presidential_portrait_%282%29.jpg",
  ],
  [
    "gerald-ford.webp",
    "1974\u201377",
    "Gerald Ford",
    "38th president",
    54,
    9,
    "https://commons.wikimedia.org/wiki/File:Gerald_Ford_presidential_portrait_%28cropped%29.jpg",
  ],
  [
    "dwight-d-eisenhower.webp",
    "1953\u201361",
    "Dwight D. Eisenhower",
    "34th president",
    50,
    9,
    "https://commons.wikimedia.org/wiki/File:Dwight_D._Eisenhower%2C_official_photo_portrait%2C_May_29%2C_1959.jpg",
  ],
  [
    "harry-s-truman.webp",
    "1945\u201353",
    "Harry S. Truman",
    "33rd president",
    48,
    9,
    "https://commons.wikimedia.org/wiki/File:TRUMAN_58-766-06_%28cropped%29.jpg",
  ],
  [
    "herbert-hoover.webp",
    "1929\u201333",
    "Herbert Hoover",
    "31st president",
    56,
    9,
    "https://commons.wikimedia.org/wiki/File:President_Hoover_portrait.jpg",
  ],
  [
    "calvin-coolidge.webp",
    "1923\u201329",
    "Calvin Coolidge",
    "30th president",
    48,
    9,
    "https://commons.wikimedia.org/wiki/File:President_Calvin_Coolidge%2C_1924_portrait_photograph_%283x4_cropped_2%29.jpeg",
  ],
];
// Menu photos. Nobody living is pictured by name: only past campaigns, crowds and people who have died.
const trailScenes = [
  ["bain1.webp", "1912", "Speaker's stand, Convention Hall, Baltimore", "Baltimore, Maryland", 50, 48, "https://www.loc.gov/pictures/collection/ggbain/item/2014690524/", "Bain News Service \u00b7 Library of Congress"],
  ["bain7.webp", "1912", "Chicago police at convention", "Chicago, Illinois", 50, 48, "https://www.loc.gov/pictures/collection/ggbain/item/2014690543/", "Bain News Service \u00b7 Library of Congress"],
  ["bain8.webp", "1912", "Convention in session, Chicago", "Chicago, Illinois", 50, 48, "https://www.loc.gov/pictures/collection/ggbain/item/2014690544/", "Bain News Service \u00b7 Library of Congress"],
  ["bain12.webp", "1912", "Crowd in front of Convention Hall, Baltimore, Md.", "Baltimore, Maryland", 50, 48, "https://www.loc.gov/pictures/collection/ggbain/item/2014690555/", "Bain News Service \u00b7 Library of Congress"],
  ["bain16.webp", "1912", "Entrance Dem. Convention - Baltimore, Md.", "Baltimore, Maryland", 50, 48, "https://www.loc.gov/pictures/collection/ggbain/item/2014690564/", "Bain News Service \u00b7 Library of Congress"],
  [
    "pierce.webp",
    "1984",
    "Ronald Reagan makes his closing pitch at Pierce College the day before the election",
    "Woodland Hills, California",
    80,
    40,
    "https://www.reaganlibrary.gov/sites/default/files/2025-09/40-whpo-c25845-22.jpg",
    "Ronald Reagan Presidential Library \u00b7 C25845-22",
  ],
  [
    "lincoln.webp",
    "1984",
    "An Abraham Lincoln impersonator joins a Reagan\u2013Bush rally",
    "Springfield, Illinois",
    55,
    37,
    "https://www.reaganlibrary.gov/sites/default/files/2025-09/40-whpo-c25710-09a.jpg",
    "Ronald Reagan Presidential Library \u00b7 C25710-09A",
  ],
  [
    "skydiver.webp",
    "1984",
    "A skydiver descends over the Reagan\u2013Bush campaign kickoff on Labor Day",
    "Cupertino, California",
    67,
    21,
    "https://www.reaganlibrary.gov/sites/default/files/2025-08/40-whpo-c24014-11a.jpg",
    "Ronald Reagan Presidential Library \u00b7 C24014-11A",
  ],
  [
    "chicago.webp",
    "1984",
    "George H. W. Bush and Ronald Reagan wave to a crowd at Rosemont Horizon",
    "Chicago area, Illinois",
    51,
    39,
    "https://www.reaganlibrary.gov/sites/default/files/2025-09/40-whpo-c25790-16a.jpg",
    "Ronald Reagan Presidential Library \u00b7 C25790-16A",
  ],
  [
    "heartland.webp",
    "1984",
    "Ronald Reagan stops for a meal aboard the Heartland Special on his whistle-stop tour",
    "Ohio",
    30,
    43,
    "https://www.reaganlibrary.gov/sites/default/files/2025-08/40-whpo-c25106-31.jpg",
    "Ronald Reagan Presidential Library \u00b7 C25106-31",
  ],
  [
    "airport.webp",
    "1984",
    "Air Force One serves as the backdrop for an airport rally",
    "Cedar Rapids, Iowa",
    51,
    43,
    "https://www.reaganlibrary.gov/sites/default/files/2025-08/40-whpo-c24442-25.jpg",
    "Ronald Reagan Presidential Library \u00b7 C24442-25",
  ],
  ["bryan-1908.webp", "1908", "William Jennings Bryan gives a campaign speech", "On the campaign trail", 45, 20, "https://www.loc.gov/item/2001697075/", "Library of Congress"],
  ["taft-1908.webp", "1908", "William Howard Taft faces a crowd", "Beatrice, Nebraska", 50, 25, "https://www.loc.gov/item/2018645317/", "Bain News Service \u00b7 Library of Congress"],
  ["wilson-1912.webp", "1912", "Woodrow Wilson campaigns by train", "Bradford, Ohio", 55, 25, "https://www.loc.gov/item/2016652167/", "Underwood & Underwood \u00b7 Library of Congress"],
  ["suffrage-horses.webp", "1913", "Riders lead the march for women\u2019s right to vote", "Washington, D.C.", 60, 35, "https://www.loc.gov/item/2014691441/", "Bain News Service \u00b7 Library of Congress"],
  ["suffrage-band.webp", "1913", "A women\u2019s band plays in the suffrage parade", "Washington, D.C.", 50, 50, "https://www.loc.gov/item/2014691491/", "Bain News Service \u00b7 Library of Congress"],
  ["suffrage-float.webp", "1913", "A float in the suffrage parade", "Washington, D.C.", 55, 40, "https://www.loc.gov/item/2014691443/", "Bain News Service \u00b7 Library of Congress"],
  ["suffrage-march.webp", "1913", "Marchers in the suffrage parade", "Washington, D.C.", 60, 50, "https://www.loc.gov/item/2014691447/", "Bain News Service \u00b7 Library of Congress"],
  ["convention-1916.webp", "1916", "Cars line the street outside the Republican convention", "Chicago, Illinois", 50, 50, "https://www.loc.gov/item/2014701875/", "Bain News Service \u00b7 Library of Congress"],
  ["boosters-1916.webp", "1916", "Supporters parade for Lawrence Sherman\u2019s run for president", "On the campaign trail", 50, 55, "https://www.loc.gov/item/2014701876/", "Bain News Service \u00b7 Library of Congress"],
  ["truman-1948.webp", "1948", "Harry S. Truman on the back platform of a train", "On the campaign trail", 50, 25, "https://www.loc.gov/item/2002705637/", "Library of Congress"],
  ["convention-1960.webp", "1960", "Spotlights over the Democratic convention", "Los Angeles, California", 50, 50, "https://www.loc.gov/item/2007663366/", "Irv Brent \u00b7 Library of Congress"],
  ["johnson-1964.webp", "1964", "Lyndon B. Johnson reaches into a crowd of supporters", "Bergen Mall, New Jersey", 45, 25, "https://www.loc.gov/item/98504614/", "Dick DeMarsico, New York World-Telegram & Sun \u00b7 Library of Congress"],
  ["convention-1972.webp", "1972", "Delegates fill the Democratic convention", "Miami Beach, Florida", 50, 50, "https://www.loc.gov/item/2018650322/", "Warren K. Leffler \u00b7 Library of Congress"],
  ["carter-1976.webp", "1976", "Jimmy Carter waves to the Democratic convention", "New York City", 55, 35, "https://www.loc.gov/item/2005696376/", "Warren K. Leffler \u00b7 Library of Congress"],
];
const catalog = [...trailScenes, ...archives];
// Official portraits have their term as the place. The rest are scenes.
const portraits = archives.filter((x) => x[3].endsWith(" president"));
let reelPhotos = [];
function newReel() {
  const scenes = catalog.filter((x) => !portraits.includes(x));
  const last = localStorage.driveLastPhoto;
  for (let i = scenes.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [scenes[i], scenes[j]] = [scenes[j], scenes[i]];
  }
  if (scenes[0][0] === last) [scenes[0], scenes[1]] = [scenes[1], scenes[0]];
  localStorage.driveLastPhoto = scenes[0][0];
  const lineup = [...portraits];
  for (let i = lineup.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [lineup[i], lineup[j]] = [lineup[j], lineup[i]];
  }
  // Keep the opening scene and distribute portraits throughout the reel.
  const total = scenes.length + lineup.length;
  lineup.forEach((portrait, i) => {
    scenes.splice(Math.floor(((i + 1) * total) / (lineup.length + 1)), 0, portrait);
  });
  return scenes;
}
let reelTimer = null,
  frame = 0;
function stopReel() {
  clearInterval(reelTimer);
  reelTimer = null;
}
function playReel() {
  stopReel();
  if (typeof window.setInterval !== "function") return;
  reelTimer = window.setInterval(() => {
    if (!document.hidden && !dialog.open)
      photoAt((frame + 1) % reelPhotos.length);
  }, 8000);
}
function toggleReel() {
  if (reelTimer) stopReel();
  else playReel();
  $("#pauseReel").textContent = reelTimer ? "Pause" : "Play";
}
function photoAt(i) {
  const reel = $("#reel");
  if (reel) {
    frame = (i + reelPhotos.length) % reelPhotos.length;
    const n = frame;
    const img = reel.querySelectorAll("img")[n];
    const reveal = () => {
      if (n !== frame || !reel.isConnected) return;
      reel
        .querySelectorAll("img")
        .forEach((el, k) => el.classList.toggle("lit", n === k));
      $("#reelCaption").innerHTML = captionFor(n);
      $("#frameCount").textContent = n + 1 + " / " + reelPhotos.length;
      const next = (n + 1) % reelPhotos.length;
      reel.querySelectorAll("img")[next].src ||= reelPhotos[next][0];
    };
    img.onload = reveal;
    if (!img.getAttribute("src")) img.src = reelPhotos[n][0];
    if (img.complete && img.naturalWidth) reveal();
    return;
  }
}
function captionFor(i) {
  const [, year, title, place] = reelPhotos[i];
  return `<small>${place} &nbsp; / &nbsp; ${year}</small>${title}`;
}
function mainMenu() {
  pause();
  clearToast(true);
  dialog.close();
  $("#tip").style.display = "none";
  const saved = !!g.people;

  const stage = midtermOpen()
    ? "Midterm night"
    : insiderOpen()
    ? "Party insiders"
    : launchOpen()
    ? "Launch day"
    : runupOpen()
    ? "The year before"
    : g.gov
    ? "Presidency"
    : g.stage
      ? "Political career"
      : g.night != null
        ? "Election night"
        : g.done
          ? "Results"
          : g.convention
            ? "Convention"
            : general()
              ? "General election"
              : launchWindow()
                ? "Launch"
                : "Primaries";
  reelPhotos = newReel();
  frame = 0;
  const reduced = calmMotion();
  $("main").innerHTML = `<section class="startScreen driveMenu">
 <div id=reel aria-hidden="true">${reelPhotos.map(([file, , , place, x, y], i) => `<img class="${i === 0 ? "lit" : ""} ${portraits.includes(reelPhotos[i]) ? "portrait" : "scene"}" style="--fx:${x}%;--fy:${y}%" ${i < 2 ? 'src="' + file + '"' : ""} ${i === 0 ? 'fetchpriority="high" decoding="sync"' : ""} alt="">`).join("")}</div>
 <div class=driveTop><span>★ ★ ★</span> Presidential campaign simulator</div>
 <div class=drivePanel>${$("header .seal1600")?.outerHTML.replaceAll("reach1600", "menuReach") || ""}
 <h1><span>The Drive to</span>1600</h1>
 ${saveWarning ? `<div class="saveAlert" role="alert">${saveWarning}${localStorage.trailRecovery ? ' <button type=button class=link onclick="downloadRecovery()">Download saved copy</button>' : ""}</div>` : ""}
 <div class=menuPitch>Win the nomination. Take the White House.</div>
 <div class=startChoices>
 ${saved ? `<button class=gold onclick="openingQuote(resumeRun)">Continue Career →<span>${g.name} · ${g.year} · ${stage}</span></button>` : ""}
 <button class="${saved ? "" : "gold"}" onclick="quickStart()">Quick Election →<span>Pick a candidate and start in the primaries</span></button>
 <button onclick="setup()">Create a Politician →<span>Choose your look and build a résumé</span></button>
 <div class=menuExtras>
 ${historicalOn ? `<button onclick="timeMachine()">Historical Challenges</button>` : ""}
 <button onclick="menuHelp()">How to play</button>
 </div></div></div>
 <div class=driveBottom><div class=driveLinks>
 <button class=link onclick="gameOptions()">Settings</button>
 <button class=link onclick="setup(true)">Campaign rules</button>
 <button class=link onclick="campaignLibrary()">Saves &amp; more</button>${inApp() ? "<button class=link onclick=\"desktopApp.quit()\">Quit</button>" : ""}</div>
 <div><div id=reelCaption>${captionFor(0)}</div>
 <div class=reelButtons><button aria-label="Previous photograph" onclick="photoAt(frame-1);if(reelTimer)playReel()">←</button><span id=frameCount>1 / ${reelPhotos.length}</span><button aria-label="Next photograph" onclick="photoAt(frame+1);if(reelTimer)playReel()">→</button><button id=pauseReel onclick="toggleReel()">${reduced ? "Play" : "Pause"}</button></div></div></div></section>`;
  stopReel();
  if (!reduced) playReel();
  window.scrollTo(0, 0);
}
function photoByline(a) {
  const credit =
    a[7] ||
    (a[0] === "dallas.jpg"
      ? "National Archives · 198555"
      : a[0] === "franklin-d-roosevelt.webp"
        ? "FDR Presidential Library & Museum"
        : "Wikimedia Commons");
  const license =
    a[0] === "franklin-d-roosevelt.webp"
        ? ' · <a href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a> · WebP copy of cropped portrait'
        : "";
  return (
    credit +
    license +
    ' · <a class=sourceLink href="' +
    a[6] +
    '" target="_blank" rel="noopener">Source ↗</a>'
  );
}
function viewArchive(i) {
  const a = catalog[i];
  modal(
    "Campaign archive",
    `<img style="width:100%;max-height:50vh;object-fit:contain" src="${a[0]}" alt="${a[2]}"><h3>${a[2]}</h3><p>${a[3]} · ${a[1]}</p><p>${photoByline(a)}</p><div class=tools>${button("← Previous", "viewArchive(" + ((i + catalog.length - 1) % catalog.length) + ")")}${button("All photos", "photoCredits()")}${button("Next →", "viewArchive(" + ((i + 1) % catalog.length) + ")")}</div>`,
  );
}
function photoCredits() {
  modal(
    "Campaign archive",
    `<p>Browse all ${catalog.length} photographs from past campaigns. Each opening shuffles the full collection of public appearances and portraits. Dates on portraits indicate terms in office.</p>${catalog.map((a, i) => `<hr><button class=link style="text-align:left" onclick="viewArchive(${i})">${a[1]} · ${a[2]}</button><p>${photoByline(a)}</p>`).join("")}<p><a href="https://www.historynewsnetwork.org/article/not-worth-a-bucket-of-warm-spit" target="_blank" rel="noopener">John Nance Garner and the disputed quotation</a></p>`,
  );
}
let setupStep = 0, settingsReturn = 0, visitedSteps = new Set([0]);
function setupNext() {
  if(setupStep===6)return launch();
  setupPage(setupStep===7?settingsReturn:setupStep+1);
}
function setupPage(page) {
  page=Number(page);
  if(page===7 && setupStep!==7)settingsReturn=setupStep;
  if(page<7)document.querySelector(".setupScreen")?.classList.remove("standaloneSettings"),document.querySelector(".setupTop .tools")?.removeAttribute("hidden");
  if(page>2 && page<7 && $("#branch").hidden && !careerPath.length)return focusResume();
  if(page>2 && page<7 && validatePath())page=2;
  if(page===6 && !$("#age").checkValidity())page=2;
  setupStep=page;
  if(page<7)visitedSteps.add(page);
  pages.forEach((id,i)=>{
    $("#"+id+"Page").hidden=i!==page;
    const btn=$("#step"+i);
    btn.className=i===page?"gold":"";
    btn.setAttribute("aria-current",i===page?"step":"false");
    if(i<7)btn.textContent=(i!==page && visitedSteps.has(i)?"✓ ":i+1+" · ")+steps[i];
  });
  $("#setupTitle").textContent=["Design your candidate","Your background","Build your career","Set your platform","Fund your campaign","Campaign branding","Review your campaign","Campaign settings"][page];
  $("#setupBack").hidden=page===0||page===7;
  previewCandidate();
  if(page===7 && document.querySelector(".standaloneSettings")){
    $("#launchSummary").textContent="Campaign rules & defaults";
    $("#launchHint").textContent="Changes apply when you start a new campaign.";
    $("#announce").textContent="Create a Politician →";
  }
  $("#setupTitle").focus({preventScroll:true});
  window.scrollTo(0,0);
}
function openingQuote(next) {
  stopReel();
  const i = Number(localStorage.trailQuote || 0) % lines.length;
  localStorage.trailQuote = (i + 1) % lines.length;
  const [quote, by] = lines[i];
  // Show the speaker's own photo from the archive when there is one, never a made-up face.
  const speaker = by.split(" · ")[0],
    photo = archives.find((x) => x[2] === speaker || x[2].startsWith(speaker + " "));
  $("main").innerHTML =
    `<section class="startScreen quoteScreen"><div class=startBrand><span>★ ★ ★</span> The Drive to 1600</div><div class=startBody><div><blockquote>“${quote}”</blockquote><p>${by}</p><button class=gold id=skipQuote>Continue →</button></div><div class=quoteArt>${photo ? `<img src="${photo[0]}" alt="${speaker}" style="max-height:72vh;object-fit:cover;object-position:center 20%">` : ""}</div></div><div class=startFoot>Press Continue to begin</div></section>`;
  window.scrollTo(0, 0);
  let done = false;
  function finish() {
    if (done) return;
    done = true;
    clearTimeout(timeout);
    next();
  }
  const timeout = setTimeout(finish, 4800);
  $("#skipQuote").onclick = finish;
  $("#skipQuote").focus({ preventScroll: true });
}
function resumeRun() {
  stopReel();
  if (!g.people) return;
  if (layer === 1) layer = homeLayer();
  render();
  if (g.opening && !midtermOpen() && !insiderOpen() && !launchOpen() && !runupOpen()) g.midterm?.done ? beginRunup() : openingBrief();
}
function menuHelp() {
  modal(
    "How to play",
    helpTopics(`<div class=helpIntro><p><b>Your goal.</b> Win your party’s nomination, then 270 electoral votes in November.</p><p><b>Your turn.</b> You get about four moves. Pick a state on the map and spend them on rallies, TV ads, field offices or fundraising, then press End turn.</p><p><b>New here?</b> Quick Election gives you a ready-made candidate, and your campaign manager suggests each move.</p></div><h2>More about</h2><h3>Choose a path</h3><p>Start a presidential run or win local and statewide office first. Your background, hometown and political archetype shape your opening support.</p>
 <h3>Plan each turn</h3><p>Check the calendar and choose a state on the map. Spend actions on rallies, ads, fundraising or meetings with officials. Select a county for a field office. Use National map to return.</p>
 <h3>Read the polls</h3><p>Polling starts nationwide. Buy internal surveys or wait for state polls as contests approach. Gray states have no selected poll. In the fall, pollsters start with the usual battlegrounds in August and reach every state by October. Early polls are small, so buy your own to be sure. All polling is simulated.</p>
 <h3>Win the nomination</h3><p>Win a majority of your party’s delegate pool. The simulations cover 50 states and D.C. Democrats split delegates across districts and statewide results at 15%. Republicans use 20% proportional contests, district winners and states where a candidate with 50% takes every delegate. Tied Republican winners split the award evenly, with a draw for any remainder. Custom rules override these defaults. Rivals who quit tend to back a winner, so win states and build alliances early. When a Democrat quits, their statewide delegates are divided again among those still running. Negotiate endorsements carefully. Your promises can follow you into the general election, where the standard goal is 270 electoral votes.</p>`) + ` ${button("Back to menu", "dialog.close()")}`,
  );
}
if (g) {
  try {
    if (!g.people) {
      g.history ??= [];
      g.origin ??= 15;
      g.town ??= 0;
      g.ideology ??= 1;
      g.standing ??= 1;
      let old = g;
      localStorage.trailLegacy = JSON.stringify(old);
      universe({ year: 2028 });
      Object.assign(g, {
        primary: {},
        final: {},
        boost: g.boost || {},
        aired: g.aired || {},
        field: g.field || {},
        t: 0,
        done: false,
        bg: g.bg ?? 0,
      });
      g.news.push(
        "Upgraded to a multi-candidate field. Old results archived locally. Restarting the primary calendar.",
      );
    }
    world();
  } catch {
    backupUnreadableSave(localStorage.trail);
    g = { origin: 15 };
  }
} else g = { origin: 15 };
mainMenu();
// index.html shows the menu buttons before the county data has loaded. Finish a click made while it was loading.
if (window.bootPick) {
  const pick = window.bootPick;
  window.bootPick = null;
  if (pick === "resume" && g.people) openingQuote(resumeRun);
  else if (pick === "create") setup();
  else if (pick === "settings") gameOptions();
  else if (pick === "rules") setup(true);
  else if (pick === "help") menuHelp();
  else if (pick === "saves") campaignLibrary();
  else if (pick === "quick") quickStart();
}

function campaignLibrary() {
  const meta = loadHonors();
  const honorCount = honorsEarned({ ...meta.medals, ...(g.medals || {}) });
  const totalHonors = openHonors().length;
  const slots = loadSlots().filter(Boolean);
  const eraDone = challenges.filter(([y]) => meta.eras[y]).length;
  const slotDesc = slots.length
    ? slots.map((s) => `${s.name} (${s.year})`).join(" · ")
    : "Up to 3 local careers saved in this browser";
  modal(
    "Saves & more",
    `<div class=libraryCards>
      <button class=libraryCard onclick="savesDesk()"><b>Save slots</b><span>${slots.length} / 3 used · ${slotDesc}</span></button>
      <button class=libraryCard onclick="achievementsPage()"><b>Achievements</b><span>${honorCount} of ${totalHonors} earned</span></button>
      <button class=libraryCard onclick="careerLibrary()"><b>Presidential library</b><span>Election returns and years in office${historicalOn ? ` · ${eraDone} / ${challenges.length} historical challenges` : ""}</span></button>
      <button class=libraryCard onclick="photoCredits()"><b>Photo archive & sources ↗</b><span>Browse all ${catalog.length} historical campaign photographs and credits</span></button>
    </div>`,
  );
}

// Store one opening snapshot per turn, including across manual saves.
function trailWire(national, gen) {
  if (g.done || g.watch) return "";
  const key = [g.year, g.t, gen, launchWindow()].join("/");
  if (g.trailOpen?.key !== key) {
    g.trailPrior = g.trailOpen?.gen === gen ? g.trailOpen : null;
    g.trailOpen = {key, gen, national, cash:g.cash, m:g.m};
  }
  const old = g.trailPrior, now = g.trailOpen;
  if (!old) return "";
  const swing = +((now.national - old.national) * 100).toFixed(1);
  const cash = now.cash - old.cash, momentum = now.m - old.m;
  const headline = swing ? 'National support ' + (swing > 0 ? 'rises ' : 'falls ') + Math.abs(swing) + ' pts' : 'National support holds steady';
  return '<div class="wire1600"><span>THE CAMPAIGN WIRE</span><strong>' + headline +
    '</strong><em>Since last turn · Cash ' + (cash < 0 ? '−' : '+') + money(Math.abs(cash)) +
    ' · Momentum ' + (momentum > 0 ? '+' : '') + momentum + '</em></div>';
}

function resultsWire(ps, finished) {
  const calls = (g.callLog || []).filter(x => x.t === g.night && ps[x.i]?.called)
    .sort((a,b) => states[b.i].ev - states[a.i].ev);
  if (!calls.length) return "";
  const title = calls.length === 1 ? "New state call" : calls.length + " new state calls";
  const lines = calls.map(({i}) => states[i].code + ' · ' + ps[i].a.map((n,j) => n ? names()[j] + ' +' + n : '').filter(Boolean).join(', '));
  return `<div role="status" class="wire1600 call1600"><span>${finished ? "FINAL" : "LIVE"}</span>
    <strong>${title}</strong><em>${lines.slice(0,3).join(" / ")}${lines.length > 3 ? " and " + (lines.length-3) + " more" : ""}</em></div>`;
}
