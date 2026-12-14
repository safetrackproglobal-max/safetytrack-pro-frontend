// Rain and flood planning (2026-12-20): one Low / Medium / High level per place and day, shared by permits, Ready Check,
// Today on site and the toolbox talk. Data: GET /api/flood/outlook (app.py FLOOD PLANNING).
// Charts: one axis each; level colours are fixed (Low green, Medium orange, High vermillion) and every level is also written
// as a word, so colour is never the only signal.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useHistory } from 'react-router-dom';
import {
  Alert, Button, Card, Col, Empty, Form, Input, InputNumber, Modal, Popconfirm, Radio, Row, Select, Skeleton, Space, Table, Tag, Tooltip as AntTip, Typography, message,
} from 'antd';
import { AimOutlined, CloudOutlined, DeleteOutlined, EditOutlined, EnvironmentOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Legend, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CircleMarker, MapContainer, TileLayer, Tooltip as MapTip, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import dayjs from 'dayjs';
import { apiDelete, apiGet, apiPost, apiPut } from '../../services/api';

const { Text, Paragraph } = Typography;
export const FL_COL = { low: '#009E73', medium: '#E69F00', high: '#D55E00' };
export const FL_TEXT = { low: 'Low', medium: 'Medium', high: 'High' };
const FL_TAG = { low: 'green', medium: 'orange', high: 'red' };
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';
const fmt = (v, d = 0) => (typeof v === 'number' ? v.toLocaleString(undefined, { maximumFractionDigits: d }) : '-');
const axis = { fontSize: 12, fill: '#55697f' };
export const LevelTag = ({ level, prefix = '' }) => (level ? <Tag color={FL_TAG[level]} style={{ marginInlineEnd: 0 }}>{prefix}{FL_TEXT[level]}</Tag> : <Tag>no forecast</Tag>);

// places x days: each cell shows the level word, the rain and its colour
function LevelGrid({ places, onOpen }) {
  const days = useMemo(() => {
    const all = new Set();
    places.forEach((p) => p.days.forEach((d) => all.add(d.date)));
    return [...all].sort().slice(0, 7);
  }, [places]);
  if (!places.length) return null;
  return (
    <div style={{ overflowX: 'auto' }} data-testid="flood-grid">
      <table style={{ borderCollapse: 'separate', borderSpacing: 3, minWidth: 640, width: '100%' }}>
        <thead><tr>
          <th style={{ textAlign: 'left', fontSize: 12, color: '#55697f', fontWeight: 600, padding: '0 6px' }}>Place</th>
          <th style={{ fontSize: 12, color: '#55697f', fontWeight: 600 }}>Next 3 days</th>
          {days.map((d, i) => <th key={d} style={{ fontSize: 12, color: '#55697f', fontWeight: 600 }}>{i === 0 ? 'Today' : dayjs(d).format('ddd D')}</th>)}
        </tr></thead>
        <tbody>
          {places.map((p) => {
            const by = Object.fromEntries(p.days.map((d) => [d.date, d]));
            return (
              <tr key={p.key}>
                <td style={{ padding: '0 6px', minWidth: 150 }}>
                  <a onClick={() => onOpen && onOpen(p)} style={{ fontWeight: 600 }}>{p.name}</a>{p.is_default && <Tag style={{ marginLeft: 4 }}>default</Tag>}
                  <div style={{ fontSize: 11, color: '#8c98a4' }}>{p.kind_text}{p.stale ? ' · forecast out of date' : ''}</div>
                </td>
                <td style={{ textAlign: 'center' }}><LevelTag level={p.level} /></td>
                {days.map((d) => {
                  const x = by[d];
                  return (
                    <td key={d} title={x ? `${FL_TEXT[x.level]} · ${fmt(x.rain_mm, 1)} mm${x.chance_pct != null ? ` · chance ${x.chance_pct}%` : ''}${x.storage_used_pct != null ? ` · storage ${fmt(x.storage_used_pct)}%` : ''}` : 'no forecast'}
                      style={{ background: x ? FL_COL[x.level] : '#eef2f6', color: x ? '#fff' : '#8c98a4', borderRadius: 6, textAlign: 'center', padding: '4px 2px', minWidth: 62 }}>
                      {x ? <><div style={{ fontSize: 12, fontWeight: 700 }}>{FL_TEXT[x.level]}</div><div style={{ fontSize: 11 }}>{fmt(x.rain_mm, 1)} mm</div></> : '-'}
                    </td>);
                })}
              </tr>);
          })}
        </tbody>
      </table>
    </div>
  );
}

const PickPoint = ({ onPick }) => { useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) }); return null; };

