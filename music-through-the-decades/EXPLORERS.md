# Hot 100 explorer handoff

Open `explore.html` on GitHub Pages. From a portrait’s song table, a song title opens its weekly rank history directly. The five explorers share the Hot 100 archive used by the existing site.

| View | What to preserve |
| --- | --- |
| Song journeys | Show one or two songs, line up by debut or date, break the line for weeks off-chart, and mark debut, first peak, and reentry. |
| Artist head-to-head | Compare two credited artists in career or calendar time. The Hot 100, Top 10, and No. 1 choices count each eligible week once per credit. |
| Chart changes | Compare annual No. 1 turnover, typical time to first No. 1, and typical time on top. Keep the three Billboard methodology dates visible. |
| Christmas takeover | Compare the final December Top 10 across years, distinguish older holiday hits, and follow the counts through January. Holiday identification uses explicit Christmas terms and a curated list. The release-year list is selective. |
| Guess the year | Use one genuine weekly chart, allow three guesses with earlier/later feedback, and reveal all 100 positions. |

`explore.html` owns the five view layouts. `explore.css` owns their presentation. `explore.js` handles routing, search, chart drawing, and the game. The existing main page and artist charts live alongside it. The most valuable visual pass would improve the two comparison charts, especially the way viewers identify each series and inspect an individual point.

To develop locally, serve this directory with `python -m http.server 8000` and open `/explore.html`. Refresh weekly snapshots first, then use `python build_artist_map.py` and `python build_explorers.py` to rebuild the explorer inputs. `data/explore/overview.json` indexes songs and dates. Song history shards store pairs of week index and rank. Artist month histories come from `data/artist-map.json`. Every view reads static JSON and requires no API key.
