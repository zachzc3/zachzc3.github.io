// The year before the primaries, one month at a time: April to December.
// g.runup is missing from older saves, historical challenges and career starts, which go straight to launch day.
const runupRules = {
  months: ["April", "May", "June", "July", "August", "September", "October", "November", "December"],
  moves: 3,
  burn: [80, 260], // Monthly costs while exploring, then as a candidate, before inflation
  explore: 0.6, // Share of money and donors you can raise before you announce
  visit: { cost: 40, gain: 0.014, fade: 0.75, donors: 3, tired: 1 },
  calls: { raise: 420, fade: 0.93, tired: 1 }, // The best donors give early, so each later round raises less
  drive: { cost: 120, donors: [10, 26], fade: 0.92 }, // Thousands of new donors, fewer each time
  gift: 1.1, // Raised each month per thousand donors
  office: { cost: 150, turnout: 0.08 },
  show: { odds: 0.6, m: 2, donors: 8, known: 0.2 },
  camp: { cost: 90, odds: 0.15 },
  talk: { odds: 0.12, relation: 0.06, again: 0.08, most: 2 }, // Talking an undecided rival out of running
  rest: 4,
  tired: 0.06, // Lower debate odds for each level of fatigue
  debates: { 2: [35, 0.12], 4: [70, 0.15], 6: [110, 0.18], 8: [150, 0.2] }, // Thousands of donors, then support in your own polls
  strict: 0.04, // Added to the support you need under strict debate rules
  missed: { m: -2, donors: 0.1, known: -0.2 },
  reports: [2, 5, 8], // Months when fundraising totals come out
  known: [-2, 3], // Limits on lasting name recognition, in national primary points
  best: 0.6, // Name recognition from raising the most in a quarter
  grow: [1, 1.003, 1.006, 1.012, 1.018, 1.022], // Every rival in the race builds support each month too, faster on harder levels
  carry: [-4, 6], // Momentum you can bring into the first primary
};
// Every story is made up. months limits a story to part of the year.
// odds is the chance of the win. Effects: m momentum, donors in thousands, cash before inflation,
// first is support in the first state to vote, known is lasting name recognition in points, leader is a change in the front-runner's strength, tired is fatigue.
const runupEvents = [
  { title: "A strike at the plant", text: "Workers walk out at a factory in the first state to vote. They want candidates on the picket line.", options: [
    { name: "Walk the line", odds: 0.7, win: { m: 1, donors: 8, first: 0.012 }, lose: { cash: -200 }, note: "If it goes badly, business donors pull out." },
    { name: "Offer to mediate", odds: 0.4, win: { m: 3, first: 0.008 }, lose: { m: -2 }, note: "Settling it would make you look presidential." },
    { name: "Send a statement", win: {} },
  ] },
  { title: "Your early poll leaks", text: "A reporter has your private numbers. They’re worse than your team has been saying.", options: [
    { name: "Own the numbers", odds: 0.65, win: { m: 1, donors: 5 }, lose: { m: -1 }, note: "Underdogs can raise money too." },
    { name: "Attack the pollster", odds: 0.35, win: { m: 2 }, lose: { m: -3 }, note: "It only works if other polls agree." },
    { name: "Say nothing", win: { m: -1 } },
  ] },
  { title: "A donor wants a promise", text: "A wealthy donor will bundle checks for you, but wants a say in your platform.", options: [
    { name: "Take the money", odds: 0.65, win: { cash: 900 }, lose: { cash: 900, m: -3, donors: -8 }, note: "The money comes either way. The question is whether the deal gets out." },
    { name: "Turn it down in public", odds: 0.6, win: { donors: 14 }, lose: {}, note: "Small donors may notice." },
    { name: "Turn it down quietly", win: {} },
  ] },
  { title: "County fair season", months: [3, 5], text: "Every candidate is expected at the big summer fair. The food is fried and the cameras are close.", options: [
    { name: "Stay all day", win: { first: 0.015, tired: 2 }, note: "Thousands of voters, one handshake at a time." },
    { name: "Give the big speech", odds: 0.55, win: { m: 2, first: 0.008 }, lose: { m: -2 }, note: "The crowd may heckle." },
    { name: "Skip it", win: { first: -0.006 }, note: "Local voters will remember." },
  ] },
  { title: "Your campaign team is feuding", text: "Two senior advisers want different campaigns, and the argument is reaching reporters.", options: [
    { name: "Back the data team", odds: 0.6, win: { donors: 15 }, lose: { m: -1, donors: -5 }, note: "They promise a better online program." },
    { name: "Back the field team", odds: 0.6, win: { first: 0.014 }, lose: { m: -1, cash: -150 }, note: "They want more organizers in the first state." },
    { name: "Pay both to stay", win: { cash: -250 } },
  ] },
  { title: "A video takes off", text: "A clip of you comforting a voter has 20 million views. Your phones won’t stop.", options: [
    { name: "Ask for donations", odds: 0.7, win: { donors: 24, cash: 150, known: 0.3 }, lose: { m: -1, donors: 6 }, note: "Ask too fast and it looks cynical." },
    { name: "Visit them again", win: { m: 2, known: 0.2, tired: 1 }, note: "No cameras this time, but word gets out." },
    { name: "Let it be", win: { m: 1 } },
  ] },
  { title: "Hurricane on the coast", months: [2, 7], text: "A storm knocks out power to two million homes. Campaigning looks small this week.", options: [
    { name: "Turn offices into relief hubs", odds: 0.8, win: { m: 2, donors: 6, cash: -200 }, lose: { cash: -200 }, note: "Your volunteers load trucks. Costs money either way." },
    { name: "Fly in", odds: 0.45, win: { m: 3 }, lose: { m: -3 }, note: "Local officials may say you’re in the way." },
    { name: "Pause the campaign", win: { donors: -3, tired: -2 } },
  ] },
  { title: "The front-runner stumbles", text: "The leading rival mangles an answer about health costs. Every campaign has to decide how hard to hit.", options: [
    { name: "Hit hard", odds: 0.55, win: { leader: -0.08, m: 1 }, lose: { m: -2, leader: 0.02 }, note: "Pile on too much and voters feel sorry for them." },
    { name: "Offer a better plan", odds: 0.65, win: { m: 1, leader: -0.03 }, lose: {}, note: "Safer, but it might not make the news." },
    { name: "Stay out of it", win: {} },
  ] },
  { title: "An old speech resurfaces", text: "Ten years ago you took the other side of an issue your party now cares about.", options: [
    { name: "Say you were wrong", odds: 0.7, win: { m: 1 }, lose: { m: -2 }, note: "Voters like growth, if they believe it." },
    { name: "Stand by it", odds: 0.45, win: { m: 2, donors: 8 }, lose: { m: -3, donors: -6 }, note: "Some will call it backbone." },
    { name: "Change the subject", win: { m: -1 } },
  ] },
  { title: "A mayor offers to back you", text: "A popular mayor in the first state wants to endorse early, and wants you there every month.", options: [
    { name: "Accept", win: { first: 0.018, tired: 2 }, note: "A real organization comes with the endorsement." },
    { name: "Ask them to wait", odds: 0.5, win: { first: 0.018 }, lose: {}, note: "A rival may get there first." },
  ] },
  { title: "Your bus breaks down", text: "Forty miles from anywhere, with three events still to go and a busload of reporters.", options: [
    { name: "Hold a roadside town hall", odds: 0.6, win: { m: 2, donors: 5 }, lose: { tired: 2 }, note: "Either charming or very, very hot." },
    { name: "Charter a plane", win: { cash: -180 } },
    { name: "Cancel the day", win: { first: -0.005, tired: -2 } },
  ] },
  { title: "A rival’s staff wants out", text: "Organizers from another campaign haven’t been paid. They’d bring their lists.", options: [
    { name: "Hire them all", win: { cash: -350, donors: 14, first: 0.012 }, note: "Expensive, and useful right away." },
    { name: "Hire the best few", win: { cash: -130, donors: 5 } },
    { name: "Stay out of it", win: {} },
  ] },
];
const runupStages = [
  { name: "Explain a plan", note: "Detailed and steady.", odds: 0.6, win: { m: 2, donors: 8, known: 0.4 }, lose: { m: -1 } },
  { name: "Tell your story", note: "Make them feel something.", odds: 0.55, win: { m: 2, donors: 16, known: 0.5 }, lose: { m: -2, known: -0.2 } },
  { name: "Go after the front-runner", note: "A big night or a bad one.", odds: 0.42, win: { m: 4, donors: 22, known: 0.8, leader: -0.07 }, lose: { m: -4, donors: -4, known: -0.5 } },
];

