// Operate the crane in the 3D view: live capacity from the crane's own load chart while the boom, hoist and slew move,
// loads added / removed / set down, and rigging parts inspected, marked defective, fixed or taken off (visual).
// Everything here is for planning, briefing and training: the saved lift plan and its checks do not change.
import React from 'react';
import { Alert, Button, Input, InputNumber, Popover, Select, Space, Tag, Typography } from 'antd';
import { CheckCircleFilled, CloseCircleFilled, DeleteOutlined, PlusOutlined, ToolOutlined, WarningFilled } from '@ant-design/icons';
import { STATUS as UST, utilStatus } from './CraneCharts';

const { Text } = Typography;

// capacity at a radius and slew position from the chart columns sent by the server (lift_calc._live_chart)
function zonesAt(live, relDeg) {
  const zs = live.zones || [];
  if (relDeg == null) return zs;                                     // angle unknown: every zone applies (lowest wins)
  const rel = ((relDeg % 360) + 360) % 360;
  const hits = zs.filter((z) => {
    if (z.name === '360' || z.from_deg == null || z.to_deg == null) return false;
    const a = ((z.from_deg % 360) + 360) % 360; const b = ((z.to_deg % 360) + 360) % 360;
    return a <= b ? rel >= a && rel <= b : rel >= a || rel <= b;
  });
  return hits.length ? hits : zs.filter((z) => z.name === '360').concat(zs.length && !zs.some((z) => z.name === '360') ? zs : []);
}
export function liveCapacity(live, fallback, radius, slewDeg, planCap = null) {
  if (!live || !(live.zones || []).length) {
    if (fallback && fallback.length) {                               // typed chart: [{radius_m, capacity_t}]
      const row = fallback.find((x) => x.radius_m >= radius - 1e-6);
      return { cap: row ? row.capacity_t : null, zone: null, beyond: !row };
    }
    return { cap: planCap, zone: null, beyond: false };
  }
  const r = radius * (1 + (live.deflection_pct || 0) / 100);
  const rel = live.pick_rel_deg == null ? null : live.pick_rel_deg + (slewDeg || 0);
  let best = null; const names = [];
  for (const z of zonesAt(live, rel)) {
    const row = (z.rows || []).find(([rad]) => rad >= r - 1e-6);
    names.push(z.name);
    if (!row) return { cap: null, zone: z.name, beyond: true };
    best = best == null ? row[1] : Math.min(best, row[1]);
  }
  return { cap: best, zone: names.join('/'), beyond: false };
}

export const LOAD_PRESETS = [
  { key: 'beam', name: 'Steel beam (UB 457)', t: 1.2, l: 6, w: 0.2, h: 0.46 },
  { key: 'pipe', name: 'Pipe spool', t: 0.8, l: 4, w: 0.6, h: 0.6 },
  { key: 'bundle', name: 'Rebar bundle', t: 2.0, l: 6, w: 0.5, h: 0.4 },
  { key: 'skip', name: 'Concrete skip (full)', t: 2.6, l: 1.4, w: 1.4, h: 1.3 },
  { key: 'container', name: '20 ft container (empty)', t: 2.3, l: 6.06, w: 2.44, h: 2.59 },
  { key: 'pallet', name: 'Pallet of blocks', t: 1.0, l: 1.2, w: 1.0, h: 1.0 },
];

export const PART_INFO = {
  hook: { name: 'Hook block', checks: ['Safety latch works and closes the throat', 'No cracks, deformation or twist', 'Throat opening within the limit (measure)',
    'Swivel turns freely', 'SWL marked and legible'] },
  sling: { name: 'Sling leg', checks: ['Identification tag with SWL present and legible', 'No cuts, tears, broken wires or crushing', 'No knots, kinks or bird-caging',
    'Eyes / splices and ferrules sound', 'Protected on sharp edges', 'Angle within the plan (WLL reduces with the angle)'] },
  spreader: { name: 'Spreader / lifting beam', checks: ['SWL and identity marked', 'Welds and lugs free of cracks', 'Shackles fit the lug holes', 'Current thorough examination certificate'] },
  load: { name: 'Load', checks: ['Weight confirmed (delivery note, scales or calculation)', 'Lifting points rated and in good condition', 'Centre of gravity known: hangs level',
    'Loose items removed or secured', 'Tag lines attached for control'] },
};

