// Satellite analytics (2026-12-17, extended 2026-12-19): portfolio, trends, alert analysis and ground movement across all
// sites. Used in Environmental > Satellite and in the industry workspaces (filtered by site type). Data: GET
// /api/satellite/analytics, worked out from stored satellite results only.
// Charts: one axis each, Okabe-Ito colours in fixed order; differences are drawn as diverging bars around zero
// (growth of bare ground vermillion, recovery green), every series named in a legend.
import React, { useEffect, useMemo, useState } from 'react';
import { useHistory } from 'react-router-dom';
import { Alert, Button, Card, Col, Empty, Row, Segmented, Select, Skeleton, Space, Statistic, Table, Tag, Tooltip as AntTip, Typography } from 'antd';
import { GlobalOutlined } from '@ant-design/icons';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ComposedChart, ErrorBar, LabelList, Legend, Line, ReferenceLine, ResponsiveContainer, Scatter, Tooltip, XAxis, YAxis } from 'recharts';
import { apiGet } from '../../services/api';
import dayjs from 'dayjs';

const { Text, Paragraph, Title } = Typography;
const OI = ['#0072B2', '#E69F00', '#009E73', '#D55E00', '#CC79A7', '#56B4E9', '#F0E442', '#000000'];
const UP = '#D55E00';          // more bare ground / worse
const DOWN = '#009E73';        // recovery / better
const axis = { fontSize: 12, fill: '#55697f' };
const card = { borderRadius: 12, marginBottom: 12 };
const fmt = (v, d = 1) => (typeof v === 'number' ? v.toLocaleString(undefined, { maximumFractionDigits: d }) : '-');
const sign = (v, d = 1) => (typeof v === 'number' ? `${v > 0 ? '+' : ''}${fmt(v, d)}` : '-');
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
const ChartCard = ({ title, extra, note, height = 240, empty, children }) => (
  <Card style={card} title={<span style={{ fontSize: 14 }}>{title}</span>} extra={extra}>
    {empty ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={empty} /> : <div style={{ width: '100%', height }}><ResponsiveContainer>{children}</ResponsiveContainer></div>}
    {note && <Text type="secondary" style={{ fontSize: 12 }}>{note}</Text>}
  </Card>
);
const grid = <CartesianGrid stroke="#eef2f6" vertical={false} />;
const legend = <Legend wrapperStyle={{ fontSize: 12 }} />;

