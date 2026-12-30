// Run the project: the plan becomes dated activities. Each day: the work due, talk and safety moment, daily log. Then reports and links to the other modules.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Button, Checkbox, DatePicker, Form, Input, InputNumber, Modal, Popconfirm, Select, Slider, Spin, Table, Tag, message } from 'antd';
import { CopyOutlined, DeleteOutlined, DownloadOutlined, EditOutlined, FileTextOutlined, FlagOutlined, LeftOutlined, LinkOutlined, PlayCircleOutlined, PlusOutlined, RightOutlined, ThunderboltOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { Link } from 'react-router-dom';
import { plannerDownload, plannerService } from '../../services/plannerService';
import { errorText } from '../../services/siteSafetyService';
import ChartBox, { SLOT } from './ChartBox';

const ISO = 'YYYY-MM-DD';
const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const nice = (d) => (d ? dayjs(d).format('D MMM YYYY') : '');
const short = (d) => dayjs(d).format('D MMM');
const stateOf = (a, today) => (a.percent >= 100 ? ['green', 'Done'] : a.blocked ? ['red', 'Blocked'] : a.end < today ? ['orange', 'Late'] : a.percent > 0 ? ['blue', 'In progress'] : a.start <= today ? ['gold', 'Due to start'] : ['default', 'Not started']);

function StartCard({ p, meta, save, busy }) {
  const [on, setOn] = useState(p.start_date ? dayjs(p.start_date) : dayjs());
  const [wd, setWd] = useState([0, 1, 2, 3, 4]);
  if (!p.plan) return <section className="hp-card"><h3>Start the project</h3><p>Make the plan first (Overview). Its phases and activities become your daily work list.</p></section>;
  const n = p.plan.phases.reduce((s, x) => s + Math.max(1, x.activities?.length || 0), 0);
  return (
    <section className="hp-card hp-start" data-testid="planner-start">
      <h3>Start the project</h3>
      <p>The {n} activities of your plan get dates from the first working day. Then you can follow the work here every day:</p>
      <ul className="hp-ul"><li>what must be done today, what is late and what is blocked</li><li>a toolbox talk and a safety moment written from the work of that day</li><li>a daily log, and weekly and monthly reports made from it</li><li>permits, incidents, inspections and other records linked to this project</li></ul>
      <label className="hp-label" htmlFor="hp-start-on">First working day</label><DatePicker id="hp-start-on" value={on} onChange={setOn} allowClear={false} format="D MMM YYYY" />
      <span className="hp-label">Working days</span><Checkbox.Group value={wd} onChange={setWd} options={WEEK.map((label, value) => ({ label, value }))} />
      <div style={{ marginTop: 16 }}><Button type="primary" size="large" icon={<PlayCircleOutlined />} loading={busy} disabled={!meta.pro || !wd.length || p.job.status === 'working'} onClick={() => save(() => plannerService.startSite(p.id, { start_on: on.format(ISO), work_days: wd }), 'The project has started')}>Start the project</Button></div>
      {!meta.pro && <p className="hp-dim">Part of the Pro plan and higher.</p>}
    </section>
  );
}

function ActivityRow({ a, today, locked, save, onEdit, pid }) {
  const [pc, setPc] = useState(a.percent);
  useEffect(() => { setPc(a.percent); }, [a.percent]);
  const put = (v) => save(() => plannerService.saveActivity(pid, a.id, v));
  const [color, label] = stateOf(a, today);
  return (
    <div className="hp-act" data-testid="planner-activity">
      <div><b>{a.title}</b> <Tag color={color}>{label}</Tag><small>{a.phase}. {short(a.start)} to {short(a.end)}{a.owner ? `. ${a.owner}` : ''}{a.note ? `. ${a.note}` : ''}</small></div>
      <div className="hp-act-do"><Slider min={0} max={100} step={5} value={pc} disabled={locked} onChange={setPc} onChangeComplete={(v) => v !== a.percent && put({ percent: v })} ariaLabelForHandle={`Percent done: ${a.title}`} /><span>{pc}%</span>
        <Button size="small" disabled={locked || a.percent === 100} onClick={() => put({ percent: 100 })} aria-label={`Done: ${a.title}`}>Done</Button><Button size="small" type="text" icon={<EditOutlined />} disabled={locked} onClick={() => onEdit(a)} aria-label={`Change ${a.title}`} /></div>
    </div>
  );
}

function DayLog({ day, d, counts, locked, save, pid }) {
  const [form] = Form.useForm();
  useEffect(() => { form.resetFields(); if (d) form.setFieldsValue(d); }, [day, d?.logged, d?.logged_by]); // eslint-disable-line
  const submit = (v) => save(() => plannerService.saveDay(pid, day, { ...Object.fromEntries(['workers', 'hours', ...counts.map((k) => k.key)].map((k) => [k, v[k] ?? null])), weather: v.weather || '', work_done: v.work_done || '', problems: v.problems || '' }), 'Daily log saved');
  return (
    <section className="hp-card" data-testid="planner-log"><h3>Daily log</h3><p className="hp-dim">{d?.logged ? `Saved${d.logged_by ? ` by ${d.logged_by}` : ''}. You can still change it.` : 'Leave a field empty when it was not recorded. It is never counted as zero.'}</p>
      <Form form={form} layout="vertical" onFinish={submit} disabled={locked}>
        <div className="hp-log">
          <Form.Item name="workers" label="Workers"><InputNumber min={0} max={100000} precision={0} /></Form.Item><Form.Item name="hours" label="Hours worked, all people"><InputNumber min={0} max={2000000} /></Form.Item>
          {counts.map((k) => <Form.Item key={k.key} name={k.key} label={k.label}><InputNumber min={0} max={10000} precision={0} /></Form.Item>)}
        </div>
        <Form.Item name="weather" label="Weather"><Input maxLength={200} /></Form.Item>
        <Form.Item name="work_done" label="Work done"><Input.TextArea maxLength={4000} autoSize={{ minRows: 2, maxRows: 8 }} /></Form.Item>
        <Form.Item name="problems" label="Problems and what was done about them"><Input.TextArea maxLength={4000} autoSize={{ minRows: 2, maxRows: 8 }} /></Form.Item>
        <Button type="primary" htmlType="submit">Save the log</Button>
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
          {!t && !can && <p className="hp-dim">{ahead < 0 ? 'No talk was prepared for this day.' : ahead > 7 ? 'A talk can be prepared up to 7 days ahead.' : !pro ? 'Part of the Pro plan and higher.' : 'The project is finished.'}</p>}
          {can && <><p className="hp-dim">Written from the activities of this day, the weather and what went wrong before. Uses one of your monthly questions.</p>
            <div className="hp-send" style={{ borderTop: 0, paddingTop: 0 }}><Input value={topic} maxLength={200} onChange={(e) => setTopic(e.target.value)} placeholder="Topic (optional)" aria-label="Topic of the talk" /><Button type={t ? 'default' : 'primary'} icon={<ThunderboltOutlined />} onClick={() => save(() => plannerService.brief(pid, day, topic))}>{!t ? 'Prepare for this day' : t.given ? 'Prepare another' : 'Write again'}</Button></div></>}
        </>
      )}
    </section>
  );
}

