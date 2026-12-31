// One lift plan: inputs on the left, live checks on the right (numbers come from the server, lift_calc.py).
// Workflow: draft -> submitted -> approved -> in progress -> completed / stopped.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useHistory, useLocation, useParams } from 'react-router-dom';
import {
  Alert, Button, Checkbox, Empty, Input, InputNumber, Modal, Progress, Radio, Select, Spin, Switch, Tabs, Tag, Upload, message
} from 'antd';
import {
  ArrowLeftOutlined, SaveOutlined, SendOutlined, CheckOutlined, PlayCircleOutlined, FlagOutlined, FilePdfOutlined, CopyOutlined,
  DeleteOutlined, StopOutlined, UploadOutlined, EyeOutlined, DownloadOutlined, CloseCircleFilled, WarningFilled, CheckCircleFilled,
  InfoCircleFilled, PlusOutlined, MobileOutlined
} from '@ant-design/icons';
import api from '../../services/api';
import LiftWorkspace from './LiftWorkspace';
import LiftLive from './LiftLive';
import GroundPanel from './LiftGround';
import { CraneBadge } from './CraneLibrary';
import { ChartHeat, CapacityCurves, CapacityRose, SlewProfile } from './CraneCharts';
import { WeightParts, normalizeMeta } from './LiftTools';
import { LoadMeters, OverloadPanel, LoadChartEditor, HazardsEditor, PermitsPanel, DocumentsPanel, AIReviewPanel, LiftWeatherPanel } from './LiftEngineering';
import './lifting.css';
import { errData } from './errors';
import { MatPicker } from './LiftExtras';
import { PickSchedule } from './LiftRigging';
import SitePicker from '../../components/enterprise/SitePicker';

export const STATUS = {
  draft: ['Draft', 'default'], submitted: ['Waiting for approval', 'gold'], approved: ['Approved', 'blue'], in_progress: ['In progress', 'processing'],
  completed: ['Completed', 'green'], stopped: ['Stopped', 'red'], cancelled: ['Cancelled', 'default'],
};
export const CATEGORY = { routine: ['Routine', 'green'], complex: ['Complex', 'orange'], critical: ['Critical', 'red'] };
const LEVEL_ICON = {
  stop: <CloseCircleFilled className="lp-i-stop" aria-label="Stop" />, warn: <WarningFilled className="lp-i-warn" aria-label="Check" />,
  ok: <CheckCircleFilled className="lp-i-ok" aria-label="OK" />, info: <InfoCircleFilled className="lp-i-info" aria-label="Note" />,
};
const SOURCES = [
  { value: 'manufacturer', label: "Maker's data / nameplate" }, { value: 'drawing', label: 'Drawing' },
  { value: 'weighed', label: 'Weighed (load cell)' }, { value: 'calculated', label: 'Calculated from parts' }, { value: 'estimated', label: 'Estimated' },
];
const SLINGS = [
  { value: 'single', label: 'Single leg' }, { value: 'two_leg', label: 'Two-leg' }, { value: 'three_leg', label: 'Three-leg' },
  { value: 'four_leg', label: 'Four-leg' }, { value: 'basket', label: 'Basket hitch' }, { value: 'choke', label: 'Choke hitch' },
];
const METHODS = [{ value: 'single', label: 'Single crane / machine' }, { value: 'tandem', label: 'Tandem (two cranes)' }, { value: 'personnel', label: 'Lifting people (basket)' }];
const HAZARDS = [
  ['over_people', 'Load passes over occupied areas'], ['blind_lift', 'Operator cannot see the load (blind lift)'],
  ['over_live_plant', 'Over live plant or pressurised equipment'], ['public_area', 'Next to a public area or road'],
  ['night', 'At night or in poor light'], ['over_water', 'Over water or from a vessel'], ['cranes_overlap', 'Other cranes with overlapping slew areas'],
];
const toLocal = (iso) => (iso ? String(iso).slice(0, 16) : '');
const get = (o, path) => path.split('.').reduce((a, k) => (a && a[k] !== undefined ? a[k] : undefined), o);
const setIn = (o, path, val) => {
  const keys = path.split('.'); const out = { ...(o || {}) }; let cur = out;
  keys.slice(0, -1).forEach((k) => { cur[k] = { ...(cur[k] || {}) }; cur = cur[k]; });
  cur[keys[keys.length - 1]] = val;
  return out;
};

