// Campaign money: loans, donor events and publishing your own polls. g.funds is missing until you use one.
const fundRules = {
  limit: 2000, // Most you can borrow, before inflation and your standing
  interest: 0.1,
  turns: 4, // Payments per loan. Every loan is due by Election Day, so there's no borrowing in the last week.
  missed: 3, // Momentum lost by missing a payment
  late: 0.1, // Added to each remaining payment you miss
  touch: 0.15, // National points lost for each step out of touch, in ordinary times
  steps: 10,
  poll: 300, // Raised by a published poll in a close state
  close: 0.12, // A bigger lead than this isn't news
  wrong: 4,
};
const donorEvents = [
  { name: "Backyard picnic", note: "Ten-dollar tickets and a lot of handshakes.", raise: 300, step: -2 },
  { name: "Donor dinner", note: "Fifty guests and a private room.", raise: 1000, step: 1, big: true },
  { name: "Black-tie gala", note: "A ballroom, a band and a photo line.", raise: 2400, step: 3, big: true },
];
const fundsOpen = () => !g.done && !g.watch && !g.gov && !g.stage && !g.convention;
const fundsState = () => (g.funds ??= { touch: 0 });
const smallDonorsOnly = () => (g.launchPlan?.money || defaultMoney)[1] === 0;

// Loans
const loanLimit = () => genCash(fundRules.limit * [0.6, 1, 1.5][g.standing ?? 1], 4);
const loanTurns = () => Math.min(fundRules.turns, 18 - g.t);
const loanPayment = (amount) => Math.round((amount * (1 + fundRules.interest)) / loanTurns());
const canBorrow = () => fundsOpen() && !g.funds?.loan && loanTurns() >= 2;
function borrow(share) {
  if (!canBorrow() || ![0.25, 0.5, 1].includes(share)) return;
  const amount = Math.round(loanLimit() * share);
  fundsState().loan = { amount, due: loanPayment(amount), left: loanTurns() };
  g.cash += amount;
  g.clips.unshift([dates[g.t], "Campaign wire", `${g.name}’s campaign takes out a ${money(amount)} loan`]);
  fundsDone(`${money(amount)} is in the bank. You owe ${money(g.funds.loan.due)} a turn for ${g.funds.loan.left} turns.`);
}
function repayLoan() {
  const loan = g.funds?.loan;
  if (!fundsOpen() || !loan || g.cash < loan.due * loan.left) return;
  g.cash -= loan.due * loan.left;
  g.funds.loan = null;
  fundsDone("Your loan is paid off.");
}

// Donor events. The more time you spend with big donors, the more out of touch you look.
const eventRaise = (i) => {
  const big = donorEvents[i].big ? ((g.launchPlan?.money || defaultMoney)[1] === 2 ? 1.2 : 1) * teamBonus("donors", 1) : 1;
  return Math.round(genCash(donorEvents[i].raise, 4) * big * ownDonors());
};
// Voters mind more when they want change: up to 2.5 times as much when the president is very unpopular.
const changeMood = () => (g.mood ? 1 + clamp((moodRules.neutral - g.mood.approval) / 8, 0, 1.5) : 1);
const touchCost = (steps) => (steps * fundRules.touch * changeMood()) / 100;
const fundsSupport = () => (g.funds?.touch ? -touchCost(g.funds.touch) : 0);
const canHost = (i) => fundsOpen() && !!donorEvents[i] && !!g.ap && !(donorEvents[i].big && smallDonorsOnly());
const touchAfter = (i) => clamp((g.funds?.touch || 0) + donorEvents[i].step, 0, fundRules.steps);
function hostEvent(i) {
  if (!canHost(i)) return;
  const raised = eventRaise(i),
    next = touchAfter(i);
  g.ap--;
  g.cash += raised;
  fundsState().touch = next;
  g.clips.unshift([dates[g.t], "Campaign trail", `${g.name} raises ${money(raised)} at a ${donorEvents[i].name.toLowerCase()}`]);
  fundsDone(`You raise ${money(raised)}.${next ? ` Looking out of touch now costs you ${(touchCost(next) * 100).toFixed(1)} points.` : ""}`);
}

