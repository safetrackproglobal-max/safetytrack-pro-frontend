// Lifting engineering parts of a lift plan: CAD rigging diagram, load vs capacity meters, overload behaviour,
// load chart, hazards and risk, permits, documents, AI review and lift-day weather.
// All numbers and the diagram geometry come from the server (lift_calc.py + lift_engineering.py).
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert, Button, Dropdown, Empty, Input, InputNumber, Progress, Radio, Select, Segmented, Space, Spin, Switch, Tag, Tooltip, message
} from 'antd';
import {
  DownloadOutlined, ZoomInOutlined, ZoomOutOutlined, ExpandOutlined, PlusOutlined, DeleteOutlined, FilePdfOutlined, RobotOutlined,
  ThunderboltOutlined, WarningFilled, CloseCircleFilled, DragOutlined, ColumnWidthOutlined, FontSizeOutlined, UndoOutlined, ClearOutlined,
  BlockOutlined
} from '@ant-design/icons';
import api from '../../services/api';
import WeatherSafetyAnalysis from '../../components/environmental/panels/WeatherSafetyAnalysis';

import { saveBlob, exportSvg, exportPng, printSvg } from './svgExport';

// ───────────────────────────────────────────────────────────── rigging diagram
const THEMES = {
  cad: {
    bg: '#0b1626', grid: '#15263c', stroke: '#e2e8f0', label: '#e2e8f0', dim: '#22d3ee', zone: '#f87171', cap: '#4ade80', warn: '#f87171',
    power: '#ef4444', rope: '#cbd5e1', sling: '#c084fc', load: '#93c5fd', ground: '#94a3b8', note: '#f0abfc', cursor: '#fde047',
    fill: { body: '#facc15', cab: '#38bdf8', wheel: '#1f2937', track: '#334155', counterweight: '#64748b', boom: '#facc15', steel: '#94a3b8',
      mast: '#facc15', pin: '#0f172a', block: '#fb923c', beam: '#60a5fa', load: 'rgba(96,165,250,.35)', mat: '#a16207', concrete: '#64748b',
      jack: '#64748b', dropzone: 'rgba(248,113,113,.18)', power: '#ef4444' },
  },
  print: {
    bg: '#ffffff', grid: '#eef2f7', stroke: '#1f2937', label: '#111827', dim: '#1d4ed8', zone: '#dc2626', cap: '#15803d', warn: '#dc2626',
    power: '#dc2626', rope: '#334155', sling: '#7c3aed', load: '#1e3a8a', ground: '#475569', note: '#7e22ce', cursor: '#b45309',
    fill: { body: '#fcd34d', cab: '#bae6fd', wheel: '#334155', track: '#475569', counterweight: '#94a3b8', boom: '#fbbf24', steel: '#cbd5e1',
      mast: '#fcd34d', pin: '#111827', block: '#fb923c', beam: '#93c5fd', load: '#dbeafe', mat: '#b45309', concrete: '#d1d5db',
      jack: '#94a3b8', dropzone: 'rgba(220,38,38,.12)', power: '#dc2626' },
  },
};
const MONO = "Consolas, 'Courier New', monospace";
const RD_TOOLS = [
  { key: 'pan', label: 'Pan (P)', icon: <DragOutlined /> },
  { key: 'measure', label: 'Measure distance (M)', icon: <ColumnWidthOutlined /> },
  { key: 'note', label: 'Add a note (N)', icon: <FontSizeOutlined /> },
];

