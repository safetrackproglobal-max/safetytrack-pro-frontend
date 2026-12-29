// One HSE workspace for each industry, built only from real things: the company's own records and documents,
// the HSE knowledge base, working calculators and the tools that exist in the app. Nothing here is sample data.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useHistory, useLocation, useParams } from 'react-router-dom';
import {
  Alert, Button, Card, Col, Empty, Form, Input, InputNumber, Modal, Popconfirm, Row, Select, Skeleton, Space, Statistic, Table,
  Tag, Typography, message,
} from 'antd';
import {
  AlertOutlined, AuditOutlined, BookOutlined, CalculatorOutlined, DeleteOutlined, DeleteRowOutlined, EditOutlined, ExperimentOutlined, FileTextOutlined,
  FolderOutlined, GlobalOutlined, PlusOutlined, SafetyCertificateOutlined, TeamOutlined, WarningOutlined, CheckSquareOutlined, CloudOutlined, ClusterOutlined, ThunderboltOutlined,
} from '@ant-design/icons';
import { apiDelete, apiGet, apiPost, apiPut } from '../../../services/api';
import DashboardOverview from '../../../components/dashboard/DashboardOverview';
import { useChemicalTabs } from './chemical/ChemicalSafety';
import ChemicalLab from './chemical/ChemicalLab';
import ChemicalWaste from './chemical/ChemicalWaste';
import { Approval, ChemExposure, MajorHazard, Spill } from './chemical/ChemicalPart3';
import { ChemAnalytics, ChemAssessments, EmergencyCover, HealthChecks } from './chemical/ChemicalPart4';
import ChemicalFolders from './chemical/ChemicalFolders';
import { ChemOverview, ContainerLabels, StorePlanner } from './chemical/ChemicalPart5';
import { ExposurePlan, GroupsReview, Reorders, SdsRequests, StoreLimits, Stocktake, Substitution } from './chemical/ChemicalPart6';
import SdsRegister from '../../../components/sds/SdsRegister';
import SatelliteAnalytics from '../../../components/satellite/SatelliteAnalytics';
import { useOilGasTabs } from './oilgas/OilGas';
import { useMiningTabs } from './mining/Mining';
import { useGeneralTabs } from './general/General';
import { RiskCalc, NoiseCalc, GasCalc } from '../../../components/tools/Calculators';
import { useConstructionTabs } from './construction/Construction';
import { useHealthcareTabs } from './healthcare/LabSafety';
import { useMaritimeTabs } from './maritime/Maritime';
import { useAviationTabs } from './aviation/Aviation';
import IndustryHeader from './IndustryHeader';
import IndustryHazards from './IndustryHazards';
import { industryGroups } from './industryNav';
import { useHiddenModules } from '../../../services/companyModules';
import SectionBoundary from '../../../components/SectionBoundary';
import { AppstoreOutlined, BuildOutlined, GoldOutlined, MedicineBoxOutlined, QrcodeOutlined, RocketOutlined } from '@ant-design/icons';

const LOGO = { oil_gas: <ThunderboltOutlined />, construction: <BuildOutlined />, healthcare: <MedicineBoxOutlined />, mining: <GoldOutlined />,
  chemical: <ExperimentOutlined />, aviation: <RocketOutlined />, maritime: <RocketOutlined />, general: <SafetyCertificateOutlined /> };

const { Text, Paragraph } = Typography;

