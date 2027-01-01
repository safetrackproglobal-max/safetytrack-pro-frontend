// Open site alerts: the row with the answer button, and the short list for the phone of a supervisor. Without the map, so the phone screen stays light.
import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Button, Skeleton, Space, Tag, message } from 'antd';
import { WarningOutlined } from '@ant-design/icons';
import { plannerService } from '../../services/plannerService';
import { errorText } from '../../services/siteSafetyService';
import PhoneAlerts from '../common/PhoneAlerts';
import { COLOUR, count } from './planUtil';

export const STATE = { stop: 'Danger: stop suggested', warn: 'Warning: get ready', blind: 'Not watched: no fresh data', ok: 'No danger found', rest: 'Outside working hours', off: 'Live watch is off' };
export const clock = (ts, tz, day) => { try { return ts ? new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', ...(day ? { weekday: 'short' } : {}) }).format(new Date(ts * 1000)) : ''; } catch (e) { return ''; } };
export const utc = (iso) => (iso ? new Date(`${iso}Z`).getTime() / 1000 : null);
const n1 = (v) => Number(v).toLocaleString(undefined, { maximumFractionDigits: 1 });

export function AlertRow({ a, tz, reload, place }) {
  const [busy, setBusy] = useState(false); const works = a.works || [];
  const act = async () => { setBusy(true); try { await plannerService.answerAlert(a.id, { action: 'acting' }); message.success('Thank you. Nobody else is called now.'); await reload(); } catch (e) { message.error(errorText(e)); } setBusy(false); };
  return (
    <li className={a.level}><div><Tag color={a.level === 'stop' ? 'red' : 'orange'}>{a.level === 'stop' ? 'Stop suggested' : 'Get ready'}</Tag>{place && <small className="sw-at">{place}</small>}<b>{a.title}</b><p>{a.text}</p>
      {works.filter((w) => w.kind).map((w) => <small key={`${w.kind}${w.ref_id}${w.type}`}>{w.name}: {w.why}</small>)}
      <small>{a.status === 'acting' ? `${a.answered_by || 'Somebody'} ${{ acting: 'is acting on it', stopped: 'stopped the work', continue: 'lets the work go on' }[a.decision]}${a.note ? `: ${a.note}` : ''}` : `Since ${clock(utc(a.created_at), tz)}. ${a.next_step_at ? `Nobody has answered yet. The next person is told at ${clock(utc(a.next_step_at), tz)}.` : 'Everyone was told and nobody has answered.'}`}</small></div>
      <Space wrap>{a.status === 'open' && <Button type="primary" danger={a.level === 'stop'} loading={busy} onClick={act}>I'm acting on it</Button>}<Link to={`/site-alert/${a.id}`}><Button>What to do</Button></Link></Space></li>
  );
}

/** The state of the sites, read every minute while the screen is open: { rows, err, load }. rows is null until the first answer. */
export function useLive(pid, on) {
  const [rows, setRows] = useState(null); const [err, setErr] = useState('');
  const load = useCallback(() => plannerService.liveSites(pid).then((r) => { if (!Array.isArray(r?.sites)) { setErr('The site alerts did not arrive. Try again in a minute.'); return; } setRows(r.sites); setErr(''); }).catch((e) => setErr(errorText(e))), [pid]);
  useEffect(() => {
    if (!on) return undefined;
    load(); const see = () => { if (!document.hidden) load(); }; const t = setInterval(see, 60000);
    document.addEventListener('visibilitychange', see); window.addEventListener('online', load);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', see); window.removeEventListener('online', load); };
  }, [on, load]);
  return { rows, err, load };
}

/** One line above everything when somebody has to answer. */
export function AlertStrip({ live, spot, offline, onOpen }) {
  const rows = (live.rows || []).filter((s) => !spot || s.id === spot).flatMap((s) => s.alerts.map((a) => ({ ...a, place: s.name })));
  const open = rows.filter((a) => a.status === 'open'); const first = open.find((a) => a.level === 'stop') || open[0];
  if (offline || live.err) return <p className="sv-blind" role="status"><WarningOutlined /> Site alerts cannot reach this screen now. Keep the radio on and watch the weather.</p>;
  if (!first) return null;
  return <button type="button" className={`sv-strip ${first.level}`} onClick={onOpen} data-testid="alert-strip"><WarningOutlined /><span><b>{first.place}: {first.title}</b><small>{open.length > 1 ? `and ${count(open.length - 1, 'more alert', 'more alerts')}. ` : ''}Press to see what to do and answer</small></span></button>;
}

/** The alerts part of the simple screen. */
export function LiveNow({ live, spot, offline }) {
  const rows = (live.rows || []).filter((s) => !spot || s.id === spot);
  if (offline || (live.err && !live.rows)) return <section className="hp-card"><h3>Site alerts</h3><Alert type="warning" showIcon message="Site alerts cannot be shown now." description={offline ? 'There is no signal. Watch the weather yourself and keep the radio on.' : live.err} /></section>;
  if (!live.rows) return <Skeleton active />;
  return (
    <div data-testid="live-now">
      {live.err && <Alert type="warning" showIcon style={{ marginBottom: 12 }} message="This may be old: the last refresh did not work." />}
      {rows.map((s) => <section key={s.id} className="hp-card sv-site"><h3>{s.name}</h3><p className="sw-state"><i style={{ background: COLOUR[s.colour] }} aria-hidden="true" />{STATE[s.colour]}</p>
        {s.now && <p className="hp-dim">Gusts {s.now.gust === null ? 'not known' : `${n1(s.now.gust)} m/s`}{s.wind_limit ? ` (limit for lifting ${n1(s.wind_limit)})` : ''}{s.now.feels !== null ? `, feels like ${n1(s.now.feels)} °C` : ''}{s.now.rain ? `, rain ${n1(s.now.rain)} mm` : ''}. Checked at {clock(utc(s.checked_at), s.tz)}.</p>}
        {s.alerts.length > 0 && <ul className="sw-alerts">{s.alerts.map((a) => <AlertRow key={a.id} a={a} tz={s.tz} reload={live.load} />)}</ul>}
        <Space wrap><Link to={`/site-brief/${s.id}`}><Button>Morning brief</Button></Link><Link to={`/site-emergency/${s.id}`}><Button>Emergency plan</Button></Link></Space></section>)}
      {!rows.length && <section className="hp-card"><p>No site is watched here.</p></section>}
      <PhoneAlerts compact />
    </div>
  );
}
