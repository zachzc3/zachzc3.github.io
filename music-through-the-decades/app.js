"use strict";

const byId = (id) => document.getElementById(id);
const formatDate = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });
const dateLabel = (day) => formatDate.format(new Date(day));
const eras = {
  1950: ["Rock ’n’ roll reaches No. 1", "Billboard launched the Hot 100 in August 1958. This view covers the chart’s first 17 months."],
  1960: ["The British Invasion", "The Beatles and other British groups reshaped U.S. pop alongside Motown, soul and surf rock."],
  1970: ["Disco meets the album era", "Disco owned the dance floor while rock, soul and singer-songwriters filled record shelves."],
  1980: ["Pop in the MTV era", "Music videos gave pop stars a new route to mass audiences. Cassettes surpassed vinyl in the album market."],
  1990: ["SoundScan changes the count", "Billboard began using electronically tracked sales and airplay in 1991. CDs overtook cassettes."],
  2000: ["The move to downloads", "Billboard added paid digital downloads to the Hot 100 in 2005 as the singles market moved online."],
  2010: ["Streaming becomes a chart signal", "Billboard incorporated on-demand audio streaming in 2012 and U.S. YouTube activity in 2013."],
  2020: ["The catalog keeps charting", "Streaming makes decades-old releases easy to revisit. Holiday songs can return to No. 1 year after year."],
};
const colors = ["#b63725", "#885292", "#235c99", "#25674e", "#866013"];
const formatNames = ["Vinyl LP/EP", "Cassette", "CD", "Album download", "8-track"];
const counts = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const unitCounts = new Intl.NumberFormat("en-US", { maximumFractionDigits: 3 });

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function songJourneyLink(title, artist) {
  const link = element("a", title);
  const query = new URLSearchParams({ song: title, artist });
  link.href = `explore.html?${query}#journeys`;
  link.className = "song-journey-link";
  return link;
}

// "all" counts every artist named on a credit; "exact" keeps each printed credit separate.
let creditMode = new URLSearchParams(location.search).get("credits") === "exact" ? "exact" : "all";
let creditLookup = {};
const creditListeners = [];
const creditSuffix = () => creditMode === "exact" ? "-exact" : "";

function showCreditMode() {
  for (const button of document.querySelectorAll("[data-credits]")) {
    button.setAttribute("aria-pressed", button.dataset.credits === creditMode);
  }
  for (const note of document.querySelectorAll("[data-credit-note]")) {
    note.hidden = note.dataset.creditNote !== creditMode;
  }
}

function setCreditMode(mode) {
  if (mode === creditMode) return;
  creditMode = mode;
  const url = new URL(location.href);
  if (mode === "exact") url.searchParams.set("credits", "exact");
  else url.searchParams.delete("credits");
  history.replaceState(null, "", url);
  showCreditMode();
  for (const listener of creditListeners) listener();
}

for (const button of document.querySelectorAll("[data-credits]")) {
  button.addEventListener("click", () => setCreditMode(button.dataset.credits));
}
showCreditMode();

function artistHeadToHeadHref(artist) {
  const query = new URLSearchParams({ artist });
  if (creditMode === "exact") query.set("credits", "exact");
  return `explore.html?${query}#head-to-head`;
}

function spotifyArtistSearchHref(artist) {
  return `explore.html?${new URLSearchParams({ spotifySearch: artist, mode: "artists" })}#spotify`;
}

// Link each artist where they are named on the printed credit.
function creditedArtists(credit) {
  const pairs = creditMode === "all" && creditLookup[credit.toLowerCase()];
  if (!pairs) return [artistProfileButton(credit)];
  if (pairs.length === 1) return [artistProfileButton(pairs[0][1], credit)];
  const marks = [];
  for (const [label, name] of pairs) {
    const at = label ? credit.toLowerCase().indexOf(label.toLowerCase()) : -1;
    if (at < 0 || marks.some((mark) => at < mark.end && at + label.length > mark.at)) continue;
    marks.push({ at, end: at + label.length, name });
  }
  if (!marks.length) return [artistProfileButton(pairs[0][1], credit)];
  marks.sort((a, b) => a.at - b.at);
  const parts = [];
  let from = 0;
  for (const { at, end, name } of marks) {
    parts.push(credit.slice(from, at), artistProfileButton(name, credit.slice(at, end)));
    from = end;
  }
  return [...parts, credit.slice(from)];
}

function artistProfileButton(name, label = name) {
  const button = element("button", label);
  button.type = "button";
  button.className = "artist-link";
  button.addEventListener("click", () => {
    if (typeof window.openArtistProfile === "function") window.openArtistProfile(name);
    else location.href = artistHeadToHeadHref(name);
  });
  return button;
}

function options(select, values, label = (value) => value) {
  select.replaceChildren(...values.map((value) => new Option(label(value), value)));
}

