// Home page text. Pure JS: used by HomePage.js and scripts/prerender.mjs.
export const HOME_TITLE = 'SafeTrack Pro Global | HSE & Safety Management Software';
export const HOME_DESCRIPTION =
  'HSE software for incidents, permits, inspections, CAPA, ISO 14001 and 3D lift planning, with tools for oil and gas, mining, construction and labs. Free plan.';
export const HOME_H1 = 'Safety management your workers and managers can trust';
export const HOME_LEAD =
  'Report hazards, control permits and isolations, inspect from a phone, find root causes and prove every fix worked. When the auditor comes, download the audit pack in one click.';

export const HOME_ALERT = 'SafeTrack checks the forecast against your open permits and warns the team up to 3 hours before.';

// Sliding pictures at the top: first the AI video, then real work photos (keys of pagePhotos.js)
export const HERO_SLIDES = [
  { video: 'site-check-demo', caption: 'SafeTrack AI checks real site footage. It marks only the problems.', to: '/site-check-software', label: 'How the site check works' },
  { photo: 'mobile-crane', caption: 'Wind is checked against every open lift permit.', to: '/weather-safety-alerts', label: 'How the warnings work' },
  { photo: 'plant-crew', caption: 'Workers report by voice, in their own language.', to: '/anonymous-safety-reporting', label: 'About Workplace Voice' },
  { photo: 'manhole', caption: 'No entry when the gas test is missing or too old.', to: '/gas-testing-software', label: 'About gas testing' },
  { photo: 'home-oil-and-gas', caption: 'Your project files become a safety plan.', to: '/ai-hse-project-planner', label: 'See the project planner' },
  { photo: 'home-mining', caption: 'Slow ground movement is checked by satellite.', to: '/satellite-environmental-monitoring', label: 'About satellite monitoring' }
];

// Example warnings (marked as examples on the page)
export const WARNINGS = [
  { name: 'Wind', photo: 'mobile-crane', site: 'Crane lift', level: 'High', tone: 'high', head: 'Wind will pass your limit in 2 hours', rows: [['Open work', 'Lift permit, until 16:00'], ['Forecast', '13 m/s. Your limit is 10 m/s'], ['What to do', 'Land the load and park the crane']] },
  { name: 'Heat', photo: 'heat-meter', site: 'Outdoor crew', level: 'Medium', tone: 'mid', head: 'The afternoon will be too hot for a full pace', rows: [['Open work', 'Concrete work, 14 people'], ['Forecast', 'Hottest from 12:00 to 15:00'], ['What to do', 'More breaks, water and shade. Start heavy work earlier']] },
  { name: 'Flood', photo: 'flood', site: 'River crossing', level: 'High', tone: 'high', head: 'The river may rise tonight', rows: [['Open work', 'Trench next to the water'], ['Forecast', 'Heavy rain upstream'], ['What to do', 'Move plant to high ground and close the trench']] },
  { name: 'Confined space', photo: 'manhole', site: 'Tank entry', level: 'Stop and check', tone: 'high', head: 'The gas test is more than 2 hours old', rows: [['Open work', 'Entry permit, 2 people inside'], ['Last test', 'Recorded at 08:10'], ['What to do', 'Bring the people out and test again']] }
];
export const WARNINGS_NOTE = 'Example warnings. Weather comes from a forecast service that is checked every 15 minutes. Gas results come from the tests your people record.';
export const TOWN_NOTE = 'A forecast is not a site measurement. Check the wind at the crane before you lift. We send only the name of the town to the forecast service, and we do not save it with your name.';

