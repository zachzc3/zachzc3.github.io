# Desktop app

An Electron window around the same game files the website uses. It works offline. The game files are read from the folder above and are not copied here.

Run it from this folder:

```bash
npm install
npm start
```

Build a version to share, in `dist/`:

```bash
npm run build:win
```

`build:linux` works the same way. `build:mac` needs a Mac.

- `main.js` opens the window and serves the game at `game://drive/`. The page can't use the network or Node. Links open in the player's browser.
- `preload.js` copies the player's saves to `Saves/save.json` every few seconds and when the window closes. When it starts, it uses that file if it's newer than the app's own copy.
- `saves.js` reads and writes that file. The save before it stays in `save.previous.json` in case the newest is damaged.
- `DRIVE_DATA=/some/folder` keeps the app's data somewhere else, for testing.

The save list in `preload.js` must match `saveKeys` in `../basics.js`. A test checks this.

Not done yet: code signing, an installer, testing with real controllers, Steam achievements and overlay. For Steam Cloud, sync the `Saves` folder: `%APPDATA%/The Drive to 1600/Saves` on Windows.
