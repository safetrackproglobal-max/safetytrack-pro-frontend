// Lift day: live readings (wind, load cell, crane computer), alarms against the plan, crane log import,
// connected devices (anemometer / load cell / LMI gateway) and set-up photos for the permit.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Button, Empty, Input, InputNumber, Modal, Popconfirm, Segmented, Select, Tag, Upload, message } from 'antd';
import {
  CameraOutlined, CheckCircleFilled, CloseCircleFilled, WarningFilled, InfoCircleFilled, UploadOutlined, ApiOutlined, DeleteOutlined,
  CopyOutlined, ReloadOutlined,
} from '@ant-design/icons';
import api from '../../services/api';

const ICON = {
  ok: <CheckCircleFilled className="lp-i-ok" aria-label="OK" />, warn: <WarningFilled className="lp-i-warn" aria-label="Check" />,
  stop: <CloseCircleFilled className="lp-i-stop" aria-label="Stop" />, info: <InfoCircleFilled className="lp-i-info" aria-label="Note" />,
};
const STATE = { ok: ['All readings within the plan', 'success'], warn: ['Check: a reading is close to a limit', 'warning'], stop: ['STOP: a reading is over the plan limits', 'error'] };
const ST_COL = { good: '#0aac23', warning: '#fbb315', critical: '#dc3c3d' };
const time = (iso) => (iso ? new Date(`${iso}Z`).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-');
const ago = (iso) => {
  if (!iso) return '';
  const m = Math.round((Date.now() - new Date(`${iso}Z`).getTime()) / 60000);
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : `${Math.round(m / 60)} h ago`;
};

function WindChart({ series, limit }) {
  const [tip, setTip] = useState(null);
  const pts = (series || []).filter((p) => p[1] != null);
  if (pts.length < 2) return <p className="lp-muted">The wind chart appears after two readings.</p>;
  const W = 640; const H = 170; const L = 34; const R = 10; const T = 12; const B = 22;
  const vals = pts.map((p) => Math.max(p[1] || 0, p[2] || 0));
  const ymax = Math.max(limit || 0, ...vals) * 1.15 || 1;
  const X = (i) => L + (i / (pts.length - 1)) * (W - L - R);
  const Y = (v) => T + (1 - v / ymax) * (H - T - B);
  return (
    <div className="ll-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Wind readings against the limit for this lift">
        {[0, 0.5, 1].map((f) => <g key={f}><line x1={L} x2={W - R} y1={Y(f * ymax)} y2={Y(f * ymax)} stroke="#e5e7eb" /><text x={L - 4} y={Y(f * ymax) + 4} fontSize="10" textAnchor="end" fill="#666">{Math.round(f * ymax)}</text></g>)}
        {limit != null && <g><line x1={L} x2={W - R} y1={Y(limit)} y2={Y(limit)} stroke={ST_COL.critical} strokeDasharray="5 4" /><text x={W - R} y={Y(limit) - 4} fontSize="10" textAnchor="end" fill="#191919">Limit {limit} m/s</text></g>}
        <polyline points={pts.map((p, i) => `${X(i)},${Y(p[1])}`).join(' ')} fill="none" stroke="#257de0" strokeWidth="2" strokeLinejoin="round" />
        {pts.map((p, i) => {
          const v = vals[i]; const c = limit != null && v > limit ? ST_COL.critical : limit != null && v > 0.75 * limit ? ST_COL.warning : '#257de0';
          return <circle key={i} cx={X(i)} cy={Y(v)} r="4.5" fill={c} stroke="#fff" strokeWidth="1.5"
            onMouseEnter={() => setTip({ i, x: X(i), y: Y(v), t: `${time(p[0])}: ${p[1]} m/s${p[2] != null ? `, gust ${p[2]}` : ''}` })} onMouseLeave={() => setTip(null)} />;
        })}
        <text x={L} y={H - 4} fontSize="10" fill="#666">{time(pts[0][0])}</text>
        <text x={W - R} y={H - 4} fontSize="10" fill="#666" textAnchor="end">{time(pts[pts.length - 1][0])}</text>
      </svg>
      {tip && <div className="cc-tip" style={{ left: `${(tip.x / W) * 100}%`, top: 0 }}>{tip.t}</div>}
      <p className="lp-muted">m/s. Dots show the higher of wind and gust; red is over the limit.</p>
    </div>
  );
}

function Thumb({ f }) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    let u = null; let alive = true;
    api.get(`/lifting/files/${f.id}`, { responseType: 'blob' }).then((r) => { if (alive) { u = URL.createObjectURL(r.data); setUrl(u); } }).catch(() => {});
    return () => { alive = false; if (u) URL.revokeObjectURL(u); };
  }, [f.id]);
  return <figure className="ll-thumb">{url ? <img src={url} alt={f.name} /> : <div className="ll-thumb-ph" />}<figcaption>{f.name}</figcaption></figure>;
}

