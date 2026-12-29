// The media tour: a book, made-up shows with made-up hosts, and campus drives.
// g.book lasts the whole campaign. g.tour holds appearances, and clears at the nomination.
const tourRules = {
  bookBy: 3, // A book has to be out before this turn
  drives: 2,
  drive: 0.02, // Extra votes a campus drive finds where young voters are most common
  driveCost: 0.004, // Support it costs where seniors are most common
  young: [0.16, -0.042], // Young voters: places with fewer seniors than average
};
const books = [
  { name: "Policy book", note: "Your plans, chapter by chapter.", advance: 100, m: 2, risk: 0, story: 0 },
  { name: "Safe memoir", note: "Family, faith and hometown lessons.", advance: 250, m: 3, risk: 0.02, story: 0.03 },
  { name: "Candid memoir", note: "Regrets, feuds and all.", advance: 500, m: 5, risk: 0.05, story: 0.1 },
];
// group is a voter group from staff.js, or "young". gain is support where that group is most common. slip is a momentum loss.
const shows = [
  { name: "The Midnight Desk", kind: "Late-night comedy", group: 1, reach: "city voters", gain: 0.006, m: 2, odds: 0.7, skill: 0, slip: 3, won: "The audience laughs with you.", lost: "The joke lands badly, and the clip is everywhere." },
  { name: "Long Haul", kind: "Three-hour podcast", group: 4, reach: "working-class voters", gain: 0.02, m: 0, odds: 0.6, skill: 4, slip: 4, won: "Listeners who skip the news hear you out.", lost: "In hour three, you say something you can’t take back." },
  { name: "Extra Lives", kind: "Game stream", group: "young", reach: "young voters", gain: 0.006, turnout: 0.012, m: 0, odds: 0.65, skill: 0, slip: 3, won: "You lose the game and win the chat.", lost: "You become a meme, and not a kind one." },
  { name: "The Sunday Table", kind: "Faith and family radio", group: 2, reach: "faith communities", gain: 0.011, m: 0, odds: 0.8, skill: 4, slip: 2, won: "Callers say you sound sincere.", lost: "A caller catches you out on scripture." },
  { name: "Morning Kitchen", kind: "Daytime TV", group: 3, reach: "seniors", gain: 0.008, m: 1, odds: 0.9, skill: 5, slip: 1, won: "You cook, you chat, nothing burns.", lost: "You burn the eggs and mix up the town." },
];
const tourOpen = () => !g.done && !g.watch && !g.gov && !g.stage && !g.convention;
const driveFee = () => genCash(120, 2);
// Better-known candidates get bigger advances.
const bookAdvance = (i) => scaleCash(books[i].advance * [0.6, 1, 1.5][g.standing ?? 1]);
const bookRisk = () => (g.book ? books[g.book.kind].risk : 0);
const bookStory = () => (g.book ? books[g.book.kind].story : 0);
const showOdds = (x) => clamp(x.odds + 0.08 * (skill(x.skill) - 1), 0.4, 0.95);
const tourAppearances = () => g.tour?.shows || [];
const youngShare = (c) => clamp((c.demo.senior - tourRules.young[0]) / tourRules.young[1], -1, 1);
const tourShare = (group, c) => Math.max(0, group === "young" ? youngShare(c) : groupShare(group, c));
function tourSupport(c) {
  if (!g.tour) return 0;
  let total = 0;
  for (const { i, ok } of g.tour.shows) if (ok) total += shows[i].gain * tourShare(shows[i].group, c);
  if (g.tour.drives) total -= g.tour.drives * tourRules.driveCost * Math.max(0, -youngShare(c));
  return total;
}
// Votes from young supporters who'd have stayed home, as a share of turnout.
function tourTurnout(c) {
  if (!g.tour) return 0;
  let rate = g.tour.drives * tourRules.drive;
  for (const { i, ok } of g.tour.shows) if (ok) rate += shows[i].turnout || 0;
  return rate && rate * Math.max(0, youngShare(c));
}

function tourDone(note) {
  clearToast(true);
  lastActionUndo = null;
  g.matchups = null;
  render();
  tourDesk(note);
}
const canPublish = () => tourOpen() && !g.book && !general() && g.t < tourRules.bookBy && !!g.ap;
function publishBook(i) {
  if (!books[i] || !canPublish()) return;
  g.ap--;
  g.book = { kind: i, advance: bookAdvance(i), given: false };
  g.m += books[i].m;
  g.clips.unshift([dates[g.t], "Book news", `${g.name} publishes a ${books[i].name.toLowerCase()}`]);
  tourDone(`Your ${books[i].name.toLowerCase()} is out. ${money(g.book.advance)} goes to your personal money, and you gain ${books[i].m} momentum.`);
}
function giveAdvance() {
  if (!tourOpen() || !g.book || g.book.given) return;
  g.book.given = true;
  g.cash += g.book.advance;
  g.m--;
  g.clips.unshift([dates[g.t], "Campaign wire", `${g.name} puts a book advance into the campaign`]);
  tourDone(`You put ${money(g.book.advance)} into the campaign. −1 momentum.`);
}
const canAppear = (i) => tourOpen() && !!shows[i] && !!g.ap && g.interview !== g.t && !tourAppearances().some((x) => x.i === i);
function appear(i) {
  if (!canAppear(i)) return;
  const x = shows[i],
    ok = Math.random() < showOdds(x);
  g.ap--;
  // One interview or show per turn.
  g.interview = g.t;
  g.tour ??= { shows: [], drives: 0 };
  g.tour.shows.push({ i, ok });
  g.m += ok ? x.m : -x.slip;
  g.clips.unshift([dates[g.t], x.name, ok ? `${g.name} wins over ${x.reach}` : `${g.name} stumbles on air`]);
  tourDone(ok ? `${x.won} ${showGain(x)}.` : `${x.lost} −${x.slip} momentum.`);
}
const showGain = (x) =>
  [`+${(x.gain * 100).toFixed(1)} points where ${x.reach} are common`, x.turnout ? `${(x.turnout * 100).toFixed(1)}% more votes from them` : "", x.m ? `+${x.m} momentum` : ""].filter(Boolean).join(", ");
