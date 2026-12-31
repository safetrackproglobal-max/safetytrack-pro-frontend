// What stands on a site: chemicals, papers, equipment, people and more, with what is missing. Records can be added and taken off
import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Button, Checkbox, Input, Modal, Select, Skeleton, Space, Tag, message } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { plannerService } from '../../services/plannerService';
import { errorText } from '../../services/siteSafetyService';
import { count } from './planUtil';

const MANY = { person: 'Employees', worker: 'Contractor workers', contractor: 'Contractors', chemical: 'Chemicals', sds: 'Safety data sheets', equipment: 'Equipment', inspection: 'Inspections', vision: 'Photo findings', ready_check: 'Ready Checks', incident: 'Incidents', capa: 'Corrective actions', document: 'Documents' };
const BURN = { flammable: 'burns', explosive: 'can explode', oxidising: 'feeds a fire', water: 'reacts with water', heat: 'keep cool' };

function AddDialog({ s, kinds, open, onClose, onDone }) {
  const [kind, setKind] = useState('chemical'); const [q, setQ] = useState(''); const [rows, setRows] = useState(null); const [sel, setSel] = useState([]); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  useEffect(() => { setSel([]); }, [kind, open]);
  useEffect(() => {
    if (!open) return undefined;
    let on = true; setRows(null); setErr('');
    const t = setTimeout(() => plannerService.findForSite(s.id, kind, q).then((r) => on && setRows(r)).catch((e) => { if (on) { setRows([]); setErr(errorText(e)); } }), q ? 350 : 0);
    return () => { on = false; clearTimeout(t); };
  }, [open, kind, q, s.id]);
  const save = async () => { setBusy(true); try { onDone(await plannerService.putOnSite(s.id, kind, sel)); message.success(`Added to ${s.name}`); onClose(); } catch (e) { setErr(errorText(e)); } setBusy(false); };
  return (
    <Modal open={open} title={`Add to ${s.name}`} onCancel={onClose} onOk={save} okText={sel.length ? `Add ${sel.length}` : 'Add'} okButtonProps={{ disabled: !sel.length }} confirmLoading={busy} width={680} destroyOnClose className="sw-dialog">
      <div className="hp-two"><label>What?<Select value={kind} onChange={(k) => { setKind(k); setQ(''); }} options={kinds.map((k) => ({ value: k.key, label: MANY[k.key] || k.label }))} style={{ width: '100%' }} aria-label="What do you add?" /></label>
        <label>Search<Input value={q} onChange={(e) => setQ(e.target.value)} allowClear placeholder="Name or place" /></label></div>
      {err && <Alert type="error" showIcon message={err} style={{ marginTop: 10 }} />}
      {!rows ? <Skeleton active style={{ marginTop: 14 }} /> : !rows.length ? <p className="hp-dim">Nothing else to add. New records are made in their own module.</p>
        : <Checkbox.Group value={sel} onChange={setSel} className="sb-find">{rows.map((x) => <Checkbox key={x.ref_id} value={x.ref_id}>{x.title}{x.place ? <small> {x.place}</small> : null} {x.likely && <Tag color="blue">Looks like this site</Tag>}</Checkbox>)}</Checkbox.Group>}
    </Modal>
  );
}

export default function SiteRecords({ s, kinds, changed }) {
  const [d, setD] = useState(null); const [open, setOpen] = useState(false); const [add, setAdd] = useState(false); const [err, setErr] = useState(''); const r = s.records;
  const load = useCallback(() => plannerService.siteRecords(s.id).then((x) => { setD(x); setErr(''); }).catch((e) => setErr(errorText(e))), [s.id]);
  useEffect(() => { if (open) load(); }, [open, load, r?.count]);
  if (!r) return null;
  const done = (x) => { setD(x); setOpen(true); changed(); };
  const off = async (x) => { try { done(await plannerService.takeOffSite(s.id, x.kind, x.ref_id)); message.success(`Taken off ${s.name}. The record itself stays.`); } catch (e) { message.error(errorText(e)); } };
  const groups = d ? kinds.map((k) => [k, d.items.filter((x) => x.kind === k.key)]).filter(([, v]) => v.length) : [];
  const bad = r.stop + r.warn;
  return (
    <div className="sb-rec" data-testid={`records-${s.id}`}>
      <h4>On this site</h4>
      <p>{r.count ? `${count(r.count, 'record', 'records')} here` : `Nothing is linked yet. Records with "${s.name}" as their place join by themselves, or add them here`}{r.others ? `, ${count(r.others, 'visitor or driver', 'visitors and drivers')} signed in` : ''}. {bad > 0 && <>{r.stop > 0 && <Tag color="red">{r.stop} to fix first</Tag>}{r.warn > 0 && <Tag color="orange">{r.warn} to put right</Tag>}</>}{r.count > 0 && !bad && <Tag color="green">Nothing missing in the records</Tag>}</p>
      {!open && r.first.length > 0 && <ul className="sb-first">{r.first.map((g) => <li key={g.kind + g.title}><b>{g.title}</b>: {g.why}</li>)}</ul>}
      <Space wrap><Button onClick={() => setOpen(!open)} aria-expanded={open}>{open ? 'Hide records' : 'Show records'}</Button><Button icon={<PlusOutlined />} onClick={() => setAdd(true)}>Add records</Button></Space>
      {open && (err ? <Alert type="error" showIcon message={err} /> : !d ? <Skeleton active /> : <>
        {d.gaps.filter((g) => !d.items.some((x) => x.title === g.title && x.gap)).length > 0 && <ul className="sb-first">{d.gaps.filter((g) => !d.items.some((x) => x.title === g.title && x.gap)).map((g, i) => <li key={i}><b>{g.title}</b>: {g.why}</li>)}</ul>}
        {groups.map(([k, v]) => <details key={k.key} className="sb-group" open={v.some((x) => x.gap)}><summary>{MANY[k.key] || k.label} ({v.length}){v.some((x) => x.gap) && <Tag color={v.some((x) => x.gap?.level === 'stop') ? 'red' : 'orange'}>{v.filter((x) => x.gap).length}</Tag>}</summary>
          <ul className="sw-permits">{v.map((x) => <li key={x.ref_id}><div><Link to={x.url}>{x.title}</Link> {x.danger.map((h) => <Tag key={h}>{BURN[h]}</Tag>)}{x.here && <Tag color="blue">on site now</Tag>}<small>{[x.place, x.how_text].filter(Boolean).join('. ')}</small>{x.gap && <small className="sw-loose">{x.gap.text}</small>}</div>
            <Button size="small" onClick={() => off(x)} aria-label={`Take ${x.title} off this site`}>Take off</Button></li>)}</ul></details>)}</>)}
      <AddDialog s={s} kinds={kinds} open={add} onClose={() => setAdd(false)} onDone={done} />
    </div>
  );
}
