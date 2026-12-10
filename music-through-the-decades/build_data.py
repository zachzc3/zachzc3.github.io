"""Rebuild the static chart snapshots with Python 3."""
import csv
import io
import json
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parent / "data"
CHARTS = "https://raw.githubusercontent.com/utdata/rwd-billboard-data/main/data-out/"
FORMATS = "https://raw.githubusercontent.com/Wissam-Idrissi-Azzouzi/RIAA/HEAD/the_data.csv"
CUTOFF = "2026-12-10"


def rows(url):
    with urlopen(url, timeout=60) as response:
        return csv.DictReader(io.StringIO(response.read().decode("utf-8-sig")))


def write(name, data):
    (ROOT / f"{name}.json").write_text(
        json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8"
    )


def main():
    ROOT.mkdir(exist_ok=True)
    weeks = defaultdict(list)
    for row in rows(CHARTS + "hot-100-current.csv"):
        day = row["chart_week"]
        if day <= CUTOFF:
            date.fromisoformat(day)
            rank = int(row["current_week"])
            weeks[day].append((rank, row["title"], row["performer"]))

    years = defaultdict(dict)
    eras = defaultdict(Counter)
    artists = defaultdict(Counter)
    for day, chart in sorted(weeks.items()):
        assert len(chart) == 100 and sum(rank == 1 for rank, *_ in chart) == 1, day
        chart = sorted(chart, key=lambda entry: entry[0])
        year = int(day[:4])
        decade = year // 10 * 10
        years[year][day] = chart
        _, song, artist = chart[0]
        eras[decade][(song.casefold(), artist.casefold())] += 1
        artists[decade][artist.casefold()] += 1

    display = {
        (song.casefold(), artist.casefold()): (song, artist)
        for chart in weeks.values()
        for _, song, artist in chart
    }
    artist_names = {artist.casefold(): artist for _, artist in display.values()}
    summary = {}
    for decade, songs in sorted(eras.items()):
        leaders = sorted(songs.items(), key=lambda item: (-item[1], item[0]))
        artist_leaders = sorted(artists[decade].items(), key=lambda item: (-item[1], item[0]))
        summary[decade] = {
            "weeks": sum(songs.values()),
            "unique": len(songs),
            "songs": [[*display[key], count] for key, count in leaders[:12]],
            "artists": [[artist_names[key], count] for key, count in artist_leaders[:12]],
        }

    for year, charts in years.items():
        tracks = {}
        weekly = {}
        for day, chart in charts.items():
            weekly[day] = [
                [rank, tracks.setdefault((song, artist), len(tracks))]
                for rank, song, artist in chart
            ]
        write(year, {"tracks": list(tracks), "weeks": weekly})

    formats = ["LP/EP", "Cassette", "CD", "Download Album", "8 - Track"]
    sales = defaultdict(dict)
    for row in rows(FORMATS):
        year = int(row["Year of Year Date"])
        name = row["Format"]
        if name in formats:
            assert name not in sales[year]
            value = row["Value (Actual)"]
            sales[year][name] = round(float(value), 3) if value else None
    assert len(sales) == 52 and all(set(values) == set(formats) for values in sales.values())
    write("overview", {
        "years": list(years), "start": min(weeks), "end": max(weeks),
        "decades": summary, "formats": formats,
        "sales": [[year, *[values[name] for name in formats]] for year, values in sorted(sales.items())],
    })


if __name__ == "__main__":
    main()
