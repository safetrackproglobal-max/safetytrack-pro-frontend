// Sites of a project with live watch: map, state now, next hours, alerts to answer, permits and lift plans, settings
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Button, Checkbox, Collapse, Empty, Input, InputNumber, Modal, Popconfirm, Segmented, Select, Skeleton, Space, Switch, Tag, message } from 'antd';
import { BarChartOutlined, DeleteOutlined, FileTextOutlined, ImportOutlined, PlusOutlined, ReloadOutlined, SettingOutlined } from '@ant-design/icons';
import { plannerService } from '../../services/plannerService';
import { errorText } from '../../services/siteSafetyService';
import { DrawMap, SitesMap, pointsOf, toGeometry } from './SiteMap';
import { AlertRow, STATE, clock, utc } from './SiteAlerts';
import { COLOUR, count, when } from './planUtil';
import SiteRecords from './SiteRecords';
import SiteAhead from './SiteAhead';
import SiteScores from './SiteScores';
import { ImportSites } from './ImportProject';
import WindReading, { windText } from './WindReading';
import { CrewButton } from '../permits/PermitCrew';
import PhoneAlerts from '../common/PhoneAlerts';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((label, i) => ({ label, value: String(i) }));
export { STATE, clock };
const n1 = (v) => (v === null || v === undefined ? 'no value' : Number(v).toLocaleString(undefined, { maximumFractionDigits: 1 }));

