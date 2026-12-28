// ESG value chain (2026-12-27): Scope 3 by the 15 GHG Protocol categories, supplier data requests, target tracking,
// satellite methane screening for climate disclosures. Data: /api/esg/scope3*, /api/esg/suppliers*, /api/esg/plan,
// /api/satellite/methane-reconciliation. Charts follow the dataviz rules: one axis, named series, recessive grid.
import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert, Button, Card, Col, Descriptions, Drawer, Empty, Form, Input, InputNumber, Modal, Progress, Row, Select, Skeleton, Slider, Space, Statistic,
  Table, Tag, Typography, message,
} from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { apiGet, apiPost, apiPut } from '../services/api';
import { Link } from 'react-router-dom';
import { EsgScope3Target } from './EsgPart7';

const { Text, Paragraph } = Typography;
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';
const fmt = (v, d = 1) => (typeof v === 'number' ? v.toLocaleString(undefined, { maximumFractionDigits: d }) : '-');
const card = { borderRadius: 12, marginBottom: 12 };
const REL = { yes: ['green', 'Relevant'], no: ['default', 'Not relevant'], unknown: ['gold', 'Not screened'] };
const RSTATE = { sent: ['blue', 'Waiting'], answered: ['gold', 'Answered: review'], accepted: ['green', 'Accepted'], rejected: ['red', 'Rejected'], void: ['default', 'Cancelled'] };

function ScreenModal({ row, year, meta, onClose }) {
  const [form] = Form.useForm();
  useEffect(() => { form.setFieldsValue({ relevant: row.relevant, reason: row.reason, method: row.method, data_quality: row.data_quality }); }, [row, form]);
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    try { await apiPut('/esg/scope3/screen', { ...v, year, category: row.category }); message.success('Saved'); onClose(true); } catch (e) { message.error(err(e)); }
  };
  return (
    <Modal open onCancel={() => onClose(false)} onOk={save} okText="Save" title={`Category ${row.category}: ${row.name}`} destroyOnClose>
      <Paragraph type="secondary" style={{ fontSize: 12 }}>{row.help}</Paragraph>
      <Form form={form} layout="vertical">
        <Form.Item name="relevant" label="Is it relevant for you?"><Select options={[{ value: 'yes', label: 'Yes, relevant' }, { value: 'no', label: 'No, not relevant' }, { value: 'unknown', label: 'Not screened yet' }]} /></Form.Item>
        <Form.Item noStyle shouldUpdate>{({ getFieldValue }) => (
          <Form.Item name="reason" label={getFieldValue('relevant') === 'no' ? 'Why not (required)' : 'Notes (sources, estimate basis)'}
            rules={getFieldValue('relevant') === 'no' ? [{ required: true, message: 'Say why it is excluded' }] : []}>
            <Input.TextArea rows={2} maxLength={1000} />
          </Form.Item>)}
        </Form.Item>
        <Row gutter={10}>
          <Col span={12}><Form.Item name="method" label="Main method"><Select allowClear options={Object.entries(meta.methods).map(([value, label]) => ({ value, label }))} /></Form.Item></Col>
          <Col span={12}><Form.Item name="data_quality" label="Data quality"><Select allowClear options={Object.entries(meta.quality).map(([value, label]) => ({ value: Number(value), label: `${value} - ${label}` }))} /></Form.Item></Col>
        </Row>
      </Form>
    </Modal>
  );
}

function NewRequest({ year, onClose }) {
  const [form] = Form.useForm();
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    try {
      const r = await apiPost('/esg/suppliers', { ...v, year });
      if (r.emailed) message.success('Request e-mailed to the supplier');
      else Modal.info({ title: 'Saved, but the e-mail could not be sent', content: <span>Send this link yourself: <Text copyable>{r.link}</Text></span> });
      onClose(true);
    } catch (e) { message.error(err(e)); }
  };
  return (
    <Modal open onCancel={() => onClose(false)} onOk={save} okText="Send request" title={`Ask a supplier for their ${year} figures`} destroyOnClose>
      <Paragraph type="secondary" style={{ fontSize: 12 }}>The supplier gets a link (valid 60 days, no account needed) to give their Scope 1 and 2 emissions, the share allocated to you, renewable electricity, targets and safety figures. You review each answer before it goes into your inventory.</Paragraph>
      <Form form={form} layout="vertical">
        <Form.Item name="supplier_name" label="Supplier" rules={[{ required: true, min: 2 }]}><Input maxLength={200} /></Form.Item>
        <Form.Item name="contact_email" label="Contact e-mail" rules={[{ required: true, type: 'email' }]}><Input maxLength={200} /></Form.Item>
        <Form.Item name="message" label="Message (optional)"><Input.TextArea rows={2} maxLength={1000} placeholder="e.g. Please allocate by tonnes delivered to us." /></Form.Item>
      </Form>
    </Modal>
  );
}

