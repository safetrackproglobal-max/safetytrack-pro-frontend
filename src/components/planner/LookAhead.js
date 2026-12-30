// The next two weeks: each activity with what it still needs, the weather, and work that must not run side by side.
import React from 'react';
import { Alert, Tag } from 'antd';
import dayjs from 'dayjs';
import { Link } from 'react-router-dom';
import { ISO, count, live, openNeeds, short, stateOf } from './planUtil';

export const LEVEL = { high: ['red', 'High'], medium: ['orange', 'Medium'], moderate: ['orange', 'Medium'], elevated: ['orange', 'Medium'], low: ['green', 'Low'] };

/** Seven days of weather at the place of this project, with the activities on days of high risk. */
export function WeatherWeek({ site }) {
  const w = site?.weather;
  if (!site?.started_on) return null;
  if (!w) return <p className="hp-dim">No flood or weather place belongs to this project. <Link to="/environmental-management?tab=flood-plan">Add one in Flood planning</Link>, then choose it in Details.</p>;
  return (
    <section className="hp-weather" data-testid="planner-weather"><h4>Rain and flood risk at {w.place}, next days</h4>
      <div>{w.days.map((d) => { const [c, l] = LEVEL[d.level] || ['default', 'No level']; const hit = d.level === 'high' ? live(site).filter((a) => a.percent < 100 && a.start <= d.date && a.end >= d.date) : [];
        return <article key={d.date} className={d.level === 'high' ? 'hp-high' : ''}><b>{dayjs(d.date).format('ddd D MMM')}</b><Tag color={c}>{l}</Tag>{d.rain_mm !== null && d.rain_mm !== undefined && <small>{d.rain_mm} mm rain</small>}{hit.length > 0 && <small><b>Work planned:</b> {hit.slice(0, 3).map((a) => a.title).join('; ')}{hit.length > 3 ? ` and ${hit.length - 3} more` : ''}</small>}</article>; })}</div>
      <p className="hp-dim">{w.stale ? 'This forecast is not up to date. ' : ''}A forecast is a guide. The person in charge on site decides. {w.link && <Link to={w.link}>Open flood planning</Link>}</p></section>
  );
}

export default function LookAhead({ p, s, go }) {
  const last = dayjs(s.today).add(13, 'day').format(ISO);
  const rows = live(s).filter((a) => a.percent < 100 && a.start <= last).sort((a, b) => a.start.localeCompare(b.start));
  const { pairs = [], no_area: none = 0 } = s.clashes || {};
  const soon = rows.filter((a) => a.start > s.today); const now = rows.filter((a) => a.start <= s.today);
  const part = (title, list) => list.length > 0 && <section className="hp-card"><h3>{title} ({list.length})</h3>
    {list.map((a) => { const need = openNeeds(p, a); const [c, l] = stateOf(a, s.today); return (
      <div key={a.id} className="hp-ahead" data-testid="planner-ahead-row"><div><b>{a.title}</b> <Tag color={c}>{l}</Tag><small>{short(a.start)} to {short(a.end)}. {a.phase}{a.area ? `. Area: ${a.area}` : ''}{a.owner ? `. ${a.owner}` : ''}{a.people ? `. ${count(a.people, 'person', 'people')}` : ''}</small></div>
        <div>{need.length ? <ul className="hp-ul">{need.map((x) => <li key={x.key}>{x.to ? <Link to={x.to}>{x.text}</Link> : x.tab ? <button type="button" className="hp-linkish" onClick={() => go(x.tab, x.filter || (x.tab === 'control' ? 'training' : undefined))}>{x.text}</button> : x.text}</li>)}</ul> : <Tag color="green">Nothing open that the planner knows of</Tag>}</div></div>); })}</section>;
  return (
    <div data-testid="planner-ahead">
      <WeatherWeek site={s} />
      {pairs.length > 0 && <Alert type="error" showIcon style={{ marginBottom: 12 }} message={`${count(pairs.length, 'clash', 'clashes')} in the next two weeks`} description={<ul className="hp-ul">{pairs.map((x) => <li key={`${x.a}-${x.b}`}><b>{x.titles.join(' and ')}</b>, {x.area}, {short(x.first)} to {short(x.last)}. {x.why}</li>)}</ul>} />}
      {none > 0 && <p className="hp-dim">{count(none, 'activity has', 'activities have')} no area, so {none === 1 ? 'it' : 'they'} cannot be checked for clashes. Add the area in the activity.</p>}
      {part('Starts in the next two weeks', soon)}{part('Going on now', now)}
      {!rows.length && <section className="hp-card"><p>Nothing is planned for the next two weeks.</p></section>}
    </div>
  );
}