const STATE = { ok: ['default', 'Not inspected'], checked: ['green', 'Checked OK'], defect: ['red', 'Defect'], fixed: ['blue', 'Fixed'] };

export function partKey(p) { return p ? `${p.kind}${p.i != null ? `:${p.i}` : ''}` : null; }
export function partLabel(p) { const n = (PART_INFO[p.kind] || {}).name || p.kind; return p.i != null ? `${n} ${p.i + 1}` : n; }

// live figures for the panel and the colour of the load
export function liveState({ live, chart, planCap, radius, slew, loadT, hookT, riggingT, onHook, extras, parts, slingCount, extraStops = [], clashStops = [], warns = [] }) {
  const removedSlings = Object.entries(parts).filter(([k, v]) => k.startsWith('sling:') && v.removed).length;
  const defects = Object.entries(parts).filter(([, v]) => v.status === 'defect' && !v.removed).map(([k]) => k);
  const rigOk = slingCount ? removedSlings < slingCount : true;
  const fullRig = removedSlings === 0 && !(parts.spreader && parts.spreader.removed);
  const extraT = extras.reduce((a, x) => a + (Number(x.t) || 0), 0);
  const rigT = (riggingT || 0) * (slingCount ? (slingCount - removedSlings) / slingCount : 1) - (parts.spreader && parts.spreader.removed ? (riggingT || 0) * 0.4 : 0);
  const gross = (onHook ? (loadT || 0) : 0) + (hookT || 0) + Math.max(0, rigT) + extraT;
  const { cap, zone, beyond } = liveCapacity(live, chart, radius, slew, planCap);
  const util = cap ? (100 * gross) / cap : null;
  const [st, txt] = beyond ? ['critical', 'Beyond the load chart'] : cap == null ? ['none', 'No capacity data'] : utilStatus(util, cap);
  const stops = [];
  if (onHook && !fullRig) stops.push('Rigging incomplete: put the missing slings / spreader back before lifting.');
  if (onHook && defects.length) stops.push(`Defect not fixed: ${defects.map((k) => k.replace(':', ' ')).join(', ')}. Do not lift until it is fixed or replaced.`);
  if (beyond) stops.push('This radius is beyond the load chart for this boom: not allowed.');
  else if (util != null && util > 100) stops.push(`Over capacity: ${gross.toFixed(2)} t on a capacity of ${cap} t. Stop.`);
  stops.push(...extraStops);
  const capStops = [...stops];
  stops.push(...clashStops);
  const clash = stops.length ? 'stop' : warns.length || st === 'serious' || st === 'warning' ? 'warn' : null;
  return { gross, cap, zone, util, st, txt, stops, capStops, warns, clash, rigOk, fullRig, extraT };
}

