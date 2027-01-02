// Background music. Each part of the game has a mood, and each mood has its own list of recordings.
// Every piece was written for the band or strings that play it, before 1930, and recorded by U.S. military musicians,
// so both the music and the recordings are in the public domain in the United States. Sources are in EXPLAINER.md.
const pieces = {
  gladiator: ["The Gladiator", "John Philip Sousa, 1886", "U.S. Marine Band, 2006", "https://archive.org/details/TheGladiator"],
  jacktar: ["Jack Tar", "John Philip Sousa, 1903", "U.S. Marine Band, 2011", "https://archive.org/details/JackTar"],
  serenade: ["Serenade for Winds, Op. 7", "Richard Strauss, 1881", "U.S. Marine Band", "https://archive.org/details/MusicOfRichardStrauss"],
  air: ["Air, from Orchestral Suite No. 3", "Johann Sebastian Bach", "The U.S. Air Force Strings", "https://archive.org/details/AirSuiteNo.3InDMajor"],
  hippodrome: ["New York Hippodrome", "John Philip Sousa, 1915", "U.S. Marine Band, 2007", "https://archive.org/details/NewYorkHippodrome"],
  bullets: ["Bullets and Bayonets", "John Philip Sousa, 1918", "U.S. Marine Band, 2009", "https://archive.org/details/BulletsAndBayonets"],
  artillery: ["The United States Field Artillery", "John Philip Sousa, 1917", "U.S. Marine Band, 2004", "https://archive.org/details/TheUnitedStatesFieldArtillery"],
  loyal: ["The Loyal Legion", "John Philip Sousa, 1890", "U.S. Marine Band, 2008", "https://archive.org/details/TheLoyalLegion"],
};
// Each mood: its pieces, and the quiet seconds between them.
const moods = {
  menu: [["gladiator", "jacktar"], 6],
  plan: [["serenade", "air"], 40],
  night: [["hippodrome", "bullets", "artillery"], 4],
  win: [["loyal", "gladiator"], 20],
};
function musicMood() {
  if (document.querySelector("main > .driveMenu")) return "menu";
  if (g.night != null || document.querySelector("main > .midtermLive")) return "night";
  if (g.done && g.won && !g.gov) return "win";
  return "plan";
}
// One player for each mood, so a mood picks up where it left off.
const players = {};
let musicNow = "",
  musicReady = false,
  musicTimer = null;
const musicLevel = () => (gameOptionsSaved.music / 100) ** 1.5;
function musicWake() {
  if (musicReady && !musicTimer) musicTimer = setInterval(musicTick, 100);
}
function musicPlayer(mood) {
  if (players[mood]) return players[mood];
  const [list, gap] = moods[mood],
    el = new Audio();
  const p = (players[mood] = { el, i: 0, rest: 0 });
  el.preload = "none";
  el.volume = 0;
  el.src = `music/${list[0]}.mp3`;
  el.addEventListener("ended", () => {
    p.rest = Date.now() + gap * 1000;
    musicSkip(mood);
  });
  // If a piece can't load, wait a while and try the next one. The game goes on without it.
  el.addEventListener("error", () => {
    p.rest = Date.now() + 60000;
    musicSkip(mood);
  });
  return p;
}
function musicSkip(mood) {
  const p = players[mood],
    list = moods[mood][0];
  p.i = (p.i + 1) % list.length;
  p.el.src = `music/${list[p.i]}.mp3`;
}
// "Next piece" in Settings.
function nextPiece() {
  const p = musicPlayer(musicNow || musicMood());
  p.rest = 0;
  musicSkip(musicNow || musicMood());
  musicWake();
  musicTick();
  musicLabel();
}
const pieceNow = () => (musicNow && gameOptionsSaved.music && players[musicNow] ? pieces[moods[musicNow][0][players[musicNow].i]] : null);
function musicLabel() {
  if (gameOptionsSaved.music > 0) musicWake();
  const el = document.querySelector("#pieceNow"),
    x = pieceNow();
  if (el) el.textContent = x ? `${x[0]} · ${x[1]}` : "Music is off";
}
// Fades toward the right volume a little at a time, so moods blend into each other.
function musicTick() {
  if (!musicReady) return;
  const on = gameOptionsSaved.music > 0 && !document.hidden,
    mood = musicMood();
  if (mood !== musicNow) {
    musicNow = mood;
    musicLabel();
  }
  if (on) musicPlayer(mood);
  let active = false;
  for (const [name, p] of Object.entries(players)) {
    const want = on && name === mood ? musicLevel() : 0,
      now = p.el.volume;
    if (want && p.el.paused && Date.now() >= p.rest) p.el.play().catch((e) => e.name === "NotAllowedError" && (p.rest = Date.now() + 1000));
    const step = 0.02 + want * 0.05;
    p.el.volume = Math.min(1, Math.max(0, Math.abs(want - now) <= step ? want : now + Math.sign(want - now) * step));
    if (!want && !p.el.volume && !p.el.paused) p.el.pause();
    if (!p.el.paused || p.el.volume > 0) active = true;
  }
  if (!on && !active && musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
}
function musicStart() {
  if (musicReady) return;
  musicReady = true;
  if (gameOptionsSaved.music > 0) musicWake();
}
// Browsers allow music only after the first click or key. The app allows it from the start.
if (inApp()) musicStart();
else for (const x of ["pointerdown", "keydown"]) addEventListener(x, musicStart, { once: true, capture: true });
document.addEventListener("visibilitychange", () => {
  if (document.hidden) for (const p of Object.values(players)) p.el.pause();
  else if (gameOptionsSaved.music > 0) musicWake();
});
function musicCredits() {
  modal(
    "Music",
    `<p>Recorded by U.S. military musicians. The music and the recordings are in the public domain.</p>${Object.values(pieces)
      .map(([name, by, who, link]) => `<p><b>${name}</b><br>${by}<br>${who} · <a href="${link}" target="_blank" rel="noopener">Source ↗</a></p>`)
      .join("")}${button("Back to settings", "gameOptions()")}`,
  );
}
