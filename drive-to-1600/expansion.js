const skillsList = [
  "Charisma",
  "Debate",
  "Policy",
  "Fundraising",
  "Authenticity",
  "Media",
  "Stamina",
  "Connections",
];
const traits = [
  "All-rounder",
  "Local roots",
  "Political dynasty",
  "Broadcast veteran",
];
const roles = [
  "Candidate",
  "Campaign manager",
  "Party chair",
  "Independent",
  "Observer",
  "Political family",
];
const skill = (i) => g.skills?.[i] ?? 1;
const options = (items, pick = 0) =>
  items
    .map(
      (s, i) =>
        "<option " + (i === pick ? "selected" : "") + ">" + s + "</option>",
    )
    .join("");
function expandedForm() {
  return `<details><summary>Candidate skills, role & personality</summary><div class=options><label>Role<select id=role>${options(roles)}</select></label><label>Trait<select id=trait>${options(traits)}</select></label></div>
<p>Local roots boost local county support. Dynasties gain connections. Broadcast veterans gain press coverage. Managers receive a free organizer, party chairs start with stronger relationships, independents enter November as a third candidate and political families can pass the campaign to an heir.</p>
<h3 id=points>8 points assigned · 0 left (of 8)</h3><div class=options>${skillsList.map((x, i) => `<label>${x}<select class=rating onchange="rateSkills(this)">${options(["40 · Rookie", "60 · Skilled", "80 · Expert", "95 · Elite"], 1)}</select></label>`).join("")}</div></details>
<details><summary>Political landscape</summary><div class=options>${[
    ["Polarization", "Competitive", "Standard", "Polarized"],
    ["Urban growth", "Rural shift", "Steady", "City boom"],
    ["Economy", "Recession", "Stable", "Boom"],
    ["Media", "Local", "Mixed", "National"],
    ["Regional voting", "Weak", "Medium", "Strong"],
    ["Volatility", "Stable", "Normal", "Chaotic"],
    ["Migration", "Off", "Observed pace", "Accelerated"],
    [
      "Election method",
      "Electoral College",
      "National plurality",
      "Proportional EV",
    ],
  ]
    .map(
      ([label, ...v], i) =>
        `<label>${label}<select class=setting>${options(v, i === 7 ? 0 : 1)}</select></label>`,
    )
    .join(
      "",
    )}<label>Population scenario<select id=growthPath>${options(growthPaths)}</select></label></div><p>National plurality overrides ranked transfers. District and caucus rules are approximations.</p></details>`;
}
const selections = (s) =>
  Array.from(document.querySelectorAll(s), (e) => e.selectedIndex);
function rateSkills(input) {
  let total = selections(".rating").reduce((a, b) => a + b);
  if (total > 8) {
    input.selectedIndex -= total - 8;
    total = 8;
  }
  $("#points").textContent =
    total + " points assigned · " + (8 - total) + " left (of 8)";
}
function configureMore() {
  return {
    skills: selections(".rating"),
    growthPath: $("#growthPath")?.selectedIndex || 0,
    settings: selections(".setting"),
    trait: $("#trait").selectedIndex,
    role: $("#role").selectedIndex,
  };
}
function initMore() {
  const defaultSettings = [1, 1, 1, 1, 1, 1, 1, 0];
  g.settings = defaultSettings.map((v, i) =>
    Number.isInteger(g.settings?.[i]) ? g.settings[i] : v,
  );
  g.skills = Array.from({ length: 8 }, (_, i) =>
    Number.isInteger(g.skills?.[i]) ? clamp(g.skills[i], 0, 3) : 1,
  );
  g.trait ??= 0;
  g.role ??= 0;
  g.startYear ??= g.year;
  g.clips ??= [];
  g.trend ??= [];
  g.plans ??= [];
  g.stories ??= [];
  g.library ??= [];
  g.people.forEach((p, i) => {
    p.character ??= [
      "Pragmatist",
      "Firebrand",
      "Dealmaker",
      "Wonky reformer",
      "Retail campaigner",
      "Party elder",
    ][i];
    p.signature ??= [1, 2, 0, 9, 5, 7][i];
    p.charm ??= Math.round(70 + noise(i * 41) * 40);
    p.trust ??= Math.round(60 + noise(i * 53) * 50);
    p.friends ??= [];
    p.grudges ??= [];
  });
  if (!g.assignedRole) {
    g.assignedRole = true;
    if (g.role === 1) {
      g.staff.push(0);
      g.ap++;
    }
    if (g.role === 2) g.people.forEach((p) => p.relation++);
    if (g.role === 3) {
      g.t = 12;
      g.third = g.third || 1;
      g.cash += scaleCash(12000);
      g.rival = g.p ? "Democratic nominee" : "Republican nominee";
    }
    if (g.role === 4) g.watch = true;
  }
}
function applyBaseline(c, i) {
  let x = snapshot.county[c.source],
    y = g.startYear;
  let votes = y === 2008 ? x[7] : y === 2016 ? x[8] : null;
  if (!votes?.[0] && !votes?.[1])
    votes = x[3] ? [x[1], x[2], Math.max(0, x[3] - x[1] - x[2])] : null;
  if (votes && votes[0] + votes[1] > 0) {
    c.n = votes[0] + votes[1] + (votes[2] || 0);
    c.d = votes[1] / (votes[0] + votes[1]);
  }
  c.d = clamp(0.5 + (c.d - 0.5) * [0.68, 1, 1.25][g.settings[0]], 0.012, 0.988);
  let d = snapshot.states[i],
    net = sum(d[6], (x) => x) - sum(d[7], (x) => x);
  let cycles = Math.max(0, (g.year - g.startYear) / 4);
  let delta = clamp(
    net / Math.max(100000, states[i].referencePop),
    -0.06,
    0.06,
  );
  const localRate=evolveCounty(c,i,cycles);
  let factor = Math.pow(
    clamp(
      1 + localRate + delta * g.settings[6] + (g.settings[1] - 1) * (c.demo.u - 0.5) * 0.14,
      0.8,
      1.2,
    ),
    cycles,
  );
  const censusCycles=Math.max(0,(Math.floor((g.year-2)/10)*10-g.startYear)/4);
  c.censusPop=c.pop*(cycles?factor**(censusCycles/cycles):1);
  c.pop = Math.round(c.pop * factor);
  c.n = Math.max(1, Math.round(c.n * factor));
}
const sourceLinks =
  '<p>Source snapshots · <a target="_blank" rel=noopener href="https://zachzc3.github.io/politics/">Zach’s election atlas</a> · <a target="_blank" rel=noopener href="https://zachzc3.github.io/state-migration/?state=AZ">U.S. State Atlas</a>. Migration uses Census ACS annual estimates. Political changes after the starting year are simulated.</p>';
function dataDesk(i = stateIndex, j = i === stateIndex ? county : -1) {
  let s = states[i],
    d = snapshot.states[i],
    c = s.cs[j],
    x = c ? snapshot.county[counties.indexOf(c)].slice(1) : d;
  const incoming = sum(d[6], (v) => v),
    outgoing = sum(d[7], (v) => v);
  const gap = (k) => (100 * (x[k + 1] - x[k])) / x[k + 2];
  const lean = (n) => (n > 0 ? "D +" : "R +") + Math.abs(n).toFixed(2);
  const flows = (a) =>
    a
      .map((v, k) => ({ v, k }))
      .sort((a, b) => b.v - a.v)
      .slice(0, 5)
      .map(
        (o) =>
          '<div class="row line">' +
          codes[o.k] +
          "<b>" +
          fmt(o.v) +
          "</b></div>",
      )
      .join("");
  modal(
    "Election & migration atlas",
    `<div class=options><label>State<select onchange="dataDesk(this.selectedIndex,-1)">${options(
      states.map((x) => x.name),
      i,
    )}</select></label><label>County<select onchange="dataDesk(${i},this.selectedIndex-1)">${options(["Statewide", ...s.cs.map((z) => z.name)], j + 1)}</select></label></div>
 <p>Historical returns for the original geography</p>
 ${x[2] ? "<h2>2024 · " + lean(gap(0)) + "</h2><p>Republican " + fmt(x[0]) + " · Democratic " + fmt(x[1]) + " · Total " + fmt(x[2]) + "</p>" : "<p>County results unavailable on this boundary.</p>"}
 ${x[5] && x[2] ? "<p>2020 · " + lean(gap(3)) + " · Swing " + lean(gap(0) - gap(3)) + " points</p>" : ""}
 <hr><h3>${s.name} · 2021–24 interstate moves</h3><p>${fmt(incoming)} in · ${fmt(outgoing)} out · Net ${fmt(incoming - outgoing)}</p>
 <div class=options><div><b>Top origins</b>${flows(d[6])}</div><div><b>Top destinations</b>${flows(d[7])}</div></div>
 <p>The game scales future turnout and population using four years of net moves and your growth settings. The model caps net movement at 6% before applying the speed setting. Migration estimates do not measure party preference.</p>
 ${sourceLinks}${button("View in campaign", "dialog.close();choose(" + i + "," + j + ")")}`,
  );
}
const weekday = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const dayParts = ["Morning", "Afternoon", "Evening"];
const tasks = [
  "Rally",
  "Town hall",
  "Interview",
  "Fundraiser",
  "Rest",
  "Canvass",
  "Flight",
  "Policy speech",
];
const taskCost = (job, venue = 1) => (job === 0 ? venueCost(venue) : genCash([100, 50, 75, 0, 0, 60, 120, 90][job], 2));
// The activity, place and venue picked in the weekly plan but not booked yet.
let weekDraft = { job: 0, venue: 1, i: null };
// Opens on the first free slot with the state you’re looking at.
function openWeek() {
  weekDraft = { job: 0, venue: 1, i: stateIndex };
  let slot = 0;
  while (slot < 20 && g.plans.some((p) => p.slot === slot)) slot++;
  planner(slot);
}
function draftWeek(slot, change) {
  Object.assign(weekDraft, change);
  planner(slot);
  $("#slotForm")?.scrollIntoView?.({ block: "start" });
}
// Fatigue once this turn's bookings are done, before a night's rest.
function weekFatigue(plans = g.plans) {
  let n = g.fatigue,
    last = g.lastStop ?? g.origin,
    prev = null;
  for (const p of plans.slice().sort((a, b) => a.slot - b.slot)) {
    // Leaving an open slot between distant stops avoids travel fatigue.
    if (distance(last, p.i) > 230 && p.job !== 6 && prev != null && p.slot - prev === 1) n += 2;
    last = p.i;
    prev = p.slot;
    if (p.job === 6) continue;
    if (p.job === 4) n = Math.max(0, n - 6);
    else n += p.job === 0 ? venues[p.venue ?? 1].fatigue : Math.max(0, 2 - skill(6));
  }
  return n;
}
// A second stop in one state draws a smaller crowd, so count the ones booked earlier in the week.
const ralliesBefore = (i, slot) => g.plans.filter((p) => p.job === 0 && p.i === i && p.slot < slot).length;
function weekVenues(slot, i) {
  const s = states[i],
    { chance, kind } = rallyForecast(s, Math.floor(slot / 3)),
    interest = rallyInterest(s, null) * rallyRules.repeat ** ralliesBefore(i, slot);
  return `<p><b>${Math.round(chance * 100)}% chance of ${kind}</b> in ${s.name} on ${weekday[Math.floor(slot / 3)]}, which would halve an outdoor crowd. Other days have their own forecast.</p>
 <div class=venues>${join(
   venues.map((venue, v) => {
     const low = rallyResult(v, s, null, interest * (1 - rallyRules.luck)),
       high = rallyResult(v, s, null, interest * (1 + rallyRules.luck)),
       span = low.crowd === high.crowd ? fmt(high.crowd) : `${fmt(Math.round(low.crowd / 50) * 50)}–${fmt(Math.round(high.crowd / 50) * 50)}`,
       gains = [low, high].map((x) => (x.gain * 100).toFixed(1));
     return `<button type=button class="venue weekPick" aria-pressed="${weekDraft.venue === v}" onclick="draftWeek(${slot}, { venue: ${v} })"><b>${venue.name} · ${money(venueCost(v))}</b><small>${venue.note} · Holds ${fmt(venue.seats)}</small><span>Likely crowd ${span}</span><span class=good>${gains[0] === gains[1] ? gains[1] : gains.join("–")} points statewide</span>${venue.news ? `<span>${plusMinus(venue.news, 0)} momentum if full, ${plusMinus(-venue.news, 0)} if under half</span>` : "<span>Too small to make national news</span>"}<span>Fatigue +${venue.fatigue}</span></button>`;
   }),
 )}</div>`;
}
// What town halls, canvassing and policy speeches add, in points.
const weekRules = {
  hall: { early: 1.8, base: 0.7, skill: 0.4, repeat: 0.6 }, // Early primary states expect to meet you
  canvass: { base: 1.5, people: 4.5, curve: 0.35, min: 0.6, max: 1.8, repeat: 0.75, turnout: 0.3 }, // Volunteers reach more of a small state
  speech: { base: 0.9, skill: 0.4, signature: 0.2, agree: 1, repeat: 0.75 }, // Best on a signature issue the state agrees with
};
// g.stops counts these stops by state, and the votes canvassing adds. It starts over for the fall.
const weekStops = () => (g.stops?.fall === general() ? g.stops : null);
const canvassTurnout = (code) => weekStops()?.votes[code] || 0;
const earlyStates = () => (general() ? [] : rounds.filter((r) => r.length).slice(0, 4).flat());
// How much a state agrees with you on an issue, from -1 to 1.
const stateAgrees = (s, x) => (x.side * sum(s.cs, (c) => c.n * issueLean(c, x.issue))) / sum(s.cs, (c) => c.n);
// The unbroken signature issue this state likes most.
const speechTopic = (s) =>
  (g.signatures || [])
    .filter((x) => !x.broken)
    .map((x) => ({ x, agree: stateAgrees(s, x) }))
    .sort((a, b) => b.agree - a.agree)[0] || null;
// Points from a town hall (1), canvass (5) or speech (7), before any rain. `before` counts earlier ones in the state.
function weekGain(job, i, before = weekStops()?.count[job + states[i].code] || 0) {
  const s = states[i],
    { hall, canvass, speech } = weekRules;
  if (job === 1) return ((earlyStates().includes(s.code) ? hall.early : hall.base) + hall.skill * skill(4)) * hall.repeat ** before;
  if (job === 5) return clamp(canvass.base * (canvass.people / (s.pop / 1e6)) ** canvass.curve, canvass.min, canvass.max) * canvass.repeat ** before;
  if (job !== 7) return 0;
  const topic = speechTopic(s);
  return (speech.base + speech.skill * skill(2) + (topic ? speech.signature + speech.agree * Math.max(0, topic.agree) : 0)) * speech.repeat ** before;
}
const weekInterview = () => skill(5) + g.settings[3] + (g.trait === 3 ? 1 : 0);
function taskNote(job, i, slot) {
  const tire = Math.max(0, 2 - skill(6)),
    fatigue = tire ? ` · Fatigue +${tire}` : "";
  if (job === 0) return "Pick a venue. Crowds vary";
  if (job === 2) return `${plusMinus(weekInterview(), 0)} momentum${fatigue}`;
  if (job === 3) return `Raises ${money(fundraiserTake())}, +0.5 points${fatigue}`;
  if (job === 4) return "Removes 6 fatigue";
  if (job === 6) return "Avoids travel fatigue";
  const held = weekStops()?.count[job + states[i].code] || 0,
    before = held + g.plans.filter((p) => p.job === job && p.i === i && p.slot < slot).length,
    gain = weekGain(job, i, before),
    topic = job === 7 && speechTopic(states[i]),
    why = [
      job === 5 && `+${(gain * weekRules.canvass.turnout).toFixed(1)}% votes`,
      job === 1 && earlyStates().includes(states[i].code) && "Early state",
      topic && "On " + issues[topic.x.issue][0].toLowerCase(),
      before && `Visit ${before + 1}, so less`,
    ].filter(Boolean);
  return `+${gain.toFixed(1)} points${why.length ? " · " + why.join(" · ") : ""}${fatigue}`;
}
const fundraiserTake = () => Math.round(genCash(550 + 100 * skill(3), 4) * sigFundBonus());
function planner(slot = 0) {
  if (!states[weekDraft.i]) weekDraft.i = stateIndex;
  let plan = g.plans.find((x) => x.slot === slot),
    maxAp = g.staff.includes(0) ? 5 : 4;
  const { job, venue, i } = weekDraft,
    tired = weekFatigue(),
    next = plan ? tired : weekFatigue([...g.plans, { slot, job, i, venue }]),
    price = taskCost(job, venue),
    warn = fatigueNote(next);
  modal(
    "Campaign week",
    `<div class=sharedPoolNote><b>Shared action pool:</b> ${g.ap} / ${maxAp} actions left this turn${g.plans.length ? " (" + g.plans.length + " booked below)" : ""}. Weekly plan slots and instant HQ actions share the same budget.</div>
 <p>${dates[g.t]} · ${money(g.cash)} · Fatigue ${g.fatigue}${g.plans.length ? `, or ${tired} after this plan` : ""}${fatigueNote(tired) ? ` · <b class=tiredNote>Tired: ${fatigueNote(tired)}</b>` : ""}</p>
 <div class=week><b></b>${join(dayParts.map((n) => "<small>" + n + "</small>"))}${join(
   weekday.map(
     (day, d) =>
       "<b>" +
       day +
       "</b>" +
       join(
         dayParts.map((_, h) => {
           let z = 3 * d + h,
             p = g.plans.find((x) => x.slot === z);
           return (
             '<button class="' +
             (slot === z ? "selected" : "") +
             `" aria-label="${day} ${dayParts[h].toLowerCase()}, ${p ? tasks[p.job] + " in " + states[p.i].name : "open"}` +
             '" onclick="planner(' +
             z +
             ')">' +
             (p ? tasks[p.job] + " " + codes[p.i] : "＋") +
             "</button>"
           );
         }),
       ),
   ),
 )}</div>
 <div id=slotForm><h3>${weekday[Math.floor(slot / 3)]} · ${dayParts[slot % 3]}</h3>
 ${
   plan
     ? `<p>${plan.job === 0 ? venues[plan.venue ?? 1].name + " rally" : tasks[plan.job]} in ${states[plan.i].name}${plan.cost ? " · " + money(plan.cost) : ""}</p>${button("Cancel & refund", "unschedule(" + slot + ")")}`
     : `<label class=weekWhere>Location <select id=where onchange="draftWeek(${slot}, { i: this.selectedIndex })">${options(
         states.map((s) => s.name),
         i,
       )}</select></label><div class=weekTasks>${join(
         tasks.map(
           (name, k) =>
             `<button type=button class=weekPick aria-pressed="${job === k}" onclick="draftWeek(${slot}, { job: ${k} })"><b>${name}</b><small>${k === 0 ? "From " + money(venueCost(0)) : taskCost(k) ? money(taskCost(k)) : "Free"}</small><span>${taskNote(k, i, slot)}</span></button>`,
         ),
       )}</div>${job === 0 ? weekVenues(slot, i) : ""}${warn ? `<p class=tiredNote>This would bring you to ${next} fatigue, which ${warn}.</p>` : ""}${button(`Book ${job === 0 ? venues[venue].name.toLowerCase() + " rally" : tasks[job].toLowerCase()} · ${price ? money(price) : "Free"}`, "bookSlot(" + slot + ")", !g.ap || g.done || g.watch)}`
 }
 <div id=conflict role=alert></div></div><p>Leave an open slot for long trips or fly to avoid travel fatigue. Town halls work best in early primary states, canvassing in small states, speeches where voters share your signature issue, and rallies in big states. Repeats in one state add less. The itinerary runs before ballots close. Heavy rain halves about 1 in 8 town halls, canvasses and speeches. Rally results show in your turn report.</p>`,
  );
}
function bookSlot(slot) {
  if (!g.ap || g.done || g.watch || g.plans.some((x) => x.slot === slot)) return;
  const { job, venue, i } = weekDraft,
    cost = taskCost(job, venue);
  let conflict = g.plans.some(
    (p) =>
      Math.abs(slot - p.slot) === 1 &&
      p.job !== 6 &&
      job !== 6 &&
      distance(p.i, i) > 230,
  );
  if (
    conflict ||
    cost > g.cash ||
    (!general() && g.primary[codes[i]] && [0, 1, 3, 5, 7].includes(job))
  ) {
    $("#conflict").textContent = conflict
      ? "Travel conflict. Leave a slot open or schedule a flight."
      : cost > g.cash
        ? "Insufficient funds."
        : "That primary has ended.";
    return;
  }
  g.plans.push({ slot, job, i, cost, ...(job === 0 && { venue }) });
  g.cash -= cost;
  g.ap--;
  render();
  planner(slot);
}
const distance = (i, j) =>
  Math.hypot(...states[i].pos.map((x, k) => x - states[j].pos[k]));