export function OperatePanel({ ls, radius, mh, slew, extras, setExtras, onHook, setOnHook, sel, parts, setPart, live, unsupported,
  accessories, canTakeOut, rec, sessions, tandem }) {
  const [preset, setPreset] = React.useState('beam');
  const [custom, setCustom] = React.useState({ t: 1, name: '' });
  const add = () => {
    const p = preset === 'custom' ? { key: 'custom', name: custom.name || 'Custom load', t: Number(custom.t) || 0, l: 1.5, w: 1, h: 1 } : LOAD_PRESETS.find((x) => x.key === preset);
    if (!p || !(p.t > 0)) return;
    setExtras((xs) => (xs.length >= 6 ? xs : [...xs, { ...p, id: `${Date.now()}` }]));
  };
  const selInfo = sel ? PART_INFO[sel.kind] : null;
  const sk = partKey(sel);
  const ps = (sk && parts[sk]) || { status: 'ok' };
  const colour = UST[ls.st] || UST.none;
  return (
    <div className="l3d-op" role="group" aria-label="Operate the crane">
      <div className="l3d-op-live" style={{ borderLeft: `6px solid ${colour}` }}>
        <Space wrap size={12}>
          <span><Text type="secondary">Radius</Text> <b>{radius.toFixed(1)} m</b></span>
          <span><Text type="secondary">Slew</Text> <b>{Math.round(slew)}°</b></span>
          <span><Text type="secondary">Hoist</Text> <b>+{mh.toFixed(1)} m</b></span>
          <span><Text type="secondary">On the hook</Text> <b>{ls.gross.toFixed(2)} t</b></span>
          <span><Text type="secondary">Capacity</Text> <b>{ls.cap != null ? `${ls.cap} t` : '-'}</b>{ls.zone && ls.zone !== '360' ? <Text type="secondary"> ({ls.zone})</Text> : null}</span>
          <span><Text type="secondary">Used</Text> <b style={{ color: colour }}>{ls.util != null ? `${Math.round(ls.util)}%` : '-'}</b> <Tag style={{ marginInlineStart: 4 }}>{ls.txt}</Tag></span>
        </Space>
        {unsupported && <div><Text type="secondary" style={{ fontSize: 12 }}>No load chart from the library for this crane: capacity is shown only at the planned radius.</Text></div>}
        {ls.stops.map((s) => <Alert key={s} type="error" showIcon icon={<CloseCircleFilled />} style={{ marginTop: 6, padding: '4px 10px' }} message={s} />)}
        {(ls.warns || []).map((s) => <Alert key={s} type="warning" showIcon style={{ marginTop: 6, padding: '4px 10px' }} message={s} />)}
      </div>
      <div className="l3d-op-row">
        <b>Loads</b>
        <Tag color={onHook ? 'blue' : 'default'}>Main load {onHook ? 'on the hook' : 'set down'}</Tag>
        <Button size="small" onClick={() => setOnHook(!onHook)}>{onHook ? 'Set down and unhook' : 'Hook on again'}</Button>
        {extras.map((x) => (
          <Tag key={x.id} closable onClose={(e) => { e.preventDefault(); setExtras((xs) => xs.filter((y) => y.id !== x.id)); }}>{x.name} {x.t} t</Tag>
        ))}
        <Select size="small" value={preset} onChange={setPreset} style={{ width: 200 }} aria-label="Load to add"
          options={[...LOAD_PRESETS.map((p) => ({ value: p.key, label: `${p.name} (${p.t} t)` })), { value: 'custom', label: 'Custom weight...' }]} />
        {preset === 'custom' && <>
          <Input size="small" placeholder="Name" style={{ width: 110 }} value={custom.name} onChange={(e) => setCustom({ ...custom, name: e.target.value })} />
          <InputNumber size="small" min={0.01} max={500} step={0.1} value={custom.t} onChange={(v) => setCustom({ ...custom, t: v })} addonAfter="t" style={{ width: 110 }} />
        </>}
        <Button size="small" icon={<PlusOutlined />} onClick={add} disabled={extras.length >= 6}>Add to the hook</Button>
      </div>
      {sel && selInfo && (
        <div className="l3d-op-part">
          <Space wrap><b>{partLabel(sel)}</b><Tag color={STATE[ps.removed ? 'ok' : ps.status][0]}>{ps.removed ? 'Taken off' : STATE[ps.status][1]}</Tag>
            {ps.at && <Text type="secondary" style={{ fontSize: 12 }}>Saved {ps.by ? `by ${ps.by} ` : ''}{new Date(ps.at).toLocaleString()}</Text>}
            {ps.out_of_service && <Tag color="red">Out of service</Tag>}</Space>
          <ul style={{ margin: '4px 0 6px 18px', padding: 0 }}>{selInfo.checks.map((c) => <li key={c} style={{ fontSize: 12 }}>{c}</li>)}</ul>
          {ps.note && <div><Text type="secondary" style={{ fontSize: 12 }}>Defect: {ps.note}</Text></div>}
          <Space wrap>
            <Button size="small" icon={<CheckCircleFilled />} onClick={() => setPart(sk, { status: 'checked', note: null })}>Checked OK</Button>
            <Popover trigger="click" title="What is wrong?" content={<DefectForm2 accessories={accessories} canTakeOut={canTakeOut}
              onSave={(note, equipment_id, out_of_service) => setPart(sk, { status: 'defect', note, equipment_id, out_of_service })} />}>
              <Button size="small" danger icon={<WarningFilled />}>Mark defect</Button>
            </Popover>
            {ps.status === 'defect' && <Button size="small" icon={<ToolOutlined />} onClick={() => setPart(sk, { status: 'fixed' })}>Fixed / replaced</Button>}
            {sel.kind !== 'hook' && sel.kind !== 'load' && (ps.removed
              ? <Button size="small" onClick={() => setPart(sk, { removed: false })}>Put it back</Button>
              : <Button size="small" icon={<DeleteOutlined />} onClick={() => setPart(sk, { removed: true })}>Take it off</Button>)}
          </Space>
        </div>
      )}
      {tandem}
      {rec && (
        <div className="l3d-op-row">
          <b>Practice</b>
          {rec.replaying ? <><Tag color="purple">Replaying {rec.replaying}</Tag><Button size="small" onClick={rec.stopReplay}>Stop replay</Button></>
            : rec.on ? <><Tag color="red">Recording {rec.seconds} s</Tag><Button size="small" type="primary" onClick={rec.stop}>Stop and save</Button><Button size="small" onClick={rec.cancel}>Discard</Button></>
              : <Button size="small" onClick={rec.start} disabled={!rec.canSave}>Record a practice run</Button>}
          {!rec.canSave && <Text type="secondary" style={{ fontSize: 12 }}>{rec.why}</Text>}
          {(sessions || []).slice(0, 5).map((x) => (
            <Tag key={x.id} style={{ cursor: 'pointer' }} onClick={() => rec.replay(x)} closable={rec.canDelete} onClose={(e) => { e.preventDefault(); rec.remove(x); }}>
              {x.title} · {Math.round(x.duration_s || 0)} s{x.stops ? ` · ${x.stops} stop` : ''}
            </Tag>))}
        </div>
      )}
      <Text type="secondary" style={{ fontSize: 12 }}>
        Drag the hook or the load to slew and move the boom in or out; scroll over the hook to hoist. Keys: ← → slew, ↑ ↓ radius, W / S hoist, Q / E turn the load.
        Click a sling, the spreader, the hook or the load to inspect it. For planning, briefing and training: the saved plan does not change.
      </Text>
    </div>
  );
}

