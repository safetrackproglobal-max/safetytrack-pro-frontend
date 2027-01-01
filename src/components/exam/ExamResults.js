// Graded practice exams of the last 180 days: get the certificate and transcript of an earlier exam, for example after choosing a plan
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Space, Tag, message } from 'antd';
import api, { apiGet } from '../../services/api';

const save = (blob, name) => { const u = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); };
const origin = () => String(api.defaults.baseURL || '').replace(/\/api\/?$/, '');

export default function ExamResults({ version }) {
  const [d, setD] = useState(null); const [busy, setBusy] = useState('');
  const load = useCallback(() => { apiGet('/ai/exam/flow/my-results').then((r) => setD(r?.data?.results ? r.data : null)).catch(() => setD(null)); }, []);
  useEffect(() => { load(); }, [load, version]);
  if (!d || !d.results.length) return null;
  const certificate = async (x) => {
    setBusy(`c${x.session_id}`);
    try { const r = (await api.post('/ai/exam/flow/certificate', { session_id: x.session_id }, { timeout: 90000 })).data; if (!r.download_url) throw new Error('no file'); window.open(/^https?:/.test(r.download_url) ? r.download_url : `${origin()}${r.download_url}`, '_blank', 'noopener'); load(); }
    catch (e) { message.error(e?.response?.data?.error || 'The certificate could not be made. Please try again.', 8); }
    setBusy('');
  };
  const transcript = async (x) => {
    setBusy(`t${x.session_id}`);
    try { const r = await api.get('/ai/exam/flow/transcript', { params: { session_id: x.session_id }, responseType: 'blob', timeout: 90000 }); save(r.data, `Practice_exam_transcript_${x.at.slice(0, 10)}.pdf`); }
    catch (e) { message.error('The transcript could not be made. Please try again.', 8); }
    setBusy('');
  };
  return (
    <div data-testid="exam-results" style={{ border: '1px solid #ffd591', borderRadius: 8, padding: 14 }}>
      <b>Your results</b>
      {!d.paid && <Alert type="info" showIcon style={{ margin: '8px 0' }} message="The certificate and transcript come with a paid plan" description={<>The 14-day trial does not include them. Your results stay here for 180 days. <a href="/pricing">See the plans</a></>} />}
      <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>{d.results.map((x) => (
        <li key={x.session_id} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderTop: '1px solid #f5e6d0' }}>
          <span>{new Date(x.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}: <b>{x.score}%</b> <Tag color={x.passed ? 'green' : 'default'}>{x.passed ? 'Passed' : 'Not passed'}</Tag></span>
          {d.paid && <Space wrap>{x.passed && <Button size="small" type="primary" loading={busy === `c${x.session_id}`} onClick={() => certificate(x)}>{x.certificate_id ? 'Open certificate' : 'Get certificate'}</Button>}<Button size="small" loading={busy === `t${x.session_id}`} onClick={() => transcript(x)}>Transcript</Button></Space>}
        </li>))}</ul>
    </div>
  );
}
