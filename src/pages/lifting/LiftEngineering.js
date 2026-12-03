// Lifting engineering parts of a lift plan: CAD rigging diagram, load vs capacity meters, overload behaviour,
// load chart, hazards and risk, permits, documents, AI review and lift-day weather.
// All numbers and the diagram geometry come from the server (lift_calc.py + lift_engineering.py).
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert, Button, Empty, Input, InputNumber, Progress, Radio, Select, Segmented, Space, Spin, Switch, Tag, message
} from 'antd';
import {
  DownloadOutlined, ZoomInOutlined, ZoomOutOutlined, ExpandOutlined, PlusOutlined, DeleteOutlined, FilePdfOutlined, RobotOutlined,
  ThunderboltOutlined, WarningFilled, CloseCircleFilled
} from '@ant-design/icons';
import api from '../../services/api';
import WeatherSafetyAnalysis from '../../components/environmental/panels/WeatherSafetyAnalysis';

const saveBlob = (blob, name) => {
  const url = URL.createObjectURL(blob); const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
};

// ───────────────────────────────────────────────────────────── rigging diagram
const THEMES = {
  cad: {
    bg: '#0b1626', grid: '#15263c', stroke: '#e2e8f0', label: '#e2e8f0', dim: '#22d3ee', zone: '#f87171', cap: '#4ade80', warn: '#f87171',
    power: '#ef4444', rope: '#cbd5e1', sling: '#c084fc', load: '#93c5fd', ground: '#94a3b8',
    fill: { body: '#facc15', cab: '#38bdf8', wheel: '#1f2937', track: '#334155', counterweight: '#64748b', boom: '#facc15', steel: '#94a3b8',
      mast: '#facc15', pin: '#0f172a', block: '#fb923c', beam: '#60a5fa', load: 'rgba(96,165,250,.35)', mat: '#a16207', concrete: '#64748b',
      jack: '#64748b', dropzone: 'rgba(248,113,113,.18)', power: '#ef4444' },
  },
  print: {
    bg: '#ffffff', grid: '#eef2f7', stroke: '#1f2937', label: '#111827', dim: '#1d4ed8', zone: '#dc2626', cap: '#15803d', warn: '#dc2626',
    power: '#dc2626', rope: '#334155', sling: '#7c3aed', load: '#1e3a8a', ground: '#475569',
    fill: { body: '#fcd34d', cab: '#bae6fd', wheel: '#334155', track: '#475569', counterweight: '#94a3b8', boom: '#fbbf24', steel: '#cbd5e1',
      mast: '#fcd34d', pin: '#111827', block: '#fb923c', beam: '#93c5fd', load: '#dbeafe', mat: '#b45309', concrete: '#d1d5db',
      jack: '#94a3b8', dropzone: 'rgba(220,38,38,.12)', power: '#dc2626' },
  },
};

