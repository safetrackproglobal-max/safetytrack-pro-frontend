// SIF review: energy-based classification of incidents and near misses (high energy? direct control? serious injury?).
// Dashboard of potential SIF events, which energy sources lack direct controls, the review queue with suggestions,
// and the corrective action for each missing direct control. Data: /api/sif, /api/sif/incident/:id(/action).
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useHistory } from 'react-router-dom';
import {
  Alert, Button, Checkbox, DatePicker, Drawer, Empty, Form, Input, InputNumber, Modal, Radio, Segmented, Select, Skeleton, Space, Switch, Table, Tag, Tooltip, Typography, message,
} from 'antd';
import { ThunderboltOutlined, CheckCircleFilled, CloseCircleFilled, WarningFilled, CalculatorOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '../services/api';
import { errorText } from '../services/siteSafetyService';
import { needParts } from '../services/replyShape';
import './sif.css';

const { Title, Text, Paragraph } = Typography;
const CLS = {
  sif: { short: 'SIF', cls: 'sif-c-sif', icon: <CloseCircleFilled /> },
  psif: { short: 'Potential SIF', cls: 'sif-c-psif', icon: <WarningFilled /> },
  control: { short: 'Control worked', cls: 'sif-c-control', icon: <CheckCircleFilled /> },
  low_sif: { short: 'Serious, low energy', cls: 'sif-c-lowsif', icon: <WarningFilled /> },
  low: { short: 'Low energy', cls: 'sif-c-low', icon: null },
};
const classify = (level, serious, control) => {
  if (!level) return null;
  if (level === 'high') { if (serious) return 'sif'; if (!control) return null; return control === 'present' ? 'control' : 'psif'; }
  return serious ? 'low_sif' : 'low';
};
const day = (d) => (d ? new Date(d).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' }) : '');
const monthName = (k) => new Date(`${k}-15T12:00:00`).toLocaleDateString([], { month: 'short' });

function ClassTag({ k }) {
  const c = CLS[k];
  if (!c) return null;
  return <span className={`sif-tag ${c.cls}`}>{c.icon}{c.short}</span>;
}

function EnergyCalc({ onUse }) {
  const [mode, setMode] = useState('drop');
  const [m, setM] = useState(null);
  const [x, setX] = useState(null);
  const j = m && x ? Math.round(mode === 'drop' ? m * 9.81 * x : 0.5 * m * (x / 3.6) ** 2) : null;
  return (
    <div className="sif-calc">
      <Segmented size="small" value={mode} onChange={setMode} options={[{ value: 'drop', label: 'Falling / dropped' }, { value: 'move', label: 'Moving' }]} />
      <Space wrap style={{ marginTop: 8 }}>
        <InputNumber min={0} max={1000000} value={m} onChange={setM} addonAfter="kg" placeholder="Mass" style={{ width: 130 }} />
        <InputNumber min={0} max={mode === 'drop' ? 2000 : 400} value={x} onChange={setX} addonAfter={mode === 'drop' ? 'm' : 'km/h'} placeholder={mode === 'drop' ? 'Height' : 'Speed'} style={{ width: 140 }} />
        {j != null && <Text strong data-testid="sif-joules">{j.toLocaleString()} J {j >= 1500 ? '(high energy)' : '(below 1,500 J)'}</Text>}
        {j != null && <Button size="small" onClick={() => onUse(j)}>Use</Button>}
      </Space>
    </div>
  );
}

function ReviewDrawer({ id, guide, onClose, onSaved }) {
  const [d, setD] = useState(null);
  const [v, setV] = useState({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  useEffect(() => {
    if (!id) return;
    setD(null); setErr(null);
    api.get(`/sif/incident/${id}`).then((r) => {
      const x = r.data.data; setD(x);
      const rv = x.review; const sg = x.suggest;
      setV(rv ? { ...rv } : {
        energy_level: sg.energy_level, high_key: sg.high_key, energy_types: sg.energy_types, serious: sg.serious,
        serious_basis: sg.serious_basis, direct_control: null, missing_control: '', control_notes: '', joules: null,
      });
    }).catch((e) => setErr(errorText(e)));
  }, [id]);
  const set = (k, val) => setV((o) => ({ ...o, [k]: val }));
  const lockedSerious = !!(d && d.suggest.serious);
  const preview = classify(v.energy_level, v.serious, v.direct_control);
  const save = async () => {
    setBusy(true);
    try {
      const r = await api.post(`/sif/incident/${id}`, v);
      message.success(`Saved: ${r.data.data.class_name}`);
      onSaved();
    } catch (e) { message.error(errorText(e)); } finally { setBusy(false); }
  };
  return (
    <Drawer open={!!id} onClose={onClose} width={Math.min(640, window.innerWidth)} title="SIF review" destroyOnClose
      extra={<Button type="primary" loading={busy} disabled={!preview} onClick={save} data-testid="sif-save">Save review</Button>}>
      {err && <Alert type="error" message={err} />}
      {!d && !err && <Skeleton active />}
      {d && (
        <div className="sif-review">
          <div className="sif-inc">
            <Text type="secondary">{d.incident.number} · {d.incident.type} · {day(d.incident.occurred)}{d.incident.location ? ` · ${d.incident.location}` : ''}</Text>
            <Title level={5} style={{ margin: '2px 0' }}>{d.incident.title}</Title>
            <Paragraph ellipsis={{ rows: 3, expandable: true }} style={{ marginBottom: 4 }}>{d.incident.description}</Paragraph>
            {d.cases.length > 0 && <Text type="secondary">Injury case: {d.cases.map((c) => `${c.outcome}${c.nature ? ` (${c.nature})` : ''}`).join('; ')}</Text>}
          </div>
          {!d.review && (d.suggest.energy_level || d.suggest.serious) && <Alert type="info" showIcon style={{ margin: '10px 0' }} message="Answers pre-filled" description={d.suggest.note} />}

          <h4>1. Was a high-energy source involved?</h4>
          <Radio.Group value={v.energy_level} onChange={(e) => set('energy_level', e.target.value)} data-testid="sif-level">
            <Radio.Button value="high">High energy</Radio.Button><Radio.Button value="low">Low energy</Radio.Button>
          </Radio.Group>
          <Text type="secondary" className="sif-help">High energy is enough to kill or seriously injure if it reaches a person. Energy-based safety research uses about {guide.joules.toLocaleString()} J as the level where serious injury becomes likely.</Text>
          {v.energy_level === 'high' && (
            <>
              <Select allowClear placeholder="Which high-energy situation?" style={{ width: '100%', marginTop: 8 }} value={v.high_key || undefined}
                onChange={(k) => { set('high_key', k || null); if (k && !(v.energy_types || []).includes(guide.high_energy_type[k])) set('energy_types', [...(v.energy_types || []), guide.high_energy_type[k]]); }}
                options={Object.entries(guide.high).map(([k, t]) => ({ value: k, label: t }))} />
              <Checkbox.Group style={{ marginTop: 8 }} value={v.energy_types || []} onChange={(x) => set('energy_types', x)}
                options={Object.entries(guide.energy).map(([k, t]) => ({ value: k, label: t }))} className="sif-energy" />
              <details className="sif-calc-wrap"><summary><CalculatorOutlined /> Estimate the energy</summary><EnergyCalc onUse={(j) => set('joules', j)} /></details>
              {v.joules != null && <Text type="secondary">Estimate saved with the review: {Math.round(v.joules).toLocaleString()} J</Text>}
            </>
          )}

          <h4>2. Was there a serious injury? <Text type="secondary" style={{ fontWeight: 400 }}>(life-threatening or life-altering)</Text></h4>
          <Space align="center">
            <Switch checked={!!v.serious} disabled={lockedSerious} onChange={(x) => set('serious', x)} data-testid="sif-serious" />
            <Text>{v.serious ? 'Yes' : 'No'}</Text>
          </Space>
          {lockedSerious ? <Text type="secondary" className="sif-help">{d.suggest.serious_basis}</Text>
            : v.serious && <Input style={{ marginTop: 6 }} maxLength={300} placeholder="What was the injury (for the record)" value={v.serious_basis || ''} onChange={(e) => set('serious_basis', e.target.value)} />}

          {v.energy_level === 'high' && (
            <>
              <h4>3. Was a direct control in place?</h4>
              <Radio.Group value={v.direct_control} onChange={(e) => set('direct_control', e.target.value)} className="sif-ctl" data-testid="sif-control">
                {Object.entries(guide.control).map(([k, t]) => <Radio key={k} value={k}>{t}</Radio>)}
              </Radio.Group>
              <Text type="secondary" className="sif-help">A direct control targets the energy itself and still works when someone makes an honest mistake: guardrail or fall arrest, lockout, machine guard with interlock, exclusion zone under a load, earthing, trench shoring. Training, procedures, signs, supervision and general PPE are not direct controls.</Text>
              {v.direct_control && v.direct_control !== 'present' && (
                <Input style={{ marginTop: 8 }} maxLength={300} placeholder="The direct control that would have stopped it (e.g. exclusion zone under the load)"
                  value={v.missing_control || ''} onChange={(e) => set('missing_control', e.target.value)} data-testid="sif-missing" />
              )}
            </>
          )}
          <Input.TextArea style={{ marginTop: 12 }} rows={2} maxLength={2000} placeholder="Notes (what the control was, what happened to it)" value={v.control_notes || ''} onChange={(e) => set('control_notes', e.target.value)} />
          <div className="sif-preview" data-testid="sif-preview">
            {preview ? <>Result: <ClassTag k={preview} /> <Text type="secondary">{guide.classes[preview]}</Text></> : <Text type="secondary">Answer the questions to see the result.</Text>}
          </div>
          {d.review && <Text type="secondary">Last reviewed by {d.review.reviewed_by || 'a supervisor'} on {day(d.review.reviewed_at)}</Text>}
        </div>
      )}
    </Drawer>
  );
}

function ActionModal({ item, people, onClose, onDone }) {
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (item) form.setFieldsValue({ title: item.review.missing_control ? `Put a direct control in place: ${item.review.missing_control}` : '', due_date: dayjs().add(14, 'day'), priority: 'high' });
  }, [item, form]);
  const submit = async () => {
    const x = await form.validateFields();
    setBusy(true);
    try {
      await api.post(`/sif/incident/${item.id}/action`, { ...x, due_date: x.due_date.format('YYYY-MM-DD') });
      message.success('Corrective action raised'); onDone();
    } catch (e) { message.error(errorText(e)); } finally { setBusy(false); }
  };
  return (
    <Modal open={!!item} title="Corrective action for the missing direct control" onCancel={onClose} onOk={submit} okText="Raise action" confirmLoading={busy} destroyOnClose>
      <Form form={form} layout="vertical">
        <Form.Item name="title" label="Action" rules={[{ required: true, min: 5, message: 'Say what needs to be put in place' }]}><Input maxLength={255} /></Form.Item>
        <Form.Item name="owner_id" label="Owner" rules={[{ required: true, message: 'Choose who owns it' }]}>
          <Select showSearch optionFilterProp="label" options={people.map((p) => ({ value: p.id, label: p.name }))} />
        </Form.Item>
        <Space>
          <Form.Item name="due_date" label="Due" rules={[{ required: true }]}><DatePicker /></Form.Item>
          <Form.Item name="priority" label="Priority"><Select style={{ width: 130 }} options={['critical', 'high', 'medium', 'low'].map((p) => ({ value: p, label: p }))} /></Form.Item>
        </Space>
      </Form>
    </Modal>
  );
}

function Trend({ rows }) {
  const max = Math.max(1, ...rows.map((r) => r.sif + r.psif + r.control));
  const keys = ['sif', 'psif', 'control'];
  return (
    <div className="sif-trend" role="img" aria-label="High-energy events per month">
      {rows.map((r) => (
        <Tooltip key={r.month} title={<>{r.month}<br />SIF {r.sif} · Potential SIF {r.psif} · Control worked {r.control}</>}>
          <div className="sif-col">
            <div className="sif-stack" style={{ height: 120 }}>
              {keys.map((k) => r[k] > 0 && <span key={k} className={`sif-seg ${CLS[k].cls}`} style={{ height: `${(100 * r[k]) / max}%` }} />)}
            </div>
            <span className="sif-mlab">{monthName(r.month)}</span>
          </div>
        </Tooltip>
      ))}
    </div>
  );
}

export default function SifPage() {
  const history = useHistory();
  const [months, setMonths] = useState(12);
  const [d, setD] = useState(null);
  const [err, setErr] = useState(null);
  const [open, setOpen] = useState(null);
  const [act, setAct] = useState(null);
  const [people, setPeople] = useState([]);
  const load = useCallback(() => {
    setErr(null);
    api.get('/sif', { params: { months } }).then((r) => setD(needParts(r.data.data, 'stats', 'precursors', 'queue'))).catch((e) => setErr(errorText(e)));
  }, [months]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { api.get('/inspections/people').then((r) => setPeople(r.data.data || [])).catch(() => {}); }, []);
  const s = d && d.stats;
  const energyCols = useMemo(() => [
    { title: 'Energy source', dataIndex: 'name' },
    { title: 'High-energy events', dataIndex: 'high', align: 'right' },
    { title: 'Direct control worked', dataIndex: 'controlled', align: 'right' },
    { title: 'No working direct control', dataIndex: 'uncontrolled', align: 'right', render: (n) => (n ? <Text strong type="danger">{n}</Text> : 0) },
  ], []);

  if (err) return <div className="sif-page"><Alert type="error" showIcon message={err} /></div>;
  if (!d) return <div className="sif-page"><Skeleton active paragraph={{ rows: 8 }} /></div>;
  return (
    <div className="sif-page">
      <div className="sif-head">
        <div>
          <Title level={3} style={{ margin: 0 }}><ThunderboltOutlined /> SIF review</Title>
          <Text type="secondary">Which events could have killed or seriously injured someone, and whether a direct control stopped the energy.</Text>
        </div>
        <Segmented value={months} onChange={setMonths} options={[{ value: 3, label: '3 months' }, { value: 6, label: '6 months' }, { value: 12, label: '12 months' }, { value: 24, label: '24 months' }]} />
      </div>

      <div className="sif-kpis">
        <div className="sif-kpi"><b data-testid="sif-k-review">{s.to_review}</b><span>to review</span></div>
        <div className="sif-kpi sif-k-red"><b>{s.sif}</b><span>SIF (serious injury, high energy)</span></div>
        <div className="sif-kpi sif-k-amber"><b data-testid="sif-k-psif">{s.psif}</b><span>potential SIF</span></div>
        <div className="sif-kpi"><b>{s.control_rate_pct == null ? '-' : `${s.control_rate_pct}%`}</b><span>of high-energy events stopped by a direct control</span></div>
        <div className="sif-kpi"><b>{s.precursors_without_action}</b><span>SIF / potential SIF with no action</span></div>
      </div>

      <section className="sif-card">
        <h3>Needs action</h3>
        {d.precursors.length === 0 ? <Empty description="No SIF or potential SIF events in this period" image={Empty.PRESENTED_IMAGE_SIMPLE} /> : (
          <div className="sif-list">
            {d.precursors.map((p) => (
              <div key={p.id} className="sif-row" data-testid="sif-precursor">
                <ClassTag k={p.review.classification} />
                <div className="sif-row-tx">
                  <button type="button" className="sif-link" onClick={() => setOpen(p.id)}>{p.title}</button>
                  <Text type="secondary">{p.number} · {day(p.occurred)}{p.review.missing_control ? ` · missing: ${p.review.missing_control}` : ''}</Text>
                </div>
                {p.needs_action
                  ? <Button size="small" type="primary" danger onClick={() => setAct(p)}>Raise action</Button>
                  : <Button size="small" onClick={() => history.push(`/capa?open=${p.review.capa_id}`)}>Action: {p.capa_status}</Button>}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="sif-card">
        <h3>To review <Text type="secondary" style={{ fontWeight: 400, fontSize: 13 }}>incidents and near misses in the period without a SIF review</Text></h3>
        {d.queue.length === 0 ? <Empty description="Everything in this period is reviewed" image={Empty.PRESENTED_IMAGE_SIMPLE} /> : (
          <Table size="small" rowKey="id" dataSource={d.queue} pagination={{ pageSize: 10, hideOnSinglePage: true }} scroll={{ x: 640 }}
            columns={[
              { title: 'Incident', render: (_, r) => <><b>{r.title}</b><br /><Text type="secondary">{r.number} · {r.type}</Text></> },
              { title: 'Date', dataIndex: 'occurred', render: day, width: 120 },
              { title: 'Suggested', render: (_, r) => (r.suggest.high_key ? <Tag color="orange">{d.guide.high[r.suggest.high_key]}</Tag> : <Text type="secondary">no high-energy words</Text>) },
              { title: '', width: 90, render: (_, r) => <Button size="small" onClick={() => setOpen(r.id)} data-testid="sif-review-btn">Review</Button> },
            ]} />
        )}
      </section>

      <div className="sif-two">
        <section className="sif-card">
          <h3>Energy sources</h3>
          {d.energy.length === 0 ? <Empty description="No high-energy events reviewed yet" image={Empty.PRESENTED_IMAGE_SIMPLE} />
            : <Table size="small" rowKey="key" pagination={false} dataSource={d.energy} columns={energyCols} />}
          {d.missing_controls.length > 0 && (
            <>
              <h4 style={{ marginTop: 14 }}>Direct controls that were missing</h4>
              <ul className="sif-missing">{d.missing_controls.map((m) => <li key={m.control}>{m.control}{m.count > 1 ? <Text type="secondary"> ×{m.count}</Text> : null}</li>)}</ul>
            </>
          )}
        </section>
        <section className="sif-card">
          <h3>High-energy events per month</h3>
          <div className="sif-legend">{['sif', 'psif', 'control'].map((k) => <span key={k}><i className={CLS[k].cls} />{CLS[k].short}</span>)}</div>
          <Trend rows={d.trend} />
        </section>
      </div>
      <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>
        Built from your company&apos;s incident records and the reviews your supervisors save. Suggestions come from the words in each report and linked injury cases; a reviewer confirms every answer.
      </Paragraph>

      <ReviewDrawer id={open} guide={d.guide} onClose={() => setOpen(null)} onSaved={() => { setOpen(null); load(); }} />
      <ActionModal item={act} people={people} onClose={() => setAct(null)} onDone={() => { setAct(null); load(); }} />
    </div>
  );
}
