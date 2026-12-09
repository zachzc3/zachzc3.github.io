# Channel Stats

A one-page dashboard that compares each YouTube video format against your own benchmarks: hook rate (Stayed to watch), average percentage viewed, and subscribers per 1,000 views.

**Your data never leaves your browser.** You drop in a YouTube Studio export (Analytics → Advanced mode → Export current view → CSV, then use `Table data.csv`) or paste rows from a spreadsheet. The page parses it locally and keeps it in `localStorage`. This repository holds only the code; no channel numbers are committed.

- Formats come from editable keyword rules, a `Format` column in your data, or a per-video pick.
- Benchmarks default to a 50% hook rate, 60% average viewed and 1.5 to 2.5 subs per 1,000 views, and are editable.
- Each format gets a verdict: repeat it, fix the hook, fix the middle, or retire it.
- "Try with made-up sample data" loads invented numbers so you can see how it works.

No build step. Live at https://zachzc3.github.io/channel-stats/
