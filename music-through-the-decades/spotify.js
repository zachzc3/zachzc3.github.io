"use strict";

const byId = (id) => document.getElementById(id);
const countrySource = "https://kworb.net/spotify/country/";
const branchData = "https://raw.githubusercontent.com/zachzc3/zachzc3.github.io/main/music-through-the-decades/data/spotify/";
const localData = new URL("data/spotify/", location.href);
const requests = new Map();
const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });
const numbers = new Intl.NumberFormat("en-US");
const dateText = (day) => dateFormat.format(new Date(day));

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

async function get(base, path) {
  const response = await fetch(new URL(path, base));
  if (!response.ok) throw new Error(`Spotify snapshot unavailable (${response.status})`);
  return response.json();
}

async function start() {
  let dataRoot = localData;
  let markets;
  // Scheduled repository commits update this public data URL independently of Pages builds.
  if (location.hostname === "zachzc3.github.io") {
    try {
      markets = await get(branchData, "index.json");
      dataRoot = branchData;
    } catch {
      markets = await get(localData, "index.json");
    }
  } else {
    markets = await get(localData, "index.json");
  }
  const controls = [byId("market-a"), byId("market-b")];
  const date = byId("chart-date");
  const status = byId("spotify-status");
  const chartHost = byId("market-charts");
  const detail = byId("track-comparison");
  let currentRows = [];
  let selected;
  let chartToken = 0;
  let trackToken = 0;

  function read(code, day) {
    if (!markets[code].weeks.includes(day)) return null;
    const path = `${code}/${day}.json`;
    if (!requests.has(path)) {
      requests.set(path, get(dataRoot, path).catch((error) => {
        requests.delete(path);
        throw error;
      }));
    }
    return requests.get(path);
  }

  const codes = () => controls.map((control) => control.value);
  function availableWeeks(pair) {
    return [...new Set(pair.flatMap((code) => markets[code].weeks))].sort().reverse();
  }

  function table(headers) {
    const result = document.createElement("table");
    const head = result.createTHead().insertRow();
    for (const header of headers) {
      const th = element("th", header);
      th.scope = "col";
      head.append(th);
    }
    return result;
  }

  function chartPanel(code, rows, day) {
    const panel = document.createElement("section");
    panel.className = "lab-panel";
    panel.append(element("h2", markets[code].name));
    const source = element("a", `Kworb weekly chart · Saved ${dateText(day)}`);
    source.href = `${countrySource}${code}_weekly.html`;
    source.className = "spotify-chart-source";
    if (rows === null) {
      source.textContent = "Kworb weekly chart";
      panel.append(element("p", "No snapshot saved for this market and week."), source);
      return panel;
    }
    if (rows === undefined) {
      panel.append(element("p", "This chart could not load. Switch weeks to retry."), source);
      return panel;
    }
    panel.append(source);
    const wrap = document.createElement("div");
    wrap.className = "spotify-chart-table";
    const chart = table(["Rank", "Song", "Streams"]);
    const body = chart.createTBody();
    for (const [rank, id, title, credit, streams] of rows) {
      const row = body.insertRow();
      row.insertCell().textContent = rank;
      const song = element("button", title);
      song.type = "button";
      song.className = "spotify-song";
      song.setAttribute("aria-label", `Compare ${title} by ${credit}`);
      song.addEventListener("click", () => {
        selected = { id, title, credit };
        renderTrack();
        detail.scrollIntoView({ block: "nearest" });
      });
      const artist = element("span", credit);
      artist.className = "spotify-credit";
      row.insertCell().append(song, artist);
      row.insertCell().textContent = streams === null ? "—" : numbers.format(streams);
    }
    wrap.append(chart);
    panel.append(wrap);
    return panel;
  }

  function findTrack(rows, id) {
    return rows?.find((row) => row[1] === id);
  }

  function trackStatus(rows, track) {
    if (rows === null) return "No saved chart";
    if (rows === undefined) return "Chart unavailable";
    if (!track) return "Outside published chart";
    return `No. ${track[0]} · ${track[4] === null ? "Streams unavailable" : `${numbers.format(track[4])} streams`}`;
  }

  async function renderTrack() {
    if (!selected) return;
    const token = ++trackToken;
    const pair = codes();
    const day = date.value;
    const track = selected;
    const history = byId("track-history");
    const historyStatus = byId("track-status");
    detail.hidden = false;
    byId("track-title").textContent = track.title;
    byId("track-credit").textContent = track.credit;
    const matchedMarket = currentRows.findIndex((rows) => findTrack(rows, track.id));
    byId("track-era").href = `explore.html?${new URLSearchParams({ spotifyTrack: track.id, market: pair[Math.max(0, matchedMarket)] })}#spotify`;
    const billboard = byId("track-billboard");
    if (billboard) {
      const primaryArtist = track.credit.split(",")[0].trim();
      billboard.href = `explore.html?${new URLSearchParams({ song: track.title, artist: primaryArtist })}#journeys`;
    }
    byId("track-kworb").href = `https://kworb.net/spotify/track/${track.id}.html`;
    byId("track-summary").replaceChildren(...pair.map((code, i) => {
      const entry = document.createElement("article");
      const rows = currentRows[i];
      entry.append(element("strong", markets[code].name), element("span", trackStatus(rows, findTrack(rows, track.id))));
      return entry;
    }));
    history.replaceChildren();
    historyStatus.textContent = "Loading saved weeks…";
    const weeks = availableWeeks(pair).filter((week) => week <= day).slice(0, 12);
    const entries = await Promise.all(weeks.map(async (week) => {
      const result = await Promise.allSettled(pair.map((code) => read(code, week)));
      return [week, result.map((item) => item.status === "fulfilled" ? item.value : undefined)];
    }));
    if (trackToken !== token) return;
    const comparison = table(["Week ending", ...pair.map((code) => markets[code].name)]);
    const body = comparison.createTBody();
    for (const [week, countries] of entries) {
      const row = body.insertRow();
      row.insertCell().textContent = dateText(week);
      for (const market of countries) row.insertCell().textContent = trackStatus(market, findTrack(market, track.id));
    }
    history.append(comparison);
    historyStatus.textContent = weeks.length === 1 ? "One saved week so far." : `${weeks.length} saved weeks through ${dateText(day)}.`;
  }

  async function renderCharts() {
    const token = ++chartToken;
    ++trackToken;
    const day = date.value;
    const pair = codes();
    status.textContent = "Loading weekly charts…";
    chartHost.replaceChildren();
    if (selected) detail.hidden = true;
    const result = await Promise.allSettled(pair.map((code) => read(code, day)));
    if (token !== chartToken) return;
    currentRows = result.map((item) => item.status === "fulfilled" ? item.value : undefined);
    chartHost.append(...pair.map((code, index) => chartPanel(code, currentRows[index], day)));
    status.textContent = `Week ending ${dateText(day)}`;
    if (selected) renderTrack();
  }

  function changeMarkets() {
    const pair = codes();
    const previous = date.value;
    const available = availableWeeks(pair);
    const shared = available.find((day) => pair.every((code) => markets[code].weeks.includes(day)));
    date.replaceChildren(...available.map((day) => new Option(dateText(day), day)));
    date.value = available.includes(previous) ? previous : shared || available[0];
    renderCharts();
  }

  const marketOptions = Object.entries(markets).sort(([, a], [, b]) => a.name.localeCompare(b.name));
  controls.forEach((control, index) => {
    control.replaceChildren(...marketOptions.map(([key, market]) => new Option(market.name, key)));
    control.value = (index === 0 ? markets.us && "us" : markets.br && "br") || marketOptions[index % marketOptions.length][0];
    control.disabled = false;
    control.addEventListener("change", changeMarkets);
  });
  date.disabled = false;
  date.addEventListener("change", renderCharts);
  changeMarkets();
}

start().catch((error) => {
  byId("spotify-status").textContent = "Saved Spotify charts could not load. Reload the page to try again.";
  console.error(error);
});
