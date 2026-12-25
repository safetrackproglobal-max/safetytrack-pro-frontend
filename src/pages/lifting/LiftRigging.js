// Rigging and multi-pick tools (2026-12-25, from the market check): off-centre slings, spreader / lifting beam,
// pick schedule (many picks with one crane set-up) and tailing / upending with two cranes. Maths in lift_rigging.py.
import React, { useEffect, useRef, useState } from 'react';
import { Alert, Button, Input, InputNumber, Select, Space, Table, Tag, Segmented } from 'antd';
import { CheckCircleFilled, WarningFilled, CloseCircleFilled, InfoCircleFilled } from '@ant-design/icons';
import api from '../../services/api';

const LV = {
  ok: [<CheckCircleFilled key="i" style={{ color: '#16a34a' }} />, 'OK'],
  warn: [<WarningFilled key="i" style={{ color: '#d97706' }} />, 'Check'],
  stop: [<CloseCircleFilled key="i" style={{ color: '#dc2626' }} />, 'Stop'],
  info: [<InfoCircleFilled key="i" style={{ color: '#2563eb' }} />, 'Note'],
};
const C_MAIN = '#257de0';   // categorical slot 1 (validated default palette)
const C_TAIL = '#f47230';   // categorical slot 2

function useCalc(path, body, ready = true) {
  const [res, setRes] = useState(null);
  const [err, setErr] = useState('');
  const t = useRef(null);
  const key = JSON.stringify(body);
  useEffect(() => {
    clearTimeout(t.current);
    if (!ready) return undefined;
    t.current = setTimeout(async () => {
      try { const r = await api.post(path, body); setRes(r.data.data); setErr(''); } catch (e) { setErr(e.response?.data?.error || 'Could not calculate.'); }
    }, 350);
    return () => clearTimeout(t.current);
  }, [key, ready]); // eslint-disable-line
  return [res, err];
}

function Checks({ list }) {
  if (!list || !list.length) return null;
  return (
    <ul className="lp-checks">
      {list.map((c, i) => <li key={i} className={`lp-c-${c.level}`}>{LV[c.level] ? LV[c.level][0] : null}<span><b style={{ marginRight: 6 }}>{LV[c.level] ? LV[c.level][1] : ''}</b>{c.text}</span></li>)}
    </ul>
  );
}

function Num({ label, value, onChange, step = 0.1, min, max, unit }) {
  return (
    <label className="lp-f"><span>{label}</span>
      <InputNumber value={value} onChange={onChange} step={step} min={min} max={max} addonAfter={unit} style={{ width: '100%' }} aria-label={label} />
    </label>
  );
}

// plan view of the lift points, CoG and hook, with each leg's load
function RigPlan({ points, cog, legs }) {
  const all = [...points, cog];
  const xs = all.map((p) => Number(p.x) || 0); const ys = all.map((p) => Number(p.y) || 0);
  const minX = Math.min(...xs); const maxX = Math.max(...xs); const minY = Math.min(...ys); const maxY = Math.max(...ys);
  const span = Math.max(maxX - minX, maxY - minY, 0.5);
  const W = 320; const pad = 40; const k = (W - 2 * pad) / span;
  const X = (x) => pad + ((Number(x) || 0) - minX) * k + ((span - (maxX - minX)) * k) / 2;
  const Y = (y) => W - pad - ((Number(y) || 0) - minY) * k - ((span - (maxY - minY)) * k) / 2;
  return (
    <svg viewBox={`0 0 ${W} ${W}`} width="100%" style={{ maxWidth: 340, background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8 }} role="img" aria-label="Plan of the lift points and centre of gravity">
      {points.map((p, i) => <line key={`l${i}`} x1={X(p.x)} y1={Y(p.y)} x2={X(cog.x)} y2={Y(cog.y)} stroke="#9ca3af" strokeWidth="2" strokeDasharray="4 3" />)}
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={X(p.x)} cy={Y(p.y)} r="6" fill="#374151" />
          <text x={X(p.x)} y={Y(p.y) - 10} fontSize="11" textAnchor="middle" fill="#191919">{(legs && legs[i] && legs[i].label) || `Leg ${i + 1}`}</text>
          {legs && legs[i] && <text x={X(p.x)} y={Y(p.y) + 18} fontSize="11" textAnchor="middle" fill="#666">{legs[i].tension_t} t</text>}
        </g>
      ))}
      <g><circle cx={X(cog.x)} cy={Y(cog.y)} r="7" fill="#fff" stroke="#191919" strokeWidth="2" /><path d={`M${X(cog.x) - 7} ${Y(cog.y)}h14M${X(cog.x)} ${Y(cog.y) - 7}v14`} stroke="#191919" strokeWidth="1.5" />
        <text x={X(cog.x) + 10} y={Y(cog.y) - 8} fontSize="11" fill="#191919">CoG / hook above</text></g>
    </svg>
  );
}