// Publishing a private poll. It has to show you ahead, and it gets checked a turn later.
const pollLead = (r) => (r.v[0] - Math.max(...r.v.slice(1))) / (r.n || sum(r.v, (x) => x) || 1);
function privatePolls() {
  return states
    .map((s) => ({ s, a: g.surveyBook?.[[g.year, g.t, s.code].join("-")]?.internal }))
    .filter(({ s, a }) => a && !(general() ? g.final : g.primary)[s.code]);
}
const pollWorth = (lead) => {
  const share = (lead <= fundRules.close ? 1 : 0.5) * (g.funds?.doubted ? 0.5 : 1);
  return { cash: Math.round(genCash(fundRules.poll, 4) * share), m: Math.max(1, Math.round(2 * share)) };
};
const canPublishPoll = (code) => fundsOpen() && !g.funds?.poll && privatePolls().some(({ s, a }) => s.code === code && pollLead(a) > 0);
function publishPoll(code) {
  if (!canPublishPoll(code)) return;
  const { s, a } = privatePolls().find((x) => x.s.code === code),
    worth = pollWorth(pollLead(a));
  fundsState().poll = { code, lead: pollLead(a) };
  g.cash += worth.cash;
  g.m += worth.m;
  g.clips.unshift([dates[g.t], "Campaign wire", `${g.name}’s own poll claims a ${(pollLead(a) * 100).toFixed(1)}-point lead in ${s.name}`]);
  fundsDone(`Donors like what they see in ${s.name}. +${money(worth.cash)} and +${worth.m} momentum.`);
}

// Called at the end of each turn, after income arrives. Returns a line for the turn summary.
function fundsNews() {
  const f = g.funds,
    lines = [];
  if (!f) return "";
  if (f.loan) {
    if (g.cash >= f.loan.due) {
      g.cash -= f.loan.due;
      f.loan.left--;
      lines.push(f.loan.left ? `You make a ${money(f.loan.due)} loan payment.` : "You make your last loan payment.");
      if (!f.loan.left) f.loan = null;
    } else {
      f.loan.due = Math.round(f.loan.due * (1 + fundRules.late));
      g.m -= fundRules.missed;
      lines.push(`You miss a loan payment. −${fundRules.missed} momentum, and payments rise to ${money(f.loan.due)}.`);
      g.clips.unshift([dates[g.t], "Breaking", `${g.name}’s campaign misses a loan payment`]);
    }
  }
  if (f.poll) {
    const s = states[codes.indexOf(f.poll.code)],
      voted = (general() ? g.final : g.primary)[s.code],
      right = voted ? primaryWinner(voted) === 0 : pollLead(poll(s)) > 0;
    f.poll = null;
    if (!right) {
      f.doubted = true;
      g.m -= fundRules.wrong;
      lines.push(`${voted ? `You lose ${s.name}` : `An independent poll has you behind in ${s.name}`}, so the poll you published looks wrong. −${fundRules.wrong} momentum, and your next ones earn half as much.`);
    } else lines.push(`${voted ? `You win ${s.name}` : `An independent poll has you ahead in ${s.name}`}, backing up the poll you published.`);
  }
  // Voters slowly forget.
  f.touch = Math.max(0, f.touch - 1);
  return lines.join(" ");
}

