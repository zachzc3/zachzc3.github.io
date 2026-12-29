// Signature issues: up to three stances that define the campaign.
const signatureLimit = 3;
// Support points. A party-line stance rallies the base in primaries with a smaller November trade-off,
// plus strong local county alignment and a +5% fundraising boost per unbroken issue.
const issueWeight = { primary: 1.1, general: 0.45, local: 1.4, broken: 1.8, third: 0.3 };
// Default signature stances for each party & political lane (indices match campaignTypes).
const laneIssues = [
  [
    [[7, -1], [9, 1]],
    [[1, -1], [5, -1]],
    [[1, -1], [5, -1], [0, -1]],
    [[0, -1], [1, -1], [7, 1]],
    [[7, 1], [0, -1], [1, -1]],
    [[4, 1], [1, -1]],
  ],
  [
    [[0, 1], [9, -1]],
    [[0, 1], [2, 1]],
    [[0, 1], [3, 1], [4, 1]],
    [[2, 1], [7, 1], [6, -1]],
    [[7, 1], [2, 1], [9, -1]],
    [[0, 1], [1, 1]],
  ],
];
let customIssues = false;
// The side each party's base prefers: -1 first side, 1 second side. 0 means both parties are split.
const democraticSide = [-1, -1, -1, -1, -1, -1, 0, -1, -1, 0];
const debateQuestions = [
  "Who should pay for your first budget?",
  "What would you do for families whose insurance premiums just doubled?",
  "What happens to people who are already here without legal status?",
  "What limits, if any, should Washington set on abortion?",
  "What should change after another school shooting?",
  "Energy bills are up. Do you drill more or build more clean power?",
  "An ally asks for American troops. What do you tell them?",
  "A local factory is closing. What do you tell the workers?",
  "Crime is up in this city. What would you change first?",
  "How would you restore trust in federal elections?",
];
let issuePicks = [];
let issueSpread = null;

// What makes a county lean to each issue's second side. Weights apply to county vote and census figures.
const issueRoots = [
  { red: 1, income: 0.6 },
  { red: 1, income: 0.3, senior: -0.3 },
  { red: 0.8, senior: 0.4, education: -0.4 },
  { red: 1, faith: 0.8, education: -0.3 },
  { red: 0.8, u: -0.8 },
  { red: 0.8, education: -0.8 },
  { senior: 0.7, red: 0.3, unemployment: -0.4 },
  { education: -1, red: 0.4, income: -0.3 },
  { red: 0.8, senior: 0.3, u: -0.3 },
  { income: 0.7, senior: 0.5, unemployment: -0.5 },
];
// How much more or less than average a county leans to an issue's second side, from -1 to 1.
function issueLean(c, i) {
  if (!issueSpread) {
    const all = states.flatMap((s) => s.cs),
      n = sum(all, (c) => c.n),
      scale = (read) => {
        const mean = sum(all, (c) => c.n * read(c)) / n,
          spread = Math.sqrt(sum(all, (c) => c.n * (read(c) - mean) ** 2) / n) || 1;
        return (c) => (read(c) - mean) / spread;
      },
      traits = { red: scale((c) => -c.d) };
    for (const key of ["u", "education", "senior", "faith", "income", "unemployment"])
      traits[key] = scale((c) => c.demo[key]);
    issueSpread = issueRoots.map((roots) => {
      const mix = scale((c) =>
        sum(Object.entries(roots), ([key, weight]) => weight * traits[key](c)),
      );
      return new Map(all.map((c) => [c.id, clamp(mix(c) / 1.5, -1, 1)]));
    });
  }
  return issueSpread[i].get(c.id);
}
const partyLine = (party, { issue, side }) =>
  democraticSide[issue] * side * (party ? -1 : 1);
// A third party-line issue tells primary voters little they didn't know, so it adds only a share of the usual gain.
const issueShare = (pick, party, list) =>
  (list || []).filter((x) => !x.broken && partyLine(party, x) > 0).findIndex((x) => x.issue === pick.issue) >= 2 ? issueWeight.third : 1;
// National effect in points, before any county differences. list holds every issue picked, in order.
const issueBase = (pick, inGeneral, party, list = g?.signatures) =>
  pick.broken
    ? -issueWeight.broken
    : partyLine(party, pick) *
      (inGeneral ? -issueWeight.general : issueWeight.primary * issueShare(pick, party, list));
