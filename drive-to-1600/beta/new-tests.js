test("Turn recap numbers: momentum counts the whole turn, and fall turns count down to Election Day", () => {
  const c = loadGame();
  c.eval("start(0, 0, 0, 15, 0, 0, 1, 1, false, { rules: 0, season: true }); g.t = 11; g.primary = { CA: { v: [9, 0, 0, 0, 0, 0, 0], a: [9999, 0, 0, 0, 0, 0, 0], n: 9, y: 9, q: 1, won: 9999, rows: [] } }; nominate(0, true); g.cash = 400000");
  assert.ok(c.eval("turnNote().startsWith('6 turns to Election Day')"), "Header counts the turns left");
  c.eval("settle(); var m0 = g.turnStartM; g.m = clamp(g.m + 5, -12, 14); var mid = g.m; settle()");
  assert.equal(c.eval("g.lastRecap.mDelta === g.lastRecap.mEnd - m0 || g.lastRecap.mDelta === g.m - m0"), true, "Momentum gained mid-turn counts toward this turn");
  assert.equal(c.eval("g.turnStartM === g.m"), true);
  // Quiet fall turns put the recap on HQ instead of a window.
  c.eval("g.debated = g.t; g.lastRecap.surprise = ''; g.lastRecap.crisis = null; g.recapInline = true");
  assert.ok(c.eval("recapCard().includes('Last turn') && recapCard().includes('Full recap')"));
  assert.equal(c.eval("recapNeedsAnswer({ crisis: { issue: 'x' } })"), true);
});

test("Rival rebuttals and wire stories don't repeat back to back", () => {
  const c = loadGame();
  c.eval("start(0, 0, 0, 15, 0, 0, 1, 1, false, { rules: 0, season: true })");
  const lines = c.eval("var seen = []; for (let t = 0; t < 12; t++) { g.t = t; seen.push(rebuttalLine(0)); } JSON.stringify(seen)");
  const list = JSON.parse(lines);
  assert.ok(list.every((x, i) => i === 0 || x !== list[i - 1]), "No rebuttal twice in a row");
  assert.ok(new Set(list).size >= 3, "Several different rebuttals");
  assert.equal(c.eval("g.t = 3; rebuttalLine(1) === rebuttalLine(1)"), true, "Same line within one debate");
});

test("Answering their ads blunts their steady spending, and online ads win some back", () => {
  const c = loadGame();
  c.eval("start(0, 0, 0, 15, 0, 0, 1, 1, false, { rules: 0, season: true }); g.t = 11; g.primary = { CA: { v: [9, 0, 0, 0, 0, 0, 0], a: [9999, 0, 0, 0, 0, 0, 0], n: 9, y: 9, q: 1, won: 9999, rows: [] } }; nominate(0, true); g.cash = 400000");
  c.eval("var n0 = g.fall.national; runFall(); var plain = g.fall.national - n0; setFall('answer', 3); n0 = g.fall.national; runFall(); var answered = g.fall.national - n0; setFall('answer', 0); setFall('online', 3); n0 = g.fall.national; runFall(); var online = g.fall.national - n0");
  assert.ok(c.eval("Math.abs(plain + theirSpending()) < 1e-9"), "Unanswered, their spending costs the full amount");
  assert.ok(c.eval("answered > plain && answered < 0"), "Answer ads cut the loss");
  assert.ok(c.eval("online > plain"), "Online ads win some back");
});