export function RiggingDiagram({ geo, title = 'Rigging diagram', height = 520, util, capacity }) {
  const wrap = useRef(null);
  const svgRef = useRef(null);
  const [W, setW] = useState(900);
  const [theme, setTheme] = useState('cad');
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [layers, setLayers] = useState({ dim: true, zone: true, label: true });
  const drag = useRef(null);
  useEffect(() => {
    const el = wrap.current; if (!el) return undefined;
    const ro = new ResizeObserver(() => setW(Math.max(300, el.clientWidth)));
    ro.observe(el); setW(Math.max(300, el.clientWidth));
    return () => ro.disconnect();
  }, []);
  if (!geo || !geo.prims || !geo.prims.length) {
    return <Empty description="Enter the load, radius and rigging to draw the diagram" />;
  }
  const T = THEMES[theme];
  const b = geo.bounds;
  const bw = (b.maxx - b.minx) || 1; const bh = (b.maxy - b.miny) || 1;
  const k = Math.min((W - 30) / bw, (height - 30) / bh) * zoom;
  const ox = (W - bw * k) / 2 - b.minx * k + pan.x;
  const oy = height - (height - bh * k) / 2 + b.miny * k + pan.y;
  const X = (x) => ox + x * k; const Y = (y) => oy - y * k;
  const sw = (w, min = 0.8) => Math.max(min, (w || 0.04) * k * 0.6);
  const colFor = (p) => (p.layer === 'dim' ? T.dim : p.layer === 'zone' ? T.zone : p.layer === 'cap' ? T.cap : p.layer === 'warn' ? T.warn
    : p.layer === 'power' ? T.power : p.layer === 'load' ? T.load : p.layer === 'ground' ? T.ground : T.label);
  const show = (p) => (p.layer === 'dim' ? layers.dim : p.layer === 'zone' ? layers.zone : (p.kind === 'text' && p.layer === 'label') ? layers.label : true);
  const els = [];
  geo.prims.forEach((p, i) => {
    if (!show(p)) return;
    const key = i;
    if (p.kind === 'rect') {
      els.push(<rect key={key} x={X(p.x)} y={Y(p.y + p.h)} width={p.w * k} height={p.h * k} rx={p.rx ? p.rx * k : 0}
        fill={T.fill[p.fill] || 'none'} stroke={p.fill === 'dropzone' ? 'none' : T.stroke} strokeWidth={0.8} />);
    } else if (p.kind === 'circle') {
      els.push(<circle key={key} cx={X(p.cx)} cy={Y(p.cy)} r={Math.max(1.5, p.r * k)} fill={p.fill === 'none' ? 'none' : (T.fill[p.fill] || 'none')}
        stroke={p.layer === 'power' ? T.power : T.stroke} strokeWidth={0.8} strokeDasharray={p.style === 'dashed' ? '6 4' : undefined} />);
    } else if (p.kind === 'line') {
      const c = p.style === 'rope' ? T.rope : p.style === 'sling' ? T.sling : p.layer === 'crane' || p.layer === 'boom' ? T.stroke : colFor(p);
      els.push(<line key={key} x1={X(p.x1)} y1={Y(p.y1)} x2={X(p.x2)} y2={Y(p.y2)} stroke={c} strokeWidth={sw(p.w, p.style === 'sling' ? 1.6 : 0.8)}
        strokeDasharray={p.style === 'dashed' || p.style === 'sea' ? '6 4' : undefined} strokeLinecap="round" />);
    } else if (p.kind === 'poly') {
      const pts = p.points.map(([x, y]) => `${X(x)},${Y(y)}`).join(' ');
      els.push(p.closed ? <polygon key={key} points={pts} fill={T.fill[p.fill] || 'none'} stroke={T.stroke} strokeWidth={0.8} />
        : <polyline key={key} points={pts} fill="none" stroke={T.stroke} strokeWidth={1} />);
    } else if (p.kind === 'hatch') {
      els.push(<rect key={key} x={X(p.x)} y={Y(p.y + p.h)} width={p.w * k} height={p.h * k} fill="url(#rd-hatch)" stroke={T.zone} strokeWidth={0.8} />);
    } else if (p.kind === 'arc') {
      const n = 16; const pts = [];
      for (let j = 0; j <= n; j += 1) { const a = (p.a1 + (p.a2 - p.a1) * j / n) * Math.PI / 180; pts.push(`${X(p.cx + p.r * Math.cos(a))},${Y(p.cy + p.r * Math.sin(a))}`); }
      els.push(<polyline key={key} points={pts.join(' ')} fill="none" stroke={T.dim} strokeWidth={1} />);
    } else if (p.kind === 'dim') {
      const x1 = X(p.x1); const y1 = Y(p.y1); const x2 = X(p.x2); const y2 = Y(p.y2);
      const vertical = Math.abs(x2 - x1) < Math.abs(y2 - y1);
      const mx = (x1 + x2) / 2; const my = (y1 + y2) / 2;
      els.push(
        <g key={key}>
          <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={T.dim} strokeWidth={1} markerStart="url(#rd-arr)" markerEnd="url(#rd-arr)" />
          <text x={vertical ? mx - 6 : mx} y={vertical ? my : my - 5} fill={T.dim} fontSize={11} textAnchor="middle" fontFamily="Consolas, 'Courier New', monospace"
            transform={vertical ? `rotate(-90 ${mx - 6} ${my})` : undefined}>{p.text}</text>
        </g>,
      );
    } else if (p.kind === 'text') {
      const fs = Math.max(9, Math.min(17, (p.size || 0.5) * k * 0.95));
      const x = X(p.x); const y = Y(p.y);
      els.push(<text key={key} x={x} y={y} fill={colFor(p)} fontSize={fs} fontWeight={p.bold ? 700 : 400} textAnchor={p.anchor || 'start'}
        fontFamily="Consolas, 'Courier New', monospace" transform={p.rot ? `rotate(${p.rot} ${x} ${y})` : undefined}>{p.text}</text>);
    }
  });
  // grid every "nice" metres
  const step = [0.5, 1, 2, 5, 10, 20].find((s) => s * k >= 28) || 50;
  const grid = [];
  for (let gx = Math.floor((-ox / k) / step) * step; X(gx) < W; gx += step) grid.push(<line key={`gx${gx}`} x1={X(gx)} x2={X(gx)} y1={0} y2={height} stroke={T.grid} strokeWidth={1} />);
  for (let gy = Math.floor(((oy - height) / k) / step) * step; Y(gy) > 0; gy += step) grid.push(<line key={`gy${gy}`} x1={0} x2={W} y1={Y(gy)} y2={Y(gy)} stroke={T.grid} strokeWidth={1} />);
  const v = geo.values || {};
  const exportSvg = () => {
    const s = new XMLSerializer().serializeToString(svgRef.current);
    saveBlob(new Blob([s], { type: 'image/svg+xml' }), `${title.replace(/\W+/g, '_')}.svg`);
  };
  const exportPng = () => {
    const s = new XMLSerializer().serializeToString(svgRef.current);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = W * 2; c.height = height * 2;
      const ctx = c.getContext('2d'); ctx.scale(2, 2); ctx.drawImage(img, 0, 0);
      c.toBlob((bl) => bl && saveBlob(bl, `${title.replace(/\W+/g, '_')}.png`));
    };
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}`;
  };
  return (
    <div className="rd">
      <div className="rd-bar">
        <Segmented size="small" value={theme} onChange={setTheme} options={[{ value: 'cad', label: 'CAD' }, { value: 'print', label: 'Print' }]} />
        <span className="rd-tog"><Switch size="small" checked={layers.dim} onChange={(x) => setLayers({ ...layers, dim: x })} /> Dimensions</span>
        <span className="rd-tog"><Switch size="small" checked={layers.zone} onChange={(x) => setLayers({ ...layers, zone: x })} /> Exclusion zone</span>
        <span className="rd-tog"><Switch size="small" checked={layers.label} onChange={(x) => setLayers({ ...layers, label: x })} /> Labels</span>
        <span className="ld-sp" />
        <Button size="small" icon={<ZoomInOutlined />} aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(6, z * 1.3))} />
        <Button size="small" icon={<ZoomOutOutlined />} aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(0.4, z / 1.3))} />
        <Button size="small" icon={<ExpandOutlined />} aria-label="Fit" onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }} />
        <Button size="small" icon={<DownloadOutlined />} onClick={exportSvg}>SVG</Button>
        <Button size="small" icon={<DownloadOutlined />} onClick={exportPng}>PNG</Button>
      </div>
      <div ref={wrap} className="rd-canvas" style={{ height }}
        onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY, p: pan }; e.currentTarget.setPointerCapture && e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => { if (drag.current) setPan({ x: drag.current.p.x + e.clientX - drag.current.x, y: drag.current.p.y + e.clientY - drag.current.y }); }}
        onPointerUp={() => { drag.current = null; }} onPointerLeave={() => { drag.current = null; }}
        onWheel={(e) => setZoom((z) => Math.max(0.4, Math.min(6, z * (e.deltaY < 0 ? 1.12 : 1 / 1.12))))}>
        <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" width={W} height={height} role="img" aria-label={`${title}: side view of the lift`}
          style={{ background: T.bg, display: 'block' }}>
          <defs>
            <pattern id="rd-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="8" height="8" fill={theme === 'cad' ? 'rgba(248,113,113,.10)' : 'rgba(220,38,38,.07)'} />
              <line x1="0" y1="0" x2="0" y2="8" stroke={T.zone} strokeWidth="1.2" />
            </pattern>
            <marker id="rd-arr" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill={T.dim} />
            </marker>
          </defs>
          <rect width={W} height={height} fill={T.bg} />
          {grid}
          {els}
          <g fontFamily="Consolas, 'Courier New', monospace" fontSize="11" fill={T.label}>
            <rect x={W - 290} y={height - 74} width={282} height={66} fill={T.bg} stroke={T.stroke} strokeWidth="1" />
            <text x={W - 282} y={height - 56} fontWeight="700">{title.slice(0, 38)}</text>
            <text x={W - 282} y={height - 41}>{`Boom ${v.boom_angle_deg ?? '-'}°  Tip ${v.tip_height_m ?? '-'} m  Hook ${v.hook_height_m ?? '-'} m`}</text>
            <text x={W - 282} y={height - 27}>{`Sling ${v.sling_length_m ?? '-'} m  Load bottom ${v.load_bottom_m ?? '-'} m`}</text>
            <text x={W - 282} y={height - 13} fill={util > 100 ? T.warn : T.cap}>{capacity ? `Capacity ${capacity} t · ${util ?? '-'}% used` : 'Grid square = ' + step + ' m'}</text>
          </g>
        </svg>
      </div>
      {geo.assumed && geo.assumed.length > 0 && <p className="lp-muted">Drawn with assumed values (not entered yet): {geo.assumed.join(', ')}.</p>}
    </div>
  );
}

// ───────────────────────────────────────────────────────────── meters + overload
export function LoadMeters({ meters }) {
  if (!meters || !meters.length) return <p className="lp-muted">Load against capacity appears as you enter weights and ratings.</p>;
  return (
    <ul className="lm">
      {meters.map((m) => {
        const pct = m.pct || 0;
        const color = pct > 100 ? '#dc2626' : pct > 90 ? '#ea580c' : pct > 75 ? '#d97706' : '#16a34a';
        return (
          <li key={m.key}>
            <div className="lm-h"><span>{m.label}</span><b style={{ color }}>{pct}%</b></div>
            <Progress percent={Math.min(100, pct)} showInfo={false} strokeColor={color} size="small" status={pct > 100 ? 'exception' : 'normal'} />
            <small>{m.load} of {m.capacity} {m.unit}{m.ref ? ` · ${m.ref}` : ''}{pct > 100 ? ' · OVERLOADED' : ''}</small>
          </li>
        );
      })}
    </ul>
  );
}

export function OverloadPanel({ overload, drop }) {
  if ((!overload || !overload.length) && !drop) return null;
  return (
    <div className="ol">
      {(overload || []).map((o) => (
        <div key={o.title} className={`ol-item ol-${o.level}`}>
          {o.level === 'stop' ? <CloseCircleFilled aria-hidden="true" /> : <WarningFilled aria-hidden="true" />}
          <div><b>{o.title}</b><p>{o.text}</p></div>
        </div>
      ))}
      {drop && <div className="ol-item ol-info"><ThunderboltOutlined aria-hidden="true" /><div><b>If the load drops</b><p>{drop.text}</p></div></div>}
    </div>
  );
}

// ───────────────────────────────────────────────────────────── load chart
export function LoadChartEditor({ chart, onChange, disabled, steps }) {
  const rows = Array.isArray(chart) ? chart : [];
  const set = (i, k, v) => onChange(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  return (
    <div className="lc">
      <p className="lp-note">Type the rows of the maker's load chart for this exact configuration (boom length, counterweight, outriggers). The capacity is read at the next larger radius, never in between.</p>
      <table className="lc-t">
        <thead><tr><th>Radius (m)</th><th>Capacity (t)</th><th aria-label="Remove" /></tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td><InputNumber min={0} step={0.5} value={r.radius_m} disabled={disabled} onChange={(v) => set(i, 'radius_m', v)} aria-label="Radius in metres" /></td>
              <td><InputNumber min={0} step={0.1} value={r.capacity_t} disabled={disabled} onChange={(v) => set(i, 'capacity_t', v)} aria-label="Capacity in tonnes" /></td>
              <td>{!disabled && <Button size="small" danger icon={<DeleteOutlined />} aria-label="Remove row" onClick={() => onChange(rows.filter((_, j) => j !== i))} />}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!disabled && <Button size="small" icon={<PlusOutlined />} onClick={() => onChange([...rows, { radius_m: null, capacity_t: null }])}>Add chart row</Button>}
      {steps && steps.length > 0 && (
        <table className="lc-t lc-steps">
          <thead><tr><th>Position</th><th>Radius</th><th>Chart capacity</th><th>Used</th></tr></thead>
          <tbody>{steps.map((s) => (
            <tr key={s.label}><td>{s.label}</td><td>{s.radius_m} m</td><td>{s.capacity_t != null ? `${s.capacity_t} t` : 'Off the chart'}</td>
              <td style={{ color: s.util_pct > 100 || s.capacity_t == null ? '#dc2626' : undefined }}>{s.util_pct != null ? `${s.util_pct}%` : '-'}</td></tr>
          ))}</tbody>
        </table>
      )}
    </div>
  );
}

// ───────────────────────────────────────────────────────────── hazards and risk
const BAND = (n) => (n <= 4 ? ['Low', '#16a34a'] : n <= 9 ? ['Medium', '#ca8a04'] : n <= 16 ? ['High', '#ea580c'] : ['Extreme', '#dc2626']);
const LS = [1, 2, 3, 4, 5].map((x) => ({ value: x, label: String(x) }));

export function HazardsEditor({ planId, hazards, onChange, disabled }) {
  const rows = Array.isArray(hazards) ? hazards : [];
  const [busy, setBusy] = useState(false);
  const set = (i, patch) => onChange(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const suggest = async () => {
    setBusy(true);
    try {
      const r = await api.get(`/lifting/${planId}/suggest-hazards`);
      const have = new Set(rows.map((x) => x.key || x.hazard));
      const add = (r.data.data || []).filter((h) => !have.has(h.key) && !have.has(h.hazard));
      onChange([...rows, ...add]);
      message.success(add.length ? `${add.length} hazards added. Check the scores and controls for your site.` : 'Nothing new to add.');
    } catch (e) { message.error('Could not load suggestions'); } finally { setBusy(false); }
  };
  return (
    <div className="hz">
      <p className="lp-note">Score each hazard 1-5 for likelihood (L) and severity (S), before and after the controls. Complex and critical lifts need this before approval.</p>
      {!disabled && <Space wrap style={{ marginBottom: 10 }}>
        <Button icon={<PlusOutlined />} loading={busy} onClick={suggest}>Add suggested hazards for this lift</Button>
        <Button onClick={() => onChange([...rows, { hazard: '', consequence: '', l: 3, s: 3, lr: 2, sr: 3, controls: [] }])}>Add a hazard</Button>
      </Space>}
      {rows.length === 0 ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No hazards yet" /> : (
        <div className="hz-list">
          {rows.map((h, i) => {
            const before = (h.l || 0) * (h.s || 0); const after = (h.lr || 0) * (h.sr || 0);
            const [bl, bc] = BAND(before); const [al, ac] = BAND(after);
            return (
              <div key={i} className="hz-row">
                <div className="hz-main">
                  <Input value={h.hazard} disabled={disabled} placeholder="Hazard" onChange={(e) => set(i, { hazard: e.target.value })} aria-label="Hazard" />
                  <Input value={h.consequence} disabled={disabled} placeholder="What can happen" onChange={(e) => set(i, { consequence: e.target.value })} aria-label="Consequence" />
                  <Select mode="tags" value={h.controls || []} disabled={disabled} placeholder="Controls (type and press Enter)" onChange={(v) => set(i, { controls: v })} aria-label="Controls" />
                </div>
                <div className="hz-score">
                  <span>Before</span>
                  <Select size="small" value={h.l} options={LS} disabled={disabled} onChange={(v) => set(i, { l: v })} aria-label="Likelihood before" />
                  <Select size="small" value={h.s} options={LS} disabled={disabled} onChange={(v) => set(i, { s: v })} aria-label="Severity before" />
                  <Tag color={bc}>{before} {bl}</Tag>
                  <span>After</span>
                  <Select size="small" value={h.lr} options={LS} disabled={disabled} onChange={(v) => set(i, { lr: v })} aria-label="Likelihood after" />
                  <Select size="small" value={h.sr} options={LS} disabled={disabled} onChange={(v) => set(i, { sr: v })} aria-label="Severity after" />
                  <Tag color={ac}>{after} {al}</Tag>
                  {!disabled && <Button size="small" danger icon={<DeleteOutlined />} aria-label="Remove hazard" onClick={() => onChange(rows.filter((_, j) => j !== i))} />}
                </div>
              </div>
            );
          })}
        </div>
      )}
      <div className="hz-matrix" aria-label="Risk matrix">
        <b>Risk matrix</b>
        <table><tbody>
          {[5, 4, 3, 2, 1].map((L) => (
            <tr key={L}><th>L{L}</th>{[1, 2, 3, 4, 5].map((S) => {
              const n = L * S; const [, c] = BAND(n);
              const cnt = rows.filter((h) => h.lr === L && h.sr === S).length;
              return <td key={S} style={{ background: c }} title={`L${L} x S${S} = ${n}`}>{cnt || ''}</td>;
            })}</tr>
          ))}
          <tr><th /> {[1, 2, 3, 4, 5].map((S) => <th key={S}>S{S}</th>)}</tr>
        </tbody></table>
        <small>Numbers = hazards at that level after controls.</small>
      </div>
    </div>
  );
}

// ───────────────────────────────────────────────────────────── permits
const PSTAT = { draft: ['Draft', 'default'], issued: ['Issued', 'blue'], active: ['ACTIVE', 'green'], suspended: ['Suspended', 'orange'], closed: ['Closed', 'default'], cancelled: ['Cancelled', 'default'] };

export function PermitsPanel({ plan, meta, onChanged }) {
  const [rows, setRows] = useState(null);
  const [info, setInfo] = useState({ suggested: [], required: false });
  const [newType, setNewType] = useState(undefined);
  const [edit, setEdit] = useState({});
  const [err, setErr] = useState(null);
  const load = async () => {
    try { const r = await api.get(`/lifting/${plan.id}/permits`); setRows(r.data.data); setInfo({ suggested: r.data.suggested || [], required: r.data.required }); setEdit({}); } catch (e) { setRows([]); }
  };
  useEffect(() => { load(); }, [plan.id, plan.status]); // eslint-disable-line
  const types = meta.permit_types || [];
  const act = async (t, action, body) => {
    setErr(null);
    try { await api.post(`/lifting/permits/${t.id}/${action}`, body || {}); message.success('Done'); await load(); onChanged && onChanged(); } catch (e) {
      setErr({ id: t.id, msg: e?.response?.data?.error || 'That did not work', problems: e?.response?.data?.problems || [] });
    }
  };
  const save = async (t) => {
    setErr(null);
    try { await api.put(`/lifting/permits/${t.id}`, edit[t.id] || {}); message.success('Saved'); await load(); } catch (e) { setErr({ id: t.id, msg: e?.response?.data?.error || 'Could not save', problems: [] }); }
  };
  const create = async () => {
    try { await api.post(`/lifting/${plan.id}/permits`, { ptype: newType }); setNewType(undefined); await load(); } catch (e) { message.error(e?.response?.data?.error || 'Could not create'); }
  };
  const pdf = async (t) => { try { const r = await api.get(`/lifting/${plan.id}/permits/${t.id}/pdf`, { responseType: 'blob' }); saveBlob(r.data, `${t.number}.pdf`); } catch (e) { message.error('PDF failed'); } };
  const ed = (t, k, v) => setEdit({ ...edit, [t.id]: { ...(edit[t.id] || {}), [k]: v } });
  const val = (t, k) => (edit[t.id] && edit[t.id][k] !== undefined ? edit[t.id][k] : t[k]);
  const closed = ['completed', 'stopped', 'cancelled'].includes(plan.status);
  return (
    <div className="pm">
      {info.required && <Alert className="lp-alert" type="warning" showIcon message="This lift needs an active lifting permit before it can start"
        description={`Suggested: ${info.suggested.map((k) => (types.find((t) => t.key === k) || {}).label || k).join(', ')}`} />}
      {!closed && (
        <Space wrap style={{ marginBottom: 12 }}>
          <Select style={{ minWidth: 300 }} placeholder="Choose a permit type" value={newType} onChange={setNewType}
            options={types.map((t) => ({ value: t.key, label: `${t.label}${info.suggested.includes(t.key) ? '  (suggested)' : ''}` }))} />
          <Button type="primary" icon={<PlusOutlined />} disabled={!newType} onClick={create}>Draft permit</Button>
        </Space>
      )}
      {rows === null ? <Spin /> : rows.length === 0 ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No permits for this lift yet" /> : rows.map((t) => {
        const [sl, sc] = PSTAT[t.status] || [t.status, 'default'];
        const answers = val(t, 'conditions') || {};
        const editable = ['draft', 'issued'].includes(t.status);
        return (
          <div key={t.id} className="pm-card">
            <div className="pm-h">
              <b>{t.number}</b> <span>{t.label}</span> <Tag color={sc}>{sl}</Tag>
              <span className="ld-sp" />
              <Button size="small" icon={<FilePdfOutlined />} onClick={() => pdf(t)}>PDF</Button>
            </div>
            <div className="lp-row">
              <label className="lp-f"><span>Valid from</span><Input type="datetime-local" disabled={!editable} value={(val(t, 'valid_from') || '').slice(0, 16)} onChange={(e) => ed(t, 'valid_from', e.target.value)} /></label>
              <label className="lp-f"><span>Valid to</span><Input type="datetime-local" disabled={!editable} value={(val(t, 'valid_to') || '').slice(0, 16)} onChange={(e) => ed(t, 'valid_to', e.target.value)} /></label>
              <label className="lp-f"><span>Area authority</span><Input disabled={!editable} value={val(t, 'area_authority') || ''} onChange={(e) => ed(t, 'area_authority', e.target.value)} /></label>
              <label className="lp-f"><span>Person in charge of the work</span><Input disabled={!['draft', 'issued'].includes(t.status)} value={val(t, 'receiver_name') || ''} onChange={(e) => ed(t, 'receiver_name', e.target.value)} /></label>
            </div>
            <ol className="lp-cl">
              {t.condition_items.map((c) => (
                <li key={c.key}><span>{c.text}{c.critical ? ' *' : ''}</span>
                  <Radio.Group size="small" optionType="button" buttonStyle="solid" disabled={!editable} value={answers[c.key]}
                    onChange={(e) => ed(t, 'conditions', { ...answers, [c.key]: e.target.value })}
                    options={[{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }, { value: 'na', label: 'N/A', disabled: c.critical }]} /></li>
              ))}
            </ol>
            <Input.TextArea rows={2} disabled={!editable} placeholder="Extra conditions" value={val(t, 'extra_conditions') || ''} onChange={(e) => ed(t, 'extra_conditions', e.target.value)} />
            {t.issued_by && <p className="lp-muted">Issued by {t.issued_by} {t.issued_at ? new Date(t.issued_at + 'Z').toLocaleString() : ''}{t.receiver_name && t.accepted_at ? ` · accepted by ${t.receiver_name}` : ''}</p>}
            {t.suspend_reason && <Alert type="warning" showIcon message={`Suspended: ${t.suspend_reason}`} />}
            {t.close_note && <p className="lp-muted">Closed: {t.close_note}</p>}
            {err && err.id === t.id && <Alert type="error" showIcon className="lp-alert" message={err.msg} description={err.problems.length ? <ul className="lp-list">{err.problems.map((x) => <li key={x}>{x}</li>)}</ul> : null} />}
            <Space wrap style={{ marginTop: 8 }}>
              {editable && edit[t.id] && <Button onClick={() => save(t)}>Save changes</Button>}
              {t.status === 'draft' && <Button type="primary" disabled={!!edit[t.id]} onClick={() => act(t, 'issue')}>Issue permit</Button>}
              {t.status === 'issued' && <Button type="primary" onClick={() => act(t, 'accept', { receiver_name: val(t, 'receiver_name') })}>Accept (person in charge)</Button>}
              {t.status === 'active' && <Button danger onClick={() => { const reason = window.prompt('Why is the work stopped?'); if (reason) act(t, 'suspend', { reason }); }}>Suspend (stop work)</Button>}
              {t.status === 'suspended' && <Button onClick={() => act(t, 'resume')}>Resume</Button>}
              {['active', 'suspended', 'issued'].includes(t.status) && <Button onClick={() => { const note = window.prompt('How was the area left? (load landed, gear removed, area clear)'); if (note) act(t, 'close', { note }); }}>Close permit</Button>}
              {!['closed', 'cancelled'].includes(t.status) && <Button type="text" danger onClick={() => act(t, 'cancel')}>Cancel</Button>}
            </Space>
          </div>
        );
      })}
    </div>
  );
}

// ───────────────────────────────────────────────────────────── documents
export function DocumentsPanel({ plan, meta }) {
  const [busy, setBusy] = useState('');
  const get = async (k, label) => {
    setBusy(k);
    try { const r = await api.get(`/lifting/${plan.id}/documents/${k}`, { responseType: 'blob' }); saveBlob(r.data, `${plan.ref}_${label.replace(/\W+/g, '_')}.pdf`); } catch (e) { message.error('Could not make the document'); } finally { setBusy(''); }
  };
  return (
    <div className="dl">
      <p className="lp-note">Each document is filled in from this lift plan. Print, complete on site and keep with the lift records.</p>
      <div className="dl-grid">
        {(meta.doc_templates || []).map((d) => (
          <button key={d.key} type="button" className="dl-card" onClick={() => get(d.key, d.label)} disabled={!!busy}>
            <FilePdfOutlined aria-hidden="true" /><span><b>{d.label}</b><small>{d.hint}</small></span>{busy === d.key && <Spin size="small" />}
          </button>
        ))}
      </div>
    </div>
  );
}

// ───────────────────────────────────────────────────────────── AI review + weather
const VERDICT = { ready: ['Ready to lift (subject to the checks)', 'success'], needs_changes: ['Needs changes', 'warning'], do_not_lift: ['Do not lift', 'error'] };

export function AIReviewPanel({ plan, onBeforeRun }) {
  const [rev, setRev] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const run = async () => {
    setBusy(true); setErr('');
    try { if (onBeforeRun) await onBeforeRun(); const r = await api.post(`/lifting/${plan.id}/ai-review`); setRev(r.data.data); } catch (e) { setErr(e?.response?.data?.error || 'The AI review failed.'); } finally { setBusy(false); }
  };
  const [vl, vt] = rev ? (VERDICT[rev.verdict] || VERDICT.needs_changes) : [];
  return (
    <div className="air">
      <Space wrap><Button type="primary" icon={<RobotOutlined />} loading={busy} onClick={run}>{rev ? 'Review again' : 'Ask AI to review this plan'}</Button>
        <span className="lp-muted">The AI reads the numbers and checks of this plan. The rule checks always win.</span></Space>
      {err && <Alert className="lp-alert" type="warning" showIcon message={err} />}
      {rev && (
        <div className="air-out">
          <Alert type={vt} showIcon message={vl} description={rev.summary} />
          <div className="wsa-cols">
            {rev.concerns.length > 0 && <div><h3>Concerns</h3><ol>{rev.concerns.map((x) => <li key={x}>{x}</li>)}</ol></div>}
            {rev.missing_controls.length > 0 && <div><h3>Missing controls</h3><ul>{rev.missing_controls.map((x) => <li key={x}>{x}</li>)}</ul></div>}
            {rev.sequence.length > 0 && <div><h3>Suggested sequence</h3><ol>{rev.sequence.map((x) => <li key={x}>{x}</li>)}</ol></div>}
            {rev.questions.length > 0 && <div><h3>Questions for the planner</h3><ul>{rev.questions.map((x) => <li key={x}>{x}</li>)}</ul></div>}
          </div>
        </div>
      )}
    </div>
  );
}

export function LiftWeatherPanel({ plan }) {
  const [hour, setHour] = useState(null);
  const [loc, setLoc] = useState('');
  const fetcher = useMemo(() => async () => {
    const r = await api.get(`/lifting/${plan.id}/weather`, { params: { ai: 1 } });
    setHour(r.data.data.lift_hour); setLoc(r.data.data.location);
    return r.data.data.analysis;
  }, [plan.id]);
  return (
    <div>
      {hour && (
        <Alert className="lp-alert" type={hour.ok ? 'success' : 'error'} showIcon
          message={`At the planned time (${hour.time}): gusts ${hour.gust_ms ?? '-'} m/s against this lift's limit of ${hour.limit_ms ?? '-'} m/s${hour.thunder ? ', thunder forecast' : ''}`}
          description={hour.ok ? 'The forecast is within the plan limits. Measure the wind at the crane before the lift.' : 'The forecast is over the plan limits: move the lift or re-plan.'} />
      )}
      {loc && <p className="lp-muted">Forecast for: {loc}. Set the town or coordinates under Site hazards &gt; Location to change it.</p>}
      <WeatherSafetyAnalysis fetcher={fetcher} />
    </div>
  );
}
