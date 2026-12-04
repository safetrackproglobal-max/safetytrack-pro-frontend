// Quick start: five questions -> a lift plan from the closest template, with a drawing and draft permits.
import React, { useEffect, useState } from 'react';
import { Alert, Button, Checkbox, Input, InputNumber, Modal, Select, Slider, Steps, Switch } from 'antd';
import { ThunderboltOutlined } from '@ant-design/icons';
import api from '../../services/api';
import { errData } from './errors';

const HZ = [['power_line', 'Overhead power line nearby'], ['public_area', 'Public or road next to the lift'], ['over_people', 'Load passes over occupied areas'],
  ['over_live_plant', 'Over live plant / process equipment'], ['over_water', 'Over water or from a vessel'], ['night', 'At night or in poor light'],
  ['blind_lift', 'Operator cannot see the load (blind lift)']];
const SOURCES = [{ value: 'manufacturer', label: "Maker's data / nameplate" }, { value: 'drawing', label: 'Drawing' }, { value: 'weighed', label: 'Weighed' },
  { value: 'calculated', label: 'Calculated' }, { value: 'estimated', label: 'Estimated (10 % added)' }];

export default function QuickStart({ open, meta, onClose, onCreated }) {
  const [step, setStep] = useState(0);
  const [a, setA] = useState({});
  const [cranes, setCranes] = useState([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  useEffect(() => {
    if (!open) return;
    setStep(0); setErr(null);
    setA({ weight_source: 'manufacturer', equipment_type: 'mobile_crane', slew_deg: 90, hazards: {}, ai_method: false });
    api.get('/lifting/cranes').then((r) => setCranes(r.data.data || [])).catch(() => setCranes([]));
  }, [open]);
  const set = (k, v) => setA((o) => ({ ...o, [k]: v }));
  const crane = cranes.find((c) => c.id === a.model_id);
  const noRadius = ['forklift', 'hoist', 'jacking', 'vacuum'].includes(a.equipment_type);
  const ready = [Boolean(a.what && a.weight_t), Boolean(a.equipment_type), noRadius || Boolean(a.pick_radius_m), true, true];
  const create = async () => {
    setBusy(true); setErr(null);
    try { const r = await api.post('/lifting/quick', a); onCreated(r.data.data); } catch (e) {
      setErr({ msg: errData(e).error || 'Could not create the plan', list: errData(e).problems || [] });
    } finally { setBusy(false); }
  };
  const steps = [
    { title: 'What', body: (
      <>
        <label className="lp-f"><span>1. What are you lifting?</span><Input autoFocus value={a.what} maxLength={200} placeholder="e.g. Air handling unit onto the roof" onChange={(e) => set('what', e.target.value)} /></label>
        <div className="lp-row">
          <label className="lp-f"><span>How heavy?</span><InputNumber value={a.weight_t} min={0} step={0.1} addonAfter="t" onChange={(v) => set('weight_t', v)} /></label>
          <label className="lp-f"><span>Where the weight comes from</span><Select value={a.weight_source} options={SOURCES} onChange={(v) => set('weight_source', v)} /></label>
        </div>
      </>
    ) },
    { title: 'Machine', body: (
      <>
        <label className="lp-f"><span>2. Which machine?</span>
          <Select value={a.equipment_type} showSearch optionFilterProp="label" onChange={(v) => set('equipment_type', v)}
            options={Object.entries((meta?.equipment_types || []).reduce((g, t) => ({ ...g, [t.group]: [...(g[t.group] || []), t] }), {}))
              .map(([grp, list]) => ({ label: grp, options: list.map((t) => ({ value: t.key, label: t.label })) }))} /></label>
        <label className="lp-f"><span>Lift method</span><Select value={a.lift_method || 'single'} onChange={(v) => set('lift_method', v)}
          options={[{ value: 'single', label: 'One crane / machine' }, { value: 'tandem', label: 'Two cranes (tandem)' }, { value: 'personnel', label: 'Lifting people (basket)' }]} /></label>
        {cranes.length > 0 && (
          <div className="lp-row">
            <label className="lp-f lp-wide"><span>Crane from your library (optional)</span>
              <Select allowClear value={a.model_id} placeholder="Reads its load chart" onChange={(v) => { const c = cranes.find((x) => x.id === v); setA((o) => ({ ...o, model_id: v, model_config: c && c.configs.length === 1 ? c.configs[0].id : undefined, boom_m: undefined })); }}
                options={cranes.map((c) => ({ value: c.id, label: `${c.maker} ${c.model}${c.example ? ' (EXAMPLE)' : ''}` }))} /></label>
            {crane && (
              <>
                <label className="lp-f"><span>Configuration</span><Select value={a.model_config} onChange={(v) => set('model_config', v)} options={crane.configs.map((c) => ({ value: c.id, label: c.label }))} /></label>
                <label className="lp-f"><span>Boom length</span><Select value={a.boom_m} onChange={(v) => set('boom_m', v)}
                  options={((crane.configs.find((c) => c.id === a.model_config) || crane.configs[0] || {}).boom_lengths || []).map((b) => ({ value: b, label: `${b} m` }))} /></label>
              </>
            )}
          </div>
        )}
        {!a.model_id && <label className="lp-f"><span>Rated capacity from the chart (if you know it)</span><InputNumber value={a.capacity_t} min={0} step={0.1} addonAfter="t" onChange={(v) => set('capacity_t', v)} /></label>}
      </>
    ) },
    { title: 'Distances', body: (
      <>
        <p className="lp-label">3. How far and how high?</p>
        {noRadius ? <p className="lp-muted">Not needed for this machine.</p> : (
          <>
            <div className="lp-row">
              <label className="lp-f"><span>Pick: distance from the crane centre</span><InputNumber value={a.pick_radius_m} min={0} step={0.5} addonAfter="m" onChange={(v) => set('pick_radius_m', v)} /></label>
              <label className="lp-f"><span>Set-down: distance from the crane centre</span><InputNumber value={a.setdown_radius_m} min={0} step={0.5} addonAfter="m" onChange={(v) => set('setdown_radius_m', v)} /></label>
              <label className="lp-f"><span>Set-down height</span><InputNumber value={a.setdown_height_m} min={0} step={0.5} addonAfter="m" onChange={(v) => set('setdown_height_m', v)} /></label>
            </div>
            <label className="lp-f"><span>Slew from pick to set-down: {a.slew_deg}° {a.slew_deg >= 0 ? 'clockwise' : 'anticlockwise'}</span>
              <Slider min={-180} max={180} step={5} value={a.slew_deg} onChange={(v) => set('slew_deg', v)} /></label>
          </>
        )}
      </>
    ) },
    { title: 'Site', body: (
      <>
        <p className="lp-label">4. Where?</p>
        <div className="lp-row">
          <label className="lp-f"><span>Site</span><Input value={a.site} maxLength={200} onChange={(e) => set('site', e.target.value)} /></label>
          <label className="lp-f"><span>Industry</span><Select allowClear value={a.industry} onChange={(v) => set('industry', v)} options={(meta?.industries || []).map((x) => ({ value: x.key, label: x.label }))} /></label>
          <label className="lp-f"><span>Town or lat,lon (weather)</span><Input value={a.location} maxLength={200} onChange={(e) => set('location', e.target.value)} /></label>
        </div>
        <div className="qs-hz">
          {HZ.map(([k, l]) => <Checkbox key={k} checked={!!a.hazards?.[k]} onChange={(e) => set('hazards', { ...(a.hazards || {}), [k]: e.target.checked })}>{l}</Checkbox>)}
        </div>
        {a.hazards?.power_line && <label className="lp-f"><span>Line voltage</span><InputNumber value={a.voltage_kv} min={0} addonAfter="kV" onChange={(v) => set('voltage_kv', v)} /></label>}
      </>
    ) },
    { title: 'When & who', body: (
      <>
        <p className="lp-label">5. When and who?</p>
        <div className="lp-row">
          <label className="lp-f"><span>Planned start</span><Input type="datetime-local" value={a.planned_start} onChange={(e) => set('planned_start', e.target.value)} /></label>
          <label className="lp-f"><span>Lift supervisor (app user)</span><Select allowClear showSearch optionFilterProp="label" value={a.supervisor_id} onChange={(v) => set('supervisor_id', v)}
            options={(meta?.people || []).map((p) => ({ value: p.id, label: p.name }))} /></label>
          <label className="lp-f"><span>Operator</span><Input value={a.operator} maxLength={120} onChange={(e) => set('operator', e.target.value)} /></label>
        </div>
        <label className="lp-f lp-check"><Switch checked={a.ai_method} onChange={(v) => set('ai_method', v)} /> <span>Draft the method with AI from these answers (you check it after)</span></label>
      </>
    ) },
  ];
  return (
    <Modal open={open} title={<><ThunderboltOutlined /> Quick start: a lift plan in 5 questions</>} onCancel={onClose} width="min(760px, 96vw)" destroyOnClose
      footer={[
        step > 0 && <Button key="b" onClick={() => setStep(step - 1)}>Back</Button>,
        step < 4 ? <Button key="n" type="primary" disabled={!ready[step]} onClick={() => setStep(step + 1)}>Next</Button>
          : <Button key="c" type="primary" loading={busy} onClick={create}>Create the plan</Button>,
      ]}>
      <Steps size="small" current={step} items={steps.map((s) => ({ title: s.title }))} className="qs-steps" />
      <div className="lp-stack qs-body">{steps[step].body}</div>
      {err && <Alert type="error" showIcon message={err.msg} description={err.list.length ? <ul className="lp-list">{err.list.map((x) => <li key={x}>{x}</li>)}</ul> : null} />}
      {step === 4 && <p className="lp-muted">The plan starts from the closest template, with a drawing of the crane, pick and set-down, and draft permits for this kind of lift. Check every figure before sending it for approval.</p>}
    </Modal>
  );
}
