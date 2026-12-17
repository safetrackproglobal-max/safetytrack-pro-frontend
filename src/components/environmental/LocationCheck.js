// Environmental > Monitor > Location check (2026-12-17, extended 2026-12-18): water and air quality at a point - the
// user's current location, a click on the map or a satellite site. Satellites (Sentinel-2, Sentinel-5P), ground stations
// (daily averages vs WHO), the model forecast with outdoor-work advice, wind and fires, 12-month trends, sampling points,
// field / lab tests, watched points with alerts, CAPA and a PDF report.
// Data: /api/env/location-checks, /api/env/field-tests, /api/env/location-watches (app.py ENVIRONMENTAL LOCATION CHECKS).
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useHistory } from 'react-router-dom';
import {
  Alert, Button, Card, Col, DatePicker, Empty, Form, Input, InputNumber, List, Modal, Popconfirm, Progress, Row, Segmented, Select, Slider, Space,
  Statistic, Switch, Table, Tabs, Tag, Tooltip as Tip, Typography, message,
} from 'antd';
import {
  AimOutlined, BellOutlined, CloudOutlined, DeleteOutlined, ExperimentOutlined, FilePdfOutlined, FireOutlined, HistoryOutlined, LineChartOutlined, PlusOutlined, ToolOutlined,
} from '@ant-design/icons';
import { Circle, CircleMarker, ImageOverlay, MapContainer, TileLayer, Tooltip as MapTip, useMap, useMapEvents } from 'react-leaflet';
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import 'leaflet/dist/leaflet.css';
import api, { apiDelete, apiGet, apiPost, apiPut } from '../../services/api';
import dayjs from 'dayjs';

const { Text, Paragraph, Title } = Typography;
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';
const fmt = (v, d = 3) => (typeof v === 'number' ? v.toLocaleString(undefined, { maximumFractionDigits: d }) : '-');
const NDCI = { low: ['Low', '#CCECD6'], moderate: ['Moderate', '#78C691'], high: ['High', '#238B45'], very_high: ['Very high', '#00441B'] };
const NDTI = { clear: ['Clear', '#C6DBEF'], slightly_turbid: ['Slightly turbid', '#9E9AC8'], turbid: ['Turbid', '#8C6BB1'], very_turbid: ['Very turbid', '#54278F'] };
const sci = (v) => (typeof v === 'number' ? (Math.abs(v) < 0.01 && v !== 0 ? v.toExponential(2) : v.toFixed(3)) : '-');
// US AQI band colours (the public scale people know), always shown with the band name
const BAND = { good: '#00A651', moderate: '#E6C300', sensitive: '#FF7E00', unhealthy: '#E00000', very_unhealthy: '#8F3F97', hazardous: '#7E0023' };
const INK = '#5c6670';
const GRID = '#eef0f3';
const BLUE = '#0072B2';
const OVER = '#D55E00';
const month = (m) => dayjs(`${m}-01`).format('MMM YY');
const SPOT = { chlorophyll: ['Chlorophyll hotspot', '#238B45', 'Chlorophyll', 'top'], turbidity: ['Turbidity hotspot', '#54278F', 'Turbidity', 'right'], reference: ['Clearest water (reference)', '#0072B2', 'Reference', 'bottom'] };

const Pick = ({ onPick }) => { useMapEvents({ click: (e) => onPick([e.latlng.lat, e.latlng.lng]) }); return null; };
const Fly = ({ to, zoom }) => { const map = useMap(); useEffect(() => { if (to) map.flyTo(to, zoom, { duration: 0.6 }); }, [to, zoom]); return null; }; // eslint-disable-line

const useBlob = (path) => {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    let live = true; let made = null; setUrl(null);
    if (path) api.get(path, { responseType: 'blob' }).then((r) => { if (live) { made = URL.createObjectURL(r.data); setUrl(made); } }).catch(() => {});
    return () => { live = false; if (made) URL.revokeObjectURL(made); };
  }, [path]);
  return url;
};

const ChartTip = ({ active, payload, label, unit, who }) => {
  if (!active || !payload?.length) return null;
  const v = payload[0].value;
  return (
    <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 6, padding: '6px 8px', fontSize: 12 }}>
      <div style={{ color: INK }}>{label}</div>
      <b>{fmt(v, 3)}{unit ? ` ${unit}` : ''}</b>
      {who != null && typeof v === 'number' && <div style={{ color: v > who ? OVER : INK }}>{v > who ? 'Above' : 'Within'} the WHO guideline ({who})</div>}
    </div>
  );
};

