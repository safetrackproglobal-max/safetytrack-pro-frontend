// Ground movement from satellite radar (InSAR) for the mining slope and tailings screens (2026-12-27).
// Uses the same data as Environmental > Satellite: GET /satellite (sites) and GET /satellite/sites/:id/pro (insar).
// Chart: cumulative movement (mm) along the radar line of sight per radar pass, with the site's alert rate stated.
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Card, Empty, Select, Space, Statistic, Tag, Typography } from 'antd';
import { Link } from 'react-router-dom';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { apiGet } from '../../services/api';

const { Text, Paragraph } = Typography;
const fmt = (v) => (v == null ? '-' : (Math.round(v * 10) / 10).toFixed(1));

export default function GroundMovementCard({ kinds = ['mine', 'tailings'], title = 'Ground movement from satellite radar (InSAR)' }) {
  const [sites, setSites] = useState(null);
  const [sid, setSid] = useState(null);
  const [pro, setPro] = useState(null);
  const [err, setErr] = useState('');
  const kindKey = kinds.join(',');
  useEffect(() => {
    const want = kindKey.split(',');
    apiGet('/satellite').then((r) => {
      const list = (r.data?.sites || []).filter((s) => want.includes(s.kind));
      setSites(list);
      const first = list.find((s) => s.insar) || list[0];
      if (first) setSid(first.id);
    }).catch(() => setSites([]));
  }, [kindKey]);
  useEffect(() => {
    if (!sid) return;
    setPro(null); setErr('');
    apiGet(`/satellite/sites/${sid}/pro`).then((r) => setPro(r.data || null)).catch((x) => setErr(x?.data?.error || x?.message || 'Could not load the radar results.'));
  }, [sid]);
  const ins = pro?.insar;
  const rows = useMemo(() => (ins?.chain || []).map((c) => ({ d: c.date, mm: c.cum_mm })), [ins]);
  const r = ins?.rate;
  const over = r && ins?.threshold_mm_yr != null && Math.abs(r.rate_mm_yr) >= ins.threshold_mm_yr && Math.abs(r.rate_mm_yr) >= 2 * (r.se_mm_yr || 0);
  if (sites === null) return null;
  return (
    <Card size="small" title={title} style={{ marginBottom: 16 }} data-testid="ground-card"
      extra={sites.length > 1 && <Select size="small" value={sid} onChange={setSid} style={{ minWidth: 220 }} aria-label="Satellite site"
        options={sites.map((s) => ({ value: s.id, label: `${s.name}${s.insar ? '' : ' (radar off)'}` }))} />}>
      {!sites.length ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={<span>No {kinds.includes('tailings') ? 'mine or tailings' : 'mine'} site is watched from space yet. <Link to="/environmental-management?tab=satellite">Add one under Environmental &gt; Satellite</Link>.</span>} />
      ) : err ? <Alert type="warning" showIcon message={err} /> : !pro ? <Text type="secondary">Loading…</Text> : !pro.configured?.insar ? (
        <Alert type="info" showIcon message="Ground movement by radar is not switched on for this account yet." />
      ) : !pro.site?.insar ? (
        <Alert type="info" showIcon message="Ground movement by radar is off for this site." description={<Link to={`/environmental-management?tab=satellite&site=${sid}`}>Switch it on in Environmental &gt; Satellite</Link>} />
      ) : (
        <>
          <Space wrap size={24} align="start">
            <Statistic title="Site rate (line of sight)" value={r ? fmt(r.rate_mm_yr) : '-'} suffix={r ? `± ${fmt(r.se_mm_yr)} mm/year` : ''} />
            {r?.recent_rate_mm_yr != null && <Statistic title="Last 120 days" value={fmt(r.recent_rate_mm_yr)} suffix={`± ${fmt(r.recent_se_mm_yr)} mm/year`} />}
            <div style={{ paddingTop: 22 }}>
              {over ? <Tag color="red">Over the alert rate ({ins.threshold_mm_yr} mm/year)</Tag> : <Tag color="green">Below the alert rate ({ins.threshold_mm_yr} mm/year)</Tag>}
            </div>
          </Space>
          {rows.length > 1 ? (<>
            <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 8 }}>Movement since the first radar pass (mm, line of sight)</Text>
            <div style={{ width: '100%', height: 200 }} role="img" aria-label="Cumulative ground movement in millimetres for each radar pass">
              <ResponsiveContainer>
                <LineChart data={rows} margin={{ top: 6, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke="#eef0f3" vertical={false} />
                  <XAxis dataKey="d" tick={{ fontSize: 11 }} minTickGap={24} />
                  <YAxis tick={{ fontSize: 11 }} width={40} />
                  <Tooltip formatter={(v) => [`${fmt(v)} mm`, 'Movement since the first pass']} />
                  <Line type="monotone" dataKey="mm" name="Movement since the first pass" stroke="#2a78d6" strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div></>
          ) : <Paragraph type="secondary" style={{ marginTop: 8 }}>The chart appears after two radar passes have been processed.</Paragraph>}
          <Paragraph type="secondary" style={{ fontSize: 12, marginBottom: 0 }}>
            Negative values move away from the satellite (settling or sliding). Radar shows trends over weeks; it does not replace prisms, piezometers or slope radar for day-to-day decisions.
            {' '}<Link to={`/environmental-management?tab=satellite&site=${sid}`}>Open the full site view</Link>
          </Paragraph>
        </>
      )}
    </Card>
  );
}
