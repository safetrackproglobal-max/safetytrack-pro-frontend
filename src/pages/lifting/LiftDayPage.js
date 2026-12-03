// Lift day on a phone: one screen for the lift supervisor and crew. Big buttons, works with poor signal:
// the day data is kept on the phone, and readings / STOP / resume made offline are queued with their own time and
// sent when the connection is back. Starting and finishing the lift need a connection (the server checks them).
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useHistory, useParams } from 'react-router-dom';
import { Alert, Button, Input, InputNumber, Modal, Spin, Tag, message } from 'antd';
import {
  ArrowLeftOutlined, CheckOutlined, CloseOutlined, MinusOutlined, CloudOutlined, StopFilled, PlayCircleFilled, FlagFilled, WifiOutlined, ReloadOutlined,
} from '@ant-design/icons';
import api from '../../services/api';
import './liftDay.css';

const uid = () => { try { return String(JSON.parse(localStorage.getItem('user') || '{}').id || '0'); } catch (e) { return '0'; } };
const cacheKey = (id) => `lift:day:${uid()}:${id}`;
const qKey = () => `lift:q:${uid()}`;
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage full */ } };
const offlineErr = (e) => !e?.response || navigator.onLine === false;
const queue = () => read(qKey(), []);

export async function flushLiftQueue() {
  let sent = 0;
  for (const item of queue()) {
    try {
      await api.post(item.url, item.body);
      sent += 1;
      write(qKey(), queue().filter((x) => x.client_id !== item.client_id));
    } catch (e) {
      if (offlineErr(e)) break;                                 // still offline: keep the rest
      write(qKey(), queue().filter((x) => x.client_id !== item.client_id));   // refused by the server: drop it
    }
  }
  return sent;
}

const fmtTime = (iso) => (iso ? new Date(`${iso}Z`).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '');
const ST = { approved: ['Ready to start', 'blue'], in_progress: ['LIFT RUNNING', 'green'], completed: ['Completed', 'default'], stopped: ['Stopped', 'red'],
  draft: ['Draft - not approved', 'default'], submitted: ['Waiting for approval', 'gold'], cancelled: ['Cancelled', 'default'] };

