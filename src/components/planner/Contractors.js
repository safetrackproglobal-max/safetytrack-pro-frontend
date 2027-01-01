// Subcontractors of the project: where each one stands, its preparations, its activities and its own daily log.
import React, { useEffect, useState } from 'react';
import { Alert, AutoComplete, Button, DatePicker, Drawer, Empty, Input, InputNumber, Popconfirm, Select, Tag, message } from 'antd';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { Link } from 'react-router-dom';
import { plannerService } from '../../services/plannerService';
import { saveFirmDay } from '../../services/plannerOffline';
import { errorText } from '../../services/siteSafetyService';
import ChartBox from './ChartBox';
import { ISO, count, live, nice, short, stateOf } from './planUtil';

const EMPTY = { workers: null, hours: null, near_misses: null, work_done: '', problems: '' };

/** Part of the daily log: of one subcontractor, or with send of something else, such as a site. */
export function FirmLog({ c, day, d, pid, locked, setSite, onQueued, wait, near = true, send }) {
  const start = wait?.body || d || EMPTY;
  const [v, setV] = useState(start); const [busy, setBusy] = useState(false); const [clash, setClash] = useState('');
  useEffect(() => { setV(wait?.body || d || EMPTY); setClash(''); }, [day, d?.logged_at, wait?.at]); // eslint-disable-line
  const num = (k, label, step) => <label>{label}<InputNumber min={0} precision={step ? undefined : 0} value={v[k]} disabled={locked} onChange={(x) => setV({ ...v, [k]: x })} aria-label={`${label}, ${c.name}`} /></label>;
  const save = async (force) => {
    setBusy(true);
    const body = { ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, v[k] ?? null])), base: wait?.body?.base ?? d?.logged_at ?? null, ...(force ? { force: true } : {}) };
    try { const r = await (send ? send(body) : saveFirmDay(pid, c.id, day, body)); if (r.queued) { message.info('No signal. Kept on this device and sent when you are back online.', 6); onQueued?.(); } else { setSite(r.site); message.success(`Log of ${c.name} saved`); } setClash(''); } catch (e) { if ((e?.status || e?.response?.status) === 409 && /saved a log/.test(errorText(e))) setClash(errorText(e)); else message.error(errorText(e), 7); }
    setBusy(false);
  };
  return (
    <div className="hp-firmlog" data-testid="planner-firm-log"><b>{c.name}</b> <span className="hp-dim">{wait ? 'Waiting on this device' : d ? `Saved${d.logged_by ? ` by ${d.logged_by}` : ''}` : 'Nothing recorded yet'}</span>
      {clash && <Alert type="warning" message={clash} action={<Button size="small" danger onClick={() => save(true)}>Save mine over it</Button>} />}
      <div className="hp-firmnums">{num('workers', 'Workers')}{num('hours', 'Hours', true)}{near && num('near_misses', 'Near misses')}</div>
      <Input.TextArea autoSize={{ minRows: 1, maxRows: 5 }} maxLength={4000} value={v.work_done || ''} disabled={locked} onChange={(e) => setV({ ...v, work_done: e.target.value })} placeholder="Work done" aria-label={`Work done, ${c.name}`} />
      <Input.TextArea autoSize={{ minRows: 1, maxRows: 5 }} maxLength={4000} value={v.problems || ''} disabled={locked} onChange={(e) => setV({ ...v, problems: e.target.value })} placeholder="Problems" aria-label={`Problems, ${c.name}`} />
      <Button size="small" loading={busy} disabled={locked} onClick={() => save(false)}>Save</Button></div>
  );
}

/** Subcontractors with work or a log on this day. */
export function FirmsOfDay({ s, day, pid, locked, setSite, queue, onQueued }) {
  const has = (c) => c.logs.some((l) => l.day === day) || queue.some((x) => x.kind === 'firm' && x.day === day && x.cid === c.id) || live(s).some((a) => a.contractor_id === c.id && a.start <= day && (a.percent < 100 || a.done_on >= day));
  const list = (s.contractors || []).filter((c) => c.active && has(c));
  if (!list.length) return null;
  return <section className="hp-card" data-testid="planner-firms-day"><h3>Subcontractors ({list.length})</h3><p className="hp-dim">The daily log above counts everybody on site. These figures show the part of each subcontractor and are not added to it.</p>
    {list.map((c) => <FirmLog key={c.id} c={c} day={day} d={c.logs.find((l) => l.day === day)} pid={pid} locked={locked} setSite={setSite} onQueued={onQueued} wait={queue.find((x) => x.kind === 'firm' && x.day === day && x.cid === c.id)} />)}</section>;
}

const STATES = [['pending', 'Pending'], ['blocked', 'Blocked'], ['done', 'Done']].map(([value, label]) => ({ value, label }));

