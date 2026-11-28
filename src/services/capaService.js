// CAPA, the action tracker and the audit pack (/api/capa/*, /api/audit-pack*). Company-scoped on the server.
import api, { apiGet, apiPost, apiPut } from './api';

export const capaErr = (e, fallback = 'Something went wrong') =>
  e?.response?.data?.error || e?.data?.error || e?.details?.error || e?.message || fallback;

// a failed file download comes back as a Blob: read the JSON error out of it
const blobError = async (e) => {
  const d = e?.response?.data || e?.data;
  if (d instanceof Blob) {
    try { const j = JSON.parse(await d.text()); return j.error || j.message; } catch (x) { return null; }
  }
  return null;
};

const save = (blob, name) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
};

const capaService = {
  tracker: (mine = false) => apiGet(`/capa/tracker${mine ? '?mine=1' : ''}`),
  list: (state = 'open') => apiGet(`/capa?state=${encodeURIComponent(state)}`),
  get: (id) => apiGet(`/capa/${Number(id)}`),
  create: (payload) => apiPost('/capa', payload),
  act: (id, payload) => apiPut(`/capa/${Number(id)}`, payload),
  recurring: () => apiGet('/capa/recurring'),
  people: () => apiGet('/inspections/people'),
  auditModules: (from, to) => apiGet(`/audit-pack/modules?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`),
  auditPack: async ({ modules, from, to, format }) => {
    try {
      const r = await api.post('/audit-pack', { modules, from, to, format }, { responseType: 'blob', timeout: 180000 });
      save(r.data, `audit_pack_${from}_${to}.${format === 'zip' ? 'zip' : 'pdf'}`);
    } catch (e) {
      const msg = await blobError(e);
      const err = new Error(msg || capaErr(e, 'The audit pack could not be made'));
      throw err;
    }
  },
};

export default capaService;
