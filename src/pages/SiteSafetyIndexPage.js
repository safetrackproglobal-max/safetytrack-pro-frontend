// Site safety index (2026-12-21): the conditions that come before harm, per site and cycle. Data: GET /api/site-index
// (app.py SITE SAFETY INDEX). Fixed rules and weights shown on the page; "not enough data" instead of a misleading score.
// Charts: one axis each; site lines in Okabe-Ito order by site, a weakening site drawn thicker in vermillion, and every
// state written as a word next to the number.
import React, { useEffect, useMemo, useState } from 'react';
import { useHistory } from 'react-router-dom';
import { Alert, Button, Card, Col, Empty, Row, Segmented, Select, Skeleton, Space, Statistic, Table, Tag, Typography } from 'antd';
import { FallOutlined, LineChartOutlined, RiseOutlined } from '@ant-design/icons';
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { apiGet } from '../services/api';
import { needParts } from '../services/replyShape';
import RiskForecastCard from '../components/siteIndex/RiskForecastCard';

const { Title, Text, Paragraph } = Typography;
const OI = ['#0072B2', '#009E73', '#E69F00', '#56B4E9', '#CC79A7', '#F0E442', '#000000'];
const WEAK = '#D55E00';
const STATE = { weakening: { color: 'red', text: 'Conditions weakening' }, steady: { color: 'blue', text: 'Steady' }, improving: { color: 'green', text: 'Improving' },
  not_enough_data: { color: 'default', text: 'Not enough data' } };
const axis = { fontSize: 12, fill: '#55697f' };
const card = { borderRadius: 12, marginBottom: 12 };
const fmt = (v, d = 0) => (typeof v === 'number' ? v.toLocaleString(undefined, { maximumFractionDigits: d }) : '-');
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Could not load the site safety index';
const cellColour = (v) => (v == null ? '#eef2f6' : v >= 85 ? '#009E73' : v >= 70 ? '#56B4E9' : v >= 50 ? '#E69F00' : '#D55E00');