function unschedule(slot) {
  if (g.done || g.watch) return;
  let p = g.plans.find((x) => x.slot === slot);
  if (!p) return;
  g.cash += p.cost;
  g.ap++;
  g.plans = g.plans.filter((x) => x !== p);
  render();
  planner(slot);
}
// Runs the week's bookings and returns a line about the rallies.
function runWeek() {
  let last = g.lastStop ?? g.origin;
  const rallies = [];
  g.fatigue = weekFatigue();
  for (let p of g.plans.sort((a, b) => a.slot - b.slot)) {
    let key = codes[p.i],
      job = p.job;
    last = p.i;
    if (job === 6 || job === 4) continue;
    if (job === 0) {
      const r = rallyNow(p.venue ?? 1, states[p.i], null, Math.floor(p.slot / 3));
      rallies.push(`${fmt(r.crowd)} at the ${venues[p.venue ?? 1].name.toLowerCase()} in ${states[p.i].name}${r.storm ? ` despite ${r.storm}` : ""}, ${plusMinus(r.gain * 100, 1)} points${r.news ? ` and ${plusMinus(r.news, 0)} momentum` : ""}`);
      continue;
    }
    if (job === 3) {
      g.cash += fundraiserTake();
      g.boost[key] = (g.boost[key] || 0) + 0.005;
    }
    if (job === 2) g.m += weekInterview();
    if ([1, 5, 7].includes(job)) {
      const stops = weekStops() || (g.stops = { fall: general(), count: {}, votes: {} });
      let gain = weekGain(job, p.i);
      stops.count[job + key] = (stops.count[job + key] || 0) + 1;
      if (noise(g.t * 71 + p.slot) < -0.38) {
        gain *= 0.5;
        g.news.push("Heavy rain cut attendance in " + key);
      }
      g.boost[key] = (g.boost[key] || 0) + gain / 100;
      if (job === 5) stops.votes[key] = (stops.votes[key] || 0) + (gain * weekRules.canvass.turnout) / 100;
    }
  }
  g.lastStop = last;
  g.plans = [];
  return rallies.length ? rallies.join(". ") + "." : "";
}
const outlets = [
  "Civic Wire",
  "The County Ledger",
  "Capitol Tonight",
  "Open Mic",
];
const shocks = [
  [
    "A recession dominates the news",
    0,
    "Propose emergency rebates",
    "Promise spending restraint",
  ],
  [
    "Floods close major roads",
    5,
    "Suspend rallies to help",
    "Address the nation",
  ],
  ["Shutdown talks collapse", 9, "Broker a compromise", "Demand a clean vote"],
  [
    "A court ruling divides the field",
    3,
    "Call for legislation",
    "Defend state discretion",
  ],
  [
    "An overseas crisis breaks overnight",
    6,
    "Back negotiations",
    "Seek a stronger response",
  ],
  [
    "A hospital network announces closures",
    1,
    "Offer federal aid",
    "Back private investment",
  ],
  [
    "New tariffs hit farm exports",
    7,
    "Seek exemptions",
    "Protect local industry",
  ],
  [
    "An ethics investigation shakes Congress",
    9,
    "Demand new rules",
    "Wait for the inquiry",
  ],
  ["A ransomware outage shuts down county courts", 8, "Fund diversion programs to ease the backlog", "Seek tougher sentences for cybercrime"],
  ["Factories warn of a shortage of skilled workers", 2, "Expand legal immigration", "Tighten hiring checks"],
  ["Heat wave pushes the power grid to its limit", 5, "Fast-track solar and storage", "Expand natural gas production"],
  ["Insurers pull out of rural counties", 1, "Open a public insurance plan", "Offer incentives to private insurers"],
  ["An ally requests military support", 6, "Offer mediation", "Send military advisers"],
];
function newsRound() {
  let q = states.map((s) => surveyEstimate(s, 1)),
    share = nationwide()?.q ?? sum(q, (r) => r.y) / sum(q, (r) => r.n);
  const previous = g.trend.at(-1);
  const change = previous?.gen === general() ? share - previous.q : 0;
  g.trend.push({ date: dates[g.t], q: share, gen: general() });
  let outlet = outlets[(g.t + Math.abs(g.worldSeed)) % 4];
  const changeLabel = (Math.abs(change) * 100).toFixed(1);
  const headline = !previous || previous.gen !== general()
    ? g.name + " opens at " + pct(share) + " in the national " + (general() ? "matchup" : "primary")
    : Math.abs(change) < 0.005
      ? g.name + " holds steady at " + pct(share)
      : g.name + (change > 0 ? " gains " : " loses ") + changeLabel + " points, reaching " + pct(share);
  g.clips.unshift([dates[g.t], outlet, headline]);
  if ([0, 3, 6, 10, 13, 16].includes(g.t)) {
    const id = Math.abs(g.worldSeed + g.year + g.t) % shocks.length;
    g.crisis = id;
    g.clips.unshift([dates[g.t], "Breaking", shocks[id][0]]);
    g.m -= 1;
    g.cash = Math.max(0, g.cash - (id === 0 ? 150 : 0));
  } else g.crisis = null;
}
function newsroom() {
  let x = shocks[g.crisis],
    asked = g.interview === g.t || !g.ap || g.watch || g.done;
  const stanceHtml = x
    ? (() => {
        const pos = g.platform[x[1]];
        const label = pos < 0 ? issues[x[1]][1] : pos > 0 ? issues[x[1]][2] : "Balanced / neutral";
        const isSig = activeSignature(x[1]);
        return `<p class=stanceCue>Your stance: <b>${label}</b>${isSig ? ' <span class=sigBadge>Signature issue</span>' : ""}</p>`;
      })()
    : "";
  modal(
    "Campaign Wire · Newsroom",
    `${typeof familyAlert === "function" ? familyAlert() : ""}${x && !g.done ? `<div class=invitation><small>Breaking · ${issues[x[1]][0]}</small><h2>${x[0]}</h2>${stanceHtml}<p>Respond before the next vote. Matching your platform earns two momentum points. A neutral platform earns one. Contradicting it costs one.</p>${button(x[2], "respond(0)", g.watch)} ${button(x[3], "respond(1)", g.watch)}</div>` : ""}
 <h3>Interview invitations</h3><p>One action per appearance. Pick one outlet per turn.</p>
 <div class=interviewGrid>${join(["Civic Wire · policy interview", "County Ledger · local editorial board", "Capitol Tonight · live television", "Open Mic · small donors"].map((v, i) => button(portrait(v)+"<span>"+v+"</span>", "interview(" + i + ")", asked || !!(!general() && i === 1 && g.primary[codes[stateIndex]]))))}</div>
 ${typeof spouseSection === "function" ? spouseSection() : ""}
 <hr>${join(g.clips.slice(0, 24).map(([d, o, h]) => "<small>" + d + " · " + o + "</small><h3>" + h + "</h3>")) || "<p>Headlines arrive after your first turn.</p>"}`,
  );
}
function respond(i) {
  if (g.watch || g.done || !shocks[g.crisis] || ![0, 1].includes(i)) return;
  let x = shocks[g.crisis],
    p = g.platform[x[1]],
    gain = p === 0 ? 1 : p === i * 2 - 1 ? 2 : -1;
  g.m += gain;
  g.clips.unshift([
    dates[g.t],
    outlets[0],
    g.name + " on “" + x[0] + "” · " + x[2 + i] + " (" + (gain > 0 ? "+" : "") + gain + " momentum)",
  ]);
  g.crisis = null;
  render();
  newsroom();
}
function interview(i) {
  if (!g.ap || g.done || g.watch || g.interview === g.t) return;
  g.ap--;
  g.interview = g.t;
  let gain =
    [skill(2) + 1, skill(4), skill(5) + g.settings[3], skill(0)][i] +
    (g.trait === 3 ? 1 : 0) +
    teamBonus("interview");
  gain = Math.max(0, gain);
  let note = gain + " momentum";
  if (i === 1) {
    let code = codes[stateIndex];
    g.boost[code] = (g.boost[code] || 0) + 0.02;
    note += " and a local endorsement in " + code;
  }
  if (i === 3) {
    const gift = genCash(350, 3);
    g.cash += gift;
    note += " and " + money(gift);
  }
  g.m += gain;
  g.clips.unshift([dates[g.t], outlets[i], g.name + " earns " + note]);
  render();
  newsroom();
}
function forecasts(i = stateIndex) {
  let ps = states.map((s) => surveyEstimate(s)),
    r = ps[i];
  nationwide();
  let wins = 0,
    mean = 0;
  for (let k = 0; k < 300; k++) {
    let tally = 0,
      net = 0;
    ps.forEach((a, j) => {
      const s = states[j],
        fixed = (general() ? g.final : g.primary)[s.code];
      const err = fixed
        ? 0
        : (noise(k * 13) * 0.05 +
            noise(k * 123 + Math.floor(s.pos[0] / 210)) * 0.035 +
            noise(j + k * 73) * 0.05) *
          (0.65 + 0.35 * g.settings[5]);
      let votes = a.v.map((v, n) =>
        n === 0
          ? clamp(a.q + err) * a.n
          : (v * (1 - clamp(a.q + err))) / Math.max(0.00001, 1 - a.q),
      );
      tally += fixed ? a.won : allocation(s, votes)[0];
      net += votes[0] - Math.max(...votes.slice(1));
    });
    mean += tally;
    if (
      general() ? (g.settings[7] === 1 ? net > 0 : tally >= 270) : tally >= majority()
    )
      wins++;
  }
  modal(
    "Polling desk",
    `${warCols(`${pollingChart()}${matchupPanel()}
 <h2>${pct(wins / 300)} chance of ${general() ? "winning" : "a delegate majority"}</h2><p>Unpolled states use ${general() ? "their usual party lean" : "national support"} as a placeholder. 300 trials with shared national and regional errors · Mean ${fmt(mean / 300)} ${general() ? "EV" : "delegates"}. District scenarios use a statewide estimate in this forecast.</p>
<h3>Closest uncalled contests</h3>${join(
      ps
        .map((x, j) => [x, j])
        .filter(
          ([x, j]) =>
            !x.missing && !(general() ? g.final : g.primary)[codes[j]],
        )
        .sort(
          ([a], [b]) =>
            Math.abs(mapShare(a) - 0.5) - Math.abs(mapShare(b) - 0.5),
        )
        .slice(0, 6)
        .map(([x, j]) =>
          button(
            codes[j] + " · " + ((100 * margin(x)) / x.n).toFixed(1) + " pts",
            "dialog.close();choose(" + j + ")",
          ),
        ),
    )}`,
    `<h2>State polling</h2><select onchange="forecasts(this.selectedIndex)">${options(
      states.map((s) => s.name),
      i,
    )}</select>
 ${surveyList(i, r)}`, "pollCols")}`,
  );
}
function profiles(tab = 0) {
  const a = totals();
  const fieldHtml = `${general() ? "" : `<p>When rivals quit, they back whoever is winning delegates, shares their politics and has built rapport with them. Their delegates follow at a contested convention.${splitsDelegates() ? ` Statewide delegates, about ${Math.round(fieldRules.statewide * 100)}%, are divided again right away among candidates still running with 15% there. From Super Tuesday on, rivals under ${Math.round(fieldRules.behind * 100)}% of the leader’s delegates quit. Win the most delegates on a night and each rival’s support drops ${Math.round(fieldRules.rally * 100)}%.` : ""}</p>`}
 <div class=options>${join(skillsList.map((n, i) => '<div class="row line">' + n + "<b>" + [40, 60, 80, 95][skill(i)] + "</b></div>"))}</div>
 ${join(g.people.map((p, i) => `<hr>${portrait(p.name,p.age)}<h3>${p.name} · ${p.home}${general() ? "" : " · " + fmt(a[i + 1]) + " delegates"}</h3><small>On the trail · ${pressName(p)}</small>${dossier(p)}<p>${p.character} · ${p.job} · Age ${p.age} · ${ideologies[g.p][p.ideology]} · ${issues[p.signature][0]}</p><p>Charisma ${p.charm} · Trust ${p.trust} · Ambition ${p.ambition}/10 · Rapport ${p.relation}</p><p>${p.active ? "Campaigning in " + (p.target || p.home) : p.endorse != null ? "Backs " + (p.endorse ? g.people[p.endorse - 1].name : g.name) : "Undeclared"}${p.record.length ? " · " + p.record.join(" · ") : ""}</p>${button("Joint appearance · +1 rapport, +" + (p.charm > 70 ? 2 : 1) + " mom · 1 action", "networkMove(" + i + ",1)", g.done || g.watch || !g.ap)} ${button("Challenge record · 1 action", "networkMove(" + i + ",-1)", g.done || g.watch || !g.ap || general() || !p.active)}`))}`;
  const wireHtml =
    join(
      g.news
        .slice()
        .reverse()
        .map((n) => "<p>" + n + "</p>"),
    ) || "<p>No campaign wire updates yet.</p>";
  modal(
    "Field & rivals",
    `<h3>${g.name} · ${roles[g.role]}${general() ? "" : " · " + fmt(a[0]) + " delegates"}</h3><p>${traits[g.trait]} · ${g.age} years old · ${g.partyLabel}</p>
 <div class=tabBar>
   <button class="${tab === 0 ? "active" : ""}" onclick="profiles(0)">Rivals &amp; alliances</button>
   <button class="${tab === 1 ? "active" : ""}" onclick="profiles(1)">Campaign wire (${g.news.length})</button>
 </div>
 ${tab === 0 ? fieldHtml : wireHtml}`,
  );
}
function networkMove(i, n) {
  const p = g.people[i];
  if (!p || !g.ap || g.done || g.watch || (n < 0 && (general() || !p.active)))
    return;
  g.ap--;
  p.relation += n;
  if (n === 1) {
    g.m += p.charm > 70 ? 2 : 1;
    p.trust = Math.min(100, p.trust + 1);
  } else {
    p.power *= p.trust < 65 ? 0.85 : 0.97;
    p.trust = Math.max(0, p.trust - 4);
    g.m -= p.trust > 70 ? 2 : 0;
  }
  p.record.push(
    g.year + (n > 0 ? " · Joint event" : " · Public feud") + " with " + g.name,
  );
  render();
  profiles(0);
}
function encyclopedia() {
  modal(
    "Election encyclopedia",
    `<h3>United States · 1788–2024</h3><p>Historical electoral votes from the election atlas. Select a year to see the original map.</p>${sourceLinks}
 <h3>Campaign records</h3>${join(g.library.map((a, k) => button(a.year + " · " + a.name + " · " + a.ev + " EV", "recordBook(" + k + ")"))) || "<p>Certify your first election to add a record.</p>"}
 <hr>${join(
   snapshot.records
     .slice()
     .reverse()
     .map((r) => {
       let labels = r.c?.map((c) => c.n) || [r.R, r.D, r.o || "Other"];
       return (
         '<a class=archiveRow target=_blank rel=noopener href="https://zachzc3.github.io/politics/#/history/' +
         r.y +
         '"><b>' +
         r.y +
         "</b><span>" +
         r.ev
           .map((v, i) => (v ? (labels[i] || "Other") + " " + v : ""))
           .filter(Boolean)
           .join(" · ") +
         "</span></a>"
       );
     }),
 )}`,
  );
}
function recordBook(k) {
  let a = g.library[k],
    prev = g.library[k - 1];
  modal(
    a.year + " · " + a.name,
    `<h3>${a.ev} electoral votes · ${pct(a.q)} popular vote</h3><p>Running mate ${a.vp || "Independent ticket"} · House ${a.house} · Senate ${a.senate}</p>
 <p>State share and change from previous bid</p>${join(a.states.map((v, i) => '<div class="row line">' + states[i].name + "<b>" + pct(v) + (prev ? " · " + ((v - prev.states[i]) * 100).toFixed(1) + " pts" : "") + "</b></div>"))}`,
  );
}
function historicRecord() {
  let a = states.map((s) => g.final[s.code]);
  g.library.push({
    challenge:g.scenario?.year===g.year ? g.scenario.title : null,
    year: g.year,
    ev: score(),
    vp: g.mate,
    name: g.name,
    house: g.house,
    senate: g.senators,
    states: a.map((r) => r.q),
    q: sum(a, (r) => r.y) / sum(a, (r) => r.n),
  });
}
function closeMenus(except) {
  document.querySelectorAll(".hqGroup[open]").forEach((el) => {
    if (el !== except) el.open = false;
  });
}
document.addEventListener("click", (e) => {
  const grp = e.target.closest?.(".hqGroup");
  if (!grp) closeMenus();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeMenus();
});
function hqItem(label, note, fn, cls = "") {
  return `<button class="${cls}" onclick="closeMenus();${fn}">${label}<span>${note}</span></button>`;
}
function hqMenu(label, badge, items) {
  return `<details class=hqGroup ontoggle="if(this.open)closeMenus(this)"><summary>${label}${badge ? badge : ""}<span class=hqCaret>▾</span></summary><div class=hqPop>${items}</div></details>`;
}
function moreTools() {
  const invCount = g.done ? 0 : offers(g.t).length;
  const invDone = booked(g.t);
  const deals = commitments().length;
  const needBallot = !general() && g.rules === 4 && !g.filed?.[g.t];
  const hasCrisis = g.crisis != null && !g.done;
  const level = toolLevel();
  const campaignItems = [
    hqItem("Candidate dossier","Biography, finances & record","profile()"),
    !g.done
      ? hqItem(
          invDone ? "✓ Campaign events" : `Campaign events · ${invCount}`,
          invDone ? "Event booked for this turn" : "Local stops, fairs & dinners",
          "itinerary()",
        )
      : "",
    hqItem("Campaign staff" + (teamSize() ? " · " + teamSize() : ""), "Press secretary, political director & liaisons", "staffDesk()"),
    springOpen() ? hqItem("Primary budget" + (springCost() ? ` · ${money(springCost())} this turn` : " · Not set"), "State teams & contest-day ads, without actions", "springDesk()", springCost() ? "" : "hqUrgent") : "",
    fallOpen() ? hqItem("Fall budget" + (fallCost() ? ` · ${money(fallCost())} a turn` : " · Not set"), "Ads, turnout & replies that run every turn", "fallDesk()", fallCost() ? "" : "hqUrgent") : "",
    fundsOpen() ? hqItem("Campaign money" + (g.funds?.loan ? " · Loan" : ""), "Personal money, loans & donor events", "fundsDesk()") : "",
    shadyWorth() ? hqItem("Murky money", "Offers you took and what came out", "shadyDesk()") : "",
    hqItem("Policy platform", "Review or revise 10 issue stances", "platform()"),
    !general() && g.rules === 4
      ? hqItem(
          g.filed?.[g.t] ? "✓ Ballot access" : "File for ballot",
          "Filing deadlines for upcoming primaries",
          "ballotDesk()",
          needBallot ? "hqUrgent" : "",
        )
      : "",
    g.watch && !g.done
      ? hqItem("Simulate race", "Fast-forward remaining turns", "simulate()")
      : "",
  ].join("");
  const pollsItems = [
    hqItem("War Room", "Forecast, polls, lanes, counties & operations", "openWar()"),
    g.done?hqItem("Campaign autopsy","Review results, spending and polling misses","autopsy()"):"",
    focusOpen() ? hqItem("Focus groups" + (focusMessages().length ? " · " + focusMessages().length : ""), "Study voter groups & run messages", "focusDesk()") : "",
    g.mood ? hqItem("National mood", "President’s approval & your distance", "moodDesk()") : "",
    hqItem("Results & calendar", "Completed returns & full contest schedule", "results()"),
    hqItem("World atlas", "Compare regions, cities & world shifts", "atlas()"),
  ].join("");
  const coalitionItems = [
    blocsOpen() ? hqItem("Voter coalition" + (blocMembers().length ? " · " + blocMembers().length : ""), "Recruit voter groups & keep them loyal", "coalitionDesk()") : "",
    hqItem("Political relationships","Shared history & surrogate visits","relationsDesk()"),
    hqItem("Elected officials", "Meet governors, senators & House members", "officials()"),
    hqItem(
      `Promises · ${deals}`,
      "Track endorsements, policy pledges & Cabinet offers",
      "dealBook()",
    ),
    general() && g.running
      ? hqItem("Your running mate", g.running.name + " · " + g.running.code, "ticketDesk()")
      : !general() && vpActive() && g.t >= vpRules.opens
        ? hqItem("Vice president shortlist" + (vpList().length ? " · " + vpList().length : ""), "Vet and interview possible running mates", "ticketDesk()")
        : "",
    canAlly() ? hqItem(g.done ? "Join the nominee" : "Alliances & withdrawal", "Private goal · " + ambitions[g.goal || 0], "talks()") : "",
    rivalsOpen() ? hqItem("Rival watch" + (g.rivals.attack && !g.rivals.attack.answered ? " · Under attack" : ""), "Where rivals are heading, strengths & weaknesses", "rivalDesk()", g.rivals.attack && !g.rivals.attack.answered ? "hqUrgent" : "") : "",
    hqItem("Field & rivals", "Rival dossiers, alliances, rapport & wire", "profiles(0)"),
  ].join("");
  const mediaItems = [
    hqItem(
      hasCrisis ? "● Breaking news · Newsroom" : "Newsroom",
      hasCrisis ? "Crisis awaiting your response" : "Press interviews & headlines",
      "newsroom()",
      hasCrisis ? "hqUrgent" : "",
    ),
    tourOpen() ? hqItem("Media tour", "Book, shows, podcasts & campus drives", "tourDesk()") : "",
    hqItem("Debates", "Debate schedule, rehearsal & scorecard", "debateDesk()"),
  ].join("");
  const archiveItems = [
    g.insider?.done ? hqItem("Party rules", "Calendar, convention city and debates", "insiderResults()") : "",
    g.surprise ? hqItem("October surprise", g.surprise.answer ? "What happened & your response" : "Waiting for your response", "surpriseDesk()") : "",
    g.midterm?.done ? hqItem(g.midterm.year + " midterms", "Who won Congress and the governors", "midtermArchive()") : "",
    hqItem("Achievements", `${honorsEarned({ ...loadHonors().medals, ...(g.medals || {}) })} of ${openHonors().length} earned`, "achievementsPage()"),
    hqItem("Presidential library","Election returns & approval","careerLibrary()"),
    hqItem("Save slots","Keep up to 3 separate careers locally","savesDesk()"),
    hqItem("Campaign history", "Timeline, past maps & vote export", "historyBook()"),
    hqItem("Encyclopedia", "1788–2024 presidential election archive", "encyclopedia()"),
  ].join("");
  const note = stepNote();
  return `<div class=desk>
    ${level === 1 ? note : ""}
    ${level > 2 ? `<button class=hqPrimary onclick="openWeek()">Weekly plan · ${g.plans.length}</button>` : ""}
    ${level > 1 ? `<button class="hqPrimary warOpen" onclick="openWar()">War Room</button>` : ""}
    ${level === 2 && springOpen() && !springAlert() ? `<button onclick="springDesk()">Primary budget</button>` : ""}
    ${moodChip()}
    ${hasCrisis ? `<button class=hqAlert onclick="newsroom()">● Breaking news</button>` : ""}
    ${needBallot ? `<button class=hqAlert onclick="ballotDesk()">File for ballot</button>` : ""}
    ${g.watch && !g.done ? `<button onclick="simulate()">Simulate race</button>` : ""}
    <div class=hqGroups>
      ${level < 3 ? "" : hqMenu("Campaign", !g.done && !invDone && invCount ? `<span class=hqPill title="${invCount} invitations available">${invCount}</span>` : "", campaignItems)}
      ${level < 2 ? "" : hqMenu("Polls & Data", "", pollsItems)}
      ${level < 4 ? "" : hqMenu("Coalition", deals ? `<span class=hqPill>${deals}</span>` : "", coalitionItems)}
      ${level < 3 ? "" : hqMenu("Media", hasCrisis ? `<span class="hqPill alert">!</span>` : "", mediaItems)}
      ${level < 4 ? "" : hqMenu("Archive", "", archiveItems)}
    </div>
  </div>${level > 1 ? note : ""}`;
}
function proportional(n, v, limit = 0, salt = 0) {
  const top = Math.max(...v),
    total = sum(v, (x) => x);
  if (!total) return v.map((_, i) => (i === 0 ? n : 0));
  let eligible = v.map((x) => (x === top || x >= total * limit ? x : 0));
  const scale = n / sum(eligible, (x) => x),
    raw = eligible.map((x) => x * scale),
    a = raw.map(Math.floor);
  let step = 0;
  while (sum(a, (x) => x) < n) {
    const rem = raw.map((x, i) => x - a[i]),
      high = Math.max(...rem),
      tied = rem.flatMap((x, i) => (Math.abs(x - high) < 1e-12 ? [i] : [])),
      pick =
        tied.length > 1
          ? tied[Math.floor((noise(salt + 911 + step++ * 19) + 0.5) * tied.length) % tied.length]
          : tied[0];
    a[pick]++;
  }
  return a;
}
function districtSeats(s, rows, v) {
  let count = Math.min(rows.length, Math.max(1, s.ev - 2));
  let districts = Array.from({ length: count }, () => v.map(() => 0));
  let groups = rows
    .map((r, i) => ({ r, x: parseFloat(s.cs[i].path.slice(1)) }))
    .sort((a, b) => a.x - b.x);
  let n = sum(rows, (r) => r.n),
    running = 0;
  for (let { r } of groups) {
    let d = Math.min(count - 1, Math.floor(((running + r.n / 2) * count) / n));
    running += r.n;
    r.v.forEach((v, j) => (districts[d][j] += v));
  }
  let seats = proportional(
    Math.floor(s.del * 0.7),
    districts.map((d) => sum(d, (x) => x)),
  );
  if(g.p && !g.rules){
    const awards=v.map(()=>0)
    const salt = codes.indexOf(s.code);
    const award = (n, votes, key) => {
      if (n) splitLeaders(n, votes, key).forEach((x, j) => awards[j] += x);
    };
    districts.forEach((d, i) => award(seats[i], d, salt + 51 * (i + 1)));
    award(s.del - sum(seats, x => x), v, salt);
    return awards
  }
  const salt = codes.indexOf(s.code);
  let a = proportional(s.del - sum(seats, (x) => x), v, 0.15, salt);
  districts.forEach((d, i) =>
    proportional(seats[i], d, 0.15, salt + 51 * (i + 1)).forEach(
      (x, j) => (a[j] += x),
    ),
  );
  return a;
}
function realign(v) {
  let n = sum(v, (x) => x),
    eligible = v.map((x, i) => x >= 0.15 * n || i === leaderIndex(v));
  const pos = (i) => (i ? g.people[i - 1].ideology : g.ideology);
  v.forEach((x, i) => {
    if (!eligible[i] && x) {
      const move = proportional(
        x,
        v.map((w, j) =>
          eligible[j] ? w / (1 + Math.abs(pos(i) - pos(j))) : 0,
        ),
      );
      v[i] = 0;
      move.forEach((y, j) => (v[j] += y));
    }
  });
}
function nationalWinner() {
  const v = names().map((_, i) => sum(Object.values(g.final), (r) => r.v[i]));
  return leaderIndex(v) === 0 && v[0] > Math.max(...v.slice(1));
}
function successor() {
  const family = g.name.split(" ").at(-1);
  const nextYear = g.year + 4;
  const heir = (g.person?.kids || [])
    .slice()
    .sort((a, b) => a.born - b.born)[0];
  g.history.push(g.year + " · " + g.name + " retires");
  if (heir) {
    const heirAge = Math.max(35, nextYear - heir.born);
    g.name = heir.name + " " + family;
    g.age = heirAge - 4;
    g.look = Array.isArray(heir.look) ? heir.look.slice() : likeness(g.name);
    g.person = {
      gender: heir.kind ?? 2,
      inches: [65, 70, 67][heir.kind] ?? 67,
      orientation: 5,
      status: 0,
      partner: null,
      kids: [],
      pets: [],
    };
    g.history.push(g.year + " · " + g.name + " steps forward to carry the family banner");
  } else {
    g.name = officialName(g.year).split(" ")[0] + " " + family;
    g.age = 34;
    g.look = likeness(g.name);
    g.person = null;
  }
  delete g.education;
  g.terms = 0;
  g.laws = [];
  g.legacyPoints = 0;
  g.judges = 0;
  g.trait = 2;
  cycle(2);
}
function ballotDesk() {
  modal(
    "Ballot access",
    `<p>Advanced district rules use simulated groups of counties and a 15% threshold. Caucus voters below viability realign by ideology. File by the contest turn or miss the ballot. One organizing action files every state on that date.</p>` +
      join(
        rounds.map((r, i) =>
          !r.length
            ? ""
            : button(
                dates[i] +
                  " · " +
                  (r.length > 8 ? r.length + " contests" : r.join(" ")) +
                  " · " +
                  (g.filed?.[i] ? "Filed" : i < g.t ? "Missed" : "File"),
                "fileRound(" + i + ")",
                g.watch || !g.ap || g.done || i < g.t || g.filed?.[i],
              ),
        ),
      ),
  );
}
function fileRound(i) {
  if (g.watch || !g.ap || g.done || i < g.t || g.filed?.[i] || !rounds[i]?.length)
    return;
  g.ap--;
  (g.filed ??= {})[i] = true;
  render();
  ballotDesk();
}
function mandate() {
  let pick = +$("#pledge").value;
  const pushCost = scaleCash(500);
  if (
    g.pledge != null ||
    !g.cash ||
    g.cash < pushCost ||
    !g.people[pick]?.active ||
    leadsYou(pick)
  )
    return;
  g.pledge = pick;
  commitments().push({
    kind: "role",
    role: "Labor",
    label: "Labor nomination",
    code: g.people[pick].home,
    name: g.people[pick].name,
    primary: true,
    convention: true,
  });
  g.cash -= pushCost;
  g.people[pick].relation += 2;
  g.history.push(g.year + " · Cabinet pledge to " + g.people[pick].name);
  render();
}
function cabinetTalk() {
  const pushCost = scaleCash(500);
  const open = g.people
    .map((p, i) => (p.active && !leadsYou(i) ? i : -1))
    .filter((i) => i >= 0);
  return `<hr><h3>Convention negotiations</h3><p>Before picking your running mate, pledge the Labor nomination. A ${money(pushCost)} organizing push brings an active rival’s delegates (and any delegates endorsed to them) on a contested ballot. Rivals who won more delegates than you won’t take the offer.</p>${g.pledge != null ? "<b>Agreement with " + g.people[g.pledge].name + "</b>" : open.length ? "<select id=pledge>" + join(open.map((i) => '<option value="' + i + '">' + g.people[i].name + "</option>")) + "</select>" + button("Offer Labor nomination", "mandate()", g.cash < pushCost || g.watch) : "<b>No active rival is open to an offer.</b>"}`;
}
function extraCalendar() {
  if (g.calendarMode === 3)
    return classicRounds.map((r, i) =>
      codes
        .slice()
        .sort(
          (a, b) =>
            states[codes.indexOf(a)].pos[0] - states[codes.indexOf(b)].pos[0],
        )
        .slice(
          classicRounds.slice(0, i).flat().length,
          classicRounds.slice(0, i + 1).flat().length,
        ),
    );
  if (g.calendarMode === 4)
    return Array.from({ length: 12 }, (_, i) =>
      i === 11 ? codes.slice() : [],
    );
}
function nationalPoll() {
  return names()
    .map((n, i) => n + " " + fmt(sum(Object.values(g.final), (r) => r.v[i])))
    .join(" · ");
}

