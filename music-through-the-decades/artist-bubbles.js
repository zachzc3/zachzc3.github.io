"use strict";

function packArtistBubbles(leaders, scale, width, height, maxFit = 1) {
  const placed = [];
  const gap = 5;
  for (const entry of leaders) {
    const radius = Math.sqrt(entry.count) * scale;
    let best = placed.length
      ? { x: Math.max(...placed.map((circle) => circle.x + circle.radius)) + radius + gap, y: 0 }
      : { x: 0, y: 0 };
    let bestCost = Infinity;

    // Test points tangent to an existing circle and prefer the center of the pack.
    for (const anchor of placed) {
      const distance = anchor.radius + radius + gap;
      for (let i = 0; i < 28; i++) {
        const angle = i / 28 * Math.PI * 2;
        const x = anchor.x + Math.cos(angle) * distance;
        const y = anchor.y + Math.sin(angle) * distance;
        const cost = x * x + y * y * (width > height ? 1.35 : 0.85);
        if (cost >= bestCost) continue;
        if (placed.some((circle) => (circle.x - x) ** 2 + (circle.y - y) ** 2 <
          (circle.radius + radius + gap - 0.01) ** 2)) continue;
        best = { x, y };
        bestCost = cost;
      }
    }
    placed.push({ ...entry, ...best, radius });
  }

  const left = Math.min(...placed.map((circle) => circle.x - circle.radius));
  const right = Math.max(...placed.map((circle) => circle.x + circle.radius));
  const top = Math.min(...placed.map((circle) => circle.y - circle.radius));
  const bottom = Math.max(...placed.map((circle) => circle.y + circle.radius));
  const fit = Math.min(maxFit, (width - 14) / (right - left), (height - 14) / (bottom - top));
  return placed.map((circle) => ({
    ...circle,
    x: width / 2 + (circle.x - (left + right) / 2) * fit,
    y: height / 2 + (circle.y - (top + bottom) / 2) * fit,
    radius: circle.radius * fit,
  }));
}

