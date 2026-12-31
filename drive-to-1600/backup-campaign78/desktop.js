// Desktop layout: Campaign HQ fits the window, and every analysis screen is a tab in one full-window War Room.
// Each tab has its label, the window title it replaces, the function that opens it and when it's available.
const warTabs = [
  ["Forecast", "The Colbalt List", "colbaltList"],
  ["Polls", "Polling desk", "forecasts"],
  ["Pollsters", "Pollster report card", "firmGuide"],
  ["Party lanes", "Race overview", "raceDesk", () => !general() && !g.scenario],
  ["County atlas", "Research department", "researchDesk"],
  ["Swingometer", "Swingometer", "swingDesk", () => !g.done],
  ["Population", "Population & electoral power", "populationDesk"],
  ["Past elections", "Election & migration atlas", "dataDesk"],
  ["Operations", "War room", "war", () => !g.done],
  ["Autopsy", "Campaign autopsy", "autopsy", () => g.done],
];
let warTab = "Forecast";
const warTabOf = (title) => warTabs.find((x) => x[1] === title);
const warTabReady = (tab) => !tab[3] || !!tab[3]();
// Opens the tab you used last.
function openWar() {
  const tab = warTabs.find((x) => x[0] === warTab && warTabReady(x)) || warTabs.find(warTabReady);
  globalThis[tab[2]]();
}
// modal() uses this for any window that belongs to the War Room.
function warFrame(tab, body) {
  warTab = tab[0];
  return `<div class=warHead><h2>War Room</h2><div class=warTabs>${warTabs
    .filter(warTabReady)
    .map((x) => `<button ${x === tab ? 'class=on aria-current="page"' : ""} onclick="${x[2]}()">${x[0]}</button>`)
    .join("")}</div><button class=warClose aria-label="Close the War Room" onclick="dialog.close()">×</button></div><div class=warBody>${body}</div>`;
}
// Two columns on wide screens, one on narrow ones.
const warCols = (left, right, cls = "") => `<div class="warCols ${cls}"><div>${left}</div><div>${right}</div></div>`;

const deskWide = 1200;
// The map takes whatever height is left under the toolbar, so the main screen needs little or no scrolling.
function layoutDesk() {
  const grid = $("main > .grid"),
    under = $("main > .grid .underMap");
  if (!grid?.style?.setProperty || !grid.getBoundingClientRect || innerWidth < deskWide) return;
  const room = innerHeight - grid.getBoundingClientRect().top - (window.scrollY || 0) - 14,
    strip = (under?.offsetHeight || 0) + 10,
    // From 1600px the calendar and news sit under the panel. Below that they go under the map, past the fold if it's short.
    beside = innerWidth >= 1600,
    fits = room - strip >= 560;
  grid.style.setProperty("--mapH", Math.max(430, beside || !fits ? room : room - strip) + "px");
  grid.style.setProperty("--panelH", Math.max(430, beside ? room - strip : room) + "px");
}
addEventListener("resize", layoutDesk);
document.addEventListener("toggle", (e) => {
  if (e.target.closest?.(".todo")) layoutDesk();
}, true);
