// The fall budget: programs that cost money every turn but no actions. g.fall is set at the nomination.
const fallRules = {
  their: [0.2, 0.32, 0.42, 0.47, 0.53, 0.6], // National points the other side's steady spending costs you each turn, by difficulty
  repeat: 0.85, // Each turn of budget ads in the same state works a little less
};
// cost: thousands a turn before inflation and the fall multiplier, for levels one to three.
const fallPrograms = {
  air: {
    name: "Battleground ads",
    note: "TV in the closest states, wherever they are that turn.",
    cost: [190, 360, 560],
    states: [3, 6, 10],
    points: 0.5,
    text: (k) => `+${fallPrograms.air.points} points a turn in the ${fallPrograms.air.states[k]} closest states`,
  },
  turnout: {
    name: "Turnout army",
    note: "Paid organizers knock on doors. It builds up, so start early.",
    cost: [130, 260, 420],
    votes: [0.2, 0.4, 0.6],
    text: (k) => `+${fallPrograms.turnout.votes[k]}% more of your voters a turn in the 10 closest states`,
  },
  online: {
    name: "Online ads",
    note: "Reaches everyone a little, everywhere.",
    cost: [100, 200, 330],
    points: [0.1, 0.18, 0.26],
    text: (k) => `+${fallPrograms.online.points[k]} points a turn nationally`,
  },
  answer: {
    name: "Answer their ads",
    note: "Your reply airs right after theirs, against their blitzes and their steady ads.",
    cost: [130, 260, 420],
    cut: [0.2, 0.35, 0.5],
    text: (k) => `Their blitzes hurt ${Math.round(fallPrograms.answer.cut[k] * 100)}% less, their steady ads ${Math.round(fallPrograms.answer.cut[k] * 50)}% less`,
  },
};
const fallOpen = () => !!g?.fall && general() && !g.done && !g.watch && g.t < 18;
const fallLevel = (key) => g?.fall?.plan?.[key] || 0;
const fallPrice = (key, level = fallLevel(key)) => (level ? genCash(fallPrograms[key].cost[level - 1], 4) : 0);
const fallCost = () => Object.keys(fallPrograms).reduce((n, key) => n + fallPrice(key), 0);
const fallTurns = () => Math.max(0, 18 - g.t);
const theirSpending = () => fallRules.their[g.challenge ?? 2];
// Standing effects, read by campaignEffects(), model() and opponentBlitz().
const fallSupport = () => (g.fall && general() ? (g.fall.national || 0) / 100 : 0);
const fallTurnout = (code) => (general() && g.fall?.votes?.[code]) || 0;
const fallShield = () => (fallLevel("answer") ? 1 - fallPrograms.answer.cut[fallLevel("answer") - 1] : 1);

function startFall() {
  forgetHalf();
  g.fall = { plan: {}, national: 0, votes: {}, aired: {}, seen: false };
}
function setFall(key, level) {
  if (!fallOpen() || !fallPrograms[key] || ![0, 1, 2, 3].includes(level)) return;
  g.fall.plan[key] = level;
  g.fall.seen = true;
  lastActionUndo = null;
  render();
  const top = dialog.scrollTop;
  fallDesk();
  dialog.scrollTop = top;
}
// Runs as each fall turn ends, before the other side's ads land. Returns a line for the turn summary.
function runFall() {
  const f = g.fall;
  if (!f || g.watch) return "";
  const lines = [],
    paid = {};
  // Programs you can't pay for stop, the most expensive first.
  const cut = [];
  while (fallCost() > g.cash) {
    const key = Object.keys(fallPrograms).sort((a, b) => fallPrice(b) - fallPrice(a))[0];
    f.plan[key]--;
    if (!cut.includes(key)) cut.push(key);
  }
  if (cut.length) lines.push(`You can’t afford your whole budget, so ${cut.map((key) => fallPrograms[key].name.toLowerCase()).join(" and ")} ${cut.length > 1 ? "are" : "is"} cut back.`);
  const cost = fallCost();
  g.cash -= cost;
  Object.assign(paid, f.plan);
  if (paid.air) {
    const list = closestStates(fallPrograms.air.states[paid.air - 1]);
    for (const s of list) {
      const n = f.aired[s.code] || 0;
      g.boost[s.code] = (g.boost[s.code] || 0) + (fallPrograms.air.points / 100) * fallRules.repeat ** n * persuasion();
      f.aired[s.code] = n + 1;
    }
    lines.push(`Budget ads run in ${list.map((s) => s.code).join(", ")}.`);
  }
  if (paid.turnout) for (const s of closestStates(10)) f.votes[s.code] = (f.votes[s.code] || 0) + fallPrograms.turnout.votes[paid.turnout - 1] / 100;
  // Answering their ads also blunts the steady spending, at the level you paid for this turn.
  const shield = paid.answer ? 1 - fallPrograms.answer.cut[paid.answer - 1] / 2 : 1;
  f.national += (paid.online ? fallPrograms.online.points[paid.online - 1] : 0) - theirSpending() * shield;
  if (cost) lines.unshift(`You spend ${money(cost)}.`);
  return lines.join(" ");
}
function fallDesk() {
  if (!g.fall) return;
  const cost = fallCost(),
    left = fallTurns(),
    lasts = cost ? Math.floor(g.cash / cost) : 0;
  modal(
    "Fall budget",
    `<div class=invitation><small>${money(g.cash)} in the bank · ${left} turn${left === 1 ? "" : "s"} left</small><h2>${cost ? `${money(cost)} a turn` : "Put your money to work"}</h2><p>${cost ? (lasts >= left ? "You can pay for this through Election Day with what you have now." : `With no new money, this lasts ${lasts} turn${lasts === 1 ? "" : "s"}.`) : "These cost money each turn, but no actions."}</p></div>
 <p>${g.rival}’s campaign is spending too. It costs you ${(theirSpending() * (1 - (1 - fallShield()) / 2)).toFixed(2).replace(/0$/, "")} points a turn everywhere${fallLevel("answer") ? " after your answer ads" : ", less if you answer their ads"}. Online ads win some of it back. Change your budget any time. You pay when the turn ends.</p>
 ${Object.entries(fallPrograms)
   .map(([key, x]) => {
     const now = fallLevel(key);
     return `<h3>${x.name}</h3><p>${x.note}</p><div class=fallLevels role=group aria-label="${x.name}">${[0, 1, 2, 3]
       .map((level) => `<button aria-pressed="${now === level}" onclick="setFall('${key}',${level})" ${fallOpen() ? "" : "disabled"}><b>${["Off", "Small", "Medium", "Large"][level]}</b><span>${level ? money(fallPrice(key, level)) : "$0"}</span></button>`)
       .join("")}</div><p class=fallEffect>${now ? x.text(now - 1) : `Off. Large: ${x.text(2)}`}</p>`;
   })
   .join("")}
 <p>Budget ads work ${Math.round((1 - fallRules.repeat) * 100)}% less each time they repeat in a state. Money left on Election Day buys nothing.</p><div class=tools>${button("Back to the campaign →", "dialog.close()")}</div>`,
  );
}
function fallAlert() {
  if (!fallOpen() || g.fall.seen) return "";
  return `<section class="coach surpriseBar"><div><small>The fall begins</small><h2>You have ${money(g.cash)} to spend</h2><p>Set a budget that runs every turn without using actions.</p></div><div class=coachActs>${button("Set your budget →", "fallDesk()")}</div></section>`;
}
