// ESG pro (2026-12-28): ESRS disclosure checklist, Scope 2 location- and market-based with the bill reader, emissions
// bridge and intensity, assurance (auditor links + findings, investor page), transition scenarios.
// Data: /api/esg/disclosures, /api/esg/scope2*, /api/esg/year-base, /api/esg/bills/read, /api/esg/bridge,
// /api/esg/auditors, /api/esg/audit-findings, /api/esg/public-page, /api/esg/scenarios (app.py "ESG PRO").
import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert, Button, Card, Checkbox, Col, Collapse, DatePicker, Descriptions, Empty, Form, Input, InputNumber, Modal, Progress, QRCode, Row, Select, Skeleton, Space,
  Statistic, Switch, Table, Tag, Typography, Upload, message,
} from 'antd';
import { InboxOutlined, PlusOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import dayjs from 'dayjs';
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api, { apiDelete, apiDownload, apiGet, apiPost, apiPut } from '../services/api';

const { Text, Paragraph } = Typography;
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';
const fmt = (v, d = 1) => (typeof v === 'number' ? v.toLocaleString(undefined, { maximumFractionDigits: d }) : '-');
const card = { borderRadius: 12, marginBottom: 12 };
const EV = { figures: ['green', 'Figures in SafeTrack'], records: ['blue', 'Records to write from'], to_write: ['default', 'To write'] };
const ST = { todo: ['default', 'To do'], drafted: ['gold', 'Drafted'], done: ['green', 'Done'], not_applicable: ['purple', 'Not applicable'] };
const UP = '#c2410c';
const DOWN = '#15803d';

// ------------------------------------------------------------------ ESRS disclosure checklist
export function EsgDisclosures({ year }) {
  const [d, setD] = useState(null);
  const [edit, setEdit] = useState(null);
  const [people, setPeople] = useState([]);
  const [form] = Form.useForm();
  const load = useCallback(() => apiGet(`/esg/disclosures?year=${year}`).then((r) => setD(r.data)).catch((e) => setD({ error: err(e) })), [year]);
  useEffect(() => { setD(null); load(); apiGet('/inspections/people').then((r) => setPeople(r.data || [])).catch(() => {}); }, [load]);
  if (!d) return <Skeleton active />;
  if (d.error) return <Alert type="warning" showIcon message={d.error} />;
  const open = (row) => { setEdit(row); form.setFieldsValue({ status: row.status, note: row.note, owner_id: row.owner_id, due_date: row.due_date ? dayjs(row.due_date) : null, draft_text: row.draft_text }); };
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    try { await apiPut('/esg/disclosures', { ...v, due_date: v.due_date ? v.due_date.format('YYYY-MM-DD') : null, year, dr: edit.dr }); message.success('Saved'); setEdit(null); load(); } catch (e) { message.error(err(e)); }
  };
  return (
    <div data-testid="esg-disclosures">
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        <Col xs={24} md={8}><Card size="small" style={{ borderRadius: 10 }}><Text type="secondary">Required disclosures done</Text>
          <Progress percent={d.readiness_pct || 0} /><Text>{d.required_done} of {d.required_total}</Text></Card></Col>
        <Col xs={24} md={16}><Alert type="info" showIcon message="How this list is built"
          description={<span>ESRS 2 is always required. A topical standard (E1 to G1) is required when the topic is material on the <Link to="/esg?tab=materiality">Materiality tab</Link>. {d.note}</span>} /></Col>
      </Row>
      {d.locked && <Alert style={card} type="info" showIcon message={`${year} is published: the checklist is locked.`} />}
      <Collapse defaultActiveKey={d.topics.filter((t) => t.required).map((t) => t.topic)} items={d.topics.map((t) => ({
        key: t.topic,
        label: <Space wrap><Text strong>{t.topic === 'ESRS2' ? 'ESRS 2' : `ESRS ${t.topic}`}: {t.name}</Text>
          {t.required === true ? <Tag color="red">Required</Tag> : t.required === false ? <Tag>Not required</Tag> : <Tag color="gold">Assess first</Tag>}
          <Text type="secondary">{t.done} / {t.total} done</Text>{t.pct != null && <Progress type="circle" size={28} percent={t.pct} />}</Space>,
        children: (<>
          <Paragraph type="secondary" style={{ fontSize: 12 }}>{t.why}</Paragraph>
          <Table size="small" rowKey="dr" pagination={false} dataSource={t.items} scroll={{ x: 900 }}
            columns={[
              { title: 'Code', dataIndex: 'dr', width: 80 },
              { title: 'Disclosure requirement', dataIndex: 'title', render: (v, r) => <div>{v}{r.where && <div><Text type="secondary" style={{ fontSize: 12 }}>In SafeTrack: {r.link ? <Link to={r.link}>{r.where}</Link> : r.where}</Text></div>}
                {r.figures.length > 0 && <div><Text type="secondary" style={{ fontSize: 12 }}>Figures: {r.figures.join('; ')}</Text></div>}
                {r.related?.length > 0 && <div><Space size={2} wrap>{r.related.map((c) => <Tag key={c} style={{ fontSize: 12 }} color={c.startsWith('GRI') ? 'green' : 'blue'}>{c}</Tag>)}<Text type="secondary" style={{ fontSize: 12 }}>related</Text></Space></div>}</div> },
              { title: 'Evidence', dataIndex: 'evidence', width: 170, render: (v) => <Tag color={EV[v][0]}>{EV[v][1]}</Tag> },
              { title: 'Status', key: 's', width: 200, render: (_, r) => <div><Tag color={ST[r.status][0]}>{ST[r.status][1]}</Tag>{r.owner && <Text type="secondary" style={{ fontSize: 12 }}> {r.owner}</Text>}
                {r.due_date && <div><Text type={r.overdue ? 'danger' : 'secondary'} style={{ fontSize: 12 }}>Due {r.due_date}{r.overdue ? ' (overdue)' : ''}</Text></div>}
                {r.note && <div><Text type="secondary" style={{ fontSize: 12 }}>{r.note}</Text></div>}</div> },
              { title: '', key: 'x', width: 80, render: (_, r) => !d.locked && <Button size="small" onClick={() => open(r)}>Update</Button> },
            ]} />
        </>),
      }))} />
      <Modal open={!!edit} onCancel={() => setEdit(null)} onOk={save} okText="Save" title={edit ? `${edit.dr}: ${edit.title}` : ''} destroyOnClose>
        <Form form={form} layout="vertical">
          <Form.Item name="status" label="Status"><Select options={Object.entries(ST).map(([value, [, label]]) => ({ value, label }))} /></Form.Item>
          <Form.Item noStyle shouldUpdate>{({ getFieldValue }) => (
            <Form.Item name="note" label={getFieldValue('status') === 'not_applicable' ? 'Why it does not apply (required)' : 'Note (where the text is, what is missing)'}
              rules={getFieldValue('status') === 'not_applicable' ? [{ required: true, message: 'Give the reason' }] : []}><Input.TextArea rows={3} maxLength={1000} /></Form.Item>)}
          </Form.Item>
          <Row gutter={10}>
            <Col span={14}><Form.Item name="owner_id" label="Owner"><Select allowClear showSearch optionFilterProp="label" options={people.map((p) => ({ value: p.id, label: p.name }))} /></Form.Item></Col>
            <Col span={10}><Form.Item name="due_date" label="Due date"><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
          </Row>
          <Form.Item label={<Space>Draft text{edit?.template && <Button size="small" onClick={() => form.setFieldsValue({ draft_text: (form.getFieldValue('draft_text') ? `${form.getFieldValue('draft_text')}\n\n` : '') + edit.template })}>Start from template</Button>}
            <Button size="small" onClick={async () => { try { const r = await apiGet(`/esg/narrative?year=${year}`); const sec = r.data?.sections || {}; const k = /^E/.test(edit.dr) ? 'environment' : /^S/.test(edit.dr) && !/^SBM/.test(edit.dr) ? 'social' : 'governance'; const txt = sec[k] || sec.summary; if (!txt) { message.info('Save the ESG narrative on the Report tab first.'); return; } form.setFieldsValue({ draft_text: `${form.getFieldValue('draft_text') || ''}${form.getFieldValue('draft_text') ? '\n\n' : ''}${txt}` }); } catch (e) { message.error(err(e)); } }}>Add from the narrative</Button></Space>}
            name="draft_text" extra="The template lists the questions to answer; it does not write facts about your company."><Input.TextArea rows={8} maxLength={20000} /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

// ------------------------------------------------------------------ Scope 2 + bill reader
function BillReader({ year, onSaved }) {
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [checked, setChecked] = useState(false);
  const [form] = Form.useForm();
  const read = async (file) => {
    setBusy(true);
    try {
      const fd = new FormData(); fd.append('file', file);
      const r = await api.post('/esg/bills/read', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      const x = r.data?.data || r.data;
      setDraft(x); setChecked(false);
      form.setFieldsValue({ quantity: x.quantity, month: x.month ? dayjs(`${x.month}-01`) : null, site: x.site, source_key: x.factors?.[0]?.key,
        description: x.supplier ? `${x.bill_type === 'electricity' ? 'Electricity' : x.bill_type} bill: ${x.supplier}` : undefined });
    } catch (e) { message.error(err(e)); }
    setBusy(false);
    return false;
  };
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const note = `From bill ${draft.filename || ''}${draft.account ? `, account ${draft.account}` : ''}${draft.period_from ? `, ${draft.period_from} to ${draft.period_to}` : ''}`.slice(0, 480);
    try {
      if (draft.target === 'water') await apiPost('/esg/data', { metric_key: 'water_withdrawal_m3', period: v.month.format('YYYY-MM'), value: v.quantity, site: v.site, evidence: note });
      else await apiPost('/ghg', { source_key: v.source_key, quantity: v.quantity, period: v.month.format('YYYY-MM'), site: v.site, description: v.description, notes: note });
      message.success('Saved to your inventory'); setDraft(null); onSaved && onSaved();
    } catch (e) { message.error(err(e)); }
  };
  return (
    <Card size="small" style={card} title="Read a bill with AI" data-testid="bill-reader">
      <Upload.Dragger accept="application/pdf" showUploadList={false} beforeUpload={read} disabled={busy}>
        <p className="ant-upload-drag-icon"><InboxOutlined /></p>
        <p>{busy ? 'Reading the bill…' : 'Drop an electricity, gas, fuel or water bill (PDF with text)'}</p>
        <p style={{ fontSize: 12, color: '#64748b' }}>AI reads the period and the quantity. You check every figure before anything is saved.</p>
      </Upload.Dragger>
      <Modal open={!!draft} onCancel={() => setDraft(null)} onOk={save} okText="Save" okButtonProps={{ disabled: !checked }} title="Check what was read from the bill" destroyOnClose>
        {draft && <>
          <Descriptions size="small" column={1} bordered style={{ marginBottom: 12 }}>
            <Descriptions.Item label="Bill">{draft.bill_type}{draft.supplier ? ` · ${draft.supplier}` : ''}{draft.account ? ` · ${draft.account}` : ''}</Descriptions.Item>
            <Descriptions.Item label="Period">{draft.period_from || '?'} to {draft.period_to || '?'}</Descriptions.Item>
            {draft.amount != null && <Descriptions.Item label="Amount">{fmt(draft.amount, 2)} {draft.currency || ''}</Descriptions.Item>}
          </Descriptions>
          {draft.warnings.map((w) => <Alert key={w} type="warning" showIcon style={{ marginBottom: 6 }} message={w} />)}
          {draft.target === 'manual' && <Alert type="info" showIcon message="This kind of bill has no factor in your inventory. Add it by hand as a custom line." />}
          <Form form={form} layout="vertical">
            <Row gutter={10}>
              <Col span={12}><Form.Item name="quantity" label={`Quantity (${draft.unit || 'unit'})`} rules={[{ required: true }]}><InputNumber min={0} style={{ width: '100%' }} /></Form.Item></Col>
              <Col span={12}><Form.Item name="month" label="Month it belongs to" rules={[{ required: true }]}><DatePicker picker="month" style={{ width: '100%' }} /></Form.Item></Col>
            </Row>
            {draft.target === 'ghg' && <Form.Item name="source_key" label="Emission factor" rules={[{ required: true }]}><Select options={draft.factors.map((f) => ({ value: f.key, label: `${f.label} (per ${f.unit}, Scope ${f.scope})` }))} /></Form.Item>}
            {draft.target === 'ghg' && <Form.Item name="description" label="Description"><Input maxLength={200} /></Form.Item>}
            <Form.Item name="site" label="Site"><Input maxLength={160} /></Form.Item>
          </Form>
          <Paragraph type="secondary" style={{ fontSize: 12 }}>{draft.note}</Paragraph>
          <Checkbox checked={checked} onChange={(e) => setChecked(e.target.checked)} data-testid="bill-confirm">I checked the quantity, month and site against the bill</Checkbox>
        </>}
      </Modal>
    </Card>
  );
}

export function EsgScope2({ year }) {
  const [d, setD] = useState(null);
  const [add, setAdd] = useState(false);
  const [base, setBase] = useState(null);
  const [form] = Form.useForm();
  const [bform] = Form.useForm();
  const load = useCallback(() => {
    apiGet(`/esg/scope2?year=${year}`).then((r) => setD(r.data)).catch((e) => setD({ error: err(e) }));
    apiGet('/esg/year-base').then((r) => { const row = (r.data || []).find((x) => x.year === year) || {}; setBase(row); bform.setFieldsValue(row); }).catch(() => setBase({}));
  }, [year, bform]);
  useEffect(() => { load(); }, [load]);
  if (!d) return <Skeleton active />;
  if (d.error) return <Alert type="warning" showIcon message={d.error} />;
  const addIns = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    try { const r = await apiPost('/esg/scope2/instruments', { ...v, year }); setD(r.data); setAdd(false); form.resetFields(); message.success('Added'); } catch (e) { message.error(err(e)); }
  };
  const del = async (id) => { try { const r = await apiDelete(`/esg/scope2/instruments/${id}`); setD(r.data); } catch (e) { message.error(err(e)); } };
  const saveBase = async () => {
    const v = await bform.validateFields().catch(() => null);
    if (!v) return;
    try { await apiPut('/esg/year-base', { ...v, year }); message.success('Saved'); load(); } catch (e) { message.error(err(e)); }
  };
  return (
    <div data-testid="esg-scope2">
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 10 }}><Statistic title={`Electricity ${year} (MWh)`} value={d.electricity_mwh} precision={1} /></Card></Col>
        <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 10 }}><Statistic title="Scope 2 location-based (t CO2e)" value={d.location_t} precision={1} /></Card></Col>
        <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 10 }}><Statistic title="Scope 2 market-based (t CO2e)" value={d.market_t ?? '-'} precision={1} /></Card></Col>
        <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 10 }}><Text type="secondary">Covered by contracts / certificates</Text><Progress percent={d.covered_pct || 0} size="small" /></Card></Col>
      </Row>
      {d.checks.length > 0 && <Alert style={card} type="warning" showIcon message="Quality checks (GHG Protocol Scope 2 Guidance)" description={<ul style={{ margin: 0, paddingLeft: 18 }}>{d.checks.map((c) => <li key={c}>{c}</li>)}</ul>} />}
      <Card size="small" style={card} title="Contracts and certificates" extra={<Button type="primary" size="small" icon={<PlusOutlined />} onClick={() => setAdd(true)}>Add</Button>}>
        <Table size="small" rowKey="id" pagination={false} dataSource={d.instruments} locale={{ emptyText: 'None yet: market-based equals location-based until you add contracts, certificates or the residual mix.' }}
          columns={[{ title: 'Kind', dataIndex: 'kind_name' }, { title: 'Supplier / registry', dataIndex: 'supplier' }, { title: 'MWh', dataIndex: 'mwh', render: (v) => fmt(v) },
            { title: 'kg CO2e/kWh', dataIndex: 'factor_kg_kwh' }, { title: 'Vintage', dataIndex: 'vintage_year' }, { title: 'Reference', dataIndex: 'reference' },
            { title: '', key: 'x', render: (_, r) => <Button size="small" danger onClick={() => del(r.id)}>Remove</Button> }]} />
        <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8, marginBottom: 0 }}>{d.note}</Paragraph>
      </Card>
      <Card size="small" style={card} title={`Residual mix and business figures for ${year}`} extra={<Button size="small" type="primary" onClick={saveBase}>Save</Button>}>
        {base === null ? <Skeleton active /> : (
          <Form form={bform} layout="vertical">
            <Row gutter={10}>
              <Col xs={12} md={6}><Form.Item name="residual_mix_kg_kwh" label="Residual mix (kg CO2e/kWh)"><InputNumber min={0} max={2} step={0.001} style={{ width: '100%' }} /></Form.Item></Col>
              <Col xs={12} md={6}><Form.Item name="residual_mix_source" label="Residual mix source"><Input maxLength={200} placeholder="e.g. AIB European Residual Mix 2025" /></Form.Item></Col>
              <Col xs={12} md={4}><Form.Item name="revenue" label="Revenue"><InputNumber min={0} style={{ width: '100%' }} /></Form.Item></Col>
              <Col xs={12} md={4}><Form.Item name="ebitda" label="EBITDA"><InputNumber style={{ width: '100%' }} /></Form.Item></Col>
              <Col xs={12} md={4}><Form.Item name="currency" label="Currency"><Input maxLength={3} placeholder="USD" /></Form.Item></Col>
              <Col xs={12} md={6}><Form.Item name="production" label="Production"><InputNumber min={0} style={{ width: '100%' }} /></Form.Item></Col>
              <Col xs={12} md={6}><Form.Item name="production_unit" label="Production unit"><Input maxLength={30} placeholder="t ore, m3, units" /></Form.Item></Col>
            </Row>
            <Text type="secondary" style={{ fontSize: 12 }}>Revenue, production and EBITDA are used for intensity figures and to show carbon cost scenarios as a share of EBITDA.</Text>
          </Form>)}
      </Card>
      <BillReader year={year} onSaved={load} />
      <Modal open={add} onCancel={() => setAdd(false)} onOk={addIns} okText="Add" title={`Add a contract or certificate for ${year}`} destroyOnClose>
        <Form form={form} layout="vertical" initialValues={{ kind: 'certificate' }}>
          <Form.Item name="kind" label="Kind"><Select options={Object.entries(d.kinds).map(([value, label]) => ({ value, label }))} /></Form.Item>
          <Row gutter={10}>
            <Col span={12}><Form.Item name="mwh" label="MWh covered" rules={[{ required: true }]}><InputNumber min={0} style={{ width: '100%' }} /></Form.Item></Col>
            <Form.Item noStyle shouldUpdate>{({ getFieldValue }) => (['certificate', 'onsite'].includes(getFieldValue('kind')) ? null : (
              <Col span={12}><Form.Item name="factor_kg_kwh" label="Emission factor (kg CO2e/kWh)" tooltip="0 for renewable supply; the supplier's factor for a supplier-specific contract"><InputNumber min={0} max={2} step={0.001} style={{ width: '100%' }} /></Form.Item></Col>))}
            </Form.Item>
          </Row>
          <Form.Item name="supplier" label="Supplier, project or registry"><Input maxLength={200} /></Form.Item>
          <Row gutter={10}>
            <Col span={12}><Form.Item name="vintage_year" label="Vintage / generation year"><InputNumber min={2000} max={2100} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={12}><Form.Item name="site" label="Site"><Input maxLength={160} /></Form.Item></Col>
          </Row>
          <Form.Item name="reference" label="Certificate or contract reference"><Input maxLength={200} /></Form.Item>
          <Form.Item name="evidence" label="Where the evidence is"><Input maxLength={300} placeholder="Document number, registry link" /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

