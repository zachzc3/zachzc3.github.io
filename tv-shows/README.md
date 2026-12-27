# Prime Time

661 TV shows from the 1950s to now. No build step for the page itself: open `index.html` over a local server (it loads `app.js`, `data.json` and, for Places, `geo.json`).

## Views
- **Browse:** a featured show with a cinematic blurred poster backdrop, personal watchlist shelf, and unobstructed Netflix-style poster rows with "See all" links into Top shows. Vertical posters come from [TVMaze](https://www.tvmaze.com/api) (`posters.json`), with Wikipedia art and drawn title cards as fallback; summaries load live from each show's Wikipedia article.
- **Top shows:** ranked by IMDb rating, number of IMDb ratings, seasons, episodes or top-series Emmys in either **List** (with mini posters) or **Poster grid** view, with genre, year, country, network, status, personal watchlist/watched and search filters.
- **By year:** each year's premieres (with mini posters), count labels, prev/next year controls, expandable full lists, and TV's #1 show that season (Nielsen, from `../tv-networks/data/seasons.json`).
- **Networks:** shows launched, average rating and Emmys per network, plus an interactive tap/hover #1-show strip.
- **Map:** shows placed near similar shows (t-SNE over shared genres, settings, creators and cast), or grouped by genre, network, decade, country or creator, with poster preview tooltips, similarity connection lines, and an interactive "Nearest matches" hopping strip.
- **Places:** where each story is set, by year in the story, on a world map with poster tooltips and clickable city zoom pills.
- **People:** every actor and creator linked to their shows (with mini posters), a **Frequent duos** collaborator leaderboard, quick-try pairs, and visual Six Degrees chains.
- **Timeline:** interactive Gantt rows with mini posters, sticky year axis, era zoom, sort/group options, an interactive "shows on air each year" bar chart that drops a vertical comparison line (`#timeline/<year>`), and an optional compact swimlanes mode.
- **Higher or Lower:** Streak, Daily five (with play/average/streak stats, post-round show inspection, full 5-question recap and sharing), Premiere order and Timeline, with keyboard shortcuts (`1`/`2`, arrows, `Enter`).

## Shared features
- **Global quick search:** search shows, actors, creators and networks from any view (`/` shortcut).
- **Light / dark mode toggle:** switches themes and re-renders active canvas charts.
- **Personal Watchlist & Watched tracker:** stored locally in `localStorage`, surfaced on Browse, Top shows and show detail modals.
- **Shareable deep links:** supports `#show/<slug>`, `#by-year/<year>`, `#networks/<network>`, `#people/<name>` and `#people/<nameA>/<nameB>`.

## Data
Hand-compiled from public sources as known to late 2025 (`build/data/*.txt`, `build/cast-extra.txt`, `build/places.txt`, `build/settings.txt`). IMDb ratings and rating counts are rounded and approximate. Rebuild `data.json` with `python3 build/build.py ../tv-networks/data/seasons.json` (needs numpy and scikit-learn), and refresh `posters.json` from [TVMaze](https://www.tvmaze.com/api) with `python3 build/fetch_posters.py`. Country outlines in `geo.json` come from Natural Earth via the world-atlas and us-atlas packages. Network logos are the same files as TV Networks.
