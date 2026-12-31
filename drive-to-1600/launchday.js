// Launch day: where, when and how you announce, after the midterms and the party votes.
// announceRun() gives every campaign the default launch. Announcing here swaps in the player's choices.
// g.launchDay is missing from older saves, historical challenges and simulations.
const launchRules = {
  state: 0.02,
  county: 0.05,
  skipHome: -0.01, // Home voters notice when you announce somewhere else
  gain: 0.008, // Primary support where the setting's audience is most common
  loss: -0.004,
  big: 3, // Momentum from a great crowd
  flat: -2,
};
// plus and minus are voter groups in staff.js. big and flat are the odds of a great or a poor launch.
const launchSites = [
  { name: "Main Street", note: "Neighbors, a high school band and folding chairs.", home: 0.03, big: 0.25, flat: 0.1 },
  { name: "Factory floor", note: "Hard hats and a shift change behind you.", plus: 4, minus: 5, big: 0.25, flat: 0.2 },
  { name: "Family farm", note: "Hay bales, a red barn and a tractor.", plus: 0, minus: 1, big: 0.25, flat: 0.2 },
  { name: "City arena", note: "Lights, music and thousands of seats to fill.", plus: 1, minus: 0, cost: 200, big: 0.4, flat: 0.3 },
  { name: "College campus", note: "Students, signs and a brick quad.", plus: 5, minus: 3, big: 0.35, flat: 0.25 },
  { name: "Church hall", note: "A choir, a potluck and a quiet speech.", plus: 2, minus: 5, big: 0.2, flat: 0.15 },
];
// Extra effects of each launch time, in the order of launchTimes. trust is added to what each official in your party needs before endorsing you.
const launchTiming = [
  { name: "Early", trust: -1, risk: 0.02 },
  { name: "Traditional", trust: 0, risk: 0 },
  { name: "Late", trust: 1, risk: 0 },
];
const launchOpen = () => !!g?.launchDay && !g.launchDay.done && !g.done;
const launchMade = () => (g?.launchDay?.done && !general() ? g.launchDay : null);
function launchSupport(c) {
  const x = launchMade(),
    site = x && launchSites[x.site];
  if (!site || site.plus == null) return 0;
  return launchRules.gain * Math.max(0, groupShare(site.plus, c)) + launchRules.loss * Math.max(0, groupShare(site.minus, c));
}
const launchRisk = () => (launchMade() ? launchTiming[g.launchDay.timing].risk : 0);
const launchTrust = () => (launchMade() ? launchTiming[g.launchDay.timing].trust : 0);

// The state, county and timing effects of a launch. sign is −1 to take them back.
function applyLaunch(plan, sign = 1) {
  const s = states[plan.place],
    c = s.cs[plan.county],
    t = launchTimes[plan.timing],
    bump = (k, n) => (g.boost[k] = (g.boost[k] || 0) + n * sign);
  bump(s.code, launchRules.state);
  bump(c.id, launchRules.county);
  // Activists bring volunteer teams to the launch county.
  if (plan.resume === 3) g.field[c.id] = (g.field[c.id] || 0) + 0.12 * sign;
  g.cash += scaleCash(t[2]) * sign;
  g.m += t[3] * sign;
  g.fatigue += t[4] * sign;
}
function launchDate(timing) {
  // In the year before the primaries, the month you announce is the date.
  if (g.runup && launchLocked()) return runupWhen(Math.min(g.runup.month, runupRules.months.length - 1));
  const first = general() ? 18 : rounds.findIndex((a) => a.length),
    date = new Date(dates[first] + " " + g.year + " 12:00 UTC");
  date.setUTCMonth(date.getUTCMonth() - launchTimes[timing][5]);
  return date.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
}
function launchHeadline(plan) {
  const s = states[plan.place],
    who = plan.resume === 5 && plan.mayor ? `${g.name}, ${mayorTitle(plan.mayor)},` : `${heldTitle(resumes[plan.resume][0])} ${g.name}`;
  return `${launchDate(plan.timing)} · ${who} launches in ${s.cs[plan.county].name}, ${s.code}`;
}

