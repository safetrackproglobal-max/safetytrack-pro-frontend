// Satellite analytics (2026-12-17): portfolio, trends, alert analysis and ground movement across all sites. Used in
// Environmental > Satellite and in the industry workspaces (filtered by site type). Data: GET /api/satellite/analytics,
// worked out from stored satellite results only. Charts: one axis each, Okabe-Ito colours in fixed order.
import React, { useEffect, useMemo, useState } from 'react';
import { useHistory } from 'react-router-dom';
import { Alert, Button, Card, Col, Empty, Row, Select, Skeleton, Space, Statistic, Table, Tag, Tooltip as AntTip, Typography } from 'antd';
import { GlobalOutlined } from '@ant-design/icons';
import { Bar, BarChart, CartesianGrid, ComposedChart, Legend, Line, ReferenceLine, ResponsiveContainer, Scatter, Tooltip, XAxis, YAxis } from 'recharts';
import { apiGet } from '../../services/api';
import dayjs from 'dayjs';

const { Text, Paragraph, Title } = Typography;
const OI = ['#0072B2', '#E69F00', '#009E73', '#D55E00', '#CC79A7', '#56B4E9', '#F0E442', '#000000'];
const axis = { fontSize: 12, fill: '#55697f' };
const card = { borderRadius: 12, marginBottom: 12 };
const fmt = (v, d = 1) => (typeof v === 'number' ? v.toLocaleString(undefined, { maximumFractionDigits: d }) : '-');
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Could not load the satellite analysis';
const mon = (m) => (m ? dayjs(`${m}-01`).format('MMM YY') : '');
export const SAT_PATH = '/environmental-management?tab=satellite';

function useAnalytics(kinds) {
  const [d, setD] = useState(null);
  const [e, setE] = useState('');
  const key = (kinds || []).join(',');
  useEffect(() => {
    setD(null); setE('');
    apiGet(`/satellite/analytics${key ? `?kinds=${key}` : ''}`).then((r) => setD(r.data)).catch((x) => setE(err(x)));
  }, [key]);
  return [d, e];
}

const RiskTag = ({ r }) => (
  <AntTip title={r.risk.length ? r.risk.map((x) => `+${x.points} ${x.why}`).join('\n') : 'Nothing open'}>
    <Tag color={r.risk_points >= 5 ? 'red' : r.risk_points >= 2 ? 'orange' : 'green'} style={{ whiteSpace: 'pre-line' }}>{r.risk_points} pts</Tag>
  </AntTip>
);

