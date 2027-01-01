// Presentation shared by the big moments: photo banners, the end-turn check and the primary recap.
// Every photo here is credited in the photo archive (see archives in app.js).
const stagePhotos = {
  night: ["bain12.webp", "Convention crowd, Baltimore, 1912"],
  debate: ["bain1.webp", "Speaker’s stand, Baltimore, 1912"],
  floor: ["bain8.webp", "Convention in session, Chicago, 1912"],
};
function photoBanner(photo, kicker, title, sub = "", tag = "h3") {
  const [file, caption] = stagePhotos[photo];
  return `<section class="photoBanner ${photo}" style="--photo:url(${file})"><small>${kicker}</small><${tag}>${title}</${tag}>${sub ? `<p>${sub}</p>` : ""}<cite>${caption} · Library of Congress</cite></section>`;
}
// What ending this turn will do, shown beside the button so its label never changes.
function turnNote() {
  if (g.done) return "Race complete";
  if (launchWindow()) return "Ending the turn brings the first state polls";
  if (g.t === 18) return "Election Day · Returns come next";
  const tired = fatigueNote(weekFatigue());
  const left = 18 - g.t,
    label = general() ? (left === 1 ? "Last turn before Election Day" : `${left} turns to Election Day`) : roundTitle(g.t);
  return label + (tired ? ` · <b class=tiredNote>Tired: ${tired}</b>` : "");
}
const turnLabel = () =>
  g.done
    ? "Next chapter"
    : !g.watch && !launchWindow() && debateSlots.includes(g.t) && g.debated !== g.t
      ? "Start debate"
      : "End turn";