const runupOpen = () => !!g?.runup && !g.runup.done && !!g.opening && !g.done;
const runupIn = () => !!g.launchDay?.done;
// Name recognition built this year. It helps in every primary and ends at the nomination.
const runupSupport = () => (g.runup && !general() ? (g.runup.known || 0) / 100 : 0);
const runupWhen = (month = g.runup.month) => `${runupRules.months[month]} ${g.year - 1}`;
// Launching by June is early, by October traditional, and after that late.
const runupTiming = (month = g.runup.month) => (month < 3 ? 0 : month < 7 ? 1 : 2);
const runupCash = (k) => scaleCash(k);

// Starts the season for a new campaign, or goes to launch day.
function beginRunup() {
  if (!g.launchPlan || g.scenario || g.stage || g.runup || g.launchDay || g.watch || !g.opening || general() || g.role === 3) return beginLaunch();
  const others = [0, 1, 2, 3, 4].sort(() => Math.random() - 0.5).slice(0, 3);
  g.runup = {
    month: 0,
    done: false,
    donors: Math.round([18, 12, 7][g.standing ?? 1] + Math.random() * 6),
    raised: 0,
    calls: 0,
    visits: {},
    offices: [],
    seen: [],
    log: [],
    talked: 0,
    missed: 0,
    maybe: Object.fromEntries(others.map((i, k) => [i, 1 + k * 2 + Math.floor(Math.random() * 2)])), // The month each undecided rival plans to enter
  };
  g.ap = runupRules.moves;
  drawRunup();
  render();
  window.scrollTo(0, 0);
}
const inSeason = (x) => !x.months || (g.runup.month >= x.months[0] && g.runup.month <= x.months[1]);
function drawRunup() {
  const left = runupEvents.map((x, i) => i).filter((i) => !g.runup.seen.includes(i) && inSeason(runupEvents[i])),
    pick = left[Math.floor(Math.random() * left.length)];
  g.runup.seen.push(pick);
  g.runup.event = pick;
}
// Support across the country, counting everyone who might run.
function runupPolls() {
  const v = states.map((s) => poll(s).v).reduce((a, b) => a.map((x, i) => x + b[i])),
    n = sum(v, (x) => x);
  return v.map((x) => x / n);
}
const runupLeader = () => g.people.filter((p) => p.active).sort((a, b) => b.power - a.power)[0];
const runupStates = () => rounds.flat().slice(0, 5).map((code) => states[codes.indexOf(code)]);
function runupLog(text) {
  g.runup.log.unshift([runupWhen(), text]);
  g.clips.unshift([runupWhen(), "Trail report", text]);
}

