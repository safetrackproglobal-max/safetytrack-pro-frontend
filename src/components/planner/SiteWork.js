// The work of a project, site by site: choose a site, the figures of each site, and the part of each site in the daily log.
import React, { useCallback, useState } from 'react';
import { Alert, Button, Popconfirm, Select, Tag } from 'antd';
import { EnvironmentOutlined } from '@ant-design/icons';
import { plannerService } from '../../services/plannerService';
import { saveSiteDay } from '../../services/plannerOffline';
import ChartBox from './ChartBox';
import { FirmLog } from './Contractors';
import { count, live } from './planUtil';

/** The site somebody works on. Kept on this device; a site that is gone falls back to all sites. ask: the site in the address of the page. */
export function useSpot(pid, sites = [], ask) {
  const key = `hp-site-${pid}`;
  const [id, setId] = useState(() => { if (Number(ask)) return Number(ask); try { return Number(localStorage.getItem(key)) || null; } catch (e) { return null; } });
  const set = useCallback((v) => { setId(v || null); try { if (v > 0) localStorage.setItem(key, String(v)); else localStorage.removeItem(key); } catch (e) { /* storage is off */ } }, [key]);
  return [(id === -1 && sites.length) || sites.some((x) => x.id === id) ? id : null, set];
}
/** spot: a site id, -1 for work on no site, null for everything. */
export const atSpot = (x, spot) => !spot || (spot === -1 ? !x.site_id : x.site_id === spot);

export function SpotPick({ sites = [], spot, setSpot, none }) {
  if (!sites.length) return null;
  return <div className="hp-pick" role="group" aria-label="Site" data-testid="spot-pick">{[[null, 'All sites'], ...sites.map((x) => [x.id, x.name]), ...(none ? [[-1, 'Not on a site']] : [])].map(([k, label]) => <button type="button" key={k || 0} aria-pressed={spot === k} onClick={() => setSpot(k)}>{label}</button>)}</div>;
}

/** Work that is not on a site yet, with an offer for the activities that carry the name of one. */
export function PutOnSites({ s, pid, locked, save, rows }) {
  const [ids, setIds] = useState([]); const [to, setTo] = useState(null);
  if (!s.sites?.length || locked) return null;
  const free = live(s).filter((a) => !a.site_id && a.percent < 100); const sure = free.filter((a) => a.site_guess);
  const names = Object.fromEntries(s.sites.map((x) => [x.id, x.name])); const list = rows.filter((a) => !a.cancelled);
  const put = async () => { if (await save(() => plannerService.putActivities(pid, { ids, site_id: to > 0 ? to : null }), 'Saved')) setIds([]); };
  return (
    <section className="hp-card" data-testid="put-on-sites"><h3>Which site does the work belong to?</h3>
      <p>{free.length ? `${count(free.length, 'open activity is', 'open activities are')} not on a site, so live alerts do not look at ${free.length === 1 ? 'it' : 'them'}.` : 'All open work is on a site.'} Work on a site is compared with the weather there, and you are told when it needs a permit and has none.</p>
      {sure.length > 0 && <Alert type="info" style={{ marginBottom: 12 }} message={`${count(sure.length, 'activity carries', 'activities carry')} the name of a site`} description={<ul className="hp-ul">{sure.slice(0, 5).map((a) => <li key={a.id}>{a.title}: {names[a.site_guess]}</li>)}{sure.length > 5 && <li>and {sure.length - 5} more</li>}</ul>}
        action={<Button type="primary" onClick={() => save(() => plannerService.putActivities(pid, { suggested: true }), 'Saved')}>Put them there</Button>} />}
      <div className="hp-daybar" style={{ marginBottom: 0 }}><Select mode="multiple" value={ids} onChange={setIds} maxTagCount={2} optionFilterProp="label" placeholder="Choose activities" aria-label="Activities to put on a site" style={{ minWidth: 240, flex: 1 }} options={list.map((a) => ({ value: a.id, label: `${a.title}${a.site_id ? ` (${names[a.site_id] || 'site'})` : ''}` }))} />
        <Button onClick={() => setIds(list.filter((a) => !a.site_id).map((a) => a.id))}>All without a site</Button>
        <Select value={to} onChange={setTo} placeholder="Site" aria-label="Put on this site" style={{ minWidth: 170 }} options={[...s.sites.map((x) => ({ value: x.id, label: x.name })), { value: -1, label: 'Not on a site' }]} />
        <Popconfirm title={`${to > 0 ? `Put ${count(ids.length, 'activity', 'activities')} on ${names[to]}` : `Take ${count(ids.length, 'activity', 'activities')} off the site`}?`} onConfirm={put} disabled={!ids.length || !to}><Button type="primary" disabled={!ids.length || !to}>Save</Button></Popconfirm></div></section>
  );
}

