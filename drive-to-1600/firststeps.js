// A first campaign starts with the map and four actions. The menus appear over the next three turns.
// g.learn is true only while that is happening. Saves without it show everything.
const warBasics = ["Forecast", "Polls", "Party lanes", "Operations"];
const stepNews = {
  1: "Start with the map. More tools appear over your next three turns.",
  2: "<b>New:</b> Polls & Data and the War Room show where you stand. The Primary budget pays for state teams and ads without using moves.",
  3: "<b>New:</b> Campaign has your staff, events and money. Media has interviews and debates. Weekly plan lines up your moves ahead of time.",
  4: "<b>New:</b> Coalition has voter groups, endorsements and rivals. Archive has your saves and past elections. That’s everything.",
};
// Anyone who has started or finished a campaign before already knows the menus.
function firstCampaign() {
  if (g?.people || g?.stage) return !!g.learn;
  return !loadSlots().some(Boolean) && !Object.keys(loadHonors().medals).length;
}
// 1 at launch, 2 once the first polls are in, 3 after the first contests, 4 is everything.
function toolLevel() {
  if (!g?.learn || g.watch || g.scenario || g.done || g.gov || g.ally || g.archive?.length || general()) return 4;
  return launchWindow() ? 1 : Math.min(4, g.t + 2);
}
function showAllTools() {
  g.learn = false;
  render();
}
const allToolsButton = () => `<button class=link onclick="if(dialog.open)dialog.close();showAllTools()">Show all tools</button>`;
function stepNote() {
  if (!g.learn) return "";
  const level = toolLevel();
  // The last note stays for one turn, then the first campaign looks like any other.
  if (level === 4 && g.t !== 2) {
    g.learn = false;
    return "";
  }
  return `<p class=stepNote>${stepNews[level]}${level < 4 && !coach() ? " " + allToolsButton() : ""}</p>`;
}
// Folds everything from the first heading on into topics you click to open.
function helpTopics(html) {
  const [intro, ...topics] = html.split("<h3>");
  return `${intro}<div class=helpTopics>${topics.map((x) => { const [title, body] = x.split("</h3>"); return `<details><summary>${title}</summary>${body}</details>`; }).join("")}</div>`;
}
