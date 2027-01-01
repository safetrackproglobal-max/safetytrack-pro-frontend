// Header sections for each industry page (HSE > industry). Every tab key the industry's hooks return must be listed in
// a group here; a tab that is not listed still appears, under "More", so new tabs never disappear.
import React from 'react';
import { isHiddenPath } from '../../../services/companyModules';
import {
  AimOutlined, AlertOutlined, ApartmentOutlined, AuditOutlined, BarChartOutlined, BookOutlined, BuildOutlined, CalculatorOutlined,
  CarOutlined, CheckSquareOutlined, ClusterOutlined, CloudOutlined, DashboardOutlined, DeleteRowOutlined, ExperimentOutlined,
  FallOutlined, FileTextOutlined, FireOutlined, FolderOutlined, InboxOutlined, LineChartOutlined, LockOutlined, MedicineBoxOutlined,
  SafetyCertificateOutlined, SafetyOutlined, SettingOutlined, SoundOutlined, SwapOutlined, TeamOutlined, ThunderboltOutlined, ToolOutlined,
  WarningOutlined, AppstoreOutlined, BlockOutlined, GlobalOutlined,
} from '@ant-design/icons';

const i = (key, label, hint, icon) => ({ key, label, hint, icon });

// industry-specific groups
const BY_INDUSTRY = {
  oil_gas: [
    { key: 'g-work', label: 'Work control', icon: <LockOutlined />, items: [
      i('permits', 'Permits and isolations', 'Isolations, start-of-work gate', <LockOutlined />),
      i('gas', 'Gas tests', 'Readings against limits', <ExperimentOutlined />),
      i('lsr', 'Life-Saving Rules', 'IOGP rules and checks on permits', <SafetyCertificateOutlined />),
      i('simops', 'SIMOPS', 'Jobs that clash in one area', <SwapOutlined />),
      i('zones', 'Zones', 'H2S, flare and restricted areas', <AlertOutlined />),
      i('bypass', 'Bypassed devices', 'Authorised, with an end time', <WarningOutlined />),
    ] },
    { key: 'g-process', label: 'Process safety', icon: <FireOutlined />, items: [
      i('mah', 'Major hazards (bow-tie)', 'Live barrier state per major accident', <FireOutlined />),
      i('sce', 'Safety-critical elements', 'Performance standards and tests', <SafetyOutlined />),
      i('hazop', 'HAZOP / PHA', 'Deviations, recommendations, revalidation', <ApartmentOutlined />),
      i('barriers', 'Barrier health', 'Weak barriers by area', <DashboardOutlined />),
      i('pse', 'Process safety events', 'Tier 1, 2, 3 leaks and releases', <FireOutlined />),
      i('moc', 'Change (MOC)', 'Management of change and PSSR', <ApartmentOutlined />),
      i('detectors', 'Gas detectors', 'Bump tests and calibration', <SafetyOutlined />),
      i('benchmark', 'IOGP benchmark', 'Your rates against IOGP 2024', <BarChartOutlined />),
    ] },
    { key: 'g-plant', label: 'Plant integrity', icon: <ApartmentOutlined />, items: [
      i('integrity', 'Asset integrity', 'Equipment, thickness, remaining life, deferrals', <ApartmentOutlined />),
    ] },
    { key: 'g-emissions', label: 'Emissions', icon: <ExperimentOutlined />, items: [
      i('methane', 'Methane and flaring', 'Leak repair, flaring and venting to the GHG inventory', <ExperimentOutlined />),
      i('satellite', 'Satellite', 'Sites watched from space', <GlobalOutlined />),
    ] },
    { key: 'g-site', label: 'Shift and site', icon: <TeamOutlined />, items: [
      i('handover', 'Shift handover', 'Built from what is live now', <TeamOutlined />),
      i('drops', 'Dropped objects', 'Surveys and findings', <FallOutlined />),
    ] },
  ],
  mining: [
    { key: 'controlroom', label: 'Control room', icon: <AlertOutlined /> },
    { key: 'g-controls', label: 'Critical controls', icon: <SafetyOutlined />, items: [
      i('controls', 'Critical controls', 'Verification and blind spots', <SafetyOutlined />),
      i('tarp', 'Ground TARP', 'Trigger levels and actions', <AimOutlined />),
      i('blast', 'Blasting', 'Clearance before firing', <FireOutlined />),
      i('monitoring', 'Monitoring and sensors', 'Slope, tailings, gas: device feeds', <LineChartOutlined />),
      i('proximity', 'Proximity and collision', 'Vehicles close to people', <CarOutlined />),
      i('satellite', 'Satellite', 'Pits, dumps and tailings from space, ground movement', <GlobalOutlined />),
    ] },
    { key: 'g-people', label: 'People', icon: <TeamOutlined />, items: [
      i('fatigue', 'Fit for shift', 'Fatigue check before work', <AlertOutlined />),
      i('tagboard', 'Underground tag board', 'Who is underground now', <TeamOutlined />),
      i('exposure', 'Dust and silica', 'Exposure against limits', <CloudOutlined />),
    ] },
    { key: 'g-plant', label: 'Mobile plant', icon: <CarOutlined />, items: [
      i('fleet', 'Fleet pre-start', 'Checks before the shift', <CarOutlined />),
    ] },
  ],
  general: [
    { key: 'g-ppe', label: 'PPE', icon: <SafetyOutlined />, items: [
      i('ppe', 'PPE stock and handing out', 'Who has what, and until when', <SafetyOutlined />),
    ] },
    { key: 'g-machines', label: 'Machines', icon: <ToolOutlined />, items: [
      i('lockout', 'Machine lockout', 'Isolation steps per machine', <LockOutlined />),
      i('guarding', 'Guarding', 'Guard checks and findings', <ToolOutlined />),
      i('satellite', 'Satellite', 'Plant sites from space', <GlobalOutlined />),
    ] },
    { key: 'g-warehouse', label: 'Warehouse', icon: <InboxOutlined />, items: [
      i('racking', 'Racking', 'Damage reports, red / amber / green', <BuildOutlined />),
      i('traffic', 'Forklift traffic', 'Zones and pedestrian routes', <CarOutlined />),
      i('lifting', 'Manual handling', 'NIOSH lifting calculator', <InboxOutlined />),
    ] },
    { key: 'g-noise-dust', label: 'Noise & dust', icon: <SoundOutlined />, items: [
      i('noise', 'Noise exposure', 'Daily dose, EU and OSHA limits, protectors', <SoundOutlined />),
      i('hearing', 'Hearing tests', 'Audiograms and hearing shifts', <MedicineBoxOutlined />),
      i('dust', 'Combustible dust', 'Dust register and housekeeping checks', <FireOutlined />),
    ] },
  ],
  construction: [
    { key: 'g-daily', label: 'Daily site', icon: <BuildOutlined />, items: [
      i('diary', 'Site diary', 'Signed daily record of the site', <BuildOutlined />),
      i('siteplan', 'Site plan', 'Live status pinned on the site drawing', <BuildOutlined />),
      i('clash', 'Trade clash', 'Lookahead: trades that must not overlap', <WarningOutlined />),
      i('swms', 'SWMS and pre-task', 'Method statements signed by the crew', <WarningOutlined />),
      i('firewatch', 'Fire watch', 'Countdown after hot work', <WarningOutlined />),
      i('traffic', 'Traffic', 'Plant and people, daily route check', <WarningOutlined />),
      i('projects', 'Project KPIs', 'Safety performance per project', <ApartmentOutlined />),
      i('satellite', 'Satellite', 'Site footprint, fires and flooding from space', <GlobalOutlined />),
    ] },
    { key: 'g-fatal', label: 'Fatal risks', icon: <WarningOutlined />, items: [
      i('falls', 'Falls', 'Openings, edges and rescue plans', <WarningOutlined />),
      i('dig', 'Permit to dig', 'Buried services and overhead lines', <WarningOutlined />),
      i('electrical', 'Temporary electrical', 'Tool tests, RCDs and boards', <WarningOutlined />),
      i('cndrops', 'Dropped objects', 'Things that can fall from height', <WarningOutlined />),
      i('plant', 'Plant and people', 'Near misses and proximity alerts', <WarningOutlined />),
    ] },
    { key: 'g-people', label: 'People and health', icon: <ApartmentOutlined />, items: [
      i('heat', 'Heat stress', 'WBGT, work/rest, water and new workers', <WarningOutlined />),
      i('induction', 'Site induction', 'On the phone, in their language, with a quiz', <ApartmentOutlined />),
      i('wellbeing', 'Mental health', 'Anonymous check-in, peer support, psychosocial risk', <ApartmentOutlined />),
      i('fatigue', 'Fatigue', 'Long shifts and days in a row from sign-in', <WarningOutlined />),
      i('welfare', 'Welfare and housing', 'Site welfare and worker accommodation', <ApartmentOutlined />),
      i('health', 'Silica and vibration', 'OSHA Table 1 and daily vibration exposure', <WarningOutlined />),
      i('subcontractors', 'Subcontractor scorecard', 'Safety score per firm', <ApartmentOutlined />),
    ] },
    { key: 'g-site', label: 'Site work', icon: <BuildOutlined />, items: [
      i('scaffolds', 'Scaffold tags', 'Inspections and tag status', <BuildOutlined />),
      i('excavations', 'Excavations', 'Daily checks and protection', <WarningOutlined />),
      i('tempworks', 'Temporary works', 'Design check, permit to load and strike', <ApartmentOutlined />),
      i('demolition', 'Demolition', 'Surveys, asbestos and start gate', <WarningOutlined />),
      i('legal', 'Legal pack', 'Documents the law needs, by country', <ApartmentOutlined />),
      i('design', 'Design risks', 'Risks the design could not remove', <ApartmentOutlined />),
      { key: 'lift-link', label: 'Lifting operations', hint: 'Lift plans and crane checks', icon: <ApartmentOutlined />, to: '/lifting' },
    ] },
    { key: 'g-docs', label: 'Document control', icon: <BuildOutlined />, items: [
      i('dcreg', 'Drawing register', 'Revisions, review codes, is it current?', <BuildOutlined />),
      i('dctr', 'Transmittals', 'Send drawings, track who confirmed', <BuildOutlined />),
      i('dcrfi', 'RFIs', 'Questions to the designer, with due dates', <BuildOutlined />),
    ] },
  ],
  healthcare: [
    { key: 'g-clinical', label: 'Lab and clinical', icon: <MedicineBoxOutlined />, items: [
      i('board', 'Lab readiness', 'What needs attention', <ExperimentOutlined />),
      i('exposures', 'Sharps and exposures', 'Exposure clock and follow-up', <MedicineBoxOutlined />),
      i('infections', 'Infections and outbreaks', 'Rates, cases and measures', <ExperimentOutlined />),
      i('hand-hygiene', 'Hand hygiene', 'Observation rounds and compliance', <SafetyOutlined />),
      i('agents', 'Biological agents', 'Agents and containment', <SafetyOutlined />),
      i('lab', 'Lab safety', 'Checks and equipment', <ExperimentOutlined />),
    ] },
  ],
  maritime: [
    { key: 'g-voyage', label: 'Ship and voyage', icon: <GlobalOutlined />, items: [
      i('vessels', 'Vessels', 'Ships, limits and certificates', <GlobalOutlined />),
      i('passage', 'Passage plans', 'Distance, arrival, water under the keel', <AimOutlined />),
      i('charts', 'Charts and publications', 'Corrected to the last notice', <BookOutlined />),
      i('cargo', 'Loading and stability', 'Hold limits and GM', <InboxOutlined />),
    ] },
    { key: 'g-rules', label: 'Inspections and crew', icon: <AuditOutlined />, items: [
      i('psc', 'Port State Control', 'Deficiencies until put right', <AuditOutlined />),
      i('ballast', 'Ballast water', 'Record of every operation', <CloudOutlined />),
      i('rest', 'Hours of rest', 'Daily and weekly rest of the crew', <TeamOutlined />),
      { key: 'm-stcw', label: 'STCW certificates', hint: 'Crew certificates and end dates', icon: <SafetyCertificateOutlined />, to: '/competence' },
    ] },
    { key: 'g-vessel', label: 'Enclosed spaces', icon: <TeamOutlined />, items: [
      i('spaces', 'Enclosed spaces', 'Entry with atmosphere tests', <TeamOutlined />),
      i('drills', 'Entry and rescue drills', 'Drills and due dates', <AlertOutlined />),
      i('msettings', 'Limits', 'Company gas limits', <SettingOutlined />),
    ] },
  ],
  chemical: [
    { key: 'g-chem', label: 'Chemicals', icon: <SafetyOutlined />, items: [
      i('register', 'Chemical register', 'GHS hazards and SDS', <SafetyOutlined />),
      i('sds', 'Safety data sheets', 'Supplier SDS: review, revisions, QR', <SafetyCertificateOutlined />),
      i('compatibility', 'Mixing and storage check', 'Incompatible pairs', <SwapOutlined />),
      i('storeplan', 'Store planner', 'Which chemicals share a cabinet', <AppstoreOutlined />),
      i('labels', 'Container QR labels', 'Scan to record use and moves', <SafetyOutlined />),
      i('stocktake', 'Stocktake', 'Scan every container in a store', <SafetyOutlined />),
      i('limits', 'Store limits', 'Quantity limits per store', <AppstoreOutlined />),
      i('groups', 'Reactivity groups', 'Confirm groups in one step', <SwapOutlined />),
      i('reorder', 'Low stock and reorders', 'Reorder through approval', <CheckSquareOutlined />),
      i('sdsrequests', 'SDS requests', 'Ask suppliers for the latest SDS', <SafetyCertificateOutlined />),
      i('alerts', 'Alerts', 'Missing SDS, expiry, low stock', <AlertOutlined />),
      i('chem-analytics', 'Chemical analytics', 'Charts: hazards, expiry, exposure, spills', <BarChartOutlined />),
      i('approval', 'New chemical approval', 'Check before it arrives', <CheckSquareOutlined />),
    ] },
    { key: 'g-control', label: 'Exposure and response', icon: <CloudOutlined />, items: [
      i('assessment', 'Chemical risk assessment', 'Task rating and controls', <AuditOutlined />),
      i('exposure', 'Exposure monitoring', 'Results against limits', <CloudOutlined />),
      i('exposureplan', 'Air monitoring plan', 'Next sample per exposure group', <CloudOutlined />),
      i('substitution', 'Substitution', 'Safer alternatives for high-hazard chemicals', <SwapOutlined />),
      i('health', 'Health checks', 'Exposed workers, due dates', <MedicineBoxOutlined />),
      i('spill', 'Spill response', 'What to do for each chemical', <ThunderboltOutlined />),
      i('emergency', 'Spill kits and eyewash', 'Cover at each store', <AlertOutlined />),
      i('waste', 'Waste', 'Waste log and segregation', <DeleteRowOutlined />),
      i('majorhazard', 'Major-hazard thresholds', 'Seveso / PSM quantities', <ClusterOutlined />),
      i('lab', 'Chemical lab', 'Lab calculators', <ExperimentOutlined />),
    ] },
  ],
  aviation: [
    { key: 'g-crew', label: 'Pilots and tools', icon: <TeamOutlined />, items: [
      i('pilots', 'Pilot log and currency', 'Flights, simulator, 90-day rule', <TeamOutlined />),
      i('tools-control', 'Tool control', 'Signed out, signed in, missing', <ToolOutlined />),
      { key: 'av-cert', label: 'Licences, medicals and checks', hint: 'End dates for every person', icon: <SafetyCertificateOutlined />, to: '/competence' },
    ] },
    { key: 'g-sms', label: 'Safety management (SMS)', icon: <SafetyCertificateOutlined />, items: [
      i('sms', 'SMS readiness', 'ICAO elements and their evidence', <SafetyCertificateOutlined />),
      i('sms-reports', 'Safety reports', 'Occurrences and hazards, confidential or anonymous', <AlertOutlined />),
      i('sms-hazards', 'Hazard register', 'ICAO 5 x 5 risk matrix, mitigations, residual risk', <AuditOutlined />),
      i('sms-spis', 'Safety performance', 'Indicators with targets and alert levels', <LineChartOutlined />),
      i('sms-setup', 'SMS set-up', 'Accountable executive, safety manager, policy', <SettingOutlined />),
    ] },
  ],
};

