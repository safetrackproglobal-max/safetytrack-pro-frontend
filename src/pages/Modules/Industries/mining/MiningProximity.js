// Mining proximity / collision: vehicle-person and vehicle-vehicle events from the proximity / collision-avoidance system
// (push with a device key, CSV upload with preview) or logged by supervisors; company distance rules; review with action.
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Col, Empty, Form, Input, InputNumber, Modal, Row, Segmented, Select, Space, Statistic, Table, Tag, Typography, Upload, message } from 'antd';
import { PlusOutlined, SettingOutlined, UploadOutlined } from '@ant-design/icons';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import dayjs from 'dayjs';
import api, { apiGet, apiPost, apiPut } from '../../../../services/api';

const { Text, Paragraph } = Typography;
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';
const LV = { critical: ['red', 'Critical'], warning: ['orange', 'Warning'], info: ['default', 'Info'] };
const C = { critical: '#d1495b', warning: '#d98e04' };
const legend = (v) => <span style={{ color: '#434343' }}>{v}</span>;

export default function MiningProximity({ industry = 'mining' }) {
  const cn = industry === 'construction';
  const [d, setD] = useState(null);
  const [days, setDays] = useState(30);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const [review, setReview] = useState(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [rules, setRules] = useState([]);
  const [lf] = Form.useForm(); const [rf] = Form.useForm();
  const load = useCallback(() => apiGet('/mining/proximity', { params: { days } }).then((r) => { setD(r.data); setRules(r.data.rules); }).catch((e) => message.error(err(e))), [days]);
  useEffect(() => { load(); }, [load]);
  if (!d) return <Card style={{ borderRadius: 16 }} loading />;
  const t = d.totals; const can = d.can_manage;
  const upload = async (dry) => {
    const fd = new FormData(); fd.append('file', file); if (dry) fd.append('dry_run', '1');
    try {
      const r = (await api.post('/mining/proximity/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
      if (dry) setPreview(r); else { message.success(`${r.ok} event(s) saved`); setFile(null); setPreview(null); load(); }
    } catch (e) { message.error(err(e)); }
  };
  const saveRules = async () => {
    try { await apiPut('/mining/proximity/rules', { rules }); message.success('Distances saved'); setRulesOpen(false); load(); } catch (e) { message.error(err(e)); }
  };
  const tiles = [['Events', t.events], ['Critical', t.critical, t.critical > 0], ['With a person', t.person], ['Critical not reviewed', t.unreviewed_critical, t.unreviewed_critical > 0]];
  return (
    <Card style={{ borderRadius: 16 }}>
      <Space wrap style={{ width: '100%', justifyContent: 'space-between', marginBottom: 12 }}>
        <Text>{cn ? 'Plant and vehicles close to people: a leading cause of deaths in construction.' : 'Vehicles close to people or other vehicles: the leading cause of deaths in mining.'}</Text>
        <Space wrap>
          <Segmented value={days} onChange={setDays} options={[{ value: 7, label: '7 days' }, { value: 30, label: '30 days' }, { value: 90, label: '90 days' }]} />
          {can && <Upload accept=".csv,.txt" maxCount={1} showUploadList={false} beforeUpload={(f) => { setFile(f); setPreview(null); return false; }}>
            <Button icon={<UploadOutlined />}>Upload events (CSV)</Button></Upload>}
          {can && <Button icon={<SettingOutlined />} onClick={() => setRulesOpen(true)}>Distances</Button>}
          {can && <Button type="primary" icon={<PlusOutlined />} onClick={() => { lf.resetFields(); lf.setFieldsValue({ vehicle_class: cn ? 'dumper' : 'haul_truck', party: 'person' }); setLogOpen(true); }}>Log a near miss</Button>}
        </Space>
      </Space>
      {file && (
        <Alert type="info" showIcon style={{ marginBottom: 12 }} message={<span>File: <b>{file.name}</b></span>} description={!preview
          ? <Button onClick={() => upload(true)}>Check the file first</Button>
          : <div>
            <div>{preview.ok} event(s) to save ({preview.levels.critical} critical, {preview.levels.warning} warning){preview.skipped ? `, ${preview.skipped} skipped` : ''}{preview.bad ? `, ${preview.bad} not readable` : ''}.</div>
            <div style={{ fontSize: 12 }}>Columns used: {Object.entries(preview.columns.columns).map(([k, i]) => `${k} = ${preview.columns.header[i]}`).join(', ')}</div>
            <Space style={{ marginTop: 6 }}><Button type="primary" disabled={!preview.ok} onClick={() => upload(false)}>Save {preview.ok} event(s)</Button><Button onClick={() => { setFile(null); setPreview(null); }}>Cancel</Button></Space>
          </div>} />
      )}
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        {tiles.map(([l, v, bad]) => <Col key={l} xs={12} md={6}><Card size="small"><Statistic title={l} value={v} valueStyle={{ color: bad ? '#d1495b' : undefined }} /></Card></Col>)}
      </Row>
      {t.events === 0 ? <Empty description="No proximity events in this period. Connect the proximity system (Monitoring & sensors > Device feeds) or upload its event log." /> : (
        <Row gutter={[12, 12]}>
          <Col xs={24} lg={14}>
            <Card size="small" title="Events per day">
              <div style={{ height: 220 }}><ResponsiveContainer>
                <BarChart data={d.per_day.map((x) => ({ ...x, d: dayjs(x.day).format('D MMM') }))}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" /><XAxis dataKey="d" tick={{ fontSize: 11 }} /><YAxis allowDecimals={false} /><Tooltip /><Legend formatter={legend} />
                  <Bar isAnimationActive={false} dataKey="warning" stackId="a" name="Warning" fill={C.warning} />
                  <Bar isAnimationActive={false} dataKey="critical" stackId="a" name="Critical" fill={C.critical} radius={[4, 4, 0, 0]} />
                </BarChart></ResponsiveContainer></div>
            </Card>
          </Col>
          <Col xs={24} lg={10}>
            <Card size="small" title="By hour of the day (UTC)" extra={<Text type="secondary" style={{ fontSize: 12 }}>shift changes and night work</Text>}>
              <div style={{ height: 220 }}><ResponsiveContainer>
                <BarChart data={d.by_hour}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" /><XAxis dataKey="hour" tick={{ fontSize: 11 }} /><YAxis allowDecimals={false} /><Tooltip /><Legend formatter={legend} />
                  <Bar isAnimationActive={false} dataKey="warning" stackId="h" name="Warning" fill={C.warning} />
                  <Bar isAnimationActive={false} dataKey="critical" stackId="h" name="Critical" fill={C.critical} radius={[3, 3, 0, 0]} />
                </BarChart></ResponsiveContainer></div>
            </Card>
          </Col>
          <Col xs={24} md={12}>
            <Card size="small" title="Vehicles with the most events">
              <Table size="small" pagination={false} rowKey="vehicle" dataSource={d.vehicles}
                columns={[{ title: 'Vehicle', dataIndex: 'vehicle' }, { title: 'Events', dataIndex: 'events' }, { title: 'Critical', dataIndex: 'critical', render: (v) => (v ? <Tag color="red">{v}</Tag> : 0) }]} />
            </Card>
          </Col>
          <Col xs={24} md={12}>
            <Card size="small" title="Hot zones">
              <Table size="small" pagination={false} rowKey="zone" dataSource={d.zones} locale={{ emptyText: 'No zones in the events' }}
                columns={[{ title: 'Zone', dataIndex: 'zone' }, { title: 'Events', dataIndex: 'events' }]} />
            </Card>
          </Col>
        </Row>
      )}
      {d.events.length > 0 && (
        <Table size="small" rowKey="id" style={{ marginTop: 12 }} dataSource={d.events} pagination={{ pageSize: 10 }}
          columns={[
            { title: 'When', dataIndex: 'at', render: (x) => dayjs(x).format('D MMM HH:mm') },
            { title: 'Level', dataIndex: 'level', render: (l) => <Tag color={LV[l][0]}>{LV[l][1]}</Tag> },
            { title: 'Vehicle', key: 'v', render: (_, e) => <span>{e.vehicle} <Text type="secondary" style={{ fontSize: 12 }}>{e.class_label}</Text></span> },
            { title: 'With', key: 'w', render: (_, e) => `${e.party === 'person' ? 'Person' : 'Vehicle'}${e.other ? ` ${e.other}` : ''}` },
            { title: 'Distance', dataIndex: 'distance_m', render: (v) => (v != null ? `${v} m` : '-') },
            { title: 'Zone', dataIndex: 'zone', render: (v) => v || '-' },
            { title: 'Review', key: 'r', render: (_, e) => (e.reviewed ? <Tag color="green">Reviewed</Tag>
              : can ? <Button size="small" onClick={() => { rf.setFieldsValue({ action: e.action || '' }); setReview(e); }}>Review</Button> : <Tag>Open</Tag>) },
          ]} />
      )}
      <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>{d.note} Systems send events to <code>{`${String(api.defaults.baseURL || '').replace(/\/$/, '')}/mining/proximity/push`}</code> with
        a device key from Device feeds (JSON {'{"events": [{"at","vehicle","vehicle_class","other","party","distance","speed","zone","level"}]}'} or CSV with a header).</Paragraph>
      <Modal open={rulesOpen} title="Distances per vehicle class" onCancel={() => setRulesOpen(false)} onOk={saveRules} okText="Save" width={640}>
        <Paragraph type="secondary">Use your traffic management plan. Until you save your own, typical start values are used.</Paragraph>
        <Table size="small" pagination={false} rowKey="class" dataSource={rules} columns={[
          { title: 'Vehicle', dataIndex: 'label', render: (v, r) => <span>{v} {!r.own && <Tag>typical</Tag>}</span> },
          ...['warn_m', 'critical_m', 'speed_kmh'].map((k) => ({ title: { warn_m: 'Warning (m)', critical_m: 'Critical (m)', speed_kmh: 'Speed limit near people (km/h)' }[k], key: k,
            render: (_, r) => <InputNumber size="small" min={0} max={1000} value={r[k]} onChange={(v) => setRules((rs) => rs.map((x) => (x.class === r.class ? { ...x, [k]: v } : x)))} style={{ width: 90 }} /> })),
        ]} />
      </Modal>
      <Modal open={logOpen} title="Log a near miss" onCancel={() => setLogOpen(false)}
        onOk={() => lf.validateFields().then((v) => apiPost('/mining/proximity/events', { ...v, at: v.at || undefined })).then(() => { message.success('Logged'); setLogOpen(false); load(); }).catch((e) => e?.errorFields || message.error(err(e)))}>
        <Form form={lf} layout="vertical">
          <Row gutter={8}>
            <Col span={12}><Form.Item name="vehicle" label="Vehicle" rules={[{ required: true }]}><Input maxLength={80} placeholder="HT-12" /></Form.Item></Col>
            <Col span={12}><Form.Item name="vehicle_class" label="Type"><Select options={Object.entries(d.classes).map(([value, label]) => ({ value, label }))} /></Form.Item></Col>
            <Col span={12}><Form.Item name="party" label="Close to"><Select options={[{ value: 'person', label: 'A person' }, { value: 'vehicle', label: 'Another vehicle' }]} /></Form.Item></Col>
            <Col span={12}><Form.Item name="distance_m" label="Distance (m)"><InputNumber min={0} max={5000} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={12}><Form.Item name="other" label="Person tag / vehicle"><Input maxLength={80} /></Form.Item></Col>
            <Col span={12}><Form.Item name="zone" label="Zone"><Input maxLength={120} placeholder="Ramp 3" /></Form.Item></Col>
            <Col span={24}><Form.Item name="note" label="What happened"><Input.TextArea rows={2} maxLength={500} /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>
      <Modal open={!!review} title={review && `Review: ${review.vehicle} ${dayjs(review.at).format('D MMM HH:mm')}`} onCancel={() => setReview(null)} okText="Close the event"
        onOk={() => rf.validateFields().then((v) => apiPut(`/mining/proximity/events/${review.id}`, { action: v.action, reviewed: true })).then(() => { setReview(null); load(); }).catch((e) => e?.errorFields || message.error(err(e)))}>
        <Form form={rf} layout="vertical"><Form.Item name="action" label="What was done" rules={[{ required: review?.level === 'critical', message: 'Needed for a critical event' }]}>
          <Input.TextArea rows={3} maxLength={500} placeholder="e.g. Operator stood down and re-briefed; berm rebuilt at the ramp crossing" /></Form.Item></Form>
      </Modal>
    </Card>
  );
}
