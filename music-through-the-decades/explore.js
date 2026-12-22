"use strict";

const el = (id) => document.getElementById(id);
const palette = ["#b53625", "#275b83"];
const formatDate = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });
const dateText = (date) => formatDate.format(new Date(date));
const monthIndex = (date) => Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7)) - 1;
const monthYear = (index) => Math.floor(index / 12);
const requests = new Map();

function load(path) {
  if (!requests.has(path)) {
    requests.set(path, fetch(`data/${path}.json`).then((response) => {
      if (!response.ok) throw new Error(`Could not load ${path}`);
      return response.json();
    }).catch((error) => {
      requests.delete(path);
      throw error;
    }));
  }
  return requests.get(path);
}

function node(tag, text, className) {
  const item = document.createElement(tag);
  if (text != null) item.textContent = text;
  if (className) item.className = className;
  return item;
}

function songLink(title, artist) {
  const link = node("a", title, "song-journey-link");
  link.href = `explore.html?${new URLSearchParams({ song: title, artist })}#journeys`;
  return link;
}

function artistLink(artist) {
  const link = node("a", artist, "song-journey-link");
  link.href = `explore.html?${new URLSearchParams({ artist })}#head-to-head`;
  return link;
}

function table(headers, rows, highlighted, linkCols = {}) {
  const result = node("table");
  const head = result.createTHead().insertRow();
  headers.forEach((heading) => {
    const label = node("th", heading);
    label.scope = "col";
    head.append(label);
  });
  const body = result.createTBody();
  rows.forEach((row, index) => {
    const line = body.insertRow();
    if (highlighted?.[index]) line.className = "lab-holiday-row";
    row.forEach((value, col) => {
      const td = node("td");
      if (linkCols.song === col && linkCols.artist != null) {
        td.append(songLink(value, row[linkCols.artist]));
      } else if (linkCols.artist === col) {
        td.append(artistLink(value));
      } else {
        td.textContent = value;
      }
      line.append(td);
    });
  });
  return result;
}

function summaries(target, rows) {
  target.replaceChildren(...rows.map(([heading, detail], index) => {
    const block = node("article");
    block.style.setProperty("--series-color", palette[index % palette.length]);
    block.append(node("strong", heading), node("span", detail));
    return block;
  }));
}

function selectOptions(select, rows) {
  select.replaceChildren(...rows.map(([value, label]) => {
    const opt = document.createElement("option");
    opt.value = String(value);
    opt.textContent = String(label);
    return opt;
  }));
}

function nearestTickStep(span, count = 6) {
  const power = 10 ** Math.floor(Math.log10(Math.max(1, span / count)));
  return [1, 2, 5, 10].map((step) => power * step).find((step) => span / step <= count) || 1;
}

