// Rivals who plan ahead, answer your moves and go after the front-runner.
// g.rivals is missing from older saves and historical challenges, which keep the simpler rivals.
// g.rivals = { base: your local support by state when the turn began, attack: the ads running against you, fall: the opponent's next states }
// Each rule lists one value per difficulty, from Political Fantasy to Real world.
const rivalRules = {
  aim: [0, 0.3, 0.7, 0.85, 1, 1], // Chance a rival picks the best state rather than any state
  push: [0.24, 0.3, 0.46, 0.48, 0.52, 0.56], // Weight a visit or ad blitz adds in that state
  attack: [0, 0.1, 0.3, 0.45, 0.6, 0.75], // Chance per turn that someone attacks you while you lead
  hit: [0, 0.6, 1, 1.3, 1.5, 1.8], // Points those ads cost you that turn
  answer: [0, 0.1, 0.2, 0.25, 0.3, 0.4], // Share of your new local support a rival cancels
  answers: [0, 1, 1, 2, 2, 3], // States answered per turn
  surge: [0, 0.01, 0.02, 0.025, 0.03, 0.035], // Lift for the rival who wins the most delegates
  notice: 0.015, // New support in a state that gets a rival's attention
  cap: 0.02, // Most support one answer can cancel
  reply: 0.75, // Share of an attack you undo by answering it
  fall: 0.25, // The fall opponent already buys ads every turn, so attacks and answers are smaller
  friend: 3, // Rapport that keeps a rival from attacking you
  cost: { ads: 600, ground: 250, attack: 400, late: 300 },
  raise: 900,
  blitz: [0.024, 0.018, 0.014], // What the fall opponent's ads cost you in each planned state
  seen: 0.6, // Share that lands on harder levels, where the ads go straight to the states you need
};
const opponentBlitz = (i) => rivalRules.blitz[i] * (g.rivals?.fall && (g.challenge ?? 2) >= 3 ? rivalRules.seen : 1) * fallShield();
const rivalStyles = {
  "Retail campaigner": { ground: 1.4, raise: 0.7, small: true, good: "Rallies work 40% better", bad: "Raises 30% less money" },
  "Party elder": { steady: true, late: 0, good: "Never loses ground between votes", bad: "Never answers your spending" },
  Firebrand: { attack: 1.4, sting: 0.96, good: "Attacks hit 40% harder", bad: "Loses 4% of their support with each attack" },
  "Wonky reformer": { debate: -2, ads: 0.7, small: true, good: "Strong debater: −2 to your score", bad: "TV ads are 30% weaker" },
  Dealmaker: { raise: 1.5, debate: 1, good: "Raises 50% more money", bad: "Weak debater: +1 to your score" },
  Pragmatist: { late: 1.5, attack: 0, good: "Answers your spending 50% harder", bad: "Never runs attack ads" },
};
const rivalsOpen = () => !!g.rivals && !g.done;
const rivalLevel = (rule) => rivalRules[rule][g.challenge ?? 2];
const rivalStyle = (p) => rivalStyles[p?.character] || {};
const rivalCost = (play) => scaleCash(rivalRules.cost[play]);

// Extra weight a rival has in the state they are working this turn.
function rivalPush(p, code) {
  if (p.target !== code) return 0;
  if (!g.rivals) return 0.24;
  return rivalLevel("push") * (rivalStyle(p)[p.play] ?? 1);
}
const rivalDebate = (p) => (g.rivals && p && rivalStyle(p).debate) || 0;
// Attack ads running against you this turn, in points.
const rivalSupport = () => {
  const a = g.rivals?.attack;
  return a ? (-a.hit * (a.answered ? 1 - rivalRules.reply : 1)) / 100 : 0;
};