const runupWords = (x) =>
  [
    x.m && [`${plusMinus(x.m)} momentum`, x.m > 0],
    x.known && [`${plusMinus(x.known, +(x.known * 10).toFixed(2) % 1 ? 2 : 1)} points of name recognition`, x.known > 0],
    x.donors && [`${plusMinus(x.donors)}K donors`, x.donors > 0],
    x.cash && [`${x.cash > 0 ? "+" : "−"}${money(runupCash(Math.abs(x.cash)))}`, x.cash > 0],
    x.first && [`${plusMinus(x.first * 100, 1)} points in ${runupStates()[0].name}`, x.first > 0],
    x.leader && [`The front-runner ${x.leader < 0 ? "loses" : "gains"} ${Math.round(Math.abs(x.leader) * 100)}% of their strength`, x.leader < 0],
    x.tired && [`${plusMinus(x.tired)} fatigue`, x.tired < 0],
  ].filter(Boolean);
function applyRunup(x) {
  const r = g.runup,
    first = runupStates()[0].code;
  g.m = clamp(g.m + (x.m || 0), -12, 14);
  r.donors = Math.max(0, r.donors + (x.donors || 0));
  g.cash = Math.max(0, g.cash + runupCash(x.cash || 0));
  if (x.cash > 0) r.raised += runupCash(x.cash);
  if (x.first) g.boost[first] = (g.boost[first] || 0) + x.first;
  if (x.leader && runupLeader()) runupLeader().power *= 1 + x.leader;
  r.known = +clamp((r.known || 0) + (x.known || 0), ...runupRules.known).toFixed(2);
  g.fatigue = clamp(g.fatigue + (x.tired || 0), 0, fatigueRules.limit);
}
const runupPlain = (x) => runupWords(x).map(([text]) => text).join(", ") || "Nothing changes";
const runupTags = (x) => runupWords(x).map(([text, good]) => `<span class=${good ? "good" : "bad"}>${text}</span>`).join("") || "<span>Nothing changes</span>";

const canPayRunup = (o) => g.cash >= runupCash(Math.max(0, -Math.min(o.win.cash || 0, o.lose?.cash || 0)));
function answerRunup(i) {
  const x = runupEvents[g.runup.event],
    o = x?.options[i];
  if (!runupOpen() || !o || !canPayRunup(o)) return;
  const won = o.odds == null || Math.random() < o.odds,
    result = won ? o.win : o.lose;
  applyRunup(result);
  g.runup.event = null;
  runupLog(`${x.title}: ${o.name.toLowerCase()}. ${runupPlain(result)}.`);
  runupDone(`${o.odds == null ? "" : won ? "It works. " : "It backfires. "}${runupPlain(result)}.`);
}

