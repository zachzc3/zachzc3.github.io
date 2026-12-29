// Voter coalitions: build your campaign around up to three groups and keep them loyal.
// g.blocs is missing until you recruit a group. It lasts from the primaries through November.
const blocRules = {
  max: 3,
  start: 50,
  agree: 15, // Starting loyalty gained or lost by your position on the group's issue
  fade: 8, // Loyalty lost each turn
  visit: 25,
  cool: 8, // Loyalty members who disagree on that issue lose when you visit
  broken: 25,
  strong: 60, // Loyalty for full effect
  warm: 30, // Below this, a group turns against you
  // Support where the group is most common: cold, warm and strong. Primary rivals court the same groups.
  primary: [-0.01, 0.002, 0.007],
  general: [-0.012, 0.003, 0.01],
  // Extra votes, as a share of turnout. A crowded primary makes each one count for more.
  primaryTurnout: [0, 0.002, 0.006],
  generalTurnout: [0, 0.005, 0.015],
  donors: [0, 20, 50],
  rival: -0.003, // Where a group on the other side of the issue is most common
  gift: 60,
};
// Name, county figure, then the issue and side the group cares about most in this game. liaison is the
// matching adviser in staff.js. No group votes as one, so each issue is a simplification.
const blocs = [
  { name: "Black voters", key: "black", issue: 1, side: -1 },
  { name: "Hispanic voters", key: "hispanic", issue: 2, side: -1 },
  { name: "Asian American voters", key: "asian", issue: 4, side: -1 },
  { name: "Evangelicals", key: "evangelical", issue: 3, side: 1, liaison: 2, statewide: true },
  { name: "Jewish voters", key: "jewish", issue: 3, side: -1, statewide: true },
  { name: "LGBT voters", key: "lgbt", issue: 3, side: -1, statewide: true },
  { name: "Young voters", key: "young", issue: 5, side: -1 },
  { name: "Seniors", key: "senior", issue: 9, side: 1, liaison: 3 },
  { name: "Working-class voters", key: "income", down: true, issue: 7, side: 1, liaison: 4 },
  { name: "College graduates", key: "education", issue: 7, side: -1, liaison: 5 },
  { name: "Rural voters", key: "u", down: true, issue: 4, side: 1, liaison: 0 },
  { name: "Small business owners", key: "smallbiz", issue: 0, side: 1 },
  { name: "Union members", key: "union", issue: 0, side: -1, liaison: 4, statewide: true },
  // Split between the parties, so no position wins or loses them. Only visits do.
  { name: "Catholics", key: "catholic", issue: null, side: 0, statewide: true },
];
// Average and spread of each county figure, weighted by voters.
let blocSpread = null;
const blocScale = () =>
  (blocSpread ??= blocs.map(({ key }) => {
    const n = sum(counties, (c) => c.n),
      mean = sum(counties, (c) => c.n * c.demo[key]) / n;
    return [mean, Math.sqrt(sum(counties, (c) => c.n * (c.demo[key] - mean) ** 2) / n)];
  }));
// How common a group is in a county: 0 at the national average or below, 1 where it's most common.
function blocShare(k, c) {
  const [mean, spread] = blocScale()[k];
  return clamp(((c.demo[blocs[k].key] - mean) / spread) * (blocs[k].down ? -1 : 1), 0, 1);
}
// The group’s name inside a sentence.
const blocName = (k) => blocs[k].name.replace(/^(Evangelicals|Young|Seniors|Working|College|Rural|Small|Union)/, (x) => x.toLowerCase());
const blocMembers = () => g?.blocs?.members || [];
const blocMember = (k) => blocMembers().find((x) => x.k === k);
const blocTier = (x) => (x.loyalty >= blocRules.strong ? 2 : x.loyalty >= blocRules.warm ? 1 : 0);
const blocSplit = (k) => blocs[k].issue == null;
const blocAgrees = (k) => !blocSplit(k) && g.platform[blocs[k].issue] === blocs[k].side;
// 1 when you share the group’s position, −1 when you oppose it and 0 with no position.
const blocStance = (k) => (blocSplit(k) ? 0 : (g.platform[blocs[k].issue] || 0) * blocs[k].side);
const blocOpposed = (a, b) => blocs[a].issue === blocs[b].issue && blocs[a].side !== blocs[b].side;
const blocRivals = (k) => blocs.map((_, j) => j).filter((j) => blocOpposed(k, j));
const blocsOpen = () => !g.done && !g.watch && !g.gov && !g.stage && !g.convention;