const PT0 = [{ label: 'A', x: 0, y: 0, z: 0 }, { label: 'B', x: 4, y: 0, z: 0 }, { label: 'C', x: 4, y: 2, z: 0 }, { label: 'D', x: 0, y: 2, z: 0 }];

export function OffCentreTool() {
  const [n, setN] = useState(4);
  const [pts, setPts] = useState(PT0);
  const [cog, setCog] = useState({ x: 1.6, y: 0.9, z: 0.5 });
  const [v, setV] = useState({ load: 12, hook: 3, wll: 8 });
  const used = pts.slice(0, n);
  const [res, err] = useCalc('/lifting/rigging/offcentre', { points: used, cog, load_t: v.load, hook_height_m: v.hook, wll_leg_t: v.wll });
  const setPt = (i, k, val) => setPts(pts.map((p, j) => (j === i ? { ...p, [k]: val } : p)));
  return (
    <div className="lt-card">
      <h2>Off-centre load: sling leg loads and lengths</h2>
      <p className="lp-note">When the centre of gravity is not in the middle, the legs share the load unequally and need different lengths to hang the load level. The hook hangs straight above the CoG. Four-leg slings are rated as if any three (or two diagonal) legs carry the load.</p>
      <Space wrap style={{ marginBottom: 8 }}>
        <Segmented value={n} onChange={setN} options={[{ value: 2, label: '2 legs' }, { value: 3, label: '3 legs' }, { value: 4, label: '4 legs' }]} />
      </Space>
      <div className="lp-row">
        <Num label="Load" unit="t" value={v.load} onChange={(x) => setV({ ...v, load: x })} />
        <Num label="Hook above the highest lift point" unit="m" value={v.hook} onChange={(x) => setV({ ...v, hook: x })} />
        <Num label="WLL of one leg" unit="t" value={v.wll} onChange={(x) => setV({ ...v, wll: x })} />
      </div>
      <Table size="small" pagination={false} rowKey={(_, i) => i} dataSource={used} style={{ marginBottom: 8 }}
        columns={[
          { title: 'Lift point', key: 'l', render: (_, p, i) => <Input size="small" style={{ width: 80 }} value={p.label} onChange={(e) => setPt(i, 'label', e.target.value)} aria-label={`Point ${i + 1} name`} /> },
          ...['x', 'y', 'z'].map((k) => ({ title: `${k.toUpperCase()} (m)`, key: k, render: (_, p, i) => <InputNumber size="small" step={0.1} value={p[k]} onChange={(x) => setPt(i, k, x)} aria-label={`Point ${i + 1} ${k}`} /> })),
          { title: 'Sling length', key: 'len', render: (_, p, i) => (res && res.legs && res.legs[i] ? `${res.legs[i].length_m} m` : '-') },
          { title: 'Angle', key: 'a', render: (_, p, i) => (res && res.legs && res.legs[i] ? `${res.legs[i].angle_deg}°` : '-') },
          { title: 'Leg load', key: 't', render: (_, p, i) => (res && res.legs && res.legs[i] ? <b>{res.legs[i].tension_t} t</b> : '-') },
          { title: '% WLL', key: 'w', render: (_, p, i) => { const q = res && res.legs && res.legs[i] && res.legs[i].pct_wll; return q == null ? '-' : <Tag color={q > 100 ? 'red' : q > 90 ? 'orange' : 'green'}>{q}%</Tag>; } }]} />
      <div className="lp-row">
        <Num label="CoG X" unit="m" value={cog.x} onChange={(x) => setCog({ ...cog, x })} />
        <Num label="CoG Y" unit="m" value={cog.y} onChange={(x) => setCog({ ...cog, y: x })} />
        <Num label="CoG Z (height)" unit="m" value={cog.z} onChange={(x) => setCog({ ...cog, z: x })} />
      </div>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        <RigPlan points={used} cog={cog} legs={res && res.legs} />
        <div style={{ flex: 1, minWidth: 260 }}>
          {err && <Alert type="error" showIcon message={err} />}
          {res && <Checks list={res.checks} />}
          {res && res.method && <p className="lp-muted">Method: {res.method}.</p>}
        </div>
      </div>
    </div>
  );
}

