"use strict";

const artistHistoryRequests = {};
let portraitCreditsAdded = false;
let artistMapLoaded = false;
let artistBubblesLoaded = false;

async function loadArtistHistory() {
  // Reload if the counting method changed while the file was in flight.
  for (;;) {
    const suffix = creditSuffix();
    artistHistoryRequests[suffix] ||= Promise.all([json(`artist-map${suffix}`), json("artist-portraits").catch(() => ({}))])
      .then(([data, portraits]) => {
        if (!portraitCreditsAdded) addPortraitCredits(portraits);
        portraitCreditsAdded = true;
        return [data, portraits];
      }).catch((error) => {
        delete artistHistoryRequests[suffix];
        throw error;
      });
    const loaded = await artistHistoryRequests[suffix];
    if (suffix === creditSuffix()) return loaded;
  }
}

function creditLoadFailed(error) {
  byId("credit-status").textContent = "The other count could not load. Reload the page to try again.";
  console.error(error);
}

// Swap a chart's data whenever the counting method changes.
function followCreditMode(update) {
  creditListeners.push(() => loadArtistHistory().then(([data]) => update(data)).catch(creditLoadFailed));
}

function selectArtistView(view) {
  const panels = {
    race: ["artist-bars-view", "race-play"],
    map: ["artist-map-view", "map-play"],
    bubbles: ["artist-bubbles-view", "bubble-play"],
  };
  for (const [name, [panel, play]] of Object.entries(panels)) {
    const active = name === view;
    byId(panel).hidden = !active;
    byId("show-" + name).setAttribute("aria-pressed", active);
    if (!active && byId(play).textContent === "Pause") byId(play).click();
  }
  if (view === "map" && !artistMapLoaded) {
    artistMapLoaded = true;
    const status = byId("map-status");
    status.textContent = "Loading artist history…";
    loadArtistHistory().then(([data, portraits]) => followCreditMode(initArtistMap(data, portraits))).catch((error) => {
      artistMapLoaded = false;
      status.textContent = "Artist history could not load. Select Artist scatter plot to retry.";
      console.error(error);
    });
  }
  if (view === "bubbles" && !artistBubblesLoaded) {
    artistBubblesLoaded = true;
    const status = byId("bubble-status");
    status.textContent = "Loading artist history…";
    loadArtistHistory().then(([data, portraits]) => followCreditMode(initArtistBubbles(data, portraits))).catch((error) => {
      artistBubblesLoaded = false;
      status.textContent = "Artist history could not load. Select Portrait bubbles to retry.";
      console.error(error);
    });
  }
}

for (const view of ["race", "map", "bubbles"]) {
  byId("show-" + view).addEventListener("click", () => selectArtistView(view));
}

function openArtistViewFromHash() {
  const panel = location.hash.slice(1);
  const view = { "artist-map-view": "map", "artist-bubbles-view": "bubbles" }[panel];
  if (!view) return;
  selectArtistView(view);
  requestAnimationFrame(() => byId(panel).scrollIntoView());
}

function chartWeekTotals(history, first, end) {
  function snapshot(month) {
    let lo = 0;
    let hi = history.length / 4;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (history[mid * 4] <= month) lo = mid + 1;
      else hi = mid;
    }
    return lo * 4 - 4;
  }
  const before = snapshot(first - 1);
  const through = snapshot(end);
  if (before === through) return null;
  return [1, 2, 3].map((offset) => history[through + offset] - (before < 0 ? 0 : history[before + offset]));
}

