// Lifting calculators. Every number comes from the server (lift_calc.py) so the tools, the plan and the PDF agree.
import React, { useEffect, useRef, useState } from 'react';
import { Alert, Button, Checkbox, Input, InputNumber, Select } from 'antd';
import { DeleteOutlined, PlusOutlined, CloseCircleFilled, WarningFilled, CheckCircleFilled, InfoCircleFilled } from '@ant-design/icons';
import api from '../../services/api';

// Settings from /lifting/meta with safe defaults (a missing list never breaks the page).
const META_LISTS = ['equipment_types', 'industries', 'materials', 'shapes', 'ground_presets', 'power_lines', 'equipment', 'people', 'file_kinds'];
export function normalizeMeta(m) {
  const src = m && typeof m === 'object' && !Array.isArray(m) ? m : {};
  const out = { ...src, rules: src.rules && typeof src.rules === 'object' ? src.rules : { estimate_contingency: 10 } };
  META_LISTS.forEach((k) => { out[k] = Array.isArray(src[k]) ? src[k] : []; });
  return out;
}

const DIM_LABELS = { l: 'Length (m)', w: 'Width (m)', h: 'Height (m)', d: 'Diameter (m)', od: 'Outside dia. (m)', t: 'Wall (m)', kg_per_m: 'kg per metre', v: 'Volume (m3)' };
const ICON = {
  stop: <CloseCircleFilled className="lp-i-stop" aria-label="Stop" />, warn: <WarningFilled className="lp-i-warn" aria-label="Check" />,
  ok: <CheckCircleFilled className="lp-i-ok" aria-label="OK" />, info: <InfoCircleFilled className="lp-i-info" aria-label="Note" />,
};
const newPart = () => ({ id: Math.random().toString(36).slice(2, 9), name: '', material: 'steel', shape: 'box', dims: {}, qty: 1, x: 0, y: 0 });