export function SpreaderTool() {
  const [v, setV] = useState({ kind: 'spreader', load: 10, beam: 4, a: 1.6, angle: 30, bw: 12, tw: 8 });
  const s = (k) => (x) => setV({ ...v, [k]: x });
  const [res, err] = useCalc('/lifting/rigging/spreader', { kind: v.kind, load_t: v.load, beam_m: v.beam, cog_from_end1_m: v.a, top_angle_deg: v.angle, beam_wll_t: v.bw, top_wll_t: v.tw });
  return (
    <div className="lt-card">
      <h2>Spreader or lifting beam</h2>
      <p className="lp-note">End loads by the lever rule. Spreader beam: two top slings meet above the CoG; the beam is in compression. Lifting beam: one top lug above the CoG; the beam bends.</p>
      <Segmented value={v.kind} onChange={s('kind')} options={[{ value: 'spreader', label: 'Spreader beam' }, { value: 'lifting', label: 'Lifting beam' }]} style={{ marginBottom: 8 }} />
      <div className="lp-row">
        <Num label="Load" unit="t" value={v.load} onChange={s('load')} />
        <Num label="Beam length (between drops)" unit="m" value={v.beam} onChange={s('beam')} />
        <Num label="CoG from end 1" unit="m" value={v.a} onChange={s('a')} />
        {v.kind === 'spreader' && <Num label="Top sling angle (steeper side)" unit="°" step={1} value={v.angle} onChange={s('angle')} />}
        <Num label="Beam WLL" unit="t" value={v.bw} onChange={s('bw')} />
        {v.kind === 'spreader' && <Num label="Top sling WLL" unit="t" value={v.tw} onChange={s('tw')} />}
      </div>
      {err && <Alert type="error" showIcon message={err} />}
      {res && res.end1_t != null && (
        <Table size="small" pagination={false} rowKey="k" style={{ marginBottom: 8 }}
          dataSource={[
            { k: 'End 1 load', v: `${res.end1_t} t` }, { k: 'End 2 load', v: `${res.end2_t} t` },
            ...(v.kind === 'spreader' ? [
              { k: 'Top sling 1', v: `${res.top1_t} t at ${res.top1_angle_deg}°, ${res.top1_len_m} m` },
              { k: 'Top sling 2', v: `${res.top2_t} t at ${res.top2_angle_deg}°, ${res.top2_len_m} m` },
              { k: 'Hook above the beam', v: `${res.hook_above_beam_m} m` },
              { k: 'Beam compression', v: `${res.compression_t} t (${res.compression_kn} kN)` }] : [
              { k: 'Top lug from end 1', v: `${res.lug_from_end1_m} m` }, { k: 'Largest bending moment', v: `${res.bending_kn_m} kNm` }])]}
          columns={[{ title: 'Result', dataIndex: 'k' }, { title: '', dataIndex: 'v' }]} />
      )}
      {res && <Checks list={res.checks} />}
    </div>
  );
}

const PICKS0 = [
  { label: 'Column C1', weight_t: 3.2, radius_m: 12, set_radius_m: 14 },
  { label: 'Beam B1', weight_t: 2.1, radius_m: 12, set_radius_m: 22 },
  { label: 'Precast panel P1', weight_t: 6.5, radius_m: 10, set_radius_m: 16, estimated: true },
];

