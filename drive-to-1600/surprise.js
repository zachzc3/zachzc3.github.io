// The October surprise. One strikes every fall, and g.surprise records it from then on.
// Effects are national points that last through Election Day. Stories are only ever about you or a fictional opponent.
// No assassination attempts.
const surpriseRules = {
  first: 16, // It can strike as this turn begins, and must by the next one
  silence: -2, // A story about you that you never answer
  crash: 1.2, // What a market crash costs the president's party
  war: 0.8, // How much a crisis abroad first helps the president's party
  soften: 0.75, // Share of the damage left with a communications director
  leave: 3, // Most officials who can walk away
};
const surpriseMoney = () => genCash(200, 3);
const surpriseSupport = () => (general() ? (g.surprise?.effect || 0) / 100 : 0);
const surpriseOpen = () => !!g.surprise && !g.surprise.answer && general() && g.t < 18 && !g.done && !g.watch;
// 1 if your party holds the White House, -1 if the other one does, 0 if neither applies.
const holdsPresidency = () => (g.role === 3 || g.presidentParty == null ? 0 : g.presidentParty === g.p ? 1 : -1);

function surpriseStories() {
  const [pac, , , taxes] = g.launchPlan?.money || defaultMoney;
  return [
    pac === 2 && "Leaked emails show a donor to your super PAC asking for favors",
    buysElection() && "A former partner says you hid losses from your investors",
    taxes === 2 && "Someone leaks the tax returns you wouldn’t release",
    g.book?.kind === 2 && "An old friend says your memoir left out the worst part",
    "A former aide releases a recording of you mocking voters",
    "Reporters question how you described your record years ago",
    "A lawsuit you settled quietly becomes public",
  ].filter(Boolean);
}
const rivalStories = [
  "A former aide accuses NAME of misusing campaign money",
  "A recording appears to catch NAME promising a job to a donor",
  "Reporters question a business deal NAME never disclosed",
];
// Called as each fall turn begins. Returns the headline if something breaks.
function strikeSurprise() {
  if (!general() || g.surprise || g.t < surpriseRules.first || g.t > surpriseRules.first + 1) return "";
  if (g.t === surpriseRules.first && Math.random() < 0.5) return "";
  const baggage = careerTraits(g.launchPlan?.career)?.baggage ?? 20,
    about = clamp(0.3 + baggage * 0.004, 0.3, 0.55) + bookStory(),
    roll = Math.random(),
    // No record is clean enough to be safe. A messier one only makes it likelier.
    kind = roll < about ? "you" : roll < about + (1 - about) * 0.42 ? "them" : roll < about + (1 - about) * 0.71 ? "crash" : "war",
    pick = (list) => list[Math.floor(Math.random() * list.length)];
  g.surprise = {
    kind,
    turn: g.t,
    proof: Math.round(100 * (kind === "you" ? clamp(0.3 + baggage * 0.004 + Math.random() * 0.3, 0.3, 0.8) : 0.4 + Math.random() * 0.3)) / 100,
    headline: kind === "you" ? pick(surpriseStories()) : kind === "them" ? pick(rivalStories).replace("NAME", g.rival) : kind === "crash" ? "Markets crash and a major bank fails" : "War breaks out between two American allies",
  };
  g.surprise.effect = surpriseSilence();
  g.clips.unshift([dates[g.t], "Breaking", g.surprise.headline]);
  return g.surprise.headline;
}
const surpriseSoft = (x) => (x < 0 && g.surprise.kind === "you" && g.staff.includes(2) ? x * surpriseRules.soften : x);
// Where things stand if you say nothing.
function surpriseSilence() {
  const { kind } = g.surprise;
  return kind === "you" ? surpriseSoft(surpriseRules.silence)
    : kind === "them" ? 0.3
    : kind === "crash" ? -surpriseRules.crash * holdsPresidency()
    : surpriseRules.war * holdsPresidency();
}
// Each response: odds of working, points if it does and doesn't, and what it costs. Points are added to the silence value
// for events, and replace it for stories.
function surpriseOptions() {
  const { kind, proof } = g.surprise,
    cash = surpriseMoney(),
    ours = holdsPresidency() === 1;
  if (kind === "you")
    return [
      { name: "Get ahead of it", note: "Admit what’s true and apologize.", odds: 1, win: -1.1, won: "You take the hit early, and the story fades." },
      { name: "Deny everything", note: `Reporters look ${proof >= 0.6 ? "very sure" : proof >= 0.45 ? "fairly sure" : "shaky"} of their facts.`, odds: 1 - proof, win: 0.4, lose: -3, leave: true, won: "The story falls apart, and voters feel you were wronged.", lost: "The proof comes out, and now you’re a liar too." },
      { name: "Change the subject", note: "Flood the airwaves with something else.", ap: 1, cash, odds: 0.6, win: -0.4, lose: -1.8, won: "The news moves on.", lost: "Every interview still starts with the story." },
    ];
  if (kind === "them")
    return [
      { name: "Go on the attack", note: `Make it the only thing you talk about. The evidence looks ${proof >= 0.55 ? "solid" : "thin"}.`, ap: 1, odds: proof, win: 2.2, lose: -1.3, won: "It holds up, and you get the credit for pressing it.", lost: "It falls apart, and you look like you pushed a smear." },
      { name: "Let the press handle it", note: "Answer when asked and move on.", odds: 1, win: 0.7, won: "Your opponent loses a week, and you stay clean." },
      { name: "Run ads on it", note: "Keep your own name out of it.", cash, odds: proof, win: 1.5, lose: -0.4, won: "The ads stick.", lost: "The ads look cheap once the story fades." },
    ];
  const base = surpriseSilence(),
    options = kind === "crash"
      ? [
          { name: "Suspend your campaign", note: "Fly to Washington to work on a rescue.", ap: "all", odds: 0.5, win: 1.8, lose: -1.1, won: "A deal passes, and you look like a president.", lost: "Talks stall, and it looks like a stunt." },
          { name: "Release a rescue plan", note: "Show voters you’re ready.", ap: 1, odds: 1, win: 0.6, won: "Experts call it serious." },
          ours
            ? { name: "Break with the president", note: "Blame your own party’s White House.", odds: 0.5, win: 1.5, lose: -0.9, leave: true, won: "Voters believe you’re different.", lost: "It looks like you’re abandoning ship." }
            : { name: "Blame the White House", note: "Tie your opponent to the crash.", odds: 0.6, win: 1.1, lose: -0.8, won: "The charge sticks.", lost: "Voters wanted answers, not blame." },
        ]
      : [
          { name: "Call for unity", note: "Back the troops and the diplomats.", odds: 1, win: 0.3, won: "You look steady." },
          { name: "Suspend your campaign", note: "Clear your schedule for briefings.", ap: "all", odds: 0.6, win: 1.5, lose: -0.9, won: "You look ready for the job.", lost: "Your opponent has the swing states alone all week." },
          { name: "Attack the response", note: "Say the White House let it happen.", odds: 0.45, win: 1.6, lose: -1.4, leave: true, won: "Events prove you right.", lost: "Allies say you put politics first." },
        ];
  return options.map((x) => ({ ...x, win: x.win + base, lose: x.lose == null ? undefined : x.lose + base }));
}
const surpriseNeeds = (x) => (x.ap === "all" ? 2 : x.ap || 0);
const canAnswer = (x) => surpriseOpen() && g.ap >= surpriseNeeds(x) && g.cash >= (x.cash || 0);