// Moves
const visitGain = (code) => runupRules.visit.gain * runupRules.visit.fade ** (g.runup.visits[code] || 0);
const callsRaise = () => Math.round(runupCash(runupRules.calls.raise) * runupRules.calls.fade ** g.runup.calls * (runupIn() ? 1 : runupRules.explore) * (1 + (skill(3) - 1) * 0.12) * sigFundBonus() * teamBonus("donors", 1) * ownDonors());
const driveDonors = () => runupRules.drive.donors.map((x) => Math.round(x * runupRules.drive.fade ** (g.runup.drives || 0) * (runupIn() ? 1 : runupRules.explore)));
const runupShowOdds = () => clamp(runupRules.show.odds + 0.05 * (skill(5) - 1) + 0.04 * teamBonus("interview") - runupRules.tired * fatigueLevel(), 0.2, 0.9);
const talkOdds = (i) => {
  const { odds, relation, again } = runupRules.talk;
  return clamp(odds + relation * (g.people[i].relation || 0) + again * (g.runup.asked?.[i] || 0) + 0.04 * (skill(7) - 1) + (g.standing === 0 ? 0.08 : 0) + (runupIn() ? 0.05 : 0), 0.05, 0.6);
};
const nextRunupDebate = () => Object.keys(runupRules.debates).map(Number).find((t) => t >= g.runup.month);
const runupMoves = {
  visit: {
    ready: (code) => runupStates().some((s) => s.code === code) && g.cash >= runupCash(runupRules.visit.cost),
    run(code) {
      const gain = visitGain(code);
      g.cash -= runupCash(runupRules.visit.cost);
      g.boost[code] = (g.boost[code] || 0) + gain;
      g.runup.visits[code] = (g.runup.visits[code] || 0) + 1;
      g.runup.donors += runupRules.visit.donors;
      g.fatigue = Math.min(fatigueRules.limit, g.fatigue + runupRules.visit.tired);
      return `You spend a week in ${states[codes.indexOf(code)].name}. ${plusMinus(gain * 100, 1)} points there and +${runupRules.visit.donors}K donors.`;
    },
  },
  calls: {
    ready: () => true,
    run() {
      const raised = callsRaise();
      g.cash += raised;
      g.runup.raised += raised;
      g.runup.calls++;
      g.fatigue = Math.min(fatigueRules.limit, g.fatigue + runupRules.calls.tired);
      return `You raise ${money(raised)} on the phone.`;
    },
  },
  drive: {
    ready: () => g.cash >= runupCash(runupRules.drive.cost),
    run() {
      const [low, high] = driveDonors(),
        found = low + Math.round(Math.random() * (high - low));
      g.cash -= runupCash(runupRules.drive.cost);
      g.runup.donors += found;
      g.runup.drives = (g.runup.drives || 0) + 1;
      return `${found}K people give for the first time.`;
    },
  },
  office: {
    ready: (code) => runupIn() && runupStates().some((s) => s.code === code) && !g.runup.offices.includes(code) && g.cash >= runupCash(runupRules.office.cost),
    run(code) {
      const s = states[codes.indexOf(code)],
        c = s.cs.reduce((a, b) => (b.n > a.n ? b : a));
      g.cash -= runupCash(runupRules.office.cost);
      g.field[c.id] = (g.field[c.id] || 0) + runupRules.office.turnout + teamBonus("field");
      g.runup.offices.push(code);
      return `Your ${c.name}, ${code} office opens. It stays open through the primary.`;
    },
  },
  show: {
    ready: () => true,
    run() {
      const won = Math.random() < runupShowOdds();
      applyRunup(won ? { m: runupRules.show.m, donors: runupRules.show.donors, known: runupRules.show.known } : { m: -runupRules.show.m });
      return won ? `A strong hour on national TV. +${runupRules.show.m} momentum and +${runupRules.show.donors}K donors, and more voters know your name.` : `The host catches you flat. −${runupRules.show.m} momentum.`;
    },
  },
  camp: {
    ready: () => !g.runup.ready && nextRunupDebate() != null && g.cash >= runupCash(runupRules.camp.cost),
    run() {
      g.cash -= runupCash(runupRules.camp.cost);
      g.runup.ready = true;
      return "You drill for three days. You’re ready for the next debate.";
    },
  },
  talk: {
    ready: (i) => g.runup.maybe[i] != null && g.people[i]?.active && g.runup.talked < runupRules.talk.most,
    run(i) {
      const p = g.people[i],
        won = Math.random() < talkOdds(i);
      (g.runup.asked ??= {})[i] = (g.runup.asked[i] || 0) + 1;
      if (!won) return `${p.name} hears you out, but is still thinking about it. Asking again is a little likelier to work.`;
      p.active = false;
      p.relation = (p.relation || 0) + 1;
      delete g.runup.maybe[i];
      g.runup.talked++;
      runupLog(`${p.name} decides not to run`);
      return `${p.name} won’t run.`;
    },
  },
  rest: {
    ready: () => g.fatigue > 0,
    run() {
      g.fatigue = Math.max(0, g.fatigue - runupRules.rest);
      return "You go home for a week.";
    },
  },
};
const canRunup = (key, target) => runupOpen() && g.ap > 0 && runupMoves[key]?.ready(target) === true;
function moveRunup(key, target) {
  if (!canRunup(key, target)) return;
  g.ap--;
  runupDone(runupMoves[key].run(target));
}
function runupDone(note) {
  g.runup.note = note;
  g.matchups = null;
  const y = window.scrollY;
  render();
  window.scrollTo(0, y || 0);
  showToast(note);
}

// Launching. The month sets the timing.
function launchRunup() {
  if (!runupOpen() || runupIn()) return;
  beginLaunch();
  g.launchDay.timing = runupTiming();
  render();
}
function cancelRunupLaunch() {
  if (!runupOpen() || !launchOpen()) return;
  g.launchDay = null;
  render();
}
function runupLaunched() {
  g.runup.donors += 15;
  render();
  runupLog(`You’re in. ${g.name} announces in ${states[g.launchPlan.place].name}`);
  modal(
    "You’re running",
    `<div class=invitation><h2>${g.announcement}</h2><p>${money(g.cash)} on hand · ${g.m} momentum · ${g.runup.donors}K donors</p>${launchNote()}</div><p>You can now raise full amounts, open offices and join debates. Running costs ${money(runupCash(runupRules.burn[1]))} a month.</p><div class=launch><button class=gold onclick="dialog.close()">Back to ${runupWhen()} →</button></div>`,
  );
}