// Presidential launch choices stay separate from occupation and primary standing.
const resumes = [
  [
    "Governor",
    "An established state organization adds 3 points at home.",
    0,
    0,
  ],
  ["U.S. senator", "A national donor list adds $500K.", 500, 0],
  ["General", "A national security speech adds 3 momentum.", 0, 3],
  [
    "Activist",
    "Volunteer teams mobilize 12% more voters in your launch county.",
    0,
    0,
  ],
  [
    "U.S. representative",
    "Your district adds 8 points in your home county and $200K.",
    200,
    0,
  ],
  [
    "Mayor",
    "A city organization mobilizes 18% more voters in your home county.",
    0,
    0,
  ],
  [
    "Cabinet member",
    "Policy experience gives you a free debate rehearsal.",
    0,
    0,
  ],
  [
    "Vice president",
    "National recognition adds 4 momentum. Your campaign spends $250K on security.",
    -250,
    4,
  ],
  [
    "State legislator",
    "Local connections add 5 points in your home county and 1 momentum.",
    0,
    1,
  ],
  ["Business owner", "Self-fund $450K and lose 2 momentum.", 450, -2],
  [
    "Political newcomer",
    "A grassroots announcement adds 2 momentum and $100K.",
    100,
    2,
  ],
];
const launchTimes = [
  [
    "Early · 9 months out",
    "Build a donor network. Gain $1200K and start with 2 fatigue.",
    1200,
    1,
    2,
    9,
  ],
  [
    "Traditional · 4 months out",
    "Build steady support. Gain $300K and 1 momentum.",
    300,
    1,
    0,
    4,
  ],
  [
    "Late · 1 month out",
    "Make a splash. Gain 4 momentum but spend $350K on a rapid rollout.",
    -350,
    4,
    0,
    1,
  ],
];
function launchPlan() {
  const career = !$("#branch").hidden,
    plan = {
    resume: career
      ? $("#office").selectedIndex
        ? 1
        : $("#origin").value === "8"
          ? 5
          : 0
      : +$("#resume").value,
    mayor: chosenCity(),
    career: career ? null : careerPath.map((x) => x.slice()),
    // The usual launch, until launch day replaces it.
    place: +$("#origin").value,
    county: +$("#town").value,
    timing: 1,
    money: moneyChoice.slice(),
  };
  plan.savings = saved(earned(payRows(plan)))+dossierData().savings; buildAccount(plan);
  return plan;
}
function planPreview(career) {
  const plan = launchPlan(),
    r = resumes[plan.resume],
    t = launchTimes[plan.timing];
  mayorPreview(plan);
  $("#resumeCards").hidden = career;
  const yr = runYear();
  const missingResume = setupStep === 2 && !career && $("#resume").value === "";
  $("#announce").disabled = missingResume;
  $("#announce").textContent = setupStep===7?"Return to setup →":setupStep===6?
    (career?"Begin political career →":"Launch campaign →"):steps[setupStep+1]+" →";
  const hint = $("#launchHint");
  hint.className = missingResume ? "launchHint warn" : "launchHint";
  const rNote = r[2] ? r[1].replace(/\$\d+[KM]/, money(scaleCash(Math.abs(r[2]), yr))) : r[1];
  hint.innerHTML = missingResume
    ? 'Pick at least one role to continue. <button type=button class=link onclick="focusResume()">Choose role ↑</button>'
    : setupStep === 0 ? "Next, choose your background."
    : setupStep === 7 ? "Your settings apply to this campaign."
    : rNote + (g.people ? " Launching replaces your saved campaign." : "");
  return (
    dossierData().cash +
    scaleCash(r[2] + t[2] + ($("#role").selectedIndex === 3 ? 12000 : 0), yr) +
    planCash(plan, yr) +
    (typeof spouseCashBonus === "function" ? spouseCashBonus(personData(), yr) : 0)
  );
}
function announceRun() {
  if (!g.launchPlan || g.stage || g.announcement) return;
  const { resume, place } = g.launchPlan,
    r = resumes[resume];
  const home = states[g.origin],
    town = home.cs[g.town];
  const bump = (k, n) => (g.boost[k] = (g.boost[k] || 0) + n);
  if (resume === 0) bump(home.code, 0.03);
  if (resume === 4) bump(town.id, 0.08);
  if (resume === 5) g.field[town.id] = 0.18;
  if (resume === 6) g.prepared = true;
  if (resume === 8) bump(town.id, 0.05);
  if ((g.person?.partner?.connections ?? 0) === 1) bump(home.code, 0.005);
  g.cash +=
    (g.dossier?.cash || 0) +
    scaleCash(r[2]) +
    planCash(g.launchPlan, g.year) +
    (typeof spouseCashBonus === "function" ? spouseCashBonus(g.person, g.year) : 0);
  g.m += (g.dossier?.momentum||0) + r[3] + moneyEffect("momentum");
  g.wallet = newWallet(g.launchPlan);
  startSpring();
  applyLaunch(g.launchPlan);
  g.lastStop = place;
  g.announcement = launchHeadline(g.launchPlan);
  g.news.push(g.announcement);
  g.history.push(g.announcement);
  g.opening = true;
  layer = 1;
}
function nextRaces() {
  return rounds.flatMap((list, t) =>
    t < g.t
      ? []
      : list
          .map((code) => ({ s: states[codes.indexOf(code)], t }))
          .sort((a, b) => b.s.del - a.s.del),
  );
}
function contestType(s) {
  return format(s).caucus ? "caucus" : "primary";
}
function briefing(ps) {
  if (g.done || general()) return "";
  const races = nextRaces(),
    next = races[0];
  if (!next) return "";
  const major = races.reduce((a, b) => (a.s.del >= b.s.del ? a : b));
  const picks = [next, races[1], major].filter(
    (x, i, a) => x && a.indexOf(x) === i,
  );
  return `<section class=raceBar><button class=calendarLink onclick="campaignCalendar()">Campaign calendar ↗</button>${join(
    picks.map(({ s, t }, j) => {
      let i = codes.indexOf(s.code);
      return `<button onclick="focusRace(${i})"><small>${j === 0 ? "Up next" : s === major.s ? "Most delegates" : "On deck"} · ${dates[t]}</small><b>${s.name} ${contestType(s)}</b><span>${s.del} delegates · ${ps[i].missing ? "No state poll" : "You " + pct(ps[i].q)}</span></button>`;
    }),
  )}</section>`;
}
function focusRace(i) {
  dialog.close();
  g.opening = false;
  layer = homeLayer();
  choose(i, -1, false);
}
function campaignCalendar() {
  const gen = general();
  const title = gen ? "General election calendar" : "Primary calendar";
  const intro = g.opening
    ? "<div class=invitation><small>Campaign launched</small><h2>" +
      g.announcement +
      "</h2><p>" +
      money(g.cash) +
      " on hand · " +
      g.m +
      " momentum · " +
      g.fatigue +
      " fatigue</p></div>"
    : "";
  const schedule = rounds
    .map((list, t) => {
      if (!list.length) return "";
      let contestants = list
        .map((code) => states[codes.indexOf(code)])
        .sort((a, b) => b.del - a.del);
      return `<section class=calendarDay><small>${dates[t]} · ${g.year} · ${sum(contestants, (s) => s.del)} delegates${list.length > 4 ? " · " + roundTitle(t) : ""}</small>${join(contestants.map((s) => `<button onclick="focusRace(${codes.indexOf(s.code)})"><span><b>${s.name}</b> · ${format(s).access} ${contestType(s)}</span><span>${s.del} delegates →</span></button>`))}</section>`;
    })
    .join("");
  modal(
    title,
    intro +
      `<p>${gen ? "The nomination is settled." : "All 50 states and D.C. · " + fmt(majority()) + " delegates to nominate. Select a state to see its polls."}</p>${gen ? "" : schedule}<h3>General election · Nov 7</h3><p>All states and D.C. vote. ${g.settings[7] === 1 ? "Win the national plurality." : "Reach 270 electoral votes."}</p><div class=launch>${button("Open state polling →", "focusRace(" + stateIndex + ")")}</div>`,
  );
  dialog.querySelector(".launch button").className = "gold";
  dialog.onclose = () => {
    dialog.onclose = null;
    if (g.opening) {
      g.opening = false;
      localStorage.trail = JSON.stringify(g);
    }
  };
}

