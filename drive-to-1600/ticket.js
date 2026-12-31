// The vice presidential shortlist. g.vp holds who you're considering, g.running the person you picked.
// Rivals are fictional, so vetting can find problems in their past. Officials are fictional too,
// but the game never invents a scandal for them, because saves from before campaign85 hold real names. Keys: "p2" is a rival, "15-0" an official.
const vpRules = {
  slots: 3,
  fee: 200, // Vetting cost, before inflation
  opens: 2, // First turn the shortlist appears
  debate: 16, // Turn of the vice presidential debate
  governor: 0.035,
  senator: 0.025,
  exposed: 0.015, // Home-state help left after a hidden problem comes out
  hit: 6,
  ready: 1,
  snubShare: 0.25,
  snub: 2,
};
const vpList = () => (g.vp?.list || []).filter((key) => vpPerson(key));
const vpSeen = (key) => g.vp?.seen?.[key] || {};
const vpFee = () => scaleCash(vpRules.fee);
const vpRoll = (n) => noise(n * 13 + g.year + 907) + 0.5;
const vpActive = () => !g.done && !g.watch && !g.gov && !g.stage;
// Someone promised a Cabinet job can't also be your running mate.
const vpPromised = (name) => commitments().some((d) => d.kind === "role" && !d.broken && d.name === name);
function vpShare(i) {
  const all = totals();
  return all[i + 1] / Math.max(1, sum(all, (x) => x));
}
const vpDelegates = (i) => fmt(totals()[i + 1]) + (totals()[i + 1] === 1 ? " delegate" : " delegates");
// A rival who quit and endorsed another rival has already sent their delegates there.
const vpEndorsedRival = (i) => !g.people[i].active && g.people[i].endorse > 0;
// Whether picking this rival brings their delegates on a contested ballot.
const vpBrings = (i) => !leadsYou(i) && !vpEndorsedRival(i);

// Everything known and unknown about one person, or null if they can't join the ticket.
function vpPerson(key) {
  if (String(key)[0] === "p") {
    const i = +key.slice(1),
      p = g.people[i];
    if (!p || g.pledge === i || vpPromised(p.name)) return null;
    const share = vpShare(i);
    return {
      key, i, name: p.name, age: p.age, code: p.home, job: p.job, rival: true,
      busy: p.active && !g.convention,
      home: vpRules.governor,
      unity: share >= 0.25 ? 3 : share >= 0.1 ? 2 : 1,
      risk: clamp((100 - (p.trust ?? 60)) / 100, 0.1, 0.6),
      problem: p.risk || "an undisclosed business debt",
      ready: clamp(Math.round((p.charm - 70) / 10 + vpRoll(i + 40) * 3 - 1.5), -3, 3),
    };
  }
  const [i, j] = key.split("-").map(Number),
    x = g.offices[i]?.[j];
  if (!x || x.you || !x.backing || !allied(x) || i === g.origin || !["Governor", "Senator"].includes(x.role) || vpPromised(x.name)) return null;
  return {
    key, name: x.name, code: x.code, job: x.role,
    home: x.role === "Governor" ? vpRules.governor : vpRules.senator,
    unity: 0,
    risk: 0,
    ready: clamp(Math.floor(vpRoll(i * 9 + j + 100) * 7) - 3, -3, 3),
  };
}
const vpProblem = (x) => x.rival && vpRoll(x.i + 70) < (vpSeen(x.key).risk ?? x.risk);
const vpPool = () => [
  ...g.people.map((_, i) => "p" + i),
  ...g.offices.flat().filter((x) => x.backing && !x.role.startsWith("House")).map((x) => x.id),
].filter((key) => vpPerson(key));
// Your strongest rival expects a call.
function vpRunnerUp() {
  const i = leaderIndex(totals().slice(1));
  return vpShare(i) >= vpRules.snubShare && vpPerson("p" + i) ? "p" + i : null;
}