function SiteDialog({ open, site, idea, data, project, onClose, onDone }) {
  const [v, setV] = useState({}); const [pts, setPts] = useState([]); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  useEffect(() => {
    if (!open) return;
    const s = site || data.suggest; setErr('');
    setV({ name: site?.name || idea?.name || '', kind: site?.kind || idea?.kind || 'station', shape: site?.shape || idea?.shape || 'point', hours_from: s.hours_from, hours_to: s.hours_to, days: s.days, always: !!site?.always, brief: site ? site.brief !== false : true, weekly: site ? site.weekly !== false : true, plan_watch: site ? site.plan_watch !== false : true, works: site?.works || idea?.works || [], people: site ? site.people : s.people, words: site?.words || '',
      own: Object.fromEntries(s.limits.filter((l) => l.own !== null).map((l) => [l.key, l.own])) });
    setPts(site ? pointsOf(site.geometry) : []);
  }, [open]); // eslint-disable-line
  if (!open || !v.shape) return null;
  const set = (x) => setV((o) => ({ ...o, ...x }));
  const save = async () => {
    const geometry = toGeometry(v.shape, pts);
    if (v.name.trim().length < 2) { setErr('Give the site a name, for example A4 station.'); return; }
    if (!geometry) { setErr({ point: 'Mark the site on the map.', area: 'Mark at least 3 corners on the map.', route: 'Mark at least 2 points of the route on the map.' }[v.shape]); return; }
    if (!v.always && !v.days) { setErr('Choose at least one working day.'); return; }
    setBusy(true); setErr('');
    const body = { name: v.name.trim(), kind: v.kind, geometry, hours_from: v.hours_from, hours_to: v.hours_to, days: v.days || '0123456', always: v.always, brief: v.brief, weekly: v.weekly, plan_watch: v.plan_watch, works: v.works, people: v.people, words: v.words, limits: v.own };
    try {
      const r = site ? await plannerService.saveSite(site.id, body) : await plannerService.addSite(project.id, idea ? { ...body, idea: idea.key } : body);
      const id = site ? site.id : r.new_id; onDone(r); onClose();
      if (!site || site.watch) onDone(await plannerService.checkSite(id).catch(() => plannerService.sites(project.id)));
    } catch (e) { setErr(errorText(e)); }
    setBusy(false);
  };
  const limits = (site || data.suggest).limits;
  return (
    <Modal open title={site ? `Settings of ${site.name}` : 'Add a site'} onCancel={onClose} onOk={save} confirmLoading={busy} okText={site ? 'Save' : 'Add and start watching'} width={860} destroyOnClose className="sw-dialog">
      <div className="hp-two">
        <label>Name<Input autoFocus value={v.name} maxLength={120} onChange={(e) => set({ name: e.target.value })} placeholder="A4 station" /></label>
        <label>What is it?<Select value={v.kind} onChange={(kind) => set({ kind })} options={data.kinds.map((k) => ({ value: k.key, label: k.label }))} aria-label="What is it?" style={{ width: '100%' }} /></label>
      </div>
      <h4>Where is it?</h4>
      <Segmented value={v.shape} onChange={(shape) => { set({ shape }); setPts([]); }} options={[{ value: 'point', label: 'Point' }, { value: 'area', label: 'Area' }, { value: 'route', label: 'Route or pipeline' }]} aria-label="How to mark it" />
      <DrawMap shape={v.shape} pts={pts} onChange={setPts} others={data.sites.filter((s) => s.id !== site?.id)} />
      <h4>When do people work there?</h4>
      <p className="hp-dim">Alerts come in these hours, with a first check one hour before. Fire, flood and ground movement are told at any time.</p>
      <Checkbox checked={v.always} onChange={(e) => set({ always: e.target.checked })}>Day and night, every day</Checkbox>
      {!v.always && <div className="sw-hours"><label>From<Input type="time" value={v.hours_from} onChange={(e) => set({ hours_from: e.target.value })} /></label><label>To<Input type="time" value={v.hours_to} onChange={(e) => set({ hours_to: e.target.value })} /></label>
        <Checkbox.Group options={DAYS} value={[...v.days]} onChange={(d) => set({ days: [...d].sort().join('') })} /></div>}
      <div style={{ marginTop: 12 }}><Checkbox checked={v.brief} onChange={(e) => set({ brief: e.target.checked })}>Send a morning brief 45 minutes before the shift: the work, the best hours for lifting, what to stop and what is missing{v.always ? ' (at 06:00 for a site that works day and night)' : ''}</Checkbox></div>
      <div style={{ marginTop: 8 }}><Checkbox checked={v.weekly} onChange={(e) => set({ weekly: e.target.checked })}>Send a look back to the HSE staff on Monday: the alerts of last week, how fast people answered, what came back and what to change</Checkbox></div>
      <div style={{ marginTop: 8 }}><Checkbox checked={v.plan_watch} onChange={(e) => set({ plan_watch: e.target.checked })}>Watch the planned work too: compare the activities on this site with the weather, and warn when one needs a permit and has none</Checkbox></div>
      <Collapse ghost items={[{ key: 'more', label: 'More: who is told, wind and heat limits, usual work', forceRender: true, children: (
        <>
          <label className="hp-label" htmlFor="sw-people">Who is told, in this order</label>
          <Select id="sw-people" mode="multiple" value={v.people} onChange={(people) => set({ people: people.slice(0, 10) })} optionFilterProp="label" options={data.people.map((p) => ({ value: p.id, label: p.role ? `${p.name} (${p.role})` : p.name }))} style={{ width: '100%' }} />
          <p className="hp-dim">The first person and the holder of the permit are told at once. When nobody answers in 15 minutes, the next person is told, then all HSE staff.</p>
          <label className="hp-label" htmlFor="sw-works">Usual work here</label>
          <Select id="sw-works" mode="multiple" value={v.works} onChange={(works) => set({ works })} options={data.work_types.map((k) => ({ value: k.key, label: k.label }))} style={{ width: '100%' }} />
          <p className="hp-dim">Watched even when there is no permit in SafeTrack.</p>
          <label className="hp-label" htmlFor="sw-words">Other names of this place on permits</label>
          <Input id="sw-words" value={v.words} maxLength={300} onChange={(e) => set({ words: e.target.value })} placeholder="Station A4, North depot" />
          <p className="hp-dim">A permit or lift plan with the name of the site in its location is put on this site by itself.</p>
          <h4>Limits</h4>
          <p className="hp-dim">Automatic uses the limit of the crane in the lift plan, a number in the law of the country when there is one, or a cautious start value. When several limits fit, the lowest counts.</p>
          <div className="sw-limits">{limits.map((l) => { const own = v.own[l.key]; const mine = own !== undefined; const loose = mine && own !== null && (l.key === 'fire_km' ? own < l.auto : own > l.auto); return (
            <div key={l.key}><div><b>{l.label}</b><small>{l.why}</small>{l.law && <small>{l.law}</small>}{loose && <small className="sw-loose">Less cautious than the automatic value. Use it only with a reason.</small>}</div>
              <Segmented value={mine ? 'own' : 'auto'} onChange={(x) => { const o = { ...v.own }; if (x === 'own') o[l.key] = l.auto; else delete o[l.key]; set({ own: o }); }} options={[{ value: 'auto', label: `Automatic (${l.auto})` }, { value: 'own', label: 'My own' }]} aria-label={`${l.label}: automatic or own`} />
              {mine && <InputNumber value={own} min={l.min} max={l.max} step={0.5} addonAfter={l.unit} aria-label={`${l.label}, ${l.unit}`} onChange={(x) => set({ own: { ...v.own, [l.key]: x } })} style={{ width: 210 }} />}</div>); })}</div>
          {site?.known_heat > 0 && <p>{count(site.known_heat, 'known flare or furnace', 'known flares or furnaces')} not reported as a fire. <Button size="small" onClick={async () => { try { onDone(await plannerService.saveSite(site.id, { known_heat: [] })); message.success('Forgotten'); onClose(); } catch (e) { message.error(errorText(e)); } }}>Forget them</Button></p>}
        </>) }]} />
      {err && <Alert type="error" showIcon message={err} />}
    </Modal>
  );
}

