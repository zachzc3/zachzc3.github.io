# The Drive to 1600: code explainer

This is for anyone reviewing or changing the game, including coding agents. It covers how the game works, what changed recently, and where a review would help most.

Live game: https://zachzc3.github.io/drive-to-1600/

## The basics

- Plain JavaScript, HTML and CSS. No framework, packages or build step.
- Everything runs in the browser. There is no server.
- GitHub Pages publishes `main`, so **a push to `main` changes the live site**. Review and test on a branch first.
- `index.html` loads scripts in this order: `data.js`, `officials.js`, `snapshot.js`, `expansion.js`, `season.js`, `issues.js`, `app.js`.
- The scripts share one global scope, so any file can call functions from another. Code that runs while a file loads can only use what earlier files defined.
- After changing a script or the stylesheet, raise every `?v=campaignNN` in `index.html` to the same new number. Otherwise returning players may keep the old file.

- Previous version: `backup-campaign65.html` plays the game as it was before campaign66, using the four files in `backup-campaign65/` (`app.js`, `ticket.js`, `runup.js`, `expansion.js`) with the current versions of the rest. It keeps its own saves under a `drive1600-backup:` prefix. Git history has the full old version.
- campaign66: a rival who quit and endorsed another rival no longer brings delegates as your running mate (`vpEndorsedRival`, `vpBrings` in `ticket.js`, used by `nominate()`); Quick Election runs the opening chapters for you and starts at the primaries (`quickPrimaries()` in `expansion.js`); skipping the rest of the run-up year lets staff call donors and take the safe answer at debates you qualify for, then shows a summary (`skipRunup()` in `runup.js`).

