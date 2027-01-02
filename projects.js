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