export const INDUSTRIES = {
  construction: {
    name: 'Construction', color: '#fa8c16', tasks: ['height', 'excavation', 'lifting', 'vehicle', 'energy'], calcs: ['risk', 'noise'],
    intro: 'Work at height, excavations, lifting, plant and temporary works on building and civil sites.',
    standards: ['OSHA 29 CFR 1926 - Construction safety', 'CDM 2015 (UK) - Construction design and management', 'ISO 45001 - OH&S management systems'],
  },
  oil_gas: {
    name: 'Oil & Gas', color: '#d46b08', tasks: ['hotwork', 'confined', 'energy', 'pressure', 'lifting'], calcs: ['risk', 'gas', 'noise'], og: true,
    intro: 'Process safety, permits, isolation and gas testing for upstream, midstream and downstream sites.',
    standards: ['OSHA 29 CFR 1910.119 - Process Safety Management', 'API RP 754 - Process safety performance indicators', 'IOGP Life-Saving Rules', 'ISO 45001 - OH&S management systems'],
  },
  mining: {
    name: 'Mining', color: '#8c6d1f', tasks: ['vehicle', 'energy', 'excavation', 'confined', 'heat'], calcs: ['risk', 'noise', 'gas'],
    intro: 'Mobile plant, ground control, isolation, dust and noise for surface and underground mines.',
    standards: ['MSHA 30 CFR Parts 46 and 48 - Miner training', 'MSHA 30 CFR Parts 56 and 57 - Metal and non-metal mine safety', 'ICMM - Critical control management', 'ISO 45001 - OH&S management systems'],
  },
  maritime: {
    name: 'Maritime', color: '#1677ff', tasks: ['confined', 'lifting', 'hotwork', 'height'], calcs: ['risk', 'gas'],
    intro: 'Enclosed space entry, lifting, hot work and working aloft on vessels, ports and offshore units.',
    standards: ['SOLAS - Safety of Life at Sea', 'ISM Code - International Safety Management', 'MARPOL - Prevention of pollution from ships', 'STCW - Training and certification of seafarers'],
  },
  healthcare: {
    name: 'Healthcare', color: '#cf1322', tasks: ['chemical', 'general', 'machinery'], calcs: ['risk'],
    intro: 'Staff safety, sharps, hazardous drugs, manual handling and infection control in clinics and hospitals.',
    standards: ['OSHA 29 CFR 1910.1030 - Bloodborne pathogens', 'WHO - Patient safety and health worker safety', 'ISO 45001 - OH&S management systems'],
  },
  aviation: {
    name: 'Aviation', color: '#531dab', tasks: ['vehicle', 'height', 'hotwork', 'chemical'], calcs: ['risk', 'noise'],
    intro: 'Ramp, hangar, fuelling and maintenance safety under a safety management system.',
    standards: ['ICAO Annex 19 - Safety Management', 'ICAO Doc 9859 - Safety Management Manual', 'ISO 45001 - OH&S management systems'],
  },
  chemical: {
    name: 'Chemical', color: '#08979c', tasks: ['chemical', 'confined', 'hotwork', 'pressure', 'energy'], calcs: ['risk', 'gas'], chem: true,
    intro: 'Chemical register, mixing checks, lab tools, waste and documents for chemical plants, stores and labs.',
    standards: ['OSHA 29 CFR 1910.119 - Process Safety Management', 'OSHA 29 CFR 1910.1200 - Hazard Communication (GHS)', 'ISO 45001 - OH&S management systems'],
  },
  general: {
    name: 'General Industry', color: '#389e0d', tasks: ['machinery', 'energy', 'chemical', 'height', 'general'], calcs: ['risk', 'noise'],
    intro: 'Machinery, isolation, chemicals, working at height and everyday hazards for any workplace.',
    standards: ['ISO 45001 - OH&S management systems', 'OSHA 29 CFR 1910 - General industry standards'],
  },
};


