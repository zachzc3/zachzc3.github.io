// The presidency: twelve turns a term, three a year. g.desk holds the current term.
// Each turn brings a decision and three moves. Political capital is the budget.
const deskRules = {
  moves: 3,
  start: 45, // Political capital on Inauguration Day
  capital: 5, // Gained each turn at 42% approval
  perApproval: 0.3, // More or less for each point of approval
  settle: 42, // Approval drifts toward this, as it does for most real presidents
  drift: 0.18,
  idle: 2, // Approval lost by a turn with no moves
  bill: 8,
  lobby: 6,
  lobbies: 3,
  order: 8,
  judges: 5,
  meeting: 9,
  rules: 15,
  tour: 0.4, // Midterm points for each trip in years one and two
  shutdown: 3,
};
const deskSeasons = ["Spring", "Summer", "Fall"];
// Bills about money can pass the Senate with 50 votes, once a year. Others need 60.
const budgetIssues = [0, 1, 5];
const cabinetJobs = {
  chief: ["Chief of staff", "home and staff problems"],
  state: ["Secretary of State", "diplomacy"],
  defense: ["Secretary of Defense", "security threats"],
  treasury: ["Treasury secretary", "the economy"],
  justice: ["Attorney general", "courts and scandals"],
};
const cabinetKinds = [
  { name: "Loyal ally", good: "+2 political capital each turn", bad: "−5% odds on their decisions", odds: -0.05 },
  { name: "Top expert", good: "+12% odds on their decisions", bad: "No help with Congress", odds: 0.12 },
  { name: "From the other party", good: "+4% odds, and more votes for compromises", bad: "−1 approval as your party grumbles", odds: 0.04 },
];
const cabinetVacant = -0.08;
const cabinetTitle = (job) => cabinetJobs[job][0].replace(/^[A-Z](?=ttorney|hief|ecretary)/, (x) => x.toLowerCase());
const againstHouse = () => g.house < 218;
const againstSenate = () => g.senators < 50;
const deskIssue = (i) => issues[i][0].toLowerCase();
// Decisions. a: approval, c: capital, g: growth, l: legacy. `lose` applies when the odds fail.
// Every person and event is made up.
const deskEvents = [
  { id: "storm", job: "chief", name: "A hurricane floods the coast", note: "Thousands are in shelters and roads are gone.", options: [
    { name: "Go there now", note: "Lead the response in person.", odds: 0.65, win: { a: 4, l: 2 }, lose: { a: -3 } },
    { name: "Let governors lead", note: "Send money and stay out of the way.", odds: 1, win: { a: -1, c: 3 } },
    { name: "Send everything", note: "Troops, supplies and a huge aid bill.", odds: 0.8, cost: 8, win: { a: 3, l: 4, g: -0.2 }, lose: { a: -2, g: -0.2 } },
  ] },
  { id: "bank", job: "treasury", name: "A big bank is failing", note: "Depositors are lining up, and other banks look shaky.", options: [
    { name: "Rescue it", note: "Stops the panic. Voters hate bailouts.", odds: 0.85, win: { a: -3, g: 0.5, l: 4 }, lose: { a: -5, g: -0.5 } },
    { name: "Protect savers only", note: "The bank dies, and customers get paid.", odds: 0.6, win: { a: 3, l: 4 }, lose: { a: -3, g: -1.2 } },
    { name: "Let it fail", note: "No public money at all.", odds: 0.35, win: { a: 5, c: 5 }, lose: { a: -5, g: -2 } },
  ] },
  { id: "recession", job: "treasury", name: "Warning signs of a recession", note: "Hiring has stalled and stores are cutting orders.", options: [
    { name: "Send out checks", note: "Fast help that adds to the debt.", odds: 0.7, cost: 8, win: { a: 3, g: 1 }, lose: { a: -2, g: 0.2 } },
    { name: "Cut spending", note: "Calms investors and hurts services.", odds: 0.5, win: { g: 1, l: 4, c: 4 }, lose: { a: -4, g: -0.8 } },
    { name: "Wait it out", note: "Downturns can fix themselves.", odds: 0.4, win: { a: 1, c: 5 }, lose: { a: -4, g: -1.2 } },
  ] },
  { id: "hostages", job: "state", name: "Americans are held hostage", note: "Twelve aid workers were taken by an armed group overseas.", options: [
    { name: "Order a rescue", note: "Special forces go in tonight.", odds: 0.5, win: { a: 7, l: 6 }, lose: { a: -7, l: -3 } },
    { name: "Negotiate quietly", note: "Slow, and nobody can know.", odds: 0.65, win: { a: 3, l: 4 }, lose: { a: -4 } },
    { name: "Trade prisoners", note: "They come home. Critics call it weak.", odds: 1, win: { a: -2, l: 2 } },
  ] },
  { id: "ally", job: "defense", name: "An ally is under attack", note: "Its leader is asking for American help.", options: [
    { name: "Send weapons", note: "Help without troops.", odds: 0.6, cost: 8, win: { a: 2, l: 7 }, lose: { a: -3 } },
    { name: "Send troops", note: "The boldest answer, and the riskiest.", odds: 0.45, cost: 12, win: { a: 6, l: 12 }, lose: { a: -9, g: -0.4 } },
    { name: "Stay out", note: "Allies will remember.", odds: 1, win: { a: 0, l: -4, c: 2 } },
  ] },
  { id: "hack", job: "defense", name: "Hackers shut down power plants", note: "Another government is probably behind it.", options: [
    { name: "Hit back", note: "Quietly break their systems.", odds: 0.55, win: { a: 4, l: 3 }, lose: { a: -4, g: -0.5 } },
    { name: "Fix and protect", note: "Spend big on better defenses.", odds: 0.85, cost: 7, win: { a: 1, l: 4 }, lose: { a: -2 } },
    { name: "Name them publicly", note: "New sanctions and a tough speech.", odds: 0.6, win: { a: 2, c: 3 }, lose: { a: -2, g: -0.3 } },
  ] },
  { id: "flu", job: "chief", name: "A new flu is spreading", note: "Hospitals in three states are filling up.", options: [
    { name: "Act early", note: "Limits on crowds before it’s clearly needed.", odds: 0.6, win: { a: 2, l: 8, g: -0.4 }, lose: { a: -5, g: -0.8 } },
    { name: "Rush a vaccine", note: "Bet on the labs.", odds: 0.55, cost: 9, win: { a: 5, l: 8 }, lose: { a: -3 } },
    { name: "Leave it to states", note: "Fifty different plans.", odds: 0.4, win: { a: 1, c: 5 }, lose: { a: -5, l: -3 } },
  ] },
  { id: "strike", job: "chief", name: "Rail workers vote to strike", note: "Stores would run short within a week.", options: [
    { name: "Bring both sides in", note: "All night at the White House if needed.", odds: 0.6, win: { a: 4, l: 3 }, lose: { a: -3, g: -0.5 } },
    { name: "Side with workers", note: "Unions cheer and businesses don’t.", odds: 0.6, win: { a: 2, c: 3 }, lose: { a: -2, g: -0.8 } },
    { name: "Block the strike", note: "Trains run, and workers feel betrayed.", odds: 1, cost: 5, win: { a: -2, g: 0.3 } },
  ] },
  { id: "gas", job: "treasury", name: "Gas prices jump", note: "Every sign at every station is a bad headline.", options: [
    { name: "Open the reserves", note: "Cheaper gas now, less for an emergency.", odds: 0.7, win: { a: 3 }, lose: { a: -1 } },
    { name: "Pause the gas tax", note: "Congress has to go along.", odds: 0.5, cost: 6, win: { a: 4, g: 0.2 }, lose: { a: -3 } },
    { name: "Tell people the truth", note: "Presidents don’t set gas prices.", odds: 0.3, win: { a: 2, l: 2 }, lose: { a: -4 } },
  ] },
  { id: "leak", job: "justice", name: "A cabinet member hid gifts", note: "Free trips from a company with business before the government.", options: [
    { name: "Fire them today", note: "Clean, quick and painful.", odds: 1, win: { a: 1, c: -6 } },
    { name: "Stand by them", note: "Loyalty, if the story fades.", odds: 0.35, win: { c: 6 }, lose: { a: -6, l: -2 } },
    { name: "Ask for a review", note: "Buys time.", odds: 0.55, win: { a: 0 }, lose: { a: -4 } },
  ] },
  { id: "border", job: "chief", name: "Border crossings surge", note: "Towns along the border say they’re overwhelmed.", options: [
    { name: "Tighten the border", note: "Fewer people may ask for protection.", odds: 0.6, win: { a: 3, c: -2 }, lose: { a: -3, l: -2 } },
    { name: "Send judges and money", note: "Faster decisions, higher costs.", odds: 0.65, cost: 7, win: { a: 2, l: 5 }, lose: { a: -3 } },
    { name: "Strike a deal abroad", note: "Ask neighbors to slow it down.", odds: 0.5, win: { a: 4, l: 4 }, lose: { a: -3 } },
  ] },
  { id: "protest", job: "justice", name: "Protests fill the cities", note: "A court ruling has people in the streets every night.", options: [
    { name: "Meet the organizers", note: "Listen on live television.", odds: 0.6, win: { a: 3, l: 4 }, lose: { a: -3 } },
    { name: "Call for order", note: "Back the police and the courts.", odds: 0.5, win: { a: 3, c: 3 }, lose: { a: -5 } },
    { name: "Stay quiet", note: "Let it cool on its own.", odds: 0.5, win: { a: 0 }, lose: { a: -3 } },
  ] },
  { id: "trade", job: "state", name: "A trade fight breaks out", note: "A major partner taxes American farm goods.", options: [
    { name: "Hit back with tariffs", note: "Prices rise at home too.", odds: 0.45, win: { a: 4, g: 0.3, l: 3 }, lose: { a: -3, g: -0.9 } },
    { name: "Send negotiators", note: "Give a little, get a little.", odds: 0.7, win: { a: 1, g: 0.3, l: 4 }, lose: { a: -2, g: -0.3 } },
    { name: "Pay the farmers", note: "Expensive, and popular in farm states.", odds: 1, cost: 8, win: { a: 1, g: -0.2 } },
  ] },
  { id: "spy", job: "state", name: "A spy is caught in Washington", note: "They worked inside a friendly country’s embassy.", options: [
    { name: "Expel the diplomats", note: "Loud and public.", odds: 0.65, win: { a: 3 }, lose: { a: -2, l: -2 } },
    { name: "Settle it privately", note: "Trade silence for favors.", odds: 0.6, win: { c: 6, l: 5 }, lose: { a: -5 } },
    { name: "Put them on trial", note: "Secrets could come out in court.", odds: 0.5, win: { a: 4, l: 2 }, lose: { a: -3 } },
  ] },
  { id: "bridge", job: "chief", name: "An interstate bridge collapses", note: "Inspectors had warned about it for years.", options: [
    { name: "Promise to fix them all", note: "A huge plan with your name on it.", odds: 0.55, cost: 10, win: { a: 4, g: 0.4, l: 8 }, lose: { a: -3 } },
    { name: "Rebuild this one fast", note: "Small, and people will see it done.", odds: 0.8, win: { a: 2, l: 2 }, lose: { a: -2 } },
    { name: "Blame past leaders", note: "True, and it sounds that way too.", odds: 0.4, win: { a: 1, c: 3 }, lose: { a: -3 } },
  ] },
  { id: "robots", job: "treasury", name: "AI replaces a wave of office jobs", note: "Three large companies cut 90,000 workers in one week.", options: [
    { name: "Tax the savings", note: "Use it to retrain workers.", odds: 0.5, cost: 8, win: { a: 4, l: 7 }, lose: { a: -2, g: -0.6 } },
    { name: "Let it happen", note: "New industries need room.", odds: 0.5, win: { g: 1, l: 3 }, lose: { a: -5 } },
    { name: "Call the companies in", note: "Ask for a slower pace.", odds: 0.55, win: { a: 3 }, lose: { a: -2 } },
  ] },
  { id: "nuclear", job: "state", name: "A secret nuclear site is found", note: "A hostile government is months from a weapon.", options: [
    { name: "Offer talks", note: "Sanctions ease if they stop.", odds: 0.5, win: { a: 3, l: 12 }, lose: { a: -4 } },
    { name: "Bomb the site", note: "Ends the program, or starts a war.", odds: 0.5, cost: 6, win: { a: 5, l: 6 }, lose: { a: -7, g: -0.7 } },
    { name: "Squeeze harder", note: "Tougher sanctions with allies.", odds: 0.65, win: { a: 1, l: 4 }, lose: { a: -2, g: -0.2 } },
  ] },
  { id: "drought", job: "chief", name: "Drought ruins the harvest", note: "Food prices are climbing.", options: [
    { name: "Buy up food", note: "Keep shelves full at a high cost.", odds: 0.75, cost: 6, win: { a: 2, g: 0.2 }, lose: { a: -2 } },
    { name: "Limit water use", note: "Right for the long run.", odds: 0.5, win: { a: -1, l: 6 }, lose: { a: -5 } },
    { name: "Trust the market", note: "Prices usually come back down.", odds: 0.5, win: { a: 1, c: 3 }, lose: { a: -4 } },
  ] },
  { id: "whistle", job: "justice", name: "A whistleblower goes public", note: "They say an agency spied on Americans before you took office, and after.", options: [
    { name: "Open the files", note: "Everything comes out, including your part.", odds: 0.6, win: { a: 3, l: 6 }, lose: { a: -4 } },
    { name: "Defend the agency", note: "They keep the country safe.", odds: 0.45, win: { c: 5 }, lose: { a: -5, l: -3 } },
    { name: "Order an outside review", note: "Slow and respectable.", odds: 0.75, win: { a: 0, l: 2 }, lose: { a: -2 } },
  ] },
  { id: "peace", job: "state", name: "Two enemies want you to host talks", note: "A long war could end at Camp David.", options: [
    { name: "Host them yourself", note: "Your name on the peace, or the failure.", odds: 0.45, cost: 6, win: { a: 5, l: 14 }, lose: { a: -3 } },
    { name: "Send your top diplomat", note: "Less glory and less risk.", odds: 0.45, win: { a: 2, l: 7 }, lose: { a: -1 } },
    { name: "Decline", note: "You have enough to do at home.", odds: 1, win: { c: 3 } },
  ] },
  { id: "partner", job: "chief", name: "Your vice president disagrees in public", note: "The clip is everywhere by lunch.", options: [
    { name: "Laugh it off", note: "Friends can disagree.", odds: 0.6, win: { a: 2 }, lose: { a: -3 } },
    { name: "Change your mind", note: "Adopt their position.", odds: 0.5, win: { a: 2, l: 2 }, lose: { a: -3, c: -3 } },
    { name: "Freeze them out", note: "No more big meetings.", odds: 1, win: { a: -1, c: 4 } },
  ] },
  { id: "veto", job: "justice", when: () => againstHouse() || againstSenate(), again: true, name: "Congress sends you their bill", note: "The other party passed something your voters hate.", options: [
    { name: "Veto it", note: "Your side cheers.", odds: 0.65, win: { a: 2, c: 2 }, lose: { a: -3 } },
    { name: "Sign it", note: "You get credit for working together.", odds: 0.5, win: { a: 3, c: 6 }, lose: { a: -4, c: 3 } },
    { name: "Trade for changes", note: "Threaten a veto and rewrite it.", odds: 0.5, cost: 7, win: { a: 3, l: 7 }, lose: { a: -3 } },
  ] },
  { id: "probe", job: "justice", when: againstHouse, name: "The House investigates you", note: "They want your staff’s messages.", options: [
    { name: "Hand them over", note: "Nothing to hide, you hope.", odds: 0.55, win: { a: 4 }, lose: { a: -5 } },
    { name: "Fight in court", note: "It could last years.", odds: 0.6, cost: 6, win: { a: 0, c: 4 }, lose: { a: -4 } },
    { name: "Investigate them back", note: "Mud on everyone.", odds: 0.35, win: { a: 3, c: 6 }, lose: { a: -6, l: -2 } },
  ] },
  { id: "court", job: "justice", name: "A Supreme Court seat opens", note: "The choice will outlast your presidency.", options: [
    { name: "Pick a champion", note: "Exactly what your party wants.", judge: 1, senate: [0.85, 0.2], win: { a: 1, l: 5 }, lose: { a: -4, c: -5 } },
    { name: "Pick a respected moderate", note: "Hard for anyone to oppose.", judge: 1, senate: [0.97, 0.7], win: { a: 2 }, lose: { a: -3 } },
    { name: "Make history", note: "The first justice of their background.", judge: 1, senate: [0.9, 0.4], win: { a: 3, l: 4 }, lose: { a: -3, c: -3 } },
  ] },
];
// Every fall. A shutdown is likelier when the other party holds a chamber.
const budgetEvent = {
  id: "budget", job: "treasury", name: "The budget runs out Friday", note: "Without a deal, the government shuts down.", options: [
    { name: "Make a deal", note: "Give the other side something.", odds: 1, cost: 10, win: { a: 1, l: 2 } },
    { name: "Hold the line", note: "Dare them to shut it down.", odds: 0.45, win: { a: 4, c: 8 }, lose: { a: -5, g: -0.6 } },
    { name: "Buy two months", note: "Nobody is happy, and nothing closes.", odds: 1, win: { a: -2, c: -3 } },
  ] };
