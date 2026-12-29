// Focus groups and the campaign messages built on them. g.focus is missing until the first session.
// It clears at the nomination, because fall voters are a different audience.
const focusRules = {
  session: 100, // Cost, before inflation
  message: 150,
  slots: 2, // Messages running at once
  support: 0.07, // How far off one session's support estimate can be. Half that in a crowded primary
  issue: 0.5, // How far off one session's issue reading can be, as a share of full strength
  reach: 0.02, // Support a message at full strength adds where its voters are most common
  cost: 0.006, // Support lost where they are least common
};
// One issue really moves each group, one helps some, one barely matters.
const focusStrengths = [1, 0.5, 0.15];
const focusOpen = () => !g.done && !g.watch && !g.gov && !g.stage && !g.convention;
const focusFee = () => genCash(focusRules.session, 2);
const messageFee = () => genCash(focusRules.message, 3);
const focusMessages = () => g.focus?.messages || [];
const focusRead = (k) => g.focus?.reads?.[k] || null;
// How common a group is in one county, from -1 to 1.
function groupShare(k, c) {
  const [, key, average, spread] = liaisonGroups[k];
  return clamp((c.demo[key] - average) / spread, -1, 1);
}
const messageEffect = (k, strength, c) => {
  const x = groupShare(k, c);
  return x * (x > 0 ? focusRules.reach * strength : focusRules.cost);
};
function messageSupport(c) {
  let total = 0;
  for (const m of focusMessages()) total += messageEffect(m.k, m.strength, c);
  return total;
}
// The three issues each group cares about most compared with everyone else, and the side it takes.
let focusIssueMap = null;
function focusIssues(k) {
  focusIssueMap ??= liaisonGroups.map((_, group) => {
    const near = counties.filter((c) => groupShare(group, c) > 0),
      weight = (c) => c.n * groupShare(group, c),
      total = sum(near, weight);
    return issues
      .map((_, issue) => ({ issue, x: sum(near, (c) => weight(c) * issueLean(c, issue)) / total }))
      .sort((a, b) => Math.abs(b.x) - Math.abs(a.x))
      .slice(0, 3)
      .map(({ issue, x }) => ({ issue, side: x < 0 ? -1 : 1 }));
  });
  return focusIssueMap[k];
}
// Which issue matters most is hidden, and differs by campaign and between the primaries and the fall.
function focusTruth(k) {
  const order = [0, 1, 2].sort((a, b) => noise(k * 31 + a * 7 + g.year + (general() ? 811 : 401)) - noise(k * 31 + b * 7 + g.year + (general() ? 811 : 401)));
  return order.map((i) => focusStrengths[i]);
}
// Real support where the group is common, among people who have yet to vote.
function groupSupport(k) {
  const open = states.filter((s) => !(general() ? g.final : g.primary)[s.code]);
  let votes = 0,
    all = 0;
  for (const s of open.length ? open : states)
    poll(s).rows.forEach((row, i) => {
      const w = Math.max(0, groupShare(k, s.cs[i]));
      votes += row.y * w;
      all += row.n * w;
    });
  return votes / Math.max(1, all);
}
const focusBlur = (sessions) => (g.staff.includes(1) ? 0.5 : 1) / Math.sqrt(sessions);

function runFocus(k) {
  if (!focusOpen() || !liaisonGroups[k] || !g.ap || g.cash < focusFee()) return;
  clearToast(true);
  lastActionUndo = null;
  g.ap--;
  g.cash -= focusFee();
  g.focus ??= { reads: {}, messages: [] };
  const old = focusRead(k),
    n = (old?.n || 0) + 1,
    blur = g.staff.includes(1) ? 0.5 : 1,
    wide = focusRules.support * blur * (general() ? 1 : 0.5),
    // Even odds across the range, so about one session in eight points to the wrong issue.
    off = () => (Math.random() * 2 - 1) * blur,
    mix = (before, now) => (before == null ? now : (before * (n - 1) + now) / n);
  g.focus.reads[k] = {
    n,
    date: dates[g.t],
    // Support moves during a campaign, so only the newest session counts. Issues hold steady, so those add up.
    q: groupSupport(k) + (off() / blur) * wide,
    wide,
    strengths: focusTruth(k).map((x, i) => mix(old?.strengths[i], x + off() * focusRules.issue)),
    blur: focusRules.issue * focusBlur(n),
  };
  render();
  focusDesk();
}
// What switching sides would cost, beyond the usual action.
function switchCost(k, { issue, side }) {
  if (g.platform[issue] === side) return null;
  const away = counties.filter((c) => groupShare(k, c) <= 0),
    average = () => sum(away, (c) => c.n * alignment(c)) / sum(away, (c) => c.n),
    held = g.platform[issue],
    before = average();
  g.platform[issue] = side;
  const elsewhere = average() - before;
  g.platform[issue] = held;
  return {
    elsewhere,
    signature: activeSignature(issue),
    promises: commitments().filter((d) => !d.broken && d.kind === "policy" && d.issue === issue && d.side !== side).map((d) => d.name),
  };
}
function runMessage(k, i) {
  const pick = focusRead(k) && focusIssues(k)[i];
  if (!focusOpen() || !pick || !g.ap || g.cash < messageFee()) return;
  if (focusMessages().length >= focusRules.slots || focusMessages().some((m) => m.k === k)) return;
  clearToast(true);
  lastActionUndo = null;
  g.ap--;
  g.cash -= messageFee();
  if (g.platform[pick.issue] !== pick.side) {
    g.platform[pick.issue] = pick.side;
    g.m--;
    checkPledges();
  }
  g.focus.messages.push({ k, issue: pick.issue, side: pick.side, strength: focusTruth(k)[i], turn: g.t });
  g.clips.unshift([dates[g.t], "Campaign wire", `${g.name} takes a new message to ${liaisonGroups[k][0].toLowerCase()}: ${sideName(pick).toLowerCase()}`]);
  g.matchups = null;
  render();
  focusDesk();
}
function dropMessage(k) {
  if (!focusOpen() || !focusMessages().some((m) => m.k === k)) return;
  clearToast(true);
  lastActionUndo = null;
  g.focus.messages = focusMessages().filter((m) => m.k !== k);
  g.matchups = null;
  render();
  focusDesk();
}
// One turn after launch, you find out whether a message worked.
function messageNews() {
  return focusMessages()
    .filter((m) => !m.known)
    .map((m) => {
      m.known = true;
      return `Your ${issues[m.issue][0].toLowerCase()} message ${m.strength === 1 ? "is a hit with" : m.strength === 0.5 ? "gets a fair hearing from" : "falls flat with"} ${liaisonGroups[m.k][0].toLowerCase()}. ${messagePoints(m)}.`;
    })
    .join(" ");
}
const messagePoints = (m) => `Up to ${plusMinus(m.strength * focusRules.reach * 100, 1)} points where they’re common`;