// Field helpers live outside the page component so inputs keep focus while typing.
function Num({ label, path, data, set, unit, disabled, min = 0, max, step, hint }) {
  return (
    <label className="lp-f">
      <span>{label}{unit ? <em> ({unit})</em> : null}</span>
      <InputNumber value={get(data, path)} min={min} max={max} step={step} disabled={disabled} onChange={(v) => set(path, v)} style={{ width: '100%' }} />
      {hint && <small>{hint}</small>}
    </label>
  );
}
function Txt({ label, path, data, set, disabled, placeholder }) {
  return (
    <label className="lp-f">
      <span>{label}</span>
      <Input value={get(data, path) || ''} disabled={disabled} placeholder={placeholder} onChange={(e) => set(path, e.target.value)} />
    </label>
  );
}
function Sel({ label, path, data, set, disabled, options, placeholder, allowClear, mode }) {
  return (
    <label className="lp-f">
      <span>{label}</span>
      <Select value={get(data, path)} disabled={disabled} options={options} placeholder={placeholder || 'Choose'} allowClear={allowClear}
        mode={mode} onChange={(v) => set(path, v)} style={{ width: '100%' }} showSearch optionFilterProp="label" />
    </label>
  );
}
function Section({ id, title, children, note }) {
  return (
    <section className="lp-sec" id={id} aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`}>{title}</h2>
      {note && <p className="lp-note">{note}</p>}
      {children}
    </section>
  );
}

function saveBlob(blob, name) {
  const url = URL.createObjectURL(blob); const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export default function LiftPlanPage() {
  const { id } = useParams();
  const history = useHistory();
  const [plan, setPlan] = useState(null);
  const [meta, setMeta] = useState(null);
  const [form, setForm] = useState(null);      // header fields + data + drawing being edited
  const [result, setResult] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [problems, setProblems] = useState([]);
  const [modal, setModal] = useState('');
  const [viewer, setViewer] = useState(null);
  const [tab, setTab] = useState('plan');
  const calcTimer = useRef(null);
  const [liveState, setLiveState] = useState(null);
  const planStatus = plan?.status;
  useEffect(() => {
    if (!['approved', 'in_progress'].includes(planStatus)) { setLiveState(null); return undefined; }
    const get = () => api.get(`/lifting/${id}/readings`).then((r) => setLiveState(r.data.data)).catch(() => {});
    get(); const t = setInterval(get, 30000);
    return () => clearInterval(t);
  }, [id, planStatus]);
  const [cards, setCards] = useState([]);
  useEffect(() => { api.get('/lifting/cards').then((r) => setCards(r.data.data || [])).catch(() => setCards([])); }, []);
  const location = useLocation();
  const revParam = (new URLSearchParams(location.search).get('rev') || '').toUpperCase();
  const [revView, setRevView] = useState(null);
  const [tplOpen, setTplOpen] = useState(false);
  const [tplName, setTplName] = useState('');
  const openRev = async (rv) => {
    try { const r = await api.get(`/lifting/${id}/revisions/${rv}`); setRevView(r.data.data); } catch (e) { message.error(errData(e).error || 'Revision not found'); }
  };
  const saveTemplate = async () => {
    try { await api.post('/lifting/plan-templates', { plan_id: Number(id), name: tplName }); message.success('Saved as a company template'); setTplOpen(false); } catch (e) { message.error(errData(e).error || 'Could not save the template'); }
  };
  const [cranes, setCranes] = useState([]);
  const [craneFull, setCraneFull] = useState(null);
  useEffect(() => { api.get('/lifting/cranes').then((r) => setCranes(r.data.data || [])).catch(() => setCranes([])); }, []);
  const modelId = form?.data?.crane?.model_id;
  useEffect(() => {
    if (!modelId) { setCraneFull(null); return; }
    api.get(`/lifting/cranes/${modelId}`).then((r) => setCraneFull(r.data.data)).catch(() => setCraneFull(null));
  }, [modelId]);

  const load = useCallback(async () => {
    try {
      const [p, m] = await Promise.all([api.get(`/lifting/${id}`), meta ? Promise.resolve({ data: { data: meta } }) : api.get('/lifting/meta')]);
      const d = p.data.data;
      setPlan(d); setMeta(normalizeMeta(m?.data?.data)); setResult(d.result);
      setForm({ title: d.title, site: d.site || '', industry: d.industry || undefined, equipment_type: d.equipment_type, lift_method: d.lift_method,
        planned_start: toLocal(d.planned_start), planned_end: toLocal(d.planned_end), supervisor_id: d.supervisor_id || undefined,
        data: d.data || {}, drawing: d.drawing || {} });
      setDirty(false);
    } catch (e) {
      setError(e?.response?.status === 404 ? 'This lift plan was not found.' : 'Could not load the lift plan.');
    }
  }, [id]); // eslint-disable-line
  useEffect(() => { load(); }, [load]);

  const canEdit = !!plan?.permissions?.edit;
  const runCalc = (f) => {
    clearTimeout(calcTimer.current);
    calcTimer.current = setTimeout(async () => {
      try {
        const r = await api.post('/lifting/calc', { data: f.data, drawing: f.drawing, equipment_type: f.equipment_type, lift_method: f.lift_method, planned_start: f.planned_start || null });
        setResult(r.data.data);
      } catch (e) { /* keep the last result */ }
    }, 450);
  };
  const update = (patch) => {
    setForm((f) => { const n = { ...f, ...patch }; runCalc(n); return n; });
    setDirty(true);
  };
  const setData = (path, v) => setForm((f) => { const n = { ...f, data: setIn(f.data, path, v) }; runCalc(n); setDirty(true); return n; });

  useEffect(() => {
    const warn = (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const save = async (quiet) => {
    setBusy('save'); setError('');
    try {
      const r = await api.put(`/lifting/${id}`, { ...form, planned_start: form.planned_start || null, planned_end: form.planned_end || null,
        supervisor_id: form.supervisor_id || null });
      setResult(r.data.data.result);
      if (r.data.data.status !== plan.status && plan.status !== 'draft') message.info('The plan changed, so it is back to draft and needs approval again.');
      else if (!quiet) message.success('Saved');
      await load();
      return true;
    } catch (e) {
      setError(errData(e).error || 'Could not save.');
      return false;
    } finally { setBusy(''); }
  };

  const act = async (path, body, okText) => {
    setBusy(path); setError(''); setProblems([]);
    try {
      await api.post(`/lifting/${id}/${path}`, body || {});
      if (okText) message.success(okText);
      setModal('');
      await load();
      return true;
    } catch (e) {
      const d = errData(e);
      setError(d.error || 'That did not work.');
      setProblems([...(d.problems || []), ...(d.stops || []), ...((d.missing || []).map((m) => `Missing: ${m}`))]);
      return false;
    } finally { setBusy(''); }
  };

  const submit = async () => { if (dirty && !(await save(true))) return; act('submit', {}, 'Sent for approval'); };
  const pdf = async () => {
    try { const r = await api.get(`/lifting/${id}/pdf`, { responseType: 'blob' }); saveBlob(r.data, `${plan.ref}.pdf`); } catch (e) { message.error('PDF failed'); }
  };
  const copy = async () => {
    try { const r = await api.post(`/lifting/${id}/copy`); message.success(`Copied as ${r.data.data.ref}`); history.push(`/lifting/${r.data.data.id}`); } catch (e) { message.error('Copy failed'); }
  };
  const remove = () => Modal.confirm({
    title: 'Delete this draft?', okText: 'Delete', okButtonProps: { danger: true },
    onOk: async () => { await api.delete(`/lifting/${id}`); history.push('/lifting'); },
  });

  const openFile = async (f) => {
    try {
      const r = await api.get(`/lifting/files/${f.id}`, { responseType: 'blob' });
      setViewer({ name: f.name, mime: f.mime, url: URL.createObjectURL(r.data) });
    } catch (e) { message.error('Could not open the file'); }
  };
  const closeViewer = () => { if (viewer) URL.revokeObjectURL(viewer.url); setViewer(null); };
  const download = async (f) => {
    try { const r = await api.get(`/lifting/files/${f.id}`, { responseType: 'blob' }); saveBlob(r.data, f.name); } catch (e) { message.error('Download failed'); }
  };
  const [upKind, setUpKind] = useState('drawing');
  const uploadFile = async ({ file, onSuccess, onError }) => {
    const fd = new FormData(); fd.append('file', file); fd.append('kind', upKind);
    try { await api.post(`/lifting/${id}/files`, fd); onSuccess && onSuccess(); message.success('Uploaded'); await load(); } catch (e) {
      onError && onError(e); message.error(errData(e).error || 'Upload failed');
    }
  };
  const delFile = async (f) => {
    try { await api.delete(`/lifting/files/${f.id}`); await load(); } catch (e) { message.error(errData(e).error || 'Could not remove'); }
  };

  if (error && !plan) return <div className="lp-wrap"><Alert type="error" showIcon message={error} action={<Button onClick={() => history.push('/lifting')}>Back</Button>} /></div>;
  if (!plan || !form || !meta) return <div className="lp-wrap lp-loading"><Spin /></div>;

  const d = form.data || {};
  const dis = !canEdit;
  const eqOpt = (cats) => meta.equipment.filter((e) => cats.includes(e.category)).map((e) => ({
    value: e.id, label: `${e.tag_no} ${e.name}${e.state !== 'ok' ? ` - ${e.state_text}` : ''}`,
  }));
  const etype = meta.equipment_types.find((t) => t.key === form.equipment_type) || {};
  const fam = (meta.machine_family || {})[form.equipment_type] || 'boom';
  const res = result || {};
  const util = res.utilization_pct;
  const utilMax = form.lift_method === 'personnel' ? 50 : form.lift_method === 'tandem' ? 75 : 100;
  const stops = (res.checks || []).filter((c) => c.level === 'stop');
  const [stLabel, stColor] = STATUS[plan.status] || [plan.status, 'default'];
  const [catLabel, catColor] = CATEGORY[res.category || plan.category] || ['', 'default'];
  const P = plan.permissions || {};
  const set = setData;

  return (
    <div className="lp-wrap">
      <div className="lp-top">
        <Button type="text" icon={<ArrowLeftOutlined />} onClick={() => history.push('/lifting')} aria-label="Back to lift plans" />
        <div className="lp-title">
          <h1>{plan.ref} · {form.title || 'Lift plan'}</h1>
          <div className="lp-tags">
            <Tag color={stColor}>{stLabel}</Tag><Tag color={catColor}>{catLabel} lift</Tag>
            {plan.current_rev && <Tag color="geekblue">Rev {plan.current_rev}{plan.status === 'draft' ? ' (changes since)' : ''}</Tag>}
            {dirty && <Tag color="purple">Unsaved changes</Tag>}
            {plan.approved_by_name && <span className="lp-muted">Approved by {plan.approved_by_name}</span>}
            {plan.approve_hint && <span className="lp-muted">{plan.approve_hint}</span>}
          </div>
        </div>
        <div className="lp-actions">
          {canEdit && <Button icon={<SaveOutlined />} loading={busy === 'save'} disabled={!dirty} onClick={() => save()}>Save</Button>}
          {canEdit && plan.status === 'draft' && <Button type="primary" icon={<SendOutlined />} loading={busy === 'submit'} onClick={submit}>Send for approval</Button>}
          {P.approve && <Button type="primary" icon={<CheckOutlined />} onClick={() => setModal('approve')}>Review</Button>}
          {P.run && plan.status === 'approved' && <Button type="primary" icon={<PlayCircleOutlined />} onClick={() => setModal('start')}>Start lift</Button>}
          {P.run && plan.status === 'in_progress' && <Button type="primary" icon={<FlagOutlined />} onClick={() => setModal('finish')}>Finish lift</Button>}
          {['approved', 'in_progress'].includes(plan.status) && <Button type="primary" ghost icon={<MobileOutlined />} onClick={() => history.push(`/lifting/${id}/day`)}>Lift day (phone)</Button>}
          <Button icon={<FilePdfOutlined />} onClick={pdf}>PDF</Button>
          <Button icon={<CopyOutlined />} onClick={copy}>Copy</Button>
          {meta.is_staff && <Button onClick={() => { setTplName(form.title || ''); setTplOpen(true); }}>Save as template</Button>}
          {P.cancel && <Button icon={<StopOutlined />} onClick={() => setModal('cancel')}>Cancel</Button>}
          {P.delete && <Button danger icon={<DeleteOutlined />} onClick={remove} aria-label="Delete draft" />}
        </div>
      </div>

      {error && <Alert className="lp-alert" type="error" showIcon closable onClose={() => { setError(''); setProblems([]); }} message={error}
        description={problems.length ? <ul className="lp-list">{problems.map((p) => <li key={p}>{p}</li>)}</ul> : null} />}
      {liveState && liveState.state === 'stop' && (
        <Alert className="lp-alert ll-banner" type="error" showIcon message="STOP - live readings are over the plan limits"
          description={<ul className="lp-list">{liveState.messages.filter((m) => m.level === 'stop').map((m) => <li key={m.text}>{m.text}</li>)}</ul>}
          action={<Button size="small" danger onClick={() => setTab('live')}>Open the lift-day readings</Button>} />
      )}
      {revParam && plan.current_rev && (revParam !== plan.current_rev || plan.status === 'draft') && (
        <Alert className="lp-alert" type="warning" showIcon
          message={revParam !== plan.current_rev ? `You opened Rev ${revParam} (from a printout or a link). The current revision is Rev ${plan.current_rev}.` : `Rev ${revParam} is being changed: the plan is back in draft.`}
          description="Do not work from the old printout. Check what changed and use the current plan."
          action={<Button size="small" onClick={() => openRev(revParam)}>See what changed</Button>} />
      )}
      {plan.stop_state && plan.stop_state.stopped && (
        <Alert className="lp-alert" type="error" showIcon message={`LIFT STOPPED: ${plan.stop_state.text}`} description={`${plan.stop_state.by || ''} at ${plan.stop_state.at ? new Date(`${plan.stop_state.at}Z`).toLocaleTimeString() : ''}`}
          action={<Button size="small" danger onClick={() => history.push(`/lifting/${id}/day`)}>Open the lift day screen</Button>} />
      )}
      {plan.approval_note && plan.status === 'draft' && <Alert className="lp-alert" type="warning" showIcon message="Returned for changes" description={plan.approval_note} />}
      {!canEdit && ['approved', 'in_progress'].includes(plan.status) && <Alert className="lp-alert" type="info" showIcon message="This plan is approved. Changes are locked; copy it to make a new version." />}

      <div className="lp-grid">
        <div className="lp-main">
          <Tabs className="lp-tabs" activeKey={tab} onChange={setTab} items={[
            { key: 'plan', label: 'Plan', children: (<>
              <Section id="lp-details" title="1. Lift details">
                <div className="lp-row">
                  <label className="lp-f lp-wide"><span>Title</span><Input value={form.title} disabled={dis} onChange={(e) => update({ title: e.target.value })} /></label>
                  <label className="lp-f"><span>Site / location</span><SitePicker value={form.site} disabled={dis} onChange={(v) => update({ site: v })} aria-label="Site" /></label>
                  <label className="lp-f"><span>Industry</span>
                    <Select value={form.industry} disabled={dis} allowClear placeholder="Choose" options={meta.industries.map((x) => ({ value: x.key, label: x.label }))} onChange={(v) => update({ industry: v })} /></label>
                </div>
                <div className="lp-row">
                  <label className="lp-f lp-wide"><span>Lifting equipment</span>
                    <Select value={form.equipment_type} disabled={dis} showSearch optionFilterProp="label" onChange={(v) => update({ equipment_type: v })}
                      options={Object.entries(meta.equipment_types.reduce((g, t) => ({ ...g, [t.group]: [...(g[t.group] || []), t] }), {}))
                        .map(([grp, list]) => ({ label: grp, options: list.map((t) => ({ value: t.key, label: t.label })) }))} /></label>
                  <label className="lp-f"><span>Lift method</span><Select value={form.lift_method} disabled={dis} options={METHODS} onChange={(v) => update({ lift_method: v })} /></label>
                </div>
                <div className="lp-row">
                  <label className="lp-f"><span>Planned start</span><Input type="datetime-local" value={form.planned_start} disabled={dis} onChange={(e) => update({ planned_start: e.target.value })} /></label>
                  <label className="lp-f"><span>Planned end</span><Input type="datetime-local" value={form.planned_end} disabled={dis} onChange={(e) => update({ planned_end: e.target.value })} /></label>
                  <label className="lp-f"><span>Lift supervisor (app user)</span>
                    <Select value={form.supervisor_id} disabled={dis} allowClear showSearch optionFilterProp="label" placeholder="Who runs the lift on the day"
                      options={meta.people.map((p) => ({ value: p.id, label: p.name }))} onChange={(v) => update({ supervisor_id: v })} /></label>
                </div>
                <div className="lp-row">
                  <Txt label="Appointed person (plans the lift)" path="people.appointed_person" data={d} set={set} disabled={dis} />
                  <Txt label="Lift supervisor (name)" path="people.supervisor" data={d} set={set} disabled={dis} />
                  <Txt label="Operator" path="people.operator" data={d} set={set} disabled={dis} />
                  <Txt label="Signaller / banksman" path="people.signaller" data={d} set={set} disabled={dis} />
                  <Txt label="Riggers / slingers" path="people.riggers" data={d} set={set} disabled={dis} placeholder="Names" />
                </div>
                {cards.length > 0 && (
                  <div className="lp-row lp-sub">
                    {[['operator', 'Operator card', false], ['signaller', 'Signaller card', false], ['rigger', 'Rigger / slinger cards', true],
                      ['appointed_person', 'Appointed person card', false], ['supervisor', 'Supervisor card', false]].map(([role, label, multi]) => (
                      <label key={role} className="lp-f"><span>{label}</span>
                        <Select allowClear mode={multi ? 'multiple' : undefined} disabled={dis} placeholder="From the competence register"
                          value={multi ? (d.people?.cards?.[role] || []) : d.people?.cards?.[role]}
                          options={cards.filter((c) => c.role === role).map((c) => ({ value: c.id, label: `${c.person_name}${c.card_no ? ` (${c.card_no})` : ''}${c.state === 'expired' ? ' - EXPIRED' : c.state === 'expiring' ? ' - expiring' : ''}` }))}
                          onChange={(v) => set('people', { ...(d.people || {}), cards: { ...(d.people?.cards || {}), [role]: v } })} /></label>
                    ))}
                  </div>
                )}
              </Section>

              <Section id="lp-load" title="2. Load and weight" note="Add the parts to work out the weight and centre of gravity, or type the weight if you know it.">
                <div className="lp-row">
                  <Txt label="What is being lifted" path="load.description" data={d} set={set} disabled={dis} />
                  <Sel label="Where the weight comes from" path="load.weight_source" data={d} set={set} disabled={dis} options={SOURCES} />
                  <Num label="Weight" unit="t" path="load.weight_t" data={d} set={set} disabled={dis || (d.load?.items || []).length > 0} step={0.1}
                    hint={(d.load?.items || []).length ? 'Worked out from the parts below' : null} />
                  <Num label="Contingency" unit="%" path="load.contingency_pct" data={d} set={set} disabled={dis} max={100}
                    hint={d.load?.weight_source === 'estimated' ? `At least ${meta.rules.estimate_contingency}% for an estimate` : null} />
                </div>
                <div className="lp-row">
                  <label className="lp-f lp-check"><Checkbox checked={d.load?.cog_known !== false} disabled={dis} onChange={(e) => set('load.cog_known', e.target.checked)}>Centre of gravity is known</Checkbox></label>
                  <Num label="Length" unit="m" path="load.dims.l" data={d} set={set} disabled={dis} step={0.1} />
                  <Num label="Width" unit="m" path="load.dims.w" data={d} set={set} disabled={dis} step={0.1} />
                  <Num label="Height" unit="m" path="load.dims.h" data={d} set={set} disabled={dis} step={0.1} />
                  <Sel label="Load shape (3D view)" path="load.shape" data={d} set={set} disabled={dis} placeholder="Box"
                    options={[{ value: 'box', label: 'Box / crate' }, { value: 'skid', label: 'Skid with equipment' }, { value: 'pipe', label: 'Pipe or pipe spool' },
                      { value: 'beam', label: 'Steel beam (I-section)' }, { value: 'container', label: 'Shipping container' }, { value: 'vessel', label: 'Vessel / tank (lying)' }]} />
                </div>
                <WeightParts items={d.load?.items || []} meta={meta} disabled={dis} onChange={(items) => set('load.items', items)}
                  summary={{ net_t: res.net_t, cog: res.cog, parts: res.parts }} />
              </Section>

              <Section id="lp-crane" title="3. Crane and capacity" note="Pick the crane from your crane library to read the maker's chart automatically, or type the rated capacity from the chart at the largest radius in the lift.">
                <div className="lp-row">
                  <label className="lp-f lp-wide"><span>Crane from the library</span>
                    <Select value={d.crane?.model_id} disabled={dis} allowClear showSearch optionFilterProp="label"
                      placeholder={cranes.length ? 'Choose a crane (its load charts are used)' : 'No cranes in the library yet (Lifting > Cranes and gear)'}
                      options={cranes.map((c) => ({ value: c.id, label: `${c.maker} ${c.model}${c.example ? ' (EXAMPLE, made up)' : c.verified_at ? '' : ' (chart not checked)'}` }))}
                      onChange={(v) => { const c = cranes.find((x) => x.id === v); set('crane', { ...(d.crane || {}), model_id: v || null, model_config: c && c.configs.length === 1 ? c.configs[0].id : null }); }} /></label>
                  {d.crane?.model_id && craneFull && (
                    <label className="lp-f lp-wide"><span>Configuration</span>
                      <Select value={d.crane?.model_config} disabled={dis} placeholder="Counterweight / outriggers"
                        options={(craneFull.configs || []).map((c) => ({ value: c.id, label: c.label }))} onChange={(v) => set('crane.model_config', v)} /></label>
                  )}
                  {d.crane?.model_id && craneFull && <span className="lp-f lp-badge"><CraneBadge c={craneFull} /></span>}
                </div>
                {d.crane?.model_id && craneFull && (() => {
                  const cfg = (craneFull.configs_full || []).find((c) => c.id === d.crane?.model_config);
                  return cfg ? (
                    <div className="lp-booms"><span className="lp-muted">Boom lengths in the chart:</span>
                      {cfg.boom_lengths.map((b) => (
                        <Tag.CheckableTag key={b} checked={Number(d.crane?.boom_m) === b} onChange={() => !dis && set('crane.boom_m', b)}>{b} m</Tag.CheckableTag>
                      ))}
                    </div>
                  ) : null;
                })()}
                <div className="lp-row">
                  <Sel label="Machine from the equipment register" path="crane.equipment_ids" data={d} set={set} disabled={dis} mode="multiple" allowClear
                    options={eqOpt(['crane', 'forklift', 'mewp', 'vehicle', 'machinery'])} placeholder={meta.equipment.length ? 'Choose (checks its certificate)' : 'No equipment registered'} />
                  <Num label="Rated capacity" unit="t" path="crane.chart_capacity_t" data={d} set={set} disabled={dis || !!d.crane?.model_id} step={0.1}
                    hint={d.crane?.model_id ? `From the library chart: ${res.capacity_t ?? '-'} t` : null} />
                  <Num label="Radius / reach" unit="m" path="crane.radius_m" data={d} set={set} disabled={dis} step={0.5} />
                  <Num label="Boom / jib length" unit="m" path="crane.boom_m" data={d} set={set} disabled={dis} step={0.5} />
                </div>
                <div className="lp-row">
                  <Num label="Counterweight" unit="t" path="crane.counterweight_t" data={d} set={set} disabled={dis} step={0.5} />
                  <Num label="Boom deflection allowance" unit="%" path="crane.deflection_pct" data={d} set={set} disabled={dis} step={0.5} max={15}
                    hint={`Added to the radius before reading the chart. ${d.crane?.deflection_pct == null ? `Default for this machine: ${res.deflection_pct ?? 0} %` : ''}`} />
                  {etype.ground && <Sel label="Outriggers / tracks" path="crane.outriggers" data={d} set={set} disabled={dis}
                    options={[{ value: 'full', label: 'Fully extended' }, { value: 'partial', label: 'Part extended' }, { value: 'on_tyres', label: 'On tyres' }, { value: 'tracks', label: 'Tracks' }]} />}
                  <label className="lp-f lp-check"><Checkbox checked={!!d.crane?.rcl_tested} disabled={dis} onChange={(e) => set('crane.rcl_tested', e.target.checked)}>Rated capacity limiter set for this duty</Checkbox></label>
                </div>
                {form.equipment_type === 'pick_and_carry_crane' && (
                  <div className="lp-row lp-sub">
                    <Num label="Side slope" unit="deg" path="crane.side_slope_deg" data={d} set={set} disabled={dis} step={0.5} max={15} />
                    <Num label="Fore-aft slope" unit="deg" path="crane.fore_aft_slope_deg" data={d} set={set} disabled={dis} step={0.5} max={15} />
                    <Num label="Articulation angle" unit="deg" path="crane.articulation_deg" data={d} set={set} disabled={dis} step={1} max={45} />
                    <label className="lp-f lp-check"><Checkbox checked={!!d.crane?.derate_chart} disabled={dis} onChange={(e) => set('crane.derate_chart', e.target.checked)}>Capacity derated with the maker's slope and articulation charts</Checkbox></label>
                    <label className="lp-f lp-check"><Checkbox checked={!!d.crane?.travel_with_load} disabled={dis} onChange={(e) => set('crane.travel_with_load', e.target.checked)}>Crane travels with the load</Checkbox></label>
                  </div>
                )}
                {fam === 'tower' && (
                  <div className="lp-row lp-sub">
                    {form.equipment_type === 'tower_crane' && <Sel label="Tower top" path="crane.tower_top" data={d} set={set} disabled={dis}
                      options={[{ value: 'hammerhead', label: 'Hammerhead (top section with tie bars)' }, { value: 'flat_top', label: 'Flat-top (no top section)' }]} />}
                    {form.equipment_type === 'luffing_tower_crane' && <Num label="Out-of-service jib radius (maker)" unit="m" path="crane.oos_radius_m" data={d} set={set} disabled={dis} step={0.5}
                      hint="Where the jib is parked when the crane is left" />}
                    <label className="lp-f lp-check"><Checkbox checked={!!d.crane?.anti_collision} disabled={dis} onChange={(e) => set('crane.anti_collision', e.target.checked)}>Zoning / anti-collision system set for this lift</Checkbox></label>
                  </div>
                )}
                {form.equipment_type === 'floating_crane' && (
                  <div className="lp-row lp-sub">
                    <Num label="Allowed list / trim (maker)" unit="deg" path="crane.list_limit_deg" data={d} set={set} disabled={dis} step={0.5} />
                    <Txt label="Sea state limit" path="crane.sea_state" data={d} set={set} disabled={dis} placeholder="e.g. Hs 1.0 m" />
                  </div>
                )}
                {form.equipment_type === 'spider_crane' && (
                  <div className="lp-row lp-sub">
                    <label className="lp-f lp-check"><Checkbox checked={!!d.site?.suspended_floor} disabled={dis} onChange={(e) => set('site.suspended_floor', e.target.checked)}>Set up on a suspended floor, slab or ramp</Checkbox></label>
                  </div>
                )}
                {form.lift_method === 'tandem' && (
                  <div className="lp-row lp-sub">
                    <Num label="Crane 2 rated capacity" unit="t" path="crane.chart_capacity2_t" data={d} set={set} disabled={dis} step={0.1} />
                    <Num label="CoG to crane 1 lift point" unit="m" path="crane.cog_to_crane1_m" data={d} set={set} disabled={dis} step={0.1} />
                    <Num label="CoG to crane 2 lift point" unit="m" path="crane.cog_to_crane2_m" data={d} set={set} disabled={dis} step={0.1} />
                    <Num label="Crane 2 hook block" unit="t" path="rigging.hook_block2_t" data={d} set={set} disabled={dis} step={0.05} />
                  </div>
                )}
              </Section>

              <Section id="lp-rigging" title="4. Rigging">
                <div className="lp-row">
                  <Num label="Hook block" unit="t" path="rigging.hook_block_t" data={d} set={set} disabled={dis} step={0.05} />
                  <Num label="Rigging (slings, shackles, beam)" unit="t" path="rigging.rigging_t" data={d} set={set} disabled={dis} step={0.05} />
                  <Sel label="Sling arrangement" path="rigging.config" data={d} set={set} disabled={dis} options={SLINGS} allowClear />
                  <Num label="Angle from vertical" unit="deg" path="rigging.angle_deg" data={d} set={set} disabled={dis} max={90} />
                </div>
                <div className="lp-row">
                  <Num label="WLL of one sling leg" unit="t" path="rigging.sling_wll_t" data={d} set={set} disabled={dis} step={0.1} />
                  <Num label="Shackle WLL" unit="t" path="rigging.shackle_wll_t" data={d} set={set} disabled={dis} step={0.1} />
                  <label className="lp-f lp-check"><Checkbox checked={!!d.rigging?.spreader} disabled={dis} onChange={(e) => set('rigging.spreader', e.target.checked)}>Spreader / equalised legs</Checkbox></label>
                  <Sel label="Accessories from the register" path="rigging.accessory_ids" data={d} set={set} disabled={dis} mode="multiple" allowClear
                    options={eqOpt(['lifting_gear'])} placeholder="Slings, shackles, beams" />
                </div>
              </Section>

              {etype.ground && (
                <Section id="lp-ground" title="5. Ground" note="Use the outrigger or track load from the crane maker's planning software, and a competent person's view of the ground.">
                  <div className="lp-row">
                    <label className="lp-f"><span>Ground type (first look only)</span>
                      <Select disabled={dis} placeholder="Typical values" allowClear value={d.ground?.preset}
                        options={meta.ground_presets.map((g) => ({ value: g.key, label: g.kpa ? `${g.label} - about ${g.kpa} kPa` : g.label }))}
                        onChange={(v) => { const g = meta.ground_presets.find((x) => x.key === v); setData('ground.preset', v); if (g && g.kpa) setData('ground.allowable_kpa', g.kpa); }} /></label>
                    <Num label="Allowable bearing pressure" unit="kPa" path="ground.allowable_kpa" data={d} set={set} disabled={dis} />
                    <Sel label="Ground checked by" path="ground.ground_known" data={d} set={set} disabled={dis}
                      options={[{ value: 'survey', label: 'Survey / test' }, { value: 'assessed', label: 'Competent person' }, { value: 'unknown', label: 'Not checked' }]} />
                  </div>
                  <div className="lp-row">
                    <Num label="Max outrigger / track load" unit="t" path="ground.outrigger_load_t" data={d} set={set} disabled={dis} step={0.5} />
                    <Num label="Mat length" unit="m" path="ground.mat_l_m" data={d} set={set} disabled={dis} step={0.1} />
                    <Num label="Mat width" unit="m" path="ground.mat_w_m" data={d} set={set} disabled={dis} step={0.1} />
                  </div>
                  <div className="lp-row">
                    <MatPicker ground={d.ground} setData={setData} disabled={dis} />
                    <Num label="Mat rated load" unit="t" path="ground.mat_rated_t" data={d} set={set} disabled={dis} step={0.5} hint="Maker's rating for one mat" />
                  </div>
                  <h4 className="cl-h4">Estimate the outrigger / track loads</h4>
                  <div className="lp-row">
                    <Num label="Crane mass without counterweight" unit="t" path="crane.crane_mass_t" data={d} set={set} disabled={dis} step={0.5} />
                    <Num label="Counterweight radius" unit="m" path="crane.cwt_radius_m" data={d} set={set} disabled={dis} step={0.1} hint="Slew centre to the counterweight" />
                    {form.equipment_type === 'crawler_crane' ? (
                      <>
                        <Num label="Track length (on the ground)" unit="m" path="crane.track_length_m" data={d} set={set} disabled={dis} step={0.1} />
                        <Num label="Track gauge (centre to centre)" unit="m" path="crane.track_gauge_m" data={d} set={set} disabled={dis} step={0.1} />
                        <Num label="Track shoe width" unit="m" path="crane.track_width_m" data={d} set={set} disabled={dis} step={0.05} />
                      </>
                    ) : (
                      <>
                        <Num label="Outrigger base (along the carrier)" unit="m" path="crane.outrigger_base_m" data={d} set={set} disabled={dis} step={0.1} />
                        <Num label="Outrigger spread (across)" unit="m" path="crane.outrigger_spread_m" data={d} set={set} disabled={dis} step={0.1} />
                        <Num label="Outrigger pad (float) size" unit="m" path="crane.pad_m" data={d} set={set} disabled={dis} step={0.05} />
                      </>
                    )}
                  </div>
                  <GroundPanel res={res} d={d} />
                </Section>
              )}

              <Section id="lp-wind" title={`${etype.ground ? 6 : 5}. Wind and weather`}>
                <div className="lp-row">
                  <Num label="Max wind from the load chart" unit="m/s" path="wind.crane_limit_ms" data={d} set={set} disabled={dis} step={0.5} />
                  <Num label="Forecast wind (gusts)" unit="m/s" path="wind.forecast_ms" data={d} set={set} disabled={dis} step={0.5} />
                  <Num label="Load area facing the wind" unit="m2" path="wind.sail_area_m2" data={d} set={set} disabled={dis} step={0.5}
                    hint="Large flat loads (panels, formwork) catch wind" />
                  <Num label="Drag coefficient" path="wind.drag_coef" data={d} set={set} disabled={dis} step={0.1} hint="1.2 if unknown" />
                </div>
              </Section>

              <Section id="lp-site" title={`${etype.ground ? 7 : 6}. Site hazards`}>
                <div className="lp-row">
                  <label className="lp-f lp-check"><Switch checked={!!d.site?.power_line} disabled={dis} onChange={(v) => set('site.power_line', v)} /> <span>Overhead power line nearby</span></label>
                  {(d.site?.power_line || (form.drawing?.shapes || []).some((s) => s.type === 'powerline')) && (
                    <>
                      <Num label="Line voltage" unit="kV" path="site.voltage_kv" data={d} set={set} disabled={dis} />
                      <Num label="Closest approach of crane or load" unit="m" path="site.clearance_m" data={d} set={set} disabled={dis} step={0.5}
                        hint={res.power_min_m ? `Minimum ${res.power_min_m} m (OSHA 1926.1408)` : null} />
                    </>
                  )}
                </div>
                <div className="lp-hz">
                  {HAZARDS.map(([k, label]) => (
                    <Checkbox key={k} checked={!!d.site?.[k]} disabled={dis} onChange={(e) => set(`site.${k}`, e.target.checked)}>{label}</Checkbox>
                  ))}
                </div>
                <div className="lp-row">
                  <Txt label="Location for the weather forecast (town or lat,lon)" path="site.location" data={d} set={set} disabled={dis} placeholder={form.site || 'e.g. Ras Laffan, Qatar'} />
                  {d.site?.power_line && <Num label="Power line: distance from crane centre" unit="m" path="site.power_line_x_m" data={d} set={set} disabled={dis} step={0.5} hint="Draws the line on the rigging diagram" />}
                  {d.site?.power_line && <Num label="Power line: height" unit="m" path="site.power_line_height_m" data={d} set={set} disabled={dis} step={0.5} />}
                </div>
                <div className="lp-row">
                  <Num label="Exclusion zone around the lift" unit="m" path="site.exclusion_m" data={d} set={set} disabled={dis} />
                  <Sel label="Communication" path="site.comms" data={d} set={set} disabled={dis}
                    options={[{ value: 'radio', label: 'Radio (dedicated channel)' }, { value: 'hand', label: 'Hand signals' }, { value: 'both', label: 'Radio and hand signals' }]} />
                </div>
              </Section>

              <Section id="lp-method" title="Method and sequence">
                <Input.TextArea rows={6} disabled={dis} value={d.method || ''} onChange={(e) => set('method', e.target.value)}
                  placeholder={'1. Set up crane on mats, extend outriggers fully.\n2. Fit slings, trial lift 100 mm, check level.\n3. Lift, slew to set-down, lower on packers.'} />
              </Section>

            </>) },
            { key: 'rigging', label: 'Drawings, 3D and capacity', children: (<>
              <Section id="lp-diagram" title="Engineering drawings" note="Side view, 3D model and plan view, all drawn to scale from this plan: machine, boom or jib, hook, slings and angles, load, exclusion zone and power line. Anything not entered yet is drawn with an assumption and listed under the drawing. Use full screen for the CAD tools and the what-if panel.">
                <div className="lp-row">
                  <Num label="Lift height (load bottom)" unit="m" path="crane.lift_height_m" data={d} set={set} disabled={dis} step={0.5} />
                  <Num label="Pick radius" unit="m" path="crane.pick_radius_m" data={d} set={set} disabled={dis} step={0.5} />
                  <Num label="Set-down radius" unit="m" path="crane.setdown_radius_m" data={d} set={set} disabled={dis} step={0.5} />
                  <Num label="Set-down height" unit="m" path="crane.setdown_height_m" data={d} set={set} disabled={dis} step={0.5} />
                  <Num label="Pick height (load bottom)" unit="m" path="crane.pick_height_m" data={d} set={set} disabled={dis} step={0.5} />
                  <Num label="Travel height while slewing" unit="m" path="crane.travel_height_m" data={d} set={set} disabled={dis} step={0.5}
                    hint={res.lift_path ? `Needed to clear what is drawn: ${res.lift_path.suggested_travel_height_m} m` : null} />
                  <Num label="Minimum clearance" unit="m" path="crane.min_clearance_m" data={d} set={set} disabled={dis} step={0.25} max={10} hint="Default 1 m" />
                  <Sel label="Load on the hook" path="crane.load_orientation" data={d} set={set} disabled={dis}
                    options={[{ value: 'free', label: 'Free to turn (checked as a circle)' }, { value: 'tagline', label: 'Held by tag lines at an angle to the boom' }, { value: 'fixed', label: 'Kept facing one direction (guided)' }]} />
                  {['tagline', 'fixed'].includes(d.crane?.load_orientation) && (
                    <Num label={d.crane?.load_orientation === 'tagline' ? 'Load length to the boom line' : 'Load length direction from its pick position'} unit="°" path="crane.load_angle_deg" data={d} set={set} disabled={dis} max={180}
                      hint="0 = along the boom, 90 = across it (following the slew)" />
                  )}
                  {fam === 'boom' && <Num label="Outrigger spread" unit="m" path="crane.outrigger_spread_m" data={d} set={set} disabled={dis} step={0.5} />}
                  {fam === 'tower' && <Num label="Height under hook (tower)" unit="m" path="crane.tower_height_m" data={d} set={set} disabled={dis} step={0.5} />}
                  {form.equipment_type === 'self_erecting_tower_crane' && <Num label="Outrigger spread" unit="m" path="crane.outrigger_spread_m" data={d} set={set} disabled={dis} step={0.5} />}
                  {form.equipment_type === 'derrick_crane' && <Num label="Mast height" unit="m" path="crane.mast_m" data={d} set={set} disabled={dis} step={0.5} />}
                  {fam === 'overhead' && <Num label="Runway height" unit="m" path="crane.runway_height_m" data={d} set={set} disabled={dis} step={0.5} />}
                  {fam === 'overhead' && <Num label="Bridge span" unit="m" path="crane.span_m" data={d} set={set} disabled={dis} step={0.5} />}
                  {fam === 'hoist' && <Num label="Beam height" unit="m" path="crane.beam_height_m" data={d} set={set} disabled={dis} step={0.5} />}
                </div>
                <LiftWorkspace plan={plan} form={form} res={res} set={set} update={update} disabled={dis} meta={meta} />
              </Section>
              <Section id="lp-slew" title="Capacity around the slew" note="With a library crane, capacity is checked every 2° from pick to set-down, using the front, side and rear charts. Draw the crane, pick and set-down in the plan view (set the crane's front direction there), or type the bearings here.">
                <div className="lp-row">
                  <Num label="Crane front points to (bearing)" unit="°" path="crane.heading_deg" data={d} set={set} disabled={dis} max={360}
                    hint={res.drawing?.heading != null ? `Drawing: ${res.drawing.heading}°` : '0 = up the drawing (north)'} />
                  <Num label="Pick bearing" unit="°" path="crane.pick_bearing_deg" data={d} set={set} disabled={dis} max={360}
                    hint={res.drawing?.pick_bearing != null ? `Drawing: ${res.drawing.pick_bearing}°` : null} />
                  <Num label="Set-down bearing" unit="°" path="crane.setdown_bearing_deg" data={d} set={set} disabled={dis} max={360}
                    hint={res.drawing?.setdown_bearing != null ? `Drawing: ${res.drawing.setdown_bearing}°` : null} />
                  <Sel label="Slew direction" path="crane.slew_dir" data={d} set={set} disabled={dis}
                    options={[{ value: 'short', label: 'Shortest way' }, { value: 'cw', label: 'Clockwise' }, { value: 'ccw', label: 'Anticlockwise' }]} />
                </div>
                {!d.crane?.model_id ? <Alert type="info" showIcon message="Choose a crane from the library (Plan tab, section 3) to check every slew zone." /> : (
                  <div className="lp-slew">
                    <div>
                      <h3 className="cl-h4">All round the crane at {res.governing_radius_m ?? '-'} m{res.deflection_pct ? ` (+${res.deflection_pct} % deflection)` : ''}</h3>
                      <CapacityRose rose={res.rose} slew={res.slew} load={res.gross_t} heading={res.slew?.heading ?? d.crane?.heading_deg ?? res.drawing?.heading ?? 0} zones={res.model?.zones || []} />
                    </div>
                    <div>
                      <h3 className="cl-h4">Capacity used along the slew</h3>
                      {res.slew ? <SlewProfile slew={res.slew} /> : <p className="lp-muted">Enter the bearings (or draw the crane, pick and set-down) to see the slew profile.</p>}
                      {craneFull && (() => {
                        const cfg = (craneFull.configs_full || []).find((c) => c.id === d.crane?.model_config);
                        const zn = (res.slew?.worst?.zone || '').split('/')[0] || (cfg?.zones || [])[0]?.name;
                        return cfg ? (
                          <>
                            <h3 className="cl-h4">Chart used ({zn === '360' ? 'all round' : `over the ${zn}`})</h3>
                            <CapacityCurves config={cfg} zone={zn} boom={Number(d.crane?.boom_m) || null} radius={res.governing_radius_m != null ? res.governing_radius_m * (1 + (res.deflection_pct || 0) / 100) : null} load={res.gross_t} height={240} />
                            <details className="lp-details"><summary>Show the full chart table (this plan highlighted)</summary>
                              <ChartHeat config={cfg} zone={zn} boom={Number(d.crane?.boom_m) || null} radius={res.governing_radius_m != null ? res.governing_radius_m * (1 + (res.deflection_pct || 0) / 100) : null} />
                            </details>
                          </>
                        ) : null;
                      })()}
                    </div>
                  </div>
                )}
              </Section>
              <Section id="lp-capacity" title="Load against capacity" note="Every item that carries the load, checked against its own rating.">
                <LoadMeters meters={res.meters} />
                <OverloadPanel overload={res.overload} drop={res.drop} />
              </Section>
              <Section id="lp-picks" title="Pick schedule" note="Several picks with this crane set-up (steel, precast, plant items). Each pick is checked at the larger of its pick and set-down radius.">
                <PickSchedule value={d.picks} onChange={(v) => set('picks', v)} crane={d.crane} disabled={dis} hookBlock={d.rigging?.hook_block_t} rigging={d.rigging?.rigging_t} />
              </Section>
              <Section id="lp-chart" title="Load chart">
                <LoadChartEditor chart={d.crane?.chart} onChange={(c) => set('crane.chart', c)} disabled={dis} steps={res.steps} />
              </Section>
            </>) },
            { key: 'hazards', label: `Hazards and risk${(d.hazards || []).length ? ` (${d.hazards.length})` : ''}`, children: (
              <Section id="lp-hazards" title="Hazards and risk assessment"><HazardsEditor planId={plan.id} hazards={d.hazards} onChange={(h) => set('hazards', h)} disabled={dis} /></Section>
            ) },
            { key: 'permits', label: 'Permits', children: (
              <Section id="lp-permits" title="Lifting permits"><PermitsPanel plan={plan} meta={meta} onChanged={load} /></Section>
            ) },
            { key: 'live', label: `On the day${liveState && liveState.state !== 'ok' ? ' !' : ''}`, children: (
              <Section id="lp-live" title="On the day: live readings and set-up" note="Wind, actual weight and the crane computer, checked against this plan as they come in.">
                <LiftLive plan={plan} onChanged={load} />
              </Section>
            ) },
            { key: 'docs', label: 'Documents and files', children: (<>
              <Section id="lp-docs" title="Documents for this lift"><DocumentsPanel plan={plan} meta={meta} /></Section>
              <Section id="lp-files" title="Drawings and documents" note="Site drawings, load charts, certificates and photos. PDF drawings can be used as the drawing background.">
                {!['completed', 'stopped', 'cancelled'].includes(plan.status) && (
                  <div className="lp-up">
                    <Select value={upKind} onChange={setUpKind} options={meta.file_kinds.map((k) => ({ value: k.key, label: k.label }))} style={{ width: 170 }} aria-label="File type" />
                    <Upload customRequest={uploadFile} showUploadList={false} accept=".pdf,.png,.jpg,.jpeg,.webp"><Button icon={<UploadOutlined />}>Upload</Button></Upload>
                    <span className="lp-muted">PDF, PNG, JPG or WEBP up to 20 MB</span>
                  </div>
                )}
                {(plan.files || []).length === 0 ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No files yet" /> : (
                  <ul className="lp-files">
                    {plan.files.map((f) => (
                      <li key={f.id}>
                        <Tag>{f.kind_label}</Tag><span className="lp-fname">{f.name}</span>
                        <span className="lp-muted">{f.size ? `${Math.max(1, Math.round(f.size / 1024))} KB` : ''}</span>
                        <Button size="small" icon={<EyeOutlined />} onClick={() => openFile(f)}>View</Button>
                        <Button size="small" icon={<DownloadOutlined />} onClick={() => download(f)} aria-label={`Download ${f.name}`} />
                        {canEdit && (f.has_preview || /^image\//.test(f.mime)) && (
                          <Button size="small" onClick={() => update({ drawing: { ...form.drawing, background: { file_id: f.id, x: -25, y: -20, w: 50, opacity: 0.6 } } })}>Use as drawing background</Button>
                        )}
                        {!['completed', 'stopped', 'cancelled'].includes(plan.status) && <Button size="small" danger icon={<DeleteOutlined />} onClick={() => delFile(f)} aria-label={`Remove ${f.name}`} />}
                      </li>
                    ))}
                  </ul>
                )}
              </Section>

            </>) },
            { key: 'weather', label: 'Weather and AI', children: (<>
              <Section id="lp-ai" title="AI review"><AIReviewPanel plan={plan} onBeforeRun={dirty ? () => save(true) : null} /></Section>
              <Section id="lp-weather" title="Weather and air on the day"><LiftWeatherPanel plan={plan} /></Section>
            </>) },
            { key: 'history', label: 'History', children: (<>
              <Section id="lp-revs" title="Revisions" note="A new revision is made each time the plan is approved. Printed plans carry the revision and a QR code to this page.">
                {(plan.revisions || []).length === 0 ? <p className="lp-muted">No revision yet: Rev A is made when the plan is first approved.</p> : (
                  <table className="lt-table">
                    <thead><tr><th>Rev</th><th>Approved</th><th>By</th><th>Note</th><th>Total lifted</th><th>Capacity used</th><th aria-label="Compare" /></tr></thead>
                    <tbody>
                      {plan.revisions.slice().reverse().map((rv) => (
                        <tr key={rv.rev}>
                          <td><b>Rev {rv.rev}</b>{rv.rev === plan.current_rev ? <Tag color="geekblue" style={{ marginLeft: 6 }}>current</Tag> : null}</td>
                          <td>{rv.created_at ? new Date(`${rv.created_at}Z`).toLocaleString() : ''}</td><td>{rv.by || '-'}</td><td>{rv.reason || '-'}</td>
                          <td>{rv.figures?.gross_t ?? '-'} t</td><td>{rv.figures?.utilization_pct ?? '-'} %</td>
                          <td><Button size="small" onClick={() => openRev(rv.rev)}>Compare with now</Button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </Section>
              {(plan.checklist?.answers || plan.completed_at) && (
                <Section id="lp-run" title="On the day">
                  {plan.checklist?.answers && (
                    <p>Pre-lift check done{plan.started_by_name ? ` by ${plan.started_by_name}` : ''}{plan.started_at ? ` on ${new Date(plan.started_at + 'Z').toLocaleString()}` : ''}.
                      Wind at start {plan.wind_at_start} m/s. Briefed: {(plan.briefing?.attendees || []).join(', ')}.</p>
                  )}
                  {plan.completed_at && <p><b>{plan.outcome === 'stopped' ? 'Stopped' : 'Completed'}</b>{plan.near_miss ? ' - near miss reported' : ''}. {plan.completion_note}</p>}
                </Section>
              )}

              <Section id="lp-log" title="History">
                <ul className="lp-log">{(plan.log || []).map((l, i) => <li key={i}><span className="lp-muted">{new Date(l.at + 'Z').toLocaleString()}</span> {l.text}{l.by ? ` - ${l.by}` : ''}</li>)}</ul>
              </Section>
            </>) },
          ]} />
        </div>

        <aside className="lp-side" aria-label="Live checks">
          <div className="lp-card">
            <h2>Capacity</h2>
            {util != null ? (
              <>
                <Progress type="dashboard" percent={Math.min(100, Math.round(util))} format={() => `${util}%`} size={130}
                  status={util > utilMax ? 'exception' : 'normal'} strokeColor={util > utilMax ? '#c0392b' : util > 90 ? '#d97706' : util > 75 ? '#f59e0b' : '#16a34a'} />
                {res.utilization2_pct != null && <p className="lp-muted">Crane 2: {res.utilization2_pct}% · crane 1 share {res.share1_pct}%</p>}
              </>
            ) : <p className="lp-muted">Enter the weight and the rated capacity.</p>}
            <dl className="lp-nums">
              <dt>Load (with contingency)</dt><dd>{res.load_t ?? '-'} t</dd>
              <dt>Hook block + rigging</dt><dd>{res.hook_t != null ? Math.round((res.hook_t + res.rigging_t) * 1000) / 1000 : '-'} t</dd>
              <dt>Total lifted</dt><dd><b>{res.gross_t ?? '-'} t</b></dd>
              {res.sling_assembly_t != null && <><dt>Sling assembly rating</dt><dd>{res.sling_assembly_t} t</dd></>}
              {res.ground_kpa != null && <><dt>Ground pressure</dt><dd>{res.ground_kpa} kPa</dd></>}
              {res.wind_limit_ms != null && <><dt>Wind limit for this lift</dt><dd>{res.wind_limit_ms} m/s</dd></>}
              {res.drawing?.max_radius_m != null && <><dt>Largest radius on drawing</dt><dd>{res.drawing.max_radius_m} m</dd></>}
            </dl>
          </div>
          <div className="lp-card">
            <h2>Load against capacity</h2>
            <LoadMeters meters={res.meters} />
            {(res.overload || []).length > 0 && <Button size="small" danger onClick={() => setTab('rigging')}>What to expect if overloaded</Button>}
          </div>
          <div className="lp-card">
            <h2>Category: <Tag color={catColor}>{catLabel}</Tag></h2>
            {[...(res.reasons?.critical || []), ...(res.reasons?.complex || [])].length ? (
              <ul className="lp-list">{[...(res.reasons?.critical || []), ...(res.reasons?.complex || [])].map((r) => <li key={r}>{r}</li>)}</ul>
            ) : <p className="lp-muted">No complex or critical factors.</p>}
          </div>
          <div className="lp-card">
            <h2>Checks {stops.length ? <Tag color="red">{stops.length} stop</Tag> : null}</h2>
            {(res.checks || []).length ? (
              <ul className="lp-checks">
                {res.checks.map((c, i) => <li key={i} className={`lp-c-${c.level}`}>{LEVEL_ICON[c.level]}<span>{c.text}{c.ref && <small>{c.ref}</small>}</span></li>)}
              </ul>
            ) : <p className="lp-muted">Checks appear as you fill in the plan.</p>}
            {(res.missing || []).length > 0 && (
              <div className="lp-missing"><b>Still needed</b><ul className="lp-list">{res.missing.map((m) => <li key={m}>{m}</li>)}</ul></div>
            )}
            {res.can_approve && <Alert type="success" showIcon message="Ready to send for approval" />}
          </div>
          {(res.standards || []).length > 0 && (
            <div className="lp-card">
              <h2>Standards that apply</h2>
              <div className="lp-stds">{res.standards.map((x) => <Tag key={x}>{x}</Tag>)}</div>
              <p className="lp-muted">Typical references for this machine. Your country's law and the maker's manual come first.</p>
            </div>
          )}
          <p className="lp-disclaimer">These checks use the numbers you enter. They do not replace the crane maker's load chart or a competent person's judgement.</p>
        </aside>
      </div>

      <Modal open={tplOpen} title="Save as a company template" okText="Save" onOk={saveTemplate} onCancel={() => setTplOpen(false)}>
        <p className="lp-muted">The set-up, method and hazards are kept. People, the crane picked from the library and the bearings are left out.</p>
        <Input value={tplName} maxLength={160} onChange={(e) => setTplName(e.target.value)} placeholder="Template name" />
      </Modal>
      <Modal open={!!revView} title={revView ? `Rev ${revView.rev} compared with the plan now` : ''} footer={null} width="min(900px, 96vw)" onCancel={() => setRevView(null)}>
        {revView && (
          <div className="lp-stack">
            <p className="lp-muted">Rev {revView.rev} approved {revView.created_at ? new Date(`${revView.created_at}Z`).toLocaleString() : ''}{revView.reason ? ` - ${revView.reason}` : ''}. Current revision: Rev {revView.current_rev}.</p>
            <table className="lt-table">
              <thead><tr><th>Figure</th><th>Rev {revView.rev}</th><th>Now</th></tr></thead>
              <tbody>
                {Object.entries(revView.snapshot.figures || {}).map(([k, v]) => (
                  <tr key={k} className={String(v) !== String(revView.figures_now[k]) ? 'lr-changed' : ''}><td>{k.replace(/_/g, ' ')}</td><td>{v ?? '-'}</td><td>{revView.figures_now[k] ?? '-'}</td></tr>
                ))}
              </tbody>
            </table>
            <h4 className="cl-h4">{revView.changes.length ? `${revView.changes.length} changed field${revView.changes.length > 1 ? 's' : ''}` : 'No fields changed'}</h4>
            {revView.changes.length > 0 && (
              <div className="ll-table-wrap">
                <table className="lt-table">
                  <thead><tr><th>Field</th><th>Was</th><th>Now</th></tr></thead>
                  <tbody>{revView.changes.map((c) => <tr key={c.field}><td>{c.field.replace(/^data\./, '').replace(/\./g, ' > ').replace(/_/g, ' ')}</td><td>{c.was == null ? '-' : String(c.was).slice(0, 120)}</td><td>{c.now == null ? '-' : String(c.now).slice(0, 120)}</td></tr>)}</tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </Modal>
      <ApproveModal open={modal === 'approve'} busy={busy === 'approve'} onClose={() => setModal('')} onAct={(dec, note) => act('approve', { decision: dec, note }, dec === 'approve' ? 'Approved' : 'Returned')} critical={plan.category === 'critical'} />
      <StartModal open={modal === 'start'} busy={busy === 'start'} items={plan.checklist_items || []} people={meta.people} windLimit={res.wind_limit_ms}
        problems={problems} onClose={() => { setModal(''); setProblems([]); setError(''); }} onStart={(body) => act('start', body, 'Lift started')} />
      <FinishModal open={modal === 'finish'} busy={busy === 'complete'} onClose={() => setModal('')} onFinish={(body) => act('complete', body, 'Lift closed')} />
      <Modal open={modal === 'cancel'} title="Cancel this lift plan?" okText="Cancel the plan" okButtonProps={{ danger: true }} cancelText="Keep"
        onCancel={() => setModal('')} onOk={() => act('cancel', { reason: document.getElementById('lp-cancel-reason')?.value }, 'Cancelled')}>
        <Input.TextArea id="lp-cancel-reason" rows={3} placeholder="Reason (optional)" />
      </Modal>
      <Modal open={!!viewer} title={viewer?.name} footer={null} onCancel={closeViewer} width="min(1100px, 96vw)" destroyOnClose>
        {viewer && (/^image\//.test(viewer.mime) ? <img src={viewer.url} alt={viewer.name} className="lp-viewimg" />
          : <iframe title={viewer.name} src={viewer.url} className="lp-viewpdf" />)}
      </Modal>
    </div>
  );
}

function ApproveModal({ open, busy, onClose, onAct, critical }) {
  const [note, setNote] = useState('');
  return (
    <Modal open={open} title="Review lift plan" onCancel={onClose} footer={[
      <Button key="r" onClick={() => onAct('return', note)} loading={busy}>Return for changes</Button>,
      <Button key="a" type="primary" onClick={() => onAct('approve', note)} loading={busy}>Approve</Button>,
    ]}>
      {critical && <Alert type="warning" showIcon className="lp-alert" message="Critical lift: check the method, the drawing and the people named before you approve." />}
      <Input.TextArea rows={4} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note to the planner (needed when you return the plan)" />
    </Modal>
  );
}

function StartModal({ open, busy, items, people, windLimit, problems, onClose, onStart }) {
  const [answers, setAnswers] = useState({});
  const [wind, setWind] = useState(null);
  const [attendees, setAttendees] = useState([]);
  const [notes, setNotes] = useState('');
  const all = items.every((it) => answers[it.key]);
  return (
    <Modal open={open} title="Pre-lift check and briefing" width="min(760px, 96vw)" onCancel={onClose} okText="Start lift" confirmLoading={busy}
      okButtonProps={{ disabled: !all || wind == null || !attendees.length }} onOk={() => onStart({ answers, wind_now_ms: wind, attendees, notes })}>
      <p className="lp-note">Answer every item on site, just before the lift. Items marked * must be "Yes".</p>
      <Button size="small" icon={<PlusOutlined />} onClick={() => setAnswers(Object.fromEntries(items.map((it) => [it.key, 'yes'])))}>All yes</Button>
      <ol className="lp-cl">
        {items.map((it) => (
          <li key={it.key}>
            <span>{it.text}{it.critical ? ' *' : ''}</span>
            <Radio.Group size="small" value={answers[it.key]} onChange={(e) => setAnswers({ ...answers, [it.key]: e.target.value })} optionType="button" buttonStyle="solid"
              options={[{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }, { value: 'na', label: 'N/A', disabled: it.critical }]} />
          </li>
        ))}
      </ol>
      <div className="lp-row">
        <label className="lp-f"><span>Wind measured now (m/s)</span><InputNumber min={0} max={80} step={0.5} value={wind} onChange={setWind} style={{ width: '100%' }} />
          {windLimit != null && <small>Limit for this lift: {windLimit} m/s</small>}</label>
        <label className="lp-f lp-wide"><span>People briefed</span>
          <Select mode="tags" value={attendees} onChange={setAttendees} placeholder="Type names or pick people" options={people.map((p) => ({ value: p.name, label: p.name }))} /></label>
      </div>
      <Input.TextArea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Briefing notes (optional)" />
      {problems.length > 0 && <Alert className="lp-alert" type="error" showIcon message="Not ready" description={<ul className="lp-list">{problems.map((p) => <li key={p}>{p}</li>)}</ul>} />}
    </Modal>
  );
}

function FinishModal({ open, busy, onClose, onFinish }) {
  const [outcome, setOutcome] = useState('completed');
  const [nearMiss, setNearMiss] = useState(false);
  const [note, setNote] = useState('');
  const needNote = outcome === 'stopped' || nearMiss;
  return (
    <Modal open={open} title="Finish the lift" onCancel={onClose} okText="Close the lift" confirmLoading={busy} okButtonProps={{ disabled: needNote && !note.trim() }}
      onOk={() => onFinish({ outcome, near_miss: nearMiss, note })}>
      <Radio.Group value={outcome} onChange={(e) => setOutcome(e.target.value)} options={[{ value: 'completed', label: 'Completed as planned' }, { value: 'stopped', label: 'Stopped' }]} />
      <div style={{ margin: '12px 0' }}><Checkbox checked={nearMiss} onChange={(e) => setNearMiss(e.target.checked)}>Something went wrong or nearly did (near miss)</Checkbox></div>
      <Input.TextArea rows={4} value={note} onChange={(e) => setNote(e.target.value)} placeholder={needNote ? 'What happened? (needed)' : 'Notes and lessons (optional)'} />
      {nearMiss && <p className="lp-note">Supervisors are alerted straight away. Also report it in Incidents so it is investigated.</p>}
    </Modal>
  );
}
