// Planner without signal. Only for projects the user chose to keep on this device: the project is stored here, and daily logs and photos made
// offline wait in a queue. Each photo has a client_id, so the server keeps it once; a log that was changed by someone else is never overwritten silently.
import { isOffline, errorText } from './readyCheckService';
import { plannerService } from './plannerService';

const uid = () => { try { return String(JSON.parse(localStorage.getItem('user') || '{}').id || '0'); } catch (e) { return '0'; } };
const key = (pid) => `${uid()}:${Number(pid)}`;
let opening = null;
function db() {
  if (typeof indexedDB === 'undefined') return Promise.reject(new Error('This browser cannot keep projects for offline use.'));
  if (!opening) {
    opening = new Promise((ok, no) => {
      const r = indexedDB.open('safetrack-planner', 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('kept'); r.result.createObjectStore('queue', { keyPath: 'id' }); };
      r.onsuccess = () => ok(r.result); r.onerror = () => { opening = null; no(r.error); };
    });
  }
  return opening;
}
const run = async (store, mode, fn) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction(store, mode); const r = fn(t.objectStore(store)); t.oncomplete = () => ok(r?.result); t.onerror = () => no(t.error); t.onabort = () => no(t.error); }); };

export const kept = (pid) => run('kept', 'readonly', (s) => s.get(key(pid))).catch(() => undefined);
export const keep = (pid, v) => run('kept', 'readwrite', (s) => s.put({ ...v, at: new Date().toISOString() }, key(pid)));
export const forget = (pid) => run('kept', 'readwrite', (s) => s.delete(key(pid)));
/** Refresh the copy, only when this project is kept. */
export const refreshKept = async (pid, part) => { const old = await kept(pid); if (old) await keep(pid, { ...old, ...part }).catch(() => {}); };
export const waiting = async (pid) => ((await run('queue', 'readonly', (s) => s.getAll()).catch(() => [])) || []).filter((x) => x.owner === key(pid)).sort((a, b) => a.at.localeCompare(b.at));
const put = (x) => run('queue', 'readwrite', (s) => s.put(x));
export const drop = (id) => run('queue', 'readwrite', (s) => s.delete(id));

export async function saveDay(pid, day, body) {
  try { return { site: await plannerService.saveDay(pid, day, body) }; } catch (e) {
    if (!isOffline(e)) throw e;
    await put({ id: `${key(pid)}:${day}`, owner: key(pid), pid: Number(pid), kind: 'day', day, body, at: new Date().toISOString() });
    return { queued: true };
  }
}

/** The daily log of one subcontractor. */
export async function saveFirmDay(pid, cid, day, body) {
  try { return { site: await plannerService.saveFirmDay(pid, cid, day, body) }; } catch (e) {
    if (!isOffline(e)) throw e;
    await put({ id: `${key(pid)}:${day}:c${cid}`, owner: key(pid), pid: Number(pid), kind: 'firm', cid, day, body, at: new Date().toISOString() });
    return { queued: true };
  }
}

/** The part of one site in the daily log. */
export async function saveSiteDay(pid, sid, day, body) {
  try { return { site: await plannerService.saveSiteDay(pid, sid, day, body) }; } catch (e) {
    if (!isOffline(e)) throw e;
    await put({ id: `${key(pid)}:${day}:s${sid}`, owner: key(pid), pid: Number(pid), kind: 'site', cid: sid, day, body, at: new Date().toISOString() });
    return { queued: true };
  }
}

export async function addPhoto(pid, day, file, caption, siteId) {
  const cid = `ph-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
  try { return { site: await plannerService.addPhoto(pid, day, file, caption, cid, siteId) }; } catch (e) {
    if (!isOffline(e)) throw e;
    await put({ id: cid, owner: key(pid), pid: Number(pid), kind: 'photo', day, file, caption, siteId, at: new Date().toISOString() });
    return { queued: true };
  }
}

let flushing = null;
/** Send what waits. Returns { sent, site }. Items the server refuses stay, with the message, until the user decides. */
export function flush(pid) {
  if (flushing) return flushing;
  flushing = (async () => {
    const out = { sent: 0, site: null };
    for (const x of await waiting(pid)) {
      if (x.error) continue;
      try {
        out.site = x.kind === 'day' ? await plannerService.saveDay(x.pid, x.day, x.body) : x.kind === 'firm' ? await plannerService.saveFirmDay(x.pid, x.cid, x.day, x.body) : x.kind === 'site' ? await plannerService.saveSiteDay(x.pid, x.cid, x.day, x.body) : await plannerService.addPhoto(x.pid, x.day, x.file, x.caption, x.id, x.siteId);
        out.sent += 1; await drop(x.id);
      } catch (e) {
        if (isOffline(e) || ![400, 404, 409, 422].includes(e?.status || e?.response?.status)) break;
        await put({ ...x, error: errorText(e) });
      }
    }
    return out;
  })().finally(() => { flushing = null; });
  return flushing;
}
/** The user looked at a refused log and wants it saved anyway. */
export const force = (x) => put({ ...x, error: undefined, body: { ...x.body, force: true } });