function focusDesk() {
  const running = focusMessages(),
    full = running.length >= focusRules.slots,
    open = focusOpen(),
    range = (low, high, digits) => `${Math.max(0, low * 100).toFixed(digits)}–${Math.max(0, high * 100).toFixed(digits)}`,
    canStudy = open && g.ap && g.cash >= focusFee(),
    canRun = open && g.ap && g.cash >= messageFee() && !full;
  const issueRow = (k, read, i) => {
    const pick = focusIssues(k)[i],
      x = read.strengths[i],
      change = switchCost(k, pick),
      warn = change && [
        "−1 momentum",
        change.signature ? `breaks a signature issue, −${issueWeight.broken} points everywhere` : Math.abs(change.elsewhere) >= 0.0005 ? `${plusMinus(change.elsewhere * 100, 1)} points elsewhere` : "",
        change.promises.length ? `breaks your promise to ${change.promises.join(" and ")}, −3 momentum each` : "",
      ].filter(Boolean).join(", ");
    return `<div class=focusIssue><div><b>${issues[pick.issue][0]} · ${sideName(pick)}</b><p>Could move them ${range(Math.min(focusStrengths[0], x - read.blur) * focusRules.reach, Math.min(focusStrengths[0], x + read.blur) * focusRules.reach, 1)} points</p><p class=${change ? "bad" : "good"}>${change ? "You’d have to change position: " + warn : "Matches your position"}</p></div>${
      running.some((m) => m.k === k) ? "" : button("Run it", `runMessage(${k},${i})`, !canRun).replace("<button", `<button aria-label="Run a message to ${liaisonGroups[k][0].toLowerCase()} on ${issues[pick.issue][0].toLowerCase()}"`)
    }</div>`;
  };
  modal(
    "Focus groups",
    `<div class=invitation><small>${g.ap} action${g.ap === 1 ? "" : "s"} left · ${money(g.cash)}</small><h2>Find the issue that moves them</h2><p>Each group has one issue that really moves it, one that helps some and one that barely matters. A session costs 1 action and ${money(focusFee())}, and can mislead you. More sessions, or a pollster on staff, narrow the ranges.</p></div>
 <h3>Messages · ${running.length} of ${focusRules.slots}</h3><p>A message costs 1 action and ${money(messageFee())} and runs until ${general() ? "Election Day" : "the convention"}. It costs up to ${(focusRules.cost * 100).toFixed(1)} points where the group is rare.</p>
 ${running.map((m) => `<div class="row line vpRow"><span><b>${liaisonGroups[m.k][0]} · ${sideName(m)}</b><br>${m.known ? messagePoints(m) : "Results after this turn"}</span>${button("Stop", `dropMessage(${m.k})`, !open).replace("<button", `<button aria-label="Stop your message to ${liaisonGroups[m.k][0].toLowerCase()}"`)}</div>`).join("")}
 <h3>Voter groups</h3><p>Results describe places where each group is common, not every voter in it.</p>
 <div class=focusGroups>${liaisonGroups
   .map(([name], k) => {
     const read = focusRead(k),
       best = liaisonStates(k).list.slice(0, 3).map(({ s }) => s.code).join(", ");
     return `<section class="focusGroup${read ? " studied" : ""}"><b>${name}</b><small>Most common in ${best}</small>${
       read
         ? `<p>Your support: <b>${range(read.q - read.wide, read.q + read.wide, 0)}%</b> · ${read.date} · ${read.n} session${read.n === 1 ? "" : "s"}</p>${[0, 1, 2].map((i) => issueRow(k, read, i)).join("")}`
         : "<p>Not studied yet.</p>"
     }${button(`${read ? "Hold another session" : "Hold a session"} · 1 action, ${money(focusFee())}`, `runFocus(${k})`, !canStudy)}</section>`;
   })
   .join("")}</div>`,
  );
}
