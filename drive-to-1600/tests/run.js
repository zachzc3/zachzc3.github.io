#!/usr/bin/env node
"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const scripts = [
  "data.js",
  "cities.js",
  "officials.js",
  "snapshot.js",
  "local-data.js",
  "research.js",
  "intelligence.js",
  "expansion.js",
  "firststeps.js",
  "season.js",
  "issues.js",
  "portraits.js",
  "campaign.js",
  "builder.js",
  "allies.js",
  "roots.js",
  "family.js",
  "stage.js",
  "mood.js",
  "midterm-data.js",
  "house-data.js",
  "housemap.js",
  "midterm.js",
  "returns.js",
  "ownrace.js",
  "staff.js",
  "ticket.js",
  "focus.js",
  "rally.js",
  "surprise.js",
  "tour.js",
  "funds.js",
  "wealth.js",
  "shady.js",
  "launchday.js",
  "runup.js",
  "coalition-data.js",
  "coalition.js",
  "rivals.js",
  "fall.js",
  "spring.js",
  "presidency.js",
  "insider.js",
  "desktop.js",
  "basics.js",
  "controller.js",
  "music.js",
  "achievements.js",
  "app.js",
];

function makeEl(tag = "div") {
  return {
    tagName: tag.toUpperCase(),
    innerHTML: "",
    outerHTML: "",
    textContent: "",
    value: "",
    selectedIndex: 0,
    options: [
      { textContent: "", disabled: false },
      { textContent: "", disabled: false },
    ],
    style: {},
    dataset: {},
    hidden: false,
    open: false,
    className: "",
    classList: {
      _s: new Set(),
      add(...a) {
        a.forEach((x) => this._s.add(x));
      },
      remove(...a) {
        a.forEach((x) => this._s.delete(x));
      },
      toggle(x, v) {
        if (v === undefined) v = !this._s.has(x);
        v ? this._s.add(x) : this._s.delete(x);
      },
      contains(x) {
        return this._s.has(x);
      },
    },
    setAttribute() {},
    getAttribute() {
      return "";
    },
    addEventListener() {},
    querySelector() {
      return makeEl();
    },
    querySelectorAll() {
      return [];
    },
    closest() {
      return null;
    },
    showModal() {
      this.open = true;
    },
    close() {
      this.open = false;
    },
    focus() {},
    scrollIntoView() {},
    getBBox() {
      return { x: 0, y: 0, width: 100, height: 100 };
    },
    getBoundingClientRect() {
      return { left: 0, right: 100, width: 100 };
    },
  };
}

function loadGame(initialTrail = null) {
  const storage = {};
  if (initialTrail !== null) storage.trail = initialTrail;
  const elements = new Map();
  const getEl = (sel) => {
    if (!elements.has(sel)) elements.set(sel, makeEl());
    return elements.get(sel);
  };
  const ctx = {
    console,
    performance,
    Math, structuredClone,
    Date,
    Number,
    String,
    Array,
    Object,
    Map,
    Set,
    JSON,
    Infinity,
    NaN,
    isNaN,
    parseInt,
    parseFloat,
    Error,
    localStorage: storage,
    innerWidth: 1200,
    setTimeout: () => 0,
    clearTimeout: () => {},
    setInterval: () => 0,
    clearInterval: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    document: {
      hidden: false,
      activeElement: null,
      querySelector: getEl,
      querySelectorAll: () => [],
      addEventListener: () => {},
      createElement: (t) => makeEl(t),
    },
    window: {
      scrollTo: () => {},
      confirm: () => true,
      matchMedia: () => ({ matches: true }),
      setInterval: () => 0,
    },
    URL: { createObjectURL: () => "", revokeObjectURL: () => {} },
    Blob: function () {},
  };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  for (const file of scripts) {
    const src = fs.readFileSync(path.join(root, file), "utf8");
    vm.runInContext(src, ctx, { filename: file });
  }
  ctx.eval = (code) => vm.runInContext(code, ctx);
  return ctx;
}

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log("PASS", name);
  } catch (err) {
    console.error("FAIL", name);
    console.error(err);
    process.exitCode = 1;
  }
}

test("index.html cache-busting versions all match", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const matches = [...html.matchAll(/\?v=(campaign\d+)/g)].map((m) => m[1]);
  assert.equal(matches.length, 47, "Expected 47 versioned assets in index.html");
  assert.equal(new Set(matches).size, 1, "All ?v=campaignNN tags must match: " + matches.join(", "));
});

test("Campaign Wire prioritizes crises and records each response once", () => {
  const c = loadGame();
  c.eval("start(0,0,0,15,0,0,1,1,false); g.crisis=10; g.platform[5]=-1; g.m=0");
  assert.ok(c.eval("toolbar().includes(shocks[10][0])"));
  c.eval("respond(0); respond(1)");
  assert.equal(c.eval("g.m"), 2);
  assert.equal(c.eval("g.crisis"), null);
  assert.ok(c.eval("toolbar().includes(shocks[10][2])"));
});

test("Retail and firebrand tactics target different state sizes", () => {
  const c = loadGame();
  c.eval("start(0,0,0,15,0,0,1,1,false)");
  for (const [character, target] of [["Retail campaigner", "NH"], ["Firebrand", "CA"]]) {
    c.eval(`Object.assign(g.people[0], {character:"${character}", home:"IA", trust:100, warChest:scaleCash(900)});
      trailReport(g.people[0], ["NH","CA"])`);
    assert.equal(c.eval("g.people[0].target"), target);
  }
});

test("Every archive photo appears once with portraits separated", () => {
  const c = loadGame();
  for (let n = 0; n < 50; n++) {
    assert.ok(c.eval(`(() => {
      const reel = newReel();
      return reel.length === catalog.length && reel.length >= 38 &&
        new Set(reel.map(a => a[0])).size === reel.length &&
        reel.every((a,i) => !portraits.includes(a) || !portraits.includes(reel[i-1]));
    })()`));
  }
});

test("All ten historical challenges launch, preserve choices and prevent repeat bonuses", () => {
  const c=loadGame();
  for (let i=0;i<10;i++) {
    c.eval(`challengeStart(${i},${i%2}); eraDecision(true); eraDecision(false)`);
    assert.equal(c.eval("g.t"),12);
    assert.equal(c.eval("g.ap"),3);
    assert.equal(c.eval("g.boost[g.scenario.code]"),0.035);
    assert.ok(c.eval("challengeBar().includes(g.scenario.title)"));
  }
  const restored=loadGame(c.eval("localStorage.trail"));
  assert.ok(restored.eval("g.scenario.choice"));
  assert.equal(restored.eval("g.year"),2024);
});

test("Closing statements, nomination benefits and allies respect campaign limits", () => {
  const c=loadGame();
  c.eval("start();g.t=1;g.fatigue=2;answerDebate(1);closingDesk(2);debate(1,2,2)");
  assert.equal(c.eval("g.debateLog.length"),1);
  assert.ok(c.eval("g.debateLog[0].includes('Yield the last word')"));
  c.eval(`g.t=11;g.convention=true;g.floorPlan=1;
    g.primary={CA:{a:[3200,566,0,0,0,0,0],v:[3200,566,0,0,0,0,0],n:3766,y:3200,q:0.85,won:3200,rows:[]}};
    g.cash=500;nominate(0)`);
  assert.equal(c.eval("g.cash"), c.eval("500 + scaleCash(20000) + scaleCash(2500)"));
  assert.ok(c.eval("g.medals.nominee"));
  c.eval("g.people[0].relation=3;g.ap=4;sendAlly(0);sendAlly(0)");
  assert.equal(c.eval("g.ap"),3);
  assert.ok(c.eval("g.medals.coalition"));
  c.eval("cycle()");
  assert.equal(c.eval("g.floorPlan"),null);
  assert.ok(c.eval("g.medals.nominee"));
});

test("Live returns do not change votes and the library saves a certified challenge", () => {
  const c=loadGame();
  c.eval("challengeStart(4,1);beginNight();g.night=10;render()");
  assert.ok(c.eval('document.querySelector("main").innerHTML.includes("Live returns")'));
  const before=c.eval("sum(states,s=>g.final[s.code].n)");
  c.eval("g.night=20;render();certify();careerLibrary()");
  assert.equal(c.eval("sum(states,s=>g.final[s.code].n)"),before);
  assert.equal(c.eval("g.library.length"),1);
  assert.ok(c.eval("g.library[0].challenge.includes('independent surge')"));
});

test("career ages, appearance and retiring opponents persist across elections", () => {
  const c = loadGame();
  c.eval(`
    start(0,0,0,15,0,0,1,1,false,{age:35,firstAge:22,look:[1,2,3,0,1]});
    g.stage=1;
  `);
  assert.equal(c.eval("currentAge()"),22);
  assert.equal(c.eval("g.stage=2;currentAge()"),31);
  c.eval("g.stage=0; g.people[0].age=75; g.people[1].age=45");
  const old = c.eval("g.people[0].name");
  c.eval("cycle()");
  assert.notEqual(c.eval("g.people[0].name"),old);
  assert.equal(c.eval("g.people[1].age"),49);
  assert.equal(c.eval("currentAge()"),39);
  assert.equal(c.eval("g.look.join()"),"1,2,3,0,1");
});

test("save recovery handles malformed JSON, partial saves, and legacy 6-element settings", () => {
  // Malformed JSON
  const c1 = loadGame("{not valid json");
  assert.ok(c1.eval("saveWarning").includes("trailRecovery"));
  assert.equal(c1.localStorage.trailRecovery, "{not valid json");

  // Minimal legacy save without people
  const c2 = loadGame(JSON.stringify({ p: 0, cash: 3200 }));
  assert.equal(c2.eval("saveWarning"), "");
  assert.ok(c2.eval("poll(states[0]).n > 0"));

  // Legacy 6-element settings on cycle 2 (previously produced NaN everywhere)
  const c3 = loadGame(
    JSON.stringify({
      p: 0,
      people: [{}, {}, {}, {}, {}, {}],
      settings: [1, 1, 1, 1, 1, 1],
      year: 2032,
      startYear: 2028,
      t: 0,
      cash: 3200,
    }),
  );
  assert.equal(c3.eval("g.settings.length"), 8);
  assert.ok(c3.eval("Number.isFinite(poll(states[0]).n) && !Number.isNaN(poll(states[0]).q)"));

  // Invalid people length rejected cleanly to recovery
  const c4 = loadGame(JSON.stringify({ p: 0, people: [{}] }));
  assert.ok(c4.eval("saveWarning").includes("trailRecovery"));

  // Out-of-bounds money policy indices repaired cleanly
  const c5 = loadGame(
    JSON.stringify({
      p: 1,
      people: [{}, {}, {}, {}, {}, {}],
      launchPlan: { money: [9, -1, 99, 1, 42] },
    }),
  );
  assert.ok(c5.eval("Number.isFinite(poll(states[0]).q)"));

  // Missing/invalid challenge defaults to Realistic (2)
  const c6 = loadGame(
    JSON.stringify({ p: 0, people: [{}, {}, {}, {}, {}, {}], challenge: 99 }),
  );
  assert.equal(c6.eval("g.challenge"), 2);
});

test("Independent candidate (role 3) launches, resumes, polls, and certifies cleanly", () => {
  const c = loadGame();
  c.eval(`
    start(0, 0, 0, 15, 0, 0, 1, 1, false, {
      role: 3,
      third: 2,
      launchPlan: {
        resume: 0,
        career: [[0, 4, 2024]],
        place: 15,
        county: 0,
        timing: 1,
        money: [1, 1, 1, 1, 0],
        savings: 170,
      },
    });
    resumeRun();
    beginNight();
    g.night = 20;
    certify();
  `);
  assert.equal(c.eval("g.third"), 2, "Independent must preserve Ranked Choice (third=2)");
  assert.equal(c.eval("names()[2]"), "Democratic nominee", "Second major-party candidate must not be mislabeled Taylor Park");
  assert.equal(c.eval("Object.keys(g.final).length"), 51);
});

test("delegate allocation invariants across 51,000+ cases, threshold ties, and RCV ties", () => {
  const c = loadGame();
  const checked = c.eval(`(() => {
    let totalCases = 0;
    const patterns = [
      [500, 500, 0, 0, 0, 0, 0],
      [190, 190, 160, 160, 150, 150, 0],
      [145, 145, 142, 142, 142, 142, 142],
      [510, 490, 0, 0, 0, 0, 0],
      [333, 333, 334, 0, 0, 0, 0],
      [260, 0, 240, 60, 0, 0, 0],
      [100, 100, 100, 100, 100, 100, 100],
      [600, 200, 100, 50, 30, 15, 5],
      [250, 250, 250, 250, 0, 0, 0],
      [1, 0, 0, 0, 0, 0, 0],
    ];
    for (const party of [0, 1]) {
      for (const rules of [0, 1, 2, 3, 4]) {
        start(party, 0, 0, 15, 0, 0, 1, 1, false, { rules, season: true });
        for (const s of states) {
          for (let seedStep = 0; seedStep < 10; seedStep++) {
            g.seed = seedStep * 37.5 + 1.25;
            for (const v of patterns) {
              const order = rules === 3 ? [] : null;
              const a = allocation(s, v, order);
              const total = a.reduce((x, y) => x + y, 0);
              if (total !== s.del)
                throw new Error("Sum mismatch: " + s.code + " p=" + party + " r=" + rules + " got " + total + " expected " + s.del);
              if (a.some(x => x < 0 || !Number.isInteger(x)))
                throw new Error("Invalid delegate count in " + s.code);
              if (rules === 3) {
                const res = { v, a, n: v.reduce((x, y) => x + y, 0), order };
                if (primaryWinner(res) !== order[0])
                  throw new Error("RCV winner/order mismatch in " + s.code + ": winner=" + primaryWinner(res) + " order=" + JSON.stringify(order));
              }
              totalCases++;
            }
          }
        }
      }
    }
    // Verify below-threshold ties share delegates fairly (never [all, 0, ...])
    start(1, 0, 0, 15, 0, 0, 1, 1, false, { rules: 0, season: true });
    const ia = states[codes.indexOf("IA")];
    const repTie = allocation(ia, [190, 190, 160, 160, 150, 150, 0]);
    if (repTie[0] === ia.del || repTie[1] === 0)
      throw new Error("Rep 20% below-threshold tie biased to player: " + JSON.stringify(repTie));
    start(0, 0, 0, 15, 0, 0, 1, 1, false, { rules: 0, season: true });
    const demTie = allocation(ia, [145, 145, 142, 142, 142, 142, 142]);
    if (demTie[0] === ia.del || demTie[1] === 0)
      throw new Error("Dem 15% below-threshold tie biased to player: " + JSON.stringify(demTie));
    if (primaryWinner({ v: [500, 500, 0, 0, 0, 0, 0], a: [24, 24, 0, 0, 0, 0, 0] }) !== -1)
      throw new Error("Dem exact tie must return -1 from primaryWinner");
    return totalCases;
  })()`);
  assert.ok(checked >= 51000, "Expected >= 51,000 allocation cases, ran " + checked);
});

test("Democratic rivals who quit give up statewide delegates, and Republicans keep theirs", () => {
  const c = loadGame();
  const run = (party, rules) => c.eval(`(() => {
    start(${party}, 0, 0, 15, 0, 0, 1, 1, false, { rules: ${rules}, season: true });
    g.people.forEach((p, i) => (p.active = i < 2));
    g.primary = { CA: { v: [400, 300, 100, 200, 0, 0, 0], a: [40, 30, 0, 30, 0, 0, 0], n: 1000, y: 400, q: 0.4, won: 40, rows: [] } };
    const gains = releaseDelegates(2), r = g.primary.CA;
    return { gains, a: r.a, won: r.won, total: sum(r.a, (x) => x) };
  })()`);
  const d = run(0, 0);
  assert.equal(d.a[3], 20, "keeps district delegates");
  assert.equal(d.total, 100);
  assert.equal(d.won, d.a[0]);
  assert.ok(d.gains[0] > d.gains[1] && d.gains[1] > 0 && d.gains[2] === 0, "only candidates at 15% gain");
  assert.equal(d.gains[0] + d.gains[1], 10);
  for (const [party, rules] of [[1, 0], [0, 2], [0, 3]]) assert.equal(run(party, rules).a[3], 30);
});

test("Democratic rivals far behind quit from Super Tuesday on", () => {
  const c = loadGame();
  const res = c.eval(`(() => {
    const out = [];
    for (let k = 0; k < 4; k++) {
      start(0, 0, 0, 15, 0, 0, 1, 1, false, { rules: 0, season: true });
      while (g.t < 12 && !g.convention) {
        const t = g.t;
        settle();
        if (t < calendarPlan().superTurn) continue;
        const a = totals(), top = Math.max(...a), left = g.people.filter((p) => p.active);
        out.push({
          left: left.length,
          behind: g.people.filter((p, i) => p.active && a[i + 1] < top * fieldRules.behind).length,
          kept: sum(a, (x) => x) === sum(Object.keys(g.primary), (code) => states[codes.indexOf(code)].del),
          score: score() === a[0],
        });
      }
    }
    return out;
  })()`);
  assert.ok(res.length >= 4);
  for (const x of res) assert.ok((x.left === 1 || !x.behind) && x.left >= 1 && x.kept && x.score, JSON.stringify(x));
});

test("winning the night weakens Democratic rivals only", () => {
  const c = loadGame();
  const cut = (party, won) => c.eval(`(() => {
    start(${party}, 0, 0, 15, 0, 0, 1, 1, false, { rules: 0, season: true });
    const p = g.people[0], before = p.power;
    rallyBehind([0, 0, 0, 0, 0, 0, 0], ${won});
    return +(p.power / before).toFixed(4);
  })()`);
  assert.equal(cut(0, "[9, 5, 0, 0, 0, 0, 0]"), 0.95);
  assert.equal(cut(0, "[5, 9, 0, 0, 0, 0, 0]"), 1);
  assert.equal(cut(0, "[0, 0, 0, 0, 0, 0, 0]"), 1);
  assert.equal(cut(1, "[9, 5, 0, 0, 0, 0, 0]"), 1);
});

test("Fall polls start in the usual battlegrounds and reach every state by October", () => {
  const c = loadGame();
  c.eval("start(0, 0, 0, 15, 0, 0, 1, 1, false, { rules: 0, season: true }); g.firstReleases = true; g.t = 12; var seen = (t) => ((g.t = t), states.filter((s) => !surveyEstimate(s).missing).map((s) => s.code)); var size = (code) => surveyWave(states[codes.indexOf(code)]).reports[0].n");
  const first = c.eval("seen(12).join(' ')").split(" ");
  assert.equal(first.length, 12);
  for (const code of ["PA", "WI", "MI", "GA", "AZ", "NV"]) assert.ok(first.includes(code), code + " is a usual battleground");
  assert.ok(!first.includes("CA") && !first.includes("WY"));
  const early = c.eval("size('PA')");
  assert.equal(c.eval("seen(13).length + ' ' + seen(14).length + ' ' + seen(15).length + ' ' + seen(16).length + ' ' + seen(17).length"), "12 25 25 51 51");
  assert.ok(early < 600 && c.eval("size('PA')") >= 720, "Early samples are smaller");
  c.eval("layer = 1; g.t = 12");
  // Unpolled states follow their usual lean, so a close national race doesn't hand every one of them to you.
  assert.ok(c.eval("surveyEstimate(states[codes.indexOf('WY')]).q < 0.4 && surveyEstimate(states[codes.indexOf('MA')]).q > 0.5"));
  c.eval("g.t = 17");
  assert.ok(c.eval("surveyWave(states[codes.indexOf('PA')]).reports.length === 3 && [12, 14, 16].every((t) => ((g.t = t), surveyControls().includes('Simulated polls')))"));
});

test("Personal money buys something real, and costs more the more you put in", () => {
  const c = loadGame(), plain = (x) => JSON.parse(JSON.stringify(x));
  c.eval(`var mine = (savings, own = 0) => { start(0, 0, 0, 15, 0, 0, 1, 1, false, { rules: 0, season: true, launchPlan: { resume: 0, place: 15, county: 0, timing: 1, money: [1, 1, own, 1, 0], savings, account: { label: "Salary saver", assets: 0, home: 80, debt: 0 } } }); if (!g.wallet) announceRun(); g.midterm = null; g.convention = false; g.opening = false; g.firstReleases = true; g.t = 1; g.ap = 4; dialog.close(); }`);
  // Launch money leaves your savings, and a modest sum costs you nothing.
  c.eval("mine(170, 2)");
  assert.deepEqual(plain(c.eval("({ left: g.wallet.left, home: g.wallet.home, put: g.wallet.put })")), { left: 0, home: 80, put: 170 });
  assert.ok(c.eval("ownSupport() > -0.0001 && ownNews() < 0.001 && ownDonors() > 0.999"));
  // A fortune does cost you, up to a limit.
  c.eval("mine(90000, 0); var before = g.cash, gift = fundraiseAmount(); putIn(1)");
  assert.equal(c.eval("g.cash - before"), 90000);
  assert.equal(c.eval("g.wallet.left"), 0);
  assert.ok(c.eval("ownSupport() < -0.002 && ownNews() > 0.05 && fundraiseAmount() < gift && buysElection()"));
  assert.equal(c.eval("putIn(1); g.cash - before"), 90000, "You can't put in the same money twice");
  // The nomination settles half of it.
  assert.ok(c.eval("var worst = ownSupport(); forgetHalf(); ownSupport() > worst"));
  // An ad blitz uses your money, not the campaign's, and runs once a turn without an action.
  c.eval("mine(90000, 0); var cash1 = g.cash, moves1 = g.ap, there = blitzStates().map((s) => s.code), lift = g.boost[there[0]] || 0; ownBlitz(); ownBlitz()");
  assert.equal(c.eval("g.wallet.put"), c.eval("blitzPrice()"));
  assert.equal(c.eval("g.cash === cash1 && g.ap === moves1 && g.boost[there[0]] > lift && there.length <= 4"), true);
  assert.equal(c.eval("canBet()"), false, "A rich candidate risks nothing by betting");
  // Betting everything costs an action, happens once, and hurts the next run if you lose.
  c.eval("mine(170, 0); var cash2 = g.cash, m2 = g.m; betEverything(); betEverything()");
  assert.equal(c.eval("g.cash - cash2"), c.eval("250 + betRaise()"));
  assert.deepEqual(plain(c.eval("[g.m - m2, g.ap, g.wallet.left, g.wallet.home]")), [3, 3, 0, 0]);
  assert.ok(c.eval("ownMoneyPart().includes('bet everything on this race')") && c.eval("betResult().startsWith('You lose')"));
  c.eval("g.done = true; cycle()");
  assert.equal(c.eval("g.cash"), c.eval("scaleCash(4200) - scaleCash(600)"));
  assert.deepEqual(plain(c.eval("[g.m, g.wallet.left, g.wallet.put, !!g.wallet.bet]")), [-2, 150, 0, false]);
  // Older saves have no wallet and pay nothing until they use one.
  c.eval("mine(90000, 2); delete g.wallet");
  assert.ok(c.eval("ownSupport() === 0 || Object.is(ownSupport(), -0)") && c.eval("ownNews() === 0 && ownDonors() === 1"));
  c.eval("fundsDesk()");
  assert.equal(c.eval("g.wallet.left + g.wallet.put"), 0);
});

test("The year before the primaries runs month by month, and skipping it changes nothing", () => {
  const c = loadGame(), real = Math.random;
  try {
    c.eval(`var year = (cfg = {}) => { start(0, 0, 0, 15, 0, 0, 1, 1, false, { rules: 0, season: true, launchPlan: { resume: 0, place: 15, county: 0, timing: 1, money: [1, 1, 0, 1, 0], savings: 170 }, ...cfg }); g.midterm = { done: true }; g.opening = true; beginRunup(); }; var calm = () => { g.runup.event = null; }; var luck1 = (n) => { Math.random = n == null ? __real : () => n; }; var __real = Math.random;`);
    c.eval("year()");
    assert.ok(c.eval("runupOpen() && g.ap === 3 && !runupIn() && Object.keys(g.runup.maybe).length === 3"));
    // Stories: each effect uses known keys, and there is always a free way out.
    assert.ok(c.eval("runupEvents.length >= 10 && runupEvents.every((x) => x.options.length >= 2 && x.options.every((o) => (o.odds == null) === (o.lose === undefined) && [o.win, o.lose || {}].every((e) => Object.keys(e).every((k) => ['m', 'donors', 'cash', 'first', 'leader', 'tired', 'known'].includes(k)))) && x.options.some((o) => !(o.win.cash < 0) && !(o.lose?.cash < 0)))"));
    // The month waits for an answer.
    assert.equal(c.eval("endRunupMonth(); g.runup.month"), 0);
    c.eval("calm(); var home0 = g.boost.IA || 0, ca = runupStates()[0].code, b0 = g.boost[ca] || 0; moveRunup('visit', ca); var b1 = g.boost[ca]; moveRunup('visit', ca); var b2 = g.boost[ca]");
    assert.ok(c.eval("g.ap === 1 && b1 > b0 && b2 - b1 < b1 - b0 && g.fatigue === 2"), "A second visit gains less");
    assert.equal(c.eval("moveRunup('office', ca); g.ap"), 1, "Offices wait until you announce");
    c.eval("moveRunup('calls'); moveRunup('calls')");
    assert.equal(c.eval("g.ap"), 0);
    // Debates only count once you've announced.
    c.eval("var m0; endRunupMonth(); calm(); endRunupMonth(); calm(); g.runup.donors = 5; endRunupMonth()");
    assert.deepEqual([c.eval("g.runup.month"), c.eval("g.runup.missed")], [3, 0]);
    // Announcing uses the month as the timing, and can be put off.
    c.eval("calm(); launchRunup()");
    assert.ok(c.eval("launchOpen() && g.launchDay.timing === 1 && launchDate(1) === 'July ' + (g.year - 1)"));
    c.eval("pickLaunch('timing', 0)");
    assert.equal(c.eval("g.launchDay.timing"), 1);
    c.eval("cancelRunupLaunch(); launchRunup(); announceNow()");
    assert.ok(c.eval("runupIn() && runupOpen() && g.opening"));
    // Missing a debate costs you, and making one gives a choice.
    c.eval("endRunupMonth(); calm(); g.runup.donors = 0; endRunupMonth()");
    assert.deepEqual([c.eval("g.runup.month"), c.eval("g.runup.missed")], [5, 1]);
    c.eval("calm(); endRunupMonth(); calm(); g.runup.donors = 999; var k0 = g.runup.known; g.people.forEach((p) => (p.power *= 0.5)); endRunupMonth()");
    assert.ok(c.eval("g.runup.stage && g.runup.month === 6"));
    c.eval("luck1(0); stageRunup(0); luck1()");
    assert.ok(c.eval("!g.runup.stage && g.runup.month === 7 && g.runup.known > k0 && runupSupport() === g.runup.known / 100"));
    // Talking a rival out takes them off the ballot, twice at most.
    c.eval("year(); calm(); g.ap = 9; luck1(0); Object.keys(g.runup.maybe).map(Number).forEach((i) => moveRunup('talk', i)); luck1()");
    assert.equal(c.eval("g.people.filter((p) => p.active).length"), 3);
    // An unfinished year ends on launch day, then the primaries start as usual.
    c.eval("for (var i = 0; i < 9; i++) { calm(); endRunupMonth(); }");
    assert.ok(c.eval("!runupOpen() && launchOpen() && g.launchDay.timing === 2 && g.ap === 4"));
    c.eval("announceNow()");
    assert.ok(c.eval("!launchOpen() && g.t === 0 && g.m <= 14"));
    // Skipping in April leaves the race untouched and offers every launch time.
    c.eval("year(); var was = JSON.stringify([g.cash, g.m, g.boost, g.people.map((p) => p.power)]); skipRunup()");
    assert.ok(c.eval("launchOpen() && was === JSON.stringify([g.cash, g.m, g.boost, g.people.map((p) => p.power)]) && runupSupport() === 0"));
    c.eval("pickLaunch('timing', 0)");
    assert.equal(c.eval("g.launchDay.timing"), 0);
    // Dropping out ends the campaign, and a comeback starts clean.
    c.eval("year(); launchRunup(); announceNow(); quitRunup()");
    assert.ok(c.eval("g.done && !g.won && !runupOpen()"));
    c.eval("cycle()");
    assert.ok(c.eval("!g.runup && !g.done && g.t === 0"));
    // Older saves and historical challenges never see it.
    c.eval("year({ scenario: { year: 2008 } })");
    assert.ok(c.eval("!g.runup"));
  } finally {
    c.eval("Math.random = __real");
    Math.random = real;
  }
});

