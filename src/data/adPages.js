// Landing pages for paid ads (/go/...). Plain data: the React page and scripts/prerender.mjs both read it.
// Not in the sitemap and noindex: the full product pages are the ones for search engines.
// Every line must be true for the account type the main button leads to (tested in D:/safetrack_tests/ads/test_ads.py).
export const AD_PREFIX = '/go';
export const COMPANY_SIGNUP = '/signup?type=admin';
const PRICE_COMPANY = 'The company plan is US$299 a month, or less per month when you pay for 6 or 12 months. Prices for your country are on the pricing page, and larger companies can ask for a quote.';
const APPROVAL = 'Company accounts are checked by our team before they open, usually within 24 hours.';

export const AD_PAGES = [
  {
    slug: 'lift-planning', topic: 'lift-planning', product: 'lift-planning-software', photo: 'mobile-crane', name: 'Lift planning',
    title: 'Lift Planning Software in 2D and 3D | SafeTrack Pro',
    description: 'Make a crane lift plan in your browser: load, crane chart, rigging and ground checked as you type, drawn to scale in 2D and 3D, with a printable PDF.',
    h1: 'Plan your crane lift in 2D and 3D, in your browser',
    lead: 'Enter the load, the crane and its load chart, the rigging and the site. The plan is drawn to scale in 2D and 3D and checked as you type. Print it or run the lift from your phone.',
    primary: { label: 'Start a lift plan free', to: '/signup' }, secondary: { label: 'Ask for a demo', to: '#demo' },
    facts: ['No card needed', 'Nothing to install', 'Works on phone and computer'],
    tiles: [
      { title: 'Capacity along the slew', text: 'Checked every 2 degrees against the load chart you enter, with a boom deflection allowance.' },
      { title: 'Clashes shown in red', text: 'Obstacles, power lines, other cranes and the barriered area are checked along the lift path.' },
      { title: 'Ground and rigging', text: 'Outrigger pad load, mat sizing, sling angles and shackles, with the rule and source shown.' },
      { title: 'Lift day on a phone', text: 'Checklist, wind readings and a big STOP button. It keeps working when the signal is poor.' },
    ],
    points: ['20 machine types: mobile, crawler, tower, pick-and-carry, spider, gantry, telehandler, forklift and more', 'Drawing set as PDF in A4 or A3 with title block and revision', '12 starting templates, or five questions to begin', 'Tandem lifts and lifts of people have their own stricter limits', 'Metric calculations with every limit explained'],
    steps: [{ title: 'Plan', text: 'Start from a template or five questions' }, { title: 'Check', text: 'Fix what is shown in red' }, { title: 'Approve', text: 'Each approval makes a new revision' }, { title: 'Lift', text: 'Run the day from a phone' }],
    faqs: [
      { q: 'Is it really free to start?', a: 'Yes. Lift planning opens with a free personal account and no card is needed. A new personal account also has 14 days of the Pro plan for the other tools.' },
      { q: 'Do you have my crane\'s load chart?', a: 'You enter or paste the chart from the maker for your machine and configuration, and the plan reads it the conservative way. We do not supply manufacturers\' charts.' },
      { q: 'Who approves the plan?', a: 'You can approve your own ordinary lifts. A critical lift must be approved by someone other than the planner, so for those you need a company account with a second person.' },
      { q: 'Does it replace a competent person?', a: 'No. It does the drawing and the arithmetic and shows its rules. A competent person must still check the plan, the site and the chart before the lift.' },
    ],
  },
  {
    slug: 'hse-document-control', topic: 'hse-document-control', product: 'document-control-software', photo: 'boardroom', name: 'HSE document control',
    title: 'HSE Document Control Software | SafeTrack Pro',
    description: 'Keep HSE and ISO documents under control: one current version, approvals in order with e-signatures, read and acknowledge, controlled copies and QR codes.',
    h1: 'HSE document control: one current version, signed and read',
    lead: 'Keep procedures, permits, risk assessments and plans in one place. Send them for approval in the right order, sign them, and see who has read the new version.',
    primary: { label: 'Ask for a demo', to: '#demo' }, secondary: { label: 'Try Pro free for 14 days', to: '/signup' },
    facts: ['No card needed for the trial', 'Set up for HSE and ISO records', 'Word, PDF and Excel'],
    tiles: [
      { title: 'One current version', text: 'Every change, signature or stamp makes a new version. The old ones stay in the history.' },
      { title: 'Approvals in order', text: 'Up to 10 signers, one after the other, with a certificate page at the end.' },
      { title: 'Read and acknowledge', text: 'Choose who must read a document and see who has not done it yet.' },
      { title: 'QR at the point of use', text: 'The code on the wall always opens the current copy.' },
    ],
    points: ['Invite client reviewers without using a paid seat', 'Controlled copies with numbers and holders', 'Change requests with review and acceptance', 'Review and expiry dates with reminders', 'Log of views, downloads and changes'],
    steps: [{ title: 'Create', text: 'Upload, use a template or let the AI draft it' }, { title: 'Review', text: 'Comments and change requests' }, { title: 'Approve', text: 'Signatures in order' }, { title: 'Use', text: 'Read, acknowledge and scan' }],
    faqs: [
      { q: 'What can I try on my own?', a: 'A free personal account has 14 days of the Pro plan: create, store and version your own documents. Read and acknowledge, controlled copies and approvals inside a team need a company account.' },
      { q: 'What does it cost for a company?', a: `${PRICE_COMPANY} ${APPROVAL}` },
      { q: 'Does it make us ISO certified?', a: 'No software can do that. It keeps the document records that ISO 9001, ISO 14001 and ISO 45001 ask for. An accredited body does the certification.' },
      { q: 'Can we bring our existing documents?', a: 'Yes. Upload your files, and the intake step suggests a type for each one that you can correct.' },
    ],
  },
  {
    slug: 'environmental-management', topic: 'environmental-management', product: 'environmental-management-software', photo: 'water-sampling', name: 'Environmental management',
    title: 'Environmental Management System Software | SafeTrack Pro',
    description: 'Run your ISO 14001 environmental management system in one place: aspects and impacts, legal register, sampling schedule, complaints, audits and reports.',
    h1: 'Your environmental management system in one place',
    lead: 'Aspects and impacts, legal duties, sampling, complaints, spills, audits and management review for ISO 14001. See which clauses have evidence and which still need work.',
    primary: { label: 'Ask for a demo', to: '#demo' }, secondary: { label: 'Register your company', to: COMPANY_SIGNUP },
    facts: ['Built around ISO 14001 clauses', 'Your own permit limits', 'PDF, Word and Excel reports'],
    tiles: [
      { title: 'Ready clause by clause', text: 'See what is in place, what needs attention and the evidence behind it.' },
      { title: 'No forgotten samples', text: 'A schedule with your permit limits, reminders and a list of what was missed.' },
      { title: 'Aspects and impacts', text: 'Scored for significance and linked to legal duties and controls.' },
      { title: 'Audit findings followed up', text: 'Each finding becomes an action with an owner and a date.' },
    ],
    points: ['Legal register with compliance evaluations', 'Dust, noise, air and water records', 'Community complaints with response deadlines', 'Spills and environmental incidents', 'Greenhouse gas inventory with published emission factors', 'Management review inputs gathered from your records'],
    steps: [{ title: 'Set up', text: 'Scope, policy and interested parties' }, { title: 'Assess', text: 'Aspects, impacts and legal duties' }, { title: 'Monitor', text: 'Samples, complaints and spills' }, { title: 'Review', text: 'Audits, actions and reports' }],
    faqs: [
      { q: 'Does it give us ISO 14001 certification?', a: 'No. It holds the records the standard asks for and shows what is missing. An accredited certification body does the audit and the certificate.' },
      { q: 'What does it cost?', a: PRICE_COMPANY },
      { q: 'How do we start?', a: `This tool works with your sites and people, so it needs a company account. ${APPROVAL} Or ask for a demo first.` },
      { q: 'Can we use our own limits?', a: 'Yes. Enter the limits from your permits and the readings are compared with them.' },
    ],
  },
  {
    slug: 'permit-to-work', topic: 'permit-to-work', product: 'permit-to-work-software', photo: 'welding', name: 'Permit to work',
    title: 'Permit to Work Software | SafeTrack Pro',
    description: 'Electronic permit to work: 12 permit types, gas tests and isolations that stop unsafe starts, checks for conflicting jobs, approvals and a full history.',
    h1: 'Permit to work that stops an unsafe start',
    lead: 'Raise and approve permits from a phone or computer. A permit cannot go live while a gas test is missing, failed or too old, an isolation is not verified, or a conflicting job is active at the same place.',
    primary: { label: 'Ask for a demo', to: '#demo' }, secondary: { label: 'Register your company', to: COMPANY_SIGNUP },
    facts: ['12 permit types', 'Works on phone and computer', 'Printable PDF permits'],
    tiles: [
      { title: 'Gas tests that count', text: 'No start when the last passing test is more than 120 minutes old.' },
      { title: 'Isolations verified', text: 'Checked before work starts and handed over before the permit is closed.' },
      { title: 'Conflicting jobs', text: 'A stop on one job blocks conflicting permits at the same location.' },
      { title: 'Overrides on record', text: 'An override needs a written reason, is logged and is e-mailed to supervisors.' },
    ],
    points: ['Hot work, confined space, work at height, electrical, excavation, lifting, line breaking and more', 'A checklist and risk assessment for each permit type', 'Approvals in order with signatures', 'Rain and flood check for the days of the permit', 'Expiry tracking and a full history'],
    steps: [{ title: 'Request', text: 'Choose the type, place and time' }, { title: 'Check', text: 'Gas, isolations, conflicts and risks' }, { title: 'Approve', text: 'Signatures in order' }, { title: 'Close', text: 'Handover and history' }],
    faqs: [
      { q: 'What does it cost?', a: PRICE_COMPANY },
      { q: 'How do we start?', a: `Permits work with your sites and people, so they need a company account. ${APPROVAL} Or ask for a demo first.` },
      { q: 'Can someone override a block?', a: 'Authorised staff can, with a written reason. The override stays on the record and supervisors get an e-mail.' },
      { q: 'Does it replace our issuing authority?', a: 'No. Your authorised people still decide and sign. The software makes sure the checks are done and recorded first.' },
    ],
  },
];
export const adPath = (slug) => `${AD_PREFIX}/${slug}`;