function launchWindow() {
  return g.t === 0 && !g.firstReleases;
}
// Compare published surveys only, never a primary with a general election.
function pollChange() {
  if (g.done || launchWindow() || (general() && g.t === 12)) return "";
  const book = g.surveyBook;
  const current = book?.[`${g.year}-${g.t}-US`];
  const previous = book?.[g.t ? `${g.year}-${g.t-1}-US` : `${g.year}-0-launch`];
  if (!current || !previous) return "";
  const delta = Math.round((current.q - previous.q) * 1000) / 10;
  return ` <small title="Change since the previous national poll">${delta > 0 ? "+" : ""}${delta.toFixed(1)} pts</small>`;
}
function nationwide() {
  const key = [g.year, g.t, launchWindow() ? "launch" : "US"].join("-");
  const book = (g.surveyBook ??= {});
  if (!book[key]) {
    const rows = states
      .filter((s) => !(general() ? g.final : g.primary)[s.code])
      .map((s) => poll(s));
    if (!rows.length) return null;
    const v = rows[0].v.map((_, j) => sum(rows, (r) => r.v[j])),
      n = sum(v, (x) => x);
    const reports = [0, 1, 2].map((j) =>
      sampleSurvey(
        { v, n, q: v[0] / n },
        launchWindow() ? 53 : 52,
        (g.t * 3 + j + (launchWindow() ? 9 : 0)) % 12,
        1200 + j * 300,
      ),
    );
    const totals = v.map((_, j) => sum(reports, (a) => a.v[j]));
    book[key] = { reports, v: totals, n: 4500, q: totals[0] / 4500 };
  }
  return book[key];
}
// Free public polls in the fall. Pollsters start with the states that are usually close, using small
// samples, and reach every state by October. Each entry is [first turn, states polled, reports, sample size].
const fallPolls = [[12, 12, 1, 0.45], [14, 25, 1, 0.6], [16, 51, 1, 1]];
const partyLean = (s) => sum(s.cs, (c) => c.d * c.n) / sum(s.cs, (c) => c.n);
let usuallyClose = null;
function fallPolling(s) {
  const key = g.worldSeed + "-" + (g.world || 0) + "-" + g.year;
  if (usuallyClose?.key !== key)
    usuallyClose = { key, list: states.map((x) => [x.code, Math.abs(partyLean(x) - 0.5)]).sort((a, b) => a[1] - b[1]).map((x) => x[0]) };
  const rank = usuallyClose.list.indexOf(s.code),
    waves = fallPolls.filter(([t, reach]) => g.t >= t && rank < reach);
  // The size settles at the latest wave, and states polled for longer get more reports.
  return { count: Math.min(3, waves.length + Math.max(0, g.t - 16)), size: (fallPolls.filter(([t]) => g.t >= t).at(-1) || [0, 0, 0, 1])[3] };
}
// An unpolled state in the fall: the national race, moved by how far the state usually leans from the country.
function usualResult(s, us) {
  if (g.role === 3 || !us) return us;
  const gap = (partyLean(s) - sum(states, (x) => partyLean(x) * x.pop) / sum(states, (x) => x.pop)) * (g.p ? -1 : 1),
    was = us.v[0] / us.n,
    now = clamp(was + gap, 0.02, 0.98);
  return { ...us, v: us.v.map((x, j) => (j ? (x * (1 - now)) / (1 - was) : now * us.n)) };
}
function surveyWave(s, baseline) {
  const key = [g.year, g.t, s.code].join("-"),
    book = (g.surveyBook ??= {});
  const fall = general() ? fallPolling(s) : null,
    gap = rounds.findIndex((x) => x.includes(s.code)) - g.t;
  const count = launchWindow() ? 0 : fall ? fall.count : Math.max(0, 3 - gap);
  const wave = (book[key] ??= { reports: [] });
  if (wave.reports.length !== count) {
    const raw = baseline || poll(s),
      i = codes.indexOf(s.code);
    wave.reports = Array.from({ length: count }, (_, j) => {
      const firm = j===0 && localHouse.has(s.code) ? localHouse.get(s.code) : (i + g.t * 3 + j) % 12;
      const size = 720 + (firm * 137 + g.t * 37 + i * 19) % 490;
      return sampleSurvey(raw, i, firm, Math.round(size * (fall?.size ?? 1)));
    });
  }
  return wave;
}
function sampleSurvey(raw, i, firm, n) {
  const seed = 100003 * i + g.t * 9173 + firm * 1949;
  const model = firm < 0 ? null : houseModel(i, firm);
  const shares = raw.v.map(x=>x/raw.n);
  const target = model ? shiftSurvey(shares,model.a,model.b,model.actual,!general()) : shares;
  const v = raw.v.map(() => 0);
  for (let k = 0; k < n; k++) {
    let draw = noise(seed+k)+0.5, j = 0;
    while (j < v.length - 1 && draw >= target[j]) draw -= target[j++];
    v[j]++;
  }
  return {
    v,
    n,
    firm,
    side: model?.a ?? (general() && g.role===3 ? 2 : 0),
    effect: model?.estimate,
    primary: !general(),
    cellSeed: seed + 701923,
    date: launchWindow() ? "Launch" : dates[g.t],
    q: v[0] / n,
  };
}
function surveyEstimate(s, mode = g.surveyMode) {
  const raw = poll(s);
  if ((general() ? g.final : g.primary)[s.code]) return raw;
  const { reports, internal } = surveyWave(s, raw);
  const used =
    mode === 1 || !internal
      ? reports
      : mode === 2
        ? [internal]
        : reports.concat(internal);
  const missing = !used.length,
    base = missing ? (general() ? usualResult(s, nationwide()) : nationwide()) : null;
  const n = missing ? base.n : sum(used, (x) => x.n),
    v = raw.v.map(
      (_, j) => ((missing ? base.v[j] : sum(used, (x) => x.v[j])) / n) * raw.n,
    );
  const rows = raw.rows.map((row) => ({ ...row, masked: true }));
  const a = allocation(s, v);
  return {
    ...raw,
    rows,
    v,
    y: v[0],
    q: v[0] / raw.n,
    a,
    won: a[0],
    missing,
    sample: n,
    used,
  };
}
function surveyControls() {
  const staticNotes = {
    2: `Teal counties lean toward your party.${launchWindow() ? " State polls arrive when you end this turn." : ""}`,
    3: "Darker counties have larger voting populations. Click any state to zoom in.",
    4: "Colors show each state’s contest format (open, mixed, closed, or caucus).",
    5: "Darker states award more electoral votes in November.",
    7: "Colors group approximate media markets shared by regional TV ads.",
  };
  if (staticNotes[layer])
    return `<div class="pad mapNote">${staticNotes[layer]}</div>`;
  const note =
    layer === 0
      ? launchWindow()
        ? "Advance to launch early state polls. Completed contests show county returns."
        : "Completed contests show county returns; gray states haven’t voted yet."
      : layer === 6
        ? "Circle size shows delegate weight; color shows simulated polling margin."
        : general() && g.t < 16
          ? "Simulated polls. Pollsters start with the usual battlegrounds, using small samples. Gray states get polls by October."
          : "Simulated polls. Gray states have no poll yet.";
  return `<div class="pad row" style="flex-wrap:wrap;gap:8px;padding-block:10px;background:#edf6f3"><span class=mapNote>${note}</span><select aria-label="Polling source" style="width:auto;max-width:100%" onchange="g.surveyMode=+this.value;render()">${["Published + internal", "Published only", "Internal · public fallback"].map((x, i) => '<option value="' + i + '" ' + (g.surveyMode === i ? "selected" : "") + ">" + x + "</option>").join("")}</select><button class=link onclick="forecasts()">Poll releases →</button></div>`;
}
const pollTiers = [
  ["Quick", 35, 350],
  ["Standard", 80, 600],
  ["Premium", 180, 1600],
];
function pollOrder(i) {
  if (!canSurvey(states[i])) return "";
  return (
    "<h3>Private statewide poll · " +
    states[i].name +
    "</h3><p>One action per survey. Choose one per turn. A staff pollster quadruples the sample.</p>" +
    pollTiers
      .map(([name, baseCost, size], tier) => {
        const fee = scaleCash(baseCost),
          n = size * (g.staff.includes(1) ? 4 : 1);
        return button(
          name +
            " · " +
            money(fee) +
            " · " +
            fmt(n) +
            " voters · ±" +
            (98 / Math.sqrt(n)).toFixed(1) +
            " pts",
          "commission(" + i + "," + tier + ")",
          g.watch || !g.ap || g.cash < fee || g.done,
        );
      })
      .join(" ")
  );
}
function surveyList(i, r) {
  const us = nationwide();
  const line = a => pollCard(a,r.used?.includes(a));
  const national = us
    ? `<h3>National polling · ${pct(us.q)}</h3><p>Simulated releases, grades and biases. Map uses raw samples. Expand for adjusted results and crosstabs.</p>${us.reports.map(line).join("")}<hr>`
    : "";
  if (!r.used)
    return (
      national + "<h3>" + states[i].name + " · Final vote " + pct(r.q) + "</h3>"
    );
  const { reports, internal } = surveyWave(states[i]);
  return (
    national +
    `<h3>${states[i].name} · ${r.missing ? "No selected state poll" : pct(r.q)}</h3>${reports.length ? "" : `<p>${general() ? "Pollsters haven’t reached this state yet. They poll every state by October." : "Public polling starts within two turns of voting, after launch."}</p>`}${reports
      .concat(internal || [])
      .map(line)
      .join(
        "",
      )}${pollOrder(i)}<p>Approximate maximum 95% sampling error. Polls refresh each turn. Private launch polls carry through the first voting date.</p>`
  );
}
function commission(i, tier = 1) {
  if (
    !pollTiers[tier] ||
    !canSurvey(states[i]) ||
    g.watch ||
    g.done ||
    !g.ap ||
    g.cash < scaleCash(pollTiers[tier][1])
  )
    return;
  stateIndex = i;
  county = -1;
  zoom = false;
  if (g.surveyMode === 1) g.surveyMode = 0;
  work(3, tier);
  forecasts(i);
}
// Geographic approximations for shared signals. Preserve original geography even in remixed worlds.
const sharedTV = [
  [
    "Rochester–Mason City–Austin",
    {
      IA: "Cerro Gordo|Floyd|Franklin|Hancock|Howard|Kossuth|Mitchell|Winnebago|Worth",
      MN: "Dodge|Fillmore|Freeborn|Houston|Mower|Olmsted|Steele|Wabasha|Waseca",
    },
  ],
  [
    "Omaha",
    {
      IA: "Pottawattamie|Mills|Harrison|Shelby|Fremont|Page",
      NE: "Douglas|Sarpy|Cass|Saunders|Washington|Dodge",
    },
  ],
  [
    "Sioux City",
    {
      IA: "Woodbury|Plymouth|Sioux|Monona|Cherokee|Ida",
      NE: "Dakota|Dixon|Thurston",
      SD: "Union|Clay",
    },
  ],
  [
    "Quad Cities",
    {
      IA: "Scott|Muscatine|Clinton|Louisa|Des Moines",
      IL: "Rock Island|Henry|Mercer|Whiteside|Knox",
    },
  ],
  [
    "Boston–Manchester",
    {
      NH: "Hillsborough|Rockingham|Merrimack|Strafford|Belknap|Cheshire",
      MA: "Essex|Middlesex|Suffolk|Norfolk|Plymouth|Worcester",
    },
  ],
  [
    "Philadelphia",
    {
      PA: "Philadelphia|Bucks|Chester|Delaware|Montgomery",
      NJ: "Camden|Gloucester|Burlington|Salem",
      DE: "New Castle",
    },
  ],
  [
    "Kansas City",
    {
      MO: "Jackson|Clay|Platte|Cass|Ray",
      KS: "Johnson|Wyandotte|Leavenworth|Miami",
    },
  ],
  [
    "St. Louis",
    {
      MO: "St. Louis|St. Louis city|St. Charles|Jefferson|Franklin",
      IL: "Madison|St. Clair|Monroe|Jersey",
    },
  ],
  [
    "Washington",
    {
      DC: "District of Columbia",
      MD: "Montgomery|Prince George's|Charles|Frederick",
      VA: "Fairfax|Arlington|Loudoun|Prince William|Alexandria city",
    },
  ],
];
// Fatigue. Two rallies a turn wear off in full. More than that builds up, but only to the limit.
const fatigueRules = { rest: 4, limit: 12, tired: 6, step: 3, drain: 2 };
// 0 when rested, then 1 at 6 fatigue, 2 at 9 and 3 at 12.
const fatigueLevel = (n = g.fatigue) =>
  n < fatigueRules.tired ? 0 : 1 + Math.floor((Math.min(n, fatigueRules.limit) - fatigueRules.tired) / fatigueRules.step);
// Momentum lost at turn end. Being tired slows a hot campaign, but never pulls momentum below zero.
const fatigueDrain = (momentum, n = g.fatigue) =>
  Math.min(fatigueRules.drain, fatigueLevel(n), Math.max(0, momentum));
const fatigueNote = (n = g.fatigue) => {
  const loss = Math.min(fatigueRules.drain, fatigueLevel(n));
  return loss ? `costs up to ${loss} momentum when this turn ends` : "";
};
// Each repeat in a TV market this phase gains less than the last: 32% less in primaries, 25% in the fall.
const adRepeat = () => (general() ? 0.75 : 0.68);
const adStrength = (tv) => adRepeat() ** (g.aired?.[tv] || 0);
function tvBuy(s, c) {
  const markets = new Set((c ? [c] : s.cs).map((x) => x.tv));
  for (const other of states)
    for (const x of other.cs)
      if (markets.has(x.tv)) {
        const gain = c ? 0.05 : other === s ? 0.024 : 0.012;
        g.boost[x.id] = (g.boost[x.id] || 0) + gain * adStrength(x.tv) * persuasion();
      }
  g.aired ??= {};
  for (const tv of markets) g.aired[tv] = (g.aired[tv] || 0) + 1;
}
// Average strength of the next ad, weighted by voters.
function adPower(s, c) {
  const cs = c ? [c] : s.cs;
  return (
    cs.reduce((v, x) => v + x.n * adStrength(x.tv), 0) /
    cs.reduce((v, x) => v + x.n, 0)
  );
}
function tvInfo(s, c) {
  const markets = new Set((c ? [c] : s.cs).map((x) => x.tv));
  const spill = states
    .filter((o) => o !== s && o.cs.some((x) => markets.has(x.tv)))
    .map((o) => o.code);
  const power = adPower(s, c),
    pts = (x) => "+" + +(x * power * persuasion()).toFixed(1);
  return (
    (c ? c.tv + " (approx.)" : s.name) +
    " · " +
    (c ? pts(5) + " pts in market" : pts(2.4) + " pts statewide") +
    (power < 0.995 ? " (repeat ad)" : "") +
    (spill.length
      ? " · " +
        (c ? "Also reaches " : pts(1.2) + " pts in shared markets in ") +
        spill.join(", ")
      : "")
  );
}

// Fictional campaign negotiations, including when the roster uses a historical snapshot.
const portfolios = [
  "Treasury",
  "Health and Human Services",
  "Homeland Security",
  "Education",
  "Defense",
  "Energy",
  "State",
  "Commerce",
  "Justice",
  "Transportation",
];
function commitments() {
  return (g.commitments ??= []);
}
function termsFor(i, j) {
  const x = g.offices[i][j],
    issue = (i * 7 + j * 3 + Math.floor(g.seed)) % issues.length;
  const side = x.party === "R" ? 1 : x.party === "D" ? -1 : g.p ? 1 : -1;
  const role = portfolios[issue],
    policy = issues[issue][side === 1 ? 2 : 1];
  const favor = commitments().some(
    (d) =>
      !d.broken && d.kind === "policy" && d.issue === issue && d.side === side,
  );
  return { issue, side, role, policy, favor };
}
function logDeal(text, publicity = false) {
  const when = g.gov
    ? "Year " + g.termYear
    : launchWindow()
      ? "Launch"
      : dates[g.t];
  g.history.push(g.year + " · " + when + " · " + text);
  g.news.push(text);
  if (publicity) g.clips.unshift([when, "Simulation · Campaign desk", text]);
}
function canTalk(x) {
  return (
    !g.done &&
    !g.watch &&
    !g.gov &&
    !x.you &&
    !x.backing &&
    !x.walked &&
    (general() || (allied(x) && !g.primary[x.code]))
  );
}
const dealTrust = (x) =>
  allied(x) ? Math.max(1, threshold(x) - 1) : threshold(x);
