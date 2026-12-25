// Settings > Audit trail (company administrators): who changed what and when, refused actions and exports.
// Append-only and hash-chained on the server; "Check the chain" proves nothing was changed or removed.
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, DatePicker, Input, Select, Space, Switch, Table, Tag, Tooltip, Typography, message } from 'antd';
import { DownloadOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import api from '../../services/api';

const { Text, Paragraph } = Typography;
const SRC = { web: 'App', admin: 'Admin', scim: 'Directory (SCIM)', api: 'API', system: 'System' };

export default function AuditTrail() {
  const [f, setF] = useState({ user_id: undefined, area: undefined, q: '', failed: false, from: null, to: null });
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ data: [], total: 0, areas: [], people: [] });
  const [loading, setLoading] = useState(false);
  const [chain, setChain] = useState(null);
  const params = useCallback((p) => {
    const o = { page: p, size: 50 };
    if (f.user_id) o.user_id = f.user_id;
    if (f.area) o.area = f.area;
    if (f.q.trim()) o.q = f.q.trim();
    if (f.failed) o.failed = 1;
    if (f.from) o.from = f.from.format('YYYY-MM-DD');
    if (f.to) o.to = f.to.format('YYYY-MM-DD');
    return o;
  }, [f]);
  const load = useCallback(async (p = 1) => {
    setLoading(true);
    try { const r = await api.get('/enterprise/audit', { params: params(p) }); setData(r.data); setPage(p); }
    catch (e) { message.error((e.response && e.response.data && e.response.data.error) || 'Could not load the audit trail.'); }
    setLoading(false);
  }, [params]);
  useEffect(() => { load(1); }, [load]);
  const exportCsv = async () => {
    try {
      const r = await api.get('/enterprise/audit/export.csv', { params: params(1), responseType: 'blob' });
      const url = URL.createObjectURL(r.data);
      const a = document.createElement('a'); a.href = url; a.download = `audit-trail-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch (e) { message.error('Could not export.'); }
  };
  const verify = async () => {
    try { const r = await api.get('/enterprise/audit/verify'); setChain(r.data); } catch (e) { message.error('Could not check the chain.'); }
  };
  return (
    <Card title="Audit trail">
      <Paragraph type="secondary">Every change made in SafeTrack by your people: who, when, what and from where, including refused actions and data exports. Entries cannot be edited or deleted, and each one is chained to the one before, so any change outside the app shows up. What people typed is not stored here.</Paragraph>
      <Space wrap style={{ marginBottom: 12 }}>
        <Select allowClear showSearch optionFilterProp="label" placeholder="Person" style={{ width: 220 }} value={f.user_id} onChange={(v) => setF({ ...f, user_id: v })} aria-label="Person"
          options={data.people.map((p) => ({ value: p.id, label: `${p.name || ''} ${p.email ? `(${p.email})` : ''}`.trim() }))} />
        <Select allowClear placeholder="Area" style={{ width: 170 }} value={f.area} onChange={(v) => setF({ ...f, area: v })} options={data.areas.map((a) => ({ value: a, label: a }))} aria-label="Area" />
        <DatePicker placeholder="From" value={f.from} onChange={(v) => setF({ ...f, from: v })} />
        <DatePicker placeholder="To" value={f.to} onChange={(v) => setF({ ...f, to: v })} />
        <Input.Search placeholder="Search action, person, item" allowClear style={{ width: 240 }} onSearch={(v) => setF({ ...f, q: v })} aria-label="Search the audit trail" />
        <Space size={4}><Switch size="small" checked={f.failed} onChange={(v) => setF({ ...f, failed: v })} aria-label="Refused only" /><Text>Refused only</Text></Space>
        <Button icon={<DownloadOutlined />} onClick={exportCsv}>Export CSV</Button>
        <Button icon={<SafetyCertificateOutlined />} onClick={verify}>Check the chain</Button>
      </Space>
      {chain && <Alert style={{ marginBottom: 12 }} type={chain.ok ? 'success' : 'error'} showIcon message={chain.message} closable onClose={() => setChain(null)} />}
      <Table size="small" rowKey="id" loading={loading} dataSource={data.data}
        pagination={{ current: page, pageSize: 50, total: data.total, showSizeChanger: false, onChange: (p) => load(p), showTotal: (t) => `${t} entries` }}
        columns={[
          { title: 'When', key: 'at', width: 170, render: (_, e) => new Date(e.at).toLocaleString() },
          { title: 'Person', key: 'p', render: (_, e) => (e.actor ? <span>{e.actor}<br /><Text type="secondary" style={{ fontSize: 12 }}>{e.email}</Text></span> : <Text type="secondary">{SRC[e.source] || e.source}</Text>) },
          { title: 'What', key: 'a', render: (_, e) => <span>{e.status === 403 ? <Tag color="red">refused</Tag> : null}{e.status === 403 ? String(e.action || '').replace(/^Refused: /, '') : e.action}{e.item ? <Text type="secondary"> {e.item}</Text> : null}</span> },
          { title: 'Area', dataIndex: 'area', width: 130 },
          { title: 'Via', key: 's', width: 110, render: (_, e) => <Tag>{SRC[e.source] || e.source}</Tag> },
          { title: 'From', key: 'ip', width: 150, render: (_, e) => <Tooltip title={e.device}><Text type="secondary">{e.ip || '-'}</Text></Tooltip> }]} />
    </Card>
  );
}