export default function LiftDayPage() {
  const { id } = useParams();
  const history = useHistory();
  const [day, setDay] = useState(() => read(cacheKey(id), null));
  const [online, setOnline] = useState(navigator.onLine !== false);
  const [pending, setPending] = useState(queue().length);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({});
  const [wind, setWind] = useState(null);
  const [gust, setGust] = useState(null);
  const [crew, setCrew] = useState('');
  const [busy, setBusy] = useState('');
  const [problems, setProblems] = useState([]);
  const [stopOpen, setStopOpen] = useState(false);
  const [resumeOpen, setResumeOpen] = useState(false);
  const [finishOpen, setFinishOpen] = useState(false);
  const [note, setNote] = useState('');

  const load = useCallback(async () => {
    try {
      const r = await api.get(`/lifting/${id}/day`);
      setDay(r.data.data); write(cacheKey(id), r.data.data); setOnline(true);
    } catch (e) { if (offlineErr(e)) setOnline(false); }
  }, [id]);
  useEffect(() => {
    load();
    const on = async () => { setOnline(true); const n = await flushLiftQueue(); setPending(queue().length); if (n) message.success(`${n} saved action${n > 1 ? 's' : ''} sent`); load(); };
    const off = () => setOnline(false);
    window.addEventListener('online', on); window.addEventListener('offline', off);
    const t = setInterval(() => { if (navigator.onLine !== false) load(); }, 30000);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); clearInterval(t); };
  }, [load]);

  // send now, or keep it for later when there is no signal
  const send = async (url, body, okText) => {
    const item = { client_id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, url, body: { ...body, at: new Date().toISOString() } };
    try {
      await api.post(item.url, item.body); message.success(okText); load(); return true;
    } catch (e) {
      if (offlineErr(e)) {
        write(qKey(), [...queue(), item]); setPending(queue().length); setOnline(false);
        message.warning('No signal: saved on the phone and will be sent automatically.');
        return true;
      }
      message.error(e?.response?.data?.error || 'Not saved'); return false;
    }
  };

  const items = useMemo(() => (day && day.checklist_items) || [], [day]);
  if (!day) {
    return <div className="ld-page ld-center">{online ? <Spin size="large" /> : <Alert type="warning" showIcon message="No signal and this lift has not been opened on this phone before." />}</div>;
  }
  const p = day.plan; const f = day.figures || {}; const live = day.live || {}; const stopState = day.stop_state || {};
  const [stLabel, stColor] = ST[p.status] || [p.status, 'default'];
  const activePermit = (day.permits || []).find((x) => x.status === 'active');
  const lw = live.latest && live.latest.wind;
  const allAnswered = items.every((it) => answers[it.key]);
  const blockers = items.filter((it) => answers[it.key] === 'no' || (it.critical && answers[it.key] === 'na'));

  const start = async () => {
    setBusy('start'); setProblems([]);
    try {
      await api.post(`/lifting/${id}/start`, { answers, wind_now_ms: wind, attendees: crew.split(/[,\n]/).map((x) => x.trim()).filter(Boolean), tz_offset_min: -new Date().getTimezoneOffset() });
      message.success('Lift started'); setStep(0); load();
    } catch (e) {
      if (offlineErr(e)) message.error('Starting the lift needs signal: the server checks the permit, wind and checklist.');
      else setProblems(e?.response?.data?.problems || [e?.response?.data?.error || 'Could not start']);
    } finally { setBusy(''); }
  };
  const finish = async (outcome) => {
    setBusy('finish');
    try { await api.post(`/lifting/${id}/complete`, { outcome, note, near_miss: false }); message.success('Lift closed'); setFinishOpen(false); load(); } catch (e) {
      message.error(offlineErr(e) ? 'Finishing needs signal. Try again when connected.' : (e?.response?.data?.error || 'Could not finish'));
    } finally { setBusy(''); }
  };
  const saveWind = async () => {
    if (wind == null) return;
    await send(`/lifting/${id}/readings`, { kind: 'wind', value: wind, gust }, 'Wind saved');
    setWind(null); setGust(null);
  };

  return (
    <div className="ld-page">
      <header className="ld-head">
        <Button type="text" icon={<ArrowLeftOutlined />} aria-label="Back to the plan" onClick={() => history.push(`/lifting/${id}`)} />
        <div className="ld-title"><b>{p.ref}</b><span>{p.title}</span></div>
        <Tag color={stColor} className="ld-st">{stLabel}</Tag>
      </header>
      <div className={`ld-net ${online ? 'on' : 'off'}`} role="status">
        <WifiOutlined /> {online ? 'Online' : 'No signal - working from the copy on this phone'}
        {pending > 0 && <span> · {pending} waiting to send</span>}
        {online && <Button size="small" type="text" icon={<ReloadOutlined />} onClick={load} aria-label="Refresh" />}
      </div>

      {stopState.stopped && (
        <div className="ld-stopped" role="alert">
          <StopFilled /> <b>LIFT STOPPED</b>
          <p>{stopState.text} {stopState.by ? `- ${stopState.by}` : ''} {fmtTime(stopState.at)}</p>
          {day.can_run && <Button size="large" onClick={() => setResumeOpen(true)}>Resume (cause dealt with)</Button>}
        </div>
      )}
      {live.state === 'stop' && !stopState.stopped && (
        <Alert type="error" showIcon className="ld-gap" message="Readings over the limits" description={(live.messages || []).filter((m) => m.level === 'stop').map((m) => m.text).join(' ')} />
      )}

      <section className="ld-figs" aria-label="Key figures">
        <div><span>Total lifted</span><b>{f.gross_t ?? '-'} t</b></div>
        <div><span>Capacity used</span><b className={f.utilization_pct > 90 ? 'hot' : ''}>{f.utilization_pct ?? '-'}%</b></div>
        <div><span>Radius</span><b>{f.governing_radius_m ?? '-'} m</b></div>
        <div><span>Wind limit</span><b>{f.wind_limit_ms ?? '-'} m/s</b></div>
      </section>

      <section className="ld-card">
        <h2>Permit</h2>
        {activePermit ? <p className="ok"><CheckOutlined /> {activePermit.number} {activePermit.label}: ACTIVE{activePermit.valid_to ? ` until ${fmtTime(activePermit.valid_to)}` : ''}</p>
          : day.needs_permit ? <p className="bad"><CloseOutlined /> This lift needs an active permit before it starts.</p> : <p>No permit needed for this lift.</p>}
      </section>

      <section className="ld-card">
        <h2><CloudOutlined /> Wind at the crane</h2>
        {lw && <p className={lw.level === 'stop' ? 'bad' : lw.level === 'warn' ? 'warn' : 'ok'}>Last: {lw.value}{lw.gust != null ? ` / gust ${lw.gust}` : ''} m/s at {fmtTime(lw.recorded_at)}. {lw.text}</p>}
        {['approved', 'in_progress'].includes(p.status) && (
          <div className="ld-wind">
            <label><span>Wind m/s</span><InputNumber size="large" min={0} max={80} step={0.5} value={wind} onChange={setWind} inputMode="decimal" aria-label="Wind in metres per second" /></label>
            <label><span>Gust m/s</span><InputNumber size="large" min={0} max={90} step={0.5} value={gust} onChange={setGust} inputMode="decimal" aria-label="Gust in metres per second" /></label>
            <Button size="large" onClick={saveWind} disabled={wind == null}>Save</Button>
          </div>
        )}
      </section>

      {p.status === 'approved' && (
        <section className="ld-card">
          <h2>Pre-lift check {items.length ? `(${Math.min(step + 1, items.length)} of ${items.length})` : ''}</h2>
          {step < items.length ? (
            <div className="ld-q">
              <p className="ld-qtext">{items[step].text}{items[step].critical ? <Tag color="red" className="ld-crit">must be yes</Tag> : null}</p>
              <div className="ld-yn">
                {[['yes', 'Yes', <CheckOutlined key="y" />], ['no', 'No', <CloseOutlined key="n" />], ['na', 'N/A', <MinusOutlined key="a" />]].map(([v, l, ic]) => (
                  <Button key={v} size="large" className={`ld-${v}${answers[items[step].key] === v ? ' sel' : ''}`} icon={ic}
                    disabled={v === 'na' && items[step].critical}
                    onClick={() => { setAnswers({ ...answers, [items[step].key]: v }); setStep(step + 1); }}>{l}</Button>
                ))}
              </div>
              {step > 0 && <Button type="link" onClick={() => setStep(step - 1)}>Back</Button>}
            </div>
          ) : (
            <div className="ld-q">
              {blockers.length > 0 && <Alert type="error" showIcon message="The lift cannot start" description={blockers.map((b) => b.text).join(' · ')} />}
              <label className="ld-l"><span>Wind measured now (m/s)</span><InputNumber size="large" min={0} max={80} step={0.5} value={wind} onChange={setWind} inputMode="decimal" /></label>
              <label className="ld-l"><span>Crew briefed (names, comma separated)</span><Input.TextArea rows={2} value={crew} onChange={(e) => setCrew(e.target.value)} /></label>
              {problems.length > 0 && <Alert type="error" showIcon message="Not started" description={<ul>{problems.map((x) => <li key={x}>{x}</li>)}</ul>} />}
              <Button type="primary" size="large" block icon={<PlayCircleFilled />} loading={busy === 'start'} disabled={!allAnswered || blockers.length > 0 || wind == null || !crew.trim() || !day.can_run}
                onClick={start}>Start the lift</Button>
              {!day.can_run && <p className="ld-muted">Only the lift supervisor, the planner or a supervisor can start the lift.</p>}
              <Button type="link" onClick={() => setStep(0)}>Review the answers</Button>
            </div>
          )}
        </section>
      )}

      {p.status === 'in_progress' && day.can_run && (
        <Button size="large" block className="ld-finish" icon={<FlagFilled />} onClick={() => setFinishOpen(true)}>Finish the lift</Button>
      )}

      {day.method && (
        <details className="ld-card"><summary><b>Method</b></summary><pre className="ld-method">{day.method}</pre></details>
      )}
      <p className="ld-muted ld-gap">Copy from {fmtTime(day.fetched_at)}. Anyone can stop the lift.</p>

      {['approved', 'in_progress'].includes(p.status) && !stopState.stopped && (
        <button type="button" className="ld-stopbtn" onClick={() => setStopOpen(true)} aria-label="Stop the lift"><StopFilled /> STOP</button>
      )}

      <Modal open={stopOpen} title="Stop the lift: why?" footer={null} onCancel={() => setStopOpen(false)} className="ld-modal">
        <p className="ld-muted">Make the load safe first. The supervisor and planner are told at once.</p>
        <div className="ld-reasons">
          {Object.entries(day.stop_reasons || {}).map(([k, l]) => (
            <Button key={k} size="large" block danger={k !== 'other'} onClick={async () => { setStopOpen(false); await send(`/lifting/${id}/stop-now`, { reason: k, note }, 'STOP sent'); setNote(''); }}>{l}</Button>
          ))}
        </div>
        <Input placeholder="Add a note (optional)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} />
      </Modal>
      <Modal open={resumeOpen} title="Resume the lift" okText="Resume" onCancel={() => setResumeOpen(false)} okButtonProps={{ disabled: !note.trim() }}
        onOk={async () => { if (await send(`/lifting/${id}/resume`, { note }, 'Lift resumed')) { setResumeOpen(false); setNote(''); } }}>
        <p>What was done about the cause?</p>
        <Input.TextArea rows={3} value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} />
      </Modal>
      <Modal open={finishOpen} title="Finish the lift" footer={null} onCancel={() => setFinishOpen(false)}>
        <Input.TextArea rows={3} placeholder="Notes (anything that went wrong or should change next time)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={4000} />
        <div className="ld-reasons">
          <Button type="primary" size="large" block loading={busy === 'finish'} onClick={() => finish('completed')}>Completed as planned</Button>
          <Button size="large" block danger loading={busy === 'finish'} onClick={() => finish('stopped')}>Stopped - not completed</Button>
        </div>
      </Modal>
    </div>
  );
}
