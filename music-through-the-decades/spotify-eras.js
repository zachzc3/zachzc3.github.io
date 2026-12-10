"use strict";

async function spotifyEras() {
  const market = el("era-market");
  const mode = el("era-mode");
  const period = el("era-period");
  const search = el("era-search");
  const status = el("era-status");
  const ranking = el("era-ranking");
  const detail = el("era-detail");
  const plot = chart("era-plot");
  const integer = new Intl.NumberFormat("en-US");
  const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
  const months = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
  const branch = "https://raw.githubusercontent.com/zachzc3/zachzc3.github.io/main/music-through-the-decades/data/spotify/";
  const query = new URLSearchParams(location.search);
  const charts = new Map();
  const totals = new Map();
  const remote = location.hostname === "zachzc3.github.io";
  let tracks;
  let markets;
  let current = new Map();
  let published;
  let ignoredWeeks = 0;
  let selected;
  let update = 0;

  const normalize = (name) => name.toLowerCase().normalize("NFKD")
    .replace(/\p{Mark}/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const year = (date) => Number(date.slice(0, 4));
  const raw = async (path) => {
    if (remote) {
      try {
        const response = await fetch(branch + path + ".json");
        if (response.ok) return response.json();
      } catch {
        // Pages also ships a fallback snapshot.
      }
    }
    return load("spotify/" + path);
  };

  function claimPeriod(value) {
    if (value === "all") return [0, 9999];
    const start = Number(value.replace(/s$/, ""));
    return [start, start + (value.endsWith("s") ? 9 : 0)];
  }

  function rankedWeeks(weeks, value) {
    const [start, end] = claimPeriod(value);
    return weeks.filter(([day]) => year(day) >= start && year(day) <= end);
  }

  function periods(preferred = period.value) {
    period.disabled = mode.value === "published";
    if (period.disabled) preferred = "all";
    const available = new Set();
    if (mode.value === "release") {
      for (const { releaseYear } of current.values()) {
        if (releaseYear != null) available.add(releaseYear);
      }
    } else {
      for (const track of current.values()) {
        for (const [day] of track.weeks) available.add(year(day));
      }
    }
    const decades = [...new Set([...available].map((item) => Math.floor(item / 10) * 10))].sort((a, b) => b - a);
    const options = [["all", "All years"]];
    for (const decade of decades) {
      options.push([`${decade}s`, `${decade}s`]);
      for (const item of [...available].filter((item) => item >= decade && item < decade + 10).sort((a, b) => b - a)) {
        options.push([String(item), String(item)]);
      }
    }
    if (preferred && !options.some(([value]) => value === preferred)) options.push([preferred, preferred]);
    selectOptions(period, options);
    period.value = preferred || "all";
  }

  function marketHistory(code) {
    if (charts.has(code)) return charts.get(code);
    const task = (async () => {
      const archive = await load(`spotify/history/${code}`);
      const records = new Map();
      for (const [id, weeks] of Object.entries(archive)) {
        const [title, artists, releaseYear, releaseSource] = tracks[id];
        records.set(id, { title, artists, releaseYear, releaseSource, dates: new Map(weeks.map((week) => [week[0], week])) });
      }
      const dates = markets[code].weeks;
      let failures = 0;
      for (let start = 0; start < dates.length; start += 8) {
        await Promise.all(dates.slice(start, start + 8).map(async (day) => {
          let rows;
          try {
            rows = await raw(`${code}/${day}`);
          } catch {
            failures++;
            return;
          }
          for (const [rank, id, title, credited, streams, credits] of rows) {
            if (!records.has(id)) {
              const [name, artists, releaseYear, releaseSource] = tracks[id] || [title, credits || [credited], null];
              records.set(id, { title: name, artists, releaseYear, releaseSource, dates: new Map() });
            }
            const record = records.get(id);
            const previous = record.dates.get(day);
            if (!previous || (streams != null && (previous[2] == null || rank <= previous[1]))) {
              record.dates.set(day, [day, rank, streams]);
            }
          }
        }));
      }
      for (const record of records.values()) {
        record.weeks = [...record.dates.values()].sort((a, b) => a[0].localeCompare(b[0]));
        delete record.dates;
      }
      return { records, failures };
    })().catch((error) => {
      charts.delete(code);
      throw error;
    });
    charts.set(code, task);
    return task;
  }

  function total(weeks) {
    return weeks.reduce((sum, [, , streams]) => sum + (streams ?? 0), 0);
  }

  function artistRankings() {
    const grouped = new Map();
    for (const [id, track] of current) {
      const weeks = rankedWeeks(track.weeks, period.value);
      const streams = total(weeks);
      if (!streams) continue;
      const credits = new Map(track.artists.map((name) => [normalize(name), name]));
      for (const [key, name] of credits) {
        if (!grouped.has(key)) grouped.set(key, { id: key, title: name, streams: 0, tracks: [] });
        const artist = grouped.get(key);
        artist.streams += streams;
        artist.tracks.push({ id, title: track.title, weeks, streams });
      }
    }
    return [...grouped.values()];
  }

  function publishedRankings() {
    return (published?.songs || []).map(([rank, id, title, artists, streams]) => ({
      ...current.get(id),
      rank, id, title, artists, streams,
      releaseYear: tracks[id]?.[2],
      releaseSource: tracks[id]?.[3],
      weeks: current.get(id)?.weeks || [],
      publishedTotal: streams,
    }));
  }

  function songRankings() {
    const [start, end] = claimPeriod(period.value);
    const release = mode.value === "release";
    return [...current].flatMap(([id, track]) => {
      if (release && (track.releaseYear == null || track.releaseYear < start || track.releaseYear > end)) return [];
      const weeks = release ? track.weeks : rankedWeeks(track.weeks, period.value);
      const streams = total(weeks);
      return streams ? [{ ...track, id, streams }] : [];
    });
  }

  function displayWeekHistory(weeks) {
    return table(["Chart week ending", "Rank", "Chart streams"], weeks.slice().reverse().map(([day, rank, streams]) => [
      dateText(day), rank, streams == null ? "Unavailable" : integer.format(streams),
    ]));
  }

  function drawDetail(item, isArtist) {
    detail.hidden = false;
    el("era-detail-title").textContent = item.title;
    const links = el("era-detail-links");
    links.replaceChildren();
    let points;
    const byMonth = new Map();
    const weeks = isArtist ? item.tracks.flatMap((track) => track.weeks) : item.weeks;
    for (const [day, , streams] of weeks) {
      if (streams == null) continue;
      const month = monthIndex(day);
      byMonth.set(month, (byMonth.get(month) || 0) + streams);
    }
    const first = Math.min(...byMonth.keys());
    const last = Math.max(...byMonth.keys());
    const canvas = el("era-plot");
    canvas.hidden = !byMonth.size;
    if (byMonth.size) {
      let cumulative = 0;
      points = Array.from({ length: last - first + 1 }, (_, index) => {
        const x = first + index;
        if (isArtist) cumulative += byMonth.get(x) || 0;
        return { x, y: isArtist ? cumulative : byMonth.get(x) ?? null,
          mark: byMonth.has(x) && (byMonth.size < 50 || index === 0 || x === last) };
      });
      const labelMonth = (m) => months.format(new Date(Date.UTC(Math.floor(m / 12), m % 12, 1)));
      const span = Math.max(1, last - first);
      plot({ series: [points], xMin: first, xMax: Math.max(first + 1, last), yMin: 0,
        yMax: Math.max(1, ...byMonth.values(), cumulative), xStep: span > 72 ? 24 : span > 24 ? 12 : span > 10 ? 4 : 1,
        xLabel: labelMonth, yLabel: (count) => compact.format(count) });
    }
    const summary = `${integer.format(total(weeks))} chart streams · ${markets[market.value].name}`;
    const history = el("era-history");
    if (isArtist) {
      el("era-detail-summary").textContent = `${summary} · Cumulative streams in the selected period`;
      el("era-history-label").textContent = "Tracks contributing to the total";
      history.replaceChildren(table(["Track", "Chart streams"], item.tracks
        .slice().sort((a, b) => b.streams - a.streams).map((track) => [track.title, integer.format(track.streams)])));
    } else {
      const chartSummary = weeks.length ? `${summary} in the available weekly history` : "No weekly history is saved for this recording.";
      el("era-detail-summary").textContent = item.publishedTotal === undefined ? chartSummary
        : `${integer.format(item.publishedTotal)} chart streams in Kworb’s all-time totals · ${chartSummary}`;
      el("era-history-label").textContent = "Weekly ranks and streams";
      history.replaceChildren(...(weeks.length ? [displayWeekHistory(weeks)] : [node("p", "See Kworb for this recording’s chart history.")]));
      const source = node("a", "Track history on Kworb");
      source.href = `https://kworb.net/spotify/track/${item.id}.html`;
      links.append(source);
      if (item.releaseYear) {
        const release = node("a", `Release source (${item.releaseYear})`);
        release.href = item.releaseSource || `https://open.spotify.com/track/${item.id}`;
        links.append(" · ", release);
      }
    }
  }

  function render() {
    const isArtist = mode.value === "artists";
    const isPublished = mode.value === "published";
    const list = isPublished ? publishedRankings()
      : (isArtist ? artistRankings() : songRankings()).sort((a, b) => b.streams - a.streams || a.title.localeCompare(b.title));
    el("era-source").hidden = !isPublished;
    el("era-source-link").href = `https://kworb.net/spotify/country/${market.value}_weekly_totals.html`;
    const searchTerm = normalize(search.value);
    const visible = list
      .map((item, index) => ({ ...item, rank: item.rank ?? index + 1 }))
      .filter((item) => normalize(`${item.title} ${item.artists?.join(" ") || ""}`).includes(searchTerm))
      .slice(0, 100);
    const type = isArtist ? "artists" : "songs";
    const coverage = isPublished && published ? ` · ${dateText(published.start)} – ${dateText(published.end)}`
      : ignoredWeeks ? ` · ${ignoredWeeks} saved weeks could not load` : "";
    status.textContent = isPublished && !published ? "Kworb’s published totals are unavailable for this market."
      : visible.length ? `${markets[market.value].name} · Showing ${visible.length} of ${integer.format(list.length)} ranked ${type}${coverage}`
        : `No matches among ${integer.format(list.length)} ranked ${type} in this market and period.`;
    const results = table(isArtist ? ["Rank", "Artist", "Chart streams"] : ["Rank", "Song", "Release year", "Chart streams"], []);
    const tbody = results.tBodies[0];
    visible.forEach((item) => {
      const row = tbody.insertRow();
      row.insertCell().textContent = item.rank;
      const cell = row.insertCell();
      const button = node("button", item.title);
      button.type = "button";
      button.addEventListener("click", () => {
        selected = item.id;
        drawDetail(item, isArtist);
        detail.scrollIntoView({ block: "nearest" });
      });
      cell.append(button);
      if (!isArtist) {
        cell.append(node("span", item.artists.join(", "), "era-credit"));
        row.insertCell().textContent = item.releaseYear ?? "—";
      }
      row.insertCell().textContent = integer.format(item.streams);
    });
    ranking.replaceChildren(...(visible.length ? [results] : []));
    const currentSelection = isArtist || isPublished ? list.find((item) => item.id === selected)
      : current.has(selected) ? { ...current.get(selected), id: selected } : undefined;
    detail.hidden = !currentSelection;
    if (currentSelection) drawDetail(currentSelection, isArtist);
  }

  async function changeMarket() {
    const token = ++update;
    ranking.replaceChildren();
    detail.hidden = true;
    status.textContent = "Loading market history…";
    try {
      const code = market.value;
      if (markets[code].hasTotals && !totals.has(code)) {
        totals.set(code, raw(`totals/${code}`).catch(() => {
          totals.delete(code);
          return null;
        }));
      }
      const [{ records, failures }, source] = await Promise.all([marketHistory(code), totals.get(code)]);
      if (token !== update) return;
      ignoredWeeks = failures;
      current = records;
      published = source;
      if (!selected && query.has("spotifySong")) {
        const title = normalize(query.get("spotifySong"));
        const artist = normalize(query.get("spotifyArtist") || "");
        const match = [...current].find(([, item]) =>
          normalize(item.title) === title && (normalize(item.artists.join(" ")) === artist || item.artists.some((name) => normalize(name) === artist)));
        if (match) selected = match[0];
        else if (!search.value) search.value = query.get("spotifySong");
      }
      periods();
      render();
      for (const control of [market, mode, search]) control.disabled = false;
    } catch (error) {
      if (token !== update) return;
      status.textContent = "This market could not load. Choose another market to retry.";
      market.disabled = false;
      console.error(error);
    }
  }

  [tracks, markets] = await Promise.all([load("spotify/history/tracks"), raw("index")]);
  selectOptions(market, Object.entries(markets).sort(([, a], [, b]) => a.name.localeCompare(b.name)).map(([code, value]) => [code, value.name]));
  market.value = markets[query.get("market")] ? query.get("market") : "global";
  const requestMode = query.get("mode");
  mode.value = ["release", "artists", "listening", "published"].includes(requestMode) ? requestMode
    : query.has("spotifyTrack") || query.has("spotifySong") ? "listening" : "published";
  const initial = query.get("period");
  if (initial && /^\d{4}s?$/.test(initial)) {
    period.append(new Option(initial, initial));
    period.value = initial;
  }
  selected = query.get("spotifyTrack") || undefined;
  market.addEventListener("change", changeMarket);
  mode.addEventListener("change", () => {
    selected = undefined;
    periods("all");
    render();
  });
  period.addEventListener("change", render);
  search.addEventListener("input", render);
  await changeMarket();
}
