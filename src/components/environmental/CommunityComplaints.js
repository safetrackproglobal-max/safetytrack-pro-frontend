// Environmental > Respond > Community complaints (2026-12-14): grievance register with wind at the time, owner, deadlines
// to acknowledge and respond, outcome, CAPA, analysis and map. Data: /api/env/complaints (app.py ENVIRONMENTAL MONITORING
// PLAN + COMMUNITY COMPLAINTS).
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useHistory, useLocation } from 'react-router-dom';
import {
  Alert, Button, Card, Col, DatePicker, Descriptions, Drawer, Empty, Form, Input, InputNumber, Modal, Popconfirm, Row, Select, Space, Statistic, Switch, Table, Tag, Timeline, Typography, message,
} from 'antd';
import { AimOutlined, PlusOutlined, ToolOutlined } from '@ant-design/icons';
import { CircleMarker, MapContainer, TileLayer, Tooltip as MapTip } from 'react-leaflet';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import 'leaflet/dist/leaflet.css';
import dayjs from 'dayjs';
import { apiDelete, apiGet, apiPost, apiPut } from '../../services/api';

const { Text, Paragraph, Title } = Typography;
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';
const STATUS = { new: ['New', 'blue'], acknowledged: ['Acknowledged', 'cyan'], investigating: ['Investigating', 'gold'], responded: ['Responded', 'green'], closed: ['Closed', 'default'] };
const OUTCOME = { substantiated: 'Substantiated', not_substantiated: 'Not substantiated', unclear: 'Unclear' };
const INK = '#5c6670';
const GRID = '#eef0f3';
const BLUE = '#0072B2';
const PIN = { late: '#cf1322', open: '#d48806', closed: '#8c8c8c' };

function NewComplaint({ meta, people, points, onClose, onSaved }) {
  const [form] = Form.useForm();
  const [anon, setAnon] = useState(false);
  const [busy, setBusy] = useState(false);
  const here = () => navigator.geolocation?.getCurrentPosition((p) => form.setFieldsValue({ lat: +p.coords.latitude.toFixed(6), lon: +p.coords.longitude.toFixed(6) }),
    () => message.error('Could not get your location.'), { enableHighAccuracy: true, timeout: 15000 });
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    setBusy(true);
    try {
      const r = await apiPost('/env/complaints', { ...v, anonymous: anon, received_at: v.received_at.format('YYYY-MM-DDTHH:mm:ss') });
      message.success(`${r.data.ref} logged`); onSaved(r.data); onClose();
    } catch (e) { message.error(err(e)); } finally { setBusy(false); }
  };
  return (
    <Modal open width={760} onCancel={onClose} onOk={save} confirmLoading={busy} okText="Log complaint" title="New community complaint" destroyOnClose>
      <Form form={form} layout="vertical" initialValues={{ received_at: dayjs(), channel: 'phone', severity: 'medium' }}>
        <Row gutter={10}>
          <Col xs={12} md={8}><Form.Item name="received_at" label="Received" rules={[{ required: true }]}><DatePicker showTime style={{ width: '100%' }} /></Form.Item></Col>
          <Col xs={12} md={8}><Form.Item name="channel" label="How"><Select options={Object.entries(meta.channels).map(([k, l]) => ({ value: k, label: l }))} /></Form.Item></Col>
          <Col xs={12} md={8}><Form.Item name="category" label="About" rules={[{ required: true }]}><Select options={Object.entries(meta.categories).map(([k, l]) => ({ value: k, label: l }))} /></Form.Item></Col>
          <Col span={24}><Form.Item name="description" label="What the complainant said" rules={[{ required: true, min: 10 }]}><Input.TextArea rows={3} maxLength={4000} /></Form.Item></Col>
          <Col xs={24} md={10}><Form.Item name="location_text" label="Where"><Input maxLength={200} placeholder="e.g. houses east of the haul road" /></Form.Item></Col>
          <Col xs={8} md={5}><Form.Item name="lat" label="Latitude"><InputNumber style={{ width: '100%' }} step={0.0001} /></Form.Item></Col>
          <Col xs={8} md={5}><Form.Item name="lon" label="Longitude"><InputNumber style={{ width: '100%' }} step={0.0001} /></Form.Item></Col>
          <Col xs={8} md={4}><Form.Item label=" "><Button icon={<AimOutlined />} onClick={here}>Here</Button></Form.Item></Col>
        </Row>
        <Space style={{ marginBottom: 10 }}><Switch checked={anon} onChange={setAnon} /><Text>The complainant asked to stay anonymous (no name or contact is stored)</Text></Space>
        {!anon && <Row gutter={10}>
          <Col xs={24} md={12}><Form.Item name="complainant_name" label="Complainant name"><Input maxLength={160} /></Form.Item></Col>
          <Col xs={24} md={12}><Form.Item name="complainant_contact" label="Contact (phone or email)" extra="Seen only by supervisors and the owner."><Input maxLength={200} /></Form.Item></Col>
        </Row>}
        <Row gutter={10}>
          <Col xs={12} md={8}><Form.Item name="severity" label="Severity"><Select options={['low', 'medium', 'high'].map((x) => ({ value: x, label: x }))} /></Form.Item></Col>
          <Col xs={12} md={8}><Form.Item name="owner_id" label="Owner"><Select allowClear showSearch optionFilterProp="label" options={people.map((p) => ({ value: p.id, label: p.name }))} /></Form.Item></Col>
          <Col xs={24} md={8}><Form.Item name="point_id" label="Nearest monitoring point"><Select allowClear showSearch optionFilterProp="label" options={points.map((p) => ({ value: p.id, label: p.name }))} /></Form.Item></Col>
        </Row>
      </Form>
    </Modal>
  );
}