async function json(name) {
  const response = await fetch(`data/${name}.json`);
  if (!response.ok) throw new Error(`Could not load ${name}`);
  return response.json();
}

function chartExplorer(data) {
  let allDecades;
  let decade = 1980;
  let view = "songs";
  let request = 0;
  let currentYear;
  const yearCache = new Map();
  const year = byId("chart-year");
  const week = byId("chart-week");
  const note = byId("chart-note");
  const table = byId("chart-head").parentElement;

  function drawTable(headers, rows, numeric = false) {
    const songColumn = headers.indexOf("Song");
    const artistColumn = headers.indexOf("Credited artist");
    function rowWith(tag, cells) {
      const row = document.createElement("tr");
      cells.forEach((value, index) => {
        const cell = element(tag, value);
        if (tag === "td" && index === songColumn) {
          cell.replaceChildren(songJourneyLink(value, cells[index + 1]));
        } else if (tag === "td" && index === artistColumn) {
          cell.replaceChildren(...creditedArtists(value));
        }
        if (tag === "th") cell.scope = "col";
        if (numeric && index === cells.length - 1) cell.className = "numeric";
        row.append(cell);
      });
      return row;
    }
    byId("chart-head").replaceChildren(rowWith("th", headers));
    byId("chart-body").replaceChildren(...rows.map((row) => rowWith("td", row)));
    table.parentElement.scrollTop = 0;
  }

  function drawWeek() {
    const day = week.value;
    const rows = currentYear.weeks[day].map(([rank, id]) => [rank, ...currentYear.tracks[id]]);
    note.textContent = `Billboard Hot 100 for ${dateLabel(day)}`;
    drawTable(["Rank", "Song", "Credited artist"], rows);
  }

  async function loadYear() {
    const token = ++request;
    const selection = year.value;
    week.disabled = true;
    table.hidden = true;
    note.textContent = "Loading weekly charts…";
    try {
      if (!yearCache.has(selection)) yearCache.set(selection, await json(selection));
      if (token !== request) return;
      currentYear = yearCache.get(selection);
      const days = Object.keys(currentYear.weeks).reverse();
      options(week, days, dateLabel);
      week.disabled = false;
      table.hidden = false;
      drawWeek();
    } catch {
      if (token === request) note.textContent = "The weekly charts could not load. Try another year or reload the page.";
    }
  }

  function drawView() {
    request++;
    byId("weekly-controls").hidden = view !== "weekly";
    for (const button of document.querySelectorAll("[data-view]")) {
      button.setAttribute("aria-pressed", button.dataset.view === view);
    }
    if (view === "weekly") {
      const previous = year.value;
      const years = data.years.filter((value) => Math.floor(value / 10) * 10 === decade);
      options(year, years);
      if (years.includes(Number(previous))) year.value = previous;
      loadYear();
      return;
    }

    const summary = data.decades[decade];
    const artistView = view === "artists";
    note.textContent = artistView
      ? allDecades && creditMode === "all"
        ? "Artists by total chart weeks at No. 1 within this decade, counting every artist named on a credit."
        : "Exact chart credits by total chart weeks at No. 1 within this decade."
      : "Songs ranked by total chart weeks at No. 1 within this decade. Ties share a rank.";
    let lastCount;
    let rank;
    const entries = artistView && creditMode === "all" && allDecades ? allDecades[decade] : summary[view];
    const rows = entries.map((item, index) => {
      const count = item.at(-1);
      if (count !== lastCount) rank = index + 1;
      lastCount = count;
      return [rank, ...item];
    });
    table.hidden = false;
    drawTable(artistView ? ["Rank", "Credited artist", "Weeks at No. 1"] : ["Rank", "Song", "Credited artist", "Weeks at No. 1"], rows, true);
  }

  function selectDecade(value) {
    decade = value;
    const era = data.decades[value];
    const [title, detail] = eras[value];
    for (const button of byId("decades").children) {
      button.setAttribute("aria-pressed", Number(button.dataset.decade) === value);
    }
    byId("era-label").textContent = `THE ${value}S`;
    byId("era-title").textContent = title;
    const note = byId("era-note");
    note.textContent = detail + " ";
    const spotifyLink = element("a", `Spotify releases from the ${decade}s`);
    spotifyLink.href = `explore.html?${new URLSearchParams({ period: decade + "s", mode: "release" })}#spotify`;
    note.append(spotifyLink);
    byId("chart-count").textContent = counts.format(era.weeks);
    byId("song-count").textContent = counts.format(era.unique);
    byId("turnover").textContent = counts.format(52 * era.unique / era.weeks);
    drawView();
  }

  for (const key of Object.keys(data.decades)) {
    const button = element("button", `${key}s`);
    button.dataset.decade = key;
    button.addEventListener("click", () => selectDecade(Number(key)));
    byId("decades").append(button);
  }
  for (const button of document.querySelectorAll("[data-view]")) {
    button.addEventListener("click", () => {
      if (view === button.dataset.view) return;
      view = button.dataset.view;
      drawView();
    });
  }
  year.addEventListener("change", loadYear);
  week.addEventListener("change", drawWeek);
  creditListeners.push(drawView);
  json("artist-credits").then(({ credits, decades }) => {
    creditLookup = credits;
    allDecades = decades;
    if (creditMode === "all") drawView();
  }).catch(console.error);
  byId("explorer").hidden = false;
  byId("load-status").hidden = true;
  selectDecade(decade);
}

