// Lifting operations hub: lift plan register, quick calculators, and a link to the cranes / lifting gear register.
// Plans open at /lifting/:id (LiftPlanPage).
import React, { useEffect, useState } from 'react';
import { useHistory, useLocation } from 'react-router-dom';
import { Alert, Button, Drawer, Empty, Input, Modal, Select, Spin, Tag } from 'antd';
import {
  AppstoreOutlined, CalculatorOutlined, MenuOutlined, PlusOutlined, DashboardOutlined, GoldOutlined, LinkOutlined, ColumnHeightOutlined, CloudOutlined, ThunderboltOutlined, ToolOutlined, DatabaseOutlined, IdcardOutlined, FileAddOutlined, SearchOutlined, SafetyCertificateOutlined, FileProtectOutlined, FilePdfOutlined, NodeIndexOutlined, ApartmentOutlined, OrderedListOutlined, RotateRightOutlined,
} from '@ant-design/icons';
import HoverNav, { NavList } from '../../components/nav/HoverNav';
import api from '../../services/api';
import { STATUS, CATEGORY } from './LiftPlanPage';
import CraneLibrary from './CraneLibrary';
import { CardsRegister, TemplatesPage } from './LiftAdmin';
import QuickStart from './QuickStart';
import { WeightTool, RiggingTool, GroundTool, WindTool, PowerTool, CapacityTool, normalizeMeta } from './LiftTools';
import { OffCentreTool, SpreaderTool, PickScheduleTool, TailingTool } from './LiftRigging';
import SitePicker from '../../components/enterprise/SitePicker';
import '../Modules/environmentalShell.css';
import './lifting.css';
import { errData } from './errors';

const GROUPS = [
  { key: 'plans', label: 'Lift plans', icon: <AppstoreOutlined /> },
  {
    key: 'g-tools', label: 'Calculators', icon: <CalculatorOutlined />, items: [
      { key: 'capacity', label: 'Capacity check', hint: 'Load, hook block and rigging against the chart', icon: <DashboardOutlined /> },
      { key: 'weight', label: 'Weight and centre of gravity', hint: 'From material and shape', icon: <GoldOutlined /> },
      { key: 'rigging', label: 'Slings and rigging', hint: 'Sling angles and assembly rating', icon: <LinkOutlined /> },
      { key: 'offcentre', label: 'Off-centre load', hint: 'Leg loads and sling lengths when the CoG is off centre', icon: <NodeIndexOutlined /> },
      { key: 'spreader', label: 'Spreader / lifting beam', hint: 'End loads, top slings, compression or bending', icon: <ApartmentOutlined /> },
      { key: 'picks', label: 'Pick schedule', hint: 'Many picks with one crane set-up', icon: <OrderedListOutlined /> },
      { key: 'tailing', label: 'Tailing / upending', hint: 'Two cranes turning a vessel or column upright', icon: <RotateRightOutlined /> },
      { key: 'ground', label: 'Ground bearing pressure', hint: 'Outrigger mats against the ground', icon: <ColumnHeightOutlined /> },
      { key: 'wind', label: 'Wind on the load', hint: 'Lower wind limit for big, light loads', icon: <CloudOutlined /> },
      { key: 'power', label: 'Power line distances', hint: 'Minimum clearance by voltage', icon: <ThunderboltOutlined /> },
    ],
  },
  {
    key: 'g-control', label: 'Permits and safety', icon: <SafetyCertificateOutlined />, items: [
      { key: 'permits', label: 'Lifting permits', hint: 'All permits, by status', icon: <FileProtectOutlined /> },
      { key: 'safety', label: 'Safety instructions', hint: 'Golden rules, machine rules, hand signals', icon: <SafetyCertificateOutlined /> },
      { key: 'templates', label: 'Blank templates', hint: 'Method statement, checklists, logs', icon: <FilePdfOutlined /> },
      { key: 'plan-templates', label: 'Lift plan templates', hint: 'Start a plan already filled in for common lifts', icon: <FileAddOutlined /> },
    ],
  },
  {
    key: 'g-cranes', label: 'Cranes and gear', icon: <ToolOutlined />, items: [
      { key: 'cranes', label: 'Crane library and load charts', hint: "Each crane with the maker's charts, used by every plan", icon: <DatabaseOutlined /> },
      { key: 'cards', label: 'Competence cards', hint: 'Operator, rigger and signaller cards, checked on the lift date', icon: <IdcardOutlined /> },
      { key: 'equipment', label: 'Equipment register', hint: 'Certificates and inspections of cranes and lifting gear', icon: <ToolOutlined /> },
    ],
  },
];
const PSTAT = { draft: ['Draft', 'default'], issued: ['Issued', 'blue'], active: ['ACTIVE', 'green'], suspended: ['Suspended', 'orange'], closed: ['Closed', 'default'], cancelled: ['Cancelled', 'default'] };

