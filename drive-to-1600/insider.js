// Party insiders in 2027: spend influence on the primary calendar, the convention city and the debate rules.
// g.insider is missing from older saves, historical challenges and career starts, which use the standard rules.
const insiderRules = {
  perPoint: 2, // Committee votes each influence point brings
  cash: 60, // Raised per unspent point, before inflation
  host: 0.015, // November support in the convention's state
  hostCash: 1500, // Raised in a city with big donors, before inflation
  strictFloor: 0.15, // National support needed for a strict debate stage
  outsider: -2, // Debate score change under members-only rules
};
// Influence by résumé, in the order of `resumes`.
const insiderReach = [8, 8, 4, 4, 6, 5, 7, 10, 5, 3, 2];
// Résumés that never held a party's nomination or worked for its administration.
const partyOutsiders = [2, 9, newcomer];
// Each option starts with some committee votes. The first is the standard one. For the first primary and the
// convention city, it is what the party really decided.
const earlyOrders = [
  ["South Carolina first", "SC", 8, "Any voter can take part."],
  ["New Hampshire first", "NH", 5, "Independents can vote, and the state is small enough to meet voters in person."],
  ["Nevada first", "NV", 4, "Only registered Democrats vote."],
  ["Michigan first", "MI", 3, "A big, expensive state where any voter can take part."],
  ["Iowa returns to the front", "IA", 2, "Iowa leaves Super Tuesday. New Mexico and Michigan share a date."],
];
const sweepStarts = [
  ["Keep winner-take-all in late March", 7, 8, "Early states split their delegates."],
  ["Start winner-take-all on Super Tuesday", 5, 4, "A majority in a big state takes everything sooner. Good for a leader, brutal if you trail."],
  ["Delay winner-take-all to late April", 10, 4, "More states split their delegates, so a trailing campaign can hang on."],
];
const hostCities = [
  [
    ["Philadelphia", "PA", 8],
    ["Boston", "MA", 5, true],
    ["Denver", "CO", 5, true],
    ["Atlanta", "GA", 3],
    ["Chicago", "IL", 3, true],
  ],
  [
    ["Houston", "TX", 8, true],
    ["Nashville", "TN", 5, true],
    ["Miami", "FL", 5],
  ],
];
const debateRules = [
  ["Standard rules", 8, "Primary debates work as usual."],
  ["Open stage", 4, "Every candidate gets in. Your primary debate scores count 25% less, good or bad."],
  ["Strict limits", 4, "Your primary debate scores count 25% more, good or bad. Below 15% national support, you miss the debate and lose 2 momentum."],
  ["Party members only", 3, ""],
];
const isOutsider = () => partyOutsiders.includes(g.launchPlan?.resume);
const insiderOpen = () => !!g.insider && !g.insider.done;