function Edit({ a, phases, onClose, save, pid }) {
  const [form] = Form.useForm();
  useEffect(() => { if (a) { form.resetFields(); form.setFieldsValue({ blocked: false, percent: 0, ...a, dates: a.start ? [dayjs(a.start), dayjs(a.end)] : null }); } }, [a, form]);
  const ok = async () => {
    const { dates, ...v } = await form.validateFields();
    const body = { ...v, owner: v.owner || '', note: v.note || '', start: dates[0].format(ISO), end: dates[1].format(ISO) };
    if (await save(() => (a.id ? plannerService.saveActivity(pid, a.id, body) : plannerService.addActivity(pid, body)), 'Saved')) onClose();
  };
  return (
    <Modal open={!!a} onCancel={onClose} onOk={ok} okText="Save" title={a?.id ? 'Change the activity' : 'Add an activity'} forceRender>
      <Form form={form} layout="vertical">
        <Form.Item name="title" label="Activity" rules={[{ required: true, min: 3, message: 'Give the activity a name' }]}><Input maxLength={300} /></Form.Item>
        <Form.Item name="phase" label="Phase"><Select allowClear options={phases.map((x) => ({ value: x, label: x }))} /></Form.Item>
        <Form.Item name="dates" label="Planned start and end" rules={[{ required: true, message: 'Choose the dates' }]}><DatePicker.RangePicker format="D MMM YYYY" style={{ width: '100%' }} /></Form.Item>
        <Form.Item name="owner" label="Who is responsible"><Input maxLength={120} /></Form.Item>
        <Form.Item name="percent" label="Percent done"><InputNumber min={0} max={100} precision={0} /></Form.Item>
        <Form.Item name="blocked" valuePropName="checked"><Checkbox>The work cannot go on (blocked)</Checkbox></Form.Item>
        <Form.Item name="note" label="Note"><Input.TextArea maxLength={1000} autoSize={{ minRows: 2, maxRows: 6 }} placeholder="For example: waiting for the scaffold tag" /></Form.Item>
      </Form>
    </Modal>
  );
}

