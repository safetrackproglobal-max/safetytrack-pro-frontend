// ESG page part 2: charts from the same records as the figures, climate and weather risk for a site (weather API),
// and the AI-written ESG narrative. Colours: Okabe-Ito (colour-blind safe), fixed order; one axis per chart.
import React, { useEffect, useState } from 'react';
import { Alert, Button, Card, Col, Empty, Input, List, Row, Skeleton, Space, Tag, Tooltip as AntTip, Typography, message } from 'antd';
import { useHistory } from 'react-router-dom';
import { ExplainModal } from './EsgPart7';
import { CloudOutlined, CopyOutlined, RobotOutlined } from '@ant-design/icons';
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { apiGet, apiPost } from '../services/api';

const { Text, Paragraph, Title } = Typography;
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';
const C = ['#0072B2', '#E69F00', '#009E73', '#CC79A7', '#56B4E9'];
const MON = (m) => ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(m.slice(5, 7)) - 1];
const LV = { low: 'green', moderate: 'gold', high: 'orange', extreme: 'red', very_high: 'red' };
const axis = { fontSize: 12, fill: '#55697f' };
const grid = <CartesianGrid stroke="#eef2f6" vertical={false} />;

const READY_TIP = 'Based on measured figures against the disclosures your selected framework asks for. Not a compliance statement.';
const ChartCard = ({ title, note, children, empty, extra }) => (
  <Card size="small" title={title} extra={extra} style={{ borderRadius: 12, height: '100%' }}>
    {empty ? <Empty description="No records for this chart yet" image={Empty.PRESENTED_IMAGE_SIMPLE} /> : <div style={{ width: '100%', height: 240 }}>{children}</div>}
    {note && <Text type="secondary" style={{ fontSize: 12 }}>{note}</Text>}
  </Card>
);

