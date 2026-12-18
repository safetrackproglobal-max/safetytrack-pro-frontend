// Security findings with advice + trace any IP / e-mail / user id. Data: /api/admin/security/findings, /trace, /revoke-sessions.
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Col, Empty, Input, List, Popconfirm, Row, Select, Space, Statistic, Table, Tabs, Tag, Typography, message } from 'antd';
import { AimOutlined, SearchOutlined, StopOutlined, LogoutOutlined } from '@ant-design/icons';
import { apiGet, apiPost } from '../../services/api';
import IpGeo, { GeoTag, IP_DATA_CREDIT } from './IpGeo';
import AccountGuard from './AccountGuard';

const { Text, Paragraph } = Typography;
const SEV = { critical: 'red', high: 'volcano', medium: 'orange', low: 'default' };
const when = (iso) => (iso ? new Date(iso).toLocaleString() : '—');
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';
const DUR = [{ value: '24h', label: '24 hours' }, { value: '7d', label: '7 days' }, { value: '30d', label: '30 days' }, { value: 'permanent', label: 'Permanent' }];

const BlockBtn = ({ ip, onDone, size = 'small' }) => {
  const [dur, setDur] = useState('7d');
  return (
    <Popconfirm title={<Space direction="vertical"><span>Block {ip}?</span><Select size="small" value={dur} onChange={setDur} options={DUR} style={{ width: 140 }} /></Space>}
      onConfirm={() => apiPost('/admin/security/block-ip', { ip, action: 'block', duration: dur, reason: 'From security findings' })
        .then((r) => { message.success(r.message || 'Blocked'); onDone && onDone(); }).catch((x) => message.error(err(x)))}>
      <Button size={size} danger icon={<StopOutlined />}>Block IP</Button>
    </Popconfirm>
  );
};

