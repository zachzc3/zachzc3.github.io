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