export const EsgCharts = ({ year }) => {
  const history = useHistory();
  const [c, setC] = useState(null);
  useEffect(() => { setC(null); apiGet(`/esg/charts?year=${year}`).then((r) => setC(r.data)).catch(() => setC({ error: true })); }, [year]);
  if (!c) return <Skeleton active />;
  if (c.error) return <Alert type="warning" showIcon message="Charts are not available right now." />;
  const ghg = c.ghg_monthly.map((m) => ({ ...m, m: MON(m.month) }));
  const inj = c.incidents_monthly.map((m) => ({ ...m, m: MON(m.month) }));
  const noGhg = !ghg.some((m) => m.scope1 || m.scope2 || m.scope3);
  const noInj = !inj.some((m) => m.recordable || m.near_miss || m.other);
  const trend = c.trend.map((t) => ({ ...t, y: String(t.year) }));
  return (
    <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
      <Col xs={24} lg={12}>
        <ChartCard title={`GHG emissions by month, ${year} (t CO2e)`} empty={noGhg} note="Stacked by scope (GRI 305-1, 305-2, 305-3).">
          <ResponsiveContainer><BarChart data={ghg} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
            {grid}<XAxis dataKey="m" tick={axis} /><YAxis tick={axis} width={44} /><Tooltip /><Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar isAnimationActive={false} dataKey="scope1" name="Scope 1" stackId="g" fill={C[0]} /><Bar isAnimationActive={false} dataKey="scope2" name="Scope 2" stackId="g" fill={C[1]} />
            <Bar isAnimationActive={false} dataKey="scope3" name="Scope 3" stackId="g" fill={C[2]} radius={[4, 4, 0, 0]} />
          </BarChart></ResponsiveContainer>
        </ChartCard>
      </Col>
      <Col xs={24} lg={12}>
        <ChartCard title={`Incidents by month, ${year}`} empty={noInj} note="Recordable injuries need an injury outcome; near misses are a leading indicator.">
          <ResponsiveContainer><BarChart data={inj} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
            {grid}<XAxis dataKey="m" tick={axis} /><YAxis tick={axis} width={32} allowDecimals={false} /><Tooltip /><Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar isAnimationActive={false} dataKey="recordable" name="Recordable injuries" fill={C[0]} radius={[4, 4, 0, 0]} /><Bar isAnimationActive={false} dataKey="near_miss" name="Near misses" fill={C[1]} radius={[4, 4, 0, 0]} />
            <Bar isAnimationActive={false} dataKey="other" name="Other incidents" fill={C[2]} radius={[4, 4, 0, 0]} />
          </BarChart></ResponsiveContainer>
        </ChartCard>
      </Col>
      <Col xs={24} md={12} lg={8}>
        <ChartCard title="Scope 1 + 2 emissions, 4 years (t CO2e)" empty={!trend.some((t) => t.scope12_t != null)}>
          <ResponsiveContainer><LineChart data={trend} margin={{ top: 6, right: 12, left: 0, bottom: 0 }}>
            {grid}<XAxis dataKey="y" tick={axis} /><YAxis tick={axis} width={44} /><Tooltip />
            <Line isAnimationActive={false} dataKey="scope12_t" name="Scope 1 + 2" stroke={C[0]} strokeWidth={2} dot={{ r: 4 }} connectNulls={false} />
          </LineChart></ResponsiveContainer>
        </ChartCard>
      </Col>
      <Col xs={24} md={12} lg={8}>
        <ChartCard title="Recordable injury rate, 4 years (per million hours)" empty={!trend.some((t) => t.recordable_rate != null)}>
          <ResponsiveContainer><LineChart data={trend} margin={{ top: 6, right: 12, left: 0, bottom: 0 }}>
            {grid}<XAxis dataKey="y" tick={axis} /><YAxis tick={axis} width={36} /><Tooltip /><Legend wrapperStyle={{ fontSize: 12 }} />
            <Line isAnimationActive={false} dataKey="recordable_rate" name="Recordable rate" stroke={C[0]} strokeWidth={2} dot={{ r: 4 }} connectNulls={false} />
            <Line isAnimationActive={false} dataKey="ltifr" name="LTIFR" stroke={C[1]} strokeWidth={2} dot={{ r: 4 }} connectNulls={false} />
          </LineChart></ResponsiveContainer>
        </ChartCard>
      </Col>
      <Col xs={24} lg={8}>
        <ChartCard title="Legal register status" empty={!c.legal_status.length} note="GRI 2-27: compliance with laws and regulations."
          extra={<Button size="small" type="link" onClick={() => history.push('/ehs-tools?tab=legal-register')}>Review legal register</Button>}>
          <ResponsiveContainer><BarChart data={c.legal_status} layout="vertical" margin={{ top: 6, right: 16, left: 8, bottom: 0 }}>
            <CartesianGrid stroke="#eef2f6" horizontal={false} /><XAxis type="number" tick={axis} allowDecimals={false} /><YAxis type="category" dataKey="status" tick={axis} width={110} /><Tooltip />
            <Bar isAnimationActive={false} dataKey="count" name="Obligations" fill={C[0]} radius={[0, 4, 4, 0]} />
          </BarChart></ResponsiveContainer>
        </ChartCard>
      </Col>
      {c.voice_status.length > 0 && (
        <Col xs={24} lg={12}>
          <ChartCard title="Worker concerns (Workplace Voice) by status" note="GRI 2-25 / 2-26: grievance mechanism and how concerns are handled.">
            <ResponsiveContainer><BarChart data={c.voice_status} layout="vertical" margin={{ top: 6, right: 16, left: 8, bottom: 0 }}>
              <CartesianGrid stroke="#eef2f6" horizontal={false} /><XAxis type="number" tick={axis} allowDecimals={false} /><YAxis type="category" dataKey="status" tick={axis} width={150} /><Tooltip />
              <Bar isAnimationActive={false} dataKey="count" name="Reports" fill={C[1]} radius={[0, 4, 4, 0]} />
            </BarChart></ResponsiveContainer>
          </ChartCard>
        </Col>
      )}
    </Row>
  );
};

