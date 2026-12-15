// SDS register: one register of supplier safety data sheets per company (Document Management + Chemical workspace).
import api, { apiDelete, apiGet, apiPost, apiPut } from './api';

const form = (fields, file) => {
  const f = new FormData();
  Object.entries(fields || {}).forEach(([k, v]) => {
    if (v === undefined || v === null) return;
    f.append(k, Array.isArray(v) ? JSON.stringify(v) : String(v));
  });
  if (file) f.append('file', file);
  return f;
};
const MP = { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 120000 };

const sdsService = {
  list: (params = {}) => apiGet('/sds/register', { params }),
  get: (id) => apiGet(`/sds/register/${Number(id)}`),
  identify: (file) => apiPost('/sds/identify', form({}, file), MP),
  lookup: (q) => apiGet('/sds/lookup', { params: { q } }),
  lookupDetail: (cid) => apiGet(`/sds/lookup/${Number(cid)}`),
  checkReference: (id) => apiGet(`/sds/register/${Number(id)}/check-reference`),
  add: (fields, file) => (file ? apiPost('/sds/register', form(fields, file), MP) : apiPost('/sds/register', fields)),
  update: (id, fields) => apiPut(`/sds/register/${Number(id)}`, fields),
  remove: (id) => apiDelete(`/sds/register/${Number(id)}`),
  attachFile: (id, file) => apiPost(`/sds/register/${Number(id)}/file`, form({}, file), MP),
  action: (id, action, note) => apiPost(`/sds/register/${Number(id)}/action`, { action, note }),
  link: (id, itemIds) => apiPost(`/sds/register/${Number(id)}/links`, { item_ids: itemIds }),
  unlink: (id, itemId) => api.delete(`/sds/register/${Number(id)}/links`, { data: { item_ids: [itemId] } }).then((r) => r.data),
  chemicals: () => apiGet('/chem/items'),
  openFile: async (id, name) => {
    const blob = (await api.get(`/sds/register/${Number(id)}/file`, { responseType: 'blob' })).data;
    const url = URL.createObjectURL(blob);
    const w = window.open(url, '_blank');
    if (!w) {
      const a = document.createElement('a');
      a.href = url; a.download = `${String(name || 'SDS').replace(/[^A-Za-z0-9_-]+/g, '_').slice(0, 60)}_SDS.pdf`;
      document.body.appendChild(a); a.click(); a.remove();
    }
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  },
  publicGet: (token, lang = 'en') => apiGet(`/public/sds/${encodeURIComponent(token)}`, { params: { lang } }),
  locations: () => apiGet('/sds/locations'),
  myReading: () => apiGet('/sds/my-reading'),
  markRead: (id) => apiPost(`/sds/register/${Number(id)}/read`, {}),
  readRequests: (id) => apiGet(`/sds/register/${Number(id)}/read-requests`),
  askToRead: (id, body) => apiPost(`/sds/register/${Number(id)}/read-requests`, body),
  team: () => apiGet('/team/members'),
  statements: (codes) => apiGet('/sds/statements', { params: { codes: codes.join(',') } }),
  locationQr: (location, off = false) => apiPost('/sds/locations', { location, off }),
  emailRequest: (id, email) => apiPost(`/sds/register/${Number(id)}/email-request`, { email }),
  offlineQrText: (id, lang = 'en') => apiGet(`/sds/register/${Number(id)}/offline-qr`, { params: { lang, format: 'text' } }),
  offlineQrPng: async (id, lang = 'en') => (await api.get(`/sds/register/${Number(id)}/offline-qr`, { params: { lang }, responseType: 'blob' })).data,
  translations: (lang, fetch = false) => apiGet('/sds/translations', { params: { lang, fetch: fetch ? 1 : undefined }, timeout: 180000 }),
  saveTranslation: (lang, src, out) => apiPut('/sds/translations', { lang, src, out }),
  publicSite: (token, lang = 'en') => apiGet(`/public/sds-site/${encodeURIComponent(token)}`, { params: { lang } }),
  download: async (path, name) => {
    const blob = (await api.get(path, { responseType: 'blob', timeout: 180000 })).data;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  },
};

export const sdsErr = (e, fallback = 'Something went wrong') =>
  e?.originalError?.response?.data?.error || e?.response?.data?.error || e?.data?.error || e?.details?.error || e?.message || fallback;

export default sdsService;
