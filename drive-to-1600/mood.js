// The national mood: the president's approval, what it does to November, and how close you stand to the president.
// g.mood is missing from older saves and historical challenges, which play without it.
const moodRules = {
  neutral: 44, // Approval that helps neither party when the president isn't running
  neutralSelf: 50, // Approval you need to break even as the sitting president
  perPoint: 0.003, // Support gained or lost for each point of approval either side of neutral
  late: 0.04, // Full range of the Election Day swing among late deciders, ±2 points
  switchCost: 3, // Momentum lost by changing your stance after launch
};
// How much of the mood each stance carries into November, then its fixed November cost.
const stances = [
  // Your party holds the White House
  [
    ["Stand with the president", "Run on the record. A popular president lifts you and an unpopular one sinks you.", 1.3, 0],
    ["Support, with differences", "Defend the record and promise some changes.", 1, 0],
    ["Break with the president", "Run as a fresh start. The mood hurts or helps you less, but loyal voters resent it.", 0.4, -0.004],
  ],
  // The other party holds it
  [
    ["Make it about the president", "Turn the race into a verdict on the White House. It backfires if the president is popular.", 1.3, 0],
    ["Mix criticism and plans", "Criticize the president and offer your own ideas.", 1, 0],
    ["Run on your own plans", "Leave the president out of it. The mood matters less either way.", 0.6, 0],
  ],
];
// Effects of news events on approval, by index in shocks.
const moodShocks = { 0: -3, 2: -1.5, 4: 2, 6: -1.5, 7: -1 };

