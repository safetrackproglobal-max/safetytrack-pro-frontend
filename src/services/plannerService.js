// HSE project planner (backend: /api/planner/*, engine hse_planner.py)
import api, { apiDelete, apiGet, apiPost, apiPut } from './api';

const P = '/planner';
export const plannerService = {
  meta: () => apiGet(`${P}/meta`).then((r) => r.data),
  saveCompany: (v) => apiPut(`${P}/company`, v).then((r) => r.data),
  list: () => apiGet(`${P}/projects`).then((r) => r.data),
  create: (v) => apiPost(`${P}/projects`, v).then((r) => r.data),
  get: (id) => apiGet(`${P}/projects/${Number(id)}`).then((r) => r.data),
  save: (id, v) => apiPut(`${P}/projects/${Number(id)}`, v).then((r) => r.data),
  remove: (id) => apiDelete(`${P}/projects/${Number(id)}`),
  upload: (id, file) => { const fd = new FormData(); fd.append('file', file); return api.post(`${P}/projects/${Number(id)}/files`, fd, { timeout: 180000 }); },
  removeFile: (fid) => apiDelete(`${P}/files/${Number(fid)}`),
  makePlan: (id, instruction) => apiPost(`${P}/projects/${Number(id)}/plan`, { instruction: instruction || '' }).then((r) => r.data),
  undoPlan: (id) => apiPost(`${P}/projects/${Number(id)}/plan/undo`, {}).then((r) => r.data),
  saveSection: (id, key, body) => apiPut(`${P}/projects/${Number(id)}/plan/${key}`, body).then((r) => r.data),
  review: (id, reviewed) => apiPost(`${P}/projects/${Number(id)}/review`, { reviewed }).then((r) => r.data),
  tick: (id, line, done) => apiPost(`${P}/projects/${Number(id)}/progress`, { id: line, done }).then((r) => r.data),
  ask: (id, question) => apiPost(`${P}/projects/${Number(id)}/ask`, { question }).then((r) => r.data),
  newDoc: (id, v) => apiPost(`${P}/projects/${Number(id)}/documents`, v).then((r) => r.data),
  doc: (did) => apiGet(`${P}/documents/${Number(did)}`).then((r) => r.data),
  saveDoc: (did, v) => apiPut(`${P}/documents/${Number(did)}`, v).then((r) => r.data),
  revise: (did, instruction) => apiPost(`${P}/documents/${Number(did)}/revise`, { instruction }).then((r) => r.data),
  removeDoc: (did) => apiDelete(`${P}/documents/${Number(did)}`),
  site: (id) => apiGet(`${P}/projects/${Number(id)}/site`).then((r) => r.data),
  startSite: (id, v) => apiPost(`${P}/projects/${Number(id)}/site`, v).then((r) => r.data),
  changeSite: (id, v) => apiPut(`${P}/projects/${Number(id)}/site`, v).then((r) => r.data),
  addActivity: (id, v) => apiPost(`${P}/projects/${Number(id)}/activities`, v).then((r) => r.data),
  saveActivity: (id, aid, v) => apiPut(`${P}/projects/${Number(id)}/activities/${Number(aid)}`, v).then((r) => r.data),
  removeActivity: (id, aid) => apiDelete(`${P}/projects/${Number(id)}/activities/${Number(aid)}`).then((r) => r.data),
  saveDay: (id, day, v) => apiPut(`${P}/projects/${Number(id)}/days/${day}`, v).then((r) => r.data),
  brief: (id, day, topic) => apiPost(`${P}/projects/${Number(id)}/days/${day}/brief`, { topic: topic || '' }).then((r) => r.data),
  report: (id, v) => apiPost(`${P}/projects/${Number(id)}/reports`, v).then((r) => r.data),
  findRecords: (id, kind, q) => apiGet(`${P}/projects/${Number(id)}/links?kind=${encodeURIComponent(kind)}&q=${encodeURIComponent(q || '')}`).then((r) => r.data),
  link: (id, kind, ref_id) => apiPost(`${P}/projects/${Number(id)}/links`, { kind, ref_id }).then((r) => r.data),
  unlink: (id, kind, ref_id) => apiDelete(`${P}/projects/${Number(id)}/links`, { data: { kind, ref_id } }).then((r) => r.data),
  analysis: (id) => apiGet(`${P}/projects/${Number(id)}/analysis`).then((r) => r.data),
  toDocuments: (did) => apiPost(`${P}/documents/${Number(did)}/to-documents`, {}).then((r) => r.data),
};

export function saveBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/** Download a file; an error reply arrives as a blob, so its message is read back out. */
async function fetchFile(call, name) {
  try {
    saveBlob((await call()).data, name);
  } catch (e) {
    let text = '';
    try { text = JSON.parse(await e.response.data.text()).error; } catch (x) { /* not a JSON reply */ }
    throw new Error(text || 'The download failed. Please try again.');
  }
}

export const plannerDownload = (path, name) => fetchFile(() => api.get(`${P}${path}`, { responseType: 'blob', timeout: 180000 }), name);

/** AI document generator: the document on screen (HTML) as a real Excel or Word file. */
export const documentFile = (html, title, format) => fetchFile(() => api.post('/ai/documents/file', { html, title, format }, { responseType: 'blob', timeout: 180000 }), `${(title || 'Document').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 120) || 'Document'}.${format}`);