// Home, the first states to vote and the biggest prizes.
function launchPlaces() {
  const first = rounds.flat().slice(0, 5).map((code) => codes.indexOf(code)),
    big = states.map((s, i) => i).sort((a, b) => states[b].del - states[a].del).slice(0, 4);
  return [...new Set([g.origin, ...first, ...big])];
}
// The best county in the state for the setting's crowd.
function launchCounty(site, place) {
  const list = states[place].cs,
    k = launchSites[site].plus;
  if (k == null && place === g.origin) return g.town;
  // The largest county where that crowd is common, or the closest match in a state without one.
  const share = (c) => (k == null ? 1 : groupShare(k, c)),
    floor = Math.min(0.5, Math.max(...list.map(share))),
    pull = (c) => (share(c) >= floor ? c.n : 0);
  return list.reduce((best, c, j) => (pull(c) > pull(list[best]) ? j : best), 0);
}
function launchOdds(site) {
  const x = launchSites[site],
    charm = 0.05 * (skill(0) - 1),
    big = clamp(x.big + charm, 0.05, 0.6),
    flat = clamp(x.flat - charm, 0.05, 0.6);
  return { big, flat, fine: 1 - big - flat };
}
// Once the year before the primaries is under way, the month sets the timing.
const launchLocked = () => runupOpen() || !!g.runup?.late;
// Opens launch day for a new campaign, or goes straight to the briefing.
function beginLaunch() {
  if (!g.launchPlan || g.scenario || g.stage || g.launchDay || !g.opening || general()) return openingBrief();
  g.launchDay = { done: false, site: 0, place: g.origin, timing: 1 };
  render();
  window.scrollTo(0, 0);
}
function pickLaunch(key, value) {
  if (!launchOpen()) return;
  const ok = { site: !!launchSites[value], timing: !!launchTiming[value], place: launchPlaces().includes(value) }[key];
  if (!ok || (key === "timing" && launchLocked())) return;
  g.launchDay[key] = value;
  const focused = document.activeElement?.id;
  render();
  if (focused) document.getElementById?.(focused)?.focus({ preventScroll: true });
}
function announceNow() {
  if (!launchOpen()) return;
  const day = g.launchDay,
    site = launchSites[day.site],
    odds = launchOdds(day.site),
    old = g.launchPlan,
    before = g.announcement,
    home = states[g.origin].code;
  applyLaunch(old, -1);
  g.launchPlan = { ...old, place: day.place, county: launchCounty(day.site, day.place), timing: day.timing };
  applyLaunch(g.launchPlan);
  if (day.place !== g.origin) g.boost[home] = (g.boost[home] || 0) + launchRules.skipHome;
  else if (site.home) g.boost[home] = (g.boost[home] || 0) + site.home;
  g.cash -= scaleCash(site.cost || 0);
  g.lastStop = day.place;
  const draw = Math.random();
  day.crowd = draw < odds.big ? 1 : draw < odds.big + odds.flat ? -1 : 0;
  g.m += day.crowd > 0 ? launchRules.big : day.crowd < 0 ? launchRules.flat : 0;
  day.done = true;
  g.announcement = launchHeadline(g.launchPlan);
  for (const list of [g.news, g.history]) {
    const i = list.indexOf(before);
    if (i >= 0) list[i] = g.announcement;
    else list.push(g.announcement);
  }
  g.clips.unshift([launchDate(day.timing), "Campaign launch", `${g.name} launches a presidential campaign in ${states[day.place].name}`]);
  g.matchups = null;
  render();
  window.scrollTo(0, 0);
  if (runupOpen()) runupLaunched();
  else openingBrief();
}
function launchNote() {
  const day = g.launchDay;
  if (!day?.done) return "";
  return `<p>${day.crowd > 0 ? `The crowd spills into the street, and every channel shows it. +${launchRules.big} momentum.` : day.crowd < 0 ? `Empty seats and a broken microphone lead the coverage. −${-launchRules.flat} momentum.` : "The speech goes smoothly and gets solid coverage."}</p>`;
}