function PlaceModal({ open, place, kinds, onClose, onSaved }) {
  const [form] = Form.useForm();
  const [pt, setPt] = useState(null);
  useEffect(() => {
    if (!open) return;
    form.resetFields();
    if (place) { form.setFieldsValue(place.raw || {}); setPt([place.lat, place.lon]); } else { form.setFieldsValue({ kind: 'construction', rain_alert_mm: 50 }); setPt(null); }
  }, [open, place, form]);
  const mine = () => navigator.geolocation?.getCurrentPosition((p) => { setPt([p.coords.latitude, p.coords.longitude]); form.setFieldsValue({ lat: p.coords.latitude, lon: p.coords.longitude }); },
    () => message.warning('Location not available: click the map instead.'));
  const save = async () => {
    const v = await form.validateFields();
    if (!pt) { message.warning('Click the map where the place is, or use your location.'); return; }
    const body = { ...v, lat: pt[0], lon: pt[1] };
    try {
      if (place?.place_id) await apiPut(`/flood/places/${place.place_id}`, body); else await apiPost('/flood/places', body);
      message.success('Saved: the forecast is ready.'); onSaved();
    } catch (x) { message.error(err(x)); }
  };
  return (
    <Modal open={open} title={place ? `Edit ${place.name}` : 'Add a place to plan for'} onCancel={onClose} onOk={save} okText="Save" width={760} destroyOnClose>
      <Paragraph type="secondary" style={{ fontSize: 12 }}>Satellite sites are included automatically. Add the other places where work happens (yard, depot, plant, project) so permits and Ready Checks there get their own rain level.</Paragraph>
      <div style={{ height: 240, borderRadius: 8, overflow: 'hidden', marginBottom: 8 }}>
        <MapContainer center={pt || [5.6, -0.19]} zoom={pt ? 13 : 6} style={{ height: '100%', width: '100%' }}>
          <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <PickPoint onPick={(la, lo) => setPt([la, lo])} />
          {pt && <CircleMarker center={pt} radius={9} pathOptions={{ color: '#fff', weight: 2, fillColor: '#0072B2', fillOpacity: 1 }} />}
        </MapContainer>
      </div>
      <Space style={{ marginBottom: 8 }}><Button size="small" icon={<AimOutlined />} onClick={mine}>Use my location</Button>
        <Text type="secondary" style={{ fontSize: 12 }}>{pt ? `${pt[0].toFixed(5)}, ${pt[1].toFixed(5)}` : 'Click the map to place it.'}</Text></Space>
      <Form form={form} layout="vertical">
        <Row gutter={12}>
          <Col span={12}><Form.Item name="name" label="Name" rules={[{ required: true, min: 2 }]}><Input maxLength={120} placeholder="e.g. Main yard" /></Form.Item></Col>
          <Col span={12}><Form.Item name="kind" label="Type"><Select options={Object.entries(kinds || {}).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item></Col>
          <Col span={24}><Form.Item name="match_words" label="Words that link permits and Ready Checks here" tooltip="Comma separated. A permit whose location contains one of these words uses this place's forecast.">
            <Input maxLength={300} placeholder="e.g. yard, workshop, north trench" /></Form.Item></Col>
          <Col span={8}><Form.Item name="rain_alert_mm" label="Rain alert (mm in 24 h)" tooltip="Medium from this much rain in a day, High from twice it. Leave empty for 50 mm."><InputNumber min={5} max={500} style={{ width: '100%' }} /></Form.Item></Col>
          <Col span={8}><Form.Item name="storage_m3" label="Spare storage (m³)" tooltip="Sump, pond or pit volume before work areas flood (optional)."><InputNumber min={1} style={{ width: '100%' }} /></Form.Item></Col>
          <Col span={8}><Form.Item name="pump_m3_day" label="Pumping (m³/day)"><InputNumber min={0} style={{ width: '100%' }} /></Form.Item></Col>
          <Col span={12}><Form.Item name="catchment_ha" label="Catchment (ha)" tooltip="Area that drains to the sump or pond (needed with the storage)."><InputNumber min={0.01} style={{ width: '100%' }} /></Form.Item></Col>
          <Col span={12}><Form.Item name="runoff_coef" label="Runoff coefficient (0.05-1)"><InputNumber min={0.05} max={1} step={0.05} style={{ width: '100%' }} /></Form.Item></Col>
        </Row>
      </Form>
    </Modal>
  );
}

export default function FloodPlanning({ compact = false }) {
  const history = useHistory();
  const [d, setD] = useState(null);
  const [e, setE] = useState('');
  const [busy, setBusy] = useState(false);
  const [edit, setEdit] = useState(null);       // {} new | place
  const [sel, setSel] = useState(null);
  const load = useCallback((refresh) => {
    setBusy(true);
    return apiGet(`/flood/outlook${refresh ? '?refresh=1' : ''}`).then((r) => { setD(r.data); setE(''); }).catch((x) => setE(err(x))).finally(() => setBusy(false));
  }, []);
  useEffect(() => { load(false); }, [load]);
  if (e) return <Alert type="warning" showIcon message={e} />;
  if (!d) return <Skeleton active />;
  const places = d.places || [];
  const af = d.affected;
  const cur = places.find((p) => p.key === sel) || places.find((p) => p.is_default) || places[0];
  const perDay = (af?.per_day || []).map((x) => ({ ...x, d: dayjs(x.date).format('ddd D') }));
  const rcq = (af?.ready_checks?.by_question || []).slice(0, 8).map((q) => ({ ...q, q: q.text.length > 46 ? `${q.text.slice(0, 45)}…` : q.text }));
  const curDays = (cur?.days || []).map((x) => ({ ...x, d: dayjs(x.date).format('ddd D'), tag: FL_TEXT[x.level] }));
  const worst = places.reduce((w, p) => (p.level === 'high' || (p.level === 'medium' && w !== 'high') ? p.level : w), 'low');
  const setDefault = async (key) => { try { await apiPut('/flood/settings', { default: key }); load(false); } catch (x) { message.error(err(x)); } };
  const del = async (p) => { try { await apiDelete(`/flood/places/${p.place_id}`); load(false); } catch (x) { message.error(err(x)); } };
  const card = { borderRadius: 12, marginBottom: 12 };

  if (!places.length) {
    return (
      <Card style={card} title={<span><CloudOutlined /> Rain and flood planning</span>} data-testid="flood-planning">
        <Empty description="No places yet. Add where your work happens (or draw a satellite site) to get a rain level for permits, Ready Checks and the morning briefing.">
          {d.can_manage && <Button type="primary" icon={<PlusOutlined />} onClick={() => setEdit({})}>Add a place</Button>}
        </Empty>
        <PlaceModal open={!!edit} place={edit && edit.key ? edit : null} kinds={d.kinds} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load(false); }} />
      </Card>);
  }
  return (
    <div data-testid="flood-planning">
      <Card style={card} title={<Space wrap><CloudOutlined /><span>Rain and flood, next 7 days</span><LevelTag level={worst} prefix="Worst place: " /></Space>}
        extra={<Space wrap>
          {d.can_manage && <Button size="small" icon={<ReloadOutlined />} loading={busy} onClick={() => load(true)}>Update forecasts</Button>}
          {compact ? <Button size="small" onClick={() => history.push('/environmental-management?tab=flood-plan')}>Open flood planning</Button>
            : d.can_manage && <Button size="small" type="primary" icon={<PlusOutlined />} onClick={() => setEdit({})}>Add a place</Button>}
        </Space>}>
        <Space wrap size={12} style={{ marginBottom: 8, fontSize: 12 }}>
          {['low', 'medium', 'high'].map((l) => <span key={l}><LevelTag level={l} /> <Text type="secondary" style={{ fontSize: 12 }}>{d.legend[l]}</Text></span>)}
        </Space>
        <LevelGrid places={places} onOpen={(p) => setSel(p.key)} />
        {cur?.reasons?.length > 0 && <Alert style={{ marginTop: 8 }} type={cur.level === 'high' ? 'error' : cur.level === 'medium' ? 'warning' : 'info'} showIcon
          message={<span><b>{cur.name}:</b> {cur.reasons[0]}</span>} description={cur.actions?.length ? <span style={{ fontSize: 12 }}>What to do: {cur.actions.join(' ')}</span> : null} />}
      </Card>

      <Row gutter={12}>
        {af && <Col xs={24} xl={12}>
          <Card style={card} title="Permits planned each day, by flood level">
            {!perDay.length ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No permits planned in the next 7 days." /> : (
              <div style={{ width: '100%', height: 230 }}><ResponsiveContainer><BarChart data={perDay} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#eef2f6" vertical={false} /><XAxis dataKey="d" tick={axis} /><YAxis tick={axis} width={30} allowDecimals={false} />
                <Tooltip /><Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar isAnimationActive={false} dataKey="low" name="On Low days" stackId="p" fill={FL_COL.low} />
                <Bar isAnimationActive={false} dataKey="medium" name="On Medium days" stackId="p" fill={FL_COL.medium} />
                <Bar isAnimationActive={false} dataKey="high" name="On High days" stackId="p" fill={FL_COL.high} radius={[4, 4, 0, 0]} />
              </BarChart></ResponsiveContainer></div>)}
            <Text type="secondary" style={{ fontSize: 12 }}>A permit counts on each of its days. High days stop excavation, confined space, height, scaffold, lifting and diving permits unless a supervisor gives a reason.</Text>
          </Card>
        </Col>}
        <Col xs={24} xl={af ? 12 : 24}>
          <Card style={card} title={<Space wrap>Rain each day at<Select size="small" value={cur?.key} onChange={setSel} style={{ minWidth: 180 }} options={places.map((p) => ({ value: p.key, label: p.name }))} /></Space>}>
            <div style={{ width: '100%', height: 230 }}><ResponsiveContainer><BarChart data={curDays} margin={{ top: 18, right: 64, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="#eef2f6" vertical={false} /><XAxis dataKey="d" tick={axis} /><YAxis tick={axis} width={40} unit=" mm" />
              <Tooltip formatter={(v, n, p) => [`${fmt(v, 1)} mm · ${p.payload.tag}${p.payload.chance_pct != null ? ` · chance ${p.payload.chance_pct}%` : ''}`, 'Rain']} />
              {cur?.rain_alert_mm && <ReferenceLine y={cur.rain_alert_mm} stroke={FL_COL.medium} strokeDasharray="4 4" label={{ value: 'Medium', fontSize: 11, fill: '#55697f', position: 'right' }} />}
              {cur?.rain_alert_mm && <ReferenceLine y={cur.rain_alert_mm * 2} stroke={FL_COL.high} strokeDasharray="4 4" label={{ value: 'High', fontSize: 11, fill: '#55697f', position: 'right' }} />}
              <Bar isAnimationActive={false} dataKey="rain_mm" name="Rain" radius={[4, 4, 0, 0]}>
                {curDays.map((x) => <Cell key={x.date} fill={FL_COL[x.level]} />)}
                <LabelList dataKey="tag" position="top" style={{ fontSize: 10, fill: '#55697f' }} />
              </Bar>
            </BarChart></ResponsiveContainer></div>
            <Text type="secondary" style={{ fontSize: 12 }}>{cur?.antecedent ? `Last 7 days: ${fmt(cur.antecedent.rain_7d_mm, 1)} mm. ${cur.antecedent.note} ` : ''}{cur?.full_on ? `Storage full on ${dayjs(cur.full_on).format('ddd D MMM')} at this forecast.` : ''}</Text>
          </Card>
        </Col>
      </Row>

      {af && (<>
        <Card style={card} title={`Permits on Medium or High days (${af.permits.length})`}>
          <Table size="small" rowKey="id" dataSource={af.permits} pagination={{ pageSize: compact ? 5 : 10, hideOnSinglePage: true }} locale={{ emptyText: 'No permits on wet days.' }} scroll={{ x: 760 }}
            columns={[{ title: 'Permit', key: 'p', render: (_, r) => <span><b>{r.number}</b> {r.title}<div style={{ fontSize: 12, color: '#55697f' }}>{r.location || '-'} · {r.place}{r.how === 'default' ? ' (default place)' : ''}</div></span> },
              { title: 'When', key: 'w', render: (_, r) => (r.start_at ? `${dayjs(r.start_at).format('ddd D MMM HH:mm')} → ${r.end_at ? dayjs(r.end_at).format('ddd D HH:mm') : '-'}` : '-') },
              { title: 'Level', dataIndex: 'level', render: (l, r) => <Space size={4} wrap><LevelTag level={l} />{r.blocks && <Tag color="red">cannot start without a reason</Tag>}</Space> },
              { title: 'Rain controls', dataIndex: 'controls', render: (c) => <span style={{ fontSize: 12 }}>{c.join('; ')}</span> }]} />
          <Button size="small" type="link" onClick={() => history.push('/document-management?tab=ptw')}>Open permits</Button>
        </Card>
        <Row gutter={12}>
          <Col xs={24} xl={14}>
            <Card style={card} title="Rain questions in Ready Checks, last 30 days">
              {!rcq.length ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Rain questions are asked on Medium and High days; none answered yet." /> : (
                <div style={{ width: '100%', height: Math.max(160, rcq.length * 36 + 50) }}><ResponsiveContainer><BarChart data={rcq} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
                  <CartesianGrid stroke="#eef2f6" horizontal={false} /><XAxis type="number" tick={axis} allowDecimals={false} /><YAxis type="category" dataKey="q" tick={{ fontSize: 11, fill: '#55697f' }} width={230} />
                  <Tooltip labelFormatter={(l, p) => p?.[0]?.payload?.text || l} /><Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar isAnimationActive={false} dataKey="yes" name="In place (yes)" stackId="r" fill={FL_COL.low} barSize={16} />
                  <Bar isAnimationActive={false} dataKey="no" name="Missing (no: work stopped)" stackId="r" fill={FL_COL.high} barSize={16} />
                  <Bar isAnimationActive={false} dataKey="unanswered" name="Not asked (old app list)" stackId="r" fill="#bfc8d2" barSize={16} />
                </BarChart></ResponsiveContainer></div>)}
            </Card>
          </Col>
          <Col xs={24} xl={10}>
            <Card style={card} title={`Work stopped for rain controls, last 24 h (${af.ready_checks.rain_stops_24h.length})`}>
              {!af.ready_checks.rain_stops_24h.length ? <Text type="secondary">None.</Text> : af.ready_checks.rain_stops_24h.map((x) => (
                <div key={x.id} style={{ marginBottom: 6, fontSize: 13 }}><Tag color="red">STOP</Tag><b>{x.worker}</b> · {x.task}{x.location ? ` · ${x.location}` : ''} · {dayjs(x.at).format('HH:mm')}</div>))}
              <Button size="small" type="link" onClick={() => history.push('/ready-check')}>Open Ready Check</Button>
            </Card>
          </Col>
        </Row>
      </>)}

      {!compact && (
        <Card style={card} title={<span><EnvironmentOutlined /> Places</span>}>
          <Table size="small" rowKey="key" dataSource={places} pagination={false} scroll={{ x: 760 }}
            columns={[{ title: 'Place', key: 'n', render: (_, p) => <span><b>{p.name}</b><div style={{ fontSize: 12, color: '#55697f' }}>{p.kind_text} · {p.source === 'satellite' ? 'satellite site' : 'pin'}</div></span> },
              { title: 'Now', dataIndex: 'level', render: (l) => <LevelTag level={l} /> },
              { title: 'Rain 24 h / 3 days', key: 'r', render: (_, p) => `${fmt(p.rain_24h, 1)} / ${fmt(p.rain_72h, 1)} mm` },
              { title: 'Linked by', key: 'w', render: (_, p) => <span style={{ fontSize: 12 }}>{p.match_words.join(', ') || '-'}</span> },
              { title: 'Default', key: 'd', render: (_, p) => <Radio checked={p.is_default} disabled={!d.can_manage} onChange={() => setDefault(p.key)} /> },
              { title: '', key: 'x', render: (_, p) => (p.source === 'pin' && d.can_manage ? <Space>
                <AntTip title="Edit"><Button size="small" icon={<EditOutlined />} aria-label="Edit place" onClick={() => setEdit(p)} /></AntTip>
                <Popconfirm title="Delete this place?" onConfirm={() => del(p)}><Button size="small" danger icon={<DeleteOutlined />} aria-label="Delete place" /></Popconfirm></Space>
                : <Button size="small" type="link" onClick={() => history.push(p.link)}>Satellite site</Button>) }]} />
          <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>{d.basis} Permits and Ready Checks use the place whose words appear in their location, otherwise the default place.</Paragraph>
        </Card>)}
      <PlaceModal open={!!edit} place={edit && edit.key ? edit : null} kinds={d.kinds} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load(false); }} />
    </div>
  );
}