function DefectForm({ onSave }) {
  const [v, setV] = React.useState('');
  return (
    <Space direction="vertical" style={{ width: 240 }}>
      <Input.TextArea rows={2} maxLength={200} value={v} onChange={(e) => setV(e.target.value)} placeholder="e.g. Cut in the sling cover, tag missing" />
      <Button size="small" type="primary" disabled={!v.trim()} onClick={() => onSave(v.trim())}>Save</Button>
    </Space>
  );
}

// ---------------------------------------------------------------- live clash checks while the crane is operated
// Positions in the crane's fixed frame: slew s turns the crane; a point at radius q and height y is (q cos s, y, -q sin s).
function planTo3Dp(path, px, py) {
  const [ox, oy] = path.origin || [0, 0];
  const dx = px - ox; const dy = py - oy;
  const r = Math.hypot(dx, dy);
  const b = (Math.atan2(dx, -dy) * 180) / Math.PI;
  const o = ((b - (path.pick_bearing || 0)) * Math.PI) / 180;
  return [r * Math.cos(o), r * Math.sin(o)];
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function segDist(p, a, b) {
  const ab = sub(b, a); const t = Math.max(0, Math.min(1, dot(sub(p, a), ab) / (dot(ab, ab) || 1)));
  const q = [a[0] + ab[0] * t, a[1] + ab[1] * t, a[2] + ab[2] * t];
  return Math.hypot(...sub(p, q));
}
function inPoly(x, z, poly) {
  let ins = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i, i += 1) {
    const [xi, zi] = poly[i]; const [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi || 1e-9) + xi) ins = !ins;
  }
  return ins;
}
function polyDist(x, z, poly) {
  if (inPoly(x, z, poly)) return 0;
  let best = Infinity;
  for (let i = 0; i < poly.length; i += 1) {
    const a = poly[i]; const b = poly[(i + 1) % poly.length];
    best = Math.min(best, segDist([x, 0, z], [a[0], 0, a[1]], [b[0], 0, b[1]]));
  }
  return best;
}
export function liveClash({ path, slewDeg, r, tipX, tipY, boomBase, hookY, loadBottom, loadTop, loadRad }) {
  const stops = []; const warns = [];
  if (!path) return { stops, warns };
  const s = (slewDeg * Math.PI) / 180;
  const P = (q, y) => [q * Math.cos(s), y, -q * Math.sin(s)];
  const pts = [];
  const base = boomBase || [0, tipY];
  for (let i = 0; i <= 10; i += 1) pts.push(['boom', P(base[0] + ((tipX - base[0]) * i) / 10, base[1] + ((tipY - base[1]) * i) / 10)]);
  for (let i = 0; i <= 6; i += 1) pts.push(['rope', P(r, tipY + ((hookY - tipY) * i) / 6)]);
  const lc = P(r, (loadBottom + loadTop) / 2);
  const madSet = !!path.mad_m; const mad = path.mad_m || 6.1;      // voltage not entered: keep the 6.1 m (20 ft) used for unknown voltage
  (path.powerlines || []).forEach((pl) => {
    if (!pl.a || !pl.b) return;
    const h = pl.height != null ? pl.height : 8;
    const [ax, az] = planTo3Dp(path, pl.a[0], pl.a[1]); const [bx, bz] = planTo3Dp(path, pl.b[0], pl.b[1]);
    const A = [ax, h, az]; const B = [bx, h, bz];
    let d = Math.max(0, segDist(lc, A, B) - loadRad); let what = 'the load';
    pts.forEach(([k, p]) => { const dd = segDist(p, A, B); if (dd < d) { d = dd; what = k === 'boom' ? 'the boom' : 'the hoist rope'; } });
    const name = `${pl.label || 'power line'}${madSet ? '' : ' (voltage not set)'}`;
    if (d < mad) stops.push(`${what[0].toUpperCase()}${what.slice(1)} is ${d.toFixed(1)} m from ${name}: keep at least ${mad} m. Stop.`);
    else if (d < mad + 2) warns.push(`${what[0].toUpperCase()}${what.slice(1)} within ${d.toFixed(1)} m of ${name} (limit ${mad} m).`);
  });
  const clear = path.clearance_m != null ? path.clearance_m : 1;
  (path.obstacles || []).forEach((ob) => {
    if (ob.x == null || ob.w == null) return;
    const poly = [[ob.x, ob.y], [ob.x + ob.w, ob.y], [ob.x + ob.w, ob.y + ob.h], [ob.x, ob.y + ob.h]].map(([x, y]) => planTo3Dp(path, x, y));
    const name = ob.label || 'obstacle';
    const dxz = Math.max(0, polyDist(lc[0], lc[2], poly) - loadRad);
    if (ob.height == null) {                      // height not set: same rule as the plan check
      if (dxz === 0 && loadBottom - clear <= 0) stops.push(`The load goes through ${name} at ground level: raise it or slew another way. Stop.`);
      else if (dxz === 0) warns.push(`The load is over ${name}: its height is not set, confirm it is below ${(loadBottom - clear).toFixed(1)} m.`);
      return;
    }
    const h = ob.height;
    const dv = loadBottom - h;
    const clearance = dxz === 0 ? dv : (dv < 0 ? dxz : Math.max(dxz, dv));
    if (dxz === 0 && dv < 0) stops.push(`The load hits ${name} (${h} m high): raise it to clear ${name} or slew another way. Stop.`);
    else if (clearance < clear) warns.push(`The load passes ${Math.max(0, clearance).toFixed(1)} m from ${name} (keep at least ${clear} m).`);
    const hp = P(r, 0);
    if (polyDist(hp[0], hp[2], poly) === 0 && hookY < h) stops.push(`The hook is inside ${name} below its top (${h} m). Stop.`);
  });
  (path.others || []).forEach((oc) => {
    if (!oc.radius_m) return;
    const [x, z] = planTo3Dp(path, oc.x, oc.y);
    if (Math.hypot(lc[0] - x, lc[2] - z) < oc.radius_m + loadRad) warns.push(`The load is inside the slew area of ${oc.label || 'another crane'}: agree the sequence by radio.`);
  });
  return { stops: [...new Set(stops)], warns: [...new Set(warns)] };
}

