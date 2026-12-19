// Settings > Security: the devices this account used and its recent sign-in attempts (own data only).
// Data: GET /api/account/sign-ins?device=<this browser's id>, DELETE /api/account/devices/:id
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, List, Popconfirm, Skeleton, Space, Table, Tag, Tooltip, Typography, message } from 'antd';
import { DesktopOutlined, MobileOutlined, SafetyOutlined, DeleteOutlined } from '@ant-design/icons';
import { apiGet, apiDelete } from '../../services/api';
import { getDeviceId } from '../../utils/deviceId';
import { flag } from '../security/IpGeo';

const { Text, Paragraph } = Typography;
const when = (iso) => (iso ? new Date(iso).toLocaleString() : '—');
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';
const isPhone = (l) => /iPhone|iPad|Android/.test(l || '');

export default function MySignIns() {
  const [d, setD] = useState(null);
  const load = useCallback(() => apiGet(`/account/sign-ins?device=${encodeURIComponent(getDeviceId() || '')}`)
    .then((r) => setD(r.data)).catch((x) => setD({ error: err(x) })), []);
  useEffect(() => { load(); }, [load]);
  const forget = (id) => apiDelete(`/account/devices/${id}`).then((r) => { message.success(r.message || 'Removed'); load(); }).catch((x) => message.error(err(x)));
  if (!d) return <Card title="Devices and recent sign-ins"><Skeleton active paragraph={{ rows: 3 }} /></Card>;
  if (d.error) return <Card title="Devices and recent sign-ins"><Alert type="error" showIcon message={d.error} /></Card>;
  return (
    <Card title={<Space><DesktopOutlined /> Devices and recent sign-ins</Space>}>
      {d.paused_until && <Alert style={{ marginBottom: 12 }} type="error" showIcon message={`Sign-in to your account is paused until ${when(d.paused_until)} after several wrong passwords.`}
        description="You can still sign in from a network you have used before. If these attempts were not you, change your password now." />}
      {!d.paused_until && d.failed_7d > 0 && <Alert style={{ marginBottom: 12 }} type="warning" showIcon message={`${d.failed_7d} failed sign-in attempt(s) in the last 7 days.`}
        description="If that was not you, change your password and turn on two-factor authentication." />}
      {d.is_admin && !d.mfa_enabled && <Alert style={{ marginBottom: 12 }} type="info" showIcon icon={<SafetyOutlined />}
        message={d.admin_mfa_required ? 'Administrators need a second step: you get an e-mailed code at every sign-in until you set up an authenticator app above.'
          : 'As an administrator, please turn on two-factor authentication above.'} />}
      <Text strong>Devices</Text>
      <List size="small" dataSource={d.devices} locale={{ emptyText: 'Devices appear here after you sign in.' }}
        renderItem={(x) => (
          <List.Item actions={x.current ? [<Tag key="c" color="blue">This device</Tag>] : [
            <Popconfirm key="f" title="Remove this device? A new sign-in from it will be reported to you." onConfirm={() => forget(x.id)}>
              <Tooltip title="Remove"><Button size="small" type="text" icon={<DeleteOutlined />} /></Tooltip></Popconfirm>]}>
            <List.Item.Meta avatar={isPhone(x.label) ? <MobileOutlined /> : <DesktopOutlined />} title={x.label}
              description={`${x.country || 'Unknown country'} · last used ${when(x.last_seen)} · ${x.sign_ins} sign-in(s) since ${when(x.first_seen)}`} />
          </List.Item>)} />
      <Paragraph type="secondary" style={{ fontSize: 12 }}>We e-mail you when your account is used from a new device or from a place too far from your last sign-in.</Paragraph>
      <Text strong>Recent sign-in attempts (30 days)</Text>
      <Table size="small" rowKey={(r, i) => `${r.at}-${i}`} dataSource={d.attempts} pagination={{ pageSize: 8, hideOnSinglePage: true }} scroll={{ x: 560 }}
        locale={{ emptyText: 'No sign-ins recorded yet' }}
        columns={[{ title: 'When', dataIndex: 'at', render: when, width: 170 },
          { title: 'Result', render: (_, r) => <Tag color={r.ok ? 'green' : 'red'}>{r.what}</Tag> },
          { title: 'Where', render: (_, r) => <Space size={4}>{r.country ? `${flag(r.cc)} ${r.country}` : 'Unknown'}{r.vpn && <Tag color="orange">VPN / hosting</Tag>}</Space> },
          { title: 'Device', dataIndex: 'device' }]} />
    </Card>
  );
}
