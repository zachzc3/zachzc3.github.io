// Senior staff: people with a strength, a drawback and a salary. g.team is missing until the first hire.
// The campaign manager, pollster and communications director are separate one-time hires in g.staff.
const teamRules = {
  fee: 150, // Signing cost, before inflation
  salary: 80, // Paid every turn, before inflation
  maxLiaisons: 2,
  reach: 0.009, // Support a liaison adds where their voters are most common
  cost: 0.006, // Support lost where they are least common
};
const teamJobs = {
  press: {
    title: "Press secretary",
    note: "Speaks for you every day.",
    people: [
      { style: "Steady hand", plus: "Bad news is 6 points less likely each turn", minus: "Interviews earn 1 less momentum", news: -0.06, interview: -1 },
      { style: "Attack dog", plus: "Interviews earn 1 more momentum", minus: "Bad news is 6 points more likely each turn", news: 0.06, interview: 1 },
    ],
  },
  political: {
    title: "Political director",
    note: "Runs your relationships and your ground game.",
    people: [
      { style: "Party insider", plus: "Meetings with elected officials build 1 more trust", minus: "−0.4 points in primaries, because activists distrust insiders", trust: 1, primary: -0.004 },
      { style: "Grassroots organizer", plus: "Field offices mobilize 3% more voters", minus: "Donor calls, dinners, galas and PAC receptions raise 15% less", field: 0.03, donors: 0.85 },
    ],
  },
};
// Voter groups: county measure, national average and typical spread, weighted by votes.
const liaisonGroups = [
  ["Rural voters", "u", 0.664, -0.171],
  ["City voters", "u", 0.664, 0.171],
  ["Faith communities", "faith", 0.394, 0.092],
  ["Seniors", "senior", 0.16, 0.042],
  ["Working-class voters", "income", 66.6, -18.1],
  ["College graduates", "education", 0.326, 0.113],
];
const teamPerson = (job) => (g?.team?.[job] == null ? null : teamJobs[job].people[g.team[job]]);
const teamLiaisons = () => g?.team?.liaisons || [];
const teamSize = () => (teamPerson("press") ? 1 : 0) + (teamPerson("political") ? 1 : 0) + teamLiaisons().length;
const teamFee = () => scaleCash(teamRules.fee);
// Pay grows after the nomination, as campaign income does.
const teamSalary = () => genCash(teamRules.salary, 4);
const teamBonus = (key, fallback = 0) => teamPerson("press")?.[key] ?? teamPerson("political")?.[key] ?? fallback;
// The same person keeps the same name for the whole race.
const teamName = (job, i) => officialName(2600 + (job === "press" ? 0 : job === "political" ? 20 : 40) + i * 3);