const deskEvent = () => (g.desk?.event === "budget" ? budgetEvent : deskEvents.find((x) => x.id === g.desk?.event)) || null;
const deskOpen = () => !!g?.gov && !!g.desk && g.termYear <= 4;

// Starts a term. Saves from before this file open a desk in whatever year they had reached.
function openDesk() {
  const old = g.desk;
  g.legacyPoints ??= (g.laws || []).length * 8 + (g.sigEnacted || []).length * 10;
  g.desk = {
    season: 0,
    moves: deskRules.moves,
    capital: deskRules.start,
    cabinet: {},
    tried: {},
    bill: null,
    passed: [],
    seen: (old?.seen || []).slice(-10),
    used: {},
    from: { approval: g.approval, legacy: g.legacyPoints },
    note: "",
  };
  nextDecision();
}
function nextDecision() {
  const d = g.desk;
  d.moves = deskRules.moves;
  d.used = {};
  d.tried = {};
  if (d.season === 2) return void (d.event = "budget");
  let list = deskEvents.filter((x) => (!x.when || x.when()) && !d.seen.includes(x.id));
  if (!list.length) list = deskEvents.filter((x) => !x.when);
  const x = list[Math.floor(Math.random() * list.length)];
  if (!x.again) d.seen.push(x.id);
  d.event = x.id;
}
const cabinetAt = (job) => g.desk?.cabinet[job] || null;
const cabinetOdds = (job) => (cabinetAt(job) ? cabinetKinds[cabinetAt(job).kind].odds : cabinetVacant);
const cabinetCount = (kind) => Object.values(g.desk.cabinet).filter((x) => x.kind === kind).length;
const cabinetName = (job, kind) => officialName(4100 + g.year * 3 + Object.keys(cabinetJobs).indexOf(job) * 17 + kind * 5);
const confirmOdds = (job, kind) =>
  job === "chief" ? 1 : [clamp(0.72 + (g.senators - 50) * 0.02, 0.2, 0.95), clamp(0.9 + (g.senators - 50) * 0.005, 0.7, 0.97), 0.93][kind];
