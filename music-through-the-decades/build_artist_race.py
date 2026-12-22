"""Build monthly artist race frames from the site's weekly chart snapshots."""
import json
from collections import Counter, defaultdict, deque
from pathlib import Path

from artist_credits import Counting

DATA = Path(__file__).resolve().parent / "data"
WINDOW = 60
LIMIT = 10


def build(exact=False):
    counting = Counting(exact)
    overview = json.loads((DATA / "overview.json").read_text(encoding="utf-8"))
    monthly = defaultdict(lambda: (set(), set()))
    monthly_weeks = defaultdict(lambda: (Counter(), Counter()))
    names = {}
    for year in overview["years"]:
        charts = json.loads((DATA / f"{year}.json").read_text(encoding="utf-8"))
        for day, entries in charts["weeks"].items():
            number_one, top_ten = monthly[day[:7]]
            weekly_credits = (set(), set())
            for rank, track_id in entries:
                if rank > 10:
                    break
                title, artist = charts["tracks"][track_id]
                for credit, name in counting.artists(artist):
                    names.setdefault(credit, name)
                    track = (credit, title.casefold())
                    top_ten.add(track)
                    weekly_credits[1].add(credit)
                    if rank == 1:
                        number_one.add(track)
                        weekly_credits[0].add(credit)
            for totals, credits in zip(monthly_weeks[day[:7]], weekly_credits):
                totals.update(credits)

    queue = deque()
    track_counts = (Counter(), Counter())
    artist_counts = (Counter(), Counter())
    cumulative_weeks = (Counter(), Counter())
    artist_ids = {}

    def rank_leaders(artists):
        ranked = sorted(artists.items(), key=lambda item: (-item[1], item[0]))[:LIMIT]
        return [[artist_ids.setdefault(artist, len(artist_ids)), count] for artist, count in ranked]

    frames = []
    start_year, start_month = map(int, overview["start"][:7].split("-"))
    end_year, end_month = map(int, overview["end"][:7].split("-"))
    for index in range(start_year * 12 + start_month - 1, end_year * 12 + end_month):
        year, month = divmod(index, 12)
        date = f"{year:04d}-{month + 1:02d}"
        incoming = monthly[date]
        queue.append(incoming)
        outgoing = queue.popleft() if len(queue) > WINDOW else ((), ())
        leaders = []
        for new, old, tracks, artists in zip(incoming, outgoing, track_counts, artist_counts):
            for track in new:
                if not tracks[track]:
                    artists[track[0]] += 1
                tracks[track] += 1
            for track in old:
                tracks[track] -= 1
                if not tracks[track]:
                    del tracks[track]
                    artists[track[0]] -= 1
                    if not artists[track[0]]:
                        del artists[track[0]]
            leaders.append(rank_leaders(artists))
        for totals, additions in zip(cumulative_weeks, monthly_weeks[date]):
            totals.update(additions)
            leaders.append(rank_leaders(totals))
        frames.append([date, *leaders])

    snapshot = {"artists": [names[key] for key in artist_ids], "frames": frames, "end": overview["end"]}
    (DATA / f"artist-race{counting.suffix}.json").write_text(
        json.dumps(snapshot, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8"
    )


if __name__ == "__main__":
    build()
    build(exact=True)
