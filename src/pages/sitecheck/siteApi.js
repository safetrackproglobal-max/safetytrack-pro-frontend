// Site check API helpers and small shared pieces.
import React, { useEffect, useState } from 'react';
import { Spin } from 'antd';
import api from '../../services/api';

export const err = (e, fb = 'Something went wrong') => e?.response?.data?.error || e?.data?.error || e?.message || fb;
export const RISK = { critical: 'red', high: 'volcano', medium: 'orange', low: 'gold' };
export const RISK_ORDER = ['critical', 'high', 'medium', 'low'];
export const STATUS = { to_confirm: ['To confirm', 'default'], open: ['Open', 'red'], action: ['Being fixed', 'blue'], fixed: ['Fixed', 'green'], dismissed: ['Not a problem', 'default'] };

export const save = (blob, name) => {
  const url = URL.createObjectURL(blob); const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
};

// a picture behind the login (fetched with the token, shown from a blob: URL)
export function AuthImage({ path, alt, className, onClick }) {
  const [src, setSrc] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let url; let live = true;
    setSrc(null); setFailed(false);
    api.get(path, { responseType: 'blob' }).then((r) => { if (!live) return; url = URL.createObjectURL(r.data); setSrc(url); }).catch(() => live && setFailed(true));
    return () => { live = false; if (url) URL.revokeObjectURL(url); };
  }, [path]);
  if (failed) return <div className={`sc-noimg ${className || ''}`}>No picture</div>;
  return src ? <img src={src} alt={alt} className={className} onClick={onClick} /> : <div className={`sc-noimg ${className || ''}`}><Spin size="small" /></div>;
}

export const siteApi = {
  issues: (q = {}) => api.get('/safety-vision/issues', { params: q }).then((r) => r.data),
  setStatus: (id, status, reason) => api.put(`/safety-vision/issues/${id}`, { status, reason }).then((r) => r.data),
  assign: (body) => api.post('/safety-vision/issues/actions', body).then((r) => r.data),
  fix: (id, file, note) => {
    const f = new FormData(); f.append('file', file); if (note) f.append('note', note);
    return api.post(`/safety-vision/issues/${id}/fix`, f, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 180000 }).then((r) => r.data);
  },
  override: (id, reason) => {
    const f = new FormData(); f.append('override_reason', reason);
    return api.post(`/safety-vision/issues/${id}/fix`, f, { headers: { 'Content-Type': 'multipart/form-data' } }).then((r) => r.data);
  },
  readiness: (location) => api.get('/safety-vision/readiness', { params: location ? { location } : {} }).then((r) => r.data.data),
  readinessPdf: async (location) => {
    const r = await api.get('/safety-vision/readiness/pdf', { params: location ? { location } : {}, responseType: 'blob', timeout: 180000 });
    save(r.data, `pre_inspection_${(location || 'all').replace(/[^A-Za-z0-9_-]+/g, '_')}.pdf`);
  },
  people: () => api.get('/inspections/people').then((r) => r.data.data || []),
  reports: () => api.get('/safety-vision/reports').then((r) => r.data.data || []),
};
