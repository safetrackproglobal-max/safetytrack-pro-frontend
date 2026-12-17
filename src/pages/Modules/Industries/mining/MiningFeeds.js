// Device feeds for mining monitoring: any gas monitor, prism system, slope radar, piezometer or dust / heat sensor can send
// readings (push with a device key), a CSV export can be uploaded (columns found, preview first), or an https link can be
// fetched every few minutes. Readings go to the monitoring points by their sensor id. Staff only.
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Col, Empty, Form, Input, List, Modal, Row, Space, Switch, Tag, Typography, Upload, message } from 'antd';
import { ApiOutlined, CopyOutlined, KeyOutlined, LinkOutlined, PlusOutlined, UploadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api, { apiDelete, apiGet, apiPost, apiPut } from '../../../../services/api';

const { Text, Paragraph } = Typography;
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';
const dt = (x) => (x ? dayjs(x).format('D MMM HH:mm') : 'never');
const pushUrl = () => `${String(api.defaults.baseURL || '').replace(/\/$/, '')}/mining/feeds/push`;

export default function MiningFeeds({ onData }) {
  const [d, setD] = useState(null);
  const [denied, setDenied] = useState(false);
  const [adding, setAdding] = useState(false);
  const [newKey, setNewKey] = useState(null);
  const [linkFor, setLinkFor] = useState(null);
  const [preview, setPreview] = useState(null);
  const [file, setFile] = useState(null);
  const [form] = Form.useForm(); const [lf] = Form.useForm();
  const load = useCallback(() => apiGet('/mining/feeds').then(setD).catch((e) => { if ((e?.status || e?.response?.status) === 403) setDenied(true); else message.error(err(e)); }), []);
  useEffect(() => { load(); }, [load]);
  if (denied) return null;
  if (!d) return null;
  const add = async () => {
    const v = await form.validateFields().catch(() => null); if (!v) return;
    try { const r = await apiPost('/mining/feeds', v); setAdding(false); form.resetFields(); setNewKey({ name: r.data.name, key: r.data.key }); load(); } catch (e) { message.error(err(e)); }
  };
  const rotate = (x) => Modal.confirm({ title: `New key for ${x.name}?`, content: 'The old key stops working at once: update the device straight after.', okText: 'New key',
    onOk: () => apiPut(`/mining/feeds/${x.id}`, { new_key: true }).then((r) => { setNewKey({ name: x.name, key: r.data.key }); load(); }).catch((e) => message.error(err(e))) });
  const send = async (dry) => {
    if (!file) return;
    const fd = new FormData(); fd.append('file', file); if (dry) fd.append('dry_run', '1');
    try {
      const r = (await api.post('/mining/feeds/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
      if (dry) setPreview(r);
      else { message.success(`${r.stored} reading(s) saved${r.skipped ? `, ${r.skipped} skipped` : ''}`); setPreview(null); setFile(null); load(); onData && onData(); }
    } catch (e) { message.error(err(e)); }
  };
  const copy = (t) => { try { navigator.clipboard.writeText(t); message.success('Copied'); } catch (e) { /* ignore */ } };
  return (
    <Card style={{ borderRadius: 16, marginTop: 12 }} title={<span><ApiOutlined /> Device feeds</span>}
      extra={<Space>
        <Upload accept=".csv,.txt" maxCount={1} showUploadList={false} beforeUpload={(f) => { setFile(f); setPreview(null); return false; }}>
          <Button icon={<UploadOutlined />}>Upload a CSV export</Button>
        </Upload>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setAdding(true)}>Add a device</Button>
      </Space>}>
      <Paragraph type="secondary">
        Any instrument works: gas monitors, survey prisms, slope radar, piezometers, extensometers, dust and heat sensors. Give each monitoring point the
        sensor id the device uses; readings are matched to it and go through the same triggers and alerts. Unknown ids are listed below, never created.
        Limits: {d.limits.rows_per_request} readings per request, {d.limits.per_day.toLocaleString()} a day per company ({d.used_today.toLocaleString()} used today),
        readings from the last {d.limits.max_age_days} days.
      </Paragraph>
      {file && (
        <Alert type="info" showIcon style={{ marginBottom: 12 }} message={<span>File: <b>{file.name}</b></span>}
          description={<Space direction="vertical" style={{ width: '100%' }}>
            {!preview ? <Button onClick={() => send(true)}>Check the file first</Button> : (
              <div>
                <div>{preview.readings} reading(s) found{preview.bad_rows ? `, ${preview.bad_rows} line(s) not readable` : ''}: <b>{preview.would_store}</b> would be saved, {preview.skipped} skipped.</div>
                {preview.columns?.header && <div style={{ fontSize: 12 }}>Columns used: sensor = <b>{preview.columns.header[preview.columns.columns.point]}</b>,
                  time = <b>{preview.columns.header[preview.columns.columns.at]}</b>, value = <b>{preview.columns.header[preview.columns.columns.value]}</b></div>}
                {Object.keys(preview.points || {}).length > 0 && <div style={{ fontSize: 12 }}>Points: {Object.entries(preview.points).map(([k, v]) => `${k} (${v})`).join(', ')}</div>}
                {Object.keys(preview.unmatched || {}).length > 0 && <div style={{ fontSize: 12, color: '#ad6800' }}>Not matched to a point: {Object.keys(preview.unmatched).join(', ')}</div>}
                <Space style={{ marginTop: 6 }}><Button type="primary" disabled={!preview.would_store} onClick={() => send(false)}>Save {preview.would_store} reading(s)</Button>
                  <Button onClick={() => { setFile(null); setPreview(null); }}>Cancel</Button></Space>
              </div>
            )}
          </Space>} />
      )}
      {(d.data || []).length === 0 ? <Empty description="No devices yet. Add one to get its key, or upload a CSV export." /> : (
        <Row gutter={[12, 12]}>
          {d.data.map((x) => (
            <Col xs={24} lg={12} key={x.id}>
              <Card size="small" style={{ borderRadius: 12 }}
                title={<Space wrap>{x.name}{x.vendor && <Text type="secondary" style={{ fontSize: 12 }}>{x.vendor}</Text>}{!x.active && <Tag>Off</Tag>}{x.last_error && <Tag color="red">Error</Tag>}</Space>}
                extra={<Switch size="small" checked={x.active} onChange={(v) => apiPut(`/mining/feeds/${x.id}`, { active: v }).then(load)} aria-label={`Feed on for ${x.name}`} />}>
                <div style={{ fontSize: 12 }}>Last reading in: {dt(x.last_seen)} · key ending <code>{x.key_hint}</code>{x.url ? <> · link <LinkOutlined /></> : null}</div>
                {x.last_error && <Alert type="error" showIcon style={{ margin: '6px 0', padding: '2px 8px' }} message={x.last_error} />}
                {x.unmatched.length > 0 && (
                  <div style={{ margin: '6px 0' }}><Text type="warning" style={{ fontSize: 12 }}>Sensor ids with no point: </Text>{x.unmatched.map((u) => <Tag key={u}>{u}</Tag>)}
                    <Button size="small" type="link" onClick={() => apiPut(`/mining/feeds/${x.id}`, { clear_unmatched: true }).then(load)}>Clear</Button></div>
                )}
                <List size="small" dataSource={x.log.slice(0, 4)} locale={{ emptyText: 'Nothing received yet' }} renderItem={(l) => (
                  <List.Item style={{ padding: '2px 0', fontSize: 12 }}>{dt(l.at)} · {l.source}: {l.ok} saved{l.skipped ? `, ${l.skipped} skipped` : ''}{l.message ? ` · ${l.message}` : ''}</List.Item>)} />
                <Space wrap style={{ marginTop: 6 }}>
                  <Button size="small" icon={<KeyOutlined />} onClick={() => rotate(x)}>New key</Button>
                  <Button size="small" icon={<LinkOutlined />} onClick={() => { lf.setFieldsValue({ url: x.url || '' }); setLinkFor(x); }}>{x.url ? 'Change link' : 'Fetch from a link'}</Button>
                  <Button size="small" danger type="text" onClick={() => Modal.confirm({ title: `Remove ${x.name}?`, content: 'Its readings stay on the points.', okType: 'danger',
                    onOk: () => apiDelete(`/mining/feeds/${x.id}`).then(load) })}>Remove</Button>
                </Space>
              </Card>
            </Col>
          ))}
        </Row>
      )}
      <Modal open={adding} title="Add a device" onCancel={() => setAdding(false)} onOk={add} okText="Create and show the key">
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="Name" rules={[{ required: true }]}><Input maxLength={120} placeholder="Gas monitor, level 4 decline" /></Form.Item>
          <Form.Item name="vendor" label="Make / software (optional)"><Input maxLength={120} /></Form.Item>
        </Form>
      </Modal>
      <Modal open={!!newKey} title={newKey && `Key for ${newKey.name}`} onCancel={() => setNewKey(null)} footer={<Button type="primary" onClick={() => setNewKey(null)}>I have saved it</Button>} width={720}>
        <Alert type="warning" showIcon style={{ marginBottom: 8 }} message="Copy the key now: it is shown only once. Keep it in the device or its software, never in an e-mail." />
        <Space.Compact style={{ width: '100%', marginBottom: 12 }}><Input readOnly value={newKey?.key} /><Button icon={<CopyOutlined />} onClick={() => copy(newKey.key)}>Copy</Button></Space.Compact>
        <Text strong>How the device sends readings</Text>
        <Paragraph style={{ fontSize: 12, marginBottom: 4 }}>POST to <code>{pushUrl()}</code> with the header <code>X-Device-Key</code>. JSON:</Paragraph>
        <pre style={{ fontSize: 12, background: '#f5f5f5', padding: 8, borderRadius: 6, whiteSpace: 'pre-wrap' }}>{`{"readings": [
  {"point": "MX-0012", "at": "2026-12-26T06:00:00Z", "value": 12},
  {"point": "PR-07", "at": "2026-12-26T06:00:00Z", "value": 3.4}
]}`}</pre>
        <Paragraph style={{ fontSize: 12, marginBottom: 4 }}>Or plain CSV (Content-Type: text/csv): <code>point,time,value</code> one reading per line. Times in UTC; unix time works too.</Paragraph>
        <pre style={{ fontSize: 12, background: '#f5f5f5', padding: 8, borderRadius: 6, whiteSpace: 'pre-wrap' }}>{`curl -X POST ${pushUrl()} -H "X-Device-Key: <key>" -H "Content-Type: text/csv" --data-binary @readings.csv`}</pre>
      </Modal>
      <Modal open={!!linkFor} title={linkFor && `Fetch readings for ${linkFor.name}`} onCancel={() => setLinkFor(null)}
        onOk={() => lf.validateFields().then((v) => apiPut(`/mining/feeds/${linkFor.id}`, { url: v.url || '' })).then(() => { message.success('Saved'); setLinkFor(null); load(); }).catch((e) => e?.errorFields || message.error(err(e)))}>
        <Paragraph type="secondary">An https address of a CSV or JSON file the instrument software publishes. It is fetched every 5 minutes (up to 512 KB). Private and internal addresses are refused.</Paragraph>
        <Form form={lf} layout="vertical"><Form.Item name="url" label="https link" rules={[{ pattern: /^$|^https:\/\//, message: 'Starts with https://' }]}><Input maxLength={500} placeholder="https://..." /></Form.Item></Form>
      </Modal>
    </Card>
  );
}
