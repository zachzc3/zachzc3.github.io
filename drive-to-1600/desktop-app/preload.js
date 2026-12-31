// Runs before the game loads. The page gets only the few functions listed under desktopApp.
const { contextBridge, ipcRenderer } = require("electron");

// The same list as saveKeys in basics.js.
const saveKeys = ["trail", "trailSlots", "trailHonors", "trailLegacy", "trailQuote", "driveSettings"];
const stamp = "driveSavedAt";
const current = () => {
  const keys = {};
  for (const k of saveKeys) {
    const v = localStorage.getItem(k);
    if (v !== null) keys[k] = v;
  }
  return keys;
};

// A newer file means the save came from another computer, or this one lost its browser data.
try {
  const file = ipcRenderer.sendSync("save-load");
  if (file && file.savedAt > Number(localStorage.getItem(stamp) || 0)) {
    for (const k of saveKeys) {
      if (typeof file.keys[k] === "string") localStorage.setItem(k, file.keys[k]);
      else localStorage.removeItem(k);
    }
    localStorage.setItem(stamp, file.savedAt);
  }
} catch (e) {
  console.error("Could not read the save file", e);
}

let last = JSON.stringify(current());
function keep() {
  const keys = current(),
    now = JSON.stringify(keys);
  if (now === last) return;
  const savedAt = Date.now();
  if (!ipcRenderer.sendSync("save-write", keys, savedAt)) return;
  last = now;
  localStorage.setItem(stamp, savedAt);
}
setInterval(keep, 3000);
addEventListener("pagehide", keep);

contextBridge.exposeInMainWorld("desktopApp", {
  quit: () => ipcRenderer.send("quit"),
  full: () => ipcRenderer.send("full"),
  zoom: (x) => ipcRenderer.send("zoom", x),
  openSaves: () => ipcRenderer.send("open-saves"),
});