function AnswerDrawer({ req, onClose }) {
  const [note, setNote] = useState('');
  if (!req) return null;
  const a = req.answer || {};
  const act = async (action) => {
    try { await apiPost(`/esg/suppliers/${req.id}/${action}`, { note }); message.success(action === 'accept' ? 'Added to your Scope 3 (category 1)' : 'Saved'); onClose(true); } catch (e) { message.error(err(e)); }
  };
  return (
    <Drawer open onClose={() => onClose(false)} width={560} title={`${req.supplier_name}: ${req.year}`} data-testid="esg-supplier-answer"
      extra={req.status === 'answered' && <Space><Button danger onClick={() => act('reject')} disabled={!note.trim()}>Reject</Button><Button type="primary" onClick={() => act('accept')} disabled={!(a.allocated_t > 0)}>Accept into Scope 3</Button></Space>}>
      <Descriptions size="small" column={1} bordered>
        <Descriptions.Item label="Answered by">{a.respondent_name}{a.respondent_role ? `, ${a.respondent_role}` : ''} · {req.answered_at ? new Date(req.answered_at).toLocaleString() : ''}</Descriptions.Item>
        <Descriptions.Item label="Their Scope 1 / Scope 2">{fmt(a.scope1_t)} t / {fmt(a.scope2_t)} t CO2e</Descriptions.Item>
        <Descriptions.Item label="Allocated to you"><Text strong>{fmt(a.allocated_t)} t CO2e</Text>{a.method ? <div><Text type="secondary">{a.method}</Text></div> : null}</Descriptions.Item>
        <Descriptions.Item label="Third-party verified">{a.verified ? 'Yes (as stated by the supplier)' : 'No / not stated'}</Descriptions.Item>
        <Descriptions.Item label="Renewable electricity">{a.renewable_pct != null ? `${fmt(a.renewable_pct)} %` : '-'}</Descriptions.Item>
        <Descriptions.Item label="Climate target">{{ none: 'None', set: 'Set by the supplier', validated: 'Externally validated (as stated)' }[a.has_target] || '-'}{a.target_text ? ` · ${a.target_text}` : ''}</Descriptions.Item>
        <Descriptions.Item label="Lost-time injury frequency">{a.ltifr != null ? fmt(a.ltifr, 2) : '-'}</Descriptions.Item>
        <Descriptions.Item label="Human rights policy">{a.human_rights_policy ? 'Yes' : 'No / not stated'}</Descriptions.Item>
        {a.notes && <Descriptions.Item label="Notes">{a.notes}</Descriptions.Item>}
      </Descriptions>
      {req.status === 'answered' && <>
        <Input.TextArea style={{ marginTop: 12 }} rows={2} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="Your check (for example: compared with delivery tonnes). Required to reject." />
        {!(a.allocated_t > 0) && <Alert style={{ marginTop: 8 }} type="info" showIcon message="No figure was allocated to you, so nothing can be added to the inventory. Reject it or ask again." />}
      </>}
      {req.decision_note && <Paragraph style={{ marginTop: 12 }} type="secondary">Decision note: {req.decision_note}</Paragraph>}
    </Drawer>
  );
}