// Your local support in each state, weighted by population.
function localSupport() {
  return Object.fromEntries(
    states.map((s) => {
      const people = sum(s.cs, (c) => c.n);
      return [s.code, +((g.boost[s.code] || 0) + sum(s.cs, (c) => c.n * (g.boost[c.id] || 0)) / people).toFixed(5)];
    }),
  );
}
// Before votes are counted, rivals answer you where you gained most this turn.
function rivalAnswers() {
  if (!g.rivals?.base || !rivalLevel("answers") || (general() && (g.challenge ?? 2) < 3)) return "";
  const now = localSupport(),
    gained = (s) => now[s.code] - (g.rivals.base[s.code] || 0),
    list = (general() ? states : states.filter((s) => rounds[g.t].includes(s.code)))
      .filter((s) => gained(s) >= rivalRules.notice)
      .sort((a, b) => gained(b) * b.ev - gained(a) * a.ev)
      .slice(0, general() ? 1 : rivalLevel("answers"));
  const notes = [];
  for (const s of list) {
    let who = g.rival, strength = rivalRules.fall;
    if (!general()) {
      const v = poll(s).v,
        p = g.people
          .map((x, i) => ({ x, v: v[i + 1] }))
          .filter(({ x }) => x.active && (rivalStyle(x).late ?? 1) && x.warChest >= rivalCost("late"))
          .sort((a, b) => b.v - a.v)[0]?.x;
      if (!p) continue;
      p.warChest -= rivalCost("late");
      who = p.name;
      strength = rivalStyle(p).late ?? 1;
    }
    const lost = Math.min(rivalRules.cap, gained(s) * rivalLevel("answer") * strength);
    g.boost[s.code] = (g.boost[s.code] || 0) - lost;
    notes.push(`${who} answers you in ${s.name}, −${(lost * 100).toFixed(1)} points`);
  }
  return notes.length ? notes.join(". ") + "." : "";
}