- Previous version before campaign67: `backup-campaign66.html`, using `backup-campaign66/` (`app.js`, `stage.js`, `runup.js`, `expansion.js`, `fall.js`) with the current versions of the rest, saves under `drive1600-backup66:`.
- campaign67: recap momentum counts the whole turn (`g.turnStartM`); the HQ national vote after the count is the real result; the fall header counts turns to Election Day (`turnNote()` in `stage.js`); quiet fall turns show `recapCard()` on HQ instead of a window (`recapNeedsAnswer()` decides); the run-up year ends in one window (`openingBrief(extra)`); wire stories come from `wireStories` and avoid `g.wireRecent`; rebuttals come from `rebuttalLines` via `rebuttalLine()`; in `fall.js` online and battleground ads are stronger and answer ads also cut the steady drain by half their blitz cut.
- Previous version before campaign68: `backup-campaign67.html`, using `backup-campaign67/` (`app.js`, `spring.js`, `expansion.js`, `runup.js`, `rally.js`, `midterm.js`) with the current versions of the rest, saves under `drive1600-backup67:`.
- campaign68: the last primary night shows its results screen (`advance()` shows the recap when `g.lastRecap.phase` is primary); decision-desk and wire delegate counts use the first-night result `res.first`; a candidate who enters can't drop out the same week (`dropRival`); live primary polls leave out candidates who quit and are sorted (`shares(r, live)`); the invitation badge shows the real count; the map layer is called Party lean; donors redraw after launch (`runupLaunched`); run-up shows Recognition added; the actions badge says Race over when done; clearer momentum cushion and self-funding notes; rally aria label; midterm Play and Skip use pointerdown so the once-a-second redraw can't swallow clicks; the opening quote shows the speaker's archive photo, or none (`openingQuote`).
- Previous version before campaign69: `backup-campaign68.html`, using `backup-campaign68/` (`builder.js`, `portraits.js`, `expansion.js`) with the current versions of the rest, saves under `drive1600-backup68:`.
- campaign69: setup shows the party on the career step only after the Policies step (`visitedSteps.has(3)` in `portraits.js`); the review step labels every fact (`reviewFacts()` and `reviewBio()` in `builder.js`); the first quick-start candidate is Taylor Brooks (`quickPicks` in `expansion.js`). The quick-start balance test gives each lane the same random draws.
- Previous version before campaign70: `backup-campaign69.html`, using `backup-campaign69/` (`app.js`, `expansion.js`, `stage.js`, `rally.js`, `campaign.js`, `builder.js`) with the current versions of the rest, saves under `drive1600-backup69:`.
- campaign70: HQ alerts share one strip, most urgent first, with the rest folded (`todoStrip()` in `stage.js`), and the mood bar becomes a button once a distance is chosen (`moodChip()`); a turn without a move costs momentum and donations (`quietRules`, `quietTurn()` in `stage.js`); repeat ads fade faster in primaries (`adRepeat()` in `expansion.js`) and primary rallies gain more (`rallyRules.primary`); debate choices describe risk in words and the scorecard still shows the result; Quick Election leads the menu; the character step folds extra looks and family, and `randomCandidate()` in `builder.js` fills every step and opens the review; the launch turn shows its real date; `index.html` draws the menu buttons before `data.js` loads and `app.js` finishes a click made early (`window.bootPick`). Keep that starter menu in step with `mainMenu()`.
- Previous version before campaign73: `backup-campaign72.html`, using `backup-campaign72/` (`app.js`, `campaign.js`) with the current versions of the rest, saves under `drive1600-backup72:`.
- campaign73: historical challenges are off. `historicalOn` in `campaign.js` hides the menu button, medals, the "Rewrite history" honor and the 2008 and 2016 scenarios. The code and any medals already won are kept, and saved challenges still load and finish. Set it to true to bring everything back.
- Previous version before campaign74: `backup-campaign73.html`, using `backup-campaign73/` (`app.js`, `expansion.js`) with the current versions of the rest, saves under `drive1600-backup73:`.
- campaign74: the launch message says how many delegates win the nomination; `coach()` picks advice from what the first state still needs and what you can afford, never from moves left alone; the starter menu in `index.html` has the same layout as `mainMenu()` so nothing moves when the game is ready; phones show one End turn button, stats on one row (two rows under 375px) and a shorter toolbar.
- campaign75 and campaign76 (summary only): party lanes, 32 pollsters and forecasts in `intelligence.js`; county research, census shifts and the autopsy in `research.js`.
- Previous version before campaign77: `backup-campaign76.html`, using `backup-campaign76/` (`app.js`, `expansion.js`, `intelligence.js`, `research.js`) with the current versions of the rest, saves under `drive1600-backup76:`.
- campaign77: the game is designed for desktop first. From 1200px wide, HQ fills the window and `layoutDesk()` in `desktop.js` sizes the map to the height that's left. Every analysis screen is a tab in one full-window War Room: `modal()` looks its title up in `warTabs`, so a new screen needs only a new row there. Use `warCols(left, right)` for two columns. Election night keeps the map on the left and the calls on the right.
- Previous version before campaign78: `backup-campaign77.html`, using `backup-campaign77/` (`app.js`, `expansion.js`, `intelligence.js`, `rally.js`, `research.js`, `season.js`), saves under `drive1600-backup77:`. campaign72, 73 and 76 load pinned copies too. `backup-campaign65.html` to `69` fail when a race starts (`roundTitle`), since before campaign77.
- campaign78: rivals pick lanes with `pickRivalLane()` (`laneRules` in `intelligence.js`): voters nationally and at home, minus crowded lanes. `primaryTest` in `season.js` makes primaries harder without touching the fall. Both need `g.rivals.lanes`, so campaigns already underway keep the old difficulty. Speech topics are in `speechRules` (`research.js`).
- campaign78 balance, share won outright on the first ballot by careful play (state teams, ads, rallies, offices) / by random moves, both parties together, 20–28 runs each: Casual 100/95%, Realistic about 80/50%, Political Junkie 35/20%, Real world 10/5%. The 12 lanes run from 42% to 92% on Realistic (12 runs each). Fall wins for the same players: Casual 75/4%, Realistic 54/0%, Junkie 36/0%, Real world 29/0% (28 runs each).
- Previous version before campaign79: `backup-campaign78.html`, using `backup-campaign78/` (`app.js`, `desktop.js`, `presidency.js`), saves under `drive1600-backup78:`. Older backup pages load its `desktop.js` and `presidency.js`.
- campaign79: `government()` in `presidency.js` fills the window from 1200px wide: decisions and moves in `.ovalMain`, cabinet, Congress and record in `.ovalSide`. Bills, orders, cabinet, Congress, promises and history are tabs in a White House window (`ovalTabs` in `desktop.js`). `roomTab()` decides which windows open in a room, by the screen behind them. No rules or odds changed.
- Previous version before campaign80: `backup-campaign79.html`, using `backup-campaign79/` (`allies.js`, `app.js`, `insider.js`, `launchday.js`, `midterm.js`, `runup.js`), saves under `drive1600-backup79:`.
- campaign80: every screen around the campaign fills the window from 1200px wide: midterm setup and results, party rules, the run-up year (`.runupMain` and `.runupSide`), launch day, state campaigns, the convention (`.convCols`) and the ally pages. The layout is all in the campaign80 block of `style.css`. Narrower windows keep the stacked order. No rules or odds changed.
- Previous version before campaign81: `backup-campaign80.html`, using `backup-campaign80/` (`app.js`, `campaign.js`), saves under `drive1600-backup80:`. Older backup pages load its `campaign.js`.
- campaign81: desktop basics in `basics.js`. Settings (`gameOptions()`) has sound, motion, full screen and the shortcut list; the campaign settings page is now called Campaign rules on the menu. Shortcuts (`shortcuts`) click a button that's on the page, so a new one needs a selector, not a rule. Sounds are made in code (`sounds`). Save files hold one campaign or everything, and `cleanSave()` makes text from other people's files safe: never load a file without it. `desktop-app/` holds the installed app (see its README). No rules or odds changed.
- Previous version before campaign82: `backup-campaign81.html`, using `backup-campaign81/basics.js`, saves under `drive1600-backup81:`.
- campaign82: controllers, in `controller.js`. The highlight moves to the closest control in a direction (`padNearest()`), so new screens work without extra code if they use real buttons, lists and links. After every redraw `padKeep()` finds the same button again. X and Y go through `pressKey()` and the `shortcuts` list. The map moves by state or county (`padMapMove()`). The first press only wakes the highlight, and the mouse or keyboard hides it. Typing and picking a file still need a keyboard or mouse. Drop out in the run-up year works again (`askQuitRunup()`, missing since campaign66). No rules or odds changed.
- Previous version before campaign83: `backup-campaign82.html`, using `backup-campaign82/basics.js`, saves under `drive1600-backup82:`.
- campaign83: music, in `music.js` and `music/`. `musicMood()` picks menu, plan, night or win, and `moods` lists the pieces for each. Settings has separate music and effects volumes (`music` and `volume` in `driveSettings`). Add only pieces whose composition, arrangement and recording are all public domain, with a source link in `pieces`: these are pre-1930 works in their original scoring, recorded by U.S. military bands, downloaded from the Internet Archive pages linked there. Applause was trimmed, loudness evened out, and files saved as 96 kbps MP3.
- Previous version before campaign84: `backup-campaign83.html`, using the files in `backup-campaign83/`, saves under `drive1600-backup83:`.
- campaign84: achievements, in `achievements.js`: 13 new ones (28 in `honors`, 27 shown while historical mode is off), a notice when one is earned (`medalNotice()`, a popover so it sits above open windows) and an Achievements page grouped by part of the game. Limits are in `medalRules`. Checked by simulation: every race achievement can happen, winning campaigns earn "Across the aisle" about 30% of the time, and random play reaches a legacy score of 145 in about 20% of first terms. Never rename a key in `honors`: saves use them, and Steam should use the same ones. Each achievement needs a place in `honorGroups`.
- Previous version before campaign85: `backup-campaign84.html`, using the files in `backup-campaign84/`, saves under `drive1600-backup84:`. Every older backup page uses its `officials.js`, `midterm-data.js` and `midterm.js`.
- campaign85: made-up names, for selling the game. All officeholders in `officials.js`, runners-up in `midterm-data.js` and polling firms in `pollHouses` are fictional. Parties, seats and 2026 margins are still real, so balance is the same. The two senators who became governors are found by seat with `risingSenator()`, not by name. **Never add a real current politician, candidate or polling firm.** Still real, as history or credit: past presidents and past election results, opening quotes, and since campaign86 only people who have died in the photo archive and the career examples in `presidents` (`expansion.js`). Campaigns saved before campaign85 keep the names they started with.
- Previous version before campaign86: `backup-campaign85.html`, using the files in `backup-campaign85/`, saves under `drive1600-backup85:`.
- campaign86: no living politicians in the menu photos or career examples. Fourteen photos were replaced with older ones from the Library of Congress, each marked "No known restrictions on publication". The old image files stay in the folder because backup pages use them; the `filter` list in `desktop-app/package.json` keeps them out of the desktop build, so add any future retired photo there. Past election results still name every nominee.
- Previous version before campaign87: `backup-campaign86.html`, saves under `drive1600-backup86:`. Only `style.css` changed, so it shares the live scripts until the next change pins them.
- campaign87: laptop screens. Between 1600 and 1899 pixels wide the note above the campaign map has its own line, alerts with buttons (`.todo .invitation`) put them on the right from 1200 pixels up, and the closest-race boxes on election night are less cramped. Check layout changes at 1280 × 720, 1280 × 800 (Steam Deck), 1366 × 768, 1440 × 900, 1536 × 864, 1600 × 900 and 1920 × 1080.

