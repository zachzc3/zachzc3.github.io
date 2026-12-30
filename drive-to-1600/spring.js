// The primary budget: state teams that cost money every turn, and ads for the states voting now. Neither uses an action.
// g.spring = { teams: { code: points built }, ads: level for this turn, seen }. Campaigns already underway don't have it.
const springRules = {
  team: { base: 24, vote: 3, gain: [0.7, 0.5, 0.4, 0.2], max: 12, ahead: 3 }, // Thousands a turn before inflation, plus an amount per electoral vote
  ads: { base: 50, vote: 3.2, price: [1, 2.2, 3.8], points: [0.4, 0.8, 1.1] }, // Each level costs more for every point it adds
  their: [0.3, 0.6, 0.8, 0.9, 1, 1.1], // Points rival ads cost you in every state that votes, by difficulty
  cushion: 700, // Enough in the bank to steady a campaign after a bad night
  cuts: 2, // Momentum lost when you can't pay your teams
};
const springOpen = () => !!g?.spring && !general() && !g.done && !g.watch && !g.convention && !g.stage && g.t < 12;
function startSpring() {
  if (g.scenario || g.role === 3) return;
  g.spring = { teams: {}, ads: 0, seen: false };
}
const springState = (code) => states[codes.indexOf(code)];
// States voting on the next few contest days, soonest first and biggest first within each day.
function springStates() {
  const list = [];
  for (let t = g.t, days = 0; t < 12 && days < springRules.team.ahead; t++) {
    const day = (rounds[t] || []).filter((code) => !g.primary[code] && springState(code));
    if (!day.length) continue;
    days++;
    list.push(...day.map((code) => ({ code, t, del: springState(code).del })).sort((a, b) => b.del - a.del));
  }
  return list;
}
const teamCodes = () => Object.keys(g.spring?.teams || {}).filter((code) => !g.primary[code]);
const teamPrice = (code) => scaleCash(springRules.team.base + springRules.team.vote * springState(code).ev);
const teamsCost = () => teamCodes().reduce((n, code) => n + teamPrice(code), 0);
const contestCodes = () => (rounds[g.t] || []).filter((code) => !g.primary[code]);
const contestPrice = (level) =>
  level ? scaleCash(springRules.ads.price[level - 1] * (springRules.ads.base + springRules.ads.vote * sum(contestCodes(), (code) => springState(code).ev))) : 0;
