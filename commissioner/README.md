# The Commissioner

Run a sports league across the decades and see how your map differs from the real one. The first league is the NBA, 1950 to 2026.

- `index.html`: the page (map, inbox, city details, history). Saves in the browser under `commissioner_v1`.
- `engine.js`: the rules. It has no page code and nothing specific to one league, so it also runs in Node for testing.
- `world.js`: the map, 62 cities, their populations since 1950, and how many NFL, MLB and NHL teams each had. Built by `build.py`.
- `leagues/nba.js`: the NBA's real moves, expansion bids, rule changes, stars and rival league, written by hand.
- `leagues/nba-real.js`: every real NBA and ABA team by season, with its scoring margin. Built by `build.py`.

## Adding a league

Write `leagues/<id>.js` with the same fields as `nba.js` (start with `real`, `champs`, `need`, `tv`, `start`, `moves`, `bids`, `events`, `stars` and `names`), have `build.py` write its real seasons, load both files in `index.html`, and add a league picker to the title screen. `rival`, `travel`, `place` and `retire` are optional.

## Data

U.S. populations are Census counts for 2020 metro areas, from the U.S. State Atlas. The Bay Area adds San Jose, Salt Lake City adds Ogden and Provo, and Raleigh adds Durham. Canadian populations are Statistics Canada metro areas, rounded. Real seasons and champions come from the NBA sim. Money, popularity, owner support and team finances are invented for the game.