export const STORIES = [
  { photo: 'home-oil-and-gas', title: 'Bring the project you already have', text: 'Give SafeTrack your files. It finds the dates, the work and the places, and you check them before anything is saved.', points: ['PowerPoint, Word, PDF and Excel', 'Primavera P6 and Microsoft Project', 'Sites from Google Earth, straight on the map'], to: '/ai-hse-project-planner', cta: 'See the project planner' },
  { photo: 'plant-crew', title: 'Hear from the people who see the danger first', text: 'A worker scans a code, speaks and sends. The right person gets it, and the worker can follow what happens next.', points: ['No account and no app to install', 'In the worker’s own language', 'Anonymous, protected or with a name'], to: '/anonymous-safety-reporting/how-it-works', cta: 'How Workplace Voice works' },
  { photo: 'mewp', title: 'No permit starts with a missing check', text: 'The permit looks at the gas test, the isolation, the training of the crew and the weather. When something is missing, it says what.', points: ['Second person confirms each isolation', 'Crew certificates checked by name', 'A full record of who approved what'], to: '/permit-to-work-software', cta: 'How permits work' }
];

export const SAMPLES = [
  { file: '/samples/example-hse-plan.pdf', title: 'HSE plan', text: 'For a quay extension, from the scope to the toolbox talks.', sub: 'Berth 3 quay deck extension', head: ['Work', 'Main danger', 'Control'], rows: [['Piling', 'Struck by the rig', 'Fenced swing area'], ['Lifting beams', 'Falling beam', 'Lift plan, wind limit'], ['Scaffold over water', 'Drowning', 'Guard rails, life jackets'], ['Deck slab', 'Collapse', 'Permit to load'], ['Rebar fixing', 'Heat illness', 'Shade and breaks']] },
  { file: '/samples/example-audit-pack.pdf', title: 'Audit pack', text: 'Every action and permit in one file, ready for the auditor.', sub: 'January to March', head: ['Action', 'Owner', 'Result'], rows: [['Lock the pump switch', 'Site lead', 'Closed, it worked'], ['Train 12 operators', 'HSE', 'Closed, it worked'], ['Safety knives', 'Stores', 'Closed, it worked'], ['New fuel hoses', 'Workshop', 'Closed, it worked'], ['Move the gate barrier', 'Workshop', 'Open']] },
  { file: '/samples/example-weekly-report.pdf', title: 'Weekly report', text: 'What happened, what is open and what comes next.', sub: 'Blending facility, one week', head: ['Topic', 'This week', 'Last week'], rows: [['Permits', '14', '11'], ['Near misses', '2', '1'], ['Toolbox talks', '6', '5'], ['Inspections', '9', '8'], ['People, highest day', '46', '41']] }
];

export const ROLES = [
  { title: 'Safety manager', text: 'See every risk, action and deadline.', photo: 'training', links: [['Incident reporting', '/incident-reporting-software'], ['HSE project planner', '/ai-hse-project-planner'], ['CAPA and audit pack', '/capa-software'], ['Document control', '/document-control-software'], ['ISO 45001 guide', '/compliance/iso-45001']] },
  { title: 'Site supervisor', text: 'Start the day safely, from a phone.', photo: 'electrician', links: [['Permit to work', '/permit-to-work-software'], ['Ready Check', '/ready-check-software'], ['Toolbox talks', '/toolbox-talk-generator'], ['Inspections', '/safety-inspection-software'], ['Site sign-in', '/visitor-sign-in-app']] },
  { title: 'Company owner', text: 'Know that the work is under control.', photo: 'boardroom', links: [['Weather warnings for your sites', '/weather-safety-alerts'], ['Dashboards and reports', '/hse-dashboard-software'], ['Training matrix', '/training-matrix-software'], ['Contractor management', '/contractor-management-software'], ['ESG reporting', '/esg-reporting-software']] }
];

export const CONNECTIONS = ['SharePoint', 'OneDrive', 'Google Drive', 'Dropbox', 'Outlook', 'Microsoft Teams', 'Slack', 'DocuSign', 'Power BI', 'SAP', 'Oracle', 'Single sign-on'];

