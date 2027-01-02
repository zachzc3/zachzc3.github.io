# Franchise Values

Pro sports team valuations over the years (NFL, NBA, MLB, NHL, MLS) and college athletic program values.

- `index.html`: the whole app (hand-drawn SVG charts, no outside scripts).
- `data.js`: all figures, each with its source. Values in $ millions; the year is the year the valuation was published.
- `ownership.js`: owners and their stakes in teams, each with its source and the source date.

Pro figures are published valuations (mostly Forbes, via Forbes lists, reprints and Wikipedia's historical tables), with Sportico shown separately where available. College department values come from CNBC (2025); other programs carry a labelled estimate built from FY2024 athletic revenue, as the page's method box explains.

The Connections view (`#/connections/t:nba-gsw`) joins `ownership.js` and `teamown.js` in the page to show one team or owner, what else its owners hold, and the shortest chain between two teams. NFL, NBA, MLB, NHL, MLS and other soccer logos load from [ESPN](https://www.espn.com/)'s image server (`SOCCER_LOGO` in `index.html` maps each club to its ESPN number); a team without a logo shows a coloured dot.

The Ownership page lists every owner with search, type and league filters. `LG_ALIAS` in `index.html` merges league names that sources spell differently (LaLiga and La Liga, Formula One and Formula 1).
