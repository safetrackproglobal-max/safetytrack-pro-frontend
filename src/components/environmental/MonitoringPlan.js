// Environmental > Monitor > Monitoring plan (2026-12-14): sampling points with frequency and permit limits, due / overdue,
// missed samples, 12-month baseline, results against limits with trends, CAPA from a result over the limit.
// Data: /api/env/monitoring/* (app.py ENVIRONMENTAL MONITORING PLAN + COMMUNITY COMPLAINTS).
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useHistory, useLocation } from 'react-router-dom';
import {
  Alert, Button, Card, Col, DatePicker, Drawer, Empty, Form, Input, InputNumber, Modal, Popconfirm, Progress, Row, Select, Space, Statistic, Table, Tag, Typography, message,
} from 'antd';
import { AimOutlined, DeleteOutlined, EditOutlined, PlusOutlined, ToolOutlined } from '@ant-design/icons';
import { CircleMarker, MapContainer, TileLayer, Tooltip as MapTip } from 'react-leaflet';
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import 'leaflet/dist/leaflet.css';
import dayjs from 'dayjs';
import { apiDelete, apiGet, apiPost, apiPut } from '../../services/api';

const { Text, Paragraph, Title } = Typography;
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';
const STATE = { overdue: ['Overdue', 'red', '#cf1322'], due_soon: ['Due soon', 'orange', '#d48806'], ok: ['On schedule', 'green', '#389e0d'], paused: ['Paused', 'default', '#8c8c8c'] };
const INK = '#5c6670';
const GRID = '#eef0f3';
const BLUE = '#0072B2';
const OVER = '#D55E00';
const limitText = (p) => [p.min != null ? `min ${p.min}` : null, p.max != null ? `max ${p.max}` : null].filter(Boolean).join(' · ') || 'record only';

