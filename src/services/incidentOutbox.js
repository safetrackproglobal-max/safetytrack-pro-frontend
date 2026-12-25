// Incident reports made without signal are kept on this phone (per user) and sent when the connection returns.
// Each report carries a client_id, so a report sent twice over a patchy connection is recognised by the server.
import { apiPost } from './api';
import { isOffline, errorText } from './readyCheckService';

const uid = () => { try { return String(JSON.parse(localStorage.getItem('user') || '{}').id || '0'); } catch (e) { return '0'; } };
const key = () => `inc:outbox:${uid()}`;
const read = () => { try { return JSON.parse(localStorage.getItem(key())) || []; } catch (e) { return []; } };
const write = (v) => { try { localStorage.setItem(key(), JSON.stringify(v)); return true; } catch (e) { return false; } };

export const newClientId = () => `inc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
export const waiting = () => read();

let flushing = null;

export async function reportIncident(payload) {
  const body = { ...payload, client_id: payload.client_id || newClientId() };
  try {
    await apiPost('/incidents', body, { timeout: 20000 });
    return { sent: true };
  } catch (e) {
    if (!isOffline(e)) throw e;
    const q = read();
    if (!q.some((x) => x.client_id === body.client_id)) write([...q, { ...body, saved_at: new Date().toISOString() }]);
    return { sent: false, queued: true };
  }
}

export function flushIncidents() {
  if (flushing) return flushing;
  flushing = (async () => {
    const out = { sent: 0, rejected: [] };
    for (const p of read()) {
      try {
        await apiPost('/incidents', p, { timeout: 20000 });
        out.sent += 1;
      } catch (e) {
        if (isOffline(e) || ![400, 409, 422].includes(e?.status)) break;      // keep it and try later
        out.rejected.push(errorText(e));
      }
      write(read().filter((x) => x.client_id !== p.client_id));
    }
    return out;
  })().finally(() => { flushing = null; });
  return flushing;
}