export function EsgScope3({ year }) {
  const [d, setD] = useState(null);
  const [reqs, setReqs] = useState([]);
  const [screen, setScreen] = useState(null);
  const [newReq, setNewReq] = useState(false);
  const [open, setOpen] = useState(null);
  const [bulk, setBulk] = useState(null);
  const saveBulk = async () => {
    const todo = Object.entries(bulk).filter(([, v]) => v.relevant && v.relevant !== 'unknown');
    const miss = todo.filter(([, v]) => v.relevant === 'no' && !(v.reason || '').trim());
    if (miss.length) { message.error('Give a reason for each category marked not relevant.'); return; }
    try { for (const [c, v] of todo) await apiPut('/esg/scope3/screen', { year, category: Number(c), relevant: v.relevant, reason: v.reason }); message.success(`${todo.length} categories screened`); setBulk(null); load(); } catch (e) { message.error(err(e)); }
  };
  const load = useCallback(() => {
    apiGet(`/esg/scope3?year=${year}`).then((r) => setD(r.data)).catch((e) => setD({ error: err(e) }));
    apiGet(`/esg/suppliers?year=${year}`).then((r) => setReqs(r.data || [])).catch(() => setReqs([]));
  }, [year]);
  useEffect(() => { load(); }, [load]);
  if (!d) return <Skeleton active />;
  if (d.error) return <Alert type="warning" showIcon message={d.error} />;
  const setCat = async (id, v) => { try { await apiPut(`/esg/scope3/entries/${id}`, { s3_category: v }); load(); } catch (e) { message.error(err(e)); } };
  const act = async (r, action) => { try { const x = await apiPost(`/esg/suppliers/${r.id}/${action}`, {}); message.success(action === 'resend' ? (x.emailed ? 'Sent again' : 'Saved; the e-mail failed') : 'Cancelled'); load(); } catch (e) { message.error(err(e)); } };
  const chart = d.categories.filter((c) => c.t > 0).map((c) => ({ name: `${c.category}. ${c.name}`, t: c.t }));
  return (
    <div data-testid="esg-scope3">
      {d.locked && <Alert style={card} type="info" showIcon message={`${year} is published: categories and screening are locked.`} />}
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 10 }}><Statistic title={`Scope 3 ${year} (t CO2e)`} value={d.total_t} precision={1} /></Card></Col>
        <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 10 }}><Statistic title="Categories screened" value={d.screened} suffix="/ 15" /></Card></Col>
        <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 10 }}><Statistic title="Supplier-specific data" value={d.supplier_specific_pct ?? '-'} suffix={d.supplier_specific_pct != null ? '%' : ''} /></Card></Col>
        <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 10 }}><Text type="secondary">Lines with a category</Text>
          <Progress percent={d.total_t ? Math.round((100 * d.categorised_t) / d.total_t) : 0} size="small" /></Card></Col>
      </Row>
      {d.missing.length > 0 && <Alert style={card} type="warning" showIcon message={`Before you report Scope 3 (${d.missing.length})`}
        description={<ul style={{ margin: 0, paddingLeft: 18 }}>{d.missing.slice(0, 8).map((m) => <li key={m}>{m}</li>)}{d.missing.length > 8 && <li>and {d.missing.length - 8} more</li>}</ul>} />}
      <EsgScope3Target />
      <Card size="small" style={card} title="The 15 Scope 3 categories" extra={!d.locked && <Space><Link to="/esg?tab=materiality">Materiality heatmap</Link>
        <Button size="small" type="primary" onClick={() => setBulk(Object.fromEntries(d.categories.filter((c) => c.category).map((c) => [c.category, { relevant: c.relevant, reason: c.reason || '' }])))}>Screen all categories</Button></Space>}>
        <Table size="small" rowKey="category" pagination={false} dataSource={d.categories} scroll={{ x: 900 }}
          columns={[
            { title: '#', dataIndex: 'category', width: 40 },
            { title: 'Category', dataIndex: 'name', render: (v, r) => <div><Text strong>{v}</Text><div><Text type="secondary" style={{ fontSize: 12 }}>{r.help}</Text></div></div> },
            { title: 'Screening', key: 'rel', width: 150, render: (_, r) => <div><Tag color={REL[r.relevant][0]}>{REL[r.relevant][1]}</Tag>{r.reason && <div><Text type="secondary" style={{ fontSize: 12 }}>{r.reason}</Text></div>}</div> },
            { title: 't CO2e', dataIndex: 't', width: 90, render: (v) => (v ? fmt(v) : '-') },
            { title: 'Method / quality', key: 'm', width: 190, render: (_, r) => <span>{r.method ? d.methods[r.method] : '-'}{r.data_quality ? <div><Text type="secondary" style={{ fontSize: 12 }}>Quality {r.data_quality} of 5 (1 best)</Text></div> : null}
              {r.weighted_quality != null && <div><Text type="secondary" style={{ fontSize: 12 }}>Lines: {r.weighted_quality}</Text></div>}</span> },
            { title: '', key: 'x', width: 80, render: (_, r) => !d.locked && <Button size="small" onClick={() => setScreen(r)}>Screen</Button> },
          ]} />
        <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8, marginBottom: 0 }}>{d.note}</Paragraph>
      </Card>
      {chart.length > 0 && (
        <Card size="small" style={card} title={`Scope 3 by category, ${year} (t CO2e)`}>
          <div style={{ width: '100%', height: Math.max(160, chart.length * 38 + 40) }}>
            <ResponsiveContainer><ComposedChart layout="vertical" data={chart} margin={{ top: 4, right: 24, left: 8, bottom: 0 }}>
              <CartesianGrid stroke="#eef0f3" horizontal={false} /><XAxis type="number" tick={{ fontSize: 11 }} /><YAxis type="category" dataKey="name" width={240} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v) => [`${fmt(v)} t CO2e`, 'Emissions']} />
              <Bar dataKey="t" name="t CO2e" fill="#2a78d6" radius={[0, 4, 4, 0]} isAnimationActive={false} barSize={18} />
            </ComposedChart></ResponsiveContainer>
          </div>
        </Card>
      )}
      {d.uncategorised.length > 0 && (
        <Card size="small" style={card} title={`Scope 3 lines without a category (${d.uncategorised.length})`}>
          <Table size="small" rowKey="id" pagination={{ pageSize: 10, hideOnSinglePage: true }} dataSource={d.uncategorised}
            columns={[{ title: 'Line', dataIndex: 'description' }, { title: 'Month', dataIndex: 'month', width: 90 }, { title: 't CO2e', dataIndex: 't', width: 90, render: (v) => fmt(v, 2) },
              { title: 'Category', key: 'c', width: 300, render: (_, r) => <Select size="small" style={{ width: '100%' }} placeholder="Choose" disabled={d.locked} aria-label={`Category for ${r.description}`}
                onChange={(v) => setCat(r.id, v)} options={d.categories.map((c) => ({ value: c.category, label: `${c.category}. ${c.name}` }))} /> }]} />
        </Card>
      )}
      <Card size="small" style={card} title="Supplier data requests" extra={<Button type="primary" size="small" icon={<PlusOutlined />} onClick={() => setNewReq(true)}>Ask a supplier</Button>}>
        <Table size="small" rowKey="id" pagination={{ pageSize: 10, hideOnSinglePage: true }} dataSource={reqs} locale={{ emptyText: 'No requests yet. Ask your biggest suppliers first: they are usually most of category 1.' }}
          columns={[
            { title: 'Supplier', dataIndex: 'supplier_name', render: (v, r) => <div>{v}<div><Text type="secondary" style={{ fontSize: 12 }}>{r.contact_email}</Text></div></div> },
            { title: 'Status', key: 's', render: (_, r) => <span><Tag color={RSTATE[r.status][0]}>{r.expired ? 'Link expired' : RSTATE[r.status][1]}</Tag>{r.opened_at && r.status === 'sent' && <Text type="secondary" style={{ fontSize: 12 }}>opened</Text>}</span> },
            { title: 'Allocated to you', key: 'a', render: (_, r) => (r.answer?.allocated_t != null ? `${fmt(r.answer.allocated_t)} t` : '-') },
            { title: 'Sent', dataIndex: 'sent_at', render: (v) => new Date(v).toLocaleDateString() },
            { title: '', key: 'x', render: (_, r) => <Space wrap size={4}>
              {r.answer && <Button size="small" onClick={() => setOpen(r)}>{r.status === 'answered' ? 'Review' : 'View'}</Button>}
              {r.status === 'sent' && <Button size="small" onClick={() => act(r, 'resend')}>Send again</Button>}
              {['sent', 'answered'].includes(r.status) && <Button size="small" danger onClick={() => act(r, 'void')}>Cancel</Button>}</Space> },
          ]} />
      </Card>
      {bulk && <Modal open width={820} title={`Screen all 15 categories for ${year}`} onCancel={() => setBulk(null)} onOk={saveBulk} okText="Save all">
        <Paragraph type="secondary" style={{ fontSize: 12 }}>Start with Category 1 (purchased goods and services): it is usually the largest. A category marked not relevant needs a reason.</Paragraph>
        {d.categories.filter((c) => c.category).map((c) => (
          <Row key={c.category} gutter={8} style={{ marginBottom: 6 }} align="middle">
            <Col span={9}><Text>{c.category}. {c.name}</Text></Col>
            <Col span={5}><Select size="small" style={{ width: '100%' }} value={bulk[c.category]?.relevant} onChange={(v) => setBulk({ ...bulk, [c.category]: { ...bulk[c.category], relevant: v } })}
              options={[{ value: 'yes', label: 'Relevant' }, { value: 'no', label: 'Not relevant' }, { value: 'unknown', label: 'Not screened' }]} /></Col>
            <Col span={10}><Input size="small" value={bulk[c.category]?.reason} placeholder="Reason / method (spend-based, supplier data...)" onChange={(e) => setBulk({ ...bulk, [c.category]: { ...bulk[c.category], reason: e.target.value } })} /></Col>
          </Row>))}
      </Modal>}
      {screen && <ScreenModal row={screen} year={year} meta={d} onClose={(saved) => { setScreen(null); if (saved) load(); }} />}
      {newReq && <NewRequest year={year} onClose={(saved) => { setNewReq(false); if (saved) load(); }} />}
      {open && <AnswerDrawer req={open} onClose={(changed) => { setOpen(null); if (changed) load(); }} />}
    </div>
  );
}