function Day({ p, s, meta, locked, save, onEdit }) {
  const [day, setDay] = useState(s.today);
  const d = s.days.find((x) => x.day === day);
  const due = s.activities.filter((a) => (a.percent < 100 ? a.start <= day : a.done_on === day));
  const names = [...new Set(due.map((a) => a.phase))];
  const holds = p.plan ? p.plan.phases.filter((x) => names.includes(x.name) && x.hold_points?.length) : [];
  const risks = p.plan ? [...p.plan.hazards].filter((h) => names.includes(h.phase)).sort((a, b) => b.likelihood * b.severity - a.likelihood * a.severity) : [];
  const permits = [...new Set(risks.map((h) => (h.permit || '').trim()).filter((x) => x && !/^(none|no|n\/a|not (needed|required)|-)\.?$/i.test(x)))];
  const move = (n) => setDay(dayjs(day).add(n, 'day').format(ISO));
  const off = !s.work_days.includes((dayjs(day).day() + 6) % 7);
  return (
    <>
      <div className="hp-daybar"><Button icon={<LeftOutlined />} onClick={() => move(-1)} aria-label="Day before" /><DatePicker value={dayjs(day)} allowClear={false} format="ddd D MMM YYYY" onChange={(v) => setDay(v.format(ISO))} aria-label="Day" /><Button icon={<RightOutlined />} onClick={() => move(1)} aria-label="Next day" />
        {day !== s.today && <Button type="link" onClick={() => setDay(s.today)}>Back to today</Button>}{off && <Tag>Not a working day</Tag>}</div>
      <div className="hp-day">
        <div>
          <section className="hp-card" data-testid="planner-today"><h3>{day === s.today ? 'Work for today' : `Work for ${short(day)}`} ({due.length})</h3>
            {due.length ? due.map((a) => <ActivityRow key={a.id} a={a} today={s.today} locked={locked} save={save} onEdit={onEdit} pid={p.id} />) : <p className="hp-dim">Nothing is planned for this day.</p>}</section>
          <DayLogOrNote day={day} d={d} s={s} locked={locked} save={save} pid={p.id} />
        </div>
        <div>
          <Talk day={day} d={d} s={s} pro={meta.pro} locked={locked} save={save} pid={p.id} />
          {(holds.length > 0 || risks.length > 0) && <section className="hp-card" data-testid="planner-before"><h3>Before the work starts</h3>
            {holds.map((x) => <div key={x.name} className="hp-hold"><b>{x.name}: stop and check first</b><ul className="hp-ul">{x.hold_points.map((h, i) => <li key={i}>{h}</li>)}</ul></div>)}
            {permits.length > 0 && <p><b>Permits in this phase:</b> {permits.join(', ')}. <Link to="/document-management?tab=ptw">Open permits</Link></p>}
            {risks.length > 0 && <><h4>Highest risks now</h4><ul className="hp-ul">{risks.slice(0, 4).map((h) => <li key={h.id}><b>{h.hazard}</b> ({h.activity}). {h.controls?.[0]}</li>)}</ul></>}
          </section>}
          <section className="hp-card"><h3>Record it where it belongs</h3><div className="hp-pick" style={{ marginBottom: 0 }}>{[['/incidents', 'Report an incident'], ['/inspections', 'Do an inspection'], ['/ready-check', 'Ready Check'], ['/site-sign-in', 'Site sign-in'], ['/capa', 'Corrective actions']].map(([to, label]) => <Link key={to} className="hp-chip" to={to}>{label}</Link>)}</div></section>
        </div>
      </div>
    </>
  );
}

