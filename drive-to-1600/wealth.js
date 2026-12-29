// The candidate's own money. g.wallet is missing on older saves, which then pay none of these costs.
// { left: savings and investments not yet used, home: home equity, put: total put into this campaign, old: the part voters forgot, bet: what you staked,
// blitz: { turn, runs: blitzes so far by state } }
const wealthRules = {
  unit: 1000, // Costs are counted per this much put in, before inflation: $15M in 2028
  points: 0.05, // National points lost per unit
  risk: 1, // Added chance of bad news per unit, in percentage points
  donors: 0.05, // Share of donations lost per unit
  most: 6, // Units after which the costs stop growing
  // Ads you buy yourself, without an action. Points added in each state, in the primaries and the fall.
  blitz: { price: [1000, 1500], states: [4, 6], points: [3, 1.2], repeat: 0.8 },
  modest: 2000, // Someone worth more than this can't inspire donors by risking it
  bet: { raise: 900, m: 3, risk: 4 }, // What donors send when you bet everything you own
  ruin: { cash: 600, m: 2 }, // What losing that bet takes from your next campaign
};
function newWallet(plan) {
  const savings = Math.max(0, Math.round(personalMoney(plan || {})) || 0),
    put = Math.round(savings * moneyEffect("own", plan?.money));
  return { left: savings - put + (plan?.account?.assets || 0), home: plan?.account?.home || 0, put };
}
const ownPut = () => (g.wallet ? g.wallet.put - (g.wallet.old || 0) : 0); // Money voters still hold against you
const wallet = () => (g.wallet ??= { ...newWallet(g.launchPlan), put: 0 });

// The price of a self-funded campaign, by how much you put in.
const wealthUnits = (put, year) => Math.min(wealthRules.most, put / scaleCash(wealthRules.unit, year));
const ownPoints = (put, year) => wealthRules.points * wealthUnits(put, year);
const ownRisk = (put, year) => (wealthRules.risk * wealthUnits(put, year)) / 100;
const ownSupport = () => -ownPoints(ownPut()) / 100;
const ownNews = () => ownRisk(ownPut()) + (g.wallet?.bet ? wealthRules.bet.risk / 100 : 0);
const ownDonors = (put = ownPut(), year) => 1 - wealthRules.donors * wealthUnits(put, year);
const buysElection = () => wealthUnits(ownPut()) >= 0.5;

function putIn(share) {
  const w = wallet(),
    amount = Math.round(w.left * share);
  if (!fundsOpen() || ![0.5, 1].includes(share) || amount < 1) return;
  w.left -= amount;
  w.put += amount;
  g.cash += amount;
  g.clips.unshift([dates[g.t], "Campaign wire", `${g.name} puts ${money(amount)} of personal money into the campaign`]);
  fundsDone(`You put in ${money(amount)} of your own.`);
}

// An ad blitz paid for by the candidate: the biggest states voting next, or the closest ones in the fall.
const blitzPrice = () => scaleCash(wealthRules.blitz.price[+general()]);
function blitzStates() {
  const most = wealthRules.blitz.states[+general()];
  if (general()) return closestStates(most);
  for (let t = g.t; t < 12; t++) {
    const list = (rounds[t] || []).map((code) => states[codes.indexOf(code)]).filter((s) => s && !g.primary[s.code]);
    if (list.length) return list.sort((a, b) => b.del - a.del).slice(0, most);
  }
  return [];
}
const blitzPoints = (s) => wealthRules.blitz.points[+general()] * wealthRules.blitz.repeat ** (g.wallet?.blitz?.runs[s.code] || 0) * persuasion();
const canBlitz = () => fundsOpen() && g.t < 18 && wallet().blitz?.turn !== g.t && wallet().left >= blitzPrice() && blitzStates().length > 0;
function ownBlitz() {
  if (!canBlitz()) return;
  const w = wallet(),
    list = blitzStates(),
    price = blitzPrice();
  w.left -= price;
  w.put += price;
  w.blitz ??= { runs: {} };
  for (const s of list) {
    g.boost[s.code] = (g.boost[s.code] || 0) + blitzPoints(s) / 100;
    w.blitz.runs[s.code] = (w.blitz.runs[s.code] || 0) + 1;
  }
  w.blitz.turn = g.t;
  g.clips.unshift([dates[g.t], "Campaign trail", `${g.name} pays for an ad blitz in ${list.map((s) => s.name).join(", ")}`]);
  fundsDone(`Your ads run in ${list.map((s) => s.name).join(", ")}.`);
}

