// Free document -> the SafeTrack Pro product pages that do the same job in the app (2026-12-29).
// Specific title rules first, then a default for the document type; at most 3 products, plus the industry page.
// Only slugs of real product pages (marketingPages SOLUTIONS / INDUSTRIES) are used.
const RULES = [
  [/gas test|h2s|hydrogen sulph/, 'gas-testing-software'],
  [/simops|simultaneous op/, 'simops-management-software'],
  [/confined space|enclosed space/, 'enclosed-space-entry-software'],
  [/hot work|welding/, 'hot-work-permit-software'],
  [/lockout|tagout|loto/, 'lockout-tagout-software'],
  [/isolation|energy control/, 'isolation-management-software'],
  [/crane|lift plan|lifting operation|rigging/, 'lift-planning-software'],
  [/lifting equipment|sling|hoist/, 'lifting-equipment-inspection-software'],
  [/scaffold/, 'scaffold-inspection-software'],
  [/excavat|trench/, 'excavation-safety-software'],
  [/temporary work|formwork|falsework/, 'temporary-works-software'],
  [/asbestos|demolition/, 'asbestos-register-software'],
  [/dropped object|working at height|work at height/, 'dropped-objects-software'],
  [/forklift|material handling|pallet/, 'forklift-safety-software'],
  [/racking/, 'racking-inspection-software'],
  [/machine|guarding|conveyor|press /, 'machine-guarding-software'],
  [/noise|hearing/, 'hearing-conservation-software'],
  [/heat stress|hot weather|heat illness/, 'heat-stress-management-software'],
  [/fatigue|fitness for duty|fit for shift/, 'fatigue-management-software'],
  [/chemical|coshh|hazardous substance|safety data sheet/, 'sds-management-software'],
  [/laborator/, 'laboratory-safety-software'],
  [/dewater|flood|storm|rain/, 'flood-risk-planning-software'],
  [/blast/, 'mining-critical-controls'],
  [/ground support|ground control|slope|highwall|tailings/, 'ground-tarp-software'],
  [/emergency|evacuat|muster|fire drill/, 'emergency-roll-call-app'],
  [/first aid/, 'first-aid-management-software'],
  [/incident|accident|investigation|near miss/, 'incident-reporting-software'],
  [/management of change|\bmoc\b|pre-?startup|pssr/, 'management-of-change-software'],
  [/hazop|process hazard/, 'hazop-pha-software'],
  [/bow.?tie|major accident|safety case/, 'bow-tie-software'],
  [/methane|flaring|leak detection/, 'methane-ldar-flaring-software'],
  [/calibration|measurement equipment|maintenance/, 'equipment-maintenance-tracking-software'],
  [/electrical|portable appliance|test and tag/, 'test-and-tag-software'],
  [/contractor|bridging|subcontract/, 'contractor-management-software'],
  [/training|competenc/, 'training-matrix-software'],
  [/induction/, 'site-induction-software'],
  [/visitor|sign.?in/, 'visitor-sign-in-app'],
  [/toolbox/, 'toolbox-talk-generator'],
  [/aviation|hangar|aircraft|airside|ramp|runway/, 'aviation-safety-management-system'],
  [/violence|psycholog|stress|wellbeing/, 'psychosocial-risk-software'],
  [/environment|spill|waste|pollution/, 'environmental-management-software'],
  [/audit/, 'compliance-management-software'],
  [/inspection|checklist/, 'safety-inspection-software'],
];
const BY_TYPE = {
  'Permit to Work': 'permit-to-work-software', 'Risk Assessment': 'ai-risk-assessment-software', 'Job Safety Analysis': 'swms-software',
  'Safety Plan': 'ai-hse-document-generator', 'Emergency Plan': 'emergency-roll-call-app', 'Checklist': 'safety-inspection-software',
  'Inspection Form': 'safety-inspection-software', 'Incident Form': 'incident-reporting-software', 'Training Record': 'training-matrix-software',
  'Audit': 'compliance-management-software', 'Safety Data Sheet': 'sds-management-software', 'Form': 'document-control-software',
  'Log & Register': 'document-control-software',
};
const INDUSTRY_PAGE = { 'Oil & Gas': 'oil-and-gas', Construction: 'construction', Mining: 'mining', Manufacturing: 'manufacturing',
  Aviation: 'aviation', Education: 'education', Healthcare: 'healthcare', Maritime: 'maritime' };

/** { products: [slug, ...] (1-3), industry: industry page slug or null } */
export function productsForDoc(doc) {
  const t = ` ${String(doc?.title || '').toLowerCase()} `;
  const out = [];
  for (const [re, slug] of RULES) {
    if (re.test(t) && !out.includes(slug)) out.push(slug);
    if (out.length >= 2) break;
  }
  const byType = BY_TYPE[doc?.type];
  if (byType && !out.includes(byType)) out.push(byType);
  if (!out.length) out.push('ai-hse-document-generator');
  return { products: out.slice(0, 3), industry: INDUSTRY_PAGE[doc?.industry] || null };
}
