// Murky money: offers that can turn a campaign around or come out later. g.shady is missing until the first offer.
// Every donor is made up. Never name a real person, company or country, and never accuse a real official.
// g.shady = { count, last, offer, deals, scandal, rival }. A deal is dirty or clean from the start, and only a check reveals which.
const shadyRules = {
  first: 1, // Offers arrive between these turns
  last: 16,
  most: 3, // Per campaign
  gap: 2, // Turns between offers
  chance: 0.16,
  broke: 0.35, // Chance when you're short of cash
  low: 900, // What counts as short, before inflation
  fall: 3, // Fall offers are this much bigger
  momentum: 4, // Lost the day a story breaks
  pledge: 1.25, // It hurts more if you promised clean money
  soften: 0.75, // Share of the damage left with a communications director
  back: 1.1, // Returning money early costs this much
  returned: 0.3, // Share of the risk left after returning it
  carry: 0.5, // Share of a primary scandal that lasts into the fall
  rivalTakes: 0.35, // Chance a rival takes money you simply turn down
  rivalCaught: 0.05, // Per turn
  rivalHit: 0.8, // Points you gain if your fall opponent is caught
  late: 0.3, // Chance a buried secret surfaces after you win
  lateHit: 6, // Approval it costs
};
// dirty: chance something is wrong. rate: chance per turn that it comes out if so. hit: points lost.
const shadyOffers = [
  { name: "A committee nobody has heard of", from: "a committee with no website and no named donors", note: "It wants to pay for your ads. It won’t say who is behind it.", cash: 2000, dirty: 0.5, rate: 0.045, hit: 1.8, clean: "The donors are real people who wanted privacy.", bad: "The committee is a front that hides who is paying.", news: "Reporters trace a secretive committee’s money to" },
  { name: "Checks from one employer", from: "thousands of workers at one company", note: "They all gave the legal limit in the same week.", cash: 1200, dirty: 0.7, rate: 0.045, hit: 2, clean: "The workers say they gave on their own.", bad: "The owner paid them all back, which is illegal.", news: "Workers say their boss paid for their donations to" },
  { name: "A friend overseas", from: "a middleman with overseas clients", note: "He says the money is American. His clients aren’t.", cash: 4000, dirty: 0.8, rate: 0.06, hit: 3.5, clean: "The money comes from his own American business.", bad: "The money comes from abroad, which is illegal.", news: "Investigators follow foreign money to" },
];
const shadyOpen = () => fundsOpen() && !g.scenario && g.t < 18;
const shadyCash = (i) => genCash(shadyOffers[i].cash, shadyRules.fall);
const shadyShort = () => g.cash < genCash(shadyRules.low, shadyRules.fall);
const cleanPledge = () => {
  const [pac, donors] = g.launchPlan?.money || defaultMoney;
  return pac === 0 || donors === 0;
};
const shadyHit = (i) => shadyOffers[i].hit * (cleanPledge() ? shadyRules.pledge : 1) * (g.staff.includes(2) ? shadyRules.soften : 1);
// What you know: certain after a check. Otherwise, each quiet turn makes trouble a little less likely.
function shadyDoubt(deal) {
  if (deal.checked) return deal.dirty ? 1 : 0;
  const { dirty, rate } = shadyOffers[deal.i],
    quiet = dirty * (1 - rate) ** (deal.turns || 0);
  return quiet / (quiet + 1 - dirty);
}
// Chance it comes out by Election Day, as far as you can tell.
const shadyOdds = (deal) => shadyDoubt(deal) * (1 - (1 - shadyOffers[deal.i].rate * (deal.returned ? shadyRules.returned : 1)) ** Math.max(0, 18 - g.t));

// National points, for the vote model.
function shadySupport() {
  const { scandal, rival } = g.shady || {};
  return ((scandal ? scandal.effect * (general() && scandal.turn < 12 ? shadyRules.carry : 1) : 0) + (general() && rival?.turn >= 12 ? shadyRules.rivalHit : 0)) / 100;
}

