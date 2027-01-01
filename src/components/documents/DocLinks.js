// Document control > Integrations: SharePoint, OneDrive, Google Drive, Dropbox, mailboxes, signatures, customer systems and the reporting feed.
// The fields and the steps come from the server (doc_links.py), so a new provider needs no change here.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Button, Drawer, Empty, Input, Popconfirm, Radio, Select, Space, Spin, Switch, Tag, Typography, message } from 'antd';
import { CopyOutlined, PlusOutlined, SendOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import './DocLinks.css';

const { Text, Paragraph } = Typography;
const BASE = '/dm-documents/links';
const errOf = (e, d) => (e && e.response && e.response.data && e.response.data.error) || d;
const copy = (v) => { if (navigator.clipboard) navigator.clipboard.writeText(v); message.success('Copied'); };
const when = (v) => (v ? new Date(v).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '');
const wide = (n) => Math.min(n, window.innerWidth);
export const FEEDS = { power_bi: 'Power BI', tableau: 'Tableau', excel: 'Excel' };
export const LINK_STATE = { ok: ['green', 'Working'], new: ['blue', 'Starting'], problem: ['orange', 'Needs attention'], off: ['default', 'Off'] };
const ITEM = { ok: ['green', 'Done'], waiting: ['blue', 'Waiting for signatures'], signed: ['green', 'Signed'], declined: ['red', 'Declined'], cancelled: ['default', 'Cancelled'], skipped: ['default', 'Not taken'] };
const KIND = { in: 'Came in', out: 'Sent', sign: 'For signature', rec: 'Put on a record' };
const wayText = (w, label, kind) => (kind === 'crm' ? { pick: 'Only the documents I choose', out: 'Every approved document, by itself' }
  : { in: `From ${label} to SafeTrack`, out: `Approved documents from SafeTrack to ${label}`, both: 'Both ways' })[w];
const Field = ({ label, hint, children }) => <div className="dl-field"><div className="dl-label">{label}</div>{children}{hint ? <div className="dl-hint">{hint}</div> : null}</div>;

export function useDocLinks() {
  const [meta, setMeta] = useState(null);
  const load = useCallback(async () => { try { const r = await api.get(BASE); if (!r.data || !Array.isArray(r.data.data) || !r.data.providers) throw new Error('unexpected answer'); setMeta(r.data); return r.data; } catch (e) { setMeta((m) => m || { data: [], providers: {}, failed: errOf(e, 'The connections could not be loaded.') }); return null; } }, []);
  useEffect(() => { load(); }, [load]);
  return [meta, load];
}

// one line about what a connection did
const done = (c) => {
  const n = c.counts || {};
  if (c.type === 'sign') return `${n.sign || 0} sent for signature`;
  return [c.type !== 'crm' && c.config && c.config.way !== 'out' ? `${n.in || 0} came in` : '', c.config && ['out', 'both'].includes(c.config.way) ? `${n.out || 0} sent` : ''].filter(Boolean).join(', ') || 'Ready';
};

function Setup({ id, p, old, onDone, onCancel }) {
  const [f, setF] = useState(old ? { ...old.config, name: old.name } : { way: p.ways[0], every: 6 });
  const [busy, setBusy] = useState(false); const [bad, setBad] = useState('');
  const set = (x) => setF((o) => ({ ...o, ...x }));
  const save = async () => {
    setBusy(true); setBad('');
    try {
      const r = old ? await api.put(`${BASE}/${old.id}`, f) : await api.post(BASE, { ...f, provider: id });
      message.success(r.data.reached ? `Connected. ${r.data.reached}.` : 'Saved'); onDone(r.data.data);
    } catch (e) { setBad(errOf(e, 'It could not be saved. Try again.')); setBusy(false); }
  };
  const code = () => window.open(`https://www.dropbox.com/oauth2/authorize?client_id=${encodeURIComponent(f.client || '')}&response_type=code&token_access_type=offline`, '_blank', 'noopener');
  return (<div data-testid="dl-setup">
    <h3 className="dl-h">1. In {p.label}</h3>
    <Paragraph type="secondary">Your IT team does this once.</Paragraph>
    <ol className="dl-steps">{p.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
    <h3 className="dl-h">2. Here</h3>
    <Field label="Name"><Input value={f.name} maxLength={120} placeholder={p.label} aria-label="Name" onChange={(e) => set({ name: e.target.value })} /></Field>
    {p.fields.map((x) => <Field key={x.key} label={`${x.label}${x.required ? ' *' : ''}`} hint={x.secret ? `${x.help ? `${x.help}. ` : ''}Kept encrypted. Nobody can read it back.` : x.help}>
      {x.key === 'demo' ? <Switch checked={f.demo === 'yes'} aria-label={x.label} onChange={(v) => set({ demo: v ? 'yes' : 'no' })} />
        : x.secret && /JSON|private key/i.test(x.label) ? <Input.TextArea rows={4} value={f[x.key]} placeholder={old ? 'Leave empty to keep the one we have' : ''} aria-label={x.label} autoComplete="off" spellCheck={false} onChange={(e) => set({ [x.key]: e.target.value })} />
          : x.secret ? <Input.Password value={f[x.key]} placeholder={old ? 'Leave empty to keep the one we have' : ''} aria-label={x.label} autoComplete="new-password" onChange={(e) => set({ [x.key]: e.target.value })} />
            : <Input value={f[x.key]} aria-label={x.label} autoComplete="off" onChange={(e) => set({ [x.key]: e.target.value })} />}
      {x.key === 'code' && <Button style={{ marginTop: 6 }} size="small" disabled={!f.client} onClick={code}>Get the code</Button>}
    </Field>)}
    {p.ways.length > 1 && <Field label="What moves?"><Radio.Group value={f.way} onChange={(e) => set({ way: e.target.value })}><Space direction="vertical">{p.ways.map((w) => <Radio key={w} value={w}>{wayText(w, p.label, p.kind)}</Radio>)}</Space></Radio.Group></Field>}
    {p.kind !== 'sign' && <Field label="How often?"><Select style={{ width: 200 }} value={f.every} aria-label="How often" onChange={(v) => set({ every: v })} options={[[1, 'Every hour'], [6, 'Every 6 hours'], [24, 'Once a day']].map(([value, label]) => ({ value, label }))} /></Field>}
    <Alert type="info" showIcon message="What to expect" description={<ul className="dl-list">
      {p.kind === 'files' && <><li>New files come in as drafts. Someone in your team approves them.</li><li>An approved document is never changed from outside. A newer file becomes a new draft.</li></>}
      {p.kind === 'mail' && <li>Attachments come in as drafts. E-mails are only read, never changed or deleted.</li>}
      {p.kind === 'sign' && <li>You choose a document and who signs it. The signed PDF comes back by itself, within about 15 minutes.</li>}
      {f.way && f.way !== 'in' && f.way !== 'pick' && <li>The first round also sends the documents that are approved now.</li>}
      <li>Documents marked confidential never leave SafeTrack. Nothing is deleted on either side.</li></ul>} />
    <div aria-live="polite">{bad && <Alert style={{ marginTop: 12 }} type="error" showIcon message={bad} />}</div>
    <Space style={{ marginTop: 16 }}><Button type="primary" loading={busy} onClick={save}>{old ? 'Check and save' : 'Check and connect'}</Button><Button onClick={onCancel}>Cancel</Button></Space>
  </div>);
}

function DocPick({ value, onChange }) {
  const [rows, setRows] = useState([]); const [busy, setBusy] = useState(false); const timer = useRef(null);
  const find = useCallback(async (q) => {
    setBusy(true);
    try { const r = await api.get('/documents', { params: { search: q || undefined, limit: 30 } }); setRows(r.data.documents || r.data.data || []); } catch (e) { setRows([]); }
    setBusy(false);
  }, []);
  useEffect(() => { find(''); return () => clearTimeout(timer.current); }, [find]);
  return <Select style={{ width: '100%' }} showSearch filterOption={false} loading={busy} value={value} onChange={onChange} placeholder="Type a part of the title" aria-label="Document" notFoundContent={busy ? <Spin size="small" /> : 'No document found'}
    onSearch={(q) => { clearTimeout(timer.current); timer.current = setTimeout(() => find(q), 350); }} options={rows.filter((d) => !d.is_confidential).map((d) => ({ value: d.id, label: `${d.title} (version ${d.version || 1}, ${d.status})` }))} />;
}

function Send({ c, onSent }) {
  const [doc, setDoc] = useState(); const [who, setWho] = useState([{ name: '', email: '' }]); const [text, setText] = useState('');
  const [type, setType] = useState('contact'); const [rec, setRec] = useState(''); const [busy, setBusy] = useState(false); const [bad, setBad] = useState('');
  const sign = c.type === 'sign';
  const go = async () => {
    setBusy(true); setBad('');
    try {
      const r = await api.post(`${BASE}/${c.id}/send`, sign ? { document_id: doc, signers: who, message: text } : { document_id: doc, record: c.provider === 'hubspot' ? `${type}:${rec.trim()}` : rec });
      message.success(sign ? 'Sent for signature' : 'The document is on the record'); setDoc(undefined); setRec(''); setWho([{ name: '', email: '' }]); setText(''); onSent(r.data.items);
    } catch (e) { setBad(errOf(e, 'It could not be sent.')); }
    setBusy(false);
  };
  const change = (i, x) => setWho(who.map((w, n) => (n === i ? { ...w, ...x } : w)));
  return (<div className="dl-box" data-testid="dl-send"><h3 className="dl-h">{sign ? 'Send a document for signature' : 'Put a document on a record'}</h3>
    <Field label="Document"><DocPick value={doc} onChange={setDoc} /></Field>
    {sign ? <><Field label="Who signs?" hint="They are asked one after the other, in this order.">{who.map((w, i) => <div className="dl-pair" key={i}><Input value={w.name} placeholder="Name" aria-label={`Name of signer ${i + 1}`} onChange={(e) => change(i, { name: e.target.value })} /><Input value={w.email} type="email" placeholder="E-mail" aria-label={`E-mail of signer ${i + 1}`} onChange={(e) => change(i, { email: e.target.value })} />
      {who.length > 1 && <Button type="text" aria-label={`Remove signer ${i + 1}`} onClick={() => setWho(who.filter((_, n) => n !== i))}>✕</Button>}</div>)}
      {who.length < 10 && <Button size="small" icon={<PlusOutlined />} onClick={() => setWho([...who, { name: '', email: '' }])}>Add a signer</Button>}</Field>
      <Field label="Message (optional)"><Input.TextArea rows={2} maxLength={1000} value={text} aria-label="Message" onChange={(e) => setText(e.target.value)} /></Field></>
      : <Field label="Record" hint={c.provider === 'hubspot' ? 'The number at the end of the address of the record' : 'The record ID in the address of the record, 15 or 18 letters and digits'}><Space.Compact style={{ width: '100%' }}>
        {c.provider === 'hubspot' && <Select style={{ width: 130 }} value={type} onChange={setType} aria-label="Type of record" options={[['contact', 'Contact'], ['company', 'Company'], ['deal', 'Deal']].map(([value, label]) => ({ value, label }))} />}<Input value={rec} aria-label="Record" onChange={(e) => setRec(e.target.value)} /></Space.Compact></Field>}
    {bad && <Alert style={{ marginBottom: 10 }} type="error" showIcon message={bad} />}
    <Button type="primary" icon={<SendOutlined />} loading={busy} disabled={!doc || (sign ? who.some((w) => !w.name.trim() || !w.email.trim()) : !rec.trim())} onClick={go}>Send</Button>
  </div>);
}

function Panel({ c, admin, load, onEdit }) {
  const [items, setItems] = useState(null); const [busy, setBusy] = useState('');
  const get = useCallback(async () => { try { const r = await api.get(`${BASE}/${c.id}/items`); setItems(r.data.data); } catch (e) { setItems([]); } }, [c.id]);
  useEffect(() => { get(); }, [get]);
  const act = async (what, body) => {
    setBusy(what);
    try {
      const r = await api.post(`${BASE}/${c.id}/${what}`, body || {});
      if (what === 'test') message.success(`It works. ${r.data.reached}.`);
      if (what === 'run') { message.success('Started. Large folders take a few rounds.'); setTimeout(() => { load(); get(); }, 6000); }
      if (r.data.items) setItems(r.data.items);
      load();
    } catch (e) { message.error(errOf(e, 'That did not work.')); load(); }
    setBusy('');
  };
  const put = async (b) => { try { await api.put(`${BASE}/${c.id}`, b); load(); } catch (e) { message.error(errOf(e, 'Could not change it.')); } };
  const del = async () => { try { await api.delete(`${BASE}/${c.id}`); message.success('Removed'); load(); } catch (e) { message.error(errOf(e, 'Could not remove it.')); } };
  const [color, label] = LINK_STATE[c.state] || [c.active ? 'green' : 'default', c.active ? 'On' : 'Off']; const left = (c.result || {}).left;
  return (<div className="dl-box" data-testid="dl-panel">
    <div className="dl-head"><b>{c.name}</b><Tag color={color}>{label}</Tag>{admin && <Switch style={{ marginLeft: 'auto' }} checked={c.active} aria-label={`${c.name}: on or off`} onChange={(v) => put({ active: v })} />}</div>
    {admin && <div>{done(c)}.{c.config && c.config.folder && c.provider !== 'google_drive' ? ` Folder: ${c.config.folder}.` : ''}{left ? ` ${left} more files follow in the next minutes.` : ''}</div>}
    {c.last_ok_at && <div><Text type="secondary">Last time it worked: {when(c.last_ok_at)}</Text></div>}
    {c.problem && <Alert style={{ marginTop: 8 }} type="warning" showIcon message={c.problem} description={c.active ? null : 'It was switched off after many tries. Fix it, then switch it on again.'} />}
    {admin && c.permit_url && c.state !== 'ok' && <Alert style={{ marginTop: 8 }} type="info" showIcon message="One more step" description={<>Open the DocuSign page, sign in and allow the access. Then press Test. <div style={{ marginTop: 8 }}><Button size="small" type="primary" href={c.permit_url} target="_blank" rel="noopener noreferrer">Give permission</Button></div></>} />}
    {admin && <Space wrap style={{ marginTop: 10 }}>
      <Button size="small" loading={busy === 'test'} onClick={() => act('test')}>Test</Button>
      {c.active && c.type !== 'sign' && !(c.config && c.config.way === 'pick') && <Button size="small" loading={busy === 'run'} onClick={() => act('run')}>Sync now</Button>}
      <Button size="small" onClick={onEdit}>Change</Button>
      <Popconfirm title="Remove this connection? The documents stay." okText="Remove" onConfirm={del}><Button size="small" danger>Remove</Button></Popconfirm>
    </Space>}
    {c.active && (c.type === 'sign' || c.type === 'crm') && <Send c={c} onSent={(x) => { if (x) setItems(x); else get(); load(); }} />}
    <h3 className="dl-h">What was moved</h3>
    {c.type === 'sign' && c.active && (items || []).some((i) => i.state === 'waiting') && <Button size="small" loading={busy === 'check'} onClick={() => act('check')}>Look for signatures now</Button>}
    {!items ? <Spin /> : !items.length ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Nothing yet" /> : items.map((i) => { const [ic, il] = ITEM[i.state] || ['default', i.state]; return (
      <div className="dl-item" key={i.id}><div><b>{i.title}</b> <Tag>{KIND[i.kind] || i.kind}</Tag><Tag color={ic}>{il}</Tag></div>
        <Text type="secondary">{when(i.at)}{i.signers && i.signers.length ? ` · ${i.signers.join(', ')}` : ''}{i.error ? ` · ${i.error}` : ''}</Text>
        {i.kind === 'sign' && i.state === 'waiting' && <div><Popconfirm title="Cancel this request? The signers are told." okText="Cancel the request" cancelText="Keep it" onConfirm={() => act('cancel', { item: i.id })}><Button size="small">Cancel</Button></Popconfirm></div>}</div>); })}
  </div>);
}

