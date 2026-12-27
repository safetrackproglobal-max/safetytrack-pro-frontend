// Live air-quality sensors (backend: /api/environmental/live, /sensors/<id>/device-key, /sensors/<id>/limits,
// /sensors/<id>/manual-reading) and the area air now at each company place (/api/environmental/area-now).
// Refreshes every 15 seconds. Sensors push readings with their own device key; limits are the company's permit limits
// where set, otherwise WHO 2021 guideline values.
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Col, DatePicker, Empty, Input, InputNumber, Modal, Row, Space, Table, Tag, Tooltip, Typography, message } from 'antd';
import { AimOutlined, EditOutlined } from '@ant-design/icons';
import api from '../../services/api';

const { Text, Paragraph } = Typography;
const STATE = { live: ['green', 'Live'], stale: ['orange', 'No reading in 5 min'], no_data: ['default', 'No readings yet'], manual: ['blue', 'Manual reading'] };
const BAND = { good: ['green', 'Good'], moderate: ['gold', 'Moderate'], sensitive: ['orange', 'Unhealthy for sensitive groups'], unhealthy: ['red', 'Unhealthy'], very_unhealthy: ['purple', 'Very unhealthy'], hazardous: ['magenta', 'Hazardous'] };
const KIND = { site: 'Environmental site', satellite_site: 'Satellite site', sensor: 'Sensor location', here: 'Your location' };
const MANUAL_FIELDS = [['pm2_5', 'PM2.5', 'ug/m3'], ['pm10', 'PM10', 'ug/m3'], ['no2', 'NO2', 'ug/m3'], ['so2', 'SO2', 'ug/m3'], ['o3', 'O3', 'ug/m3'], ['co', 'CO', 'mg/m3']];

function AreaNow() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [here, setHere] = useState(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback((pt) => {
    setBusy(true);
    api.get('/environmental/area-now', { params: pt ? { lat: pt.lat, lon: pt.lon } : {} })
      .then((r) => { setD(r.data?.data); setErr(''); })
      .catch((e) => setErr(e.response?.data?.error || 'Could not load the area air data.'))
      .finally(() => setBusy(false));
  }, []);
  useEffect(() => { load(here); const t = setInterval(() => load(here), 15 * 60000); return () => clearInterval(t); }, [load, here]);
  const useMine = () => {
    if (!navigator.geolocation) { message.error('This browser cannot share its location.'); return; }
    navigator.geolocation.getCurrentPosition((p) => setHere({ lat: p.coords.latitude, lon: p.coords.longitude }),
      () => message.error('Location was not shared. Allow location for this site in the browser.'), { timeout: 15000 });
  };
  if (err) return <Alert type="warning" showIcon message={err} style={{ marginBottom: 12 }} />;
  if (!d) return null;
  if (!d.enabled) return <Alert type="info" showIcon message={d.note} style={{ marginBottom: 12 }} />;
  return (
    <Card size="small" style={{ marginBottom: 16 }} data-testid="area-now"
      title={<Space wrap>Area air now<Tag>Area estimate, not your measurement</Tag></Space>}
      extra={<Button size="small" icon={<AimOutlined />} loading={busy} onClick={useMine}>Use my location</Button>}>
      <Paragraph type="secondary" style={{ fontSize: 12, marginBottom: 8 }}>{d.note} {d.who_note}</Paragraph>
      {!d.places.length && <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Add a location to an environmental site, a satellite site or a sensor, or press Use my location." />}
      <Row gutter={[12, 12]}>
        {d.places.map((p, i) => (
          <Col xs={24} md={12} xl={8} key={`${p.kind}-${p.id}-${i}`}>
            <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 10, height: '100%' }}>
              <Space wrap size={4}><Text strong>{p.name}</Text>{p.band && <Tag color={BAND[p.band]?.[0]}>US AQI {p.us_aqi} {BAND[p.band]?.[1]}</Tag>}</Space>
              <div style={{ fontSize: 12, color: '#6b7280' }}>{KIND[p.kind]}{p.also?.length ? ` · also ${p.also.join(', ')}` : ''} · {p.lat}, {p.lon}{p.at ? ` · model hour ${new Date(p.at).toLocaleString()}` : ''}</div>
              {p.error ? <Alert style={{ marginTop: 6 }} type="warning" showIcon message={p.error} /> : (
                <div style={{ marginTop: 6 }}>
                  {Object.entries(p.values || {}).map(([k, v]) => (
                    <Tooltip key={k} title={`Now ${v.now ?? '-'} ${v.unit}. ${v.avg_period} mean ${v.avg ?? '-'} against the WHO 2021 guideline ${v.who}.`}>
                      <Tag color={v.over ? 'red' : 'default'} style={{ marginBottom: 4 }}>{v.label} {v.now ?? '-'} {v.unit}{v.over ? ` · ${v.avg_period.split(' ')[0]} mean ${v.avg} over WHO ${v.who}` : ''}</Tag>
                    </Tooltip>
                  ))}
                </div>
              )}
            </div>
          </Col>
        ))}
      </Row>
    </Card>
  );
}
const ago = (s) => (s == null ? '-' : s < 90 ? `${s} s ago` : s < 5400 ? `${Math.round(s / 60)} min ago` : `${Math.round(s / 3600)} h ago`);

