// Offline SDS on this device (2026-12-17). Only when the user chooses "Save for offline use": the current sheets
// (identification, statements in every language, first aid, PPE, storage), their supplier PDFs and the GHS pictograms
// are kept in Cache Storage so /sds-offline works with no signal and no sign-in. "Remove from this device" deletes it.
import api from './api';

const CACHE = 'safetrack-offline-sds-v1';
const PACK = '/offline-sds/pack.json';
const META = '/offline-sds/meta.json';
const MAX_BYTES = 200 * 1024 * 1024;
const PICTOS = ['GHS01', 'GHS02', 'GHS03', 'GHS04', 'GHS05', 'GHS06', 'GHS07', 'GHS08', 'GHS09'];

export const offlineSupported = () => typeof window !== 'undefined' && 'caches' in window;
const json = (o) => new Response(JSON.stringify(o), { headers: { 'Content-Type': 'application/json' } });

export async function saveOffline(onProgress = () => {}) {
  if (!offlineSupported()) throw new Error('This browser cannot keep files for offline use.');
  const pack = (await api.get('/sds/offline-pack', { timeout: 120000 })).data?.data;
  if (!pack) throw new Error('Could not download the safety data sheets.');
  const cache = await caches.open(CACHE);
  let bytes = 0;
  let files = 0;
  const skipped = [];
  const withFile = pack.sheets.filter((s) => s.has_file);
  for (let i = 0; i < withFile.length; i += 1) {
    const s = withFile[i];
    onProgress({ done: i, total: withFile.length, name: s.product_name });
    try {
      const blob = (await api.get(`/sds/register/${s.id}/file`, { responseType: 'blob', timeout: 120000 })).data;
      if (bytes + blob.size > MAX_BYTES) { skipped.push(s.product_name); continue; }
      await cache.put(`/offline-sds/file/${s.id}`, new Response(blob, { headers: { 'Content-Type': 'application/pdf' } }));
      bytes += blob.size;
      files += 1;
    } catch (e) {
      skipped.push(s.product_name);
    }
  }
  for (const p of PICTOS) {
    try {
      const res = await fetch(`/ghs/${p}.svg`);
      if (res.ok) await cache.put(`/offline-sds/ghs/${p}.svg`, res);
    } catch (e) { /* pictograms show as text if missing */ }
  }
  // keep only files of sheets still in the pack
  const keepIds = new Set(pack.sheets.map((s) => String(s.id)));
  for (const req of await cache.keys()) {
    const m = new URL(req.url).pathname.match(/^\/offline-sds\/file\/(\d+)$/);
    if (m && !keepIds.has(m[1])) await cache.delete(req);
  }
  await cache.put(PACK, json(pack));
  const meta = { saved_at: new Date().toISOString(), sheets: pack.sheets.length, files, bytes, skipped, company: pack.company };
  await cache.put(META, json(meta));
  onProgress({ done: withFile.length, total: withFile.length });
  return meta;
}

export async function offlineMeta() {
  if (!offlineSupported()) return null;
  const res = await (await caches.open(CACHE)).match(META);
  return res ? res.json() : null;
}

export async function loadOffline() {
  if (!offlineSupported()) return null;
  const res = await (await caches.open(CACHE)).match(PACK);
  return res ? res.json() : null;
}

export async function offlineFileUrl(id) {
  const res = await (await caches.open(CACHE)).match(`/offline-sds/file/${id}`);
  return res ? URL.createObjectURL(await res.blob()) : null;
}

export async function offlinePictos() {
  const cache = await caches.open(CACHE);
  const out = {};
  for (const p of PICTOS) {
    const res = await cache.match(`/offline-sds/ghs/${p}.svg`);
    if (res) out[p] = URL.createObjectURL(await res.blob());
  }
  return out;
}

export async function removeOffline() {
  if (offlineSupported()) await caches.delete(CACHE);
}
