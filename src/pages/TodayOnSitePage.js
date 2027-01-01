// Today on site: one board for the supervisor and the site office screen, built only from today's records
// (stop-work, lone workers, gas tests, lifts, permits, isolations, bypasses, blasts, temporary works, Ready Checks,
// competence of the people doing today's high-risk work, roll call, equipment, CAPA, incidents, toolbox talk, weather).
// Refreshes every minute. "Screen mode" fills the screen with large text for a TV in the site office.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useHistory } from 'react-router-dom';
import { Alert, Button, Empty, Skeleton, Switch, Tag, Tooltip, Typography } from 'antd';
import {
  CheckCircleFilled, CloseCircleFilled, WarningFilled, FullscreenOutlined, FullscreenExitOutlined, ReloadOutlined, CloudOutlined, InfoCircleFilled,
} from '@ant-design/icons';
import api from '../services/api';
import { errorText } from '../services/siteSafetyService';
import FloodPlanning from '../components/flood/FloodPlanning';
import './todayOnSite.css';

const { Title, Text } = Typography;
const ICON = { red: <CloseCircleFilled />, amber: <WarningFilled />, green: <CheckCircleFilled />, info: <InfoCircleFilled /> };
const WORD = { red: 'Act now', amber: 'Watch', green: 'OK', info: 'Info' };
const hhmm = (d) => (d ? new Date(d).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '');

function Item({ x, go }) {
  return (
    <button type="button" className={`tos-item tos-${x.level}`} onClick={() => x.url && go(x.url)} disabled={!x.url}>
      <span className="tos-ic" aria-label={WORD[x.level]}>{ICON[x.level]}</span>
      <span className="tos-tx">
        <b>{x.title}</b>
        {x.sub && <span>{x.sub}</span>}
      </span>
      {x.at && <span className="tos-at">{hhmm(x.at)}</span>}
    </button>
  );
}

function Section({ title, items, empty, go, testid }) {
  return (
    <section className="tos-sec" data-testid={testid}>
      <h3>{title}{items.length > 0 && <span className="tos-count">{items.length}</span>}</h3>
      {items.length ? items.map((x, i) => <Item key={`${x.kind}${i}`} x={x} go={go} />) : <p className="tos-empty"><CheckCircleFilled /> {empty}</p>}
    </section>
  );
}

function Weather({ w, err }) {
  if (err) return <section className="tos-sec"><h3><CloudOutlined /> Weather</h3><p className="tos-empty">{err}</p></section>;
  if (!w) return <section className="tos-sec"><h3><CloudOutlined /> Weather</h3><Skeleton active paragraph={{ rows: 2 }} /></section>;
  const n = w.now || {};
  const lvl = { low: 'green', moderate: 'amber', high: 'red', extreme: 'red' }[w.overall] || 'green';
  return (
    <section className="tos-sec" data-testid="tos-weather">
      <h3><CloudOutlined /> Weather · {w.location?.name || ''}</h3>
      <div className={`tos-wx tos-${lvl}`}>
        <b>Weather risk: {w.overall_text}</b>
        <span>{w.headline}</span>
        <span className="tos-wxn">{n.condition} · {n.temp_c != null ? `${Math.round(n.temp_c)}°C` : '-'} (feels {n.feels_c != null ? `${Math.round(n.feels_c)}°C` : '-'}) · gusts {n.gust_ms ?? '-'} m/s · UV {n.uv ?? '-'}</span>
        {(w.lifts || []).slice(0, 3).map((l) => <span key={l.ref} className="tos-wxl">Over the wind limit: {l.text}</span>)}
        {w.best_window && <span>Best working window: {w.best_window}</span>}
      </div>
    </section>
  );
}