// Called at the end of each turn, after income arrives and before the date moves on. Returns a line for the turn summary.
function shadyNews() {
  if (g.scenario || g.watch) return "";
  const lines = [];
  if (g.shady?.offer) {
    lines.push("You never answered the offer, so it’s gone.");
    lines.push(shadyRival(g.shady.offer.i));
    g.shady.offer = null;
  }
  if (g.shady?.scandal && !g.shady.scandal.answer) g.shady.scandal.answer = { name: "Said nothing", text: "You never responded." };
  for (const deal of g.shady?.deals || []) {
    if (deal.out) continue;
    if (deal.dirty && !g.shady.scandal && Math.random() < shadyOffers[deal.i].rate * (deal.returned ? shadyRules.returned : 1)) lines.push(breakShady(deal));
    else deal.turns = (deal.turns || 0) + 1;
  }
  lines.push(catchRival());
  // An offer for the turn about to start
  const s = g.shady || { count: 0, last: -9 },
    next = g.t + 1;
  if (next >= shadyRules.first && next <= shadyRules.last && next !== 12 && s.count < shadyRules.most && next - s.last >= shadyRules.gap && !(s.scandal && !s.scandal.answer) && Math.random() < (shadyShort() ? shadyRules.broke : shadyRules.chance)) {
    const seen = s.seen || [],
      left = shadyOffers.map((_, i) => i).filter((i) => !seen.includes(i)),
      i = left[Math.floor(Math.random() * left.length)];
    g.shady = { deals: [], ...g.shady, count: s.count + 1, last: next, seen: [...seen, i], offer: { i, dirty: Math.random() < shadyOffers[i].dirty, checked: false } };
    lines.push(`You have an offer from ${shadyOffers[i].from}.`);
  }
  return lines.filter(Boolean).join(" ");
}
function breakShady(deal) {
  deal.out = true;
  const headline = `${shadyOffers[deal.i].news} ${g.name}’s campaign`;
  g.shady.scandal = { i: deal.i, cash: deal.cash, returned: !!deal.returned, checked: deal.checked, turn: g.t, headline, hit: shadyHit(deal.i) * (deal.returned ? 0.5 : 1) };
  g.shady.scandal.effect = -g.shady.scandal.hit;
  g.m = Math.max(-12, g.m - shadyRules.momentum);
  g.clips.unshift([dates[g.t], "Breaking", headline]);
  // With no turn left to respond, silence is the answer.
  if (g.t >= 17) g.shady.scandal.answer = { name: "No time to respond", text: "The story broke on the eve of the election." };
  return `${headline}. −${shadyRules.momentum} momentum.`;
}
// Money you wave away can end up with a primary rival.
function shadyRival(i) {
  if (general() || g.shady.rival || Math.random() >= shadyRules.rivalTakes) return "";
  const list = g.people.filter((p) => p.active);
  if (!list.length) return "";
  const p = list[Math.floor(Math.random() * list.length)];
  p.warChest = (p.warChest || 0) + Math.round(shadyCash(i) / 2);
  g.shady.taker = p.name;
  return `Word is ${p.name} took a similar deal.`;
}
// Fictional rivals get caught too, once per campaign.
function catchRival() {
  if (g.shady?.rival || g.t < 3 || Math.random() >= shadyRules.rivalCaught * (g.shady?.taker && !general() ? 2 : 1)) return "";
  const active = g.people.filter((p) => p.active),
    p = general() ? null : active.find((x) => x.name === g.shady?.taker) || active[Math.floor(Math.random() * active.length)],
    name = general() ? g.rival : p?.name;
  if (!name) return "";
  g.shady = { deals: [], count: 0, last: -9, ...g.shady, rival: { name, turn: g.t } };
  if (p) {
    p.power *= 0.88;
    p.warChest = Math.round((p.warChest || 0) / 2);
  }
  g.clips.unshift([dates[g.t], "Breaking", `${name} gives back money from a donor who hid their name`]);
  return `${name} is caught with secret donor money${p ? ", and loses support" : `. +${shadyRules.rivalHit} points for you`}.`;
}

function shadyDone(note) {
  clearToast(true);
  lastActionUndo = null;
  g.matchups = null;
  render();
  shadyDesk(note);
}
const offerOpen = () => shadyOpen() && !!g.shady?.offer;
function takeShady() {
  if (!offerOpen()) return;
  const { i, dirty, checked } = g.shady.offer,
    cash = shadyCash(i);
  g.cash += cash;
  g.shady.deals.push({ i, dirty, checked, cash, turns: 0 });
  g.shady.offer = null;
  shadyDone(`${money(cash)} is in the bank.`);
}
function checkShady() {
  if (!offerOpen() || g.shady.offer.checked || !g.ap) return;
  g.ap--;
  g.shady.offer.checked = true;
  const { i, dirty } = g.shady.offer;
  shadyDone(dirty ? shadyOffers[i].bad : shadyOffers[i].clean);
}
function refuseShady() {
  if (!offerOpen()) return;
  const { i, dirty, checked } = g.shady.offer;
  g.shady.offer = null;
  shadyDone(`You turn it down. ${checked && !dirty ? "" : shadyRival(i)}`.trim());
}
const canReport = () => offerOpen() && !(g.shady.offer.checked && !g.shady.offer.dirty);
function reportShady() {
  if (!canReport()) return;
  const { dirty, i } = g.shady.offer;
  g.shady.offer = null;
  g.m = clamp(g.m + (dirty ? 3 : -2), -12, 14);
  g.clips.unshift([dates[g.t], "Campaign wire", dirty ? `${g.name} reports a suspicious donation offer` : `Donors ${g.name} reported turn out to be legitimate`]);
  shadyDone(dirty ? `${shadyOffers[i].bad} You did the right thing, and voters notice. +3 momentum.` : `${shadyOffers[i].clean} You accused them for nothing. −2 momentum.`);
}
const returnCost = (deal) => Math.round(deal.cash * shadyRules.back);
function returnShady(n) {
  const deal = shadyOpen() && g.shady?.deals[n];
  if (!deal || deal.out || deal.returned || (deal.checked && !deal.dirty) || g.cash < returnCost(deal)) return;
  g.cash -= returnCost(deal);
  deal.returned = true;
  shadyDone("The money goes back quietly.");
}