// Plans on the home page. Fixed US dollar prices are shown until the live prices arrive.
export const HOME_PLANS = [
  { key: 'free', name: 'Free', text: 'To try the tools on your own', month: 0, year: 0, points: ['1 person', 'Basic incident reporting', '10 AI requests a month', '5 document uploads a month'], cta: 'Create a free account', to: '/signup' },
  { key: 'basic', name: 'Basic', text: 'For individuals getting started', month: 59, year: 566, points: ['Up to 10 team members', 'PDF, Word and Excel files', 'Root cause analysis', '150 AI requests a month'], cta: 'Choose Basic', to: '/pricing' },
  { key: 'pro', name: 'Professional', text: 'For individual safety professionals', month: 119, year: 1142, points: ['HSE project planner', 'AI camera checks for PPE', 'Document approvals', 'Up to 50 team members'], cta: 'Choose Professional', to: '/pricing' },
  { key: 'enterprise', name: 'Enterprise', text: 'For companies with one or more sites', month: 299, year: 2870, points: ['Every company tool, with permits and site warnings', 'No limit on team members', 'Single sign-on and audit trail', 'Help with the setup'], cta: 'Choose Enterprise', to: '/pricing' }
];

// Industry cards on the home page: all nine, the tool points come from INDUSTRY_TOOLS below
export const INDUSTRY_CARDS = [
  ['oil-and-gas', 'Isolations, gas tests and barriers', 'refinery'], ['construction', 'Scaffolds, excavations and lifts', 'home-construction'],
  ['mining', 'Critical controls and ground movement', 'home-mining'], ['maritime', 'Enclosed spaces, drills and rest hours', 'home-maritime'],
  ['manufacturing', 'Lockout, guarding and noise', 'machine'], ['healthcare', 'Sharps, laboratory and infections', 'home-healthcare'],
  ['chemical', 'Storage, exposure and waste', 'hazmat'], ['aviation', 'Safety management and tool control', 'aircraft'],
  ['education', 'Laboratories, workshops and training', 'first-aid']
];

export const DOORS = [
  { title: 'I want to report a concern', text: 'Tell your company about a hazard by voice, photo or text. No account needed.', to: '/voice', cta: 'Report a concern' },
  { title: 'I manage safety', text: 'Run incidents, permits, actions and documents in one place. Start on the free plan.', to: '/signup', cta: 'Create a free account' },
  { title: 'I need a safety document', text: '172 editable templates. Add your logo and download a PDF.', to: '/free-safety-documents', cta: 'Open free documents' },
  { title: 'I am studying safety', text: 'Ten free CSP-style questions with explanations. Practice only.', to: '/csp-practice-exam/free-test', cta: 'Take the free test' }
];

export const SPOTLIGHTS = [
  { title: 'Lift planning & 3D rigging', text: 'Crane lift plans drawn in 2D CAD and 3D, capacity checked along the slew, clash and ground checks, permits and a phone screen with STOP.', to: '/lift-planning-software', img: '/img/home/spot-lift.webp', tone: 'blue', guide: '/lift-planning-software/how-it-works', guideLabel: 'How a lift plan works' },
  { title: 'Workplace Voice', text: 'Workers scan a code, speak in their language and follow what happens next. They choose anonymous, protected or named.', to: '/anonymous-safety-reporting', img: '/img/home/spot-voice.webp', tone: 'violet', guide: '/anonymous-safety-reporting/how-it-works', guideLabel: 'Is it really anonymous?' },
  { title: 'AI camera monitoring', text: 'Checks live cameras and videos for people, PPE and hazards. No face recognition. A person checks every alert.', to: '/ai-camera-monitoring', img: '/img/home/spot-camera.webp', tone: 'teal', guide: '/ai-camera-monitoring/how-it-works', guideLabel: 'What happens to the picture?' },
  { title: 'Environmental monitoring', text: 'Readings, sites, trends and reports, with area weather and air quality shown separately from your own measurements.', to: '/environmental-monitoring-software', img: '/img/home/environment.webp', tone: 'green', guide: '/environmental-monitoring-software/how-it-works', guideLabel: 'Where do the numbers come from?' },
  { title: 'CSP-style practice exam', text: '100 timed questions, scored on our server with explanations. Not the official exam and no CEUs.', to: '/csp-practice-exam', img: '/img/home/spot-exam.webp', tone: 'amber', guide: '/csp-practice-exam/exam-guide', guideLabel: 'Exam and certificate rules' }
];

