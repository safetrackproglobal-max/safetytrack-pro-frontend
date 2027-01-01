// Scores of the sites next to each other: what each one rests on, the change in four weeks, and what to do first. HSE staff only, never about single people
import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Button, Skeleton, Tag } from 'antd';
import { plannerService } from '../../services/plannerService';
import { errorText } from '../../services/siteSafetyService';
import { needParts } from '../../services/replyShape';
import { count } from './planUtil';

const STATE = { better: ['green', 'Better'], worse: ['red', 'Worse'], same: ['default', 'About the same'], new: ['blue', 'First score'], no_data: ['default', 'Too few records'] };
const FEW = 10;

function Trend({ rows }) {
  const v = rows.map((y, i) => [i, y]).filter(([, y]) => y !== null);
  if (v.length < 2) return null;
  const at = ([i, y]) => [6 + (i * 88) / (rows.length - 1), 26 - (y * 22) / 100];
  const end = at(v[v.length - 1]);
  return <svg className="ss-trend" viewBox="0 0 100 30" role="img" aria-label={`Score over ${rows.length} weeks: ${rows.map((y) => (y === null ? 'none' : y)).join(', ')}`}><polyline points={v.map((x) => at(x).join(',')).join(' ')} /><circle cx={end[0]} cy={end[1]} r="3.5" /></svg>;
}

function Row({ r, parts, wide }) {
  const [color, text] = STATE[r.state] || STATE.no_data;
  return (
    <li><div className="ss-head"><div className="ss-num">{r.score === null ? <span className="hp-dim">No score</span> : <><b>{r.score}</b><small>of 100</small></>}</div>
      <div className="ss-name"><Link to={`/project-planner?id=${r.project_id}&tab=sites`}>{r.name}</Link>{wide && <small>{r.project}</small>}
        {r.score !== null && <i className="ss-bar" aria-hidden="true"><em style={{ width: `${r.score}%` }} /></i>}</div>
      <Trend rows={r.trend} /><Tag color={color}>{text}{r.change ? ` ${r.change > 0 ? '+' : ''}${r.change}` : ''}</Tag></div>
      {r.weak.length > 0 && <ul className="ss-weak">{r.weak.map((w) => <li key={w.key}><b>{w.name}: {Math.round(r.parts[w.key].score)}.</b> {w.text} {w.link.startsWith('/') && <Link to={w.link}>Open</Link>}</li>)}</ul>}
      {r.score === null && <p className="hp-dim">{r.days < 28 ? `The site is ${count(r.days, 'day')} old. ` : ''}The records cover {r.coverage}% of the score. A score needs 40%.</p>}
      <details><summary>What it rests on</summary><table className="ss-parts"><thead><tr><th scope="col">Part</th><th scope="col">Weight</th><th scope="col">Score</th><th scope="col">From</th></tr></thead>
        <tbody>{parts.map((p) => { const x = r.parts[p.key]; return <tr key={p.key}><th scope="row">{p.name}</th><td>{p.weight}</td><td>{x.score === null ? 'None' : Math.round(x.score)}</td><td>{x.from || 'No records'}</td></tr>; })}</tbody></table></details></li>
  );
}

export default function SiteScores({ project, k }) {
  const [d, setD] = useState(null); const [err, setErr] = useState(''); const [all, setAll] = useState(false);
  const load = useCallback(() => { setErr(''); plannerService.siteScores(project).then((r) => setD(needParts(r, 'sites', 'parts'))).catch((e) => setErr(errorText(e))); }, [project]);
  useEffect(() => { load(); }, [load, k]);
  if (d && !d.sites.length) return null;
  const rows = d ? (all ? d.sites : d.sites.slice(0, FEW)) : [];
  return (
    <section className="hp-card ss" data-testid="site-scores"><h3>{project ? 'Score of each site' : 'Compare all sites'}</h3>
      <p className="hp-dim">From the records of the last 4 weeks. The sites that need help first are on top. The change is against the 4 weeks before.</p>
      {err ? <Alert type="error" showIcon message={err} action={<Button size="small" onClick={load}>Try again</Button>} /> : !d ? <Skeleton active paragraph={{ rows: 3 }} /> : <>
        <ul className="ss-list">{rows.map((r) => <Row key={r.id} r={r} parts={d.parts} wide={!project} />)}</ul>
        {d.sites.length > FEW && <Button type="link" style={{ paddingInline: 0 }} onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${d.sites.length}`}</Button>}
        <details className="sw-honest"><summary>How the score is made</summary><ul>{d.parts.map((p) => <li key={p.key}><b>{p.name}, {p.weight}%.</b> {p.rule}</li>)}<li>Parts without records are left out, and the others count for more. Under 40% there is no score.</li><li>It shows how a site works, not single people. It cannot predict an accident, and a site that records little can look better than it is.</li><li>The Site Safety Index looks at the places of your whole company, by week or month. This score looks at the sites of your projects.</li></ul></details></>}
    </section>
  );
}