const signatureOn = (i) => g.signatures?.find((x) => x.issue === i);
// Broken picks still replace ordinary alignment, but lose debate privileges.
const activeSignature = (i) => g.signatures?.some(x => x.issue === i && !x.broken);
function signatureSupport(c) {
  if (!g.signatures?.length) return 0;
  return (
    sum(
      g.signatures,
      (x) =>
        issueBase(x, general(), g.p) +
        (x.broken ? 0 : issueLean(c, x.issue) * x.side * issueWeight.local),
    ) / 100
  );
}
// Reversing a signature issue follows the candidate for the rest of the campaign.
function checkSignatures() {
  for (const x of g.signatures || [])
    if (!x.broken && g.platform[x.issue] !== x.side) {
      x.broken = true;
      g.news.push(
        g.name + " reverses on " + issues[x.issue][0].toLowerCase() + " · −" + issueWeight.broken + " pts everywhere",
      );
      if (g.issueAttack?.issue === x.issue) g.issueAttack = null;
    }
}
// A new campaign starts from the stances the candidate holds now.
function renewSignatures() {
  g.issueAttack = null;
  g.signatures = (g.signatures || [])
    .map(({ issue }) => ({ issue, side: g.platform[issue] }))
    .filter((x) => x.side);
}

// Setup cards
const setupPlatform = () =>
  issues.map((_, i) => issuePicks.find((x) => x.issue === i)?.side || 0);
const sideName = ({ issue, side }) => issues[issue][side < 0 ? 1 : 2];
function issueStates({ issue, side }) {
  const ranked = states
    .filter((s) => s.ev >= 9)
    .map((s) => [
      s.name,
      (side * sum(s.cs, (c) => c.n * issueLean(c, issue))) / sum(s.cs, (c) => c.n),
    ])
    .sort((a, b) => b[1] - a[1])
    .map((x) => x[0]);
  return `<span>Voters agree: ${ranked.slice(0, 2).join(", ")}</span><span>Disagree: ${ranked.slice(-2).reverse().join(", ")}</span>`;
}
const pts = (n) =>
  plusMinus(n, Math.abs(n % 1) > 0.01 ? (Math.abs((n * 10) % 1) > 0.01 ? 2 : 1) : 0) +
  (Math.abs(n) === 1 ? " pt" : " pts");