function launchPage() {
  const day = g.launchDay,
    s = states[day.place],
    c = s.cs[launchCounty(day.site, day.place)],
    points = (n) => `${n < 0 ? "−" : "+"}${(Math.abs(n) * 100).toFixed(1).replace(".0", "")}`,
    group = (k) => liaisonGroups[k][0].toLowerCase(),
    percent = (n) => Math.round(n * 100) + "%",
    // Which round a state votes in, among those that hold contests.
    voting = rounds.filter((x) => x.length),
    card = (key, value, picked, title, body) =>
      `<button class="launchCard${picked ? " picked" : ""}" id="launch-${key}-${value}" aria-pressed=${picked} onclick="pickLaunch('${key}',${value})"><b>${title}</b>${body}</button>`,
    line = (text, tone = "") => `<span${tone ? ` class=${tone}` : ""}>${text}</span>`;
  const siteCards = launchSites
    .map((x, i) => {
      const odds = launchOdds(i);
      return card("site", i, i === day.site, x.name,
        line(x.note) +
          (x.plus == null
            ? line(`+${x.home * 100} extra points at home, if you launch there`, "good")
            : line(`Up to ${points(launchRules.gain)} points with ${group(x.plus)}`, "good") + line(`Up to ${points(launchRules.loss)} with ${group(x.minus)}`, "bad")) +
          (x.cost ? line(`Costs ${money(scaleCash(x.cost))}`, "bad") : "") +
          line(`${percent(odds.big)} big moment · ${percent(odds.flat)} flop`));
    })
    .join("");
  const placeCards = launchPlaces()
    .map((i) => {
      const x = states[i],
        round = voting.findIndex((list) => list.includes(x.code));
      return card("place", i, i === day.place, x.name,
        line([i === g.origin ? "Home" : "", round === 0 ? "Votes first" : `Votes ${dates[rounds.findIndex((l) => l.includes(x.code))]}`, `${x.del} delegates`].filter(Boolean).join(" · ")));
    })
    .join("");
  const timeCards = launchTiming
    .map((x, i) => {
      const t = launchTimes[i],
        cash = scaleCash(t[2]);
      if (launchLocked() && i !== day.timing) return "";
      return card("timing", i, i === day.timing, `${x.name} · ${launchDate(i)}`,
        line(`${cash < 0 ? "−" : "+"}${money(Math.abs(cash))}`, cash < 0 ? "bad" : "good") +
          (t[3] ? line(`+${t[3]} momentum`, "good") : "") +
          (t[4] ? line(`+${t[4]} fatigue`, "bad") : "") +
          (x.risk ? line(`Bad news ${Math.round(x.risk * 100)} points likelier each primary turn`, "bad") : "") +
          (x.trust ? line(x.trust < 0 ? `Your party’s senators and governors need ${-x.trust} less trust to endorse you in the primaries` : `Rivals reach your party’s officials first, so they need ${x.trust} more trust to endorse you in the primaries`, x.trust < 0 ? "good" : "bad") : ""));
    })
    .join("");
  $("main").innerHTML = `<section class="insider launchDay"><div class=hero><div class=label>${g.year - 1} · ${g.partyLabel} primary</div><h1>Launch day</h1></div>
 <article class=pad><p>You get one first impression. Choose the setting, the state and the moment.</p></article>
 <div class=insiderBar><div aria-live=polite><small>Your launch</small><b class=launchPick>${launchSites[day.site].name}, ${c.name}, ${s.code} · ${launchDate(day.timing)}</b></div><button class=gold onclick="announceNow()">Announce your run →</button></div>${runupOpen() ? `<p>${button("← Not yet", "cancelRunupLaunch()")}</p>` : ""}
 <div class=launchGrid><article class=pad><h2>Setting</h2><p>Voter effects last through the primaries. A big moment adds ${launchRules.big} momentum and a flop costs ${-launchRules.flat}. Charisma improves your odds.</p><div class=launchCards>${siteCards}</div></article>
 <div><article class=pad><h2>State</h2><p>+${launchRules.state * 100} points in the state and ${launchRules.county * 100} more in the county you visit. Launching away from home costs you ${-launchRules.skipHome * 100} point in ${states[g.origin].name}.</p><div class="launchCards places">${placeCards}</div></article>
 <article class=pad><h2>Timing</h2><div class=launchCards>${timeCards}</div></article></div></div></section>`;
}
