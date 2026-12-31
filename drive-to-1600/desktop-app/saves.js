// The app's save file. It's an ordinary file on disk, so Steam Cloud or a backup tool can copy it.
const fs = require("fs");
const path = require("path");

const names = (dir) => ({ file: path.join(dir, "save.json"), old: path.join(dir, "save.previous.json"), temp: path.join(dir, "save.tmp") });
const read = (file) => {
  try {
    const x = JSON.parse(fs.readFileSync(file, "utf8"));
    return x && typeof x.keys === "object" && x.keys && Number.isFinite(x.savedAt) ? x : null;
  } catch {
    return null;
  }
};
// If the newest file is damaged, the one before it is used.
function load(dir) {
  const n = names(dir);
  return read(n.file) || read(n.old);
}
// Writes to a spare file first, so a crash or power cut can't leave half a save.
function write(dir, keys, savedAt) {
  const n = names(dir);
  fs.mkdirSync(dir, { recursive: true });
  const out = fs.openSync(n.temp, "w");
  try {
    fs.writeFileSync(out, JSON.stringify({ game: "drive-to-1600", format: 1, kind: "everything", savedAt, keys }));
    fs.fsyncSync(out);
  } finally {
    fs.closeSync(out);
  }
  if (read(n.file)) fs.renameSync(n.file, n.old);
  fs.renameSync(n.temp, n.file);
}
module.exports = { load, write };
