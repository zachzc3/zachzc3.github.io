// Minimal stand-in for the dashboard runtime: loads the JSON data files,
// runs derived calculations, and (re)draws every [data-draw] element.
(function () {
  const FILES = {
    networks: 'data/networks.json',
    shows: 'data/shows.json',
    seasons: 'data/seasons.json',
    streaming: 'data/streaming.json',
    episodes: 'data/episodes.json',
    gauge: 'data/gauge.json',
  };
  const raw = {};
  const calcs = {};
  const memo = {};
  const draws = new Map();
  let state = 'loading';

  function data(id) {
    if (id in raw) return { status: 'ok', data: raw[id] };
    if (calcs[id]) {
      if (state !== 'ok') return { status: state, data: null };
      if (!(id in memo)) {
        const c = calcs[id];
        const ins = c.inputs.map((i) => data(i));
        if (ins.some((x) => x.status !== 'ok')) return { status: 'error', data: null };
        try {
          memo[id] = c.fn(...ins.map((x) => x.data));
        } catch (e) {
          console.error(id, e);
          return { status: 'error', data: null };
        }
      }
      return { status: 'ok', data: memo[id] };
    }
    return { status: state === 'ok' ? 'missing' : state, data: [] };
  }

  const visible = (el) => !el.closest('[hidden]');
  function runOne(name) {
    const fn = draws.get(name);
    if (!fn) return;
    document.querySelectorAll(`[data-draw="${name}"]`).forEach((el) => {
      if (!visible(el)) return;
      try { fn(el); } catch (e) { console.error(name, e); }
    });
  }
  function runAll() { draws.forEach((_, n) => runOne(n)); }

  window.dash = {
    colors: ['var(--c0)', 'var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)'],
    data,
    calc(id, o) { calcs[id] = o; },
    draw(name, fn) {
      if (fn) draws.set(name, fn);
      else runOne(name);
    },
    onData() {},
    params() { return {}; },
    setParams() {},
    resetParams() {},
    refresh() {},
    setLink(id) { history.replaceState(null, '', '#' + id); },
    __start() {
      runAll();
      Promise.all(Object.entries(FILES).map(([k, url]) =>
        fetch(url).then((r) => { if (!r.ok) throw new Error(url); return r.json(); }).then((j) => { raw[k] = j; })))
        .then(() => { state = 'ok'; })
        .catch((e) => { console.error(e); state = 'error'; })
        .then(() => {
          runAll();
          // Redraw when a page tab is shown, and when the width changes.
          new MutationObserver((muts) => {
            if (muts.some((m) => m.target.hasAttribute('data-tab'))) runAll();
          }).observe(document.getElementById('dash-root'), { attributes: true, subtree: true, attributeFilter: ['hidden'] });
          let w = window.innerWidth;
          let t;
          window.addEventListener('resize', () => {
            clearTimeout(t);
            t = setTimeout(() => { if (window.innerWidth !== w) { w = window.innerWidth; runAll(); } }, 150);
          });
        });
    },
  };
})();