export const MODULE_GROUPS = [
  ['Act on risk', ['ehs-software', 'incident-reporting-software', 'ai-risk-assessment-software', 'permit-to-work-software', 'ai-camera-monitoring', 'environmental-monitoring-software']],
  ['Involve people', ['anonymous-safety-reporting', 'toolbox-talk-generator', 'workforce-management-software', 'csp-practice-exam']],
  ['Control and prove', ['ai-hse-project-planner', 'capa-software', 'safety-inspection-software', 'document-control-software', 'ai-hse-document-generator', 'compliance-management-software', 'hse-dashboard-software', 'hse-analytics-software', 'enterprise-ehs-software']],
  ['Stop unsafe work', ['ready-check-software', 'scan-before-use-equipment-verification', 'simops-management-software', 'management-of-change-software', 'mining-critical-controls', 'ground-tarp-software', 'fit-for-shift-assessment']],
  ['Process safety & environment', ['bow-tie-software', 'hazop-pha-software', 'methane-ldar-flaring-software', 'esg-reporting-software', 'simple-esg-report', 'csrd-esrs-reporting-software', 'scope-3-emissions-software', 'satellite-environmental-monitoring', 'air-water-quality-monitoring-software']],
  ['Sites & people', ['construction-site-diary-software', 'first-aid-management-software', 'site-check-software']],
  ['High-risk work', ['lift-planning-software', 'crane-load-chart-software', 'lockout-tagout-software', 'chemical-safety-software', 'laboratory-safety-software', 'enclosed-space-entry-software', 'hse-project-management-software']],
  ['Construction site control', ['construction-document-control-software', 'site-induction-software', 'swms-software', 'trade-clash-lookahead-software', 'site-logistics-plan-software', 'scaffold-inspection-software', 'excavation-safety-software', 'temporary-works-software', 'asbestos-register-software', 'test-and-tag-software', 'hot-work-permit-software', 'construction-legal-checklist', 'design-risk-register-software']],
  ['People, health and welfare', ['visitor-sign-in-app', 'contractor-management-software', 'training-matrix-software', 'emergency-roll-call-app', 'heat-stress-management-software', 'fatigue-management-software', 'psychosocial-risk-software', 'worker-accommodation-inspection-software', 'osha-300-log-software', 'sif-prevention-software']],
  ['Plant, process and warehouse', ['isolation-management-software', 'gas-testing-software', 'dropped-objects-software', 'lifting-equipment-inspection-software', 'sds-management-software', 'racking-inspection-software', 'forklift-safety-software', 'machine-guarding-software']],
  ['Weather and environment', ['environmental-management-software', 'flood-risk-planning-software', 'weather-safety-alerts']]
];
// the header menu shows the first groups; every product is on /products
export const HEADER_GROUP_COUNT = 7;

// Tools built for each high-risk industry (home page section and prerendered text)
export const INDUSTRY_TOOLS = [
  { slug: 'oil-and-gas', name: 'Oil & Gas', points: ['Isolations verified by a second person', 'No gas test with a detector that missed its bump test', 'Shift handover and barrier health', 'SIMOPS, MOC and dropped objects', 'Live bow-ties, HAZOP tracking, methane and flaring'] },
  { slug: 'mining', name: 'Mining', points: ['Critical control checks in the field', 'Underground tag board and emergency roll call', 'Dust and silica exposure', 'Slope and tailings monitoring'] },
  { slug: 'chemical', name: 'Chemical', points: ['Register with storage compatibility', 'Store layout planner, QR scanning and stocktakes', 'New-chemical approval before purchase', 'Exposure monitoring and mixtures', 'Seveso III and OSHA PSM thresholds'] },
  { slug: 'construction', name: 'Construction', points: ['Scaffold tags checked before each shift', 'Excavations closed until safe to enter', 'Lift plans with 3D rigging and clash checks', 'AI camera PPE checks'] },
  { slug: 'healthcare', name: 'Hospitals & labs', points: ['Sharps injury log with the PEP clock', 'Biological agents by risk group', 'Biosafety cabinet and eyewash checks', 'Lab readiness board'] },
  { slug: 'maritime', name: 'Maritime', points: ['Enclosed space entry against your limits', 'Attendant and rescue checks', 'Entry and rescue drills per vessel', 'Stop-entry alert'] },
];