// One response to a story about you. effect replaces the damage.
const scandalOpen = () => shadyOpen() && !!g.shady?.scandal && !g.shady.scandal.answer;
function shadyAnswers() {
  const x = g.shady.scandal;
  return [
    { name: x.returned ? "Show you gave it back" : "Give it back and apologize", note: x.returned ? "You already returned the money." : "Pay it all back and own the mistake.", cash: x.returned ? 0 : x.cash, odds: 1, win: 0.4, won: "It costs you, but the story fades." },
    { name: "Say you didn’t know", note: x.checked ? "Your own lawyers told you, and they kept notes." : "You never had it checked, so it might be believed.", odds: x.checked ? 0.15 : 0.55, win: 0.25, lose: 1.3, won: "Voters believe you were fooled.", lost: "Nobody believes you, and it gets worse." },
    { name: "Talk about something else", note: "Fill the week with other news.", ap: 1, odds: 1, win: 0.75, won: "Some people move on." },
  ];
}
const canAnswerShady = (x) => scandalOpen() && g.ap >= (x.ap || 0) && g.cash >= (x.cash || 0);
function answerShady(n) {
  const x = scandalOpen() && shadyAnswers()[n];
  if (!x || !canAnswerShady(x)) return;
  const worked = Math.random() < x.odds;
  g.ap -= x.ap || 0;
  g.cash -= x.cash || 0;
  g.shady.scandal.effect = -g.shady.scandal.hit * (worked ? x.win : x.lose);
  g.shady.scandal.answer = { name: x.name, text: worked ? x.won : x.lost };
  g.history.push(`${g.year} · Money scandal · ${g.shady.scandal.headline} · ${x.name} · ${surprisePoints(g.shady.scandal.effect)}`);
  shadyDone(g.shady.scandal.answer.text);
}
// A secret that stayed buried can surface once you're president.
function shadyInOffice() {
  const deal = !g.scenario && g.shady?.deals?.find((d) => d.dirty && !d.out);
  if (!deal || Math.random() >= shadyRules.late * (deal.returned ? shadyRules.returned : 1)) return;
  deal.out = true;
  g.approval -= shadyRules.lateHit;
  const story = `${shadyOffers[deal.i].news} President ${g.name}’s campaign`;
  g.clips.unshift([g.year, "Breaking", story]);
  g.history.push(`${g.year} · ${story} · −${shadyRules.lateHit} approval`);
  showToast(`An old donation comes out · −${shadyRules.lateHit} approval`, false);
}