// Player-facing end turn. advance() itself never asks, so simulations and debates can call it directly.
function endTurn() {
  if (g.done || g.watch || !g.ap || g.skipMoveCheck || g.onStage != null) return advance();
  confirmAction(
    `${g.ap} unused move${g.ap === 1 ? "" : "s"}`,
    `<p>Unused moves don’t carry over. You could still hold a rally, run ads, open a field office or fundraise.</p>${quietTurn() && !(debateSlots.includes(g.t) && !missesDebate()) ? `<p><b>You haven’t made a move this turn.</b> A quiet campaign loses ${quietRules.momentum} momentum and ${Math.round((1 - quietRules.donors) * 100)}% of its donations.</p>` : ""}<label class=skipCheck><input type=checkbox id=skipMoves> Don’t ask again this campaign</label>`,
    "End turn anyway",
    () => {
      if ($("#skipMoves")?.checked) g.skipMoveCheck = true;
      advance();
    },
    "Keep planning",
  );
}
// Primary map: teal states are yours, each rival keeps one color.
const rivalColors = ["#d67b52", "#7268b5", "#b99b37", "#4b8bbf", "#b85c85", "#7d8790"];
function primaryRecap() {
  const done = states
    .map((s, i) => ({ s, i, r: g.primary[s.code] }))
    .filter((x) => x.r)
    .map((x) => ({ ...x, w: primaryWinner(x.r) }));
  if (!done.length) return "";
  const a = totals(),
    mine = done.filter((x) => x.w === 0),
    best = done.reduce((p, x) => (x.r.q > p.r.q ? x : p)),
    gap = (x) => (Math.max(...x.r.v) - x.r.v[0]) / (x.r.n || 1),
    close = done.filter((x) => x.w !== 0).sort((p, x) => gap(p) - gap(x))[0],
    wins = names().map((_, j) => done.filter((x) => x.w === j).length),
    fill = (j) => (j === 0 ? "#0b857a" : rivalColors[(j - 1) % rivalColors.length]);
  const facts = [
    ["Delegates", fmt(a[0]), pct(a[0] / majority()) + " of a majority"],
    ["Contests won", `${mine.length} of ${done.length}`, mine.length ? "Including " + mine.slice(0, 3).map((x) => x.s.name).join(", ") : "No first-place finishes"],
    ["Best state", best.s.name, pct(best.r.q) + " of the vote"],
    close ? ["Closest loss", close.s.name, "Lost by " + (gap(close) * 100).toFixed(1) + " points"] : ["Clean sweep", "Every state", "No contest lost"],
  ];
  return `<section class=primaryRecap><svg viewBox="-12 -5 1018 632" role=img aria-label="Primary map: ${mine.length} of ${done.length} contests won">${states
    .map((s) => {
      const x = done.find((d) => d.s === s);
      return `<path d="${s.path}" fill="${x ? fill(x.w) : "#d5dcdc"}" stroke="#fff" stroke-width="1.6"><title>${s.name}${x ? " · " + names()[x.w] : ""}</title></path>`;
    })
    .join("")}</svg><div class=recapKey>${names()
    .map((n, j) => (wins[j] ? `<span><i style="background:${fill(j)}"></i>${n} · ${wins[j]}</span>` : ""))
    .join("")}</div><div class=recapFacts>${facts.map(([k, v, note]) => `<div><small>${k}</small><b>${v}</b><span>${note}</span></div>`).join("")}</div></section>`;
}
// Low-priority strips live in one line under the map.
function campaignDesk() {
  const crisis = !g.done && shocks[g.crisis],
    head = crisis ? crisis[0] : g.clips?.[0]?.[2] || g.name + " enters the presidential race",
    safe = String(head).replaceAll("&", "&amp;").replaceAll("<", "&lt;"),
    brand = g.dossier?.brand;
  return `<details class="deskLine ${crisis ? "breaking" : ""}" ${g.deskOpen ? "open" : ""} ontoggle="g.deskOpen=this.open"><summary><strong>Campaign Wire</strong><span>${crisis ? "Breaking: " : ""}${safe}</span><b class=hqCaret>▾</b></summary><div>${toolbar()}${g.done ? "" : allyLink()}${brand ? `<div class=brandLine style="--brand:${brand.color}">${brand.mark} &nbsp; ${brand.slogan}${brand.hq ? ` <span class=brandHq>· HQ: ${brand.hq}</span>` : ""}</div>` : ""}${mayorStatus()}</div></details>`;
}

// Ending a turn without a single move costs momentum and donations. The launch turn, a debate night and simulated races don't count.
const quietRules = { momentum: 3, donors: 0.5 };
const quietTurn = () => !g.watch && !g.done && !g.stage && !launchWindow() && !g.plans.length && g.debated !== g.t && g.ap >= (g.staff.includes(0) ? 5 : 4);
// Everything waiting for the player, in one strip above the map: the most urgent item, then the rest behind one line.
function todoStrip() {
  const items = [
    surpriseAlert(), shadyAlert(), dealAlert(), signatureAlert(),
    typeof familyAlert === "function" ? familyAlert() : "",
    rivalAlert(), coach(),
    g.mood && !g.mood.picked && launchWindow() && !g.watch ? moodBar() : "",
    fallAlert(), springAlert(), recapCard(), challengeBar(),
  ].filter(Boolean);
  if (!items.length) return "";
  const [first, ...rest] = items,
    title = (html) => html.match(/<small>(.*?)<\/small>/)?.[1].split(" · ")[0] || "Your challenge";
  return `<section class=todo>${first}${rest.length ? `<details class=todoMore ${g.todoOpen ? "open" : ""} ontoggle="g.todoOpen=this.open"><summary><b>${rest.length} more</b> <span>${rest.map(title).join(" · ")}</span><i class=hqCaret>▾</i></summary>${rest.join("")}</details>` : ""}</section>`;
}
// The national mood sits with the tools once you have chosen your distance.
const moodChip = () =>
  !g.mood || g.done || (!g.mood.picked && launchWindow() && !g.watch)
    ? ""
    : `<button class=moodChip title="National mood" onclick="moodDesk()">${moodName()} · ${g.mood.self ? "you" : "president"} at ${Math.round(g.mood.approval)}%${g.mood.change ? (g.mood.change > 0 ? " ▲" : " ▼") : ""}</button>`;

// The full-screen result after November. nextChapter() in app.js opens it.
const sideColor = (i) => (i === 2 ? "#ffcf70" : i === g.p ? "#69baff" : "#f4887d");
// Who won, and the state that settled it: count the winner's states from safest to closest until they reach 270.
function raceStory() {
  const results = states.map((s) => g.final[s.code]),
    ev = names().map((_, i) => sum(results, (r) => r.a[i] || 0)),
    votes = names().map((_, i) => sum(results, (r) => r.v[i] || 0)),
    leads = (r, w) => (r.v[w] - Math.max(...r.v.filter((_, i) => i !== w))) / r.n,
    popular = g.settings[7] === 1,
    top = leaderIndex(popular ? votes : ev),
    winner = g.won ? 0 : popular ? top : ev[top] >= 270 ? top : -1;
  let decider = -1;
  if (winner >= 0 && !g.settings[7]) {
    let total = 0;
    for (const i of states
      .map((_, i) => i)
      .filter((i) => leaderIndex(results[i].a) === winner)
      .sort((a, b) => leads(results[b], winner) - leads(results[a], winner))) {
      total += states[i].ev;
      if (total >= 270) {
        decider = i;
        break;
      }
    }
  }
  const gap = (r) => {
    const v = r.v.slice().sort((a, b) => b - a);
    return v[0] - v[1];
  };
  const closest = leaderIndex(results.map((r) => -gap(r) / r.n));
  return { results, ev, votes, winner, decider, closest, gap };
}
function finalScreen(celebrate = false) {
  const { results, ev, votes, winner, decider, closest, gap } = raceStory(),
    who = names(),
    all = sum(votes, (x) => x),
    family = g.won && company(g.person, g.year),
    fact = (label, title, text) => `<div><small>${label}</small><b>${title}</b><p>${text}</p></div>`,
    lead = (i) => `${who[leaderIndex(results[i].v)]} by ${fmt(gap(results[i]))} ${gap(results[i]) === 1 ? "vote" : "votes"} (${gap(results[i]) / results[i].n < 0.0005 ? "under 0.1%" : pct(gap(results[i]) / results[i].n)})`,
    notes = [
      g.moodResult,
      betResult(),
      g.scenario?.year === g.year ? g.scenario.title + " · " + (g.scenario.complete ? "Challenge complete" : "Challenge missed") : "",
      family ? `${g.name} celebrates with ${family}.` : "",
    ].filter(Boolean);
  const title = g.won ? "President-elect " + g.name : winner > 0 ? who[winner] + " wins the presidency" : "Nobody reached 270";
  const more = button("Campaign autopsy", "autopsy()") + button("Presidential library", "careerLibrary()") + button("Review history", "historyBook()") + (g.role === 5 ? button("Pass the torch", "successor()") : "");
  modal(
    g.won ? "Elected president" : "Presidential race lost",
    `<section class="finale ${g.won ? "won" : "lost"}">
 ${g.won && celebrate && !calmMotion() ? `<div class=confetti aria-hidden=true>${join(Array.from({ length: 36 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${["#69baff", "#fff8e8", "#f4887d", "#ffcf70"][i % 4]};animation-delay:${((i * 13) % 20) / 10}s;animation-duration:${3 + (i % 5) * 0.5}s"></i>`))}</div>` : ""}
 <header><div class=finaleFace>${family ? groupPortrait(g.person, currentAge(), g.look, g.year) : playerPortrait()}</div><div><small>${g.year} · ${g.won ? "Elected president" : "Presidential race lost"}</small><h1>${title}</h1><p>${g.won ? (g.mate ? `You and ${g.mate} won the White House.` : "You won the White House.") : winner > 0 ? `${g.name}’s campaign ends ${g.settings[7] ? "here" : `${fmt(270 - ev[0])} electoral votes short`}.` : `${g.name} finished with ${fmt(ev[0])} electoral votes, and the White House goes to the other party.`}</p></div></header>
 <div class=finaleScore>${join(who.map((n, i) => `<div><strong style="color:${sideColor(i)}">${fmt(ev[i])}</strong><b>${n}</b><span>${fmt(votes[i])} votes · ${pct(votes[i] / all)}</span></div>`))}</div>
 <div class=evTrackWrap><span class=ev270>270 to win</span><div class=evTrack>${join(ev.map((n, i) => `<span style="width:${(n / 538) * 100}%;background:${sideColor(i)}"></span>`))}</div></div>
 <div class=finaleBody><svg viewBox="-12 -5 1000 632" role=img aria-label="Final map of the states each candidate won">${join(states.map((s, i) => `<path d="${s.path}" fill="${sideColor(leaderIndex(results[i].a))}" stroke="#0b203b" stroke-width="1.4"><title>${s.name} · ${lead(i)}</title></path>`))}${decider >= 0 ? `<path d="${states[decider].path}" fill="none" stroke="#fff8e8" stroke-width="5"/>` : ""}</svg>
 <div class=finaleFacts>${decider >= 0 ? fact(g.won ? "The state that put you over 270" : "The state that decided it", states[decider].name, lead(decider) + (decider === closest ? ", the closest state of the night" : "")) : ""}${decider === closest ? "" : fact("Closest state", states[closest].name, lead(closest))}${winner >= 0 && !g.settings[7] && leaderIndex(votes) !== winner ? fact("Popular vote", "A split decision", `${who[leaderIndex(votes)]} won more votes nationwide`) : ""}${notes.length ? `<div class=finaleNotes>${join(notes.map((x) => `<p>${x}</p>`))}</div>` : ""}</div></div>
 <div class="tools finaleNext">${button(g.won ? "Take office →" : "Plan a comeback →", g.won ? "inaugurate()" : "cycle()").replace("<button ", "<button class=gold ")}${more}</div>
 ${g.won ? "" : `<div class=finaleOther>${interimChoices()}<h3>Other paths</h3><div class=tools>${button("Switch parties & run", 'g.p=1-g.p;g.partyLabel=g.p?"Republican":"Democratic";cycle()')}${button("Accept cabinet post · +2 momentum", 'g.history.push(g.year+" · Cabinet appointment");cycle(2)')}</div></div>`}
</section>`,
  );
}