function Devices({ plan, canRead }) {
  const [list, setList] = useState([]);
  const [canEdit, setCanEdit] = useState(false);
  const [name, setName] = useState('');
  const [kind, setKind] = useState('anemometer');
  const [newKey, setNewKey] = useState(null);
  const load = useCallback(() => api.get('/lifting/devices').then((r) => { setList(r.data.data || []); setCanEdit(!!r.data.can_edit); }).catch(() => {}), []);
  useEffect(() => { if (canRead) load(); }, [load, canRead]);
  const create = async () => {
    try { const r = await api.post('/lifting/devices', { name, kind, plan_id: plan.id }); setNewKey(r.data.data); setName(''); load(); } catch (e) { message.error(e?.response?.data?.error || 'Could not add the device'); }
  };
  const bind = async (d, pid) => { try { await api.put(`/lifting/devices/${d.id}`, { plan_id: pid }); load(); } catch (e) { message.error(e?.response?.data?.error || 'Could not change'); } };
  const mine = list.filter((d) => d.plan_id === plan.id && d.active);
  const free = list.filter((d) => d.plan_id !== plan.id && d.active);
  const url = `${(api.defaults && api.defaults.baseURL) || ''}/lifting/ingest`;
  return (
    <div className="ll-devices">
      {mine.length === 0 ? <p className="lp-muted">No device sends readings to this lift yet. Readings can still be typed in or imported.</p> : (
        <ul className="ll-dev-list">
          {mine.map((d) => (
            <li key={d.id}><ApiOutlined /> <b>{d.name}</b> <Tag>{d.kind_label}</Tag>
              <span className="lp-muted">{d.last_seen_at ? `last data ${ago(d.last_seen_at)}` : 'no data yet'} · key …{d.key_hint}</span>
              {canEdit && <Button size="small" onClick={() => bind(d, null)}>Disconnect</Button>}</li>
          ))}
        </ul>
      )}
      {canEdit && (
        <div className="ll-dev-add">
          {free.length > 0 && (
            <Select placeholder="Connect a device you already have" style={{ minWidth: 240 }} onChange={(v) => bind(free.find((x) => x.id === v), plan.id)}
              options={free.map((d) => ({ value: d.id, label: `${d.name} (${d.kind_label})${d.plan_id ? ' - on another lift' : ''}` }))} value={null} />
          )}
          <Input placeholder="New device name, e.g. Anemometer on crane 3" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} style={{ maxWidth: 300 }} />
          <Select value={kind} onChange={setKind} style={{ width: 210 }} options={[
            { value: 'anemometer', label: 'Anemometer' }, { value: 'load_cell', label: 'Load cell' }, { value: 'lmi', label: 'Crane computer / LMI gateway' }, { value: 'gateway', label: 'Multi-sensor gateway' }]} />
          <Button icon={<ApiOutlined />} disabled={!name.trim()} onClick={create}>Add device</Button>
        </div>
      )}
      <Modal open={!!newKey} title="Device key - copy it now" onCancel={() => setNewKey(null)} onOk={() => setNewKey(null)} okText="I have copied it" cancelButtonProps={{ style: { display: 'none' } }}>
        {newKey && (
          <>
            <p>This key is shown once. Put it in the device or gateway settings. Anyone with the key can send readings to this lift.</p>
            <Input.Group compact>
              <Input value={newKey.key} readOnly style={{ width: 'calc(100% - 44px)', fontFamily: 'Consolas, monospace' }} />
              <Button icon={<CopyOutlined />} aria-label="Copy key" onClick={() => { navigator.clipboard && navigator.clipboard.writeText(newKey.key); message.success('Copied'); }} />
            </Input.Group>
            <p className="lp-muted" style={{ marginTop: 10 }}>The device sends JSON by HTTPS POST to:</p>
            <pre className="ll-code">{`POST ${url}\nX-Device-Key: ${newKey.key.slice(0, 8)}…\n{"wind_ms": 7.4, "gust_ms": 11.2}\n{"load_t": 8.1, "radius_m": 18, "lmi_pct": 78}`}</pre>
          </>
        )}
      </Modal>
    </div>
  );
}