function fundsDone(note) {
  clearToast(true);
  lastActionUndo = null;
  g.matchups = null;
  render();
  fundsDesk(note);
}
function fundsDesk(note = "") {
  const loan = g.funds?.loan,
    touch = g.funds?.touch || 0,
    polls = privatePolls(),
    now = touchCost(touch) * 100,
    label = (html, text) => html.replace("<button", `<button aria-label="${text}"`);
  const loanPart = loan
    ? `<p>You owe <b>${money(loan.due)}</b> a turn for ${loan.left} more turn${loan.left === 1 ? "" : "s"}, paid automatically. Missing one costs ${fundRules.missed} momentum.</p>${button(`Pay it all off · ${money(loan.due * loan.left)}`, "repayLoan()", !fundsOpen() || g.cash < loan.due * loan.left)}`
    : loanTurns() < 2
      ? "<p>It’s too close to Election Day for a new loan.</p>"
      : `<p>No action needed. You pay ${Math.round(fundRules.interest * 100)}% interest over ${loanTurns()} turns. Missing a payment costs ${fundRules.missed} momentum and raises the rest by ${Math.round(fundRules.late * 100)}%.</p><div class=venues>${[0.25, 0.5, 1]
          .map((share, i) => {
            const amount = Math.round(loanLimit() * share);
            return `<div class=venue><b>${["Small loan", "Medium loan", "The limit"][i]}</b><p class=good>+${money(amount)} now</p><p class=bad>−${money(loanPayment(amount))} a turn, ${loanTurns()} times</p>${label(button("Borrow", `borrow(${share})`, !canBorrow()), `Borrow ${money(amount)}`)}</div>`;
          })
          .join("")}</div>`;
  modal(
    "Campaign money",
    `<div class=invitation><small>${g.ap} action${g.ap === 1 ? "" : "s"} left · ${money(g.cash)}</small><h2>${note || "Money now, trouble later"}</h2><p>${note ? "" : "Every quick dollar here has a catch."}</p></div>
 <h3>Donor events</h3><p>Each costs 1 action. Time with big donors makes you look out of touch, and ads can’t fix it. ${changeMood() > 1.05 ? `<b>Voters want change, so it hurts ${changeMood().toFixed(1)} times as much right now.</b>` : "It hurts more when voters want change."} You recover one step each turn.</p>
 <div class=touchBar role=img aria-label="Out of touch: ${touch} of ${fundRules.steps}"><i style="width:${(touch / fundRules.steps) * 100}%"></i></div><p>Out of touch: <b>${touch} of ${fundRules.steps}</b>${touch ? ` · −${now.toFixed(1)} points nationally` : ""}</p>
 <div class=venues>${donorEvents
   .map((x, i) => {
     const change = (touchCost(touchAfter(i)) - touchCost(touch)) * 100;
     return `<div class=venue><b>${x.name}</b><p>${x.note}</p><p class=good>+${money(eventRaise(i))}</p>${x.big && smallDonorsOnly() ? "<p class=bad>Ruled out by your small-donor pledge</p>" : `<p class=${x.step < 0 ? "good" : "bad"}>${x.step < 0 ? `${-x.step} steps back in touch` : `${x.step} step${x.step === 1 ? "" : "s"} out of touch`}${Math.abs(change) >= 0.05 ? `, ${plusMinus(-change, 1)} points` : ""}</p>`}${label(button("Host it", `hostEvent(${i})`, !canHost(i)), `Host a ${x.name.toLowerCase()}`)}</div>`;
   })
   .join("")}</div>
 ${ownMoneyPart()}
 <h3>Loans</h3>${loanPart}
 <h3>Publish your own poll</h3><p>Free, once per turn, if a private poll from this turn has you ahead. After the turn, that state’s vote or an independent poll checks it. If you’re behind, you lose ${fundRules.wrong} momentum and donors trust your next polls half as much.</p>
 ${g.funds?.poll ? `<p><b>You published a poll of ${states[codes.indexOf(g.funds.poll.code)].name} this turn.</b></p>` : ""}${polls.length
   ? polls.map(({ s, a }) => {
       const lead = pollLead(a),
         worth = pollWorth(lead);
       return `<div class="row line vpRow"><span><b>${s.name}</b><br>${lead > 0 ? `Ahead by ${(lead * 100).toFixed(1)}` : `Behind by ${(-lead * 100).toFixed(1)}`} · each share ±${(98 / Math.sqrt(a.n)).toFixed(1)}${lead > 0 ? `<br>+${money(worth.cash)}, +${worth.m} momentum${lead > fundRules.close ? ". A big lead is old news" : ""}` : ""}</span>${label(button("Publish", `publishPoll('${s.code}')`, !canPublishPoll(s.code)), `Publish your ${s.name} poll`)}</div>`;
     }).join("")
   : `<p>You haven’t bought a private poll this turn.</p>${button("Order one →", "forecasts()", !fundsOpen())}`}`,
  );
}
