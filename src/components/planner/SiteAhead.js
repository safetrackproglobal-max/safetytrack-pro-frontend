// The next 7 days of one site: which day is over a limit, which planned work it hits, a better day, and the hours for lifting
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Skeleton } from 'antd';
import { plannerService } from '../../services/plannerService';
import { errorText } from '../../services/siteSafetyService';
import { needParts } from '../../services/replyShape';

const day = (d, o = { weekday: 'short', day: 'numeric', month: 'short' }) => new Date(`${d}T12:00:00`).toLocaleDateString(undefined, o);
const long = { weekday: 'long', day: 'numeric', month: 'long' };
const n1 = (v) => Number(v).toLocaleString(undefined, { maximumFractionDigits: 1 });
const end = (t) => (t === '00:00' ? '24:00' : t);
const peak = (x) => (x.family === 'thunder' ? '' : x.family === 'fog' ? `, view under ${n1(x.limit)} km` : `, up to ${n1(x.value)} ${x.unit}, limit ${n1(x.limit)}`);
const why = (list) => list.map((x, i) => (i ? x.toLowerCase() : x)).join(' and ');

function Day({ d }) {
  const free = !d.working && !d.planned; const bad = d.dangers.length > 0; const hit = d.dangers.some((x) => x.works.length);
  return (
    <li className={`sa-day ${!d.known ? 'none' : free ? 'free' : hit ? 'hit' : bad ? 'bad' : 'ok'}`}>
      <b>{day(d.date)}</b>
      {!d.known ? <p>No forecast for this day</p> : free ? <p>No work planned</p> : <>
        <p className="sa-state">{hit ? 'Hits planned work' : bad ? 'Over a limit' : 'Under the limits'}</p>
        {d.dangers.map((x) => <p key={x.family} className="sa-danger"><strong>{x.name}</strong> {x.family === 'flood' ? 'in the day' : `${x.from} to ${end(x.to)}`}{peak(x)}</p>)}
        <small>{[d.gust !== null && `Gusts ${n1(d.gust)} m/s`, d.feels !== null && `feels like ${n1(d.feels)} °C`, d.rain !== null && `rain ${n1(d.rain)} mm`].filter(Boolean).join(', ')}</small>
        {d.lift && <small>{d.lift.hours > 0 ? `Lifting: ${d.lift.good.map(([a, b]) => `${a} to ${end(b)}`).join(', ')}` : 'No good hour for lifting'}</small>}</>}
      {!d.sure && <small className="sa-less">Less certain</small>}
    </li>
  );
}

export default function SiteAhead({ site, auto }) {
  const [d, setD] = useState(null); const [err, setErr] = useState(''); const [open, setOpen] = useState(auto);
  const load = useCallback(() => { setErr(''); return plannerService.siteAhead(site.id).then((r) => setD(needParts(r, 'days', 'moves', 'lift_days'))).catch((e) => setErr(errorText(e))); }, [site.id]);
  useEffect(() => { if (open) load(); }, [open, load, site.hours_from, site.hours_to, site.days, site.always, site.lat, site.lon]);
  return (
    <div className="sa" data-testid={`ahead-${site.id}`}><h4>Next 7 days</h4>
      {!open ? <Button onClick={() => setOpen(true)}>Show the next 7 days</Button> : err ? <Alert type="warning" showIcon message={err} action={<Button size="small" onClick={load}>Try again</Button>} /> : !d ? <Skeleton active paragraph={{ rows: 2 }} /> : <>
        {d.moves.length > 0 ? <ul className="sa-moves">{d.moves.map((x) => <li key={`${x.kind}${x.ref_id}`}><b>{x.name}</b>{x.title && x.title !== x.name ? ` ${x.title}` : ''}: {why(x.why).toLowerCase()} {x.sure ? 'expected' : 'possible'} on {x.dates.map((t) => day(t, { weekday: 'long' })).join(', ')}.{' '}
          {x.better ? <>{day(x.better, long)} looks better.</> : x.dates.length > 1 || x.kind === 'activity' ? 'Plan other work for that time.' : 'No better day is in the forecast.'}</li>)}</ul>
          : d.days.some((x) => x.known && x.planned) && <p>{d.days.every((x) => x.known) ? 'No planned permit, lift or activity' : 'On the days with a forecast, no planned permit, lift or activity'} is hit by the weather.</p>}
        {d.lift_days.length > 0 && <p>Best for lifting: {d.lift_days.map((x) => day(x, { weekday: 'long' })).join(', ')}.</p>}
        <ol className="sa-days">{d.days.map((x) => <Day key={x.date} d={x} />)}</ol>
        <p className="hp-dim">Weather model forecast against the limits of this site, in its working hours. Wind is for 10 m above the ground. After 3 days it is less certain, so look again before the work. The live watch decides on the day.</p></>}
    </div>
  );
}