// Parts list -> weight and centre of gravity (used in the plan and in the weight tool).
export function WeightParts({ items, meta, onChange, disabled, summary }) {
  const shapes = meta.shapes || [];
  const setPart = (i, patch) => onChange(items.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  const weights = (summary && summary.parts) || [];
  return (
    <div className="lw">
      {items.length > 0 && (
        <div className="lw-table" role="table" aria-label="Load parts">
          {items.map((p, i) => {
            const dims = (shapes.find((s) => s.key === p.shape) || { dims: [] }).dims;
            return (
              <div className="lw-row" role="row" key={p.id || i}>
                <Input className="lw-name" placeholder={`Part ${i + 1}`} value={p.name} disabled={disabled} onChange={(e) => setPart(i, { name: e.target.value })} aria-label="Part name" />
                {p.shape !== 'beam' && (
                  <Select className="lw-mat" value={p.material} disabled={disabled} onChange={(v) => setPart(i, { material: v })} aria-label="Material" showSearch optionFilterProp="label"
                    options={meta.materials.map((m) => ({ value: m.key, label: `${m.label} (${m.density} t/m3)` }))} />
                )}
                <Select className="lw-shape" value={p.shape} disabled={disabled} onChange={(v) => setPart(i, { shape: v, dims: {} })} aria-label="Shape"
                  options={shapes.map((s) => ({ value: s.key, label: s.label }))} />
                {dims.map((k) => (
                  <label key={k} className="lw-dim"><span>{DIM_LABELS[k] || k}</span>
                    <InputNumber min={0} step={k === 't' ? 0.001 : 0.1} value={p.dims?.[k]} disabled={disabled} onChange={(v) => setPart(i, { dims: { ...(p.dims || {}), [k]: v } })} /></label>
                ))}
                <label className="lw-dim"><span>Qty</span><InputNumber min={1} max={9999} value={p.qty || 1} disabled={disabled} onChange={(v) => setPart(i, { qty: v })} /></label>
                <label className="lw-dim"><span>x (m)</span><InputNumber step={0.1} value={p.x} disabled={disabled} onChange={(v) => setPart(i, { x: v })} /></label>
                <label className="lw-dim"><span>y (m)</span><InputNumber step={0.1} value={p.y} disabled={disabled} onChange={(v) => setPart(i, { y: v })} /></label>
                <span className="lw-w">{weights[i] && weights[i].weight_t != null ? `${weights[i].weight_t} t` : '-'}</span>
                {!disabled && <Button size="small" danger icon={<DeleteOutlined />} aria-label="Remove part" onClick={() => onChange(items.filter((_, j) => j !== i))} />}
              </div>
            );
          })}
        </div>
      )}
      <div className="lw-foot">
        {!disabled && <Button size="small" icon={<PlusOutlined />} onClick={() => onChange([...items, newPart()])}>Add a part</Button>}
        {items.length > 0 && summary && (
          <span className="lw-total">Total <b>{summary.net_t != null ? `${summary.net_t} t` : '-'}</b>
            {summary.cog ? <> · centre of gravity x {summary.cog.x} m, y {summary.cog.y} m</> : <> · give every part x and y for the centre of gravity</>}</span>
        )}
      </div>
    </div>
  );
}

function useLiveCalc(body, path = '/lifting/calc') {
  const [res, setRes] = useState(null);
  const t = useRef(null);
  const key = JSON.stringify(body);
  useEffect(() => {
    clearTimeout(t.current);
    t.current = setTimeout(async () => {
      try { const r = await api.post(path, body); setRes(r.data.data); } catch (e) { /* keep last */ }
    }, 350);
    return () => clearTimeout(t.current);
  }, [key]); // eslint-disable-line
  return res;
}

function Checks({ res, keys }) {
  const list = ((res && res.checks) || []).filter((c) => keys.includes(c.key));
  if (!list.length) return <p className="lp-muted">Fill in the numbers to see the result.</p>;
  return <ul className="lp-checks">{list.map((c, i) => <li key={i} className={`lp-c-${c.level}`}>{ICON[c.level]}<span>{c.text}{c.ref && <small>{c.ref}</small>}</span></li>)}</ul>;
}

function N({ label, value, onChange, step, min = 0, max }) {
  return <label className="lp-f"><span>{label}</span><InputNumber value={value} onChange={onChange} step={step} min={min} max={max} style={{ width: '100%' }} /></label>;
}

export function WeightTool({ meta }) {
  const [items, setItems] = useState([newPart()]);
  const res = useLiveCalc({ items }, '/lifting/weight');
  return (
    <div className="lt-card">
      <h2>Load weight and centre of gravity</h2>
      <p className="lp-note">Add each part by material and shape. Dimensions are in metres. For steel sections, choose "Section by kg per metre". Weigh the load, or use the maker's figure, when it matters.</p>
      <WeightParts items={items} meta={meta} onChange={setItems} summary={res} />
    </div>
  );
}

export function RiggingTool() {
  const [v, setV] = useState({ load: 8, config: 'two_leg', angle: 30, wll: 6.3, shackle: null });
  const s = (k) => (x) => setV({ ...v, [k]: x });
  const res = useLiveCalc({ data: { load: { weight_t: v.load, weight_source: 'manufacturer' }, rigging: { config: v.config, angle_deg: v.angle, sling_wll_t: v.wll, shackle_wll_t: v.shackle } } });
  return (
    <div className="lt-card">
      <h2>Slings and rigging</h2>
      <p className="lp-note">Checks the sling assembly with the EN 13414-1 mode factors (uniform load method) and the angle from vertical.</p>
      <div className="lp-row">
        <N label="Load (t)" value={v.load} onChange={s('load')} step={0.1} />
        <label className="lp-f"><span>Arrangement</span><Select value={v.config} onChange={s('config')} options={[
          { value: 'single', label: 'Single leg' }, { value: 'two_leg', label: 'Two-leg' }, { value: 'three_leg', label: 'Three-leg' },
          { value: 'four_leg', label: 'Four-leg' }, { value: 'basket', label: 'Basket hitch' }, { value: 'choke', label: 'Choke hitch' }]} /></label>
        <N label="Angle from vertical (deg)" value={v.angle} onChange={s('angle')} max={90} />
        <N label="WLL of one leg (t)" value={v.wll} onChange={s('wll')} step={0.1} />
        <N label="Shackle WLL (t)" value={v.shackle} onChange={s('shackle')} step={0.1} />
      </div>
      <Checks res={res} keys={['sling', 'sling_angle', 'legs', 'shackle']} />
      {res && res.sling_assembly_t != null && <p>Sling assembly rating: <b>{res.sling_assembly_t} t</b></p>}
    </div>
  );
}

export function GroundTool({ meta }) {
  const [v, setV] = useState({ load: 30, l: 1.5, w: 1.5, allow: 200 });
  const s = (k) => (x) => setV({ ...v, [k]: x });
  const res = useLiveCalc({ data: { ground: { outrigger_load_t: v.load, mat_l_m: v.l, mat_w_m: v.w, allowable_kpa: v.allow, ground_known: 'assessed' } } });
  return (
    <div className="lt-card">
      <h2>Ground bearing pressure under a mat</h2>
      <p className="lp-note">Pressure = outrigger load x 9.81 / mat area. Use the outrigger load from the crane maker's planning software.</p>
      <div className="lp-row">
        <N label="Max outrigger load (t)" value={v.load} onChange={s('load')} step={0.5} />
        <N label="Mat length (m)" value={v.l} onChange={s('l')} step={0.1} />
        <N label="Mat width (m)" value={v.w} onChange={s('w')} step={0.1} />
        <N label="Allowable (kPa)" value={v.allow} onChange={s('allow')} />
        <label className="lp-f"><span>Typical ground (first look)</span><Select allowClear placeholder="Choose" onChange={(k) => { const g = meta.ground_presets.find((x) => x.key === k); if (g && g.kpa) setV({ ...v, allow: g.kpa }); }}
          options={meta.ground_presets.filter((g) => g.kpa).map((g) => ({ value: g.key, label: `${g.label} - ${g.kpa} kPa` }))} /></label>
      </div>
      <Checks res={res} keys={['ground']} />
      {res && res.ground_kpa != null && <p>Pressure under the mat: <b>{res.ground_kpa} kPa</b>. Mat needed for the allowable: <b>{v.allow ? Math.ceil((v.load * 9.81 / v.allow) * 100) / 100 : '-'} m2</b>.</p>}
    </div>
  );
}

export function WindTool() {
  const [v, setV] = useState({ vmax: 14, now: 8, mass: 10, area: 30, cw: 1.2 });
  const s = (k) => (x) => setV({ ...v, [k]: x });
  const res = useLiveCalc({ data: { load: { weight_t: v.mass, weight_source: 'manufacturer' }, wind: { crane_limit_ms: v.vmax, forecast_ms: v.now, sail_area_m2: v.area, drag_coef: v.cw } } });
  return (
    <div className="lt-card">
      <h2>Wind on the load</h2>
      <p className="lp-note">Load charts assume about 1.2 m2 of wind area per tonne (EN 13000). Big, light loads need a lower wind limit: v = v max x sqrt(1.2 x mass / (area x drag coefficient)).</p>
      <div className="lp-row">
        <N label="Max wind from load chart (m/s)" value={v.vmax} onChange={s('vmax')} step={0.5} />
        <N label="Wind now / forecast gust (m/s)" value={v.now} onChange={s('now')} step={0.5} />
        <N label="Load incl. hook and rigging (t)" value={v.mass} onChange={s('mass')} step={0.1} />
        <N label="Area facing the wind (m2)" value={v.area} onChange={s('area')} step={0.5} />
        <N label="Drag coefficient" value={v.cw} onChange={s('cw')} step={0.1} />
      </div>
      <Checks res={res} keys={['sail', 'wind']} />
      {res && res.wind_limit_ms != null && <p>Wind limit for this load: <b>{res.wind_limit_ms} m/s</b> ({Math.round(res.wind_limit_ms * 3.6)} km/h).</p>}
    </div>
  );
}

export function PowerTool({ meta }) {
  const [v, setV] = useState({ kv: 33, clearance: 5 });
  const s = (k) => (x) => setV({ ...v, [k]: x });
  const res = useLiveCalc({ data: { site: { power_line: true, voltage_kv: v.kv, clearance_m: v.clearance } } });
  return (
    <div className="lt-card">
      <h2>Overhead power lines</h2>
      <p className="lp-note">Minimum clearance between any part of the crane, load or rigging and the line (OSHA 29 CFR 1926.1408 Table A). Your local rules or the line owner may ask for more.</p>
      <div className="lp-row">
        <N label="Line voltage (kV)" value={v.kv} onChange={s('kv')} />
        <N label="Closest approach (m)" value={v.clearance} onChange={s('clearance')} step={0.5} />
      </div>
      <Checks res={res} keys={['power']} />
      <table className="lt-table">
        <thead><tr><th>Voltage up to</th><th>Minimum distance</th></tr></thead>
        <tbody>{(meta.power_lines || []).map((r) => <tr key={r.up_to_kv}><td>{r.up_to_kv} kV</td><td>{r.min_m} m</td></tr>)}
          <tr><td>Over 1000 kV</td><td>Set by the utility or a registered engineer</td></tr></tbody>
      </table>
    </div>
  );
}

export function CapacityTool() {
  const [v, setV] = useState({ load: 8, hook: 0.5, rig: 0.3, cap: 14, method: 'single', estimated: false });
  const s = (k) => (x) => setV({ ...v, [k]: x });
  const res = useLiveCalc({ lift_method: v.method, data: { load: { weight_t: v.load, weight_source: v.estimated ? 'estimated' : 'manufacturer' }, rigging: { hook_block_t: v.hook, rigging_t: v.rig }, crane: { chart_capacity_t: v.cap, radius_m: 10 } } });
  return (
    <div className="lt-card">
      <h2>Capacity check</h2>
      <p className="lp-note">Total lifted = load (+10 % if estimated) + hook block + rigging, compared with the load chart capacity at the radius. People lifts: at most 50 %.</p>
      <div className="lp-row">
        <N label="Load (t)" value={v.load} onChange={s('load')} step={0.1} />
        <N label="Hook block (t)" value={v.hook} onChange={s('hook')} step={0.05} />
        <N label="Rigging (t)" value={v.rig} onChange={s('rig')} step={0.05} />
        <N label="Rated capacity at radius (t)" value={v.cap} onChange={s('cap')} step={0.1} />
        <label className="lp-f"><span>Method</span><Select value={v.method} onChange={s('method')} options={[{ value: 'single', label: 'Normal lift' }, { value: 'personnel', label: 'Lifting people' }]} /></label>
        <label className="lp-f lp-check"><Checkbox checked={v.estimated} onChange={(e) => s('estimated')(e.target.checked)}>Weight is estimated</Checkbox></label>
      </div>
      <Checks res={res} keys={['util', 'contingency']} />
      {res && res.gross_t != null && <Alert type={res.utilization_pct > 100 ? 'error' : res.utilization_pct > 75 ? 'warning' : 'success'} showIcon
        message={`Total ${res.gross_t} t = ${res.utilization_pct ?? '-'} % of capacity`} />}
    </div>
  );
}
