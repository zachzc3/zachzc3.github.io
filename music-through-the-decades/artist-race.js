"use strict";

function artistRace({ artists, frames, end }) {
  let ceilings;
  const bars = byId("race-bars");
  const date = byId("race-date");
  const windowLabel = byId("race-window");
  const slider = byId("race-month");
  const play = byId("race-play");
  const restart = byId("race-reset");
  const speed = byId("race-speed");
  const modeButtons = [byId("race-hits"), byId("race-weeks")];
  const method = byId("race-method");
  const metricButtons = [byId("race-no1"), byId("race-top10")];
  const palette = ["#b63725", "#885292", "#235c99", "#25674e", "#866013", "#80503b"];
  const monthFormat = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
  const monthLabel = (month) => monthFormat.format(new Date(`${month}-01T00:00:00Z`));
  const last = frames.length - 1;
  const findCeilings = () => [1, 2, 3, 4].map((index) => Math.max(1, ...frames.map((entry) => entry[index][0]?.[1] || 0)));
  const rows = new Map();
  let frame = 0;
  let threshold = 1;
  let cumulative = false;
  let timer = null;

  ceilings = findCeilings();

  function makeRow(id) {
    const row = element("li", "");
    row.className = "race-row";
    row.dataset.artist = id;
    row.style.setProperty("--artist-color", palette[id % palette.length]);
    const name = element("button", artists[id]);
    name.type = "button";
    name.className = "race-name";
    name.title = `Inspect ${artists[id]}`;
    name.addEventListener("click", () => {
      stop();
      if (typeof window.openArtistProfile === "function") window.openArtistProfile(artists[id]);
      else location.href = artistHeadToHeadHref(artists[id]);
    });
    const track = element("span", "");
    track.className = "race-track";
    track.setAttribute("aria-hidden", "true");
    const fill = element("span", "");
    fill.className = "race-fill";
    track.append(fill);
    const value = element("span", "");
    value.className = "race-value";
    row.append(name, track, value);
    return row;
  }

  function render() {
    const current = frames[frame];
    const metric = 1 + threshold + (cumulative ? 2 : 0);
    const leaders = current[metric];
    const month = current[0];
    const time = monthLabel(month);
    const start = monthLabel(frames[cumulative ? 0 : Math.max(0, frame - 59)][0]);
    const endLabel = frame === last ? dateLabel(end) : time;
    slider.value = frame;
    slider.setAttribute("aria-valuetext", time);
    date.dateTime = month;
    date.textContent = time;
    const everyone = creditMode === "all";
    const rankLabel = threshold === 0 ? "No. 1" : "Top 10";
    windowLabel.textContent = `${start} – ${endLabel} · ${cumulative ? `Cumulative ${rankLabel} weeks` : `Distinct ${rankLabel} songs`}`;
    method.textContent = cumulative
      ? `Each ${everyone ? "artist named on a credit" : "exact credit"} earns one week when any of their songs qualifies, even if several qualify in the same week.`
      : `Each distinct song counts once per ${everyone ? "artist named on its credit" : "exact credit"} within the rolling five-year window.`;
    const ceiling = ceilings[metric - 1];
    const next = new Map();
    leaders.forEach(([id, count], index) => {
      const row = rows.get(id) || makeRow(id);
      row.style.setProperty("--row", index);
      row.style.setProperty("--width", `${count / ceiling * 100}%`);
      row.lastElementChild.textContent = count;
      row.value = index + 1;
      next.set(id, row);
    });
    for (const [id, row] of rows) {
      if (!next.has(id)) row.remove();
    }
    // Put rows in ranked DOM order so the accessibility tree follows the chart.
    [...next.values()].forEach((row, index) => {
      if (bars.children[index] !== row) bars.insertBefore(row, bars.children[index] || null);
    });
    rows.clear();
    for (const [id, row] of next) rows.set(id, row);
    metricButtons.forEach((button, index) => button.setAttribute("aria-pressed", index === threshold));
    modeButtons.forEach((button, index) => button.setAttribute("aria-pressed", Boolean(index) === cumulative));
  }

  function stop() {
    clearInterval(timer);
    timer = null;
    play.textContent = "Play";
  }

  function start() {
    const delay = 440 / Number(speed.value);
    bars.style.setProperty("--race-motion", `${Math.min(300, delay * 0.83)}ms`);
    play.textContent = "Pause";
    timer = setInterval(() => {
      frame = Math.min(frame + 3, last);
      render();
      if (frame === last) stop();
    }, delay);
  }

  slider.max = last;
  slider.addEventListener("input", () => {
    stop();
    frame = Number(slider.value);
    render();
  });
  play.addEventListener("click", () => {
    if (timer !== null) {
      stop();
      return;
    }
    if (frame === last) {
      frame = 0;
      render();
    }
    start();
  });
  restart.addEventListener("click", () => {
    stop();
    frame = 0;
    render();
  });
  speed.addEventListener("change", () => {
    if (timer === null) return;
    stop();
    start();
  });
  metricButtons.forEach((button, index) => {
    button.addEventListener("click", () => {
      threshold = index;
      render();
    });
  });
  modeButtons.forEach((button, index) => {
    button.addEventListener("click", () => {
      cumulative = Boolean(index);
      render();
    });
  });
  for (const control of [...metricButtons, ...modeButtons, play, restart, speed]) control.disabled = false;
  byId("race-status").hidden = true;
  byId("race-content").hidden = false;
  render();
  return (data) => {
    ({ artists, frames, end } = data);
    ceilings = findCeilings();
    for (const row of rows.values()) row.remove();
    rows.clear();
    render();
  };
}

const raceRequests = {};
async function loadRace() {
  // Reload if the counting method changed while the file was in flight.
  for (;;) {
    const suffix = creditSuffix();
    raceRequests[suffix] ||= fetch(`data/artist-race${suffix}.json?v=4`).then((response) => {
      if (!response.ok) throw new Error("Could not load artist rankings");
      return response.json();
    }).catch((error) => {
      delete raceRequests[suffix];
      throw error;
    });
    const data = await raceRequests[suffix];
    if (suffix === creditSuffix()) return data;
  }
}

loadRace().then((data) => {
  const update = artistRace(data);
  creditListeners.push(() => loadRace().then(update).catch(creditLoadFailed));
}).catch((error) => {
  byId("race-status").textContent = "Artist rankings could not load. Reload the page to try again.";
  console.error(error);
});