function issueTags(pick, party) {
  const primary = issueBase(pick, false, party, issuePicks),
    fall = issueBase(pick, true, party, issuePicks);
  if (!primary) return '<em class=good>Coalition issue · +5% fundraising</em>';
  return `<em class="${primary > 0 ? "good" : "bad"}">${pts(primary)} in primaries</em><em class="${fall > 0 ? "good" : "bad"}">${pts(fall)} in November</em>`;
}
function issueCards() {
  issuePicks = [];
  customIssues = false;
  return `<h2>Pick your signature issues</h2><p class=careerSub>Choose up to ${signatureLimit} (pre-filled for your political lane). Each unbroken issue adds <b>+5% fundraising</b>, moves aligned counties up to ±${issueWeight.local} pts, scores +3 in debates, and earns bonus approval &amp; legacy when enacted as president.</p>
 <div class=issueGrid>${join(
   issues.map(
     ([title, left, right], i) =>
       `<section class=issueCard data-issue="${i}"><h3>${title}</h3>${join(
         [left, right].map(
           (name, k) =>
             `<button type=button data-side="${k * 2 - 1}" onclick="pickIssue(${i},${k * 2 - 1})">${name}</button>`,
         ),
       )}<div class=issueNote></div></section>`,
   ),
 )}</div><div id=issueSummary class=ladderPreview role=status></div>`;
}
function seedLaneIssues(force = false) {
  if (!force && customIssues) return showIssues();
  const party = $("#party")?.selectedIndex ?? 0;
  const lane = $("#ideology")?.selectedIndex ?? 1;
  const preset = laneIssues[party]?.[lane] || [];
  issuePicks = preset.map(([issue, side]) => ({ issue, side }));
  customIssues = false;
  showIssues();
}
function clearIssues() {
  issuePicks = [];
  customIssues = true;
  showIssues();
}
function pickIssue(issue, side) {
  customIssues = true;
  const at = issuePicks.findIndex((x) => x.issue === issue);
  if (at < 0) {
    if (issuePicks.length < signatureLimit) issuePicks.push({ issue, side });
  } else if (issuePicks[at].side === side) issuePicks.splice(at, 1);
  else issuePicks[at] = { issue, side };
  showIssues();
}
function showIssues() {
  if (!$("#issueSummary")) return;
  const party = $("#party").selectedIndex,
    full = issuePicks.length === signatureLimit;
  document.querySelectorAll(".issueCard").forEach((card, i) => {
    const pick = issuePicks.find((x) => x.issue === i);
    card.classList.toggle("picked", !!pick);
    card.querySelectorAll("button").forEach((b) => {
      b.setAttribute("aria-pressed", pick?.side === +b.dataset.side);
      b.disabled = full && !pick;
    });
    card.querySelector(".issueNote").innerHTML = pick
      ? `<div class=tags>${issueTags(pick, party)}</div>${issueStates(pick)}`
      : "";
  });
  const total = (fall) => Number(sum(issuePicks, (x) => issueBase(x, fall, party, issuePicks)).toFixed(2));
  const fundPct = issuePicks.length * 5;
  const actions = `<span class=issueActs><button type=button class=link onclick="seedLaneIssues(true)">Match lane</button>${issuePicks.length ? ' · <button type=button class=link onclick="clearIssues()">Clear</button>' : ""}</span>`;
  $("#issueSummary").innerHTML = issuePicks.length
    ? `<span><b>${issuePicks.length} of ${signatureLimit}</b> picked${full ? ". Tap a pick again to remove it." : ""}</span><span><b>${total(false) ? pts(total(false)) : "0 pts"}</b> in primaries</span><span><b>${total(true) ? pts(total(true)) : "0 pts"}</b> in November</span><span><b>+${fundPct}%</b> fundraising</span>${actions}`
    : `<span><b>0 of ${signatureLimit}</b> picked. Staying neutral avoids attacks, but gives up fundraising and debate bonuses.</span>${actions}`;
}

// During the campaign
const signatureNote = () =>
  g.signatures?.length
    ? `<h3>Signature issues</h3>${join(
        g.signatures.map(
          (x) =>
            `<p><b>${issues[x.issue][0]}</b> · ${sideName(x)} · ${
              x.broken
                ? "Reversed, −" + issueWeight.broken + " pts everywhere"
                : partyLine(g.p, x)
                  ? `${pts(issueBase(x, false, g.p))} in primaries, ${pts(issueBase(x, true, g.p))} in November`
                  : "Party is split"
            }</p>`,
        ),
      )}`
    : "";
// Rivals go after the signature issue that hurts most, once in each half of the race.
function signatureAttack() {
  g.issueAttack = null;
  if (![4, 15].includes(g.t)) return;
  const target = (g.signatures || [])
    .filter((x) => !x.broken)
    .sort((a, b) => issueBase(a, general(), g.p) - issueBase(b, general(), g.p))[0];
  if (!target) return;
  const rival = general()
    ? g.rival
    : g.people.filter((p) => p.active).sort((a, b) => b.power - a.power)[0]?.name;
  if (!rival) return;
  g.m -= 2;
  g.issueAttack = {
    issue: target.issue,
    line: `${rival} attacks your stand on ${issues[target.issue][0].toLowerCase()}: “${sideName(target)}” · −2 momentum`,
  };
  g.news.push(g.issueAttack.line);
}
const signatureAlert = () =>
  !g.issueAttack || g.done
    ? ""
    : `<section class="pad invitation"><small>Simulated attack ad</small><h3>${g.issueAttack.line}</h3><p>Standing firm uses 1 action and wins back 3 momentum. This offer ends with the turn.</p><div class=tools>${button("Stand firm · 1 action", "answerAttack(1)", !g.ap || g.watch)}${button("Let it go", "answerAttack(0)")}</div></section>`;
function answerAttack(firm) {
  if (!g.issueAttack || g.done || (firm && (!g.ap || g.watch))) return;
  if (firm) {
    g.ap--;
    g.m += 3;
    g.news.push(g.name + " stands firm on " + issues[g.issueAttack.issue][0].toLowerCase() + " · +3 momentum");
  }
  g.issueAttack = null;
  render();
}
