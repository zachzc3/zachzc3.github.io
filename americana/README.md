# Americana

Map and finder for national parks, monuments, battlefields, war memorials, national cemeteries, historic sites, seashores, state parks and Pure Americana (food firsts, toys, roadside giants, pop culture). The detailed visit charts stay at `/national-parks/`.

First published Dec 22, 2026.

## Sources
- 2025, 2024 and 2015 visits: [NPS Annual Park Ranking Reports](https://www.npshistory.com/publications/visitation/annual-park-ranking/2025.pdf), 399 sites, 323,014,305 visits in 2025.
- Locations: [Wikipedia](https://en.wikipedia.org/) and [Wikidata](https://www.wikidata.org/). State outlines: [us-atlas](https://github.com/topojson/us-atlas).
- State parks: Wikidata items typed as state parks that have an English Wikipedia article. Not every state park, and no visit counts.
- `build/picks.txt`: hand-picked places outside the NPS report. War tags in `build/build.py` are also judgment calls.
- `build/fun.txt`: Pure Americana stories, hand-picked, each checked against the Wikipedia article named in the file. Disputed origins say so.

## Rebuild
In a scratch folder (don't commit it): download `rank2025/2024/2015.pdf` and run `pdftotext -layout` on each; save us-atlas `states-10m.json` as `states.json`; run `fetch_wikidata.py X.rq X.json 0` for each `.rq` file; then `fetch_nps.py`, `fetch_picks.py picks.txt`, `fetch_fun.py` (saves `funco.json`) and `build.py <scratch folder>`.
