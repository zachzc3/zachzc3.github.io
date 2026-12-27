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

  /* -------------------- SVG Heraldic Shields -------------------- */
  function createShieldSVG(houseId, size) {
    const h = DATA.houses[houseId];
    const fill = h.color;
    const ink = h.textOnColor;
    const innerStroke = houseId === 'hufflepuff' ? 'rgba(14, 26, 54, 0.25)' : 'rgba(255, 255, 255, 0.35)';

    // Subtle emblematic top pip inside each shield
    let emblem = '';
    if (houseId === 'gryffindor') {
      // Three-point crown/flame pip
      emblem = `<path d="M29 19l3-5 3 5 3-3-1 6H27l-1-6 3 3z" fill="${ink}" opacity="0.28"/>`;
    } else if (houseId === 'slytherin') {
      // Diamond/scale pip
      emblem = `<path d="M32 13l5 5-5 5-5-5 5-5z" fill="${ink}" opacity="0.28"/>`;
    } else if (houseId === 'ravenclaw') {
      // Four-point star pip
      emblem = `<path d="M32 13l1.6 3.8 3.9 1.2-3.9 1.2L32 23l-1.6-3.8-3.9-1.2 3.9-1.2L32 13z" fill="${ink}" opacity="0.32"/>`;
    } else {
      // Three-dot trefoil pip
      emblem = `<circle cx="32" cy="15.5" r="2" fill="${ink}" opacity="0.3"/><circle cx="28.5" cy="19.5" r="2" fill="${ink}" opacity="0.3"/><circle cx="35.5" cy="19.5" r="2" fill="${ink}" opacity="0.3"/>`;
    }

    return `
      <svg class="shield-svg" viewBox="0 0 64 76" width="${size}" height="${Math.round(size * 76 / 64)}" role="img" aria-label="${h.name} shield">
        <path d="M4 4h56v44L32 72 4 48V4z" fill="${fill}" />
        <path d="M8.5 8.5h47v37.5L32 66.2 8.5 46V8.5z" fill="none" stroke="${innerStroke}" stroke-width="2" />
        ${emblem}
        <text x="32" y="49" text-anchor="middle" fill="${ink}" font-family="Newsreader, Georgia, serif" font-weight="800" font-size="30">${h.letter}</text>
      </svg>
    `;
  }

  function renderCrestBanners() {
    const markup = HOUSE_ORDER.map((id) => createShieldSVG(id, 68)).join('');
    $('hero-crests').innerHTML = markup;
    $('calc-crests').innerHTML = HOUSE_ORDER.map((id) => createShieldSVG(id, 40)).join('');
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
        runDeliberation();
      }
    }, delay);
  }

  function goBack() {
    if (isTransitioning || currentIndex === 0) return;
    currentIndex -= 1;
    renderQuestion();
  }

  function runDeliberation() {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      finalizeResult(answers.slice(), false);
      return;
    }

    showView('calc');
    const fill = $('calc-bar-fill');
    fill.style.width = '0%';
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        fill.style.width = '100%';
      });
    });

    window.setTimeout(() => {
      finalizeResult(answers.slice(), false);
    }, 820);
  }

  /* -------------------- Scoring -------------------- */
  function computeResult(answerIds) {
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

    const winner = ranked[0];
    const runnerUp = ranked[1];
    const gap = winner.pct - runnerUp.pct;
    const isHatstall = gap <= 5;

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
      archetype,
      evidence,
      calls,
    };
  }

  /* -------------------- Hash URL State -------------------- */
  function encodeAnswers(answerIds) {
    return `#r=${answerIds.join('')}`;
  }

  function decodeHash() {
    const m = /^#r=([a-d]{10})$/.exec(window.location.hash.trim());
    return m ? m[1].split('') : null;
  }

  function clearHash() {
    if (window.location.hash) {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }

  /* -------------------- Render Result -------------------- */
  function finalizeResult(answerIds, isSharedLink) {
    const res = computeResult(answerIds);
    lastResult = res;
    votedThisResult = false;

    const hash = encodeAnswers(answerIds);
    if (window.location.hash !== hash) {
      history.replaceState(null, '', hash);
    }

    showView('result');
    $('shared-banner').hidden = !isSharedLink;

    const winHouse = res.winner.house;
    const card = $('result-card');
    card.style.borderTopColor = winHouse.color;

    $('result-shield').innerHTML = createShieldSVG(winHouse.id, 82);
    $('result-house').textContent = winHouse.name;
    $('result-rule').style.background = winHouse.color;
    $('result-archetype').textContent = res.archetype;

    const hatstallEl = $('hatstall-badge');
    if (res.isHatstall) {
      hatstallEl.hidden = false;
      hatstallEl.textContent = `Hatstall call — razor-close between ${res.winner.house.name} (${res.winner.pct}%) and ${res.runnerUp.house.name} (${res.runnerUp.pct}%).`;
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

    // Generate shareable PNG card
    const dataUrl = generateResultCardPNG(res);
    $('card-preview-img').src = dataUrl;
    const dl = $('btn-download');
    dl.href = dataUrl;
    dl.download = `hogwarts-house-${winHouse.id}.png`;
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

  function drawCanvasShield(ctx, cx, cy, w, h, house) {
    const x = cx - w / 2;
    const y = cy - h / 2;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w, y + h * 0.64);
    ctx.lineTo(cx, y + h);
    ctx.lineTo(x, y + h * 0.64);
    ctx.closePath();
    ctx.fillStyle = house.color;
    ctx.fill();

    // Inner trim
    const pad = 7;
    ctx.beginPath();
    ctx.moveTo(x + pad, y + pad);
    ctx.lineTo(x + w - pad, y + pad);
    ctx.lineTo(x + w - pad, y + h * 0.62);
    ctx.lineTo(cx, y + h - pad * 1.35);
    ctx.lineTo(x + pad, y + h * 0.62);
    ctx.closePath();
    ctx.strokeStyle = house.id === 'hufflepuff' ? 'rgba(14, 26, 54, 0.28)' : 'rgba(255, 255, 255, 0.38)';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = house.textOnColor;
    ctx.font = '800 54px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(house.letter, cx, cy + 4);
    ctx.restore();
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

    // Shield on right of header
    drawCanvasShield(ctx, W - 135, 192, 118, 140, win);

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
        finalizeResult(decoded, true);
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

    renderCrestBanners();
    bindEvents();

    const fromHash = decodeHash();
    if (fromHash) {
      finalizeResult(fromHash, true);
    } else {
      showView('start');
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
