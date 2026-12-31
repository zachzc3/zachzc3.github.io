// Rallies. The crowd depends on where you are, how popular you are, luck and, outdoors, the weather.
// Effects are statewide. In a single county they're about seven times stronger but stay local.
const venues = [
  { name: "Town square", note: "Outdoors", seats: 1500, cost: 60, gain: 0.01, fatigue: 1, news: 0, outdoor: true },
  { name: "Fairgrounds", note: "Outdoors", seats: 8000, cost: 100, gain: 0.016, fatigue: 2, news: 1, outdoor: true },
  { name: "Indoor arena", note: "Indoors", seats: 15000, cost: 220, gain: 0.031, fatigue: 2, news: 2, outdoor: false },
];
const rallyRules = {
  crowd: 3200, // Interest in a place with a million people when your support is average
  luck: 0.3, // How far a crowd can land from the estimate, either way
  storm: 0.5, // Share of an outdoor crowd that still comes in bad weather
  repeat: 0.7, // Interest left for a second rally in one state in one turn
  full: 0.97,
  empty: 0.5,
  county: 0.09 / 0.013,
  primary: 1.3, // Rallies move more voters in a primary, where people are still getting to know you
};
const venueCost = (v) => genCash(venues[v].cost * (g.bg === 3 ? 0.5 : 1), 2);
const rallyTalent = () => persuasion() * (1 + 0.1 * (skill(0) - 1) + (g.trait === 1 ? 0.2 : 0));
const rallyLocal = (s, c) => (c ? rallyRules.county : 1);

