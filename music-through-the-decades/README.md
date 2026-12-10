# On the Record

A static GitHub Pages site about the Billboard Hot 100 and the changing U.S. album market. Browse rankings by decade and week, then compare sales and shipments of albums by format.

Serve the directory with `python -m http.server 8000` and open the root URL. The site fetches relative JSON files, so deploy the entire directory together. Run `python build_data.py` to rebuild the data snapshots. Update the cutoff in the script when refreshing the Hot 100 data.

Weekly Hot 100 ranks are sourced from [UT Data](https://utdata.github.io/rwd-billboard-data/). U.S. album-format units come from the [RIAA sales database](https://www.riaa.com/u-s-sales-database/) via a [Tableau export](https://github.com/Wissam-Idrissi-Azzouzi/RIAA/blob/main/the_data.csv). The site explains coverage, grouping, and missing values in its Sources section.

Run `python build_artist_race.py` after rebuilding the weekly snapshots to refresh the animated artist rankings. The race counts distinct songs per chart credit within the most recent 60 chart months.

Run `python build_artist_map.py` after rebuilding the weekly snapshots to refresh the scatter plot. The map stores cumulative chart weeks by month for each artist credit and subtracts the month before the selected range. Portrait credits and licenses are recorded in `data/artist-portraits.json`.

Run `python build_artist_songs.py` after rebuilding the artist map. Song histories load by artist shard when a bubble is selected, and the table calculates totals from the months visible in the chart.