// ------------------------------------------------------------------ calculators (formulas shown, inputs checked)
// ------------------------------------------------------------------ page
const IndustryWorkspace = ({ industryId }) => {
  const history = useHistory();
  const location = useLocation();
  const cfg = INDUSTRIES[industryId] || INDUSTRIES.general;
  const key = INDUSTRIES[industryId] ? industryId : 'general';
  const hiddenMods = useHiddenModules();
  const chem = useChemicalTabs(!!cfg.chem);
  const ogTabs = useOilGasTabs(!!cfg.og);
  const mnTabs = useMiningTabs(key === 'mining');
  const gnTabs = useGeneralTabs(key === 'general');
  const cnTabs = useConstructionTabs(key === 'construction');
  const hcTabs = useHealthcareTabs(key === 'healthcare');
  const mrTabs = useMaritimeTabs(key === 'maritime');
  const avTabs = useAviationTabs(key === 'aviation');
  const { tab: pathTab } = useParams();   // /hse/construction/dcrfi works like ?tab=dcrfi
  const tabParam = new URLSearchParams(location.search).get('tab') || pathTab || 'overview';
  const setTab = (k) => history.replace({ pathname: location.pathname, search: k === 'overview' ? '' : `?tab=${k}` });
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  // ?tab=register&item=ID (link from a container scan) opens that chemical once the register has loaded
  const itemParam = new URLSearchParams(location.search).get('item');
  const chemLoaded = !!chem.ctx?.data;
  useEffect(() => { if (itemParam && chemLoaded) chem.ctx.openId(Number(itemParam)); }, [itemParam, chemLoaded]); // eslint-disable-line
  const load = useCallback(async () => {
    try {
      const r = (await apiGet(`/hse/workspace/${key}`)).data || {};
      setD({ ...r, hazards: r.hazards || [], regulations: r.regulations || [], documents: r.documents || [], documents_total: r.documents_total || 0 });
      setErr('');
    } catch (e) { setErr(e?.data?.error || 'Could not load this workspace'); }
  }, [key]);
  useEffect(() => { setD(null); load(); }, [load]);
  const calcs = useMemo(() => cfg.calcs.map((c) => ({
    key: c,
    label: { risk: 'Risk matrix', noise: 'Noise dose', gas: 'Gas test check' }[c],
    children: { risk: <RiskCalc />, noise: <NoiseCalc />, gas: <GasCalc /> }[c],
  })), [cfg]);
  const go = (to) => history.push(to);
  const LINKS = [
    { icon: <SafetyCertificateOutlined />, title: 'Ready Check', text: 'Check life-saving controls before a job', to: '/ready-check' },
    { icon: <WarningOutlined />, title: 'Report an incident', text: 'Incidents and near misses', to: '/incidents' },
    { icon: <AuditOutlined />, title: 'Risk assessment', text: 'Create and review risk assessments', to: '/risk-assessment' },
    { icon: <FileTextOutlined />, title: 'Permits to work', text: 'Issue and track permits', to: '/document-management?tab=ptw' },
    { icon: <BookOutlined />, title: 'Toolbox talks', text: "Today's talk from your own records", to: '/toolbox-talks' },
    { icon: <AlertOutlined />, title: 'Roll call', text: 'Evacuation roll call and drills', to: '/roll-call' },
    { icon: <TeamOutlined />, title: 'Contractors', text: 'Approval, documents and gate check', to: '/contractors' },
    { icon: <ExperimentOutlined />, title: 'AI documents', text: `Generate ${cfg.name} procedures and plans`, to: '/ai-documents' },
  ];
  return (
    <div>
      {(() => {
        const T = {
          overview: { key: 'overview', label: 'Overview', children: (
          <div>
            <DashboardOverview title={`${cfg.name}: company safety status`} />
            {d?.ready_check && (
              <Card size="small" title="Ready Check, last 30 days" style={{ marginBottom: 16, borderRadius: 12 }} extra={<Button type="link" onClick={() => go('/ready-check?tab=board')}>Board</Button>}>
                <Row gutter={12}>
                  <Col xs={12} md={6}><Statistic title="Checks" value={d.ready_check.checks} /></Col>
                  <Col xs={12} md={6}><Statistic title="Work stopped" value={d.ready_check.stops} /></Col>
                  <Col xs={12} md={6}><Statistic title="Stopped now" value={d.ready_check.stopped_now} valueStyle={{ color: d.ready_check.stopped_now ? '#cf1322' : undefined }} /></Col>
                  <Col xs={12} md={6}><Statistic title="Controls in place" value={d.ready_check.score ?? 'No data'} suffix={d.ready_check.score == null ? '' : '%'} /></Col>
                </Row>
              </Card>
            )}
            <Row gutter={[12, 12]}>
              {LINKS.map((l) => (
                <Col xs={24} sm={12} lg={6} key={l.to}>
                  <Card hoverable size="small" style={{ borderRadius: 12, height: '100%' }} onClick={() => go(l.to)}>
                    <Space align="start"><span style={{ fontSize: 22, color: cfg.color }}>{l.icon}</span><div><Text strong>{l.title}</Text><div><Text type="secondary">{l.text}</Text></div></div></Space>
                  </Card>
                </Col>
              ))}
            </Row>
          </div>
        ) },
          hazards: { key: 'hazards', label: 'Hazards and controls', children: <IndustryHazards industry={key} cfg={cfg} regulations={d?.regulations} onTab={setTab} /> },
          tools: { key: 'tools', label: <span><CalculatorOutlined /> Calculators</span>, children: (
          <Row gutter={[16, 16]}>
            {calcs.map((c) => <Col xs={24} lg={12} key={c.key}><Card title={c.label} style={{ borderRadius: 12, height: '100%' }}>{c.children}</Card></Col>)}
          </Row>
        ) },
          documents: { key: 'documents', label: 'Documents', children: (
          <div>
            <Space wrap style={{ marginBottom: 12 }}>
              <Button type="primary" icon={<ExperimentOutlined />} onClick={() => go('/ai-documents')}>Generate a document with AI</Button>
              <Button icon={<FileTextOutlined />} onClick={() => go('/document-management')}>Open Document Management</Button>
            </Space>
            {!d && !err && <Skeleton active />}
            {d && (d.documents.length ? (
              <Table rowKey="id" size="small" pagination={false} scroll={{ x: 520 }} dataSource={d.documents} onRow={(r) => ({ onClick: () => go(`/document-management?tab=documents&doc=${r.id}`), style: { cursor: 'pointer' } })} columns={[
                { title: 'Title', dataIndex: 'title' }, { title: 'Type', dataIndex: 'type' }, { title: 'Status', dataIndex: 'status', render: (s) => <Tag>{s}</Tag> },
                { title: 'Updated', dataIndex: 'updated_at', render: (u) => (u ? new Date(u).toLocaleDateString() : '') },
              ]} />
            ) : <Empty description={`No ${cfg.name} documents yet. Documents saved in Document Management under the ${cfg.name} module appear here.`} />)}
            {d && d.documents_total > d.documents.length && <Paragraph type="secondary" style={{ marginTop: 8 }}>Showing the latest {d.documents.length} of {d.documents_total}.</Paragraph>}
          </div>
        ) },
        };
        // satellite sites of this industry's types, from Environmental > Satellite
        const satTab = (kinds, title) => ({ key: 'satellite', label: <span><GlobalOutlined /> Satellite</span>,
          children: <SatelliteAnalytics view="portfolio" kinds={kinds} title={title} compact /> });
        const docs = cfg.chem ? { ...T.documents, label: <span><FolderOutlined /> Documents</span>, children: <ChemicalFolders /> } : T.documents;
        const items = cfg.chem ? [
          { ...T.overview, children: <><ChemOverview onTab={(k, store) => history.replace({ pathname: location.pathname, search: `?tab=${k}${store ? `&store=${encodeURIComponent(store)}` : ''}` })} />{T.overview.children}</> },
          ...chem.tabs,
          { key: 'storeplan', label: <span><AppstoreOutlined /> Store planner</span>, children: <StorePlanner register={chem.ctx?.data?.items} /> },
          { key: 'labels', label: <span><QrcodeOutlined /> Container QR labels</span>, children: <ContainerLabels register={chem.ctx?.data?.items} /> },
          { key: 'groups', label: <span><SafetyCertificateOutlined /> Reactivity groups</span>, children: <GroupsReview onSaved={chem.ctx?.reload} /> },
          { key: 'stocktake', label: <span><QrcodeOutlined /> Stocktake</span>, children: <Stocktake /> },
          { key: 'limits', label: <span><AppstoreOutlined /> Store limits</span>, children: <StoreLimits /> },
          { key: 'reorder', label: <span><CheckSquareOutlined /> Low stock and reorders</span>, children: <Reorders onTab={(k) => history.replace({ pathname: location.pathname, search: `?tab=${k}` })} /> },
          { key: 'sdsrequests', label: <span><SafetyCertificateOutlined /> SDS requests</span>, children: <SdsRequests /> },
          { key: 'sds', label: <span><SafetyCertificateOutlined /> Safety data sheets</span>, children: <SdsRegister embedded compact /> },
          { key: 'lab', label: <span><ExperimentOutlined /> Chemical lab</span>, children: <ChemicalLab /> },
          { key: 'waste', label: <span><DeleteRowOutlined /> Waste</span>, children: <ChemicalWaste register={chem.ctx?.data?.items} groups={chem.ctx?.groups} /> },
          { key: 'approval', label: <span><CheckSquareOutlined /> New chemical approval</span>, children: <Approval groups={chem.ctx?.groups} onAdded={chem.ctx?.reload} /> },
          { key: 'exposure', label: <span><CloudOutlined /> Exposure monitoring</span>, children: <ChemExposure register={chem.ctx?.data?.items} /> },
          { key: 'exposureplan', label: <span><CloudOutlined /> Air monitoring plan</span>, children: <ExposurePlan register={chem.ctx?.data?.items} /> },
          { key: 'substitution', label: <span><CheckSquareOutlined /> Substitution</span>, children: <Substitution /> },
          { key: 'majorhazard', label: <span><ClusterOutlined /> Major-hazard thresholds</span>, children: <MajorHazard /> },
          { key: 'spill', label: <span><ThunderboltOutlined /> Spill response</span>, children: <Spill register={chem.ctx?.data?.items} /> },
          { key: 'assessment', label: <span><CheckSquareOutlined /> Risk assessment</span>, children: <ChemAssessments register={chem.ctx?.data?.items} /> },
          { key: 'health', label: <span><CloudOutlined /> Health checks</span>, children: <HealthChecks /> },
          { key: 'emergency', label: <span><ThunderboltOutlined /> Spill kits and eyewash</span>, children: <EmergencyCover /> },
          { key: 'chem-analytics', label: <span><ClusterOutlined /> Chemical analytics</span>, children: <ChemAnalytics /> },
          docs, T.hazards, T.tools,
          { key: 'rules', label: <span><BookOutlined /> Rules by country</span>, children: chem.rules },
        ] : cfg.og ? [T.overview, ...ogTabs, satTab(['oil_gas'], 'Oil and gas facilities from space'), T.hazards, T.tools, T.documents]
          : key === 'mining' ? [T.overview, ...mnTabs, satTab(['mine', 'tailings'], 'Mines and tailings from space'), T.hazards, T.tools, T.documents]
          : key === 'general' ? [T.overview, ...gnTabs, satTab(['plant'], 'Plants and factories from space'), T.hazards, T.tools, T.documents]
          : key === 'construction' ? [T.overview, ...cnTabs, satTab(['construction'], 'Construction sites from space'), T.hazards, T.tools, T.documents] : key === 'healthcare' ? [T.overview, ...hcTabs, T.hazards, T.tools, T.documents] : key === 'maritime' ? [T.overview, ...mrTabs, T.hazards, T.tools, T.documents] : key === 'aviation' ? [T.overview, ...avTabs, T.hazards, T.tools, T.documents] : [T.overview, T.hazards, T.tools, T.documents];
        const active = items.some((t) => t.key === tabParam) ? tabParam : 'overview';
        const groups = industryGroups(key, items, hiddenMods);
        const current = items.find((t) => t.key === active);
        return (
          <>
            <IndustryHeader industry={key} cfg={cfg} industries={Object.fromEntries(Object.entries(INDUSTRIES).filter(([k]) => k === key || !hiddenMods.includes(`hse_${k}`)))} groups={groups} active={active} onSelect={setTab} icon={LOGO[key]} />
            <div className="ih-body">
              {active === 'overview' && <Paragraph type="secondary" style={{ marginBottom: 12 }}>{cfg.intro}</Paragraph>}
              {err && <Alert type="error" showIcon message={err} action={<Button onClick={load}>Try again</Button>} style={{ marginBottom: 12 }} />}
              <div key={active}><SectionBoundary resetKey={active}>{current?.children}</SectionBoundary></div>
            </div>
          </>
        );
      })()}
      {chem.drawer}
    </div>
  );
};

export default IndustryWorkspace;