function parsePaste(text) {
  return text.split(/\r?\n/).map((l) => l.split(/\t|;|,(?=\s*\d)/).map((x) => x.trim())).filter((c) => c.length >= 3 && c[0])
    .filter((c) => !/^(label|name|item|pick)$/i.test(c[0]))
    .map((c) => ({ label: c[0], weight_t: Number(String(c[1]).replace(',', '.')) || null, radius_m: Number(String(c[2]).replace(',', '.')) || null, set_radius_m: c[3] ? Number(String(c[3]).replace(',', '.')) || null : null }));
}

// value / onChange: the picks (saved in the plan when used there). crane: {model_id, model_config, boom_m} of the plan, optional.
export function PickSchedule({ value, onChange, crane, disabled, hookBlock, rigging }) {
  const picks = value || [];
  const [cranes, setCranes] = useState([]);
  const [sel, setSel] = useState({ model_id: crane?.model_id || null, config_id: crane?.model_config || null, boom_m: crane?.boom_m || null });
  const [chart, setChart] = useState('');
  const [hb, setHb] = useState(hookBlock ?? 0.5);
  const [rg, setRg] = useState(rigging ?? 0.3);
  const [paste, setPaste] = useState('');
  useEffect(() => { api.get('/lifting/cranes').then((r) => setCranes(r.data.data || [])).catch(() => {}); }, []);
  const m = cranes.find((c) => c.id === sel.model_id);
  const cfg = m && (m.configs.find((c) => c.id === sel.config_id) || (m.configs.length === 1 ? m.configs[0] : null));
  const chartRows = chart.split(/\r?\n/).map((l) => l.split(/[\t;, ]+/).map(Number)).filter((r) => r.length >= 2 && r[0] > 0 && r[1] > 0).map((r) => ({ radius_m: r[0], capacity_t: r[1] }));
  const body = { picks, hook_block_t: hb, rigging_t: rg, ...(m ? { model_id: m.id, config_id: cfg && cfg.id, boom_m: sel.boom_m } : { chart: chartRows }) };
  const ready = picks.length > 0 && (m ? !!(cfg && sel.boom_m) : chartRows.length > 0);
  const [res, err] = useCalc('/lifting/pick-schedule', body, ready);
  const setPick = (i, k, x) => onChange(picks.map((p, j) => (j === i ? { ...p, [k]: x } : p)));
  const out = ready ? res : null;
  return (
    <div>
      <div className="lp-row">
        <label className="lp-f"><span>Crane from your library</span>
          <Select allowClear placeholder="Or type the chart below" value={sel.model_id || undefined} onChange={(id) => setSel({ model_id: id || null, config_id: null, boom_m: null })} aria-label="Crane for the picks"
            options={cranes.map((c) => ({ value: c.id, label: `${c.label}${c.example ? ' (example)' : ''}` }))} /></label>
        {m && <label className="lp-f"><span>Configuration</span><Select value={cfg ? cfg.id : undefined} onChange={(id) => setSel({ ...sel, config_id: id, boom_m: null })} options={m.configs.map((c) => ({ value: c.id, label: c.label || c.id }))} /></label>}
        {cfg && <label className="lp-f"><span>Boom length</span><Select value={sel.boom_m || undefined} onChange={(b) => setSel({ ...sel, boom_m: b })} aria-label="Boom length" options={(cfg.boom_lengths || []).map((b) => ({ value: b, label: `${b} m` }))} /></label>}
        <Num label="Hook block" unit="t" step={0.05} value={hb} onChange={setHb} />
        <Num label="Rigging (each pick)" unit="t" step={0.05} value={rg} onChange={setRg} />
      </div>
      {!m && (
        <label className="lp-f" style={{ maxWidth: 420 }}><span>Chart for this set-up: one line per radius, &quot;radius capacity&quot; (m, t)</span>
          <Input.TextArea rows={3} value={chart} onChange={(e) => setChart(e.target.value)} placeholder={'10 20\n15 12\n20 8'} aria-label="Typed chart" /></label>
      )}
      <Table size="small" pagination={false} rowKey={(_, i) => i} dataSource={picks} style={{ margin: '8px 0' }} scroll={{ x: true }}
        columns={[
          { title: '#', key: 'n', render: (_, p, i) => i + 1, width: 40 },
          { title: 'Pick', key: 'l', render: (_, p, i) => <Input size="small" disabled={disabled} value={p.label} onChange={(e) => setPick(i, 'label', e.target.value)} style={{ minWidth: 140 }} /> },
          { title: 'Weight (t)', key: 'w', render: (_, p, i) => <InputNumber size="small" disabled={disabled} min={0} step={0.1} value={p.weight_t} onChange={(x) => setPick(i, 'weight_t', x)} /> },
          { title: 'Pick radius (m)', key: 'r', render: (_, p, i) => <InputNumber size="small" disabled={disabled} min={0} step={0.5} value={p.radius_m} onChange={(x) => setPick(i, 'radius_m', x)} /> },
          { title: 'Set radius (m)', key: 's', render: (_, p, i) => <InputNumber size="small" disabled={disabled} min={0} step={0.5} value={p.set_radius_m} onChange={(x) => setPick(i, 'set_radius_m', x)} /> },
          { title: 'Estimated', key: 'e', render: (_, p, i) => <input type="checkbox" disabled={disabled} checked={!!p.estimated} onChange={(e) => setPick(i, 'estimated', e.target.checked)} aria-label={`Pick ${i + 1} weight estimated`} /> },
          { title: 'Capacity', key: 'c', render: (_, p, i) => { const r = out && out.rows[i]; return r ? (r.capacity_t != null ? `${r.capacity_t} t @ ${r.radius_m} m` : '-') : '-'; } },
          { title: 'Used', key: 'u', render: (_, p, i) => { const r = out && out.rows[i]; if (!r) return '-'; if (r.status === 'missing') return <Tag>needs numbers</Tag>; if (r.util_pct == null) return <Tag color="red">{LV.stop[1]}: {r.note}</Tag>; return <Tag color={r.status === 'stop' ? 'red' : r.status === 'warn' ? 'orange' : 'green'}>{LV[r.status][1]} · {r.util_pct}%</Tag>; } },
          { title: '', key: 'x', render: (_, p, i) => <Button size="small" type="text" danger disabled={disabled} onClick={() => onChange(picks.filter((_, j) => j !== i))} aria-label={`Remove pick ${i + 1}`}>×</Button> }]} />
      <Space wrap>
        <Button size="small" disabled={disabled || picks.length >= 200} onClick={() => onChange([...picks, { label: `Pick ${picks.length + 1}`, weight_t: null, radius_m: null, set_radius_m: null }])}>Add a pick</Button>
        <Input.TextArea rows={1} style={{ width: 340 }} disabled={disabled} value={paste} onChange={(e) => setPaste(e.target.value)} placeholder="Paste rows from a spreadsheet: name, weight t, pick radius m, set radius m" aria-label="Paste picks" />
        <Button size="small" disabled={disabled || !paste.trim()} onClick={() => { const add = parsePaste(paste); if (add.length) { onChange([...picks, ...add].slice(0, 200)); setPaste(''); } }}>Add pasted rows</Button>
      </Space>
      {err && ready && <Alert style={{ marginTop: 8 }} type="error" showIcon message={err} />}
      {out && (
        <Alert style={{ marginTop: 10 }} showIcon type={out.summary.stop ? 'error' : out.summary.warn ? 'warning' : 'success'}
          message={`${out.summary.picks} picks · ${out.summary.stop} stop · ${out.summary.warn} check${out.summary.max_util_pct != null ? ` · highest ${out.summary.max_util_pct}% (${out.summary.governing})` : ''}`}
          description={<span>{out.source && out.source.crane}{out.source && out.source.boom_m ? `, ${out.source.config}, boom ${out.source.boom_m} m` : ''}{out.source && out.source.example ? ' - EXAMPLE chart, made up' : ''}. {out.note}</span>} />
      )}
    </div>
  );
}