// ------------------------------------------------------------------ emissions bridge + intensity
export function EsgBridge({ year }) {
  const [d, setD] = useState(null);
  useEffect(() => { apiGet(`/esg/bridge?year=${year}`).then((r) => setD(r.data)).catch(() => setD(null)); }, [year]);
  if (!d || (!d.from_t && !d.to_t)) return null;
  let run = d.from_t;
  const rows = [{ name: String(year - 1), base: 0, up: 0, down: 0, total: d.from_t }];
  d.steps.forEach((s) => {
    const lo = s.delta_t >= 0 ? run : run + s.delta_t;
    rows.push({ name: s.label.length > 22 ? `${s.label.slice(0, 21)}…` : s.label, full: s.label, base: lo, up: s.delta_t > 0 ? s.delta_t : 0, down: s.delta_t < 0 ? -s.delta_t : 0, delta: s.delta_t });
    run += s.delta_t;
  });
  rows.push({ name: String(year), base: 0, up: 0, down: 0, total: d.to_t });
  return (
    <Card size="small" style={card} title={`What changed: emissions ${year - 1} to ${year} (t CO2e, all scopes)`} data-testid="esg-bridge">
      <Row gutter={[16, 12]}>
        <Col xs={24} lg={16}>
          <div style={{ width: '100%', height: 280 }} role="img" aria-label={`Emissions bridge from ${fmt(d.from_t)} to ${fmt(d.to_t)} tonnes`}>
            <ResponsiveContainer><BarChart data={rows} margin={{ top: 16, right: 12, left: 0, bottom: 40 }}>
              <CartesianGrid stroke="#eef0f3" vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={-20} textAnchor="end" height={50} />
              <YAxis tick={{ fontSize: 11 }} width={56} />
              <Tooltip formatter={(v, n, p) => (n === 'base' ? null : [`${fmt(p.payload.delta ?? p.payload.total)} t`, p.payload.full || p.payload.name])} />
              <Bar dataKey="base" stackId="a" fill="transparent" isAnimationActive={false} />
              <Bar dataKey="total" stackId="a" fill="#64748b" isAnimationActive={false} radius={[4, 4, 0, 0]}><LabelList dataKey="total" position="top" formatter={(v) => (v ? fmt(v, 0) : '')} fontSize={10} /></Bar>
              <Bar dataKey="up" stackId="a" name="Increase" fill={UP} isAnimationActive={false} radius={[4, 4, 0, 0]} />
              <Bar dataKey="down" stackId="a" name="Decrease" fill={DOWN} isAnimationActive={false} radius={[4, 4, 0, 0]} />
            </BarChart></ResponsiveContainer>
          </div>
          <Space size={16} style={{ fontSize: 12 }}><span><span style={{ display: 'inline-block', width: 10, height: 10, background: UP, marginRight: 4 }} />Increase</span>
            <span><span style={{ display: 'inline-block', width: 10, height: 10, background: DOWN, marginRight: 4 }} />Decrease</span>
            <span><span style={{ display: 'inline-block', width: 10, height: 10, background: '#64748b', marginRight: 4 }} />Year total</span></Space>
        </Col>
        <Col xs={24} lg={8}>
          <Text strong>Intensity {year}</Text>
          {d.intensity.length ? d.intensity.map((x) => <Statistic key={x.label} title={x.label} value={x.value} style={{ marginTop: 8 }} />)
            : <Paragraph type="secondary">Add hours worked, revenue or production to see intensity.</Paragraph>}
          {d.missing_bases.length > 0 && d.intensity.length > 0 && <Text type="secondary" style={{ fontSize: 12 }}>Not set: {d.missing_bases.join(', ')} (Scope 2 and energy tab).</Text>}
          {d.sites.length > 1 && <div style={{ marginTop: 12 }}><Text strong>Scopes 1 + 2 by site</Text>
            {d.sites.slice(0, 6).map((s) => <div key={s.site} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}><span>{s.site}</span><span>{fmt(s.t)} t</span></div>)}</div>}
        </Col>
      </Row>
      <Paragraph type="secondary" style={{ fontSize: 12, marginBottom: 0 }}>{d.note}</Paragraph>
    </Card>
  );
}

