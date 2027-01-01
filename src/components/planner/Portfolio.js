// All open projects on one page for the manager: what needs attention, progress, time line, risky work coming up, projects not started
import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Button, Skeleton, Tag, message } from 'antd';
import { DownloadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { plannerDownload, plannerService } from '../../services/plannerService';
import { errorText } from '../../services/siteSafetyService';
import { needParts } from '../../services/replyShape';
import { count, nice, short } from './planUtil';
import SiteScores from './SiteScores';

const num = (v) => (v === null || v === undefined ? 'Not recorded' : Number(v).toLocaleString());
const START = { draft: ['default', 'No plan yet'], review: ['orange', 'Plan to review'], ready: ['cyan', 'Ready to start'] };
const FEW = 8;

function TimeLine({ rows, today }) {
  const all = rows.filter((r) => r.start && r.end);
  if (!all.length) return null;
  const lo = dayjs(all.map((r) => r.start).sort()[0]); const last = [...all.map((r) => r.end), today].sort().pop();
  const span = Math.max(1, dayjs(last).diff(lo, 'day')); const at = (d) => Math.max(0, Math.min(100, (100 * dayjs(d).diff(lo, 'day')) / span));
  return (
    <section className="hp-card" data-testid="portfolio-time"><h2>Time line</h2>
      <p className="hp-dim">The blue part is the work done. The dark line is today.</p>
      <div className="hp-pf-time">{all.map((r) => {
        const left = at(r.start); const width = Math.max(1, at(r.end) - left);
        return <div key={r.id}><span>{r.name}</span><div className="hp-pf-track" role="img" aria-label={`${r.name}: ${nice(r.start)} to ${nice(r.end)}, ${r.waiting ? 'not started' : `${r.actual}% done`}`}>
          <i className={r.waiting ? 'wait' : ''} style={{ insetInlineStart: `${left}%`, width: `${width}%` }}>{!r.waiting && <em style={{ width: `${r.actual}%` }} />}</i><u style={{ insetInlineStart: `${at(today)}%` }} /></div></div>;
      })}</div>
      <div className="hp-pf-ends"><small>{nice(lo)}</small><small>{nice(last)}</small></div></section>
  );
}

export default function Portfolio({ onNew }) {
  const [o, setO] = useState(null);
  const [err, setErr] = useState('');
  const [all, setAll] = useState(false);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => plannerService.overview().then((d) => { setO(needParts(d, 'running', 'waiting', 'attention', 'coming', 'totals', 'today')); setErr(''); }).catch((e) => setErr(errorText(e, 'The overview could not be loaded.'))), []);
  useEffect(() => { load(); }, [load]);
  if (!o) return err ? <Alert type="error" showIcon message={err} action={<Button size="small" onClick={load}>Try again</Button>} /> : <Skeleton active paragraph={{ rows: 8 }} />;
  if (!o.running.length && !o.waiting.length) return <section className="hp-card"><h2>No open projects</h2><p>Projects appear here as soon as you create them.</p>{onNew && <Button type="primary" onClick={onNew}>New project</Button>}</section>;
  const t = o.totals; const hurt = t.lost_time === null && t.medical === null ? null : (t.lost_time || 0) + (t.medical || 0);
  const tiles = [['Running', t.running], ['Not started', t.waiting], ['Workers, last logs', t.workers], ['Hours worked', t.hours], ['Stopped work', t.blocked || 0, t.blocked > 0], ['Late activities', t.late || 0, t.late > 0], ['Medical or lost time injuries', hurt, hurt > 0]];
  const shown = all ? o.attention : o.attention.slice(0, FEW);
  const file = async () => { setBusy(true); try { await plannerDownload('/overview?fmt=xlsx', `All projects ${o.today}.xlsx`); } catch (e) { message.error(e.message); } setBusy(false); };
  return (
    <div data-testid="portfolio">
      <div className="hp-top"><p className="hp-dim">All open projects on {nice(o.today)}. Figures come from the plans and daily logs.</p><Button icon={<DownloadOutlined />} loading={busy} onClick={file}>Excel</Button></div>
      <dl className="hp-pf-tiles">{tiles.map(([k, v, bad]) => <div key={k} className={bad ? 'bad' : ''}><dt>{k}</dt><dd className={v === null || v === undefined ? 'none' : ''}>{num(v)}</dd></div>)}</dl>
      <section className="hp-card" data-testid="portfolio-attention"><h2>Needs attention{o.attention.length > 0 && ` (${o.attention.length})`}</h2>
        {o.attention.length === 0 ? <p>Nothing is stopped, late or missing.</p> : <ul className="hp-pf-list">{shown.map((x) => <li key={`${x.project_id}${x.kind}${x.text}`}><Tag color={x.level === 'stop' ? 'red' : 'orange'}>{x.level === 'stop' ? 'Urgent' : 'Look at it'}</Tag><div><Link to={x.link}>{x.project}</Link><span>{x.text}</span></div></li>)}</ul>}
        {o.attention.length > FEW && <Button type="link" style={{ paddingInline: 0 }} onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${o.attention.length}`}</Button>}
        <p className="hp-dim">Stopped work is what a person marked as blocked. Holds from weather, ground or permits are inside each project.</p></section>
      {o.running.length > 0 && <section className="hp-pf-cards" aria-label="Running projects">{o.running.map((r) => (
        <article key={r.id} className="hp-card" data-testid="portfolio-project"><h3><Link to={`/project-planner?id=${r.id}&tab=site`}>{r.name}</Link></h3><p className="hp-dim">{[r.client, r.location].filter(Boolean).join(' · ') || 'No client or site given'}</p>
          <div><b>{r.actual}% done</b> <small>{r.planned}% planned</small><span className="hp-meter" aria-hidden="true"><em style={{ width: `${r.actual}%` }} /><u style={{ insetInlineStart: `${r.planned}%` }} /></span></div>
          <p className="hp-pf-tags">{r.blocked > 0 && <Tag color="red">{r.blocked} stopped</Tag>}{r.late > 0 && <Tag color="orange">{r.late} late</Tag>}{r.high_risks > 0 && <Tag color="volcano">{count(r.high_risks, 'high risk')} now</Tag>}{r.days_behind > 0 && <Tag color="orange">{count(r.days_behind, 'working day')} behind</Tag>}{!r.blocked && !r.late && !r.days_behind && <Tag color="green">On plan</Tag>}</p>
          <dl><dt>Planned end</dt><dd>{r.end ? `${nice(r.end)}${r.days_to_go < 0 ? `, ${count(-r.days_to_go, 'day')} over` : `, ${count(r.days_to_go, 'day')} left`}` : 'Not set'}</dd>
            <dt>Workers</dt><dd>{r.last_log ? `${r.workers === null ? 'Not recorded' : r.workers} (log of ${short(r.last_log)})` : 'No daily log yet'}</dd>
            <dt>Hours worked</dt><dd>{num(r.hours)}</dd><dt>Near misses</dt><dd>{num(r.near_misses)}</dd>
            {r.spent !== null && <><dt>HSE cost</dt><dd>{Math.round(r.spent).toLocaleString()}{r.budget !== null && ` of ${Math.round(r.budget).toLocaleString()}`} {r.currency || ''}</dd></>}</dl></article>))}</section>}
      <SiteScores />
      <TimeLine today={o.today} rows={[...o.running, ...o.waiting.map((w) => ({ ...w, waiting: true }))]} />
      {o.running.length > 0 && <section className="hp-card" data-testid="portfolio-coming"><h2>Work with a permit or a check that starts in the next 14 days</h2>
        {o.coming.length === 0 ? <p>None.</p> : <ul className="hp-pf-list">{o.coming.map((x) => <li key={`${x.project_id}${x.title}${x.start}`}><b>{short(x.start)}</b><div><Link to={`/project-planner?id=${x.project_id}&tab=site`}>{x.title}</Link><span>{[x.project, x.area, x.permit && `permit: ${x.permit}`, x.needs_check && 'Ready Check', x.people && count(x.people, 'person', 'people'), x.owner].filter(Boolean).join(' · ')}</span></div>{x.blocked && <Tag color="red">Stopped</Tag>}</li>)}</ul>}
        {o.coming_total > o.coming.length && <p className="hp-dim">The first {o.coming.length} of {o.coming_total}.</p>}</section>}
      {o.waiting.length > 0 && <section className="hp-card" data-testid="portfolio-waiting"><h2>Not started ({o.waiting.length})</h2><ul className="hp-pf-list">{o.waiting.map((x) => <li key={x.id}><Tag color={START[x.state][0]}>{START[x.state][1]}</Tag><div><Link to={`/project-planner?id=${x.id}`}>{x.name}</Link>
        <span>{x.start ? `${x.days_to_start < 0 ? 'Was planned for' : 'Starts'} ${nice(x.start)}` : 'No start date'}{x.client ? ` · ${x.client}` : ''}</span></div></li>)}</ul></section>}
    </div>
  );
}
