// Desktop layout: Campaign HQ and the Oval Office fit the window. Their screens are tabs in one full-window War Room or White House.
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
// A first campaign starts with the basic tabs. See firststeps.js.
const warTabShown = (tab) => warTabReady(tab) && (toolLevel() > 3 || warBasics.includes(tab[0]));
// Opens the tab you used last.
function openWar() {
  const tab = warTabs.find((x) => x[0] === warTab && warTabShown(x)) || warTabs.find(warTabShown);
  globalThis[tab[2]]();
}
// The same for a president, over the Oval Office.
const ovalTabs = [
  ["Bills", "Send Congress a bill", "billDesk", () => deskOpen()],
  ["Executive orders", "Sign an executive order", "ordersDesk", () => deskOpen()],
  ["Cabinet", "Your cabinet", "cabinetDesk", () => deskOpen()],
  ["Congress", "Congress · last roll call", "legislature"],
  ["Promises", "Campaign promises", "dealBook"],
  ["History", "Political history", "historyBook"],
];
// The tab a window belongs to, if the screen behind it has a room for it. Opened anywhere else, it stays an ordinary window.
const roomTab = (title) => ($("main > .desk") && warTabOf(title)) || ($("main > .oval") && ovalTabs.find((x) => x[1] === title));
// modal() uses this for any window that belongs to a room.
function warFrame(tab, body) {
  const war = warTabs.includes(tab),
    room = war ? "War Room" : "White House";
  if (war) warTab = tab[0];
  return `<div class=warHead><h2>${room}</h2><div class=warTabs>${(war ? warTabs : ovalTabs)
    .filter((x) => x === tab || (war ? warTabShown(x) : warTabReady(x)))
    .map((x) => `<button ${x === tab ? 'class=on aria-current="page"' : ""} onclick="${x[2]}()">${x[0]}</button>`)
    .join("")}</div><button class=warClose aria-label="Close the ${room}" onclick="dialog.close()">×</button></div><div class=warBody>${body}</div>`;
}
// Two columns on wide screens, one on narrow ones.
const warCols = (left, right, cls = "") => `<div class="warCols ${cls}"><div>${left}</div><div>${right}</div></div>`;

const deskWide = 1200;
// The map takes whatever height is left under the toolbar, so the main screen needs little or no scrolling.
function layoutDesk() {
  const grid = $("main > .grid"),
    under = $("main > .grid .underMap");
  if (!grid?.style?.setProperty || !grid.getBoundingClientRect || innerWidth < deskWide) return;
  const room = innerHeight - grid.getBoundingClientRect().top - (window.scrollY || 0) - 14 - (typeof pad !== "undefined" && pad.on ? 44 : 0), // the controller hints need a strip at the bottom
    strip = (under?.offsetHeight || 0) + 10,
    // From 1600px the calendar and news sit under the panel. Below that they go under the map, past the fold if it's short.
    beside = innerWidth >= 1600,
    fits = room - strip >= 560;
  grid.style.setProperty("--mapH", Math.max(320, beside || !fits ? room : room - strip) + "px");
  grid.style.setProperty("--panelH", Math.max(320, beside ? room - strip : room) + "px");
}
addEventListener("resize", layoutDesk);
document.addEventListener("toggle", (e) => {
  if (e.target.closest?.(".todo")) layoutDesk();
}, true);