function Portfolio({ d, onOpen }) {
  const t = d.totals;
  const chart = d.sites.filter((r) => r.bare_now != null).map((r) => ({ name: r.site.name, bare: r.bare_now, permitted: r.site.permitted_ha }));
  return (
    <>
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        {[['Sites watched', t.sites], ['Area watched (ha)', t.area_ha], ['Bare / disturbed now (ha)', t.bare_ha], ['Rehabilitated in a year (ha)', t.rehabilitated_ha],
          ['Open alerts', t.open_alerts], ['Fires nearby, 12 months', t.fires_12m]].map(([l, v]) => (
          <Col key={l} xs={12} md={8} lg={4}><Card size="small" style={{ borderRadius: 12 }}><Statistic title={l} value={v ?? 0} /></Card></Col>))}
      </Row>
      {t.over_permit > 0 && <Alert type="error" showIcon style={{ marginBottom: 12 }} message={`${t.over_permit} site(s) show more bare ground than their permitted area.`} />}
      <Card style={card} title="Sites ranked by what needs attention" extra={<Text type="secondary" style={{ fontSize: 12 }}>{d.notes.risk}</Text>}>
        <Table size="small" rowKey={(r) => r.site.id} dataSource={d.sites} pagination={false} scroll={{ x: 900 }}
          onRow={(r) => ({ onClick: () => onOpen && onOpen(r.site.id), style: { cursor: onOpen ? 'pointer' : undefined } })}
          columns={[
            { title: 'Site', key: 'n', render: (_, r) => <Space direction="vertical" size={0}><b>{r.site.name}</b><Text type="secondary" style={{ fontSize: 12 }}>{r.site.kind_text}</Text></Space> },
            { title: 'Needs attention', key: 'risk', width: 120, render: (_, r) => <RiskTag r={r} /> },
            { title: 'Area (ha)', key: 'a', render: (_, r) => fmt(r.site.area_ha) },
            { title: 'Bare now / permitted (ha)', key: 'b', render: (_, r) => <span>{fmt(r.bare_now)}{r.site.permitted_ha ? ` / ${fmt(r.site.permitted_ha)}` : ''}{r.site.permitted_ha && r.bare_now > r.site.permitted_ha ? <Tag color="red" style={{ marginLeft: 6 }}>over</Tag> : null}</span> },
            { title: 'Trend (ha / year)', key: 't', render: (_, r) => (r.trend ? <AntTip title={`Straight line through ${r.trend.months_used} clear months, fit r² ${r.trend.r2}`}><span style={{ color: r.trend.ha_per_year > 0 ? '#D55E00' : '#009E73' }}>{r.trend.ha_per_year > 0 ? '+' : ''}{fmt(r.trend.ha_per_year)}</span></AntTip> : <Text type="secondary">too few clear months</Text>) },
            { title: 'Rehabilitated / newly disturbed', key: 'r', render: (_, r) => (r.rehab ? `${fmt(r.rehab.rehabilitated)} / ${fmt(r.rehab.new_disturbed)} ha` : '-') },
            { title: 'Open alerts', dataIndex: 'open_alerts', key: 'o' },
            { title: 'Fires 12 m', key: 'f', render: (_, r) => r.fires.last_12_months },
            { title: 'Data quality', key: 'q', render: (_, r) => (r.months ? <AntTip title="Months with at least 60% clear view (cloud-free) out of months measured"><span>{r.clear_months} / {r.months} clear</span></AntTip> : '-') },
          ]} />
      </Card>
      {chart.length > 0 && (
        <Card style={card} title="Bare / disturbed ground against the permitted area (ha)">
          <div style={{ width: '100%', height: Math.max(180, chart.length * 46) }}>
            <ResponsiveContainer><BarChart data={chart} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
              <CartesianGrid stroke="#eef2f6" horizontal={false} /><XAxis type="number" tick={axis} /><YAxis type="category" dataKey="name" tick={axis} width={140} />
              <Tooltip formatter={(v) => `${fmt(v)} ha`} /><Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar isAnimationActive={false} dataKey="bare" name="Bare / disturbed now" fill={OI[3]} radius={[0, 4, 4, 0]} barSize={14} />
              <Bar isAnimationActive={false} dataKey="permitted" name="Permitted" fill={OI[0]} radius={[0, 4, 4, 0]} barSize={14} />
            </BarChart></ResponsiveContainer>
          </div>
        </Card>
      )}
    </>
  );
}

