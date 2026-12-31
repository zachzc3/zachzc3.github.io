// Achievements: when they're earned, the notice that says so, and the page that lists them.
// Names and descriptions are in honors (campaign.js). An achievement is kept for every campaign on this computer.
// The keys never change: saves use them, and Steam will need the same ones.
const honorGroups = [
  ["Getting started", ["climb", "homeSeat", "firstWin", "stage", "coalition"]],
  ["The nomination", ["nominee", "bigNight", "underdog", "floor", "kingmaker", "passed"]],
  ["The general election", ["victory", "photoFinish", "splitVote", "crossover", "sweep", "longGame", "iron"]],
  ["In office", ["fullCabinet", "law", "priority", "encore", "legacy", "second", "cabinetAlly", "cityHall", "heartbeat"]],
  ["Historical challenges", ["challenge"]],
];
const medalRules = { bigNight: 5, photoFinish: 285, lean: 0.43, sweep: 400, legacy: 145 };

// Each check runs at the moment the result is final.
function primaryMedals(wins, contests) {
  if (wins) award("firstWin");
  if (contests >= medalRules.bigNight && wins === contests) award("bigNight");
}
function nominationMedals(clinched) {
  award("nominee");
  if (g.standing === 2) award("underdog");
  if (!clinched) award("floor");
}
function electionMedals(ev) {
  if (ev >= medalRules.sweep) award("sweep");
  // A state where at least 57% of voters usually back the other party.
  if (states.some((s) => carriedState(s) && (g.p ? 1 - partyLean(s) : partyLean(s)) <= medalRules.lean)) award("crossover");
  if (!g.won) return;
  award("victory");
  if (ev >= 270 && ev <= medalRules.photoFinish) award("photoFinish");
  const votes = names().map((_, i) => sum(states, (s) => g.final[s.code].v[i] || 0));
  if (votes[0] < Math.max(...votes.slice(1))) award("splitVote");
  if (ironRules()) award("iron");
}
const carriedState = (s) => {
  const v = g.final[s.code].v;
  return v[0] > Math.max(...v.slice(1));
};
function termMedals() {
  if (legacyTotal() >= medalRules.legacy) award("legacy");
}

// The notice. It sits above any window, and waits its turn if you earn two at once.
const medalQueue = [];
let medalShowing = false;
function medalNotice(id) {
  if (!document.body?.appendChild || !honors[id]) return;
  medalQueue.push(id);
  if (!medalShowing) nextMedal();
}
function nextMedal() {
  const id = medalQueue.shift();
  medalShowing = !!id;
  if (!id) return;
  let el = document.querySelector("#medalNotice");
  if (!el) {
    el = document.createElement("div");
    el.id = "medalNotice";
    el.setAttribute("role", "status");
    el.setAttribute("popover", "manual");
    document.body.appendChild(el);
    // A window that opens later would cover the notice, so bring the notice back to the front.
    new MutationObserver(() => {
      if (dialog.open && el.matches(":popover-open")) raiseMedal(el);
    }).observe(dialog, { attributes: true, attributeFilter: ["open"] });
  }
  el.innerHTML = `<span class=medalStar aria-hidden=true>★</span><div><small>Achievement unlocked</small><b>${honors[id][0]}</b><p>${honors[id][1]}</p></div>`;
  el.classList.remove("raised");
  el.showPopover?.();
  sound("medal");
  setTimeout(() => {
    if (el.matches?.(":popover-open")) el.hidePopover();
    setTimeout(nextMedal, 300);
  }, 6000);
}

function raiseMedal(el) {
  el.classList.add("raised");
  el.hidePopover();
  el.showPopover();
}

function achievementsPage() {
  const medals = { ...loadHonors().medals, ...(g.medals || {}) },
    open = openHonors().map(([id]) => id),
    earned = honorsEarned(medals);
  modal(
    "Achievements",
    `<div class=medalTop><b>${earned} of ${open.length} earned</b><progress max=${open.length} value=${earned}></progress></div>
    ${honorGroups
      .map(([title, ids]) => [title, ids.filter((id) => open.includes(id))])
      .filter(([, ids]) => ids.length)
      .map(
        ([title, ids]) =>
          `<h3>${title} <small>${ids.filter((id) => medals[id]).length} / ${ids.length}</small></h3><div class=honorGrid>${ids
            .map((id) => `<div class="${medals[id] ? "earned" : ""}"><small>${medals[id] ? "★ Earned in " + medals[id] : "Not yet"}</small><h3>${honors[id][0]}</h3>${honors[id][1]}</div>`)
            .join("")}</div>`,
      )
      .join("")}
    <p>Achievements stay with you across every campaign on this computer. Races you only watch don’t count.</p>
    <div class=tools>${button("Presidential library", "careerLibrary()")}${button("Close", "dialog.close()")}</div>`,
  );
}
