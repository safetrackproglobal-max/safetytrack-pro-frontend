// Platform team: visitors, sign-up funnel, people stuck in sign-up (with help e-mails), active users and a per-user timeline.
// Data: /api/admin/insights/* (app.py PLATFORM INSIGHTS). Visitor counting uses no cookies or device storage.
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Col, Drawer, Empty, Input, List, Modal, Row, Select, Skeleton, Space, Statistic, Table, Tabs, Tag, Typography, message } from 'antd';
import { MailOutlined } from '@ant-design/icons';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts';
import { apiGet, apiPost } from '../../services/api';
import IpGeo from '../security/IpGeo';
import { AdsTab, DemoRequestsTab } from './AdsInsights';

const { Text, Paragraph } = Typography;
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';
const when = (iso) => (iso ? new Date(iso).toLocaleString() : '—');
const axis = { fontSize: 12, fill: '#55697f' };
const BLUE = '#2a78d6';
const useLoad = (path) => {
  const [d, setD] = useState(null);
  const load = useCallback(() => apiGet(path).then((r) => setD(r.data)).catch((x) => setD({ error: err(x) })), [path]);
  useEffect(() => { load(); }, [load]);
  return [d, load];
};
const DayBars = ({ data, k, name }) => (
  <div style={{ width: '100%', height: 220 }}>
    <ResponsiveContainer>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid stroke="#eef1f5" vertical={false} />
        <XAxis dataKey="day" tick={axis} tickFormatter={(d) => d.slice(5)} minTickGap={12} />
        <YAxis tick={axis} allowDecimals={false} />
        <RTooltip formatter={(v) => [v, name]} labelFormatter={(d) => d} />
        <Bar dataKey={k} fill={BLUE} radius={[4, 4, 0, 0]} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  </div>
);
const TopList = ({ title, rows }) => (
  <Card size="small" title={title} style={{ height: '100%' }}>
    {rows?.length ? rows.map((r) => (
      <div key={r.key} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: '2px 0', fontSize: 13 }}>
        <Text ellipsis style={{ maxWidth: '75%' }}>{r.key}</Text><Text strong>{r.visitors}</Text>
      </div>)) : <Text type="secondary">No data yet</Text>}
  </Card>
);

const Traffic = ({ days }) => {
  const [d] = useLoad(`/admin/insights/traffic?days=${days}`);
  if (!d) return <Skeleton active />;
  if (d.error) return <Alert type="error" showIcon message={d.error} />;
  return (
    <>
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        <Col xs={12} md={6}><Card size="small"><Statistic title={`Visitors (${days} days)`} value={d.totals.visitors} /></Card></Col>
        <Col xs={12} md={6}><Card size="small"><Statistic title="Page views" value={d.totals.views} /></Card></Col>
      </Row>
      <Card size="small" title="Visitors per day" style={{ marginBottom: 12 }}><DayBars data={d.series} k="visitors" name="Visitors" /></Card>
      <Row gutter={[12, 12]}>
        <Col xs={24} md={12} lg={8}><TopList title="Public pages" rows={d.top_pages} /></Col>
        <Col xs={24} md={12} lg={8}><TopList title="Where visitors came from" rows={d.referrers} /></Col>
        <Col xs={24} md={12} lg={8}><TopList title="Countries (approximate)" rows={d.countries} /></Col>
        <Col xs={24} md={12} lg={8}><TopList title="Devices" rows={d.devices} /></Col>
        <Col xs={24} md={12} lg={8}><TopList title="Campaigns (utm_source)" rows={d.campaigns} /></Col>
        <Col xs={24} md={12} lg={8}><TopList title="Most used app pages" rows={d.app_pages} /></Col>
      </Row>
      <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>{d.note}</Paragraph>
    </>
  );
};