// Debates
function runupBar(month) {
  const [donors, support] = runupRules.debates[month],
    rule = insiderPick("debates");
  return rule === 1 ? { donors: 0, support: 0 } : { donors, support: support + (rule === 2 ? runupRules.strict : 0) };
}
const makesStage = (month, share = runupPolls()[0]) => runupIn() && g.runup.donors >= runupBar(month).donors && share >= runupBar(month).support;
const stageScale = () => ({ 1: 0.75, 2: 1.25 })[insiderPick("debates")] || 1;
const stageOdds = (i) =>
  clamp(
    runupStages[i].odds + 0.05 * (skill(1) - 1) + 0.03 * ((g.dossier?.speech || 0) + debateEdge(careerTraits(g.launchPlan?.career))) + (g.runup.ready ? runupRules.camp.odds : 0) - runupRules.tired * fatigueLevel() - (insiderPick("debates") === 3 && isOutsider() ? 0.1 : 0),
    0.1,
    0.9,
  );
const stageResult = (x) => ({ ...x, m: Math.round(x.m * stageScale()) });
function runupDebate() {
  modal(
    "Debate night",
    `${photoBanner("debate", `${runupWhen()} · ${g.partyLabel} debate`, "You’re on the stage", `${g.people.filter((p, i) => p.active && g.runup.maybe[i] == null).length + 1} candidates · ${g.runup.ready ? "You’re prepared" : "You haven’t rehearsed"}`)}<p>What do you want people to remember?</p><div class=launchCards>${runupStages
      .map((x, i) => `<button class=launchCard onclick="stageRunup(${i})"><b>${x.name}</b><span>${x.note}</span><span><b>${Math.round(stageOdds(i) * 100)}% chance it works</b></span>${runupTags(stageResult(x.win))}<span>If it doesn’t:</span>${runupTags(stageResult(x.lose))}</button>`)
      .join("")}</div>`,
  );
  dialog.onclose = () => {
    if (dialog.open) return;
    dialog.onclose = null;
    // Closing the window without choosing plays it safe.
    if (runupOpen() && g.runup.stage) stageRunup(0);
  };
}
function stageRunup(i) {
  if (!runupOpen() || !g.runup.stage || !runupStages[i]) return;
  const x = runupStages[i],
    won = Math.random() < stageOdds(i),
    result = stageResult(won ? x.win : x.lose);
  if (i === 2 && runupLeader()) runupLeader().relation--;
  applyRunup(result);
  g.runup.stage = false;
  g.runup.ready = false;
  g.runup.missed = 0;
  runupLog(`${runupRules.months[g.runup.month]} debate: ${won ? "a strong night" : "a rough night"}. ${runupPlain(result)}.`);
  (g.runup.news ??= []).push([won ? "good" : "bad", `${won ? "You have a strong debate." : "The debate goes badly."} ${runupPlain(result)}.`]);
  dialog.onclose = null;
  dialog.close();
  finishRunupMonth();
}

// The end of a month: the debate, then bills, donations, rivals and reports.
function endRunupMonth() {
  if (!runupOpen() || g.runup.event != null || g.runup.stage) return;
  g.runup.news = [];
  if (runupRules.debates[g.runup.month] && runupIn()) {
    if (makesStage(g.runup.month)) {
      g.runup.stage = true;
      render();
      return runupDebate();
    }
    const lost = Math.round(g.runup.donors * runupRules.missed.donors);
    applyRunup({ m: runupRules.missed.m, donors: -lost, known: runupRules.missed.known });
    g.runup.missed++;
    g.runup.news.push(["bad", `You miss the debate stage. −${-runupRules.missed.m} momentum and −${lost}K donors, and ${-runupRules.missed.known} points of name recognition.`]);
    runupLog(`${g.name} misses the ${runupRules.months[g.runup.month]} debate`);
  }
  finishRunupMonth();
}
function finishRunupMonth(show = true) {
  const r = g.runup,
    news = (r.news ??= []),
    declared = runupIn(),
    gifts = Math.round(runupCash(r.donors * runupRules.gift) * (declared ? 1 : runupRules.explore) * ownDonors()),
    burn = runupCash(runupRules.burn[+declared]);
  g.cash += gifts;
  r.raised += gifts;
  const quit = payTeam();
  if (quit) news.push(["bad", quit + "."]);
  if (g.cash < burn) {
    g.m -= 2;
    news.push(["bad", "You can’t cover your bills. −2 momentum."]);
  }
  g.cash = Math.max(0, g.cash - burn);
  news.push(["", `Donors send ${money(gifts)}. Running the campaign costs ${money(burn)}${teamSize() ? `, plus ${money(teamSize() * teamSalary())} for senior staff` : ""}.`]);
  runupRivals(news);
  if (runupRules.reports.includes(r.month)) runupReport(news);
  // Excitement fades between big moments.
  g.m = Math.trunc(g.m * 0.85);
  g.fatigue = Math.max(0, g.fatigue - 1);
  const label = runupWhen();
  r.month++;
  r.note = "";
  if (r.month >= runupRules.months.length) return endRunup(news, label);
  g.ap = runupRules.moves;
  drawRunup();
  if (!show) return;
  clearToast(true);
  render();
  window.scrollTo(0, 0);
  modal(label, `${runupNews(news)}<div class=launch><button class=gold onclick="dialog.close()">On to ${runupRules.months[r.month]} →</button></div>`);
}
const runupNews = (news) => news.map(([tone, text]) => `<div class="recapNote ${tone}">${text}</div>`).join("");

