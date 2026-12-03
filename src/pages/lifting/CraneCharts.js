// Load chart visuals: heat-map table, capacity curves per boom length, capacity rose (all round the crane)
// and the slew profile (utilisation from pick to set-down). Plain SVG/HTML, hover tooltips, legends, text in text inks.
// Colours: sequential blue ramp for magnitude/ordered boom lengths; status colours (with labels) for utilisation.
import React, { useMemo, useRef, useState } from 'react';

const SEQ = ['#cce3fd', '#b6d5f8', '#9dc8f7', '#84b9f3', '#6aabf1', '#519ced', '#338ced', '#257de0', '#2370cd', '#1b64be', '#1757ac', '#0f4a96', '#0e3d7e'];
export const STATUS = { good: '#0aac23', warning: '#fbb315', serious: '#f18a59', critical: '#dc3c3d', none: '#9ca3af' };
export const utilStatus = (u, cap) => {
  if (cap == null) return ['critical', 'Not allowed'];
  if (u == null) return ['none', '-'];
  if (u > 100) return ['critical', 'Over capacity'];
  if (u > 90) return ['serious', 'Over 90 %'];
  if (u > 75) return ['warning', 'Over 75 %'];
  return ['good', 'Within 75 %'];
};
const TXT = '#191919'; const TXT2 = '#666666'; const GRID = '#e5e7eb';
const seqStep = (t) => SEQ[Math.max(0, Math.min(SEQ.length - 1, Math.round(t * (SEQ.length - 1))))];
const fmt = (x, n = 1) => (x == null ? '-' : Number(x).toFixed(n).replace(/\.0+$/, ''));

function Tip({ tip }) {
  if (!tip) return null;
  return <div className="cc-tip" style={{ left: tip.x, top: tip.y }} role="status">{tip.lines.map((l) => <div key={l}>{l}</div>)}</div>;
}