function vpToggle(key) {
  if (!vpActive() || general() || !vpPerson(key)) return;
  const list = vpList();
  g.vp ??= { list: [], seen: {} };
  if (list.includes(key)) g.vp.list = list.filter((k) => k !== key);
  else if (list.length < vpRules.slots) g.vp.list = [...list, key];
  vpRefresh();
}
function vpCanCheck(key, vet) {
  const x = vpPerson(key),
    seen = vpSeen(key);
  return !!x && vpActive() && !general() && !x.busy && vpList().includes(key) &&
    (vet ? x.rival && !seen.vetted && g.cash >= vpFee() : !seen.met && g.ap > 0);
}
function vpVet(key) {
  if (!vpCanCheck(key, true)) return;
  g.cash -= vpFee();
  // The odds are fixed once you look, so a later change in trust can't undo what you found.
  g.vp.seen[key] = { ...vpSeen(key), risk: vpPerson(key).risk, vetted: true };
  vpRefresh();
}
function vpInterview(key) {
  if (!vpCanCheck(key, false)) return;
  g.ap--;
  g.vp.seen[key] = { ...vpSeen(key), met: true };
  vpRefresh();
}
function vpRefresh() {
  clearToast(true);
  lastActionUndo = null;
  render();
  if (!g.convention) ticketDesk();
}

function vpCard(key) {
  const x = vpPerson(key),
    seen = vpSeen(key),
    found = seen.vetted && vpProblem(x),
    contested = g.convention && Math.max(...totals()) < majority(),
    points = (n) => (n ? plusMinus(n, 0) : "0");
  const good = [`${(x.home * 100).toFixed(1)} points in ${states[codes.indexOf(x.code)].name}`];
  if (x.unity) good.push(`${x.unity} momentum for uniting the party`);
  if (contested && x.rival && vpBrings(x.i)) good.push("Brings " + vpDelegates(x.i));
  if (seen.vetted && !found) good.push("Vetted. Nothing to worry about");
  const bad = [];
  if (found) bad.push(`Vetting found ${x.problem}. You can prepare for it: −${vpRules.ready} momentum`);
  else if (x.rival && !seen.vetted) bad.push(`${Math.round(x.risk * 100)}% chance of a hidden problem. If it comes out: −${vpRules.hit} momentum, and home-state help falls to ${(vpRules.exposed * 100).toFixed(1)} points`);
  if (!x.rival) bad.push("No party unity bonus" + (contested ? " and no delegates" : ""));
  else if (contested && leadsYou(x.i)) bad.push("Won more delegates than you, so won’t bring them");
  else if (contested && vpEndorsedRival(x.i)) bad.push(`Endorsed ${g.people[g.people[x.i].endorse - 1].name}, so their delegates stay with ${g.people[g.people[x.i].endorse - 1].name}`);
  const debate = `VP debate: ${seen.met ? points(x.ready) + " momentum" : "−3 to +3 momentum. Interview to find out"}`;
  return `<div class="hire vpCard">${portrait(x.name, x.age)}<div><b>${x.name}</b><small>${x.job} · ${x.code}</small>${good.map((t) => `<p class=good>${t}</p>`).join("")}${bad.map((t) => `<p class=bad>${t}</p>`).join("")}<p>${debate}</p>${x.busy ? "<p>Still running against you. Available after they quit or at the convention.</p>" : ""}</div><div class=vpActions>${
    x.rival ? button(seen.vetted ? "✓ Vetted" : `Vet · ${money(vpFee())}`, `vpVet('${key}')`, !vpCanCheck(key, true)) : ""
  }${button(seen.met ? "✓ Interviewed" : "Interview · 1 action", `vpInterview('${key}')`, !vpCanCheck(key, false))}${button("Remove", `vpToggle('${key}')`)}${
    g.convention ? button("Choose →", `nominate('${key}')`).replace("<button", `<button class=gold aria-label="Choose ${x.name} as your running mate"`) : ""
  }</div></div>`;
}
// The shortlist and everyone who could join it. Used at the convention and on the shortlist page.
function vpBoard() {
  const list = vpList(),
    full = list.length >= vpRules.slots,
    runner = vpRunnerUp(),
    others = vpPool().filter((key) => !list.includes(key));
  return `${runner ? `<p class=vpNote><b>${vpPerson(runner).name}</b> has won ${pct(vpShare(vpPerson(runner).i))} of delegates and expects the job. Choosing anyone else costs ${vpRules.snub} momentum.</p>` : ""}
 ${list.length ? `<div class=hires>${list.map(vpCard).join("")}</div>` : "<p>Your shortlist is empty. Add up to three people below.</p>"}
 <h3>Who you could add</h3>${full ? "<p>Your shortlist is full. Remove someone to add another.</p>" : ""}
 ${others
   .map((key) => {
     const x = vpPerson(key);
     return `<div class="row line vpRow"><span><b>${x.name}</b><br>${x.job} · ${x.code} · ${x.rival ? vpDelegates(x.i) + (x.busy ? " · still running" : "") : "endorsed you"}</span>${button("Add", `vpToggle('${key}')`, full).replace("<button", `<button aria-label="Add ${x.name} to your shortlist"`)}</div>`;
   })
   .join("")}
 <p>Governors and senators of your party can join once they endorse you, unless they’re from your home state or you’ve promised them a Cabinet job.</p>`;
}
function ticketDesk() {
  if (general()) {
    const r = g.running;
    if (!r) return;
    return modal(
      "Your running mate",
      `<div class=invitation><small>${r.job} · ${r.code}</small><h2>${r.name}</h2><p>${plusMinus(r.home * 100, 1)} points in ${states[codes.indexOf(r.code)].name}</p></div>
 <p>${r.debated ? `Vice presidential debate: ${r.ready ? plusMinus(r.ready, 0) : "0"} momentum.` : `The vice presidential debate is on ${dates[vpRules.debate]}. ${r.met ? `Expect ${r.ready ? plusMinus(r.ready, 0) : "0"} momentum.` : "You didn’t interview them, so it could go either way."}`}</p>
 <p>${r.broke ? `Reporters found ${r.problem}.` : r.known ? `You prepared for ${r.problem}, so it did little damage.` : r.vetted ? "Vetting found nothing to worry about." : r.rival ? "You didn’t vet them. A hidden problem could still come out." : "Already well known in public office."}</p>`,
    );
  }
  modal(
    "Vice president shortlist",
    `<div class=invitation><small>${g.ap} action${g.ap === 1 ? "" : "s"} left · ${money(g.cash)}</small><h2>${vpList().length} of ${vpRules.slots} on your shortlist</h2><p>Vetting costs money and an interview costs an action. You can also wait until the convention, where interviews use actions from your first week of the fall campaign. That’s when you make the pick.</p></div>${vpBoard()}`,
  );
}