const HOW = {
  power_bi: ['In Power BI Desktop choose Get data, then OData feed.', 'Paste the address and choose Anonymous. The address itself is the key.', 'Tick the tables you want and press Load. Set a schedule after you publish the report.'],
  tableau: ['In Tableau Desktop choose Connect, To a server, then OData.', 'Paste the address. Leave the user name and password empty.', 'Choose a table and press Sign In.'],
  excel: ['In Excel choose Data, Get data, From other sources, then From OData feed.', 'Paste the address and choose Anonymous.', 'Tick the tables and press Load. Use Refresh all to update them.'],
};

function Feed({ id, rows, admin, plan, load }) {
  const [addr, setAddr] = useState(null); const [name, setName] = useState(''); const [busy, setBusy] = useState(false);
  const make = async (c) => {
    setBusy(true);
    try { const r = c ? await api.post(`${BASE}/${c.id}/address`) : await api.post(BASE, { provider: 'feed', name: name || FEEDS[id] }); setAddr(r.data.address); setName(''); load(); } catch (e) { message.error(errOf(e, 'The address could not be made.')); }
    setBusy(false);
  };
  const del = async (c) => { try { await api.delete(`${BASE}/${c.id}`); setAddr(null); load(); } catch (e) { message.error(errOf(e, 'Could not remove it.')); } };
  return (<div data-testid="dl-feed">
    <Paragraph>Your safety figures in {FEEDS[id]}, always up to date. {FEEDS[id]} reads four tables: documents, incidents, permits and actions.</Paragraph>
    <ol className="dl-steps">{HOW[id].map((s, i) => <li key={i}>{s}</li>)}</ol>
    <Alert type="info" showIcon message="What is in the tables" description="Numbers, types, places, dates and states. No names of people, no titles of incidents, no confidential documents. Nothing can be changed through this address." />
    {addr && <Alert style={{ marginTop: 12 }} type="success" showIcon message="Your address (shown once)" description={<><div className="dl-addr" data-testid="dl-addr">{addr}</div><Paragraph style={{ margin: '8px 0' }}>Keep it private: whoever has it can read the tables. For one table as a CSV file add, for example, Incidents.csv at the end.</Paragraph>
      <Space><Button size="small" icon={<CopyOutlined />} onClick={() => copy(addr)}>Copy</Button><Button size="small" onClick={() => setAddr(null)}>I have copied it</Button></Space></>} />}
    {rows.map((c) => <div className="dl-item" key={c.id}><div><b>{c.name}</b> <Tag color="green">On</Tag></div><Text type="secondary">{c.last_ok_at ? `Last read: ${when(c.last_ok_at)}` : 'Not read yet'}</Text>
      {admin && <div><Space style={{ marginTop: 6 }}><Popconfirm title="The old address stops at once." okText="Make a new one" onConfirm={() => make(c)}><Button size="small">New address</Button></Popconfirm><Popconfirm title="Remove it? Reports that use it stop working." okText="Remove" onConfirm={() => del(c)}><Button size="small" danger>Remove</Button></Popconfirm></Space></div>}</div>)}
    {admin && plan && !addr && <div className="dl-box"><Field label="Name" hint="One address for each report or team, so you can stop one without the others."><Input value={name} placeholder={FEEDS[id]} maxLength={120} aria-label="Name" onChange={(e) => setName(e.target.value)} /></Field><Button type="primary" loading={busy} onClick={() => make()}>Make an address</Button></div>}
  </div>);
}