function chart(id) {
  const canvas = el(id);
  let settings;
  let xAt;
  function draw() {
    const { width, height } = canvas.getBoundingClientRect();
    if (!settings || !width || !height) return;
    const {
      series, xMin, xMax, yMin, yMax, xLabel, yLabel,
      invert = false, markers = [], selected, bars = false, xStep,
      dashedGaps = false, seriesColors = palette,
    } = settings;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);
    const left = 47;
    const right = width - 28;
    const top = markers.length ? 47 : 20;
    const bottom = height - 32;
    const x = (v) => left + (right - left) * (v - xMin) / Math.max(1, xMax - xMin);
    const y = (v) => {
      const fraction = (v - yMin) / Math.max(1, yMax - yMin);
      return invert ? top + fraction * (bottom - top) : bottom - fraction * (bottom - top);
    };
    xAt = (clientX) => xMin + (clientX - canvas.getBoundingClientRect().left - left) * (xMax - xMin) / (right - left);
    ctx.strokeStyle = "#ded7cd";
    ctx.fillStyle = "#605c55";
    ctx.font = "11px Arial";
    ctx.textAlign = "right";
    const yStep = nearestTickStep(yMax - yMin);
    const yTicks = invert ? [1, 25, 50, 75, 100]
      : Array.from({ length: Math.floor((yMax - yMin) / yStep) + 1 }, (_, index) => yMin + index * yStep);
    for (const tick of yTicks) {
      ctx.beginPath();
      ctx.moveTo(left, y(tick));
      ctx.lineTo(right, y(tick));
      ctx.stroke();
      ctx.fillText(yLabel ? yLabel(tick) : tick, left - 6, y(tick) + 4);
    }
    ctx.textAlign = "center";
    const step = xStep || nearestTickStep(xMax - xMin, width < 520 ? 4 : 7);
    const xTicks = [];
    for (let tick = Math.ceil(xMin / step) * step; tick <= xMax; tick += step) xTicks.push([tick, String(xLabel ? xLabel(tick) : tick)]);
    // Skip labels that would run into each other on narrow screens.
    const widest = Math.max(0, ...xTicks.map(([, label]) => ctx.measureText(label).width));
    const every = Math.max(1, Math.ceil((widest + 10) / (x(xMin + step) - x(xMin))));
    xTicks.forEach(([tick, label], index) => {
      if (index % every === 0) ctx.fillText(label, x(tick), bottom + 21);
    });
    const heads = markers.filter(([value]) => value >= xMin && value <= xMax);
    heads.forEach(([value, label], index) => {
      ctx.strokeStyle = "#987c67";
      ctx.beginPath();
      ctx.moveTo(x(value), top - 5);
      ctx.lineTo(x(value), bottom);
      ctx.stroke();
      ctx.fillStyle = "#605c55";
      const tagX = Math.max(35, Math.min(width - 45, x(value) + (index === 1 ? -13 : 13)));
      ctx.fillText(label, tagX, 12 + index * 12);
    });
    series.forEach((points, index) => {
      ctx.strokeStyle = seriesColors[index % seriesColors.length];
      ctx.fillStyle = ctx.strokeStyle;
      ctx.lineWidth = 2.3;
      if (bars) {
        const barWidth = Math.max(2, (right - left) / (xMax - xMin + 1) * .74);
        for (const point of points) {
          if (point.y == null) continue;
          ctx.globalAlpha = point.x === selected ? 1 : 0.57;
          ctx.fillRect(x(point.x) - barWidth / 2, y(point.y), barWidth, bottom - y(point.y));
        }
        ctx.globalAlpha = 1;
        return;
      }
      if (dashedGaps) {
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.4;
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        let lastKnown;
        let sawGap = false;
        for (const point of points) {
          if (point.y == null) {
            sawGap = true;
            continue;
          }
          if (lastKnown && sawGap) {
            ctx.moveTo(x(lastKnown.x), y(lastKnown.y));
            ctx.lineTo(x(point.x), y(point.y));
          }
          lastKnown = point;
          sawGap = false;
        }
        ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath();
      let previous;
      for (const point of points) {
        if (point.y == null) {
          previous = undefined;
          continue;
        }
        if (!previous || point.break) ctx.moveTo(x(point.x), y(point.y));
        else ctx.lineTo(x(point.x), y(point.y));
        previous = point;
      }
      ctx.stroke();
      for (const point of points) {
        if (point.y == null || !(point.mark || point.x === selected || points.length === 1)) continue;
        ctx.beginPath();
        ctx.arc(x(point.x), y(point.y), point.mark || point.x === selected ? 4 : 2, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }
  new ResizeObserver(draw).observe(canvas);
  canvas.addEventListener("click", (event) => {
    if (xAt) settings?.pick?.(Math.round(xAt(event.clientX)));
  });
  return (config) => { settings = config; draw(); };
}

function picker(input, list, labels, description, selected) {
  let normalized = labels.map((label) => label.toLowerCase());
  let current;
  function set(index) {
    current = index;
    input.value = index == null ? "" : labels[index];
    selected(index);
  }
  input.addEventListener("input", () => {
    const search = input.value.trim().toLowerCase();
    const exact = normalized.indexOf(search);
    if (exact !== -1) {
      current = exact;
      selected(exact);
      return;
    }
    if (!search) {
      list.replaceChildren();
      current = undefined;
      selected(undefined);
      return;
    }
    const preferred = [];
    const additional = [];
    for (let i = 0; i < normalized.length; i++) {
      if (normalized[i].startsWith(search)) preferred.push(i);
      else if (additional.length < 20 && normalized[i].includes(search)) additional.push(i);
      if (preferred.length === 20) break;
    }
    list.replaceChildren(...preferred.concat(additional).slice(0, 20).map((i) => new Option(labels[i], labels[i])));
  });
  input.addEventListener("change", () => {
    const search = input.value.trim().toLowerCase();
    if (!search || normalized[current] === search) return;
    const exact = normalized.indexOf(search);
    const match = exact >= 0 ? exact : normalized.findIndex((label) => label.startsWith(search));
    if (match >= 0) set(match);
    else {
      input.value = "";
      current = undefined;
      selected(undefined);
      input.placeholder = description;
    }
  });
  set.relabel = (names) => {
    labels = names;
    normalized = labels.map((label) => label.toLowerCase());
    list.replaceChildren();
  };
  return set;
}

function songJourneys({ songs, dates }) {
  const plot = chart("song-chart");
  const picks = [];
  let request = 0;
  const labels = songs.map(([title, artist]) => `${title} — ${artist}`);
  const choose = ["a", "b"].map((slot, i) => picker(el("song-" + slot), el("songs-" + slot), labels, "Choose a matching song", (id) => {
    picks[i] = id;
    render();
  }));
  async function render() {
    const token = ++request;
    const ids = picks.filter((id) => id !== undefined);
    const relative = el("song-axis").value === "relative";
    const status = el("song-status");
    if (!ids.length) {
      status.textContent = "Choose a song to see its weekly ranks.";
      el("song-chart").hidden = true;
      el("song-summary").replaceChildren();
      el("song-tables").replaceChildren();
      return;
    }
    status.textContent = "Loading weekly ranks…";
    try {
      const histories = await Promise.all(ids.map(async (id) => (await load(`explore/songs-${Math.floor(id / 500)}`))[id % 500]));
      if (token !== request) return;
      const descriptions = [];
      const tables = [];
      const series = histories.map((history, i) => {
        const debut = history[0];
        const points = [];
        const ranks = [];
        let peak = 101;
        let peakDate;
        let reentries = 0;
        for (let index = 0; index < history.length; index += 2) {
          const week = history[index];
          const rank = history[index + 1];
          const isReturn = index > 0 && week > history[index - 2] + 1;
          if (isReturn) reentries++;
          if (rank < peak) {
            peak = rank;
            peakDate = dates[week];
          }
          points.push({ x: relative ? week - debut : week, y: rank, break: isReturn, mark: isReturn || index === 0 });
          ranks.push([dateText(dates[week]), rank, index === 0 ? "Debut" : isReturn ? "Reentry" : ""]);
        }
        points.find((point) => point.y === peak).mark = true;
        descriptions.push([labels[ids[i]], `Debut ${dateText(dates[debut])} · Peak No. ${peak} on ${dateText(peakDate)} · ${points.length} chart weeks · ${reentries} reentries`]);
        tables.push(node("h3", labels[ids[i]]), table(["Chart date", "Rank", "Event"], ranks));
        return points;
      });
      const xMin = Math.min(...series.map((points) => points[0].x));
      const xMax = Math.max(xMin + 1, ...series.map((points) => points.at(-1).x));
      el("song-chart").hidden = false;
      plot({ series, xMin, xMax, yMin: 1, yMax: 100, invert: true, yLabel: (rank) => "#" + rank,
        xLabel: relative ? (week) => `Wk ${week + 1}` : (week) => dates[week] ? dateText(dates[week]) : "" });
      summaries(el("song-summary"), descriptions);
      ids.forEach((id, index) => {
        const [song, artist] = songs[id];
        const row = node("div", null, "cross-links-row");
        const artistCompare = node("a", `Compare ${artist} head-to-head ↗`, "explorer-cross-link");
        artistCompare.href = `explore.html?${new URLSearchParams({ artist })}#head-to-head`;
        const link = node("a", "Find on Spotify charts ↗", "explorer-cross-link");
        link.href = `explore.html?${new URLSearchParams({ spotifySong: song, spotifyArtist: artist })}#spotify`;
        row.append(artistCompare, link);
        el("song-summary").children[index].append(row);
      });
      el("song-tables").replaceChildren(...tables);
      status.textContent = "Markers show debut, first peak, and reentries. Gaps are weeks outside the chart.";
    } catch (error) {
      if (token === request) status.textContent = "Weekly ranks could not load. Try selecting the song again.";
      console.error(error);
    }
  }
  el("song-axis").addEventListener("change", render);
  const query = new URLSearchParams(location.search);
  const requested = songs.findIndex(([song, artist]) =>
    song.toLowerCase() === (query.get("song") || "").toLowerCase() && artist.toLowerCase() === (query.get("artist") || "").toLowerCase());
  const example = songs.findIndex(([song, artist]) => song === "Blinding Lights" && artist === "The Weeknd");
  choose[0](requested >= 0 ? requested : Math.max(example, 0));
}

async function artistMatchup() {
  const query = new URLSearchParams(location.search);
  const credits = el("artist-credits");
  credits.value = query.get("credits") === "exact" ? "exact" : "all";
  const source = () => credits.value === "exact" ? "artist-map-exact" : "artist-map";
  let data = await load(source());
  const origin = monthIndex(data.start);
  const archiveEnd = data.activity.length - 1;
  const plot = chart("artist-chart");
  let names = data.artists.map(([name]) => name);
  const picks = [];
  const choose = ["a", "b"].map((slot, index) => picker(
    el("artist-" + slot), el("artists-" + slot), names, "Choose a matching artist", (id) => {
      picks[index] = id;
      render();
    }));
  function render() {
    const ids = picks.filter((id) => id !== undefined);
    if (!ids.length) {
      el("artist-chart").hidden = true;
      el("artist-summary").replaceChildren();
      el("artist-tables").replaceChildren();
      el("artist-status").textContent = "Choose an artist credit to compare chart history.";
      return;
    }
    const calendar = el("artist-axis").value === "calendar";
    const years = Number(el("artist-span").value);
    const metric = Number(el("artist-metric").value);
    const metricLabel = el("artist-metric").selectedOptions[0].textContent;
    const captions = [];
    const tables = [];
    const series = ids.map((id) => {
      const [name, history] = data.artists[id];
      const debut = history[0];
      const last = years ? Math.min(archiveEnd, debut + years * 12 - 1) : archiveEnd;
      const dataPoints = [];
      const yearly = new Map();
      let offset = 0;
      let total = 0;
      for (let month = debut; month <= last; month++) {
        if (offset < history.length && history[offset] === month) {
          total = history[offset + 1 + metric];
          offset += 4;
        }
        dataPoints.push({ x: calendar ? month + origin : month - debut, y: total });
        yearly.set(calendar ? monthYear(month + origin) : Math.floor((month - debut) / 12) + 1, total);
      }
      captions.push([name, `${total} ${metricLabel} · Chart debut ${monthYear(debut + origin)}${last === archiveEnd ? " · Through the latest archived chart" : ""}`]);
      tables.push(node("h3", name), table([calendar ? "Calendar year" : "Career year", `Cumulative ${metricLabel}`], [...yearly]));
      return dataPoints;
    });
    const xMin = Math.min(...series.map((points) => points[0].x));
    const xMax = Math.max(xMin + 12, ...series.map((points) => points.at(-1).x));
    const step = (xMax - xMin > 160 ? 24 : 12) * (xMax - xMin > 360 ? 2 : 1);
    el("artist-chart").hidden = false;
    plot({ series, xMin, xMax, yMin: 0, yMax: Math.max(5, ...series.map((points) => points.at(-1).y)),
      xStep: step, xLabel: (month) => calendar ? monthYear(month) : `Year ${1 + Math.floor(month / 12)}` });
    summaries(el("artist-summary"), captions);
    ids.forEach((id, index) => {
      const [name] = data.artists[id];
      const link = node("a", `Search ${name} on Spotify ↗`, "explorer-cross-link");
      link.href = `explore.html?${new URLSearchParams({ spotifySearch: name, mode: "artists" })}#spotify`;
      el("artist-summary").children[index].append(link);
    });
    el("artist-tables").replaceChildren(...tables);
    el("artist-status").textContent = credits.value === "exact"
      ? "The lines count each chart week once per exact credit, so collaborations are separate from solo songs."
      : "The lines count each chart week once per artist, including songs where they share the credit or appear as a guest.";
  }
  for (const id of ["artist-axis", "artist-span", "artist-metric"]) el(id).addEventListener("change", render);
  credits.addEventListener("change", async () => {
    const wanted = source();
    try {
      const next = await load(wanted);
      if (wanted !== source() || next === data) return;
      const chosen = picks.map((id) => names[id]);
      data = next;
      names = data.artists.map(([name]) => name);
      picks.length = 0;
      choose.forEach((set) => set.relabel(names));
      chosen.forEach((name, index) => {
        const id = findArtist(name);
        choose[index](id < 0 ? undefined : id);
      });
    } catch (error) {
      el("artist-status").textContent = "The other count could not load. Try again.";
      console.error(error);
    }
  });
  const findArtist = (q) => q ? names.findIndex((n) => n.toLowerCase() === q.toLowerCase()) : -1;
  let reqA = findArtist(query.get("artist"));
  let reqB = findArtist(query.get("artistB"));
  if (credits.value === "all" && [[reqA, "artist"], [reqB, "artistB"]].some(([id, field]) => id < 0 && query.get(field))) {
    // Links can name a printed credit; open the artists on it.
    const lookup = await load("artist-credits").then((file) => file.credits).catch(() => ({}));
    const named = (field) => (lookup[(query.get(field) || "").toLowerCase()] || []).map(([, name]) => findArtist(name));
    if (reqA < 0) {
      const found = named("artist");
      reqA = found[0] ?? -1;
      if (reqB < 0 && !query.get("artistB")) reqB = found[1] ?? -1;
    }
    if (reqB < 0) reqB = named("artistB")[0] ?? -1;
  }
  if (reqA >= 0) {
    choose[0](reqA);
    const defaultB = reqB >= 0 ? reqB : (names[reqA] === "Taylor Swift" ? names.indexOf("The Beatles") : names.indexOf("Taylor Swift"));
    choose[1](defaultB);
  } else {
    choose[0](names.indexOf("The Beatles"));
    choose[1](names.indexOf("Taylor Swift"));
  }
}

function chartChanges({ annual }) {
  const plot = chart("trend-chart");
  const date = el("trend-year");
  const metric = el("trend-metric");
  const years = annual.map(([year]) => [year, year]);
  selectOptions(date, years);
  date.value = annual.at(-2)[0];
  function draw() {
    const column = Number(metric.value);
    const selected = Number(date.value);
    const series = annual.map((row) => ({ x: row[0], y: row[column] }));
    const readout = annual.find((row) => row[0] === selected);
    const [year, songs, weeks, wait] = readout;
    el("trend-readout").textContent = `${year} · ${songs} distinct No. 1 songs · Median ${weeks} weeks at No. 1 · ${wait == null ? "No new No. 1 songs" : `Median ${wait} weeks from debut to No. 1`}`;
    plot({ series: [series], xMin: annual[0][0], xMax: annual.at(-1)[0], yMin: 0,
      yMax: Math.max(5, ...series.map((point) => point.y ?? 0)), selected,
      markers: [[2005, "Downloads"], [2012, "Audio streams"], [2013, "YouTube"]],
      pick: (value) => {
        if (!years.some(([year]) => year === value)) return;
        date.value = value;
        draw();
      },
    });
  }
  el("trend-table").append(table(["Year", "Distinct No. 1s", "Median weeks at No. 1", "Median weeks to No. 1"],
    annual.map(([year, songs, weeks, wait]) => [year, songs, weeks, wait ?? "—"])));
  metric.addEventListener("change", draw);
  date.addEventListener("change", draw);
  draw();
}

function holidayTakeover({ holiday }) {
  const plot = chart("holiday-chart");
  const choose = el("holiday-year");
  const metric = el("holiday-metric");
  selectOptions(choose, holiday.map(([year]) => [year, year]).reverse());
  const holidayCount = (rows) => rows.filter(([, , , seasonal]) => seasonal).length;
  const olderCount = (rows, year) => rows.filter((row) => row[3] && year - (row[5] ?? row[4]) >= 10).length;
  function draw() {
    const year = Number(choose.value);
    const [, [date, top], january] = holiday.find(([value]) => value === year);
    const count = holidayCount(top);
    const older = olderCount(top, year);
    const firstZero = january.find(([, rows]) => holidayCount(rows) === 0);
    const series = holiday.map(([value, [, chart]]) => ({ x: value, y: metric.value === "older" ? olderCount(chart, value) : holidayCount(chart) }));
    plot({ series: [series], xMin: holiday[0][0], xMax: holiday.at(-1)[0] + 0.5, yMin: 0, yMax: 10,
      selected: year, bars: true, pick: (value) => {
        if (!holiday.some(([item]) => item === value)) return;
        choose.value = value;
        draw();
      } });
    summaries(el("holiday-summary"), [
      [`${count} holiday entries`, dateText(date)],
      [`${older} holiday entries at least 10 years old`, "Using release years or the earliest archived chart year"],
      [firstZero ? "First January chart with zero" : "Holiday entries stayed through January",
        firstZero ? dateText(firstZero[0]) : "Based on the archived January Top 10s"],
    ]);
    el("holiday-top").replaceChildren(table(["Rank", "Song", "Artist"], top.map((row) => row.slice(0, 3)), top.map((row) => row[3]), { song: 1, artist: 2 }));
    el("holiday-january").replaceChildren(table(["Chart date", "Holiday songs in Top 10"], january.map(([day, rows]) => [dateText(day), holidayCount(rows)])));
  }
  choose.addEventListener("change", draw);
  metric.addEventListener("change", draw);
  draw();
}

function guessTheYear({ dates }) {
  const form = el("guess-form");
  const input = el("guess-year");
  const clue = el("guess-clue");
  const reveal = el("guess-reveal");
  let round;
  let previousDate;
  let tries;
  let finished;
  let wins = 0;
  let played = 0;
  let request = 0;
  input.min = dates[0].slice(0, 4);
  input.max = dates.at(-1).slice(0, 4);

  function finish(prefix, won = false) {
    if (finished || !round) return;
    finished = true;
    played++;
    if (won) wins++;
    form.hidden = true;
    reveal.hidden = true;
    clue.textContent = `${prefix} The chart date was ${dateText(round.date)}.`;
    el("guess-score").textContent = `${wins} correct out of ${played} rounds`;
    el("guess-full-chart").replaceChildren(table(["Rank", "Song", "Artist"], round.rows, null, { song: 1, artist: 2 }));
    el("guess-full").hidden = false;
    el("guess-full").open = true;
  }

  async function next() {
    const token = ++request;
    form.hidden = true;
    reveal.hidden = true;
    el("guess-full").hidden = true;
    clue.textContent = "Loading a chart week…";
    round = undefined;
    finished = false;
    tries = 0;
    input.value = "";
    el("guess-chart").replaceChildren();
    try {
      const remaining = dates.length - (previousDate ? 1 : 0);
      let index = Math.floor(Math.random() * remaining);
      if (previousDate && index >= dates.indexOf(previousDate)) index++;
      const date = dates[index];
      const chart = await load(date.slice(0, 4));
      if (token !== request) return;
      previousDate = date;
      round = { date, rows: chart.weeks[date].map(([rank, id]) => [rank, ...chart.tracks[id]]) };
      el("guess-chart").replaceChildren(table(["Rank", "Song", "Artist"], round.rows.filter(([rank]) => rank <= 10)));
      clue.textContent = `Guess a year from ${input.min} to ${input.max}. Three guesses left.`;
      form.hidden = false;
      reveal.hidden = false;
    } catch (error) {
      if (token === request) clue.textContent = "That chart could not load. Try another chart.";
      console.error(error);
    }
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (finished || !round || !form.reportValidity()) return;
    const guess = Number(input.value);
    const answer = Number(round.date.slice(0, 4));
    tries++;
    if (guess === answer) finish("Correct!", true);
    else if (tries === 3) finish("Out of guesses.");
    else {
      const left = 3 - tries;
      clue.textContent = `${guess} is too ${guess < answer ? "early" : "late"}. ${left} ${left === 1 ? "guess" : "guesses"} left.`;
      input.select();
    }
  });
  reveal.addEventListener("click", () => finish("Revealed."));
  el("guess-next").addEventListener("click", next);
  next();
}

const features = {
  journeys: songJourneys,
  "head-to-head": artistMatchup,
  spotify: spotifyEras,
  "chart-changes": chartChanges,
  christmas: holidayTakeover,
  guess: guessTheYear,
};
const initialized = new Map();
let navigation = 0;

async function openFeature() {
  const token = ++navigation;
  const hash = location.hash.slice(1);
  const active = Object.hasOwn(features, hash) ? hash : "journeys";
  const status = el("lab-status");
  const isSpotify = active === "spotify";
  const eyebrow = el("lab-eyebrow");
  const title = el("lab-title");
  const subtitle = el("lab-subtitle");
  if (isSpotify) {
    eyebrow.className = "eyebrow spotify-eyebrow";
    eyebrow.innerHTML = '<span class="source-pill source-spotify">Spotify Weekly Charts</span> GLOBAL &amp; COUNTRY TOP 200';
    title.textContent = "Spotify eras & totals.";
    subtitle.hidden = false;
    subtitle.textContent = "Separate Kworb’s published all-time chart totals from archived weekly snapshots, and compare when songs were released vs. when listeners streamed them.";
    document.title = "Spotify Eras & Totals — On the Record";
  } else {
    eyebrow.className = "eyebrow red";
    eyebrow.innerHTML = '<span class="source-pill source-billboard">Billboard Hot 100</span> U.S. WEEKLY SINGLES · 1958–PRESENT';
    title.textContent = "Explore the Hot 100.";
    subtitle.hidden = true;
    document.title = "Explore the Hot 100 — On the Record";
  }
  el("lab-footer-billboard").hidden = isSpotify;
  el("lab-footer-spotify").hidden = !isSpotify;
  const navExplorers = el("nav-explorers");
  const navSpotify = el("nav-spotify");
  if (navExplorers && navSpotify) {
    if (isSpotify) {
      navSpotify.setAttribute("aria-current", "page");
      navExplorers.removeAttribute("aria-current");
    } else {
      navExplorers.setAttribute("aria-current", "page");
      navSpotify.removeAttribute("aria-current");
    }
  }
  for (const [id] of Object.entries(features)) el(id).hidden = id !== active;
  for (const link of document.querySelectorAll(".lab-nav a")) {
    if (link.hash === "#" + active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  status.hidden = initialized.has(active);
  status.textContent = "Loading chart history…";
  try {
    if (!initialized.has(active)) {
      const data = ["head-to-head", "spotify"].includes(active) ? null : await load("explore/overview");
      if (!initialized.has(active)) {
        initialized.set(active, Promise.resolve().then(() => features[active](data)).catch((error) => {
          initialized.delete(active);
          throw error;
        }));
      }
    }
    await initialized.get(active);
    if (token === navigation) status.hidden = true;
  } catch (error) {
    if (token === navigation) {
      status.hidden = false;
      status.textContent = "Chart history could not load. Reload the page to try again.";
    }
    console.error(error);
  }
}

window.addEventListener("hashchange", openFeature);
openFeature();