// Called once the nomination is won. Returns the person, before the race moves to the fall.
function joinTicket(key, snubbed) {
  const x = vpPerson(key),
    seen = vpSeen(key),
    problem = vpProblem(x);
  g.running = {
    key, name: x.name, job: x.job, code: x.code, rival: !!x.rival, home: x.home, ready: x.ready,
    met: !!seen.met, vetted: !!seen.vetted,
    problem: problem ? x.problem : null,
    known: problem && !!seen.vetted,
    // An unvetted problem comes out in the last four weeks.
    breaks: problem && !seen.vetted ? 14 + Math.floor(Math.random() * 4) : null,
  };
  const change = x.unity - (g.running.known ? vpRules.ready : 0) - (snubbed ? vpRules.snub : 0);
  if (snubbed) g.clips.unshift([g.year, "Convention floor", `${snubbed} is passed over for vice president · −${vpRules.snub} momentum`]);
  return change;
}
// Fall news about your running mate. Returns a line for the turn summary.
function ticketNews() {
  const r = g.running,
    lines = [];
  if (!r || !general()) return "";
  if (r.breaks === g.t) {
    r.broke = true;
    r.breaks = null;
    r.home = vpRules.exposed;
    g.m -= vpRules.hit;
    lines.push(`Reporters find ${r.problem} in ${r.name}’s past. −${vpRules.hit} momentum.`);
  }
  if (g.t === vpRules.debate && !r.debated) {
    r.debated = true;
    g.m += r.ready;
    lines.push(`${r.name} takes part in the vice presidential debate. ${r.ready ? plusMinus(r.ready, 0) + " momentum." : "Neither side gains."}`);
  }
  return lines.join(" ");
}
// A governor or senator who becomes vice president leaves the old seat to a successor from the same party.
function seatVicePresident() {
  if (!g.running || g.running.rival) return;
  const [i, j] = g.running.key.split("-").map(Number),
    x = g.offices[i]?.[j];
  if (!x || x.name !== g.running.name) return;
  x.name = officialName(i * 40 + j + 2300);
  x.contact = 0;
  x.backing = false;
  g.clips.unshift([g.year, "Statehouse", `${x.name} takes over ${g.running.name}’s ${x.role === "Governor" ? "job as governor" : "Senate seat"} in ${states[i].name}`]);
}
