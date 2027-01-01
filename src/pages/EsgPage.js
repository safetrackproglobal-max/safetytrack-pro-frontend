// ESG reporting hub for every industry: figures from the company's own records mapped to GRI disclosures, with the
// source of each figure, "not measured" where records are missing, data completeness and what to collect next,
// year-on-year change, PDF report with GRI content index and Excel export. Data: /api/esg.
import React, { useEffect, useMemo, useState } from 'react';
import { useHistory, useLocation } from 'react-router-dom';
import { Alert, Button, Card, Empty, Segmented, Select, Skeleton, Space, Table, Tabs, Tag, Tooltip, Typography, message } from 'antd';
import { EyeOutlined, FileExcelOutlined, FilePdfOutlined, LockOutlined, SettingOutlined } from '@ant-design/icons';
import { apiDownload, apiGet } from '../services/api';
import { needParts } from '../services/replyShape';
import { EsgCharts, EsgChecks, EsgClimate, EsgReadiness } from './EsgCharts';
import { EsgNarrativeEditor, EsgReconciliation, LastUpdated } from './EsgPart7';
import { EsgClimateOutlook, EsgData, EsgFrameworks, EsgMateriality, EsgPlan, EsgSettings, EsgTraceDrawer, EsgVersions } from './EsgAdvanced';
import { EsgMethaneScreening, EsgScope3, EsgTargetTracking } from './EsgValueChain';
import { EsgAssurance, EsgBridge, EsgDisclosures, EsgScenarios, EsgScope2 } from './EsgPro';
import EsgStarter from './EsgStarter';

const { Title, Text, Paragraph } = Typography;
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';
const PILLAR = { E: ['Environment', '#389e0d'], S: ['Social', '#1677ff'], G: ['Governance', '#722ed1'] };
const LINK = { 'Environmental > GHG emissions': '/environmental-management?tab=ghg', 'GHG inventory / hours worked': '/environmental-management?tab=ghg', 'Environmental > GHG target': '/environmental-management?tab=ghg',
  'Chemical > Waste log': '/hse-management/industry/chemical?tab=waste', 'Chemical > Spills': '/hse-management/industry/chemical?tab=spill',
  'Analytics > Man-hours': '/analytics', 'Incidents + injury outcomes': '/analytics', 'Incidents + man-hours': '/analytics', 'Incidents': '/incidents',
'Workplace Voice': '/workplace-voice', 'EHS tools > Supplier evaluation': '/supplier-evaluation',
  'EHS tools > Legal register': '/legal-register', CAPA: '/capa', 'Environmental > Incidents': '/environmental-management' };

const fmt = (v) => (typeof v === 'number' ? v.toLocaleString(undefined, { maximumFractionDigits: 2 }) : v);
const TABS = [['report', 'Report'], ['simple', 'Simple report (small companies)'], ['versions', 'Versions & audit'], ['frameworks', 'Frameworks'], ['data', 'ESG data'], ['reconciliation', 'Reconciliation'], ['scope2', 'Scope 2 & energy'], ['scope3', 'Value chain (Scope 3)'], ['materiality', 'Materiality'],
  ['disclosures', 'ESRS disclosures'], ['climate', 'Climate outlook'], ['plan', 'Decarbonisation'], ['assurance', 'Assurance & sharing']];
const FWC = { GRI: 'green', 'IFRS S2': 'blue', ESRS: 'purple', TCFD: 'cyan', SASB: 'orange' };