- Previous version before campaign88: `backup-campaign87.html` uses frozen copies of `app.js`, `rivals.js`, `desktop.js` and `style.css` with saves under `drive1600-backup87:`. Earlier backups that shared these live files now use the same copies.
- campaign88: full-width desktop stats, Campaign Wire changes since the previous turn, new electoral vote calls and a one-point rapport cost for answering a primary rival. The optional `trailOpen`, `trailPrior` and rival `countered` fields start on first use.
- campaign89: bug fixes. Winning the nomination ends any primary rival's attack ads, so a new running mate is no longer shown attacking you. Debate rivals say "since the primaries" only in the general election.
- campaign90: the opening debate answers mark your own position, and warn when an answer would break a signature issue. No rules or odds changed. Scripted players must answer with `g.platform`, not the first button: that is always the Democratic side, and made Republicans look unable to win a nomination.
- campaign91: election night pacing, in `live()` and `nightRules` (`app.js`). States start counting at their real poll closing times (`closing` in `midterm.js`) and clear winners are projected from the final result, so a call is never wrong. Close states still wait for the count. In simulated nights about 16 states are called by 9 PM and 27 by 10 PM, up from 1 and 4, and 270 usually comes between 11:30 PM and 2:30 AM. Winners and vote totals are the same as before.
- campaign92: the November result fills the screen, win or lose: `finalScreen()` and `raceStory()` in `stage.js`. The deciding state is found by counting the winner’s states from safest to closest until they reach 270, and is left out when nobody reaches 270 or the electoral vote rules are changed. Confetti plays only right after the count, and never with less motion on. Nomination losses keep the small window in `nextChapter()`.
- campaign93: the election night map uses party colors (`nightShade()` in `app.js`), to match the scoreboard and the result screen. Planning maps still show you in teal and your opponent in orange. Also checked, with no change needed: fall money. Scripted players must set the fall budget in `fall.js`, or they end with piles of cash and win far less.
- campaign94: a first campaign opens its menus over four turns (`firststeps.js`): `g.learn` is on while that happens, `toolLevel()` says how much shows, and `stepNews` explains each step. Nothing about rules or odds changes, and anyone who has played before sees every menu. How to play opens with a short guide, and `helpTopics()` folds the rest into topics. This game is for desktop only, so check laptop and desktop sizes, not phones.
- campaign95: gameplay, layout, CSS, and asset polish. `liveShare()` keeps the top national support KPI aligned with the active primary field; completing or skipping the 2027 run-up year shows Early January in HQ instead of April 2027; `saveTrail()` guards and deduplicates `localStorage.trail` writes; `#medalNotice` moves to the bottom when a dialog is open; invalid `font: ... inherit` shorthands, `font-display: swap`, disabled button contrast, modal spacing, and laptop vertical density are fixed; scripts use `defer`, `musicTick` pauses when muted, and oversized archive photos are compressed.
- campaign96: `roots.js` adds a birthplace (state, top five cities or any town), real colleges by name only, and a map of the candidate's life, saved as `g.dossier.life`. None of it changes odds. `returns.js` adds midterm county returns, a rewind bar, House districts and a newspaper front page. Counts are derived from each race's final margin and `g.seed`, so nothing extra is saved and rewinding can't change a result. `g.midterm.seen` marks a night that has been counted once, `fine` the map detail per tab and `paper` the saved front page. `resumeAge()` no longer makes long careers older than 62 unless the player picks a later start (`firstJobAge`). College names are plain text. Never add logos, mascots or school colors.