// one small chart per measure: never two scales on one axis
function MonthChart({ data, k, title, unit, height = 150 }) {
  const rows = (data || []).map((m) => ({ m: month(m.month), v: typeof m[k] === 'number' ? m[k] : null }));
  if (!rows.some((r) => r.v !== null)) return null;
  return (
    <div style={{ marginBottom: 8 }}>
      <Text strong style={{ fontSize: 12 }}>{title}</Text>
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={rows} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="m" tick={{ fontSize: 10, fill: INK }} interval={1} tickLine={false} axisLine={{ stroke: GRID }} />
          <YAxis tick={{ fontSize: 10, fill: INK }} width={54} tickLine={false} axisLine={false} tickFormatter={(v) => sci(v)} domain={['auto', 'auto']} />
          <Tooltip content={<ChartTip unit={unit} />} />
          <Line type="linear" dataKey="v" stroke={BLUE} strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} connectNulls={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function DailyChart({ d, label }) {
  if (!d?.series?.length) return null;
  const rows = d.series.map((x) => ({ day: dayjs(x.date).format('D MMM'), v: x.value }));
  return (
    <div style={{ marginBottom: 10 }}>
      <Text strong style={{ fontSize: 12 }}>{label}: daily average at the nearest stations ({d.units}) · {d.over_who} of {d.days} days above the WHO 24-hour guideline</Text>
      <ResponsiveContainer width="100%" height={170}>
        <BarChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap={2}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="day" tick={{ fontSize: 10, fill: INK }} tickLine={false} axisLine={{ stroke: GRID }} minTickGap={12} />
          <YAxis tick={{ fontSize: 10, fill: INK }} width={40} tickLine={false} axisLine={false} domain={[0, 'auto']} />
          <Tooltip content={<ChartTip unit={d.units} who={d.who} />} cursor={{ fill: 'rgba(0,0,0,0.04)' }} />
          <ReferenceLine y={d.who} stroke={INK} strokeDasharray="4 4" ifOverflow="extendDomain" />
          <Bar dataKey="v" radius={[4, 4, 0, 0]} isAnimationActive={false}>
            {rows.map((r, i) => <Cell key={i} fill={r.v > d.who ? OVER : BLUE} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <Space size={14} style={{ fontSize: 11, color: INK }}>
        <span><span style={{ display: 'inline-block', width: 10, height: 10, background: BLUE, marginRight: 4, borderRadius: 2 }} />Within the guideline</span>
        <span><span style={{ display: 'inline-block', width: 10, height: 10, background: OVER, marginRight: 4, borderRadius: 2 }} />Above the guideline</span>
        <span><span style={{ display: 'inline-block', width: 16, borderTop: `2px dashed ${INK}`, marginRight: 4, verticalAlign: 3 }} />WHO 24-hour guideline ({d.who} {d.units})</span>
      </Space>
    </div>
  );
}

function WaterResult({ r }) {
  const n = r.now;
  if (!n?.water_px) return null;
  const shares = (s, map) => Object.entries(s || {}).map(([k, v]) => (
    <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ width: 110, fontSize: 12 }}>{map[k][0]}</span>
      <Progress percent={v} size="small" strokeColor={map[k][1]} style={{ flex: 1, margin: 0 }} /></div>));
  const ser = (r.series || []).filter((m) => m.water_ha && !m.partial);
  const skipped = (r.series || []).filter((m) => m.partial).length;
  return (
    <>
      <Row gutter={[8, 8]} style={{ marginBottom: 8 }}>
        <Col xs={12} md={6}><Statistic title="Open water seen (ha)" value={n.water_ha} /></Col>
        <Col xs={12} md={6}><Statistic title="Satellite passes (median)" value={n.passes_median} /></Col>
        <Col xs={12} md={6}><Statistic title="Chlorophyll (NDCI)" value={fmt(n.ndci.median)} suffix={<Tag color={NDCI[n.ndci.class][1]} style={{ color: ['high', 'very_high'].includes(n.ndci.class) ? '#fff' : '#111' }}>{NDCI[n.ndci.class][0]}</Tag>} /></Col>
        <Col xs={12} md={6}><Statistic title="Turbidity (NDTI)" value={fmt(n.ndti.median)} suffix={<Tag color={NDTI[n.ndti.class][1]} style={{ color: ['turbid', 'very_turbid'].includes(n.ndti.class) ? '#fff' : '#111' }}>{NDTI[n.ndti.class][0]}</Tag>} /></Col>
      </Row>
      <Row gutter={16}>
        <Col xs={24} md={12}><Text strong style={{ fontSize: 13 }}>Share of the water by chlorophyll</Text>{shares(n.ndci.shares, NDCI)}</Col>
        <Col xs={24} md={12}><Text strong style={{ fontSize: 13 }}>Share of the water by turbidity</Text>{shares(n.ndti.shares, NDTI)}</Col>
      </Row>
      {r.year_ago?.water_px ? <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 6 }}>Same weeks last year: NDCI {fmt(r.year_ago.ndci.median)} ({NDCI[r.year_ago.ndci.class][0].toLowerCase()}), NDTI {fmt(r.year_ago.ndti.median)} ({NDTI[r.year_ago.ndti.class][0].toLowerCase()}).</Paragraph> : null}
      {r.weather && <Space wrap size={6} style={{ marginBottom: 8 }}>
        {r.weather.rain_total_mm != null && <Tag>Rain since {dayjs(r.weather.from).format('D MMM')}: {r.weather.rain_total_mm} mm</Tag>}
        {r.weather.rain_last14_mm != null && <Tag>Last 14 days: {r.weather.rain_last14_mm} mm</Tag>}
        {r.weather.prevailing_wind && <Tag>Wind mostly from the {r.weather.prevailing_wind.from}</Tag>}
      </Space>}
      {ser.length >= 3 && <Row gutter={16} style={{ marginTop: 6 }}>
        <Col xs={24} md={12}><MonthChart data={ser} k="ndci" title="Chlorophyll indicator by month (NDCI, last 12 months)" /></Col>
        <Col xs={24} md={12}><MonthChart data={ser} k="ndti" title="Turbidity indicator by month (NDTI, last 12 months)" /></Col>
        {skipped > 0 && <Col span={24}><Text type="secondary" style={{ fontSize: 12 }}>{skipped} month(s) left out: cloud hid most of the water.</Text></Col>}
      </Row>}
    </>
  );
}

function AirResult({ r }) {
  const fc = r.forecast?.days || [];
  return (
    <>
      {r.overall && (
        <div style={{ display: 'flex', gap: 12, alignItems: 'stretch', border: '1px solid #f0f0f0', borderRadius: 10, padding: 12, marginBottom: 12 }} data-testid="air-now">
          <div style={{ width: 8, borderRadius: 4, background: BAND[r.overall.band] }} />
          <div style={{ flex: 1 }}>
            <Text type="secondary" style={{ fontSize: 12 }}>Air now</Text>
            <div style={{ fontSize: 20, fontWeight: 600 }}>{r.overall.label}</div>
            <div style={{ marginTop: 4 }}><b>Outdoor work:</b> {r.overall.advice}</div>
            <Text type="secondary" style={{ fontSize: 12 }}>{r.overall.basis}</Text>
          </div>
        </div>
      )}
      {fc.length > 0 && <>
        <Text strong style={{ fontSize: 13 }}>Forecast (model)</Text>
        <Row gutter={[8, 8]} style={{ margin: '6px 0 12px' }}>
          {fc.map((d) => (
            <Col xs={12} md={6} key={d.date}>
              <div style={{ border: '1px solid #f0f0f0', borderTop: `4px solid ${BAND[d.band] || '#d9d9d9'}`, borderRadius: 8, padding: 8, height: '100%' }}>
                <div style={{ fontSize: 12, color: INK }}>{dayjs(d.date).format('ddd D MMM')}</div>
                <div style={{ fontWeight: 600 }}>{d.label || '-'}</div>
                <div style={{ fontSize: 12 }}>US AQI up to {fmt(d.us_aqi_max, 0)} · PM2.5 {fmt(d.pm25, 1)} · PM10 {fmt(d.pm10, 1)}</div>
                {d.dust_max >= 100 && <Tag color="orange" style={{ marginTop: 4 }}>Dust {fmt(d.dust_max, 0)} µg/m³</Tag>}
                {d.advice && <Tip title={d.advice}><div style={{ fontSize: 11, color: INK, marginTop: 4, cursor: 'help' }}>Work advice ⓘ</div></Tip>}
              </div>
            </Col>))}
        </Row>
      </>}
      {Object.entries(r.daily || {}).map(([p, d]) => <DailyChart key={p} d={d} label={{ pm25: 'PM2.5', pm10: 'PM10', no2: 'NO2', so2: 'SO2' }[p] || p} />)}
      {(r.wind?.prevailing || r.fires) && <Space wrap size={6} style={{ marginBottom: 10 }}>
        {r.wind?.prevailing && <Tag>Wind mostly from the {r.wind.prevailing.from} in the period{r.wind.last7_from ? `; last 7 days from the ${r.wind.last7_from}` : ''}</Tag>}
        {r.fires && <Tag icon={<FireOutlined />} color={r.fires.upwind ? 'volcano' : 'default'}>{r.fires.count} fire hotspot(s) within 50 km, last {r.fires.days || 5} days · {r.fires.upwind} upwind</Tag>}
      </Space>}
      {r.satellite && (
        <Table size="small" rowKey="k" pagination={false} style={{ marginBottom: 8 }} scroll={{ x: 640 }}
          dataSource={Object.entries(r.satellite).map(([k, v]) => ({ k, ...v }))}
          columns={[
            { title: 'Satellite (Sentinel-5P)', dataIndex: 'label' },
            { title: 'This area (10 km)', key: 'h', render: (_, v) => (v.error ? <Text type="danger" style={{ fontSize: 12 }}>{v.error}</Text> : v.below_detection ? <Text type="secondary">Below detection</Text> : `${sci(v.here)} ${v.unit || ''}`) },
            { title: 'Surroundings (60 km)', key: 'a', render: (_, v) => (v.below_detection ? '-' : sci(v.around)) },
            { title: 'Compared with the surroundings', key: 'r', render: (_, v) => (v.ratio_to_around != null ? <Tag color={v.ratio_to_around >= 1.3 ? 'orange' : 'default'}>{v.ratio_to_around}×</Tag>
              : v.diff_to_around != null ? `${v.diff_to_around > 0 ? '+' : ''}${v.diff_to_around}${v.unit === 'ppb' ? ' ppb' : ''}` : '-') },
            { title: 'vs same weeks last year', key: 'y', render: (_, v) => (v.change_vs_year_pct != null ? `${v.change_vs_year_pct > 0 ? '+' : ''}${v.change_vs_year_pct}%`
              : v.change_vs_year != null ? `${v.change_vs_year > 0 ? '+' : ''}${v.change_vs_year}` : '-') },
          ]} />
      )}
      {r.series_pending && <Alert type="info" showIcon style={{ marginBottom: 10 }} message="Loading the last 12 months from the satellite (1-4 minutes the first time for an area; the page updates by itself)." />}
      {r.series && Object.keys(r.series).length > 0 && <Row gutter={16}>
        <Col xs={24} md={8}><MonthChart data={r.series.NO2} k="value" unit="mol/m²" title="Nitrogen dioxide by month" /></Col>
        <Col xs={24} md={8}><MonthChart data={r.series.CO} k="value" unit="mol/m²" title="Carbon monoxide by month" /></Col>
        <Col xs={24} md={8}><MonthChart data={r.series.AER_AI_340_380} k="value" title="Smoke / dust haze index by month" /></Col>
      </Row>}
      {r.stations && (r.stations.length ? (
        <Table size="small" rowKey="id" pagination={false} scroll={{ x: 640 }} dataSource={r.stations} columns={[
          { title: 'Ground station (within 25 km)', key: 'n', render: (_, s) => <span><b>{s.name}</b><div style={{ fontSize: 12, color: '#8c8c8c' }}>{((s.distance_m || 0) / 1000).toFixed(1)} km · {s.provider || s.owner || ''}</div></span> },
          { title: 'Latest readings', key: 'v', render: (_, s) => <Space size={[4, 4]} wrap>{s.values.map((v) => (
            <Tag key={v.parameter} color={v.over_who ? 'red' : 'default'}>{v.label} {v.value} {v.units}{v.who ? ` (WHO ${v.who.averaging} ${v.who.value})` : ''}</Tag>))}</Space> },
          { title: 'Days above WHO (period)', key: 'd', render: (_, s) => <Space size={[4, 4]} wrap>{Object.entries(s.daily || {}).map(([p, x]) => (
            <Tag key={p} color={x.over_who ? 'orange' : 'green'}>{{ pm25: 'PM2.5', pm10: 'PM10', no2: 'NO2', so2: 'SO2' }[p]}: {x.over_who}/{x.days}</Tag>))}</Space> },
        ]} />
      ) : <Text type="secondary">No ground air-quality stations within 25 km reported to OpenAQ in the last week.</Text>)}
      {!!r.sources?.length && <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 6 }}>{r.sources.join(' ')}</Paragraph>}
    </>
  );
}