export const EsgClimate = ({ year, location, setLocation }) => {
  const [d, setD] = useState(null);
  const [busy, setBusy] = useState(false);
  const [wi, setWi] = useState(null);
  useEffect(() => { apiGet(`/esg/weather-incidents?year=${year}`).then((r) => setWi(r.data)).catch(() => setWi(null)); }, [year]);
  const run = async () => {
    setBusy(true);
    try { const r = await apiGet(`/esg/climate?year=${year}${location ? `&location=${encodeURIComponent(location)}` : ''}`); setD(r.data); } catch (e) { message.error(err(e)); } finally { setBusy(false); }
  };
  return (
    <Card size="small" style={{ borderRadius: 12, marginBottom: 12 }} title={<span><CloudOutlined /> Climate and weather risk at your site</span>}>
      <Paragraph type="secondary" style={{ marginBottom: 8 }}>Live weather and the 48-hour outlook from the weather service, read as physical climate risks (TCFD / IFRS S2 acute risks), with how many of your incidents this year were weather-related.</Paragraph>
      <Space wrap style={{ marginBottom: 8 }}>
        <Input placeholder="Site city (e.g. Tema)" value={location} onChange={(e) => setLocation(e.target.value)} style={{ width: 220 }} onPressEnter={run} />
        <Button type="primary" loading={busy} onClick={run}>Analyse weather risk</Button>
        {wi && <Tag color={wi.weather_related ? 'orange' : 'default'} data-testid="weather-count">Weather-related incidents in {year}: {wi.weather_related} of {wi.total}</Tag>}
      </Space>
      {d && !d.available && <Alert type="warning" showIcon message={d.note} />}
      {d && d.available && (
        <Row gutter={[12, 12]}>
          <Col xs={24} lg={12}>
            <Title level={5} style={{ marginTop: 0 }}>{d.location?.name}, {d.location?.country}: <Tag color={LV[d.overall]}>{d.overall_text}</Tag></Title>
            <Text>{d.headline}</Text>
            <List size="small" style={{ marginTop: 8 }} dataSource={d.signals} renderItem={(s) => (
              <List.Item><div><Tag color={LV[s.level]}>{s.level_text}</Tag><Text strong>{s.risk}</Text>{s.value ? <Text type="secondary"> · {s.value}</Text> : null}
                {s.what_it_means && <div><Text type="secondary" style={{ fontSize: 12 }}>{s.what_it_means}</Text></div>}</div></List.Item>)} />
            {d.incidents && <Alert style={{ marginTop: 8 }} type={d.incidents.weather_related ? 'warning' : 'info'} showIcon
              message={`${d.incidents.weather_related} of ${d.incidents.total} incidents in ${year} mention heat, wind, rain, storms or other weather.`}
              description={d.incidents.examples?.length ? d.incidents.examples.join(' · ') : null} />}
          </Col>
          <Col xs={24} lg={12}>
            <Text strong>Feels-like temperature, next 24 hours (°C)</Text>
            <div style={{ width: '100%', height: 220 }}>
              <ResponsiveContainer><LineChart data={d.hourly.map((h) => ({ ...h, t: h.time.slice(11, 16) || h.time }))} margin={{ top: 6, right: 12, left: 0, bottom: 0 }}>
                {grid}<XAxis dataKey="t" tick={axis} interval={3} /><YAxis tick={axis} width={36} /><Tooltip />
                <Line isAnimationActive={false} dataKey="feels_c" name="Feels like" stroke={C[1]} strokeWidth={2} dot={false} />
              </LineChart></ResponsiveContainer>
            </div>
            <Text strong>Wind gusts, next 24 hours (m/s)</Text>
            <div style={{ width: '100%', height: 160 }}>
              <ResponsiveContainer><BarChart data={d.hourly.map((h) => ({ ...h, t: h.time.slice(11, 16) || h.time }))} margin={{ top: 6, right: 12, left: 0, bottom: 0 }}>
                {grid}<XAxis dataKey="t" tick={axis} interval={3} /><YAxis tick={axis} width={36} /><Tooltip />
                <Bar isAnimationActive={false} dataKey="gust_ms" name="Gusts (m/s)" fill={C[0]} radius={[3, 3, 0, 0]} />
              </BarChart></ResponsiveContainer>
            </div>
          </Col>
        </Row>
      )}
    </Card>
  );
};

