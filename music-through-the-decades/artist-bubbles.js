"use strict";

function packArtistBubbles(leaders, scale, width, height) {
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
  const fit = Math.min(1, (width - 14) / (right - left), (height - 14) / (bottom - top));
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
  const play = byId("bubble-play");
  const windowSize = byId("bubble-window");
  const detail = byId("bubble-detail");
  const metricButtons = [byId("bubble-top10"), byId("bubble-no1")];
  const monthFormat = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
  const origin = Number(start.slice(0, 4)) * 12 + Number(start.slice(5, 7)) - 1;
  const last = activity.length - 1;
  const nodes = new Map();
  const colors = ["#914231", "#355c62", "#625077", "#80581e", "#42654e", "#8d465e"];
  let frame = last;
  let metric = 1;
  let selected;
  let selectedWeeks;
  let timer;
  let leaders = [];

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
      selected = artist;
      render();
    });
    return { button, count };
  }

  function drawBubbles() {
    const width = plot.clientWidth;
    const height = plot.clientHeight;
    if (!width || !height) return;
    const referenceWeeks = Number(windowSize.value) * 4.35;
    const scale = Math.min(width, height) * (metric === 2 ? 0.42 : 0.34) / Math.sqrt(referenceWeeks);
    const positions = packArtistBubbles(leaders, scale, width, height);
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
    const first = Math.max(0, frame - Number(windowSize.value) + 1);
    const candidates = [];
    selectedWeeks = null;
    artists.forEach(([name, history], index) => {
      const weeks = chartWeekTotals(history, first, frame);
      if (name === selected) selectedWeeks = weeks;
      if (weeks?.[metric]) candidates.push({ name, index, count: weeks[metric] });
    });
    leaders = candidates.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)).slice(0, 18);
    const label = monthLabel(frame);
    slider.value = frame;
    slider.setAttribute("aria-valuetext", label);
    date.dateTime = monthValue(frame);
    date.textContent = label;
    byId("bubble-period").textContent = first === frame ? label : `${monthLabel(first)} – ${label}`;
    byId("bubble-count").textContent = `${leaders.length} of ${candidates.length.toLocaleString()} qualifying artists`;
    metricButtons.forEach((button, index) => button.setAttribute("aria-pressed", index + 1 === metric));
    drawDetails();
    drawBubbles();
  }

  slider.max = last;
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
    if (frame === last) {
      frame = 0;
      render();
    }
    play.textContent = "Pause";
    timer = setInterval(() => {
      frame = Math.min(last, frame + 3);
      render();
      if (frame === last) stop();
    }, 230);
  });
  for (const control of [...metricButtons, play, windowSize]) control.disabled = false;
  byId("bubble-status").hidden = true;
  byId("bubble-content").hidden = false;
  new ResizeObserver(drawBubbles).observe(plot);
  render();
}