function FieldTestModal({ kind, check, point, fields, onClose, onSaved }) {
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  const list = fields?.[kind] || [];
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const readings = {};
    list.forEach((f) => { if (v[`r_${f.param}`] !== undefined && v[`r_${f.param}`] !== null) readings[f.param] = v[`r_${f.param}`]; });
    if (!Object.keys(readings).length) { message.warning('Enter at least one reading.'); return; }
    setBusy(true);
    try {
      const r = await apiPost('/env/field-tests', {
        kind, check_id: check?.id, lat: check ? undefined : point?.[0], lon: check ? undefined : point?.[1], readings, label: v.label,
        instrument: v.instrument, lab_ref: v.lab_ref, notes: v.notes, sampled_at: v.sampled_at ? v.sampled_at.format('YYYY-MM-DDTHH:mm:ss') : undefined,
      });
      message[r.data.failed ? 'warning' : 'success'](r.data.failed ? `${r.data.failed} reading(s) outside the guideline: supervisors have been told` : 'Test saved');
      onSaved(); onClose();
    } catch (e) { message.error(err(e)); } finally { setBusy(false); }
  };
  return (
    <Modal open onCancel={onClose} onOk={save} confirmLoading={busy} okText="Save test" width={720} destroyOnClose
      title={`${kind === 'water' ? 'Water' : 'Air'} test${check ? ` for ${check.label || 'this check'}` : ''}`}>
      <Paragraph type="secondary" style={{ fontSize: 12 }}>Enter what you measured on the spot or what the laboratory reported. Leave the rest empty.
        {kind === 'water' ? ' Values are compared with the WHO drinking-water guideline values; a discharge permit may set other limits.' : ' Values are compared with the WHO 2021 air quality guidelines.'}</Paragraph>
      <Form form={form} layout="vertical" initialValues={{ sampled_at: dayjs(), label: check?.label }}>
        <Row gutter={10}>
          <Col xs={24} md={12}><Form.Item name="label" label="Sample point"><Input maxLength={160} placeholder="e.g. Outfall 1, 50 m downstream" /></Form.Item></Col>
          <Col xs={24} md={12}><Form.Item name="sampled_at" label="Sampled"><DatePicker showTime style={{ width: '100%' }} /></Form.Item></Col>
        </Row>
        <Row gutter={10}>
          {list.map((f) => (
            <Col xs={12} md={8} key={f.param}>
              <Form.Item name={`r_${f.param}`} label={<Tip title={f.note || undefined}><span>{f.label}{f.unit ? ` (${f.unit})` : ''}</span></Tip>}
                extra={f.max != null || f.min != null ? <span style={{ fontSize: 11 }}>{f.min != null ? `min ${f.min} ` : ''}{f.max != null ? `max ${f.max}` : ''}</span> : <span style={{ fontSize: 11 }}>record only</span>}>
                <InputNumber style={{ width: '100%' }} step={0.01} />
              </Form.Item>
            </Col>))}
        </Row>
        <Row gutter={10}>
          <Col xs={24} md={12}><Form.Item name="instrument" label="Instrument or kit"><Input maxLength={160} /></Form.Item></Col>
          <Col xs={24} md={12}><Form.Item name="lab_ref" label="Laboratory reference"><Input maxLength={80} /></Form.Item></Col>
        </Row>
        <Form.Item name="notes" label="Notes"><Input.TextArea rows={2} maxLength={2000} /></Form.Item>
      </Form>
    </Modal>
  );
}

function RaiseCapa({ check, onClose }) {
  const [form] = Form.useForm();
  const [people, setPeople] = useState([]);
  const history = useHistory();
  useEffect(() => {
    apiGet('/inspections/people').then((r) => setPeople(r.data || [])).catch(() => {});
    const sev = check.result?.severity || 0;
    form.setFieldsValue({ title: `${check.kind === 'water' ? 'Water' : 'Air'} quality at ${check.label || 'this point'}: find and fix the source`,
      due_date: dayjs().add(sev >= 3 ? 7 : 14, 'day'), priority: sev >= 3 ? 'high' : 'medium' });
  }, [check, form]);
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    try {
      const r = await apiPost('/capa', { ...v, due_date: v.due_date.format('YYYY-MM-DD'), source_type: 'env_check', source_id: check.id });
      message.success(`${r.data.number || 'CAPA'} raised`); onClose(); history.push(`/capa?open=${r.data.id}`);
    } catch (e) { message.error(err(e)); }
  };
  return (
    <Modal open onCancel={onClose} onOk={save} okText="Raise CAPA" title="Raise a corrective action from this check" destroyOnClose>
      <Paragraph type="secondary" style={{ fontSize: 12 }}>The findings of the check become the problem statement.</Paragraph>
      <Form form={form} layout="vertical">
        <Form.Item name="title" label="What needs fixing" rules={[{ required: true, min: 5 }]}><Input maxLength={255} /></Form.Item>
        <Form.Item name="owner_id" label="Owner" rules={[{ required: true }]}><Select showSearch optionFilterProp="label" options={people.map((p) => ({ value: p.id, label: p.name }))} /></Form.Item>
        <Row gutter={10}>
          <Col span={12}><Form.Item name="due_date" label="Due" rules={[{ required: true }]}><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
          <Col span={12}><Form.Item name="priority" label="Priority"><Select options={['critical', 'high', 'medium', 'low'].map((x) => ({ value: x, label: x }))} /></Form.Item></Col>
        </Row>
      </Form>
    </Modal>
  );
}