test("Quick-start candidates begin close together, and a third party-line issue adds less", () => {
  const c = loadGame();
  // Set-up as the form would build it, on the same map and with the same rivals.
  // Every lane gets the same random draws, so the gap measures the lane, not the luck of the rival roll.
  c.eval(`var laneSeed = 12345, seeded = (n) => () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };`);
  c.eval(`var lane = (party, a, signatures) => { const real = Math.random; Math.random = seeded(laneSeed); try { return laneRun(party, a, signatures); } finally { Math.random = real; } }`);
  c.eval(`var laneRun = (party, a, signatures) => { start(party, 0, 0, 15, 0, 0, 1, campaignTypes[party][a][1], false, { archetype: a, signatures: signatures || laneIssues[party][a].map(([issue, side]) => ({ issue, side })), platform: issues.map((_, i) => (signatures || laneIssues[party][a].map(([issue, side]) => ({ issue, side }))).find((x) => x.issue === i)?.side || 0) }); return runupPolls()[0]; }`);
  const [mainD, prog, mainR, cons] = [[0, 1], [0, 2], [1, 1], [1, 2]].map(([p, a]) => c.eval(`lane(${p}, ${a})`));
  assert.ok(Math.abs(prog - mainD) < 0.015, `Progressive ${prog} is close to Mainstream ${mainD}`);
  assert.ok(Math.abs(cons - mainR) < 0.03, `Conservative ${cons} is close to Mainstream ${mainR}`);
  // The third pick on the party line is worth less, whichever issue it is. The fall cost stays the same.
  c.eval("var trio = [1, 5, 0].map((issue) => ({ issue, side: -1 }))");
  const worth = (i, fall) => c.eval(`issueBase(trio[${i}], ${fall}, 0, trio)`);
  assert.equal(worth(0, false), worth(1, false));
  assert.ok(worth(2, false) > 0 && worth(2, false) < worth(0, false) / 2);
  assert.equal(worth(2, true), worth(0, true));
  // Taking the other side of an issue still costs the full amount.
  assert.equal(c.eval("issueBase({ issue: 2, side: 1 }, false, 0, [...trio, { issue: 2, side: 1 }])"), c.eval("-issueWeight.primary"));
});

test("Every party lane is competitive, and the setup cards describe all of them", () => {
  const c = loadGame();
  c.eval(`var laneRun = (party, a) => { const signatures = laneIssues[party][a].map(([issue, side]) => ({ issue, side })); start(party, 0, 0, 15, 0, 0, 1, campaignTypes[party][a][1], false, { archetype: a, signatures, platform: issues.map((_, i) => signatures.find((x) => x.issue === i)?.side || 0) }); return runupPolls()[0]; }`);
  for (const party of [0, 1]) {
    assert.equal(c.eval(`[laneOdds, laneNotes, laneIssues].every((x) => x[${party}].length === campaignTypes[${party}].length)`), true);
    const polls = [0, 1, 2, 3, 4, 5].map((a) => c.eval(`laneRun(${party}, ${a})`));
    assert.ok(Math.max(...polls) - Math.min(...polls) < 0.04, `Party ${party} lanes start close together: ${polls}`);
  }
  // The hardest Democratic lane pays off in November.
  assert.ok(c.eval("campaignTypes[0][5][3] > campaignTypes[0][1][3] && laneOdds[0][5][0] === 0 && laneOdds[0][5][1] === 2"));
  // Cards for both parties: six each, the current lane marked, with its difficulty shown.
  const d = loadGame();
  for (const party of [0, 1]) {
    d.eval(`document.querySelector("#party").selectedIndex = ${party}; document.querySelector("#ideology").selectedIndex = 5; laneCards()`);
    const html = d.eval('document.querySelector("#laneCards").innerHTML');
    assert.equal(html.match(/data-lane=/g).length, 6);
    assert.equal(html.match(/aria-pressed=true/g).length, 1);
    assert.match(html, /data-lane=5 aria-pressed=true/);
    assert.equal(html.match(/Primaries: (hard|medium|easier)/g).length, 6);
    assert.equal(html.match(/November: (weak|average|strong)/g).length, 6);
  }
});

test("The primary budget turns cash into support without actions, and never breaks older saves", () => {
  const c = loadGame();
  c.eval("render = () => {}; modal = () => {}; start(0, 0, 0, 15, 0, 0, 1, 1, false, { seed: 77 }); g.firstReleases = true; startSpring(); g.cash = 90000; g.ap = 4; var first = contestCodes()[0], later = springStates().find((x) => x.t > g.t).code;");
  const bare = c.eval("springSupport(first)");
  assert.ok(bare < 0, "Rival ads cost support");
  c.eval("toggleTeam(first); toggleTeam(later); setContestAds(3)");
  assert.ok(c.eval("springSupport(first)") > bare);
  assert.equal(c.eval("springSupport(later)"), bare, "Ads only run where people vote");
  c.eval("var bill = springCost(), had = g.cash; runSpring()");
  assert.equal(c.eval("had - g.cash"), c.eval("bill"));
  assert.equal(c.eval("g.ap"), 4);
  assert.equal(c.eval("g.spring.teams[later]"), c.eval("springRules.team.gain[0]"));
  // Each turn adds less, up to a limit.
  c.eval("var gains = []; for (let k = 0, built = 0; k < 6; k++) { const add = teamGain(built); gains.push(add); built += add; }");
  assert.deepEqual([...c.eval("gains.map((x) => Math.round(x * 10) / 10)")], [...c.eval("[...springRules.team.gain, 0, 0]")]);
  // A cushion gives back half of a bad night. Ads switch off for the next contest day.
  c.eval("g.cash = cushionSize(); g.m = 0; endSpring(6)");
  assert.equal(c.eval("g.m + ' ' + g.spring.ads"), "3 0");
  c.eval("g.cash = cushionSize() - 1; g.m = 0; endSpring(6)");
  assert.equal(c.eval("g.m"), 0);
  // A broke campaign lays off its teams, and never goes below zero.
  c.eval("g.cash = 0; g.m = 5; runSpring()");
  assert.equal(c.eval("g.cash + ' ' + g.m + ' ' + teamCodes().length"), "0 3 0");
  // You can't commit money you don't have.
  c.eval("toggleTeam(first); setContestAds(1)");
  assert.equal(c.eval("teamCodes().length + g.spring.ads"), 0);
  // The button that picks for you never overspends.
  c.eval("g.cash = 60000; suggestSpring()");
  assert.ok(c.eval("springCost() > 0 && springCost() <= g.cash * 0.45"));
  // Older saves and the fall.
  c.eval("var kept = g.spring; delete g.spring");
  assert.equal(c.eval("springSupport(first) + springCost() + runSpring() + endSpring(6) + springAlert() + springOpen()"), "0false");
  c.eval("g.spring = kept; g.convention = false; g.t = 12");
  assert.equal(c.eval("springSupport(first) + ' ' + springOpen()"), "0 false");
});

test("The fall budget costs money but no actions, and stops when you run out", () => {
  const c = loadGame();
  c.eval("start(0, 0, 0, 15, 0, 0, 1, 1, false, { rules: 0, season: true }); g.t = 11; g.primary = { CA: { v: [9, 0, 0, 0, 0, 0, 0], a: [9999, 0, 0, 0, 0, 0, 0], n: 9, y: 9, q: 1, won: 9999, rows: [] } }");
  assert.equal(c.eval("fallOpen() + ' ' + fallAlert()"), "false ", "Closed during the primaries");
  c.eval("nominate(0, true)");
  assert.ok(c.eval("general() && fallOpen() && fallAlert().includes('Set your budget')"));
  assert.equal(c.eval("fallCost() + ' ' + fallShield()"), "0 1");
  c.eval("var ap = g.ap; for (const key in fallPrograms) setFall(key, 1); setFall('air', 9); setFall('nope', 1)");
  assert.equal(c.eval("g.ap - ap"), 0);
  assert.equal(c.eval("fallAlert()"), "");
  assert.equal(c.eval("fallLevel('air')"), 1);
  // Levels always cost more and do more.
  assert.ok(c.eval("Object.keys(fallPrograms).every((k) => fallPrice(k, 1) < fallPrice(k, 2) && fallPrice(k, 2) < fallPrice(k, 3))"));
  c.eval("var cash = g.cash, price = fallCost(), near = closestStates(3).map((s) => s.code), boost = near.map((k) => g.boost[k] || 0), line = runFall()");
  assert.equal(c.eval("cash - g.cash - price"), 0);
  assert.ok(c.eval("near.every((k, i) => (g.boost[k] || 0) > boost[i] && line.includes(k)) && Object.keys(g.fall.votes).length === 10"));
  assert.ok(c.eval("fallShield() < 1 && opponentBlitz(0) < rivalRules.blitz[0]"));
  // With nothing in the bank everything stops, and cash never goes below zero.
  c.eval("var national = g.fall.national; g.cash = 10; line = runFall()");
  assert.equal(c.eval("fallCost() + ' ' + g.cash"), "0 10");
  assert.ok(c.eval("line.includes('can’t afford')"));
  assert.ok(Math.abs(c.eval("national - g.fall.national - theirSpending()")) < 1e-9, "Their spending goes on");
  // Older saves already in the fall have no budget and lose nothing.
  c.eval("delete g.fall");
  assert.equal(c.eval("runFall() + fallSupport() + fallTurnout('PA') + ' ' + fallShield() + ' ' + fallOpen()"), "00 1 false");
  c.eval("render()");
});

test("The presidency runs twelve turns, with moves, capital and decisions", () => {
  const c = loadGame();
  c.eval("start(0, 0, 0, 15, 0, 0, 1, 1, false, {}); g.t = 18; beginNight(); certify(); g.won = true; inaugurate()");
  assert.equal(c.eval("g.desk.season + ' ' + g.desk.moves + ' ' + g.termYear"), "0 3 1");
  c.eval("finishSeason()");
  assert.equal(c.eval("g.desk.season"), 0, "A decision has to be made first");
  // A choice you can't afford does nothing.
  c.eval("g.desk.event = 'ally'; g.desk.capital = 5; decideDesk(1)");
  assert.equal(c.eval("g.desk.event"), "ally");
  c.eval("decideDesk(2)");
  assert.equal(c.eval("g.desk.event"), null);
  c.eval("g.desk.capital = 45; moveDesk('tour'); moveDesk('tour')");
  assert.equal(c.eval("g.desk.moves"), 2, "Each kind of move works once a turn");
  c.eval("moveDesk('meeting'); moveDesk('summit'); moveDesk('speech')");
  assert.equal(c.eval("g.desk.moves + ' ' + !!g.desk.used.speech"), "0 false");
  let turns = 0;
  while (c.eval("g.termYear") < 5 && turns++ < 20) c.eval("if (g.desk.event) decideDesk(g.desk.event === 'budget' ? 2 : [2, 1, 0].find((n) => canDecide(deskEvent().options[n]))); finishSeason()");
  assert.equal(turns, 12);
  assert.equal(c.eval("g.termLog.length"), 4);
  assert.ok(c.eval("g.approval >= 0 && g.approval <= 100 && document.querySelector('main').innerHTML.includes('Legacy score')"));
  // An older save in the middle of a term opens a desk in the same year.
  c.eval("g.termYear = 3; delete g.desk; delete g.legacyPoints; g.laws = ['Taxes']; g.sigEnacted = []; render()");
  assert.equal(c.eval("g.termYear + ' ' + g.desk.season + ' ' + g.legacyPoints"), "3 0 8");
  c.eval("finishYear(); finishYear()");
  assert.equal(c.eval("g.termYear"), 5);
});

test("Bills need 60 senators unless they use the yearly budget rule", () => {
  const c = loadGame();
  c.eval("start(0, 0, 0, 15, 0, 0, 1, 1, false, {}); g.t = 18; beginNight(); certify(); g.won = true; inaugurate(); g.house = 435; g.senators = 55; g.approval = 50; g.legislators.forEach((x, j) => (x.loyal = 0));");
  assert.equal(c.eval("billNeeds({ kind: 0, budget: usesBudgetRule(0, 0) }) + ' ' + billNeeds({ kind: 0, budget: usesBudgetRule(4, 0) }) + ' ' + billNeeds({ kind: 1, budget: usesBudgetRule(0, 1) })"), "50 60 60");
  c.eval("propose(0, 0); voteBill()");
  assert.ok(c.eval("g.laws.includes('Taxes') && !issueLeft(0)"));
  assert.equal(c.eval("usesBudgetRule(1, 0)"), false, "Only one budget bill a year");
  c.eval("g.desk.moves = 3; g.desk.capital = 50; propose(4, 0)");
  const before = c.eval("g.approval");
  c.eval("voteBill()");
  assert.ok(c.eval("!g.laws.includes('Guns')"), "55 senators can't pass a normal party bill");
  assert.equal(c.eval("g.approval"), before - 3);
  c.eval("g.desk.moves = 3; g.desk.capital = 50; moveDesk('rules'); propose(4, 0); voteBill()");
  assert.ok(c.eval("g.laws.includes('Guns')"));
  // Lobbying never loses votes, and stops at the limit.
  c.eval("g.legislators.forEach((x, j) => (x.loyal = ((j * 37) % 100) / 100)); g.desk.moves = 9; g.desk.capital = 100; propose(8, 1); var counts = [billCount(g.desk.bill).house]; for (let i = 0; i < 5; i++) { lobbyBill(); counts.push(billCount(g.desk.bill).house); }");
  assert.equal(c.eval("g.desk.bill.push"), 3);
  assert.ok(c.eval("counts.every((x, i) => !i || x >= counts[i - 1]) && counts[3] > counts[0]"));
});

test("Every presidential decision is affordable, shows odds and names a real cabinet post", () => {
  const c = loadGame();
  const bad = c.eval(`(() => {
    start(0, 0, 0, 15, 0, 0, 1, 1, false, {}); g.t = 18; beginNight(); certify(); g.won = true; inaugurate();
    const out = [];
    for (const e of [...deskEvents, budgetEvent]) {
      if (!cabinetJobs[e.job]) out.push(e.id + " job");
      if (!e.options.some((x) => !x.cost)) out.push(e.id + " has no free choice");
      for (const x of e.options) {
        const odds = optionOdds(e, x);
        if (!(odds > 0 && odds <= 1) || !x.win || (odds < 1 && !x.lose)) out.push(e.id + " " + x.name);
      }
      g.desk.event = e.id; render();
      if (/undefined|NaN/.test(document.querySelector("main").innerHTML)) out.push(e.id + " page");
    }
    return out.join();
  })()`);
  assert.equal(bad, "");
});

test("contested convention resolves Labor-pledge endorsement chains and rival ties", () => {
  const c = loadGame();
  // Case A: Rival 2 endorsed Rival 0, player pledged Labor to Rival 0 -> player wins Ballot 1 with 2800!
  const resA = c.eval(`(() => {
    start(0, 0, 0, 15, 0, 0, 1, 1, false, { rules: 0, season: true });
    g.t = 11;
    g.primary = { CA: { v: [1000, 800, 966, 1000, 0, 0, 0], a: [1000, 800, 966, 1000, 0, 0, 0], n: 3766, y: 1000, q: 0.26, won: 1000, rows: [] } };
    g.people.forEach((p, i) => { p.active = i < 2; p.endorse = i === 2 ? 1 : null; });
    g.pledge = 0;
    g.history = [];
    nominate(3, true);
    return { won: !g.done, secondBallot: g.history.some(h => h.includes("Second ballot")) };
  })()`);
  assert.equal(resA.won, true);
  assert.equal(resA.secondBallot, false, "Pledged rival's endorsed delegates must transfer to player on Ballot 1");

  // Case B: Rival-vs-rival tie breaks cleanly with a majority winner
  const resB = c.eval(`(() => {
    start(0, 0, 0, 15, 0, 0, 1, 1, false, { rules: 0, season: false });
    g.t = 11;
    g.delegateCounts = states.map(() => 0);
    g.delegateCounts[0] = 1000;
    g.primary = { AL: { v: [0, 500, 500, 0, 0, 0, 0], a: [0, 500, 500, 0, 0, 0, 0], n: 1000, y: 0, q: 0, won: 0, rows: [] } };
    g.people.forEach((p) => { p.active = true; p.endorse = null; });
    g.history = [];
    nominate(3, true);
    return { done: g.done, tieBroken: g.history.some(h => h.includes("Tie broken")) };
  })()`);
  assert.equal(resB.done, true);
  assert.equal(resB.tieBroken, true);
});

test("broken signature issues never repeat debate topics and strictly penalize November flips", () => {
  const c = loadGame();
  const res = c.eval(`(() => {
    start(0, 0, 0, 15, 0, 0, 1, 1, false, {
      platform: [-1, -1, 0, 0, -1, 0, 0, 0, 0, 0],
      signatures: [{ issue: 0, side: -1 }, { issue: 1, side: -1 }, { issue: 4, side: -1 }],
    });
    g.t = 1;
    const t0 = debateTopic(1)[2];
    g.debatedTopics = [t0];
    g.signatures[0].broken = true;
    const seen = [t0];
    for (const slot of [4, 9, 14, 17]) {
      const k = debateTopic(slot)[2];
      seen.push(k);
      g.debatedTopics[debateSlots.indexOf(slot)] = k;
    }

    // November flip must hurt in PA
    start(0, 0, 0, 15, 0, 0, 1, 1, false, {
      platform: [-1, -1, -1, 0, 0, 0, 0, 0, 0, 0],
      signatures: [{ issue: 0, side: -1 }, { issue: 1, side: -1 }, { issue: 2, side: -1 }],
    });
    g.t = 12;
    const pa = states[codes.indexOf("PA")];
    const before = poll(pa).q;
    g.platform[0] = 0; g.platform[1] = 0; g.platform[2] = 0;
    checkSignatures();
    const after = poll(pa).q;
    return { uniqueCount: new Set(seen).size, paDeltaPts: (after - before) * 100 };
  })()`);
  assert.equal(res.uniqueCount, 5, "All 5 debate topics must remain distinct even after breaking a signature issue");
  assert.ok(res.paDeltaPts < -1.5, "Breaking 3 signature issues in November must clearly hurt support, got " + res.paDeltaPts);
});

test("exploit guards: launch-window AP, cross-party primary endorsements, Oppo Research, and 0-AP checks", () => {
  const c = loadGame();
  const res = c.eval(`(() => {
    // 1. Launch-window AP smuggling closed
    start(0, 0, 0, 15, 0, 0, 1, 1, false, {});
    for (let s = 0; s < 4; s++) {
      g.plans.push({ slot: s * 2, job: 0, i: 15, cost: 100 });
      g.cash -= 100;
      g.ap--;
    }
    advance(); // runs launch week and refills AP to 4
    const plansAfterLaunch = g.plans.length;
    const apAfterLaunch = g.ap;

    // 2. Cross-party primary governor endorsement blocked
    const repGovState = states.findIndex((s, i) => g.offices[i].some(o => o.role === "Governor" && o.party === "R"));
    const repGovIdx = g.offices[repGovState].findIndex(o => o.role === "Governor" && o.party === "R");
    const canTalkRepInDemPrimary = canTalk(g.offices[repGovState][repGovIdx]);

    // 3. Same-party governor requires trust >= 2 before deal closing
    const demGovState = states.findIndex((s, i) => g.offices[i].some(o => o.role === "Governor" && o.party === "D"));
    const demGovIdx = g.offices[demGovState].findIndex(o => o.role === "Governor" && o.party === "D");
    meet(demGovState, demGovIdx); // contact = 1
    signDeal(demGovState, demGovIdx, 1); // should be blocked at trust 1!
    const backedAtTrust1 = !!g.offices[demGovState][demGovIdx].backing;

    // 4. Oppo Research once per turn & diminishing returns
    g.t = 12; g.ap = 4; g.cash = scaleCash(5000); g.m = 0; g.oppoCount = 0; g.oppoTurn = null;
    work(5); // +3 momentum
    const mAfterFirstOppo = g.m;
    work(5); // blocked same turn
    const mAfterSecondSameTurn = g.m;

    // 5. 0-AP guard on work/alliance/revise
    g.ap = 0;
    const cashAtZeroAp = g.cash;
    work(9);
    const cashAfterBlockedWork = g.cash;

    return {
      plansAfterLaunch,
      apAfterLaunch,
      canTalkRepInDemPrimary,
      backedAtTrust1,
      mAfterFirstOppo,
      mAfterSecondSameTurn,
      cashUnchangedAtZeroAp: cashAtZeroAp === cashAfterBlockedWork,
    };
  })()`);
  assert.equal(res.plansAfterLaunch, 0);
  assert.equal(res.apAfterLaunch, 4);
  assert.equal(res.canTalkRepInDemPrimary, false);
  assert.equal(res.backedAtTrust1, false);
  assert.equal(res.mAfterFirstOppo, 3);
  assert.equal(res.mAfterSecondSameTurn, 3);
  assert.equal(res.cashUnchangedAtZeroAp, true);
});

test("primary field offices give 100% of mobilized votes to the player", () => {
  const c = loadGame();
  const res = c.eval(`(() => {
    start(0, 0, 0, 15, 0, 0, 1, 1, false, {});
    const ia = states[codes.indexOf("IA")];
    const polkIdx = ia.cs.findIndex(x => x.name === "Polk");
    const before = poll(ia).rows[polkIdx];
    g.field[ia.cs[polkIdx].id] = 0.08;
    const after = poll(ia).rows[polkIdx];
    return {
      totalDelta: after.n - before.n,
      playerDelta: after.v[0] - before.v[0],
      rivalDelta: (after.n - after.v[0]) - (before.n - before.v[0]),
    };
  })()`);
  assert.ok(res.totalDelta > 1000);
  assert.equal(res.playerDelta, res.totalDelta, "All field-office extra votes must go to player");
  assert.equal(res.rivalDelta, 0, "Zero field-office votes may leak to rivals");
});

test("2028 party calendars, older saves and other calendar modes", () => {
  const c = loadGame();
  c.eval("function begin(p, config = {}) { start(p, 0, 0, 15, 0, 0, 1, 1, false, config); }");
  for (const p of [0, 1]) {
    c.eval(`begin(${p})`);
    assert.equal(c.eval("rounds.length"), 12);
    assert.equal(c.eval("dates.length"), 19);
    assert.deepEqual(
      JSON.parse(c.eval("JSON.stringify(rounds.flat().sort())")),
      JSON.parse(c.eval("JSON.stringify(codes.slice().sort())")),
      "Every state votes exactly once",
    );
    assert.match(c.eval("roundTitle(calendarPlan().superTurn)"), /^Super Tuesday/);
  }
  const early = (n) => c.eval(`rounds.slice(0, ${n}).map((r, i) => r.join(" ") + " " + dates[i]).join(", ")`);
  c.eval("begin(0)");
  assert.equal(early(6), "SC Jan 22, NV Feb 1, NH Feb 8, NM Feb 15, MI Feb 22, VA Feb 29");
  c.eval("begin(1)");
  assert.equal(early(4), "IA Jan 3, NH Jan 11, NV Feb 1, SC Feb 19");
  assert.equal(c.eval('dates[rounds.findIndex((r) => r.includes("FL"))]'), "Mar 21");
  assert.equal(c.eval('broadWinner(states[codes.indexOf("WA")])'), false, "No winner-take-all before March 21");
  assert.equal(c.eval('broadWinner(states[codes.indexOf("AZ")])'), true);

  // A new cycle under the other party picks up that party's calendar.
  c.eval("g.p = 0; cycle()");
  assert.equal(c.eval("rounds[0][0] + dates[0] + g.year"), "SCJan 222032");

  // A save from before party calendars finishes on the calendar it started with.
  c.eval("begin(0); delete g.calendar; g.contests = classicRounds; g.t = 3; setCalendar()");
  assert.equal(early(2), "IA Jan 17, NH Jan 25");
  c.eval("g.contests = null; g.primary = { IA: {} }; setCalendar()");
  assert.equal(early(2), "IA Jan 17, NH Jan 25");

  // Reloading a new save keeps its calendar.
  c.eval("begin(0); g = normalizeCampaign(JSON.parse(JSON.stringify(g))); setCalendar()");
  assert.equal(early(1), "SC Jan 22");

  c.eval("begin(0, { calendarMode: 2 })");
  assert.equal(early(1), "IA Jan 17");
  c.eval("begin(0, { year: 2016 })");
  assert.equal(early(1), "IA Jan 17");
  c.eval("begin(0, { calendarMode: 1, worldSeed: 7 })");
  assert.equal(c.eval("g.calendar"), undefined);
  assert.match(c.eval("calendarName()"), /^Shuffled/);
});

test("Senate seats follow the real classes, including after a loss", () => {
  const c = loadGame();
  c.eval("function begin(config = {}) { start(0, 0, 0, 15, 0, 0, 1, 1, false, config); }");
  const up = (year) =>
    JSON.parse(
      c.eval(`JSON.stringify(g.offices.flatMap((list) => list.filter((x, j) => x.role === "Senator" && senateUp(x.code, j, ${year})).map((x) => x.name)))`),
    );
  c.eval("begin()");
  assert.deepEqual([2028, 2030, 2032, 2034].map((y) => up(y).length), [35, 33, 33, 34], "2028 adds Tennessee's special election");
  assert.ok(up(2028).includes("Alexis Lockhart") && !up(2028).includes("Joss Northcott"));
  assert.ok(up(2030).includes("Joss Northcott") && !up(2030).includes("Alexis Lockhart"));
  assert.ok(up(2032).includes("Eden Okonkwo") && !up(2032).includes("Briar Ortega"));
  c.eval('function next(code, j) { return nextRace(g.offices[codes.indexOf(code)][j], j); }');
  assert.equal(c.eval('next("AZ", 1) + " " + next("AZ", 2)'), "2030 2028");
  assert.equal(c.eval('g.offices.every((l) => l.filter((x) => x.role === "Senator").length === (l[0].code === "DC" ? 0 : 2))'), true);

  // Only the seats that are up can change hands.
  const changed = () => c.eval(`(() => {
    const before = g.offices.map((l) => l.map((x) => x.name));
    for (let k = 0; k < 20; k++) { g.seed = k * 23 + 1; downBallot(); }
    return g.offices.flatMap((l, i) => l.filter((x, j) => x.role === "Senator" && x.name !== before[i][j] && !senateUp(x.code, j, g.year))).length;
  })()`);
  assert.equal(changed(), 0);

  const elections = () => c.eval('g.history.filter((h) => h.includes("Simulated Congress")).map((h) => h.slice(0, 4)).join(" ")');
  // Losing a primary still leaves November 2028 and the 2030 midterm.
  c.eval("begin(); g.done = true; cycle()");
  assert.equal(elections(), "2028 2030");
  // Losing in November adds only the midterm.
  c.eval("begin(); g.t = 18; beginNight(); certify(); g.won = false; cycle()");
  assert.equal(elections(), "2028 2030");
  assert.equal(c.eval("Number.isFinite(g.house) && g.legislators.length"), 535);
  // A full term as president holds each election once.
  c.eval("begin(); g.t = 18; beginNight(); certify(); g.won = true; inaugurate(); for (let y = 0; y < 4; y++) finishYear(); cycle()");
  assert.equal(elections(), "2028 2030");
  assert.equal(c.eval('next("AZ", 2)'), 2034);
  // An older save from the second half of a term doesn't repeat its midterm.
  c.eval("begin(); g.t = 18; beginNight(); certify(); g.won = true; inaugurate(); finishYear(); finishYear(); delete g.congressYear; cycle()");
  assert.equal(elections(), "2028 2030");
});

test("Governors follow each state's real election year", () => {
  const c = loadGame();
  c.eval("function begin(config = {}) { start(0, 0, 0, 15, 0, 0, 1, 1, false, config); } function gov(code) { return g.offices[codes.indexOf(code)][0]; }");
  c.eval("begin()");
  const up = (year) => c.eval(`codes.filter((s) => s !== "DC" && governorUp(s, ${year})).join(" ")`);
  assert.deepEqual([2027, 2028, 2029, 2030, 2031, 2032].map((y) => up(y).split(" ").length), [3, 11, 2, 36, 3, 11]);
  assert.equal(up(2027), "KY LA MS");
  assert.equal(up(2028), "DE IN MO MT NH NC ND UT VT WA WV");
  assert.equal(up(2029), "NJ VA");
  assert.equal(c.eval('["KY","NC","VA","AZ","NH"].map((s) => nextRace(gov(s), 0)).join(" ")'), "2027 2028 2029 2030 2028");
  assert.equal(c.eval('nextRace(g.offices[codes.indexOf("MN")][1], 1)'), 2027);
  assert.equal(c.eval('g.offices[codes.indexOf("MN")][1].name'), "Blake Farrow");
  assert.equal(c.eval('g.offices[codes.indexOf("MN")].filter((x) => x.name === "Blake Farrow").length'), 1);

  // The 2027 races settle when the launch turn ends, and only those seats can change.
  c.eval("var before = g.offices.map((l) => l.map((x) => x.name)); advance()");
  assert.equal(c.eval("g.oddYear"), 2027);
  assert.notEqual(c.eval('gov("KY").name'), "Ashton Fairbanks", "A term-limited governor can't win again");
  assert.equal(c.eval('g.offices.flatMap((l, i) => l.filter((x, j) => x.name !== before[i][j] && !seatUp(x, j, 2027))).length'), 0);
  assert.equal(c.eval('nextRace(gov("KY"), 0)'), 2031);
  assert.equal(c.eval('nextRace(g.offices[codes.indexOf("MN")][1], 1)'), 2030);

  const odd = () => c.eval('g.history.filter((h) => h.includes("Off-year elections")).map((h) => h.slice(0, 4)).join(" ")');
  c.eval("g.t = 18; beginNight(); certify(); g.won = true; inaugurate(); for (let y = 0; y < 4; y++) finishYear()");
  assert.equal(odd(), "2027 2029 2031");
  assert.notEqual(c.eval('gov("VA").name'), "Eden Redfern");
  c.eval("cycle(); advance()");
  assert.equal(odd(), "2027 2029 2031", "The next launch doesn't repeat 2031");
  // Out of office, the skipped races are held once.
  c.eval("begin(); advance(); g.done = true; cycle(); advance()");
  assert.equal(odd(), "2027 2029 2031");
  // A broken deal doesn't fall on the official's successor.
  c.eval("begin(); var ky = codes.indexOf('KY'), x = gov('KY'); x.contact = 9; signDeal(ky, 0, 1); advance(); breakDeal(commitments()[0])");
  assert.equal(c.eval("commitments()[0].name + commitments()[0].broken + !!x.walked"), "Ashton Fairbanks" + "true" + "false");
  // An older save already past launch doesn't replay 2027.
  c.eval("begin(); g.firstReleases = true; g.t = 3; delete g.oddYear; settle()");
  assert.equal(odd(), "");
});