const DayLogOrNote = ({ day, d, s, ...rest }) => (day > s.today ? <section className="hp-card"><h3>Daily log</h3><p className="hp-dim">The log opens on the day itself.</p></section> : <DayLog day={day} d={d} counts={s.counts} {...rest} />);

function All({ p, s, locked, save, onEdit }) {
  const [only, setOnly] = useState('all');
  const rows = s.activities.filter((a) => only === 'all' || (only === 'open' ? a.percent < 100 : only === 'late' ? a.percent < 100 && a.end < s.today : only === 'blocked' ? a.blocked && a.percent < 100 : a.percent === 100));
  const curve = s.curve.map((x) => ({ name: short(x.d), planned: x.planned, actual: x.actual }));
  return (
    <>
      {curve.length > 1 && <ChartBox title="Planned and actual progress" head="Date" unit="%" start="lines" max={100} rows={curve} series={[{ key: 'planned', label: 'Planned', color: SLOT[0], dash: '6 4' }, { key: 'actual', label: 'Actual', color: SLOT[1] }]} />}
      <section className="hp-sec" data-testid="planner-activities">
        <div className="hp-sec-head"><Select value={only} onChange={setOnly} style={{ width: 170 }} aria-label="Which activities" options={[['all', 'All activities'], ['open', 'Open'], ['late', 'Late'], ['blocked', 'Blocked'], ['done', 'Done']].map(([value, label]) => ({ value, label }))} />
          <Button icon={<PlusOutlined />} disabled={locked} onClick={() => onEdit({ start: s.today, end: s.today, phase: s.activities[0]?.phase })}>Add an activity</Button></div>
        <Table rowKey="id" size="small" dataSource={rows} pagination={{ pageSize: 25, hideOnSinglePage: true }} scroll={{ x: 900 }} columns={[
          { title: 'Activity', dataIndex: 'title', width: 260, render: (v, a) => <><b>{v}</b>{a.note && <small className="hp-dim" style={{ display: 'block' }}>{a.note}</small>}</> }, { title: 'Phase', dataIndex: 'phase', width: 160 },
          { title: 'Planned', width: 130, render: (_, a) => `${short(a.start)} to ${short(a.end)}` }, { title: 'Done', dataIndex: 'percent', width: 70, render: (v) => `${v}%` }, { title: 'State', width: 110, render: (_, a) => { const [c, l] = stateOf(a, s.today); return <Tag color={c}>{l}</Tag>; } }, { title: 'Responsible', dataIndex: 'owner', width: 120 },
          { title: '', width: 90, fixed: 'right', render: (_, a) => <><Button type="text" size="small" icon={<EditOutlined />} disabled={locked} onClick={() => onEdit(a)} aria-label={`Change ${a.title}`} /><Popconfirm title="Remove this activity?" onConfirm={() => save(() => plannerService.removeActivity(p.id, a.id), 'Removed')}><Button type="text" size="small" icon={<DeleteOutlined />} disabled={locked} aria-label={`Remove ${a.title}`} /></Popconfirm></> }]} />
      </section>
    </>
  );
}

