/* Loop finder: plays a YouTube video in YouTube's own player and repeats one part of it.
   Listening only. No audio is taken from YouTube; a saved loop is just a link and two times,
   which can then be used to cut the same part out of a file the person already has. */
const FINDER = (() => {
  const box = $("#finder"); let player = null, ready = false, vid = null, looping = true, wantPlay = false, s = 0, e = 0, beats = 0, api = null, pending = null;

  function parse(t) {
    t = t.trim(); if (/^[\w-]{11}$/.test(t)) return { vid: t, at: 0 };
    let u; try { u = new URL(/^https?:/.test(t) ? t : "https://" + t); } catch (x) { return null; }
    const h = u.hostname.replace(/^(www|m|music)\./, ""); let id = null;
    if (h === "youtu.be") id = u.pathname.split("/")[1];
    else if (h === "youtube.com" || h === "youtube-nocookie.com") id = u.searchParams.get("v") || (u.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/) || [])[1];
    if (!/^[\w-]{11}$/.test(id || "")) return null;
    const m = (u.searchParams.get("t") || u.searchParams.get("start") || "").match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);
    return { vid: id, at: m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0 };
  }
  /* "42", "42.5" or "1:02.5" */
  function seconds(t) { const p = t.trim().split(":"); return p.length > 3 || p.some(x => !/^\d+(\.\d+)?$/.test(x)) ? null : p.reduce((a, x) => a * 60 + +x, 0); }
  const loadApi = () => api = api || new Promise((ok, no) => {
    window.onYouTubeIframeAPIReady = ok; const x = document.createElement("script"); x.src = "https://www.youtube.com/iframe_api";
    x.onerror = () => { api = null; x.remove(); no(); }; document.head.append(x);
  });
  const note = t => $("#ytNote").textContent = t;
  const why = c => c === 101 || c === 150 ? "The owner of this video doesn't allow it to play on other sites. Try another upload of the song." : c === 100 ? "This video is private or was removed." : "YouTube could not play this video here. Try another one.";

  async function load(id, from, to, play) {
    if (id !== vid) { vid = id; beats = 0; }
    s = from; e = to > from ? to : from + 8; wantPlay = play; draw(); note("Loading…");
    try { await loadApi(); } catch (x) { return note("Could not reach YouTube. Check your connection or ad blocker, then press Load again."); }
    if (!player) player = new YT.Player("yt", {
      host: "https://www.youtube-nocookie.com", videoId: vid, width: "100%", height: "100%", playerVars: { playsinline: 1, rel: 0, start: Math.floor(s) },
      events: { onReady: () => { ready = true; cue(); }, onError: x => note(why(x.data)), onStateChange: x => { if (x.data === 1) { ENGINE.stop(); hush(); PARTS.stop(); note(""); } button(); } }
    });
    else if (ready) cue();
  }
  function cue() {
    const o = { videoId: vid, startSeconds: s }; wantPlay ? player.loadVideoById(o) : player.cueVideoById(o);
    player.setPlaybackRate(+$("#ytRate").value); note("");
  }
  const on = () => ready && player.getPlayerState() === 1;
  const button = () => $("#ytPlay").textContent = on() ? "Pause" : "Play loop";
  const pause = () => { if (on()) player.pauseVideo(); };
  setInterval(() => {
    if (!on()) return; const t = player.getCurrentTime(); $("#ytNow").textContent = clock(t);
    if (looping && (t >= e || t < s - 0.6)) player.seekTo(s, true);
  }, 25);

  function draw() {
    $("#ytBody").hidden = !vid; $("#ytS").value = clock(s); $("#ytE").value = clock(e); $("#ytBeats").value = beats || "";
    $("#ytLen").textContent = `${(e - s).toFixed(2)} seconds${beats ? `, ${(beats * 60 / (e - s)).toFixed(1)} BPM` : ""}`;
    const opts = P.samples.filter(x => !x.demo && !missing.has(x.id)).map(x => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join("");
    $("#finds").innerHTML = P.finds.map(f => `<li data-find="${esc(f.id)}"><div><strong>${esc(f.name)}</strong><span class="hint">${clock(f.s)} to ${clock(f.e)}${f.beats ? `, ${f.beats} beats` : ""}</span></div>
      <button data-act="findPlay">Play</button><span class="push"></span><label>Cut from <select aria-label="File to cut from"><option value="">a file on my computer</option>${opts}</select></label><button data-act="findCut">Make a layer</button><button data-act="findDrop" aria-label="Remove ${esc(f.name)}">Remove</button></li>`).join("");
  }
  function setEdge(k, v) {
    if (v === null || !Number.isFinite(v)) return draw();
    v = Math.max(0, v); if (k === "s") { s = v; if (e < s + 0.1) e = s + 8; } else { if (v < s + 0.1) say("The end has to come after the start."); else e = v; }
    draw(); if (on()) player.seekTo(k === "s" ? s : Math.max(s, e - 1.5), true);
  }
  /* Cut the saved times out of a sample as a one-chop looping layer. */
  function cut(f, smp) {
    const a = ENGINE.audio[smp.id], d = a.ch[0].length / a.sr;
    if (f.s >= d - 0.1) { say(`${smp.name} is only ${clock(d)} long, so it has nothing at ${clock(f.s)}. Is it the same version of the song?`, true); return false; }
    addLayer(smp, { s: f.s, e: Math.min(d, f.e), beats: f.beats, name: f.name });
    say("Loop cut. If your file starts at a different moment than the video, use Move to line it up.", true); $("#editor").scrollIntoView({ behavior: "smooth", block: "start" }); return true;
  }
  const find = b => P.finds.find(f => f.id === b.closest("li").dataset.find);
  Object.assign(ACT, {
    finder: b => { box.hidden = !box.hidden; b.setAttribute("aria-expanded", !box.hidden); if (box.hidden) pause(); else { draw(); box.scrollIntoView({ block: "nearest" }); $("#ytUrl").focus({ preventScroll: true }); } },
    ytPlay: () => { if (!ready) return; if (on()) return player.pauseVideo(); const t = player.getCurrentTime(); if (looping && (t < s || t >= e)) player.seekTo(s, true); player.playVideo(); },
    ytSetS: () => ready && setEdge("s", player.getCurrentTime()), ytSetE: () => ready && setEdge("e", player.getCurrentTime()),
    ytNudge: b => { const k = b.dataset.edge; setEdge(k, (k === "s" ? s : e) + +b.dataset.by); },
    ytSave: () => {
      const t = (ready && player.getVideoData?.().title) || "YouTube loop";
      edit(() => P.finds.push({ id: uid(), vid, name: t.slice(0, 120), s, e, beats })); draw(); say("Loop saved with this song.");
    },
    findPlay: b => { const f = find(b); load(f.vid, f.s, f.e, true); beats = f.beats; draw(); box.scrollIntoView({ behavior: "smooth", block: "start" }); },
    findDrop: b => { const f = find(b); edit(() => P.finds = P.finds.filter(x => x !== f)); draw(); say("Removed. Undo brings it back."); },
    findCut: b => { const f = find(b), id = b.closest("li").querySelector("select").value; pause(); if (id) cut(f, P.samples.find(x => x.id === id)); else { pending = f; $("#fileAudio").click(); } }
  });
  $("#ytForm").addEventListener("submit", x => { x.preventDefault(); const r = parse($("#ytUrl").value); if (!r) return say("That doesn't look like a YouTube video link.", true); load(r.vid, r.at, 0, true); });
  box.addEventListener("change", x => {
    const t = x.target;
    if (t.id === "ytS" || t.id === "ytE") setEdge(t.id === "ytS" ? "s" : "e", seconds(t.value));
    else if (t.id === "ytBeats") { beats = +t.value; draw(); }
    else if (t.id === "ytRate" && ready) player.setPlaybackRate(+t.value);
    else if (t.id === "ytLoop") looping = t.checked;
  });
  /* Only one thing plays at a time. */
  const was = ENGINE.T.onchange; ENGINE.T.onchange = () => { was(); if (ENGINE.T.playing) pause(); };
  for (const k of ["breakdown", "hear"]) { const f = ACT[k]; ACT[k] = b => { pause(); f(b); }; }
  $("#fileAudio").addEventListener("cancel", () => pending = null);
  return { draw, pause, parse, seconds, take(smp) { const f = pending; pending = null; return !!f && cut(f, smp); }, forget() { pending = null; } };
})();