// How many people want to come, before luck and weather.
function rallyInterest(s, c) {
  // A county event also draws from its neighbors.
  const people = (c ? Math.min(s.pop, c.pop * 3) : s.pop) / 1e6,
    result = poll(s),
    share = (c ? result.rows[s.cs.indexOf(c)] : result).q,
    held = g.rallied?.turn === g.t ? g.rallied.states.filter((code) => code === s.code).length : 0;
  return rallyRules.crowd * Math.max(0.02, people) ** 0.4 * clamp(share / (general() ? 0.48 : 0.24), 0.5, 1.8) *
    clamp(1 + g.m * 0.04, 0.6, 1.5) * rallyRules.repeat ** held;
}
// Chance of bad weather. Northern winters are worst. Rallies booked in the weekly plan have a forecast for each day (0–6).
function rallyForecast(s, day = null) {
  const month = dates[g.t].slice(0, 3),
    north = s.code === "AK" ? 1 : clamp(1 - s.pos[1] / 600, 0, 1),
    winter = ["Nov", "Dec", "Jan", "Feb", "Mar"].includes(month) && north > 0.35 && !["CA", "NV", "OR", "WA"].includes(s.code),
    chance = clamp(0.2 + noise(g.t * 53 + codes.indexOf(s.code) * 3) * 0.3 + (winter ? north * 0.3 : 0) + (day == null ? 0 : noise(g.t * 29 + codes.indexOf(s.code) * 7 + day * 41) * 0.4), 0.05, 0.6);
  return { chance, kind: winter ? "snow" : ["Jun", "Jul", "Aug", "Sep"].includes(month) ? "storms" : "rain" };
}
// Rallies you hold yourself see the same weather all turn.
function rallyStorm(s, day = null) {
  return noise(g.t * 97 + codes.indexOf(s.code) * 11 + 5 + (day == null ? 0 : (day + 1) * 59)) + 0.5 < rallyForecast(s, day).chance;
}
function rallyResult(v, s, c, interest) {
  const venue = venues[v],
    crowd = Math.round(Math.min(venue.seats, interest)),
    fill = crowd / venue.seats;
  return {
    crowd, fill,
    gain: venue.gain * (general() ? 1 : rallyRules.primary) * fill * rallyTalent() * rallyLocal(s, c),
    news: fill >= rallyRules.full ? venue.news : fill < rallyRules.empty ? -venue.news : 0,
  };
}
const rallyAllowed = (v) => !!venues[v] && !(general() ? g.final : g.primary)[codes[stateIndex]] && !!g.ap && !g.done && !g.watch && !g.convention && g.cash >= venueCost(v);
// Draws the crowd and applies its effects. Rallies you hold and rallies in the weekly plan both use this.
function rallyNow(v, s, c, day = null, topic=-1) {
  const venue = venues[v],
    storm = venue.outdoor && rallyStorm(s, day),
    luck = 1 + (Math.random() * 2 - 1) * rallyRules.luck,
    { crowd, gain:baseGain, news } = rallyResult(v, s, c, rallyInterest(s, c) * luck * (storm ? rallyRules.storm : 1)),
    gain=baseGain*(1+speechEffect(topic,s,c)),
    key = c?.id || s.code,
    place = c ? c.name + ", " + s.code : s.name;
  if(topic>=0)g.speeches=[...(g.speeches||[]),{topic,t:g.t,year:g.year}].slice(-24);
  logOutlay(s,"Rallies",venueCost(v));
  g.m += news;
  g.boost[key] = (g.boost[key] || 0) + gain;
  if (g.rallied?.turn !== g.t) g.rallied = { turn: g.t, states: [] };
  g.rallied.states.push(s.code);
  g.clips.unshift([dates[g.t], "Campaign trail", `${g.name} draws ${fmt(crowd)} to the ${venue.name.toLowerCase()} in ${place}${news > 0 ? ", a full house" : news < 0 ? `, with ${fmt(venue.seats - crowd)} empty places` : ""}`]);
  return { crowd, gain, news, place, storm: storm && rallyForecast(s, day).kind };
}
function holdRally(v) {
  if (!rallyAllowed(v)) return;
  const s = states[stateIndex];
  g.cash -= venueCost(v);
  g.ap--;
  g.fatigue += venues[v].fatigue;
  const topic=($("#speechTopic")?.selectedIndex||0)-1;
  const { crowd, gain, news, place, storm } = rallyNow(v, s, s.cs[county],null,topic);
  if(topic>=0)g.clips.unshift([dates[g.t],"Speech",localTopics[topic]+" in "+place+" · +"+(gain*100).toFixed(2)+" support points"]);
  const mood = news > 0 ? "A full house" : news < 0 ? "Empty seats" : "",
    line = `${fmt(crowd)} people came to see you in ${place}${storm ? ` despite ${storm}` : ""} · ${plusMinus(gain * 100, 1)} points${mood ? ` · ${mood}, ${plusMinus(news, 0)} momentum` : ""}`;
  // Crowds are a gamble, so a rally can't be taken back.
  clearToast(true);
  dialog.close();
  render();
  showToast(line);
}
function rallyDesk() {
  if (g.done || g.watch || g.convention) return;
  const s = states[stateIndex],
    c = s.cs[county],
    interest = rallyInterest(s, c),
    { chance, kind } = rallyForecast(s),
    span = (low, high, digits) => (low.toFixed(digits) === high.toFixed(digits) ? high.toFixed(digits) : `${low.toFixed(digits)}–${high.toFixed(digits)}`),
    round = (n) => Math.round(n / 50) * 50,
    people = (low, high) => (round(low) === round(high) ? fmt(round(high)) : `${fmt(round(low))}–${fmt(round(high))}`);
  modal(
    "Plan a rally",
    `<div class=invitation><small>${c ? c.name + ", " + s.code : s.name} · ${g.ap} action${g.ap === 1 ? "" : "s"} left · ${money(g.cash)}</small><h2>${people(interest * (1 - rallyRules.luck), interest * (1 + rallyRules.luck))} people want to come</h2><p>${Math.round(chance * 100)}% chance of ${kind}, which would halve an outdoor crowd. Crowds grow with population, your support here and your momentum.</p></div>
 ${speechPicker(s,c)}<div class=venues>${venues
   .map((venue, v) => {
     const low = rallyResult(v, s, c, interest * (1 - rallyRules.luck)),
       high = rallyResult(v, s, c, interest * (1 + rallyRules.luck)),
       wet = rallyResult(v, s, c, interest * rallyRules.storm);
     return `<div class=venue><b>${venue.name}</b><small>${venue.note} · Holds ${fmt(venue.seats)}</small><div class=venueFill role=img aria-label="${Math.round(low.fill * 100) === Math.round(high.fill * 100) ? `About ${Math.round(high.fill * 100)}%` : `Between ${Math.round(low.fill * 100)}% and ${Math.round(high.fill * 100)}%`} full"><i style="width:${high.fill * 100}%"></i><em style="width:${low.fill * 100}%"></em></div><p>Likely crowd <b>${people(low.crowd, high.crowd)}</b></p><p class=good>${span(low.gain * 100, high.gain * 100, 1)} points ${c ? "in this county" : "statewide"}</p>${venue.news ? `<p>${plusMinus(venue.news, 0)} momentum if it fills up, ${plusMinus(-venue.news, 0)} if it’s under half full</p>` : "<p>Too small to make national news</p>"}${venue.outdoor ? `<p>In ${kind}: about ${people(wet.crowd, wet.crowd)} people</p>` : "<p>Weather doesn’t matter</p>"}<p${fatigueNote(weekFatigue() + venue.fatigue) ? " class=bad" : ""}>Fatigue +${venue.fatigue}${fatigueNote(weekFatigue() + venue.fatigue) ? `, for ${weekFatigue() + venue.fatigue} in all. That ${fatigueNote(weekFatigue() + venue.fatigue)}` : ""}</p>${button(`Hold rally · ${money(venueCost(v))}`, `holdRally(${v})`, !rallyAllowed(v)).replace("<button", `<button aria-label="Hold a rally at the ${venue.name.toLowerCase()} for ${money(venueCost(v))}"`)}</div>`;
   })
   .join("")}</div><p>Each rally costs 1 action. A second one in the same state this turn draws ${Math.round((1 - rallyRules.repeat) * 100)}% fewer people. ${fatigueRules.rest} fatigue wears off each turn, so two big rallies a turn is a pace you can keep.</p>`,
  );
}