function offerPanel(i, j) {
  const x = g.offices[i][j],
    t = termsFor(i, j),
    needed = threshold(x) + 1,
    minDeal = dealTrust(x);
  const promised = commitments().find(
    (d) => d.kind === "role" && d.role === t.role && !d.broken,
  );
  const change = g.platform[t.issue] !== t.side;
  const conflict = commitments().filter(
    (d) =>
      !d.broken &&
      d.kind === "policy" &&
      d.issue === t.issue &&
      d.side !== t.side,
  );
  const locked = !canTalk(x) || !x.contact,
    needTrust = (x.contact || 0) < minDeal;
  const boost = endorsementGain(x) * 100;
  modal(
    "Endorsement talks · " + x.code,
    `<small>Fictional negotiation</small><h2>${x.name} · ${x.role}</h2>
 <p>Backing adds ${boost} points statewide${general() ? "" : ", with half carried into November"}. Relationship ${x.contact || 0}/${needed} for unconditional support (${minDeal} trust required before deal offers).${needTrust ? " Build more trust to negotiate a commitment." : " You can close a deal now or keep talking."}</p>
 <hr><h3>Private offer · ${t.role}</h3><p>${promised ? "Reserved for " + promised.name + "." : "Promise to nominate this official if elected. A leak could cost three momentum and make other officials harder to win over." + (allied(x) ? "" : " Crossing party lines for a Cabinet offer costs 2 momentum immediately.")}</p>
 ${button(needTrust ? "Promise the nomination · needs " + minDeal + " trust" : "Promise the nomination", "signDeal(" + i + "," + j + ",1)", locked || needTrust || !!promised)}
 <hr><h3>Public pledge · ${issues[t.issue][0]}</h3><p>${t.policy} · ${change ? "Changes your platform immediately. −1 momentum." : "Matches your current platform."} Officials who agree become easier to recruit. Opponents on this issue require more trust. Opponents can use this pledge in attack ads. ${conflict.length ? "Breaks agreements with " + conflict.map((d) => d.name).join(", ") + "." : ""}</p>
 ${button(needTrust ? "Commit to " + t.policy + " · needs " + minDeal + " trust" : "Commit to " + t.policy, "signDeal(" + i + "," + j + ",2)", locked || needTrust)}
 <hr><div class=tools>${x.contact >= needed ? button("Accept unconditional support", "signDeal(" + i + "," + j + ",0)", locked) : button("Build trust · 1 action", "meet(" + i + "," + j + ")", locked || !g.ap)}${button("Leave talks", "officials(" + i + ")")}</div>`,
  );
}
function endorsementGain(x) {
  return x.role.startsWith("House")
    ? 0.01
    : x.role === "Senator"
      ? 0.025
      : 0.04;
}
function signDeal(i, j, type) {
  const x = g.offices[i][j],
    t = termsFor(i, j);
  if (
    !canTalk(x) ||
    !x.contact ||
    (!type && x.contact < threshold(x) + 1) ||
    (type && x.contact < dealTrust(x))
  )
    return;
  if (
    type === 1 &&
    commitments().some(
      (d) => !d.broken && d.kind === "role" && d.role === t.role,
    )
  )
    return;
  if (type === 1 && !allied(x)) g.m -= 2;
  if (type === 2 && g.platform[t.issue] !== t.side) {
    g.platform[t.issue] = t.side;
    g.m--;
    checkPledges();
  }
  const gain = endorsementGain(x);
  x.backing = true;
  x.carried = false;
  g.boost[x.code] = (g.boost[x.code] || 0) + gain;
  if (type)
    commitments().push({
      ...t,
      i,
      j,
      code: x.code,
      name: x.name,
      kind: type === 1 ? "role" : "policy",
      label: type === 1 ? t.role + " nomination" : t.policy,
      primary: !general(),
      gain,
    });
  logDeal(
    "Simulated endorsement · " +
      x.name +
      " (" +
      x.code +
      ") · +" +
      gain * 100 +
      " state points" +
      (type === 2 ? " · " + t.policy : ""),
    true,
  );
  render();
  officials(i);
}
function breakDeal(d) {
  if (d.broken) return;
  d.broken = true;
  if (d.convention) {
    g.people[g.pledge].relation -= 4;
    g.m -= 3;
    logDeal("Convention promise withdrawn · Labor · −3 momentum", true);
    return;
  }
  const x = g.offices[d.i][d.j];
  // The official who made the deal may have left office since.
  if (x.name === d.name) {
    x.walked = true;
    x.backing = false;
  }
  g.boost[d.code] =
    (g.boost[d.code] || 0) - d.gain * (general() && d.primary ? 0.5 : 1);
  g.m -= 3;
  logDeal(
    d.name +
      " withdraws support over a broken promise · " +
      d.label +
      " · −3 momentum",
    true,
  );
}
function checkPledges() {
  checkSignatures();
  for (const d of commitments())
    if (d.kind === "policy" && g.platform[d.issue] !== d.side) breakDeal(d);
}
function attackDeal() {
  const phase = general() ? "fallAttack" : "springAttack";
  const d = commitments()
    .filter((d) => !d[phase])
    .sort((a, b) => Number(!!b.broken) - Number(!!a.broken))[0];
  if (!d) return;
  const rival = general()
    ? g.rival
    : g.people.filter((p) => p.active).sort((a, b) => b.power - a.power)[0]
        ?.name;
  if (!rival) return;
  const loss = d.broken ? 4 : d.kind === "role" ? 3 : 2;
  d[phase] = true;
  d.exposed = true;
  g.m -= loss;
  const line =
    rival +
    (d.broken
      ? " runs a broken-promises ad"
      : d.kind === "role"
        ? " airs a leaked staffing memo"
        : " replays your pledge") +
    " · " +
    d.code +
    " · " +
    d.label +
    " · −" +
    loss +
    " momentum";
  logDeal(line, true);
  g.dealAttack = { turn: g.t, index: commitments().indexOf(d), line, loss };
}
function dealAlert() {
  if (!g.dealAttack || g.done) return "";
  const { line } = g.dealAttack,
    adFee = genCash(150, 2);
  return `<section class="pad invitation"><small>Simulated attack ad</small><h3>${line}</h3><div class=tools>${button("Defend the deal · " + money(adFee), "answerDeal(1)", g.cash < adFee || g.watch)}${button("Let it run", "answerDeal(0)")}${button("Review promises", "dealBook()")}</div><p>Respond before ending this turn to recover up to two momentum points.</p></section>`;
}
function answerDeal(pay) {
  const a = g.dealAttack,
    adFee = genCash(150, 2);
  if (!a || g.done || (pay && (g.cash < adFee || g.watch))) return;
  if (pay) {
    g.cash -= adFee;
    g.m += Math.min(2, a.loss);
    logDeal("Campaign buys a response ad · " + commitments()[a.index].label);
  }
  g.dealAttack = null;
  render();
}
function dealBook() {
  modal(
    "Campaign promises",
    "<p>Fictional negotiations. Private offers can leak. Public pledges affect your platform and relationships. Breaking a deal costs the endorsement and three momentum points. Cabinet nominations are submitted at inauguration. Pass a law on each promised issue by the end of your term to earn one approval point per pledge. Each missed pledge costs two.</p>" +
      (commitments()
        .map(
          (d, k) =>
            `<hr><small>${d.code} · ${d.primary ? "Primary" : "General election"} · ${d.kind === "role" ? (d.exposed ? "Leaked" : "Private") : "Public"}</small><h3>${d.name} · ${d.label}</h3><p>${d.broken ? "Broken" : d.fulfilled ? "Kept" : d.missed ? "Unfulfilled" : "Outstanding"}${d.springAttack ? " · Primary attack" : ""}${d.fallAttack ? " · General election attack" : ""}</p>${!d.broken && !g.gov && !g.done && !g.watch ? button("Withdraw promise · −3 momentum", "withdrawDeal(" + k + ")") : ""}`,
        )
        .join("") ||
        "<p>No commitments yet. Meet an official to open talks.</p>") +
      (!g.gov ? button("Elected officials", "officials()") : ""),
  );
}
function withdrawDeal(k) {
  if (g.gov || g.done || g.watch) return;
  breakDeal(commitments()[k]);
  render();
  dealBook();
}

// Name, ideological lane, primary adjustment, November adjustment, coalition.
// [name, ideology, primary points, November points, where the lane is strongest]
const campaignTypes = [
  [
    ["Moderate", 0, 0.9, 1.2, "swing"],
    ["Mainstream Democrat", 1, 0.6, 0, "broad"],
    ["Progressive", 2, -0.3, -0.8, "urban"],
    ["Social Democrat", 2, 2.7, -1, "workers"],
    ["Labor Democrat", 1, 1.7, 0.8, "workers"],
    ["Blue Dog Democrat", 0, 2.9, 2, "rural"],
  ],
  [
    ["Moderate", 0, 1, 1.2, "swing"],
    ["Mainstream Republican", 1, 0.8, 0, "broad"],
    ["Conservative", 2, 0, 0, "faith"],
    ["MAGA", 2, 1.1, -1, "rural"],
    ["Nationalist", 2, 0.7, -0.8, "workers"],
    ["Compassionate Conservative", 1, 0.6, 0.6, "faith"],
  ],
];
function archetype() {
  return campaignTypes[g.p][g.archetype ?? g.ideology ?? 1];
}
// How hard each lane is, from full test campaigns: [primaries, November]. 0 hard or weak, 1 average, 2 easier or strong.
const laneOdds = [
  [[1, 2], [2, 1], [1, 1], [1, 0], [1, 1], [0, 2]],
  [[0, 2], [1, 1], [2, 1], [2, 0], [2, 1], [1, 1]],
];
const laneNotes = [
  [
    "Wins swing voters, but the party base wants more.",
    "The safe choice. Fits most Democratic voters.",
    "Popular in cities, weaker in rural counties.",
    "Big plans for working families that worry swing voters.",
    "Factory towns and unions. Tougher in wealthy suburbs.",
    "Reaches rural voters other Democrats lose.",
  ],
  [
    "Wins swing voters, but the party base wants more.",
    "The safe choice. Fits most Republican voters.",
    "Strong with churchgoers and the party base.",
    "Fires up rural voters, but puts off the middle.",
    "Trade and borders first. Strong in working-class towns.",
    "Faith with a softer tone. Friendlier to the middle.",
  ],
];
const laneTags = ([primary, fall]) =>
  `<em class="${["bad", "mid", "good"][primary]}">Primaries: ${["hard", "medium", "easier"][primary]}</em><em class="${["bad", "mid", "good"][fall]}">November: ${["weak", "average", "strong"][fall]}</em>`;
function laneCards() {
  const party = $("#party").selectedIndex, pick = $("#ideology").selectedIndex;
  $("#laneCards").innerHTML = campaignTypes[party]
    .map((t, i) => `<button type=button class=ladderCard data-lane=${i} aria-pressed=${i === pick} onclick="pickLane(${i})"><b>${t[0]}</b><span>${laneNotes[party][i]}</span><span class=tags>${laneTags(laneOdds[party][i])}</span></button>`)
    .join("");
}
function pickLane(i) {
  $("#ideology").selectedIndex = i;
  seedLaneIssues();
  previewCandidate();
}
function signed(n) {
  return (n > 0 ? "+" : "") + Number(n.toFixed(1));
}
function typeNote(t) {
  return (
    t[0] +
    " · " +
    signed(t[2]) +
    " primary pts · " +
    signed(t[3]) +
    " November pts, before issues and how well the lane fits your party’s voters. " +
    {
      swing: "Stronger in closely divided counties.",
      broad: "No additional local bonus.",
      urban: "Stronger in urban counties, weaker in rural areas.",
      workers: "Stronger in lower-income counties, weaker in affluent areas.",
      rural: "Stronger in rural counties, weaker in cities.",
      faith: "Stronger in counties with higher religious participation.",
    }[t[4]]
  );
}
function typeEffect(c, base, t = archetype(), gen = general()) {
  const d = c.demo;
  const local = {
    swing: 1 - 5 * Math.abs(base - 0.5),
    broad: 0,
    urban: 2 * d.u - 1,
    workers: (60 - d.income) / 30,
    rural: 1 - 2 * d.u,
    faith: 4 * (d.faith - 0.42),
  }[t[4]];
  return (t[gen ? 3 : 2] + 2 * clamp(local, -1, 1)) / 100;
}
function opponents() {
  return (
    g.p
      ? ["Casey Monroe", "Jamie Ortiz", "Drew Kim"]
      : ["Jordan Reed", "Avery Shaw", "Blair Hayes"]
  ).map((name, i) => ({ name, type: campaignTypes[1 - g.p][[1, 3, 0][i]] }));
}
function matchupPoll() {
  const key = g.year + "-" + (launchWindow() ? "launch" : g.t);
  if (g.matchups?.key === key) return g.matchups;
  const total = sum(counties, (c) => c.n),
    base = sum(counties, (c) => c.n * (g.p ? 1 - c.d : c.d)) / total;
  const field = [
    { name: g.name, type: archetype() },
    ...g.people
      .map((p) => ({ ...p, type: campaignTypes[g.p][candidateLane(p, g.people.indexOf(p) + 1)] }))
      .filter((p) => p.active),
  ];
  const rows = field.map((p, k) => {
    const strength = k
      ? (p.power - 1) * 0.018
      : clamp(g.m, -10, 10) * 0.0015 +
        sum(counties, (c) => c.n * alignment(c)) / total;
    const margins = opponents().map((o, j) => {
      const share =
        base +
        (k ? moodPull() : novemberMood()) +
        strength +
        (p.type[3] - o.type[3]) / 100 +
        noise(
          8200 +
            (launchWindow() ? 19 : g.t) * 100 +
            names().indexOf(p.name) * 7 +
            j,
        ) *
          0.035;
      return Math.round(clamp(share, 0.1, 0.9) * 1200) / 6 - 100;
    });
    return { name: p.name, margins, avg: sum(margins, (x) => x) / 3 };
  });
  const delta =
    rows[0].avg -
    sum(rows.slice(1), (r) => r.avg) / Math.max(1, rows.length - 1);
  return (g.matchups = { key, rows, delta, bonus: clamp(delta * 0.25, -2, 2) });
}
function matchupPanel() {
  if (general() || g.done) return "";
  const { rows, bonus, delta } = matchupPoll();
  return `<section class=matchups><h2>Who can win in November?</h2><p>Simulated national head-to-heads against three possible ${g.p ? "Democratic" : "Republican"} nominees. Each cell shows the margin in a two-way race · 1,200 simulated voters per matchup. Under 2 points is a toss-up. A lead of 5 or more rates as likely.</p><div style="overflow:auto"><table><thead><tr><th>Primary field</th>${opponents()
    .map((o) => `<th>${o.name}<br><small>${o.type[0]}</small></th>`)
    .join(
      "",
    )}<th>Average</th></tr></thead><tbody>${rows.map((r) => `<tr><th>${r.name}</th>${[...r.margins, r.avg].map((m) => `<td style="color:${m > 0 ? "#086b60" : "#a3492f"}">${signed(m)}<br><small>${Math.abs(m) < 2 ? "Toss-up" : (Math.abs(m) < 5 ? "Lean " : "Likely ") + (m > 0 ? "win" : "loss")}</small></td>`).join("")}</tr>`).join("")}</tbody></table></div>
 <p>Your average margin runs ${Math.abs(delta).toFixed(1)} points ${delta >= 0 ? "ahead of" : "behind"} your primary rivals. Electability shifts your primary support by ${signed(bonus)} points before local adjustments.</p>
 ${button("Campaign on electability · 1 action", "pitchNovember()", g.watch || !g.ap || g.pitchTurn === g.t)}
 <p>${g.pitchTurn === g.t ? "Active pitch · " + signed(g.pitchExtra) + " extra points through this vote." : "Double the effect for this round. A weak comparison can backfire."} Released polls stay fixed.</p></section>`;
}
function pitchNovember() {
  if (general() || g.done || !g.ap || g.watch || g.pitchTurn === g.t) return;
  g.ap--;
  g.pitchTurn = g.t;
  g.pitchExtra = matchupPoll().bonus;
  g.history.push(
    "Electability pitch · " + signed(g.matchups.bonus) + " extra primary pts",
  );
  dialog.close();
  render();
}
function pollingChart() {
  const waves = [];
  for (let t = general() ? 12 : -1; t <= (general() ? 18 : 11); t++) {
    const w =
      g.surveyBook?.[
        [g.year, Math.max(0, t), t < 0 ? "launch" : "US"].join("-")
      ];
    if (w) waves.push(w);
  }
  if (!waves.length) return "";
  const last = waves.at(-1),
    labels = names().slice(0, last.v.length);
  const top = Math.min(
    100,
    Math.max(
      30,
      Math.ceil(
        Math.max(
          ...waves.flatMap((w) =>
            w.reports.flatMap((r) => r.v.map((v) => (100 * v) / r.n)),
          ),
        ) / 10,
      ) * 10,
    ),
  );
  const x = (i) =>
      waves.length === 1 ? 398 : 66 + (i * 660) / (waves.length - 1),
    y = (q) => 277 - (q * 25000) / top;
  let svg = '<rect x="46" y="16" width="702" height="261" fill="#edf0f2"/>';
  for (let n = 0; n <= top; n += 10)
    svg += `<path d="M46 ${y(n / 100)}H748" stroke="white" stroke-width="2"/><text x="40" y="${y(n / 100) + 5}" text-anchor="end">${n}%</text>`;
  waves.forEach((w, i) => {
    svg += `<path d="M${x(i)} 16V277" stroke="white"/><text text-anchor="middle" x="${x(i)}" y="${i % 2 ? 314 : 295}">${w.reports[0].date}</text>`;
  });
  labels.forEach((name, k) => {
    const color = palette[k % palette.length],
      points = [];
    waves.forEach((w, i) => {
      if (!w.v[k]) return;
      points.push([x(i), y(w.v[k] / w.n)]);
      w.reports.forEach((a, j) => {
        svg += `<circle cx="${x(i) + (j - 1) * 10}" cy="${y(a.v[k] / a.n)}" r="${Math.sqrt(a.n) / 8}" fill="${color}" fill-opacity=".48" stroke="${color}"><title>${name} · ${surveyFirms[a.firm]} · ${a.date} · ${pct(a.v[k] / a.n)} · n=${a.n}</title></circle>`;
      });
    });
    if (!points.length) return;
    let path = "M" + points[0].join(" ");
    points.slice(1).forEach(([a, b], j) => {
      const [c, d] = points[j],
        mid = (a + c) / 2;
      path += " C" + [mid, d, mid, b, a, b].join(" ");
    });
    svg += `<path d="${path}" fill="none" stroke="${color}" stroke-opacity=".12" stroke-width="10"/><path d="${path}" fill="none" stroke="${color}" stroke-width="3"/>`;
  });
  return `<section class=pollplot><h2>National ${general() ? "general election" : g.partyLabel + " primary"} polling · ${g.year}</h2><p>Simulated surveys · Larger dots represent larger samples. ${waves.length === 1 ? "Trend lines appear after the next release." : ""} Lines connect sample-weighted averages. Hover over a poll for details.</p><div style="overflow:auto"><svg role="img" aria-label="National polling by candidate and date" viewBox="0 0 760 325">${svg}</svg></div><div class=pollkey>${labels.map((name, k) => `<span><i class=dot style="background:${palette[k]}"></i>${name} <b>${last.v[k] ? pct(last.v[k] / last.n) : "Out"}</b></span>`).join("")}</div></section>`;
}

