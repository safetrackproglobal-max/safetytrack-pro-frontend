// Lift plan drawing: a plan view in real metres.
// Place the crane (with its radius ring), the pick and set-down points, obstacles, the exclusion zone, power lines,
// the load path, notes and measurements, optionally on top of an uploaded site drawing (image or PDF page).
// The server measures radius and power-line clearance from these shapes, so the drawing is part of the checks.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Dropdown, Input, InputNumber, Select, Slider, Tooltip } from 'antd';
import {
  DragOutlined, AimOutlined, BorderOutlined, ThunderboltOutlined, NodeIndexOutlined, FontSizeOutlined, ColumnWidthOutlined,
  DeleteOutlined, ZoomInOutlined, ZoomOutOutlined, ExpandOutlined, StopOutlined, EnvironmentOutlined, FlagOutlined, PictureOutlined, DownloadOutlined, GatewayOutlined
} from '@ant-design/icons';
import api from '../../services/api';
import { exportSvg, exportPng, printSvg } from './svgExport';
import { STATUS as UST, utilStatus } from './CraneCharts';

const TOOLS = [
  { key: 'select', label: 'Select / move', icon: <DragOutlined /> },
  { key: 'crane', label: 'Crane', icon: <AimOutlined /> },
  { key: 'pick', label: 'Pick point', icon: <EnvironmentOutlined /> },
  { key: 'setdown', label: 'Set-down point', icon: <FlagOutlined /> },
  { key: 'obstacle', label: 'Obstacle / building', icon: <BorderOutlined /> },
  { key: 'exclusion', label: 'Exclusion zone', icon: <StopOutlined /> },
  { key: 'underground', label: 'Underground (drain, void, trench, service)', icon: <GatewayOutlined /> },
  { key: 'powerline', label: 'Power line', icon: <ThunderboltOutlined /> },
  { key: 'path', label: 'Load path', icon: <NodeIndexOutlined /> },
  { key: 'measure', label: 'Measure', icon: <ColumnWidthOutlined /> },
  { key: 'text', label: 'Note', icon: <FontSizeOutlined /> },
  { key: 'background', label: 'Move background', icon: <PictureOutlined /> },
];
const LINE_TOOLS = ['powerline', 'path'];
const NAMES = { crane: 'Crane', pick: 'Pick', setdown: 'Set-down', obstacle: 'Obstacle', exclusion: 'Exclusion zone', underground: 'Underground', powerline: 'Power line', path: 'Load path', measure: 'Measure', text: 'Note' };
const uid = () => Math.random().toString(36).slice(2, 10);
const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
const r1 = (v) => Math.round(v * 10) / 10;

function bounds(shapes, planRadius, bg, bgAspect) {
  const xs = []; const ys = [];
  shapes.forEach((s) => {
    if (s.x != null) { xs.push(s.x); ys.push(s.y); }
    if (s.w != null) { xs.push(s.x + s.w); ys.push(s.y + s.h); }
    (s.points || []).forEach((p) => { xs.push(p.x); ys.push(p.y); });
    if (s.type === 'crane') { const r = s.radius_m || planRadius || 0; xs.push(s.x - r, s.x + r); ys.push(s.y - r, s.y + r); }
  });
  if (bg) { xs.push(bg.x, bg.x + bg.w); ys.push(bg.y, bg.y + bg.w * (bgAspect || 0.7)); }
  if (!xs.length) return { minx: -25, maxx: 25, miny: -15, maxy: 15 };
  return { minx: Math.min(...xs), maxx: Math.max(...xs), miny: Math.min(...ys), maxy: Math.max(...ys) };
}

