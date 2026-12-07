// @ts-check
// "Keep my edit on this device" (issue #23): opt-in, one edit at a time, in IndexedDB. Checked by TypeScript in strict mode.
// Nothing here runs unless the person has turned the switch on. Videos are never stored, only their settings.
// See docs/proposals/local-saving.md and PRIVACY.md.

const DB = 'kf-edit',
  STORE = 'edit',
  KEY = 'current',
  DAY = 864e5;
/** A saved edit not used for this many days is deleted the next time the app opens, before anything is shown. */
export const KEEP_DAYS = 30;
/** The longest side of the stored photo, in pixels. */
export const PHOTO_SIDE = 2048;

/**
 * One saved edit. photo is a JPEG of at most PHOTO_SIDE px, or null for a video, whose settings alone are kept.
 * at is when it was last saved: every change saves it again, so it is also when the app was last used.
 * @typedef {{ v: 1, at: number, kind: 'image' | 'video', name: string, photo: Blob | null, settings: Record<string, unknown> }} Edit
 */

/** @returns {Promise<IDBDatabase>} */
function openDb() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.onblocked = () => reject(new Error('blocked'));
  });
}

/**
 * Runs one request and resolves with its result once the transaction has completed (so a write is on disk).
 * @param {IDBTransactionMode} mode @param {(s: IDBObjectStore) => IDBRequest} f @returns {Promise<any>}
 */
async function run(mode, f) {
  const db = await openDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode),
        req = f(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = tx.onabort = () => reject(tx.error || req.error || new Error('aborted'));
    });
  } finally {
    db.close();
  }
}

/** Saves the edit in place of the previous one. Rejects when the browser refuses, for example when storage is full. @param {Edit} e */
export function putEdit(e) {
  return run('readwrite', (s) => s.put(e, KEY));
}

/** The saved edit, or null. One not used for KEEP_DAYS days is deleted instead. @param {number} [now] @returns {Promise<Edit | null>} */
export async function getEdit(now = Date.now()) {
  /** @type {Edit | undefined} */
  const e = await run('readonly', (s) => s.get(KEY));
  if (!e) return null;
  if (!(now - e.at < KEEP_DAYS * DAY)) {
    await deleteEdit();
    return null;
  }
  return e;
}

/**
 * Deletes the saved edit completely, by deleting the whole database. Never rejects.
 * Deleting a database that doesn't exist creates nothing, so this is safe to call at any time.
 * @returns {Promise<void>}
 */
export function deleteEdit() {
  return new Promise((resolve) => {
    try {
      const r = indexedDB.deleteDatabase(DB);
      r.onsuccess = r.onerror = r.onblocked = () => resolve();
    } catch (e) {
      resolve();
    }
  });
}

/** The photo as a JPEG, at most PHOTO_SIDE px on its longest side. @param {HTMLImageElement | HTMLCanvasElement} m @returns {Promise<Blob>} */
export function photoJpeg(m) {
  const w = m instanceof HTMLImageElement ? m.naturalWidth : m.width,
    h = m instanceof HTMLImageElement ? m.naturalHeight : m.height,
    k = Math.min(1, PHOTO_SIDE / Math.max(w, h, 1)),
    c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * k));
  c.height = Math.max(1, Math.round(h * k));
  const x = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
  x.imageSmoothingQuality = 'high';
  x.drawImage(m, 0, 0, c.width, c.height);
  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('jpeg'))), 'image/jpeg', 0.9));
}