To run it, start a server in the repository root, then open http://localhost:8000/drive-to-1600/

```bash
python3 -m http.server 8000
```

## Game state

The whole campaign is one global object, `g`. `render()` in `app.js` saves it to `localStorage.trail` and draws the page.

| Field | Meaning |
|---|---|
| `g.p` | Party: 0 Democratic, 1 Republican |
| `g.t` | Turn. `general()` is true from turn 12 |
| `g.cash` | Campaign cash in thousands of dollars |
| `g.m` | Momentum. Each point is worth 0.2 points of support |
| `g.ap` | Actions left this turn |
| `g.platform` | Ten positions: -1 first side, 0 balanced, 1 second side |
| `g.signatures` | Up to three `{ issue, side, broken }` entries |
| `g.launchPlan` | Career, money policies and savings chosen at setup |
| `g.person` | Gender, height, orientation, partner, children and pets. Cosmetic, and missing from older saves |
| `g.primary`, `g.final` | Locked results by state |
| `g.calendar` | 2028 when the campaign uses the real party calendars. Missing from older saves, which keep the classic one |
| `g.season` | Marks campaigns that use the newer party rules |

Players have saved campaigns. A new field must be optional, because older saves will not have it.

## How a vote is worked out

1. `model(s, c)` in `app.js` estimates support in one county. It adds up party lean, momentum, local campaigning, career, money policies, issues and difficulty.
2. `poll(s)` turns the counties into a state result.
3. `tally()` and `allocation()` award delegates. `districtSeats()` in `expansion.js` handles district rules.
4. `advance()` ends the turn.