function PointForm({ initial, presets, people, onClose, onSaved }) {
  const [form] = Form.useForm();
  const [params, setParams] = useState(initial?.params || []);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    form.setFieldsValue(initial ? { ...initial, baseline_start: initial.baseline_start ? dayjs(initial.baseline_start) : null }
      : { kind: 'surface_water', frequency_days: 30 });
    if (!initial && presets) setParams(presets.presets.surface_water || []);
  }, [initial, presets, form]);
  const kindChange = (k) => { if (!initial) setParams(presets?.presets?.[k] || []); };
  const setP = (i, k, v) => setParams((ps) => ps.map((p, j) => (j === i ? { ...p, [k]: v } : p)));
  const here = () => navigator.geolocation?.getCurrentPosition((p) => form.setFieldsValue({ lat: +p.coords.latitude.toFixed(6), lon: +p.coords.longitude.toFixed(6) }),
    () => message.error('Could not get your location.'), { enableHighAccuracy: true, timeout: 15000 });
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    setBusy(true);
    try {
      const body = { ...v, baseline_start: v.baseline_start ? v.baseline_start.format('YYYY-MM-DD') : null, params: params.filter((p) => p.label) };
      if (initial) await apiPut(`/env/monitoring/points/${initial.id}`, body); else await apiPost('/env/monitoring/points', body);
      message.success('Saved'); onSaved(); onClose();
    } catch (e) { message.error(err(e)); } finally { setBusy(false); }
  };
  return (
    <Modal open width={820} onCancel={onClose} onOk={save} confirmLoading={busy} okText="Save" title={initial ? `Edit ${initial.name}` : 'New monitoring point'} destroyOnClose>
      <Form form={form} layout="vertical">
        <Row gutter={10}>
          <Col xs={24} md={12}><Form.Item name="name" label="Name" rules={[{ required: true, min: 2 }]}><Input maxLength={160} placeholder="e.g. DF-1 north fence, Outfall 1, BH-3" /></Form.Item></Col>
          <Col xs={12} md={6}><Form.Item name="kind" label="What is monitored" rules={[{ required: true }]}>
            <Select onChange={kindChange} disabled={!!initial} options={Object.entries(presets?.kinds || {}).map(([k, l]) => ({ value: k, label: l }))} /></Form.Item></Col>
          <Col xs={12} md={6}><Form.Item name="frequency_days" label="How often" rules={[{ required: true }]}>
            <Select options={Object.entries(presets?.frequencies || {}).map(([d, l]) => ({ value: Number(d), label: l }))} /></Form.Item></Col>
          <Col xs={24} md={8}><Form.Item name="site_label" label="Site / area"><Input maxLength={160} /></Form.Item></Col>
          <Col xs={12} md={8}><Form.Item name="permit_ref" label="Permit / licence reference"><Input maxLength={120} /></Form.Item></Col>
          <Col xs={12} md={8}><Form.Item name="responsible_id" label="Person who samples"><Select allowClear showSearch optionFilterProp="label" options={people.map((p) => ({ value: p.id, label: p.name }))} /></Form.Item></Col>
          <Col xs={8} md={6}><Form.Item name="lat" label="Latitude"><InputNumber style={{ width: '100%' }} step={0.0001} /></Form.Item></Col>
          <Col xs={8} md={6}><Form.Item name="lon" label="Longitude"><InputNumber style={{ width: '100%' }} step={0.0001} /></Form.Item></Col>
          <Col xs={8} md={4}><Form.Item label=" "><Button icon={<AimOutlined />} onClick={here}>Here</Button></Form.Item></Col>
          <Col xs={24} md={8}><Form.Item name="baseline_start" label="Baseline start (12 months)" tooltip="Month the 12-month baseline begins. Leave empty if no baseline is needed.">
            <DatePicker picker="month" style={{ width: '100%' }} /></Form.Item></Col>
        </Row>
        <Text strong>Parameters and limits</Text>
        <Paragraph type="secondary" style={{ fontSize: 12, marginBottom: 6 }}>Enter the limits in your permit. Defaults are filled only where a published guideline exists, and say which one.</Paragraph>
        <Table size="small" rowKey={(_, i) => i} pagination={false} dataSource={params} columns={[
          { title: 'Parameter', key: 'l', render: (_, p, i) => <Input size="small" value={p.label} onChange={(e) => setP(i, 'label', e.target.value)} /> },
          { title: 'Unit', key: 'u', width: 110, render: (_, p, i) => <Input size="small" value={p.unit} onChange={(e) => setP(i, 'unit', e.target.value)} /> },
          { title: 'Min', key: 'mn', width: 90, render: (_, p, i) => <InputNumber size="small" value={p.min} onChange={(v) => setP(i, 'min', v)} style={{ width: '100%' }} /> },
          { title: 'Max', key: 'mx', width: 90, render: (_, p, i) => <InputNumber size="small" value={p.max} onChange={(v) => setP(i, 'max', v)} style={{ width: '100%' }} /> },
          { title: 'Source of the limit', key: 's', render: (_, p, i) => <Input size="small" value={p.source} placeholder="Permit condition" onChange={(e) => setP(i, 'source', e.target.value)} /> },
          { title: '', key: 'x', width: 40, render: (_, p, i) => <Button size="small" type="text" icon={<DeleteOutlined />} onClick={() => setParams((ps) => ps.filter((_, j) => j !== i))} /> },
        ]} />
        <Button size="small" icon={<PlusOutlined />} style={{ marginTop: 6 }} onClick={() => setParams((ps) => [...ps, { key: '', label: '', unit: '', min: null, max: null, source: '' }])}>Add parameter</Button>
        <Form.Item name="notes" label="Notes" style={{ marginTop: 10 }}><Input.TextArea rows={2} maxLength={2000} /></Form.Item>
      </Form>
    </Modal>
  );
}

function ResultForm({ point, onClose, onSaved }) {
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const readings = {};
    point.params.forEach((p) => { if (v[`r_${p.key}`] !== undefined && v[`r_${p.key}`] !== null) readings[p.key] = v[`r_${p.key}`]; });
    if (!Object.keys(readings).length) { message.warning('Enter at least one result.'); return; }
    setBusy(true);
    try {
      const r = await apiPost(`/env/monitoring/points/${point.id}/results`, { readings, sampled_at: v.sampled_at.format('YYYY-MM-DDTHH:mm:ss'), lab_ref: v.lab_ref, notes: v.notes });
      message[r.data.exceed ? 'warning' : 'success'](r.data.exceed ? `${r.data.exceed} result(s) outside the limit: supervisors have been told` : 'Result saved');
      onSaved(); onClose();
    } catch (e) { message.error(err(e)); } finally { setBusy(false); }
  };
  return (
    <Modal open onCancel={onClose} onOk={save} confirmLoading={busy} okText="Save result" title={`Result for ${point.name}`} destroyOnClose width={640}>
      <Form form={form} layout="vertical" initialValues={{ sampled_at: dayjs() }}>
        <Row gutter={10}>
          {point.params.map((p) => (
            <Col xs={12} md={8} key={p.key}>
              <Form.Item name={`r_${p.key}`} label={`${p.label}${p.unit ? ` (${p.unit})` : ''}`} extra={<span style={{ fontSize: 11 }}>{limitText(p)}</span>}>
                <InputNumber style={{ width: '100%' }} step={0.01} />
              </Form.Item>
            </Col>))}
        </Row>
        <Row gutter={10}>
          <Col xs={24} md={12}><Form.Item name="sampled_at" label="Sampled" rules={[{ required: true }]}><DatePicker showTime style={{ width: '100%' }} /></Form.Item></Col>
          <Col xs={24} md={12}><Form.Item name="lab_ref" label="Laboratory reference"><Input maxLength={80} /></Form.Item></Col>
        </Row>
        <Form.Item name="notes" label="Notes"><Input.TextArea rows={2} maxLength={2000} /></Form.Item>
      </Form>
    </Modal>
  );
}

