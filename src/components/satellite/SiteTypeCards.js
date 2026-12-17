// Satellite page, per site type: the rules and standards for this kind of site, the monthly satellite budget, and the
// methane reconciliation (satellite plume passes against the company's own methane inventory) for oil & gas / chemical sites.
import React, { useEffect, useState } from 'react';
import { Alert, Card, Empty, List, Progress, Space, Spin, Table, Tag, Typography } from 'antd';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import dayjs from 'dayjs';
import { apiGet } from '../../services/api';

const { Text, Paragraph } = Typography;
const card = { borderRadius: 12, marginBottom: 12 };

export const SiteRules = ({ profile }) => {
  if (!profile || !(profile.standards || []).length) return null;
  return (
    <Card size="small" style={card} title={`Rules for a ${profile.label.toLowerCase()}`}>
      <Paragraph type="secondary" style={{ marginBottom: 6 }}>Satellite alerts on this site give advice for this type of site and point to these standards.</Paragraph>
      <Space wrap>{profile.standards.map((s) => <Tag key={s}>{s}</Tag>)}</Space>
    </Card>
  );
};

export const BudgetBar = ({ used, cap }) => {
  if (!cap) return null;
  const pct = Math.min(100, Math.round((100 * (used || 0)) / cap));
  return (
    <div style={{ maxWidth: 320 }}>
      <Text type="secondary" style={{ fontSize: 12 }}>Satellite budget this month: {Math.round(used || 0).toLocaleString()} of {cap.toLocaleString()} units</Text>
      <Progress percent={pct} size="small" status={pct >= 100 ? 'exception' : 'normal'} strokeColor={pct >= 80 && pct < 100 ? '#d98e04' : undefined} />
      {pct >= 100 && <Text type="danger" style={{ fontSize: 12 }}>Paid analyses paused until next month; fires, flood forecasts and protected areas still update.</Text>}
    </div>
  );
};

const ST = { explained: ['green', 'In your inventory'], unexplained: ['red', 'Not in your inventory'] };
export const MethaneReconciliation = ({ siteId }) => {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    apiGet('/satellite/methane-reconciliation', { params: { months: 12 } }).then((r) => setD(r.data)).catch((e) => setErr(e?.message || 'Could not load'));
  }, []);
  if (err) return <Alert type="warning" showIcon message={err} style={card} />;
  if (!d) return <Card style={card}><Spin /></Card>;
  const r = (d.sites || []).find((x) => x.site_id === siteId);
  if (!r) return null;
  const data = r.months.map((m) => ({ ...m, m: dayjs(`${m.month}-01`).format('MMM') }));
  return (
    <Card style={card} title="Methane: satellite against your inventory"
      extra={<Space>{r.unexplained ? <Tag color="red">{r.unexplained} not in your inventory</Tag> : <Tag color="green">No unexplained plumes</Tag>}</Space>}>
      <Paragraph type="secondary">{d.note}</Paragraph>
      <Space wrap style={{ marginBottom: 8 }}>
        <Tag>{r.passes} satellite passes checked, {r.usable} clear</Tag>
        <Tag>{r.plumes} possible plumes</Tag>
        <Tag>Inventory: {r.inventory_sources.flare_vent_entries} flaring / venting entries, {r.inventory_sources.leaks} leaks</Tag>
      </Space>
      <div style={{ width: '100%', height: 220 }}>
        <ResponsiveContainer>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
            <XAxis dataKey="m" /><YAxis allowDecimals={false} /><Tooltip />
            <Legend formatter={(v) => <span style={{ color: '#434343' }}>{v}</span>} />
            <Bar isAnimationActive={false} dataKey="plumes_explained" stackId="p" name="Plume, in your inventory" fill="#3a9d5d" />
            <Bar isAnimationActive={false} dataKey="plumes_unexplained" stackId="p" name="Plume, not in your inventory" fill="#d1495b" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <Table size="small" rowKey="month" pagination={false} style={{ marginTop: 8 }} dataSource={[...r.months].reverse().filter((m) => m.passes || m.inventory_entries)}
        locale={{ emptyText: <Empty description="No methane passes or inventory entries yet." /> }}
        columns={[
          { title: 'Month', dataIndex: 'month' },
          { title: 'Clear passes', dataIndex: 'usable' },
          { title: 'Plumes (in / not in inventory)', key: 'p', render: (_, m) => `${m.plumes_explained} / ${m.plumes_unexplained}` },
          { title: 'Methane in your inventory', dataIndex: 'inventory_ch4_t', render: (v) => (v ? `${v} t` : '-') },
        ]} />
      {(r.flagged || []).length > 0 && (
        <List size="small" style={{ marginTop: 8 }} header={<Text strong>Plumes</Text>} dataSource={r.flagged} renderItem={(p) => (
          <List.Item>
            <Space direction="vertical" size={0}>
              <Space wrap>{dayjs(p.day).format('D MMM YYYY')}<Tag color={ST[p.status][0]}>{ST[p.status][1]}</Tag></Space>
              {p.explained_by?.length ? <Text type="secondary" style={{ fontSize: 12 }}>{p.explained_by.join('; ')}</Text> : <Text style={{ fontSize: 12 }}>{p.action}</Text>}
            </Space>
          </List.Item>)} />
      )}
    </Card>
  );
};
