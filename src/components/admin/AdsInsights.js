// Command Center > Visitors & sign-ups: which ad brings sign-ups, and the demo requests people sent.
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Col, Input, InputNumber, List, Popconfirm, Row, Segmented, Select, Skeleton, Space, Statistic, Table, Tag, Typography, message } from 'antd';
import api, { apiGet } from '../../services/api';

const { Text, Paragraph } = Typography;
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';
const VIEWS = [['campaigns', 'Campaign'], ['groups', 'Ad group'], ['keywords', 'Keyword'], ['countries', 'Country'], ['devices', 'Device'], ['landing', 'Page']];

export const AdsTab = ({ days }) => {
  const [d, setD] = useState(null);
  const [view, setView] = useState('campaigns');
  const [cost, setCost] = useState({});
  useEffect(() => { setD(null); apiGet(`/admin/insights/ads?days=${days}`).then((r) => setD(r.data)).catch((x) => setD({ error: err(x) })); }, [days]);
  if (!d) return <Skeleton active />;
  if (d.error) return <Alert type="error" showIcon message={d.error} />;
  const t = d.totals;
  const num = (title, key) => ({ title, dataIndex: key, align: 'right', sorter: (a, b) => a[key] - b[key], width: 100 });
  const columns = [{ title: VIEWS.find(([k]) => k === view)[1], dataIndex: 'key', width: 260, render: (v) => <span style={{ overflowWrap: 'anywhere' }}>{v}</span> },
    num('Visitors', 'visitors'), num('Pressed button', 'clicked'), num('Opened sign-up', 'signup_view'), num('Submitted', 'signup_submit'), num('Accounts', 'accounts'), num('E-mail confirmed', 'confirmed'), num('Demo requests', 'demos')];
  if (view === 'campaigns') {
    columns.push({ title: 'You spent', width: 120, render: (_, r) => <InputNumber min={0} size="small" aria-label={`Amount spent on ${r.key}`} value={cost[r.key]} onChange={(v) => setCost((c) => ({ ...c, [r.key]: v }))} style={{ width: 95 }} /> },
      { title: 'Cost per account or demo', width: 130, align: 'right', render: (_, r) => { const n = r.accounts + r.demos; return cost[r.key] && n ? (cost[r.key] / n).toFixed(2) : '—'; } });
  }
  return (
    <>
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        {[['Visitors from ads and tagged links', t.visitors], ['Opened sign-up', t.signup_view], ['Accounts created', t.accounts], ['Demo requests', t.demos]].map(([a, b]) => (
          <Col xs={12} md={6} key={a}><Card size="small"><Statistic title={a} value={b} /></Card></Col>))}
      </Row>
      <div style={{ overflowX: 'auto', marginBottom: 12 }}><Segmented value={view} onChange={setView} options={VIEWS.map(([value, label]) => ({ value, label }))} /></div>
      <Table size="small" rowKey="key" dataSource={d[view]} columns={columns} pagination={{ pageSize: 20, hideOnSinglePage: true }} scroll={{ x: 980 }}
        locale={{ emptyText: 'No visits from an ad or tagged link in this period' }} />
      <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>{d.note}{view === 'campaigns' ? ' The amounts you type are used only on this screen and are not saved.' : ''}</Paragraph>
    </>
  );
};

const COLORS = { new: 'red', contacted: 'blue', closed: 'default' };
export const DemoRequestsTab = () => {
  const [d, setD] = useState(null);
  const [notes, setNotes] = useState({});
  const load = useCallback(() => apiGet('/admin/insights/demo-requests').then((r) => setD(r.data)).catch((x) => setD({ error: err(x) })), []);
  useEffect(() => { load(); }, [load]);
  if (!d) return <Skeleton active />;
  if (d.error) return <Alert type="error" showIcon message={d.error} />;
  const change = async (id, body) => { try { await api.put(`/admin/insights/demo-requests/${id}`, body); message.success('Saved'); load(); } catch (e) { message.error(err(e)); } };
  const remove = async (id) => { try { await api.delete(`/admin/insights/demo-requests/${id}`); load(); } catch (e) { message.error(err(e)); } };
  return (
    <>
      <Paragraph>{d.new ? <Text strong>{d.new} waiting for an answer</Text> : 'No request is waiting for an answer.'}</Paragraph>
      <List dataSource={d.items} locale={{ emptyText: 'No demo requests yet' }} pagination={{ pageSize: 20, hideOnSinglePage: true }} renderItem={(r) => (
        <List.Item key={r.id}>
          <div style={{ width: '100%', minWidth: 0 }}>
            <Space wrap><Text strong>{r.name}</Text><Tag color={COLORS[r.status]}>{r.status}</Tag><Tag>{r.topic}</Tag><Text type="secondary">{new Date(r.at).toLocaleString()}</Text>
              {!r.mailed && <Tag color="orange">e-mail to you failed</Tag>}</Space>
            <div style={{ overflowWrap: 'anywhere' }}><a href={`mailto:${r.email}`}>{r.email}</a>{[r.phone, r.company, r.industry].filter(Boolean).map((x) => ` · ${x}`)}</div>
            {r.utm_campaign && <div><Text type="secondary">Ad: {r.utm_campaign}{r.utm_term ? `, keyword "${r.utm_term}"` : ''}</Text></div>}
            {r.message && <div style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', margin: '6px 0' }}>{r.message}</div>}
            <Space wrap style={{ marginTop: 6 }}>
              <Select size="small" value={r.status} style={{ width: 120 }} aria-label="Status" onChange={(status) => change(r.id, { status })} options={['new', 'contacted', 'closed'].map((value) => ({ value, label: value }))} />
              <Input size="small" placeholder="Note" aria-label="Note" style={{ width: 220 }} value={notes[r.id] ?? r.note ?? ''} onChange={(e) => { const { value } = e.target; setNotes((n) => ({ ...n, [r.id]: value })); }} />
              <Button size="small" onClick={() => change(r.id, { note: notes[r.id] ?? r.note ?? '' })}>Save note</Button>
              <Popconfirm title="Delete this request?" onConfirm={() => remove(r.id)}><Button size="small" danger>Delete</Button></Popconfirm>
            </Space>
          </div>
        </List.Item>)} />
    </>
  );
};