const Funnel = ({ days }) => {
  const [d] = useLoad(`/admin/insights/funnel?days=${days}`);
  if (!d) return <Skeleton active />;
  if (d.error) return <Alert type="error" showIcon message={d.error} />;
  const top = Math.max(1, ...d.steps.map((s) => s.n));
  return (
    <Row gutter={[12, 12]}>
      <Col xs={24} lg={14}>
        <Card size="small" title="Sign-up funnel">
          {d.steps.map((s, i) => {
            const prev = i ? d.steps[i - 1].n : null;
            return (
              <div key={s.step} style={{ marginBottom: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span>{s.step}</span>
                  <span><Text strong>{s.n}</Text>{prev ? <Text type="secondary"> · {Math.round((100 * s.n) / prev)}% of the step before</Text> : null}</span></div>
                <div style={{ background: '#eef1f5', borderRadius: 4, height: 10 }}><div style={{ width: `${(100 * s.n) / top}%`, background: BLUE, height: 10, borderRadius: 4 }} /></div>
              </div>);
          })}
          <Paragraph type="secondary" style={{ fontSize: 12 }}>{d.note}</Paragraph>
        </Card>
      </Col>
      <Col xs={24} lg={10}>
        <Card size="small" title="Where people are stuck" style={{ marginBottom: 12 }}>
          {d.stuck_by_stage.length ? d.stuck_by_stage.map((s) => <div key={s.stage} style={{ display: 'flex', justifyContent: 'space-between' }}><span>{s.text}</span><Text strong>{s.n}</Text></div>) : <Text type="secondary">Nobody stuck</Text>}
        </Card>
        <Card size="small" title="Errors shown on the sign-up form">
          {d.errors.length ? d.errors.map((e) => <div key={e.error} style={{ display: 'flex', justifyContent: 'space-between' }}><span>{e.error.replace(/_/g, ' ')}</span><Text strong>{e.n}</Text></div>) : <Text type="secondary">None</Text>}
        </Card>
      </Col>
    </Row>
  );
};

const Stuck = ({ onUser }) => {
  const [d, load] = useLoad('/admin/insights/stuck');
  const [sel, setSel] = useState([]);
  const [stage, setStage] = useState('all');
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  if (!d) return <Skeleton active />;
  if (d.error) return <Alert type="error" showIcon message={d.error} />;
  const rows = d.items.filter((x) => stage === 'all' || x.stage === stage);
  const send = async () => {
    try { const r = await apiPost('/admin/insights/stuck/nudge', { user_ids: sel, note }); message.success(r.data.message); setOpen(false); setSel([]); setNote(''); load(); } catch (x) { message.error(err(x)); }
  };
  return (
    <Card size="small" title="People stuck in sign-up" extra={<Space wrap>
      <Select size="small" value={stage} onChange={setStage} style={{ width: 230 }} options={[{ value: 'all', label: 'All stages' }, ...Object.entries(d.stages).map(([k, v]) => ({ value: k, label: v }))]} />
      <Button size="small" type="primary" icon={<MailOutlined />} disabled={!sel.length} onClick={() => setOpen(true)}>Send help e-mail ({sel.length})</Button></Space>}>
      <Table size="small" rowKey="id" dataSource={rows} pagination={{ pageSize: 20, hideOnSinglePage: true }} scroll={{ x: 820 }} locale={{ emptyText: <Empty description="Nobody stuck" /> }}
        rowSelection={{ selectedRowKeys: sel, onChange: setSel, getCheckboxProps: (r) => ({ disabled: !r.can_nudge }) }}
        columns={[{ title: 'Person', render: (_, r) => <a onClick={() => onUser(r.id)} role="button" tabIndex={0}><Text strong>{r.name}</Text><div style={{ fontSize: 12 }}>{r.email}</div></a> },
          { title: 'Company', dataIndex: 'company' }, { title: 'Stuck at', render: (_, r) => <Tag color="orange">{r.stage_text}</Tag> },
          { title: 'Since', render: (_, r) => (r.hours < 48 ? `${r.hours} h` : `${Math.round(r.hours / 24)} days`) },
          { title: 'Help e-mails', render: (_, r) => (r.opted_out ? <Tag>opted out</Tag> : `${r.nudges}${r.last_nudge ? ` · last ${new Date(r.last_nudge).toLocaleDateString()}` : ''}`) }]} />
      <Paragraph type="secondary" style={{ fontSize: 12 }}>{d.limits}</Paragraph>
      <Modal open={open} title={`Help e-mail to ${sel.length} person(s)`} onCancel={() => setOpen(false)} onOk={send} okText="Send">
        <Paragraph>Each person gets the message for the step they are stuck at, with a Continue link and an opt-out link.</Paragraph>
        <Input.TextArea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional personal line (e.g. reply to this e-mail and we will call you)" />
      </Modal>
    </Card>
  );
};

const Active = ({ days, onUser }) => {
  const [d] = useLoad(`/admin/insights/active?days=${days}`);
  const [q, setQ] = useState('');
  if (!d) return <Skeleton active />;
  if (d.error) return <Alert type="error" showIcon message={d.error} />;
  const rows = d.users.filter((u) => !q || `${u.name} ${u.email} ${u.company || ''}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        <Col xs={12} md={6}><Card size="small"><Statistic title="Active today" value={d.dau} /></Card></Col>
        <Col xs={12} md={6}><Card size="small"><Statistic title="Last 7 days" value={d.wau} /></Card></Col>
        <Col xs={12} md={6}><Card size="small"><Statistic title="Last 30 days" value={d.mau} /></Card></Col>
        <Col xs={12} md={6}><Card size="small"><Statistic title="Daily / monthly" value={d.stickiness} suffix="%" /></Card></Col>
      </Row>
      <Card size="small" title="Signed-in users per day" style={{ marginBottom: 12 }}><DayBars data={d.series} k="users" name="Users" /></Card>
      <Card size="small" title="Users active in the last 30 days" extra={<Input size="small" allowClear placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} style={{ width: 200 }} />}>
        <Table size="small" rowKey="id" dataSource={rows} pagination={{ pageSize: 20, hideOnSinglePage: true }} scroll={{ x: 720 }}
          onRow={(r) => ({ onClick: () => onUser(r.id), style: { cursor: 'pointer' } })}
          columns={[{ title: 'User', render: (_, r) => <div><Text strong>{r.name}</Text><div style={{ fontSize: 12 }}>{r.email}</div></div> }, { title: 'Company', dataIndex: 'company' },
            { title: 'Last seen', dataIndex: 'last_seen', render: when, sorter: (a, b) => (a.last_seen || '').localeCompare(b.last_seen || '') },
            { title: 'Pages (7 days)', dataIndex: 'views_7d', sorter: (a, b) => a.views_7d - b.views_7d }, { title: 'Days active (30)', dataIndex: 'days_active_30', sorter: (a, b) => a.days_active_30 - b.days_active_30 }]} />
      </Card>
    </>
  );
};

const UserTimeline = ({ uid, onClose }) => {
  const [d] = useLoad(uid ? `/admin/insights/user/${uid}?days=30` : '/admin/insights/user/0');
  return (
    <Drawer open={!!uid} width={720} title={d?.user ? `${d.user.name} · ${d.user.email}` : 'User'} onClose={onClose}>
      {!d ? <Skeleton active /> : d.error ? <Alert type="error" showIcon message={d.error} /> : (
        <>
          <Space wrap style={{ marginBottom: 8 }}><Tag color={d.user.state === 'active' ? 'green' : 'red'}>{d.user.state}</Tag><Tag>{d.user.user_type}</Tag>{d.user.company && <Tag>{d.user.company}</Tag>}
            <Tag>{d.user.plan}</Tag>{d.user.verified ? <Tag color="green">email confirmed</Tag> : <Tag color="orange">email not confirmed</Tag>}{d.user.mfa ? <Tag color="green">MFA</Tag> : <Tag>no MFA</Tag>}</Space>
          <Paragraph type="secondary" style={{ fontSize: 12 }}>Joined {when(d.user.created_at)} · last sign-in {when(d.user.last_login)}</Paragraph>
          <Tabs items={[
            { key: 'days', label: 'Daily activity', children: <List size="small" dataSource={d.days} locale={{ emptyText: 'No page views in 30 days' }} renderItem={(x) => <List.Item><List.Item.Meta title={`${x.day} · ${x.views} page views`} description={x.pages.join(', ')} /></List.Item>} /> },
            { key: 'logins', label: `Logins (${d.logins.length})`, children: <Table size="small" rowKey={(r, i) => `${r.at}${i}`} dataSource={d.logins} pagination={{ pageSize: 10, hideOnSinglePage: true }}
              columns={[{ title: 'When', dataIndex: 'at', render: when }, { title: 'Result', render: (_, r) => <Tag color={r.ok ? 'green' : 'red'}>{r.ok ? 'ok' : (r.reason || 'failed')}</Tag> }, { title: 'From', render: (_, r) => <IpGeo ip={r.ip} geo={r.geo} showOrg={false} /> }]} /> },
            { key: 'actions', label: `Actions (${d.actions.length})`, children: <List size="small" dataSource={d.actions} renderItem={(a) => <List.Item>{when(a.at)} · {a.type} · {a.text}</List.Item>} /> },
            { key: 'sessions', label: 'Sessions', children: <List size="small" dataSource={d.sessions} renderItem={(s) => <List.Item>{when(s.at)} · <IpGeo ip={s.ip} geo={s.geo} showOrg={false} /> · {s.active ? <Tag color="green">active</Tag> : <Tag>ended</Tag>}</List.Item>} /> },
            { key: 'devices', label: `Devices (${(d.devices || []).length})`, children: (
              <>
                <List size="small" dataSource={d.devices || []} locale={{ emptyText: 'No devices recorded yet' }}
                  renderItem={(x) => <List.Item><List.Item.Meta title={`${x.label} · ${x.sign_ins} sign-in(s)`}
                    description={<span>First {when(x.first_seen)} · last {when(x.last_seen)} · <IpGeo ip={x.ip} geo={x.geo} showOrg={false} /></span>} /></List.Item>} />
                <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>Networks this account signed in from:</Paragraph>
                <Space wrap>{(d.networks || []).map((n) => <Tag key={n.asn} color={n.kind === 'hosting' ? 'orange' : 'default'}>{n.org || `AS${n.asn}`}{n.source === 'email_verified' ? ' · confirmed by e-mail code' : ''}</Tag>)}</Space>
              </>) },
            { key: 'controls', label: 'Suspend / block history', children: <List size="small" dataSource={d.controls} locale={{ emptyText: 'None' }} renderItem={(c) => <List.Item>{when(c.at)} · {c.action} by {c.by}{c.reason ? ` · ${c.reason}` : ''}</List.Item>} /> },
          ]} />
        </>)}
    </Drawer>
  );
};

function HelpFeedbackTab({ days }) {
  const [d, setD] = useState(null);
  useEffect(() => { setD(null); apiGet(`/admin/insights/help-feedback?days=${days}`).then((r) => setD(r.data || r)).catch(() => setD({ data: [], comments: [] })); }, [days]);
  if (!d) return <Skeleton active />;
  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      <Typography.Paragraph type="secondary">Answers to "Was this helpful?" on help centre articles, most "no" first. Comments are typed by visitors.</Typography.Paragraph>
      <Table size="small" rowKey="article" dataSource={d.data || []} pagination={{ pageSize: 15, hideOnSinglePage: true }} locale={{ emptyText: 'No feedback yet' }}
        columns={[{ title: 'Article', dataIndex: 'article', render: (v) => <a href={`/help-center?topic=${v}`} target="_blank" rel="noreferrer">{v}</a> },
          { title: 'Yes', dataIndex: 'yes' }, { title: 'No', dataIndex: 'no', render: (v) => (v ? <Tag color="red">{v}</Tag> : 0) }]} />
      <List size="small" header={<b>Recent comments</b>} dataSource={d.comments || []} locale={{ emptyText: 'No comments' }}
        renderItem={(c) => <List.Item><List.Item.Meta title={<span>{c.article} {c.helpful ? <Tag color="green">yes</Tag> : <Tag color="red">no</Tag>}<Tag>{c.page}</Tag></span>} description={`${new Date(c.at).toLocaleString()} · ${c.comment}`} /></List.Item>} />
    </Space>
  );
}

export default function PlatformInsights() {
  const [days, setDays] = useState(30);
  const [uid, setUid] = useState(null);
  return (
    <>
      <Space style={{ marginBottom: 12 }}><Text>Period</Text>
        <Select value={days} onChange={setDays} style={{ width: 140 }} options={[{ value: 7, label: 'Last 7 days' }, { value: 30, label: 'Last 30 days' }, { value: 90, label: 'Last 90 days' }]} /></Space>
      <Tabs items={[
        { key: 'traffic', label: 'Visitors', children: <Traffic days={days} /> },
        { key: 'funnel', label: 'Sign-up funnel', children: <Funnel days={days} /> },
        { key: 'ads', label: 'Ads', children: <AdsTab days={days} /> },
        { key: 'demos', label: 'Demo requests', children: <DemoRequestsTab /> },
        { key: 'stuck', label: 'Stuck sign-ups', children: <Stuck onUser={setUid} /> },
        { key: 'active', label: 'Active users', children: <Active days={days} onUser={setUid} /> },
        { key: 'help', label: 'Help feedback', children: <HelpFeedbackTab days={days} /> },
      ]} />
      {uid && <UserTimeline uid={uid} onClose={() => setUid(null)} />}
    </>
  );
}
