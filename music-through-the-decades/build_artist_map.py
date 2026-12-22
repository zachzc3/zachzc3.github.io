"""Generate monthly cumulative Hot 100, Top 10 and No. 1 weeks per credit."""
import json
from collections import Counter, defaultdict
from pathlib import Path

from artist_credits import Counting

DATA = Path(__file__).resolve().parent / "data"


def month_number(date):
    return int(date[:4]) * 12 + int(date[5:7]) - 1


def build(exact=False):
    counting = Counting(exact)
    overview = json.loads((DATA / "overview.json").read_text(encoding="utf-8"))
    first = month_number(overview["start"])
    last = month_number(overview["end"])
    history = defaultdict(list)
    names = {}
    monthly = defaultdict(lambda: (Counter(), Counter(), Counter()))
    activity = [0] * (last - first + 1)
    for year in overview["years"]:
        charts = json.loads((DATA / f"{year}.json").read_text(encoding="utf-8"))
        for day, chart in charts["weeks"].items():
            month = month_number(day) - first
            credits = [set(), set(), set()]
            for rank, track_id in chart:
                for key, artist in counting.artists(charts["tracks"][track_id][1]):
                    names.setdefault(key, artist)
                    credits[0].add(key)
                    if rank <= 10:
                        credits[1].add(key)
                    if rank == 1:
                        credits[2].add(key)
            for totals, weekly in zip(monthly[month], credits):
                totals.update(weekly)
            activity[month] += len(credits[1])

    totals = defaultdict(lambda: [0, 0, 0])
    for month, (hot100, top10, no1) in sorted(monthly.items()):
        for key, weeks in hot100.items():
            count = totals[key]
            count[0] += weeks
            count[1] += top10[key]
            count[2] += no1[key]
            history[key].extend((month, *count))
    artists = [[names[key], history[key]] for key in sorted(history)]
    data = {"start": overview["start"], "end": overview["end"], "activity": activity, "artists": artists}
    (DATA / f"artist-map{counting.suffix}.json").write_text(
        json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8"
    )


if __name__ == "__main__":
    build()
    build(exact=True)
