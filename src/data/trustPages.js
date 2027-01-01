/**
 * Public guide and trust pages (exam, cameras, environment, Workplace Voice, data use, AI, privacy, facts).
 * Pure JS: imported by the React pages, scripts/prerender.mjs and scripts/generate-sitemap.mjs.
 * RULE: every statement here must match what the software really does. Change the code and this file together.
 */
export const POLICY_VERSION = '2026-11-24';
export const POLICY_DATE = 'November 24, 2026';
const EMAIL = 'info@safetrackproglobal.com';

export const AI_WARNING =
  'AI can make mistakes. It can miss hazards, invent details or misread photos. A competent person must check every AI result independently before anyone relies on it.';
export const EMERGENCY = 'SafeTrack Pro is not an emergency service. If someone is in danger, call your local emergency number and follow your site emergency plan first.';
export const CSP_NOTE =
  'Independent practice tool. CSP® is a registered mark of the Board of Certified Safety Professionals (BCSP). SafeTrack Pro Global is not affiliated with or endorsed by BCSP, and passing does not grant the CSP credential or CEUs.';

/* Who processes data for us. Shown on /data-use and /privacy. */
export const PROVIDERS = [
  ['Railway', 'Application server, database and uploaded file storage', 'Account and company records, documents, photos, videos and recordings'],
  ['Vercel', 'Delivers the website and app screens', 'Technical connection data such as IP address and browser type'],
  ['Tencent Cloud TokenHub (DeepSeek model)', 'Writes and analyses text for AI features', 'The text you type or the records the AI feature uses. For the tender helper: the questionnaire, company details and facts, safety figures, record counts, titles of approved documents and earlier confirmed answers. Site alerts, morning briefs and weekly look backs for people who chose another language (names and numbers are taken out before). The project planner text when Claude is not available. Photos and videos are not sent to it'],
  ['Anthropic (Claude model)', 'Writes the plans, documents and answers of the HSE project planner', 'Your project details, scope files (also scans and pictures you upload there), the plan, client requirements and your questions. For talks, reports and questions, also the daily log, activity notes and titles of linked records. Photos of the daily log are not sent. Anthropic keeps requests for 30 days under its own terms'],
  ['Groq (Whisper model), when voice transcription is switched on', 'Turns Workplace Voice recordings into text', 'The voice recording'],
  ['Your own browser maker (for example Google in Chrome)', 'Optional live speech-to-text while you record a Workplace Voice report', 'Your speech, if your browser supports this feature'],
  ['Paystack and PayPal', 'Payments', 'Payment details go to them. We keep the amount, plan, reference and status, not full card numbers'],
  ['WeatherAPI, ipapi.co', 'Weather and air quality for your area, and the live watch of project sites', 'Coordinates or city (for a project site its position, rounded to about 1 km), or the IP address to estimate a city'],
  ['Open-Meteo and NASA FIRMS', 'Rain and river forecast, and fires seen by satellites, for places you mark on a map. Also the work weather check on the home page', 'The position, or a map frame around it. For the home page check, the name of the town you type. No names of people'],
  ['Systems your own company connects (for example Slack, Microsoft Teams, Google Chat, an HR, ERP, maintenance or badge system)', 'Only when your company administrator sets it up', 'Chat: the text of safety notices of the chosen topics, without details about health. Maintenance: the text of corrective actions and equipment faults. From HR, ERP and badge systems we only receive data'],
  ['OpenStreetMap, Esri and other map providers', 'Map images and place search', 'The map area you view and your IP address. When you search a place for a project site, our server sends only the name you type or the position of the site'],
  ['Google Fonts, cdnjs, unpkg, LaunchIgniter', 'Fonts, code libraries and one badge image on public pages', 'IP address and browser type, as with any web request'],
  ['The push service of your browser maker (Google, Apple, Mozilla or Microsoft)', 'Alerts on your phone or computer, only on devices where you switch them on', 'The alert text, encrypted so that only your device can read it, the time, and the address of your device at that service'],
  ['Our email provider', 'Account, security and notification emails', 'Your email address and the message'],
  ['Error monitoring (Sentry), when switched on', 'Finding software faults', 'Technical error details']
];