// the app tools every industry uses (links to their own pages)
const DAILY = { key: 'g-daily', label: 'Daily HSE', icon: <AppstoreOutlined />, items: [
  { key: 'd-rc', label: 'Ready Check', hint: 'Life-saving controls before a job', icon: <SafetyCertificateOutlined />, to: '/ready-check' },
  { key: 'd-inc', label: 'Incidents', hint: 'Report and investigate', icon: <WarningOutlined />, to: '/incidents' },
  { key: 'd-ra', label: 'Risk assessment', hint: 'Hazards, ratings, controls', icon: <AuditOutlined />, to: '/risk-assessment' },
  { key: 'd-insp', label: 'Inspections', hint: 'Checklists and actions', icon: <CheckSquareOutlined />, to: '/inspections' },
  { key: 'd-capa', label: 'CAPA', hint: 'Actions tracked to closure', icon: <AimOutlined />, to: '/capa' },
  { key: 'd-ptw', label: 'Permits to work', hint: 'Issue and approve permits', icon: <FileTextOutlined />, to: '/document-management?tab=ptw' },
  { key: 'd-tbt', label: 'Toolbox talks', hint: 'Daily talk with attendance', icon: <SoundOutlined />, to: '/toolbox-talks' },
  { key: 'd-roll', label: 'Roll call', hint: 'Evacuation and drills', icon: <AlertOutlined />, to: '/roll-call' },
  { key: 'd-con', label: 'Contractors', hint: 'Approval and gate check', icon: <TeamOutlined />, to: '/contractors' },
  { key: 'd-ai', label: 'AI documents', hint: 'Procedures and plans', icon: <ExperimentOutlined />, to: '/ai-documents' },
  { key: 'd-esg', label: 'ESG reporting', hint: 'GRI figures from your records', icon: <BarChartOutlined />, to: '/esg' },
] };