// ───────────────────────────────────────────────────────────── heat-map table
export function ChartHeat({ config, zone, boom, radius }) {
  const z = (config.zones || []).find((x) => x.name === zone) || (config.zones || [])[0];
  if (!z) return null;
  const vals = z.table.flat().filter((v) => v != null);
  const max = Math.max(1, ...vals);
  const bi = boom != null ? (config.boom_lengths || []).findIndex((b) => b >= boom - 1e-6) : -1;
  const ri = radius != null ? (config.radii || []).findIndex((r) => r >= radius - 1e-6) : -1;
  return (
    <div className="cc-heat-wrap">
      <table className="cc-heat" aria-label={`Load chart, ${z.name === '360' ? 'all round' : `over the ${z.name}`}: capacity in tonnes by radius and boom length`}>
        <thead>
          <tr><th scope="col">Radius (m) \ boom (m)</th>{config.boom_lengths.map((b, j) => <th key={b} scope="col" className={j === bi ? 'cc-hl' : ''}>{fmt(b)}</th>)}</tr>
        </thead>
        <tbody>
          {config.radii.map((r, i) => (
            <tr key={r}>
              <th scope="row" className={i === ri ? 'cc-hl' : ''}>{fmt(r)}</th>
              {z.table[i].map((v, j) => {
                const t = v == null ? 0 : v / max;
                const bg = v == null ? undefined : seqStep(0.08 + t * 0.92);
                const sel = i === ri && j === bi;
                return (
                  <td key={j} className={`${v == null ? 'cc-blank' : ''}${sel ? ' cc-sel' : ''}`} style={{ background: bg, color: t > 0.55 ? '#ffffff' : TXT }}
                    title={v == null ? `${fmt(r)} m, boom ${fmt(config.boom_lengths[j])} m: not allowed` : `${fmt(r)} m, boom ${fmt(config.boom_lengths[j])} m: ${v} t`}>
                    {v == null ? '–' : fmt(v)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="cc-legend" aria-hidden="true">
        <span>Capacity</span><span className="cc-ramp" style={{ background: `linear-gradient(90deg, ${SEQ[1]}, ${SEQ[12]})` }} /><span>{fmt(max)} t</span>
        <span className="cc-blank-key">–</span><span>not allowed</span>
        {bi >= 0 && <span className="cc-hl-key">Highlighted: this plan</span>}
      </div>
    </div>
  );
}

// ───────────────────────────────────────────────────────────── capacity curves (one line per boom length)
export function CapacityCurves({ config, zone, boom, radius, load, height = 280 }) {
  const box = useRef(null);
  const [tip, setTip] = useState(null);
  const z = (config.zones || []).find((x) => x.name === zone) || (config.zones || [])[0];
  const W = 640; const H = height; const L = 46; const R = 110; const T = 14; const B = 34;
  const series = useMemo(() => (z ? config.boom_lengths.map((b, j) => ({
    boom: b, pts: config.radii.map((r, i) => [r, z.table[i][j]]).filter(([, v]) => v != null),
  })).filter((s) => s.pts.length) : []), [config, z]);
  if (!z || !series.length) return null;
  const xs = config.radii; const xmax = Math.max(...xs) * 1.02; const xmin = Math.min(...xs);
  const ymax = Math.max(...series.flatMap((s) => s.pts.map((p) => p[1]))) * 1.08;
  const X = (x) => L + ((x - xmin) / (xmax - xmin || 1)) * (W - L - R);
  const Y = (y) => T + (1 - y / ymax) * (H - T - B);
  const n = series.length;
  const col = (j) => SEQ[Math.round(3 + (j / Math.max(1, n - 1)) * 9)];
  const yt = [0, 0.25, 0.5, 0.75, 1].map((f) => f * ymax);
  const move = (e) => {
    const r = box.current.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const xr = xmin + ((px - L) / (W - L - R)) * (xmax - xmin);
    const near = xs.reduce((a, c) => (Math.abs(c - xr) < Math.abs(a - xr) ? c : a), xs[0]);
    const i = xs.indexOf(near);
    const lines = [`Radius ${fmt(near)} m`, ...config.boom_lengths.map((b, j) => (z.table[i][j] != null ? `Boom ${fmt(b)} m: ${z.table[i][j]} t` : null)).filter(Boolean)];
    setTip({ x: Math.min(r.width - 170, e.clientX - r.left + 12), y: 8, lines, rx: near });
  };
  return (
    <div className="cc-curves" ref={box} onMouseMove={move} onMouseLeave={() => setTip(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Capacity against radius for each boom length">
        {yt.map((v) => <g key={v}><line x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} stroke={GRID} /><text x={L - 6} y={Y(v) + 4} textAnchor="end" fontSize="11" fill={TXT2}>{fmt(v, 0)}</text></g>)}
        {xs.filter((_, i) => i % Math.ceil(xs.length / 10) === 0).map((x) => <text key={x} x={X(x)} y={H - B + 16} textAnchor="middle" fontSize="11" fill={TXT2}>{fmt(x)}</text>)}
        <text x={L} y={H - 4} fontSize="11" fill={TXT2}>Radius (m)</text>
        <text x={4} y={T + 4} fontSize="11" fill={TXT2}>t</text>
        {load != null && load > 0 && load < ymax && (
          <g><line x1={L} x2={W - R} y1={Y(load)} y2={Y(load)} stroke={STATUS.critical} strokeDasharray="5 4" strokeWidth="1.5" />
            <text x={W - R + 4} y={Y(load) + 4} fontSize="11" fill={TXT}>Load {fmt(load, 2)} t</text></g>
        )}
        {series.map((s, j) => (
          <g key={s.boom}>
            <polyline points={s.pts.map(([x, y]) => `${X(x)},${Y(y)}`).join(' ')} fill="none" stroke={col(j)}
              strokeWidth={boom != null && Math.abs(s.boom - boom) < 1e-6 ? 3.5 : 2} strokeLinejoin="round" strokeLinecap="round" />
            {(j === 0 || j === n - 1 || (boom != null && Math.abs(s.boom - boom) < 1e-6)) && (
              <text x={X(s.pts[s.pts.length - 1][0]) + 6} y={Y(s.pts[s.pts.length - 1][1]) + 4} fontSize="11" fill={TXT}>{fmt(s.boom)} m</text>
            )}
          </g>
        ))}
        {radius != null && <line x1={X(radius)} x2={X(radius)} y1={T} y2={H - B} stroke={TXT} strokeDasharray="3 3" />}
        {tip && <line x1={X(tip.rx)} x2={X(tip.rx)} y1={T} y2={H - B} stroke={TXT2} />}
      </svg>
      <div className="cc-legend">
        <span>Boom length</span>
        {series.map((s, j) => <span key={s.boom} className="cc-key"><i style={{ background: col(j) }} />{fmt(s.boom)} m</span>)}
        {radius != null && <span className="cc-key"><i className="cc-dash" />This plan&apos;s radius</span>}
      </div>
      <Tip tip={tip} />
    </div>
  );
}

// ───────────────────────────────────────────────────────────── capacity rose + slew path (plan view, north up)
export function CapacityRose({ rose, slew, load, heading = 0, size = 340, zones = [] }) {
  const [tip, setTip] = useState(null);
  const box = useRef(null);
  if (!rose || !rose.length) return null;
  const caps = rose.map((p) => p.capacity_t).filter((c) => c != null);
  const cmax = Math.max(load || 0, ...caps, 1) * 1.1;
  const C = size / 2; const RR = C - 34;
  const pol = (b, r) => [C + r * Math.sin((b * Math.PI) / 180), C - r * Math.cos((b * Math.PI) / 180)];
  const step = rose.length > 1 ? (rose[1].bearing - rose[0].bearing) : 5;
  const wedges = rose.map((p) => {
    const r = p.capacity_t == null ? 0 : (p.capacity_t / cmax) * RR;
    const [x1, y1] = pol(p.bearing - step / 2, r); const [x2, y2] = pol(p.bearing + step / 2, r);
    const u = p.capacity_t ? (100 * (load || 0)) / p.capacity_t : null;
    const [st] = utilStatus(u, p.capacity_t);
    return { p, d: `M${C},${C} L${x1},${y1} A${r},${r} 0 0 1 ${x2},${y2} Z`, st, u };
  });
  const loadR = load ? (load / cmax) * RR : null;
  const pts = (slew && slew.points) || [];
  const arcR = RR + 14;
  const segs = pts.slice(1).map((q, i) => {
    const a = pts[i];
    const [st] = utilStatus(q.util_pct, q.capacity_t);
    const [x1, y1] = pol(a.bearing, arcR); const [x2, y2] = pol(q.bearing, arcR);
    return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={STATUS[st]} strokeWidth="6" strokeLinecap="round" />;
  });
  const hov = (e, w) => {
    const r = box.current.getBoundingClientRect();
    setTip({ x: Math.min(r.width - 180, e.clientX - r.left + 10), y: e.clientY - r.top + 10,
      lines: [`Bearing ${fmt(w.p.bearing, 0)}° (${w.p.zone || '-'} zone)`, w.p.capacity_t == null ? 'Not allowed' : `Capacity ${w.p.capacity_t} t`,
        w.u != null ? `${fmt(w.u, 0)} % used` : ''].filter(Boolean) });
  };
  const [hx, hy] = pol(heading, RR * 0.32);
  return (
    <div className="cc-rose" ref={box}>
      <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Capacity all round the crane at the working radius, with the slew path from pick to set-down">
        {[0.25, 0.5, 0.75, 1].map((f) => <circle key={f} cx={C} cy={C} r={RR * f} fill="none" stroke={GRID} />)}
        {[0, 90, 180, 270].map((b) => { const [x, y] = pol(b, RR + 28); return <text key={b} x={x} y={y + 4} textAnchor="middle" fontSize="11" fill={TXT2}>{['N', 'E', 'S', 'W'][b / 90]}</text>; })}
        {wedges.map((w) => <path key={w.p.bearing} d={w.d} fill={STATUS[w.st]} fillOpacity="0.55" stroke="#ffffff" strokeWidth="1" onMouseMove={(e) => hov(e, w)} onMouseLeave={() => setTip(null)} />)}
        {loadR && <circle cx={C} cy={C} r={loadR} fill="none" stroke={TXT} strokeDasharray="4 3" strokeWidth="1.5" />}
        {segs}
        {pts.length > 0 && (() => {
          const [px, py] = pol(pts[0].bearing, arcR); const [sx, sy] = pol(pts[pts.length - 1].bearing, arcR);
          return (
            <g fontSize="11" fill={TXT}>
              <circle cx={px} cy={py} r="7" fill="#ffffff" stroke={TXT} strokeWidth="2" /><text x={px} y={py + 4} textAnchor="middle" fontWeight="700">P</text>
              <circle cx={sx} cy={sy} r="7" fill={TXT} /><text x={sx} y={sy + 4} textAnchor="middle" fill="#ffffff" fontWeight="700">S</text>
            </g>
          );
        })()}
        <g>
          <line x1={C} y1={C} x2={hx} y2={hy} stroke={TXT} strokeWidth="2.5" markerEnd="url(#cc-arrow)" />
          <defs><marker id="cc-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10z" fill={TXT} /></marker></defs>
          <circle cx={C} cy={C} r="5" fill={TXT} />
        </g>
      </svg>
      <div className="cc-legend">
        {[['good', 'Within 75 %'], ['warning', '75 to 90 %'], ['serious', '90 to 100 %'], ['critical', 'Over capacity or not allowed']].map(([k, l]) => (
          <span key={k} className="cc-key"><i style={{ background: STATUS[k] }} />{l}</span>
        ))}
        <span className="cc-key"><i className="cc-dash" />Total load {fmt(load, 2)} t</span>
        <span className="cc-key">Arrow: front of the carrier · P pick · S set-down</span>
        {zones.length > 1 && <span className="cc-key">Zones: {zones.join(', ')}</span>}
      </div>
      <Tip tip={tip} />
    </div>
  );
}

// ───────────────────────────────────────────────────────────── slew profile (utilisation along the slew)
export function SlewProfile({ slew, height = 200 }) {
  const box = useRef(null);
  const [tip, setTip] = useState(null);
  const pts = (slew && slew.points) || [];
  if (pts.length < 2) return null;
  const W = 640; const H = height; const L = 46; const R = 16; const T = 12; const B = 34;
  const n = pts.length - 1;
  const umax = Math.max(110, ...pts.map((p) => (p.util_pct == null ? 0 : p.util_pct))) * 1.05;
  const X = (i) => L + (i / n) * (W - L - R);
  const Y = (u) => T + (1 - u / umax) * (H - T - B);
  const span = Math.abs(slew.span_deg || 0);
  const move = (e) => {
    const r = box.current.getBoundingClientRect();
    const i = Math.max(0, Math.min(n, Math.round((((e.clientX - r.left) / r.width) * W - L) / (W - L - R) * n)));
    const p = pts[i];
    setTip({ x: Math.min(r.width - 190, e.clientX - r.left + 10), y: 6, i,
      lines: [`${fmt((i / n) * span, 0)}° into the slew (bearing ${fmt(p.bearing, 0)}°)`, `${p.zone || '-'} zone, radius ${fmt(p.radius_m)} m`,
        p.capacity_t == null ? 'Not allowed' : `Capacity ${p.capacity_t} t · ${fmt(p.util_pct, 0)} % used`] });
  };
  return (
    <div className="cc-curves" ref={box} onMouseMove={move} onMouseLeave={() => setTip(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Percentage of capacity used along the slew from pick to set-down">
        {[0, 50, 75, 90, 100].filter((v) => v < umax).map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} stroke={v === 100 ? STATUS.critical : GRID} strokeDasharray={v === 100 ? '5 4' : undefined} />
            <text x={L - 6} y={Y(v) + 4} textAnchor="end" fontSize="11" fill={TXT2}>{v}%</text>
          </g>
        ))}
        {pts.slice(1).map((q, i) => {
          const a = pts[i];
          const [st] = utilStatus(q.util_pct, q.capacity_t);
          const ua = a.util_pct == null ? umax : a.util_pct; const ub = q.util_pct == null ? umax : q.util_pct;
          return <line key={i} x1={X(i)} y1={Y(ua)} x2={X(i + 1)} y2={Y(ub)} stroke={STATUS[st]} strokeWidth="2.5" strokeLinecap="round" />;
        })}
        <text x={L} y={H - 16} fontSize="11" fill={TXT}>Pick</text>
        <text x={W - R} y={H - 16} fontSize="11" fill={TXT} textAnchor="end">Set-down ({fmt(span, 0)}° {slew.direction === 'cw' ? 'clockwise' : 'anticlockwise'})</text>
        {tip && <line x1={X(tip.i)} x2={X(tip.i)} y1={T} y2={H - B} stroke={TXT2} />}
      </svg>
      <Tip tip={tip} />
    </div>
  );
}
