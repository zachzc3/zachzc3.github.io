#!/usr/bin/env node
"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const scripts = [
  "data.js",
  "officials.js",
  "snapshot.js",
  "expansion.js",
  "season.js",
  "issues.js",
  "portraits.js",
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
    Math,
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
  assert.equal(matches.length, 6, "Expected 6 versioned assets in index.html");
  assert.equal(new Set(matches).size, 1, "All ?v=campaignNN tags must match: " + matches.join(", "));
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
    g.t = 12; g.ap = 4; g.cash = 5000; g.m = 0; g.oppoCount = 0; g.oppoTurn = null;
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

if (process.exitCode) {
  console.error("Test suite FAILED.");
} else {
  console.log(`\nAll ${passed} Trailhead regression test suites passed.`);
}