// ------------------------------------------------------------------ assurance: auditors + findings, investor page
export function EsgAssurance({ year }) {
  const [links, setLinks] = useState(null);
  const [finds, setFinds] = useState([]);
  const [pages, setPages] = useState({ data: [], published: [] });
  const [versions, setVersions] = useState([]);
  const [add, setAdd] = useState(false);
  const [answer, setAnswer] = useState(null);
  const [text, setText] = useState('');
  const [form] = Form.useForm();
  const load = useCallback(() => {
    apiGet('/esg/auditors').then((r) => setLinks(r.data || [])).catch(() => setLinks([]));
    apiGet('/esg/audit-findings').then((r) => setFinds(r.data || [])).catch(() => setFinds([]));
    apiGet('/esg/public-page').then((r) => setPages({ data: r.data || [], published: r.published || [] })).catch(() => {});
    apiGet(`/esg/reports?year=${year}`).then((r) => setVersions((r.data?.versions || []).filter((v) => ['in_review', 'approved', 'published'].includes(v.status)))).catch(() => setVersions([]));
  }, [year]);
  useEffect(() => { load(); }, [load]);
  const make = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    try { const r = await apiPost('/esg/auditors', v); message.success(r.emailed ? 'Link e-mailed to the auditor' : 'Link made: send it yourself'); setAdd(false); form.resetFields(); load(); } catch (e) { message.error(err(e)); }
  };
  const act = async (path, body, ok) => { try { await apiPost(path, body || {}); message.success(ok); load(); } catch (e) { message.error(err(e)); } };
  if (links === null) return <Skeleton active />;
  return (
    <div data-testid="esg-assurance">
      <Card size="small" style={card} title="External assurance: auditor access" extra={<Button type="primary" size="small" icon={<PlusOutlined />} onClick={() => setAdd(true)} disabled={!versions.length}>Give an auditor access</Button>}>
        <Paragraph type="secondary" style={{ fontSize: 12 }}>The auditor gets a read-only link (90 days) to a frozen version: the figures, the records behind each figure, and a place to ask questions, request samples and record findings. You answer them here; everything is in the change log.</Paragraph>
        {!versions.length && <Alert style={{ marginBottom: 8 }} type="info" showIcon message={`Freeze a ${year} version first (Versions & audit tab: send it for review).`} />}
        <Table size="small" rowKey="id" pagination={false} dataSource={links} locale={{ emptyText: 'No auditor links yet.' }}
          columns={[{ title: 'Auditor', dataIndex: 'name', render: (v, r) => <div>{v}<div><Text type="secondary" style={{ fontSize: 12 }}>{r.firm || r.email}</Text></div></div> },
            { title: 'Version', key: 'v', render: (_, r) => `${r.year} v${r.version}` }, { title: 'Open items', dataIndex: 'open_findings', render: (v) => (v ? <Tag color="gold">{v}</Tag> : 0) },
            { title: 'Access until', dataIndex: 'expires_at', render: (v, r) => (r.revoked ? '-' : v ? <Text type={new Date(v) < new Date() ? 'danger' : undefined}>{new Date(v).toLocaleDateString()}</Text> : '-') },
            { title: 'Last opened', dataIndex: 'last_opened_at', render: (v) => (v ? new Date(v).toLocaleString() : 'not yet') },
            { title: '', key: 'x', render: (_, r) => (r.revoked ? <Tag>stopped</Tag> : <Button size="small" danger onClick={() => act(`/esg/auditors/${r.id}/revoke`, null, 'Access stopped')}>Stop access</Button>) }]} />
      </Card>
      <Card size="small" style={card} title={`Auditor questions, sample requests and findings (${finds.filter((f) => !['closed', 'resolved'].includes(f.status)).length} open)`}
        extra={<Space><Button size="small" onClick={() => apiDownload('/esg/audit-findings.csv', 'esg-auditor-open-items.csv').catch((e) => message.error(err(e)))}>Open items (CSV)</Button>
          <Button size="small" onClick={() => apiDownload('/esg/audit-findings.csv?all=1', 'esg-auditor-items.csv').catch((e) => message.error(err(e)))}>All items (CSV)</Button></Space>}>
        <Table size="small" rowKey="id" pagination={{ pageSize: 10, hideOnSinglePage: true }} dataSource={finds} locale={{ emptyText: 'Nothing from auditors yet.' }}
          columns={[{ title: 'From', dataIndex: 'auditor' }, { title: 'Type', dataIndex: 'kind', render: (v) => <Tag>{v}</Tag> }, { title: 'Figure', dataIndex: 'metric' },
            { title: 'Text', dataIndex: 'text', render: (v, r) => <div>{v}{r.answer && <div><Text type="secondary" style={{ fontSize: 12 }}>Answer: {r.answer}</Text></div>}</div> },
            { title: 'Status', dataIndex: 'status', render: (v) => <Tag color={v === 'open' ? 'gold' : v === 'answered' ? 'blue' : v === 'resolved' ? 'cyan' : 'green'}>{v}</Tag> },
            { title: '', key: 'x', render: (_, r) => <Space size={4}>{!['closed', 'resolved'].includes(r.status) && <Button size="small" onClick={() => { setAnswer(r); setText(r.answer || ''); }}>Answer</Button>}
              {r.kind === 'finding' && !['closed', 'resolved'].includes(r.status) && <Button size="small" onClick={() => { setAnswer({ ...r, resolve: true }); setText(''); }}>Mark as resolved</Button>}
              {r.status === 'answered' && <Button size="small" onClick={() => act(`/esg/audit-findings/${r.id}/close`, null, 'Closed')}>Close</Button>}</Space> }]} />
      </Card>
      <Card size="small" style={card} title="Public ESG page for investors and customers">
        <Paragraph type="secondary" style={{ fontSize: 12 }}>A shareable page with the figures of a published version, the materiality heatmap and a fingerprint check (a SHA-256 fingerprint of the published figures: any change to a figure would change it). Only published (approved and locked) figures can be shared. The page is not listed in search engines.</Paragraph>
        <Space wrap style={{ marginBottom: 8 }}>
          {pages.published.length ? pages.published.map((p) => <Button key={p.id} onClick={() => act('/esg/public-page', { report_id: p.id }, 'Public page made')}>Make a page for {p.year} v{p.version}</Button>)
            : <Text type="secondary">Publish a version first (Versions & audit tab).</Text>}
        </Space>
        {pages.data.filter((p) => p.active).map((p) => (
          <Card key={p.id} size="small" style={{ marginTop: 8 }}>
            <Space align="start" wrap size={16}>
              <QRCode value={p.link} size={96} />
              <div><Text strong>{p.year} version {p.version}</Text><div><Text copyable={{ text: p.link }}><a href={p.link} target="_blank" rel="noreferrer">{p.link}</a></Text></div>
                <Text type="secondary" style={{ fontSize: 12 }}>{p.views} view(s)</Text>
                <div><Button size="small" danger style={{ marginTop: 6 }} onClick={() => act(`/esg/public-page/${p.id}/off`, null, 'Page switched off')}>Switch off</Button></div></div>
            </Space>
          </Card>))}
      </Card>
      <Modal open={add} onCancel={() => setAdd(false)} onOk={make} okText="Make the link" title="Give an auditor access" destroyOnClose>
        <Form form={form} layout="vertical" initialValues={{ show_records: true, report_id: versions[0]?.id }}>
          <Form.Item name="report_id" label="Version" rules={[{ required: true }]}><Select options={versions.map((v) => ({ value: v.id, label: `${v.year} version ${v.version} (${v.status_text})` }))} /></Form.Item>
          <Form.Item name="name" label="Auditor name" rules={[{ required: true, min: 2 }]}><Input maxLength={160} /></Form.Item>
          <Form.Item name="email" label="E-mail" rules={[{ required: true, type: 'email' }]}><Input maxLength={200} /></Form.Item>
          <Form.Item name="firm" label="Firm"><Input maxLength={200} /></Form.Item>
          <Form.Item name="show_records" label="Show the records behind each figure" valuePropName="checked"><Switch /></Form.Item>
        </Form>
      </Modal>
      <Modal open={!!answer} onCancel={() => setAnswer(null)} onOk={() => { act(`/esg/audit-findings/${answer.id}/${answer.resolve ? 'resolve' : 'answer'}`, { answer: text }, answer.resolve ? 'Marked as resolved: the auditor closes it' : 'Answer sent'); setAnswer(null); }}
        okText={answer?.resolve ? 'Mark as resolved' : 'Send answer'} okButtonProps={{ disabled: text.trim().length < 3 }} title={answer?.resolve ? 'What was fixed?' : 'Answer the auditor'}>
        {answer && <Paragraph>{answer.text}</Paragraph>}
        <Input.TextArea rows={4} value={text} onChange={(e) => setText(e.target.value)} maxLength={4000} placeholder="Answer, and where the evidence is (document number, link)" />
      </Modal>
    </div>
  );
}