export default function LiftDrawing({ value, onChange, readOnly = false, files = [], planRadius = null, height = 520, title = 'Lift', slew = null, liftPath = null, presets = [], ugKinds = [], pads = null, padSize = 1 }) {
  const shapes = useMemo(() => (value && Array.isArray(value.shapes) ? value.shapes : []), [value]);
  const bg = value && value.background ? value.background : null;
  const wrapRef = useRef(null);
  const svgRef = useRef(null);
  const [width, setWidth] = useState(800);
  const [tool, setTool] = useState('select');
  const [sel, setSel] = useState(null);
  const [draft, setDraft] = useState(null);     // shape being drawn
  const [view, setView] = useState(null);       // { cx, cy, k }  k = px per metre
  const [bgUrl, setBgUrl] = useState(null);
  const [bgAspect, setBgAspect] = useState(0.7);
  const drag = useRef(null);
  const touched = useRef(false);   // the user panned or zoomed: stop auto-fitting

  const emit = (next) => onChange && onChange({ ...(value || {}), ...next });
  const setShapes = (list) => emit({ shapes: list });

  // size
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(() => setWidth(Math.max(280, el.clientWidth)));
    ro.observe(el);
    setWidth(Math.max(280, el.clientWidth));
    return () => ro.disconnect();
  }, []);

  // background image (signed-in download -> object URL)
  useEffect(() => {
    let url = null; let alive = true;
    const f = bg && files.find((x) => x.id === bg.file_id);
    if (!f) { setBgUrl(null); return undefined; }
    api.get(`/lifting/files/${f.id}${f.has_preview ? '?preview=1' : ''}`, { responseType: 'blob' })
      .then((r) => {
        if (!alive) return;
        url = URL.createObjectURL(r.data);
        const im = new Image();
        im.onload = () => { if (alive && im.naturalWidth) setBgAspect(im.naturalHeight / im.naturalWidth); };
        im.src = url;
        setBgUrl(url);
      })
      .catch(() => setBgUrl(null));
    return () => { alive = false; if (url) URL.revokeObjectURL(url); };
  }, [bg && bg.file_id, files]); // eslint-disable-line

  const fit = () => {
    touched.current = false;
    const b = bounds(shapes, planRadius, bg, bgAspect);
    const w = Math.max(b.maxx - b.minx, 10); const h = Math.max(b.maxy - b.miny, 10);
    const k = Math.min((width - 40) / w, (height - 40) / h);
    setView({ cx: (b.minx + b.maxx) / 2, cy: (b.miny + b.maxy) / 2, k: Math.max(0.5, Math.min(k, 200)) });
  };
  useEffect(() => { if ((!view || !touched.current) && width) fit(); }, [width, height]); // eslint-disable-line

  const v = view || { cx: 0, cy: 0, k: 10 };
  const S = (x, y) => ({ x: width / 2 + (x - v.cx) * v.k, y: height / 2 + (y - v.cy) * v.k });
  const W = (clientX, clientY) => {
    const r = svgRef.current.getBoundingClientRect();
    return { x: r1((clientX - r.left - width / 2) / v.k + v.cx), y: r1((clientY - r.top - height / 2) / v.k + v.cy) };
  };
  const zoom = (f, at) => { touched.current = true; return setView((o) => {
    const c = o || v; const k = Math.max(0.3, Math.min(c.k * f, 300));
    if (!at) return { ...c, k };
    return { cx: at.x - (at.x - c.cx) * (c.k / k), cy: at.y - (at.y - c.cy) * (c.k / k), k };
  }); };

  // grid step: about 60 px between lines
  const step = [1, 2, 5, 10, 20, 50, 100, 200, 500].find((s) => s * v.k >= 50) || 1000;

  const hit = (p) => {
    const tol = 8 / v.k;
    for (let i = shapes.length - 1; i >= 0; i -= 1) {
      const s = shapes[i];
      if (s.x != null && s.w == null && dist(p, s) <= Math.max(tol, s.type === 'crane' ? (s.footprint_m || 6) / 2 : 0)) return s.id;
      if (s.w != null && p.x >= s.x && p.x <= s.x + s.w && p.y >= s.y && p.y <= s.y + s.h) return s.id;
      const pts = s.points || [];
      for (let j = 0; j + 1 < pts.length; j += 1) {
        const a = pts[j]; const b = pts[j + 1];
        const dx = b.x - a.x; const dy = b.y - a.y; const L = dx * dx + dy * dy || 1;
        const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / L));
        if (Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy)) <= tol) return s.id;
      }
    }
    return null;
  };

  const finishLine = () => {
    if (draft && draft.points && draft.points.length >= 2) setShapes([...shapes, draft]);
    setDraft(null);
  };

  const onDown = (e) => {
    if (e.button === 2) return;
    const p = W(e.clientX, e.clientY);
    svgRef.current.setPointerCapture && svgRef.current.setPointerCapture(e.pointerId);
    if (readOnly || tool === 'select') {
      const id = readOnly ? null : hit(p);
      setSel(id);
      drag.current = id ? { mode: 'move', id, start: p, orig: shapes.find((s) => s.id === id) } : { mode: 'pan', start: { x: e.clientX, y: e.clientY }, view: v };
      return;
    }
    if (tool === 'background') {
      if (bg) drag.current = { mode: 'bg', start: p, orig: bg };
      return;
    }
    if (['crane', 'pick', 'setdown'].includes(tool)) {
      const s = { id: uid(), type: tool, x: p.x, y: p.y, label: tool === 'crane' ? `Crane ${shapes.filter((x) => x.type === 'crane').length + 1}` : '' };
      if (tool === 'crane') s.footprint_m = 6;
      setShapes([...shapes, s]); setSel(s.id); return;
    }
    if (tool === 'text') {
      const s = { id: uid(), type: 'text', x: p.x, y: p.y, text: 'Note' };
      setShapes([...shapes, s]); setSel(s.id); setTool('select'); return;
    }
    if (tool === 'obstacle' || tool === 'exclusion' || tool === 'underground') {
      drag.current = { mode: 'rect', start: p };
      setDraft({ id: uid(), type: tool, x: p.x, y: p.y, w: 0, h: 0, label: '' });
      return;
    }
    if (tool === 'measure') {
      drag.current = { mode: 'measure', start: p };
      setDraft({ id: uid(), type: 'measure', points: [p, p] });
      return;
    }
    if (LINE_TOOLS.includes(tool)) {
      setDraft((d) => (d ? { ...d, points: [...d.points, p] } : { id: uid(), type: tool, points: [p], label: '' }));
    }
  };

  const onMove = (e) => {
    const d = drag.current;
    if (!d) {
      if (draft && LINE_TOOLS.includes(draft.type)) setDraft({ ...draft, hover: W(e.clientX, e.clientY) });
      return;
    }
    const p = W(e.clientX, e.clientY);
    if (d.mode === 'pan') {
      touched.current = true;
      setView({ ...d.view, cx: d.view.cx - (e.clientX - d.start.x) / d.view.k, cy: d.view.cy - (e.clientY - d.start.y) / d.view.k });
    } else if (d.mode === 'move' && d.orig) {
      const dx = r1(p.x - d.start.x); const dy = r1(p.y - d.start.y); const o = d.orig;
      const moved = { ...o };
      if (o.x != null) { moved.x = r1(o.x + dx); moved.y = r1(o.y + dy); }
      if (o.points) moved.points = o.points.map((q) => ({ x: r1(q.x + dx), y: r1(q.y + dy) }));
      setShapes(shapes.map((s) => (s.id === o.id ? moved : s)));
    } else if (d.mode === 'bg') {
      emit({ background: { ...d.orig, x: r1(d.orig.x + p.x - d.start.x), y: r1(d.orig.y + p.y - d.start.y) } });
    } else if (d.mode === 'rect' && draft) {
      setDraft({ ...draft, x: Math.min(d.start.x, p.x), y: Math.min(d.start.y, p.y), w: r1(Math.abs(p.x - d.start.x)), h: r1(Math.abs(p.y - d.start.y)) });
    } else if (d.mode === 'measure' && draft) {
      setDraft({ ...draft, points: [d.start, p] });
    }
  };

  const onUp = () => {
    const d = drag.current; drag.current = null;
    if (!d) return;
    if ((d.mode === 'rect' && draft && draft.w > 0.2 && draft.h > 0.2) || (d.mode === 'measure' && draft && dist(draft.points[0], draft.points[1]) > 0.2)) {
      setShapes([...shapes, draft]); setSel(draft.id);
    }
    if (d.mode === 'rect' || d.mode === 'measure') setDraft(null);
  };

  const onKey = (e) => {
    if (readOnly) return;
    if (e.key === 'Enter') finishLine();
    if (e.key === 'Escape') { setDraft(null); setTool('select'); }
    if ((e.key === 'Delete' || e.key === 'Backspace') && sel && e.target.tagName !== 'INPUT') { setShapes(shapes.filter((s) => s.id !== sel)); setSel(null); }
  };

  const selected = shapes.find((s) => s.id === sel);
  const patchSel = (patch) => setShapes(shapes.map((s) => (s.id === sel ? { ...s, ...patch } : s)));
  const cranes = shapes.filter((s) => s.type === 'crane');
  const targets = shapes.filter((s) => s.type === 'pick' || s.type === 'setdown');
  const imageFiles = files.filter((f) => f.has_preview || /^image\//.test(f.mime || ''));

  const poly = (pts) => pts.map((q) => { const s = S(q.x, q.y); return `${s.x},${s.y}`; }).join(' ');
  const renderShape = (s, isDraft) => {
    const on = s.id === sel && !isDraft;
    if (s.type === 'obstacle' && Array.isArray(s.points) && s.points.length >= 3) {      // outline: map building, CAD, traced, 3D model
      const c = s.points.reduce((acc, q) => ({ x: acc.x + q.x / s.points.length, y: acc.y + q.y / s.points.length }), { x: 0, y: 0 });
      const lc = S(c.x, c.y);
      return (
        <g key={s.id}>
          <polygon points={poly(s.points)} className={`ld-obstacle${on ? ' ld-on' : ''}`} />
          <text x={lc.x} y={lc.y} className="ld-label" textAnchor="middle">{`${s.label || 'Outline'}${s.height_m != null ? ` · ${s.height_m} m${s.height_kind === 'estimated' ? ' est.' : ''}` : ' · height?'}`}</text>
        </g>
      );
    }
    if (s.type === 'cad' && Array.isArray(s.points)) {
      return <polyline key={s.id} points={poly(s.closed ? [...s.points, s.points[0]] : s.points)} style={{ fill: 'none', stroke: '#38bdf8', strokeWidth: 1, opacity: 0.8 }} />;
    }
    if (s.type === 'cad_text') {
      const a = S(s.x, s.y);
      return <text key={s.id} x={a.x} y={a.y} style={{ fontSize: 10, fill: '#0369a1' }}>{s.text}</text>;
    }
    if (s.type === 'obstacle' || s.type === 'exclusion' || s.type === 'underground') {
      const a = S(s.x, s.y);
      return (
        <g key={s.id}>
          <rect x={a.x} y={a.y} width={s.w * v.k} height={s.h * v.k} className={`ld-${s.type}${on ? ' ld-on' : ''}`} />
          {(s.label || NAMES[s.type]) && <text x={a.x + 4} y={a.y + 14} className="ld-label">{s.label || NAMES[s.type]}</text>}
        </g>
      );
    }
    if (s.points) {
      const pts = s.hover ? [...s.points, s.hover] : s.points;
      const a = S(pts[0].x, pts[0].y);
      const len = s.type === 'measure' && pts.length >= 2 ? dist(pts[0], pts[pts.length - 1]) : null;
      const mid = pts.length >= 2 ? S((pts[0].x + pts[pts.length - 1].x) / 2, (pts[0].y + pts[pts.length - 1].y) / 2) : a;
      return (
        <g key={s.id}>
          <polyline points={poly(pts)} className={`ld-${s.type}${on ? ' ld-on' : ''}`} markerEnd={s.type === 'path' ? 'url(#ld-arrow)' : undefined} />
          {len != null ? <text x={mid.x + 6} y={mid.y - 6} className="ld-label ld-strong">{r1(len)} m</text>
            : <text x={a.x + 6} y={a.y - 6} className="ld-label">{s.label || NAMES[s.type]}</text>}
        </g>
      );
    }
    if (s.type === 'text') {
      const a = S(s.x, s.y);
      return <text key={s.id} x={a.x} y={a.y} className={`ld-note${on ? ' ld-on-text' : ''}`}>{s.text}</text>;
    }
    const a = S(s.x, s.y);
    if (s.type === 'crane') {
      const half = ((s.footprint_m || 6) / 2) * v.k;
      const rr = (s.radius_m || planRadius || 0) * v.k;
      return (
        <g key={s.id}>
          {rr > 0 && <circle cx={a.x} cy={a.y} r={rr} className="ld-radius" />}
          {rr > 0 && <text x={a.x + rr + 4} y={a.y} className="ld-label">R {r1(s.radius_m || planRadius)} m</text>}
          <rect x={a.x - half} y={a.y - half} width={half * 2} height={half * 2} className={`ld-crane${on ? ' ld-on' : ''}`} />
          {s.heading_deg != null && (() => {
            const h = (s.heading_deg * Math.PI) / 180; const L2 = half + 18;
            return <line x1={a.x} y1={a.y} x2={a.x + Math.sin(h) * L2} y2={a.y - Math.cos(h) * L2} className="ld-heading" markerEnd="url(#ld-arrow)" />;
          })()}
          <text x={a.x + half + 4} y={a.y - half} className="ld-label ld-strong">{s.label || 'Crane'}</text>
          {slew && slew.points && shapes.find((x) => x.type === 'crane') === s && slew.points.slice(1).map((q, i) => {
            const p0 = slew.points[i];
            const P1 = S(s.x + (p0.plan_radius_m ?? p0.radius_m) * Math.sin((p0.bearing * Math.PI) / 180), s.y - (p0.plan_radius_m ?? p0.radius_m) * Math.cos((p0.bearing * Math.PI) / 180));
            const P2 = S(s.x + (q.plan_radius_m ?? q.radius_m) * Math.sin((q.bearing * Math.PI) / 180), s.y - (q.plan_radius_m ?? q.radius_m) * Math.cos((q.bearing * Math.PI) / 180));
            const [st] = utilStatus(q.util_pct, q.capacity_t);
            return <line key={`sl${i}`} x1={P1.x} y1={P1.y} x2={P2.x} y2={P2.y} stroke={UST[st]} strokeWidth={5} strokeLinecap="round" opacity={0.9} />;
          })}
        </g>
      );
    }
    return (
      <g key={s.id}>
        <circle cx={a.x} cy={a.y} r={on ? 8 : 6} className={`ld-${s.type}`} />
        <text x={a.x + 9} y={a.y - 8} className="ld-label">{s.label || NAMES[s.type]}</text>
      </g>
    );
  };

  const gridLines = [];
  if (view) {
    const x0 = Math.floor((v.cx - width / 2 / v.k) / step) * step; const x1 = v.cx + width / 2 / v.k;
    const y0 = Math.floor((v.cy - height / 2 / v.k) / step) * step; const y1 = v.cy + height / 2 / v.k;
    for (let x = x0; x <= x1; x += step) { const a = S(x, 0).x; gridLines.push(<line key={`x${x}`} x1={a} x2={a} y1={0} y2={height} className="ld-grid" />); }
    for (let y = y0; y <= y1; y += step) { const a = S(0, y).y; gridLines.push(<line key={`y${y}`} x1={0} x2={width} y1={a} y2={a} className="ld-grid" />); }
  }

  return (
    <div className="ld" onKeyDown={onKey} tabIndex={-1}>
      {!readOnly && (
        <div className="ld-tools" role="toolbar" aria-label="Drawing tools">
          {TOOLS.map((t) => (
            <Tooltip key={t.key} title={t.label}>
              <Button size="small" type={tool === t.key ? 'primary' : 'default'} icon={t.icon} aria-label={t.label} aria-pressed={tool === t.key}
                disabled={t.key === 'background' && !bg}
                onClick={() => { finishLine(); setTool(t.key); if (t.key !== 'select') setSel(null); }} />
            </Tooltip>
          ))}
          {draft && LINE_TOOLS.includes(draft.type) && <Button size="small" onClick={finishLine}>Finish line</Button>}
          <span className="ld-sp" />
          <Tooltip title="Zoom in"><Button size="small" icon={<ZoomInOutlined />} aria-label="Zoom in" onClick={() => zoom(1.4)} /></Tooltip>
          <Tooltip title="Zoom out"><Button size="small" icon={<ZoomOutOutlined />} aria-label="Zoom out" onClick={() => zoom(1 / 1.4)} /></Tooltip>
          <Tooltip title="Fit drawing"><Button size="small" icon={<ExpandOutlined />} aria-label="Fit drawing" onClick={fit} /></Tooltip>
          <Dropdown trigger={['click']} menu={{
            items: [{ key: 'svg', label: 'Download SVG (vector)' }, { key: 'png', label: 'Download PNG (image)' }, { key: 'print', label: 'Print this view' }],
            onClick: ({ key }) => {
              if (!svgRef.current) return;
              if (key === 'svg') exportSvg(svgRef.current, `${title} plan view`, ['.ld-']);
              else if (key === 'png') exportPng(svgRef.current, `${title} plan view`, ['.ld-']);
              else printSvg(svgRef.current, `${title} - lift drawing (plan view)`, ['.ld-'], 'Plan view in metres. North and grid as drawn.');
            },
          }}><Button size="small" icon={<DownloadOutlined />}>Export</Button></Dropdown>
        </div>
      )}
      {readOnly && (
        <div className="ld-tools">
          <span className="ld-hint">Drag to move around. Use the buttons to zoom.</span><span className="ld-sp" />
          <Button size="small" icon={<ZoomInOutlined />} aria-label="Zoom in" onClick={() => zoom(1.4)} />
          <Button size="small" icon={<ZoomOutOutlined />} aria-label="Zoom out" onClick={() => zoom(1 / 1.4)} />
          <Button size="small" icon={<ExpandOutlined />} aria-label="Fit drawing" onClick={fit} />
          <Dropdown trigger={['click']} menu={{
            items: [{ key: 'svg', label: 'Download SVG (vector)' }, { key: 'png', label: 'Download PNG (image)' }, { key: 'print', label: 'Print this view' }],
            onClick: ({ key }) => {
              if (!svgRef.current) return;
              if (key === 'svg') exportSvg(svgRef.current, `${title} plan view`, ['.ld-']);
              else if (key === 'png') exportPng(svgRef.current, `${title} plan view`, ['.ld-']);
              else printSvg(svgRef.current, `${title} - lift drawing (plan view)`, ['.ld-'], 'Plan view in metres. North and grid as drawn.');
            },
          }}><Button size="small" icon={<DownloadOutlined />}>Export</Button></Dropdown>
        </div>
      )}
      <div ref={wrapRef} className="ld-canvas" style={{ height }}>
        <svg ref={svgRef} width={width} height={height} className={`ld-svg ld-t-${tool}`}
          onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerLeave={onUp}
          onDoubleClick={finishLine} onWheel={(e) => zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15, W(e.clientX, e.clientY))}
          role="img" aria-label="Lift plan drawing">
          <defs>
            <marker id="ld-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#1561c9" />
            </marker>
          </defs>
          {bg && bgUrl && (() => { const a = S(bg.x, bg.y); return <image href={bgUrl} x={a.x} y={a.y} width={bg.w * v.k} height={bg.w * bgAspect * v.k} opacity={bg.opacity || 0.6} preserveAspectRatio="none" />; })()}
          {gridLines}
          {cranes.map((c) => targets.map((t) => {
            const a = S(c.x, c.y); const b = S(t.x, t.y); const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
            return (
              <g key={`r${c.id}${t.id}`}>
                <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="ld-rline" />
                <text x={m.x + 4} y={m.y - 4} className="ld-label ld-rtext">{r1(dist(c, t))} m</text>
              </g>
            );
          }))}
          {shapes.map((s) => renderShape(s, false))}
          {pads && pads.map((pd) => {
            const q = S(pd.x, pd.y); const hs = (padSize / 2) * v.k;
            return (
              <g key={pd.name} className={`ld-pad ld-pad-${pd.level || 'ok'}`}>
                <title>{`${pd.name}: ${pd.load_t != null ? `${pd.load_t} t` : ''}`}</title>
                <rect x={q.x - hs} y={q.y - hs} width={hs * 2} height={hs * 2} />
                {pd.load_t != null && <text x={q.x} y={q.y - hs - 4} textAnchor="middle" className="ld-label ld-strong">{pd.load_t} t</text>}
              </g>
            );
          })}
          {liftPath && liftPath.frames && liftPath.frames.length > 1 && (
            <g className="ld-path" aria-label="Lift path">
              <polyline points={liftPath.frames.map((f) => { const q = S(f.x, f.y); return `${q.x},${q.y}`; }).join(' ')} className="ld-liftpath" />
              {(liftPath.clashes || []).map((c) => {
                const f = liftPath.frames[c.first_frame]; if (!f) return null;
                const q = S(f.x, f.y);
                return (
                  <g key={`${c.kind}${c.what}${c.first_frame}`} className={`ld-clash ld-clash-${c.level}`}>
                    <title>{c.text}</title>
                    <circle cx={q.x} cy={q.y} r={11} /><text x={q.x} y={q.y + 4} textAnchor="middle">!</text>
                  </g>
                );
              })}
            </g>
          )}
          {draft && renderShape(draft, true)}
          <g className="ld-scale">
            <line x1={16} y1={height - 18} x2={16 + step * v.k} y2={height - 18} />
            <text x={20 + step * v.k} y={height - 14}>{step} m</text>
          </g>
        </svg>
      </div>
      {!readOnly && (
        <div className="ld-panel">
          {draft && LINE_TOOLS.includes(draft.type) ? <span className="ld-hint">Click to add points. Double-click or press Enter to finish.</span>
            : tool !== 'select' && tool !== 'background' ? <span className="ld-hint">{TOOLS.find((t) => t.key === tool)?.label}: {['obstacle', 'exclusion', 'underground', 'measure'].includes(tool) ? 'drag on the drawing.' : 'click on the drawing.'}</span>
              : selected ? (
                <div className="ld-edit">
                  <b>{NAMES[selected.type]}</b>
                  {selected.type === 'text' ? <Input size="small" value={selected.text} onChange={(e) => patchSel({ text: e.target.value })} aria-label="Note text" style={{ width: 220 }} />
                    : <Input size="small" placeholder="Label" value={selected.label || ''} onChange={(e) => patchSel({ label: e.target.value })} aria-label="Label" style={{ width: 160 }} />}
                  {selected.type === 'crane' && (
                    <>
                      <span>Radius ring (m)</span><InputNumber size="small" min={0} max={500} value={selected.radius_m} placeholder={planRadius ? String(planRadius) : 'plan'} onChange={(x) => patchSel({ radius_m: x })} aria-label="Radius ring in metres" />
                      <span>Footprint (m)</span><InputNumber size="small" min={1} max={60} value={selected.footprint_m || 6} onChange={(x) => patchSel({ footprint_m: x })} aria-label="Footprint in metres" />
                      <span>Front points to (°)</span><InputNumber size="small" min={0} max={359} value={selected.heading_deg} placeholder="0 = up" onChange={(x) => patchSel({ heading_deg: x })} aria-label="Crane front bearing in degrees" />
                    </>
                  )}
                  {selected.type === 'underground' && (
                    <>
                      <Select size="small" style={{ width: 190 }} placeholder="What is it" value={selected.kind} aria-label="Underground feature type"
                        options={ugKinds.map((k) => ({ value: k.key, label: k.label }))} onChange={(v) => patchSel({ kind: v, label: selected.label || (ugKinds.find((k) => k.key === v) || {}).label })} />
                      <span>Depth (m)</span><InputNumber size="small" min={0} max={100} value={selected.depth_m} placeholder="for the 45° check"
                        onChange={(x) => patchSel({ depth_m: x })} aria-label="Depth in metres" />
                    </>
                  )}
                  {selected.type === 'obstacle' && presets.length > 0 && (
                    <Select size="small" style={{ width: 210 }} placeholder="Typical object (estimated height)" value={selected.preset} allowClear aria-label="Typical object"
                      options={presets.map((p) => ({ value: p.key, label: `${p.label} ~${p.height_m} m` }))}
                      onChange={(v) => { const p = presets.find((x) => x.key === v); patchSel(p ? { preset: v, height_m: p.height_m, height_kind: 'estimated', label: selected.label || p.label } : { preset: undefined }); }} />
                  )}
                  {(selected.type === 'obstacle' || selected.type === 'powerline') && (
                    <><span>Height (m)</span><InputNumber size="small" min={0} max={500} value={selected.height_m} placeholder="needed for the path check"
                      onChange={(x) => patchSel({ height_m: x, height_kind: selected.height_kind === 'measured' ? 'measured' : (selected.preset ? 'estimated' : 'measured') })} aria-label="Height in metres" />
                      {selected.height_m != null && (
                        <label className="ld-measured"><input type="checkbox" checked={selected.height_kind !== 'estimated'}
                          onChange={(e) => patchSel({ height_kind: e.target.checked ? 'measured' : 'estimated' })} /> measured on site</label>
                      )}</>
                  )}
                  {selected.w != null && (
                    <>
                      <span>W</span><InputNumber size="small" min={0.2} value={selected.w} onChange={(x) => patchSel({ w: x })} aria-label="Width in metres" />
                      <span>H</span><InputNumber size="small" min={0.2} value={selected.h} onChange={(x) => patchSel({ h: x })} aria-label="Height in metres" />
                    </>
                  )}
                  <Button size="small" danger icon={<DeleteOutlined />} onClick={() => { setShapes(shapes.filter((s) => s.id !== sel)); setSel(null); }}>Delete</Button>
                </div>
              ) : <span className="ld-hint">Pick a tool to draw. Drag empty space to move around; scroll to zoom. 1 grid square = {step} m.</span>}
          <div className="ld-bg">
            <PictureOutlined aria-hidden="true" />
            <Select size="small" style={{ minWidth: 180 }} placeholder={imageFiles.length ? 'Background drawing' : 'Upload a drawing below first'}
              disabled={!imageFiles.length} value={bg ? bg.file_id : undefined} allowClear
              onChange={(id) => emit({ background: id ? { file_id: id, x: bg ? bg.x : -25, y: bg ? bg.y : -20, w: bg ? bg.w : 50, opacity: bg ? bg.opacity : 0.6 } : null })}
              options={imageFiles.map((f) => ({ value: f.id, label: f.name }))} aria-label="Background drawing" />
            {bg && (
              <>
                <span>Width (m)</span>
                <InputNumber size="small" min={1} max={100000} value={bg.w} onChange={(x) => x && emit({ background: { ...bg, w: x } })} aria-label="Background width in metres" />
                <span>Opacity</span>
                <Slider style={{ width: 90 }} min={0.1} max={1} step={0.05} value={bg.opacity || 0.6} onChange={(x) => emit({ background: { ...bg, opacity: x } })} aria-label="Background opacity" />
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
