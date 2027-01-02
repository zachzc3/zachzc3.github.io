# What Hogwarts House Do You Actually Belong In?

A fast, zero-fluff 10-scenario behavioral Hogwarts sorting quiz built with plain HTML, CSS, and JavaScript. No favorite colors, no mythical animals — just ten tight spots and the house your instincts pick.

## Features

- **10 original hard-call scenarios** stored in `data/scenarios.json` with randomized option order on every run.
- **Mathematically balanced weighted scoring:** Every choice awards `+3` to a primary house and `+1` to a secondary house. Across all 10 scenarios, every house has the exact same maximum possible score (`30` primary + `10` secondary = `40` points).
- **16 dynamic archetypes:** Distinct lines for pure/dominant house results and all 12 primary + secondary house pairings, plus a **Hatstall** callout when the top two houses finish within 5 percentage points.
- **Sorting Hat ceremony:** After the tenth call the Hat drops in, thinks out loud about your answers, and shouts your house. In a Hatstall it asks which of the two houses you want, and your choice decides it (recorded in the share link).
- **Key Evidence & full call review:** Shows the top 3 choices that drove your result, plus an expandable breakdown of all 10 calls.
- **Shareable hash URLs (`#r=...`):** Every result gets a compact hash link encoding the 10 answers so anyone opening the URL sees the exact same breakdown, Key Evidence, and downloadable card.
- **Client-side PNG result card:** Renders a high-resolution `1080×1350` shareable card via HTML5 `<canvas>` with one-click download.
- **Light & dark mode** (follows system preference by default, with a persistent header toggle) and **keyboard shortcuts** (`1`–`4` to choose, `Backspace` to undo).

## Preview Locally

Serve the folder with a local HTTP server (required so `fetch('data/scenarios.json')` works):

```bash
python -m http.server 8000
```

Then open `http://localhost:8000/`.

## Inspiration & Credits

- Inspired by Brian Peotter's 10-scenario behavioral sorting quiz at [laststate.us/hogwarts-house-belong](https://laststate.us/hogwarts-house-belong) (shared on [X](https://x.com/Brian_Peotter/status/2135521264529768514)).
- All scenario writing, scoring weights, archetype copy, Hat dialogue, and UI code in this repository are original.
- The house crests and Sorting Hat image in `img/` are official Harry Potter artwork, sourced from the [Harry Potter Wiki](https://harrypotter.fandom.com/). They belong to their respective owners (Warner Bros. / Wizarding World) and are not covered by any claim of originality here. This is an unofficial fan project.
- Fonts: [Newsreader](https://fonts.google.com/specimen/Newsreader) and [Inter](https://fonts.google.com/specimen/Inter) via Google Fonts (with Georgia / system-ui fallbacks).