// The rest of the field has a year of its own.
function runupRivals(news) {
  const r = g.runup;
  for (const [i, month] of Object.entries(r.maybe))
    if (r.month >= month) {
      const p = g.people[i];
      delete r.maybe[i];
      news.push(["", `${p.name} makes up their mind and enters the race.`]);
      runupLog(`${p.name} enters the race`);
    }
  const field = g.people.filter((p, i) => p.active && r.maybe[i] == null);
  if (!field.length) return;
  for (const x of field) x.power *= runupRules.grow[g.challenge ?? 2];
  const p = field[Math.floor(Math.random() * field.length)],
    roll = Math.random();
  if (roll < 0.3) {
    p.power *= 0.9;
    news.push(["good", `${p.name} has a bad month over ${p.risk || "a clumsy interview"} and loses ground.`]);
  } else if (roll < 0.6) {
    p.power *= 1.1;
    news.push(["bad", `${p.name} is drawing bigger crowds and gains ground.`]);
  }
}
function runupReport(news) {
  const r = g.runup,
    typical = runupCash(1500),
    field = g.people
      .filter((p, i) => p.active && r.maybe[i] == null)
      .map((p) => ({ p, name: p.name, raised: Math.round(typical * p.power * (rivalStyle(p).raise ?? 1) * (0.7 + Math.random() * 0.6)) })),
    list = [...field, ...(runupIn() ? [{ name: g.name, raised: r.raised, you: true }] : [])].sort((a, b) => b.raised - a.raised),
    place = list.findIndex((x) => x.you);
  if (place === 0 && list.length > 1) {
    applyRunup({ m: 2, donors: 10, known: runupRules.best });
    news.push(["good", `You raised the most this quarter, ${money(r.raised)}. +2 momentum, +10K donors and +${runupRules.best} points of name recognition.`]);
  } else if (place > 0) {
    const last = place === list.length - 1;
    if (last) g.m -= 2;
    news.push([last ? "bad" : "", `You raised ${money(r.raised)} this quarter, ${last ? "the least of anyone. −2 momentum." : `number ${place + 1} of ${list.length}. ${list[0].name} leads with ${money(list[0].raised)}.`}`]);
  }
  r.raised = 0;
  // A rival who can't raise money may not last the year.
  const weak = field.sort((a, b) => a.raised - b.raised)[0]?.p,
    running = g.people.filter((p) => p.active).length;
  if (weak && r.month > 2 && running > 3 && Math.random() < 0.55) {
    weak.active = false;
    const mine = (weak.relation || 0) >= 2;
    if (mine) {
      weak.endorse = 0;
      g.m += 2;
    }
    news.push(["good", `${weak.name} runs out of money and quits${mine ? ", then endorses you. +2 momentum." : "."}`]);
    runupLog(`${weak.name} quits the race`);
  }
}

// Hands over to the primaries. Anyone still undecided about running enters.
function endRunup(news = [], label = "") {
  const r = g.runup;
  clearToast(true);
  r.done = true;
  r.event = null;
  r.maybe = {};
  g.ap = g.staff.includes(0) ? 5 : 4;
  g.m = clamp(g.m, ...runupRules.carry);
  g.matchups = null;
  g.history.push(`${g.year - 1} · Early states visited: ${sum(Object.values(r.visits), (x) => x)} · ${r.donors}K donors`);
  if (!runupIn()) {
    // Out of time, so it's a late launch or nothing.
    r.late = r.month >= runupRules.months.length;
    beginLaunch();
    if (r.late) g.launchDay.timing = 2;
    return render();
  }
  render();
  window.scrollTo(0, 0);
  // A skip shows its own summary in the brief.
  if (r.quiet) return;
  openingBrief(news.length ? `<h3>${label}</h3>${runupNews(news)}` : "");
}
// Skipping from April leaves everything as it was. Later on, your staff runs the remaining months:
// one round of donor calls a month, the safe answer at any debate you qualify for, and rest when you're tired.
function skipRunup() {
  if (!runupOpen()) return;
  dialog.onclose = null;
  g.runup.stage = false;
  if (!g.runup.month && !runupIn() && g.ap === runupRules.moves) return endRunup();
  const before = { cash: g.cash, m: g.m, donors: g.runup.donors },
    log = [];
  g.runup.quiet = true;
  let guard = 0;
  while (runupOpen() && guard++ < 10) {
    const r = g.runup,
      month = r.month;
    r.event = null;
    r.news = [];
    if (fatigueLevel() >= 4 && runupMoves.rest) runupMoves.rest.run();
    else runupMoves.calls.run();
    if (runupRules.debates[month] && runupIn()) {
      if (makesStage(month)) {
        const x = runupStages[0],
          won = Math.random() < stageOdds(0),
          result = stageResult(won ? x.win : x.lose);
        applyRunup(result);
        r.ready = false;
        r.missed = 0;
        runupLog(`${runupRules.months[month]} debate: ${won ? "a strong night" : "a rough night"}. ${runupPlain(result)}.`);
        log.push([won ? "good" : "bad", `${runupRules.months[month]} debate: you play it safe. ${runupPlain(result)}.`]);
      } else {
        applyRunup({ m: runupRules.missed.m, known: runupRules.missed.known });
        r.missed++;
        runupLog(`${g.name} misses the ${runupRules.months[month]} debate`);
        log.push(["bad", `You don’t qualify for the ${runupRules.months[month]} debate. −${-runupRules.missed.m} momentum.`]);
      }
    }
    finishRunupMonth(false);
  }
  g.runup.quiet = false;
  if (runupOpen() || !runupIn()) return;
  const change = (a, b, f) => `${f(a)} → ${f(b)}`;
  openingBrief(`<h3>While you were away</h3><p>Your staff kept calling donors each month${log.length ? " and handled the debates" : ""}. Momentum fades a little every month, whether you play the months or skip them.</p><div class="recapNote">Cash ${change(before.cash, g.cash, money)} · Donors ${before.donors}K → ${g.runup.donors}K · Momentum ${before.m} → ${g.m}</div>${runupNews(log)}`);
}
function askSkipRunup() {
  confirmAction("Skip ahead?", `<p>${g.runup.month || runupIn() ? "Your staff runs the months left: one round of donor calls a month, and the safe answer at any debate you qualify for. You still pay the bills, and you miss any debate you don’t qualify for." : `Go straight to launch day. You start the primaries as you are now, without the gains or risks of ${g.year - 1}.`}</p>`, "Skip ahead", skipRunup, "Keep playing");
}
function askQuitRunup() {
  confirmAction("End your campaign?", "<p>You drop out before anyone votes. You can plan a comeback for the next election.</p>", "Drop out", quitRunup, "Keep running");
}
function quitRunup() {
  if (!runupOpen() || !runupIn()) return;
  g.runup.done = true;
  g.opening = false;
  g.done = true;
  g.won = false;
  g.history.push(`${g.year - 1} · ${g.name} drops out in ${runupRules.months[g.runup.month]}, before the first primary`);
  render();
  nextChapter();
}

