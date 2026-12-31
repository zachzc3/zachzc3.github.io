// Pools cover the 50 states and DC only. Existing campaigns keep their saved apportionment.
function poolSize() {
  return g?.delegateCounts?.reduce((a, b) => a + b, 0) || (g?.p ? 2401 : 3766);
}
function majority() {
  return Math.floor(poolSize() / 2) + 1;
}
function districtRace(s) {
  return (
    g.rules === 4 ||
    (!g.rules &&
      g.season &&
      (!g.p || ["SC", "WI", "IN", "MD"].includes(s.code)))
  );
}
function broadWinner(s) {
  return (
    !districtRace(s) &&
    g.p &&
    (rounds.findIndex((l) => l.includes(s.code)) >= (g.sweepTurn ?? calendarPlan().sweepTurn) ||
      (g.season && ["FL", "OH"].includes(s.code)))
  );
}
// Republican winner-take-all states need this share of the vote. Otherwise they split delegates.
const sweepShare = () => (g.season ? 0.5 : 0);
// Offsets the Republican district and winner-take-all rules, which punish a crowded field.
const partyEdge = () => (g.season && g.p && !g.rules && !general() ? (g.rivals?.lanes ? 0.017 : 0.005) : 0);
const levels = [
  "Political Fantasy",
  "Casual",
  "Realistic",
  "Political Junkie",
  "Ironman",
  "Real world",
];
// Ironman and Real world play without undo or exports.
const ironRules = () => g.challenge >= 4;
const difficultyShift = [0.042, 0.018, 0, -0.012, -0.019, -0.019];
// Points that rivals' stronger fields cost you in every primary. The fall has its own rules, so this stops at the nomination.
const primaryTest = [0, -0.007, -0.018, -0.014, -0.011, -0.011];
const primaryShift = () => (g.season && g.rivals?.lanes && !general() ? primaryTest[g.challenge ?? 2] : 0);
const difficultyTurnBase = [550, 430, 350, 300, 270, 270];
const difficultyMeta = [
  ["Political Fantasy", ""],
  ["Casual", ""],
  ["Realistic", "The standard race"],
  ["Political Junkie", ""],
  ["Ironman", "No export"],
  ["Real world", "Toughest rivals · No export"],
];
function difficultyNote(i) {
  const yr = typeof runYear === "function" ? runYear() : 2028;
  // Points are compared with Realistic.
  const pts = (x) => plusMinus(x * 100, 1),
    primary = difficultyShift[i] + primaryTest[i] - primaryTest[2],
    points = i === 2 ? "" : `Primaries ${pts(primary)} pts, fall ${pts(difficultyShift[i])} pts`;
  return [points, difficultyMeta[i][1]].filter(Boolean).join(" · ") + " · +" + money(scaleCash(difficultyTurnBase[i], yr)) + "/turn";
}
function pickChallenge(i) {
  const sel = $("#challenge");
  if (!sel) return;
  sel.selectedIndex = i;
  document.querySelectorAll("[data-challenge]").forEach((b) =>
    b.setAttribute("aria-pressed", +b.dataset.challenge === i),
  );
  previewCandidate();
}
function fieldSetup() {
  return (
    '<select id="challenge" hidden>' +
    levels
      .map(
        (l, i) =>
          "<option " + (i === 2 ? "selected" : "") + ">" + l + "</option>",
      )
      .join("") +
    '</select><h3>Difficulty</h3><div class="moneyOptions difficultyGrid">' +
    difficultyMeta
      .map(
        ([name], i) =>
          `<button type=button class=ladderCard data-challenge="${i}" aria-pressed="${i === 2}" onclick="pickChallenge(${i})"><b>${name}</b><span>${difficultyNote(i)}</span></button>`,
      )
      .join("") +
    "</div><p>Higher levels reduce support and turn income, and rivals plan better, attack more and answer your spending. Realistic is a real contest: a careful campaign usually wins the nomination, but a careless one often won’t. New here? Start on Casual. Every level saves after each move.</p>"
  );
}
function fieldStart(slot=null) {
  if (!g.season) return;
  if (slot === null) {
    g.rivals = { lanes: true };
    for (const p of g.people) delete p.lane;
  }
  g.people.forEach((p, i) => {
    if(slot!==null && i!==slot) return;
    const roll = (n) => Math.floor((noise(i * 113 + n) + 0.5) * 10000);
    const usedLast = new Set(
      [(g.name || "").split(/\s+/).pop(), ...g.people.slice(0, i).map((x) => (x.name || "").split(/\s+/).pop())]
        .filter(Boolean)
        .map((x) => x.toLowerCase()),
    );
    let seed = 800 + i + roll(2) * 32, tries = 0;
    p.name = officialName(seed);
    while (tries++ < 64 && usedLast.has((p.name.split(/\s+/).pop() || "").toLowerCase())) {
      seed += 32;
      p.name = officialName(seed);
    }
    if (p.name === g.name) p.name += " Jr.";
    p.home = codes.filter((x) => x !== "DC")[
      (i * 7 + Math.floor((noise(82) + 0.5) * 50)) % 50
    ];
    p.age = 42 + (roll(3) % 30);
    p.lane = pickRivalLane(p, i);
    p.ideology = campaignTypes[g.p][p.lane][1];
    p.ambition = 4 + (roll(5) % 7);
    p.signature = roll(6) % issues.length;
    p.job = [
      "Governor",
      "Senator",
      "Entrepreneur",
      "Representative",
      "Mayor",
      "Cabinet secretary",
    ][(i + roll(7)) % 6];
    p.character = [
      "Pragmatist",
      "Firebrand",
      "Dealmaker",
      "Wonky reformer",
      "Retail campaigner",
      "Party elder",
    ][(slot === null ? i + Math.floor((noise(908) + 0.5) * 6) : roll(8)) % 6]; // A new field has one of each
    const countiesHere = states[codes.indexOf(p.home)].cs;
    p.baseTown = countiesHere[roll(28) % countiesHere.length].name;
    p.warChest = scaleCash(800 + (roll(9) % 4000));
    p.backer = (i + 1 + (roll(10) % 5)) % 6;
    p.risk = [
      "a disputed travel bill",
      "a missed disclosure",
      "a donor conflict",
      "an old interview",
    ][roll(11) % 4];
    p.reason = [
      "unite the party",
      "change the party platform",
      "build a national following",
      "win a place on the ticket",
    ][roll(12) % 4];
    p.record.push(
      g.year -
        10 +
        " · " +
        (p.home === "LA"
          ? "School board"
          : ["City council", "School board", "State legislature"][
              roll(13) % 3
            ]) +
        " victory in " +
        p.home,
      g.year - 4 + " · " + p.job,
    );
  });
}
function trailReport(p, next) {
  const calendar = next.map((code) => states[codes.indexOf(code)]);
  // Each style trades reach for the number of weeks the campaign can afford.
  const [cost, tactic, preference] = {
    "Retail campaigner": [240, "a diner and town hall tour", "small"],
    "Party elder": [400, "a meeting with party chairs", "large"],
    "Firebrand": [600, "a statewide ad blitz", "large"],
    "Wonky reformer": [320, "a policy forum on " + issues[p.signature ?? 0][0], "small"],
    "Dealmaker": [450, "an endorsement drive", "large"],
    "Pragmatist": [360, "a town hall tour", p.ambition >= 8 ? "large" : "open"],
  }[p.character] || [360, "a town hall tour", "open"];
  const target = calendar.find(s => s.code === p.home) ||
    (preference === "open" ? calendar[Math.floor(Math.random() * calendar.length)]
      : calendar.reduce((a, b) => (preference === "large" ? a.del > b.del : a.del < b.del) ? a : b));
  const spend = scaleCash(cost);
  const scandal = !p.exposed && Math.random() < (100 - p.trust) / 600;
  let story;
  if (scandal) {
    p.exposed = true;
    p.trust = Math.max(0, p.trust - 12);
    p.power *= 0.91;
    story = p.name + " faces questions about " + p.risk;
  } else if (p.warChest < spend) {
    p.warChest += scaleCash(900);
    p.power *= 0.98;
    story = p.name + " leaves the trail to raise funds";
  } else {
    p.target = target.code;
    p.warChest -= spend;
    p.power *= 1.013;
    story =
      p.name +
      " heads to " +
      target.name +
      " for " +
      tactic;
  }
  const active = g.people.filter(x => x.active);
  if (scandal || p.target == null || p === active[g.t % active.length])
    g.clips.unshift([dates[g.t], "Trail report", story]);
}
function dossier(p) {
  if (!p.reason) return "";
  return (
    "<p>" +
    p.baseTown +
    " · " +
    p.home +
    " · " +
    campaignTypes[g.p][candidateLane(p,g.people.indexOf(p)+1)][0] +
    " wing · " +
    pay(p.warChest) +
    " available</p><p>" + p.character + " · Running to " +
    p.reason +
    ". Close to " +
    g.people[p.backer].name +
    ". " +
    (p.exposed ? "Facing questions about " + p.risk + ". " : "") +
    (p.active
      ? p.target
        ? "Focused on " + p.target
        : "National tour"
      : p.endorse != null
        ? "Campaign suspended"
        : "Considering a run") +
    "</p>"
  );
}
function biography() {
  const plan = g.launchPlan,
    s = states[g.origin ?? 15],
    account = plan?.account;
  return (
    "<p>" +
    g.name +
    " · " +
    currentAge() +
    " years old · " +
    s.name +
    " · " +
    levels[g.challenge ?? 2] +
    "</p><p>" +
    g.partyLabel +
    " · " +
    archetype()[0] +
    " · " +
    standings[g.standing ?? 1][0] +
    "</p>" +
    (account
      ? "<h3>Personal finances at launch</h3><p>" +
        account.label +
        " · Investments " +
        pay(account.assets) +
        " · Home equity " +
        pay(account.home) +
        " · Debt " +
        pay(account.debt) +
        "</p><p>Savings " +
        pay(plan.savings) +
        " · Campaign contribution " +
        pay(Math.round(plan.savings * moneyEffect("own"))) +
        " · Net worth before launch " +
        pay(plan.savings + account.assets + account.home - account.debt) +
        "</p>"
      : "") +
    (g.interim
      ? "<p>Midterm office · " + g.interim.job + " · " + g.interim.year + "</p>"
      : "")
  );
}
function buildAccount(plan) {
  const [label, , effects] = moneyPolicies[4].options[plan.money[4]],
    [assets, home, debt] = [
      [0, 80, 0],
      [0, 0, 90],
      [240, 175, 40],
      [850, 400, 0],
    ][plan.money[4]];
  plan.account = { label, assets, home, debt };
  plan.savings += effects.savings || 0;
}
// Momentum for winning. It beats the safe cabinet post only if you win.
const interimGain = [3, 5, 7];
const interimOdds = (i) =>
  clamp(
    0.72 - i * 0.16 + Math.min(0.15, score() / 10000) + g.m * 0.01,
    0.15,
    0.95,
  );