function Reports({ p, s, meta, openDoc, refresh }) {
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
      <div className="hp-pick" role="group" aria-label="Kind of report">{[['weekly_progress', 'Weekly report'], ['monthly_progress', 'Monthly report']].map(([k, label]) => <button type="button" key={k} aria-pressed={kind === k} onClick={() => pick(k)}>{label}</button>)}</div>
      <div className="hp-daybar"><DatePicker.RangePicker value={span} allowClear={false} format="D MMM YYYY" disabledDate={(d) => d.isAfter(today, 'day')} onChange={setSpan} /><Select value={fmt} onChange={setFmt} style={{ width: 140 }} aria-label="File type" options={Object.entries(meta.formats).map(([value, label]) => ({ value, label }))} />
        <Button type="primary" icon={<FileTextOutlined />} loading={busy} disabled={!meta.pro} onClick={make}>Write the report</Button></div>
      <p className="hp-dim">{logged} daily log{logged === 1 ? '' : 's'} in this period.{!logged && ' Without a log the report can only show progress, talks and linked records.'}</p>
      {list.length > 0 && <div className="hp-docs">{list.map((d) => <button type="button" key={d.id} onClick={() => openDoc(d.id)}><FileTextOutlined /><span><b>{d.title}</b><small>{d.job.status === 'working' ? 'Writing' : d.reviewed_by ? 'Reviewed' : 'To review'}</small></span>{d.job.status === 'working' && <Spin size="small" />}</button>)}</div>}
    </section>
  );
}

function Records({ p, s, save }) {
  const [kind, setKind] = useState(null);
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
  return (
    <section className="hp-card" data-testid="planner-links"><h3>Linked records ({s.links.length})</h3><p>Their state is read live from each module and goes into your reports.</p>
      {s.links.map((x) => <div key={`${x.kind}${x.ref_id}`} className="hp-rec"><div><small>{x.label}{x.date ? `, ${nice(x.date)}` : ''}</small><Link to={x.url}>{x.title}</Link></div><Tag color={x.colour}>{x.state || 'No state'}</Tag><Button size="small" type="text" icon={<DeleteOutlined />} aria-label={`Unlink ${x.title}`} onClick={() => save(() => plannerService.unlink(p.id, x.kind, x.ref_id), 'Link removed. The record itself stays.')} /></div>)}
      <div className="hp-pick" style={{ marginTop: 14 }} role="group" aria-label="Add a record">{s.link_kinds.map((k) => <button type="button" key={k.key} aria-pressed={kind === k.key} onClick={() => { setKind(kind === k.key ? null : k.key); setQ(''); }}><PlusOutlined /> {k.label}</button>)}</div>
      {kind && <><Input.Search value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or place" allowClear style={{ maxWidth: 380, marginBottom: 8 }} aria-label="Search records" />
        {err && <Alert type="error" message={err} />}{!found ? <Spin size="small" /> : !found.length ? !err && <p className="hp-dim">No other records of this kind.</p> : found.map((x) => <div key={x.ref_id} className="hp-rec"><div><small>{[x.date && nice(x.date), x.place].filter(Boolean).join(', ')}</small>{x.title} {x.likely && <Tag color="blue">Looks like this project</Tag>}</div><Tag color={x.colour}>{x.state || 'No state'}</Tag><Button size="small" icon={<LinkOutlined />} aria-label={`Link ${x.title}`} onClick={() => save(() => plannerService.link(p.id, kind, x.ref_id), 'Linked')}>Link</Button></div>)}</>}
    </section>
  );
}