function Detail({ c, s, pid, locked, save, onClose, setSite, queue, onQueued }) {
  const [items, setItems] = useState(c.items); const [text, setText] = useState(''); const [pick, setPick] = useState([]); const [busy, setBusy] = useState(false); const [day, setDay] = useState(s.today);
  useEffect(() => { setItems(c.items); }, [c.items]);
  const mine = live(s).filter((a) => a.contractor_id === c.id); const free = live(s).filter((a) => a.contractor_id !== c.id && a.percent < 100);
  const dirty = JSON.stringify(items) !== JSON.stringify(c.items);
  const set = (i, v) => setItems(items.map((x, n) => (n === i ? { ...x, ...v } : x)));
  const give = async () => {
    setBusy(true); let r = null;
    try { for (const id of pick) r = await plannerService.saveActivity(pid, id, { contractor_id: c.id }); setPick([]); message.success('Assigned'); } catch (e) { message.error(errorText(e)); }
    if (r) setSite(r);
    setBusy(false);
  };
  return (
    <div data-testid="planner-contractor">
      {c.firm && <Alert type={c.firm.status === 'approved' && !c.firm.issues.length ? 'success' : 'warning'} showIcon style={{ marginBottom: 12 }} message={`Contractor register: ${c.firm.status}`} description={c.firm.issues.length ? c.firm.issues.join('. ') : undefined} action={<Link to="/contractors"><Button size="small">Open the register</Button></Link>} />}
      <p className="hp-dim">{[c.trade, c.contact].filter(Boolean).join('. ') || 'No trade or contact recorded.'}</p>
      <h4>Preparations ({c.checks_done} of {c.checks} done)</h4>
      {items.map((x, i) => <div key={x.id || `n${i}`} className="hp-firmcheck"><span>{x.text}{x.status !== 'done' && x.due && x.due < s.today && <Tag color="red" style={{ marginInlineStart: 6 }}>Overdue</Tag>}</span>
        <Select size="small" value={x.status} disabled={locked} options={STATES} onChange={(status) => set(i, { status })} aria-label={`Status: ${x.text}`} /><DatePicker size="small" value={x.due ? dayjs(x.due) : null} disabled={locked} format="D MMM YYYY" placeholder="Due" onChange={(d) => set(i, { due: d ? d.format(ISO) : null })} aria-label={`Due: ${x.text}`} />
        <Button size="small" type="text" icon={<DeleteOutlined />} disabled={locked} onClick={() => setItems(items.filter((_, n) => n !== i))} aria-label={`Remove: ${x.text}`} />
        {(x.status === 'blocked' || x.note) && <Input size="small" value={x.note} disabled={locked} maxLength={500} placeholder={x.status === 'blocked' ? 'What is blocking it?' : 'Note'} onChange={(e) => set(i, { note: e.target.value })} aria-label={`Note: ${x.text}`} />}</div>)}
      {!locked && <div className="hp-daybar" style={{ marginTop: 8 }}><Input value={text} maxLength={300} placeholder="Another preparation" onChange={(e) => setText(e.target.value)} style={{ maxWidth: 300 }} aria-label="Another preparation" /><Button icon={<PlusOutlined />} disabled={text.trim().length < 3 || items.length >= 40} onClick={() => { setItems([...items, { text: text.trim(), status: 'pending', due: null, note: '' }]); setText(''); }}>Add</Button>
        {dirty && <Button type="primary" onClick={() => save(() => plannerService.saveContractor(pid, c.id, { checks: items }), 'Preparations saved')}>Save the preparations</Button>}</div>}
      <h4>Activities ({mine.length})</h4>
      {mine.map((a) => { const [k, l] = stateOf(a, s.today); return <div key={a.id} className="hp-rec"><div>{a.title}<small>{short(a.start)} to {short(a.end)}, {a.percent}% done</small></div><Tag color={k}>{l}</Tag></div>; })}
      {!mine.length && <p className="hp-dim">No activity belongs to this subcontractor yet.</p>}
      {!locked && free.length > 0 && <div className="hp-daybar" style={{ marginTop: 8 }}><Select mode="multiple" value={pick} onChange={setPick} style={{ minWidth: 260, flex: 1 }} maxTagCount={3} optionFilterProp="label" placeholder="Choose activities for this subcontractor" aria-label="Activities to assign" options={free.map((a) => ({ value: a.id, label: a.title }))} /><Button loading={busy} disabled={!pick.length} onClick={give}>Assign</Button></div>}
      <h4>Daily log</h4><div className="hp-daybar"><DatePicker value={dayjs(day)} allowClear={false} format="ddd D MMM YYYY" disabledDate={(d) => d.isAfter(dayjs(s.today), 'day')} onChange={(d) => setDay(d.format(ISO))} aria-label="Day of the log" /></div>
      <FirmLog c={c} day={day} d={c.logs.find((l) => l.day === day)} pid={pid} locked={locked} setSite={setSite} onQueued={onQueued} wait={queue.find((x) => x.kind === 'firm' && x.day === day && x.cid === c.id)} />
      {c.logs.length > 0 && <><h4>Last logs</h4>{c.logs.slice(0, 14).map((l) => <div key={l.day} className="hp-rec"><div><button type="button" className="hp-linkish" onClick={() => setDay(l.day)}>{nice(l.day)}</button><small>{[l.workers !== null && count(l.workers, 'worker'), l.hours !== null && `${l.hours} hours`, l.work_done, l.problems && `Problems: ${l.problems}`].filter(Boolean).join('. ')}</small></div></div>)}</>}
      {!locked && <div className="hp-daybar" style={{ marginTop: 16 }}>{c.active ? <Popconfirm title={c.logs.length ? 'Mark as gone? The daily logs stay in the record.' : 'Remove this subcontractor from the project?'} onConfirm={async () => { if (await save(() => plannerService.removeContractor(pid, c.id), 'Done')) onClose(); }}><Button danger>{c.logs.length ? 'Has left the project' : 'Remove'}</Button></Popconfirm> : <Button onClick={() => save(() => plannerService.saveContractor(pid, c.id, { active: true }), 'Back on the project')}>Works here again</Button>}</div>}
    </div>
  );
}