Support is a share from 0 to 1, so 0.01 is one point.

## Main systems

**Setup.** Page 1 builds a career on a timeline. Page 2 covers money, starting wealth and signature issues. `launchPlan()` collects the career and money choices. `setup()` and nearby code in `app.js` handle the rest.

**Delegate rules.** By default, Democrats split delegates above 15%. Republicans use a 20% threshold, district winners in some states, and winner-take-all in later states if a candidate reaches 50%. `sweepShare()` sets that 50%. See the top of `season.js`.

**Primary calendar.** `calendars2028` in `app.js` holds one schedule per party, with the turns when rivals quit and Republican winner-take-all begins. `setCalendar()` uses it for 2028 and later on the Auto setting. Shuffled, classic, regional and national calendars, and scenarios before 2028, use `classicRounds` or their own order. Every calendar has twelve rounds, because the general election starts on turn 12. Update the dates as states and parties set them.

**Democratic field.** `fieldRules` in `app.js` lets the field thin so someone can reach a majority. From Super Tuesday on, rivals under 60% of the leader's delegates quit. `releaseDelegates()` follows the real party rule: a quitter's statewide delegates (about 35%) are divided again among candidates still running with 15% in that state, and `r.won` stays equal to `r.a[0]`. `rallyBehind()` cuts rivals' support 5% when the player wins the most delegates of a night, matching `rivalSurge()`. None of this applies to Republicans or to winner-take-all and ranked rules. Before `campaign57`, about 99% of Democratic primaries ended contested.

**Personal money.** All in `wealth.js`, stored in `g.wallet`. A 2028 launch costs about $63M, so ordinary savings are tiny next to it. Rich candidates pay by the amount they put in (`ownSupport()`, `ownNews()`, `ownDonors()`), and half of that is forgotten at the nomination. Their money can also buy an ad blitz with no action. Everyone else can bet everything once, which brings in small donors but makes the next run harder if they lose.

**Lanes and quick starts.** `campaignTypes` in `expansion.js` sets each lane’s points, and `laneIssues` in `issues.js` its starting issues. A lane also gains from matching the party’s base (`lean()`), so compare total support, not the listed points. Nominations are very sensitive: 1.5 points of support moves the win rate by about 40 points. A third party-line issue counts for `issueWeight.third` of the usual primary gain, so stacking them isn’t always best. After changing any of this, run all 12 lanes and all four `quickPicks`. Every lane should be winnable, but not equal: hard lanes should pay off in November or suit a certain home state. `laneOdds` in `expansion.js` holds the difficulty shown on the setup cards, taken from those runs, so update it too.