// ------------------------------------------------------------------ transition scenarios (IFRS S2 / ESRS E1-9)
export function EsgScenarios() {
  const [d, setD] = useState(null);
  const [add, setAdd] = useState(false);
  const [ed, setEd] = useState(null);
  const saveEd = async () => { try { const r = await apiPut(`/esg/scenarios/${ed.id}`, { source: ed.source, pub_year: ed.pub_year || null }); setD(r.data); setEd(null); message.success('Saved'); } catch (e) { message.error(err(e)); } };
  const [form] = Form.useForm();
  const load = useCallback(() => apiGet('/esg/scenarios').then((r) => setD(r.data)).catch((e) => setD({ error: err(e) })), []);
  useEffect(() => { load(); }, [load]);
  if (!d) return null;
  if (d.error || !Array.isArray(d.scenarios)) return null;
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const prices = {};
    String(v.prices_text || '').split(/[\n,;]+/).forEach((p) => { const m = p.match(/(\d{4})\s*[:=]\s*([\d.]+)/); if (m) prices[m[1]] = Number(m[2]); });
    try { const r = await apiPost('/esg/scenarios', { ...v, prices }); setD(r.data); setAdd(false); form.resetFields(); } catch (e) { message.error(err(e)); }
  };
  const del = async (id) => { try { const r = await apiDelete(`/esg/scenarios/${id}`); setD(r.data); } catch (e) { message.error(err(e)); } };
  const years = d.scenarios[0]?.rows.map((r) => r.year) || [];
  const chart = years.map((y) => ({ y: String(y), ...Object.fromEntries(d.scenarios.map((s) => [s.name, s.rows.find((r) => r.year === y)?.plan_cost || 0])) }));
  const COL = ['#2a78d6', '#c2410c', '#15803d', '#7c3aed'];
  return (
    <Card size="small" style={card} title="Transition risk: carbon cost scenarios" data-testid="esg-scenarios"
      extra={<Space size={4}><Tag color="blue">IFRS S2</Tag><Tag color="purple">ESRS E1-9</Tag><Button size="small" type="primary" icon={<PlusOutlined />} onClick={() => setAdd(true)}>Add scenario</Button></Space>}>
      {!d.has_path && <Alert style={{ marginBottom: 8 }} type="info" showIcon message="Add GHG data and a target (Decarbonisation tab) to build the emissions pathway the scenarios use." />}
      {!d.scenarios.length ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Add carbon price paths (for example low, central, high) from your own source: law, a central bank scenario set or an internal price." /> : (<>
        <Table size="small" rowKey="id" pagination={false} dataSource={d.scenarios} style={{ marginBottom: 8 }}
          columns={[{ title: 'Scenario', dataIndex: 'name', render: (v, s) => <div>{v}<div><Text type="secondary" style={{ fontSize: 12 }}>{s.source}{s.pub_year ? ` (${s.pub_year})` : ''}</Text> <Button type="link" size="small" style={{ padding: 0 }} onClick={() => setEd({ id: s.id, source: s.source, pub_year: s.pub_year })}>edit source</Button></div></div> },
            { title: 'Prices', key: 'p', render: (_, s) => Object.entries(s.prices).map(([y, p]) => `${y}: ${p}`).join(', ') + ` ${s.currency}/t` },
            { title: 'Charged', dataIndex: 'free_pct', render: (v) => `${100 - (v || 0)}%` },
            { title: 'Cost with your plan (total)', key: 't', render: (_, s) => `${s.currency} ${fmt(s.total_plan, 0)}` },
            { title: 'Saved by your plan', key: 'sv', render: (_, s) => <div>{s.currency} {fmt(s.saved_by_plan, 0)}{s.saved_note && <div><Text type="secondary" style={{ fontSize: 12 }}>{s.saved_note}</Text></div>}</div> },
            { title: 'Peak year', key: 'pk', render: (_, s) => (s.peak_year ? <div>{s.peak_year}: {s.currency} {fmt(s.peak_cost, 0)}<div><Text type="secondary" style={{ fontSize: 12 }}>{[s.peak_pct_ebitda != null && `${s.peak_pct_ebitda}% of EBITDA`, s.peak_pct_revenue != null && `${s.peak_pct_revenue}% of revenue`].filter(Boolean).join(' · ') || 'Add revenue / EBITDA (Scope 2 & energy tab) for the share'}</Text></div></div> : '-') },
            { title: '', key: 'x', render: (_, s) => <Button size="small" danger onClick={() => del(s.id)}>Remove</Button> }]} />
        {chart.length > 0 && <div style={{ width: '100%', height: 240 }} role="img" aria-label="Carbon cost per year by scenario, with your decarbonisation plan">
          <ResponsiveContainer><BarChart data={chart} margin={{ top: 6, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid stroke="#eef0f3" vertical={false} /><XAxis dataKey="y" tick={{ fontSize: 11 }} /><YAxis tick={{ fontSize: 11 }} width={64} />
            <Tooltip formatter={(v, n) => [`${fmt(v, 0)}`, n]} /><Legend wrapperStyle={{ fontSize: 12 }} />
            {d.scenarios.slice(0, 4).map((s, i) => <Bar key={s.id} dataKey={s.name} fill={COL[i]} isAnimationActive={false} radius={[3, 3, 0, 0]}>{d.scenarios.length === 1 && chart.map((_, k) => <Cell key={k} fill={COL[i]} />)}</Bar>)}
          </BarChart></ResponsiveContainer></div>}
      </>)}
      <Paragraph type="secondary" style={{ fontSize: 12, marginBottom: 0, marginTop: 8 }}>{d.note}</Paragraph>
      <Modal open={!!ed} onCancel={() => setEd(null)} onOk={saveEd} okText="Save" title="Where the prices come from">
        {ed && <><Input style={{ marginBottom: 8 }} value={ed.source} onChange={(e) => setEd({ ...ed, source: e.target.value })} maxLength={300} placeholder="e.g. NGFS Phase V, Net Zero 2050 scenario" />
          <InputNumber style={{ width: '100%' }} min={1990} max={2100} value={ed.pub_year} onChange={(v) => setEd({ ...ed, pub_year: v })} placeholder="Publication year of the source" /></>}
      </Modal>
      <Modal open={add} onCancel={() => setAdd(false)} onOk={save} okText="Add" title="Add a carbon price scenario" destroyOnClose>
        <Form form={form} layout="vertical" initialValues={{ currency: 'USD', free_pct: 0 }}>
          <Paragraph type="secondary" style={{ fontSize: 12 }}>The cost is worked out on the emissions of your decarbonisation pathway (the scopes of your GHG target).</Paragraph>
          <Form.Item name="name" label="Name" rules={[{ required: true, min: 2 }]}><Input maxLength={80} placeholder="Central" /></Form.Item>
          <Form.Item name="source" label="Where the prices come from" rules={[{ required: true, min: 4 }]}><Input maxLength={300} placeholder="e.g. national carbon tax law, NGFS scenario you chose, internal price policy" /></Form.Item>
          <Form.Item name="prices_text" label="Price per tonne by year" rules={[{ required: true }]} extra="One per line or separated by commas, e.g. 2026: 20, 2030: 60, 2035: 100"><Input.TextArea rows={3} /></Form.Item>
          <Row gutter={10}>
            <Col span={12}><Form.Item name="currency" label="Currency"><Input maxLength={3} /></Form.Item></Col>
            <Col span={12}><Form.Item name="free_pct" label="Not charged (%)" tooltip="Free allocation or exemptions"><InputNumber min={0} max={100} style={{ width: '100%' }} /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>
    </Card>
  );
}