// 0 for you, or 1 and up for a rival. Delegates decide once people have voted.
function frontRunner() {
  const a = totals();
  if (sum(a, (x) => x)) return leaderIndex(a);
  const next = (rounds.slice(g.t).find((r) => r.length) || []).slice(0, 4).map((c) => poll(states[codes.indexOf(c)]));
  return next.length ? leaderIndex(next[0].v.map((_, i) => sum(next, (r) => r.v[i] / r.n))) : -1;
}
// How much a rival wants a state: delegates count more when the race there is close.
function rivalWants(p, s, votes, taken) {
  const i = g.people.indexOf(p) + 1,
    total = sum(votes, (x) => x),
    best = Math.max(...votes.filter((_, j) => j !== i)),
    gap = Math.abs(votes[i] - best) / total;
  return s.del ** (rivalStyle(p).small ? 0.4 : 0.8) * Math.exp(-6 * gap) * (p.home === s.code ? 1.5 : 1) * 0.7 ** (taken[s.code] || 0);
}
// Called once the votes are in and g.t still names the turn that just ended.
function planRivals(next) {
  const active = g.people.filter((p) => p.active),
    list = next.map((code) => states[codes.indexOf(code)]),
    reads = new Map(list.map((s) => [s, poll(s).v])),
    taken = {},
    leader = frontRunner(),
    target = leader > 0 ? g.people[leader - 1] : null,
    stories = [];
  g.rivals.attack = null;
  // One rival at a time goes after whoever is ahead.
  const foes = active.filter(
      (p) => p !== target && (rivalStyle(p).attack ?? 1) && p.warChest >= rivalCost("attack") && (leader !== 0 || p.relation < rivalRules.friend),
    ),
    foe = leader >= 0 && Math.random() < rivalLevel("attack")
      ? foes.sort((a, b) => b.power * (rivalStyle(b).attack ?? 1) - a.power * (rivalStyle(a).attack ?? 1))[0]
      : null;
  for (const p of active) {
    const style = rivalStyle(p);
    delete p.target;
    delete p.play;
    const drift = 0.95 + Math.random() * 0.1;
    p.power *= style.steady ? Math.max(1, drift) : drift;
    if (!p.exposed && Math.random() < (100 - p.trust) / 600) {
      p.exposed = true;
      p.trust = Math.max(0, p.trust - 12);
      p.power *= 0.91;
      stories.push(p.name + " faces questions about " + p.risk);
      continue;
    }
    if (p === foe) {
      p.play = "attack";
      p.warChest -= rivalCost("attack");
      p.power *= style.sting ?? 1;
      if (target) target.power *= 1 - rivalLevel("hit") * 0.03;
      else g.rivals.attack = { by: p.name, hit: +(rivalLevel("hit") * (style.attack ?? 1)).toFixed(1), answered: false };
      stories.push(`${p.name} launches attack ads against ${target ? target.name : g.name}`);
      continue;
    }
    const play = p.warChest >= rivalCost("ads") && !style.small ? "ads" : "ground";
    if (p.warChest < rivalCost(play)) {
      p.play = "raise";
      p.warChest += Math.round(scaleCash(rivalRules.raise) * (style.raise ?? 1));
      p.power *= 0.98;
      stories.push(p.name + " leaves the trail to raise funds");
      continue;
    }
    const pick = Math.random() < rivalLevel("aim")
      ? list.reduce((a, b) => (rivalWants(p, b, reads.get(b), taken) > rivalWants(p, a, reads.get(a), taken) ? b : a))
      : list[Math.floor(Math.random() * list.length)];
    p.play = play;
    p.target = pick.code;
    p.warChest -= rivalCost(play);
    taken[pick.code] = (taken[pick.code] || 0) + 1;
    stories.push(`${p.name} ${play === "ads" ? "buys TV time" : "holds rallies"} in ${pick.name}`);
  }
  for (const story of stories.slice(-2)) g.clips.unshift([dates[g.t], "Trail report", story]);
  g.rivals.base = localSupport();
}
// The rival who won the most delegates this turn gains ground.
function rivalSurge(before, after) {
  const won = after.map((x, i) => x - before[i]),
    top = leaderIndex(won);
  if (top > 0 && won[top] > 0 && g.people[top - 1].active) g.people[top - 1].power *= 1 + rivalLevel("surge");
}
// In the fall, the opponent picks next turn's states early enough for you to see them.
function planOpponent(count) {
  g.rivals.fall = closestStates(count).map((s) => s.code);
  g.rivals.attack = (g.challenge ?? 2) >= 3 && Math.random() < rivalLevel("attack") ? { by: g.rival, hit: +(rivalLevel("hit") * rivalRules.fall).toFixed(1), answered: false } : null;
  g.rivals.base = localSupport();
}
function answerRivalAds() {
  const a = g.rivals?.attack;
  if (!a || a.answered || !g.ap || g.done || g.watch) return;
  g.ap--;
  a.answered = true;
  const p = g.people.find((x) => x.name === a.by);
  if (p && !general()) {
    p.power *= 0.97;
    p.countered = (p.countered || 0) + 1;
    p.relation -= 1;
  }
  if (typeof lastActionUndo !== "undefined") lastActionUndo = null;
  dialog.close();
  render();
  showToast(`You answer ${a.by} · ${plusMinus(a.hit * rivalRules.reply, 1)} points back${p && !general() ? " · Rapport −1" : ""}`);
}
const attackLine = (a) =>
  a.answered
    ? `You answered. The ads now cost you ${(a.hit * (1 - rivalRules.reply)).toFixed(1)} points until this turn ends.`
    : `The ads cost you ${a.hit.toFixed(1)} points everywhere until this turn ends. Answering wins back ${Math.round(rivalRules.reply * 100)}%.`;
