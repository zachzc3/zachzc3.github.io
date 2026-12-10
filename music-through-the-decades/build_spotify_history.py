"""Seed an explicitly limited catalogue from Kworb's track-level weekly history."""
import json
import re
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from html import unescape
from urllib.request import Request, urlopen

from refresh_spotify import BASE, MARKETS, ROOT, write

TRACK_BASE = "https://kworb.net/spotify/track/"
CROSS_ERA = {
    ("bohemian rhapsody", "queen"), ("don't stop believin'", "journey"),
    ("billie jean", "michael jackson"), ("dreams", "fleetwood mac"),
    ("every breath you take", "the police"), ("creep", "radiohead"),
    ("wonderwall", "oasis"), ("smells like teen spirit", "nirvana"),
    ("all i want for christmas is you", "mariah carey"), ("last christmas", "wham!"),
    ("rockin' around the christmas tree", "brenda lee"), ("jingle bell rock", "bobby helms"),
    ("running up that hill (a deal with god)", "kate bush"), ("africa", "toto"),
    ("september", "earth, wind & fire"), ("dancing queen", "abba"),
    ("sweet dreams (are made of this)", "eurythmics"), ("lose yourself", "eminem"),
    ("somebody that i used to know", "gotye"), ("rolling in the deep", "adele"),
    ("hey ya!", "outkast"), ("shape of you", "ed sheeran"), ("uptown funk", "mark ronson"),
    ("take on me", "a-ha"), ("watermelon sugar", "harry styles"), ("bad guy", "billie eilish"),
    ("levitating", "dua lipa"), ("flowers", "miley cyrus"), ("espresso", "sabrina carpenter"),
}


# Spotify's album/edition date can differ from a song's original release.
ORIGINAL_RELEASES = {
    "0VjIjW4GlUZAMYd2vXMi3b": (2019, "Blinding_Lights"),
    "7so0lgd0zP2Sbgs2d7a1SZ": (2024, "Die_with_a_Smile"),
    "0RiRZpuVRbi7oqRdSMwhQY": (2018, "Sunflower_(Post_Malone_and_Swae_Lee_song)"),
    "7qEHsqek33rTcFNT9PFqLf": (2018, "Someone_You_Loved"),
    "7jtQIBanIiJOMS6RyCx6jZ": (2012, "Another_Love_(Tom_Odell_song)"),
    "7yq4Qj7cqayVTp3FF9CWbm": (2013, "Riptide_(Vance_Joy_song)"),
    "2EjXfH91m7f8HiJN1yQg97": (1958, "Rockin%27_Around_the_Christmas_Tree"),
    "1v7L65Lzy0j0vdpRjJewt1": (2002, "Lose_Yourself"),
    "32OlwWuMpZ6b0aN2RZOeMS": (2014, "Uptown_Funk"),
    "7uoFMmxln0GPXQ0AcCBXRq": (2017, "Snowman_(Sia_song)"),
}


def release_metadata(track_id, listing_year):
    if track_id in ORIGINAL_RELEASES:
        year, article = ORIGINAL_RELEASES[track_id]
        return year, "https://en.wikipedia.org/wiki/" + article
    return listing_year, None


def fetch(url):
    request = Request(url, headers={"User-Agent": "OnTheRecord/1.0 (+https://zachzc3.github.io/music-through-the-decades/)"})
    with urlopen(request, timeout=25) as response:
        return response.read().decode("utf-8")


def text(html):
    return unescape(re.sub(r"<[^>]*>", "", html)).strip()


def catalogue():
    html = fetch(BASE + "global_weekly_totals.html")
    choices = {}
    seen = set()
    for rank, row in enumerate(re.findall(r"<tr[^>]*>(.*?)</tr>", html.split("<tbody>", 1)[1], re.S), 1):
        track = re.search(r'href="\.\./track/([A-Za-z0-9]{22})\.html">([^<]+)</a>', row)
        artists = [text(value) for value in re.findall(r'href="\.\./artist/[^"]+">([^<]+)</a>', row)]
        if not track or not artists:
            continue
        title = text(track[2])
        key = (title.casefold(), artists[0].casefold())
        if key not in seen and (rank <= 42 or key in CROSS_ERA):
            choices[track[1]] = [title, artists]
            seen.add(key)

    index = json.loads((ROOT / "index.json").read_text(encoding="utf-8"))
    global_week = index["global"]["weeks"][0]
    snapshot = json.loads((ROOT / "global" / f"{global_week}.json").read_text(encoding="utf-8"))
    for _, track_id, title, credit, _, *extra in snapshot[:10]:
        choices.setdefault(track_id, [title, extra[0] if extra else [credit]])
    return choices


def track_history(track_id, metadata):
    html = fetch(TRACK_BASE + track_id + ".html")
    weekly = html.split('<div class="weekly">', 1)[1].split("</table>", 1)[0]
    headings = [text(value).lower() for value in re.findall(r"<th[^>]*>(.*?)</th>", weekly, re.S)]
    columns = {index: market for index, market in enumerate(headings) if market in MARKETS}
    history = {market: [] for market in columns.values()}
    for row in re.findall(r"<tr[^>]*>(.*?)</tr>", weekly, re.S):
        cells = re.findall(r"<td[^>]*>(.*?)</td>", row, re.S)
        if not cells:
            continue
        label = text(cells[0])
        if not re.fullmatch(r"\d{4}/\d{2}/\d{2}", label):
            continue
        day = date.fromisoformat(label.replace("/", "-")).isoformat()
        for index, market in columns.items():
            value = cells[index]
            rank = re.search(r'class="p">([0-9]+)', value)
            streams = re.search(r'class="s">([0-9,]+)', value)
            if not rank:
                continue
            count = int(streams[1].replace(",", "")) if streams else None
            history[market].append([day, int(rank[1]), count or None])
    if not any(history.values()):
        raise ValueError("No weekly history")
    try:
        page = fetch("https://open.spotify.com/track/" + track_id)
        release = re.search(r'name="music:release_date" content="(\d{4})', page)
    except OSError:
        release = None
    release_year, source = release_metadata(track_id, int(release[1]) if release else None)
    return [*metadata, release_year, source], history


def build():
    target = ROOT / "history"
    choices = catalogue()
    tracks = {}
    markets = {market: {} for market in MARKETS}
    with ThreadPoolExecutor(max_workers=4) as pool:
        jobs = {track_id: pool.submit(track_history, track_id, metadata) for track_id, metadata in choices.items()}
        for track_id, task in jobs.items():
            try:
                metadata, history = task.result()
            except (OSError, ValueError, IndexError) as error:
                print(f"{track_id} {choices[track_id][0]}: {error}", flush=True)
                continue
            tracks[track_id] = metadata
            for market, weeks in history.items():
                if weeks:
                    markets[market][track_id] = weeks
            print(f"{len(tracks)} {metadata[0]} ({metadata[2]})", flush=True)
    if len(tracks) < 30:
        raise RuntimeError(f"Too few historical tracks ({len(tracks)})")
    write(target / "tracks.json", tracks)
    for market, history in markets.items():
        write(target / f"{market}.json", history)


if __name__ == "__main__":
    build()