// Records who holds the White House after an election: 0 Democratic, 1 Republican.
function setPresident(party) {
  g.presidentParty = party;
  g.presidentSince = g.year;
}
// Called when a campaign begins. `self` means the player is the sitting president.
function startMood(self = false, approval = null) {
  delete g.mood;
  delete g.moodResult;
  if (g.scenario || g.role === 3) return;
  const known = g.world > 0 ? undefined : { 2008: 1, 2016: 0, 2028: 1 }[g.year];
  g.presidentParty ??= known ?? Number(Math.random() < 0.5);
  const start = approval ?? moodRules.neutral + (Math.random() + Math.random() - 1) * 12;
  g.mood = { approval: clamp(start, 28, 62), self, stance: 1, picked: self };
}
// A lost primary leaves the White House to someone else's race.
function settleWhiteHouse(reachedNovember) {
  if (g.presidentSince === g.year || g.gov) return;
  if (reachedNovember) return setPresident(g.won ? g.p : 1 - g.p);
  if (!g.mood) return delete g.presidentParty;
  const holds = Math.random() < clamp(0.5 + (g.mood.approval - moodRules.neutral) * 0.04, 0.1, 0.9);
  setPresident(holds ? g.presidentParty : 1 - g.presidentParty);
  g.history.push(g.year + " · " + (g.presidentParty ? "Republicans" : "Democrats") + " win the White House");
}
const samePartyPresident = () => g.presidentParty === g.p;
const stanceList = () => stances[samePartyPresident() ? 0 : 1];
// Points of November support the mood is worth to the player's party, before any stance.
function moodPull() {
  if (!g.mood) return 0;
  const gap = g.mood.approval - (g.mood.self ? moodRules.neutralSelf : moodRules.neutral);
  return gap * moodRules.perPoint * (samePartyPresident() ? 1 : -1);
}
function novemberMood(k = g.mood?.stance) {
  if (!g.mood) return 0;
  if (g.mood.self) return moodPull();
  const [, , weight, fixed] = stanceList()[k];
  return moodPull() * weight + fixed;
}
// Primary voters like loyalty to a president of their own party, and attacks on one from the other.
function primaryMood(k = g.mood?.stance) {
  if (!g.mood || g.mood.self || k === 1) return 0;
  if (!samePartyPresident()) return k ? -0.005 : 0.008;
  const loyalty = clamp((g.mood.approval - 28) / 16, 0.2, 1.4) * 0.015;
  return k ? -loyalty : loyalty;
}
// In a year voters have turned against you, ads and rallies persuade up to 30% fewer of them.
function persuasion() {
  return general() ? 1 - clamp((-novemberMood() - 0.01) * 12, 0, 0.3) : 1;
}
// Late deciders move the whole country together, so the final polls can miss.
function lateBreak() {
  return g.mood ? noise(9173 + g.year) * moodRules.late * (0.5 + 0.5 * g.settings[5]) : 0;
}
function driftMood() {
  if (!g.mood) return;
  const before = g.mood.approval,
    shock = moodShocks[g.crisis] || 0;
  g.mood.approval = clamp(before + (Math.random() - 0.5) * 2.4 + 0.1 + shock, 28, 62);
  const change = Math.round(g.mood.approval) - Math.round(before);
  g.mood.change = change;
  if (Math.abs(change) >= 2)
    g.clips.unshift([dates[g.t], "National mood", `${g.mood.self ? "Your" : "The president’s"} approval ${change > 0 ? "climbs" : "falls"} to ${Math.round(g.mood.approval)}%`]);
}
function moodName() {
  const a = Math.round(g.mood.approval);
  return a <= 38
    ? "Voters want change"
    : a <= 42
      ? "Voters are restless"
      : a <= 46
        ? "The country is split"
        : a <= 50
          ? "Voters are fairly content"
          : "Voters like the direction";
}
const moodPoints = (x) => (Math.abs(x) < 0.0005 ? "no change" : plusMinus(x * 100, 1) + " pts");
const canRepick = () => !g.mood.self && !g.done && !g.watch;
function moodBar() {
  if (!g.mood || g.done) return "";
  const { approval, change, picked } = g.mood,
    choosing = !picked && launchWindow() && !g.watch;
  return `<section class=moodBar><div><small>National mood</small><b>${moodName()}</b><span>${g.mood.self ? "Your" : "President’s"} approval ${Math.round(approval)}%${change ? (change > 0 ? " ▲" : " ▼") + Math.abs(change) : ""} · ${moodPoints(novemberMood())} for you in November</span></div>${button(choosing ? "Choose your distance →" : "National mood →", "moodDesk()")}</section>`;
}
function moodDesk() {
  if (!g.mood) return;
  const free = launchWindow(),
    { approval, self, stance } = g.mood,
    party = g.presidentParty ? "Republican" : "Democratic",
    pull = persuasion();
  modal(
    "National mood",
    `<div class=invitation><small>${self ? "Your approval as president" : party + " president · Simulated approval"}</small><h2>${Math.round(approval)}% · ${moodName()}</h2><p>${self ? `Above ${moodRules.neutralSelf}% helps you win again. Below it hurts.` : `Above ${moodRules.neutral}% helps ${g.presidentParty ? "Republicans" : "Democrats"} in November. Below it helps ${g.presidentParty ? "Democrats" : "Republicans"}.`} Approval moves every turn and reacts to the news.</p></div>
 ${
   self
     ? `<p>You are the president, so this race is about your record. The mood changes your November support by ${moodPoints(novemberMood())}.</p>`
     : `<h3>${samePartyPresident() ? "How close will you stand to the president?" : "How will you run against the president’s record?"}</h3><p>${free ? "Free to change until your launch turn ends." : `Changing costs 1 action and ${moodRules.switchCost} momentum.`} Numbers move with approval.</p><div class=stances>${stanceList()
         .map(([name, note], k) =>
           button(
             `<b>${stance === k ? "✓ " : ""}${name}</b><span>${note}</span><small>${general() ? "" : `Primaries ${moodPoints(primaryMood(k))} · `}November ${moodPoints(novemberMood(k))} at today’s approval</small>`,
             "pickStance(" + k + ")",
             !canRepick() || (!free && (stance === k || !g.ap)),
           ).replace("<button", `<button aria-pressed=${stance === k}`),
         )
         .join("")}</div>`
 }
 <h3>What money can’t fix</h3><p>${pull < 0.995 ? `Voters have turned against you. Your ads and rallies gain ${Math.round((1 - pull) * 100)}% less right now.` : "If the mood costs you more than 1 point in the general election, your ads and rallies gain less, down by up to 30%."} Late deciders can also move the whole country by up to ${1 + g.settings[5]} points on Election Day, and no poll shows it.</p>`,
  );
}
function pickStance(k) {
  if (!g.mood || !canRepick() || !stanceList()[k]) return;
  const free = launchWindow();
  if (!free) {
    if (!g.ap || k === g.mood.stance) return;
    g.ap--;
    g.m -= moodRules.switchCost;
    g.history.push(`${g.year} · ${dates[g.t]} · Changed course: ${stanceList()[k][0]} · −${moodRules.switchCost} momentum`);
  }
  g.mood.stance = k;
  g.mood.picked = true;
  // Electability compares nominees in November, so it depends on the stance.
  g.matchups = null;
  render();
  if (free) dialog.close();
  else moodDesk();
}
// Added to the result once the votes are counted.
function moodRecap() {
  if (!g.mood || !general()) return "";
  return `National mood ${moodPoints(novemberMood())} · Late deciders ${moodPoints(lateBreak())} for you`;
}
