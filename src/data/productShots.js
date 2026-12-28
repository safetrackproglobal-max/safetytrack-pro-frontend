// Real screenshots of SafeTrack Pro (taken from the demo company on the live app, example data) for the public pages.
// Files: /img/app/<id>-640.webp and -1280.webp (desktop), -390.webp and -780.webp (phone). Only pages with a matching
// screen get pictures: never a screen of a different feature.
export const SHOT_STYLE = 'aurora'; // aurora | slate | sunrise (see marketing.css .mk-shots-*)

export const SHOTS = {
  dashboard: ['Company dashboard: what needs attention across sites'], today: ['Today on site: one board for the day\'s actions'],
  incidents: ['Incident register with status, severity and investigations'], risk: ['Risk assessments with ratings and controls'],
  inspections: ['Inspections and checklists with actions from failed items'], capa: ['CAPA tracker: owners, due dates and effectiveness checks'],
  readycheck: ['Ready Check: life-saving controls confirmed before a task'], aidocs: ['AI document generator with the company template library'],
  docs: ['Document control: versions, approvals and read-and-acknowledge'], analytics: ['Safety analytics: lagging and leading indicators'],
  esg: ['ESG report: completeness, data checks and figures with their sources'], esg_mat: ['Double materiality assessment with the heatmap'],
  esg_s3: ['Scope 3 by the 15 GHG Protocol categories'], esg_disc: ['ESRS disclosure checklist from your materiality'],
  env: ['Environmental management: GHG, monitoring and incidents'], satellite: ['Satellite monitoring of your sites'],
  lifting: ['Lift planning with crane checks'], competence: ['Competence matrix: training and expiry by person'],
  rollcall: ['Emergency roll call by muster point'], contractors: ['Contractor register with documents and approvals'],
  toolbox: ['Toolbox talks with attendance'], voice: ['Workplace Voice: anonymous worker reports and responses'],
  sitecheck: ['Site Check: photo review with the fix list'], firstaid: ['First aid needs, first aiders and treatment log'],
  injury: ['Injury cases and the OSHA log'], sif: ['SIF review: potential serious injuries by energy type'],
  signin: ['Site sign-in by QR code at the gate'], camera: ['Camera monitoring with safety detections'],
  chem: ['Chemical overview: what needs doing, stores and hazard mix'], chem_store: ['Store planner: which chemicals can share a cabinet'],
  chem_sds: ['Safety data sheet register with review dates'], chem_labels: ['Container QR labels for chemical tracking'],
  og_permits: ['Permit to work with the isolation and gas test gate'], og_gas: ['Gas tests with limits and re-test times'],
  og_simops: ['SIMOPS: clashes between simultaneous operations'], og_moc: ['Management of change with reviews and actions'],
  og_hazop: ['HAZOP / PHA recommendations tracking'], og_methane: ['Methane: leak repair, flaring and venting'],
  og_drops: ['Dropped objects survey and findings'], mn_controls: ['Mining critical controls and verifications'],
  mn_tarp: ['Ground TARP with trigger levels'], mn_fatigue: ['Fit for shift and fatigue checks'],
  gn_lockout: ['Machine lockout procedures and isolation points'], gn_guarding: ['Machine guarding assessments'],
  gn_racking: ['Racking inspections with damage ratings'], gn_noise: ['Hearing conservation: noise exposure and audiometry'],
  cn_diary: ['Construction site diary'], cn_scaffolds: ['Scaffold register with tag status'], cn_excavations: ['Excavation permits and inspections'],
  cn_tempworks: ['Temporary works register and checks'], cn_siteplan: ['Site logistics plan'], cn_swms: ['SWMS with worker sign-on'],
  cn_induction: ['Site induction with a QR link'], cn_heat: ['Heat stress planning from the forecast'], cn_clash: ['Trade clash lookahead'],
  cn_legal: ['Construction legal checklist'], cn_design: ['Designer risk register'], cn_dcreg: ['Drawing register with revisions'],
  cn_welfare: ['Worker accommodation and welfare inspections'], hc_exposures: ['Sharps and exposure follow-up clock'], hc_lab: ['Lab safety checks and equipment'],
  mr_spaces: ['Enclosed space entry with atmosphere tests'], av_sms: ['Aviation SMS readiness by ICAO element'], ehs_tools: ['EHS tools'],
  legal: ['Legal register with compliance status'],
  p_readycheck: ['Ready Check on a phone', 'phone'], p_today: ['Today on site on a phone', 'phone'], p_incident: ['Reporting from a phone', 'phone'],
  p_rollcall: ['Roll call on a phone', 'phone'],
};