const IMPACT = { none: ['No ESG impact', '#8c8c8c'], low: ['Low', '#389e0d'], medium: ['Medium', '#d48806'], high: ['High', '#cf1322'] };
const TOPIC_NAME = { E1: 'Climate change', E2: 'Pollution', E3: 'Water and marine resources', E4: 'Biodiversity and ecosystems', S1: 'Own workforce', S3: 'Affected communities' };

function EsgImpact({ esg }) {
  if (!esg) return null;
  const copy = () => { navigator.clipboard?.writeText(esg.statement).then(() => message.success('Copied for your ESG report')).catch(() => {}); };
  return (
    <div style={{ border: '1px solid #f0f0f0', borderRadius: 10, padding: 12, marginTop: 12 }} data-testid="esg-impact">
      <Space wrap style={{ marginBottom: 6 }}>
        <Text strong>ESG impact</Text>
        <Tag color={IMPACT[esg.impact][1]}>{IMPACT[esg.impact][0]}</Tag>
        <Button size="small" onClick={copy}>Copy report sentence</Button>
      </Space>
      <Paragraph style={{ fontSize: 13, marginBottom: 8 }}>{esg.statement}</Paragraph>
      {esg.topics.length > 0 && <Table size="small" rowKey="topic" pagination={false} dataSource={esg.topics} columns={[
        { title: 'Topic', key: 't', width: 190, render: (_, t) => <span><Tag>{t.topic}</Tag>{TOPIC_NAME[t.topic] || ''}</span> },
        { title: 'Why it matters', dataIndex: 'why' },
        { title: 'Supports', key: 'd', width: 300, render: (_, t) => <div style={{ fontSize: 12 }}>{t.disclosures.map((d) => <div key={d}>{d}</div>)}</div> },
      ]} />}
    </div>
  );
}

const WATER_C = '#0072B2';
const AIR_C = '#E69F00';
const IMPACT_ORDER = ['high', 'medium', 'low', 'none'];
const csvCell = (v) => { const t = v === null || v === undefined ? '' : String(v); return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };

