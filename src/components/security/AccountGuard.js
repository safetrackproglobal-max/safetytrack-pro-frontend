// Accounts under attack: per-account sign-in pauses that work whatever IP / VPN is used.
// Data: GET /api/admin/security/accounts, POST /api/admin/security/accounts/:id/unlock
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Empty, Popconfirm, Select, Space, Switch, Table, Tag, Tooltip, Typography, message } from 'antd';
import { LockOutlined, UnlockOutlined, AimOutlined } from '@ant-design/icons';
import { apiGet, apiPost, apiPut } from '../../services/api';
import IpGeo, { IP_DATA_CREDIT } from './IpGeo';

const { Text, Paragraph } = Typography;
const when = (iso) => (iso ? new Date(iso).toLocaleString() : '—');
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';
const RESULT = { wrong_password: { color: 'red', text: 'wrong password' }, refused_locked: { color: 'volcano', text: 'refused (paused)' }, ok: { color: 'green', text: 'signed in' } };

export default function AccountGuard({ onTrace }) {
  const [days, setDays] = useState(7);
  const [d, setD] = useState(null);
  const load = useCallback(() => apiGet(`/admin/security/accounts?days=${days}`).then((r) => setD(r.data)).catch((x) => setD({ error: err(x) })), [days]);
  useEffect(() => { load(); }, [load]);
  const [cfg, setCfg] = useState(null);
  useEffect(() => { apiGet('/admin/security/settings').then((r) => setCfg(r.data)).catch(() => setCfg(null)); }, []);
  const setRequire = (v) => apiPut('/admin/security/settings', { require_admin_mfa: v })
    .then((r) => { setCfg(r.data); message.success(v ? 'Two-step sign-in is now required for admins' : 'Requirement switched off'); }).catch((x) => message.error(err(x)));
  const unlock = (id) => apiPost(`/admin/security/accounts/${id}/unlock`).then((r) => { message.success(r.message || 'Unlocked'); load(); }).catch((x) => message.error(err(x)));
  const rows = d && !d.error ? d.accounts : [];
  return (
    <Card size="small" style={{ marginTop: 12 }}
      title={<Space><LockOutlined /> Accounts under attack {d && !d.error && d.locked_now > 0 && <Tag color="red">{d.locked_now} paused now</Tag>}</Space>}
      extra={<Select size="small" value={days} onChange={setDays} style={{ width: 130 }} options={[{ value: 1, label: 'Last 24 h' }, { value: 7, label: 'Last 7 days' }, { value: 30, label: 'Last 30 days' }]} />}>
      {d?.error && <Alert type="error" showIcon message={d.error} />}
      {cfg && (
        <Alert style={{ marginBottom: 10 }} type={cfg.require_admin_mfa ? 'success' : 'info'} showIcon
          message={<Space wrap><Switch checked={!!cfg.require_admin_mfa} onChange={setRequire} />
            <Text strong>Require two-step sign-in for admins</Text>
            <Text type="secondary">{cfg.admins_without_mfa} of {cfg.admins} admin(s) have no authenticator app</Text></Space>}
          description={cfg.require_admin_mfa ? 'Admins without an authenticator app get an e-mailed code at every sign-in.'
            : 'When on, admins without an authenticator app need an e-mailed code at every sign-in (on any network) until they set one up.'} />)}
      {d?.rules && <Paragraph type="secondary" style={{ fontSize: 12, marginBottom: 8 }}>{d.rules}</Paragraph>}
      <Table size="small" rowKey="id" dataSource={rows} pagination={{ pageSize: 10, hideOnSinglePage: true }} scroll={{ x: 760 }}
        locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No wrong-password runs in this period" /> }}
        expandable={{
          expandedRowRender: (r) => (
            <Table size="small" rowKey={(x, i) => `${x.at}-${i}`} dataSource={r.recent} pagination={false}
              columns={[{ title: 'When', dataIndex: 'at', render: when, width: 170 },
                { title: 'Result', dataIndex: 'result', width: 140, render: (v) => <Tag color={RESULT[v]?.color}>{RESULT[v]?.text || v}</Tag> },
                { title: 'From', render: (_, x) => <IpGeo ip={x.ip} geo={x.geo} /> }]} />),
        }}
        columns={[
          { title: 'Account', render: (_, r) => (
            <Space direction="vertical" size={0}>
              <Text strong>{r.name || r.account}</Text>
              <Text type="secondary" style={{ fontSize: 12 }}>{r.name ? r.account : (r.real_account ? '' : 'not a registered address')}</Text>
            </Space>) },
          { title: 'Status', width: 150, render: (_, r) => (r.locked
            ? <Tooltip title={`Until ${when(r.locked_until)}`}><Tag color="red">paused</Tag></Tooltip>
            : <Tag color="green">open</Tag>) },
          { title: 'Wrong passwords', dataIndex: 'attempts', width: 120 },
          { title: 'IPs', dataIndex: 'ips', width: 60 },
          { title: 'Countries', render: (_, r) => <Text style={{ fontSize: 12 }}>{r.countries.join(', ') || '—'}</Text> },
          { title: 'Via VPN / hosting', dataIndex: 'hosting', width: 120, render: (v) => (v ? <Tag color="orange">{v}</Tag> : '0') },
          { title: 'Pauses', dataIndex: 'lock_count', width: 70 },
          { title: '', width: 190, render: (_, r) => (
            <Space>
              {r.locked && <Popconfirm title="Let this account sign in again now?" onConfirm={() => unlock(r.id)}><Button size="small" icon={<UnlockOutlined />}>Unlock</Button></Popconfirm>}
              {r.real_account && onTrace && <Button size="small" icon={<AimOutlined />} onClick={() => onTrace(r.account)}>Trace</Button>}
            </Space>) },
        ]} />
      <Text type="secondary" style={{ fontSize: 11 }}>{IP_DATA_CREDIT}{d && d.ip_data_age_days != null ? ` · data ${d.ip_data_age_days} day(s) old` : ''}</Text>
    </Card>
  );
}
