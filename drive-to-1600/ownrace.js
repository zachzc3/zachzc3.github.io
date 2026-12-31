// The player's own seat on midterm night. g.midterm.own is missing for candidates who hold no elected seat,
// and for older saves.
const ownRules = {
  luck: 8, // Points the result can land either side of the forecast
  hard: 4, // Points gained by campaigning hard
  hardCost: 400, // Its cost, before inflation
  allies: -4, // Points lost by campaigning for others
  allyInfluence: 2,
  allyMomentum: 1,
  retireCash: 250, // Raised by leaving office early to prepare, before inflation
  lostMomentum: -4,
  lostInfluence: -3,
  lostHome: -0.02,
};
// By office: how much the state's usual lean and the national mood count, then the incumbent's edge in points.
const ownOffices = {
  0: { kind: "G", role: "Governor", lean: 0.6, swing: 0.6, edge: 8 },
  1: { kind: "S", role: "Senator", lean: 0.9, swing: 0.8, edge: 5 },
  4: { kind: "H", role: "House", lean: 1, swing: 1, edge: 4 },
};
const ownSide = () => (g.p ? -1 : 1);
const ownOffice = () => ownOffices[g.launchPlan?.resume];
const ownSeats = () => g.offices[g.origin];

function setupOwnRace() {
  const office = ownOffice(),
    code = states[g.origin]?.code;
  if (!office || !code || code === "DC") return;
  const last = g.launchPlan.career?.at(-1),
    start = last?.[2];
  // Someone who left office before the midterm has no seat to defend.
  if (start != null && start + last[1] < g.year - 1) return;
  const year = midtermYear(),
    seats = ownSeats().map((x, j) => ({ x, j })).filter(({ x }) => x.role.startsWith(office.role)),
    votes = ({ x, j }) => (g.realStart && office.kind !== "H" ? midtermStatewide.some(([c, k]) => c === code && k === j) : seatUp(x, j, year)),
    up = seats.filter(votes).map(({ j }) => j),
    off = seats.filter((s) => !votes(s)).map(({ j }) => j),
    mine = up.find((j) => isBlue(ownSeats()[j].party) === !g.p);
  g.midterm.own = {
    kind: office.kind,
    up,
    off,
    j: office.kind === "H" ? mine ?? up[0] : up[0] ?? off[0],
    first: start != null && start > year,
    effort: 0,
  };
}
const ownIsUp = () => !!g.midterm?.own && g.midterm.own.up.includes(g.midterm.own.j);
const ownRetires = () => ownIsUp() && g.midterm.own.effort === 3;
function pickOwnSeat(j) {
  const own = g.midterm?.own;
  if (!own || g.midterm.races || ![...own.up, ...own.off].includes(j)) return;
  own.j = j;
  render();
}
function pickOwnEffort(i) {
  const own = g.midterm?.own;
  if (!own || g.midterm.races || (i === 3 && (own.kind === "H" || own.first))) return;
  if (i === 1 && g.cash < scaleCash(ownRules.hardCost)) return;
  own.effort = i;
  render();
}
// Expected margin for the player, in points, given the national Democratic lead. `seatMargin` is the district's own.
function ownForecast(lead, seatMargin = null) {
  const own = g.midterm.own,
    { lean, swing, edge } = ownOffice(),
    s = states[g.origin],
    share = sum(s.cs, (c) => c.d * c.n) / sum(s.cs, (c) => c.n);
  // The state's lean comes from 2024, when Republicans won the national vote by about 1.5 points.
  const base = seatMargin ?? (share - 0.5) * 200 * lean + (lead + (g.world ? 0 : 1.5)) * swing;
  return base * ownSide() + (own.first ? 0 : edge) + [0, ownRules.hard, ownRules.allies, 0][own.effort];
}
// A House district's 2026 margin, moved to another national climate.
function ownDistrict(lead) {
  const own = g.midterm.own,
    code = states[g.origin].code;
  if (own.kind !== "H" || !g.realStart) return null;
  const n = own.up.indexOf(own.j),
    row = midtermHouse[code][n];
  return (row || houseMapChosen() ? districtMargin(code, n) : isBlue(ownSeats()[own.j].party) ? 30 : -30) + lead - midtermRules.real2026;
}
const averageLead = () => (g.presidentParty === 0 ? 1 : -1) * midtermRules.average;
const forecastText = (x) => (Math.abs(x) < 1 ? "a toss-up" : `you ${x > 0 ? "ahead" : "behind"} by about ${Math.round(Math.abs(x))}`);
function ownRacePanel() {
  const own = g.midterm.own;
  if (!own) return "";
  const s = states[g.origin],
    year = midtermYear(),
    seats = ownSeats(),
    seatYear = (j) => {
      let y = year + 1;
      while (!seatUp({ ...seats[j], you: true }, j, y)) y++;
      return y;
    };
  let seatChoice = "";
  if (own.kind === "S" && own.up.length && own.off.length)
    seatChoice = `<div class=stances>${[...own.up, ...own.off]
      .map((j) =>
        button(
          own.up.includes(j)
            ? `<b>${own.j === j ? "✓ " : ""}My seat is up in ${year}</b><span>You’re on the ballot tonight, with something to win and something to lose.</span>`
            : `<b>${own.j === j ? "✓ " : ""}My seat is up in ${seatYear(j)}</b><span>You sit this election out. Nothing changes.</span>`,
          `pickOwnSeat(${j})`,
        ).replace("<button", `<button aria-pressed=${own.j === j}`),
      )
      .join("")}</div>`;
  if (own.kind === "H" && own.up.length > 1)
    seatChoice = `<label>Your district<select onchange="pickOwnSeat(+this.value)">${own.up.map((j) => `<option value=${j} ${own.j === j ? "selected" : ""}>${s.name} ${seats[j].role}</option>`).join("")}</select></label>`;
  const title = { G: "governor", S: "U.S. senator", H: "U.S. representative" }[own.kind];
  if (!ownIsUp())
    return `<article class=pad><h2>Your seat</h2><p>You’re ${s.name}’s ${title}. Your seat isn’t up until ${seatYear(own.j)}${own.up.length ? "" : `, because ${s.name} has no ${own.kind === "S" ? "Senate" : "governor’s"} race in ${year}`}.</p>${seatChoice}</article>`;
  const hardCost = scaleCash(ownRules.hardCost);
  const efforts = [
    ["Run a normal race", "Balance your own race with everything else.", "No cost"],
    ["Campaign hard at home", "Spend early money to protect your seat.", `+${ownRules.hard} pts in your race · −${money(hardCost)}`],
    ["Campaign for allies", "Travel for other candidates and build favors in the party.", `−${-ownRules.allies} pts in your race · +${ownRules.allyInfluence} influence in 2027 · +${ownRules.allyMomentum} momentum`],
    ["Don’t run again", "Leave office and start preparing for president. You launch as a former officeholder.", `+${money(scaleCash(ownRules.retireCash))} · No race to win or lose`],
  ].filter((_, i) => i < 3 || (own.kind !== "H" && !own.first));
  const real = g.realStart ? `With the real ${year} climate, forecasts have ${forecastText(ownForecast(midtermRules.real2026, ownDistrict(midtermRules.real2026)))}. ` : "";
  const usual = own.kind === "H" && !g.realStart ? "" : `On an average simulated night, ${forecastText(ownForecast(averageLead(), ownDistrict(averageLead())))}.`;
  return `<article class=pad><h2>Your own race</h2><p>You’re ${own.first ? "running to become" : ""} ${s.name}’s ${title}, and you’re on the ballot.${own.kind === "H" ? " Every House seat is up." : ""} Winning adds 2 momentum, or 3 if you win by 10 points. Losing costs ${-ownRules.lostMomentum} momentum, ${-ownRules.lostInfluence} influence and 2 points at home, and you launch as a former officeholder.</p>${seatChoice}<div class=stances>${efforts
    .map(([name, note, effect], i) =>
      button(`<b>${own.effort === i ? "✓ " : ""}${name}</b><span>${note}</span><small>${effect}</small>`, `pickOwnEffort(${i})`, i === 1 && g.cash < hardCost).replace("<button", `<button aria-pressed=${own.effort === i}`),
    )
    .join("")}</div>${own.effort === 3 ? "" : `<p>${real}${usual} Results can land ${ownRules.luck} points either way.</p>`}</article>`;
}
// Puts the player in their seat, or in tonight's race for it.
function runOwnRace(races, lead) {
  const own = g.midterm.own;
  if (!own || ownRetires()) return settleOwnRace(null);
  const seat = ownSeats()[own.j],
    me = { name: g.name, party: g.p ? "R" : "D" };
  if (!ownIsUp()) {
    Object.assign(seat, me, { you: true });
    return;
  }
  const race = races.find((r) => r.code === seat.code && r.j === own.j),
    rivalIsWinner = isBlue(race.party) !== isBlue(me.party),
    rival = rivalIsWinner
      ? { name: race.name, party: race.party }
      : { name: race.loser || officialName(g.origin * 40 + own.j + 1200), party: race.loserParty || (g.p ? "D" : "R") };
  const district = own.kind === "H" ? (g.realStart ? ownDistrict(lead) : race.margin) : null,
    mine = roundMargin(ownForecast(lead, district) + triangle() * ownRules.luck),
    won = mine > 0;
  const winner = won ? me : rival;
  Object.assign(seat, winner, { you: won });
  if (!won) delete seat.you;
  Object.assign(race, winner, { loser: won ? rival.name : me.name, margin: roundMargin(mine * ownSide()), held: own.first ? race.held : me.party, you: true });
  race.at = callHour(race.code, race.margin);
  settleOwnRace(mine);
}
// Costs are paid tonight. Momentum arrives with the campaign, after the count.
function settleOwnRace(mine) {
  const own = g.midterm.own;
  if (!own) return;
  own.influence = 0;
  own.momentum = 0;
  if (own.effort === 1) g.cash -= scaleCash(ownRules.hardCost);
  if (own.effort === 2) {
    own.influence += ownRules.allyInfluence;
    own.momentum += ownRules.allyMomentum;
  }
  if (mine == null) {
    own.out = true;
    g.cash += scaleCash(ownRules.retireCash);
    return;
  }
  own.margin = mine;
  own.won = mine > 0;
  own.out = !own.won;
  own.momentum += own.won ? (mine >= 10 ? 3 : 2) : ownRules.lostMomentum;
  if (!own.won) own.influence += ownRules.lostInfluence;
}
function finishOwnRace() {
  const own = g.midterm.own;
  if (!own || own.applied) return;
  own.applied = true;
  g.m += own.momentum || 0;
  if (own.margin != null) {
    const s = states[g.origin];
    if (own.won && !g.midterm.auto) award("homeSeat");
    if (!own.won) g.boost[s.code] = (g.boost[s.code] || 0) + ownRules.lostHome;
    g.history.push(`${midtermYear()} · ${own.won ? "Won" : "Lost"} the ${s.name} ${ownRaceName()} race by ${Math.abs(own.margin).toFixed(1)} points`);
  }
  if (own.out && g.announcement) {
    const name = resumes[g.launchPlan.resume][0],
      former = formerTitle(name),
      before = g.announcement;
    g.announcement = before.replace(`${name} ${g.name}`, `${former} ${g.name}`);
    for (const list of [g.news, g.history]) {
      const i = list.indexOf(before);
      if (i >= 0) list[i] = g.announcement;
    }
  }
}
const ownRaceName = () => ({ G: "governor", S: "Senate", H: "House" })[g.midterm.own.kind];
const formerTitle = (title) => "Former " + title.replace(/^[A-TV-Z]/, (x) => x.toLowerCase());
// The résumé title shown in the campaign, such as "Former governor" after a loss.
const heldTitle = (title) => (g.midterm?.own?.out && g.midterm.done ? formerTitle(title) : title);
function ownRaceCard() {
  const own = g.midterm.own,
    race = g.midterm.races.find((r) => r.you);
  if (!own || !race) return "";
  const s = states[g.origin],
    called = race.at <= g.midterm.hour,
    closed = g.midterm.hour >= closing[race.code],
    rival = own.won ? race.loser : race.name,
    effects = [`${own.momentum < 0 ? "−" : "+"}${Math.abs(own.momentum)} momentum`, own.influence ? `${own.influence < 0 ? "−" : "+"}${Math.abs(own.influence)} influence in ${g.year - 1}` : "", own.won ? "" : "−2 points at home"].filter(Boolean).join(" · ");
  return `<article class="pad ownRace${called ? (own.won ? " won" : " lost") : ""}" aria-live=polite><small>Your race · ${s.name} ${ownRaceName()}</small><h2>${called ? (own.won ? `You win by ${own.margin.toFixed(1)} points` : `You lose by ${Math.abs(own.margin).toFixed(1)} points`) : closed ? "Too close to call" : "Polls are still open"}</h2><p>${g.name} against ${rival}${called ? " · " + effects : ""}</p></article>`;
}
// Leaves the player's seat to a successor from the same party.
function vacateOwnSeat() {
  g.offices?.forEach((list, i) =>
    list.forEach((x, j) => {
      if (!x.you) return;
      delete x.you;
      x.name = officialName(i * 40 + j + 1700);
      x.contact = 0;
      x.backing = false;
    }),
  );
}
