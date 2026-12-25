// Crane library: the company's cranes with their load charts, pasted from the maker's chart (Excel, CSV or PDF table).
// Plans pick a crane + configuration + boom length; the server reads the chart with conservative rules.
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Drawer, Empty, Input, InputNumber, Modal, Popconfirm, Segmented, Select, Spin, Tabs, Tag, Upload, message } from 'antd';
import { PlusOutlined, CheckCircleFilled, ExperimentOutlined, DeleteOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import api from '../../services/api';
import { ChartHeat, CapacityCurves } from './CraneCharts';
import { errData } from './errors';

const ZONES = [
  { value: '360', label: 'All round (360°)' }, { value: 'rear', label: 'Over the rear' }, { value: 'side', label: 'Over the side' }, { value: 'front', label: 'Over the front' },
];
const ZONE_DEF = { '360': [0, 360], rear: [135, 225], side: [15, 135], front: [345, 15] };
const zoneLabel = (n) => (ZONES.find((z) => z.value === n) || {}).label || n;
const newCfg = (i) => ({ id: `c${i + 1}`, label: '', counterweight_t: null, outriggers: '', notes: '', boom_lengths: [], radii: [], zones: [] });

export function CraneBadge({ c }) {
  if (c.example) return <Tag color="purple" icon={<ExperimentOutlined />}>EXAMPLE - made up</Tag>;
  if (c.verified_at) return <Tag color="green" icon={<CheckCircleFilled />}>Checked by {c.verified_name}</Tag>;
  return <Tag color="orange">Not checked yet</Tag>;
}

function ZoneEditor({ cfg, setCfg, zone, disabled }) {
  const z = cfg.zones.find((x) => x.name === zone);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [probs, setProbs] = useState([]);
  const [ai, setAi] = useState(null);       // AI reading of a PDF chart page: shown for checking, put in the box only on request
  const [page, setPage] = useState(1);
  const fromPdf = async (file) => {
    setBusy(true); setProbs([]); setAi(null);
    const fd = new FormData(); fd.append('file', file); fd.append('page', String(page || 1));
    try { const r = await api.post('/lifting/charts/from-pdf', fd); setAi(r.data.data); }
    catch (e) { setProbs([errData(e).error || 'Could not read the PDF']); } finally { setBusy(false); }
    return false;
  };
  const read = async () => {
    setBusy(true); setProbs([]);
    try {
      const r = await api.post('/lifting/cranes/parse', { text });
      const g = r.data.data;
      if (g.problems.length) setProbs(g.problems);
      if (!g.boom_lengths.length || !g.radii.length) return;
      const others = cfg.zones.filter((x) => x.name !== zone);
      if (others.length && (JSON.stringify(g.boom_lengths) !== JSON.stringify(cfg.boom_lengths) || JSON.stringify(g.radii) !== JSON.stringify(cfg.radii))) {
        setProbs(['Every zone chart of one configuration must use the same boom lengths and radii. Make a new configuration for a different grid.']);
        return;
      }
      const [a, b] = ZONE_DEF[zone];
      setCfg({ ...cfg, boom_lengths: g.boom_lengths, radii: g.radii,
        zones: [...others, { name: zone, from_deg: z ? z.from_deg : a, to_deg: z ? z.to_deg : b, table: g.table }] });
      setText('');
      message.success(`Chart read: ${g.boom_lengths.length} boom lengths, ${g.radii.length} radii`);
    } catch (e) { setProbs([errData(e).error || 'Could not read the chart']); } finally { setBusy(false); }
  };
  return (
    <div className="cl-zone">
      {zone !== '360' && z && (
        <div className="lp-row">
          <label className="lp-f"><span>Sector from (° from the carrier front, clockwise)</span>
            <InputNumber value={z.from_deg} min={0} max={360} disabled={disabled} onChange={(v) => setCfg({ ...cfg, zones: cfg.zones.map((x) => (x === z ? { ...x, from_deg: v } : x)) })} /></label>
          <label className="lp-f"><span>Sector to (°)</span>
            <InputNumber value={z.to_deg} min={0} max={360} disabled={disabled} onChange={(v) => setCfg({ ...cfg, zones: cfg.zones.map((x) => (x === z ? { ...x, to_deg: v } : x)) })} /></label>
          <p className="lp-muted">0° = over the front, 90° = right side, 180° = over the rear. This chart replaces the all-round chart inside the sector.</p>
        </div>
      )}
      {!disabled && (
        <div className="cl-paste">
          <label className="lp-f lp-wide"><span>Paste the chart for "{zoneLabel(zone)}" from Excel or the maker&apos;s table</span>
            <Input.TextArea rows={5} value={text} onChange={(e) => setText(e.target.value)} spellCheck={false}
              placeholder={'Radius\t11.0\t15.2\t19.4\n3.0\t60\t52\t\n4.0\t50\t46\t38\n5.0\t42\t40\t34\n\nFirst row: boom lengths (m). First column: radius (m). Blank or "-" = not allowed.'} /></label>
          <Button onClick={read} loading={busy} disabled={!text.trim()}>Read the pasted chart</Button>
          <div className="lp-row" style={{ marginTop: 8, alignItems: 'center', gap: 8 }}>
            <span className="lp-muted">Or read it from the maker&apos;s PDF with AI, page</span>
            <InputNumber size="small" min={1} max={500} value={page} onChange={setPage} aria-label="PDF page" style={{ width: 70 }} />
            <Upload accept=".pdf" showUploadList={false} beforeUpload={fromPdf}><Button size="small" loading={busy}>Choose the PDF</Button></Upload>
          </div>
          {ai && (
            <Alert style={{ marginTop: 8 }} type="info" showIcon message={`AI read ${ai.booms.length} boom lengths, ${ai.radii.length} radii, ${ai.cells} capacities from page ${ai.page} of ${ai.pages}.`}
              description={(
                <div>
                  {ai.configuration && <div>Configuration on the page: <b>{ai.configuration}</b></div>}
                  {ai.units_note && <div>Units: {ai.units_note}</div>}
                  {[...ai.warnings, ...ai.problems].map((w) => <div key={w} style={{ color: '#b45309' }}>{w}</div>)}
                  <pre style={{ maxHeight: 160, overflow: 'auto', fontSize: 11, background: '#f8fafc', padding: 6 }}>{ai.grid}</pre>
                  <p className="lp-muted">{ai.note}</p>
                  <Button size="small" type="primary" onClick={() => { setText(ai.grid); setAi(null); }}>Put it in the box to check</Button>
                </div>
              )} />
          )}
        </div>
      )}
      {probs.length > 0 && <Alert type="warning" showIcon message="Check the pasted chart" description={<ul className="lp-list">{probs.map((p) => <li key={p}>{p}</li>)}</ul>} />}
      {z && cfg.radii.length > 0 ? (
        <>
          <ChartHeat config={cfg} zone={zone} />
          <h4 className="cl-h4">Capacity against radius</h4>
          <CapacityCurves config={cfg} zone={zone} />
        </>
      ) : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No chart for this zone yet" />}
    </div>
  );
}

function CraneEditor({ open, crane, meta, canEdit, onClose, onSaved }) {
  const [f, setF] = useState(null);
  const [cfgIdx, setCfgIdx] = useState(0);
  const [zone, setZone] = useState('360');
  const [busy, setBusy] = useState('');
  const [problems, setProblems] = useState([]);
  useEffect(() => {
    if (!open) return;
    setProblems([]); setCfgIdx(0);
    if (crane) {
      setF({ maker: crane.maker, model: crane.model, equipment_type: crane.equipment_type, source: crane.source || '', configs: crane.configs_full || [] });
      setZone(((crane.configs_full || [])[0]?.zones || [])[0]?.name || '360');
    } else {
      setF({ maker: '', model: '', equipment_type: 'mobile_crane', source: '', configs: [newCfg(0)] }); setZone('360');
    }
  }, [open, crane]);
  if (!open || !f) return null;
  const locked = !canEdit || (crane && crane.example);
  const cfg = f.configs[cfgIdx] || f.configs[0];
  const setCfg = (c) => setF({ ...f, configs: f.configs.map((x, i) => (i === cfgIdx ? c : x)) });
  const save = async () => {
    setBusy('save'); setProblems([]);
    try {
      const body = { ...f, configs: f.configs.map((c, i) => ({ ...c, label: c.label || `Configuration ${i + 1}` })) };
      const r = crane ? await api.put(`/lifting/cranes/${crane.id}`, body) : await api.post('/lifting/cranes', body);
      message.success(crane ? 'Crane updated. Ask a supervisor to check the chart again.' : 'Crane added to the library');
      onSaved(r.data.data);
    } catch (e) {
      setProblems(errData(e).problems || [errData(e).error || 'Could not save']);
    } finally { setBusy(''); }
  };
  const verify = () => Modal.confirm({
    title: 'Confirm this load chart',
    content: 'I have checked every figure, every configuration and every zone against the maker\'s load chart for this crane.',
    okText: 'I have checked it',
    onOk: async () => {
      try { const r = await api.post(`/lifting/cranes/${crane.id}/verify`); message.success('Chart confirmed'); onSaved({ ...crane, ...r.data.data }); } catch (e) { message.error(errData(e).error || 'Could not confirm'); }
    },
  });
  const archive = async () => {
    try { await api.delete(`/lifting/cranes/${crane.id}`); message.success('Crane removed from the library'); onSaved(null); } catch (e) { message.error(errData(e).error || 'Could not remove'); }
  };
  const zonesHere = (cfg?.zones || []).map((z) => z.name);
  const addZone = (n) => { setZone(n); };
  return (
    <Drawer open={open} onClose={onClose} width="min(1080px, 100vw)" title={crane ? `${crane.maker} ${crane.model}` : 'Add a crane to the library'} destroyOnClose
      extra={(
        <div className="cl-actions">
          {crane && <CraneBadge c={crane} />}
          {crane && canEdit && !crane.example && !crane.verified_at && <Button icon={<SafetyCertificateOutlined />} onClick={verify}>Confirm chart</Button>}
          {crane && canEdit && <Popconfirm title="Remove this crane from the library? Saved plans keep their results." onConfirm={archive}><Button danger icon={<DeleteOutlined />} aria-label="Remove crane" /></Popconfirm>}
          {!locked && <Button type="primary" loading={busy === 'save'} onClick={save}>Save</Button>}
        </div>
      )}>
      {crane && crane.example && <Alert type="warning" showIcon className="lp-alert" message="This is a made-up chart for training and demos. A plan that uses it cannot be approved." />}
      {problems.length > 0 && <Alert type="error" showIcon className="lp-alert" message="Fix these first" description={<ul className="lp-list">{problems.map((p) => <li key={p}>{p}</li>)}</ul>} />}
      <div className="lp-row">
        <label className="lp-f"><span>Maker</span><Input value={f.maker} disabled={locked} maxLength={80} onChange={(e) => setF({ ...f, maker: e.target.value })} /></label>
        <label className="lp-f"><span>Model</span><Input value={f.model} disabled={locked} maxLength={120} onChange={(e) => setF({ ...f, model: e.target.value })} /></label>
        <label className="lp-f"><span>Machine type</span>
          <Select value={f.equipment_type} disabled={locked} onChange={(v) => setF({ ...f, equipment_type: v })}
            options={(meta.equipment_types || []).map((t) => ({ value: t.key, label: t.label }))} /></label>
        <label className="lp-f lp-wide"><span>Source of the chart (document, page, revision)</span><Input value={f.source} disabled={locked} maxLength={300} onChange={(e) => setF({ ...f, source: e.target.value })} placeholder="e.g. Maker load chart book, rev 3, page 14" /></label>
      </div>
      <Tabs activeKey={String(cfgIdx)} onChange={(k) => { setCfgIdx(Number(k)); setZone((f.configs[Number(k)]?.zones || [])[0]?.name || '360'); }}
        type={locked ? 'card' : 'editable-card'} hideAdd={locked}
        onEdit={(key, action) => {
          if (action === 'add') { setF({ ...f, configs: [...f.configs, newCfg(f.configs.length)] }); setCfgIdx(f.configs.length); setZone('360'); }
          if (action === 'remove' && f.configs.length > 1) { const i = Number(key); setF({ ...f, configs: f.configs.filter((_, j) => j !== i) }); setCfgIdx(0); }
        }}
        items={f.configs.map((c, i) => ({ key: String(i), label: c.label || `Configuration ${i + 1}`, closable: !locked && f.configs.length > 1 }))} />
      {cfg && (
        <>
          <div className="lp-row">
            <label className="lp-f lp-wide"><span>Configuration (counterweight, outriggers, boom type)</span>
              <Input value={cfg.label} disabled={locked} maxLength={160} onChange={(e) => setCfg({ ...cfg, label: e.target.value })} placeholder="e.g. 12 t counterweight, outriggers 7.2 m fully extended, main boom" /></label>
            <label className="lp-f"><span>Counterweight (t)</span><InputNumber value={cfg.counterweight_t} min={0} disabled={locked} onChange={(v) => setCfg({ ...cfg, counterweight_t: v })} /></label>
            <label className="lp-f"><span>Outriggers / tracks</span><Input value={cfg.outriggers} disabled={locked} maxLength={80} onChange={(e) => setCfg({ ...cfg, outriggers: e.target.value })} /></label>
          </div>
          <div className="cl-zones">
            <Segmented value={zone} onChange={setZone} options={ZONES.map((z) => ({ value: z.value, label: <span>{z.label}{zonesHere.includes(z.value) ? ' ✓' : ''}</span> }))} />
            {!locked && zonesHere.includes(zone) && zone !== '360' && (
              <Button size="small" danger onClick={() => setCfg({ ...cfg, zones: cfg.zones.filter((z) => z.name !== zone) })}>Remove this zone chart</Button>
            )}
            {!locked && !zonesHere.length && <span className="lp-muted">Start with the all-round chart, or the zone charts the maker gives.</span>}
          </div>
          <ZoneEditor key={`${cfgIdx}-${zone}`} cfg={cfg} setCfg={setCfg} zone={zone} disabled={locked} addZone={addZone} />
        </>
      )}
    </Drawer>
  );
}

export default function CraneLibrary({ meta }) {
  const [list, setList] = useState(null);
  const [canEdit, setCanEdit] = useState(false);
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    try { const r = await api.get('/lifting/cranes'); setList(r.data.data || []); setCanEdit(!!r.data.can_edit); } catch (e) { setList([]); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const openCrane = async (c) => {
    try { const r = await api.get(`/lifting/cranes/${c.id}`); setSel(r.data.data); setOpen(true); } catch (e) { message.error('Could not open the crane'); }
  };
  const addExample = async () => {
    setBusy(true);
    try { const r = await api.post('/lifting/cranes', { example: true }); await load(); setSel(r.data.data); setOpen(true); } catch (e) { message.error(errData(e).error || 'Could not add'); } finally { setBusy(false); }
  };
  if (!list) return <div className="lp-loading"><Spin /></div>;
  return (
    <div className="cl">
      <div className="lt-card">
        <div className="cl-head">
          <div>
            <h2>Crane library and load charts</h2>
            <p className="lp-muted">Add each crane once with the load charts from its maker. Lift plans then read the capacity for the boom length, radius and slew zone automatically.
              Radius between two chart rows uses the next larger radius; boom length between two columns uses the lower of the two.</p>
          </div>
          <div className="cl-actions">
            {canEdit && <Button icon={<ExperimentOutlined />} loading={busy} onClick={addExample}>Add the example crane</Button>}
            {canEdit && <Button type="primary" icon={<PlusOutlined />} onClick={() => { setSel(null); setOpen(true); }}>Add a crane</Button>}
          </div>
        </div>
        {!canEdit && <Alert type="info" showIcon message="Supervisors and managers add and confirm cranes. You can use them in your lift plans." />}
      </div>
      {list.length === 0 ? (
        <div className="lt-card"><Empty description="No cranes yet. Add your first crane with its load chart, or the example crane to see how it works." /></div>
      ) : (
        <div className="cl-grid">
          {list.map((c) => (
            <button type="button" key={c.id} className="cl-card" onClick={() => openCrane(c)}>
              <h3>{c.maker} {c.model}</h3>
              <span className="lp-muted">{c.equipment_label}</span>
              <div className="cl-big">{c.max_capacity_t != null ? `${c.max_capacity_t} t` : '-'}<small> max in the charts</small></div>
              <span className="lp-muted">{c.configs.length} configuration{c.configs.length === 1 ? '' : 's'} · zones: {[...new Set(c.configs.flatMap((x) => x.zones))].map(zoneLabel).join(', ') || '-'}</span>
              <CraneBadge c={c} />
            </button>
          ))}
        </div>
      )}
      <CraneEditor open={open} crane={sel} meta={meta} canEdit={canEdit} onClose={() => setOpen(false)}
        onSaved={(c) => { load(); if (c) setSel((s) => ({ ...(s || {}), ...c })); else setOpen(false); }} />
    </div>
  );
}