// ---------------------------------------------------------------- tandem: load share live between the two cranes
export function tandemState(tl, sharePct, extraT, onHook) {
  if (!tl) return null;
  const s = Math.max(0, Math.min(100, sharePct)) / 100;
  const load = (onHook ? tl.load_t || 0 : 0) + (extraT || 0);
  const l1 = load * s + (tl.hook1 || 0) + (tl.rigging_t || 0) / 2;
  const l2 = load * (1 - s) + (tl.hook2 || 0) + (tl.rigging_t || 0) / 2;
  const u1 = tl.cap1 ? (100 * l1) / tl.cap1 : null; const u2 = tl.cap2 ? (100 * l2) / tl.cap2 : null;
  const stops = [];
  [[1, u1], [2, u2]].forEach(([n, u]) => {
    if (u == null) return;
    if (u > 100) stops.push(`Crane ${n} at ${Math.round(u)} %: over its rated capacity. Stop.`);
    else if (u > tl.limit_pct) stops.push(`Crane ${n} at ${Math.round(u)} %: in a tandem lift keep each crane at or below ${tl.limit_pct} %. Stop.`);
  });
  return { l1, l2, u1, u2, stops, plan: (tl.share1 || 0.5) * 100, limit: tl.limit_pct || 75 };
}

export function TandemPanel({ ts, share, setShare }) {
  if (!ts) return null;
  const bar = (u) => ({ width: `${Math.min(100, u || 0)}%`, height: 8, borderRadius: 4, background: u > ts.limit ? UST.critical : u > ts.limit - 10 ? UST.serious : UST.good });
  return (
    <div className="l3d-op-part">
      <b>Tandem lift: load share</b>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '6px 0' }}>
        <span style={{ fontSize: 12 }}>Crane 1</span>
        <input type="range" min={0} max={100} value={share} onChange={(e) => setShare(Number(e.target.value))} aria-label="Share of the load on crane 1" style={{ flex: 1 }} />
        <span style={{ fontSize: 12 }}>Crane 2</span>
      </div>
      {[[1, ts.l1, ts.u1], [2, ts.l2, ts.u2]].map(([n, l, u]) => (
        <div key={n} style={{ fontSize: 12, marginBottom: 4 }}>
          Crane {n}: {l.toFixed(2)} t {u != null ? `(${Math.round(u)} %)` : ''}
          <div style={{ background: '#e5e7eb', borderRadius: 4 }}><div style={bar(u)} /></div>
        </div>
      ))}
      <Text type="secondary" style={{ fontSize: 12 }}>Planned share on crane 1: {Math.round(ts.plan)} %. Moving the slider shows what happens when the load is not level or
        one crane takes more (for example when one crane hoists faster).</Text>
    </div>
  );
}

// defect form with the register item and "take out of service"
export function DefectForm2({ onSave, accessories, canTakeOut }) {
  const [v, setV] = React.useState('');
  const [eq, setEq] = React.useState(null);
  const [oos, setOos] = React.useState(false);
  return (
    <Space direction="vertical" style={{ width: 260 }}>
      <Input.TextArea rows={2} maxLength={200} value={v} onChange={(e) => setV(e.target.value)} placeholder="e.g. Cut in the sling cover, tag missing" />
      {(accessories || []).length > 0 && (
        <Select size="small" allowClear placeholder="Register item (optional)" value={eq} onChange={setEq} style={{ width: '100%' }}
          options={accessories.map((a) => ({ value: a.id, label: `${a.tag_no} ${a.name}` }))} />
      )}
      {eq && canTakeOut && <label style={{ fontSize: 12 }}><input type="checkbox" checked={oos} onChange={(e) => setOos(e.target.checked)} /> Take it out of service</label>}
      <Button size="small" type="primary" disabled={!v.trim()} onClick={() => onSave(v.trim(), eq, oos)}>Save</Button>
    </Space>
  );
}
