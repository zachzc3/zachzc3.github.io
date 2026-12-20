"use strict";

async function spotifyEras() {
  const market = el("era-market");
  const mode = el("era-mode");
  const period = el("era-period");
  const periodLabel = el("era-period-label");
  const search = el("era-search");
  const status = el("era-status");
  const coverageBanner = el("era-coverage");
  const ranking = el("era-ranking");
  const detail = el("era-detail");
  const detailMetrics = el("era-detail-metrics");
  const plotNote = el("era-plot-note");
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
  let publishedById = new Map();
  let ignoredWeeks = 0;
  let selected;
  let update = 0;

  const normalize = (name) => String(name || "").toLowerCase().normalize("NFKD")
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
    if (!value || value === "all") return [0, 9999];
    const start = Number(value.replace(/s$/, ""));
    return [start, start + (value.endsWith("s") ? 9 : 0)];
  }

  function rankedWeeks(weeks, value) {
    const [start, end] = claimPeriod(value);
    return weeks.filter(([day]) => year(day) >= start && year(day) <= end);
  }

  function setPeriodLabelText(labelText) {
    if (!periodLabel) return;
    const textNode = [...periodLabel.childNodes].find((n) => n.nodeType === Node.TEXT_NODE);
    if (textNode) textNode.textContent = labelText + " ";
  }

  function periods(preferred = period.value) {
    const isAllTime = mode.value === "published" || mode.value === "artists";
    period.disabled = isAllTime;
    if (mode.value === "release") setPeriodLabelText("Release era");
    else if (mode.value === "listening") setPeriodLabelText("Streaming period");
    else setPeriodLabelText("Period");

    if (isAllTime) {
      selectOptions(period, [["all", "All time (Kworb)"]]);
      period.value = "all";
      return;
    }

    const cleanPreferred = (preferred || "").trim();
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
    const options = [["all", mode.value === "release" ? "All release eras" : "All archived years"]];
    for (const decade of decades) {
      options.push([`${decade}s`, `${decade}s`]);
      for (const item of [...available].filter((item) => item >= decade && item < decade + 10).sort((a, b) => b - a)) {
        options.push([String(item), String(item)]);
      }
    }
    if (cleanPreferred && /^\d{4}s?$/.test(cleanPreferred) && !options.some(([value]) => value === cleanPreferred)) {
      options.push([cleanPreferred, cleanPreferred]);
    }
    selectOptions(period, options);
    period.value = options.some(([value]) => value === cleanPreferred) ? cleanPreferred : "all";
  }

  function marketHistory(code) {
    if (charts.has(code)) return charts.get(code);
    const task = (async () => {
      const archive = await load(`spotify/history/${code}`);
      const records = new Map();
      for (const [id, weeks] of Object.entries(archive)) {
        const meta = tracks[id];
        if (!meta) continue;
        const [title, artists, releaseYear, releaseSource] = meta;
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
              const [name, artists, releaseYear, releaseSource] = tracks[id] || [title, credits || [credited], null, null];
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
    const usePublished = Boolean(published?.songs?.length);
    if (usePublished) {
      for (const [, id, title, artists, streams] of published.songs) {
        const credits = new Map(artists.map((name) => [normalize(name), name]));
        const archivedWeeks = current.get(id)?.weeks || [];
        const archivedStreams = total(archivedWeeks);
        for (const [key, name] of credits) {
          if (!key) continue;
          if (!grouped.has(key)) {
            grouped.set(key, { id: key, title: name, streams: 0, archivedStreams: 0, tracks: [], isPublished: true });
          }
          const artist = grouped.get(key);
          artist.streams += streams;
          artist.archivedStreams += archivedStreams;
          artist.tracks.push({ id, title, weeks: archivedWeeks, streams, archivedStreams });
        }
      }
      return [...grouped.values()];
    }

    for (const [id, track] of current) {
      const weeks = rankedWeeks(track.weeks, period.value);
      const streams = total(weeks);
      if (!streams) continue;
      const credits = new Map(track.artists.map((name) => [normalize(name), name]));
      for (const [key, name] of credits) {
        if (!key) continue;
        if (!grouped.has(key)) {
          grouped.set(key, { id: key, title: name, streams: 0, archivedStreams: 0, tracks: [], isPublished: false });
        }
        const artist = grouped.get(key);
        artist.streams += streams;
        artist.archivedStreams += streams;
        artist.tracks.push({ id, title: track.title, weeks, streams, archivedStreams: streams });
      }
    }
    return [...grouped.values()];
  }

  function publishedRankings() {
    return (published?.songs || []).map(([rank, id, title, artists, streams]) => {
      const archived = current.get(id);
      const weeks = archived?.weeks || [];
      return {
        ...archived,
        rank, id, title, artists, streams,
        releaseYear: tracks[id]?.[2] ?? archived?.releaseYear ?? null,
        releaseSource: tracks[id]?.[3] ?? archived?.releaseSource ?? null,
        weeks,
        archivedStreams: total(weeks),
        publishedTotal: streams,
      };
    });
  }

  function songRankings() {
    const [start, end] = claimPeriod(period.value);
    const release = mode.value === "release";
    return [...current].flatMap(([id, track]) => {
      if (release && (track.releaseYear == null || track.releaseYear < start || track.releaseYear > end)) return [];
      const weeks = release ? track.weeks : rankedWeeks(track.weeks, period.value);
      const streams = total(weeks);
      if (!streams) return [];
      const pub = publishedById.get(id);
      return [{
        ...track,
        id,
        streams,
        archivedStreams: streams,
        publishedTotal: pub?.[4],
        weeks,
      }];
    });
  }

  function displayWeekHistory(weeks) {
    return table(["Chart week ending", "Rank", "Chart streams"], weeks.slice().reverse().map(([day, rank, streams]) => [
      dateText(day), `#${rank}`, streams == null ? "Unavailable" : integer.format(streams),
    ]));
  }

  function makeCallout(label, value, sub, isArchived = false) {
    const box = node("div", null, `metric-callout${isArchived ? " is-archived" : ""}`);
    box.append(
      node("span", label, "metric-callout-label"),
      node("strong", value, "metric-callout-value"),
      node("span", sub, "metric-callout-sub")
    );
    return box;
  }

  function drawDetail(item, isArtist) {
    detail.hidden = false;
    el("era-detail-title").textContent = item.title;
    const links = el("era-detail-links");
    links.className = "cross-links-row";
    links.replaceChildren();
    detailMetrics.replaceChildren();
    plotNote.hidden = true;

    const byMonth = new Map();
    const weeks = isArtist ? item.tracks.flatMap((track) => track.weeks) : item.weeks;
    for (const [day, , streams] of weeks) {
      if (streams == null) continue;
      const month = monthIndex(day);
      byMonth.set(month, (byMonth.get(month) || 0) + streams);
    }
    const canvas = el("era-plot");
    canvas.hidden = !byMonth.size;
    let hasGaps = false;
    if (byMonth.size) {
      const first = Math.min(...byMonth.keys());
      const last = Math.max(...byMonth.keys());
      let cumulative = 0;
      const points = Array.from({ length: last - first + 1 }, (_, index) => {
        const x = first + index;
        if (!byMonth.has(x)) hasGaps = true;
        if (isArtist) cumulative += byMonth.get(x) || 0;
        return {
          x,
          y: isArtist ? cumulative : byMonth.get(x) ?? null,
          mark: byMonth.has(x) && (byMonth.size < 50 || index === 0 || x === last),
        };
      });
      const labelMonth = (m) => months.format(new Date(Date.UTC(Math.floor(m / 12), m % 12, 1)));
      const span = Math.max(1, last - first);
      plot({
        series: [points],
        xMin: first,
        xMax: Math.max(first + 1, last),
        yMin: 0,
        yMax: Math.max(1, ...byMonth.values(), cumulative),
        xStep: span > 72 ? 24 : span > 24 ? 12 : span > 10 ? 4 : 1,
        xLabel: labelMonth,
        yLabel: (count) => compact.format(count),
        dashedGaps: !isArtist && hasGaps,
        seriesColors: ["#1d7a46"],
      });
      if (!isArtist && hasGaps) {
        plotNote.hidden = false;
        plotNote.textContent = "Dashed connectors span months with no saved weekly snapshot in this archive (gaps reflect missing history, not zero streams).";
      }
    }

    const marketName = markets[market.value].name;
    const archivedSum = total(weeks);
    const history = el("era-history");

    if (isArtist) {
      const publishedSub = published
        ? `Sum of ${item.tracks.length} charted ${item.tracks.length === 1 ? "song" : "songs"} in ${marketName} (${dateText(published.start)} – ${dateText(published.end)})`
        : `${item.tracks.length} charted songs in ${marketName}`;
      detailMetrics.append(
        makeCallout(
          item.isPublished ? "Published all-time total (Kworb)" : "Sum of archived weeks",
          integer.format(item.streams),
          publishedSub,
          !item.isPublished
        )
      );
      if (item.isPublished) {
        const archivedTrackCount = item.tracks.filter((t) => t.weeks.length > 0).length;
        detailMetrics.append(
          makeCallout(
            "Sum of archived weekly snapshots",
            archivedSum ? integer.format(archivedSum) : "—",
            archivedTrackCount
              ? `${weeks.length} archived track-weeks across ${archivedTrackCount} of ${item.tracks.length} songs`
              : "No individual weekly snapshots saved yet for this artist’s tracks",
            true
          )
        );
      }
      el("era-detail-summary").textContent = "Collaborations credit the full track total to each listed artist.";
      el("era-history-label").textContent = `Charted songs contributing to total (${item.tracks.length})`;
      const trackTable = table(
        item.isPublished ? ["Track", "Published total (Kworb)", "Archived weeks"] : ["Track", "Archived streams"],
        []
      );
      const tbody = trackTable.tBodies[0];
      item.tracks.slice().sort((a, b) => b.streams - a.streams).forEach((track) => {
        const tr = tbody.insertRow();
        const tdTitle = tr.insertCell();
        const btn = node("button", track.title);
        btn.type = "button";
        btn.className = "artist-link";
        btn.addEventListener("click", () => {
          mode.value = "published";
          selected = track.id;
          periods("all");
          render();
          detail.scrollIntoView({ block: "nearest" });
        });
        tdTitle.append(btn);
        const tdStreams = tr.insertCell();
        tdStreams.textContent = integer.format(track.streams);
        tdStreams.className = "numeric";
        if (item.isPublished) {
          const tdWks = tr.insertCell();
          tdWks.textContent = track.weeks.length ? `${track.weeks.length} wks` : "—";
          tdWks.className = "numeric";
        }
      });
      history.replaceChildren(trackTable);

      const h2h = node("a", `Compare ${item.title} on Billboard Hot 100 ↗`, "explorer-cross-link");
      h2h.href = `explore.html?${new URLSearchParams({ artist: item.title })}#head-to-head`;
      links.append(h2h);
    } else {
      const pubTotal = item.publishedTotal ?? publishedById.get(item.id)?.[4];
      detailMetrics.append(
        makeCallout(
          "Published all-time total (Kworb)",
          pubTotal != null ? integer.format(pubTotal) : "Not in published table",
          pubTotal != null && published
            ? `${marketName} · ${dateText(published.start)} – ${dateText(published.end)}`
            : `Not listed in Kworb’s ${marketName} all-time totals`
        ),
        makeCallout(
          "Sum of archived weekly history",
          weeks.length ? integer.format(archivedSum) : "0 archived weeks",
          weeks.length
            ? `${weeks.length} saved ${weeks.length === 1 ? "week" : "weeks"} (${dateText(weeks[0][0])} – ${dateText(weeks.at(-1)[0])})`
            : "No weekly snapshots saved yet for this recording",
          true
        )
      );
      if (item.releaseYear || weeks.length) {
        const streamedSpan = weeks.length
          ? (year(weeks[0][0]) === year(weeks.at(-1)[0]) ? String(year(weeks[0][0])) : `${year(weeks[0][0])}–${year(weeks.at(-1)[0])}`)
          : "—";
        detailMetrics.append(
          makeCallout(
            "Release year vs. archived streaming",
            item.releaseYear ? `Released ${item.releaseYear}` : "Release year unsourced",
            `Archived chart weeks: ${streamedSpan}`
          )
        );
      }

      el("era-detail-summary").textContent = `${item.artists.join(", ")} · ${marketName}`;
      el("era-history-label").textContent = weeks.length
        ? `Archived weekly ranks and streams (${weeks.length} saved ${weeks.length === 1 ? "week" : "weeks"})`
        : "Weekly ranks and streams";
      history.replaceChildren(...(weeks.length
        ? [displayWeekHistory(weeks)]
        : [node("p", "No weekly rows are archived locally yet for this recording. Check Kworb for its full track page.")]));

      const billboardSong = node("a", "Check Billboard Hot 100 journey ↗", "explorer-cross-link");
      billboardSong.href = `explore.html?${new URLSearchParams({ song: item.title, artist: item.artists[0] || "" })}#journeys`;
      const source = node("a", "Track history on Kworb ↗", "explorer-cross-link");
      source.href = `https://kworb.net/spotify/track/${item.id}.html`;
      links.append(billboardSong, source);
      if (item.releaseYear) {
        const release = node("a", `Release source (${item.releaseYear}) ↗`, "explorer-cross-link");
        release.href = item.releaseSource || `https://open.spotify.com/track/${item.id}`;
        links.append(release);
      }
    }
  }

  function render() {
    const isArtist = mode.value === "artists";
    const isPublished = mode.value === "published";
    const isRelease = mode.value === "release";
    const list = isPublished ? publishedRankings()
      : (isArtist ? artistRankings() : songRankings()).sort((a, b) => b.streams - a.streams || a.title.localeCompare(b.title));

    el("era-source").hidden = !(isPublished || (isArtist && published));
    el("era-source-link").href = `https://kworb.net/spotify/country/${market.value}_weekly_totals.html`;

    const marketName = markets[market.value].name;
    const savedWeekCount = markets[market.value].weeks.length;
    coverageBanner.hidden = false;
    if ((isPublished || isArtist) && published) {
      coverageBanner.className = "coverage-banner";
      coverageBanner.innerHTML = `<strong>Published all-time totals (Kworb):</strong> Covers ${integer.format(published.songs.length)} ranked songs in ${marketName} from ${dateText(published.start)} to ${dateText(published.end)}.${isArtist ? " Artist totals sum every song in this table where the artist is credited." : ""}`;
    } else {
      coverageBanner.className = "coverage-banner is-partial";
      const reason = isRelease
        ? "Filters songs by <strong>original release year</strong>, then sums streams across archived weekly snapshots only."
        : "Filters weekly snapshots by <strong>when listeners streamed the song</strong>, summing archived weeks only.";
      coverageBanner.innerHTML = `<strong>Partial weekly archive (${savedWeekCount} full Top 200 ${savedWeekCount === 1 ? "week" : "weeks"} + ${Object.keys(tracks).length} historical track samples):</strong> ${reason} Numbers here are sums of archived weeks—not full all-time totals.`;
    }

    const searchTerm = normalize(search.value);
    const visible = list
      .map((item, index) => ({ ...item, rank: item.rank ?? index + 1 }))
      .filter((item) => normalize(`${item.title} ${item.artists?.join(" ") || ""}`).includes(searchTerm))
      .slice(0, 100);
    const type = isArtist ? "artists" : "songs";
    const coverage = (isPublished || isArtist) && published ? ` · ${dateText(published.start)} – ${dateText(published.end)}`
      : ignoredWeeks ? ` · ${ignoredWeeks} saved weeks could not load` : "";
    status.textContent = isPublished && !published ? "Kworb’s published totals are unavailable for this market."
      : visible.length ? `${marketName} · Showing ${visible.length} of ${integer.format(list.length)} ranked ${type}${coverage}`
        : `No matches among ${integer.format(list.length)} ranked ${type} in this market and period.`;

    const headers = isArtist
      ? ["Rank", "Artist", "Charted songs", published ? "Published total (Kworb)" : "Archived streams"]
      : isPublished
        ? ["Rank", "Song", "Release year", "Published total (Kworb)"]
        : ["Rank", "Song", "Release year", isRelease ? "Archived streams (all saved wks)" : "Archived streams (in period)"];

    const results = table(headers, []);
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
      if (isArtist) {
        const countCell = row.insertCell();
        countCell.textContent = integer.format(item.tracks.length);
        countCell.className = "numeric";
      } else {
        cell.append(node("span", item.artists.join(", "), "era-credit"));
        const relCell = row.insertCell();
        relCell.textContent = item.releaseYear ?? "—";
        relCell.className = "numeric";
      }
      const streamCell = row.insertCell();
      streamCell.className = "numeric";
      streamCell.append(document.createTextNode(integer.format(item.streams)));
      const tag = node(
        "span",
        isPublished || (isArtist && item.isPublished) ? "Kworb" : `${item.weeks?.length || 0} wks`,
        `metric-tag ${isPublished || (isArtist && item.isPublished) ? "metric-tag-published" : "metric-tag-archived"}`
      );
      streamCell.append(tag);
      if (!isArtist && !isPublished && item.publishedTotal != null) {
        streamCell.append(node("span", `of ${compact.format(item.publishedTotal)} published`, "era-stream-sub"));
      } else if (isPublished && item.weeks?.length) {
        streamCell.append(node("span", `${item.weeks.length} archived wks`, "era-stream-sub"));
      }
    });
    ranking.replaceChildren(...(visible.length ? [results] : []));
    const currentSelection = list.find((item) => item.id === selected)
      || (!isArtist && !isPublished && current.has(selected) ? { ...current.get(selected), id: selected, publishedTotal: publishedById.get(selected)?.[4] } : undefined);
    detail.hidden = !currentSelection;
    if (currentSelection) drawDetail(currentSelection, isArtist);
  }

  async function changeMarket() {
    const token = ++update;
    ranking.replaceChildren();
    detail.hidden = true;
    coverageBanner.hidden = true;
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
      publishedById = new Map((source?.songs || []).map((row) => [row[1], row]));
      if (!selected && query.has("spotifySong")) {
        const title = normalize(query.get("spotifySong"));
        const artist = normalize(query.get("spotifyArtist") || "");
        const match = [...current].find(([, item]) =>
          normalize(item.title) === title && (normalize(item.artists.join(" ")) === artist || item.artists.some((name) => normalize(name) === artist)));
        const pubMatch = !match && (source?.songs || []).find(([, , t, arts]) =>
          normalize(t) === title && (normalize(arts.join(" ")) === artist || arts.some((name) => normalize(name) === artist)));
        if (match) selected = match[0];
        else if (pubMatch) selected = pubMatch[1];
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
    : query.has("spotifyTrack") || query.has("spotifySong") ? "published" : "published";
  if (query.get("spotifySearch")) {
    search.value = query.get("spotifySearch");
  }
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
