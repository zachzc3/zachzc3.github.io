/* Saves the song and its audio files in this browser. If storage is blocked, the page still works. */
const STORE = (() => {
  let db = null;
  const open = () => new Promise((ok, no) => {
    const r = indexedDB.open("sample-flip", 1);
    r.onupgradeneeded = () => { r.result.createObjectStore("files"); r.result.createObjectStore("kv"); };
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  });
  const run = async (store, mode, f) => {
    db = db || await open();
    return new Promise((ok, no) => {
      const t = db.transaction(store, mode), q = f(t.objectStore(store));
      t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error);
    });
  };
  return {
    putFile: (id, buf) => run("files", "readwrite", s => s.put(buf, id)),
    getFile: id => run("files", "readonly", s => s.get(id)),
    async sweep(keep) { for (const k of await run("files", "readonly", s => s.getAllKeys())) if (!keep.includes(k)) await run("files", "readwrite", s => s.delete(k)); },
    putSong: P => run("kv", "readwrite", s => s.put(JSON.stringify(P), "song")),
    getSong: async () => { const t = await run("kv", "readonly", s => s.get("song")); return t ? JSON.parse(t) : null; }
  };
})();