// Section photos (public domain / CC0 via Wikimedia Commons; see PHOTO_CREDITS). Files in public/img/home/<slug>.webp
export const PHOTO_CREDITS = [
  ["Crane lift", "https://commons.wikimedia.org/wiki/File:NNSA-NSO-1441.jpg", "Public domain"],
  ["Crawler crane", "https://commons.wikimedia.org/wiki/File:Cranes_near_Amsterdam_pic01.JPG", "CC0"],
  ["Bridge beam lift", "https://commons.wikimedia.org/wiki/File:Taunton,_Bay_Street_Bridge,_December_10,_2012_(8261850734).jpg", "Public domain"],
  ["Port crew briefing", "https://commons.wikimedia.org/wiki/File:21st_TSC_Denmark_Port_Operations_(6683383).jpg", "Public domain"],
  ["Port operations team", "https://commons.wikimedia.org/wiki/File:Port_Operations_in_Esbjerg,_Denmark_(7142492).jpg", "Public domain"],
  ["Bridge site team", "https://commons.wikimedia.org/wiki/File:2024-05_Samal_Bridge_Construction_008.jpg", "Public domain"],
  ["City construction site", "https://commons.wikimedia.org/wiki/File:Building_cranes_and_earthworks_between_Amsterdam_Central_Station_and_the_waterfront_of_the_IJ,_2006.jpg", "CC0"],
  ['Offshore inspectors', 'https://commons.wikimedia.org/wiki/File:BSEE_Inspects_New_Appomattox_Platform_(41186909981).jpg', 'US BSEE, public domain'],
  ['Haul truck', 'https://commons.wikimedia.org/wiki/File:20190802-OSEC-LSC-0514_(48443663852).jpg', 'USDA, public domain'],
  ['Laboratory technicians', 'https://commons.wikimedia.org/wiki/File:BSL-4_Data-_Hands-On_Training_(3225)_(17976828355).jpg', 'public domain'],
  ['Laboratory training', 'https://commons.wikimedia.org/wiki/File:BSL-4_Data-_Hands-On_Training_(0136)_(17950388096).jpg', 'public domain'],
  ['Construction worker', 'https://commons.wikimedia.org/wiki/File:Construction_workers_in_Iran-_Qom_City-Photo_by_Mostafa_Meraji_05.jpg', 'Mostafa Meraji, CC0'],
  ['Deck crew', 'https://commons.wikimedia.org/wiki/File:CGC_NORTHLAND_SUPPORTS_UNITAS_IN_BRAZIL_DVIDS1086833.jpg', 'US Coast Guard, public domain'],
  ['Water sampling', 'https://commons.wikimedia.org/wiki/File:Water_Quality_Sampling_(6303049184).jpg', 'USFWS, public domain'],
];

// Hero feature links
export const HERO_CHIPS = [
  ['Air & water quality at your location', '/air-water-quality-monitoring-software'],
  ['AI site check', '/site-check-software'],
  ['Permits & isolations', '/permit-to-work-software'],
  ['CAPA & audit pack', '/capa-software'],
  ['ESG evidence', '/esg-reporting-software'],
];

export const TRUST_POINTS = [
  { title: 'We ask first', text: 'A clear notice before AI, cameras and uploads, and your acceptance is recorded.', to: '/ai-transparency', cta: 'How AI uses your data' },
  { title: 'Every feature listed', text: 'What we collect, why, where it is kept and whether AI touches it, including photos, video and voice.', to: '/data-use', cta: 'How we use your data' },
  { title: 'AI is never the last word', text: 'AI can make mistakes. A competent person must check every result independently.', to: '/ai-transparency', cta: 'What AI gets wrong' },
  { title: 'No borrowed badges', text: 'We list the certifications we do not hold, next to the security measures that exist.', to: '/trust', cta: 'Trust centre' }
];