// Support a liaison adds in one county.
function liaisonEffect(k, c) {
  const [, key, average, spread] = liaisonGroups[k],
    x = clamp((c.demo[key] - average) / spread, -1, 1);
  return x * (x > 0 ? teamRules.reach : teamRules.cost);
}
function teamSupport(c, gen) {
  if (!g.team) return 0;
  let total = gen ? 0 : teamBonus("primary");
  for (const k of teamLiaisons()) total += liaisonEffect(k, c);
  return total;
}
const liaisonAverage = (k, list) => sum(list, (c) => c.n * liaisonEffect(k, c)) / sum(list, (c) => c.n);
// Average effects by liaison: the nation, then every state.
let liaisonMap = null;
function liaisonStates(k) {
  const key = g.worldSeed + "-" + (g.world || 0);
  if (liaisonMap?.key !== key) liaisonMap = { key, rows: [] };
  return (liaisonMap.rows[k] ??= {
    nation: liaisonAverage(k, counties),
    list: states.map((s) => ({ s, x: liaisonAverage(k, s.cs) })).sort((a, b) => b.x - a.x),
  });
}
const canHire = () => !g.done && !g.watch && !g.gov;
function hireTeam(job, i) {
  const fee = teamFee();
  if (!canHire() || !g.ap || g.cash < fee) return;
  if (job === "liaison") {
    if (!liaisonGroups[i] || teamLiaisons().includes(i) || teamLiaisons().length >= teamRules.maxLiaisons) return;
  } else if (!teamJobs[job]?.people[i] || teamPerson(job)) return;
  clearToast(true);
  lastActionUndo = null;
  g.ap--;
  g.cash -= fee;
  g.team ??= { liaisons: [] };
  if (job === "liaison") g.team.liaisons.push(i);
  else g.team[job] = i;
  const title = job === "liaison" ? "liaison to " + liaisonGroups[i][0].toLowerCase() : teamJobs[job].title.toLowerCase();
  g.clips.unshift([runupOpen() ? runupWhen() : dates[g.t], "Campaign wire", `${g.name} hires ${teamName(job, i)} as ${title}`]);
  teamChanged();
  staffDesk();
}
function fireTeam(job, i) {
  if (!canHire()) return;
  if (job === "liaison" ? !teamLiaisons().includes(i) : g.team?.[job] !== i) return;
  clearToast(true);
  lastActionUndo = null;
  leaveTeam(job, i);
  g.m--;
  g.clips.unshift([runupOpen() ? runupWhen() : dates[g.t], "Campaign wire", `${teamName(job, i)} leaves the ${g.name} campaign`]);
  teamChanged();
  staffDesk();
}
function leaveTeam(job, i) {
  if (job === "liaison") g.team.liaisons = teamLiaisons().filter((k) => k !== i);
  else delete g.team[job];
}
function teamChanged() {
  // Electability compares nominees using your current support.
  g.matchups = null;
  render();
}
// Called at the end of each turn, after income arrives. Returns a line for the news.
function payTeam() {
  if (!teamSize()) return "";
  const quits = [];
  while (teamSize() && g.cash < teamSize() * teamSalary()) {
    const liaison = teamLiaisons().at(-1),
      job = liaison != null ? "liaison" : teamPerson("political") ? "political" : "press",
      i = liaison ?? g.team[job];
    quits.push(teamName(job, i));
    leaveTeam(job, i);
    g.m--;
  }
  g.cash -= teamSize() * teamSalary();
  if (quits.length) g.matchups = null;
  return quits.length ? `${quits.join(" and ")} ${quits.length > 1 ? "quit" : "quits"} over missed pay` : "";
}
function staffDesk() {
  const fee = teamFee(),
    full = !canHire() || !g.ap || g.cash < fee,
    points = (x) => (Math.abs(x) < 0.0005 ? "0" : plusMinus(x * 100, 1));
  const card = (job, i, name, lines, hired, blocked) =>
    `<div class="hire${hired ? " hired" : ""}">${portrait(teamName(job, i))}<div><b>${name}</b><small>${teamName(job, i)}</small><p class=good>${lines[0]}</p><p class=bad>${lines[1]}</p>${lines[2] ? `<p>${lines[2]}</p>` : ""}</div>${
      hired
        ? button("Let go · −1 momentum", `fireTeam('${job}',${i})`, !canHire())
        : button("Hire", `hireTeam('${job}',${i})`, full || blocked).replace("<button", `<button aria-label="Hire ${name}, ${teamName(job, i)}"`)
    }</div>`;
  modal(
    "Campaign staff",
    `<div class=invitation><small>${g.ap} action${g.ap === 1 ? "" : "s"} left · ${money(g.cash)}</small><h2>${teamSize() ? `${teamSize()} on payroll · ${money(teamSize() * teamSalary())} a turn` : "No senior staff yet"}</h2><p>Each hire costs 1 action and ${money(fee)}, then ${money(teamSalary())} every turn${general() ? "" : ` (${money(scaleCash(teamRules.salary * 4))} after the nomination)`}. If you can’t pay, they quit and you lose 1 momentum.</p></div>
 ${Object.entries(teamJobs)
   .map(
     ([job, { title, note, people }]) =>
       `<h3>${title}</h3><p>${note} Choose one.</p><div class=hires>${people.map((x, i) => card(job, i, x.style, [x.plus, x.minus], g.team?.[job] === i, !!teamPerson(job))).join("")}</div>`,
   )
   .join("")}
 <h3>Voter liaisons</h3><p>Hire up to ${teamRules.maxLiaisons}. Each one helps where their voters are common and costs a little where they’re rare.</p><div class=hires>${liaisonGroups
   .map(([name], k) => {
     const { nation, list } = liaisonStates(k),
       here = states[stateIndex];
     return card(
       "liaison",
       k,
       name,
       [
         `Best: ${list.slice(0, 3).map(({ s, x }) => `${s.code} ${points(x)}`).join(", ")}`,
         `Worst: ${list.slice(-3).reverse().map(({ s, x }) => `${s.code} ${points(x)}`).join(", ")}`,
         `${here.name} ${points(list.find(({ s }) => s === here).x)} · National average ${points(nation)}`,
       ],
       teamLiaisons().includes(k),
       teamLiaisons().length >= teamRules.maxLiaisons,
     );
   })
   .join("")}</div>
 ${runupOpen() ? "" : `<h3>Operations</h3><p>The campaign manager, pollster and communications director are one-time hires.</p>${button("Open the war room →", "war()")}`}`,
  );
}
