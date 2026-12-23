# Prime Time

661 TV shows from the 1950s to now. No build step for the page itself: open `index.html` (it loads `app.js`, `data.json` and, for Places, `geo.json`).

## Views
- **Browse:** a featured show and Netflix-style poster rows. Posters and summaries load live from each show's Wikipedia article; every show also has drawn title art underneath, used wherever Wikipedia can't be reached.
- **Top shows:** ranked by IMDb rating, number of IMDb ratings, seasons, episodes or top-series Emmys, with filters.
- **By year:** each year's premieres and TV's #1 show that season (Nielsen, from `../tv-networks/data/seasons.json`).
- **Networks:** shows launched, average rating and Emmys per network, plus the #1-show strip.
- **Map:** shows placed near similar shows (t-SNE over shared genres, settings, creators and cast), or grouped by genre, network, decade, country or creator.
- **Places:** where each story is set, by year in the story, on a world map.
- **People:** every actor and creator linked to their shows, and the shortest chain between any two people.
- **Timeline:** each show's run as a bar.
- **Higher or Lower:** Streak, Daily five, Premiere order and Timeline.

## Data
Hand-compiled from public sources as known to late 2025 (`build/data/*.txt`, `build/cast-extra.txt`, `build/places.txt`, `build/settings.txt`). IMDb ratings and rating counts are rounded and approximate. Rebuild `data.json` with `python3 build/build.py ../tv-networks/data/seasons.json` (needs numpy and scikit-learn). Country outlines in `geo.json` come from Natural Earth via the world-atlas and us-atlas packages. Network logos are the same files as TV Networks.