export default function EsgPage() {
  const history = useHistory();
  const loc = useLocation();
  const tab = new URLSearchParams(loc.search).get('tab') || 'report';
  const setTab = (t) => history.replace({ search: t === 'report' ? '' : `?tab=${t}` });
  const [trace, setTrace] = useState(null);
  const [settings, setSettings] = useState(false);
  const [rev, setRev] = useState(0);
  const [year, setYear] = useState(new Date().getFullYear());
  const [d, setD] = useState(null);
  const [e, setE] = useState('');
  const [pillar, setPillar] = useState('all');
  const [hist, setHist] = useState(null);
  const [focusLei, setFocusLei] = useState(false);
  const [location, setLocationRaw] = useState(() => { try { return localStorage.getItem('esg:location') || ''; } catch (x) { return ''; } });
  const setLocation = (v) => { setLocationRaw(v); try { localStorage.setItem('esg:location', v); } catch (x) { /* optional */ } };
  useEffect(() => { setD(null); setE(''); apiGet(`/esg?year=${year}`).then((r) => setD(needParts(r.data, 'metrics', 'years'))).catch((x) => setE(err(x))); }, [year, rev]);
  useEffect(() => { setHist(null); apiGet(`/esg/history?year=${year}&n=3`).then((r) => setHist(r.data)).catch(() => setHist(null)); }, [year, rev]);
  const rows = useMemo(() => (d?.metrics || []).filter((m) => pillar === 'all' || m.pillar === pillar).map((m, i) => ({ ...m, key: i })), [d, pillar]);
  const dl = async (fmt_) => { try { await apiDownload(`/esg/export?year=${year}${fmt_ === 'xlsx' ? '&format=xlsx' : ''}`, `esg-${year}.${fmt_}`); } catch (x) { message.error(err(x)); } };
  if (e) return <div style={{ padding: 16 }}><Alert type="warning" showIcon message={e} /></div>;
  if (!d) return <div style={{ padding: 16 }}><Skeleton active /></div>;
  const gaps = d.metrics.filter((m) => !m.measured);
  return (
    <div style={{ padding: 16, maxWidth: 1300, margin: '0 auto' }}>
      <div style={{ borderLeft: '6px solid #389e0d', paddingLeft: 12, marginBottom: 12 }}>
        <Title level={2} style={{ margin: 0 }}>ESG reporting</Title>
        <Text type="secondary">Environment, social and governance figures from your own records, ready for a sustainability report (GRI).</Text>
      </div>
      <Space wrap style={{ marginBottom: 12 }}>
        <Select value={year} onChange={setYear} style={{ width: 110 }} options={d.years.slice().reverse().map((y) => ({ value: y, label: y }))} />
        {d.locked && <Tag icon={<LockOutlined />} color="green">{year} published and locked</Tag>}
        <Button type="primary" icon={<FilePdfOutlined />} onClick={() => dl('pdf')}>ESG report (PDF with GRI index)</Button>
        <Button icon={<FileExcelOutlined />} onClick={() => dl('xlsx')}>Excel</Button>
        <Button icon={<SettingOutlined />} onClick={() => setSettings(true)}>ESG settings</Button>
        <Button icon={<EyeOutlined />} onClick={() => history.push('/esg-board')}>Board view</Button>
        <LastUpdated at={d.last_updated} />
      </Space>
      <Tabs activeKey={tab} onChange={setTab} destroyInactiveTabPane items={TABS.map(([k, l]) => ({ key: k, label: l }))} />
      <EsgSettings open={settings} focus={focusLei ? 'lei' : null} onClose={(saved) => { setSettings(false); setFocusLei(false); if (saved) setRev((r) => r + 1); }} />
      <EsgTraceDrawer year={year} label={trace} onClose={() => setTrace(null)} />
      {tab === 'simple' && <EsgStarter year={year} />}
      {tab === 'versions' && <EsgVersions year={year} locked={d.locked} onChanged={() => setRev((r) => r + 1)} />}
      {tab === 'frameworks' && <EsgFrameworks key={rev} year={year} onTrace={setTrace} hist={hist} lastUpdated={d.last_updated} onLei={() => { setFocusLei(true); setSettings(true); }} />}
      {tab === 'data' && <EsgData year={year} onChanged={() => setRev((r) => r + 1)} />}
      {tab === 'reconciliation' && <EsgReconciliation year={year} locked={d.locked} />}
      {tab === 'materiality' && <EsgMateriality year={year} />}
      {tab === 'scope3' && <EsgScope3 key={rev} year={year} />}
      {tab === 'scope2' && <EsgScope2 key={`s2${rev}`} year={year} />}
      {tab === 'disclosures' && <EsgDisclosures key={`d${rev}`} year={year} />}
      {tab === 'assurance' && <EsgAssurance key={`a${rev}`} year={year} />}
      {tab === 'climate' && <><EsgScenarios /><EsgMethaneScreening /><EsgClimateOutlook key={rev} onSettings={() => setSettings(true)} /></>}
      {tab === 'plan' && <><EsgTargetTracking key={`t${rev}`} /><EsgPlan key={rev} onSettings={() => setSettings(true)} /></>}
      {tab === 'report' && <>
      {d.completeness_pct < 40 && <Alert type="info" showIcon style={{ marginBottom: 12 }} data-testid="esg-simple-hint" message="Just starting with ESG?"
        description="The simple report asks a few questions (fuel, electricity, water, waste, people, policies) and gives a one-page summary you can share."
        action={<Button size="small" onClick={() => setTab('simple')}>Open the simple report</Button>} />}
      <EsgReadiness year={year} d={d} />
      <EsgChecks key={`c${rev}`} year={year} onGo={(to) => history.push(to)} onChanged={() => setRev((r) => r + 1)} />
      <EsgBridge year={year} />
      <EsgCharts year={year} />
      <EsgClimate year={year} location={location} setLocation={setLocation} />
      <EsgNarrativeEditor year={year} location={location} />
      {gaps.length > 0 && (
        <Card size="small" style={{ borderRadius: 12, marginBottom: 12, background: '#fffbe6', borderColor: '#ffe58f' }} title={`To collect before you publish (${gaps.length})`}>
          {gaps.map((g) => (
            <div key={g.label} style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '4px 0' }}>
              <Tag>{g.code}</Tag><Text style={{ flex: 1 }}>{g.label}{g.note ? <Text type="secondary"> - {g.note}</Text> : null}</Text>
              {LINK[g.source] && <Button size="small" onClick={() => history.push(LINK[g.source])}>Add data</Button>}
              {g.source === 'ESG data entry' && <Button size="small" onClick={() => setTab('data')}>Add data</Button>}
            </div>
          ))}
        </Card>
      )}
      <Card style={{ borderRadius: 12 }}>
        <Segmented value={pillar} onChange={setPillar} style={{ marginBottom: 12 }}
          options={[{ value: 'all', label: 'All' }, { value: 'E', label: 'Environment' }, { value: 'S', label: 'Social' }, { value: 'G', label: 'Governance' }]} />
        <Table size="small" pagination={false} dataSource={rows} scroll={{ x: 900 }} locale={{ emptyText: <Empty /> }}
          columns={[
            { title: '', dataIndex: 'pillar', width: 40, render: (p) => <Tag color={PILLAR[p][1]}>{p}</Tag> },
            { title: 'Disclosure', dataIndex: 'code', width: 130 },
            { title: 'Figure', dataIndex: 'label', render: (l, m) => (
              <div><Tooltip title="Show the source records"><Button type="link" size="small" style={{ padding: 0, whiteSpace: 'normal', textAlign: 'left', height: 'auto' }} onClick={() => setTrace(l)}>{l}</Button></Tooltip>
                {m.frameworks?.length > 0 && <div><Space size={[2, 2]} wrap>{m.frameworks.map((c) => (
                  <Tooltip key={c.framework + c.code} title={c.note || `${c.framework}: reported in full`}><Tag color={FWC[c.framework]} style={{ fontSize: 12, lineHeight: '16px', marginInlineEnd: 0, borderStyle: c.level === 'full' ? 'solid' : 'dashed' }}>{c.code}</Tag></Tooltip>))}</Space></div>}</div>) },
            { title: String(year), render: (_, m) => (m.measured ? <Text strong>{fmt(m.value)} <Text type="secondary">{m.unit}</Text></Text> : <Tag color="gold">not measured</Tag>) },
            { title: String(year - 1), render: (_, m) => { const p = d.previous?.[m.label]; return p === null || p === undefined ? <Text type="secondary">-</Text> : <Text type="secondary">{fmt(p)}</Text>; } },
            { title: String(year - 2), render: (_, m) => { const p = hist?.values?.[m.label]?.[String(year - 2)]; return p === null || p === undefined ? <Text type="secondary">-</Text> : <Text type="secondary">{fmt(p)}</Text>; } },
            { title: 'Where it comes from', render: (_, m) => <div><Text style={{ fontSize: 12 }}>{m.source}</Text>{m.note && <div><Text type="secondary" style={{ fontSize: 12 }}>{m.note}</Text></div>}
              {d.explanations?.[m.label] && <div><Text style={{ fontSize: 12 }}>Why it changed: {d.explanations[m.label].text}</Text></div>}
              <Space size={4} wrap style={{ marginTop: 2 }}>
                {/not classified/.test(m.note || '') && <Button size="small" type="link" style={{ padding: 0 }} onClick={() => history.push('/analytics?classify=1')}>Fix classification</Button>}
                {m.source === 'EHS tools > Legal register' && <Button size="small" type="link" style={{ padding: 0 }} onClick={() => history.push('/ehs-tools?tab=legal-register')}>{/(\d+) not assessed/.test(m.note || '') && !/ 0 not assessed/.test(m.note || '') ? `Review ${(m.note.match(/(\d+) not assessed/) || [])[1]} not assessed` : 'Review legal register'}</Button>}
                {m.source === 'CAPA' && <Button size="small" type="link" style={{ padding: 0 }} onClick={() => history.push('/capa?tab=capa')}>{/(\d+) raised/.test(m.note || '') ? 'See open CAPAs' : 'Open CAPA'}</Button>}
              </Space></div> },
          ]} />
        <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>{d.basis} Click a figure to see the records behind it.</Paragraph>
      </Card>
      </>}
    </div>
  );
}
