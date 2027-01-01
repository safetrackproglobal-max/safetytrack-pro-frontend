// Public, read-only view of one project for the client: /project-view/<token>. Shows only the parts the company chose. Not indexed.
import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Result, Skeleton, Table, Tag } from 'antd';
import dayjs from 'dayjs';
import { apiGet } from '../services/api';
import ChartBox from '../components/planner/ChartBox';
import { curveRows, nice, short } from '../components/planner/planUtil';
import { riskBand } from '../components/planner/SectionTable';
import './projectPlanner.css';

const val = (v) => (v === null || v === undefined || v === '' ? <span className="hp-dim">Not recorded</span> : v);

export default function ProjectViewPage() {
  const { token } = useParams();
  const [s, setS] = useState({ loading: true });
  useEffect(() => {
    let robots = document.querySelector('meta[name="robots"]');
    if (!robots) { robots = document.createElement('meta'); robots.name = 'robots'; document.head.appendChild(robots); }
    robots.content = 'noindex, nofollow';
    document.title = 'Project view | SafeTrack Pro';
    let live = true;
    apiGet(`/public/project/${encodeURIComponent(token)}`).then((r) => live && setS({ d: r.data })).catch((e) => live && setS({ error: e?.data?.error || e?.response?.data?.error || 'This link is not valid.' }));
    return () => { live = false; };
  }, [token]);
  const d = s.d;
  if (s.loading) return <main className="hp-page"><Skeleton active paragraph={{ rows: 8 }} /></main>;
  if (s.error || !d?.name) return <main className="hp-page"><section className="hp-card"><Result status="warning" title={s.error || 'This link is not valid.'} /></section></main>;
  const today = dayjs().format('YYYY-MM-DD'); const c = d.progress ? curveRows({ curve: d.progress.curve, today }) : null;
  return (
    <main className="hp-page" data-testid="project-view">
      <header className="hp-card"><h1 style={{ fontSize: 26 }}>{d.name}</h1>
        <p className="hp-dim">{[d.company, d.location, d.start && `${nice(d.start)}${d.end ? ` to ${nice(d.end)}` : ''}`].filter(Boolean).join(', ')}</p>
        <p>Shared with <b>{d.client_name}</b>. Read only. Last change {nice(d.updated_at)}. This link works until {nice(d.expires_at)}.</p>
        {d.plan_version > 0 && (d.reviewed ? <Tag color="green">Plan version {d.reviewed.version} reviewed{d.reviewed.name ? ` by ${d.reviewed.name}` : ''}, {d.reviewed.role}, {nice(d.reviewed.at)}</Tag> : <Tag color="orange">Plan version {d.plan_version}, not reviewed yet</Tag>)}</header>
      {d.progress && <><div className="hp-kpis"><div><b>{d.progress.actual}%</b><span>done, {d.progress.planned}% planned by today</span></div><div><b>{d.progress.activities.filter((a) => a.percent === 100).length} of {d.progress.activities.length}</b><span>activities finished</span></div></div>
        <p className="hp-dim hp-explain">Progress counts each activity by its planned working days and percent done.</p>
        {c.rows.length > 1 && <ChartBox title="Planned and actual progress" head="Date" unit="%" start="lines" max={100} rows={c.rows} today={c.today} series={c.series} />}
        <section className="hp-sec"><h2 style={{ fontSize: 18 }}>Activities</h2><Table rowKey={(_, i) => i} size="small" dataSource={d.progress.activities} pagination={{ pageSize: 25, hideOnSinglePage: true }} scroll={{ x: 700 }} columns={[{ title: 'Activity', dataIndex: 'title', width: 240 }, { title: 'Phase', dataIndex: 'phase', width: 150 }, { title: 'Planned', width: 140, render: (_, a) => `${short(a.start)} to ${short(a.end)}` }, { title: 'Done', width: 70, render: (_, a) => `${a.percent}%` },
          ...(d.show.includes('names') ? [{ title: 'Responsible', dataIndex: 'owner', width: 130 }] : []), ...(d.show.includes('problems') ? [{ title: 'Blocked', dataIndex: 'blocked', width: 180 }] : [])]} /></section></>}
      {d.sites && <section className="hp-sec" data-testid="view-sites"><h2 style={{ fontSize: 18 }}>Safety of the sites, last 4 weeks</h2>{!d.sites.length ? <p className="hp-dim">No sites yet.</p> : <div className="pv-sites">{d.sites.map((x, i) => (
        <article key={i} className="hp-card"><h3>{x.name}</h3><p className="hp-dim">{x.kind}. {x.watched ? `Weather, fire, flood and ground are watched ${x.hours === 'day and night' ? x.hours : `from ${x.hours}`}.` : 'Live watch is off.'}</p>
          <dl>{x.score !== undefined && <><dt>Score</dt><dd>{x.score === null ? 'Too few records' : `${x.score} of 100`}</dd></>}<dt>Danger alerts</dt><dd>{x.alerts}{x.families.length > 0 && <small>{x.families.map((f) => `${f.name} ${f.n}`).join(', ')}</small>}</dd>{x.stopped > 0 && <><dt>Work stopped after an alert</dt><dd>{x.stopped} {x.stopped === 1 ? 'time' : 'times'}</dd></>}
            <dt>Morning briefs sent</dt><dd>{x.briefs}</dd><dt>Inspections done</dt><dd>{x.inspections}{x.inspection_mean !== undefined && x.inspection_mean !== null && <small>mean result {x.inspection_mean}%</small>}</dd><dt>Permits used</dt><dd>{x.permits}{x.permit_bad > 0 && <small>{x.permit_bad} not in order</small>}</dd><dt>Hours logged</dt><dd>{val(x.worked)}</dd><dt>Emergency plan</dt><dd>{x.plan_ready ? 'Complete' : 'Not complete yet'}</dd>
            {x.open !== undefined && <><dt>Alerts open now</dt><dd>{x.open}</dd><dt>Answers</dt><dd>{x.answers || 'No alert to answer'}</dd><dt>Actions</dt><dd>{x.actions ? `${x.actions} open, ${x.actions_late} late` : 'None open'}</dd></>}{x.incidents !== undefined && <><dt>Incidents</dt><dd>{x.incidents}{x.serious > 0 && <small>{x.serious} serious</small>}</dd><dt>Near misses</dt><dd>{x.near}</dd></>}</dl></article>))}</div>}
        <p className="hp-dim">Counted from the records of the company. Zero means that nothing was recorded.{d.sites.some((x) => x.score !== undefined) ? ' The score follows fixed rules over these records. It does not predict accidents.' : ''}</p></section>}
      {d.summary && <section className="hp-card"><h2 style={{ fontSize: 18 }}>The HSE plan</h2><p>{d.summary}</p></section>}
      {d.phases?.length > 0 && <section className="hp-sec"><h2 style={{ fontSize: 18 }}>Phases</h2><div className="hp-phases">{d.phases.map((x) => <article key={x.name} style={{ borderTopColor: '#1561c9' }}><h3 style={{ fontSize: 15 }}>{x.name}</h3><p className="hp-dim">Week {x.start_week}, {x.duration_weeks} week{x.duration_weeks === 1 ? '' : 's'}</p>{x.hold_points?.length > 0 && <div className="hp-hold"><b>Stop and check first</b><ul>{x.hold_points.map((h) => <li key={h}>{h}</li>)}</ul></div>}</article>)}</div></section>}
      {d.risks?.length > 0 && <section className="hp-sec"><h2 style={{ fontSize: 18 }}>Risks and controls</h2><Table rowKey={(_, i) => i} size="small" dataSource={d.risks} pagination={{ pageSize: 15, hideOnSinglePage: true }} scroll={{ x: 860 }} columns={[{ title: 'Activity', dataIndex: 'activity', width: 160 }, { title: 'Hazard', dataIndex: 'hazard', width: 190 }, { title: 'Before', width: 100, render: (_, h) => { const [w, k] = riskBand(h.likelihood * h.severity); return <Tag color={k}>{h.likelihood * h.severity} {w}</Tag>; } }, { title: 'Controls', width: 300, render: (_, h) => <ul className="hp-ul">{(h.controls || []).map((x) => <li key={x}>{x}</li>)}</ul> }, { title: 'After', width: 100, render: (_, h) => { const [w, k] = riskBand(h.likelihood_after * h.severity_after); return <Tag color={k}>{h.likelihood_after * h.severity_after} {w}</Tag>; } }]} /></section>}
      {(d.permits?.length > 0 || d.ppe?.length > 0) && <section className="hp-sec hp-two"><div><h2 style={{ fontSize: 18 }}>Permits</h2><ul>{(d.permits || []).map((x) => <li key={x.permit}><b>{x.permit}</b>: {x.when}</li>)}</ul></div><div><h2 style={{ fontSize: 18 }}>PPE</h2><ul>{(d.ppe || []).map((x, i) => <li key={i}><b>{x.item}</b>: {x.activity}</li>)}</ul></div></section>}
      {d.log && <section className="hp-sec"><h2 style={{ fontSize: 18 }}>Daily log</h2><Table rowKey="day" size="small" dataSource={d.log} pagination={{ pageSize: 14, hideOnSinglePage: true }} scroll={{ x: 780 + (d.counts || []).length * 100 + (d.show.includes('names') ? 120 : 0) + (d.show.includes('problems') ? 200 : 0) }} columns={[{ title: 'Day', width: 100, render: (_, x) => nice(x.day) }, { title: 'Workers', width: 80, render: (_, x) => val(x.workers) }, { title: 'Hours', width: 80, render: (_, x) => val(x.hours) }, { title: 'Weather', width: 110, render: (_, x) => val(x.weather) }, { title: 'Work done', width: 240, render: (_, x) => val(x.work_done) }, { title: 'Toolbox talk', width: 150, dataIndex: 'talk' },
        ...(d.show.includes('names') ? [{ title: 'Supervisor', dataIndex: 'supervisor', width: 120 }] : []), ...(d.show.includes('problems') ? [{ title: 'Problems', dataIndex: 'problems', width: 200 }] : []), ...(d.counts || []).map((k) => ({ title: k.label, width: 100, render: (_, x) => val(x[k.key]) }))]} /></section>}
      {d.documents && <section className="hp-sec"><h2 style={{ fontSize: 18 }}>Documents</h2>{d.documents.length ? d.documents.map((x) => <div key={x.title} className="hp-rec"><div>{x.title}<small>Version {x.version}, {nice(x.at)}</small></div><Tag color={x.reviewed ? 'green' : 'orange'}>{x.reviewed ? 'Reviewed' : 'Draft'}</Tag></div>) : <p className="hp-dim">No documents yet.</p>}</section>}
      <p className="hp-dim" style={{ textAlign: 'center' }}>From the project records in <Link to="/">SafeTrack Pro</Link>. Questions about the content go to the company that sent you this link.</p>
    </main>
  );
}