export default function LiveSensors() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [keyInfo, setKeyInfo] = useState(null);
  const [limits, setLimits] = useState(null);
  const [manual, setManual] = useState(null);

  const load = useCallback(() => {
    api.get('/environmental/live').then((r) => { setD(r.data?.data); setErr(''); })
      .catch((e) => setErr(e.response?.data?.error || 'Could not load the live sensors.'));
  }, []);
  useEffect(() => { load(); const t = setInterval(load, 15000); return () => clearInterval(t); }, [load]);

  const newKey = async (s) => {
    try {
      const r = await api.post(`/environmental/sensors/${s.id}/device-key`);
      setKeyInfo({ sensor: s, ...r.data?.data });
      load();
    } catch (e) { message.error(e.response?.data?.error || 'Could not create a device key.'); }
  };
  const openLimits = async (s) => {
    try {
      const r = await api.get(`/environmental/sensors/${s.id}/limits`);
      setLimits({ sensor: s, rows: (r.data?.data || []).map((x) => ({ ...x, edit: x.source === 'permit' ? x.limit : null, editSource: x.source === 'permit' ? x.source_text : '' })) });
    } catch (e) { message.error(e.response?.data?.error || 'Could not load limits.'); }
  };
  const saveLimits = async () => {
    try {
      await api.put(`/environmental/sensors/${limits.sensor.id}/limits`, { limits: limits.rows.map((x) => ({ pollutant: x.pollutant, limit: x.edit, source: x.editSource })) });
      message.success('Limits saved.');
      setLimits(null); load();
    } catch (e) { message.error(e.response?.data?.error || 'Could not save limits.'); }
  };

  const saveManual = async () => {
    const body = { instrument: manual.instrument, note: manual.note, at: manual.at ? manual.at.toISOString() : undefined };
    MANUAL_FIELDS.forEach(([k]) => { if (manual[k] != null) body[k] = manual[k]; });
    try {
      const r = await api.post(`/environmental/sensors/${manual.sensor.id}/manual-reading`, body);
      const ex = r.data?.data?.exceedances || [];
      if (ex.length) message.warning(`Saved. Over a limit: ${ex.map((x) => `${x.label} ${x.value} (limit ${x.limit})`).join(', ')}`);
      else message.success('Reading saved.');
      setManual(null); load();
    } catch (e) { message.error(e.response?.data?.error || 'Could not save the reading.'); }
  };

  if (err) return <><AreaNow /><Alert type="warning" showIcon message={err} /></>;
  if (!d) return <AreaNow />;
  const origin = (api.defaults?.baseURL || '').replace(/\/$/, '');
  return (
    <div data-testid="live-sensors">
      <AreaNow />
      <Paragraph type="secondary">Your own readings: from a connected sensor (refresh every 15 seconds) or entered by hand from a meter or a lab result. {d.note}</Paragraph>
      {!d.sensors.length && <Empty description="No monitoring points yet. Add one under Air quality, then connect a sensor with a device key or enter readings by hand." />}
      <Row gutter={[12, 12]}>
        {d.sensors.map((s) => (
          <Col xs={24} md={12} xl={8} key={s.id}>
            <Card size="small" title={<Space>{s.name}<Tag color={STATE[s.state][0]}>{STATE[s.state][1]}</Tag></Space>}
              extra={<Space size={4}><Button size="small" icon={<EditOutlined />} onClick={() => setManual({ sensor: s })}>Enter reading</Button><Button size="small" onClick={() => openLimits(s)}>Limits</Button><Button size="small" onClick={() => newKey(s)}>{s.connected ? 'New key' : 'Connect'}</Button></Space>}>
              <Text type="secondary" style={{ fontSize: 12 }}>{s.location || ''} · last reading {ago(s.age_seconds)}{s.aqi != null ? ` · AQI ${s.aqi} (${s.aqi_category})` : ''}</Text>
              <div style={{ marginTop: 8 }}>
                {Object.entries(s.values).map(([k, v]) => (
                  <Tag key={k} color={v.over ? 'red' : 'default'} style={{ marginBottom: 4 }}>
                    {v.label} {Math.round(v.value * 10) / 10} {v.unit} / {v.limit}{v.limit_source === 'who' ? ' WHO' : ' permit'}
                  </Tag>
                ))}
                {!Object.keys(s.values).length && <Text type="secondary">No values yet.</Text>}
              </div>
              {s.exceedances_24h.length > 0 && (
                <Alert style={{ marginTop: 8 }} type="error" showIcon message={`${s.exceedances_24h.length} reading(s) over a limit in the last 24 h`}
                  description={s.exceedances_24h.slice(0, 3).map((x, i) => <div key={i} style={{ fontSize: 12 }}>{x.pollutant.toUpperCase()} {x.value} (limit {x.limit}, {x.source}) at {new Date(x.at).toLocaleString()}</div>)} />
              )}
            </Card>
          </Col>
        ))}
      </Row>
      <Modal open={!!keyInfo} onCancel={() => setKeyInfo(null)} footer={<Button type="primary" onClick={() => setKeyInfo(null)}>I have copied it</Button>} title={`Device key for ${keyInfo?.sensor?.name || ''}`}>
        <Alert type="warning" showIcon message="Shown once. Any earlier key for this sensor no longer works." style={{ marginBottom: 8 }} />
        <Input.TextArea readOnly autoSize value={keyInfo?.key || ''} />
        <Paragraph style={{ marginTop: 8, fontSize: 12 }}>
          The sensor sends <Text code>POST {origin}/environmental/ingest</Text> with the header <Text code>X-Device-Key</Text> and a JSON body such as
          <Text code>{'{"pm2_5": 12, "pm10": 30, "no2": 18}'}</Text> (or a list of up to 200 readings, each with an optional <Text code>at</Text> time).
        </Paragraph>
      </Modal>
      <Modal open={!!manual} onCancel={() => setManual(null)} onOk={saveManual} okText="Save reading" title={`Enter a reading for ${manual?.sensor?.name || ''}`}>
        <Paragraph type="secondary" style={{ fontSize: 12 }}>From your own meter, a monitoring visit or a lab result. Fill in the values you have; it is checked against the limits like a sensor reading.</Paragraph>
        <Row gutter={[8, 8]}>
          {MANUAL_FIELDS.map(([k, label, unit]) => (
            <Col xs={12} key={k}><div style={{ fontSize: 12 }}>{label} ({unit})</div>
              <InputNumber min={0} style={{ width: '100%' }} value={manual?.[k]} onChange={(v) => setManual({ ...manual, [k]: v })} /></Col>
          ))}
          <Col xs={24}><div style={{ fontSize: 12 }}>When it was measured (empty = now, up to 7 days back)</div>
            <DatePicker showTime style={{ width: '100%' }} value={manual?.at || null} onChange={(v) => setManual({ ...manual, at: v })} /></Col>
          <Col xs={24}><Input placeholder="Instrument or lab (for example handheld meter serial, lab report number)" maxLength={120} value={manual?.instrument} onChange={(e) => setManual({ ...manual, instrument: e.target.value })} /></Col>
          <Col xs={24}><Input.TextArea placeholder="Note" maxLength={300} autoSize value={manual?.note} onChange={(e) => setManual({ ...manual, note: e.target.value })} /></Col>
        </Row>
      </Modal>
      <Modal open={!!limits} onCancel={() => setLimits(null)} onOk={saveLimits} okText="Save" width={720} title={`Limits for ${limits?.sensor?.name || ''}`}>
        <Paragraph type="secondary" style={{ fontSize: 12 }}>Enter the limits from your permit. Leave a value empty to use the WHO 2021 guideline value.</Paragraph>
        <Table size="small" pagination={false} rowKey="pollutant" dataSource={limits?.rows || []}
          columns={[
            { title: 'Pollutant', key: 'p', render: (_, x) => `${x.label} (${x.unit})` },
            { title: 'WHO / current', key: 'c', render: (_, x) => `${x.limit} (${x.source === 'who' ? 'WHO' : 'permit'})` },
            { title: 'Permit limit', key: 'e', render: (_, x) => <InputNumber min={0} value={x.edit} onChange={(v) => setLimits({ ...limits, rows: limits.rows.map((r) => (r.pollutant === x.pollutant ? { ...r, edit: v } : r)) })} /> },
            { title: 'Where it comes from', key: 's', render: (_, x) => <Input value={x.editSource} placeholder="Permit number, condition" onChange={(e) => setLimits({ ...limits, rows: limits.rows.map((r) => (r.pollutant === x.pollutant ? { ...r, editSource: e.target.value } : r)) })} /> }
          ]} />
      </Modal>
    </div>
  );
}