test("Campaign Wire compares turn openings and only announces current calls", () => {
  const c = loadGame();
  c.eval("start(); delete g.trailOpen; delete g.trailPrior");
  assert.equal(c.eval("trailWire(.25, false)"), "");
  assert.match(c.eval("g.t++; trailWire(.28, false)"), /rises 3 pts/);
  assert.match(c.eval("trailWire(.31, false)"), /rises 3 pts/);
  assert.equal(c.eval("trailWire(.31, true)"), "");
  c.eval("g.night = 4; g.callLog = [{i:0,t:4}]; var splitCall = [{called:true,a:[2,1]}]");
  assert.match(c.eval("resultsWire(splitCall, false)"), /[+]2.*[+]1/);
  assert.equal(c.eval("g.night++; resultsWire(splitCall, false)"), "");
});

test("Rivals plan ahead, answer you, attack the leader and scale with difficulty", () => {
  const random = Math.random;
  const c = loadGame();
  const begin = (level) => c.eval(`start(0, 0, 0, 15, 0, 0, 1, 1, false, { challenge: ${level} }); render = () => {}; g.t = 3; g.m = 0; g.people.forEach((p) => { p.trust = 100; p.warChest = 99999; });`);
  // Every level sets every rule, and every character has a strength and a weakness.
  assert.equal(c.eval("levels.length + ',' + difficultyMeta.length + ',' + difficultyShift.length + ',' + difficultyTurnBase.length"), "6,6,6,6");
  assert.ok(c.eval("['aim','push','attack','hit','answer','answers','surge'].every((k) => rivalRules[k].length === levels.length && rivalRules[k].every((x, i, l) => !i || x >= l[i - 1]))"));
  begin(5);
  assert.ok(c.eval("g.people.every((p) => rivalStyle(p).good && rivalStyle(p).bad)"));
  assert.equal(c.eval("new Set(g.people.map((p) => p.character)).size"), 6, "A new field has six different styles");
  assert.ok(c.eval("Math.random = () => 0; var elder = g.people.find((p) => p.character === 'Party elder'); elder.exposed = true; elder.active = true; elder.power = 1; var others = g.people.filter((p) => p !== elder && p.active); others.forEach((p) => (p.active = false)); planRivals(codes); others.forEach((p) => (p.active = true)); elder.power") >= 1);
  // Plans name a state that votes next, and the state counts for more while they work it.
  c.eval("var next = rounds[4].length ? rounds[4] : codes; Math.random = () => 0.99; planRivals(next)");
  assert.ok(c.eval("g.people.filter((p) => p.active && p.play !== 'attack').every((p) => next.includes(p.target) && rivalPush(p, p.target) > 0 && !rivalPush(p, 'zz'))"));
  // The front-runner is attacked, and answering wins most of it back for one action.
  c.eval("Math.random = () => 0.01; g.people.forEach((p) => { p.exposed = true; p.character = 'Firebrand'; }); frontRunner = () => 0; planRivals(next)");
  assert.equal(c.eval("g.rivals.attack.hit"), 2.5);
  assert.ok(Math.abs(c.eval("rivalSupport()") + 0.025) < 1e-9);
  assert.match(c.eval("rivalAlert()"), /Under attack/);
  const ap = c.eval("g.ap");
  const rapport = c.eval("var attacker = g.people.find(p => p.name === g.rivals.attack.by); attacker.relation");
  c.eval("answerRivalAds(); answerRivalAds()");
  assert.equal(c.eval("attacker.relation"), rapport - 1);
  assert.equal(c.eval("attacker.countered"), 1);
  assert.equal(c.eval("g.ap"), ap - 1);
  assert.ok(Math.abs(c.eval("rivalSupport()") + 0.00625) < 1e-9);
  assert.equal(c.eval("rivalAlert()"), "");
  // Friends don't attack.
  c.eval("g.people.forEach((p) => { p.relation = 3; }); planRivals(next)");
  assert.equal(c.eval("g.rivals.attack"), null);
  Math.random = random;
  // Local gains draw an answer that never cancels more than the cap, and small gains are left alone.
  const answered = (level, gain) => { begin(level); return c.eval(`g.people.forEach((p) => { p.character = 'Dealmaker'; }); g.t = rounds.findIndex((r) => r.length); var code = rounds[g.t][0]; g.rivals.base = localSupport(); g.boost[code] = (g.boost[code] || 0) + ${gain}; var b = g.boost[code]; rivalAnswers(); +(b - g.boost[code]).toFixed(4)`); };
  assert.equal(answered(5, 0.03), 0.012);
  assert.equal(answered(5, 0.2), 0.02);
  assert.equal(answered(2, 0.03), 0.006);
  assert.equal(answered(5, 0.01), 0);
  assert.equal(answered(0, 0.2), 0);
  c.eval("window.confirm = () => true; globalThis.confirm = () => true; challengeStart(0, 0)");
  assert.equal(c.eval("g.rivals"), undefined, "Historical challenges keep the simple opponent");
  // The two hardest levels have no undo, and older saves keep the simple rivals.
  begin(5);
  assert.equal(c.eval("ironRules()"), true);
  c.eval("rivalDesk(); g.challenge = 2; delete g.rivals; settle(); rivalDesk()");
  assert.equal(c.eval("ironRules() + ' ' + rivalAlert() + rivalSupport() + rivalAnswers()"), "false 0");
  // The fall shows the opponent's next states before they are hit.
  begin(5);
  c.eval("g.t = 12; g.rival = 'Jordan Reed'; settle()");
  assert.equal(c.eval("g.rivals.fall.length"), 3);
  c.eval("var code = g.rivals.fall[0]; var b = g.boost[code] || 0; g.rivals.base = null; rivalDesk(); settle()");
  assert.ok(c.eval("b - g.boost[code]") > 0.008);
});

test("Each weekly activity has its own place and repeats add less", () => {
  const c = loadGame();
  c.eval("start(0, 0, 0, 15, 0, 0, 1, 1, false, {}); render = () => {}; g.signatures = []; var at = (job, code, n = 0) => weekGain(job, codes.indexOf(code), n)");
  // Town halls pay off early, and canvassing pays off in small states.
  assert.ok(c.eval("var early = earlyStates()[0]; var late = codes.find((x) => !earlyStates().includes(x)); at(1, early) > at(1, late) + 0.5"));
  assert.ok(c.eval("at(5, 'VT') > at(5, 'OH') && at(5, 'OH') > at(5, 'CA')"));
  assert.ok(c.eval("[1, 5, 7].every((job) => at(job, 'OH', 1) < at(job, 'OH') && at(job, 'OH', 2) < at(job, 'OH', 1))"));
  // A signature issue helps a speech, most where voters agree. Breaking it ends the help.
  const plain = c.eval("at(7, 'CA')");
  c.eval("g.signatures = [{ issue: 5, side: 1 }]; g.platform[5] = 1; var agree = codes.slice().sort((a, b) => stateAgrees(states[codes.indexOf(b)], g.signatures[0]) - stateAgrees(states[codes.indexOf(a)], g.signatures[0]))");
  assert.ok(c.eval("at(7, 'CA')") > plain);
  assert.ok(c.eval("at(7, agree[0]) > at(7, agree[50])"));
  c.eval("g.signatures[0].broken = true");
  assert.equal(c.eval("at(7, 'CA')"), plain);
  // Canvassing adds votes, and counts start over in the fall.
  c.eval("g.lastStop = codes.indexOf('VT'); g.plans = [{ slot: 0, job: 5, i: codes.indexOf('VT'), cost: 0 }]; var ballots = poll(states[codes.indexOf('VT')]).n; runWeek()");
  assert.ok(c.eval("canvassTurnout('VT') > 0 && poll(states[codes.indexOf('VT')]).n > ballots"));
  assert.equal(c.eval("g.stops.count['5VT']"), 1);
  c.eval("g.t = 12; g.rival = 'Jordan Reed'");
  assert.equal(c.eval("canvassTurnout('VT') + ',' + (weekStops() === null) + ',' + earlyStates().length"), "0,true,0");
});

test("No two files define the same function, and Stand firm still works", () => {
  const dir = path.join(__dirname, ".."),
    seen = new Map();
  for (const file of fs.readdirSync(dir).filter((x) => x.endsWith(".js")))
    for (const [, name] of fs.readFileSync(path.join(dir, file), "utf8").matchAll(/^(?:async )?function (\w+)/gm)) {
      assert.ok(!seen.has(name), `${name} is in both ${seen.get(name)} and ${file}`);
      seen.set(name, file);
    }
  const c = loadGame();
  c.eval("start(0, 0, 0, 15, 0, 0, 1, 1, false, {}); render = () => {}; g.m = 0; g.ap = 4; g.issueAttack = { issue: 0, line: 'x' }; answerAttack(1)");
  assert.equal(c.eval("[g.m, g.ap, g.issueAttack].join()"), "3,3,");
});

test("Weekly plan rallies use the same venues, weather and fatigue as ones you hold", () => {
  const random = Math.random;
  const c = loadGame();
  const begin = () => c.eval("start(0, 0, 0, 15, 0, 0, 1, 1, false, {}); render = () => {}; g.t = 12; g.rival = 'Jordan Reed'; g.cash = scaleCash(90000); g.ap = 9; g.m = 0; g.fatigue = 0; g.boost = {}; g.rallied = null; g.plans = []; choose(codes.indexOf('OH')); county = -1; rallyStorm = () => false; g.lastStop = codes.indexOf('OH')");
  begin();
  Math.random = () => 0.5;
  // Same venue, same state: the plan and a rally you hold give the same cost, support, momentum and fatigue.
  const state = "[(g.boost.OH || 0).toFixed(6), g.m, g.fatigue, g.cash, g.ap].join()";
  for (const v of [0, 1, 2]) {
    begin();
    c.eval(`holdRally(${v})`);
    const held = c.eval(state);
    begin();
    c.eval(`openWeek(); draftWeek(0, { venue: ${v} }); bookSlot(0); runWeek()`);
    assert.equal(c.eval(state), held, "Venue " + v);
  }
  // Canceling returns the action and the cost.
  begin();
  const before = c.eval("g.cash + ',' + g.ap");
  c.eval("openWeek(); draftWeek(0, { venue: 2 }); bookSlot(0); unschedule(0)");
  assert.equal(c.eval("g.cash + ',' + g.ap"), before);
  // The plan's fatigue is what you end up with, and the warning counts it.
  c.eval("for (const s of [0, 2, 4]) { draftWeek(s, { venue: 1 }); bookSlot(s); }");
  assert.equal(c.eval("weekFatigue()"), 6);
  assert.match(c.eval("turnNote()"), /Tired: costs up to 1 momentum/);
  assert.match(c.eval("runWeek()"), /at the fairgrounds in Ohio.*at the fairgrounds in Ohio.*at the fairgrounds in Ohio/);
  assert.equal(c.eval("g.fatigue + ',' + g.plans.length"), "6,0");
  // A repeat stop draws fewer people, as it does for rallies you hold.
  assert.equal(c.eval("g.rallied.states.join()"), "OH,OH,OH");
  // Rest later in the week works off the rallies before it.
  assert.equal(c.eval("g.fatigue = 0; weekFatigue([{ slot: 6, job: 4, i: g.lastStop }, { slot: 0, job: 0, i: g.lastStop, venue: 2 }])"), 0);
  // The numbers on the activity cards are the ones applied.
  for (const [job, key] of [[1, "+(g.boost.OH * 100).toFixed(1)"], [5, "+(g.boost.OH * 100).toFixed(1)"], [7, "+(g.boost.OH * 100).toFixed(1)"], [2, "g.m"]]) {
    begin();
    c.eval(`while (noise(g.t * 71) < -0.38) g.seed++; var said = taskNote(${job}, codes.indexOf('OH'), 0); g.plans = [{ slot: 0, job: ${job}, i: codes.indexOf('OH'), cost: 0 }]; runWeek()`);
    assert.equal(parseFloat(c.eval("said")), c.eval(key), "Activity " + job);
  }
  begin();
  // Days differ in weather, and bookings from older saves count as fairgrounds.
  assert.ok(c.eval("new Set([0, 1, 2, 3, 4, 5, 6].map((d) => rallyForecast(states[stateIndex], d).chance)).size") > 1);
  c.eval("g.plans = [{ slot: 0, job: 0, i: stateIndex, cost: 100 }]; planner(0); settle()");
  assert.match(c.eval("g.lastRecap.week"), /fairgrounds in Ohio/);
  Math.random = random;
});

test("Two rallies a turn is sustainable and more wears you down", () => {
  const c = loadGame();
  // Adds fatigue each turn, settles, and returns the fatigue and momentum lost along the way.
  c.eval(`start(0, 0, 0, 15, 0, 0, 1, 1, false, {}); render = () => {};
    var pace = (add, turns) => { let f = 0; const lost = []; for (let i = 0; i < turns; i++) { f += add; lost.push(fatigueDrain(9, f)); f = Math.max(0, Math.min(fatigueRules.limit, f) - fatigueRules.rest); } return lost.join(); }`);
  assert.equal(c.eval("pace(4, 5)"), "0,0,0,0,0");
  assert.equal(c.eval("pace(6, 5)"), "1,1,2,2,2");
  assert.equal(c.eval("pace(8, 5)"), "1,2,2,2,2");
  // It slows a hot campaign but can't sink one, and it never builds past the limit.
  assert.equal(c.eval("[fatigueDrain(1, 12), fatigueDrain(0, 12), fatigueDrain(-4, 40)].join()"), "1,0,0");
  assert.equal(c.eval("[0, 5, 6, 9, 12, 99].map((n) => fatigueLevel(n)).join()"), "0,0,1,2,3,3");
  c.eval("g.fatigue = 40; settle()");
  assert.equal(c.eval("g.fatigue"), 8);
  // The warning shows before the cost, and only then.
  c.eval("g.fatigue = 5");
  assert.doesNotMatch(c.eval("turnNote()"), /Tired/);
  c.eval("g.fatigue = 6");
  assert.match(c.eval("turnNote()"), /Tired: costs up to 1 momentum/);
});

test("Voter coalitions use real figures, need upkeep and have rivals", () => {
  const c = loadGame();
  const near = (a, b, by = 1e-9) => assert.ok(Math.abs(a - b) < by, a + " is not " + b);
  // The data lines up with the right counties.
  c.eval("var spot = (code, name) => states[codes.indexOf(code)].cs.find((x) => x.name === name).demo");
  assert.ok(c.eval("blocStateData.length === states.length && states.every((s, i) => s.cs.length === blocCounties[i].length)"));
  assert.ok(c.eval("spot('TX', 'Webb').hispanic > 0.9 && spot('FL', 'Miami-Dade').hispanic > 0.6 && spot('MS', 'Hinds').black > 0.6 && spot('CA', 'Santa Clara').asian > 0.35 && spot('IA', 'Story').young > 0.35"));
  assert.ok(c.eval("spot('AL', 'Jefferson').worship > spot('VT', 'Chittenden').worship"));
  near(c.eval("sum(counties, (x) => x.n * x.demo.faith) / sum(counties, (x) => x.n)"), 0.394, 0.004);
  near(c.eval("sum(counties, (x) => x.n * x.demo.young) / sum(counties, (x) => x.n)"), c.eval("tourRules.young[0]"), 0.02);

  const begin = () => c.eval("start(0, 0, 0, 15, 0, 0, 1, 1, false, {}); g.cash = scaleCash(9000); g.ap = 9; g.m = 0; g.t = 5; g.platform = g.platform.map(() => -1)");
  c.eval("render = () => {}");
  begin();
  assert.equal(c.eval("blocSupport(counties[0]) + blocTurnout(counties[0]) + blocNews()"), "0");
  assert.equal(c.eval("blocs.length"), 14);
  for (let k = 0; k < 14; k++) {
    near(c.eval(`Math.max(...counties.map((x) => blocShare(${k}, x)))`), 1);
    assert.equal(c.eval(`Math.min(...counties.map((x) => blocShare(${k}, x)))`), 0);
    assert.equal(c.eval(`blocStates(${k}).split(', ').length`), 3);
  }
  // Up to three groups, one action each. Agreement sets the starting loyalty.
  c.eval("recruitBloc(3); recruitBloc(5); recruitBloc(6); recruitBloc(0); recruitBloc(3)");
  assert.equal(c.eval("blocMembers().map((x) => x.k + ':' + x.loyalty).join() + ' ' + g.ap"), "3:35,5:65,6:65 6");
  // A visit builds loyalty once a turn and cools a member across the issue.
  c.eval("visitBloc(5); visitBloc(5)");
  assert.equal(c.eval("blocMembers().map((x) => x.loyalty).join() + ' ' + g.ap"), "27,90,65 5");
  // Cold groups cost support and loyal ones add it. Rivals outside the coalition cool too.
  assert.ok(c.eval("Math.min(...counties.map(blocSupport)) < 0 && Math.max(...counties.map(blocSupport)) > 0.005"));
  begin();
  c.eval("recruitBloc(3); blocMember(3).loyalty = 90; var gone = counties.reduce((a, b) => (blocShare(5, b) + blocShare(4, b) - blocShare(3, b) * 9 > blocShare(5, a) + blocShare(4, a) - blocShare(3, a) * 9 ? b : a))");
  near(c.eval("blocSupport(gone)"), c.eval("0.007 * blocShare(3, gone) - 0.003 * (blocShare(5, gone) + blocShare(4, gone))"));

  // Loyalty fades slower when you agree. Breaking with a group hurts, and at zero it leaves for good.
  begin();
  c.eval("recruitBloc(6); recruitBloc(7); var before = blocMembers().map((x) => x.loyalty), had = g.cash; blocNews()");
  assert.equal(c.eval("blocMembers().map((x, i) => before[i] - x.loyalty).join()"), "5,11");
  assert.ok(c.eval("g.cash > had"));
  c.eval("g.platform[5] = 1; var held = blocMember(6).loyalty");
  assert.match(c.eval("blocNews()"), /Young voters feel betrayed/);
  assert.equal(c.eval("held - blocMember(6).loyalty"), 36);
  c.eval("blocMember(6).loyalty = 5; g.m = 0");
  assert.match(c.eval("blocNews()"), /Young voters walk away/);
  assert.equal(c.eval("g.m + ' ' + canRecruit(6)"), "-2 false");
  // No position sits between agreeing and disagreeing.
  assert.equal(c.eval("[-1, 0, 1].map((v) => { g.platform[3] = v; return blocStart(3) + ':' + blocFade(3); }).join()"), "35:11,50:8,65:5");
  // Union members oppose small business owners on taxes. Catholics are split, so no position moves them.
  assert.equal(c.eval("blocRivals(12).join() + ' ' + blocRivals(11).join() + ' ' + blocRivals(13).length"), "11 12 0");
  assert.equal(c.eval("[-1, 0, 1].map((v) => { g.platform = g.platform.map(() => v); return blocStart(13) + ':' + blocFade(13); }).join()"), "50:8,50:8,50:8");
  assert.ok(c.eval("states.every((s, i) => blocStateData[i].length === 6 && s.cs.every((x) => x.demo.union > 0 && x.demo.union < 0.3 && x.demo.catholic > 0 && x.demo.catholic < 0.5))"));
  c.eval("g.blocs = null; g.ap = 9; g.platform = g.platform.map(() => -1); recruitBloc(13); recruitBloc(12); g.platform = g.platform.map(() => 1)");
  assert.match(c.eval("blocNews()"), /Union members feel betrayed/);
  assert.equal(c.eval("blocMember(13).loyalty"), 42);
  // A matching liaison slows the fade.
  c.eval("var slow = blocFade(7); g.team = { liaisons: [3] }");
  assert.ok(c.eval("blocFade(7) < slow"));

  // It reaches the model, survives a reload and the convention, and clears for the next campaign.
  begin();
  c.eval("g.t = 12; g.rival = 'Jordan Reed'; var nm = states[codes.indexOf('NM')], alone = poll(nm).q; recruitBloc(1); blocMember(1).loyalty = 100; g.matchups = null");
  assert.ok(c.eval("poll(nm).q") > c.eval("alone"));
  c.eval("coalitionDesk(); dropBloc(1); coalitionDesk()");
  assert.equal(c.eval("blocMembers().length + ' ' + blocLeft(1)"), "0 true");
  c.eval("recruitBloc(0)");
  const again = loadGame(c.eval("JSON.stringify(g)"));
  assert.equal(again.eval("blocMembers().length"), 1);
  again.eval("coalitionDesk(); settle(); delete g.blocs; settle(); coalitionDesk(); g.done = true; cycle()");
  assert.equal(again.eval("g.blocs"), null);
});

test("Launch day swaps the usual launch for the player's choices", () => {
  const c = loadGame();
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + " is not " + b);
  const begin = (resume = 0) => {
    c.eval(`start(0, 0, 0, 15, 0, 0, 1, 1, false, { name: "Pat Doe", launchPlan: { resume: ${resume}, place: 15, county: 0, timing: 1, money: [1, 1, 1, 1, 0], savings: 100 } }); g.midterm = { done: true }; g.opening = true; g.launchDay = null`);
  };
  c.eval("var trueRandom = Math.random; var luck = (r) => { Math.random = r == null ? trueRandom : () => r; }");
  begin();
  // Doing nothing special changes nothing except the hometown bonus.
  const cash = c.eval("g.cash"), m = c.eval("g.m"), tired = c.eval("g.fatigue"), homeBoost = c.eval("g.boost.IA"), countyBoost = c.eval("g.boost[states[15].cs[0].id]");
  c.eval("beginLaunch()");
  assert.equal(c.eval("launchOpen()"), true);
  assert.equal(c.eval("launchSupport(counties[0]) + launchRisk() + launchTrust()"), 0);
  c.eval("luck(0.5); announceNow(); announceNow(); luck()");
  assert.equal(c.eval("g.cash"), cash);
  assert.equal(c.eval("g.m"), m);
  near(c.eval("g.boost.IA"), homeBoost + 0.03);
  near(c.eval("g.boost[states[15].cs[0].id]"), countyBoost);
  assert.equal(c.eval("g.news.filter((x) => x.includes('launches in')).length"), 1);

  // An away launch moves the bonuses, shows its costs and rewrites the headline.
  begin();
  c.eval("beginLaunch(); var nh = codes.indexOf('CA'); pickLaunch('place', nh); pickLaunch('site', 3); pickLaunch('timing', 0); pickLaunch('site', 99); pickLaunch('place', 999); luck(0); announceNow(); luck()");
  near(c.eval("g.boost.IA"), homeBoost - 0.03);
  near(c.eval("g.boost.CA"), 0.02);
  near(c.eval("g.boost[states[nh].cs[g.launchPlan.county].id]"), 0.05);
  assert.equal(c.eval("g.cash") - cash, c.eval("scaleCash(1200) - scaleCash(300) - scaleCash(200)"));
  assert.equal(c.eval("g.m"), m + 3);
  assert.equal(c.eval("g.fatigue"), tired + 2);
  assert.match(c.eval("g.announcement"), /Governor Pat Doe launches in .+, CA$/);
  assert.ok(c.eval("g.history.includes(g.announcement) && g.news.includes(g.announcement)"));
  assert.ok(c.eval("launchRisk() > 0 && launchTrust() === -1"));

  assert.ok(c.eval("groupShare(0, states[codes.indexOf('NV')].cs[launchCounty(2, codes.indexOf('NV'))]) >= 0.5"), "Farm launches go to farm country");

  // A flop costs momentum, and a late launch makes leaders harder to reach.
  begin();
  c.eval("beginLaunch(); pickLaunch('timing', 2); luck(0.3); announceNow(); luck()");
  assert.equal(c.eval("g.m"), m - 1 + 4 - 2);
  assert.ok(c.eval("launchTrust() === 1 && launchRisk() === 0"));

  // Timing changes the trust your own party's officials need, in the primaries only.
  c.eval(`var chief = g.offices.flat().find((x) => allied(x) && x.role === "Governor"), foe = g.offices.flat().find((x) => !allied(x) && x.role === "Governor");
    var needs = (timing, x) => { g.launchDay = { done: true, site: 0, place: 15, timing }; return threshold(x); }`);
  assert.equal(c.eval("needs(0, chief) - needs(1, chief)"), -1);
  assert.equal(c.eval("needs(2, chief) - needs(1, chief)"), 1);
  assert.equal(c.eval("needs(0, foe)"), c.eval("needs(2, foe)"));

  // Settings help and hurt the groups they name, only until the nomination. Odds always add up.
  for (let i = 0; i < 6; i++) {
    c.eval(`g.launchDay = { done: true, site: ${i}, place: 15, timing: 0, crowd: 0 }; var swing = counties.map(launchSupport)`);
    near(c.eval("Math.max(...swing)"), i ? 0.008 : 0);
    assert.ok(i ? c.eval("Math.min(...swing) < 0") : c.eval("Math.min(...swing) === 0"));
    assert.ok(c.eval(`(() => { const o = launchOdds(${i}); return o.big > 0 && o.flat > 0 && o.fine > 0; })()`));
    assert.ok(c.eval(`states.every((s, p) => !!s.cs[launchCounty(${i}, p)])`));
  }
  c.eval("g.t = 12");
  assert.equal(c.eval("launchSupport(counties[0]) + launchRisk() + launchTrust()"), 0);

  // An activist's volunteers follow the launch.
  begin(3);
  c.eval("beginLaunch(); pickLaunch('place', codes.indexOf('TX')); announceNow()");
  near(c.eval("g.field[states[codes.indexOf('TX')].cs[g.launchPlan.county].id]"), 0.12);
  near(c.eval("g.field[states[15].cs[0].id] || 0"), 0);

  // A refresh keeps an unfinished launch, and older saves never see it.
  begin();
  c.eval("beginLaunch(); pickLaunch('site', 4)");
  const again = loadGame(c.eval("JSON.stringify(g)"));
  assert.equal(again.eval("launchOpen() + ' ' + g.launchDay.site"), "true 4");
  again.eval("resumeRun(); announceNow(); delete g.launchDay; g.opening = false; resumeRun(); settle()");
  assert.equal(again.eval("launchOpen()"), false);
  again.eval("g.done = true; cycle()");
  assert.equal(again.eval("g.launchDay"), null);
});

