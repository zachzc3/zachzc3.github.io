// The desktop app: one window around the same game files the website uses. It works offline.
const { app, BrowserWindow, ipcMain, Menu, net, protocol, screen, session, shell } = require("electron");
const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");
const saves = require("./saves");

if (process.env.DRIVE_DATA) app.setPath("userData", process.env.DRIVE_DATA);
const game = app.isPackaged ? path.join(process.resourcesPath, "game") : path.join(__dirname, "..");
const saveDir = path.join(app.getPath("userData"), "Saves");
const windowFile = path.join(app.getPath("userData"), "window.json");
const home = "game://drive/index.html";
let win = null;

protocol.registerSchemesAsPrivileged([{ scheme: "game", privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);

// Serves files from the game folder and nowhere else. The page can't reach the network.
const policy = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'";
async function serve(request) {
  const url = new URL(request.url),
    file = path.normalize(path.join(game, decodeURIComponent(url.pathname)));
  if (url.host !== "drive" || !file.startsWith(game + path.sep)) return new Response("Not found", { status: 404 });
  try {
    const found = await net.fetch(pathToFileURL(file).toString()),
      headers = new Headers(found.headers);
    headers.set("Content-Security-Policy", policy);
    return new Response(found.body, { status: found.status, headers });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
// Sources and photo credits open in the player's own browser.
const openOutside = (url) => {
  if (/^https:\/\//.test(url)) shell.openExternal(url);
};

function savedWindow() {
  try {
    const x = JSON.parse(fs.readFileSync(windowFile, "utf8")),
      area = screen.getDisplayMatching(x.bounds).workArea,
      seen = x.bounds.x < area.x + area.width - 80 && x.bounds.x + x.bounds.width > area.x + 80 && x.bounds.y >= area.y - 10 && x.bounds.y < area.y + area.height - 80;
    return seen ? x : {};
  } catch {
    return {};
  }
}
function createWindow() {
  const last = savedWindow();
  win = new BrowserWindow({
    width: 1600,
    height: 940,
    ...last.bounds,
    minWidth: 1024,
    minHeight: 680,
    show: false,
    backgroundColor: "#071a34",
    title: "The Drive to 1600",
    icon: path.join(__dirname, "icon.png"),
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, sandbox: true, nodeIntegration: false, autoplayPolicy: "no-user-gesture-required", spellcheck: false },
  });
  if (last.maximized ?? !last.bounds) win.maximize();
  if (last.full) win.setFullScreen(true);
  win.once("ready-to-show", () => win.show());
  win.on("close", () => {
    try {
      fs.writeFileSync(windowFile, JSON.stringify({ bounds: win.getNormalBounds(), maximized: win.isMaximized(), full: win.isFullScreen() }));
    } catch {}
  });
  win.on("closed", () => (win = null));
  win.webContents.setWindowOpenHandler(({ url }) => {
    openOutside(url);
    return { action: "deny" };
  });
  win.webContents.on("will-navigate", (e, url) => {
    if (url.startsWith("game://drive/")) return;
    e.preventDefault();
    openOutside(url);
  });
  win.webContents.on("before-input-event", (e, key) => {
    if (key.type === "keyDown" && key.key === "F11") {
      win.setFullScreen(!win.isFullScreen());
      e.preventDefault();
    }
  });
  win.loadURL(home);
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", () => {
    if (win?.isMinimized()) win.restore();
    win?.focus();
  });
  app.whenReady().then(() => {
    protocol.handle("game", serve);
    session.defaultSession.setPermissionRequestHandler((_, name, answer) => answer(name === "fullscreen"));
    // A Mac needs its menu for copy, paste and quit. Windows and Linux show none.
    Menu.setApplicationMenu(process.platform === "darwin" ? Menu.buildFromTemplate([{ role: "appMenu" }, { role: "editMenu" }, { role: "windowMenu" }]) : null);
    ipcMain.on("save-load", (e) => (e.returnValue = saves.load(saveDir)));
    ipcMain.on("save-write", (e, keys, savedAt) => {
      try {
        saves.write(saveDir, keys, savedAt);
        e.returnValue = true;
      } catch (error) {
        console.error("Could not write the save file", error);
        e.returnValue = false;
      }
    });
    ipcMain.on("quit", () => app.quit());
    ipcMain.on("full", () => win?.setFullScreen(!win.isFullScreen()));
    ipcMain.on("zoom", (_, x) => win?.webContents.setZoomFactor(Math.min(1.5, Math.max(0.8, Number(x) || 1))));
    ipcMain.on("open-saves", () => {
      fs.mkdirSync(saveDir, { recursive: true });
      shell.openPath(saveDir);
    });
    createWindow();
    app.on("activate", () => win || createWindow());
  });
  app.on("window-all-closed", () => app.quit());
}