const blocVotes = (tier) => blocRules[general() ? "generalTurnout" : "primaryTurnout"][tier];
const blocWorth = (tier) => blocRules[general() ? "general" : "primary"][tier];
function blocSupport(c) {
  let total = 0;
  for (const x of blocMembers()) {
    const tier = blocTier(x);
    total += blocWorth(tier) * blocShare(x.k, c);
    // Groups across the issue notice who you stand with, unless they're in your coalition too.
    if (tier) for (const j of blocRivals(x.k)) if (!blocMember(j)) total += blocRules.rival * blocShare(j, c);
  }
  return total;
}
// Extra votes from loyal groups, as a share of turnout.
function blocTurnout(c) {
  let rate = 0;
  for (const x of blocMembers()) rate += blocVotes(blocTier(x)) * blocShare(x.k, c);
  return rate;
}
const blocStart = (k) => blocRules.start + blocStance(k) * blocRules.agree;
// Agreeing with a group slows how fast it drifts away. So does a matching liaison.
const blocFade = (k) =>
  Math.round(blocRules.fade * (1 - blocStance(k) * 0.4) * (blocs[k].liaison != null && teamLiaisons().includes(blocs[k].liaison) ? 0.67 : 1));
const blocLeft = (k) => !!g.blocs?.left?.includes(k);
const canRecruit = (k) => blocsOpen() && !!blocs[k] && !!g.ap && !blocMember(k) && !blocLeft(k) && blocMembers().length < blocRules.max;
function recruitBloc(k) {
  if (!canRecruit(k)) return;
  g.ap--;
  g.blocs ??= { members: [], left: [] };
  g.blocs.members.push({ k, loyalty: blocStart(k), agree: blocAgrees(k), seen: g.t });
  g.clips.unshift([dates[g.t], "Campaign trail", `${g.name} builds a coalition with ${blocName(k)}`]);
  blocsDone(`${blocs[k].name} join your coalition.`);
}
const canVisitBloc = (k) => blocsOpen() && !!g.ap && !!blocMember(k) && blocMember(k).visited !== g.t;
function visitBloc(k) {
  if (!canVisitBloc(k)) return;
  const x = blocMember(k),
    gift = genCash(blocRules.gift, 3),
    cooled = blocMembers().filter((y) => blocOpposed(k, y.k));
  g.ap--;
  x.visited = g.t;
  x.loyalty = Math.min(100, x.loyalty + blocRules.visit);
  g.cash += gift;
  for (const y of cooled) y.loyalty = Math.max(1, y.loyalty - blocRules.cool);
  blocsDone(`Loyalty rises to ${x.loyalty}, and supporters give ${money(gift)}.${cooled.length ? ` ${cooled.map((y) => blocs[y.k].name).join(" and ")} cool a little.` : ""}`);
}
function dropBloc(k) {
  if (!blocsOpen() || !blocMember(k)) return;
  leaveBloc(k);
  g.m--;
  blocsDone(`You part ways with ${blocName(k)}. −1 momentum.`);
}
function leaveBloc(k) {
  g.blocs.members = blocMembers().filter((x) => x.k !== k);
  (g.blocs.left ??= []).push(k);
}
const blocDonations = () => sum(blocMembers(), (x) => genCash(blocRules.donors[blocTier(x)], 3));

// Called at the end of each turn, after income arrives. Returns a line for the turn summary.
function blocNews() {
  if (!blocMembers().length) return "";
  const lines = [],
    raised = blocDonations();
  g.cash += raised;
  if (raised) lines.push(`Your groups give ${money(raised)}.`);
  for (const x of [...blocMembers()]) {
    const name = blocs[x.k].name,
      agree = blocAgrees(x.k),
      before = blocTier(x);
    if (x.agree && !agree) {
      x.loyalty -= blocRules.broken;
      lines.push(`${name} feel betrayed by your new position on ${issues[blocs[x.k].issue][0].toLowerCase()}.`);
    } else if (!x.agree && agree) x.loyalty = Math.min(100, x.loyalty + blocRules.agree);
    x.agree = agree;
    x.loyalty = Math.max(0, x.loyalty - blocFade(x.k));
    if (!x.loyalty) {
      leaveBloc(x.k);
      g.m -= 2;
      lines.push(`${name} walk away from your coalition. −2 momentum.`);
    } else if (blocTier(x) < before) lines.push(blocTier(x) ? `${name} are losing interest.` : `${name} feel ignored, and some now oppose you.`);
  }
  return lines.join(" ");
}