function interimOffice(i) {
  const jobs = ["State legislature", "US House", "Governor"];
  const win = Math.random() < interimOdds(i);
  g.history.push(
    g.year +
      2 +
      " · " +
      (win ? "Elected to " : "Lost bid for ") +
      jobs[i] +
      " in " +
      states[g.origin].name,
  );
  if (win) g.interim = { job: jobs[i], year: g.year + 2, bonus: i + 1 };
  // Losing a bigger race hurts more.
  cycle(win ? interimGain[i] : -i - 1);
}
function interimChoices() {
  return (
    "<h3>Run in the midterms</h3><p>Win and you return in four years with extra momentum and a stronger home state. Lose and you start the next race behind.</p>" +
    ["State legislature", "US House", "Governor"]
      .map((n, i) => button(
          n +
            " · " +
            Math.round(interimOdds(i) * 100) +
            "% chance · win +" +
            interimGain[i] +
            ", lose −" +
            (i + 1) +
            " momentum",
          "interimOffice(" + i + ")",
        ))
      .join("")
  );
}
function deskReport(ps) {
  const called = ps.map((r, i) => (r.called ? i : -1)).filter((i) => i >= 0);
  const last = (g.callLog ??= []);
  for (const i of called)
    if (!last.some((x) => x.i === i)) last.unshift({ i, t: g.night });
  const s = states[stateIndex],
    r = ps[stateIndex];
  const pending = r.rows
    .map((v, i) => ({
      name: s.cs[i].name,
      left: g.final[s.code].rows[i].n - v.n,
    }))
    .filter((x) => x.left > 0)
    .sort((a, b) => b.left - a.left);
  return (
    "<article class=pad><div class=row><h3>Race calls · " +
    called.length +
    " of 51</h3><div>" +
    [3000, 1400, 450]
      .map((v, i) =>
        button(
          ["Slow", "Normal", "Fast"][i],
          "pause();timer=setInterval(tick," + v + ");night()",
        ),
      )
      .join("") +
    "</div></div><p>" +
    (last
      .slice(0, 5)
      .map(
        ({ i, t }) =>
          ((18 + Math.floor(t / 2)) % 24) +
          (t % 2 ? ":30" : ":00") +
          " ET · " +
          codes[i] +
          " · " +
          names()[leaderIndex(ps[i].a)],
      )
      .join(" &nbsp; / &nbsp; ") || "Waiting for the first call") +
    "</p><b>" +
    s.name +
    " · Largest outstanding county counts</b><p>" +
    (pending
      .slice(0, 5)
      .map((x) => x.name + " " + fmt(x.left))
      .join(" · ") || "All votes counted") +
    "</p></article>"
  );
}
