// HSE project planner (backend: /api/planner/*, engine hse_planner.py)
import api, { apiDelete, apiGet, apiPost, apiPut } from './api';

const P = '/planner';
export const plannerService = {
  meta: () => apiGet(`${P}/meta`).then((r) => r.data),
  saveCompany: (v) => apiPut(`${P}/company`, v).then((r) => r.data),
  overview: () => apiGet(`${P}/overview`).then((r) => r.data),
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
  review: (id, v) => apiPost(`${P}/projects/${Number(id)}/review`, v).then((r) => r.data),
  ownPlan: (id, template) => apiPost(`${P}/projects/${Number(id)}/plan/own`, { template }).then((r) => r.data),
  prep: (id, line, v) => apiPut(`${P}/projects/${Number(id)}/prep/${line}`, v).then((r) => r.data),
  objectives: (id, items) => apiPut(`${P}/projects/${Number(id)}/objectives`, { items }).then((r) => r.data),
  clientRules: (id, v) => apiPut(`${P}/projects/${Number(id)}/client-rules`, v).then((r) => r.data),
  readRules: (id, mode) => apiPost(`${P}/projects/${Number(id)}/client-rules`, { mode }).then((r) => r.data),
  lessons: (text, not) => apiGet(`${P}/lessons?text=${encodeURIComponent(text || '')}${not ? `&not=${Number(not)}` : ''}`).then((r) => r.data),
  reviewers: (ids) => apiPut(`${P}/reviewers`, { ids }).then((r) => r.data),
  audit: (id, before) => apiGet(`${P}/projects/${Number(id)}/audit${before ? `?before=${Number(before)}` : ''}`).then((r) => r.data),
  restore: (id, no, reason) => apiPost(`${P}/projects/${Number(id)}/versions/${Number(no)}/restore`, { reason }).then((r) => r.data),
  shares: (id) => apiGet(`${P}/projects/${Number(id)}/shares`).then((r) => r.data),
  share: (id, v) => apiPost(`${P}/projects/${Number(id)}/shares`, v).then((r) => r.data),
  unshare: (id, sid) => apiDelete(`${P}/projects/${Number(id)}/shares/${Number(sid)}`).then((r) => r.data),
  release: (id, aid, reason) => apiPost(`${P}/projects/${Number(id)}/activities/${Number(aid)}/release`, { reason }).then((r) => r.data),
  geo: (id, aid, v) => apiPost(`${P}/projects/${Number(id)}/activities/${Number(aid)}/geo`, v).then((r) => r.data),
  closeout: (id, v) => apiPut(`${P}/projects/${Number(id)}/closeout`, v).then((r) => r.data),
  addPhoto: (id, day, file, caption, clientId, siteId) => { const fd = new FormData(); fd.append('file', file); fd.append('caption', caption || ''); fd.append('client_id', clientId); if (siteId) fd.append('site_id', siteId); return api.post(`${P}/projects/${Number(id)}/days/${day}/photos`, fd, { timeout: 120000 }).then((r) => r.data.data); },
  photo: (fid) => api.get(`${P}/photos/${Number(fid)}`, { responseType: 'blob', timeout: 60000 }).then((r) => r.data),
  removePhoto: (fid) => apiDelete(`${P}/photos/${Number(fid)}`).then((r) => r.data),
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
  link: (id, kind, ref_id, activity_id) => apiPost(`${P}/projects/${Number(id)}/links`, { kind, ref_id, ...(activity_id === undefined ? {} : { activity_id }) }).then((r) => r.data),
  unlink: (id, kind, ref_id) => apiDelete(`${P}/projects/${Number(id)}/links`, { data: { kind, ref_id } }).then((r) => r.data),
  addContractor: (id, v) => apiPost(`${P}/projects/${Number(id)}/contractors`, v).then((r) => r.data),
  saveContractor: (id, cid, v) => apiPut(`${P}/projects/${Number(id)}/contractors/${Number(cid)}`, v).then((r) => r.data),
  removeContractor: (id, cid) => apiDelete(`${P}/projects/${Number(id)}/contractors/${Number(cid)}`).then((r) => r.data),
  saveFirmDay: (id, cid, day, v) => apiPut(`${P}/projects/${Number(id)}/contractors/${Number(cid)}/days/${day}`, v).then((r) => r.data),
  budget: (id, v) => apiPut(`${P}/projects/${Number(id)}/budget`, v).then((r) => r.data),
  addCost: (id, v) => apiPost(`${P}/projects/${Number(id)}/costs`, v).then((r) => r.data),
  saveCost: (id, xid, v) => apiPut(`${P}/projects/${Number(id)}/costs/${Number(xid)}`, v).then((r) => r.data),
  removeCost: (id, xid) => apiDelete(`${P}/projects/${Number(id)}/costs/${Number(xid)}`).then((r) => r.data),
  schedule: (id, v) => apiPost(`${P}/projects/${Number(id)}/schedule`, v).then((r) => r.data),
  readProject: (files, ai) => { const fd = new FormData(); files.forEach((f) => fd.append('files', f)); if (ai) fd.append('ai', '1'); return api.post(`${P}/import/read`, fd, { timeout: 240000 }).then((r) => r.data.data); },
  importSchedule: (id, file, options, apply) => { const fd = new FormData(); if (file.keptId) fd.append('file_id', file.keptId); else fd.append('file', file); fd.append('apply', apply ? '1' : '0'); fd.append('options', JSON.stringify(options)); return api.post(`${P}/projects/${Number(id)}/import`, fd, { timeout: 180000 }).then((r) => r.data.data); },
  analysis: (id) => apiGet(`${P}/projects/${Number(id)}/analysis`).then((r) => r.data),
  liveSites: (id) => apiGet(`${P}/projects/${Number(id)}/live`).then((r) => r.data),
  putActivities: (id, v) => apiPost(`${P}/projects/${Number(id)}/activities/site`, v).then((r) => r.data),
  saveSiteDay: (id, sid, day, v) => apiPut(`${P}/projects/${Number(id)}/sites/${Number(sid)}/days/${day}`, v).then((r) => r.data),
  photoSite: (fid, site_id) => apiPut(`${P}/photos/${Number(fid)}/site`, { site_id }).then((r) => r.data),
  sites: (id) => apiGet(`${P}/projects/${Number(id)}/sites`).then((r) => r.data),
  addSite: (id, v) => apiPost(`${P}/projects/${Number(id)}/sites`, v).then((r) => r.data),
  saveSite: (sid, v) => apiPut(`${P}/sites/${Number(sid)}`, v).then((r) => r.data),
  removeSite: (sid) => apiDelete(`${P}/sites/${Number(sid)}`).then((r) => r.data),
  checkSite: (sid) => api.post(`${P}/sites/${Number(sid)}/check`, {}, { timeout: 90000 }).then((r) => r.data.data),
  linkSite: (sid, kind, ref_id, on) => (on ? apiPost(`${P}/sites/${Number(sid)}/link`, { kind, ref_id }) : apiDelete(`${P}/sites/${Number(sid)}/link`, { data: { kind, ref_id } })).then((r) => r.data),
  siteRecords: (sid) => apiGet(`${P}/sites/${Number(sid)}/records`).then((r) => r.data),
  findForSite: (sid, kind, q) => apiGet(`${P}/sites/${Number(sid)}/records?kind=${encodeURIComponent(kind)}&q=${encodeURIComponent(q || '')}`).then((r) => r.data),
  putOnSite: (sid, kind, ref_ids) => apiPost(`${P}/sites/${Number(sid)}/records`, { kind, ref_ids }).then((r) => r.data),
  takeOffSite: (sid, kind, ref_id) => apiDelete(`${P}/sites/${Number(sid)}/records`, { data: { kind, ref_id } }).then((r) => r.data),
  crew: (id) => apiGet(`/work-permits/${Number(id)}/crew`).then((r) => r.data),
  findCrew: (id, q) => apiGet(`/work-permits/${Number(id)}/crew?q=${encodeURIComponent(q || '')}`).then((r) => r.data),
  addCrew: (id, v) => apiPost(`/work-permits/${Number(id)}/crew`, v).then((r) => r.data),
  removeCrew: (id, cid) => apiDelete(`/work-permits/${Number(id)}/crew`, { data: { id: cid } }).then((r) => r.data),
  emergency: (sid) => apiGet(`/site-emergency/${Number(sid)}`).then((r) => r.data),
  saveEmergency: (sid, v) => apiPut(`/site-emergency/${Number(sid)}`, v).then((r) => r.data),
  savePlace: (sid, v) => (v.id ? apiPut(`${P}/sites/${Number(sid)}/places`, v) : apiPost(`${P}/sites/${Number(sid)}/places`, v)).then((r) => r.data),
  removePlace: (sid, id) => apiDelete(`${P}/sites/${Number(sid)}/places`, { data: { id } }).then((r) => r.data),
  findPlaces: (v) => api.get(`${P}/places`, { params: v, timeout: 70000 }).then((r) => r.data.data),
  wind: (sid) => apiGet(`/site-wind/${Number(sid)}`).then((r) => r.data),
  addWind: (sid, v) => api.post(`/site-wind/${Number(sid)}`, v, { timeout: 90000 }).then((r) => r.data.data),
  removeWind: (sid, id) => api.delete(`/site-wind/${Number(sid)}`, { data: { id }, timeout: 90000 }).then((r) => r.data.data),
  alertLanguage: (lang) => (lang === undefined ? apiGet('/alert-language') : apiPut('/alert-language', { lang })).then((r) => r.data),
  siteBriefWords: (sid) => api.get(`/site-brief/${Number(sid)}?words=1`, { timeout: 90000 }).then((r) => r.data.data),
  alertWords: (aid) => api.get(`/site-alerts/${Number(aid)}?words=1`, { timeout: 90000 }).then((r) => r.data.data),
  siteBrief: (sid) => api.get(`/site-brief/${Number(sid)}`, { timeout: 60000 }).then((r) => r.data.data),
  readSiteBrief: (sid) => api.post(`/site-brief/${Number(sid)}`, {}, { timeout: 60000 }).then((r) => r.data.data),
  siteWeek: (sid, week, words) => api.get(`/site-week/${Number(sid)}`, { params: { ...(week ? { week } : {}), ...(words ? { words: 1 } : {}) }, timeout: 90000 }).then((r) => r.data.data),
  addToWeek: (sid, week, v) => api.post(`/site-week/${Number(sid)}`, v, { params: { week }, timeout: 60000 }).then((r) => r.data.data),
  siteAhead: (sid) => api.get(`${P}/sites/${Number(sid)}/ahead`, { timeout: 60000 }).then((r) => r.data.data),
  siteScores: (id) => api.get(`${P}/site-scores`, { params: id ? { project: Number(id) } : {}, timeout: 60000 }).then((r) => r.data.data),
  templates: () => apiGet(`${P}/templates`).then((r) => r.data),
  fromTemplate: (v) => apiPost(`${P}/templates`, v).then((r) => r.data),
  dropIdea: (id, key) => apiDelete(`${P}/projects/${Number(id)}/site-ideas/${encodeURIComponent(key)}`).then((r) => r.data),
  siteHistory: (id, before) => apiGet(`${P}/projects/${Number(id)}/site-alerts${before ? `?before=${Number(before)}` : ''}`).then((r) => r.data),
  alert: (aid) => apiGet(`/site-alerts/${Number(aid)}`).then((r) => r.data),
  answerAlert: (aid, v) => apiPost(`/site-alerts/${Number(aid)}`, v).then((r) => r.data),
  toDocuments: (did) => apiPost(`${P}/documents/${Number(did)}/to-documents`, {}).then((r) => r.data),
};

export function saveBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/** Download a file; an error reply arrives as a blob, so its message is read back out. */
export async function fetchFile(call, name) {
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
