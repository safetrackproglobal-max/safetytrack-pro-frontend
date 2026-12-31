// Tender helper: a client's HSE questionnaire answered from the company's own records (backend: /api/tenders, engine tender_helper.py)
import api, { apiDelete, apiGet, apiPost, apiPut } from './api';
import { fetchFile } from './plannerService';

const T = '/tenders';
const n = Number;
export const tenderService = {
  list: () => apiGet(T).then((r) => r.data),
  get: (id) => apiGet(`${T}/${n(id)}`).then((r) => r.data),
  create: (v, file) => {
    const fd = new FormData();
    Object.entries(v).forEach(([k, x]) => { if (x) fd.append(k, x); });
    if (file) fd.append('file', file);
    return api.post(T, fd, { timeout: 180000 }).then((r) => r.data?.data);
  },
  save: (id, v) => apiPut(`${T}/${n(id)}`, v).then((r) => r.data),
  remove: (id) => apiDelete(`${T}/${n(id)}`),
  addQuestions: (id, text) => apiPost(`${T}/${n(id)}/questions`, { text }).then((r) => r.data),
  saveQuestion: (qid, v) => apiPut(`${T}/questions/${n(qid)}`, v),
  removeQuestion: (qid) => apiDelete(`${T}/questions/${n(qid)}`),
  answer: (id, v) => apiPost(`${T}/${n(id)}/answer`, v || {}).then((r) => r.data),
  sources: () => apiGet(`${T}/sources`).then((r) => r.data),
  facts: () => apiGet(`${T}/facts`).then((r) => r.data),
  addFact: (v) => apiPost(`${T}/facts`, v).then((r) => r.data),
  saveFact: (id, v) => apiPut(`${T}/facts/${n(id)}`, v),
  removeFact: (id) => apiDelete(`${T}/facts/${n(id)}`),
  file: (id, fmt, title, internal) => fetchFile(() => api.get(`${T}/${n(id)}/file?fmt=${fmt}${internal ? '&internal=1' : ''}`, { responseType: 'blob', timeout: 180000 }),
    `${(title || 'Tender').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 110)}${internal ? ' (own check)' : ''}.${fmt}`),
};
