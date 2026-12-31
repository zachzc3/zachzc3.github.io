// Shared by the GitHub Pages projects. Only visit totals stay on this device.
(() => {
  const id = document.currentScript.dataset.project;
  try {
    const key = 'zc.visits.' + id;
    const stats = JSON.parse(localStorage.getItem(key)) || {views:0, days:0};
    const today = new Date().toDateString();
    stats.views++;
    if (stats.last !== today) stats.days++;
    stats.last = today;
    stats.time = Date.now();
    stats.path = location.pathname;
    window.addEventListener("pagehide", () => {try {const current=JSON.parse(localStorage.getItem(key)); if(current.time===stats.time){ current.path=location.pathname; current.hash=id==="Nb"?location.hash:"";localStorage.setItem(key,JSON.stringify(current)) }}catch{}});
    localStorage.setItem(key, JSON.stringify(stats));
  } catch {} // Storage may be disabled.

  function brand() {
    const home = 'https://zachzc3.github.io/';
    const link = [...document.links].find(a => (a.href === home || a.href === location.origin + '/') && /all projects/i.test(a.textContent));
    const heading = document.querySelector('h1');
    if (!link && !heading) return false;
    const a = link || document.createElement('a');
    a.href = home;
    a.title = 'All projects';
    a.setAttribute('aria-label','All projects');
    const badge = document.createElement('span');
    badge.style.cssText = 'display:inline-block;background:#2340c4;color:white;border-radius:6px;font:800 13px/24px system-ui;letter-spacing:0;text-transform:none;text-align:center;width:26px;vertical-align:middle;margin-right:5px';
    badge.textContent = 'Zc';
    if (link) a.replaceChildren(badge,'All projects');
    else {
      a.append(badge);
      a.style.cssText = 'display:inline-block;line-height:1;text-decoration:none';
      heading.prepend(a);
    }
    return true;
  }
  if (!brand()) {
    const observer = new MutationObserver(() => { if (brand()) observer.disconnect(); });
    observer.observe(document.body,{childList:true,subtree:true});
    setTimeout(() => observer.disconnect(),10000);
  }
  window.shareProject = async (title, text) => {
    const url = location.href;
    try {
      if (navigator.share) return await navigator.share({title,text,url});
    } catch (error) { if (error.name === 'AbortError') return; }
    const message = text + '\n' + url;
    try {
      await navigator.clipboard.writeText(message);
      const note = document.createElement('div');
      note.setAttribute('role','status');
      note.style.cssText='position:fixed;bottom:12%;left:50%;transform:translateX(-50%);background:#17213b;color:white;padding:12px;border-radius:10px;z-index:2147483647;font:15px system-ui';
      note.textContent='Result and link copied';
      document.body.append(note);
      setTimeout(()=>note.remove(),2300);
    } catch { window.prompt('Copy your result and link', message); }
  };
})();