function nameCabinet(job, kind) {
  const d = g.desk;
  if (!deskOpen() || !cabinetJobs[job] || cabinetAt(job) || d.tried[job]) return;
  const name = cabinetName(job, kind);
  d.tried[job] = true;
  if (Math.random() < confirmOdds(job, kind)) {
    d.cabinet[job] = { kind, name };
    if (Object.keys(cabinetJobs).every((x) => d.cabinet[x])) award("fullCabinet");
    if (kind === 2) shiftDesk({ a: -1 });
    deskLog(`${name} becomes ${cabinetTitle(job)}`);
  } else {
    shiftDesk({ c: -4, a: -1 });
    deskLog(`The Senate rejects ${name} for ${cabinetTitle(job)} · −1 approval, −4 capital`);
  }
  render();
  cabinetDesk(d.note);
}
// Applies a set of effects and keeps every number in range.
function shiftDesk({ a = 0, c = 0, g: growth = 0, l = 0 }) {
  g.approval = clamp(Math.round(g.approval + a), 0, 100);
  g.desk.capital = clamp(Math.round(g.desk.capital + c), 0, 100);
  g.growth = +clamp(g.growth + growth, -6, 8).toFixed(1);
  g.legacyPoints = Math.max(0, (g.legacyPoints || 0) + l);
}
function deskLog(text) {
  g.desk.note = text;
  g.history.push(`${g.year + g.termYear} · ${deskSeasons[g.desk.season]} · ${text}`);
}
const deskEffects = (x) =>
  [x.a && `${plusMinus(x.a)} approval`, x.c && `${plusMinus(x.c)} capital`, x.g && `${plusMinus(x.g, 1)} growth`, x.l && `${plusMinus(x.l)} legacy`].filter(Boolean).join(", ") || "Nothing changes";