function bindArtistDateRange({ timeline, band, last, monthLabel, change, stop }) {
  const handles = [...band.querySelectorAll("button")];
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  let first = 0;
  let end = last;
  let drag;

  band.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    stop();
    drag = { id: event.pointerId, x: event.clientX, first, end, edge: event.target.closest("[data-edge]")?.dataset.edge };
    band.setPointerCapture(event.pointerId);
  });
  band.addEventListener("pointermove", (event) => {
    if (drag?.id !== event.pointerId) return;
    const delta = Math.round((event.clientX - drag.x) / timeline.clientWidth * last);
    if (drag.edge === "start") change(clamp(drag.first + delta, 0, drag.end), drag.end);
    else if (drag.edge === "end") change(drag.first, clamp(drag.end + delta, drag.first, last));
    else {
      const length = drag.end - drag.first;
      const moved = clamp(drag.first + delta, 0, last - length);
      change(moved, moved + length);
    }
  });
  band.addEventListener("lostpointercapture", () => { drag = undefined; });
  handles.forEach((handle) => handle.addEventListener("keydown", (event) => {
    const steps = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: -1, ArrowUp: 1, PageDown: -12, PageUp: 12 };
    const startHandle = handle.dataset.edge === "start";
    const current = startHandle ? first : end;
    const min = startHandle ? 0 : first;
    const max = startHandle ? end : last;
    let next;
    if (event.key === "Home") next = min;
    else if (event.key === "End") next = max;
    else if (event.key in steps) next = clamp(current + steps[event.key], min, max);
    else return;
    event.preventDefault();
    stop();
    if (startHandle) change(next, end);
    else change(first, next);
  }));

  return (a, b) => {
    first = a;
    end = b;
    band.style.left = `${first / last * 100}%`;
    band.style.right = `${(last - end) / last * 100}%`;
    handles.forEach((handle, index) => {
      handle.setAttribute("aria-valuemin", index ? first : 0);
      handle.setAttribute("aria-valuemax", index ? last : end);
      handle.setAttribute("aria-valuenow", index ? end : first);
      handle.setAttribute("aria-valuetext", monthLabel(index ? end : first));
    });
  };
}

