// The desktop basics: sound, motion, full screen, keyboard shortcuts and save files.
// desktopApp exists only inside the installed app (see desktop-app/preload.js). Everything here also works in a browser.
const inApp = () => (typeof desktopApp === "undefined" ? null : desktopApp);
const gameOptionsSaved = (() => {
  const basic = { volume: 40, music: 35, motion: "auto", scale: 100 };
  try {
    const x = JSON.parse(localStorage.driveSettings || "{}");
    if (Number.isFinite(x.volume)) basic.volume = Math.min(100, Math.max(0, x.volume));
    if (Number.isFinite(x.music)) basic.music = Math.min(100, Math.max(0, x.music));
    if (["auto", "less"].includes(x.motion)) basic.motion = x.motion;
    if ([80, 90, 100, 110, 125, 150].includes(x.scale)) basic.scale = x.scale;
  } catch {}
  return basic;
})();
const calmMotion = () => gameOptionsSaved.motion === "less" || !!window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
function applyOptions() {
  document.documentElement?.classList?.toggle("calm", gameOptionsSaved.motion === "less");
  inApp()?.zoom(gameOptionsSaved.scale / 100);
}
function setOption(key, value) {
  gameOptionsSaved[key] = value;
  try {
    localStorage.driveSettings = JSON.stringify(gameOptionsSaved);
  } catch {}
  applyOptions();
}
applyOptions();

