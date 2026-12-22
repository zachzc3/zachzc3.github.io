# On the Record

A static GitHub Pages site about the Billboard Hot 100 and the changing U.S. album market. Browse rankings by decade and week, then compare sales and shipments of albums by format.

Serve the directory with `python -m http.server 8000` and open the root URL. The site fetches relative JSON files, so deploy the entire directory together. Run `python build_data.py` to rebuild the data snapshots. Update the cutoff in the script when refreshing the Hot 100 data.

Weekly Hot 100 ranks are sourced from [UT Data](https://utdata.github.io/rwd-billboard-data/). U.S. album-format units come from the [RIAA sales database](https://www.riaa.com/u-s-sales-database/) via a [Tableau export](https://github.com/Wissam-Idrissi-Azzouzi/RIAA/blob/main/the_data.csv). The site explains coverage, grouping, and missing values in its Sources section.

Run `python artist_credits.py` after rebuilding the weekly snapshots. It works out which artists each printed credit names and writes `data/artist-credits.json`. The rules, duo and band list, renames and exceptions are at the top of that file; `python artist_credits.py --review` prints every split. The three builds below use it, and each writes two versions: all credits (the default) and `-exact`, which keeps every printed credit separate. Add `?credits=exact` to a link to open that view.

Run `python build_artist_race.py` after rebuilding the weekly snapshots to refresh the animated artist rankings. The race counts distinct songs per artist within the most recent 60 chart months.

Run `python build_artist_map.py` after rebuilding the weekly snapshots to refresh the scatter plot. The map stores cumulative chart weeks by month for each artist and subtracts the month before the selected range. Portrait credits and licenses are recorded in `data/artist-portraits.json`.

Run `python build_artist_songs.py` after rebuilding the artist map. Song histories load by artist shard when a bubble is selected, and the table calculates totals from the months visible in the chart.

## Spotify by Country

`spotify.html` compares saved weekly Kworb snapshots for Global and 15 countries. Run `python refresh_spotify.py` to refresh them. The script validates each chart, archives it under its reported week ending, and keeps previous snapshots when a market fails. Blank or zero placeholder stream values are stored as unavailable. If a track ID occurs more than once in a source chart, the comparison uses its highest-ranked entry.

The deployed page reads the public data on the repository's main branch. This keeps the chart current after scheduled commits even when GitHub Pages does not rebuild. It falls back to the snapshot shipped with the site if the live data index cannot load. The track panel shows up to 12 recent saved weeks and links to Kworb for its longer history.

### Spotify eras

The Spotify tab in `explore.html` combines per-track weekly histories from Kworb with the same saved weekly snapshots used by the country comparison page. Its three rankings use the listening period, release period, or artist credit. Artist totals include the full count for each named credit on a collaboration. A published track and week appears once per market, with the saved weekly snapshot preferred where it has a usable count.

Run `python build_spotify_history.py` to rebuild the curated historical snapshot. It reads Kworb's Global chart totals to select tracks, then reads their individual weekly histories and public Spotify release metadata. The script carries sourced original-release overrides where the Spotify edition date differs. Historical rows can be missing, and releases without a year are excluded from release-period rankings. The routine GitHub Actions refresh adds new country chart snapshots without downloading the historical catalogue again.

The default Spotify eras ranking uses Kworb's published Weekly Chart Totals tables, saved under `data/spotify/totals/` with each market's source coverage dates. The daily workflow checks for an updated totals table when a new weekly chart appears. Published all-time counts and the sums of available individual song weeks are displayed separately.