function optionOdds(event, x) {
  if (x.judge) return clamp(x.senate[againstSenate() ? 1 : 0] + cabinetOdds(event.job) / 2, 0.05, 0.98);
  if (x.odds === 1) return 1;
  const divided = event.id === "budget" && (againstHouse() || againstSenate()) ? -0.1 : 0;
  return clamp(x.odds + cabinetOdds(event.job) + divided, 0.05, 0.95);
}
const canDecide = (x) => !!x && g.desk.capital >= (x.cost || 0);
function decideDesk(n) {
  const event = deskEvent(),
    x = event?.options[n];
  if (!deskOpen() || !canDecide(x)) return;
  const won = Math.random() < optionOdds(event, x),
    result = won ? x.win : x.lose;
  shiftDesk({ c: -(x.cost || 0) });
  shiftDesk(result);
  if (won && x.judge) g.judges++;
  g.desk.event = null;
  deskLog(`${event.name}. ${x.name}: ${x.odds === 1 ? "done" : x.judge ? (won ? "confirmed" : "rejected by the Senate") : won ? "it works" : "it goes wrong"} · ${deskEffects(result)}`);
  showToast(`${x.odds === 1 ? "Done" : won ? "It worked" : "It went wrong"} · ${deskEffects(result)}`, false);
  render();
}

// Bills. Members differ by issue, so each bill has its own holdouts.
const billNeeds = (b) => (b.kind === 0 && b.budget) || g.desk.simple ? 50 : 60;
function billCount(b, luck = 0) {
  const mood = g.approval - 50,
    bridge = cabinetCount(2),
    ally = b.kind ? 0.81 + 0.025 * b.push + mood * 0.002 : 0.94 + 0.02 * b.push + mood * 0.002,
    other = b.kind ? 0.21 + 0.05 * b.push + mood * 0.004 + bridge * 0.02 - 0.03 * g.desk.passed.length : 0.01 + 0.012 * b.push;
  const votes = g.legislators.map((x, j) => {
    const mine = j < 435 ? j < g.house : j - 435 < g.senators;
    return (x.loyal + b.issue * 0.37 + g.termYear * 0.21) % 1 < (mine ? ally : other) + luck;
  });
  return { votes, house: votes.slice(0, 435).filter(Boolean).length, senate: votes.slice(435).filter(Boolean).length };
}
const billPasses = (b, c) => c.house >= 218 && c.senate >= billNeeds(b);
const wantedIssues = () => [0, 1].map((k) => Math.floor((noise(g.year * 3 + g.termYear * 19 + k * 41) + 0.5) * 5) + k * 5);
const issueLeft = (i) => !!issues[i] && !g.desk.passed.includes(i);
const spendable = (cost = 0, once = "") => deskOpen() && g.desk.moves > 0 && g.desk.capital >= cost && !g.desk.used[once];
function useMove(cost = 0, once = "") {
  g.desk.moves--;
  g.desk.capital -= cost;
  g.desk.used.any = true;
  if (once) g.desk.used[once] = true;
}
const canPropose = (i, kind) => spendable(deskRules.bill) && !g.desk.bill && issueLeft(i) && (kind === 0 || kind === 1);
const usesBudgetRule = (i, kind) => kind === 0 && budgetIssues.includes(i) && g.desk.budgetYear !== g.termYear;
function propose(i, kind) {
  if (!canPropose(i, kind)) return;
  useMove(deskRules.bill);
  g.desk.bill = { issue: i, kind, push: 0, budget: usesBudgetRule(i, kind) };
  deskLog(`You send Congress a ${kind ? "compromise" : "party"} bill on ${deskIssue(i)}`);
  dialog.close();
  render();
}
const canLobby = () => !!g.desk?.bill && g.desk.bill.push < deskRules.lobbies && spendable(deskRules.lobby);
function lobbyBill() {
  if (!canLobby()) return;
  const before = billCount(g.desk.bill);
  useMove(deskRules.lobby);
  g.desk.bill.push++;
  const now = billCount(g.desk.bill);
  deskLog(`You work the phones: ${plusMinus(now.house - before.house)} House votes, ${plusMinus(now.senate - before.senate)} in the Senate`);
  render();
}
function dropBill() {
  if (!deskOpen() || !g.desk.bill) return;
  const { issue } = g.desk.bill;
  g.desk.bill = null;
  shiftDesk({ a: -1 });
  deskLog(`You drop the ${deskIssue(issue)} bill · −1 approval`);
  render();
}
function lawEffects(b) {
  const signature = activeSignature(b.issue) && !(g.sigEnacted || []).includes(b.issue);
  return { a: (b.kind ? 1 : 0) + (wantedIssues().includes(b.issue) ? 2 : 0) + (signature ? 4 : 0), l: (b.kind ? 6 : 10) + (signature ? 10 : 0), signature };
}
function voteBill() {
  const b = g.desk?.bill;
  if (!deskOpen() || !b) return;
  const count = billCount(b, (Math.random() - 0.5) * 0.03),
    pass = billPasses(b, count),
    policy = issues[b.issue][0];
  g.legislators.forEach((x, j) => (x.vote = count.votes[j] ? "Yes" : "No"));
  g.desk.bill = null;
  let text = `${policy} ${pass ? "passed" : "failed"} · House ${count.house} · Senate ${count.senate}`;
  if (pass) {
    if (b.budget) g.desk.budgetYear = g.termYear;
    const { a, l, signature } = lawEffects(b);
    g.laws.push(policy);
    g.desk.passed.push(b.issue);
    award("law");
    shiftDesk({ a, l });
    if (signature) {
      (g.sigEnacted ??= []).push(b.issue);
      award("priority");
      text += " · Signature priority (+4 approval)";
    }
    for (const d of commitments())
      if (!d.broken && d.kind === "policy" && d.issue === b.issue && !d.fulfilled) {
        d.fulfilled = true;
        shiftDesk({ a: 1 });
        logDeal("Pledge enacted · " + d.label + " · +1 approval");
      }
    text += ` · ${deskEffects({ a, l })}`;
  } else {
    shiftDesk({ a: -3, c: -5 });
    text += ` · ${deskEffects({ a: -3, c: -5 })}`;
  }
  deskLog(text);
  render();
  modal(
    pass ? "You sign it into law" : "The bill fails",
    `<div class=invitation><small>${b.kind ? "Compromise" : "Party bill"}</small><h2>${policy} ${pass ? "passed" : "failed"}</h2><p>${text.split(" · ").slice(3).join(" · ")}</p></div>${voteBars(b, count)}<div class=tools>${button("Back to the Oval Office →", "dialog.close()")}${button("See the roll call", "legislature()")}</div>`,
  );
}