export const EsgNarrative = ({ year, location }) => {
  const [d, setD] = useState(null);
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try { const r = await apiPost('/esg/ai-narrative', { year, location: location || undefined }); setD(r.data); } catch (e) { message.error(err(e)); } finally { setBusy(false); }
  };
  const n = d?.narrative;
  const text = n ? [['Summary', n.summary], ['Environment', n.environment], ['Social', n.social], ['Governance', n.governance], ['Climate risk', n.climate_risk]]
    .filter(([, v]) => v).map(([k, v]) => `${k}\n${v}`).join('\n\n') + (n.priorities.length ? `\n\nPriorities\n- ${n.priorities.join('\n- ')}` : '') : '';
  return (
    <Card size="small" style={{ borderRadius: 12, marginBottom: 12 }} title={<span><RobotOutlined /> AI-written ESG narrative</span>}
      extra={n && <Button size="small" icon={<CopyOutlined />} onClick={() => { navigator.clipboard?.writeText(text); message.success('Copied'); }}>Copy</Button>}>
      <Paragraph type="secondary" style={{ marginBottom: 8 }}>Writes the report text from your figures above{location ? ` and the weather at ${location}` : ''}. It only uses your numbers; anything not measured is named as a gap.</Paragraph>
      <Button type="primary" loading={busy} onClick={run} icon={<RobotOutlined />}>{n ? 'Write it again' : `Write the ${year} ESG narrative`}</Button>
      {n && (
        <div style={{ marginTop: 12 }}>
          <Alert type="info" showIcon message={d.note} style={{ marginBottom: 8 }} />
          {[['Summary', n.summary], ['Environment', n.environment], ['Social', n.social], ['Governance', n.governance], ['Climate risk', n.climate_risk]].filter(([, v]) => v).map(([k, v]) => (
            <div key={k} style={{ marginBottom: 10 }}><Text strong>{k}</Text><Paragraph style={{ marginBottom: 0, whiteSpace: 'pre-wrap' }}>{v}</Paragraph></div>
          ))}
          {n.priorities.length > 0 && <div><Text strong>Priorities</Text><ul style={{ paddingLeft: 18 }}>{n.priorities.map((p) => <li key={p}>{p}</li>)}</ul></div>}
          {n.data_gaps.length > 0 && <div><Text strong>Data gaps</Text><ul style={{ paddingLeft: 18 }}>{n.data_gaps.map((p) => <li key={p}>{p}</li>)}</ul></div>}
        </div>
      )}
    </Card>
  );
};

export const EsgChecks = ({ year, onGo, onChanged }) => {
  const [d, setD] = useState(null);
  const [ex, setEx] = useState(null);
  const load = () => apiGet(`/esg/checks?year=${year}`).then((r) => setD(r.data)).catch(() => setD({ error: true }));
  useEffect(() => { setD(null); load(); }, [year]); // eslint-disable-line
  if (!d) return <Skeleton active />;
  if (d.error) return null;
  const col = d.confidence >= 80 ? '#389e0d' : d.confidence >= 50 ? '#d48806' : '#cf1322';
  return (
    <Card size="small" style={{ borderRadius: 12, marginBottom: 12 }} title={<span>Data checks before you publish · <span style={{ color: col }}>confidence {d.confidence}%</span></span>}>
      {d.checks.length === 0 ? <Alert type="success" showIcon message="No problems found in the data behind these figures." /> : (
        <List size="small" dataSource={d.checks} renderItem={(c) => (
          <List.Item actions={[
            c.action?.type === 'explain' && <Button key="e" size="small" type={c.explained ? 'default' : 'primary'} onClick={() => setEx({ label: c.action.label, text: c.explained })}>{c.explained ? 'Edit explanation' : 'Explain change'}</Button>,
            c.link && <Button key="f" size="small" onClick={() => onGo(c.link)}>{c.fix_label || 'Fix'}</Button>].filter(Boolean)}>
            <div><Tag color={c.level === 'error' ? 'red' : c.level === 'warning' ? 'orange' : 'blue'}>{c.level === 'error' ? 'Error' : c.level === 'warning' ? 'Warning' : 'Note'}</Tag>
              <Text strong>{c.area}:</Text> {c.text} <Text type="secondary" style={{ fontSize: 12 }}>{c.fix}</Text>
              {c.explained && <div><Text type="success" style={{ fontSize: 12 }}>Explained: {c.explained}</Text></div>}</div>
          </List.Item>)} />
      )}
      <Text type="secondary" style={{ fontSize: 12 }}>{d.rule}</Text>
      {ex && <ExplainModal year={year} label={ex.label} text={ex.text} onClose={() => setEx(null)} onSaved={() => { load(); onChanged && onChanged(); }} />}
    </Card>
  );
};

