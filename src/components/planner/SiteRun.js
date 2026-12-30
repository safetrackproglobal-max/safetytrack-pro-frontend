// Run the project: the plan becomes dated activities. Each day: the work due, what stops it, PPE, talk, daily log with photos. Then look-ahead, reports, links and close-out.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Button, Checkbox, DatePicker, Form, Input, InputNumber, Modal, Popconfirm, Select, Spin, Switch, Table, Tag, message } from 'antd';
import { CopyOutlined, DeleteOutlined, DownloadOutlined, EditOutlined, FileTextOutlined, FlagOutlined, LeftOutlined, LinkOutlined, PlayCircleOutlined, PlusOutlined, RightOutlined, SafetyOutlined, ThunderboltOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { Link, useLocation } from 'react-router-dom';
import { plannerDownload, plannerService } from '../../services/plannerService';
import { drop, flush, force, forget, keep, kept, refreshKept, saveDay, waiting } from '../../services/plannerOffline';
import { errorText } from '../../services/siteSafetyService';
import { ActivityRow, BlockedList, EditActivity, Holds } from './Activity';
import ChartBox from './ChartBox';
import Closeout from './Closeout';
import LookAhead from './LookAhead';
import Photos from './Photos';
import Reason from './Reason';
import { ISO, count, curveRows, isStopped, live, nice, short, stateOf, stockOf } from './planUtil';

const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const VIEWS = ['day', 'ahead', 'all', 'reports', 'links', 'close'];

function StartCard({ p, meta, save, busy, toReview }) {
  const [on, setOn] = useState(p.start_date ? dayjs(p.start_date) : dayjs());
  const [wd, setWd] = useState([0, 1, 2, 3, 4]);
  if (!p.plan) return <section className="hp-card"><h3>Start the project</h3><p>Make the plan first (Overview). Its phases and activities become your daily work list.</p></section>;
  const n = p.plan.phases.reduce((s, x) => s + Math.max(1, x.activities?.length || 0), 0);
  return (
    <section className="hp-card hp-start" data-testid="planner-start">
      <h3>Start the project</h3>
      {!p.plan_review && <Alert type="warning" showIcon style={{ marginBottom: 12 }} message="Nobody has reviewed this plan yet" description="A competent person should check it against the site, the law and the client's rules before work starts from it." action={<Button size="small" onClick={toReview}>Review the plan</Button>} />}
      <p>The {n} activities of your plan get dates from the first working day. Then you can follow the work here every day:</p>
      <ul className="hp-ul"><li>what must be done today, what is late and what is blocked</li><li>a toolbox talk and a safety moment written from the work of that day</li><li>a daily log with photos, and weekly and monthly reports made from it</li><li>permits, incidents, inspections and other records linked to this project</li></ul>
      <label className="hp-label" htmlFor="hp-start-on">First working day</label><DatePicker id="hp-start-on" value={on} onChange={setOn} allowClear={false} format="D MMM YYYY" />
      <span className="hp-label">Working days</span><Checkbox.Group value={wd} onChange={setWd} options={WEEK.map((label, value) => ({ label, value }))} />
      <div style={{ marginTop: 16 }}><Button type="primary" size="large" icon={<PlayCircleOutlined />} loading={busy} disabled={!meta.pro || !wd.length || p.job.status === 'working'} onClick={() => save(() => plannerService.startSite(p.id, { start_on: on.format(ISO), work_days: wd }), 'The project has started')}>Start the project</Button></div>
      {!meta.pro && <p className="hp-dim">Part of the Pro plan and higher.</p>}
    </section>
  );
}

function DayLog({ day, d, counts, locked, setSite, pid, onQueued, draft }) {
  const [form] = Form.useForm(); const [busy, setBusy] = useState(false); const [clash, setClash] = useState(null);
  useEffect(() => { form.resetFields(); form.setFieldsValue(draft?.body || d || {}); setClash(null); }, [day, d?.logged_at, draft?.at]); // eslint-disable-line
  const send = async (body) => {
    setBusy(true);
    try {
      const r = await saveDay(pid, day, body);
      if (r.queued) { message.info('No signal. The log is kept on this device and sent when you are back online.', 6); onQueued(); } else { setSite(r.site); message.success('Daily log saved'); }
      setClash(null);
    } catch (e) { if ((e?.status || e?.response?.status) === 409 && /saved a log/.test(errorText(e))) setClash({ body, text: errorText(e) }); else message.error(errorText(e), 7); }
    setBusy(false);
  };
  const submit = (v) => send({ ...Object.fromEntries(['workers', 'hours', ...counts.map((k) => k.key)].map((k) => [k, v[k] ?? null])), supervisor: v.supervisor || '', weather: v.weather || '', work_done: v.work_done || '', problems: v.problems || '', base: draft?.body?.base ?? d?.logged_at ?? null });
  const reload = async () => { try { setSite(await plannerService.site(pid)); setClash(null); } catch (e) { message.error(errorText(e)); } };
  return (
    <section className="hp-card" data-testid="planner-log"><h3>Daily log</h3><p className="hp-dim">{draft ? 'Waiting on this device until you have signal.' : d?.logged ? `Saved${d.logged_by ? ` by ${d.logged_by}` : ''}. You can still change it.` : 'Leave a field empty when it was not recorded. It is never counted as zero.'}</p>
      {clash && <Alert type="warning" showIcon style={{ marginBottom: 12 }} message={clash.text} action={<div className="hp-daybar" style={{ marginBottom: 0 }}><Button size="small" onClick={reload}>Show the saved log</Button><Button size="small" danger loading={busy} onClick={() => send({ ...clash.body, force: true })}>Save mine over it</Button></div>} />}
      <Form form={form} layout="vertical" onFinish={submit} disabled={locked}>
        <Form.Item name="supervisor" label="Supervisor of the day"><Input maxLength={160} /></Form.Item>
        <div className="hp-log">
          <Form.Item name="workers" label="Workers"><InputNumber min={0} max={100000} precision={0} /></Form.Item><Form.Item name="hours" label="Hours worked, all people"><InputNumber min={0} max={2000000} /></Form.Item>
          {counts.map((k) => <Form.Item key={k.key} name={k.key} label={k.label}><InputNumber min={0} max={10000} precision={0} /></Form.Item>)}
        </div>
        <Form.Item name="weather" label="Weather"><Input maxLength={200} /></Form.Item>
        <Form.Item name="work_done" label="Work done"><Input.TextArea maxLength={4000} autoSize={{ minRows: 2, maxRows: 8 }} /></Form.Item>
        <Form.Item name="problems" label="Problems and what was done about them"><Input.TextArea maxLength={4000} autoSize={{ minRows: 2, maxRows: 8 }} /></Form.Item>
        <Button type="primary" htmlType="submit" loading={busy}>Save the log</Button>
      </Form></section>
  );
}

function Talk({ day, d, s, pro, locked, save, pid }) {
  const [topic, setTopic] = useState('');
  const ahead = dayjs(day).diff(dayjs(s.today), 'day');
  const can = ahead >= 0 && ahead <= 7 && !locked && pro;
  const t = d?.talk; const m = d?.moment;
  const copy = async () => { try { await navigator.clipboard.writeText(`${m.title}\n\n${m.text}${m.question ? `\n\n${m.question}` : ''}`); message.success('Copied'); } catch (e) { message.error('Your browser did not allow copying. Select the text instead.'); } };
  return (
    <section className="hp-card" data-testid="planner-talk"><h3>Toolbox talk and safety moment</h3>
      {t && <div className="hp-talk"><div><b>{t.title}</b> {t.given ? <Tag color="green">Given to {t.people} {t.people === 1 ? 'person' : 'people'}</Tag> : <Tag color="orange">Not given yet</Tag>}</div>
        <div><Link to={`/toolbox-talks?id=${t.id}`}>Open, print or read aloud</Link>{!t.given && <Link to={`/toolbox-talks?id=${t.id}&deliver=1`}>Record attendance</Link>}</div></div>}
      {m && <div className="hp-moment"><h4>Safety moment: {m.title}</h4><p>{m.text}</p>{m.question && <p><b>Ask the crew:</b> {m.question}</p>}<Button size="small" icon={<CopyOutlined />} onClick={copy}>Copy</Button></div>}
      {d?.job?.status === 'working' ? <div className="hp-working" role="status"><Spin size="small" /> {d.job.step || 'Writing'}. About a minute.</div> : (
        <>
          {d?.job?.status === 'failed' && <Alert type="error" showIcon message={d.job.error} style={{ marginBottom: 10 }} />}
          {!t && !can && <p className="hp-dim">{ahead < 0 ? 'No talk was prepared for this day.' : ahead > 7 ? 'A talk can be prepared up to 7 days ahead.' : !pro ? 'Part of the Pro plan and higher.' : 'Not possible now.'}</p>}
          {can && <><p className="hp-dim">Written from the activities of this day, the weather and what went wrong before. Uses one of your monthly questions.</p>
            <div className="hp-send" style={{ borderTop: 0, paddingTop: 0 }}><Input value={topic} maxLength={200} onChange={(e) => setTopic(e.target.value)} placeholder="Topic (optional)" aria-label="Topic of the talk" /><Button type={t ? 'default' : 'primary'} icon={<ThunderboltOutlined />} onClick={() => save(() => plannerService.brief(pid, day, topic))}>{!t ? 'Prepare for this day' : t.given ? 'Prepare another' : 'Write again'}</Button></div></>}
        </>
      )}
    </section>
  );
}

function PpeToday({ p, due, go }) {
  const ids = new Set(due.flatMap((a) => a.needs?.ppe || [])); const totals = Object.fromEntries((p.ppe_totals?.rows || []).map((r) => [r.id, r]));
  const rows = (p.plan?.ppe || []).filter((r) => ids.has(r.id));
  if (!rows.length) return null;
  return (
    <section className="hp-card" data-testid="planner-ppe-today"><h3>PPE needed ({rows.length})</h3>
      {rows.map((r) => { const [c, l] = stockOf(r, totals[r.id]); return <div key={r.id} className="hp-rec"><div>{r.item}<small>{r.who}{r.in_stock !== null && r.in_stock !== undefined ? `. ${r.in_stock.toLocaleString()} in stock, ${totals[r.id]?.first_issue?.toLocaleString()} needed for the first issue` : ''}</small></div><Tag color={c}>{l}</Tag></div>; })}
      <button type="button" className="hp-linkish" onClick={() => go('ppe')}>Enter the stock in the PPE tab</button></section>
  );
}

function Day({ p, s, meta, locked, offline, save, setSite, onEdit, setAsk, onLink, go, queue, onQueued }) {
  const [day, setDay] = useState(s.today);
  const d = s.days.find((x) => x.day === day);
  const acts = live(s);
  const due = acts.filter((a) => (a.percent < 100 ? a.start <= day : a.done_on === day));
  const names = [...new Set(due.map((a) => a.phase))];
  const holds = p.plan ? p.plan.phases.filter((x) => names.includes(x.name) && x.hold_points?.length) : [];
  const risks = p.plan ? [...p.plan.hazards].filter((h) => names.includes(h.phase)).sort((a, b) => b.likelihood * b.severity - a.likelihood * a.severity) : [];
  const move = (n) => setDay(dayjs(day).add(n, 'day').format(ISO));
  const off = !s.work_days.includes((dayjs(day).day() + 6) % 7);
  const closed = !!s.finished_on; const photos = queue.filter((x) => x.kind === 'photo' && x.day === day).length;
  return (
    <>
      <div className="hp-daybar"><Button icon={<LeftOutlined />} onClick={() => move(-1)} aria-label="Day before" /><DatePicker value={dayjs(day)} allowClear={false} format="ddd D MMM YYYY" onChange={(v) => setDay(v.format(ISO))} aria-label="Day" /><Button icon={<RightOutlined />} onClick={() => move(1)} aria-label="Next day" />
        {day !== s.today && <Button type="link" onClick={() => setDay(s.today)}>Back to today</Button>}{off && <Tag>Not a working day</Tag>}</div>
      <div className="hp-day">
        <div>
          <section className="hp-card" data-testid="planner-today"><h3>{day === s.today ? 'Work for today' : `Work for ${short(day)}`} ({due.length})</h3>
            {due.length ? due.map((a) => <ActivityRow key={a.id} a={a} today={s.today} locked={locked} save={save} onEdit={onEdit} pid={p.id} setAsk={setAsk} onLink={onLink} />) : <p className="hp-dim">Nothing is planned for this day.</p>}</section>
          {day > s.today ? <section className="hp-card"><h3>Daily log</h3><p className="hp-dim">The log opens on the day itself.</p></section>
            : <><DayLog day={day} d={d} counts={s.counts} locked={closed} setSite={setSite} pid={p.id} onQueued={onQueued} draft={queue.find((x) => x.kind === 'day' && x.day === day)} />
              <Photos day={day} s={s} pid={p.id} locked={closed} offline={offline} setSite={setSite} onQueued={onQueued} />{photos > 0 && <p className="hp-dim">{count(photos, 'photo waits', 'photos wait')} on this device.</p>}</>}
        </div>
        <div>
          <Talk day={day} d={d} s={s} pro={meta.pro} locked={locked} save={save} pid={p.id} />
          <PpeToday p={p} due={due.filter((a) => a.percent < 100)} go={go} />
          {(holds.length > 0 || risks.length > 0) && <section className="hp-card" data-testid="planner-before"><h3>Before the work starts</h3>
            {holds.map((x) => <div key={x.name} className="hp-hold"><b>{x.name}: stop and check first</b><ul className="hp-ul">{x.hold_points.map((h, i) => <li key={i}>{h}</li>)}</ul></div>)}
            {risks.length > 0 && <><h4>Highest risks now</h4><ul className="hp-ul">{risks.slice(0, 4).map((h) => <li key={h.id}><b>{h.hazard}</b> ({h.activity}). {h.controls?.[0]}</li>)}</ul></>}
          </section>}
          <section className="hp-card"><h3>Record it where it belongs</h3><div className="hp-pick" style={{ marginBottom: 0 }}>{[['/incidents', 'Report an incident'], ['/inspections', 'Do an inspection'], ['/ready-check', 'Ready Check'], ['/site-sign-in', 'Site sign-in'], ['/capa', 'Corrective actions']].map(([to, label]) => <Link key={to} className="hp-chip" to={to}>{label}</Link>)}</div></section>
        </div>
      </div>
    </>
  );
}

function All({ p, s, locked, save, onEdit, setAsk, only, setOnly }) {
  const rows = s.activities.filter((a) => (only === 'cancelled' ? a.cancelled : !a.cancelled && (only === 'all' || (only === 'open' ? a.percent < 100 : only === 'late' ? (s.schedule?.late || []).includes(a.id) : only === 'blocked' ? isStopped(a, s.today) : a.percent === 100))));
  const c = curveRows(s);
  return (
    <>
      {c.rows.length > 1 && <ChartBox title="Planned and actual progress" head="Date" unit="%" start="lines" max={100} rows={c.rows} today={c.today} series={c.series} note={c.series.length > 2 ? 'Original plan is baseline 1, recorded when the project started.' : undefined} />}
      <section className="hp-sec" data-testid="planner-activities">
        <div className="hp-sec-head"><Select value={only} onChange={setOnly} style={{ width: 170 }} aria-label="Which activities" options={[['all', 'All activities'], ['open', 'Open'], ['late', 'Late'], ['blocked', 'Blocked'], ['done', 'Done'], ['cancelled', 'Cancelled']].map(([value, label]) => ({ value, label }))} />
          <Button icon={<PlusOutlined />} disabled={locked} onClick={() => onEdit({ start: s.today, end: s.today, phase: s.activities[0]?.phase })}>Add an activity</Button></div>
        <Table rowKey="id" size="small" dataSource={rows} pagination={{ pageSize: 25, hideOnSinglePage: true }} scroll={{ x: 1080 }} columns={[
          { title: 'Activity', dataIndex: 'title', width: 280, render: (v, a) => <><b>{v}</b>{(a.note || a.cancel_reason) && <small className="hp-dim" style={{ display: 'block' }}>{a.cancelled ? `Cancelled: ${a.cancel_reason}` : a.note}</small>}{!a.cancelled && <Holds a={a} pid={p.id} locked={locked} save={save} setAsk={setAsk} />}</> }, { title: 'Phase', dataIndex: 'phase', width: 150 },
          { title: 'Planned', width: 130, render: (_, a) => `${short(a.start)} to ${short(a.end)}` }, { title: 'Done', dataIndex: 'percent', width: 64, render: (v) => `${v}%` }, { title: 'State', width: 110, render: (_, a) => { const [k, l] = stateOf(a, s.today); return <Tag color={k}>{l}</Tag>; } }, { title: 'Responsible', dataIndex: 'owner', width: 120 }, { title: 'Area', dataIndex: 'area', width: 100 },
          { title: '', width: 90, fixed: 'right', render: (_, a) => <><Button type="text" size="small" icon={<EditOutlined />} disabled={locked} onClick={() => onEdit(a)} aria-label={`Change ${a.title}`} /><Popconfirm title="Remove this activity?" description="Work that will not be done is better cancelled with a reason: it then stays in the record." onConfirm={() => save(() => plannerService.removeActivity(p.id, a.id), 'Removed')}><Button type="text" size="small" icon={<DeleteOutlined />} disabled={locked} aria-label={`Remove ${a.title}`} /></Popconfirm></> }]} />
      </section>
    </>
  );
}

function Reports({ p, s, meta, openDoc, refresh, toClose }) {
  const today = dayjs(s.today);
  const [kind, setKind] = useState('weekly_progress');
  const [span, setSpan] = useState([today.subtract(6, 'day'), today]);
  const [fmt, setFmt] = useState('docx');
  const [busy, setBusy] = useState(false);
  const pick = (k) => { setKind(k); setSpan(k === 'weekly_progress' ? [today.subtract(6, 'day'), today] : [today.date() < 8 ? today.subtract(1, 'month').startOf('month') : today.startOf('month'), today.date() < 8 ? today.subtract(1, 'month').endOf('month') : today]); };
  const list = p.documents.filter((d) => ['weekly_progress', 'monthly_progress'].includes(d.kind));
  const logged = s.days.filter((d) => d.logged && d.day >= span[0].format(ISO) && d.day <= span[1].format(ISO)).length;
  const make = async () => {
    setBusy(true);
    try { const d = await plannerService.report(p.id, { kind, first: span[0].format(ISO), last: span[1].format(ISO), fmt }); refresh(); openDoc(d.id); } catch (e) { message.error(errorText(e), 8); }
    setBusy(false);
  };
  return (
    <section className="hp-card" data-testid="planner-reports"><h3>Weekly and monthly reports</h3>
      <p>The figures come from your log, activities, talks and linked records. The AI writes the text around them and never changes a number.</p>
      <div className="hp-pick" role="group" aria-label="Kind of report">{[['weekly_progress', 'Weekly report'], ['monthly_progress', 'Monthly report']].map(([k, label]) => <button type="button" key={k} aria-pressed={kind === k} onClick={() => pick(k)}>{label}</button>)}<button type="button" onClick={toClose}>Close-out report</button></div>
      <div className="hp-daybar"><DatePicker.RangePicker value={span} allowClear={false} format="D MMM YYYY" disabledDate={(d) => d.isAfter(today, 'day')} onChange={setSpan} /><Select value={fmt} onChange={setFmt} style={{ width: 140 }} aria-label="File type" options={Object.entries(meta.formats).map(([value, label]) => ({ value, label }))} />
        <Button type="primary" icon={<FileTextOutlined />} loading={busy} disabled={!meta.pro} onClick={make}>Write the report</Button></div>
      <p className="hp-dim">{logged} daily log{logged === 1 ? '' : 's'} in this period.{!logged && ' Without a log the report can only show progress, talks and linked records.'}</p>
      {list.length > 0 && <div className="hp-docs">{list.map((d) => <button type="button" key={d.id} onClick={() => openDoc(d.id)}><FileTextOutlined /><span><b>{d.title}</b><small>{d.job.status === 'working' ? 'Writing' : d.reviewed_by ? 'Reviewed' : 'To review'}</small></span>{d.job.status === 'working' && <Spin size="small" />}</button>)}</div>}
    </section>
  );
}

function Records({ p, s, save, first, clear }) {
  const [kind, setKind] = useState(first ? 'permit' : null);
  const [q, setQ] = useState('');
  const [found, setFound] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    if (!kind) return undefined;
    let on = true; setFound(null); setErr('');
    const t = setTimeout(() => plannerService.findRecords(p.id, kind, q).then((r) => on && setFound(Array.isArray(r) ? r : [])).catch((e) => { if (on) { setFound([]); setErr(errorText(e)); } }), q ? 350 : 0);
    return () => { on = false; clearTimeout(t); };
  }, [kind, q, p.id, s.links.length]);
  if (!s.can_link) return <section className="hp-card"><h3>Linked records</h3><p>Permits, incidents and inspections belong to a company account. Your account has no company yet.</p></section>;
  const target = first && ['permit', 'ready_check'].includes(kind) ? first : null;
  const add = async (x) => { if (await save(() => plannerService.link(p.id, kind, x.ref_id, target ? target.id : undefined), 'Linked')) clear(); };
  return (
    <section className="hp-card" data-testid="planner-links"><h3>Linked records ({s.links.length})</h3><p>Their state is read live from each module and goes into your reports. A permit or Ready Check that belongs to one activity also decides if that activity can go on.</p>
      {s.links.map((x) => <div key={`${x.kind}${x.ref_id}`} className="hp-rec"><div><small>{x.label}{x.date ? `, ${nice(x.date)}` : ''}</small><Link to={x.url}>{x.title}</Link>
        {['permit', 'ready_check'].includes(x.kind) && <Select size="small" className="hp-for" value={x.activity_id ?? 0} aria-label={`Activity of ${x.title}`} showSearch optionFilterProp="label" onChange={(v) => save(() => plannerService.link(p.id, x.kind, x.ref_id, v || null), 'Saved')} options={[{ value: 0, label: 'Whole project' }, ...live(s).map((a) => ({ value: a.id, label: a.title }))]} />}</div>
        <Tag color={x.colour}>{x.state || 'No state'}</Tag><Button size="small" type="text" icon={<DeleteOutlined />} aria-label={`Unlink ${x.title}`} onClick={() => save(() => plannerService.unlink(p.id, x.kind, x.ref_id), 'Link removed. The record itself stays.')} /></div>)}
      <div className="hp-pick" style={{ marginTop: 14 }} role="group" aria-label="Add a record">{s.link_kinds.map((k) => <button type="button" key={k.key} aria-pressed={kind === k.key} onClick={() => { setKind(kind === k.key ? null : k.key); setQ(''); }}><PlusOutlined /> {k.label}</button>)}</div>
      {target && <Alert type="info" style={{ marginBottom: 8 }} message={`The next one you link belongs to: ${target.title}`} action={<Button size="small" onClick={clear}>Whole project instead</Button>} />}
      {kind && <><Input.Search value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or place" allowClear style={{ maxWidth: 380, marginBottom: 8 }} aria-label="Search records" />
        {err && <Alert type="error" message={err} />}{!found ? <Spin size="small" /> : !found.length ? !err && <p className="hp-dim">No other records of this kind.</p> : found.map((x) => <div key={x.ref_id} className="hp-rec"><div><small>{[x.date && nice(x.date), x.place].filter(Boolean).join(', ')}</small>{x.title} {x.likely && <Tag color="blue">Looks like this project</Tag>}</div><Tag color={x.colour}>{x.state || 'No state'}</Tag><Button size="small" icon={<LinkOutlined />} aria-label={`Link ${x.title}`} onClick={() => add(x)}>Link</Button></div>)}</>}
    </section>
  );
}