function Analysis({ onOpen }) {
  const [year, setYear] = useState(dayjs().year());
  const [d, setD] = useState(null);
  const [kindF, setKindF] = useState('all');
  const [impactF, setImpactF] = useState('all');
  useEffect(() => { setD(null); apiGet(`/env/location-checks/analysis?year=${year}`).then((r) => setD(r.data)).catch((e) => message.error(err(e))); }, [year]);
  if (!d) return <Text type="secondary">Loading…</Text>;
  const TREND = { worse: ['Worse', 'red'], better: ['Better', 'green'], same: ['Same', 'default'] };
  const keep = (p) => impactF === 'all' || p.impact === impactF;
  const water = kindF === 'air' ? [] : d.water_points.filter(keep);
  const air = kindF === 'water' ? [] : d.air_points.filter(keep);
  const all = [...water.map((p) => ({ ...p, kind: 'water' })), ...air.map((p) => ({ ...p, kind: 'air' }))];
  const months = (d.by_month || []).map((m) => ({ ...m, m: dayjs(`${m.month}-01`).format('MMM') }));
  const impactRows = IMPACT_ORDER.map((k) => ({ k, label: IMPACT[k][0], n: all.filter((p) => p.impact === k).length }));
  const pmRows = air.filter((p) => p.pm25_days).map((p) => ({ label: p.label.length > 26 ? `${p.label.slice(0, 25)}…` : p.label, over: p.pm25_over, within: p.pm25_days - p.pm25_over }));
  const tparams = (d.test_params || []).slice(0, 8);
  const exportCsv = () => {
    const head = ['kind', 'point', 'latitude', 'longitude', 'checks', 'last check', 'latest', 'since previous', 'tests', 'tests outside', 'ESG impact'];
    const rows = all.map((p) => [p.kind, p.label, p.lat, p.lon, p.checks, p.last_at, p.kind === 'water' ? `${p.ndci || ''} chlorophyll; ${p.ndti || ''}` : `${p.band_label || ''}; PM2.5 over WHO ${p.pm25_over ?? ''}/${p.pm25_days ?? ''}`,
      p.trend || 'first check', p.tests, p.tests_failed, p.impact]);
    const blob = new Blob([[head, ...rows].map((r) => r.map(csvCell).join(',')).join('\n')], { type: 'text/csv' });
    const u = URL.createObjectURL(blob); const el = document.createElement('a'); el.href = u; el.download = `location-checks-${year}.csv`; el.click(); setTimeout(() => URL.revokeObjectURL(u), 3000);
  };
  const copySummary = () => navigator.clipboard?.writeText([...d.esg_summary, ...d.esg_topics.map((t) => `${t.topic} ${t.name}: ${t.disclosures.join('; ')}`)].join('\n'))
    .then(() => message.success('ESG summary copied')).catch(() => {});
  const pointCols = (kind) => [
    { title: 'Point', key: 'l', render: (_, p) => <span><a onClick={() => onOpen && onOpen(p.check_id)}><b>{p.label}</b></a><div style={{ fontSize: 12, color: INK }}>{p.checks} check(s) · last {dayjs(p.last_at).format('D MMM')}{p.watched ? ' · watched' : ''}</div></span> },
    kind === 'water'
      ? { title: 'Latest', key: 'x', render: (_, p) => (p.ndci ? <Space size={4} wrap><Tag>{NDCI[p.ndci][0]} chlorophyll</Tag><Tag>{NDTI[p.ndti][0]}</Tag></Space> : '-') }
      : { title: 'Latest', key: 'x', render: (_, p) => <Space size={4} wrap>{p.band && <Tag color={BAND[p.band]}>{p.band_label}</Tag>}{p.pm25_days ? <Tag>PM2.5 over WHO {p.pm25_over}/{p.pm25_days} days</Tag> : null}{p.no2_ratio ? <Tag>NO2 {p.no2_ratio}×</Tag> : null}</Space> },
    { title: 'Since the previous check', key: 't', render: (_, p) => (p.trend ? <Tag color={TREND[p.trend][1]}>{TREND[p.trend][0]}</Tag> : <Text type="secondary">first check</Text>) },
    { title: 'Tests', key: 'ts', render: (_, p) => (p.tests ? <Tag color={p.tests_failed ? 'red' : 'green'}>{p.tests} test(s){p.tests_failed ? `, ${p.tests_failed} outside` : ''}</Tag> : '-') },
    { title: 'ESG impact', key: 'i', sorter: (x, y) => IMPACT_ORDER.indexOf(x.impact) - IMPACT_ORDER.indexOf(y.impact), render: (_, p) => <Tag color={IMPACT[p.impact][1]}>{IMPACT[p.impact][0]}</Tag> },
  ];
  const ag = d.agreement;
  const card = (title, child, extra) => <Card size="small" title={<span style={{ fontSize: 13 }}>{title}</span>} extra={extra} style={{ borderRadius: 10, height: '100%' }}>{child}</Card>;
  const legend = (items) => <Space size={14} style={{ fontSize: 11, color: INK }}>{items.map(([c, l]) => <span key={l}><span style={{ display: 'inline-block', width: 10, height: 10, background: c, marginRight: 4, borderRadius: 2 }} />{l}</span>)}</Space>;
  return (
    <div data-testid="envq-analysis">
      <Space wrap style={{ marginBottom: 10 }}>
        <Text>Year</Text>
        <Select value={year} onChange={setYear} style={{ width: 96 }} options={[0, 1, 2].map((k) => ({ value: dayjs().year() - k, label: dayjs().year() - k }))} />
        <Segmented value={kindF} onChange={setKindF} options={[{ value: 'all', label: 'All points' }, { value: 'water', label: 'Water' }, { value: 'air', label: 'Air' }]} />
        <Select value={impactF} onChange={setImpactF} style={{ width: 160 }} options={[{ value: 'all', label: 'Any ESG impact' }, ...IMPACT_ORDER.map((k) => ({ value: k, label: `ESG impact: ${IMPACT[k][0].toLowerCase()}` }))]} />
        <Button onClick={exportCsv} data-testid="envq-csv">Export CSV</Button>
        <Button onClick={copySummary}>Copy ESG summary</Button>
      </Space>
      <Row gutter={[8, 8]} style={{ marginBottom: 12 }}>
        {d.metrics.map((m) => (
          <Col xs={12} md={6} key={m.key}><Card size="small" style={{ borderRadius: 8 }}>
            <Statistic title={m.label} value={m.value ?? '-'} suffix={m.unit || (m.of ? `/ ${m.of}` : m.closed !== undefined ? `(${m.closed})` : null)} />
          </Card></Col>))}
      </Row>
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        <Col xs={24} lg={12}>{card('Checks per month', <>
          <ResponsiveContainer width="100%" height={190}>
            <BarChart data={months} margin={{ top: 6, right: 8, left: 0, bottom: 0 }} barCategoryGap="25%">
              <CartesianGrid stroke={GRID} vertical={false} />
              <XAxis dataKey="m" tick={{ fontSize: 10, fill: INK }} tickLine={false} axisLine={{ stroke: GRID }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: INK }} width={28} tickLine={false} axisLine={false} />
              <Tooltip cursor={{ fill: 'rgba(0,0,0,0.04)' }} />
              <Bar dataKey="water" name="Water" stackId="k" fill={WATER_C} stroke="#fff" strokeWidth={1} isAnimationActive={false} />
              <Bar dataKey="air" name="Air" stackId="k" fill={AIR_C} stroke="#fff" strokeWidth={1} radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>{legend([[WATER_C, 'Water'], [AIR_C, 'Air']])}</>)}</Col>
        <Col xs={24} lg={12}>{card('Points by ESG impact', <>
          <ResponsiveContainer width="100%" height={190}>
            <BarChart data={impactRows} layout="vertical" margin={{ top: 6, right: 24, left: 8, bottom: 0 }}>
              <CartesianGrid stroke={GRID} horizontal={false} />
              <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10, fill: INK }} tickLine={false} axisLine={{ stroke: GRID }} />
              <YAxis type="category" dataKey="label" tick={{ fontSize: 11, fill: INK }} width={110} tickLine={false} axisLine={false} />
              <Tooltip cursor={{ fill: 'rgba(0,0,0,0.04)' }} />
              <Bar dataKey="n" name="Points" radius={[0, 4, 4, 0]} isAnimationActive={false} label={{ position: 'right', fontSize: 11, fill: INK }}>
                {impactRows.map((r) => <Cell key={r.k} fill={IMPACT[r.k][1]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer></>)}</Col>
        {pmRows.length > 0 && <Col xs={24} lg={12}>{card('PM2.5 days against the WHO guideline (latest check per point)', <>
          <ResponsiveContainer width="100%" height={Math.max(120, 44 * pmRows.length + 30)}>
            <BarChart data={pmRows} layout="vertical" margin={{ top: 6, right: 16, left: 8, bottom: 0 }}>
              <CartesianGrid stroke={GRID} horizontal={false} />
              <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10, fill: INK }} tickLine={false} axisLine={{ stroke: GRID }} />
              <YAxis type="category" dataKey="label" tick={{ fontSize: 11, fill: INK }} width={150} tickLine={false} axisLine={false} />
              <Tooltip cursor={{ fill: 'rgba(0,0,0,0.04)' }} />
              <Bar dataKey="over" name="Days above" stackId="d" fill={OVER} stroke="#fff" strokeWidth={1} isAnimationActive={false} />
              <Bar dataKey="within" name="Days within" stackId="d" fill={BLUE} stroke="#fff" strokeWidth={1} radius={[0, 4, 4, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>{legend([[OVER, 'Days above'], [BLUE, 'Days within']])}</>)}</Col>}
        {tparams.length > 0 && <Col xs={24} lg={12}>{card('Field and lab results by measurement', <>
          <ResponsiveContainer width="100%" height={Math.max(120, 34 * tparams.length + 30)}>
            <BarChart data={tparams} layout="vertical" margin={{ top: 6, right: 16, left: 8, bottom: 0 }}>
              <CartesianGrid stroke={GRID} horizontal={false} />
              <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10, fill: INK }} tickLine={false} axisLine={{ stroke: GRID }} />
              <YAxis type="category" dataKey="label" tick={{ fontSize: 11, fill: INK }} width={150} tickLine={false} axisLine={false} />
              <Tooltip cursor={{ fill: 'rgba(0,0,0,0.04)' }} />
              <Bar dataKey="outside" name="Outside the guideline" stackId="t" fill={OVER} stroke="#fff" strokeWidth={1} isAnimationActive={false} />
              <Bar dataKey="within" name="Within" stackId="t" fill={BLUE} stroke="#fff" strokeWidth={1} radius={[0, 4, 4, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>{legend([[OVER, 'Outside the guideline'], [BLUE, 'Within']])}</>)}</Col>}
        {all.length > 0 && <Col span={24}>{card('Map of monitored points (colour = ESG impact)', (
          <div style={{ height: 320, borderRadius: 8, overflow: 'hidden' }}>
            <MapContainer bounds={all.map((p) => [p.lat, p.lon])} boundsOptions={{ padding: [40, 40], maxZoom: 12 }} style={{ height: '100%', width: '100%' }} scrollWheelZoom={false}>
              <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              {all.map((p) => (
                <CircleMarker key={`${p.kind}${p.check_id}`} center={[p.lat, p.lon]} radius={9} eventHandlers={{ click: () => onOpen && onOpen(p.check_id) }}
                  pathOptions={{ color: '#fff', weight: 2, fillColor: IMPACT[p.impact][1], fillOpacity: 1 }}>
                  <MapTip>{p.label} · {p.kind} · ESG impact {IMPACT[p.impact][0].toLowerCase()}</MapTip>
                </CircleMarker>))}
            </MapContainer>
          </div>), legend(IMPACT_ORDER.map((k) => [IMPACT[k][1], IMPACT[k][0]])))}</Col>}
      </Row>
      <Alert type="info" showIcon style={{ marginBottom: 12 }} message="ESG summary" description={<ul style={{ margin: 0, paddingLeft: 18 }}>{d.esg_summary.map((x, i) => <li key={i}>{x}</li>)}</ul>} />
      {d.esg_topics.length > 0 && <>
        <Text strong>What this evidence covers in your ESG report</Text>
        <Table size="small" rowKey="topic" pagination={false} style={{ margin: '6px 0 14px' }} dataSource={d.esg_topics} columns={[
          { title: 'Topic', key: 't', width: 220, render: (_, t) => <span><Tag>{t.topic}</Tag>{t.name}</span> },
          { title: 'Points', key: 'p', render: (_, t) => <span style={{ fontSize: 12 }}>{[...new Set(t.points)].join(', ')}</span> },
          { title: 'Disclosures it supports', key: 'd', render: (_, t) => <div style={{ fontSize: 12 }}>{t.disclosures.map((x) => <div key={x}>{x}</div>)}</div> },
        ]} />
      </>}
      {water.length > 0 && <><Text strong>Water points</Text>
        <Table size="small" rowKey="check_id" pagination={false} style={{ margin: '6px 0 14px' }} dataSource={water} columns={pointCols('water')} scroll={{ x: 700 }} /></>}
      {air.length > 0 && <><Text strong>Air points</Text>
        <Table size="small" rowKey="check_id" pagination={false} style={{ margin: '6px 0 14px' }} dataSource={air} columns={pointCols('air')} scroll={{ x: 700 }} /></>}
      {(ag.confirmed + ag.not_confirmed + ag.found_by_test_only) > 0 && <Paragraph style={{ fontSize: 13 }}>
        <b>Satellite against field tests:</b> {ag.confirmed} flagged point(s) confirmed by a test, {ag.not_confirmed} flagged but the test was within the guideline, {ag.found_by_test_only} found only by the test.</Paragraph>}
      <Paragraph type="secondary" style={{ fontSize: 12 }}>{d.note}</Paragraph>
    </div>
  );
}