function PermitRegister() {
  const history = useHistory();
  const [rows, setRows] = useState(null);
  useEffect(() => { api.get('/lifting/permits').then((r) => setRows(Array.isArray(r?.data?.data) ? r.data.data : [])).catch(() => setRows([])); }, []);
  if (rows === null) return <div className="lp-loading"><Spin /></div>;
  if (!rows.length) return <div className="lt-card"><Empty description="No lifting permits yet. Open a lift plan and use its Permits tab." /></div>;
  return (
    <ul className="lr-list">
      {rows.map((t) => {
        const [sl, sc] = PSTAT[t.status] || [t.status, 'default'];
        return (
          <li key={t.id}>
            <button type="button" className="lr-item" onClick={() => history.push(`/lifting/${t.plan_id}`)}>
              <span className="lr-ref">{t.number}</span>
              <span className="lr-main"><b>{t.label}</b><span>{t.plan_ref} {t.plan_title}{t.site ? ` · ${t.site}` : ''}{t.valid_to ? ` · valid to ${new Date(t.valid_to).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}` : ''}</span></span>
              <span className="lr-tags"><Tag color={sc}>{sl}</Tag></span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

const FAMILY_LABEL = { boom: 'Mobile, crawler, loader, pick-and-carry, spider, derrick, floating, offshore and port cranes', tower: 'Tower cranes (hammerhead, flat-top, luffing, self-erecting)', overhead: 'Overhead and gantry cranes',
  telehandler: 'Telehandlers', forklift: 'Forklifts', hoist: 'Hoists, chain blocks and vacuum lifters', jacking: 'Jacking and skidding' };

function SafetyInstructions({ meta }) {
  return (
    <div className="si">
      <div className="lt-card">
        <h2>Golden rules of lifting</h2>
        <ol className="si-rules">{(meta.golden_rules || []).map((r) => <li key={r}>{r}</li>)}</ol>
      </div>
      <div className="lt-card">
        <h2>Rules for each machine</h2>
        <div className="si-grid">
          {Object.entries(meta.machine_instructions || {}).map(([k, list]) => (
            <div key={k}><h3>{FAMILY_LABEL[k] || k}</h3><ul>{list.map((x) => <li key={x}>{x}</li>)}</ul></div>
          ))}
        </div>
      </div>
      <div className="lt-card">
        <h2>Machines covered and the standards for each</h2>
        <p className="lp-muted">Every machine below has its own drawing, 3D model, checks and pre-lift checklist in a lift plan. Your country's law and the maker's manual come first.</p>
        <div className="si-machines">
          {(meta.equipment_types || []).map((t) => (
            <div key={t.key} className="si-machine">
              <h3>{t.label}</h3>
              <small className="lp-muted">{t.group}{t.ground ? ' · sits on outriggers, tracks or pads' : ''}{t.rcl ? ' · rated capacity limiter' : ''}</small>
              {(meta.type_instructions || {})[t.key] && <ul>{meta.type_instructions[t.key].map((x) => <li key={x}>{x}</li>)}</ul>}
              <div className="lp-stds">{((meta.standards || {})[t.key] || []).map((x) => <Tag key={x}>{x}</Tag>)}</div>
            </div>
          ))}
        </div>
        {(meta.common_standards || []).length > 0 && <p className="lp-muted">For every lift: {meta.common_standards.join(' · ')}.</p>}
      </div>
      <div className="lt-card">
        <h2>Crane hand signals</h2>
        <table className="lt-table si-table"><thead><tr><th>Signal</th><th>How to give it</th></tr></thead>
          <tbody>{(meta.hand_signals || []).map((x) => <tr key={x.signal}><td><b>{x.signal}</b></td><td>{x.how}</td></tr>)}</tbody></table>
        <p className="lp-muted">One signaller at a time. Agree the signals before the lift. Anyone may give the emergency stop.</p>
      </div>
    </div>
  );
}

function Templates({ meta }) {
  const [busy, setBusy] = useState('');
  const get = async (k, label) => {
    setBusy(k);
    try {
      const r = await api.get(`/lifting/templates/${k}`, { responseType: 'blob' });
      const url = URL.createObjectURL(r.data); const a = document.createElement('a'); a.href = url; a.download = `${label.replace(/\W+/g, '_')}.pdf`;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch (e) { /* shown by the button state */ } finally { setBusy(''); }
  };
  return (
    <div className="lt-card">
      <h2>Blank templates</h2>
      <p className="lp-note">For printing or for lifts planned outside the app. Inside a lift plan, the same documents come filled in (Documents tab).</p>
      <div className="dl-grid">
        {(meta.doc_templates || []).filter((d) => d.key !== 'lift_plan').map((d) => (
          <button key={d.key} type="button" className="dl-card" disabled={!!busy} onClick={() => get(d.key, d.label)}>
            <FilePdfOutlined aria-hidden="true" /><span><b>{d.label}</b><small>{d.hint}</small></span>{busy === d.key && <Spin size="small" />}
          </button>
        ))}
      </div>
    </div>
  );
}
const TOOLS = { capacity: CapacityTool, weight: WeightTool, rigging: RiggingTool, offcentre: OffCentreTool, spreader: SpreaderTool, picks: PickScheduleTool, tailing: TailingTool, ground: GroundTool, wind: WindTool, power: PowerTool,
  permits: PermitRegister, safety: SafetyInstructions, templates: Templates, cranes: CraneLibrary, cards: CardsRegister, 'plan-templates': TemplatesPage };
const tabOf = (search) => { const t = new URLSearchParams(search).get('tab'); return TOOLS[t] ? t : 'plans'; };
// planned_start is the site's local time as typed (no timezone), so show it as it is.
const fmt = (iso) => (iso ? new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : 'Not set');

function NewPlan({ open, meta, template, onClose, onCreated }) {
  const [v, setV] = useState({ title: '', equipment_type: 'mobile_crane', lift_method: 'single', site: '', planned_start: '', industry: undefined });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [tpls, setTpls] = useState([]);
  const pick = (t) => setV((o) => (t ? { ...o, template: t.key, equipment_type: t.equipment_type, lift_method: t.lift_method, industry: t.industry || o.industry }
    : { ...o, template: undefined }));
  useEffect(() => {
    if (!open) return;
    api.get('/lifting/plan-templates').then((r) => setTpls(r.data.data || [])).catch(() => setTpls([]));
    setV({ title: '', equipment_type: 'mobile_crane', lift_method: 'single', site: '', planned_start: '', industry: undefined });
    if (template) pick(template);
  }, [open, template]); // eslint-disable-line
  const chosen = tpls.find((t) => t.key === v.template);
  const create = async () => {
    if (!v.title.trim()) { setErr('Give the lift a title.'); return; }
    setBusy(true); setErr('');
    try {
      const r = await api.post('/lifting', { ...v, planned_start: v.planned_start || null });
      onCreated(r.data.data.id);
    } catch (e) { setErr(errData(e).error || 'Could not create the plan.'); } finally { setBusy(false); }
  };
  return (
    <Modal open={open} title="New lift plan" okText="Create and open" confirmLoading={busy} onOk={create} onCancel={onClose}>
      <div className="lp-stack">
        <label className="lp-f"><span>Start from a template (optional)</span>
          <Select allowClear showSearch optionFilterProp="label" value={v.template} placeholder="Blank plan" onChange={(k) => pick(tpls.find((t) => t.key === k))}
            options={[{ label: 'Company templates', options: tpls.filter((t) => t.company).map((t) => ({ value: t.key, label: t.label })) },
              { label: 'Built-in templates', options: tpls.filter((t) => !t.company).map((t) => ({ value: t.key, label: t.label })) }].filter((g) => g.options.length)} /></label>
        {chosen && <Alert type="info" showIcon message={chosen.label} description={`${chosen.description} The method, likely hazards and set-up are filled in; enter the weights, capacity and radius for this job.`} />}
        <label className="lp-f"><span>What are you lifting?</span><Input autoFocus value={v.title} placeholder="e.g. Lift pump skid onto plinth P-3" onChange={(e) => setV({ ...v, title: e.target.value })} /></label>
        <label className="lp-f"><span>Lifting equipment</span>
          <Select value={v.equipment_type} showSearch optionFilterProp="label" onChange={(x) => setV({ ...v, equipment_type: x })}
            options={Object.entries((meta?.equipment_types || []).reduce((g, t) => ({ ...g, [t.group]: [...(g[t.group] || []), t] }), {}))
              .map(([grp, list]) => ({ label: grp, options: list.map((t) => ({ value: t.key, label: t.label })) }))} /></label>
        <label className="lp-f"><span>Lift method</span><Select value={v.lift_method} onChange={(x) => setV({ ...v, lift_method: x })}
          options={[{ value: 'single', label: 'Single crane / machine' }, { value: 'tandem', label: 'Tandem (two cranes)' }, { value: 'personnel', label: 'Lifting people (basket)' }]} /></label>
        <div className="lp-row">
          <label className="lp-f"><span>Site</span><SitePicker value={v.site} onChange={(x) => setV({ ...v, site: x })} aria-label="Site" /></label>
          <label className="lp-f"><span>Industry</span><Select allowClear placeholder="Choose" value={v.industry} onChange={(x) => setV({ ...v, industry: x })}
            options={(meta?.industries || []).map((x) => ({ value: x.key, label: x.label }))} /></label>
        </div>
        <label className="lp-f"><span>Planned start</span><Input type="datetime-local" value={v.planned_start} onChange={(e) => setV({ ...v, planned_start: e.target.value })} /></label>
        {err && <Alert type="error" showIcon message={err} />}
      </div>
    </Modal>
  );
}

function Register({ meta, onNew, onQuick }) {
  const history = useHistory();
  const [rows, setRows] = useState(null);
  const [stats, setStats] = useState({});
  const [status, setStatus] = useState('open');
  const [q, setQ] = useState('');
  const [err, setErr] = useState('');
  useEffect(() => {
    let alive = true;
    const t = setTimeout(async () => {
      try {
        const r = await api.get('/lifting', { params: { status, q: q || undefined } });
        if (alive) { setRows(Array.isArray(r?.data?.data) ? r.data.data : []); setStats(r?.data?.stats || {}); setErr(''); }
      } catch (e) { if (alive) { setRows([]); setErr('Could not load lift plans.'); } }
    }, q ? 300 : 0);
    return () => { alive = false; clearTimeout(t); };
  }, [status, q]);
  const kpis = [
    ['Open plans', stats.open], ['Waiting for approval', stats.awaiting_approval], ['Critical, open', stats.critical_open],
    ['Lifts today', stats.today], ['In progress', stats.in_progress], ['Near misses (90 days)', stats.near_misses_90d],
  ];
  return (
    <div className="ev-section">
      <div className="lr-kpis">{kpis.map(([l, n]) => <div key={l} className="lr-kpi"><b>{n ?? '-'}</b><span>{l}</span></div>)}</div>
      <div className="lr-bar">
        <Input allowClear prefix={<SearchOutlined />} placeholder="Search title, LP number or site" value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 320 }} />
        <Select value={status} onChange={setStatus} style={{ width: 200 }} aria-label="Status filter"
          options={[{ value: 'open', label: 'Open' }, { value: 'all', label: 'All' }, ...Object.entries(STATUS).map(([k, [l]]) => ({ value: k, label: l }))]} />
        <span className="ld-sp" />
        <Button icon={<ThunderboltOutlined />} onClick={onQuick}>Quick start (5 questions)</Button>
        <Button type="primary" icon={<PlusOutlined />} onClick={onNew}>New lift plan</Button>
      </div>
      {err && <Alert type="error" showIcon message={err} />}
      {rows === null ? <div className="lp-loading"><Spin /></div> : rows.length === 0 ? (
        <div className="lt-card"><Empty description={status === 'open' && !q ? 'No open lift plans yet' : 'Nothing matches'}>
          <Button type="primary" icon={<PlusOutlined />} onClick={onNew}>Plan a lift</Button></Empty></div>
      ) : (
        <ul className="lr-list">
          {rows.map((r) => {
            const [sl, sc] = STATUS[r.status] || [r.status, 'default'];
            const [cl, cc] = CATEGORY[r.category] || ['', 'default'];
            return (
              <li key={r.id}>
                <button type="button" className="lr-item" onClick={() => history.push(`/lifting/${r.id}`)}>
                  <span className="lr-ref">{r.ref}</span>
                  <span className="lr-main"><b>{r.title}</b><span>{r.equipment_label}{r.site ? ` · ${r.site}` : ''} · {fmt(r.planned_start)}</span></span>
                  <span className="lr-util">{r.utilization_pct != null ? `${r.utilization_pct}%` : ''}</span>
                  <span className="lr-tags"><Tag color={cc}>{cl}</Tag><Tag color={sc}>{sl}</Tag>{r.near_miss && <Tag color="red">Near miss</Tag>}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {meta && !meta.equipment.length && (
        <Alert className="lp-alert" type="info" showIcon message="Tip: add your cranes and lifting gear to the equipment register"
          description="Then each lift plan checks their certificates and inspections automatically." action={<Button size="small" onClick={() => history.push('/inspections?tab=equipment')}>Open register</Button>} />
      )}
    </div>
  );
}

export default function LiftingPage() {
  const history = useHistory();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [meta, setMeta] = useState(null);
  const [creating, setCreating] = useState(false);
  const [tpl, setTpl] = useState(null);
  const [quick, setQuick] = useState(false);
  const tab = tabOf(location.search);
  useEffect(() => { api.get('/lifting/meta').then((r) => setMeta(normalizeMeta(r?.data?.data))).catch(() => setMeta(normalizeMeta(null))); }, []);
  const go = (key) => {
    setMenuOpen(false);
    if (key === 'equipment') { history.push('/inspections?tab=equipment'); return; }
    if (key !== tab) history.push(key === 'plans' ? '/lifting' : `/lifting?tab=${key}`);
  };
  const Tool = TOOLS[tab];
  const group = GROUPS.find((g) => g.key === tab || (g.items || []).some((i) => i.key === tab));
  return (
    <div className="ev">
      <div className="ev-head">
        <div className="ev-line">
          <button type="button" className="ev-btn ev-burger" aria-label="Open lifting menu" onClick={() => setMenuOpen(true)}><MenuOutlined /></button>
          <div className="ev-title">
            <h1>Lifting and rigging</h1>
            <span>{tab === 'plans' ? 'Lift plans, rigging diagrams, load and capacity checks, permits and documents for every crane and lifting machine' : `Lifting / ${group?.label || ''}`}</span>
          </div>
        </div>
        <div className="ev-nav"><HoverNav groups={GROUPS} active={tab} onSelect={(g) => go(g.key)} label="Lifting sections" /></div>
      </div>
      <Drawer title="Lifting operations" placement="left" open={menuOpen} onClose={() => setMenuOpen(false)} width={300} rootClassName="hn-drawer">
        <NavList groups={GROUPS} active={tab} onSelect={(g) => go(g.key)} label="Lifting sections" />
      </Drawer>
      {Tool ? (meta ? <Tool meta={meta} onUse={(t) => { setTpl(t); setCreating(true); }} /> : <div className="lp-loading"><Spin /></div>)
        : <Register meta={meta} onNew={() => { setTpl(null); setCreating(true); }} onQuick={() => setQuick(true)} />}
      <QuickStart open={quick} meta={meta} onClose={() => setQuick(false)} onCreated={(r) => { setQuick(false); history.push(`/lifting/${r.id}`); }} />
      <NewPlan open={creating} meta={meta} template={tpl} onClose={() => setCreating(false)} onCreated={(id) => { setCreating(false); history.push(`/lifting/${id}`); }} />
    </div>
  );
}