test("Murky money can be checked, taken, reported, exposed and answered", () => {
  const c = loadGame();
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + " is not " + b);
  const begin = (t = 5) => c.eval(`start(0, 0, 0, 15, 0, 0, 1, 1, false, {}); delete g.shady; g.cash = scaleCash(9000); g.ap = 4; g.m = 0; g.t = ${t}; g.staff = []`);
  const offer = (i, dirty, t) => { begin(t); c.eval(`g.shady = { count: 1, last: 5, deals: [], offer: { i: ${i}, dirty: ${dirty}, checked: false } }`); };
  // Fix the dice for one call, then put them back.
  const roll = (value, code) => c.eval(`var dice = Math.random; Math.random = () => ${value}; try { ${code} } finally { Math.random = dice }`);
  c.eval("render = () => {}");
  begin();
  assert.equal(c.eval("shadySupport()"), 0);
  assert.equal(roll(0.99, "shadyNews()"), "");
  assert.equal(c.eval("g.shady"), undefined);
  // Offers are likelier when you're broke, and never pass three.
  assert.equal(roll(0.3, "shadyNews()"), "");
  c.eval("g.cash = 0");
  assert.ok(roll(0.3, "shadyNews()").includes("offer from"));
  begin();
  c.eval("g.cash = 0; for (let t = 0; t < 17; t++) { if (t === 12) continue; g.t = t; for (let n = 0; n < 5; n++) shadyNews(); }");
  assert.ok(c.eval("g.shady.count") <= 3 && c.eval("new Set(g.shady.seen).size === g.shady.count"));

  // The page never gives away an unchecked offer.
  const page = (dirty) => { offer(1, dirty); return c.eval("(() => { const old = modal; let html = \"\"; modal = (t, b) => (html = b); shadyDesk(); modal = old; return html; })()"); };
  assert.equal(page(true), page(false));
  // Checking costs an action and settles it.
  offer(2, true);
  near(c.eval("shadyOdds({ ...g.shady.offer })"), 0.8 * (1 - 0.94 ** 13));
  c.eval("checkShady(); checkShady()");
  assert.equal(c.eval("g.ap + ' ' + g.shady.offer.checked"), "3 true");
  near(c.eval("shadyOdds(g.shady.offer)"), 1 - 0.94 ** 13);
  // Reporting works both ways, and a donor you know is clean can't be reported.
  c.eval("reportShady(); reportShady()");
  assert.equal(c.eval("g.m + ' ' + g.shady.offer"), "3 null");
  offer(0, false);
  c.eval("reportShady()");
  assert.equal(c.eval("g.m"), -2);
  offer(0, false);
  c.eval("checkShady(); reportShady()");
  assert.equal(c.eval("g.m + ' ' + !!g.shady.offer"), "0 true");
  c.eval("takeShady()");
  assert.equal(c.eval("shadyOdds(g.shady.deals[0])"), 0);
  assert.equal(roll(0, "var s = shadyNews(); s").includes("comes out"), false);
  assert.equal(c.eval("g.shady.scandal"), undefined, "Clean money never becomes a scandal");

  // Dirty money pays, then breaks.
  offer(2, true);
  const cash = c.eval("g.cash");
  c.eval("takeShady(); takeShady()");
  assert.equal(c.eval("g.cash - " + cash), c.eval("shadyCash(2)"));
  assert.equal(c.eval("g.shady.deals.length"), 1);
  assert.equal(roll(0.99, "shadyNews()"), "");
  assert.ok(c.eval("shadyDoubt(g.shady.deals[0])") < 0.8, "Quiet turns lower the odds");
  roll(0, "shadyNews()");
  near(c.eval("shadySupport()"), -0.035);
  assert.ok(c.eval("g.m") <= -4);
  assert.equal(c.eval("g.t = 6; scandalOpen()"), true);
  const again = loadGame(c.eval("JSON.stringify(g)"));
  again.eval("resumeRun(); shadyDesk()");
  assert.equal(again.eval("scandalOpen()"), true);
  c.eval("answerShady(0); answerShady(0)");
  near(c.eval("shadySupport()"), -0.014);
  assert.equal(c.eval("g.cash"), cash);
  assert.equal(c.eval("scandalOpen()"), false);
  // Half of a primary scandal lasts into the fall.
  near(c.eval("g.t = 13; shadySupport() - (g.shady.rival?.turn >= 12 ? 0.008 : 0)"), -0.007);

  // Claiming ignorance fails if your lawyers checked it.
  for (const [checked, dice, share] of [[false, 0.5, 0.25], [true, 0.5, 1.3], [true, 0.1, 0.25]]) {
    offer(1, true, 13);
    if (checked) c.eval("checkShady()");
    c.eval("takeShady()");
    roll(0, "breakShady(g.shady.deals[0])");
    roll(dice, "answerShady(1)");
    near(c.eval("shadySupport()"), (-2 * share) / 100);
  }
  // Silence is an answer, and money returned early does half the damage.
  offer(1, true, 13);
  c.eval("takeShady(); g.cash = 1e6; returnShady(0); returnShady(0)");
  assert.equal(c.eval("g.cash"), 1e6 - c.eval("returnCost(g.shady.deals[0])"));
  roll(0, "breakShady(g.shady.deals[0])");
  near(c.eval("shadySupport()"), -0.01);
  roll(0.99, "shadyNews()");
  assert.equal(c.eval("scandalOpen() + g.shady.scandal.answer.name"), "falseSaid nothing");
  // A clean-money pledge makes it worse.
  begin();
  c.eval("g.launchPlan = { money: [0, 0, 1, 1, 0] }");
  near(c.eval("shadyHit(1)"), 2.5);

  // Rivals can take what you wave away, and get caught.
  offer(0, true);
  roll(0, "refuseShady()");
  const taker = c.eval("g.shady.taker");
  assert.ok(c.eval("g.people.some((p) => p.name === g.shady.taker)"));
  const power = c.eval("g.people.find((p) => p.name === g.shady.taker).power");
  assert.ok(roll(0, "catchRival()").startsWith(taker));
  assert.ok(c.eval("g.people.find((p) => p.name === g.shady.taker).power") < power);
  begin(14);
  c.eval("g.rival = 'Sam Lee'");
  roll(0, "catchRival()");
  near(c.eval("shadySupport()"), 0.008);

  // A buried secret can surface in office, and whole campaigns run with offers accepted.
  offer(2, true, 13);
  c.eval("takeShady(); g.approval = 52");
  roll(0, "shadyInOffice(); shadyInOffice()");
  assert.equal(c.eval("g.approval"), 46);
  begin(0);
  c.eval("for (let n = 0; n < 11; n++) { settle(); if (offerOpen()) { shadyDesk(); takeShady(); } if (scandalOpen()) { shadyDesk(); answerShady(1); } }");
  assert.ok(c.eval("Number.isFinite(poll(states[0]).q)"));
  c.eval("g.scenario = { year: 1980 }; delete g.shady");
  assert.equal(roll(0, "shadyNews()"), "");
});

test("Loans, donor events and published polls all come due", () => {
  const c = loadGame();
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + " is not " + b);
  const begin = () => c.eval("start(0, 0, 0, 15, 0, 0, 1, 1, false, {}); g.cash = scaleCash(3000); g.ap = 9; g.m = 0; g.t = 5; g.surveyBook = {}");
  c.eval("render = () => {}");
  begin();
  assert.equal(c.eval("fundsSupport() + fundsNews()"), "0");

  // A loan pays out once and is repaid with interest over four turns.
  let cash = c.eval("g.cash");
  c.eval("borrow(0.3); borrow(1); borrow(1)");
  assert.equal(c.eval("g.cash") - cash, c.eval("loanLimit()"));
  assert.equal(c.eval("g.ap"), 9);
  c.eval("var paid = 0; for (let i = 0; i < 6; i++) { const had = g.cash; fundsNews(); paid += had - g.cash; }");
  assert.ok(Math.abs(c.eval("paid") / c.eval("loanLimit()") - 1.1) < 0.001);
  assert.equal(c.eval("g.funds.loan"), null);
  // Missing a payment costs momentum and raises the rest.
  c.eval("borrow(0.5); var due = g.funds.loan.due; g.cash = 0; g.m = 0");
  assert.match(c.eval("fundsNews()"), /miss a loan payment/);
  assert.equal(c.eval("g.m + ' ' + g.funds.loan.left + ' ' + (g.funds.loan.due === Math.round(due * 1.1))"), "-3 4 true");
  c.eval("repayLoan()");
  assert.ok(c.eval("!!g.funds.loan"));
  c.eval("g.cash = 1e9; repayLoan()");
  assert.equal(c.eval("g.funds.loan"), null);
  // Every loan ends by Election Day.
  for (let t = 12; t < 19; t++) {
    c.eval(`g.t = ${t}; g.funds = null; borrow(1)`);
    if (t <= 16) assert.ok(c.eval("g.funds.loan.left") <= 18 - t);
    else assert.equal(c.eval("g.funds"), null, "No loan on turn " + t);
  }

  // Galas raise more and cost support, more so when voters want change. Picnics undo it, and time heals.
  begin();
  c.eval("g.mood.approval = 60; hostEvent(2)");
  assert.equal(c.eval("g.funds.touch + ' ' + g.ap"), "3 8");
  near(c.eval("fundsSupport()"), -0.0045);
  c.eval("g.mood.approval = 30");
  near(c.eval("fundsSupport()"), -0.01125);
  c.eval("hostEvent(0)");
  assert.equal(c.eval("g.funds.touch"), 1);
  c.eval("fundsNews(); fundsNews()");
  assert.equal(c.eval("g.funds.touch"), 0);
  c.eval("for (let i = 0; i < 5; i++) hostEvent(2)");
  assert.equal(c.eval("g.funds.touch"), 10);
  assert.ok(c.eval("eventRaise(0) < eventRaise(1) && eventRaise(1) < eventRaise(2)"));
  // A small-donor pledge rules out big donors.
  begin();
  c.eval("g.launchPlan = { ...g.launchPlan, money: [1, 0, 1, 1, 0] }; hostEvent(1); hostEvent(2)");
  assert.equal(c.eval("g.ap"), 9);
  c.eval("fundsDesk()");

  // Publishing needs a private poll that has you ahead, once per turn. It's checked a turn later.
  const publish = (lead, truth) => {
    begin();
    c.eval(`g.t = 13; g.rival = 'Jordan Reed'; g.surveyBook['${c.eval("g.year")}-13-PA'] = { reports: [], internal: { v: [${500 + lead * 500}, ${500 - lead * 500}], n: 1000, q: ${0.5 + lead / 2}, firm: -1, date: 'now' } };
      realPoll ??= poll; poll = (s) => s.code === 'PA' ? { v: [${500 + truth * 500}, ${500 - truth * 500}], n: 1000 } : realPoll(s); var had = g.cash; fundsDesk(); publishPoll('PA'); publishPoll('PA'); publishPoll('OH')`);
    return c.eval("[g.m, g.cash - had]");
  };
  c.eval("var realPoll");
  const close = publish(0.05, 0.02);
  assert.equal(close[0], 2);
  assert.match(c.eval("fundsNews()"), /backing up/);
  assert.equal(c.eval("g.m"), 2);
  const wide = publish(0.3, 0.3);
  assert.equal(wide[0], 1);
  near(wide[1], close[1] / 2);
  assert.equal(publish(-0.05, 0).join(), "0,0");
  publish(0.05, -0.02);
  assert.match(c.eval("fundsNews()"), /looks wrong/);
  assert.equal(c.eval("g.m + ' ' + g.funds.doubted"), "-2 true");
  assert.equal(c.eval("pollWorth(0.05).m"), 1);
  c.eval("poll = realPoll");

  // It reaches the model, survives a reload, and clears for the next campaign. Older saves are fine.
  begin();
  c.eval("g.t = 12; g.rival = 'Jordan Reed'; var debtFreeShare = poll(states[38]).q; g.funds = { touch: 10 }");
  assert.ok(c.eval("poll(states[38]).q") < c.eval("debtFreeShare") - 0.01);
  c.eval("borrow(0.25); settle()");
  const again = loadGame(c.eval("JSON.stringify(g)"));
  assert.equal(again.eval("g.funds.touch + ' ' + g.funds.loan.left"), "9 3");
  again.eval("fundsDesk(); delete g.funds; settle(); fundsDesk(); g.done = true; cycle()");
  assert.equal(again.eval("g.funds"), null);
});

test("The media tour pays out by audience and slips cost momentum", () => {
  const c = loadGame();
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + " is not " + b);
  const begin = () => c.eval("start(0, 0, 0, 15, 0, 0, 1, 1, false, {}); g.cash = scaleCash(9000); g.ap = 9; g.m = 0; g.interview = null");
  c.eval("render = () => {}; var realRandom = Math.random; var draw = (r) => { Math.random = r == null ? realRandom : () => r; }");
  begin();
  assert.equal(c.eval("tourSupport(counties[0]) + tourTurnout(counties[0]) + bookRisk() + bookStory()"), 0);

  // One book, early only. The advance is personal money until you give it.
  const cash = c.eval("g.cash");
  c.eval("publishBook(2); publishBook(0)");
  assert.equal(c.eval("g.book.kind + ' ' + g.ap + ' ' + g.m"), "2 8 5");
  assert.equal(c.eval("g.cash"), cash);
  c.eval("giveAdvance(); giveAdvance()");
  assert.equal(c.eval("g.cash") - cash, c.eval("bookAdvance(2)"));
  assert.equal(c.eval("g.m"), 4);
  assert.ok(c.eval("bookRisk() > 0 && surpriseStories().some((x) => x.includes('memoir'))"));
  begin();
  c.eval("g.t = 3; publishBook(0)");
  assert.equal(c.eval("g.book"), undefined);
  assert.ok(c.eval("[0, 1, 2].every((i) => { g.standing = 0; const low = bookAdvance(i); g.standing = 2; return bookAdvance(i) > low; })"));

  // One appearance per turn, shared with interviews, and each show once.
  begin();
  c.eval("draw(0); appear(1); appear(2); interview(2); draw()");
  assert.equal(c.eval("tourAppearances().length + ' ' + g.ap"), "1 8");
  c.eval("g.t++; appear(1); draw(0.999); appear(0); draw()");
  assert.equal(c.eval("tourAppearances().map((x) => x.i + ':' + x.ok).join()"), "1:true,0:false");
  assert.equal(c.eval("g.m"), -3, "A slip costs what the card says");

  // Every show pays only where its audience is common, and a slip pays nothing.
  for (let i = 0; i < 5; i++) {
    c.eval(`g.tour = { shows: [{ i: ${i}, ok: true }], drives: 0 }; var paid = counties.map(tourSupport)`);
    near(c.eval("Math.max(...paid)"), c.eval(`shows[${i}].gain`));
    assert.equal(c.eval("Math.min(...paid)"), 0);
    assert.ok(c.eval(`showOdds(shows[${i}]) > 0 && showOdds(shows[${i}]) < 1`));
    c.eval(`g.tour.shows[0].ok = false`);
    assert.equal(c.eval("Math.max(...counties.map(tourSupport))"), 0);
  }

  // Campus drives find votes among the young and cost support among seniors, twice at most.
  begin();
  c.eval("campusDrive(); campusDrive(); campusDrive()");
  assert.equal(c.eval("g.tour.drives + ' ' + g.ap"), "2 7");
  near(c.eval("Math.max(...counties.map(tourTurnout))"), 0.04);
  near(c.eval("Math.min(...counties.map(tourSupport))"), -0.008);
  c.eval("g.t = 12; g.rival = 'Jordan Reed'; var utah = states[codes.indexOf('UT')], withDrive = poll(utah).q; g.tour = null");
  assert.ok(c.eval("withDrive > poll(utah).q"));

  // Reloads keep it, the fall starts fresh, and older saves are fine.
  begin();
  c.eval("draw(0); publishBook(1); appear(3); draw(); tourDesk()");
  const again = loadGame(c.eval("JSON.stringify(g)"));
  assert.equal(again.eval("g.book.kind + ' ' + tourAppearances().length"), "1 1");
  c.eval(`g.t = 11; g.convention = true; g.primary = { CA: { a: [3000, 766, 0, 0, 0, 0, 0], v: [3000, 766, 0, 0, 0, 0, 0], n: 3766, y: 3000, q: 0.8, won: 3000, rows: [] } }; nominate(0)`);
  assert.equal(c.eval("g.tour + ' ' + g.book.kind"), "null 1");
  c.eval("tourDesk(); delete g.book; delete g.tour; settle(); tourDesk()");
  c.eval("g.done = true; cycle()");
  assert.equal(c.eval("g.book"), null);
});

test("An October surprise strikes every fall and responses match their odds", () => {
  const c = loadGame();
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + " is not " + b);
  const begin = (party = 0) => c.eval(`start(${party}, 0, 0, 15, 0, 0, 1, 1, false, {}); g.t = 12; g.rival = 'Jordan Reed'; g.cash = scaleCash(20000); g.ap = 4; g.m = 0; g.staff = []; g.boost = {}`);
  c.eval("var draw = (r) => { globalThis.realRandom ??= Math.random; Math.random = r == null ? realRandom : () => r; }; render = () => {}");

  // Exactly one per fall, on one of two dates, and every kind turns up.
  const seen = new Set(), dates = new Set();
  for (let i = 0; i < 60; i++) {
    begin(i % 2);
    c.eval("var struck = []; for (g.t = 12; g.t <= 18; g.t++) if (strikeSurprise()) struck.push(g.t)");
    assert.equal(c.eval("struck.length"), 1);
    seen.add(c.eval("g.surprise.kind"));
    dates.add(c.eval("struck[0]"));
    assert.ok(!c.eval("g.surprise.headline").includes("NAME") && !/assassin|shot/i.test(c.eval("g.surprise.headline")));
  }
  assert.equal([...seen].sort().join(), "crash,them,war,you");
  assert.equal([...dates].sort().join(), "16,17");

  // Each option does exactly what its card says, win or lose, and charges what it lists.
  for (const kind of ["you", "them", "crash", "war"])
    for (const party of [0, 1])
      for (let i = 0; i < 3; i++)
        for (const roll of [0, 0.999]) {
          begin(party);
          c.eval(`g.t = 16; g.presidentParty = 1; g.surprise = { kind: '${kind}', turn: 16, proof: 0.5, headline: 'Test' }; g.surprise.effect = surpriseSilence(); surpriseDesk(); var pick = surpriseOptions()[${i}], had = [g.ap, g.cash]; draw(${roll}); answerSurprise(${i}); draw()`);
          const worked = c.eval("pick.odds") > roll;
          near(c.eval("g.surprise.effect"), c.eval(worked ? "pick.win" : "pick.lose"));
          assert.equal(c.eval("had[1] - g.cash"), c.eval("pick.cash || 0"));
          assert.equal(c.eval("g.ap"), c.eval("pick.ap === 'all' ? 0 : had[0] - (pick.ap || 0)"));
          const effect = c.eval("g.surprise.effect");
          c.eval("answerSurprise(1)");
          assert.equal(c.eval("g.surprise.effect"), effect, "One response only");
        }

  // The president's party pays for a crash. Doing nothing locks in when the turn ends.
  begin(1);
  c.eval("g.t = 16; g.presidentParty = 1; g.surprise = { kind: 'crash', turn: 16, proof: 0, headline: 'Test' }; var mine = surpriseSilence(); g.presidentParty = 0; var theirs = surpriseSilence()");
  assert.ok(c.eval("mine < 0 && theirs > 0 && mine === -theirs"));
  c.eval("g.surprise.effect = theirs; settle()");
  assert.equal(c.eval("g.surprise.answer.name"), "Said nothing");

  // A communications director softens the damage, and the effect reaches the November model.
  begin();
  c.eval("g.t = 16; g.surprise = { kind: 'you', turn: 16, proof: 0.5, headline: 'Test', effect: -2 }; var hurt = poll(states[38]).q; g.surprise.effect = 0; var fine = poll(states[38]).q; g.staff = [2]");
  assert.ok(c.eval("fine - hurt > 0.015 && fine - hurt < 0.025"));
  assert.equal(c.eval("surpriseSilence()"), -1.5);

  // A failed denial costs a third of your backers, at most three, weakest first, and voids what you promised them.
  begin();
  c.eval(`g.t = 16; g.surprise = { kind: 'you', turn: 16, proof: 0.5, headline: 'Test', effect: -2 };
    var backers = g.offices.flat().filter((x) => allied(x)).slice(0, 7); backers.forEach((x, i) => { x.backing = true; x.contact = i; x.carried = i === 0; });
    commitments().push({ kind: 'role', role: 'Energy', label: 'Energy nomination', name: backers[0].name, code: backers[0].code, i: 0, j: 0, gain: 0.04 });
    var gain0 = endorsementGain(backers[0]), all = backers.reduce((t, x, i) => t + (i < 3 ? endorsementGain(x) * (i ? 1 : 0.5) : 0), 0);
    draw(0.999); answerSurprise(1); draw()`);
  assert.equal(c.eval("backers.map((x) => +x.backing).join('')"), "0001111");
  assert.equal(c.eval("commitments().length"), 0);
  near(-c.eval("Object.values(g.boost).reduce((a, b) => a + b, 0)"), c.eval("all"));

  // Without enough moves or cash, a response isn't offered.
  begin();
  c.eval("g.t = 16; g.surprise = { kind: 'crash', turn: 16, proof: 0, headline: 'Test', effect: 0 }; g.ap = 1; answerSurprise(0)");
  assert.equal(c.eval("g.surprise.answer"), undefined);

  // It survives a reload, older saves get one too, and it clears for the next campaign.
  const again = loadGame(c.eval("JSON.stringify(g)"));
  assert.equal(again.eval("g.surprise.kind"), "crash");
  again.eval("render(); surpriseDesk(); delete g.surprise; settle(); render()");
  assert.equal(again.eval("!!g.surprise && surpriseAlert().includes('October surprise')"), true);
  again.eval("g.done = true; cycle()");
  assert.equal(again.eval("g.surprise"), null);
});

test("Rally crowds follow the place, the candidate and the weather", () => {
  const c = loadGame();
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + " is not " + b);
  const begin = (state = "PA") => c.eval(`start(0, 0, 0, 15, 0, 0, 1, 1, false, {}); g.t = 12; g.rival = 'Jordan Reed'; g.cash = scaleCash(9000); g.ap = 9; g.m = 0; g.fatigue = 0; g.boost = {}; choose(codes.indexOf('${state}'))`);
  begin();
  const here = "states[stateIndex]";

  // Interest grows with population and momentum, and a second rally in one turn draws less.
  const base = c.eval(`rallyInterest(${here})`);
  assert.ok(c.eval("rallyInterest(states[codes.indexOf('WY')])") < base);
  c.eval("g.m = 8");
  assert.ok(c.eval(`rallyInterest(${here})`) > base);
  c.eval("g.m = 0; g.rallied = { turn: g.t, states: ['PA'] }");
  near(c.eval(`rallyInterest(${here})`) / base, 0.7);
  c.eval("g.rallied.turn = g.t - 1");
  near(c.eval(`rallyInterest(${here})`), base);

  // Full houses help, near-empty ones hurt, and small rooms make no news.
  assert.equal(c.eval(`[0, 1, 2].map((v) => rallyResult(v, ${here}, null, 1e6).news).join()`), "0,1,2");
  assert.equal(c.eval(`[0, 1, 2].map((v) => rallyResult(v, ${here}, null, 100).news + 0).join()`), "0,-1,-2");
  assert.equal(c.eval(`rallyResult(2, ${here}, null, 9000).news`), 0);
  assert.equal(c.eval(`rallyResult(0, ${here}, null, 1e6).crowd`), 1500);
  // The same small crowd moves the same number of voters or fewer in a bigger room.
  assert.ok(c.eval(`rallyResult(0, ${here}, null, 1500).gain >= rallyResult(2, ${here}, null, 1500).gain`));

  // A rally charges once, pays out what it says and can't be undone.
  const before = c.eval("[g.cash, g.ap, g.fatigue]");
  c.eval("var realRandom = Math.random; Math.random = () => 0.5; rallyStorm = () => false; var plan = rallyResult(2, states[stateIndex], undefined, rallyInterest(states[stateIndex])); rallyDesk(); holdRally(2); Math.random = realRandom");
  assert.equal(before[0] - c.eval("g.cash"), c.eval("venueCost(2)"));
  assert.equal(c.eval("g.ap + ' ' + g.fatigue"), before[1] - 1 + " " + (before[2] + 2));
  near(c.eval("g.boost.PA"), c.eval("plan.gain"));
  assert.equal(c.eval("g.m"), c.eval("plan.news"));
  assert.equal(c.eval("lastActionUndo"), null);

  // Bad weather halves an outdoor crowd and leaves the arena alone.
  begin("WY");
  c.eval("var calm = JSON.stringify(g)");
  const crowd = (v, storm) => {
    c.eval(`g = JSON.parse(calm); rallyStorm = () => ${storm}; Math.random = () => 0.5; holdRally(${v}); Math.random = realRandom`);
    return c.eval("g.boost.WY");
  };
  assert.ok(Math.abs(crowd(1, true) / crowd(1, false) - 0.5) < 0.001);
  near(crowd(2, true), crowd(2, false));
  assert.ok(c.eval("states.every((s) => { const f = rallyForecast(s); return f.chance >= 0.05 && f.chance <= 0.6; })"));

  // County rallies stay local. No money, no moves or a finished vote means no rally.
  begin();
  c.eval("choose(stateIndex, 0); rallyDesk(); holdRally(0)");
  assert.equal(c.eval("Object.keys(g.boost).join() === states[stateIndex].cs[0].id"), true);
  begin();
  c.eval("g.cash = 0; holdRally(0); g.cash = 1e6; g.ap = 0; holdRally(0); g.ap = 4; holdRally(9); g.final.PA = poll(states[stateIndex]); holdRally(0)");
  assert.equal(c.eval("Object.keys(g.boost).length"), 0);

  // Older saves have no rally record.
  begin();
  c.eval("delete g.rallied; rallyDesk(); action(0); settle(); render()");
});

test("Focus groups give a rough read and messages carry the real effect", () => {
  const c = loadGame();
  const begin = () => c.eval("start(0, 0, 0, 15, 0, 0, 1, 1, false, {}); g.cash = scaleCash(9000); g.ap = 9; g.m = 0; g.staff = []");
  begin();
  assert.equal(c.eval("messageSupport(counties[0]) + messageNews()"), "0");

  // Every group has three issues, with one strong, one fair and one weak.
  for (let k = 0; k < 6; k++) {
    assert.equal(c.eval(`new Set(focusIssues(${k}).map((x) => x.issue)).size`), 3);
    assert.equal(c.eval(`focusTruth(${k}).slice().sort().join()`), "0.15,0.5,1");
  }
  const orders = new Set();
  for (let i = 0; i < 12; i++) {
    begin();
    orders.add(c.eval("focusTruth(0).join()"));
  }
  assert.ok(orders.size > 1, "The answer changes between campaigns");

  // A message needs research first. Sessions cost an action and money.
  begin();
  c.eval("runMessage(0, 0)");
  assert.equal(c.eval("focusMessages().length"), 0);
  const cash = c.eval("g.cash");
  c.eval("runFocus(0); runFocus(99)");
  assert.equal(c.eval("g.ap"), 8);
  assert.equal(cash - c.eval("g.cash"), c.eval("focusFee()"));

  // One reading stays within its stated range. Repeats and a pollster narrow it.
  const wide = c.eval("focusRead(0).blur");
  assert.ok(c.eval("focusRead(0).strengths.every((x, i) => Math.abs(x - focusTruth(0)[i]) <= focusRead(0).blur)"));
  assert.ok(c.eval("Math.abs(focusRead(0).q - groupSupport(0)) <= focusRead(0).wide"));
  c.eval("runFocus(0)");
  assert.ok(c.eval("focusRead(0).blur") < wide);
  c.eval("g.staff = [1]; runFocus(1)");
  assert.equal(c.eval("focusRead(1).blur"), wide / 2);
  // A single session can point to the wrong issue.
  let wrong = 0;
  for (let i = 0; i < 100; i++) {
    begin();
    wrong += c.eval("runFocus(2); focusTruth(2)[leaderIndex(focusRead(2).strengths)] < 1 ? 1 : 0");
  }
  assert.ok(wrong > 0 && wrong < 40, wrong + " of 100 misled");

  // A message on your own side costs no momentum. Switching sides does, and breaks a signature issue.
  begin();
  c.eval("g.signatures = []; runFocus(0); runFocus(1); runFocus(2); var pick0 = focusIssues(0)[0]; g.platform[pick0.issue] = pick0.side; runMessage(0, 0)");
  assert.equal(c.eval("g.m + ' ' + switchCost(0, pick0)"), "0 null");
  c.eval("var pick1 = focusIssues(1)[1]; g.platform[pick1.issue] = -pick1.side; g.signatures = [{ issue: pick1.issue, side: -pick1.side }]; var price1 = switchCost(1, pick1)");
  assert.equal(c.eval("price1.signature && g.platform[pick1.issue] === -pick1.side"), true, "Looking at the cost changes nothing");
  c.eval("focusDesk(); runMessage(1, 1)");
  assert.equal(c.eval("g.m + ' ' + g.signatures[0].broken"), "-1 true");
  c.eval("runMessage(2, 0); runMessage(0, 1)");
  assert.equal(c.eval("focusMessages().length"), 2, "Two messages at most, one per group");

  // Effects match the listed limits and reach the model.
  assert.ok(c.eval("counties.every((x) => { const e = messageEffect(0, 1, x); return e <= 0.02 && e >= -0.006; })"));
  begin();
  c.eval("g.t = 12; g.rival = 'Jordan Reed'; runFocus(0); var wv = states[codes.indexOf('WV')]; var q0 = poll(wv).q; g.focus.messages = [{ k: 0, issue: 4, side: 1, strength: 1, turn: 12 }]");
  assert.ok(c.eval("poll(wv).q > q0 + 0.008"));

  // Results arrive once, a turn later. Messages end at the nomination and survive a reload until then.
  assert.match(c.eval("messageNews()"), /is a hit with rural voters/);
  assert.equal(c.eval("messageNews()"), "");
  const again = loadGame(c.eval("render(); JSON.stringify(g)"));
  assert.equal(again.eval("focusMessages().length"), 1);
  again.eval("focusDesk(); dropMessage(0)");
  assert.equal(again.eval("focusMessages().length"), 0);
  begin();
  c.eval(`g.focus = { reads: {}, messages: [{ k: 0, issue: 4, side: 1, strength: 1 }] }; g.t = 11; g.convention = true;
    g.primary = { CA: { a: [3000, 766, 0, 0, 0, 0, 0], v: [3000, 766, 0, 0, 0, 0, 0], n: 3766, y: 3000, q: 0.8, won: 3000, rows: [] } }; nominate(0)`);
  assert.equal(c.eval("g.t + ' ' + g.focus"), "12 null");
  // Older saves have no focus groups.
  c.eval("delete g.focus; settle(); render(); focusDesk()");
});