const TestRows = ({ tests, canDelete, onDelete }) => (
  <List size="small" dataSource={tests} locale={{ emptyText: 'No tests yet.' }} renderItem={(t) => (
    <List.Item actions={canDelete ? [<Popconfirm key="d" title="Delete this test?" onConfirm={() => onDelete(t.id)}><Button size="small" type="text" icon={<DeleteOutlined />} /></Popconfirm>] : []}>
      <div style={{ width: '100%' }}>
        <Space wrap>
          <Tag color={t.kind === 'water' ? 'blue' : 'purple'}>{t.kind}</Tag><b>{t.label || 'Test'}</b>
          <Text type="secondary" style={{ fontSize: 12 }}>{dayjs(t.sampled_at).format('D MMM YYYY HH:mm')}{t.by ? ` · ${t.by}` : ''}{t.lab_ref ? ` · lab ${t.lab_ref}` : ''}</Text>
          {t.failed ? <Tag color="red">{t.failed} outside the guideline</Tag> : <Tag color="green">Within the guidelines</Tag>}
        </Space>
        <div style={{ marginTop: 4 }}><Space size={[4, 4]} wrap>{t.results.map((x) => (
          <Tag key={x.param} color={x.status === 'over' || x.status === 'under' ? 'red' : x.status === 'ok' ? 'default' : undefined}>
            {x.label} {x.value}{x.unit ? ` ${x.unit}` : ''}{x.status === 'over' ? ` > ${x.max}` : x.status === 'under' ? ` < ${x.min}` : ''}</Tag>))}</Space></div>
      </div>
    </List.Item>)} />
);