// The officials with the least trust in you go first.
function surpriseLeavers() {
  const backers = g.offices.flat().filter((x) => x.backing && !x.you);
  return backers.sort((a, b) => (a.contact || 0) - (b.contact || 0) || endorsementGain(b) - endorsementGain(a)).slice(0, Math.min(surpriseRules.leave, Math.ceil(backers.length / 3)));
}
function loseBacker(x) {
  x.backing = false;
  x.walked = true;
  // Support won in the primaries counts half in the fall.
  g.boost[x.code] = (g.boost[x.code] || 0) - endorsementGain(x) * (x.carried ? 0.5 : 1);
  const at = commitments().findIndex((d) => d.name === x.name && d.code === x.code && !d.broken);
  // They walked, so you no longer owe them anything.
  if (at >= 0) {
    commitments().splice(at, 1);
    g.dealAttack = null;
  }
}
function answerSurprise(i) {
  const x = surpriseOpen() && surpriseOptions()[i];
  if (!x || !canAnswer(x)) return;
  const worked = Math.random() < x.odds;
  clearToast(true);
  g.ap = x.ap === "all" ? 0 : g.ap - surpriseNeeds(x);
  g.cash -= x.cash || 0;
  g.surprise.effect = surpriseSoft(worked ? x.win : x.lose);
  const gone = !worked && x.leave ? surpriseLeavers() : [];
  gone.forEach(loseBacker);
  g.surprise.answer = { name: x.name, worked, text: worked ? x.won : x.lost, gone: gone.map((o) => `${o.name} (${o.code})`) };
  g.clips.unshift([dates[g.t], "Campaign wire", `${x.name}: ${g.surprise.answer.text}`]);
  if (gone.length) g.clips.unshift([dates[g.t], "Campaign wire", `${g.surprise.answer.gone.join(", ")} ${gone.length > 1 ? "withdraw" : "withdraws"} support`]);
  g.history.push(`${g.year} · October surprise · ${g.surprise.headline} · ${x.name} · ${surprisePoints(g.surprise.effect)}`);
  render();
  surpriseDesk();
}
// Ending the turn without an answer is an answer.
function closeSurprise() {
  if (!g.surprise || g.surprise.answer || g.t < g.surprise.turn) return;
  g.surprise.answer = { name: "Said nothing", worked: null, text: "You never responded.", gone: [] };
  g.history.push(`${g.year} · October surprise · ${g.surprise.headline} · No response · ${surprisePoints(g.surprise.effect)}`);
}
const surprisePoints = (x) => (Math.abs(x) < 0.05 ? "0 points" : `${plusMinus(x, 1)} point${Math.abs(x).toFixed(1) === "1.0" ? "" : "s"}`);