test("The vice presidential shortlist rewards homework", () => {
  const c = loadGame();
  // At the convention with a majority, and 21% of delegates for each of two rivals.
  const begin = (mine = 2200) => c.eval(`start(0, 0, 0, 15, 0, 0, 1, 1, false, {}); g.t = 11; g.convention = true; g.ap = 4; g.m = 0; g.cash = scaleCash(5000); g.floorPlan = 1;
    g.primary = { CA: { a: [${mine}, 783, 783, 0, 0, 0, 0], v: [${mine}, 783, 783, 0, 0, 0, 0], n: ${mine + 1566}, y: ${mine}, q: 0.58, won: ${mine}, rows: [] } }`);
  begin();

  // Three slots, no strangers.
  c.eval("['p0', 'p1', 'p2', 'p3', 'p99', '3-0'].forEach(vpToggle)");
  assert.equal(c.eval("vpList().join()"), "p0,p1,p2");
  c.eval("vpToggle('p2')");
  assert.equal(c.eval("vpList().length"), 2);

  // Vetting costs money and an interview costs an action, once each.
  const cash = c.eval("g.cash");
  c.eval("vpVet('p0'); vpVet('p0'); vpInterview('p0'); vpInterview('p0'); vpVet('p4')");
  assert.equal(c.eval("g.ap"), 3);
  assert.equal(cash - c.eval("g.cash"), c.eval("vpFee()"));
  assert.ok(c.eval("vpCard('p0').includes('✓ Vetted') && vpCard('p0').includes('✓ Interviewed')"));

  // Rivals still in the race wait until the convention.
  c.eval("g.convention = false; g.t = 5; g.people[1].active = true; vpVet('p1'); vpInterview('p1')");
  assert.equal(c.eval("g.ap + ' ' + vpSeen('p1').vetted"), "3 undefined");
  c.eval("ticketDesk()");

  // Officials join only after endorsing you, never from home or with a Cabinet promise, and never have a hidden problem.
  begin();
  const seat = c.eval("var seat = g.offices.flat().find((x) => allied(x) && x.role === 'Governor' && !x.id.startsWith('15-')); seat.id");
  assert.equal(c.eval("vpPerson(seat.id)"), null);
  c.eval("seat.backing = true; var local = g.offices[15].find((x) => allied(x) && x.role !== 'House 1'); local.backing = true");
  assert.equal(c.eval("vpPerson(local.id)"), null);
  assert.equal(c.eval("vpPerson(seat.id).risk + ' ' + !!vpProblem(vpPerson(seat.id))"), "0 false");
  c.eval("commitments().push({ kind: 'role', role: 'Energy', name: seat.name, code: seat.code, i: 0, j: 0 })");
  assert.equal(c.eval("vpPerson(seat.id)"), null);
  c.eval("commitments().pop()");

  // An official wins nomination alongside you, and a successor takes the seat if you win.
  c.eval("vpToggle(seat.id); render(); nominate(seat.id)");
  assert.equal(c.eval("g.t + ' ' + (g.mate === seat.name) + ' ' + (g.ticket === seat.code) + ' ' + g.running.home"), "12 true true 0.035");
  c.eval("ticketDesk(); seatVicePresident()");
  assert.notEqual(c.eval("seat.name"), c.eval("g.mate"));
  // They bring no delegates to a contested ballot.
  begin(1700);
  c.eval("g.season = false; seat = g.offices.flat().find((x) => allied(x) && x.role === 'Senator' && !x.id.startsWith('15-')); seat.backing = true; vpToggle(seat.id); render()");
  assert.ok(c.eval("vpCard(seat.id).includes('no delegates') && vpCard(seat.id).includes('2.5 points')"));

  // Passing over a strong runner-up costs momentum.
  const pick = (key, share) => {
    begin();
    c.eval(`g.people.forEach((p) => (p.trust = 90)); g.primary.CA.a[1] = ${share}`);
    c.eval(`nominate('${key}')`);
    return c.eval("g.m");
  };
  assert.equal(pick("p0", 1100) - pick("p4", 1100), 3 - 1 + 2);
  assert.equal(pick("p0", 400) - pick("p4", 400), 1);

  // An unvetted problem hurts far more than one you prepared for.
  const fall = (vet) => {
    begin();
    c.eval("g.people[0].trust = 40; g.people[0].risk = 'a disputed travel bill'; g.year = 2028");
    c.eval("for (g.year = 2028; !vpProblem(vpPerson('p0')); g.year += 4);");
    if (vet) c.eval("vpToggle('p0'); vpVet('p0'); g.people[0].trust = 100");
    c.eval("nominate('p0'); var start0 = g.m; var fallNews = []; for (g.t = 12; g.t < 18; g.t++) fallNews.push(ticketNews()); ticketDesk()");
    return c.eval("[start0, g.m - g.running.ready - start0, g.running.home, fallNews.join('')]");
  };
  const blind = fall(false), ready = fall(true);
  assert.equal(blind[1], -6);
  assert.equal(blind[2], 0.015);
  assert.match(blind[3], /disputed travel bill.*debate|debate.*disputed travel bill/);
  assert.equal(ready[1] + 0, 0);
  assert.equal(ready[2], 0.035);
  assert.equal(blind[0] - ready[0], 1);

  // It feeds the November model, survives a reload and clears for the next campaign.
  begin();
  c.eval("nominate('p0'); var home = states[codes.indexOf(g.ticket)]; var high = poll(home).q; g.running.home = 0.015");
  assert.ok(c.eval("high > poll(home).q"));
  c.eval("settle(); render()");
  const again = loadGame(c.eval("JSON.stringify(g)"));
  assert.equal(again.eval("g.running.name"), c.eval("g.mate"));
  // Older saves have a running mate but no details.
  again.eval("delete g.running; delete g.vp; settle(); render(); ticketDesk()");
  again.eval("g.done = true; cycle()");
  assert.equal(again.eval("vpList().length + ' ' + g.running"), "0 null");
});

test("Senior staff trade a strength for a drawback and a salary", () => {
  const c = loadGame();
  const begin = (p = 0) => c.eval(`start(${p}, 0, 0, 15, 0, 0, 1, 1, false, {}); g.cash = scaleCash(5000); g.ap = 9; g.m = 0`);
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + " is not " + b);
  begin();
  assert.equal(c.eval("teamSize() + teamSupport(counties[0], true) + teamBonus('news') + teamBonus('donors', 1)"), 1, "No staff, no effect");

  // A hire costs an action and a fee. One person per job, two liaisons at most.
  const cash = c.eval("g.cash");
  c.eval("hireTeam('press', 0); hireTeam('press', 1)");
  assert.equal(c.eval("g.team.press + ' ' + g.ap"), "0 8");
  assert.equal(cash - c.eval("g.cash"), c.eval("teamFee()"));
  c.eval("hireTeam('liaison', 0); hireTeam('liaison', 0); hireTeam('liaison', 2); hireTeam('liaison', 3)");
  assert.equal(c.eval("teamLiaisons().join()"), "0,2");
  c.eval("hireTeam('liaison', 99); hireTeam('nobody', 0)");
  assert.equal(c.eval("teamSize()"), 3);

  // Letting someone go costs momentum and frees the job.
  c.eval("fireTeam('press', 1); fireTeam('press', 0)");
  assert.equal(c.eval("teamSize() + ' ' + g.m"), "2 -1");
  c.eval("hireTeam('press', 1)");
  assert.equal(c.eval("g.team.press"), 1);

  // Every listed effect is real.
  const interview = (hire) => {
    begin();
    if (hire != null) c.eval(`hireTeam('press', ${hire})`);
    c.eval("interview(2)");
    return c.eval("g.m");
  };
  assert.equal(interview(0) - interview(null), Math.max(-1, -interview(null)));
  assert.equal(interview(1) - interview(null), 1);
  assert.ok(c.eval("teamJobs.press.people[0].news < 0 && teamJobs.press.people[1].news > 0"));
  begin();
  const plain = c.eval("[fundraiseAmount(), pacAmount(), campaignEffects().shared]");
  c.eval("hireTeam('political', 1)");
  near(c.eval("fundraiseAmount()") / plain[0], 0.85);
  near(c.eval("pacAmount()") / plain[1], 0.85);
  c.eval("choose(15, 0); action(2)");
  near(c.eval("g.field[states[15].cs[0].id]"), 0.14); // This background starts at 11%.
  begin();
  c.eval("var x = g.offices[15].findIndex((o) => allied(o)); meet(15, x)");
  const trust = c.eval("g.offices[15][x].contact");
  begin();
  c.eval("hireTeam('political', 0); meet(15, g.offices[15].findIndex((o) => allied(o)))");
  assert.equal(c.eval("g.offices[15][x].contact"), trust + 1);
  near(c.eval("teamSupport(counties[0], false)"), -0.004);
  assert.equal(c.eval("teamSupport(counties[0], true)"), 0);

  // Liaisons move the counties they say they do, within their limits.
  begin();
  for (let k = 0; k < 6; k++) {
    const row = c.eval(`JSON.stringify(counties.map((x) => liaisonEffect(${k}, x)))`);
    const all = JSON.parse(row);
    assert.ok(Math.max(...all) <= 0.009 && Math.min(...all) >= -0.006);
    assert.ok(Math.abs(c.eval(`liaisonStates(${k}).nation`)) < 0.006);
  }
  c.eval("g.t = 12; g.rival = 'Jordan Reed'");
  const votes = c.eval("poll(states[codes.indexOf('WV')]).q");
  c.eval("hireTeam('liaison', 0)");
  assert.ok(c.eval("poll(states[codes.indexOf('WV')]).q") > votes + 0.004, "Rural outreach helps in West Virginia");

  // Payroll is due every turn, and unpaid staff quit.
  begin();
  c.eval("hireTeam('press', 0); hireTeam('liaison', 1); var purse = g.cash; payTeam()");
  assert.equal(c.eval("purse - g.cash"), c.eval("2 * teamSalary()"));
  c.eval("g.cash = teamSalary(); g.m = 0");
  assert.match(c.eval("payTeam()"), /quits over missed pay/);
  assert.equal(c.eval("teamSize() + ' ' + g.cash + ' ' + g.m"), "1 0 -1");
  c.eval("g.cash = scaleCash(5000); settle(); render(); staffDesk(); war()");

  const spring = c.eval("teamSalary()");
  assert.equal(c.eval("g.t = 12; teamSalary()"), 4 * spring, "Pay rises after the nomination");
  c.eval("g.t = 1");

  // Staff survive a reload and leave when the campaign ends.
  const again = loadGame(c.eval("JSON.stringify(g)"));
  assert.equal(again.eval("teamSize()"), 1);
  again.eval("g.done = true; cycle()");
  assert.equal(again.eval("teamSize()"), 0);
});

test("Candidates defend their own seat in the midterms", () => {
  const c = loadGame();
  const open = (party, code, resume, career = null, config = "") =>
    c.eval(`startWithMidterm(${party}, 0, 0, codes.indexOf("${code}"), 0, 0, 1, 1, false, { name: "Pat Doe", launchPlan: { resume: ${resume}, career: ${JSON.stringify(career)}, place: 0, county: 0, timing: 0 }${config} })`);
  const night = (real = true) => c.eval(`playMidterm(${real}); finishMidtermCount()`);
  const mine = () => c.eval("g.offices.flat().filter((x) => x.you).length");
  const totals = () => c.eval("['H', 'S', 'G'].map((k) => sum(chamber(k).seats, (x) => x)).join()");
  // Fix the luck so each result matches its forecast.
  const forced = (margin, real = true) => c.eval(`var plan = ownForecast; ownForecast = () => ${margin}; var spin = ownRules.luck; ownRules.luck = 0; playMidterm(${real}); finishMidtermCount(); ownForecast = plan; ownRules.luck = spin`);

  // Who has a race follows the real map.
  open(0, "AZ", 1);
  assert.equal(c.eval("ownIsUp() + ' ' + g.midterm.own.up.length"), "false 0", "Arizona had no Senate race in 2026");
  night();
  assert.equal(mine(), 1);
  assert.equal(c.eval("g.midterm.races.filter((r) => r.you).length"), 0);
  open(1, "SC", 1);
  assert.equal(c.eval("ownIsUp() + ' ' + g.midterm.own.off.length"), "true 1");
  c.eval("pickOwnSeat(g.midterm.own.off[0])");
  assert.equal(c.eval("ownIsUp()"), false, "A senator can hold the seat that isn't up");
  open(0, "KY", 0);
  assert.equal(c.eval("ownIsUp()"), false, "Kentucky elects governors in odd years");
  open(0, "FL", 1);
  assert.equal(c.eval("ownIsUp()"), true, "Special elections count");
  for (const resume of [2, 3, 5, 6, 7, 8, 9, 10]) {
    open(0, "IA", resume);
    assert.equal(c.eval("g.midterm.own"), undefined);
  }
  open(0, "IA", 0, [[0, 4, 2018]]);
  assert.equal(c.eval("g.midterm.own"), undefined, "Former governors have no seat");
  open(0, "DC", 5);
  night();

  // House members must run. Everyone else may step down.
  open(0, "IA", 4);
  c.eval("pickOwnEffort(3)");
  assert.equal(c.eval("g.midterm.own.effort"), 0);
  c.eval("pickOwnSeat(g.midterm.own.up[2])");
  night();
  assert.equal(c.eval("g.midterm.races.find((r) => r.you).j"), c.eval("g.midterm.own.up[2]"));

  // Winning keeps the seat, adds momentum and leaves every other race real.
  open(0, "IA", 0);
  const m = c.eval("g.m");
  forced(12);
  assert.equal(c.eval("g.offices[codes.indexOf('IA')][0].name"), "Pat Doe");
  assert.equal(totals(), "435,100,50");
  assert.equal(c.eval("chamber('S').seats.join() + ' ' + chamber('H').seats.join() + ' ' + chamber('G').seats.join()"), "56,44 260,175 30,20");
  c.eval("finishMidterm()");
  assert.equal(c.eval("g.m") - m, 3);
  assert.equal(c.eval("canTalk(g.offices[codes.indexOf('IA')][0])"), false);
  assert.match(c.eval("g.announcement"), /· Governor Pat Doe/);

  // Losing costs momentum, influence, home support and the title.
  open(0, "IA", 0);
  const before = c.eval("[g.m, insiderPoints(), g.boost.IA || 0]");
  forced(-3);
  assert.equal(c.eval("g.offices[codes.indexOf('IA')][0].name"), "Blair Ibarra");
  assert.equal(mine(), 0);
  assert.equal(c.eval("chamber('G').seats.join()"), "29,21");
  c.eval("finishMidterm()");
  const after = c.eval("[g.m, insiderPoints(), g.boost.IA || 0]");
  assert.equal(after[0] - before[0], -4);
  assert.equal(after[1] - before[1], -3);
  assert.ok(Math.abs(after[2] - before[2] + 0.02) < 1e-9);
  assert.match(c.eval("g.announcement"), /Former governor Pat Doe/);
  assert.equal(c.eval("g.history.filter((h) => h === g.announcement).length"), 1);

  // Each choice pays its listed price.
  open(0, "IA", 0);
  const cash = c.eval("g.cash"), plain = c.eval("ownForecast(5)");
  c.eval("pickOwnEffort(1)");
  assert.equal(c.eval("ownForecast(5)") - plain, 4);
  forced(5);
  assert.equal(cash - c.eval("g.cash"), c.eval("scaleCash(ownRules.hardCost)"));
  open(0, "IA", 0);
  c.eval("pickOwnEffort(3)");
  night();
  assert.equal(mine(), 0);
  assert.equal(c.eval("g.offices[codes.indexOf('IA')][0].name"), "Val Sorensen");
  assert.equal(c.eval("heldTitle('Governor')"), "Governor");
  c.eval("finishMidterm()");
  assert.equal(c.eval("heldTitle('Governor')"), "Former governor");

  // Taking a race from a senator who ran for governor leaves them in the Senate.
  open(0, "MN", 0);
  forced(8);
  assert.equal(c.eval("g.offices[codes.indexOf('MN')][1].name"), "Dylan Ibarra");

  // Every office, state and world finishes with full chambers and a valid row.
  c.eval("var draws = render; render = () => {}");
  for (let n = 0; n < 60; n++) {
    const code = c.eval(`codes.filter((x) => x !== 'DC')[${(n * 7) % 50}]`);
    open(n % 2, code, [0, 1, 4][n % 3], null, n % 4 === 3 ? ", world: 2, worldSeed: 5" : "");
    c.eval(`pickOwnEffort(${n % 4})`);
    night(n % 5 < 2);
    assert.equal(totals(), "435,100,50", code);
    assert.equal(c.eval("g.midterm.races.filter((r) => r.margin != null && (r.party !== 'R') !== r.margin > 0).length"), 0);
    assert.equal(c.eval("g.midterm.races.filter((r) => g.offices[codes.indexOf(r.code)][r.j].name !== r.name).length"), 0);
    c.eval("finishMidterm()");
  }
  c.eval("render = draws");

  // The seat passes to a successor when the next campaign starts, and survives a reload until then.
  open(0, "AZ", 1);
  night();
  c.eval("finishMidterm()");
  const again = loadGame(c.eval("JSON.stringify(g)"));
  assert.equal(again.eval("g.offices.flat().filter((x) => x.you).length"), 1);
  again.eval("g.insider.done = true; g.done = true; g.t = 11; cycle()");
  assert.equal(again.eval("g.offices.flat().filter((x) => x.you || x.name === 'Pat Doe').length"), 0);
});

test("Party insiders shape the calendar, convention and debates", () => {
  const c = loadGame();
  const open = (p, resume = 0) =>
    c.eval(`startWithMidterm(${p}, 0, 0, 15, 0, 0, 1, 1, false, {}); g.launchPlan = { resume: ${resume} }; playMidterm(true); finishMidterm()`);
  // Rig the draw so option `i` of every vote wins, as far as the list goes.
  const decide = (i) =>
    c.eval(`var real = insiderChances; insiderChances = (v) => v.options.map((_, k) => Number(k === Math.min(${i}, v.options.length - 1))); holdVotes(); insiderChances = real`);

  open(0);
  assert.equal(c.eval("insiderOpen()"), true);
  const veteran = c.eval("g.insider.points");
  open(0, 10);
  assert.ok(c.eval("g.insider.points") < veteran, "A newcomer has less influence");
  for (let r = 0; r < c.eval("resumes.length"); r++) assert.ok(c.eval(`insiderReach[${r}] > 0`));

  // Points raise the odds, can't be overspent and can be taken back.
  open(0);
  const odds = () => c.eval("insiderChances(insiderVotes()[0])[1]");
  const before = odds();
  c.eval("for (let i = 0; i < 40; i++) lobby('calendar', 1, 1)");
  assert.equal(c.eval("insiderLeft()"), 0);
  assert.ok(odds() > before + 0.2 && odds() < 1);
  c.eval("lobby('calendar', 1, -1); lobby('calendar', 2, -1)");
  assert.equal(c.eval("insiderLeft()"), 1);
  const cash = c.eval("g.cash");
  decide(0);
  assert.equal(c.eval("g.cash") - cash, c.eval("scaleCash(insiderRules.cash)"));
  assert.equal(c.eval("JSON.stringify(rounds) === JSON.stringify(calendars2028[0].rounds)"), true, "The real order stays put");

  // Every Democratic order keeps twelve rounds and all 51 contests, and survives a reload.
  for (let i = 1; i < 5; i++) {
    open(0);
    decide(i);
    assert.equal(c.eval("rounds[0].join()"), c.eval(`earlyOrders[${i}][1]`));
    assert.equal(c.eval("rounds.length + ' ' + new Set(rounds.flat()).size + ' ' + rounds.flat().length"), "12 51 51");
    assert.match(c.eval("roundTitle(calendarPlan().superTurn)"), /^Super Tuesday/);
    assert.match(c.eval("calendarNote()"), /simulated/);
    const again = loadGame(c.eval("JSON.stringify(g)"));
    assert.equal(again.eval("rounds[0].join()"), c.eval("rounds[0].join()"));
  }

  // Republicans move the winner-take-all date.
  const sweeps = (i) => {
    open(1);
    decide(i);
    return c.eval("states.filter((s) => broadWinner(s)).length");
  };
  const normal = sweeps(0);
  assert.ok(sweeps(1) > normal && sweeps(2) < normal);
  assert.equal(c.eval("rounds[0].join()"), "IA");

  // Debate rules change primary scores only.
  const scoreWith = (i, resume = 0) => {
    open(0, resume);
    decide(i);
    return c.eval("insiderDebateScore(8)");
  };
  assert.deepEqual([0, 1, 2, 3].map((i) => scoreWith(i)), [8, 6, 10, 8]);
  assert.equal(scoreWith(3, 10), 6);
  assert.equal(scoreWith(2), 10);
  c.eval("var book = nationwide; g.surveyBook = {}; nationwide(); Object.values(g.surveyBook)[0].q = 0.1");
  assert.equal(c.eval("missesDebate()"), true);
  c.eval("Object.values(g.surveyBook)[0].q = 0.2");
  assert.equal(c.eval("missesDebate()"), false);
  c.eval("g.t = 14");
  assert.equal(c.eval("insiderDebateScore(8) + ' ' + missesDebate()"), "8 false");

  // The host city helps after the nomination.
  open(0);
  decide(1);
  c.eval("g.boost = {}; var purse = g.cash; conventionHost()");
  assert.equal(c.eval("g.boost.MA"), 0.015);
  assert.ok(c.eval("g.cash > purse"));

  // Later campaigns and older saves use the standard rules.
  c.eval("g.done = true; g.t = 11; cycle()");
  assert.equal(c.eval("g.insider"), undefined);
  assert.equal(c.eval("insiderDebateScore(8) + ' ' + missesDebate() + ' ' + hostCity()"), "8 false undefined");
});

test("The opening midterm sets Congress, governors and the president's approval", () => {
  const c = loadGame();
  const open = (p = 0, config = "{}") => c.eval(`startWithMidterm(${p}, 0, 0, 15, 0, 0, 1, 1, false, ${config})`);
  const seats = (kind) => c.eval(`chamber("${kind}").seats.join()`);

  // Every known race matches a seat, and its margin agrees with who won it.
  open();
  assert.equal(c.eval("midtermOpen()"), true);
  assert.equal(c.eval("midtermStatewide.filter(([s, j, , , m]) => (g.offices[codes.indexOf(s)][j].party !== 'R') !== m > 0).length"), 0);
  assert.equal(c.eval("Object.entries(midtermHouse).filter(([s, rows]) => rows.length !== g.offices[codes.indexOf(s)].filter((x) => x.role.startsWith('House')).length).length"), 0);

  // The real night leaves every official in place.
  c.eval("var before = JSON.stringify(g.offices); playMidterm(true)");
  assert.equal(c.eval("JSON.stringify(g.offices) === before"), true);
  assert.equal(c.eval("g.midterm.races.length"), 71 + 435);
  assert.ok(c.eval("chamber('H').open") > 400, "Races are uncalled before polls close");
  assert.ok(c.eval("g.midterm.races.every((r) => r.at >= closing[r.code] && r.at <= midtermEnd)"));
  c.eval("while (g.midterm.hour < midtermEnd) midtermTick()");
  assert.equal(seats("H"), "260,175");
  assert.equal(seats("S"), "56,44");
  assert.equal(seats("G"), "30,20");
  assert.equal(c.eval("[chamber('S').gain, chamber('G').gain, chamber('H').gain].join()"), "9,6,45");
  assert.ok(c.eval("g.mood.approval >= 33 && g.mood.approval <= 47"));
  c.eval("finishMidterm()");
  assert.equal(c.eval("midtermOpen()"), false);
  assert.ok(c.eval("g.midterm.races.length") === 71 && c.eval("g.history.some((h) => h.startsWith('2026 · Midterms'))"));
  c.eval("midtermArchive()");

  // Simulated nights change winners but keep 100 senators, 50 governors and 435 House members.
  let changed = 0;
  for (let n = 0; n < 25; n++) {
    // Drawing every night is slow, so only the first three are drawn.
    if (n === 3) c.eval("var draws = render; render = () => {}");
    open(n % 2);
    c.eval("playMidterm(false); finishMidtermCount()");
    for (const [kind, total] of [["H", 435], ["S", 100], ["G", 50]])
      assert.equal(c.eval(`sum(chamber("${kind}").seats, (x) => x)`), total);
    assert.equal(c.eval("g.midterm.races.filter((r) => r.margin != null && (r.party !== 'R') !== r.margin > 0).length"), 0);
    assert.equal(c.eval("g.midterm.races.filter((r) => g.offices[codes.indexOf(r.code)][r.j].name !== r.name).length"), 0);
    changed += c.eval("g.offices.flat().map((x) => x.name + x.party).join() !== JSON.parse(before).flat().map((x) => x.name + x.party).join()") ? 1 : 0;
    // Senators who lose a race for governor keep their seats.
    assert.equal(c.eval("g.offices[codes.indexOf('MN')].filter((x) => x.name === 'Dylan Ibarra').length"), 1);
    c.eval("finishMidterm()");
  }
  assert.ok(changed > 20);

  // A better night for the president's party means higher approval.
  const average = (lead) => c.eval(`var t = 0; for (let n = 0; n < 40; n++) { startWithMidterm(1, 0, 0, 15, 0, 0, 1, 1, false, {}); var r = Math.random; Math.random = () => ${lead}; playMidterm(false); Math.random = r; t += g.mood.approval; } t / 40`);
  assert.ok(average(0.9) > average(0.1) + 5);
  c.eval('render = draws');

  // Randomized worlds simulate every race.
  open(0, "{ world: 2, worldSeed: 7 }");
  c.eval("playMidterm(true); finishMidtermCount()");
  assert.equal(c.eval("g.midterm.real"), false);
  assert.equal(c.eval("sum(chamber('H').seats, (x) => x)"), 435);
  // Refreshing in the middle of the night keeps the results.
  const saved = c.eval("g.midterm.hour = 21; JSON.stringify(g)");
  const again = loadGame(saved);
  assert.equal(again.eval("midtermOpen() && g.midterm.races.length === " + c.eval("g.midterm.races.length")), true);
  again.eval("resumeRun(); finishMidtermCount(); finishMidterm()");

  // Historical challenges and career starts skip it.
  open(0, "{ scenario: { year: 1980, title: '', code: 'PA' }, year: 1980 }");
  assert.equal(c.eval("g.midterm"), undefined);
  c.eval("startWithMidterm(0, 0, 0, 15, 0, 1, 1, 1, false, {})");
  assert.equal(c.eval("g.midterm"), undefined);
});

