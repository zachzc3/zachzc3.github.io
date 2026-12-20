"""Import historical Spotify Weekly Top 200 CSV archives into data/spotify/.

Supports two common historical sources without needing a Spotify API key:
1. Official charts.spotify.com weekly CSV downloads in a directory:
     regional-global-weekly-2023-05-04.csv
     regional-us-weekly-2023-05-04.csv
2. Kaggle `dhruvildave/spotify-charts` combined CSV (`charts.csv`):
     title,rank,date,artist,url,region,chart,trend,streams

Usage:
  python import_spotify_charts.py --spotify-dir path/to/csv_folder
  python import_spotify_charts.py --kaggle-csv path/to/charts.csv
"""
import argparse
import csv
import json
import re
import sys
from collections import defaultdict
from datetime import date, timedelta
from pathlib import Path

from refresh_spotify import MARKETS, ROOT, write

TRACK_ID_RE = re.compile(r"(?:track[:/])([A-Za-z0-9]{22})")
FILENAME_RE = re.compile(r"regional-([a-z]{2}|global)-weekly-(\d{4}-\d{2}-\d{2})\.csv$", re.I)

REGION_TO_MARKET = {name.casefold(): code for code, name in MARKETS.items()}
REGION_TO_MARKET.update({
    "usa": "us",
    "uk": "gb",
    "korea, republic of": "kr",
    "south korea": "kr",
})


def extract_track_id(value):
    match = TRACK_ID_RE.search(value or "")
    return match.group(1) if match else None


def split_artists(credit):
    parts = [part.strip() for part in (credit or "").split(",") if part.strip()]
    return parts or [credit.strip()] if (credit or "").strip() else ["Unknown"]


def parse_streams(value):
    cleaned = (value or "").strip().replace(",", "")
    if not cleaned:
        return None
    try:
        parsed = int(float(cleaned))
        return parsed if parsed > 0 else None
    except ValueError:
        return None


def import_spotify_dir(folder):
    """Read official charts.spotify.com regional-*-weekly-YYYY-MM-DD.csv files."""
    snapshots = defaultdict(dict)  # market -> week -> list of rows
    files = sorted(Path(folder).glob("*.csv"))
    for path in files:
        match = FILENAME_RE.search(path.name)
        if not match:
            continue
        market, week = match.group(1).lower(), match.group(2)
        if market not in MARKETS:
            continue
        rows = []
        with path.open("r", encoding="utf-8-sig", newline="") as fh:
            reader = csv.DictReader(fh)
            for rec in reader:
                try:
                    rank = int(rec.get("rank") or rec.get("Position") or 0)
                except ValueError:
                    continue
                track_id = extract_track_id(rec.get("uri") or rec.get("URL") or "")
                title = (rec.get("track_name") or rec.get("Track Name") or "").strip()
                credit = (rec.get("artist_names") or rec.get("Artist") or "").strip()
                streams = parse_streams(rec.get("streams") or rec.get("Streams") or "")
                if not rank or not track_id or not title:
                    continue
                artists = split_artists(credit)
                rows.append([rank, track_id, title, ", ".join(artists), streams, artists])
        if rows:
            rows.sort(key=lambda r: r[0])
            snapshots[market][week] = rows
    return snapshots


def week_ending_thursday(day_str):
    """Map a calendar date to the Spotify chart week-ending Thursday."""
    day = date.fromisoformat(day_str)
    offset = (3 - day.weekday()) % 7
    return (day + timedelta(days=offset)).isoformat()


