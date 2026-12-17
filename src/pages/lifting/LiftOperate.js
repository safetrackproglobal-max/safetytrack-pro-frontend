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
export function liveState({ live, chart, planCap, radius, slew, loadT, hookT, riggingT, onHook, extras, parts, slingCount }) {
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
  const clash = stops.length ? 'stop' : st === 'serious' || st === 'warning' ? 'warn' : null;
  return { gross, cap, zone, util, st, txt, stops, clash, rigOk, fullRig, extraT };
}

export function OperatePanel({ ls, radius, mh, slew, extras, setExtras, onHook, setOnHook, sel, parts, setPart, live, unsupported }) {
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
          <Space wrap><b>{partLabel(sel)}</b><Tag color={STATE[ps.removed ? 'ok' : ps.status][0]}>{ps.removed ? 'Taken off' : STATE[ps.status][1]}</Tag></Space>
          <ul style={{ margin: '4px 0 6px 18px', padding: 0 }}>{selInfo.checks.map((c) => <li key={c} style={{ fontSize: 12 }}>{c}</li>)}</ul>
          {ps.note && <div><Text type="secondary" style={{ fontSize: 12 }}>Defect: {ps.note}</Text></div>}
          <Space wrap>
            <Button size="small" icon={<CheckCircleFilled />} onClick={() => setPart(sk, { status: 'checked', note: null })}>Checked OK</Button>
            <Popover trigger="click" title="What is wrong?" content={<DefectForm onSave={(note) => setPart(sk, { status: 'defect', note })} />}>
              <Button size="small" danger icon={<WarningFilled />}>Mark defect</Button>
            </Popover>
            {ps.status === 'defect' && <Button size="small" icon={<ToolOutlined />} onClick={() => setPart(sk, { status: 'fixed' })}>Fixed / replaced</Button>}
            {sel.kind !== 'hook' && sel.kind !== 'load' && (ps.removed
              ? <Button size="small" onClick={() => setPart(sk, { removed: false })}>Put it back</Button>
              : <Button size="small" icon={<DeleteOutlined />} onClick={() => setPart(sk, { removed: true })}>Take it off</Button>)}
          </Space>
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
