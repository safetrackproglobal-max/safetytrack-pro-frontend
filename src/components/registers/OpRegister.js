// One screen for every register with a built-in check (maritime, aviation, PPE, recalls, hand hygiene, scheduled reports).
// The server sends the fields and the result of the check; this draws the list and the form.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AutoComplete, Button, Checkbox, Col, Collapse, Drawer, Empty, Input, InputNumber, Modal, Popconfirm, Row, Select, Skeleton, Space, Tag, message } from 'antd';
import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { useLocation } from 'react-router-dom';
import api from '../../services/api';
import './OpRegister.css';

const errOf = (e, d) => (e && e.response && e.response.data && e.response.data.error) || d;
const COLOR = { stop: 'red', late: 'orange', soon: 'gold', ok: 'green', info: 'default' };
const RANK = { stop: 0, late: 1, soon: 2, ok: 3, info: 4 };
const day = (v) => (v ? new Date(`${String(v).slice(0, 10)}T12:00:00`).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' }) : '');
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

function Value({ f, v, refs, d }) {
  if (f.type === 'date') return day(v);
  if (f.type === 'time') return String(v).replace('T', ' ');
  if (f.type === 'choice') return f.options[v] || v;
  if (f.type === 'many') return v.map((x) => f.options[x] || x).join(', ');
  if (f.type === 'emails') return v.join(', ');
  if (f.type === 'ppe') return d.item_name || ((refs.ppe || []).find((x) => x.id === v) || {}).label || '';
  return f.type === 'number' || f.type === 'int' ? Number(v).toLocaleString() : String(v);
}

function Input1({ f, v, set, refs, id }) {
  const p = { id, 'aria-label': f.label, style: { width: '100%' } };
  const names = (list) => <AutoComplete {...p} value={v} onChange={set} options={(list || []).map((x) => ({ value: x }))} filterOption={(q, o) => o.value.toLowerCase().includes((q || '').toLowerCase())} />;
  if (f.type === 'check') return <Checkbox id={id} checked={!!v} onChange={(e) => set(e.target.checked)}>{f.label}</Checkbox>;
  if (f.type === 'vessel') return names(refs.vessels);
  if (f.type === 'person') return names(refs.people);
  if (f.type === 'choice') return <Select {...p} value={v} onChange={set} allowClear={!f.required} options={Object.entries(f.options).map(([value, label]) => ({ value, label }))} />;
  if (f.type === 'many') return <Checkbox.Group className="op-many" value={v || []} onChange={set} options={Object.entries(f.options).map(([value, label]) => ({ value, label }))} />;
  if (f.type === 'ppe') return <Select {...p} showSearch optionFilterProp="label" value={v} onChange={set} options={(refs.ppe || []).map((x) => ({ value: x.id, label: `${x.label} (${x.stock} left)`, disabled: !x.stock && x.id !== v }))} />;
  if (f.type === 'number' || f.type === 'int') return <InputNumber {...p} value={v} precision={f.type === 'int' ? 0 : undefined} onChange={set} />;
  if (f.type === 'date') return <Input {...p} type="date" value={v} onChange={(e) => set(e.target.value)} />;
  if (f.type === 'time') return <Input {...p} type="datetime-local" value={v} onChange={(e) => set(e.target.value)} />;
  if (f.type === 'clock') return <Input {...p} value={v} placeholder="06:30" maxLength={5} onChange={(e) => set(e.target.value)} />;
  if (f.type === 'long') return <Input.TextArea {...p} autoSize={{ minRows: 2 }} maxLength={3000} value={v} onChange={(e) => set(e.target.value)} />;
  return <Input {...p} maxLength={f.type === 'emails' ? 900 : 200} value={Array.isArray(v) ? v.join(', ') : v} onChange={(e) => set(e.target.value)} />;
}

function Lines({ f, v, set, refs }) {
  const rows = v || [];
  return (
    <div className="op-lines"><div className="op-label">{f.label}{f.required ? ' *' : ''}</div>
      {rows.map((r, i) => (
        <div className="op-line" key={i}><div className="op-line-n">{i + 1}</div><Row gutter={[8, 6]} style={{ flex: 1 }}>
          {f.fields.map((x) => <Col key={x.key} xs={x.type === 'text' ? 24 : 12} sm={x.type === 'text' ? 12 : 8}>{x.type !== 'check' && <label className="op-small" htmlFor={`${f.key}-${i}-${x.key}`}>{x.label}{x.required ? ' *' : ''}</label>}
            <Input1 id={`${f.key}-${i}-${x.key}`} f={x} v={r[x.key]} refs={refs} set={(val) => set(rows.map((o, n) => (n === i ? { ...o, [x.key]: val } : o)))} /></Col>)}
        </Row><Button type="text" aria-label={`Remove line ${i + 1}`} onClick={() => set(rows.filter((_, n) => n !== i))}>✕</Button></div>))}
      <Button size="small" icon={<PlusOutlined />} onClick={() => set([...rows, {}])}>Add a line</Button>
    </div>);
}

function Form1({ spec, refs, row, start, onClose, onSaved, url }) {
  const [d, setD] = useState(() => (row ? { ...row.data } : { ...Object.fromEntries(spec.fields.map((f) => [f.key, f.default !== undefined ? f.default : f.type === 'date' && f.key === spec.when ? today() : f.type === 'lines' && f.required ? [{}] : f.type === 'vessel' && (refs.vessels || []).length === 1 ? refs.vessels[0] : f.type === 'person' && (refs.people || []).length === 1 ? refs.people[0] : undefined])), ...start }));
  const [busy, setBusy] = useState(false); const [bad, setBad] = useState(''); const dirty = useRef(false);
  const put = (k, v) => { dirty.current = true; setD((o) => ({ ...o, [k]: v })); };
  const save = async () => {
    setBusy(true); setBad('');
    try { const r = row ? await api.put(`${url}/${row.id}`, { data: d, version: row.version }) : await api.post(url, { data: d }); dirty.current = false; message.success('Saved'); onSaved(r.data.data); } catch (e) { setBad(errOf(e, 'It could not be saved. Check your connection and try again.')); }
    setBusy(false);
  };
  const close = () => { if (!dirty.current) onClose(); else Modal.confirm({ title: 'Close without saving?', content: 'What you typed will be lost.', okText: 'Close', cancelText: 'Go on writing', onOk: onClose }); };
  const shown = spec.fields.filter((f) => !f.show || Object.entries(f.show).every(([k, v]) => d[k] === v));
  return (
    <Drawer open onClose={close} width={Math.min(760, window.innerWidth)} title={row ? `Change: ${row.title}` : `Add ${/^[aeiou]/i.test(spec.one) ? 'an' : 'a'} ${spec.one}`}
      footer={<><div aria-live="polite">{bad && <Alert style={{ marginBottom: 8 }} type="error" showIcon message={bad} />}</div><Space><Button type="primary" loading={busy} onClick={save}>Save</Button><Button onClick={close}>Cancel</Button></Space></>}>
      <Row gutter={[14, 12]}>{shown.map((f) => (
        <Col key={f.key} xs={24} sm={['long', 'lines', 'many', 'emails', 'check'].includes(f.type) ? 24 : 12}>
          {f.type === 'lines' ? <Lines f={f} v={d[f.key]} set={(v) => put(f.key, v)} refs={refs} /> : <>
            {f.type !== 'check' && <label className="op-label" htmlFor={`op-${f.key}`}>{f.label}{f.required ? ' *' : ''}</label>}
            <Input1 id={`op-${f.key}`} f={f} v={d[f.key]} set={(v) => put(f.key, v)} refs={refs} /></>}
          {f.hint && <div className="op-hint">{f.hint}</div>}
        </Col>))}</Row>
    </Drawer>);
}

// what can be done with one record, besides changing it
const ASK = {
  out: { title: 'Sign out this tool', ok: 'Sign out', fields: [['who', 'Who takes it?'], ['job', 'For which aircraft or job?']] },
  missing: { title: 'Report this tool as missing', ok: 'Report it', danger: true, text: 'The people in charge are told at once. The aircraft must not be released until the tool is found.', fields: [['job', 'Last job or aircraft (if you know)']] },
  found: { title: 'The tool was found', ok: 'Save', fields: [['note', 'Where was it found?']] },
  add: { title: 'Change the stock', ok: 'Save', fields: [['qty', 'How many came in? (with a minus sign: taken off)'], ['note', 'Delivery note or reason']] },
  close: { title: 'Close this recall', ok: 'Close it', fields: [['note', 'What was done?']] },
};

function Card1({ x, spec, refs, staff, url, onEdit, onDone, open }) {
  const [ask, setAsk] = useState(null); const [vals, setVals] = useState({}); const [busy, setBusy] = useState(false); const [bad, setBad] = useState(''); const ref = useRef(null);
  const d = x.data; const reg = spec.key;
  useEffect(() => { if (open && ref.current) ref.current.scrollIntoView({ block: 'center' }); }, [open]);
  const act = async (a, body) => {
    setBusy(true); setBad('');
    try { const r = await api.post(`${url}/${x.id}/${a}`, body || {}); message.success(a === 'send' ? `Sent to ${r.data.to}` : 'Saved'); setAsk(null); setVals({}); onDone(); } catch (e) { const t = errOf(e, 'That did not work. Try again.'); if (ask) setBad(t); else message.error(t); }
    setBusy(false);
  };
  const A = (a) => () => { setBad(''); setVals({}); setAsk(a); };
  const buttons = [];
  if (reg === 'tool') {
    if (d.missing) { if (staff) buttons.push(<Button key="f" size="small" type="primary" onClick={A('found')}>It was found</Button>); } else if (d.out) buttons.push(<Button key="i" size="small" type="primary" loading={busy} onClick={() => act('in')}>Sign in</Button>);
    else if (x.level !== 'stop') buttons.push(<Button key="o" size="small" type="primary" onClick={A('out')}>Sign out</Button>);
    if (!d.missing) buttons.push(<Button key="m" size="small" danger onClick={A('missing')}>Missing</Button>);
  }
  if (staff && reg === 'ppe') buttons.push(<Button key="a" size="small" type="primary" ghost onClick={A('add')}>Change stock</Button>);
  if (staff && reg === 'issue' && !d.back) buttons.push(<Popconfirm key="b" title="Can someone else still use it?" okText="Yes, back in stock" cancelText="No, throw it away" onConfirm={() => act('back', { good: true })} onCancel={() => act('back')}><Button size="small" type="primary" ghost>Handed back</Button></Popconfirm>);
  if (staff && reg === 'recall' && !d.closed) { if ((x.more.matches || []).some((m) => m.status === 'in_service')) buttons.push(<Button key="s" size="small" danger onClick={() => { setVals({ ids: x.more.matches.filter((m) => m.status === 'in_service').map((m) => m.id) }); setAsk('stop'); }}>Take out of service</Button>); buttons.push(<Button key="c" size="small" onClick={A('close')}>Close</Button>); }
  if (staff && reg === 'psc' && (d.items || []).some((i) => !i.fixed && !i.capa)) buttons.push(<Button key="p" size="small" type="primary" ghost onClick={A('capa')}>Make corrective actions</Button>);
  if (reg === 'report') buttons.push(<Button key="r" size="small" type="primary" ghost loading={busy} onClick={() => act('send')}>Send it to me now</Button>);
  const plain = spec.fields.filter((f) => !['lines', 'check', 'long'].includes(f.type) && f.key !== spec.title && d[f.key] !== undefined && d[f.key] !== '' && d[f.key] !== null);
  const longs = spec.fields.filter((f) => f.type === 'long' && d[f.key]);
  const lines = spec.fields.find((f) => f.type === 'lines');
  const q = ask && ASK[ask];
  return (
    <div className={`op-card op-${x.level}`} ref={ref} data-testid={`op-${x.id}`}>
      <div className="op-head"><b className="op-title">{x.item && reg === 'issue' ? `${x.title}: ${x.item}` : x.title}</b><Tag color={COLOR[x.level]}>{x.label}</Tag></div>
      {x.lines.length > 0 && <ul className="op-says">{x.lines.map((t, i) => <li key={i}>{t}</li>)}</ul>}
      <div className="op-facts">{plain.filter((f) => !(reg === 'issue' && f.type === 'ppe') && !(reg === 'hygiene' && /^[od]\d/.test(f.key))).slice(0, 9).map((f) => <span key={f.key}><span className="op-k">{f.label}:</span> <Value f={f} v={d[f.key]} refs={refs} d={d} /></span>)}</div>
      {reg === 'recall' && (x.more.matches || []).length > 0 && <div className="op-facts">{x.more.matches.slice(0, 20).map((m) => <Tag key={m.id} color={m.status === 'in_service' ? 'red' : 'default'}>{m.tag} {m.name}{m.location ? `, ${m.location}` : ''}{m.sure ? '' : ' (check)'}</Tag>)}</div>}
      {(longs.length > 0 || (lines && (d[lines.key] || []).length > 0) || (d.log || []).length > 0) && <Collapse ghost size="small" items={[{ key: 'd', label: 'Details', children: <>
        {longs.map((f) => <p key={f.key}><b>{f.label}:</b> {d[f.key]}</p>)}
        {reg === 'passage' && x.more.legs ? <div className="op-table"><table><thead><tr><th>Waypoint</th><th>Miles</th><th>Arrival</th><th>Under the keel</th></tr></thead><tbody>{x.more.legs.map((l, i) => <tr key={i}><td>{l.name}</td><td>{l.total}</td><td>{l.eta.replace('T', ' ')}</td><td>{l.ukc === null ? 'not checked' : `${l.ukc} m`}</td></tr>)}</tbody></table></div>
          : lines && (d[lines.key] || []).length > 0 && <div className="op-table"><table><thead><tr>{lines.fields.map((f) => <th key={f.key}>{f.label}</th>)}</tr></thead><tbody>{d[lines.key].map((r, i) => <tr key={i}>{lines.fields.map((f) => <td key={f.key}>{r[f.key] === undefined ? '' : f.type === 'check' ? (r[f.key] ? 'yes' : '') : <Value f={f} v={r[f.key]} refs={refs} d={d} />}</td>)}</tr>)}</tbody></table></div>}
        {(d.log || []).slice(0, 15).map((l, i) => <div key={i} className="op-small">{new Date(`${l.at}Z`).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}: {{ out: 'signed out', in: 'signed in', missing: 'reported missing', found: 'found' }[l.what] || l.what}{l.who ? `, ${l.who}` : ''}{l.job ? `, ${l.job}` : ''}{l.note ? `. ${l.note}` : ''} ({l.by})</div>)}</> }]} />}
      {(buttons.length > 0 || x.can_edit) && <Space wrap className="op-acts">{buttons}{x.can_edit && <Button size="small" onClick={() => onEdit(x)}>Change</Button>}
        {x.can_edit && <Popconfirm title="Delete this record?" okText="Delete" onConfirm={async () => { try { await api.delete(`${url}/${x.id}`); onDone(); } catch (e) { message.error(errOf(e, 'It could not be deleted.')); } }}><Button size="small" type="text" danger>Delete</Button></Popconfirm>}</Space>}
      <Modal open={!!ask} onCancel={() => setAsk(null)} confirmLoading={busy} title={q ? q.title : ask === 'stop' ? 'Which machines do you take out of service?' : 'Who puts it right?'} okText={q ? q.ok : ask === 'stop' ? 'Take out of service' : 'Make the actions'} okButtonProps={{ danger: (q && q.danger) || ask === 'stop' }} onOk={() => act(ask, vals)}>
        {bad && <Alert style={{ marginBottom: 10 }} type="error" showIcon message={bad} />}
        {q && q.text && <p>{q.text}</p>}
        {q && q.fields.map(([k, l]) => <div key={k} style={{ marginBottom: 10 }}><label className="op-label" htmlFor={`ask-${k}`}>{l}</label>{k === 'who' ? <AutoComplete id={`ask-${k}`} style={{ width: '100%' }} value={vals.who} onChange={(v) => setVals({ ...vals, who: v })} /> : <Input id={`ask-${k}`} inputMode={k === 'qty' ? 'text' : undefined} value={vals[k]} onChange={(e) => setVals({ ...vals, [k]: e.target.value })} />}</div>)}
        {ask === 'stop' && <Checkbox.Group className="op-many" value={vals.ids} onChange={(v) => setVals({ ids: v })} options={x.more.matches.filter((m) => m.status === 'in_service').map((m) => ({ value: m.id, label: `${m.tag} ${m.name}${m.model ? `, ${m.model}` : ', model not known'}` }))} />}
        {ask === 'capa' && <><p>Each open deficiency becomes a corrective action with its own date.</p><Select showSearch optionFilterProp="label" style={{ width: '100%' }} placeholder="Choose a person" aria-label="Who puts it right" value={vals.owner_id} onChange={(v) => setVals({ owner_id: v })} options={(refs.owners || []).map((o) => ({ value: o.id, label: o.name }))} /></>}
      </Modal>
    </div>);
}

export default function OpRegister({ reg, heading }) {
  const url = `/registers/${reg}`; const loc = useLocation();
  const [m, setM] = useState(null); const [bad, setBad] = useState(''); const [form, setForm] = useState(null); const [q, setQ] = useState(''); const [only, setOnly] = useState(false); const [n, setN] = useState(30);
  const load = useCallback(async () => { try { const r = await api.get(url); setM(r.data); setBad(''); } catch (e) { setBad(errOf(e, 'The list could not be loaded.')); } }, [url]);
  useEffect(() => { setM(null); load(); }, [load]);
  const open = Number(new URLSearchParams(loc.search).get('open')) || null;
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return ((m && m.data) || []).filter((x) => (!only || RANK[x.level] < 3) && (!s || JSON.stringify([x.title, x.item, x.label, x.data]).toLowerCase().includes(s))).sort((a, b) => (open === b.id) - (open === a.id) || (m.spec.when ? 0 : RANK[a.level] - RANK[b.level]));
  }, [m, q, only, open]);
  if (bad) return <Alert type="error" showIcon message={bad} action={<Button onClick={load}>Try again</Button>} />;
  if (!m) return <Skeleton active />;
  const spec = m.spec; const needShip = spec.fields.some((f) => f.type === 'vessel') && !(m.refs.vessels || []).length; const needPpe = reg === 'issue' && !(m.refs.ppe || []).length; const todo = m.data.filter((x) => RANK[x.level] < 3).length;
  return (
    <section className="op" data-testid={`register-${reg}`}>
      <div className="op-top"><div><h3 className="op-h">{heading || spec.label}</h3><p className="op-intro">{spec.intro}</p></div>
        {m.can_add && !needShip && !needPpe && <Button type="primary" icon={<PlusOutlined />} onClick={() => setForm({})}>Add</Button>}</div>
      {needShip && <Alert type="info" showIcon message="Add your ship first" description="Open Vessels in this menu and add the ship. Then come back here." />}
      {needPpe && <Alert type="info" showIcon message="Add your PPE stock first" description="Write what is in the store above. Then you can give it out." />}
      {m.summary.length > 0 && <div className="op-sum">{m.summary.map((s, i) => <div key={i} className={`op-card op-${s.level}`}><div className="op-head"><b>{s.title}</b><Tag color={COLOR[s.level]}>{s.label}</Tag></div>{s.lines.map((t, k) => <div key={k}>{t}</div>)}</div>)}</div>}
      {m.data.length > 4 && <div className="op-tools"><Input allowClear prefix={<SearchOutlined />} placeholder="Search" aria-label={`Search in ${spec.label}`} value={q} onChange={(e) => setQ(e.target.value)} />{todo > 0 && <Checkbox checked={only} onChange={(e) => setOnly(e.target.checked)}>Only what needs attention ({todo})</Checkbox>}</div>}
      {!m.data.length && !needShip && !needPpe && <Empty description={m.can_add ? 'Nothing here yet. Press Add to begin.' : 'Nothing here yet.'} />}
      {m.data.length > 0 && !rows.length && <Empty description="Nothing matches." />}
      <div className="op-list">{rows.slice(0, n).map((x) => <Card1 key={x.id} x={x} spec={spec} refs={m.refs} staff={m.staff} url={url} open={open === x.id} onEdit={(r) => setForm({ row: r })} onDone={load} />)}</div>
      {rows.length > n && <Button onClick={() => setN(n + 50)}>Show more ({rows.length - n})</Button>}
      {m.total > m.data.length && <p className="op-hint">The newest {m.data.length} of {m.total} are shown.</p>}
      {form && <Form1 spec={spec} refs={m.refs} row={form.row} url={url} onClose={() => setForm(null)} onSaved={() => { setForm(null); load(); }} />}
    </section>);
}

export const InfectionsPage = () => <><OpRegister reg="outbreak" /><div style={{ height: 28 }} /><OpRegister reg="infection" /></>;
export const PpePage = () => <><OpRegister reg="ppe" /><div style={{ height: 28 }} /><OpRegister reg="issue" /></>;
