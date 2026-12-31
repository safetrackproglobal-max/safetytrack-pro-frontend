// The people on a permit: who does what, and whether induction, certificates and company approval are in order
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Input, Modal, Select, Skeleton, Space, Tag, message } from 'antd';
import { TeamOutlined } from '@ant-design/icons';
import { plannerService } from '../../services/plannerService';
import { errorText } from '../../services/siteSafetyService';
import '../../pages/projectPlanner.css';

const LEVEL = { ok: ['green', 'In order'], warn: ['orange', 'Check'], stop: ['red', 'May not start'] };
export const crewText = (c) => (!c ? 'Crew' : !c.n ? 'No crew named' : `Crew: ${c.n}${c.stop ? `, ${c.stop} may not start` : c.warn ? `, ${c.warn} to check` : ', in order'}`);

export default function PermitCrew({ permitId, onChanged }) {
  const [d, setD] = useState(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(''); const [opts, setOpts] = useState([]); const [q, setQ] = useState(''); const [sel, setSel] = useState([]); const [role, setRole] = useState(null); const [name, setName] = useState('');
  const load = useCallback(() => plannerService.crew(permitId).then((r) => { setD(r); setErr(''); }).catch((e) => setErr(errorText(e))), [permitId]);
  useEffect(() => { load(); }, [load]);
  const can = d?.can_edit;
  useEffect(() => {
    if (!can) return undefined;
    let on = true; const t = setTimeout(() => plannerService.findCrew(permitId, q).then((r) => on && setOpts(r)).catch(() => {}), q ? 300 : 0);
    return () => { on = false; clearTimeout(t); };
  }, [can, q, permitId]);
  if (!d) return err ? <Alert type="error" showIcon message={err} /> : <Skeleton active paragraph={{ rows: 2 }} />;
  const run = async (k, fn) => { setBusy(k); try { setD(await fn()); setSel([]); setName(''); setErr(''); if (onChanged) onChanged(); } catch (e) { setErr(errorText(e)); } setBusy(''); };
  const r = role || d.suggest; const have = new Set(d.crew.map((c) => c.key));
  return (
    <div className="pc" data-testid="permit-crew">
      {!d.crew.length ? <p className="hp-dim">Nobody is named yet. Add the people who do this work, then SafeTrack checks their induction, certificates and company before the start and while the permit runs.</p>
        : <ul className="sw-permits">{d.crew.map((c) => <li key={c.id}><div><b>{c.name}</b> <Tag color={LEVEL[c.level][0]}>{LEVEL[c.level][1]}</Tag><small>{[c.role_name, c.firm].filter(Boolean).join(', ')}</small>{c.reasons.map((x) => <small key={x} className="sw-loose">{x}</small>)}</div>
          {can && <Button size="small" loading={busy === c.id} onClick={() => run(c.id, () => plannerService.removeCrew(permitId, c.id))} aria-label={`Take ${c.name} off the permit`}>Take off</Button>}</li>)}</ul>}
      {can && <div className="pc-add"><label>Who?<Select mode="multiple" value={sel} onChange={setSel} filterOption={false} onSearch={setQ} options={opts.filter((o) => !have.has(o.key)).map((o) => ({ value: o.key, label: o.sub ? `${o.name} (${o.sub})` : o.name }))} placeholder="Employees and contractor workers" aria-label="Who?" style={{ width: '100%' }} /></label>
        <label>Does what?<Select value={r} onChange={setRole} options={d.roles.map((x) => ({ value: x.key, label: x.label }))} aria-label="Does what?" style={{ width: '100%' }} /></label>
        <Button type="primary" disabled={!sel.length} loading={busy === 'add'} onClick={() => run('add', () => plannerService.addCrew(permitId, { people: sel, role: r }))}>Add</Button></div>}
      {can && <details><summary>The person is not in the list</summary><Space wrap style={{ marginTop: 8 }}><Input value={name} maxLength={160} onChange={(e) => setName(e.target.value)} placeholder="Full name" aria-label="Full name" /><Button disabled={name.trim().length < 2} loading={busy === 'name'} onClick={() => run('name', () => plannerService.addCrew(permitId, { name: name.trim(), role: r }))}>Add this name</Button></Space>
        <p className="hp-dim">Nothing can be checked for a typed name. Better: add the person under Contractors or Company users first.</p></details>}
      {!d.certificates && d.crew.length > 0 && <p className="hp-dim">Your company keeps no certificates in SafeTrack yet, so only induction and company approval are checked. Add them under Competence.</p>}
      {err && <Alert type="error" showIcon message={err} style={{ marginTop: 8 }} />}
    </div>
  );
}

export function CrewButton({ permitId, name, crew, onChanged }) {
  const [open, setOpen] = useState(false); const [dirty, setDirty] = useState(false);
  const close = () => { setOpen(false); if (dirty && onChanged) { onChanged(); message.success('Crew saved'); } setDirty(false); };
  return <><Button size="small" icon={<TeamOutlined />} danger={!!crew?.stop} onClick={() => setOpen(true)} aria-label={`Crew of ${name}`}>{crewText(crew)}</Button>
    <Modal open={open} title={`Crew of ${name}`} onCancel={close} footer={<Button type="primary" onClick={close}>Done</Button>} width={680} destroyOnClose className="sw-dialog">{open && <PermitCrew permitId={permitId} onChanged={() => setDirty(true)} />}</Modal></>;
}
