"""Archive the latest weekly Kworb Spotify charts for selected markets."""
import json
import re
import sys
import time
from datetime import date
from html.parser import HTMLParser
from pathlib import Path
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent / "data" / "spotify"
BASE = "https://kworb.net/spotify/country/"
MARKETS = {
    "global": "Global", "us": "United States", "br": "Brazil", "gb": "United Kingdom",
    "ca": "Canada", "mx": "Mexico", "ar": "Argentina", "au": "Australia",
    "de": "Germany", "fr": "France", "es": "Spain", "se": "Sweden",
    "in": "India", "jp": "Japan", "kr": "South Korea", "ph": "Philippines",
}


class WeeklyChart(HTMLParser):
    def __init__(self):
        super().__init__()
        self.title = []
        self.reading_title = False
        self.in_table = False
        self.row = None
        self.cell = None
        self.link = None
        self.headers = []
        self.rows = []

    def handle_starttag(self, tag, attrs):
        attr = dict(attrs)
        if tag == "span" and "pagetitle" in attr.get("class", "").split():
            self.reading_title = True
        if tag == "table" and attr.get("id") == "spotifyweekly":
            self.in_table = True
        if not self.in_table:
            return
        if tag == "tr":
            self.row = []
        elif tag in ("td", "th") and self.row is not None:
            self.cell = {"text": [], "links": []}
            self.row.append(self.cell)
            if tag == "th":
                self.headers.append(self.cell)
        elif tag == "a" and self.cell is not None:
            self.link = (attr.get("href", ""), [])
            self.cell["links"].append(self.link)

    def handle_data(self, data):
        if self.reading_title:
            self.title.append(data)
        if self.cell is not None:
            self.cell["text"].append(data)
        if self.link is not None:
            self.link[1].append(data)

    def handle_endtag(self, tag):
        if tag == "span":
            self.reading_title = False
        if tag == "a":
            self.link = None
        if tag in ("td", "th"):
            self.cell = None
        if tag == "tr" and self.row is not None:
            if self.row and self.row[0] not in self.headers:
                self.rows.append(self.row)
            self.row = None
        if tag == "table":
            self.in_table = False


def snapshot(html):
    page = WeeklyChart()
    page.feed(html)
    match = re.search(r"Spotify Weekly Chart\s*-\s*.+?\s*-\s*(\d{4}/\d{2}/\d{2})", "".join(page.title))
    if not match:
        raise ValueError("Missing weekly chart date")
    week = date.fromisoformat(match[1].replace("/", "-")).isoformat()
    headers = ["".join(cell["text"]).strip() for cell in page.headers]
    rank_col = headers.index("Pos")
    title_col = headers.index("Artist and Title")
    count_col = headers.index("Streams")

    rows = []
    for cells in page.rows:
        rank = int("".join(cells[rank_col]["text"]).strip())
        title_cell = cells[title_col]
        track = [(re.fullmatch(r"\.\./track/([A-Za-z0-9]{22})\.html", href), "".join(text).strip())
                 for href, text in title_cell["links"] if href.startswith("../track/")]
        if len(track) != 1 or not track[0][0]:
            raise ValueError(f"Missing track ID at rank {rank}")
        track_id, title = track[0][0][1], track[0][1]
        artists = ["".join(text).strip() for href, text in title_cell["links"] if href.startswith("../artist/")]
        credit = ", ".join(artists)
        count = "".join(cells[count_col]["text"]).strip().replace(",", "")
        streams = int(count) if count else None
        if not title or not credit or (streams is not None and streams < 0):
            raise ValueError(f"Invalid chart entry at rank {rank}")
        rows.append([rank, track_id, title, credit, streams or None, artists])

    if not 50 <= len(rows) <= 200 or [row[0] for row in rows] != list(range(1, len(rows) + 1)):
        raise ValueError("Missing or incomplete chart ranks")
    return week, rows


def write(path, payload):
    path.parent.mkdir(parents=True, exist_ok=True)
    content = json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + "\n"
    if not path.exists() or path.read_text(encoding="utf-8") != content:
        tmp = path.with_suffix(".tmp")
        tmp.write_text(content, encoding="utf-8")
        tmp.replace(path)


def refresh():
    failures = []
    for market in MARKETS:
        source = f"{BASE}{market}_weekly.html"
        try:
            req = Request(source, headers={"User-Agent": "OnTheRecord/1.0 (+https://zachzc3.github.io/music-through-the-decades/)"})
            with urlopen(req, timeout=20) as response:
                week, rows = snapshot(response.read().decode("utf-8"))
            write(ROOT / market / f"{week}.json", rows)
            print(f"{market}: {week}, {len(rows)} tracks", flush=True)
        except (OSError, ValueError, IndexError) as error:
            failures.append(market)
            print(f"{market}: {error}", file=sys.stderr, flush=True)
        time.sleep(0.35)

    markets = {}
    for code, name in MARKETS.items():
        available = sorted((ROOT / code).glob("????-??-??.json"), reverse=True)
        if available:
            markets[code] = {"name": name, "weeks": [path.stem for path in available]}
    if markets:
        write(ROOT / "index.json", markets)
    if failures:
        print("Could not refresh: " + ", ".join(failures), file=sys.stderr)
    return bool(failures)


if __name__ == "__main__":
    sys.exit(refresh())