function surpriseAlert() {
  if (!surpriseOpen()) return "";
  return `<section class="coach surpriseBar"><div><small>October surprise</small><h2>${g.surprise.headline}</h2><p>${surprisePoints(g.surprise.effect)} nationally if you say nothing.</p></div><div class=coachActs>${button("Choose a response →", "surpriseDesk()")}</div></section>`;
}
function surpriseDesk() {
  const x = g.surprise;
  if (!x) return;
  const head = (sub) => photoBanner("debate", "October surprise", x.headline, sub);
  if (x.answer)
    return modal(
      "October surprise",
      `${head(x.answer.name)}<h2>${x.answer.text}</h2><p><b>${surprisePoints(x.effect)}</b> nationally through Election Day.</p>${x.answer.gone.length ? `<p class=bad>${x.answer.gone.join(", ")} no longer ${x.answer.gone.length > 1 ? "back" : "backs"} you.</p>` : ""}<div class=tools>${button("Back to the campaign →", "dialog.close()").replace("<button", "<button class=gold")}</div>`,
    );
  const leavers = surpriseLeavers().length,
    line = (odds, points) => `<p class=${points < 0 ? "bad" : "good"}>${odds === 1 ? "Certain" : `${Math.round(odds * 100)}% chance`}: ${surprisePoints(surpriseSoft(points))}</p>`;
  modal(
    "October surprise",
    `${head(`${surprisePoints(x.effect)} nationally if you say nothing`)}<p>You get one response, and it lasts through Election Day. ${g.ap} action${g.ap === 1 ? "" : "s"} left · ${money(g.cash)}.${x.kind === "you" && g.staff.includes(2) ? " Your communications director has already cut the damage by a quarter." : ""}</p>
 <div class=venues>${surpriseOptions()
   .map((o, i) => `<div class=venue><b>${o.name}</b><p>${o.note}</p>${line(o.odds, o.win)}${o.odds < 1 ? line(1 - o.odds, o.lose) : ""}${o.leave && leavers ? `<p>If it fails, ${leavers} ${leavers > 1 ? "officials" : "official"} who backed you will leave</p>` : ""}<p>Costs ${[o.ap === "all" ? "every action you have left, at least 2" : o.ap ? "1 action" : "", o.cash ? money(o.cash) : ""].filter(Boolean).join(" and ") || "nothing"}</p>${button("Choose this", `answerSurprise(${i})`, !canAnswer(o)).replace("<button", `<button aria-label="${o.name}"`)}</div>`)
   .join("")}</div>`,
  );
}