function initArtistBubbles({ artists, start, activity }, portraits) {
  const plot = byId("bubble-plot");
  const slider = byId("bubble-month");
  const date = byId("bubble-date");
  const from = byId("bubble-from");
  const to = byId("bubble-to");
  const play = byId("bubble-play");
  const windowSize = byId("bubble-window");
  const detail = byId("bubble-detail");
  const metricButtons = [byId("bubble-top10"), byId("bubble-no1")];
  const monthFormat = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
  const origin = Number(start.slice(0, 4)) * 12 + Number(start.slice(5, 7)) - 1;
  const last = activity.length - 1;
  const nodes = new Map();
  const colors = ["#914231", "#355c62", "#625077", "#80581e", "#42654e", "#8d465e"];
  const loadedSongs = new Map();
  const songRequests = new Map();
  let suffix = creditSuffix();
  let rangeStart = 0;
  let rangeEnd = last;
  let frame = last;
  let metric = 1;
  let selected;
  let selectedWeeks;
  let selectedIndex;
  let songError;
  let timer;
  let leaders = [];
  let qualifying = 0;
  const updateRange = bindArtistDateRange({
    timeline: byId("bubble-range"), band: byId("bubble-band"), last, monthLabel, stop, change: setRange,
  });

  function monthValue(index) {
    const total = origin + index;
    return `${Math.floor(total / 12)}-${String(total % 12 + 1).padStart(2, "0")}`;
  }

  function monthLabel(index) {
    return monthFormat.format(new Date(monthValue(index) + "-01T00:00:00Z"));
  }

  function stop() {
    clearInterval(timer);
    timer = undefined;
    play.textContent = "Play";
  }

  function drawDetails() {
    detail.replaceChildren();
    if (!selected) {
      detail.textContent = "Select a portrait to see the artist’s chart totals.";
      return;
    }
    detail.textContent = selectedWeeks
      ? `${selected} · ${selectedWeeks[2]} No. 1 weeks · ${selectedWeeks[1]} Top 10 weeks`
      : `${selected} did not chart in this window.`;
    const credit = portraits[selected.toLowerCase()];
    if (credit) {
      const source = element("a", "Photo credit");
      source.href = credit[3];
      detail.append(" · ", source);
    }
    const actions = element("span", "");
    actions.className = "detail-actions";
    const compare = element("a", "Compare head-to-head ↗");
    compare.href = artistHeadToHeadHref(selected);
    compare.className = "song-journey-link";
    const spotify = element("a", "Search on Spotify ↗");
    spotify.href = spotifyArtistSearchHref(selected);
    spotify.className = "song-journey-link";
    actions.append(compare, spotify);
    detail.append(actions);
  }

  function setRange(first, end) {
    rangeStart = first;
    rangeEnd = end;
    frame = Math.max(first, Math.min(frame, end));
    render();
  }

  const songShard = (index) => `artist-songs${suffix}/${Math.floor(index / 400)}`;

  function fetchSongs(index) {
    const shard = songShard(index);
    if (songRequests.has(shard) || loadedSongs.has(shard)) return;
    songRequests.set(shard, fetch(`data/${shard}.json?v=2`)
      .then((response) => {
        if (!response.ok) throw new Error("Could not load song history");
        return response.json();
      })
      .then((data) => {
        loadedSongs.set(shard, data);
        if (songShard(selectedIndex) === shard) render();
      })
      .catch((error) => {
        if (songShard(selectedIndex) === shard) {
          songError = selectedIndex;
          render();
        }
        console.error(error);
      })
      .finally(() => songRequests.delete(shard)));
  }

  function drawSongs(first, period) {
    byId("bubble-songs").hidden = selectedIndex === undefined;
    if (selectedIndex === undefined) return;
    byId("bubble-songs-title").textContent = `${selected}’s Top 10 songs`;
    const status = byId("bubble-songs-status");
    const table = byId("bubble-songs-table");
    const body = byId("bubble-songs-body");
    const shard = loadedSongs.get(songShard(selectedIndex));
    const entries = shard?.[selectedIndex] || [];
    const rows = [];
    for (const [title, history, credit = selected] of entries) {
      let top10 = 0;
      let chartWeeks = 0;
      let peak = 101;
      for (let i = 0; i < history.length && history[i] <= frame; i += 4) {
        if (history[i] < first) continue;
        chartWeeks += history[i + 1];
        top10 += history[i + 2];
        peak = Math.min(peak, history[i + 3]);
      }
      if (top10) rows.push({ title, credit, top10, chartWeeks, peak });
    }
    rows.sort((a, b) => a.peak - b.peak || b.top10 - a.top10 || a.title.localeCompare(b.title));
    table.hidden = rows.length === 0;
    const message = shard
      ? `${rows.length} ${rows.length === 1 ? "song" : "songs"} · ${period}`
      : songError === selectedIndex ? "Song history could not load. Select the artist again to retry." : "Loading song history…";
    if (status.textContent !== message) status.textContent = message;
    body.replaceChildren(...rows.map(({ title, credit, top10, chartWeeks, peak }) => {
      const row = element("tr", "");
      const cell = element("td", "");
      cell.append(songJourneyLink(title, credit));
      row.append(cell);
      for (const value of [top10, chartWeeks, `No. ${peak}`]) {
        const cell = element("td", value);
        cell.className = "numeric";
        row.append(cell);
      }
      return row;
    }));
  }

  function makeBubble(artist, index) {
    const button = element("button", "");
    button.type = "button";
    button.className = "artist-bubble";
    button.style.setProperty("--bubble-color", colors[index % colors.length]);

    const face = element("span", "");
    face.className = "artist-bubble-face";
    face.setAttribute("aria-hidden", "true");
    const initials = artist.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
    face.textContent = initials;
    const photo = portraits[artist.toLowerCase()];
    if (photo) {
      const image = document.createElement("img");
      image.alt = "";
      image.draggable = false;
      image.src = `portraits/${photo[0]}.webp`;
      image.addEventListener("error", () => image.remove(), { once: true });
      face.append(image);
    }
    const label = element("span", artist);
    label.className = "artist-bubble-name";
    const count = element("span", "");
    count.className = "artist-bubble-count";
    button.append(face, label, count);
    button.addEventListener("click", () => {
      stop();
      selected = artist;
      selectedIndex = index;
      songError = undefined;
      fetchSongs(index);
      render();
      byId("bubble-songs-title").scrollIntoView({ block: "nearest" });
    });
    return { button, count };
  }

  function drawBubbles() {
    const width = plot.clientWidth;
    const height = plot.clientHeight;
    if (!width || !height) return;
    const months = Number(windowSize.value) || rangeEnd - rangeStart + 1;
    const referenceWeeks = months * 4.35;
    const scale = Math.min(width, height) * (metric === 2 ? 0.42 : 0.34) / Math.sqrt(referenceWeeks);
    // Narrow screens show fewer, larger bubbles so names stay readable.
    const narrow = width < 520;
    const shown = narrow ? leaders.slice(0, 10) : leaders;
    byId("bubble-count").textContent = `${shown.length} of ${qualifying.toLocaleString()} qualifying artists`;
    const positions = packArtistBubbles(shown, scale, width, height, narrow ? 2 : 1);
    const present = new Set();
    for (const { name, index, count, radius, x, y } of positions) {
      present.add(name);
      if (!nodes.has(name)) {
        nodes.set(name, makeBubble(name, index));
        plot.append(nodes.get(name).button);
      }
      const { button, count: label } = nodes.get(name);
      button.style.setProperty("--bubble-x", `${x}px`);
      button.style.setProperty("--bubble-y", `${y}px`);
      button.style.setProperty("--bubble-size", `${radius * 2}px`);
      button.classList.toggle("bubble-small", radius < 31);
      button.classList.toggle("bubble-tiny", radius < 13);
      button.setAttribute("aria-pressed", name === selected);
      button.title = `${name} · ${count} ${metric === 2 ? "No. 1" : "Top 10"} weeks`;
      button.setAttribute("aria-label", button.title);
      label.textContent = count;
    }
    for (const [name, { button }] of nodes) {
      if (present.has(name)) continue;
      button.remove();
      nodes.delete(name);
    }
  }

  function render() {
    const months = Number(windowSize.value);
    const first = months ? Math.max(rangeStart, frame - months + 1) : rangeStart;
    const candidates = [];
    selectedWeeks = null;
    artists.forEach(([name, history], index) => {
      const weeks = chartWeekTotals(history, first, frame);
      if (name === selected) selectedWeeks = weeks;
      if (weeks?.[metric]) candidates.push({ name, index, count: weeks[metric] });
    });
    leaders = candidates.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)).slice(0, 18);
    const label = monthLabel(frame);
    from.value = monthValue(rangeStart);
    to.value = monthValue(rangeEnd);
    updateRange(rangeStart, rangeEnd);
    slider.min = rangeStart;
    slider.max = rangeEnd;
    play.disabled = rangeStart === rangeEnd;
    slider.value = frame;
    slider.setAttribute("aria-valuetext", label);
    date.dateTime = monthValue(frame);
    date.textContent = label;
    const period = first === frame ? label : `${monthLabel(first)} – ${label}`;
    byId("bubble-period").textContent = period;
    qualifying = candidates.length;
    metricButtons.forEach((button, index) => button.setAttribute("aria-pressed", index + 1 === metric));
    drawDetails();
    drawSongs(first, period);
    drawBubbles();
  }

  for (const input of [from, to]) {
    input.min = monthValue(0);
    input.max = monthValue(last);
    input.addEventListener("change", () => {
      stop();
      if (!input.value) return render();
      const index = Number(input.value.slice(0, 4)) * 12 + Number(input.value.slice(5, 7)) - 1 - origin;
      if (input === from) setRange(Math.min(rangeEnd, Math.max(0, index)), rangeEnd);
      else setRange(rangeStart, Math.max(rangeStart, Math.min(last, index)));
    });
  }
  slider.addEventListener("input", () => {
    stop();
    frame = Number(slider.value);
    render();
  });
  windowSize.addEventListener("change", render);
  metricButtons.forEach((button, index) => button.addEventListener("click", () => {
    metric = index + 1;
    render();
  }));
  play.addEventListener("click", () => {
    if (timer !== undefined) return stop();
    if (rangeStart === rangeEnd) return;
    if (frame === rangeEnd) {
      frame = rangeStart;
      render();
    }
    play.textContent = "Pause";
    timer = setInterval(() => {
      frame = Math.min(rangeEnd, frame + 3);
      render();
      if (frame === rangeEnd) stop();
    }, 230);
  });
  for (const control of [...metricButtons, play, windowSize]) control.disabled = false;
  byId("bubble-status").hidden = true;
  byId("bubble-content").hidden = false;
  new ResizeObserver(drawBubbles).observe(plot);
  render();
  return (data) => {
    ({ artists } = data);
    suffix = creditSuffix();
    for (const { button } of nodes.values()) button.remove();
    nodes.clear();
    const index = selected ? artists.findIndex(([name]) => name.toLowerCase() === selected.toLowerCase()) : -1;
    selectedIndex = index < 0 ? undefined : index;
    selected = artists[index]?.[0];
    songError = undefined;
    if (selected) fetchSongs(index);
    render();
  };
}