export const PAGE_SHOTS = {
  'ai-camera-monitoring': ['camera', 'sitecheck'], 'ehs-software': ['dashboard', 'today', 'p_today'], 'incident-reporting-software': ['incidents', 'injury', 'p_incident'],
  'permit-to-work-software': ['og_permits', 'readycheck', 'p_readycheck'], 'document-control-software': ['docs', 'cn_dcreg'],
  'environmental-monitoring-software': ['env', 'satellite'], 'ai-risk-assessment-software': ['risk'], 'capa-software': ['capa'],
  'safety-inspection-software': ['inspections'], 'chemical-safety-software': ['chem', 'chem_store', 'chem_labels'], 'laboratory-safety-software': ['hc_lab', 'hc_exposures'],
  'lockout-tagout-software': ['gn_lockout'], 'enclosed-space-entry-software': ['mr_spaces'], 'ready-check-software': ['readycheck', 'p_readycheck'],
  'simops-management-software': ['og_simops'], 'management-of-change-software': ['og_moc'], 'mining-critical-controls': ['mn_controls'],
  'ground-tarp-software': ['mn_tarp'], 'fit-for-shift-assessment': ['mn_fatigue'], 'lift-planning-software': ['lifting'], 'site-induction-software': ['cn_induction', 'signin'],
  'visitor-sign-in-app': ['signin'], 'contractor-management-software': ['contractors'], 'swms-software': ['cn_swms'], 'training-matrix-software': ['competence'],
  'emergency-roll-call-app': ['rollcall', 'p_rollcall'], 'osha-300-log-software': ['injury'], 'sif-prevention-software': ['sif'],
  'heat-stress-management-software': ['cn_heat'], 'hot-work-permit-software': ['og_permits'], 'scaffold-inspection-software': ['cn_scaffolds'],
  'excavation-safety-software': ['cn_excavations'], 'temporary-works-software': ['cn_tempworks'], 'site-logistics-plan-software': ['cn_siteplan'],
  'worker-accommodation-inspection-software': ['cn_welfare'], 'trade-clash-lookahead-software': ['cn_clash'], 'construction-legal-checklist': ['cn_legal'],
  'design-risk-register-software': ['cn_design'], 'fatigue-management-software': ['mn_fatigue'], 'sds-management-software': ['chem_sds', 'chem_labels'],
  'gas-testing-software': ['og_gas'], 'dropped-objects-software': ['og_drops'], 'racking-inspection-software': ['gn_racking'], 'machine-guarding-software': ['gn_guarding'],
  'environmental-management-software': ['env'], 'lifting-equipment-inspection-software': ['lifting'], 'enterprise-ehs-software': ['dashboard', 'analytics'],
  'aviation-safety-management-system': ['av_sms'], 'hearing-conservation-software': ['gn_noise'], 'ai-hse-document-generator': ['aidocs'],
  'compliance-management-software': ['legal'], 'hse-dashboard-software': ['dashboard', 'today'], 'hse-analytics-software': ['analytics'],
  'workforce-management-software': ['competence'], 'toolbox-talk-generator': ['toolbox'], 'anonymous-safety-reporting': ['voice'], 'site-check-software': ['sitecheck'],
  'crane-load-chart-software': ['lifting'], 'hazop-pha-software': ['og_hazop'], 'methane-ldar-flaring-software': ['og_methane'], 'esg-reporting-software': ['esg', 'esg_mat'],
  'scope-3-emissions-software': ['esg_s3'], 'csrd-esrs-reporting-software': ['esg_disc', 'esg_mat'], 'satellite-environmental-monitoring': ['satellite'],
  'air-water-quality-monitoring-software': ['env'], 'construction-site-diary-software': ['cn_diary'], 'first-aid-management-software': ['firstaid'],
  'construction-document-control-software': ['cn_dcreg'],
  // industry pages
  healthcare: ['hc_exposures', 'hc_lab'], 'oil-and-gas': ['og_permits', 'og_methane'], construction: ['cn_diary', 'cn_siteplan'], manufacturing: ['gn_lockout', 'gn_guarding'],
  maritime: ['mr_spaces'], aviation: ['av_sms'], mining: ['mn_controls', 'mn_tarp'], chemical: ['chem', 'chem_store'],
};

// ids that were captured (filled in by shots.py from the screenshots that exist)
export const AVAILABLE = new Set(['analytics', 'av_sms', 'capa', 'chem', 'chem_labels', 'chem_sds', 'chem_store', 'cn_dcreg', 'cn_excavations', 'cn_heat', 'cn_scaffolds', 'cn_tempworks', 'competence', 'contractors', 'dashboard', 'docs', 'env', 'esg', 'esg_disc', 'esg_mat', 'esg_s3', 'firstaid', 'gn_guarding', 'gn_lockout', 'gn_noise', 'gn_racking', 'incidents', 'injury', 'legal', 'lifting', 'mn_controls', 'mn_tarp', 'mr_spaces', 'og_drops', 'og_gas', 'og_hazop', 'og_methane', 'og_moc', 'og_permits', 'p_incident', 'p_readycheck', 'p_rollcall', 'p_today', 'readycheck', 'risk', 'rollcall', 'satellite', 'sitecheck', 'today', 'voice']);

// at most 2 screenshots a page (user decision 2026-12-28); pages without one get the styled highlights instead
export const shotsFor = (slug) => (PAGE_SHOTS[slug] || []).filter((id) => AVAILABLE.has(id) && SHOTS[id]).slice(0, 2).map((id) => ({
  id, caption: SHOTS[id][0], phone: SHOTS[id][1] === 'phone',
}));
