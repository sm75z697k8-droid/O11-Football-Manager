import { START, type Save } from "./model.ts";
const DB = "o11-hold-the-line";
let opening: Promise<IDBDatabase> | undefined;
function connect() {
  return (opening ??= new Promise<IDBDatabase>((resolve, reject) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore("slots");
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.onblocked = () => reject(Error("Storage busy"));
  }));
}
export function valid(s: Save) {
  const m = s?.m;
  return (
    m?.version === 1 &&
    Number.isInteger(m.tick) &&
    m.tick >= START &&
    m.tick <= m.end &&
    m.end === 93 * 240 &&
    m.players?.length === 29 &&
    m.players.some((p) => p.id === m.owner && p.status === "on") &&
    m.players.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)) &&
    m.stats?.length === 2 &&
    m.events?.length >= 7 &&
    s.ui &&
    [1, 2, 4, 8, 16, 32].includes(s.ui.speed) &&
    Array.isArray(s.clips)
  );
}
export async function read() {
  const db = await connect();
  return new Promise<Save | undefined>((resolve, reject) => {
    const tx = db.transaction("slots");
    const r = tx.objectStore("slots").getAll();
    tx.oncomplete = () => {
      const all = r.result as Save[];
      const first = all.find(valid);
      if (!first && all.length) reject(Error("Save unreadable"));
      else resolve(first);
    };
    tx.onabort = () => reject(tx.error);
  });
}
export async function write(s: Save) {
  if (!valid(s)) throw Error("Invalid checkpoint");
  const db = await connect();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction("slots", "readwrite"),
      slots = tx.objectStore("slots");
    const r = slots.get(0);
    r.onsuccess = () => {
      if (valid(r.result)) slots.put(r.result, 1);
      slots.put(s, 0);
    };
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
  });
}
export function exportMatch(s: Save) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(s)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "O11-" + s.m.seed + "-" + s.m.tick + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