// Other moves.
const orderOdds = () => clamp(0.6 + cabinetOdds("justice") / 2 + (g.judges || 0) * 0.04 + (g.desk.lower || 0) * 0.04, 0.3, 0.9);
const canOrder = (i) => spendable(deskRules.order, "order") && issueLeft(i) && !(g.desk.orders || []).includes(i);
function orderDesk(i) {
  if (!canOrder(i)) return;
  useMove(deskRules.order, "order");
  (g.desk.orders ??= []).push(i);
  const stands = Math.random() < orderOdds(),
    signature = activeSignature(i),
    result = stands ? { a: signature ? 2 : 1, l: 2 } : { a: -2 };
  shiftDesk(result);
  deskLog(`Your order on ${deskIssue(i)} ${stands ? "takes effect" : "is blocked in court"} · ${deskEffects(result)}`);
  dialog.close();
  render();
  showToast(g.desk.note, false);
}
const speechOdds = () => clamp(0.55 + 0.05 * skill(0) - 0.08 * (g.desk.speeches || 0) + (g.desk.speeches ? 0.05 : 0), 0.3, 0.85);
const summitOdds = () => clamp(0.55 + cabinetOdds("state") - 0.04 * (g.desk.summits || 0), 0.2, 0.9);
const deskMoves = {
  speech: {
    name: "Address the nation",
    text: () => `<p class=good>${Math.round(speechOdds() * 100)}% chance: +3 approval</p><p class=bad>${100 - Math.round(speechOdds() * 100)}% chance: −1 approval. Each speech this term works less often</p>`,
    run() {
      const won = Math.random() < speechOdds();
      g.desk.speeches = (g.desk.speeches || 0) + 1;
      return [won ? "Your speech lands" : "Your speech falls flat", { a: won ? 3 : -1 }];
    },
  },
  tour: {
    name: "Tour the country",
    text: () => `<p class=good>+1 approval${g.termYear < 3 ? `, and +${deskRules.tour} points for your party in the midterms` : ""}</p>`,
    run() {
      if (g.termYear < 3) g.desk.trips = (g.desk.trips || 0) + 1;
      return ["Crowds turn out on your tour", { a: 1 }];
    },
  },
  meeting: {
    name: "Meet leaders in Congress",
    text: () => `<p class=good>+${deskRules.meeting} political capital</p>`,
    run: () => ["Both parties’ leaders come to breakfast", { c: deskRules.meeting }],
  },
  summit: {
    name: "Travel abroad",
    text: () => `<p class=good>${Math.round(summitOdds() * 100)}% chance: +1 approval, +3 legacy</p><p class=bad>${100 - Math.round(summitOdds() * 100)}% chance: −2 approval</p>`,
    run() {
      const won = Math.random() < summitOdds();
      g.desk.summits = (g.desk.summits || 0) + 1;
      return won ? ["Your trip abroad ends with a signed deal", { a: 1, l: 3 }] : ["Your trip abroad ends with nothing", { a: -2 }];
    },
  },
  judges: {
    name: "Confirm judges",
    cost: deskRules.judges,
    off: () => (againstSenate() ? "The other party runs the Senate" : ""),
    text: () => "<p class=good>+2 legacy, and your orders hold up 4% more often</p>",
    run() {
      g.desk.lower = (g.desk.lower || 0) + 1;
      return ["The Senate confirms a group of your judges", { l: 2 }];
    },
  },
  rules: {
    name: "End the 60-vote rule",
    cost: deskRules.rules,
    hide: () => g.desk.simple,
    off: () => (g.senators < 52 ? "Needs 52 senators in your party" : ""),
    text: () => "<p class=good>Every bill needs 50 votes in the Senate</p><p class=bad>−4 approval. It ends if you lose the Senate</p>",
    run() {
      g.desk.simple = true;
      return ["The Senate ends its 60-vote rule", { a: -4 }];
    },
  },
};
const canMove = (key) => {
  const x = deskMoves[key];
  return !!x && !x.hide?.() && !x.off?.() && spendable(x.cost || 0, key);
};
function moveDesk(key) {
  if (!canMove(key)) return;
  useMove(deskMoves[key].cost || 0, key);
  const [text, effects] = deskMoves[key].run();
  shiftDesk(effects);
  deskLog(`${text} · ${deskEffects(effects)}`);
  render();
  showToast(g.desk.note, false);
}