// ------------------------------------------------------------------------------------------------ portfolio
function Portfolio({ d, onOpen }) {
  const t = d.totals;
  const chart = d.sites.filter((r) => r.bare_now != null).map((r) => ({ name: r.site.name, bare: r.bare_now, permitted: r.site.permitted_ha }));
  const changeRows = d.sites.filter((r) => r.rehab).map((r) => ({ name: r.site.name, dist: r.rehab.new_disturbed, rehab: -(r.rehab.rehabilitated || 0),
    out: r.rehab.outside_new_disturbed || 0, net: (r.rehab.new_disturbed || 0) - (r.rehab.rehabilitated || 0) }));
  const mix = d.sites.filter((r) => r.land.length).map((r) => {
    const x = r.land[r.land.length - 1];
    const tot = (x.bare || 0) + (x.sparse || 0) + (x.dense || 0) + (x.water || 0) || 1;
    return { name: r.site.name, bare: (100 * (x.bare || 0)) / tot, sparse: (100 * (x.sparse || 0)) / tot, dense: (100 * (x.dense || 0)) / tot, water: (100 * (x.water || 0)) / tot };
  });
  const riskRows = d.sites.filter((r) => r.risk_points).map((r) => ({ name: r.site.name, pts: r.risk_points, why: r.risk.map((x) => `+${x.points} ${x.why}`).join('; ') }));
  const h = (n) => Math.max(170, n * 44 + 50);
  return (
    <>
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        {[['Sites watched', t.sites], ['Area watched (ha)', t.area_ha], ['Bare / disturbed now (ha)', t.bare_ha], ['Rehabilitated in a year (ha)', t.rehabilitated_ha],
          ['Newly disturbed in a year (ha)', t.new_disturbed_ha], ['Open alerts', t.open_alerts]].map(([l, v]) => (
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
            { title: 'Trend (ha / year)', key: 't', render: (_, r) => (r.trend ? <AntTip title={`Straight line through ${r.trend.months_used} clear months, fit r² ${r.trend.r2}`}><span style={{ color: r.trend.ha_per_year > 0 ? UP : DOWN }}>{sign(r.trend.ha_per_year)}</span></AntTip> : <Text type="secondary">too few clear months</Text>) },
            { title: 'Year on year', key: 'y', render: (_, r) => { const y = (r.years || []).filter((x) => x.bare_change_pct != null).slice(-1)[0]; return y ? <span style={{ color: y.bare_change_pct > 0 ? UP : DOWN }}>{sign(y.bare_change_pct)}% ({y.year})</span> : '-'; } },
            { title: 'Flood risk', key: 'fl', render: (_, r) => (r.flood?.latest_level ? <Tag color={{ low: 'green', medium: 'orange', high: 'red' }[r.flood.latest_level]}>{r.flood.latest_level}</Tag> : '-') },
            { title: 'Ground (mm/yr)', key: 'g', render: (_, r) => (r.insar_rate ? <span>{sign(r.insar_rate.rate_mm_yr)} ± {fmt(r.insar_rate.se_mm_yr)}</span> : '-') },
            { title: 'Open alerts', dataIndex: 'open_alerts', key: 'o' },
            { title: 'Data quality', key: 'q', render: (_, r) => (r.months ? <AntTip title="Months with at least 60% clear view (cloud-free) out of months measured"><span>{r.clear_months} / {r.months} clear</span></AntTip> : '-') },
          ]} />
      </Card>
      <Row gutter={12}>
        <Col xs={24} xl={12}>
          <ChartCard title="Bare / disturbed ground against the permitted area (ha)" height={h(chart.length)} empty={!chart.length && 'No land figures yet.'}>
            <BarChart data={chart} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
              <CartesianGrid stroke="#eef2f6" horizontal={false} /><XAxis type="number" tick={axis} /><YAxis type="category" dataKey="name" tick={axis} width={130} />
              <Tooltip formatter={(v) => `${fmt(v)} ha`} />{legend}
              <Bar isAnimationActive={false} dataKey="bare" name="Bare / disturbed now" fill={UP} radius={[0, 4, 4, 0]} barSize={14} />
              <Bar isAnimationActive={false} dataKey="permitted" name="Permitted" fill={OI[0]} radius={[0, 4, 4, 0]} barSize={14} />
            </BarChart>
          </ChartCard>
        </Col>
        <Col xs={24} xl={12}>
          <ChartCard title="Change in the last year by site (ha)" height={h(changeRows.length)} empty={!changeRows.length && 'The yearly change map comes after the first year of figures.'}
            note="Right of zero: newly disturbed (inside, and just outside the boundary). Left of zero: rehabilitated / regrown inside.">
            <BarChart data={changeRows} layout="vertical" stackOffset="sign" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
              <CartesianGrid stroke="#eef2f6" horizontal={false} /><XAxis type="number" tick={axis} tickFormatter={(v) => fmt(Math.abs(v), 0)} /><YAxis type="category" dataKey="name" tick={axis} width={130} />
              <Tooltip formatter={(v, n) => [`${fmt(Math.abs(v))} ha`, n]} />{legend}<ReferenceLine x={0} stroke="#8c98a4" />
              <Bar isAnimationActive={false} dataKey="dist" name="Newly disturbed inside" stackId="c" fill={UP} barSize={16} />
              <Bar isAnimationActive={false} dataKey="out" name="Newly disturbed outside" stackId="c" fill={OI[1]} barSize={16} />
              <Bar isAnimationActive={false} dataKey="rehab" name="Rehabilitated inside" stackId="c" fill={DOWN} barSize={16} />
            </BarChart>
          </ChartCard>
        </Col>
        <Col xs={24} xl={12}>
          <ChartCard title="Land cover inside each site now (% of the clear view)" height={h(mix.length)} empty={!mix.length && 'No land figures yet.'}>
            <BarChart data={mix} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
              <CartesianGrid stroke="#eef2f6" horizontal={false} /><XAxis type="number" domain={[0, 100]} tick={axis} unit="%" /><YAxis type="category" dataKey="name" tick={axis} width={130} />
              <Tooltip formatter={(v) => `${fmt(v, 0)}%`} />{legend}
              <Bar isAnimationActive={false} dataKey="bare" name="Bare / disturbed" stackId="m" fill={UP} barSize={16} />
              <Bar isAnimationActive={false} dataKey="sparse" name="Sparse vegetation" stackId="m" fill={OI[1]} barSize={16} />
              <Bar isAnimationActive={false} dataKey="dense" name="Dense vegetation" stackId="m" fill={DOWN} barSize={16} />
              <Bar isAnimationActive={false} dataKey="water" name="Water" stackId="m" fill={OI[0]} barSize={16} />
            </BarChart>
          </ChartCard>
        </Col>
        <Col xs={24} xl={12}>
          <ChartCard title="What needs attention, points per site" height={h(riskRows.length)} empty={!riskRows.length && 'Nothing open at any site.'} note={d.notes.risk}>
            <BarChart data={riskRows} layout="vertical" margin={{ top: 4, right: 24, left: 8, bottom: 0 }}>
              <CartesianGrid stroke="#eef2f6" horizontal={false} /><XAxis type="number" allowDecimals={false} tick={axis} /><YAxis type="category" dataKey="name" tick={axis} width={130} />
              <Tooltip formatter={(v, n, p) => [`${v} points: ${p.payload.why}`, 'Needs attention']} />
              <Bar isAnimationActive={false} dataKey="pts" name="Points" radius={[0, 4, 4, 0]} barSize={16} label={{ position: 'right', fontSize: 11, fill: '#55697f' }}>
                {riskRows.map((r) => <Cell key={r.name} fill={r.pts >= 5 ? '#cf1322' : r.pts >= 2 ? OI[1] : DOWN} />)}
              </Bar>
            </BarChart>
          </ChartCard>
        </Col>
      </Row>
    </>
  );
}

// ------------------------------------------------------------------------------------------------ trends (one site)
function Trends({ d, siteId, setSiteId }) {
  // open on the chosen site, else the one with the most satellite history (a new site has nothing to chart yet)
  const r = d.sites.find((x) => x.site.id === siteId) || [...d.sites].sort((x, y) => (y.land.length + (y.years || []).length) - (x.land.length + (x.years || []).length))[0];
  const [cover, setCover] = useState('ha');
  const data = useMemo(() => {
    if (!r) return [];
    const fit = Object.fromEntries((r.trend?.line || []).map((x) => [x.month, x.fit]));
    return r.land.map((x) => ({ m: mon(x.month), bare: x.bare, veg: (x.sparse || 0) + (x.dense || 0), clearBare: (x.clear_pct || 0) >= d.clear_min ? x.bare : null,
      fit: fit[x.month] != null ? Math.max(0, fit[x.month]) : null, clear: x.clear_pct }));
  }, [r, d.clear_min]);
  const steps = useMemo(() => {            // month on month, clear months only
    if (!r) return [];
    const clear = r.land.filter((x) => (x.clear_pct || 0) >= d.clear_min && x.bare != null);
    return clear.slice(1).map((x, i) => ({ m: mon(x.month), diff: Math.round((x.bare - clear[i].bare) * 100) / 100, from: mon(clear[i].month) }));
  }, [r, d.clear_min]);
  const yoy = useMemo(() => {              // same month a year earlier
    if (!r) return [];
    const by = Object.fromEntries(r.land.map((x) => [x.month, x]));
    return r.land.filter((x) => by[`${Number(x.month.slice(0, 4)) - 1}${x.month.slice(4)}`]).map((x) => {
      const p = by[`${Number(x.month.slice(0, 4)) - 1}${x.month.slice(4)}`];
      return { m: dayjs(`${x.month}-01`).format('MMM'), now: x.bare, before: p.bare, diff: Math.round(((x.bare || 0) - (p.bare || 0)) * 100) / 100, y0: p.month.slice(0, 4), y1: x.month.slice(0, 4) };
    });
  }, [r]);
  const mix = useMemo(() => (r ? r.land.map((x) => {
    const tot = cover === 'pct' ? ((x.bare || 0) + (x.sparse || 0) + (x.dense || 0) + (x.water || 0)) || 1 : 100;
    const k = (v) => Math.round(((v || 0) * 100) / tot) / 100 * (cover === 'pct' ? 100 : 1);
    return { m: mon(x.month), bare: k(x.bare), sparse: k(x.sparse), dense: k(x.dense), water: k(x.water) };
  }) : []), [r, cover]);
  if (!r) return <Empty description="No sites yet." />;
  const inout = r.land.map((x) => ({ m: mon(x.month), inside: x.bare, outside: x.out_bare }));
  const water = r.water.map((w) => ({ d: dayjs(w.to).format('D MMM'), inside: w.inside, outside: w.outside, base: w.baseline, diff: Math.round((((w.inside || 0) + (w.outside || 0)) - (w.baseline || 0)) * 100) / 100 }));
  const changes = (r.changes || []).map((c) => ({ p: dayjs(c.to).format('MMM YY'), dist: c.inside.new_disturbed, rehab: -(c.inside.rehabilitated || 0), thin: c.inside.vegetation_thinned,
    outd: c.outside.new_disturbed, wnew: c.inside.new_water, wlost: -(c.inside.water_lost || 0) }));
  const years = (r.years || []).map((y) => ({ y: String(y.year), bare: y.bare, veg: (y.sparse || 0) + (y.dense || 0), pct: y.bare_change_pct, lab: y.bare_change_pct != null ? `${y.bare_change_pct > 0 ? '+' : ''}${Math.round(y.bare_change_pct)}%` : '' }));
  const flood = (r.flood?.by_month || []).map((x) => ({ m: mon(x.month), medium: x.medium, high: x.high }));
  const fhist = (r.flood?.history || []).map((h) => ({ d: dayjs(h.date).format('D MMM'), lvl: { low: 1, medium: 2, high: 3 }[h.level] || 0, level: h.level, rain: h.rain_72h, peak: h.peak_pct }));
  return (
    <>
      <Space wrap style={{ marginBottom: 12 }}>
        <Select style={{ minWidth: 240 }} value={r.site.id} onChange={setSiteId} options={d.sites.map((x) => ({ value: x.site.id, label: `${x.site.name}${x.land.length ? '' : ' (no figures yet)'}` }))} />
        <Text type="secondary">{r.site.kind_text} · {fmt(r.site.area_ha)} ha{r.site.permitted_ha ? ` · permitted ${fmt(r.site.permitted_ha)} ha` : ''}</Text>
      </Space>
      {r.forecast && <Alert style={{ marginBottom: 12 }} type={r.forecast.state === 'over' ? 'error' : r.forecast.state === 'reach' && r.forecast.months <= 12 ? 'warning' : 'info'} showIcon message={r.forecast.text} />}
      <ChartCard title="Bare / disturbed ground and its trend (ha)" height={280} empty={!data.length && 'No land figures yet.'}
        extra={r.trend && <Text type="secondary" style={{ fontSize: 12 }}>{sign(r.trend.ha_per_month, 2)} ha a month · r² {r.trend.r2}</Text>}
        note={`${d.notes.trend} Cloudy months (below ${d.clear_min}% clear view) are dashed and left out of the trend.`}>
        <ComposedChart data={data} margin={{ top: 6, right: 12, left: 0, bottom: 0 }}>
          {grid}<XAxis dataKey="m" tick={axis} /><YAxis tick={axis} width={50} domain={[0, 'auto']} />
          <Tooltip formatter={(v) => (v == null ? '-' : `${fmt(v)} ha`)} labelFormatter={(l, p) => `${l} · clear view ${p?.[0]?.payload?.clear ?? '-'}%`} />{legend}
          <Line isAnimationActive={false} type="linear" dataKey="veg" name="Vegetation" stroke={OI[2]} strokeWidth={2} dot={false} connectNulls />
          <Line isAnimationActive={false} type="linear" dataKey="bare" name="Bare / disturbed (all months)" stroke={UP} strokeWidth={2} strokeDasharray="4 4" dot={false} connectNulls />
          <Scatter isAnimationActive={false} dataKey="clearBare" name="Clear months (used for the trend)" fill={UP} />
          <Line isAnimationActive={false} type="linear" dataKey="fit" name="Trend (straight line)" stroke={OI[7]} strokeWidth={2} dot={false} connectNulls />
          {r.site.permitted_ha ? <ReferenceLine y={r.site.permitted_ha} stroke={OI[0]} strokeDasharray="6 3" label={{ value: 'Permitted', fontSize: 11, fill: OI[0], position: 'insideTopRight' }} /> : null}
        </ComposedChart>
      </ChartCard>
      <Row gutter={12}>
        <Col xs={24} xl={12}>
          <ChartCard title="Change from the previous clear month (ha of bare ground)" empty={steps.length < 1 && 'Needs two clear months.'}
            note="Above zero: more bare ground than the month before; below: less (regrowth or rehabilitation). Cloudy months are skipped.">
            <BarChart data={steps} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
              {grid}<XAxis dataKey="m" tick={axis} /><YAxis tick={axis} width={44} /><ReferenceLine y={0} stroke="#8c98a4" />
              <Tooltip formatter={(v, n, p) => [`${sign(v)} ha since ${p.payload.from}`, 'Change']} />
              <Bar isAnimationActive={false} dataKey="diff" name="Change" radius={[3, 3, 3, 3]}>{steps.map((x) => <Cell key={x.m} fill={x.diff > 0 ? UP : DOWN} />)}</Bar>
            </BarChart>
          </ChartCard>
        </Col>
        <Col xs={24} xl={12}>
          <ChartCard title="Same month, a year apart (ha of bare ground)" empty={!yoy.length && 'Needs 13 months of figures.'}
            note="Each month against the same month a year earlier, so seasons do not mislead.">
            <BarChart data={yoy} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
              {grid}<XAxis dataKey="m" tick={axis} /><YAxis tick={axis} width={44} />
              <Tooltip formatter={(v, n, p) => [`${fmt(v)} ha`, n === 'before' ? p.payload.y0 : p.payload.y1]} />
              <Legend wrapperStyle={{ fontSize: 12 }} formatter={(v) => (v === 'before' ? 'A year earlier' : 'This year')} />
              <Bar isAnimationActive={false} dataKey="before" name="before" fill={OI[5]} radius={[4, 4, 0, 0]} />
              <Bar isAnimationActive={false} dataKey="now" name="now" fill={UP} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ChartCard>
        </Col>
        <Col xs={24} xl={12}>
          <ChartCard title={`Land cover inside the boundary by month (${cover === 'pct' ? '% of the clear view' : 'ha'})`} empty={!mix.length && 'No land figures yet.'}
            extra={<Segmented size="small" value={cover} onChange={setCover} options={[{ value: 'ha', label: 'ha' }, { value: 'pct', label: '%' }]} />}>
            <AreaChart data={mix} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
              {grid}<XAxis dataKey="m" tick={axis} /><YAxis tick={axis} width={44} domain={cover === 'pct' ? [0, 100] : [0, 'auto']} />
              <Tooltip formatter={(v) => (cover === 'pct' ? `${fmt(v, 0)}%` : `${fmt(v)} ha`)} />{legend}
              <Area isAnimationActive={false} type="linear" dataKey="bare" name="Bare / disturbed" stackId="a" stroke={UP} fill={UP} fillOpacity={0.75} />
              <Area isAnimationActive={false} type="linear" dataKey="sparse" name="Sparse vegetation" stackId="a" stroke={OI[1]} fill={OI[1]} fillOpacity={0.75} />
              <Area isAnimationActive={false} type="linear" dataKey="dense" name="Dense vegetation" stackId="a" stroke={DOWN} fill={DOWN} fillOpacity={0.75} />
              <Area isAnimationActive={false} type="linear" dataKey="water" name="Water" stackId="a" stroke={OI[0]} fill={OI[0]} fillOpacity={0.75} />
            </AreaChart>
          </ChartCard>
        </Col>
        <Col xs={24} xl={12}>
          <ChartCard title={`Bare ground inside the boundary and within ${r.site.buffer_m} m outside (ha)`} empty={!inout.length && 'No land figures yet.'}
            note="Bare ground growing outside while inside is steady can mean work outside the permit, a neighbour or artisanal mining.">
            <ComposedChart data={inout} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
              {grid}<XAxis dataKey="m" tick={axis} /><YAxis tick={axis} width={44} /><Tooltip formatter={(v) => `${fmt(v)} ha`} />{legend}
              <Line isAnimationActive={false} dataKey="inside" name="Inside" stroke={UP} strokeWidth={2} dot={{ r: 3 }} connectNulls />
              <Line isAnimationActive={false} dataKey="outside" name="Outside" stroke={OI[4]} strokeWidth={2} dot={{ r: 3 }} connectNulls />
            </ComposedChart>
          </ChartCard>
        </Col>
        <Col xs={24} xl={12}>
          <ChartCard title="Yearly change maps: what changed inside the boundary (ha)" empty={!changes.length && 'The change map is made after the first year of figures.'}
            note="Same season a year apart. Above zero: newly disturbed, thinned, new water; below: rehabilitated, water lost.">
            <BarChart data={changes} stackOffset="sign" margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
              {grid}<XAxis dataKey="p" tick={axis} /><YAxis tick={axis} width={44} tickFormatter={(v) => fmt(Math.abs(v), 0)} /><ReferenceLine y={0} stroke="#8c98a4" />
              <Tooltip formatter={(v, n) => [`${fmt(Math.abs(v))} ha`, n]} />{legend}
              <Bar isAnimationActive={false} dataKey="dist" name="Newly disturbed" stackId="c" fill={UP} />
              <Bar isAnimationActive={false} dataKey="thin" name="Vegetation thinned" stackId="c" fill={OI[1]} />
              <Bar isAnimationActive={false} dataKey="wnew" name="New water" stackId="c" fill={OI[0]} />
              <Bar isAnimationActive={false} dataKey="rehab" name="Rehabilitated" stackId="c" fill={DOWN} />
              <Bar isAnimationActive={false} dataKey="wlost" name="Water lost" stackId="c" fill={OI[5]} />
            </BarChart>
          </ChartCard>
        </Col>
        <Col xs={24} xl={12}>
          <ChartCard title="Year by year, same season (ha)" empty={!years.length && 'Build the 5-year history on the site page (Year by year tab).'}
            note={years.length ? `Labels: change in bare ground against the year before. ${r.years_trend ? `Trend ${sign(r.years_trend.ha_per_year)} ha a year.` : ''}` : null}>
            <BarChart data={years} margin={{ top: 18, right: 8, left: 0, bottom: 0 }}>
              {grid}<XAxis dataKey="y" tick={axis} /><YAxis tick={axis} width={44} /><Tooltip formatter={(v, n) => [`${fmt(v)} ha`, n]} />{legend}
              <Bar isAnimationActive={false} dataKey="veg" name="Vegetation" fill={DOWN} radius={[4, 4, 0, 0]} />
              <Bar isAnimationActive={false} dataKey="bare" name="Bare / disturbed" fill={UP} radius={[4, 4, 0, 0]}>
                <LabelList dataKey="lab" position="top" style={{ fontSize: 10, fill: '#55697f' }} />
              </Bar>
            </BarChart>
          </ChartCard>
        </Col>
        <Col xs={24} xl={12}>
          <ChartCard title="Fires near the site by month (hotspots)" empty={!r.fires.last_12_months && `No fire hotspots within ${r.site.fire_km} km in the last 12 months.`}
            note={r.fires.last_12_months ? `${r.fires.last_12_months} hotspot(s); nearest ${r.fires.nearest_m === 0 ? 'inside the site' : `${fmt((r.fires.nearest_m || 0) / 1000)} km from the boundary`}.` : null}>
            <BarChart data={r.fires.by_month.map((x) => ({ m: mon(x.month), n: x.n }))} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              {grid}<XAxis dataKey="m" tick={axis} /><YAxis tick={axis} width={30} allowDecimals={false} /><Tooltip />
              <Bar isAnimationActive={false} dataKey="n" name="Hotspots" fill={OI[1]} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ChartCard>
        </Col>
        <Col xs={24} xl={12}>
          <ChartCard title="Days with a flood-risk warning, by month" empty={!flood.length && 'No medium or high flood-risk days yet (the forecast is checked every 2.5 hours).'}>
            <BarChart data={flood} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              {grid}<XAxis dataKey="m" tick={axis} /><YAxis tick={axis} width={30} allowDecimals={false} /><Tooltip />{legend}
              <Bar isAnimationActive={false} dataKey="medium" name="Medium" stackId="f" fill={OI[1]} />
              <Bar isAnimationActive={false} dataKey="high" name="High" stackId="f" fill={UP} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ChartCard>
        </Col>
      </Row>
      <ChartCard title="Flood risk level each day, last 60 days" height={190} empty={fhist.length < 2 && 'Builds up from the daily rain forecast checks.'}
        note="Bar height and colour: the level given that day (Low, Medium, High) from the forecast rain, storage and river. Hover for the rain forecast for the next 3 days.">
        <BarChart data={fhist} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
          {grid}<XAxis dataKey="d" tick={axis} /><YAxis tick={axis} width={60} domain={[0, 3]} ticks={[1, 2, 3]} tickFormatter={(v) => ({ 1: 'Low', 2: 'Medium', 3: 'High' }[v] || '')} />
          <Tooltip formatter={(v, n, p) => [`${{ 1: 'Low', 2: 'Medium', 3: 'High' }[v] || '-'} · ${fmt(p.payload.rain)} mm in 3 days${p.payload.peak != null ? ` · storage peak ${fmt(p.payload.peak, 0)}%` : ''}`, 'Flood risk']} />
          <Bar isAnimationActive={false} dataKey="lvl" name="Flood risk" radius={[3, 3, 0, 0]}>{fhist.map((h) => <Cell key={h.d} fill={h.level === 'high' ? UP : h.level === 'medium' ? OI[1] : DOWN} />)}</Bar>
        </BarChart>
      </ChartCard>
      <Card style={card} title="Rehabilitation in the last year">
        {!r.rehab ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="The change map is made after the first year of figures." /> : (
          <Row gutter={8}>
            <Col xs={12} md={6}><Statistic title="Newly disturbed (ha)" value={r.rehab.new_disturbed} precision={1} /></Col>
            <Col xs={12} md={6}><Statistic title="Rehabilitated (ha)" value={r.rehab.rehabilitated} precision={1} /></Col>
            <Col xs={12} md={6}><Statistic title="Rehabilitated per ha disturbed" value={r.rehab.ratio ?? '-'} precision={2} /></Col>
            <Col xs={12} md={6}><Statistic title="Disturbed just outside (ha)" value={r.rehab.outside_new_disturbed ?? 0} precision={1} /></Col>
          </Row>)}
      </Card>
      {water.length > 1 && (
        <Row gutter={12}>
          <Col xs={24} xl={12}>
            <ChartCard title="Water seen by radar (ha)" note="Sentinel-1 radar sees through cloud. A sudden rise outside the boundary can mean flooding or a discharge.">
              <ComposedChart data={water} margin={{ top: 6, right: 12, left: 0, bottom: 0 }}>
                {grid}<XAxis dataKey="d" tick={axis} /><YAxis tick={axis} width={40} /><Tooltip formatter={(v) => `${fmt(v)} ha`} />{legend}
                <Line isAnimationActive={false} dataKey="inside" name="Inside the boundary" stroke={OI[0]} strokeWidth={2} dot={{ r: 3 }} />
                <Line isAnimationActive={false} dataKey="outside" name={`Within ${r.site.buffer_m} m outside`} stroke={OI[5]} strokeWidth={2} dot={{ r: 3 }} />
                <Line isAnimationActive={false} dataKey="base" name="Same weeks a year earlier (all)" stroke={OI[7]} strokeWidth={2} strokeDasharray="4 4" dot={false} />
              </ComposedChart>
            </ChartCard>
          </Col>
          <Col xs={24} xl={12}>
            <ChartCard title="Water against the same weeks last year (ha)" note="Above zero: more water than a year earlier (flooding, a fuller pond); below: less.">
              <BarChart data={water} margin={{ top: 6, right: 12, left: 0, bottom: 0 }}>
                {grid}<XAxis dataKey="d" tick={axis} /><YAxis tick={axis} width={40} /><ReferenceLine y={0} stroke="#8c98a4" />
                <Tooltip formatter={(v) => [`${sign(v)} ha`, 'Difference']} />
                <Bar isAnimationActive={false} dataKey="diff" name="Difference" radius={[3, 3, 3, 3]}>{water.map((x) => <Cell key={x.d} fill={x.diff > 0 ? OI[0] : OI[1]} />)}</Bar>
              </BarChart>
            </ChartCard>
          </Col>
        </Row>
      )}
    </>
  );
}

// ------------------------------------------------------------------------------------------------ alerts
function AlertAnalysis({ d }) {
  const a = d.alerts;
  const kinds = a.by_kind.map((k) => k.kind);
  const names = Object.fromEntries(a.by_kind.map((k) => [k.kind, k.kind_text]));
  const bySite = a.by_site || [];
  const status = (a.status_by_kind || []).map((s) => ({ ...s, name: s.kind_text }));
  const buckets = a.response_buckets || [];
  const levels = (a.level_by_month || []).map((x) => ({ ...x, m: mon(x.month) }));
  const h = (n) => Math.max(170, n * 42 + 50);
  return (
    <>
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        {[['Alerts, 12 months', a.total], ['Still open', a.open], ['Closed with an action', a.with_action],
          ['Median time to review (h)', a.median_hours_to_review ?? '-'], ['Reviewed within 24 h', a.reviewed_within_24h_pct != null ? `${a.reviewed_within_24h_pct}%` : '-']].map(([l, v]) => (
          <Col key={l} xs={12} md={8} lg={4}><Card size="small" style={{ borderRadius: 12 }}><Statistic title={l} value={v} /></Card></Col>))}
      </Row>
      <Row gutter={12}>
        <Col xs={24} xl={12}>
          <ChartCard title="Alerts by month and type" empty={!a.by_month.length && 'No satellite alerts in the last 12 months.'} height={260}>
            <BarChart data={a.by_month.map((x) => ({ ...x, m: mon(x.month) }))} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
              {grid}<XAxis dataKey="m" tick={axis} /><YAxis tick={axis} width={30} allowDecimals={false} /><Tooltip />{legend}
              {kinds.map((k, i) => <Bar key={k} isAnimationActive={false} dataKey={k} name={names[k]} stackId="a" fill={OI[i % OI.length]} radius={i === kinds.length - 1 ? [4, 4, 0, 0] : undefined} />)}
            </BarChart>
          </ChartCard>
        </Col>
        <Col xs={24} xl={12}>
          <ChartCard title="Urgent and check alerts by month" empty={!levels.length && 'No satellite alerts in the last 12 months.'} height={260}>
            <BarChart data={levels} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
              {grid}<XAxis dataKey="m" tick={axis} /><YAxis tick={axis} width={30} allowDecimals={false} /><Tooltip />{legend}
              <Bar isAnimationActive={false} dataKey="amber" name="Check" stackId="l" fill={OI[1]} />
              <Bar isAnimationActive={false} dataKey="red" name="Urgent" stackId="l" fill={UP} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ChartCard>
        </Col>
        <Col xs={24} xl={12}>
          <ChartCard title="Alerts by site and type" empty={!bySite.length && 'No satellite alerts in the last 12 months.'} height={h(bySite.length)}>
            <BarChart data={bySite} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
              <CartesianGrid stroke="#eef2f6" horizontal={false} /><XAxis type="number" allowDecimals={false} tick={axis} /><YAxis type="category" dataKey="site" tick={axis} width={130} />
              <Tooltip />{legend}
              {kinds.map((k, i) => <Bar key={k} isAnimationActive={false} dataKey={k} name={names[k]} stackId="s" fill={OI[i % OI.length]} barSize={16} />)}
            </BarChart>
          </ChartCard>
        </Col>
        <Col xs={24} xl={12}>
          <ChartCard title="How alerts were closed, by type" empty={!status.length && 'No satellite alerts in the last 12 months.'} height={h(status.length)}>
            <BarChart data={status} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
              <CartesianGrid stroke="#eef2f6" horizontal={false} /><XAxis type="number" allowDecimals={false} tick={axis} /><YAxis type="category" dataKey="name" tick={axis} width={170} />
              <Tooltip />{legend}
              <Bar isAnimationActive={false} dataKey="action" name="Corrective action raised" stackId="t" fill={OI[0]} barSize={16} />
              <Bar isAnimationActive={false} dataKey="reviewed" name="Reviewed" stackId="t" fill={DOWN} barSize={16} />
              <Bar isAnimationActive={false} dataKey="dismissed" name="Dismissed with a reason" stackId="t" fill={OI[5]} barSize={16} />
              <Bar isAnimationActive={false} dataKey="open" name="Still open" stackId="t" fill={UP} barSize={16} />
            </BarChart>
          </ChartCard>
        </Col>
        <Col xs={24} xl={12}>
          <ChartCard title="Time from alert to review" empty={!buckets.some((b) => b.n) && 'No reviewed alerts yet.'} note="Fires and flood warnings need a same-day look.">
            <BarChart data={buckets} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
              {grid}<XAxis dataKey="label" tick={axis} /><YAxis tick={axis} width={30} allowDecimals={false} /><Tooltip />
              <Bar isAnimationActive={false} dataKey="n" name="Alerts" radius={[4, 4, 0, 0]}>{buckets.map((b, i) => <Cell key={b.label} fill={i < 2 ? DOWN : i < 3 ? OI[1] : UP} />)}</Bar>
            </BarChart>
          </ChartCard>
        </Col>
        <Col xs={24} xl={12}>
          <Card style={card} title="By type">
            <Table size="small" rowKey="kind" pagination={false} dataSource={a.by_kind} columns={[{ title: 'Type', dataIndex: 'kind_text' }, { title: 'Alerts', dataIndex: 'n' }]} />
          </Card>
        </Col>
      </Row>
    </>
  );
}

// ------------------------------------------------------------------------------------------------ ground movement
function Ground({ d }) {
  const rows = d.sites.filter((r) => r.insar.length || r.tsf);
  const [sel, setSel] = useState(null);
  if (!rows.length) return <Empty description="No tailings facilities or sites with ground movement (InSAR) yet. Switch it on when you add or edit a site." />;
  const all = {};
  rows.forEach((r) => r.insar.forEach((x) => { all[x.to] = { ...(all[x.to] || { d: dayjs(x.to).format('D MMM YY') }), [r.site.name]: x.cum_mm }; }));
  const chart = Object.keys(all).sort().map((k) => all[k]);
  const named = rows.filter((r) => r.insar.length);
  const rates = [];
  rows.forEach((r) => {
    if (r.insar_rate) rates.push({ name: r.site.name, rate: r.insar_rate.rate_mm_yr, se: r.insar_rate.se_mm_yr, thr: r.insar_threshold, point: false });
    (r.targets || []).forEach((t) => { if (t.rate) rates.push({ name: `${r.site.name}: ${t.name}`, rate: t.rate.rate_mm_yr, se: t.rate.se_mm_yr, thr: t.threshold_mm_yr, point: true }); });
  });
  const cur = named.find((r) => r.site.id === sel) || named[0];
  const pairs = (cur?.insar || []).map((x) => ({ d: dayjs(x.to).format('D MMM'), med: x.median_mm, max: x.max_mm }));
  const maxThr = Math.max(0, ...rates.map((x) => x.thr || 0));
  return (
    <>
      <Row gutter={12}>
        <Col xs={24} xl={12}>
          <ChartCard title="Movement rate with its uncertainty (mm/year, line of sight)" height={Math.max(180, rates.length * 40 + 60)} empty={!rates.length && 'Rates appear after 6 radar dates over 90 days.'}
            note="Bars: least-squares rate; whiskers: ± 2 standard errors. Dashed lines: the largest alert level set (each site / point has its own). Negative = away from the satellite (settling).">
            <BarChart data={rates} layout="vertical" margin={{ top: 4, right: 24, left: 8, bottom: 0 }}>
              <CartesianGrid stroke="#eef2f6" horizontal={false} /><XAxis type="number" tick={axis} /><YAxis type="category" dataKey="name" tick={axis} width={170} />
              <Tooltip formatter={(v, n, p) => [`${sign(v)} ± ${fmt(p.payload.se)} mm/year (alert at ${p.payload.thr})`, 'Rate']} />
              <ReferenceLine x={0} stroke="#8c98a4" />
              {maxThr > 0 && <ReferenceLine x={-maxThr} stroke={UP} strokeDasharray="4 4" />}
              {maxThr > 0 && <ReferenceLine x={maxThr} stroke={UP} strokeDasharray="4 4" />}
              <Bar isAnimationActive={false} dataKey="rate" name="Rate" barSize={14}>
                {rates.map((x) => <Cell key={x.name} fill={Math.abs(x.rate) >= (x.thr || Infinity) && Math.abs(x.rate) >= 2 * x.se ? UP : x.point ? OI[4] : OI[0]} />)}
                <ErrorBar dataKey={(x) => 2 * x.se} width={4} strokeWidth={1.5} stroke="#333" direction="x" />
              </Bar>
            </BarChart>
          </ChartCard>
        </Col>
        <Col xs={24} xl={12}>
          <ChartCard title="Cumulative ground movement, median of each site (mm)" height={Math.max(240, rates.length * 40 + 60)} empty={chart.length < 2 && 'Needs two processed radar pairs.'}
            note="Along the radar's line of sight; negative is away from the satellite (for example settling).">
            <ComposedChart data={chart} margin={{ top: 6, right: 12, left: 0, bottom: 0 }}>
              {grid}<XAxis dataKey="d" tick={axis} /><YAxis tick={axis} width={40} /><Tooltip formatter={(v) => `${fmt(v)} mm`} />{legend}
              <ReferenceLine y={0} stroke="#999" />
              {named.map((r, i) => <Line key={r.site.id} isAnimationActive={false} dataKey={r.site.name} stroke={OI[i % OI.length]} strokeWidth={2} dot={{ r: 3 }} connectNulls />)}
            </ComposedChart>
          </ChartCard>
        </Col>
      </Row>
      {cur && pairs.length > 0 && (
        <ChartCard title={`Movement in each radar pair: ${cur.site.name} (mm)`}
          extra={named.length > 1 && <Select size="small" style={{ minWidth: 200 }} value={cur.site.id} onChange={setSel} options={named.map((r) => ({ value: r.site.id, label: r.site.name }))} />}
          note="Median of the site against the largest 5% of it, per pair. A pair where the largest movement jumps while the median stays flat points to one part of the structure.">
          <BarChart data={pairs} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
            {grid}<XAxis dataKey="d" tick={axis} /><YAxis tick={axis} width={40} /><ReferenceLine y={0} stroke="#8c98a4" /><Tooltip formatter={(v) => `${fmt(v)} mm`} />{legend}
            <Bar isAnimationActive={false} dataKey="med" name="Median of the site" fill={OI[0]} radius={[3, 3, 0, 0]} />
            <Bar isAnimationActive={false} dataKey="max" name="Largest 5%" fill={UP} radius={[3, 3, 0, 0]} />
          </BarChart>
        </ChartCard>)}
      <Card style={card} title="Facilities, pit walls and measured structures">
        <Table size="small" rowKey={(r) => r.site.id} dataSource={rows} pagination={false} scroll={{ x: 760 }} columns={[
          { title: 'Site', key: 'n', render: (_, r) => <b>{r.site.name}</b> },
          { title: 'Rate (mm/year)', key: 'rt', render: (_, r) => (r.insar_rate ? `${sign(r.insar_rate.rate_mm_yr)} ± ${fmt(r.insar_rate.se_mm_yr)}` : <Text type="secondary">building up</Text>) },
          { title: 'Latest pair', key: 'l', render: (_, r) => { const x = r.insar[r.insar.length - 1]; return x ? `median ${fmt(x.median_mm)} mm · up to ${fmt(x.max_mm)} mm · ${fmt(x.moving_ha)} ha moving` : <Text type="secondary">waiting for radar pairs</Text>; } },
          { title: 'Points', key: 'p', render: (_, r) => (r.targets || []).length || '-' },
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