**Fall polls.** `fallPolling()` in `expansion.js` decides which states get free public polls: the 12 usually closest from August 1, 25 from September 1 and all 51 by October 1, with small samples early. It ranks states by their usual party lean, not by the current race, so an early surprise elsewhere stays hidden unless the player buys a poll.

**Primary budget.** All in `spring.js`, stored in `g.spring`. State teams cost cash every turn and build support until their state votes. Contest-day ads are bought one contest day at a time and switch off after it. Neither uses an action, so spare cash is worth having. `runSpring()` pays before the votes are counted, and `endSpring()` softens a bad night for a campaign with a cushion. `springRules.their` is what rival ads cost in every primary, by difficulty. Historical challenges and saves from before `campaign65` have no `g.spring`, so nothing changes for them. After tuning, compare the same candidate with $30M more and less: more money should help, but a poor campaign must still be able to win.

**Primary moves.** In 30 seeded primaries per strategy with the first and third `quickPicks` at Realistic, without the primary budget, always aiming at the biggest states voting next, the share won on the first ballot (Democrat / Republican) went from campaign69 to campaign70 like this: mixed moves 100/93% to 100/93%, ads only 73/50% to 50/43%, rallies only 37/13% to 47/27%, no moves 3/3% to 0/0%. Field offices alone win 73% for the Republican in both. No single move should beat a mix.

**Fall budget.** All in `fall.js`, stored in `g.fall` from the nomination on. Four programs in `fallPrograms` cost cash every fall turn but no actions. `runFall()` pays for them as the turn ends, before the other side's ads land, and cuts whatever you can't afford. `fallRules.their` is the national support the other side's steady spending costs each turn, so sitting on cash hurts. Saves already in the fall before `campaign59` have no `g.fall` and play as before.

**Presidency.** All in `presidency.js`. `g.desk` holds the current term: three turns a year, three moves a turn and political capital as the budget. `deskEvents` is the deck of decisions (all made up; no assassination attempts), and `budgetEvent` comes every fall. `finishSeason()` ends a turn and `endDeskYear()` runs the elections. `billCount()` counts votes member by member from `g.legislators`. Bills need 60 senators, except one budget bill a year or after "End the 60-vote rule". `deskRules` holds the balance numbers. In 222 simulated terms per strategy and party, doing nothing ended near 26% approval, good play near 50%, and good play passed about 4 to 6 laws. `openDesk()` also upgrades saves from before `campaign58` in the middle of a term.

**National mood.** All in `mood.js`. `g.mood` holds the president's approval and the player's stance. `novemberMood()` and `primaryMood()` feed `campaignEffects()`. `persuasion()` shrinks ads and rallies when the mood is against the player. `lateBreak()` moves every state together on Election Day, and polls never show it. `g.presidentParty` carries over between campaigns. Historical challenges and older saves have no `g.mood` and skip all of this.

**Opening midterm.** `launch()` calls `startWithMidterm()`, which sets `g.midterm` and shows `midtermNight()` until `finishMidterm()`. `midterm-data.js` rows line up with the seats in `officials.js`, so change both together. The 2028 real world can use the real results or shift every real margin. Other worlds vote from each state's lean. The result updates `g.offices`, `g.delegateCounts` and `g.mood.approval`. Historical challenges, career starts and older saves skip it.

**House maps.** All in `housemap.js`, chosen on midterm night in the 2028 real world and stored in `g.houseMap`: 0 real, 1 compact, 2 drawn for Democrats, 3 drawn for Republicans. `house-data.js` holds each district's Democratic share of the 2024 presidential vote on every map. `districtShift()` moves a real 2026 margin by how much that district changed, and `districtVote()` handles later House elections. `house-shapes.json` holds the outlines and loads only when someone opens the map. Drawn districts keep the number of the real one they overlap most. Other worlds and older saves have no `g.houseMap` and follow each state's lean.

**Your own midterm race.** `setupOwnRace()` finds the seat for governors, senators and House members from `g.launchPlan`. `runOwnRace()` replaces that seat's race after the rest of the night is decided, so the real results stay real everywhere else. The seat in `g.offices` is marked `you: true`. It goes to a successor when the player becomes president, when it comes up again, or when the next campaign starts.

**Senior staff.** All in `staff.js`. `g.team` holds the press secretary, political director and up to two liaisons. `teamBonus(key)` reads one effect, `teamSupport()` feeds `model()`, and `settle()` calls `payTeam()` after income. The three older hires stay in `g.staff`.