function initArtistMap({ artists, start, activity }, portraits) {
  const plot = byId("map-plot");
  const overview = byId("map-overview");
  const timeline = byId("map-timeline");
  const band = byId("map-window");
  const [from, to, limit, xAxis, search, play] = ["from", "to", "limit", "x", "search", "play"].map((id) => byId("map-" + id));
  const monthFormat = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
  const monthIndex = (value) => Number(value.slice(0, 4)) * 12 + Number(value.slice(5, 7)) - 1;
  const origin = monthIndex(start);
  const last = activity.length - 1;
  const monthValue = (index) => {
    const total = origin + index;
    return `${Math.floor(total / 12)}-${String(total % 12 + 1).padStart(2, "0")}`;
  };
  const monthLabel = (index) => monthFormat.format(new Date(monthValue(index) + "-01T00:00:00Z"));
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const key = (name) => name.toLowerCase();
  const photos = new Map();
  let first = 0;
  let end = last;
  let timer;
  let selected;
  let points = [];
  let chartRows = [];
  let positions = [];
  const updateRange = bindArtistDateRange({ timeline, band, last, monthLabel, stop, change: setPeriod });

  function size(canvas) {
    const { width, height } = canvas.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    const ctx = canvas.getContext("2d");
    ctx.scale(ratio, ratio);
    return { ctx, width, height };
  }

  function rowsForPeriod() {
    const rows = [];
    for (const [name, history] of artists) {
      const weeks = chartWeekTotals(history, first, end);
      if (!weeks) continue;
      rows.push({ name, weeks, x: weeks[Number(xAxis.value)], y: weeks[2] });
    }
    return rows.sort((a, b) => b.x - a.x || b.y - a.y || a.name.localeCompare(b.name));
  }

  function portrait(name) {
    const id = key(name);
    const file = portraits[id]?.[0];
    if (!file) return null;
    if (!photos.has(id)) {
      const img = new Image();
      img.addEventListener("load", () => requestAnimationFrame(drawPlot), { once: true });
      img.src = `portraits/${file}.webp`;
      photos.set(id, img);
    }
    const image = photos.get(id);
    return image.naturalWidth ? image : null;
  }

  function gridStep(max) {
    const magnitude = 10 ** Math.floor(Math.log10(Math.max(1, max / 6)));
    return [1, 2, 5, 10].map((value) => value * magnitude).find((value) => max / value <= 6) || 1;
  }

  function drawPlot() {
    const { ctx, width, height } = size(plot);
    if (!width || !height) return;
    const left = 61;
    const right = width - 19;
    const top = 17;
    const bottom = height - 47;
    const maxX = Math.max(1, ...points.map((point) => point.x));
    const maxY = Math.max(1, ...points.map((point) => point.y));
    const stepX = gridStep(maxX);
    const stepY = gridStep(maxY);
    const x = (value) => left + value / (Math.ceil(maxX / stepX) * stepX) * (right - left - 13);
    const y = (value) => bottom - value / (Math.ceil(maxY / stepY) * stepY) * (bottom - top - 13);

    ctx.font = "11px Arial";
    ctx.fillStyle = "#605c55";
    ctx.strokeStyle = "#e2ddd3";
    ctx.textAlign = "center";
    for (let tick = 0; tick <= Math.ceil(maxX / stepX) * stepX; tick += stepX) {
      const px = x(tick);
      ctx.beginPath();
      ctx.moveTo(px, top);
      ctx.lineTo(px, bottom);
      ctx.stroke();
      ctx.fillText(tick, px, bottom + 17);
    }
    ctx.textAlign = "right";
    for (let tick = 0; tick <= Math.ceil(maxY / stepY) * stepY; tick += stepY) {
      const py = y(tick);
      ctx.beginPath();
      ctx.moveTo(left, py);
      ctx.lineTo(right, py);
      ctx.stroke();
      ctx.fillText(tick, left - 13, py + 4);
    }
    ctx.font = "600 12px Arial";
    ctx.textAlign = "center";
    ctx.fillText(xAxis.selectedOptions[0].textContent, (left + right) / 2, height - 5);
    ctx.save();
    ctx.translate(13, (top + bottom) / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText("No. 1 weeks", 0, 0);
    ctx.restore();

    positions = points.map((point) => ({ point, x: x(point.x), y: y(point.y) }));
    const visible = [...positions].reverse();
    const highlightIndex = visible.findIndex((item) => item.point.name === selected);
    if (highlightIndex >= 0) visible.push(...visible.splice(highlightIndex, 1));
    for (const mark of visible) {
      const photo = portrait(mark.point.name);
      const active = mark.point.name === selected;
      const radius = active ? 14 : photo ? (width < 550 ? 7 : 10) : limit.value === "0" ? 3 : 5;
      ctx.beginPath();
      ctx.arc(mark.x, mark.y, radius, 0, Math.PI * 2);
      if (photo) {
        ctx.save();
        ctx.clip();
        const side = Math.min(photo.naturalWidth, photo.naturalHeight);
        ctx.drawImage(photo, (photo.naturalWidth - side) / 2, (photo.naturalHeight - side) / 2, side, side,
          mark.x - radius, mark.y - radius, radius * 2, radius * 2);
        ctx.restore();
      } else {
        ctx.fillStyle = active ? "#b53625" : "#805140";
        ctx.globalAlpha = active ? 1 : .66;
        ctx.fill();
        ctx.globalAlpha = 1;
        if (active) {
          ctx.fillStyle = "#fff";
          ctx.font = "700 10px Arial";
          ctx.fillText(mark.point.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase(), mark.x, mark.y + 3);
        }
      }
      if (active || photo) {
        ctx.lineWidth = active ? 2 : 1;
        ctx.strokeStyle = active ? "#b53625" : "#fffdf8";
        ctx.stroke();
      }
    }
  }

  function drawOverview() {
    const { ctx, width, height } = size(overview);
    if (!width || !height) return;
    const maximum = Math.max(...activity);
    ctx.fillStyle = "#f1ebe2";
    ctx.fillRect(0, 0, width, height - 15);
    ctx.strokeStyle = "#a49585";
    ctx.beginPath();
    activity.forEach((count, index) => {
      ctx.lineTo(index / last * width, height - 17 - count / maximum * (height - 21));
    });
    ctx.stroke();
    ctx.fillStyle = "#605c55";
    ctx.font = "10px Arial";
    ctx.textAlign = "center";
    const interval = width < 520 ? 20 : 10;
    for (let year = 1960; monthIndex(`${year}-01`) - origin <= last; year += interval) {
      const px = (monthIndex(`${year}-01`) - origin) / last * width;
      ctx.fillText(year, clamp(px, 12, width - 12), height - 2);
    }
  }

  function showDetails(point) {
    const detail = byId("map-detail");
    detail.replaceChildren();
    if (!point) {
      detail.textContent = selected ? `${selected} did not chart in this date range.` : "Select a point or find an artist to see their chart totals.";
      return;
    }
    detail.append(`${point.name} · ${point.weeks[0]} Hot 100 weeks · ${point.weeks[1]} Top 10 weeks · ${point.weeks[2]} No. 1 weeks`);
    const actions = element("span", "");
    actions.className = "detail-actions";
    const profile = element("button", "Inspect Top 10 songs");
    profile.type = "button";
    profile.className = "artist-link";
    profile.addEventListener("click", () => window.openArtistProfile?.(point.name));
    const compare = element("a", "Compare head-to-head ↗");
    compare.href = artistHeadToHeadHref(point.name);
    compare.className = "song-journey-link";
    actions.append(profile, compare);
    detail.append(actions);
  }

  function render() {
    chartRows = rowsForPeriod();
    points = Number(limit.value) ? chartRows.slice(0, Number(limit.value)) : chartRows;
    const focus = selected && chartRows.find((point) => point.name === selected);
    if (focus && !points.includes(focus)) points = [...points, focus];
    const startLabel = monthLabel(first);
    const endLabel = monthLabel(end);
    byId("map-period").textContent = first === end ? startLabel : `${startLabel} – ${endLabel}`;
    byId("map-count").textContent = `${points.length.toLocaleString()} of ${chartRows.length.toLocaleString()} charted artists shown`;
    from.value = monthValue(first);
    to.value = monthValue(end);
    updateRange(first, end);
    showDetails(focus);
    drawPlot();
  }

  function stop() {
    clearInterval(timer);
    timer = undefined;
    play.textContent = "Play";
  }

  function setPeriod(a, b) {
    first = clamp(a, 0, last);
    end = clamp(b, first, last);
    render();
  }

  for (const input of [from, to]) {
    input.min = monthValue(0);
    input.max = monthValue(last);
    input.addEventListener("change", () => {
      stop();
      if (!input.value) return render();
      const index = monthIndex(input.value) - origin;
      if (input === from) setPeriod(clamp(index, 0, end), end);
      else setPeriod(first, index);
    });
  }
  byId("map-presets").addEventListener("click", (event) => {
    const preset = event.target.closest("[data-range]")?.dataset.range;
    if (!preset) return;
    stop();
    if (preset === "all") setPeriod(0, last);
    else if (preset === "recent") setPeriod(last - 119, last);
    else {
      const [a, b] = preset.split(":");
      setPeriod(monthIndex(a + "-01") - origin, monthIndex(b + "-12") - origin);
    }
  });

  play.addEventListener("click", () => {
    if (timer !== undefined) return stop();
    if (end === last) setPeriod(first, first);
    if (first === last) setPeriod(0, 0);
    play.textContent = "Pause";
    timer = setInterval(() => {
      setPeriod(first, end + 6);
      if (end === last) stop();
    }, 250);
  });
  for (const input of [limit, xAxis]) input.addEventListener("change", render);
  search.addEventListener("input", () => {
    const query = key(search.value.trim());
    const matches = query.length > 1 ? artists.filter(([name]) => key(name).includes(query)) : [];
    byId("map-suggestions").replaceChildren(...matches.slice(0, 20).map(([name]) => new Option(name, name)));
    const found = matches.find(([name]) => key(name) === query)?.[0];
    if (found || !query) {
      selected = found;
      render();
    }
  });
  function pointAt(event) {
    const box = plot.getBoundingClientRect();
    let closest;
    let distance = 15;
    for (const mark of positions) {
      const gap = Math.hypot(event.clientX - box.left - mark.x, event.clientY - box.top - mark.y);
      if (gap >= distance) continue;
      closest = mark.point;
      distance = gap;
    }
    return closest;
  }
  plot.addEventListener("pointermove", (event) => {
    const point = pointAt(event);
    plot.title = point ? `${point.name} · ${point.x} ${xAxis.selectedOptions[0].textContent} · ${point.y} No. 1 weeks` : "";
    plot.style.cursor = point ? "pointer" : "";
  });
  plot.addEventListener("click", (event) => {
    const point = pointAt(event);
    if (!point) return;
    selected = point.name;
    search.value = selected;
    render();
  });

  byId("map-status").hidden = true;
  byId("map-content").hidden = false;
  play.disabled = false;
  new ResizeObserver(() => {
    drawPlot();
    drawOverview();
  }).observe(plot);
  render();
  return (data) => {
    ({ artists, activity } = data);
    selected = artists.find(([name]) => selected && key(name) === key(selected))?.[0];
    search.value = selected || "";
    byId("map-suggestions").replaceChildren();
    render();
    drawOverview();
  };
}

function addPortraitCredits(portraits) {
  const credits = byId("portrait-credit-list");
  for (const [name, [, author, license, source, licenseUrl]] of Object.entries(portraits)) {
    const item = element("li", "");
    const credit = element("a", name);
    credit.href = source;
    item.append(credit, ` · ${author ? author + " · " : ""}`);
    if (licenseUrl) {
      const link = element("a", license);
      link.href = licenseUrl;
      item.append(link);
    } else item.append(license);
    credits.append(item);
  }
}

byId("portrait-credits").addEventListener("toggle", () => {
  if (byId("portrait-credits").open) loadArtistHistory().catch(console.error);
});

const drawerSongShards = new Map();
let drawerToken = 0;

async function openArtistProfile(artistName) {
  const drawer = byId("artist-drawer");
  if (!drawer) return;
  const token = ++drawerToken;
  const title = byId("drawer-artist-name");
  const meta = byId("drawer-artist-meta");
  const avatar = byId("drawer-avatar");
  const stats = byId("drawer-stats");
  const actions = byId("drawer-actions");
  const status = byId("drawer-songs-status");
  const table = byId("drawer-songs-table");
  const tbody = byId("drawer-songs-body");

  title.textContent = artistName;
  meta.textContent = "Loading Billboard Hot 100 profile…";
  avatar.replaceChildren(artistName.split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase());
  stats.replaceChildren();
  actions.replaceChildren();
  table.hidden = true;
  tbody.replaceChildren();
  status.textContent = "Loading Top 10 songs…";
  if (!drawer.open) drawer.showModal();

  const compareLink = element("a", "Compare in Head-to-Head ↗");
  compareLink.href = artistHeadToHeadHref(artistName);
  compareLink.className = "primary";
  const spotifyLink = element("a", "Search on Spotify ↗");
  spotifyLink.href = spotifyArtistSearchHref(artistName);
  spotifyLink.className = "secondary";
  actions.replaceChildren(compareLink, spotifyLink);

  try {
    const [data, portraits] = await loadArtistHistory();
    const suffix = creditSuffix();
    if (token !== drawerToken) return;
    const index = data.artists.findIndex(([name]) => name.toLowerCase() === artistName.toLowerCase());
    const credit = portraits[artistName.toLowerCase()];
    if (credit) {
      const img = document.createElement("img");
      img.alt = "";
      img.src = `portraits/${credit[0]}.webp`;
      img.addEventListener("error", () => img.remove(), { once: true });
      avatar.replaceChildren(img);
    }
    if (index < 0) {
      meta.textContent = "Credited artist on the Billboard Hot 100";
      status.textContent = "No individual song breakdown available for this credit string.";
      return;
    }
    const [canonical, history] = data.artists[index];
    title.textContent = canonical;
    const origin = Number(data.start.slice(0, 4)) * 12 + Number(data.start.slice(5, 7)) - 1;
    const firstYear = Math.floor((origin + history[0]) / 12);
    const lastYear = Math.floor((origin + history[history.length - 4]) / 12);
    meta.replaceChildren(`Charted ${firstYear === lastYear ? firstYear : `${firstYear}–${lastYear}`}`);
    if (credit) {
      const photoCredit = element("a", "Photo credit");
      photoCredit.href = credit[3];
      meta.append(" · ", photoCredit);
    }
    const totals = [history[history.length - 3], history[history.length - 2], history[history.length - 1]];
    stats.replaceChildren(...[
      [totals[0], "Hot 100 weeks"],
      [totals[1], "Top 10 weeks"],
      [totals[2], "No. 1 weeks"],
    ].map(([value, label]) => {
      const box = document.createElement("div");
      box.append(element("strong", value.toLocaleString("en-US")), element("span", label));
      return box;
    }));

    const shardId = `artist-songs${suffix}/${Math.floor(index / 400)}`;
    if (!drawerSongShards.has(shardId)) {
      const resp = await fetch(`data/${shardId}.json?v=2`);
      if (!resp.ok) throw new Error("Could not load artist songs");
      drawerSongShards.set(shardId, await resp.json());
    }
    if (token !== drawerToken) return;
    const entries = drawerSongShards.get(shardId)?.[index] || [];
    const rows = entries.map(([songTitle, songHist, credit = canonical]) => {
      let top10 = 0;
      let chartWeeks = 0;
      let peak = 101;
      for (let i = 0; i < songHist.length; i += 4) {
        chartWeeks += songHist[i + 1];
        top10 += songHist[i + 2];
        peak = Math.min(peak, songHist[i + 3]);
      }
      return { title: songTitle, credit, top10, chartWeeks, peak };
    }).filter((r) => r.top10 > 0)
      .sort((a, b) => a.peak - b.peak || b.top10 - a.top10 || a.title.localeCompare(b.title));

    if (!rows.length) {
      status.textContent = "No Top 10 Hot 100 songs recorded for this artist.";
      table.hidden = true;
      return;
    }
    status.textContent = `${rows.length} ${rows.length === 1 ? "song" : "songs"} reached the Billboard Top 10. Click any title to view its weekly journey.`;
    table.hidden = false;
    tbody.replaceChildren(...rows.map(({ title: songTitle, credit, top10, chartWeeks, peak }) => {
      const tr = element("tr", "");
      const tdSong = element("td", "");
      tdSong.append(songJourneyLink(songTitle, credit));
      tr.append(tdSong);
      for (const val of [top10, chartWeeks, `No. ${peak}`]) {
        const td = element("td", val);
        td.className = "numeric";
        tr.append(td);
      }
      return tr;
    }));
  } catch (err) {
    if (token === drawerToken) status.textContent = "Could not load artist song history.";
    console.error(err);
  }
}

window.openArtistProfile = openArtistProfile;

byId("drawer-close")?.addEventListener("click", () => byId("artist-drawer").close());
byId("artist-drawer")?.addEventListener("click", (event) => {
  if (event.target === event.currentTarget) event.currentTarget.close();
});

window.addEventListener("hashchange", openArtistViewFromHash);
document.addEventListener("DOMContentLoaded", openArtistViewFromHash);