// permit form: the level for the work's place and dates, with the rain controls
export function FloodHint({ location, start, end, permitType }) {
  const [h, setH] = useState(null);
  useEffect(() => {
    if (!start) { setH(null); return undefined; }
    const t = setTimeout(() => {
      const q = new URLSearchParams({ location: location || '', start, ...(end ? { end } : {}), permit_type: permitType || 'general' });
      apiGet(`/flood/check?${q}`).then((r) => setH(r.data)).catch(() => setH(null));
    }, 600);
    return () => clearTimeout(t);
  }, [location, start, end, permitType]);
  if (!h) return null;
  if (!h.level) return <Alert type="info" showIcon style={{ marginBottom: 12 }} message={h.beyond_forecast ? `Rain forecast for ${h.place} is not out yet for these dates (7 days ahead).` : `No rain forecast for ${h.place}.`} />;
  return (
    <Alert data-testid="flood-hint" type={h.level === 'high' ? 'error' : h.level === 'medium' ? 'warning' : 'success'} showIcon style={{ marginBottom: 12 }}
      message={<span>Flood risk during this work at {h.place}: <LevelTag level={h.level} />{h.will_block ? ' This permit cannot be started on a High day without a supervisor\'s reason.' : ''}</span>}
      description={<div style={{ fontSize: 12 }}>
        <Space wrap size={4} style={{ marginBottom: 4 }}>{h.days.map((x) => <Tag key={x.date} color={FL_TAG[x.level]}>{dayjs(x.date).format('ddd D')}: {FL_TEXT[x.level]}, {fmt(x.rain_mm, 1)} mm</Tag>)}</Space>
        {h.level !== 'low' && <div>Rain controls: {h.controls.join('; ')}.</div>}
        {h.how === 'default' && <div>Using the default place. Add the place's words to the location to use its own forecast.</div>}
      </div>} />
  );
}

export function PermitFloodTag({ flood }) {
  if (!flood || !flood.level) return null;
  return <AntTip title={`${flood.place}${flood.level !== 'low' ? `: ${flood.controls.join('; ')}` : ''}`}><span><LevelTag level={flood.level} prefix="Rain: " /></span></AntTip>;
}