// notes: [{kind:'measure',x1,y1,x2,y2} | {kind:'note',x,y,text}] in metres. onNotes(list) saves them with the plan;
// without onNotes (read-only plan) measurements are kept on screen only.
export function RiggingDiagram({ geo, title = 'Rigging diagram', height = 520, util, capacity, notes, onNotes, extra }) {
  const wrap = useRef(null);
  const svgRef = useRef(null);
  const [W, setW] = useState(900);
  const [theme, setTheme] = useState('cad');
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [layers, setLayers] = useState({ dim: true, zone: true, label: true, grid: true, notes: true });
  const [tool, setTool] = useState('pan');
  const [snap, setSnap] = useState(true);
  const [cursor, setCursor] = useState(null);
  const [pending, setPending] = useState(null);
  const [draft, setDraft] = useState(null);
  const [localNotes, setLocalNotes] = useState([]);
  const drag = useRef(null);
  const list = onNotes ? (Array.isArray(notes) ? notes : []) : localNotes;
  const saveNotes = (n) => (onNotes ? onNotes(n) : setLocalNotes(n));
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
  const step = [0.5, 1, 2, 5, 10, 20].find((s) => s * k >= 28) || 50;
  const sw = (w, min = 0.8) => Math.max(min, (w || 0.04) * k * 0.6);
  const colFor = (p) => (p.layer === 'dim' ? T.dim : p.layer === 'zone' ? T.zone : p.layer === 'cap' ? T.cap : p.layer === 'warn' ? T.warn
    : p.layer === 'power' ? T.power : p.layer === 'load' ? T.load : p.layer === 'ground' ? T.ground : T.label);
  const show = (p) => (p.layer === 'note' ? false : p.layer === 'dim' ? layers.dim : p.layer === 'zone' ? layers.zone : (p.kind === 'text' && p.layer === 'label') ? layers.label : true);
  const toM = (e) => {
    const r = svgRef.current.getBoundingClientRect();
    let x = (e.clientX - r.left - ox) / k; let y = (oy - (e.clientY - r.top)) / k;
    if (snap) { const g = step >= 2 ? 0.5 : 0.1; x = Math.round(x / g) * g; y = Math.round(y / g) * g; }
    return { x: Math.round(x * 1000) / 1000, y: Math.round(y * 1000) / 1000, sx: e.clientX - r.left, sy: e.clientY - r.top };
  };
  const dimEl = (key, x1, y1, x2, y2, text, color, dashed) => {
    const a = { x: X(x1), y: Y(y1) }; const c = { x: X(x2), y: Y(y2) };
    const mx = (a.x + c.x) / 2; const my = (a.y + c.y) / 2;
    let ang = Math.atan2(c.y - a.y, c.x - a.x) * 180 / Math.PI; if (ang > 90 || ang < -90) ang += 180;
    return (
      <g key={key}>
        <line x1={a.x} y1={a.y} x2={c.x} y2={c.y} stroke={color} strokeWidth={1.3} strokeDasharray={dashed ? '5 3' : undefined} markerStart="url(#rd-arr-n)" markerEnd="url(#rd-arr-n)" />
        <text x={mx} y={my - 6} fill={color} fontSize={12} fontWeight={700} textAnchor="middle" fontFamily={MONO} transform={`rotate(${ang} ${mx} ${my})`}
          paintOrder="stroke" stroke={T.bg} strokeWidth={3}>{text}</text>
      </g>
    );
  };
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
          <text x={vertical ? mx - 6 : mx} y={vertical ? my : my - 5} fill={T.dim} fontSize={11} textAnchor="middle" fontFamily={MONO}
            transform={vertical ? `rotate(-90 ${mx - 6} ${my})` : undefined}>{p.text}</text>
        </g>,
      );
    } else if (p.kind === 'text') {
      const fs = Math.max(9, Math.min(17, (p.size || 0.5) * k * 0.95));
      const x = X(p.x); const y = Y(p.y);
      els.push(<text key={key} x={x} y={y} fill={colFor(p)} fontSize={fs} fontWeight={p.bold ? 700 : 400} textAnchor={p.anchor || 'start'}
        fontFamily={MONO} transform={p.rot ? `rotate(${p.rot} ${x} ${y})` : undefined}>{p.text}</text>);
    }
  });
  const noteEls = !layers.notes ? [] : list.map((n, i) => {
    if (n.kind === 'measure') {
      const d = Math.hypot(n.x2 - n.x1, n.y2 - n.y1);
      return dimEl(`n${i}`, n.x1, n.y1, n.x2, n.y2, `${d.toFixed(2)} m`, T.note);
    }
    if (n.kind === 'note') {
      return (
        <g key={`n${i}`}>
          <circle cx={X(n.x)} cy={Y(n.y)} r={3} fill={T.note} />
          <text x={X(n.x) + 6} y={Y(n.y) - 6} fill={T.note} fontSize={12} fontWeight={600} fontFamily={MONO} paintOrder="stroke" stroke={T.bg} strokeWidth={3}>{n.text}</text>
        </g>
      );
    }
    return null;
  });
  const grid = [];
  if (layers.grid) {
    for (let gx = Math.floor((-ox / k) / step) * step; X(gx) < W; gx += step) grid.push(<line key={`gx${gx}`} x1={X(gx)} x2={X(gx)} y1={0} y2={height} stroke={T.grid} strokeWidth={1} />);
    for (let gy = Math.floor(((oy - height) / k) / step) * step; Y(gy) > 0; gy += step) grid.push(<line key={`gy${gy}`} x1={0} x2={W} y1={Y(gy)} y2={Y(gy)} stroke={T.grid} strokeWidth={1} />);
  }
  const v = geo.values || {};
  const fit = () => { setZoom(1); setPan({ x: 0, y: 0 }); };
  const cancel = () => { setPending(null); setDraft(null); };
  const onKey = (e) => {
    if (draft) return;
    const kk = e.key.toLowerCase();
    if (kk === 'escape') cancel();
    else if (kk === 'm') setTool('measure');
    else if (kk === 'n') setTool('note');
    else if (kk === 'p' || kk === 'h') setTool('pan');
    else if (kk === 'f') fit();
    else if (kk === '+' || kk === '=') setZoom((z) => Math.min(8, z * 1.25));
    else if (kk === '-') setZoom((z) => Math.max(0.3, z / 1.25));
    else if ((e.ctrlKey || e.metaKey) && kk === 'z') { e.preventDefault(); if (list.length) saveNotes(list.slice(0, -1)); }
  };
  const onDown = (e) => {
    if (draft) return;
    if (tool === 'pan' || e.button === 1) {
      drag.current = { x: e.clientX, y: e.clientY, p: pan };
      if (e.currentTarget.setPointerCapture) e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }
    const m = toM(e);
    if (tool === 'measure') {
      if (!pending) setPending(m);
      else { saveNotes([...list, { kind: 'measure', x1: pending.x, y1: pending.y, x2: m.x, y2: m.y }]); setPending(null); }
    } else if (tool === 'note') {
      setDraft({ ...m, text: '' });
    }
  };
  const onMove = (e) => {
    if (drag.current) { setPan({ x: drag.current.p.x + e.clientX - drag.current.x, y: drag.current.p.y + e.clientY - drag.current.y }); return; }
    setCursor(toM(e));
  };
  const zoomAt = (e) => {
    const f = e.deltaY < 0 ? 1.12 : 1 / 1.12;
    const nz = Math.max(0.3, Math.min(8, zoom * f));
    const r = svgRef.current.getBoundingClientRect();
    const sx = e.clientX - r.left; const sy = e.clientY - r.top;
    const mx = (sx - ox) / k; const my = (oy - sy) / k;
    const k2 = k * (nz / zoom);
    const ox2 = (W - bw * k2) / 2 - b.minx * k2; const oy2 = height - (height - bh * k2) / 2 + b.miny * k2;
    setZoom(nz); setPan({ x: sx - mx * k2 - ox2, y: sy - oy2 + my * k2 });
  };
  const footer = `Boom ${v.boom_angle_deg ?? '-'}°, tip ${v.tip_height_m ?? '-'} m, hook ${v.hook_height_m ?? '-'} m, sling ${v.sling_length_m ?? '-'} m. `
    + `${capacity ? `Capacity ${capacity} t, ${util ?? '-'}% used. ` : ''}Dimensions in metres. Check against the crane maker's chart.`;
  return (
    <div className="rd">
      <div className="rd-bar" role="toolbar" aria-label="Rigging diagram tools">
        {RD_TOOLS.map((t) => (
          <Tooltip key={t.key} title={t.label}>
            <Button size="small" type={tool === t.key ? 'primary' : 'default'} icon={t.icon} aria-label={t.label} aria-pressed={tool === t.key}
              onClick={() => { cancel(); setTool(t.key); }} />
          </Tooltip>
        ))}
        <Tooltip title="Undo last measurement or note (Ctrl+Z)"><Button size="small" icon={<UndoOutlined />} aria-label="Undo" disabled={!list.length} onClick={() => saveNotes(list.slice(0, -1))} /></Tooltip>
        <Tooltip title="Remove all measurements and notes"><Button size="small" icon={<ClearOutlined />} aria-label="Clear measurements and notes" disabled={!list.length}
          onClick={() => saveNotes([])} /></Tooltip>
        <span className="rd-sep" />
        <Segmented size="small" value={theme} onChange={setTheme} options={[{ value: 'cad', label: 'CAD' }, { value: 'print', label: 'Print' }]} />
        <Dropdown trigger={['click']} menu={{
          items: [['dim', 'Dimensions'], ['zone', 'Exclusion zone'], ['label', 'Labels'], ['grid', 'Grid'], ['notes', 'My measurements and notes']].map(([kk, lab]) => ({
            key: kk, label: <span className="rd-layer"><Switch size="small" checked={layers[kk]} /> {lab}</span>,
          })),
          onClick: ({ key, domEvent }) => { domEvent.stopPropagation(); setLayers((l) => ({ ...l, [key]: !l[key] })); },
        }}><Button size="small" icon={<BlockOutlined />}>Layers</Button></Dropdown>
        <Tooltip title="Snap to 0.1 m (0.5 m when zoomed out)"><span className="rd-tog"><Switch size="small" checked={snap} onChange={setSnap} /> Snap</span></Tooltip>
        <span className="ld-sp" />
        <Tooltip title="Zoom in (+)"><Button size="small" icon={<ZoomInOutlined />} aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(8, z * 1.25))} /></Tooltip>
        <Tooltip title="Zoom out (-)"><Button size="small" icon={<ZoomOutOutlined />} aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(0.3, z / 1.25))} /></Tooltip>
        <Tooltip title="Fit (F)"><Button size="small" icon={<ExpandOutlined />} aria-label="Fit to view" onClick={fit} /></Tooltip>
        <Dropdown trigger={['click']} menu={{
          items: [{ key: 'svg', label: 'Download SVG (vector)' }, { key: 'png', label: 'Download PNG (image)' }, { key: 'print', label: 'Print this view' }],
          onClick: ({ key }) => {
            if (key === 'svg') exportSvg(svgRef.current, `${title} side view`);
            else if (key === 'png') exportPng(svgRef.current, `${title} side view`);
            else printSvg(svgRef.current, `${title} - rigging diagram (side view)`, [], footer);
          },
        }}><Button size="small" icon={<DownloadOutlined />}>Export</Button></Dropdown>
        {extra}
      </div>
      <div ref={wrap} className={`rd-canvas rd-t-${tool}`} style={{ height }} tabIndex={0} onKeyDown={onKey}
        aria-label="Rigging diagram. Keys: P pan, M measure, N note, F fit, plus and minus zoom, Escape cancel."
        onPointerDown={onDown} onPointerMove={onMove}
        onPointerUp={() => { drag.current = null; }} onPointerLeave={() => { drag.current = null; setCursor(null); }}
        onWheel={zoomAt}>
        <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" width={W} height={height} viewBox={`0 0 ${W} ${height}`} role="img"
          aria-label={`${title}: side view of the lift`} style={{ background: T.bg, display: 'block' }}>
          <defs>
            <pattern id="rd-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="8" height="8" fill={theme === 'cad' ? 'rgba(248,113,113,.10)' : 'rgba(220,38,38,.07)'} />
              <line x1="0" y1="0" x2="0" y2="8" stroke={T.zone} strokeWidth="1.2" />
            </pattern>
            <marker id="rd-arr" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill={T.dim} />
            </marker>
            <marker id="rd-arr-n" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill={T.note} />
            </marker>
          </defs>
          <rect width={W} height={height} fill={T.bg} />
          {grid}
          {els}
          {noteEls}
          {pending && cursor && dimEl('pend', pending.x, pending.y, cursor.x, cursor.y, `${Math.hypot(cursor.x - pending.x, cursor.y - pending.y).toFixed(2)} m`, T.cursor, true)}
          {cursor && tool !== 'pan' && (
            <g stroke={T.cursor} strokeWidth={0.8} opacity={0.8}>
              <line x1={X(cursor.x) - 12} x2={X(cursor.x) + 12} y1={Y(cursor.y)} y2={Y(cursor.y)} />
              <line x1={X(cursor.x)} x2={X(cursor.x)} y1={Y(cursor.y) - 12} y2={Y(cursor.y) + 12} />
            </g>
          )}
          <g fontFamily={MONO} fontSize="11" fill={T.label}>
            <rect x={W - 290} y={height - 74} width={282} height={66} fill={T.bg} stroke={T.stroke} strokeWidth="1" />
            <text x={W - 282} y={height - 56} fontWeight="700">{title.slice(0, 38)}</text>
            <text x={W - 282} y={height - 41}>{`${v.jib_angle_deg != null ? 'Jib' : 'Boom'} ${v.boom_angle_deg ?? v.jib_angle_deg ?? '-'}°  Tip ${v.tip_height_m ?? '-'} m  Hook ${v.hook_height_m ?? '-'} m`}</text>
            <text x={W - 282} y={height - 27}>{`Sling ${v.sling_length_m ?? '-'} m  Load bottom ${v.load_bottom_m ?? '-'} m`}</text>
            <text x={W - 282} y={height - 13} fill={util > 100 ? T.warn : T.cap}>{capacity ? `Capacity ${capacity} t · ${util ?? '-'}% used` : `Grid square = ${step} m`}</text>
          </g>
        </svg>
        {draft && (
          <div className="rd-note-in" style={{ left: Math.min(draft.sx, W - 250), top: Math.max(4, draft.sy - 44) }}>
            <Input size="small" autoFocus maxLength={120} placeholder="Note text, Enter to add" value={draft.text}
              onChange={(e) => setDraft({ ...draft, text: e.target.value })}
              onPointerDown={(e) => e.stopPropagation()}
              onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === 'Enter' && draft.text.trim()) { saveNotes([...list, { kind: 'note', x: draft.x, y: draft.y, text: draft.text.trim() }]); setDraft(null); }
                if (e.key === 'Escape') setDraft(null);
              }} />
          </div>
        )}
      </div>
      <div className="rd-status" aria-live="polite">
        <span>{tool === 'measure' ? (pending ? 'Click the second point (Esc cancels)' : 'Click the first point to measure') : tool === 'note' ? 'Click where the note goes' : 'Drag to pan, scroll to zoom'}</span>
        <span>{cursor ? `X ${cursor.x.toFixed(2)} m   Y ${cursor.y.toFixed(2)} m` : 'X -   Y -'}</span>
        <span>Grid {step} m · Zoom {Math.round(zoom * 100)}%</span>
        <span>{list.length ? `${list.length} measurement${list.length > 1 ? 's' : ''}/notes${onNotes ? ' (saved with the plan)' : ' (this screen only)'}` : ''}</span>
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