function Hours({ st, tz }) {
  const top = Math.max(st.wind_limit.value * 1.3, ...st.hours.map((h) => h.gust || 0)); const lim = st.wind_limit.value;
  return (
    <div className="sw-strip" role="img" aria-label={`Gusts in the next hours: ${st.hours.map((h) => `${h.t} ${n1(h.gust)} m/s${h.thunder ? ' with thunder' : ''}`).join(', ')}. Limit for lifting ${lim} m/s.`}>
      <div className="sw-bars"><u style={{ bottom: `${(100 * lim) / top}%` }}><em>{lim} m/s</em></u>{st.hours.map((h) => <span key={h.ts} title={`${clock(h.ts, tz)}: gusts ${n1(h.gust)} m/s, feels like ${n1(h.feels)} °C, rain ${n1(h.rain)} mm`}><i className={h.gust >= lim ? 'over' : ''} style={{ height: `${(100 * (h.gust || 0)) / top}%` }} /></span>)}</div>
      <div className="sw-ticks">{st.hours.map((h, i) => <small key={h.ts}>{i % 3 === 0 ? h.t : ''}{h.thunder ? ' ⚡' : ''}</small>)}</div>
    </div>
  );
}

function SiteCard({ s, set, reload, edit, sel, kinds, noSite, few }) {
  const [busy, setBusy] = useState(''); const ref = useRef(null); const st = s.status;
  useEffect(() => { if (sel === s.id) ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, [sel, s.id]);
  const run = async (k, fn, ok) => { setBusy(k); try { set(await fn()); if (ok) message.success(ok); } catch (e) { message.error(errorText(e)); } setBusy(''); };
  const now = st?.now; const lift = st?.lift_until; const own = s.measured ? Math.max(s.measured.gust || 0, s.measured.wind || 0) : 0; const here = !!now && own > now.gust; const gust = here ? own : now?.gust;
  return (
    <section className={`hp-card sw-site ${s.colour}`} ref={ref} data-testid={`site-${s.id}`} aria-label={s.name}>
      <div className="hp-sec-head"><div><h3>{s.name}</h3><p className="sw-state"><i style={{ background: COLOUR[s.colour] }} aria-hidden="true" />{STATE[s.colour]}</p>
        <small className="hp-dim">{s.kind_text}. {s.always ? 'Watched day and night' : `Watched ${s.hours_from} to ${s.hours_to}, ${[...s.days].map((d) => DAYS[d].label).join(', ')}`} ({s.tz.replace('_', ' ')}).{s.state === 'off' && s.shift[0] && s.watch ? ` Next: ${clock(s.shift[0], s.tz, true)}.` : ''}</small></div>
        <Space wrap><span className="sw-switch"><Switch checked={s.watch} loading={busy === 'watch'} aria-label={`Live watch of ${s.name}`} onChange={(watch) => run('watch', () => plannerService.saveSite(s.id, { watch }))} /> Live watch</span>
          <Link to={`/site-brief/${s.id}`}><Button type="primary" ghost icon={<FileTextOutlined />}>Morning brief</Button></Link>
          <Link to={`/site-week/${s.id}`}><Button icon={<BarChartOutlined />}>Look back at the week</Button></Link>
          <Button icon={<ReloadOutlined />} loading={busy === 'check'} disabled={!s.watch} onClick={() => run('check', () => plannerService.checkSite(s.id), 'Checked')}>Check now</Button><Button icon={<SettingOutlined />} onClick={() => edit(s)}>Settings</Button>
          <Popconfirm title={`Delete ${s.name} with its alerts and its own logs? Activities, photos and costs stay in the project.`} onConfirm={() => run('del', () => plannerService.removeSite(s.id), 'Deleted')}><Button icon={<DeleteOutlined />} aria-label={`Delete ${s.name}`} /></Popconfirm></Space></div>
      {s.alerts.length > 0 && <ul className="sw-alerts">{s.alerts.map((a) => <AlertRow key={a.id} a={a} tz={s.tz} reload={reload} />)}</ul>}
      {s.watch && !st && <p className="hp-dim">The first check runs in the next minutes.</p>}
      {s.watch && now && <><dl className="sw-now"><div className={gust >= st.wind_limit.value ? 'bad' : ''}><dt>{here ? 'Wind measured on site' : 'Gusts now'}</dt><dd>{n1(gust)} m/s</dd><small>{here ? `at ${clock(utc(s.measured.at), s.tz)}; the weather service says ${n1(now.gust)} m/s; ` : ''}limit for lifting {st.wind_limit.value} m/s, {st.wind_limit.source}</small></div>
        <div><dt>Feels like</dt><dd>{n1(now.feels)} °C</dd><small>{now.sky}</small></div><div><dt>Rain</dt><dd>{n1(now.rain)} mm</dd><small>{now.thunder ? 'thunder now' : 'in the last hour'}</small></div>
        <div className={lift ? '' : 'bad'}><dt>Wind good for lifting</dt><dd>{lift ? `until ${clock(lift, s.tz)}` : 'not now'}</dd><small>by the forecast; measure on site</small></div></dl>
        {st.hours.length > 0 && <Hours st={st} tz={s.tz} />}</>}
      {s.measured && <p role="status"><b>Measured on site at {clock(utc(s.measured.at), s.tz)}:</b> {windText(s.measured)}{s.measured.by ? ` (${s.measured.by})` : ''}</p>}
      <div className="sw-tools"><WindReading siteId={s.id} name={s.name} onDone={reload} /><Link to={`/site-check?location=${encodeURIComponent(s.name)}`}><Button>Check a photo of this site</Button></Link></div>
      <SiteAhead site={s} auto={few} />
      <h4>Permits and lift plans here now</h4>
      {s.permits.length === 0 ? <p className="hp-dim">None in the next day. Write "{s.name}" in the location of a permit and it appears here.</p>
        : <ul className="sw-permits">{s.permits.map((w) => <li key={`${w.kind}${w.ref_id}`}><div><b>{w.name}</b> {w.title}<small>{w.type}. {w.running ? 'Running' : 'Planned'}{w.start && !w.running ? ` from ${clock(w.start, s.tz, true)}` : ''}{w.end ? ` until ${clock(w.end, s.tz, true)}` : ''}.{w.crane ? ` Crane limit ${w.crane} m/s.` : ''}</small>
          {w.outside && <small className="sw-loose">Part of this work is outside the hours that are watched.</small>}{w.gas && <small className="sw-loose">{w.gas}</small>}{w.over && <small className="sw-loose">This permit is past its end and still open.</small>}</div>
          {w.kind === 'permit' && <CrewButton permitId={w.ref_id} name={w.name} crew={w.crew} onChanged={reload} />}{w.how === 'linked' && <Button size="small" onClick={() => run('l', () => plannerService.linkSite(s.id, w.kind, w.ref_id, false))}>Take off</Button>}</li>)}</ul>}
      {s.planned?.length > 0 && <><h4>Also planned here for this shift</h4><ul className="sw-permits" data-testid={`planned-${s.id}`}>{s.planned.map((w) => <li key={w.id}><div><b>{w.title}</b><small>{w.type}. From the activities of the project, watched without a permit.</small></div></li>)}</ul></>}
      {s.work ? <div className="sw-em" data-testid={`work-${s.id}`}><div><b>Work of the project here</b><small>{s.work.finished} of {count(s.work.activities, 'activity', 'activities')} finished, {s.work.actual}% done, {s.work.planned}% planned by today{s.work.late ? `, ${s.work.late} late` : ''}{s.work.blocked ? `, ${s.work.blocked} blocked` : ''}</small>{s.plan_watch === false && <small className="sw-loose">The planned work is not watched. Switch it on in the settings.</small>}</div><Link to={`/project-planner?id=${s.project_id}&tab=site&show=all&site=${s.id}`}><Button>Show the work</Button></Link></div>
        : noSite > 0 && <p className="hp-dim">{count(noSite, 'activity', 'activities')} of this project {noSite === 1 ? 'is' : 'are'} not on a site. <Link to={`/project-planner?id=${s.project_id}&tab=site&show=all`}>Put the work on its site</Link> and it is watched too.</p>}
      {s.emergency && <div className="sw-em" data-testid={`emergency-${s.id}`}><div><b>In an emergency</b>{s.emergency.number || s.emergency.assembly || s.emergency.hospital ? <small>{[s.emergency.number && `Call ${s.emergency.number}`, s.emergency.assembly && `meet at ${s.emergency.assembly}`, s.emergency.hospital].filter(Boolean).join(', ')}</small> : null}
        {s.emergency.missing.length > 0 && <small className="sw-loose">Still open: {s.emergency.missing.join(', ')}</small>}</div><Link to={`/site-emergency/${s.id}`}><Button type={s.emergency.missing.length ? 'primary' : 'default'} ghost={s.emergency.missing.length > 0}>Emergency plan</Button></Link></div>}
      <SiteRecords s={s} kinds={kinds} changed={reload} />
      {s.watch && st && <p className="sw-sources">{st.sources.map((x) => <span key={x.key}><Tag color={x.ok ? 'green' : 'default'}>{x.label}: {x.ok ? (x.at ? clock(x.at, s.tz) : 'no open warning') : 'no data'}</Tag><small>{x.note}</small></span>)}{st.points > 1 && <small>Weather is checked at {st.points} places along this route. The worst one counts.</small>}</p>}
    </section>
  );
}

function History({ project, k }) {
  const [rows, setRows] = useState(null); const [more, setMore] = useState(false); const [err, setErr] = useState('');
  const load = async (before) => { try { const r = await plannerService.siteHistory(project.id, before); setRows((o) => (before ? [...o, ...r.rows] : r.rows)); setMore(r.more); } catch (e) { setErr(errorText(e)); } };
  useEffect(() => { load(); }, [k]); // eslint-disable-line
  if (err) return <Alert type="error" showIcon message={err} />;
  if (!rows) return <Skeleton active />;
  if (!rows.length) return <p className="hp-dim">No past alerts.</p>;
  return <><ul className="sw-history">{rows.map((a) => <li key={a.id}><details><summary><b>{a.site}: {a.title}</b> <small>{when(a.created_at)}, over {when(a.cleared_at)}. {a.answered_by ? `Answered by ${a.answered_by}` : 'Nobody answered'}{a.restarted_by ? `, restart confirmed by ${a.restarted_by}` : ''}.</small></summary>
    <ol>{a.events.map((e, i) => <li key={i}><small>{when(e.at)}</small> {e.by ? `${e.by} ` : ''}{e.what}</li>)}</ol></details></li>)}</ul>{more && <Button onClick={() => load(rows[rows.length - 1].id)}>Show older</Button>}</>;
}

export default function Sites({ p, pro, onCount }) {
  const [d, setD] = useState(null); const [err, setErr] = useState(''); const [dlg, setDlg] = useState(null); const [sel, setSel] = useState(null); const [hist, setHist] = useState(false); const [bring, setBring] = useState(false); const [to, setTo] = useState({});
  const set = useCallback((r) => { if (r?.sites) { setD(r); setErr(''); onCount(r.sites.reduce((n, s) => n + s.alerts.filter((a) => a.status === 'open').length, 0)); } }, [onCount]);
  const load = useCallback(() => plannerService.sites(p.id).then(set).catch((e) => setErr(errorText(e))), [p.id, set]);
  useEffect(() => { load(); const t = setInterval(() => { if (!document.hidden) load(); }, 60000); return () => clearInterval(t); }, [load]);
  if (!d) return err ? <Alert type="error" showIcon message={err} /> : <Skeleton active />;
  const off = !pro || d.finished; const loose = d.loose.filter((x) => x.likely); const rest = d.loose.length - loose.length;
  const put = async (x) => { const id = to[`${x.kind}${x.ref_id}`] || x.site_id || d.sites[0].id; try { set(await plannerService.linkSite(id, x.kind, x.ref_id, true)); message.success('Put on the site'); } catch (e) { message.error(errorText(e)); } };
  return (
    <div className="sw" data-testid="planner-sites">
      {err && <Alert type="warning" showIcon message={`The page could not be refreshed: ${err}`} style={{ marginBottom: 12 }} />}
      <section className="hp-card"><div className="hp-sec-head"><div><h3>Sites and live alerts</h3><p className="hp-dim">Each site is watched in its working hours for wind, storm, heat, rain, flood, fire and ground movement, and compared with the permits, lift plans and planned activities there. SafeTrack warns up to 3 hours ahead and suggests. People on site decide.</p></div>
        <Space wrap><Button icon={<ImportOutlined />} disabled={off} onClick={() => setBring(true)}>Import sites</Button><Button type="primary" icon={<PlusOutlined />} disabled={off} onClick={() => setDlg({})}>Add a site</Button></Space></div>
        {!pro && <Alert type="info" showIcon message="New sites are part of the Pro plan and higher." />}
        {d.sites.length ? <><SitesMap sites={d.sites} onSelect={(id) => { setSel(null); setTimeout(() => setSel(id), 0); }} /><ul className="sw-key">{Object.entries(STATE).filter(([k]) => d.sites.some((s) => s.colour === k)).map(([k, t]) => <li key={k}><i style={{ background: COLOUR[k] }} aria-hidden="true" />{t}</li>)}</ul></>
          : <Empty description="No site yet. Add the places of this project, for example a station, a plant or a pipeline section. You need a name, a place on the map and the working hours." />}
        <details className="sw-honest"><summary>What this watch can and cannot see</summary><ul><li>Wind, storm, heat and rain come from a weather service, checked every 15 minutes. The wind is for 10 m above the ground. Measure it at the height of the work. A reading you enter counts for 30 minutes, and the higher of the two winds counts.</li><li>Fires are seen by NASA satellites a few times a day and can appear hours late.</li><li>Flood risk is a rain and river forecast. Ground and tailings movement comes from satellite radar every 6 to 12 days, for sites in the satellite monitoring.</li><li>Nothing here can see gas or oxygen in a confined space. It uses the gas tests your people record.</li><li>When data is missing, the site says "not watched". It does not replace a competent person, a wind meter or a gas detector.</li></ul></details></section>
      {d.ideas?.length > 0 && <section className="hp-card" data-testid="site-ideas"><h3>Sites of this kind of project</h3><p className="hp-dim">They come from the template. Mark the ones you have on the map, and the live watch starts.</p>
        <ul className="sw-permits">{d.ideas.map((x) => <li key={x.key}><div><b>{x.name}</b><small>{d.kinds.find((k) => k.key === x.kind)?.label}{x.works.length ? `. Usual work: ${x.works.map((w) => d.work_types.find((y) => y.key === w)?.label.toLowerCase()).filter(Boolean).join(', ')}` : ''}</small></div><Space wrap><Button type="primary" ghost disabled={off} onClick={() => setDlg(x)}>Mark on the map</Button><Button aria-label={`We have no ${x.name}`} onClick={async () => { try { set(await plannerService.dropIdea(p.id, x.key)); } catch (e) { message.error(errorText(e)); } }}>We do not have it</Button></Space></li>)}</ul></section>}
      {d.sites.length > 0 && <PhoneAlerts compact />}
      {d.sites.length > 0 && loose.length > 0 && <section className="hp-card" data-testid="site-loose"><h3>Is this work on one of your sites?</h3><p className="hp-dim">These permits and lift plans are not on a site, so nobody is warned for them.</p>
        <ul className="sw-permits">{loose.map((x) => <li key={`${x.kind}${x.ref_id}`}><div><b>{x.name}</b> {x.title}<small>{x.type}{x.place ? `, ${x.place}` : ''}</small></div><Space wrap><Select aria-label={`Site of ${x.name}`} value={to[`${x.kind}${x.ref_id}`] || x.site_id || d.sites[0].id} onChange={(id) => setTo({ ...to, [`${x.kind}${x.ref_id}`]: id })} options={d.sites.map((s) => ({ value: s.id, label: s.name }))} style={{ minWidth: 160 }} /><Button onClick={() => put(x)}>Put on this site</Button></Space></li>)}</ul></section>}
      {d.sites.length > 0 && rest > 0 && <p className="hp-dim">{count(rest, 'other open permit or lift plan', 'other open permits or lift plans')} of your company do not look like part of this project.</p>}
      {d.sites.map((s) => <SiteCard key={s.id} s={s} set={set} reload={load} edit={setDlg} sel={sel} kinds={d.record_kinds || []} noSite={d.no_site || 0} few={d.sites.length <= 4 && !d.finished} />)}
      {d.sites.length > 0 && <SiteScores project={p.id} k={d.sites.length} />}
      {d.sites.length > 0 && <section className="hp-card"><div className="hp-sec-head"><h3>Past alerts</h3><Button onClick={() => setHist(!hist)}>{hist ? 'Hide' : 'Show'}</Button></div>{hist && <History project={p} k={d.sites.map((s) => s.alerts.length).join()} />}</section>}
      <ImportSites open={bring} pid={p.id} near={p.location || p.country} onClose={() => setBring(false)} onDone={load} />
      <SiteDialog open={!!dlg} site={dlg?.id ? dlg : null} idea={dlg?.key ? dlg : null} data={d} project={p} onClose={() => setDlg(null)} onDone={set} />
    </div>
  );
}
