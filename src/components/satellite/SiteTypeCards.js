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

// Mines and tailings: seepage around the facility (from the monthly land figures) and river turbidity around the site.
const TURB = { clear: 'Clear', slightly_turbid: 'Slightly turbid', turbid: 'Turbid', very_turbid: 'Very turbid' };
export const MiningChecks = ({ siteId, kind }) => {
  const [d, setD] = useState(null);
  useEffect(() => { apiGet(`/satellite/sites/${siteId}/mining`).then((r) => setD(r.data)).catch(() => setD(null)); }, [siteId]);
  if (!d || !d.applies) return null;
  const sp = d.seepage; const tb = (d.turbidity || [])[0];
  return (
    <Card style={card} title="Mining checks from space">
      {kind === 'tailings' && (
        <div style={{ marginBottom: 12 }}>
          <Space wrap><Text strong>Seepage / wet ground around the facility</Text>{sp ? <Tag color={sp.flag ? 'orange' : 'green'}>{sp.flag ? 'Check the dam toe' : 'No change'}</Tag> : <Tag>Needs 4 clear months</Tag>}</Space>
          {sp && <Paragraph style={{ margin: '4px 0 0' }}>{sp.month}: {sp.water_ha} ha of open water / wet ground around the facility, against {sp.baseline_ha} ha in {sp.basis}.</Paragraph>}
          <Text type="secondary" style={{ fontSize: 12 }}>From the monthly Sentinel-2 land figures (no extra cost). Rain ponding looks the same from space: walk the toe before deciding.</Text>
        </div>
      )}
      <div>
        <Space wrap><Text strong>Rivers and ponds around the site</Text>
          {tb ? <Tag color={tb.flag ? 'orange' : 'green'}>{tb.flag ? 'Muddier than a year ago' : 'No rise'}</Tag> : <Tag>Checked after the next analysis</Tag>}</Space>
        {tb && tb.now && tb.now.ndti && (
          <Paragraph style={{ margin: '4px 0 0' }}>
            {tb.period[0]} to {tb.period[1]}: {TURB[tb.now.ndti.class] || tb.now.ndti.class} (turbidity index {tb.now.ndti.median})
            {tb.year_ago_stats?.ndti ? `, a year earlier ${TURB[tb.year_ago_stats.ndti.class] || tb.year_ago_stats.ndti.class} (${tb.year_ago_stats.ndti.median})` : ''}; {tb.now.water_ha} ha of open water within {tb.ring_m / 1000} km, the site itself left out.
          </Paragraph>
        )}
        <Text type="secondary" style={{ fontSize: 12 }}>Muddy rivers next to a mine are the usual sign of unlicensed small-scale mining or a sediment release. Checked about once a month, within the satellite budget.</Text>
      </div>
    </Card>
  );
};