test("County returns add up, the night rewinds and the paper fits the result", () => {
  const c = loadGame();
  c.eval("startWithMidterm(0, 0, 0, 15, 0, 0, 1, 1, false, {}); playMidterm(true)");
  // Nothing is in at 7 p.m., counts only grow, and the last one matches the margin of every race.
  assert.equal(c.eval("nationCount(19).n"), 0);
  assert.ok(c.eval("[20, 21, 22, 23, 25, 28].every((h, i, a) => !i || nationCount(h).n > nationCount(a[i - 1]).n)"));
  assert.equal(c.eval("g.midterm.races.filter((r) => r.kind !== 'H').filter((r) => { const x = raceCount(r, 28); return x.left || x.rows.some((y) => y.blue < 0 || y.red < 0) || Math.abs((2 * x.blue / x.n - 1) * 100 - r.margin) > 0.05 || (x.blue > x.n - x.blue) !== r.margin > 0; }).length"), 0);
  assert.ok(c.eval("raceCount(g.midterm.races.find((r) => r.code === 'TX' && r.kind === 'S'), 21.5).left") > 1e6);
  // Rewinding changes what's called, not who won, and the campaign can still start.
  c.eval("finishMidtermCount(); var end = JSON.stringify(g.offices); scrubNight(21)");
  assert.ok(c.eval("chamber('H').open") > 50);
  assert.ok(c.eval("nightPage()").includes("Back to final results") && c.eval("nightPage()").includes("finishMidterm()"));
  for (const tab of [0, 1, 2]) for (const code of ["", "TX", "ME", "AK"]) c.eval(`pickMidtermTab(${tab}); focusMidterm("${code}"); nightPage()`);
  c.eval("toggleMidterm(); pause(); finishMidtermCount()");
  assert.equal(c.eval("JSON.stringify(g.offices) === end"), true);
  assert.equal(c.eval("makePaper().head"), "Blue tsunami", "2026’s real margins");
  assert.equal(c.eval("makePaper().date"), "Wednesday, November 4, 2026");
  assert.deepEqual([2026, 2030, 2032, 2022].map((y) => c.eval(`paperDate(${y})`).match(/\d+/)[0]), ["4", "6", "3", "9"]);
  // Headlines mirror each other when the parties trade places.
  const story = (pres, lead, house, before, senate) => c.eval(`(() => { const keep = chamber; chamber = (k) => k === "H" ? { seats: [${house}, ${435 - house}], gain: ${house - before} } : { seats: [${senate}, ${100 - senate}], gain: 0 }; g.presidentParty = ${pres}; g.midterm.lead = ${lead}; g.midterm.houseBefore = [${before}, ${435 - before}]; const x = nightStory()[0]; chamber = keep; return x; })()`);
  for (const [lead, house, before, senate, blue, red] of [
    [11, 260, 215, 47, "Blue tsunami", "Red tsunami"],
    [8, 237, 215, 47, "Blue wave", "Red wave"],
    [6, 226, 215, 47, "A rebuke of the president", "A rebuke of the president"],
    [2, 219, 215, 47, "Split decision", "Split decision"],
    [2, 217, 215, 47, "A disappointing night for Democrats", "A disappointing night for Republicans"],
    [6, 216, 215, 47, "More votes, no majority", "More votes, no majority"],
    [-2, 205, 215, 47, "President defies history", "President defies history"],
    [-7, 195, 215, 47, "Red wave", "Blue wave"],
  ]) {
    assert.equal(story(1, lead, house, before, senate), blue);
    assert.equal(story(0, -lead, 435 - house, 435 - before, 100 - senate), red);
  }
  c.eval("finishMidterm(); midtermArchive()");
  assert.ok(c.eval("dialog.innerHTML").includes("The Avenue Ledger"));
  // Randomized worlds count every ballot too.
  c.eval("startWithMidterm(0, 0, 0, 15, 0, 0, 1, 1, false, { world: 2, worldSeed: 7 }); playMidterm(false); finishMidtermCount()");
  assert.equal(c.eval("g.midterm.races.filter((r) => r.kind !== 'H' && raceCount(r).left).length"), 0);
});

test("Birth cities, capitals and colleges sit on the map, and careers set a sensible age", () => {
  const c = loadGame();
  assert.equal(c.eval("states.filter((s, i) => !findCity(i, capitals[s.code])).map((s) => s.code).join()"), "");
  assert.equal(c.eval("states.flatMap((s, i) => collegeList(i).filter((x) => x.county < 0 || !x.name).map((x) => s.code + ' ' + x.name)).join()"), "");
  assert.ok(c.eval("states.every((s, i) => collegeList(i).length && citiesIn(i).length >= (s.code === 'DC' ? 1 : 5))"));
  assert.equal(c.eval("citiesIn(codes.indexOf('IA')).slice(0, 2).map((x) => x[0]).join()"), "Des Moines,Cedar Rapids");
  assert.equal(c.eval("placeAt(codes.indexOf('IA'), 'Nowhere Much').name"), "Nowhere Much, Iowa");
  assert.equal(c.eval("placeText('<b onx=\"1\">O’Fallon')"), "b onx1O’Fallon");
  assert.equal((c.eval("lifeMap([['Born', 'A', [1, 1], 0], ['Lives now', 'B', [1, 1], 0]])").match(/<circle/g) || []).length, 2);
  // A senator from 1999 is no longer assumed to have been 42 then. The player can still choose that.
  assert.equal(c.eval("resumeAge(false, [[1, 7, 1999], [2, 15, 2006]], 2, 2028)"), 62);
  assert.equal(c.eval("resumeAge(false, [[1, 7, 1999], [2, 15, 2006]], 2, 2028, 42)"), 71);
  assert.equal(c.eval("resumeAge(false, [[1, 7, 1999]], 2, 2028, 18)"), 59, "Senators are at least 30");
});

test("House maps redraw the districts without changing the voters", () => {
  const c = loadGame();
  const open = (party = 0, more = "") => c.eval(`startWithMidterm(${party}, 0, 0, 15, 0, 0, 1, 1, false, {${more}})`);
  const seats = () => c.eval("chamber('H').seats.join()");
  open();
  assert.equal(c.eval("g.houseMap"), 0, "Campaigns start on the real lines");
  // Every map covers the same 435 seats, and each state keeps its voters.
  assert.equal(c.eval("Object.entries(midtermHouse).filter(([s, rows]) => houseLeans[s].length !== 4 || houseLeans[s].some((m) => m.length !== rows.length || m.some((x) => !(x > 1 && x < 99)))).length"), 0);
  assert.equal(c.eval("Object.values(houseLeans).flatMap((m) => m[0]).length"), 435);
  const mean = (m) => c.eval(`Object.values(houseLeans).flatMap((x) => x[${m}]).reduce((a, b) => a + b) / 435`);
  for (const m of [1, 2, 3]) assert.ok(Math.abs(mean(m) - mean(0)) < 1.5, "The average district stays close");
  // The real lines still give the real result, and a map's forecast matches the night it produces.
  const count = (m) => c.eval(`(() => { const x = houseMapSeats(${m}, midtermRules.real2026); return x.blue + "," + x.red; })()`);
  assert.equal(count(0), "260,175");
  const forecast = [0, 1, 2, 3].map(count);
  forecast.forEach((expected, m) => {
    open();
    c.eval(`pickHouseMap(${m}); playMidterm(true); finishMidtermCount()`);
    assert.equal(seats(), expected);
    assert.equal(c.eval("chamber('S').seats.join() + ' ' + chamber('G').seats.join()"), "56,44 30,20", "Statewide races don't change");
    assert.equal(c.eval("g.midterm.races.filter((r) => r.margin != null && isBlue(r.party) !== r.margin > 0).length"), 0);
    assert.equal(c.eval("g.midterm.races.filter((r) => g.offices[codes.indexOf(r.code)][r.j].name !== r.name).length"), 0);
    c.eval("pickHouseMap((g.houseMap + 1) % 4)");
    assert.equal(c.eval("g.houseMap"), m, "The map is fixed once voting starts");
    c.eval("finishMidterm(); midtermArchive()");
    assert.equal(loadGame(c.eval("JSON.stringify(g)")).eval("houseMapChosen()"), m);
  });
  // A wave can overwhelm lines built for a normal year, so compare the maps with the national vote tied.
  open();
  const blue = [0, 1, 2, 3].map((m) => c.eval(`houseMapSeats(${m}, 0).blue`));
  assert.ok(blue[2] > blue[1] && blue[1] > blue[3], "Each party's lines help that party: " + blue);
  // Later House elections follow the districts too.
  const later = (m) => {
    open();
    return c.eval(`pickHouseMap(${m}); playMidterm(true); finishMidterm(); downBallot(); g.house`);
  };
  const results = [0, 1, 2, 3].map(later);
  assert.ok(results[2] > results[3] + 20, "The map still counts in 2028: " + results);
  assert.equal(c.eval("g.legislators.filter((x) => x.role.startsWith('House')).length"), 435);
  // A House candidate's own forecast moves with the district.
  open(0, 'name: "Pat Doe", launchPlan: { resume: 4, career: null, place: 0, county: 0, timing: 0 }');
  const own = [0, 1, 2, 3].map((m) => c.eval(`pickHouseMap(${m}); ownDistrict(midtermRules.real2026)`));
  assert.ok(new Set(own).size > 1, "Own district: " + own);
  // The panel and the map draw, with and without the shapes.
  assert.ok(c.eval("houseMapPanel()").includes("Republican lines"));
  assert.ok(c.eval("houseMapView()").includes("Loading"));
  const shapes = fs.readFileSync(path.join(root, "house-shapes.json"), "utf8");
  c.eval(`houseShapes = ${shapes}`);
  assert.equal(c.eval("Object.entries(houseShapes).filter(([s, x]) => (x.maps.length !== 4 && midtermHouse[s].length > 1) || x.maps.some((m) => m.length !== midtermHouse[s].length || m.some((d) => !d))).length"), 0);
  assert.equal((c.eval("houseMapView()").match(/<path/g) || []).length, 435);
  c.eval("zoomHouseMap('TX')");
  assert.equal((c.eval("houseMapView()").match(/<path/g) || []).length, 38);
  // Other worlds and older saves keep the previous rules.
  open(0, "world: 2, worldSeed: 7");
  assert.equal(c.eval("g.houseMap === undefined && houseMapChosen() === null && houseMapPanel() === ''"), true);
  c.eval("playMidterm(false); finishMidterm(); downBallot()");
  open();
  c.eval("delete g.houseMap; playMidterm(true); finishMidtermCount()");
  assert.equal(seats(), "260,175");
  c.eval("finishMidterm(); downBallot()");
});

test("National mood, distance from the president and late deciders", () => {
  const c = loadGame();
  c.eval("function begin(p, config = {}) { start(p, 0, 0, 15, 0, 0, 1, 1, false, config); }");
  const near = (code, want) => assert.ok(Math.abs(c.eval(code) - want) < 1e-9, code + " = " + c.eval(code));

  // 2028 starts with a Republican president, so the same mood is worth opposite amounts to each party.
  c.eval("begin(0); g.mood.approval = 34");
  assert.equal(c.eval("g.presidentParty"), 1);
  near("novemberMood()", 0.03);
  c.eval("begin(1); g.mood.approval = 34");
  near("novemberMood()", -0.03);
  near("novemberMood(0)", -0.039);
  near("novemberMood(2)", -0.016);
  // Losing changes who holds the White House, but not what the mood was worth.
  c.eval("begin(1); g.t = 18; g.mood.approval = 34; beginNight(); states.forEach((s) => { g.final[s.code] = tally(g.final[s.code].rows.map((r) => ({ ...r, v: r.v.slice().sort((a, b) => a - b), y: Math.min(...r.v) })), s); }); certify()");
  assert.equal(c.eval("g.won"), false);
  assert.equal(c.eval("g.presidentParty"), 0);
  assert.ok(c.eval("g.moodResult").startsWith("National mood −3.0 pts"), c.eval("g.moodResult"));
  c.eval("begin(1); g.mood.approval = 34");
  assert.ok(c.eval("primaryMood(0) > 0 && primaryMood(1) === 0 && primaryMood(2) < 0"), "Loyalty helps in the primary and a break costs");
  c.eval("g.mood.approval = 56");
  assert.ok(c.eval("novemberMood(0) > novemberMood(1) && novemberMood(1) > novemberMood(2)"), "Standing close pays when the president is popular");

  // The mood reaches votes in November, and ads can't fully answer it.
  c.eval("g.t = 12; g.mood.approval = 44");
  const even = c.eval("campaignEffects().shared");
  assert.equal(c.eval("persuasion()"), 1);
  c.eval("g.mood.approval = 34");
  assert.ok(Math.abs(c.eval("campaignEffects().shared") - even + 0.03) < 1e-9);
  assert.ok(Math.abs(c.eval("persuasion()") - 0.76) < 1e-9);
  c.eval("g.mood.approval = 28; g.mood.stance = 0");
  assert.equal(c.eval("persuasion()"), 0.7, "The loss is capped at 30%");

  // Polls leave out the late swing. Results include it.
  c.eval("var plain = lateBreak; lateBreak = () => 0.02") ;
  c.eval("var PA = states[codes.indexOf('PA')], poll1 = poll(PA).q, vote1 = poll(PA, true).q; lateBreak = () => -0.02; var poll2 = poll(PA).q, vote2 = poll(PA, true).q; lateBreak = plain");
  assert.equal(c.eval("poll1"), c.eval("poll2"));
  assert.ok(Math.abs(c.eval("vote1 - vote2") - 0.04) < 0.002);

  // The first choice is free. Later changes cost an action and 3 momentum.
  c.eval("begin(1); var ap = g.ap, m = g.m; pickStance(2)");
  assert.equal(c.eval("g.mood.stance === 2 && g.mood.picked && g.ap === ap && g.m === m"), true);
  c.eval("advance(); ap = g.ap; m = g.m; pickStance(0)");
  assert.equal(c.eval("ap - g.ap"), 1);
  assert.equal(c.eval("m - g.m"), 3);
  c.eval("g.ap = 0; pickStance(1)");
  assert.equal(c.eval("g.mood.stance"), 0);

  // The White House carries over. A sitting president runs on their own approval.
  c.eval("begin(0); g.t = 18; beginNight(); certify(); g.won = true; setPresident(0); inaugurate(); for (let y = 0; y < 4; y++) finishYear(); g.approval = 57; cycle()");
  assert.equal(c.eval("g.presidentParty + ' ' + g.mood.self + ' ' + g.mood.approval"), "0 true 57");
  near("novemberMood()", 0.021);
  c.eval("pickStance(2)");
  assert.equal(c.eval("g.mood.stance"), 1, "A sitting president has no distance to choose");
  c.eval("begin(0); g.done = true; g.t = 11; cycle()");
  assert.ok(c.eval("g.history.some((h) => /2028 · (Republicans|Democrats) win the White House/.test(h)) && !g.mood.self"));

  // Older saves and historical challenges play without it.
  c.eval("begin(0); delete g.mood; delete g.presidentParty; g = normalizeCampaign(JSON.parse(JSON.stringify(g))); setCalendar()");
  assert.equal(c.eval("moodBar() + novemberMood() + primaryMood() + lateBreak() + persuasion()"), "0001");
  c.eval("settle()");
  assert.equal(c.eval("g.mood"), undefined);
  c.eval("begin(0, { scenario: { year: 1980, title: '', code: 'PA' }, year: 1980 })");
  assert.equal(c.eval("g.mood"), undefined);
});

test("How to play works from the main menu before a campaign exists", () => {
  const c = loadGame();
  c.eval("let shown = ''; modal = (title, body) => { shown = body; }; g = { origin: 15 }; guide()");
  assert.ok(c.eval("shown").includes("Choose a path"));
  assert.ok(!c.eval("shown").includes("undefined"));
});

test("National Primary (calendarMode 4) keeps rivals active until voting day and fires Super PACs", () => {
  const c = loadGame();
  const res = c.eval(`(() => {
    start(0, 0, 0, 15, 0, 0, 1, 1, false, {
      calendarMode: 4,
      launchPlan: { resume: 0, place: 15, county: 0, timing: 1, money: [2, 1, 1, 1, 0], savings: 100 },
    });
    g.firstReleases = true;
    let ads = 0;
    for (let t = 0; t < 11; t++) {
      settle();
      if (g.lastRecap.outsideAd) ads++;
    }
    return {
      activeRivals: g.people.filter(p => p.active).length,
      ads,
    };
  })()`);
  assert.equal(res.activeRivals, 6, "Rivals must not drop out before a single state votes");
  assert.equal(res.ads, 11, "Super PACs should run every turn in National Primary");
});

test("performance: hoisted state/campaign invariants and observer closestState poll counts", () => {
  const c = loadGame();
  const res = c.eval(`(() => {
    start(0, 0, 0, 15, 0, 0, 1, 1, false, {});
    let formatCalls = 0, matchupCalls = 0;
    const origFormat = format, origMatchup = matchupPoll;
    format = function(s) { formatCalls++; return origFormat(s); };
    matchupPoll = function() { matchupCalls++; return origMatchup(); };
    states.forEach(s => poll(s));
    format = origFormat; matchupPoll = origMatchup;

    // Observer general settle poll count (should be <= 205 instead of 601)
    start(0, 0, 0, 15, 0, 0, 1, 1, false, { watch: true });
    g.t = 12;
    let pollCalls = 0;
    const origPoll = poll;
    poll = function(s, r) { pollCalls++; return origPoll(s, r); };
    settle();
    poll = origPoll;

    // Ironman negative turn cash floor
    start(0, 0, 0, 15, 0, 0, 1, 1, false, {
      challenge: 4,
      launchPlan: { resume: 0, place: 15, county: 0, timing: 1, money: [0, 2, 0, 1, 0], savings: 50 },
    });
    g.firstReleases = true;
    g.cash = 0;
    settle();

    return { formatCalls, matchupCalls, pollCalls, cashFloor: g.cash };
  })()`);
  assert.equal(res.formatCalls, 51, "format(s) must run once per state, not twice per county");
  assert.equal(res.matchupCalls, 51, "matchupPoll() must run once per state, not once per county");
  assert.ok(res.pollCalls <= 210, "Observer general settle must not sort-poll O(N log N), got " + res.pollCalls);
  assert.ok(res.cashFloor >= 0, "Campaign cash must never drop below $0");
});

test("portraits never emit undefined attributes even for high-bit hashes or legacy negative looks", () => {
  const c = loadGame();
  const keys = [
    "Alex Carter",
    "Jordan Reyes",
    "Casey Whitfield",
    "Morgan Hale",
    "governor",
    "senator",
    "general",
    "activist",
    "representative",
    "mayor",
    "cabinet",
    "vice-president",
    "legislator",
    "business",
    "newcomer",
    "old-guard",
    "new-hope",
    "outsider",
    "Moderator",
    "Franklin D. Roosevelt",
    "John F. Kennedy",
  ];
  for (const key of keys) {
    const look = c.eval(`likeness(${JSON.stringify(key)})`);
    assert.ok(look.every((v) => Number.isInteger(v) && v >= 0), "Negative or invalid likeness for " + key + ": " + JSON.stringify(look));
    const html = decodeURIComponent(c.eval(`portrait(${JSON.stringify(key)})`));
    assert.ok(!html.includes("undefined"), "Portrait emitted undefined for " + key);
  }
  const healed = decodeURIComponent(c.eval("portrait('Legacy', 50, [-2, -1, -3, -1, -1])"));
  assert.ok(!healed.includes("undefined"), "Legacy negative g.look must normalize cleanly");
});

test("Career artwork preserves the candidate and uses local state flag assets", () => {
  const c = loadGame();
  const files=c.eval('states.map(s=>flagFile(s.code)).concat(flagFile("US"))');
  assert.equal(new Set(files).size,52);
  for(const file of files) assert.ok(fs.existsSync(path.join(root,file)),file);
  const uniform = decodeURIComponent(c.eval('portrait("",42,[4,1,3,1,1],true,"general")'));
  for(const detail of ["#603425","#9e4930","#263d37","M77 59h6"]) assert.ok(uniform.includes(detail));
  assert.ok(!c.eval('portrait("",42,[4,1,3,1,1],true,"governor")').includes("263d37"));
});

test("Mayoral recognition follows city size and protects home-state support", () => {
  const c=loadGame();
  c.eval(`start(0,0,0,28,5); g.seed=127; g.launchPlan={career:[[5,4]],resume:5,mayor:{name:"Reno",population:281714,state:"NV"}};
    const homeNV=states[28], awayIA=states[15];
    const localResult=poll(homeNV), awayResult=poll(awayIA);
  `);
  assert.equal(c.eval("mayorCities['28-5'][0][0]"),"Reno");
  assert.equal(c.eval("mayorReach()"),.02);
  assert.ok(c.eval("mayorTier(111520)[1]<mayorReach()"));
  c.eval("g.mayorWins=1;g.mayorDebates=1");
  assert.ok(Math.abs(c.eval("mayorReach()")-.13)<1e-9);
  c.eval("g.launchPlan.career.push([1,6])");
  assert.equal(c.eval("mayorReach()"),1);
  c.eval("g.launchPlan.career.pop();g.launchPlan.mayor.population=2390125");
  assert.equal(c.eval("poll(homeNV).y"),c.eval("localResult.y"));
  assert.ok(c.eval("awayResult.q < poll(awayIA).q *.021"));
  assert.ok(c.eval("awayResult.n === poll(awayIA).n && sum(awayResult.v,x=>x)===awayResult.n"));
  c.eval("g.launchPlan.mayor.population=24999;g.mayorWins=30;g.t=18;g.m=14");
  assert.equal(c.eval("mayorReach()"),.001);
  assert.ok(c.eval("states.filter(s=>s!==homeNV).every(s=>poll(s,true).q<.03)"));
  c.eval("g.launchPlan.mayor.population=2390125");
  assert.equal(c.eval("mayorReach()"),1);
  c.eval("delete g.launchPlan.mayor");
  assert.equal(c.eval("mayorReach()"),1);
});
test("UI copy formatting: electorate, world atlas, map captions, and wizard hint", () => {
  const c = loadGame();
  c.eval("start(0, 0, 0, 15, 0, 0, 1, 1, false, {}); county = -1; demographics();");
  const demoHtml = c.eval("dialog.innerHTML");
  assert.ok(!demoHtml.includes("·  ·"), "Electorate modal must not contain a double middot");
  assert.ok(!demoHtml.includes("Household income $ "), "Household income must not have a space after $");
  c.eval("atlas();");
  assert.ok(c.eval("dialog.innerHTML").includes("United States · Seed "), "World atlas title should label the seed");
  c.eval("layer = 0;");
  assert.ok(c.eval("surveyControls()").includes("county returns"), "Layer 0 helper text should describe county returns");
  c.eval("layer = 4;");
  assert.ok(!c.eval("surveyControls()").includes("Polling source"), "Non-polling layers should omit polling source selector");
});

test("Career age limits and launch preview preserve an active campaign", () => {
  const c = loadGame();
  assert.equal(c.eval("pathMinimum([[1,6,2016]],2028)"),42);
  c.eval("start(); const originalGame=g, savedTrail=localStorage.trail, draft=[0,0,1,15,0,0,1,1,false,{seed:77}], projection=forecastDraft(draft)");
  assert.ok(c.eval("g===originalGame && localStorage.trail===savedTrail"));
  c.eval("start(...draft)");
  // Each campaign draws its own political climate, which can move one respondent in a sample of 4,500.
  assert.ok(c.eval("projection.cash===g.cash && Math.abs(projection.poll-nationwide().q)<0.001"));
});

test("Résumé sets age and families survive saves, growth and older campaigns", () => {
  const c = loadGame();
  assert.equal(c.eval("resumeAge(false,[[0,4,2024]],2,2028)"),46);
  assert.ok(c.eval("resumeAge(false,[[9,8,2020]],4,2028)>resumeAge(false,[[9,8,2020]],0,2028)"));
  assert.ok(c.eval("resumeAge(false,[[1,30,1998]],2,2028)<=80"));
  assert.equal(c.eval("resumeAge(true,[],2,2028)"),27);
  c.eval(`start(0,0,0,15,0,0,1,1,false,{person:{gender:1,inches:71,orientation:1,status:2,
    partner:{name:"Theo",gender:1,job:"Teacher",look:[1,0,1,1,0],inches:70},
    kids:[{name:"Maya",kind:0,born:2020,look:[1,1,1,1,0]},{name:"Kai",kind:2,born:2030,look:[1,1,1,1,0]}],pets:[{name:"Biscuit",kind:0,coat:0}]}})`);
  assert.equal(c.eval("company(g.person,g.year)"),"husband Theo, one child and Biscuit the dog");
  assert.ok(c.eval("familyLine(g.person,g.year).includes('Maya (8)')"));
  c.eval("profile()");
  c.eval("cycle()");
  assert.ok(c.eval("familyLine(g.person,g.year).includes('Maya (12) and Kai (2)')"));
  c.eval("start();profile();");
  assert.equal(c.eval("homeLife()+company(g.person,g.year)"),"");
});

test("TV markets tooltip, yard sign suffixes, Breaking News stance cue, persistent honors, and action undo", () => {
  const c = loadGame();
  // TV markets tooltip (layer 7) must never return undefined
  c.eval("start(0, 0, 0, 15, 0, 0, 1, 1, false, {}); layer = 7;");
  const tvTip = c.eval("tooltipInfo(states[0], states[0].cs[0], states[0].cs[0], false)");
  assert.ok(tvTip && !tvTip.includes("undefined"), "TV markets tooltip returned: " + tvTip);
  const calloutTip = c.eval("tooltipInfo(states[codes.indexOf('NH')], null, surveyEstimate(states[codes.indexOf('NH')]), false)");
  assert.ok(calloutTip && !calloutTip.includes("undefined"), "Callout tooltip returned: " + calloutTip);

  // Yard sign strips trailing suffixes
  assert.equal(c.eval("signName('Alex Carter Jr.')"), "Carter");
  assert.equal(c.eval("signName('Jordan Reyes III')"), "Reyes");

  // Breaking News shows current stance & Signature issue badge
  c.eval("g.crisis = 10; g.platform[5] = -1; g.signatures = [{ issue: 5, side: -1 }]; newsroom();");
  const newsHtml = c.eval("dialog.innerHTML");
  assert.ok(newsHtml.includes("Your stance:"), "Newsroom breaking card should show current stance");
  assert.ok(newsHtml.includes("Signature issue"), "Newsroom breaking card should flag signature issues");

  // Persistent honors & historical era medals survive a new campaign
  c.eval("award('stage'); recordEraWin(2000, 'The Florida margin', 'Alex Carter', 291);");
  c.eval("start(1, 0, 0, 15, 0, 0, 1, 1, false, {});");
  assert.equal(c.eval("loadHonors().medals.stage"), 2028);
  assert.equal(c.eval("loadHonors().eras[2000].ev"), 291);

  // Action undo restores cash/AP on Realistic, blocked on Ironman
  c.eval("g.challenge = 2; const cash0 = g.cash, ap0 = g.ap; action(3); undoLastAction(); globalThis._undoOk = (g.cash === cash0 && g.ap === ap0);");
  assert.equal(c.eval("globalThis._undoOk"), true, "Undo should restore cash and AP on Realistic");
  c.eval("g.challenge = 4; const cash1 = g.cash; action(3); undoLastAction(); globalThis._ironBlocked = (g.cash > cash1);");
  assert.equal(c.eval("globalThis._ironBlocked"), true, "Undo must remain disabled on Ironman");
});

test("Withdrawing persists, committee vetting leads to VP service and a comeback",()=>{
 const c=loadGame();
 // A nominee from your own state, or with your politics, is less likely to pick you.
 c.eval("start();g.people[0].power=10;g.people[0].home='CA';g.people[0].ideology=(g.ideology+1)%3;joinAlly(0,0);allyMove(5);allyMove(5)");
 assert.equal(c.eval("g.ally.turns"),1);
 const d=loadGame(c.eval("localStorage.trail"));
 d.eval("resumeRun();allyMove(3)");
 assert.equal(d.eval("g.ally.phase"),"shortlist");
 d.eval("Math=Object.create(Math);Math.random=()=>0;allyChoice('yes')");
 assert.equal(d.eval("g.ally.phase"),"vp");
 d.eval("allyChoice('yes');Math.random=()=>.99;allyMove(4);allyMove(2);allyMove(7)");
 assert.equal(d.eval("g.ally.post"),0);
 d.eval("const firstYear=g.year;for(let i=0;i<4;i++)allyChoice('no');allyChoice('yes')");
 assert.ok(d.eval("!g.ally&&g.year===firstYear+4&&g.m>=8&&g.medals.second"));
});
test("Cabinet assurances, Senate votes, betrayal and succession",()=>{
 const c=loadGame();
 c.eval("start();Math=Object.create(Math);Math.random=()=>.99;g.people[0].relation=6;joinAlly(0,5);allyElection()");
 assert.equal(c.eval("g.ally.phase"),"offer");
 c.eval("allyChoice('yes');allyChoice('yes')");
 assert.ok(c.eval("g.ally.post===5&&g.medals.cabinetAlly"));
 c.eval("g.ally.offer=0;g.ally.phase='fall';betrayed();allyChoice('no')");
 assert.ok(c.eval("g.ally.phase==='end'&&g.medals.passed"));
 c.eval("appoint(0);Math.random=()=>0.01;allyChoice('no')");
 assert.ok(c.eval("g.gov&&g.medals.heartbeat&&!g.ally"));
});

test("Second term and nomination loss",()=>{
 const c=loadGame();
 c.eval("start();Math=Object.create(Math);Math.random=()=>.99;g.partyWinner=0;g.done=true;joinAlly(0,5);appoint(5);for(let j=0;j<4;j++)allyChoice('no');allyChoice('reelect');allyMove(2);allyMove(4);allyMove(7)");
 assert.ok(c.eval("g.ally.job===1&&g.ally.phase==='offer'"));
 c.eval("allyChoice('yes');allyChoice('yes');for(let j=0;j<4;j++)allyChoice('no');allyChoice('yes')");
 assert.ok(c.eval("g.year===2036&&!g.ally"));
});