function blocsDone(note) {
  clearToast(true);
  lastActionUndo = null;
  g.matchups = null;
  render();
  coalitionDesk(note);
}
let blocPlaces = null;
// The three states where a group is most common.
function blocStates(k) {
  const key = states[0].cs[0].id + (g.world || 0) + (g.worldSeed || 0);
  if (blocPlaces?.key !== key) blocPlaces = { key, rows: [] };
  return (blocPlaces.rows[k] ??= states
    .map((s) => ({ name: s.name, x: (sum(s.cs, (c) => c.n * c.demo[blocs[k].key]) / sum(s.cs, (c) => c.n)) * (blocs[k].down ? -1 : 1) }))
    .sort((a, b) => b.x - a.x)
    .slice(0, 3)
    .map((x) => (x.name === "District of Columbia" ? "D.C." : x.name))
    .join(", "));
}
function coalitionDesk(note = "") {
  const members = blocMembers(),
    points = (n) => (Math.abs(n) * 100).toFixed(1),
    label = (html, text) => html.replace("<button", `<button aria-label="${text}"`),
    stand = (k) => issues[blocs[k].issue][blocs[k].side < 0 ? 1 : 2].toLowerCase(),
    names = (list) => list.map(blocName).join(" and "),
    mood = ["Cold", "Warm", "Strong"];
  const mine = members
    .map((x) => {
      const tier = blocTier(x),
        name = blocs[x.k].name;
      return `<div class="bloc tier${tier}"><div><b>${name}</b><strong>${mood[tier]} · ${x.loyalty}</strong></div><div class=touchBar role=img aria-label="Loyalty ${x.loyalty} of 100"><i style="width:${x.loyalty}%"></i></div>
 <p class=${tier ? "good" : "bad"}>${tier ? `Up to +${points(blocWorth(tier))} points and ${points(blocVotes(tier)).replace(".0", "")}% more votes where they’re common` : `Up to −${points(blocWorth(0))} points where they’re common`}</p>
 <p>${blocSplit(x.k) ? "Split between the parties, so no position wins or loses them." : `${["You disagree on", "You have no position on", "You agree on"][blocStance(x.k) + 1]} ${issues[blocs[x.k].issue][0].toLowerCase()}: they want to ${stand(x.k)}.`} Loses ${blocFade(x.k)} loyalty each turn.</p>
 <div class=tools>${label(button(x.visited === g.t ? "✓ Visited this turn" : `Visit · 1 action, +${blocRules.visit} loyalty`, `visitBloc(${x.k})`, !canVisitBloc(x.k)), `Visit ${name}`)}${label(button("Part ways · −1 momentum", `dropBloc(${x.k})`, !blocsOpen()), `Part ways with ${name}`)}</div></div>`;
    })
    .join("");
  const choices = blocs
    .map((b, k) => ({ b, k }))
    .filter(({ k }) => !blocMember(k))
    .map(({ b, k }) => {
      const against = blocRivals(k),
        inside = against.filter(blocMember);
      return `<div class=venue><b>${b.name}</b><p>Most common in ${blocStates(k)}</p><p class="${["bad", "", "good"][blocStance(k) + 1]}">${blocSplit(k) ? "Split between the parties: no position wins or loses them" : `${["✗ You disagree", "No position yet", "✓ You agree"][blocStance(k) + 1]} on ${issues[b.issue][0].toLowerCase()}: ${stand(k)}`}</p><p>Starts at ${blocStart(k)} loyalty</p>${
        inside.length ? `<p class=bad>Clashes with ${names(inside)} in your coalition</p>` : against.length ? `<p class=bad>Up to −${points(blocRules.rival)} points with ${names(against)}</p>` : ""
      }${label(button(blocLeft(k) ? "Won’t come back" : "Recruit", `recruitBloc(${k})`, !canRecruit(k)), `Recruit ${b.name}`)}</div>`;
    })
    .join("");
  modal(
    "Voter coalition",
    `<div class=invitation><small>${g.ap} action${g.ap === 1 ? "" : "s"} left · ${members.length} of ${blocRules.max} groups</small><h2>${note || "Who will you build around?"}</h2><p>${note ? "" : "Loyal groups support you, turn out and donate. Ignore them, and they turn on you."}</p></div>
 ${mine ? `<h3>Your coalition</h3>${mine}` : ""}
 <h3>${members.length >= blocRules.max ? "Other groups" : "Groups you can recruit"}</h3><p>Each costs 1 action. ${blocRules.strong} loyalty or more is strong, and below ${blocRules.warm} is cold. Agreeing with a group slows how fast it drifts, and changing your mind later costs ${blocRules.broken} loyalty.</p><div class=venues>${choices}</div>
 ${button("Review your policy platform →", "platform()")}
 <p>No group votes as one. Each group’s issue is a simplification for the game. Sources: <a target=_blank rel=noopener href="https://www.census.gov/programs-surveys/popest.html">Census Bureau</a> for race, ethnicity, age and small businesses by county. Evangelical and Catholic (<a target=_blank rel=noopener href="https://www.pewresearch.org/religious-landscape-study/">Pew Research Center</a>), Jewish (<a target=_blank rel=noopener href="https://www.jewishvirtuallibrary.org/jewish-population-in-the-united-states-by-state">American Jewish Year Book</a>), LGBT (<a target=_blank rel=noopener href="https://williamsinstitute.law.ucla.edu/publications/adult-lgbt-pop-us/">Williams Institute</a>) and union (<a target=_blank rel=noopener href="https://www.unionstats.com/">Hirsch, Macpherson and Even, Unionstats.com</a>, 2025) figures are for whole states.</p>`,
  );
}