function shadyAlert() {
  if (scandalOpen())
    return `<section class="coach surpriseBar"><div><small>Money scandal</small><h2>${g.shady.scandal.headline}</h2><p>${surprisePoints(g.shady.scandal.effect)} nationally if you say nothing.</p></div><div class=coachActs>${button("Choose a response →", "shadyDesk()")}</div></section>`;
  if (!offerOpen()) return "";
  const { i } = g.shady.offer;
  return `<section class="coach surpriseBar"><div><small>Private offer · This turn only</small><h2>${money(shadyCash(i))} from ${shadyOffers[i].from}</h2><p>${shadyOffers[i].note}</p></div><div class=coachActs>${button("Look at the offer →", "shadyDesk()")}</div></section>`;
}
const shadyWorth = () => !!(g.shady && (g.shady.offer || g.shady.scandal || g.shady.deals.length || g.shady.rival));
function shadyDesk(note = "") {
  if (!g.shady) return;
  const { offer, scandal, deals, rival } = g.shady,
    percent = (x) => `${Math.round(x * 100)}%`,
    card = (title, body, act, off, label = title) => `<div class=venue><b>${title}</b>${body}${button("Choose this", act, off).replace("<button", `<button aria-label="${label}"`)}</div>`,
    head = (small, title, text) => `<div class=invitation><small>${small}</small><h2>${title}</h2><p>${text}</p></div>`,
    left = `${g.ap} action${g.ap === 1 ? "" : "s"} left · ${money(g.cash)}`;
  let body = "";
  if (scandalOpen())
    body = `${head(left, scandal.headline, `You get one response. Saying nothing costs ${surprisePoints(scandal.effect)} nationally${general() ? " through Election Day" : ", and half of that in the fall"}.`)}<div class=venues>${shadyAnswers()
      .map((x, n) => {
        const line = (odds, share) => `<p class=bad>${odds === 1 ? "Certain" : `${percent(odds)} chance`}: ${surprisePoints(-scandal.hit * share)}</p>`;
        return card(x.name, `<p>${x.note}</p>${line(x.odds, x.win)}${x.odds < 1 ? line(1 - x.odds, x.lose) : ""}<p>Costs ${x.cash ? money(x.cash) : x.ap ? "1 action" : "nothing"}</p>`, `answerShady(${n})`, !canAnswerShady(x));
      })
      .join("")}</div>`;
  else if (offerOpen()) {
    const o = shadyOffers[offer.i],
      deal = { ...offer, turns: 0 },
      safe = offer.checked && !offer.dirty;
    body = `${head(left, note || o.name, note ? o.name : o.note)}<p>${offer.checked ? (safe ? "Your lawyers say it’s safe to take." : "Your lawyers say don’t touch it.") : `Your lawyers’ guess: ${o.dirty === 0.8 ? "an" : "a"} ${percent(o.dirty)} chance something is wrong with it.`} The offer ends with this turn.</p><div class=venues>${[
      card("Take the money", `<p class=good>+${money(shadyCash(offer.i))} now</p>${safe ? "<p class=good>No risk</p>" : `<p class=bad>${percent(shadyOdds(deal))} chance it comes out by Election Day: −${shadyHit(offer.i).toFixed(1)} points and −${shadyRules.momentum} momentum${cleanPledge() ? ", worse because you promised clean money" : ""}</p>`}`, "takeShady()", false),
      offer.checked ? "" : card("Have it checked", "<p>Your lawyers find out for sure.</p><p>Costs 1 action</p><p class=bad>If it’s dirty and you take it anyway, you can’t say you didn’t know</p>", "checkShady()", !g.ap),
      card("Turn it down", `<p>Nothing on your record.</p>${general() || safe ? "" : `<p class=bad>A rival may take it instead</p>`}`, "refuseShady()", false),
      safe ? "" : card("Report it", `<p>Tell the authorities, and the press.</p>${offer.checked ? "<p class=good>Certain: +3 momentum</p>" : `<p class=good>${percent(o.dirty)} chance: +3 momentum</p><p class=bad>${percent(1 - o.dirty)} chance it was legal: −2 momentum</p>`}`, "reportShady()", !canReport()),
    ].join("")}</div>`;
  } else body = head(left, note || "Murky money", scandal ? `${scandal.headline}. ${scandal.answer.text} ${surprisePoints(shadySupport() * 100 - (general() && rival?.turn >= 12 ? shadyRules.rivalHit : 0))} nationally now.` : "No open offers.");
  const held = deals.map((d, n) => ({ d, n })).filter(({ d }) => !d.out);
  modal(
    "Murky money",
    `${body}${held.length ? `<h3>Money you took</h3>${held
      .map(({ d, n }) => {
        const safe = d.checked && !d.dirty;
        return `<div class="row line vpRow"><span><b>${shadyOffers[d.i].name}</b> · ${money(d.cash)}<br>${safe ? "Checked and safe" : `${percent(shadyOdds(d))} chance it still comes out${d.returned ? ", at half the damage" : ""}`}${d.returned ? " · Returned" : ""}</span>${safe || d.returned ? "" : button(`Give it back · ${money(returnCost(d))}`, `returnShady(${n})`, !shadyOpen() || g.cash < returnCost(d))}</div>`;
      })
      .join("")}<p>Giving it back early costs 10% extra, cuts the risk by ${percent(1 - shadyRules.returned)} and halves the damage. A secret that stays buried can still surface if you win, costing ${shadyRules.lateHit} approval.</p>` : ""}${rival ? `<p>${rival.name} was caught with secret donor money${rival.turn >= 12 ? `, worth ${shadyRules.rivalHit} points to you` : ""}.</p>` : ""}<p>Everyone behind these offers is made up.</p><div class=tools>${button("Back to the campaign →", "dialog.close()")}</div>`,
  );
}