test("Platform-priority deal, archive deduplication, late-join copy, 22nd Amendment succession, and UI polish",()=>{
 const c=loadGame();
 // Offer 14 (adopt signature issue) must not throw ReferenceError and should grant +2 impact
 c.eval("start();joinAlly(0,14)");
 assert.equal(c.eval("g.ally.impact"),2,"Platform-priority endorsement must add +2 impact");
 assert.ok(c.eval("g.ally.log.some(x=>x.includes('platform priority'))"),"Platform priority log entry recorded");

 // Coming back from an ally election must not duplicate that year's archive entry
 c.eval("Math=Object.create(Math);Math.random=()=>.99;allyElection();g.ally.phase='end';allyChoice('yes')");
 assert.equal(c.eval("g.archive.filter(x=>x.year===2028).length"),1,"No duplicate 2028 archive entry after ally comeback");

 // Late-join after nomination loss shows transition copy rather than Path to the convention
 const d=loadGame();
 d.eval("start();g.partyWinner=0;g.done=true;joinAlly(0,13)");
 assert.ok(d.eval("document.querySelector('main').innerHTML.includes('Pre-convention transition')"),"Late-join heading must say Pre-convention transition");
 d.eval("g.ally.phase='fall';g.ally.turns=3;render()");
 assert.ok(d.eval("document.querySelector('main').innerHTML.includes('negotiated slot')"),"Negotiated convention speech bonus must be shown");

 // VP succeeding in year 3 or 4 keeps g.terms === 0 (22nd Amendment)
 const e=loadGame();
 e.eval("start();joinAlly(0,0);appoint(0);g.ally.year=3;Math=Object.create(Math);Math.random=()=>0.01;allyChoice('no')");
 assert.equal(e.eval("g.terms"),0,"VP succeeding in year 3 should not lose a full term under the 22nd Amendment");
 assert.equal(e.eval("g.termYear"),3,"Succession preserves current term year");

 // Setup UI fixes: inline SVG dice, settings points copy, and Self-funding card heading
 assert.ok(!fs.readFileSync(path.join(root,"app.js"),"utf8").includes("⚄"),"No missing-glyph dice character in app.js");
 assert.ok(!fs.readFileSync(path.join(root,"expansion.js"),"utf8").includes("⚄"),"No missing-glyph dice character in expansion.js");
 assert.ok(fs.readFileSync(path.join(root,"expansion.js"),"utf8").includes("0 left (of 8)"),"Settings points counter clarifies 0 left (of 8)");
 assert.ok(fs.readFileSync(path.join(root,"expansion.js"),"utf8").includes('title: "Self-funding"'),"Money policy card avoids duplicate Your personal money heading");
});

test("Era-scaled presidential economy, general war chest, legacy migration, and buffed signature policies",()=>{
 const c=loadGame();
 // Formatting: K, M, and B
 assert.equal(c.eval("money(525)"),"$525K");
 assert.equal(c.eval("money(48500)"),"$48.5M");
 assert.equal(c.eval("money(300000)"),"$300M");
 assert.equal(c.eval("money(1150000)"),"$1.15B");

 // Era scale increases realistically from 1960 to 2028
 assert.ok(c.eval("eraScale(1960) < eraScale(2000) && eraScale(2000) < eraScale(2028)"));
 assert.ok(c.eval("scenarioBudget(2024) > scenarioBudget(1960) * 5"));

 // 2028 primary start is tens of millions; general election surges by $300M+ and 4x fundraising
 c.eval("start()");
 assert.ok(c.eval("g.cash >= 40000"),"2028 primary starts at $40M+");
 const primaryRaise=c.eval("fundraiseAmount()");
 c.eval("g.t=12");
 const generalRaise=c.eval("fundraiseAmount()");
 assert.equal(generalRaise,primaryRaise*4,"General election fundraising scales 4x");

 // Signature policies: +1.1 primary > 0.45 general drag, +5% fundraising per unbroken issue, auto-seeded by lane
 const d=loadGame();
 d.eval("document.querySelector('#party').selectedIndex=0;document.querySelector('#ideology').selectedIndex=2;seedLaneIssues(true)");
 assert.equal(d.eval("issuePicks.length"),3,"Progressive lane pre-fills 3 signature issues");
 assert.ok(d.eval("issueBase(issuePicks[0],false,0) > Math.abs(issueBase(issuePicks[0],true,0))"),"Primary upside exceeds November drag");
 d.eval("start(0,0,0,15,0,0,1,1,false,{signatures:[{issue:1,side:-1},{issue:5,side:-1},{issue:0,side:-1}]})");
 const withSigs=d.eval("fundraiseAmount()");
 d.eval("g.signatures=[]");
 const withoutSigs=d.eval("fundraiseAmount()");
 assert.ok(withSigs > withoutSigs,"Signature issues boost fundraising by +15%");

 // Presidential governing rewards enacting signature issues (+4 approval and +10 legacy)
 const e=loadGame();
 e.eval("start(0,0,0,15,0,0,1,1,false,{signatures:[{issue:1,side:-1}]});g.won=true;g.done=true;inaugurate();g.house=435;g.senators=100;g.legislators.forEach(l=>{l.loyal=0});propose(1,0);voteBill()");
 assert.ok(e.eval("g.sigEnacted.includes(1)"),"Enacted signature issue tracked");
 assert.ok(e.eval("g.history.some((h) => h.includes('Signature priority (+4 approval)'))"),"Signature priority approval bonus logged");

 // Legacy v1 saves migrate cash cleanly to v2 scale
 const legacy=loadGame(JSON.stringify({p:0,year:2028,cash:3200}));
 assert.equal(legacy.eval("g.economy"),2);
 assert.equal(legacy.eval("g.cash"),48000);
});

test("Pass the torch promotes oldest child as heir when family has children",()=>{
 const c=loadGame();
 c.eval(`start(0,0,0,15,0,0,1,1,false,{name:"Alex Carter",year:2028,person:{
  gender:1,inches:70,orientation:0,status:2,
  partner:{name:"Dana",gender:0,job:"Teacher",look:[1,1,1,1,0,0,1,5,0,0,0,1],inches:65},
  kids:[
   {name:"Maya",kind:0,born:1992,look:[2,1,2,0,0,0,2,5,0,0,0,1]},
   {name:"Owen",kind:1,born:2002,look:[1,0,1,0,0,0,1,5,0,0,0,1]}
  ],
  pets:[{name:"Biscuit",kind:0,coat:0}]
 }});successor();`);
 assert.equal(c.eval("g.name"),"Maya Carter","Oldest child inherits the family banner");
 assert.equal(c.eval("g.age"),40,"Heir age reflects birth year at next election (2032 - 1992)");
 assert.equal(c.eval("g.person.partner"),null,"Heir does not inherit parent spouse");
 assert.equal(c.eval("g.person.kids.length"),0,"Heir starts without parent children");
 assert.equal(c.eval("g.person.gender"),0,"Heir preserves gender");
});

test("Family relatability, spouse connections/media avenues, and family trail events (DUI & warmth)",()=>{
 const c=loadGame();
 const richFamily={
  gender:1,inches:70,orientation:0,status:2,
  partner:{name:"Elena",gender:0,job:"Attorney",connections:3,media:2,look:[1,1,1,1,0,0,1,5,0,0,0,1],inches:65},
  kids:[
   {name:"Jenna",kind:0,born:2009,look:[1,1,1,0,0,0,1,5,0,0,0,1]},
   {name:"Sam",kind:1,born:2022,look:[1,0,1,0,0,0,1,5,0,0,0,1]}
  ],
  pets:[{name:"Barney",kind:0,coat:1}]
 };
 c.eval(`start(0,0,0,15,0,0,1,1,false,{year:2028,person:${JSON.stringify(richFamily)}})`);
 // Relatability rises with partner + children + pet
 assert.equal(c.eval("familyRelatability(g.person,2028)"),12,"Partner(4)+2 kids(6)+1 pet(2)=12");
 assert.ok(c.eval("familySupport(g.person,2028) > 0"),"Family raises baseline relatability support");
 assert.equal(c.eval("spouseCashBonus(g.person,2028)"),c.eval("scaleCash(1000,2028)"),"Power-broker spouse grants era-scaled launch bonus");

 // Newsroom renders Partner on the trail with TV, donor salon, and backchannel outreach
 c.eval("newsroom()");
 const newsHtml=c.eval("dialog.innerHTML");
 assert.ok(newsHtml.includes("Elena on national TV") && newsHtml.includes("donor salon") && newsHtml.includes("backchannel outreach"),"All 3 spouse avenues appear for connected partner");

 // Camera-ready spouse TV appearance boosts momentum +3 and current state +1.5 pts, once per turn
 const m0=c.eval("g.m"), ap0=c.eval("g.ap");
 c.eval("spouseAction(0);spouseAction(0)");
 assert.equal(c.eval("g.ap"),ap0-1,"Spouse action limited to once per turn");
 assert.equal(c.eval("g.m"),m0+3,"Camera-ready spouse grants +3 momentum on TV");

 // Donor salon & backchannel outreach on next turn raise cash and warm officials
 c.eval("g.t=1;g.ap=4;g.spouseTurn=null");
 const cash0=c.eval("g.cash");
 c.eval("spouseAction(1)");
 assert.ok(c.eval("g.cash")>cash0,"Spouse donor salon raises campaign cash");
 c.eval("g.t=2;g.ap=4;g.spouseTurn=null;spouseAction(2)");
 assert.ok(c.eval("(g.boost[states[stateIndex].code]||0) >= 0.012"),"Backchannel outreach boosts current state");

 // Dynamic family trail events include underage DUI stop for 19-year-old Jenna and spouse ties scrutiny
 const poolIds=c.eval("buildFamilyPool().map(e=>e.id)");
 assert.ok(poolIds.includes("kidDui"),"19-year-old child can trigger DUI headline");
 assert.ok(poolIds.includes("spouseTies"),"Well-connected spouse can trigger press scrutiny");
 assert.ok(poolIds.includes("petViral"),"Pet can trigger viral trail moment");

 // Camera-ready spouse sit-down flips DUI crisis into a perception gain
 c.eval("g.familyEvent=buildFamilyPool().find(e=>e.id==='kidDui');g.m=0;g.ap=3;answerFamilyEvent(2)");
 assert.equal(c.eval("g.familyEvent"),null,"Family event clears after response");
 assert.equal(c.eval("g.m"),3,"Camera-ready spouse sit-down recovers +3 momentum");
 assert.ok(c.eval("g.familyShift > 0"),"Poised interview improves public perception");

 // Choosing privacy shield prevents future child press crises
 c.eval("g.familyEvent=buildFamilyPool().find(e=>e.id==='kidStage');answerFamilyEvent(1)");
 assert.equal(c.eval("g.familyShield"),true,"Shield option sets g.familyShield");
 assert.ok(!c.eval("buildFamilyPool().some(e=>e.id==='kidDui')"),"Shielded kids no longer trigger DUI press events");
});

test("Skipping the rest of the run-up year keeps the campaign raising money", () => {
  const c = loadGame();
  c.eval(`var year = () => { start(0, 0, 0, 15, 0, 0, 1, 1, false, { rules: 0, season: true, launchPlan: { resume: 0, place: 15, county: 0, timing: 1, money: [1, 1, 0, 1, 0], savings: 170 } }); g.midterm = { done: true }; g.opening = true; beginRunup(); };`);
  c.eval("year(); g.runup.event = null; endRunupMonth(); g.runup.event = null; launchRunup(); announceNow(); var c0 = g.runup.calls; skipRunup()");
  assert.ok(c.eval("!runupOpen() && g.runup.done"), "The year ends");
  assert.ok(c.eval("g.runup.calls > c0"), "Staff kept calling donors while you skipped");
  assert.ok(c.eval("g.fatigue < 6"), "Skipping doesn't wear you out");
});

test("Quick Election starts at the 2028 primaries", () => {
  const c = loadGame();
  c.eval("quickPrimaries(1, 0, 0, 15, 0, 0, 1, 1, false, { rules: 0, season: true, launchPlan: { resume: 0, place: 15, county: 0, timing: 1, money: [1, 1, 0, 1, 0], savings: 170 } }); if (timer) clearInterval(timer)");
  assert.ok(c.eval("g.midterm.done && g.insider.done && g.runup.done && g.launchDay.done"), "Opening chapters are settled");
  assert.ok(c.eval("g.t === 0 && !midtermOpen() && !insiderOpen() && !runupOpen() && !launchOpen()"), "Lands on primary HQ");
});

test("A rival who quit and endorsed someone else can't bring delegates as running mate", () => {
  const c = loadGame();
  c.eval("start(0, 0, 0, 15, 0, 0, 1, 1, false, { rules: 0, season: true }); g.people[0].active = false; g.people[0].endorse = 2; g.people[1].active = false; g.people[1].endorse = null; g.people[2].active = false; g.people[2].endorse = 0");
  assert.equal(c.eval("vpEndorsedRival(0)"), true, "Endorsed another rival");
  assert.equal(c.eval("vpEndorsedRival(1) || vpEndorsedRival(2)"), false, "Undeclared or endorsed you");
  c.eval("g.people[0].active = true");
  assert.equal(c.eval("vpEndorsedRival(0)"), false, "Still running");
});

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

test("The election night map matches the scoreboard for both parties, and planning maps keep their colors", () => {
  for (const party of [0, 1]) {
    const c = loadGame();
    c.eval(`start(${party}, 0, 0, 15, 0, 0, 1, 1, false, { rules: 0, season: true, seed: 77 }); g.t = 18; g.firstReleases = true; layer = 0; var fake = (...v) => ({ v, n: v.reduce((a, b) => a + b), y: v[0] })`);
    const color = (...v) => c.eval(`paint(states[0], states[0].cs[0], fake(${v}))`);
    assert.ok(c.eval("colors").includes(color(70, 30)), "Before the count, the planning colors");
    c.eval("g.night = 5");
    const mine = c.eval(`nightColors.${party ? "red" : "blue"}`), theirs = c.eval(`nightColors.${party ? "blue" : "red"}`);
    assert.equal(color(70, 30), mine[3]);
    assert.equal(color(51, 49), mine[0]);
    assert.equal(color(30, 70), theirs[3]);
    assert.equal(color(20, 30, 50), c.eval("nightColors.third")[3], "A third candidate gets their own color");
    assert.ok(c.eval("shares(fake(70, 30))").includes(mine[2]) && !c.eval("shares(fake(70, 30))").includes(c.eval("palette[0]")), "The vote bar matches too");
    assert.equal(color(50, 50), "#dce2e2");
    assert.equal(color(0, 0), "#dce2e2", "No votes yet");
  }
});

test("A first campaign opens its menus over four turns, and nobody else waits", () => {
  const go = "start(0, 0, 0, 15, 0, 0, 1, 1, false, { rules: 0, season: true, seed: 77 }); if (timer) clearInterval(timer)";
  const c = loadGame();
  c.eval(go);
  const seen = () => c.eval('["Weekly plan", "War Room</button>", "Campaign<", "Polls & Data", "Coalition<", "Media<", "Archive<", "Primary budget</button>"].filter((x) => moreTools().replace(/<span class=hqPill.*?<\\/span>/g, "").includes(x)).map((x) => x.replace(/<.*/, "")).join()');
  assert.equal(c.eval("g.learn"), true);
  assert.equal(seen(), "", "Launch: the map and four actions");
  assert.match(c.eval("coach()"), /Skip tutorial.*Show all tools/s);
  c.eval("g.crisis = 0");
  assert.match(c.eval("moreTools()"), /Breaking news/, "Urgent news always shows");
  c.eval("g.crisis = null; g.firstReleases = true; if (!g.spring) startSpring()");
  assert.equal(seen(), "War Room,Polls & Data", "The budget is already in the to-do strip");
  c.eval("g.spring.seen = true");
  assert.equal(seen(), "War Room,Polls & Data,Primary budget");
  c.eval("warTab = 'Population'; openWar()");
  const tabs = () => c.eval("warTabs.filter((x) => dialog.innerHTML.includes('onclick=\"' + x[2] + '()\">' + x[0])).map((x) => x[0]).join()");
  assert.equal(tabs(), "Forecast,Polls,Party lanes,Operations");
  c.eval("g.t = 1");
  assert.equal(seen(), "Weekly plan,War Room,Campaign,Polls & Data,Media");
  c.eval("g.t = 2");
  const all = "Weekly plan,War Room,Campaign,Polls & Data,Coalition,Media,Archive";
  assert.equal(seen(), all);
  assert.match(c.eval("moreTools()"), /stepNote/);
  c.eval("g.t = 3; moreTools()");
  assert.equal(c.eval("g.learn"), false, "The introduction ends");
  // A second campaign, an old save and both ways out show everything at once.
  c.eval(go);
  assert.equal(seen(), all);
  for (const out of ["showAllTools()", "hideCoach()"]) {
    const d = loadGame();
    d.eval(go + "; " + out);
    assert.equal(d.eval("toolLevel()"), 4, out);
  }
  const e = loadGame();
  e.eval(go + "; delete g.learn");
  assert.equal(e.eval("toolLevel()"), 4, "Saves from before this change");
  // Restarting during the introduction keeps it.
  const f = loadGame();
  f.eval(go + "; " + go);
  assert.equal(f.eval("toolLevel()"), 1);
});

test("How to play opens short, with the rest as topics", () => {
  const c = loadGame();
  c.eval("start(0, 0, 0, 15, 0, 0, 1, 1, false, { rules: 0, season: true, seed: 77 }); var body = ''; modal = (title, html) => { body = html; }; guide()");
  const body = c.eval("body"), words = body.split("<h2>")[0].replace(/<[^>]*>/g, " ").split(/\s+/).filter(Boolean).length;
  assert.ok(words <= 180, words + " words before the topics");
  assert.equal((body.match(/<details>/g) || []).length, 16);
  assert.match(body, /Survive the October surprise/);
  c.eval("menuHelp()");
  assert.match(c.eval("body"), /<details>.*Back to menu/s);
});