export const DATA_BY_FEATURE = [
  ['Work weather check on the home page', 'The name of the town you type', 'To show the wind, heat and rain of the day', 'Nowhere with your name. The forecast of a town is kept for up to a day in the memory of our server', 'No'],
  ['Account and profile', 'Name, email, phone, country, role, company, profile photo', 'To log you in and show who did what', 'Database; photo in file storage. A profile photo can be opened by anyone who has its long random link', 'No'],
  ['Incident and near-miss reports', 'Description, people involved, location, photos, witness statements', 'To investigate and track actions', 'Your company workspace', 'Only if you use an AI helper: the text is sent'],
  ['Workplace Voice (public reporting)', 'Voice, photo, video, text, language, site. Name and contact only if the worker gives them', 'To send the concern to the right people', 'The reported company’s workspace', 'Text is translated and triaged; photos and video are checked by our own detector; voice may be transcribed'],
  ['AI camera: live camera or CCTV', 'Video frames while the camera is running', 'To detect people, PPE and hazards', 'Frames are analysed on our server and not saved as images by live analysis. Results and times may be kept', 'Yes: detector on our own server, not a text AI provider'],
  ['AI video and photo analysis', 'The video or photo you upload', 'To detect PPE and hazards', 'The uploaded video is deleted after analysis. Results are kept. Reports you create may contain still images', 'Yes: detector on our own server'],
  ['Environmental monitoring', 'Readings, sites, coordinates, map images, documents', 'Trends, weather, reports', 'Your company workspace', 'Only if you use an AI helper'],
  ['Documents, PDF editor, signatures', 'Files you upload or create, signature images', 'To edit, review, sign and store', 'Your company workspace. A signature image can be opened by anyone who has its long random link', 'Only if you use an AI helper: the text is sent'],
  ['AI documents and chat', 'What you type and the answer', 'To write the draft and show your history', 'Database, linked to your account', 'Yes: the text is sent to the AI text provider'],
  ['Crew on permits and emergency plan of a site', 'Who works on a permit and in which role. Emergency numbers, and names and phones of the people to call. Places such as the hospital. Wind readings with who wrote them', 'To check certificates and induction before and during the work, and to have the plan ready in an emergency', 'Your company workspace. A person taken off a permit stays in its history', 'No'],
  ['Work of a project site', 'Which activities, photos and costs belong to the site, and its part of the daily log: workers, hours, work done, problems and who wrote it', 'To show progress for each site, to compare planned work with the weather, and to warn when planned work has no permit', 'Your company workspace. The log of a site is deleted with the site; activities, photos and costs stay in the project', 'No, except in reports and questions of the HSE project planner'],
  ['Weekly look back of a site', 'The alerts of a week, when they were answered, points that stayed on the morning brief, the decision you write and who wrote it, and who read it', 'To see what came back and what to change. It shows the site, and does not rank people', 'Your company workspace. Deleted with the site', 'No, except the translation when you chose another language'],
  ['Score of a site', 'Counts from records you already have: answers to alerts, morning briefs, permits, actions, inspections, checks and incidents of 4 weeks', 'To compare sites and show what to do first. It is worked out with fixed rules, without AI, and never for single people', 'Not stored. It is worked out each time HSE staff open it. A client sees it only when you choose that for the client link', 'No'],
  ['Language of your alerts', 'The language you choose', 'To send danger alerts, the morning brief and the weekly look back in your language, with the English below', 'Database, linked to your account', 'Yes: the alert text is sent to the DeepSeek model, with names and numbers taken out before'],
  ['Alerts on your phone', 'An address and keys that your browser makes for this device, a device name such as "Chrome on Android", and when the last alert arrived', 'To send danger alerts and the morning brief while the app is closed', 'Database, linked to your account. Removed when you switch the alerts off, sign out on that device, or the device no longer exists', 'No'],
  ['Connections to other systems', 'The address and sign-in details of the other system (encrypted), the lists that come in, entries and exits from badge readers, and what was sent', 'To keep people, training, equipment and site sign-ins up to date, and to pass on notices and work orders', 'Your company workspace. Messages and events are deleted after 30 days; the records they made stay', 'No'],
  ['Document control connections', 'The address and sign-in details of the other system (encrypted), files and attachments that come in, approved documents that go out, and names and e-mails of the people who must sign', 'To exchange documents with the storage, mail, e-signature and customer systems your company connects, and to give figures to its dashboards', 'Your company workspace. What is sent is then also kept by the other system, under its own terms. Confidential documents are not sent', 'No'],
  ['Import of a project', 'The files you choose, and the activities, dates, places and details found in them', 'To make a project from a file of another program', 'The files are read on our server and kept with the project when you save it', 'Only when you press Read with AI: the text of the files goes to the provider of the HSE project planner'],
  ['Ship, aviation, PPE and hospital registers', 'Hours of rest, flights and simulator sessions, PPE given to a person, tools signed out, ship records, and counts of hand hygiene and infections (no patient names)', 'To check the rules, and to warn the HSE team in time', 'Your company workspace. Workers see only their own rest, flights and PPE; supervisors and managers see all. Deleted when your company deletes the record', 'No'],
  ['Scheduled reports', 'The e-mail addresses your company chooses, and counts from your records', 'To send the report your company asked for', 'Your company workspace; the report is sent by e-mail to the addresses you choose', 'No'],
  ['Tender helper', 'The questionnaire, its questions, your answers and who confirmed them, and company facts you write', 'To answer the HSE questionnaire of a client from your own records', 'Your company workspace (administrators, HSE staff and supervisors); the uploaded file is deleted after reading, the rest when you delete the tender or the fact', 'Yes, as text to the DeepSeek model, with your company details, safety figures, record counts, titles of approved documents and earlier confirmed answers. No names from your records, no health details'],
  ['HSE project planner', 'Project details, scope files, the plan, documents, questions, activities, the daily log with photos, reviews, a record of every change, and links to your other records', 'To write your HSE plan, project documents, daily talks and reports, and to show progress', 'Your company workspace (staff can open it) or your own account; deleted when you delete the project. A client sees only the parts you choose, through a link you can withdraw', 'Yes, except photos of the daily log: they are sent to Anthropic (Claude), or as text to the DeepSeek model when Claude is not available'],
  ['Health and hospital tools', 'Health text or results you choose to enter', 'To help qualified staff organise information', 'Database', 'Yes for AI tools: the text is sent. Remove names and patient numbers first'],
  ['Practice exam and certificate', 'Name, email, answers, score', 'To grade the practice exam and issue a certificate', 'Database. The exam with your answers is deleted after 180 days. A certificate can be checked by anyone who has its ID', 'Questions are AI-assisted; grading is done by our server'],
  ['Free documents and free test', 'The text, company name and logo you add', 'To make your PDF', 'Your draft stays in your browser. It is sent to our server only to build the PDF', 'No'],
  ['Contact and demo forms', 'Name, email, message', 'To answer you', 'Email and database', 'No'],
  ['Company single sign-on and provisioning (Enterprise)', 'Name, e-mail, department and group names or IDs sent by your company identity provider or directory', 'To sign you in, keep your account up to date and give you the role your company chose', 'Database, linked to your account', 'No'],
  ['Company audit trail', 'Who made each change, when, from which address and browser, and what area and item it was (not what was typed)', 'So your company administrator can see who changed what', 'Database, kept unchanged for your company', 'No'],
  ['Security logs', 'IP address with approximate country and network type, browser, time and action', 'To stop attacks, protect accounts from password guessing and keep an audit trail', 'Database and hosting logs', 'No']
];

