"""Build lazy-loaded monthly song histories for credits with a Top 10 hit."""
import json
from collections import defaultdict

from build_artist_map import DATA, month_number

SHARD_SIZE = 400


def build():
    overview = json.loads((DATA / "overview.json").read_text(encoding="utf-8"))
    artists = json.loads((DATA / "artist-map.json").read_text(encoding="utf-8"))["artists"]
    artist_ids = {name.casefold(): index for index, (name, _) in enumerate(artists)}
    start = month_number(overview["start"])
    titles = {}
    monthly = defaultdict(dict)
    for year in overview["years"]:
        charts = json.loads((DATA / f"{year}.json").read_text(encoding="utf-8"))
        tracks = [(artist_ids[artist.casefold()], title.casefold(), title) for title, artist in charts["tracks"]]
        for day, chart in sorted(charts["weeks"].items()):
            month = month_number(day) - start
            weekly = {}
            for rank, track_id in chart:
                artist_id, title_key, title = tracks[track_id]
                key = (artist_id, title_key)
                titles.setdefault(key, title)
                weekly[key] = min(rank, weekly.get(key, rank))
            for key, rank in weekly.items():
                counts = monthly[key].setdefault(month, [0, 0, rank])
                counts[0] += 1
                counts[1] += rank <= 10
                counts[2] = min(counts[2], rank)

    shards = defaultdict(lambda: defaultdict(list))
    for (artist_id, title_key), months in sorted(monthly.items()):
        if not any(top10 for _, top10, _ in months.values()):
            continue
        history = [value for month, counts in sorted(months.items()) for value in (month, *counts)]
        shards[artist_id // SHARD_SIZE][artist_id].append([titles[artist_id, title_key], history])

    target = DATA / "artist-songs"
    target.mkdir(exist_ok=True)
    for shard, entries in shards.items():
        (target / f"{shard}.json").write_text(
            json.dumps(entries, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8"
        )


if __name__ == "__main__":
    build()
