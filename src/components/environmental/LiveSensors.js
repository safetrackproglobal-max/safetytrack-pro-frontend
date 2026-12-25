// Live air-quality sensors (backend: /api/environmental/live, /sensors/<id>/device-key, /sensors/<id>/limits).
// Refreshes every 15 seconds. Sensors push readings with their own device key; limits are the company's permit limits
// where set, otherwise WHO 2021 guideline values.
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Col, Empty, Input, InputNumber, Modal, Row, Space, Table, Tag, Typography, message } from 'antd';
import api from '../../services/api';

const { Text, Paragraph } = Typography;
const STATE = { live: ['green', 'Live'], stale: ['orange', 'No reading in 5 min'], no_data: ['default', 'No readings yet'] };
const ago = (s) => (s == null ? '-' : s < 90 ? `${s} s ago` : s < 5400 ? `${Math.round(s / 60)} min ago` : `${Math.round(s / 3600)} h ago`);

export default function LiveSensors() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [keyInfo, setKeyInfo] = useState(null);
  const [limits, setLimits] = useState(null);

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

  if (err) return <Alert type="warning" showIcon message={err} />;
  if (!d) return null;
  const origin = (api.defaults?.baseURL || '').replace(/\/$/, '');
  return (
    <div data-testid="live-sensors">
      <Paragraph type="secondary">Readings refresh every 15 seconds. {d.note}</Paragraph>
      {!d.sensors.length && <Empty description="No air-quality sensors yet. Add one under Air quality, then connect it here with a device key." />}
      <Row gutter={[12, 12]}>
        {d.sensors.map((s) => (
          <Col xs={24} md={12} xl={8} key={s.id}>
            <Card size="small" title={<Space>{s.name}<Tag color={STATE[s.state][0]}>{STATE[s.state][1]}</Tag></Space>}
              extra={<Space size={4}><Button size="small" onClick={() => openLimits(s)}>Limits</Button><Button size="small" onClick={() => newKey(s)}>{s.connected ? 'New key' : 'Connect'}</Button></Space>}>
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
