# The Commissioner

Run a sports league across the decades and see how your map differs from the real one. Choose NBA or NHL (1950–2026), NFL or MLB (1950–2025), or start any sport in 1900.

- `index.html`: the page (map, inbox, city details, history). Each league saves separately in the browser: `commissioner_v1` for the NBA, `commissioner_nfl_v1` for the NFL.
- `engine.js`: the rules. It runs in Node for testing.
- `world.js`: the map, 63 cities, their populations since 1950, and how many teams from other leagues each had. Built by `build.py`.
- `leagues/nba.js`, `leagues/nfl.js`: each league's real moves, expansion bids, rule changes, stars and rival league, written by hand.
- `leagues/nba-real.js`, `leagues/nfl-real.js`: every real team by season, with its scoring margin. Built by `build.py`.

## Adding a league

Write `leagues/<id>.js` with the same fields as `nba.js` (start with `real`, `champs`, `games`, `need`, `room`, `tv`, `trends`, `start`, `moves`, `bids`, `events`, `stars` and `names`), have `build.py` write its real seasons, and load both files in `index.html`. The title screen lists every league it finds. `off` is 1 when seasons run into the next year. The rest are optional, and the comments in `nba.js` and `nfl.js` explain them.

## Data

U.S. populations are Census counts for 2020 metro areas, from the U.S. State Atlas. The Bay Area adds San Jose, Salt Lake City adds Ogden and Provo, and Raleigh adds Durham. Canadian populations are Statistics Canada metro areas, rounded. Real seasons and champions come from the NBA and NFL sims. Many of the NFL notes were checked against the Pro Football Hall of Fame's year-by-year history. Money, popularity, owner support and team finances are invented for the game.

## Game modes

Historical uses the original save slots. Sandbox uses commissioner_nba_sandbox_v1 and commissioner_nfl_sandbox_v1. Choose a mode under Leagues. Each starts with the same 1950 teams and market data. Sandbox substitutes rotating proposals for the historical calendar and simulates results without real player careers or team records. Historical comparisons remain available.

Run `node modes.test.js` to exercise both modes through the final season.

Founding Father gives each sport a separate charter and save slot. Edit eight city and nickname pairs before starting. Seasons begin in 1900 and run through 2050 unless the owners vote you out. The engine uses the nearest available population data outside 1950–2024, simplified era-based schedules, and scores Reach against the share of fans a full league of that era could cover. Run node modes.test.js to test all three modes.

## Four sports

Run a static HTTP server from the parent directory and visit /commissioner/. Direct paths include basketball/, football/, baseball/ and hockey/. Run `node modes.test.js` for all twelve careers at both the 3-year and 1-year pace and market tests.

Rebuild leagues/records.js with `python build_sports.py` using the sibling City Title Rafters project. MLB and NHL ratings use win percentages, with hockey seasons indexed by ending year. Some franchise transitions are simplified, including Arizona to Utah. Canadian metro populations are estimates. Schedules and playoffs are approximate. Historical mode skips the 2004–05 NHL season and awards no 1994 MLB championship unless the player settles those labor fights. MLB and NHL do not model individual player careers.

Sports Universe reads other same-mode browser saves when you start or resume a league. The most recent recorded lineup up to the simulated opening year drives market competition. Historical lineups fill gaps before the first saved snapshot. Other saves never advance automatically.

The Venues tab uses primary home names by season opening year from leagues/venues.js. Midyear renames, alternate sites and split seasons are simplified. This hand-maintained reference is independent of simulated construction and relocations. No sponsor artwork or team logos are used.

## Commissioner's Office & Calendar View

`office.js` and `office.css` add an interactive Commissioner's Office room alongside the original Classic layout, plus a 1-year Calendar pace (`Office · 1-Year` vs `Classic · 3-Year` on the setup screen, and an `Office` / `Classic` toggle in the top bar). In Office view, click objects around the room to run the league: the framed Wall Map (live team pins, ★ HQ marker, expansion bids, stadiums, relocations, and an **AFL / Enemies & Rivals** map mode), the current-year Wall Calendar (12-month schedule showing only the current year), the Owners Telephone (answer urgent owner calls or dial any club owner directly), the **Red Hotline Phone** (direct Cold-War line to the rival league such as the AFL or ABA, with battleground intel and blitz/ceasefire calls), the **Owners Boardroom** (live owner-by-owner Yes/Swing/No vote tallies where phone lobbying flips swing votes; Yes must beat No for an option to pass, though you can overrule the board from the inbox or phone for owner support), the **HQ & Staff** station (relocate League Headquarters to any city for regional perks, city-specific window skylines, and 3 visual office decor tiers as you expand four staff departments), the **Office TV** (a telegraph wire desk before 1927 and a radio before 1950; season broadcast recaps, 4-year TV network contract negotiations, TV reach and standings), the **Daily Press** newspaper (dynamic front-page headlines, wire briefs and fan pulse), the **Trophy Case** (championship vault and milestone plaques), the Desk Inbox, the League Ledger and the Archives shelf. The TV, phone and window decor update as your career moves across eras and cities.

## Career update

Run `node modes.test.js` and `node career.test.js`. The second suite covers later league starts, owner trust, forced sales, and international expansion. Career slot 1 keeps the existing keys. Slots 2 and 3 use slot2_ and slot3_ prefixes. Careers stay in local browser storage.

Later starts use the previous season’s franchises, simulated finances and fan support, and first-option flags for prior rules. They do not replay the earlier years. London and Mexico City are optional fictional expansion markets with estimated populations and inset map markers. Market TV potential is a proxy based on population and fan support. Legacy cards are generated locally in the browser.

## MLB and NHL events

`leagues/diamond-ice-events.js` holds the hand-written events for both leagues, and the WHA as the NHL's rival from 1972–73. `at` limits an event to clubs still in their real city. `saves` in `diamond-ice.js` names the flag that rescues each strike or lockout season. Run `node events.test.js` after editing.

## Balance rules (rules 2)

New careers carry `rules: 2` in the save. Careers started before it finish under the old rules; `tuned(s)` in `engine.js` is the switch.

- **Expansion:** at most two new clubs in any three seasons, not counting clubs that really joined that year. `seats(y)` is how many clubs the country can support (`room` in each league file, `FOUNDER_ROOM` for founder leagues). Going past it lowers every club's finances, balance and popularity.
- **Owner votes:** new clubs, relocations and mergers need more Yes than No votes. Rescuing a broke club by moving it does not. Overruling the owners costs 6 support, plus 3 for each time you did it in the last ten years.
- **Confidence votes:** every five seasons, on a target the owners set in advance. The first miss is a warning. A second straight miss with support under 22 (32 on Hard) ends the career.
- **Hard:** costs take a growing share of league income, up to 40%.
- **Scoring:** founder Reach is measured against a full league of that era. Loyalty is 15 points for stability, earned over 20 seasons, and 10 for average fan support.

Run `node balance.test.js` to check these rules and simulate careless, expansion-heavy and careful careers.
