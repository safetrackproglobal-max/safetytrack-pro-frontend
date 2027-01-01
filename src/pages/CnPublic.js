// Public phone pages for construction workers (no login): /induction/:token (site induction with quiz and signature)
// and /swms/:token (read and sign a SWMS). Language picker uses the shared translation engine.
import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Alert, AutoComplete, Button, Card, Checkbox, DatePicker, Input, Radio, Result, Select, Skeleton, Space, Tag, Typography } from 'antd';
import { API_BASE } from '../services/workplaceVoiceService';

const { Title, Paragraph, Text } = Typography;
const wrap = { maxWidth: 680, margin: '0 auto', padding: '16px 14px 48px' };
const call = async (path, body) => {
  const r = await fetch(`${API_BASE}${path}`, body ? { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : { credentials: 'omit' });
  const j = await r.json().catch(() => ({}));
  if (!r.ok && r.status !== 201) { const e = new Error(j.error || 'Something went wrong. Please try again.'); e.status = r.status; e.data = j; throw e; }
  return j;
};
const LangPick = ({ d, lang, setLang }) => (Object.keys(d.languages || {}).length > 1 ? (
  <Select value={lang} onChange={setLang} style={{ width: '100%', marginBottom: 12 }} aria-label="Language" showSearch optionFilterProp="label"
    options={Object.entries(d.languages).map(([k, v]) => ({ value: k, label: v }))} />) : null);

export const InductionPage = () => {
  const { token } = useParams();
  const [lang, setLang] = useState(() => localStorage.getItem('cn:lang') || 'en');
  const [d, setD] = useState(null);
  const [err, setErr] = useState(null);
  const [f, setF] = useState({ name: '', firm: '', phone: '', card_type: undefined, card_no: '', card_expiry: null, signed_name: '', rules_ack: false });
  const [ans, setAns] = useState([]);
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState(null);
  const [fail, setFail] = useState(null);
  const load = useCallback(() => {
    setD(null);
    call(`/public/induction/${encodeURIComponent(token)}?lang=${encodeURIComponent(lang)}`).then((j) => { setD(j.data); setAns((j.data.quiz || []).map(() => null)); }).catch((e) => setErr(e.message));
  }, [token, lang]);
  useEffect(() => { localStorage.setItem('cn:lang', lang); load(); }, [load, lang]);
  if (err) return <div style={wrap}><Result status="warning" title={err} /></div>;
  if (!d) return <div style={wrap}><Skeleton active /></div>;
  if (res) {
    return (
      <div style={wrap}>
        <Result status={res.passed ? 'success' : 'warning'} title={res.passed ? 'Induction complete' : 'Not passed yet'}
          subTitle={res.passed ? `Reference ${res.ref}. Valid until ${res.valid_until}. Show this screen at the gate.` : (res.problems || []).join(' ')}
          extra={!res.passed && <Button type="primary" onClick={() => { setRes(null); window.scrollTo(0, 0); }}>Read again and retry</Button>} />
        {!res.passed && res.wrong?.length > 0 && <Alert type="info" showIcon message={`Check question(s): ${res.wrong.join(', ')}`} />}
      </div>
    );
  }
  const submit = async () => {
    setBusy(true); setFail(null);
    try {
      const j = await call(`/public/induction/${encodeURIComponent(token)}`, { ...f, lang, answers: ans, card_expiry: f.card_expiry ? f.card_expiry.format('YYYY-MM-DD') : null });
      setRes(j.data); window.scrollTo(0, 0);
    } catch (e) { setFail(e.message); } finally { setBusy(false); }
  };
  const ready = f.name.trim().length >= 3 && f.rules_ack && f.signed_name.trim() && ans.every((a) => a !== null);
  return (
    <div style={wrap}>
      <Text type="secondary">{d.company}</Text>
      <Title level={3} style={{ marginTop: 4 }}>{d.title}</Title>
      <LangPick d={d} lang={lang} setLang={setLang} />
      {d.machine_note && <Alert type="info" showIcon style={{ marginBottom: 12 }} message={d.machine_note} />}
      {d.intro && <Paragraph>{d.intro}</Paragraph>}
      {d.video_url && <Paragraph><a href={d.video_url} target="_blank" rel="noopener noreferrer">Watch the induction video</a></Paragraph>}
      {d.sections.map((s, i) => <Card key={i} size="small" title={s.title} style={{ marginBottom: 10 }}><Paragraph style={{ whiteSpace: 'pre-wrap', marginBottom: 0 }}>{s.text}</Paragraph></Card>)}
      {d.rules.length > 0 && <Card size="small" title="Site rules" style={{ marginBottom: 10 }}><ul style={{ paddingLeft: 18, margin: 0 }}>{d.rules.map((r, i) => <li key={i}>{r}</li>)}</ul></Card>}
      <Card size="small" title={`Questions (pass mark ${d.pass_mark} %)`} style={{ marginBottom: 10 }}>
        {d.quiz.map((q, i) => (
          <div key={i} style={{ marginBottom: 12 }}>
            <Text strong>{i + 1}. {q.q}</Text>
            <Radio.Group style={{ display: 'grid', gap: 6, marginTop: 6 }} value={ans[i]} onChange={(e) => setAns(ans.map((a, k) => (k === i ? e.target.value : a)))}
              options={q.options.map((o, k) => ({ value: k, label: o }))} />
          </div>
        ))}
      </Card>
      <Card size="small" title="Your details" style={{ marginBottom: 10 }}>
        <Space direction="vertical" style={{ width: '100%' }}>
          <Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Full name" aria-label="Full name" />
          <AutoComplete style={{ width: '100%' }} value={f.firm} onChange={(v) => setF({ ...f, firm: v })} placeholder="Company you work for" aria-label="Company"
            options={d.firms.map((x) => ({ value: x }))} filterOption={(i, o) => o.value.toLowerCase().includes(i.toLowerCase())} />
          <Input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="Phone (optional)" inputMode="tel" />
          {d.require_card && <>
            <Select style={{ width: '100%' }} value={f.card_type} onChange={(v) => setF({ ...f, card_type: v })} placeholder="Construction safety card" options={Object.entries(d.cards).map(([k, v]) => ({ value: k, label: v }))} />
            <Input value={f.card_no} onChange={(e) => setF({ ...f, card_no: e.target.value })} placeholder="Card number" />
            <DatePicker value={f.card_expiry} onChange={(v) => setF({ ...f, card_expiry: v })} placeholder="Card expiry" style={{ width: '100%' }} />
          </>}
          <Checkbox checked={f.rules_ack} onChange={(e) => setF({ ...f, rules_ack: e.target.checked })}>I have read the induction and will follow the site rules.</Checkbox>
          <Input value={f.signed_name} onChange={(e) => setF({ ...f, signed_name: e.target.value })} placeholder="Type your name again to sign" aria-label="Signature" />
        </Space>
      </Card>
      {fail && <Alert type="error" showIcon style={{ marginBottom: 10 }} message={fail} />}
      <Button type="primary" size="large" block disabled={!ready} loading={busy} onClick={submit}>Submit</Button>
    </div>
  );
};

export const SwmsSignPage = () => {
  const { token } = useParams();
  const [lang, setLang] = useState(() => localStorage.getItem('cn:lang') || 'en');
  const [d, setD] = useState(null);
  const [err, setErr] = useState(null);
  const [name, setName] = useState('');
  const [firm, setFirm] = useState('');
  const [ack, setAck] = useState(false);
  const [done, setDone] = useState(null);
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState(null);
  useEffect(() => {
    localStorage.setItem('cn:lang', lang); setD(null);
    call(`/public/swms/${encodeURIComponent(token)}?lang=${encodeURIComponent(lang)}`).then((j) => setD(j.data)).catch((e) => setErr(e.message));
  }, [token, lang]);
  if (err) return <div style={wrap}><Result status="warning" title={err} /></div>;
  if (!d) return <div style={wrap}><Skeleton active /></div>;
  if (done) return <div style={wrap}><Result status="success" title={done.already ? 'You already signed this version' : 'Signed'} subTitle={`${d.ref} version ${d.version}`} /></div>;
  const sign = async () => {
    setBusy(true);
    setFail(null);
    try { const j = await call(`/public/swms/${encodeURIComponent(token)}`, { name, firm, read_ack: ack, lang }); setDone(j.data); } catch (e) { setFail(e.message); } finally { setBusy(false); }
  };
  return (
    <div style={wrap}>
      <Text type="secondary">{d.ref} · version {d.version}{d.firm ? ` · ${d.firm}` : ''}</Text>
      <Title level={3} style={{ marginTop: 4 }}>{d.title}</Title>
      <LangPick d={d} lang={lang} setLang={setLang} />
      {d.hrcw.length > 0 && <Alert type="warning" showIcon style={{ marginBottom: 12 }} message="High-risk work" description={<ul style={{ paddingLeft: 18, margin: 0 }}>{d.hrcw.map((h) => <li key={h}>{h}</li>)}</ul>} />}
      {d.steps.map((s, i) => (
        <Card key={i} size="small" title={`${i + 1}. ${s.step}`} style={{ marginBottom: 10 }}>
          <Paragraph style={{ marginBottom: 4 }}><Text type="danger" strong>Hazards: </Text>{s.hazards}</Paragraph>
          <Paragraph style={{ marginBottom: 0 }}><Text type="success" strong>Controls: </Text>{s.controls}{s.who ? ` (${s.who})` : ''}</Paragraph>
        </Card>
      ))}
      {(d.ppe || d.plant || d.permits) && <Card size="small" style={{ marginBottom: 10 }}>
        {d.ppe && <Paragraph><Text strong>PPE: </Text>{d.ppe}</Paragraph>}{d.plant && <Paragraph><Text strong>Plant: </Text>{d.plant}</Paragraph>}
        {d.permits && <Paragraph style={{ marginBottom: 0 }}><Text strong>Permits: </Text>{d.permits}</Paragraph>}</Card>}
      <Card size="small" title="Sign on">
        <Space direction="vertical" style={{ width: '100%' }}>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" aria-label="Full name" />
          <Input value={firm} onChange={(e) => setFirm(e.target.value)} placeholder="Company" />
          <Checkbox checked={ack} onChange={(e) => setAck(e.target.checked)}>I have read and understood this SWMS and will follow it. I will stop work if it is not followed.</Checkbox>
          {fail && <Alert type="error" showIcon message={fail} />}
          <Button type="primary" size="large" block disabled={name.trim().length < 3 || !ack} loading={busy} onClick={sign}>Sign</Button>
        </Space>
      </Card>
    </div>
  );
};

// ------------------------------------------------------------------ construction document control (no login)
const useNoIndex = () => useEffect(() => {
  const m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex, nofollow'; document.head.appendChild(m);
  return () => m.remove();
}, []);
const kb = (n) => (n ? (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`) : '');
const when = (v) => (v ? new Date(v).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '');

// /transmittal/:token: what was sent, download each file, confirm receipt; told when a revision was superseded.
export const TransmittalPage = () => {
  useNoIndex();
  const { token } = useParams();
  const [d, setD] = useState(null);
  const [error, setError] = useState(null);
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { call(`/public/transmittal/${encodeURIComponent(token)}`).then((j) => setD(j.data)).catch((e) => setError(e.message)); }, [token]);
  const ack = async () => {
    setBusy(true); setError(null);
    try { const j = await call(`/public/transmittal/${encodeURIComponent(token)}`, { name, note }); setD(j.data); } catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  if (error && !d) return <div style={wrap}><Result status="warning" title="Link not available" subTitle={error} /></div>;
  if (!d) return <div style={wrap}><Skeleton active /></div>;
  const sup = d.items.filter((i) => i.superseded).length;
  return (
    <div style={wrap}>
      <Text type="secondary">{d.company}</Text>
      <Title level={3} style={{ marginTop: 4 }}>Transmittal {d.number}</Title>
      <Paragraph><b>{d.subject}</b><br />Purpose: {d.purpose} · Sent {when(d.sent_at)}{d.respond_by ? ` · Respond by ${when(d.respond_by)}` : ''}<br />To: {d.to}{d.firm ? ` (${d.firm})` : ''}</Paragraph>
      {d.message && <Alert type="info" message={d.message} style={{ marginBottom: 12 }} />}
      {sup > 0 && <Alert type="error" showIcon style={{ marginBottom: 12 }} message={`${sup} document(s) below have been replaced by a newer revision. Do not build from them.`} />}
      <Card size="small" title={`Documents (${d.items.length})`} style={{ marginBottom: 12 }}>
        {d.items.map((i) => (
          <div key={i.id} style={{ padding: '8px 0', borderBottom: '1px solid #f0f0f0' }}>
            <div><b>{i.number}</b> rev {i.rev} · {i.status}</div>
            <div>{i.title}</div>
            {i.note && <Alert type="error" style={{ margin: '6px 0' }} message={i.note} />}
            <a href={`${API_BASE}/public/transmittal/${encodeURIComponent(token)}/file/${i.id}`} rel="noopener noreferrer">Download {i.filename || 'file'}</a> <Text type="secondary">{kb(i.size)}</Text>
          </div>
        ))}
      </Card>
      {d.acknowledged_at ? (
        <Result status="success" title="Receipt confirmed" subTitle={`Confirmed by ${d.acknowledged_by} on ${when(d.acknowledged_at)}.`} />
      ) : (
        <Card size="small" title="Confirm you received these documents">
          <Space direction="vertical" style={{ width: '100%' }}>
            <Input placeholder="Your full name" value={name} onChange={(e) => setName(e.target.value)} aria-label="Your full name" />
            <Input.TextArea placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={500} aria-label="Note" />
            {error && <Alert type="error" message={error} />}
            <Button type="primary" block loading={busy} disabled={name.trim().length < 3} onClick={ack}>Confirm receipt</Button>
          </Space>
        </Card>
      )}
      <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 16 }}>This link is personal to you and works until {when(d.expires_at)}.</Paragraph>
    </div>
  );
};

// /rfi/:token: the designer reads the RFI and answers it without an account.
export const RfiAnswerPage = () => {
  useNoIndex();
  const { token } = useParams();
  const [d, setD] = useState(null);
  const [error, setError] = useState(null);
  const [f, setF] = useState({ answer: '', name: '', cost_impact: undefined, time_impact: undefined, needs_revision: false });
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const base = `${API_BASE}/public/rfi/${encodeURIComponent(token)}`;
  useEffect(() => { call(`/public/rfi/${encodeURIComponent(token)}`).then((j) => setD(j.data)).catch((e) => setError(e.message)); }, [token]);
  const send = async () => {
    setBusy(true); setError(null);
    const fd = new FormData();
    Object.entries(f).forEach(([k, v]) => { if (v != null && v !== '') fd.append(k, typeof v === 'boolean' ? String(v) : v); });
    [...files].slice(0, 10).forEach((x) => fd.append('files', x));
    try {
      const r = await fetch(base, { method: 'POST', credentials: 'omit', body: fd });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Something went wrong. Please try again.');
      setD(j.data);
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  if (error && !d) return <div style={wrap}><Result status="warning" title="Link not available" subTitle={error} /></div>;
  if (!d) return <div style={wrap}><Skeleton active /></div>;
  const impacts = Object.entries(d.impacts || {}).map(([k, v]) => ({ value: k, label: v }));
  return (
    <div style={wrap}>
      <Text type="secondary">{d.company} · request for information</Text>
      <Title level={3} style={{ marginTop: 4 }}>{d.number}: {d.subject}</Title>
      <Paragraph>
        {d.discipline}{d.location ? ` · ${d.location}` : ''}{d.required_by ? ` · Answer needed by ${when(d.required_by)}` : ''}
        {d.priority === 'urgent' && <> · <Text type="danger">Urgent: work is waiting</Text></>}
      </Paragraph>
      <Card size="small" title="Question" style={{ marginBottom: 12 }}>
        <Paragraph style={{ whiteSpace: 'pre-wrap' }}>{d.question}</Paragraph>
        {d.proposal && <Paragraph style={{ whiteSpace: 'pre-wrap' }}><b>Contractor&apos;s proposal:</b> {d.proposal}</Paragraph>}
        {d.docs.length > 0 && <Paragraph><b>Drawings:</b> {d.docs.map((x) => `${x.number} (${x.title})`).join(', ')}</Paragraph>}
        {d.files.filter((x) => x.side === 'question').map((x) => <div key={x.id}><a href={`${base}/file/${x.id}`} rel="noopener noreferrer">{x.filename}</a> <Text type="secondary">{kb(x.size)}</Text></div>)}
      </Card>
      {d.status !== 'open' ? (
        <Result status="success" title="Answered" subTitle={d.answered_by_name ? `Answered by ${d.answered_by_name} on ${when(d.answered_at)}.` : 'This RFI is no longer open.'}
          extra={d.answer && <Paragraph style={{ whiteSpace: 'pre-wrap', textAlign: 'left' }}>{d.answer}</Paragraph>} />
      ) : (
        <Card size="small" title="Your answer">
          <Space direction="vertical" style={{ width: '100%' }}>
            <Input.TextArea rows={6} value={f.answer} onChange={(e) => setF({ ...f, answer: e.target.value })} maxLength={6000} placeholder="Your answer" aria-label="Your answer" />
            <Select allowClear placeholder="Cost impact?" value={f.cost_impact} onChange={(v) => setF({ ...f, cost_impact: v })} options={impacts} style={{ width: '100%' }} aria-label="Cost impact" />
            <Select allowClear placeholder="Time impact?" value={f.time_impact} onChange={(v) => setF({ ...f, time_impact: v })} options={impacts} style={{ width: '100%' }} aria-label="Time impact" />
            <Checkbox checked={f.needs_revision} onChange={(e) => setF({ ...f, needs_revision: e.target.checked })}>A drawing will be revised</Checkbox>
            <input type="file" multiple onChange={(e) => setFiles(e.target.files)} aria-label="Attach sketches or marked-up drawings" />
            <Input placeholder="Your full name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} aria-label="Your full name" />
            {error && <Alert type="error" message={error} />}
            <Button type="primary" block loading={busy} disabled={f.answer.trim().length < 3 || f.name.trim().length < 3} onClick={send}>Send answer</Button>
          </Space>
        </Card>
      )}
    </div>
  );
};

// /esg-supplier/:token: a supplier gives its emissions and a few ESG figures for one customer and year (no login).
export const EsgSupplierPage = () => {
  useNoIndex();
  const { token } = useParams();
  const [d, setD] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [f, setF] = useState({ respondent_name: '', respondent_role: '', scope1_t: '', scope2_t: '', allocated_t: '', method: '', verified: false,
    renewable_pct: '', has_target: '', target_text: '', ltifr: '', human_rights_policy: false, notes: '' });
  const set = (k) => (e) => setF({ ...f, [k]: e && e.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e });
  useEffect(() => { call(`/public/esg-supplier/${encodeURIComponent(token)}`).then((j) => setD(j.data)).catch((e) => setError(e.message)); }, [token]);
  const send = async () => {
    setBusy(true); setError(null);
    const body = { ...f };
    ['scope1_t', 'scope2_t', 'allocated_t', 'renewable_pct', 'ltifr'].forEach((k) => { body[k] = body[k] === '' ? null : Number(String(body[k]).replace(',', '.')); });
    if (!body.has_target) delete body.has_target;
    try { await call(`/public/esg-supplier/${encodeURIComponent(token)}`, body); setDone(true); } catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  if (error && !d) return <div style={wrap}><Result status="warning" title="Link not available" subTitle={error} /></div>;
  if (!d) return <div style={wrap}><Skeleton active /></div>;
  if (done || d.status === 'answered') return <div style={wrap}><Result status="success" title="Thank you" subTitle={`Your figures were sent to ${d.customer}.`} /></div>;
  if (d.status === 'expired') return <div style={wrap}><Result status="warning" title="This link has expired" subTitle={`Ask ${d.customer} to send it again.`} /></div>;
  const lab = (t, hint) => <div style={{ marginTop: 10 }}><Text strong>{t}</Text>{hint && <div><Text type="secondary" style={{ fontSize: 12 }}>{hint}</Text></div>}</div>;
  return (
    <div style={wrap} data-testid="esg-supplier-page">
      <Text type="secondary">{d.customer}</Text>
      <Title level={3} style={{ marginTop: 4 }}>Emissions and ESG figures for {d.year}</Title>
      <Paragraph>{d.customer} asks {d.supplier_name} for these figures for its value-chain (Scope 3) report. Give what you have; leave the rest empty. Your answer goes only to {d.customer}.</Paragraph>
      {d.message && <Alert type="info" message={d.message} style={{ marginBottom: 12 }} />}
      <Card size="small" title="Greenhouse gas emissions (t CO2e)">
        {lab('Your Scope 1 emissions', 'Fuel burned and gases released by your own operations')}
        <Input inputMode="decimal" value={f.scope1_t} onChange={set('scope1_t')} aria-label="Scope 1" />
        {lab('Your Scope 2 emissions', 'Electricity and heat you buy')}
        <Input inputMode="decimal" value={f.scope2_t} onChange={set('scope2_t')} aria-label="Scope 2" />
        {lab(`Part of your emissions caused by what you supplied to ${d.customer}`, 'Your Scope 1 + 2 share for their orders')}
        <Input inputMode="decimal" value={f.allocated_t} onChange={set('allocated_t')} aria-label="Allocated to customer" />
        {lab('How you worked out that share', 'For example: by tonnes delivered, by revenue, by machine hours')}
        <Input.TextArea rows={2} maxLength={500} value={f.method} onChange={set('method')} aria-label="Allocation method" />
        <div style={{ marginTop: 10 }}><label><input type="checkbox" checked={f.verified} onChange={set('verified')} /> Our emissions were checked by an independent verifier</label></div>
      </Card>
      <Card size="small" title="Energy, targets and people" style={{ marginTop: 12 }}>
        {lab('Renewable electricity (% of your electricity)')}
        <Input inputMode="decimal" value={f.renewable_pct} onChange={set('renewable_pct')} aria-label="Renewable electricity percent" />
        {lab('Climate target')}
        <select value={f.has_target} onChange={set('has_target')} aria-label="Climate target" style={{ width: '100%', padding: 6, borderRadius: 6, border: '1px solid #d9d9d9' }}>
          <option value="">Choose</option><option value="none">No target</option><option value="set">We set our own target</option><option value="validated">Our target is validated by an outside body</option>
        </select>
        {lab('Target in a few words (optional)')}
        <Input maxLength={300} value={f.target_text} onChange={set('target_text')} aria-label="Target text" />
        {lab('Lost-time injury frequency rate (optional)', 'Lost-time injuries per million hours worked')}
        <Input inputMode="decimal" value={f.ltifr} onChange={set('ltifr')} aria-label="LTIFR" />
        <div style={{ marginTop: 10 }}><label><input type="checkbox" checked={f.human_rights_policy} onChange={set('human_rights_policy')} /> We have a written human rights / modern slavery policy</label></div>
        {lab('Notes (optional)')}
        <Input.TextArea rows={2} maxLength={1000} value={f.notes} onChange={set('notes')} aria-label="Notes" />
      </Card>
      <Card size="small" title="Who is answering" style={{ marginTop: 12 }}>
        <Space direction="vertical" style={{ width: '100%' }}>
          <Input placeholder="Your full name" value={f.respondent_name} onChange={set('respondent_name')} aria-label="Your full name" />
          <Input placeholder="Your job title (optional)" value={f.respondent_role} onChange={set('respondent_role')} aria-label="Your job title" />
          {error && <Alert type="error" message={error} />}
          <Button type="primary" block loading={busy} disabled={f.respondent_name.trim().length < 2} onClick={send}>Send to {d.customer}</Button>
        </Space>
      </Card>
      <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 16 }}>You can answer once. The link works until {when(d.expires_at)}.</Paragraph>
    </div>
  );
};

const ESG_PILLAR = { E: 'Environment', S: 'Social', G: 'Governance' };
const fmtN = (v) => (typeof v === 'number' ? v.toLocaleString(undefined, { maximumFractionDigits: 2 }) : v);
const Fingerprint = ({ ok, hash }) => (ok
  ? <Alert type="success" showIcon message="Figures match the approved version" description={<span style={{ wordBreak: 'break-all', fontSize: 12 }}>Fingerprint (SHA-256): {hash}<br />A SHA-256 fingerprint of the published dataset. Any change to the published figures would change the fingerprint.</span>} />
  : <Alert type="error" showIcon message="These figures do not match the fingerprint of the approved version" description="Ask the company before relying on them." />);
const MetricList = ({ metrics, onPick }) => ['E', 'S', 'G'].map((p) => {
  const rows = (metrics || []).filter((m) => m.pillar === p);
  if (!rows.length) return null;
  return (
    <Card key={p} size="small" title={ESG_PILLAR[p]} style={{ marginTop: 12 }}>
      {rows.map((m) => (
        <div key={m.label} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '6px 0', borderBottom: '1px solid #f0f0f0' }}>
          <span>{onPick ? <a onClick={() => onPick(m.label)} role="button" tabIndex={0}>{m.label}</a> : m.label}<br /><Text type="secondary" style={{ fontSize: 12 }}>{m.code}</Text></span>
          <span style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>{m.measured ? <b>{fmtN(m.value)} <Text type="secondary">{m.unit}</Text></b> : <Text type="secondary">not measured</Text>}</span>
        </div>))}
    </Card>);
});

// /esg-audit/:token: the external auditor reviews a frozen ESG version, opens the records behind a figure, and records items.
export const EsgAuditPage = () => {
  useNoIndex();
  const { token } = useParams();
  const [d, setD] = useState(null);
  const [error, setError] = useState(null);
  const [metric, setMetric] = useState('');
  const [kind, setKind] = useState('question');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback((m) => call(`/public/esg-audit/${encodeURIComponent(token)}${m ? `?metric=${encodeURIComponent(m)}` : ''}`).then((j) => setD(j.data)).catch((e) => setError(e.message)), [token]);
  useEffect(() => { load(); }, [load]);
  const pick = (m) => { setMetric(m); load(m); };
  const send = async () => {
    setBusy(true); setError(null);
    try { await call(`/public/esg-audit/${encodeURIComponent(token)}/findings`, { metric: metric || undefined, kind, text }); setText(''); load(metric); } catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  if (error && !d) return <div style={wrap}><Result status="warning" title="Link not available" subTitle={error} /></div>;
  if (!d) return <div style={wrap}><Skeleton active /></div>;
  const tr = d.trace;
  return (
    <div style={{ ...wrap, maxWidth: 900 }} data-testid="esg-audit-page">
      <Text type="secondary">{d.company} · auditor access for {d.auditor}{d.firm ? ` (${d.firm})` : ''}</Text>
      <div aria-hidden style={{ position: 'fixed', top: '42%', left: 0, right: 0, textAlign: 'center', fontSize: 90, fontWeight: 800, color: d.status === 'published' ? 'rgba(21,128,61,0.06)' : 'rgba(207,19,34,0.07)', transform: 'rotate(-18deg)', pointerEvents: 'none' }}>{d.status === 'published' ? 'PUBLISHED' : 'DRAFT'}</div>
      <Title level={3} style={{ marginTop: 4 }}>ESG figures {d.year}, version {d.version} ({d.status}) <Tag color={d.status === 'published' ? 'green' : 'gold'}>{d.status === 'published' ? 'Published' : 'Draft: not published'}</Tag></Title>
      <Paragraph>{d.approved_by ? `Approved by ${d.approved_by}${d.approved_at ? ` on ${when(d.approved_at)}` : ''}. ` : ''}Click a figure to see the records behind it.</Paragraph>
      <Fingerprint ok={d.fingerprint_ok} hash={d.snapshot_hash} />
      {metric && (
        <Card size="small" title={`Records behind: ${metric}`} style={{ marginTop: 12 }} extra={<a onClick={() => { setMetric(''); load(); }} role="button" tabIndex={0}>Close</a>}>
          {!d.show_records ? <Text type="secondary">The company has not shared the records with this link.</Text> : !tr ? <Text type="secondary">No records are listed for this figure.</Text> : (
            <div style={{ fontSize: 12, overflowX: 'auto' }}>
              {tr.note && <Paragraph type="secondary" style={{ fontSize: 12 }}>{tr.note}</Paragraph>}
              <table style={{ borderCollapse: 'collapse', width: '100%' }}><thead><tr>{(tr.columns || []).map((c) => <th key={c} style={{ textAlign: 'left', padding: '3px 6px', borderBottom: '1px solid #ddd' }}>{c}</th>)}</tr></thead>
                <tbody>{(tr.rows || []).slice(0, 200).map((r, i) => <tr key={i}>{(Array.isArray(r) ? r : Object.values(r)).map((v, k) => <td key={k} style={{ padding: '3px 6px', borderBottom: '1px solid #f5f5f5' }}>{String(v ?? '')}</td>)}</tr>)}</tbody></table>
              <Text type="secondary">{tr.count} record(s){tr.count > 200 ? ', first 200 shown' : ''}</Text>
            </div>)}
        </Card>
      )}
      <MetricList metrics={d.metrics} onPick={pick} />
      <Card size="small" title="Questions, sample requests and findings" style={{ marginTop: 12 }}>
        {(d.findings || []).map((f) => (
          <div key={f.id} style={{ padding: '8px 0', borderBottom: '1px solid #f0f0f0' }}>
            <div><b>{f.kind}</b>{f.metric ? ` · ${f.metric}` : ''} · {when(f.created_at)} · {f.status}</div>
            <div>{f.text}</div>
            {f.answer && <Alert style={{ marginTop: 6 }} type="info" message={`Answer: ${f.answer}`} />}
          </div>))}
        <Space direction="vertical" style={{ width: '100%', marginTop: 10 }}>
          <Radio.Group value={kind} onChange={(e) => setKind(e.target.value)} options={[{ value: 'question', label: 'Question' }, { value: 'sample', label: 'Sample request' }, { value: 'finding', label: 'Finding' }]} />
          {metric && <Text type="secondary">About: {metric}</Text>}
          <Input.TextArea rows={3} value={text} onChange={(e) => setText(e.target.value)} maxLength={4000} aria-label="Your question or finding" />
          {error && <Alert type="error" message={error} />}
          <Button type="primary" loading={busy} disabled={text.trim().length < 5} onClick={send}>Send to {d.company}</Button>
        </Space>
      </Card>
      <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 16 }}>{d.note} This link works until {when(d.expires_at)}.</Paragraph>
    </div>
  );
};

// /esg-report/:token: public page of a published ESG version (figures, materiality, Scope 3), with the fingerprint check.
export const EsgPublicReportPage = () => {
  useNoIndex();
  const { token } = useParams();
  const [d, setD] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => { call(`/public/esg-report/${encodeURIComponent(token)}`).then((j) => setD(j.data)).catch((e) => setError(e.message)); }, [token]);
  if (error && !d) return <div style={wrap}><Result status="warning" title="Page not available" subTitle={error} /></div>;
  if (!d) return <div style={wrap}><Skeleton active /></div>;
  const mats = (d.materiality?.topics || []).filter((t) => t.material);
  return (
    <div style={{ ...wrap, maxWidth: 900 }} data-testid="esg-public-report">
      <Text type="secondary">{d.company}</Text>
      <Title level={2} style={{ marginTop: 4 }}>ESG performance {d.year}</Title>
      {d.intro && <Paragraph>{d.intro}</Paragraph>}
      <Paragraph type="secondary">Version {d.version}{d.approved_by ? `, approved by ${d.approved_by}` : ''}{d.published_at ? `, published ${when(d.published_at)}` : ''}. Data completeness: {d.completeness_pct}% ({d.measured} of {d.total} figures measured).</Paragraph>
      <Fingerprint ok={d.fingerprint_ok} hash={d.snapshot_hash} />
      <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 6 }}>Only published (approved and locked) figures can be shared on this page.</Paragraph>
      {mats.length > 0 && <Card size="small" title="Material topics (double materiality)" style={{ marginTop: 12 }}>
        {mats.map((t) => <div key={t.topic} style={{ padding: '3px 0' }}><b>{t.topic}</b> {t.name} <Text type="secondary">(impact {t.impact ?? '-'}, financial {t.financial ?? '-'})</Text></div>)}</Card>}
      <MetricList metrics={d.metrics} />
      {(d.scope3 || []).length > 0 && <Card size="small" title="Scope 3 by category (t CO2e)" style={{ marginTop: 12 }}>
        {d.scope3.map((c) => <div key={c.category} style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0' }}><span>{c.category ? `${c.category}. ` : ''}{c.name}</span><b>{fmtN(c.t)}</b></div>)}</Card>}
      <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 16 }}>{d.note}</Paragraph>
    </div>
  );
};