export default function LocationCheck() {
  const [kind, setKind] = useState('water');
  const [pt, setPt] = useState(null);
  const [fly, setFly] = useState(null);
  const [radius, setRadius] = useState(1000);
  const [days, setDays] = useState(45);
  const [label, setLabel] = useState('');
  const [trend, setTrend] = useState(true);
  const [siteId, setSiteId] = useState(null);
  const [sites, setSites] = useState([]);
  const [list, setList] = useState(null);
  const [cur, setCur] = useState(null);
  const [busy, setBusy] = useState(false);
  const [locating, setLocating] = useState(false);
  const [layer, setLayer] = useState('chlorophyll');
  const [tests, setTests] = useState({ data: [], fields: null });
  const [watches, setWatches] = useState([]);
  const [modal, setModal] = useState(null);
  const [every, setEvery] = useState(30);

  const load = useCallback(() => apiGet('/env/location-checks').then((r) => setList(r)).catch((e) => message.error(err(e))), []);
  const loadTests = useCallback(() => apiGet('/env/field-tests').then((r) => setTests(r)).catch(() => {}), []);
  const loadWatches = useCallback(() => apiGet('/env/location-watches').then((r) => setWatches(r.data || [])).catch(() => {}), []);
  useEffect(() => { load(); loadTests(); loadWatches(); apiGet('/satellite').then((r) => setSites(r.data?.sites || [])).catch(() => setSites([])); }, [load, loadTests, loadWatches]);
  const overlay = useBlob(cur?.has_image ? `/env/location-checks/${cur.id}/image${layer === 'turbidity' && cur.has_turbidity_image ? '?layer=turbidity' : ''}` : null);
  const curTests = useMemo(() => (cur ? (tests.data || []).filter((t) => t.check_id === cur.id) : []), [cur, tests]);
  useEffect(() => {
    if (!cur?.result?.series_pending) return undefined;
    const t = setInterval(() => apiGet(`/env/location-checks/${cur.id}`).then((x) => { if (!x.data.result.series_pending) { setCur(x.data); load(); } }).catch(() => {}), 10000);
    return () => clearInterval(t);
  }, [cur, load]);
  const curWatch = useMemo(() => (cur ? watches.find((w) => w.id === cur.watch_id || (w.active && w.kind === cur.kind && w.lat === cur.lat && w.lon === cur.lon)) : null), [cur, watches]);

  const myLocation = () => {
    if (!navigator.geolocation) { message.error('This browser cannot share its location.'); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition((p) => {
      const ll = [p.coords.latitude, p.coords.longitude]; setPt(ll); setFly(ll); setSiteId(null); setLocating(false);
      message.success(`Location found (accuracy about ${Math.round(p.coords.accuracy)} m).`);
    }, (e) => { setLocating(false); message.error(e.code === 1 ? 'Location permission was refused. Allow it in the browser, or click the map.' : 'Could not get your location. Click the map instead.'); },
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
  };
  const pickSite = (id) => {
    const s = sites.find((x) => x.id === id);
    setSiteId(id || null);
    if (s) { setPt(s.centroid); setFly(s.centroid); if (!label) setLabel(s.name); }
  };
  const run = async () => {
    if (!pt) { message.warning('Choose a location first: your location, a site, or a click on the map.'); return; }
    setBusy(true);
    try {
      const r = await apiPost('/env/location-checks', { kind, lat: pt[0], lon: pt[1], radius_m: radius, days, label, site_id: siteId, trend }, { timeout: 300000 });
      setCur(r.data); setLayer('chlorophyll'); load();
    } catch (e) { message.error(err(e)); } finally { setBusy(false); }
  };
  const open = (c) => { setCur(c); setPt([c.lat, c.lon]); setFly([c.lat, c.lon]); setKind(c.kind); setLayer('chlorophyll'); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const pdf = async () => {
    try {
      const r = await api.get(`/env/location-checks/${cur.id}/report`, { responseType: 'blob' });
      const u = URL.createObjectURL(r.data); const a = document.createElement('a'); a.href = u; a.download = `location-check-${cur.id}.pdf`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000);
    } catch (e) { message.error('Could not make the report.'); }
  };
  const watch = async () => {
    try { await apiPost('/env/location-watches', { check_id: cur.id, every_days: every }); message.success(`Watching this point: re-checked every ${every} days, with an alert if it gets worse`); loadWatches(); } catch (e) { message.error(err(e)); }
  };
  const delCheck = async () => {
    try { await apiDelete(`/env/location-checks/${cur.id}`); setCur(null); load(); loadTests(); } catch (e) { message.error(err(e)); }
  };
  const delTest = async (id) => { try { await apiDelete(`/env/field-tests/${id}`); loadTests(); } catch (e) { message.error(err(e)); } };
  const setWatch = async (w, body) => { try { await apiPut(`/env/location-watches/${w.id}`, body); loadWatches(); } catch (e) { message.error(err(e)); } };
  const delWatch = async (w) => { try { await apiDelete(`/env/location-watches/${w.id}`); loadWatches(); } catch (e) { message.error(err(e)); } };

  const src = list?.sources || {};
  const canRun = !!list?.can_run;
  const r = cur?.result || {};
  const fires = cur?.kind === 'air' ? (r.fires?.nearest || []) : [];
  const spots = cur?.kind === 'water' ? Object.entries(r.hotspots || {}) : [];
  return (
    <div data-testid="location-check">
      <Title level={4} style={{ marginTop: 0 }}><AimOutlined /> Location check</Title>
      <Paragraph type="secondary" style={{ marginTop: -6 }}>Water and air quality for any place: your current location, a satellite site, or a point on the map.
        Satellites, ground stations and forecasts show where to look; a field or laboratory test is the evidence.</Paragraph>
      <Space wrap style={{ marginBottom: 12 }}>
        <Tag color={src.water ? 'green' : 'default'}>Water (Sentinel-2): {src.water ? 'connected' : 'not set'}</Tag>
        <Tag color={src.air_satellite ? 'green' : 'default'}>Air from space (Sentinel-5P): {src.air_satellite ? 'connected' : 'not set'}</Tag>
        <Tag color={src.air_stations ? 'green' : 'default'}>Ground stations (OpenAQ): {src.air_stations ? 'connected' : 'not set'}</Tag>
        <Tag color={src.forecast ? 'green' : 'default'}>Forecast and weather: {src.forecast ? 'connected' : 'off'}</Tag>
        <Tag color={src.fires ? 'green' : 'default'}>Fires (FIRMS): {src.fires ? 'connected' : 'not set'}</Tag>
        {list && <Text type="secondary" style={{ fontSize: 12 }}>{list.used_today} of {list.limit_per_day} checks used in the last 24 hours</Text>}
      </Space>
      <Row gutter={12}>
        <Col xs={24} lg={15}>
          <Card style={{ borderRadius: 12, marginBottom: 12 }} bodyStyle={{ padding: 8 }}
            title={<Segmented value={kind} onChange={(v) => { setKind(v); setDays(v === 'water' ? 45 : 30); }} options={[{ value: 'water', label: <span><ExperimentOutlined /> Water quality</span> }, { value: 'air', label: <span><CloudOutlined /> Air quality</span> }]} />}
            extra={<Space wrap>
              <Button icon={<AimOutlined />} loading={locating} onClick={myLocation} data-testid="my-location">Use my location</Button>
              {sites.length > 0 && <Select allowClear placeholder="Or a satellite site" style={{ minWidth: 180 }} value={siteId || undefined} onChange={pickSite}
                options={sites.map((s) => ({ value: s.id, label: s.name }))} />}
            </Space>}>
            <div style={{ height: 440, borderRadius: 10, overflow: 'hidden' }}>
              <MapContainer center={pt || [5.6, -0.19]} zoom={pt ? 12 : 7} style={{ height: '100%', width: '100%' }} scrollWheelZoom>
                <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <Pick onPick={(ll) => { setPt(ll); setSiteId(null); }} />
                <Fly to={fly} zoom={kind === 'air' ? 10 : radius > 2500 ? 12 : 13} />
                {overlay && cur && <ImageOverlay url={overlay} bounds={[[cur.bbox[1], cur.bbox[0]], [cur.bbox[3], cur.bbox[2]]]} opacity={0.9} />}
                {pt && <Circle center={pt} radius={kind === 'water' ? radius : 10000} pathOptions={{ color: BLUE, weight: 2, fill: false, dashArray: '6 6' }} />}
                {fires.map((f, i) => (
                  <CircleMarker key={`f${i}`} center={[f.lat, f.lon]} radius={6} pathOptions={{ color: '#fff', weight: 2, fillColor: OVER, fillOpacity: 1 }}>
                    <MapTip>Fire hotspot {f.date} · {f.distance_km} km to the {['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(f.bearing_deg / 45) % 8]}</MapTip>
                  </CircleMarker>))}
                {spots.map(([k, s]) => (
                  <CircleMarker key={k} center={[s.lat, s.lon]} radius={8} pathOptions={{ color: '#fff', weight: 2, fillColor: SPOT[k][1], fillOpacity: 1 }}>
                    <MapTip permanent direction={SPOT[k][3]} offset={SPOT[k][3] === 'top' ? [0, -8] : SPOT[k][3] === 'bottom' ? [0, 8] : [8, 0]}>{SPOT[k][2]}</MapTip>
                  </CircleMarker>))}
                {pt && <CircleMarker center={pt} radius={7} pathOptions={{ color: '#fff', weight: 2, fillColor: '#111', fillOpacity: 1 }} />}
              </MapContainer>
            </div>
            <Space wrap style={{ marginTop: 6 }}>
              <Text type="secondary" style={{ fontSize: 12 }}>{pt ? `Point ${pt[0].toFixed(5)}, ${pt[1].toFixed(5)}. ` : 'Click the map to choose a point. '}
                {kind === 'water' ? 'The check looks at open water inside the circle.' : 'Air from space covers about 10 km around the point; ground stations within 25 km; fires within 50 km.'}</Text>
              {cur?.kind === 'water' && cur.has_turbidity_image && <Segmented size="small" value={layer} onChange={setLayer}
                options={[{ value: 'chlorophyll', label: 'Chlorophyll map' }, { value: 'turbidity', label: 'Turbidity map' }]} />}
            </Space>
            {cur?.kind === 'water' && cur.has_image && <Space wrap size={12} style={{ fontSize: 12, marginTop: 4 }}>
              {Object.entries(layer === 'turbidity' ? NDTI : NDCI).map(([k, [l, c]]) => <span key={k}><span style={{ display: 'inline-block', width: 12, height: 12, background: c, marginRight: 4, verticalAlign: -2 }} />{l}</span>)}</Space>}
          </Card>
        </Col>
        <Col xs={24} lg={9}>
          <Card style={{ borderRadius: 12, marginBottom: 12 }} title="Check settings">
            {kind === 'water' && <><Text>Area around the point: {radius >= 1000 ? `${radius / 1000} km` : `${radius} m`}</Text>
              <Slider min={250} max={5000} step={250} value={radius} onChange={setRadius} /></>}
            <Text>Period</Text>
            <Select style={{ width: '100%', marginBottom: 12 }} value={days} onChange={setDays}
              options={(kind === 'water' ? [30, 45, 60, 90] : [14, 30, 60, 90]).map((d) => ({ value: d, label: `Last ${d} days` }))} />
            <Input placeholder="Name (e.g. River downstream of the plant)" value={label} onChange={(e) => setLabel(e.target.value)} maxLength={160} style={{ marginBottom: 12 }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <span>Include the last 12 months<div style={{ fontSize: 11, color: INK }}>{kind === 'water' ? 'Adds a few processing units and about 20 seconds.' : 'Adds about 20 seconds.'}</div></span>
              <Switch checked={trend} onChange={setTrend} />
            </div>
            <Button type="primary" block size="large" loading={busy} disabled={!canRun || (kind === 'water' && !src.water)} onClick={run} data-testid="run-check">
              {kind === 'water' ? 'Check water quality' : 'Check air quality'}</Button>
            {!canRun && <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 6 }}>Supervisors and admins run checks (they use paid satellite processing). Everyone can read results and record field tests.</Paragraph>}
            <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8, marginBottom: 8 }}>A check takes 20-60 seconds. Up to {list?.limit_per_day || 30} checks a day per company.</Paragraph>
            <Button block icon={<PlusOutlined />} onClick={() => (pt ? setModal({ type: 'test', kind, check: null }) : message.warning('Choose a location first.'))}>Record a field test here</Button>
          </Card>
        </Col>
      </Row>

      {cur && (
        <Card style={{ borderRadius: 12, marginBottom: 12 }} data-testid="check-result"
          title={<Space wrap>{cur.kind === 'water' ? <ExperimentOutlined /> : <CloudOutlined />}{cur.label || (cur.kind === 'water' ? 'Water quality' : 'Air quality')}
            <Text type="secondary" style={{ fontSize: 12 }}>{dayjs(cur.from).format('D MMM')} to {dayjs(cur.to).format('D MMM YYYY')}</Text>
            {curWatch && <Tag icon={<BellOutlined />} color={curWatch.active ? 'blue' : 'default'}>{curWatch.active ? `Watched every ${curWatch.every_days} days` : 'Watch paused'}</Tag>}</Space>}
          extra={<Space wrap>
            <Button icon={<PlusOutlined />} onClick={() => setModal({ type: 'test', kind: cur.kind, check: cur })} data-testid="add-test">Field test</Button>
            {canRun && !curWatch && <Space.Compact>
              <Select value={every} onChange={setEvery} style={{ width: 140 }} options={[7, 14, 30].map((d) => ({ value: d, label: `Every ${d} days` }))} />
              <Button icon={<BellOutlined />} onClick={watch} data-testid="watch">Watch</Button>
            </Space.Compact>}
            {canRun && <Button icon={<ToolOutlined />} onClick={() => setModal({ type: 'capa' })}>CAPA</Button>}
            <Button icon={<FilePdfOutlined />} onClick={pdf}>PDF</Button>
            {canRun && <Popconfirm title="Delete this check and its maps?" onConfirm={delCheck}><Button type="text" danger icon={<DeleteOutlined />} /></Popconfirm>}
          </Space>}>
          <Alert type={(r.severity || 0) >= 3 ? 'warning' : 'info'} showIcon style={{ marginBottom: 10 }} message={<ul style={{ margin: 0, paddingLeft: 18 }}>{(r.findings || []).map((f, i) => <li key={i}>{f}</li>)}</ul>} />
          {cur.kind === 'water' ? <WaterResult r={r} /> : <AirResult r={r} />}
          {spots.length > 0 && <div style={{ marginTop: 8 }}>
            <Text strong style={{ fontSize: 13 }}>Where to sample</Text>
            <Table size="small" rowKey="k" pagination={false} style={{ marginTop: 4 }} dataSource={spots.map(([k, s]) => ({ k, ...s }))} columns={[
              { title: 'Point', key: 'p', render: (_, s) => <span><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 5, background: SPOT[s.k][1], marginRight: 6 }} />{SPOT[s.k][0]}</span> },
              { title: 'Location', key: 'l', render: (_, s) => <a href={`https://www.openstreetmap.org/?mlat=${s.lat}&mlon=${s.lon}#map=16/${s.lat}/${s.lon}`} target="_blank" rel="noreferrer">{s.lat}, {s.lon}</a> },
              { title: 'NDCI', dataIndex: 'ndci' }, { title: 'NDTI', dataIndex: 'ndti' },
            ]} />
          </div>}
          <EsgImpact esg={cur.esg} />
          {r.method && <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8, marginBottom: 4 }}>{r.method}</Paragraph>}
          <div style={{ marginTop: 10 }}>
            <Text strong>Field and laboratory tests for this check</Text>
            <TestRows tests={curTests} canDelete={canRun} onDelete={delTest} />
          </div>
        </Card>
      )}

      <Card style={{ borderRadius: 12 }} bodyStyle={{ paddingTop: 4 }}>
        <Tabs items={[
          { key: 'checks', label: <span><HistoryOutlined /> Earlier checks</span>, children: !list ? null : !list.data.length ? <Empty description="No checks yet." /> : (
            <List size="small" dataSource={list.data} renderItem={(c) => (
              <List.Item style={{ cursor: 'pointer' }} onClick={() => open(c)}>
                <Space wrap>
                  <Tag color={c.kind === 'water' ? 'blue' : 'purple'}>{c.kind}</Tag>
                  <b>{c.label || `${c.lat.toFixed(4)}, ${c.lon.toFixed(4)}`}</b>
                  {c.kind === 'water' && c.result?.now?.ndci && <Tag>{NDCI[c.result.now.ndci.class][0]} chlorophyll</Tag>}
                  {c.kind === 'air' && c.result?.overall && <Tag color={BAND[c.result.overall.band]}>{c.result.overall.label}</Tag>}
                  {c.watch_id && <Tag icon={<BellOutlined />}>watch</Tag>}
                  <Text type="secondary" style={{ fontSize: 12 }}>{dayjs(c.at).format('D MMM YYYY HH:mm')}{c.by ? ` · ${c.by}` : ''}</Text>
                </Space>
              </List.Item>)} />) },
          { key: 'watch', label: <span><BellOutlined /> Watched points ({watches.filter((w) => w.active).length})</span>, children: !watches.length ? <Empty description="Run a check, then press Watch to re-check that point on a schedule." /> : (
            <List size="small" dataSource={watches} renderItem={(w) => (
              <List.Item actions={canRun ? [
                <Select key="e" size="small" value={w.every_days} style={{ width: 120 }} onChange={(v) => setWatch(w, { every_days: v })} options={[7, 14, 30].map((d) => ({ value: d, label: `Every ${d} days` }))} />,
                <Switch key="a" size="small" checked={w.active} onChange={(v) => setWatch(w, { active: v })} />,
                <Popconfirm key="d" title="Stop and remove this watch?" onConfirm={() => delWatch(w)}><Button size="small" type="text" icon={<DeleteOutlined />} /></Popconfirm>] : []}>
                <Space wrap>
                  <Tag color={w.kind === 'water' ? 'blue' : 'purple'}>{w.kind}</Tag><b>{w.label || `${w.lat.toFixed(4)}, ${w.lon.toFixed(4)}`}</b>
                  <Text type="secondary" style={{ fontSize: 12 }}>{w.active ? `next ${dayjs(w.next_run).format('D MMM')}` : 'paused'}</Text>
                  {w.last_error && <Tag color="red">{w.last_error}</Tag>}
                  {w.last_check_id && <Button size="small" type="link" onClick={() => { const c = list?.data.find((x) => x.id === w.last_check_id); if (c) open(c); }}>Latest result</Button>}
                </Space>
              </List.Item>)} />) },
          { key: 'tests', label: <span><ExperimentOutlined /> Field tests ({(tests.data || []).length})</span>, children: <TestRows tests={tests.data || []} canDelete={canRun} onDelete={delTest} /> },
          { key: 'analysis', label: <span><LineChartOutlined /> Analysis & ESG</span>, children: <Analysis onOpen={(id) => { const c = list?.data.find((x) => x.id === id); if (c) open(c); else apiGet(`/env/location-checks/${id}`).then((x) => x.data?.id && open(x.data)).catch(() => {}); }} /> },
        ]} />
      </Card>

      {modal?.type === 'test' && <FieldTestModal kind={modal.kind} check={modal.check} point={pt} fields={tests.fields} onClose={() => setModal(null)}
        onSaved={() => { loadTests(); if (cur && modal.check) apiGet(`/env/location-checks/${cur.id}`).then((x) => { if (x.data?.id) setCur(x.data); }).catch(() => {}); }} />}
      {modal?.type === 'capa' && cur && <RaiseCapa check={cur} onClose={() => setModal(null)} />}
    </div>
  );
}