// Betting everything. It raises little of your own, but donors answer it.
const betStake = () => wallet().left + wallet().home;
const isModest = () => betStake() + wallet().put <= wealthRules.modest;
const betRaise = () => genCash(wealthRules.bet.raise, 4);
const canBet = () => fundsOpen() && !!g.launchPlan && !!g.ap && !wallet().bet && isModest() && betStake() >= 50;
function betEverything() {
  if (!canBet()) return;
  const w = wallet(),
    stake = betStake(),
    raised = betRaise();
  Object.assign(w, { left: 0, home: 0, put: w.put + stake, bet: stake });
  g.ap--;
  g.cash += stake + raised;
  g.m += wealthRules.bet.m;
  g.clips.unshift([dates[g.t], "Breaking", `${g.name} puts everything on the line to keep running`]);
  fundsDone(`You put in your last ${money(stake)}, and small donors answer with ${money(raised)}.`);
}
// Winning the nomination answers some of the critics.
function forgetHalf() {
  if (g.wallet) g.wallet.old = g.wallet.put / 2;
}
// What happened to the bet, once the race is decided.
function betResult() {
  const bet = g.wallet?.bet;
  if (!bet) return "";
  return g.won
    ? `The campaign pays back the ${money(bet)} you risked.`
    : `You lose the ${money(bet)} you risked. Another run would start with ${money(scaleCash(wealthRules.ruin.cash, g.year + 4))} less and −${wealthRules.ruin.m} momentum.`;
}
// Four years later. Called after the new campaign's cash and momentum are set.
function nextWallet(before, won) {
  if (!before) return;
  if (before.bet && !won) {
    g.cash = Math.max(0, g.cash - scaleCash(wealthRules.ruin.cash));
    g.m -= wealthRules.ruin.m;
  }
  // You put a little aside between campaigns.
  g.wallet = { left: before.left + (before.bet && won ? before.bet : 0) + 150, home: before.home, put: 0 };
}

function ownMoneyPart() {
  if (!g.launchPlan && !g.wallet) return "";
  const w = wallet(),
    held = ownPut(),
    big = wealthUnits(w.left) >= 0.1,
    costs = (put) => {
      const list = [
        [ownPoints(put) - ownPoints(held), (x) => `−${x.toFixed(1)} points nationally`, 0.05],
        [(ownRisk(put) - ownRisk(held)) * 100, (x) => `+${Math.round(x)}% bad news chance`, 0.5],
        [(ownDonors(held) - ownDonors(put)) * 100, (x) => `−${Math.round(x)}% from donors`, 0.5],
      ].filter(([x, , least]) => x >= least);
      return list.length ? list.map(([x, text]) => `<p class=bad>${text(x)}</p>`).join("") : "<p>Too little for voters to mind</p>";
    },
    cards = (big ? [0.5, 1] : [1]).map((share) => {
      const amount = Math.round(w.left * share);
      return `<div class=venue><b>${share === 1 ? "All of it" : "Half"}</b><p class=good>+${money(amount)}</p>${costs(held + amount)}${button("Put it in", `putIn(${share})`, !fundsOpen() || amount < 1).replace("<button", `<button aria-label="Put in ${money(amount)} of your own"`)}</div>`;
    });
  if (w.left >= blitzPrice()) {
    const list = blitzStates();
    if (list.length)
      cards.unshift(
        `<div class=venue><b>Buy an ad blitz</b><p>Ads in ${list.map((s) => s.code).join(", ")}. Once a turn, no action.</p><p class=good>+${Math.max(...list.map(blitzPoints)).toFixed(1)} points in ${list.length === 1 ? "that state" : "each state"}${list.some((s) => w.blitz?.runs[s.code]) ? ", less where you’ve run one" : ""}</p><p class=bad>−${money(blitzPrice())} of your own</p>${costs(held + blitzPrice())}${w.blitz?.turn === g.t ? "<p>Done for this turn.</p>" : ""}${button("Buy the ads", "ownBlitz()", !canBlitz())}</div>`,
      );
  }
  if (isModest() && !w.bet && betStake() >= 50)
    cards.push(
      `<div class=venue><b>Bet everything</b><p>Your savings${w.home ? " and your home" : ""}. Once per campaign, 1 action.</p><p class=good>+${money(betStake())} of yours, +${money(betRaise())} from small donors, +${wealthRules.bet.m} momentum</p><p class=bad>+${wealthRules.bet.risk}% bad news chance</p><p class=bad>If you lose, your next run starts with ${money(scaleCash(wealthRules.ruin.cash, g.year + 4))} less and −${wealthRules.ruin.m} momentum</p>${button("Bet everything", "betEverything()", !canBet())}</div>`,
    );
  const now = ownPoints(held);
  return `<h3>Your personal money</h3><p>${w.left ? `You have <b>${money(w.left)}</b> left${w.home ? ` and ${money(w.home)} in your home` : ""}.` : w.home ? `Your savings are gone. You have ${money(w.home)} in your home.` : "You have nothing left to put in."}${w.put ? ` You’ve put in ${money(w.put)}${now >= 0.05 ? `, which costs you ${now.toFixed(1)} points nationally` : ""}.` : ""}${w.bet ? " <b>You’ve bet everything on this race.</b>" : big ? g.fall ? " Using it takes no action, but the costs last until Election Day." : " Using it takes no action. The costs last, but half of them fade if you win the nomination." : ""}</p>${w.left || cards.length > 1 ? `<div class=venues>${(w.left ? cards : cards.slice(1)).join("")}</div>` : ""}`;
}
