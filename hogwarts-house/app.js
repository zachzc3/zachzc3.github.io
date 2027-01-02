(() => {
  'use strict';

  const HOUSE_ORDER = ['gryffindor', 'slytherin', 'ravenclaw', 'hufflepuff'];
  const ROMAN = ['I', 'II', 'III', 'IV'];
  const FEEDBACK_KEY = 'sorting_feedback_v1';
  const THEME_KEY = 'sorting_theme';

  let DATA = null;
  let currentIndex = 0;
  let answers = []; // Array of chosen option IDs ('a' | 'b' | 'c' | 'd') in scenario order
  let optionOrders = []; // Shuffled option orders per scenario for the current run
  let isTransitioning = false;
  let lastResult = null;
  let votedThisResult = false;
  let plea = null; // House the sorted person asked for when the Hat was torn
  let ceremonyId = 0; // Bumped to cancel a ceremony that is still running
  let skipWait = null;
  const crestImages = {};
  let crestsReady = Promise.resolve();

  const $ = (id) => document.getElementById(id);

  const views = {
    start: $('view-start'),
    quiz: $('view-quiz'),
    calc: $('view-calc'),
    result: $('view-result'),
  };

  /* -------------------- Theme -------------------- */
  function initTheme() {
    const toggle = $('theme-toggle');
    const label = $('theme-label');

    function syncLabel() {
      const dark = document.documentElement.getAttribute('data-theme') === 'dark';
      label.textContent = dark ? 'Light' : 'Dark';
      toggle.setAttribute('aria-pressed', String(dark));
    }

    syncLabel();

    toggle.addEventListener('click', () => {
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      const next = isDark ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch (e) {}
      syncLabel();
    });
  }

  /* -------------------- House Crests -------------------- */
  function crestHTML(houseId) {
    return `<img class="crest" src="img/${houseId}.webp" alt="${DATA.houses[houseId].name} crest" data-house="${houseId}" />`;
  }

  function preloadCrests() {
    crestsReady = Promise.all(
      HOUSE_ORDER.map((id) => {
        const img = new Image();
        img.src = `img/${id}.webp`;
        return img.decode().then(
          () => { crestImages[id] = img; },
          () => {} // The card still renders, just without a crest
        );
      })
    );
  }

  function renderCrestBanners() {
    const markup = HOUSE_ORDER.map(crestHTML).join('');
    $('hero-crests').innerHTML = markup;
    $('calc-crests').innerHTML = markup;
  }

  /* -------------------- View Switching -------------------- */
  function showView(name) {
    Object.entries(views).forEach(([key, el]) => {
      el.hidden = key !== name;
    });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  /* -------------------- Shuffle Helper -------------------- */
  function shuffledCopy(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  /* -------------------- Quiz Flow -------------------- */
  function startQuiz() {
    ceremonyId += 1;
    plea = null;
    currentIndex = 0;
    answers = new Array(DATA.scenarios.length).fill(null);
    optionOrders = DATA.scenarios.map((s) => shuffledCopy(s.options));
    isTransitioning = false;
    votedThisResult = false;
    clearHash();
    showView('quiz');
    renderQuestion();
  }

  function renderQuestion() {
    const total = DATA.scenarios.length;
    const scenario = DATA.scenarios[currentIndex];
    const opts = optionOrders[currentIndex];

    $('q-counter').textContent = `SCENARIO ${currentIndex + 1} OF ${total}`;
    $('q-label').textContent = scenario.label;
    $('btn-back').hidden = currentIndex === 0;

    const segsEl = $('progress-segs');
    segsEl.setAttribute('aria-valuenow', String(currentIndex + 1));
    segsEl.innerHTML = '';
    for (let i = 0; i < total; i++) {
      const seg = document.createElement('div');
      seg.className = 'seg';
      if (i < currentIndex) {
        seg.classList.add(`done-${i % 4}`);
      } else if (i === currentIndex) {
        seg.classList.add('active');
      }
      segsEl.appendChild(seg);
    }

    $('qtext').textContent = scenario.prompt;

    const list = $('options-list');
    list.innerHTML = '';
    opts.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'opt';
      if (answers[currentIndex] === opt.id) {
        btn.classList.add('is-picked');
      }
      btn.innerHTML = `<span class="opt-num" aria-hidden="true">${ROMAN[idx]}</span><span class="opt-text"></span>`;
      btn.querySelector('.opt-text').textContent = opt.text;
      btn.addEventListener('click', () => pickOption(opt.id, btn));
      list.appendChild(btn);
    });
  }

  function pickOption(optionId, btnEl) {
    if (isTransitioning) return;
    isTransitioning = true;
    answers[currentIndex] = optionId;

    if (btnEl) {
      btnEl.classList.add('is-picked');
    }

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const delay = reduced ? 0 : 130;

    window.setTimeout(() => {
      isTransitioning = false;
      if (currentIndex + 1 < DATA.scenarios.length) {
        currentIndex += 1;
        renderQuestion();
      } else {
        runCeremony();
      }
    }, delay);
  }

  function goBack() {
    if (isTransitioning || currentIndex === 0) return;
    currentIndex -= 1;
    renderQuestion();
  }

  /* -------------------- Sorting Hat Ceremony -------------------- */
  const HAT_OPENERS = [
    'Hmm. Let me have a proper look in here.',
    'Ah. Now this is an interesting head.',
    'Hold still. I hear everything, you know.',
    'Well, well. Ten hard calls, and not one of them dull.',
  ];

  const HAT_MUSINGS = {
    gryffindor: 'There is nerve here. Rather a lot of it.',
    slytherin: 'Ambition, yes. A real thirst to prove yourself.',
    ravenclaw: 'A sharp mind. It never stops asking why.',
    hufflepuff: 'A loyal heart. You would carry a friend for miles.',
  };

  function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  // Resolves after ms, or at once when the skip button is pressed
  function pause(ms) {
    return new Promise((resolve) => {
      const timer = window.setTimeout(done, ms);
      function done() {
        window.clearTimeout(timer);
        skipWait = null;
        resolve();
      }
      skipWait = done;
    });
  }

  function lightCrests(ids) {
    $('calc-crests').querySelectorAll('.crest').forEach((el) => {
      el.classList.toggle('is-lit', ids.includes(el.dataset.house));
    });
  }

  function askForHouse(res) {
    return new Promise((resolve) => {
      const box = $('hat-choice');
      box.innerHTML = '';
      const options = [res.winner, res.runnerUp].map((r) => ({
        id: r.id,
        html: `${crestHTML(r.id)}<span>${r.house.name}</span>`,
      }));
      options.push({ id: null, html: '<span>You decide, Hat</span>' });
      options.forEach((o) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'hat-pick';
        btn.innerHTML = o.html;
        const crest = btn.querySelector('.crest');
        if (crest) crest.alt = '';
        btn.addEventListener('click', () => {
          box.hidden = true;
          resolve(o.id);
        });
        box.appendChild(btn);
      });
      box.hidden = false;
      box.querySelector('button').focus({ preventScroll: true });
      box.scrollIntoView({ block: 'nearest' });
    });
  }

  async function runCeremony() {
    ceremonyId += 1;
    const run = ceremonyId;
    const cancelled = () => run !== ceremonyId;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const picked = answers.slice();
    let res = computeResult(picked);
    let skipping = false;

    const card = $('hat-card');
    const line = $('hat-line');
    const skip = $('btn-skip');

    card.classList.remove('is-verdict', 'is-talking');
    card.style.removeProperty('--house');
    $('hat-verdict').innerHTML = '';
    $('hat-choice').hidden = true;
    $('hat-spoken').textContent = '';
    line.textContent = '';
    line.hidden = false;
    skip.hidden = false;
    skip.onclick = () => {
      skipping = true;
      if (skipWait) skipWait();
    };
    lightCrests([]);
    showView('calc');

    async function say(text) {
      if (cancelled()) return;
      $('hat-spoken').textContent = text;
      if (reduced || skipping) {
        line.textContent = text;
      } else {
        card.classList.add('is-talking');
        for (let i = 1; i <= text.length && !skipping; i++) {
          line.textContent = text.slice(0, i);
          await pause(/[.,?]/.test(text[i - 1]) ? 130 : 24);
          if (cancelled()) return;
        }
        line.textContent = text;
        card.classList.remove('is-talking');
      }
      if (!skipping) await pause(reduced ? 1700 : 750);
    }

    if (!reduced) await pause(900); // Hat drops into place
    await say(pickRandom(HAT_OPENERS));
    if (cancelled()) return;

    lightCrests([res.runnerUp.id]);
    await say(HAT_MUSINGS[res.runnerUp.id]);
    if (cancelled()) return;

    if (res.isHatstall) {
      lightCrests([res.winner.id, res.runnerUp.id]);
      skip.hidden = true;
      await say(`But ${res.winner.house.name} or ${res.runnerUp.house.name}? I am torn. Your choice counts for something.`);
      if (cancelled()) return;
      plea = await askForHouse(res);
      if (cancelled()) return;
      res = computeResult(picked, plea);
      skip.hidden = false;
      skipping = false;
      await say(plea ? 'If you are sure, then it had better be\u2026' : 'Leave it to me, then. Better be\u2026');
    } else {
      lightCrests([res.winner.id]);
      await say(`And yet, what you did in \u201c${res.evidence[0].scenario.label}\u201d settles it. Better be\u2026`);
    }
    if (cancelled()) return;

    const house = res.winner.house;
    lightCrests([house.id]);
    line.hidden = true;
    card.style.setProperty('--house', house.color);
    card.classList.add('is-verdict');
    $('hat-verdict').innerHTML = `${crestHTML(house.id)}<strong></strong>`;
    $('hat-verdict').querySelector('.crest').alt = '';
    $('hat-verdict').querySelector('strong').textContent = `${house.name.toUpperCase()}!`;
    $('hat-spoken').textContent = `${house.name}!`;
    await pause(2300);
    if (cancelled()) return;
    finalizeResult(picked, false, plea);
  }

  /* -------------------- Scoring -------------------- */
  function computeResult(answerIds, askedFor = null) {
    const scores = { gryffindor: 0, slytherin: 0, ravenclaw: 0, hufflepuff: 0 };
    const primaryHits = { gryffindor: 0, slytherin: 0, ravenclaw: 0, hufflepuff: 0 };
    const calls = [];

    DATA.scenarios.forEach((scenario, idx) => {
      const optId = answerIds[idx];
      const opt = scenario.options.find((o) => o.id === optId) || scenario.options[0];
      let primaryHouse = null;
      let secondaryHouse = null;

      Object.entries(opt.weights).forEach(([house, pts]) => {
        scores[house] += pts;
        if (pts >= 3) {
          primaryHouse = house;
          primaryHits[house] += 1;
        } else if (pts > 0) {
          secondaryHouse = house;
        }
      });

      calls.push({
        index: idx + 1,
        scenario,
        option: opt,
        primaryHouse,
        secondaryHouse,
      });
    });

    const totalPoints = Object.values(scores).reduce((sum, v) => sum + v, 0) || 1;

    // Largest-remainder percentage rounding so percentages always sum to 100
    const raw = HOUSE_ORDER.map((id) => {
      const exact = (scores[id] / totalPoints) * 100;
      return {
        id,
        score: scores[id],
        primaryHits: primaryHits[id],
        floor: Math.floor(exact),
        rem: exact - Math.floor(exact),
      };
    });

    let remainder = 100 - raw.reduce((s, r) => s + r.floor, 0);
    const byRem = raw.slice().sort((a, b) => b.rem - a.rem || b.score - a.score);
    for (let i = 0; i < remainder; i++) {
      byRem[i].floor += 1;
    }

    const ranked = raw
      .map((r) => ({
        id: r.id,
        house: DATA.houses[r.id],
        score: r.score,
        primaryHits: r.primaryHits,
        pct: r.floor,
      }))
      .sort((a, b) => b.score - a.score || b.primaryHits - a.primaryHits || HOUSE_ORDER.indexOf(a.id) - HOUSE_ORDER.indexOf(b.id));

    let winner = ranked[0];
    let runnerUp = ranked[1];
    const gap = winner.pct - runnerUp.pct;
    const isHatstall = gap <= 5;

    // In a Hatstall the Hat listens, but only about the two houses it was torn between
    const pleaded = isHatstall && (askedFor === winner.id || askedFor === runnerUp.id);
    if (pleaded && askedFor === runnerUp.id) {
      [winner, runnerUp] = [runnerUp, winner];
    }

    let archetype = '';
    if (winner.pct >= 50 || gap >= 18 || runnerUp.score === 0) {
      archetype = winner.house.pureLine;
    } else {
      archetype = DATA.archetypes[`${winner.id}+${runnerUp.id}`] || winner.house.pureLine;
    }

    // Top 3 evidence items contributing to winning house
    const evidence = calls
      .map((c) => ({
        ...c,
        winPts: c.option.weights[winner.id] || 0,
      }))
      .filter((c) => c.winPts > 0)
      .sort((a, b) => b.winPts - a.winPts || a.index - b.index)
      .slice(0, 3);

    return {
      answerIds,
      ranked,
      winner,
      runnerUp,
      gap,
      isHatstall,
      pleaded,
      archetype,
      evidence,
      calls,
    };
  }

  /* -------------------- Hash URL State -------------------- */
  // "#r=" + ten answers, plus "-" and a house initial when a Hatstall was settled by choice
  function encodeAnswers(answerIds, askedFor) {
    return `#r=${answerIds.join('')}${askedFor ? `-${askedFor[0]}` : ''}`;
  }

  function decodeHash() {
    const m = /^#r=([a-d]{10})(?:-([gsrh]))?$/.exec(window.location.hash.trim());
    if (!m) return null;
    return {
      answerIds: m[1].split(''),
      askedFor: HOUSE_ORDER.find((id) => id[0] === m[2]) || null,
    };
  }

  function clearHash() {
    if (window.location.hash) {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }

  /* -------------------- Render Result -------------------- */
  function finalizeResult(answerIds, isSharedLink, askedFor = null) {
    ceremonyId += 1;
    const res = computeResult(answerIds, askedFor);
    lastResult = res;
    votedThisResult = false;

    const hash = encodeAnswers(answerIds, res.pleaded ? askedFor : null);
    if (window.location.hash !== hash) {
      history.replaceState(null, '', hash);
    }

    showView('result');
    $('shared-banner').hidden = !isSharedLink;

    const winHouse = res.winner.house;
    const card = $('result-card');
    card.style.borderTopColor = winHouse.color;

    $('result-shield').innerHTML = crestHTML(winHouse.id);
    $('result-house').textContent = winHouse.name;
    $('result-rule').style.background = winHouse.color;
    $('result-archetype').textContent = res.archetype;

    const hatstallEl = $('hatstall-badge');
    if (res.isHatstall) {
      hatstallEl.hidden = false;
      hatstallEl.textContent = res.pleaded
        ? `Hatstall: the Hat was torn between ${res.winner.house.name} (${res.winner.pct}%) and ${res.runnerUp.house.name} (${res.runnerUp.pct}%). You asked for ${res.winner.house.name}.`
        : `Hatstall call — razor-close between ${res.winner.house.name} (${res.winner.pct}%) and ${res.runnerUp.house.name} (${res.runnerUp.pct}%).`;
    } else {
      hatstallEl.hidden = true;
    }

    // Breakdown bars
    const barsEl = $('result-bars');
    barsEl.innerHTML = '';
    res.ranked.forEach((entry) => {
      const row = document.createElement('div');
      row.className = 'bar-row';
      row.innerHTML = `
        <span class="bar-name"></span>
        <div class="bar-track"><div class="bar-fill"></div></div>
        <span class="bar-pct"></span>
      `;
      row.querySelector('.bar-name').textContent = entry.house.name;
      row.querySelector('.bar-pct').textContent = `${entry.pct}%`;
      const fill = row.querySelector('.bar-fill');
      fill.style.background = entry.house.color;
      fill.dataset.targetWidth = `${Math.max(entry.pct, 3)}%`;
      barsEl.appendChild(row);
    });

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        barsEl.querySelectorAll('.bar-fill').forEach((el) => {
          el.style.width = el.dataset.targetWidth;
        });
      });
    });

    // Key Evidence
    const evList = $('evidence-list');
    evList.innerHTML = '';
    res.evidence.forEach((ev, idx) => {
      const li = document.createElement('li');
      li.className = 'ev-item';
      const secHouse = ev.secondaryHouse ? DATA.houses[ev.secondaryHouse] : null;
      const primHouse = DATA.houses[ev.primaryHouse];
      const secNote = secHouse ? ` · +1 ${secHouse.name} (${secHouse.trait})` : '';
      const winShare = `+${ev.winPts} ${winHouse.name} (${winHouse.trait})`;
      const detail =
        ev.primaryHouse === winHouse.id
          ? `${winShare}${secNote}. That's ${ev.winPts} of your ${res.winner.score} ${winHouse.name} points.`
          : `+3 ${primHouse.name} (${primHouse.trait}) · ${winShare}. Contributed to your ${res.winner.score} ${winHouse.name} points.`;

      li.innerHTML = `
        <span class="ev-rank" aria-hidden="true">${idx + 1}</span>
        <div>
          <p class="ev-scenario"></p>
          <p class="ev-choice"></p>
          <p class="ev-score"></p>
        </div>
      `;
      li.querySelector('.ev-scenario').textContent = ev.scenario.label;
      li.querySelector('.ev-choice').textContent = `You picked: ${ev.option.text}`;
      li.querySelector('.ev-score').textContent = detail;
      evList.appendChild(li);
    });

    // All 10 Calls accordion
    const allList = $('all-calls-list');
    allList.innerHTML = '';
    res.calls.forEach((c) => {
      const li = document.createElement('li');
      const prim = DATA.houses[c.primaryHouse];
      const sec = DATA.houses[c.secondaryHouse];
      li.innerHTML = `<strong></strong> — <span class="c-pick"></span> <span class="c-tag"></span>`;
      li.querySelector('strong').textContent = c.scenario.label;
      li.querySelector('.c-pick').textContent = c.option.text;
      li.querySelector('.c-tag').textContent = `(+3 ${prim.name}, +1 ${sec.name})`;
      allList.appendChild(li);
    });

    // Reset feedback UI
    document.querySelectorAll('#feedback-chips .chip').forEach((chip) => {
      chip.classList.remove('selected');
      chip.disabled = false;
    });
    const reply = $('feedback-reply');
    reply.hidden = true;
    reply.textContent = '';

    // Generate shareable PNG card once the crest art can be drawn
    crestsReady.then(() => {
      if (lastResult !== res) return;
      const dataUrl = generateResultCardPNG(res);
      $('card-preview-img').src = dataUrl;
      const dl = $('btn-download');
      dl.href = dataUrl;
      dl.download = `hogwarts-house-${winHouse.id}.png`;
    });
  }

  /* -------------------- Shareable PNG Card (Canvas) -------------------- */
  function wrapText(ctx, text, maxWidth) {
    const words = text.split(/\s+/);
    const lines = [];
    let current = '';
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = word;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function generateResultCardPNG(res) {
    const W = 1080;
    const H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const win = res.winner.house;

    // Background paper
    ctx.fillStyle = '#fbfaf6';
    ctx.fillRect(0, 0, W, H);

    // Navy Header
    const headerH = 380;
    ctx.fillStyle = '#14275c';
    ctx.fillRect(0, 0, W, headerH);

    // Gold divider under header
    ctx.fillStyle = '#d9a426';
    ctx.fillRect(0, headerH, W, 12);

    // Crest on right of header
    const crest = crestImages[win.id];
    if (crest) {
      const crestH = 270;
      const crestW = (crestH * crest.naturalWidth) / crest.naturalHeight;
      ctx.drawImage(crest, W - 60 - crestW, 55, crestW, crestH);
    }

    // Header text (left-aligned)
    ctx.fillStyle = '#c3cfe9';
    ctx.font = '700 24px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('10 SCENARIOS SORTED ME INTO', 76, 108);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 96px Georgia, "Times New Roman", serif';
    ctx.fillText(win.name, 72, 214);

    // House color accent underline
    ctx.fillStyle = win.color;
    drawRoundedRect(ctx, 76, 236, 220, 8, 4);
    ctx.fill();

    ctx.fillStyle = '#e6b422';
    ctx.font = '800 24px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText(win.motto, 76, 294);

    ctx.fillStyle = '#c3cfe9';
    ctx.font = '500 24px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText(
      res.isHatstall
        ? `Hatstall call with ${res.runnerUp.house.name} (${res.runnerUp.pct}%)`
        : 'Exact house breakdown below',
      76,
      334
    );

    // Archetype quote
    ctx.fillStyle = '#0e1a36';
    ctx.font = 'italic 700 34px Georgia, "Times New Roman", serif';
    const archLines = wrapText(ctx, `"${res.archetype}"`, W - 152);
    let y = 456;
    archLines.forEach((line) => {
      ctx.fillText(line, 76, y);
      y += 44;
    });

    // Breakdown Bars
    y += 28;
    const barX = 278;
    const barW = 600;
    const barH = 28;

    res.ranked.forEach((entry) => {
      ctx.fillStyle = '#0e1a36';
      ctx.font = '700 28px system-ui, -apple-system, Segoe UI, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(entry.house.name, 76, y + 22);

      // Track
      ctx.fillStyle = '#e6ebf4';
      drawRoundedRect(ctx, barX, y, barW, barH, 14);
      ctx.fill();

      // Fill
      const fillW = Math.max((barW * entry.pct) / 100, 22);
      ctx.fillStyle = entry.house.color;
      drawRoundedRect(ctx, barX, y, fillW, barH, 14);
      ctx.fill();

      // Pct
      ctx.fillStyle = '#0e1a36';
      ctx.font = '800 28px system-ui, -apple-system, Segoe UI, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`${entry.pct}%`, W - 76, y + 22);

      y += 58;
    });

    // Divider line
    y += 18;
    ctx.strokeStyle = '#d6dde9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(76, y);
    ctx.lineTo(W - 76, y);
    ctx.stroke();

    // Key Evidence block
    y += 52;
    ctx.fillStyle = '#b41e22';
    ctx.font = '800 22px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('KEY EVIDENCE', 76, y);

    y += 38;
    res.evidence.forEach((ev, idx) => {
      ctx.fillStyle = '#14275c';
      ctx.font = '800 24px Georgia, "Times New Roman", serif';
      ctx.fillText(ROMAN[idx], 76, y + 2);

      const labelText = `${ev.scenario.label.toUpperCase()}  ·  +${ev.winPts} ${win.name}`;
      ctx.fillStyle = '#4b5770';
      ctx.font = '700 19px system-ui, -apple-system, Segoe UI, sans-serif';
      ctx.fillText(labelText, 126, y);

      ctx.fillStyle = '#0e1a36';
      ctx.font = '600 24px system-ui, -apple-system, Segoe UI, sans-serif';
      const choiceLines = wrapText(ctx, ev.option.text, W - 210).slice(0, 2);
      choiceLines.forEach((line, li) => {
        ctx.fillText(line, 126, y + 32 + li * 30);
      });

      y += 32 + choiceLines.length * 30 + 22;
    });

    // Footer bar
    const footerH = 92;
    ctx.fillStyle = '#14275c';
    ctx.fillRect(0, H - footerH, W, footerH);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 24px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'left';
    ctx.fillText('What Hogwarts House Do You Actually Belong In?', 76, H - 38);

    ctx.fillStyle = '#e6b422';
    ctx.font = '700 22px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('10 HARD CALLS', W - 76, H - 38);

    return canvas.toDataURL('image/png');
  }

  /* -------------------- Copy & Feedback -------------------- */
  async function copyText(text, btn, originalLabel) {
    try {
      await navigator.clipboard.writeText(text);
      btn.textContent = 'Copied!';
    } catch (e) {
      // Fallback for restricted contexts
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        btn.textContent = 'Copied!';
      } catch (err) {
        btn.textContent = 'Copy failed';
      }
      ta.remove();
    }
    window.setTimeout(() => {
      btn.textContent = originalLabel;
    }, 1800);
  }

  function handleFeedback(vote, clickedBtn) {
    if (votedThisResult) return;
    votedThisResult = true;

    document.querySelectorAll('#feedback-chips .chip').forEach((chip) => {
      chip.classList.toggle('selected', chip === clickedBtn);
      chip.disabled = true;
    });

    let stats = { total: 0, close: 0 };
    try {
      const saved = JSON.parse(localStorage.getItem(FEEDBACK_KEY) || 'null');
      if (saved && typeof saved.total === 'number' && typeof saved.close === 'number') {
        stats = saved;
      }
    } catch (e) {}

    stats.total += 1;
    if (vote === 'spot_on' || vote === 'second') {
      stats.close += 1;
    }

    try {
      localStorage.setItem(FEEDBACK_KEY, JSON.stringify(stats));
    } catch (e) {}

    const lines = {
      spot_on: 'The Hat knows.',
      second: 'A borderline call — the Hat paused on that one too.',
      not_really: 'Fair enough — instincts under pressure can surprise you.',
      way_off: 'Noted! Even the Hat has argued with a few students.',
    };

    const reply = $('feedback-reply');
    reply.textContent = `${lines[vote]} On this device: ${stats.close} of ${stats.total} called close.`;
    reply.hidden = false;
  }

  /* -------------------- Events & Boot -------------------- */
  function bindEvents() {
    $('btn-start').addEventListener('click', startQuiz);
    $('btn-back').addEventListener('click', goBack);
    $('btn-again').addEventListener('click', startQuiz);
    $('btn-take-own').addEventListener('click', startQuiz);

    $('brand-home').addEventListener('click', (e) => {
      e.preventDefault();
      ceremonyId += 1;
      clearHash();
      showView('start');
    });

    $('btn-copy').addEventListener('click', (e) => {
      if (!lastResult) return;
      const lines = [
        `The Hat sorted me into ${lastResult.winner.house.name}!`,
        `"${lastResult.archetype}"`,
        '',
        ...lastResult.ranked.map((r) => `${r.house.name}: ${r.pct}%`),
        '',
        window.location.href,
      ].join('\n');
      copyText(lines, e.currentTarget, 'Copy Result');
    });

    $('btn-copy-link').addEventListener('click', (e) => {
      copyText(window.location.href, e.currentTarget, 'Copy Link');
    });

    $('feedback-chips').addEventListener('click', (e) => {
      const btn = e.target.closest('.chip');
      if (!btn || btn.disabled) return;
      handleFeedback(btn.dataset.vote, btn);
    });

    document.addEventListener('keydown', (e) => {
      if (views.quiz.hidden || isTransitioning) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key >= '1' && e.key <= '4') {
        const idx = Number(e.key) - 1;
        const buttons = $('options-list').querySelectorAll('.opt');
        if (buttons[idx]) {
          buttons[idx].click();
        }
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        goBack();
      }
    });

    window.addEventListener('hashchange', () => {
      const decoded = decodeHash();
      if (decoded) {
        finalizeResult(decoded.answerIds, true, decoded.askedFor);
      } else if (!views.result.hidden) {
        showView('start');
      }
    });
  }

  async function init() {
    initTheme();
    try {
      const resp = await fetch('data/scenarios.json');
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      DATA = await resp.json();
    } catch (err) {
      document.querySelector('.stage').innerHTML =
        '<div class="result-card"><h2>Could not load scenarios</h2><p>Run this site from a local server (e.g. <code>python -m http.server</code>) so the browser can load <code>data/scenarios.json</code>.</p></div>';
      console.error(err);
      return;
    }

    preloadCrests();
    renderCrestBanners();
    bindEvents();

    const fromHash = decodeHash();
    if (fromHash) {
      finalizeResult(fromHash.answerIds, true, fromHash.askedFor);
    } else {
      showView('start');
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