// Every sound is made in the browser, so there are no audio files to license. Each note is [Hz, start, length, loudness, wave].
const sounds = {
  click: [[520, 0, 0.04, 0.18, "triangle"]],
  act: [[440, 0, 0.09, 0.3, "triangle"], [660, 0.07, 0.14, 0.3, "triangle"]],
  turn: [[196, 0, 0.16, 0.45, "sine"], [294, 0.1, 0.26, 0.4, "sine"]],
  call: [[784, 0, 0.1, 0.25, "triangle"], [784, 0.13, 0.2, 0.25, "triangle"]],
  medal: [[659, 0, 0.12, 0.3, "triangle"], [880, 0.1, 0.12, 0.3, "triangle"], [1319, 0.2, 0.5, 0.3, "triangle"]],
  win: [[392, 0, 0.2, 0.35, "triangle"], [523, 0.18, 0.2, 0.35, "triangle"], [659, 0.36, 0.2, 0.35, "triangle"], [784, 0.54, 0.7, 0.4, "triangle"], [523, 0.54, 0.7, 0.25, "sine"]],
  loss: [[330, 0, 0.3, 0.35, "sine"], [262, 0.28, 0.3, 0.35, "sine"], [196, 0.56, 0.8, 0.4, "sine"]],
};
let audio = null;
function sound(name) {
  const level = gameOptionsSaved.volume / 100,
    Audio = globalThis.AudioContext;
  if (!level || !Audio || !sounds[name]) return;
  try {
    audio ||= new Audio();
    // Browsers keep sound off until the first click or key.
    if (audio.state === "suspended") audio.resume();
    for (const [hz, start, length, loud, wave] of sounds[name]) {
      const at = audio.currentTime + start,
        note = audio.createOscillator(),
        gain = audio.createGain();
      note.type = wave;
      note.frequency.value = hz;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(loud * level, at + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
      note.connect(gain).connect(audio.destination);
      note.start(at);
      note.stop(at + length + 0.02);
    }
  } catch {}
}
document.addEventListener("click", (e) => {
  const b = e.target.closest?.("button");
  if (b && !b.disabled) sound(/end(Turn|Season|RunupMonth)\(/.test(b.getAttribute("onclick") || "") ? "turn" : "click");
}, true);
// Election night: one sound when states are called, and one for the final result.
let calledBefore = 0;
function nightSound(called, finished, won) {
  if (called > calledBefore && !finished) sound("call");
  if (finished && calledBefore >= 0) sound(won ? "win" : "loss");
  calledBefore = finished ? -1 : called;
}

function toggleFull() {
  if (inApp()) return inApp().full();
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.().catch(() => {});
}

// Shortcuts press the button that's on the screen, so a key can never do something the page doesn't offer.
const press = (selector) => {
  const b = [...document.querySelectorAll(selector)].find((x) => !x.disabled && x.getClientRects().length);
  b?.click();
  return !!b;
};
const forwardButton = "main .gold[onclick], main #skipQuote, main .deskBar button, main button[onclick='certify()']";
const setupButton = "main .setupScreen .launch .gold";
const shortcuts = [
  ["E", "End turn or continue", () => press($("main .setupScreen") ? setupButton : forwardButton), ["e"]],
  ["1", "Hold a rally", () => press("main .actions button[onclick='rallyDesk()']"), ["1"]],
  ["2", "Run TV ads", () => press("main .actions button[onclick='action(1)']"), ["2"]],
  ["3", "Open a field office", () => press("main .actions button[onclick='action(2)']"), ["3"]],
  ["4", "Fundraise", () => press("main .actions button[onclick='action(3)']"), ["4"]],
  ["U", "Undo your last action", () => press("#toast.show .toastUndo"), ["u"]],
  ["W", "War Room, or the White House as president", () => press("main .warOpen") || ($("main > .oval") && ovalRoom()), ["w"]],
  ["N", "National map", () => press("main .back-map"), ["n"]],
  ["Space", "Pause or resume election night", () => press("main button[onclick='toggleNight()']"), [" "]],
  ["S", "Saves", () => (savesDesk(), true), ["s"]],
  ["M", "Main menu", () => !$("main .driveMenu") && press("header button[onclick='mainMenu()']"), ["m"]],
  ["F", "Full screen", () => (toggleFull(), true), ["f"]],
  ["?", "Settings and shortcuts", () => (gameOptions(), true), ["?"]],
];
function ovalRoom() {
  const tab = ovalTabs.find(warTabReady);
  if (tab) globalThis[tab[2]]();
  return !!tab;
}
// Moves between the tabs of the War Room or the White House.
function nextRoomTab(step) {
  const tabs = [...document.querySelectorAll("dialog[open] .warTabs button")],
    i = tabs.findIndex((x) => x.classList.contains("on"));
  if (i < 0) return false;
  tabs[(i + step + tabs.length) % tabs.length].click();
  return true;
}
function pressKey(e) {
  if (e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  const at = document.activeElement;
  if (!e.pad && at?.matches?.("input,select,textarea")) return;
  if (dialog.open) {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (step && nextRoomTab(step)) return e.preventDefault();
    // E moves on from a report. A question that needs a yes has to be answered with Enter or a click.
    if (e.key.toLowerCase() === "e" && !$("dialog [onclick^='runConfirm']") && press("dialog .gold[onclick]")) e.preventDefault();
    if (e.key.toLowerCase() === "f") toggleFull();
    return;
  }
  if (!e.pad && e.key === " " && at?.matches?.("button,summary,a")) return;
  const hit = shortcuts.find((x) => x[3].includes(e.key.toLowerCase()));
  if (hit?.[2]()) e.preventDefault();
}
document.addEventListener("keydown", pressKey);

function gameOptions() {
  const o = gameOptionsSaved,
    padHelpPart = `<h3>Controller</h3>${pad.on ? "" : "<p>Plug one in and press any button to start.</p>"}<div class="keyList padHelp">${padHelpList()}</div>`;
  modal(
    "Settings",
    `<div class=optionCols><div><h3>Sound</h3><label class=optionRow><span>Music</span><input type=range min=0 max=100 step=5 value=${o.music} aria-label="Music volume" oninput="setOption('music',+this.value);$('#musicVolume').textContent=this.value==0?'Off':this.value+'%';musicLabel()"><b id=musicVolume class=levelNow>${o.music ? o.music + "%" : "Off"}</b></label>
    <div class=optionRow><span><small id=pieceNow></small></span>${button("Next piece", "nextPiece()")}${button("Credits", "musicCredits()")}</div>
    <label class=optionRow><span>Effects</span><input type=range min=0 max=100 step=5 value=${o.volume} aria-label="Effects volume" oninput="setOption('volume',+this.value);$('#volumeNow').textContent=this.value==0?'Off':this.value+'%'" onchange="sound('act')"><b id=volumeNow class=levelNow>${o.volume ? o.volume + "%" : "Off"}</b></label>
    <h3>Display</h3><div class=optionRow><span>Full screen</span>${button("Turn on or off", "toggleFull()")}</div>
    ${inApp() ? `<label class=optionRow><span>Interface size</span><select onchange="setOption('scale',+this.value)">${[80, 90, 100, 110, 125, 150].map((x) => `<option value=${x} ${x === o.scale ? "selected" : ""}>${x}%</option>`).join("")}</select></label>` : "<p>To make everything larger or smaller, use your browser’s zoom.</p>"}
    <label class=optionRow><span>Less movement<small>Stops the menu slideshow and animations</small></span><input type=checkbox ${o.motion === "less" ? "checked" : ""} onchange="setOption('motion',this.checked?'less':'auto')"></label>
    <h3>Game</h3><div class=tools>${button("Campaign rules", "dialog.close();setup(true)")}${button("Saves", "savesDesk()")}</div></div>
    <div>${pad.on ? padHelpPart : ""}<h3>Keyboard</h3><div class=keyList>${shortcuts.map(([key, what]) => `<kbd>${key}</kbd><span>${what}</span>`).join("")}<kbd>← →</kbd><span>Change tabs in the War Room or White House</span><kbd>Esc</kbd><span>Close a window</span></div>${pad.on ? "" : padHelpPart}</div></div>`,
  );
  musicLabel();
}

// Save files. One file holds either the campaign you're playing or everything: campaign, slots, honors and settings.
const saveKeys = ["trail", "trailSlots", "trailHonors", "trailLegacy", "trailQuote", "driveSettings"];
const saveMark = "drive-to-1600";
const fileDate = () => new Date().toISOString().slice(0, 10);
function campaignFile() {
  return JSON.stringify({ game: saveMark, format: 1, kind: "campaign", savedAt: Date.now(), campaign: g });
}
function everythingFile() {
  const keys = {};
  for (const k of saveKeys) if (localStorage[k] != null) keys[k] = String(localStorage[k]);
  return JSON.stringify({ game: saveMark, format: 1, kind: "everything", savedAt: Date.now(), keys });
}
function exportSave(all) {
  if (all) return download(everythingFile(), `Drive to 1600 backup ${fileDate()}.json`);
  if (g.people) download(campaignFile(), `${String(g.name).replace(/[^\p{L}\p{N} -]/gu, "") || "Campaign"} ${g.year}.json`);
}
// Save files can come from other people, and the game shows their text as part of the page.
// Plain formatting tags stay. Anything that could run code is turned into ordinary text.
function cleanText(s) {
  let out = s
    .replace(/<(?!\/?(?:b|i|em|strong|small|p|br|hr|h3|span)>)/gi, "&lt;")
    .replace(/["`]/g, "”")
    .replace(/\bon\w+\s*=/gi, "")
    .replace(/javascript\s*:/gi, "");
  if (/[(=;]/.test(out)) out = out.replace(/'/g, "’");
  return out;
}
function cleanSave(x) {
  if (typeof x === "string") return cleanText(x);
  if (Array.isArray(x)) return x.map(cleanSave);
  if (x && typeof x === "object") {
    const out = {};
    for (const [k, v] of Object.entries(x)) if (k !== "__proto__") out[cleanText(k)] = cleanSave(v);
    return out;
  }
  return x;
}
// Returns { campaign } or { keys }, or throws with a message for the player.
function readSaveFile(text) {
  let file;
  try {
    file = JSON.parse(text);
  } catch {
    throw new Error("This file isn’t a Drive to 1600 save, or it’s damaged.");
  }
  if (file?.game === saveMark && file.format > 1) throw new Error("This save comes from a newer version of the game.");
  if (file?.game === saveMark && file.kind === "everything" && isPlainObject(file.keys)) {
    const keys = {};
    for (const k of saveKeys)
      if (typeof file.keys[k] === "string") {
        let value;
        try {
          value = cleanSave(JSON.parse(file.keys[k]));
          if (k === "trail" && value?.people) value = normalizeCampaign(value);
          // Each slot holds its campaign as text of its own.
          if (k === "trailSlots" && Array.isArray(value))
            value = JSON.parse(file.keys[k]).map((s) => s && { ...cleanSave({ ...s, data: null }), data: JSON.stringify(normalizeCampaign(cleanSave(JSON.parse(s.data)))) });
        } catch {
          throw new Error("Part of this backup is damaged, so nothing was changed.");
        }
        keys[k] = JSON.stringify(value);
      }
    if (!Object.keys(keys).length) throw new Error("This backup is empty.");
    return { keys };
  }
  // "Export universe" files from older versions are the campaign on its own.
  const campaign = file?.game === saveMark ? file.campaign : file;
  try {
    if (!campaign.people) throw 0;
    return { campaign: normalizeCampaign(cleanSave(campaign)) };
  } catch {
    throw new Error("This file isn’t a Drive to 1600 save, or it’s damaged.");
  }
}
function useSave(save) {
  if (save.keys) {
    const before = everythingFile();
    try {
      for (const k of saveKeys) delete localStorage[k];
      for (const k in save.keys) localStorage[k] = save.keys[k];
    } catch {
      for (const k of saveKeys) delete localStorage[k];
      Object.assign(localStorage, JSON.parse(before).keys);
      return modal("Couldn’t load the backup", "<p>There wasn’t enough space. Your saves are unchanged.</p>");
    }
    return location.reload();
  }
  const old = g;
  try {
    g = save.campaign;
    world();
    dialog.close();
    render();
    showToast("Loaded " + g.name + " · " + g.year);
  } catch {
    g = old;
    if (g.people) {
      world();
      localStorage.trail = JSON.stringify(g);
    }
    mainMenu();
    modal("Couldn’t load the save", "<p>This campaign is damaged. Your own campaign is unchanged.</p>");
  }
}
function openSaveText(text) {
  let save;
  try {
    save = readSaveFile(text);
  } catch (e) {
    return modal("Couldn’t load the save", `<p>${e.message}</p>${button("Back to saves", "savesDesk()")}`);
  }
  if (!save.keys && !g.people) return useSave(save);
  confirmAction(
    save.keys ? "Load this backup?" : `Load ${save.campaign.name}, ${save.campaign.year}?`,
    save.keys
      ? "<p>It replaces your current campaign, all three slots, your honors and your settings.</p>"
      : `<p>It replaces the campaign you’re playing now, ${g.name}, ${g.year}. Save that one to a slot or a file first if you want to keep it.</p>`,
    "Load it",
    () => useSave(save),
    "Cancel",
    savesDesk,
  );
}
function importSave() {
  const pick = document.createElement("input");
  pick.type = "file";
  pick.accept = ".json,application/json";
  pick.onchange = async () => {
    const file = pick.files[0];
    if (!file) return;
    if (file.size > 3e7) return modal("Couldn’t load the save", "<p>This file is too large to be a save.</p>");
    openSaveText(await file.text());
  };
  pick.click();
}
function saveFileTools() {
  return `<hr><h3>Save files</h3><p>${inApp() ? "The game also keeps a copy of everything in its saves folder as you play." : "Your browser can lose saves if you clear its data. A file keeps them safe, and moves them to another computer."}</p>
  <div class=tools>${g.people && !ironRules() ? button("Save this campaign to a file", "exportSave()") : ""}${button("Back up everything", "exportSave(true)")}${button("Load a file", "importSave()")}${inApp() ? button("Open saves folder", "desktopApp.openSaves()") : ""}</div>`;
}