const scopeName = (sc) => ({ 1: 'Scope 1', 2: 'Scope 2', 3: 'Scope 3', 12: 'Scopes 1 and 2', 13: 'Scopes 1 and 3', 23: 'Scopes 2 and 3', 123: 'Scopes 1, 2 and 3' }[String(sc)] || `Scopes ${String(sc).split('').join(' + ')}`);

function WhatIf({ t }) {
  const [miss, setMiss] = useState(10);
  const L = t.latest;
  const last = (t.actuals || []).find((a) => a.year === L.year);
  const n = t.target_year - L.year;
  if (!last || n <= 0 || L.required_annual_cut_pct == null) return null;
  const need = Math.max(0, L.required_annual_cut_pct) / 100;
  const got = need * (1 - miss / 100);
  const end = last.actual_t * (1 - got) ** n;
  const gap = end - t.target_t;
  return (
    <div style={{ marginTop: 12, padding: 10, background: '#f7f9fc', borderRadius: 8 }} data-testid="esg-whatif">
      <Text strong>What if you fall short?</Text>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <Text type="secondary" style={{ fontSize: 12 }}>Deliver this much less of the yearly cut needed:</Text>
        <Slider style={{ flex: 1, minWidth: 180 }} min={0} max={100} step={5} value={miss} onChange={setMiss} tooltip={{ formatter: (v) => `${v}%` }} aria-label="Shortfall in percent" />
        <Tag>{miss}%</Tag>
      </div>
      {need === 0 ? <Text>You are already below the {t.target_year} target level.</Text> : (
        <Text>If you miss the yearly cut by {miss}%, {t.target_year} emissions are about <b>{fmt(end)} t</b>: {gap > 0
          ? <b style={{ color: '#cf1322' }}>{fmt(gap)} t over the target</b> : <b style={{ color: '#389e0d' }}>still on target</b>} ({fmt(t.target_t)} t).</Text>)}
      <div><Text type="secondary" style={{ fontSize: 12 }}>Assumes the same cut every year from {L.year} ({fmt(L.required_annual_cut_pct)}% a year needed). A planning aid, not a forecast.</Text></div>
    </div>
  );
}