const Kpi = ({ big, text, onClick, bad, children, label }) => (onClick ? <button type="button" onClick={onClick} aria-label={label} className={bad ? 'hp-bad' : ''}><b>{big}</b><span>{text}</span>{children}</button> : <div className={bad ? 'hp-bad' : ''}><b>{big}</b><span>{text}</span>{children}</div>);

export default function SiteRun({ p, meta, site, setSite, openDoc, refresh, go, offline, toReview }) {
  const ask0 = new URLSearchParams(useLocation().search).get('show');
  const [view, setView] = useState(ask0 === 'late' ? 'all' : VIEWS.includes(ask0) ? ask0 : 'day');
  const [only, setOnly] = useState(ask0 === 'late' ? 'late' : 'all');
  const [blocked, setBlocked] = useState(ask0 === 'blocked');
  const [edit, setEdit] = useState(null); const [ask, setAsk] = useState(null); const [forAct, setForAct] = useState(null);
  const [busy, setBusy] = useState(false); const [move, setMove] = useState(null);
  const [queue, setQueue] = useState([]); const [onDevice, setOnDevice] = useState(false);
  useEffect(() => { if (ask0 === 'blocked') setBlocked(true); if (ask0 === 'late') { setView('all'); setOnly('late'); } }, [ask0]);
  const writing = !!site?.days?.some((d) => d.job?.status === 'working');
  useEffect(() => {
    if (!writing) return undefined;
    const t = setInterval(() => plannerService.site(p.id).then(setSite).catch(() => {}), 4000);
    return () => clearInterval(t);
  }, [writing, p.id, setSite]);
  const look = useCallback(async () => { setQueue(await waiting(p.id)); setOnDevice(!!(await kept(p.id))); }, [p.id]);
  const send = useCallback(async () => {
    const r = await flush(p.id);
    if (r.site) { setSite(r.site); message.success(`${count(r.sent, 'item')} sent from this device`); }
    look();
  }, [p.id, setSite, look]);
  useEffect(() => { look(); send(); window.addEventListener('online', send); return () => window.removeEventListener('online', send); }, [look, send]);
  useEffect(() => { if (site?.started_on && !offline) refreshKept(p.id, { project: p, site, meta }); }, [p, site, meta, offline]);
  const save = useCallback(async (fn, ok) => {
    setBusy(true);
    try { setSite(await fn()); if (ok) message.success(ok); return true; } catch (e) { message.error(errorText(e), 7); return false; } finally { setBusy(false); }
  }, [setSite]);
  const phases = useMemo(() => [...new Set([...(p.plan?.phases || []).map((x) => x.name), ...(site?.activities || []).map((a) => a.phase)])], [p.plan, site]);
  const areas = useMemo(() => [...new Set((site?.activities || []).map((a) => a.area).filter(Boolean))], [site]);
  if (!site) return <Spin />;
  if (!site.started_on) return <StartCard p={p} meta={meta} save={async (...a) => { const r = await save(...a); if (r) refresh(); return r; }} busy={busy} toReview={toReview} />;
  const s = site; const locked = !!s.finished_on || offline;
  const acts = live(s); const stuck = acts.filter((a) => isStopped(a, s.today)).length;
  const { late = [], days_behind: behind = 0 } = s.schedule || {};
  const gap = Math.round((s.actual - s.planned) * 10) / 10;
  const slip = [late.length && count(late.length, 'activity', 'activities'), behind && count(behind, 'working day')].filter(Boolean).join(' / ');
  const short_ = p.ppe_totals?.short || 0; const uncounted = p.ppe_totals?.uncounted || 0; const refused = queue.filter((x) => x.error);
  const toggle = async (on) => { try { if (on) await keep(p.id, { project: p, site: s, meta }); else await forget(p.id); setOnDevice(on); message.success(on ? 'Kept on this device. Open it here without signal to write the log.' : 'Removed from this device'); } catch (e) { message.error(e?.message || 'This browser cannot keep projects for offline use.'); } };
  const add = () => setAsk({ title: `Add ${count(s.new_in_plan, 'new activity', 'new activities')} to the work list`, ok: 'Add them', warn: 'Adding these will update the plan baseline. The original baseline is preserved in Versions & audit.', text: 'Your name, the time and the reason are recorded.', fields: [{ name: 'reason', label: 'Why are they added?', rows: 2 }], run: (v) => save(() => plannerService.changeSite(p.id, { add_new: true, reason: v.reason }), 'Added. A new baseline is recorded.') });
  const reopen = () => setAsk({ title: 'Open the project again', ok: 'Open again', run: async (v) => { const r = await save(() => plannerService.changeSite(p.id, { finished: false, reason: v.reason }), 'Open again'); if (r) refresh(); return r; } });
  const moveOk = async () => { if (move.reason.trim().length < 3) { message.error('Give the reason'); return; } if (await save(() => plannerService.changeSite(p.id, { start_on: move.on.format(ISO), reason: move.reason }), 'Dates moved. A new baseline is recorded.')) setMove(null); };
  return (
    <div data-testid="planner-site">
      {refused.map((x) => <Alert key={x.id} type="error" showIcon style={{ marginBottom: 12 }} message={`The ${x.kind === 'day' ? 'log' : 'photo'} of ${short(x.day)} was not accepted: ${x.error}`} action={<div className="hp-daybar" style={{ marginBottom: 0 }}>{x.kind === 'day' && <Button size="small" onClick={async () => { await force(x); send(); }}>Save mine anyway</Button>}<Popconfirm title="Throw away the copy on this device?" onConfirm={async () => { await drop(x.id); look(); }}><Button size="small" danger>Discard</Button></Popconfirm></div>} />)}
      {queue.length > refused.length && <Alert type="info" showIcon style={{ marginBottom: 12 }} message={`${count(queue.length - refused.length, 'item waits', 'items wait')} on this device to be sent`} action={<Button size="small" onClick={send}>Send now</Button>} />}
      <div className="hp-kpis">
        <Kpi big={`${s.actual}%`} text={`done, ${s.planned}% planned by today`}><i className="hp-meter" role="img" aria-label={`${s.actual} percent done, ${s.planned} percent planned`}><em style={{ width: `${s.actual}%` }} /><u style={{ insetInlineStart: `${s.planned}%` }} /></i></Kpi>
        {slip ? <Kpi bad big={`Behind by ${slip}`} text={late.length ? 'see the late activities' : `${Math.abs(gap)} points behind the plan`} onClick={() => { setOnly(late.length ? 'late' : 'open'); setView('all'); }} label="Behind the plan: show the activities" /> : <Kpi big={gap >= 0.5 ? `${gap} points ahead` : 'On plan'} text="compared with the plan" />}
        <Kpi bad={stuck > 0} big={stuck} text={stuck ? 'blocked, see why' : 'blocked'} onClick={() => setBlocked(true)} label={`${stuck} blocked: show the list`} />
        <Kpi bad={s.high_risks?.length > 0} big={s.high_risks?.length || 0} text="open high risks today" onClick={() => go('risks', 'today')} label="Open high risks today: show them" />
        <Kpi bad={short_ > 0} big={short_} text={`PPE items short${uncounted ? `, ${uncounted} not counted` : ''}`} onClick={() => go('ppe', 'short')} label="PPE items short: show them" />
      </div>
      <p className="hp-dim hp-explain">Progress counts each activity by its planned working days and percent done. Ahead means more work is done than planned by today.</p>
      {s.finished_on && <Alert type="success" showIcon message={`Closed on ${nice(s.finished_on)}. The record can be read and downloaded.`} style={{ marginBottom: 12 }} action={!offline && <Button size="small" onClick={reopen}>Open again</Button>} />}
      {s.new_in_plan > 0 && !locked && <Alert type="info" showIcon message={`The plan has ${s.new_in_plan} new activit${s.new_in_plan === 1 ? 'y' : 'ies'} since the project started.`} style={{ marginBottom: 12 }} action={<Button size="small" onClick={add}>Add to the work list</Button>} />}
      <div className="hp-runbar"><div className="hp-pick" role="group" aria-label="Part of the running project" style={{ marginBottom: 0 }}>{[['day', 'Day by day'], ['ahead', 'Next two weeks'], ['all', `All activities (${acts.length})`], ['reports', 'Reports'], ['links', `Linked records (${s.links.length})`], ['close', 'Close-out']].map(([k, label]) => <button type="button" key={k} aria-pressed={view === k} onClick={() => setView(k)}>{label}</button>)}</div>
        <div><Link to="/today"><Button icon={<SafetyOutlined />}>Open Today on site</Button></Link><Button icon={<DownloadOutlined />} disabled={offline} onClick={() => plannerDownload(`/projects/${p.id}/site.xlsx`, `${p.name} site record.xlsx`).catch((e) => message.error(e.message))}>Site record (Excel)</Button>
          {!locked && <><Button onClick={() => setMove({ on: dayjs(s.started_on), reason: '' })}>Move the start</Button><Button icon={<FlagOutlined />} onClick={() => setView('close')}>Finish</Button></>}</div></div>
      {view === 'day' && !s.finished_on && <div className="hp-keep"><Switch size="small" checked={onDevice} onChange={toggle} disabled={offline} aria-label="Keep this project on this device" /><span>Keep this project on this device, so the daily log and photos also work without signal. Do not use it on a shared device.</span></div>}
      {view === 'day' && <Day p={p} s={s} meta={meta} locked={locked} offline={offline} save={save} setSite={setSite} onEdit={setEdit} setAsk={setAsk} onLink={(a) => { setForAct(a); setView('links'); }} go={go} queue={queue} onQueued={look} />}
      {view === 'ahead' && <LookAhead p={p} s={s} go={go} />}
      {view === 'all' && <All p={p} s={s} locked={locked} save={save} onEdit={setEdit} setAsk={setAsk} only={only} setOnly={setOnly} />}
      {view === 'reports' && <Reports p={p} s={s} meta={meta} openDoc={openDoc} refresh={refresh} toClose={() => setView('close')} />}
      {view === 'links' && <Records key={forAct?.id || 0} p={p} s={s} save={save} first={forAct} clear={() => setForAct(null)} />}
      {view === 'close' && <Closeout p={p} s={s} meta={meta} locked={locked} save={save} setAsk={setAsk} openDoc={openDoc} refresh={refresh} />}
      <EditActivity a={edit} phases={phases} people={meta.people || []} areas={areas} onClose={() => setEdit(null)} save={save} pid={p.id} />
      <BlockedList open={blocked} onClose={() => setBlocked(false)} rows={acts} today={s.today} locked={locked} save={save} pid={p.id} setAsk={setAsk} />
      <Reason ask={ask} onClose={() => setAsk(null)} />
      <Modal open={!!move} title="Move the start" okText="Move" confirmLoading={busy} onCancel={() => setMove(null)} onOk={moveOk}>{move && <><p>Activities that have not begun move with it. Work that has begun keeps its dates. The original baseline is kept.</p><DatePicker value={move.on} allowClear={false} format="D MMM YYYY" onChange={(on) => setMove({ ...move, on })} aria-label="New first working day" />
        <label className="hp-label" htmlFor="hp-move-why">Reason</label><Input id="hp-move-why" value={move.reason} maxLength={1000} onChange={(e) => setMove({ ...move, reason: e.target.value })} /></>}</Modal>
    </div>
  );
}
