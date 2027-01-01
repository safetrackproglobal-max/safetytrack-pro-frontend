// The project on a phone for a supervisor: site alerts, today's work, what is blocked, the log and photos. Nothing else.
import React, { useState } from 'react';
import { Button, Switch } from 'antd';
import { AlertOutlined, CameraOutlined, FormOutlined, StopOutlined, UnorderedListOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { Link } from 'react-router-dom';
import { ActivityRow, AlertTag, Holds } from './Activity';
import { FirmsOfDay } from './Contractors';
import DayLog from './DayLog';
import Photos from './Photos';
import { AlertStrip, LiveNow, useLive } from './SiteAlerts';
import { SitesOfDay, SpotPick, atSpot } from './SiteWork';
import { ISO, count, isStopped, live, short } from './planUtil';

/** Phones start with the simple screen. A choice made with the button is kept on this device. */
export const simpleStart = () => { try { const v = localStorage.getItem('hp-simple'); if (v) return v === '1'; } catch (e) { /* storage is off */ } return window.innerWidth <= 640; };
export const keepSimple = (on) => { try { localStorage.setItem('hp-simple', on ? '1' : '0'); } catch (e) { /* storage is off */ } };

export default function SimpleDay({ p, s, locked, offline, save, setSite, onEdit, setAsk, onLink, queue, onQueued, onDevice, toggle, first, spot, setSpot }) {
  const [view, setView] = useState(first || 'work'); const [day, setDay] = useState(s.today);
  const before = dayjs(s.today).subtract(1, 'day').format(ISO);
  const sites = s.sites || []; const now = useLive(p.id, sites.length > 0 && !offline); const open = (now.rows || []).filter((x) => !(spot > 0) || x.id === spot).reduce((n, x) => n + x.alerts.length, 0);
  const acts = live(s).filter((a) => atSpot(a, spot)); const stuck = acts.filter((a) => isStopped(a, s.today));
  const due = acts.filter((a) => (a.percent < 100 ? a.start <= s.today && !isStopped(a, s.today) : a.done_on === s.today)).sort((a, b) => (a.percent >= 100) - (b.percent >= 100) || a.end.localeCompare(b.end));
  const next = due.length ? null : acts.filter((a) => a.percent < 100 && a.start > s.today).sort((a, b) => a.start.localeCompare(b.start))[0];
  const holds = p.plan ? p.plan.phases.filter((x) => x.hold_points?.length && due.some((a) => a.percent < 100 && a.phase === x.name)) : [];
  const d = s.days.find((x) => x.day === day); const photos = (s.photos || []).filter((x) => x.day === s.today && atSpot(x, spot)).length; const logged = spot > 0 ? (s.site_days || []).some((x) => x.day === s.today && x.site_id === spot) : s.days.some((x) => x.day === s.today && x.logged);
  const waits = queue.filter((x) => x.kind === 'photo' && x.day === day).length;
  const tabs = [...(sites.length ? [['alerts', 'Alerts', now.rows && !now.err && !offline ? open : '?', AlertOutlined]] : []), ['work', 'Work', due.filter((a) => a.percent < 100).length, UnorderedListOutlined], ['blocked', 'Blocked', stuck.length, StopOutlined], ['log', 'Log', logged ? 'saved' : 'to write', FormOutlined], ['photos', 'Photos', photos, CameraOutlined]];
  const days = <div className="hp-pick" role="group" aria-label="Day">{[[s.today, 'Today'], [before, 'Yesterday']].map(([k, label]) => <button type="button" key={k} aria-pressed={day === k} onClick={() => setDay(k)}>{label}, {short(k)}</button>)}</div>;
  return (
    <div className="hp-simple" data-testid="planner-simple">
      {sites.length > 0 && view !== 'alerts' && <AlertStrip live={now} spot={spot > 0 ? spot : null} offline={offline} onOpen={() => setView('alerts')} />}
      {sites.length > 1 && <SpotPick sites={sites} spot={spot} setSpot={setSpot} none={s.no_site?.activities > 0} />}
      <div className={`hp-simple-nav${sites.length ? ' sv-five' : ''}`} role="group" aria-label="Part of the day">{tabs.map(([k, label, n, Icon]) => <button type="button" key={k} aria-pressed={view === k} className={(k === 'blocked' && n) || (k === 'alerts' && open > 0) ? 'hp-bad' : ''} onClick={() => setView(k)}><Icon /><b>{label}</b><span>{n}</span></button>)}</div>
      {view === 'alerts' && <LiveNow live={now} spot={spot > 0 ? spot : null} offline={offline} />}
      {view === 'work' && <>
        {holds.map((x) => <details key={x.name} className="hp-hold hp-simple-hold"><summary><b>{x.name}: check first</b></summary><ul className="hp-ul">{x.hold_points.map((h, i) => <li key={i}>{h}</li>)}</ul></details>)}
        <section className="hp-card"><h3>Work for today</h3>{due.map((a) => <ActivityRow key={a.id} a={a} today={s.today} locked={locked} save={save} onEdit={onEdit} pid={p.id} setAsk={setAsk} onLink={onLink} firms={s.contractors} sites={spot > 0 ? [] : sites} />)}
          {!due.length && <p className="hp-dim">{stuck.length ? 'All the work due today is blocked.' : 'Nothing is due today.'}{next ? ` Next: ${next.title}, ${short(next.start)}.` : ''}</p>}</section>
        {s.days.find((x) => x.day === s.today)?.talk && <Link className="hp-chip" to={`/toolbox-talks?id=${s.days.find((x) => x.day === s.today).talk.id}`}>Open the toolbox talk of today</Link>}</>}
      {view === 'blocked' && <>{stuck.map((a) => <section key={a.id} className="hp-card"><h3>{a.title}</h3><p className="hp-dim">{[a.owner && `Responsible: ${a.owner}`, a.area && `Area: ${a.area}`, `${a.percent}% done`].filter(Boolean).join('. ')}</p><AlertTag a={a} /><Holds a={a} pid={p.id} locked={locked} save={save} setAsk={setAsk} /></section>)}{!stuck.length && <section className="hp-card"><p>Nothing is blocked.</p></section>}
        <p className="hp-dim">To block other work, open it under Work with the pencil and give the reason.</p></>}
      {view === 'log' && <>{days}<SitesOfDay s={s} day={day} pid={p.id} locked={!!s.finished_on} setSite={setSite} queue={queue} onQueued={onQueued} spot={spot} />
        <DayLog parts={(s.site_days || []).filter((x) => x.day === day)} day={day} d={d} counts={s.counts} locked={!!s.finished_on} setSite={setSite} pid={p.id} onQueued={onQueued} draft={queue.find((x) => x.kind === 'day' && x.day === day)} />
        <FirmsOfDay s={s} day={day} pid={p.id} locked={!!s.finished_on} setSite={setSite} queue={queue} onQueued={onQueued} /></>}
      {view === 'photos' && <>{days}<Photos day={day} s={s} pid={p.id} locked={!!s.finished_on} offline={offline} setSite={setSite} onQueued={onQueued} spot={spot} />{waits > 0 && <p className="hp-dim">{count(waits, 'photo waits', 'photos wait')} on this device.</p>}</>}
      <div className="hp-pick" style={{ marginTop: 14 }}><Link className="hp-chip" to="/incidents">Report an incident</Link><Link className="hp-chip" to="/ready-check">Ready Check</Link></div>
      <div className="hp-keep"><Switch size="small" checked={onDevice} onChange={toggle} disabled={offline} aria-label="Keep this project on this device" /><span>Keep this project on this device, so the log and photos also work without signal. Do not use it on a shared device.</span></div>
    </div>
  );
}

export const FullButton = ({ onClick }) => <Button onClick={onClick}>Full project</Button>;
