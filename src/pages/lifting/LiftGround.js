// Ground engineering panel: estimated outrigger loads (4-point rigid base) or crawler track pressure across the slew,
// mat sizing and underground features near the pads. Numbers come from lift_ground.py; they are estimates.
import React, { useRef, useState } from 'react';
import { Alert, Tag } from 'antd';
import { CheckCircleFilled, CloseCircleFilled, WarningFilled } from '@ant-design/icons';

const STATUS = { ok: '#0aac23', warn: '#fbb315', stop: '#dc3c3d' };
const TXT = '#191919'; const TXT2 = '#666666'; const GRID = '#e5e7eb';
const G = 9.81;

export function padLevel(loadT, areaM2, allow) {
  if (loadT == null || !areaM2 || !allow) return 'ok';
  const q = (loadT * G) / areaM2;
  return q > allow ? 'stop' : q > 0.8 * allow ? 'warn' : 'ok';
}

// load (or pressure) against the angle from the carrier front, with the allowed line
function AngleCurve({ curve, all, allowed, unit, label }) {
  const box = useRef(null);
  const [tip, setTip] = useState(null);
  const base = (all && all.length > 1 ? all : curve || []).filter((p) => p[1] != null);
  if (base.length < 2) return null;
  const pts = [...base].sort((a, b) => a[0] - b[0]);
  const lift = [...(curve || [])].filter((p) => p[1] != null).sort((a, b) => a[0] - b[0]);
  const W = 640; const H = 230; const L = 44; const R = 12; const T = 14; const B = 30;
  const ymax = Math.max(allowed || 0, ...pts.map((p) => p[1]), ...lift.map((p) => p[1])) * 1.12 || 1;
  const X = (a) => L + (a / 360) * (W - L - R);
  const Y = (v) => T + (1 - v / ymax) * (H - T - B);
  const move = (e) => {
    const r = box.current.getBoundingClientRect();
    const a = (((e.clientX - r.left) / r.width) * W - L) / (W - L - R) * 360;
    const p = pts.reduce((m, q) => (Math.abs(q[0] - a) < Math.abs(m[0] - a) ? q : m), pts[0]);
    setTip({ x: Math.min(r.width - 170, e.clientX - r.left + 10), p });
  };
  return (
    <div className="cc-curves" ref={box} onMouseMove={move} onMouseLeave={() => setTip(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${label} against the slew angle`}>
        {[0, 0.5, 1].map((f) => <g key={f}><line x1={L} x2={W - R} y1={Y(f * ymax)} y2={Y(f * ymax)} stroke={GRID} /><text x={L - 5} y={Y(f * ymax) + 4} textAnchor="end" fontSize="11" fill={TXT2}>{Math.round(f * ymax)}</text></g>)}
        {[0, 90, 180, 270, 360].map((a) => <text key={a} x={X(a)} y={H - 12} textAnchor="middle" fontSize="11" fill={TXT2}>{a === 0 || a === 360 ? 'front' : a === 90 ? 'right' : a === 180 ? 'rear' : 'left'}</text>)}
        {allowed != null && <g><line x1={L} x2={W - R} y1={Y(allowed)} y2={Y(allowed)} stroke={STATUS.stop} strokeDasharray="5 4" /><text x={W - R} y={Y(allowed) - 4} textAnchor="end" fontSize="11" fill={TXT}>Allowed {Math.round(allowed * 10) / 10} {unit}</text></g>}
        <polyline points={pts.map((p) => `${X(p[0])},${Y(p[1])}`).join(' ')} fill="none" stroke="#9dc8f7" strokeWidth="2" strokeLinejoin="round" />
        {lift.length > 1 && <polyline points={lift.map((p) => `${X(p[0])},${Y(p[1])}`).join(' ')} fill="none" stroke="#1757ac" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />}
        {tip && <g><line x1={X(tip.p[0])} x2={X(tip.p[0])} y1={T} y2={H - B} stroke={TXT2} /><circle cx={X(tip.p[0])} cy={Y(tip.p[1])} r="5" fill="#257de0" stroke="#fff" strokeWidth="2" /></g>}
      </svg>
      {tip && <div className="cc-tip" style={{ left: tip.x, top: 4 }}>{`${Math.round(tip.p[0])}° from the front: ${tip.p[1]} ${unit}`}</div>}
      <div className="cc-legend">
        <span className="cc-key"><i style={{ background: '#9dc8f7' }} />All round at the largest radius</span>
        {lift.length > 1 && <span className="cc-key"><i style={{ background: '#1757ac', height: 5 }} />This lift&apos;s slew</span>}
        {allowed != null && <span className="cc-key"><i className="cc-dash" style={{ borderColor: '#dc3c3d' }} />Allowed</span>}
      </div>
    </div>
  );
}

// plan sketch of the outrigger base with the worst-case pad loads
function PadSketch({ ge, area, allow }) {
  const w = ge.worst || {};
  const B = ge.base_m; const S = ge.spread_m;
  const W = 300; const H = 300; const k = Math.min(200 / S, 200 / B);
  const cx = W / 2; const cy = H / 2;
  const legs = [['Front right', 1, 1], ['Front left', 1, -1], ['Rear left', -1, -1], ['Rear right', -1, 1]];
  const phi = ((w.phi || 0) * Math.PI) / 180;
  const ax = cx + Math.sin(phi) * 110; const ay = cy - Math.cos(phi) * 110;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="lg-sketch" role="img" aria-label="Outrigger pads seen from above with the estimated worst-case loads">
      <rect x={cx - (S * k) / 2} y={cy - (B * k) / 2} width={S * k} height={B * k} fill="none" stroke={GRID} strokeDasharray="4 3" />
      <rect x={cx - 18} y={cy - (B * k) / 2 - 10} width="36" height={B * k + 20} rx="6" fill="#fde68a" stroke="#92400e" opacity="0.7" />
      <text x={cx} y={cy - (B * k) / 2 - 16} textAnchor="middle" fontSize="11" fill={TXT2}>front</text>
      <defs><marker id="lg-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill={TXT} /></marker></defs>
      <line x1={cx} y1={cy} x2={ax} y2={ay} stroke={TXT} strokeWidth="2" markerEnd="url(#lg-arr)" />
      <text x={ax} y={ay - 8} textAnchor="middle" fontSize="11" fill={TXT}>load</text>
      {legs.map(([n, sx, sy], i) => {
        const x = cx + (sy * S * k) / 2; const y = cy - (sx * B * k) / 2;
        const t = (w.loads || [])[i];
        const lvl = padLevel(t, area, allow);
        return (
          <g key={n}>
            <rect x={x - 14} y={y - 14} width="28" height="28" fill={STATUS[lvl]} fillOpacity="0.85" stroke="#fff" strokeWidth="2" />
            <text x={x} y={y + (sx > 0 ? -22 : 34)} textAnchor="middle" fontSize="12" fontWeight="700" fill={TXT}>{t != null ? `${t} t` : '-'}</text>
            <text x={x} y={y + (sx > 0 ? -36 : 48)} textAnchor="middle" fontSize="10" fill={TXT2}>{n}</text>
          </g>
        );
      })}
    </svg>
  );
}

export default function GroundPanel({ res, d }) {
  const ge = res.ground_est;
  if (!ge) return null;
  const allow = Number(d.ground?.allowable_kpa) || null;
  const ml = Number(d.ground?.mat_l_m) || null; const mw = Number(d.ground?.mat_w_m) || null;
  if (!ge.method) {
    return ge.inputs_missing && ge.inputs_missing.length ? (
      <Alert type="info" showIcon className="lp-alert" message="Estimate the outrigger loads"
        description={<>Enter: <ul className="lp-list">{ge.inputs_missing.map((x) => <li key={x}>{x}</li>)}</ul>The maker&apos;s figures are always better; this estimate is a first check.</>} />
    ) : null;
  }
  const mat = ge.mat || {};
  const area = ml && mw ? ml * mw : mat.mat_m ? mat.mat_m * mat.mat_m : null;
  const allowedT = allow && area ? (allow * area) / G : null;
  return (
    <div className="lg">
      <p className="lp-muted">Estimate (rigid base). Use the crane maker&apos;s outrigger or track loads when you have them; enter them above and they are used instead.</p>
      {ge.method === 'outriggers' ? (
        <div className="lg-grid">
          <div>
            <h4 className="cl-h4">Worst case: {ge.worst?.leg?.toLowerCase()} {ge.max_t} t, load {ge.worst?.phi}° from the front</h4>
            <PadSketch ge={ge} area={area} allow={allow} />
          </div>
          <div>
            <h4 className="cl-h4">Heaviest pad load around the slew</h4>
            <AngleCurve curve={ge.curve} all={ge.curve_all} allowed={allowedT} unit="t" label="Heaviest pad load" />
            <div className="lg-mat">
              {mat.mat_m ? (
                <p><b>Suggested mat:</b> {mat.mat_m} × {mat.mat_m} m (at least {mat.area_m2} m²) gives {mat.pressure_kpa} kPa against {allow} kPa allowed.</p>
              ) : allow ? <p><b>Mat:</b> the load is too high for common mats: an engineered platform is needed.</p> : <p>Enter the allowable ground pressure to size the mats.</p>}
              {(mat.notes || []).map((n) => <p key={n} className="lp-muted">{n}</p>)}
              {ge.mat_pressure_kpa != null && <p>Your {ml} × {mw} m mats: <b>{ge.mat_pressure_kpa} kPa</b> under the worst pad.</p>}
              {ge.three_legs_at != null && <Alert type="warning" showIcon message={`At ${ge.three_legs_at}° one pad unloads: the crane stands on three.`} />}
            </div>
          </div>
        </div>
      ) : (
        <div>
          <h4 className="cl-h4">Peak track pressure around the slew: {ge.max_kpa} kPa (at {ge.worst?.phi}° from the front)</h4>
          <AngleCurve curve={ge.curve} all={ge.curve_all} allowed={allow} unit="kPa" label="Peak track pressure" />
        </div>
      )}
      {(ge.underground || []).length > 0 && (
        <div className="lg-ug">
          <h4 className="cl-h4">Underground features near the crane (45° zone: keep at least the depth away)</h4>
          <ul className="lp-list lg-ug-list">
            {ge.underground.map((u) => {
              const lvl = u.depth_m == null ? 'warn' : u.distance_m < u.depth_m ? 'stop' : u.distance_m < u.depth_m + 1 ? 'warn' : 'ok';
              return (
                <li key={u.label + u.nearest}>
                  {lvl === 'stop' ? <CloseCircleFilled className="lp-i-stop" /> : lvl === 'warn' ? <WarningFilled className="lp-i-warn" /> : <CheckCircleFilled className="lp-i-ok" />}
                  {' '}<b>{u.label}</b> <Tag>{u.depth_m != null ? `${u.depth_m} m deep` : 'depth not set'}</Tag> {u.distance_m} m from the {u.nearest.toLowerCase()}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
