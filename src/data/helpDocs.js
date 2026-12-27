/**
 * Help centre articles: the single source for the in-app Help page (/help), the public help centre (/help-center,
 * prerendered for search engines and AI assistants), llms-full.txt and the help assistant (answers only from these
 * articles, in the browser, nothing is sent to an AI provider).
 * RULE: every step must match the real screens. Change the code and this file together.
 */
export const HELP_PATH = '/help-center';
export const HELP_META = {
  title: 'Help Centre: Sign Up, Company Accounts & How to Use | SafeTrack Pro',
  description: 'Step-by-step help for SafeTrack Pro Global: create a personal or company account, plans, prices and promo codes, and how to use incidents, permits, inspections, first aid, ESG and more.',
  h1: 'SafeTrack Pro help centre',
  lead: 'Short, step-by-step answers: how to register, what a company account unlocks, how to pay, and how to use each tool.',
};

export const HELP_CATEGORIES = [
  ['start', 'Getting started'],
  ['company', 'Company accounts'],
  ['billing', 'Plans and payment'],
  ['personal', 'Everyday tools'],
  ['company-tools', 'Company tools'],
  ['support', 'Data, AI and support'],
  ['it-admin', 'For IT and administrators'],
  ['troubleshooting', 'Troubleshooting'],
];