// The drawer behind a card
export default function DocLinkDrawer({ id, meta, load, onClose }) {
  const [edit, setEdit] = useState(null);                       // 'new' or a connection
  useEffect(() => { setEdit(null); }, [id]);
  const feed = !!FEEDS[id]; const p = meta && meta.providers[id]; const label = feed ? FEEDS[id] : p && p.label;
  const rows = id && meta ? meta.data.filter((c) => (feed ? c.kind === 'feed' : c.provider === id)) : [];
  const no = !meta ? null : meta.failed ? meta.failed : !meta.has_company ? 'These connections belong to a company. Add your company in Settings first.' : !meta.plan ? 'Connections are part of the Pro plan and higher.' : !meta.admin && !rows.length ? 'This is not connected yet. An administrator of your company can connect it here.' : null;
  const setup = edit || (!rows.length && !no && !feed);
  return (<Drawer open={!!id} onClose={onClose} width={wide(680)} destroyOnClose title={label || 'Connection'}>
    {!meta ? <Spin /> : <>
      {no && <Alert type={meta.failed ? 'error' : 'info'} showIcon style={{ marginBottom: 12 }} message={no} description={meta.has_company && !meta.plan && !meta.failed ? <Link to="/pricing">See the plans</Link> : null} />}
      {feed && (!no || rows.length > 0) && <Feed id={id} rows={rows} admin={meta.admin} plan={meta.plan} load={load} />}
      {!feed && p && (setup ? <Setup key={edit && edit.id ? edit.id : 'new'} id={id} p={p} old={edit && edit.id ? edit : null} onDone={() => { setEdit(null); load(); setTimeout(load, 8000); }} onCancel={() => (rows.length ? setEdit(null) : onClose())} />
        : <>{rows.map((c) => <Panel key={c.id} c={c} admin={meta.admin} load={load} onEdit={() => setEdit(c)} />)}
          {meta.admin && meta.plan && rows.length > 0 && <Button icon={<PlusOutlined />} onClick={() => setEdit('new')}>Add another {label} connection</Button>}</>)}
      <Paragraph type="secondary" className="dl-foot">SafeTrack is not made or approved by {label || 'this company'}.</Paragraph></>}
  </Drawer>);
}
