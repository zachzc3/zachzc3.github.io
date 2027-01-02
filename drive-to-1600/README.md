# The Drive to 1600

A presidential campaign game that runs in the browser: https://zachzc3.github.io/drive-to-1600/

Build a candidate, win your party's nomination, then win the general election. Campaigns save in your browser. The old `/trailhead/` address redirects here.

## What changed, December 2026

Newest first. Each code links to the full change.

| Change | Commit |
|---|---|
| Pick up to three signature issues in place of ten issue dropdowns | [0c332fb](https://github.com/zachzc3/zachzc3.github.io/commit/0c332fb) |
| Closer odds for both parties, starting-wealth cards with trade-offs, riskier midterms | [c5fd4ea](https://github.com/zachzc3/zachzc3.github.io/commit/c5fd4ea) |
| Party delegate rules, rival campaigns, candidate finances, election desk and comebacks | [de1ee0c](https://github.com/zachzc3/zachzc3.github.io/commit/de1ee0c) |
| Money policies matter more | [826e8e6](https://github.com/zachzc3/zachzc3.github.io/commit/826e8e6) |
| Personal money and the Money & policies page | [5e17171](https://github.com/zachzc3/zachzc3.github.io/commit/5e17171) |
| Corrected career bonuses | [16caf63](https://github.com/zachzc3/zachzc3.github.io/commit/16caf63) |
| Setup page, career ladder and phone layout polish | [988d34c](https://github.com/zachzc3/zachzc3.github.io/commit/988d34c) |
| Editable political timeline | [e761848](https://github.com/zachzc3/zachzc3.github.io/commit/e761848) |
| Political history builder | [8b27b80](https://github.com/zachzc3/zachzc3.github.io/commit/8b27b80) |
| Nominations have to be earned | [c30cd66](https://github.com/zachzc3/zachzc3.github.io/commit/c30cd66) |
| Rallies and repeated TV ads rebalanced | [a03ab7f](https://github.com/zachzc3/zachzc3.github.io/commit/a03ab7f) |
| Photo cards for choosing a background and style | [b5a6ef1](https://github.com/zachzc3/zachzc3.github.io/commit/b5a6ef1) |
| Easier first turns | [84648cb](https://github.com/zachzc3/zachzc3.github.io/commit/84648cb) |

For how the game works inside, read [EXPLAINER.md](EXPLAINER.md).

## Files

- `index.html` and `style.css`: the page and its look
- `app.js`: the main game
- `firststeps.js`: which menus a first campaign shows, and the help topics
- `expansion.js`: candidate setup, careers, money policies and the war room
- `issues.js`: signature issues
- `family.js`: gender, height, partner, children, pets and résumé-based age
- `stage.js`: photo banners, the end-turn check and the primary recap
- `mood.js`: the president's approval, your distance from the president and late deciders
- `midterm.js`: the midterm election night that opens a campaign
- `returns.js`: midterm county returns, the rewind bar, House district results and the morning paper
- `roots.js`: birthplace, colleges and the life map
- `insider.js`: influence over the party calendar, convention city and debate rules
- `housemap.js`, `house-data.js`, `house-shapes.json`: House district maps
- `ownrace.js`: the candidate's own seat on midterm night
- `staff.js`: senior staff, voter liaisons and payroll
- `ticket.js`: vice presidential shortlist, vetting and the running mate’s fall news
- `focus.js`: focus groups and campaign messages
- `rally.js`: rally venues, crowds and weather
- `surprise.js`: the October surprise
- `shady.js`: murky campaign money and what happens when it comes out
- `tour.js`: books, shows and campus drives
- `funds.js`: loans, donor events and published polls
- `launchday.js`: where, when and how you announce
- `rivals.js`: rivals’ plans, attacks and answers, by difficulty
- `coalition.js`, `coalition-data.js`: voter coalitions, with county and state figures from public sources
- `midterm-data.js`: real 2026 margins for every Senate, governor and House race, with made-up runners-up
- `season.js`: party rules, difficulty levels, rivals, midterms and the election desk
- `data.js`, `officials.js`, `snapshot.js`: data the game loads

There is no build step. After changing a script or the stylesheet, raise its `?v=` number in `index.html` so returning players get the new version.