function ComplaintDrawer({ id, meta, people, points, onClose, onChanged }) {
  const [c, setC] = useState(null);
  const [can, setCan] = useState(false);
  const [inv, setInv] = useState('');
  const [resp, setResp] = useState('');
  const [outcome, setOutcome] = useState(null);
  const [when, setWhen] = useState(null);
  const history = useHistory();
  const at = () => (when ? { at: when.format('YYYY-MM-DDTHH:mm:ss') } : {});
  const load = useCallback(() => apiGet(`/env/complaints/${id}`).then((r) => { setC(r.data); setCan(r.can_manage); setInv(r.data.investigation); setResp(r.data.response); })
    .catch((e) => message.error(err(e))), [id]);
  useEffect(() => { load(); }, [load]);
  const act = async (body, ok) => {
    try { const r = await apiPut(`/env/complaints/${id}`, body); setC(r.data); onChanged(); if (ok) message.success(ok); } catch (e) { message.error(err(e)); }
  };
  const capa = async () => {
    try {
      const x = await apiPost('/capa', { title: `Complaint ${c.ref}: remove the cause`, owner_id: c.owner_id || people[0]?.id, due_date: dayjs().add(14, 'day').format('YYYY-MM-DD'),
        priority: c.severity === 'high' ? 'high' : 'medium', source_type: 'env_complaint', source_id: c.id });
      message.success('CAPA raised'); history.push(`/capa?open=${x.data.id}`);
    } catch (e) { message.error(err(e)); }
  };
  if (!c) return <Drawer open onClose={onClose} width={720} />;
  const nm = (uid) => people.find((p) => p.id === uid)?.name || '';
  return (
    <Drawer open width={720} onClose={onClose} destroyOnClose title={<Space>{c.ref}<Tag color={STATUS[c.status][1]}>{STATUS[c.status][0]}</Tag>{c.late && <Tag color="red">{c.late === 'ack' ? 'Acknowledgement late' : 'Response late'}</Tag>}</Space>}
      extra={<Space>
        {can && <Button icon={<ToolOutlined />} onClick={capa}>CAPA</Button>}
        {meta.can_manage && <Popconfirm title="Delete this complaint? Use only for one logged by mistake." onConfirm={() => apiDelete(`/env/complaints/${id}`).then(() => { onChanged(); onClose(); }).catch((e) => message.error(err(e)))}>
          <Button danger>Delete</Button></Popconfirm>}
      </Space>}>
      <Paragraph style={{ fontSize: 15 }}>{c.description}</Paragraph>
      <Descriptions size="small" column={2} bordered style={{ marginBottom: 12 }}>
        <Descriptions.Item label="Received">{dayjs(c.received_at).format('D MMM YYYY HH:mm')} · {c.channel_label}</Descriptions.Item>
        <Descriptions.Item label="About">{c.category_label} · {c.severity}</Descriptions.Item>
        <Descriptions.Item label="Where">{c.location_text || '-'}</Descriptions.Item>
        <Descriptions.Item label="Wind that day">{c.wind ? `from the ${c.wind.from}, up to ${c.wind.max_kmh ?? '-'} km/h` : '-'}</Descriptions.Item>
        <Descriptions.Item label="Complainant">{c.anonymous ? 'Anonymous' : (c.complainant_name !== undefined ? `${c.complainant_name || '-'} ${c.complainant_contact ? `· ${c.complainant_contact}` : ''}` : 'Hidden')}</Descriptions.Item>
        <Descriptions.Item label="Owner">{c.owner || '-'}</Descriptions.Item>
        <Descriptions.Item label="Acknowledge by">{dayjs(c.ack_due).format('D MMM')}{c.ack_at ? ` · done ${dayjs(c.ack_at).format('D MMM')}` : ''}</Descriptions.Item>
        <Descriptions.Item label="Respond by">{dayjs(c.respond_due).format('D MMM')}{c.responded_at ? ` · done ${dayjs(c.responded_at).format('D MMM')}` : ''}</Descriptions.Item>
        {c.point_id && <Descriptions.Item label="Monitoring point" span={2}>{points.find((p) => p.id === c.point_id)?.name || c.point_id}
          {' '}<a href={`/environmental-management?tab=monitoring-plan&point=${c.point_id}`}>open results</a></Descriptions.Item>}
      </Descriptions>
      {c.wind && c.category in { dust: 1, odour: 1, noise: 1 } && <Alert type="info" showIcon style={{ marginBottom: 12 }}
        message={`Wind came from the ${c.wind.from} that day: look first at sources to the ${c.wind.from} of the complainant.`} />}
      {can && <>
        {c.status !== 'closed' && <Space wrap style={{ marginBottom: 10 }}>
          <Text type="secondary" style={{ fontSize: 12 }}>Done earlier? Date it happened:</Text>
          <DatePicker size="small" showTime value={when} onChange={setWhen} placeholder="Now" disabledDate={(d) => d && (d.isAfter(dayjs()) || d.isBefore(dayjs(c.received_at).startOf('day')))} />
        </Space>}
        {c.status === 'new' && <div><Button type="primary" onClick={() => act({ action: 'acknowledge', ...at() }, 'Acknowledged')} style={{ marginBottom: 12 }}>Mark acknowledged to the complainant</Button></div>}
        {c.status !== 'closed' && <Row gutter={10} style={{ marginBottom: 12 }}>
          <Col xs={24} md={12}><Select style={{ width: '100%' }} placeholder="Owner" value={c.owner_id || undefined} allowClear onChange={(v) => act({ owner_id: v || null })}
            options={people.map((p) => ({ value: p.id, label: p.name }))} /></Col>
          <Col xs={24} md={12}><Select style={{ width: '100%' }} placeholder="Link a monitoring point" value={c.point_id || undefined} allowClear onChange={(v) => act({ point_id: v || null })}
            options={points.map((p) => ({ value: p.id, label: p.name }))} /></Col>
        </Row>}
        <Text strong>Investigation</Text>
        <Input.TextArea rows={3} value={inv} onChange={(e) => setInv(e.target.value)} maxLength={6000} disabled={c.status === 'closed'} />
        <div><Button size="small" style={{ margin: '6px 0 12px' }} disabled={c.status === 'closed'} onClick={() => act({ investigation: inv }, 'Saved')}>Save investigation</Button></div>
        <Text strong>Response to the complainant</Text>
        <Input.TextArea rows={3} value={resp} onChange={(e) => setResp(e.target.value)} maxLength={6000} disabled={c.status === 'closed'} />
        <div><Button size="small" type="primary" style={{ margin: '6px 0 12px' }} disabled={c.status === 'closed'} onClick={() => act({ action: 'respond', response: resp, ...at() }, 'Response recorded')}>Record response</Button></div>
        {c.status === 'responded' && <Space wrap style={{ display: 'flex', marginBottom: 12 }}>
          <Select placeholder="Was it substantiated?" style={{ width: 220 }} value={outcome} onChange={setOutcome} options={Object.entries(OUTCOME).map(([k, l]) => ({ value: k, label: l }))} />
          <Button onClick={() => act({ action: 'close', outcome }, 'Closed')} disabled={!outcome}>Close complaint</Button>
        </Space>}
        {c.status === 'closed' && <Space style={{ marginBottom: 12 }}><Tag>{OUTCOME[c.outcome]}</Tag><Button size="small" onClick={() => act({ action: 'reopen' }, 'Reopened')}>Reopen</Button></Space>}
      </>}
      {!can && (c.investigation || c.response) && <>
        {c.investigation && <><Text strong>Investigation</Text><Paragraph>{c.investigation}</Paragraph></>}
        {c.response && <><Text strong>Response</Text><Paragraph>{c.response}</Paragraph></>}
      </>}
      <div style={{ marginTop: 8 }}><Text strong>History</Text></div>
      <Timeline style={{ marginTop: 8 }} items={(c.history || []).slice().reverse().map((h) => ({ children: <span>{h.what} <Text type="secondary" style={{ fontSize: 12 }}>{dayjs(h.at).format('D MMM YYYY HH:mm')}{h.by ? ` · ${nm(h.by)}` : ''}</Text></span> }))} />
    </Drawer>
  );
}