export default function LiftLive({ plan, onChanged }) {
  const [live, setLive] = useState(null);
  const [kind, setKind] = useState('wind');
  const [f, setF] = useState({});
  const [busy, setBusy] = useState('');
  const timer = useRef(null);
  const open = ['approved', 'in_progress'].includes(plan.status);
  const load = useCallback(async () => {
    try { const r = await api.get(`/lifting/${plan.id}/readings`); setLive(r.data.data); } catch (e) { /* keep the last data */ }
  }, [plan.id]);
  useEffect(() => {
    load();
    if (open) timer.current = setInterval(load, 20000);
    return () => clearInterval(timer.current);
  }, [load, open]);
  const add = async () => {
    setBusy('add');
    try { const r = await api.post(`/lifting/${plan.id}/readings`, { kind, ...f }); setLive(r.data.data); setF({}); message.success('Reading saved'); } catch (e) { message.error(e?.response?.data?.error || 'Could not save'); } finally { setBusy(''); }
  };
  const del = async (r) => { try { await api.delete(`/lifting/readings/${r.id}`); load(); } catch (e) { message.error(e?.response?.data?.error || 'Could not remove'); } };
  const importCsv = async ({ file, onSuccess, onError }) => {
    const fd = new FormData(); fd.append('file', file);
    try { const r = await api.post(`/lifting/${plan.id}/readings/import`, fd); setLive(r.data.data.live); message.success(`${r.data.data.imported} readings imported`); onSuccess && onSuccess(); } catch (e) { onError && onError(e); message.error(e?.response?.data?.error || 'Import failed'); }
  };
  const uploadSetup = async ({ file, onSuccess, onError }) => {
    const fd = new FormData(); fd.append('file', file); fd.append('kind', 'setup');
    try { await api.post(`/lifting/${plan.id}/files`, fd); message.success('Set-up photo added'); onSuccess && onSuccess(); onChanged && onChanged(); } catch (e) { onError && onError(e); message.error(e?.response?.data?.error || 'Upload failed'); }
  };
  if (!live) return <div className="lp-loading">Loading…</div>;
  const L = live.latest || {};
  const [stText, stType] = STATE[live.state] || STATE.ok;
  const setups = (plan.files || []).filter((x) => x.kind === 'setup');
  const num = (k, label, unit, opts = {}) => (
    <label className="lp-f"><span>{label}</span><InputNumber value={f[k]} min={0} step={opts.step || 0.1} addonAfter={unit} onChange={(v) => setF({ ...f, [k]: v })} aria-label={label} inputMode="decimal" /></label>
  );
  return (
    <div className="ll">
      {!open && <Alert type="info" showIcon className="lp-alert" message={plan.status === 'draft' || plan.status === 'submitted' ? 'Readings are taken on the day, once the plan is approved.' : 'This lift is closed. Readings are kept with the record.'} />}
      {(live.readings || []).length > 0 && (
        <Alert type={stType} showIcon className="lp-alert ll-state" message={stText}
          description={live.messages.length ? <ul className="lp-list">{live.messages.map((m) => <li key={m.text}>{m.text}</li>)}</ul> : null}
          action={<Button size="small" icon={<ReloadOutlined />} onClick={load}>Refresh</Button>} />
      )}
      <div className="ll-cards">
        <article className={`ll-card ll-${L.wind?.level || 'none'}`}>
          <h3>Wind at the crane</h3>
          <div className="ll-big">{L.wind ? `${L.wind.value}${L.wind.gust != null ? ` / ${L.wind.gust}` : ''}` : '-'}<small> m/s{L.wind?.gust != null ? ' (wind / gust)' : ''}</small></div>
          <p>{L.wind ? <>{ICON[L.wind.level]} {L.wind.text}</> : `Limit for this lift: ${live.wind_limit_ms ?? '-'} m/s`}</p>
          {L.wind && <small className="lp-muted">{ago(L.wind.recorded_at)} · {L.wind.source}</small>}
        </article>
        <article className={`ll-card ll-${L.load?.level || 'none'}`}>
          <h3>Load cell</h3>
          <div className="ll-big">{L.load ? L.load.value : '-'}<small> t measured</small></div>
          <p>{L.load ? <>{ICON[L.load.level]} {L.load.text}</> : `Planned: ${live.planned_net_t ?? '-'} t`}</p>
          {L.load && <small className="lp-muted">{ago(L.load.recorded_at)} · {L.load.source}</small>}
        </article>
        <article className={`ll-card ll-${L.lmi?.level || 'none'}`}>
          <h3>Crane computer (LMI)</h3>
          <div className="ll-big">{L.lmi?.pct != null ? `${L.lmi.pct}%` : '-'}<small>{L.lmi?.radius_m != null ? ` at ${L.lmi.radius_m} m` : ''}</small></div>
          <p>{L.lmi ? <>{ICON[L.lmi.level]} {L.lmi.text}</> : 'Type the % shown on the crane, or import its log.'}</p>
          {L.lmi && <small className="lp-muted">{ago(L.lmi.recorded_at)} · {L.lmi.source}</small>}
        </article>
      </div>
      <div className="ll-grid">
        <section className="lt-card">
          <h3>Wind during the lift</h3>
          <WindChart series={live.series?.wind} limit={live.wind_limit_ms} />
        </section>
        {open && (
          <section className="lt-card">
            <h3>Add a reading</h3>
            <Segmented value={kind} onChange={(v) => { setKind(v); setF({}); }} options={[{ value: 'wind', label: 'Wind' }, { value: 'load', label: 'Load cell' }, { value: 'lmi', label: 'Crane computer' }]} />
            <div className="lp-row" style={{ marginTop: 10 }}>
              {kind === 'wind' && <>{num('value', 'Wind', 'm/s')}{num('gust', 'Gust', 'm/s')}</>}
              {kind === 'load' && <>{num('value', 'Measured weight', 't', { step: 0.05 })}{num('radius_m', 'Radius', 'm')}</>}
              {kind === 'lmi' && <>{num('pct', 'Capacity used', '%', { step: 1 })}{num('radius_m', 'Radius', 'm')}{num('value', 'Load shown', 't')}</>}
            </div>
            <Input placeholder="Note (where measured, who)" value={f.note} maxLength={300} onChange={(e) => setF({ ...f, note: e.target.value })} />
            <div className="ll-actions">
              <Button type="primary" loading={busy === 'add'} onClick={add}>Save reading</Button>
              <Upload customRequest={importCsv} showUploadList={false} accept=".csv,text/csv"><Button icon={<UploadOutlined />}>Import crane / load-cell log (CSV)</Button></Upload>
            </div>
            <p className="lp-muted">CSV headers are matched by name: Time, Load (t or kg), Radius (m), Utilisation %, Wind m/s, Gust.</p>
          </section>
        )}
      </div>
      <section className="lt-card">
        <h3>Set-up photos</h3>
        <p className="lp-muted">Photograph the outriggers, mats and the crane as set up. Complex, critical, tandem and people-lift permits need one before they are accepted.</p>
        <div className="ll-thumbs">{setups.map((x) => <Thumb key={x.id} f={x} />)}</div>
        {!['completed', 'stopped', 'cancelled'].includes(plan.status) && (
          <Upload customRequest={uploadSetup} showUploadList={false} accept="image/*" capture="environment"><Button icon={<CameraOutlined />}>Take or add a set-up photo</Button></Upload>
        )}
      </section>
      <section className="lt-card">
        <h3>Connected devices</h3>
        <Devices plan={plan} canRead />
      </section>
      <section className="lt-card">
        <h3>All readings</h3>
        {(live.readings || []).length === 0 ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No readings yet" /> : (
          <div className="ll-table-wrap">
            <table className="lt-table ll-table">
              <thead><tr><th>Time</th><th>Type</th><th>Reading</th><th>Against the plan</th><th>Source</th><th aria-label="Actions" /></tr></thead>
              <tbody>
                {live.readings.map((r) => (
                  <tr key={r.id} className={`ll-row-${r.level}`}>
                    <td>{time(r.recorded_at)}</td><td>{r.kind_label}</td>
                    <td>{r.kind === 'wind' ? `${r.value} m/s${r.gust != null ? `, gust ${r.gust}` : ''}` : r.kind === 'load' ? `${r.value} t` : `${r.pct != null ? `${r.pct} %` : ''}${r.value != null ? ` ${r.value} t` : ''}`}{r.radius_m != null ? ` at ${r.radius_m} m` : ''}</td>
                    <td>{ICON[r.level]} {r.text}{r.note ? <small className="lp-muted"> · {r.note}</small> : null}</td>
                    <td>{r.source}</td>
                    <td><Popconfirm title="Remove this reading?" onConfirm={() => del(r)}><Button size="small" type="text" icon={<DeleteOutlined />} aria-label="Remove reading" /></Popconfirm></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