// Report readiness: verdict, completeness by pillar, and per framework which disclosures the records support.
export const EsgReadiness = ({ year, d }) => {
  const [r, setR] = useState(null);
  const [open, setOpen] = useState(null);
  useEffect(() => { setR(null); apiGet(`/esg/readiness?year=${year}`).then((x) => setR(x.data)).catch(() => setR({ error: true })); }, [year]);
  const pill = ['E', 'S', 'G'].map((p) => ({ name: { E: 'Environment', S: 'Social', G: 'Governance' }[p], measured: d.pillars[p].measured, missing: d.pillars[p].total - d.pillars[p].measured }));
  const fw = r && !r.error ? r.frameworks.map((f) => ({ ...f, missingN: f.total - f.available })) : [];
  return (
    <Card style={{ borderRadius: 12, marginBottom: 12 }}>
      <Row gutter={[16, 16]}>
        <Col xs={24} md={7}>
          <AntTip title="Share of the figures in this report that have records behind them. Based on measured figures, not a compliance statement."><Text type="secondary" style={{ borderBottom: '1px dotted #8c8c8c', cursor: 'help' }}>Data completeness</Text></AntTip>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 6 }}>
            <div style={{ fontSize: 40, fontWeight: 700, color: d.completeness_pct >= 80 ? '#389e0d' : d.completeness_pct >= 50 ? '#d48806' : '#cf1322' }}>{d.completeness_pct}%</div>
            <Text>{d.measured} of {d.total} figures measured</Text>
          </div>
          {r && !r.error && (
            <Alert style={{ marginTop: 10 }} type={r.ready ? 'success' : 'warning'} showIcon
              message={r.ready ? 'Ready to draft the report' : 'Not ready to publish yet'}
              description={r.ready ? 'Completeness and data confidence are high and no data errors were found.' : <ul style={{ paddingLeft: 16, margin: 0 }}>{r.reasons.map((x) => <li key={x}>{x}</li>)}</ul>} />
          )}
        </Col>
        <Col xs={24} md={8}>
          <Text strong>Figures measured by pillar</Text>
          <div style={{ width: '100%', height: 170 }}>
            <ResponsiveContainer><BarChart data={pill} layout="vertical" margin={{ top: 8, right: 12, left: 8, bottom: 0 }}>
              <CartesianGrid stroke="#eef2f6" horizontal={false} /><XAxis type="number" tick={axis} allowDecimals={false} /><YAxis type="category" dataKey="name" tick={axis} width={92} /><Tooltip /><Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar isAnimationActive={false} dataKey="measured" name="Measured" stackId="p" fill={C[2]} /><Bar isAnimationActive={false} dataKey="missing" name="Not measured" stackId="p" fill="#d9d9d9" radius={[0, 4, 4, 0]} />
            </BarChart></ResponsiveContainer>
          </div>
        </Col>
        <Col xs={24} md={9}>
          <AntTip title={READY_TIP}><Text strong style={{ borderBottom: '1px dotted #8c8c8c', cursor: 'help' }}>Readiness by reporting framework</Text></AntTip>
          {!r ? <Skeleton active paragraph={{ rows: 3 }} /> : r.error ? <Text type="secondary">Not available.</Text> : (
            <>
              <div style={{ width: '100%', height: 170 }}>
                <ResponsiveContainer><BarChart data={fw} layout="vertical" margin={{ top: 8, right: 12, left: 8, bottom: 0 }}>
                  <CartesianGrid stroke="#eef2f6" horizontal={false} /><XAxis type="number" tick={axis} allowDecimals={false} /><YAxis type="category" dataKey="key" tick={axis} width={70} /><Tooltip /><Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar isAnimationActive={false} dataKey="available" name="Supported by your records" stackId="f" fill={C[0]} />
                  <Bar isAnimationActive={false} dataKey="missingN" name="Missing" stackId="f" fill="#d9d9d9" radius={[0, 4, 4, 0]} />
                </BarChart></ResponsiveContainer>
              </div>
              <Space wrap size={4}>{fw.map((f) => (
                <AntTip key={f.key} title={READY_TIP}><Tag color={f.pct >= 80 ? 'green' : f.pct >= 50 ? 'gold' : 'red'} style={{ cursor: f.missing.length ? 'pointer' : 'default' }}
                  onClick={() => setOpen(open === f.key ? null : f.key)}>{f.key}: {f.pct}%{f.missing.length ? ' ▾' : ''}</Tag></AntTip>))}</Space>
              {open && (() => { const f = fw.find((x) => x.key === open); return (
                <div style={{ marginTop: 6 }}><Text strong style={{ fontSize: 12 }}>{f.name}: missing</Text>
                  <ul style={{ paddingLeft: 16, margin: 0 }}>{f.missing.map((x) => <li key={x} style={{ fontSize: 12 }}>{x}</li>)}</ul></div>); })()}
            </>
          )}
        </Col>
      </Row>
      {r && !r.error && <Paragraph type="secondary" style={{ fontSize: 12, margin: '10px 0 0' }}>{r.note}</Paragraph>}
    </Card>
  );
};