export default function CommunityComplaints() {
  const location = useLocation();
  const [d, setD] = useState(null);
  const [people, setPeople] = useState([]);
  const [points, setPoints] = useState([]);
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState(() => Number(new URLSearchParams(location.search).get('open')) || null);
  const [filter, setFilter] = useState('open');
  const load = useCallback(() => apiGet('/env/complaints').then(setD).catch((e) => message.error(err(e))), []);
  useEffect(() => {
    load();
    apiGet('/inspections/people').then((r) => setPeople(r.data || [])).catch(() => {});
    apiGet('/env/monitoring/points').then((r) => setPoints(r.data || [])).catch(() => {});
  }, [load]);
  const rows = useMemo(() => (d?.data || []).filter((c) => (filter === 'all' ? true : filter === 'open' ? c.status !== 'closed' : filter === 'late' ? !!c.late : c.category === filter)), [d, filter]);
  if (!d) return <Text type="secondary">Loading…</Text>;
  const s = d.stats;
  const months = s.by_month.map((m) => ({ m: dayjs(`${m.month}-01`).format('MMM'), total: m.total }));
  const mapped = rows.filter((c) => c.lat != null && c.lon != null);
  return (
    <div data-testid="complaints">
      <Space style={{ width: '100%', justifyContent: 'space-between', flexWrap: 'wrap' }} align="start">
        <div>
          <Title level={4} style={{ margin: 0 }}>Community complaints</Title>
          <Paragraph type="secondary" style={{ marginBottom: 8 }}>Every complaint from neighbours, with the wind at the time, an owner, a response within {d.respond_days} days and the outcome.</Paragraph>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setAdding(true)} data-testid="add-complaint">Log a complaint</Button>
      </Space>
      <Row gutter={[8, 8]} style={{ marginBottom: 12 }}>
        <Col xs={12} md={4}><Card size="small"><Statistic title="Complaints" value={s.total} /></Card></Col>
        <Col xs={12} md={4}><Card size="small"><Statistic title="Open" value={s.open} /></Card></Col>
        <Col xs={12} md={4}><Card size="small"><Statistic title="Late" value={s.late} valueStyle={{ color: s.late ? '#cf1322' : undefined }} /></Card></Col>
        <Col xs={12} md={4}><Card size="small"><Statistic title="Median days to respond" value={s.median_response_days ?? '-'} /></Card></Col>
        <Col xs={12} md={4}><Card size="small"><Statistic title="Responded on time" value={s.on_time_pct ?? '-'} suffix={s.on_time_pct != null ? '%' : ''} /></Card></Col>
        <Col xs={12} md={4}><Card size="small"><Statistic title="Substantiated" value={s.substantiated} suffix={`/ ${s.closed}`} /></Card></Col>
      </Row>
      {s.total > 0 && <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        <Col xs={24} lg={12}><Card size="small" title={<span style={{ fontSize: 13 }}>Complaints per month</span>} style={{ borderRadius: 10 }}>
          <ResponsiveContainer width="100%" height={170}>
            <BarChart data={months} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke={GRID} vertical={false} />
              <XAxis dataKey="m" tick={{ fontSize: 10, fill: INK }} tickLine={false} axisLine={{ stroke: GRID }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: INK }} width={26} tickLine={false} axisLine={false} />
              <Tooltip cursor={{ fill: 'rgba(0,0,0,0.04)' }} />
              <Bar dataKey="total" name="Complaints" fill={BLUE} radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer></Card></Col>
        <Col xs={24} lg={12}><Card size="small" title={<span style={{ fontSize: 13 }}>By category</span>} style={{ borderRadius: 10 }}>
          <ResponsiveContainer width="100%" height={170}>
            <BarChart data={s.by_category} layout="vertical" margin={{ top: 6, right: 24, left: 8, bottom: 0 }}>
              <CartesianGrid stroke={GRID} horizontal={false} />
              <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10, fill: INK }} tickLine={false} axisLine={{ stroke: GRID }} />
              <YAxis type="category" dataKey="label" tick={{ fontSize: 11, fill: INK }} width={130} tickLine={false} axisLine={false} />
              <Tooltip cursor={{ fill: 'rgba(0,0,0,0.04)' }} />
              <Bar dataKey="count" name="Complaints" fill={BLUE} radius={[0, 4, 4, 0]} isAnimationActive={false} label={{ position: 'right', fontSize: 11, fill: INK }} />
            </BarChart>
          </ResponsiveContainer></Card></Col>
      </Row>}
      <Space wrap style={{ marginBottom: 8 }}>
        <Select value={filter} onChange={setFilter} style={{ width: 200 }} options={[{ value: 'open', label: 'Open' }, { value: 'late', label: 'Late' }, { value: 'all', label: 'All' },
          ...Object.entries(d.categories).map(([k, l]) => ({ value: k, label: l }))]} />
      </Space>
      {!rows.length ? <Empty description="No complaints here." /> : <Table size="small" rowKey="id" dataSource={rows} pagination={{ pageSize: 20 }} scroll={{ x: 820 }}
        onRow={(c) => ({ onClick: () => setOpen(c.id), style: { cursor: 'pointer' } })} columns={[
          { title: 'Ref', dataIndex: 'ref', width: 150 },
          { title: 'Received', key: 'r', width: 120, render: (_, c) => dayjs(c.received_at).format('D MMM YYYY') },
          { title: 'About', key: 'c', render: (_, c) => <span><Tag>{c.category_label}</Tag>{c.description.length > 80 ? `${c.description.slice(0, 80)}…` : c.description}</span> },
          { title: 'Where', dataIndex: 'location_text' },
          { title: 'Status', key: 's', render: (_, c) => <Space size={4}><Tag color={STATUS[c.status][1]}>{STATUS[c.status][0]}</Tag>{c.late && <Tag color="red">late</Tag>}</Space> },
          { title: 'Owner', dataIndex: 'owner' },
        ]} />}
      {mapped.length > 0 && <Card size="small" title="Where complaints come from" style={{ marginTop: 10, borderRadius: 10 }}>
        <div style={{ height: 300, borderRadius: 8, overflow: 'hidden' }}>
          <MapContainer bounds={[...mapped.map((c) => [c.lat, c.lon]), ...points.filter((p) => p.lat != null).map((p) => [p.lat, p.lon])]} boundsOptions={{ padding: [40, 40], maxZoom: 14 }}
            style={{ height: '100%', width: '100%' }} scrollWheelZoom={false}>
            <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            {points.filter((p) => p.lat != null).map((p) => (
              <CircleMarker key={`p${p.id}`} center={[p.lat, p.lon]} radius={6} pathOptions={{ color: BLUE, weight: 2, fillColor: '#fff', fillOpacity: 1 }}><MapTip>Monitoring point: {p.name}</MapTip></CircleMarker>))}
            {mapped.map((c) => (
              <CircleMarker key={c.id} center={[c.lat, c.lon]} radius={8} eventHandlers={{ click: () => setOpen(c.id) }}
                pathOptions={{ color: '#fff', weight: 2, fillColor: c.late ? PIN.late : c.status === 'closed' ? PIN.closed : PIN.open, fillOpacity: 1 }}>
                <MapTip>{c.ref} · {c.category_label}{c.wind ? ` · wind from the ${c.wind.from}` : ''}</MapTip>
              </CircleMarker>))}
          </MapContainer>
        </div>
        <Space size={14} style={{ fontSize: 11, color: INK, marginTop: 6 }}>
          {[[PIN.late, 'Late'], [PIN.open, 'Open'], [PIN.closed, 'Closed']].map(([c, l]) => <span key={l}><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 5, background: c, marginRight: 4 }} />{l}</span>)}
          <span><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 5, border: `2px solid ${BLUE}`, marginRight: 4 }} />Monitoring point</span>
        </Space>
      </Card>}
      {adding && <NewComplaint meta={d} people={people} points={points} onClose={() => setAdding(false)} onSaved={(c) => { load(); setOpen(c.id); }} />}
      {open && <ComplaintDrawer id={open} meta={d} people={people} points={points} onClose={() => setOpen(null)} onChanged={load} />}
    </div>
  );
}