test("The November result screen names the right winner and deciding state, and keeps every next step", () => {
  const finish = (shift, setup = "") => {
    const c = loadGame();
    c.eval(`start(0, 0, 0, 15, 0, 0, 1, 1, false, { rules: 0, season: true, seed: 77 }); g.t = 18; g.firstReleases = true; g.mate = "Pat Doe"; ${setup};
      const plain = poll; poll = (s, resolve) => { const r = plain(s, resolve); if (!resolve || g.final[s.code]) return r; r.rows.forEach((x) => { const m = Math.round(x.n * ${shift}), k = m > 0 ? Math.min(m, x.v[1]) : -Math.min(-m, x.v[0]); x.v[0] += k; x.v[1] -= k; x.y = x.v[0]; x.q = x.y / x.n; }); return tally(r.rows, s); };
      beginNight(); g.night = 20; certify()`);
    return c;
  };
  const won = finish(0.15), lost = finish(-0.15);
  assert.equal(won.eval("g.won"), true);
  assert.equal(lost.eval("g.won"), false);
  for (const c of [won, lost]) {
    const story = c.eval("var story = raceStory(); story");
    assert.equal(story.winner, c === won ? 0 : 1);
    assert.equal(c.eval("story.ev.reduce((a, b) => a + b)"), 538);
    // The winner reaches 270 with the deciding state and the states safer than it, and not without it.
    const safer = c.eval("var lead = (i) => (story.results[i].v[story.winner] - story.results[i].v[1 - story.winner]) / story.results[i].n; states.reduce((t, s, i) => t + (i !== story.decider && lead(i) > lead(story.decider) ? s.ev : 0), 0)");
    assert.ok(safer < 270 && safer + c.eval("states[story.decider].ev") >= 270);
    const html = c.eval("dialog.innerHTML");
    assert.ok(html.includes(c.eval("states[story.decider].name")));
    assert.doesNotMatch(html, /undefined|NaN|\[object/);
    for (const next of ["autopsy()", "careerLibrary()", "historyBook()"]) assert.ok(html.includes(next), next);
  }
  assert.match(won.eval("dialog.innerHTML"), /President-elect[^]*Take office/);
  assert.doesNotMatch(won.eval("dialog.innerHTML"), /cycle\(\)/);
  const html = lost.eval("dialog.innerHTML");
  for (const next of ["cycle()", "cycle(2)", "interimOffice(0)", "interimOffice(2)", "Switch parties"]) assert.ok(html.includes(next), next);
  assert.doesNotMatch(html, /inaugurate|confetti/);
  // Nobody at 270, and changed electoral vote rules, name no deciding state.
  won.eval("g.won = false; states.forEach((s) => { const r = g.final[s.code]; r.a = [s.ev / 2, s.ev / 2]; }); nextChapter()");
  assert.match(won.eval("dialog.innerHTML"), /Nobody reached 270/);
  assert.equal(won.eval("raceStory().decider"), -1);
  for (const rule of [1, 2]) assert.equal(finish(0.15, `g.settings[7] = ${rule}`).eval("raceStory().decider"), -1);
  // A lost nomination keeps the small window.
  lost.eval("g.t = 11; nextChapter()");
  assert.doesNotMatch(lost.eval("dialog.innerHTML"), /finale/);
});

test("Election night calls safe states early, close ones late, and never the wrong winner", () => {
  const c = loadGame();
  const nights = (setup) => JSON.parse(c.eval(`start(0, 0, 0, 15, 0, 0, 1, 1, false, { rules: 0, season: true, seed: 77 }); g.t = 18; g.firstReleases = true; ${setup}; beginNight();
    var nightLog = []; for (g.night = 0; g.night <= 20; g.night++) nightLog.push(states.map(live).map((r, i) => [r.called, leaderIndex(r.a), r.n, r.left, leaderIndex(g.final[states[i].code].a)]));
    JSON.stringify(nightLog)`));
  for (const setup of ["", "g.third = 1", "g.third = 2", "g.settings[7] = 2"]) {
    const steps = nights(setup);
    steps.forEach((now, t) => now.forEach(([called, winner, , , final], i) => {
      if (called) assert.equal(winner, final, `${setup} state ${i} step ${t}`);
      if (t && steps[t - 1][i][0]) assert.ok(called, "A call is never taken back");
    }));
    assert.ok(steps[20].every((r) => r[0] && !r[3]), "Everything is counted by 4 AM");
  }
  const steps = nights("");
  const closes = JSON.parse(c.eval("JSON.stringify(states.map((s) => (closing[s.code] - 18) * 2))"));
  steps.forEach((now, t) => now.forEach((r, i) => t <= closes[i] && assert.equal(r[2], 0, "No votes before the polls close")));
  const gaps = JSON.parse(c.eval("JSON.stringify(states.map((s) => { const r = g.final[s.code]; return Math.abs(r.v[0] - r.v[1]) / r.n; }))"));
  const waits = gaps.map((gap, i) => [gap, steps.findIndex((now) => now[i][0]) - closes[i]]);
  assert.ok(waits.filter(([gap]) => gap >= 0.2).every(([, wait]) => wait === 1), "Safe states are called half an hour after closing");
  assert.ok(steps[8].filter((r) => r[0]).length >= 15, "Plenty is called by 10 PM");
});

test("Debate answers mark your position and warn before you break a signature issue", () => {
  for (const party of [0, 1]) {
    const c = loadGame();
    c.eval(`start(${party}, 0, 0, 15, 0, 0, 1, 1, false, { rules: 0, season: true, seed: 77 }); g.t = debateSlots[0]; var k = debateTopic(g.t)[2]; g.platform[k] = ${party ? 1 : -1}`);
    const answers = () => [...c.eval("g.onStage = null; openDebate(); dialog.innerHTML").matchAll(/answerDebate\((\d)\)">(.*?)<\/button>/g)].map((m) => (/Your position/.test(m[2]) ? "yours" : /Breaks a signature/.test(m[2]) ? "breaks" : ""));
    const mine = party ? 2 : 0;
    c.eval("g.signatures = []");
    assert.deepEqual(answers(), [0, 1, 2, 3].map((i) => (i === mine ? "yours" : "")));
    c.eval(`g.signatures = [{ issue: k, side: ${party ? 1 : -1} }]`);
    assert.deepEqual(answers(), [0, 1, 2, 3].map((i) => (i === mine ? "yours" : i < 3 ? "breaks" : "")), "Raising money breaks nothing");
    c.eval("g.signatures[0].broken = true");
    assert.deepEqual(answers(), [0, 1, 2, 3].map((i) => (i === mine ? "yours" : "")), "Already broken");
  }
});

test("Rivals only mention the primaries once they're over", () => {
  const c = loadGame(), random = Math.random;
  c.eval("start(0, 0, 0, 15, 0, 0, 1, 1, false, { rules: 0, season: true })");
  const heard = (turn) => JSON.parse(c.eval(`var heard = []; for (let i = 0; i < 30; i++) { Math.random = () => (i % 10) / 10; g.t = ${turn}; delete g.rebuttal?.key; heard.push(rebuttalLine(1)); } JSON.stringify(heard)`));
  try {
    assert.ok(heard(4).every((x) => !/since the primaries/.test(x)), "Not while the primaries are on");
    assert.ok(heard(14).some((x) => /since the primaries/.test(x)), "Still used in the fall");
  } finally {
    Math.random = random;
  }
});

test("A primary rival's attack ads end when you win the nomination", () => {
  const c = loadGame();
  c.eval("start(0, 0, 0, 15, 0, 0, 1, 1, false, { rules: 0, season: true }); g.t = 11; g.primary = { CA: { v: [9, 0, 0, 0, 0, 0, 0], a: [9999, 0, 0, 0, 0, 0, 0], n: 9, y: 9, q: 1, won: 9999, rows: [] } }; g.rivals.attack = { by: g.people[1].name, hit: 1, answered: false }");
  assert.match(c.eval("rivalAlert()"), /Under attack/);
  c.eval("nominate(1, true)");
  assert.equal(c.eval("general() && g.mate === g.people[1].name"), true);
  assert.equal(c.eval("g.rivals.attack"), null);
  assert.equal(c.eval("rivalAlert()"), "", "Your running mate isn't attacking you");
  assert.equal(c.eval("rivalSupport()"), 0);
});

test("Answering their ads blunts their steady spending, and online ads win some back", () => {
  const c = loadGame();
  c.eval("start(0, 0, 0, 15, 0, 0, 1, 1, false, { rules: 0, season: true }); g.t = 11; g.primary = { CA: { v: [9, 0, 0, 0, 0, 0, 0], a: [9999, 0, 0, 0, 0, 0, 0], n: 9, y: 9, q: 1, won: 9999, rows: [] } }; nominate(0, true); g.cash = 400000");
  c.eval("var n0 = g.fall.national; runFall(); var plain = g.fall.national - n0; setFall('answer', 3); n0 = g.fall.national; runFall(); var answered = g.fall.national - n0; setFall('answer', 0); setFall('online', 3); n0 = g.fall.national; runFall(); var online = g.fall.national - n0");
  assert.ok(c.eval("Math.abs(plain + theirSpending()) < 1e-9"), "Unanswered, their spending costs the full amount");
  assert.ok(c.eval("answered > plain && answered < 0"), "Answer ads cut the loss");
  assert.ok(c.eval("online > plain"), "Online ads win some back");
});

test("A turn without a move costs momentum and donations, but launch, debates and moves don't", () => {
  const c = loadGame();
  c.eval("start(0, 0, 0, 15, 0, 0, 1, 1, false, { rules: 0, season: true, seed: 77 })");
  assert.equal(c.eval("quietTurn()"), false, "The launch turn is free");
  c.eval("g.firstReleases = true; g.ap = 4");
  assert.equal(c.eval("quietTurn()"), true);
  assert.equal(c.eval("g.ap = 3; quietTurn()"), false, "Any move counts");
  assert.equal(c.eval("g.ap = 4; g.debated = g.t; quietTurn()"), false, "So does a debate");
  assert.equal(c.eval("g.debated = null; g.watch = true; quietTurn()"), false, "Simulated races are left alone");
  // The same turn with the same luck, with and without a move.
  c.eval(`g.watch = false; var turnSave = JSON.stringify(g), after = (ap) => { const real = Math.random; Math.random = () => 0.9; try { g = JSON.parse(turnSave); g.ap = ap; settle(); return [g.m, g.cash, g.lastRecap.quiet]; } finally { Math.random = real; } }; var busy = after(3), idle = after(4)`);
  assert.equal(c.eval("busy[0] - idle[0]"), c.eval("quietRules.momentum"));
  assert.ok(c.eval("idle[1] < busy[1] && !busy[2] && idle[2].includes('quiet')"));
});

test("Repeat ads fade faster in primaries than in the fall, and primary rallies move more voters", () => {
  const c = loadGame();
  // Isolate the season multiplier from the random fall persuasion penalty.
  c.eval("start(0, 0, 0, 15, 0, 0, 1, 1, false, { rules: 0, season: true }); g.mood = null; g.aired = { x: 1 }; var s = states[0], spring = [adStrength('x'), rallyResult(1, s, null, 9e9).gain]; g.t = 12; var fall = [adStrength('x'), rallyResult(1, s, null, 9e9).gain]");
  assert.equal(c.eval("fall[0]"), 0.75);
  assert.ok(c.eval("spring[0] < fall[0]"));
  assert.ok(Math.abs(c.eval("spring[1] / fall[1] - rallyRules.primary")) < 1e-9);
});

test("HQ shows one to-do item and folds the rest, and the launch turn shows its real date", () => {
  const c = loadGame();
  c.eval("quickPrimaries(1, 0, 0, 15, 0, 0, 1, 1, false, { rules: 0, season: true, launchPlan: { resume: 0, place: 15, county: 0, timing: 1, money: [1, 1, 0, 1, 0], savings: 170 } }); if (timer) clearInterval(timer); render()");
  const html = c.eval('document.querySelector("main").innerHTML');
  assert.ok(html.includes(c.eval("launchDate(g.launchPlan.timing)")) && !html.includes("Launch, 2028"));
  assert.match(c.eval("coach()"), /Hold a rally/);
  // Advice follows what's been done and what's affordable, not the number of moves left.
  c.eval("var i = codes.indexOf(nextRaces()[0].s.code); g.cash = 60000; g.ap = 3; g.rallied = { turn: g.t, states: [codes[i]] }");
  assert.match(c.eval("coach()"), /Run TV ads/);
  c.eval("g.cash = 3000");
  assert.match(c.eval("coach()"), /Raise money first/);
  c.eval("g.cash = 60000; g.aired = {}; states[i].cs.forEach((x) => (g.aired[x.tv] = 1))");
  assert.match(c.eval("coach()"), /Explore .* counties/);
  c.eval("g.field[states[i].cs[0].id] = 0.1");
  assert.match(c.eval("coach()"), /Save for the next states/);
  c.eval("openingBrief()");
  assert.ok(c.eval("dialog.innerHTML.includes(fmt(majority()) + ' delegates')"), "The launch message says how to win");
  c.eval("g.ap = 0");
  assert.match(c.eval("coach()"), /End turn/);
  assert.match(c.eval("todoStrip()"), /todoMore.*1 more.*National mood/s);
  c.eval("g.coachOff = true; g.mood.picked = true");
  assert.equal(c.eval("todoStrip()"), "", "Nothing waiting, nothing shown");
  assert.ok(c.eval("moodChip().includes('moodDesk()')"));
});

test("Debate choices describe the risk without giving away the score", () => {
  const c = loadGame();
  c.eval("start(0, 0, 0, 15, 0, 0, 1, 1, false, { rules: 0, season: true, seed: 77 }); g.t = debateSlots[0]; openDebate()");
  const pages = [c.eval("dialog.innerHTML"), c.eval("answerDebate(1); dialog.innerHTML"), c.eval("closingDesk(0); dialog.innerHTML")];
  for (const html of pages) assert.doesNotMatch(html, /[+−]\d|(Gain|lose) \d/);
  assert.ok(pages[1].includes("Risky") && pages[1].includes("Safe"));
});

test("Historical challenges stay hidden, while saved ones and won medals still work", () => {
  const c = loadGame();
  assert.equal(c.eval("historicalOn"), false);
  c.eval("start(); award('stage'); award('challenge'); recordEraWin(2000, 'The Florida margin', 'Alex Carter', 291)");
  const main = () => c.eval('document.querySelector("main").innerHTML'), box = () => c.eval("dialog.innerHTML");
  c.eval("mainMenu()");
  const pages = [main()];
  for (const page of ["quickStart()", "campaignLibrary()", "savesDesk()", "careerLibrary()"]) {
    c.eval(page);
    pages.push(box());
  }
  for (const html of pages) assert.doesNotMatch(html, /historical challenge|timeMachine|Rewrite history/i);
  assert.match(c.eval("scenarioForm()"), /<option>2028<\/option><option>2032/);
  assert.match(pages[4], /1 \/ 27 achievements/);
  assert.equal(c.eval("loadHonors().eras[2000].ev"), 291, "Won medals are kept");
  c.eval("challengeStart(5, 0)");
  const d = loadGame(c.eval("localStorage.trail"));
  assert.ok(d.eval("challengeBar().includes(g.scenario.title)"), "A saved challenge still loads");
});

test("The starter menu offers the same choices as the main menu", () => {
  const page = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8"), c = loadGame();
  c.eval("mainMenu()");
  const main = c.eval('document.querySelector("main").innerHTML').replace(/&amp;/g, "&");
  for (const label of ["Quick Election →", "Create a Politician →", "How to play", "Settings", "Saves & more", "Win the nomination. Take the White House."]) {
    assert.ok(page.includes(label) && main.includes(label), label);
  }
  const app = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
  for (const [, pick] of page.matchAll(/\["(quick|create|settings|help|saves|resume)",/g)) assert.ok(app.includes(`pick === "${pick}"`), pick);
});

test("Research desk keeps public forecasts separate and samples coherent", () => {
  const c=loadGame();
  c.eval("start(0,0,0,15,0,0,1,1,false,{seed:43}); g.firstReleases=true; g.t=16");
  assert.equal(c.eval("pollHouses.length"),32);
  assert.equal(c.eval("localHouse.size"),20);
  assert.ok(c.eval(`[...localHouse].every(([code,id])=>surveyWave(states[codes.indexOf(code)]).reports[0].firm===id)`));
  c.eval("var survey=surveyWave(states[codes.indexOf('IA')]).reports[0], cells=crossRows(survey)");
  assert.ok(c.eval("survey.v.every((x,i)=>x===sum(cells,r=>r.v[i]))"));
  assert.ok(c.eval("Math.abs(sum(adjustedShares(survey),x=>x)-1)<1e-8"));
  assert.ok(c.eval("pollCard(survey,true).includes('Adjusted')"));
  assert.ok(c.eval("houseModel(0,0).estimate!==houseModel(1,0).estimate"));
  assert.ok(c.eval("var dem=houseModel(0,0).estimate; g.p=1; var rep=houseModel(0,0).estimate; g.p=0; dem===-rep"));
  assert.ok(c.eval("var u=publicBlend(nationwide().reports), w=colbaltForecast(u); surveyWave(states[0]).internal=survey; g.surveyMode=2; JSON.stringify(w)===JSON.stringify(colbaltForecast(u))"));
  assert.equal(c.eval("sum(w,x=>x)"),200);
  c.eval("firmGuide()");
  assert.ok(c.eval('["Peachtree Courier","Lone Star Dispatch"].every(x=>dialog.innerHTML.includes(x))'));
});

test("Research desk upgrades tighten estimates without changing voters", () => {
  const c=loadGame();
  c.eval("start(1,0,0,15,0,0,1,1,false,{seed:10}); g.cash=20000; var before=poll(states[0]).q, actual=laneBook().national, err=()=>sum(laneEstimate().map((x,i)=>Math.abs(actual[i]-x)),x=>x)");
  for(let j=1;j<=4;j++) {
    assert.ok(c.eval(`var prior=err(); buyAnalyst(${j},-1); err()<prior && Math.abs(sum(laneEstimate(),x=>x)-1)<1e-9`));
  }
  assert.equal(c.eval("poll(states[0]).q"),c.eval("before"));
  assert.equal(c.eval("g.cash"),12250);
  assert.ok(c.eval("var oldAP=g.ap; pushNickname(0); pushNickname(0); g.ap===oldAP-1 && g.people[0].triedTag"));
});

test("Research maps use matching counties, and scenario changes cannot spend or vote",()=>{
  const c=loadGame();
  c.eval("start(0,0,0,15,0,0,1,1,false,{seed:84}); var countyTest=states[0].cs.find(x=>snapshot.county[x.source][0]==='01001')");
  assert.equal(c.eval("localFacts(countyTest).travel"),27.9);
  assert.equal(c.eval("localFacts(countyTest).rent"),1263);
  assert.ok(c.eval("counties.every(x=>localAgenda(x).every(Number.isFinite))"));
  assert.ok(c.eval("Math.abs(scenarioShift(countyTest,swingGroups.map(()=>10))-.1)<1e-8"));
  c.eval("var priorVotes=poll(states[0]).q, priorCash=g.cash; researchDesk(0,0,9); swingDesk();refreshSwing()");
  assert.equal(c.eval("poll(states[0]).q"),c.eval("priorVotes"));
  assert.equal(c.eval("g.cash"),c.eval("priorCash"));
});
test("Census allocations preserve the House, DC and stable intercensal weights",()=>{
  const c=loadGame();
  c.eval("start(0,0,0,15,0,0,1,1,false,{seed:81}); g.growthPath=1;g.year=2032;world();var firstSeats=states.map(x=>x.ev).join();g.year=2036;world()");
  assert.equal(c.eval("states.map(x=>x.ev).join()"),c.eval("firstSeats"));
  assert.equal(c.eval("sum(states,s=>s.ev)"),538);
  assert.equal(c.eval("states[codes.indexOf('DC')].ev"),3);
  assert.equal(c.eval("controlCounts()[0][1]"),435);
  assert.ok(c.eval("states.every(s=>s.pop>0 && s.cs.every(x=>Number.isFinite(x.d)))"));
});
test("Election research freezes public odds and leaves officeholders alone during the count",()=>{
  const c=loadGame();
  c.eval("start(0,0,0,15,0,0,1,1,false,{seed:83});g.t=18;g.firstReleases=true;beginNight();g.night=10;var savedSeats=JSON.stringify(g.offices);projectControl(states.map(live))");
  assert.ok(c.eval("savedSeats===JSON.stringify(g.offices)"));
  assert.equal(c.eval("sum(g.researchSnapshot.wins,x=>x)"),200);
  c.eval("g.night=20;certify();autopsy()");
  assert.match(c.eval("dialog.innerHTML"),/Pollster accuracy/);
  assert.doesNotMatch(c.eval("dialog.innerHTML"),/NaN|undefined/);
});

test("Every analysis screen opens as a War Room tab, and only the ones that apply are offered", () => {
  const c = loadGame();
  c.eval("start(); render()");
  const open = () => c.eval("warTabs.filter(warTabReady).map((x) => { globalThis[x[2]](); return [x[0], warTab, dialog.innerHTML.includes('aria-current=\"page\" onclick=\"' + x[2] + '()\"'), dialog.classList.contains('warRoom')]; })");
  for (const [label, tab, current, wide] of open()) {
    assert.equal(tab, label);
    assert.ok(current && wide, label);
  }
  assert.ok(!c.eval("warTabs.filter(warTabReady).some((x) => x[0] === 'Autopsy')"), "The autopsy waits for a result");
  c.eval("warTab = 'Party lanes'; g.t = 12; openWar()");
  assert.equal(c.eval("warTab"), "Forecast", "A tab that no longer applies falls back to the first one");
  c.eval("modal('Anything else', '')");
  assert.ok(!c.eval("dialog.classList.contains('warRoom')"), "Other windows keep their size");
});

test("Rivals pick lanes by voters and crowding, and only new primaries get harder", () => {
  const c = loadGame();
  for (const party of [0, 1]) {
    let empty = 0, crowded = 0;
    for (let k = 0; k < 12; k++) {
      c.eval(`start(${party},0,0,15,0,0,1,1,false,{seed:${k * 31 + 7}, archetype:1})`);
      const taken = c.eval("Array(6).fill(0).map((_, j) => laneField().filter((x) => x.lane === j).length)");
      if (!c.eval(`[${taken}][leaderIndex(laneBook().national)]`)) empty++;
      if (Math.max(...taken) >= 4) crowded++;
      assert.ok(c.eval("g.people.every((p, i) => candidateLane(p, i + 1) === p.lane && campaignTypes[g.p][p.lane][1] === p.ideology)"));
    }
    assert.ok(empty <= 1, `Someone runs in the biggest lane: ${empty} empty`);
    assert.ok(crowded <= 1, `Rivals avoid pile-ups: ${crowded}`);
  }
  assert.ok(c.eval("primaryShift()") < 0);
  assert.equal(c.eval("g.t = 12; primaryShift()"), 0, "The fall keeps its own difficulty");
  assert.equal(c.eval("g.t = 0; delete g.rivals.lanes; primaryShift()"), 0, "Campaigns already underway don't get harder");
  assert.ok(c.eval("primaryTest.every((x, i) => !i || x + difficultyShift[i] <= primaryTest[i - 1] + difficultyShift[i - 1])"), "Every level is at least as hard as the one before");
});

test("Speech topics help or hurt, and repeating one wears it out", () => {
  const c = loadGame();
  c.eval("start(0,0,0,15,0,0,1,1,false,{seed:9}); g.cash = 50000; var s0 = states[0]");
  assert.equal(c.eval("speechEffect(-1, s0, null)"), 0);
  const all = c.eval("states.flatMap((s) => localTopics.map((_, j) => speechEffect(j, s, null)))");
  assert.ok(Math.min(...all) < -0.1 && Math.max(...all) > 0.1);
  const first = c.eval("speechEffect(2, s0, null)");
  c.eval("rallyNow(0, s0, null, null, 2)");
  assert.ok(Math.abs(c.eval("speechEffect(2, s0, null)") - (first - 0.15)) < 1e-9);
  assert.equal(c.eval("g.t += speechRules.memory; speechEffect(2, s0, null)"), first, "People forget");
  assert.match(c.eval("speechPicker(s0, null)"), /%/);
});

test("The Oval Office shows the cabinet and Congress, and its screens are White House tabs", () => {
  const c = loadGame();
  c.eval("start(); g.t = 18; beginNight(); certify(); g.won = true; inaugurate(); dialog.close(); render()");
  const page = c.eval('document.querySelector("main").innerHTML');
  assert.equal(page.match(/class="ovalPost/g).length, 5);
  assert.match(page, /Your party in Congress/);
  // The test page has no real selectors for this, so stand in for the screen behind the window.
  const tabs = c.eval(`(() => { const real = document.querySelector; document.querySelector = (q) => (q === "main > .oval" ? {} : q === "main > .desk" ? null : real.call(document, q)); try { return ovalTabs.map((x) => { globalThis[x[2]](); return [x[0], dialog.innerHTML]; }); } finally { document.querySelector = real; } })()`);
  for (const [label, html] of tabs) assert.ok(html.includes("White House") && html.includes(`aria-current="page"`), label);
});

test("The run-up year, launch day and party rules keep their panels inside the desktop columns", () => {
  const c = loadGame();
  const page = () => c.eval('document.querySelector("main").innerHTML');
  const balanced = (html) => assert.equal((html.match(/<div[ >]/g) || []).length, (html.match(/<\/div>/g) || []).length);
  c.eval(`start(0, 0, 0, 15, 0, 0, 1, 1, false, { rules: 0, season: true, launchPlan: { resume: 0, place: 15, county: 0, timing: 1, money: [1, 1, 0, 1, 0], savings: 170 } }); if (midtermOpen()) { playMidterm(true); finishMidterm(); } if (insiderOpen()) render()`);
  if (c.eval("insiderOpen()")) {
    assert.match(page(), /class=voteCols/);
    balanced(page());
    c.eval("holdVotes()");
  }
  c.eval("if (!g.runup) beginRunup(); render()");
  const year = page();
  assert.ok(year.indexOf("Build your campaign") < year.indexOf("runupSide") && year.indexOf("runupSide") < year.indexOf("The field"));
  balanced(year);
  c.eval("g.runup.event = null; launchRunup(); render()");
  assert.match(page(), /class=launchGrid/);
  balanced(page());
});

test("Save files bring back a whole campaign or everything, unchanged", () => {
  const c = loadGame();
  c.eval("start(0,0,0,15,0,0,1,1,false); g.name = \"Pat O'Neil\"; for (let i = 0; i < 6; i++) { action(3); action(1); g.debated = g.t; advance(); } saveToSlot(1)");
  const before = c.eval("JSON.stringify(g)");
  assert.ok(c.eval("g.t") > 2);
  assert.equal(c.eval("JSON.stringify(readSaveFile(campaignFile()).campaign)"), before);
  assert.equal(c.eval("JSON.stringify(readSaveFile(JSON.stringify(g)).campaign)"), before, "older Export universe files load too");
  c.eval("localStorage.trail = JSON.stringify(g); var kept = readSaveFile(everythingFile()).keys");
  assert.equal(c.eval("kept.trail"), before);
  assert.equal(c.eval("JSON.parse(kept.trailSlots)[1].data"), before);
  c.eval("var file = campaignFile(); start(1,0,0,15,0,0,1,1,false); useSave(readSaveFile(file))");
  assert.equal(c.eval("g.name"), "Pat O'Neil");
});

test("A save file from someone else can't run code, and a bad one changes nothing", () => {
  const c = loadGame();
  c.eval("start(0,0,0,15,0,0,1,1,false)");
  const bad = JSON.parse(c.eval("campaignFile()"));
  bad.campaign.name = `<img src=x onerror=alert(1)>`;
  bad.campaign.news = [`" onmouseover="alert(1)`, `');alert(1);//`, "<b>Fine</b>"];
  c.eval(`var made = readSaveFile(${JSON.stringify(JSON.stringify(bad))}).campaign`);
  assert.ok(!/<img|onerror=/.test(c.eval("made.name")));
  assert.ok(!/["']|onmouseover=/.test(c.eval("made.news[0] + made.news[1]")));
  assert.equal(c.eval("made.news[2]"), "<b>Fine</b>");
  for (const text of ["", "[]", "null", "{}", '{"game":"drive-to-1600","format":1,"kind":"everything","keys":{}}', '{"game":"drive-to-1600","format":2}', '{"game":"drive-to-1600","format":1,"kind":"everything","keys":{"trail":"{oops"}}'])
    assert.throws(() => c.eval(`readSaveFile(${JSON.stringify(text)})`), undefined, text);
});

test("The installed app keeps the same save list and survives a damaged save file", () => {
  const os = require("os"), saves = require("../desktop-app/saves.js"), dir = fs.mkdtempSync(path.join(os.tmpdir(), "drive-"));
  const list = (file) => fs.readFileSync(path.join(root, file), "utf8").match(/const saveKeys = (\[.*?\])/)[1];
  assert.equal(list("basics.js"), list("desktop-app/preload.js"));
  assert.equal(saves.load(dir), null);
  saves.write(dir, { trail: "one" }, 1);
  saves.write(dir, { trail: "two" }, 2);
  assert.equal(saves.load(dir).keys.trail, "two");
  fs.writeFileSync(path.join(dir, "save.json"), '{"keys":');
  assert.equal(saves.load(dir).keys.trail, "one");
  saves.write(dir, { trail: "three" }, 3);
  fs.writeFileSync(path.join(dir, "save.json"), "");
  assert.equal(saves.load(dir).keys.trail, "one", "a damaged file never replaces the good copy");
  fs.rmSync(dir, { recursive: true });
});

test("Every button calls a function that exists, and you can drop out before the primaries", () => {
  const files = scripts.map((f) => [f, fs.readFileSync(path.join(root, f), "utf8")]);
  const all = files.map((x) => x[1]).join("\n"),
    known = new Set([...all.matchAll(/function\s*\*?\s*(\w+)|(?:const|let|var|,)\s*(\w+)\s*=/g)].map((m) => m[1] || m[2]));
  for (const [file, src] of files)
    for (const m of src.matchAll(/(?:onclick|onchange|oninput)=\\?["']([^"'`]*)/g))
      for (const [, name] of m[1].matchAll(/(?<![\w.])([a-zA-Z_]\w+)\(/g)) assert.ok(name === "if" || name === "for" || known.has(name), `${file}: ${name}`);
  const c = loadGame();
  c.eval("start(0,0,0,15,0,0,1,1,false,{rules:0,season:true,launchPlan:{resume:0,place:15,county:0,timing:1,money:[1,1,0,1,0],savings:170}}); g.midterm = { done: true }; g.opening = true; beginRunup(); launchRunup(); announceNow(); askQuitRunup(); runConfirm(true)");
  assert.equal(c.eval("g.done && g.runup.done"), true);
});

test("The controller highlight moves to the closest control in line", () => {
  const c = loadGame();
  c.eval("var box = (n, x, y, w = 100, h = 40) => ({ n, rect: { x, y, w, h } }), grid = [box('right', 120, 0), box('far right', 400, 0), box('below', 0, 60), box('below right', 120, 50)], from = { x: 0, y: 0, w: 100, h: 40 }");
  assert.equal(c.eval("padNearest(from, grid, 'right').n"), "right");
  assert.equal(c.eval("padNearest(from, grid, 'down').n"), "below");
  assert.equal(c.eval("padNearest(from, grid, 'up')"), null);
  assert.equal(c.eval("padNearest(from, grid, 'left')"), null);
  assert.equal(c.eval("[padKind('Xbox 360 Controller'), padKind('DualSense (Vendor: 054c)'), padKind('Pro Controller (Vendor: 057e)')].join()"), "xbox,sony,nintendo");
});

test("Music fits the moment, and every piece has a file and a credit", () => {
  const c = loadGame();
  const used = c.eval("JSON.stringify(Object.values(moods).flatMap((x) => x[0]))"), known = c.eval("JSON.stringify(Object.keys(pieces))");
  assert.deepEqual([...new Set(JSON.parse(used))].sort(), JSON.parse(known).sort());
  assert.deepEqual(fs.readdirSync(path.join(root, "music")).sort(), JSON.parse(known).map((x) => x + ".mp3").sort());
  c.eval("start(0,0,0,15,0,0,1,1,false); document.querySelector = () => null");
  assert.equal(c.eval("musicMood()"), "plan");
  assert.equal(c.eval("g.night = 3; musicMood()"), "night");
  assert.equal(c.eval("g.night = null; g.done = true; g.won = true; musicMood()"), "win");
  assert.equal(c.eval("g.won = false; musicMood()"), "plan");
});

test("Every achievement is listed once, awarded somewhere, and earned at the right moment", () => {
  const c = loadGame(), known = JSON.parse(c.eval("JSON.stringify(Object.keys(honors))"));
  assert.deepEqual(JSON.parse(c.eval("JSON.stringify(honorGroups.flatMap((x) => x[1]))")).sort(), known.slice().sort());
  const code = fs.readdirSync(root).filter((f) => f.endsWith(".js")).map((f) => fs.readFileSync(path.join(root, f), "utf8")).join("\n");
  for (const id of known) assert.ok(code.includes(`"${id}"`) && new RegExp(`award\\([^)]*"${id}"`).test(code), id);
  const has = (id) => c.eval(`!!g.medals?.${id}`), fresh = (extra = "") => c.eval(`start(0,0,0,15,0,0,1,1,false,{seed:5}); g.medals = {}; ${extra}`);
  fresh(); c.eval("primaryMedals(3, 4)"); assert.ok(has("firstWin") && !has("bigNight"));
  fresh(); c.eval("primaryMedals(0, 9)"); assert.ok(!has("firstWin") && !has("bigNight"));
  fresh(); c.eval("primaryMedals(4, 4)"); assert.ok(!has("bigNight"));
  c.eval("primaryMedals(5, 5)"); assert.ok(has("bigNight"));
  fresh("g.standing = 2"); c.eval("nominationMedals(true)"); assert.ok(has("nominee") && has("underdog") && !has("floor"));
  fresh("g.standing = 1"); c.eval("nominationMedals(false)"); assert.ok(!has("underdog") && has("floor"));
  // November: every state is a 60-40 win or loss, set by hand.
  const fall = (won, ev, mine, challenge = 2) => {
    fresh(`g.won = ${won}; g.challenge = ${challenge}; g.final = {}`);
    c.eval(`for (const s of states) { const mine = (${mine})(s); g.final[s.code] = { v: names().map((_, i) => (i === 0 ? (mine ? 60 : 40) : i === 1 ? (mine ? 40 : 60) : 0)) }; } electionMedals(${ev})`);
  };
  fall(true, 285, "(s) => partyLean(s) > 0.5 || s.code === 'PA'"); assert.ok(has("victory") && has("photoFinish") && !has("sweep") && !has("crossover") && !has("iron"));
  fall(true, 286, "(s) => true", 4); assert.ok(!has("photoFinish") && has("crossover") && has("iron") && !has("splitVote"));
  fall(true, 300, "(s) => ['CA', 'NY'].includes(s.code)"); assert.ok(has("splitVote"));
  fall(false, 260, "(s) => true", 4); assert.ok(!has("victory") && !has("photoFinish") && !has("iron") && has("crossover"));
  fresh("g.approval = 60; g.legacyPoints = 80; g.judges = 0"); c.eval("termMedals()"); assert.ok(!has("legacy"));
  c.eval("g.legacyPoints = 85; termMedals()"); assert.ok(has("legacy"));
  fresh("g.midterm = { auto: true, own: { won: true, margin: 6 } }"); c.eval("finishOwnRace()"); assert.ok(!has("homeSeat"), "A quick start plays the midterms for you");
  fresh("g.midterm = { own: { won: true, margin: 6 } }"); c.eval("finishOwnRace()"); assert.ok(has("homeSeat"));
  fresh("g.watch = true"); c.eval("primaryMedals(5, 5)"); assert.ok(!has("bigNight"), "Watched races don't count");
});

test("Officeholders, candidates and polling firms are all made up", () => {
  const c = loadGame();
  const files = fs.readdirSync(root).filter((f) => /\.(js|html)$/.test(f) && !f.startsWith("backup-")).map((f) => fs.readFileSync(path.join(root, f), "utf8")).join("\n");
  // A sample of the real names these files used to hold.
  for (const name of ["Tuberville", "Klobuchar", "Murkowski", "Ruben Gallego", "Susan Collins", "Ken Paxton", "Quinnipiac", "YouGov", "Marist", "Siena", "SSRS", "Emerson College", "Marquette Law", "Muhlenberg College"]) assert.ok(!files.includes(name), name);
  const names = JSON.parse(c.eval("JSON.stringify([...Object.values(incoming).flat().map((r) => r[1]), ...midtermStatewide.map((r) => r[2]), ...Object.values(midtermHouse).flat().filter(Boolean).map((r) => r[0])])"));
  assert.equal(names.length, 1074, "One name for every seat and runner-up");
  for (const name of names) assert.match(name, /^\S+ \S+$/);
  assert.equal(c.eval("new Set(pollHouses.map((x) => x[0])).size"), 32);
  // Opponents never share a first or last name.
  c.eval("startWithMidterm(0, 0, 0, 15, 0, 0, 1, 1, false, { name: 'Pat Doe' }); playMidterm(true); finishMidtermCount()");
  assert.deepEqual(JSON.parse(c.eval("JSON.stringify(g.midterm.races.filter((r) => r.loser && r.margin != null && r.name.split(' ').some((x) => r.loser.split(' ').includes(x))).map((r) => r.name + ' v ' + r.loser))")), []);
  // The two senators elected governor are the only ones listed twice in their state.
  assert.equal(c.eval('["MN", "TN"].every((code) => risingSenator(code)[0] === "Governor")'), true);
  // The rest of the 2026 result is still the real one.
  c.eval("startWithMidterm(0, 0, 0, 15, 0, 0, 1, 1, false, {}); playMidterm(true); finishMidtermCount(); officials(15)");
  assert.match(c.eval("dialog.innerHTML"), /Every officeholder is fictional/);
  assert.ok(!c.eval("dialog.innerHTML").includes("wikipedia"));
});

test("Menu photos and career examples show no living politicians, and the desktop build leaves out retired photos", () => {
  const c = loadGame(), living = /Obama|Clinton|Trump|Biden|George W\. Bush|Yang|Tim Scott|Buttigieg|Hurd|Ernst|Romney|Sanders|Gore|Haley/;
  const shown = JSON.parse(c.eval("JSON.stringify(catalog)")), paths = JSON.parse(c.eval("JSON.stringify(presidents)"));
  assert.equal(shown.length, 38);
  assert.equal(new Set(shown.map((x) => x[0])).size, 38);
  for (const x of shown) {
    assert.ok(!living.test(x[2]) && fs.existsSync(path.join(root, x[0])), x[2]);
    assert.ok(/^https:/.test(x[6]) && !/undefined/.test(c.eval(`photoByline(catalog.find((a) => a[0] === "${x[0]}"))`)));
  }
  assert.ok(!living.test(paths.map((x) => x[1]).join()) && !living.test(c.eval("pathHistory()")));
  for (const [, name, year, jobs] of paths) for (const [, years, start] of jobs) assert.ok(start + years <= year, name);
  const filter = require("../desktop-app/package.json").build.extraResources[0].filter;
  const used = shown.map((x) => x[0]).concat(["bain12.webp", "bain1.webp", "bain8.webp", "og.jpg"]);
  for (const f of fs.readdirSync(root).filter((x) => /\.(webp|jpg)$/.test(x))) {
    const left = filter.includes("!" + f) || (f.startsWith("card-") && filter.includes("!card-*.webp"));
    assert.equal(left, !used.includes(f), f);
  }
});

test("On laptop screens the map note gets its own line and alerts keep their buttons on the right", () => {
  const css = fs.readFileSync(path.join(root, "style.css"), "utf8");
  assert.ok(/@media\(min-width:1600px\) and \(max-width:1899px\)\{[^@]*\.mapNote \{order:1;flex:1 0 100%/.test(css));
  assert.ok(/\.todo \.invitation > \.tools \{grid-column:2/.test(css));
});

if (process.exitCode) {
  console.error("Test suite FAILED.");
} else {
  console.log(`\nAll ${passed} Trailhead regression test suites passed.`);
}