const canDrive = () => tourOpen() && !!g.ap && g.cash >= driveFee() && (g.tour?.drives || 0) < tourRules.drives;
function campusDrive() {
  if (!canDrive()) return;
  g.ap--;
  g.cash -= driveFee();
  g.tour ??= { shows: [], drives: 0 };
  g.tour.drives++;
  g.clips.unshift([dates[g.t], "Campaign trail", `${g.name} registers voters on college campuses`]);
  tourDone(`Volunteers sign up new voters. ${(tourRules.drive * 100).toFixed(1)}% more votes where young voters are common.`);
}

function tourDesk(note = "") {
  const booked = g.interview === g.t,
    drives = g.tour?.drives || 0,
    phase = general() ? "Election Day" : "the convention",
    label = (html, text) => html.replace("<button", `<button aria-label="${text}"`),
    odds = (x) => Math.round(showOdds(x) * 100);
  const bookPart = g.book
    ? `<p><b>${books[g.book.kind].name}</b> · ${money(g.book.advance)} advance${g.book.given ? ", now in your campaign" : " in your personal money"}${bookRisk() ? ` · Bad news is ${Math.round(bookRisk() * 100)} points more likely each turn` : ""}</p>${g.book.given ? "" : button(`Put it into the campaign · +${money(g.book.advance)}, −1 momentum`, "giveAdvance()", !tourOpen())}`
    : general() || g.t >= tourRules.bookBy
      ? "<p>It’s too late for a book this campaign. Publishers want it out before voting gets busy.</p>"
      : `<p>One per campaign, for 1 action. It has to be out before ${dates[tourRules.bookBy]}. The advance is personal money, which you can put into the campaign later.</p><div class=venues>${books
          .map((x, i) => `<div class=venue><b>${x.name}</b><p>${x.note}</p><p class=good>${money(bookAdvance(i))} advance</p><p class=good>+${x.m} momentum</p>${x.risk ? `<p class=bad>Bad news ${Math.round(x.risk * 100)} points likelier each turn</p><p class=bad>An October story about you ${Math.round(x.story * 100)} points likelier</p>` : "<p>Nothing for opponents to use</p>"}${label(button("Publish", `publishBook(${i})`, !canPublish()), `Publish a ${x.name.toLowerCase()}`)}</div>`)
          .join("")}</div>`;
  // A book has a deadline, so it leads while you can still publish one.
  const early = !g.book && !general() && g.t < tourRules.bookBy,
    bookSection = `<h3>Your book</h3>${bookPart}`;
  modal(
    "Media tour",
    `<div class=invitation><small>${g.ap} action${g.ap === 1 ? "" : "s"} left · ${money(g.cash)}</small><h2>${note || "Go where the voters are"}</h2><p>${note ? "" : "Every show reaches different people. The longer and looser it is, the more it can win you, and the easier it is to slip up."}</p></div>
 ${early ? bookSection : ""}<h3>Shows</h3><p>Each costs 1 action. You can do one show or newsroom interview per turn, and each show once before ${phase}.${booked ? " <b>You’ve already been on air this turn.</b>" : ""}</p>
 <div class=venues>${shows
   .map((x, i) => {
     const past = tourAppearances().find((y) => y.i === i);
     return `<div class="venue${past ? " tourPast" : ""}"><b>${x.name}</b><small>${x.kind}</small>${
       past ? `<p class=${past.ok ? "good" : "bad"}>${past.ok ? "Went well: " + showGain(x) : `You slipped up: −${x.slip} momentum`}</p>`
         : `<p class=good>${odds(x)}% chance: ${showGain(x)}</p><p class=bad>${100 - odds(x)}% chance: −${x.slip} momentum</p><p>${skillsList[x.skill]} helps</p>`
     }${label(button(past ? "✓ Done" : "Go on", `appear(${i})`, !canAppear(i)), past ? `${x.name}, done` : `Go on ${x.name}`)}</div>`;
   })
   .join("")}</div>
 <h3>Campus drives · ${drives} of ${tourRules.drives}</h3><p>Be the party of the young. Each drive finds ${(tourRules.drive * 100).toFixed(1)}% more votes for you where young voters are common, and costs ${(tourRules.driveCost * 100).toFixed(1)} points where seniors are.</p>${button(`Hold a campus drive · 1 action, ${money(driveFee())}`, "campusDrive()", !canDrive())}
 ${early ? "" : bookSection}
 <p>All shows and hosts are made up. The game has no data on young voters, so it treats places with few seniors as young.</p>`,
  );
}