function Trends({ d, siteId, setSiteId }) {
  const r = d.sites.find((x) => x.site.id === siteId) || d.sites[0];
  const data = useMemo(() => {
    if (!r) return [];
    const fit = Object.fromEntries((r.trend?.line || []).map((x) => [x.month, x.fit]));
    return r.land.map((x) => ({ m: mon(x.month), bare: x.bare, veg: (x.sparse || 0) + (x.dense || 0), clearBare: (x.clear_pct || 0) >= d.clear_min ? x.bare : null,
      fit: fit[x.month] != null ? Math.max(0, fit[x.month]) : null, clear: x.clear_pct }));
  }, [r, d.clear_min]);
  if (!r) return <Empty description="No sites yet." />;
  const water = r.water.map((w) => ({ d: dayjs(w.to).format('D MMM'), inside: w.inside, outside: w.outside }));
  return (
    <>
      <Space wrap style={{ marginBottom: 12 }}>
        <Select style={{ minWidth: 240 }} value={r.site.id} onChange={setSiteId} options={d.sites.map((x) => ({ value: x.site.id, label: x.site.name }))} />
        <Text type="secondary">{r.site.kind_text} · {fmt(r.site.area_ha)} ha{r.site.permitted_ha ? ` · permitted ${fmt(r.site.permitted_ha)} ha` : ''}</Text>
      </Space>
      {r.forecast && <Alert style={{ marginBottom: 12 }} type={r.forecast.state === 'over' ? 'error' : r.forecast.state === 'reach' && r.forecast.months <= 12 ? 'warning' : 'info'} showIcon message={r.forecast.text} />}
      <Card style={card} title="Bare / disturbed ground and its trend (ha)" extra={r.trend && <Text type="secondary" style={{ fontSize: 12 }}>{r.trend.ha_per_month > 0 ? '+' : ''}{fmt(r.trend.ha_per_month, 2)} ha a month · r² {r.trend.r2}</Text>}>
        {!data.length ? <Empty description="No land figures yet." /> : (
          <div style={{ width: '100%', height: 280 }}>
            <ResponsiveContainer><ComposedChart data={data} margin={{ top: 6, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="#eef2f6" vertical={false} /><XAxis dataKey="m" tick={axis} /><YAxis tick={axis} width={50} domain={[0, 'auto']} />
              <Tooltip formatter={(v, n) => (v == null ? '-' : `${fmt(v)} ha`)} labelFormatter={(l, p) => `${l} · clear view ${p?.[0]?.payload?.clear ?? '-'}%`} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line isAnimationActive={false} type="linear" dataKey="veg" name="Vegetation" stroke={OI[2]} strokeWidth={2} dot={false} connectNulls />
              <Line isAnimationActive={false} type="linear" dataKey="bare" name="Bare / disturbed (all months)" stroke={OI[3]} strokeWidth={2} strokeDasharray="4 4" dot={false} connectNulls />
              <Scatter isAnimationActive={false} dataKey="clearBare" name="Clear months (used for the trend)" fill={OI[3]} />
              <Line isAnimationActive={false} type="linear" dataKey="fit" name="Trend (straight line)" stroke={OI[7]} strokeWidth={2} dot={false} connectNulls />
              {r.site.permitted_ha ? <ReferenceLine y={r.site.permitted_ha} stroke={OI[0]} strokeDasharray="6 3" label={{ value: 'Permitted', fontSize: 11, fill: OI[0], position: 'insideTopRight' }} /> : null}
            </ComposedChart></ResponsiveContainer>
          </div>)}
        <Text type="secondary" style={{ fontSize: 12 }}>{d.notes.trend} Cloudy months (below {d.clear_min}% clear view) are shown dashed and left out of the trend.</Text>
      </Card>
      <Row gutter={12}>
        <Col xs={24} lg={12}>
          <Card style={card} title="Rehabilitation in the last year">
            {!r.rehab ? <Empty description="The change map is made after the first year of figures." /> : (
              <>
                <Row gutter={8}>
                  <Col span={8}><Statistic title="Newly disturbed (ha)" value={r.rehab.new_disturbed} precision={1} /></Col>
                  <Col span={8}><Statistic title="Rehabilitated (ha)" value={r.rehab.rehabilitated} precision={1} /></Col>
                  <Col span={8}><Statistic title="Rehabilitated per ha disturbed" value={r.rehab.ratio ?? '-'} precision={2} /></Col>
                </Row>
                <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8, marginBottom: 0 }}>Inside the boundary, same season a year apart, to {r.rehab.period_to}.{r.rehab.outside_new_disturbed ? ` Also ${fmt(r.rehab.outside_new_disturbed)} ha newly disturbed just outside the boundary.` : ''}</Paragraph>
              </>)}
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card style={card} title="Fires near the site (last 12 months)">
            {!r.fires.last_12_months ? <Text type="secondary">No fire hotspots within {r.site.fire_km} km in the last 12 months.</Text> : (
              <>
                <div style={{ width: '100%', height: 150 }}><ResponsiveContainer><BarChart data={r.fires.by_month.map((x) => ({ m: mon(x.month), n: x.n }))} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke="#eef2f6" vertical={false} /><XAxis dataKey="m" tick={axis} /><YAxis tick={axis} width={30} allowDecimals={false} /><Tooltip />
                  <Bar isAnimationActive={false} dataKey="n" name="Hotspots" fill={OI[1]} radius={[4, 4, 0, 0]} />
                </BarChart></ResponsiveContainer></div>
                <Text type="secondary" style={{ fontSize: 12 }}>{r.fires.last_12_months} hotspot(s); nearest {r.fires.nearest_m === 0 ? 'inside the site' : `${fmt((r.fires.nearest_m || 0) / 1000)} km from the boundary`}.</Text>
              </>)}
          </Card>
        </Col>
      </Row>
      {water.length > 1 && (
        <Card style={card} title="Water seen by radar (ha)">
          <div style={{ width: '100%', height: 220 }}><ResponsiveContainer><ComposedChart data={water} margin={{ top: 6, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid stroke="#eef2f6" vertical={false} /><XAxis dataKey="d" tick={axis} /><YAxis tick={axis} width={40} /><Tooltip formatter={(v) => `${fmt(v)} ha`} /><Legend wrapperStyle={{ fontSize: 12 }} />
            <Line isAnimationActive={false} dataKey="inside" name="Inside the boundary" stroke={OI[0]} strokeWidth={2} dot={{ r: 3 }} />
            <Line isAnimationActive={false} dataKey="outside" name={`Within ${r.site.buffer_m} m outside`} stroke={OI[5]} strokeWidth={2} dot={{ r: 3 }} />
          </ComposedChart></ResponsiveContainer></div>
          <Text type="secondary" style={{ fontSize: 12 }}>Sentinel-1 radar sees through cloud. A sudden rise outside the boundary can mean flooding or a discharge: check it on the ground.</Text>
        </Card>
      )}
    </>
  );
}

function AlertAnalysis({ d }) {
  const a = d.alerts;
  const kinds = a.by_kind.map((k) => k.kind);
  const names = Object.fromEntries(a.by_kind.map((k) => [k.kind, k.kind_text]));
  return (
    <>
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        {[['Alerts, 12 months', a.total], ['Still open', a.open], ['Closed with an action', a.with_action],
          ['Median time to review (h)', a.median_hours_to_review ?? '-'], ['Reviewed within 24 h', a.reviewed_within_24h_pct != null ? `${a.reviewed_within_24h_pct}%` : '-']].map(([l, v]) => (
          <Col key={l} xs={12} md={8} lg={4}><Card size="small" style={{ borderRadius: 12 }}><Statistic title={l} value={v} /></Card></Col>))}
      </Row>
      <Card style={card} title="Alerts by month and type">
        {!a.by_month.length ? <Empty description="No satellite alerts in the last 12 months." /> : (
          <div style={{ width: '100%', height: 260 }}><ResponsiveContainer><BarChart data={a.by_month.map((x) => ({ ...x, m: mon(x.month) }))} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid stroke="#eef2f6" vertical={false} /><XAxis dataKey="m" tick={axis} /><YAxis tick={axis} width={30} allowDecimals={false} /><Tooltip /><Legend wrapperStyle={{ fontSize: 12 }} />
            {kinds.map((k, i) => <Bar key={k} isAnimationActive={false} dataKey={k} name={names[k]} stackId="a" fill={OI[i % OI.length]} radius={i === kinds.length - 1 ? [4, 4, 0, 0] : undefined} />)}
          </BarChart></ResponsiveContainer></div>)}
      </Card>
      <Card style={card} title="By type">
        <Table size="small" rowKey="kind" pagination={false} dataSource={a.by_kind} columns={[{ title: 'Type', dataIndex: 'kind_text' }, { title: 'Alerts', dataIndex: 'n' }]} />
      </Card>
    </>
  );
}

function Ground({ d }) {
  const rows = d.sites.filter((r) => r.insar.length || r.tsf);
  if (!rows.length) return <Empty description="No tailings facilities or sites with ground movement (InSAR) yet. Switch it on when you add or edit a mine or tailings site." />;
  const all = {};
  rows.forEach((r) => r.insar.forEach((x) => { all[x.to] = { ...(all[x.to] || { d: dayjs(x.to).format('D MMM YY') }), [r.site.name]: x.cum_mm }; }));
  const chart = Object.keys(all).sort().map((k) => all[k]);
  const named = rows.filter((r) => r.insar.length);
  return (
    <>
      {chart.length > 1 && (
        <Card style={card} title="Cumulative ground movement, median of each site (mm)">
          <div style={{ width: '100%', height: 260 }}><ResponsiveContainer><ComposedChart data={chart} margin={{ top: 6, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid stroke="#eef2f6" vertical={false} /><XAxis dataKey="d" tick={axis} /><YAxis tick={axis} width={40} /><Tooltip formatter={(v) => `${fmt(v)} mm`} /><Legend wrapperStyle={{ fontSize: 12 }} />
            <ReferenceLine y={0} stroke="#999" />
            {named.map((r, i) => <Line key={r.site.id} isAnimationActive={false} dataKey={r.site.name} stroke={OI[i % OI.length]} strokeWidth={2} dot={{ r: 3 }} connectNulls />)}
          </ComposedChart></ResponsiveContainer></div>
          <Text type="secondary" style={{ fontSize: 12 }}>Along the radar's line of sight; negative is away from the satellite (for example settling). Alerts follow each site's rule.</Text>
        </Card>
      )}
      <Card style={card} title="Facilities and pit walls">
        <Table size="small" rowKey={(r) => r.site.id} dataSource={rows} pagination={false} scroll={{ x: 700 }} columns={[
          { title: 'Site', key: 'n', render: (_, r) => <b>{r.site.name}</b> },
          { title: 'Latest pair', key: 'l', render: (_, r) => { const x = r.insar[r.insar.length - 1]; return x ? `median ${fmt(x.median_mm)} mm · up to ${fmt(x.max_mm)} mm · ${fmt(x.moving_ha)} ha moving` : <Text type="secondary">waiting for radar pairs</Text>; } },
          { title: 'Cumulative (mm)', key: 'c', render: (_, r) => (r.insar.length ? fmt(r.insar[r.insar.length - 1].cum_mm) : '-') },
          { title: 'Consequence class', key: 'k', render: (_, r) => (r.tsf?.consequence ? <Tag>{r.tsf.consequence.replace('_', ' ')}</Tag> : '-') },
          { title: 'Next dam safety review', key: 'dsr', render: (_, r) => (r.tsf?.next_dsr_due ? <span style={{ color: dayjs(r.tsf.next_dsr_due).isBefore(dayjs()) ? '#cf1322' : undefined }}>{r.tsf.next_dsr_due}</span> : '-') },
          { title: 'Open alerts', dataIndex: 'open_alerts', key: 'o' },
        ]} />
      </Card>
    </>
  );
}

export default function SatelliteAnalytics({ view = 'portfolio', kinds, title, compact = false }) {
  const history = useHistory();
  const [d, e] = useAnalytics(kinds);
  const [siteId, setSiteId] = useState(null);
  if (e) return <Alert type="warning" showIcon message={e} />;
  if (!d) return <Skeleton active />;
  const open = (id) => history.push(`${SAT_PATH}&site=${id}`);
  return (
    <div data-testid={`sat-analytics-${view}`}>
      {(title || compact) && (
        <Space style={{ justifyContent: 'space-between', width: '100%', marginBottom: 8 }} wrap>
          <Title level={4} style={{ margin: 0 }}><GlobalOutlined /> {title || 'Satellite monitoring'}</Title>
          <Button onClick={() => history.push(SAT_PATH)}>Open satellite monitoring</Button>
        </Space>
      )}
      {!d.sites.length ? (
        <Empty description={kinds?.length ? 'No satellite sites of this type yet. Draw the boundary in Environmental > Satellite.' : 'No satellite sites yet.'}>
          <Button type="primary" onClick={() => history.push(SAT_PATH)}>Add a site</Button>
        </Empty>
      ) : view === 'trends' ? <Trends d={d} siteId={siteId} setSiteId={setSiteId} />
        : view === 'alerts' ? <AlertAnalysis d={d} />
          : view === 'ground' ? <Ground d={d} />
            : <Portfolio d={d} onOpen={open} />}
      {compact && d.sites.length > 0 && <Paragraph type="secondary" style={{ fontSize: 12 }}>Trends, alert analysis and ground movement: Environmental &gt; Satellite.</Paragraph>}
    </div>
  );
}