export default function Contractors({ s, pid, locked, save, setSite, queue, onQueued }) {
  const [name, setName] = useState(''); const [open, setOpen] = useState(null);
  const list = s.contractors || []; const c = list.find((x) => x.id === open);
  const firm = (s.firms || []).find((f) => f.name.toLowerCase() === name.trim().toLowerCase());
  const add = async () => { if (await save(() => plannerService.addContractor(pid, firm ? { firm_id: firm.id } : { name }), 'Added')) setName(''); };
  const used = new Set(list.map((x) => x.name.toLowerCase()));
  const rows = list.filter((x) => x.activities > 0).map((x) => ({ name: x.name, planned: x.planned, actual: x.actual }));
  return (
    <div data-testid="planner-contractors">
      <section className="hp-card"><h3>Subcontractors ({list.filter((x) => x.active).length})</h3><p>Each one has its own preparations, activities and daily log, so you see who is behind and who does not write a log.</p>
        {!locked && <div className="hp-daybar"><AutoComplete value={name} onChange={setName} style={{ minWidth: 280 }} maxLength={160} placeholder="Name, or choose from your contractor register" aria-label="Subcontractor" options={(s.firms || []).filter((f) => !used.has(f.name.toLowerCase())).map((f) => ({ value: f.name }))} filterOption={(q, o) => o.value.toLowerCase().includes(q.toLowerCase())} /><Button type="primary" icon={<PlusOutlined />} disabled={name.trim().length < 2} onClick={add}>Add</Button>{firm && <Tag color="blue">From your contractor register</Tag>}</div>}</section>
      {!list.length && <Empty description="No subcontractors yet." />}
      {rows.length > 0 && <ChartBox title="Done against planned, by subcontractor" head="Subcontractor" unit="%" max={100} long rows={rows} series={[{ key: 'planned', label: 'Planned by today', color: '#9db7d4' }, { key: 'actual', label: 'Done', color: '#257de0' }]} />}
      <div className="hp-firms">{list.map((x) => (
        <article key={x.id} className={`hp-card${x.active ? '' : ' hp-gone'}`} data-testid="planner-firm"><h4>{x.name}</h4><p className="hp-dim">{x.trade || 'Trade not recorded'}{x.active ? '' : '. Has left the project'}</p>
          <div className="hp-badges">{x.days_behind > 0 ? <Tag color="red">{count(x.days_behind, 'working day')} behind</Tag> : x.activities > 0 && (x.planned > 0 || x.actual > 0 ? <Tag color="green">On plan</Tag> : <Tag>No work due yet</Tag>)}{x.late.length > 0 && <Tag color="orange">{count(x.late.length, 'late activity', 'late activities')}</Tag>}{x.blocked > 0 && <Tag color="red">{x.blocked} blocked</Tag>}{x.checks_late > 0 && <Tag color="red">{count(x.checks_late, 'overdue preparation')}</Tag>}{x.firm && (x.firm.status !== 'approved' || x.firm.issues.length > 0) && <Tag color="orange">Register: {x.firm.status === 'approved' ? x.firm.issues[0] : x.firm.status}</Tag>}</div>
          <dl><dt>Activities</dt><dd>{x.activities ? `${x.finished} of ${x.activities} finished, ${x.actual}% done, ${x.planned}% planned` : 'None assigned'}</dd><dt>Preparations</dt><dd>{x.checks_done} of {x.checks} done</dd><dt>Daily log</dt><dd>{x.work_days ? `${x.log_days} of ${count(x.work_days, 'working day')}` : 'No work due yet'}{x.last_log ? `, last ${short(x.last_log)}` : ''}</dd></dl>
          <Button size="small" onClick={() => setOpen(x.id)} aria-label={`Open ${x.name}`}>Open</Button></article>))}</div>
      <Drawer open={!!c} onClose={() => setOpen(null)} width={Math.min(720, window.innerWidth)} title={c?.name}>{c && <Detail key={c.id} c={c} s={s} pid={pid} locked={locked} save={save} setSite={setSite} queue={queue} onQueued={onQueued} onClose={() => setOpen(null)} />}</Drawer>
    </div>
  );
}