function ParamChart({ p, series }) {
  const rows = (series || []).map((x) => ({ d: dayjs(x.at).format('D MMM YY'), v: x.value }));
  if (rows.length < 2) return null;
  return (
    <div style={{ marginBottom: 10 }}>
      <Text strong style={{ fontSize: 12 }}>{p.label}{p.unit ? ` (${p.unit})` : ''} · {limitText(p)}</Text>
      <ResponsiveContainer width="100%" height={150}>
        <LineChart data={rows} margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="d" tick={{ fontSize: 10, fill: INK }} tickLine={false} axisLine={{ stroke: GRID }} minTickGap={16} />
          <YAxis tick={{ fontSize: 10, fill: INK }} width={44} tickLine={false} axisLine={false} domain={['auto', 'auto']} />
          <Tooltip />
          {p.max != null && <ReferenceLine y={p.max} stroke={OVER} strokeDasharray="4 4" ifOverflow="extendDomain" />}
          {p.min != null && <ReferenceLine y={p.min} stroke={OVER} strokeDasharray="4 4" ifOverflow="extendDomain" />}
          <Line type="linear" dataKey="v" name={p.label} stroke={BLUE} strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function PointDrawer({ id, canManage, me, onClose, onChanged, onEdit, onRecord }) {
  const [d, setD] = useState(null);
  const history = useHistory();
  const load = useCallback(() => apiGet(`/env/monitoring/points/${id}`).then((r) => setD(r.data)).catch((e) => message.error(err(e))), [id]);
  useEffect(() => { load(); }, [load]);
  const delResult = async (rid) => { try { await apiDelete(`/env/monitoring/results/${rid}`); load(); onChanged(); } catch (e) { message.error(err(e)); } };
  const capa = async (r) => {
    try {
      const x = await apiPost('/capa', { title: `${d.name}: result over the limit on ${dayjs(r.at).format('D MMM')}`, owner_id: d.responsible_id || me,
        due_date: dayjs().add(14, 'day').format('YYYY-MM-DD'), priority: 'high', source_type: 'env_monitoring', source_id: r.id });
      message.success('CAPA raised'); history.push(`/capa?open=${x.data.id}`);
    } catch (e) { message.error(err(e)); }
  };
  return (
    <Drawer open width={760} onClose={onClose} title={d ? d.name : 'Monitoring point'} destroyOnClose
      extra={d && <Space>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => onRecord(d)}>Record result</Button>
        {canManage && <Button icon={<EditOutlined />} onClick={() => onEdit(d)}>Edit</Button>}
      </Space>}>
      {!d ? null : <>
        <Space wrap style={{ marginBottom: 10 }}>
          <Tag>{d.kind_label}</Tag><Tag color={STATE[d.state][1]}>{STATE[d.state][0]}</Tag>
          <Text type="secondary">{d.frequency_label} · next due {dayjs(d.due).format('D MMM YYYY')}{d.permit_ref ? ` · permit ${d.permit_ref}` : ''}{d.responsible ? ` · ${d.responsible}` : ''}</Text>
        </Space>
        <Row gutter={8} style={{ marginBottom: 12 }}>
          <Col span={6}><Statistic title="Samples (12 months)" value={d.samples_12m} /></Col>
          <Col span={6}><Statistic title="Missed periods" value={d.missed_12m} suffix={`/ ${d.expected_12m}`} /></Col>
          <Col span={6}><Statistic title="Over the limit" value={d.exceed_12m} /></Col>
          <Col span={6}>{d.baseline ? <><Text type="secondary" style={{ fontSize: 12 }}>Baseline</Text><Progress percent={Math.round((100 * d.baseline.covered) / 12)} format={() => `${d.baseline.covered}/12`} size="small" /></> : null}</Col>
        </Row>
        {d.baseline && d.baseline.gaps.length > 0 && <Alert type="warning" showIcon style={{ marginBottom: 10 }} message={`Baseline months without a sample: ${d.baseline.gaps.map((g) => dayjs(`${g}-01`).format('MMM YYYY')).join(', ')}`} />}
        {d.params.map((p) => <ParamChart key={p.key} p={p} series={d.series[p.key]} />)}
        <Text strong>Results</Text>
        <Table size="small" rowKey="id" pagination={{ pageSize: 10 }} dataSource={d.results} locale={{ emptyText: 'No results yet.' }} columns={[
          { title: 'Sampled', key: 'a', width: 120, render: (_, r) => dayjs(r.at).format('D MMM YYYY') },
          { title: 'Results', key: 'r', render: (_, r) => <Space size={[4, 4]} wrap>{r.results.map((x) => (
            <Tag key={x.key} color={x.status === 'over' || x.status === 'under' ? 'red' : undefined}>{x.label} {x.value}{x.unit ? ` ${x.unit}` : ''}</Tag>))}</Space> },
          { title: '', key: 'x', width: 120, render: (_, r) => <Space>
            {r.exceed > 0 && canManage && <Button size="small" icon={<ToolOutlined />} onClick={() => capa(r)}>CAPA</Button>}
            {(canManage || r.user_id === me) && <Popconfirm title="Delete this result?" onConfirm={() => delResult(r.id)}><Button size="small" type="text" icon={<DeleteOutlined />} /></Popconfirm>}
          </Space> },
        ]} />
        {d.params.some((p) => p.source) && <Paragraph type="secondary" style={{ fontSize: 12 }}>Limits: {d.params.filter((p) => p.source).map((p) => `${p.label}: ${p.source}`).join('; ')}.</Paragraph>}
      </>}
    </Drawer>
  );
}

export default function MonitoringPlan() {
  const location = useLocation();
  const [d, setD] = useState(null);
  const [presets, setPresets] = useState(null);
  const [people, setPeople] = useState([]);
  const [edit, setEdit] = useState(null);
  const [record, setRecord] = useState(null);
  const [open, setOpen] = useState(() => Number(new URLSearchParams(location.search).get('point')) || null);
  const [filter, setFilter] = useState('all');
  const load = useCallback(() => apiGet('/env/monitoring/points').then(setD).catch((e) => message.error(err(e))), []);
  useEffect(() => {
    load();
    apiGet('/env/monitoring/presets').then(setPresets).catch(() => {});
    apiGet('/inspections/people').then((r) => setPeople(r.data || [])).catch(() => {});
  }, [load]);
  const rows = useMemo(() => (d?.data || []).filter((p) => filter === 'all' || p.state === filter || p.kind === filter), [d, filter]);
  const mapped = rows.filter((p) => p.lat != null && p.lon != null);
  if (!d) return <Text type="secondary">Loading…</Text>;
  const s = d.stats;
  return (
    <div data-testid="monitoring-plan">
      <Space style={{ width: '100%', justifyContent: 'space-between', flexWrap: 'wrap' }} align="start">
        <div>
          <Title level={4} style={{ margin: 0 }}>Monitoring plan</Title>
          <Paragraph type="secondary" style={{ marginBottom: 8 }}>What you sample, how often and against which limits. Missed samples and results over the limit are flagged and the right people are told.</Paragraph>
        </div>
        {d.can_manage && <Button type="primary" icon={<PlusOutlined />} onClick={() => setEdit({})} data-testid="add-point">Add monitoring point</Button>}
      </Space>
      <Row gutter={[8, 8]} style={{ marginBottom: 12 }}>
        <Col xs={12} md={4}><Card size="small"><Statistic title="Points" value={s.points} /></Card></Col>
        <Col xs={12} md={4}><Card size="small"><Statistic title="Overdue" value={s.overdue} valueStyle={{ color: s.overdue ? '#cf1322' : undefined }} /></Card></Col>
        <Col xs={12} md={4}><Card size="small"><Statistic title="Due this week" value={s.due_soon} /></Card></Col>
        <Col xs={12} md={4}><Card size="small"><Statistic title="Samples on schedule" value={s.on_schedule_pct ?? '-'} suffix={s.on_schedule_pct != null ? '%' : ''} /></Card></Col>
        <Col xs={12} md={4}><Card size="small"><Statistic title="Results within limits" value={s.compliance_pct ?? '-'} suffix={s.compliance_pct != null ? '%' : ''} /></Card></Col>
        <Col xs={12} md={4}><Card size="small"><Statistic title="Baselines running" value={s.baselines_running} /></Card></Col>
      </Row>
      {s.overdue > 0 && <Alert type="error" showIcon style={{ marginBottom: 10 }} message={`${s.overdue} point(s) overdue. A missed sample is a gap in the record and may breach the permit.`} />}
      <Space wrap style={{ marginBottom: 8 }}>
        <Select value={filter} onChange={setFilter} style={{ width: 200 }} options={[{ value: 'all', label: 'All points' }, { value: 'overdue', label: 'Overdue' }, { value: 'due_soon', label: 'Due soon' },
          ...Object.entries(d.kinds).map(([k, l]) => ({ value: k, label: l }))]} />
      </Space>
      {!rows.length ? <Empty description={d.can_manage ? 'Add your first monitoring point: dust gauge, outfall, borehole, noise or air station.' : 'No monitoring points yet.'} /> : <>
        <Table size="small" rowKey="id" dataSource={rows} pagination={{ pageSize: 20 }} scroll={{ x: 900 }} onRow={(p) => ({ onClick: () => setOpen(p.id), style: { cursor: 'pointer' } })} columns={[
          { title: 'Point', key: 'n', render: (_, p) => <span><b>{p.name}</b><div style={{ fontSize: 12, color: INK }}>{p.kind_label}{p.site_label ? ` · ${p.site_label}` : ''}</div></span> },
          { title: 'Schedule', key: 'f', render: (_, p) => <span>{p.frequency_label}<div style={{ fontSize: 12, color: INK }}>due {dayjs(p.due).format('D MMM')}</div></span> },
          { title: 'Status', key: 's', render: (_, p) => <Tag color={STATE[p.state][1]}>{STATE[p.state][0]}</Tag> },
          { title: 'Latest result', key: 'l', render: (_, p) => (p.latest ? <Space size={[4, 4]} wrap>{p.latest.results.slice(0, 3).map((x) => (
            <Tag key={x.key} color={x.status === 'over' || x.status === 'under' ? 'red' : undefined}>{x.label} {x.value}</Tag>))}</Space> : <Text type="secondary">none yet</Text>) },
          { title: 'Missed (12 m)', key: 'm', render: (_, p) => (p.expected_12m ? `${p.missed_12m} / ${p.expected_12m}` : '-') },
          { title: 'Baseline', key: 'b', width: 140, render: (_, p) => (p.baseline ? <Progress percent={Math.round((100 * p.baseline.covered) / 12)} size="small" format={() => `${p.baseline.covered}/12`} /> : '-') },
          { title: '', key: 'x', render: (_, p) => <Button size="small" onClick={(e) => { e.stopPropagation(); setRecord(p); }}>Record</Button> },
        ]} />
        {mapped.length > 0 && <Card size="small" title="Map" style={{ marginTop: 10, borderRadius: 10 }}>
          <div style={{ height: 300, borderRadius: 8, overflow: 'hidden' }}>
            <MapContainer bounds={mapped.map((p) => [p.lat, p.lon])} boundsOptions={{ padding: [40, 40], maxZoom: 14 }} style={{ height: '100%', width: '100%' }} scrollWheelZoom={false}>
              <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              {mapped.map((p) => (
                <CircleMarker key={p.id} center={[p.lat, p.lon]} radius={9} eventHandlers={{ click: () => setOpen(p.id) }} pathOptions={{ color: '#fff', weight: 2, fillColor: STATE[p.state][2], fillOpacity: 1 }}>
                  <MapTip>{p.name} · {STATE[p.state][0]}</MapTip>
                </CircleMarker>))}
            </MapContainer>
          </div>
          <Space size={14} style={{ fontSize: 11, color: INK, marginTop: 6 }}>{Object.values(STATE).map(([l, , c]) => <span key={l}><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 5, background: c, marginRight: 4 }} />{l}</span>)}</Space>
        </Card>}
      </>}
      {edit && <PointForm initial={edit.id ? edit : null} presets={presets} people={people} onClose={() => setEdit(null)} onSaved={load} />}
      {record && <ResultForm point={record} onClose={() => setRecord(null)} onSaved={() => { load(); if (open === record.id) { setOpen(null); setTimeout(() => setOpen(record.id), 0); } }} />}
      {open && <PointDrawer id={open} canManage={d.can_manage} me={d.me} onClose={() => setOpen(null)} onChanged={load}
        onEdit={(p) => { setOpen(null); setEdit(p); }} onRecord={(p) => setRecord(p)} />}
    </div>
  );
}