const springCost = () => (g.spring ? teamsCost() + (contestCodes().length ? contestPrice(g.spring.ads) : 0) : 0);
const theirAds = () => springRules.their[g.challenge ?? 2];
const cushionSize = () => scaleCash(springRules.cushion);
// Support in one state, read by stateEffects(). Teams keep what they have built until the state votes.
function springSupport(code) {
  if (!g.spring || general()) return 0;
  const ads = !g.done && !g.primary[code] && g.spring.ads && rounds[g.t]?.includes(code) ? springRules.ads.points[g.spring.ads - 1] : 0;
  return ((g.spring.teams[code] || 0) + ads - theirAds()) / 100;
}
// What a team adds next turn. Each turn in the same state adds a little less.
function teamGain(built) {
  let left = built;
  for (const gain of springRules.team.gain) {
    if (left < gain - 0.001) return gain - left;
    left -= gain;
  }
  return 0;
}
function springChanged() {
  g.spring.seen = true;
  lastActionUndo = null;
  render();
  const top = dialog.scrollTop;
  springDesk();
  dialog.scrollTop = top;
}
function toggleTeam(code) {
  if (!springOpen() || !springStates().some((x) => x.code === code)) return;
  if (code in g.spring.teams) {
    if (g.spring.teams[code]) return closeTeam(code);
    delete g.spring.teams[code];
  } else if (teamCodes().length < springRules.team.max && springCost() + teamPrice(code) <= g.cash) g.spring.teams[code] = 0;
  springChanged();
}
// Sending a team home loses the points it built.
function closeTeam(code) {
  const built = g.spring.teams[code];
  confirmAction(
    `Send home your ${springState(code).name} team?`,
    `<p>You save ${money(teamPrice(code))} a turn, but lose the +${Number(built.toFixed(1))} points it has built there.</p>`,
    "Send them home",
    () => {
      delete g.spring.teams[code];
      springChanged();
    },
    "Keep the team",
    springDesk,
  );
}
function setContestAds(level) {
  if (!springOpen() || ![0, 1, 2, 3].includes(level) || !contestCodes().length) return;
  if (teamsCost() + contestPrice(level) > g.cash) return;
  g.spring.ads = level;
  springChanged();
}
// A careful budget: teams for the next contests, then ads if there's money left after a reserve.
function suggestSpring() {
  if (!springOpen()) return;
  const f = g.spring;
  f.ads = 0;
  for (const x of springStates()) {
    if (x.code in f.teams || teamCodes().length >= springRules.team.max) continue;
    if (teamsCost() + teamPrice(x.code) <= g.cash * 0.2) f.teams[x.code] = 0;
  }
  if (contestCodes().length) for (const level of [3, 2, 1]) if (!f.ads && contestPrice(level) <= g.cash * 0.25) f.ads = level;
  springChanged();
}
// Runs as each primary turn ends, before the votes are counted. Returns a line for the turn summary.
function runSpring() {
  const f = g.spring;
  if (!f || g.watch) return "";
  const lines = [], cut = [];
  if (springCost() > g.cash && f.ads) {
    f.ads = 0;
    lines.push("You can’t afford your contest ads, so they don’t run.");
  }
  while (teamsCost() > g.cash) {
    const code = teamCodes().sort((a, b) => teamPrice(b) - teamPrice(a))[0];
    delete f.teams[code];
    cut.push(code);
  }
  if (cut.length) {
    g.m = clamp(g.m - springRules.cuts, -12, 14);
    lines.push(`You run out of money and send home your team${cut.length > 1 ? "s" : ""} in ${cut.map((code) => springState(code).name).join(", ")}. −${springRules.cuts} momentum.`);
    g.clips.unshift([dates[g.t], "Campaign wire", `${g.name} lays off campaign staff as money runs short`]);
  }
  const paid = springCost(), teams = teamCodes();
  g.cash -= paid;
  for (const code of teams) f.teams[code] += teamGain(f.teams[code]);
  if (paid) lines.unshift(`You spend ${money(paid)}${teams.length ? ` with ${teams.length} state team${teams.length > 1 ? "s" : ""} at work` : ""}.`);
  return lines.join(" ");
}
// Money in the bank softens a bad night. Contest ads are bought one contest day at a time, so they switch off here.
function endSpring(before) {
  const f = g.spring;
  if (!f || g.watch) return "";
  f.ads = 0;
  const lost = before - g.m;
  if (lost < 2 || g.cash < cushionSize()) return "";
  const back = Math.floor(lost / 2);
  g.m += back;
  return `Momentum slipped by ${lost} this turn, and your ${money(g.cash)} in the bank steadies supporters. +${back} momentum back.`;
}
function springDesk() {
  if (!g.spring) return;
  const f = g.spring, cost = springCost(), list = springStates(), voting = contestCodes(), open = springOpen(), full = teamCodes().length >= springRules.team.max;
  const days = [...new Set(list.map((x) => x.t))];
  modal(
    "Primary budget",
    `<div class=invitation><small>${money(g.cash)} in the bank</small><h2>${cost ? `${money(cost)} this turn` : "Put your money to work"}</h2><p>${cost ? `${teamsCost() ? `Teams cost ${money(teamsCost())} every turn until their states vote.` : "Ads are paid once."} You’ll have ${money(g.cash - cost)} left.` : "None of this uses an action. You pay when the turn ends."}</p></div>
 <p>Rival ads cost you ${theirAds()} points in every primary, whether or not you answer.</p>
 <div class=tools>${button("Pick for me", "suggestSpring()", !open)}</div>
 <h3>State teams</h3><p>Paid staff work a state until it votes. They add ${springRules.team.gain[0]} points the first turn, then a little less each turn, up to ${Number(sum(springRules.team.gain, (x) => x).toFixed(1))}. Start early for the big days. Sending a team home loses its work.</p>
 ${days
   .map((t) => `<h4>${dates[t]}${t === g.t ? " · Voting now" : ""}</h4><div class="fallLevels springTeams">${list
     .filter((x) => x.t === t)
     .map(({ code }) => {
       const on = code in f.teams, price = teamPrice(code);
       return `<button aria-pressed="${on}" onclick="toggleTeam('${code}')" ${!open || (!on && (full || cost + price > g.cash)) ? "disabled" : ""}><b>${springState(code).name}</b><span>${money(price)} a turn</span><span>${on ? `${f.teams[code] ? `+${Number(f.teams[code].toFixed(1))} so far` : "Starts this turn"}` : `${springState(code).del} delegates`}</span></button>`;
     })
     .join("")}</div>`)
   .join("")}
 ${full ? `<p class=fallEffect>You have the most teams you can run, ${springRules.team.max}.</p>` : ""}
 <h3>Contest-day ads</h3><p>${voting.length ? `Ads in ${voting.length === 1 ? springState(voting[0]).name : `all ${voting.length} states voting this turn`}. You choose again for each contest day, and bigger days cost more.` : "Nobody votes this turn, so there’s nothing to buy."}</p>
 ${voting.length ? `<div class=fallLevels role=group aria-label="Contest-day ads">${[0, 1, 2, 3].map((level) => `<button aria-pressed="${f.ads === level}" onclick="setContestAds(${level})" ${!open || teamsCost() + contestPrice(level) > g.cash ? "disabled" : ""}><b>${["Off", "Small", "Medium", "Large"][level]}</b><span>${level ? money(contestPrice(level)) : "Free"}</span><span>${level ? `+${springRules.ads.points[level - 1]} pts` : ""}</span></button>`).join("")}</div>` : ""}
 <h3>A cushion</h3><p>End a turn with ${money(cushionSize())} or more and a bad night costs you half the momentum. If you can’t pay your teams, you lay them off and lose ${springRules.cuts} momentum.</p>
 <p class=fallEffect>${g.cash - cost >= cushionSize() ? "This budget keeps your cushion, before other spending." : "This budget leaves you without a cushion."}</p><div class=tools>${button("Back to the campaign →", "dialog.close()")}</div>`,
  );
}
function springAlert() {
  if (!springOpen() || g.spring.seen || launchWindow()) return "";
  return `<section class="coach surpriseBar"><div><small>Primary budget</small><h2>You have ${money(g.cash)} to spend</h2><p>Hire state teams and buy contest-day ads without using actions.</p></div><div class=coachActs>${button("Set your budget →", "springDesk()")}</div></section>`;
}