**Running mate.** All in `ticket.js`. `g.vp` holds the shortlist and what you’ve learned, and `g.running` the person you picked. `nominate()` takes a rival’s index or a shortlist key, and `settle()` calls `ticketNews()` for fall news. Governors and senators can be real people, so never invent a scandal for one. Only fictional rivals have hidden problems.

**Focus groups.** All in `focus.js`, using the voter groups from `staff.js`. `g.focus` holds each group’s readings and the messages running. `focusTruth()` is the hidden answer and must never be shown before a message has run for a turn. `messageSupport()` feeds `model()`.

**Rallies.** All in `rally.js`. `rallyInterest()` estimates who wants to come, `rallyResult()` turns a crowd into support and momentum, and `rallyDesk()` shows the range. Results are random, so rallies clear Undo. `rallyNow()` applies the result, both for rallies you hold and for those booked in the weekly plan (`runWeek()`), which also have a forecast for each day. `weekFatigue()` works out what a plan will cost before the turn ends.

**October surprise.** All in `surprise.js`. `strikeSurprise()` runs as each fall turn begins, `surpriseOptions()` lists the responses, and `surpriseSupport()` feeds the November model. Stories are only about the player or a fictional opponent, never a real official. No assassination attempts.

**Media tour.** All in `tour.js`. `g.book` lasts the campaign and `g.tour` clears at the nomination. `tourSupport()` and `tourTurnout()` feed `model()`. A show uses the same once-per-turn slot as a newsroom interview (`g.interview`). Keep every show and host made up.

**Campaign money.** All in `funds.js`, stored in `g.funds`. `fundsNews()` runs after income each turn to collect loan payments, check a published poll and let voters forget. `fundsSupport()` is the national cost of looking out of touch. Payments start the turn you borrow and end by Election Day, and each one you miss costs momentum, so late borrowing isn’t free.

**Murky money.** All in `shady.js`, stored in `g.shady`. `shadyNews()` runs after income each turn: it drops an unanswered offer, checks whether a dirty deal comes out, may catch a fictional rival, and may bring a new offer for the next turn. An offer is dirty or clean from the start, and its answer must stay hidden until `checkShady()`. `shadySupport()` feeds the vote model, and half of a primary scandal lasts into the fall. Everyone in it is made up: never name a real donor, company, country or official. Historical challenges skip it.

**The year before.** All in `runup.js`, stored in `g.runup`. Nine months from April to December, with three moves each, run between the party votes and the first primary. `beginRunup()` starts it, `endRunupMonth()` ends a month and `endRunup()` hands over to launch day or the primaries. Everything it changes lands in the usual places (`g.boost`, `g.field`, `g.m`, rivals’ `power`), plus `g.runup.known`, the name recognition that `runupSupport()` adds until the nomination. Skipping it in April must leave the race exactly as it was. Balance it against skipping: good play should win a little more, and doing nothing should win much less. Events are all made up, and never name a real person.

**Launch day.** All in `launchday.js`. `announceRun()` first gives every campaign a hometown launch at the usual time. `beginLaunch()` opens the page after the midterms and party votes, and `announceNow()` swaps in the player’s choices with `applyLaunch()`. Voter effects end at the nomination. Historical challenges and later campaigns skip it.

**Weekly plan.** `weekRules` and `weekGain()` in `expansion.js` set town halls, canvassing and speeches, and `g.stops` counts repeats. Each activity should be the best choice somewhere, so compare them across states after any change.

**Voter coalitions.** All in `coalition.js`, stored in `g.blocs`. `blocNews()` runs after income each turn. `blocSupport()` and `blocTurnout()` feed `model()`. `coalition-data.js` holds public figures in `data.js` state and county order, and `app.js` copies them into `c.demo`. Never estimate a real community’s size: use a cited source, or leave the group out. The U.S. Religion Census has county figures for denominations, but its terms don’t allow republishing them. `c.demo.worship` is the real weekly worship estimate, and `c.demo.faith` is the same figure on the scale older rules use.

**Rivals.** All in `rivals.js`. `planRivals()` runs at the end of each primary turn and picks every rival’s next move, so the player can see it on Rival watch. `rivalAnswers()` runs before votes are counted. `rivalRules` has one value per difficulty. Older saves and historical challenges have no `g.rivals` and keep the simpler rivals.