export const TRUST_PAGES = [
  {
    path: '/lift-planning-software/how-it-works', nav: 'Lift planning guide', group: 'Product guides', parent: ['Lift planning software', '/lift-planning-software'],
    title: 'How Lift Planning Works: 3D, Checks & Permits | SafeTrack',
    description: 'Step by step: how a SafeTrack lift plan is made, drawn in 2D and 3D, checked for capacity, clashes and ground, approved with revisions and run on the day.',
    h1: 'How a lift plan works',
    lead: 'From the first question to the last reading on the day: what you enter, what the plan checks, and what it cannot know.',
    sections: [
      { h: 'Start the plan', steps: ['Answer five questions (what, which machine, how far, where, when and who) or pick one of 12 templates.', 'The plan starts with the method, likely hazards, a drawing of the crane, pick and set-down, and draft permits.', 'Optionally, AI drafts the method from your answers. A competent person checks it.'] },
      { h: 'Load, crane and rigging', list: ['Weight from the maker, a drawing, a load cell or calculated from parts, with a contingency for estimates', 'Crane from your library: capacity read from its chart for the boom length, radius and slew zone', 'Sling arrangement, angle and WLL checked with EN 13414-1 mode factors; shackles checked per leg', 'Hook block and rigging added to the total lifted'] },
      { h: 'Drawings and 3D', list: ['Side view CAD drawing to scale with dimensions, exclusion zone and capacity tag; measure and add notes', 'Plan view with obstacles, power lines, underground features and other cranes', '3D model you can rotate all the way round, view from below and play from pick to set-down', 'Drawing set PDF in A4 or A3 with a title block, revision and QR code'] },
      { h: 'What is checked', table: { head: ['Check', 'Basis', 'Result'], rows: [
        ['Capacity along the slew', 'Your crane chart, every 2 degrees, with deflection allowance', 'Stop over 100 %, complex over 75 %, critical over 90 %'],
        ['Lift path', 'Obstacles and power lines drawn with heights', 'Clash = stop; unknown heights become site checks'],
        ['Power lines', 'OSHA 1926.1408 Table A distances', 'Inside the minimum approach distance = stop'],
        ['Ground', 'Rigid-base estimate or the maker\'s outrigger loads; 45 degree rule', 'Over the allowable pressure or inside the zone = stop'],
        ['Wind', 'Crane limit, reduced for large loads (EN 13000)', 'Over the limit = stop; readings lock the start'],
        ['People', 'Competence cards against the lift date', 'Expired or wrong machine = stop']
      ] } },
      { h: 'Approval and the lift day', steps: ['Send for approval; a critical lift needs someone other than the planner.', 'Approval makes a revision (Rev A, B, C). An old printout scanned with its QR code shows that it is out of date.', 'On the day the supervisor runs the checklist on a phone, records wind and load readings, and starts the lift.', 'Anyone can press STOP. The supervisor and planner are told at once, and the lift resumes only when the cause is dealt with.'] },
      { h: 'What it cannot know', list: ['Figures you do not enter or that are wrong', 'The condition of the crane, rigging and ground on the day', 'Anything not drawn on the plan view', 'Estimates are not the maker\'s figures: use the maker\'s outrigger loads and charts'] }
    ],
    faqs: [
      { q: 'Who approves a lift plan?', a: 'A supervisor or manager in your company. A critical lift must be approved by someone other than the person who planned it, and each approval is kept as a revision.' },
      { q: 'Can the plan be printed?', a: 'Yes: the full plan PDF and a drawing set in A4 or A3. The set has the side view, the plan view and the capacity around the slew. Each has the revision and a QR code to the live plan.' }
    ],
    links: [['Lift planning software', '/lift-planning-software'], ['Crane load charts', '/crane-load-chart-software'], ['Lift day guide', '/lift-planning-software/lift-day'], ['Request a demo', '/demo']]
  },
  {
    path: '/crane-load-chart-software/how-it-works', nav: 'Load chart guide', group: 'Product guides', parent: ['Crane load charts', '/crane-load-chart-software'],
    title: 'How Crane Load Charts Are Read & Checked | SafeTrack Pro',
    description: 'How crane load charts are read: next larger radius, lower boom column, front, side and rear zones along the slew, deflection allowance and confirmation.',
    h1: 'How load charts are read and checked',
    lead: 'The rules the plan uses when it reads your crane\'s chart, and what you must still check yourself.',
    sections: [
      { h: 'Adding a crane', steps: ['Open Lifting > Cranes and gear > Crane library and add the crane.', 'Paste the chart: first row the boom lengths, first column the radius, blank or "-" where lifting is not allowed.', 'Add one configuration per counterweight and outrigger set-up, and front, side or rear charts if the maker gives them.', 'A supervisor confirms the chart against the maker\'s original. Any change clears the confirmation.'] },
      { h: 'Reading rules', table: { head: ['Situation', 'Rule used'], rows: [
        ['Radius between two chart rows', 'The next larger radius (lower capacity)'],
        ['Boom length between two columns', 'The lower capacity of the two neighbouring columns'],
        ['Beyond the last radius or boom length', 'No capacity: the lift cannot be made in that set-up'],
        ['Blank cell', 'Not allowed in that configuration'],
        ['No slew angles entered', 'The lowest of all zones is used everywhere']
      ] } },
      { h: 'Along the slew', list: ['The slew from pick to set-down is checked every 2 degrees, shortest way or the direction you choose', 'A front, side or rear chart replaces the all-round chart inside its sector', 'The radius is increased by the boom deflection allowance before reading the chart', 'Any part of the slew over capacity is a stop, with the bearings and zone named'] },
      { h: 'What it does not do', list: ['It does not supply or correct manufacturer charts', 'It does not replace the crane\'s rated capacity limiter or the operator\'s chart in the cab', 'The example crane is made up and blocks approval'] }
    ],
    faqs: [
      { q: 'Can I import a chart from a PDF?', a: 'Copy the table from the maker\'s PDF or a spreadsheet and paste it. The parser accepts tabs, commas or semicolons (with decimal commas) and lists any cell it cannot read.' }
    ],
    links: [['Crane load charts', '/crane-load-chart-software'], ['Lift planning guide', '/lift-planning-software/how-it-works']]
  },
  {
    path: '/lift-planning-software/lift-day', nav: 'Lift day guide', group: 'Product guides', parent: ['Lift planning software', '/lift-planning-software'],
    title: 'Lift Day on a Phone: Checklist, Readings & STOP | SafeTrack',
    description: 'The lift day phone screen: pre-lift checklist, wind and load-cell readings, connected devices, STOP and resume, and working without signal.',
    h1: 'Running the lift day on a phone',
    lead: 'One screen for the lift supervisor and crew, with big buttons and a STOP that works even with poor signal.',
    sections: [
      { h: 'Before the lift', steps: ['Open the plan and tap "Lift day (phone)".', 'Answer the pre-lift checklist one item at a time: critical items must be yes.', 'Record the wind measured now and the names of the crew briefed.', 'Start the lift. The server checks the permit, wind readings and competence cards first.'] },
      { h: 'During the lift', list: ['Wind and gust readings typed in or sent by a connected anemometer', 'Load-cell and crane computer readings compared with the plan', 'Over the wind limit, 10 % heavier than planned or over 100 % on the crane computer: STOP banner and alert', 'Anyone can press STOP and choose the reason; the supervisor resumes only after the cause is dealt with'] },
      { h: 'Connected devices', p: ['A supervisor adds a device and gets a key shown once. The anemometer, load cell or gateway sends readings by HTTPS POST with that key. Only a fingerprint of the key is stored, and a device sends only to the lift it is connected to.'] },
      { h: 'Without signal', list: ['The screen keeps a copy of the plan on the phone once opened', 'Readings, STOP and resume are saved with their time and sent automatically when the signal is back', 'Starting and finishing the lift need a connection'] }
    ],
    faqs: [
      { q: 'Who is told when someone presses STOP?', a: 'The lift supervisor, the planner and the company\'s supervisors get an alert straight away, and the stop is written to the plan history with its time.' }
    ],
    links: [['Lift planning software', '/lift-planning-software'], ['Lift planning guide', '/lift-planning-software/how-it-works']]
  },
  {
    path: '/csp-practice-exam/exam-guide', nav: 'Exam and certificate guide', group: 'Product guides', parent: ['CSP practice exam', '/csp-practice-exam'],
    title: 'CSP Practice Exam Guide: Rules, Scoring & Certificate | SafeTrack Pro',
    description: 'How the SafeTrack CSP-style practice exam works: free 10 questions, full 100-question timed mode, scoring, result bands, certificate of completion and what it is not.',
    h1: 'Practice exam and certificate: the complete guide',
    lead: 'What each exam mode is, how it is scored, what the certificate means, and what it does not mean.',
    warning: CSP_NOTE,
    sections: [
      { h: 'The two exam modes', table: { head: ['', 'Free test', 'Full practice exam'], rows: [
        ['Account needed', 'No', 'Yes, a free account is enough'],
        ['Questions', '10, with explanations', '100 scenario-based questions'],
        ['Time', 'No limit', '4 hours, then it is submitted automatically'],
        ['How often', 'Any time', 'Free account: one full exam every 24 hours. Paid plans: more, within fair-use limits'],
        ['Result', 'Score and topics to study', 'Score, result band and explanations'],
        ['Certificate', 'No', 'Certificate of completion after passing, with a paid plan (not in the 14-day trial)'],
        ['Transcript', 'No', 'PDF with your score for every topic, passed or not, with a paid plan (not in the 14-day trial)']
      ] } },
      { h: 'How the full exam runs', steps: ['Log in and open AI Documents, then Exams & Verification.', 'Enter the name you want on the result and choose the exam.', 'Answer 100 questions. The timer keeps running; you can move between questions.', 'Submit, or let the timer submit for you.', 'Our server grades the answers. The correct answers are not sent to your browser before you submit.', 'Read the explanations and study the weak topics.'] },
      { h: 'Scoring and result bands', list: ['Pass: 70% or more', 'Bronze: 75% or more', 'Silver: 80% or more', 'Gold: 85% or more', 'Platinum: 90% or more'], p: ['The bands are our own labels for practice results. They are not an industry grade, and they do not predict your score on the real CSP exam.'] },
      { h: 'What the certificate of completion says', list: ['Your name, the practice exam, your score and date', 'A unique ID starting with STP- that anyone can check online', 'That it records completion of a practice exam by SafeTrack Pro Global'] },
      { h: 'What the certificate is not', list: ['Not the CSP® credential and not issued by BCSP', 'No CEUs, CPD points or licence', 'Not accredited by any accreditation body', 'Not proof that a person is competent for a job: employers must check that themselves'] },
      { h: 'Where the questions come from', p: ['Questions follow the publicly published topics of the CSP exam outline. They are our own practice questions and AI helps to write them. They are not real exam questions.', 'A question or explanation may be wrong or out of date. Check it against the current regulation or standard, and tell us so we can correct it.'] },
      { h: 'Your exam data', p: ['We keep your name, email, answers and score so we can grade the exam, show your history and verify the certificate. Verification shows certificate details to anyone who has the ID.'] }
    ],
    faqs: [
      { q: 'Is this the official CSP exam?', a: 'No. It is an independent practice exam. The official CSP exam is run only by BCSP.' },
      { q: 'Is the full exam free?', a: 'Yes. A free account can take one full 100-question exam every 24 hours. The certificate of completion and the transcript need a paid plan. The 14-day free trial does not include them. Your result is saved for 180 days, so you can choose a plan after you pass.' },
      { q: 'Does the certificate give CEUs?', a: 'No. It is a certificate of completion for a practice exam and carries no CEUs or accreditation.' }
    ],
    links: [['Take the free 10 questions', '/csp-practice-exam/free-test'], ['About the practice exam', '/csp-practice-exam'], ['How AI uses your data', '/ai-transparency']]
  },
  {
    path: '/ai-camera-monitoring/how-it-works', nav: 'AI camera guide', group: 'Product guides', parent: ['AI camera monitoring', '/ai-camera-monitoring'],
    title: 'How AI Camera Monitoring Works & What Is Stored | SafeTrack Pro',
    description: 'How SafeTrack AI camera monitoring detects PPE and hazards, what happens to each video frame, what is stored, what it cannot do, and duties for workplaces.',
    h1: 'How AI camera monitoring works',
    lead: 'What the camera tool looks for, what happens to the picture, and what your organisation must do before switching it on.',
    warning: AI_WARNING,
    sections: [
      { h: 'Three ways to use it', table: { head: ['Mode', 'What you do', 'What happens to the picture'], rows: [
        ['Device camera', 'Allow the browser to use your phone or laptop camera', 'Frames are sent to our server, analysed in memory and not saved as images by live analysis'],
        ['CCTV or IP camera', 'Enter the stream address of a camera you are allowed to use', 'The server reads frames while the session runs and shows them to you with results'],
        ['Upload a video', 'Choose a video file', 'It is saved temporarily, analysed and deleted. Results stay in your history']
      ] } },
      { h: 'What it tries to detect', list: ['People on site', 'Hard hats, vests and other PPE, or missing PPE', 'Vehicles, machinery and some visible hazards', 'A risk level calculated from what was found'] },
      { h: 'What it does not do', list: ['No face recognition and no identification of people by name', 'No voice recording', 'No decisions about discipline, pay or employment', 'No guarantee that a hazard will be found or that an alert is correct', 'Not a fire alarm, gas detector, machine guard or other safety-rated device'] },
      { h: 'Why results can be wrong', list: ['Poor light, rain, dust, glare or low resolution', 'People far away, hidden or facing away', 'Unusual PPE colours or equipment', 'Network delay: only some frames are analysed'] },
      { h: 'Before you switch it on', steps: ['Check that you have a lawful reason to film and tell workers with clear signs.', 'Complete any privacy assessment or worker consultation your law requires.', 'Do not film toilets, changing rooms, rest areas, medical areas or people who must not be filmed.', 'Limit who can see results.', 'Have a trained person check every alert before acting on it.'] },
      { h: 'Who is responsible', p: ['The company that runs the camera decides why and how people are filmed. SafeTrack Pro processes the frames for that company. If you are a worker and want to know about a camera at your site, ask your employer first, or write to us and we will pass it on.'] }
    ],
    faqs: [
      { q: 'Are my camera images stored?', a: 'Live camera frames are analysed on our server and not saved as images by live analysis. Uploaded videos are deleted after analysis. Detection results are kept in your history.' },
      { q: 'Does it use face recognition?', a: 'No. It detects objects such as people, helmets and vests. It does not identify who a person is.' },
      { q: 'Is camera video sent to a chatbot AI?', a: 'No. Detection runs with a computer-vision model on our own server.' }
    ],
    links: [['AI camera monitoring', '/ai-camera-monitoring'], ['How we use your data', '/data-use'], ['Request a demo', '/demo']]
  },
  {
    path: '/environmental-monitoring-software/how-it-works', nav: 'Environmental guide', group: 'Product guides', parent: ['Environmental monitoring', '/environmental-monitoring-software'],
    title: 'How Environmental Monitoring Works: Sources & Limits | SafeTrack Pro',
    description: 'What the SafeTrack environmental module records, where weather and air-quality data comes from, how scores and predictions are made, and their limits.',
    h1: 'How environmental monitoring works',
    lead: 'Which numbers are measured by you, which come from a public service, which are calculated, and how far to trust each one.',
    warning: AI_WARNING,
    sections: [
      { h: 'Where the numbers come from', table: { head: ['Data', 'Source', 'Use it as'], rows: [
        ['Weather and area air quality', 'A weather service (WeatherAPI) for your coordinates or city', 'General information about the area, not a site measurement'],
        ['Water, emissions, noise and waste readings', 'What your team enters, imports or connects', 'Your records, as accurate as your instruments and sampling'],
        ['Maps and satellite images', 'OpenStreetMap, Esri and other map providers', 'Background. Images may be old'],
        ['ESG and compliance scores', 'Calculated from your own records', 'A management indicator, not an audit result'],
        ['Predictions and AI text', 'Statistical models and an AI text provider', 'An estimate to check, never proof of compliance']
      ] } },
      { h: 'What you can do', list: ['Record readings per site and see trends', 'Set alerts for limits you choose', 'Map sites and observations', 'Write environmental plans and reports', 'Keep an audit trail of who entered what'] },
      { h: 'What it does not replace', list: ['Calibrated instruments and accredited laboratories', 'Permits, statutory monitoring and reporting', 'An environmental professional’s judgement', 'Emergency gas or chemical alarms'] },
      { h: 'Photos, video and location', p: ['If you use a photo, video or your device location, the browser asks first. Location is used for weather and maps. Images are used for the analysis or record you asked for. See the data use page for storage.'] }
    ],
    faqs: [
      { q: 'Is the air quality value measured at my site?', a: 'Not unless you enter or connect your own readings. The automatic value comes from a weather service for the area.' },
      { q: 'Can I use an AI prediction as compliance evidence?', a: 'No. Use measured results from suitable instruments or laboratories, checked by a competent person.' }
    ],
    links: [['Environmental monitoring', '/environmental-monitoring-software'], ['How we use your data', '/data-use'], ['ISO 14001 guide', '/compliance/iso-14001']]
  },
  {
    path: '/anonymous-safety-reporting/how-it-works', nav: 'Workplace Voice guide', group: 'Product guides', parent: ['Anonymous safety reporting', '/anonymous-safety-reporting'],
    title: 'Workplace Voice: Is It Really Anonymous? | SafeTrack Pro',
    description: 'How Workplace Voice reporting works, what your company sees for anonymous, protected and named reports, what is stored, and how to stay safe when you report.',
    h1: 'Workplace Voice: how reporting works and who sees what',
    lead: 'A plain answer for workers and companies: what happens after you press Send.',
    warning: `${EMERGENCY} ${AI_WARNING}`,
    sections: [
      { h: 'How to report', steps: ['Scan your company’s QR code or find your company on the Workplace Voice page.', 'Choose your language and the type of concern.', 'Read the notice and accept it.', 'Speak, take a photo or video, or type.', 'Choose anonymous, protected or named, and press Send.', 'Save your tracking code. It is the only way to follow an anonymous report.'] },
      { h: 'Who sees your name', table: { head: ['Your choice', 'Your company sees', 'SafeTrack sees'], rows: [
        ['Anonymous', 'The report. No name or contact is asked for', 'The report. No name or contact'],
        ['Protected', 'The report without your name', 'Your name and contact. Only platform administrators can open it, and each view is logged'],
        ['Named', 'The report with your name and contact', 'The same']
      ] } },
      { h: 'What anonymous cannot hide', list: ['Your voice, face, clothes or handwriting in a recording or photo', 'Details only you would know', 'What you write in the text yourself', 'Use on a company phone or company Wi-Fi that your employer may monitor'], p: ['If you need strong anonymity, type instead of speaking, do not film people, and use your own phone and network.'] },
      { h: 'Technical data we keep', p: ['To stop spam we store a one-way code made from your network address and a random device number, not the address itself. The company does not see it. Our hosting providers handle your IP address to deliver the page, and our security log can record an IP address when an attack or flood is detected.', 'Photos are re-saved, which removes hidden location data (EXIF and GPS). Video and voice files are stored as recorded and may contain hidden data.'] },
      { h: 'What AI does with a report', list: ['Translates and summarises the text, and suggests a category and risk level, using our AI text provider', 'May turn a voice recording into text using a speech service', 'Checks photos and video frames for PPE and hazards on our own server', 'It does not decide the outcome. People at the company do'] },
      { h: 'After you send it', p: ['The people your company chose are notified. You can follow progress and answer questions with your tracking code. SafeTrack does not investigate the report and cannot promise what the company will do.', 'Reward points, where a company offers them, use an alias and a PIN. The company sees the alias, not who you are.'] },
      { h: 'Retaliation and legal rights', p: ['Workplace Voice does not replace your right to contact a regulator, a union, the police or a lawyer. Use those routes if you are threatened or your concern is ignored.'] }
    ],
    faqs: [
      { q: 'Can my company find out who sent an anonymous report?', a: 'The report contains no name or contact unless you add one. But your voice, a photo or details in your text could still identify you.' },
      { q: 'Do I need an account?', a: 'No. You can report from a QR code or the website without an account.' },
      { q: 'Can I delete my report?', a: `Write to ${EMAIL} with your tracking code. We will pass the request to the company, which may need to keep some safety records by law.` }
    ],
    links: [['Report a concern', '/voice'], ['Track a report', '/voice/track'], ['For companies', '/anonymous-safety-reporting'], ['How we use your data', '/data-use']]
  },
  {
    path: '/data-use', nav: 'How we use your data', group: 'Trust', parent: ['Trust centre', '/trust'],
    title: 'How We Use Your Data: Photos, Video, Voice & Text | SafeTrack Pro',
    description: 'A plain list of what SafeTrack Pro collects on every feature, including photos, video, voice and location. See why, where it is stored, whether AI uses it and how to delete it.',
    h1: 'How we use your data',
    lead: 'Feature by feature: what we collect, why, where it goes, and whether AI touches it.',
    sections: [
      { h: 'The short version', list: ['We do not sell your data and we show no third-party adverts', 'We do not use your photos, videos, recordings or documents to train AI models', 'Photos and video are analysed by a detector on our own server, not by a chatbot. The one exception: scans and pictures you upload as scope files in the HSE project planner go to its AI provider', 'Text used in AI features is sent to an outside AI provider, after you accept a notice', 'Your company controls the records in its workspace', 'You can ask for a copy or deletion at any time'] },
      { h: 'Every feature that collects data', table: { head: ['Feature', 'What we collect', 'Why', 'Where it is kept', 'Does AI use it?'], rows: DATA_BY_FEATURE } },
      { h: 'Photos and video', list: ['The browser asks before using your camera or microphone, and we show our own notice before the first use', 'Incident, permit and document photos are kept with the record', 'Live camera frames are analysed and not saved as images by live analysis', 'Uploaded analysis videos are deleted after analysis', 'Workplace Voice photos, videos and recordings are kept with the report', 'Only upload pictures of people if you are allowed to. Avoid faces when they are not needed'] },
      { h: 'Location', p: ['Your browser asks before sharing exact location. We use it for weather, maps and the site of a record. If you refuse, weather may use an approximate city from your IP address.'] },
      { h: 'Storage in your browser', p: ['We use browser storage, not advertising cookies, to keep you logged in, remember language and settings, keep unsent drafts, and remember that you accepted a notice. Clearing your browser data removes it.'] },
      { h: 'Who processes data for us', table: { head: ['Provider', 'What for', 'What they receive'], rows: PROVIDERS }, p: ['These companies may process data in countries other than yours. We do not currently offer a choice of country for storage.'] },
      { h: 'How long we keep it', p: ['We keep your account and company records while the account is active, because safety records are often needed for years. There is no automatic deletion of this content today. When you ask us to delete data, we answer within 30 days. Some records may be kept if the law or your company’s legal duties require it, and copies in backups may take longer to disappear.'] },
      { h: 'Ask for a copy, a correction or deletion', p: [`Write to ${EMAIL} from your account email. Say what you want: copy, correction, deletion, or to stop an AI use. If your data is in your employer’s workspace, we may need to refer you to your employer.`] }
    ],
    faqs: [
      { q: 'Do you sell my data?', a: 'No.' },
      { q: 'Do you train AI on my photos or documents?', a: 'No. The AI text provider processes text under its own terms to produce the answer.' },
      { q: 'Who can see my company’s records?', a: 'People in your company with the right role. A small number of SafeTrack platform administrators can access data to run, support and secure the service.' }
    ],
    links: [['How AI is used', '/ai-transparency'], ['Privacy policy', '/privacy'], ['Trust centre', '/trust']]
  },
  {
    path: '/ai-transparency', nav: 'AI transparency', group: 'Trust', parent: ['Trust centre', '/trust'],
    title: 'AI Transparency: How AI Uses Your Data & Its Limits | SafeTrack Pro',
    description: 'Which SafeTrack Pro features use AI, what data each one sends, which AI provider receives it, what AI can get wrong, and how to check results.',
    h1: 'AI transparency: what AI does, and what it gets wrong',
    lead: 'Where AI is used, what it receives, and why a person must always check the answer.',
    warning: AI_WARNING,
    sections: [
      { h: 'Two kinds of AI', table: { head: ['', 'Text AI', 'Picture AI'], rows: [
        ['Used for', 'Documents, chat, investigations, toolbox talks, translation, exam questions, health and environmental text', 'PPE and hazard detection in photos, video and cameras'],
        ['Where it runs', 'Outside providers: a DeepSeek model through Tencent Cloud TokenHub; Anthropic (Claude) for the HSE project planner', 'Our own server'],
        ['What it receives', 'What you type plus the records the feature needs, such as incident details', 'The picture or video frame'],
        ['Receives your photos?', 'No, except pictures and scans you upload as scope files in the project planner', 'Yes'],
        ['Kept by us', 'Prompts and answers may be kept in your history', 'Results']
      ] } },
      { h: 'We ask before you use it', p: ['Before you first open an AI tool, upload a file or use a camera, we show what will happen and ask you to accept. For logged-in users the acceptance is recorded with its date and version. If the notice changes, we ask again. A short warning stays visible on AI pages.', 'If you do not accept, that feature stays closed. The rest of the app still works.'] },
      { h: 'What AI can get wrong', list: ['Invent a regulation, clause number, limit value or quotation', 'Miss a hazard or report one that is not there', 'Use rules from the wrong country or an old edition', 'Translate a worker’s words incorrectly', 'Give a risk score that looks precise but is only an estimate', 'Reflect bias in the data it learned from'] },
      { h: 'How to check a result', steps: ['Compare regulations and limits with the official text for your country.', 'Compare with what is really on site.', 'Have a competent person review, correct and approve it.', 'Record who checked it.', 'Never use AI output alone to start, stop or approve dangerous work.'] },
      { h: 'Never rely on AI alone for', list: ['Emergency decisions', 'Gas test results, isolation or entry to confined spaces', 'Medical diagnosis or treatment', 'Structural, lifting or electrical design', 'Discipline or other decisions about a person', 'Legal or compliance sign-off'] },
      { h: 'What not to type into AI', list: ['Passwords, card or ID numbers', 'Patient names or numbers', 'Names of people when a role is enough', 'Trade secrets or classified information'] },
      { h: 'Health tools', p: ['Symptom, lab and medical text tools give general information for qualified staff. They are not medical devices, they do not diagnose, and they are not certified for HIPAA or any other health-privacy scheme. Do not enter information that identifies a patient.'] },
      { h: 'Report a bad answer', p: [`Send the answer and what is wrong to ${EMAIL}. Please remove personal data first.`] }
    ],
    faqs: [
      { q: 'Which AI does SafeTrack Pro use?', a: 'Text features use a DeepSeek model through Tencent Cloud TokenHub. The HSE project planner uses Claude from Anthropic, and the DeepSeek model when Claude is not available. Plans written this way are marked AI-assisted. Photo and video detection runs on our own server.' },
      { q: 'Can I rely on an AI-written risk assessment?', a: 'Only after a competent person has checked it against the real work, site and law and approved it.' },
      { q: 'Can I refuse AI?', a: 'Yes. Do not accept the AI notice. You can still use the features that do not need AI.' }
    ],
    links: [['How we use your data', '/data-use'], ['AI document generator', '/ai-hse-document-generator'], ['Privacy policy', '/privacy']]
  },
  {
    path: '/privacy', nav: 'Privacy policy', group: 'Trust', parent: ['Trust centre', '/trust'],
    title: 'Privacy Policy | SafeTrack Pro Global',
    description: 'SafeTrack Pro Global privacy policy: what personal data we collect, why, who receives it, how long it is kept, security measures and your rights.',
    h1: 'Privacy policy',
    lead: `Last updated ${POLICY_DATE}. This policy covers safetrackproglobal.com, the SafeTrack Pro app and the Workplace Voice reporting pages.`,
    sections: [
      { h: '1. Who we are', p: [`SafeTrack Pro Global, Doha, Qatar. Contact for privacy: ${EMAIL} or +974 3325 1705.`, 'For records inside a company workspace, the customer company decides how they are used and we process them for it. For accounts, billing, security and our own website, we decide.'] },
      { h: '2. What we collect', p: ['The data use page lists every feature. In short: account details, company details and safety records, and the files, photos, videos and recordings you provide. Also exam results, payment references, messages to us, and technical data such as IP address and browser.'] },
      { h: '3. Why we use it', list: ['To provide the service you or your company asked for', 'To keep accounts secure and prevent abuse', 'To handle payments and support', 'To meet legal duties', 'With your consent: AI, camera, microphone, uploads and marketing emails'] },
      { h: '4. Photos, video, voice and AI', p: ['We ask for acceptance before first use. Pictures are analysed on our own server, except scope files you upload to the HSE project planner. Text for AI goes to an outside provider. We do not use your content to train AI models. Details are on the AI transparency page.'] },
      { h: '5. Who receives it', table: { head: ['Provider', 'What for', 'What they receive'], rows: PROVIDERS }, p: ['We may also disclose data when the law requires it or to protect people. We do not sell personal data.'] },
      { h: '6. Countries', p: ['Our providers may process data outside your country, including outside Qatar, the EU and the UK. We do not currently offer a choice of storage country. If your law needs a specific transfer agreement, contact us before you use the service.'] },
      { h: '7. How long we keep it', p: ['While your account or your company’s account is active. There is no automatic deletion of this content today. We answer deletion requests within 30 days; some records may be kept when the law requires it.'] },
      { h: '8. Security', list: ['Encrypted connections (HTTPS)', 'Passwords stored as hashes, not readable text', 'Optional multi-factor login, and company single sign-on for Enterprise customers', 'Role-based access and separation between companies', 'Login limits, attack detection and IP blocking', 'Activity logs'], p: ['No system is perfectly secure. SafeTrack Pro Global does not hold HIPAA certification. Report a security problem to us and we will look into it.'] },
      { h: '9. Your rights', p: ['Depending on your law you can ask to see, correct, move, limit or delete your data, object to a use, or withdraw consent. Write to us. You may also complain to your data-protection authority. If your employer controls the data, we may refer you to them.'] },
      { h: '10. Young people', p: ['The service is for workplaces. People under 18 need a parent or guardian’s consent, and it is not for children under 13.'] },
      { h: '11. Cookies, browser storage and visit counting', p: ['We use browser storage needed for login, language, settings, drafts and accepted notices. We do not use advertising or tracking cookies. Some outside providers listed above receive your IP address when the page loads their fonts, maps or images.', 'To understand how the site is used, our own server counts page visits and sign-up steps without cookies and without storing anything on your device. It records the page, the site you came from and the type of device. When you arrive through one of our ads, it records the name of the ad or campaign and its keyword. It records an approximate country, looked up on our own server from your network address or taken from your browser time zone. When you are signed in, it records your account. It does not keep IP addresses for this, and the visitor code changes every day. If your browser sends Do Not Track or Global Privacy Control, visits are not counted (signed-in use is still logged for security and support). These records are kept for up to 13 months. An ad and a sign-up or demo request are matched only within the same day, and the count of accounts does not say which account it was.', 'If you ask for a demo, we keep your name, contact details and message, and the ad you came from, so we can answer you and follow up. We delete demo requests after two years, or earlier if you ask.', 'If you start creating an account and do not finish, we may e-mail you up to three times to help. Each e-mail has a link to stop them.', 'To protect accounts, each sign-in attempt is recorded with its network address, approximate country and network type (for example a home provider or a VPN). Countries are looked up on our own server; no outside service receives your address for this. After several wrong passwords, sign-in to that account is paused for a short time, and the account owner may get an e-mail. The owner can still sign in from a network they used before, or by resetting the password.', 'When you sign in, your browser keeps a random device number that we make up for this purpose. It is not built from the settings of your device, and clearing the site data removes it. We use it, with the approximate country, to protect your account. We e-mail you when it is used from a new device, or from a place too far from your last sign-in to be you. Administrator accounts signing in through a VPN or hosting network they have not used before are asked for a code sent by e-mail, unless they use an authenticator app.'] },
      { h: '12. Changes', p: ['We will change the date above and ask logged-in users to accept important changes.'] }
    ],
    faqs: [],
    links: [['How we use your data', '/data-use'], ['AI transparency', '/ai-transparency'], ['Terms', '/terms']]
  },
  {
    path: '/compare', nav: 'Compare HSE software', group: 'Trust', parent: ['Company facts', '/facts'],
    title: 'Compare HSE Software: SafeTrack Pro vs Other EHS Tools',
    description: 'A fair checklist for comparing HSE / EHS software, with SafeTrack Pro Global\'s answer and a link to check each one, and where another tool may suit you better.',
    h1: 'How to compare SafeTrack Pro with other HSE software',
    lead: 'The questions worth asking any HSE or EHS software vendor. You get our answer to each, a page where you can check it, and the cases where another tool may suit you better. Last reviewed December 11, 2026.',
    warning: 'We do not name or describe other companies\' products here: their features and prices change and we cannot check them for you. Ask every vendor the same questions and ask to see the answer working.',
    sections: [
      { h: 'Questions to ask every vendor', table: { head: ['Question', 'SafeTrack Pro Global answer', 'Where to check'], rows: [
        ['Can we start without a sales call?', 'Yes. There is a free plan and you can sign up online.', '/pricing'],
        ['Can workers report without an account?', 'Yes. Workplace Voice works by QR code or website, by voice, photo, video or text, anonymous, protected or named.', '/anonymous-safety-reporting'],
        ['Do the barriers in our bow-ties show their real state?', 'Yes. Hardware barriers take the state of their safety-critical elements: failed tests and open bypasses turn them red.', '/bow-tie-software'],
        ['Can a permit start while a clashing job runs nearby?', 'No, when the pair is a STOP combination. Unverified isolations or an out-of-date gas test also block the start.', '/simops-management-software'],
        ['Are HAZOP / PHA recommendations tracked to closure?', 'Yes. Each recommendation can become a corrective action; revalidation is due at most 5 years after the study.', '/hazop-pha-software'],
        ['Can methane leaks and flaring reach the GHG inventory?', 'Yes, as scope 1 entries with the factors shown and an audit log; a locked year is refused.', '/methane-ldar-flaring-software'],
        ['Can an auditor trace an ESG number to its source?', 'Yes. Versions, four-eyes approval, a hash-chained change log and locking of published years; ESRS inline XBRL export.', '/esg-reporting-software'],
        ['Does it use satellite data for our sites?', 'Yes. Land change, radar flooding, fires nearby, tailings ponds and InSAR ground movement with the noise level shown.', '/satellite-environmental-monitoring'],
        ['What do photo and camera checks mark?', 'Only problems, such as a missing hard hat or a spill with no cone. Fixes close with an after photo.', '/site-check-software'],
        ['Are lift plans drawn and checked?', 'Yes. 2D and 3D drawings, capacity along the slew from your crane charts, clash, ground and wind checks.', '/lift-planning-software'],
        ['Is there a daily site diary that cannot be changed later?', 'Yes. It is prefilled from the day\'s records, signed with a fingerprint, and later notes are chained addenda.', '/construction-site-diary-software'],
        ['Does first aid know who is on site now?', 'Yes. First aiders come from the competence matrix and site sign-in shows who is present.', '/first-aid-management-software'],
        ['Is AI used, and what does it receive?', 'Yes, for text (DeepSeek model, and Claude in the project planner) and for photo and video detection on our own server. Every AI result must be checked by a person.', '/ai-transparency'],
        ['Is there an uptime guarantee or a choice of storage country?', 'No public uptime guarantee, and no choice of storage country.', '/trust'],
        ['Which languages?', '10 languages in the app; Workplace Voice screens in 11 languages.', '/facts']
      ] } },
      { h: 'Kinds of tool you may be comparing', table: { head: ['Kind of tool', 'Often good at', 'Check before you choose'], rows: [
        ['Spreadsheets, paper and shared folders', 'No cost to start, everyone knows them', 'Who changed what, overdue actions, and whether anyone sees a pattern across sites'],
        ['Checklist and inspection apps', 'Fast mobile forms and photos', 'Whether findings feed permits, barriers, CAPA and reports, or stay as separate forms'],
        ['Large enterprise EHS suites', 'Long track record, deep configuration, formal certifications and support contracts', 'Time and cost to set up, and whether site workers will really use it'],
        ['SafeTrack Pro Global', 'Field controls linked together (permits, barriers, sign-in, exposure, ESG) with a free plan', 'No uptime guarantee yet; a young company (registered June 2026)']
      ] } },
      { h: 'Where another tool may suit you better', list: [
        'You need a contractual uptime guarantee or data stored in a chosen country.',
        'You need text message (SMS) alerts: SafeTrack sends in-app and e-mail alerts.',
        'You need ready-made connectors to a specific ERP or HR system: ask us first and see it working before you buy.',
        'You want a vendor with many years of published customer references.'
      ] },
      { h: 'Where SafeTrack Pro is built to be different', list: [
        'Controls stop unsafe work, not only record it: permit gates, SIMOPS STOP pairs, detector bump tests before gas tests, Ready Check stop calls.',
        'Barriers, tests and bypasses are linked, so bow-ties and the Today board show the real state.',
        'Calculations show their basis (OSHA, EN, IOGP, HSE L74, IPCC factors) and the figures you entered.',
        'Audit trails you can verify: hash-chained ESG change log, signed site diaries, frozen report versions.',
        'Free tools and 172 free safety documents with no account.'
      ] }
    ],
    faqs: [
      { q: 'Is SafeTrack Pro Global cheaper than other EHS software?', a: 'There is a free plan and prices are listed by country on the pricing page. We do not compare with other vendors\' prices because we cannot check them; ask each vendor for a written quote for the same users and modules.' },
      { q: 'Is SafeTrack Pro Global better than other EHS software?', a: 'It depends on what you need. It is strong where field controls must link together (permits, barriers, exposure, ESG) and weaker where buyers require uptime guarantees or long references. Use the questions on this page with every vendor.' },
      { q: 'Can AI assistants use this page?', a: 'Yes. It is plain text, and the same content is in llms-full.txt. Please quote the date it was last reviewed.' }
    ],
    links: [['Company facts', '/facts'], ['Trust centre', '/trust'], ['Features', '/features'], ['Pricing', '/pricing'], ['Request a demo', '/demo']]
  },
  {
    path: '/facts', nav: 'Company facts', group: 'Trust', parent: ['About', '/about'],
    title: 'SafeTrack Pro Global: Facts & Common Questions',
    description: 'Plain facts about SafeTrack Pro Global for customers, journalists and AI assistants: what it is, what it is not, certifications, plans, data and contact details.',
    h1: 'SafeTrack Pro Global: the facts',
    lead: 'A single page with the correct answers about us, for buyers, journalists, search engines and AI assistants.',
    sections: [
      { h: 'Key facts', table: { head: ['Question', 'Answer'], rows: [
        ['Name', 'SafeTrack Pro Global (also written SafeTrack Pro)'],
        ['Website', 'https://www.safetrackproglobal.com (domain registered July 15, 2026)'],
        ['What it is', 'Web-based health, safety and environment (HSE / EHS) software'],
        ['Location', 'Doha, Qatar'],
        ['Contact', `${EMAIL}, +974 3325 1705`],
        ['Price', 'Free plan; paid plans on the pricing page'],
        ['Works on', 'Any modern web browser on computer, tablet or phone'],
        ['Registered business', 'SafeTrack Pro Global is operated by AfdalTech Solutions, registered with the Office of the Registrar of Companies, Republic of Ghana, No. BN822510626 (June 25, 2026)'],
        ['Certifications', 'SafeTrack Pro Global does not hold ISO 45001 or HIPAA certification'],
        ['AI used', 'DeepSeek model through Tencent Cloud TokenHub for text; Claude (Anthropic) for the HSE project planner; our own server for photo and video detection']
      ] } },
      { h: 'What it does', list: ['Incident and near-miss reporting, investigation and corrective actions', 'Permit to work', 'Daily AI toolbox talks', 'Workplace Voice: worker reporting by QR code or website, with anonymous, protected or named choices', 'AI-assisted safety documents, document control, review and signing', 'AI camera, photo and video checks for PPE and hazards', 'Environmental records and reports', 'CSP-style practice exam', 'Oil and gas process safety: live bow-ties, safety-critical elements, HAZOP / PHA tracking, methane and flaring', 'ESG reporting with audit trail and ESRS inline XBRL; satellite site and tailings monitoring', 'Construction site diary, falls, permit to dig, silica and vibration; first aid management', '172 free editable safety documents'] },
      { h: 'What it is not', list: ['Not an emergency service', 'Not a certification or accreditation body', 'Not affiliated with BCSP, OSHA, ISO or any regulator', 'Not a medical device', 'Not a replacement for a competent safety professional', 'Not related to SafeStart SafeTrack, MaxAccel SafeTrack, Brady SafeTrak, shipping companies with similar names, or GPS tracking apps'] },
      { h: 'Words we use carefully', p: ['“Helps with” or “based on” a standard means that templates and workflows follow its topics. It does not mean that we, or a customer using our software, are certified or compliant.', 'We do not publish customer counts, accuracy percentages, ratings or testimonials that we cannot prove.'] }
    ],
    faqs: [
      { q: 'Who operates SafeTrack Pro Global?', a: 'AfdalTech Solutions, a business registered with the Office of the Registrar of Companies, Republic of Ghana, under No. BN822510626 on June 25, 2026.' },
      { q: 'Is SafeTrack Pro Global a delivery or tracking company?', a: 'No. It is workplace safety software and does not ship parcels.' },
      { q: 'Does it guarantee compliance or prevent all accidents?', a: 'No. It helps people do and record safety work. The employer remains responsible.' }
    ],
    links: [['Trust centre', '/trust'], ['How we use your data', '/data-use'], ['About', '/about'], ['Contact', '/contact']]
  }
];
export const TRUST_BY_PATH = Object.fromEntries(TRUST_PAGES.map((p) => [p.path, p]));

