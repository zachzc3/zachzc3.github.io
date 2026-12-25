#!/usr/bin/env python3
"""Write updated.json: the time of the last commit to each project on the hub.

Projects with a folder in this repository use the folder's last commit (this
needs full git history). The rest use the last commit of their own repository.
If one can't be read, its previous date is kept.
"""
import json
import os
import re
import subprocess
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'updated.json'
HERE = 'zachzc3.github.io/tree/main/'


def folder_date(folder):
    out = subprocess.run(['git', 'log', '-1', '--format=%ct', '--', folder],
                         cwd=ROOT, capture_output=True, text=True, check=True).stdout.strip()
    return datetime.fromtimestamp(int(out), timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')


def repo_date(repo):
    req = urllib.request.Request(f'https://api.github.com/repos/zachzc3/{repo}/commits?per_page=1',
                                 headers={'Accept': 'application/vnd.github+json'})
    if os.environ.get('GH_TOKEN'):
        req.add_header('Authorization', 'Bearer ' + os.environ['GH_TOKEN'])
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.load(r)[0]['commit']['committer']['date']


def main():
    page = (ROOT / 'index.html').read_text(encoding='utf-8')
    sites = re.findall(r"^ \{cat:'\w+',sym:'(\w+)'.*?repo:'([^']+)'(?:.*?src:'([^']+)')?", page, re.M)
    if not sites:
        sys.exit('No projects found in index.html')
    old = json.loads(OUT.read_text()) if OUT.exists() else {}

    def read(site):
        sym, repo, src = site
        try:
            return sym, folder_date(src[len(HERE):]) if src.startswith(HERE) else repo_date(repo)
        except Exception as e:
            print(f'{sym} {repo}: kept the old date ({e})', file=sys.stderr)
            return sym, old.get(sym)

    with ThreadPoolExecutor(8) as pool:
        new = {k: v for k, v in pool.map(read, sites) if v}
    OUT.write_text(json.dumps(new, indent=0) + '\n')
    print(f'{len(new)} of {len(sites)} projects, {sum(old.get(k) != v for k, v in new.items())} changed')


main()