// Turns and years.
function endSeason() {
  if (!deskOpen() || g.desk.event) return;
  if (g.desk.moves)
    return confirmAction(
      "End this turn?",
      `<p>You have ${g.desk.moves} move${g.desk.moves === 1 ? "" : "s"} left. ${g.desk.used.any ? "Unused moves are lost." : `Doing nothing costs ${deskRules.idle} approval.`}</p>`,
      "End turn",
      () => finishSeason(),
    );
  finishSeason();
}
function finishSeason() {
  if (!deskOpen() || g.desk.event) return;
  const d = g.desk,
    before = { a: g.approval, c: d.capital, g: g.growth },
    notes = [];
  if (!d.used.any) notes.push(`The White House looks idle: −${deskRules.idle} approval`);
  shiftDesk({ g: (Math.random() - 0.5) * 1.3 + (2 - g.growth) * 0.12 });
  shiftDesk({
    a: (g.growth - 2) * 0.6 + (deskRules.settle - g.approval) * deskRules.drift + (Math.random() - 0.5) * 3 - (d.used.any ? 0 : deskRules.idle),
    c: deskRules.capital + (g.approval - deskRules.settle) * deskRules.perApproval + 2 * cabinetCount(0),
  });
  for (const [job, x] of Object.entries(d.cabinet))
    if (Math.random() < 0.035) {
      delete d.cabinet[job];
      notes.push(`${x.name}, your ${cabinetTitle(job)}, resigns`);
      deskLog(notes.at(-1));
    }
  const label = `${deskSeasons[d.season]} ${g.year + g.termYear}`;
  if (d.season === 2) endDeskYear(notes);
  else d.season++;
  if (g.termYear <= 4) nextDecision();
  d.note = "";
  dialog.close();
  render();
  if (typeof scrollTo === "function") scrollTo(0, 0);
  modal(
    g.termYear > 4 ? "Your term ends" : `${label} is over`,
    `<div class=recapList><div class=recapNote><b>Approval:</b> ${before.a}% → ${g.approval}%</div><div class=recapNote><b>Growth:</b> ${before.g}% → ${g.growth}%</div>${g.termYear > 4 ? "" : `<div class=recapNote><b>Political capital:</b> ${before.c} → ${d.capital}</div>`}${notes.map((x) => `<div class=recapNote>${x}</div>`).join("")}</div><div class=tools>${button(g.termYear > 4 ? "See your legacy →" : `Continue to ${deskSeasons[d.season].toLowerCase()} ${g.year + g.termYear} →`, "dialog.close()")}</div>`,
  );
}
function endDeskYear(notes) {
  const y = g.termYear,
    d = g.desk;
  if (d.bill) {
    notes.push(`Your ${deskIssue(d.bill.issue)} bill dies without a vote`);
    d.bill = null;
  }
  if (y === 1 || y === 3) runOddYears(g.year + y);
  if (y === 2) {
    const [house, senate] = [g.house, g.senators];
    downBallot(true);
    const text = `Midterms: your party goes from ${house} to ${g.house} House seats, and from ${senate} to ${g.senators} in the Senate`;
    notes.push(text);
    deskLog(text);
    if (d.simple && againstSenate()) d.simple = false;
  }
  if (y === 4)
    for (const x of commitments())
      if (!x.fulfilled && !x.broken) {
        x.missed = true;
        shiftDesk({ a: -2 });
        logDeal("Unfulfilled pledge · " + x.label + " · −2 approval");
        notes.push(`You never delivered on ${x.label}: −2 approval`);
      }
  const laws = d.passed.length - (d.counted || 0);
  d.counted = d.passed.length;
  const text = `${laws ? `${laws} law${laws === 1 ? "" : "s"} passed` : "No laws passed"} · Growth ${g.growth}%`;
  g.history.push(`${g.year + y} · ${text}`);
  (g.termLog ??= []).push({ year: g.year + y, rating: g.approval, note: text });
  g.termYear++;
  d.season = 0;
}
// Staff finish the year: they fill empty posts, take the safest affordable choice and make no moves.
function finishYear() {
  if (!deskOpen()) return;
  const year = g.termYear;
  while (deskOpen() && g.termYear === year) {
    for (const job of Object.keys(cabinetJobs)) if (!cabinetAt(job)) g.desk.cabinet[job] = { kind: 1, name: cabinetName(job, 1) };
    const event = deskEvent();
    if (event) decideDesk(event.options.map((x, n) => [canDecide(x) ? optionOdds(event, x) : -1, n]).sort((a, b) => b[0] - a[0])[0][1]);
    finishSeason();
  }
}

// Pages.
const deskCard = (title, body, label, act, off, name = title) =>
  `<div class=venue><b>${title}</b>${body}${button(label, act, off).replace("<button", `<button aria-label="${name}"`)}</div>`;