export default function SiteSafetyIndexPage() {
  const history = useHistory();
  const [cycle, setCycle] = useState('week');
  const [d, setD] = useState(null);
  const [e, setE] = useState('');
  const [sel, setSel] = useState(null);
  useEffect(() => { setD(null); apiGet(`/site-index?cycle=${cycle}`).then((r) => { setD(needParts(r.data, 'sites', 'cycles', 'company', 'parts')); setE(''); }).catch((x) => setE(err(x))); }, [cycle]);
  const named = useMemo(() => (d?.sites || []).filter((s) => s.key !== '_none'), [d]);
  const colour = useMemo(() => Object.fromEntries(named.map((s, i) => [s.key, s.state === 'weakening' ? WEAK : OI[i % OI.length]])), [named]);
  if (e) return <div style={{ padding: 16 }}><Alert type="warning" showIcon message={e} /></div>;
  if (!d) return <div style={{ padding: 16 }}><Skeleton active /></div>;
  const cur = named.find((s) => s.key === sel) || named[0];
  const lineRows = d.cycles.map((c, i) => ({ c, ...Object.fromEntries(named.map((s) => [s.key, s.series[i].index])), company: d.company[i].index }));
  const latestRows = named.filter((s) => s.latest != null).map((s) => ({ name: s.name, v: s.latest, key: s.key, lab: `${fmt(s.latest)}${s.change != null ? ` (${s.change > 0 ? '+' : ''}${fmt(s.change)})` : ''}` }));
  const drop = cur && cur.latest != null ? d.parts.map((p) => {
    const last = cur.series[cur.series.length - 1].parts[p.key];
    const base = (() => { const xs = cur.series.slice(0, -1).map((x) => x.parts[p.key]).filter((v) => v != null).slice(-4); return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null; })();
    return { name: p.name, now: last, base, diff: last != null && base != null ? Math.round((last - base) * 10) / 10 : null };
  }).filter((x) => x.diff != null) : [];
  const weak = named.filter((s) => s.state === 'weakening');
  return (
    <div style={{ padding: 16, maxWidth: 1400, margin: '0 auto' }} data-testid="site-index">
      <div style={{ borderLeft: '6px solid #0072B2', paddingLeft: 12, marginBottom: 12 }}>
        <Title level={2} style={{ margin: 0 }}><LineChartOutlined /> Site safety index</Title>
        <Text type="secondary">The conditions that come before harm, site by site: controls in place, inspections, permits, actions on time, reporting, incidents and weather.</Text>
      </div>
      <Space wrap style={{ marginBottom: 12 }}>
        <Segmented value={cycle} onChange={setCycle} options={[{ value: 'week', label: 'Weekly' }, { value: 'month', label: 'Monthly' }]} />
        <Text type="secondary" style={{ fontSize: 12 }}>{d.note}</Text>
      </Space>
      {!d.has_places ? (
        <Card style={card}><Empty description="Add your sites first (Environmental > Rain and flood planning, or satellite sites). Records are linked to a site by the words in their location.">
          <Button type="primary" onClick={() => history.push('/environmental-management?tab=flood-plan')}>Add sites</Button></Empty></Card>
      ) : (<>
        {weak.length > 0 && <Alert type="error" showIcon style={{ marginBottom: 12 }} data-testid="ssi-weak"
          message={`${weak.length} site(s) with conditions weakening: ${weak.map((s) => `${s.name} ${fmt(s.latest)}${s.baseline != null ? ` (usually ${fmt(s.baseline)})` : ''}`).join(', ')}`}
          description={weak[0].drivers.length ? `Main reasons at ${weak[0].name}: ${weak[0].drivers.map((x) => `${x.name} ${fmt(x.from)} → ${fmt(x.to)}`).join('; ')}.` : null} />}
        <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
          {named.map((s) => (
            <Col xs={12} md={8} lg={6} key={s.key}>
              <Card size="small" hoverable onClick={() => setSel(s.key)} style={{ borderRadius: 12, borderTop: `4px solid ${colour[s.key]}`, background: cur?.key === s.key ? '#f0f7ff' : undefined }}>
                <Statistic title={s.name} value={s.latest ?? '-'} suffix={s.latest != null ? '/ 100' : ''}
                  prefix={s.baseline != null ? (s.latest < s.baseline - 2 ? <FallOutlined style={{ color: WEAK }} /> : <RiseOutlined style={{ color: '#009E73' }} />) : null} />
                <Tag color={STATE[s.state].color}>{STATE[s.state].text}</Tag>
                {s.baseline != null && <div style={{ fontSize: 12, color: '#55697f' }}>{s.latest - s.baseline >= 0 ? `${fmt(s.latest - s.baseline)} above` : `${fmt(s.baseline - s.latest)} below`} its usual {fmt(s.baseline)} · {s.change > 0 ? '+' : ''}{fmt(s.change)} since last cycle</div>}
              </Card>
            </Col>))}
        </Row>
        <Card style={card} title="Safety index by site, each cycle">
          <div style={{ width: '100%', height: 300 }}><ResponsiveContainer><LineChart data={lineRows} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
            <CartesianGrid stroke="#eef2f6" vertical={false} /><XAxis dataKey="c" tick={axis} /><YAxis tick={axis} width={36} domain={[0, 100]} />
            <Tooltip formatter={(v, n) => [v == null ? 'not enough data' : `${fmt(v)} / 100`, n]} /><Legend wrapperStyle={{ fontSize: 12 }} />
            <ReferenceLine y={70} stroke="#bfc8d2" strokeDasharray="4 4" label={{ value: 'watch below 70', fontSize: 11, fill: '#55697f', position: 'insideBottomRight' }} />
            {named.map((s) => <Line key={s.key} isAnimationActive={false} type="linear" dataKey={s.key} name={`${s.name}${s.state === 'weakening' ? ' (weakening)' : ''}`}
              stroke={colour[s.key]} strokeWidth={s.state === 'weakening' ? 3.5 : 2} dot={{ r: s.state === 'weakening' ? 5 : 3 }} connectNulls />)}
            <Line isAnimationActive={false} type="linear" dataKey="company" name="All sites (mean)" stroke="#8c98a4" strokeDasharray="5 5" strokeWidth={1.5} dot={false} connectNulls />
          </LineChart></ResponsiveContainer></div>
          <Text type="secondary" style={{ fontSize: 12 }}>Gaps in a line are cycles with not enough recorded data (under 40% of the weight).</Text>
        </Card>
        <Row gutter={12}>
          <Col xs={24} xl={10}>
            <Card style={card} title="Latest index by site (change since last cycle)">
              {!latestRows.length ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No site has enough data yet." /> : (
                <div style={{ width: '100%', height: Math.max(170, latestRows.length * 42 + 40) }}><ResponsiveContainer><BarChart data={latestRows} layout="vertical" margin={{ top: 4, right: 90, left: 8, bottom: 0 }}>
                  <CartesianGrid stroke="#eef2f6" horizontal={false} /><XAxis type="number" domain={[0, 100]} tick={axis} /><YAxis type="category" dataKey="name" tick={axis} width={140} />
                  <Tooltip formatter={(v) => `${fmt(v)} / 100`} />
                  <Bar isAnimationActive={false} dataKey="v" name="Index" barSize={18} radius={[0, 4, 4, 0]}>
                    {latestRows.map((r) => <Cell key={r.key} fill={colour[r.key]} />)}
                    <LabelList dataKey="lab" position="right" style={{ fontSize: 11, fill: '#55697f' }} />
                  </Bar>
                </BarChart></ResponsiveContainer></div>)}
            </Card>
          </Col>
          <Col xs={24} xl={14}>
            <Card style={card} title={<Space wrap>What moved the index at<Select size="small" value={cur?.key} onChange={setSel} style={{ minWidth: 170 }} options={named.map((s) => ({ value: s.key, label: s.name }))} /><Text type="secondary" style={{ fontSize: 12 }}>this cycle against the site's own baseline</Text></Space>}>
              {!drop.length ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Needs two cycles with data." /> : (
                <div style={{ width: '100%', height: Math.max(170, drop.length * 36 + 40) }}><ResponsiveContainer><BarChart data={drop} layout="vertical" margin={{ top: 4, right: 40, left: 8, bottom: 0 }}>
                  <CartesianGrid stroke="#eef2f6" horizontal={false} /><XAxis type="number" tick={axis} /><YAxis type="category" dataKey="name" tick={axis} width={190} />
                  <ReferenceLine x={0} stroke="#8c98a4" />
                  <Tooltip formatter={(v, n, p) => [`${v > 0 ? '+' : ''}${fmt(v, 1)} points (now ${fmt(p.payload.now)}, baseline ${fmt(p.payload.base)})`, 'Change']} />
                  <Bar isAnimationActive={false} dataKey="diff" name="Change" barSize={16}>{drop.map((x) => <Cell key={x.name} fill={x.diff < 0 ? WEAK : '#009E73'} />)}</Bar>
                </BarChart></ResponsiveContainer></div>)}
              {cur && (cur.drivers.length > 0 || cur.weakest.length > 0) && (
                <div style={{ marginTop: 6 }}>
                  {[...cur.drivers, ...cur.weakest.filter((w) => !cur.drivers.some((x) => x.part === w.part))].slice(0, 4).map((x) => (
                    <div key={x.part} style={{ fontSize: 13, marginBottom: 4 }}><Tag color="red">{x.name}</Tag>{x.action} <Button size="small" type="link" onClick={() => history.push(x.link)}>Open</Button></div>))}
                </div>)}
            </Card>
          </Col>
        </Row>
        <Card style={card} title="Parts of the index by site, latest cycle">
          <div style={{ overflowX: 'auto' }}>
            <table style={{ borderCollapse: 'separate', borderSpacing: 3, minWidth: 760, width: '100%' }} data-testid="ssi-grid">
              <thead><tr><th style={{ textAlign: 'left', fontSize: 12, color: '#55697f' }}>Site</th>
                {d.parts.map((p) => <th key={p.key} style={{ fontSize: 12, color: '#55697f', fontWeight: 600 }}>{p.name}<div style={{ fontWeight: 400 }}>weight {p.weight}</div></th>)}</tr></thead>
              <tbody>{(d.sites || []).map((s) => {
                const last = s.series[s.series.length - 1];
                return (<tr key={s.key}><td style={{ fontWeight: 600, fontSize: 13 }}>{s.name}</td>
                  {d.parts.map((p) => { const v = last.parts[p.key]; return <td key={p.key} title={d.rules[p.key]} style={{ background: cellColour(v), color: v == null ? '#8c98a4' : '#fff', textAlign: 'center', borderRadius: 6, padding: '6px 2px', fontWeight: 700 }}>{v == null ? 'no data' : fmt(v)}</td>; })}</tr>);
              })}</tbody>
            </table>
          </div>
          <Space wrap size={10} style={{ marginTop: 6, fontSize: 12 }}>
            {[['#009E73', '85 and over'], ['#56B4E9', '70-84'], ['#E69F00', '50-69'], ['#D55E00', 'under 50'], ['#eef2f6', 'no data']].map(([c, l]) => <span key={l}><span style={{ display: 'inline-block', width: 12, height: 12, background: c, borderRadius: 2, marginRight: 4, verticalAlign: -2 }} />{l}</span>)}
          </Space>
        </Card>
        <RiskForecastCard style={card} />
        <Card style={card} title="How the index is worked out">
          <Table size="small" pagination={false} rowKey="key" dataSource={d.parts}
            columns={[{ title: 'Part', dataIndex: 'name' }, { title: 'Weight', dataIndex: 'weight', width: 80 }, { title: 'Rule (0-100, higher is better)', key: 'r', render: (_, p) => d.rules[p.key] },
              { title: '', key: 'o', width: 80, render: (_, p) => <Button size="small" type="link" onClick={() => history.push(p.link)}>Open</Button> }]} />
          <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>The index is the weighted mean of the parts that have data in the cycle. "Weakening": 10 points or more down since the last cycle, 15 or more below the site's own baseline, or three falls in a row. Records are linked to a site by the site's words in their location; the rest show as Unassigned.</Paragraph>
        </Card>
      </>)}
    </div>
  );
}