/** groups for HoverNav. tabs = [{ key, label }] the page really has. */
export const industryGroups = (industry, tabs, hidden = []) => {
  const have = new Set(tabs.map((t) => t.key));
  const listed = new Set();
  const own = (BY_INDUSTRY[industry] || [])
    .map((g) => (g.items ? { ...g, items: g.items.filter((x) => x.to || have.has(x.key)) } : g))   // a group without items is one top-level section
    .filter((g) => (g.items ? g.items.length : have.has(g.key)));
  own.forEach((g) => (g.items ? g.items.forEach((x) => listed.add(x.key)) : listed.add(g.key)));
  const tools = { key: 'g-tools', label: 'Tools and documents', icon: <CalculatorOutlined />, items: [
    have.has('tools') && i('tools', 'Calculators', 'Risk matrix, noise, gas', <CalculatorOutlined />),
    have.has('documents') && i('documents', 'Documents', 'Your documents for this industry', <FolderOutlined />),
    have.has('rules') && i('rules', 'Rules by country', 'Chemical laws and limits', <BookOutlined />),
  ].filter(Boolean) };
  ['overview', 'hazards', 'tools', 'documents', 'rules'].forEach((k) => listed.add(k));
  const more = tabs.filter((t) => !listed.has(t.key)).map((t) => ({ key: t.key, label: t.label, icon: <BlockOutlined /> }));
  return [
    { key: 'overview', label: 'Overview', icon: <DashboardOutlined /> },
    { key: 'hazards', label: 'Hazards and controls', icon: <WarningOutlined /> },
    ...own,
    ...(more.length ? [{ key: 'g-more', label: 'More', icon: <AppstoreOutlined />, items: more }] : []),
    ...(tools.items.length ? [tools] : []),
    { ...DAILY, items: DAILY.items.filter((x) => !isHiddenPath(x.to, hidden)) },
  ];
};
