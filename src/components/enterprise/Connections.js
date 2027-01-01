// Settings > Connections (company administrators): chat channels, lists from HR / ERP / maintenance systems, work orders, badge readers.
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, AutoComplete, Button, Card, Checkbox, Col, Collapse, Drawer, Empty, Input, Popconfirm, Radio, Row, Select, Space, Spin, Switch, Table, Tag, Typography, message } from 'antd';
import { CopyOutlined, IdcardOutlined, MessageOutlined, PlusOutlined, TeamOutlined, ToolOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import './Connections.css';

const { Text, Paragraph } = Typography;
const BASE = '/enterprise/connections';
const errOf = (e, d) => (e && e.response && e.response.data && e.response.data.error) || d;
const copy = (v) => { if (navigator.clipboard) navigator.clipboard.writeText(v); message.success('Copied'); };
const when = (v) => (v ? new Date(v).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '');
const EVERY = { 1: 'Every hour', 6: 'Every 6 hours', 12: 'Every 12 hours', 24: 'Once a day', 168: 'Once a week' };
const LIST = { people: 'People', training: 'Training records', equipment: 'Equipment', contractors: 'Contractors', sites: 'Sites' };
const COL = {
  name: 'Name', email: 'E-mail', position: 'Job title', department: 'Department', employee_id: 'Staff ID', phone: 'Phone', site: 'Home site', kind: 'Type of site', parent: 'Sits under', code: 'Code', aliases: 'Other names',
  address: 'Address', lat: 'Latitude', lon: 'Longitude', category: 'Type', make: 'Make', model: 'Model', serial_no: 'Serial number', location: 'Location', ownership: 'Owned or hired', supplier: 'Supplier',
  inspect_every_days: 'Inspect every (days)', cert_name: 'Certificate', cert_due: 'Certificate due', trade: 'Trade', contact_name: 'Contact person', contact_email: 'Contact e-mail', contact_phone: 'Contact phone', notes: 'Notes',
  course: 'Course or certificate', number: 'Certificate number', provider: 'Given by', issued_on: 'Date passed', expires_on: 'Valid until',
};
const BADGE = { badge: 'Badge number', name: 'Name', employee_id: 'Staff ID', company: 'Company', direction: 'In or out', time: 'Time', id: 'Event number' };
const TYPES = [
  { kind: 'chat', icon: <MessageOutlined />, title: 'Chat channel', names: 'Slack, Microsoft Teams, Google Chat', text: 'Safety warnings reach the team in the channel they already watch.' },
  { kind: 'pull', icon: <TeamOutlined />, title: 'HR and ERP', names: 'SAP, Oracle, Microsoft Dynamics, others', text: 'People, training, suppliers and equipment come in on a schedule. No typing twice.', ent: true },
  { kind: 'work', icon: <ToolOutlined />, title: 'Maintenance (CMMS)', names: 'Any system that accepts work orders', text: 'Corrective actions and broken equipment become work orders there.', ent: true },
  { kind: 'badge', icon: <IdcardOutlined />, title: 'Badge readers', names: 'Turnstiles, doors and gates', text: 'Entries and exits count as site sign-ins, so the roll call is right.', ent: true },
];
const Field = ({ label, hint, children }) => (
  <div className="cx-field"><div className="cx-label">{label}</div>{children}{hint ? <div className="cx-hint">{hint}</div> : null}</div>
);

// one sentence about the last run
export const resultText = (c) => {
  const r = c.result;
  if (c.kind === 'chat' || c.kind === 'work') {
    const n = c.counts || {}; const s = (n.sent || 0) + (n.done || 0);
    return [`${s} sent`, n.pending ? `${n.pending} waiting` : '', n.failed ? `${n.failed} not sent` : ''].filter(Boolean).join(', ');
  }
  if (!r) return c.kind === 'badge' ? 'No event has come in yet' : 'Not read yet';
  if (c.kind === 'badge') return `Last message: ${r.in} in, ${r.out} out${r.skipped ? `, ${r.skipped} not used` : ''}`;
  return [`${r.found} found`, `${r.added} added`, `${r.updated} updated`, r.left ? `${r.left} switched off` : '', r.skipped ? `${r.skipped} with a problem` : ''].filter(Boolean).join(', ');
};
const STATE = { ok: ['green', 'Working'], new: ['blue', 'Waiting for the first item'], problem: ['orange', 'Has a problem'], off: ['default', 'Off'] };

function SignIn({ f, set, meta, old }) {
  const a = f.auth || 'none';
  const keep = old && old.secret_set ? 'Leave empty to keep the one we have' : '';
  return (<>
    <Field label="How do we sign in there?"><Select style={{ width: '100%' }} value={a} aria-label="How to sign in" onChange={(v) => set({ auth: v })} options={Object.entries(meta.auths).map(([value, label]) => ({ value, label }))} /></Field>
    {(a === 'basic' || a === 'oauth2') && <Field label={a === 'basic' ? 'User name' : 'Client ID'}><Input value={f.username} aria-label={a === 'basic' ? 'User name' : 'Client ID'} autoComplete="off" onChange={(e) => set({ username: e.target.value })} /></Field>}
    {a === 'header' && <Field label="Name of the header"><Input value={f.header} placeholder="X-API-Key" aria-label="Name of the header" onChange={(e) => set({ header: e.target.value })} /></Field>}
    {a !== 'none' && <Field label={{ basic: 'Password', oauth2: 'Client secret', bearer: 'Token', header: 'Key' }[a]} hint={`Kept encrypted. Nobody can read it back, and it is only ever sent to the ${a === 'oauth2' ? 'sign-in address below' : 'address above'}.`}>
      <Input.Password value={f.secret} placeholder={keep} autoComplete="new-password" aria-label="Password, key or token" onChange={(e) => set({ secret: e.target.value })} /></Field>}
    {a === 'oauth2' && <><Field label="Sign-in address (token URL)"><Input value={f.token_url} placeholder="https://" aria-label="Sign-in address" onChange={(e) => set({ token_url: e.target.value })} /></Field>
      <Field label="Scope (optional)"><Input value={f.scope} aria-label="Scope" onChange={(e) => set({ scope: e.target.value })} /></Field></>}
  </>);
}

function ChatForm({ f, set, meta, old }) {
  const p = meta.chat[f.provider] || {};
  return (<>
    <Field label="Which chat do you use?"><Radio.Group value={f.provider} onChange={(e) => set({ provider: e.target.value })} optionType="button" options={Object.entries(meta.chat).map(([value, v]) => ({ value, label: v.label }))} /></Field>
    <Field label={`Address of the ${p.label || ''} channel`} hint={p.help}><Input.Password value={f.secret} placeholder={old ? 'Leave empty to keep the one we have' : 'https://'} autoComplete="off" aria-label="Address of the channel" onChange={(e) => set({ secret: e.target.value })} /></Field>
    <Field label="Which notices?"><Checkbox.Group className="cx-checks" value={f.topics} onChange={(v) => set({ topics: v })} options={Object.entries(meta.topics).map(([value, label]) => ({ value, label }))} /></Field>
    <Field label="How many?"><Radio.Group value={f.level} onChange={(e) => set({ level: e.target.value })}><Space direction="vertical"><Radio value="critical">Only urgent ones (stop work, danger near)</Radio><Radio value="high">Urgent and important ones</Radio></Space></Radio.Group></Field>
    <Alert type="info" showIcon message="Private matters stay in SafeTrack" description="Everyone in the channel can read these messages. Notices that speak about a person's health go out without the details. Reports from the anonymous voice line are never sent." />
  </>);
}

function PullForm({ f, set, meta, old }) {
  const [busy, setBusy] = useState(false); const [look, setLook] = useState(null); const [bad, setBad] = useState('');
  const pick = (key) => { const p = meta.presets.find((x) => x.key === key); setLook(null); set({ preset: key, list: p.kind, auth: p.auth, url: p.url, token_url: p.token_url || '', scope: p.scope || '', items_path: p.items_path, ext_path: p.ext_path, mapping: p.mapping, left_path: p.left_path || '', left_values: p.left_values || '', note: p.note, name: f.name || p.label }); };
  const groups = [...new Set(meta.presets.map((p) => p.system))].map((s) => ({ label: s, options: meta.presets.filter((p) => p.system === s).map((p) => ({ value: p.key, label: p.label })) }));
  const tryIt = async () => {
    setBusy(true); setBad('');
    try { const r = await api.post(`${BASE}/try`, { ...f, kind: 'pull', id: old && old.id }); setLook(r.data); set({ mapping: { ...(f.mapping || {}), ...r.data.mapping } }); } catch (e) { setLook(null); setBad(errOf(e, 'The address could not be read.')); }
    setBusy(false);
  };
  const list = meta.lists[f.list] || { columns: [], required: [] };
  const opts = Object.entries((look && look.fields) || {}).map(([k, v]) => ({ value: k, label: <span>{k} <Text type="secondary">{v ? `e.g. ${v}` : ''}</Text></span> }));
  const pathInput = (k, label) => <AutoComplete style={{ width: '100%' }} value={f[k]} options={opts} aria-label={label} filterOption={(q, o) => o.value.toLowerCase().includes(q.toLowerCase())} onChange={(v) => set({ [k]: v })} />;
  return (<>
    <div className="cx-step">1. Where is the list?</div>
    {!old && <Field label="Start from"><Select style={{ width: '100%' }} placeholder="Choose your system" value={f.preset} onChange={pick} options={groups} aria-label="Choose your system" /></Field>}
    {f.list && <>
      {f.note ? <Alert type="info" showIcon style={{ marginBottom: 12 }} message={f.note} /> : null}
      <Field label="What does it hold?"><Radio.Group value={f.list} disabled={!!old} onChange={(e) => { setLook(null); set({ list: e.target.value, mapping: {} }); }} optionType="button" options={Object.entries(LIST).map(([value, label]) => ({ value, label }))} /></Field>
      <Field label="Address of the list" hint="Ask your IT team. Replace the parts that start with YOUR-. The answer can be JSON or CSV."><Input.TextArea autoSize value={f.url} placeholder="https://" aria-label="Address of the list" onChange={(e) => set({ url: e.target.value })} /></Field>
      <SignIn f={f} set={set} meta={meta} old={old} />
      <div className="cx-step">2. Look at it</div>
      <Button type="primary" ghost loading={busy} onClick={tryIt} disabled={!String(f.url || '').startsWith('https://')}>Read a sample</Button> <Text type="secondary">Nothing is saved yet.</Text>
      {bad && <Alert style={{ marginTop: 8 }} type="error" showIcon message={bad} />}
      {look && <Alert style={{ marginTop: 8 }} type={look.found ? 'success' : 'warning'} showIcon message={look.found ? `It works: ${look.found} records${look.more ? ' on the first page, and there are more' : ''}.` : 'The address works, but the list is empty.'}
        description={look.not_found && look.not_found.length ? `Your system has other names for: ${look.not_found.map((x) => COL[x] || x).join(', ')}. Choose them below.` : null} />}
      <div className="cx-step">3. Which field is which?</div>
      <Row gutter={[12, 8]}>{list.columns.map((c) => <Col xs={24} sm={12} key={c}><Field label={`${COL[c] || c}${list.required.includes(c) ? ' *' : ''}`}>
        <AutoComplete style={{ width: '100%' }} allowClear value={(f.mapping || {})[c]} options={opts} placeholder={look ? 'Choose a field' : 'Read a sample first'} aria-label={`Field for ${COL[c] || c}`}
          filterOption={(q, o) => o.value.toLowerCase().includes(q.toLowerCase())} onChange={(v) => set({ mapping: { ...(f.mapping || {}), [c]: v || '' } })} /></Field></Col>)}</Row>
      {look && look.sample && look.sample.length > 0 && <Table size="small" pagination={false} scroll={{ x: 'max-content' }} rowKey={(_, i) => i} dataSource={look.sample} title={() => 'How the first records look'}
        columns={Object.keys(look.sample[0]).map((k) => ({ title: COL[k] || k, dataIndex: k }))} />}
      <div className="cx-step">4. When, and for whom?</div>
      <Field label="Read it"><Select style={{ width: 220 }} value={f.every} onChange={(v) => set({ every: v })} aria-label="How often" options={meta.every.map((v) => ({ value: v, label: EVERY[v] }))} /></Field>
      {f.list === 'people' && <>
        <Checkbox checked={!!f.send_welcome} onChange={(e) => set({ send_welcome: e.target.checked })}>Send each new person a welcome e-mail with a first password</Checkbox>
        <div style={{ marginTop: 8 }}><Checkbox checked={!!f.switch_off} onChange={(e) => set({ switch_off: e.target.checked })}>Switch off the access of people who left</Checkbox></div>
        {f.switch_off && <Row gutter={12} style={{ marginTop: 8 }}><Col xs={24} sm={12}><Field label="Field that shows it">{pathInput('left_path', 'Field that shows a person left')}</Field></Col>
          <Col xs={24} sm={12}><Field label="Values that mean: left" hint="Separate with commas"><Input value={f.left_values} placeholder="Inactive, Terminated" aria-label="Values that mean a person left" onChange={(e) => set({ left_values: e.target.value })} /></Field></Col></Row>}
        <div className="cx-hint" style={{ margin: '8px 0' }}>Administrators are never switched off. If many people would lose access at once, nobody is, and you are told. New people get normal access; you give roles yourself.</div>
      </>}
      <Collapse ghost items={[{ key: 'more', label: 'More settings', children: <>
        <Field label="Where the list is in the answer" hint="Leave empty to find it by itself"><Input value={f.items_path} placeholder="value" aria-label="Where the list is" onChange={(e) => set({ items_path: e.target.value })} /></Field>
        <Field label="Field with the fixed number of each record">{pathInput('ext_path', 'Field with the fixed number')}</Field>
        <Field label="Only records where this field">{pathInput('only_path', 'Filter field')}</Field>
        <Field label="has one of these values"><Input value={f.only_values} aria-label="Filter values" onChange={(e) => set({ only_values: e.target.value })} /></Field></> }]} />
    </>}
  </>);
}

function WorkForm({ f, set, meta, old }) {
  const rows = f.bodyRows || [];
  const change = (i, k, v) => set({ bodyRows: rows.map((r, n) => (n === i ? { ...r, [k]: v } : r)) });
  return (<>
    <Field label="Address that makes a work order" hint="Ask the maker of your maintenance system for the address of its work order API."><Input value={f.url} placeholder="https://" aria-label="Address that makes a work order" onChange={(e) => set({ url: e.target.value })} /></Field>
    <SignIn f={f} set={set} meta={meta} old={old} />
    <Field label="What becomes a work order?"><Checkbox.Group className="cx-checks" value={f.what} onChange={(v) => set({ what: v })} options={[{ value: 'actions', label: 'New corrective actions' }, { value: 'equipment', label: 'Equipment taken out of service' }]} /></Field>
    {(f.what || []).includes('actions') && <Field label="Actions from this priority up"><Radio.Group optionType="button" value={f.min_priority} onChange={(e) => set({ min_priority: e.target.value })} options={['low', 'medium', 'high', 'critical'].map((v) => ({ value: v, label: { low: 'All', medium: 'Medium', high: 'High', critical: 'Critical' }[v] }))} /></Field>}
    <Field label="What we send" hint={<>Left: the name in your system. Right: text with our fields: {Object.keys(meta.wo_fields).map((k) => <code key={k}>{`{${k}}`} </code>)}</>}>
      {rows.map((r, i) => <div className="cx-pair" key={i}><Input value={r.k} aria-label={`Their field ${i + 1}`} onChange={(e) => change(i, 'k', e.target.value)} /><Input value={r.v} aria-label={`Our text ${i + 1}`} onChange={(e) => change(i, 'v', e.target.value)} />
        <Button type="text" aria-label={`Remove line ${i + 1}`} onClick={() => set({ bodyRows: rows.filter((_, n) => n !== i) })}>✕</Button></div>)}
      <Button size="small" icon={<PlusOutlined />} onClick={() => set({ bodyRows: [...rows, { k: '', v: '' }] })}>Add a line</Button></Field>
    <div className="cx-step">Know when it is done (optional)</div>
    <Field label="Field with the work order number in the answer"><Input value={f.id_path} placeholder="id" aria-label="Field with the number" onChange={(e) => set({ id_path: e.target.value })} /></Field>
    <Field label="Address that shows one work order" hint="Write {id} where the number goes"><Input value={f.status_url} placeholder="https://…/workorders/{id}" aria-label="Address that shows one work order" onChange={(e) => set({ status_url: e.target.value })} /></Field>
    <Row gutter={12}><Col xs={24} sm={12}><Field label="Field with the state"><Input value={f.status_path} placeholder="status" aria-label="Field with the state" onChange={(e) => set({ status_path: e.target.value })} /></Field></Col>
      <Col xs={24} sm={12}><Field label="Values that mean: done"><Input value={f.done_values} placeholder="done, closed, completed" aria-label="Values that mean done" onChange={(e) => set({ done_values: e.target.value })} /></Field></Col></Row>
    <Alert type="info" showIcon message="A person always checks the fix" description="When the work order is done there, we ask the person in charge to look at the fix. The action closes only when they say so. Only problems from now on are sent, not old ones." />
  </>);
}

function BadgeForm({ f, set, meta, old }) {
  if (!meta.gates.length) return <Alert type="warning" showIcon message="Make a gate first" description={<>Badge events need a gate to belong to. <Link to="/site-sign-in">Open Site sign-in</Link> and add one, for example Main gate.</>} />;
  return (<>
    <Field label="Which gate are these readers at?" hint="Add one connection for each gate."><Select style={{ width: '100%' }} value={f.point_id} placeholder="Choose the gate" aria-label="Gate" onChange={(v) => set({ point_id: v })} options={meta.gates.map((g) => ({ value: g.id, label: g.site ? `${g.name} (${g.site})` : g.name }))} /></Field>
    <Field label="How do the events come?"><Radio.Group value={f.mode} disabled={!!old} onChange={(e) => set({ mode: e.target.value })}><Space direction="vertical"><Radio value="push">The badge system sends them to us (best, at once)</Radio><Radio value="pull">We read them every 5 minutes</Radio></Space></Radio.Group></Field>
    {f.mode === 'pull' ? <><Field label="Address of the event list" hint="Write {since} where the start time goes"><Input value={f.url} placeholder="https://…/events?from={since}" aria-label="Address of the event list" onChange={(e) => set({ url: e.target.value })} /></Field><SignIn f={f} set={set} meta={meta} old={old} /></>
      : !old && <Alert style={{ marginBottom: 12 }} type="info" showIcon message="You get an address after you save. Give it to the people who look after your badge system." />}
    <Field label="Time zone of the readers" hint="Only needed when their times have no zone"><Input value={f.tz} aria-label="Time zone" onChange={(e) => set({ tz: e.target.value })} /></Field>
    <Checkbox checked={!!f.toggle} onChange={(e) => set({ toggle: e.target.checked })}>The readers do not say in or out: first scan is in, next scan is out</Checkbox>
    <Collapse ghost items={[{ key: 'm', label: 'Names of the fields (only if yours are different)', children: <>
      {meta.badge_fields.map((k) => <Field key={k} label={BADGE[k] || k}><Input value={(f.mapping || {})[k]} placeholder="found by itself" aria-label={`Field for ${BADGE[k] || k}`} onChange={(e) => set({ mapping: { ...(f.mapping || {}), [k]: e.target.value } })} /></Field>)}
      <Field label="Values that mean: in"><Input value={f.in_values} placeholder="in, entry, enter" aria-label="Values that mean in" onChange={(e) => set({ in_values: e.target.value })} /></Field>
      <Field label="Values that mean: out"><Input value={f.out_values} placeholder="out, exit, leave" aria-label="Values that mean out" onChange={(e) => set({ out_values: e.target.value })} /></Field></> }]} />
  </>);
}

const toRows = (b) => Object.entries(b || {}).map(([k, v]) => ({ k, v }));
const fresh = (kind, meta) => ({
  chat: { provider: 'teams', topics: Object.keys(meta.topics), level: 'high' },
  pull: { every: 24, auth: 'bearer', mapping: {} },
  work: { what: ['actions', 'equipment'], min_priority: 'high', auth: 'bearer', bodyRows: toRows(meta.wo_body) },
  badge: { mode: 'push', auth: 'bearer', tz: Intl.DateTimeFormat().resolvedOptions().timeZone || '', mapping: {}, point_id: meta.gates.length === 1 ? meta.gates[0].id : undefined },
}[kind]);

export default function Connections() {
  const [meta, setMeta] = useState(null); const [bad, setBad] = useState('');
  const [form, setForm] = useState(null);                       // {kind, old, f}
  const [busy, setBusy] = useState(''); const [formBad, setFormBad] = useState(''); const [address, setAddress] = useState(null); const [log, setLog] = useState(null);
  const load = useCallback(async () => { try { const r = await api.get(BASE); setMeta(r.data); setBad(''); } catch (e) { setBad(errOf(e, 'The connections could not be loaded. Try again.')); } }, []);
  useEffect(() => { load(); }, [load]);
  const set = (x) => setForm((o) => ({ ...o, f: { ...o.f, ...x } }));
  const openNew = (kind) => { setFormBad(''); setForm({ kind, old: null, f: fresh(kind, meta) }); };
  const edit = (c) => { setFormBad(''); setForm({ kind: c.kind, old: c, f: { ...c.config, name: c.name, bodyRows: toRows(c.config.body), mode: c.config.url ? 'pull' : 'push' } }); };
  const save = async () => {
    const { kind, old, f } = form; const b = { ...f, kind }; setBusy('save'); setFormBad('');
    if (kind === 'work') b.body = Object.fromEntries((f.bodyRows || []).filter((r) => r.k && r.v).map((r) => [r.k, r.v]));
    if (kind === 'badge' && f.mode === 'push') { delete b.url; delete b.auth; }
    delete b.bodyRows; delete b.note; delete b.mode;
    try {
      const r = old ? await api.put(`${BASE}/${old.id}`, b) : await api.post(BASE, b);
      if (r.data.address) setAddress(r.data.address);
      setForm(null); message.success(old ? 'Saved' : 'Connected'); load(); if (kind === 'pull') setTimeout(load, 6000);
    } catch (e) { setFormBad(errOf(e, 'It could not be saved.')); }
    setBusy('');
  };
  const act = async (c, what) => {
    setBusy(`${what}${c.id}`);
    try {
      const r = await api.post(`${BASE}/${c.id}/${what}`);
      if (what === 'test') message.success(c.kind === 'chat' ? 'Sent. Look in the channel.' : `Sent${r.data.remote_id ? ` as number ${r.data.remote_id}` : ''}. Delete it in the other system.`);
      else if (what === 'run') { message.success('Reading now. This takes a moment.'); setTimeout(load, 5000); } else setAddress(r.data.address);
      load();
    } catch (e) { message.error(errOf(e, 'That did not work.')); load(); }
    setBusy('');
  };
  const toggle = async (c, v) => { try { await api.put(`${BASE}/${c.id}`, { active: v }); load(); } catch (e) { message.error(errOf(e, 'Could not change it.')); } };
  const del = async (c) => { try { await api.delete(`${BASE}/${c.id}`); load(); } catch (e) { message.error(errOf(e, 'Could not remove it.')); } };
  const openLog = async (c) => { setLog({ c, rows: null }); if (c.kind === 'chat' || c.kind === 'work') { try { const r = await api.get(`${BASE}/${c.id}/items`); setLog({ c, rows: r.data.data }); } catch (e) { setLog(null); message.error(errOf(e, 'Could not load it.')); } } };
  const again = async (i) => { try { await api.post(`${BASE}/${log.c.id}/items`, { id: i.id }); message.success('It is sent again'); openLog(log.c); } catch (e) { message.error(errOf(e, 'Could not send it again.')); } };
  if (bad) return <Alert type="error" showIcon message={bad} action={<Button onClick={load}>Try again</Button>} />;
  if (!meta) return <Spin />;
  const t = form && TYPES.find((x) => x.kind === form.kind); const props = form && { f: form.f, set, meta, old: form.old };
  return (
    <div className="cx" data-testid="connections">
      <Paragraph type="secondary">Connect SafeTrack to the systems you already use. Everything here works by itself once it is set up, and you are told when something stops.</Paragraph>
      {address && <Alert className="cx-gap" type="success" showIcon message="Address for your badge system (shown once)" description={<><Paragraph>Each entry or exit is sent here as JSON with POST. Keep it private: whoever has it can report entries.</Paragraph>
        <Text code style={{ wordBreak: 'break-all' }}>{address}</Text><div style={{ marginTop: 8 }}><Button size="small" icon={<CopyOutlined />} onClick={() => copy(address)}>Copy</Button> <Button size="small" onClick={() => setAddress(null)}>I have copied it</Button></div>
        <pre className="cx-pre">{'{"badge": "10442", "name": "Kojo Mensah", "direction": "in", "time": "2027-01-04T06:55:00Z"}'}</pre></>} />}
      <Row gutter={[12, 12]} className="cx-gap">
        {TYPES.map((x) => <Col xs={24} sm={12} xl={6} key={x.kind}><button type="button" className={`cx-tile cx-${x.kind}`} onClick={() => openNew(x.kind)} disabled={x.ent && !meta.enterprise}>
          <span className="cx-icon" aria-hidden="true">{x.icon}</span><b>{x.title}</b><span className="cx-names">{x.names}</span><span>{x.text}</span><span className="cx-go">{x.ent && !meta.enterprise ? 'Part of the Enterprise plan' : '+ Connect'}</span></button></Col>)}
      </Row>
      {!meta.data.length && <Empty description="Nothing is connected yet. Choose one above." />}
      {meta.data.map((c) => { const [color, label] = STATE[c.state] || STATE.new; const r = c.result; const x = TYPES.find((y) => y.kind === c.kind); return (
        <Card key={c.id} size="small" className="cx-gap" title={<Space wrap><span aria-hidden="true">{x.icon}</span>{c.name}<Tag color={color}>{label}</Tag></Space>} extra={<Switch checked={c.active} onChange={(v) => toggle(c, v)} aria-label={`${c.name}: on or off`} />}>
          <div>{x.title}{c.kind === 'chat' ? `: ${(meta.chat[c.config.provider] || {}).label}` : c.kind === 'pull' ? `: ${LIST[c.config.list]}, ${String(EVERY[c.config.every] || '').toLowerCase()}` : ''}. {resultText(c)}.</div>
          {c.last_ok_at && <div><Text type="secondary">Last time it worked: {when(c.last_ok_at)}</Text></div>}
          {c.problem && <Alert style={{ marginTop: 8 }} type={c.active ? 'warning' : 'error'} showIcon message={c.problem} description={c.active ? 'We keep trying.' : 'It was switched off after many tries. Fix it, then switch it on again.'} />}
          {r && r.brake && <Alert style={{ marginTop: 8 }} type="error" showIcon message={r.brake} />}
          {r && r.more && c.kind === 'pull' && <Alert style={{ marginTop: 8 }} type="warning" showIcon message="The list is longer than 2,000 records. Only the first 2,000 are read. Add a filter to the address." />}
          {r && r.problems && r.problems.length > 0 && <Collapse ghost size="small" items={[{ key: 'p', label: `${r.skipped} not used: see why`, children: <ul className="cx-list">{r.problems.map((p, i) => <li key={i}><b>{p.who}</b>: {p.why}</li>)}</ul> }]} />}
          <Space wrap style={{ marginTop: 10 }}>
            {(c.kind === 'chat' || c.kind === 'work') && <Button size="small" loading={busy === `test${c.id}`} onClick={() => act(c, 'test')}>Send a test</Button>}
            {c.active && (c.kind === 'pull' || (c.kind === 'badge' && c.config.url)) && <Button size="small" loading={busy === `run${c.id}`} onClick={() => act(c, 'run')}>Read now</Button>}
            {(c.kind === 'chat' || c.kind === 'work') && <Button size="small" onClick={() => openLog(c)}>What was sent</Button>}
            {c.kind === 'badge' && !c.config.url && <Popconfirm title="The old address stops at once." okText="Make a new one" onConfirm={() => act(c, 'address')}><Button size="small">New address</Button></Popconfirm>}
            <Button size="small" onClick={() => edit(c)}>Change</Button>
            <Popconfirm title="Remove this connection? What came in through it stays." okText="Remove" onConfirm={() => del(c)}><Button size="small" danger>Remove</Button></Popconfirm>
          </Space>
        </Card>); })}
      <Paragraph type="secondary" className="cx-foot">The ready-made settings use the standard names that SAP, Oracle and Microsoft publish. Your own system can differ, so always read a sample first. SafeTrack is not made or approved by these companies. For your own programs, use <Link to="/settings/api">API and webhooks</Link>.</Paragraph>
      <Drawer open={!!form} onClose={() => setForm(null)} width={Math.min(720, window.innerWidth)} title={form ? `${form.old ? 'Change' : 'Connect'}: ${t.title}` : ''} destroyOnClose
        footer={<div><div aria-live="polite">{formBad && <Alert style={{ marginBottom: 8 }} type="error" showIcon message={formBad} />}</div><Space><Button type="primary" loading={busy === 'save'} onClick={save}>{form && form.old ? 'Save' : 'Connect'}</Button><Button onClick={() => setForm(null)}>Cancel</Button></Space></div>}>
        {form && <><Field label="Name"><Input value={form.f.name} maxLength={120} placeholder={{ chat: 'HSE team channel', pull: 'HR list', work: 'Maintenance', badge: 'Main gate turnstile' }[form.kind]} aria-label="Name" onChange={(e) => set({ name: e.target.value })} /></Field>
          {form.kind === 'chat' && <ChatForm {...props} />}{form.kind === 'pull' && <PullForm {...props} />}{form.kind === 'work' && <WorkForm {...props} />}{form.kind === 'badge' && <BadgeForm {...props} />}</>}
      </Drawer>
      <Drawer open={!!log} onClose={() => setLog(null)} width={Math.min(720, window.innerWidth)} title={log ? `What was sent: ${log.c.name}` : ''}>
        {log && !log.rows && <Spin />}
        {log && log.rows && !log.rows.length && <Empty description="Nothing was sent yet." />}
        {log && log.rows && log.rows.map((i) => <div className="cx-item" key={i.id}><div><b>{i.title}</b> <Tag color={{ sent: 'green', done: 'green', failed: 'red' }[i.state] || 'orange'}>{{ sent: 'Sent', done: 'Done there', failed: 'Not sent', pending: 'Waiting', sending: 'Being sent' }[i.state] || i.state}</Tag></div>
          <Text type="secondary">{when(i.at)}{i.remote_id ? ` · number ${i.remote_id}` : ''}{i.remote_state ? ` · ${i.remote_state}` : ''}</Text>{i.error && <div><Text type="danger">{i.error}</Text></div>}
          {i.state === 'failed' && <Button size="small" onClick={() => again(i)}>Send again</Button>}</div>)}
      </Drawer>
    </div>
  );
}

// The work order of a corrective action or of a machine in the other system. Shows nothing when there is none.
export function WorkOrderLine({ capa, equipment }) {
  const [rows, setRows] = useState([]);
  useEffect(() => { let on = true; api.get('/connections/work-order', { params: capa ? { capa } : { equipment } }).then((r) => { if (on) setRows(r.data.data || []); }).catch(() => {}); return () => { on = false; }; }, [capa, equipment]);
  if (!rows.length) return null;
  return <div className="cx-wo" data-testid="work-order">{rows.slice(0, 3).map((r, i) => <div key={i}>Work order in {r.system}: <b>{r.number || 'no number yet'}</b> <Tag color={r.done ? 'green' : 'blue'}>{r.state}</Tag></div>)}</div>;
}
