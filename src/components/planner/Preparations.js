// "x of y preparations done": every document, permit, training line, firm and facility of the plan with status, owner and due date.
import React, { useEffect, useMemo, useState } from 'react';
import { AutoComplete, Button, DatePicker, Drawer, Empty, Input, Select, Tag, message } from 'antd';
import dayjs from 'dayjs';
import { plannerService } from '../../services/plannerService';
import { errorText } from '../../services/siteSafetyService';
import { ISO, nice, prepRows } from './planUtil';

const STATES = [['pending', 'Pending', 'gold'], ['blocked', 'Blocked', 'red'], ['done', 'Done', 'green']];

function Row({ r, p, people, onProject, locked }) {
  const [v, setV] = useState(r); const [busy, setBusy] = useState(false); const [edit, setEdit] = useState(false);
  useEffect(() => { setV(r); }, [r.status, r.owner, r.due, r.note]); // eslint-disable-line
  const late = r.status !== 'done' && r.due && r.due < dayjs().format(ISO);
  const save = async (next) => {
    setBusy(true);
    try { const x = await plannerService.prep(p.id, r.id, { status: next.status, owner: next.owner || '', due: next.due || null, note: next.note || '' }); onProject({ ...p, prep: x.prep, progress: x.progress }); setEdit(false); } catch (e) { message.error(errorText(e)); setV(r); }
    setBusy(false);
  };
  return (
    <div className="hp-prep" data-testid="planner-prep-row">
      <div><small>{r.kind}</small><b>{r.name}</b><small>{r.owner ? `Owner: ${r.owner}` : 'No owner'}{r.due ? `, due ${nice(r.due)}` : ', no due date'}{r.note ? `. ${r.note}` : ''} {late && <Tag color="red">Overdue</Tag>}</small></div>
      <div><Select value={v.status} disabled={locked || busy} style={{ width: 116 }} aria-label={`Status: ${r.name}`} onChange={(status) => { const n = { ...v, status }; setV(n); save(n); }} options={STATES.map(([value, label]) => ({ value, label }))} />
        <Button size="small" type="text" disabled={locked} onClick={() => setEdit(!edit)} aria-label={`Owner and date: ${r.name}`}>{edit ? 'Close' : 'Owner, date'}</Button></div>
      {edit && <div className="hp-prep-edit"><AutoComplete value={v.owner} maxLength={120} onChange={(owner) => setV({ ...v, owner })} options={people.map((x) => ({ value: x.name }))} filterOption={(q, o) => o.value.toLowerCase().includes(q.toLowerCase())} placeholder="Owner" aria-label="Owner" />
        <DatePicker value={v.due ? dayjs(v.due) : null} onChange={(d) => setV({ ...v, due: d ? d.format(ISO) : '' })} format="D MMM YYYY" placeholder="Due date" aria-label="Due date" /><Input value={v.note} maxLength={500} onChange={(e) => setV({ ...v, note: e.target.value })} placeholder={v.status === 'blocked' ? 'Why is it blocked?' : 'Note'} aria-label="Note" />
        <Button type="primary" loading={busy} onClick={() => save(v)}>Save</Button></div>}
    </div>
  );
}

export default function Preparations({ open, onClose, p, people, onProject, locked }) {
  const [only, setOnly] = useState('all');
  const rows = useMemo(() => prepRows(p), [p]);
  const n = (s) => rows.filter((r) => r.status === s).length;
  const list = rows.filter((r) => only === 'all' || r.status === only);
  return (
    <Drawer open={open} onClose={onClose} width={Math.min(720, window.innerWidth)} title={`Preparations: ${n('done')} of ${rows.length} done`}>
      <div data-testid="planner-preparations"><p className="hp-dim">From the documents, permits, training, subcontractors and welfare of your plan. A document you reviewed here counts as done.</p>
        <div className="hp-pick" role="group" aria-label="Which preparations">{[['all', 'All', rows.length], ...STATES.map(([k, label]) => [k, label, n(k)])].map(([k, label, c]) => <button type="button" key={k} aria-pressed={only === k} onClick={() => setOnly(k)}>{label} <i>{c}</i></button>)}</div>
        {list.length ? list.map((r) => <Row key={r.id} r={r} p={p} people={people} onProject={onProject} locked={locked} />) : <Empty description="Nothing here." />}</div>
    </Drawer>
  );
}