// Ready-made candidates. Each one fills in the normal setup form, then launches.
const quickPicks = [
  {
    name: "Taylor Brooks",
    party: 0,
    archetype: 1,
    career: [[0, 4]],
    background: 0,
    home: "IA",
    town: "Polk",
    pitch: "Iowa governor. Strong at home on Super Tuesday.",
  },
  {
    name: "Jordan Reyes",
    party: 0,
    archetype: 2,
    career: [[3, 8]],
    standing: 2,
    background: 0,
    home: "NV",
    town: "Clark",
    pitch: "Nevada activist and outsider. Less money, but volunteers turn out more voters.",
  },
  {
    name: "Casey Whitfield",
    party: 1,
    archetype: 2,
    career: [
      [4, 6],
      [1, 6],
    ],
    background: 1,
    home: "SC",
    town: "Greenville",
    pitch: "South Carolina senator. Starts with the most money.",
  },
  {
    name: "Morgan Hale",
    party: 1,
    archetype: 1,
    career: [[2, 20]],
    background: 3,
    home: "NH",
    town: "Hillsborough",
    pitch: "New Hampshire general. Early momentum and cheap rallies.",
  },
];
function quickStart() {
  const cards = (party) =>
    join(
      quickPicks.map((q, i) =>
        q.party !== party
          ? ""
          : `<button class="quickPick ${party ? "rep" : "dem"}" onclick="quickLaunch(${i})">${portrait(q.name)}<b>${q.name}</b><small>${campaignTypes[party][q.archetype][0]}</small><span>${q.pitch}</span></button>`,
      ),
    );
  modal(
    "Quick start",
    `<p>Pick a candidate and start in the 2028 primaries.${g.people ? " This replaces your saved campaign." : ""}</p><h3>Democratic</h3><div class=quickPicks>${cards(0)}</div><h3>Republican</h3><div class=quickPicks>${cards(1)}</div><p><button class=link onclick="setup()">Build your own instead →</button></p>`,
  );
}
function quickLaunch(i, confirmed = false) {
  const q = quickPicks[i];
  if (g.people && !confirmed) {
    return confirmAction(
      "Replace saved campaign?",
      "<p>Starting a quick campaign will replace your current saved campaign. Use Save slots if you want to keep it.</p>",
      "Replace & start",
      () => quickLaunch(i, true),
    );
  }
  setup();
  const home = codes.indexOf(q.home),
    town = states[home].cs.findIndex((c) => c.name === q.town);
  $("#who").value = q.name;
  document.querySelectorAll(".feature").forEach((el,j)=>el.selectedIndex=likeness(q.name)[j]??(j===7&&likeness(q.name)[1]===1?5:0));
  $("#party").selectedIndex = q.party;
  platformOptions();
  $("#ideology").selectedIndex = q.archetype;
  if (typeof seedLaneIssues === "function") seedLaneIssues(true);
  $("#background").selectedIndex = q.background;
  $("#standing").selectedIndex = q.standing ?? 1;
  careerPath = dateCareer(q.career);
  $("#origin").value = String(home);
  towns();
  $("#town").value = String(town);
  previewCandidate();
  const choices = draftChoices(true);
  stopReel();
  quickPrimaries(...choices);
}
// Quick start skips the opening chapters: the 2026 midterms use the real results, the party
// committee votes without your influence, the run-up year passes untouched and you announce at home.
function quickPrimaries(...args) {
  start(...args);
  dialog.onclose = null;
  if (beginMidterm()) {
    g.midterm.auto = true;
    playMidterm(true);
    finishMidterm();
  }
  if (insiderOpen()) holdVotes();
  dialog.onclose = null;
  if (dialog.open) dialog.close();
  if (!g.runup && g.opening) beginRunup();
  if (runupOpen()) skipRunup();
  dialog.onclose = null;
  if (launchOpen()) announceNow();
  else {
    render();
    window.scrollTo(0, 0);
  }
}
// Before the first state polls every state is gray, so open on party lean.
function homeLayer() {
  return !general() && launchWindow() ? 2 : 1;
}
function firstRace() {
  const first = nextRaces()[0];
  return first ? codes.indexOf(first.s.code) : 38;
}
// extra: news to show above the steps, so the run-up year ends in one window instead of two.
function openingBrief(extra = "") {
  const first = nextRaces()[0];
  const goal = first ? `Win <b>${fmt(majority())} delegates</b> to become the nominee. ${first.s.name} votes first on ${dates[first.t]}.`
    : g.settings[7] === 1 ? "Win the national popular vote." : "Win 270 electoral votes.";
  modal(
    "You’re running for president.",
    `<div class=invitation><small>${g.announcement}</small>${launchNote()}</div>${extra}
    ${laneSummary()}<p>${goal} You have <b>${money(g.cash)}</b> and <b>${g.ap} moves</b> this turn.</p>
    <button class=gold onclick="dialog.close()">Enter Campaign HQ →</button>`,
  );
  dialog.onclose = () => {
    dialog.onclose = null;
    if (g.opening) {
      g.opening = false;
      localStorage.trail = JSON.stringify(g);
    }
  };
}
function hideCoach() {
  g.coachOff = true;
  g.learn = false;
  render();
}
function coachAct(i) {
  if (i !== 3) stateIndex = firstRace();
  county = -1;
  zoom = false;
  if (i) return action(i);
  render();
  rallyDesk();
}
// One suggestion at a time until the first turn ends.
function coach() {
  if (g.coachOff || g.watch || g.done || general() || g.t || g.archive?.length)
    return "";
  const race = nextRaces()[0];
  if (!race) return "";
  const full = g.staff.includes(0) ? 5 : 4,
    left = `${g.ap} move${g.ap === 1 ? "" : "s"} left`,
    i = codes.indexOf(race.s.code),
    save = stateIndex;
  stateIndex = i;
  const adCost = cost(1),
    rallyCost = cost(0);
  stateIndex = save;
  // What the first state still needs, so the advice follows what you've done and what you can afford.
  const place = race.s.name,
    ads = Math.max(0, ...race.s.cs.map((c) => g.aired?.[c.tv] || 0)),
    rallied = g.rallied?.turn === g.t && g.rallied.states.includes(race.s.code),
    office = race.s.cs.some((c) => g.field[c.id]),
    // About one full turn: a rally, two rounds of ads and an office.
    turnCost = rallyCost + adCost * 2 + cost(2),
    raise = ["Fundraise · +" + money(fundraiseAmount()), "coachAct(3)"],
    rally = [`Hold a rally · from ${money(rallyCost)}`, "coachAct(0)"],
    buyAds = [`Run TV ads · ${money(adCost)}`, "coachAct(1)"];
  let title, text, act;
  if (!g.ap)
    [title, text, act] = launchWindow()
      ? [
          "See where you stand",
          "End the turn for state polls. They estimate support in each state. Momentum helps you gain support across the country.",
          ["End turn →", "endTurn()"],
        ]
      : [
          "End your turn",
          "You’re out of moves. End the turn to see what happens next.",
          ["End turn →", "endTurn()"],
        ];
  else if (!rallied && !ads && g.cash >= rallyCost && launchWindow())
    [title, text, act] = [
      `Start in ${place}`,
      `It votes first, on ${dates[race.t]}. A rally there builds support across the state. Pick a venue you can fill.`,
      rally,
    ];
  else if (g.cash < turnCost && launchWindow())
    [title, text, act] = [
      "Raise money first",
      `You have ${money(g.cash)}. A full turn of rallies, ads and an office costs about ${money(turnCost)}.`,
      raise,
    ];
  else if (ads < (launchWindow() ? 1 : 2) && g.cash >= adCost)
    [title, text, act] = [
      `Reach voters in ${place}`,
      launchWindow()
        ? "TV reaches the whole state. Each repeat in the same market does less."
        : `You have ${left}. ${ads ? `Another round of ads there works ${Math.round(adPower(race.s) * 100)}% as well as the first.` : "Your ads haven’t run there yet."}`,
      buyAds,
    ];
  else if (!office && g.cash >= cost(2))
    [title, text, act] = [
      `Build a team in ${place}`,
      "Select a county, then open a field office to turn out more voters there." + (g.mood && !g.mood.picked ? " Your National mood choice is free this turn." : ""),
      county >= 0 && stateIndex === i
        ? [`Open field office · ${money(cost(2))}`, "action(2)"]
        : [`Explore ${place} counties`, `choose(${i})`],
    ];
  else if (!rallied && g.cash >= rallyCost)
    [title, text, act] = [
      `Rally in ${place}`,
      `You have ${left}. It votes on ${dates[race.t]}, and more ads there would do less each time.`,
      rally,
    ];
  else
    [title, text, act] = [
      "Save for the next states",
      `${place} is covered. You have ${left} and ${money(g.cash)}, and unused moves expire.`,
      raise,
    ];
  return `<section class=coach><div><small>Campaign manager</small><h2>${title}</h2><p>${text}</p></div><div class=coachActs>${button(...act)}<button class=link onclick="hideCoach()">Skip tutorial</button>${toolLevel() < 4 ? allToolsButton() : ""}</div></section>`;
}
// Phones only: keeps the four actions and End turn within reach of the map.
function actionBar(locked) {
  const s = states[stateIndex],
    c = s.cs[county],
    off = g.watch || g.done || !g.ap;
  const item = (i, label, fn, disabled) =>
    `<button onclick="${fn}" ${disabled ? "disabled" : ""}>${label}<small>${i === 3 ? "+" + money(fundraiseAmount()) : money(cost(i))}</small></button>`;
  return `<div class=actionBar><div class=actionBarTop><button class=link onclick="focusState()">${c ? c.name + ", " + s.code : s.name} ▾</button><span>${g.done ? "Race complete" : `${g.ap} move${g.ap === 1 ? "" : "s"} left · ${money(g.cash)}`}</span><button class=gold onclick="endTurn()">${turnLabel()} →</button></div>${g.done ? "" : `<div class=actionBarItems>${item(0, "Rally", "rallyDesk()", off || locked || g.cash < cost(0))}${item(1, "TV ads", "action(1)", off || locked || g.cash < cost(1))}${item(2, "Office", "action(2)", off || locked || !c || g.cash < cost(2))}${item(3, "Fundraise", "action(3)", off)}</div>`}</div>`;
}
function focusState() {
  const el = $("#stateSelect");
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  el.focus({ preventScroll: true });
}

// Career builder. Stops run from first job to latest, each [job, years].
let careerPath = [];
const newcomer = 10;
const isOffice = (job) => [0, 1, 4, 5, 6, 7, 8].includes(job);
// Per year served: experience, authenticity, baggage. Then default years, longest run, rounded yearly pay in $K.
const careerJobs = [
  [5, -1.2, 1.8, 4, 12, 150],
  [3.5, -1.2, 1.6, 6, 36, 174],
  [2, 0.2, 0.4, 20, 36, 150],
  [1, 1.2, 0.3, 8, 30, 60],
  [3, -1.2, 1.5, 6, 36, 174],
  [3.5, -0.4, 1.2, 4, 16, 130],
  [5, -1.5, 2, 4, 8, 205],
  [6, -1.5, 1.8, 4, 8, 235],
  [2, -0.4, 0.8, 6, 20, 40],
  [0.8, 0, 0.4, 8, 45, 500],
  [0, 0, 0, 0, 0, 0],
];
// Past this many years in business, voters start to distrust the fortune.
const richYears = 12;
const pay = (k) => money(k);
// Each job as [name, years, yearly pay]. A career played in the game covers its two offices.
const payRows = (plan) =>
  plan.career
    ? plan.career.map(([job, years]) => [resumes[job][0], years, careerJobs[job][5]])
    : [
        $("#local").selectedIndex
          ? ["State legislature", 4, 40]
          : ["Local council", 4, 30],
        [resumes[plan.resume][0], 4, careerJobs[plan.resume][5]],
      ];
const earned = (rows) => sum(rows, ([, years, rate]) => years * rate);
// Candidates start with $50K and save a fifth of their pay.
const saved = (total) => 50 + Math.round(total / 5);
const personalMoney = (plan) =>
  plan.savings ??
  (plan.career
    ? saved(sum(plan.career, ([job, years]) => careerJobs[job][5] * years))
    : 0);
// Effects: start and turn are campaign cash in $K, primary is points, risk is percentage points of bad news.
const moneyPolicies = [
  {
    title: "Super PACs",
    about: "Outside groups can raise unlimited money, but they can’t coordinate their ads with you.",
    options: [
      ["Reject them", "Rejects super PACs", { primary: 0.7, turn: -200 }, "Also rules out PAC receptions in the war room."],
      ["Keep your distance", "Keeps distance from super PACs", {}, "They stay out of your race."],
      ["Welcome them", "Welcomes super PACs", { primary: -1, general: -0.5, risk: 6, ads: 1 }, "Their ads add 2.5 points in a key state every turn."],
    ],
  },
  {
    title: "Campaign donors",
    about: "Who pays for your campaign?",
    options: [
      ["Small donors only", "Small donors only", { start: -1000, turn: 125 }, "Slow start, steady money later."],
      ["A mix", "Small and large donors", {}, "No bonus or penalty."],
      ["Big donors first", "Big donors first", { start: 2000, turn: -75, primary: -0.5 }, "Fast start, but fewer small gifts."],
    ],
  },
  {
    title: "Self-funding",
    about: "How much of your savings goes in at launch? You can add the rest later. The more you put in, the more it looks like you’re buying the race.",
    options: [
      ["Keep it separate", "Spends no personal money", { own: 0 }, ""],
      ["Put in half", "Puts in half of personal savings", { own: 0.5 }, "Only worth it with real wealth. Most savings barely register next to a campaign’s millions."],
      ["Go all in", "Puts in all personal savings", { own: 1 }, "Only worth it with real wealth. Most savings barely register next to a campaign’s millions."],
    ],
  },
  {
    title: "Tax returns",
    about: "What will you show voters about your finances?",
    options: [
      ["Release them all", "Releases all tax returns", { risk: -8, momentum: -3 }, "A rough first week, then fewer surprises."],
      ["Share a summary", "Shares a tax summary", {}, "No bonus or penalty."],
      ["Keep them private", "Keeps tax returns private", { risk: 8, momentum: 3 }, "A clean launch, but reporters keep digging."],
    ],
  },
  {
    title: "Where you started",
    about: "What did you have before your career paid off?",
    options: [
      ["Salary saver", "Salary saver", {}, "No bonus or penalty."],
      ["Student loans", "Student loans", { savings: -35, primary: 0.5 }, "Voters with debt relate to you."],
      ["Investor", "Investor", { savings: 60, risk: 2 }, "Reporters check your trades."],
      ["Inherited estate", "Inherited estate", { savings: 300, risk: 4, primary: -0.5 }, "Harder to look like an ordinary voter."],
    ],
  },
];
const defaultMoney = [1, 1, 0, 1, 0];
let moneyChoice = defaultMoney.slice();
const moneyEffect = (kind, picks = g.launchPlan?.money || defaultMoney) =>
  moneyPolicies.reduce((n, p, i) => n + (p.options[picks[i] ?? defaultMoney[i]][2][kind] || 0), 0);
// Cash the plan adds at launch: era-scaled donor cash plus the candidate's own personal share.
const planCash = (plan, year = typeof runYear === "function" ? runYear() : g?.year ?? 2028) =>
  scaleCash(moneyEffect("start", plan.money), year) +
  Math.round(personalMoney(plan) * moneyEffect("own", plan.money));
const newsRisk = (t, picks) =>
  clamp(badNews(t) + moneyEffect("risk", picks) / 100, 0.25, 0.85);
// Super PAC ads run in the biggest state voting next, or the closest one in November.
// Evaluates each state once and ranks by vote-margin closeness (works in 2-way and 3-way races).
function closestStates(count = 1) {
  const scored = states.map((state) => ({
    state,
    gap: Math.abs(mapShare(poll(state)) - 0.5),
  }));
  scored.sort((a, b) => a.gap - b.gap);
  return scored.slice(0, count).map((x) => x.state);
}
function closestState() {
  return closestStates(1)[0];
}
function outsideAds() {
  if (!moneyEffect("ads")) return "";
  let next;
  if (general()) next = [closestState()];
  else {
    const upcoming = (rounds[g.t + 1] || []).map(
      (code) => states[codes.indexOf(code)],
    );
    next = (
      upcoming.length
        ? upcoming
        : states.filter((s) => !g.primary[s.code])
    ).sort((a, b) => b.del - a.del);
  }
  if (!next.length) return "";
  g.boost[next[0].code] = (g.boost[next[0].code] || 0) + 0.025 * persuasion();
  return "A super PAC backing you runs ads in " + next[0].name + ".";
}
// How the money policies moved this turn's cash.
function moneyNote() {
  const turn = moneyEffect("turn"),
    [pac, donors] = g.launchPlan?.money || defaultMoney;
  if (!turn) return "";
  return (
    [
      donors === 0 && "Small donors keep giving.",
      donors === 2 && "Few small gifts are coming in.",
      pac === 0 && "Saying no to super PACs costs you some donors.",
    ]
      .filter(Boolean)
      .join(" ") + ` ${turn > 0 ? "+" : "−"}${pay(Math.abs(turn))} this turn.`
  );
}
// Names a risky money policy behind a finance scandal.
function scandalCause() {
  const [pac, , , taxes] = g.launchPlan?.money || defaultMoney,
    causes = [
      pac === 2 && "Reporters trace who funds your super PAC.",
      buysElection() && "Critics say you are buying the election.",
      taxes === 2 && "Reporters keep asking for your tax returns.",
    ].filter(Boolean);
  return causes.length ? causes[Math.floor(Math.random() * causes.length)] : "";
}
const effectTags = (f, savings, yr = runYear()) =>
  [
    f.own != null && [f.own ? "+" + money(Math.round(savings * f.own)) + " campaign cash" : "No cash added", !!f.own],
    f.own && ownPoints(savings * f.own, yr) >= 0.05 && ["−" + ownPoints(savings * f.own, yr).toFixed(1) + " pts all campaign", false],
    f.own && ownRisk(savings * f.own, yr) >= 0.005 && [plusMinus(Math.round(ownRisk(savings * f.own, yr) * 100)) + "% bad news chance", false],
    f.own && ownDonors(0) - ownDonors(savings * f.own, yr) >= 0.005 && ["−" + Math.round((1 - ownDonors(savings * f.own, yr)) * 100) + "% from donors", false],
    f.savings && [(f.savings > 0 ? "+" : "−") + pay(Math.abs(f.savings)) + " savings", f.savings > 0],
    f.start && [(f.start > 0 ? "+" : "−") + money(scaleCash(Math.abs(f.start), yr)) + " at launch", f.start > 0],
    f.turn && [(f.turn > 0 ? "+" : "−") + money(scaleCash(Math.abs(f.turn), yr)) + " each turn", f.turn > 0],
    f.ads && ["Free outside ads", true],
    f.primary && [plusMinus(f.primary, f.primary % 1 ? 1 : 0) + (Math.abs(f.primary) === 1 ? " pt" : " pts") + " in primaries", f.primary > 0],
    f.general && [plusMinus(f.general, f.general % 1 ? 1 : 0) + (Math.abs(f.general) === 1 ? " pt" : " pts") + " in November", f.general > 0],
    f.momentum && [plusMinus(f.momentum) + " momentum", f.momentum > 0],
    f.risk && [plusMinus(f.risk) + "% bad news chance", f.risk < 0],
  ].filter(Boolean);