def import_kaggle_csv(csv_path, min_year=2017):
    """Read Kaggle `dhruvildave/spotify-charts` charts.csv and aggregate to weekly Top 200."""
    # market -> week -> track_id -> {title, artists, streams, best_rank}
    weekly_agg = defaultdict(lambda: defaultdict(dict))
    with Path(csv_path).open("r", encoding="utf-8-sig", newline="") as fh:
        reader = csv.DictReader(fh)
        for rec in reader:
            if (rec.get("chart") or "").strip().lower() != "top200":
                continue
            region = (rec.get("region") or "").strip().casefold()
            market = REGION_TO_MARKET.get(region)
            if not market:
                continue
            day_str = (rec.get("date") or "").strip()[:10]
            if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", day_str) or int(day_str[:4]) < min_year:
                continue
            track_id = extract_track_id(rec.get("url") or "")
            if not track_id:
                continue
            streams = parse_streams(rec.get("streams") or "")
            try:
                rank = int(rec.get("rank") or 999)
            except ValueError:
                rank = 999
            week = week_ending_thursday(day_str)
            bucket = weekly_agg[market][week]
            entry = bucket.get(track_id)
            if entry is None:
                artists = split_artists(rec.get("artist") or "")
                bucket[track_id] = {
                    "title": (rec.get("title") or "").strip() or "Title unavailable",
                    "artists": artists,
                    "streams": streams or 0,
                    "best_rank": rank,
                    "has_streams": streams is not None,
                }
            else:
                if streams:
                    entry["streams"] += streams
                    entry["has_streams"] = True
                if rank < entry["best_rank"]:
                    entry["best_rank"] = rank

    snapshots = defaultdict(dict)
    for market, weeks in weekly_agg.items():
        for week, tracks_map in weeks.items():
            ranked = sorted(
                tracks_map.items(),
                key=lambda kv: (-(kv[1]["streams"] if kv[1]["has_streams"] else -1), kv[1]["best_rank"], kv[1]["title"]),
            )[:200]
            rows = []
            for pos, (track_id, info) in enumerate(ranked, 1):
                streams = info["streams"] if info["has_streams"] else None
                rows.append([pos, track_id, info["title"], ", ".join(info["artists"]), streams, info["artists"]])
            if len(rows) >= 50:
                snapshots[market][week] = rows
    return snapshots


def merge_snapshots(snapshots, dry_run=False):
    tracks_path = ROOT / "history" / "tracks.json"
    tracks = json.loads(tracks_path.read_text(encoding="utf-8")) if tracks_path.exists() else {}
    total_weeks = 0

    for market, weeks in sorted(snapshots.items()):
        hist_path = ROOT / "history" / f"{market}.json"
        hist = json.loads(hist_path.read_text(encoding="utf-8")) if hist_path.exists() else {}
        for week, rows in sorted(weeks.items()):
            total_weeks += 1
            if not dry_run:
                write(ROOT / market / f"{week}.json", rows)
            for rank, track_id, title, _, streams, artists in rows:
                if track_id not in tracks:
                    tracks[track_id] = [title, artists, None, None]
                existing = {entry[0]: entry for entry in hist.get(track_id, [])}
                prev = existing.get(week)
                if prev is None or (streams is not None and (prev[2] is None or rank <= prev[1])):
                    existing[week] = [week, rank, streams]
                hist[track_id] = sorted(existing.values(), key=lambda x: x[0])
        if not dry_run:
            write(hist_path, hist)
        print(f"{market}: imported {len(weeks)} weekly charts", flush=True)

    if not dry_run and total_weeks:
        write(tracks_path, tracks)
        index = {}
        for code, name in MARKETS.items():
            available = sorted((ROOT / code).glob("????-??-??.json"), reverse=True)
            if available:
                index[code] = {
                    "name": name,
                    "weeks": [path.stem for path in available],
                    "hasTotals": (ROOT / "totals" / f"{code}.json").exists(),
                }
        write(ROOT / "index.json", index)
    print(f"Done. Processed {total_weeks} market-weeks across {len(snapshots)} markets.", flush=True)


def main():
    parser = argparse.ArgumentParser(description="Backfill historical Spotify weekly Top 200 charts.")
    parser.add_argument("--spotify-dir", help="Directory of charts.spotify.com regional-*-weekly-YYYY-MM-DD.csv files")
    parser.add_argument("--kaggle-csv", help="Path to Kaggle dhruvildave/spotify-charts charts.csv")
    parser.add_argument("--min-year", type=int, default=2017, help="Earliest year to import from Kaggle CSV (default: 2017)")
    parser.add_argument("--dry-run", action="store_true", help="Parse and summarize without writing files")
    args = parser.parse_args()

    if not args.spotify_dir and not args.kaggle_csv:
        parser.error("Provide --spotify-dir or --kaggle-csv")

    combined = defaultdict(dict)
    if args.kaggle_csv:
        for m, wmap in import_kaggle_csv(args.kaggle_csv, min_year=args.min_year).items():
            combined[m].update(wmap)
    if args.spotify_dir:
        for m, wmap in import_spotify_dir(args.spotify_dir).items():
            combined[m].update(wmap)

    merge_snapshots(combined, dry_run=args.dry_run)


if __name__ == "__main__":
    sys.exit(main())