function voteBars(b, count) {
  const bar = (name, n, all, need) =>
    `<div class="deskVote ${n >= need ? "enough" : ""}"><span>${name}</span><i><i style="width:${(n / all) * 100}%"></i><em style="left:${(need / all) * 100}%"></em></i><b>${n}, needs ${need}</b></div>`;
  return bar("House", count.house, 435, 218) + bar("Senate", count.senate, 100, billNeeds(b));
}
function billPanel() {
  const b = g.desk.bill;
  if (!b) return "";
  const count = billCount(b),
    sure = billPasses(b, count);
  return `<article class="pad deskBill"><h2>${issues[b.issue][0]} bill</h2><p>${b.kind ? "Compromise" : "Party bill"}${b.budget ? " under budget rules, so 50 Senate votes are enough" : ""}. The count can move a few votes before the roll call. If it passes: ${deskEffects(lawEffects(b))}. If it fails: −3 approval, −5 capital.</p>${voteBars(b, count)}<div class=tools>${button("Hold the vote", "voteBill()").replace("<button", `<button class="${sure ? "deskGo" : ""}"`)}${button(`Work the votes · 1 move, ${deskRules.lobby} capital${b.push ? ` (${b.push} of ${deskRules.lobbies})` : ""}`, "lobbyBill()", !canLobby())}${button("Drop it · −1 approval", "dropBill()")}</div></article>`;
}
function billDesk() {
  const wanted = wantedIssues();
  modal(
    "Send Congress a bill",
    `<p>Costs 1 move and ${deskRules.bill} capital. The House needs 218 votes. The Senate needs ${g.desk.simple ? "50" : `60, except one ${budgetIssues.map(deskIssue).join(", ").replace(/, (\w+)$/, " or $1")} bill a year that can pass with 50`}, and your vice president breaks ties. A compromise wins over some of the other party and loses some of yours. Each law you pass makes the other side a little less willing.</p><div class=venues>${issues
      .map((x, i) => {
        if (!issueLeft(i)) return `<div class=venue><b>${x[0]}</b><p class=good>✓ You passed this</p></div>`;
        const stand = g.platform[i] ? x[g.platform[i] < 0 ? 1 : 2] : "No position in your platform";
        const row = (kind) => {
          const b = { issue: i, kind, push: 0, budget: usesBudgetRule(i, kind) },
            c = billCount(b);
          return `<p class="${billPasses(b, c) ? "good" : "bad"}">${kind ? "Compromise" : "Party bill"}: House ${c.house}, Senate ${c.senate} of ${billNeeds(b)}</p>${button(kind ? "Offer a compromise" : "Push a party bill", `propose(${i},${kind})`, !canPropose(i, kind)).replace("<button", `<button aria-label="${kind ? "Compromise" : "Party bill"} on ${x[0]}"`)}`;
        };
        return `<div class=venue><b>${activeSignature(i) ? "★ " : ""}${x[0]}</b><p>${stand}</p>${activeSignature(i) ? "<p class=good>Signature issue: +4 approval, +10 legacy</p>" : ""}${wanted.includes(i) ? "<p class=good>Voters want this now: +2 approval</p>" : ""}${row(0)}${row(1)}</div>`;
      })
      .join("")}</div>`,
  );
}
function ordersDesk() {
  const odds = Math.round(orderOdds() * 100);
  modal(
    "Sign an executive order",
    `<p>Costs 1 move and ${deskRules.order} capital, once a turn. No votes needed, but there’s a ${100 - odds}% chance a court blocks it: −2 approval. If it holds: +1 approval (+2 on a signature issue) and +2 legacy.</p><div class=venues>${issues
      .map((x, i) => deskCard(`${activeSignature(i) ? "★ " : ""}${x[0]}`, `<p>${!issueLeft(i) ? "Already law" : (g.desk.orders || []).includes(i) ? "Already ordered" : g.platform[i] ? x[g.platform[i] < 0 ? 1 : 2] : "No position in your platform"}</p>`, "Sign it", `orderDesk(${i})`, !canOrder(i), `Sign an order on ${x[0]}`))
      .join("")}</div>`,
  );
}
function cabinetDesk(note = "") {
  if (!deskOpen()) return;
  modal(
    "Your cabinet",
    `<div class=invitation><small>${Object.keys(g.desk.cabinet).length} of ${Object.keys(cabinetJobs).length} posts filled</small><h2>${note || "Who do you want in the room?"}</h2><p>Hiring costs no moves. An empty post means ${Math.round(-cabinetVacant * 100)}% worse odds on its decisions.</p></div><div class=cabPosts>${Object.entries(cabinetJobs)
      .map(([job, [title, area]]) => {
        const x = cabinetAt(job);
        if (x) return `<section><h3>${title}</h3><p><b>${x.name}</b> · ${cabinetKinds[x.kind].name} · ${cabinetKinds[x.kind].good}</p></section>`;
        return `<section><h3>${title}</h3><p>Handles ${area}.${g.desk.tried[job] ? " The Senate said no. Try again next turn." : ""}</p>${g.desk.tried[job] ? "" : `<div class=venues>${cabinetKinds
          .map((k, n) => deskCard(cabinetName(job, n), `<p>${k.name}</p><p class=good>${k.good}</p><p class=bad>${k.bad}</p><p>${job === "chief" ? "No Senate vote" : `${Math.round(confirmOdds(job, n) * 100)}% chance the Senate agrees`}</p>`, "Choose", `nameCabinet('${job}',${n})`, false, `Choose ${cabinetName(job, n)} for ${title}`))
          .join("")}</div>`}</section>`;
      })
      .join("")}</div><div class=tools>${button("Back to the Oval Office →", "dialog.close()")}</div>`,
  );
}
function decisionPanel() {
  const event = deskEvent();
  if (!event) return "";
  const who = cabinetAt(event.job),
    change = Math.round(cabinetOdds(event.job) * 100);
  return `<article class="pad deskEvent"><div class=invitation><small>Your decision</small><h2>${event.name}</h2><p>${event.note}</p></div><p>${who ? `${who.name}, your ${cabinetTitle(event.job)}, handles this` : `You have no ${cabinetTitle(event.job)} to handle this`}: ${plusMinus(change)}% on uncertain odds${event.options.some((x) => x.judge) ? ", half that on a Senate vote" : ""}.</p><div class=venues>${event.options
    .map((x, n) => {
      const odds = Math.round(optionOdds(event, x) * 100),
        tone = (e) => ((e.a || 0) + (e.c || 0) * 0.3 + (e.l || 0) * 0.5 + (e.g || 0) * 2 >= 0 ? "good" : "bad");
      return deskCard(
        x.name,
        `<p>${x.note}</p>${x.odds === 1 ? `<p class=${tone(x.win)}>Certain: ${deskEffects(x.win)}</p>` : `<p class=good>${odds}% chance: ${deskEffects(x.win)}</p><p class=bad>${100 - odds}% chance: ${deskEffects(x.lose)}</p>`}${x.cost ? `<p>Costs ${x.cost} capital</p>` : ""}`,
        "Choose this",
        `decideDesk(${n})`,
        !canDecide(x),
      );
    })
    .join("")}</div></article>`;
}
function movesPanel() {
  const d = g.desk;
  return `<article class=pad><h2>Your moves</h2><p>${d.moves ? `${d.moves} of ${deskRules.moves} left this turn. Each kind works once a turn, except bills.` : "You’ve used every move this turn."}</p><div class=venues>
 ${deskCard("Send Congress a bill", `<p>${d.bill ? "One bill at a time" : "The surest way to be remembered: up to +20 legacy"}</p><p>Costs ${deskRules.bill} capital</p>`, "Choose an issue", "billDesk()", !spendable(deskRules.bill) || !!d.bill)}
 ${deskCard("Sign an executive order", `<p>No votes needed. Courts block ${100 - Math.round(orderOdds() * 100)}% of them</p><p>Costs ${deskRules.order} capital</p>`, "Choose an issue", "ordersDesk()", !spendable(deskRules.order, "order"))}
 ${Object.entries(deskMoves)
   .filter(([, x]) => !x.hide?.())
   .map(([key, x]) => deskCard(x.name, `${x.text()}${x.off?.() ? `<p>${x.off()}</p>` : ""}${x.cost ? `<p>Costs ${x.cost} capital</p>` : ""}`, d.used[key] ? "✓ Done this turn" : "Do it", `moveDesk('${key}')`, !canMove(key)))
   .join("")}
 </div></article>`;
}
const legacyTotal = () => g.approval + (g.legacyPoints || 0) + (g.judges || 0) * 5;
const legacyRanks = [[175, "One of the great presidents"], [145, "A president people admire"], [110, "A solid president"], [75, "A forgettable president"], [0, "A failed presidency"]];
function legacyPanel() {
  const total = legacyTotal(),
    sigs = (g.signatures || []).filter((x) => !x.broken);
  return `<article class=pad><div class=invitation><small>Legacy score · ${total}</small><h2>${legacyRanks.find(([n]) => total >= n)[1]}</h2><p>Final approval ${g.approval}, legacy points ${g.legacyPoints || 0}, Supreme Court justices ${(g.judges || 0) * 5}.</p></div><p><b>Laws:</b> ${(g.laws || []).join(", ") || "None"}</p>${sigs.length ? `<p><b>Signature issues:</b> ${sigs.map((x) => `${issues[x.issue][0]} ${(g.sigEnacted || []).includes(x.issue) ? "✓" : "✗"}`).join(", ")}</p>` : ""}<div class=tools>${g.terms < 2 ? button("Run for reelection", "cycle(Math.round((g.approval-50)/3))") : g.role === 5 ? button("Pass the torch", "successor()") : button("Retire and review", "careerLibrary()")}</div></article>`;
}
function government() {
  if (!g.desk) openDesk();
  if (g.termYear > 4) termMedals();
  const d = g.desk,
    over = g.termYear > 4,
    sigs = (g.signatures || []).filter((x) => !x.broken),
    filled = Object.keys(d.cabinet).length,
    stat = (name, value) => `<div><small>${name}</small><b>${value}</b></div>`;
  const since = g.approval - (d.from?.approval ?? g.approval);
  $("main").innerHTML = `<div class="insider oval"><div class=ovalTop><div class=hero><div class=label>Term ${g.terms} · ${over ? "Final day" : `${deskSeasons[d.season]} ${g.year + g.termYear}`}</div>${playerPortrait()}<h1>President ${g.name}</h1></div>
 <div class=deskStats>${stat("Approval", `${g.approval}%${since ? ` <em>${plusMinus(since)} this term</em>` : ""}`)}${stat("Growth", g.growth + "%")}${stat("House", `${g.house}/435`)}${stat("Senate", `${g.senators}/100`)}${stat("Legacy", g.legacyPoints || 0)}</div>
 ${over ? "" : `<div class="insiderBar deskBar"><span><small>Capital</small><b>${d.capital}</b></span><span><small>Moves</small><b>${d.moves}</b></span>${button(d.event ? "Decide first" : "End turn →", "endSeason()", !!d.event)}</div>`}</div>
 <div class=ovalTools><p>${over ? "Your term is over. Here’s how it went." : d.note ? `<b>Latest:</b> ${d.note}` : `Turn ${(g.termYear - 1) * 3 + d.season + 1} of 12`}</p><div class=tools>${over ? "" : button(filled < 5 ? `Choose your cabinet · ${5 - filled} empty` : "Your cabinet", "cabinetDesk()").replace("<button", `<button class="${filled < 5 ? "deskGo" : ""}"`)}${button("Congress", "legislature()")}${button("Promises", "dealBook()")}${button("History", "historyBook()")}${over ? "" : button("Let staff finish the year", "askFinishYear()")}</div></div>
 <div class=ovalGrid><div class=ovalMain>${over ? legacyPanel() : decisionPanel() + billPanel() + movesPanel()}</div>
 <aside class=ovalSide>${over ? "" : cabinetPanel()}${congressPanel()}${sigs.length ? `<article class=pad><h2>Campaign priorities</h2><div class=sigPriorities>${sigs.map((x) => `<span class="${(g.sigEnacted || []).includes(x.issue) ? "done" : ""}">${issues[x.issue][0]}${(g.sigEnacted || []).includes(x.issue) ? " ✓" : ""}</span>`).join("")}</div></article>` : ""}
 <article class="pad ovalRecord"><h2>Presidential record</h2>${g.history.slice(-7).reverse().map((h) => `<p>${h}</p>`).join("")}</article></aside></div></div>`;
}
// Who holds each post, and what that does to the odds on their decisions.
function cabinetPanel() {
  const event = deskEvent();
  return `<article class="pad ovalCabinet"><h2>Cabinet</h2>${Object.entries(cabinetJobs)
    .map(([job, [title]]) => {
      const x = cabinetAt(job),
        odds = Math.round(cabinetOdds(job) * 100);
      return `<button class="ovalPost${event?.job === job ? " now" : ""}" onclick="cabinetDesk()"><span><small>${title}${event?.job === job ? " · This decision" : ""}</small><b>${x ? x.name : "Empty"}</b></span><em class="${odds < 0 ? "bad" : "good"}">${plusMinus(odds)}% odds</em></button>`;
    })
    .join("")}</article>`;
}
function congressPanel() {
  const bar = (name, n, all, need) =>
    `<div class="deskVote ${n >= need ? "enough" : ""}"><span>${name}</span><i><i style="width:${(n / all) * 100}%"></i><em style="left:${(need / all) * 100}%"></em></i><b>${n}, needs ${need}</b></div>`;
  const need = g.desk.simple ? 50 : 60;
  return `<article class="pad ovalCongress"><h2>Your party in Congress</h2>${bar("House", g.house, 435, 218)}${bar("Senate", g.senators, 100, need)}${need === 60 ? "<p>One money bill a year needs only 50 senators.</p>" : ""}</article>`;
}
function askFinishYear() {
  confirmAction("Let staff finish the year?", `<p>They take the safest choices and make no moves for you, so you lose ${deskRules.idle} approval each turn. Any bill still waiting dies.</p>`, "Finish the year", () => finishYear());
}