function insiderPoints() {
  const base = insiderReach[g.launchPlan?.resume] ?? 5,
    standing = [2, 0, -2][g.standing ?? 1];
  return clamp(Math.round(base + standing + (skill(7) - 1)) + (g.midterm?.own?.influence || 0), 1, 12);
}
function beginInsider() {
  if (g.scenario || g.stage || g.insider) return false;
  g.insider = { done: false, points: insiderPoints(), spent: {} };
  return true;
}
// The votes on this campaign's agenda. Worlds with their own calendar skip the first one.
function insiderVotes() {
  const list = [];
  if (g.calendar === 2028)
    list.push(
      g.p
        ? {
            id: "calendar",
            title: "Winner-take-all start",
            note: "Iowa, New Hampshire, Nevada and South Carolina are locked in as the early states. The date when a majority can take a whole state is open.",
            options: sweepStarts.map(([name, , votes, note]) => ({ name, votes, note })),
          }
        : {
            id: "calendar",
            title: "First primary",
            real: true,
            note: "Winning the first state builds momentum for the next one.",
            options: earlyOrders.map(([name, code, votes, note]) => ({
              name,
              votes,
              note: `${note} ${fmt(states[codes.indexOf(code)].del)} delegates.${states[g.origin]?.code === code ? " Your home state." : ""}`,
            })),
          },
    );
  list.push(
    {
      id: "city",
      title: "Convention city",
      real: true,
      note: "The host state sees you accept the nomination, if you win it.",
      options: hostCities[g.p].map(([name, code, votes, donors]) => ({
        name: `${name}, ${code}`,
        votes,
        note: `+${insiderRules.host * 100} points in ${states[codes.indexOf(code)].name} in November${donors ? ` and ${money(scaleCash(insiderRules.hostCash))} from local donors` : ""}.`,
      })),
    },
    {
      id: "debates",
      title: "Debate rules",
      note: "Who gets on the primary debate stage?",
      options: debateRules.map(([name, votes, note], i) => ({
        name,
        votes,
        note:
          i < 3
            ? note
            : isOutsider()
              ? `Candidates must be longtime party members. You qualify, but rivals question it: ${insiderRules.outsider} on your primary debate scores.`.replace("-", "−")
              : "Candidates must be longtime party members. Entrepreneurs in the race lose 10% of their strength.",
      })),
    },
  );
  return list;
}
const insiderSpent = () => Object.values(g.insider.spent).reduce((n, x) => n + sum(x, (v) => v || 0), 0);
const insiderLeft = () => g.insider.points - insiderSpent();
function insiderChances(vote) {
  const mine = g.insider.spent[vote.id] || [],
    votes = vote.options.map((o, i) => o.votes + (mine[i] || 0) * insiderRules.perPoint),
    total = sum(votes, (x) => x);
  return votes.map((x) => x / total);
}
function lobby(id, i, change) {
  if (!insiderOpen()) return;
  const vote = insiderVotes().find((v) => v.id === id),
    mine = (g.insider.spent[id] ??= vote.options.map(() => 0));
  if (!vote.options[i] || mine[i] + change < 0 || (change > 0 && insiderLeft() < change)) return;
  mine[i] += change;
  const focused = document.activeElement?.id;
  render();
  if (focused) document.getElementById?.(focused)?.focus({ preventScroll: true });
}
function insiderPage() {
  const left = insiderLeft(),
    resume = g.launchPlan ? heldTitle(resumes[g.launchPlan.resume][0]).replace(/^[A-TV-Z]/, (x) => x.toLowerCase()) : "candidate",
    sway = g.insider.points >= 8 ? "Party leaders take your calls." : g.insider.points >= 5 ? "You have a seat at the table." : "You’re new to this room, so your sway is limited.";
  $("main").innerHTML = `<section class="insider rulesVote"><div class=hero><div class=label>Spring ${g.year - 1} · ${g.partyLabel} National Committee</div><h1>Party insiders</h1></div>
 <article class=pad><p>The party is about to vote on the rules for ${g.year}. ${sway}${g.midterm?.own?.influence ? ` Your ${midtermYear()} race ${g.midterm.own.influence > 0 ? "added" : "cost you"} ${Math.abs(g.midterm.own.influence)} influence.` : ""} Your background as ${/^[aeio]/.test(resume) ? "an" : "a"} ${resume}, your standing and your Connections skill decide how much influence you have. Each point adds ${insiderRules.perPoint} committee votes, and every vote can still go against you. Unspent points raise ${money(scaleCash(insiderRules.cash))} each.</p></article>
 <div class=insiderBar><div aria-live=polite><small>Influence left</small><b>${left} of ${g.insider.points}</b></div><button class=gold onclick="holdVotes()">Hold the votes →</button></div>
 <div class=voteCols>${insiderVotes()
   .map((vote) => {
     const chances = insiderChances(vote),
       mine = g.insider.spent[vote.id] || [];
     return `<article class=pad><h2>${vote.title}</h2><p>${vote.note}</p><div class=lobbyList>${vote.options
       .map(
         (o, i) =>
           `<div class="lobby${mine[i] ? " backed" : ""}"><div><b>${o.name}${!i && vote.real && g.realStart ? " <em>Real decision</em>" : ""}</b><p>${o.note}</p></div><div class=lobbyVote><strong>${Math.round(chances[i] * 100)}%</strong><span class=lobbyButtons><button id="less-${vote.id}-${i}" aria-label="Remove a point from ${o.name}" onclick="lobby('${vote.id}',${i},-1)" ${mine[i] ? "" : "disabled"}>−</button><span>${mine[i] || 0}</span><button id="more-${vote.id}-${i}" aria-label="Add a point to ${o.name}" onclick="lobby('${vote.id}',${i},1)" ${left ? "" : "disabled"}>+</button></span></div></div>`,
       )
       .join("")}</div></article>`;
   })
   .join("")}</div></section>`;
}
function holdVotes() {
  if (!insiderOpen()) return;
  const left = insiderLeft(),
    raised = scaleCash(insiderRules.cash) * left;
  g.insider.results = insiderVotes().map((vote) => {
    let draw = Math.random();
    const chances = insiderChances(vote),
      mine = g.insider.spent[vote.id] || [];
    let pick = chances.findIndex((c) => (draw -= c) < 0);
    if (pick < 0) pick = 0;
    return { id: vote.id, title: vote.title, pick, name: vote.options[pick].name, note: vote.options[pick].note, backed: mine[pick] > 0, tried: mine.some((x) => x > 0) };
  });
  g.insider.raised = raised;
  g.insider.done = true;
  g.cash += raised;
  applyInsider();
  g.history.push(`${g.year - 1} · Party rules · ${g.insider.results.map((r) => r.name).join(" · ")}`);
  g.clips.unshift(["Spring " + (g.year - 1), "Party committee", g.insider.results.map((r) => r.title + ": " + r.name).join(" · ")]);
  render();
  window.scrollTo(0, 0);
  insiderResults(true);
}
const insiderPick = (id) => g.insider?.results?.find((r) => r.id === id)?.pick;
function applyInsider() {
  const calendar = insiderPick("calendar");
  if (calendar && g.p) g.sweepTurn = sweepStarts[calendar][1];
  else if (calendar) {
    const code = earlyOrders[calendar][1],
      later = calendarPlan().rounds.slice(6).map((l) => l.filter((x) => x !== code)),
      early = calendarPlan().rounds.slice(0, 6).flat().filter((x) => x !== code);
    // Six early dates. Iowa makes seven states, so two of them share one.
    const slots = [[code], ...early.map((x) => [x])];
    if (slots.length > 6) slots.splice(4, 2, [...slots[4], ...slots[5]]);
    g.contests = [...slots, ...later];
    setCalendar();
  }
  if (insiderPick("debates") === 3)
    g.people.forEach((p) => {
      if (p.job === "Entrepreneur") p.power *= 0.9;
    });
}
function insiderResults(first = false) {
  if (!g.insider?.results) return;
  modal(
    first ? "The votes are in" : "Party rules",
    `${g.insider.results
      .map(
        (r) =>
          `<div class="lobby${r.backed ? " backed" : ""}"><div><small>${r.title}</small><b>${r.name}</b><p>${r.note}</p></div><strong>${r.backed ? "✓ You won" : r.tried ? "You lost" : "Stayed out"}</strong></div>`,
      )
      .join("")}${g.insider.raised ? `<p>Your unspent influence raised ${money(g.insider.raised)}.</p>` : ""}<div class=launch><button class=gold onclick="dialog.close()">${first ? "Start your run →" : "Close"}</button></div>`,
  );
  if (first)
    dialog.onclose = () => {
      dialog.onclose = null;
      if (g.opening) beginRunup();
    };
}
// How the debate rules change a primary debate score.
function insiderDebateScore(score) {
  const rule = general() ? 0 : insiderPick("debates");
  if (rule === 1) return Math.round(score * 0.75);
  if (rule === 2) return Math.round(score * 1.25);
  return rule === 3 && isOutsider() ? score + insiderRules.outsider : score;
}
const missesDebate = () => !general() && insiderPick("debates") === 2 && (nationwide()?.q ?? 1) < insiderRules.strictFloor;
function skipDebate() {
  g.m -= 2;
  g.clips.unshift([dates[g.t], "Debate desk", `${g.name} misses the debate stage with ${pct(nationwide().q)} national support`]);
  g.history.push(`${g.year} · ${dates[g.t]} · Missed the debate stage · −2 momentum`);
}
const hostCity = () => hostCities[g.p][insiderPick("city")];
// Applied when the player wins the nomination.
function conventionHost() {
  const host = hostCity();
  if (!host) return;
  g.boost[host[1]] = (g.boost[host[1]] || 0) + insiderRules.host;
  if (host[3]) g.cash += scaleCash(insiderRules.hostCash);
}
