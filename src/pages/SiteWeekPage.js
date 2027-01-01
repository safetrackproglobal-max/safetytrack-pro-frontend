// Look back at one week of a site: alerts per day, how fast people answered, what came back, what to change. For the HSE staff, opened from the Monday message, also printable
import React, { useCallback, useEffect, useState } from 'react';
import { Link, useHistory, useLocation, useParams } from 'react-router-dom';
import { Alert, Button, Input, Modal, Select, Skeleton, Space, Tag, message } from 'antd';
import { CheckOutlined, LeftOutlined, PrinterOutlined, RightOutlined } from '@ant-design/icons';
import { plannerService } from '../services/plannerService';
import { errorText } from '../services/siteSafetyService';
import { count, nice, when } from '../components/planner/planUtil';
import { clock } from '../components/planner/Sites';
import { AlertLanguage, InWords, T } from '../components/common/Words';
import './projectPlanner.css';

const STATE = { overdue: ['red', 'Late'], open: ['blue', 'Open'], awaiting_check: ['cyan', 'Done, check later'], check_due: ['purple', 'Check due'], closed: ['green', 'Closed'], cancelled: ['default', 'Cancelled'] };
const date = (d, o) => new Date(`${d}T12:00:00`).toLocaleDateString(undefined, o);
const plus = (d, n) => { const x = new Date(`${d}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };

/** Stacked bars with the number on top. rows: [{ key, label, title, parts: [[class, number]] }] */
function Bars({ rows, label }) {
  const sum = (r) => r.parts.reduce((n, [, v]) => n + v, 0); const top = Math.max(1, ...rows.map(sum));
  return (
    <div className="sk-bars" role="img" aria-label={`${label}: ${rows.map((r) => r.title).join('; ')}`}>{rows.map((r) => (
      <div key={r.key} title={r.title}><b>{sum(r)}</b><span>{r.parts.filter(([, v]) => v > 0).map(([c, v]) => <i key={c} className={c} style={{ height: `${(100 * v) / top}%` }} />)}</span><small>{r.label}</small></div>))}</div>
  );
}

const Action = ({ a }) => { const [c, t] = STATE[a.state] || ['default', a.state]; return <span className="sk-action"><Tag color={c}>{t}</Tag><Link to={a.url}>{a.number}</Link> {a.owner || 'No owner'}{a.due_date ? `, due ${nice(a.due_date)}` : ''}</span>; };
const Rows = ({ rows, tz }) => <ul className="sw-plain">{rows.map((x) => <li key={x.id}><Link to={`/site-alert/${x.id}`}>{x.title}</Link> <small>{clock(x.at, tz, true)}{x.text ? `, answered after ${x.text}` : ''}{x.note ? `. Reason: ${x.note}` : ''}</small></li>)}</ul>;

function Make({ x, d, onClose, onSave }) {
  const [v, setV] = useState({}); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  useEffect(() => { if (x) { setErr(''); setV({ title: x.text, owner_id: undefined, due_date: plus(d.today, x.priority === 'high' ? 3 : 7) }); } }, [x, d.today]);
  const save = async () => { if (!v.owner_id) { setErr('Choose who does it.'); return; } setBusy(true); try { await onSave({ action: 'capa', key: x.key, ...v }); message.success('Action made. It stands on the site now.'); onClose(); } catch (e) { setErr(errorText(e)); } setBusy(false); };
  return (
    <Modal open={!!x} title="Make it an action" okText="Save" onOk={save} confirmLoading={busy} onCancel={onClose} destroyOnClose>
      <div className="sw-dialog sk-make"><label>What has to be done<Input value={v.title} maxLength={250} onChange={(e) => setV({ ...v, title: e.target.value })} /></label>
        <label htmlFor="sk-who">Who does it</label><Select id="sk-who" aria-label="Who does it" showSearch optionFilterProp="label" value={v.owner_id} placeholder="Choose a person" onChange={(owner_id) => setV({ ...v, owner_id })} options={d.people.map((p) => ({ value: p.id, label: p.name }))} style={{ width: '100%' }} />
        <label>Ready on<Input type="date" min={d.today} value={v.due_date} onChange={(e) => setV({ ...v, due_date: e.target.value })} /></label>
        <p className="hp-dim">The person is told. The action is in the action tracker, and shows in the morning brief of this site when it is late.</p>{err && <Alert type="error" showIcon message={err} />}</div>
    </Modal>
  );
}

export default function SiteWeekPage() {
  const { id } = useParams(); const history = useHistory(); const week = new URLSearchParams(useLocation().search).get('week') || '';
  const [d, setD] = useState(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(''); const [make, setMake] = useState(null); const [note, setNote] = useState(null);
  const load = useCallback(() => plannerService.siteWeek(id, week).then((r) => { setD(r); setErr(''); }).catch((e) => { setD(null); setErr(errorText(e)); }), [id, week]);
  useEffect(() => { setD(null); setErr(''); setNote(null); load(); }, [load]);
  if (!d) return <div className="hp sw-one">{err ? <><Alert type="error" showIcon message={err} description="There is a look back for each week since the site was added, for at most 26 weeks. It is for the HSE staff." /><p><Link to={`/site-week/${Number(id)}`}>Open the last week</Link></p></> : <Skeleton active paragraph={{ rows: 10 }} />}</div>;
  const send = async (v) => setD(await plannerService.addToWeek(id, d.week, v));
  const run = async (k, v, ok) => { setBusy(k); try { await send(v); message.success(ok); if (k === 'note') setNote(null); } catch (e) { message.error(errorText(e)); } setBusy(''); };
  const go = (w) => history.push(`/site-week/${id}?week=${w}`); const a = d.answer; const n = d.alerts;
  const span = `${date(d.week, { day: 'numeric', month: 'long' })} to ${date(d.to, { day: 'numeric', month: 'long', year: 'numeric' })}`;
  return (
    <div className="hp sw-one sb sk" data-testid="site-week"><InWords d={d} load={() => plannerService.siteWeek(id, d.week, true)}>
      <section className="hp-card sb-head">
        <p className="sw-place">{d.project}</p>
        <h1><T t={d.running ? 'This week so far' : 'Look back at the week'} short />: {d.site}</h1>
        <div className="sk-nav"><Button className="no-print" icon={<LeftOutlined />} aria-label="The week before" disabled={!d.prev} onClick={() => go(d.prev)} /><b>{span}</b><Button className="no-print" icon={<RightOutlined />} aria-label="The next week" disabled={!d.next_week} onClick={() => go(d.next_week)} /></div>
        {d.first && <p className="hp-dim">The site was added in this week, so the week is not complete.</p>}
        <ul className="sb-lines">{d.lines.map((l) => <li key={l}><T t={l} /></li>)}</ul>
        {d.carried > 0 && <p>{count(d.carried, 'alert', 'alerts')} from the week before {d.carried === 1 ? 'was' : 'were'} still open at the start.</p>}
        <Space wrap className="no-print">{!d.running && (d.read ? <Tag color="green" icon={<CheckOutlined />}>You have read it</Tag> : <Button type="primary" icon={<CheckOutlined />} loading={busy === 'read'} onClick={() => run('read', { action: 'read' }, 'Recorded')}><T t="I have read it" short /></Button>)}
          <Button icon={<PrinterOutlined />} onClick={() => window.print()}>Print</Button></Space>
      </section>
      {d.last && <section className="hp-card" data-testid="week-last"><h2>Decided the week before</h2>{d.last.note && <p className="se-text">{d.last.note}</p>}{d.last.actions.length > 0 && <ul className="sw-plain">{d.last.actions.map((x) => <li key={x.id}>{x.title}<br /><Action a={x} /></li>)}</ul>}</section>}
      <section className="hp-card"><h2><T t="What to change next week" /></h2>
        {!d.next.length && <p>{n ? 'The records of this week give no reason for a change.' : 'Nothing to change: there is no alert and no open point on record for this week.'}</p>}
        {d.next.length > 0 && <ol className="sk-next">{d.next.map((x) => <li key={x.key} className={x.priority}><div><b><T t={x.text} /></b><small><T t={x.why} /></small>{x.action && <Action a={x.action} />}</div>{!x.action && d.company && <Button className="no-print" onClick={() => setMake(x)} aria-label={`Make it an action: ${x.text}`}>Make it an action</Button>}</li>)}</ol>}
        {d.more_actions.length > 0 && <><h3>Other actions from this week</h3><ul className="sw-plain">{d.more_actions.map((x) => <li key={x.id}>{x.title}<br /><Action a={x} /></li>)}</ul></>}
        <div className="sk-note"><h3><T t="What we decided" /></h3>
          {note === null ? <>{d.note ? <><p className="se-text">{d.note.text}</p><small className="hp-dim">{d.note.by}, {when(d.note.at)}</small></> : <p className="hp-dim">Nothing is written yet.</p>}<div className="no-print"><Button onClick={() => setNote(d.note?.text || '')}>{d.note ? 'Change' : 'Write the decision'}</Button></div></>
            : <div className="no-print"><Input.TextArea autoFocus rows={4} maxLength={1500} value={note} onChange={(e) => setNote(e.target.value)} aria-label="What we decided" placeholder="For example: lifts start at 06:30 next week. The supervisor measures the wind at 10:00 and 13:00." /><Space style={{ marginTop: 8 }}><Button type="primary" loading={busy === 'note'} onClick={() => run('note', { action: 'note', note }, 'Saved')}>Save</Button><Button onClick={() => setNote(null)}>Cancel</Button></Space></div>}</div>
      </section>
      {d.work && <section className="hp-card" data-testid="week-work"><h2>Work on this site</h2><dl className="sw-now sk-three"><div><dt>Done of the planned work</dt><dd>{d.work.activities ? `${d.work.actual}%` : 'no activities'}</dd><small>{d.work.activities ? `${d.work.planned}% planned by today, ${count(d.work.activities, 'activity', 'activities')}` : 'none is put on this site'}</small></div>
          <div><dt>Hours logged this week</dt><dd>{d.work.hours === null ? 'not recorded' : d.work.hours.toLocaleString()}</dd><small>{d.work.log_days ? `log on ${count(d.work.log_days, 'day', 'days')}` : 'no log of this site'}</small></div><div><dt>Most people on a day</dt><dd>{d.work.most === null ? 'not recorded' : d.work.most}</dd><small>from the log of the site</small></div></dl>
        {d.work.done.length > 0 && <><h3>Finished this week</h3><ul className="sw-plain">{d.work.done.slice(0, 12).map((x, i) => <li key={`${x}${i}`}>{x}</li>)}{d.work.done.length > 12 && <li>and {d.work.done.length - 12} more</li>}</ul></>}
        {d.work.problems.length > 0 && <><h3>Problems in the log</h3><ul className="sw-plain">{d.work.problems.map((x) => <li key={x.day}><b>{date(x.day, { weekday: 'long' })}</b>: {x.text}</li>)}</ul></>}</section>}
      {n > 0 && <section className="hp-card"><h2><T t="How many alerts" /></h2>
        <Bars label="Alerts per day" rows={d.days.map((x) => ({ key: x.day, label: date(x.day, { weekday: 'short' }), title: `${date(x.day, { weekday: 'long' })}: ${x.stop} stop suggested, ${x.warn} get ready`, parts: [['warn', x.warn], ['stop', x.stop]] }))} />
        <ul className="sw-key"><li><i className="sk-stop" aria-hidden="true" />Stop suggested ({d.stop})</li><li><i className="sk-warn" aria-hidden="true" />Get ready ({n - d.stop})</li></ul>
        <div className="sk-table"><table><thead><tr><th scope="col">Danger</th><th scope="col">Alerts</th><th scope="col">Days</th>{d.before !== null && <th scope="col">Week before</th>}</tr></thead><tbody>{d.families.map((f) => <tr key={f.family}><th scope="row"><T t={f.name} /></th><td>{f.n}</td><td>{f.on}</td>{d.before !== null && <td>{f.before}</td>}</tr>)}</tbody></table></div></section>}
      {d.trend.length > 1 && d.trend.some((x) => x.n > 0) && <section className="hp-card"><h2>Alerts in the last weeks</h2><Bars label="Alerts per week" rows={d.trend.map((x) => ({ key: x.week, label: date(x.week, { day: 'numeric', month: 'short' }), title: `Week of ${date(x.week, { day: 'numeric', month: 'long' })}: ${count(x.n, 'alert', 'alerts')}`, parts: [['all', x.n]] }))} /><p className="hp-dim">Each bar is a week that starts on the date below it. More alerts can come from the season or from more work, so compare with care.</p></section>}
      {n > 0 && <section className="hp-card" data-testid="week-answers"><h2><T t="How fast people answered" /></h2>
        <dl className="sw-now sk-three"><div><dt>Answered within 15 minutes</dt><dd>{a.in_time} of {a.answered}</dd><small>{a.short > 0 ? `${count(a.short, 'more was', 'more were')} over before 15 minutes, without an answer` : 'of all answered alerts'}</small></div>
          <div><dt>Middle answer time</dt><dd>{a.middle_text || 'none'}</dd><small>half were faster, half slower</small></div>
          <div className={a.missed.length ? 'bad' : ''}><dt>Not answered</dt><dd>{a.missed.length}</dd><small>{a.passed > 0 ? `passed on to the next person ${count(a.passed, 'time', 'times')}` : 'never passed on'}</small></div></dl>
        {a.waiting > 0 && <p>{count(a.waiting, 'new alert waits', 'new alerts wait')} for an answer now.</p>}
        {a.slowest && <><h3>Slowest answer</h3><Rows rows={[a.slowest]} tz={d.tz} /></>}{a.missed.length > 0 && <><h3>Not answered</h3><Rows rows={a.missed} tz={d.tz} /></>}
        <h3>What people decided</h3><p>{[`work stopped: ${d.did.stopped}`, `work went on: ${d.did.continue}`, `acting on it: ${d.did.acting}`].join(', ')}.</p>
        {d.went_on.length > 0 && <Rows rows={d.went_on} tz={d.tz} />}{d.no_restart.length > 0 && <><h3>Work stopped, restart checks not confirmed</h3><Rows rows={d.no_restart} tz={d.tz} /></>}</section>}
      {d.again.length > 0 && <section className="hp-card"><h2><T t="What came back" /></h2><ul className="sw-plain">{d.again.map((x) => <li key={x.family}><b><T t={x.name} /></b><br /><T t={x.text} /></li>)}</ul></section>}
      {d.stuck.length > 0 && <section className="hp-card"><h2><T t="On the morning brief for days" /></h2><ul className="sb-gaps">{d.stuck.map((x) => <li key={`${x.kind}${x.title}`} className={x.still ? x.level : ''}><Tag color={!x.still ? 'green' : x.level === 'stop' ? 'red' : 'orange'}>{x.still ? 'Still open' : 'Gone'}</Tag><div><b>{x.title}</b><small>{x.why}. On {x.days} of {count(x.of, 'brief', 'briefs')}</small></div></li>)}</ul><p className="hp-dim">"Still open" means it stood on the last brief of this week.</p></section>}
      {(d.briefs.sent > 0 || d.blind_text) && <section className="hp-card"><h2>Morning briefs and weather data</h2><p>{d.briefs.sent ? `${count(d.briefs.sent, 'brief was', 'briefs were')} sent. ${d.briefs.read} ${d.briefs.read === 1 ? 'was' : 'were'} confirmed by at least one person.` : 'No morning brief was sent.'}{d.blind_text ? ` There was no fresh weather data for ${d.blind_text}.` : ''}</p></section>}
      {d.read_by.length > 0 && <section className="hp-card"><h2>Read by</h2><ul className="sw-plain">{d.read_by.map((x) => <li key={x.name + x.at}>{x.name} <small>{when(x.at)}</small></li>)}</ul></section>}
      <p className="hp-dim">{d.on ? 'This look back is sent on Monday when there is something to report.' : 'The Monday message is off for this site.'} It comes from the alerts and answers in SafeTrack. A danger that nobody recorded and no service reported is not in it.</p>
      <Space wrap className="no-print">{d.others.map((o) => <Link key={o.id} to={`/site-week/${o.id}?week=${d.week}`}><Button>{o.name} ({o.alerts})</Button></Link>)}<Link to={`/site-brief/${d.site_id}`}>Morning brief</Link><Link to={`/project-planner?id=${d.project_id}&tab=sites`}>All sites of this project</Link></Space>
      <AlertLanguage onChange={load} />
      <Make x={make} d={d} onClose={() => setMake(null)} onSave={send} />
    </InWords></div>
  );
}