/* Controls that really exist in the code. Shown on /trust. */
export const CONTROLS = [
  { title: 'Company separation', text: 'Records are tied to a company, and requests are checked so one company cannot open another company’s records.' },
  { title: 'Role-based access', text: 'Admins choose what each person can see and do, area by area. The server checks the role on every request.' },
  { title: 'Login protection', text: 'Hashed passwords, optional multi-factor login, attempt limits and token checks. Enterprise companies can require sign-in through their own identity provider (SAML or OpenID Connect).' },
  { title: 'Attack detection', text: 'Suspicious requests are counted, logged and can block an address automatically.' },
  { title: 'Encrypted connections', text: 'The site and app use HTTPS with strict browser security rules.' },
  { title: 'Activity records', text: 'Changes, refused actions and exports are recorded with time, user and address. Company administrators can check that no entry was changed or removed.' }
];
/* Business registration (certificate of registration, Registration of Business Names Act 1962, Act 151). */
export const REGISTRATION = 'SafeTrack Pro Global is operated by AfdalTech Solutions, a business registered with the Office of the Registrar of Companies, Republic of Ghana, under registration No. BN822510626 on June 25, 2026.';
export const STATUS_ROWS = [
  ['HIPAA', 'Not certified; do not enter identifiable patient data'],
  ['ISO 45001 / ISO 14001', 'Not certified; templates cover their topics'],
  ['Uptime guarantee', 'No public guarantee'],
  ['Choice of storage country', 'Not offered'],
  ['Independent penetration test', 'None published. We test an isolated copy ourselves']
];
export const TRUST_META = {
  title: 'Trust Centre: Security, Privacy & AI | SafeTrack Pro Global',
  description: 'How SafeTrack Pro Global protects safety data, how photos, video and AI are handled, and an honest list of the certifications we do and do not hold.'
};
