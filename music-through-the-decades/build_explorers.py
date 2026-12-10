"""Derive the discovery tools' data from the published weekly chart snapshots."""
import json
import re
from collections import Counter, defaultdict
from pathlib import Path
from statistics import median

DATA = Path(__file__).resolve().parent / "data"
TARGET = DATA / "explore"
SHARD_SIZE = 500

# Recognizable seasonal standards plus titles explicitly mentioning Christmas.
HOLIDAY_TITLES = {
    "all i want for christmas is you", "baby, it's cold outside", "blue christmas",
    "carol of the bells", "deck the halls", "do they know it's christmas?",
    "feliz navidad", "frosty the snowman", "happy holidays", "here comes santa claus",
    "holly jolly christmas", "a holly jolly christmas", "it's beginning to look a lot like christmas",
    "it's the most wonderful time of the year", "jingle bell rock", "jingle bells",
    "let it snow", "let it snow! let it snow! let it snow!", "little drummer boy",
    "the little drummer boy", "mary, did you know?", "o holy night", "o come all ye faithful",
    "rockin' around the christmas tree", "rudolph the red-nosed reindeer",
    "run rudolph run", "santa baby", "santa claus is comin' to town",
    "santa claus is coming to town", "santa tell me", "silent night", "silver bells",
    "sleigh ride", "snowman", "step into christmas", "underneath the tree",
    "we need a little christmas", "white christmas", "winter wonderland", "you're a mean one, mr. grinch",
}


# Recording release years for recurring holiday standards. For other tracks,
# first chart year supplies a conservative lower bound on age.
HOLIDAY_YEARS = {
    ("all i want for christmas is you", "mariah carey"): 1994,
    ("a holly jolly christmas", "burl ives"): 1964,
    ("blue christmas", "elvis presley"): 1957,
    ("christmas (baby please come home)", "darlene love"): 1963,
    ("feliz navidad", "jose feliciano"): 1970,
    ("here comes santa claus (right down santa claus lane)", "gene autry"): 1947,
    ("it's beginning to look a lot like christmas", "michael buble"): 2011,
    ("it's the most wonderful time of the year", "andy williams"): 1963,
    ("jingle bell rock", "bobby helms"): 1957,
    ("last christmas", "wham!"): 1984,
    ("let it snow! let it snow! let it snow!", "dean martin"): 1959,
    ("rockin' around the christmas tree", "brenda lee"): 1958,
    ("run rudolph run", "chuck berry"): 1958,
    ("santa baby", "eartha kitt"): 1953,
    ("santa tell me", "ariana grande"): 2014,
    ("sleigh ride", "the ronettes"): 1963,
    ("the christmas song (merry christmas to you)", "nat king cole"): 1961,
    ("underneath the tree", "kelly clarkson"): 2013,
    ("white christmas", "bing crosby"): 1942,
    ("winter wonderland", "dean martin"): 1959,
}


def is_holiday(title, artist):
    title = title.casefold().replace("’", "'")
    if title == "snowman":
        return artist.casefold() == "sia"
    return title in HOLIDAY_TITLES or bool(re.search(r"\b(?:christmas|xmas)\b", title))


def write(name, value):
    (TARGET / f"{name}.json").write_text(
        json.dumps(value, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8"
    )


def build():
    TARGET.mkdir(exist_ok=True)
    years = json.loads((DATA / "overview.json").read_text(encoding="utf-8"))["years"]
    tracks = {}
    dates = []
    histories = []
    annual = defaultdict(Counter)
    december = {}
    january = {}
    for year in years:
        data = json.loads((DATA / f"{year}.json").read_text(encoding="utf-8"))
        for date, rows in sorted(data["weeks"].items()):
            week = len(dates)
            dates.append(date)
            top = []
            for rank, track_index in rows:
                title, artist = data["tracks"][track_index]
                key = (title.casefold(), artist.casefold())
                if key not in tracks:
                    tracks[key] = (len(histories), title, artist)
                    histories.append([])
                song = tracks[key][0]
                history = histories[song]
                if history and history[-2] == week:
                    history[-1] = min(history[-1], rank)
                else:
                    history.extend((week, rank))
                if rank == 1:
                    annual[year][song] += 1
                if rank <= 10:
                    top.append([rank, title, artist, is_holiday(title, artist), int(dates[history[0]][:4]), HOLIDAY_YEARS.get(key)])
            if date[5:7] == "12":
                december[year] = [date, top]
            if date[5:7] == "01":
                january.setdefault(year, []).append([date, top])

    first_no1 = defaultdict(list)
    for history in histories:
        for index in range(0, len(history), 2):
            if history[index + 1] == 1:
                week = history[index]
                first_no1[int(dates[week][:4])].append(week - history[0])
                break

    write("overview", {
        "dates": dates,
        "songs": [[title, artist] for _, title, artist in tracks.values()],
        "annual": [[year, len(counts), median(counts.values()), median(first_no1[year]) if first_no1[year] else None]
                   for year, counts in sorted(annual.items())],
        "holiday": [[year, chart, january.get(year + 1, [])] for year, chart in sorted(december.items()) if year < max(years)],
    })
    for offset in range(0, len(histories), SHARD_SIZE):
        write(f"songs-{offset // SHARD_SIZE}", histories[offset:offset + SHARD_SIZE])


if __name__ == "__main__":
    build()
