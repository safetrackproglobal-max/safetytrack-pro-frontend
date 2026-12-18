// Public phone pages for construction workers (no login): /induction/:token (site induction with quiz and signature)
// and /swms/:token (read and sign a SWMS). Language picker uses the shared translation engine.
import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Alert, AutoComplete, Button, Card, Checkbox, DatePicker, Input, Radio, Result, Select, Skeleton, Space, Typography } from 'antd';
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