export function PickScheduleTool() {
  const [picks, setPicks] = useState(PICKS0);
  return (
    <div className="lt-card">
      <h2>Pick schedule</h2>
      <p className="lp-note">Several picks with one crane set-up, for example steel or precast erection. Each pick is checked at the larger of its pick and set-down radius. Save it in a lift plan to keep it.</p>
      <PickSchedule value={picks} onChange={setPicks} />
    </div>
  );
}

// tailing: share of the weight on each crane against the angle (two series, one axis in tonnes)
function ShareChart({ rows }) {
  const [hov, setHov] = useState(null);
  const W = 560; const H = 240; const L = 48; const R = 70; const T = 14; const B = 34;
  const max = Math.max(1, ...rows.map((r) => Math.max(r.main_t, r.tail_t)));
  const X = (a) => L + (a / 90) * (W - L - R);
  const Y = (t) => T + (1 - t / max) * (H - T - B);
  const line = (k) => rows.map((r, i) => `${i ? 'L' : 'M'}${X(r.angle_deg).toFixed(1)} ${Y(r[k]).toFixed(1)}`).join(' ');
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(max * f * 10) / 10);
  const last = rows[rows.length - 1];
  const move = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    const a = ((e.clientX - box.left) / box.width * W - L) / (W - L - R) * 90;
    let best = rows[0];
    rows.forEach((r) => { if (Math.abs(r.angle_deg - a) < Math.abs(best.angle_deg - a)) best = r; });
    setHov(best);
  };
  return (
    <div style={{ position: 'relative', maxWidth: W }}>
      <div style={{ display: 'flex', gap: 16, fontSize: 12, color: '#191919', marginBottom: 4 }} aria-hidden="true">
        <span><span style={{ display: 'inline-block', width: 14, height: 2, background: C_MAIN, verticalAlign: 'middle', marginRight: 6 }} />Main crane</span>
        <span><span style={{ display: 'inline-block', width: 14, height: 2, background: C_TAIL, verticalAlign: 'middle', marginRight: 6 }} />Tail crane</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Load on the main and tail crane against the angle of the item" onMouseMove={move} onMouseLeave={() => setHov(null)} style={{ background: '#fff' }}>
        {ticks.map((t) => <g key={t}><line x1={L} x2={W - R} y1={Y(t)} y2={Y(t)} stroke="#eeeeee" /><text x={L - 6} y={Y(t) + 4} fontSize="11" textAnchor="end" fill="#666">{t}</text></g>)}
        {[0, 15, 30, 45, 60, 75, 90].map((a) => <text key={a} x={X(a)} y={H - B + 16} fontSize="11" textAnchor="middle" fill="#666">{a}°</text>)}
        <text x={L - 34} y={T + 2} fontSize="11" fill="#666">t</text>
        <text x={(L + W - R) / 2} y={H - 4} fontSize="11" textAnchor="middle" fill="#666">angle of the item (0° lying, 90° standing)</text>
        <path d={line('main_t')} fill="none" stroke={C_MAIN} strokeWidth="2" strokeLinejoin="round" />
        <path d={line('tail_t')} fill="none" stroke={C_TAIL} strokeWidth="2" strokeLinejoin="round" />
        <text x={X(90) + 6} y={Y(last.main_t) + 4} fontSize="11" fill="#191919">Main</text>
        <text x={X(90) + 6} y={Y(last.tail_t) + 4} fontSize="11" fill="#191919">Tail</text>
        {hov && <g>
          <line x1={X(hov.angle_deg)} x2={X(hov.angle_deg)} y1={T} y2={H - B} stroke="#999" strokeWidth="1" />
          <circle cx={X(hov.angle_deg)} cy={Y(hov.main_t)} r="4" fill={C_MAIN} stroke="#fff" strokeWidth="2" />
          <circle cx={X(hov.angle_deg)} cy={Y(hov.tail_t)} r="4" fill={C_TAIL} stroke="#fff" strokeWidth="2" />
        </g>}
      </svg>
      {hov && (
        <div style={{ position: 'absolute', top: 24, left: `${Math.min(70, (X(hov.angle_deg) / W) * 100)}%`, background: '#fff', border: '1px solid #e5e7eb', borderRadius: 6, padding: '6px 8px', fontSize: 12, pointerEvents: 'none', boxShadow: '0 2px 8px rgba(0,0,0,.08)' }}>
          <b>{hov.angle_deg}°</b><br />Main crane {hov.main_t} t ({hov.main_pct}%)<br />Tail crane {hov.tail_t} t ({hov.tail_pct}%)
        </div>
      )}
    </div>
  );
}