**Fatigue.** `fatigueRules`, `fatigueLevel()` and `fatigueDrain()` in `expansion.js`. Two rallies a turn must stay sustainable, and a busy campaign should beat an idle one. Check both after changing rallies or momentum.

**Party insiders.** `finishMidterm()` calls `beginInsider()`, which shows `insiderPage()` until `holdVotes()`. `g.insider.results` holds each winning option. The first option in every list is the standard one, and `real: true` marks votes where it matches the party's real 2028 decision. A new Democratic order goes into `g.contests` with the same twelve dates, and Republicans change `g.sweepTurn`. `cycle()` clears both.

**Congress.** `downBallot()` in `app.js` elects the whole House, the Senate class due that year from `senateClasses`, and the governors due from `governorYears`. `runOddYears()` holds the odd-year races and tracks them in `g.oddYear`. `openSeats` lists real governors who can’t or won’t run again. Update it as they announce. `catchUpCongress()` runs elections the player skipped, such as the midterm after a loss. `g.congressYear` is the last one held, and is missing from older saves.

**Money policies.** `moneyPolicies` in `expansion.js` holds every option and its effects. `moneyEffect(kind)` adds them up.

**Signature issues.** All in `issues.js`:

- A pick that matches the party's usual side gives +0.3 points in primaries and -1 in November. Going against it does the reverse. `issueWeight` holds these numbers.
- Foreign policy and institutions have no party side.
- `issueLean()` moves each county by up to 1 point per pick, using its vote and census figures.
- Picks lead up to three of the five debates.
- `signatureAttack()` runs on turns 4 and 15 and costs 2 momentum. Standing firm costs 1 action and returns 3.
- Reversing a pick sets `broken`, which costs 1.8 points everywhere until the next campaign.

**Rivals, midterms and election desk.** These are in `season.js`.

## Balance

Results came from a simple automated player on the default difficulty, using one sample career (state legislator, House member, then senator). Runs differ by several points, so treat them as rough.

| Signature issues | Nominated | Won the presidency |
|---|---|---|
| None | about 65% | about 65% |
| All with the party | 90% | about 74% |
| Mixed | about 72% | about 71% |
| All against the party | 57% | 57% |

Republicans get 0.5 extra points in primaries through `partyEdge()`. It offsets their delegate rules, which made the nomination harder. In `campaign17` checks without signature issues, Democrats were nominated ~70% of the time and Republicans ~73% of the time on Realistic.

## Automated tests

Run the zero-dependency regression suite from the repository root:

```bash
node drive-to-1600/tests/run.js
```

GitHub Actions (`.github/workflows/trailhead-tests.yml`) runs syntax checks and this suite on pushes and pull requests affecting `drive-to-1600/`.

## Known limits

- The issue leanings in `issueRoots` and the party sides in `democraticSide` are estimates, not polling.
- Positions that are not signature issues still use the older `c.preferences` formulas. Immigration, guns, trade and justice share almost the same map there, because all four depend only on how urban a county is.
- Breaking news in `respond()` treats a signature issue like any other position.
- The Republican primary bonus is a balance adjustment, not a model of real voters.
- Much of the page is built from HTML strings. Names typed by players go through `clean()` first, which strips unusual characters.

## Where a review would help most

1. **Saved campaigns.** Can any older or partly finished save break after an update?
2. **Typed text.** Does every player-entered value go through `clean()` or an equivalent before it reaches HTML?
3. **Delegate maths.** Do state awards always add up to the state's total, including ties and thresholds?
4. **Conventions.** Can any ballot get stuck or pick the wrong winner?
5. **Signature issues.** Is there a way to dodge the cost of reversing, or to gain from attacks for free?
6. **Speed.** `model()` runs for every county, so extra work there adds up.

## Please keep

- Call it **personal money**, and count salary in it.
- Keep choices as cards. Avoid long lists of dropdowns.
- Keep famous people's names and years off the role cards and the player's timeline. They belong only in the optional examples.
- Give every choice a real trade-off, and show the numbers. Debates are the exception: describe the risk before the choice, and show the score after it.
- Check phone, tablet and desktop sizes. The page should never scroll sideways.
- Do not add new real-person photos without a clear licence and a credit.