export function EsgTargetTracking() {
  const [d, setD] = useState(null);
  useEffect(() => { apiGet('/esg/plan').then((r) => setD(r.data)).catch(() => setD({})); }, []);
  const t = d?.target;
  if (!d) return null;
  if (!t || !t.actuals) return null;
  const rows = t.actuals.map((a) => ({ y: String(a.year), actual: a.actual_t, line: a.target_line_t }));
  const L = t.latest;
  return (
    <Card size="small" style={card} title={`Target tracking: ${t.target_pct}% below ${t.base_year} by ${t.target_year} (${scopeName(t.scopes)})`} data-testid="esg-target-tracking">
      <Row gutter={[16, 12]}>
        <Col xs={24} md={8}>
          {L ? (<Space direction="vertical">
            <Tag color={L.on_track ? 'green' : 'red'} style={{ fontSize: 13, padding: '2px 8px' }}>{L.year}: {L.on_track ? 'on the target line' : 'above the target line'}</Tag>
            <Statistic title={`Cut since ${t.base_year}`} value={L.achieved_pct} suffix="%" />
            <Statistic title={`${L.year} against the line`} value={`${L.gap_t > 0 ? '+' : ''}${fmt(L.gap_t)}`} suffix="t" valueStyle={{ color: L.on_track ? '#389e0d' : '#cf1322' }} />
            {L.required_annual_cut_pct != null && <Text type="secondary">To reach the target: about {fmt(L.required_annual_cut_pct)} % less each year from {L.year}.</Text>}
          </Space>) : <Text type="secondary">Tracking starts after the first full year after {t.base_year}.</Text>}
        </Col>
        <Col xs={24} md={16}>
          <div style={{ width: '100%', height: 220 }} role="img" aria-label="Actual emissions per year against the straight target line">
            <ResponsiveContainer><ComposedChart data={rows} margin={{ top: 6, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="#eef0f3" vertical={false} /><XAxis dataKey="y" tick={{ fontSize: 11 }} /><YAxis tick={{ fontSize: 11 }} width={56} />
              <Tooltip formatter={(v, n) => [`${fmt(v)} t CO2e`, n]} /><Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="actual" name={`Actual (${scopeName(t.scopes)})`} fill="#2a78d6" radius={[4, 4, 0, 0]} isAnimationActive={false} barSize={26} />
              <Line dataKey="line" name={`Target line (${scopeName(t.scopes)})`} stroke="#c2410c" strokeWidth={2} strokeDasharray="5 4" dot={false} isAnimationActive={false} />
            </ComposedChart></ResponsiveContainer>
          </div>
          {L && <WhatIf t={t} />}
        </Col>
      </Row>
      <Paragraph type="secondary" style={{ fontSize: 12, marginBottom: 0 }}>The target line goes straight from the base year to the target year. The current year is shown but not judged until it is complete.</Paragraph>
    </Card>
  );
}

export function EsgMethaneScreening() {
  const [d, setD] = useState(null);
  useEffect(() => { apiGet('/satellite/methane-reconciliation', { params: { months: 12 } }).then((r) => setD(r.data)).catch(() => setD({ sites: [] })); }, []);
  if (!d) return null;
  const sites = d.sites || [];
  const plumes = sites.reduce((n, x) => n + (x.plumes || 0), 0);
  const unexplained = sites.reduce((n, x) => n + (x.unexplained || 0), 0);
  const usable = sites.reduce((n, x) => n + (x.usable || 0), 0);
  return (
    <Card size="small" style={card} title="Methane screening from satellite (last 12 months)" data-testid="esg-methane"
      extra={<Space size={4}><Tag color="blue">IFRS S2 climate risk</Tag><Tag color="purple">ESRS E1</Tag><Tag>OGMP 2.0</Tag></Space>}>
      {!sites.length ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No oil, gas or plant site is watched for methane yet (Environmental > Satellite)." /> : (<>
        <Space wrap style={{ marginBottom: 8 }}><Link to="/hse-management/industry/oil_gas?tab=methane">Open the LDAR register</Link>
          {unexplained > 0 && <Link to="/hse-management/industry/oil_gas?tab=methane"><Button size="small" type="primary" danger>Raise a leak survey</Button></Link>}</Space>
        <Space wrap size={24}>
          <Statistic title="Sites screened" value={sites.length} />
          <Statistic title="Clear satellite passes" value={usable} />
          <Statistic title="Passes with a possible plume" value={plumes} />
          <Statistic title="Not explained by your flaring, venting or leak records" value={unexplained} valueStyle={{ color: unexplained ? '#cf1322' : undefined }} />
        </Space>
        <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8, marginBottom: 0 }}>
          {d.note} Use unexplained passes as evidence that leak detection and repair works (or needs to), not as tonnes in Scope 1.
        </Paragraph>
      </>)}
    </Card>
  );
}