function moneyPage() {
  moneyChoice = defaultMoney.slice();
  return `<h2>Wealth, fundraising and connections</h2><p class=careerSub>Decide how you’ll pay for this campaign and where you stand. Every choice has a trade-off.</p>
 <div id=payBox></div>
 <div class=moneyGrid>${join(
   moneyPolicies.map(
     (p, i) =>
       `<section class="moneyPolicy ${p.options.length > 3 ? "wide" : ""}"><h3>${p.title}</h3><p>${p.about}</p><div class=moneyOptions>${join(
         p.options.map(
           ([name, , , note], j) =>
             `<button type=button class=ladderCard data-money="${i}-${j}" onclick="pickMoney(${i},${j})"><b>${name}</b><span class=tags></span>${note ? `<span>${note}</span>` : ""}</button>`,
         ),
       )}</div></section>`,
   ),
 )}</div>
 <div id=moneySummary class=ladderPreview role=status></div>

 `;
}
function pickMoney(i, j) {
  moneyChoice[i] = j;
  previewCandidate();
}
function showMoney(plan, funds) {
  const rows = payRows(plan),
    total = earned(rows),
    savings = plan.savings;
  $("#payBox").innerHTML =
    `<div><b>Your personal money</b><strong>${pay(savings)}</strong><small>${plan.account.label} · ${pay(total)} career pay · ${pay(plan.account.debt)} debt</small></div><ul>${join(rows.map(([name, years, rate]) => `<li><span>${name}</span>${years ? `${years} ${years === 1 ? "year" : "years"} × ${pay(rate)} = <b>${pay(years * rate)}</b>` : "No public salary"}</li>`)) || "<li>Pick a role to start earning.</li>"}</ul>`;
  const yr = runYear();
  document.querySelectorAll("[data-money]").forEach((b) => {
    const [i, j] = b.dataset.money.split("-").map(Number);
    b.setAttribute("aria-pressed", moneyChoice[i] === j);
    b.querySelector(".tags").innerHTML = join(
      effectTags(moneyPolicies[i].options[j][2], savings, yr).map(
        ([text, good]) => `<em class="${good ? "good" : "bad"}">${text}</em>`,
      ),
    );
  });
  const primary = moneyEffect("primary", moneyChoice),
    baseTurn = difficultyTurnBase[$("#challenge")?.selectedIndex ?? 2],
    netTurn = scaleCash(baseTurn + moneyEffect("turn", moneyChoice), yr);
  $("#moneySummary").innerHTML =
    `<span><b>${money(funds)}</b> campaign cash at launch</span><span><b>${netTurn >= 0 ? "+" + money(netTurn) : "−" + money(Math.abs(netTurn))}</b> each turn (×4 in general)</span><span><b>${primary ? plusMinus(primary, primary % 1 ? 1 : 0) : 0}</b> pts in primaries</span><span><b>${Math.round(clamp(newsRisk(careerTraits(plan.career), moneyChoice) + ownRisk(savings * moneyEffect("own", moneyChoice), yr), 0.15, 0.9) * 100)}%</b> chance of bad news</span>`;
}
// Experience, authenticity and baggage from 0 to 100. Null for careers played out in the game and older saves.
function careerTraits(path) {
  if (!path?.length) return null;
  let learned = 6,
    authentic = 60,
    baggage = 10;
  for (const [job, years] of path) {
    const [exp, real, risk] = careerJobs[job];
    learned += exp * years;
    authentic += real * years;
    baggage += risk * years;
    if (job === newcomer) {
      authentic += 20;
      baggage -= 5;
    }
    if (job === 9) {
      const excess = Math.max(0, years - richYears);
      authentic -= 2 * excess;
      baggage += excess;
    }
  }
  return {
    experience: Math.round(100 * (1 - Math.exp(-learned / 60))),
    authenticity: Math.round(clamp(authentic, 5, 95)),
    baggage: Math.round(clamp(baggage, 0, 95)),
  };
}
const debateEdge = (t) =>
  !t || (t.experience >= 25 && t.experience < 60)
    ? 0
    : t.experience < 25
      ? -1
      : t.experience < 80
        ? 1
        : 2;
// Authenticity moves primary voters. Experience moves general election voters.
const careerSupport = (t, gen) =>
  !t
    ? 0
    : gen
      ? (t.experience - 40) * 0.00025
      : (t.authenticity - 55) * 0.0005;
const badNews = (t) =>
  t ? clamp(0.5 + (t.baggage - 20) * 0.004, 0.4, 0.75) : 0.5;
const plusMinus = (n, digits = 0) =>
  (+n.toFixed(digits) < 0 ? "−" : "+") + Math.abs(n).toFixed(digits);
function traitRows(t, path, picks, savings) {
  const total = sum(path, ([job, years]) => careerJobs[job][5] * years);
  return [
    [
      "Experience",
      t.experience,
      `${plusMinus(careerSupport(t, true) * 100, 1)} pts in the general election · ${debateEdge(t) ? plusMinus(debateEdge(t)) : "No change"} in debates`,
      "Grows with years in high public office; boosts general-election appeal and debate scores.",
    ],
    [
      "Freshness",
      t.authenticity,
      `${plusMinus(careerSupport(t, false) * 100, 1)} pts in primaries`,
      "Higher for newcomers, activists, and shorter Washington tenures; boosts primary appeal.",
    ],
    [
      "Personal money",
      clamp(Math.round(Math.sqrt((savings ?? saved(total)) / 4600) * 100), 3, 100),
      `${pay(savings ?? saved(total))} saved · ${pay(total)} in career pay`,
      "Your own savings: $50K, a fifth of your pay from each job, and any head start or debt. You choose how much goes into the campaign.",
    ],
    [
      "Baggage",
      t.baggage,
      `${Math.round(newsRisk(t, picks) * 100)}% chance each turn’s news is bad`,
      "Rises with longer time in public office or extended business fortunes; increases negative-press risk.",
    ],
  ];
}
// Setup keeps careerPath stops as [job, years, first year], in order and without overlaps.
const careerLimit = 5;
let careerYear = 0,
  careerAxis = null;
const runYear = () => parseInt($("#era")?.value) || g?.year || 2028;
const careerAge = (path) =>
  pathMinimum(path||[],runYear());
// Fits stops together: later jobs move out of the way of stop i, then everything ends by the run.
function packCareer(path, i = 0) {
  for (let j = i + 1; j < path.length; j++)
    path[j][2] = Math.max(path[j][2], path[j - 1][2] + path[j - 1][1]);
  let limit = runYear();
  for (let j = path.length - 1; j >= 0; j--) {
    if (path[j][0] === newcomer) path[j][2] = limit;
    path[j][2] = Math.min(path[j][2], limit - path[j][1]);
    limit = path[j][2];
  }
  return path;
}
// Gives stops back-to-back years that lead up to the run.
function dateCareer(path) {
  let at = runYear() - sum(path, (x) => x[1]);
  return path.map(([job, years]) => {
    const stop = [job, years, at];
    at += years;
    return stop;
  });
}
// Sets the years of one stop. False if the career would start before age 24 on an 80-year-old.
function careerSpan(i, from, to, edge) {
  const next = careerPath.map((x) => x.slice()),
    longest = careerJobs[next[i][0]][4];
  to = Math.min(to, runYear());
  if (edge === "from") from = clamp(from, to - longest, to - 1);
  else if (edge === "to") to = clamp(to, from + 1, from + longest);
  next[i] = [next[i][0], to - from, from];
  packCareer(next, i);
  if (next[0][2] < runYear() - 56) return false;
  careerPath = next;
  return true;
}
// Years shown on a track. Spare years leave room to drag the first role earlier.
function careerRange(path, end, spare = 0) {
  return [
    Math.min(Math.max(path[0][2] - spare, end - 56), end - 16),
    end,
  ];
}
function careerTicks([from, to]) {
  const gap = to - from > 36 ? 10 : to - from > 18 ? 5 : 4,
    ticks = [];
  for (let y = Math.ceil(from / gap) * gap; y < to - (to - from) * 0.17; y += gap)
    ticks.push(y);
  return join(
    ticks.map(
      (y) =>
        `<span class="${to - y < (to - from) * 0.28 ? "tight" : ""}" style="left:${(100 * (y - from)) / (to - from)}%">${y}</span>`,
    ),
  );
}
function careerBar([job, years, start], [from, to], drag = "") {
  const scale = 100 / (to - from);
  return `<i class="careerBar job${job}" style="left:${(start - from) * scale}%;width:${years * scale}%" ${drag}></i>`;
}
const careerQuestion = () =>
  [
    "What was your first role?",
    "What came next?",
    "And after that?",
    "What else?",
    "One more?",
    "That’s a full career",
  ][careerPath.length];