export const STEPS = [
  ['Create a free account', 'Add your company, sites and people.'],
  ['Switch on what you need', 'Start with incidents, permits or worker reporting.'],
  ['Act and follow up', 'Assign actions, see what is late and keep the record.']
];

export const HOME_FAQS = [
  { q: 'What is SafeTrack Pro Global?', a: 'Web-based health, safety and environment (HSE) software. It covers incident and near-miss reporting, permit to work, toolbox talks, worker reporting, documents, risk assessment, AI camera checks, environmental records and compliance tracking.' },
  { q: 'Can workers report without an account?', a: 'Yes. Workplace Voice works from a QR code or the website by voice, photo, video or text. The worker chooses anonymous, protected or named.' },
  { q: 'Which plan does a company need?', a: 'Enterprise. It has the company tools, such as permits, sites, inspections and sign-in. For many sites or special terms, ask for a Custom price.' },
  { q: 'Can we bring our Excel files and project plans?', a: 'Yes. You can bring in Excel, PowerPoint, Word, PDF, Primavera P6, Microsoft Project (saved as XML) and Google Earth files. You check everything before it is saved.' },
  { q: 'Does it work without signal?', a: 'Some parts do. The lift day screen and projects you keep on your device work without signal. Readings, daily logs and photos wait on the device and are sent when you are back online. Saved safety data sheets open without signal too.' },
  { q: 'How long does it take to start?', a: 'Sign up, confirm your email and your dashboard opens. The video on this page shows a full company setup in three and a half minutes.' },
  { q: 'Can we get a copy of our data, or have it deleted?', a: 'Yes. Write to us from your account email and say what you need: a copy, a correction or deletion.' },
  { q: 'What happens to my photos and videos?', a: 'They are analysed on our own server, not by a chatbot. Live camera frames are not saved as images by live analysis, uploaded analysis videos are deleted after analysis, and evidence photos are kept with the record.' },
  { q: 'Which AI do you use, and can it be wrong?', a: 'Text features use a DeepSeek model through Tencent Cloud, and the HSE project planner uses Claude from Anthropic. Photo and video detection runs on our own server. AI can make mistakes, so a competent person must check every result independently.' },
  { q: 'Are you HIPAA certified?', a: 'No. Do not enter identifiable patient data. The trust centre lists the security measures that exist.' },
  { q: 'Is the practice exam the official CSP exam?', a: 'No. It is an independent practice exam. It is not affiliated with BCSP and does not award the CSP credential or CEUs.' },
  { q: 'Can I plan crane lifts?', a: 'Yes. Lift plans cover 20 machine types, with 2D CAD and 3D rigging drawings. They use your own crane load charts and check capacity along the slew, clashes and the ground. You also get lifting permits, revisions with a QR code and a phone screen for the lift day.' },
  { q: 'Is there a free plan?', a: 'Yes. You can start free and see current paid plans on the pricing page. The free documents and free practice test need no account.' },
  { q: 'Where are you based?', a: 'Doha, Qatar. Email info@safetrackproglobal.com or call +974 3325 1705.' }
];

export const OTHER_PAGES = [
  ['Free tools', [['Free safety documents', '/free-safety-documents'], ['Free safety calculators', '/free-safety-tools'], ['Free CSP practice test', '/csp-practice-exam/free-test'], ['Report a concern', '/voice'], ['Track a report', '/voice/track']]],
  ['Company', [['Features', '/features'], ['Pricing', '/pricing'], ['About', '/about'], ['Contact', '/contact'], ['Request a demo', '/demo'], ['Help centre', '/help-center'], ['Terms', '/terms'], ['Photo and video credits', '/credits']]]
];