function salesExplorer(sales) {
  const year = byId("sales-year");
  const canvas = byId("sales-plot");
  const context = canvas.getContext("2d");
  const active = new Set(formatNames.map((_, index) => index));
  const first = sales[0][0];
  const last = sales.at(-1)[0];
  const left = 43;
  const right = 16;
  options(year, sales.map(([value]) => value).reverse());
  year.value = "2000";

  function draw() {
    const { width, height } = canvas.getBoundingClientRect();
    const scale = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.scale(scale, scale);
    const top = 19;
    const bottom = height - 33;
    const x = (value) => left + (value - first) / (last - first) * (width - left - right);
    const max = Math.max(0, ...sales.flatMap((row) => [...active].map((index) => row[index + 1] || 0)));
    const step = max > 500 ? 250 : max > 160 ? 100 : max > 80 ? 50 : max > 40 ? 20 : 10;
    const limit = Math.max(step, Math.ceil(max / step) * step);
    const y = (value) => bottom - (bottom - top) * value / limit;
    context.font = "11px monospace";
    context.textAlign = "right";
    for (let tick = 0; tick <= limit; tick += step) {
      context.strokeStyle = "#dfd8cd";
      context.beginPath();
      context.moveTo(left, y(tick));
      context.lineTo(width - right, y(tick));
      context.stroke();
      context.fillStyle = "#605c55";
      context.fillText(String(tick), left - 7, y(tick) + 4);
    }
    context.textAlign = "center";
    for (const tick of width < 520 ? [1980, 2000, 2020] : [1975, 1985, 1995, 2005, 2015, 2024]) {
      context.fillText(tick, x(tick), bottom + 23);
    }
    const selected = Number(year.value);
    context.strokeStyle = "#74695b";
    context.beginPath();
    context.moveTo(x(selected), top);
    context.lineTo(x(selected), bottom);
    context.stroke();
    for (const index of active) {
      context.strokeStyle = colors[index];
      context.fillStyle = colors[index];
      context.lineWidth = 2.5;
      context.beginPath();
      let connected = false;
      for (const row of sales) {
        const value = row[index + 1];
        if (value === null) {
          connected = false;
        } else if (connected) {
          context.lineTo(x(row[0]), y(value));
        } else {
          context.moveTo(x(row[0]), y(value));
          connected = true;
        }
      }
      context.stroke();
      const selectedValue = sales[selected - first][index + 1];
      if (selectedValue !== null) {
        context.beginPath();
        context.arc(x(selected), y(selectedValue), 4.2, 0, Math.PI * 2);
        context.fill();
      }
    }
  }

  function update() {
    const row = sales[Number(year.value) - first];
    const values = byId("sales-values");
    if (!active.size) {
      const empty = document.createElement("div");
      empty.append(element("dt", "Chart"), element("dd", "Select a format to display its units."));
      values.replaceChildren(empty);
    } else {
      values.replaceChildren(...formatNames.flatMap((name, index) => {
        if (!active.has(index)) return [];
        const item = document.createElement("div");
        const value = row[index + 1];
        item.append(element("dt", name), element("dd", value === null ? "No data" : `${unitCounts.format(value)}M units`));
        return [item];
      }));
    }
    draw();
  }

  formatNames.forEach((name, index) => {
    const button = element("button", name);
    const swatch = element("span", "");
    swatch.className = "swatch";
    swatch.setAttribute("aria-hidden", "true");
    swatch.style.setProperty("--swatch", colors[index]);
    button.prepend(swatch);
    button.setAttribute("aria-pressed", "true");
    button.addEventListener("click", () => {
      if (!active.delete(index)) active.add(index);
      button.setAttribute("aria-pressed", active.has(index));
      update();
    });
    byId("formats").append(button);
  });
  year.addEventListener("change", update);
  canvas.addEventListener("click", (event) => {
    const bounds = canvas.getBoundingClientRect();
    const fraction = (event.clientX - bounds.left - left) / (bounds.width - left - right);
    year.value = Math.max(first, Math.min(last, Math.round(first + fraction * (last - first))));
    update();
  });
  new ResizeObserver(draw).observe(canvas);
  update();
}

json("overview").then((data) => {
  chartExplorer(data);
  salesExplorer(data.sales);
}).catch((error) => {
  byId("load-status").textContent = "The data could not load. Reload the page to try again.";
  console.error(error);
});