function runupPage() {
  const r = g.runup,
    v = runupPolls(),
    declared = runupIn(),
    month = nextRunupDebate(),
    x = r.event != null ? runupEvents[r.event] : null,
    line = (text, tone = "") => `<span${tone ? ` class=${tone}` : ""}>${text}</span>`,
    card = (key, target, title, body) => `<button class=launchCard ${canRunup(key, target) ? "" : "disabled"} onclick="moveRunup('${key}'${target === undefined ? "" : `,${typeof target === "number" ? target : `'${target}'`}`})"><b>${title}</b>${body}</button>`,
    cost = (k) => line(`−${money(runupCash(k))}`, "bad"),
    tired = (n) => line(`+${n} fatigue`, "bad"),
    [low, high] = driveDonors();
  const story = x
    ? `<article class="pad runupStory"><small>This month</small><h2>${x.title}</h2><p>${x.text}</p><div class=launchCards>${x.options
        .map((o, i) => `<button class=launchCard ${canPayRunup(o) ? "" : "disabled"} onclick="answerRunup(${i})"><b>${o.name}</b>${o.note ? line(o.note) : ""}${o.odds == null ? "" : line(`<b>${Math.round(o.odds * 100)}% chance it works</b>`)}${runupTags(o.win)}${o.odds == null ? "" : line("If it doesn’t:") + runupTags(o.lose)}</button>`)
        .join("")}</div></article>`
    : "";
  const field = g.people
    .map((p, i) => ({ p, i, share: v[i + 1] }))
    .filter(({ p, i }) => i < 5 && (p.active || r.maybe[i] != null))
    .concat({ you: true, share: v[0] })
    .sort((a, b) => b.share - a.share);
  let debate = "<p>No more debates this year.</p>";
  if (month != null) {
    const bar = runupBar(month),
      ok = (yes, text) => `<li class=${yes ? "good" : "bad"}>${yes ? "✓" : "✗"} ${text}</li>`;
    debate = `<p><b>Next debate: ${month === r.month ? "the end of this month" : runupRules.months[month]}.</b> ${declared ? `Miss it and you lose ${-runupRules.missed.m} momentum and ${runupRules.missed.donors * 100}% of your donors.` : "Only announced candidates can take part. Sitting out costs you nothing until you announce."}</p><ul class=runupNeeds>${ok(declared, "Announced")}${bar.donors ? ok(r.donors >= bar.donors, `${bar.donors}K donors · you have ${r.donors}K`) : ""}${bar.support ? ok(v[0] >= bar.support, `${Math.round(bar.support * 100)}% support · you have ${pct(v[0])}`) : ""}</ul>`;
  }
  $("main").innerHTML = `<section class="insider runup"><div class=runupTop><div class=hero><div class=label>${g.year - 1} · ${g.partyLabel} primary · Month ${r.month + 1} of ${runupRules.months.length}</div><h1>${runupWhen()}</h1></div>
 <div class=insiderBar><div aria-live=polite><small>${declared ? "Candidate" : "Exploring a run"} · ${money(g.cash)}</small><b>${g.ap} move${g.ap === 1 ? "" : "s"} left</b></div><button class=gold onclick="endRunupMonth()" ${x ? "disabled" : ""}>${x ? "Answer this month’s story first" : "End month →"}</button></div>
 <div class=runupStats>${[["Support", pct(v[0])], ["Donors", r.donors + "K"], ["Recognition added", r.known ? `${plusMinus(r.known, 1)} pts` : "None yet"], ["Momentum", plusMinus(g.m)], ["Fatigue", g.fatigue + (fatigueLevel() ? " · Tired" : "")]].map(([k, y]) => `<div><small>${k}</small><b>${y}</b></div>`).join("")}</div></div>
 <div class=runupGrid><div class=runupMain>${r.note ? `<div class="recapNote" role=status>${r.note}</div>` : ""}
 ${story}
 ${declared ? "" : `<article class="pad runupLaunch"><h2>When will you announce?</h2><p>Until you do, you raise ${Math.round(runupRules.explore * 100)}% as much and can’t debate or open offices, but you spend only ${money(runupCash(runupRules.burn[0]))} a month instead of ${money(runupCash(runupRules.burn[1]))}. Announcing now counts as ${["an early", "a traditional", "a late"][runupTiming()]} launch.</p><button class=gold onclick="launchRunup()">Plan your launch →</button></article>`}
 <article class=pad><h2>Visit an early state</h2><p>Each visit uses 1 move, costs ${money(runupCash(runupRules.visit.cost))} and adds ${runupRules.visit.tired} fatigue. Every trip back gains less. Your support lasts until they vote.</p><div class="launchCards places">${runupStates()
   .map((s) => card("visit", s.code, s.name, line(`+${(visitGain(s.code) * 100).toFixed(1)} points`, "good") + line(`+${runupRules.visit.donors}K donors`, "good") + line(r.visits[s.code] ? `Visited ${r.visits[s.code]} time${r.visits[s.code] > 1 ? "s" : ""}` : "Not visited yet")))
   .join("")}</div></article>
 <article class=pad><h2>Build your campaign</h2><p>Each one uses 1 move.</p><div class=launchCards>
 ${card("calls", undefined, "Call donors", line(`+${money(callsRaise())}`, "good") + tired(runupRules.calls.tired) + line("Raises a little less each time"))}
 ${card("drive", undefined, "Find small donors", line(`+${low}K to ${high}K donors`, "good") + cost(runupRules.drive.cost) + line(`Each 10K donors give about ${money(runupCash(10 * runupRules.gift))} a month`))}
 ${card("show", undefined, "Go on national TV", line(`${Math.round(runupShowOdds() * 100)}%: +${runupRules.show.m} momentum, +${runupRules.show.donors}K donors, +${runupRules.show.known} points of name recognition`, "good") + line(`${100 - Math.round(runupShowOdds() * 100)}%: −${runupRules.show.m} momentum`, "bad"))}
 ${card("camp", undefined, r.ready ? "Debate camp · Ready" : "Debate camp", line(`+${runupRules.camp.odds * 100}% odds in your next debate`, "good") + cost(runupRules.camp.cost))}
 ${card("rest", undefined, "Rest at home", line(`−${runupRules.rest} fatigue`, "good") + line("From 6 fatigue, TV and debates go worse"))}
 <button class=launchCard onclick="staffDesk()"><b>Hire senior staff</b>${line("Press secretary, political director and liaisons")}${line(`−${money(teamFee())} each, then ${money(teamSalary())} a month`, "bad")}</button></div>
 ${declared ? `<h3>Open an early office</h3><p>1 move and ${money(runupCash(runupRules.office.cost))}. It turns out ${runupRules.office.turnout * 100}% more voters in the state’s biggest county.</p><div class="launchCards places">${runupStates().map((s) => card("office", s.code, s.name, line(r.offices.includes(s.code) ? "✓ Open" : "One per state"))).join("")}</div>` : ""}</article>
 </div><aside class=runupSide><article class=pad><h2>Debates</h2>${debate}</article>
 <article class=pad><h2>The field</h2><p>National support, counting everyone who might run. You can use 1 move to talk an undecided rival out of it, up to ${runupRules.talk.most} times. If it fails, your odds improve the next time.</p><div class=runupField>${field
   .map(({ p, i, share, you }) => `<div class="row line${you ? " you" : ""}"><span><b>${you ? g.name + " (You)" : p.name}</b><br><small>${you ? (declared ? "Running" : "Exploring") : r.maybe[i] != null ? "Undecided" : `Running · ${p.job}`}</small></span><b>${pct(share)}</b>${!you && r.maybe[i] != null ? button(`Talk them out · ${Math.round(talkOdds(i) * 100)}%`, `moveRunup('talk',${i})`, !canRunup("talk", i)) : ""}</div>`)
   .join("")}</div>${r.talked >= runupRules.talk.most ? "<p>You’ve called in all your favors with other candidates.</p>" : ""}</article>
 ${r.log.length ? `<article class=pad><h2>The year so far</h2>${r.log.slice(0, 8).map(([when, text]) => `<p><b>${when}</b> · ${text}</p>`).join("")}</article>` : ""}
 <div class=runupEnd><button onclick="askSkipRunup()">Skip to the primaries</button>${declared ? `<button class=link onclick="askQuitRunup()">Drop out</button>` : ""}</div></aside></div></section>`;
}