export const HELP_ARTICLES = [
  {
    id: 'create-personal-account', cat: 'start', title: 'Create a personal (free) account',
    keywords: 'register sign up signup create account join free personal individual new user email password verify',
    summary: 'A personal account is free and lets you use the personal tools straight away.',
    steps: [
      'Open the sign-up page and choose "Just me (Free)".',
      'Enter your name, email, a password, your country and your date of birth. Under 18 you also give a parent or guardian email; they approve the account first.',
      'Tick the box to accept the Terms, Privacy Policy and electronic notices, then press Create account.',
      'Open the email we send you and enter the code or press the link to verify your email.',
      'Log in. You land on your dashboard.',
    ],
    notes: ['Personal accounts can use incidents, toolbox talks, AI documents, risk assessment, site check, lifting plans and documents. Company tools need a company account.'],
    links: [['Create an account', '/signup'], ['Log in', '/login']],
  },
  {
    id: 'create-company-account', cat: 'start', title: 'Register your company',
    keywords: 'company register organisation organization business enterprise admin sign up signup create company account approval',
    summary: 'A company account gives your whole organisation the company tools, with your people, sites and records together.',
    steps: [
      'Open the sign-up page and choose "My company (Enterprise)".',
      'Enter your own details plus the company name, phone and industry, and accept the terms and the data processing agreement.',
      'Verify your email with the code or link we send.',
      'Our team checks and approves new company accounts. You get an email when it is approved.',
      'Log in and pay the Enterprise plan on the billing page (card, mobile money, PayPal, bank transfer or MTN Mobile Money transfer), or ask for a Custom price.',
      'When the payment is confirmed, the company tools open for your company. Add your people from the admin dashboard.',
    ],
    notes: ['Use your work email. One email can only belong to one account.', 'Questions before you register? Email info@safetrackproglobal.com.'],
    links: [['Register a company', '/signup?type=admin'], ['Prices', '/pricing']],
  },
  {
    id: 'company-account', cat: 'company', title: 'Why does a tool say "Company account required"?',
    keywords: 'company required locked lock padlock cannot open access denied personal individual upgrade convert move account',
    summary: 'Company tools work with a company\'s sites, people, permits and records together, so they need a company account.',
    steps: [
      'Tools with a padlock in the menu are company tools. Opening one shows "Company account required".',
      'To use them, register your company (see "Register your company"), or ask your employer to add you to their company account.',
      'Already have a personal account and want it moved into a company? Email info@safetrackproglobal.com from the account email.',
    ],
    notes: [
      'Company tools: Today on site, Ready Check, roll call, site sign-in, inspections, CAPA and audit, injury cases, SIF review, satellite monitoring, first aid, EHS tools, contractors, competence, Workplace Voice, analytics, HSE management (oil and gas, construction, mining and other industries), ESG, chemicals, emissions, legal register and emergency plans.',
      'Personal tools: dashboard, incidents, risk assessment, site check, lifting, toolbox talks, AI documents, camera monitoring, reports, documents, profile, billing and help.',
    ],
    links: [['Register a company', '/signup?type=admin'], ['Contact us', '/contact']],
  },
  {
    id: 'add-people', cat: 'company', title: 'Add your employees',
    keywords: 'add employee staff worker invite team member people user create employee id',
    summary: 'Company administrators add people from the Team page or the admin dashboard.',
    steps: [
      'Log in as the company administrator and open Team (or Admin dashboard, Employees tab).',
      'Click "Add team member" and enter their name, work e-mail, job title and department.',
      'They get a welcome e-mail with their employee ID and a temporary password, and sign in on the employee login page.',
      'Everyone in the company can open Team to see who is on it. To change details, switch someone off or remove them, use Admin dashboard, Employees.',
    ],
    notes: ['Contractor workers are added in Contractors, and workers who only report concerns can use Workplace Voice by QR code without an account.'],
    links: [['Team', '/team'], ['Employee login', '/employee-login']],
  },
  {
    id: 'plans-prices', cat: 'billing', title: 'Plans, prices and savings',
    keywords: 'price prices pricing plan plans cost how much basic pro enterprise custom monthly annual year discount save saving',
    summary: 'Start free. Basic and Pro are for individuals; companies use Enterprise or a Custom price.',
    steps: [
      'Open Pricing to see the price in your country\'s currency.',
      'Choose monthly, 6 months (save 10%) or 1 year (save 20%).',
      'Companies pay the Enterprise price, or ask for a Custom plan for many sites, volume or special terms.',
    ],
    notes: ['The price is always set by our server for your country, not by the browser.'],
    links: [['Pricing', '/pricing'], ['Billing', '/payment']],
  },
  {
    id: 'promo-code', cat: 'billing', title: 'Use a promo code',
    keywords: 'promo code coupon voucher discount code offer launch apply',
    summary: 'Promo codes take a percentage off the listed price.',
    steps: [
      'Open Billing (Subscriptions in the menu).',
      'Choose the plan and billing period.',
      'Type the code in the Promo code box and press Apply. The new price shows with the old price crossed out.',
      'Pay with any method. The discount is checked again by the server when you pay.',
    ],
    notes: ['Each code can be used once per person and once per company.', 'Codes do not apply on top of a price agreed with your company.', 'A code can be limited to some plans, billing periods or dates.'],
    links: [['Billing', '/payment']],
  },
  {
    id: 'pay', cat: 'billing', title: 'How to pay',
    keywords: 'pay payment card mobile money momo paystack paypal bank transfer invoice receipt failed pending verification',
    summary: 'Card and mobile money (Paystack) and PayPal start your plan as soon as the payment is confirmed. Transfers are checked by our team.',
    steps: [
      'Open Billing and choose the plan and period.',
      'Press "Card or mobile money" or "PayPal" and finish the payment on the provider\'s secure page.',
      'Or choose Bank transfer or MTN Mobile Money transfer, send the money to the details shown, and enter the transaction ID.',
      'Transfers are checked by our team, usually within 24 to 48 hours. You get an email when your plan starts.',
    ],
    notes: ['We do not store card details.'],
    links: [['Billing', '/payment']],
  },
  {
    id: 'report-incident', cat: 'personal', title: 'Report an incident or near miss',
    keywords: 'incident report near miss accident injury hazard report event investigation fishbone 5 whys',
    summary: 'Record what happened, then investigate and track actions.',
    steps: [
      'Open Incidents and press to add a new report.',
      'Describe what happened, where and when, who was involved, and add photos.',
      'Save. Supervisors can investigate with fishbone and 5-Whys and add corrective actions.',
    ],
    notes: ['In danger now? Call your local emergency number first.'],
    links: [['Incidents', '/incidents']],
  },
  {
    id: 'toolbox-talks', cat: 'personal', title: 'Get today\'s toolbox talk',
    keywords: 'toolbox talk tbt briefing safety talk daily talk meeting',
    summary: 'A new talk each day from your own records and local weather, or on any topic you type.',
    steps: ['Open Toolbox Talks.', 'Generate today\'s talk or type a topic.', 'Deliver it and record who attended.'],
    notes: ['AI drafts must be checked by a competent person before use.'],
    links: [['Toolbox talks', '/toolbox-talks']],
  },
  {
    id: 'ai-documents', cat: 'personal', title: 'Write a safety document with AI',
    keywords: 'ai document generator sop jha jsa method statement risk assessment template write draft',
    summary: 'Drafts of SOPs, JHAs, risk assessments, checklists and reports with your company branding.',
    steps: ['Open AI Documents and choose the industry and document type.', 'In Step 4, describe your job, site, equipment and special conditions. Keep "Use AI to tailor" ticked: the AI fits the template to what you wrote (1 AI request).',
            'Document not in the list? Type its name under "Document not in the list?", describe it in Step 4 and click "Write this document with AI".', 'Review the result, edit it, sign it and download the PDF.'],
    notes: ['The text you type is sent to our AI text provider after you accept the notice. Names, dates and phone numbers are left blank unless you write them. A competent person must check every draft.'],
    links: [['AI documents', '/ai-documents'], ['AI transparency', '/ai-transparency']],
  },
  {
    id: 'site-check', cat: 'personal', title: 'Check a site from a photo or video',
    keywords: 'site check photo video camera ppe hard hat detection inspection readiness ai camera',
    summary: 'Only problems are marked, such as a missing hard hat or a spill with no cone.',
    steps: ['Open Site Check.', 'Take a photo or upload a short video.', 'Review the problems found, assign the fixes and close each one with an after photo.'],
    notes: ['A camera only sees what is in the picture. It supports, and does not replace, an inspection by a competent person.'],
    links: [['Site check', '/site-check']],
  },
  {
    id: 'ready-check', cat: 'company-tools', title: 'Ready Check and stop work',
    keywords: 'ready check pre task pretask stop work lone worker timer last minute risk assessment',
    summary: 'A short check of the critical controls before a task, with a stop-work button and a lone-worker timer.',
    steps: ['Open Ready Check and choose the task.', 'Answer each control: yes, no or not needed.', 'Any "no" means stop and fix it first. Anyone can press Stop work.'],
    links: [['Ready Check', '/ready-check']],
  },
  {
    id: 'permits-oil-gas', cat: 'company-tools', title: 'Permits, oil and gas and process safety',
    keywords: 'permit to work ptw isolation lockout gas test simops moc bypass bow tie bowtie sce safety critical hazop pha methane ldar flaring oil gas',
    summary: 'Industry workspaces hold the tools for each industry. Oil and gas includes permits with gates, isolations, gas tests, SIMOPS, MOC, bypasses, bow-ties, safety-critical elements, HAZOP / PHA and methane.',
    steps: [
      'Open HSE Management and choose your industry.',
      'For oil and gas, use the tabs: permits and isolations first; Major hazards for bow-ties; Safety-critical elements for tests; HAZOP / PHA; Methane for leaks and flaring.',
      'A failed test or an open bypass turns the barrier red on the bow-tie and on Today on site.',
    ],
    links: [['Oil and gas workspace', '/hse-management/industry/oil_gas'], ['Bow-tie guide', '/bow-tie-software']],
  },
  {
    id: 'inspections-capa', cat: 'company-tools', title: 'Inspections, CAPA and audits',
    keywords: 'inspection checklist audit capa corrective action preventive action finding schedule',
    summary: 'Run checklists on a phone, turn findings into actions and track them to closure.',
    steps: ['Open Inspections and pick a checklist from the library or your own.', 'Run it on site; failed items become actions.', 'Track every action in CAPA & Audit until it is closed and verified.'],
    links: [['Inspections', '/inspections'], ['CAPA', '/capa']],
  },
  {
    id: 'sds-register', cat: 'company-tools', title: 'Safety data sheets (SDS / MSDS)',
    keywords: 'sds msds safety data sheet supplier chemical revision review expiry qr point of use pictogram ghs label secondary container decant offline no signal kiosk h code p code approve request missing binder',
    summary: 'One register of supplier safety data sheets, shared by Document Management and the Chemical workspace.',
    steps: [
      'Open HSE > Chemical > Safety data sheets (or Document Management > Safety > SDS). Both show the same register.',
      'Click "Add SDS" and drop the supplier PDF. We read the product, supplier, CAS and UN numbers, signal word, pictograms and H and P codes from it. Check every field against the sheet.',
      'Under "Fill from PubChem" in the same window, search the substance name or CAS number and click "Use": empty fields are filled with the GHS classification, first aid, storage, PPE and transport details from PubChem (free chemical database). Fields you already filled are kept. When the UN number depends on the concentration, choose the one on the sheet. Only the name or CAS number is sent.',
      'Open a sheet with one CAS number and click "Check" under "Check the hazards against the reference classification" to see hazard codes, pictograms or a signal word that differ from the reference classification. A mixture or a diluted product can differ for good reason.',
      'No sheet yet? Click "Request from supplier". We remind supervisors if the supplier is late.',
      'A supervisor checks the sheet, enters the revision date printed on it and clicks Approve. It becomes the current sheet for the linked chemicals.',
      'When the supplier sends a newer version, open the sheet and click "New revision". Approving it replaces the old one and moves the chemicals across.',
      'Click "Point-of-use QR" to print a code for the store or container. Anyone who scans it sees the hazards, first aid and the PDF without signing in.',
      'Under "SDS by location", create one QR per store: it lists every current SDS kept there.',
      'On the scanned page, workers pick their language: English and French use the official wording; Twi, Fante, Ga, Ewe, Dagbani, Yoruba and other African languages, and Arabic, Hindi, Nepali, Filipino, Chinese and more, are machine translated with the English kept underneath. "Listen" reads the hazards and first aid aloud for people who cannot read the sheet.',
      'A supervisor who speaks the language can correct the wording: click "Languages", choose the language and approve each line. Approved wording replaces the machine translation for your company.',
      'No signal and no phone sign-in? Open a current sheet and click "Offline QR (no signal)". The hazards, first aid, protective equipment and emergency phone are written inside the code itself, so any phone camera shows them as text without internet. Choose the language and print the label; print a new one after a new revision.',
      '"SDS binder (PDF)" puts every current sheet in one PDF with an index, for inspectors or an emergency. "Export" gives the register or your chemicals with their SDS status as a spreadsheet.',
      'For a request, "E-mail the supplier" sends the request from SafeTrack Pro with your e-mail as the reply address.',
      'No signal on site? On the phone or tablet, open Safety data sheets with signal and click "Save for offline use". The sheets then open at /sds-offline with no signal and no sign-in, and update themselves once a day when online.',
      'Decanting into a bottle, spray or tank? Open the approved sheet and click "Print GHS labels": product name, signal word, GHS pictograms, hazard and precautionary statements in full, supplier and emergency phone, in four sizes.',
    ],
    notes: ['The chemical database describes the pure substance: the supplier\'s sheet stays the document of record. The register lists every chemical that has no current SDS. Review dates (every 36 months by default) are company practice: the legal duty is to hold the supplier\'s latest version and make it available to workers.'],
    links: [['Safety data sheets', '/hse-management/industry/chemical?tab=sds']],
  },
  {
    id: 'compliance-frameworks', cat: 'company-tools', title: 'ISO 45001, 14001 and 9001 document coverage',
    keywords: 'iso 45001 14001 9001 compliance framework clause requirement coverage gap audit documented information standard',
    summary: 'See which requirements your controlled documents cover, and where the gaps are.',
    steps: [
      'Open Document Management > Compliance > Frameworks.',
      'A supervisor switches on ISO 45001, ISO 14001 or ISO 9001, or creates the company\'s own list (for example a client\'s HSE requirements).',
      'Link your documents to each clause. A clause is met only when a linked document is approved or published and has not expired.',
      'The coverage figure shows met requirements out of all requirements.',
    ],
    notes: ['The built-in lists name the clauses that ask for documented information, in our own words. Check them against your copy of the standard.'],
    links: [['Frameworks', '/document-management?tab=compliance']],
  },
  {
    id: 'pdf-editor', cat: 'personal', title: 'Edit a PDF (full screen)',
    keywords: 'pdf editor edit text full screen fullscreen redact sign stamp highlight document control',
    summary: 'Edit text in a PDF, highlight, redact, stamp and sign. Pro plan and company accounts.',
    steps: [
      'Open Document Management, find the document and click the edit (pencil) button.',
      'Click the full-screen button next to the zoom controls to use the whole screen. Press Esc to leave full screen.',
      'Click a line of text to change it, or use Add text, Highlight, Redact and Sign from the toolbar. Save keeps the previous file as an older version.',
    ],
    links: [['Document Management', '/document-management']],
  },
  {
    id: 'site-sign-in', cat: 'company-tools', title: 'Site sign-in and roll call',
    keywords: 'site sign in signin qr gate visitor contractor roll call muster evacuation headcount',
    summary: 'People sign in at the gate with a QR code; roll call uses the same list in an emergency.',
    steps: ['Open Site Sign-in and create a gate for each site.', 'Print the QR code and put it at the entrance.', 'In an emergency open Roll Call: everyone signed in is listed to be accounted for.'],
    links: [['Site sign-in', '/site-sign-in'], ['Roll call', '/roll-call']],
  },
  {
    id: 'first-aid', cat: 'company-tools', title: 'First aid',
    keywords: 'first aid first aider kit aed defibrillator treatment log help request injury',
    summary: 'First aid needs, who is on site now, kit and AED checks, a help button and a private treatment log.',
    steps: ['Open First Aid.', 'Check how many first aiders each site needs and who is on site now.', 'In an emergency press the help button: first aiders and supervisors are alerted.', 'Record treatments in the private log.'],
    notes: ['SafeTrack Pro is not an emergency service. Call your local emergency number first.'],
    links: [['First aid', '/first-aid']],
  },
  {
    id: 'esg-satellite', cat: 'company-tools', title: 'ESG reports and satellite monitoring',
    keywords: 'esg report ghg carbon emissions esrs xbrl csrd materiality climate satellite insar tailings flood fire portfolio trend forecast permitted area rehabilitation environmental',
    summary: 'ESG data with approval and an audit trail, ESRS XBRL export, and satellite checks of your sites.',
    steps: ['Open ESG to enter data, review and approve the report, then publish it.', 'Export ESRS inline XBRL when you need it.', 'Satellite monitoring is in Environmental > Satellite: draw your site boundary on "Sites and map" and switch on the checks you need.',
            'Portfolio ranks all sites by what needs attention; Trends and forecasts shows the disturbance trend against the permitted area, rehabilitation, radar water and fires; Alert analysis shows alerts by month and how fast they were reviewed; Ground movement and tailings covers InSAR and dam safety reviews.',
            'Mining, oil and gas, construction and general industry workspaces each have a Satellite tab with their own sites.'],
    links: [['ESG', '/esg'], ['Satellite', '/environmental-management?tab=satellite']],
  },
  {
    id: 'site-safety-index', cat: 'company-tools', title: 'Site safety index: which site is drifting toward an incident',
    keywords: 'site safety index leading indicators conditions weakening trend score per site ready check inspections permits corrective actions near miss reporting incidents weather',
    summary: 'A 0-100 index per site and week (or month) from the conditions that come before harm, with the reasons when a site is weakening.',
    steps: [
      'Add your sites in Environmental > Rain and flood planning (or as satellite sites) and give each the words that appear in your records\' locations (for example: yard, workshop, north pit).',
      'Open Site safety index from the menu or the Today on site board. Each site shows its index, whether it is steady, improving or weakening, and how far it is from its own usual level.',
      'The index combines seven parts with fixed weights: controls in place in Ready Checks (25), inspections (20), permit discipline (15), corrective actions on time (15), near-miss reporting (10), incidents (10) and weather / flood conditions (5).',
      'A site is "weakening" when it drops 10 points since the last cycle, sits 15 points below its own baseline, or falls three cycles in a row. Supervisors get one notice per cycle.',
      '"What moved the index" shows each part against the site\'s baseline, with what to do and a link to the module.',
    ],
    notes: ['It measures conditions from your own records; it does not predict that an incident will happen. A site needs data covering 40% of the weight in a cycle to get a score. Records without a site word in their location show as Unassigned.'],
    links: [['Site safety index', '/site-index'], ['Rain and flood planning (sites)', '/environmental-management?tab=flood-plan']],
  },
  {
    id: 'flood-planning', cat: 'company-tools', title: 'Rain and flood planning for permits, Ready Checks and the morning briefing',
    keywords: 'flood rain forecast level low medium high permit ready check today board toolbox talk place default match words storage pumping stop rule excavation confined space',
    summary: 'One Low / Medium / High rain level per place and day, used by permits, Ready Checks, Today on site and the daily toolbox talk.',
    steps: [
      'Open Environmental > Monitor > Rain and flood planning. Satellite sites are listed automatically; press "Add a place" for other places (yard, depot, plant, project), click the map or use your location.',
      'Give each place the words that appear in your permit and Ready Check locations (for example: yard, workshop, north trench), its rain alert level and, if you have one, the spare storage and pumping rate of its sump or pond. Choose the default place.',
      'Each place gets a level for every one of the next 7 days: Medium from the rain alert level or half the storage, High from twice the rain alert level, full storage or a river flood.',
      'Permits: the permit form shows the level for the permit\'s own days and its rain controls. On a High day, excavation, confined space, height, scaffold, lifting and diving permits cannot be started without a supervisor\'s reason (recorded and sent to supervisors); other types get a warning.',
      'Ready Check: on Medium and High days the rain questions for the task are added (for example "A pump is ready"). A "No" stops the job like any other control.',
      'Today on site lists High places in "Act now" and permits on wet days in "High-risk work", with the 7-day grid and charts. The daily toolbox talk picks heavy rain when a Medium or High day is coming.',
    ],
    notes: ['Forecasts are a planning aid: check the sky, the ground and the water before work. A permit or Ready Check uses the place whose words appear in its location, otherwise the default place.'],
    links: [['Rain and flood planning', '/environmental-management?tab=flood-plan'], ['Today on site', '/today']],
  },
  {
    id: 'satellite-pro', cat: 'company-tools', title: 'Satellite: flood risk, ground movement, protected areas, methane and flares',
    keywords: 'satellite flood risk rain forecast tailings pit storage freeboard pumping river insar ground movement rate mm per year tank quay wall embankment point protected area forest reserve ramsar national park methane plume oil slick flare kiln history year by year compare',
    summary: 'The panel under each satellite site: rain and flood risk, ground movement rates and points, protected areas, methane / slicks / flares, and the same season every year since 2020.',
    steps: [
      'Open Environmental > Satellite > Sites and map and choose a site. The panel below the map has five tabs.',
      'Rain and flood: press "Site water settings" and enter the catchment, the spare storage before overflow and the pumping rate. The forecast is checked every 2.5 hours and gives a level (Low, Medium, High), the reasons and what to do.',
      'The flood analysis shows the level for each of the next 7 days, the storage used day by day and the day it would be full, the rain in one day that fills the storage, a what-if with half or 50% more rain, the rain of the last 14 days (wet ground runs off more) and the level given on each past day.',
      'Ground movement: switch it on (the first run processes the last 6 months of radar). Press "Add a point on the map" for tanks, quay walls or embankment sections; each gets a rate in mm/year with its uncertainty. Set the alert level from the design or TARP.',
      'Protected areas: areas within 10 km from OpenStreetMap are listed with distance, overlap and newly disturbed land nearby. Upload your own (EIA maps, KBAs, water intakes) as GeoJSON or KML and set the alert distance.',
      'Methane, slicks, flares: switch the screening on, then confirm what each recurring heat source is. Hotspots at a routine flare are logged as flaring; emergency flares and unusual intensity raise alerts.',
      'Year by year: build the history, move the slider to see each year on the map, and compare any two years.',
      'The analysis views (Portfolio, Trends and forecasts, Alert analysis, Ground movement) chart the differences across sites and over time.',
    ],
    notes: ['These are screening tools: methane plumes and oil slicks are "possible: verify", the flood level is an estimate, and radar measures movement along its line of sight. Check on the ground and with your instruments before you report.'],
    links: [['Satellite', '/environmental-management?tab=satellite'], ['Trends', '/environmental-management?tab=sat-trends']],
  },
  {
    id: 'location-check', cat: 'company-tools', title: 'Water and air quality at your location',
    keywords: 'water quality air quality satellite location gps my location chlorophyll algae turbidity sediment no2 so2 dust pm2.5 who guideline sentinel forecast aqi fires wind field test lab sample watch alert capa',
    summary: 'Water and air quality at any place from satellites, ground stations and forecasts, with field tests, watched points, CAPA and a PDF report.',
    steps: [
      'Open Environmental > Monitor > Location check.',
      'Click "Use my location" (allow location in the browser), choose a satellite site, or click the map.',
      'Water quality: set the area and the period, then "Check water quality". You get the water area, chlorophyll (algae) and turbidity (sediment) indicators, the change from last year, the last 12 months, rain in the period, chlorophyll and turbidity maps, and the points to sample (hotspots and a clear reference).',
      'Air quality: "Air now" with outdoor-work advice, the forecast for the next days, daily averages at the nearest ground stations against the WHO 24-hour guidelines, satellite gases against the surroundings and the past year, the prevailing wind and fire hotspots within 50 km (upwind fires mean smoke).',
      'Press "Field test" to enter what you measured or what the laboratory reported. Results outside the guideline are flagged and supervisors are told.',
      'Press "Watch" to re-check the point every 7, 14 or 30 days; supervisors get an alert when it gets worse. "CAPA" raises a corrective action from the findings; "PDF" downloads the report.',
    ],
    notes: ['Satellite and model values show hotspots and changes; a laboratory sample or a calibrated monitor is the evidence for permits and drinking water. Supervisors run checks, up to 30 a day per company; everyone can read results and record field tests.'],
    links: [['Location check', '/environmental-management?tab=location-check']],
  },
  {
    id: 'monitoring-plan', cat: 'company-tools', title: 'Monitoring plan: sampling schedule and permit limits',
    keywords: 'monitoring plan sampling schedule permit limits dust fallout noise effluent discharge groundwater borehole baseline missed sample overdue',
    summary: 'List what you sample, how often and against which limits; see what is due, overdue or over the limit.',
    steps: [
      'Open Environmental > Monitor > Monitoring plan and press "Add monitoring point".',
      'Choose what is monitored (water, effluent, groundwater, air, dust fallout, noise, stack), how often, and who samples it.',
      'Type the limits from your permit. Defaults appear only where a published guideline exists and say which one.',
      'Set a baseline start month if you need 12 months of baseline data.',
      'Press "Record" to enter a result. Results over the limit are flagged and supervisors are told; raise a CAPA from the result.',
    ],
    notes: ['The person who samples gets a reminder before each due date; supervisors are told once when a sample is overdue. Overdue samples also show on the Today board.'],
    links: [['Monitoring plan', '/environmental-management?tab=monitoring-plan']],
  },
  {
    id: 'community-complaints', cat: 'company-tools', title: 'Community complaints (grievance register)',
    keywords: 'community complaint grievance neighbour dust noise odour response acknowledge substantiated stakeholder esg s3',
    summary: 'Log complaints from neighbours, respond on time and record the outcome.',
    steps: [
      'Open Environmental > Respond > Community complaints and press "Log a complaint".',
      'Record what was said, where, the category and an owner. Mark it anonymous if the person asked: no name or contact is stored.',
      'With a location, the wind on that day is added automatically: it shows which direction the dust, noise or odour came from.',
      'Acknowledge within 2 days, investigate, record the response within 10 days, then close it as substantiated or not.',
      'Raise a CAPA from the complaint to remove the cause.',
    ],
    notes: ['Contact details are seen only by supervisors and the owner. Late complaints alert supervisors and show on the Today board. Complaints count as evidence for affected communities (ESG S3).'],
    links: [['Community complaints', '/environmental-management?tab=complaints']],
  },
  {
    id: 'construction', cat: 'company-tools', title: 'Construction site diary and controls',
    keywords: 'construction site diary daily report falls opening edge protection permit to dig excavation silica vibration hav subcontractor',
    summary: 'A signed daily diary filled from the day\'s records, plus falls, permit to dig, traffic, silica and vibration.',
    steps: ['Open HSE Management, choose Construction, then Site diary.', 'Check the prefilled day, add notes and photos, and sign it.', 'Use the other tabs for openings, rescue plans, permits to dig, silica and vibration.'],
    links: [['Construction workspace', '/hse-management/industry/construction']],
  },
  {
    id: 'workplace-voice', cat: 'company-tools', title: 'Workplace Voice: workers report by QR code',
    keywords: 'workplace voice anonymous report worker concern qr code whistle speak up',
    summary: 'Workers report a concern by voice, photo, video or text without an account; you choose who receives it.',
    steps: ['Open Workplace Voice and set up your company page and routing.', 'Print the QR code for each site.', 'Reports arrive in Workplace Voice; reply, assign actions and close them.'],
    links: [['Workplace Voice', '/workplace-voice'], ['How it works', '/anonymous-safety-reporting/how-it-works']],
  },
  {
    id: 'lifting', cat: 'personal', title: 'Plan a crane lift',
    keywords: 'lift plan crane lifting rigging load chart 3d',
    summary: 'Lift plans with drawings, capacity, clash and ground checks, approval and a lift-day phone screen.',
    steps: ['Open Lifting Operations and start a plan with five questions or a template.', 'Add the crane with its load chart, the load and the rigging.', 'Fix every stop shown, send for approval and run the lift day from a phone.'],
    links: [['Lifting', '/lifting'], ['Lift planning guide', '/lift-planning-software/how-it-works']],
  },
  {
    id: 'login-help', cat: 'support', title: 'Cannot log in',
    keywords: 'login log in cannot sign in forgot password reset locked mfa two factor code google microsoft linkedin',
    summary: 'Reset your password, check your email is verified, or sign in with Google, Microsoft or LinkedIn.',
    steps: ['On the login page press "Forgot password" and follow the email.', 'Check you verified your email after signing up.', 'Company accounts must be approved by our team and paid before the company tools open.', 'Still stuck? Email info@safetrackproglobal.com from your account email.'],
    links: [['Log in', '/login'], ['Reset password', '/reset-password']],
  },
  {
    id: 'data-ai', cat: 'support', title: 'Your data and AI',
    keywords: 'data privacy ai gdpr delete export who sees my data deepseek photos videos',
    summary: 'Your company controls its records. Text used in AI features is sent to our AI text provider after you accept a notice; photos and video are analysed on our own server.',
    steps: ['Read How we use your data for each feature.', 'Ask for a copy or deletion any time by email.'],
    links: [['How we use your data', '/data-use'], ['AI transparency', '/ai-transparency'], ['Privacy policy', '/privacy']],
  },
  {
    id: 'contact-support', cat: 'support', title: 'Contact the SafeTrack Pro team',
    keywords: 'contact support help email phone whatsapp team human talk sales',
    summary: 'Email info@safetrackproglobal.com or call +974 3325 1705.',
    steps: ['Email info@safetrackproglobal.com with your account email and what you need.', 'Or use the contact form.'],
    links: [['Contact form', '/contact'], ['Request a demo', '/demo']],
  },
  // ---- For IT and administrators (2026-12-27; screens: Settings > Enterprise, API & webhooks, Audit trail)
  {
    id: 'it-sso', cat: 'it-admin', title: 'Set up company single sign-on (SAML 2.0 or OpenID Connect)',
    keywords: 'sso single sign-on saml oidc openid entra azure ad okta google workspace onelogin jumpcloud identity provider idp federation metadata acs entity id',
    summary: 'Your staff sign in with your company account. Company single sign-on is part of the Enterprise plan and is set up by the company administrator under Settings > Enterprise.',
    steps: [
      'Open Settings > Enterprise. Step 1: add your email domain, create the DNS TXT record shown, then press Verify. Sign-on only works for addresses on verified domains.',
      'Step 2, SAML: create a SAML app in your identity provider with the Entity ID and Reply (ACS) URL shown (or give it the metadata URL), send the email as NameID or an "email" attribute, and paste the provider\'s federation metadata XML back here. Leave assertion encryption off.',
      'Step 2, OpenID Connect: register a web app with the redirect URI shown, then enter the issuer URL, client ID and client secret.',
      'Step 3: press Test sign-in. You sign in at your provider and see what it sends; nobody is signed in or created by the test.',
      'Step 4: switch single sign-on on. You can create accounts on first sign-in, allow sign-in started from the provider\'s app list (SAML only) and, after a successful test, require SSO (you are asked to confirm).',
    ],
    notes: [
      'Company administrators can always sign in with their password and two-factor code, so you can get back in if your identity provider has a problem.',
      'The addresses for your provider are on api.safetrackproglobal.com. Companies that connected before 27 December 2026 keep their old address until the administrator presses "Move to the new address".',
      'If your provider signs with a new certificate, paste the new metadata before the old certificate expires; the page warns you 30 days before.',
    ],
    links: [['Settings > Enterprise', '/settings/enterprise']],
  },
  {
    id: 'it-scim', cat: 'it-admin', title: 'Add and remove people automatically (SCIM 2.0)',
    keywords: 'scim provisioning deprovisioning automatic users directory entra okta joiners leavers offboarding token base url',
    summary: 'Your directory adds, updates and switches off people in SafeTrack. When someone is removed or switched off in your directory, their account is switched off and every session ends at once.',
    steps: [
      'Verify your email domain first (Settings > Enterprise, step 1).',
      'Under "Automatic user provisioning (SCIM 2.0)" copy the Tenant / SCIM base URL.',
      'Press "Make a secret token" and copy it straight away: it is shown only once.',
      'In Microsoft Entra ID: Enterprise app > Provisioning > Automatic. In Okta: the app\'s Provisioning tab. Paste the base URL and the token.',
      'Revoke a token from the same table when you no longer need it; provisioning with it stops.',
    ],
    notes: ['Network rules (IP allowlist) do not limit SCIM, so your directory keeps working from its own addresses.'],
    links: [['Settings > Enterprise', '/settings/enterprise']],
  },
  {
    id: 'it-network-rules', cat: 'it-admin', title: 'Allow sign-in only from your networks (IP allowlist)',
    keywords: 'ip allowlist whitelist network rules vpn office range cidr block outside firewall conditional access',
    summary: 'When network rules are on, your staff and API keys can use SafeTrack only from the addresses you list.',
    steps: [
      'Open Settings > Enterprise and scroll to "Network rules (IP allowlist)".',
      'Write one address or range per line, IPv4 or IPv6, for example 41.66.1.0/24.',
      'While you type, the page says whether your own address is in the list and which lines are not valid.',
      'Switch on "Only allow these addresses" and save. You are asked to confirm; saving is refused if your own address is not in the list, so you cannot lock yourself out.',
    ],
    notes: ['Sign-in from any other address is refused. Automatic provisioning (SCIM) is not limited.'],
    links: [['Settings > Enterprise', '/settings/enterprise']],
  },
  {
    id: 'it-api-keys', cat: 'it-admin', title: 'Connect your systems with API keys',
    keywords: 'api key rest integration power bi erp sap hr data warehouse bearer token scopes rate limit 429 retry-after rotate revoke',
    summary: 'An API key works like its own account limited to the areas you choose. Keys are made by the company administrator under Settings > API & webhooks (Enterprise plan).',
    steps: [
      'Press New key, give it a name and, if you like, the reason it is needed and an expiry (up to 730 days).',
      'Choose the access for each area: No access, Read (read and export), Read and write (add and change records) or Full (also delete, approve, sign, close and issue). "Set all to Read" fills every area at once.',
      'Press Review, check the summary, then Make the key. Copy it straight away: it is shown only once.',
      'Send it as "Authorization: Bearer stp_..." to the same addresses the app uses.',
      'Use Rotate for a new secret (the old one stops at once) or Revoke to switch the key off.',
    ],
    notes: [
      'Up to 600 requests a minute per key. Above that the answer is HTTP 429 with a Retry-After header giving the seconds to wait.',
      'Keys never reach company settings, people, billing, sign-in, personal account pages or hospital (patient) data. If network rules are on, keys work only from the listed addresses.',
      'Making a key, and everything done with it, is written to the audit trail.',
    ],
    links: [['Settings > API & webhooks', '/settings/api']],
  },
  {
    id: 'it-webhooks', cat: 'it-admin', title: 'Get webhooks when something changes',
    keywords: 'webhook events signature hmac sha256 verify retries deliveries failing paused integration notification push',
    summary: 'SafeTrack sends a signed HTTPS POST to your address when something changes in your company.',
    steps: [
      'Under Settings > API & webhooks press New webhook, enter an https:// address and the events (for example *, incidents.* or lifting.approve).',
      'Copy the signing secret: it is shown only once.',
      'Check each request: X-SafeTrack-Signature is "v1=" followed by the HMAC-SHA256 of "<X-SafeTrack-Timestamp>.<body>" with your secret.',
      'Use "Send a test" to try the address and "Deliveries" to see each event, its result and number of tries, and to retry.',
    ],
    notes: [
      'Each event says who did it (name and e-mail), what was done, in which area and on which item number. The record\'s own fields are not sent; fetch them with an API key. Administrator and SCIM events carry their one-line summary, which can name the role, project, contractor or person that was changed.',
      'Failed deliveries are retried after 1 minute, 5 minutes, 30 minutes, 2 hours and 6 hours. The state shows Failing while deliveries fail, and the webhook is turned off after 20 failures in a row.',
    ],
    links: [['Settings > API & webhooks', '/settings/api']],
  },
  {
    id: 'it-audit', cat: 'it-admin', title: 'Find who changed what (audit trail)',
    keywords: 'audit trail log history who changed export csv tamper hash chain refused access evidence',
    summary: 'Changes in your company are written to the audit trail with who, what, where and when.',
    steps: [
      'Open Settings > Audit trail.',
      'Filter by person, area, source (web, API, admin, SCIM), dates or words, or show refused actions only.',
      'Press Export CSV for the filtered list.',
      'Press "Check the chain" to confirm that no entry was changed or removed since it was written.',
    ],
    links: [['Audit trail', '/settings/audit']],
  },
  {
    id: 'it-network-addresses', cat: 'it-admin', title: 'Which addresses must our firewall allow?',
    keywords: 'firewall proxy allow domains addresses network whitelist blocked corporate it security',
    summary: 'If your network filters web traffic, allow these addresses over HTTPS (port 443).',
    steps: [
      'www.safetrackproglobal.com: the app and website.',
      'safetrackproglobal-backend-production.up.railway.app: the service the app talks to today.',
      'api.safetrackproglobal.com: the address for single sign-on, SCIM, API keys and webhooks.',
      'hospital.safetrackproglobal.com: only if you use the hospital safety site.',
    ],
    notes: ['Webhooks come from our service to your address; allow incoming HTTPS to that address and check the signature on each request.'],
    links: [['System status', '/status']],
  },
  {
    id: 'esg-scope3', cat: 'company-tools', title: 'Report Scope 3 by category and ask suppliers for their figures',
    keywords: 'scope 3 value chain categories ghg protocol supplier emissions request data quality purchased goods csrd esrs e1 ifrs s2 target tracking',
    summary: 'The ESG page has a "Value chain (Scope 3)" tab: screen the 15 GHG Protocol categories, give each Scope 3 line a category, and ask suppliers for their emissions through a link.',
    steps: [
      'Open ESG reporting > Value chain (Scope 3) and choose the year.',
      'For each category press Screen: say if it is relevant, why not if it is excluded, the main method and the data quality (1 best to 5).',
      'Give every Scope 3 line a category in "Scope 3 lines without a category".',
      'Press "Ask a supplier", enter the supplier and an e-mail address. They get a link (60 days, no account) to give their Scope 1 and 2, the share allocated to you, renewable electricity, targets and safety figures.',
      'When they answer, press Review. Accept adds a category 1 line with their figure (supplier-specific); Reject needs a note. Nothing is added without your decision.',
      'On the Decarbonisation tab, Target tracking shows your actual emissions each year against the straight line to your target.',
    ],
    notes: ['A published year is locked: screening and categories can then only change through a new version (restatement).',
      'The ESG report PDF now has the double materiality heatmap and the Scope 3 table.'],
    links: [['ESG reporting', '/esg?tab=scope3']],
  },
  {
    id: 'esg-esrs-checklist', cat: 'company-tools', title: 'See which ESRS disclosures you must report',
    keywords: 'esrs disclosure requirements checklist csrd material topics esrs 2 e1 s1 g1 omission readiness',
    summary: 'ESG reporting > ESRS disclosures lists the disclosure requirements of ESRS Set 1 for your material topics and shows what is already covered.',
    steps: [
      'Score your topics on the Materiality tab. A topic at or above the threshold is material.',
      'Open ESRS disclosures. ESRS 2 is always required; each material topic shows its requirements by code.',
      'Each line shows the evidence: "Figures in SafeTrack", "Records to write from" or "To write", with a link to the place in SafeTrack.',
      'Press Update to set the status, owner and a note. "Not applicable" needs the reason.',
    ],
    notes: ['The list gives codes and titles. Check the full ESRS text and EFRAG implementation guidance for each datapoint before you publish.'],
    links: [['ESRS disclosures', '/esg?tab=disclosures']],
  },
  {
    id: 'esg-scope2-market', cat: 'company-tools', title: 'Report Scope 2 location-based and market-based, and read bills with AI',
    keywords: 'scope 2 market based location based residual mix certificates rec go i-rec ppa green tariff bill reader electricity gas fuel water',
    summary: 'ESG reporting > Scope 2 & energy shows Scope 2 both ways and reads utility bills for you to confirm.',
    steps: [
      'Add your electricity to the GHG inventory as usual (location-based factors).',
      'On Scope 2 & energy press Add for each contract or certificate: kind, MWh, vintage, reference and evidence.',
      'Enter the residual mix factor of your market with its source; the uncovered electricity uses it.',
      'Drop a PDF bill on "Read a bill with AI", check the quantity, month and factor, then press Save.',
    ],
    notes: ['Quality checks flag old certificate vintages, missing evidence and more certificates than electricity used.', 'Revenue, production and EBITDA entered here are used for intensity and carbon cost scenarios.'],
    links: [['Scope 2 & energy', '/esg?tab=scope2']],
  },
  {
    id: 'esg-assurance', cat: 'company-tools', title: 'Give your auditor access and share a public ESG page',
    keywords: 'auditor access assurance limited assurance sample request findings public esg page investors qr fingerprint',
    summary: 'ESG reporting > Assurance & sharing gives an auditor a read-only link to a frozen version and makes a public page of a published version.',
    steps: [
      'Freeze a version first (Versions & audit: send it for review, approve, publish).',
      'Press "Give an auditor access", choose the version and enter the auditor. They get a link for 90 days.',
      'The auditor opens the records behind each figure and sends questions, sample requests or findings. Answer them on the same tab, then close them.',
      'For investors and customers, press "Make a page" for a published version and share the link or QR code.',
    ],
    notes: ['The public page shows only published figures and checks the fingerprint each time it opens. It is not an assurance opinion.'],
    links: [['Assurance & sharing', '/esg?tab=assurance']],
  },
  {
    id: 'esg-scenarios', cat: 'company-tools', title: 'Model carbon cost scenarios (IFRS S2 / ESRS E1-9)',
    keywords: 'carbon price scenario transition risk ifrs s2 esrs e1-9 ebitda cost decarbonisation pathway',
    summary: 'ESG reporting > Climate outlook turns your own carbon price paths into a cost per year on your emissions pathway.',
    steps: [
      'Set a GHG target and add decarbonisation projects (Decarbonisation tab) so the pathway exists.',
      'On Climate outlook press "Add scenario": name, where the prices come from, prices by year and the share not charged.',
      'The table shows the total cost with your plan, what the plan saves and the peak year as a share of EBITDA (enter EBITDA on Scope 2 & energy).',
    ],
    notes: ['The prices are yours, with their source. This is scenario analysis, not a forecast.'],
    links: [['Climate outlook', '/esg?tab=climate']],
  },
  // ---- Troubleshooting
  {
    id: 'ts-sign-in', cat: 'troubleshooting', title: 'I cannot sign in',
    keywords: 'cannot sign in login failed locked paused wrong password forgot reset code email vpn blocked sso error',
    summary: 'Most sign-in problems have a clear message on the sign-in page. Here is what each one means.',
    steps: [
      'Wrong password several times: sign-in to the account is paused for a while. You can still sign in from a network you have used before, or press "Forgot password?" on the sign-in page.',
      'Asked for an e-mailed code: this happens on a new VPN or network for accounts without two-factor. Enter the code from the e-mail, and turn on two-factor in Settings > Security to avoid it.',
      'Told to use company SSO: your company requires single sign-on. Press "Sign in with company SSO" and use your work account.',
      'An SSO message such as "Ask your administrator to add you": your company administrator must assign you to the SafeTrack app in your identity provider.',
      'Refused from outside the company network: your company has network rules. Connect to the office network or VPN.',
    ],
    notes: ['Check the System status page first if nobody in your team can sign in.'],
    links: [['Sign in', '/login'], ['System status', '/status']],
  },
  {
    id: 'ts-emails', cat: 'troubleshooting', title: 'I do not receive e-mails',
    keywords: 'no email not receiving emails spam junk alerts notifications digest summary verification code missing',
    summary: 'Check your spam folder first, then your notification settings.',
    steps: [
      'Look in spam or junk for mail from safetrackproglobal.com and mark it as not spam.',
      'Open Settings > Notifications. If e-mail is off, alert e-mails are not sent. If you chose hourly, daily or weekly, alerts arrive together in one summary.',
      'Password, sign-in and payment e-mails always arrive straight away, whatever you chose.',
      'Ask your IT team whether e-mail from outside the company is filtered.',
    ],
    links: [['Settings', '/settings']],
  },
  {
    id: 'ts-page', cat: 'troubleshooting', title: 'A page does not load or looks wrong',
    keywords: 'page blank white screen not loading spinner error something went wrong slow old version refresh cache',
    summary: 'Usually a refresh or the network fixes it; sometimes the service itself has a problem.',
    steps: [
      'Open the System status page to see if any part of the service has a problem.',
      'Reload the page. If it still looks wrong after an update, press Ctrl+Shift+R (Cmd+Shift+R on a Mac) to load the newest version.',
      'Try another browser or switch off browser extensions that block content.',
      'If it still fails, e-mail info@safetrackproglobal.com with the page address, the time and a screenshot.',
    ],
    links: [['System status', '/status']],
  },
  {
    id: 'ts-location', cat: 'troubleshooting', title: '"Use my location" does not work',
    keywords: 'location gps geolocation permission blocked browser map my location not shared',
    summary: 'The browser must be allowed to share your location with the site.',
    steps: [
      'When the browser asks, choose Allow.',
      'If you chose Block before, press the padlock next to the address, set Location to Allow and reload.',
      'On a phone, also check that location is on for the browser in the phone settings.',
      'You can type the latitude and longitude instead.',
    ],
  },
  {
    id: 'ts-live-sensors', cat: 'troubleshooting', title: 'Live sensors show "No readings yet"',
    keywords: 'live sensors no readings device key ingest air quality sensor not connected manual reading area air',
    summary: 'A monitoring point shows values only after a sensor sends readings or someone enters one by hand.',
    steps: [
      'Open Environmental > Monitor > Live sensors.',
      'Connected sensor: press Connect (or New key), copy the device key and set the sensor to send readings with it. Any earlier key stops working.',
      'No sensor: press "Enter reading" and type the values from your meter or lab result.',
      'For the air around the site, add latitude and longitude to the site or sensor; "Area air now" then shows model values for that place (an estimate, not your measurement).',
    ],
    links: [['Live sensors', '/environmental-management?tab=live-sensors']],
  },
];