const answerButton = () => button(`Answer the attack · 1 action${general() ? "" : " · −1 rapport"}`, "answerRivalAds()", !g.ap);
function rivalAlert() {
  const a = rivalsOpen() && !g.watch && !g.convention ? g.rivals.attack : null;
  if (!a || a.answered) return "";
  return `<section class="coach surpriseBar"><div><small>Under attack</small><h2>${a.by} is running ads against you</h2><p>${attackLine(a)}</p></div><div class=coachActs>${answerButton()}${button("Rival watch →", "rivalDesk()").replace("<button", "<button class=link")}</div></section>`;
}
function rivalPlan(p) {
  const place = states[codes.indexOf(p.target)]?.name;
  return {
    ads: `TV ads in ${place}`,
    ground: `Rallies in ${place}`,
    raise: "Off the trail, raising money",
    attack: g.rivals.attack?.by === p.name ? "Running attack ads against you" : "Running attack ads against the front-runner",
  }[p.play] || (p.target ? "Campaigning in " + place : "No plans announced");
}
function rivalDesk() {
  if (!rivalsOpen()) return;
  const a = g.rivals.attack,
    level = g.challenge ?? 2,
    lead = general() ? -1 : frontRunner(),
    dels = totals();
  const alert = a ? `<div class="bloc tier0"><div><b>${a.by} is attacking you</b></div><p>${attackLine(a)}</p>${a.answered ? "" : answerButton()}</div>` : "";
  if (general()) {
    const names = (g.rivals.fall || []).map((c) => states[codes.indexOf(c)].name);
    return modal(
      "Rival watch",
      `<div class=invitation><small>General election · ${levels[level]}</small><h2>${names.length ? `${g.rival} is heading to ${names.join(", ")}` : `${g.rival} hasn’t set a schedule yet`}</h2><p>${names.length ? "Ads there will cost you up to ${(opponentBlitz(0) * 100).toFixed(1)} points when this turn ends." : "Check back next turn."}</p></div>${alert}<p>${level >= 3 ? `${g.rival} also spends in the state where you gain the most each turn, canceling about ${Math.round(rivalLevel("answer") * rivalRules.fall * 100)}% of it.` : "On harder levels, your opponent also answers your own spending."}</p>${button("Results & map →", "dialog.close()")}`,
    );
  }
  const list = g.people.map((p, i) => ({ p, i })).filter(({ p }) => p.active).sort((x, y) => dels[y.i + 1] - dels[x.i + 1] || y.p.power - x.p.power);
  modal(
    "Rival watch",
    `<div class=invitation><small>${list.length} rival${list.length === 1 ? "" : "s"} · ${levels[level]}</small><h2>${lead === 0 ? "You’re the front-runner, so expect attacks" : lead > 0 ? `${g.people[lead - 1].name} is the front-runner` : "No front-runner yet"}</h2><p>Rivals choose their next stop before you move. They work harder in close states, and attack whoever leads.</p></div>${alert}
 <div class=venues>${list
   .map(({ p, i }) => {
     const style = rivalStyle(p);
     return `<div class=venue><b>${p.name}</b><p>${p.job} · ${p.home}${lead === i + 1 ? " · Leading" : ""}</p><p>${fmt(dels[i + 1])} delegates · ${pay(p.warChest)}</p><p><b>This turn:</b> ${rivalPlan(p)}</p>${style.good ? `<p class=bad>Strength: ${style.good}</p><p class=good>Weakness: ${style.bad}</p>` : ""}<p>Rapport ${p.relation}${p.countered ? " · Attacks you answered: " + p.countered : ""}</p></div>`;
   })
   .join("")}</div><p>${rivalLevel("answers") ? `If you gain ${(rivalRules.notice * 100).toFixed(1)} points or more in a state voting this turn, a rival may spend there and cancel about ${Math.round(rivalLevel("answer") * 100)}% of it, up to ${rivalRules.cap * 100} points.` : "At this level, rivals don’t answer your spending."} Rapport of ${rivalRules.friend} or more keeps a rival from attacking you.</p>${button("Build rapport →", "profiles(0)")}`,
  );
}
