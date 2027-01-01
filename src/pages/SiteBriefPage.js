// Morning brief of one site: what is planned, the hours for lifting, what to stop, what is missing. Opened from the message before the shift, also printable
import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Alert, Button, Skeleton, Space, Tag, message } from 'antd';
import { CheckOutlined, PrinterOutlined, ReloadOutlined } from '@ant-design/icons';
import { plannerService } from '../services/plannerService';
import { errorText } from '../services/siteSafetyService';
import { count, when } from '../components/planner/planUtil';
import PhoneAlerts from '../components/common/PhoneAlerts';
import { clock } from '../components/planner/Sites';
import SiteAhead from '../components/planner/SiteAhead';
import WindReading from '../components/planner/WindReading';
import { AlertLanguage, InWords, T } from '../components/common/Words';
import './projectPlanner.css';

const n1 = (v) => Number(v).toLocaleString(undefined, { maximumFractionDigits: 1 });
const longDay = (d) => new Date(`${d}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });

export function Gaps({ rows }) {
  return <ul className="sb-gaps">{rows.map((g, i) => <li key={`${g.kind}${g.title}${i}`} className={g.level}><Tag color={g.level === 'stop' ? 'red' : 'orange'}>{g.level === 'stop' ? 'Fix first' : 'Put right'}</Tag><div>{g.url ? <Link to={g.url}><T t={g.title} /></Link> : <b>{g.title}</b>}<small>{g.why}</small></div></li>)}</ul>;
}

export default function SiteBriefPage() {
  const { id } = useParams();
  const [d, setD] = useState(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState('');
  const load = useCallback(() => plannerService.siteBrief(id).then((r) => { setD(r); setErr(''); }).catch((e) => setErr(errorText(e))), [id]);
  useEffect(() => { setD(null); load(); }, [load]);
  if (!d) return <div className="hp sw-one">{err ? <Alert type="error" showIcon message={err} description="The site may belong to another company, or it was deleted." /> : <Skeleton active paragraph={{ rows: 10 }} />}</div>;
  const run = async (k, fn, ok) => { setBusy(k); try { const r = await fn(); if (r?.site) setD(r); if (ok) message.success(ok); } catch (e) { message.error(errorText(e)); } setBusy(''); };
  const w = d.weather; const today = d.state !== 'off'; const c = (ts) => clock(ts, d.tz);
  const [a, b] = d.shift; const span = b - a || 1;
  return (
    <div className="hp sw-one sb" data-testid="site-brief"><InWords d={d} load={() => plannerService.siteBriefWords(id)}>
      <section className="hp-card sb-head">
        <p className="sw-place">{d.project}</p>
        <h1><T t={today ? 'Morning brief' : 'Next shift'} short />: {d.site}</h1>
        <p>{d.day ? `${longDay(d.day)}, ${c(a)} to ${c(b) === '00:00' ? '24:00' : c(b)} (${d.tz.replace('_', ' ')})` : 'No working day is set for this site.'}</p>
        <ul className="sb-lines">{d.lines.map((l) => <li key={l}><T t={l} /></li>)}</ul>
        <Space wrap className="no-print">
          {d.sent_at && !d.read && <Button type="primary" icon={<CheckOutlined />} loading={busy === 'read'} onClick={() => run('read', () => plannerService.readSiteBrief(id), 'Recorded')}><T t="I have read it" short /></Button>}
          {d.read && <Tag color="green" icon={<CheckOutlined />}>You have read it</Tag>}
          <Button icon={<ReloadOutlined />} loading={busy === 'load'} onClick={() => run('load', () => plannerService.siteBrief(id))}>Refresh</Button>
          <Button icon={<PrinterOutlined />} onClick={() => window.print()}>Print</Button></Space>
      </section>
      <div className="no-print"><PhoneAlerts compact /></div>
      {d.alerts.length > 0 && <section className="hp-card sb-now"><h2><T t="Open alerts now" /></h2><ul className="sw-plain">{d.alerts.map((x) => <li key={x.id}><Link to={`/site-alert/${x.id}`}><T t={x.title} /></Link>{x.status === 'acting' ? ' (somebody is acting on it)' : ''}</li>)}</ul></section>}
      <section className="hp-card"><h2><T t="What to stop or prepare for" /></h2>
        {d.blind && <Alert type="warning" showIcon message="There is no fresh weather data. Watch the weather yourself and measure the wind on site." />}
        {!d.dangers.length && !d.blind && <p>The forecast shows nothing over the limits of this site in this shift.</p>}
        {d.dangers.map((x) => <article key={x.key} className={`sb-danger ${x.level}`}><h3><T t={x.title} /></h3><p><T t={x.text} /></p>{x.works.length > 0 && <ul className="sw-plain">{x.works.map((y) => <li key={`${y.name}${y.type}`}><b>{y.name}</b>: <T t={y.why} /></li>)}</ul>}
          <details open={x.level === 'stop'}><summary><T t="What to do" short /></summary><ol className="sw-plain">{x.todo.map((t) => <li key={t}><T t={t} /></li>)}</ol></details></article>)}
        {w && <p className="hp-dim">In this shift: {[w.gust !== null && `gusts up to ${n1(w.gust)} m/s`, w.feels !== null && `feels like up to ${n1(w.feels)} °C`, w.rain !== null && `${n1(w.rain)} mm of rain`, w.thunder && 'thunder'].filter(Boolean).join(', ')}.</p>}
      </section>
      {d.staff && <section className="hp-card no-print"><SiteAhead site={{ id: d.site_id }} auto={false} /></section>}
      {d.lifting && <section className="hp-card" data-testid="lift-hours"><h2><T t="Best hours for lifting" /></h2><p><T t={d.lift_line} /></p>
        {d.lift?.known_to && <><div className="sb-bar" aria-hidden="true">{d.lift.good.map((g) => <i key={g.from} style={{ insetInlineStart: `${(100 * (g.from - a)) / span}%`, width: `${(100 * (g.to - g.from)) / span}%` }}>{g.to - g.from >= span / 6 ? `${c(g.from)} to ${c(g.to)}` : ''}</i>)}</div><div className="sb-ends"><small>{c(a)}</small><small>{c(b) === '00:00' ? '24:00' : c(b)}</small></div></>}
        <p className="hp-dim">Limit {n1(d.limit.value)} m/s: {d.limit.source}. The forecast is for 10 m above the ground. The wind measured at the crane decides.</p>{d.staff && <div className="no-print"><WindReading siteId={d.site_id} name={d.site} onDone={load} /></div>}</section>}
      <section className="hp-card"><h2><T t="Work in this shift" /></h2>
        {!d.works.length ? <p>No open permit, lift plan or planned activity is on this site for this shift.</p> : <ul className="sw-permits">{d.works.map((x) => <li key={`${x.kind}${x.ref_id}`}><div><b>{x.name}</b> {x.title}<small>{x.type}{x.kind === 'activity' ? ', planned activity of the project' : x.running ? ', running' : x.start ? `, from ${c(x.start)}` : ''}{x.end && x.kind !== 'activity' ? ` until ${clock(x.end, d.tz, x.end > b)}` : ''}</small></div></li>)}</ul>}
        {d.people_here > 0 && <p className="hp-dim">{count(d.people_here, 'person is', 'people are')} signed in at the gate now.</p>}</section>
      {d.emergency && <section className="hp-card" data-testid="brief-emergency"><h2><T t="In an emergency" /></h2>{d.emergency.number || d.emergency.places.length || d.emergency.contacts.length ? <ul className="sw-plain">{d.emergency.number && <li><T t="Emergency number" short />: <b>{d.emergency.number}</b></li>}{d.emergency.places.map((x) => <li key={x.id}><T t={x.label} short />: <b>{x.name}</b>{x.phone ? `, ${x.phone}` : ''}{x.minutes !== null ? `, ${x.minutes} min` : ''}</li>)}{d.emergency.contacts.map((x) => <li key={x.name + x.phone}>{x.job ? `${x.job}: ` : ''}<b>{x.name}</b>, {x.phone}</li>)}</ul> : <p>No assembly point, hospital or number is written yet.</p>}<Link className="no-print" to={`/site-emergency/${d.site_id}`}><Button><T t="Emergency plan" short /></Button></Link></section>}
      <section className="hp-card"><h2><T t="What is missing" /></h2>{d.gaps.length ? <Gaps rows={d.gaps} /> : <p>Nothing is missing in the records of this site. Things that nobody recorded cannot show here.</p>}</section>
      {d.staff && d.read_by.length > 0 && <section className="hp-card"><h2>Read by</h2><ul className="sw-plain">{d.read_by.map((x) => <li key={x.name + x.at}>{x.name} <small>{when(x.at)}</small></li>)}</ul></section>}
      <p className="hp-dim">{d.on ? 'This brief is sent 45 minutes before the shift, to the people of the site.' : 'The morning message is off for this site.'} It comes from your records and a weather forecast. Check on site before work starts.</p>
      <Space wrap className="no-print">{d.others.map((o) => <Link key={o.id} to={`/site-brief/${o.id}`}><Button>{o.name}</Button></Link>)}{d.staff && <Link to={`/project-planner?id=${d.project_id}&tab=sites`}>All sites of this project</Link>}</Space>
      <AlertLanguage onChange={load} />
    </InWords></div>
  );
}