export default function SiteRun({ p, meta, site, setSite, openDoc, refresh }) {
  const [view, setView] = useState('day');
  const [edit, setEdit] = useState(null);
  const [busy, setBusy] = useState(false);
  const [move, setMove] = useState(null);
  const writing = !!site?.days?.some((d) => d.job?.status === 'working');
  useEffect(() => {
    if (!writing) return undefined;
    const t = setInterval(() => plannerService.site(p.id).then(setSite).catch(() => {}), 4000);
    return () => clearInterval(t);
  }, [writing, p.id, setSite]);
  const save = useCallback(async (fn, ok) => {
    setBusy(true);
    try { setSite(await fn()); if (ok) message.success(ok); return true; } catch (e) { message.error(errorText(e), 7); return false; } finally { setBusy(false); }
  }, [setSite]);
  const phases = useMemo(() => [...new Set([...(p.plan?.phases || []).map((x) => x.name), ...(site?.activities || []).map((a) => a.phase)])], [p.plan, site]);
  if (!site) return <Spin />;
  if (!site.started_on) return <StartCard p={p} meta={meta} save={save} busy={busy} />;
  const s = site; const locked = !!s.finished_on;
  const open = s.activities.filter((a) => a.percent < 100);
  const late = open.filter((a) => a.end < s.today).length; const stuck = open.filter((a) => a.blocked).length;
  const gap = Math.round((s.actual - s.planned) * 10) / 10;
  return (
    <div data-testid="planner-site">
      <div className="hp-kpis">
        <div><b>{s.actual}%</b><span>done, {s.planned}% planned by today</span><i className="hp-meter" role="img" aria-label={`${s.actual} percent done, ${s.planned} percent planned`}><em style={{ width: `${s.actual}%` }} /><u style={{ insetInlineStart: `${s.planned}%` }} /></i></div>
        <div><b>{Math.abs(gap) < 0.5 ? 'On plan' : `${Math.abs(gap)} points ${gap > 0 ? 'ahead' : 'behind'}`}</b><span>compared with the plan</span></div>
        <div><b>{late}</b><span>late activit{late === 1 ? 'y' : 'ies'}</span></div><div><b>{stuck}</b><span>blocked</span></div>
      </div>
      {locked && <Alert type="success" showIcon message={`Finished on ${nice(s.finished_on)}. The record can be read and downloaded.`} style={{ marginBottom: 12 }} action={<Button size="small" onClick={() => save(() => plannerService.changeSite(p.id, { finished: false }), 'Open again')}>Open again</Button>} />}
      {s.new_in_plan > 0 && !locked && <Alert type="info" showIcon message={`The plan has ${s.new_in_plan} new activit${s.new_in_plan === 1 ? 'y' : 'ies'} since the project started.`} style={{ marginBottom: 12 }} action={<Button size="small" onClick={() => save(() => plannerService.changeSite(p.id, { add_new: true }), 'Added')}>Add to the work list</Button>} />}
      <div className="hp-runbar"><div className="hp-pick" role="group" aria-label="Part of the running project" style={{ marginBottom: 0 }}>{[['day', 'Day by day'], ['all', `All activities (${s.activities.length})`], ['reports', 'Reports'], ['links', `Linked records (${s.links.length})`]].map(([k, label]) => <button type="button" key={k} aria-pressed={view === k} onClick={() => setView(k)}>{label}</button>)}</div>
        <div><Button icon={<DownloadOutlined />} onClick={() => plannerDownload(`/projects/${p.id}/site.xlsx`, `${p.name} site record.xlsx`).catch((e) => message.error(e.message))}>Site record (Excel)</Button>
          {!locked && <><Button onClick={() => setMove(dayjs(s.started_on))}>Move the start</Button><Popconfirm title="Finish the project?" description="The daily work list closes. You can open it again." onConfirm={() => save(() => plannerService.changeSite(p.id, { finished: true }), 'The project is finished')}><Button icon={<FlagOutlined />}>Finish</Button></Popconfirm></>}</div></div>
      {view === 'day' && <Day p={p} s={s} meta={meta} locked={locked} save={save} onEdit={setEdit} />}
      {view === 'all' && <All p={p} s={s} locked={locked} save={save} onEdit={setEdit} />}
      {view === 'reports' && <Reports p={p} s={s} meta={meta} openDoc={openDoc} refresh={refresh} />}
      {view === 'links' && <Records p={p} s={s} save={save} />}
      <Edit a={edit} phases={phases} onClose={() => setEdit(null)} save={save} pid={p.id} />
      <Modal open={!!move} title="Move the start" okText="Move" confirmLoading={busy} onCancel={() => setMove(null)} onOk={async () => { if (await save(() => plannerService.changeSite(p.id, { start_on: move.format(ISO) }), 'Dates moved')) setMove(null); }}><p>Activities that have not begun move with it. Work that has begun keeps its dates.</p>{move && <DatePicker value={move} allowClear={false} format="D MMM YYYY" onChange={setMove} />}</Modal>
    </div>
  );
}