/** Progress, hours and open points of each site. */
export function SitesCard({ s, setSpot }) {
  const rows = (s.sites || []).filter((x) => x.activities || x.log_days || x.photos); if (!rows.length) return null;
  const rest = s.no_site?.activities ? [{ ...s.no_site, name: 'Not on a site' }] : []; const cur = s.costs?.currency; const paid = [...rows, ...rest].some((x) => x.cost);
  return (
    <section data-testid="by-site">
      {rows.some((x) => x.activities) && <ChartBox title="Done against planned, by site" head="Site" unit="%" max={100} long rows={rows.filter((x) => x.activities).map((x) => ({ name: x.name, planned: x.planned, actual: x.actual }))} series={[{ key: 'planned', label: 'Planned by today', color: '#9db7d4' }, { key: 'actual', label: 'Done', color: '#257de0' }]} />}
      <div className="hp-firms" style={{ marginTop: 14 }}>{[...rows, ...rest].map((x) => <article key={x.id || 0} className="hp-card"><h4>{x.name}</h4>
        <div className="hp-badges">{x.late > 0 && <Tag color="orange">{count(x.late, 'late activity', 'late activities')}</Tag>}{x.blocked > 0 && <Tag color="red">{x.blocked} blocked</Tag>}{x.activities > 0 && !x.late && !x.blocked && <Tag color="green">Nothing late or blocked</Tag>}</div>
        <dl><dt>Activities</dt><dd>{x.activities ? `${x.finished} of ${x.activities} finished, ${x.actual}% done, ${x.planned}% planned` : 'None yet'}</dd>{x.id && <><dt>Hours logged</dt><dd>{x.hours === null ? 'Not recorded' : x.hours.toLocaleString()}</dd></>}{x.firms.length > 0 && <><dt>Subcontractors</dt><dd>{x.firms.join(', ')}</dd></>}{paid && <><dt>HSE cost</dt><dd>{x.cost.toLocaleString()}{cur ? ` ${cur}` : ''}</dd></>}</dl>
        <Button size="small" onClick={() => setSpot(x.id || -1)} aria-label={`Show the work: ${x.name}`}>Show the work</Button></article>)}</div>
      <p className="hp-dim">The hours come from the log of each site. They are part of the project log and are not added to it.</p></section>
  );
}

/** The part of each site in the daily log. */
export function SitesOfDay({ s, day, pid, locked, setSite, queue, onQueued, spot }) {
  const list = (s.sites || []).filter((x) => !(spot > 0) || x.id === spot); if (!list.length || spot === -1) return null;
  const logs = (s.site_days || []).filter((d) => d.day === day);
  return (
    <section className="hp-card" data-testid="planner-sites-day"><h3>{list.length === 1 ? `Log of ${list[0].name}` : 'Log of each site'}</h3><p className="hp-dim">Leave a field empty when it was not recorded. {spot > 0 ? '' : 'The daily log of the project counts everybody. These figures show the part of each site and are not added to it.'}</p>
      {list.map((x) => <FirmLog key={`${x.id}`} c={x} near={false} day={day} d={logs.find((d) => d.site_id === x.id)} pid={pid} locked={locked} setSite={setSite} onQueued={onQueued} send={(body) => saveSiteDay(pid, x.id, day, body)} wait={queue.find((q) => q.kind === 'site' && q.day === day && q.cid === x.id)} />)}</section>
  );
}

export const SpotTag = ({ sites = [], id }) => { const x = id && sites.find((y) => y.id === id); return x ? <Tag icon={<EnvironmentOutlined />}>{x.name}</Tag> : null; };