export default function TodayOnSitePage() {
  const history = useHistory();
  const [d, setD] = useState(null);
  const [err, setErr] = useState(null);
  const [wx, setWx] = useState(null);
  const [wxErr, setWxErr] = useState(null);
  const [screen, setScreen] = useState(false);
  const [auto, setAuto] = useState(true);
  const [busy, setBusy] = useState(false);
  const box = useRef(null);
  const tz = -new Date().getTimezoneOffset();

  const load = useCallback(async () => {
    setBusy(true);
    try { const r = await api.get(`/today?tz=${tz}`); setD(r.data.data); setErr(null); } catch (e) { setErr(errorText(e)); }
    setBusy(false);
  }, [tz]);
  const loadWx = useCallback(async () => {
    let loc = '';
    try { loc = localStorage.getItem('esg:location') || localStorage.getItem('weather:location') || ''; } catch (e) { loc = ''; }
    try { const r = await api.get(`/weather/safety-analysis?ai=0${loc ? `&location=${encodeURIComponent(loc)}` : ''}`); setWx(r.data.data || r.data); setWxErr(null); } catch (e) { setWxErr('Weather is not available right now.'); }
  }, []);
  useEffect(() => { load(); loadWx(); }, [load, loadWx]);
  useEffect(() => {
    if (!auto) return undefined;
    const a = setInterval(load, 60000); const b = setInterval(loadWx, 15 * 60000);
    return () => { clearInterval(a); clearInterval(b); };
  }, [auto, load, loadWx]);
  useEffect(() => {
    const onFs = () => setScreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);
  const toggleScreen = async () => {
    try {
      if (!document.fullscreenElement && box.current && box.current.requestFullscreen) await box.current.requestFullscreen();
      else if (document.fullscreenElement) await document.exitFullscreen();
      else setScreen(!screen);
    } catch (e) { setScreen(!screen); }
  };
  const go = (url) => { if (!screen) history.push(url); };

  if (err && !d) return <div className="tos"><Alert type="error" showIcon message={err} /></div>;
  if (!d) return <div className="tos"><Skeleton active paragraph={{ rows: 8 }} /></div>;
  const h = d.headline || {};
  const rc = d.ready_checks || { total: 0, stop: 0, lone_active: 0 };
  ['act_now', 'work', 'people', 'site'].forEach((k) => { if (!Array.isArray(d[k])) d[k] = []; });
  const status = h.red ? 'red' : h.amber ? 'amber' : 'green';
  const dateText = new Date(`${d.date}T12:00:00`).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' });
  return (
    <div ref={box} className={`tos${screen ? ' tos-screen' : ''}`}>
      <div className="tos-head">
        <div>
          <Title level={screen ? 1 : 3} style={{ margin: 0 }}>Today on site</Title>
          <Text type="secondary">{dateText} · updated {hhmm(d.generated_at)}</Text>
        </div>
        <div className="tos-tools">
          <span className="tos-tog"><Switch size="small" aria-label="Update every minute" checked={auto} onChange={setAuto} /> Update every minute</span>
          <Tooltip title="Refresh now"><Button icon={<ReloadOutlined spin={busy} />} onClick={() => { load(); loadWx(); }} aria-label="Refresh" /></Tooltip>
          <Button type={screen ? 'primary' : 'default'} icon={screen ? <FullscreenExitOutlined /> : <FullscreenOutlined />} onClick={toggleScreen}>{screen ? 'Exit screen mode' : 'Screen mode'}</Button>
          {!screen && <Button onClick={() => history.push('/site-index')}>Site safety index</Button>}
        </div>
      </div>
      <div className={`tos-banner tos-${status}`} data-testid="tos-banner">
        {ICON[status]}
        <b>{h.red ? `${h.red} thing${h.red > 1 ? 's' : ''} need${h.red > 1 ? '' : 's'} action now` : h.amber ? 'Nothing stopped: some things to watch' : 'No problem found in today\'s records'}</b>
        {h.amber > 0 && h.red > 0 && <span>{h.amber} to watch</span>}
      </div>
      <div className="tos-kpis">
        <div><b>{rc.total}</b><span>Ready Checks today</span></div>
        <div className={rc.stop ? 'tos-k-red' : ''}><b>{rc.stop}</b><span>stopped a job</span></div>
        <div><b>{rc.lone_active}</b><span>lone workers out</span></div>
        <div><b>{d.lifts_today}</b><span>lifts today</span></div>
        <div className={d.toolbox_talk ? '' : 'tos-k-amber'}><b>{d.toolbox_talk ? (d.toolbox_talk.delivered ? '✓' : '…') : '–'}</b>
          <span>{d.toolbox_talk ? `Toolbox talk: ${d.toolbox_talk.title}${d.toolbox_talk.delivered ? ` (${d.toolbox_talk.attendees} attended)` : ' (not delivered yet)'}` : 'No toolbox talk today'}</span></div>
      </div>
      <div className="tos-grid">
        <Section testid="tos-act" title="Act now" items={d.act_now} go={go} empty="Nothing needs action right now." />
        <Section testid="tos-work" title="High-risk work today" items={d.work} go={go} empty="No lifts, permits, isolations or blasts recorded for today." />
        <Section testid="tos-people" title="People and competence" items={d.people} go={go}
          empty={d.competence_register ? 'Everyone on today\'s high-risk work holds the competence on record.' : 'Add competence records (Competence matrix) to check the people on today\'s work.'} />
        <Section testid="tos-site" title="Site" items={d.site} go={go} empty="No equipment, corrective action or incident problems today." />
        <Weather w={wx} err={wxErr} />
      </div>
      {!screen && <div style={{ marginTop: 12 }}><FloodPlanning compact /></div>}
      <p className="tos-note">{d.note}</p>
      {!d.act_now.length && !d.work.length && !d.people.length && !d.site.length && (
        <Empty description="Nothing recorded for today yet. Ready Checks, lifts, permits and toolbox talks appear here as they are recorded." />
      )}
      <div className="tos-legend"><Tag color="red">Red: act now</Tag><Tag color="orange">Amber: watch</Tag><Tag color="green">Green: in order</Tag></div>
    </div>
  );
}