export function TailingTool() {
  const [v, setV] = useState({ w: 80, len: 24, cs: 11, cr: 0, ms: 22, mr: 0, ts: 0, tr: 1.5, mc: 140, tc: 90, mrg: 3, trg: 1.5 });
  const s = (k) => (x) => setV({ ...v, [k]: x });
  const [res, err] = useCalc('/lifting/tailing', { weight_t: v.w, length_m: v.len, cog_s_m: v.cs, cog_r_m: v.cr, main_s_m: v.ms, main_r_m: v.mr, tail_s_m: v.ts, tail_r_m: v.tr,
    main_cap_t: v.mc, tail_cap_t: v.tc, main_rig_t: v.mrg, tail_rig_t: v.trg, step_deg: 5 });
  const [showTable, setShowTable] = useState(false);
  return (
    <div className="lt-card">
      <h2>Tailing / upending with two cranes</h2>
      <p className="lp-note">A vessel, column or tower turned from lying to standing: the main crane hoists at the top lug and the tail crane holds the base. Distances along the item are from the base; offsets are at right angles to it, positive on the side facing up when lying. Hook lines vertical.</p>
      <div className="lp-row">
        <Num label="Weight" unit="t" value={v.w} onChange={s('w')} />
        <Num label="Length" unit="m" value={v.len} onChange={s('len')} />
        <Num label="CoG from base" unit="m" value={v.cs} onChange={s('cs')} />
        <Num label="CoG offset" unit="m" value={v.cr} onChange={s('cr')} min={-20} />
      </div>
      <div className="lp-row">
        <Num label="Main lug from base" unit="m" value={v.ms} onChange={s('ms')} />
        <Num label="Main lug offset" unit="m" value={v.mr} onChange={s('mr')} min={-20} />
        <Num label="Main crane capacity at radius" unit="t" value={v.mc} onChange={s('mc')} />
        <Num label="Main hook block + rigging" unit="t" value={v.mrg} onChange={s('mrg')} />
      </div>
      <div className="lp-row">
        <Num label="Tail lug from base" unit="m" value={v.ts} onChange={s('ts')} />
        <Num label="Tail lug offset" unit="m" value={v.tr} onChange={s('tr')} min={-20} />
        <Num label="Tail crane capacity at radius" unit="t" value={v.tc} onChange={s('tc')} />
        <Num label="Tail hook block + rigging" unit="t" value={v.trg} onChange={s('trg')} />
      </div>
      {err && <Alert type="error" showIcon message={err} />}
      {res && res.rows && res.rows.length > 0 && <ShareChart rows={res.rows} />}
      {res && <Checks list={res.checks} />}
      {res && res.rows && res.rows.length > 0 && (
        <>
          <Button size="small" onClick={() => setShowTable(!showTable)}>{showTable ? 'Hide the table' : 'Show as a table'}</Button>
          {showTable && <Table size="small" style={{ marginTop: 8 }} pagination={false} rowKey="angle_deg" dataSource={res.rows}
            columns={[{ title: 'Angle', key: 'a', render: (_, r) => `${r.angle_deg}°` }, { title: 'Main crane (t)', dataIndex: 'main_t' }, { title: 'Main %', dataIndex: 'main_pct' },
              { title: 'Tail crane (t)', dataIndex: 'tail_t' }, { title: 'Tail %', dataIndex: 'tail_pct' }]} />}
        </>
      )}
    </div>
  );
}