function yearSelect(i, edge) {
  const [job, years, start] = careerPath[i],
    value = edge === "from" ? start : start + years,
    first = edge === "from" ? runYear() - 56 : start + 1,
    last =
      edge === "from"
        ? runYear() - 1
        : Math.min(runYear(), start + careerJobs[job][4]);
  let list = "";
  for (let y = first; y <= last; y++)
    list += `<option ${y === value ? "selected" : ""}>${y}</option>`;
  return `<select aria-label="${resumes[job][0]}, ${edge === "from" ? (isOffice(job) ? "took office" : "started") : "left"}" onchange="careerPick(${i},'${edge}',+this.value)">${list}</select>`;
}
function careerBox() {
  const last = careerPath.length - 1,
    end = runYear();
  if (last < 0)
    return `<p class=careerEmpty>Choose a role to start your timeline, then add up to ${careerLimit} roles in order. Need an idea? Open the examples below.</p>${presidentPaths()}`;
  const range = careerAxis || careerRange(careerPath, end, 6),
    rich = careerPath.some(
      ([job, years]) => job === 9 && years > richYears,
    ),
    rows = careerPath.map((stop, i) => {
      const [job, years] = stop,
        name = job===5 && chosenCity() ? mayorTitle(chosenCity()) : resumes[job][0],
        canUp = i > 0 && job !== newcomer,
        canDown =
          i < last &&
          job !== newcomer &&
          careerPath[i + 1][0] !== newcomer;
      return `<div class=careerRow><span class="careerNo job${job}">${i + 1}</span><div class=careerName><b>${name}</b><small>${job === newcomer ? "First run for office" : years + (years === 1 ? " year" : " years") + " · " + pay(careerJobs[job][5]) + "/yr"}${i === last ? ' <span class=perkTag>Active perk</span>' : ""}</small></div><div class=careerTrack>${job === newcomer ? "" : careerBar(stop, range, `title="Drag bar to shift years, or drag either edge to resize." onpointerdown="careerDrag(event,${i})"`)}</div><div class=careerDates>${job === newcomer ? "" : `<span>${isOffice(job) ? "Took office" : "Started"}</span>${yearSelect(i, "from")}<span>Left</span>${yearSelect(i, "to")}`}</div><div class=stopTools>${canUp ? `<button type=button aria-label="Move ${name} earlier" title="Move earlier" onclick="careerMove(${i},-1)">↑</button>` : ""}${canDown ? `<button type=button aria-label="Move ${name} later" title="Move later" onclick="careerMove(${i},1)">↓</button>` : ""}<button type=button aria-label="Remove ${name}" title="Remove" onclick="pickResume(${job})">×</button></div></div>`;
    });
  return `<h3>Your timeline</h3><div class="careerRow careerHead"><div class="careerTrack axis">${careerTicks(range)}<span class=runMark style="left:100%">${end} run</span></div></div>${join(rows)}<p id=careerNote role=status>${rich ? "Voters are starting to distrust a fortune this big. " : ""}Drag a bar (or either edge) or pick years. Your latest role grants its card perk (${pathCards[careerPath[last][0]][1]}). </p>${ageAtStart()}<h3>How voters see you</h3>${traitMeters(traitRows(careerTraits(careerPath), careerPath, moneyChoice, launchPlan().savings))}${presidentPaths()}`;
}
// Real careers before a run for president: [job, years, first year]. Eight candidates who never won, then presidents.
// Only people who have died, and never a made-up face for them. Selected roles, not full résumés.
const presidents = [
  [null, "John McCain", 2008, [[4,4,1983],[1,21,1987]]],
  [null, "Hubert Humphrey", 1968, [[5,3,1945],[1,16,1949],[7,3,1965]]],
  [null, "Bob Dole", 1996, [[8,2,1951],[4,8,1961],[1,27,1969]]],
  [null, "Shirley Chisholm", 1972, [[8,4,1965],[4,3,1969]]],
  [null, "Nelson Rockefeller", 1968, [[0,9,1959]]],
  [null, "George McGovern", 1972, [[4,4,1957],[1,9,1963]]],
  [null, "Barry Goldwater", 1964, [[1,11,1953]]],
  [null, "Ross Perot", 1992, [[9,30,1962]]],
  [null, "Abraham Lincoln", 1860, [[8,8,1834],[4,2,1847]]],
  [null, "Herbert Hoover", 1928, [[6,7,1921]]],
  [null, "Franklin D. Roosevelt", 1932, [[8,2,1911],[0,3,1929]]],
  [null, "Dwight D. Eisenhower", 1952, [[2,11,1941]]],
  [null, "John F. Kennedy", 1960, [[4,6,1947],[1,7,1953]]],
  [null, "Richard Nixon", 1968, [[4,3,1947],[1,3,1950],[7,8,1953]]],
  [null, "Jimmy Carter", 1976, [[8,4,1963],[0,4,1971]]],
  [null, "Ronald Reagan", 1980, [[0,8,1967]]],
  [null, "George H. W. Bush", 1988, [[4,4,1967],[7,7,1981]]],
];
// Closed until the player opens it.
let pathsOpen = null;
function presidentPaths() {
  return `<details class=presidents ${pathsOpen ? "open" : ""}><summary onclick="pathsOpen=!this.parentNode.open">Need an example? Copy a presidential candidate’s path</summary>${pathGroup(0, 8)}<details class=morePaths><summary>Show ${presidents.length - 8} presidents</summary>${pathGroup(8)}</details><p>Selected roles only, with years rounded. Business and Cabinet roles include approximate equivalents. Using a path moves its years up to your race.</p></details>`;
}
function pathGroup(from, to = presidents.length) {
  return `<div class=presidentGrid>${join(
    presidents.slice(from, to).map(([photo, name, won, path], k) => {
      const i = from + k;
      const range = careerRange(path, won);
      return `<div class=president><div style="grid-column:1/-1"><b>${name}</b><small>${won} run</small></div><div class=careerTrack>${join(path.map((x) => careerBar(x, range)))}</div><ul>${join(path.map(([job, years]) => `<li><i class="job${job}"></i>${resumes[job][0]} <span>${years} years</span></li>`))}</ul><button type=button aria-label="Use ${name}’s path" onclick="borrowPath(${i})">Use this path</button></div>`;
    }),
  )}</div>`;
}
// How old the candidate was in the first job. Everything after it adds years.
function ageAtStart() {
  const [job, , from] = careerPath[0], since = runYear() - from, age = configuration().age;
  const first = Math.max(18, pathMinimum(careerPath, runYear()) - since), last = Math.max(first, 80 - since);
  if (!since) return `<p class=ageStart>You’ll be <b>${age}</b> at launch.</p>`;
  return `<p class=ageStart><label>Age when you started as ${resumes[job][0].replace(/^[A-TV-Z]/, (x) => x.toLowerCase())} <select aria-label="Age in your first role" onchange="pickStartAge(+this.value)">${join(Array.from({ length: last - first + 1 }, (_, n) => `<option ${first + n === age - since ? "selected" : ""}>${first + n}</option>`))}</select></label> <span>+ ${since} years since ${from} = <b>${age} at launch</b></span></p>`;
}
function pickStartAge(age) {
  firstJobAge = age;
  careerRedraw("Age in your first role");
}
function borrowPath(i) {
  const [, name, won, path] = presidents[i],
    move = runYear() - won;
  // Real careers rarely start on the game's election years, so move each job to the nearest term, keeping the gaps.
  let next = runYear();
  careerPath = path
    .slice()
    .reverse()
    .map(([job, years, start]) => {
      const term = termYears(job), step = job === 7 ? 4 : term && job !== 5 ? 2 : 1;
      if (term) years = Math.min(careerJobs[job][4], Math.max(1, Math.round(years / term)) * term);
      let from = Math.min(start + move, next - years);
      from -= from % step;
      next = from;
      return [job, years, from];
    })
    .reverse();
  pathsOpen = null;
  previewCandidate();
  $("#careerNote").textContent =
    `You’re following ${name}’s path (${configuration().age} at launch). Change any years you like.`;
  $("#careerBox").scrollIntoView({ behavior: "smooth", block: "nearest" });
}
// Trait explanations the player has opened, kept while the timeline redraws.
const openWhy = new Set();
function toggleWhy(button, name) {
  const show = !openWhy.has(name);
  if (show) openWhy.add(name);
  else openWhy.delete(name);
  button.setAttribute("aria-expanded", show);
  button.closest(".meter").querySelector(".meterWhy").hidden = !show;
}
function traitMeters(rows) {
  return `<div class=traitMeters>${join(
    rows.map(
      ([name, value, effect, why]) =>
        `<div class="meter ${name.toLowerCase()}"><b>${name}${why ? `<button type=button class=meterHelp aria-label="What moves ${name}?" aria-expanded=${openWhy.has(name)} title="${why}" onclick="toggleWhy(this,'${name}')">?</button>` : ""}</b><span class=bar><i style="width:${value}%"></i></span><small>${effect}</small>${why ? `<span class=meterWhy ${openWhy.has(name) ? "" : "hidden"}>${why}</span>` : ""}</div>`,
    ),
  )}</div>`;
}
function careerNote(text) {
  $("#careerNote").textContent = text;
}
// Redrawing replaces the buttons, so put keyboard focus back.
function careerRedraw(label) {
  previewCandidate();
  const button = [...document.querySelectorAll("#careerBox button, #careerBox select")].find(
    (b) => b.getAttribute("aria-label") === label,
  );
  if (button && !button.disabled) button.focus({ preventScroll: true });
}
function careerPick(i, edge, year) {
  const [job, years, start] = careerPath[i],
    label = document.activeElement?.getAttribute("aria-label");
  const fits = careerSpan(
    i,
    edge === "from" ? year : start,
    edge === "from" ? Math.max(start + years, year + 1) : year,
    edge,
  );
  careerRedraw(label);
  if (!fits) careerNote("That would start your career too early. Try fewer years.");
}
// Swaps a stop earlier (dir = -1) or later (dir = 1).
function careerMove(i, dir = -1) {
  const idx = dir < 0 ? i - 1 : i;
  if (idx < 0 || idx + 1 >= careerPath.length) return;
  const [a, b] = [careerPath[idx], careerPath[idx + 1]];
  b[2] = a[2];
  a[2] = b[2] + b[1];
  careerPath.splice(idx, 2, b, a);
  packCareer(careerPath);
  const moved = dir < 0 ? b : a;
  careerRedraw(
    "Move " + resumes[moved[0]][0] + (dir < 0 ? " earlier" : " later"),
  );
}
// Drag a bar to move it, or either end to change its years. The scale holds still until release.
function careerDrag(event, i) {
  event.preventDefault();
  const bar = event.currentTarget.getBoundingClientRect(),
    track = event.currentTarget.parentNode.getBoundingClientRect(),
    grip = Math.min(14, bar.width / 3),
    edge =
      event.clientX < bar.left + grip
        ? "from"
        : event.clientX > bar.right - grip
          ? "to"
          : "",
    range = careerRange(careerPath, runYear(), 6),
    before = careerPath.map((x) => x.slice()),
    [, years, start] = before[i];
  let last = 0;
  careerAxis = range;
  const move = (e) => {
    const by = Math.round(
      ((e.clientX - event.clientX) / track.width) * (range[1] - range[0]),
    );
    if (by === last) return;
    last = by;
    careerPath = before.map((x) => x.slice());
    const room = edge === "to" ? 0 : range[0] - start,
      shift = Math.max(by, room);
    careerSpan(
      i,
      edge === "to" ? start : Math.min(start + shift, runYear() - (edge ? 1 : years)),
      edge === "from"
        ? start + years
        : Math.min(start + years + shift, runYear()),
      edge,
    );
    previewCandidate();
  };
  const stop = () => {
    removeEventListener("pointermove", move);
    removeEventListener("pointerup", stop);
    removeEventListener("pointercancel", stop);
    careerAxis = null;
    previewCandidate();
  };
  addEventListener("pointermove", move);
  addEventListener("pointerup", stop);
  addEventListener("pointercancel", stop);
}
function randomCareer() {
  const jobs = resumes
    .map((_, i) => i)
    .sort(() => Math.random() - 0.5)
    .slice(0, 1 + Math.floor(Math.random() * 3));
  careerPath = [];
  firstJobAge = null;
  for (const job of jobs) pickResume(job);
  for (const stop of careerPath)
    if (stop[1])
      stop[1] =
        2 *
        (1 +
          Math.floor((Math.random() * Math.min(16, careerJobs[stop[0]][4])) / 2));
  careerPath = dateCareer(careerPath);
  previewCandidate();
}
// Role portrait keys and perks in résumé order.
const pathCards = [
  ["governor", "+3 pts at home"],
  ["senator", "+$500K campaign cash"],
  ["general", "+3 momentum"],
  ["activist", "+12% county turnout"],
  ["representative", "+8 pts home county"],
  ["mayor", "+18% county turnout · City size matters"],
  ["cabinet", "Free debate prep"],
  ["vice-president", "+4 momentum, −$250K"],
  ["legislator", "+5 pts home county"],
  ["business", "+$450K, −2 momentum"],
  ["newcomer", "+2 momentum, +$100K"],
];
// Styles in the same order as standings.
const styleCards = [
  ["old-guard", "Old Guard", "+$2M and +5 points. Early losses hurt more."],
  ["new-hope", "New Hope", "Even footing. Standard money and momentum."],
  ["outsider", "Outsider", "−$1.4M and −6 points. Early wins help more."],
];
function roleCard(cls, file, title, note, act) {
  return `<button type=button class="${cls}" aria-pressed=false onclick="${act}"><span class=roleArt data-role="${file}"></span><span class=cardText><b>${title}</b><i>${note}</i></span></button>`;
}
function resumeGrid() {
  careerPath = [];
  firstJobAge = null;
  careerAxis = null;
  careerYear = 0;
  pathsOpen = null;
  return `<select id=resume hidden><option value=""></option>${join(resumes.map((r, i) => `<option value="${i}">${r[0]}</option>`))}</select><div class=pathGrid>${join(
    pathCards.map(([file, perk], i) =>
      roleCard("pathCard", file, resumes[i][0], perk, `pickResume(${i})`),
    ),
  )}<button type=button class="pathCard pathRandom" onclick="randomCareer()"><span class=dice>${dieSvg}</span><span class=cardText><b>Surprise me</b><small>Build a random career</small></span></button></div><div id=careerBox></div>`;
}
function refreshSetupCards() {
  const yr = runYear();
  const roleNotes = [
    "+3 pts at home",
    "+" + money(scaleCash(500, yr)) + " campaign cash",
    "+3 momentum",
    "+12% county turnout",
    "+8 pts home county",
    "+18% county turnout · City size matters",
    "Free debate prep",
    "+4 momentum, −" + money(scaleCash(250, yr)),
    "+5 pts home county",
    "+" + money(scaleCash(450, yr)) + ", −2 momentum",
    "+2 momentum, +" + money(scaleCash(100, yr)),
  ];
  document.querySelectorAll("#resumeCards .pathCard:not(.pathRandom) i").forEach((el, i) => {
    if (roleNotes[i]) el.textContent = roleNotes[i];
  });
  const styleNotes = [
    "+" + money(scaleCash(2000, yr)) + " and +5 points. Early losses hurt more.",
    "Even footing. Standard money and momentum.",
    "−" + money(scaleCash(1400, yr)) + " and −6 points. Early wins help more.",
  ];
  document.querySelectorAll(".styleCard i").forEach((el, i) => {
    if (styleNotes[i]) el.textContent = styleNotes[i];
  });
  document.querySelectorAll("[data-challenge] span").forEach((el, i) => {
    if (typeof difficultyNote === "function") el.textContent = difficultyNote(i);
  });
}
function styleGrid() {
  return `<select id=standing hidden>${options(
    standings.map((x) => x[0]),
    1,
  )}</select><div class=styleGrid>${join(
    styleCards.map(([file, title, note], i) =>
      roleCard("styleCard", file, title, note, `pickStyle(${i})`),
    ),
  )}</div>`;
}
function pickResume(i) {
  const at = careerPath.findIndex(([job]) => job === i);
  if (at >= 0) careerPath.splice(at, 1);
  else {
    // A newcomer has never held office, so the two replace each other.
    if (i === newcomer) careerPath = careerPath.filter(([j]) => !isOffice(j));
    else if (isOffice(i))
      careerPath = careerPath.filter(([j]) => j !== newcomer);
    if (careerPath.length === careerLimit)
      return careerNote("Five roles is the limit. Remove one first.");
    // The first role ends at the run. Later ones follow on and push it back.
    const years = i === newcomer ? 0 : careerJobs[i][3],
      before = careerPath.map((x) => x.slice()),
      prior = careerPath.findLast(([job]) => job !== newcomer);
    careerPath.push([i, years, prior ? prior[2] + prior[1] : runYear() - years]);
    careerPath.sort((a, b) => (a[0] === newcomer) - (b[0] === newcomer));
    packCareer(careerPath);
    if (careerPath[0][2] < runYear() - 56) {
      careerPath = before;
      return careerNote("There’s no room for another role. Shorten one first.");
    }
    // Show the new role's number, not the remove sign, until the pointer or focus leaves.
    const card = document.querySelectorAll(".pathCard")[i],
      settle = () => card.classList.remove("justPicked");
    card.classList.add("justPicked");
    card.addEventListener("pointerleave", settle, { once: true });
    card.addEventListener("blur", settle, { once: true });
  }
  previewCandidate();
  if (i===5 && at<0) $("#mayorPicker").scrollIntoView({block:"center"});
}
function pickStyle(i) {
  $("#standing").selectedIndex = i;
  previewCandidate();
}
function branchGrid() {
  return `<select id=local hidden><option>Local council</option><option>State legislature</option></select>
<select id=office hidden><option>Governor · +$1M and stronger home support</option><option>U.S. Senate · +$500K and +4 momentum</option></select>
<div class=careerLadder>
  <div class=ladderStep>
    <h3>1 · First office</h3>
    <div class=ladderCards>
      <button type=button class=ladderCard data-local=0 aria-pressed=true onclick="pickBranch('local',0)"><span class=roleArt data-role="council"></span><b>Local council</b><span>You start 2 points higher, with 4 campaign moves.</span></button>
      <button type=button class=ladderCard data-local=1 aria-pressed=false onclick="pickBranch('local',1)"><span class=roleArt data-role="legislator"></span><b>State legislature</b><span>Adds $300K and a 5th campaign move, but you start 2 points lower.</span></button>
    </div>
  </div>
  <div class=ladderArrow aria-hidden="true">→</div>
  <div class=ladderStep>
    <h3>2 · Statewide office</h3>
    <div class=ladderCards>
      <button type=button class=ladderCard data-office=0 aria-pressed=true onclick="pickBranch('office',0)"><span class=roleArt data-role="governor"></span><b id=execOfficeTitle>Governor</b><span id=execOfficePerk></span></button>
      <button type=button class=ladderCard data-office=1 id=senateCard aria-pressed=false onclick="pickBranch('office',1)"><span class=roleArt data-role="senator"></span><b>U.S. Senate</b><span>+$1M launch cash, +4 momentum, +3 pts at home.</span></button>
    </div>
  </div>
</div>
<div id=ladderPreview class=ladderPreview></div>`;
}
function pickBranch(kind, i) {
  const sel = $("#" + kind);
  if (!sel || sel.options[i]?.disabled) return;
  sel.selectedIndex = i;
  previewCandidate();
}
function syncBranchCards(dc) {
  const execTitle = $("#execOfficeTitle"),
    senCard = $("#senateCard");
  if (execTitle) execTitle.textContent = dc ? "Mayor" : "Governor";
  // Totals include the office's card perk, which applies at launch.
  if (execTitle)
    $("#execOfficePerk").textContent = dc
      ? "+$1M launch cash, +5.5 pts at home, +18% home county turnout."
      : "+$1M launch cash, +8.5 pts at home.";
  if (senCard) senCard.disabled = dc;
}
// Keeps the cards and launch bar in step with the form.
function showPicks(career, funds) {
  const picked = career ? "" : $("#resume").value,
    style = $("#standing").selectedIndex,
    full = careerPath.length >= careerLimit;
  document.querySelectorAll(".pathCard:not(.pathRandom)").forEach((b, i) => {
    const at = careerPath.findIndex(([job]) => job === i);
    b.setAttribute("aria-pressed", at >= 0);
    b.dataset.stop = at + 1;
    b.disabled = full && at < 0;
    b.title =
      at >= 0
        ? `Click to remove ${resumes[i][0]} from your timeline`
        : full
          ? "Five roles is the limit. Remove one first."
          : `Add ${resumes[i][0]}`;
  });
  if (!career) {
    $("#careerBox").innerHTML = careerBox();
    $("#careerQuestion").textContent = careerQuestion();
  } else {
    const localIdx = $("#local").selectedIndex,
      officeIdx = $("#office").selectedIndex,
      dc = states[$("#origin").value].code === "DC";
    syncBranchCards(dc);
    document
      .querySelectorAll("[data-local]")
      .forEach((b) =>
        b.setAttribute("aria-pressed", +b.dataset.local === localIdx),
      );
    document
      .querySelectorAll("[data-office]")
      .forEach((b) =>
        b.setAttribute("aria-pressed", +b.dataset.office === officeIdx),
      );
    const preview = $("#ladderPreview");
    if (preview) {
      const step1 = localIdx ? "State legislature" : "Local council",
        step2 = officeIdx ? "U.S. Senate" : dc ? "Mayor" : "Governor";
      preview.innerHTML = `<span><b>Your path:</b> ${step1} → ${step2} → Presidential primaries</span><small>Win both races to launch with ${money(funds)}</small>`;
    }
  }
  document
    .querySelectorAll(".styleCard")
    .forEach((b, i) => b.setAttribute("aria-pressed", i === style));
  showMoney(launchPlan(), funds);
  showIssues();
  const dc = states[$("#origin").value].code === "DC",
    careerLabel = $("#office").selectedIndex
      ? "Senate path"
      : dc
        ? "Mayor path"
        : "Governor path";
  $("#launchSummary").textContent = [
    $("#who").value.trim() || "Alex Carter",
    career ? careerLabel : picked === "" ? "" : picked==="5" && chosenCity() ? mayorTitle(chosenCity()) : resumes[picked][0],
    styleCards[style][1],
    money(funds) + " campaign cash",
  ]
    .filter(Boolean)
    .join(" · ");
}
// Political history shown on the candidate profile.
function moneyRecord() {
  const picks = g.launchPlan?.money;
  return picks
    ? `<h3>Money policies</h3><p>${moneyPolicies.map((p, i) => p.options[picks[i] ?? defaultMoney[i]][1]).join(" · ")}</p>`
    : "";
}
function careerRecord() {
  const path = g.launchPlan?.career;
  if (!path?.length) return "";
  return `<h3>Political history</h3><p>${path.map(([job, years, from]) => (job===5 && g.launchPlan.mayor ? mayorTitle(g.launchPlan.mayor) : resumes[job][0]) + (years ? ", " + (from ? from + "–" + (from + years) : years + " years") : "")).join(" → ")}</p>${traitMeters(traitRows(careerTraits(path), path, g.launchPlan.money, g.launchPlan.savings))}`;
}

// These recognition levels are game balance settings, not survey estimates.
function mayorTier(pop) {
  if (pop < 25000) return ["Impossible", .001];
  const scale=(from,to,min,max)=>Math.round(10*(min+(max-min)*(pop-from)/(to-from)))/1000;
  if (pop < 100000) return ["Extreme long shot", scale(25000,100000,.2,.6)];
  if (pop < 350000) return ["Extreme long shot", scale(100000,350000,.6,2.5)];
  if (pop < 500000) return ["Long shot", scale(350000,500000,2.5,50)];
  if (pop < 1000000) return ["Uphill race", scale(500000,1000000,50,80)];
  if (pop < 2000000) return ["Competitive", scale(1000000,2000000,80,100)];
  return ["National profile", 1];
}
function localProfile(plan) {
  return plan?.mayor && !plan.career?.some(([job])=>[0,1,2,4,6,7].includes(job));
}
function mayorReach() {
  const plan=g.launchPlan;
  if (!localProfile(plan) || g.year!==g.startYear) return 1;
  const [tier,base]=mayorTier(plan.mayor.population);
  if (tier==="Impossible") return base;
  const earned=(g.mayorWins||0)*.08+(g.mayorDebates||0)*.03;
  return Math.min(1,base+earned);
}
function mayorTitle(city) {
  return "Mayor of "+city.name+", "+city.state;
}
function mayorPicker(career) {
  const box=$("#mayorPicker"), sel=$("#mayorCity");
  const state=states[$("#origin").selectedIndex], county=state.cs[+$("#town").value];
  const enabled=career ? state.code==="DC" && !$("#office").selectedIndex : careerPath.some(([job])=>job===5);
  // Keep the city choice next to the roles, above the editable timeline.
  const parent=career ? $("#branch") : $("#resumeCards");
  if (box.parentNode!==parent) parent.insertBefore(box,career ? null : $("#careerBox"));
  box.hidden=!enabled;
  if (!enabled) return;
  const key=county.id;
  if (sel.dataset.county!==key) {
    sel.dataset.county=key;
    const choices=mayorCities[key]||[];
    sel.innerHTML=choices.map(([name,pop],i)=>`<option value="${i}">${name} · ${fmt(pop)}</option>`).join("")+
      '<option value="-1">Other small town · under 25,000</option>';
    $("#townName").value="";
  }
  $("#townNameField").hidden=sel.value!=="-1";
  $("#mayorLocation").textContent=county.name+" · "+state.name;
}
function chosenCity() {
  const box=$("#mayorPicker");
  if (!box || box.hidden) return null;
  const sel=$("#mayorCity"), state=states[$("#origin").selectedIndex];
  const [name,population]=mayorCities[sel.dataset.county]?.[+sel.value] ||
    [clean("#townName","Small town in "+state.cs[+$("#town").value].name),0];
  return {name,population,state:state.code};
}
function pathHistory() {
  return `<aside class=pathHistory><b>How presidents got there</b>
    <p>Of the 16 people who first became U.S. president from 1901 through 1989, <b>6 had been state governors</b> and <b>5 had served in the U.S. Senate</b>.</p>
    <p>Calvin Coolidge started in local politics. After serving as mayor of Northampton, he went on to the Massachusetts Senate, lieutenant governor, governor and vice president.</p>
    <details><summary>Who’s counted? See sources</summary>
    <p>Each person counts once, including presidents who took office by succession. Only earlier service counts.</p>
    <p><b>State governors</b> · Theodore Roosevelt, Woodrow Wilson, Calvin Coolidge, Franklin Roosevelt, Jimmy Carter and Ronald Reagan.</p>
    <p><b>U.S. senators</b> · Warren Harding, Harry Truman, John Kennedy, Lyndon Johnson and Richard Nixon.</p>
    <a href="https://www.senate.gov/senators/SenatorsWhoBecamePresident.htm" target="_blank" rel="noopener">U.S. Senate</a> ·
    <a href="https://millercenter.org/president" target="_blank" rel="noopener">Miller Center presidential biographies</a> ·
    <a href="https://millercenter.org/president/coolidge/life-before-the-presidency" target="_blank" rel="noopener">Coolidge’s career</a></details></aside>`;
}
function mayorPreview(plan) {
  const summary=$("#mayorSummary");
  summary.hidden=!plan.mayor;
  if (!plan.mayor) return;
  const city=plan.mayor, [tier,base]=mayorTier(city.population);
  const local=localProfile(plan), low=local && base<.5;
  const heading=low ? "Warning · Your national profile is too small" : mayorTitle(city);
  const detail=!local ? "Your higher-profile role removes the mayoral recognition penalty." :
    base===1 ? "Your city gives you national visibility. No recognition penalty applies." :
    tier==="Impossible" ? "You cannot win the presidency on your first run from a town under 25,000. Even a strong debate cannot lift your out-of-state reach above "+pct(base)+" of normal support." :
    `Outside your home state, you start with <b>${pct(base)} of your usual support</b>. A candidate who would poll at 20% there starts near ${pct(base*.2)}. Each primary win restores 8 points of reach and a debate score of +5 or better restores 3.`;
  const html=`<strong>${heading}</strong><p>${low ? mayorTitle(city)+" · "+tier+". " : ""}${detail}</p>
    ${low ? "<p>Keep Mayor on your résumé and add Governor or U.S. senator before running to remove the penalty. You can also run now to build experience.</p>" : ""}`;
  const options=$("#mayorOptions");
  options.hidden=!low || !plan.career || plan.career.length>=careerLimit || city.state==="DC";
  for(const el of [$("#mayorWarning"),summary]) {
    el.className="mayorNotice"+(local && base<.5?" severe":"");
    if(el.innerHTML!==html) el.innerHTML=html;
  }
}
function mayorStatus() {
  if (!localProfile(g.launchPlan) || g.year!==g.startYear) return "";
  return `<div class=dispatch><b>National name recognition · ${pct(mayorReach())} reach</b>
    ${mayorTier(g.launchPlan.mayor.population)[0]==="Impossible"?"Small-town challenge · First run cannot win":"Primary wins +8 · Strong debates +3 · Maximum 100%"} · No home-state penalty</div>`;
}