export default function SecurityTrace({ onChange }) {
  const [hours, setHours] = useState(24);
  const [f, setF] = useState(null);
  const [q, setQ] = useState('');
  const [t, setT] = useState(null);
  const [busy, setBusy] = useState(false);
  const loadF = useCallback(() => apiGet(`/admin/security/findings?hours=${hours}`).then((r) => setF(r.data)).catch((x) => setF({ error: err(x) })), [hours]);
  useEffect(() => { loadF(); }, [loadF]);
  const trace = async (query) => {
    const v = (query ?? q).trim();
    if (!v) return;
    setQ(v); setBusy(true);
    try { const r = await apiGet(`/admin/security/trace?q=${encodeURIComponent(v)}`); setT(r.data); } catch (x) { message.error(err(x)); } finally { setBusy(false); }
  };
  const revoke = (uid) => apiPost(`/admin/security/revoke-sessions/${uid}`).then((r) => { message.success(r.message || 'Signed out everywhere'); loadF(); }).catch((x) => message.error(err(x)));
  const after = () => { loadF(); if (onChange) onChange(); if (t) trace(t.query); };
  const act = (a) => {
    if (!a) return null;
    if (a.type === 'block_ip') return <BlockBtn ip={a.ip} onDone={after} />;
    if (a.type === 'revoke' && a.user_id) return <Popconfirm title="Sign this account out on every device?" onConfirm={() => revoke(a.user_id)}><Button size="small" icon={<LogoutOutlined />}>Sign out everywhere</Button></Popconfirm>;
    if (a.type === 'trace') return <Button size="small" icon={<AimOutlined />} onClick={() => trace(a.q)}>Trace</Button>;
    return null;
  };
  const fs = f && !f.error ? f.findings : [];
  return (
    <>
    <Card size="small" title={<Space><AimOutlined /> Findings and trace</Space>}
      extra={<Select size="small" value={hours} onChange={setHours} style={{ width: 130 }} options={[{ value: 24, label: 'Last 24 h' }, { value: 168, label: 'Last 7 days' }, { value: 720, label: 'Last 30 days' }]} />}>
      {f?.error && <Alert type="error" showIcon message={f.error} />}
      <Row gutter={[12, 12]}>
        <Col xs={24} xl={12}>
          <Text strong>Findings with advice</Text>
          <List size="small" style={{ marginTop: 6 }} dataSource={fs} locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Nothing found in this period" /> }}
            renderItem={(x) => (
              <List.Item actions={[act(x.action)].filter(Boolean)}>
                <List.Item.Meta title={<Space wrap><Tag color={SEV[x.severity]}>{x.severity}</Tag><Text strong>{x.title}</Text></Space>}
                  description={<div style={{ fontSize: 12 }}><div>{x.evidence}</div>{x.action?.geo && <div><GeoTag geo={x.action.geo} /></div>}<div style={{ color: '#1d4ed8' }}>Advice: {x.advice}</div></div>} />
              </List.Item>)} />
        </Col>
        <Col xs={24} xl={12}>
          <Text strong>Trace an IP, e-mail or user id</Text>
          <Input.Search style={{ marginTop: 6 }} value={q} onChange={(e) => setQ(e.target.value)} onSearch={() => trace()} enterButton={<SearchOutlined />} loading={busy}
            placeholder="e.g. 203.0.113.7, name@company.com or 1234" />
          {t && (
            <div style={{ marginTop: 10 }}>
              <Row gutter={8}>
                <Col span={6}><Statistic title="Logins" value={t.stats.logins} /></Col>
                <Col span={6}><Statistic title="Failed" value={t.stats.failed} valueStyle={{ color: t.stats.failed ? '#cf1322' : undefined }} /></Col>
                <Col span={6}><Statistic title="IPs" value={t.stats.ips} /></Col>
                <Col span={6}><Statistic title="Events" value={t.stats.events} /></Col>
              </Row>
              {t.network && <div style={{ marginTop: 8 }}><Text type="secondary" style={{ fontSize: 12 }}>Network: </Text><GeoTag geo={t.network} />{t.network.asn ? <Text type="secondary" style={{ fontSize: 12 }}> · AS{t.network.asn}</Text> : null}</div>}
              {t.advice.map((a) => <Alert key={a} style={{ marginTop: 8 }} type="info" showIcon message={a} />)}
              <Tabs size="small" style={{ marginTop: 6 }} items={[
                { key: 'acc', label: `Accounts (${t.users.length})`, children: (
                  <List size="small" dataSource={t.users} locale={{ emptyText: 'No accounts' }} renderItem={(u) => (
                    <List.Item actions={[<Popconfirm key="r" title="Sign out everywhere?" onConfirm={() => revoke(u.id)}><Button size="small" icon={<LogoutOutlined />}>Sign out</Button></Popconfirm>]}>
                      <List.Item.Meta title={<Space>{u.name}<Tag color={u.state === 'active' ? 'green' : 'red'}>{u.state}</Tag></Space>} description={`${u.email} · last sign-in ${when(u.last_login)}`} />
                    </List.Item>)} />) },
                { key: 'ips', label: `IPs (${t.ips.length})`, children: (
                  <List size="small" dataSource={t.ips} renderItem={(x) => (
                    <List.Item actions={[x.blocked_until ? <Tag key="b" color="red">blocked until {when(x.blocked_until)}</Tag> : <BlockBtn key="b" ip={x.ip} onDone={after} />, <Button key="t" size="small" onClick={() => trace(x.ip)}>Trace</Button>]}><IpGeo ip={x.ip} geo={x.geo} /></List.Item>)} />) },
                { key: 'log', label: `Logins (${t.logins.length})`, children: (
                  <Table size="small" rowKey={(r, i) => `${r.at}-${i}`} dataSource={t.logins} pagination={{ pageSize: 8, hideOnSinglePage: true }} scroll={{ x: 560 }}
                    columns={[{ title: 'When', dataIndex: 'at', render: when }, { title: 'Account', dataIndex: 'email' }, { title: 'Result', render: (_, r) => <Tag color={r.ok ? 'green' : 'red'}>{r.ok ? 'ok' : (r.reason || 'failed')}</Tag> },
                      { title: 'From', render: (_, r) => <IpGeo ip={r.ip} geo={r.geo} showOrg={false} /> }]} />) },
                { key: 'ev', label: `Events (${t.events.length})`, children: (
                  <Table size="small" rowKey={(r, i) => `${r.at}-${i}`} dataSource={t.events} pagination={{ pageSize: 8, hideOnSinglePage: true }} scroll={{ x: 560 }}
                    columns={[{ title: 'When', dataIndex: 'at', render: when }, { title: 'Type', dataIndex: 'type' }, { title: 'Severity', dataIndex: 'severity', render: (s) => <Tag color={SEV[s]}>{s}</Tag> },
                      { title: 'What', dataIndex: 'text', ellipsis: true }, { title: 'From', render: (_, r) => <IpGeo ip={r.ip} geo={r.geo} showOrg={false} /> }]} />) },
                ...((t.related_ips || []).length ? [{ key: 'rel', label: `Same network (${t.related_ips.length})`, children: (
                  <List size="small" dataSource={t.related_ips} renderItem={(x) => <List.Item actions={[<Button key="t" size="small" onClick={() => trace(x.ip)}>Trace</Button>]}><IpGeo ip={x.ip} geo={x.geo} showOrg={false} /></List.Item>} />) }] : []),
                ...((t.countries || []).length ? [{ key: 'cty', label: `Countries (${t.countries.length})`, children: (
                  <List size="small" dataSource={t.countries} renderItem={(c) => <List.Item>{c.country} · {c.count}</List.Item>} />) }] : []),
                ...((t.devices || []).length ? [{ key: 'dev', label: `Devices (${t.devices.length})`, children: (
                  <List size="small" dataSource={t.devices} renderItem={(x) => <List.Item><List.Item.Meta title={<Text style={{ fontSize: 12 }}>{x.agent}</Text>} description={`${x.count} sign-in attempt(s) from ${x.ips} IP(s)`} /></List.Item>} />) }] : []),
                ...(t.emails_tried.length ? [{ key: 'tried', label: `Accounts tried (${t.emails_tried.length})`, children: <Paragraph style={{ fontSize: 12 }}>{t.emails_tried.join(', ')}</Paragraph> }] : []),
              ]} />
            </div>
          )}
        </Col>
      </Row>
      <Text type="secondary" style={{ fontSize: 11 }}>{IP_DATA_CREDIT}</Text>
    </Card>
    <AccountGuard onTrace={(e) => trace(e)} />
    </>
  );
}