// What's new: only things that are live. Newest first. Keep each line short and true.
export const RELEASE_NOTES = [
  ['2026-12-28', [
    'ESG: ESRS disclosure checklist from your materiality, Scope 2 location- and market-based, bills read by AI, emissions bridge and intensity, auditor access with findings, public ESG page of a published version, and carbon cost scenarios.',
  ]],
  ['2026-12-27', [
    'Enterprise settings: sign-in addresses on api.safetrackproglobal.com, a live check of your address for network rules, clearer API key access levels, key review and rotation, and webhook states.',
    'Where you are signed in: readable devices, how each session signed in, two-factor shown and repeat sessions grouped.',
    'Live sensors: the air around each site from an air quality model, and readings entered by hand.',
    'Construction document control: drawing register with revisions, transmittals with receipt links and RFIs answered by link.',
    'Help centre: sections for IT and administrators and for troubleshooting, and "Was this helpful?" on each article.',
    'ESG: Scope 3 by the 15 GHG Protocol categories with data quality, supplier data requests by link, target tracking against actual emissions, methane screening on the climate tab, and a materiality heatmap in the report PDF.',
    'Permits: linked hazards and records (risk assessment, SDS, lift plan, excavation, equipment) checked before work starts; blocked permits show why and can raise an action.',
    'Mining: ground movement from satellite radar on the Ground TARP and Monitoring tabs.',
  ]],
  ['2026-12-26', [
    'Company single sign-on (SAML 2.0 / OpenID Connect), automatic provisioning (SCIM 2.0), company roles, audit trail, API keys and webhooks.',
    'ISO 14001 environmental management system, aviation safety management (SMS) and equipment maintenance plans.',
  ]],
  ['2026-12-25', ['Lifting plans on the real site: satellite ground image, building outlines, CAD and 3D model import, rigging and pick schedules.']],
  ['2026-12-18', ['Construction: site plan, heat, electrical, demolition, dropped objects, inductions, SWMS, fatigue, welfare, plant and fire watch.']],
];

export const HELP_BY_ID = Object.fromEntries(HELP_ARTICLES.map((a) => [a.id, a]));

const STOP = new Set('a an and are can do does for from how i in is it me my of on or the to what when where which who why with you your'.split(' '));
const words = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w));

/** Best matching articles for a question (plain keyword scoring; runs in the browser). */
export function searchHelp(question, limit = 3) {
  const q = words(question);
  if (!q.length) return [];
  return HELP_ARTICLES.map((a) => {
    const title = words(a.title); const kw = words(a.keywords); const body = words(`${a.summary} ${a.steps.join(' ')}`);
    let score = 0;
    q.forEach((w) => {
      const stem = w.replace(/(ing|ed|es|s)$/, '');
      const hit = (list) => list.some((x) => x === w || (stem.length > 3 && x.startsWith(stem)));
      if (hit(title)) score += 3;
      if (hit(kw)) score += 2;
      if (hit(body)) score += 1;
    });
    return { a, score };
  }).filter((x) => x.score >= 2).sort((x, y) => y.score - x.score).slice(0, limit).map((x) => x.a);
}
