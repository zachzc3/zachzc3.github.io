"""Build lazy-loaded monthly song histories for credits with a Top 10 hit."""
import json
from collections import Counter, defaultdict

from artist_credits import Counting
from build_artist_map import DATA, month_number

SHARD_SIZE = 400


def build(exact=False):
    counting = Counting(exact)
    overview = json.loads((DATA / "overview.json").read_text(encoding="utf-8"))
    artists = json.loads((DATA / f"artist-map{counting.suffix}.json").read_text(encoding="utf-8"))["artists"]
    artist_ids = {name.casefold(): index for index, (name, _) in enumerate(artists)}
    start = month_number(overview["start"])
    titles = {}
    printed = defaultdict(Counter)
    monthly = defaultdict(dict)
    for year in overview["years"]:
        charts = json.loads((DATA / f"{year}.json").read_text(encoding="utf-8"))
        tracks = [([artist_ids[name.casefold()] for _, name in counting.artists(artist)], title, artist)
                  for title, artist in charts["tracks"]]
        for day, chart in sorted(charts["weeks"].items()):
            month = month_number(day) - start
            weekly = {}
            for rank, track_id in chart:
                ids, title, credit = tracks[track_id]
                for artist_id in ids:
                    key = (artist_id, title.casefold())
                    titles.setdefault(key, title)
                    printed[key][title, credit] += 1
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
        entry = [titles[artist_id, title_key], history]
        if not exact:
            # The song's most-charted credit identifies it on the song journeys page.
            entry.append(printed[artist_id, title_key].most_common(1)[0][0][1])
        shards[artist_id // SHARD_SIZE][artist_id].append(entry)

    target = DATA / f"artist-songs{counting.suffix}"
    target.mkdir(exist_ok=True)
    for old in target.glob("*.json"):
        old.unlink()
    for shard, entries in shards.items():
        (target / f"{shard}.json").write_text(
            json.dumps(entries, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8"
        )


if __name__ == "__main__":
    build()
    build(exact=True)
