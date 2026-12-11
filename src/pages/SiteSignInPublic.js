// Public gate page (/signin/:token), opened from the QR poster. No account needed: name, organisation, who you visit,
// site rules, then a sign-out button on the same phone (the pass is kept in this browser only).
// Someone signed in to SafeTrack Pro with the same company signs in with their account instead.
import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Alert, Button, Checkbox, Input, Radio, Result, Skeleton, Typography } from 'antd';
import { CheckCircleFilled, LoginOutlined, LogoutOutlined } from '@ant-design/icons';
import api from '../services/api';
import { API_BASE } from '../services/workplaceVoiceService';
import { errorText } from '../services/siteSafetyService';
import './siteSignIn.css';

const { Title, Text, Paragraph } = Typography;
const signedIn = () => { try { return !!(localStorage.getItem('authToken') || localStorage.getItem('token') || localStorage.getItem('jwtToken')); } catch (e) { return false; } };
const hhmm = (d) => (d ? new Date(d).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '');

async function pub(path, body) {
  let res;
  try {
    res = await fetch(`${API_BASE}/public/signin/${path}`, body ? { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : { credentials: 'omit' });
  } catch (e) { throw new Error('No connection. Check your internet and try again.'); }
  let j = null;
  try { j = await res.json(); } catch (e) { /* empty */ }
  if (!res.ok || !j?.success) { const err = new Error(j?.error || `Request failed (${res.status})`); err.status = res.status; throw err; }
  return j.data;
}

export default function SiteSignInPublic() {
  const { token } = useParams();
  const key = `sv:pass:${token}`;
  const [gate, setGate] = useState(null);
  const [err, setErr] = useState(null);
  const [state, setState] = useState(null);     // {signed_in, name, in, out}
  const [emp, setEmp] = useState(null);         // employee view {name, signed_in, in}
  const [f, setF] = useState({ kind: 'visitor' });
  const [busy, setBusy] = useState(false);
  const [formErr, setFormErr] = useState(null);
  const set = (k, v) => setF((o) => ({ ...o, [k]: v }));

  const load = useCallback(async () => {
    setErr(null);
    try {
      const g = await pub(encodeURIComponent(token));
      setGate(g);
      if (signedIn()) {
        try { const r = await api.get(`/site-signin/${encodeURIComponent(token)}/me`); setEmp(r.data.data); } catch (e) { setEmp(null); }
      }
      const p = localStorage.getItem(key);
      if (p) {
        try { setState(await pub(`${encodeURIComponent(token)}/pass`, { pass: p })); } catch (e) { localStorage.removeItem(key); setState(null); }
      }
    } catch (e) { setErr(e.message); }
  }, [token, key]);
  useEffect(() => { load(); }, [load]);

  const signIn = async () => {
    setFormErr(null); setBusy(true);
    try {
      const d = await pub(encodeURIComponent(token), { ...f, rules_ack: !!f.rules_ack });
      localStorage.setItem(key, d.pass);
      setState({ signed_in: true, name: d.name, in: d.in });
    } catch (e) { setFormErr(e.message); } finally { setBusy(false); }
  };
  const signOut = async () => {
    setBusy(true);
    try { setState(await pub(`${encodeURIComponent(token)}/pass`, { pass: localStorage.getItem(key), out: true })); localStorage.removeItem(key); } catch (e) { setFormErr(e.message); } finally { setBusy(false); }
  };
  const empToggle = async (out) => {
    setBusy(true);
    try { const r = await api.post(`/site-signin/${encodeURIComponent(token)}/me`, { out }); setEmp(r.data.data); } catch (e) { setFormErr(errorText(e)); } finally { setBusy(false); }
  };

  if (err) return <div className="svp"><Result status="warning" title="Sign-in not available" subTitle={err} /></div>;
  if (!gate) return <div className="svp"><Skeleton active /></div>;
  const head = (
    <div className="svp-head">
      <Text type="secondary">{gate.company}</Text>
      <Title level={3} style={{ margin: '2px 0 0' }}>{gate.name}</Title>
      {gate.site && <Text type="secondary">{gate.site}</Text>}
    </div>
  );
  if (emp) {
    return (
      <div className="svp">
        {head}
        <div className="svp-card">
          {emp.signed_in ? (
            <>
              <div className="svp-in" data-testid="svp-in"><CheckCircleFilled /> {emp.name}, you are signed in since {hhmm(emp.in)}</div>
              <Button size="large" block danger icon={<LogoutOutlined />} loading={busy} onClick={() => empToggle(true)} data-testid="svp-out">Sign out</Button>
            </>
          ) : (
            <Button size="large" type="primary" block icon={<LoginOutlined />} loading={busy} onClick={() => empToggle(false)} data-testid="svp-emp">Sign in as {emp.name}</Button>
          )}
          {formErr && <Alert type="error" message={formErr} style={{ marginTop: 10 }} />}
          {gate.rules && <div className="svp-rules"><b>Site rules</b><ul>{gate.rules.split('\n').map((r) => <li key={r}>{r}</li>)}</ul></div>}
        </div>
      </div>
    );
  }
  if (state && state.signed_in) {
    return (
      <div className="svp">
        {head}
        <div className="svp-card">
          <div className="svp-in" data-testid="svp-in"><CheckCircleFilled /> {state.name}, you are signed in since {hhmm(state.in)}</div>
          <Paragraph type="secondary">Keep this page. When you leave the site, open it again (scan the code) and press Sign out. In an emergency, go to the assembly point.</Paragraph>
          <Button size="large" block danger icon={<LogoutOutlined />} loading={busy} onClick={signOut} data-testid="svp-out">Sign out</Button>
          {formErr && <Alert type="error" message={formErr} style={{ marginTop: 10 }} />}
        </div>
      </div>
    );
  }
  return (
    <div className="svp">
      {head}
      <div className="svp-card">
        {state && state.out && <Alert type="success" showIcon message={`Signed out at ${hhmm(state.out)}. Thank you, travel safely.`} style={{ marginBottom: 12 }} data-testid="svp-done" />}
        <label className="svp-l">I am a</label>
        <Radio.Group value={f.kind} onChange={(e) => set('kind', e.target.value)} optionType="button" buttonStyle="solid" className="svp-kinds"
          options={Object.entries(gate.kinds).map(([k, t]) => ({ value: k, label: t }))} />
        <label className="svp-l" htmlFor="svp-name">Full name</label>
        <Input id="svp-name" size="large" maxLength={160} value={f.name || ''} onChange={(e) => set('name', e.target.value)} autoComplete="name" data-testid="svp-name" />
        <label className="svp-l" htmlFor="svp-org">{f.kind === 'contractor' ? 'Contractor company' : 'Company / organisation'}</label>
        <Input id="svp-org" size="large" maxLength={160} value={f.org || ''} onChange={(e) => set('org', e.target.value)} autoComplete="organization" />
        {gate.ask_host && <><label className="svp-l" htmlFor="svp-host">Who are you visiting?</label>
          <Input id="svp-host" size="large" maxLength={160} value={f.host || ''} onChange={(e) => set('host', e.target.value)} /></>}
        {gate.ask_phone && <><label className="svp-l" htmlFor="svp-phone">Phone number</label>
          <Input id="svp-phone" size="large" maxLength={40} inputMode="tel" value={f.phone || ''} onChange={(e) => set('phone', e.target.value)} autoComplete="tel" /></>}
        {gate.rules && (
          <div className="svp-rules">
            <b>Site rules</b>
            <ul>{gate.rules.split('\n').map((r) => <li key={r}>{r}</li>)}</ul>
            <Checkbox checked={!!f.rules_ack} onChange={(e) => set('rules_ack', e.target.checked)} data-testid="svp-ack">I have read the site rules and will follow them</Checkbox>
          </div>
        )}
        {formErr && <Alert type="error" message={formErr} style={{ marginTop: 10 }} data-testid="svp-err" />}
        <Button size="large" type="primary" block icon={<LoginOutlined />} loading={busy} onClick={signIn} style={{ marginTop: 14 }}
          disabled={(f.name || '').trim().length < 2 || (!!gate.rules && !f.rules_ack)} data-testid="svp-submit">Sign in</Button>
        <Paragraph type="secondary" className="svp-note">
          {gate.company || 'The site'} records your name, organisation{gate.ask_host ? ', who you visit' : ''}{gate.ask_phone ? ', phone number' : ''} and the times you sign in and out, for site safety and the emergency roll call.
          {signedIn() ? '' : ' Employees with a SafeTrack Pro account can sign in to the app first and sign in with their account.'}
        </Paragraph>
      </div>
    </div>
  );
}
